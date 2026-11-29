// Personajes jugables (models/personajes.json). Sin Three.js.
// Para añadir uno: mete su GLB en models/ y una entrada en personajes.json {id, nombre, archivo, descripcion, carnet, desbloqueo?}
// desbloqueo.mision = n: se desbloquea al completar la misión n de la historia principal (y queda desbloqueado para siempre)
export const PREDETERMINADO = 'pedro';
export function desbloqueado(p, desbloqueos = []) { return !p.desbloqueo || desbloqueos.includes(p.id); }
// Personajes que quedan desbloqueados con lo jugado. misionesHechas: nº de misiones de la historia completadas
export function nuevosDesbloqueos(lista, desbloqueos = [], misionesHechas = 0) {
  return lista.filter(p => p.desbloqueo?.mision && !desbloqueos.includes(p.id) && misionesHechas >= p.desbloqueo.mision).map(p => p.id);
}
// El que toca usar: el elegido si existe y está desbloqueado; si no, el predeterminado; si no, el primero
export function elegido(lista, id, desbloqueos = []) {
  const p = lista.find(q => q.id === id); if (p && desbloqueado(p, desbloqueos)) return p;
  return lista.find(q => q.id === PREDETERMINADO) || lista[0];
}
