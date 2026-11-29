// Todo el sonido, sintetizado. Puntos de enganche: si un id está en audio/indice.json se usa ese archivo.
import { Musica } from './musica.js';
// Cuánto se oye algo a d metros (0..1) y por qué lado (-1 izq .. 1 dcha). Sin Web Audio, para poder probarlo
export const volumenA = (d, cerca = 12) => 1 / (1 + (d / cerca) ** 2);
export function lado(o, p) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); return d < .5 ? 0 : Math.max(-1, Math.min(1, (-dx * Math.cos(o.yaw) + dz * Math.sin(o.yaw)) / d)) * Math.min(1, d / 8); }
// Desplazamiento Doppler: vr = velocidad a la que se acerca (m/s)
export const doppler = (vr) => 340 / (340 - Math.max(-60, Math.min(60, vr)));
export class Sonido {
  constructor() { this.vivos = []; this.archivos = {}; this.vol = .7; this.volMus = .6; this.oyente = { x: 0, z: 0, yaw: 0 }; fetch('audio/indice.json').then(r => r.json()).then(i => { for (const k in i) this.archivos[k] = 'audio/' + i[k]; }).catch(() => { }); }
  arranca() {
    if (!this.c) try {
      const c = this.c = new AudioContext(), g = (v, a) => { const q = c.createGain(); q.gain.value = v; q.connect(a); return q; };
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; lim.connect(c.destination);
      this.todo = g(this.vol, lim); this.m = g(.6, this.todo); this.bus = g(0, this.todo); this.mus = g(this.volMus, this.todo);
      const n = c.sampleRate * 2, b = this.blanco = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this._bucles(); this.musica = new Musica(c, this.mus, this.blanco, this.archivos);
    } catch (e) { console.warn('Sin sonido', e); }
    this.c?.resume?.();
  }
  ajusta(vol, mus) { this.vol = vol; this.volMus = mus; if (this.c) { this.todo.gain.setTargetAtTime(vol, this.c.currentTime, .05); this.mus.gain.setTargetAtTime(mus, this.c.currentTime, .05); } }
  // ---- Bucles ----
  _bucles() {
    const c = this.c, gan = (a = this.bus) => { const p = c.createStereoPanner(), g = c.createGain(); g.gain.value = 0; g.connect(p).connect(a); g.lado = p; return g; };
    const osc = (tipo, f, a) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(a); o.start(); return o; };
    const filtro = (tipo, f, q, a) => { const k = c.createBiquadFilter(); k.type = tipo; k.frequency.value = f; k.Q.value = q; k.connect(a); return k; };
    const ruido = (a) => { const s = c.createBufferSource(); s.buffer = this.blanco; s.loop = true; s.connect(a); s.start(0, Math.random()); return s; };
    const vol = (v, a) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; };
    const archivo = (id, g) => { if (!this.archivos[id]) return false; const a = new Audio(this.archivos[id]); a.loop = true; c.createMediaElementSource(a).connect(g); a.play().catch(() => { }); return true; };
    const motor = (id) => { const g = gan(), m = { g }; if (!archivo(id, g)) { const f = m.f = filtro('lowpass', 500, 1, g); m.a = osc('sawtooth', 40, vol(.5, f)); m.b = osc('square', 20, vol(.3, f)); ruido(filtro('bandpass', 220, .7, vol(.35, f))); } return m; };
    this.motor = motor('motor'); this.otro = motor('trafico');
    this.sirenas = [0, 1, 2].map(() => { const g = gan(); if (archivo('sirena_bucle', g)) return { g }; const f = filtro('lowpass', 1800, .5, g); return { g, o: osc('triangle', 700, f), o2: osc('sawtooth', 700, vol(.18, f)), fase: Math.random() * 3 }; });
    this.heli = gan(); if (!archivo('helicoptero', this.heli)) { const v = vol(.5, this.heli); osc('square', 11, vol(.5, v.gain)); ruido(filtro('lowpass', 420, 1, v)); }
    this.mar = gan(); if (!archivo('mar', this.mar)) { const v = vol(.6, this.mar); osc('sine', .13, vol(.35, v.gain)); ruido(filtro('lowpass', 700, .3, v)); }
    this.calle = gan(); if (!archivo('calle', this.calle)) ruido(filtro('lowpass', 160, .4, this.calle));
    this.gente = gan(); if (!archivo('gente', this.gente)) for (const [f, w] of [[420, 2.3], [620, 3.1], [900, 4.3]]) { const v = vol(.35, this.gente); osc('sine', w, vol(.35, v.gain)); ruido(filtro('bandpass', f, 6, v)); }
    this.rueda = gan(); if (!archivo('derrape', this.rueda)) ruido(filtro('bandpass', 1150, 5, this.rueda));
  }
  // e: null (menú, escena o pausa) o {jug, yaw, patrullas, trafico, heli, peatones, estrellas, visto, combate, dentro}
  paso(dt, e) {
    const c = this.c; if (!c) return; const t = c.currentTime, pon = (g, v, l) => { g.gain.setTargetAtTime(v, t, .08); if (l != null) g.lado.pan.setTargetAtTime(l, t, .06); };
    this.bus.gain.setTargetAtTime(e ? .6 : 0, t, .12);
    this.musica.paso(e ? { nivel: Math.max(e.estrellas, e.combate ? 3 : 0), visto: e.visto || e.combate } : { nivel: 0 });
    if (!e) return;
    const j = e.jug, o = this.oyente = { x: j.x, z: j.z, yaw: e.yaw }, dist = (p) => Math.hypot(p.x - j.x, p.z - j.z), jc = j.modo === 'coche' ? j.coche : null, fuera = e.dentro ? .15 : 1;
    const rev = (m, v, g, l) => { pon(m.g, g, l); if (!m.a) return; const marcha = Math.abs(v) % 11 / 11, f = 34 + marcha * 46 + Math.min(40, Math.abs(v)) * .9; m.a.frequency.setTargetAtTime(f, t, .06); m.b.frequency.setTargetAtTime(f / 2, t, .06); m.f.frequency.setTargetAtTime(300 + Math.abs(v) * 28, t, .1); };
    rev(this.motor, jc ? jc.v : 0, jc ? .28 : 0, 0);
    pon(this.rueda, jc ? Math.max(0, Math.min(.3, (Math.abs(jc.desliz) - 2.5) * .06)) : 0, 0);
    const tr = e.trafico.reduce((a, q) => !a || dist(q) < dist(a) ? q : a, null); rev(this.otro, tr ? tr.v : 0, tr ? .22 * volumenA(dist(tr)) * fuera : 0, tr ? lado(o, tr) : 0);
    // Sirenas: las tres patrullas más cercanas; suben al acercarse y bajan al alejarse
    const pa = e.estrellas ? e.patrullas.slice().sort((a, b) => dist(a) - dist(b)) : [], vj = jc || { vx: 0, vz: 0 };
    this.sirenas.forEach((s, k) => {
      const p = pa[k]; if (!p) return pon(s.g, 0); const d = dist(p) || 1, vr = ((p.vx - vj.vx) * (j.x - p.x) + (p.vz - vj.vz) * (j.z - p.z)) / d;
      pon(s.g, .34 * volumenA(d, 38) * fuera, lado(o, p)); if (!s.o) return;
      const u = (t * (d < 25 ? 1.1 : .38) + s.fase) % 1, f = (560 + 520 * (u < .5 ? u * 2 : 2 - u * 2)) * doppler(vr); s.o.frequency.setTargetAtTime(f, t, .02); s.o2.frequency.setTargetAtTime(f, t, .02);
    });
    const h = e.heli; pon(this.heli, h ? .9 * volumenA(Math.hypot(dist(h), h.y), 55) * fuera : 0, h ? lado(o, h) : 0);
    pon(this.mar, .3 * Math.max(0, Math.min(1, (j.z - 90) / 190)) * fuera, 0); pon(this.calle, j.z > -290 ? .5 * fuera : .12, 0);
    const cerca = e.peatones.filter(p => p.viva && dist(p) < 18); pon(this.gente, Math.min(.3, cerca.reduce((s, p) => s + volumenA(dist(p), 7), 0) * .14), cerca[0] ? lado(o, cerca[0]) * .5 : 0);
    // Pasos
    if (j.modo === 'pie' && j.vel > .5) { this.pisa = (this.pisa || 0) + j.vel * dt; if (this.pisa > (j.vel > 3 ? 1.15 : .8)) { this.pisa = 0; this.pon(j.agachado ? 'paso_suave' : 'paso'); } }
  }
  // ---- Sonidos sueltos. pos: {x,z} si viene de un sitio ----
  _sal(pos) { if (!pos) return this.m; const c = this.c, d = Math.hypot(pos.x - this.oyente.x, pos.z - this.oyente.z), g = c.createGain(), p = c.createStereoPanner(); g.gain.value = volumenA(d, 30); p.pan.value = lado(this.oyente, pos); g.connect(p).connect(this.m); return g; }
  _vivo(s) { this.vivos.push(s); s.onended = () => { const i = this.vivos.indexOf(s); if (i >= 0) this.vivos.splice(i, 1); }; }
  _ruido(dur, f, g, tipo = 'lowpass', ret = 0) { const c = this.c, t = c.currentTime + ret, s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.blanco; s.loop = true; q.type = tipo; q.frequency.setValueAtTime(f, t); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(q).connect(v).connect(this.s); s.start(t, Math.random()); s.stop(t + dur); this._vivo(s); }
  _tono(f, dur, g, tipo = 'sine', ret = 0, f2) { const c = this.c, t = c.currentTime + ret, o = c.createOscillator(), v = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(this.s); o.start(t); o.stop(t + dur); this._vivo(o); }
  pon(id, pos) {
    if (!this.c) return;
    if (this.archivos[id]) { const a = new Audio(this.archivos[id]); a.volume = Math.min(1, this.vol * (pos ? volumenA(Math.hypot(pos.x - this.oyente.x, pos.z - this.oyente.z), 30) : 1)); a.play().catch(() => { }); const s = { stop: () => a.pause() }; this.vivos.push(s); a.onended = () => { const i = this.vivos.indexOf(s); if (i >= 0) this.vivos.splice(i, 1); }; return; }
    this.s = this._sal(pos); const R = (...a) => this._ruido(...a), T = (...a) => this._tono(...a);
    if (id === 'disparo') { R(.5, 2600, 1); R(1.6, 500, .5); T(120, .25, .8, 'sine', 0, 40); }
    else if (id === 'disparo_pesada') { R(.6, 1900, 1.1); R(2, 380, .7); T(95, .35, 1, 'sine', 0, 30); }
    else if (id === 'disparo_subfusil') { R(.16, 3200, .7); R(.4, 700, .25); T(150, .1, .5, 'sine', 0, 60); }
    else if (id === 'disparo_escopeta') { R(.7, 1500, 1.3); R(2.4, 300, .9); T(70, .4, 1.1, 'sine', 0, 28); }
    else if (id === 'disparo_fusil') { R(.25, 2800, .9); R(.7, 600, .4); T(130, .16, .7, 'sine', 0, 45); }
    else if (id === 'disparo_rifle') { R(.9, 2200, 1.3); R(3, 260, .8); T(85, .5, 1.1, 'sine', 0, 25); R(1.2, 900, .25, 'lowpass', .35); }
    else if (id === 'alarma') { for (let k = 0; k < 6; k++) T(k % 2 ? 1400 : 1900, .22, .28, 'square', k * .25); }
    else if (id === 'mechero') { R(.04, 5000, .25, 'highpass'); R(.05, 4200, .2, 'highpass', .12); R(.5, 900, .06, 'bandpass', .15); }
    else if (id === 'calada') R(1.1, 1300, .05, 'bandpass');
    else if (id === 'disparo_silenciado') { R(.12, 1500, .3, 'bandpass'); T(180, .06, .15, 'sine', 0, 80); }
    else if (id === 'recarga') { R(.05, 3000, .35, 'bandpass'); R(.06, 1800, .4, 'bandpass', .5); R(.05, 4200, .4, 'bandpass', .95); }
    else if (id === 'vacio') R(.03, 4500, .3, 'highpass');
    else if (id === 'paso') R(.07, 380, .16); else if (id === 'paso_suave') R(.06, 260, .06);
    else if (id === 'choque') { R(.35, 900, .9); R(.6, 3500, .25, 'bandpass'); T(70, .25, .8, 'sine', 0, 35); }
    else if (id === 'grito') { const f = 380 + Math.random() * 260; T(f, .4, .16, 'sawtooth', 0, f * 1.5); T(f * 2, .4, .06, 'triangle', 0, f * 2.8); }
    else if (id === 'radio') { // chasquido, estática y una voz que no se entiende
      R(.05, 3000, .25, 'bandpass'); R(1.5, 2400, .07, 'bandpass', .05); for (let k = 0; k < 9; k++) T(130 + Math.random() * 90, .13, .07, 'sawtooth', .1 + k * .145, 110 + Math.random() * 80); T(1250, .07, .08, 'square', 1.5);
    } else if (id === 'compra') { T(1200, .08, .15); T(1600, .2, .15, 'sine', .09); }
    else if (id === 'logro') [392, 523, 659, 784].forEach((f, k) => T(f, .9, .16, 'triangle', k * .13));
    else if (id === 'esposas') for (const r of [0, .12, .4, .52]) { T(2300, .06, .25, 'square', r); R(.05, 5000, .3, 'highpass', r); }
    else if (id === 'puerta') { R(1, 900, .25); T(95, 1.4, .8, 'triangle', 1); R(.5, 1600, .9, 'lowpass', 1); }
    else if (id === 'coche') { T(70, 3.5, .3, 'sawtooth', 0, 95); R(3.5, 300, .25); }
    else if (id === 'sirena') for (let k = 0; k < 5; k++) { T(620, .5, .12, 'triangle', k, 900); T(900, .5, .12, 'triangle', k + .5, 620); }
    else if (id === 'latido') for (let k = 0; k < 5; k++) { T(60, .18, .9, 'sine', k * .9); T(50, .2, .7, 'sine', k * .9 + .22); }
    else if (id === 'telefono') for (const r of [0, .2, .8, 1]) T(880, .16, .2, 'square', r);
    else if (id === 'mensaje') { T(990, .1, .25); T(1320, .16, .25, 'sine', .1); }
    else if (id === 'golpe') { R(.2, 400, .8); T(80, .2, .6); }
  }
  calla() { for (const s of [...this.vivos]) try { s.stop(); } catch { } this.vivos = []; }
}
