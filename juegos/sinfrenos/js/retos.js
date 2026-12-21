// RETOS: qué hay que conseguir en UNA partida y cuántos tornillos da. Comprobar con «node tests/retos.js» que se pueden hacer.
(function (G) {
'use strict';
// Lleva la cuenta de una partida. El juego (y la prueba) le van contando lo que pasa.
class Cuenta {
  constructor() { this.s = 0; this.t = 0; this.z = []; this.racha = 0; this.aire = 0; this.salto = 0; this.tornillos = 0; this.limpio = 0; this.desdeGolpe = 0; this.paz = 0; this.desdeZombi = 0; this.brasa = 0; this.caza = 0; this.tAterriza = -9; }
  paso(s, dt, vida) { const ds = Math.max(0, s - this.s); this.s = Math.max(s, this.s); this.t += dt; this.limpio = Math.max(this.limpio, this.s - this.desdeGolpe); this.paz = Math.max(this.paz, this.s - this.desdeZombi); if (vida <= 25 && vida > 0) this.brasa += ds; }
  zombi() { this.z.push([this.s, this.t]); this.desdeZombi = this.s; this.racha = Math.max(this.racha, this.z.filter(q => q[1] > this.t - 3).length); if (this.t - this.tAterriza < 1) { this.caza++; this.tAterriza = -9; } }
  golpe() { this.desdeGolpe = this.s; }
  aterriza(seg) { this.aire += seg; this.salto = Math.max(this.salto, seg); if (seg > .8) this.tAterriza = this.t; }
  // más zombis matados en un trozo cualquiera de tantos metros
  en(metros) { let m = 0, a = 0; for (let b = 0; b < this.z.length; b++) { while (this.z[b][0] - this.z[a][0] > metros) a++; m = Math.max(m, b - a + 1); } return m; }
}
const RETOS = [
  { id: 'z25', txt: 'Mata 25 zombis en una bajada', da: 20, meta: 25, va: c => c.z.length },
  { id: 'z100', txt: 'Mata 100 zombis en una bajada', da: 120, meta: 100, va: c => c.z.length },
  { id: 'z50en3', txt: 'Mata 50 zombis en 3 kilómetros', da: 150, meta: 50, va: c => c.en(3000) },
  { id: 'racha', txt: 'Mata 6 zombis en 3 segundos', da: 50, meta: 6, va: c => c.racha },
  { id: 'caza', txt: 'Cae de un salto y mata a un zombi antes de un segundo, 5 veces en una bajada', da: 90, meta: 5, va: c => c.caza },
  { id: 'paz', txt: 'Baja 1 kilómetro sin tocar a ningún zombi', da: 60, meta: 1000, m: 1, va: c => c.paz },
  { id: 'limpio', txt: 'Baja 2 kilómetros sin un solo golpe', da: 100, meta: 2000, m: 1, va: c => c.limpio },
  { id: 'brasa', txt: 'Baja 500 metros con la chapa al 25 % o menos', da: 80, meta: 500, m: 1, va: c => c.brasa },
  { id: 'aire', txt: 'Pasa 20 segundos en el aire en una bajada', da: 70, meta: 20, va: c => c.aire },
  { id: 'rico', txt: 'Coge 150 tornillos en una bajada', da: 60, meta: 150, va: c => c.tornillos },
  { id: 'cinco', txt: 'Llega a los 5 kilómetros', da: 150, meta: 5000, m: 1, va: c => c.s },
];
Object.assign(G, { Cuenta, RETOS });
if (typeof module !== 'undefined') module.exports = { Cuenta, RETOS };
})(typeof window !== 'undefined' ? window : globalThis);
