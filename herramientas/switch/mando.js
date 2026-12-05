/* Joy-Con / mando en el navegador de la Switch (Gamepad API, con flechas del teclado como reserva).
   Cada juego define antes window.MANDO_JUEGO = { menu(), selector, juego(m, dt), suelta(), sinFlechasMenu() }.
   m = { b: botones pulsados, d: recién pulsados, lx, ly, rx, ry }  (nombres de la disposición de Nintendo)
   Índices "standard": 0 B, 1 A, 2 Y, 3 X, 4 L, 5 R, 6 ZL, 7 ZR, 8 −, 9 +, 10 L3, 11 R3, 12-15 cruceta ↑ ↓ ← →. */
(function(){
  const NOMBRES = ['B','A','Y','X','L','R','ZL','ZR','MENOS','MAS','L3','R3','ARRIBA','ABAJO','IZQ','DCHA'];
  const J = () => window.MANDO_JUEGO;
  const tecla = (code, abajo) => window.dispatchEvent(new KeyboardEvent(abajo ? 'keydown' : 'keyup', {code: code, key: code, bubbles: true}));
  const pulsa = code => { tecla(code, true); setTimeout(() => tecla(code, false), 90); };
  const mantener = {};   // teclas que el mando tiene pulsadas ahora
  const ten = (code, v) => { v = !!v; if (!!mantener[code] !== v){ mantener[code] = v; tecla(code, v); } };
  const sueltaTeclas = () => { for (const c in mantener) ten(c, false); };
  window.MANDO = {tecla, pulsa, ten, sueltaTeclas};

  // ---- Lectura: junta todos los mandos (los dos Joy-Con pueden salir como uno o como dos) ----
  const kbd = {};   // reserva: flechas / Enter / Escape del teclado (por si la cruceta llega como teclas)
  const KBD = {ArrowUp:'ARRIBA', ArrowDown:'ABAJO', ArrowLeft:'IZQ', ArrowRight:'DCHA'};   // Enter y Escape de verdad ya llegan solos al juego
  addEventListener('keydown', e => { if (e.isTrusted && KBD[e.code]) kbd[KBD[e.code]] = 1; }, true);
  addEventListener('keyup', e => { if (e.isTrusted && KBD[e.code]) kbd[KBD[e.code]] = 0; }, true);
  let antes = {};
  function lee(){
    const b = {}, m = {b, d: {}, lx: 0, ly: 0, rx: 0, ry: 0, hay: false};
    let pads = []; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch(e){}
    for (let i = 0; i < (pads ? pads.length : 0); i++){
      const p = pads[i]; if (!p || p.connected === false) continue; m.hay = true;
      p.buttons.forEach((x, k) => { const v = typeof x === 'object' ? (x.pressed || x.value > 0.5) : x > 0.5; if (v && NOMBRES[k]) b[NOMBRES[k]] = 1; });
      const ax = p.axes || [], mx = (a, v) => Math.abs(v || 0) > Math.abs(a) ? v : a;
      m.lx = mx(m.lx, ax[0]); m.ly = mx(m.ly, ax[1]); m.rx = mx(m.rx, ax[2]); m.ry = mx(m.ry, ax[3]);
    }
    for (const k in kbd) if (kbd[k]) b[k] = 1;
    const zm = v => Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82;   // zona muerta
    m.lx = zm(m.lx); m.ly = zm(m.ly); m.rx = zm(m.rx); m.ry = zm(m.ry);
    for (const k in b) if (!antes[k]) m.d[k] = 1;
    antes = b; return m;
  }

  // ---- Menús: un marco que se mueve por los botones visibles ----
  let foco = null, tRep = 0, dirAntes = '';
  const st = document.createElement('style');
  st.textContent = '.mandoFoco{outline:4px solid #ffb000!important;outline-offset:3px!important;box-shadow:0 0 0 7px rgba(255,176,0,.35)!important}';
  document.head.appendChild(st);
  const visible = el => { if (!el.getClientRects().length) return false; const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return false;
    const s = getComputedStyle(el); if (s.visibility === 'hidden' || s.pointerEvents === 'none' || el.disabled) return false;
    for (let p = el; p; p = p.parentElement){ const q = getComputedStyle(p); if (q.display === 'none' || +q.opacity === 0) return false; } return true; };
  const candidatos = () => [].filter.call(document.querySelectorAll(J().selector), visible);
  const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function pon(el){
    if (foco) foco.classList.remove('mandoFoco');
    foco = el; if (!el) return; el.classList.add('mandoFoco');
    try { el.scrollIntoView({block: 'nearest'}); } catch(e){ try { el.scrollIntoView(false); } catch(_){} }
  }
  function mueve(dx, dy){
    const L = candidatos(); if (!L.length) return;
    if (!foco || L.indexOf(foco) < 0) return pon(L[0]);
    const [x0, y0] = centro(foco); let mejor = null, pm = 1e9;
    for (const el of L){ if (el === foco) continue; const [x, y] = centro(el), vx = x - x0, vy = y - y0;
      const a = vx * dx + vy * dy; if (a <= 4) continue; const p = Math.abs(vx * dy - vy * dx); const s = a + p * 2.5; if (s < pm){ pm = s; mejor = el; } }
    if (mejor) pon(mejor);
  }
  function ajusta(el, k){   // ← → cambian deslizadores y desplegables
    if (el.type === 'range'){ const s = +el.step || 1; el.value = Math.min(+el.max, Math.max(+el.min, +el.value + k * s)); }
    else if (el.tagName === 'SELECT'){ el.selectedIndex = Math.min(el.options.length - 1, Math.max(0, el.selectedIndex + k)); }
    else return false;
    el.dispatchEvent(new Event('input', {bubbles: true})); el.dispatchEvent(new Event('change', {bubbles: true})); return true;
  }
  function menu(m, dt){
    const L = candidatos();
    if (!foco || L.indexOf(foco) < 0){   // dónde empieza el marco: lo que diga el juego, si no el primero que no esté en la lista de evitar
      const ini = J().inicial ? L.filter(e => e.matches(J().inicial)) : [], ev = J().evitar ? L.filter(e => !e.matches(J().evitar)) : L;
      pon(ini[0] || L.filter(e => /primary/.test(e.className))[0] || ev[0] || L[0] || null);
    }
    let dir = m.b.ARRIBA || m.ly < -0.6 ? 'u' : m.b.ABAJO || m.ly > 0.6 ? 'd' : m.b.IZQ || m.lx < -0.6 ? 'l' : m.b.DCHA || m.lx > 0.6 ? 'r' : '';
    if (dir && dir === dirAntes){ tRep -= dt; if (tRep > 0) dir = ''; else tRep = 0.15; } else tRep = 0.4;
    dirAntes = dir || (m.b.ARRIBA || m.b.ABAJO || m.b.IZQ || m.b.DCHA || Math.abs(m.lx) > 0.6 || Math.abs(m.ly) > 0.6 ? dirAntes : '');
    if (dir && J().flecha && J().flecha(dir)) dir = '';   // el juego puede quedarse la flecha (p. ej. cambiar de coche)
    if (dir === 'u') mueve(0, -1); else if (dir === 'd') mueve(0, 1);
    else if (dir === 'l'){ if (!(foco && ajusta(foco, -1))) mueve(-1, 0); }
    else if (dir === 'r'){ if (!(foco && ajusta(foco, 1))) mueve(1, 0); }
    if (m.d.A && foco){ if (foco.tagName === 'SUMMARY' || foco.tagName === 'DETAILS'){ const d = foco.closest('details'); if (d) d.open = !d.open; } else foco.click(); }
    if (m.d.B || m.d.MAS) pulsa('Escape');
    if (J().enMenu) J().enMenu(m);
  }

  // ---- Bucle ----
  let t0 = performance.now(), enMenu = true;
  function paso(){
    const t = performance.now(), dt = Math.min(0.1, (t - t0) / 1000); t0 = t;
    const j = J(); if (j){
      const m = lee(), menuAhora = j.menu();
      if (menuAhora !== enMenu){ enMenu = menuAhora; sueltaTeclas(); if (j.suelta) j.suelta(); if (!enMenu) pon(null); }
      if (enMenu) menu(m, dt); else j.juego(m, dt);
    }
    requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
})();
