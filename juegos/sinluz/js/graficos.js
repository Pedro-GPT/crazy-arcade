// Todo lo que se ve de la nave: texturas dibujadas a mano, paredes, muebles, objetos y manos.
(function () {
'use strict';
const G = window.Graficos = {}, R = THREE, PI = Math.PI;
let semilla = 7; const az = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647; // azar fijo: la nave siempre igual
const az2 = (a, b) => a + az() * (b - a);

// ---------- texturas ----------
function lienzo(n, f, color) {
  const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n);
  const t = new R.CanvasTexture(c); t.wrapS = t.wrapT = R.RepeatWrapping; t.anisotropy = 4; if (color) t.colorSpace = R.SRGBColorSpace; return t;
}
function ruido(g, n, k, a) { for (let i = 0; i < k; i++) { const v = az() > .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${az() * a})`; g.fillRect(az() * n, az() * n, 1 + az() * 3, 1 + az() * 3); } }
function manchas(g, n, k, col) { for (let i = 0; i < k; i++) { const x = az() * n, y = az() * n, r = 8 + az() * 50, d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, col); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); } }
function par(dib, n = 256) { const s = semilla; const map = lienzo(n, (g, n) => dib(g, n, false), true); semilla = s; return { map, bumpMap: lienzo(n, (g, n) => dib(g, n, true)) }; }
const placa = (g, x, y, w, h, relieve, base) => {
  g.fillStyle = relieve ? '#999' : base; g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle = relieve ? '#ddd' : 'rgba(255,255,255,.16)'; g.fillRect(x + 2, y + 2, w - 4, 2); g.fillStyle = relieve ? '#333' : 'rgba(0,0,0,.35)'; g.fillRect(x + 2, y + h - 4, w - 4, 2);
  g.fillStyle = relieve ? '#fff' : 'rgba(0,0,0,.4)'; [[8, 8], [w - 10, 8], [8, h - 10], [w - 10, h - 10]].forEach(([a, b]) => { g.beginPath(); g.arc(x + a, y + b, 2.4, 0, 7); g.fill(); });
};
const dibPared = (g, n, r) => {
  g.fillStyle = r ? '#000' : '#15181c'; g.fillRect(0, 0, n, n);
  placa(g, 0, 0, n, 90, r, '#6d757c'); placa(g, 0, 90, n / 2, 100, r, '#7c858b'); placa(g, n / 2, 90, n / 2, 100, r, '#737c83'); placa(g, 0, 190, n, 66, r, '#4d5459');
  for (let i = 0; i < 7; i++) { g.fillStyle = r ? '#111' : '#1b1e21'; g.fillRect(150, 106 + i * 10, 84, 5); }
  if (!r) { g.fillStyle = '#a8641c'; g.fillRect(4, 180, n - 8, 6); manchas(g, n, 9, 'rgba(60,30,10,.35)'); manchas(g, n, 6, 'rgba(0,0,0,.5)'); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(40,20,10,.3)'; g.fillRect(az() * n, az() * n, 2, 20 + az() * 60); } }
  ruido(g, n, 1500, r ? .12 : .08);
};
const dibSuelo = (g, n, r) => {
  g.fillStyle = r ? '#111' : '#0c0e10'; g.fillRect(0, 0, n, n);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { placa(g, i * 128, j * 128, 128, 128, r, (i + j) % 2 ? '#474c51' : '#3e4347');
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { g.save(); g.translate(i * 128 + 24 + a * 16, j * 128 + 24 + b * 16); g.rotate((a + b) % 2 ? .8 : -.8); g.fillStyle = r ? '#eee' : '#5b6167'; g.fillRect(-5, -1.5, 10, 3); g.restore(); } }
  if (!r) { manchas(g, n, 12, 'rgba(0,0,0,.5)'); manchas(g, n, 4, 'rgba(70,40,15,.35)'); } ruido(g, n, 1200, .08);
};
const dibTecho = (g, n, r) => { g.fillStyle = r ? '#222' : '#1c1f22'; g.fillRect(0, 0, n, n); placa(g, 0, 0, n, 128, r, '#33383c'); placa(g, 0, 128, n, 128, r, '#2b2f33'); for (let i = 0; i < 12; i++) { g.fillStyle = r ? '#000' : '#0d0f10'; g.fillRect(20, 24 + i * 7, n - 40, 3); } ruido(g, n, 900, .08); };
const dibDucto = (g, n, r) => { g.fillStyle = r ? '#888' : '#7b8286'; g.fillRect(0, 0, n, n); for (let i = 0; i < 8; i++) { g.fillStyle = r ? '#fff' : '#a2a9ad'; g.fillRect(0, i * 32, n, 3); g.fillStyle = r ? '#000' : '#3a3f42'; g.fillRect(0, i * 32 + 4, n, 3); } if (!r) { manchas(g, n, 14, 'rgba(20,15,10,.5)'); } ruido(g, n, 900, .1); };
const dibCarne = (g, n, r) => { g.fillStyle = r ? '#777' : '#666'; g.fillRect(0, 0, n, n); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${az() > .5 ? '255,255,255' : '0,0,0'},.25)`; g.lineWidth = 1 + az() * 5; g.beginPath(); const x = az() * n, y = az() * n; g.moveTo(x, y); g.bezierCurveTo(x + az2(-60, 60), y + az2(-60, 60), x + az2(-60, 60), y + az2(-60, 60), x + az2(-90, 90), y + az2(-90, 90)); g.stroke(); } };

const M = G.mat = {}; const f = (c, o = {}) => new R.MeshPhongMaterial({ color: c, shininess: 30, specular: 0x222222, ...o });
G.brillo = (c, k = 1) => new R.MeshBasicMaterial({ color: new R.Color(c).multiplyScalar(k) });
G.preparar = () => {
  const d = R.DoubleSide;
  M.pared = f(0xffffff, { ...par(dibPared), bumpScale: 2.5, side: d, specular: 0x444a50, shininess: 40 });
  M.suelo = f(0xffffff, { ...par(dibSuelo), bumpScale: 2, side: d, specular: 0x667077, shininess: 60 });
  M.techo = f(0xffffff, { ...par(dibTecho), bumpScale: 2, side: d });
  M.ducto = f(0xffffff, { ...par(dibDucto), bumpScale: 1.5, side: d, specular: 0x889099, shininess: 70 });
  const carne = par(dibCarne); M.bumpCarne = carne.bumpMap;
  M.metal = f(0x8b9298, { specular: 0x99a0a5, shininess: 80 }); M.oscuro = f(0x2a2e33, { specular: 0x555555 }); M.negro = f(0x0c0d0f, { specular: 0x666666, shininess: 90 });
  M.blanco = f(0xd5d8da); M.naranja = f(0xd9681d); M.rojo = f(0xb3201c, { specular: 0x774444 }); M.cobre = f(0xb8692e, { specular: 0xcc9966, shininess: 90 }); M.madera = f(0x8a4f24, { specular: 0x553311 });
  M.amarillo = f(0xc99a1c); M.verde = f(0x2f5a2a); M.tela = f(0x47525e); M.vidrio = f(0x9fd8ff, { transparent: true, opacity: .22, specular: 0xffffff, shininess: 120, depthWrite: false, side: d });
  M.liquido = new R.MeshPhongMaterial({ color: 0x1c7a3a, emissive: 0x0b5522, transparent: true, opacity: .6, depthWrite: false });
  M.pantalla = G.brillo(0x2bd1ff, .55); M.pantallaRoja = G.brillo(0xff3322, .6); M.cian = G.brillo(0x55f2ff); M.ledVerde = G.brillo(0x44ff88); M.ledBlanco = G.brillo(0xffe2a8); M.ledRojo = G.brillo(0xff3020);
  M.traje = f(0x7d858c, { bumpMap: M.bumpCarne, bumpScale: .4 }); M.guante = f(0x3b4149, { bumpMap: M.bumpCarne, bumpScale: 1.2, specular: 0x444444 });
  M.huevo = f(0x6b5a48, { bumpMap: M.bumpCarne, bumpScale: 4, specular: 0x99aa88, shininess: 70 }); M.baba = f(0x3a4a2a, { bumpMap: M.bumpCarne, bumpScale: 6, specular: 0xaabb99, shininess: 90 });
};

// ---------- piezas sueltas ----------
const pon = G.pon = (p, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new R.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; };
const caja = G.caja = (a, b, c) => new R.BoxGeometry(a, b, c), cil = G.cil = (a, b, h, n = 12, ab) => new R.CylinderGeometry(a, b, h, n, 1, ab), esf = G.esf = (r, n = 14) => new R.SphereGeometry(r, n, Math.max(6, n - 4)), toro = (r, t, a) => new R.TorusGeometry(r, t, 8, 22, a), capsula = G.capsula = (r, l) => new R.CapsuleGeometry(r, l, 4, 10), cono = G.cono = (r, h, n = 8) => new R.ConeGeometry(r, h, n);

// ---------- la nave ----------
function Malla() { const p = [], uv = [], nn = [], ii = []; return {
  q(a, b, c, d, u, v, u0 = 0, v0 = 0) { // cuatro esquinas en orden; u y v en metros
    const i = p.length / 3, e1 = new R.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new R.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2]), n = e1.cross(e2).normalize();
    p.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) nn.push(n.x, n.y, n.z);
    uv.push(u0 / 2, v0 / 2, (u0 + u) / 2, v0 / 2, (u0 + u) / 2, (v0 + v) / 2, u0 / 2, (v0 + v) / 2); ii.push(i, i + 1, i + 2, i, i + 2, i + 3);
  },
  malla(mat) { const g = new R.BufferGeometry(); g.setAttribute('position', new R.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new R.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new R.Float32BufferAttribute(uv, 2)); g.setIndex(ii); const m = new R.Mesh(g, mat); m.receiveShadow = m.castShadow = true; return m; } }; }

function letrero(txt, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#05080a'; g.fillRect(0, 0, 512, 64); g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(3, 3, 506, 58);
  g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 36; do g.font = `bold ${s--}px "Arial Narrow",Arial,sans-serif`; while (g.measureText(txt).width > 480); g.fillText(txt, 256, 34);
  const t = new R.CanvasTexture(c); t.colorSpace = R.SRGBColorSpace; return new R.MeshBasicMaterial({ map: t, color: 0x777777 });
}
const COL_CIERRE = { azul: '#3f9bff', roja: '#ff4a3a', motor: '#ffb020', atascada: '#b9b9b9' };

G.nave = (mapa, puestos) => {
  const T = mapa.T, g = new R.Group(), P = Malla(), S = Malla(), C = Malla(), D = Malla(), puertas = [], rejas = [];
  // tabique entre la sala y un hueco: paredes a los lados y encima
  const esquina = (c, d) => { const x = c.x * T, z = c.y * T; return { n: [[x, z], [x + T, z]], s: [[x + T, z + T], [x, z + T]], e: [[x + T, z], [x + T, z + T]], o: [[x, z + T], [x, z]] }[d]; };
  const muro = (M, a, b, y0, y1, t0, t1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = t => a[0] + (b[0] - a[0]) * t, z = t => a[1] + (b[1] - a[1]) * t; M.q([x(t0), y0, z(t0)], [x(t1), y0, z(t1)], [x(t1), y1, z(t1)], [x(t0), y1, z(t0)], l * (t1 - t0), y1 - y0, l * t0, y0 * 2 / 3); };
  mapa.cas.forEach(c => {
    if (c.tipo === '#') return; const x = c.x * T, z = c.y * T, cx = x + 1, cz = z + 1;
    if (c.tipo === '.') {
      const t = c.sala.t; S.q([x, 0, z], [x, 0, z + T], [x + T, 0, z + T], [x + T, 0, z], 2, 2); C.q([x, t, z], [x + T, t, z], [x + T, t, z + T], [x, t, z + T], 2, 2);
      mapa.DIRS.forEach(d => { const o = mapa.en(c.x + mapa.DIR[d][0], c.y + mapa.DIR[d][1]), op = { n: 's', s: 'n', e: 'o', o: 'e' }[d]; if (o.tipo === '.') return; const [a, b] = esquina(c, d);
        if (o.tipo === '#' || !o.con[op]) return muro(P, a, b, 0, t, 0, 1);
        const m = o.tipo === 'D' ? .82 : .62, h = o.tipo === 'D' ? 2.3 : 1, k = (1 - m) / 2; muro(P, a, b, 0, t, 0, k); muro(P, a, b, 0, t, 1 - k, 1); muro(P, a, b, h, t, k, 1 - k); });
    } else if (c.tipo === 'D') {
      const v = c.puerta.eje === 'v', m = .82, pt = (l, f) => v ? [cx + l, cz + f] : [cx + f, cz + l];
      [-1, 1].forEach(s => muro(P, pt(m * s, -1), pt(m * s, 1), 0, 2.3, 0, 1));
      const e = [pt(-m, -1), pt(m, -1), pt(m, 1), pt(-m, 1)]; S.q(...e.map(q => [q[0], 0, q[1]]), 1.6, 2); C.q(...e.map(q => [q[0], 2.3, q[1]]), 1.6, 2);
      puertas.push(hojaPuerta(g, mapa, c.puerta, cx, cz));
    } else {
      const m = .62, h = 1; const plano = (M, y, a0, a1, b0, b1) => M.q([cx + a0, y, cz + b0], [cx + a1, y, cz + b0], [cx + a1, y, cz + b1], [cx + a0, y, cz + b1], a1 - a0, b1 - b0);
      [0, h].forEach(y => { plano(D, y, -m, m, -m, m); if (c.con.e) plano(D, y, m, 1, -m, m); if (c.con.o) plano(D, y, -1, -m, -m, m); if (c.con.s) plano(D, y, -m, m, m, 1); if (c.con.n) plano(D, y, -m, m, -1, -m); });
      const L = { n: [[-m, -m], [m, -m], [0, -1]], s: [[m, m], [-m, m], [0, 1]], e: [[m, -m], [m, m], [1, 0]], o: [[-m, m], [-m, -m], [-1, 0]] };
      mapa.DIRS.forEach(d => { const [a, b, s] = L[d], A = [cx + a[0], cz + a[1]], B = [cx + b[0], cz + b[1]]; if (!c.con[d]) return muro(D, A, B, 0, h, 0, 1); const w = 1 - m; [A, B].forEach(q => muro(D, q, [q[0] + s[0] * w, q[1] + s[1] * w], 0, h, 0, 1)); });
      if (c.rejas) for (const d in c.rejas) rejas.push(hojaReja(g, c.rejas[d], cx, cz, mapa.DIR[d]));
    }
  });
  g.add(P.malla(M.pared), S.malla(M.suelo), C.malla(M.techo), D.malla(M.ducto));
  tuberias(g, mapa); puestos.forEach(p => { const m = mueble(p.t); m.position.set(p.x, 0, p.z); m.rotation.y = p.g * PI / 2; m.traverse(o => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; }); g.add(m); p.malla = m; });
  suciedad(g, mapa);
  return { g, puertas, rejas };
};
function hojaPuerta(g, mapa, p, cx, cz) {
  const s = new R.Group(); s.position.set(cx, 0, cz); if (p.eje === 'h') s.rotation.y = PI / 2; g.add(s);
  const h = [-1, 1].map(l => { const a = new R.Group(); pon(a, caja(.82, 2.3, .12), M.metal, l * .41, 1.15, 0); pon(a, caja(.6, .7, .16), M.oscuro, l * .41, 1.55, 0); pon(a, caja(.1, 2.2, .17), M.amarillo, l * .07, 1.15, 0); pon(a, caja(.6, .08, .16), M.oscuro, l * .41, .6, 0); a.traverse(o => { o.castShadow = o.receiveShadow = true; }); s.add(a); return a; });
  const col = COL_CIERRE[p.cierre] || '#7fe9b0', led = G.brillo(col), leds = [-1, 1].map(l => pon(s, caja(.12, .2, .05), led, .95, 1.3, l * 1.02));
  [-1, 1].forEach(l => { const [dx, dy] = p.eje === 'v' ? [0, l] : [l, 0], otro = mapa.en(p.x - dx, p.y - dy).sala; const c = pon(s, new R.PlaneGeometry(1.7, .21), letrero((otro ? otro.n : '').toUpperCase(), col), 0, 2.46, l * 1.02); if (l < 0) c.rotation.y = PI; });
  return { p, h, led };
}
function hojaReja(g, r, cx, cz, d) {
  const a = new R.Group(); a.position.set(cx + d[0] * 1.01, .5, cz + d[1] * 1.01); a.rotation.y = Math.atan2(d[0], d[1]); const b = new R.Group(); a.add(b);
  pon(b, caja(1.3, .07, .05), M.metal, 0, .5); pon(b, caja(1.3, .07, .05), M.metal, 0, -.46); pon(b, caja(.07, 1, .05), M.metal, .62); pon(b, caja(.07, 1, .05), M.metal, -.62);
  for (let i = -4; i <= 4; i++) pon(b, caja(1.2, .035, .05), M.oscuro, 0, i * .1, 0, .5); pon(a, caja(.06, .06, .04), M.ledVerde, .72, .5, 0); g.add(a); return { r, b };
}
G.tiraReja = (h) => { h.b.rotation.x = PI / 2 - .08; h.b.position.set(.35, -.46, .75); h.b.rotation.z = .4; };
function tuberias(g, mapa) {
  mapa.SALAS.filter(s => s.pasillo).forEach(s => {
    const largo = s.w > s.h, l = (largo ? s.w : s.h) * 2, x = s.x * 2, z = s.y * 2;
    [[.25, s.t - .22, .11, M.cobre], [.55, s.t - .14, .07, M.metal], [3.72, s.t - .2, .14, M.oscuro]].forEach(([o, y, r, m]) => { const t = pon(g, cil(r, r, l, 8, true), m, largo ? x + l / 2 : x + o, y, largo ? z + o : z + l / 2, largo ? 0 : PI / 2, 0, largo ? PI / 2 : 0); t.receiveShadow = true; });
    for (let i = 2; i < l; i += 6) { const c = [caja(.18, s.t, .1), caja(.18, s.t, .1), caja(.18, .12, 4)]; const q = new R.Group(); q.position.set(largo ? x + i : x + 2, 0, largo ? z + 2 : z + i); if (!largo) q.rotation.y = PI / 2; pon(q, c[2], M.oscuro, 0, s.t - .06, 0);
      [-1, 1].forEach((k, j) => { const cc = mapa.casilla(q.position.x + (largo ? 0 : k * 3), q.position.z + (largo ? k * 3 : 0)); if (cc.tipo === '#') pon(q, c[j], M.oscuro, 0, s.t / 2, (largo ? k : -k) * 1.96); }); g.add(q); }
  });
}
function suciedad(g, mapa) { // charcos, sangre y baba por el suelo
  const tex = (col) => lienzo(128, (c, n) => { for (let i = 0; i < 26; i++) { const r = 4 + az() * 20, a = az() * 7, d = az() * 38; c.fillStyle = col; c.beginPath(); c.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r * (1 - d / 60), 0, 7); c.fill(); } }, true);
  const ms = ['rgba(60,3,2,.55)', 'rgba(10,10,12,.6)', 'rgba(70,90,20,.4)'].map(c => new R.MeshPhongMaterial({ map: tex(c), transparent: true, depthWrite: false, shininess: 140, specular: 0x999999, polygonOffset: true, polygonOffsetFactor: -2 }));
  const pl = new R.PlaneGeometry(1, 1), libres = mapa.cas.filter(c => c.tipo === '.');
  for (let i = 0; i < 110; i++) { const c = libres[Math.floor(az() * libres.length)], nido = ['cuarentena', 'invernadero', 'reciclaje'].includes(c.sala.id), m = pon(g, pl, ms[nido ? 2 : az() > .55 ? 0 : 1], c.x * 2 + az2(.4, 1.6), .012 + i * .0001, c.y * 2 + az2(.4, 1.6), -PI / 2, 0, az() * 6); const s = az2(.6, 2); m.scale.set(s, s, 1); }
  // baba colgando en el nido
  libres.filter(c => c.sala.id === 'cuarentena').forEach(c => { if (az() > .45) { const h = az2(.3, 1.1); pon(g, cono(az2(.08, .3), h, 7), M.baba, c.x * 2 + az() * 2, 3 - h / 2, c.y * 2 + az() * 2, PI); } });
}

// ---------- muebles ----------
function mueble(t) {
  const g = new R.Group();
  switch (t) {
    case 'capsula': pon(g, caja(1.1, .5, 1.9), M.oscuro, 0, .25); pon(g, caja(1, .1, 1.75), M.blanco, 0, .52); pon(g, cil(.48, .48, 1.7, 14), M.vidrio, 0, .58, 0, PI / 2); pon(g, caja(.5, .06, .3), M.tela, 0, .6, -.6); pon(g, caja(.3, .14, .04), M.pantallaRoja, 0, .3, .96); break;
    case 'camilla': pon(g, caja(.85, .1, 1.9), M.blanco, 0, .7); pon(g, caja(.7, .1, .35), M.tela, 0, .78, -.7); [[-.35, -.8], [.35, -.8], [-.35, .8], [.35, .8]].forEach(([x, z]) => pon(g, cil(.03, .03, .7, 6), M.metal, x, .35, z)); break;
    case 'armario': pon(g, caja(1.3, 2.1, .6), M.metal, 0, 1.05); [-1, 1].forEach(s => { pon(g, caja(.6, 1.95, .04), M.oscuro, s * .32, 1.05, .3); pon(g, caja(.03, .3, .05), M.metal, s * .08, 1.05, .34); }); break;
    case 'mesa': pon(g, caja(1.6, .07, .9), M.metal, 0, .78); [[-.7, -.35], [.7, -.35], [-.7, .35], [.7, .35]].forEach(([x, z]) => pon(g, caja(.07, .76, .07), M.oscuro, x, .38, z)); pon(g, caja(.4, .02, .3), M.pantalla, -.3, .83, 0, 0, .3); pon(g, cil(.05, .04, .1), M.blanco, .4, .86, .1); break;
    case 'consola': pon(g, caja(1.7, .8, .6), M.oscuro, 0, .4, -.1); pon(g, caja(1.7, .08, .55), M.metal, 0, .86, .1, .35); pon(g, caja(1.5, .5, .06), M.negro, 0, 1.1, -.3, -.2); pon(g, caja(.6, .34, .02), M.pantalla, -.38, 1.12, -.255, -.2); pon(g, caja(.6, .34, .02), M.pantallaRoja, .38, 1.12, -.255, -.2); for (let i = 0; i < 9; i++) pon(g, caja(.06, .03, .06), i % 3 ? M.ledBlanco : M.ledRojo, -.6 + i * .15, .92, .1 + (i % 2) * .1, .35); break;
    case 'litera': [.45, 1.35].forEach(y => { pon(g, caja(1, .08, 1.9), M.metal, 0, y); pon(g, caja(.9, .14, 1.8), M.tela, 0, y + .1); pon(g, caja(.6, .1, .35), M.blanco, 0, y + .2, -.7); }); [[-.47, -.92], [.47, -.92], [-.47, .92], [.47, .92]].forEach(([x, z]) => pon(g, caja(.06, 1.9, .06), M.oscuro, x, .95, z)); break;
    case 'caja': case 'cajas': { const c = (y, s, r, m) => { pon(g, caja(s, s * .9, s), m, 0, y, 0, 0, r); pon(g, caja(s * 1.03, .08, s * 1.03), M.oscuro, 0, y + s * .3, 0, 0, r); pon(g, caja(s * 1.03, .08, s * 1.03), M.oscuro, 0, y - s * .3, 0, 0, r); }; if (t === 'caja') c(.52, 1.12, 0, M.amarillo); else { c(.58, 1.28, 0, M.verde); c(1.56, .92, .3, M.metal); } break; }
    case 'bidon': pon(g, cil(.36, .36, 1.08, 16), M.rojo, 0, .54); [.3, .75].forEach(y => pon(g, toro(.365, .025), M.oscuro, 0, y, 0, PI / 2)); break;
    case 'tanque': pon(g, cil(.65, .68, .5, 18), M.oscuro, 0, .25); pon(g, cil(.65, .6, .4, 18), M.oscuro, 0, 2.4); pon(g, cil(.52, .52, 1.75, 18), M.liquido, 0, 1.35); pon(g, cil(.56, .56, 1.75, 18, true), M.vidrio, 0, 1.35); pon(g, capsula(.13, .4), M.huevo, 0, 1.4, 0, .4); pon(g, esf(.17), M.huevo, 0, 1.78, .1); break;
    case 'jardinera': pon(g, caja(1.7, .45, 1), M.metal, 0, .22); pon(g, caja(1.6, .05, .9), f(0x2a1a0e), 0, .46); for (let i = 0; i < 16; i++) { const h = az2(.35, 1.1); pon(g, cono(.09, h, 4), i % 5 ? M.verde : f(0x6a2a6a), az2(-.7, .7), .45 + h / 2, az2(-.36, .36), az2(-.4, .4), 0, az2(-.4, .4)); } break;
    case 'servidor': pon(g, caja(1, 2.3, 1), M.negro, 0, 1.15); for (let i = 0; i < 9; i++) { pon(g, caja(.86, .16, .03), M.oscuro, 0, .3 + i * .22, .5); pon(g, caja(.04, .04, .02), az() > .5 ? M.ledVerde : M.ledRojo, -.3 + az() * .5, .3 + i * .22, .525); } break;
    case 'estante': for (let i = 0; i < 4; i++) pon(g, caja(1.8, .05, .6), M.metal, 0, .15 + i * .66); [-1, 1].forEach(s => pon(g, caja(.05, 2.2, .6), M.oscuro, s * .88, 1.1)); for (let i = 0; i < 9; i++) pon(g, caja(az2(.15, .4), .3, .35), i % 2 ? M.verde : M.oscuro, az2(-.7, .7), .33 + (i % 3) * .66, 0); break;
    case 'huevo': { const m = pon(g, esf(.35, 16), M.huevo, 0, .42); m.scale.set(1, 1.3, 1); for (let i = 0; i < 4; i++) pon(g, cono(.12, .25, 5), M.huevo, Math.cos(i * PI / 2) * .1, .88, Math.sin(i * PI / 2) * .1, Math.sin(i * PI / 2) * .5, 0, -Math.cos(i * PI / 2) * .5); pon(g, esf(.09), G.brillo(0x99cc33, .5), 0, .85); break; }
    case 'prensa': pon(g, caja(1.7, .7, 1.7), M.amarillo, 0, .35); pon(g, caja(1.7, .5, 1.7), M.oscuro, 0, 2.15); [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]].forEach(([x, z]) => pon(g, cil(.09, .09, 1.3), M.metal, x, 1.3, z)); pon(g, caja(1.2, .4, 1.2), M.metal, 0, 1.6); break;
    case 'depurador': pon(g, cil(.8, .8, 2.4, 18), M.metal, 0, 1.3); for (let i = 0; i < 5; i++) pon(g, toro(.82, .06), M.cobre, 0, .4 + i * .45, 0, PI / 2); pon(g, caja(.4, .3, .05), M.pantalla, 0, 1.5, .8); break;
    case 'motor': {
      pon(g, caja(5.6, .5, 9.6), M.oscuro, 0, .25); const n = pon(g, cil(1.7, 1.7, 8.6, 26), M.metal, 0, 2.4, 0, PI / 2); g.anillos = [];
      for (let i = 0; i < 7; i++) { const a = new R.Group(); a.position.set(0, 2.4, -3.9 + i * 1.3); pon(a, toro(1.95, .17), i % 2 ? M.cobre : M.oscuro); for (let k = 0; k < 6; k++) pon(a, caja(.35, .55, .5), M.oscuro, Math.cos(k * PI / 3) * 2.05, Math.sin(k * PI / 3) * 2.05, 0, 0, 0, k * PI / 3); g.add(a); g.anillos.push(a); }
      g.luz = new R.MeshBasicMaterial({ color: 0x06090a }); [-1, 1].forEach(s => { pon(g, cil(1.2, 1.2, .3, 22), g.luz, 0, 2.4, s * 4.4, PI / 2); for (let i = 0; i < 4; i++) pon(g, cil(.14, .14, 2.2, 8), M.cobre, s * 2.3, 1.2, -3 + i * 2, 0, 0, s * .5); });
      g.huecos = []; for (let i = 0; i < 4; i++) { const h = new R.Group(); h.position.set(-2.7, 1.15, -2.4 + i * 1.6); pon(h, caja(.35, .9, .95), M.negro); pon(h, caja(.05, .95, .06), M.amarillo, -.17, 0, .5); pon(h, caja(.05, .95, .06), M.amarillo, -.17, 0, -.5); g.add(h); g.huecos.push(h); } break; }
    case 'reactor': { pon(g, cil(1.8, 1.8, .6, 24), M.oscuro, 0, .3); pon(g, cil(1.8, 1.4, .7, 24), M.oscuro, 0, 4.65); g.luz = new R.MeshBasicMaterial({ color: 0x0c4a5c }); pon(g, cil(.6, .6, 4, 18), g.luz, 0, 2.4); pon(g, cil(1.1, 1.1, 3.8, 20, true), M.vidrio, 0, 2.4); for (let i = 0; i < 6; i++) pon(g, caja(.2, 4, .3), M.metal, Math.cos(i * PI / 3) * 1.45, 2.4, Math.sin(i * PI / 3) * 1.45, 0, -i * PI / 3); break; }
    case 'nave': g.add(naveRepuesto()); break;
  }
  return g;
}
const naveRepuesto = G.naveRepuesto = () => { // morro hacia +x
  const g = new R.Group(), c = pon(g, capsula(1.25, 5), M.blanco, 0, 1.9, 0, 0, 0, PI / 2); c.scale.set(.95, 1, 1.25);
  pon(g, esf(1.02, 18), f(0x113344, { specular: 0xffffff, shininess: 140 }), 2.7, 2.35, 0).scale.set(1.4, .75, 1); pon(g, caja(6, .3, .3), M.naranja, -.2, 1.9, 1.52); pon(g, caja(6, .3, .3), M.naranja, -.2, 1.9, -1.52);
  [-1, 1].forEach(s => { pon(g, caja(2.6, .16, 1.7), M.metal, -1.6, 1.7, s * 1.95, 0, s * .25); pon(g, cil(.45, .6, 2, 16), M.oscuro, -3.3, 1.7, s * 1.9, 0, 0, PI / 2); pon(g, cil(.42, .42, .1, 16), M.pantalla, -4.32, 1.7, s * 1.9, 0, 0, PI / 2); pon(g, cil(.08, .08, .9, 8), M.metal, 1.8, .45, s * .8); pon(g, cil(.08, .08, .9, 8), M.metal, -2.4, .45, s * .9); });
  pon(g, caja(1.6, 1.1, .12), M.metal, -2.6, 3.4, 0, 0, 0, -.5); pon(g, caja(.1, 1.5, 1.1), M.oscuro, -3.72, 1.9, 0); g.piloto = pon(g, caja(.08, .1, 1), M.ledVerde, -3.76, 2.75, 0); return g; };

// ---------- objetos: agarre en el origen, se alargan hacia +y; las armas de fuego apuntan a -z ----------
G.objeto = t => {
  const g = new R.Group(); const p = (...a) => pon(g, ...a);
  switch (t) {
    case 'tuberia': p(cil(.028, .028, .95, 10), M.metal, 0, .35); p(cil(.042, .042, .1, 10), M.cobre, 0, .8); p(cil(.04, .04, .05, 10), M.cobre, 0, -.08); break;
    case 'llave': p(caja(.05, .6, .025), M.metal, 0, .25); p(toro(.075, .026, 4.4), M.metal, 0, .62, 0, 0, 0, 2.5); p(caja(.055, .22, .035), M.rojo, 0, .02); break;
    case 'hacha': p(caja(.04, .85, .05), M.madera, 0, .3); p(caja(.05, .16, .16), M.rojo, 0, .7, -.05); p(cono(.13, .16, 4), M.metal, 0, .7, -.2, -PI / 2, PI / 4).scale.set(.25, 1, 1); p(cono(.04, .14, 6), M.metal, 0, .7, .1, PI / 2); break;
    case 'cuchillo': p(caja(.035, .13, .03), M.negro); p(caja(.012, .24, .045), M.metal, 0, .19); p(cono(.03, .07, 4), M.metal, 0, .34).scale.set(.3, 1, 1); break;
    case 'sarten': p(caja(.04, .34, .025), M.negro, 0, .08); p(cil(.18, .15, .05, 22), M.oscuro, 0, .42, 0, PI / 2); p(cil(.16, .16, .01, 22), M.negro, 0, .42, .026, PI / 2); break;
    case 'guitarra': p(caja(.05, .6, .03), M.madera, 0, .2); p(caja(.08, .14, .03), M.negro, 0, -.12); { const a = p(cil(.2, .2, .1, 20), M.madera, 0, .78, 0, PI / 2); p(cil(.15, .15, .1, 20), M.madera, 0, .53, 0, PI / 2); p(cil(.065, .065, .102, 16), M.negro, 0, .64, .003, PI / 2); for (let i = 0; i < 4; i++) p(cil(.002, .002, .95, 4), M.blanco, -.015 + i * .01, .35, .056); } break;
    case 'extintor': p(cil(.09, .09, .42, 16), M.rojo, 0, .22); p(esf(.09), M.rojo, 0, .43); p(cil(.03, .03, .1), M.metal, 0, .52); p(caja(.03, .03, .16), M.negro, 0, .57, .04); p(caja(.184, .1, .184), M.blanco, 0, .22).scale.set(.8, 1, .8); break;
    case 'microscopio': p(caja(.18, .03, .22), M.negro, 0, .34); p(caja(.04, .34, .05), M.blanco, 0, .16, .06); p(cil(.03, .025, .2), M.blanco, 0, .1, -.05, .3); p(caja(.12, .02, .12), M.metal, 0, .25, -.03); break;
    case 'pala': p(cil(.02, .02, .95, 8), M.madera, 0, .3); p(caja(.2, .26, .015), M.metal, 0, .87); p(cono(.1, .1, 4), M.metal, 0, 1.04, 0, 0, PI / 4).scale.set(1.3, 1, .1); break;
    case 'telescopio': p(cil(.05, .06, .5, 14), M.blanco, 0, .3); p(cil(.065, .065, .3, 14), M.negro, 0, .65); p(cil(.035, .035, .12, 12), M.negro, 0, -.02); p(cil(.055, .055, .01, 14), M.pantalla, 0, .81); break;
    case 'pistola': p(caja(.04, .055, .24), M.oscuro, 0, .075, -.07); p(caja(.035, .13, .055), M.negro, 0, 0, .02, .2); p(cil(.012, .012, .04, 8), M.metal, 0, .08, -.2, PI / 2); p(caja(.01, .015, .015), M.ledRojo, 0, .11, -.17); break;
    case 'escopeta': p(cil(.02, .02, .7, 10), M.oscuro, 0, .09, -.4, PI / 2); p(cil(.018, .018, .6, 10), M.metal, 0, .05, -.36, PI / 2); p(caja(.05, .08, .26), M.oscuro, 0, .06, -.02); p(caja(.055, .055, .2), M.madera, 0, .045, -.38); p(caja(.04, .1, .28), M.madera, 0, .01, .22, -.25); break;
    case 'cortador': p(caja(.09, .1, .32), M.amarillo, 0, .08, -.12); p(caja(.035, .13, .05), M.negro, 0, -.02, .02, .2); [-.07, 0, .07].forEach(x => p(cil(.016, .012, .12, 8), M.cian, x, .08, -.33, PI / 2)); p(caja(.2, .03, .06), M.oscuro, 0, .08, -.28); break;
    case 'kit': p(caja(.32, .22, .12), M.blanco, 0, -.02, -.1); p(caja(.12, .04, .125), M.rojo, 0, -.02, -.1); p(caja(.04, .12, .125), M.rojo, 0, -.02, -.1); p(caja(.12, .03, .03), M.oscuro, 0, .11, -.1); break;
    case 'bengala': p(cil(.022, .022, .24, 10), M.rojo, 0, .08); p(cil(.024, .024, .04, 10), M.negro, 0, .2); break;
    case 'inyector': p(cil(.05, .05, .5, 12), M.metal, 0, .2); p(cono(.05, .16, 12), M.cobre, 0, .53); p(cil(.055, .055, .12, 12), M.cian, 0, .3); p(toro(.07, .015), M.cobre, 0, .1, 0, PI / 2); break;
    case 'bobina': for (let i = 0; i < 5; i++) p(toro(.13, .03), M.cobre, 0, .1 + i * .055, 0, PI / 2); p(cil(.08, .08, .36, 14), M.oscuro, 0, .2); p(cil(.04, .04, .38, 12), M.cian, 0, .2); break;
    case 'valvula': p(toro(.16, .028), M.rojo, 0, .3); [0, 1, 2].forEach(i => p(caja(.3, .03, .03), M.rojo, 0, .3, 0, 0, 0, i * PI / 3)); p(cil(.045, .045, .18), M.metal, 0, .3, 0, PI / 2); p(cil(.025, .025, .015), M.cian, 0, .3, .1, PI / 2); break;
    case 'nucleo': p(esf(.11, 16), M.cian, 0, .2); [0, 1, 2].forEach(i => p(toro(.15, .014), M.metal, 0, .2, 0, 0, i * PI / 3)); p(cil(.08, .1, .05), M.oscuro, 0, .36); p(cil(.1, .08, .05), M.oscuro, 0, .04); break;
    case 'linterna': p(cil(.028, .028, .22, 12), M.negro, 0, 0, 0, PI / 2); p(cil(.045, .03, .07, 14), M.negro, 0, 0, -.13, PI / 2); g.foco = p(cil(.04, .04, .005, 14), M.ledBlanco, 0, 0, -.168, PI / 2); break;
    case 'detector': p(caja(.18, .1, .26), M.oscuro, 0, .05); p(caja(.14, .01, .12), M.pantalla, 0, .105, .04); p(caja(.03, .16, .03), M.negro, .08, .1, -.12); break;
    case 'azul': case 'roja': p(caja(.2, .012, .13), G.brillo(t === 'azul' ? 0x2f7fff : 0xff3a2a, .8)); p(caja(.05, .014, .05), M.blanco, -.05, .001); break;
    case 'bateria': p(cil(.045, .045, .16, 12), M.negro, 0, .08); p(cil(.047, .047, .04, 12), M.ledVerde, 0, .1); p(cil(.02, .02, .02), M.metal, 0, .17); break;
    case 'balas': p(caja(.18, .1, .12), M.verde, 0, .05); [-1, 0, 1].forEach(i => p(cil(.012, .012, .06, 8), M.cobre, i * .045, .12)); break;
    case 'cartuchos': p(caja(.16, .08, .12), M.rojo, 0, .04); [-1, 0, 1].forEach(i => { p(cil(.018, .018, .07, 8), M.rojo, i * .045, .11); p(cil(.019, .019, .02, 8), M.cobre, i * .045, .085); }); break;
    case 'plasma': p(cil(.05, .05, .18, 12), M.oscuro, 0, .09); p(cil(.052, .052, .08, 12), M.cian, 0, .09); break;
  }
  return g;
};
const LED = { equipo: 'ledBlanco', municion: 'ledRojo', util: 'ledVerde', pieza: 'cian', golpe: 'ledBlanco', fuego: 'ledRojo' };
let halo; // un destello para que se intuyan en la oscuridad
G.cosaSuelo = (t, clase) => {
  halo = halo || lienzo(64, (g) => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.25, 'rgba(255,255,255,.35)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); });
  const g = new R.Group(), o = G.objeto(t); if (clase === 'golpe') { o.rotation.set(0, 0, PI / 2); o.position.set(.35, .06, 0); } else if (clase === 'fuego') { o.rotation.z = PI / 2; o.position.y = .05; } else if (t === 'kit') { o.rotation.x = -PI / 2; o.position.y = .1; } else o.position.y = .02;
  g.add(o); const col = M[LED[clase]].color; const s = new R.Sprite(new R.SpriteMaterial({ map: halo, color: col, blending: R.AdditiveBlending, depthWrite: false, transparent: true, opacity: .8 })); s.position.y = .16; s.scale.setScalar(clase === 'pieza' ? .6 : .26); g.add(s); g.halo = s; g.rotation.y = az() * 6; return g;
};

// ---------- las manos: lo único que siempre se ve ----------
G.manos = () => {
  const esc = new R.Scene(), cam = new R.PerspectiveCamera(58, 1, .01, 10); esc.add(new R.HemisphereLight(0x9fb8d0, 0x2a2018, 1.9)); const l = new R.PointLight(0xbfe0ff, 1.6, 4); l.position.set(0, .5, .1); esc.add(l);
  const fogonazo = new R.PointLight(0xffc070, 0, 4); fogonazo.position.set(.1, 0, -1); esc.add(fogonazo);
  const mano = s => { // s: 1 derecha, -1 izquierda. El puño mira a -z y el agarre va en vertical
    const g = new R.Group(), puno = new R.Group(); g.add(puno); g.puno = puno; puno.rotation.x = -.3;
    pon(puno, capsula(.042, .035), M.guante, .012 * s, 0, .035, 0, 0, PI / 2).scale.set(1.15, 1, .8);
    g.dedos = []; for (let i = 0; i < 4; i++) { const y = .034 - i * .023, r = .0135 - i * .0008; const d = new R.Group(); pon(d, capsula(r, .034), M.guante, .034 * s, y, -.008, PI / 2, 0, 0); pon(d, capsula(r, .03), M.guante, .012 * s, y, -.034, 0, 0, PI / 2); pon(d, capsula(r * .95, .022), M.guante, -.016 * s, y, -.018, PI / 2, .3 * s, 0); pon(d, esf(r * 1.15, 8), M.naranja, .034 * s, y, -.032); puno.add(d); g.dedos.push(d); }
    pon(puno, capsula(.016, .04), M.guante, -.022 * s, .048, .012, 1.2, .5 * s, 0); pon(puno, capsula(.0145, .024), M.guante, -.012 * s, .056, -.022, 1.5, -.5 * s, 0);
    pon(g, cil(.046, .052, .05, 16), M.oscuro, .012 * s, 0, .1, PI / 2); pon(g, toro(.05, .009), M.naranja, .012 * s, 0, .125); pon(g, cil(.052, .064, .34, 18), M.traje, .012 * s, 0, .29, PI / 2); pon(g, toro(.056, .007), M.naranja, .012 * s, 0, .235); pon(g, toro(.059, .005), M.oscuro, .012 * s, 0, .3);
    return g; };
  const der = mano(1), izq = mano(-1); esc.add(der, izq);
  // pulsera con la vida
  const c = document.createElement('canvas'); c.width = 128; c.height = 80; const tex = new R.CanvasTexture(c); tex.colorSpace = R.SRGBColorSpace; const reloj = new R.Group(); reloj.position.set(-.01, .062, .1); reloj.rotation.x = .5; pon(reloj, caja(.085, .018, .062), M.negro); pon(reloj, new R.PlaneGeometry(.076, .05), new R.MeshBasicMaterial({ map: tex }), 0, .0095, 0, -PI / 2); izq.add(reloj);
  const linterna = G.objeto('linterna'); linterna.position.set(0, 0, -.02); linterna.visible = false; izq.puno.add(linterna);
  let ult = ''; const pinta = (vida, bat, t) => { const k = Math.ceil(vida) + '|' + Math.ceil(bat) + '|' + Math.floor(t * 8); if (k === ult) return; ult = k; const g = c.getContext('2d'), col = vida > 60 ? '#5effa0' : vida > 28 ? '#ffc83a' : '#ff4433'; g.fillStyle = '#04100c'; g.fillRect(0, 0, 128, 80); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); for (let x = 0; x < 128; x += 2) { const f = (x / 64 + t * (vida > 28 ? 1.1 : 2)) % 1, y = 26 - (f > .4 && f < .46 ? 20 : f >= .46 && f < .52 ? -14 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.fillStyle = col; g.font = 'bold 28px Arial'; g.fillText(Math.ceil(vida) + '%', 8, 70); g.fillStyle = '#6cc8ff'; g.fillRect(84, 52, 36 * bat / 100, 14); g.strokeStyle = '#6cc8ff'; g.lineWidth = 2; g.strokeRect(84, 52, 36, 14); tex.needsUpdate = true; };
  return { esc, cam, der, izq, linterna, fogonazo, pinta };
};

// ---------- la huida ----------
G.final = () => {
  const esc = new R.Scene(), cam = new R.PerspectiveCamera(55, 1, .1, 4000); const p = []; for (let i = 0; i < 2600; i++) { const v = new R.Vector3(az() - .5, az() - .5, az() - .5).normalize().multiplyScalar(1500); p.push(v.x, v.y, v.z); }
  const gs = new R.BufferGeometry(); gs.setAttribute('position', new R.Float32BufferAttribute(p, 3)); esc.add(new R.Points(gs, new R.PointsMaterial({ color: 0xffffff, size: 3 })));
  const sol = new R.DirectionalLight(0xfff2dd, 3.2); sol.position.set(-6, 4, 5); esc.add(sol, new R.AmbientLight(0x334455, .6));
  const mapaT = lienzo(1024, (g, n) => { g.fillStyle = '#0d3f86'; g.fillRect(0, 0, n, n); for (let k = 0; k < 9; k++) { const x = az() * n, y = n * (.2 + az() * .6); for (let i = 0; i < 90; i++) { g.fillStyle = ['#3d6b2b', '#57813a', '#94824a', '#2f5a2a'][i % 4]; const a = az() * 7, r = az() * 105; for (const o of [-n, 0, n]) { g.beginPath(); g.arc(x + Math.cos(a) * r * 1.3 + o, y + Math.sin(a) * r, 6 + az() * 22, 0, 7); g.fill(); } } } g.fillStyle = '#eef6ff'; g.fillRect(0, 0, n, 50); g.fillRect(0, n - 60, n, 60); for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,255,255,${az() * .35})`; g.beginPath(); g.ellipse(az() * n, az() * n, 20 + az() * 70, 4 + az() * 12, 0, 0, 7); g.fill(); } }, true);
  const tierra = pon(esc, new R.SphereGeometry(120, 48, 32), new R.MeshPhongMaterial({ map: mapaT, shininess: 12 }), 30, -20, -620); pon(esc, new R.SphereGeometry(125, 48, 32), new R.MeshBasicMaterial({ color: 0x55aaff, transparent: true, opacity: .13, side: R.BackSide }), 30, -20, -620);
  const vieja = new R.Group(); pon(vieja, caja(16, 9, 50), M.metal); pon(vieja, caja(26, 5, 18), M.oscuro, 0, 0, 14); pon(vieja, caja(9, 6, 14), M.metal, 0, 6, -14); for (let i = 0; i < 4; i++) pon(vieja, cil(2.6, 3.4, 7, 14), M.oscuro, -9 + i * 6, 0, 28, PI / 2); for (let i = 0; i < 40; i++) pon(vieja, caja(.6, .4, .1), M.ledRojo, 8.05, az2(-3, 3), az2(-22, 22), 0, PI / 2); vieja.position.set(0, 0, 60); esc.add(vieja);
  const nave = new R.Group(), n = naveRepuesto(); n.rotation.y = PI / 2; n.position.y = -1.9; nave.add(n); esc.add(nave); [-1.9, 1.9].forEach(x => pon(nave, cono(.4, 4, 12), new R.MeshBasicMaterial({ color: 0x66ddff, transparent: true, opacity: .7, blending: R.AdditiveBlending }), x, -.2, 6.3, PI / 2));
  const boom = pon(esc, esf(1, 24), new R.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: R.AdditiveBlending }), 0, 0, 60);
  return { esc, cam, paso(t, asp) { cam.aspect = asp; cam.updateProjectionMatrix(); const z = 30 - t * t * 1.3; nave.position.set(Math.sin(t * .5) * 2, 6 + t * .4, z); nave.rotation.z = Math.sin(t * .8) * .2; const e = Math.max(0, t - 5); vieja.visible = e < .35; boom.scale.setScalar(1 + e * 65); boom.material.opacity = e ? Math.max(0, 1 - e / 2.6) : 0; if (t < 7.5) { cam.position.set(nave.position.x + 9, nave.position.y + 3, z - 16); cam.lookAt(nave.position.x, nave.position.y - 1, z + 10); } else { cam.position.set(nave.position.x - 4, nave.position.y + 4, z + 17); cam.lookAt(20, -8, z - 160); } tierra.rotation.y = t * .03; return e > 0 && e < .1; } };
};
})();
