(()=>{"use strict";
const panel=document.getElementById("delivery-panel"),list=document.getElementById("delivery-results"),message=document.getElementById("delivery-message"),check=document.getElementById("delivery-check");
if(!panel||!list||!message||!check)return;
const names={"habit-goal-tracker":"Habit & Goal Tracker","fitness-tracker":"Weight Loss & Fitness Tracker","budget-planner":"Monthly Budget Planner",bundle:"2027 Life Reset Bundle"};
let ref="",timer=null,busy=false,tries=0;
try{if(!location.pathname.startsWith("/access"))ref=sessionStorage.getItem("tl-delivery-ref")||""}catch{}
if(!/^tl_[a-f0-9]{40}$/.test(ref))ref="";
const statusUrl="/api/commerce/hotmart/status"+(ref?"?ref="+encodeURIComponent(ref):"");
function stop(){if(timer)clearTimeout(timer);timer=null}
function draw(rows){
 list.replaceChildren();
 for(const row of rows){
  if(!Object.hasOwn(names,row.product))continue;
  const item=document.createElement("div");item.className="delivery-row";
  const title=document.createElement("strong");title.textContent=names[row.product];item.append(title);
  if(row.status==="paid"&&typeof row.download==="string"&&/^\/api\/commerce\/hotmart\/download\/tl_[a-f0-9]{40}$/.test(row.download)){
   const a=document.createElement("a");a.className="button";a.href=row.download;a.textContent="Download my planner";item.append(a);
  }else{
   const p=document.createElement("p");p.textContent=row.status==="paid"?"Payment confirmed. Use your Hotmart email to access your planner.":["cancelled","refunded","chargeback","disputed"].includes(row.status)?"This purchase is not available for download.":"Awaiting payment confirmation.";item.append(p);
  }
  list.append(item);
 }
}
async function refresh(){
 if(busy)return;busy=true;stop();check.disabled=true;check.textContent="Checking…";
 let keep=false;
 try{
  const r=await fetch(statusUrl,{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("Status unavailable");
  const data=await r.json(),rows=Array.isArray(data.orders)?data.orders:[];
  draw(rows);
  const awaiting=rows.some(x=>["awaiting","pending"].includes(x.status));
  const paid=rows.some(x=>x.status==="paid");
  const spinner=document.querySelector(".payment-spinner");
  if(spinner)spinner.hidden=!awaiting;
  if(!data.enabled){message.textContent="Access your purchase using the email from Hotmart."}
  else if(!rows.length){message.textContent="No linked purchase found in this browser. Check your Hotmart email or account."}
  else if(paid&&!awaiting){message.textContent="Payment confirmed."}
  else if(awaiting){message.textContent="Waiting for payment confirmation. You can leave this page and check your email later."}
  else{message.textContent="Your purchase status is shown below."}
  if(location.pathname.startsWith("/payment-pending")&&paid&&!awaiting){document.getElementById("page-title").textContent="Your payment is confirmed!";const intro=document.querySelector(".intro > p");if(intro)intro.textContent="Your planner is ready. Use the download option below or your Hotmart email.";}
  keep=!!data.enabled&&awaiting&&++tries<40;
 }catch{list.replaceChildren();message.textContent="We could not check your payment. Try again or use your Hotmart email."}
 finally{busy=false;check.disabled=false;check.textContent="Check my purchase";if(keep)timer=setTimeout(refresh,3000)}
}
check.addEventListener("click",()=>{tries=0;refresh()});
window.addEventListener("pagehide",stop);window.addEventListener("pageshow",e=>{if(e.persisted)refresh()});
refresh();
})();
