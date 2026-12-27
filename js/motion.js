/* ═══════════════════════════════════════════════════════════
   MOTION — everything GSAP drives (GSAP 3 + ScrollTrigger + ScrollToPlugin, loaded in index.html)
     1. Hero headline: letters flip up in 3D, the ∞ of LOOP draws itself
     2. Scroll reveals (.rv) with ScrollTrigger.batch
     3. Push-back between stacked pages, scrubbed to the scroll
     4. Smooth mouse-wheel scrolling with gsap.quickTo (native scroll stays, so sticky pins keep working)
     5. Advertising dashboard: 3D chart stage, extruded bars, counters, tilting cards, flip-in rows and chips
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
  /* counters: "$1.9M+", "32.4K+", "<0.1%", "$1,168K"… count up from 0 in their own format */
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
  /* the period toggle shows .p12 or .pall: only the visible ones count */
  const visibleNums = scope => $$(scope, RES).filter(el => el.offsetParent !== null);   // the hidden period has display:none

  mm.add(MOTION, () => {
    const once = (trigger, fn, start = 'top 82%') => ScrollTrigger.create({ trigger, start, once: true, onEnter: fn });

    /* hero figures: each cell flips up from its bottom edge while its figure counts */
    const hero = $('.res-hero', RES);
    if(hero){
      const cells = $$(':scope > div', hero);
      gsap.set(cells, { autoAlpha: 0, rotationX: -68, transformPerspective: 900, transformOrigin: '50% 100%' });
      once(hero, () => {
        gsap.to(cells, { autoAlpha: 1, rotationX: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12, clearProps: 'transform' });
        count(visibleNums('.res-num .p12,.res-num .pall'), 1.9, 0.12);
      });
    }
    const facts = $('.res-facts', RES);
    if(facts) once(facts, () => count(visibleNums('.res-mid .p12,.res-mid .pall,.res-mid:not(:has(span))'), 1.5, 0.1));

    /* pointer: a chart's whole stage turns a few degrees toward the cursor once its intro has played */
    function turnStage(card, stage, REST, isReady, amt = { x: 10, y: 16 }){
      if(!card || !matchMedia(FINE).matches) return;
      const rx = gsap.quickTo(stage, 'rotationX', { duration: 0.9, ease: 'power3.out' });
      const ry = gsap.quickTo(stage, 'rotationY', { duration: 0.9, ease: 'power3.out' });
      card.addEventListener('pointermove', e => {
        if(!isReady()) return;
        const r = card.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        rx(REST.rotationX - ny * amt.x); ry(REST.rotationY + nx * amt.y);
      });
      card.addEventListener('pointerleave', () => { if(isReady()){ rx(REST.rotationX); ry(REST.rotationY); } });
    }

    /* growth chart: the plot rises from a floor-like tilt to a three-quarter view, bars extrude upward */
    const stage = $('.res-stage', RES);
    if(stage){
      const card = stage.closest('.res-card');
      const bars = $$('.res-chart i', stage), labels = $$('.res-chart strong', stage), years = $$('.res-chart span', stage), lines = $$('.res-grid span', stage);
      const REST = matchMedia('(max-width: 768px)').matches ? { rotationX: 10, rotationY: -8 } : { rotationX: 14, rotationY: -14 };
      gsap.set(stage, { rotationX: 58, rotationY: -32, y: 30, autoAlpha: 0, transformOrigin: '50% 100%' });
      gsap.set(bars, { scaleY: 0, transformOrigin: '50% 100%' });
      gsap.set(labels, { autoAlpha: 0, filter: 'blur(6px)' });
      gsap.set([...years, ...lines], { autoAlpha: 0 });
      let ready = false;
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' }, onComplete: () => { ready = true; } });
      tl.to(stage, { ...REST, y: 0, autoAlpha: 1, duration: 1.7 }, 0)
        .to(lines, { autoAlpha: 1, duration: 0.8, stagger: 0.08 }, 0.25)
        .to(years, { autoAlpha: 1, duration: 0.6, stagger: 0.08 }, 0.45)
        .to(bars, { scaleY: 1, duration: 1.3, stagger: 0.14, ease: 'expo.out' }, 0.55)
        .to(labels, { autoAlpha: 1, filter: 'blur(0px)', duration: 0.7, stagger: 0.14, ease: 'power2.out' }, 1.0);
      once(card, () => tl.play(), 'top 78%');
      turnStage(card, stage, REST, () => ready);
    }

    /* placement share: the segments draw left to right, their label and the legend follow, figures sharpen in and count */
    const stack = $('.res-stack', RES);
    if(stack){
      const segs = $$('i', stack), inner = $$('span', stack), legend = $$('.res-legend li', RES), figs = $$('.res-legend strong', RES);
      gsap.set(segs, { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set(inner, { autoAlpha: 0, x: -8 });
      gsap.set(legend, { autoAlpha: 0, y: 8 });
      gsap.set(figs, { filter: 'blur(6px)' });
      once(stack.closest('.res-card'), () => {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .to(segs, { scaleX: 1, duration: 1.3, stagger: 0.14 }, 0.1)
          .to(inner, { autoAlpha: 1, x: 0, duration: 0.7 }, 0.7)
          .to(legend, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08 }, 0.35)
          .to(figs, { filter: 'blur(0px)', duration: 0.7, stagger: 0.1, ease: 'power2.out' }, 0.5)
          .add(() => count(figs, 1.4, 0.1), 0.5);
      }, 'top 78%');
    }

    /* industries: rows fade up, bars draw from the left, figures sharpen in and count */
    const ind = $('.res-ind', RES);
    if(ind){
      const head = $('.res-ind-head', RES), rows = $$('li', ind), bars = $$('b', ind), figs = $$('strong,small', ind);
      gsap.set([head, ...rows], { autoAlpha: 0, y: 8 });
      gsap.set(bars, { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set(figs, { filter: 'blur(6px)' });
      once(ind.closest('.res-card'), () => {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .to([head, ...rows], { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0)
          .to(bars, { scaleX: 1, duration: 1.3, stagger: 0.07 }, 0.3)
          .to(figs, { filter: 'blur(0px)', duration: 0.7, stagger: 0.04, ease: 'power2.out' }, 0.45)
          .add(() => count(visibleNums('.res-ind strong .p12,.res-ind strong .pall,.res-ind small .p12,.res-ind small .pall'), 1.3, 0.05), 0.45);
      }, 'top 78%');
    }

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

    /* switching the period: the newly shown figures count again */
    const onPeriod = () => requestAnimationFrame(() => count(visibleNums('.res-num .p12,.res-num .pall,.res-mid .p12,.res-mid .pall,.res-ind strong .p12,.res-ind strong .pall,.res-ind small .p12,.res-ind small .pall'), 1.1, 0.03));
    const radios = $$('input[name="resPeriod"]', RES);
    radios.forEach(r => r.addEventListener('change', onPeriod));
    return () => radios.forEach(r => r.removeEventListener('change', onPeriod));
  });

  /* cards tilt toward the cursor and catch a soft light where it points (the growth card turns its stage instead) */
  mm.add(`${MOTION} and ${FINE}`, () => {
    const cards = $$('.res-card', RES).filter(c => !c.querySelector('.res-stage'));
    const offs = cards.map(card => {
      const rx = gsap.quickTo(card, 'rotationX', { duration: 0.8, ease: 'power3.out' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: 0.8, ease: 'power3.out' });
      const move = e => {
        const r = card.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width, ny = (e.clientY - r.top) / r.height;
        gsap.set(card, { transformPerspective: 1400 });
        rx((0.5 - ny) * 5); ry((nx - 0.5) * 6);
        card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%'); card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
      };
      const leave = () => { rx(0); ry(0); };
      card.classList.add('tilt');
      card.addEventListener('pointermove', move); card.addEventListener('pointerleave', leave);
      return () => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave); card.classList.remove('tilt'); };
    });
    return () => offs.forEach(f => f());
  });
}

window.addEventListener('load', () => ScrollTrigger.refresh());
if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
