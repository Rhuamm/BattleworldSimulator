/* ===== CENA: progresso da história, digitação, transições e resposta visual =====
   Só apresentação. Nada aqui altera regras, estado da campanha (S) ou salvamento. */
const calmo = matchMedia('(prefers-reduced-motion:reduce)');

/* ---- em que ponto da história o jogador está ---- */
const Story = {
  acts: [['Prólogo', 'O xerife espera'], ['Ato I', 'Dois fragmentos'], ['Ato II', 'Além do Escudo'], ['Ato III', 'Sob a estátua'], ['Ato IV', 'O trono de Doom'], ['Epílogo', 'O mundo depois']],
  at() { return clamp(S.ended ? 5 : S.act, 0, 5); },
  name(i = this.at()) { return i === 4 && S.pact === 'doom' ? 'A correção do titã' : this.acts[i][1]; },
  /* metas contáveis do momento: [rótulo, feito, total] */
  steps() {
    const a = this.at(), d = S.dom[S.domain], o = [];
    if (a === 1 || a === 2) { const m = a * 2; o.push(['Fragmentos', Math.min(S.frags.length, m), m]); }
    if ((a === 1 || a === 2) && DOM[S.domain].boss && !d.boss) { const n = Math.min(3, Object.keys(d.camps).length); o.push(Game.boss ? ['Barão em combate', 0, 0] : Sim.gate(S.domain) ? ['Portão do barão aberto', 0, 0] : ['Acampamentos', n, 3]); }
    return o;
  },
  pips(n, m) { return `<span class="pips" aria-label="${n} de ${m}">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; },
  goal() { const [t, x] = Sim.goal(); return `<em>${this.acts[this.at()][0]}</em><b>${t}</b><span>${esc(x)}</span>${this.steps().map(([l, n, m]) => `<div class="stp">${l}${m ? this.pips(n, m) : ''}</div>`).join('')}`; },
  /* linha do tempo dos atos, usada no mapa e no dossiê */
  track() { const a = this.at(); return `<ol class="trk" aria-label="Progresso da história">${this.acts.map(([r], i) => `<li class="${i < a ? 'ok' : i === a ? 'on' : ''}"${i === a ? ' aria-current="step"' : ''}><i></i><b>${r}</b><small>${i <= a ? this.name(i) : 'Ainda por vir'}</small></li>`).join('')}</ol>`; }
};

/* ---- quem fala: separa narração de fala e descobre o dono de cada fala ---- */
const Fala = {
  nomes: { Strange: 'strange', Reed: 'reed', Thanos: 'thanos', Doom: 'doom', Susan: 'sue', Sue: 'sue', Valeria: 'valeria', Franklin: 'franklin', Ben: 'ben', Jane: 'jane', Carol: 'carol', "T'Challa": 'panther', Sinistro: 'sinister', Hyperion: 'hyperion', Owen: 'molecule', Reece: 'molecule' },
  verbos: 'diz|responde|pergunta|murmura|ri|sussurra|completa|insiste|avisa|grita|explica|continua|admite|corrige|repete',
  /* só troca de dono quando o texto diz com todas as letras: "...", diz Fulano */
  dono(depois) { if (/^,? diz a máscara/.test(depois)) return 'doom'; const m = depois.match(new RegExp(`^[,.]?\\s*(?:${this.verbos})\\s+(?:[A-ZÀ-Ý][\\wÀ-ÿ']*\\s+)?([A-ZÀ-Ý][\\wÀ-ÿ']*)`)); const k = m && this.nomes[m[1]]; return k && NPC[k] ? k : null; },
  partes(p) { const o = []; let i = 0; for (const m of p.matchAll(/"[^"]+"/g)) { if (m.index > i) o.push({ x: p.slice(i, m.index) }); i = m.index + m[0].length; o.push({ x: m[0], q: 1, s: this.dono(p.slice(i)) }); } if (i < p.length) o.push({ x: p.slice(i) }); return o; }
};

/* ---- digitação: revela o texto sem refazer o layout (o resto fica invisível no lugar) ---- */
const Typer = {
  on: false, vel: calmo.matches ? 0 : 1, cps: [0, 52, 120], runs: [], lockT: 0,
  start(box, text, o) {
    this.o = o; this.runs = []; this.i = this.n = this.acc = this.cnt = 0; box.textContent = '';
    for (const p of text.split('\n\n')) { const e = document.createElement('p'); for (const r of Fala.partes(p)) { const s = document.createElement('span'), a = document.createTextNode(''), h = document.createElement('i'); if (r.q) s.className = 'q'; h.className = 'hd'; h.textContent = r.x; s.append(a, h); e.append(s); this.runs.push({ ...r, e: s, a, h }); } box.append(e); }
    this.on = true; if (!this.cps[this.vel]) this.finish(); else this.voz();
  },
  voz() { const r = this.runs[this.i]; if (r) this.o.speak?.(!!r.q, r.s); },
  put(r, n) { r.a.data = r.x.slice(0, n); r.h.textContent = r.x.slice(n); },
  update(dt) {
    if (!this.on) return; this.acc += dt * this.cps[this.vel];
    while (this.acc >= 1) {
      const r = this.runs[this.i]; if (!r) return this.finish(); const c = r.x[this.n++]; this.acc -= 1; if (/[.!?]/.test(c)) this.acc -= 9; else if (/[,;:]/.test(c)) this.acc -= 4;
      if (r.q && /\S/.test(c) && this.cnt++ % 3 === 0) Sound.play('voz', this.o.tom || 1);
      if (this.n >= r.x.length) { this.put(r, this.n); this.i++; this.n = 0; if (this.i >= this.runs.length) return this.finish(); this.voz(); }
    }
    if (this.n) this.put(this.runs[this.i], this.n);
  },
  /* a trava curta evita que a mesma tecla que pula o texto já escolha uma resposta */
  finish() { if (!this.on) return; this.on = false; for (const r of this.runs) this.put(r, r.x.length); this.lockT = performance.now() + 220; this.o.done?.(); },
  stop() { this.on = false; this.runs = []; }
};

/* ---- transições: duas placas se fecham e a costura brilha entre elas ---- */
const Trans = {
  busy: true, T: 300, // ocupado até a primeira tela abrir
  shut(cls) { const e = $('#load'); if (this.busy) { clearTimeout(this.h); e.hidden = false; e.className = cls || ''; return; } clearTimeout(this.h); e.hidden = false; e.className = 'out ' + (cls || ''); void e.offsetWidth; e.classList.remove('out'); this.busy = true; },
  open() { const e = $('#load'); e.classList.add('out'); this.busy = false; clearTimeout(this.h); this.h = setTimeout(() => e.hidden = true, 620); },
  /* fecha, troca de cena atrás das placas e abre */
  go(fn) { if (this.busy) return; this.shut('so'); setTimeout(() => { try { fn(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => { if ($('#load').classList.contains('so')) this.open(); })); } }, this.T); }
};

/* ---- resposta visual a dano, cura, escolha, recarga e toque ---- */
const Juice = {
  kick(e, c) { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); },
  spawn(cls, css, ms) { const e = document.createElement('i'); e.className = cls; e.style.cssText = css; $('#fxui').append(e); setTimeout(() => e.remove(), ms); return e; },
  hit(d, src) {
    const P = Game.player, k = clamp(d / P.max * 4, .25, 1); this.kick($('#vit'), 'dor');
    if (src?.pos && $('#fxui').childElementCount < 8) { const a = angDiff(Game.camYaw, Math.atan2(src.pos.x - P.pos.x, src.pos.z - P.pos.z)); this.spawn('dir', `--a:${-a}rad;--k:${k}`, 900); }
  },
  heal() { this.kick($('#vit'), 'cura'); this.spawn('borda cura', '', 900); },
  deny(id) { const i = S.slots.indexOf(id); if (i >= 0) this.kick($('#slots').children[i], 'nega'); },
  tap(x, y) { if (!calmo.matches) this.spawn('tap', `left:${x}px;top:${y}px`, 450); },
  /* a resposta escolhida salta e some por cima da próxima tela; a regra já rodou */
  chosen(b) { const r = b.getBoundingClientRect(); if (!r.width || calmo.matches) return; const g = b.cloneNode(true); g.className = 'ch ghost'; g.removeAttribute('data-i'); g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1; g.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`; $('#fxui').append(g); setTimeout(() => g.remove(), 520); },
  init() {
    let last = null; document.addEventListener('pointerover', e => { const b = e.target.closest?.('button'); if (b !== last) { last = b; if (b && !b.disabled && e.pointerType === 'mouse') Sound.play('hover'); } });
    document.addEventListener('pointerdown', e => { const b = e.target.closest?.('button'); if (b && !b.disabled) this.tap(e.clientX, e.clientY); });
    Bus.on('key', k => { const i = /^p([1-4])$/.exec(k)?.[1]; if (Game.mode === 'level' && !Game.paused) this.kick(i ? $('#slots').children[i - 1] : k === 'item' ? $('#quick') : null, 'aperta'); });
  }
};
