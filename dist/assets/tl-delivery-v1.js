(()=>{"use strict";
const panel=document.getElementById("delivery-panel"),list=document.getElementById("delivery-results"),message=document.getElementById("delivery-message"),check=document.getElementById("delivery-check");
if(!panel||!list||!message||!check)return;
const names={"habit-goal-tracker":"Habit & Goal Tracker","fitness-tracker":"Weight Loss & Fitness Tracker","budget-planner":"Monthly Budget Planner",bundle:"2027 Life Reset Bundle"};
const pending=location.pathname.startsWith("/payment-pending"),thanks=location.pathname.startsWith("/thank-you"),access=location.pathname.startsWith("/access"),confirmation=pending||thanks;
let ref="",timer=null,transition=null,busy=false,tries=0,leaving=false,terminal=false;
try{if(!location.pathname.startsWith("/access"))ref=sessionStorage.getItem("tl-delivery-ref")||""}catch{}
if(!/^tl_[a-f0-9]{40}$/.test(ref))ref="";
const statusUrl="/api/commerce/hotmart/status"+(ref?"?ref="+encodeURIComponent(ref):"");
const spinner=document.querySelector(".payment-spinner"),confirmedIcon=document.getElementById("payment-confirmed-icon"),intro=document.getElementById("delivery-intro");
const failedStatuses=["cancelled","refunded","chargeback","disputed"];
const validDownload=row=>row.status==="paid"&&typeof row.download==="string"&&/^\/api\/commerce\/hotmart\/download\/tl_[a-f0-9]{40}$/.test(row.download);
function stop(){if(timer!==null)clearTimeout(timer);timer=null}
function stopTransition(){if(transition!==null)clearTimeout(transition);transition=null}
function goThanks(){if(!pending||leaving||terminal)return;leaving=true;stop();stopTransition();location.replace("/thank-you")}
function scheduleTransition(){if(pending&&!terminal&&!leaving&&transition===null)transition=setTimeout(goThanks,8000)}
function draw(rows){
 list.replaceChildren();
 for(const row of rows){
  if(!Object.hasOwn(names,row.product))continue;
  const item=document.createElement("div");item.className="delivery-row";
  const title=document.createElement("strong");title.textContent=names[row.product];item.append(title);
  if(validDownload(row)){
   const a=document.createElement("a");a.className="button download-button";a.href=row.download;a.textContent="Download my planner";item.append(a);
  }else if(!confirmation){
   const p=document.createElement("p");p.textContent=row.status==="paid"?"Payment confirmed. Use your Hotmart email to access your planner.":failedStatuses.includes(row.status)?"This purchase is not available for download.":"Awaiting payment confirmation.";item.append(p);
  }
  list.append(item);
 }
}
async function refresh(){
 if(busy||leaving)return;busy=true;stop();check.disabled=true;check.textContent="Checking…";
 let keep=false;
 try{
  const r=await fetch(statusUrl,{credentials:"same-origin",cache:"no-store",signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error("Status unavailable");
  if(leaving)return;
  const data=await r.json();if(leaving)return;
  const all=Array.isArray(data.orders)?data.orders:[];
  // Without a reference, never mistake an earlier purchase in this browser for this checkout.
  const rows=confirmation?(ref?all.filter(x=>x.ref===ref):[]):all;
  const awaiting=rows.some(x=>["awaiting","pending"].includes(x.status)),paid=rows.some(x=>x.status==="paid"),ready=rows.some(validDownload);
  const readyCount=rows.filter(validDownload).length;
  // Hide the verification action only when the relevant download(s) are actually available.
  check.hidden=!!data.enabled&&((thanks&&ready&&!awaiting)||(access&&ready&&!awaiting&&!rows.some(x=>x.status==="paid"&&!validDownload(x))));
  terminal=rows.some(x=>failedStatuses.includes(x.status))&&!awaiting&&!paid;
  if(pending){
   list.replaceChildren();
   if(paid&&!awaiting){goThanks();return}
   if(terminal){stopTransition();if(spinner)spinner.hidden=true;message.textContent="This payment could not be confirmed. Check your email for the payment status."}
   else {if(spinner)spinner.hidden=false;message.textContent="Waiting for payment confirmation.";scheduleTransition()}
  }else{
   draw(access?rows.filter(x=>x.status!=="awaiting"):rows);
   if(spinner)spinner.hidden=!(awaiting||(thanks&&paid&&!ready));
   if(confirmedIcon)confirmedIcon.hidden=!(paid&&!awaiting);
   if(!data.enabled){message.textContent="Access your purchase using the email from Hotmart."}
   else if(!rows.length){message.textContent=access?"No purchases found in this browser. Check your Hotmart email or account.":"We couldn't link this purchase in this tab. Check your Hotmart email or account."}
   else if(access&&ready){message.textContent=readyCount===1?"1 planner ready to download.":readyCount+" planners ready to download.";if(awaiting)message.textContent+=" Other payments may still be processing.";}
   else if(paid&&!awaiting){
    message.textContent=ready?"Payment confirmed. Your planner is ready!":"Payment confirmed. We're checking your download link. You can also use your Hotmart email.";
    if(intro)intro.textContent="Download your planner below when available, or access your purchase through your Hotmart account using the access instructions sent to your email.";
   }else if(awaiting){
    message.textContent=thanks?"Your payment is being processed. We're preparing your download link.":"Waiting for payment confirmation. You can leave this page and check your email later.";
   }else{message.textContent=terminal?"This purchase is not available for download. Check your email for the payment status.":"Your purchase status is shown below."}
  }
  keep=!!data.enabled&&!terminal&&(awaiting||((thanks||access)&&rows.some(x=>x.status==="paid"&&!validDownload(x)))||(thanks&&ref&&!rows.length))&&++tries<40;
  if(!keep&&thanks&&spinner)spinner.hidden=true;
 }catch{
  if(leaving)return;
  check.hidden=false;list.replaceChildren();message.textContent="We could not check your payment. Try again or check your Hotmart email.";
  keep=confirmation&&!terminal&&!!ref&&++tries<40;
  if(!keep&&thanks&&spinner)spinner.hidden=true;
 }finally{busy=false;check.disabled=false;check.textContent="Check my purchase";if(keep&&!leaving)timer=setTimeout(refresh,3000)}
}
check.addEventListener("click",()=>{tries=0;refresh()});
window.addEventListener("pagehide",()=>{stop();stopTransition()});window.addEventListener("pageshow",e=>{if(e.persisted){leaving=false;scheduleTransition();refresh()}});
scheduleTransition();refresh();
})();
