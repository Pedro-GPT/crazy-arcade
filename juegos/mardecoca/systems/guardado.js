// Guardado automático y opciones. Sin Three.js: "almacen" es localStorage o algo que se le parezca (o null).
import { PERDIDA } from './carnet.js';
export const VERSION = 1, CLAVE = 'mdc_partida', CLAVE_OP = 'mdc_opciones';
export const OPCIONES = { volumen: 70, musica: 60, sensibilidad: 1, calidad: 'alta', personaje: null, desbloqueos: [] };
export const CALIDADES = { // ppp: límite de píxeles por punto; sombra: lado del mapa (0 = sin sombras)
  baja: { ppp: .75, sombra: 0, trafico: 4 }, media: { ppp: 1, sombra: 1024, trafico: 7 }, alta: { ppp: 1.5, sombra: 2048, trafico: 9 },
};
const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d;
const objeto = (v) => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const lee = (almacen, k) => { try { return JSON.parse(almacen?.getItem(k) ?? 'null'); } catch { return null; } };
const escribe = (almacen, k, v) => { try { almacen.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export function leeOpciones(almacen) {
  const o = objeto(lee(almacen, CLAVE_OP));
  return { volumen: num(o.volumen, 0, 100, OPCIONES.volumen), musica: num(o.musica, 0, 100, OPCIONES.musica), sensibilidad: num(o.sensibilidad, .2, 3, OPCIONES.sensibilidad), calidad: CALIDADES[o.calidad] ? o.calidad : OPCIONES.calidad,
    personaje: typeof o.personaje === 'string' ? o.personaje : null, desbloqueos: Array.isArray(o.desbloqueos) ? o.desbloqueos.filter(x => typeof x === 'string') : [] };
}
export const guardaOpciones = (almacen, o) => escribe(almacen, CLAVE_OP, o);

// Solo se copian datos: ni coches, ni personas, ni nada de Three.js
export function foto(partida, jug) {
  return {
    v: VERSION, fecha: Date.now(), siguiente: partida.siguiente, confianza: partida.confianza, marcas: { ...partida.marcas }, misiones: { ...partida.misiones }, decisiones: partida.decisiones.map(d => ({ ...d })), atracos: partida.atracos || 0, secundarias: { ...(partida.secundarias || {}) },
    dinero: jug.dinero, puntos: jug.puntos, multas: (jug.multas || []).map(m => ({ ...m })), reserva: jug.reserva, cargas: { ...jug.cargas }, armaId: jug.armaId, chaleco: jug.chaleco, ropa: jug.ropa,
    inv: { armas: [...jug.inv.armas], silenciador: jug.inv.silenciador, ropas: [...jug.inv.ropas], coches: [...jug.inv.coches], abogado: jug.inv.abogado, paquetes: jug.inv.paquetes || 0, tabaco: jug.inv.tabaco || 0, bolsa: !!jug.inv.bolsa, botin: (jug.inv.botin || []).map(o => ({ ...o })), materiales: { ...(jug.inv.materiales || {}) }, herramientas: [...(jug.inv.herramientas || [])] },
  };
}
export const guarda = (almacen, partida, jug) => escribe(almacen, CLAVE, foto(partida, jug));
export const borra = (almacen) => { try { almacen?.removeItem(CLAVE); } catch { } };
// Devuelve la partida revisada, o null si no hay o no vale. lim: {misiones, armas, ropas, coches}
export function carga(almacen, lim) {
  const g = lee(almacen, CLAVE); if (!g || g.v !== VERSION) return null;
  const i = objeto(g.inv), lista = (l, vale, base) => [...new Set([...base, ...(Array.isArray(l) ? l.filter(vale) : [])])];
  const armas = lista(i.armas, x => lim.armas.includes(x), ['pistola']), ropas = lista(i.ropas, x => Number.isInteger(x) && x >= 0 && x < lim.ropas, [0]), cargas = {};
  for (const a of armas) cargas[a] = num(objeto(g.cargas)[a], 0, 99, 0);
  return {
    fecha: num(g.fecha, 0, 1e15, 0), siguiente: Math.floor(num(g.siguiente, 0, lim.misiones - 1, 0)), confianza: num(g.confianza, 0, 100, 50), marcas: { ...objeto(g.marcas) }, misiones: { ...objeto(g.misiones) }, decisiones: Array.isArray(g.decisiones) ? g.decisiones.filter(d => d && d.resumen) : [], atracos: Math.floor(num(g.atracos, 0, 999, 0)), secundarias: Object.fromEntries(Object.entries(objeto(g.secundarias)).filter(([, v]) => typeof v === 'string')),
    dinero: Math.round(num(g.dinero, 0, 1e7, 250)), puntos: Math.round(num(g.puntos, 0, 15, 12)), multas: (Array.isArray(g.multas) ? g.multas : []).filter(m => m && PERDIDA[m.tipo]).map(m => ({ tipo: m.tipo, p: PERDIDA[m.tipo] })), reserva: Math.round(num(g.reserva, 0, 999, 60)), cargas, armaId: armas.includes(g.armaId) ? g.armaId : 'pistola', chaleco: num(g.chaleco, 0, 100, 0), ropa: ropas.includes(g.ropa) ? g.ropa : 0,
    inv: { armas, ropas, silenciador: !!i.silenciador, coches: lista(i.coches, x => lim.coches.includes(x), []), abogado: !!i.abogado, paquetes: Math.floor(num(i.paquetes, 0, 99, 0)), tabaco: Math.floor(num(i.tabaco, 0, 99, 0)), ...(i.bolsa ? { bolsa: true } : {}), botin: (Array.isArray(i.botin) ? i.botin : []).filter(o => o && typeof o.nombre === 'string').slice(0, i.bolsa ? 16 : 4).map(o => ({ id: String(o.id), nombre: o.nombre, valor: Math.round(num(o.valor, 0, 5000, 0)) })),
      materiales: Object.fromEntries(Object.entries(objeto(i.materiales)).map(([k, v]) => [k, Math.floor(num(v, 0, 99, 0))])), herramientas: Array.isArray(i.herramientas) ? i.herramientas.filter(x => typeof x === 'string') : [] },
  };
}
// Partida nueva
export const nueva = () => ({ siguiente: 0, confianza: 50, marcas: {}, misiones: {}, decisiones: [], atracos: 0, secundarias: {}, dinero: 250, puntos: 12, multas: [], reserva: 60, cargas: { pistola: 12 }, armaId: 'pistola', chaleco: 0, ropa: 0, inv: { armas: ['pistola'], silenciador: false, ropas: [0], coches: [], abogado: false, paquetes: 0, tabaco: 0, botin: [], materiales: {}, herramientas: [] } });
export function aplica(g, partida, jug) {
  const { siguiente, confianza, marcas, misiones, decisiones, atracos = 0, secundarias = {}, ...j } = g; delete j.v; delete j.fecha;
  Object.assign(partida, { siguiente, confianza, marcas, misiones, decisiones, atracos, secundarias }); jug.cigarro = 0;
  jug.inv = j.inv; jug.cargas = j.cargas; jug.dinero = j.dinero; jug.puntos = j.puntos ?? 12; jug.multas = j.multas || []; jug.reserva = j.reserva; jug.chaleco = j.chaleco; jug.equipa(j.armaId); jug.vistete(j.ropa);
}
