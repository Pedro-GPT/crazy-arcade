// MOTORES: diez motores sintetizados explosión a explosión, sin archivos de audio.
// Lo que distingue a un V8 de un V12 es CUÁNDO explota cada cilindro y por qué lado escapa: eso es lo que se dibuja aquí.
(function (G) {
'use strict';
// orden: por qué banco (0 izquierdo, 1 derecho) sale cada explosión, en orden de encendido · huecos: grados entre explosiones (si no son iguales)
// min/max: revoluciones · ancho: grados que dura el golpe · desigual: diferencia entre bancos · tubo: largo de los escapes (ms)
// cuerpo/voz/filo: resonancias fijas [Hz, dB] · brillo: hasta dónde llegan los agudos · sucio: saturación · aire: soplido · vol: igualado midiendo
const LISTA = [
  { id: 'v6', nombre: 'V6', nota: 'Deportivo de calle. Redondo y con algo de rugido.', orden: [0, 1, 0, 1, 0, 1], min: 800, max: 6800, ancho: 26, desigual: .22, tubo: [5.2, 6.1], cuerpo: [170, 6], voz: [520, 4], filo: [1900, 2], brillo: 3600, sucio: 1.6, aire: .16, vol: 1.15 },
  { id: 'v6turbo', nombre: 'V6 biturbo', nota: 'Bronco y a golpes desiguales. Los turbos silban y soplan al soltar.', orden: [0, 1, 0, 1, 0, 1], huecos: [90, 150], min: 850, max: 7200, ancho: 30, desigual: .3, tubo: [4.1, 4.9], cuerpo: [140, 7], voz: [430, 5], filo: [1500, 1], brillo: 2700, sucio: 2.1, aire: .24, turbo: 1, vol: 0.9 },
  { id: 'l6', nombre: '6 en línea', nota: 'Muy liso. Aúlla limpio cuando sube.', orden: [0, 0, 0, 0, 0, 0], min: 800, max: 7800, ancho: 20, desigual: 0, tubo: [6.8, 6.8], cuerpo: [210, 4], voz: [760, 7], filo: [2300, 4], brillo: 4300, sucio: 1.3, aire: .1, vol: 0.92 },
  { id: 'boxer6', nombre: 'Bóxer 6', nota: 'Rasposo y metálico. Grita arriba del todo.', orden: [0, 1, 0, 1, 0, 1], min: 900, max: 9000, ancho: 15, desigual: .42, tubo: [3.4, 4.6], cuerpo: [230, 4], voz: [980, 7], filo: [2900, 7], brillo: 6200, sucio: 2.2, aire: .3, vol: 0.97 },
  { id: 'v8', nombre: 'V8 americano', nota: 'Grave, a borbotones. El de los coches musculosos.', orden: [0, 1, 1, 0, 1, 0, 0, 1], min: 620, max: 6000, ancho: 36, desigual: .55, tubo: [7.4, 9.3], cuerpo: [95, 9], voz: [290, 5], filo: [1300, 1], brillo: 2500, sucio: 2.2, aire: .14, petardea: .5, vol: 0.8 },
  { id: 'v8plano', nombre: 'V8 de carreras', nota: 'Cigüeñal plano: agudo, rabioso y petardea al soltar.', orden: [0, 1, 0, 1, 0, 1, 0, 1], min: 1000, max: 9000, ancho: 16, desigual: .3, tubo: [3.1, 3.8], cuerpo: [240, 3], voz: [880, 8], filo: [2600, 6], brillo: 6400, sucio: 2.6, aire: .2, petardea: 1, vol: 0.83 },
  { id: 'v8comp', nombre: 'V8 con compresor', nota: 'El V8 gordo con un compresor encima que chilla. Muy Mad Max.', orden: [0, 1, 1, 0, 1, 0, 0, 1], min: 700, max: 6400, ancho: 34, desigual: .5, tubo: [6.2, 8.1], cuerpo: [110, 9], voz: [340, 6], filo: [1700, 3], brillo: 3200, sucio: 3, aire: .2, compresor: 1, petardea: .6, vol: 0.67 },
  { id: 'v10', nombre: 'V10', nota: 'Ronco abajo y chillón arriba. Superdeportivo.', orden: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1], min: 950, max: 8700, ancho: 17, desigual: .36, tubo: [3.7, 4.4], cuerpo: [190, 5], voz: [690, 7], filo: [2200, 6], brillo: 6000, sucio: 2.4, aire: .2, petardea: .7, vol: 0.68 },
  { id: 'v12', nombre: 'V12', nota: 'Seda que acaba en alarido. El más fino de todos.', orden: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], min: 900, max: 9000, ancho: 13, desigual: .16, tubo: [2.8, 3.2], cuerpo: [260, 3], voz: [1100, 8], filo: [3100, 6], brillo: 7200, sucio: 1.5, aire: .12, vol: 0.86 },
  { id: 'w16', nombre: 'W16', nota: 'Dieciséis cilindros y cuatro turbos. Un trueno espeso con soplido.', orden: [0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0], min: 700, max: 6800, ancho: 24, desigual: .34, tubo: [5.6, 7.9], cuerpo: [120, 8], voz: [380, 5], filo: [1600, 2], brillo: 3000, sucio: 2.4, aire: .34, turbo: 1.4, vol: 1 },
];
// true: se puede poner cualquier motor sin haberlo ganado (temporal, lo pidió Pedro). false: hay que ganarlos matando zombis
const LIBRES = false;
// zombis que hay que matar en UNA partida para ganar cada motor; se ganan en orden y como mucho uno por partida
[100, 100, 100, 100, 100, 150, 150, 150, 150, 200].forEach((z, i) => { LISTA[i].zombis = z; });
// un trozo de motor en marcha a revoluciones de referencia: cada canal es un banco de cilindros
function explosiones(c, m) {
  let sem = 7; const azar = () => (sem = sem * 16807 % 2147483647) / 2147483647;     // siempre igual: el motor 5 suena hoy como ayer
  const ref = m.max / 2, vueltas = 24, n = Math.round(vueltas * 120 / ref * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate), can = [b.getChannelData(0), b.getChannelData(1)], porGrado = n / (vueltas * 720), N = m.orden.length;
  const angulos = []; let g = 0; for (let i = 0; i < N; i++) { angulos.push(g); g += m.huecos ? m.huecos[i % m.huecos.length] : 720 / N; }
  const fijo = m.orden.map(k => ({ x: 1 + (azar() - .5) * .16 - (k ? m.desigual * .5 : 0), d: (azar() - .5) * 5 + (k ? m.desigual * 9 : 0) }));   // cada cilindro tiene su manía, y la repite
  for (let v = 0; v < vueltas; v++) for (let i = 0; i < N; i++) {
    const f = fijo[i], x = f.x * (1 + (azar() - .5) * .14), ini = (v * 720 + angulos[i] + f.d + (azar() - .5) * 1.6) * porGrado, d = can[m.orden[i]], a = m.ancho * .28 * porGrado, largo = Math.ceil(a * 12); let y = 0;
    for (let k = 0; k < largo; k++) { const q = k / a, golpe = q * Math.exp(1 - q), vuelta = q > 3 ? (q - 3) * .5 * Math.exp(1 - (q - 3) * .5) : 0; y += ((azar() * 2 - 1) - y) * .5; d[((Math.floor(ini) + k) % n + n) % n] += x * (golpe - vuelta * .55 + y * golpe * m.aire * 1.6); }
  }
  for (const d of can) { let s = 0, e = 0; for (const x of d) s += x; s /= n; for (let i = 0; i < n; i++) { d[i] -= s; e += d[i] * d[i]; } e = Math.sqrt(e / n) || 1; if (e > 1e-6) for (let i = 0; i < n; i++) d[i] *= .3 / e; }
  if (!m.orden.includes(1)) can[1].set(can[0]);
  return { b, ref };
}
function monta(c, destino, id) {
  const m = LISTA.find(x => x.id === id) || LISTA[0], t0 = c.currentTime, fuentes = [];
  const nodo = (x, d) => { const g = c.createGain(); g.gain.value = x; if (d) g.connect(d); return g; };
  const filtro = (tipo, f, q, db, d) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.gain.value = db; b.connect(d); return b; };
  const suena = s => { s.start(t0); fuentes.push(s); return s; };
  const fuera = nodo(0, destino); fuera.gain.setTargetAtTime(1, t0, .05);
  const agudos = filtro('lowpass', 900, .6, 0, fuera), escape = filtro('peaking', m.cuerpo[0], 1.1, m.cuerpo[1], filtro('peaking', m.voz[0], 1.3, m.voz[1], filtro('peaking', m.filo[0], 1.4, m.filo[1], agudos)));
  const fin = nodo(.3 * m.vol, filtro('highpass', 34, .7, 0, escape)), sat = c.createWaveShaper(), cur = new Float32Array(1025);
  for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cur[i] = Math.tanh(x * m.sucio * 1.7 + .18) - Math.tanh(.18); } sat.curve = cur; sat.oversample = '2x'; sat.connect(fin);
  const fuerza = nodo(.4, sat), { b, ref } = explosiones(c, m), motor = c.createBufferSource(), sep = c.createChannelSplitter(2); motor.buffer = b; motor.loop = true; motor.connect(sep);
  for (const k of [0, 1]) { const e = nodo(1, fuerza), d = c.createDelay(.05), r = nodo(-.42, null); d.delayTime.value = m.tubo[k] / 1000; sep.connect(e, k); sep.connect(d, k); d.connect(filtro('lowpass', 2600, .4, 0, r)); r.connect(d); r.connect(e); }   // cada banco resuena en su tubo
  suena(motor);
  const ru = c.createBuffer(1, c.sampleRate, c.sampleRate), rd = ru.getChannelData(0); for (let i = 0; i < rd.length; i++) rd[i] = Math.random() * 2 - 1;
  const soplo = c.createBufferSource(); soplo.buffer = ru; soplo.loop = true; const admision = nodo(0, fuera), paso = filtro('bandpass', 700, .8, 0, admision); soplo.connect(paso); suena(soplo);
  let silbido = null, chillido = null, carga = 0, ult = 0;
  if (m.turbo) { const g = nodo(0, fuera), o = c.createOscillator(); o.type = 'sine'; o.frequency.value = 2000; o.connect(g); suena(o); silbido = { g, o }; }
  if (m.compresor) { const g = nodo(0, fuera), f = filtro('bandpass', 1500, .9, 0, g), o = c.createOscillator(), o2 = c.createOscillator(); o.type = 'sawtooth'; o2.type = 'triangle'; o.connect(f); o2.connect(f); suena(o); suena(o2); chillido = { g, o, o2 }; }
  const rafaga = (t, f, q, x, dur) => { const s = c.createBufferSource(), g = nodo(0, fuera), l = filtro('bandpass', f, q, 0, g); s.buffer = ru; s.connect(l); g.gain.setValueAtTime(x, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); s.start(t, Math.random() * .8); s.stop(t + dur); };
  return {
    datos: m,
    // rpm del motor y gas de 0 a 1; llamar muchas veces por segundo
    regla(rpm, gas, t = c.currentTime) {
      const k = Math.min(1, Math.max(0, (rpm - m.min) / (m.max - m.min))), dt = Math.min(.1, Math.max(0, t - ult)); ult = t; const p = (x, y, s = .03) => x.setTargetAtTime(y, t, s);
      p(motor.playbackRate, rpm / ref, .015); p(fuerza.gain, .3 + gas * .5 + k * .2); p(agudos.frequency, 650 + m.brillo * (.12 + .4 * k + .48 * gas * (.4 + .6 * k)));
      const nivel = .55 + .3 * gas + .15 * k; p(fin.gain, .3 * m.vol * nivel); p(paso.frequency, 450 + 1300 * k); p(admision.gain, m.aire * gas * (.03 + .1 * k));
      if (silbido) { const antes = carga; carga += (gas * (.25 + .75 * k) - carga) * Math.min(1, dt * (gas > carga ? 2.2 : 5)); p(silbido.o.frequency, 2200 + carga * 5200, .05); p(silbido.g.gain, .02 * m.turbo * carga); if (gas < .1 && antes > .45 && !this.soplo) { this.soplo = true; rafaga(t, 2600, .7, .2 * m.turbo, .42); } if (gas > .5) this.soplo = false; }
      if (chillido) { const f = rpm / 60 * 2.1 * 5; p(chillido.o.frequency, f); p(chillido.o2.frequency, f * 2.01); p(chillido.g.gain, .05 + .2 * (.35 * k + .65 * k * gas)); }
      if (m.petardea && gas < .1 && k > .3 && Math.random() < dt * 13 * m.petardea * k) rafaga(t, 260 + Math.random() * 500, .8, .25 + Math.random() * .4, .05 + Math.random() * .06);
    },
    para() { const t = c.currentTime; fuera.gain.cancelScheduledValues(t); fuera.gain.setTargetAtTime(0, t, .06); for (const s of fuentes) s.stop(t + .5); setTimeout(() => fuera.disconnect(), 700); },
  };
}
// cuentavueltas con marchas: sube con el gas, cambia arriba y retiene al soltar
class Vueltas {
  constructor(m) { this.m = m; this.rpm = m.min; this.marcha = 1; this.corte = 0; }
  paso(dt, gas) {
    const m = this.m, r = m.max - m.min; this.corte = Math.max(0, this.corte - dt); const g = this.corte ? 0 : gas;
    if (g > .05) { this.rpm += r * dt * g * 1.05 / (1 + (this.marcha - 1) * .55); /* cada marcha más larga que la anterior: cuanto más rato acelerando, más tarda en cambiar */ if (this.rpm > m.max * .985) { this.marcha++; this.corte = .13; this.baja = m.min + r * .62; } } /* marchas infinitas: nunca se queda clavado en el corte */
    else if (this.corte) this.rpm += (this.baja - this.rpm) * Math.min(1, dt * 18);
    else { this.rpm += (m.min - this.rpm) * Math.min(1, dt * 1.5); if (this.rpm < m.min + r * .3) this.marcha = 1; }
    return g;
  }
}
// el motor dentro del juego: las revoluciones salen de la velocidad del coche y de la marcha; en el aire se embala porque las ruedas no agarran
class Conduce {
  constructor(id) { this.m = LISTA.find(x => x.id === id) || LISTA[0]; this.rpm = this.m.min; this.marcha = 0; this.corte = 0; this.v = 0; this.gas = 0; }
  paso(dt, v, suelo, roto) {
    const m = this.m, T = Conduce.TOPES, acel = dt > 0 ? (v - this.v) / dt : 0; this.v = v; this.corte = Math.max(0, this.corte - dt);
    if (suelo && !roto && !this.corte) { if (this.marcha < T.length - 1 && v > T[this.marcha] * .96) { this.marcha++; this.corte = .14; } else if (this.marcha > 0 && v < T[this.marcha - 1] * .92) { this.marcha--; this.corte = .1; } }
    // vueltas proporcionales a la velocidad dentro de cada marcha; la última es larga: a 60 km/h va bajo de vueltas y retumba
    const meta = roto ? m.min : !suelo ? m.max * .8 : Math.max(m.min, m.max * .97 * Math.min(1, v / T[this.marcha])); this.rpm += (meta - this.rpm) * Math.min(1, dt * (roto ? 2 : suelo ? 14 : 5));
    // sin frenos y cuesta abajo: el pie siempre a fondo, como cuando se acelera en el panel
    const quiere = roto || this.corte ? 0 : 1; this.gas += (quiere - this.gas) * Math.min(1, dt * (this.corte ? 40 : 10)); return this;
  }
}
Conduce.TOPES = [24, 34, 46, 59, 200].map(k => k / 3.6);      // km/h a los que se acaba cada marcha: a 60 ya va en quinta (la quinta no se acaba)
const M = { LISTA, LIBRES, monta, Vueltas, Conduce }; if (typeof module !== 'undefined') module.exports = M; else G.Motores = M;
})(typeof window !== 'undefined' ? window : globalThis);
