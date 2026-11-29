// La cárcel jugable: te metes en tu celda, andas por el patio con los demás presos y los guardias vigilan.
// Sales al cumplir la condena (o antes si te fugas con la misión «La fuga»). Las cuentas están en carcel.js
import { Persona, vistePreso } from './gente.js';
import { pelear, levantar, sangrar, quitaSangre, separar } from './peleaIA.js';
import { CARCEL, Condena } from './carcel.js';
const PATIO = [[-14, -6], [-6, 2], [4, -8], [12, 2], [6, 12], [-10, 16], [0, 20], [16, 18], [-20, -10], [20, -10]], GUARDIAS = [[0, 22, Math.PI], [13, 8, -Math.PI / 2], [0, -12, 0]];
export class CarcelJuego {
  constructor({ escena, mod, ciudad, jug, ley, mm, sonido }) {
    Object.assign(this, { ciudad, jug, ley, mm, sonido, activa: false, condena: null });
    this.presos = Array.from({ length: 8 }, (_, k) => { const p = new Persona(escena, mod, 'civil', 20 + k); vistePreso(p, { outfit_top: k % 3 ? '#e8e4da' : '#e07b2a', outfit_bottom: '#e07b2a' }); return p; });
    this.presos.forEach(p => { p.preso = true; }); this.guardias = GUARDIAS.map((_, k) => { const g = new Persona(escena, mod, 'policia', 10 + k); g.preso = true; g.guardia = true; return g; });
    // Golpes: a quién puedes pegar aquí y cómo se lo toman (el que recibe se cabrea; si pegas a un guardia, vienen todos)
    ley.objetivosGolpe = () => this.activa ? [...this.presos, ...this.guardias].filter(p => p.activa) : [];
    ley.alGolpear = (p, cae) => { if (!this.activa) return;
      if (p.guardia) { for (const g of this.guardias) if (g.activa) g.hostil = true; return; }
      if (!cae) { p.hostil = true; p.objetivo = null; } };
  }
  // Entra a cumplir. Devuelve una promesa que se resuelve con 'cumplida' o 'fuga' al salir
  cumplir(meses) {
    this.condena = new Condena(meses); this.activa = true; const j = this.jug; j.desarmado = true; j.cigarro = 0;
    if (j.visor != null) j.visor = null; this.mm.interior({ lugar: 'prision', entra: CARCEL.celda }); this.mm.cam.yaw = 0;
    if (this.soldado) j.tinte({ '': '#ffb878', vanguard: '#ffa860' }); // el personaje provisional se pone el mono; el tuyo ya va de preso
    this.presos.forEach((p, k) => { const [x, z] = PATIO[k % PATIO.length]; p.pon(CARCEL.x + x, CARCEL.z + z); p.th = Math.random() * 6; p.meta = null; p.espera = Math.random() * 4; });
    this.guardias.forEach((p, k) => { const [x, z, th] = GUARDIAS[k]; p.pon(CARCEL.x + x, CARCEL.z + z); p.th = th; });
    this.ley.di(`Cala Negra. Condena: ${this.condena.texto}. Habla con los presos (círculos blancos) para hacer misiones.`);
    return new Promise(r => { this._fin = r; });
  }
  salir(modo) {
    if (!this.activa) return; this.activa = false; const j = this.jug, [x, z] = CARCEL.salida;
    this.mm._fuera(); Object.assign(j, { x, z, y: .15, th: Math.PI, vel: 0, modo: 'pie', desarmado: false }); this.mm.cam.foco.set(x, 1.5, z); this.mm.cam.yaw = Math.PI;
    if (this.soldado) j.vistete(j.ropa);
    for (const p of [...this.presos, ...this.guardias]) { quitaSangre(p); p.hostil = false; p.quita(); }
    this._fin?.(modo); this._fin = null;
  }
  paso(dt, camPos, cuadro) {
    if (!this.activa) return;
    if (this.condena.paso(dt)) { this.ley.di('Has cumplido la condena. Eres libre.'); this.sonido?.pon('puerta'); return this.salir('cumplida'); }
    const j = this.jug; if (j.modo === 'herido' && (this.tHerido = (this.tHerido || 0) + dt) > 2.5) { this.tHerido = 0; j.revive(CARCEL.x + CARCEL.celda[0], CARCEL.z + CARCEL.celda[1]); j.vida = 60; j.desarmado = true; for (const p of [...this.presos, ...this.guardias]) p.hostil = false; this.ley.di('Te despiertas en la enfermería, con la cara hinchada.'); }
    for (const p of this.presos) { // pasean por el patio, se paran un rato y siguen; el que está cabreado, pelea
      sangrar(p, dt); if (levantar(p, dt)) { p.dibuja(dt, this.ciudad, camPos, cuadro); continue; }
      if (p.hostil) { pelear(p, j, dt, this.ciudad, this.sonido); p.dibuja(dt, this.ciudad, camPos, cuadro); continue; }
      if (!p.meta || p.ve_(p.meta[0], p.meta[1], 1.2, dt, this.ciudad) < .8) { p.para(dt); if ((p.espera -= dt) <= 0) { const [x, z] = PATIO[Math.floor(Math.random() * PATIO.length)]; p.meta = [CARCEL.x + x + Math.random() * 3, CARCEL.z + z + Math.random() * 3]; p.espera = 3 + Math.random() * 6; } }
      p.dibuja(dt, this.ciudad, camPos, cuadro);
    }
    for (const p of this.guardias) { sangrar(p, dt); if (!levantar(p, dt)) { if (p.hostil) pelear(p, j, dt, this.ciudad, this.sonido); else { p.para(dt); p.mira(j.x, j.z, dt * .3); } } p.dibuja(dt, this.ciudad, camPos, cuadro); }
    separar([...this.presos, ...this.guardias]);
  }
}
