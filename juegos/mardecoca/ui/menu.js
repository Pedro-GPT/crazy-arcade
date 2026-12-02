// Menú principal, pausa, opciones y tiendas
import { examen } from '../systems/carnet.js';
const $ = (id) => document.getElementById(id), hace = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export class Menu {
  constructor(op, alCambiar) { // op: opciones vivas; alCambiar(): se llama con cada cambio
    Object.assign(this, { op, alCambiar }); const o = $('opciones');
    const fila = (nombre, ctl, sal) => { const l = hace('label'); l.append(hace('span', '', nombre), ctl, sal || hace('output')); o.append(l); };
    const barra = (k, nombre, min, max, paso, txt) => { const i = hace('input'), s = hace('output'); Object.assign(i, { type: 'range', min, max, step: paso, value: op[k] }); const p = () => { s.textContent = txt(op[k]); }; i.oninput = () => { op[k] = +i.value; p(); alCambiar(k); }; p(); fila(nombre, i, s); };
    barra('volumen', 'Volumen', 0, 100, 5, v => v + ' %'); barra('musica', 'Música', 0, 100, 5, v => v + ' %'); barra('sensibilidad', 'Sensibilidad del ratón', .2, 3, .1, v => v.toFixed(1));
    const s = hace('select'); for (const [k, t] of [['baja', 'Baja (sin sombras)'], ['media', 'Media'], ['alta', 'Alta']]) { const q = hace('option', '', t); q.value = k; s.append(q); } s.value = op.calidad; s.onchange = () => { op.calidad = s.value; alCambiar('calidad'); }; fila('Calidad gráfica', s);
    const b = hace('button', '', 'Volver'); b.onclick = () => this.opciones(false); o.append(b);
  }
  opciones(si) { $('opciones').hidden = !si; $('menu').hidden = si; }
  // botones: [texto, función, confirmar?]. Con "confirmar" hace falta un segundo clic
  pinta(texto, botones) {
    this.opciones(false); $('carga').textContent = texto; const m = $('menu'); m.replaceChildren();
    for (const [t, f, conf] of botones) { const b = hace('button', '', t); let seguro = !conf; b.onclick = () => { if (!seguro) { seguro = true; b.textContent = conf; setTimeout(() => { seguro = false; b.textContent = t; }, 4000); return; } f(); }; m.append(b); }
    const b = hace('button', 'sec', 'Opciones'); b.onclick = () => this.opciones(true); m.append(b);
  }
}
// Elegir personaje. lista: [{id, nombre, descripcion, bloqueado, como}]. Devuelve el id elegido (o null)
export function eligePersonaje(lista, actual) {
  const p = $('pantalla'); p.hidden = false; document.exitPointerLock?.();
  return new Promise(r => {
    p.replaceChildren(hace('h2', '', 'Elige personaje')); const t = hace('section', 'tienda');
    for (const a of lista) { const f = hace('article'), x = hace('span'); x.append(hace('b', '', a.nombre + (a.especial ? ' ★' : '')), hace('i', '', a.bloqueado ? '🔒 ' + a.como : a.descripcion || '')); const b = hace('button', '', a.id === actual ? '✓ Elegido' : a.bloqueado ? 'Bloqueado' : 'Elegir'); b.disabled = a.bloqueado || a.id === actual; b.onclick = () => { p.hidden = true; r(a.id); }; f.append(x, b); t.append(f); }
    const s = hace('button', '', 'Volver'); s.onclick = () => { p.hidden = true; r(null); }; const d = hace('div'); d.append(s); p.append(t, hace('p', 'bolsa', 'Al cambiar de personaje el juego se recarga (la partida guardada se mantiene).'), d);
  });
}
// Pantalla de tienda. lista(): artículos de ahora; compra(id): devuelve {ok, msg}
export function pantallaTienda(titulo, dinero, lista, compra) {
  const p = $('pantalla'); p.hidden = false; document.exitPointerLock?.();
  return new Promise(r => {
    let msg = ''; const cierra = () => { removeEventListener('keydown', tecla, true); p.hidden = true; r(); }, tecla = (e) => { if (e.code === 'Escape') { e.stopImmediatePropagation(); cierra(); } };
    const pinta = () => {
      p.replaceChildren(hace('h2', '', titulo), hace('p', 'bolsa', dinero().toLocaleString('es-ES') + ' €')); const t = hace('section', 'tienda');
      for (const a of lista()) {
        const f = hace('article'), x = hace('span'); x.append(hace('b', '', a.nombre), hace('i', '', a.texto)); const b = hace('button', '', a.accion === 'puesto' ? '✓' : a.accion === 'usar' ? 'Usar' : a.accion === 'examen' ? 'Examen' : a.accion === 'vender' ? '+' + a.precio.toLocaleString('es-ES') + ' €' : a.precio.toLocaleString('es-ES') + ' €');
        b.disabled = !a.puede; b.onclick = () => { if (a.accion === 'examen') return pintaExamen(a, examen(3), 0); msg = compra(a.id).msg; pinta(); }; f.append(x, b); t.append(f);
      }
      const s = hace('button', '', 'Salir'); s.onclick = cierra; const d = hace('div'); d.append(s); p.append(t, hace('p', 'bolsa', msg || ' '), d);
    };
    // Examen teórico: una pregunta cada vez; un fallo y vuelves a la lista (otro intento, otras preguntas)
    const pintaExamen = (a, l, k) => {
      if (k === l.length) { msg = 'Examen aprobado. ' + compra(a.id).msg; return pinta(); }
      const q = l[k], t = hace('section', 'tienda'); p.replaceChildren(hace('h2', '', `Examen teórico · pregunta ${k + 1} de ${l.length}`), hace('p', 'bolsa', q.p));
      for (const o of q.ops) { const f = hace('article'), b = hace('button', '', o); b.onclick = () => { if (o === q.ok) pintaExamen(a, l, k + 1); else { msg = `Suspendido: la respuesta era «${q.ok}». Puedes repetirlo.`; pinta(); } }; f.append(hace('span', '', ''), b); t.append(f); }
      const s = hace('button', '', 'Dejarlo'); s.onclick = () => { msg = ''; pinta(); }; const d = hace('div'); d.append(s); p.append(t, d);
    };
    addEventListener('keydown', tecla, true); pinta();
  });
}
