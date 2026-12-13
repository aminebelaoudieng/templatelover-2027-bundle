import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomUUID, scryptSync, createHash } from 'node:crypto'
import { createServer } from 'node:net'
import { DatabaseSync } from 'node:sqlite'
test('live presence, consent event validation, offer settings, webhook and session protection',async()=>{
 const port=await new Promise((resolve,reject)=>{const s=createServer();s.on('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p))})})
 const origin='http://127.0.0.1:'+port,dir=mkdtempSync(join(tmpdir(),'tl-live-')),password=randomBytes(24).toString('hex'),salt=randomBytes(16),hottok=randomBytes(24).toString('hex')
 const env={...process.env,PORT:String(port),COMMERCE_ORIGIN:origin,COMMERCE_COOKIE_SECURE:'false',COMMERCE_ADMIN_EMAIL:'admin@example.com',COMMERCE_ADMIN_PASSWORD_HASH:'scrypt$'+salt.toString('hex')+'$'+scryptSync(password,salt,64).toString('hex'),COMMERCE_DATA_DIR:dir,COMMERCE_TEST_MODE:'false',HOTMART_HOTTOK:hottok,HOTMART_DIRECT_DELIVERY:'true',HOTMART_OFFER_CODES:'',STRIPE_SECRET_KEY:'',STRIPE_WEBHOOK_SECRET:''}
 mkdirSync(join(dir,'delivery'));
 for(const [key,filename] of Object.entries({"habit-goal-tracker":"TemplateLover-Habit-Goal-Tracker-Access-Guide.pdf","fitness-tracker":"TemplateLover-Weight-Loss-Fitness-Tracker-Access-Guide.pdf","budget-planner":"TemplateLover-Monthly-Budget-Planner-Access-Guide.pdf","bundle":"TemplateLover-2027-Life-Reset-Bundle-Access-Guide.pdf"}))writeFileSync(join(dir,'delivery',filename),'%PDF-1.4\n'+key);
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
      if (route === 'thank-you' || route === 'payment-pending') {
        assert.ok(!html.includes('https://consumer.hotmart.com/'));
        assert.ok(html.includes('id="delivery-check"'));
        assert.ok(html.includes('v=confirmation-4'));
      } else assert.ok(html.includes('https://consumer.hotmart.com/'));
      if (route === 'thank-you') {
        assert.ok(html.includes('your planner download link will appear here'));
        assert.ok(html.includes('Spam or Junk'));
        assert.ok(html.includes('<a href="/access">View access instructions</a>'));
        assert.ok(html.includes('.delivery-row .download-button{background:#287548'));
        assert.ok(html.includes('id="payment-confirmed-icon" aria-hidden="true" hidden'));
      }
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
  assert.equal((await call('/admin/audience')).status,401)
  assert.equal((await fetch(origin+'/admin/audience')).status,200)
  const pageHeaders={'User-Agent':'Mozilla/5.0','Sec-Fetch-Dest':'document'};
  for(const path of ['/','/products','/budget-planner','/budget-planner/checkout','/budget-planner/checkout']){
   const r=await fetch(origin+path+'?email=private@example.com',{headers:pageHeaders});assert.equal(r.status,200);await r.text();
  }
  for(const headers of [{...pageHeaders,'Sec-GPC':'1'},{...pageHeaders,DNT:'1'},{...pageHeaders,'Sec-Purpose':'prefetch'},{...pageHeaders,'User-Agent':'Googlebot'},{...pageHeaders,'Sec-Fetch-Dest':'empty'}]){const r=await fetch(origin+'/budget-planner',{headers});await r.text()}
  await fetch(origin+'/budget-planner',{method:'HEAD',headers:pageHeaders});
  assert.equal((await call('/admin/realtime')).status,401)
  assert.equal((await call('/admin/offers')).status,401)
  const defaults=(await call('/offers').then(r=>r.json())).offers
  assert.equal(defaults.bundle,'ixyvdrvx');assert.equal(defaults['habit-goal-tracker'],'')
  const offers={'habit-goal-tracker':'habit-test-1','fitness-tracker':'fitness-test-1','budget-planner':'budget-test-1',bundle:'bundle-test-1'}
  assert.equal((await post('/admin/offers',{offers})).status,401)
  const login=await post('/admin/login',{email:'admin@example.com',password});assert.equal(login.status,200)
  const Cookie=login.headers.get('set-cookie').split(';')[0],auth={Cookie}
  const report=async(path)=>{const r=await call(path,{headers:auth});assert.equal(r.status,200);return r.json()}
  const adminPage=await fetch(origin+'/admin/realtime',{headers:pageHeaders});assert.equal(adminPage.status,200);await adminPage.text();
  const beforeConsent=await report('/admin/realtime');
  assert.equal(beforeConsent.active,0);assert.equal(beforeConsent.sessions.length,0);
  assert.equal(beforeConsent.audience.requests,5);assert.equal(beforeConsent.audience.checkoutRequests,2);
  assert.equal(beforeConsent.audience.pages.find(x=>x.page==='/budget-planner').requests,1);
  assert.ok(beforeConsent.audience.recent.length>0);
  assert.ok(!JSON.stringify(beforeConsent.audience).includes('private@example.com'));
  const audience=await report('/admin/audience?range=1h');
  assert.equal(audience.requests,5);assert.equal(audience.checkoutRequests,2);
  assert.equal(audience.pages.find(x=>x.page==='/budget-planner').requests,1);
  assert.ok(!JSON.stringify(audience).includes('private@example.com'));
  const auditDb=new DatabaseSync(join(dir,'orders.sqlite'));
  assert.deepEqual(auditDb.prepare('PRAGMA table_info(tl_audience_counts)').all().map(x=>x.name),['bucket','page','requests']);
  assert.deepEqual(auditDb.prepare('PRAGMA table_info(tl_audience_live)').all().map(x=>x.name),['bucket','page','requests']);
  auditDb.close();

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
  const today=await report('/admin/live?days=today');
  assert.equal(today.days,'today');assert.equal(today.timeZone,'Africa/Casablanca');
  const localDay=new Intl.DateTimeFormat('en-CA',{timeZone:today.timeZone,year:'numeric',month:'2-digit',day:'2-digit'});
  assert.equal(localDay.format(today.since),localDay.format(Date.now()));
  assert.notEqual(localDay.format(today.since-1),localDay.format(today.since));
  const boundaryDb=new DatabaseSync(join(dir,'orders.sqlite'));
  const insert=boundaryDb.prepare('INSERT INTO tl_traffic(id,session_hash,event,page,target,source,medium,campaign,created_at) VALUES(?,?,?,?,?,?,?,?,?)');
  insert.run('today-boundary-before','old-session','page_view','/products','','direct','','',today.since-1);
  insert.run('today-boundary-at','new-session','page_view','/products','','direct','','',today.since);
  const filtered=await report('/admin/live?days=today');
  assert.equal(filtered.pages.find(r=>r.page==='/products').pageviews,1);
  assert.equal((await report('/admin/live?days=7')).pages.find(r=>r.page==='/products').pageviews,2);
  boundaryDb.prepare("DELETE FROM tl_traffic WHERE id IN ('today-boundary-before','today-boundary-at')").run();
  boundaryDb.close();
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
  // Two separate buyers, same timestamp, even for the same product.
  const attempt=async(product,Cookie)=>{const r=await post('/hotmart/attempt',{product},Cookie?{Cookie}:{});assert.equal(r.status,201);const cookie=r.headers.get('set-cookie');assert.match(cookie,/HttpOnly; SameSite=Lax/);return {...await r.json(),cookie:cookie.split(';')[0]}};
  const [a,b]=await Promise.all([attempt('budget-planner'),attempt('fitness-tracker')]);
  assert.notEqual(a.ref,b.ref);assert.notEqual(a.cookie,b.cookie);
  const status=async(buyer,ref=buyer.ref)=>(await call('/hotmart/status?ref='+ref,{headers:{Cookie:buyer.cookie}}).then(r=>r.json())).orders;
  const dl=(buyer,ref=buyer.ref)=>call('/hotmart/download/'+ref,{headers:{Cookie:buyer.cookie}});
  assert.equal((await status(a))[0].status,'awaiting');assert.equal((await dl(a)).status,403);
  assert.deepEqual(await status(a,b.ref),[]);assert.equal((await dl(a,b.ref)).status,404);
  assert.equal((await call('/hotmart/download/'+a.ref)).status,404);
  assert.equal((await post('/hotmart/attempt',{product:'bundle'},{Origin:'https://evil.example'})).status,403);
  const stamp=Date.now();
  const make=(buyer,transaction,productId,event='PURCHASE_APPROVED',time=stamp)=>({version:'2.0.0',id:randomUUID(),creation_date:time,event,data:{product:{id:productId,name:'Test guide'},purchase:{transaction,offer:{code:buyer.offer},full_price:{value:9.99,currency_value:'USD'},origin:{sck:buyer.ref}}}});
  const webhook=(v,key=hottok)=>post('/hotmart/webhook',v,{'X-HOTMART-HOTTOK':key});
  const wa=make(a,'HPDELIVERYA',9236485),wb=make(b,'HPDELIVERYB',9236451);
  assert.equal((await webhook(wa,'wrong')).status,401);
  assert.equal((await status(a))[0].status,'awaiting');
  assert.equal((await webhook(make(a,'HPWRONGPRODUCT',9236451))).status,200);
  assert.equal((await status(a))[0].status,'awaiting');
  const missing=make(a,'HPMISSINGREF',9236485);delete missing.data.purchase.origin.sck;
  assert.equal((await webhook(missing)).status,200);assert.equal((await status(a))[0].status,'awaiting');
  const pending=make(a,'HPDELIVERYA',9236485,'PURCHASE_BILLET_PRINTED',stamp-1);
  assert.equal((await webhook(pending)).status,200);assert.equal((await status(a))[0].status,'pending');
  assert.equal((await dl(a)).status,403);
  const results=await Promise.all([webhook(wa),webhook(wb)]);assert.ok(results.every(r=>r.status===200));
  assert.equal((await status(a))[0].status,'paid');assert.equal((await status(b))[0].status,'paid');
  const budgetResponse=await dl(a);assert.equal(budgetResponse.headers.get('content-disposition'),'attachment; filename="TemplateLover-Monthly-Budget-Planner-Access-Guide.pdf"');assert.match(await budgetResponse.text(),/budget-planner/);assert.match(await (await dl(b)).text(),/fitness-tracker/);
  assert.equal((await dl(b,a.ref)).status,404);
  assert.equal((await webhook(wa).then(r=>r.json())).duplicate,true);
  const second=await attempt('budget-planner',a.cookie);assert.equal(second.cookie,a.cookie);
  assert.equal((await webhook(make(second,'HPDELIVERYA',9236485,'PURCHASE_APPROVED',stamp+2))).status,200);
  assert.equal((await status(second))[0].status,'awaiting');
  assert.equal((await webhook(make(a,'HPDELIVERYA',9236485,'PURCHASE_REFUNDED',stamp+3))).status,200);
  assert.equal((await dl(a)).status,403);
  assert.equal((await webhook(make(a,'HPDELIVERYA',9236485,'PURCHASE_APPROVED',stamp+4))).status,200);
  assert.equal((await dl(a)).status,403);
  assert.equal((await dl(b)).status,200);
  const expireDb=new DatabaseSync(join(dir,'orders.sqlite'));expireDb.prepare('UPDATE tl_delivery_attempts SET expires_at=? WHERE ref=?').run(Date.now()-1,b.ref);expireDb.close();
  assert.equal((await dl(b)).status,404);
  assert.equal((await post('/admin/logout',{},auth)).status,200)
  assert.equal((await call('/admin/realtime',{headers:auth})).status,401)
 }finally{child.kill();await new Promise(r=>child.once('exit',r));rmSync(dir,{recursive:true,force:true})}
})
