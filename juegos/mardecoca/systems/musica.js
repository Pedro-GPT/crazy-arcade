// Música de persecución, compuesta por capas que entran según las estrellas. Si no te ven, queda solo el pulso.
// Enganche: audio/indice.json → "musica_persecucion" usa ese archivo en bucle en lugar de las capas.
export const tempo = (n) => 92 + n * 9;
// Capas que suenan con cada nivel (0-5). Sin Web Audio, para poder probarlo
export function capas(nivel, visto) { return nivel <= 0 ? [] : !visto ? ['pulso', 'reloj'] : ['pulso', 'bajo', ...(nivel >= 2 ? ['reloj'] : []), ...(nivel >= 3 ? ['caja', 'cuerdas'] : []), ...(nivel >= 4 ? ['arpegio'] : [])]; }
const NOTA = (n) => 440 * 2 ** ((n - 69) / 12), BAJO = [38, 38, 41, 38, 36, 38, 43, 41], ARP = [62, 65, 69, 70, 69, 65, 63, 65], CUERDAS = [[50, 57, 62], [51, 58, 62], [48, 55, 63], [49, 57, 64]];
export class Musica {
  constructor(c, sal, ruido, archivos) { Object.assign(this, { c, ruido, archivos, n: 0, sig: 0, nivel: 0 }); const f = this.f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; this.g = c.createGain(); this.g.gain.value = 0; f.connect(this.g).connect(sal); }
  paso(e) {
    const c = this.c, t = c.currentTime; if (e.nivel !== this.nivel) this.nivel = e.nivel;
    this.g.gain.setTargetAtTime(e.nivel ? .5 : 0, t, e.nivel ? .3 : .9); this.f.frequency.setTargetAtTime(!e.visto ? 700 : 1400 + e.nivel * 900, t, .5);
    if (this.archivos.musica_persecucion) { if (!this.el) { this.el = new Audio(this.archivos.musica_persecucion); this.el.loop = true; c.createMediaElementSource(this.el).connect(this.g); } if (e.nivel && this.el.paused) this.el.play().catch(() => { }); else if (!e.nivel && !this.el.paused) this.el.pause(); return; }
    if (!e.nivel) { this.sig = 0; return; }
    if (this.sig < t) { this.sig = t + .05; this.n = 0; }
    while (this.sig < t + .2) { this._paso(this.sig, this.n++, capas(e.nivel, e.visto)); this.sig += 60 / tempo(e.nivel) / 4; }
  }
  _n(f, t, dur, g, tipo, f2) { const c = this.c, o = c.createOscillator(), v = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(v).connect(this.f); o.start(t); o.stop(t + dur); }
  _r(t, dur, f, g, tipo) { const c = this.c, s = c.createBufferSource(), q = c.createBiquadFilter(), v = c.createGain(); s.buffer = this.ruido; s.loop = true; q.type = tipo; q.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(.001, t + dur); s.connect(q).connect(v).connect(this.g); s.start(t, Math.random()); s.stop(t + dur); }
  _paso(t, n, C) { // una semicorchea
    const q = n % 16, comp = Math.floor(n / 16) % 4;
    if (C.includes('pulso') && (q === 0 || q === 3 || (C.includes('bajo') && q === 8))) this._n(110, t, .22, .9, 'sine', 42);
    if (C.includes('bajo') && q % 2 === 0) this._n(NOTA(BAJO[q / 2] + (comp === 3 ? 1 : 0)), t, .2, .34, 'sawtooth');
    if (C.includes('reloj') && (C.includes('bajo') ? q % 2 === 0 : q % 4 === 0)) this._r(t, .04, 7000, q % 4 ? .09 : .16, 'highpass');
    if (C.includes('caja') && (q === 4 || q === 12 || (comp === 3 && q === 15))) this._r(t, .16, 1800, .4, 'bandpass');
    if (C.includes('cuerdas') && q === 0) for (const k of CUERDAS[comp]) { this._n(NOTA(k), t, 1.9, .08, 'sawtooth'); this._n(NOTA(k) * 1.006, t, 1.9, .08, 'sawtooth'); }
    if (C.includes('arpegio')) this._n(NOTA(ARP[(n + comp) % 8] + 12), t, .12, .07, 'square');
  }
}
