(()=>{"use strict";
const key=document.body.dataset.offerKey;
const allowed=["bundle","habit-goal-tracker","fitness-tracker","budget-planner"];
if(!allowed.includes(key))return;
const checkbox=document.getElementById("upgrade"),host=document.getElementById("hotmart-host"),status=document.getElementById("payment-status"),retry=document.getElementById("retry");
const paymentJump=document.getElementById("payment-jump");
const image=document.getElementById("product-image").getAttribute("src"),name=document.getElementById("product-name").textContent;
let generation=0,scriptPromise=null,offersPromise=null,observer=null,timer=null,instance=null;
function show(message,state="loading",allowRetry=false){status.textContent=message;status.dataset.state=state;status.hidden=!message;retry.hidden=!allowRetry;host.setAttribute("aria-busy",String(state==="loading"&&!!message));}
function loadOffers(){
 if(offersPromise)return offersPromise;
 const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),10000);
 offersPromise=fetch("/api/commerce/offers",{cache:"no-store",signal:controller.signal}).then(async r=>{if(!r.ok)throw Error("Configuration unavailable");const d=await r.json();if(!d.offers||typeof d.offers!=="object")throw Error("Invalid configuration");return d.offers;}).catch(e=>{offersPromise=null;throw e}).finally(()=>clearTimeout(deadline));
 return offersPromise;
}
function loadSdk(){
 if(window.checkoutElements?.init)return Promise.resolve(window.checkoutElements);
 if(scriptPromise)return scriptPromise;
 scriptPromise=new Promise((resolve,reject)=>{
  const script=document.createElement("script");script.src="https://checkout.hotmart.com/lib/hotmart-checkout-elements.js";script.async=true;
  const fail=()=>{clearTimeout(deadline);script.remove();reject(Error("Payment provider unavailable"));};
  const deadline=setTimeout(fail,18000);
  script.onload=()=>{clearTimeout(deadline);if(window.checkoutElements?.init)resolve(window.checkoutElements);else fail();};
  script.onerror=fail;document.head.appendChild(script);
 }).catch(e=>{scriptPromise=null;throw e});
 return scriptPromise;
}
async function deliveryAttempt(product,offer){
 try{
  const r=await fetch("/api/commerce/hotmart/attempt",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",body:JSON.stringify({product}),signal:AbortSignal.timeout(5000)});
  if(!r.ok)return null;
  const a=await r.json();
  if(a.offer!==offer||!/^tl_[a-f0-9]{40}$/.test(a.ref||""))return null;
  return a.ref;
 }catch{return null}
}
function clearMount(){
 if(paymentJump)paymentJump.disabled=true;
 generation++;if(observer){observer.disconnect();observer=null;}if(timer){clearTimeout(timer);timer=null;}
 if(instance&&typeof instance.unmount==="function"){try{instance.unmount()}catch{}}
 instance=null;host.replaceChildren();
}
function selected(){return key==="bundle"||checkbox?.checked?"bundle":key;}
function renderSummary(){
 if(!checkbox)return;
 const bundle=checkbox.checked,price=bundle?"$24.99":"$9.99";
 document.getElementById("upgrade-card").classList.toggle("is-selected",bundle);
 document.getElementById("product-name").textContent=bundle?"2027 Life Reset Bundle":name;
 const picture=document.getElementById("product-image");picture.src=bundle?"/images/hero-bundle.webp":image;picture.alt=bundle?"2027 Life Reset Bundle":name;
 document.getElementById("product-description").textContent=bundle?"3 Google Sheets planners + bonus":"Google Sheets · Digital planner";
 ["product-price","subtotal","total"].forEach(id=>document.getElementById(id).textContent=price);
}
async function mountPayment(){
 clearMount();try{window.tlMetaCheckoutReady?.("")}catch{}const current=generation,product=selected();
 show("Loading secure payment form…");
 // Start both requests at once. Never mount until the current offer is confirmed.
 const config=loadOffers(),sdk=loadSdk();sdk.catch(()=>{});
 let offer;try{const offers=await config;offer=offers[product];}catch{if(current===generation)show("Checkout configuration could not load. Please retry.","error",true);return;}
 if(current!==generation)return;
 if(typeof offer!=="string"||!/^[A-Za-z0-9_-]{1,80}$/.test(offer)){show("This checkout is not available yet.","unavailable",true);return;}
 const fail=()=>{if(current!==generation)return;clearMount();show("The payment form could not load. Please try again.","error",true);};
 try{
  const [lib,ref]=await Promise.all([sdk,deliveryAttempt(product,offer)]);if(current!==generation)return;
  try{if(ref)sessionStorage.setItem('tl-delivery-ref',ref);else sessionStorage.removeItem('tl-delivery-ref')}catch{}
  const target=document.createElement("div");target.id="tl-hotmart-inline-"+current;host.append(target);
  const ready=()=>{if(current!==generation)return;if(target.querySelector("iframe")){observer?.disconnect();observer=null;clearTimeout(timer);timer=null;show("");if(paymentJump)paymentJump.disabled=false;try{window.tlMetaCheckoutReady?.(product)}catch{}}};
  observer=new MutationObserver(ready);observer.observe(target,{childList:true,subtree:true});
  timer=setTimeout(fail,25000);
  instance=lib.init("inlineCheckout",{offer,...(window.tlCheckoutAttribution?.()||{}),...(ref?{prefilledInfo:{sck:ref}}:{})});
  await Promise.resolve(instance.mount("#"+target.id));ready();
 }catch{fail()}
}
paymentJump?.addEventListener("click",()=>{
 const frame=host.querySelector("iframe");
 if(paymentJump.disabled||!frame)return;
 // Only scroll the parent page: the actual Buy now control belongs to Hotmart.
 const rect=frame.getBoundingClientRect();
 const bottom=rect.height>0?rect.bottom:host.getBoundingClientRect().bottom;
 const top=Math.max(0,window.scrollY+bottom-window.innerHeight+24);
 window.scrollTo({top,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
});
checkbox?.addEventListener("change",()=>{renderSummary();mountPayment()});
retry.addEventListener("click",()=>{offersPromise=null;mountPayment()});
renderSummary();mountPayment();
})();
