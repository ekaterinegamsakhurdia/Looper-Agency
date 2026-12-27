/* ═══════════════════════════════════════════════════════════
   VISUAL STORIES — a photo strip that slides sideways as you scroll
   WebGL2 (started as a port of the InfiniteGallery React component).
   • The section is pinned (like Selected Projects): scrolling down slides the strip to the left,
     three photos high; once the last photo is on screen the page moves on to the next section.
     The faster you scroll, the more the strip leans away at the edges
   • Photos are drawn from small copies (thumb); the large copy loads only when a photo is opened
   • Click / tap a photo: it grows from its place to full screen, whole. Esc, Close or a click closes it
   • Hover (same language as the Partners wall and Selected Projects): while the cursor is over the
     field the other photos sleep as a grey pixel mosaic with scanlines, barely near the cursor and
     fully further away; the photo under the cursor
     tears gently into focus (glitch), splits slightly into RGB and carries a blue light that follows the
     cursor, and a blue glow with a smoky trail drifts behind the field
   • Keyboard: Tab into the section to get a list of photos to open
   • No WebGL2, or reduced motion: a plain grid of the photos
   Photos come from LOOPER_CONFIG.stories (js/config.js).
═══════════════════════════════════════════════════════════ */
(function(){
'use strict';

const section = document.getElementById('photoSection');
const host    = document.getElementById('vsField');
const el      = document.getElementById('vsCanvas');
if(!section || !host || !el) return;

const items = ((window.LOOPER_CONFIG || {}).stories || []).filter(s => s && s.src);
if(!items.length) return;

const ui = {
  info:    document.getElementById('vsInfo'),
  title:   document.getElementById('vsTitle'),
  caption: document.getElementById('vsCaption'),
  close:   document.getElementById('vsClose'),
  keys:    document.getElementById('vsKeys'),
  hint:    document.getElementById('phScrollHint'),
};

/* Look — tuned to the site: 6px corners (--r-sm), tiles a little smaller than the original, moderate lean. */
const S = { tile: 280, gap: 26, bend: 0.55, radius: 6 };

const MAX = 128;                                   // the shader keeps one fade-in value per photo
const PHONE = Math.min(screen.width, screen.height) < 700;
const LAYER = PHONE ? { w: 320, h: 400 } : { w: 400, h: 500 };
const ROWS = 3;
const SEGMENTS = 16;
const photos = items.slice(0, MAX);
const n = photos.length;
const isRemote = src => /^https?:\/\//i.test(src) && !src.startsWith(location.origin);

/* ── Fallback: plain grid ── */
const gl = el.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!gl || reduce){
  section.classList.add('vs-plain');
  el.remove();
  const ul = document.createElement('ul');
  ul.className = 'vs-grid';
  items.forEach(it => {
    const li = document.createElement('li');
    const fig = document.createElement('figure');
    const img = new Image();
    img.src = it.thumb || it.src; img.alt = it.alt || it.title || ''; img.loading = 'lazy'; img.decoding = 'async';
    fig.appendChild(img);
    if(it.title || it.caption){
      const cap = document.createElement('figcaption');
      cap.innerHTML = '<b></b><span></span>';
      cap.querySelector('b').textContent = it.title || '';
      cap.querySelector('span').textContent = it.caption || '';
      fig.appendChild(cap);
    }
    li.appendChild(fig); ul.appendChild(li);
  });
  host.appendChild(ul);
  return;
}

/* ── Opened straight from disk (file://) with local photos: browsers won't let WebGL read local files,
      so the same sideways strip is built from plain images (no hover effects, no opening). ── */
if(location.protocol === 'file:' && items.some(it => !isRemote(it.thumb || it.src))){
  console.info('Visual Stories: opened from disk, using the simple strip. Serve the site (any local server) to see the WebGL version.');
  domStrip();
  return;
}
function domStrip(){
  section.classList.add('vs-dom');
  el.remove();
  const track = document.createElement('ul');
  track.className = 'vs-track';
  items.forEach(it => {
    const li = document.createElement('li');
    const img = new Image();
    img.src = it.thumb || it.src; img.alt = it.alt || ''; img.loading = 'lazy'; img.decoding = 'async';
    li.appendChild(img); track.appendChild(li);
  });
  host.appendChild(track);
  const wrap = section.parentElement && section.parentElement.classList.contains('vs-wrap') ? section.parentElement : null;
  const anchor = document.getElementById('vsAnchor');
  let x0 = 0, travel = 0;
  const measure = () => {
    const w = host.clientWidth, h = host.clientHeight, gap = w < 640 ? 14 : S.gap;
    const th = Math.max(180, Math.min(S.tile * 1.25, (h * 0.96 - gap * (ROWS - 1)) / ROWS)), tw = th / 1.25;
    const cols = Math.ceil(items.length / ROWS);
    track.style.setProperty('--tw', tw + 'px'); track.style.setProperty('--th', th + 'px'); track.style.setProperty('--gap', gap + 'px');
    x0 = (w < 640 ? 0.5 : 0.46) * w;
    travel = Math.max(0, x0 + cols * tw + (cols - 1) * gap - (1 - (w < 640 ? 0.05 : 0.06)) * w);
    if(wrap) wrap.style.height = (section.offsetHeight + travel) + 'px';
    place();
  };
  const place = () => {
    let p = 0;
    if(wrap && anchor && travel > 0) p = Math.max(0, Math.min(1, (window.scrollY - (anchor.getBoundingClientRect().top + window.scrollY)) / travel));
    track.style.transform = `translate3d(${(x0 - p * travel).toFixed(1)}px,-50%,0)`;
    if(p > 0.02) hideHint();
  };
  measure();
  window.addEventListener('resize', measure, { passive: true });
  window.addEventListener('load', measure);
  window.addEventListener('scroll', place, { passive: true });
  if(ui.hint){ const m = ui.hint.querySelector('.vs-hint-more'); if(m) m.remove(); }
}

/* ── Keyboard list ── */
let keyOpener = null;           // the list button that opened the current photo, to return focus to
photos.forEach((it, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'Open ' + (it.title || it.alt || 'photo ' + (i + 1));
  b.addEventListener('click', () => { keyOpener = b; engine && engine.open(i); });
  li.appendChild(b); ui.keys.appendChild(li);
});

/* ── Shaders ── */
const coverGLSL = `
vec2 cover(vec2 uv, vec2 box, vec2 img) {
  float rb = box.x / box.y;
  float ri = img.x / img.y;
  vec2 s = rb > ri ? vec2(1.0, ri / rb) : vec2(rb / ri, 1.0);
  return (uv - 0.5) * s + 0.5;
}`;

/* Every photo is the same plane, placed per instance, pushed away from the middle of the screen in
   proportion to its distance squared (a pincushion lens), more the faster the field moves. */
const gridVertex = `#version 300 es
in vec2 aPos;
in vec2 aCenter;
in vec2 aSize;
in float aLayer;
uniform vec2 uView;
uniform vec2 uTile;
uniform float uScale;
uniform float uBend;
uniform vec2 uHover;
uniform float uHoverMix;
uniform vec2 uHidden;
out vec2 vUv;
out vec2 vLocal;
out vec2 vField;
flat out vec2 vTile;
flat out float vLayer;
flat out float vHover;
flat out float vHoverCell;
flat out float vHidden;
void main() {
  vec2 local = (aPos - 0.5) * aSize;
  vTile = aSize;
  vec2 p = (aCenter + local) * uScale;
  vec2 ndc = p / (uView * 0.5);
  ndc *= 1.0 + uBend * dot(ndc, ndc) * 0.5;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  vUv = aPos;
  vLocal = local;
  vField = aCenter + local;
  vLayer = aLayer;
  vHoverCell = distance(aCenter, uHover) < 1.0 ? 1.0 : 0.0;
  vHover = vHoverCell * uHoverMix;
  vHidden = distance(aCenter, uHidden) < 1.0 ? 1.0 : 0.0;
}`;

/* Site touch: tiles away from the middle sink into the dark page, and the hovered one wakes up fully. */
const gridFragment = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vUv;
in vec2 vLocal;
in vec2 vField;
flat in vec2 vTile;
flat in float vLayer;
flat in float vHover;
flat in float vHoverCell;
flat in float vHidden;
uniform sampler2DArray uImages;
uniform vec2 uTile;
uniform float uRadius;
uniform float uPx;
uniform vec2 uSplit;
uniform float uFade;
uniform float uDim;
uniform float uSleep;
uniform vec2 uCursor;
uniform vec2 uLight;
uniform float uTear;
uniform float uReady[${MAX}];
out vec4 outColor;
/* glitch tear, the same steps as the Partners / Work keyframes: a band of the photo jumps sideways */
const vec3 TEAR[5] = vec3[5](vec3(0.0, 1.0, 0.0), vec3(0.12, 0.42, -0.015), vec3(0.54, 0.86, 0.0175), vec3(0.30, 0.64, -0.0075), vec3(0.0, 0.30, 0.01));
void main() {
  vec2 uv = (vUv - 0.5) * (1.0 - 0.07 * vHover) + 0.5;
  float tearing = (uTear > 0.0 && uTear < 1.0) ? vHoverCell : 0.0;
  int ph = clamp(int(uTear * 5.0), 0, 4);
  vec3 band = TEAR[ph];
  float inBand = step(band.x, vUv.y) * step(vUv.y, band.y);
  uv.x += band.z * inBand * tearing;
  vec2 split = uSplit + vec2(0.002 * vHover + (ph == 1 || ph == 2 ? 0.006 : 0.0) * tearing, 0.0);
  float r = texture(uImages, vec3(uv + split, vLayer)).r;
  vec2 ga = texture(uImages, vec3(uv, vLayer)).ga;
  float b = texture(uImages, vec3(uv - split, vLayer)).b;
  vec3 col = vec3(r, ga.x, b);
  /* sleeping photos: grey pixel mosaic + scanlines, growing with the distance from the cursor
     (fully awake within 1.4 photo widths of the cursor, fully asleep past 7.84) */
  float sl = uSleep * (1.0 - vHover) * smoothstep(1.4 * uTile.x, 7.84 * uTile.x, distance(vField, uCursor));
  if(sl > 0.001){
    vec2 g = vTile * (28.0 / uTile.x);
    vec3 m = textureLod(uImages, vec3((floor(uv * g) + 0.5) / g, vLayer), 3.6).rgb;
    m = vec3(dot(m, vec3(0.299, 0.587, 0.114)));
    col = mix(col, m * 0.8, sl);
    float line = step(mod(gl_FragCoord.y, 3.0 * uPx), uPx);
    col *= 1.0 - 0.45 * sl * line;
  }
  col *= mix(1.0 - uDim, 1.0, vHover);
  /* the hovered photo carries a blue light that follows the cursor */
  float ld = length(vLocal - uLight);
  col += vec3(0.12, 0.45, 1.0) * 0.11 * vHover * (1.0 - smoothstep(0.0, uTile.x * 0.8, ld));
  vec2 q = abs(vLocal) - (vTile * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = clamp(0.5 - d * uPx, 0.0, 1.0) * uReady[int(vLayer + 0.5)] * uFade * (1.0 - vHidden);
  a *= 1.0 - tearing * (1.0 - inBand) * 0.3 * step(0.5, float(ph));   // outside the torn band the photo flickers
  outColor = vec4(col * a, a);
}`;

const focusVertex = `#version 300 es
in vec2 aPos;
uniform vec4 uRect;
uniform vec2 uView;
out vec2 vUv;
out vec2 vLocal;
void main() {
  vec2 local = (aPos - 0.5) * uRect.zw;
  vec2 ndc = (uRect.xy + local) / (uView * 0.5);
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  vUv = aPos;
  vLocal = local;
}`;

const focusFragment = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vLocal;
uniform sampler2D uImage;
uniform vec4 uRect;
uniform vec2 uImageSize;
uniform float uRadius;
uniform float uPx;
out vec4 outColor;
${coverGLSL}
void main() {
  vec4 c = texture(uImage, cover(vUv, uRect.zw, uImageSize));
  vec2 q = abs(vLocal) - (uRect.zw * 0.5 - uRadius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
  float a = clamp(0.5 - d * uPx, 0.0, 1.0);
  outColor = vec4(c.rgb * a, a);
}`;

/* ── Helpers ── */
function compile(vertex, fragment){
  const shader = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    if(!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) console.error(gl.getProgramInfoLog(program));
  const cache = new Map();
  return { program, u: name => { if(!cache.has(name)) cache.set(name, gl.getUniformLocation(program, name)); return cache.get(name); } };
}
function planeVertices(columns, rows){
  const out = [];
  for(let y = 0; y < rows; y++) for(let x = 0; x < columns; x++){
    const x0 = x / columns, y0 = y / rows, x1 = (x + 1) / columns, y1 = (y + 1) / rows;
    out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
  }
  return new Float32Array(out);
}
function fitCanvas(maxDpr){
  const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(1, Math.round(el.clientWidth * dpr));
  const h = Math.max(1, Math.round(el.clientHeight * dpr));
  if(el.width === w && el.height === h) return false;
  el.width = w; el.height = h; return true;
}
const easeInOutExpo = t => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2);
const mod = (a, m) => ((a % m) + m) % m;

/* ── UI state shown in HTML (title, caption, Close) ── */
function setOpenUI(index){
  const on = index !== null;
  section.classList.toggle('vs-open', on);
  ui.info.classList.toggle('on', on);
  if(on){
    const it = photos[index];
    // no title: the big title line stays hidden
    ui.title.textContent = it.title || '';
    ui.title.parentElement.hidden = !it.title;
    ui.caption.textContent = it.caption || '';
    if(keyOpener) ui.close.focus({ preventScroll: true });
  } else if(keyOpener){
    keyOpener.focus({ preventScroll: true });
    keyOpener = null;
  }
}
function hideHint(){ ui.hint && ui.hint.classList.add('hidden'); }

/* ── Cursor glow + smoky trail behind the field (the same light as the Partners wall and Work) ── */
const glow = (function(){
  const off = { move(){}, leave(){} };
  if(!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return off;
  const cv = document.createElement('canvas');
  cv.className = 'vs-light'; cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, el);
  const c = cv.getContext('2d');
  const trail = []; let x = 0, y = 0, tx = 0, ty = 0, inside = false, raf = 0, t = 0, W = 0, H = 0;
  const size = () => { const d = Math.min(2, window.devicePixelRatio || 1); W = host.clientWidth; H = host.clientHeight; cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0); };
  size();
  if(window.ResizeObserver) new ResizeObserver(size).observe(host);
  const blob = (bx, by, rad, a) => {
    const g = c.createRadialGradient(bx, by, 0, bx, by, rad);
    g.addColorStop(0, `rgba(31,115,255,${a})`); g.addColorStop(1, 'rgba(31,115,255,0)');
    c.fillStyle = g; c.fillRect(bx - rad, by - rad, rad * 2, rad * 2);
  };
  const draw = now => {
    raf = 0;
    const dt = t ? Math.min(0.05, (now - t) / 1000) : 0.016; t = now;
    c.clearRect(0, 0, W, H);
    for(let k = trail.length - 1; k >= 0; k--){
      const p = trail[k];
      p.life -= dt * 0.5;
      if(p.life <= 0){ trail.splice(k, 1); continue; }
      p.x += p.vx * dt * 14; p.y += p.vy * dt * 14;
      blob(p.x, p.y, 60 + (1 - p.life) * 110, 0.11 * p.life);
    }
    if(inside) blob(x, y, 170, 0.13);
    if(inside || trail.length) raf = requestAnimationFrame(draw); else t = 0;
  };
  return {
    move(e){
      if(e.pointerType !== 'mouse') return;
      const r = host.getBoundingClientRect();
      x = e.clientX - r.left; y = e.clientY - r.top; inside = true;
      if(Math.hypot(x - tx, y - ty) > 7){
        trail.push({ x, y, vx: (x - tx) * 0.15, vy: (y - ty) * 0.15, life: 1 });
        if(trail.length > 30) trail.shift();
        tx = x; ty = y;
      }
      if(!raf) raf = requestAnimationFrame(draw);
    },
    leave(){ inside = false; },
  };
})();

/* ── Engine (rebuilt if the browser takes the GPU context away and gives it back) ── */
let engine = null;

function start(){
  const plane = planeVertices(SEGMENTS, SEGMENTS);
  const planeBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, planeBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, plane, gl.STATIC_DRAW);

  const grid = compile(gridVertex, gridFragment);
  const focus = compile(focusVertex, focusFragment);

  const gridVao = gl.createVertexArray();
  gl.bindVertexArray(gridVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, planeBuffer);
  const aPos = gl.getAttribLocation(grid.program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const instanceBuffer = gl.createBuffer();
  let instances = new Float32Array(5 * MAX);
  gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, instances.byteLength, gl.DYNAMIC_DRAW);
  const aCenter = gl.getAttribLocation(grid.program, 'aCenter');
  const aLayer = gl.getAttribLocation(grid.program, 'aLayer');
  const aSize = gl.getAttribLocation(grid.program, 'aSize');
  [[aCenter, 2, 0], [aSize, 2, 8], [aLayer, 1, 16]].forEach(([loc, len, offset]) => {
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, len, gl.FLOAT, false, 20, offset);
    gl.vertexAttribDivisor(loc, 1);
  });

  const focusVao = gl.createVertexArray();
  gl.bindVertexArray(focusVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, planeBuffer);
  const fPos = gl.getAttribLocation(focus.program, 'aPos');
  gl.enableVertexAttribArray(fPos);
  gl.vertexAttribPointer(fPos, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  // Every photo, cropped to 4:5, in one texture array: the whole field is a single draw call.
  const levels = Math.floor(Math.log2(Math.max(LAYER.w, LAYER.h))) + 1;
  const array = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, array);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, LAYER.w, LAYER.h, Math.max(1, n));
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const crop = document.createElement('canvas');
  crop.width = LAYER.w; crop.height = LAYER.h;
  const ctx = crop.getContext('2d');
  const ready = new Float32Array(MAX);
  const loadedAt = new Float32Array(MAX).fill(-1);
  const ratios = new Float32Array(n).fill(0.8);   // width / height of each poster, 4:5 until it loads
  let mipsDirty = false;                    // mipmaps are rebuilt once per frame at most, not once per photo
  const images = photos.map((item, i) => {
    const img = new Image();
    const src = item.thumb || item.src;
    if(isRemote(src)) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      if(gl.isContextLost()) return;
      ctx.clearRect(0, 0, LAYER.w, LAYER.h);
      ctx.drawImage(img, 0, 0, LAYER.w, LAYER.h);
      ratios[i] = img.naturalWidth / img.naturalHeight;
      relayout();
      try{
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, array);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, LAYER.w, LAYER.h, 1, gl.RGBA, gl.UNSIGNED_BYTE, crop);
        mipsDirty = true;
      }catch(err){ console.warn('Visual Stories: could not use', src, '(open the site through a local server, not file://)'); return; }
      loadedAt[i] = performance.now();
      wake();
    };
    img.src = src;
    return img;
  });

  // The opened photo: its small copy right away, then the large copy once it has downloaded.
  const full = gl.createTexture();
  let fullFor = -1, fullSize = { w: 1, h: 1 };
  const bigs = [];
  const putFull = (i, img) => {
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, full);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fullFor = i; fullSize = { w: img.naturalWidth, h: img.naturalHeight };
    wake();
  };
  const uploadFull = i => {
    if(fullFor === i || loadedAt[i] < 0) return;      // only photos that have loaded
    const big = bigs[i];
    if(big && big.complete && big.naturalWidth){ putFull(i, big); return; }
    putFull(i, images[i]);
    const item = photos[i];
    if(!item.thumb || item.thumb === item.src || big) return;
    const b = bigs[i] = new Image();
    if(isRemote(item.src)) b.crossOrigin = 'anonymous';
    b.onload = () => { if(!gl.isContextLost() && opened.index === i && opened.target === 1) putFull(i, b); };
    b.src = item.src;
  };

  const cam = { x: 0, y: 0, vx: 0, vy: 0, speed: 0, dirX: 0, dirY: 0, scale: 1 };
  const pointer = { x: 0, y: 0, inside: false, mouse: false };
  const hover = { x: 1e9, y: 1e9, mix: 0 };
  let sleep = 0, tearAt = -1, tear = 0, light = { x: 0, y: 0 }, cursor = { x: 0, y: 0 };
  const opened = { index: -1, x: 1e9, y: 1e9, from: { x: 0, y: 0, w: 0, h: 0 }, t: 0, target: 0 };
  let drag = null;
  let view = { w: 1, h: 1, dpr: 1 };

  /* the strip: ROWS justified rows of whole posters under the heading. Each row has its own height (so some
     posters are bigger, some smaller) and all rows start and end flush. */
  const HEIGHTS = [1.15, 0.85, 1];
  const header = section.querySelector('.photo-header');
  let tiles = [], stripW = 0, ref = { w: 200, h: 250 };
  const layout = () => {
    const gap = view.w < 640 ? 8 : 10;
    const top = header.offsetTop + header.offsetHeight + 20, bottom = view.h - 64;
    const unit = Math.max(60, (bottom - top - gap * (ROWS - 1)) / HEIGHTS.reduce((a, b) => a + b, 0));
    ref = { w: unit * 0.8, h: unit };
    const rows = HEIGHTS.map(k => ({ h: unit * k, w: 0, list: [] }));
    for(let i = 0; i < n; i++){                       // next poster goes to the shortest row
      const row = rows.reduce((a, b) => (b.w < a.w ? b : a));
      row.list.push(i); row.w += row.h * ratios[i] + gap;
    }
    stripW = Math.max(...rows.map(r => r.w)) - gap;
    let y = top;
    rows.forEach(r => {
      const used = r.list.reduce((a, i) => a + r.h * ratios[i], 0);
      const space = r.list.length > 1 ? (stripW - used) / (r.list.length - 1) : 0;
      let x = 0;
      r.list.forEach(i => {
        const w = r.h * ratios[i];
        tiles[i] = { i, x: x + w / 2, y: y + r.h / 2, w, h: r.h };
        x += w + space;
      });
      y += r.h + gap;
    });
  };
  const bendNow = () => S.bend * 0.45 * Math.min(1, cam.speed / 2600);
  // Screen point (from the middle, y down) to the field, undoing the lens by a few rounds of guessing.
  const toField = (sx, sy) => {
    const k = bendNow();
    let qx = sx, qy = sy;
    for(let i = 0; i < 6; i++){
      const nx = qx / (view.w / 2), ny = qy / (view.h / 2);
      const f = 1 + k * (nx * nx + ny * ny) * 0.5;
      qx = sx / f; qy = sy / f;
    }
    return { x: qx / cam.scale + cam.x, y: qy / cam.scale + cam.y };
  };
  const cellAt = (fx, fy) => tiles.find(t => Math.abs(fx - t.x) <= t.w / 2 && Math.abs(fy - t.y) <= t.h / 2) || null;

  /* pinning: the section sticks inside a tall wrapper; scrolling through the wrapper slides the strip */
  const wrap = section.parentElement && section.parentElement.classList.contains('vs-wrap') ? section.parentElement : null;
  const anchor = document.getElementById('vsAnchor');
  const strip = { x0: 0, travel: 0, target: 0, placed: false };
  const measure = () => {
    layout();
    const w = view.w;
    const edge = header.offsetLeft;                   // same left margin as the heading
    strip.x0 = w / 2 - edge;
    strip.travel = Math.max(0, stripW + 2 * edge - w);
    cam.y = view.h / 2;
    if(wrap) wrap.style.height = (section.offsetHeight + strip.travel) + 'px';
  };
  let relayoutQueued = false;
  function relayout(){
    if(relayoutQueued) return;
    relayoutQueued = true;
    requestAnimationFrame(() => { relayoutQueued = false; measure(); aim(); wake(); });
  }
  const progress = () => {
    if(!wrap || !anchor || strip.travel <= 0) return 0;
    const top = anchor.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, Math.min(1, (window.scrollY - top) / strip.travel));
  };
  const aim = () => {
    strip.target = strip.x0 + progress() * strip.travel;
    if(!strip.placed){ cam.x = strip.target; strip.placed = true; }
  };

  const resize = () => {
    fitCanvas(2);
    view = { w: el.clientWidth, h: el.clientHeight, dpr: el.width / Math.max(1, el.clientWidth) };
    measure(); aim();
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);

  const draw = now => {
    const { w: tw, h: th } = ref;
    gl.viewport(0, 0, el.width, el.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    if(mipsDirty){ gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, array); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); mipsDirty = false; }
    let k = 0;
    for(const t of tiles){
      instances[k++] = t.x - cam.x;
      instances[k++] = t.y - cam.y;
      instances[k++] = t.w;
      instances[k++] = t.h;
      instances[k++] = t.i;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, instanceBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances, 0, k);

    for(let i = 0; i < n; i++) ready[i] = loadedAt[i] < 0 ? 0 : Math.min(1, (now - loadedAt[i]) / 500);

    const o = easeInOutExpo(opened.t);
    const split = Math.min(1, cam.speed / 3000) * S.bend * 0.006;
    gl.useProgram(grid.program);
    gl.uniform2f(grid.u('uView'), view.w, view.h);
    gl.uniform2f(grid.u('uTile'), tw, th);
    gl.uniform1f(grid.u('uScale'), cam.scale * (1 - 0.06 * o));
    gl.uniform1f(grid.u('uBend'), bendNow());
    gl.uniform2f(grid.u('uHover'), hover.x - cam.x, hover.y - cam.y);
    gl.uniform1f(grid.u('uHoverMix'), hover.mix);
    gl.uniform2f(grid.u('uHidden'), opened.t > 0 ? opened.x - cam.x : 1e9, opened.t > 0 ? opened.y - cam.y : 1e9);
    gl.uniform1f(grid.u('uRadius'), S.radius);
    gl.uniform1f(grid.u('uPx'), view.dpr);
    gl.uniform2f(grid.u('uSplit'), cam.dirX * split, cam.dirY * split);
    gl.uniform1f(grid.u('uFade'), 1 - 0.94 * o);
    gl.uniform1f(grid.u('uDim'), pointer.inside && !drag ? 0.22 : 0.12);
    gl.uniform1f(grid.u('uSleep'), sleep);
    gl.uniform2f(grid.u('uCursor'), cursor.x - cam.x, cursor.y - cam.y);
    gl.uniform2f(grid.u('uLight'), light.x, light.y);
    gl.uniform1f(grid.u('uTear'), tear);
    gl.uniform1fv(grid.u('uReady'), ready);
    gl.uniform1i(grid.u('uImages'), 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, array);
    gl.bindVertexArray(gridVao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, plane.length / 2, k / 5);

    if(opened.t > 0 && fullFor === opened.index){
      const f = opened.from;
      // Fills the screen when that crops little; otherwise opens at its own shape, as large as fits.
      const ri = fullSize.w / Math.max(1, fullSize.h);
      const rv = view.w / view.h;
      const [ew, eh] = Math.min(ri / rv, rv / ri) > 0.85 ? [view.w, view.h] : ri > rv ? [view.w, view.w / ri] : [view.h * ri, view.h];
      const rect = [f.x + (0 - f.x) * o, f.y + (0 - f.y) * o, f.w + (ew - f.w) * o, f.h + (eh - f.h) * o];
      gl.useProgram(focus.program);
      gl.uniform4f(focus.u('uRect'), rect[0], rect[1], rect[2], rect[3]);
      gl.uniform2f(focus.u('uView'), view.w, view.h);
      gl.uniform2f(focus.u('uImageSize'), fullSize.w, fullSize.h);
      gl.uniform1f(focus.u('uRadius'), S.radius * (1 - o));
      gl.uniform1f(focus.u('uPx'), view.dpr);
      gl.uniform1i(focus.u('uImage'), 1);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, full);
      gl.bindVertexArray(focusVao);
      gl.drawArrays(gl.TRIANGLES, 0, plane.length / 2);
    }
    gl.bindVertexArray(null);
  };

  let lastX = 0, lastY = 0;
  const frame = (dt, now) => {
    // pages are stacked: a page covered by the one above it sleeps (a scroll wakes it again)
    if(window.stackLive && !window.stackLive(section)) return false;
    cam.x += (strip.target - cam.x) * (1 - Math.exp(-dt * 9));     // eases after the scroll position
    if(Math.abs(strip.target - cam.x) < 0.3) cam.x = strip.target;
    const moved = Math.hypot(cam.x - lastX, cam.y - lastY) / dt;
    if(moved > 1){
      cam.dirX = (lastX - cam.x) / (moved * dt);
      cam.dirY = (lastY - cam.y) / (moved * dt);
    }
    lastX = cam.x; lastY = cam.y;
    cam.speed += (moved - cam.speed) * (1 - Math.exp(-dt * 8));
    const goal = 1 - 0.08 * S.bend * Math.min(1, cam.speed / 2600);
    cam.scale += (goal - cam.scale) * (1 - Math.exp(-dt * 6));

    const at = toField(pointer.x, pointer.y);
    const cell = pointer.inside && !drag && opened.target === 0 && cam.speed < 400 ? cellAt(at.x, at.y) : null;
    if(!cell || cell.x !== hover.x || cell.y !== hover.y){
      hover.mix += (0 - hover.mix) * (1 - Math.exp(-dt * 7));
      if(hover.mix < 0.02 && cell){ hover.x = cell.x; hover.y = cell.y; hover.mix = 0; tearAt = now; }
    } else hover.mix += (1 - hover.mix) * (1 - Math.exp(-dt * 4));
    tear = tearAt < 0 ? 0 : Math.min(1, (now - tearAt) / 840);
    light.x = at.x - hover.x; light.y = at.y - hover.y;
    cursor.x = at.x; cursor.y = at.y;
    const sleepGoal = pointer.inside && !drag && opened.target === 0 && pointer.mouse ? 1 : 0;
    sleep += (sleepGoal - sleep) * (1 - Math.exp(-dt * 3));
    el.style.cursor = opened.target === 1 ? 'zoom-out' : cell ? 'pointer' : 'default';

    if(opened.t !== opened.target){
      opened.t = Math.max(0, Math.min(1, opened.t + (opened.target ? dt : -dt) / 0.95));
      if(opened.t === 0) opened.index = -1;
    }

    draw(now);
    let fading = false;
    for(let i = 0; i < n; i++) if(loadedAt[i] >= 0 && ready[i] < 1){ fading = true; break; }
    const hoverSettling = Math.abs(hover.mix - (cell && cell.x === hover.x && cell.y === hover.y ? 1 : 0)) > 0.005;
    if(tear >= 1) tearAt = -1;
    return tearAt >= 0 || Math.abs(sleepGoal - sleep) > 0.003 || cam.x !== strip.target || cam.speed > 1 || Math.abs(goal - cam.scale) > 0.0005 || opened.t !== opened.target || fading || hoverSettling;
  };

  /* Frame loop: runs while something moves and the section is on screen, then sleeps until woken. */
  let raf = 0, last = 0, onScreen = true;
  const tick = now => {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    raf = frame(dt, now) && onScreen && !document.hidden ? requestAnimationFrame(tick) : 0;
    if(!raf) last = 0;
  };
  function wake(){ if(!raf && onScreen && !document.hidden) raf = requestAnimationFrame(tick); }
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; wake(); });
  io.observe(host);
  document.addEventListener('visibilitychange', wake);

  const openCell = index => {
    const t = tiles[index];
    uploadFull(index);
    if(fullFor !== index) return;           // that photo hasn't loaded yet
    Object.assign(opened, { index, x: t.x, y: t.y, target: 1, from: { x: (t.x - cam.x) * cam.scale, y: (t.y - cam.y) * cam.scale, w: t.w * cam.scale, h: t.h * cam.scale } });
    scrollSinceOpen = 0;
    hideHint();
    setOpenUI(index);
    wake();
  };
  const close = () => {
    if(opened.index < 0 || opened.target === 0) return;
    opened.target = 0;
    setOpenUI(null);
    wake();
  };

  const local = e => {
    const b = el.getBoundingClientRect();
    return { x: e.clientX - b.left - b.width / 2, y: e.clientY - b.top - b.height / 2 };
  };
  const onDown = e => {
    if(opened.target === 1) return;
    const p = local(e);
    drag = { x: p.x, y: p.y, moved: 0, id: e.pointerId };      // only to tell a click from a swipe
    wake();
  };
  const onMove = e => {
    const p = local(e);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.mouse = e.pointerType === 'mouse';
    glow.move(e);
    if(drag && e.pointerId === drag.id){
      drag.moved += Math.hypot(p.x - drag.x, p.y - drag.y);
      drag.x = p.x; drag.y = p.y;
    }
    wake();
  };
  const onUp = e => {
    if(!drag || e.pointerId !== drag.id){
      if(opened.target === 1) close();
      return;
    }
    const wasClick = drag.moved < 6;
    drag = null;
    if(wasClick){
      const p = local(e);
      const f = toField(p.x, p.y);
      const cell = cellAt(f.x, f.y);
      if(cell){ keyOpener = null; openCell(cell.i); }
    }
    wake();
  };
  // On touch the browser takes over vertical swipes to scroll the page: let go, no click.
  const onCancel = e => { if(drag && e.pointerId === drag.id) drag = null; wake(); };
  const onLeave = () => { pointer.inside = false; glow.leave(); wake(); };
  // Page scroll slides the strip; scrolling away from an open photo closes it.
  let lastScrollY = window.scrollY, scrollSinceOpen = 0;
  const onScroll = () => {
    const y = window.scrollY, d = y - lastScrollY;
    lastScrollY = y;
    if(opened.target === 1){ scrollSinceOpen += Math.abs(d); if(scrollSinceOpen > 80) close(); }
    aim();
    if(progress() > 0.02) hideHint();
    const r = section.getBoundingClientRect();
    if(r.bottom < 0 || r.top > window.innerHeight) return;
    wake();
  };
  const onResize = () => { measure(); aim(); wake(); };
  const onKey = e => { if(e.key === 'Escape') close(); };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onCancel);
  el.addEventListener('pointerleave', onLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onResize);
  window.addEventListener('keydown', onKey);
  ui.close.addEventListener('click', close);

  engine = {
    // From the keyboard list: scroll its column to the middle of the strip, then open it.
    open: index => {
      if(wrap && anchor && strip.travel > 0){
        const p = Math.max(0, Math.min(1, (tiles[index].x - view.w / 2) / strip.travel));
        window.scrollTo(0, Math.round(anchor.getBoundingClientRect().top + window.scrollY + p * strip.travel));
        aim(); cam.x = strip.target;
      }
      openCell(index);
    },
    stop: () => {
      cancelAnimationFrame(raf);
      io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', wake);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', onResize);
      window.removeEventListener('keydown', onKey);
      ui.close.removeEventListener('click', close);
      images.forEach(img => (img.onload = null));
      [array, full].forEach(t => gl.deleteTexture(t));
      [planeBuffer, instanceBuffer].forEach(b => gl.deleteBuffer(b));
      [gridVao, focusVao].forEach(v => gl.deleteVertexArray(v));
      [grid, focus].forEach(p => gl.deleteProgram(p.program));
    },
  };
  resize();
}

el.addEventListener('webglcontextlost', e => e.preventDefault());
el.addEventListener('webglcontextrestored', () => { if(engine) engine.stop(); setOpenUI(null); start(); });
start();
})();
