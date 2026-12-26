// MISIÓN 11: el plano de la Argos, qué hay dentro y quién vive en ella. Sin gráficos: también lo usan las pruebas.
// La Argos es la gemela de la Perséfone, construida al revés: aquí se escribe todo como en la Perséfone y al final se da la vuelta (espejo).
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
  // las que la Perséfone no tenía
  { id: 'archivo',     n: 'Archivo',                x: 1,  y: 6,  w: 5, h: 7, t: 3 },
  { id: 'lavanderia',  n: 'Lavandería',             x: 1,  y: 25, w: 5, h: 8, t: 3 },
  { id: 'deposito',    n: 'Depósito de agua',       x: 1,  y: 34, w: 7, h: 7, t: 3.4 },
  { id: 'incubadora',  n: 'Incubadora',             x: 46, y: 35, w: 9, h: 6, t: 3.4 },
  // pasillos
  { id: 'p1', n: 'Pasillo central',  x: 10, y: 18, w: 36, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p2', n: 'Pasillo norte',    x: 17, y: 6,  w: 29, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p3', n: 'Pasillo sur',      x: 7,  y: 29, w: 39, h: 2, t: 2.8, pasillo: 1 },
  { id: 'p4', n: 'Pasillo de popa',  x: 43, y: 8,  w: 2, h: 21, t: 2.8, pasillo: 1 },
  { id: 'p5', n: 'Pasillo de proa',  x: 7,  y: 5,  w: 2, h: 9,  t: 2.8, pasillo: 1 },
  { id: 'p6', n: 'Pasillo de babor', x: 7,  y: 24, w: 2, h: 5,  t: 2.8, pasillo: 1 },
];

// eje: 'v' se cruza de norte a sur, 'h' de oeste a este.
// cierre: null (normal), 'azul', 'verde', 'roja', 'corriente' (generador), 'motor' o 'atascada' (solo se abre desde el lado `desde`)
const PUERTAS = [
  { x: 12, y: 17, eje: 'v', cierre: 'atascada', desde: 's' },
  { x: 19, y: 17, eje: 'v' },
  { x: 28, y: 17, eje: 'v', cierre: 'azul' },
  { x: 36, y: 17, eje: 'v' },
  { x: 9,  y: 18, eje: 'h', cierre: 'azul' },
  { x: 13, y: 20, eje: 'v' },
  { x: 21, y: 20, eje: 'v' },
  { x: 29, y: 20, eje: 'v', cierre: 'atascada', desde: 's' },
  { x: 37, y: 20, eje: 'v' },
  { x: 26, y: 8,  eje: 'v', cierre: 'azul' },
  { x: 38, y: 8,  eje: 'v' },
  { x: 28, y: 5,  eje: 'v' },
  { x: 38, y: 5,  eje: 'v', cierre: 'verde' },
  { x: 16, y: 6,  eje: 'h' },
  { x: 9,  y: 6,  eje: 'h' },
  { x: 22, y: 28, eje: 'v' },
  { x: 37, y: 28, eje: 'v' },
  { x: 7,  y: 23, eje: 'v', cierre: 'azul' },
  { x: 7,  y: 14, eje: 'v', cierre: 'azul' },
  { x: 46, y: 19, eje: 'h' },
  { x: 46, y: 7,  eje: 'h', cierre: 'roja' },
  { x: 50, y: 12, eje: 'v', cierre: 'roja' },
  { x: 50, y: 26, eje: 'v' },
  { x: 46, y: 30, eje: 'h' },
  { x: 14, y: 31, eje: 'v', cierre: 'corriente' },
  { x: 24, y: 31, eje: 'v', cierre: 'corriente' },
  { x: 36, y: 31, eje: 'v', cierre: 'motor' },
  { x: 6,  y: 9,  eje: 'h', cierre: 'verde' },
  { x: 6,  y: 27, eje: 'h', cierre: 'verde' },
  { x: 3,  y: 33, eje: 'v' },
  { x: 50, y: 34, eje: 'v', cierre: 'roja' },
];

// Conductos del aire. Cada tramo une dos casillas en línea recta. Las bocas llevan rejilla.
const CONDUCTOS = [
  { tramos: [[9, 9, 20, 9], [11, 10, 11, 10], [20, 10, 20, 10], [18, 8, 18, 8]],
    bocas: [[9, 9, 'o'], [11, 10, 's'], [20, 10, 's'], [18, 8, 'n']] },
  { tramos: [[32, 12, 32, 12]], bocas: [[32, 12, 'e'], [32, 12, 'o']] },
  { tramos: [[26, 27, 32, 27], [29, 26, 29, 26]], bocas: [[26, 27, 'o'], [32, 27, 'e'], [29, 26, 'n']] },
  { tramos: [[14, 39, 24, 39], [14, 38, 14, 38], [24, 38, 24, 38]], bocas: [[14, 38, 'n'], [24, 38, 'n']] },
  { tramos: [[8, 36, 9, 36]], bocas: [[8, 36, 'o'], [9, 36, 'e']] },
  { tramos: [[42, 2, 50, 2], [50, 3, 50, 3]], bocas: [[42, 2, 'o'], [50, 3, 's']] },
];

const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] };
const DIRS = ['n', 's', 'e', 'o'];
// ---------- el espejo ----------
const ex = x => ANCHO - 1 - x, ed = d => ({ e: 'o', o: 'e' }[d] || d);
SALAS.forEach(s => { s.x = ANCHO - s.x - s.w; }); PUERTAS.forEach(p => { p.x = ex(p.x); if (p.desde) p.desde = ed(p.desde); });
CONDUCTOS.forEach(c => { c.tramos = c.tramos.map(([a, b, x, y]) => [ex(x), b, ex(a), y]); c.bocas = c.bocas.map(([x, y, d]) => [ex(x), y, ed(d)]); });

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

// ---------- LO QUE HAY DENTRO ----------
// clase: 'golpe' (cuerpo a cuerpo) · 'fuego' (dispara) · 'util' · 'pieza' (del motor)
const OBJ = {
  cuchillo:  { n: 'Cuchillo',         clase: 'golpe', dano: 17, alcance: 1.7, ritmo: .3 },
  rifle:     { n: 'Rifle',            clase: 'fuego', dano: 17, ritmo: .12, cargador: 40, bala: 'energia', recarga: 1, culata: 18, perdigones: 1, abre: .014 },
  tuberia:   { n: 'Tubería',          clase: 'golpe', dano: 22, alcance: 2.1, ritmo: .55, aguante: 30 },
  llave:     { n: 'Llave inglesa',    clase: 'golpe', dano: 26, alcance: 1.9, ritmo: .5,  aguante: 45 },
  hacha:     { n: 'Hacha de emergencia', clase: 'golpe', dano: 48, alcance: 2.2, ritmo: .8, aguante: 35 },
  sarten:    { n: 'Sartén',           clase: 'golpe', dano: 24, alcance: 1.8, ritmo: .5,  aguante: 40 },
  guitarra:  { n: 'Guitarra',         clase: 'golpe', dano: 34, alcance: 2.2, ritmo: .8,  aguante: 9 },
  extintor:  { n: 'Extintor',         clase: 'golpe', dano: 36, alcance: 1.8, ritmo: .85, aguante: 25 },
  microscopio: { n: 'Microscopio',    clase: 'golpe', dano: 28, alcance: 1.7, ritmo: .6,  aguante: 10 },
  pala:      { n: 'Pala',             clase: 'golpe', dano: 32, alcance: 2.4, ritmo: .7,  aguante: 30 },
  telescopio: { n: 'Telescopio',      clase: 'golpe', dano: 30, alcance: 2.4, ritmo: .75, aguante: 12 },
  pistola:   { n: 'Pistola',          clase: 'fuego', dano: 30, ritmo: .28, cargador: 12, bala: 'balas', recarga: 1.2, culata: 15, perdigones: 1, abre: .012 },
  escopeta:  { n: 'Escopeta',         clase: 'fuego', dano: 17, ritmo: .85, cargador: 6, bala: 'cartuchos', recarga: 1.9, culata: 26, perdigones: 8, abre: .075 },
  cortador:  { n: 'Cortador de plasma', clase: 'fuego', dano: 70, ritmo: .6, cargador: 8, bala: 'plasma', recarga: 1.5, culata: 20, perdigones: 1, abre: 0, atraviesa: 1 },
  kit:       { n: 'Kit de curas',     clase: 'util', dano: 14, alcance: 1.7, ritmo: .5, junta: 1, cura: 45 },
  bengala:   { n: 'Bengala',          clase: 'util', dano: 12, alcance: 1.7, ritmo: .45, junta: 1 },
  // las siete piezas del motor
  rotor:       { n: 'Rotor de la turbina',       clase: 'pieza', dano: 30, alcance: 1.8, ritmo: .7 },
  inyector:    { n: 'Inyector de plasma',        clase: 'pieza', dano: 30, alcance: 1.9, ritmo: .6 },
  condensador: { n: 'Condensador',               clase: 'pieza', dano: 30, alcance: 1.8, ritmo: .7 },
  regulador:   { n: 'Regulador de flujo',        clase: 'pieza', dano: 28, alcance: 1.8, ritmo: .6 },
  bobina:      { n: 'Bobina magnética',          clase: 'pieza', dano: 34, alcance: 1.8, ritmo: .75 },
  valvula:     { n: 'Válvula de refrigeración',  clase: 'pieza', dano: 28, alcance: 1.8, ritmo: .55 },
  nucleo:      { n: 'Núcleo de fusión',          clase: 'pieza', dano: 40, alcance: 1.7, ritmo: .8 },
  // se guardan solos, no ocupan mano
  linterna:  { n: 'Linterna', clase: 'equipo' }, detector: { n: 'Detector de movimiento', clase: 'equipo' }, bateria: { n: 'Batería', clase: 'equipo' }, fusible: { n: 'Fusible del generador', clase: 'equipo' },
  azul:      { n: 'Tarjeta azul', clase: 'equipo' }, verde: { n: 'Tarjeta verde', clase: 'equipo' }, roja: { n: 'Tarjeta roja', clase: 'equipo' },
  balas:     { n: 'Balas', clase: 'municion', da: 12 }, cartuchos: { n: 'Cartuchos', clase: 'municion', da: 6 }, plasma: { n: 'Células de plasma', clase: 'municion', da: 8 }, energia: { n: 'Energía', clase: 'municion', da: 40 },
};
const PIEZAS = ['rotor', 'inyector', 'condensador', 'regulador', 'bobina', 'valvula', 'nucleo'];
const SITIO = { rotor: 'Almacén', inyector: 'Laboratorio', condensador: 'Servidores', regulador: 'Depósito de agua', bobina: 'Cuarentena', valvula: 'Incubadora', nucleo: 'Reactor' };

// [objeto, casilla x, casilla y]
const COSAS = [
  ['linterna', 24, 24], ['kit', 18, 26], ['sarten', 20, 22], ['bengala', 22, 25],
  ['pistola', 15, 22], ['balas', 12, 24], ['guitarra', 14, 25], ['kit', 10, 24],
  ['tuberia', 14, 14], ['kit', 15, 11], ['balas', 11, 16], ['bateria', 19, 13], ['kit', 17, 12], ['kit', 22, 16],
  ['rotor', 41, 26], ['hacha', 35, 23], ['bateria', 39, 22], ['balas', 33, 25], ['bengala', 36, 26],
  ['escopeta', 29, 23], ['cartuchos', 28, 24], ['cartuchos', 30, 24], ['balas', 27, 25], ['bengala', 31, 25],
  ['azul', 40, 10], ['pala', 34, 15], ['kit', 37, 12], ['balas', 33, 16],
  ['inyector', 28, 12], ['microscopio', 26, 15], ['kit', 31, 10], ['balas', 24, 15],
  ['verde', 4, 18], ['cartuchos', 3, 21], ['bateria', 7, 16], ['bengala', 7, 21], ['kit', 3, 16],
  ['detector', 12, 5], ['fusible', 14, 7], ['balas', 11, 7],
  ['fusible', 3, 11], ['cartuchos', 2, 7], ['kit', 4, 7],
  ['telescopio', 27, 2], ['bengala', 30, 3], ['bengala', 25, 4], ['balas', 24, 2],
  ['condensador', 37, 2], ['roja', 40, 3], ['cartuchos', 35, 4],
  ['kit', 2, 26], ['cartuchos', 4, 31], ['regulador', 2, 38], ['balas', 6, 38], ['kit', 6, 35],
  ['cortador', 22, 35], ['plasma', 26, 33], ['bateria', 20, 37],
  ['bobina', 11, 36], ['plasma', 16, 33], ['kit', 17, 37],
  ['kit', 48, 28], ['plasma', 47, 32], ['cartuchos', 54, 28],
  ['valvula', 53, 39], ['kit', 47, 36], ['plasma', 54, 36], ['cartuchos', 48, 39],
  ['nucleo', 53, 5], ['plasma', 48, 10], ['bateria', 54, 10], ['balas', 47, 5],
  ['kit', 47, 24], ['cartuchos', 54, 14], ['plasma', 54, 24], ['balas', 48, 13], ['llave', 48, 15],
  ['kit', 31, 33], ['cartuchos', 32, 40], ['plasma', 42, 40], ['kit', 43, 33], ['cartuchos', 37, 33], ['plasma', 35, 33], ['balas', 33, 40],
];

// medidas de cada mueble: ancho, fondo, alto (metros)
const MUEBLES = {
  capsula: [1.1, 1.9, 1.1], camilla: [.9, 1.9, .8], armario: [1.3, .6, 2.1], mesa: [1.6, .9, .8], consola: [1.7, .8, 1.15],
  litera: [1, 1.9, 1.9], caja: [1.2, 1.2, 1.1], cajas: [1.4, 1.4, 2], bidon: [.75, .75, 1.1], tanque: [1.3, 1.3, 2.6],
  jardinera: [1.7, 1, .7], servidor: [1, 1, 2.3], estante: [1.8, .6, 2.2], huevo: [.7, .7, .9], prensa: [1.7, 1.7, 2.4], depurador: [1.7, 1.7, 2.8],
  motor: [5.6, 9.6, 5], reactor: [3.6, 3.6, 5], nave: [9.6, 5.6, 3.6],
};
// [mueble, casilla x, casilla y, giro en cuartos de vuelta]
const DECORADO = [
  ['capsula', 10, 13, 0], ['capsula', 10, 15, 0], ['capsula', 13, 11, 0], ['capsula', 15, 13, 0], ['consola', 13, 13, 0],
  ['camilla', 17, 14, 0], ['camilla', 22, 14, 0], ['camilla', 22, 12, 0], ['armario', 18, 11, 0], ['mesa', 20, 14, 0],
  ['tanque', 25, 11, 0], ['tanque', 25, 13, 0], ['tanque', 30, 13, 0], ['mesa', 27, 14, 0], ['mesa', 29, 11, 0], ['armario', 29, 9, 0], ['consola', 30, 16, 2],
  ['jardinera', 34, 10, 0], ['jardinera', 34, 13, 0], ['jardinera', 36, 14, 0], ['jardinera', 38, 12, 0], ['jardinera', 39, 14, 0], ['jardinera', 36, 11, 0], ['tanque', 40, 16, 0],
  ['consola', 2, 17, 1], ['consola', 2, 19, 1], ['consola', 2, 21, 1], ['consola', 5, 17, 1], ['consola', 5, 20, 1], ['armario', 4, 15, 0],
  ['litera', 10, 22, 0], ['litera', 10, 26, 0], ['litera', 16, 23, 0], ['litera', 16, 26, 0], ['mesa', 12, 26, 0], ['armario', 11, 21, 0],
  ['mesa', 19, 24, 0], ['mesa', 22, 23, 0], ['mesa', 23, 26, 0], ['consola', 24, 21, 0], ['armario', 18, 21, 0],
  ['estante', 27, 21, 0], ['estante', 31, 21, 0], ['estante', 27, 23, 1], ['caja', 31, 23, 0],
  ['cajas', 34, 22, 0], ['cajas', 36, 24, 0], ['caja', 39, 24, 0], ['cajas', 41, 22, 0], ['caja', 34, 27, 0], ['cajas', 39, 26, 0], ['bidon', 41, 24, 0], ['bidon', 33, 22, 0],
  ['consola', 10, 4, 1], ['consola', 13, 3, 0], ['servidor', 15, 3, 0], ['servidor', 11, 3, 0],
  ['consola', 28, 1, 0], ['mesa', 30, 1, 0], ['armario', 25, 1, 0],
  ['servidor', 35, 2, 0], ['servidor', 36, 1, 0], ['servidor', 38, 1, 0], ['servidor', 39, 2, 0], ['servidor', 40, 1, 0], ['servidor', 36, 4, 0], ['servidor', 41, 4, 0],
  ['prensa', 23, 34, 0], ['bidon', 20, 33, 0], ['bidon', 21, 32, 0], ['cajas', 27, 35, 0], ['bidon', 26, 37, 0], ['caja', 20, 35, 0],
  ['huevo', 12, 35, 0], ['huevo', 13, 34, 0], ['huevo', 15, 36, 0], ['huevo', 10, 34, 0], ['huevo', 16, 35, 0], ['huevo', 12, 37, 0], ['camilla', 10, 32, 0], ['tanque', 17, 32, 0],
  ['depurador', 49, 30, 0], ['depurador', 52, 30, 0], ['bidon', 54, 27, 0], ['bidon', 47, 33, 0], ['consola', 52, 27, 0],
  ['consola', 48, 4, 0], ['tanque', 54, 7, 0], ['bidon', 47, 11, 0],
  ['consola', 47, 16, 1], ['cajas', 54, 25, 0], ['bidon', 47, 22, 0], ['caja', 53, 13, 0], ['bidon', 54, 16, 0],
  ['cajas', 30, 32, 0], ['cajas', 31, 36, 0], ['caja', 34, 40, 0], ['bidon', 43, 36, 0], ['cajas', 43, 39, 0], ['consola', 40, 32, 0], ['caja', 33, 33, 0],
  ['estante', 1, 7, 1], ['estante', 1, 9, 1], ['estante', 1, 11, 1], ['estante', 3, 6, 0], ['consola', 5, 12, 2], ['mesa', 3, 9, 0],
  ['tanque', 1, 27, 0], ['tanque', 1, 29, 0], ['tanque', 1, 31, 0], ['armario', 4, 25, 0], ['cajas', 5, 32, 0],
  ['tanque', 1, 35, 0], ['tanque', 7, 36, 0], ['depurador', 4, 37, 0], ['tanque', 7, 40, 0], ['bidon', 1, 40, 0],
  ['huevo', 46, 37, 0], ['huevo', 48, 37, 0], ['huevo', 51, 39, 0], ['huevo', 52, 38, 0], ['huevo', 49, 40, 0], ['huevo', 54, 40, 0], ['huevo', 46, 40, 0], ['tanque', 52, 35, 0], ['tanque', 54, 38, 0],
];
// Piezas enormes: [mueble, centro x, centro y, giro] en casillas
const GRANDES = [['motor', 51.5, 19.5, 2], ['reactor', 51, 8, 0], ['nave', 38.5, 36.5, 2]];

// grande: 1 = no cabe por los conductos del aire (solo pasa el Reptador)
const MONSTRUOS = {
  acechador: { n: 'un Acechador', vida: 75, vel: 4.1, ronda: 1.3, dano: 17, alcance: 1.7, ritmo: 1.1, r: .42, alto: 1.9, vista: 13, grande: 1 },
  reptador:  { n: 'un Reptador', vida: 16, vel: 3.9, ronda: 1.6, dano: 8, alcance: 1, ritmo: 1.2, r: .28, alto: .45, vista: 9 },
  bruto:     { n: 'un Bruto', vida: 230, vel: 2.4, ronda: .8, dano: 30, alcance: 2, ritmo: 1.9, r: .6, alto: 2.3, vista: 12, grande: 1 },
  escupidor: { n: 'un Escupidor', vida: 60, vel: 2.6, ronda: .9, dano: 13, alcance: 1.5, ritmo: 2.3, r: .5, alto: 1.5, vista: 15, grande: 1 },
  espectro:  { n: 'un Espectro', vida: 42, vel: 2.5, ronda: 2, dano: 15, alcance: 1.4, ritmo: 1.4, r: .4, alto: 2, vista: 30, grande: 1 },
  // los nuevos
  desgarrador: { n: 'un Desgarrador', vida: 80, vel: 4.7, ronda: 1.7, dano: 19, alcance: 1.8, ritmo: 1.1, r: .5, alto: 1.3, vista: 13, grande: 1 },   // salta encima
  segador:   { n: 'un Segador', vida: 135, vel: 3.1, ronda: 1, dano: 27, alcance: 2.4, ritmo: 1.7, r: .5, alto: 2.4, vista: 13, grande: 1 },         // guadañas: llega más lejos
  ciego:     { n: 'el Ciego', vida: 120, vel: 4.9, ronda: .9, dano: 26, alcance: 1.8, ritmo: 1.2, r: .45, alto: 2.2, vista: 2.2, grande: 1 },         // no ve: oye
  mimo:      { n: 'un Mimo', vida: 65, vel: 3.7, ronda: 0, dano: 20, alcance: 1.6, ritmo: 1, r: .55, alto: 1.15, vista: 9, grande: 1 },               // parece una caja
  ahogado:   { n: 'un Ahogado', vida: 190, vel: 2.1, ronda: .7, dano: 24, alcance: 1.9, ritmo: 1.6, r: .5, alto: 1.9, vista: 11, grande: 1 },         // lento y duro
  devoradora: { n: 'la Devoradora', vida: 1100, vel: 2.8, ronda: .8, dano: 25, alcance: 3.1, ritmo: 2.1, r: 1, alto: 3.4, vista: 40, grande: 1 },
};
// Los que ya están en la nave cuando se apagan las luces
const NIDOS = [
  ['reptador', 19, 9], ['reptador', 13, 24], ['reptador', 13, 14], ['acechador', 30, 18],
  ['mimo', 37, 25], ['mimo', 35, 26], ['reptador', 30, 27], ['escupidor', 35, 12], ['mimo', 39, 11], ['reptador', 38, 16],
  ['segador', 30, 15], ['mimo', 26, 12], ['segador', 4, 20], ['reptador', 6, 17], ['reptador', 13, 6], ['ciego', 26, 3], ['ciego', 39, 3],
  ['mimo', 3, 8], ['reptador', 4, 11], ['bruto', 14, 34], ['reptador', 13, 36], ['reptador', 19, 39], ['acechador', 25, 35],
  ['ciego', 48, 31], ['ahogado', 3, 36], ['ahogado', 5, 39], ['reptador', 3, 28],
  ['segador', 50, 38], ['reptador', 47, 39], ['reptador', 52, 36], ['acechador', 49, 36], ['acechador', 49, 10], ['escupidor', 54, 8], ['bruto', 49, 24],
];
// Los Desgarradores no se dejan ver hasta que uno te salta encima. Después vienen los demás.
const NIDOS2 = [['desgarrador', 4, 28], ['desgarrador', 14, 36], ['desgarrador', 30, 30], ['desgarrador', 38, 24], ['desgarrador', 44, 12], ['desgarrador', 52, 28]];

// Luces de emergencia: [casilla x, casilla y, color, tipo, altura]. Antes de la emboscada lucen todas en blanco.
const LUCES = [
  [12, 15, 0x66aaff, 'fija', 2.6], [14, 18, 0xff2211, 'late', 2.5], [26, 18, 0xffcc88, 'falla', 2.5], [40, 19, 0xff2211, 'late', 2.5],
  [20, 12, 0x99ffcc, 'falla', 2.7], [28, 13, 0x33ff66, 'fija', 1.6], [36, 12, 0xaa55ff, 'fija', 3.2], [4, 19, 0x3388ff, 'falla', 2.6],
  [22, 6, 0xff2211, 'late', 2.5], [36, 7, 0xffcc88, 'falla', 2.5], [44, 12, 0xff2211, 'late', 2.5], [43, 24, 0x88bbff, 'chispa', 2.4],
  [7, 9, 0xff2211, 'late', 2.5], [8, 27, 0x88bbff, 'chispa', 2.4], [16, 29, 0xff2211, 'late', 2.5], [30, 30, 0xffcc88, 'falla', 2.5], [40, 29, 0xff2211, 'late', 2.5],
  [22, 26, 0xffcc88, 'falla', 2.6], [21, 22, 0xff2211, 'late', 2.6], [13, 24, 0xff2211, 'late', 2.6], [37, 23, 0x88bbff, 'chispa', 3.2], [13, 35, 0x99ff33, 'fija', 1], [24, 36, 0xff8833, 'falla', 2.5],
  [38, 3, 0x3388ff, 'falla', 2], [28, 2, 0x5577cc, 'fija', 3], [51, 10, 0x33ddff, 'fija', 2.5], [49, 17, 0xff7722, 'fuego', 1], [53, 23, 0xff7722, 'fuego', 1],
  [51, 32, 0x66ddff, 'falla', 3], [35, 34, 0xff2211, 'late', 5], [41, 38, 0x88bbff, 'chispa', 4], [13, 6, 0x3388ff, 'falla', 2],
  [3, 10, 0xffcc88, 'falla', 2.6], [3, 29, 0x66ddff, 'falla', 2.6], [5, 36, 0x33aaff, 'fija', 1.4], [50, 37, 0x99ff33, 'fija', 1], [24, 30, 0x88bbff, 'chispa', 2.5],
];
// Lo que piensa Leo al entrar por primera vez en cada sala
const VOCES = {
  almacen: 'Una de esas cajas… ¿se ha movido?', invernadero: 'Las plantas han crecido solas. Demasiado.', laboratorio: 'Los estaban estudiando. Aquí empezó todo.', puente: 'Nadie a los mandos. Nadie desde hace años.',
  servidores: 'Algo respira ahí dentro. Si no hago ruido, quizá no me oiga.', observatorio: 'Ese no tiene ojos. Tengo que ir agachado.', archivo: '«Día 41. Ya no imitan solo a las personas. También a las cosas.»', lavanderia: 'Huele a agua podrida.',
  deposito: 'Hay alguien flotando en los tanques. No… algo.', refrigeracion: 'El generador. Con dos fusibles volvería la corriente.', cuarentena: 'Cuarentena. Cerraron por fuera… tarde.', incubadora: 'Madre mía. Son cientos de huevos.', reactor: 'El núcleo todavía está caliente.', dormitorios: 'Las camas están hechas. No les dio tiempo ni a despertarse.', motores: 'Lo han desmontado. Faltan siete piezas.',
};
const m2 = x => ANCHO * T - x; // el espejo, en metros
[COSAS, DECORADO, NIDOS, NIDOS2].forEach(L => L.forEach(o => { o[1] = ex(o[1]); if (L === DECORADO && o[3] % 2) o[3] = 4 - o[3]; })); LUCES.forEach(l => { l[0] = ex(l[0]); }); GRANDES.forEach(g => { g[1] = ANCHO - g[1]; });

function amueblar(M) {
  const puestos = [];
  DECORADO.forEach(([t, x, y, g]) => {
    const [cx, cz] = M.centro(x, y); let [a, f, h] = MUEBLES[t]; if (g % 2) [a, f] = [f, a];
    let px = cx, pz = cz; const libre = d => M.en(x + M.DIR[d][0], y + M.DIR[d][1]).tipo !== '.'; // los pegados a una pared se arriman a ella
    if (libre('o')) px = cx - 1 + a / 2 + .04; else if (libre('e')) px = cx + 1 - a / 2 - .04;
    if (libre('n')) pz = cz - 1 + f / 2 + .04; else if (libre('s')) pz = cz + 1 - f / 2 - .04;
    M.ponCaja(px, pz, a, f, h); puestos.push({ t, x: px, z: pz, g: g || 0 });
  });
  GRANDES.forEach(([t, x, y, g]) => { const [a, f, h] = MUEBLES[t]; M.ponCaja(x * T, y * T, a, f, h); puestos.push({ t, x: x * T, z: y * T, g }); });
  return puestos;
}
raiz.Argos = { crear, T, OBJ, PIEZAS, SITIO, COSAS, MUEBLES, MONSTRUOS, NIDOS, NIDOS2, LUCES, VOCES, amueblar,
  INICIO: [ex(36), 33], MESA: [ex(22), 23], ENCHUFE: [m2(97.4), 39], ARRANQUE: [m2(96.6), 33], ESCOTILLA: [m2(71.4), 73], GENERADOR: [m2(105), 56], NIDO: [ex(33), 38] };
})(typeof window !== 'undefined' ? window : globalThis);
