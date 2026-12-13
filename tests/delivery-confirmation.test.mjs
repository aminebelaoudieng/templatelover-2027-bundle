import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const script=readFileSync(new URL('../public/assets/tl-delivery-v1.js',import.meta.url),'utf8');
const ref='tl_'+'a'.repeat(40),other='tl_'+'b'.repeat(40);
const order=(status,download=null,id=ref)=>({ref:id,product:'budget-planner',status,download});
async function page(path,rows,stored=ref){
 let current=rows,id=0;const timers=new Map(),redirects=[],urls=[],nodes=new Map();
 const node=()=>({hidden:false,disabled:false,textContent:'',children:[],append(x){this.children.push(x)},replaceChildren(){this.children=[]},addEventListener(n,fn){this[n]=fn}});
 for(const k of ['delivery-panel','delivery-results','delivery-message','delivery-check','payment-confirmed-icon','delivery-intro','spinner'])nodes.set(k,node());
 nodes.get('payment-confirmed-icon').hidden=true;
 const context={document:{getElementById:k=>nodes.get(k),querySelector:()=>nodes.get('spinner'),createElement:node},location:{pathname:path,replace:x=>redirects.push(x)},sessionStorage:{getItem:()=>stored},window:{addEventListener(){}},AbortSignal,encodeURIComponent,setTimeout:(fn,ms)=>{timers.set(++id,{fn,ms});return id},clearTimeout:id=>timers.delete(id),fetch:async url=>{urls.push(url);return {ok:true,json:async()=>({enabled:true,orders:current})}}};
 vm.runInNewContext(script,context);
 const flush=()=>new Promise(r=>setImmediate(r));await flush();
 return {nodes,redirects,timers,urls,change:async rows=>{current=rows;nodes.get('delivery-check').click();await flush()},fire:async ms=>{const entry=[...timers].find(([,t])=>t.ms===ms);assert.ok(entry);timers.delete(entry[0]);entry[1].fn();await flush()}};
}
test('pending moves to confirmation after 8 seconds without claiming payment',async()=>{
 const p=await page('/payment-pending',[order('pending')]);
 assert.equal(p.nodes.get('spinner').hidden,false);
 assert.equal(p.nodes.get('delivery-results').children.length,0);
 assert.deepEqual(p.redirects,[]);
 await p.fire(8000);assert.deepEqual(p.redirects,['/thank-you']);
});
test('pending redirects immediately on verified payment but not on a failed payment',async()=>{
 const p=await page('/payment-pending',[order('paid')]);assert.deepEqual(p.redirects,['/thank-you']);
 const failed=await page('/payment-pending',[order('refunded')]);assert.deepEqual(failed.redirects,[]);assert.equal(failed.nodes.get('spinner').hidden,true);assert.equal(failed.timers.size,0);
});
test('confirmation polls the matching checkout and reveals the download only after approval',async()=>{
 const p=await page('/thank-you',[order('pending')]);
 assert.equal(p.nodes.get('payment-confirmed-icon').hidden,true);
 assert.equal(p.nodes.get('delivery-check').hidden,false);
 assert.match(p.nodes.get('delivery-message').textContent,/being processed/);
 const download='/api/commerce/hotmart/download/'+ref;
 await p.change([order('paid',download)]);
 assert.equal(p.nodes.get('payment-confirmed-icon').hidden,false);
 assert.equal(p.nodes.get('spinner').hidden,true);
 assert.equal(p.nodes.get('delivery-results').children[0].children[1].href,download);
 assert.equal(p.nodes.get('delivery-results').children[0].children[1].className,'button download-button');
 assert.equal(p.nodes.get('delivery-check').hidden,true);
 assert.match(p.nodes.get('delivery-intro').textContent,/using the access instructions sent to your email/);
 assert.equal(p.urls[0],'/api/commerce/hotmart/status?ref='+ref);
 await p.change([order('refunded')]);assert.equal(p.nodes.get('payment-confirmed-icon').hidden,true);
 assert.equal(p.nodes.get('delivery-check').hidden,false);
 assert.equal(p.nodes.get('delivery-results').children[0].children.length,1);
});
test('confirmation does not present an older purchase when the checkout reference is missing or different',async()=>{
 for(const stored of ['',other]){
  const p=await page('/thank-you',[order('paid','/api/commerce/hotmart/download/'+ref)],stored);
  assert.equal(p.nodes.get('payment-confirmed-icon').hidden,true);
  assert.equal(p.nodes.get('delivery-results').children.length,0);
 }
});

test('My purchases lists multiple distinct downloads and keeps verification for unfinished purchases',async()=>{
 const a=order('paid','/api/commerce/hotmart/download/'+ref);
 const b={...order('paid','/api/commerce/hotmart/download/'+other,other),product:'fitness-tracker'};
 const p=await page('/access',[a,b]);
 assert.equal(p.urls[0],'/api/commerce/hotmart/status');
 assert.equal(p.nodes.get('delivery-results').children.length,2);
 assert.equal(p.nodes.get('delivery-results').children[0].children[1].href,a.download);
 assert.equal(p.nodes.get('delivery-results').children[1].children[1].href,b.download);
 assert.equal(p.nodes.get('delivery-check').hidden,true);
 assert.match(p.nodes.get('delivery-message').textContent,/2 planners/);
 await p.change([a,{...b,status:'pending',download:null}]);
 assert.equal(p.nodes.get('delivery-check').hidden,false);
 assert.equal(p.nodes.get('delivery-results').children[1].children[1].textContent,'Awaiting payment confirmation.');
 await p.change([a,{...b,status:'awaiting',download:null}]);
 assert.equal(p.nodes.get('delivery-results').children.length,1);
 assert.equal(p.nodes.get('delivery-check').hidden,false);
});
