import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronDown, CircleDollarSign, Download, Heart, Leaf, LockKeyhole, Menu, Sparkles, TrendingUp, X } from 'lucide-react'
import './App.css'

const checkout = '/checkout'
const ga = import.meta.env.VITE_GA4_ID?.trim() || ''
const pixel = import.meta.env.VITE_META_PIXEL_ID?.trim() || ''
type Planner = 'budget' | 'habits' | 'fitness'
const shots: Record<Planner, { src: string; title: string; alt: string }> = {
  budget: { src: '/images/budget/01.png', title: 'Budget dashboard', alt: 'Actual 2027 budget spreadsheet showing income, spending, bills and savings' },
  habits: { src: '/images/habits/01.png', title: 'January habit tracker', alt: 'Actual January 2027 habit tracker with daily checkboxes and progress summary' },
  fitness: { src: '/images/fitness/01.webp', title: 'Fitness dashboard', alt: 'Actual fitness spreadsheet showing personal goals, tracking metrics and charts' },
}
const gallery = [shots.budget, shots.habits, { src: '/images/habits/02.png', title: 'Yearly goals & habits', alt: 'Actual yearly habit planner with example goals, monthly, weekly and daily habits' }, shots.fitness, { src: '/images/fitness/04.webp', title: 'Weekly meal planner', alt: 'Actual weekly meal planner with editable meal and calorie fields' }]
const loomId = import.meta.env.VITE_LOOM_VIDEO_URL?.match(/^https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/([a-f0-9-]+)(?:[/?#]|$)/i)?.[1]
function Brand() { return <a className="brand" href="/" aria-label="TemplateLover home"><span className="brand-icon"><Heart size={16} fill="currentColor" /></span>template<em>lover</em><span className="brand-dot">.</span></a> }

type GalleryShot = { src: string; title: string; alt: string; kind?: 'video'; poster?: string }
// First image is the official/default product image. Add new real product images here.
const productImages: Record<Planner, GalleryShot[]> = {
  "habits": [
  {
    "src": "/images/habits/03.png",
    "title": "Habit & Goal Tracker",
    "alt": "Habit & Goal Tracker — preview 3"
  },
  {
    "src": "/images/habits/02.png",
    "title": "Planner preview 2",
    "alt": "Habit & Goal Tracker — preview 2"
  },
  {
    "src": "/images/habits/01.png",
    "title": "Planner preview 3",
    "alt": "Habit & Goal Tracker — preview 1"
  },
  {
    "src": "/images/habits/04.mp4",
    "title": "Video preview",
    "alt": "Habit tracker video preview",
    "kind": "video",
    "poster": "/images/habits/01.png"
  }
],
  "fitness": [
    {
      "src": "/images/fitness/01.webp",
      "title": "Insights Dashboard",
      "alt": "Fitness spreadsheet preview — Insights Dashboard"
    },
    {
      "src": "/images/fitness/02.webp",
      "title": "Weight Loss Tracker",
      "alt": "Fitness spreadsheet preview — Weight Loss Tracker"
    },
    {
      "src": "/images/fitness/03.webp",
      "title": "Calorie Tracker",
      "alt": "Fitness spreadsheet preview — Calorie Tracker"
    },
    {
      "src": "/images/fitness/04.webp",
      "title": "Weekly Meal Planner",
      "alt": "Fitness spreadsheet preview — Weekly Meal Planner"
    },
    {
      "src": "/images/fitness/05.webp",
      "title": "Grocery List",
      "alt": "Fitness spreadsheet preview — Grocery List"
    },
    {
      "src": "/images/fitness/06.webp",
      "title": "Workout Planner",
      "alt": "Fitness spreadsheet preview — Workout Planner"
    },
    {
      "src": "/images/fitness/07.webp",
      "title": "Habit Tracker",
      "alt": "Fitness spreadsheet preview — Habit Tracker"
    },
    {
      "src": "/images/fitness/08.webp",
      "title": "Body Measurements",
      "alt": "Fitness spreadsheet preview — Body Measurements"
    },
    {
      "src": "/images/fitness/09.webp",
      "title": "Progress Pictures",
      "alt": "Fitness spreadsheet preview — Progress Pictures"
    }
  ],
  "budget": [
  {
    "src": "/images/budget/01.png",
    "title": "Monthly Budget Planner",
    "alt": "Monthly Budget Spreadsheet — preview 1"
  },
  {
    "src": "/images/budget/02.png",
    "title": "Budget preview 2",
    "alt": "Monthly Budget Spreadsheet — preview 2"
  },
  {
    "src": "/images/budget/03.png",
    "title": "Budget preview 3",
    "alt": "Monthly Budget Spreadsheet — preview 3"
  }
]
}
const tlOptimizedMedia: Record<string, {preview:string;thumb:string;w:number;h:number}> = {"/images/habits/01.png":{"preview":"/images/habits/01.preview.webp","w":1254,"h":1254,"thumb":"/images/habits/01.thumb.webp"},"/images/habits/02.png":{"preview":"/images/habits/02.preview.webp","w":1254,"h":1254,"thumb":"/images/habits/02.thumb.webp"},"/images/habits/03.png":{"preview":"/images/habits/03.preview.webp","w":1254,"h":1254,"thumb":"/images/habits/03.thumb.webp"},"/images/fitness/01.webp":{"preview":"/images/fitness/01.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/01.thumb.webp"},"/images/fitness/02.webp":{"preview":"/images/fitness/02.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/02.thumb.webp"},"/images/fitness/03.webp":{"preview":"/images/fitness/03.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/03.thumb.webp"},"/images/fitness/04.webp":{"preview":"/images/fitness/04.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/04.thumb.webp"},"/images/fitness/05.webp":{"preview":"/images/fitness/05.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/05.thumb.webp"},"/images/fitness/06.webp":{"preview":"/images/fitness/06.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/06.thumb.webp"},"/images/fitness/07.webp":{"preview":"/images/fitness/07.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/07.thumb.webp"},"/images/fitness/08.webp":{"preview":"/images/fitness/08.preview.webp","w":1254,"h":1254,"thumb":"/images/fitness/08.thumb.webp"},"/images/fitness/09.webp":{"preview":"/images/fitness/09.preview.webp","w":1280,"h":1280,"thumb":"/images/fitness/09.thumb.webp"},"/images/budget/01.png":{"preview":"/images/budget/01.preview.webp","w":1254,"h":1254,"thumb":"/images/budget/01.thumb.webp"},"/images/budget/02.png":{"preview":"/images/budget/02.preview.webp","w":1254,"h":1254,"thumb":"/images/budget/02.thumb.webp"},"/images/budget/03.png":{"preview":"/images/budget/03.preview.webp","w":1254,"h":1254,"thumb":"/images/budget/03.thumb.webp"}}
function ProductGallery({images,onPreview}:{images:GalleryShot[];onPreview:(shot:GalleryShot)=>void}){
  const [index,setIndex]=useState(0)
  const current=images[index]
  const move=(delta:number)=>setIndex(i=>(i+delta+images.length)%images.length)
  return <div className="funnel-product-images product-gallery" role="group" aria-label="Product media gallery" onKeyDown={event=>{if(images.length<2||(event.target as HTMLElement).closest("video"))return;if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();move(event.key==='ArrowLeft'?-1:1)}}}>
    {current.kind==='video'?<div className="funnel-screen gallery-main gallery-video"><div className="gallery-picture"><video key={current.src} src={current.src} poster={current.poster ? (tlOptimizedMedia[current.poster]?.preview || current.poster) : undefined} controls playsInline preload="metadata" aria-label={current.alt}/></div><span className="screen-caption"><span aria-live="polite">{current.title}</span><span className="zoom-label">Video</span></span></div>:<button type="button" className="funnel-screen gallery-main" onClick={()=>onPreview(current)} aria-label={'Enlarge '+current.title}>
      <div className="gallery-picture"><img src={tlOptimizedMedia[current.src]?.preview || current.src} width={tlOptimizedMedia[current.src]?.w} height={tlOptimizedMedia[current.src]?.h} alt={current.alt} loading="lazy" decoding="async"/></div>
      <span className="screen-caption"><span aria-live="polite">{current.title}</span><span className="zoom-label">↗ View full size</span></span>
    </button>}
    <div className="gallery-controls">
      <button type="button" className="gallery-arrow" onClick={()=>move(-1)} disabled={images.length<2} aria-label="Previous product image">‹</button>
      <div className="gallery-thumbs">{images.map((shot,i)=><button key={shot.src} type="button" className={'gallery-thumb'+(i===index?' selected':'')} aria-label={'Show '+shot.title} aria-pressed={i===index} onClick={()=>setIndex(i)}><span className="gallery-thumb-media"><img src={tlOptimizedMedia[(shot.kind==='video'?shot.poster:shot.src)||'']?.thumb || (shot.kind==='video'?shot.poster:shot.src)} alt="" loading="lazy" decoding="async"/>{shot.kind==='video'&&<span className="gallery-play" aria-hidden="true">▶</span>}</span><span>{shot.title}</span></button>)}</div>
      <button type="button" className="gallery-arrow" onClick={()=>move(1)} disabled={images.length<2} aria-label="Next product image">›</button>
    </div>
    <p className="funnel-image-note"><span aria-live="polite">{index+1} / {images.length}</span> · Actual product previews · Sample data shown</p>
  </div>
}

function App() {
  const [menu,setMenu]=useState(false)
  const [preview,setPreview]=useState<(typeof gallery)[number] | null>(null)
  const [zoomed,setZoomed]=useState(false)
  const [videoOpen,setVideoOpen]=useState(false)
  const [consent,setConsent]=useState(localStorage.getItem('tl-consent'))
  useEffect(()=>{if(!preview)return;const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setPreview(null)};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[preview])
  const showPreview=(shot:(typeof gallery)[number])=>{setZoomed(false);setPreview(shot)}
  useEffect(()=>{if(consent!=='yes')return
    if(ga){const s=document.createElement('script');s.async=true;s.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`;document.head.append(s);const w=window as Window & {dataLayer?:unknown[][];gtag?:(...args:unknown[])=>void};w.dataLayer=[];w.gtag=(...args)=>w.dataLayer?.push(args);w.gtag('js',new Date());w.gtag('config',ga);w.gtag('event','view_item',{currency:'USD',value:24.99})}
    if(pixel){const w=window as Window & {fbq?:((...args:unknown[])=>void)&{queue?:unknown[][];loaded?:boolean;version?:string}};const f=((...args:unknown[])=>{if(f.callMethod)f.callMethod(...args);else f.queue.push(args)}) as ((...args:unknown[])=>void)&{callMethod?:(...args:unknown[])=>void;queue:unknown[][];loaded:boolean;version:string};f.queue=[];f.loaded=true;f.version='2.0';w.fbq=f;f('init',pixel);f('track','PageView');f('track','ViewContent');const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';document.head.append(s)}
  },[consent])
  const beginCheckout=()=>{if(consent==='yes'){const w=window as Window & {gtag?:(...args:unknown[])=>void;fbq?:(...args:unknown[])=>void};if(ga)w.gtag?.('event','begin_checkout',{currency:'USD',value:24.99});if(pixel)w.fbq?.('track','InitiateCheckout')}}
  const cta=(label:string)=><a className="button button-dark" href={checkout} onClick={beginCheckout}>{label}<ArrowUpRight size={18}/></a>
  return <>
    <div className="announcement">2027 Life Reset Bundle <span>✦</span> 3 Google Sheets planners · One payment</div>
    <header className="site-header"><div className="container header-inner"><Brand/><nav className={menu?'nav open':'nav'} aria-label="Main navigation"><a href="/products/index.html" onClick={()=>setMenu(false)}>All Products</a><a href="#inside" onClick={()=>setMenu(false)}>What’s inside</a><a href="#how" onClick={()=>setMenu(false)}>How it works</a><a href="#faq" onClick={()=>setMenu(false)}>FAQ</a></nav><div className="header-actions"><a href={checkout} onClick={beginCheckout}>Bundle · $24.99 <ArrowUpRight size={16}/></a><button className="menu-toggle" onClick={()=>setMenu(!menu)} aria-label={menu?'Close menu':'Open menu'}>{menu?<X/>:<Menu/>}</button></div></div></header>
    <main>
      <section className="hero"><div className="container hero-grid"><div className="hero-copy"><div className="eyebrow"><i/> THE 2027 LIFE RESET BUNDLE</div><h1>The Ultimate <em>2027 Planner Bundle</em></h1><p>Get three editable Google Sheets templates to track habits and goals, organize fitness and manage your monthly budget. All for one payment.</p><div className="hero-points"><ul className={"feature-checks"}><li><span aria-hidden={"true"}>{"✓"}</span>{"Budget, expenses, savings & bills"}</li><li><span aria-hidden={"true"}>{"✓"}</span>{"Habit tracking, mood, goals & progress"}</li><li><span aria-hidden={"true"}>{"✓"}</span>{"10-tab fitness and wellness tracker"}</li></ul></div><div className="hero-actions">{cta('Get my 2027 bundle')}<span>Three planners · One simple bundle<br/><strong>$24.99 USD</strong> · one-time payment</span></div><div className="hero-foot"><span><Check size={15}/> Works with Google Sheets</span><span><Check size={15}/> Reusable monthly habit tracker</span></div></div><div style={{width:'100%',minWidth:0}}><button type="button" className="feature-screen" style={{display:'block',width:'100%',borderRadius:16,border:0,aspectRatio:'1672 / 941',background:'#eef0e8'}} onClick={()=>showPreview({src:'/images/hero-bundle.webp',title:'3-in-1 Life Tracker Bundle',alt:'Budget and Finance, Fitness and Weight Loss, and Habits and Goals trackers together'})} aria-label="Enlarge 3-in-1 Life Tracker Bundle"><img src="/images/hero-bundle.webp" alt="Budget and Finance, Fitness and Weight Loss, and Habits and Goals trackers together" width={1672} height={941} loading="eager" fetchPriority="high" decoding="async" style={{display:'block',width:'100%',height:'auto',objectFit:'contain'}}/></button></div></div></section>
      <div className="ribbon"><div className="container ribbon-inner"><span><CircleDollarSign size={17}/> One-time purchase</span><span><Heart size={17}/> No subscription</span><span><CalendarDays size={17}/> Works with Google Sheets</span><span><Leaf size={17}/> Editable digital templates</span></div></div>
      <section id={"inside"} className={"section funnel-contents"}><div className={"container"}><div className={"center-heading"}><span className={"section-label"}>{"WHAT WILL YOU GET?"}</span><h2>{"3 complete planners. One bundle."}</h2><p>{"See exactly what is included in every Google Sheets template."}</p></div><div className={"funnel-jumps"}><a href={"#habits"} className={"funnel-jump habits"}><span className={"module-number"}>{"01"}</span><strong>{"Habit & Goal Tracker"}</strong><span>{"Explore planner ↓"}</span></a><a href={"#fitness"} className={"funnel-jump fitness"}><span className={"module-number"}>{"02"}</span><strong>{"Weight Loss & Fitness Spreadsheet Tracker"}</strong><span>{"Explore planner ↓"}</span></a><a href={"#budget"} className={"funnel-jump budget"}><span className={"module-number"}>{"03"}</span><strong>{"Monthly Budget Spreadsheet"}</strong><span>{"Explore planner ↓"}</span></a></div></div></section>
      <section id={"habits"} className={"section funnel-product habits"}><div className={"container"}><div className="funnel-product-grid"><div className={"funnel-product-heading"}><span className={"module-number"}>{"PRODUCT 01 / 03"}</span><span className={"funnel-chip"}>{"Reusable monthly tracking tab"}</span><h2>{"Habit & Goal Tracker"}</h2><p>{"Build better routines with an editable tracker for your daily, weekly and monthly habits. Organize goals, reflect on your routines and visualize progress."}</p></div><ProductGallery images={productImages.habits} onPreview={showPreview}/><div className={"funnel-product-content"}><h3 className={"funnel-included-heading"}>{"What’s included"}</h3><div className={"funnel-feature-grid"}><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Daily, weekly & monthly habit tracker"}</h3><p>{"Customize habits, goals and categories; check off your routines."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Mood tracker"}</h3><p>{"Reflect on your emotions and spot patterns over time."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Progress charts"}</h3><p>{"Visualize daily and monthly progress."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Top & low habits"}</h3><p>{"Identify your strongest and weakest routines."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"What Broke My Habit"}</h3><p>{"Log skipped habits and create action plans."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Category summary"}</h3><p>{"See the balance of habits across life areas."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Next habits to try"}</h3><p>{"Plan future habits with start dates and categories."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Reflection & notes"}</h3><p>{"Record insights and set monthly intentions."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Automatic calculations"}</h3><p>{"Progress and streaks update as you track."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Customizable template"}</h3><p>{"Personalize habits, categories, colors and editable areas."}</p></div></div></div></div></div><div className={"funnel-product-bottom"}><div><strong>{"Included in the complete bundle"}</strong><span>{"3 Google Sheets templates + PDF guide · $24.99 USD"}</span><a href="/habit-goal-tracker" style={{display:'inline-block',fontSize:'13px',marginTop:'6px',textDecoration:'underline',color:'#405e48'}}>View individual planner — $9.99 ↗</a></div>{cta('Get the complete bundle — $24.99')}</div></div></section>
      <section id={"fitness"} className={"section funnel-product fitness"}><div className={"container"}><div className="funnel-product-grid"><div className={"funnel-product-heading"}><span className={"module-number"}>{"PRODUCT 02 / 03"}</span><span className={"funnel-chip"}>{"10 tabs · All-in-one tracker"}</span><h2>{"Weight Loss & Fitness Spreadsheet Tracker"}</h2><p>{"Keep fitness, nutrition and personal progress organized in one spreadsheet, with an automated dashboard for your recorded data."}</p></div><ProductGallery images={productImages.fitness} onPreview={showPreview}/><div className={"funnel-product-content"}><h3 className={"funnel-included-heading"}>{"What’s included"}</h3><div className={"funnel-feature-grid"}><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Weight loss & calories"}</h3><p>{"Weight Loss Tracker and Calorie Tracker."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Nutrition"}</h3><p>{"Weekly Meal Planner and Grocery List."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Workouts & habits"}</h3><p>{"Workout Planner and Habit Tracker."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Progress"}</h3><p>{"Body Measurements and Progress Pictures."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Insights dashboard"}</h3><p>{"Key numbers and visual charts for your recorded progress."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Setup"}</h3><p>{"Enter your starting information in the dedicated setup area."}</p></div></div></div></div></div><div className={"funnel-product-bottom"}><div><strong>{"Included in the complete bundle"}</strong><span>{"3 Google Sheets templates + PDF guide · $24.99 USD"}</span><a href="/fitness-tracker" style={{display:'inline-block',fontSize:'13px',marginTop:'6px',textDecoration:'underline',color:'#405e48'}}>View individual planner — $9.99 ↗</a></div>{cta('Get the complete bundle — $24.99')}</div></div></section>
      <section id={"budget"} className={"section funnel-product budget"}><div className={"container"}><div className="funnel-product-grid"><div className={"funnel-product-heading"}><span className={"module-number"}>{"PRODUCT 03 / 03"}</span><span className={"funnel-chip"}>{"Monthly financial dashboard"}</span><h2>{"Monthly Budget Spreadsheet"}</h2><p>{"Track your income, expenses, savings and debt in a clear, editable Google Sheets budget planner. Compare budgeted and actual amounts in one place."}</p></div><ProductGallery images={productImages.budget} onPreview={showPreview}/><div className={"funnel-product-content"}><h3 className={"funnel-included-heading"}>{"What’s included"}</h3><div className={"funnel-feature-grid"}><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Cash flow summary"}</h3><p>{"Track money coming in and going out."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Income summary"}</h3><p>{"See your earnings in one place."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Bill tracker"}</h3><p>{"Organize bills and compare budgeted and actual payments."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Expense summary"}</h3><p>{"Break down spending by category."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Savings tracker"}</h3><p>{"Set savings goals and record your progress."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Debt tracker"}</h3><p>{"Track your debt and payments."}</p></div></div><div className={"funnel-feature"}><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><div><h3>{"Visual charts"}</h3><p>{"Review your cash flow and spending allocation."}</p></div></div></div></div></div><div className={"funnel-product-bottom"}><div><strong>{"Included in the complete bundle"}</strong><span>{"3 Google Sheets templates + PDF guide · $24.99 USD"}</span><a href="/budget-planner" style={{display:'inline-block',fontSize:'13px',marginTop:'6px',textDecoration:'underline',color:'#405e48'}}>View individual planner — $9.99 ↗</a></div>{cta('Get the complete bundle — $24.99')}</div></div></section>
      <section className={"section funnel-delivery"}><div className={"container funnel-delivery-grid"}><div><span className={"section-label"}>{"WHAT YOU ACTUALLY RECEIVE"}</span><h2>{"Your digital download."}</h2><p>{"A PDF quick-start guide with access links and instructions for making your own editable copies of all three templates in Google Sheets. No physical item will be shipped."}</p></div><div className={"funnel-delivery-card"}><strong>{"1 PDF guide + 3 Google Sheets templates + bonus"}</strong><div className={"delivery-files"}><div><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><span>{"Habit & Goal Tracker"}</span></div><div><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><span>{"Weight Loss & Fitness Spreadsheet Tracker"}</span></div><div><span className={"feature-tick"} aria-hidden={"true"}>{"✓"}</span><span>{"Monthly Budget Spreadsheet"}</span></div></div><p>{"Free Google account required · One-time payment · No subscription"}</p>{cta('Get the complete bundle — $24.99')}</div></div></section>
      {loomId&&<section className="section demo-section" id="demo"><div className="container demo-grid"><div><span className="section-label">SEE IT IN ACTION</span><h2>A quick look<br/><em>inside the bundle.</em></h2><p>Watch a walkthrough of the actual planners before choosing your fresh start.</p></div><div className="demo-player">{videoOpen?<iframe src={`https://www.loom.com/embed/${loomId}`} title="TemplateLover 2027 bundle walkthrough" allow="fullscreen; picture-in-picture" allowFullScreen/>:<button onClick={()=>setVideoOpen(true)} aria-label="Play planner walkthrough"><img src={shots.budget.src} alt="Budget planner screenshot used as the video preview"/><span>▶ Watch the walkthrough</span></button>}</div></div></section>}
      <section className="section steps" id="how"><div className="container"><div className="center-heading"><span className="section-label">EASY FROM THE FIRST CLICK</span><h2>How to <em>use your planners.</em></h2></div><div className="steps-grid">{[{icon:<LockKeyhole/>,title:'Get the bundle',text:'Make one secure purchase when checkout opens.'},{icon:<Download/>,title:'Open your guide',text:'Your download will explain how to access all three planners.'},{icon:<Sparkles/>,title:'Make your copies',text:'Save your own editable copies to your Google Drive.'},{icon:<TrendingUp/>,title:'Make it yours',text:'Add your goals, routines and numbers as you go.'}].map((step,i)=><div className="step" key={step.title}><div className="step-icon">{step.icon}</div><small>0{i+1}</small><h3>{step.title}</h3><p>{step.text}</p></div>)}</div></div></section>
      <section className="section offer-section" id="offer"><div className="container offer-grid"><div><span className="section-label">YOUR NEXT CHAPTER STARTS HERE</span><h2>Get the complete bundle.<br/><em>Only $24.99.</em></h2><p>Get all three editable Google Sheets planners and a quick-start guide. No monthly subscription.</p></div><div className="offer-card"><span className="offer-tag">THE COMPLETE BUNDLE</span><h3>The 2027 Life Reset Bundle</h3><p>Three editable Google Sheets templates, the bonus Yearly Habit Planner and a PDF guide with access links and setup instructions.</p><div className="offer-list">{['Habit & Goal Tracker','Weight Loss & Fitness Spreadsheet Tracker','Monthly Budget Spreadsheet','PDF quick-start guide with template links'].map(v=><div key={v}><Check size={17}/>{v}</div>)}</div><div className="offer-bottom"><strong>$24.99 <small>USD · one-time payment</small></strong>{cta("Get my bundle")}<div className="offer-trust" aria-label="Purchase information"><span><Check size={16}/> No subscription or extra planner fees</span><span><Check size={16}/> Editable copies in your Google Drive</span><span><Check size={16}/> PDF guide with setup instructions</span><span><Check size={16}/> Digital product, no shipping required</span><span><LockKeyhole size={16}/> Secure checkout by Hotmart</span></div></div></div></div></section>
      <section className="section faq-section" id="faq"><div className="container faq-grid"><div><span className="section-label">GOOD TO KNOW</span><h2>Questions, <em>answered.</em></h2><p>Everything you need to know before you begin.</p></div><div className="faq-list">{[['What is included?','You receive a PDF guide with links to the Habit & Goal Tracker, Weight Loss & Fitness Spreadsheet Tracker and Monthly Budget Spreadsheet.'],['Do I need a Google account?','Yes. You will need a free Google account to create editable copies in your own Google Drive.'],['Do I need Excel?','No. The three templates are designed for Google Sheets. A free Google account is enough.'],['Do I need to pay for Google Sheets?','No. A standard Google account is enough to use Google Sheets.'],['Can I use the planners on my phone?','Yes, with the Google Sheets app. For the most comfortable setup and overview of wide sheets, we recommend starting on a laptop.'],['How will I receive my purchase?','After confirmed payment, you receive a PDF access guide with links to your purchased Google Sheets templates. Make an editable copy in Google Drive.'],['Can I customize the templates?','Yes. Once you make your copies, you can enter your information and personalize editable areas. Some formulas and layouts should be left in place.'],['Is this a subscription?','No. The bundle is priced at $24.99 USD as a one-time payment.'],['Do I need spreadsheet experience?','No advanced knowledge is needed. The guide explains how to copy and begin using the planners.'],['What is the refund policy?','The guarantee period is displayed at checkout. See our Refund Policy or email support@templatelover.com for assistance.']].map(([q,a],i)=><details key={q} open={i===0}><summary>{q}<ChevronDown size={19}/></summary><p>{a}</p></details>)}</div></div></section>
      <section className="closing"><div className="container"><span className="section-label">HELLO, 2027</span><h2>Ready to plan 2027?<br/><em>Get all three planners.</em></h2><p>Budget, habits and fitness · $24.99 USD · One-time payment</p><a className="button button-light" href={checkout} onClick={beginCheckout}>Get the complete bundle <ArrowUpRight size={18}/></a><span className="closing-flower">✳</span></div></section>
    </main>
    <footer><div className="container footer-main"><div><Brand/><p>Three editable digital planners for Google Sheets.</p></div><div><strong>Explore</strong><a href="/products/index.html">All Products</a><a href="#inside">What’s included</a><a href="#how">How it works</a><a href="#faq">FAQ</a></div><div><strong>Information</strong><a href="/privacy.html">Privacy</a><a href="/terms.html">Terms</a><a href="/refunds.html">Refunds</a></div></div><div className="container footer-bottom"><span>© 2026 TemplateLover. All rights reserved.</span><span>Digital planners for personal use.</span></div></footer>
    <div className={"store-sticky"}><div><strong>{"$24.99"}</strong><span>{"3 planners · Pay once"}</span></div>{cta('Get the bundle')}</div>
    {preview&&<div className="image-modal" role="dialog" aria-modal="true" aria-label={`${preview.title} screenshot`} onClick={()=>setPreview(null)}><div className="image-modal-content" onClick={event=>event.stopPropagation()}><div className="image-modal-head"><div><strong>{preview.title}</strong><span>Actual planner screenshot · Sample entries shown</span></div><div><button onClick={()=>setZoomed(!zoomed)}>{zoomed?'Fit to screen':'Zoom to 100%'}</button><button className="image-modal-close" onClick={()=>setPreview(null)} aria-label="Close screenshot"><X size={20}/></button></div></div><div className={`image-modal-scroll ${zoomed?'zoomed':''}`}><img src={preview.src} alt={preview.alt}/></div></div></div>}
    {!consent&&<div className="consent-banner" role="dialog" aria-label="Analytics preferences"><p>We use optional analytics to understand visits. The site works either way.</p><div><button onClick={()=>{localStorage.setItem('tl-consent','no');setConsent('no')}}>Decline</button><button onClick={()=>{localStorage.setItem('tl-consent','yes');setConsent('yes')}}>Accept analytics</button></div></div>}
  </>
}
export default App
