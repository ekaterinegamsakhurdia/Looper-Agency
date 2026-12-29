/* ═══════════════════════════════════════════════════════════
   PARTNER DATA — localStorage
═══════════════════════════════════════════════════════════ */
const PARTNER_DEFAULTS = [
  {id:'p0',  rank:'#1 Bank in Georgia',     name:'Top National Bank'},
  {id:'p1',  rank:'#1 Transportation',       name:'Leading Transport Co.'},
  {id:'p2',  rank:'Most Trusted Insurance',  name:'Top Insurer'},
  {id:'p3',  rank:'#2 Private University',   name:'Leading University'},
  {id:'p4',  rank:'#3 Auto Parts',           name:'Auto Parts Leader'},
  {id:'p5',  rank:'#4 Oil Importer',         name:'Oil Import Partner'},
  {id:'p6',  rank:'Tbilisi Dining Hub',      name:'Dining & Work Space'},
  {id:'p7',  rank:'International Retail',    name:'Global Retail Leader'},
  {id:'p8',  rank:'Top Real Estate',         name:'Highest Ranked RE'},
  {id:'p9',  rank:'Top Public School',       name:'Education Leader'},
  {id:'p10', rank:'#1 Sales Consulting',     name:'Strategy Partner'},
  {id:'p11', rank:'Global Pizza Brand',      name:"Domino's Pizza"},
];
function loadPartners(){
  try{const s=localStorage.getItem('looper_partners');if(s)return JSON.parse(s);}catch(e){}
  return PARTNER_DEFAULTS.slice(0,9).map(p=>({...p,photo:null}));
}
function savePartners(arr){
  try{localStorage.setItem('looper_partners',JSON.stringify(arr));}catch(e){}
}
let partners = loadPartners().slice(0,9);

/* ── Image config (set in js/config.js when running as a project; empty here) ── */
/* GSAP (loaded from index.html) takes over the scroll reveals, push-back, wheel smoothing and dashboard motion in js/motion.js;
   when it is missing, the hand-written versions below run instead */
window.LOOPER_GSAP = !!(window.gsap && window.ScrollTrigger);
const LOOPER_CFG = window.LOOPER_CONFIG || {heroCards:[],services:[],partners:[],cardBack:'',showUploader:false};
/* one accent system: every hue in the site is remapped into the blue → violet range */
const BV = h => 212 + ((((h%360)+360)%360)/360)*60;
/* uploader buttons are developer tools: shown only with #edit / ?edit in the URL (or showUploader:true in js/config.js) */
const EDIT_MODE = /(^|[#?&])edit(\b|=)/.test(location.hash+location.search) || LOOPER_CFG.showUploader===true;
document.documentElement.classList.toggle('edit-mode', EDIT_MODE);
const pmOpenBtn = document.getElementById('pmOpen'); if(pmOpenBtn) pmOpenBtn.hidden = !EDIT_MODE;

/* shared helper: shrink uploads so they fit in localStorage */
function fileToDataUrl(file, maxSide, cb){
  const fr = new FileReader();
  fr.onload = ev => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, maxSide/Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width*k); c.height = Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      cb(c.toDataURL('image/jpeg',0.86));
    };
    im.onerror = () => cb(ev.target.result);
    im.src = ev.target.result;
  };
  fr.readAsDataURL(file);
}
/* back-of-card image: config file wins over a browser upload */
let cardBackUrl = '';
try{ cardBackUrl = localStorage.getItem('looper_card_back') || ''; }catch(e){}
// Photos listed in config win over anything saved in the browser
partners.forEach((p,i)=>{ const src = (LOOPER_CFG.heroCards||[])[i]; if(src) p.photo = src; });

/* ═══════════════════════════════════════════════════════════
   LOADER — one glowing infinity line draws itself (0→100%),
   each lobe turning into a window onto the home page as the line
   closes it (right, then left); then the camera dives into the right one.
═══════════════════════════════════════════════════════════ */
(function(){
  const loader = document.getElementById('loader');
  const canvas = document.getElementById('loaderCanvas');
  const pctEl  = document.getElementById('loaderPct');
  const ctx    = canvas.getContext('2d');
  if(!loader || !ctx) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W=0,H=0,dpr=1,A=200,cx=0,cy=0;
  function resize(){
    dpr=Math.min(window.devicePixelRatio||1,2);
    W=window.innerWidth;H=window.innerHeight;
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    A=Math.min(W*0.30,330);cx=W/2;cy=H/2-Math.min(24,H*0.03);
  }
  resize();window.addEventListener('resize',resize);

  /* lemniscate, starting at the centre crossing and travelling into the right lobe first */
  const N=360, K=0.95;
  const pts=[];
  for(let i=0;i<=N;i++){
    const t=Math.PI/2 - (i/N)*Math.PI*2;          // π/2 → −3π/2  (centre → right lobe → centre → left lobe → centre)
    const s=Math.sin(t),c=Math.cos(t),d=1+s*s;
    pts.push([c/d,K*(s*c/d)]);                    // unit space (scaled by A when drawn)
  }
  // lobe centre in unit space (centroid of right lobe)
  const LOBE_X=0.56;

  function strokePath(upTo,lw,style,blur,glow){
    const n=Math.max(2,Math.floor(upTo*N));
    ctx.beginPath();
    for(let i=0;i<=n;i++){
      const p=pts[i];
      i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);
    }
    ctx.lineWidth=lw;ctx.strokeStyle=style;ctx.shadowBlur=blur;ctx.shadowColor=glow;
    ctx.stroke();
  }

  let openR=0, openL=0;                             // 0 → 1: how see-through each lobe is
  /* punch a lobe-shaped window through the black so the home page shows through */
  function cutLobe(from,to,alpha){
    if(alpha<=0) return;
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    ctx.globalAlpha=alpha*alpha*(3-2*alpha);          // smoothstep
    ctx.shadowBlur=0;
    ctx.fillStyle='#000';
    ctx.beginPath();
    for(let i=from;i<=to;i++){const p=pts[i];i>from?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]);}
    ctx.closePath();ctx.fill();
    ctx.restore();
  }

  function frame(prog,zoomT){
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    // camera: translate so the chosen lobe centre moves to the screen centre as we zoom
    const Smax=Math.max(W,H)/A*1.15*9;               // plenty to swallow the screen
    const S=Math.exp(Math.log(Smax)*zoomT);          // 1 → Smax, exponential = constant-speed dolly
    const pan=zoomT;                                 // 0 → 1
    const ox=cx - LOBE_X*A*pan*S;                   // pan toward lobe centre
    ctx.save();
    ctx.translate(ox, cy+(H/2-cy)*pan);
    ctx.scale(A*S,A*S);
    const px=1/(A*S);                                // one screen pixel in local units
    ctx.lineJoin='round';ctx.lineCap='round';

    cutLobe(0,N/2,openR);                             // right lobe: centre → centre
    cutLobe(N/2,N,openL);                             // left lobe

    // faint full track
    const wBase=Math.max(2.5,Math.min(5,W*0.004));
    const lwScreen=wBase*Math.pow(S,0.55)*(1-zoomT*0.35);   // line thickens as we get closer
    if(zoomT<1){
      ctx.globalAlpha=Math.max(0,1-zoomT*1.1);
      strokePath(1,1.5*px*Math.pow(S,0.3),'rgba(255,255,255,.12)',0,'transparent');
      ctx.globalAlpha=1;
    }

    // drawn part: blue→white gradient-ish by layering (wide glow, core)
    if(prog>0){
      const upTo=Math.min(prog,1);
      ctx.globalCompositeOperation='lighter';
      strokePath(upTo,lwScreen*px*2.6,'rgba(0,102,255,.22)',24*Math.min(S,4),'rgba(0,102,255,.9)');
      strokePath(upTo,lwScreen*px*1.2,'rgba(60,140,255,.95)',14,'rgba(0,120,255,1)');
      strokePath(upTo,lwScreen*px*0.45,'rgba(255,255,255,.95)',6,'#fff');
      ctx.globalCompositeOperation='source-over';
      // comet head
      if(prog<1){
        const hi=Math.floor(upTo*N),hp=pts[hi];
        ctx.shadowBlur=26;ctx.shadowColor='#4da3ff';
        ctx.fillStyle='#fff';
        ctx.beginPath();ctx.arc(hp[0],hp[1],lwScreen*px*1.5,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
    ctx.shadowBlur=0;
  }

  /* timing: tied to the real page load (never faster than the drawing, never waiting forever),
     shorter on repeat visits, instant with reduced motion, skippable at any time */
  let seen=false; try{ seen = sessionStorage.getItem('looper_seen')==='1'; }catch(e){}
  const DRAW_MS = reduce?10:(seen?600:1500), HOLD_MS = reduce?10:(seen?120:260), ZOOM_MS = reduce?10:(seen?750:1150);
  const OPEN_MS = reduce?1:(seen?250:380);      // fade-in of each window
  if(seen||reduce) loader.classList.add('fast');
  let ready = document.readyState==='complete';
  if(!ready){ window.addEventListener('load',()=>{ready=true},{once:true}); setTimeout(()=>{ready=true},5000); }
  let k=1;                                   // time multiplier: raised when the visitor skips
  function skip(){ k=6; ready=true; }         // any key / scroll / touch hurries the intro
  ['keydown','wheel','touchstart'].forEach(ev=>window.addEventListener(ev,skip,{passive:true,once:true}));
  let phase=0, phT=0, pp=0, last=performance.now();
  function easeIO(p){return p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2}
  let prog=0;
  /* a lobe starts opening once the line has closed it */
  function openWindows(dt){
    if(prog>=0.5){
      openR=Math.min(openR+dt/OPEN_MS,1);
      document.body.classList.add('loaded');    // hero starts animating behind the first window
    }
    if(prog>=1) openL=Math.min(openL+dt/OPEN_MS,1);
  }
  function loop(now){
    const dt=Math.max(0,Math.min(now-last,64))*k; last=now;
    if(phase===0){
      pp=Math.min(pp+dt/DRAW_MS, ready?1:0.9);   // waits at 90% until the page has really loaded
      const e=1-Math.pow(1-pp,2.2)*0.85-(1-pp)*0.15;   // quick start, gentle finish
      prog=pp<1?Math.min(Math.max(e,0),1):1;
      pctEl.innerHTML=Math.round(prog*100)+'<span style="font-size:.5em;opacity:.4">%</span>';
      openWindows(dt);
      frame(prog,0);
      if(pp>=1){phase=1;phT=0;}
    }else if(phase===1){
      openWindows(dt);
      frame(1,0);
      if(openL>=1) phT+=dt;                     // short beat once both windows are open
      if(phT>=HOLD_MS){phase=2;phT=0;loader.classList.add('zooming');}
    }else if(phase===2){
      phT+=dt;
      const p=Math.min(phT/ZOOM_MS,1);
      frame(1,easeIO(p));
      canvas.style.opacity=p>0.9?String(1-(p-0.9)/0.1):'1';
      if(p>=1){
        loader.classList.add('done');
        try{ sessionStorage.setItem('looper_seen','1'); }catch(e){}
        return;
      }
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

/* ═══════════════════════════════════════════════════════════
   NAV: compact on scroll + color swap
═══════════════════════════════════════════════════════════ */
(function(){
  const nav = document.getElementById('mainNav');
  const hero = document.getElementById('home');
  function update(){
    const scrolled = window.scrollY > 60;
    nav.classList.toggle('scrolled', scrolled);
  }
  window.addEventListener('scroll', update, {passive:true});
  update();
})();


/* ═══════════════════════════════════════════════════════════
   NAV EXTRAS: mobile menu, scroll-spy, scroll progress
═══════════════════════════════════════════════════════════ */


(function(){
  const nav=document.getElementById('mainNav'), toggle=document.getElementById('navToggle'), sheet=document.getElementById('navSheet');
  const root=document.documentElement;
  function setOpen(o){
    if(!toggle||!sheet) return;
    sheet.classList.toggle('open',o); toggle.setAttribute('aria-expanded',String(o));
    toggle.setAttribute('aria-label',o?'Close menu':'Open menu'); sheet.setAttribute('aria-hidden',String(!o));
    root.style.overflow=o?'hidden':'';
  }
  if(toggle){
    toggle.addEventListener('click',()=>setOpen(!sheet.classList.contains('open')));
    sheet.addEventListener('click',e=>{ if(e.target.closest('a')) setOpen(false); });
    window.addEventListener('keydown',e=>{ if(e.key==='Escape') setOpen(false); });
    window.addEventListener('resize',()=>{ if(window.innerWidth>1024) setOpen(false); });
  }
  /* scroll-spy — pages are stacked, so use the zero-height markers at each page's natural position */
  const order=['services','work','partners','photoSection','results','team','careers','contact'];
  const links=[...document.querySelectorAll('.nav-links a,.sheet-link')];
  const bar=document.getElementById('scrollProgress');
  const pins=[...document.querySelectorAll('.pin-prog')].map(el=>({i:el.querySelector('i'),wrap:el.closest('.work-wrap')}));
  let cur='';
  function spy(){
    const m=window._marks; if(!m) return;
    const y=window.innerHeight*0.5; let act='';
    order.forEach(id=>{ const el=m[id]; if(el && el.getBoundingClientRect().top<=y) act=id; });
    if(act!==cur){
      cur=act;
      links.forEach(a=>{ const on=a.getAttribute('href')==='#'+act; a.classList.toggle('active',on); if(on) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current'); });
    }
  }
  function progress(){
    const doc=document.documentElement, max=doc.scrollHeight-window.innerHeight;
    if(bar) bar.style.transform='scaleX('+(max>0?Math.min(1,window.scrollY/max):0).toFixed(4)+')';
    pins.forEach(p=>{
      if(!p.wrap||!p.i) return;
      const r=p.wrap.getBoundingClientRect(), span=r.height-window.innerHeight;
      const v=span>0?Math.max(0,Math.min(1,-r.top/span)):0;
      p.i.style.transform='scaleX('+v.toFixed(4)+')';
    });
  }
  function onScroll(){ spy(); progress(); }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  window.addEventListener('load',onScroll);
  setTimeout(onScroll,300);
})();

/* ── PAGE STACK ── */
(function(){
  const els=[...document.querySelectorAll('#home,#statsBand,#about,#services,.marquee-band,#workWrap,#vsWrap,#results,#partners,#team,#careers,#contact,body>footer')];
  if(!els.length) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  els.forEach((el,i)=>{
    el.classList.add('stack');
    if(i<els.length-1 && !reduce){ const sh=document.createElement('i'); sh.className='stack-shade'; el.appendChild(sh); el._shade=sh; el._op=0; }
  });
  function layout(){
    const vh=window.innerHeight;
    els.forEach(el=>{ el.style.top = Math.min(0, vh-el.offsetHeight)+'px'; });
  }
  function shade(){
    if(window.LOOPER_GSAP) return;            // js/motion.js scrubs the dimming + push-back with ScrollTrigger
    const vh=window.innerHeight;
    for(let i=0;i<els.length-1;i++){
      const a=els[i]; if(!a._shade) continue;
      const rn=els[i+1].getBoundingClientRect();
      let op=0;
      if(rn.top<vh && rn.bottom>0){
        const ra=a.getBoundingClientRect();
        const p=Math.max(0,Math.min(1,(ra.bottom-rn.top)/Math.min(a.offsetHeight,vh)));
        op=p*p*0.62;                       // ease-in: dims mostly as the new page takes over
      } else if(rn.bottom<=0) op=0.62;
      if(Math.abs(op-a._op)>0.004){ a._op=op; a._shade.style.opacity=op.toFixed(3); }
      pushBack(a, op>0 ? Math.sqrt(op/0.62) : 0, vh);
    }
  }
  /* push-back: while the next page slides over it, the covered page sinks back: it shrinks around the middle of
     what is on screen and its top corners round off. Cleared at rest so fixed children (hover images) keep working. */
  const PUSH_SCALE=0.08, PUSH_RADIUS=28;
  function pushBack(a,p,vh){
    p=Math.round(p*400)/400;
    if(p===a._push) return;
    a._push=p;
    if(p<=0){ a.style.transform=a.style.transformOrigin=a.style.clipPath=a.style.willChange=''; return; }
    const topVis=Math.max(0,a.offsetHeight-vh);   // tall pages are pinned at their bottom edge: this much is above the screen
    a.style.willChange='transform';
    a.style.transformOrigin=`50% ${topVis+vh/2}px`;
    a.style.transform=`scale(${(1-PUSH_SCALE*p).toFixed(4)})`;
    a.style.clipPath=`inset(${topVis}px 0 0 0 round ${(PUSH_RADIUS*p).toFixed(1)}px)`;
  }
  /* a page that is off-screen, or completely covered by the page above it, is not "live":
     its canvas / animation loops idle instead of drawing frames nobody can see */
  function live(){
    const vh=window.innerHeight, rs=els.map(e=>e.getBoundingClientRect());
    els.forEach((e,i)=>{
      const r=rs[i]; let covered=false;
      for(let j=i+1;j<els.length;j++){ const q=rs[j]; if(q.top<=1 && q.bottom>=vh-1){covered=true;break;} }
      e._live = r.bottom>0 && r.top<vh && !covered;
    });
  }
  window.stackLive = el=>{ const s=el&&el.closest&&el.closest('.stack'); return !s || s._live!==false; };
  let liveQueued=false;
  function tickAll(){ shade(); if(!liveQueued){ liveQueued=true; requestAnimationFrame(()=>{liveQueued=false;live();}); } }
  layout(); shade(); live();
  window.addEventListener('resize',()=>{layout();shade();live();},{passive:true});
  window.addEventListener('scroll',tickAll,{passive:true});
  window.addEventListener('load',()=>{layout();shade();});
  if(window.ResizeObserver){ const ro=new ResizeObserver(()=>{layout();shade();}); els.forEach(el=>ro.observe(el)); }
  window._stackEls = els;

  /* ── in-page links: pages are stacked/sticky, so a plain #hash jump can land on the wrong spot.
        Every page gets a zero-height marker at its natural position in the flow; links scroll to that. ── */
  const marks = {};
  els.forEach(el=>{
    if(!el.id) return;
    if(el.id==='workWrap'){ marks.work = document.getElementById('workAnchor'); return; }
    if(el.id==='vsWrap'){ marks.photoSection = document.getElementById('vsAnchor'); return; }
    const m=document.createElement('div'); m.style.cssText='height:0;pointer-events:none'; m.setAttribute('aria-hidden','true');
    el.parentNode.insertBefore(m, el); marks[el.id]=m;
  });
  window._marks = marks;
  /* arriving with #hash (e.g. back from a careers page): land exactly on that page, not the sticky element's raw offset */
  function jumpHash(){ const id=location.hash.slice(1); if(id && marks[id]){ window.scrollTo(0, Math.round(marks[id].getBoundingClientRect().top+window.scrollY)); } }
  window.addEventListener('load',()=>{ jumpHash(); setTimeout(jumpHash,350); });
  document.addEventListener('click',e=>{
    const a=e.target.closest && e.target.closest('a[href^="#"]');
    if(!a) return;
    const id=a.getAttribute('href').slice(1);
    const m=marks[id];
    if(!m) return;
    e.preventDefault();
    const top = m.getBoundingClientRect().top + window.scrollY;
    if(window.gsap && window.ScrollToPlugin) gsap.to(window,{scrollTo:{y:Math.round(top),autoKill:true},duration:1.2,ease:'expo.inOut',overwrite:true});
    else window.scrollTo({top:Math.round(top), behavior:'smooth'});
  });
})();


/* ═══════════════════════════════════════════════════════════
   SMOOTH WHEEL SCROLL — mouse-wheel steps glide to a stop instead of jumping.
   Touch, keyboard, scrollbar and anchor links keep their native behaviour.
═══════════════════════════════════════════════════════════ */
(function(){
  if(window.LOOPER_GSAP) return;              // js/motion.js drives the same glide with gsap.quickTo
  if(window.matchMedia && (matchMedia('(prefers-reduced-motion:reduce)').matches || matchMedia('(pointer:coarse)').matches)) return;
  let target=window.scrollY, cur=target, active=false, last=0, raf=0;
  const maxY=()=>document.documentElement.scrollHeight-window.innerHeight;
  function stop(){ active=false; if(raf) cancelAnimationFrame(raf); raf=0; target=cur=window.scrollY; }
  function loop(now){
    const dt=Math.min(now-last,50); last=now;
    cur += (target-cur)*(1-Math.pow(1-0.13,dt/16.667));
    if(Math.abs(target-cur)<0.5){ cur=target; active=false; raf=0; window.scrollTo(0,cur); return; }
    window.scrollTo(0,cur);
    raf=requestAnimationFrame(loop);
  }
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.defaultPrevented||Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
    if(document.documentElement.style.overflow==='hidden') return;
    if(e.target.closest && e.target.closest('.pm-panel,.lm-modal,#partnerManager,#logoManager,#navSheet,textarea,input,select')) return;
    e.preventDefault();
    let dy=e.deltaY; if(e.deltaMode===1) dy*=34; else if(e.deltaMode===2) dy*=window.innerHeight;
    if(!active){ target=cur=window.scrollY; }
    target=Math.max(0,Math.min(maxY(),target+dy));
    if(!active){ active=true; last=performance.now(); raf=requestAnimationFrame(loop); }
  },{passive:false});
  window.addEventListener('scroll',()=>{ if(!active){ target=cur=window.scrollY; } },{passive:true});
  ['pointerdown','keydown','touchstart'].forEach(t=>window.addEventListener(t,stop,{capture:true,passive:true}));
  document.addEventListener('click',e=>{ if(e.target.closest && e.target.closest('a[href^="#"]')) stop(); },true);
})();

/* ═══════════════════════════════════════════════════════════
   HERO CARD RING — Grail-style 3D carousel
   9 cards stand on a tilted ring and turn around it. Fronts face outward,
   so the far (upper) half of the ring shows the BACKS. The mouse tilts the
   whole ring and the hovered card pops forward with a Chapter-03 style
   neon edge. Scrolling gathers the ring into one stack.
═══════════════════════════════════════════════════════════ */
(function(){
  const layer = document.getElementById('orbitCardsLayer');
  if(!layer) return;
  const N = partners.length;                     // 9
  const hero = document.getElementById('home');
  const ring = document.createElement('div');
  ring.className = 'orbit-ring';   // kept only as a (now empty) anchor — see the note in frame()
  const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function hueFromX(nx){ return nx<.5 ? lerp(212,240,nx*2) : lerp(240,272,(nx-.5)*2); }  // same mapping as Chapter 03

  const BACK_SVG = `<svg width="52" height="32" viewBox="0 0 44 28" fill="none"><path d="M22 14C22 14 17 4 10 4C4.477 4 1 8.477 1 14C1 19.523 4.477 24 10 24C17 24 22 14 22 14ZM22 14C22 14 27 24 34 24C39.523 24 43 19.523 43 14C43 8.477 39.523 4 34 4C27 4 22 14 22 14Z" stroke="#0066FF" stroke-width="2.5" stroke-linecap="round"/></svg><div class="back-label">LOOPER</div>`;

  /* ── per-card personality (fixed, so the ring never jitters) ── */
  const cfg = partners.map((p,i)=>({
    yOff : Math.sin(i*2.399+0.6),          // -1..1 height variation
    roll : Math.sin(i*1.713+1.1)*5,        // small z-roll in degrees
    pitch: Math.cos(i*2.157+0.3)*6,        // small x-tilt in degrees
    rad  : 1 + Math.sin(i*3.1+0.4)*0.07,   // radius variation
    hue  : (i*37+210)%360,
    hv   : 0, rx:0, ry:0                   // hover amount + pointer offset (smoothed)
  }));

  const cardEls = partners.map((p,i)=>{
    const wrap = document.createElement('div');
    wrap.className = 'orbit-card';
    const inner = document.createElement('div');
    inner.className = 'orbit-card-inner';

    const front = document.createElement('div');
    front.className = 'orbit-card-front';
    front.style.background = `linear-gradient(160deg,hsl(${BV(cfg[i].hue)} 38% 24%) 0%,hsl(${BV(cfg[i].hue)+12} 45% 9%) 100%)`;
    const photoDiv = document.createElement('div');
    photoDiv.className = 'card-photo';
    const img = document.createElement('img');
    img.style.display = p.photo ? 'block' : 'none';
    if(p.photo) img.src = p.photo;
    img.alt = '';
    img.onerror = () => { img.style.display = 'none'; };   // missing file -> keep the plain card
    photoDiv.appendChild(img);
    front.appendChild(photoDiv);
    const gloss = document.createElement('div'); gloss.className='card-gloss'; front.appendChild(gloss);
    const fShade = document.createElement('div'); fShade.className='card-shade'; front.appendChild(fShade);

    const back = document.createElement('div');
    back.className = 'orbit-card-back';
    back.innerHTML = BACK_SVG;
    const bShade = document.createElement('div'); bShade.className='card-shade'; back.appendChild(bShade);

    inner.appendChild(front); inner.appendChild(back);
    wrap.appendChild(inner);
    layer.appendChild(wrap);          // cards are direct children of the perspective layer (flat stacking, never 3D-intersecting)
    wrap._inner=inner; wrap._front=front; wrap._back=back; wrap._img=img; wrap._gloss=gloss;
    wrap._fShade=fShade; wrap._bShade=bShade; wrap._hint={style:{}};
    return wrap;
  });

  /* ── geometry (recomputed on resize) ── */
  let W=0,H=0,CW=0,CH=0,R=0;
  function resize(){
    W = layer.offsetWidth || window.innerWidth;
    H = layer.offsetHeight || 750;
    const narrow = W < 700;
    CW = narrow ? Math.max(104, W*0.27) : clamp(W*0.118, 150, 240);
    CH = CW*1.4;
    R  = narrow ? W*0.40 : W*0.32;
    layer.style.setProperty('--cw', CW+'px');
    layer.style.setProperty('--ch', CH+'px');
    let ringY = (narrow ? 0.62 : 0.53)*H, fit = 1;
    if(!narrow){
      /* the whole ring stays on screen: scale it into the space under the headline.
         up / down = how far the tilted ring reaches above and below its centre */
      const head = hero.querySelector('.hero-head');
      const top = head ? head.getBoundingClientRect().bottom - hero.getBoundingClientRect().top : 200;
      const up = 0.22*R + 0.4*CH, down = 0.42*R + 0.62*CH, room = H - top - 24;
      fit = clamp(room/(up+down), 0.4, 1.25);
      ringY = top + (room - fit*(up+down))/2 + fit*up;
    }
    layer.style.setProperty('--ringY', ringY + 'px');
    layer.style.transformOrigin = '50% ' + ringY + 'px';
    layer.style.scale = fit;
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('load', resize);      // headline height settles once the fonts are in

  /* ── pointer ── */
  let mX=-9999, mY=-9999, mNX=0, mNY=0, mIn=false;
  /* press and drag (mouse or finger) sideways to spin the ring: one hero width = DRAG_DEG. Hover alone only tilts it */
  const DRAG_DEG = 240;
  let lastX = null, drag = 0;           // drag = degrees still to be turned (applied with a short glide)
  let grabbed = false;
  const letGo = ()=>{ grabbed=false; lastX=null; hero.classList.remove('grabbing'); };
  window.addEventListener('pointermove', e=>{
    const r = hero.getBoundingClientRect();
    mX=e.clientX; mY=e.clientY;
    mIn = e.clientY>=r.top && e.clientY<=r.bottom && e.clientY>=0;
    mNX = clamp((e.clientX-r.left)/r.width,0,1);        // 0..1
    mNY = clamp((e.clientY-r.top)/r.height,0,1);
    if(grabbed && e.pointerType==='mouse' && !(e.buttons&1)) letGo();   // button released outside the window
    if(grabbed && lastX!==null && collect<0.25) drag += (e.clientX-lastX)/r.width*DRAG_DEG;
    lastX = grabbed ? e.clientX : null;
  }, {passive:true});
  hero.addEventListener('pointerdown', e=>{
    if(e.button!==0 || e.target.closest('a,button')) return;
    if(e.pointerType==='mouse') e.preventDefault();     // no text selection while dragging
    grabbed=true; lastX=e.clientX; hero.classList.add('grabbing');
  });
  const release = e=>{ letGo(); if(e.pointerType!=='mouse') mIn=false; };
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  window.addEventListener('blur', letGo);
  document.addEventListener('mouseleave', ()=>{ mIn=false; });

  /* ── state ── */
  let spin = Math.random()*360;          // ring rotation, degrees
  let speed = 1, par = {x:0,y:0}, accent = 28, hovered = -1, frameNo = 0, last = performance.now();
  const SPIN_DEG_PER_S = 8;              // slow, even drift
  let collect = 0;                       // 0 spread … 1 gathered (scroll)
  let topIdx = -1;                       // card that ends on top of the gathered deck (latched when gathering starts)
  const norm = a => ((a%360)+540)%360-180;

  function frame(now){
    const dt = Math.min((now-last)/1000, 0.05); last = now;
    const heroH = hero.offsetHeight || 750;
    const sc = window.scrollY / (heroH*0.42);
    collect = clamp(sc,0,1);
    const ce = ease(collect);
    if(collect < 0.01) topIdx = -1;
    else if(topIdx < 0){                 // the card facing the camera most becomes the top of the deck
      let bA=999; for(let i=0;i<N;i++){ const a=Math.abs(norm(spin+i*360/N)); if(a<bA){bA=a;topIdx=i;} }
    }

    // fully covered by the next page → nothing to draw
    if(window.scrollY > heroH*1.15){ requestAnimationFrame(frame); return; }

    // hit-test every 3rd frame (cheap): which front-facing card is under the pointer?
    if(frameNo++ % 2 === 0){
      let best=-1, bestA=999;
      if(mIn && !grabbed && collect<0.25){
        for(let i=0;i<N;i++){
          const a = Math.abs(norm(spin + i*360/N));
          if(a>70) continue;
          const r = cardEls[i].getBoundingClientRect();
          if(mX>=r.left && mX<=r.right && mY>=r.top && mY<=r.bottom && a<bestA){ best=i; bestA=a; }
        }
      }
      /* sticky hover: the popped card grows, so keep it while the pointer is still near it (no flicker at the edge) */
      if(best<0 && hovered>=0 && mIn && !grabbed && collect<0.25){
        const r=cardEls[hovered].getBoundingClientRect(), m=18;
        if(mX>=r.left-m && mX<=r.right+m && mY>=r.top-m && mY<=r.bottom+m) best=hovered;
      }
      hovered = best;
    }

    // spin eases down while a card is hovered, and while gathering
    const tgtSpeed = (hovered>=0 ? 0.12 : 1) * (1-ce);
    speed = lerp(speed, tgtSpeed, clamp(dt*4,0,1));
    spin += SPIN_DEG_PER_S * speed * dt;                        // degrees per second
    const turn = drag * clamp(dt*8,0,1);
    spin += turn; drag -= turn;

    // mouse parallax on the whole ring (smoothed)
    const tx = mIn ? (mNX-.5) : 0, ty = mIn ? (mNY-.5) : 0;
    par.x = lerp(par.x, tx, clamp(dt*3,0,1));
    par.y = lerp(par.y, ty, clamp(dt*3,0,1));
    accent = lerp(accent, hueFromX(mIn?mNX:.5), clamp(dt*3,0,1));

    const tilt = lerp(-13, 0, ce) + par.y*-8;
    /* The ring's own transform is baked into every card's transform instead of living on a parent with
       preserve-3d. That way the browser stacks the cards like flat sheets of paper (by the z-index set below)
       and a card that covers another one covers it completely — no more corners poking through. */
    const ringT = `translateY(${(-ce*115).toFixed(1)}px) rotateX(${(tilt).toFixed(2)}deg) rotateY(${(par.x*14).toFixed(2)}deg) scale(${(1-ce*0.22).toFixed(3)})`;
    const cT=Math.cos(tilt*Math.PI/180), sT=Math.sin(tilt*Math.PI/180), cP=Math.cos(par.x*14*Math.PI/180), sP=Math.sin(par.x*14*Math.PI/180);
    layer.style.opacity = (1 - clamp((collect-0.8)/0.2,0,1)).toFixed(3);

    for(let i=0;i<N;i++){
      const el=cardEls[i], c=cfg[i];
      const a = norm(spin + i*360/N);                     // -180..180, 0 = facing the camera
      // gathered deck: one card on top, the rest lined up right behind it (rank k = how far behind)
      const k = topIdx<0 ? 0 : (i-topIdx+N)%N;
      const cei = ease(clamp(collect*1.2 - k*0.025, 0, 1));          // tiny stagger so they tuck in one after another
      const aEff = lerp(a, 0, cei);
      const Reff = lerp(R*c.rad, -k*16, cei);
      const y = lerp(c.yOff*CH*0.16, -k*7, cei);
      const x = 0;
      el.style.transform = ringT + ' ' +
        `rotateY(${aEff.toFixed(2)}deg) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${Reff.toFixed(1)}px) rotateZ(${(c.roll*(1-cei)).toFixed(2)}deg) rotateX(${(c.pitch*(1-cei)).toFixed(2)}deg)`;

      // far side slightly dimmer (depth cue); near side fully lit
      const depth = Math.cos(a*Math.PI/180);               // 1 near … -1 far
      const sh = Math.min(0.55, 0.34*(1-(depth+1)/2)*(1-cei) + cei*k*0.045).toFixed(3);   // deck: each card behind is a little darker
      el._fShade.style.opacity = sh; el._bShade.style.opacity = sh;

      // hover — pop forward, turn to face the camera, tilt toward the pointer, neon edge
      c.hv = lerp(c.hv, i===hovered?1:0, clamp(dt*9,0,1));
      if(i===hovered){
        const r = el.getBoundingClientRect();
        c.rx = lerp(c.rx, clamp((mX-(r.left+r.right)/2)/(r.width||1),-.5,.5), clamp(dt*10,0,1));
        c.ry = lerp(c.ry, clamp((mY-(r.top+r.bottom)/2)/(r.height||1),-.5,.5), clamp(dt*10,0,1));
      }
      if(c.hv>0.003){
        const hv=c.hv;
        el._inner.style.transform =
          `translateZ(${(hv*120).toFixed(1)}px) rotateY(${(-aEff*hv*0.85 + c.rx*hv*26).toFixed(2)}deg) rotateX(${(-c.ry*hv*22).toFixed(2)}deg) scale(${(1+hv*0.07).toFixed(3)})`;
        el._front.style.boxShadow =
          `0 0 0 ${(1+hv).toFixed(1)}px hsla(${accent.toFixed(0)},100%,62%,${(hv*0.95).toFixed(2)}),0 0 ${(60*hv).toFixed(0)}px hsla(${accent.toFixed(0)},100%,55%,${(hv*0.55).toFixed(2)}),0 18px 50px rgba(0,0,0,.6)`;
        el._gloss.style.opacity = hv.toFixed(2);
        el._gloss.style.background =
          `radial-gradient(circle at ${((c.rx+.5)*100).toFixed(0)}% ${((c.ry+.5)*100).toFixed(0)}%,hsla(${accent.toFixed(0)},100%,80%,.24),transparent 62%)`;
        el._wasHover = true;
      } else if(el._wasHover){
        el._inner.style.transform=''; el._front.style.boxShadow=''; el._gloss.style.opacity=0; el._wasHover=false;
      }
      /* depth of the card centre after the ring transform → nearer cards get a higher z-index */
      const aR=aEff*Math.PI/180, px=Reff*Math.sin(aR), pz=Reff*Math.cos(aR);
      const z1=-px*sP+pz*cP, z2=y*sT+z1*cT;
      el.style.zIndex = i===hovered ? 9000 : Math.round(z2+3000);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ── back image (one for all cards) ── */
  function applyBack(url){
    cardEls.forEach(w=>{
      const b = w._back; if(!b) return;
      if(url){ b.style.backgroundImage = `url("${url}")`; b.classList.add('has-img'); }
      else { b.style.backgroundImage = ''; b.classList.remove('has-img'); }
    });
  }
  window._setCardBack = function(url){ applyBack(url); };
  if(cardBackUrl) applyBack(cardBackUrl);
  if(LOOPER_CFG.cardBack){                                  // file from js/config.js — used only if it exists
    const probe = new Image();
    probe.onload = () => { cardBackUrl = LOOPER_CFG.cardBack; applyBack(cardBackUrl); window._cardBackFromConfig = true; const pv=document.getElementById('pmBackPrev'); if(pv) pv.style.backgroundImage=`url("${cardBackUrl}")`; };
    probe.src = LOOPER_CFG.cardBack;
  }

  /* ── Expose update function for partner manager ── */
  window._updateCardPhoto = function(index, photoDataUrl){
    const wrap = cardEls[index];
    if(!wrap) return;
    wrap._img.src = photoDataUrl;
    wrap._img.style.display = 'block';
  };
})();

/* ═══════════════════════════════════════════════════════════
   PARTNER MANAGER MODAL
   Since cards have pointer-events:none in background,
   photo upload is done through this accessible manager panel
═══════════════════════════════════════════════════════════ */
(function(){
  const grid = document.getElementById('pmGrid');
  if(!grid) return;

  function buildManager(){
    grid.innerHTML = '';
    partners.forEach((p, i) => {
      const card = document.createElement('label');
      card.className = 'pm-card';
      card.title = 'Upload photo for ' + p.name;

      const img = document.createElement('img');
      img.src = p.photo || '';
      img.style.background = p.photo ? 'transparent' : '#1a1a1a';
      if(!p.photo){
        img.style.display = 'none';
        const placeholder = document.createElement('div');
        placeholder.style.cssText = 'width:100%;aspect-ratio:1;background:#222;display:flex;align-items:center;justify-content:center;font-family:Syne,sans-serif;font-size:.6rem;font-weight:800;color:#555;text-align:center;padding:8px';
        placeholder.textContent = p.name;
        card.appendChild(placeholder);
      } else {
        card.appendChild(img);
      }

      const name = document.createElement('div');
      name.className = 'pm-card-name';
      name.textContent = p.name;
      card.appendChild(name);

      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.addEventListener('change', e => {
        const file = e.target.files[0];
        if(!file) return;
        fileToDataUrl(file, 700, url => {
          partners[i].photo = url;
          savePartners(partners);
          if(window._updateCardPhoto) window._updateCardPhoto(i, url);
          buildManager(); // refresh UI
        });
      });
      card.appendChild(input);
      grid.appendChild(card);
    });
  }
  buildManager();

  /* back-of-card upload */
  const bIn = document.getElementById('pmBackInput'), bPrev = document.getElementById('pmBackPrev'), bReset = document.getElementById('pmBackReset');
  function showBackPrev(){
    if(!bPrev) return;
    bPrev.style.backgroundImage = cardBackUrl ? `url("${cardBackUrl}")` : '';
    bPrev.innerHTML = cardBackUrl ? '' : '<svg width="40" height="25" viewBox="0 0 44 28" fill="none"><path d="M22 14C22 14 17 4 10 4C4.477 4 1 8.477 1 14C1 19.523 4.477 24 10 24C17 24 22 14 22 14ZM22 14C22 14 27 24 34 24C39.523 24 43 19.523 43 14C43 8.477 39.523 4 34 4C27 4 22 14 22 14Z" stroke="#0066FF" stroke-width="2.5" stroke-linecap="round"/></svg>';
  }
  showBackPrev();
  if(bIn) bIn.addEventListener('change', e => {
    const f = e.target.files[0]; if(!f) return;
    fileToDataUrl(f, 900, url => {
      cardBackUrl = url;
      try{ localStorage.setItem('looper_card_back', url); }catch(err){}
      if(window._setCardBack) window._setCardBack(url);
      showBackPrev();
    });
  });
  if(bReset) bReset.addEventListener('click', () => {
    cardBackUrl = '';
    try{ localStorage.removeItem('looper_card_back'); }catch(err){}
    if(window._setCardBack) window._setCardBack('');
    showBackPrev();
  });

  // Expose open function
  window.openPartnerManager = function(){
    document.getElementById('partnerManager').classList.add('open');
  };
})();

/* ═══════════════════════════════════════════════════════════
   SCROLL-LINKED STATEMENT LINES
═══════════════════════════════════════════════════════════ */
(function(){
  const lines=document.querySelectorAll('.sl');
  const section=document.getElementById('about');
  function checkLines(){
    if(!section) return;
    const rect=section.getBoundingClientRect();
    const progress=1-(rect.top/window.innerHeight);
    lines.forEach((line,i)=>{line.classList.toggle('lit',progress>0.3+i*0.18)});
    if(progress>0.3+lines.length*0.18) section.classList.add('lines-done');
  }
  window.addEventListener('scroll',checkLines,{passive:true});
  checkLines();
})();

/* Stats band reveal */
(function(){
  const band = document.getElementById('statsBand');
  if(!band) return;
  const io = new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting){band.classList.add('in');io.unobserve(band)}});
  },{threshold:0.15});
  io.observe(band);
})();

/* Panel slide-over */
(function(){
  const ioP=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');ioP.unobserve(e.target)}});
  },{threshold:0.07});
  document.querySelectorAll('.panel,.panel-dark').forEach(p=>ioP.observe(p));
})();

/* Scroll reveal (fallback; js/motion.js uses ScrollTrigger.batch when GSAP is loaded) */
(function(){
  if(window.LOOPER_GSAP) return;
  const ioRv=new IntersectionObserver(entries=>{
    entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');ioRv.unobserve(e.target)}});
  },{threshold:0.08});
  document.querySelectorAll('.rv').forEach(el=>ioRv.observe(el));
})();

/* Stats counter */
(function(){
  const ioSt=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(!e.isIntersecting) return;
      const el=e.target,target=+el.dataset.count,suffix=el.dataset.suffix||'',prefix=el.dataset.prefix||'',places=(el.dataset.count.split('.')[1]||'').length;
      const dur=1800,start=performance.now();
      function step(now){
        const p=Math.min((now-start)/dur,1),eased=1-Math.pow(1-p,3);
        el.textContent=prefix+(target*eased).toFixed(places)+suffix;
        if(p<1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      ioSt.unobserve(el);
    });
  },{threshold:.5});
  document.querySelectorAll('[data-count]').forEach(c=>ioSt.observe(c));
})();

/* Services — custom cursor + row hover */
(function(){
  const section = document.getElementById('services');
  const cursor  = document.getElementById('svcCursor');
  const cursorIcon = document.getElementById('svcCursorIcon');
  const cursorDefault = document.getElementById('svcCursorDefault');
  if(!section||!cursor) return;

  let mx=0, my=0, cx=0, cy=0, raf=0;

  // Smooth cursor follow
  function lerp(a,b,t){return a+(b-a)*t}
  function tick(){
    cx=lerp(cx,mx,0.14);
    cy=lerp(cy,my,0.14);
    cursor.style.left=cx+'px';
    cursor.style.top=cy+'px';
    raf=requestAnimationFrame(tick);
  }

  const cursorShown=()=>getComputedStyle(cursor).display!=='none';   // hidden site-wide (native cursor): no loop
  section.addEventListener('mouseenter',()=>{
    cursor.classList.add('visible');
    if(!raf && cursorShown()) tick();
  });
  section.addEventListener('mouseleave',()=>{
    cursor.classList.remove('visible');
    cancelAnimationFrame(raf); raf=0;
  });
  section.addEventListener('mousemove',e=>{
    mx=e.clientX; my=e.clientY;
  });

  // Hover image (from LOOPER_CONFIG.services[i]); follows the cursor behind the text
  const rows = section.querySelectorAll('.svc-row');
  const hoverImg = document.createElement('img');
  hoverImg.className = 'svc-hover-img'; hoverImg.alt = '';
  section.appendChild(hoverImg);
  let ix=0, iy=0, iraf=0, imgOk = {}, iw=0, ih=0;
  /* size is read once per image (on load), never inside the frame loop */
  hoverImg.addEventListener('load',()=>{ iw=hoverImg.offsetWidth; ih=hoverImg.offsetHeight; });
  const clampImg=(x,y)=>{ const pad=12; return [Math.max(pad,Math.min(window.innerWidth-iw-pad, x-iw/2)), Math.max(pad,Math.min(window.innerHeight-ih-pad, y-ih/2))]; };
  const qx = window.gsap ? gsap.quickTo(hoverImg,'x',{duration:.55,ease:'power3.out'}) : null;
  const qy = window.gsap ? gsap.quickTo(hoverImg,'y',{duration:.55,ease:'power3.out'}) : null;
  if(qx) section.addEventListener('mousemove',()=>{ if(!hoverImg.classList.contains('on')) return; const [px,py]=clampImg(mx,my); qx(px); qy(py); });
  function itick(){
    if(qx) return;
    ix += (mx-ix)*0.12; iy += (my-iy)*0.12;
    if(!iw){ iw=hoverImg.offsetWidth; ih=hoverImg.offsetHeight; }
    const pad=12;
    const px=Math.max(pad,Math.min(window.innerWidth-iw-pad, ix-iw/2));
    const py=Math.max(pad,Math.min(window.innerHeight-ih-pad, iy-ih/2));
    hoverImg.style.transform = 'translate3d('+px+'px,'+py+'px,0)';
    iraf = requestAnimationFrame(itick);
  }
  rows.forEach((row,i)=>{
    const src = (LOOPER_CFG.services||[])[i];
    if(!src) return;
    const probe = new Image();
    probe.onload = ()=>{ imgOk[i] = src; row.dataset.hasImg = '1';
      const t=document.createElement('img'); t.className='svc-thumb'; t.alt=''; t.loading='lazy'; t.src=src; row.appendChild(t); };
    probe.onerror = ()=>{ /* file missing: fall back to the icon cursor */ };
    probe.src = src;
  });
  rows.forEach((row,i)=>{
    row.addEventListener('mouseenter',(ev)=>{
      if(imgOk[i]){
        hoverImg.src = imgOk[i];
        if(ev && ev.clientX!=null){ mx = ev.clientX; my = ev.clientY; }
        ix = mx; iy = my;
        if(qx){ const [px,py]=clampImg(mx,my); gsap.set(hoverImg,{x:px,y:py}); qx(px,px); qy(py,py); }
        hoverImg.classList.add('on');
        cursor.classList.add('hide');
        if(!iraf) itick();
      }
    });
    row.addEventListener('mouseleave',()=>{
      hoverImg.classList.remove('on');
      cursor.classList.remove('hide');
      cancelAnimationFrame(iraf); iraf=0;
    });
  });

  // Per-row icon swap
  rows.forEach(row=>{
    row.addEventListener('mouseenter',()=>{
      const pathD = row.dataset.icon;
      if(pathD){
        // Build SVG icon dynamically
        cursorIcon.innerHTML='<path d="'+pathD+'" stroke="#0066FF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
        cursorIcon.style.display='block';
        cursorDefault.style.display='none';
      }
    });
    row.addEventListener('mouseleave',()=>{
      cursorIcon.style.display='none';
      cursorDefault.style.display='block';
    });
  });

  // Scroll reveal for rows
  const ioS=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        const idx=Array.from(rows).indexOf(e.target);
        setTimeout(()=>e.target.classList.add('on'),idx*55);
        ioS.unobserve(e.target);
      }
    });
  },{threshold:0.05});
  rows.forEach(el=>ioS.observe(el));
})();

/* ═══════════════════════════════════════════════════════════
   PARTNERS — "Trusted by Georgia's leading ___"
   The last word of the headline cycles through industries. In the logo wall the matching
   partners are marked (a blue line drawn over the cell, a small lift); every logo stays on show.
   Each tab's bar fills while its industry is on; click a tab or hover a logo to pick one.
   Hovering a logo or the tabs pauses the cycle; reduced motion: no auto-advance.
   Same visual language as Selected Projects / Visual Stories: every logo is on show until you point
   at one, then the rest sleep as a pixel mosaic with scanlines. A waking logo tears (glitch) into
   focus while its caption scrambles in (all of it kept calm and slow), hovered logos split
   into RGB under a light that follows the cursor, a blue cursor glow with a smoky trail drifts
   behind the wall, and a tick ruler with a gliding marker counts the industries.
   Logos come from LOOPER_CONFIG.partners (images/partners/01 … 24) or the "Partner logos"
   uploader (open the page with #edit).
═══════════════════════════════════════════════════════════ */
(function(){
  const section = document.getElementById('partners');
  const grid = document.getElementById('ptStage');
  const wordBox = document.getElementById('ptWord');
  const tabsBox = document.getElementById('ptTabs');
  const heading = document.getElementById('ptHeading');
  if(!section || !grid || !wordBox || !tabsBox) return;

  /* the 24 logos, in the order of images/partners/01 … 24 (caption under each) */
  const DATA = [
    '#1 Bank in Georgia',                          // 0  Bank of Georgia
    'Residential Real Estate Developer',           // 1  Pillar Park
    'Juice and Nectar Brand',                      // 2  Sandora
    'Global Construction Toy Brand',               // 3  Lego
    'eSIM Mobile Internet App',                    // 4  Roamingo
    'Residential Complex by Lisi Lake',            // 5  Lisi Trio
    'Most Trusted Insurance Company in Georgia',   // 6  Imedi L
    '#1 Transportation Company in Georgia',        // 7  Georgian Bus
    '#4 Oil Importer in Georgia',                  // 8  Connect
    'Door and Furniture Showrooms',                // 9  Gabuild
    'Toy Store Chain',                             // 10 Super
    'Investment Bank',                             // 11 Galt & Taggart
    'Online Train and Bus Tickets',                // 12 TRE
    'Premium Residential Complex',                 // 13 Krtsanisi Grande
    'Residential Development',                     // 14 Maudi Residence
    '#1 Sales and Marketing Consulting',           // 15 Prospect
    'Residential Real Estate Developer',           // 16 New Group
    'Supermarket Chain',                           // 17 Nikora
    'Audit and Advisory Firm',                     // 18 Kreston Georgia
    'Solar Energy Equipment Distributor',          // 19 Photomate
    'Gulsavse',                                    // 20 Gulsavse (line of business not found)
    'Bakery',                                      // 21 Merdini
    'Beer Restaurant Chain',                       // 22 Ori Tona
    'Sulfur Bath and Spa',                         // 23 Chreli Abano
  ];
  /* word at the end of the headline · tab label · logos it lights up (positions in DATA, from 0) */
  const INDUSTRIES = [
    {word:'banks',          tab:'Banking',      logos:[0, 11]},
    {word:'developers',     tab:'Real estate',  logos:[1, 5, 13, 14, 16]},
    {word:'retailers',      tab:'Retail',       logos:[17, 10, 3, 9]},
    {word:'food brands',    tab:'Food & drink', logos:[2, 21, 22]},
    {word:'insurers',       tab:'Insurance',    logos:[6]},
    {word:'carriers',       tab:'Transport',    logos:[7, 12]},
    {word:'energy players', tab:'Energy',       logos:[8, 19]},
    {word:'consultancies',  tab:'Consulting',   logos:[15, 18]},
    {word:'tech products',  tab:'Tech',         logos:[4]},
    {word:'spas',           tab:'Wellness',     logos:[23]},
  ];
  const DWELL = 4200;                         // ms each industry stays on
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(2,'0');

  /* screen readers hear the whole sentence once instead of a word that keeps changing */
  if(heading){
    const w = INDUSTRIES.map(x=>x.word);
    heading.setAttribute('aria-label', "Trusted by Georgia's leading " + w.slice(0,-1).join(', ') + ' and ' + w[w.length-1]);
  }

  /* saved uploads (per browser) */
  let saved = {};
  try{ saved = JSON.parse(localStorage.getItem('looper_logos')||'{}') || {}; }catch(e){}

  /* ── logo wall ── */
  const industryOf = [];
  INDUSTRIES.forEach((ind,k)=>ind.logos.forEach(i=>{ industryOf[i]=k; }));
  const cells = DATA.map((cap,i)=>{
    const li = document.createElement('li');
    li.className = 'pt-cell';
    li.style.setProperty('--i', i);
    li.innerHTML = '<span class="pt-idx" aria-hidden="true"></span><div class="pt-logo"></div><p class="pt-cap"></p>';
    li.querySelector('.pt-idx').textContent = pad(i+1);
    li.querySelector('.pt-cap').textContent = cap;
    li._logo = li.querySelector('.pt-logo'); li._i = i;
    grid.appendChild(li);
    setLogo(li, null);
    return li;
  });

  function setLogo(cell, url){
    cell._logo.innerHTML = '';
    if(url){
      const wrap = document.createElement('span'); wrap.className = 'pt-lw';
      const im = new Image(); im.alt = ''; im.decoding = 'async';   // the caption below already describes it
      im.onerror = () => setLogo(cell, null);
      im.onload = () => {
        // low-res copy drawn without smoothing = the mosaic a sleeping logo shows (as on the side cards in Work)
        const px = document.createElement('canvas'); px.className = 'pt-px'; px.setAttribute('aria-hidden','true');
        const tw = 14, th = Math.max(4, Math.round(tw * im.naturalHeight / Math.max(1, im.naturalWidth)));
        px.width = tw; px.height = th;
        const c = px.getContext('2d'); c.imageSmoothingEnabled = true; c.drawImage(im, 0, 0, tw, th);
        wrap.appendChild(px);
      };
      im.src = url; wrap.appendChild(im); cell._logo.appendChild(wrap);
    } else {
      const ph = document.createElement('span'); ph.className = 'pt-ph'; ph.textContent = 'Logo ' + pad(cell._i+1);
      cell._logo.appendChild(ph);
    }
  }
  window._setPartnerLogo = (i,url)=>{ if(cells[i]) setLogo(cells[i],url); };

  /* logo source: browser upload first, then files from js/config.js (path with or without extension) */
  cells.forEach((c,i)=>{ if(saved[i]) setLogo(c,saved[i]); });
  const EXTS = ['png','svg','jpg','jpeg','webp'];
  function probe(base, done){
    const list = /\.[a-z0-9]{2,4}$/i.test(base) ? [base] : EXTS.map(e=>base+'.'+e);
    (function next(k){
      if(k>=list.length) return done(null);
      const im = new Image(); im.onload=()=>done(list[k]); im.onerror=()=>next(k+1); im.src=list[k];
    })(0);
  }
  const cfgLogos = (window.LOOPER_CONFIG && window.LOOPER_CONFIG.partners) || [];
  cfgLogos.slice(0,DATA.length).forEach((base,i)=>{ if(base && !saved[i]) probe(base, url=>{ if(url){ cells[i]._cfg = url; setLogo(cells[i],url); } }); });

  /* ── tabs ── */
  const tabs = INDUSTRIES.map((ind,k)=>{
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pt-tab'; b.setAttribute('aria-pressed','false');
    b.innerHTML = '<span></span><i class="pt-tab-bar" aria-hidden="true"></i>';
    b.querySelector('span').textContent = ind.tab;
    b.addEventListener('click', ()=>select(k));
    tabsBox.appendChild(b);
    return b;
  });

  /* ── the rolling word: old letters leave upwards, new ones rise in, one after another ── */
  let curW = null;
  wordBox.textContent = '';                  // the plain word in the HTML is for no-JS; it rolls in on reveal
  function wordEl(text){
    const w = document.createElement('span'); w.className = 'pt-w';
    [...text].forEach((ch,i)=>{ const c=document.createElement('i'); c.textContent = ch===' ' ? '\u00a0' : ch; c.style.setProperty('--i',i); w.appendChild(c); });
    return w;
  }
  function showWord(text){
    const w = wordEl(text);
    wordBox.appendChild(w);
    if(curW){ const old = curW; old.classList.remove('in'); old.classList.add('out'); setTimeout(()=>old.remove(), 900); }
    curW = w;
    if(reduce){ w.classList.add('in'); return; }
    requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('in')));
  }

  /* ── text scramble, same as the project titles in Work ── */
  const SCR = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>#';
  function scramble(el, text, dur){
    if(!el) return;
    cancelAnimationFrame(el._sr);
    if(reduce){ el.textContent = text; return; }
    const t0 = performance.now();
    (function step(now){
      const p = Math.min(1, (now-t0)/dur);
      let out = '';
      for(let k=0;k<text.length;k++) out += (text[k]===' ' || k < text.length*p) ? text[k] : SCR[Math.random()*SCR.length|0];
      el.textContent = out;
      if(p < 1) el._sr = requestAnimationFrame(step);
    })(t0);
  }
  /* a logo waking up: short glitch tear, then sharp */
  function wake(c, delay){
    const cap = c.querySelector('.pt-cap'), idx = c.querySelector('.pt-idx');
    setTimeout(()=>{
      scramble(cap, DATA[c._i], 1000);
      scramble(idx, pad(c._i+1), 600);
      if(reduce) return;
      c.classList.remove('tear'); void c.offsetWidth; c.classList.add('tear');
    }, delay);
  }

  /* ── tick ruler (Work's counter): 4 ticks per industry, the marker glides to the current one ── */
  const TICK_PITCH = 7, TICKS_PER = 4;
  const ptTicks = document.getElementById('ptTicks'), ptMarker = document.getElementById('ptMarker');
  const ptCur = document.getElementById('ptCur'), ptTotal = document.getElementById('ptTotal');
  if(ptTotal) ptTotal.textContent = pad(INDUSTRIES.length);
  if(ptTicks && ptMarker){
    for(let k=0;k<=(INDUSTRIES.length-1)*TICKS_PER;k++){
      const t = document.createElement('div');
      t.className = 'wt-tick' + (k%TICKS_PER===0 ? ' major' : '');
      t.addEventListener('click', ()=>select(Math.round(k/TICKS_PER)));
      ptTicks.insertBefore(t, ptMarker);
    }
  }

  /* ── pick an industry ── */
  let cur = -1, elapsed = 0;
  function select(k){
    elapsed = 0;
    if(k === cur) return;
    cur = k;
    showWord(INDUSTRIES[k].word);
    tabs.forEach((t,j)=>{ t.setAttribute('aria-pressed', String(j===k)); t.style.setProperty('--p', 0); });
    const on = new Set(INDUSTRIES[k].logos);
    let n = 0;
    cells.forEach(c=>{
      const was = c.classList.contains('on'), now = on.has(c._i);
      c.classList.toggle('on', now);
      if(now && !was) wake(c, 200 + n++ * 260);
    });
    if(ptCur) scramble(ptCur, pad(k+1), 500);
    if(ptMarker) ptMarker.style.transform = `translateX(${k*TICKS_PER*TICK_PITCH - 6}px)`;
    // phones: the tab row scrolls sideways, keep the active tab in view (without moving the page)
    if(tabsBox.scrollWidth > tabsBox.clientWidth){
      const t = tabs[k];
      tabsBox.scrollTo({ left: t.offsetLeft - (tabsBox.clientWidth - t.offsetWidth)/2, behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  /* ── timer: runs only while the section is on screen and not covered by the next page ── */
  let raf = 0, last = 0, visible = false, paused = false, started = false;
  function tick(now){
    raf = 0;
    if(!visible) return;
    const dt = last ? Math.min(100, now-last) : 0; last = now;
    const live = !window.stackLive || window.stackLive(section);
    if(!paused && live && !reduce){
      elapsed += dt;
      if(elapsed >= DWELL) select((cur+1) % INDUSTRIES.length);
    }
    if(tabs[cur]) tabs[cur].style.setProperty('--p', reduce ? 1 : Math.min(1, elapsed/DWELL).toFixed(4));
    raf = requestAnimationFrame(tick);
  }
  new IntersectionObserver(es=>{
    visible = es[0].isIntersecting;
    if(visible){
      if(!started){ started = true; grid.classList.add('in'); select(0); }
      last = 0; if(!raf) raf = requestAnimationFrame(tick);
    }
  },{threshold:.2}).observe(section);

  /* hovering a logo shows its industry and holds it; the tabs hold the cycle while pointed at or focused */
  const hold = v => { paused = v; section.classList.toggle('pt-paused', v); if(!v) elapsed = 0; };
  // only real pointer movement counts: Chrome also fires hover events while the page scrolls under a resting mouse
  cells.forEach(c=>{
    c.addEventListener('pointermove', e=>{
      if(e.pointerType !== 'mouse') return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if(!e.movementX && !e.movementY) return;
      if(!paused) hold(true);
      if(!c.classList.contains('hov')){
        cells.forEach(o=>o.classList.toggle('hov', o === c));
        grid.classList.add('hovering');
        // its industry takes the headline; if it already has it, the logo still tears awake
        if(industryOf[c._i] !== undefined && industryOf[c._i] !== cur) select(industryOf[c._i]);
        else if(!reduce){ c.classList.remove('tear'); void c.offsetWidth; c.classList.add('tear'); }
      }
    });
    c.addEventListener('pointerleave', ()=>{ c.classList.remove('hov'); if(paused) hold(false); });
  });
  /* ── cursor glow + smoky trail behind the wall (Work's cursor light, in brand blue) ── */
  const light = document.createElement('canvas');
  light.className = 'pt-light'; light.setAttribute('aria-hidden','true');
  section.insertBefore(light, section.firstChild);
  const lc = light.getContext('2d');
  const trail = []; let lx = -9999, ly = -9999, lastTX = 0, lastTY = 0, inside = false, lraf = 0, lt = 0, LW = 0, LH = 0;
  function lsize(){ const d = Math.min(2, window.devicePixelRatio||1); LW = section.offsetWidth; LH = section.offsetHeight; light.width = LW*d; light.height = LH*d; lc.setTransform(d,0,0,d,0,0); }
  function blob(x, y, rad, a){
    const g = lc.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(31,115,255,${a})`); g.addColorStop(1, 'rgba(31,115,255,0)');
    lc.fillStyle = g; lc.fillRect(x-rad, y-rad, rad*2, rad*2);
  }
  function ldraw(now){
    lraf = 0;
    const dt = lt ? Math.min(0.05, (now-lt)/1000) : 0.016; lt = now;
    lc.clearRect(0, 0, LW, LH);
    for(let k=trail.length-1;k>=0;k--){
      const p = trail[k];
      p.life -= dt*0.5;
      if(p.life <= 0){ trail.splice(k,1); continue; }
      p.x += p.vx*dt*14; p.y += p.vy*dt*14;
      blob(p.x, p.y, 60 + (1-p.life)*110, 0.07*p.life);
    }
    if(inside) blob(lx, ly, 150, 0.09);
    if(inside || trail.length) lraf = requestAnimationFrame(ldraw); else lt = 0;
  }
  if(!reduce && window.matchMedia('(hover:hover) and (pointer:fine)').matches){
    lsize();
    window.addEventListener('resize', lsize, {passive:true});
    if(window.ResizeObserver) new ResizeObserver(lsize).observe(section);
    section.addEventListener('pointermove', e=>{
      if(e.pointerType !== 'mouse') return;
      const r = section.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if(Math.hypot(x-lastTX, y-lastTY) > 7){
        trail.push({x, y, vx:(x-lastTX)*0.15, vy:(y-lastTY)*0.15, life:1});
        if(trail.length > 30) trail.shift();
        lastTX = x; lastTY = y;
      }
      lx = x; ly = y; inside = true;
      if(!lraf) lraf = requestAnimationFrame(ldraw);
    });
    section.addEventListener('pointerleave', ()=>{ inside = false; });
  }

  grid.addEventListener('pointerleave', ()=>grid.classList.remove('hovering'));
  tabsBox.addEventListener('mouseenter', ()=>hold(true));
  tabsBox.addEventListener('mouseleave', ()=>hold(false));
  tabsBox.addEventListener('focusin', ()=>hold(true));
  tabsBox.addEventListener('focusout', ()=>hold(false));

  /* ── uploader (#edit) ── */
  const openBtn=document.getElementById('ptOpen'), modal=document.getElementById('logoManager'), lmGrid=document.getElementById('lmGrid');
  if(openBtn) openBtn.hidden = !EDIT_MODE;
  function fileToLogo(file, cb){
    if(/svg/.test(file.type)){ const fr=new FileReader(); fr.onload=e=>cb(e.target.result); fr.readAsDataURL(file); return; }
    const fr=new FileReader();
    fr.onload=ev=>{
      const im=new Image();
      im.onload=()=>{
        const k=Math.min(1,520/Math.max(im.width,im.height));
        const c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k);
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        cb(c.toDataURL(/jpe?g/.test(file.type)?'image/jpeg':'image/png',0.9));   // keeps transparency for PNG
      };
      im.onerror=()=>cb(ev.target.result); im.src=ev.target.result;
    };
    fr.readAsDataURL(file);
  }
  function buildGrid(){
    if(!lmGrid) return;
    lmGrid.innerHTML='';
    DATA.forEach((cap,i)=>{
      const lab=document.createElement('label'); lab.className='pm-card';
      const box=document.createElement('div');
      box.style.cssText='width:100%;aspect-ratio:1;background:var(--tile-bg);display:flex;align-items:center;justify-content:center;padding:12px';
      const url = saved[i] || cells[i]._cfg;
      if(url){ const im=new Image(); im.src=url; im.alt=''; im.style.cssText='max-width:100%;max-height:100%;object-fit:contain'; box.appendChild(im); }
      else { const t=document.createElement('span'); t.style.cssText='font:400 .7rem var(--font-m);color:var(--text-3);text-align:center'; t.textContent=cap; box.appendChild(t); }
      lab.appendChild(box);
      const nm=document.createElement('div'); nm.className='pm-card-name'; nm.textContent='Logo '+pad(i+1); lab.appendChild(nm);
      const inp=document.createElement('input'); inp.type='file'; inp.accept='image/*';
      inp.addEventListener('change',e=>{ const f=e.target.files[0]; if(!f) return;
        fileToLogo(f,url=>{ saved[i]=url; try{localStorage.setItem('looper_logos',JSON.stringify(saved));}catch(err){} setLogo(cells[i],url); buildGrid(); });
      });
      lab.appendChild(inp); lmGrid.appendChild(lab);
    });
  }
  if(openBtn) openBtn.addEventListener('click',()=>{ buildGrid(); modal.classList.add('open'); });
  const cl=document.getElementById('lmClose'); if(cl) cl.addEventListener('click',()=>modal.classList.remove('open'));
})();

/* Editor dialogs (card images / partner logos): focus moves in on open, Esc closes and gives focus back */
(function(){
  const dialogs=['partnerManager','logoManager'].map(id=>document.getElementById(id)).filter(Boolean);
  let opener=null;
  dialogs.forEach(d=>new MutationObserver(()=>{
    if(d.classList.contains('open')){
      opener=document.activeElement;
      const first=d.querySelector('.pm-close'); if(first) first.focus();
    } else if(opener){ opener.focus(); opener=null; }
  }).observe(d,{attributes:true,attributeFilter:['class']}));
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape') return;
    dialogs.forEach(d=>d.classList.remove('open'));
  });
})();

/* Team cards stagger */
(function(){
  const tcs=document.querySelectorAll('.t-card');
  const ioT=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.isIntersecting){
        const idx=Array.from(tcs).indexOf(e.target);
        setTimeout(()=>e.target.classList.add('in'),idx*120);
        ioT.unobserve(e.target);
      }
    });
  },{threshold:.1});
  tcs.forEach(c=>ioT.observe(c));
})();

/* ═══════════════════════════════════════
   WORK — Arc carousel gallery engine
   • Canvas-drawn arc of cards
   • Scroll = navigate (wheel + touch)
   • Mouse X → neon accent color (blue→orange→purple)
   • Non-center cards → pixel-block glitch
   • Center card → sharp + bright neon glow
   • Floor reflection below arc
═══════════════════════════════════════ */
(function(){
'use strict';

/* ── Project data ──
   One line = one company (one card). Its videos live in  videos/work/<slug>/ :
     card.mp4            short muted loop that plays on the card while it is hovered
     01.mp4, 02.mp4 …    the full videos shown in the player when the card is clicked (01 = the one on the card)
     01.jpg, 02.jpg …    cover of each video (01 = the card; also thumbnails + shown while loading)
   `videos` = how many full videos the folder has. Web versions are made from the originals in "our work/". */
const WORK_DIR='videos/work/';
const PROJECTS=[
  {name:'AMI',                slug:'ami',                videos:3, hue:220},
  {name:'Avlabari Residence', slug:'avlabari-residence', videos:1, hue:205},
  {name:'Domenebi',           slug:'domenebi',           videos:1, hue:250},
  {name:'Krtsanisi Grande',   slug:'krtsanisi-grande',   videos:2, hue:230},
  {name:'Lego',               slug:'lego',               videos:2, hue:200},
  {name:'Photomate',          slug:'photomate',          videos:1, hue:260},
  {name:'Pillar Dighomi',     slug:'pillar-dighomi',     videos:1, hue:215},
  {name:'Pillar Park',        slug:'pillar-park',        videos:2, hue:240},
  {name:'Pillar Samgori',     slug:'pillar-samgori',     videos:2, hue:225},
  {name:'Quickshipper',       slug:'quickshipper',       videos:2, hue:200},
  {name:'Sandora',            slug:'sandora',            videos:4, hue:255},
  {name:'SCC',                slug:'scc',                videos:1, hue:235}
].map(p=>({...p,sat:55}));
const N=PROJECTS.length;
const vidSrc=(p,k)=>`${WORK_DIR}${p.slug}/${String(k+1).padStart(2,'0')}.mp4`;
const posterSrc=(p,k)=>`${WORK_DIR}${p.slug}/${String(k+1).padStart(2,'0')}.jpg`;
const REDUCED=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* card media: a muted looping clip per company, painted into the card every frame it plays */
const cardVid=PROJECTS.map(p=>{
  const v=document.createElement('video');
  v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.preload='metadata';
  v.setAttribute('muted','');v.setAttribute('playsinline','');
  v.src=`${WORK_DIR}${p.slug}/card.mp4`;
  return v;
});
const cardPoster=PROJECTS.map(p=>{const im=new Image();im.decoding='async';im.src=posterSrc(p,0);return im;});
const cardPaintedAt=new Array(N).fill(-1);   // video time last painted into the card buffer (-1 = never)
let lbOpen=false;                             // player open → card clips pause

/* ── State ── */
let idx=0;           // current project index (float for lerp)
let idxTarget=0;     // target integer index
let mouseNX=0.5;     // normalized mouse X 0–1 across section
let mouseNY=0.5;
let accentH=240;     // current hue for neon accent (lerped)
let accentHTarget=240;
let scrollAcc=0;     // accumulated scroll delta
let lastIdx=-1;
let inSection=false;
/* hover / fx state */
let mousePX=-9999,mousePY=-9999,mouseVel=0,lastTrailX=0,lastTrailY=0;
let hoverI=-1,lastOrder=[];
const hoverAmt=new Array(N).fill(0);
const cardRects=[],cardHit=[];
const trail=[];
let glitchUntil=0,glitchNext=0,glitchBand=[0.3,0.1],glitchDX=8;

/* ── Off-screen card image buffers (sharp source) ── */
function makeCardBuffer(p,w,h){
  const oc=document.createElement('canvas');oc.width=w;oc.height=h;
  const ctx=oc.getContext('2d');
  const hue=BV(p.hue),sat=p.sat;
  if(window.LOOPER_THEME&&window.LOOPER_THEME.light){
    /* light "poster" card: pale top → vivid blue glow at the bottom, orange glass blobs, navy wave lines */
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#F8F8FB');g.addColorStop(.52,'#E8ECF7');g.addColorStop(1,`hsl(${hue},100%,54%)`);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const idxL=PROJECTS.indexOf(p)+1;
    for(let i=0;i<3;i++){
      const bx=w*(0.22+((i*0.31+idxL*0.13)%0.6)),by=h*(0.16+i*0.17);
      const rg=ctx.createRadialGradient(bx,by,0,bx,by,w*0.3);
      rg.addColorStop(0,'rgba(255,122,69,0.34)');rg.addColorStop(1,'rgba(255,122,69,0)');
      ctx.fillStyle=rg;ctx.fillRect(0,0,w,h);
    }
    for(let j=0;j<5;j++){
      ctx.beginPath();
      for(let x=0;x<=w;x+=2){
        const y=h*0.46+Math.sin((x*0.025)+(j*1.1)+(idxL*1.7))*(30+j*18)*Math.sin(x/w*Math.PI);
        x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
      }
      ctx.strokeStyle=`rgba(11,33,96,${0.06+j*0.012})`;ctx.lineWidth=1.5;ctx.stroke();
    }
    ctx.beginPath();
    for(let x=0;x<=w;x+=2){const y=h*0.46+Math.sin((x*0.018)+idxL)*18;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
    ctx.strokeStyle='rgba(242,99,43,0.75)';ctx.lineWidth=2.5;ctx.stroke();
    return oc;
  }
  const g=ctx.createLinearGradient(0,0,w,h);
  g.addColorStop(0,`hsl(${hue},${sat}%,8%)`);
  g.addColorStop(.45,`hsl(${hue+8},${sat+5}%,14%)`);
  g.addColorStop(1,`hsl(${hue+14},${sat}%,7%)`);
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  // radial blobs
  for(let i=0;i<5;i++){
    const rg=ctx.createRadialGradient(w*(0.15+i*0.18),h*(0.2+Math.sin(i*1.9)*0.25),0,w*(0.15+i*0.18),h*(0.2+Math.sin(i*1.9)*0.25),w*0.32);
    rg.addColorStop(0,`hsla(${hue+i*8},80%,55%,${0.09+i*0.015})`);
    rg.addColorStop(1,`hsla(${hue+i*8},80%,55%,0)`);
    ctx.fillStyle=rg;ctx.fillRect(0,0,w,h);
  }
  // wave lines
  const idx2=PROJECTS.indexOf(p)+1;
  for(let j=0;j<5;j++){
    ctx.beginPath();
    for(let x=0;x<=w;x+=2){
      const y=h/2+Math.sin((x*0.025)+(j*1.1)+(idx2*1.7))*(30+j*18)*Math.sin(x/w*Math.PI);
      x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
    }
    ctx.strokeStyle=`hsla(${hue+j*4},100%,65%,${0.045+j*0.012})`;
    ctx.lineWidth=1.5;ctx.stroke();
  }
  // accent trace
  ctx.beginPath();
  for(let x=0;x<=w;x+=2){
    const y=h/2+Math.sin((x*0.018)+idx2)*18;
    x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
  }
  ctx.strokeStyle=`hsla(${hue},90%,65%,0.4)`;ctx.lineWidth=2;ctx.stroke();
  return oc;
}

/* ── Setup ── */
const canvas=document.getElementById('workCanvas');
if(!canvas)return;
const ctx=canvas.getContext('2d');
let W,H,PHONE=false;
let cardBufs=[],cardTintR=[],cardTintB=[];

function resize(){
  W=canvas.width=canvas.offsetWidth||window.innerWidth;
  H=canvas.height=canvas.offsetHeight||600;
  PHONE=W<=768;
  /* phones: ~55% of the screen width so each card is actually readable; desktop keeps the wide arc */
  const cw=PHONE?Math.round(Math.min(W*0.56,H*0.27)):Math.round(W*0.18);
  boxH=Math.round(cw*1.5);                                     // tallest a card gets (portrait)
  boxW=Math.round(PHONE?Math.min(cw*1.9,W*0.84):cw*1.9);       // widest a card gets (landscape)
  cardBufs=[];cardTintR=[];cardTintB=[];
  for(let i=0;i<N;i++)sizeCard(i);
}
/* every card has the shape of its video (the cover's shape until the video's size is known) */
let boxW=0,boxH=0;
function sizeCard(i){
  if(!boxH)return;
  const v=cardVid[i],im=cardPoster[i];
  const r=v.videoWidth?v.videoWidth/v.videoHeight:im.naturalWidth?im.naturalWidth/im.naturalHeight:9/16;
  let h=boxH,w=Math.round(h*r);
  if(w>boxW){w=boxW;h=Math.round(w/r);}
  const old=cardBufs[i];if(old&&old.width===w&&old.height===h)return;
  cardBufs[i]=makeCardBuffer(PROJECTS[i],w,h);                 // gradient placeholder until the poster / clip has loaded
  // red-only / blue-only copies used for the RGB split on hover
  const blank=()=>{const t=document.createElement('canvas');t.width=w;t.height=h;return t;};
  cardTintR[i]=blank();cardTintB[i]=blank();
  cardPaintedAt[i]=-1;
  paintCard(i);tintCard(i);
}
/* draw `src` into the card buffer like CSS object-fit:cover */
function coverDraw(c,src,sw,sh,w,h){
  const s=Math.max(w/sw,h/sh),dw=sw*s,dh=sh*s;
  c.drawImage(src,(w-dw)/2,(h-dh)/2,dw,dh);
}
/* refresh card i from its clip (or poster); returns true if the buffer changed */
function paintCard(i){
  const b=cardBufs[i];if(!b)return false;
  const v=cardVid[i],im=cardPoster[i],c=b.getContext('2d');
  if(!v.paused&&v.readyState>=2&&v.videoWidth){
    if(v.currentTime===cardPaintedAt[i])return false;
    cardPaintedAt[i]=v.currentTime;
    coverDraw(c,v,v.videoWidth,v.videoHeight,b.width,b.height);return true;
  }
  if(v.paused&&cardPaintedAt[i]!==-2&&im.complete&&im.naturalWidth){
    cardPaintedAt[i]=-2;
    const w=b.width,h=b.height,iw=im.naturalWidth,ih=im.naturalHeight;
    coverDraw(c,im,iw,ih,w,h);
    if(Math.abs(iw/ih/(w/h)-1)>0.04){   // cover shaped differently from the video: show all of it over a dimmed fill
      const tiny=document.createElement('canvas');tiny.width=16;tiny.height=Math.max(1,Math.round(16*h/w));
      coverDraw(tiny.getContext('2d'),im,iw,ih,tiny.width,tiny.height);
      c.imageSmoothingEnabled=true;c.drawImage(tiny,0,0,w,h);   // blurred backdrop, without ctx.filter (Safari)
      c.fillStyle='rgba(5,7,14,.72)';c.fillRect(0,0,w,h);
      const s=Math.min(w/iw,h/ih);c.drawImage(im,(w-iw*s)/2,(h-ih*s)/2,iw*s,ih*s);
    }
    return true;
  }
  return false;
}
function tintCard(i){
  [[cardTintR[i],'#ff0000'],[cardTintB[i],'#0000ff']].forEach(([t,col])=>{
    if(!t)return;const c=t.getContext('2d');
    c.globalCompositeOperation='source-over';c.drawImage(cardBufs[i],0,0);
    c.globalCompositeOperation='multiply';c.fillStyle=col;c.fillRect(0,0,t.width,t.height);
    c.globalCompositeOperation='source-over';
  });
}
cardPoster.forEach((im,i)=>im.addEventListener('load',()=>{sizeCard(i);if(paintCard(i))tintCard(i);}));
cardVid.forEach((v,i)=>v.addEventListener('loadedmetadata',()=>sizeCard(i)));
cardVid.forEach((v,i)=>v.addEventListener('loadeddata',()=>{if(paintCard(i))tintCard(i);}));
resize();
window.addEventListener('resize',()=>{resize()});

/* ── Lerp util ── */
function lerp(a,b,t){return a+(b-a)*t;}
function lerpAngle(a,b,t){
  let d=((b-a)%360+540)%360-180;
  return a+d*t;
}
function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}

/* ── Accent colour from mouse X ── */
// left → azure(212), center → blue(240), right → violet(272)
function mouseXToHue(nx){
  if(nx<0.5) return lerp(212,240,nx*2);
  return lerp(240,272,(nx-0.5)*2);
}
function hueToRgb(h,s,l){
  s/=100;l/=100;
  const k=n=>(n+h/30)%12;
  const a=s*Math.min(l,1-l);
  const f=n=>l-a*Math.max(-1,Math.min(k(n)-3,Math.min(9-k(n),1)));
  return[Math.round(f(0)*255),Math.round(f(8)*255),Math.round(f(4)*255)];
}
function accentRGB(h){
  if(window.LOOPER_THEME&&window.LOOPER_THEME.light) return hueToRgb(14+clamp((h-212)/60,0,1)*14,100,56);   // light mode: neon edges/glows are orange
  return hueToRgb(h,90,60);
}
function accentCSS(h,a=1){const[r,g,b]=accentRGB(h);return `rgba(${r},${g},${b},${a})`;}

/* ── Card outline with optional liquid bulge on the left / right edge ── */
function cardPath(ctx,x,y,cw,ch,r,dxL,dxR){
  const step=2;
  const inset=yy=>{const d=Math.min(yy,ch-yy);if(d>=r)return 0;return r-Math.sqrt(Math.max(0,r*r-(r-d)*(r-d)));};
  ctx.beginPath();
  ctx.moveTo(x+inset(0)+dxL(0),y);
  ctx.lineTo(x+cw-inset(0)+dxR(0),y);
  for(let yy=step;yy<ch;yy+=step)ctx.lineTo(x+cw-inset(yy)+dxR(yy),y+yy);
  ctx.lineTo(x+cw-inset(ch)+dxR(ch),y+ch);
  ctx.lineTo(x+inset(ch)+dxL(ch),y+ch);
  for(let yy=ch-step;yy>0;yy-=step)ctx.lineTo(x+inset(yy)+dxL(yy),y+yy);
  ctx.closePath();
}
const ZERO=()=>0;
const MOSAIC=document.createElement('canvas'),MOSAIC_CTX=MOSAIC.getContext('2d');

/* ── Draw one card at position on arc ──
   fx = {hv (0..1 hover), mx,my (mouse in canvas px), vel, glitch:{on,band,dx}, tR,tB (tinted buffers)} */
function drawCard(ctx,buf,cx,cy,scale,alpha,isCenter,accentHue,mouseNX,mouseNY,elapsedMs,fx){
  const cw=buf.width*scale,ch=buf.height*scale;
  const x=cx-cw/2,y=cy-ch/2;
  const r=Math.min(cw,ch)*0.06; // corner radius
  const hv=fx?fx.hv:0;

  /* liquid bulge toward the cursor (strongest when the cursor is near a side edge) */
  let dxL=ZERO,dxR=ZERO,dxC=ZERO;
  if(hv>0.01){
    const ly=clamp(fx.my-y,0,ch);
    const sig=ch*0.2;
    const amp=cw*0.1*(1+Math.min(fx.vel,1.2))*hv;
    const nx=(fx.mx-cx)/(cw/2);                         // -1 (left edge) … 1 (right edge)
    const proxL=clamp((-nx-0.25)/0.75,0,1),proxR=clamp((nx-0.25)/0.75,0,1);
    const g=yy=>Math.exp(-Math.pow((yy-ly)/sig,2));
    dxL=yy=>-amp*proxL*g(yy);
    dxR=yy=> amp*proxR*g(yy);
    dxC=yy=>(dxL(yy)+dxR(yy))*0.5;
  }

  ctx.save();
  ctx.globalAlpha=alpha;
  cardPath(ctx,x,y,cw,ch,r,dxL,dxR);
  ctx.clip();

  if(isCenter){
    // Sharp draw — smooth source
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(buf,x,y,cw,ch);
    // Subtle vignette overlay
    const vg=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(cw,ch)*0.65);
    vg.addColorStop(0,'rgba(0,0,0,0)');
    vg.addColorStop(1,'rgba(0,0,0,0.35)');
    if(!(window.LOOPER_THEME&&window.LOOPER_THEME.light)){ctx.fillStyle=vg;ctx.fillRect(x,y,cw,ch);}
  } else {
    // Pixel-block glitch — mosaic pass
    const dist=Math.abs(scale-1)/0.6; // 0 at center, 1 at far edge
    const blockSize=Math.max(3,Math.round(10*dist)*scale);
    const tempW=Math.max(1,Math.round(cw/blockSize));
    const tempH=Math.max(1,Math.round(ch/blockSize));
    const tmp=MOSAIC;if(tmp.width!==tempW)tmp.width=tempW;if(tmp.height!==tempH)tmp.height=tempH;   // one scratch canvas, reused every frame
    const tCtx=MOSAIC_CTX;
    tCtx.clearRect(0,0,tempW,tempH);tCtx.imageSmoothingEnabled=false;
    tCtx.drawImage(buf,0,0,tempW,tempH);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(tmp,x,y,cw,ch);

    // scanline overlay
    const lineAlpha=clamp(dist*0.45,0,0.4);
    if(!(window.LOOPER_THEME&&window.LOOPER_THEME.light))for(let ly=y;ly<y+ch;ly+=Math.max(2,Math.round(3*scale))){
      ctx.fillStyle=`rgba(0,0,0,${lineAlpha})`;
      ctx.fillRect(x,ly,cw,Math.max(1,Math.round(scale)));
    }
    // dark overlay so non-center recedes
    ctx.fillStyle=(window.LOOPER_THEME&&window.LOOPER_THEME.light)?`rgba(${window.LOOPER_THEME.stageRGB},${clamp(dist*0.4,0,0.4)})`:`rgba(0,0,0,${clamp(dist*0.5,0,0.5)})`;
    ctx.fillRect(x,y,cw,ch);
  }

  /* hover layer: the card turns sharp, its content ripples and splits into RGB */
  if(hv>0.01){
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.globalAlpha=alpha*hv;
    const sh=3,gl=fx.glitch;
    for(let yy=0;yy<ch;yy+=sh){
      let off=dxC(yy);
      if(gl.on&&yy/ch>gl.band[0]&&yy/ch<gl.band[0]+gl.band[1])off+=gl.dx*scale;
      const sy=yy/ch*buf.height,shs=Math.min(buf.height-sy,sh/ch*buf.height+0.5);
      ctx.drawImage(buf,0,sy,buf.width,shs,x+off,y+yy,cw,sh+0.6);
    }
    // RGB split (red one way, blue the other) — stronger with speed
    const ca=(1.5+fx.vel*7)*hv*scale+(gl.on?3:0);
    if(!(window.LOOPER_THEME&&window.LOOPER_THEME.light)){     // additive fringe only works on a dark stage
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=alpha*0.3*hv;
      ctx.drawImage(fx.tR,x-ca,y,cw,ch);
      ctx.drawImage(fx.tB,x+ca,y,cw,ch);
      ctx.globalCompositeOperation='source-over';
    }
    // light sweep under the cursor
    const lg=ctx.createRadialGradient(fx.mx,fx.my,0,fx.mx,fx.my,cw*0.6);
    lg.addColorStop(0,accentCSS(accentHue,0.22*hv));
    lg.addColorStop(1,'rgba(0,0,0,0)');
    ctx.globalAlpha=alpha;
    ctx.fillStyle=lg;ctx.fillRect(x-cw*0.2,y,cw*1.4,ch);
  }

  ctx.restore();

  // ── Neon border glow (shifts hotter and thicker on hover) ──
  const baseGlow=isCenter?0.95:clamp(1-Math.abs(scale-1)*1.8,0.1,0.6);
  const glowAlpha=Math.min(1,baseGlow+hv*0.5);
  const borderW=(isCenter?2.5:1.2)+hv*1.6;
  const hue=hv>0.01?lerpAngle(accentHue,272,hv*0.45):accentHue;
  ctx.save();
  ctx.globalAlpha=alpha*glowAlpha;
  ctx.shadowColor=accentCSS(hue,isCenter?0.9:0.5+hv*0.4);
  ctx.shadowBlur=(isCenter||hv>0.02||scale>0.8)?Math.round((isCenter?32:14)*scale*(1+hv*0.9)):0;   // glow only where it can be seen (it is the costliest canvas call)
  ctx.strokeStyle=accentCSS(hue,isCenter?0.9:0.5+hv*0.4);
  ctx.lineWidth=borderW;
  cardPath(ctx,x,y,cw,ch,r,dxL,dxR);
  ctx.stroke();
  ctx.shadowBlur=0;
  ctx.restore();

  // ── Play button on the centre card (click opens the company's videos) ──
  if(isCenter||hv>0.05){
    const pr=Math.max(18,cw*0.085)*(1+hv*0.12),pa=alpha*(isCenter?0.92:hv);
    ctx.save();
    ctx.globalAlpha=pa;
    ctx.beginPath();ctx.arc(cx,cy,pr,0,Math.PI*2);
    ctx.fillStyle='rgba(6,4,14,0.42)';ctx.fill();
    ctx.lineWidth=1.5;ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx-pr*0.28,cy-pr*0.42);ctx.lineTo(cx+pr*0.46,cy);ctx.lineTo(cx-pr*0.28,cy+pr*0.42);ctx.closePath();
    ctx.fillStyle='#fff';ctx.fill();
    ctx.restore();
  }

  // ── Floor reflection ──
  if((isCenter||scale>0.4)&&!(window.LOOPER_THEME&&window.LOOPER_THEME.light)){     // mirror floor only reads on the dark stage
    const ry=cy+ch/2*scale;
    const rh=Math.round(ch*scale*0.35);
    ctx.save();
    ctx.globalAlpha=alpha*(isCenter?0.18:0.08)*(1+hv*0.6);
    ctx.translate(cx,ry);
    ctx.scale(1,-1);
    ctx.beginPath();
    ctx.moveTo(-cw/2,0);ctx.lineTo(cw/2,0);ctx.lineTo(cw/2,-rh);ctx.lineTo(-cw/2,-rh);ctx.closePath();
    ctx.clip();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(buf,-cw/2,-rh,cw,rh);
    const fg=ctx.createLinearGradient(0,0,0,-rh);
    {const sr=(window.LOOPER_THEME||{}).stageRGB||'0,0,0';fg.addColorStop(0,`rgba(${sr},0)`);fg.addColorStop(1,`rgba(${sr},0.9)`);}
    ctx.fillStyle=fg;ctx.fillRect(-cw/2,0-rh,cw,rh);
    ctx.restore();
  }
}

/* ── Title / tagline (swap with a short text scramble) ── */
const SCR='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/<>';
function scramble(el,text,dur){
  if(!el)return;
  cancelAnimationFrame(el._sr);
  const t0=performance.now();
  (function step(now){
    const p=Math.min(1,(now-t0)/dur);
    let out='';
    for(let k=0;k<text.length;k++)out+=(text[k]===' '||k<text.length*p)?text[k]:SCR[Math.random()*SCR.length|0];
    el.textContent=out;
    if(p<1)el._sr=requestAnimationFrame(step);
  })(t0);
}
let _shownText=-1;
function setInfoText(i){
  if(i===_shownText)return;
  _shownText=i;
  const p=PROJECTS[i];
  scramble(document.getElementById('wipNameText'),p.name.toUpperCase(),420);
}

/* ── Accent + tick counter follow the centre project ── */
let _lastInfoIdx=-1;
function updateInfo(i){
  if(i===_lastInfoIdx)return;
  _lastInfoIdx=i;
  const p=PROJECTS[i];
  const [r,g,b]=(window.LOOPER_THEME&&window.LOOPER_THEME.light)?hueToRgb(14+(p.hue%60)/60*14,100,55):hueToRgb(p.hue,90,60);
  const sec=document.getElementById('work');
  if(sec){
    sec.style.setProperty('--wAccent',`rgb(${r},${g},${b})`);
    sec.style.setProperty('--wAccentBorder',`rgba(${r},${g},${b},0.4)`);
  }
}

/* ── Tick counter build ── */
const TICK_PITCH=7,TICKS_PER=4;
const wtTicks=document.getElementById('wtTicks'),wtMarker=document.getElementById('wtMarker');
(function buildTicks(){
  if(!wtTicks)return;
  const tot=document.getElementById('wtTotal');if(tot)tot.textContent=String(N).padStart(2,'0');
  for(let k=0;k<=(N-1)*TICKS_PER;k++){
    const t=document.createElement('div');
    t.className='wt-tick'+(k%TICKS_PER===0?' major':'');
    t.addEventListener('click',()=>{scrollToIdx(clamp(Math.round(k/TICKS_PER),0,N-1));});
    wtTicks.insertBefore(t,wtMarker);
  }
})();

/* ── Which card clips play: section on screen, player closed, card near the centre ── */
function syncClips(live){
  for(let i=0;i<N;i++){
    const v=cardVid[i];
    const want=live&&!lbOpen&&!document.hidden&&i===hoverI;   // cards show their cover; only the hovered one plays
    if(want&&v.paused&&!v._req){
      v.preload='auto';v._req=true;
      const pr=v.play();
      if(pr&&pr.then)pr.then(()=>{v._req=false;},()=>{v._req=false;});else v._req=false;
    }else if(!want&&!v.paused)v.pause();
  }
}

/* ── Render loop ── */
const wCursorEl=document.getElementById('workCursor');
let t0=0;
function render(ts){
  if(window.stackLive && !window.stackLive(document.getElementById('workWrap'))){ syncClips(false); t0=ts; requestAnimationFrame(render); return; }
  const dt=Math.min((ts-t0)/1000,0.05);t0=ts;

  // lerp index towards target
  idx=lerp(idx,idxTarget,clamp(dt*8,0,1));

  // card clips: only the hovered card plays; the others are painted with their cover
  syncClips(true);
  for(let i=0;i<N;i++){ if(paintCard(i)&&(cardVid[i].paused||hoverAmt[i]>0.01))tintCard(i); }

  // lerp accent hue from mouse X
  accentHTarget=mouseXToHue(mouseNX);
  accentH=lerpAngle(accentH,accentHTarget,clamp(dt*3,0,1));

  mouseVel=lerp(mouseVel,0,clamp(dt*5,0,1));

  // glitch scheduler (short horizontal tears on the hovered card)
  if(ts>glitchNext){
    glitchUntil=ts+110+Math.random()*110;
    glitchNext=ts+800+Math.random()*1500;
    glitchBand=[Math.random()*0.8,0.04+Math.random()*0.12];
    glitchDX=(Math.random()<0.5?-1:1)*(6+Math.random()*10);
  }
  const glitch={on:ts<glitchUntil,band:glitchBand,dx:glitchDX};

  // ── hit-test against last frame's card rects (topmost = drawn last) ──
  let hit=-1;
  if(inSection){
    for(let k=lastOrder.length-1;k>=0;k--){
      const i=lastOrder[k],rc=cardHit[i];
      if(rc&&mousePX>=rc.x&&mousePX<=rc.x+rc.w&&mousePY>=rc.y&&mousePY<=rc.y+rc.h){hit=i;break;}
    }
  }
  hoverI=hit;
  for(let i=0;i<N;i++)hoverAmt[i]=lerp(hoverAmt[i],i===hoverI?1:0,clamp(dt*9,0,1));

  // background
  ctx.clearRect(0,0,W,H);
  const TH=window.LOOPER_THEME||{light:false,stage:'#06040e',stageRGB:'6,4,14'};
  ctx.fillStyle=TH.stage;
  ctx.fillRect(0,0,W,H);

  // subtle bg radial glow driven by mouse
  const bgGlow=ctx.createRadialGradient(mouseNX*W,mouseNY*H,0,mouseNX*W,mouseNY*H,W*0.6);
  bgGlow.addColorStop(0,accentCSS(accentH,0.07));
  bgGlow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=bgGlow;ctx.fillRect(0,0,W,H);

  // ── cursor light: a soft blob plus a fading smoky trail (drawn behind the cards) ──
  ctx.save();
  ctx.globalCompositeOperation=TH.light?'multiply':'lighter';   // additive light on dark, ink-like tint on cream
  const LB=TH.light?1.7:1;
  for(let k=trail.length-1;k>=0;k--){
    const p=trail[k];
    p.life-=dt*0.85;
    if(p.life<=0){trail.splice(k,1);continue;}
    p.x+=p.vx*dt*28;p.y+=p.vy*dt*28;
    const rad=60+(1-p.life)*110;
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,rad);
    g.addColorStop(0,accentCSS(accentH+(1-p.life)*45,Math.min(1,0.17*LB*p.life)));
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(p.x-rad,p.y-rad,rad*2,rad*2);
  }
  if(inSection){
    const g=ctx.createRadialGradient(mousePX,mousePY,0,mousePX,mousePY,130);
    g.addColorStop(0,accentCSS(accentH,0.2*LB));
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(mousePX-130,mousePY-130,260,260);
  }
  ctx.restore();

  // arc layout: cards arranged on a horizontal arc
  const arcR=W*0.75;          // radius of arc
  const arcCY=H*(PHONE?0.41:0.42)+arcR;    // arc center Y (far below viewport)
  const arcCX=W/2+mouseNX*W*0.04-W*0.02; // slight mouse parallax
  const spread=PHONE?0.4:0.085;  // radians between cards (phones: wide enough that the neighbours peek out at the sides)
  const centerAngle=-Math.PI/2; // top of arc = center

  const angles=PROJECTS.map((_,i)=>centerAngle+(i-idx)*spread);
  // hovered card is raised to the front; the rest stay painter-sorted (far → near)
  const key=i=>Math.abs(i-idx)-hoverAmt[i]*3;
  const order=[...Array(N).keys()].sort((a,b)=>key(a)-key(b)).reverse();
  lastOrder=order;

  order.forEach(i=>{
    const ang=angles[i];
    const cx=arcCX+arcR*Math.cos(ang);
    const cy=arcCY+arcR*Math.sin(ang);
    const dist=Math.abs(i-idx);
    const isCenter=dist<0.5;
    const hvI=hoverAmt[i];
    // a hovered side card slides outward and grows so its info is readable on its own face
    const pop=isCenter?0:hvI;
    const side=i>idx?1:-1;
    const scale=Math.max(0.3,1-dist*0.14)*(1+0.1*pop);
    const alpha=Math.max(Math.max(0.15,1-dist*0.22),hvI);
    const cw=cardBufs[i].width*scale,ch=cardBufs[i].height*scale;
    const cx2=cx+side*cardBufs[i].width*Math.max(0.3,1-dist*0.14)*0.42*pop;
    cardRects[i]={x:cx2-cw/2,y:cy-ch/2,w:cw,h:ch};
    // hover region: the visible outer part of the card plus wherever it pops out to
    const w0=cardBufs[i].width*Math.max(0.3,1-dist*0.14),shift=w0*0.42;
    if(isCenter)cardHit[i]={x:cx-w0/2,y:cy-ch/2,w:w0,h:ch};
    else{
      const l0=cx-w0/2,r0=cx+w0/2;
      const lo=side>0?l0+shift*0.9:Math.min(l0,cx2-cw/2);
      const hi=side>0?Math.max(r0,cx2+cw/2):r0-shift*0.9;
      cardHit[i]={x:lo,y:cy-ch/2,w:hi-lo,h:ch};
    }
    if(alpha<0.05)return;
    drawCard(ctx,cardBufs[i],cx2,cy,scale,alpha,isCenter,
      isCenter?accentH:accentH+dist*8,mouseNX,mouseNY,ts,
      {hv:hoverAmt[i],mx:mousePX,my:mousePY,vel:mouseVel,glitch,tR:cardTintR[i],tB:cardTintB[i]});
  });

  // ── tick marker glides with idx ──
  if(wtMarker)wtMarker.style.transform=`translateX(${(idx*TICKS_PER*TICK_PITCH-6).toFixed(1)}px)`;

  // ── overlay + title ──
  const ci=((Math.round(idx)%N)+N)%N;
  if(ci!==lastIdx){lastIdx=ci;updateInfo(ci);}
  setInfoText(hoverI>=0?hoverI:ci);
  if(wCursorEl)wCursorEl.classList.toggle('on-card',hoverI>=0);
  canvas.style.cursor=hoverI>=0?'pointer':'';

  requestAnimationFrame(render);
}
requestAnimationFrame(ts=>{t0=ts;render(ts);});

/* ── Scroll navigation ── */
const SEC=document.getElementById('work');
/* Chapter 03 is PINNED and driven by the page scroll (like Visual Stories):
   the wrapper is tall, #work sticks, and scroll position = which project is centred.
   The next section can't appear until the last project has been reached —
   wherever the cursor is, because it's plain page scrolling. */
const WRAP=document.getElementById('workWrap'),ANCH=document.getElementById('workAnchor');
function stepPx(){return Math.max(360,Math.min(560,window.innerHeight*0.55));}
function layoutWrap(){ if(WRAP&&SEC) WRAP.style.height=(SEC.offsetHeight+(N-1)*stepPx())+'px'; }
function anchorTop(){ return ANCH.getBoundingClientRect().top+window.scrollY; }
function scrollIdx(){
  if(!ANCH) return;
  const p=clamp((window.scrollY-anchorTop())/((N-1)*stepPx()),0,1);
  idxTarget=Math.round(p*(N-1));
}
function scrollToIdx(k){
  k=clamp(k,0,N-1);
  window.scrollTo({top:anchorTop()+k*stepPx(),behavior:'smooth'});
}
function navigate(dir){ scrollToIdx(idxTarget+dir); }
layoutWrap();scrollIdx();
window.addEventListener('scroll',scrollIdx,{passive:true});
window.addEventListener('resize',()=>{layoutWrap();scrollIdx();},{passive:true});
window.addEventListener('load',()=>{layoutWrap();scrollIdx();});
if(window.ResizeObserver&&SEC){new ResizeObserver(()=>{layoutWrap();scrollIdx();}).observe(SEC);}

/* ── Touch swipe ── */
let touchX=0,touchY=0;
SEC&&SEC.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;touchY=e.touches[0].clientY;},{passive:true});
SEC&&SEC.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-touchX;
  const dy=e.changedTouches[0].clientY-touchY;
  if(Math.abs(dx)>Math.abs(dy)&&Math.abs(dx)>40)navigate(dx<0?1:-1);
},{passive:true});

/* ── Mouse tracking ── */
SEC&&SEC.addEventListener('mousemove',e=>{
  const r=SEC.getBoundingClientRect();
  mouseNX=clamp((e.clientX-r.left)/r.width,0,1);
  mouseNY=clamp((e.clientY-r.top)/r.height,0,1);
  const nx=e.clientX-r.left,ny=e.clientY-r.top;
  const d=Math.hypot(nx-mousePX,ny-mousePY);
  if(mousePX>-9000){
    mouseVel=Math.min(1.5,mouseVel+d/70);
    if(Math.hypot(nx-lastTrailX,ny-lastTrailY)>7){
      trail.push({x:nx,y:ny,vx:(nx-lastTrailX)*0.15,vy:(ny-lastTrailY)*0.15,life:1});
      if(trail.length>30)trail.shift();
      lastTrailX=nx;lastTrailY=ny;
    }
  }
  mousePX=nx;mousePY=ny;
  inSection=true;
});
SEC&&SEC.addEventListener('mouseleave',()=>{inSection=false;mousePX=mousePY=-9999;});
/* click (or tap) a card → its videos open in the player. Hit-tested from the click point itself so taps work too */
canvas.addEventListener('click',e=>{
  const r=canvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;
  for(let k=lastOrder.length-1;k>=0;k--){
    const i=lastOrder[k],rc=cardHit[i];
    if(rc&&px>=rc.x&&px<=rc.x+rc.w&&py>=rc.y&&py<=rc.y+rc.h){openPlayer(i);return;}
  }
});

/* ── Keyboard ── */
document.addEventListener('keydown',e=>{
  if(!SEC||lbOpen)return;
  const r=SEC.getBoundingClientRect();
  if(r.top>window.innerHeight||r.bottom<0)return;
  // pages are stacked: only react while this page is the one actually on screen
  const topEl=document.elementFromPoint(window.innerWidth/2,window.innerHeight/2);
  if(!topEl||!SEC.contains(topEl))return;
  // ←/→ step through projects; ↑/↓ are left to scroll the page as usual
  if(e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if(e.key==='ArrowRight'){e.preventDefault();navigate(1);}
  if(e.key==='ArrowLeft'){e.preventDefault();navigate(-1);}
});

/* ── The projects as text: the canvas can't be read or tabbed, so screen readers and keyboards get a list ── */
const workList=document.getElementById('workList');
if(workList){
  PROJECTS.forEach((p,i)=>{
    const li=document.createElement('li'), b=document.createElement('button');
    b.type='button';
    b.textContent=`${p.name}: watch ${p.videos} video${p.videos>1?'s':''}`;
    b.addEventListener('click',()=>{scrollToIdx(i);openPlayer(i);});
    li.appendChild(b); workList.appendChild(li);
  });
}

/* ── Player: clicking a company opens all of its videos. The clicked one plays, the rest line up underneath ── */
const LB=document.getElementById('workPlayer');
const lbVideo=document.getElementById('wpVideo'),lbThumbs=document.getElementById('wpThumbs');
const lbTitle=document.getElementById('wpTitle'),lbCount=document.getElementById('wpCount');
let lbProj=-1,lbCur=0,lbReturn=null;
function selectVideo(k,autoplay){
  const p=PROJECTS[lbProj];if(!p)return;
  lbCur=clamp(k,0,p.videos-1);
  lbVideo.poster=posterSrc(p,lbCur);
  lbVideo.src=vidSrc(p,lbCur);
  if(autoplay){const pr=lbVideo.play();if(pr&&pr.catch)pr.catch(()=>{});}
  [...lbThumbs.children].forEach((t,j)=>{t.classList.toggle('on',j===lbCur);t.setAttribute('aria-current',j===lbCur?'true':'false');});
  lbCount.textContent=p.videos>1?`${String(lbCur+1).padStart(2,'0')} / ${String(p.videos).padStart(2,'0')}`:'';
  const on=lbThumbs.children[lbCur];if(on&&on.scrollIntoView)on.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});
}
function openPlayer(i,k=0){
  if(!LB)return;
  const p=PROJECTS[i];lbProj=i;
  lbReturn=document.activeElement;
  lbTitle.textContent=p.name;
  lbThumbs.innerHTML='';
  lbThumbs.hidden=p.videos<2;
  for(let j=0;j<p.videos;j++){
    const b=document.createElement('button');
    b.type='button';b.className='wp-thumb';b.style.setProperty('--d',(j*70)+'ms');
    b.setAttribute('aria-label',`${p.name}, video ${j+1}`);
    b.innerHTML=`<img src="${posterSrc(p,j)}" alt="" loading="lazy"><span>${String(j+1).padStart(2,'0')}</span>`;
    b.addEventListener('click',()=>selectVideo(j,true));
    lbThumbs.appendChild(b);
  }
  lbOpen=true;syncClips(false);
  LB.hidden=false;LB.setAttribute('aria-hidden','false');
  document.documentElement.style.overflow='hidden';
  requestAnimationFrame(()=>LB.classList.add('open'));
  selectVideo(k,true);
  document.getElementById('wpClose').focus({preventScroll:true});
}
function closePlayer(){
  if(!lbOpen)return;
  lbOpen=false;
  lbVideo.pause();
  LB.classList.remove('open');LB.setAttribute('aria-hidden','true');
  document.documentElement.style.overflow='';
  setTimeout(()=>{if(!lbOpen){LB.hidden=true;lbVideo.removeAttribute('src');lbVideo.load();}},350);
  if(lbReturn&&lbReturn.focus)lbReturn.focus({preventScroll:true});
}
if(LB){
  LB.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closePlayer();});
  /* when one video ends, the next one starts */
  lbVideo.addEventListener('ended',()=>{const p=PROJECTS[lbProj];if(p&&lbCur<p.videos-1)selectVideo(lbCur+1,true);});
  document.addEventListener('keydown',e=>{
    if(!lbOpen)return;
    if(e.key==='Escape'){e.preventDefault();closePlayer();return;}
    if(e.target===lbVideo)return;   // the video's own controls use the arrows for seeking
    if(e.key==='ArrowRight'){e.preventDefault();selectVideo(lbCur+1,true);}
    if(e.key==='ArrowLeft'){e.preventDefault();selectVideo(lbCur-1,true);}
    if(e.key==='Tab'){   // keep focus inside the player
      const f=[...LB.querySelectorAll('button,video')].filter(el=>!el.closest('[hidden]'));
      if(!f.length)return;
      const a=f[0],z=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}
      else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}
    }
  });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)syncClips(false);});

/* ── Custom cursor ── */
const wCursor=document.getElementById('workCursor');
if(SEC&&wCursor){
  let wx=0,wy=0,wCx=0,wCy=0,wRaf=0;
  function wTick(){wCx+=(wx-wCx)*0.12;wCy+=(wy-wCy)*0.12;wCursor.style.left=wCx+'px';wCursor.style.top=wCy+'px';wRaf=requestAnimationFrame(wTick);}
  SEC.addEventListener('mouseenter',()=>{wCursor.classList.add('visible');if(!wRaf&&getComputedStyle(wCursor).display!=='none')wTick();});
  SEC.addEventListener('mouseleave',()=>{wCursor.classList.remove('visible');cancelAnimationFrame(wRaf);wRaf=0;});
  SEC.addEventListener('mousemove',e=>{wx=e.clientX;wy=e.clientY;});
}

updateInfo(0);
setInfoText(0);
document.addEventListener('looper:theme',()=>{ resize(); _lastInfoIdx=-1; updateInfo(Math.max(0,lastIdx)); });
})();

/* Infinity loop background canvas */
function makeInfLoop(canvasId,color){
  const canvas=document.getElementById(canvasId);if(!canvas)return;
  const ctx=canvas.getContext('2d');let W,H,t=0;
  function resize(){W=canvas.width=canvas.offsetWidth;H=canvas.height=canvas.offsetHeight}
  resize();window.addEventListener('resize',resize);
  let lastT=performance.now();
  function frame(now){
    now=now||performance.now(); const dtS=Math.min((now-lastT)/16.667,3); lastT=now;
    if(window.stackLive && !window.stackLive(canvas)){ requestAnimationFrame(frame); return; }
    ctx.clearRect(0,0,W,H);t+=.004*dtS;
    const cx=W/2,cy=H/2,A=Math.min(W,H)*.42,B=Math.min(W,H)*.18;
    for(let ring=0;ring<3;ring++){
      const sc=.65+ring*.18;
      ctx.beginPath();
      const steps=320;
      for(let i=0;i<=steps;i++){const theta=(i/steps)*Math.PI*2;const s=Math.sin(theta),c=Math.cos(theta),d=1+s*s;const x=cx+A*sc*c/d,y=cy+B*sc*s*c/d;i===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}
      ctx.closePath();
      ctx.strokeStyle=color.replace('1)',[.6,.35,.15][ring]+')');
      ctx.lineWidth=[2,1.5,1][ring];ctx.stroke();
    }
    const theta2=t%(Math.PI*2);
    const s2=Math.sin(theta2),c2=Math.cos(theta2),d2=1+s2*s2;
    const dx=cx+A*c2/d2,dy=cy+B*s2*c2/d2;
    ctx.beginPath();ctx.arc(dx,dy,5,0,Math.PI*2);ctx.fillStyle=color.replace('1)','.9)');ctx.fill();
    const glow=ctx.createRadialGradient(dx,dy,0,dx,dy,20);
    glow.addColorStop(0,color.replace('1)','.4)'));glow.addColorStop(1,color.replace('1)','0)'));
    ctx.beginPath();ctx.arc(dx,dy,20,0,Math.PI*2);ctx.fillStyle=glow;ctx.fill();
    requestAnimationFrame(frame);
  }
  frame();
}
makeInfLoop('infCanvas','rgba(0,102,255,1)');
makeInfLoop('ctaCanvas','rgba(0,102,255,1)');


