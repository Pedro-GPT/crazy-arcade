// Inventario (se ve al pulsar Esc): lo que llevas, tus armas (y cuál llevas en la mano), fabricar armas blancas
// con los materiales, y las misiones y cosas pendientes. d: datos que prepara main.js; accion(tipo, id) los cambia
const hace = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export function pintaInventario(el, d, accion) {
  el.replaceChildren(); el.hidden = false;
  const col = (titulo) => { const c = hace('section', 'inv-col'); c.append(hace('h3', '', titulo)); el.append(c); return c; };
  const fila = (c, txt, sub, boton, fn, activo = true) => { const f = hace('div', 'inv-fila'), x = hace('span'); x.append(hace('b', '', txt)); if (sub) x.append(hace('i', '', sub)); f.append(x); if (boton) { const b = hace('button', '', boton); b.disabled = !activo; b.onclick = fn; f.append(b); } c.append(f); };
  // Lo que llevas
  const a = col('Llevas');
  fila(a, `${d.dinero.toLocaleString('es-ES')} €`, `Vida ${Math.round(d.vida)} %${d.chaleco ? ` · chaleco ${Math.round(d.chaleco)} %` : ''} · ${d.carnet}`);
  for (const w of d.armas) fila(a, w.nombre + (w.enMano ? ' ✓' : ''), w.blanca ? 'Arma blanca · clic izquierdo · Q para cambiar' : `${w.balas} en el cargador · ${d.reserva} de reserva${w.silenciador ? ' · silenciador' : ''}`, w.enMano ? 'En la mano' : 'Llevar', () => accion('arma', w.id), !w.enMano && !w.bloqueada);
  for (const o of d.objetos) fila(a, o.nombre, o.texto);
  // Fabricar
  const f = col('Fabricar');
  fila(f, 'Materiales', Object.keys(d.materiales).length ? Object.entries(d.materiales).map(([m, n]) => `${m} ×${n}`).join(' · ') : 'No tienes. En la cárcel se encuentran por el taller, el comedor y el patio');
  for (const r of d.recetas) fila(f, r.nombre, r.tienes ? 'Ya lo tienes' : r.falta.length ? 'Falta: ' + r.falta.join(', ') : r.texto, r.tienes ? '✓' : 'Fabricar', () => accion('fabricar', r.id), !r.tienes && !r.falta.length);
  // Misiones y pendientes
  const m = col('Misiones y cosas que hacer');
  for (const t of d.tareas) fila(m, t.titulo, t.texto);
}
