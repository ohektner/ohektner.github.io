/* Owen Hektner portfolio: motion and interaction.
   Order: intro -> hero aurora (WebGL) -> small UI bits -> (only with the motion libraries and no reduced motion)
   smooth scroll, reveals, the path through "How an AI project ran", and the projects ring. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hero = $('#hero'), slot = $('#slot'), header = $('.site-header');
  let lenis = null;

  /* ---------------- Intro (first visit in a session) ---------------- */
  const intro = $('#intro');
  $('#intro-name').innerHTML = [...'Owen Hektner'].map((c, i) => c === ' ' ? '<span>&nbsp;</span>' : `<span><i style="--i:${i}">${c}</i></span>`).join('');
  let buildStart = performance.now();
  let seen = null; try { seen = sessionStorage.getItem('intro'); } catch {}
  // the curtain plays on desktop only; on phones the name shows straight away
  if (!reduce && !seen && matchMedia('(min-width: 821px)').matches) {
    try { sessionStorage.setItem('intro', '1'); } catch {}
    document.documentElement.style.setProperty('--intro-delay', '1000ms');
    $$('.hero-copy > *').forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    intro.classList.add('run');
    buildStart = performance.now() + 1100;
    setTimeout(() => intro.classList.remove('run'), 2000);
  }

  /* ---------------- Hero: slow aurora, brightens softly under the cursor ---------------- */
  const cv = $('#aurora');
  const G = { w: 0, h: 0, cx: 0, cy: 0, d: 1 };
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, a: 0 };
  let calm = 1;
  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 u_res; uniform float u_time; uniform vec2 u_ptr; uniform float u_ptrA; uniform float u_calm; uniform float u_build; uniform vec2 u_focus;
  out vec4 o;
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*f*(f*(f*6.-15.)+10.);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
  float fbm(vec2 p){ float v=0., a=.5; mat2 r=mat2(.8,.6,-.6,.8); for(int i=0;i<5;i++){ v+=a*noise(p); p=r*p*2.02+1.7; a*=.5; } return v; }
  const vec3 INK = vec3(.098,.106,.122);
  const vec3 TEAL = vec3(.373,.827,.741);
  const vec3 LAV = vec3(.722,.651,.941);
  const vec3 DEEP = vec3(.059,.212,.196);
  void main(){
    float S = u_res.y;
    float e = smoothstep(0., 1., u_build);
    vec2 p = gl_FragCoord.xy / S * 1.5;
    float t = u_time * .055;
    vec2 m = (gl_FragCoord.xy - u_ptr) / S;
    float spot = u_ptrA * exp(-dot(m,m)*5.);
    vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2,1.3) - t));
    vec2 r = vec2(fbm(p + 3.*q + vec2(1.7,9.2) + t*1.3), fbm(p + 3.*q + vec2(8.3,2.8) - t));
    float f = fbm(p + 2.6*r);
    vec2 fu = (gl_FragCoord.xy - u_focus) / S;
    float focus = exp(-dot(fu,fu)*1.6);
    float k = e * mix(.6, 1., u_calm) * (.45 + .55*focus) * (1. + spot * .9);
    vec3 c = INK;
    c = mix(c, DEEP*1.4, smoothstep(.25, .62, f) * k);
    c = mix(c, TEAL*.9, smoothstep(.56, .92, f) * .85 * k);
    c = mix(c, LAV*.85, smoothstep(.55, 1.05, r.x) * .45 * k);
    c += TEAL * spot * .07 * e;
    c += (hash(gl_FragCoord.xy + fract(u_time)) - .5) / 255.;
    o = vec4(c, 1.);
  }`;
  let gl = null, prog = null, U = {};
  try { gl = cv.getContext('webgl2', { antialias: false }); } catch {}
  // No graphics card (software rendering)? Skip the shader entirely; the CSS gradient behind the canvas stands in.
  if (gl) {
    try {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      const name = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
      if (/swiftshader|llvmpipe|software|basic render/i.test(String(name))) gl = null;
    } catch {}
  }
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const v = sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a,0.,1.); }'), f = sh(gl.FRAGMENT_SHADER, FRAG);
    if (v && f) {
      prog = gl.createProgram(); gl.attachShader(prog, v); gl.attachShader(prog, f); gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) prog = null;
    }
    if (prog) {
      ['u_res', 'u_time', 'u_ptr', 'u_ptrA', 'u_calm', 'u_build', 'u_focus'].forEach(n => U[n] = gl.getUniformLocation(prog, n));
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    }
  }
  if (!prog) cv.hidden = true;   // the CSS gradient behind it stays as the hero background
  const softGL = false;
  function sizeHero() {
    const h = hero.getBoundingClientRect(), s = slot.getBoundingClientRect();
    G.w = h.width; G.h = h.height; G.cx = s.left - h.left + s.width / 2; G.cy = s.top - h.top + s.height / 2;
    if (!ptr.on) { ptr.x = ptr.tx = G.cx; ptr.y = ptr.ty = G.cy; }
    if (!prog) return;
    G.d = Math.min(devicePixelRatio || 1, .5);   // a soft glow: half resolution is invisible and keeps the GPU cool
    cv.width = Math.round(G.w * G.d); cv.height = Math.round(G.h * G.d);
    gl.viewport(0, 0, cv.width, cv.height);
  }
  function drawHero(t, build) {
    if (!prog) return;
    const d = G.d; gl.useProgram(prog);
    gl.uniform2f(U.u_res, cv.width, cv.height); gl.uniform1f(U.u_time, t);
    gl.uniform2f(U.u_ptr, ptr.x * d, (G.h - ptr.y) * d); gl.uniform1f(U.u_ptrA, ptr.a);
    gl.uniform1f(U.u_calm, calm); gl.uniform1f(U.u_build, build);
    gl.uniform2f(U.u_focus, G.cx * d, (G.h - G.cy) * d);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  sizeHero();
  hero.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || reduce) return; const r = hero.getBoundingClientRect(); ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top; ptr.on = 1; }, { passive: true });
  hero.addEventListener('pointerleave', () => { ptr.on = 0; });
  let heroVisible = true;
  const t0 = performance.now();
  function heroFrame(now) {
    if (heroVisible && !document.hidden) {
      ptr.x += (ptr.tx - ptr.x) * .09; ptr.y += (ptr.ty - ptr.y) * .09; ptr.a += (ptr.on - ptr.a) * .05;
      if (!lenis) calm = 1 - clamp(scrollY / Math.max(G.h * .8, 1), 0, 1);
      const b = clamp((now - buildStart) / 1600, 0, 1);
      drawHero((now - t0) / 1000 + 4, 1 - Math.pow(1 - b, 3));
    }
    requestAnimationFrame(heroFrame);
  }
  if (prog) {
    // start after the page has loaded, and fade the canvas in over the CSS gradient
    cv.style.opacity = '0'; cv.style.transition = 'opacity 1.2s ease';
    const start = () => {
      sizeHero();
      if (reduce || softGL) { drawHero(6, 1); cv.style.opacity = '1'; return; }
      buildStart = Math.max(buildStart, performance.now());
      new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }).observe(hero);
      requestAnimationFrame(heroFrame);
      requestAnimationFrame(() => { cv.style.opacity = '1'; });
    };
    const later = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 300));
    document.readyState === 'complete' ? later() : addEventListener('load', later, { once: true });
  }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeHero(); if (reduce || softGL) drawHero(6, 1); }, 150); });

  /* ---------------- Copy email ---------------- */
  $('#copy-email').addEventListener('click', (ev) => {
    const btn = ev.currentTarget, label = btn.querySelector('span'), text = $('#email-text');
    const done = () => { btn.classList.add('done'); label.textContent = 'Copied'; setTimeout(() => { btn.classList.remove('done'); label.textContent = 'Copy'; }, 1800); };
    const select = () => { const r = document.createRange(); r.selectNodeContents(text); const s = getSelection(); s.removeAllRanges(); s.addRange(r); label.textContent = 'Selected'; };
    try { navigator.clipboard.writeText(text.textContent).then(done, select); } catch { select(); }
  });

  /* ---------------- Header: frosted after the hero, dark over the dark band, tucks on the way down ---------------- */
  const proc = $('#process');
  let lastY = 0;
  function headerState() {
    const y = scrollY, pastHero = y > hero.offsetHeight - 70;
    const pr = proc.getBoundingClientRect(), overDark = pr.top < 68 && pr.bottom > 68;
    header.classList.toggle('is-light', pastHero && !overDark);
    header.classList.toggle('is-dark', pastHero && overDark);
    header.classList.toggle('tuck', y > lastY && y > 320 && !header.contains(document.activeElement));
    lastY = y;
  }
  addEventListener('scroll', headerState, { passive: true });
  headerState();

  /* ---------------- "How it's built" pop-up ---------------- */
  const moreDlg = $('#tdaz-more');
  $('#tdaz-more-open').addEventListener('click', () => { if (lenis) lenis.stop(); moreDlg.showModal(); });
  $('#tdaz-more-close').addEventListener('click', () => moreDlg.close());
  moreDlg.addEventListener('click', (e) => { if (e.target === moreDlg) moreDlg.close(); });
  moreDlg.addEventListener('close', () => { if (lenis) lenis.start(); });

  /* ================= Motion: the libraries load just after the page appears, so they never hold up first paint ================= */
  if (reduce) return;
  const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const loadMotion = () => loadScript('vendor/gsap.min.js')
    .then(() => Promise.all([loadScript('vendor/ScrollTrigger.min.js'), loadScript('vendor/lenis.min.js')]))
    .then(initMotion)
    .catch(() => { /* without the libraries the page simply stays still, fully readable */ });
  const whenIdle = () => ('requestIdleCallback' in window ? requestIdleCallback(loadMotion, { timeout: 800 }) : setTimeout(loadMotion, 200));
  document.readyState === 'complete' ? whenIdle() : addEventListener('load', whenIdle, { once: true });

  function initMotion() {
  if (!window.gsap || !window.ScrollTrigger || !window.Lenis) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add('motion');

  lenis = new Lenis({ lerp: .1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href'), el = id.length > 1 && document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: id === '#hero' ? 0 : -10, duration: 1.3 });
    if (id !== '#hero') el.setAttribute('tabindex', '-1'), el.focus({ preventScroll: true });
  }));

  // hero: the glow dims a little and the copy lifts away as you leave
  ScrollTrigger.create({ trigger: hero, start: 'top top', end: '80% top', scrub: true, onUpdate: s => { calm = 1 - s.progress; } });
  gsap.to('.hero-copy', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });

  // headlines slide up word by word from behind a mask
  $$('.split').forEach((h) => {
    const label = h.textContent.trim();
    h.setAttribute('aria-label', label);
    h.innerHTML = label.split(/\s+/).map(w => `<span class="wl" aria-hidden="true"><span class="wi">${w}</span></span>`).join(' ');
    gsap.from($$('.wi', h), { yPercent: 115, duration: 1, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
  });
  $$('.rise').forEach((el) => gsap.from(el, { y: 44, opacity: 0, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

  // portrait opens from a slit and drifts slower than the page
  gsap.fromTo('#portrait-frame', { clipPath: 'inset(46% 0% 46% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '#portrait-frame', start: 'top 88%', end: 'top 30%', scrub: true } });
  gsap.fromTo('#portrait', { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '#portrait-frame', start: 'top bottom', end: 'bottom top', scrub: true } });

  // results: numbers count up, bars grow to scale
  $$('.count').forEach((el) => {
    const to = +el.dataset.to, obj = { v: 0 };
    el.textContent = '0';
    gsap.to(obj, { v: to, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' }, onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('en-US'); } });
  });
  $$('.bar').forEach((b) => gsap.from(b, { scaleX: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: b, start: 'top 90%' } }));

  // experience: the line draws down and each dot lights as you pass it
  gsap.fromTo('#tl-line', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#timeline', start: 'top 70%', end: 'bottom 60%', scrub: true } });
  $$('.job').forEach((j) => ScrollTrigger.create({ trigger: j, start: 'top 62%', onEnter: () => j.classList.add('lit'), onLeaveBack: () => j.classList.remove('lit') }));

  // buttons lean toward the cursor
  if (fine) $$('.magnetic').forEach((b) => {
    const xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3.out' }), yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3.out' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .28); yTo((e.clientY - r.top - r.height / 2) * .4); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

  const desk = matchMedia('(min-width: 900px)');
  const ringMQ = matchMedia('(min-width: 900px) and (min-height: 720px)');

  /* ---------------- The path: a line snakes down and each step lights up when it arrives ---------------- */
  const pcards = $$('.pcard'), box = $('#pcards'), svg = $('#ppath');
  const ghost = $('path.ghost', svg), draw = $('path.draw', svg);
  let pathCtx = null, pathDots = [];
  function layoutPath() {
    const W = box.clientWidth, H = box.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pts = [[W / 2, 0]];
    pcards.forEach((c, i) => pts.push([W / 2 + (i % 2 ? -34 : 34), c.offsetTop + c.offsetHeight / 2]));
    pts.push([W / 2, H]);
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], my = (y1 - y0) / 2; d += ` C ${x0} ${y0 + my}, ${x1} ${y1 - my}, ${x1} ${y1}`; }
    ghost.setAttribute('d', d); draw.setAttribute('d', d);
    const L = draw.getTotalLength(); draw.style.strokeDasharray = L; draw.dataset.len = L;
    const lit = pathDots.map(c => c.classList.contains('lit'));
    pathDots.forEach(c => c.remove());
    pathDots = pts.slice(1, -1).map(([x, y], i) => {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', 6); if (lit[i]) c.classList.add('lit');
      svg.appendChild(c); return c;
    });
  }
  function buildPath() {
    if (!desk.matches) {
      pathCtx = gsap.context(() => pcards.forEach((c) => gsap.from(c, { x: -16, opacity: 0, duration: .9, ease: 'expo.out', scrollTrigger: { trigger: c, start: 'top 88%' } })));
      return;
    }
    layoutPath();
    ScrollTrigger.addEventListener('refreshInit', layoutPath);
    pathCtx = gsap.context(() => {
      ScrollTrigger.create({ trigger: '#process', start: 'top bottom', onEnter: () => box.classList.add('path-on'), onLeaveBack: () => box.classList.remove('path-on'), onRefresh: s => box.classList.toggle('path-on', s.progress > 0) });
      ScrollTrigger.create({ trigger: box, start: 'top 72%', end: 'bottom 72%', scrub: true, onUpdate: s => { draw.style.strokeDashoffset = (+draw.dataset.len) * (1 - s.progress); } });
      pcards.forEach((c, i) => {
        const on = () => { c.classList.add('lit'); pathDots[i] && pathDots[i].classList.add('lit'); };
        const off = () => { c.classList.remove('lit'); pathDots[i] && pathDots[i].classList.remove('lit'); };
        ScrollTrigger.create({ trigger: c, start: 'center 72%', onEnter: on, onLeaveBack: off, onRefresh: s => (s.progress > 0 ? on() : off()) });
      });
    });
  }
  function clearPath() {
    if (pathCtx) pathCtx.revert(); pathCtx = null;
    ScrollTrigger.removeEventListener('refreshInit', layoutPath);
    pathDots.forEach(c => c.remove()); pathDots = [];
    ghost.removeAttribute('d'); draw.removeAttribute('d'); draw.style.strokeDasharray = ''; draw.style.strokeDashoffset = '';
    pcards.forEach(c => c.classList.remove('lit')); box.classList.remove('path-on');
  }

  /* ---------------- Projects ring ----------------
     Five cards on a wheel. The page scrolls normally; once the mouse rests on the cards, one scroll gesture turns
     the wheel one project (it wraps around forever). Drag, or Previous / Next, also turn it. */
  const ring = $('#ring'), cards = $$('#ring .card'), dots = $$('#ring-dots i'), hint = $('#ring-hint');
  const N = cards.length, ANG = 360 / N;
  let ringOff = null;
  function buildRing() {
    let R = 0, cw = 820, rot = 0, target = 0, raf = 0, last = 0, drag = null, armed = false, armT, lastWheel = 0, stepAt = 0, acc = 0, front = -1, visible = true;

    const geo = () => {
      cw = Math.min(820, innerWidth * .6);
      ring.style.setProperty('--cw', cw + 'px');
      // size every card to the tallest one's content, so nothing is ever clipped
      cards.forEach(c => { c.style.height = 'auto'; });
      const tallest = Math.max(...cards.map(c => c.offsetHeight));
      const hgt = Math.ceil(Math.max(tallest, 420));
      cards.forEach(c => { c.style.height = hgt + 'px'; });
      ring.style.height = hgt + 'px';
      R = cw / 2 / Math.tan(Math.PI / N) + 70;
      cards.forEach((c, i) => { c.style.transform = `rotateY(${i * ANG}deg) translateZ(${R}px)`; });
      render(true);
    };
    function render(force) {
      ring.style.transform = `translateZ(${-R}px) rotateY(${rot}deg)`;
      const f = ((Math.round(-rot / ANG) % N) + N) % N;
      cards.forEach((c, i) => {
        const rel = Math.abs((((i * ANG + rot) % 360) + 540) % 360 - 180) / ANG;
        c.style.opacity = String(Math.max(0, 1 - rel * .42));
      });
      if (f !== front || force) {
        front = f;
        cards.forEach((c, i) => { const on = i === f; c.style.pointerEvents = on ? 'auto' : 'none'; c.inert = !on; });
        dots.forEach((d, k) => d.classList.toggle('on', k === f));
      }
    }
    const tick = (now) => {
      raf = 0;
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (!drag) rot += (target - rot) * Math.min(1, dt * 7);
      if (Math.abs(target - rot) < .01 && !drag) rot = target;
      render(false);
      if (drag || rot !== target) raf = requestAnimationFrame(tick); else last = 0;
    };
    const kick = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };
    const goStep = (dir) => { target = Math.round(target / ANG) * ANG - dir * ANG; kick(); };

    /* wheel: the page keeps scrolling until the mouse has rested on the projects for a moment. Then the ring
       expands (lit frame, "Scroll to turn") and only then does the wheel turn it. The whole projects area counts,
       side cards and buttons included; a short slip off it doesn't let go; Esc lets go until the mouse leaves. */
    const zone = $('#stack');
    const HINT_IDLE = hint ? hint.textContent : '', HINT_ON = 'Scroll to turn · move away or press Esc to scroll the page';
    let leaveT = 0, escaped = false;
    const setArmed = (on) => {
      armed = on; zone.classList.toggle('armed', on);
      on ? zone.setAttribute('data-lenis-prevent', '') : zone.removeAttribute('data-lenis-prevent');
      if (hint) { hint.classList.toggle('on', on); hint.textContent = on ? HINT_ON : HINT_IDLE; }
    };
    const gliding = () => !!lenis && (!!lenis.isScrolling || Math.abs(lenis.velocity || 0) > .5);
    const arm = () => {
      clearTimeout(armT);
      armT = setTimeout(function tryArm() {
        if (gliding()) { armT = setTimeout(tryArm, 120); return; }   // wait for the page to stop moving first
        armT = 0; setArmed(true);
      }, 220);
    };
    const onEnter = () => { clearTimeout(leaveT); leaveT = 0; if (!armed && !escaped) arm(); };
    const onHover = () => { if (!armed && !armT && !escaped) arm(); };   // any mouse movement over the projects counts as resting on them
    const onLeave = () => {
      clearTimeout(armT); armT = 0; escaped = false;
      clearTimeout(leaveT); leaveT = setTimeout(() => { leaveT = 0; setArmed(false); }, 300);
    };
    const onKey = (e) => { if (e.key === 'Escape' && armed) { clearTimeout(armT); armT = 0; escaped = true; setArmed(false); } };
    const onWheel = (e) => {
      if (!armed) { if (!escaped) arm(); return; }
      e.preventDefault();
      const now = performance.now();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      const delta = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit;
      // one project per gesture: a new step needs a short pause, or 650ms of continuous scrolling (trackpad momentum can't spin it away)
      const gap = now - lastWheel; lastWheel = now;
      if (gap > 160) acc = 0;
      acc += delta;
      const ready = gap > 160 ? now - stepAt > 120 : now - stepAt > 650;
      if (Math.abs(acc) >= 40 && ready) {
        goStep(Math.sign(acc)); stepAt = now; acc = 0;
      }
    };

    // drag with the mouse (or pen); a quick flick goes a bit further
    const onDown = (e) => {
      if (e.button !== 0 || e.pointerType === 'touch' || e.target.closest('a, button')) return;
      drag = { x: e.clientX, r0: rot, lx: e.clientX, lt: performance.now(), v: 0, moved: false };
      ring.setPointerCapture(e.pointerId); ring.classList.add('dragging'); kick();
    };
    const onMove = (e) => {
      if (!drag) return;
      const now = performance.now();
      drag.v = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
      if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true;
      rot = drag.r0 + (e.clientX - drag.x) / (cw * .5) * ANG; target = rot; kick();
    };
    const onUp = () => {
      if (!drag) return;
      const fling = clamp(drag.v * .2, -.45, .45) * ANG;
      drag = null; ring.classList.remove('dragging');
      target = Math.round((rot + fling) / ANG) * ANG; kick();
    };
    const prev = () => goStep(-1), next = () => goStep(1);
    let rt; const onResize = () => { clearTimeout(rt); rt = setTimeout(geo, 150); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); });

    geo();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(geo);
    zone.addEventListener('pointerenter', onEnter); zone.addEventListener('pointerleave', onLeave); zone.addEventListener('pointermove', onHover);
    zone.addEventListener('wheel', onWheel, { passive: false }); addEventListener('keydown', onKey);
    ring.addEventListener('pointerdown', onDown); ring.addEventListener('pointermove', onMove);
    ring.addEventListener('pointerup', onUp); ring.addEventListener('pointercancel', onUp);
    $('#ring-prev').addEventListener('click', prev); $('#ring-next').addEventListener('click', next);
    addEventListener('resize', onResize); io.observe(ring);

    ringOff = () => {
      cancelAnimationFrame(raf); clearTimeout(armT); clearTimeout(leaveT); clearTimeout(rt); setArmed(false); io.disconnect();
      zone.removeEventListener('pointerenter', onEnter); zone.removeEventListener('pointerleave', onLeave); zone.removeEventListener('pointermove', onHover);
      zone.removeEventListener('wheel', onWheel); removeEventListener('keydown', onKey);
      ring.removeEventListener('pointerdown', onDown); ring.removeEventListener('pointermove', onMove);
      ring.removeEventListener('pointerup', onUp); ring.removeEventListener('pointercancel', onUp);
      $('#ring-prev').removeEventListener('click', prev); $('#ring-next').removeEventListener('click', next);
      removeEventListener('resize', onResize);
      ring.style.transform = ''; ring.style.height = ''; ring.style.removeProperty('--cw');
      cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; c.style.pointerEvents = ''; c.style.height = ''; c.inert = false; });
      ringOff = null;
    };
  }

  function setup() {
    clearPath(); buildPath();
    if (ringOff) ringOff();
    if (ringMQ.matches) buildRing();
    ScrollTrigger.refresh();
  }
  setup();
  desk.addEventListener('change', setup);
  ringMQ.addEventListener('change', setup);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  }
})();
