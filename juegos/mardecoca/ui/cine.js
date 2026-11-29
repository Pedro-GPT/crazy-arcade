// Interfaz de escenas, decisiones, condena y final
import { condena, texto } from '../systems/partida.js';
import { TITULAR, CARNET } from '../systems/carnet.js';
const $ = (id) => document.getElementById(id);
export class UiCine {
  constructor() {
    const d = document.createElement('div'); d.id = 'cine'; d.hidden = true; d.innerHTML = '<div id="negro"></div><div class="banda"></div><div class="banda abajo"></div><div id="rotulo"></div><div id="subt"></div><div id="salta">Enter: saltar</div>'; document.body.append(d);
    const q = document.createElement('div'); q.id = 'decide'; q.hidden = true; document.body.append(q); const p = document.createElement('div'); p.id = 'pantalla'; p.hidden = true; document.body.append(p);
  }
  abre(vista) { $('cine').hidden = false; $('hud').hidden = true; $('salta').hidden = !vista; this.negro(1); }
  cierra() { $('cine').hidden = true; $('hud').hidden = false; this.sub(null); this.rotulo(''); }
  negro(o) { $('negro').style.opacity = o; }
  rotulo(t) { $('rotulo').textContent = t; }
  sub(s) { const id = s ? s.quien + s.texto : ''; if (id === this._s) return; this._s = id; $('subt').replaceChildren(); if (s) { if (s.quien) { const b = document.createElement('b'); b.textContent = s.quien + ': '; $('subt').append(b); } $('subt').append(s.texto); } }
  // ---- Decisión ----
  decision(d) {
    const c = $('decide'); c.hidden = !d; if (!d) { this._d = null; return; }
    if (this._d !== d) { this._d = d; c.replaceChildren(); const t = document.createElement('p'); t.textContent = d.def.texto; c.append(t); d.def.opciones.forEach((o, i) => { const b = document.createElement('div'); b.className = 'op'; b.textContent = `${i + 1}  ${o.texto}`; b.onclick = () => d.elige(i); c.append(b); }); const r = document.createElement('div'); r.className = 'reloj'; r.append(document.createElement('i')); c.append(r); }
    c.lastChild.firstChild.style.width = Math.max(0, d.queda / (d.def.segundos || 10) * 100) + '%';
  }
  // ---- Pantallas. Devuelven una promesa con lo elegido ----
  _pantalla(titulo, lineas, botones) {
    const p = $('pantalla'); p.hidden = false; p.replaceChildren(); document.exitPointerLock?.(); const h = document.createElement('h2'); h.textContent = titulo; p.append(h); for (const l of lineas) { const e = document.createElement('p'); e.textContent = l; p.append(e); }
    return new Promise(r => { const f = document.createElement('div'); for (const [id, t, no] of botones) { const b = document.createElement('button'); b.textContent = t; b.disabled = !!no; b.onclick = () => { p.hidden = true; r(id); }; f.append(b); } p.append(f); });
  }
  condena(historial, dinero, pagado) { const c = condena(historial); if (pagado) c.abogado = 0; return this._pantalla('Condena: ' + texto(c.meses), c.lista.map(d => `${d.nombre}${d.n > 1 ? ' ×' + d.n : ''}: ${d.meses ? texto(d.meses) : 'multa'}`), [['abogado', `Abogado (${pagado ? 'ya pagado' : c.abogado.toLocaleString('es-ES') + ' €'}): baja a ${texto(c.conAbogado)}`, dinero < c.abogado], ['carcel', 'Cumplir condena en Cala Negra (la cárcel se juega)']]).then(r => ({ r, c })); }
  // Carnet de conducir. r: {antes, despues, lista} si viene de un atestado; si no, solo se enseña. puntos: los de ahora
  carnet(puntos, r, foto) {
    const p = $('pantalla'); p.hidden = false; p.replaceChildren(); document.exitPointerLock?.(); const T = TITULAR, h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    p.append(h('h2', '', r ? 'Comisaría Central · Atestado' : 'Tu carnet de conducir'));
    const c = h('div', 'carnet'), cab = h('div', 'cab'); cab.append(h('b', '', 'PERMISO DE CONDUCCIÓN'), h('span', '', T.autoridad)); const marco = h('div', 'foto', foto ? null : 'FOTO PENDIENTE'), d = h('dl'); if (foto) { const im = h('img'); im.src = foto; im.alt = 'Foto del titular'; marco.append(im); }
    for (const [k, v] of [['1', T.apellidos], ['2', T.nombre], ['3', `${T.nacimiento} · ${T.lugar}`], ['4a', T.expedicion], ['4b', T.validez], ['5', T.numero], ['9', T.clase]]) d.append(h('dt', '', k + '.'), h('dd', '', v));
    const pts = h('div', 'puntos' + (puntos <= 0 ? ' fuera' : '')); pts.append(h('b', '', puntos <= 0 ? '0' : String(puntos)), h('span', '', puntos <= 0 ? 'RETIRADO' : `de ${CARNET.max} puntos`));
    c.append(cab, marco, d, pts); p.append(c);
    if (r) {
      const l = h('div', 'multas'); for (const m of r.lista) { const f = h('p'); f.append(h('span', '', m.motivo), h('b', '', `−${m.p}`)); l.append(f); }
      const t = h('p', 'saldo'); t.append(`Tenías ${r.antes} puntos. Te quedan `, h('b', '', String(r.despues)), '.'); l.append(t);
      if (r.despues <= 0) l.append(h('p', 'aviso', 'Te han retirado el carnet. Si la policía te ve conducir, te parará. Puedes sacártelo otra vez en la autoescuela.'));
      else if (r.despues <= 3) l.append(h('p', 'aviso', 'Te quedan pocos puntos. En la autoescuela hay cursos de recuperación.'));
      p.append(l);
    }
    return new Promise(res => { const f = h('div'), b = h('button', '', r ? 'Firmar el atestado y salir' : 'Cerrar'); b.onclick = () => { p.hidden = true; res(); }; f.append(b); p.append(f); });
  }
  fin(motivo, decisiones) { return this._pantalla('FIN', [motivo, ...(decisiones.length ? ['Las decisiones que te trajeron aquí:', ...decisiones.map(d => `· ${d.resumen}${d.porTiempo ? ' (no elegiste a tiempo)' : ''}`)] : ['No llegaste a tomar ninguna decisión.'])], [['menu', 'Empezar una partida nueva']]); }
}
