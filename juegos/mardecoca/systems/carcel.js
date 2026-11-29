// Cárcel de Cala Negra: cuánto dura la condena jugable. Sin Three.js (la parte que se ve está en carcelJuego.js).
// Los meses de condena se pasan a tiempo de juego; las misiones de la cárcel la acortan o la alargan (efecto "condena", en s).
export const CARCEL = { x: 2100, z: 0, celda: [-3, -13], salida: [56, -540], segPorMes: 2.5, min: 90, max: 420 };
export const tiempo = (meses) => Math.round(Math.max(CARCEL.min, Math.min(CARCEL.max, (meses || 0) * CARCEL.segPorMes)));
export const reloj = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export class Condena {
  constructor(meses) { this.total = this.resta = tiempo(meses); }
  paso(dt) { this.resta = Math.max(0, this.resta - dt); return this.resta <= 0; }
  suma(s) { this.resta = Math.max(5, this.resta + s); } // nunca te sueltan en el mismo instante: al menos 5 s
  get texto() { return reloj(this.resta); }
}
