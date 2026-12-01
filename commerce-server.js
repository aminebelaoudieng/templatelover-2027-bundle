import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, timingSafeEqual } from 'node:crypto'
import { mkdirSync, chmodSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin=process.env.COMMERCE_ORIGIN||'', password=process.env.COMMERCE_ADMIN_PASSWORD||''
const enabled=process.env.COMMERCE_TEST_MODE==='true' && password.length>=16 && !!origin
const root=fileURLToPath(new URL('.',import.meta.url)), data=resolve(process.env.COMMERCE_DATA_DIR||resolve(root,'.commerce-data')), dist=resolve(root,'dist')
const hash=x=>createHash('sha256').update(x).digest('hex'), token=()=>randomBytes(32).toString('base64url')
let db
function database(){
 if(db)return db
 if(data===dist||data.startsWith(dist+sep)||dist.startsWith(data+sep))throw Error('Invalid private data path')
 mkdirSync(data,{recursive:true,mode:0o700});chmodSync(data,0o700)
 db=new DatabaseSync(resolve(data,'orders.sqlite'));chmodSync(resolve(data,'orders.sqlite'),0o600)
 db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, access_hash TEXT NOT NULL, customer TEXT NOT NULL,email TEXT NOT NULL,amount INTEGER NOT NULL,currency TEXT NOT NULL,provider TEXT NOT NULL,status TEXT NOT NULL,is_test INTEGER NOT NULL,created_at TEXT NOT NULL,paid_at TEXT,downloads INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,expires INTEGER NOT NULL);")
 return db
}
const limits=new Map()
function allow(key,max,ms){const now=Date.now();if(limits.size>5000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);let v=limits.get(key);if(!v||v.until<now){limits.set(key,{count:1,until:now+ms});return true}return ++v.count<=max}
function json(res,code,body,extra={}){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',...extra});res.end(JSON.stringify(body))}
async function body(req){if(!(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('JSON required'),{status:415});let chunks=[],n=0;for await(const b of req){n+=b.length;if(n>8192)throw Object.assign(Error('Request too large'),{status:413});chunks.push(b)}try{return JSON.parse(Buffer.concat(chunks).toString())}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}}
const session=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tl_admin='))?.slice(9)
const cookie=(v,age)=>'tl_admin='+v+'; Path=/api/commerce; HttpOnly; SameSite=Strict; Max-Age='+age+(process.env.COMMERCE_COOKIE_SECURE==='false'?'':'; Secure')
function authorized(req){const v=session(req);return !!(v&&v.length===43&&database().prepare('SELECT 1 FROM sessions WHERE token_hash=? AND expires>?').get(hash(v),Date.now()))}
export async function handleCommerce(req,res,pathname){
 if(!pathname.startsWith('/api/commerce/'))return false
 const p=pathname.slice('/api/commerce'.length),m=req.method,reply=(code,value,headers)=>{json(res,code,value,headers);return true}
 try{
 if(p==='/config'&&m==='GET')return reply(200,{mode:enabled?'test':'disabled',price:2499,currency:'USD'})
 if(!enabled)return reply(503,{error:'Checkout is not open. Test mode is not configured.'})
 if(m!=='GET'&&req.headers.origin!==origin)return reply(403,{error:'Origin not allowed'})
 if(p==='/orders'&&m==='POST'){
  if(!allow('order:'+req.socket.remoteAddress,30,60000))return reply(429,{error:'Try again later'})
  const v=await body(req),customer=String(v?.customer||'').trim(),email=String(v?.email||'').trim().toLowerCase()
  if(customer.length<2||customer.length>80||!(/^[a-z0-9._+-]{1,64}@example\.com$/.test(email)))return reply(400,{error:'Use fictional details and an @example.com email.'})
  const id='TL-T-'+randomBytes(8).toString('hex').toUpperCase(),access=token()
  database().prepare('INSERT INTO orders(id,access_hash,customer,email,amount,currency,provider,status,is_test,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,hash(access),customer,email,2499,'USD','test','pending',1,new Date().toISOString())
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
   const v=await body(req),r=database().prepare('SELECT status,is_test FROM orders WHERE id=?').get(match[1])
   if(!r||!r.is_test)return reply(404,{error:'Test order not found'})
   const allowed={pending:['paid','cancelled'],paid:['refunded']}
   if(!allowed[r.status]?.includes(v?.status))return reply(409,{error:'Invalid status transition'})
   const update=database().prepare("UPDATE orders SET status=?,paid_at=CASE WHEN ?='paid' THEN ? ELSE paid_at END WHERE id=? AND status=? AND is_test=1").run(v.status,v.status,new Date().toISOString(),match[1],r.status)
   return reply(update.changes===1?200:409,update.changes===1?{ok:true}:{error:'Order changed; refresh'})
  }
 }
 return reply(404,{error:'Not found'})
 }catch(e){return reply(e.status||500,{error:e.status?e.message:'Commerce service error'})}
}
