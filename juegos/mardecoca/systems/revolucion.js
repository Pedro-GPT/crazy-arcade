// Cala Negra · la revolución: cuando tienes material suficiente (pistola, balas, un arma blanca y tabaco para los presos),
// se lo dices al Flaco y todo el patio se levanta contra los guardias. Llegan refuerzos por el portón.
// Si caen todos los guardias, sales por el portón (final 'revolucion'). Si te tumban, fracasa y te lo quitan todo.
import { Persona } from './gente.js';
import { X } from './historia.js';
export const REVOLUCION = { balas: 24, tabaco: 10, refuerzos: [[X, 22], [X + 4, 21.5], [X - 4, 21.5], [X + 13, 8]] };
const BLANCAS = ['pincho', 'porra', 'navaja'];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Lo que tienes y lo que falta. j: jugador (inv, reserva, cargas)
export function material(j) {
  const balas = (j.reserva || 0) + (j.cargas?.pistola || 0);
  return { pistola: j.inv.armas.includes('pistola'), balas, blanca: j.inv.armas.some(a => BLANCAS.includes(a)), tabaco: j.inv.tabaco || 0,
    get listo() { return this.pistola && this.balas >= REVOLUCION.balas && this.blanca && this.tabaco >= REVOLUCION.tabaco; } };
}
export class Revolucion {
  constructor(h) {
    this.h = h; this.activa = false;
    this.extras = REVOLUCION.refuerzos.map((_, k) => { const p = new Persona(h.escena, h.mod, 'policia', 50 + k); Object.assign(p, { guardia: true, preso: true }); return p; });
  }
  get guardias() { return [...this.h.guardias, ...this.extras].filter(p => p.activa); }
  empezar() {
    const h = this.h, j = h.jug; this.activa = true;
    j.inv.tabaco -= REVOLUCION.tabaco; j.desarmado = false; j.equipa('pistola');
    REVOLUCION.refuerzos.forEach(([x, z], k) => { const p = this.extras[k]; p.pon(x, z); p.muerto = false; });
    for (const g of this.guardias) { g.hostil = true; g.objetivo = null; g.modo = null; }
    for (const p of h.presos) if (p.activa) { p.hostil = true; p.aliado = true; p.objetivo = this.enemigoDe(p); }
    h.ley.di('¡REVOLUCIÓN! El patio entero se levanta. Tumba a todos los guardias (clic derecho: apuntar con la pistola).'); h.sonido?.pon('alarma');
  }
  // A quién pega cada uno: los presos, al guardia más cercano; los guardias, a ti o al preso más cercano
  enemigoDe(p) {
    const l = p.guardia ? this.h.presos.filter(q => q.viva && q.aliado) : this.guardias.filter(q => q.viva);
    if (p.guardia && (Math.random() < .5 || !l.length)) return null; // null = el jugador
    return l.sort((a, b) => dist(a, p) - dist(b, p))[0] || null;
  }
  paso(dt) {
    if (!this.activa) return; const h = this.h, j = h.jug;
    for (const g of this.guardias) { if (g.estado === 'caida') { g.muerto = true; g.hostil = false; } else if (!g.hostil) g.hostil = true; }
    for (const p of h.presos) if (p.aliado && p.viva && (!p.objetivo || !p.objetivo.viva)) { p.objetivo = this.enemigoDe(p); p.hostil = !!p.objetivo; }
    const quedan = this.guardias.filter(g => g.viva).length; h.mm.objetivo = `REVOLUCIÓN · quedan ${quedan} guardia${quedan === 1 ? '' : 's'} en pie`;
    if (!quedan) { this.activa = false; h.ley.di('¡Cala Negra es vuestra! El portón está abierto.'); return h.acabar('revolucion'); }
    if (j.modo === 'herido') this.fracasa();
  }
  fracasa() {
    const h = this.h; this.activa = false;
    for (const p of this.extras) p.quita(); for (const p of h.presos) { p.aliado = false; p.hostil = false; p.objetivo = null; }
    for (const g of h.guardias) { g.hostil = false; g.muerto = false; }
    h.ley.di('La revolución ha fracasado. Los guardias recuperan el patio.');
  }
}
