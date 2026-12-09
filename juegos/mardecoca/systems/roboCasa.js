// Robo en casas: puertas en la calle, objetos dentro y la entrada/salida (los cálculos, en robo.js)
import * as THREE from 'three';
import { CASAS, SITIOS, ESPERA_CASA, FORZAR, CAJA, plan, coger, capacidad } from './robo.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// Modelos 3D hechos con Hyper3D Rodin (models/objetos): id → [archivo, medida más larga en m]. Si falta alguno, se usa la caja sencilla
const MODELOS = { cartera: ['cartera', .14, -Math.PI / 2], joyas: ['joyero', .28], portatil: ['portatil', .36], caja: ['caja_fuerte', .72] }; // 3.º: giro en x (la cartera venía de pie: se tumba)
const plantillas = {};
for (const [id, [f, t, gx]] of Object.entries(MODELOS)) new GLTFLoader().load(`models/objetos/${f}.glb`, (g) => {
  const o = g.scene; if (gx) { o.rotation.x = gx; o.updateMatrixWorld(true); } o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  let b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.setScalar(t / Math.max(s.x, s.y, s.z)); o.updateMatrixWorld(true);
  b = new THREE.Box3().setFromObject(o); const c = b.getCenter(new THREE.Vector3()); o.position.set(-c.x, -b.min.y, -c.z); // centrado y apoyado en el suelo
  const p = new THREE.Group(); p.add(o); plantillas[id] = p;
}, undefined, () => { });
// Parte del juego (con Three.js): puertas en la calle, objetos dentro y la entrada/salida
export class Robo {
  constructor({ escena, D, jug, ley, mm, sonido }) {
    Object.assign(this, { escena, D, jug, ley, mm, sonido, dentro: null, t: 0, robadas: new Map(), reloj: 0 });
    // Las casas que se pueden robar son puertas marrones de verdad de los edificios (ciudad.portales): para cada sitio de CASAS,
    // la más cercana que dé a una acera libre. El punto de la casa queda en la acera, 1,27 m delante de la puerta
    const col = ley.ciudad?.col, P = ley.ciudad?.portales || [];
    const libre = (q) => { const r = { ...q }; col.resolver(r, .34); return Math.hypot(r.x - q.x, r.z - q.z) < .05; };
    const elegidas = []; this.casas = CASAS.map(([x0, z0]) => {
      const l = P.map(p => ({ p, d: Math.hypot(p.x - x0, p.z - z0) })).sort((a, b) => a.d - b.d);
      for (const { p } of l) { const f = { x: Math.sin(p.th), z: Math.cos(p.th) }, q = { x: p.x + f.x * 1.27, z: p.z + f.z * 1.27 };
        if (col && libre(q) && libre({ x: p.x + f.x * .5, z: p.z + f.z * .5 }) && !elegidas.some(c => Math.hypot(c[0] - q.x, c[1] - q.z) < 20)) { const c = [+q.x.toFixed(2), +q.z.toFixed(2), p.th]; elegidas.push(c); return c; } }
      return [x0, z0, 0];
    });
    for (const [x, z] of this.casas) {
      const aro = new THREE.Mesh(new THREE.TorusGeometry(.7, .045, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xe08a2e })); aro.position.set(x, .2, z); escena.add(aro); } // aro naranja: esta puerta se puede forzar
  }
  _malla(id) {
    if (plantillas[id]) return plantillas[id].clone();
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
      // Caja fuerte: E abre el teclado (main.js → ui/menu.js pantallaCaja)
      const k = d.plan.caja; if (k && !k.abierta && Math.hypot(j.x - (D.x + CAJA.sitio[0]), j.z - (D.z + CAJA.sitio[1])) < 1.4) {
        j.aviso = k.bloqueada ? 'La caja fuerte está bloqueada' : `E: probar el código de la caja fuerte (${k.quedan} intento${k.quedan === 1 ? '' : 's'})`;
        if (!k.bloqueada && en.pulsada('KeyE') && this.abreCaja) this.abreCaja(k).then(() => this._trasCaja(k)); return true;
      }
      const sal = Math.hypot(j.x - D.x, j.z - (D.z + 4.4)) < 1.4;
      if (sal) { j.aviso = 'E: salir de la casa'; if (en.pulsada('KeyE')) this.salir(); return true; }
      const o = d.objetos.find(o => o.malla && Math.hypot(j.x - (D.x + SITIOS[o.id][0]), j.z - (D.z + SITIOS[o.id][1])) < 1.3); if (!o) return false;
      const cabe = capacidad(j), lleno = !o.dinero && (j.inv.botin?.length || 0) >= cabe; j.aviso = lleno ? `No te cabe más (${cabe} objetos${j.inv.bolsa ? '' : '; con una bolsa del mercado negro caben 16'}): véndelo en el mercado negro` : `E: coger ${o.nombre}`;
      if (!lleno && en.pulsada('KeyE')) { const msg = coger(j, o); D.g.remove(o.malla); o.malla = null; this.sonido?.pon('compra'); this.ley.di(msg); }
      return true;
    }
    if (j.modo !== 'pie') return this._suelta();
    const c = this.casas.find(([x, z, th]) => Math.hypot(j.x - x, j.z - z) < 1.8 || Math.hypot(j.x - (x - Math.sin(th) * 1.27), j.z - (z - Math.cos(th) * 1.27)) < 1.6); if (!c) return this._suelta(); // en el aro o pegado a la puerta
    // Con una misión en curso también se puede: la misión queda para luego (main.js: pausaMision / retomaMision)
    const deja = !libre && this.mision?.(); const extra = deja ? ` (la misión «${deja}» queda para luego)` : '';
    if (this.ley.b.estrellas) { j.aviso = 'Con la policía detrás no puedes entrar a robar'; return false; }
    const k = c.join(','), falta = ESPERA_CASA - (this.reloj - (this.robadas.get(k) ?? -1e9)); if (falta > 0) { j.aviso = `Ya has robado aquí. Vuelve dentro de ${Math.ceil(falta / 60)} min`; return true; }
    if (!en.tiene('KeyE')) { this.t = 0; j.aviso = 'Mantén E: forzar la puerta y entrar a robar' + extra; return true; }
    if ((this.t += this.dt || 1 / 60) >= FORZAR) { this.t = 0; if (!libre) { this.pausaMision?.(); this.cortada = true; } this.entrar(c); return true; }
    const q = Math.round(this.t / FORZAR * 8); j.aviso = 'Forzando la cerradura… ' + '▮'.repeat(q) + '▯'.repeat(8 - q); if (Math.random() < .05) this.sonido?.pon('recarga'); return true;
  }
  _suelta() { this.t = 0; return false; }
  _trasCaja(k) {
    const d = this.dentro; if (!d) return;
    if (k.abierta) { this.jug.dinero += k.dinero; this.sonido?.pon('compra'); this.ley.di(`¡Caja fuerte abierta! Dentro hay ${k.dinero.toLocaleString('es-ES')} €.`); if (d.cajaMalla?.puerta) d.cajaMalla.puerta.rotation.y = -1.9; }
    else if (k.bloqueada) { this.ley.di('La caja se ha bloqueado y ha saltado la alarma. ¡Sal ya!'); if (!d.suena) { d.suena = true; d.plan.alarma = true; this.sonido?.pon('alarma'); } }
  }
  entrar(c) {
    const D = this.D.casa, p = plan(); this.dentro = { casa: c, plan: p, objetos: p.objetos.map(o => ({ ...o })), t: 0, suena: false };
    for (const o of this.dentro.objetos) { const [x, z, y] = SITIOS[o.id]; o.malla = this._malla(o.id); o.malla.position.set(x, y, z); D.g.add(o.malla); }
    if (p.caja && plantillas.caja) { const g = plantillas.caja.clone(); g.position.set(CAJA.sitio[0], 0, CAJA.sitio[1]); D.g.add(g); this.dentro.cajaMalla = g; }
    else if (p.caja) { // caja fuerte sencilla (si no se ha cargado el modelo): cuerpo gris oscuro, puerta con rueda y teclado
      const g = new THREE.Group(), gris = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: .6, roughness: .4 }), oro = new THREE.MeshStandardMaterial({ color: 0xc9a54a, metalness: .8, roughness: .3 });
      const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(.62, .7, .55), gris); cuerpo.position.y = .35; cuerpo.castShadow = true; g.add(cuerpo);
      const puerta = new THREE.Group(); puerta.position.set(-.29, .35, .28); g.add(puerta); const hoja = new THREE.Mesh(new THREE.BoxGeometry(.56, .62, .04), gris); hoja.position.x = .29; puerta.add(hoja);
      const rueda = new THREE.Mesh(new THREE.TorusGeometry(.09, .015, 8, 20), oro); rueda.position.set(.22, .02, .03); puerta.add(rueda);
      const teclado = new THREE.Mesh(new THREE.BoxGeometry(.12, .16, .02), new THREE.MeshStandardMaterial({ color: 0x111316, emissive: 0x1a5a2a, emissiveIntensity: .5 })); teclado.position.set(.42, .1, .03); puerta.add(teclado);
      g.position.set(CAJA.sitio[0], 0, CAJA.sitio[1]); D.g.add(g); this.dentro.cajaMalla = Object.assign(g, { puerta });
    }
    this.mm.interior({ lugar: 'casa', entra: [0, 3.6] }); this.sonido?.pon('puerta'); this.ley.di(`Estás dentro. Hay ${p.objetos.length} cosas de valor${p.caja ? ' y una caja fuerte en el dormitorio' : ''}. Sal por la puerta cuando acabes.`);
  }
  salir() {
    const d = this.dentro; this.dentro = null; for (const o of d.objetos) if (o.malla) this.D.casa.g.remove(o.malla); if (d.cajaMalla) this.D.casa.g.remove(d.cajaMalla);
    this.mm._fuera(); this.robadas.set(d.casa.join(','), this.reloj); this.sonido?.pon('puerta');
    if (this.cortada) { this.cortada = false; this.retomaMision?.(); } // Salvatierra vuelve a llamar
    if (d.suena) { this.mm.poner({ estrellas: 2 }); this.ley.di('La policía llega por la alarma. ¡Escapa!'); }
    else if (d.plan.vecino) { this.mm.poner({ estrellas: 1 }); this.ley.di('Un vecino te ha visto salir y ha llamado a la policía.'); }
    else this.ley.di(`Sales sin que nadie te vea. Llevas ${this.jug.inv.botin?.length || 0} objetos para vender en el mercado negro.`);
  }
}
