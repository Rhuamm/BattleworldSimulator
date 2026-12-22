/* ===== NÚCLEO: matemática, RNG, eventos, ruído ===== */
const V3 = THREE.Vector3, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function mulberry(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (x, y) => x + f() * (y - x); f.pick = arr => arr[Math.floor(f() * arr.length)]; f.int = (x, y) => Math.floor(f.range(x, y + 1));
  return f;
}
function makeNoise(seed) {
  const h = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(h(xi, yi), h(xi + 1, yi), a), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), a), b); };
  n2.fbm = (x, y, o = 4) => { let s = 0, a = .5, t = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); t += a; x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s / t; };
  return n2;
}
const Bus = { m: {}, on(e, f) { (this.m[e] ||= []).push(f); }, emit(e, d) { for (const f of this.m[e] || []) f(d); } };

/* ===== RENDERIZADOR: cena, sombras, bloom, gradação ===== */
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, exposure: { value: 1.05 }, sat: { value: .92 }, vig: { value: .52 }, aberr: { value: 0 }, hurt: { value: 0 }, slow: { value: 0 }, tens: { value: 0 }, lift: { value: new THREE.Color(0, 0, 0) }, res: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float time,sat,vig,aberr,hurt,slow,tens;uniform vec3 lift;varying vec2 vUv;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 c=vUv-.5;float r=dot(c,c);float a=aberr+.0012+tens*.004*r*4.;vec2 o=c*a*(1.+r*6.);
   vec3 col=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b);
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   col=gl_FragColor.rgb;float l=dot(col,vec3(.299,.587,.114));
   col=mix(vec3(l),col,sat*(1.-slow*.55));col=mix(col*vec3(.9,1.,1.06),col*vec3(1.05,1.,.93),smoothstep(.05,.6,l));
   col+=lift*(1.-l)*.35;col=mix(col,vec3(l)*vec3(.62,.95,.86),slow*.35);
   col*=1.-vig*smoothstep(.08,.6,r);
   col=mix(col,vec3(.75,.05,.02),hurt*smoothstep(.1,.5,r)*.75);
   col=mix(col,vec3(1.,.28,.1),tens*smoothstep(.16,.5,r)*(.28+.12*sin(time*6.)));
   col=pow(max(col,0.),vec3(1./2.2));col+=(h(vUv+fract(time))-.5)*.03;gl_FragColor=vec4(col,1.);}`
};
const QUAL = {
  baixo: { pr: .8, bloom: false, shadow: 0, samples: 0, grass: .15, props: .7 },
  medio: { pr: 1, bloom: true, shadow: 1024, samples: 0, grass: .5, props: .9 },
  alto: { pr: 1.5, bloom: true, shadow: 2048, samples: 4, grass: 1, props: 1 },
  ultra: { pr: 2, bloom: true, shadow: 4096, samples: 4, grass: 1.6, props: 1 }
};
const GFX = {
  q: 'alto', auto: true, fpsAvg: 60, lowT: 0, scale: 1, shake: 0, bloomK: .26,
  init(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.info.autoReset = false;
    this.cam = new THREE.PerspectiveCamera(58, 1, .1, 900);
    this.scene = new THREE.Scene();
    this.build(); addEventListener('resize', () => this.resize());
  },
  build() {
    const Q = QUAL[this.q];
    this.comp?.dispose?.();
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.samples });
    this.comp = new THREE.EffectComposer(this.r, rt);
    this.rp = new THREE.RenderPass(this.scene, this.cam); this.comp.addPass(this.rp);
    this.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), this.bloomK, .5, 1.05); const hp = this.bloom.materialHighPassFilter; hp.fragmentShader = hp.fragmentShader.replace('texture2D( tDiffuse, vUv )', 'min( texture2D( tDiffuse, vUv ), vec4( 5. ) )'); /* teto: luz colada na câmera não lava a tela */ this.bloom.enabled = Q.bloom; this.comp.addPass(this.bloom);
    const old = this.fin?.uniforms; this.fin = new THREE.ShaderPass(FinalShader); if (old) for (const k of ['exposure', 'sat', 'vig']) this.fin.uniforms[k].value = old[k].value;
    this.comp.addPass(this.fin); this.resize();
  },
  setQ(q) { this.q = q; this.scale = 1; this.build(); this.r.shadowMap.enabled = !!QUAL[q].shadow; Bus.emit('quality', q); },
  resize() {
    const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, QUAL[this.q].pr) * this.scale;
    this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.comp.setPixelRatio(pr); this.comp.setSize(w, h);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = 2;
  },
  setScene(s) { this.scene = s; this.rp.scene = s; this.dirty = 2; },
  dirty: 2, frames: 0, // quadros que ainda precisam ser desenhados com a cena congelada
  render(dt, t) {
    this.frames++; const sm = this.r.shadowMap; sm.autoUpdate = this.q === 'ultra'; sm.needsUpdate = !(this.frames & 1); /* sombras em quadros alternados */ const u = this.fin.uniforms; this.r.toneMappingExposure = u.exposure.value * 1.25; u.time.value = t % 100; u.aberr.value = damp(u.aberr.value, 0, 6, dt); u.hurt.value = damp(u.hurt.value, 0, 3, dt);
    this.r.info.reset(); this.comp.render(dt); this.calls = this.r.info.render.calls; this.tris = this.r.info.render.triangles;
    if (dt > 0) this.fpsAvg = lerp(this.fpsAvg, 1 / dt, .04);
    if (this.auto && !document.hidden) { // resolução adaptativa
      this.lowT = this.fpsAvg < 34 ? this.lowT + dt : this.fpsAvg > 56 ? this.lowT - dt * .5 : 0;
      if (this.lowT > 2.5) { this.lowT = 0; if (this.scale > .62) { this.scale -= .14; this.resize(); } else if (this.q !== 'baixo') { const k = Object.keys(QUAL); this.setQ(k[k.indexOf(this.q) - 1]); } this.fpsAvg = 45; }
      if (this.lowT < -6) { this.lowT = 0; if (this.scale < 1) { this.scale = Math.min(1, this.scale + .14); this.resize(); } }
    }
  }
};

/* ===== ENTRADA: teclado, mouse, toque, controle ===== */
const Input = {
  k: {}, hit: {}, mx: 0, my: 0, stick: { x: 0, y: 0 }, locked: false, touch: matchMedia('(pointer:coarse)').matches, sens: 1, enabled: false, pad: null,
  map: { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyF: 'heavy', KeyE: 'use', KeyR: 'item', KeyQ: 'vent', KeyC: 'lock', Tab: 'tact', Digit1: 'p1', Digit2: 'p2', Digit3: 'p3', Digit4: 'p4', KeyM: 'map', KeyI: 'inv', KeyK: 'tree', KeyJ: 'dos', Escape: 'esc', Backquote: 'dev', F2: 'dev', ArrowLeft: 'cl', ArrowRight: 'cr', ArrowUp: 'cu', ArrowDown: 'cd', KeyX: 'block', KeyG: 'light' },
  press(a) { if (!this.k[a]) this.hit[a] = 1; this.k[a] = 1; }, release(a) { this.k[a] = 0; },
  init(cv) {
    addEventListener('keydown', e => { if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const a = this.map[e.code]; if (!a) return; if (a === 'tact' || a === 'dev' || (this.enabled && /jump|c[lrud]/.test(a))) e.preventDefault(); if (!e.repeat) { this.press(a); Bus.emit('key', a); } });
    addEventListener('keyup', e => { const a = this.map[e.code]; if (a) this.release(a); });
    addEventListener('blur', () => { this.k = {}; });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('mousedown', e => { if (!this.enabled || this.touch) return; if (!this.locked) this.lock(); this.press(['light', 'lock', 'block'][e.button]); });
    addEventListener('mouseup', e => this.release(['light', 'lock', 'block'][e.button]));
    addEventListener('mousemove', e => { if (this.enabled && !this.touch && (this.locked || e.target === cv)) { this.mx += clamp(e.movementX, -160, 160); this.my += clamp(e.movementY, -160, 160); } });
    document.addEventListener('pointerlockchange', () => { const was = this.locked; this.locked = document.pointerLockElement === cv; if (was && !this.locked) Bus.emit('unlock'); });
    this.cv = cv; this.initTouch();
  },
  lock() { try { const p = this.cv.requestPointerLock(); p?.catch?.(() => { }); } catch { } },
  unlock() { this.wantUnlock = true; if (this.locked) document.exitPointerLock(); },
  initTouch() {
    const L = $('#stick'), K = $('#knob'); let sid = null, ox, oy, lid = null, lx, ly;
    addEventListener('touchstart', e => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true });
    const cv = this.cv;
    cv.addEventListener('touchstart', e => { if (!this.enabled) return; e.preventDefault(); for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && sid === null) { sid = t.identifier; ox = t.clientX; oy = t.clientY; L.style.cssText = `left:${ox - 60}px;top:${oy - 60}px;bottom:auto;opacity:1`; } else if (lid === null) { lid = t.identifier; lx = t.clientX; ly = t.clientY; } } }, { passive: false });
    cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (t.identifier === sid) { let x = (t.clientX - ox) / 50, y = (t.clientY - oy) / 50; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } this.stick.x = x; this.stick.y = -y; K.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else if (t.identifier === lid) { this.mx += (t.clientX - lx) * 2.2; this.my += (t.clientY - ly) * 1.8; lx = t.clientX; ly = t.clientY; } } }, { passive: false });
    const end = e => { for (const t of e.changedTouches) { if (t.identifier === sid) { sid = null; this.stick.x = this.stick.y = 0; K.style.transform = ''; L.style.cssText = ''; } if (t.identifier === lid) lid = null; } };
    cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end);
    for (const b of document.querySelectorAll('[data-t]')) { const a = b.dataset.t; b.addEventListener('pointerdown', e => { e.preventDefault(); this.press(a); Bus.emit('key', a); }); for (const x of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(x, () => this.release(a)); }
    if (this.touch) document.body.classList.add('touch');
  },
  axis() { let x = (this.k.right ? 1 : 0) - (this.k.left ? 1 : 0) + this.stick.x, y = (this.k.up ? 1 : 0) - (this.k.down ? 1 : 0) + this.stick.y; if (this.pad) { x += this.pad.x; y += this.pad.y; } const m = Math.hypot(x, y); return m > 1 ? { x: x / m, y: y / m } : { x, y }; },
  padMap: { 0: 'jump', 1: 'dash', 2: 'light', 3: 'heavy', 4: 'block', 5: 'tact', 8: 'map', 9: 'esc', 11: 'lock', 12: 'p1', 13: 'p2', 14: 'p3', 15: 'p4', 6: 'vent', 7: 'use' }, pb: {},
  poll(dt) {
    let g; try { g = [...navigator.getGamepads()].find(p => p && p.connected); } catch { } if (!g) { this.pad = null; return; }
    const d = v => Math.abs(v) < .18 ? 0 : v; this.pad = { x: d(g.axes[0]), y: -d(g.axes[1]) }; this.mx += d(g.axes[2]) * 900 * dt; this.my += d(g.axes[3]) * 600 * dt;
    g.buttons.forEach((b, i) => { const a = this.padMap[i]; if (!a) return; if (b.pressed && !this.pb[i]) { this.press(a); Bus.emit('key', a); } if (!b.pressed && this.pb[i]) this.release(a); this.pb[i] = b.pressed; });
  },
  flush() { this.hit = {}; this.mx = this.my = 0; }
};

/* ===== ÁUDIO: efeitos e trilha 100% sintetizados ===== */
const Sound = {
  vol: .7, mus: .5, step: 0, next: 0, heat: 0, scale: [0, 2, 3, 5, 7, 8, 10], root: 38,
  boot() {
    if (this.c) { this.c.resume?.(); return; } try {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.m = c.createGain(); this.m.gain.value = this.vol; const cp = c.createDynamicsCompressor(); this.m.connect(cp); cp.connect(c.destination);
      this.mg = c.createGain(); this.mg.gain.value = this.mus * .5; this.mg.connect(this.m); this.sg = c.createGain(); this.sg.connect(this.m);
      const n = c.sampleRate * 2, ir = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
      const rv = c.createConvolver(); rv.buffer = ir; this.rv = c.createGain(); this.rv.gain.value = .35; this.rv.connect(rv); rv.connect(this.m); this.mg.connect(this.rv);
      this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const nd = this.nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.next = c.currentTime + .1;
    } catch { this.c = null; }
  },
  setVol() { if (this.c) { this.m.gain.value = this.vol; this.mg.gain.value = this.mus * .5; } },
  tone(f, d, type = 'sine', g = .2, f2, out, t0 = 0, a = .005) { const c = this.c; if (!c) return; const t = c.currentTime + t0, o = c.createOscillator(), v = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(v); v.connect(out || this.sg); o.start(t); o.stop(t + d + .05); },
  noise(d, f, g = .3, q = 1, f2, type = 'bandpass', out, t0 = 0) { const c = this.c; if (!c) return; const t = c.currentTime + t0, s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.nb; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.0005, t + d); s.connect(b); b.connect(v); v.connect(out || this.sg); s.start(t, Math.random()); s.stop(t + d + .02); },
  play(n, k = 1) {
    if (!this.c) return; const T = (...a) => this.tone(...a), N = (...a) => this.noise(...a), r = rnd(.92, 1.08);
    switch (n) {
      case 'swing': N(.16, 900 * r, .16 * k, 1.2, 2600); break;
      case 'hit': N(.12, 420 * r, .55 * k, .8, 120, 'lowpass'); T(150 * r, .14, 'square', .16 * k, 55); break;
      case 'heavy': N(.3, 600, .7 * k, .7, 60, 'lowpass'); T(95 * r, .35, 'sawtooth', .25 * k, 32); break;
      case 'metal': T(1450 * r, .25, 'triangle', .12, 900); T(2210 * r, .18, 'sine', .08); N(.05, 5000, .2); break;
      case 'parry': T(1900, .5, 'triangle', .2, 1200); T(2850, .4, 'sine', .14); N(.08, 6000, .3); T(110, .3, 'sine', .3, 50); break;
      case 'dash': N(.22, 500, .25, .8, 2400); break;
      case 'shot': T(720 * r, .18, 'sawtooth', .1 * k, 160); N(.08, 2400, .1 * k); break;
      case 'beam': T(210, .7, 'sawtooth', .16, 90); T(425, .7, 'square', .06, 170); N(.6, 1800, .2, .6, 400); break;
      case 'boom': N(1.1, 700, .9 * k, .5, 40, 'lowpass'); T(72, .9, 'sine', .6 * k, 24); break;
      case 'zap': N(.2, 3600, .3 * k, 2, 900); T(1200 * r, .15, 'square', .06, 200); break;
      case 'warp': T(200, .45, 'sine', .22, 1500); T(900, .4, 'triangle', .08, 180); break;
      case 'grav': T(60, 1.6, 'sine', .4, 30); T(300, 1.4, 'sawtooth', .05, 40); break;
      case 'buff': [0, 4, 7, 12].forEach((s, i) => T(330 * 2 ** (s / 12), .4, 'triangle', .1, 0, 0, i * .05)); break;
      case 'hurt': T(190 * r, .22, 'sawtooth', .18, 70); N(.14, 700, .3); break;
      case 'loot': [0, 7, 12, 16].forEach((s, i) => T(523 * 2 ** (s / 12), .22, 'triangle', .1, 0, 0, i * .07)); break;
      case 'level': [0, 4, 7, 12, 16, 19].forEach((s, i) => T(262 * 2 ** (s / 12), .7, 'sawtooth', .07, 0, this.rv, i * .09)); break;
      case 'hover': T(900, .03, 'sine', .018, 1050); break;
      case 'voz': T(210 * k * r, .035, 'triangle', .028, 170 * k); break;
      case 'ui': T(640, .05, 'triangle', .06, 820); break;
      case 'open': T(180, .25, 'triangle', .12, 340); N(.12, 1200, .06); break;
      case 'bad': T(160, .3, 'sawtooth', .1, 90); break;
      case 'warn': T(440, .12, 'square', .05); T(440, .12, 'square', .05, 0, 0, .17); break;
      case 'bell': [1, 2.01, 2.76, 5.4].forEach((m, i) => T(130 * m, 3 - i * .5, 'sine', .16 / (i + 1), 0, this.rv)); break;
      case 'jump': N(.12, 700, .12, .8, 1500); break;
      case 'step': N(.05, 260 * r, .07 * k, .8, 120, 'lowpass'); break;
    }
  },
  tick() { // trilha generativa em camadas; "heat" (0..1) acompanha o combate
    const c = this.c; if (!c || c.state !== 'running') return; if (this.next < c.currentTime - 1) this.next = c.currentTime;
    while (this.next < c.currentTime + .2) {
      const s = this.step++, h = this.heat, d = lerp(.27, .17, h), t0 = this.next - c.currentTime, bar = Math.floor(s / 16), sc = this.scale, deg = [0, 5, 3, 4, 0, 2, 5, 6][bar % 8], N = (i, o = 0) => 440 * 2 ** ((this.root + sc[((deg + i) % 7 + 7) % 7] + 12 * (Math.floor((deg + i) / 7) + o) - 69) / 12);
      if (s % 16 === 0) { [0, 2, 4].forEach((i, j) => { this.tone(N(i, 1), d * 17, 'sawtooth', .022, 0, this.lp(), t0, 1.2); this.tone(N(i, 1) * 1.006, d * 17, 'triangle', .05, 0, this.mg, t0, .9); }); this.tone(N(0, 0), d * 15, 'sine', .22, 0, this.mg, t0, .1); }
      if (h < .5 && s % 8 === 4 && hashStr(bar + ':' + s) % 3) this.tone(N(hashStr(s) % 7, 2), 1.6, 'triangle', .05, 0, this.rv, t0, .02);
      if (h > .25) { if (s % 8 === 0 || (h > .6 && s % 8 === 5)) { this.tone(85, .3, 'sine', .5 * h, 34, this.mg, t0); this.noise(.06, 900, .1 * h, 1, 200, 'lowpass', this.mg, t0); } if (s % 8 === 4) this.noise(.2, 1500, .22 * h, .8, 500, 'bandpass', this.mg, t0); if (s % 2 === 0) this.tone(N([0, 0, 2, 0, 4, 0, 1, 0][s / 2 % 8], 1), d * 1.2, 'sawtooth', .07 * h, 0, this.lp(), t0); if (h > .55) this.noise(.035, 7000, .06 * h, 1, 0, 'highpass', this.mg, t0); }
      this.next += d;
    }
  },
  lp() { if (!this._lp) { this._lp = this.c.createBiquadFilter(); this._lp.type = 'lowpass'; this._lp.connect(this.mg); } this._lp.frequency.value = 480 + this.heat * 1500; return this._lp; }
};

/* ===== FX: partículas GPU, anéis, feixes, telegrafia, rastros, números ===== */
class PSystem {
  constructor(n, additive) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.L = new Float32Array(n); this.g = new Float32Array(n); this.d = new Float32Array(n); this.s0 = new Float32Array(n);
    const G = this.geo = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); G.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); G.setAttribute('sz', new THREE.BufferAttribute(this.s, 1));
    // some ao chegar perto da câmera: colada na lente, uma faísca vira um clarão branco
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float sz;varying vec4 c;uniform float h;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);c.a*=smoothstep(.5,2.2,-m.z);gl_Position=projectionMatrix*m;gl_PointSize=min(sz*h/-m.z,220.);}', fragmentShader: `varying vec4 c;void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p)*4.;if(d>1.)discard;float a=1.-d;a*=a;gl_FragColor=vec4(c.rgb${additive ? '*1.6+vec3(a*a*.5)' : ''},c.a*a);}` });
    this.o = new THREE.Points(G, this.mat); this.o.frustumCulled = false; this.o.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, r, g, b, a, sz, life, grav, drag) { this.until = Math.max(this.until || 0, life + .1); const i = this.i; this.i = (i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([r, g, b, a], i * 4); this.d[i] = drag; this.g[i] = grav; this.s0[i] = this.s[i] = sz; this.l[i] = this.L[i] = life; this.aa ||= new Float32Array(this.n); this.aa[i] = a; }
  update(dt) { if (!(this.until > 0)) return; this.until -= dt; const { p, v, c, l, L, g, d, s, s0, n } = this; for (let i = 0; i < n; i++) { if (l[i] <= 0) continue; l[i] -= dt; if (l[i] <= 0) { s[i] = 0; c[i * 4 + 3] = 0; continue; } const j = i * 3, k = Math.exp(-d[i] * dt), t = l[i] / L[i]; v[j] *= k; v[j + 1] = v[j + 1] * k - g[i] * dt; v[j + 2] *= k; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; c[i * 4 + 3] = this.aa[i] * Math.min(1, t * 2); s[i] = s0[i] * (.4 + .6 * t); } for (const k in this.geo.attributes) this.geo.attributes[k].needsUpdate = true; }
}
const _c = new THREE.Color(), _v = new V3(), _v2 = new V3(), _v3 = new V3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
const FX = {
  live: [], texts: [],
  attach(scene) { this.scene = scene; this.live = []; this.add = new PSystem(3600, true); this.dust = new PSystem(700, false); scene.add(this.add.o, this.dust.o); this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffffff, 0, 16, 1.6); scene.add(l); return l; }); this.li = 0; this.clearTexts(); },
  emit(pos, n, o = {}) {
    const S = o.dust ? this.dust : this.add; _c.set(o.color ?? 0xffffff); const sp = o.speed ?? 4, sz = o.size ?? .22, lf = o.life ?? .6;
    for (let i = 0; i < n; i++) { let x = rnd(-1, 1), y = rnd(-1, 1), z = rnd(-1, 1); const m = Math.hypot(x, y, z) || 1, k = sp * rnd(.3, 1) / m; x *= k; y *= k; z *= k; if (o.dir) { x = x * (o.spread ?? .4) + o.dir.x * sp; y = y * (o.spread ?? .4) + o.dir.y * sp; z = z * (o.spread ?? .4) + o.dir.z * sp; } if (o.up) y = Math.abs(y) + o.up; const R = o.rad ?? 0; S.add(pos.x + rnd(-R, R), pos.y + rnd(-R, R) * (o.ry ?? 1), pos.z + rnd(-R, R), x, y, z, _c.r, _c.g, _c.b, o.alpha ?? 1, sz * rnd(.5, 1.3), lf * rnd(.6, 1.2), o.grav ?? 0, o.drag ?? 2); }
  },
  light(pos, color, i = 30, d = .3) { const l = this.lights[this.li = (this.li + 1) % 3]; l.color.set(color); l.position.copy(pos); l.position.y += .6; l.userData = { i, d, t: d }; },
  mesh(m, life, fn) { this.scene.add(m); const e = { m, t: 0, life, fn }; this.live.push(e); fn?.(m, 0, 0); return e; },
  kill(e) { e.t = e.life; },
  ring(pos, r, color, life = .5, thick = .12) { const m = new THREE.Mesh(G.ring, new THREE.MeshBasicMaterial({ fog: false, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 })); m.position.copy(pos); m.position.y += .12; m.rotation.x = -Math.PI / 2; this.mesh(m, life, (m, k) => { m.scale.setScalar(.2 + r * (1 - (1 - k) ** 3)); m.material.opacity = (1 - k) * .9; }); },
  dome(pos, r, color, life = .5) { const m = new THREE.Mesh(G.sph, new THREE.MeshBasicMaterial({ fog: false, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: 2 })); m.position.copy(pos); this.mesh(m, life, (m, k) => { m.scale.setScalar(r * (.15 + .85 * (1 - (1 - k) ** 3))); m.material.opacity = (1 - k) ** 2 * .5; }); },
  beam(a, b, color, w = .16, life = .35) { const g = new THREE.Group(), L = a.distanceTo(b); for (const [k, col, o] of [[1, color, .55], [.4, 0xffffff, 1]]) { const c = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ fog: false, color: col, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })); c.scale.set(w * k, L, w * k); g.add(c); } g.position.copy(a).lerp(b, .5); g.quaternion.setFromUnitVectors(_v3.set(0, 1, 0), _v.copy(b).sub(a).normalize()); return this.mesh(g, life, (g, k) => { g.scale.set(1 - k * .8, 1, 1 - k * .8); g.children.forEach((c, i) => c.material.opacity = (1 - k) * (i ? 1 : .6)); }); },
  bolt(a, b, color = 0x9fe8ff, life = .28) { const n = 9, pts = []; for (let i = 0; i <= n; i++) { const p = new V3().lerpVectors(a, b, i / n); if (i && i < n) p.add(_v.set(rnd(-.4, .4), rnd(-.4, .4), rnd(-.4, .4))); pts.push(p); } for (let i = 0; i < n; i++) this.beam(pts[i], pts[i + 1], color, .09, life); },
  tele(pos, r, time, color = 0xff4a2e, shape = 'circle', yaw = 0, len = 1) { // aviso de ataque no chão
    const g = new THREE.Group(), mk = (geo, o) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ fog: false, color, transparent: true, opacity: o, depthWrite: false, side: 2 })); m.rotation.x = -Math.PI / 2; g.add(m); return m; };
    g.position.copy(pos); g.position.y += .16; let f; if (shape === 'circle') { mk(G.edge, .95).scale.setScalar(r); f = mk(G.disc, .2); } else { const e = mk(G.lane, .14); e.scale.set(r, len, 1); f = mk(G.lane, .24); g.rotation.y = yaw; } return this.mesh(g, time, (g, k) => { if (shape === 'circle') f.scale.setScalar(Math.max(.01, r * k)); else f.scale.set(r, Math.max(.01, len * k), 1); });
  },
  pool: [], text(pos, s, cls = '') { const el = this.pool.pop() || $('#dmg').appendChild(document.createElement('b')); el.className = 'dmg ' + cls; el.textContent = s; el.style.opacity = 0; this.texts.push({ el, p: pos.clone().add(_v.set(rnd(-.4, .4), rnd(.1, .5), rnd(-.4, .4))), t: 0, dx: rnd(-34, 34), big: /crit|weak|heal/.test(cls) ? 1.5 : 1 }); if (this.texts.length > 40) this.drop(0); },
  drop(i) { const [t] = this.texts.splice(i, 1); t.el.style.opacity = 0; this.pool.push(t.el); },
  clearTexts() { while (this.texts.length) this.drop(0); },
  update(dt, cam) {
    this.add.mat.uniforms.h.value = this.dust.mat.uniforms.h.value = GFX.r.domElement.height * .9; this.add.update(dt); this.dust.update(dt);
    for (const l of this.lights) { const u = l.userData; if (u.t > 0) { u.t -= dt; l.intensity = u.i * Math.max(0, u.t / u.d); } }
    for (let i = this.live.length; i--;) { const e = this.live[i]; e.t += dt; if (e.t >= e.life) { this.scene.remove(e.m); e.m.traverse(o => o.material?.dispose?.()); this.live.splice(i, 1); e.done?.(); } else e.fn?.(e.m, e.t / e.life, dt); }
    for (let i = this.texts.length; i--;) { const t = this.texts[i]; t.t += dt; if (t.t > .95) { this.drop(i); continue; } _v.copy(t.p); _v.y += t.t * 1.3; _v.project(cam); const q = t.t / .95, arc = Math.sin(Math.min(1, q * 1.5) * Math.PI) * 16, pop = q < .1 ? .5 + q * 9 * t.big * .6 : 1 + Math.max(0, .3 - q) * t.big; t.el.style.transform = `translate(${(_v.x + 1) * innerWidth / 2 + t.dx * q}px,${(1 - _v.y) * innerHeight / 2 - arc}px) translate(-50%,-50%) scale(${pop.toFixed(3)})`; t.el.style.opacity = _v.z > 1 ? 0 : Math.min(1, (.95 - t.t) * 3); }
  }
};
const G = { ring: new THREE.RingGeometry(.78, 1, 56), edge: new THREE.RingGeometry(.95, 1, 56), disc: new THREE.CircleGeometry(1, 48), sph: new THREE.SphereGeometry(1, 28, 18), cyl: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), lane: new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0), ico: new THREE.IcosahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0) };
class Trail {
  constructor(color, n = 14) { this.n = n; this.pts = []; const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); this.color = new THREE.Color(color); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: 2 })); this.m.frustumCulled = false; }
  push(a, b, on) { if (on) this.pts.unshift([a.clone(), b.clone()]); else this.pts.pop(); if (this.pts.length > this.n) this.pts.pop(); const P = this.geo.attributes.position.array, C = this.geo.attributes.color.array, L = this.pts.length; this.m.visible = L > 1; for (let i = 0; i < this.n; i++) { const p = this.pts[Math.min(i, L - 1)]; if (!p) break; const f = L > 1 ? Math.max(0, 1 - i / (L - 1)) ** 1.5 : 0; p[0].toArray(P, i * 6); p[1].toArray(P, i * 6 + 3); for (let k = 0; k < 2; k++) { C[i * 6 + k * 3] = this.color.r * f * (k ? 1.4 : .3); C[i * 6 + k * 3 + 1] = this.color.g * f * (k ? 1.4 : .3); C[i * 6 + k * 3 + 2] = this.color.b * f * (k ? 1.4 : .3); } } this.geo.attributes.position.needsUpdate = this.geo.attributes.color.needsUpdate = true; }
}
