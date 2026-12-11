import * as React from 'react'
import './Commerce.css'
const CommerceRoot=(()=>{

const {createElement:h,useState,useEffect}=React;
const ELEM=(tag,props,...children)=>h(tag,props,...children.flat());
const el=ELEM;
const demo=()=>document.querySelector('meta[name="tl-demo"]')?.content==='true';
const key='tl-demo-orders-v1',cur='tl-current-order-v1';
function read(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
function save(rows){localStorage.setItem(key,JSON.stringify(rows))}
function current(){try{return JSON.parse(sessionStorage.getItem(cur)||'null')}catch{return null}}
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n/100);
const date=v=>v?new Date(v).toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short'}):'—';
const message=e=>e?.message||String(e);
async function api(path,options={}){
 const r=await fetch('/api/commerce'+path,{...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(options.headers||{})},cache:'no-store'});
 const d=await r.json().catch(()=>({error:'Service unavailable'}));if(!r.ok)throw Object.assign(Error(d.error||'Request failed'),{status:r.status});return d
}
const post=(path,v)=>api(path,{method:'POST',body:JSON.stringify(v)});
const productNames=['Habit & Goal Tracker','Weight Loss & Fitness Spreadsheet Tracker','Monthly Budget Spreadsheet','PDF quick-start guide'];
const glyphs={overview:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',orders:'M4 7h16l1 14H3z M8 8V6a4 4 0 0 1 8 0v2',customers:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8',analytics:'M3 3v18h18 M8 16v-5 M13 16V7 M18 16v-9',products:'M3 7l9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',logout:'M10 3H4v18h6 M14 7l5 5-5 5 M8 12h11',arrow:'M5 12h14 M13 6l6 6-6 6',refresh:'M20 7v5h-5 M4 17v-5h5 M5 10a8 8 0 0 1 13-5l2 7 M4 12l2 7a8 8 0 0 0 13-5',wallet:'M3 6h17v14H3z M3 6l14-3 M15 11h5v4h-5z',check:'M4 12l5 5L20 6',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7v5l3 2',download:'M12 3v12 M7 10l5 5 5-5 M4 17v4h16v-4'};
function Icon({name}){return el('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true,className:'tl-icon'},el('path',{d:glyphs[name]||glyphs.overview}))}
const btn=(label,onClick,kind='secondary',disabled=false)=>el('button',{type:'button',className:'tl-btn '+kind,onClick,disabled},label);
const link=(label,href,kind='secondary')=>el('a',{className:'tl-btn '+kind,href},label);
const panel=(...children)=>el('section',{className:'tl-panel'},children);
const badge=s=>el('span',{className:'tl-status '+s},s);
const input=(name,label,props={})=>el('label',{className:'tl-field'},label,el('input',{name,...props}));
const notice=msg=>msg?el('div',{className:'tl-error',role:'alert'},msg):null;
function Header({mode}){return el('header',{className:'tl-public-header'},el('a',{className:'tl-wordmark',href:'/'},'template',el('em',null,'lover'),'.'),el('span',{className:'tl-mode'},mode==='demo'?'BROWSER DEMO · NO REAL PAYMENT':mode==='stripe'?'STRIPE TEST · NO REAL PAYMENT':mode==='test'?'SERVER TEST · NO REAL PAYMENT':'SALES NOT OPEN'))}
function Checkout({mode}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e){e.preventDefault();setError('');setBusy(true);try{
 const v=Object.fromEntries(new FormData(e.currentTarget));if(!/^[a-z0-9._+-]+@example\.com$/i.test(v.email))throw Error('Use an @example.com test email.');
 let o;if(mode==='demo'){const row={id:'TL-DEMO-'+crypto.randomUUID().slice(0,8).toUpperCase(),customer:v.customer,email:v.email.toLowerCase(),amount:2499,currency:'USD',provider:'demo',status:'pending',is_test:1,created_at:new Date().toISOString(),downloads:0};save([row,...read()]);o={id:row.id,access:'demo'}}else{o=await post('/orders',v)}
 sessionStorage.setItem(cur,JSON.stringify({id:o.id,access:o.access}));if(mode==='stripe'){if(typeof o.checkoutUrl!=='string'||!/^https:\/\/checkout\.stripe\.com\//.test(o.checkoutUrl))throw Error('Invalid checkout link');location.assign(o.checkoutUrl);return}location.assign('/order/'+encodeURIComponent(o.id));
 }catch(e){setError(message(e));setBusy(false)}}
 return el('main',{className:'tl-public-wrap'},el('a',{href:'/',className:'tl-back'},'← Back to bundle'),el('h1',null,'Complete your order'),el('p',{className:'tl-muted'},'The 2027 Life Reset Bundle · Digital product'),notice(error),el('div',{className:'tl-checkout-grid'},panel(el('h2',null,'Customer information'),el('p',{className:'tl-muted'},'Test only: use fictional details and an @example.com email.'),el('form',{onSubmit:submit,className:'tl-form'},input('customer','Full name',{required:true,minLength:2,maxLength:80,defaultValue:'Demo Customer',autoComplete:'off'}),input('email','Email address',{required:true,type:'email',defaultValue:'customer@example.com',autoComplete:'off'}),el('h2',null,'Payment'),el('div',{className:'tl-info'},mode==='stripe'?'Stripe Checkout — enter test card details on Stripe.':mode==='demo'?'Stripe selected. This browser demo does not connect to Stripe.':'Stripe Checkout is not configured on this server.'),el('button',{className:'tl-btn primary',disabled:busy||!['demo','test','stripe'].includes(mode)},busy?'Creating…':mode==='stripe'?'Continue to Stripe — $24.99':'Create test order'),el('small',{className:'tl-muted'},'No money will be charged.'))),panel(el('img',{className:'tl-cover',src:'/images/habits-real.webp',alt:'Habit tracker preview'}),el('h2',null,'The complete bundle'),el('ul',{className:'tl-inclusions'},productNames.map(n=>el('li',{key:n},el(Icon,{name:'check'}),n))),el('div',{className:'tl-total'},'One-time payment',el('strong',null,'$24.99 USD')),el('small',{className:'tl-muted'},'Google Sheets · No subscription · Digital product'))))
}
function OrderPage({mode}){
 const [row,setRow]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);const c=current();const routeId=location.pathname.split('/')[2];
 async function load(){setBusy(true);setError('');try{if(!c||routeId&&routeId!==c.id)throw Error('No matching order in this browser session.');let r=mode==='demo'?read().find(o=>o.id===c.id):await api('/orders/'+encodeURIComponent(c.id),{headers:{Authorization:'Bearer '+c.access}});if(!r)throw Error('Order not found');setRow(r)}catch(e){setError(message(e));setRow(null)}finally{setBusy(false)}}
 useEffect(()=>{if(mode!=='loading')load()},[mode]);
 async function download(){setError('');try{let r;if(mode==='demo'){const rows=read(),o=rows.find(x=>x.id===c.id);if(!o||o.status!=='paid')throw Error('Order not paid');r=await fetch('/demo-guide.pdf');if(r.ok){o.downloads++;save(rows)}}else{r=await fetch('/api/commerce/orders/'+encodeURIComponent(c.id)+'/download',{headers:{Authorization:'Bearer '+c.access},cache:'no-store'})}if(!r.ok)throw Error('Download unavailable');const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download='TemplateLover-TEST-guide.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);load()}catch(e){setError(message(e))}}
 return el('main',{className:'tl-public-wrap tl-order-wrap'},el('h1',null,row?.status==='paid'?'Your test download is ready':'Order status'),notice(error),panel(busy?el('p',null,'Loading order…'):row?el('div',{className:'tl-order-content'},el('div',{className:'tl-order-icon'},el(Icon,{name:row.status==='paid'?'check':'clock'})),el('h2',null,row.id),badge(row.status),el('p',{className:'tl-muted'},row.status==='paid'?'Test payment confirmed. Download the sample PDF; no commercial links are included.':row.status==='pending'?row.provider==='stripe'?'Awaiting Stripe confirmation. Refresh after completing payment.':'Awaiting test confirmation. Confirm in the dashboard, then refresh.':'Download unavailable for this order.'),el('div',{className:'tl-total'},'Total',el('strong',null,money(row.amount))),btn('Download test PDF',download,'primary',row.status!=='paid'),btn('Refresh status',load),mode==='demo'?link('Open demo dashboard','/admin'):null):link('Start a test order','/checkout','primary')))
}
const nav=[['overview','Overview','/admin'],['orders','Orders','/admin/orders'],['customers','Customers','/admin/customers'],['analytics','Analytics','/admin/analytics'],['products','Products','/admin/products'],['settings','Settings','/admin/settings']];
function route(){const p=location.pathname.replace(/\/+$/,'');return p==='/admin'?'overview':p.split('/')[2]||'overview'}
function Admin({mode}){
 const [tab,setTab]=useState(route),[detail,setDetail]=useState(location.pathname.split('/')[3]||''),[auth,setAuth]=useState(mode==='demo'),[ready,setReady]=useState(mode==='demo'),[rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(false),[period,setPeriod]=useState('30'),[query,setQuery]=useState(''),[status,setStatus]=useState('all'),[action,setAction]=useState(''),[menu,setMenu]=useState(false);
 const navigate=(href)=>{history.pushState(null,'',href);setTab(route());setDetail(location.pathname.split('/')[3]||'');setMenu(false);setError('')};
 useEffect(()=>{const fn=()=>{setTab(route());setDetail(location.pathname.split('/')[3]||'')};window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)},[]);
 async function refresh(){setLoading(true);try{setRows(mode==='demo'?read():(await api('/admin/orders')).orders)}catch(e){if(e.status===401){setRows([]);setAuth(false);navigate('/admin/login')}setError(message(e))}finally{setLoading(false)}}
 useEffect(()=>{if(mode==='demo'){setAuth(true);setReady(true)}else if(['test','stripe','admin-only'].includes(mode)){api('/admin/session').then(()=>setAuth(true)).catch(()=>{setAuth(false);if(location.pathname!=='/admin/login'){history.replaceState(null,'','/admin/login');setTab('login')}}).finally(()=>setReady(true))}else if(mode==='disabled')setReady(true)},[mode]);
 useEffect(()=>{if(auth&&['demo','test','stripe','admin-only'].includes(mode))refresh()},[auth,mode]);
 async function login(e){e.preventDefault();setError('');try{await post('/admin/login',Object.fromEntries(new FormData(e.currentTarget)));setAuth(true);navigate('/admin')}catch(e){setError(message(e))}}
 async function logout(){try{await post('/admin/logout',{});setRows([]);setAuth(false);navigate('/admin/login')}catch(e){setError(message(e))}}
 async function update(id,next){setAction(id);setError('');try{if(mode==='demo'){const all=read(),o=all.find(x=>x.id===id),allowed={pending:['paid','cancelled'],paid:['refunded']};if(!o||!allowed[o.status]?.includes(next))throw Error('Invalid transition');o.status=next;if(next==='paid')o.paid_at=new Date().toISOString();save(all)}else await post('/admin/orders/'+encodeURIComponent(id)+'/status',{status:next});await refresh()}catch(e){setError(message(e))}finally{setAction('')}}
 if(!ready||mode==='loading')return el('main',{className:'tl-public-wrap'},'Loading dashboard…');
 if(mode==='disabled')return el('main',{className:'tl-public-wrap'},panel(el('h1',null,'Administration'),el('p',null,'Server test mode is not configured. Configure the private server environment to enable admin access.'),link('Back to store','/')));
 if(!auth)return el('main',{className:'tl-login-screen'},panel(el('div',{className:'tl-wordmark'},'template',el('em',null,'lover'),'.'),el('h1',null,'Admin sign in'),el('p',{className:'tl-muted'},'Restricted order management'),notice(error),el('form',{className:'tl-form',onSubmit:login},input('email','Email address',{type:'email',required:true,autoComplete:'username'}),input('password','Password',{type:'password',required:true,autoComplete:'current-password',maxLength:512}),el('button',{className:'tl-btn primary'},'Sign in'))));
 const dated=rows.filter(o=>period==='all'||new Date(o.created_at).getTime()>=Date.now()-Number(period)*86400000),paid=dated.filter(o=>o.status==='paid'),pending=dated.filter(o=>o.status==='pending'),gross=paid.reduce((a,o)=>a+o.amount,0),customers=new Map();
 for(const o of dated){const v=customers.get(o.email)||{name:o.customer,email:o.email,count:0,paid:0,last:o.created_at};v.count++;if(o.status==='paid')v.paid+=o.amount;customers.set(o.email,v)}
 const filtered=dated.filter(o=>(status==='all'||o.status===status)&&[o.id,o.customer,o.email].join(' ').toLowerCase().includes(query.toLowerCase()));
 const metric=(name,value,icon,desc)=>el('div',{className:'tl-panel tl-metric',key:name},el('div',null,el('span',{className:'tl-muted'},name),el('span',{className:'tl-metric-icon'},el(Icon,{name:icon}))),el('strong',null,value),el('small',{className:'tl-muted'},desc));
 const metrics=()=>el('div',{className:'tl-metrics'},metric('Test revenue',money(gross),'wallet','Confirmed test payments'),metric('Total orders',dated.length,'orders',pending.length+' awaiting payment'),metric('Customers',customers.size,'customers','Unique test email addresses'),metric('Payment rate',dated.length?Math.round(paid.length/dated.length*100)+'%':'0%','analytics','Paid / created orders'));
 function chart(){const n=period==='30'?30:7,days=Array.from({length:n},(_,i)=>new Date(Date.now()-(n-1-i)*86400000).toISOString().slice(0,10)),vals=days.map(d=>dated.filter(o=>o.created_at.slice(0,10)===d).length),max=Math.max(1,...vals);return panel(el('div',{className:'tl-panel-heading'},el('div',null,el('h2',null,'Order activity'),el('p',{className:'tl-muted'},'Test orders created · Last '+n+' days')),el('span',{className:'tl-legend'},'● Orders')),el('div',{className:'tl-bars'},days.map((d,i)=>el('div',{className:'tl-bar-column',key:d,title:d+': '+vals[i]+' orders'},el('div',{className:'tl-bar-track'},el('div',{className:'tl-bar',style:{height:vals[i]/max*100+'%'}})),el('small',null,n===7||i%5===0?d.slice(5):'')))),el('div',{className:'tl-muted tl-small'},'No real revenue is recorded.'))}
 function table(items,recent=false){return panel(el('div',{className:'tl-panel-heading'},el('h2',null,recent?'Recent orders':'All orders'),recent?btn('View all →',()=>navigate('/admin/orders')):el('span',{className:'tl-muted'},items.length+' orders')),el('div',{className:'tl-table-wrap'},el('table',null,el('thead',null,el('tr',null,['Order','Customer','Date','Total','Status','Downloads'].map(t=>el('th',{key:t},t)))),el('tbody',null,items.length?items.map(o=>el('tr',{key:o.id},el('td',null,el('button',{className:'tl-textbtn',onClick:()=>navigate('/admin/orders/'+encodeURIComponent(o.id))},o.id)),el('td',null,o.customer,el('small',null,o.email)),el('td',null,date(o.created_at)),el('td',null,money(o.amount)),el('td',null,badge(o.status)),el('td',null,o.downloads))):el('tr',null,el('td',{colSpan:6,className:'tl-empty'},el(Icon,{name:'orders'}),el('strong',null,'No orders yet'),el('span',null,'Create a test order to see it here.')))))))}
 const heading=tab==='orders'&&detail?'Order details':nav.find(x=>x[0]===tab)?.[1]||'Overview';
 let content;
 if(tab==='orders'&&detail){const o=rows.find(r=>r.id===detail);content=el('div',null,btn('← All orders',()=>navigate('/admin/orders')),o?el('div',{className:'tl-detail-grid'},panel(el('h2',null,o.id),badge(o.status),el('dl',{className:'tl-details'},['Customer',o.customer,'Email',o.email,'Created',date(o.created_at),'Paid',date(o.paid_at),'Payment provider',o.provider,'Total',money(o.amount),'Downloads',o.downloads].map((v,i)=>el(i%2?'dd':'dt',{key:i},v)))),panel(el('h2',null,'Order actions'),el('p',{className:'tl-muted'},'Test orders only. These actions do not charge or refund money.'),el('div',{className:'tl-form'},o.provider==='stripe'?el('span',null,'Managed by verified Stripe webhooks.'):o.status==='pending'?[btn('Confirm test payment',()=>update(o.id,'paid'),'primary',action===o.id),btn('Cancel test order',()=>update(o.id,'cancelled'),'secondary',action===o.id)]:o.status==='paid'?btn('Mark test refunded',()=>update(o.id,'refunded'),'secondary',action===o.id):el('span',null,'No actions available')))):panel(el('p',null,loading?'Loading…':'Order not found')))}
 else if(tab==='orders')content=el('div',{className:'tl-stack'},el('div',{className:'tl-filters'},el('input',{placeholder:'Search order, name or email','aria-label':'Search orders',value:query,onChange:e=>setQuery(e.target.value)}),el('select',{'aria-label':'Order status',value:status,onChange:e=>setStatus(e.target.value)},['all','pending','paid','cancelled','refunded'].map(v=>el('option',{key:v,value:v},v==='all'?'All statuses':v)))),table(filtered));
 else if(tab==='customers')content=panel(el('h2',null,'Customers'),el('p',{className:'tl-muted'},'Unique fictional customer records in the selected period.'),el('div',{className:'tl-table-wrap'},el('table',null,el('thead',null,el('tr',null,['Name','Email','Orders','Test revenue','Latest order'].map(t=>el('th',{key:t},t)))),el('tbody',null,[...customers.values()].map(o=>el('tr',{key:o.email},el('td',null,o.name),el('td',null,o.email),el('td',null,o.count),el('td',null,money(o.paid)),el('td',null,date(o.last)))))),customers.size===0?el('p',{className:'tl-empty'},'No customers yet.'):null));
 else if(tab==='analytics')content=el('div',{className:'tl-stack'},metrics(),chart(),el('div',{className:'tl-metrics'},metric('Paid orders',paid.length,'check','Test only'),metric('Refunded',dated.filter(o=>o.status==='refunded').length,'refresh','Test refunds'),metric('Downloads',dated.reduce((a,o)=>a+o.downloads,0),'download','Sample PDF requests'),metric('Avg. paid order',money(paid.length?Math.round(gross/paid.length):0),'wallet','Test payments')),panel(el('h2',null,'Acquisition analytics'),el('p',{className:'tl-muted'},'Visitor conversion, campaign attribution and advertising costs are not available until tracking is configured. Payment rate is not website conversion.')));
 else if(tab==='products')content=panel(el('div',{className:'tl-product-admin'},el('img',{src:'/images/budget-real.webp',alt:'Budget planner preview'}),el('div',null,el('h2',null,'2027 Life Reset Bundle'),el('strong',{className:'tl-big'},'$24.99 USD'),el('p',{className:'tl-muted'},'One-time payment · 3 Google Sheets planners + PDF guide'),el('ul',{className:'tl-inclusions'},productNames.map(n=>el('li',{key:n},el(Icon,{name:'check'}),n))),link('View storefront','/'))));
 else if(tab==='settings')content=el('div',{className:'tl-stack'},panel(el('h2',null,'Payments'),el('p',{className:'tl-muted'},mode==='stripe'?'Stripe connected in test mode.':'Stripe selected; server keys and webhook configuration are required.'),el('div',{className:'tl-info'},'Live checkout and commercial delivery are disabled.')),panel(el('h2',null,'Environment'),el('p',null,mode==='demo'?'Browser demo · local data only · no login':'Server test · SQLite · authenticated admin'),el('p',{className:'tl-muted'},'Credentials are configured on the server, never in the frontend.')),panel(el('h2',null,'Delivery'),el('p',null,'Sample PDF only. Final guide, verified webhook and email delivery are pending.')));
 else content=el('div',{className:'tl-stack'},metrics(),chart(),table(dated.slice(0,5),true));
 return el('div',{className:'tl-admin'},el('aside',{className:'tl-sidebar'+(menu?' open':'')},el('a',{className:'tl-wordmark',href:'/'},'template',el('em',null,'lover'),'.'),el('div',{className:'tl-sidebar-sub'},'STORE MANAGEMENT'),el('nav',{'aria-label':'Administration'},nav.map(([id,label,href])=>el('a',{key:id,href,className:tab===id?'active':'',onClick:e=>{if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(href)}},'aria-current':tab===id?'page':undefined},el(Icon,{name:id}),label))),el('div',{className:'tl-sidebar-bottom'},el('a',{href:'/'},el(Icon,{name:'arrow'}),'View store'),['test','stripe','admin-only'].includes(mode)?btn('Sign out',logout):el('small',null,'Demo environment'))),el('main',{className:'tl-admin-main'},el('header',{className:'tl-topbar'},btn('☰',()=>setMenu(!menu),'tl-menu'),el('span',{className:'tl-breadcrumb'},'TemplateLover / '+heading),el('span',{className:'tl-mode'},mode==='demo'?'BROWSER DEMO':'SERVER TEST'),el('span',{className:'tl-avatar','aria-label':'Store admin'},'TL')),el('div',{className:'tl-admin-content'},el('div',{className:'tl-page-head'},el('div',null,el('h1',null,heading),el('p',{className:'tl-muted'},'Manage your digital product business. '+(mode==='demo'?'Local test data only.':'Server test data only.'))),el('div',{className:'tl-actions'},el('select',{'aria-label':'Date range',value:period,onChange:e=>setPeriod(e.target.value)},el('option',{value:'7'},'Last 7 days'),el('option',{value:'30'},'Last 30 days'),el('option',{value:'all'},'All time')),btn(loading?'Refreshing…':'Refresh',refresh,'secondary',loading),link('New test order','/checkout','primary'))),notice(error),content,el('footer',{className:'tl-admin-footer'},'TemplateLover · Test environment · Real revenue $0.00'))))
}

let hotmartScriptPromise;
function loadHotmartScript(){
 if(window.checkoutElements?.init)return Promise.resolve(window.checkoutElements);
 if(hotmartScriptPromise)return hotmartScriptPromise;
 hotmartScriptPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://checkout.hotmart.com/lib/hotmart-checkout-elements.js';
  script.async=true;
  const timer=setTimeout(()=>{script.remove();reject(Error('Hotmart did not respond. Please try again.'))},18000);
  script.onload=()=>{clearTimeout(timer);if(window.checkoutElements?.init)resolve(window.checkoutElements);else reject(Error('Hotmart checkout could not initialize.'))};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Hotmart checkout could not load.'))};
  document.head.appendChild(script);
 }).catch(e=>{hotmartScriptPromise=undefined;throw e});
 return hotmartScriptPromise;
}
function HotmartCheckout({preview}){
 const [requested,setRequested]=useState(!preview),[error,setError]=useState(''),[attempt,setAttempt]=useState(0),[loading,setLoading]=useState(false);
 useEffect(()=>{
  if(!requested)return;
  let active=true;
  const root=document.getElementById('tl-hotmart-host');
  if(!root)return;
  const target=document.createElement('div');
  target.id='tl-hotmart-inline-'+crypto.randomUUID();
  target.style.width='100%';
  root.replaceChildren(target);
  setError('');setLoading(true);
  loadHotmartScript().then(lib=>{
   if(!active)return;
   return Promise.resolve(lib.init('inlineCheckout',{offer:'ixyvdrvx'}).mount('#'+target.id));
  }).then(()=>{if(active)setLoading(false)}).catch(e=>{if(active){setError(message(e));setLoading(false)}});
  return()=>{active=false;target.remove()};
 },[requested,attempt]);
 return el('div',{className:'tl-commerce'},
  el('header',{className:'tl-public-header'},el('a',{className:'tl-wordmark',href:'/'},'template',el('em',null,'lover'),'.'),el('span',{className:'tl-mode'},preview?'HOTMART PREVIEW':'HOTMART CHECKOUT')),
  el('main',{className:'tl-public-wrap'},el('a',{href:'/',className:'tl-back'},'← Back to bundle'),el('h1',null,'Complete your order'),el('p',{className:'tl-muted'},'The 2027 Life Reset Bundle · Digital product'),
  preview?el('p',{className:'tl-info'},'Integration preview. Hotmart may process real payments. Do not submit payment details unless you intend to purchase.'):null,
  el('div',{className:'tl-checkout-grid',style:{alignItems:'start'}},
   panel(el('h2',null,'Secure payment with Hotmart'),!requested?btn('Load Hotmart checkout',()=>setRequested(true),'primary'):null,loading?el('p',{role:'status'},'Loading secure checkout…'):null,notice(error),error?btn('Retry checkout',()=>setAttempt(v=>v+1)):null,el('div',{id:'tl-hotmart-host',style:{width:'100%',minWidth:0}}),el('p',{className:'tl-muted'},'Payment details are handled by Hotmart. The final price, currency and taxes are shown in the payment form.')),
   panel(el('img',{className:'tl-cover',src:'/images/hero-bundle.webp',alt:'Three planner bundle'}),el('h2',null,'The complete bundle'),el('ul',{className:'tl-inclusions'},productNames.map(n=>el('li',{key:n},el(Icon,{name:'check'}),n))),el('div',{className:'tl-total'},'Listed bundle price',el('strong',null,'$24.99 USD')),el('small',{className:'tl-muted'},'Google Sheets · No subscription · Digital product')))))
}

function CommerceRoot(){
 const [mode,setMode]=useState(demo()?'demo':'loading');
 useEffect(()=>{if(!demo())api('/config').then(v=>setMode(v.mode)).catch(()=>setMode('disabled'))},[]);
 const path=location.pathname;
 if(path.startsWith('/admin'))return el(Admin,{mode});
 const hotmartLive=(import.meta.env.VITE_HOTMART_ENABLED==='true'&&import.meta.env.VITE_SALES_ENABLED==='true');
 const hotmartPreview=(demo()||import.meta.env.VITE_HOTMART_PREVIEW==='true')&&new URLSearchParams(location.search).get('provider')==='hotmart';
 if(path.startsWith('/checkout')&&(hotmartLive||hotmartPreview))return el(HotmartCheckout,{preview:!hotmartLive});
 return el('div',{className:'tl-commerce'},el(Header,{mode}),path.startsWith('/checkout')?el(Checkout,{mode}):el(OrderPage,{mode}));
}
return CommerceRoot;

})()
export default CommerceRoot
