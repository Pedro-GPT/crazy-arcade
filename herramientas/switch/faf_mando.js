/* Fast and Fuñius con Joy-Con. Necesita window.__faf (lo añade build_faf.js) y mando.js. */
window.MANDO_JUEGO = {
  selector: 'button, .tCard',
  inicial: '.tCard.cur, #gPick, .primary',
  evitar: '#muteBtn, #pauseBtn, .sw',
  menu: () => !window.__faf || window.__faf.paused,
  suelta(){ const t = window.__faf && window.__faf.touch; if (t){ t.gas = t.brake = t.hb = t.steer = t.nitro = 0; } },
  enMenu(){},
  flecha(d){ if (window.__faf.menu !== 'garage' || (d !== 'l' && d !== 'r')) return false; window.MANDO.pulsa(d === 'l' ? 'ArrowLeft' : 'ArrowRight'); return true; },
  juego(m){
    const F = window.__faf, t = F.touch, M = window.MANDO;
    if (F.foot){   // a pie: stick o cruceta
      t.gas = t.brake = t.steer = 0;
      M.ten('KeyW', m.ly < -0.5 || m.b.ARRIBA || m.b.ZR); M.ten('KeyS', m.ly > 0.5 || m.b.ABAJO);
      M.ten('KeyA', m.lx < -0.5 || m.b.IZQ); M.ten('KeyD', m.lx > 0.5 || m.b.DCHA);
    } else {       // coche o moto: dirección analógica con el stick, ZR gas, ZL freno / marcha atrás
      M.ten('KeyW', m.b.ARRIBA); M.ten('KeyS', m.b.ABAJO); M.ten('KeyA', m.b.IZQ); M.ten('KeyD', m.b.DCHA);
      t.steer = -m.lx; t.gas = m.b.ZR ? 1 : 0; t.brake = m.b.ZL ? 1 : 0;
    }
    t.hb = m.b.B ? 1 : 0;        // freno de mano
    t.nitro = m.b.A ? 1 : 0;     // nitro
    M.ten('KeyG', m.b.R);        // torreta automática
    if (m.d.X) M.pulsa('KeyF');  // bajar / subir del coche (POLICE)
    if (m.d.L) M.pulsa('KeyE');  // coger arma a pie
    if (m.d.Y) M.pulsa('KeyR');  // volver a la pista (carrera)
    if (m.d.MAS) M.pulsa('Escape');
    if (m.d.A || m.d.Y){ const w = document.querySelector('.wreckBtn'); if (w && !w.hidden && w.getClientRects().length) w.click(); }
  },
};
