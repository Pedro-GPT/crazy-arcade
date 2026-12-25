// Qué hay en la nave: objetos, armas, muebles y monstruos. Aquí se cambia casi todo sin tocar el motor.
(function (raiz) {
'use strict';
// clase: 'golpe' (cuerpo a cuerpo) · 'fuego' (dispara) · 'util' · 'pieza' (del motor)
// dano, alcance (m), ritmo (segundos entre golpes), aguante (golpes antes de romperse)
const OBJ = {
  punos:     { n: 'Puños',            clase: 'golpe', dano: 9,  alcance: 1.7, ritmo: .38 },
  tuberia:   { n: 'Tubería',          clase: 'golpe', dano: 22, alcance: 2.1, ritmo: .55, aguante: 30 },
  llave:     { n: 'Llave inglesa',    clase: 'golpe', dano: 26, alcance: 1.9, ritmo: .5,  aguante: 45 },
  hacha:     { n: 'Hacha de emergencia', clase: 'golpe', dano: 48, alcance: 2.2, ritmo: .8, aguante: 35 },
  cuchillo:  { n: 'Cuchillo',         clase: 'golpe', dano: 17, alcance: 1.6, ritmo: .27, aguante: 40 },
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
  inyector:  { n: 'Inyector de plasma', clase: 'pieza', dano: 30, alcance: 1.9, ritmo: .6 },
  bobina:    { n: 'Bobina magnética', clase: 'pieza', dano: 34, alcance: 1.8, ritmo: .75 },
  valvula:   { n: 'Válvula de refrigeración', clase: 'pieza', dano: 28, alcance: 1.8, ritmo: .55 },
  nucleo:    { n: 'Núcleo de fusión', clase: 'pieza', dano: 40, alcance: 1.7, ritmo: .8 },
  // se guardan solos, no ocupan mano
  linterna:  { n: 'Linterna', clase: 'equipo' },
  detector:  { n: 'Detector de movimiento', clase: 'equipo' },
  azul:      { n: 'Tarjeta azul', clase: 'equipo' },
  roja:      { n: 'Tarjeta roja', clase: 'equipo' },
  bateria:   { n: 'Batería', clase: 'equipo' },
  balas:     { n: 'Balas', clase: 'municion', da: 12 },
  cartuchos: { n: 'Cartuchos', clase: 'municion', da: 6 },
  plasma:    { n: 'Células de plasma', clase: 'municion', da: 8 },
};
const PIEZAS = ['inyector', 'bobina', 'valvula', 'nucleo'];

// [objeto, casilla x, casilla y]
const COSAS = [
  ['tuberia', 14, 14], ['kit', 15, 11],
  ['linterna', 19, 13], ['kit', 17, 12], ['kit', 22, 16],
  ['azul', 4, 18], ['balas', 3, 21], ['bateria', 7, 16], ['bengala', 7, 21],
  ['pistola', 15, 22], ['balas', 12, 24], ['guitarra', 14, 25], ['kit', 10, 24],
  ['cuchillo', 20, 22], ['sarten', 24, 22], ['extintor', 25, 26], ['kit', 18, 26], ['bengala', 22, 25],
  ['escopeta', 29, 23], ['cartuchos', 28, 24], ['cartuchos', 30, 24], ['balas', 27, 25], ['bengala', 31, 25], ['bengala', 31, 24],
  ['llave', 35, 23], ['hacha', 41, 26], ['bateria', 39, 22], ['balas', 33, 25], ['bengala', 36, 26],
  ['detector', 12, 5], ['bateria', 14, 7], ['balas', 11, 7],
  ['telescopio', 27, 2], ['bengala', 30, 3], ['bengala', 25, 4], ['balas', 24, 2],
  ['roja', 37, 2], ['bateria', 40, 3], ['cartuchos', 35, 4],
  ['inyector', 28, 12], ['microscopio', 26, 15], ['kit', 31, 10], ['balas', 24, 15],
  ['pala', 34, 15], ['kit', 40, 10], ['cartuchos', 37, 12],
  ['cortador', 22, 35], ['plasma', 26, 33], ['bateria', 20, 37],
  ['bobina', 11, 36], ['plasma', 16, 33], ['kit', 17, 37],
  ['valvula', 53, 32], ['kit', 48, 28], ['plasma', 47, 32], ['cartuchos', 54, 28],
  ['nucleo', 53, 5], ['plasma', 48, 10], ['bateria', 54, 10], ['balas', 47, 5],
  ['kit', 47, 24], ['cartuchos', 54, 14], ['plasma', 54, 24], ['balas', 48, 13],
  ['kit', 31, 33], ['cartuchos', 32, 40], ['plasma', 42, 40], ['kit', 43, 33],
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
];
// Piezas enormes: [mueble, centro x, centro y] en casillas
const GRANDES = [['motor', 51.5, 19.5], ['reactor', 51, 8], ['nave', 38.5, 36.5]];

// grande: 1 = no cabe por los conductos del aire (solo pasa el Reptador)
const MONSTRUOS = {
  acechador: { n: 'Acechador', vida: 75, vel: 4.1, ronda: 1.3, dano: 17, alcance: 1.7, ritmo: 1.1, r: .42, alto: 1.9, vista: 13, grande: 1 },
  reptador:  { n: 'Reptador', vida: 16, vel: 3.9, ronda: 1.6, dano: 8, alcance: 1, ritmo: 1.2, r: .28, alto: .45, vista: 9 },
  bruto:     { n: 'Bruto', vida: 230, vel: 2.4, ronda: .8, dano: 30, alcance: 2, ritmo: 1.9, r: .6, alto: 2.3, vista: 12, grande: 1 },
  escupidor: { n: 'Escupidor', vida: 60, vel: 2.6, ronda: .9, dano: 13, alcance: 1.5, ritmo: 2.3, r: .5, alto: 1.5, vista: 15, grande: 1 },
  espectro:  { n: 'Espectro', vida: 42, vel: 2.5, ronda: 2, dano: 15, alcance: 1.4, ritmo: 1.4, r: .4, alto: 2, vista: 30, grande: 1 },
  reina:     { n: 'La Reina', vida: 620, vel: 3.2, ronda: 1, dano: 32, alcance: 3, ritmo: 1.6, r: .8, alto: 3.6, vista: 40, grande: 1 },
};
// Los que ya están en la nave al empezar
const NIDOS = [
  ['reptador', 21, 9], ['reptador', 21, 13], ['acechador', 30, 15], ['escupidor', 35, 12], ['reptador', 39, 10],
  ['acechador', 34, 7], ['reptador', 24, 24], ['reptador', 20, 26], ['reptador', 30, 27], ['acechador', 38, 24],
  ['escupidor', 40, 27], ['acechador', 41, 2], ['bruto', 14, 34], ['reptador', 13, 36], ['reptador', 19, 39], ['acechador', 25, 35],
  ['acechador', 49, 9], ['bruto', 49, 23], ['escupidor', 48, 31], ['acechador', 30, 30], ['reptador', 26, 3],
];

// Luces que aún funcionan: [casilla x, casilla y, color, tipo, altura]
const LUCES = [
  [12, 15, 0x66aaff, 'fija', 2.6], [14, 18, 0xff2211, 'late', 2.5], [26, 18, 0xffcc88, 'falla', 2.5], [40, 19, 0xff2211, 'late', 2.5],
  [20, 12, 0x99ffcc, 'falla', 2.7], [28, 13, 0x33ff66, 'fija', 1.6], [36, 12, 0xaa55ff, 'fija', 3.2], [4, 19, 0x3388ff, 'falla', 2.6],
  [22, 6, 0xff2211, 'late', 2.5], [36, 7, 0xffcc88, 'falla', 2.5], [44, 12, 0xff2211, 'late', 2.5], [43, 24, 0x88bbff, 'chispa', 2.4],
  [7, 9, 0xff2211, 'late', 2.5], [8, 27, 0x88bbff, 'chispa', 2.4], [16, 29, 0xff2211, 'late', 2.5], [30, 30, 0xffcc88, 'falla', 2.5], [40, 29, 0xff2211, 'late', 2.5],
  [22, 26, 0xffcc88, 'falla', 2.6], [13, 24, 0xff2211, 'late', 2.6], [37, 23, 0x88bbff, 'chispa', 3.2], [13, 35, 0x99ff33, 'fija', 1], [24, 36, 0xff8833, 'falla', 2.5],
  [38, 3, 0x3388ff, 'falla', 2], [28, 2, 0x5577cc, 'fija', 3], [51, 10, 0x33ddff, 'fija', 2.5], [49, 17, 0xff7722, 'fuego', 1], [53, 23, 0xff7722, 'fuego', 1],
  [51, 32, 0x66ddff, 'falla', 3], [35, 34, 0xff2211, 'late', 5], [41, 38, 0x88bbff, 'chispa', 4], [13, 6, 0x3388ff, 'falla', 2],
];
const INICIO = [12, 13];

function amueblar(M) {
  const T = M.T, puestos = [];
  DECORADO.forEach(([t, x, y, g]) => {
    const [cx, cz] = M.centro(x, y); let [a, f, h] = MUEBLES[t]; if (g % 2) [a, f] = [f, a];
    // los muebles pegados a una pared se arriman a ella
    let px = cx, pz = cz;
    const libre = d => M.en(x + M.DIR[d][0], y + M.DIR[d][1]).tipo !== '.';
    if (libre('o')) px = cx - 1 + a / 2 + .04; else if (libre('e')) px = cx + 1 - a / 2 - .04;
    if (libre('n')) pz = cz - 1 + f / 2 + .04; else if (libre('s')) pz = cz + 1 - f / 2 - .04;
    M.ponCaja(px, pz, a, f, h); puestos.push({ t, x: px, z: pz, g: g || 0 });
  });
  GRANDES.forEach(([t, x, y]) => { const [a, f, h] = MUEBLES[t]; M.ponCaja(x * T, y * T, a, f, h); puestos.push({ t, x: x * T, z: y * T, g: 0 }); });
  return puestos;
}
raiz.Contenido = { OBJ, PIEZAS, COSAS, MUEBLES, DECORADO, MONSTRUOS, NIDOS, LUCES, INICIO, amueblar,
  ENCHUFE: [97.4, 39], ARRANQUE: [96.6, 33], ESCOTILLA: [71.4, 73] };
})(typeof window !== 'undefined' ? window : globalThis);
