// Controles táctiles (móvil y tableta): joystick a la izquierda, arrastrar el dedo para mover la cámara y botones a la derecha.
// No hay lógica nueva: los botones «pulsan» las mismas teclas y el mismo ratón que lee systems/entrada.js.
export const esTactil = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; // el dedo es el puntero principal (no un portátil táctil con ratón)

// en: Entrada. o: { pausa(), siguienteArma() → código de tecla, enCoche() → bool }
export function controlesTactiles(en, o) {
  document.body.classList.add('tactil');
  const capa = document.createElement('div'); capa.id = 'tactil'; document.body.append(capa);
  const hace = (cls, txt) => { const e = document.createElement('div'); e.className = cls; if (txt) e.textContent = txt; capa.append(e); return e; };
  const pulsa = (c) => { en.nuevas.add(c); en.t.add(c); }, suelta = (c) => en.t.delete(c);
  const toque = (e, f) => { e.preventDefault(); e.stopPropagation(); f(e); };

  // ---- Joystick (aparece donde pones el dedo, en la mitad izquierda) ----
  const base = hace('palanca'), bola = document.createElement('i'); base.append(bola); base.hidden = true;
  let jId = null, j0 = null; const R = 56, TECLAS = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ShiftLeft'];
  const mueve = (x, y) => {
    const dx = x - j0.x, dy = y - j0.y, d = Math.hypot(dx, dy), k = Math.min(1, d / R), nx = d ? dx / d * k : 0, ny = d ? dy / d * k : 0;
    bola.style.transform = `translate(${nx * R}px, ${ny * R}px)`;
    const quiere = { KeyW: ny < -.35, KeyS: ny > .35, KeyA: nx < -.35, KeyD: nx > .35, ShiftLeft: k > .95 && !o.enCoche() };
    for (const t of TECLAS) quiere[t] ? en.t.add(t) : en.t.delete(t);
  };
  const sueltaJoy = () => { jId = null; base.hidden = true; for (const t of TECLAS) en.t.delete(t); };

  // ---- Cámara: arrastrar con el dedo en cualquier sitio libre ----
  let cId = null, c0 = null;
  const lienzo = en.lienzo;
  lienzo.addEventListener('touchstart', e => toque(e, () => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth * .42 && jId == null) { jId = t.identifier; j0 = { x: t.clientX, y: t.clientY }; base.hidden = false; base.style.left = t.clientX - R + 'px'; base.style.top = t.clientY - R + 'px'; mueve(t.clientX, t.clientY); }
      else if (cId == null) { cId = t.identifier; c0 = { x: t.clientX, y: t.clientY }; }
    }
  }), { passive: false });
  lienzo.addEventListener('touchmove', e => toque(e, () => {
    for (const t of e.changedTouches) {
      if (t.identifier === jId) mueve(t.clientX, t.clientY);
      if (t.identifier === cId) { en.mx += (t.clientX - c0.x) * 2.2; en.my += (t.clientY - c0.y) * 2.2; c0 = { x: t.clientX, y: t.clientY }; }
    }
  }), { passive: false });
  const fin = (e) => toque(e, () => { for (const t of e.changedTouches) { if (t.identifier === jId) sueltaJoy(); if (t.identifier === cId) cId = null; } });
  lienzo.addEventListener('touchend', fin, { passive: false }); lienzo.addEventListener('touchcancel', fin, { passive: false });

  // ---- Botones ----
  // mantener: la tecla sigue pulsada mientras el dedo está encima (E para forzar, cachear, cavar…)
  const boton = (cls, txt, abajo, arriba) => {
    const b = hace('bt ' + cls, txt);
    b.addEventListener('touchstart', e => toque(e, () => { b.classList.add('on'); abajo(); }), { passive: false });
    const up = (e) => toque(e, () => { b.classList.remove('on'); arriba?.(); });
    b.addEventListener('touchend', up, { passive: false }); b.addEventListener('touchcancel', up, { passive: false });
    return b;
  };
  const tecla = (cls, txt, c) => boton(cls, txt, () => pulsa(c), () => suelta(c));
  const B = {};
  B.disparo = boton('disparo', '🔫', () => { en.dispara = en.mantiene = true; }, () => { en.mantiene = false; });
  const mira = B.apunta = boton('apunta', '◎', () => { en.apunta = !en.apunta; mira.classList.toggle('fijo', en.apunta); });
  B.accion = tecla('accion', 'E', 'KeyE');
  B.recarga = tecla('recarga', 'R', 'KeyR');
  B.arma = boton('arma', '⇄', () => pulsa(o.siguienteArma()), () => { for (const k of [...en.t]) if (/^Digit|KeyQ/.test(k)) en.t.delete(k); });
  B.agacha = tecla('agacha', 'C', 'KeyC');
  B.espacio = tecla('espacio', '✋', 'Space');
  B.fumar = tecla('fumar', 'T', 'KeyT');
  B.caja = tecla('caja', 'G', 'KeyG');
  boton('pausa', '☰', () => o.pausa());
  hace('girar', 'Gira el móvil para jugar en horizontal ↻');
  // Al pausar o abrir una pantalla, se sueltan los dedos
  return {
    suelta() { sueltaJoy(); cId = null; en.apunta = false; mira.classList.remove('fijo'); },
    // Solo se ven los botones que sirven ahora mismo (v: {accion: bool, recarga: bool, …}); si desaparece el de apuntar, deja de apuntar
    muestra(v) { for (const k in B) { const ver = !!v[k]; if (B[k].hidden === ver) B[k].hidden = !ver; } if (!v.apunta && en.apunta) { en.apunta = false; mira.classList.remove('fijo'); } },
  };
}
