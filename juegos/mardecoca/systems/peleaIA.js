import * as THREE from 'three';
// Pelea cuerpo a cuerpo de los presos (y guardias) de la cárcel: van a por su objetivo, se cubren a veces y pegan.
// La usan historiaJuego.js (Cala Negra) y carcelJuego.js (la cárcel de la ciudad).
// p.fuerza: multiplica el daño (los luchadores del Alcaide pegan más); p.objetivo: a quién pega (el jugador si no hay)
export function pelear(p, j, dt, ciudad, sonido) {
  if (!p.viva) return;
  const o = p.objetivo && p.objetivo.viva !== false && p.objetivo.activa !== false ? p.objetivo : j, contraJug = o === j;
  p.guarda = Math.max(0, (p.guarda || 0) - dt); p.enGuardia = p.guarda > 0;
  const d = Math.hypot(o.x - p.x, o.z - p.z);
  if (p.enGuardia) { p.para(dt); p.mira(o.x, o.z, dt); return; }
  if (d > 1.25) { p.ve_(o.x, o.z, contraJug && j.modo === 'herido' ? 0 : p.guardia ? 3.6 : 3.2, dt, ciudad); return; }
  p.para(dt); p.mira(o.x, o.z, dt);
  if (Math.random() < dt * (p.fuerza > 1 ? .45 : .3)) { p.guarda = .5 + Math.random() * .6; return; } // a veces se cubre
  if ((p.cad = (p.cad ?? 1) - dt) > 0) return;
  p.cad = (p.fuerza > 1 ? .9 : 1.1) + Math.random() * .5; p.anim.ponTorso('golpe', .05, true);
  const dano = (7 + Math.random() * 6) * (p.fuerza || 1) * (p.guardia ? 1.4 : 1);
  if (contraJug) { if (j.modo === 'pie') { j.herir(dano, 'golpe'); sonido?.pon('golpe', j); } }
  else if (o.enGuardia) { o.vida -= dano * .2; } else { const cae = o.herir(dano); sonido?.pon('golpe', o); if (cae) o.hostil = false; else o.hostil ||= o.preso; }
}
// Sangrado de un tajo (pincho o navaja): pierde p.sangre de vida en 7 s y va dejando gotas. Si llega a 0, cae muerto en un charco
let charcoGeo, charcoMat;
function mancha(p, s) {
  if (!p.g.parent) return; charcoGeo ||= new THREE.CircleGeometry(.5, 16).rotateX(-Math.PI / 2);
  charcoMat ||= new THREE.MeshStandardMaterial({ color: 0x6e0808, roughness: .25, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const c = new THREE.Mesh(charcoGeo, charcoMat); c.position.set(p.x + (Math.random() - .5) * .3, .05 + Math.random() * .01, p.z + (Math.random() - .5) * .3); c.scale.setScalar(s); c.renderOrder = 1; p.g.parent.add(c);
  (p.charcos ||= []).push(c); if (p.charcos.length > 14) { const v = p.charcos.shift(); v.parent?.remove(v); }
}
export function sangrar(p, dt) {
  if (!(p.sangra > 0) || !p.activa) return; p.sangra -= dt; p.vida -= p.sangre / 7 * dt;
  if ((p.tGota = (p.tGota || 0) - dt) <= 0) { p.tGota = .35; mancha(p, .16 + Math.random() * .12); }
  if (p.vida <= 0) { p.muerto = true; p.hostil = false; p.objetivo = null; p.sangra = 0; if (p.estado !== 'caida') { p.vida = 1; p.herir(5); } mancha(p, 1.3); }
}
// Nadie atraviesa a nadie: separa a los que están de pie y se solapan (cada uno la mitad)
export function separar(l) {
  const v = l.filter(p => p.viva);
  for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i], b = v[k], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
    if (d < .62 && d > 1e-4) { const e = (.62 - d) / 2 / d; a.x -= dx * e; a.z -= dz * e; b.x += dx * e; b.z += dz * e; } }
}
export function quitaSangre(p) { for (const c of p.charcos || []) c.parent?.remove(c); p.charcos = []; p.sangra = 0; }
// Levantarse tras caer (si no ha muerto desangrado: queda fuera de combate un rato)
export function levantar(p, dt) {
  if (p.estado !== 'caida') return false; if (p.muerto) return true; p.enGuardia = false; p.guarda = 0; p.t += dt;
  if (p.t > (p.fuerza > 1 ? 14 : 9)) { p.alza('ruta'); p.hostil = false; p.objetivo = null; p.vida = p.vidaMax || 100; }
  return true;
}
