import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('All checkout summaries contain a disabled payment jump and use the new loader',()=>{
 for(const route of ['checkout','habit-goal-tracker/checkout','fitness-tracker/checkout','budget-planner/checkout']){
  const path=route+'/index.html',html=read('public/'+path);
  assert.equal(html,read('dist/'+path));
  assert.match(html,/<button[^>]*id="payment-jump"[^>]*disabled/);
  assert.match(html,/tl-checkout-v2\.js\?v=delivery-2/);
  assert.ok(html.indexOf('id="total"')<html.indexOf('id="payment-jump"'));
  assert.ok(html.indexOf('id="payment-jump"')<html.indexOf('id="hotmart-host"'));
 }
});
test('Payment jump scrolls to the visible bottom of the iframe only after it loads',async()=>{
 const script=read('public/assets/tl-checkout-v2.js');
 assert.equal(script,read('dist/assets/tl-checkout-v2.js'));
 for(const reduced of [false,true]){
  const scrolls=[],nodes=new Map();let frame=null,observer;
  const node=()=>({dataset:{},disabled:true,hidden:false,addEventListener(n,fn){this[n]=fn},setAttribute(){},getAttribute(){return 'image'},classList:{toggle(){}},append(){},replaceChildren(){frame=null},querySelector(){return frame},getBoundingClientRect(){return {bottom:1800,height:1600}}});
  for(const id of ['payment-jump','hotmart-host','payment-status','retry','product-image','product-name','upgrade','upgrade-card','product-description','product-price','subtotal','total'])nodes.set(id,node());
  nodes.get('upgrade').checked=false;
  const window={scrollY:200,innerHeight:800,matchMedia:()=>({matches:reduced}),scrollTo:v=>scrolls.push(v),checkoutElements:{init:()=>({mount(){frame={getBoundingClientRect:()=>({bottom:1700,height:1500})}}})}};
  const context={window,document:{body:{dataset:{offerKey:'budget-planner'}},getElementById:id=>nodes.get(id),createElement:node},AbortController,AbortSignal,MutationObserver:class{constructor(fn){observer=fn}observe(){}disconnect(){}},setTimeout:()=>1,clearTimeout(){},sessionStorage:{setItem(){},removeItem(){}},fetch:async url=>url.endsWith('/offers')?{ok:true,json:async()=>({offers:{'budget-planner':'offer-test'}})}:{ok:false}};
  vm.runInNewContext(script,context);
  const button=nodes.get('payment-jump');
  assert.equal(button.disabled,true);button.click();assert.equal(scrolls.length,0);
  for(let i=0;i<20&&button.disabled;i++)await new Promise(r=>setImmediate(r));
  assert.equal(button.disabled,false);button.click();assert.equal(scrolls.length,1);
  assert.equal(scrolls[0].top,1124);assert.equal(scrolls[0].behavior,reduced?'instant':'smooth');
  nodes.get('retry').click();assert.equal(button.disabled,true);button.click();assert.equal(scrolls.length,1);
 }
});
