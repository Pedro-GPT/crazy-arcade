/* Mar de Coca en Switch: controles táctiles.
   Izquierda: joystick (andar / conducir). Resto de la pantalla: arrastrar = cámara.
   Botones: disparo, apuntar, E, correr, recargar, agacharse, espacio, números 1-6, pausa. */
(function(){
  const $ = id => document.getElementById(id);
  const css = `
  #tc{position:fixed;top:0;left:0;right:0;bottom:0;z-index:40;display:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
  #tc.on{display:block}
  #tcCam{position:absolute;top:0;left:0;right:0;bottom:0}
  #tcJoy{position:absolute;left:0;top:35%;width:34%;bottom:0}
  #tcBase{position:absolute;width:190px;height:190px;margin:-95px 0 0 -95px;border-radius:50%;background:rgba(255,255,255,.08);border:2px solid rgba(255,255,255,.25);display:none}
  #tcKnob{position:absolute;left:50%;top:50%;width:80px;height:80px;margin:-40px 0 0 -40px;border-radius:50%;background:rgba(255,255,255,.35)}
  .tcB{position:absolute;display:flex;align-items:center;justify-content:center;border-radius:50%;background:rgba(20,22,26,.45);border:2px solid rgba(255,255,255,.35);color:#fff;font:700 15px/1 sans-serif;text-align:center}
  .tcB.on{background:rgba(255,190,60,.55)}
  .tcN{width:46px;height:46px;border-radius:10px;font-size:18px}
  #tcSaltar{position:fixed;right:20px;top:20px;z-index:60;display:none;padding:12px 18px;border-radius:10px;background:rgba(20,22,26,.6);border:2px solid rgba(255,255,255,.4);color:#fff;font:700 16px sans-serif}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const tc = document.createElement('div'); tc.id = 'tc';
  tc.innerHTML = '<div id="tcCam"></div><div id="tcJoy"><div id="tcBase"><div id="tcKnob"></div></div></div>';
  document.body.appendChild(tc);
  const saltar = document.createElement('div'); saltar.id = 'tcSaltar'; saltar.textContent = 'SALTAR ⏎'; document.body.appendChild(saltar);

  // Teclas simuladas: pasan por los mismos oyentes que el teclado de verdad
  const tecla = (code, abajo) => window.dispatchEvent(new KeyboardEvent(abajo ? 'keydown' : 'keyup', {code: code, key: code, bubbles: true}));
  const pulsa = code => { tecla(code, true); setTimeout(() => tecla(code, false), 120); };
  const en = () => window.__en;

  // [texto, derecha, abajo, tamaño, acción]  acción: código de tecla (mantener) o función especial
  const BOTONES = [
    ['DISPARO', 40, 40, 120, 'disparo'],
    ['APUNTAR', 175, 30, 84, 'apuntar'],
    ['E', 60, 185, 84, 'KeyE'],
    ['CORRER', 270, 30, 76, 'ShiftLeft'],
    ['R', 160, 140, 64, 'KeyR'],
    ['C', 235, 125, 60, 'KeyC'],
    ['ESP', 160, 225, 60, 'Space'],
  ];
  const vivos = {};
  for (const [txt, r, b, s, acc] of BOTONES){
    const el = document.createElement('div'); el.className = 'tcB'; el.textContent = txt;
    el.style.cssText = `right:${r}px;bottom:${b}px;width:${s}px;height:${s}px`;
    tc.appendChild(el);
    el.addEventListener('touchstart', e => {
      e.preventDefault(); e.stopPropagation();
      const E = en(); if (!E) return;
      if (acc === 'disparo'){ E.dispara = E.mantiene = true; el.classList.add('on'); }
      else if (acc === 'apuntar'){ E.apunta = !E.apunta; el.classList.toggle('on', E.apunta); }
      else { tecla(acc, true); vivos[acc] = el; el.classList.add('on'); }
    }, {passive: false});
    const fin = e => {
      e.preventDefault(); const E = en(); if (!E) return;
      if (acc === 'disparo'){ E.mantiene = false; el.classList.remove('on'); }
      else if (acc !== 'apuntar'){ tecla(acc, false); delete vivos[acc]; el.classList.remove('on'); }
    };
    el.addEventListener('touchend', fin, {passive: false}); el.addEventListener('touchcancel', fin, {passive: false});
  }
  // Números 1-6 (armas, tienda de la cárcel, decisiones) y pausa
  for (let k = 1; k <= 6; k++){
    const el = document.createElement('div'); el.className = 'tcB tcN'; el.textContent = k;
    el.style.cssText = `left:${20 + (k - 1) * 54}px;top:62px`;
    el.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); pulsa('Digit' + k); }, {passive: false});
    tc.appendChild(el);
  }
  const pausa = document.createElement('div'); pausa.className = 'tcB tcN'; pausa.textContent = 'II';
  pausa.style.cssText = 'left:354px;top:62px;width:46px;height:46px';
  pausa.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); soltarTodo(); pulsa('Escape'); }, {passive: false});
  tc.appendChild(pausa);
  saltar.addEventListener('touchstart', e => { e.preventDefault(); pulsa('Enter'); }, {passive: false});
  saltar.addEventListener('click', () => pulsa('Enter'));

  // Joystick flotante: aparece donde se pone el dedo
  const joy = $('tcJoy'), base = $('tcBase'), knob = $('tcKnob'), R = 75;
  let jid = null, jx = 0, jy = 0; const dir = {KeyW: 0, KeyS: 0, KeyA: 0, KeyD: 0};
  const ponDir = (code, v) => { if (dir[code] !== v){ dir[code] = v; tecla(code, !!v); } };
  const mueve = (x, y) => {
    let dx = x - jx, dy = y - jy; const d = Math.hypot(dx, dy); if (d > R){ dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const nx = dx / R, ny = dy / R;
    ponDir('KeyW', ny < -0.35 ? 1 : 0); ponDir('KeyS', ny > 0.35 ? 1 : 0);
    ponDir('KeyA', nx < -0.35 ? 1 : 0); ponDir('KeyD', nx > 0.35 ? 1 : 0);
  };
  const sueltaJoy = () => { jid = null; base.style.display = 'none'; knob.style.transform = ''; for (const c in dir) ponDir(c, 0); };
  joy.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); if (jid !== null) return;
    const t = e.changedTouches[0]; jid = t.identifier; jx = t.clientX; jy = t.clientY;
    base.style.left = jx + 'px'; base.style.top = jy + 'px'; base.style.display = 'block'; mueve(jx, jy);
  }, {passive: false});
  joy.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) mueve(t.clientX, t.clientY); }, {passive: false});
  const finJoy = e => { for (const t of e.changedTouches) if (t.identifier === jid) sueltaJoy(); };
  joy.addEventListener('touchend', finJoy); joy.addEventListener('touchcancel', finJoy);

  // Cámara: arrastrar en el resto de la pantalla
  const cam = $('tcCam'), SENS = 1.6; const dedos = {};
  cam.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) dedos[t.identifier] = [t.clientX, t.clientY]; }, {passive: false});
  cam.addEventListener('touchmove', e => {
    e.preventDefault(); const E = en();
    for (const t of e.changedTouches){ const p = dedos[t.identifier]; if (!p) continue;
      if (E){ E.mx += (t.clientX - p[0]) * SENS; E.my += (t.clientY - p[1]) * SENS; }
      p[0] = t.clientX; p[1] = t.clientY; }
  }, {passive: false});
  const finCam = e => { for (const t of e.changedTouches) delete dedos[t.identifier]; };
  cam.addEventListener('touchend', finCam); cam.addEventListener('touchcancel', finCam);

  function soltarTodo(){
    sueltaJoy(); for (const c in vivos){ tecla(c, false); vivos[c].classList.remove('on'); delete vivos[c]; }
    const E = en(); if (E){ E.mantiene = false; }
    for (const k in dedos) delete dedos[k];
  }

  // Solo se ve durante el juego (HUD a la vista, sin menú ni decisión abiertos)
  const oculto = id => { const el = $(id); return !el || el.hidden; };
  setInterval(() => {
    const juego = !oculto('hud') && oculto('portada') === true && oculto('decide') && !document.body.classList.contains('charla');
    if (tc.classList.contains('on') && !juego) soltarTodo();
    tc.classList.toggle('on', juego);
    saltar.style.display = !oculto('cine') ? 'block' : 'none';   // igual que el "Enter: saltar" de las cinemáticas
    const ap = tc.querySelector('.tcB:nth-child(4)'); const E = en(); if (ap && E) ap.classList.toggle('on', !!E.apunta);
  }, 150);
})();
