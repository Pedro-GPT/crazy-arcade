// Materiales y armas fabricadas (sobre todo en la cárcel). Sin Three.js.
export const MATERIALES = {
  cuchara: 'Cuchara', cinta: 'Cinta aislante', palo: 'Palo de escoba', piedra: 'Piedra', metal: 'Trozo de metal', sabana: 'Sábana',
};
// res: lo que sale; tipo: 'arma' (va a inv.armas) o 'herramienta' (inv.herramientas)
export const RECETAS = {
  pincho: { nombre: 'Pincho', tipo: 'arma', pide: { cuchara: 1, cinta: 1 }, texto: 'Arma blanca: hace mucho daño de cerca' },
  porra: { nombre: 'Porra', tipo: 'arma', pide: { palo: 1, piedra: 1, cinta: 1 }, texto: 'Arma blanca: llega más lejos' },
  pala: { nombre: 'Pala improvisada', tipo: 'herramienta', pide: { metal: 1, palo: 1 }, texto: 'Excava el túnel el doble de rápido' },
  cuerda: { nombre: 'Cuerda de sábanas', tipo: 'herramienta', pide: { sabana: 2 }, texto: 'Para bajar el muro al salir del túnel' },
};
export const falta = (inv, id) => Object.entries(RECETAS[id].pide).filter(([m, n]) => (inv.materiales?.[m] || 0) < n).map(([m, n]) => `${MATERIALES[m]}${n > 1 ? ' ×' + n : ''}`);
export const tiene = (inv, id) => (inv.armas || []).includes(id) || (inv.herramientas || []).includes(id);
// Fabrica. Gasta los materiales y devuelve {ok, msg}
export function fabricar(inv, id) {
  const r = RECETAS[id]; if (!r) return { ok: false, msg: 'No existe' }; if (tiene(inv, id)) return { ok: false, msg: 'Ya lo tienes' };
  const f = falta(inv, id); if (f.length) return { ok: false, msg: 'Te falta: ' + f.join(', ') };
  for (const [m, n] of Object.entries(r.pide)) inv.materiales[m] -= n;
  if (r.tipo === 'arma') { inv.armas ||= []; inv.armas.push(id); } else { inv.herramientas ||= []; inv.herramientas.push(id); }
  return { ok: true, msg: `Has fabricado: ${r.nombre}` };
}
export function recoge(inv, m, n = 1) { inv.materiales ||= {}; inv.materiales[m] = (inv.materiales[m] || 0) + n; return `Coges: ${MATERIALES[m]}`; }
