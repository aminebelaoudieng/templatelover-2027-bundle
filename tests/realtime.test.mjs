import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomUUID, scryptSync, createHash } from 'node:crypto'
import { createServer } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
test('live presence, consent event validation, offer settings, webhook and session protection',async()=>{
 const port=await new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})
 const origin='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'tl-live-')),password=randomBytes(24).toString('hex'),salt=randomBytes(16),hottok=randomBytes(24).toString('hex')
 const env={...process.env,PORT:String(port),COMMERCE_ORIGIN:origin,COMMERCE_COOKIE_SECURE:'false',COMMERCE_ADMIN_EMAIL:'admin@example.com',COMMERCE_ADMIN_PASSWORD_HASH:'scrypt$'+salt.toString('hex')+'$'+scryptSync(password,salt,64).toString('hex'),COMMERCE_DATA_DIR:dir,COMMERCE_TEST_MODE:'false',HOTMART_HOTTOK:hottok,HOTMART_OFFER_CODES:'',STRIPE_SECRET_KEY:'',STRIPE_WEBHOOK_SECRET:''}
 const child=spawn(process.execPath,['server.js'],{env,stdio:'ignore'})
 const call=(p,opts={})=>fetch(origin+'/api/commerce'+p,opts)
 const post=(p,value,headers={})=>call(p,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(value)})
 try{
  let health;for(let i=0;i<50;i++){try{health=await fetch(origin+'/healthz');break}catch{await new Promise(r=>setTimeout(r,100))}}
  assert.equal(health?.status,200)
  for (const [route, title] of [['thank-you','Thank you for your purchase!'],['payment-pending','Your payment is pending'],['payment-review','Your payment is under review'],['access','Access your planners']]) {
    for (const suffix of ['', '/', '/index.html']) {
      const response = await fetch(origin+'/'+route+suffix+'?transaction=UNVERIFIED');
      assert.equal(response.status,200);
      assert.match(response.headers.get('content-type'), /text\/html/);
      const html = await response.text();
      assert.ok(html.includes(title));
      assert.ok(html.includes('https://consumer.hotmart.com/'));
      assert.ok(html.includes('noindex,nofollow'));
      assert.ok(!html.includes('UNVERIFIED'));
      if (route === 'payment-pending') {
        assert.ok(html.includes('class="payment-spinner"'));
        assert.ok(html.includes('@keyframes payment-spin'));
        assert.ok(html.includes('prefers-reduced-motion:reduce'));
        assert.ok(!html.includes('What happens next?'));
        assert.ok(html.includes('No need to pay again'));
      }
    }
  }
  assert.equal((await call('/admin/realtime')).status,401)
  assert.equal((await call('/admin/offers')).status,401)
  const defaults=(await call('/offers').then(r=>r.json())).offers
  assert.equal(defaults.bundle,'ixyvdrvx');assert.equal(defaults['habit-goal-tracker'],'')
  const offers={'habit-goal-tracker':'habit-test-1','fitness-tracker':'fitness-test-1','budget-planner':'budget-test-1',bundle:'bundle-test-1'}
  assert.equal((await post('/admin/offers',{offers})).status,401)
  const login=await post('/admin/login',{email:'admin@example.com',password});assert.equal(login.status,200)
  const Cookie=login.headers.get('set-cookie').split(';')[0],auth={Cookie}
  const report=async(path)=>{const r=await call(path,{headers:auth});assert.equal(r.status,200);return r.json()}
  assert.equal((await post('/admin/offers',{offers:{...offers,bundle:offers['habit-goal-tracker']}},auth)).status,400)
  assert.equal((await post('/admin/offers',{offers:{...offers,'habit-goal-tracker':'ixyvdrvx'}},auth)).status,409)
  assert.equal((await post('/admin/offers',{offers},{...auth,Origin:'https://evil.example'})).status,403)
  assert.equal((await post('/admin/offers',{offers},auth)).status,200)
  assert.deepEqual((await call('/offers').then(r=>r.json())).offers,offers)
  const session=randomUUID(),base={session,source:'facebook',medium:'paid_social',campaign:'winter',device:'mobile'}
  const event=(event,page,target='',id=randomUUID())=>post('/track',{...base,event,page,target,id})
  assert.equal((await event('interaction','/habit-goal-tracker','arbitrary_text')).status,400)
  assert.equal((await post('/track',{...base,id:randomUUID(),event:'heartbeat',page:'/',target:''},{Origin:'https://evil.example'})).status,403)
  assert.equal((await event('page_view','/habit-goal-tracker')).status,200)
  assert.equal((await event('heartbeat','/habit-goal-tracker')).status,200)
  const click=randomUUID();assert.equal((await event('cta_click','/habit-goal-tracker','/habit-goal-tracker/checkout',click)).status,200)
  assert.equal((await event('cta_click','/habit-goal-tracker','/habit-goal-tracker/checkout',click)).status,200)
  assert.equal((await event('checkout_view','/habit-goal-tracker/checkout')).status,200)
  assert.equal((await event('bundle_select','/habit-goal-tracker/checkout')).status,200)
  assert.equal((await event('interaction','/habit-goal-tracker/checkout','faq_open')).status,200)
  const live=await report('/admin/realtime');assert.equal(live.active,1);assert.equal(live.checkout,1);assert.equal(live.sessions[0].source,'facebook');assert.equal(live.sessions[0].device,'mobile');assert.equal(live.recent.length,5)
  const journey=await report('/admin/realtime?visitor='+live.sessions[0].visitor);assert.equal(journey.journey.length,5);assert.equal(journey.journey.filter(e=>e.event==='cta_click').length,1)
  const stats=await report('/admin/live?days=7');assert.equal(stats.totals.visitors,1);assert.equal(stats.totals.clicks,1);assert.equal(stats.totals.upgrades,1)
  const db=new DatabaseSync(join(dir,'orders.sqlite'));db.prepare('UPDATE tl_presence SET last_seen=? WHERE session_hash=?').run(Date.now()-46000,createHash('sha256').update(session).digest('hex'));db.close()
  assert.equal((await report('/admin/realtime')).active,0)
  const evt={version:'2.0.0',id:randomUUID(),creation_date:Date.now(),event:'PURCHASE_APPROVED',data:{product:{name:'Bundle'},purchase:{transaction:'HPTEST1',offer:{code:'bundle-test-1'},full_price:{value:24.99,currency_value:'USD'},origin:{src:'facebook'}}}}
  assert.equal((await post('/hotmart/webhook',evt,{'X-HOTMART-HOTTOK':'wrong'})).status,401)
  assert.equal((await post('/hotmart/webhook',evt,{'X-HOTMART-HOTTOK':hottok})).status,200)
  assert.equal((await post('/hotmart/webhook',evt,{'X-HOTMART-HOTTOK':hottok}).then(r=>r.json())).duplicate,true)
  assert.equal((await report('/admin/realtime')).purchases[0].status,'paid')
  const updated={...offers,bundle:'bundle-test-2'};assert.equal((await post('/admin/offers',{offers:updated},auth)).status,200)
  const refund={...evt,id:randomUUID(),creation_date:Date.now()+1,event:'PURCHASE_REFUNDED'}
  assert.equal((await post('/hotmart/webhook',refund,{'X-HOTMART-HOTTOK':hottok})).status,200)
  assert.equal((await report('/admin/live')).orders[0].status,'refunded')
  assert.equal((await post('/admin/logout',{},auth)).status,200)
  assert.equal((await call('/admin/realtime',{headers:auth})).status,401)
 }finally{child.kill();await new Promise(r=>child.once('exit',r));rmSync(dir,{recursive:true,force:true})}
})
