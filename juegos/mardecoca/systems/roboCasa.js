// Robo en casas: puertas en la calle, objetos dentro y la entrada/salida (los cálculos, en robo.js)
import * as THREE from 'three';
import { CASAS, SITIOS, MAX_BOTIN, ESPERA_CASA, FORZAR, plan, coger } from './robo.js';
// Parte del juego (con Three.js): puertas en la calle, objetos dentro y la entrada/salida
export class Robo {
  constructor({ escena, D, jug, ley, mm, sonido }) {
    Object.assign(this, { escena, D, jug, ley, mm, sonido, dentro: null, t: 0, robadas: new Map(), reloj: 0 });
    const madera = new THREE.MeshStandardMaterial({ color: 0x3a2618, roughness: .6 }), m = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .4 });
    for (const [x, z, th] of CASAS) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, .08), madera); p.position.set(x - Math.sin(th) * 1.27, 1.075 + .15, z - Math.cos(th) * 1.27); p.rotation.y = th; escena.add(p); const k = new THREE.Mesh(new THREE.SphereGeometry(.04), m); k.position.copy(p.position).add(new THREE.Vector3(Math.cos(th) * .4, 0, -Math.sin(th) * .4).addScaledVector(new THREE.Vector3(Math.sin(th), 0, Math.cos(th)), .05)); escena.add(k); }
  }
  _malla(id) {
    const g = new THREE.Group(), c = (a, h, f, color, y = 0, z = 0, em) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, h, f), new THREE.MeshStandardMaterial({ color, roughness: .5, ...(em ? { emissive: em, emissiveIntensity: .4 } : {}) })); o.position.set(0, y + h / 2, z); o.castShadow = true; g.add(o); };
    if (id === 'tv') { c(1.1, .66, .07, 0x111214, .08, 0, 0x203040); c(.3, .08, .2, 0x111214); }
    else if (id === 'consola') c(.34, .08, .28, 0xe8e8e8);
    else if (id === 'portatil') { c(.36, .02, .25, 0x8a8f96); c(.36, .24, .015, 0x2a2d31, .02, -.12, 0x334455); }
    else if (id === 'joyas') { c(.26, .12, .18, 0x7a1f2b); c(.26, .03, .18, 0xd4af37, .12); }
    else if (id === 'cuadro') { c(.9, .65, .04, 0x6b4a2a); c(.78, .53, .05, 0x3f7f9f, .06, .005); }
    else c(.12, .03, .09, 0x4a2c1a);
    return g;
  }
  paso(dt) {
    this.dt = dt; this.reloj += dt; const d = this.dentro; if (!d) return;
    if (d.plan.alarma && !d.suena && (d.t += dt) > d.plan.tAlarma) { d.suena = true; this.sonido?.pon('alarma'); this.ley.di('¡Ha saltado la alarma! Coge lo que puedas y sal.'); }
  }
  // Igual que ley.interaccion: true si se ha usado E. libre: sin misión en curso
  interaccion(j, en, libre) {
    const D = this.D.casa, d = this.dentro;
    if (d) {
      if (j.modo !== 'pie') return false;
      const sal = Math.hypot(j.x - D.x, j.z - (D.z + 4.4)) < 1.4;
      if (sal) { j.aviso = 'E: salir de la casa'; if (en.pulsada('KeyE')) this.salir(); return true; }
      const o = d.objetos.find(o => o.malla && Math.hypot(j.x - (D.x + SITIOS[o.id][0]), j.z - (D.z + SITIOS[o.id][1])) < 1.3); if (!o) return false;
      const lleno = !o.dinero && (j.inv.botin?.length || 0) >= MAX_BOTIN; j.aviso = lleno ? `No te cabe más (${MAX_BOTIN} objetos): véndelo en el mercado negro` : `E: coger ${o.nombre}`;
      if (!lleno && en.pulsada('KeyE')) { const msg = coger(j, o); D.g.remove(o.malla); o.malla = null; this.sonido?.pon('compra'); this.ley.di(msg); }
      return true;
    }
    if (j.modo !== 'pie') return this._suelta();
    const c = CASAS.find(([x, z]) => Math.hypot(j.x - x, j.z - z) < 1.6); if (!c) return this._suelta();
    // Con una misión en curso también se puede: la misión queda para luego (main.js: pausaMision / retomaMision)
    const deja = !libre && this.mision?.(); const extra = deja ? ` (la misión «${deja}» queda para luego)` : '';
    if (this.ley.b.estrellas) { j.aviso = 'Con la policía detrás no puedes entrar a robar'; return false; }
    const k = c.join(','), falta = ESPERA_CASA - (this.reloj - (this.robadas.get(k) ?? -1e9)); if (falta > 0) { j.aviso = `Ya has robado aquí. Vuelve dentro de ${Math.ceil(falta / 60)} min`; return true; }
    if (!en.tiene('KeyE')) { this.t = 0; j.aviso = 'Mantén E: forzar la puerta y entrar a robar' + extra; return true; }
    if ((this.t += this.dt || 1 / 60) >= FORZAR) { this.t = 0; if (!libre) { this.pausaMision?.(); this.cortada = true; } this.entrar(c); return true; }
    const q = Math.round(this.t / FORZAR * 8); j.aviso = 'Forzando la cerradura… ' + '▮'.repeat(q) + '▯'.repeat(8 - q); if (Math.random() < .05) this.sonido?.pon('recarga'); return true;
  }
  _suelta() { this.t = 0; return false; }
  entrar(c) {
    const D = this.D.casa, p = plan(); this.dentro = { casa: c, plan: p, objetos: p.objetos.map(o => ({ ...o })), t: 0, suena: false };
    for (const o of this.dentro.objetos) { const [x, z, y] = SITIOS[o.id]; o.malla = this._malla(o.id); o.malla.position.set(x, y, z); D.g.add(o.malla); }
    this.mm.interior({ lugar: 'casa', entra: [0, 3.6] }); this.sonido?.pon('puerta'); this.ley.di(`Estás dentro. Hay ${p.objetos.length} cosas de valor. Sal por la puerta cuando acabes.`);
  }
  salir() {
    const d = this.dentro; this.dentro = null; for (const o of d.objetos) if (o.malla) this.D.casa.g.remove(o.malla);
    this.mm._fuera(); this.robadas.set(d.casa.join(','), this.reloj); this.sonido?.pon('puerta');
    if (this.cortada) { this.cortada = false; this.retomaMision?.(); } // Salvatierra vuelve a llamar
    if (d.suena) { this.mm.poner({ estrellas: 2 }); this.ley.di('La policía llega por la alarma. ¡Escapa!'); }
    else if (d.plan.vecino) { this.mm.poner({ estrellas: 1 }); this.ley.di('Un vecino te ha visto salir y ha llamado a la policía.'); }
    else this.ley.di(`Sales sin que nadie te vea. Llevas ${this.jug.inv.botin?.length || 0} objetos para vender en el mercado negro.`);
  }
}
