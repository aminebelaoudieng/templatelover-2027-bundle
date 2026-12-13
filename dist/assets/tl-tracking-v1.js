(()=>{"use strict";
const path=location.pathname.replace(/\/index\.html$/,"").replace(/\.html$/,"").replace(/\/$/,"")||"/";if(!/^\/(?:$|products$|checkout$|(?:habit-goal-tracker|fitness-tracker|budget-planner)(?:\/checkout)?$)/.test(path))return;
const get=(store,k)=>{try{return store.getItem(k)}catch{return null}},put=(store,k,v)=>{try{store.setItem(k,v)}catch{}};
const clean=x=>typeof x==="string"&&/^[a-zA-Z0-9 _.-]{1,80}$/.test(x)?x:"";
const consent=()=>get(localStorage,"tl-consent-v2")==="yes";
// Public dataset ID for TemplateLover. The payment provider remains the source of truth for purchases.
const metaPixelId="1515108670835598";
const products={"/":"bundle","/habit-goal-tracker":"habit-goal-tracker","/fitness-tracker":"fitness-tracker","/budget-planner":"budget-planner"};
const productDetails=id=>({content_ids:[id],content_type:"product",contents:[{id,quantity:1}],value:id==="bundle"?24.99:9.99,currency:"USD"});
let pixelStarted=false,pixelAllowed=false,checkoutSent=false,checkoutReadyProduct="";
function startPixel(){
 if(!consent()||!/^\d+$/.test(metaPixelId))return;
 if(pixelStarted){if(!pixelAllowed){window.fbq?.("consent","grant");pixelAllowed=true}return;}
 pixelStarted=true;pixelAllowed=true;
 const w=window;
 if(!w.fbq){const fbq=function(){if(fbq.callMethod)fbq.callMethod.apply(fbq,arguments);else fbq.queue.push(arguments)};
 fbq.queue=[];fbq.push=fbq;fbq.loaded=true;fbq.version="2.0";w.fbq=fbq;if(!w._fbq)w._fbq=fbq;
 const script=document.createElement("script");script.async=true;script.src="https://connect.facebook.net/en_US/fbevents.js";document.head.append(script)}
 w.fbq("set","autoConfig",false,metaPixelId);
 w.fbq("init",metaPixelId);
 w.fbq("track","PageView");
 const product=products[path];if(product)w.fbq("track","ViewContent",productDetails(product));
}
// Called only after the Hotmart payment iframe has actually appeared.
function trackCheckout(){if(checkoutSent||!consent()||!checkoutReadyProduct)return;
 startPixel();checkoutSent=true;window.fbq?.("track","InitiateCheckout",productDetails(checkoutReadyProduct));}
window.tlMetaCheckoutReady=id=>{if(!id){checkoutReadyProduct="";return}if(!(["bundle","habit-goal-tracker","fitness-tracker","budget-planner"].includes(id)))return;
 checkoutReadyProduct=id;trackCheckout()};
function attribution(){let a;try{a=JSON.parse(get(sessionStorage,"tl-attribution")||"null")}catch{}if(a)return a;const q=new URLSearchParams(location.search);let ref="";try{ref=new URL(document.referrer).hostname;if(ref===location.hostname)ref=""}catch{}let source=clean(q.get("utm_source"))|| (/(^|\.)facebook\.com$|(^|\.)fb\.com$/.test(ref)?"facebook":/(^|\.)instagram\.com$/.test(ref)?"instagram":/(^|\.)google\.[a-z.]+$/.test(ref)?"google":/(^|\.)tiktok\.com$/.test(ref)?"tiktok":ref?"referral":"direct");a={source,medium:clean(q.get("utm_medium"))||"",campaign:clean(q.get("utm_campaign"))||""};put(sessionStorage,"tl-attribution",JSON.stringify(a));return a}
function track(event,target){if(!consent())return;let session=get(sessionStorage,"tl-session");if(!session){session=crypto.randomUUID();put(sessionStorage,"tl-session",session)}const body=JSON.stringify({id:crypto.randomUUID(),session,event,page:path,target:target||"",device:matchMedia("(max-width: 760px)").matches?"mobile":"desktop",...attribution()});const url="/api/commerce/track";if(!navigator.sendBeacon?.(url,new Blob([body],{type:"application/json"})))fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body,keepalive:true}).catch(()=>{})}
let sent=false;
function view(){if(!sent&&consent()&&document.visibilityState!=="hidden"){sent=true;startPixel();track(path.endsWith("/checkout")?"checkout_view":"page_view")}}
function presence(){if(!consent()||document.visibilityState==="hidden")return;view();track("heartbeat")}
window.tlCheckoutAttribution=()=>{if(!consent())return {};const a=attribution();return{visibilityOptions:{xcod:a.source,src:a.source}}};
document.addEventListener("click",e=>{
 const a=e.target.closest?.("a[href]"),b=e.target.closest?.("button");
 if(a){try{const u=new URL(a.href,location.href);if(u.origin===location.origin){
  const p=u.pathname.replace(/\/$/,"")||"/";
  if(/^\/(?:checkout|(?:habit-goal-tracker|fitness-tracker|budget-planner)\/checkout)$/.test(p))track("cta_click",p);
  else if(p==="/"&&path!=="/")track("interaction","view_bundle");
  else if(/^\/(?:habit-goal-tracker|fitness-tracker|budget-planner)$/.test(p)&&p!==path)track("interaction","view_product");
  else if(["#inside","#how","#faq"].includes(u.hash))track("interaction","section_"+u.hash.slice(1));
 }}catch{}}
 if(b){const targets={next:"gallery_next",prev:"gallery_previous",zoom:"gallery_zoom","close-preview":"gallery_close",retry:"payment_retry"};const t=targets[b.id]||(b.classList.contains("thumb")?"gallery_preview":b.closest("#media")?"product_preview":b.closest(".product-gallery")?"product_preview":"");if(t)track("interaction",t);}
 setTimeout(()=>{if(consent()&&!sent)presence()},0);
},true);
document.addEventListener("change",e=>{if(e.target.id==="upgrade")track(e.target.checked?"bundle_select":"bundle_deselect")});
document.addEventListener("toggle",e=>{if(e.target.tagName==="DETAILS"&&e.target.open)track("interaction","faq_open")},true);
document.addEventListener("play",e=>{if(e.target.tagName==="VIDEO")track("interaction","video_preview")},true);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")presence()});
window.addEventListener("pageshow",e=>{if(e.persisted)presence()});
function consentChanged(){if(consent()){startPixel();presence();trackCheckout()}else{sent=false;if(pixelStarted&&pixelAllowed){window.fbq?.("consent","revoke");pixelAllowed=false}}}
window.addEventListener("storage",e=>{if(e.key==="tl-consent-v2")consentChanged()});
window.addEventListener("tl-consent-changed",consentChanged);
window.addEventListener("pageshow",e=>{if(e.persisted)consentChanged()});
presence();setInterval(presence,15000);
if(!get(localStorage,"tl-consent-v2")&&path!=="/"){
 const checkout=path==="/checkout"||path.endsWith("/checkout");
 const bar=document.createElement("aside");
 bar.setAttribute("aria-label","Cookie preferences");
 bar.style.cssText="box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:10px 16px;width:calc(100% - 32px);max-width:680px;margin:12px auto;padding:10px 14px;background:#fffefa;color:#405548;border:1px solid #dce5d7;border-radius:10px;font:13px/1.5 system-ui,sans-serif";
 bar.innerHTML='<p style="flex:1 1 240px;margin:0">We use optional cookies for analytics and advertising measurement. <a href="/privacy.html" style="color:inherit;text-decoration:underline">Learn more</a>.</p><div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center"><button type="button" data-choice="no" style="font:inherit;cursor:pointer;border:1px solid #a8bda5;background:#fffefa;color:#263d32;padding:7px 14px;border-radius:6px">Decline</button><button type="button" data-choice="yes" style="font:inherit;cursor:pointer;border:1px solid #a8bda5;background:#fffefa;color:#263d32;padding:7px 14px;border-radius:6px">Accept</button></div>';
 bar.addEventListener("click",e=>{const v=e.target.dataset.choice;if(v==="yes"||v==="no"){put(localStorage,"tl-consent-v2",v);bar.remove();window.dispatchEvent(new Event("tl-consent-changed"))}});
 // Keep the payment area completely unobstructed, including on mobile.
 const anchor=document.querySelector(checkout?"footer":"main");
 if(anchor)anchor.before(bar);else document.body.append(bar);
}
})();
