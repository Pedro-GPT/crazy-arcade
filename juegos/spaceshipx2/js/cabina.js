// La cabina de tu caza vista desde dentro, con los guantes del primer SpaceshipX en los mandos.
(function () {
'use strict';
const G = window.Graficos, R = THREE, PI = Math.PI, { pon, caja, cil, lim } = G;

G.cabina = (dn, nombre) => {
  const manos = G.manos(), { esc, cam, der, izq } = manos, M = G.mat, luz = G.brillo(dn.laser, 1.3), rojo = G.brillo(0xff3a2a, 1.4), verde = G.brillo(0x5effa0, 1.2);
  const gris = new R.MeshPhongMaterial({ color: 0x353c44, specular: 0x55606a, shininess: 25 }), neg = new R.MeshPhongMaterial({ color: 0x14181c, specular: 0x3a444c, shininess: 30 }), c = new R.Group(); esc.add(c);
  const barra = (a, b, r, m) => { const p = new R.Vector3(...a), q = new R.Vector3(...b), t = pon(c, cil(r, r, p.distanceTo(q), 10), m); t.position.copy(p).add(q).multiplyScalar(.5); t.quaternion.setFromUnitVectors(new R.Vector3(0, 1, 0), q.sub(p).normalize()); return t; };
  // tablero, visera y consolas de los lados
  pon(c, caja(1.7, .3, .2), gris, 0, -.44, -.84, -.3); pon(c, caja(1.24, .022, .3), neg, 0, -.252, -.86, .06); pon(c, caja(1.2, .008, .008), luz, 0, -.252, -.708);
  [-1, 1].forEach(s => {
    pon(c, caja(.34, .2, 1), gris, s * .62, -.46, -.36); pon(c, caja(.02, .03, 1), luz, s * .445, -.362, -.36).scale.set(.4, .3, 1);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { pon(c, caja(.034, .014, .034), neg, s * (.52 + j * .07), -.355, -.72 + i * .07); pon(c, caja(.022, .006, .022), [verde, luz, rojo, luz, verde][(i + j * 2) % 5], s * (.52 + j * .07), -.346, -.72 + i * .07); }
    // el armazón del cristal
    barra([s * .72, -.3, -.86], [s * .5, .46, -.72], .017, gris); barra([s * .5, .46, -.72], [0, .54, -.7], .017, gris); barra([s * .72, -.3, -.86], [s * .86, -.3, .1], .022, gris); barra([s * .5, .46, -.72], [s * .56, .6, .1], .017, gris);
  });
  // pantallas
  const lz = document.createElement('canvas'); lz.width = 512; lz.height = 184; const q = lz.getContext('2d'), tex = new R.CanvasTexture(lz); tex.colorSpace = R.SRGBColorSpace;
  pon(c, caja(.415, .16, .02), neg, 0, -.35, -.735, -.3); pon(c, new R.PlaneGeometry(.39, .39 * 184 / 512), new R.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, -.347, -.7235, -.3);
  // mandos: van dentro del puño, así la mano nunca se suelta
  pon(der.puno, cil(.015, .017, .13, 12), neg, 0, 0, -.004); pon(der.puno, cil(.011, .014, .24, 10), gris, 0, -.18, -.004); pon(der.puno, cil(.011, .014, .022, 12), neg, 0, .074, -.004); pon(der.puno, cil(.007, .007, .008, 10), rojo, 0, .088, -.004);
  pon(izq.puno, cil(.016, .016, .12, 12), neg, 0, 0, -.004); pon(izq.puno, caja(.018, .22, .03), gris, 0, -.16, -.004); pon(izq.puno, cil(.013, .016, .02, 12), neg, 0, .072, -.004);
  const alarma = new R.PointLight(0xff2a1a, 0, 3); alarma.position.set(0, .1, -.5); esc.add(alarma); const sol = new R.DirectionalLight(0xffffff, 1.1); sol.position.set(-.5, 1, .3); esc.add(sol);
  let ult = '', gx = 0, gy = 0, gas = .7, tiro = 0;
  const pinta = d => { const k = [d.vel, d.misiles, d.obj && d.obj.n, d.dist, d.fijo, d.vida, d.escudo].join('|'); if (k === ult) return; ult = k; const col = '#' + new R.Color(dn.laser).getHexString();
    q.fillStyle = '#04101a'; q.fillRect(0, 0, 512, 184); q.textAlign = 'center'; q.fillStyle = col; let s = 58; do q.font = `italic 900 ${s--}px Arial`; while (q.measureText(nombre).width > 390); q.fillText(nombre, 256, 56);
    q.fillStyle = '#dff6ff'; q.font = 'bold 44px Arial'; q.fillText(d.vel, 90, 120); q.font = '22px Arial'; q.fillStyle = '#7fb8cc'; q.fillText('km/h', 90, 148); const w = Math.min(22, 130 / d.max); for (let i = 0; i < d.max; i++) { q.fillStyle = i < d.misiles ? '#ffb050' : '#24343e'; q.fillRect(236 - d.max * w / 2 + i * w + 2, 88, w - 4, 34); } q.fillStyle = '#7fb8cc'; q.fillText('misiles', 236, 148);
    if (d.obj) { q.fillStyle = d.fijo ? '#ff5a4a' : '#ffe04a'; q.font = 'bold 28px Arial'; q.fillText(d.obj.n, 408, 108); q.font = '24px Arial'; q.fillText(d.dist + ' m', 408, 138); } else { q.fillStyle = '#4c7484'; q.font = 'bold 24px Arial'; q.fillText('SIN BLANCO', 408, 122); } tex.needsUpdate = true; };
  // d: { giroX, giroY (de -1 a 1), gas, dispara, turbo, sacude, muerto, vida, escudo, vel, misiles, max, obj, dist, fijo, t }
  const paso = (d, dt) => {
    const k = Math.min(1, dt * 10); gx += (d.giroX - gx) * k; gy += (d.giroY - gy) * k; gas += (d.gas - gas) * Math.min(1, dt * 6); tiro = d.dispara ? 1 : Math.max(0, tiro - dt * 12);
    const te = d.sacude * .012 + (d.turbo ? .0022 : .0006), a = () => (Math.random() - .5) * te; c.position.set(a() - gy * .008, a() + gx * .006, a());
    // postura de reposo del primer juego: nudillos naranjas a la vista
    der.position.set(.165 - gy * .03 + a(), -.165 + a(), -.46 - gx * .025); der.rotation.set(.42 - gx * .16, .16, gy * .24); izq.position.set(-.175 + a(), -.17 + a(), -.46 - (gas - .7) * .07); izq.rotation.set(.42 - (gas - .7) * .25, -.16, 0);
    der.dedos[0].position.z = tiro * .006; manos.fogonazo.intensity = tiro * 2.5; const mal = d.muerto || d.vida < 30; alarma.intensity = mal ? 1.2 + Math.sin(d.t * 9) * 1.1 : 0; manos.pinta(Math.max(0, d.vida), d.escudo, d.t); pinta(d);
  };
  return { esc, cam, paso, izq };
};
})();
