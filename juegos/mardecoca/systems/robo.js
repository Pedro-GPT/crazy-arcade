// Robo en casas: fuerzas la puerta (mantén E), entras, coges los objetos uno a uno (E) y sales.
// Lo robado va a la mochila (jug.inv.botin) y se vende en el mercado negro. Algunas casas tienen alarma.
// Aquí solo los cálculos (sin Three.js); la parte que se ve está en roboCasa.js
// Puertas robables: [x, z, rumbo]: el punto está en la acera, delante de la fachada
// (medidas contra las fachadas de la ciudad: la puerta queda pegada a la pared y el punto, en la acera libre)
export const CASAS = [[-220, -189.16, 3.1416], [-260, -108.93, 3.1416], [-260, 110.05, 0], [-220, 188.68, 0], [-160, -50.86, 0], [-180, 29.04, 0], [-140, 109.69, 0], [-240, -188.78, 3.1416]];
export const OBJETOS = {
  tv: { nombre: 'el televisor', valor: [180, 320] }, consola: { nombre: 'la consola', valor: [120, 220] }, portatil: { nombre: 'el portátil', valor: [200, 380] },
  joyas: { nombre: 'el joyero', valor: [300, 650] }, cuadro: { nombre: 'el cuadro', valor: [80, 400] }, cartera: { nombre: 'la cartera', dinero: [40, 160] },
};
// Dónde está cada cosa dentro de la casa (decorado "casa"): [x, z, altura]
export const SITIOS = { tv: [-4.2, -4.4, .7], consola: [-3.4, -4.3, .7], portatil: [2.2, .3, .74], joyas: [4.6, -4.5, .85], cuadro: [-1.6, -4.88, 1.45], cartera: [-1.2, 1, .74] };
// Caja fuerte (en algunas casas, en el dormitorio): código de 3 cifras; cada intento dice, cifra a cifra, si aciertas
// o si la buena es mayor o menor. Si gastas los intentos se bloquea y salta la alarma
export const CAJA = { prob: .55, dinero: [1200, 1800], cifras: 3, intentos: 6, sitio: [2.7, -4.62] };
export function pista(codigo, intento) { return [...codigo].map((c, i) => intento[i] === c ? '=' : +c > +intento[i] ? '+' : '-'); }
export const MAX_BOTIN = 4, ESPERA_CASA = 300, FORZAR = 2.5; // objetos que caben · s hasta poder volver a la misma casa · s forzando la puerta
// Con la bolsa de deporte (mercado negro) caben 16
export const BOLSA = { cabe: 16, precio: 450 };
export const capacidad = (j) => j.inv?.bolsa ? BOLSA.cabe : MAX_BOTIN;
const entre = (r, [a, b]) => Math.round(a + (b - a) * r);
// Qué hay en una casa y si tiene alarma. r: generador 0-1
export function plan(r = Math.random) {
  const ids = Object.keys(OBJETOS).filter(() => r() < .65); for (const id of ['tv', 'cartera', 'portatil', 'joyas']) if (ids.length < 3 && !ids.includes(id)) ids.push(id); // al menos 3 cosas
  return { objetos: ids.map(id => ({ id, nombre: OBJETOS[id].nombre, ...(OBJETOS[id].dinero ? { dinero: entre(r(), OBJETOS[id].dinero) } : { valor: entre(r(), OBJETOS[id].valor) }) })), alarma: r() < .35, tAlarma: 6 + r() * 10, vecino: r() < .15, caja: r() < CAJA.prob ? { codigo: String(Math.floor(r() * 1000)).padStart(CAJA.cifras, '0'), dinero: Math.round(entre(r(), CAJA.dinero) / 10) * 10, quedan: CAJA.intentos, intentos: [] } : null };
}
export const valorBotin = (b = []) => b.reduce((s, o) => s + (o.valor || 0), 0);
// Coge un objeto. Devuelve el mensaje. j: {inv: {botin}, dinero}
export function coger(j, o) {
  if (o.dinero) { j.dinero += o.dinero; return `Coges ${o.nombre}: ${o.dinero} €.`; }
  j.inv.botin ||= []; if (j.inv.botin.length >= capacidad(j)) return null;
  j.inv.botin.push({ id: o.id, nombre: o.nombre, valor: o.valor }); return `Coges ${o.nombre} (vale unos ${o.valor} €).`;
}

