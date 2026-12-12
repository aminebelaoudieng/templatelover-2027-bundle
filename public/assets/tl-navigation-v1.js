(()=>{"use strict";
// Native anchors remain responsible for navigation. No tracking/network request is awaited.
const checkout=/^\/(?:checkout|(?:habit-goal-tracker|fitness-tracker|budget-planner)\/checkout)\/?$/;
let pending=null,timer;
function reset(){clearTimeout(timer);if(pending){pending.removeAttribute("aria-busy");pending.classList.remove("tl-opening-checkout")}pending=null;document.getElementById("tl-navigation-progress")?.remove();}
document.addEventListener("click",e=>{
 if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
 const a=e.target.closest?.("a[href]");if(!a||a.hasAttribute("download")||(a.target&&a.target!=="_self"))return;
 let url;try{url=new URL(a.href,location.href)}catch{return}
 if(url.origin!==location.origin||!checkout.test(url.pathname))return;
 reset();pending=a;a.setAttribute("aria-busy","true");a.classList.add("tl-opening-checkout");
 const bar=document.createElement("div");bar.id="tl-navigation-progress";bar.setAttribute("role","status");bar.textContent="Opening secure checkout…";
 bar.style.cssText="position:fixed;top:0;left:0;right:0;z-index:2147483000;padding:8px;background:#263d32;color:white;font:600 12px/1.5 system-ui;text-align:center;pointer-events:none";
 document.body.append(bar);timer=setTimeout(reset,12000);
},false);
window.addEventListener("pageshow",reset);
})();