/* Mar de Coca con Joy-Con. Necesita window.__en (entrada, lo añade build_mdc.js), window.__J (lo pone el juego) y mando.js. */
(function(){
  const $ = id => document.getElementById(id);
  const abierto = id => { const e = $(id); return !!e && !e.hidden; };
  let arma = 0;
  window.MANDO_JUEGO = {
    selector: 'button, .op, select, input[type=range], summary',
    inicial: '#menu button, #decide .op',
    menu: () => !window.__en || !abierto('hud') || abierto('portada') || abierto('decide') || abierto('pantalla'),
    suelta(){ const E = window.__en; if (E){ E.apunta = false; E.mantiene = false; } },
    enMenu(m){ if (m.d.MENOS) window.MANDO.pulsa('Enter'); },   // − salta la cinemática
    juego(m, dt){
      const E = window.__en, M = window.MANDO, J = window.__J, coche = !!(J && J.jug && J.jug.modo === 'coche');
      // Moverse (stick izquierdo); en el coche ZR acelera y ZL frena
      M.ten('KeyW', m.ly < -0.45 || (coche && m.b.ZR)); M.ten('KeyS', m.ly > 0.45 || (coche && m.b.ZL));
      M.ten('KeyA', m.lx < -0.45); M.ten('KeyD', m.lx > 0.45);
      M.ten('ShiftLeft', m.b.L || m.b.L3);   // correr
      M.ten('KeyE', m.b.A);                  // coche, tienda, acción (se puede mantener)
      M.ten('Space', m.b.B);                 // manos arriba / freno de mano
      M.ten('KeyR', m.b.X);                  // recargar
      M.ten('KeyC', m.b.Y);                  // agacharse
      // Cámara (stick derecho), como si fuera el ratón
      E.mx += m.rx * 1100 * dt; E.my += m.ry * 750 * dt;
      // Apuntar (ZL) y disparar (ZR) a pie
      if (coche){ E.apunta = false; E.mantiene = false; }
      else { E.apunta = !!m.b.ZL; if (m.d.ZR) E.dispara = true; E.mantiene = !!m.b.ZR; }
      // R: siguiente arma · cruceta: 1-4 (armas, tienda de la cárcel)
      if (m.d.R){ arma = arma % 6 + 1; M.pulsa('Digit' + arma); }
      if (m.d.ARRIBA) M.pulsa('Digit1'); if (m.d.DCHA) M.pulsa('Digit2'); if (m.d.ABAJO) M.pulsa('Digit3'); if (m.d.IZQ) M.pulsa('Digit4');
      if (m.d.MAS) M.pulsa('Escape');
      if (m.d.MENOS) M.pulsa('Enter');
    },
  };
})();
