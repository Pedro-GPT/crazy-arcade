// Carnet de conducir por puntos. Sin Three.js.
// Un accidente no quita los puntos en el acto: queda apuntado, viene la policía, te lleva a comisaría
// (escena "atestado") y allí te los quitan. Con 0 te lo retiran y conducir llama la atención de la policía.
export const CARNET = { inicial: 12, max: 15, curso: { precio: 300, puntos: 6 }, nuevo: { precio: 900, puntos: 8 } };
export const PERDIDA = { choque: 2, atropello: 4, policia: 3 };
export const MOTIVO = { choque: 'Colisión por conducción temeraria', atropello: 'Atropello a un peatón', policia: 'Colisión con un vehículo policial' };
// Datos del carnet: inventados. La foto se pondrá cuando exista el personaje definitivo
export const TITULAR = {
  apellidos: 'MORENO SALAS', nombre: 'ADRIÁN', nacimiento: '14.03.1994', lugar: 'LA SALINA',
  expedicion: '02.06.2014', validez: '02.06.2029', autoridad: 'Jefatura de Tráfico del Litoral', numero: 'MDC-0471-B', clase: 'B',
};
const VENTANA = 2.5; // s: un mismo accidente (varios golpes seguidos) cuenta una vez, con la pérdida mayor
// Apunta un accidente. j: {multas: [{tipo, p}], _acc}; t: reloj en s. Devuelve los puntos apuntados ahora (0 si es el mismo accidente)
export function accidente(j, tipo, t) {
  const p = PERDIDA[tipo] || 0, a = j._acc; j.multas ||= [];
  if (a && t - a.t < VENTANA) { a.t = t; const m = j.multas.at(-1); if (!m || p <= m.p) return 0; const extra = p - m.p; Object.assign(m, { tipo, p }); return extra; }
  j._acc = { t }; j.multas.push({ tipo, p }); return p;
}
// En comisaría: quita los puntos apuntados. Devuelve {antes, despues, lista}
export function retira(j) {
  const lista = (j.multas || []).map(m => ({ ...m, motivo: MOTIVO[m.tipo] || m.tipo })), antes = j.puntos;
  j.puntos = Math.max(0, antes - lista.reduce((s, m) => s + m.p, 0)); j.multas = []; return { antes, despues: j.puntos, lista };
}
export const pendientes = (j) => (j.multas || []).reduce((s, m) => s + m.p, 0);
export const retirado = (j) => j.puntos <= 0;
export const texto = (j) => (retirado(j) ? 'Carnet retirado' : `Carnet: ${j.puntos} puntos`) + (pendientes(j) ? ` (−${pendientes(j)} pendientes)` : '');
// Examen teórico (autoescuela): 3 preguntas fáciles al azar; hay que acertar las 3. r[0] es la correcta
export const PREGUNTAS = [
  { p: 'El semáforo está en rojo. ¿Qué haces?', r: ['Paro', 'Acelero para pasar', 'Pito'] },
  { p: '¿Por qué lado se circula en España?', r: ['Por la derecha', 'Por la izquierda', 'Por el centro'] },
  { p: '¿Qué hay que llevar abrochado siempre en el coche?', r: ['El cinturón', 'La chaqueta', 'La guantera'] },
  { p: 'Un peatón cruza por el paso de cebra. ¿Qué haces?', r: ['Le dejo pasar', 'Le pito para que corra', 'Paso antes que él'] },
  { p: 'La señal de STOP obliga a…', r: ['Detenerse del todo', 'Ir más despacio', 'Pitar'] },
  { p: '¿Se puede conducir después de beber alcohol?', r: ['No', 'Sí, si es poco', 'Sí, de noche'] },
  { p: '¿Qué velocidad máxima hay en la ciudad, en general?', r: ['50 km/h', '120 km/h', '90 km/h'] },
  { p: 'Oyes la sirena de una ambulancia detrás. ¿Qué haces?', r: ['Me aparto y la dejo pasar', 'Acelero', 'Freno en seco en medio'] },
  { p: 'El semáforo está en ámbar. Lo correcto es…', r: ['Parar si puedo hacerlo con seguridad', 'Acelerar a fondo', 'Dar marcha atrás'] },
  { p: '¿Se puede usar el móvil en la mano mientras conduces?', r: ['No', 'Sí, en recta', 'Sí, para escribir'] },
  { p: '¿Para qué sirven los intermitentes?', r: ['Para avisar de que giras', 'Para saludar', 'Para aparcar en doble fila'] },
  { p: 'Una línea continua en el centro de la calzada significa que…', r: ['No puedes pisarla para adelantar', 'Puedes adelantar', 'Es zona de aparcar'] },
];
export function examen(n = 3, rnd = Math.random) {
  const l = [...PREGUNTAS].sort(() => rnd() - .5).slice(0, n);
  return l.map(q => ({ p: q.p, ok: q.r[0], ops: [...q.r].sort(() => rnd() - .5) }));
}
