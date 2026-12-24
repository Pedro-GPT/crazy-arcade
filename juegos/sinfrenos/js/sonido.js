// SONIDO: todo sintetizado, sin archivos.
(function (G) {
'use strict';
let ac, sal, salMotor, ruido, v = null, mudo = localStorage.getItem('sf_mudo') === '1', paso = 0, prox = 0;
const gan = (x, d) => { const g = ac.createGain(); g.gain.value = x; g.connect(d || sal); return g; };
const filt = (t, f, q, d) => { const b = ac.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; b.connect(d); return b; };
function arrancar() {
  if (ac) { ac.resume(); return; }
  const AC = G.AudioContext || G.webkitAudioContext; if (!AC) return;
  ac = new AC(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); sal = ac.createGain(); sal.gain.value = mudo ? 0 : .8; sal.connect(comp);
  // los motores van por su propio compresor, suave como el de la lista del chat: el fuerte de los efectos aplastaba el «brum»
  const cm = ac.createDynamicsCompressor(); cm.threshold.value = -10; cm.ratio.value = 6; cm.connect(ac.destination); salMotor = ac.createGain(); salMotor.gain.value = mudo ? 0 : .9; salMotor.connect(cm);
  ruido = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const bucle = dest => { const s = ac.createBufferSource(); s.buffer = ruido; s.loop = true; s.connect(dest); s.start(); };
  const capa = (tipo, f, q) => { const g = gan(0), b = filt(tipo, f, q, g); bucle(b); return { g, b }; };
  v = { viento: capa('bandpass', 500, .7), rodar: capa('lowpass', 160, .6), derrape: capa('bandpass', 1500, 9), roce: capa('bandpass', 2600, 2), fuego: capa('lowpass', 420, .4) };
  const gm = gan(0), fm = filt('lowpass', 320, 2, gm), o = ac.createOscillator(), o2 = ac.createOscillator(); o.type = 'sawtooth'; o2.type = 'square'; o.connect(fm); o2.connect(fm); o.start(); o2.start(); v.motor = { g: gm, o, o2 };
}
function golpe(tipo, f, q, vol, dur, f2) {
  if (!ac) return; const t = ac.currentTime, g = gan(0), b = filt(tipo, f, q, g), s = ac.createBufferSource(); s.buffer = ruido; s.connect(b);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur); s.start(t, Math.random()); s.stop(t + dur);
}
function tono(tipo, f, f2, vol, dur, ret = 0) {
  if (!ac) return; const t = ac.currentTime + ret, g = gan(0), o = ac.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); o.start(t); o.stop(t + dur + .02);
}
// BOCINA de coche viejo: dos trompetas eléctricas (grave y aguda) cuya membrana de metal golpea, más el eco de la calle
let claxon = null;
function montaBocina(c, destino) {
  const t = c.currentTime, nodo = (x, d) => { const g = c.createGain(); g.gain.value = x; g.connect(d); return g; };
  const filtro = (tipo, f, q, db, d) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.gain.value = db; b.connect(d); return b; };
  // salida directa + tres rebotes en las fachadas, cada vez más apagados
  const fuera = nodo(.42, destino), eco = filtro('lowpass', 1700, .5, 0, destino);
  const boca = filtro('highpass', 330, .7, 0, filtro('peaking', 1250, 1.6, 7, filtro('peaking', 2700, 2.2, 9, filtro('lowpass', 5200, .7, 0, fuera))));
  for (const [s, x] of [[.11, .2], [.19, .13], [.31, .08]]) { const d = c.createDelay(1); d.delayTime.value = s; fuera.connect(d); d.connect(nodo(x, eco)); }
  const aire = nodo(0, boca), n = 26, im = new Float32Array(n), re = new Float32Array(n);
  for (let k = 1; k < n; k++) { const x = (k % 2 ? 1 : .72) / Math.pow(k, .75); re[k] = x * Math.cos(k * k * .9); im[k] = x * Math.sin(k * k * .9); }
  const onda = c.createPeriodicWave(re, im), fuentes = [], notas = [];
  for (const [f, x] of [[392, .5], [494, .42], [394.6, .16]]) {      // la tercera, casi igual a la primera, da el temblor de chapa suelta
    const o = c.createOscillator(); o.setPeriodicWave(onda); o.connect(nodo(x, aire));
    o.frequency.setValueAtTime(f * .9, t); o.frequency.exponentialRampToValueAtTime(f * 1.006, t + .035); o.frequency.exponentialRampToValueAtTime(f, t + .13); o.start(t); fuentes.push(o); notas.push([o, f]);
  }
  // los contactos gastados: la fuerza y el tono bailan un poco, sin ritmo fijo
  const r = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = r.getChannelData(0); let y = 0; for (let i = 0; i < d.length; i++) { y += ((Math.random() * 2 - 1) - y) * .006; d[i] = y * 12; }
  const baile = c.createBufferSource(); baile.buffer = r; baile.loop = true; baile.connect(nodo(.1, aire.gain)); for (const [o] of notas) baile.connect(nodo(5, o.detune)); baile.start(t); fuentes.push(baile);
  aire.gain.setValueAtTime(0, t); aire.gain.linearRampToValueAtTime(1.12, t + .016); aire.gain.setTargetAtTime(.9, t + .03, .06);
  return { suelta(cuando = c.currentTime) {
    const u = Math.max(cuando, t + .2);                              // un toque corto suena a «pip», no a clic
    aire.gain.setTargetAtTime(0, u, .022); for (const [o, f] of notas) o.frequency.setTargetAtTime(f * .93, u, .05); for (const s of fuentes) s.stop(u + .25);
  } };
}
// motor del coche que se conduce: uno de los diez, o el de siempre si no hay ninguno puesto
let propio = null;
const S = {
  arrancar,
  montaMotor: id => ac ? G.Motores.monta(ac, salMotor, id) : null,
  ponMotor(id) { if (propio) propio.motor.para(); propio = null; if (ac && id) { const g = gan(0, salMotor); propio = { g, motor: G.Motores.monta(ac, g, id), pisa: true, va: new G.Motores.Vueltas(G.Motores.LISTA.find(x => x.id === id) || G.Motores.LISTA[0]), t: ac.currentTime }; } },
  mudo() { mudo = !mudo; localStorage.setItem('sf_mudo', mudo ? '1' : '0'); if (sal) { sal.gain.value = mudo ? 0 : .8; salMotor.gain.value = mudo ? 0 : .9; } return mudo; },
  esMudo: () => mudo,
  // capas continuas: dependen de lo que hace el coche de verdad
  vivo(vel, suelo, desliza, roce, fuego, activo, roto, alas) {
    if (!v) return; const t = ac.currentTime, a = activo ? 1 : 0, k = Math.min(1, vel / 40), p = (g, x) => g.gain.setTargetAtTime(x * a, t, .06);
    const fondo = propio ? .4 : 1;      // con motor propio, viento, ruedas y tambores se apartan para que se oiga
    p(v.viento.g, k * k * .5 * fondo); v.viento.b.frequency.setTargetAtTime(300 + 1100 * k, t, .1); p(v.rodar.g, suelo ? (.15 + k * .75) * fondo : 0); v.rodar.b.frequency.setTargetAtTime(90 + 260 * k, t, .1);
    p(v.derrape.g, desliza * .5); p(v.roce.g, roce * .35); p(v.fuego.g, fuego * .3);
    const f = 32 + vel * 1.5 + Math.sin(t * 23) * 2.5; v.motor.o.frequency.setTargetAtTime(f, t, .05); v.motor.o2.frequency.setTargetAtTime(f * .503, t, .05); p(v.motor.g, propio ? 0 : .13);
    if (propio) { const kmh = vel * 3.6; if (kmh < 20) propio.pisa = false; else if (kmh >= 60) propio.pisa = true;      /* por debajo de 20 suelta el pie y las vueltas caen; a 60 vuelve a pisar */
      const va = propio.va, gas = va.paso(Math.min(.1, t - propio.t), roto || alas || !propio.pisa ? 0 : 1);      /* con las alas abiertas, como si soltara el acelerador */
      propio.t = t; p(propio.g, 1); if (activo) propio.motor.regla(va.rpm, gas); /* siempre el acelerón a fondo, como en el panel */ }
    // latido de tambores que se acelera con la velocidad
    if (activo && t > prox) { const n = paso++ % 16; if (n % 4 === 0) tono('sine', 105, 38, .42 * fondo, .22); if (n % 8 === 4) golpe('bandpass', 1500, .8, .16 * fondo, .12); if (n % 2) golpe('highpass', 6500, .7, .045, .04); const b = [41, 41, 49, 41, 55, 41, 49, 36][(paso >> 2) % 8]; if (n % 2 === 0) tono('sawtooth', b, b * .98, .085 * fondo, .13); prox = t + 60 / (118 + k * 46) / 4; }
  },
  choque(dv) { const k = Math.min(1, dv / 11); golpe('lowpass', 900 + 1500 * k, .8, .35 + k * .65, .25 + k * .4, 120); tono('triangle', 170, 45, .4 * k + .1, .3); golpe('bandpass', 3300, 5, .25 * k, .4); },
  chapa() { golpe('bandpass', 2300, 8, .5, .18); tono('square', 620, 310, .05, .15); },
  zombi() { golpe('lowpass', 700, 1, .55, .16, 160); tono('sawtooth', 120 + Math.random() * 60, 55, .16, .35); },
  gemido(cerca) { const f = 80 + Math.random() * 50; tono('sawtooth', f, f * .65, .05 * cerca, .9); },
  salto() { golpe('bandpass', 420, 2, .35, .22, 1300); tono('square', 130, 330, .06, .16); },
  aterriza(f) { golpe('lowpass', 260, 1, Math.min(.9, .3 + f * .07), .28, 70); golpe('bandpass', 1900, 6, .14, .25); },
  explota() { golpe('lowpass', 1500, .5, 1, 1.3, 50); tono('sine', 95, 24, .8, .9); },
  tornillo() { tono('triangle', 1250, 1250, .13, .09); tono('triangle', 1870, 1870, .13, .16, .06); },
  llave() { [520, 660, 780, 1040].forEach((f, i) => tono('triangle', f, f, .15, .16, i * .07)); },
  bonus() { tono('square', 440, 880, .05, .16); },
  bocina() { if (ac && !claxon) claxon = montaBocina(ac, sal); },          // suena mientras se mantiene pulsada
  bocinaFin() { if (claxon) { claxon.suelta(); claxon = null; } },
  montaBocina,
  disparo() { golpe('bandpass', 1400, .7, .5, .11, 380); golpe('highpass', 3800, .8, .16, .05); tono('triangle', 190, 60, .22, .08); },
  alas() { golpe('bandpass', 500, 1.2, .5, .38, 1500); golpe('bandpass', 2600, 7, .22, .2); },
  pedal() { tono('square', 190, 80, .09, .12); golpe('highpass', 3000, 2, .12, .08); },
  fin() { tono('sawtooth', 220, 55, .2, 1.3); tono('sawtooth', 165, 41, .2, 1.6, .15); },
};
G.Sonido = S;
})(window);
