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
function OrderPage({mode}){
 const [row,setRow]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);const c=current();const routeId=location.pathname.split('/')[2];
 async function load(){setBusy(true);setError('');try{if(!c||routeId&&routeId!==c.id)throw Error('No matching order in this browser session.');let r=mode==='demo'?read().find(o=>o.id===c.id):await api('/orders/'+encodeURIComponent(c.id),{headers:{Authorization:'Bearer '+c.access}});if(!r)throw Error('Order not found');setRow(r)}catch(e){setError(message(e));setRow(null)}finally{setBusy(false)}}
 useEffect(()=>{if(mode!=='loading')load()},[mode]);
 async function download(){setError('');try{let r;if(mode==='demo'){const rows=read(),o=rows.find(x=>x.id===c.id);if(!o||o.status!=='paid')throw Error('Order not paid');r=await fetch('/demo-guide.pdf');if(r.ok){o.downloads++;save(rows)}}else{r=await fetch('/api/commerce/orders/'+encodeURIComponent(c.id)+'/download',{headers:{Authorization:'Bearer '+c.access},cache:'no-store'})}if(!r.ok)throw Error('Download unavailable');const url=URL.createObjectURL(await r.blob()),a=document.createElement('a');a.href=url;a.download='TemplateLover-TEST-guide.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);load()}catch(e){setError(message(e))}}
 return el('main',{className:'tl-public-wrap tl-order-wrap'},el('h1',null,row?.status==='paid'?'Your test download is ready':'Order status'),notice(error),panel(busy?el('p',null,'Loading order…'):row?el('div',{className:'tl-order-content'},el('div',{className:'tl-order-icon'},el(Icon,{name:row.status==='paid'?'check':'clock'})),el('h2',null,row.id),badge(row.status),el('p',{className:'tl-muted'},row.status==='paid'?'Test payment confirmed. Download the sample PDF; no commercial links are included.':row.status==='pending'?row.provider==='stripe'?'Awaiting Stripe confirmation. Refresh after completing payment.':'Awaiting test confirmation. Confirm in the dashboard, then refresh.':'Download unavailable for this order.'),el('div',{className:'tl-total'},'Total',el('strong',null,money(row.amount))),btn('Download test PDF',download,'primary',row.status!=='paid'),btn('Refresh status',load),mode==='demo'?link('Open demo dashboard','/admin'):null):link('Back to store','/','primary')))
}
const nav=[['overview','Overview','/admin'],['orders','Orders','/admin/orders'],['customers','Customers','/admin/customers'],['analytics','Analytics','/admin/analytics'],['realtime','Live View','/admin/realtime'],['products','Products','/admin/products'],['settings','Settings','/admin/settings']];
function route(){const p=location.pathname.replace(/\/+$/,'');return p==='/admin'?'overview':p.split('/')[2]||'overview'}
function RealtimeView({data,error,loading,visitor,setVisitor}){
 const n=v=>(Number(v)||0).toLocaleString('en-US');
 const name=p=>({'/':'Life Reset Bundle','/products':'All Products','/habit-goal-tracker':'Habit & Goal Tracker','/fitness-tracker':'Fitness Tracker','/budget-planner':'Budget Planner','/checkout':'Bundle checkout','/habit-goal-tracker/checkout':'Habit checkout','/fitness-tracker/checkout':'Fitness checkout','/budget-planner/checkout':'Budget checkout'}[p]||p);
 const clock=v=>v?new Date(v).toLocaleTimeString('en-US',{hour12:false}):'—';
 const action=e=>({page_view:'Viewed page',checkout_view:'Opened checkout',cta_click:'Clicked purchase CTA',bundle_select:'Selected bundle',bundle_deselect:'Deselected bundle',gallery_next:'Next gallery image',gallery_previous:'Previous gallery image',gallery_preview:'Selected gallery thumbnail',gallery_zoom:'Zoomed image',gallery_close:'Closed preview',product_preview:'Opened product preview',video_preview:'Played video',faq_open:'Opened FAQ',view_bundle:'Viewed bundle link',view_product:'Viewed product link',section_inside:'Clicked what is inside',section_how:'Clicked how it works',section_faq:'Clicked FAQ link',payment_retry:'Retried payment form'}[e.event==='interaction'?e.target:e.event]||e.event);
 function table(headers,items){
  const heading=el('thead',null,el('tr',null,headers.map(h=>el('th',{key:h},h))));
  const rows=items.length?items.map((r,i)=>el('tr',{key:i},r.map((v,j)=>el('td',{key:j},v)))):[el('tr',{key:'empty'},el('td',{colSpan:headers.length,className:'tl-empty'},'No recorded activity.'))];
  return el('div',{className:'tl-table-wrap'},el('table',null,heading,el('tbody',null,rows)));
 }
 const metric=(title,value,desc)=>el('div',{className:'tl-panel tl-metric',key:title},el('span',{className:'tl-muted'},title),el('strong',null,value),el('small',{className:'tl-muted'},desc));
 const visitorLink=id=>el('button',{type:'button',className:'tl-textbtn',onClick:()=>setVisitor(id)},'Visitor '+id.slice(0,8));
 if(!data)return panel(el('h2',null,loading?'Connecting to Live View…':'Live View unavailable'),el('p',{className:'tl-muted'},error||'Waiting for the server.'));
 const feed=[...(data.recent||[]).map(e=>({...e,kind:'visit',time:e.created_at})),...(data.purchases||[]).map(e=>({...e,kind:'order',time:e.updated_at}))].sort((a,b)=>b.time-a.time).slice(0,100);
 const journey=visitor?panel(
  el('div',{className:'tl-panel-heading'},el('h2',null,'Visitor '+visitor.slice(0,8)+' · Journey'),btn('Close journey',()=>setVisitor(''))),
  el('p',{className:'tl-muted'},'Most recent actions in the last hour. No form inputs or payment details are recorded.'),
  data.visitor!==visitor?el('p',{className:'tl-muted'},'Loading journey…'):table(['Time','Action','Page','Target'],(data.journey||[]).slice().reverse().map(e=>[clock(e.created_at),action(e),name(e.page),e.event==='cta_click'?name(e.target):'—']))
 ):null;
 return el('div',{className:'tl-stack'},
  panel(el('div',{className:'tl-panel-heading'},el('div',null,el('h2',null,error?'Connection interrupted':'● Live activity'),el('p',{className:'tl-muted'},error?'Last successful update: '+clock(data.now)+' · '+error:'Updated '+clock(data.now)+' · Refreshes every 5 seconds')),el('span',{className:'tl-status '+(error?'pending':'paid')},error?'Stale':'Live')),el('p',{className:'tl-muted'},'Server traffic includes anonymous page requests regardless of consent. Detailed active sessions and journeys below require analytics consent. Active means presence within '+data.windowSeconds+' seconds.')),
  data.audience?panel(el('h2',null,'Live server traffic · All consent choices'),el('p',{className:'tl-muted'},'Counts page requests immediately, before consent and after decline. Last 60 seconds in five-second buckets; not unique visitors or active sessions. No visitor identifiers.'),el('div',{className:'tl-metrics'},metric('Page requests',n(data.audience.requests),'Last minute'),metric('Checkout requests',n(data.audience.checkoutRequests),'Last minute')),table(['Page','Requests'],(data.audience.pages||[]).map(r=>[name(r.page),n(r.requests)])),el('h3',null,'Recent server activity'),table(['Time bucket','Page','Requests'],(data.audience.recent||[]).map(r=>[clock(r.bucket),name(r.page),n(r.requests)])),el('a',{href:'/admin/audience'},'View historical server audience')):null,
  el('div',{className:'tl-metrics'},metric('Consented active sessions',n(data.active),'Last '+data.windowSeconds+' seconds'),metric('Viewing products',n(data.active-data.checkout),'Consented sessions outside checkout'),metric('In checkout',n(data.checkout),'Consented sessions on checkout pages'),metric('Purchase updates',n((data.purchases||[]).length),'Latest hour · up to 50')),
  panel(el('h2',null,'Active pages'),table(['Page','Online sessions','Share'],(data.pages||[]).map(r=>[name(r.page),n(r.count),data.active?Math.round(r.count/data.active*100)+'%':'0%']))),
  panel(el('h2',null,'Live traffic sources'),table(['Source','Online sessions'],(data.sources||[]).map(r=>[r.source,n(r.count)]))),
  panel(el('h2',null,'Active visitors'),el('p',{className:'tl-muted'},'Select a visitor to inspect their recorded actions. Up to 100 active sessions displayed.'),table(['Anonymous visitor','Current page','Source','Campaign','Device','Last seen'],(data.sessions||[]).map(r=>[visitorLink(r.visitor),name(r.page),r.source,r.campaign||'—',r.device,clock(r.last_seen)]))),
  journey,
  panel(el('h2',null,'Live activity feed'),el('p',{className:'tl-muted'},'Most recent recorded actions and verified order updates from the last hour. Order updates are separate from anonymous visitor sessions.'),table(['Time','Visitor / order','Action','Page / product','Source'],feed.map(e=>e.kind==='order'?[clock(e.time),e.transaction_id,'Hotmart: '+e.status,e.product,e.source]:[clock(e.time),visitorLink(e.visitor),action(e),name(e.page),e.source]))),
  !data.webhookConfigured?panel(el('p',{className:'tl-muted'},'Hotmart webhook not yet configured. Purchase updates will appear only after verified notifications arrive.')):null);
}

function HotmartOfferSettings(){
 const products=[['habit-goal-tracker','Habit & Goal Tracker','$9.99'],['fitness-tracker','Weight Loss & Fitness Tracker','$9.99'],['budget-planner','Monthly Budget Planner','$9.99'],['bundle','2027 Life Reset Bundle','$24.99']];
 const [offers,setOffers]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(false);
 useEffect(()=>{let active=true;api('/admin/offers').then(d=>{if(active)setOffers(d.offers)}).catch(e=>{if(active)setError(message(e))});return()=>{active=false}},[]);
 async function submit(e){e.preventDefault();setBusy(true);setError('');setSaved(false);try{const d=await post('/admin/offers',{offers:Object.fromEntries(products.map(([k])=>[k,offers[k].trim()]))});setOffers(d.offers);setSaved(true)}catch(e){setError(message(e))}finally{setBusy(false)}}
 return panel(el('h2',null,'Hotmart offers'),el('p',{className:'tl-muted'},'Enter the public offer code from Hotmart → Pricing and offers. Each code must correspond to the correct product and one-time price. An empty field disables that checkout. Changes apply to new checkout loads immediately.'),
  notice(error),offers?el('form',{className:'tl-form',onSubmit:submit},products.map(([k,title,price])=>el('label',{className:'tl-field',key:k},title+' · '+price+' USD',el('input',{type:'text',value:offers[k]??'',placeholder:'Offer code',maxLength:80,pattern:'[A-Za-z0-9_\\-]*',autoComplete:'off',spellCheck:false,disabled:busy,onChange:e=>{setOffers(v=>({...v,[k]:e.target.value}));setSaved(false)}}))),el('p',{className:'tl-muted'},'Verify the product and price in Hotmart before saving. A previously used code remains valid for incoming refunds and order updates; it cannot be reassigned to another product.'),el('button',{type:'submit',className:'tl-btn primary',disabled:busy},busy?'Saving…':'Save offer codes'),saved?el('p',{role:'status',className:'tl-info'},'Saved. The checkout will use the updated codes on its next load.'):null):el('p',{className:'tl-muted'},error?'Settings could not load. Refresh this page.':'Loading offers…'));
}

function LiveAdminContent({tab,detail,data,loading,period,navigate}){
 if(!data)return panel(el('h2',null,loading?'Loading store data…':'Store data unavailable'),el('p',{className:'tl-muted'},'Refresh the dashboard once the server is available. No sample sales are shown.'));
 const n=v=>(Number(v)||0).toLocaleString('en-US'),fmt=(a,c)=>{try{return new Intl.NumberFormat('en-US',{style:'currency',currency:c}).format(a)}catch{return n(a)+' '+c}},t=data.totals||{},counts=Object.fromEntries((data.orderCounts||[]).map(x=>[x.status,x.count])),orders=data.orders||[];
 const m=(title,value,icon,caption)=>el('div',{className:'tl-panel tl-metric',key:title},el('div',null,el('span',{className:'tl-muted'},title),el('span',{className:'tl-metric-icon'},el(Icon,{name:icon}))),el('strong',null,value),el('small',{className:'tl-muted'},caption));
 const metrics=()=>el('div',{className:'tl-metrics'},m('Visitor sessions',n(t.visitors),'customers','Consent-based sessions'),m('Unique CTA clicks',n(t.clickers),'analytics','Sessions with at least one CTA click'),m('Total CTA clicks',n(t.clicks),'check','All recorded purchase-button clicks'),m('Checkout sessions',n(t.checkout_visitors),'orders','Unique checkout sessions'));
 const sales=()=>el('div',{className:'tl-metrics'},m('Paid orders',n(counts.paid),'wallet','Confirmed Hotmart orders'),m('Pending orders',n(counts.pending),'clock','Awaiting payment'),m('Refunds / chargebacks',n((counts.refunded||0)+(counts.chargeback||0)),'refresh','Recorded transaction status'),m('Bundle selections',n(t.upgrades),'products','Bundle checkbox selections'));
 const rows=(title,headers,items,description)=>panel(el('h2',null,title),description?el('p',{className:'tl-muted'},description):null,el('div',{className:'tl-table-wrap'},el('table',null,el('thead',null,el('tr',null,headers.map(h=>el('th',{key:h},h)))),el('tbody',null,items.length?items.map((r,i)=>el('tr',{key:i},r.map((v,j)=>el('td',{key:j},v)))):el('tr',null,el('td',{colSpan:headers.length,className:'tl-empty'},'No recorded data in this period.'))))));
 const traffic=()=>rows('Traffic sources & campaigns',['Source','Medium','Campaign','Visitors','CTA sessions','CTA clicks','Checkouts'],(data.sources||[]).map(r=>[r.source,r.medium||'—',r.campaign||'—',n(r.visitors),n(r.clickers),n(r.clicks),n(r.checkout_visitors)]),'UTM attribution and anonymous sessions, only with analytics consent.');
 const pages=()=>rows('Page performance',['Page','Views','CTA sessions','CTA clicks','Checkouts'],(data.pages||[]).map(r=>[r.page,n(r.pageviews),n(r.clickers),n(r.clicks),n(r.checkout_visitors)]));
 const revenue=()=>panel(el('h2',null,'Paid sales by currency'),el('div',{className:'tl-metrics'},(data.revenue||[]).map(r=>m(r.currency,fmt(r.gross,r.currency),'wallet',n(r.count)+' paid orders'))),!(data.revenue||[]).length?el('p',{className:'tl-muted'},'No verified paid orders.'):null,el('p',{className:'tl-muted'},'Reported gross buyer amounts; not net payouts. Currencies are kept separate.'));
 const orderRows=(recent=false)=>rows(recent?'Recent Hotmart orders':'Hotmart orders',['Transaction','Product','Status','Amount','Source','Date'],(recent?orders.slice(0,5):orders).map(r=>[el('button',{className:'tl-textbtn',onClick:()=>navigate('/admin/orders/'+encodeURIComponent(r.transaction_id))},r.transaction_id),r.product,badge(r.status),fmt(r.amount,r.currency),r.source,date(r.created_at)]),'Verified notifications only; up to 250 transactions in this period.');
 if(tab==='orders'&&detail){const r=orders.find(x=>x.transaction_id===detail);return el('div',{className:'tl-stack'},btn('← All orders',()=>navigate('/admin/orders')),r?panel(el('h2',null,r.transaction_id),badge(r.status),el('dl',{className:'tl-details'},['Product',r.product,'Offer code',r.offer_code,'Amount',fmt(r.amount,r.currency),'Source',r.source,'Created',date(r.created_at),'Updated',date(r.updated_at)].map((v,i)=>el(i%2?'dd':'dt',{key:i},v))),el('p',{className:'tl-muted'},'Payment status is managed by verified Hotmart notifications. No manual payment or refund actions.')):panel(el('p',null,'Transaction is not in the current period.')));}
 if(tab==='orders')return orderRows();
 if(tab==='analytics')return el('div',{className:'tl-stack'},data.days==='today'?el('p',{className:'tl-muted'},'Today · Since midnight (Africa/Casablanca)'):null,metrics(),traffic(),pages());
 if(tab==='customers')return panel(el('h2',null,'Customers'),el('p',{className:'tl-muted'},'Hotmart manages buyer identities and contact information. TemplateLover stores transaction references only for live orders. View customer records in your Hotmart account.'),el('a',{className:'tl-btn secondary',href:'https://app.hotmart.com/',target:'_blank',rel:'noopener noreferrer'},'Open Hotmart'));
 if(tab==='products')return el('div',{className:'tl-stack'},...[[ '2027 Life Reset Bundle','$24.99','/','/images/hero-bundle.webp'],['Habit & Goal Tracker','$9.99','/habit-goal-tracker','/images/habits/03.png'],['Weight Loss & Fitness Tracker','$9.99','/fitness-tracker','/images/fitness/01.webp'],['Monthly Budget Planner','$9.99','/budget-planner','/images/budget/01.png']].map(([title,price,url,img])=>panel(el('div',{className:'tl-product-admin'},el('img',{src:img,alt:title}),el('div',null,el('h2',null,title),el('strong',{className:'tl-big'},price+' USD'),el('p',{className:'tl-muted'},'PDF access guide with Google Sheets links · one-time payment'),link('View storefront',url))))));
 if(tab==='settings')return el('div',{className:'tl-stack'},el(HotmartOfferSettings),panel(el('h2',null,'Hotmart notifications'),el('p',null,data.webhookConfigured?'Webhook token configured. Confirm delivery with a real notification.':'Webhook token not configured on the server.'),el('p',{className:'tl-muted'},location.origin+'/api/commerce/hotmart/webhook'),el('p',{className:'tl-muted'},'Offer allowlist: '+(data.offerCodes||[]).join(', '))),panel(el('h2',null,'Storage & authentication'),el('p',null,'Authenticated Node backend · private SQLite storage.'),el('p',{className:'tl-muted'},'Keep the existing cPanel environment and persistent database. No credentials are exposed to this dashboard.')),panel(el('h2',null,'Delivery'),el('p',null,'Hotmart provides the purchased PDF access guide. Upload each product guide to its own offer. Support: support@templatelover.com.')));
 return el('div',{className:'tl-stack'},metrics(),sales(),revenue(),traffic(),orderRows(true));
}
function Admin({mode}){
 const [tab,setTab]=useState(route),[detail,setDetail]=useState(location.pathname.split('/')[3]||''),[auth,setAuth]=useState(mode==='demo'),[ready,setReady]=useState(mode==='demo'),[rows,setRows]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(false),[period,setPeriod]=useState('30'),[query,setQuery]=useState(''),[status,setStatus]=useState('all'),[action,setAction]=useState(''),[menu,setMenu]=useState(false),[liveData,setLiveData]=useState(null),[realtime,setRealtime]=useState(null),[realtimeError,setRealtimeError]=useState(''),[visitor,setVisitor]=useState('');
 const liveMode=mode==='admin-only';
 const navigate=(href)=>{history.pushState(null,'',href);setTab(route());setDetail(location.pathname.split('/')[3]||'');setMenu(false);setError('')};
 useEffect(()=>{const fn=()=>{setTab(route());setDetail(location.pathname.split('/')[3]||'')};window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn)},[]);
 async function refresh(){setLoading(true);try{if(liveMode){setLiveData(await api('/admin/live?days='+(period==='today'||[7,30,90].includes(Number(period))?period:'90')))}else setRows(mode==='demo'?read():(await api('/admin/orders')).orders);setError('')}catch(e){if(liveMode)setLiveData(null);if(e.status===401){setRows([]);setLiveData(null);setAuth(false);navigate('/admin/login')}setError(message(e))}finally{setLoading(false)}}
 useEffect(()=>{if(mode==='demo'){setAuth(true);setReady(true)}else if(['test','stripe','admin-only'].includes(mode)){api('/admin/session').then(()=>setAuth(true)).catch(()=>{setAuth(false);if(location.pathname!=='/admin/login'){history.replaceState(null,'','/admin/login');setTab('login')}}).finally(()=>setReady(true))}else if(mode==='disabled')setReady(true)},[mode]);
 useEffect(()=>{if(auth&&['demo','test','stripe','admin-only'].includes(mode))refresh()},[auth,mode,period]);
 useEffect(()=>{
  if(!auth||!liveMode||tab!=='realtime')return;
  let closed=false,timer,controller;
  async function poll(){
   if(closed)return;
   if(document.visibilityState==='hidden'){timer=setTimeout(poll,5000);return}
   controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
   try{const result=await api('/admin/realtime'+(visitor?'?visitor='+encodeURIComponent(visitor):''),{signal:controller.signal});if(!closed){setRealtime(result);setRealtimeError('')}}
   catch(e){if(!closed){setRealtimeError(message(e));if(e.status===401){setRealtime(null);setLiveData(null);setAuth(false);navigate('/admin/login')}}}
   finally{clearTimeout(timeout);if(!closed)timer=setTimeout(poll,5000)}
  }
  poll();return()=>{closed=true;clearTimeout(timer);controller?.abort()};
 },[auth,liveMode,tab,visitor]);
 useEffect(()=>{if(!auth||!liveMode||tab==='realtime')return;let busy=false;const timer=setInterval(async()=>{if(busy||document.visibilityState==='hidden')return;busy=true;try{await refresh()}finally{busy=false}},30000);return()=>clearInterval(timer)},[auth,liveMode,tab,period]);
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
 if(liveMode&&tab==='realtime')content=el(RealtimeView,{data:realtime,error:realtimeError,loading:!realtime&&!realtimeError,visitor,setVisitor});
 else if(tab==='realtime')content=panel(el('p',null,'Live View is available in the authenticated live store mode.'));
 else if(liveMode)content=el(LiveAdminContent,{tab,detail:decodeURIComponent(detail),data:liveData,loading,period,navigate});
 else if(tab==='orders'&&detail){const o=rows.find(r=>r.id===detail);content=el('div',null,btn('← All orders',()=>navigate('/admin/orders')),o?el('div',{className:'tl-detail-grid'},panel(el('h2',null,o.id),badge(o.status),el('dl',{className:'tl-details'},['Customer',o.customer,'Email',o.email,'Created',date(o.created_at),'Paid',date(o.paid_at),'Payment provider',o.provider,'Total',money(o.amount),'Downloads',o.downloads].map((v,i)=>el(i%2?'dd':'dt',{key:i},v)))),panel(el('h2',null,'Order actions'),el('p',{className:'tl-muted'},'Test orders only. These actions do not charge or refund money.'),el('div',{className:'tl-form'},o.provider==='stripe'?el('span',null,'Managed by verified Stripe webhooks.'):o.status==='pending'?[btn('Confirm test payment',()=>update(o.id,'paid'),'primary',action===o.id),btn('Cancel test order',()=>update(o.id,'cancelled'),'secondary',action===o.id)]:o.status==='paid'?btn('Mark test refunded',()=>update(o.id,'refunded'),'secondary',action===o.id):el('span',null,'No actions available')))):panel(el('p',null,loading?'Loading…':'Order not found')))}
 else if(tab==='orders')content=el('div',{className:'tl-stack'},el('div',{className:'tl-filters'},el('input',{placeholder:'Search order, name or email','aria-label':'Search orders',value:query,onChange:e=>setQuery(e.target.value)}),el('select',{'aria-label':'Order status',value:status,onChange:e=>setStatus(e.target.value)},['all','pending','paid','cancelled','refunded'].map(v=>el('option',{key:v,value:v},v==='all'?'All statuses':v)))),table(filtered));
 else if(tab==='customers')content=panel(el('h2',null,'Customers'),el('p',{className:'tl-muted'},'Unique fictional customer records in the selected period.'),el('div',{className:'tl-table-wrap'},el('table',null,el('thead',null,el('tr',null,['Name','Email','Orders','Test revenue','Latest order'].map(t=>el('th',{key:t},t)))),el('tbody',null,[...customers.values()].map(o=>el('tr',{key:o.email},el('td',null,o.name),el('td',null,o.email),el('td',null,o.count),el('td',null,money(o.paid)),el('td',null,date(o.last)))))),customers.size===0?el('p',{className:'tl-empty'},'No customers yet.'):null));
 else if(tab==='analytics')content=el('div',{className:'tl-stack'},metrics(),chart(),el('div',{className:'tl-metrics'},metric('Paid orders',paid.length,'check','Test only'),metric('Refunded',dated.filter(o=>o.status==='refunded').length,'refresh','Test refunds'),metric('Downloads',dated.reduce((a,o)=>a+o.downloads,0),'download','Sample PDF requests'),metric('Avg. paid order',money(paid.length?Math.round(gross/paid.length):0),'wallet','Test payments')),panel(el('h2',null,'Acquisition analytics'),el('p',{className:'tl-muted'},'Visitor conversion, campaign attribution and advertising costs are not available until tracking is configured. Payment rate is not website conversion.')));
 else if(tab==='products')content=panel(el('div',{className:'tl-product-admin'},el('img',{src:'/images/budget-real.webp',alt:'Budget planner preview'}),el('div',null,el('h2',null,'2027 Life Reset Bundle'),el('strong',{className:'tl-big'},'$24.99 USD'),el('p',{className:'tl-muted'},'One-time payment · 3 Google Sheets planners + PDF guide'),el('ul',{className:'tl-inclusions'},productNames.map(n=>el('li',{key:n},el(Icon,{name:'check'}),n))),link('View storefront','/'))));
 else if(tab==='settings')content=el('div',{className:'tl-stack'},panel(el('h2',null,'Payments'),el('p',{className:'tl-muted'},mode==='stripe'?'Stripe connected in test mode.':'Stripe selected; server keys and webhook configuration are required.'),el('div',{className:'tl-info'},'Live checkout and commercial delivery are disabled.')),panel(el('h2',null,'Environment'),el('p',null,mode==='demo'?'Browser demo · local data only · no login':'Server test · SQLite · authenticated admin'),el('p',{className:'tl-muted'},'Credentials are configured on the server, never in the frontend.')),panel(el('h2',null,'Delivery'),el('p',null,'Sample PDF only. Final guide, verified webhook and email delivery are pending.')));
 else content=el('div',{className:'tl-stack'},metrics(),chart(),table(dated.slice(0,5),true));
 return el('div',{className:'tl-admin'},el('aside',{className:'tl-sidebar'+(menu?' open':'')},el('a',{className:'tl-wordmark',href:'/'},'template',el('em',null,'lover'),'.'),el('div',{className:'tl-sidebar-sub'},'STORE MANAGEMENT'),el('nav',{'aria-label':'Administration'},nav.map(([id,label,href])=>el('a',{key:id,href,className:tab===id?'active':'',onClick:e=>{if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){e.preventDefault();navigate(href)}},'aria-current':tab===id?'page':undefined},el(Icon,{name:id}),label))),el('div',{className:'tl-sidebar-bottom'},el('a',{href:'/'},el(Icon,{name:'arrow'}),'View store'),['test','stripe','admin-only'].includes(mode)?btn('Sign out',logout):el('small',null,'Demo environment'))),el('main',{className:'tl-admin-main'},el('header',{className:'tl-topbar'},btn('☰',()=>setMenu(!menu),'tl-menu'),el('span',{className:'tl-breadcrumb'},'TemplateLover / '+heading),el('span',{className:'tl-mode'},mode==='demo'?'BROWSER DEMO':liveMode?'LIVE STORE':'SERVER TEST'),el('span',{className:'tl-avatar','aria-label':'Store admin'},'TL')),el('div',{className:'tl-admin-content'},el('div',{className:'tl-page-head'},el('div',null,el('h1',null,heading),el('p',{className:'tl-muted'},'Manage your digital product business. '+(mode==='demo'?'Local test data only.':liveMode?'Real consented traffic and verified Hotmart orders.':'Server test data only.'))),el('div',{className:'tl-actions'},el('select',{'aria-label':'Date range',value:period,onChange:e=>setPeriod(e.target.value)},liveMode?el('option',{value:'today'},'Today'):null,el('option',{value:'7'},'Last 7 days'),el('option',{value:'30'},'Last 30 days'),liveMode?el('option',{value:'90'},'Last 90 days'):el('option',{value:'all'},'All time')),btn(loading?'Refreshing…':'Refresh',refresh,'secondary',loading),liveMode?link('Server audience','/admin/audience','secondary'):null,link('View store','/','primary'))),notice(error),content,el('footer',{className:'tl-admin-footer'},liveMode?'TemplateLover · Live store · Verified data only':'TemplateLover · Test environment · Real revenue $0.00'))))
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
function HotmartCheckout(){
 const [error,setError]=useState(''),[attempt,setAttempt]=useState(0),[loading,setLoading]=useState(true);
 useEffect(()=>{
  let active=true;
  const root=document.getElementById('tl-hotmart-host');
  if(!root)return;
  const target=document.createElement('div');
  target.id='tl-hotmart-inline-'+crypto.randomUUID();
  target.style.width='100%';
  root.replaceChildren(target);
  setError('');setLoading(true);
  api('/offers').then(async cfg=>{
   if(!active)return;const offer=cfg.offers?.bundle;if(!offer)throw Error('Bundle checkout is not configured.');
   const lib=await loadHotmartScript();if(!active)return;
   return Promise.resolve(lib.init('inlineCheckout',{offer,...(window.tlCheckoutAttribution?.()||{})}).mount('#'+target.id));
  }).then(()=>{if(active)setLoading(false)}).catch(e=>{if(active){setError(message(e));setLoading(false)}});
  return()=>{active=false;target.remove()};
 },[attempt]);
 return el('div',{className:'tl-commerce'},
  el('header',{className:'tl-public-header'},el('a',{className:'tl-wordmark',href:'/'},'template',el('em',null,'lover'),'.'),el('span',{style:{display:'inline-flex',alignItems:'center',gap:7,color:'#28543a',background:'#edf3e9',border:'1px solid #d9e5d6',borderRadius:20,padding:'7px 12px',fontWeight:700,fontSize:12}},el('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.8,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},el('rect',{x:5,y:10,width:14,height:11,rx:2}),el('path',{d:'M8 10V7a4 4 0 0 1 8 0v3M12 14v3'})),'Secure checkout')),
  el('main',{className:'tl-public-wrap'},el('a',{href:'/',className:'tl-back'},'← Back to bundle'),el('h1',null,'Complete your order'),el('p',{className:'tl-muted',style:{marginBottom:22}},'The 2027 Life Reset Bundle · One-time purchase'),
  
  el('div',{className:'tl-checkout-grid',style:{alignItems:'start'}},
   panel(el('h2',null,'Secure payment with Hotmart'),loading?el('p',{role:'status'},'Loading secure checkout…'):null,notice(error?'The payment form could not load. Please try again.':''),error?btn('Retry checkout',()=>setAttempt(v=>v+1)):null,el('div',{id:'tl-hotmart-host',style:{width:'100%',minWidth:0}}),el('div',{style:{borderTop:'1px solid #e2e8de',marginTop:18,paddingTop:14}},el('strong',{style:{fontSize:13,color:'#28543a'}},'Your payment is processed by Hotmart'),el('p',{className:'tl-muted',style:{marginTop:6,lineHeight:1.6}},'Enter your details directly in the Hotmart payment form. TemplateLover does not collect your card details.'),el('small',{className:'tl-muted'},'Final price, currency and applicable taxes are displayed by Hotmart.'))),
   panel(el('img',{className:'tl-cover',src:'/images/hero-bundle.webp',alt:'Three planner bundle'}),el('h2',{style:{marginTop:15}},'Your order summary'),el('ul',{className:'tl-inclusions'},productNames.map(n=>el('li',{key:n},el(Icon,{name:'check'}),n))),el('div',{className:'tl-total'},'Listed bundle price',el('strong',null,'$24.99 USD')),el('div',{style:{display:'grid',gap:9,borderTop:'1px solid #e2e8de',paddingTop:15,marginTop:15}},...['One-time payment — no subscription','Digital product — no shipping required','PDF access guide with Google Sheets links'].map(t=>el('div',{key:t,style:{display:'flex',alignItems:'center',gap:8,fontSize:13,color:'#405e48'}},el(Icon,{name:'check'}),t))),el('div',{style:{display:'flex',flexWrap:'wrap',gap:'8px 16px',fontSize:12,marginTop:18,color:'#53695a'}},el('a',{href:'/terms.html',target:'_blank',rel:'noopener noreferrer',style:{textDecoration:'underline'}},'Terms'),el('a',{href:'/privacy.html',target:'_blank',rel:'noopener noreferrer',style:{textDecoration:'underline'}},'Privacy'),el('a',{href:'/refunds.html',target:'_blank',rel:'noopener noreferrer',style:{textDecoration:'underline'}},'Refunds'))))))
}

function CommerceRoot(){
 const [mode,setMode]=useState(demo()?'demo':'loading');
 useEffect(()=>{if(!demo())api('/config').then(v=>setMode(v.mode)).catch(()=>setMode('disabled'))},[]);
 const path=location.pathname;
 if(path.startsWith('/admin'))return el(Admin,{mode});
 const hotmartLive=import.meta.env.VITE_HOTMART_ENABLED==='true'&&import.meta.env.VITE_SALES_ENABLED==='true';
 const hotmartPreview=!hotmartLive&&(demo()||import.meta.env.VITE_HOTMART_PREVIEW==='true');
 if(path.startsWith('/checkout')){
 if(hotmartLive||hotmartPreview)return el(HotmartCheckout,{});
 return el('div',{className:'tl-commerce'},el(Header,{mode:'disabled'}),el('main',{className:'tl-public-wrap'},panel(el('h1',null,'Checkout is not open yet'),el('p',null,'Please return when purchases are available.'),link('Back to bundle','/','primary'))));
 }
 return el('div',{className:'tl-commerce'},el(Header,{mode}),el(OrderPage,{mode}));
}
return CommerceRoot;

})()
export default CommerceRoot
