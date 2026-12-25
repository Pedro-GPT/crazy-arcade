// La nave: habitaciones, pasillos, puertas y conductos. Sin gráficos: también lo usan las pruebas.
(function (raiz) {
'use strict';
const T = 2;                 // metros por casilla
const ANCHO = 57, ALTO = 43; // casillas

// x, y, ancho, alto (en casillas) y altura del techo en metros
const SALAS = [
  { id: 'crio',        n: 'Sala de criosueño',      x: 10, y: 11, w: 6, h: 6, t: 3 },
  { id: 'enfermeria',  n: 'Enfermería',             x: 17, y: 11, w: 6, h: 6, t: 3 },
  { id: 'laboratorio', n: 'Laboratorio',            x: 24, y: 9,  w: 8, h: 8, t: 3 },
  { id: 'invernadero', n: 'Invernadero',            x: 33, y: 9,  w: 8, h: 8, t: 4 },
  { id: 'puente',      n: 'Puente de mando',        x: 2,  y: 15, w: 7, h: 8, t: 3.4 },
  { id: 'dormitorios', n: 'Dormitorios',            x: 10, y: 21, w: 7, h: 6, t: 3 },
  { id: 'comedor',     n: 'Comedor',                x: 18, y: 21, w: 8, h: 7, t: 3 },
  { id: 'armeria',     n: 'Armería',                x: 27, y: 21, w: 5, h: 5, t: 3 },
  { id: 'almacen',     n: 'Almacén de carga',       x: 33, y: 21, w: 9, h: 7, t: 4 },
  { id: 'comunicaciones', n: 'Comunicaciones',      x: 10, y: 3,  w: 6, h: 5, t: 3 },
  { id: 'observatorio', n: 'Observatorio',          x: 24, y: 1,  w: 8, h: 4, t: 3.4 },
  { id: 'servidores',  n: 'Servidores',             x: 34, y: 1,  w: 8, h: 4, t: 3 },
  { id: 'reactor',     n: 'Reactor',                x: 47, y: 4,  w: 8, h: 8, t: 5 },
  { id: 'motores',     n: 'Sala de motores',        x: 47, y: 13, w: 8, h: 13, t: 6 },
  { id: 'refrigeracion', n: 'Refrigeración',        x: 47, y: 27, w: 8, h: 7, t: 3.4 },
  { id: 'cuarentena',  n: 'Cuarentena',             x: 10, y: 32, w: 8, h: 6, t: 3 },
  { id: 'reciclaje',   n: 'Reciclaje',              x: 20, y: 32, w: 8, h: 6, t: 3 },
  { id: 'hangar',      n: 'Hangar',                 x: 30, y: 32, w: 14, h: 9, t: 7 },
  // pasillos
  { id: 'p1', n: 'Pasillo central',  x: 10, y: 18, w: 36, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p2', n: 'Pasillo norte',    x: 17, y: 6,  w: 29, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p3', n: 'Pasillo sur',      x: 7,  y: 29, w: 39, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p4', n: 'Pasillo de popa',  x: 43, y: 8,  w: 2, h: 21, t: 2.8, pasillo: 1 },
  { id: 'p5', n: 'Pasillo de proa',  x: 7,  y: 5,  w: 2, h: 9,  t: 2.8, pasillo: 1 },
  { id: 'p6', n: 'Pasillo de babor', x: 7,  y: 24, w: 2, h: 5,  t: 2.8, pasillo: 1 },
];

// eje: 'v' se cruza de norte a sur, 'h' de oeste a este.
// cierre: null (normal), 'azul', 'roja', 'motor' o 'atascada' (solo se abre desde el lado `desde`)
const PUERTAS = [
  { x: 12, y: 17, eje: 'v', cierre: 'atascada', desde: 's' },
  { x: 19, y: 17, eje: 'v' },
  { x: 28, y: 17, eje: 'v', cierre: 'azul' },
  { x: 36, y: 17, eje: 'v' },
  { x: 9,  y: 18, eje: 'h' },
  { x: 13, y: 20, eje: 'v' },
  { x: 21, y: 20, eje: 'v' },
  { x: 29, y: 20, eje: 'v', cierre: 'atascada', desde: 's' , sur: 1 },
  { x: 37, y: 20, eje: 'v' },
  { x: 26, y: 8,  eje: 'v', cierre: 'azul' },
  { x: 38, y: 8,  eje: 'v' },
  { x: 28, y: 5,  eje: 'v' },
  { x: 38, y: 5,  eje: 'v', cierre: 'atascada', desde: 'n' },
  { x: 16, y: 6,  eje: 'h' },
  { x: 9,  y: 6,  eje: 'h' },
  { x: 22, y: 28, eje: 'v' },
  { x: 37, y: 28, eje: 'v' },
  { x: 7,  y: 23, eje: 'v' },
  { x: 7,  y: 14, eje: 'v' },
  { x: 46, y: 19, eje: 'h' },
  { x: 46, y: 7,  eje: 'h', cierre: 'roja' },
  { x: 50, y: 12, eje: 'v', cierre: 'roja' },
  { x: 50, y: 26, eje: 'v' },
  { x: 46, y: 30, eje: 'h' },
  { x: 14, y: 31, eje: 'v', cierre: 'atascada', desde: 's' },
  { x: 24, y: 31, eje: 'v' },
  { x: 36, y: 31, eje: 'v', cierre: 'motor' },
];

// Conductos del aire. Cada tramo une dos casillas en línea recta. Las bocas llevan rejilla.
const CONDUCTOS = [
  { tramos: [[9, 9, 23, 9], [11, 10, 11, 10], [20, 10, 20, 10], [18, 8, 18, 8]],
    bocas: [[9, 9, 'o'], [23, 9, 'e'], [11, 10, 's'], [20, 10, 's'], [18, 8, 'n']] },
  { tramos: [[32, 12, 32, 12]], bocas: [[32, 12, 'e'], [32, 12, 'o']] },
  { tramos: [[26, 27, 32, 27], [29, 26, 29, 26]], bocas: [[26, 27, 'o'], [32, 27, 'e'], [29, 26, 'n']] },
  { tramos: [[14, 39, 24, 39], [14, 38, 14, 38], [24, 38, 24, 38]], bocas: [[14, 38, 'n'], [24, 38, 'n']] },
  { tramos: [[32, 2, 33, 2]], bocas: [[32, 2, 'o'], [33, 2, 'e']] },
  { tramos: [[42, 2, 50, 2], [50, 3, 50, 3]], bocas: [[42, 2, 'o'], [50, 3, 's']] },
];

const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] };
const DIRS = ['n', 's', 'e', 'o'];

function crear() {
  const cas = new Array(ANCHO * ALTO);
  const ix = (x, y) => y * ANCHO + x;
  for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) cas[ix(x, y)] = { x, y, tipo: '#', c: null };
  const en = (x, y) => (x < 0 || y < 0 || x >= ANCHO || y >= ALTO) ? { x, y, tipo: '#' } : cas[ix(x, y)];
  SALAS.forEach(s => {
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
      const c = en(x, y); if (c.tipo === '#') { c.tipo = '.'; c.sala = s; }
    }
  });
  const puertas = PUERTAS.map((p, i) => {
    const d = { ...p, i, abierta: false, a: 0, forzada: false, cierre: p.cierre || null };
    const c = en(p.x, p.y); c.tipo = 'D'; c.puerta = d; c.con = p.eje === 'v' ? { n: 1, s: 1 } : { e: 1, o: 1 };
    return d;
  });
  const rejillas = [];
  CONDUCTOS.forEach((co, k) => {
    co.tramos.forEach(([x0, y0, x1, y1]) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = en(x, y); c.tipo = 'v'; c.red = k; c.con = {}; }
    });
    co.bocas.forEach(([x, y, d]) => {
      const r = { i: rejillas.length, x, y, d, abierta: false };
      rejillas.push(r); const c = en(x, y); (c.rejas = c.rejas || {})[d] = r; c.con[d] = 1;
    });
  });
  cas.forEach(c => { if (c.tipo === 'v') DIRS.forEach(d => { if (en(c.x + DIR[d][0], c.y + DIR[d][1]).tipo === 'v') c.con[d] = 1; }); });

  const cajas = []; // muebles que estorban: {x0,z0,x1,z1,alto}
  const M = { T, ANCHO, ALTO, SALAS, DIR, DIRS, cas, en, puertas, rejillas, cajas };
  M.casilla = (x, z) => en(Math.floor(x / T), Math.floor(z / T));
  M.centro = (x, y) => [x * T + T / 2, y * T + T / 2];
  M.ponCaja = (x, z, ax, az, alto) => {
    const b = { x0: x - ax / 2, x1: x + ax / 2, z0: z - az / 2, z1: z + az / 2, alto }; cajas.push(b);
    for (let cy = Math.floor(b.z0 / T); cy <= Math.floor(b.z1 / T); cy++) for (let cx = Math.floor(b.x0 / T); cx <= Math.floor(b.x1 / T); cx++) {
      const c = en(cx, cy); if (c.tipo === '.') { (c.cajas = c.cajas || []).push(b); c.mueble = true; }
    }
    return b;
  };
  // ¿Hay algo sólido en este punto? `grande` = no cabe por los conductos
  M.solido = (x, z, grande) => {
    const c = M.casilla(x, z);
    if (c.tipo === '#') return true;
    if (c.tipo === '.') { if (c.cajas) for (const b of c.cajas) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true; return false; }
    const lx = x - (c.x * T + 1), lz = z - (c.y * T + 1);
    if (c.tipo === 'D') {
      const l = c.puerta.eje === 'v' ? lx : lz, f = c.puerta.eje === 'v' ? lz : lx;
      if (Math.abs(l) > 0.82) return true;
      return c.puerta.a < 0.7 && Math.abs(f) < 0.15;
    }
    if (grande) return true;
    const m = 0.62;
    if (c.rejas) for (const d in c.rejas) if (!c.rejas[d].abierta) { const p = lx * DIR[d][0] + lz * DIR[d][1]; if (p > 0.85) return true; }
    if (Math.abs(lx) < m && Math.abs(lz) < m) return false;
    if (lx >= m) return !(c.con.e && Math.abs(lz) < m);
    if (lx <= -m) return !(c.con.o && Math.abs(lz) < m);
    return !((lz > 0 ? c.con.s : c.con.n) && Math.abs(lx) < m);
  };
  const RUEDA = []; for (let i = 0; i < 12; i++) RUEDA.push([Math.cos(i * Math.PI / 6), Math.sin(i * Math.PI / 6)]);
  M.choca = (x, z, r, grande) => { for (const [a, b] of RUEDA) if (M.solido(x + a * r, z + b * r, grande)) return true; return false; };
  // Mueve un cuerpo redondo resbalando por las paredes. Devuelve true si algo le frenó.
  M.mover = (o, dx, dz, r, grande) => {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12)); let t = false; dx /= n; dz /= n;
    for (let i = 0; i < n; i++) {
      if (!M.choca(o.x + dx, o.z, r, grande)) o.x += dx; else { t = true; M.roza(o, 0, 1, Math.abs(dx), r, grande, dx, 0); }
      if (!M.choca(o.x, o.z + dz, r, grande)) o.z += dz; else { t = true; M.roza(o, 1, 0, Math.abs(dz), r, grande, 0, dz); }
    }
    return t;
  };
  // Ayuda a encajar en puertas y conductos: si empujas casi en línea con el hueco, te centra
  M.roza = (o, ax, az, paso, r, grande, dx, dz) => {
    for (const s of [0.15, -0.15, 0.3, -0.3, 0.45, -0.45]) {
      if (!M.choca(o.x + ax * s + dx * 2, o.z + az * s + dz * 2, r, grande) && !M.choca(o.x + ax * Math.sign(s) * paso, o.z + az * Math.sign(s) * paso, r, grande)) {
        o.x += ax * Math.sign(s) * paso; o.z += az * Math.sign(s) * paso; return;
      }
    }
  };
  M.bloqueada = p => !!p.cierre && !p.forzada;
  // ¿Se ve en línea recta de A a B? Los muebles bajos no tapan.
  M.ve = (x0, z0, x1, z1) => {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.25);
    for (let i = 1; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n, c = M.casilla(x, z);
      if (c.tipo === '#') return false;
      if (c.tipo !== '.' && M.solido(x, z)) return false;
    }
    return true;
  };
  // ¿Se puede pasar de la casilla c hacia d? quien: {conductos, rejas (las atraviesa), llaves}
  M.pasa = (c, d, q) => {
    const o = en(c.x + DIR[d][0], c.y + DIR[d][1]), op = { n: 's', s: 'n', e: 'o', o: 'e' }[d];
    if (o.tipo === '#' || o.mueble) return null;
    if ((c.tipo === 'D' || c.tipo === 'v') && !c.con[d]) return null;
    if ((o.tipo === 'D' || o.tipo === 'v') && !o.con[op]) return null;
    if (o.tipo === 'v' && !q.conductos) return null;
    if (!q.rejas) { if (c.rejas && c.rejas[d] && !c.rejas[d].abierta) return null; if (o.rejas && o.rejas[op] && !o.rejas[op].abierta) return null; }
    if (o.tipo === 'D' && M.bloqueada(o.puerta) && !(q.abre && q.abre(o.puerta, op))) return null;
    return o;
  };
  // Distancia desde una casilla a todas las demás
  M.campo = (cx, cy, q, max) => {
    const f = new Int16Array(ANCHO * ALTO).fill(-1), cola = [en(cx, cy)]; f[ix(cx, cy)] = 0;
    for (let i = 0; i < cola.length; i++) {
      const c = cola[i], v = f[ix(c.x, c.y)]; if (max && v >= max) break;
      for (const d of DIRS) { const o = M.pasa(c, d, q); if (o && f[ix(o.x, o.y)] < 0) { f[ix(o.x, o.y)] = v + 1; cola.push(o); } }
    }
    return f;
  };
  M.ix = ix;
  M.sala = id => SALAS.find(s => s.id === id);
  return M;
}
raiz.Mapa = { crear, T };
})(typeof window !== 'undefined' ? window : globalThis);
