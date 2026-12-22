/* ===== ATORES: humanoides articulados procedurais + animação ===== */
const geoCache = {};
const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cyl = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s);
const xf = (g, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { g.applyMatrix4(_m.compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new V3(...(Array.isArray(s) ? s : [s, s, s])))); return g; };
const merge = gs => THREE.mergeGeometries(gs.map(g => { const n = g.index ? g.toNonIndexed() : g; for (const k in n.attributes) if (!/position|normal|uv$/.test(k)) n.deleteAttribute(k); if (!n.attributes.uv) n.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2)); return n; }));
// membro com volume muscular: r1 no topo, r2 na base, pendurado em -y
const limb = (r1, r2, L, bulge = 1.18) => lathe([[0, -L - r2 * .6], [r2 * .8, -L - r2 * .3], [r2, -L], [lerp(r1, r2, .65), -L * .7], [r1 * bulge, -L * .32], [r1, -.02], [r1 * .8, r1 * .6], [0, r1 * .85]], 14);
/* cfg: bulk, h, suit, accent, trim, skin, glow, head, cape, weapon, metal, eyes */
const RK = { suit: 'leather', accent: 'leather', trim: 'metal', skin: 'skin', metal: 'metal', dark: 'leather', strap: 'leather', cloth: 'cloth' }; // textura de cada parte do corpo
function buildParts(c) {
  const key = JSON.stringify([c.bulk, c.head, c.weapon, c.pads, c.spikes, c.belt, c.kid, c.locks, c.emblem, c.armor, c.wings, c.fem, c.skirt, c.xale, c.bareArms, c.glove]); if (geoCache[key]) return geoCache[key];
  const P = {}; const a = (j, m, g, ...t) => ((P[j] ||= {})[m] ||= []).push(xf(g, ...t));
  const b = c.bulk ?? 1, sw = c.fem ? .88 : 1;
  // tronco
  a('torso', 'suit', lathe([[0, -.06], [.13, -.05], [.155, .02], [c.fem ? .115 : .138, .15], [.165 * sw, .27], [.205 * sw, .4], [.19 * sw, .49], [.1, .555], [0, .56]], 18), [0, 0, 0], [0, 0, 0], [1.14 * b, 1, .72 * b]);
  for (const s of [-1, 1]) { if (c.kid || c.xale) continue; if (c.fem) a('torso', 'suit', sph(.1), [s * .06 * b, .37, .07 * b], [0, 0, s * -.2], [1.05 * b, .78, .6]); else a('torso', 'suit', sph(.1), [s * .078 * b, .395, .074 * b], [0, 0, s * -.22], [1.2 * b, .86, .42]); if (!c.fem) for (let i = 0; i < 3; i++) a('torso', 'suit', sph(.036, 8, 6), [s * .04 * b, .245 - i * .066, .098 * b], [0, 0, 0], [1.15, .86, .26]); a('torso', 'suit', sph(.09), [s * .12 * b, .47, -.03], [0, 0, s * .5], [1.2, .6, .9]); }
  a('torso', c.skinNeck ? 'skin' : 'suit', cyl(.055 * b, .07 * b, .14), [0, .58, -.005]);
  a('hips', 'suit', sph(.15), [0, -.02, 0], [0, 0, 0], [1.08 * b, .75, .8 * b]);
  if (c.belt !== 0) { a('hips', 'trim', new THREE.TorusGeometry(.148, .022, 8, 24), [0, .035, 0], [Math.PI / 2, 0, 0], [1.12 * b, .78 * b, 1.5]); a('hips', 'accent', box(.075, .06, .03), [0, .035, .125 * b]); }
  if (c.skirt) a('hips', c.skirt === 2 ? 'cloth' : 'suit', lathe(c.skirt === 2 ? [[.15, .03], [.18, -.12], [.215, -.33], [.2, -.33]] : [[.14, .04], [.19, -.2], [.25, -.55], [.27, -.62]], 16), [0, 0, 0], [0, 0, 0], [b, 1, .82 * b]);
  // emblema e armadura
  if (c.xale) a('torso', 'cloth', lathe([[.235, .14], [.232, .2], [.225, .34], [.185, .47], [.1, .56], [.06, .6]], 20), [0, 0, 0], [0, 0, 0], [1, 1, .8]);
  if (c.emblem) { const e = c.emblem; if (e === 'disc') a('torso', 'glow', cyl(.027, .027, .02, 20), [0, .4, (c.kid ? .125 : .143) * b], [Math.PI / 2, 0, 0]); if (e === 'diamond') a('torso', 'accent', G.oct.clone(), [0, .39, .13 * b], [0, 0, 0], [.055, .085, .03]); if (e === 'star') a('torso', 'accent', cyl(.07, .07, .02, 5), [0, .39, .145 * b], [Math.PI / 2, 0, 0]); if (e === 'v') for (const s of [-1, 1]) a('torso', 'accent', box(.04, .3, .025), [s * .075 * b, .4, .128 * b], [-.1, 0, s * -.42]); if (e === 'clasp') for (const s of [-1, 1]) a('torso', 'trim', cyl(.045, .045, .03, 16), [s * .12 * b, .49, .1 * b], [Math.PI / 2 - .3, 0, 0]); }
  if (c.armor) { a('torso', 'metal', lathe([[.17, .24], [.215 * sw, .4], [.205 * sw, .49], [.12, .56]], 16), [0, 0, 0], [0, 0, 0], [1.16 * b, 1, .78 * b]); for (let i = 0; i < 2; i++) a('torso', 'metal', lathe([[.145 + i * .008, .06 + i * .08], [.162, .1 + i * .08], [.15 + i * .01, .15 + i * .08]], 16), [0, 0, 0], [0, 0, 0], [1.15 * b, 1, .78 * b]); }
  // camadas: gorjal, tira diagonal, bolsas, saiote de lâminas, escamas
  if (!c.kid && !c.xale) {
    const mt = c.armor ? 'metal' : 'strap'; a('torso', 'strap', new THREE.TorusGeometry(.2, .011, 5, 34), [0, .31, 0], [Math.PI / 2, .72, 0], [1.2 * b, .8 * b, 2.6]);
    a('torso', mt, lathe([[.105, .515], [.135, .5], [.112, .57], [.092, .6]], 16), [0, 0, 0], [0, 0, 0], [1.05 * b, 1, .86 * b]);
    for (const [x, z, w] of [[.12, .085, .06], [-.13, .07, .05], [-.05, -.115, .08]]) { a('hips', 'strap', box(w, .075, .04), [x * b, -.02, z * b], [0, Math.atan2(x, z), 0]); a('hips', 'strap', box(w + .006, .026, .048), [x * b, .012, z * b], [0, Math.atan2(x, z), 0]); }
    if (!c.skirt) for (let l = 0; l < 2; l++) for (let i = 0; i < 9; i++) { const t = (i + l * .5) / 9 * TAU + .35, sx = Math.sin(t), cz = Math.cos(t); a('hips', l ? mt : 'strap', box(.088 * b, l ? .13 : .21, .011), [sx * (.163 + l * .012) * 1.08 * b, l ? -.055 : -.105, cz * (.163 + l * .012) * .8 * b], [cz * -.13, t, 0].map((v, k) => k === 0 ? -.13 : v)); }
    if (c.armor) for (let y = 0; y < 5; y++) for (let i = 0; i < 18; i++) { const t = (i + y % 2 * .5) / 18 * TAU, rr = .158 + y * .012; a('torso', 'metal', new THREE.SphereGeometry(.03, 6, 4), [Math.sin(t) * rr * 1.16 * b, .1 + y * .052, Math.cos(t) * rr * .79 * b], [-.16, t, 0], [.95, 1.25, .34]); }
    if (c.armor || c.pads) { a('torso', 'trim', box(.012, .2, .012), [0, .36, .152 * b], [-.05, 0, 0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) a('torso', 'trim', sph(.008, 6, 4), [s * (.05 + i * .03) * b, .47 - i * .006, (.128 - i * .012) * b]); }
  }
  // braços
  for (const [S, s] of [['R', -1], ['L', 1]]) {
    const ab = b * (c.fem ? .82 : 1);
    a('arm' + S, 'suit', sph(.082), [0, .005, 0], [0, 0, 0], ab); a('arm' + S, c.bareArms ? 'skin' : 'suit', limb(.063 * ab, .047 * ab, .27));
    a('fore' + S, c.bareArms ? 'skin' : 'suit', limb(.052 * ab, .036 * ab, .24)); a('fore' + S, c.armor ? 'metal' : 'accent', lathe([[.05 * ab, -.25], [.058 * ab, -.2], [.064 * ab, -.07], [.07 * ab, -.055]], 12));
    const hm = c.glove === 0 ? 'skin' : c.armor ? 'metal' : 'accent'; a('fore' + S, hm, sph(.044 * ab, 12, 9), [0, -.295, .004], [0, 0, 0], [.78, 1.1, 1.05]); for (let i = 0; i < 4; i++) { const z = (-.033 + i * .022) * ab; a('fore' + S, hm, new THREE.CapsuleGeometry(.0115 * ab, .03, 3, 7), [s * -.004, -.342 + Math.abs(i - 1.4) * .004, z + .004], [0, 0, s * .12]); a('fore' + S, hm, new THREE.CapsuleGeometry(.0105 * ab, .022, 3, 7), [s * -.02, -.362 + Math.abs(i - 1.4) * .004, z + .004], [0, 0, s * 1.15]); } a('fore' + S, hm, new THREE.CapsuleGeometry(.0125 * ab, .034, 3, 7), [s * -.026, -.312, .032], [.7, 0, s * .5]);
    if (!c.kid && !c.xale) { for (const y of [-.1, -.16, -.215]) a('fore' + S, 'strap', new THREE.TorusGeometry(.057 * ab + (y + .16) * .06, .0065, 5, 18), [0, y, 0], [Math.PI / 2, 0, 0]); a('arm' + S, 'strap', new THREE.TorusGeometry(.064 * ab, .008, 5, 18), [0, -.17, 0], [Math.PI / 2, 0, 0]); }
    if (c.pads) { a('arm' + S, c.armor ? 'metal' : 'trim', lathe([[.118, -.035], [.124, -.02], [.112, .02], [.08, .052], [.035, .068], [0, .07]].map(p => [p[0] * b, p[1] * b]), 18), [s * .02, .012, 0], [0, 0, s * -.42], [1, 1, 1.08]); a('arm' + S, 'trim', new THREE.TorusGeometry(.12 * b, .006, 5, 26), [s * .008, -.014, 0], [Math.PI / 2, s * -.42, 0], [1, 1.08, 1]); for (let i = 0; i < 3; i++) a('arm' + S, c.armor ? 'metal' : 'trim', new THREE.SphereGeometry((.106 - i * .009) * b, 16, 6, 0, TAU, .95, .62), [s * (.022 + i * .004), -.022 - i * .036, 0], [0, 0, s * -.2], [1, 1.1, 1.06]); if (c.armor) a('arm' + S, 'trim', new THREE.TorusGeometry(.112 * b, .011, 6, 22), [s * .015, .012, 0], [Math.PI / 2, s * -.35, 0]); }
    if (c.spikes) for (let i = 0; i < 3; i++) a('arm' + S, 'accent', new THREE.ConeGeometry(.026, .16, 6), [s * (.04 + i * .025), .1 - i * .05, 0], [0, 0, s * (-.3 - i * .45)]);
    // pernas
    const lb = b * (c.fem ? .92 : 1); a('leg' + S, 'suit', limb(.092 * lb, .062 * lb, .42, 1.1)); a('shin' + S, 'suit', limb(.064 * lb, .042 * lb, .4, 1.22));
    a('shin' + S, c.armor ? 'metal' : 'accent', lathe([[.053 * lb, -.42], [.06 * lb, -.36], [.082 * lb, -.14], [.088 * lb, -.09], [.075 * lb, -.075]], 12)); if (c.armor) a('shin' + S, 'metal', sph(.072 * lb, 10, 8), [0, -.01, .025], [0, 0, 0], [1, 1.1, .8]);
    a('shin' + S, c.armor ? 'metal' : 'accent', sph(.07, 12, 8), [0, -.445, .045], [0, 0, 0], [.82 * lb, .62, 1.75]); a('shin' + S, 'dark', box(.1 * lb, .018, .235), [0, -.482, .045]); if (!c.kid && !c.xale) { for (const y of [-.16, -.25, -.33]) a('shin' + S, 'strap', new THREE.TorusGeometry((.088 + (y + .16) * .13) * lb, .0075, 5, 18), [0, y, 0], [Math.PI / 2, 0, 0]); a('leg' + S, 'strap', new THREE.TorusGeometry(.086 * lb, .009, 5, 18), [0, -.23, 0], [Math.PI / 2, .1 * s, 0]); if (!c.armor) a('shin' + S, 'strap', sph(.056 * lb, 10, 8), [0, -.005, .036], [0, 0, 0], [1, 1.2, .62]); }
  }
  // cabeça
  const H = c.head || 'mask', hs = m => a('head', m, sph(.108, 20, 14), [0, .115, .005], [0, 0, 0], [.88, 1.16, .98]), jaw = m => a('head', m, sph(.074, 12, 10), [0, .05, .022], [0, 0, 0], [.95, .9, .92]);
  const eyes = (y = .122, w = .037, h = .011, m = 'eyes', z = .1) => { for (const s of [-1, 1]) a('head', m, sph(1, 8, 6), [s * .038, y, z], [0, s * .3, s * .22], [w * .55, h, .012]); };
  const human = () => { for (const s of [-1, 1]) { a('head', 'white', sph(1, 10, 8), [s * .037, .122, .092], [0, s * .32, 0], [.019, .0095, .012]); a('head', 'dark', sph(.0078, 8, 6), [s * .036, .122, .1025]); a('head', 'trim', box(.038, .008, .014), [s * .038, .147, .097], [0, s * .3, s * .12]); a('head', 'skin', sph(.022, 8, 6), [s * .094, .11, -.002], [0, 0, 0], [.45, 1, .8]); } a('head', 'lip', box(.04, .007, .012), [0, .058, .089]); };
  const nose = m => a('head', m, new THREE.ConeGeometry(.014, .05, 5), [0, .1, .112], [-.35, 0, 0]);
  const hair = (m = 'trim') => { a('head', m, new THREE.SphereGeometry(.12, 20, 12, 0, TAU, 0, 1.5), [0, .132, -.008], [-.42, 0, 0], [.94, 1.1, 1.03]); const Rh = mulberry(5); for (let i = 0; i < 46; i++) { const t = Rh() * TAU, u = Rh.range(.05, 1.25), x = Math.sin(u) * Math.sin(t), z = Math.sin(u) * Math.cos(t) - .12, y = Math.cos(u); if (z > .3 && y < .62) continue; a('head', m, new THREE.ConeGeometry(.02, Rh.range(.07, .11), 5), [x * .112, .135 + y * .115, z * .118], [z * 1.2 - .5 - y * .7, Rh.range(-.5, .5), -x * 1.5 + Rh.range(-.35, .35)], [1, 1, .6]); } };
  if (H === 'mask') { hs('suit'); jaw('suit'); eyes(.125, .046, .014); }
  if (H === 'half') { hs('suit'); jaw('skin'); eyes(.125, .046, .014); nose('suit'); }
  if (H === 'hair') { hs('skin'); jaw('skin'); human(); nose('skin'); hair(); if (c.fem || c.locks) for (const s of [-1, 0, 1]) a('head', 'trim', limb(.052, .03, .16), [s * .055, .06, -.065], [-.12, 0, s * .1]); }
  if (H === 'goatee') { hs('skin'); jaw('skin'); human(); nose('skin'); hair(); a('head', 'trim', box(.035, .035, .02), [0, .008, .096]); a('head', 'trim', box(.055, .009, .015), [0, .066, .107]); a('torso', 'accent', lathe([[.1, .5], [.15, .6], [.2, .72]], 14), [0, -.02, -.03], [-.35, 0, 0], [1, 1, .8]); }
  if (H === 'doom') { hs('metal'); jaw('metal'); eyes(.126, .044, .012); for (const s of [-1, 1]) a('head', 'metal', sph(.011, 6, 5), [s * .066, .06, .078]); a('head', 'dark', box(.055, .009, .02), [0, .052, .094]); for (let i = -1; i < 2; i++) a('head', 'dark', box(.006, .026, .014), [i * .02, .052, .099]); a('head', 'metal', box(.022, .06, .02), [0, .105, .105], [-.15, 0, 0]); a('head', 'cloth', new THREE.SphereGeometry(.155, 20, 14, Math.PI * .5 + 1.02, TAU - 2.04, 0, 2.3), [0, .1, -.012], [0, 0, 0], [.93, 1.18, 1.05]); a('torso', 'cloth', lathe([[.1, .6], [.17, .53], [.225, .45], [.235, .41]], 18), [0, 0, -.01], [0, 0, 0], [1.12 * b, 1, .88 * b]); }
  if (H === 'hood') { hs('dark'); eyes(.12, .04, .012); a('head', 'cloth', new THREE.SphereGeometry(.15, 18, 12, Math.PI * .5 + .95, TAU - 1.9, 0, 2.4), [0, .1, -.01], [0, 0, 0], [.95, 1.2, 1.08]); }
  if (H === 'wing') { hs('skin'); jaw('skin'); human(); nose('skin'); a('head', 'metal', new THREE.SphereGeometry(.121, 18, 10, 0, TAU, 0, 1.45), [0, .125, 0], [-.1, 0, 0], [.93, 1.12, 1.02]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) a('head', 'trim', box(.012, .19 - i * .04, .045), [s * (.112 + i * .012), .235 - i * .03, -.035 - i * .035], [-.35 - i * .25, 0, s * -.24]); for (const s of [-1, 1]) a('head', 'trim', limb(.035, .02, .2), [s * .06, .05, -.07], [-.05, 0, s * .1]); }
  if (H === 'robot') { hs('metal'); a('head', 'metal', box(.12, .09, .1), [0, .035, .04], [.15, 0, 0]); for (const s of [-1, 1]) { a('head', 'eyes', box(.052, .017, .02), [s * .036, .13, .104], [0, s * .25, s * -.32]); a('head', 'metal', box(.02, .16, .07), [s * .108, .14, -.01], [0, 0, s * -.1]); } a('head', 'eyes', box(.066, .013, .02), [0, .045, .096]); for (const s of [-1, 1]) a('head', 'eyes', box(.028, .011, .02), [s * .042, .055, .092], [0, 0, s * .7]); }
  if (H === 'bug') { a('head', 'suit', sph(.12), [0, .1, .02], [0, 0, 0], [.95, .85, 1.35]); for (const s of [-1, 1]) { a('head', 'eyes', sph(.045, 10, 8), [s * .07, .135, .1], [0, 0, 0], [.7, 1, 1]); a('head', 'accent', new THREE.ConeGeometry(.02, .15, 6), [s * .04, .03, .19], [2.2, 0, s * .5]); a('head', 'accent', new THREE.ConeGeometry(.012, .3, 5), [s * .06, .29, -.02], [-.5, 0, s * -.35]); } }
  if (H === 'brute') { a('head', 'skin', sph(.11), [0, .09, .02], [0, 0, 0], [1, 1.05, 1.05]); a('head', 'skin', box(.15, .07, .12), [0, .02, .055]); a('head', 'skin', box(.16, .032, .05), [0, .145, .095]); eyes(.118, .032, .01, 'eyes', .117); a('head', 'trim', new THREE.SphereGeometry(.118, 14, 10, 0, TAU, 0, 1.25), [0, .11, -.005], [-.3, 0, 0]); }
  if (H === 'zombie') { hs('skin'); a('head', 'skin', sph(.066, 10, 8), [.01, .018, .045], [.3, 0, .12], [.95, .8, .85]); a('head', 'dark', box(.07, .035, .03), [.004, .045, .094]); eyes(.122, .036, .018); a('head', 'trim', new THREE.SphereGeometry(.113, 10, 7, .6, 3.6, 0, 1.4), [0, .125, -.01]); a('torso', 'dark', sph(.06, 8, 6), [.09, .22, .07], [0, 0, 0], [1, 1.5, .8]); }
  if (H === 'sinister') { hs('skin'); jaw('skin'); eyes(); nose('skin'); hair(); a('head', 'eyes', G.oct.clone(), [0, .182, .1], [0, 0, 0], [.014, .02, .008]); a('head', 'dark', box(.05, .007, .01), [0, .05, .108]); }
  if (H === 'thanos') { a('head', 'skin', sph(.112, 18, 12), [0, .105, .005], [0, 0, 0], [.95, 1.12, 1]); a('head', 'skin', box(.125, .085, .1), [0, .025, .045]); for (let i = -2; i < 3; i++) a('head', 'dark', box(.004, .055, .01), [i * .02, .008, .097]); eyes(.122, .034, .01); a('head', 'metal', new THREE.SphereGeometry(.126, 18, 10, 0, TAU, 0, 1.4), [0, .118, -.006], [-.2, 0, 0], [.95, 1.1, 1.02]); for (const s of [-1, 1]) a('head', 'metal', box(.022, .12, .075), [s * .112, .055, .025]); a('head', 'trim', box(.03, .12, .03), [0, .225, .055], [-.55, 0, 0]); }
  if (H === 'panther') { hs('suit'); jaw('suit'); eyes(.125, .044, .015); for (const s of [-1, 1]) a('head', 'suit', new THREE.ConeGeometry(.026, .075, 6), [s * .062, .245, -.01], [0, 0, s * -.25]); }
  if (H === 'king') { hs('skin'); jaw('skin'); eyes(); nose('skin'); a('head', 'metal', new THREE.SphereGeometry(.125, 18, 10, 0, TAU, 0, 1.5), [0, .12, -.01], [-.25, 0, 0], [.94, 1.1, 1]); for (let i = 0; i < 7; i++) { const t = (i / 6 - .5) * 2.4; a('head', 'trim', new THREE.ConeGeometry(.018, .13, 5), [Math.sin(t) * .11, .22, Math.cos(t) * .09], [.2 * Math.cos(t), 0, -.35 * Math.sin(t)]); } }
  if (H === 'visor') { hs('metal'); jaw('metal'); a('head', 'eyes', box(.15, .028, .03), [0, .125, .09]); a('head', 'metal', box(.02, .05, .17), [0, .24, -.01]); }
  if (c.wings) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) a('torso', 'accent', new THREE.ConeGeometry(.1, 1.1 - i * .2, 4), [s * (.45 + i * .06), .5 - i * .28, -.2], [-.25, 0, s * (-1.15 - i * .28)], [1, 1, .12]);
  // armas (na mão direita, apontando para -y local → frente)
  const W = c.weapon, w = (m, g, ...t) => a('weapon', m, g, ...t);
  if (W === 'hammer') { w('dark', cyl(.018, .02, .62, 8), [0, 0, .14], [Math.PI / 2, 0, 0]); w('metal', box(.17, .19, .3), [0, 0, .5], [0, 0, 0]); w('metal', box(.19, .21, .06), [0, 0, .37]); w('metal', box(.19, .21, .06), [0, 0, .63]); w('glow', box(.175, .03, .2), [0, 0, .5]); }
  if (W === 'maul') { w('dark', cyl(.026, .03, 1.1, 8), [0, 0, .3], [Math.PI / 2, 0, 0]); w('metal', cyl(.15, .15, .46, 8), [0, 0, .82], [0, 0, Math.PI / 2]); w('glow', new THREE.TorusGeometry(.153, .014, 6, 20), [.12, 0, .82], [0, Math.PI / 2, 0]); w('glow', new THREE.TorusGeometry(.153, .014, 6, 20), [-.12, 0, .82], [0, Math.PI / 2, 0]); }
  if (W === 'sword') { w('dark', cyl(.018, .018, .2, 8), [0, 0, 0], [Math.PI / 2, 0, 0]); w('trim', box(.2, .03, .035), [0, 0, .11]); w('metal', box(.06, .014, .86), [0, 0, .56]); w('metal', new THREE.ConeGeometry(.03, .14, 4), [0, 0, 1.05], [Math.PI / 2, Math.PI / 4, 0], [1.4, 1, .33]); w('glow', box(.018, .02, .76), [0, 0, .54]); }
  if (W === 'axe') { w('dark', cyl(.02, .024, .95, 8), [0, 0, .22], [Math.PI / 2, 0, 0]); w('metal', cyl(.24, .24, .025, 20), [0, .1, .6], [0, 0, Math.PI / 2], [1, 1, .85]); w('metal', box(.045, .12, .15), [0, 0, .6]); }
  if (W === 'spear') { w('dark', cyl(.015, .017, 1.7, 8), [0, 0, .25], [Math.PI / 2, 0, 0]); w('metal', new THREE.ConeGeometry(.05, .36, 4), [0, 0, 1.26], [Math.PI / 2, 0, 0], [1, 1, .4]); w('glow', sph(.032, 8, 6), [0, 0, 1.07]); }
  if (W === 'fists') { for (const S of ['R', 'L']) { a('fore' + S, 'metal', box(.1, .14, .125), [0, -.31, .01]); a('fore' + S, 'glow', box(.105, .02, .13), [0, -.28, .01]); } }
  if (W === 'gun') { w('metal', box(.06, .09, .55), [0, 0, .2]); w('dark', cyl(.022, .022, .3, 8), [0, .01, .58], [Math.PI / 2, 0, 0]); w('glow', box(.065, .02, .25), [0, .03, .2]); }
  if (W === 'claws') for (const S of ['R', 'L']) for (let i = -1; i < 2; i++) a('fore' + S, 'accent', new THREE.ConeGeometry(.014, .2, 5), [i * .026, -.45, .02], [Math.PI, 0, 0]);
  const out = {}; for (const j in P) { out[j] = {}; for (const m in P[j]) { const g = merge(P[j][m]); out[j][m] = RK[m] ? fitUV(g, UVS[RK[m]]) : g; } } return geoCache[key] = out;
}
const stdMat = (color, r = .6, m = .05, em = 0, ei = 0) => { const q = new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m, emissive: em, emissiveIntensity: ei }); if (em) return q; q.color = aged(color, .6, .8); q.roughness = Math.min(1, r + .25); return skinMat(q, m > .25 ? 'metal' : 'rock'); };
let envMap = null;
class Rig {
  constructor(c) {
    this.c = c; const P = buildParts(c), sc = c.h ?? 1; this.sc = sc;
    const gl = c.glow ?? 0x6dffb0;
    const hr = /hair|goatee|zombie|brute|wing|sinister/.test(c.head), mk0 = (col, kd, r, m, s = .55, l = .66) => rimmed(skinMat(new THREE.MeshStandardMaterial({ color: aged(col, s, l), roughness: r, metalness: m }), kd)), dim = new THREE.Color(c.suit ?? 0x334455).getHSL({}).l < .18 ? 1 : .66;
    const M = this.M = { suit: mk0(c.suit ?? 0x334455, c.gloss ? 'metal' : 'leather', c.gloss ? .75 : .95, c.gloss ? .6 : .04, .6, dim), accent: mk0(c.accent ?? 0x8899aa, 'leather', .92, .08, .42, .44), trim: mk0(c.trim ?? 0xc9a24a, hr ? 'hair' : 'metal', hr ? .9 : .8, hr ? .02 : .82, .6, .74), skin: mk0(c.skin ?? 0xc68d6a, 'skin', .95, 0, .58, .78), metal: mk0(c.metal ?? 0x8f989c, 'metal', .82, .92, .5, .8), dark: mk0(0x2a241f, 'leather', 1, 0, 1, 1), strap: mk0(0x4a3524, 'leather', .8, .05, .8, .9), cloth: mk0(c.cloth ?? c.cape ?? 0x1d4a2c, 'cloth', 1, 0, .6, .7), white: stdMat(0xd8d2c4, .1), lip: stdMat(new THREE.Color(c.skin ?? 0xc68d6a).multiplyScalar(.55), .35), glow: stdMat(0x000000, .4, 0, gl, 1.15), eyes: stdMat(0x000000, .4, 0, c.eyes ?? gl, 1.9) };
    if (M.trim.userData.kind === 'hair') M.trim.bumpScale = .3;
    if (envMap) for (const k of ['metal', 'trim', 'accent', 'suit']) { M[k].envMap = envMap; M[k].envMapIntensity = k === 'metal' ? 1.2 : .5; }
    this.cloth = M.cloth; M.cloth.side = 2;
    const j = this.j = {}, mk = (n, par, x, y, z) => { const g = j[n] = new THREE.Group(); g.position.set(x, y, z); par.add(g); for (const m in P[n] || {}) { const me = new THREE.Mesh(P[n][m], M[m]); me.castShadow = true; me.receiveShadow = m !== 'eyes'; g.add(me); } return g; };
    const b = c.bulk ?? 1; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); this.body.scale.setScalar(sc);
    mk('hips', this.body, 0, .94, 0); mk('torso', j.hips, 0, .06, 0); mk('head', j.torso, 0, .6, .0); if (c.kid) j.head.scale.setScalar(1.24);
    for (const [S, s] of [['R', -1], ['L', 1]]) { mk('arm' + S, j.torso, s * (.225 * (c.fem ? .85 : 1) * b + .012), .455, 0); mk('fore' + S, j['arm' + S], 0, -.29, 0); mk('leg' + S, j.hips, s * .085 * b, -.04, 0); mk('shin' + S, j['leg' + S], 0, -.44, 0); }
    mk('weapon', j.foreR, 0, -.32, .02); this.tip = new THREE.Object3D(); this.tip.position.z = { hammer: .65, maul: .95, sword: 1.1, axe: .75, spear: 1.4, gun: .7 }[c.weapon] ?? 0; this.base = new THREE.Object3D(); this.base.position.z = .1; j.weapon.add(this.tip, this.base); if (!this.tip.position.z) { this.tip.position.set(0, -.15, .15); this.base.position.set(0, .2, 0); }
    if (c.cape) { const g = new THREE.PlaneGeometry(1, 1, 12, 11), cu = g.attributes.uv; for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) * 1.2, cu.getY(i) * 1.9); const m = this.cape = new THREE.Mesh(g, M.cloth); m.castShadow = true; m.position.set(0, .5, -.12 * b); j.torso.add(m); this.capeW = .26 * b; this.capeL = c.capeL ?? 1.22; m.frustumCulled = false; }
    this.pose = {}; this.phase = Math.random() * 6; this.act = null; this.flash = 0; this.stepSide = 0; this.sway = Math.random() * 9;
  }
  // act: {type, t, dur, hit}
  play(type, dur) { this.act = { type, t: 0, dur }; }
  update(dt, st) { // st: {speed, air, block, dead, stun, fly, strafe}
    const j = this.j, sp = st.speed || 0; this.sway += dt; const s = this.sway; this.phase += dt * (sp > .3 ? 5.2 + sp * .9 / this.sc : 0);
    const T = { hips: [0, 0, 0], torso: [.02 + Math.sin(s * 1.7) * .02, 0, 0], head: [0, 0, 0], armR: [.05, 0, -.16 - Math.sin(s * 1.7) * .02], armL: [.05, 0, .16 + Math.sin(s * 1.7) * .02], foreR: [-.35, 0, 0], foreL: [-.35, 0, 0], legR: [-.06, 0, -.05], legL: [.08, 0, .05], shinR: [.1, 0, 0], shinL: [.08, 0, 0], weapon: [0, 0, 0] }; let y = 0, k = 13, bx = 0;
    const w = clamp(sp / 5), ph = this.phase, sn = Math.sin(ph), cs = Math.cos(ph);
    if (this.c.stance === 'fight' && sp < .5) { T.armR = [-.55, .1, -.25]; T.armL = [-.7, -.1, .25]; T.foreR = [-1.5, 0, 0]; T.foreL = [-1.4, 0, 0]; T.legR = [.25, 0, -.12]; T.legL = [-.3, 0, .12]; T.shinR = [.3, 0, 0]; T.shinL = [.35, 0, 0]; T.torso[0] = .14; y = -.04 + Math.sin(s * 3) * .012; }
    if (w > .06) { const A = lerp(.4, .98, w); T.legR = [-sn * A - .1 * w, 0, -.03]; T.legL = [sn * A - .1 * w, 0, .03]; T.shinR = [Math.max(0, .25 + cs * 1.15) * lerp(.6, 1.2, w), 0, 0]; T.shinL = [Math.max(0, .25 - cs * 1.15) * lerp(.6, 1.2, w), 0, 0]; T.armR = [sn * A * .9, 0, -.2]; T.armL = [-sn * A * .9, 0, .2]; T.foreR = [-.5 - w * .9, 0, 0]; T.foreL = [-.5 - w * .9, 0, 0]; T.torso = [.1 + w * .2, sn * .16, 0]; T.hips = [0, -sn * .12, cs * .03]; T.head = [-w * .16, -sn * .1, 0]; y = Math.abs(cs) * .055 * w - .035; k = 20; const side = sn > 0 ? 1 : 0; if (side !== this.stepSide) { this.stepSide = side; st.onStep?.(); } }
    if (this.c.gait === 'shamble' && !st.dead) { T.armR = [-1.25 + Math.sin(s * 2) * .15, 0, -.1]; T.armL = [-1.05 - Math.sin(s * 1.7) * .15, 0, .15]; T.foreR = [-.3, 0, 0]; T.foreL = [-.5, 0, 0]; T.head = [.1, 0, .3 + Math.sin(s) * .1]; T.torso[0] += .22; T.torso[2] = Math.sin(ph * .5) * .1; }
    if (st.fly) { T.legR = [.35, 0, -.06]; T.legL = [.12, 0, .06]; T.shinR = [.7, 0, 0]; T.shinL = [.35, 0, 0]; T.torso = [.05 + w * .5, 0, 0]; T.armR = [.35, 0, -.55]; T.armL = [.35, 0, .55]; T.foreR = [-.4, 0, 0]; T.foreL = [-.4, 0, 0]; y = Math.sin(s * 2) * .06; }
    if (st.air) { T.legR = [-.9, 0, -.05]; T.legL = [.1, 0, .05]; T.shinR = [1.25, 0, 0]; T.shinL = [.7, 0, 0]; T.armR = [-.35, 0, -.95]; T.armL = [-.35, 0, .95]; }
    if (st.block) { T.armR = [-1.35, .5, .1]; T.armL = [-1.4, -.55, -.1]; T.foreR = [-1.55, 0, 0]; T.foreL = [-1.6, 0, 0]; T.torso[0] = .25; T.legL = [-.45, 0, .1]; T.shinL = [.55, 0, 0]; T.legR = [.35, 0, -.1]; y -= .06; k = 28; }
    const a = this.act; if (a) {
      a.t += dt; const p = a.t / a.dur, up = p < .34; k = up ? 20 : 34; const leg = (f = 1) => { if (w < .5) { T.legL = [-.55 * f, 0, .08]; T.shinL = [.5, 0, 0]; T.legR = [.5 * f, 0, -.08]; T.shinR = [.2, 0, 0]; y -= .05; } };
      switch (a.type) {
        case 'a1': leg(); if (up) { T.torso = [0, -.75, 0]; T.armR = [-1.2, .3, -1.35]; T.foreR = [-.9, 0, 0]; } else { T.torso = [.2, .85, 0]; T.armR = [-1.55, .2, .55]; T.foreR = [-.12, 0, 0]; T.weapon = [.3, 0, 0]; } break;
        case 'a2': leg(-.7); if (up) { T.torso = [0, .85, 0]; T.armR = [-1.5, 0, .85]; T.foreR = [-1.2, 0, 0]; } else { T.torso = [.12, -.8, 0]; T.armR = [-1.45, 0, -.95]; T.foreR = [-.1, 0, 0]; T.armL = [-.7, 0, .8]; } break;
        case 'a3': leg(1.1); if (up) { T.torso = [-.35, .1, 0]; T.armR = [-2.95, 0, -.15]; T.armL = [-2.7, 0, .15]; T.foreR = T.foreL = [-.7, 0, 0]; } else { T.torso = [.65, 0, 0]; T.armR = [-.95, 0, .1]; T.armL = [-.95, 0, -.1]; T.foreR = T.foreL = [-.1, 0, 0]; T.weapon = [.5, 0, 0]; y -= .13; } break;
        case 'thrust': leg(1.1); if (up) { T.torso = [0, -.7, 0]; T.armR = [.45, 0, -.35]; T.foreR = [-1.75, 0, 0]; } else { T.torso = [.25, .6, 0]; T.armR = [-1.5, 0, .1]; T.foreR = [-.05, 0, 0]; T.weapon = [1.45, 0, 0]; } break;
        case 'punchL': leg(-.8); if (up) { T.torso = [0, .6, 0]; T.armL = [.3, 0, .4]; T.foreL = [-1.9, 0, 0]; } else { T.torso = [.2, -.7, 0]; T.armL = [-1.55, 0, -.15]; T.foreL = [-.05, 0, 0]; } break;
        case 'cast': leg(.6); if (up) { T.armR = [.3, 0, -.5]; T.armL = [.2, 0, .5]; T.foreR = T.foreL = [-1.8, 0, 0]; T.torso = [-.12, 0, 0]; } else { T.armR = [-1.5, 0, .12]; T.armL = [-1.5, 0, -.12]; T.foreR = T.foreL = [-.08, 0, 0]; T.torso = [.2, 0, 0]; } break;
        case 'roar': T.torso = [-.35, 0, 0]; T.head = [-.35, 0, 0]; T.armR = [.35, 0, -1.15]; T.armL = [.35, 0, 1.15]; T.foreR = T.foreL = [-1, 0, 0]; T.legR = [.1, 0, -.25]; T.legL = [-.1, 0, .25]; k = 11; break;
        case 'slam': leg(.9); if (p < .45) { T.torso = [-.4, 0, 0]; T.armR = [-3, 0, -.1]; T.armL = [-3, 0, .1]; } else { T.torso = [.95, 0, 0]; T.armR = [-.8, 0, .1]; T.armL = [-.8, 0, -.1]; T.foreR = T.foreL = [-.05, 0, 0]; y -= .3; T.legL = [-1.1, 0, .1]; T.shinL = [1.3, 0, 0]; T.shinR = [.7, 0, 0]; } break;
        case 'dash': T.torso = [.6, 0, 0]; T.armR = [.8, 0, -.35]; T.armL = [.8, 0, .35]; T.legR = [-1, 0, 0]; T.shinR = [1.1, 0, 0]; T.legL = [.7, 0, 0]; T.shinL = [.3, 0, 0]; y -= .16; k = 30; break;
        case 'hurt': T.torso = [-.38, a.r ?? .3, 0]; T.head = [-.35, 0, .1]; T.armR = [.35, 0, -.6]; T.armL = [.35, 0, .6]; k = 30; break;
      } if (p >= 1) this.act = null;
    }
    if (st.stun) { T.torso = [.5, 0, Math.sin(s * 4) * .12]; T.head = [.5, 0, 0]; T.armR = [-.2, 0, -.1]; T.armL = [-.2, 0, .1]; T.legL = [-.7, 0, .1]; T.shinL = [1.1, 0, 0]; y = -.13; }
    if (st.dead) { bx = -1.5; y = -.72 * .94; T.armR = [-.3, 0, -1.2]; T.armL = [-.2, 0, 1]; T.legR = [-.35, 0, -.2]; T.shinR = [.6, 0, 0]; T.legL = [.05, 0, .2]; T.torso = [0, 0, 0]; k = 6; }
    for (const n in T) { const r = j[n].rotation, t = T[n]; r.x = damp(r.x, t[0], k, dt); r.y = damp(r.y, t[1], k, dt); r.z = damp(r.z, t[2], k, dt); }
    this.body.rotation.x = damp(this.body.rotation.x, bx, 7, dt); this.body.position.y = damp(this.body.position.y, y * this.sc + (st.dead ? .72 * this.sc : 0), 14, dt); if (st.dead) this.body.position.y = damp(this.body.position.y, .16 * this.sc, 8, dt);
    if (this.cape) this.updCape(dt, sp, st);
    if (this.flash > 0 || this._f) { this.flash = Math.max(0, this.flash - dt * 6); this._f = this.flash > 0; const f = this.flash * .9; for (const n of ['suit', 'accent', 'skin', 'metal', 'trim', 'cloth', 'strap']) this.M[n].emissive.setRGB(f, f * .85, f * .7), this.M[n].emissiveIntensity = 1; }
  }
  updCape(dt, sp, st) {
    this.lift = damp(this.lift || 0, clamp(sp / 9) * 1.05 + (st.air || st.fly ? .35 : 0) + (st.speed > 12 ? .3 : 0), 5, dt); const p = this.cape.geometry.attributes.position, s = this.sway, W = this.capeW, L = this.capeL; let i = 0;
    for (let r = 0; r <= 11; r++) { const v = r / 11, ang = this.lift * (.55 + v * .7), wave = v * (.03 + this.lift * .07); for (let c = 0; c <= 12; c++, i++) { const u = c / 6 - 1, hw = W * (1 + v * .95), l = v * L * (1 - v * v * v * (.09 + .09 * Math.sin(c * 2.7) * Math.cos(c * 5.3))) /* barra rasgada */; p.setXYZ(i, u * hw, -l * Math.cos(ang), -l * Math.sin(ang) - .03 - .06 * v + Math.sin(s * (3 + this.lift * 5) - v * 5 + u * 2.4) * wave + (Math.abs(u) ** 2) * .1 * (1 - v * .5) + Math.cos(u * 9) * .018 * v); } }
    p.needsUpdate = true; if ((this.cf = (this.cf || 0) + 1) % 2) this.cape.geometry.computeVertexNormals();
  }
  dispose() { for (const k in this.M) this.M[k].dispose(); this.cape?.geometry.dispose(); }
}
/* aparência de personagens com nome */
const LOOK = {
  doom: { suit: 0x1f4d2e, accent: 0x7f8a8c, trim: 0xc9a24a, metal: 0x93a09f, cloth: 0x1c5230, cape: 0x1c5230, head: 'doom', armor: 1, pads: 1, emblem: 'clasp', skirt: 2, eyes: 0x8dffb0, glow: 0x6dff9a, bulk: 1.12, h: 1.12 },
  strange: { suit: 0x243f6b, accent: 0x9c1f22, trim: 0x2a2420, skin: 0xd2a27e, cape: 0xa3161c, head: 'goatee', emblem: 'disc', glow: 0xffa640, skirt: 1 },
  sue: { suit: 0xe8ecef, accent: 0x2a5fa8, trim: 0xe5c069, skin: 0xe2b594, cape: 0xd9e3ea, head: 'hair', fem: 1, emblem: 'disc', glow: 0x7fd0ff },
  franklin: { suit: 0x2b2f3a, accent: 0xc9a24a, trim: 0xd9b25c, skin: 0xe2b594, head: 'hair', emblem: 'disc', glow: 0xffe08a, h: .74, kid: 1, bulk: .84 },
  valeria: { suit: 0xdfe5e2, accent: 0x1f5a38, trim: 0xe8c878, skin: 0xe2b594, head: 'hair', kid: 1, skirt: 1, emblem: 'disc', glow: 0x6dff9a, h: .68, bulk: .8, locks: 1 },
  reed: { suit: 0x1d3e78, accent: 0x15181f, trim: 0x4a3a30, skin: 0xd6a985, head: 'hair', emblem: 'disc', glow: 0xbfe4ff, h: 1.04 },
  panther: { suit: 0x15161c, accent: 0x6a6f86, trim: 0xb9bfd6, head: 'panther', gloss: 1, emblem: 'v', eyes: 0xe8ecff, glow: 0xa58bff, weapon: 'claws', stance: 'fight' },
  carol: { suit: 0x1d3a80, accent: 0xb3202a, trim: 0xe5c069, skin: 0xe0b18c, head: 'hair', fem: 1, emblem: 'star', glow: 0xffc24a, stance: 'fight' },
  jane: { suit: 0x20242e, accent: 0x8f989c, trim: 0xd9b25c, skin: 0xe0b18c, cape: 0xa3161c, head: 'wing', fem: 1, armor: 1, weapon: 'hammer', glow: 0x9fe8ff, stance: 'fight' },
  thanos: { suit: 0x1e3566, accent: 0xc99a35, trim: 0xe0b04a, skin: 0x7b5a94, metal: 0xc99a35, head: 'thanos', armor: 1, pads: 1, bulk: 1.5, h: 1.4, eyes: 0xffb04a, glow: 0xffb04a },
  sinister: { suit: 0x1c2342, accent: 0xb1121f, trim: 0x120f18, skin: 0xe9e6ec, cape: 0x16182c, head: 'sinister', emblem: 'diamond', pads: 1, eyes: 0xff2a3a, glow: 0xff2a3a, h: 1.1 },
  hyperion: { suit: 0xb58a1e, accent: 0xa8231f, trim: 0xb8562a, skin: 0xdba680, cape: 0xb01e1e, head: 'hair', emblem: 'disc', eyes: 0xffd24a, glow: 0xffd24a, bulk: 1.22, h: 1.18, stance: 'fight' },
  redking: { suit: 0x7a1717, accent: 0x9b7a3c, trim: 0xe0b04a, skin: 0xb06a4a, metal: 0x8c1d17, cape: 0x4a0f0f, head: 'king', armor: 1, pads: 1, spikes: 1, weapon: 'maul', bulk: 1.35, h: 1.32, eyes: 0xff7a2a, glow: 0xff7a2a },
  ultron: { suit: 0x6f7a82, accent: 0xaab4ba, trim: 0xc8d0d4, metal: 0xb4bfc6, head: 'robot', armor: 1, pads: 1, gloss: 1, emblem: 'disc', eyes: 0xff3b1f, glow: 0xff3b1f, bulk: 1.18, h: 1.26 },
  annihilus: { suit: 0x3e2a5e, accent: 0x7d9a2c, trim: 0xb7c94a, metal: 0x59407f, head: 'bug', armor: 1, pads: 1, spikes: 1, wings: 1, emblem: 'disc', eyes: 0xd7ff3a, glow: 0xd7ff3a, bulk: 1.25, h: 1.35 },
  molecule: { suit: 0x2f6b3c, accent: 0x3b2c66, trim: 0x3a2c22, skin: 0xd9ab88, head: 'hair', emblem: 'v', glow: 0xc79bff },
  ben: { suit: 0xc4702c, accent: 0xa85a20, trim: 0x8d4818, skin: 0xc4702c, head: 'brute', bulk: 1.6, h: 1.15, eyes: 0x7fd0ff, glow: 0x7fd0ff },
  merchant: { suit: 0x4a3b2c, accent: 0x6d5534, trim: 0x8b6d3a, head: 'hood', cloth: 0x54432f, cape: 0x54432f, eyes: 0xffc46b, glow: 0xffc46b },
  smith: { suit: 0x3a3230, accent: 0x8b4a22, trim: 0x2a2420, skin: 0x9c6b4a, head: 'brute', bulk: 1.25, weapon: 'hammer', glow: 0xff8a3a, eyes: 0xffa65a },
  capuz: { xale: 1, suit: 0x3a2f28, accent: 0x3a3a34, trim: 0x3a2c22, head: 'hood', cloth: 0x5a4a3a, cape: 0x5a4a3a, fem: 1, skirt: 1, eyes: 0xe8dcc0, glow: 0x222222 },
  mulher: { xale: 1, cloth: 0x8a4a3a, suit: 0x7a5a42, accent: 0xb9a88a, trim: 0x3a2418, skin: 0xb07a58, head: 'hair', fem: 1, skirt: 1, glow: 0x222222 },
  civil: { suit: 0x56605a, accent: 0x3a4540, trim: 0x3a2c22, skin: 0xb98362, head: 'hair', glow: 0x111111 },
  hungry: { suit: 0x3b3f34, accent: 0x59202a, trim: 0x23241d, skin: 0x7f9168, head: 'zombie', bulk: 1.75, h: 1.75, gait: 'shamble', eyes: 0xffe14a, glow: 0xffe14a, spikes: 1 }
};
/* retratos: renderizados pelo próprio motor */
const Portrait = {
  cache: {}, W: 224, H: 256,
  get(id, look) {
    if (this.cache[id]) return this.cache[id]; const c = look || LOOK[id] || LOOK.civil, { W, H } = this; try {
      const s = this.s ||= (() => { const s = new THREE.Scene(); s.add(new THREE.HemisphereLight(0xb8c8cc, 0x1a1a12, 2.2)); const k = new THREE.DirectionalLight(0xffe6c8, 7); k.position.set(2, 3, 3.5); s.add(k); const r = new THREE.DirectionalLight(0x9fc4cc, 7); r.position.set(-3, 2, -2.5); s.add(r); return s; })();
      const rig = new Rig({ ...c, weapon: null, h: 1, stance: null }); rig.update(.5, { speed: 0 }); rig.root.rotation.y = -.42; s.add(rig.root); rig.root.updateMatrixWorld(true);
      const y = rig.j.head.getWorldPosition(new V3()).y + .04, b = Math.sqrt(c.bulk || 1), cam = new THREE.PerspectiveCamera(26, W / H, .1, 20); cam.position.set(0, y + .05, 2.05 * b); cam.lookAt(0, y, 0);
      const rt = this.rt ||= new THREE.WebGLRenderTarget(W, H, { samples: 4 }), r = GFX.r, oc = r.getClearColor(new THREE.Color()).getHex(), oa = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, cam); const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(rt, 0, 0, W, H, px); r.setRenderTarget(null); r.setClearColor(oc, oa); s.remove(rig.root); rig.dispose();
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), im = x.createImageData(W, H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = ((H - 1 - j) * W + i) * 4, d = (j * W + i) * 4; for (let k = 0; k < 3; k++) im.data[d + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2); im.data[d + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return this.cache[id] = cv.toDataURL();
    } catch (e) { console.warn('retrato', e); return ''; }
  }
};
