import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { mkdirSync, chmodSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin=process.env.COMMERCE_ORIGIN||'', password=process.env.COMMERCE_ADMIN_PASSWORD||''
const stripeKey=process.env.STRIPE_SECRET_KEY||'', webhookSecret=process.env.STRIPE_WEBHOOK_SECRET||''
const useStripe=process.env.COMMERCE_PROVIDER!=='manual'
const stripeReady=/^(sk|rk)_test_/.test(stripeKey)&&webhookSecret.startsWith('whsec_')&&/^https:\/\/[^/]+$/.test(origin)
const enabled=process.env.COMMERCE_TEST_MODE==='true' && password.length>=16 && !!origin && (!useStripe||stripeReady)
const root=fileURLToPath(new URL('.',import.meta.url)), data=resolve(process.env.COMMERCE_DATA_DIR||resolve(root,'.commerce-data')), dist=resolve(root,'dist')
const hash=x=>createHash('sha256').update(x).digest('hex'), token=()=>randomBytes(32).toString('base64url')
let db
function database(){
 if(db)return db
 if(data===dist||data.startsWith(dist+sep)||dist.startsWith(data+sep))throw Error('Invalid private data path')
 mkdirSync(data,{recursive:true,mode:0o700});chmodSync(data,0o700)
 db=new DatabaseSync(resolve(data,'orders.sqlite'));chmodSync(resolve(data,'orders.sqlite'),0o600)
 db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, access_hash TEXT NOT NULL, customer TEXT NOT NULL,email TEXT NOT NULL,amount INTEGER NOT NULL,currency TEXT NOT NULL,provider TEXT NOT NULL,status TEXT NOT NULL,is_test INTEGER NOT NULL,created_at TEXT NOT NULL,paid_at TEXT,downloads INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS stripe_sessions(order_id TEXT PRIMARY KEY,session_id TEXT UNIQUE NOT NULL);")
 return db
}
const limits=new Map()
function allow(key,max,ms){const now=Date.now();if(limits.size>5000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);let v=limits.get(key);if(!v||v.until<now){limits.set(key,{count:1,until:now+ms});return true}return ++v.count<=max}
function json(res,code,body,extra={}){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',...extra});res.end(JSON.stringify(body))}
async function body(req){if(!(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('JSON required'),{status:415});let chunks=[],n=0;for await(const b of req){n+=b.length;if(n>8192)throw Object.assign(Error('Request too large'),{status:413});chunks.push(b)}try{return JSON.parse(Buffer.concat(chunks).toString())}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}}
const session=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tl_admin='))?.slice(9)
const cookie=(v,age)=>'tl_admin='+v+'; Path=/api/commerce; HttpOnly; SameSite=Strict; Max-Age='+age+(process.env.COMMERCE_COOKIE_SECURE==='false'?'':'; Secure')
function authorized(req){const v=session(req);return !!(v&&v.length===43&&database().prepare('SELECT 1 FROM sessions WHERE token_hash=? AND expires>?').get(hash(v),Date.now()))}

async function stripeApi(path,fields,idempotency){
 const headers={Authorization:'Bearer '+stripeKey}
 const options={method:fields?'POST':'GET',headers,signal:AbortSignal.timeout(15000)}
 if(fields){headers['Content-Type']='application/x-www-form-urlencoded';options.body=new URLSearchParams(fields);headers['Idempotency-Key']=idempotency}
 const response=await fetch('https://api.stripe.com/v1/'+path,options)
 const value=await response.json()
 if(!response.ok)throw Object.assign(Error('Stripe Checkout unavailable'),{status:502})
 return value
}
async function stripeCheckout(id,email){
 const v=await stripeApi('checkout/sessions',{mode:'payment','payment_method_types[0]':'card',customer_email:email,client_reference_id:id,'metadata[order_id]':id,'payment_intent_data[metadata][order_id]':id,'line_items[0][quantity]':'1','line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':'2499','line_items[0][price_data][product_data][name]':'The 2027 Life Reset Bundle',success_url:origin+'/order/'+id+'?stripe=success',cancel_url:origin+'/order/'+id+'?stripe=cancelled'},'tl-'+id)
 if(v.livemode!==false||!/^cs_test_/.test(v.id||'')||!/^https:\/\/checkout\.stripe\.com\//.test(v.url||''))throw Object.assign(Error('Invalid Stripe test session'),{status:502})
 database().prepare('INSERT INTO stripe_sessions VALUES(?,?)').run(id,v.id)
 return v.url
}
function signatureValid(raw,signature,now=Date.now()){
 const parts=String(signature||'').split(',').map(x=>x.trim().split('='))
 const ts=parts.find(([k])=>k==='t')?.[1]
 if(!ts||!/^\d+$/.test(ts)||Math.abs(now/1000-Number(ts))>300)return false
 const expected=createHmac('sha256',webhookSecret).update(ts+'.').update(raw).digest()
 return parts.filter(([k,v])=>k==='v1'&&/^[a-f0-9]{64}$/i.test(v||'')).some(([,v])=>timingSafeEqual(expected,Buffer.from(v,'hex')))
}
async function stripeEvent(req){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>1024*1024)throw Object.assign(Error('Webhook too large'),{status:413});chunks.push(chunk)}
 const raw=Buffer.concat(chunks)
 if(!signatureValid(raw,req.headers['stripe-signature']))throw Object.assign(Error('Invalid Stripe signature'),{status:400})
 let event;try{event=JSON.parse(raw.toString('utf8'))}catch{throw Object.assign(Error('Invalid event'),{status:400})}
 if(event.livemode!==false)throw Object.assign(Error('Live events disabled'),{status:400})
 const o=event.data?.object
 if(!o||!['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','charge.refunded'].includes(event.type))return
 const id=o.metadata?.order_id
 if(typeof id!=='string'||!/^TL-T-[A-F0-9]{16}$/.test(id))return
 const db=database(),row=db.prepare("SELECT * FROM orders WHERE id=? AND provider='stripe' AND is_test=1").get(id)
 if(!row)return
 const mapping=db.prepare('SELECT * FROM stripe_sessions WHERE order_id=?').get(id)
 if(!mapping)throw Object.assign(Error('Session association pending; retry'),{status:503})
 if(event.type==='charge.refunded'){
  if(o.livemode!==false||o.currency!=='usd'||o.amount!==row.amount||o.amount_refunded!==row.amount||!o.refunded||typeof o.payment_intent!=='string')return
  const v=await stripeApi('checkout/sessions/'+encodeURIComponent(mapping.session_id))
  if(v.livemode!==false||v.payment_intent!==o.payment_intent||v.client_reference_id!==id)return
  db.prepare("UPDATE orders SET status='refunded' WHERE id=? AND provider='stripe' AND status IN ('pending','paid','cancelled')").run(id)
  return
 }
 if(o.id!==mapping.session_id||o.client_reference_id!==id||o.livemode!==false||o.mode!=='payment'||o.amount_total!==row.amount||o.currency!=='usd')return
 if(event.type==='checkout.session.completed'||event.type==='checkout.session.async_payment_succeeded'){
  if(o.payment_status!=='paid'||o.status!=='complete')return
  db.prepare("UPDATE orders SET status='paid',paid_at=COALESCE(paid_at,?) WHERE id=? AND provider='stripe' AND status='pending'").run(new Date().toISOString(),id)
 }else db.prepare("UPDATE orders SET status='cancelled' WHERE id=? AND provider='stripe' AND status='pending'").run(id)
}

export async function handleCommerce(req,res,pathname){
 if(!pathname.startsWith('/api/commerce/'))return false
 const p=pathname.slice('/api/commerce'.length),m=req.method,reply=(code,value,headers)=>{json(res,code,value,headers);return true}
 try{
 if(p==='/config'&&m==='GET')return reply(200,{mode:enabled?(useStripe?'stripe':'test'):'disabled',provider:useStripe?'stripe':'manual',price:2499,currency:'USD'})
 if(!enabled)return reply(503,{error:'Checkout is not open. Test mode is not configured.'})
 if(p==='/stripe/webhook'&&m==='POST'){if(!useStripe)return reply(404,{error:'Not found'});await stripeEvent(req);return reply(200,{received:true})}
 if(m!=='GET'&&req.headers.origin!==origin)return reply(403,{error:'Origin not allowed'})
 if(p==='/orders'&&m==='POST'){
  if(!allow('order:'+req.socket.remoteAddress,30,60000))return reply(429,{error:'Try again later'})
  const v=await body(req),customer=String(v?.customer||'').trim(),email=String(v?.email||'').trim().toLowerCase()
  if(customer.length<2||customer.length>80||!(/^[a-z0-9._+-]{1,64}@example\.com$/.test(email)))return reply(400,{error:'Use fictional details and an @example.com email.'})
  const id='TL-T-'+randomBytes(8).toString('hex').toUpperCase(),access=token()
  database().prepare('INSERT INTO orders(id,access_hash,customer,email,amount,currency,provider,status,is_test,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,hash(access),customer,email,2499,'USD',useStripe?'stripe':'test','pending',1,new Date().toISOString())
  if(useStripe){try{return reply(201,{id,access,checkoutUrl:await stripeCheckout(id,email)})}catch(e){database().prepare("UPDATE orders SET status='cancelled' WHERE id=? AND status='pending'").run(id);throw e}}
  return reply(201,{id,access})
 }
 const order=p.match(/^\/orders\/(TL-T-[A-F0-9]{16})(\/download)?$/)
 if(order&&m==='GET'){
  const access=(req.headers.authorization||'').match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1]
  const row=access&&database().prepare('SELECT * FROM orders WHERE id=? AND access_hash=?').get(order[1],hash(access))
  if(!row)return reply(404,{error:'Order not found'})
  if(!order[2]){const {access_hash,...safe}=row;return reply(200,safe)}
  if(row.status!=='paid')return reply(403,{error:'Payment not confirmed'})
  const pdf=readFileSync(resolve(dist,'demo-guide.pdf'));database().prepare('UPDATE orders SET downloads=downloads+1 WHERE id=?').run(row.id)
  res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':'attachment; filename="TemplateLover-TEST-guide.pdf"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(pdf);return true
 }
 if(p==='/admin/login'&&m==='POST'){
  if(!allow('login:'+req.socket.remoteAddress,6,900000))return reply(429,{error:'Too many attempts'})
  const v=await body(req),guess=typeof v?.password==='string'?v.password:''
  if(!timingSafeEqual(Buffer.from(hash(guess),'hex'),Buffer.from(hash(password),'hex')))return reply(401,{error:'Invalid credentials'})
  const t=token();database().prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());database().prepare('INSERT INTO sessions VALUES(?,?)').run(hash(t),Date.now()+28800000)
  return reply(200,{ok:true},{'Set-Cookie':cookie(t,28800)})
 }
 if(p.startsWith('/admin/')){
  if(!authorized(req))return reply(401,{error:'Sign in required'})
  if(p==='/admin/session'&&m==='GET')return reply(200,{ok:true})
  if(p==='/admin/logout'&&m==='POST'){database().prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(session(req)));return reply(200,{ok:true},{'Set-Cookie':cookie('',0)})}
  if(p==='/admin/orders'&&m==='GET')return reply(200,{orders:database().prepare('SELECT id,customer,email,amount,currency,provider,status,is_test,created_at,paid_at,downloads FROM orders ORDER BY created_at DESC').all()})
  const match=p.match(/^\/admin\/orders\/(TL-T-[A-F0-9]{16})\/status$/)
  if(match&&m==='POST'){
   const v=await body(req),r=database().prepare('SELECT status,is_test,provider FROM orders WHERE id=?').get(match[1])
   if(!r||!r.is_test)return reply(404,{error:'Test order not found'})
   if(r.provider==='stripe')return reply(409,{error:'Stripe orders are updated only by verified Stripe events'})
   const allowed={pending:['paid','cancelled'],paid:['refunded']}
   if(!allowed[r.status]?.includes(v?.status))return reply(409,{error:'Invalid status transition'})
   const update=database().prepare("UPDATE orders SET status=?,paid_at=CASE WHEN ?='paid' THEN ? ELSE paid_at END WHERE id=? AND status=? AND is_test=1").run(v.status,v.status,new Date().toISOString(),match[1],r.status)
   return reply(update.changes===1?200:409,update.changes===1?{ok:true}:{error:'Order changed; refresh'})
  }
 }
 return reply(404,{error:'Not found'})
 }catch(e){return reply(e.status||500,{error:e.status?e.message:'Commerce service error'})}
}
