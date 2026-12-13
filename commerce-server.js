import { DatabaseSync } from 'node:sqlite'
import { randomBytes, createHash, createHmac, timingSafeEqual, scryptSync } from 'node:crypto'
import { mkdirSync, chmodSync, readFileSync, realpathSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin=process.env.COMMERCE_ORIGIN||''
const adminEmail=(process.env.COMMERCE_ADMIN_EMAIL||'').trim().toLowerCase()
const adminHash=process.env.COMMERCE_ADMIN_PASSWORD_HASH||''
const credential=adminHash.match(/^scrypt\$([a-f0-9]{32})\$([a-f0-9]{128})$/)
const localHttp=process.env.COMMERCE_COOKIE_SECURE==='false' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
const validOrigin=/^https:\/\/[^/?#]+$/.test(origin)||localHttp
const authReady=validOrigin && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail) && !!credential
const stripeKey=process.env.STRIPE_SECRET_KEY||'', webhookSecret=process.env.STRIPE_WEBHOOK_SECRET||''
const useStripe=process.env.COMMERCE_PROVIDER!=='manual'
const stripeReady=/^(sk|rk)_test_/.test(stripeKey)&&webhookSecret.startsWith('whsec_')&&/^https:\/\/[^/]+$/.test(origin)
const enabled=process.env.COMMERCE_TEST_MODE==='true' && authReady && (!useStripe||stripeReady)
const root=fileURLToPath(new URL('.',import.meta.url)), data=resolve(process.env.COMMERCE_DATA_DIR||resolve(root,'.commerce-data')), dist=resolve(root,'dist')
const hash=x=>createHash('sha256').update(x).digest('hex'), token=()=>randomBytes(32).toString('base64url')
let db
function database(){
 if(db)return db
 if(data===dist||data.startsWith(dist+sep)||dist.startsWith(data+sep))throw Error('Invalid private data path')
 mkdirSync(data,{recursive:true,mode:0o700});chmodSync(data,0o700)
 db=new DatabaseSync(resolve(data,'orders.sqlite'));chmodSync(resolve(data,'orders.sqlite'),0o600)
 db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, access_hash TEXT NOT NULL, customer TEXT NOT NULL,email TEXT NOT NULL,amount INTEGER NOT NULL,currency TEXT NOT NULL,provider TEXT NOT NULL,status TEXT NOT NULL,is_test INTEGER NOT NULL,created_at TEXT NOT NULL,paid_at TEXT,downloads INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,expires INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS stripe_sessions(order_id TEXT PRIMARY KEY,session_id TEXT UNIQUE NOT NULL); CREATE TABLE IF NOT EXISTS login_limits(key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL);")
 return db
}

const hotmartToken=process.env.HOTMART_HOTTOK||''
const hotmartOffers=new Set(['ixyvdrvx',...(process.env.HOTMART_OFFER_CODES||'').split(',').map(x=>x.trim()).filter(x=>/^[A-Za-z0-9_-]{1,80}$/.test(x))])
const liveEvents=new Set(['page_view','cta_click','checkout_view','bundle_select','bundle_deselect','interaction','heartbeat']);
const interactionTargets=new Set(['gallery_next','gallery_previous','gallery_preview','gallery_zoom','gallery_close','product_preview','video_preview','faq_open','view_bundle','view_product','section_inside','section_how','section_faq','payment_retry']);
const presenceWindow=45000;
const pathAllowed=p=>typeof p==='string'&&/^\/(?:$|products$|checkout$|(?:habit-goal-tracker|fitness-tracker|budget-planner)(?:\/checkout)?$)/.test(p)
const label=(v,fallback='')=>typeof v==='string'&&/^[A-Za-z0-9 _.-]{1,80}$/.test(v)?v:fallback
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v)
function liveDatabase(){
 const d=database();
 d.exec("CREATE TABLE IF NOT EXISTS tl_traffic(id TEXT PRIMARY KEY,session_hash TEXT NOT NULL,event TEXT NOT NULL,page TEXT NOT NULL,target TEXT NOT NULL,source TEXT NOT NULL,medium TEXT NOT NULL,campaign TEXT NOT NULL,created_at INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS tl_traffic_time ON tl_traffic(created_at); CREATE INDEX IF NOT EXISTS tl_traffic_session_time ON tl_traffic(session_hash,created_at); CREATE TABLE IF NOT EXISTS tl_presence(session_hash TEXT PRIMARY KEY,page TEXT NOT NULL,source TEXT NOT NULL,medium TEXT NOT NULL,campaign TEXT NOT NULL,device TEXT NOT NULL,last_seen INTEGER NOT NULL); CREATE INDEX IF NOT EXISTS tl_presence_seen ON tl_presence(last_seen); CREATE TABLE IF NOT EXISTS tl_offer_settings(product TEXT PRIMARY KEY,code TEXT NOT NULL,updated_at INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS tl_offer_history(code TEXT PRIMARY KEY,product TEXT NOT NULL); CREATE TABLE IF NOT EXISTS tl_hotmart_orders(transaction_id TEXT PRIMARY KEY,offer_code TEXT NOT NULL,product TEXT NOT NULL,status TEXT NOT NULL,amount REAL NOT NULL,currency TEXT NOT NULL,source TEXT NOT NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,event_id TEXT NOT NULL); CREATE INDEX IF NOT EXISTS tl_hotmart_time ON tl_hotmart_orders(created_at); CREATE TABLE IF NOT EXISTS tl_hotmart_events(event_id TEXT PRIMARY KEY,received_at INTEGER NOT NULL);");
 d.exec("CREATE TABLE IF NOT EXISTS tl_delivery_attempts(ref TEXT PRIMARY KEY, browser_hash TEXT NOT NULL, product_key TEXT NOT NULL, offer_code TEXT NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, transaction_id TEXT UNIQUE); CREATE INDEX IF NOT EXISTS tl_delivery_browser ON tl_delivery_attempts(browser_hash,expires_at);");
 return d
}

const productKeys=['habit-goal-tracker','fitness-tracker','budget-planner','bundle'];
const offerDefaults={'habit-goal-tracker':'','fitness-tracker':'','budget-planner':'','bundle':'ixyvdrvx'};
function offerSettings(){
 const d=liveDatabase(),offers={...offerDefaults};
 for(const r of d.prepare('SELECT product,code FROM tl_offer_settings').all())if(productKeys.includes(r.product))offers[r.product]=r.code;
 return offers;
}
function offerAllowed(code){
 if(typeof code!=='string'||!code)return false;
 return hotmartOffers.has(code)||Object.values(offerSettings()).includes(code)||!!liveDatabase().prepare('SELECT 1 FROM tl_offer_history WHERE code=?').get(code);
}
async function saveOfferSettings(req){
 const value=await body(req),offers=value?.offers;
 if(!offers||typeof offers!=='object'||Array.isArray(offers)||Object.keys(offers).length!==productKeys.length||!productKeys.every(k=>Object.hasOwn(offers,k)&&typeof offers[k]==='string'&&/^[A-Za-z0-9_-]{0,80}$/.test(offers[k])))throw Object.assign(Error('Enter offer codes only, or leave a field blank to disable that offer.'),{status:400});
 const codes=Object.values(offers).filter(Boolean);
 if(new Set(codes).size!==codes.length)throw Object.assign(Error('Each product must have a different offer code.'),{status:400});
 const d=liveDatabase();d.exec('BEGIN IMMEDIATE');
 try{
  const previous=offerSettings();
  for(const k of productKeys)if(previous[k])d.prepare('INSERT OR IGNORE INTO tl_offer_history VALUES(?,?)').run(previous[k],k);
  for(const k of productKeys){
   const code=offers[k];
   if(code){const existing=d.prepare('SELECT product FROM tl_offer_history WHERE code=?').get(code);if(existing&&existing.product!==k)throw Object.assign(Error('This code was assigned to a different product. Use a new offer code.'),{status:409});d.prepare('INSERT OR IGNORE INTO tl_offer_history VALUES(?,?)').run(code,k);}
  }
  for(const k of productKeys)d.prepare('INSERT INTO tl_offer_settings VALUES(?,?,?) ON CONFLICT(product) DO UPDATE SET code=excluded.code,updated_at=excluded.updated_at').run(k,offers[k],Date.now());
  d.exec('COMMIT');return {offers:offerSettings()};
 }catch(e){d.exec('ROLLBACK');throw e}
}

async function liveTrack(req){
 const v=await body(req),target=v?.target||'';
 if(!uuid(v?.id)||!uuid(v?.session)||!liveEvents.has(v?.event)||!pathAllowed(v?.page)||(v.event==='interaction'?!interactionTargets.has(target):v.event==='cta_click'?!pathAllowed(target):target!==''))throw Object.assign(Error('Invalid analytics event'),{status:400});
 const d=liveDatabase(),now=Date.now(),sid=hash(v.session),source=label(v.source,'direct'),medium=label(v.medium),campaign=label(v.campaign),device=['mobile','desktop'].includes(v.device)?v.device:'unknown';
 d.exec('BEGIN IMMEDIATE');
 try{
  d.prepare('DELETE FROM tl_presence WHERE last_seen<?').run(now-3600000);
  d.prepare('DELETE FROM tl_traffic WHERE created_at<?').run(now-90*86400000);
  if(v.event!=='heartbeat'){
   const result=d.prepare('INSERT OR IGNORE INTO tl_traffic VALUES(?,?,?,?,?,?,?,?,?)').run(v.id,sid,v.event,v.page,target,source,medium,campaign,now);
   if(!result.changes){d.exec('COMMIT');return;}
  }
  if(v.event==='heartbeat'||v.event==='page_view'||v.event==='checkout_view'){
   d.prepare('INSERT INTO tl_presence VALUES(?,?,?,?,?,?,?) ON CONFLICT(session_hash) DO UPDATE SET page=excluded.page,source=excluded.source,medium=excluded.medium,campaign=excluded.campaign,device=excluded.device,last_seen=excluded.last_seen').run(sid,v.page,source,medium,campaign,device,now);
  }
  d.exec('COMMIT');
 }catch(e){d.exec('ROLLBACK');throw e}
}
function realtimeReport(req){
 const d=liveDatabase(),now=Date.now(),since=now-presenceWindow,activitySince=now-3600000;
 const p=new URL(req.url,'http://localhost').searchParams.get('visitor')||'';
 if(p&&!/^[a-f0-9]{16}$/.test(p))throw Object.assign(Error('Invalid visitor identifier'),{status:400});
 const active=d.prepare('SELECT COUNT(*) AS count FROM tl_presence WHERE last_seen>=?').get(since).count;
 const pages=d.prepare('SELECT page,COUNT(*) AS count FROM tl_presence WHERE last_seen>=? GROUP BY page ORDER BY count DESC,page').all(since);
 const sources=d.prepare('SELECT source,COUNT(*) AS count FROM tl_presence WHERE last_seen>=? GROUP BY source ORDER BY count DESC,source').all(since);
 const sessions=d.prepare('SELECT substr(session_hash,1,16) AS visitor,page,source,medium,campaign,device,last_seen FROM tl_presence WHERE last_seen>=? ORDER BY last_seen DESC LIMIT 100').all(since);
 const columns='substr(session_hash,1,16) AS visitor,event,page,target,source,created_at';
 const recent=d.prepare('SELECT '+columns+' FROM tl_traffic WHERE created_at>=? ORDER BY created_at DESC,rowid DESC LIMIT 100').all(activitySince);
 const purchases=d.prepare("SELECT transaction_id,product,status,amount,currency,source,updated_at FROM tl_hotmart_orders WHERE updated_at>=? ORDER BY updated_at DESC LIMIT 50").all(activitySince);
 const journey=p?d.prepare('SELECT '+columns+' FROM tl_traffic WHERE substr(session_hash,1,16)=? AND created_at>=? ORDER BY created_at DESC,rowid DESC LIMIT 100').all(p,activitySince):[];
 return {now,audience:liveAudienceReport(now),windowSeconds:presenceWindow/1000,activityWindowMinutes:60,active,checkout:pages.filter(r=>r.page.endsWith('/checkout')).reduce((a,r)=>a+r.count,0),pages,sources,sessions,recent,purchases,journey,visitor:p,webhookConfigured:!!hotmartToken};
}

const deliveryFiles={"habit-goal-tracker":"TemplateLover-Habit-Goal-Tracker-Access-Guide.pdf","fitness-tracker":"TemplateLover-Weight-Loss-Fitness-Tracker-Access-Guide.pdf","budget-planner":"TemplateLover-Monthly-Budget-Planner-Access-Guide.pdf","bundle":"TemplateLover-2027-Life-Reset-Bundle-Access-Guide.pdf"};
const deliveryProductIds={'habit-goal-tracker':'7887848','fitness-tracker':'9236451','budget-planner':'9236485',bundle:'9228132'};
const deliveryLifetime=7*86400000;
const deliveryEnabled=()=>authReady&&!!hotmartToken&&process.env.HOTMART_DIRECT_DELIVERY==='true';
const buyerCookie=req=>{const v=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tl_buyer='))?.slice(9);return /^[A-Za-z0-9_-]{43}$/.test(v||'')?v:null};
const buyerCookieHeader=v=>'tl_buyer='+v+'; Path=/api/commerce/hotmart; HttpOnly; SameSite=Lax; Max-Age='+Math.floor(deliveryLifetime/1000)+(localHttp?'':'; Secure');
const refValid=v=>typeof v==='string'&&/^tl_[a-f0-9]{40}$/.test(v);
function privateGuide(key){
 if(!Object.hasOwn(deliveryFiles,key))return null;
 try{
  const realData=realpathSync(data), realRoot=realpathSync(root);
  if(realData===realRoot||realRoot.startsWith(realData+sep)||realData.startsWith(resolve(realRoot,'dist')+sep)||realData===resolve(realRoot,'dist')||realData.split(sep).some(p=>p==='public_html'||p==='public'))return null;
  const dir=realpathSync(resolve(realData,'delivery'));
  if(!dir.startsWith(realData+sep))return null;
  const file=realpathSync(resolve(dir,deliveryFiles[key])),stat=statSync(file);
  if(!file.startsWith(dir+sep)||!stat.isFile()||stat.size<5||stat.size>25*1024*1024)return null;
  return file;
 }catch{return null}
}
async function createDeliveryAttempt(req){
 const v=await body(req),key=v?.product;
 if(!productKeys.includes(key))throw Object.assign(Error('Invalid product'),{status:400});
 const offer=offerSettings()[key];if(!offer)throw Object.assign(Error('Offer unavailable'),{status:409});
 const browser=buyerCookie(req)||token(),ref='tl_'+randomBytes(20).toString('hex'),now=Date.now(),d=liveDatabase();
 d.prepare('DELETE FROM tl_delivery_attempts WHERE expires_at<=?').run(now);
 const total=d.prepare('SELECT COUNT(*) AS n FROM tl_delivery_attempts WHERE browser_hash=? AND created_at>?').get(hash(browser),now-3600000).n;
 if(total>=60)throw Object.assign(Error('Too many checkout attempts'),{status:429});
 d.prepare('INSERT INTO tl_delivery_attempts(ref,browser_hash,product_key,offer_code,created_at,expires_at) VALUES(?,?,?,?,?,?)').run(ref,hash(browser),key,offer,now,now+deliveryLifetime);
 return {ref,offer,browser};
}
function bindDelivery(d,p,product,id,offer,status){
 const ref=p?.origin?.sck;
 if(!refValid(ref)||!['pending','paid'].includes(status))return;
 const attempt=d.prepare('SELECT * FROM tl_delivery_attempts WHERE ref=? AND offer_code=? AND expires_at>?').get(ref,offer,Date.now());
 if(!attempt||String(product?.id||'')!==deliveryProductIds[attempt.product_key]||attempt.transaction_id&&attempt.transaction_id!==id)return;
 const existing=d.prepare('SELECT ref FROM tl_delivery_attempts WHERE transaction_id=?').get(id);
 if(existing&&existing.ref!==ref)return;
 d.prepare('UPDATE tl_delivery_attempts SET transaction_id=? WHERE ref=? AND (transaction_id IS NULL OR transaction_id=?)').run(id,ref,id);
}
function buyerOrders(req,ref){
 const browser=buyerCookie(req);if(!browser)return [];
 const d=liveDatabase(),args=[hash(browser),Date.now()];
 let sql="SELECT a.ref,a.product_key,a.offer_code,a.transaction_id,o.status FROM tl_delivery_attempts a LEFT JOIN tl_hotmart_orders o ON o.transaction_id=a.transaction_id AND o.offer_code=a.offer_code WHERE a.browser_hash=? AND a.expires_at>?";
 if(ref){sql+=' AND a.ref=?';args.push(ref)}
 return d.prepare(sql+' ORDER BY a.created_at DESC LIMIT 60').all(...args);
}
function deliveryStatus(req,ref){
 return buyerOrders(req,ref).map(r=>({ref:r.ref,product:r.product_key,status:r.status||'awaiting',download:r.status==='paid'&&!!privateGuide(r.product_key)?'/api/commerce/hotmart/download/'+r.ref:null}));
}

async function readWebhook(req){
 if(!hotmartToken||!timingSafeEqual(Buffer.from(hash(String(req.headers['x-hotmart-hottok']||'')),'hex'),Buffer.from(hash(hotmartToken),'hex')))throw Object.assign(Error('Invalid webhook token'),{status:401});
 let size=0,chunks=[];for await(const c of req){size+=c.length;if(size>262144)throw Object.assign(Error('Webhook too large'),{status:413});chunks.push(c)}
 let v;try{v=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('Invalid event'),{status:400})}
 const map={PURCHASE_APPROVED:'paid',PURCHASE_COMPLETE:'paid',PURCHASE_BILLET_PRINTED:'pending',PURCHASE_DELAYED:'pending',PURCHASE_CANCELED:'cancelled',PURCHASE_EXPIRED:'cancelled',PURCHASE_REFUNDED:'refunded',PURCHASE_CHARGEBACK:'chargeback',PURCHASE_PROTEST:'disputed'};
 if(v?.version!=='2.0.0'||!map[v.event])return {ignored:true};
 const p=v.data?.purchase,product=v.data?.product,offer=p?.offer?.code;
 if(!offerAllowed(offer)||product?.is_physical_product===true)return {ignored:true};
 const id=String(p?.transaction||''),eventId=String(v.id||''),stamp=Number(v.creation_date),amount=Number(p?.full_price?.value??p?.price?.value),currency=String(p?.full_price?.currency_value||p?.price?.currency_value||'').toUpperCase();
 if(!/^[A-Za-z0-9_-]{1,100}$/.test(id)||!eventId||eventId.length>200||!Number.isFinite(stamp)||stamp<0||stamp>Date.now()+86400000||!Number.isFinite(amount)||amount<0||amount>1e9||!/^[A-Z]{3}$/.test(currency))throw Object.assign(Error('Invalid purchase data'),{status:400});
 const d=liveDatabase(),status=map[v.event],source=label(p?.origin?.xcod)||label(p?.origin?.src)||(!refValid(p?.origin?.sck)&&label(p?.origin?.sck))||'unattributed';
 d.exec('BEGIN IMMEDIATE');
 try{
  const inserted=d.prepare('INSERT OR IGNORE INTO tl_hotmart_events VALUES(?,?)').run(eventId,Date.now());
  if(!inserted.changes){d.exec('COMMIT');return {duplicate:true}}
  const old=d.prepare('SELECT * FROM tl_hotmart_orders WHERE transaction_id=?').get(id);
  const terminal=new Set(['refunded','chargeback']);const isTerminal=terminal.has(status);
  const priority={pending:0,cancelled:1,paid:2,disputed:3,refunded:4,chargeback:5};
  if(!old||(old.offer_code===offer&&(!terminal.has(old.status)||isTerminal)&&(stamp>old.updated_at||(stamp===old.updated_at&&priority[status]>=priority[old.status]))&&!(old.status==='paid'&&status==='pending'))){
   d.prepare('INSERT INTO tl_hotmart_orders VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(transaction_id) DO UPDATE SET product=excluded.product,status=excluded.status,amount=excluded.amount,currency=excluded.currency,source=CASE WHEN excluded.source=\'unattributed\' THEN tl_hotmart_orders.source ELSE excluded.source END,updated_at=excluded.updated_at,event_id=excluded.event_id').run(id,offer,String(product?.name||'TemplateLover product').slice(0,200),status,amount,currency,source,old?.created_at??stamp,stamp,eventId);
  }
  if(deliveryEnabled())bindDelivery(d,p,product,id,offer,status);
  d.exec('COMMIT');return {received:true};
 }catch(e){d.exec('ROLLBACK');throw e}
}
// Aggregate server-side page requests. No visitor identifier or request metadata is persisted.
const audienceInterval=300000, audienceRetention=90*86400000, liveAudienceInterval=5000;
let liveAudiencePrunedMinute=-1;
let audiencePrunedDay=-1;
function audienceDatabase(){
 const d=database();
 d.exec("CREATE TABLE IF NOT EXISTS tl_audience_counts(bucket INTEGER NOT NULL,page TEXT NOT NULL,requests INTEGER NOT NULL,PRIMARY KEY(bucket,page)); CREATE TABLE IF NOT EXISTS tl_audience_live(bucket INTEGER NOT NULL,page TEXT NOT NULL,requests INTEGER NOT NULL,PRIMARY KEY(bucket,page))");
 return d;
}
function pruneAudience(d,now){
 const minute=Math.floor(now/60000);
 if(minute!==liveAudiencePrunedMinute){d.prepare('DELETE FROM tl_audience_live WHERE bucket<?').run(now-3600000);liveAudiencePrunedMinute=minute}
 const day=Math.floor(now/86400000);
 if(day!==audiencePrunedDay){d.prepare('DELETE FROM tl_audience_counts WHERE bucket<?').run(now-audienceRetention);audiencePrunedDay=day}
}
export function countAudienceRequest(req,pathname){
 if(!authReady||req.method!=='GET')return;
 const page=pathname.replace(/\/index\.html$/,'').replace(/\/$/,'')||'/';
 if(!pathAllowed(page))return;
 // Exclude known prefetch, non-document fetches, opted-out requests and obvious crawlers.
 if(req.headers['sec-gpc']==='1'||req.headers.dnt==='1'||/prefetch|prerender/i.test(String(req.headers['sec-purpose']||'')+' '+String(req.headers.purpose||'')))return;
 if(req.headers['sec-fetch-dest']&&req.headers['sec-fetch-dest']!=='document')return;
 if(/bot|crawler|spider|slurp|headless|facebookexternalhit/i.test(String(req.headers['user-agent']||'')))return;
 try{
  const now=Date.now(),d=audienceDatabase();pruneAudience(d,now);
  d.prepare('INSERT INTO tl_audience_counts(bucket,page,requests) VALUES(?,?,1) ON CONFLICT(bucket,page) DO UPDATE SET requests=requests+1').run(Math.floor(now/audienceInterval)*audienceInterval,page);
  d.prepare('INSERT INTO tl_audience_live(bucket,page,requests) VALUES(?,?,1) ON CONFLICT(bucket,page) DO UPDATE SET requests=requests+1').run(Math.floor(now/liveAudienceInterval)*liveAudienceInterval,page);
 }catch{} // Analytics must never interrupt a customer request.
}
function liveAudienceReport(now){
 const d=audienceDatabase();pruneAudience(d,now);
 const bucket=Math.floor(now/liveAudienceInterval)*liveAudienceInterval,since=bucket-11*liveAudienceInterval;
 const pages=d.prepare('SELECT page,SUM(requests) AS requests FROM tl_audience_live WHERE bucket>=? AND bucket<=? GROUP BY page ORDER BY requests DESC,page').all(since,bucket);
 const recent=d.prepare('SELECT bucket,page,requests FROM tl_audience_live WHERE bucket>=? AND bucket<=? ORDER BY bucket DESC,page LIMIT 30').all(since,bucket);
 return {windowSeconds:60,bucketSeconds:5,requests:pages.reduce((n,r)=>n+r.requests,0),checkoutRequests:pages.filter(r=>r.page.endsWith('/checkout')).reduce((n,r)=>n+r.requests,0),pages,recent};
}
function audienceReport(req){
 const q=new URL(req.url,'http://localhost').searchParams,range=['1h','24h','7d','30d','90d'].includes(q.get('range'))?q.get('range'):'24h';
 const duration={'1h':3600000,'24h':86400000,'7d':604800000,'30d':2592000000,'90d':7776000000}[range];
 const now=Date.now(),d=audienceDatabase();pruneAudience(d,now);
 const since=Math.floor((now-duration)/audienceInterval)*audienceInterval;
 const pages=d.prepare('SELECT page,SUM(requests) AS requests FROM tl_audience_counts WHERE bucket>=? GROUP BY page ORDER BY requests DESC,page').all(since);
 const step=range==='1h'?audienceInterval:range==='24h'?3600000:86400000;
 const series=d.prepare('SELECT CAST(bucket/? AS INTEGER)*? AS bucket,SUM(requests) AS requests FROM tl_audience_counts WHERE bucket>=? GROUP BY 1 ORDER BY 1').all(step,step,since);
 const checkoutRequests=pages.filter(x=>x.page.endsWith('/checkout')||x.page==='/checkout').reduce((n,x)=>n+x.requests,0);
 return {range,now,requests:pages.reduce((n,x)=>n+x.requests,0),checkoutRequests,pages,series,metric:'page_requests'};
}
const analyticsTimeZone='Africa/Casablanca';
const analyticsDate=new Intl.DateTimeFormat('en-CA',{timeZone:analyticsTimeZone,year:'numeric',month:'2-digit',day:'2-digit'});
function analyticsMidnight(now){
 const today=analyticsDate.format(now);
 // Find the first millisecond of the current local date, including DST changes.
 let lo=now-36*3600000,hi=now;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(analyticsDate.format(mid)===today)hi=mid;else lo=mid+1}
 return lo;
}
function liveReport(req){
 const params=new URL(req.url,'http://localhost').searchParams,requested=params.get('days'),days=requested==='today'?'today':[7,30,90].includes(Number(requested))?Number(requested):30,d=liveDatabase(),now=Date.now(),since=days==='today'?analyticsMidnight(now):now-days*86400000;
 d.prepare('DELETE FROM tl_traffic WHERE created_at<?').run(Date.now()-90*86400000)
 const sums="COUNT(DISTINCT CASE WHEN event='page_view' THEN session_hash END) AS visitors, SUM(CASE WHEN event='page_view' THEN 1 ELSE 0 END) AS pageviews, COUNT(DISTINCT CASE WHEN event='cta_click' THEN session_hash END) AS clickers, SUM(CASE WHEN event='cta_click' THEN 1 ELSE 0 END) AS clicks, COUNT(DISTINCT CASE WHEN event='checkout_view' THEN session_hash END) AS checkout_visitors, SUM(CASE WHEN event='bundle_select' THEN 1 ELSE 0 END) AS upgrades";
 const totals=d.prepare('SELECT '+sums+' FROM tl_traffic WHERE created_at>=?').get(since);
 const sources=d.prepare('SELECT source,medium,campaign,'+sums+' FROM tl_traffic WHERE created_at>=? GROUP BY source,medium,campaign ORDER BY visitors DESC,clicks DESC LIMIT 250').all(since);
 const pages=d.prepare('SELECT page,'+sums+' FROM tl_traffic WHERE created_at>=? GROUP BY page ORDER BY pageviews DESC').all(since);
 const orders=d.prepare('SELECT transaction_id,product,offer_code,status,amount,currency,source,created_at,updated_at FROM tl_hotmart_orders WHERE created_at>=? ORDER BY created_at DESC LIMIT 250').all(since);
 const orderCounts=d.prepare('SELECT status,COUNT(*) AS count FROM tl_hotmart_orders WHERE created_at>=? GROUP BY status').all(since);
 const revenue=d.prepare("SELECT currency,COUNT(*) AS count,SUM(amount) AS gross FROM tl_hotmart_orders WHERE created_at>=? AND status='paid' GROUP BY currency").all(since);
 return {days,since,timeZone:analyticsTimeZone,totals,sources,pages,orders,orderCounts,revenue,webhookConfigured:!!hotmartToken,offerCodes:[...new Set([...hotmartOffers,...Object.values(offerSettings()).filter(Boolean)])],limit:250};
}

const limits=new Map()
function allow(key,max,ms){const now=Date.now();if(limits.size>5000)for(const [k,v] of limits)if(v.until<now)limits.delete(k);let v=limits.get(key);if(!v||v.until<now){limits.set(key,{count:1,until:now+ms});return true}return ++v.count<=max}
function json(res,code,body,extra={}){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow',...extra});res.end(JSON.stringify(body))}
async function body(req){if(!(req.headers['content-type']||'').startsWith('application/json'))throw Object.assign(Error('JSON required'),{status:415});let chunks=[],n=0;for await(const b of req){n+=b.length;if(n>8192)throw Object.assign(Error('Request too large'),{status:413});chunks.push(b)}try{return JSON.parse(Buffer.concat(chunks).toString())}catch{throw Object.assign(Error('Invalid JSON'),{status:400})}}
const session=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('tl_admin='))?.slice(9)
const cookie=(v,age)=>'tl_admin='+v+'; Path=/api/commerce; HttpOnly; SameSite=Strict; Max-Age='+age+(localHttp?'':'; Secure')
const sessionHash=v=>hash(adminEmail+'\0'+adminHash+'\0'+v)
function authorized(req){const v=session(req);return !!(authReady&&v&&v.length===43&&database().prepare('SELECT 1 FROM sessions WHERE token_hash=? AND expires>?').get(sessionHash(v),Date.now()))}
// A shared persistent cap protects across Passenger workers and process restarts.
function reserveLogin(){
 const d=database(),now=Date.now()
 d.exec('BEGIN IMMEDIATE')
 try{
  d.prepare('DELETE FROM login_limits WHERE expires<=?').run(now)
  const r=d.prepare('SELECT attempts FROM login_limits WHERE key=?').get('admin')
  if(r&&r.attempts>=8){d.exec('COMMIT');return false}
  d.prepare('INSERT INTO login_limits VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET attempts=attempts+1').run('admin',1,now+900000)
  d.exec('COMMIT');return true
 }catch(e){d.exec('ROLLBACK');throw e}
}
function checkPassword(value){
 if(!credential||typeof value!=='string'||value.length>512)return false
 const actual=scryptSync(value,Buffer.from(credential[1],'hex'),64)
 return timingSafeEqual(actual,Buffer.from(credential[2],'hex'))
}
export function commerceHealth(){
 if(!authReady)return {ok:false,auth:'not-configured',checkout:'disabled'}
 try{database().prepare('SELECT 1').get();return {ok:true,auth:'ready',checkout:enabled?(useStripe?'stripe-test':'manual-test'):'disabled'}}
 catch{return {ok:false,auth:'storage-unavailable',checkout:'disabled'}}
}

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
 if(p==='/hotmart/webhook'&&m==='POST'){if(!hotmartToken||!authReady)return reply(503,{error:'Hotmart webhook not configured'});return reply(200,await readWebhook(req))}
 if(p==='/hotmart/attempt'&&m==='POST'){
  if(!deliveryEnabled())return reply(503,{error:'Direct delivery is not configured'});
  if(req.headers.origin!==origin)return reply(403,{error:'Origin not allowed'});
  if(!allow('delivery-attempt:'+req.socket.remoteAddress,600,60000))return reply(429,{error:'Try again later'});
  const a=await createDeliveryAttempt(req);
  return reply(201,{ref:a.ref,offer:a.offer},{'Set-Cookie':buyerCookieHeader(a.browser)});
 }
 if(p==='/hotmart/status'&&m==='GET'){
  if(!deliveryEnabled())return reply(200,{enabled:false,orders:[]});
  if(!allow('delivery-status:'+req.socket.remoteAddress,3000,60000))return reply(429,{error:'Try again later'});
  const ref=new URL(req.url,'http://localhost').searchParams.get('ref');
  if(ref&&!refValid(ref))return reply(400,{error:'Invalid reference'});
  return reply(200,{enabled:true,orders:deliveryStatus(req,ref)});
 }
 const guideMatch=p.match(/^\/hotmart\/download\/(tl_[a-f0-9]{40})$/);
 if(guideMatch&&m==='GET'){
  if(!deliveryEnabled())return reply(404,{error:'Not found'});
  const row=buyerOrders(req,guideMatch[1])[0];
  if(!row)return reply(404,{error:'Not found'});
  if(row.status!=='paid')return reply(403,{error:'Payment not confirmed'});
  const path=privateGuide(row.product_key);
  if(!path)return reply(503,{error:'Download unavailable; use your Hotmart purchase email'});
  const pdf=readFileSync(path);
  if(pdf.subarray(0,5).toString()!=='%PDF-')return reply(503,{error:'Download unavailable; use your Hotmart purchase email'});
  res.writeHead(200,{'Content-Type':'application/pdf','Content-Length':pdf.length,'Content-Disposition':'attachment; filename="'+deliveryFiles[row.product_key]+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(pdf);return true;
 }
 if(p==='/track'&&m==='POST'){if(!authReady)return reply(503,{error:'Analytics storage not configured'});if(req.headers.origin!==origin)return reply(403,{error:'Origin not allowed'});if(!allow('track:'+req.socket.remoteAddress,1200,60000))return reply(429,{error:'Try again later'});await liveTrack(req);return reply(200,{ok:true})}
 if(p==='/offers'&&m==='GET'){if(!authReady)return reply(503,{error:'Checkout configuration unavailable'});return reply(200,{offers:offerSettings()})}
 if(p==='/config'&&m==='GET')return reply(200,{mode:enabled?(useStripe?'stripe':'test'):authReady?'admin-only':'disabled',provider:useStripe?'stripe':'manual',price:2499,currency:'USD'})
 if(!enabled&&!p.startsWith('/admin/'))return reply(503,{error:'Checkout is not open. Test mode is not configured.'})
 if(p.startsWith('/admin/')&&!authReady)return reply(503,{error:'Administrator access is not configured.'})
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
  if(!reserveLogin())return reply(429,{error:'Too many attempts. Try again in 15 minutes.'})
  const v=await body(req),guess=typeof v?.password==='string'?v.password:'', email=typeof v?.email==='string'?v.email.trim().toLowerCase():''
  const valid=checkPassword(guess)
  if(!valid||email!==adminEmail)return reply(401,{error:'Invalid credentials'})
  const t=token();database().prepare('DELETE FROM login_limits WHERE key=?').run('admin');database().prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now());const old=session(req);if(old)database().prepare('DELETE FROM sessions WHERE token_hash=?').run(sessionHash(old));database().prepare('INSERT INTO sessions VALUES(?,?)').run(sessionHash(t),Date.now()+28800000)
  return reply(200,{ok:true},{'Set-Cookie':cookie(t,28800)})
 }
 if(p.startsWith('/admin/')){
  if(!authorized(req))return reply(401,{error:'Sign in required'})
  if(p==='/admin/session'&&m==='GET')return reply(200,{ok:true})
  if(p==='/admin/audience'&&m==='GET')return reply(200,audienceReport(req))
  if(p==='/admin/live'&&m==='GET')return reply(200,liveReport(req))
  if(p==='/admin/realtime'&&m==='GET')return reply(200,realtimeReport(req))
  if(p==='/admin/offers'&&m==='GET')return reply(200,{offers:offerSettings()})
  if(p==='/admin/offers'&&m==='POST')return reply(200,await saveOfferSettings(req))
  if(p==='/admin/logout'&&m==='POST'){database().prepare('DELETE FROM sessions WHERE token_hash=?').run(sessionHash(session(req)));return reply(200,{ok:true},{'Set-Cookie':cookie('',0)})}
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
