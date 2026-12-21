// PANEL DE MOTORES: oírlos, acelerarlos y ponerle uno a cada coche. Se oyen todos; ponerlos, solo los desbloqueados.
(function (G) {
'use strict';
// j: { coches, sonido, ganados() -> cuántos motores hay desbloqueados, puesto(coche) -> id del motor o '', poner(coche, motor) }
G.PanelMotores = function (j) {
  const $ = i => document.getElementById(i), L = Motores.LISTA, S = j.sonido, NADA = 'Toca un motor para oírlo';
  const GUION = [[1.6, 0], [2, 1], [3.1, 0], [3.6, 1], [5, 0], [10.2, 1], [12.6, 0]];      // la prueba que hace solo: [hasta qué segundo, gas]
  let motor = null, vu = null, cual = -1, demo = 0, mia = false, pie = false;
  L.forEach((m, i) => { const b = document.createElement('button'); b.className = 'mt'; b.onclick = () => { b.blur(); enciende(i); }; $('mtl').append(b); });
  for (const c of j.coches) { const l = document.createElement('label'), s = document.createElement('select'), nom = document.createElement('span'); nom.dataset.nombre = c.nombre; l.append(nom, s); s.dataset.coche = c.id; s.onchange = () => { j.poner(c.id, s.value); const i = L.findIndex(m => m.id === s.value); if (i < 0) apaga(); else enciende(i); }; $('mtc').append(l); }
  function pinta() {
    const n = j.ganados();
    [...$('mtl').children].forEach((b, i) => { const m = L[i]; b.setAttribute('aria-pressed', i === cual); b.classList.toggle('cerrado', i >= n); b.innerHTML = `<b class="grande">${i + 1}</b><span><strong>${m.nombre}</strong><span>${m.nota}</span></span><em>${i < n ? (Motores.LIBRES ? 'Abierto' : 'Tuyo') : i === n ? `${m.zombis} zombis en una partida` : 'Bloqueado'}</em>`; });
    $('mtn').textContent = Motores.LIBRES ? 'Por ahora están todos abiertos: ponle a cada coche el que quieras.' : n < L.length ? `Cada motor se gana matando zombis en una sola partida, de uno en uno. El siguiente: ${L[n].nombre}, ${L[n].zombis} zombis.` : 'Ya tienes todos los motores.';
    for (const s of $('mtc').querySelectorAll('select')) { s.innerHTML = ''; s.add(new Option('El de siempre', '')); L.slice(0, n).forEach((m, i) => s.add(new Option(`${i + 1}. ${m.nombre}`, m.id))); s.value = j.puesto(s.dataset.coche); const x = s.previousSibling; x.textContent = x.dataset.nombre + (s.dataset.coche === j.elegido() ? ' (el que llevas)' : ''); }
  }
  const marca = () => [...$('mtl').children].forEach((b, i) => b.setAttribute('aria-pressed', i === cual));
  function enciende(i) { if (!L[i]) return; S.arrancar(); if (motor) motor.para(); motor = S.montaMotor(L[i].id); if (!motor) return; vu = new Motores.Vueltas(L[i]); cual = i; demo = 0; mia = false; marca(); $('mtq').textContent = `${i + 1}. ${L[i].nombre}${S.esMudo() ? ' (tienes el sonido apagado)' : ''}`; }
  function apaga() { if (motor) motor.para(); motor = null; cual = -1; pisa(false); marca(); $('mtq').textContent = NADA; $('mtr').textContent = ''; $('mta').style.transform = 'scaleX(0)'; }
  function pisa(x) { if (x && !motor) { $('mtq').textContent = 'Primero toca un motor de la lista'; return; } if (x) { mia = true; S.arrancar(); } pie = x; $('mtg').classList.toggle('on', pie); }
  const g = $('mtg'); g.onpointerdown = e => { e.preventDefault(); g.setPointerCapture(e.pointerId); pisa(true); }; g.onpointerup = g.onpointercancel = () => pisa(false); $('mtp').onclick = e => { e.currentTarget.blur(); apaga(); };
  return {
    pinta, apaga, pisa, enciende,
    paso(dt) { if (!motor) return; demo += dt; const gas = mia ? +pie : (GUION.find(x => demo < x[0]) || [0, 0])[1]; motor.regla(vu.rpm, vu.paso(dt, gas)); $('mtr').textContent = `${Math.round(vu.rpm / 50) * 50} rpm · ${vu.marcha}ª`; $('mta').style.transform = `scaleX(${vu.rpm / vu.m.max})`; },
  };
};
})(window);
