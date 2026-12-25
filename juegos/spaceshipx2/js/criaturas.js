// Cuerpo y movimiento de los monstruos. Cada modelo devuelve { g, anima(m, dt, t) }.
(function () {
'use strict';
const G = window.Graficos, R = THREE, PI = Math.PI, { pon, caja, cil, esf, capsula, cono } = G;
const piel = (c, o = {}) => new R.MeshPhongMaterial({ color: c, bumpMap: G.mat.bumpCarne, bumpScale: 2, specular: 0x8899aa, shininess: 90, ...o });
const grupo = (p, x, y, z, rx = 0, ry = 0, rz = 0) => { const g = new R.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); p.add(g); return g; };
// un miembro: hueso que cuelga hacia -y y termina en otra articulación
const hueso = (p, r0, r1, l, mat, x = 0, y = 0, z = 0) => { const a = grupo(p, x, y, z); pon(a, capsula((r0 + r1) / 2, l * .82), mat, 0, -l / 2); pon(a, esf(r0 * 1.15, 8), mat); a.fin = grupo(a, 0, -l, 0); return a; };
const cola = (p, n, r, l, mat, x, y, z) => { const v = []; let g = grupo(p, x, y, z); for (let i = 0; i < n; i++) { const k = 1 - i / n; pon(g, cil(r * k, r * (k - 1 / n) + .004, l, 7), mat, 0, 0, -l / 2, -PI / 2); if (i % 2 === 0) pon(g, cono(r * k * .5, r * 2.2 * k, 5), mat, 0, r * k, -l / 2); v.push(g); g = grupo(g, 0, 0, -l); } pon(g, cono(r * .45, l * 1.4, 4), mat, 0, 0, -l * .5, -PI / 2); return v; };
const dientes = (p, n, ancho, z, y, h, mat, arriba) => { for (let i = 0; i < n; i++) { const k = (i / (n - 1) - .5) * 2; pon(p, cono(h * .22, h, 5), mat, k * ancho, y, z - k * k * ancho * .9, arriba ? 0 : PI); } };

const MODELO = {
  // Alto, encorvado, cabeza alargada y brillante, cola de látigo
  acechador() {
    const g = new R.Group(), m = piel(0x14171c, { specular: 0xaabbcc, shininess: 130 }), h = piel(0x2b2f35), d = new R.MeshPhongMaterial({ color: 0xd8dccf, specular: 0xffffff, shininess: 160 });
    const cad = grupo(g, 0, 1, 0), tor = grupo(cad, 0, .05, 0, .5); pon(cad, capsula(.13, .12), m, 0, 0, 0, 0, 0, PI / 2);
    pon(tor, capsula(.12, .3), m, 0, .2, 0); pon(tor, esf(.21), m, 0, .48, .02).scale.set(1.1, 1.05, .8); for (let i = 0; i < 5; i++) pon(tor, new R.TorusGeometry(.19 - Math.abs(i - 3) * .015, .018, 6, 14, PI * 1.25), h, 0, .22 + i * .085, .02, PI / 2, 0, -PI * .125);
    [-1, 1].forEach(s => [0, 1].forEach(i => pon(tor, cil(.022, .035, .42, 7), h, s * .1, .6 - i * .16, -.22, -.95))); for (let i = 0; i < 6; i++) pon(tor, cono(.03, .1, 5), h, 0, .08 + i * .1, -.17, -1.2);
    const cue = grupo(tor, 0, .68, .05, -.35); pon(cue, capsula(.06, .14), m, 0, .06, 0); const cab = grupo(cue, 0, .18, .02);
    const cr = pon(cab, capsula(.12, .5), new R.MeshPhongMaterial({ color: 0x0a0c10, specular: 0xffffff, shininess: 200 }), 0, .07, -.16, PI / 2 + .12); cr.scale.set(.95, 1, 1.05); pon(cab, esf(.115), m, 0, .02, .17).scale.set(.9, .9, 1.1); dientes(cab, 7, .065, .29, -.03, .055, d);
    const man = grupo(cab, 0, -.05, .08); pon(man, capsula(.05, .13), m, 0, -.03, .09, PI / 2); dientes(man, 6, .055, .2, .02, .045, d, true); const len = grupo(cab, 0, -.035, .1); pon(len, capsula(.022, .14), h, 0, 0, .05, PI / 2); pon(len, esf(.032, 8), d, 0, 0, .14);
    const bra = [-1, 1].map(s => { const a = hueso(tor, .055, .04, .46, m, s * .25, .58, .03), b = hueso(a.fin, .042, .03, .48, m); pon(b.fin, esf(.05, 8), m); for (let i = 0; i < 4; i++) pon(b.fin, cono(.016, .24, 5), d, (i - 1.5) * .035, -.13, .02, PI - .2, 0, (i - 1.5) * .12); return { a, b, s }; });
    const pie = [-1, 1].map(s => { const a = hueso(cad, .085, .06, .5, m, s * .13, 0, 0), b = hueso(a.fin, .055, .04, .5, m), c = grupo(b.fin, 0, 0, 0); pon(c, capsula(.04, .16), m, 0, -.02, .08, PI / 2); [-1, 0, 1].forEach(i => pon(c, cono(.02, .12, 5), d, i * .04, -.03, .22, PI / 2)); return { a, b, c, s }; });
    const col = cola(cad, 11, .06, .17, m, 0, .03, -.1);
    return { g, anima(q, dt, t) { const f = q.fase, v = Math.min(1, q.v / 2.2), at = q.golpe; pie.forEach(p => { const k = f + (p.s > 0 ? PI : 0); p.a.rotation.x = -.55 + Math.sin(k) * .75 * v; p.b.rotation.x = 1.05 + Math.max(0, Math.cos(k)) * .8 * v; p.c.rotation.x = -.45; });
      cad.position.y = .9 + Math.abs(Math.sin(f)) * .05 * v + Math.sin(t * 1.7) * .015; tor.rotation.x = .5 + v * .25 + at * .25; tor.rotation.y = Math.sin(f) * .15 * v; bra.forEach(b => { const k = f + (b.s < 0 ? PI : 0); b.a.rotation.x = -.6 + Math.sin(k) * .6 * v - at * 1.7; b.a.rotation.z = b.s * (.25 + at * .3); b.b.rotation.x = -.9 + at * .7; }); cue.rotation.y = Math.sin(t * .9 + q.id) * .25 * (1 - v); man.rotation.x = .12 + (q.caza ? .35 : 0) + at * .3 + Math.sin(t * 9) * .03; len.position.z = .08 + at * .2; col.forEach((c, i) => { c.rotation.y = Math.sin(t * 2.4 - i * .45 + q.id) * .16; c.rotation.x = (i < 3 ? .1 : -.1) + (q.recoge || 0) * .5; }); } };
  },
  // Bicho del tamaño de un gato que salta a la cara
  reptador() {
    const g = new R.Group(), m = piel(0xa08a68, { specular: 0xffeecc }), n = piel(0x6a543a); const c = grupo(g, 0, .2, 0); pon(c, esf(.13), m).scale.set(1.1, .6, 1.3); pon(c, esf(.09), n, 0, .02, .15).scale.set(1.1, .7, 1);
    [-.05, .05].forEach(x => pon(c, esf(.016, 6), G.brillo(0xffdd55), x, .06, .22)); dientes(c, 5, .05, .24, -.03, .06, G.mat.blanco);
    const pat = []; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, a = grupo(c, s * .09, 0, .12 - Math.floor(i / 2) * .085, 0, s * (.5 - Math.floor(i / 2) * .35)), b = grupo(a, 0, 0, 0); pon(b, capsula(.014, .18), m, s * .1, .05, 0, 0, 0, s * -1.1); pon(b, cono(.014, .28, 5), n, s * .25, -.03, 0, 0, 0, PI + s * .45); pat.push({ b, s, i }); }
    const col = cola(c, 7, .028, .08, m, 0, .02, -.14);
    return { g, anima(q, dt, t) { pat.forEach(p => { const k = q.fase * 1.8 + p.i * 1.9; p.b.rotation.y = Math.sin(k) * .35 * Math.min(1, q.v); p.b.rotation.z = p.s * (Math.max(0, Math.cos(k)) * .3 * Math.min(1, q.v) + (q.aire ? .8 : 0)); }); c.rotation.x = q.aire ? -.6 : 0; c.position.y = .2 + Math.sin(t * 3 + q.id) * .01; col.forEach((c, i) => { c.rotation.y = Math.sin(t * 6 - i * .6) * .3; c.rotation.x = (q.recoge || 0) * .5; }); } };
  },
  // Mole de carne con un brazo enorme
  bruto() {
    const g = new R.Group(), m = piel(0x5e332d, { bumpScale: 6, specular: 0x33221f, shininess: 35 }), n = piel(0x331b18, { bumpScale: 5, specular: 0x33221f, shininess: 35 }), h = piel(0xcbbf9f, { bumpScale: 1 }), o = G.brillo(0xff7722);
    const cad = grupo(g, 0, .95, 0), tor = grupo(cad, 0, .1, 0, .3); pon(cad, esf(.36), n).scale.set(1.15, .8, .9); pon(tor, esf(.55, 18), m, 0, .55, 0).scale.set(1.2, 1.05, .9); pon(tor, esf(.33), m, .42, .95, -.05); pon(tor, esf(.42), m, -.5, .95, -.05); for (let i = 0; i < 9; i++) pon(tor, cono(.06, .3, 6), h, (i % 3 - 1) * .28, .75 + Math.floor(i / 3) * .2, -.45, -1.1); for (let i = 0; i < 5; i++) pon(tor, esf(.07 + i * .01, 8), n, -.3 + i * .15, .35 + (i % 2) * .2, .45);
    const cab = grupo(tor, 0, 1.05, .35); pon(cab, esf(.2), m).scale.set(1, .9, 1.1); [[-.08, .06], [.08, .06], [-.13, .0], [.13, 0], [0, .11]].forEach(([x, y]) => pon(cab, esf(.026, 8), o, x, y, .19)); const man = grupo(cab, 0, -.08, .05); pon(man, esf(.16), n, 0, -.04, .06).scale.set(1.1, .5, 1); dientes(man, 7, .11, .2, .03, .11, h, true); dientes(cab, 7, .1, .2, -.07, .08, h);
    const A = hueso(tor, .24, .2, .75, m, -.72, .85, .05), Ab = hueso(A.fin, .21, .25, .7, m); pon(Ab.fin, esf(.27), n); for (let i = 0; i < 4; i++) pon(Ab.fin, cono(.055, .36, 6), h, (i - 1.5) * .12, -.3, .05, PI); const B = hueso(tor, .13, .1, .5, m, .66, .85, .05), Bb = hueso(B.fin, .1, .08, .5, m); for (let i = 0; i < 3; i++) pon(Bb.fin, cono(.03, .2, 5), h, (i - 1) * .06, -.1, 0, PI);
    const pie = [-1, 1].map(s => { const a = hueso(cad, .2, .15, .48, n, s * .26, 0, 0), b = hueso(a.fin, .15, .13, .42, n); pon(b.fin, esf(.18), n, 0, .02, .06).scale.set(1, .5, 1.4); return { a, b, s }; });
    return { g, anima(q, dt, t) { const f = q.fase * .8, v = Math.min(1, q.v / 1.6), at = q.golpe; pie.forEach(p => { const k = f + (p.s > 0 ? PI : 0); p.a.rotation.x = -.15 + Math.sin(k) * .6 * v; p.b.rotation.x = .25 + Math.max(0, Math.cos(k)) * .7 * v; }); cad.position.y = .95 + Math.abs(Math.cos(f)) * .07 * v; tor.rotation.z = Math.sin(f) * .1 * v; tor.rotation.x = .3 + (q.carga ? .45 : 0) + Math.sin(t * 1.4) * .03; tor.rotation.y = at * .6; A.rotation.x = -.2 + Math.sin(f) * .3 * v - at * 2.3; Ab.rotation.x = -.45 + at * .3; B.rotation.x = -.5 - Math.sin(f) * .4 * v; Bb.rotation.x = -.9; man.rotation.x = .1 + at * .6 + (q.caza ? .25 : 0); } };
  },
  // Cuadrúpedo con una bolsa de ácido que brilla
  escupidor() {
    const g = new R.Group(), m = piel(0x4c5a34), n = piel(0x2c3320), b = new R.MeshPhongMaterial({ color: 0x88dd22, emissive: 0x4a8a08, transparent: true, opacity: .85, shininess: 140, specular: 0xffffff }); const c = grupo(g, 0, .75, 0); pon(c, esf(.33), m).scale.set(1, .8, 1.5); const bolsa = pon(c, esf(.3), b, 0, .24, -.18); for (let i = 0; i < 6; i++) pon(c, esf(.06 + (i % 3) * .02, 8), b, (i % 2 ? 1 : -1) * .24, .1, .3 - i * .13);
    const cue = grupo(c, 0, .1, .42, -.75); pon(cue, capsula(.1, .4), m, 0, 0, .22, PI / 2); const cab = grupo(cue, 0, 0, .5, .75); pon(cab, esf(.16), m).scale.set(1.1, .8, 1.3); [-.1, .1].forEach(x => pon(cab, esf(.03, 8), G.brillo(0xccff44), x, .08, .12)); const pet = [0, 1, 2, 3].map(i => { const a = grupo(cab, 0, -.02, .16, 0, 0, i * PI / 2 + .78); const p = grupo(a, 0, .05, 0); pon(p, cono(.07, .2, 5), n, 0, .02, .09, PI / 2); return p; }); pon(cab, esf(.06), b, 0, -.02, .17);
    const pat = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, z], i) => { const a = hueso(c, .085, .06, .45, n, s * .26, -.02, z * .32), q = hueso(a.fin, .055, .035, .5, n); a.rotation.z = s * .7; q.rotation.z = -s * .75; return { a, q, i }; }), col = cola(c, 6, .07, .13, m, 0, 0, -.42);
    return { g, anima(q, dt, t) { pat.forEach(p => { const k = q.fase + (p.i % 3 ? PI : 0); p.a.rotation.x = Math.sin(k) * .5 * Math.min(1, q.v); }); bolsa.scale.setScalar(1 + Math.sin(t * 2.5 + q.id) * .06 + q.golpe * .25); b.emissiveIntensity = 1 + q.golpe * 2; cue.rotation.x = -.75 - q.golpe * .3 + Math.sin(t * 1.3) * .06; pet.forEach(p => { p.rotation.x = -.15 - q.golpe * .9 - (q.caza ? .25 : 0); }); c.position.y = .75 + Math.sin(t * 2) * .02; col.forEach((c, i) => { c.rotation.y = Math.sin(t * 2 - i * .5) * .25; c.rotation.x = (q.recoge || 0) * .6; }); } };
  },
  // Aparece de la nada; no soporta la luz
  espectro() {
    const g = new R.Group(), m = new R.MeshPhongMaterial({ color: 0x0b0d16, emissive: 0x0a1024, transparent: true, opacity: .9, specular: 0x6688ff, shininess: 40, side: R.DoubleSide }), o = new R.MeshBasicMaterial({ color: 0xddeeff, transparent: true }), c = grupo(g, 0, 1.45, 0); pon(c, esf(.17), m, 0, .3).scale.set(.85, 1.2, 1); [-.06, .06].forEach(x => pon(c, esf(.028, 8), o, x, .32, .15)); pon(c, esf(.05, 8), o, 0, .2, .14).scale.set(.8, 1.9, .5); pon(c, cono(.38, 1.1, 9), m, 0, -.35);
    const tir = []; for (let i = 0; i < 11; i++) { const a = i * PI * 2 / 11, p = grupo(c, Math.cos(a) * .3, -.75, Math.sin(a) * .3); pon(p, cono(.07, .7, 4), m, 0, -.25, 0, PI); tir.push(p); } const bra = [-1, 1].map(s => { const a = hueso(c, .05, .035, .5, m, s * .2, .05, 0), b = hueso(a.fin, .035, .02, .5, m); for (let i = 0; i < 4; i++) pon(b.fin, cono(.013, .3, 4), m, (i - 1.5) * .035, -.14, 0, PI, 0, (i - 1.5) * .15); return { a, b, s }; });
    return { g, anima(q, dt, t) { const k = q.vis === undefined ? 1 : q.vis; m.opacity = .9 * k; o.opacity = k; c.position.y = 1.45 + Math.sin(t * 2 + q.id) * .09; c.rotation.x = .15 + q.golpe * .3; tir.forEach((p, i) => { p.rotation.x = Math.sin(t * 3 + i) * .25; p.rotation.z = Math.cos(t * 2.6 + i * 2) * .25; }); bra.forEach(b => { b.a.rotation.x = -1.15 - q.golpe * .7 + Math.sin(t * 1.6 + b.s) * .12; b.a.rotation.z = b.s * .25; b.b.rotation.x = -.35; }); } };
  },
  // La madre de los acechadores
  reina() {
    const base = MODELO.acechador(), g = new R.Group(), e = grupo(g, 0, 0, 0); e.add(base.g); e.scale.setScalar(1.85); const m = piel(0x1a1512, { specular: 0xcc9977, shininess: 120 }), h = piel(0x5a3a28); const cr = grupo(e, 0, 1.72, .28, -.35);
    for (let i = -4; i <= 4; i++) { const a = grupo(cr, 0, 0, -.05, 0, 0, -i * .3); pon(a, cono(.11, .85 - Math.abs(i) * .06, 4), i % 2 ? h : m, 0, .42, -.12, -.35).scale.set(1, 1, .28); } const ex = [-1, 1].map(s => { const a = hueso(e, .04, .03, .35, m, s * .16, 1.25, .28), b = hueso(a.fin, .03, .02, .32, m); pon(b.fin, cono(.03, .3, 5), h, 0, -.13, 0, PI); return { a, b, s }; }); [-.07, .07].forEach(x => pon(cr, esf(.022, 8), G.brillo(0xff3311), x, -.1, .2));
    return { g, anima(q, dt, t) { base.anima({ ...q, conducto: false, v: q.v * .8 }, dt, t); ex.forEach(b => { b.a.rotation.x = -1 + Math.sin(t * 3 + b.s) * .2 - q.golpe; b.b.rotation.x = -.7; }); } };
  },
};
G.criatura = t => { const c = MODELO[t](); c.g.traverse(o => { if (o.isMesh) { o.castShadow = t !== 'espectro'; o.receiveShadow = true; } }); return c; };
})();
