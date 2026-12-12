import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes,scryptSync } from 'node:crypto'
import { createServer } from 'node:net'
test('admin auth independent of Stripe, cookie, logout, routes',async()=>{
 const port=await new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})
 const origin='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'tl-auth-')),password=randomBytes(24).toString('hex'),salt=randomBytes(16)
 const env={...process.env,PORT:String(port),COMMERCE_ORIGIN:origin,COMMERCE_COOKIE_SECURE:'false',COMMERCE_ADMIN_EMAIL:'admin@example.com',COMMERCE_ADMIN_PASSWORD_HASH:'scrypt$'+salt.toString('hex')+'$'+scryptSync(password,salt,64).toString('hex'),COMMERCE_DATA_DIR:dir,COMMERCE_TEST_MODE:'false',STRIPE_SECRET_KEY:'',STRIPE_WEBHOOK_SECRET:''}
 const child=spawn(process.execPath,['server.js'],{env,stdio:'ignore'})
 const call=(p,opts)=>fetch(origin+p,opts)
 const post=(p,body,cookie)=>call(p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)})
 try{
  let health;for(let i=0;i<50;i++){try{health=await call('/healthz');break}catch{await new Promise(r=>setTimeout(r,100))}}
  assert.equal(health?.status,200);const info=await health.json();assert.equal(info.checkout,'disabled');assert.equal(info.routerRevision,'clean-products-v3')
  assert.equal((await call('/admin/orders')).status,200)
  for(const alias of ['/products/','/products.html','/products/index.html']){const response=await call(alias+'?utm_source=test',{redirect:'manual'});assert.equal(response.status,308,alias);assert.equal(response.headers.get('location'),'/products?utm_source=test',alias)}
  for(const p of ['/products']){
   const response=await call(p);assert.equal(response.status,200,p);
   const html=await response.text();assert.equal((html.match(/<article class="product">/g)||[]).length,3,p);assert.ok(!html.includes('$24.99'),p);assert.ok(!html.includes('href="/products/index.html"'),p);
   for(const slug of ['habit-goal-tracker','fitness-tracker','budget-planner'])assert.ok(html.includes('href="/'+slug+'"'),p);
  }
  for(const p of ['/habit-goal-tracker','/fitness-tracker','/budget-planner','/habit-goal-tracker/checkout','/fitness-tracker/checkout','/budget-planner/checkout']){
   assert.equal((await call(p)).status,200,p)
  }
  assert.equal((await call('/missing-catalogue-route')).status,404)
  for(const path of ['/checkout','/habit-goal-tracker/checkout','/fitness-tracker/checkout','/budget-planner/checkout']){
   const r=await call(path);assert.equal(r.status,200,path);const html=await r.text();
   assert.ok(html.includes('data-offer-key='),path);assert.ok(html.includes('/assets/tl-checkout-v2.js'),path);
   assert.ok(!html.includes('index-cpanel-media-v1.js'),path);
  }
  const compressed=await call('/assets/index-cpanel-media-v1.js',{headers:{'Accept-Encoding':'gzip'}});
  assert.equal(compressed.headers.get('content-encoding'),'gzip');assert.ok((await compressed.text()).length>100000);
  const uncompressed=await call('/assets/index-cpanel-media-v1.js',{headers:{'Accept-Encoding':'gzip;q=0, identity'}});
  assert.equal(uncompressed.headers.get('content-encoding'),null);
  assert.equal((await call('/images/habits/03.preview.webp')).headers.get('cache-control'),'public, max-age=3600');
  assert.equal((await call('/api/commerce/admin/orders')).status,401)
  assert.equal((await call('/api/commerce/config').then(r=>r.json())).mode,'admin-only')
  assert.equal((await post('/api/commerce/admin/login',{email:'wrong@example.com',password})).status,401)
  const login=await post('/api/commerce/admin/login',{email:'admin@example.com',password});assert.equal(login.status,200);const raw=login.headers.get('set-cookie');assert.match(raw,/HttpOnly/);assert.match(raw,/SameSite=Strict/);const cookie=raw.split(';')[0]
  assert.equal((await call('/api/commerce/admin/orders',{headers:{Cookie:cookie}})).status,200)
  assert.equal((await post('/api/commerce/orders',{customer:'Test Person',email:'test@example.com'})).status,503)
  assert.equal((await post('/api/commerce/admin/logout',{},cookie)).status,200)
  assert.equal((await call('/api/commerce/admin/orders',{headers:{Cookie:cookie}})).status,401)
 }finally{child.kill();await new Promise(r=>child.once('exit',r));rmSync(dir,{recursive:true,force:true})}
})
