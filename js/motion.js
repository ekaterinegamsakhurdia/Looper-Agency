/* ═══════════════════════════════════════════════════════════
   MOTION — everything GSAP drives (GSAP 3 + ScrollTrigger + ScrollToPlugin, loaded in index.html)
     1. Hero headline: letters flip up in 3D, the ∞ of LOOP draws itself
     2. Scroll reveals (.rv) with ScrollTrigger.batch
     3. Push-back between stacked pages, scrubbed to the scroll
     4. Smooth mouse-wheel scrolling with gsap.quickTo (native scroll stays, so sticky pins keep working)
     5. Advertising figures: counters, flip-in cells and lists
   Reduced motion: no motion at all, everything is shown in its final state.
   Without GSAP this file does nothing and js/main.js runs its own simpler versions.
═══════════════════════════════════════════════════════════ */
(function(){
'use strict';
if(!window.gsap || !window.ScrollTrigger) return;
gsap.registerPlugin(ScrollTrigger);
if(window.ScrollToPlugin) gsap.registerPlugin(ScrollToPlugin);
document.documentElement.classList.add('gsap');

const mm = gsap.matchMedia();
const MOTION = '(prefers-reduced-motion: no-preference)';
const FINE = '(hover: hover) and (pointer: fine)';
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];

/* reduced motion: reveal everything at once (the CSS hides .rv until .on) */
mm.add('(prefers-reduced-motion: reduce)', () => { $$('.rv').forEach(el => el.classList.add('on')); });

/* ── 1. HERO HEADLINE ─────────────────────────────────────── */
mm.add(MOTION, () => {
  const title = $('#heroTitle');
  if(!title) return;
  /* split every word into letters by hand: the ∞ (an SVG inside LOOP) stays one "letter" */
  const chars = [];
  $$('.word', title).forEach(w => {
    [...w.childNodes].forEach(n => {
      if(n.nodeType === 3){
        const frag = document.createDocumentFragment();
        for(const ch of n.textContent){ const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; frag.appendChild(s); chars.push(s); }
        n.replaceWith(frag);
      } else if(n.classList && n.classList.contains('inf-o')){ n.classList.add('ch'); chars.push(n); }
    });
  });
  title.classList.add('split');
  const path = $('.inf-o path', title);
  const len = path ? path.getTotalLength() : 0;
  gsap.set(chars, { yPercent: 108, rotationX: -96, autoAlpha: 0, transformPerspective: 600, transformOrigin: '50% 100%' });
  if(path) gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  tl.to(chars, { yPercent: 0, rotationX: 0, autoAlpha: 1, duration: 1.25, stagger: 0.045 }, 0);
  if(path) tl.to(path, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.inOut' }, 0.45);

  /* start when the loader opens its first window (main.js adds body.loaded) */
  const go = () => tl.play();
  if(document.body.classList.contains('loaded')) go();
  else {
    const mo = new MutationObserver(() => { if(document.body.classList.contains('loaded')){ mo.disconnect(); go(); } });
    mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
});

/* ── 2. SCROLL REVEALS ────────────────────────────────────── */
mm.add(MOTION, () => {
  ScrollTrigger.batch('.rv', {
    start: 'top 92%',
    once: true,
    onEnter: batch => {
      gsap.fromTo(batch,
        { autoAlpha: 0, y: 46, rotationX: -7, transformPerspective: 1100, transformOrigin: '50% 0%' },
        { autoAlpha: 1, y: 0, rotationX: 0, duration: 1.15, ease: 'expo.out', stagger: 0.09, overwrite: true,
          clearProps: 'transform,opacity,visibility' });
      batch.forEach(el => el.classList.add('on'));
    }
  });
});

/* ── 3. PUSH-BACK BETWEEN PAGES ───────────────────────────────
   Pages are sticky, which ScrollTrigger can't measure, so each one gets a zero-height marker at its
   natural place in the flow. A page "sticks" when its marker reaches its sticky top (0, or negative
   for pages taller than the screen); from there the next page covers it over min(height, screen),
   and over that distance the page dims, shrinks back and rounds its top corners. */
const PUSH_SCALE = 0.08, PUSH_RADIUS = 28, PUSH_DIM = 0.62;
mm.add(MOTION, () => {
  const els = window._stackEls || [];
  const made = [];
  els.slice(0, -1).forEach(el => {
    if(!el._shade) return;
    const mark = document.createElement('div');
    mark.className = 'stack-mark'; mark.setAttribute('aria-hidden', 'true');
    el.parentNode.insertBefore(mark, el);
    made.push(mark);
    const vh = () => window.innerHeight;
    const stickTop = () => Math.min(0, vh() - el.offsetHeight);
    const topVis = () => Math.max(0, el.offsetHeight - vh());          // part of a tall page that sits above the screen
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: mark,
        start: () => `top ${stickTop()}px`,
        end: () => `+=${Math.min(el.offsetHeight, vh())}`,
        scrub: true,
        invalidateOnRefresh: true
      }
    });
    tl.fromTo(el,
      { scale: 1, transformOrigin: () => `50% ${topVis() + vh() / 2}px`, clipPath: () => `inset(${topVis()}px 0px 0px 0px round 0px)` },
      { scale: 1 - PUSH_SCALE, clipPath: () => `inset(${topVis()}px 0px 0px 0px round ${PUSH_RADIUS}px)`, immediateRender: false }, 0)
      .fromTo(el._shade, { opacity: 0 }, { opacity: PUSH_DIM, ease: 'power2.in', immediateRender: false }, 0);
    /* at rest the page carries no transform, so position:fixed children (Services hover image) keep working */
    tl.eventCallback('onUpdate', () => { if(tl.progress() === 0) gsap.set(el, { clearProps: 'transform,transformOrigin,clipPath' }); });
  });
  return () => made.forEach(m => m.remove());
});

/* ── 4. SMOOTH WHEEL SCROLL ───────────────────────────────── */
mm.add(`${MOTION} and (pointer: fine)`, () => {
  const proxy = { y: window.scrollY };
  let active = false, target = proxy.y;
  const maxY = () => document.documentElement.scrollHeight - window.innerHeight;
  const glide = gsap.quickTo(proxy, 'y', {
    duration: 0.85, ease: 'power3.out',
    onUpdate: () => window.scrollTo(0, proxy.y),
    onComplete: () => { active = false; }
  });
  const skip = e => e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)
    || document.documentElement.style.overflow === 'hidden'
    || (e.target.closest && e.target.closest('.pm-panel,.lm-modal,#partnerManager,#logoManager,#navSheet,textarea,input,select'));
  const onWheel = e => {
    if(skip(e)) return;
    e.preventDefault();
    let dy = e.deltaY; if(e.deltaMode === 1) dy *= 34; else if(e.deltaMode === 2) dy *= window.innerHeight;
    if(!active){ target = proxy.y = window.scrollY; }
    target = gsap.utils.clamp(0, maxY(), target + dy);
    if(!active){ active = true; glide(target, proxy.y); } else glide(target);
  };
  const stop = () => { if(active){ glide.tween.pause(); active = false; } };
  window.addEventListener('wheel', onWheel, { passive: false });
  const evs = ['pointerdown', 'keydown', 'touchstart'];
  evs.forEach(t => window.addEventListener(t, stop, { capture: true, passive: true }));
  return () => {
    window.removeEventListener('wheel', onWheel);
    evs.forEach(t => window.removeEventListener(t, stop, { capture: true }));
  };
});

/* ── 5. ADVERTISING DASHBOARD ─────────────────────────────── */
const RES = $('#results');
if(RES){
  /* counters: "$1.2M+", "38.8K+", "$100K+"… count up from 0 in their own format */
  const parse = el => {
    if(el._num) return el._num;
    const m = el.textContent.trim().match(/^(\D*)([\d,]*\.?\d+)(.*)$/);
    if(!m) return null;
    const raw = m[2], dec = (raw.split('.')[1] || '').length;
    return (el._num = { pre: m[1], val: parseFloat(raw.replace(/,/g, '')), dec, comma: raw.includes(','), post: m[3] });
  };
  const fmt = (n, v) => (n.comma ? v.toLocaleString('en-US', { minimumFractionDigits: n.dec, maximumFractionDigits: n.dec }) : v.toFixed(n.dec));
  const count = (els, dur = 1.6, stagger = 0.08) => {
    els.forEach((el, i) => {
      const n = parse(el); if(!n) return;
      el.style.minWidth = ''; el.style.minWidth = el.offsetWidth + 'px';
      const o = { v: 0 };
      gsap.to(o, { v: n.val, duration: dur, delay: i * stagger, ease: 'expo.out', overwrite: true,
        onUpdate: () => { el.textContent = n.pre + fmt(n, o.v) + n.post; } });
    });
  };
  mm.add(MOTION, () => {
    const once = (trigger, fn, start = 'top 82%') => ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

    /* hero figures: each cell flips up from its bottom edge while its figure counts */
    const hero = $('.res-hero', RES);
    if(hero){
      const cells = $$(':scope > div', hero);
      gsap.set(cells, { autoAlpha: 0, rotationX: -68, transformPerspective: 900, transformOrigin: '50% 100%' });
      once(hero, () => {
        gsap.to(cells, { autoAlpha: 1, rotationX: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, clearProps: 'transform' });
        count($$('.res-num', hero), 1.9, 0.12);
      });
    }
    const facts = $('.res-facts', RES);
    if(facts) once(facts, () => count($$('.res-mid', facts), 1.5, 0.1));

    /* tools: each column's rule draws across, its items rise in after it */
    const eco = $('.res-eco', RES);
    if(eco){
      const groups = $$(':scope > div', eco);
      groups.forEach(g => { gsap.set($$('li,h4', g), { autoAlpha: 0, y: 10 }); });
      once(eco, () => {
        const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 0.9 } });
        groups.forEach((g, i) => tl.to($$('h4,li', g), { autoAlpha: 1, y: 0, stagger: 0.04, clearProps: 'transform' }, i * 0.1));
      });
    }
  });
}

window.addEventListener('load', () => ScrollTrigger.refresh());
if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
