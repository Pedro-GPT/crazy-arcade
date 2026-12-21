// COCHES: el garaje. Todos corren IGUAL (la física no sabe cuál llevas): aquí solo se decide la pinta y el precio.
// alas: minutos totales en el aire que hacen falta para poder ponérselas a ese coche.
(function (G) {
'use strict';
const { THREE, entre, texRuido, lienzo, textura, motas, loft } = G.Graficos, R = Math.random, M90 = Math.PI / 2, ARRIBA = new THREE.Vector3(0, 1, 0);
const PIEZAS = { puertaD: [.885, .62, -.28], puertaI: [-.885, .62, -.28], capo: [0, .95, -1.42], maletero: [0, .97, 1.72], parachoquesT: [0, .42, 2.17], parachoquesD: [0, .42, -2.16], retrovisor: [-.86, 1, -.62], baca: [0, 1.47, .24] };

// ---------- materiales ----------
const S = o => new THREE.MeshStandardMaterial(o);
const oxido = c => texRuido(c, ['rgba(40,18,6,.25)', 'rgba(150,80,35,.16)', 'rgba(20,10,4,.2)'], 5000, (g, w, h) => {
  for (let i = 0; i < 30; i++) {
    const x = R() * w, y = R() * h, r = entre(8, 60);
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, d = R() * r; g.fillStyle = ['rgba(134,74,34,.5)', 'rgba(74,38,18,.6)', 'rgba(176,112,62,.35)', 'rgba(36,16,8,.5)'][k % 4]; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, entre(1.5, 8), 0, 7); g.fill(); }
  }
  g.strokeStyle = 'rgba(205,180,150,.45)';
  for (let i = 0; i < 36; i++) { g.lineWidth = entre(.5, 2); const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + entre(-120, 120), y + entre(-20, 20)); g.stroke(); }
});
const chapa = (c, o) => S(Object.assign({ map: oxido(c), roughness: .62, metalness: .25, side: THREE.DoubleSide }, o));
let C = null;   // materiales comunes, se crean una sola vez
function comunes() {
  if (C) return C;
  const matricula = t => S({ map: textura(lienzo(256, 64, (c, w, h) => { c.fillStyle = '#d8cfb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d1a18'; c.font = '900 44px Arial'; c.textAlign = 'center'; c.fillText(t, 128, 48); motas(c, w, h, 260, ['rgba(80,40,15,.5)'], 1, 5); })) });
  return C = {
    matricula, negro: S({ color: 0x14110f, roughness: .9 }), cromo: S({ color: 0x9c9286, roughness: .38, metalness: .35 }), cinta: S({ color: 0x9b9a92, roughness: .5 }), cuerda: S({ color: 0xb89a5c, roughness: 1 }),
    hierro: chapa('#7d7971', { metalness: .2, roughness: .5 }), arma: S({ color: 0x4d5254, roughness: .42, metalness: .3 }), filo: S({ color: 0xc9c6bd, roughness: .28, metalness: .4 }), laton: S({ color: 0xc08a34, roughness: .35, metalness: .4 }),
    hueso: S({ color: 0xd9cdb0, roughness: .8 }), saco: S({ color: 0x8c7a56, roughness: 1 }), sangre: S({ color: 0x5c0f0a, roughness: .5 }), piloto: S({ color: 0x7a0c06, emissive: 0xff1d08, emissiveIntensity: 2.2 }), rotura: S({ color: 0x2c0705 }),
    vidrio: S({ color: 0x141b20, roughness: .25, metalness: .3, map: textura(lienzo(256, 256, (g, w, h) => {
      g.fillStyle = '#8ea0a8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 1.6;
      for (const [x, y] of [[90, 120], [190, 60]]) for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * entre(30, 90), y + Math.sin(a) * entre(30, 90)); g.stroke(); }
    })) }),
  };
}

// junta las mallas de un grupo que comparten material: de ~150 dibujos por coche a unos 30
function compacta(grupo) {
  const por = new Map();
  for (const m of [...grupo.children]) if (m.isMesh) { if (!por.has(m.material)) por.set(m.material, []); por.get(m.material).push(m); grupo.remove(m); }
  for (const [mat, l] of por) {
    const D = { position: [], normal: [], uv: [] };
    for (const m of l) { m.updateMatrix(); const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(m.matrix); for (const k in D) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) D[k].push(a[i]); } }
    const g = new THREE.BufferGeometry(); for (const k in D) g.setAttribute(k, new THREE.Float32BufferAttribute(D[k], k === 'uv' ? 2 : 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = true; grupo.add(m);
  }
}

// ---------- taller: herramientas para montar cualquier coche ----------
class Taller {
  constructor(d) {
    const c = comunes(); Object.assign(this, c); this.raiz = new THREE.Group(); this.g = new THREE.Group(); this.g.position.y = -.57; this.raiz.add(this.g);
    this.pintura = chapa(d.pintura, d.mate ? { roughness: .9, metalness: .1 } : {}); this.pintura2 = chapa(d.pintura2);
    this.piezas = {}; for (const k in PIEZAS) { const p = new THREE.Group(); p.position.set(...PIEZAS[k]); this.g.add(p); this.piezas[k] = p; }
    this.faro = S({ color: 0xfff0cc, emissive: 0xffd58a, emissiveIntensity: 3 }); this.escapes = []; this.torreta = null;
  }
  malla(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = this.g) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); p.add(m); return m; }
  caja(w, h, d, mat, ...r) { return this.malla(new THREE.BoxGeometry(w, h, d), mat, ...r); }
  // pieza que va de un punto a otro; n = 4 sale cuadrada; r2 = 0 termina en punta
  tubo(a, b, r, mat, p = this.g, n = 8, r2 = r) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = this.malla(new THREE.CylinderGeometry(r2, r, d.length(), n), mat, ...A.clone().add(B).multiplyScalar(.5).toArray(), 0, 0, 0, p);
    m.quaternion.setFromUnitVectors(ARRIBA, d.normalize()); return m;
  }
  pincho(a, d, mat = this.filo, p = this.g, r = .045) { return this.tubo(a, [a[0] + d[0], a[1] + d[1], a[2] + d[2]], r, mat, p, 7, .002); }
  carroceria(est, bollo = .035) {
    const geo = loft(est.map(([z, w, yb, yt]) => ({ z, p: [[0, yb], [w * .86, yb], [w * .97, yb + .1], [w, (yb + yt) / 2 - .05], [w * .985, yt - .13], [w * .9, yt - .02], [0, yt + .03]] }))), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setX(i, x - Math.sign(x) * bollo * Math.max(0, Math.sin(p.getZ(i) * 5.1 + p.getY(i) * 4 + (x > 0 ? 2 : 0)))); }
    geo.computeVertexNormals(); this.malla(geo, this.pintura);
  }
  // z: base del parabrisas, inicio del techo, fin del techo, base de la luna trasera
  cabina(z, base, techo, w, wt, mat = this.vidrio) {
    const [a, b, c, d] = z, t = techo;
    this.malla(loft([{ z: a, p: [[w - .03, base], [w - .05, base + .02], [0, base + .04]] }, { z: b, p: [[w, base], [wt, t], [0, t + .03]] }, { z: c, p: [[w, base], [wt, t + .01], [0, t + .04]] }, { z: d, p: [[w - .03, base], [w - .07, base + .02], [0, base + .04]] }]), mat);
    this.malla(loft([{ z: b - .07, p: [[wt + .04, t - .03], [wt, t + .02], [0, t + .05]] }, { z: (b + c) / 2, p: [[wt + .05, t - .03], [wt + .01, t + .05], [0, t + .085]] }, { z: c + .08, p: [[wt + .04, t - .04], [wt, t + .02], [0, t + .06]] }]), this.pintura2, 0, 0, 0, 0, 0, .012);
    for (const x of [-1, 1]) { this.tubo([x * (w - .02), base, a], [x * (wt + .015), t + .01, b], .042, this.pintura, this.g, 4); this.tubo([x * (w - .02), base, d], [x * (wt + .015), t + .01, c], .06, this.pintura, this.g, 4); const m = (b + c) / 2 - .02; this.tubo([x * w, base, m], [x * (wt + .03), t + .02, m], .05, this.pintura, this.g, 4); }
  }
  puertas(matD, matI, x = 0) {
    this.caja(.05, .52, 1, matD, x, 0, 0, 0, .035, -.03, this.piezas.puertaD); this.caja(.03, .03, .16, this.cromo, x + .04, .12, .36, 0, 0, 0, this.piezas.puertaD);
    this.caja(.05, .52, 1, matI, -x, 0, 0, 0, -.05, .04, this.piezas.puertaI); this.caja(.03, .03, .16, this.cromo, -x - .04, .12, .36, 0, 0, .5, this.piezas.puertaI);
  }
  aletas(r, mat = this.pintura) { for (const z of [-1.28, 1.25]) for (const x of [-1, 1]) { this.malla(new THREE.CylinderGeometry(r, r, .1, 18), this.negro, x * .845, .36, z, 0, 0, M90); this.malla(new THREE.TorusGeometry(r + .01, .05, 6, 14, Math.PI), mat, x * .885, .36, z, 0, M90, 0); } }
  luces(y, zT, zD, x = .58) {
    this.caja(.28, .13, .04, this.piloto, x, y, zT); this.caja(.28, .13, .04, this.rotura, -x, y, zT);
    const f = k => new THREE.CylinderGeometry(.11, .11, .06, 14); this.malla(f(), this.faro, x, y - .06, zD, M90); this.malla(f(), this.negro, -x, y - .06, zD, M90);
  }
  placa(t, x, y, z) { this.malla(new THREE.PlaneGeometry(.52, .13), this.matricula(t), x, y, z, 0, 0, -.06); }
  escape(x, y, z, l = .5, r = .045) { this.tubo([x, y, z - l], [x, y + .05, z], r, this.cromo); this.escapes.push(new THREE.Vector3(x, y - .5, z + .05)); }
  // cuña quitazombis en uve
  cuna(p, alto, mat, ancho = .98, largo = .62) {
    for (const s of [-1, 1]) {
      const m = this.caja(Math.hypot(ancho, largo), alto, .06, mat, s * ancho / 2, alto / 2 - .22, .02 - largo / 2, -.16, s * -Math.atan2(largo, ancho), 0, p); m.rotation.order = 'YXZ';
      this.tubo([0, alto - .2, -largo - .06], [s * ancho, alto - .2, .06], .035, this.hierro, p); this.tubo([0, -.2, -largo + .04], [s * ancho, -.2, .1], .035, this.hierro, p);
    }
  }
  // ametralladora: gira sola hacia el zombi más cercano y dispara al que tiene delante
  ametralladora(x, y, z, escala = 1, padre = this.piezas.baca) {
    const t = new THREE.Group(); t.position.set(x, y, z); t.scale.setScalar(escala); padre.add(t);
    this.caja(.2, .2, .62, this.arma, 0, .2, .02, 0, 0, 0, t); this.caja(.07, .2, .08, this.negro, 0, .08, .26, .3, 0, 0, t); this.tubo([0, -.12, 0], [0, .12, 0], .05, this.hierro, t);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; this.tubo([Math.cos(a) * .055, .22 + Math.sin(a) * .055, -.28], [Math.cos(a) * .055, .22 + Math.sin(a) * .055, -1.05], .02, this.arma, t, 6); }
    for (const q of [-.42, -.98]) this.tubo([0, .22, q], [0, .22, q - .05], .095, this.hierro, t, 12);
    this.caja(.2, .22, .26, this.saco, .24, .16, .05, 0, 0, 0, t); for (let i = 0; i < 6; i++) this.tubo([.12, .28 - i * .012, -.1 + i * .05], [.22, .27 - i * .012, -.1 + i * .05], .016, this.laton, t, 5);
    this.caja(.62, .36, .03, this.hierro, 0, .26, -.2, -.12, 0, 0, t); compacta(t); t.userData.boca = new THREE.Vector3(0, .22, -1.1); (this.torretas = this.torretas || []).push(t); return t;
  }
  aleron(p, y, z, ancho, mat, doble) {
    for (const x of [-.5, .5]) this.caja(.04, y, .2, this.hierro, x, y / 2, z, -.2, 0, 0, p);
    this.caja(ancho, .045, .4, mat, 0, y, z + .06, .2, 0, 0, p); if (doble) this.caja(ancho * .92, .04, .26, mat, 0, y - .2, z + .02, .24, 0, 0, p);
    for (const x of [-1, 1]) this.caja(.035, .34, .5, this.pintura2, x * ancho / 2, y - .05, z + .06, 0, 0, 0, p);
  }
  calavera(x, y, z, e, p, ry = 0) {
    const c = new THREE.Group(); c.position.set(x, y, z); c.scale.setScalar(e); c.rotation.y = ry; p.add(c);
    this.malla(new THREE.IcosahedronGeometry(.2, 2), this.hueso, 0, .08, 0, 0, 0, 0, c); this.caja(.2, .14, .16, this.hueso, 0, -.12, -.08, 0, 0, 0, c);
    for (const k of [-1, 1]) this.malla(new THREE.SphereGeometry(.05, 8, 6), this.negro, k * .07, .06, -.155, 0, 0, 0, c); for (let i = -2; i < 3; i++) this.caja(.008, .07, .01, this.negro, i * .035, -.15, -.162, 0, 0, 0, c); compacta(c);
  }
  // r: radio dibujado delante y detrás (la física usa siempre .32)
  ruedas(r, ancho, llanta, pinchos) {
    this.lasRuedas = G.Coche.RUEDAS.map((d, i) => {
      const g = new THREE.Group(), s = new THREE.Group(), q = i < 2 ? r[0] : r[1], sale = (i % 2 ? 1 : -1) * (ancho - .2) / 2; g.add(s); this.raiz.add(g);
      this.malla(new THREE.CylinderGeometry(q, q, ancho, 20), this.negro, 0, 0, 0, 0, 0, M90, s); for (const x of [-1, 1]) this.malla(new THREE.TorusGeometry(q - .06, .075, 8, 20), this.negro, x * (ancho / 2 - .06), 0, 0, 0, M90, 0, s);
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.28; this.caja(ancho * .95, .05, .06, this.negro, 0, Math.cos(a) * q, Math.sin(a) * q, a, 0, 0, s); }
      const falta = llanta === 'vieja' && i === 3; if (!falta) this.malla(new THREE.CylinderGeometry(q * .56, q * .56, ancho + .02, 10), llanta === 'vieja' && i === 1 ? this.pintura2 : this.cromo, 0, 0, 0, 0, 0, M90, s);
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; this.caja(ancho + .03, .05, .05, falta ? this.cromo : this.negro, 0, Math.cos(a) * .12, Math.sin(a) * .12, 0, 0, 0, s); }
      if (pinchos) { const x = i % 2 ? 1 : -1; this.pincho([x * ancho / 2, 0, 0], [x * .24, 0, 0], this.filo, s, .07); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + .6; this.pincho([x * ancho / 2, Math.cos(a) * .15, Math.sin(a) * .15], [x * .12, 0, 0], this.filo, s, .03); } }
      compacta(s); return { g, s, sube: q - .32, sale, baila: falta };
    });
  }
  // alas de chatarra: plegadas van pegadas a los costados, abiertas miden unos 6 m de punta a punta
  montaAlas() {
    return [-1, 1].map(s => {
      const a = new THREE.Group(); a.position.set(s * .93, .92, -.35); a.rotation.order = 'YXZ'; this.g.add(a);
      for (let i = 0; i < 4; i++) { const c = 1.06 - i * .14; this.caja(.61, .03, c, [this.pintura2, this.hierro, this.pintura, this.pintura2][i], s * (.34 + i * .58), (i % 2) * .025, c / 2 - .5 + i * .1, 0, s * .03 * (i % 2 ? 1 : -1), 0, a); this.tubo([s * (.07 + i * .58), .03, -.48 + i * .1], [s * (.07 + i * .58), .03, c - .52 + i * .1], .022, this.cromo, a, 6); }
      this.tubo([0, .02, -.5], [s * 2.42, .02, -.1], .045, this.hierro, a); this.tubo([0, -.05, .1], [s * 1.9, .0, .2], .03, this.hierro, a); this.pincho([s * 2.4, .02, -.1], [s * .3, 0, .12], this.filo, a);
      this.caja(.4, .012, .1, this.cinta, s * .62, .045, 0, 0, .5, 0, a); this.caja(.4, .012, .1, this.cinta, s * 1.2, .05, .12, 0, -.4, 0, a); compacta(a); a.userData.s = s; return a;
    });
  }
  fin(id) {
    const alas = this.montaAlas();
    for (const k in this.piezas) compacta(this.piezas[k]); compacta(this.g);
    return { id, raiz: this.raiz, cuerpo: this.g, piezas: this.piezas, ruedas: this.lasRuedas, faro: this.faro, escapes: this.escapes, torretas: this.torretas || [], alas, fuego: !!this.fuego };
  }
}

// ---------- los coches ----------
const LISTA = [
  { id: 'tartana', nombre: 'La Tartana', precio: 0, alas: 1, frase: 'La de siempre. Se sujeta con cinta americana y cabezonería.', pintura: '#7b5232', pintura2: '#93704b', monta(t) {
    t.carroceria([[-2.12, .74, .42, .76], [-2.03, .82, .34, .83], [-1.7, .87, .3, .88], [-1.3, .885, .3, .91], [-.8, .89, .28, .95], [0, .89, .28, .97], [.8, .89, .28, .97], [1.35, .885, .3, .96], [1.8, .86, .32, .93], [2.03, .82, .36, .88], [2.12, .76, .44, .8]]);
    t.cabina([-.86, -.28, .75, 1.38], .93, 1.38, .77, .6); t.aletas(.4); t.puertas(chapa('#8d8472'), t.pintura); t.luces(.72, 2.115, -2.12); t.placa('51N FR3N0', .05, .6, 2.145); t.escape(-.5, .27, 2.28);
    const P = t.piezas; t.caja(1.45, .045, 1.08, t.pintura2, 0, .035, 0, .13, .03, .02, P.capo); t.caja(.5, .012, .3, t.negro, .3, .07, .1, .13, .4, 0, P.capo); t.caja(1.4, .045, .66, t.pintura2, 0, .05, 0, .16, -.03, -.02, P.maletero);
    t.tubo([.2, 1.02, 1.4], [.25, .62, 2.17], .014, t.cuerda); t.tubo([-.3, 1.02, 1.4], [-.22, .62, 2.17], .014, t.cuerda);
    t.caja(1.72, .16, .12, t.cromo, 0, 0, 0, 0, 0, .085, P.parachoquesT); t.caja(1.66, .16, .12, t.cromo, 0, 0, 0, 0, .05, -.06, P.parachoquesD); t.caja(.16, .11, .07, t.pintura, -.08, .03, 0, 0, 0, .5, P.retrovisor);
    for (const z of [-.42, .42]) t.caja(1.16, .035, .04, t.cromo, 0, .05, z, 0, 0, 0, P.baca); for (const x of [-.55, .55]) t.caja(.035, .035, 1.05, t.cromo, x, .07, 0, 0, 0, 0, P.baca);
    t.caja(.62, .26, .42, S({ color: 0x5b2f1c, roughness: .8 }), -.2, .22, -.18, 0, .12, 0, P.baca); t.caja(.5, .2, .36, S({ color: 0x3f4d3a, roughness: .9 }), .24, .19, .24, 0, -.2, 0, P.baca); t.malla(new THREE.TorusGeometry(.25, .085, 7, 16), t.negro, -.22, .42, .2, M90, .1, 0, P.baca);
    t.caja(.02, .06, .5, t.cinta, .9, .68, .95, .3); t.caja(.02, .06, .5, t.cinta, .9, .68, .95, -.4); t.caja(.4, .05, .02, t.cinta, -.5, .72, 2.14, 0, 0, .5); t.caja(.4, .05, .02, t.cinta, -.5, .72, 2.142, 0, 0, -.5);
    for (let i = 0; i < 4; i++) t.caja(.6, .025, .03, t.cromo, 0, .56 + i * .06, -2.13, 0, 0, i === 2 ? .1 : 0); t.ruedas([.33, .33], .2, 'vieja');
  } },
  { id: 'segador', nombre: 'El Segador', precio: 100, alas: 2, frase: 'Era de repartir melones. Ahora reparte otra cosa.', pintura: '#4f5a3a', pintura2: '#6b6a4c', monta(t) {
    const P = t.piezas; t.carroceria([[-2.12, .78, .5, .92], [-2, .86, .42, 1], [-1.2, .89, .4, 1.03], [-.6, .89, .38, 1.05], [.55, .89, .38, 1.05], [.62, .89, .38, .74], [2.04, .89, .4, .74], [2.12, .86, .46, .7]]);
    t.cabina([-.8, -.42, .42, .6], 1.03, 1.55, .8, .68); t.aletas(.44, t.hierro); t.puertas(t.hierro, t.pintura2); t.luces(.62, 2.14, -2.13, .66); t.placa('M3L0N', 0, .56, 2.16);
    // caja de carga con chapas atornilladas y bidones
    for (const x of [-.87, .87]) { t.caja(.06, .42, 1.5, t.hierro, x, .95, 1.35); for (let i = 0; i < 3; i++) t.tubo([x, .72, .72 + i * .6], [x, 1.42, .72 + i * .6], .03, t.hierro); t.tubo([x, 1.42, .7], [x, 1.42, 1.94], .03, t.hierro); }
    t.caja(1.68, .4, .05, t.pintura2, 0, .14, .38, .12, 0, 0, P.maletero); const lata = S({ color: 0x8e2b16, roughness: .6, metalness: .3 }); for (const [x, z] of [[-.45, 1], [.15, 1.05], [-.3, 1.6]]) { t.tubo([x, .74, z], [x, 1.42, z], .25, lata, t.g, 14); t.tubo([x, 1.42, z], [x, 1.45, z], .21, t.negro, t.g, 14); } t.malla(new THREE.TorusGeometry(.28, .1, 8, 18), t.negro, .5, 1.02, 1.6, .25, .2, 0);
    // cuña gigante con dientes de sierra
    t.cuna(P.parachoquesD, .86, t.hierro, 1.04, .74); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const k = (i + .5) / 5; t.pincho([s * k * 1.02, -.12, -.74 * (1 - k) - .02], [s * .05, .04, -.28], t.filo, P.parachoquesD, .06); } t.caja(.5, .3, .02, t.sangre, -.45, .22, -.42, -.16, .62, 0, P.parachoquesD);
    t.tubo([-.8, .1, .02], [.8, .1, .02], .07, t.hierro, P.parachoquesT); for (const x of [-.62, -.2, .2, .62]) { t.tubo([x, .24, -.2], [x, .24, -.34], .1, x < 0 ? t.negro : t.faro, P.baca, 12); } t.caja(1.5, .05, .05, t.hierro, 0, .13, -.2, 0, 0, 0, P.baca);
    for (const x of [-.78, .78]) { t.tubo([x, .9, .66], [x, 1.95, .7], .05, t.cromo); t.escapes.push(new THREE.Vector3(x, 1.42, .74)); } t.caja(.08, .24, .16, t.hierro, -.12, .12, 0, 0, 0, 0, P.retrovisor); t.ruedas([.4, .42], .28, 'acero');
  } },
  { id: 'avispa', nombre: 'La Avispa', precio: 250, alas: 3, frase: 'Motor por fuera, alerón por detrás y nadie al volante del sentido común.', pintura: '#b9861f', pintura2: '#24201d', monta(t) {
    const P = t.piezas; t.carroceria([[-2.12, .78, .36, .62], [-2, .86, .28, .7], [-1.5, .9, .24, .77], [-.5, .9, .24, .82], [.5, .9, .24, .84], [1.2, .91, .26, .88], [1.8, .9, .32, .87], [2.06, .86, .4, .84], [2.13, .8, .46, .78]], .015);
    t.cabina([-.5, .12, .75, 1.75], .81, 1.2, .78, .56); t.aletas(.42, t.pintura2); t.puertas(t.pintura, t.pintura2); t.luces(.7, 2.135, -2.12, .6); t.placa('ZZZUMB4', 0, .56, 2.145);
    // franjas, motor asomando por el capó y cuchilla delantera
    for (const x of [-.2, .2]) { t.caja(.2, .02, 1.2, t.pintura2, x, -.13, .05, .04, 0, 0, P.capo); t.caja(.2, .012, .6, t.pintura2, x, 1.3, .42); t.caja(.2, .02, .5, t.pintura2, x, -.07, .1, 0, 0, 0, P.maletero); }
    t.caja(.52, .24, .62, t.arma, 0, .0, .1, 0, 0, 0, P.capo); t.caja(.42, .18, .5, t.cromo, 0, .18, .1, 0, 0, 0, P.capo); for (let i = 0; i < 3; i++) t.tubo([0, .26, -.08 + i * .18], [0, .42, -.11 + i * .18], .075, t.cromo, P.capo, 10, .1); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) t.tubo([s * .26, .02, -.1 + i * .14], [s * .48, -.14, -.04 + i * .14], .035, t.laton, P.capo);
    t.caja(1.9, .05, .34, t.filo, 0, -.14, -.2, .08, 0, 0, P.parachoquesD); for (let i = 0; i < 9; i++) t.pincho([-.86 + i * .215, -.14, -.34], [0, .02, -.22], t.filo, P.parachoquesD, .05); t.caja(1.6, .13, .1, t.pintura2, 0, .02, 0, 0, 0, 0, P.parachoquesD); for (const x of [-.62, 0, .62]) t.tubo([x, 0, .08], [x, -.14, -.16], .05, t.hierro, P.parachoquesD);
    t.aleron(P.maletero, .52, .18, 1.9, t.pintura, true); t.caja(1.7, .14, .1, t.pintura2, 0, 0, 0, 0, 0, .03, P.parachoquesT);
    for (const s of [-1, 1]) { t.tubo([s * .93, .3, -.8], [s * .93, .3, .78], .055, t.cromo); t.escape(s * .45, .34, 2.26, .5, .065); } for (let i = 0; i < 5; i++) t.caja(1.02, .02, .1, t.negro, 0, 1.17 - i * .075, .98 + i * .15, .42); t.caja(.16, .09, .12, t.pintura2, -.06, -.1, .2, 0, 0, 0, P.retrovisor);
    t.fuego = true; t.ruedas([.34, .4], .3, 'acero');
  } },
  { id: 'metralla', nombre: 'Doña Metralla', precio: 450, alas: 4, frase: 'Las balas se acabaron hace años. Los zombis no lo saben.', pintura: '#8c7650', pintura2: '#6d5d40', mate: true, monta(t) {
    const P = t.piezas; t.carroceria([[-2.12, .84, .46, .98], [-1.95, .88, .4, 1.04], [-.7, .9, .38, 1.06], [1.9, .9, .38, 1.06], [2.12, .87, .44, 1]], .02);
    t.cabina([-.78, -.55, 1.5, 1.78], 1.03, 1.52, .82, .74); t.aletas(.45, t.pintura2); t.puertas(t.hierro, t.hierro); t.luces(.84, 2.14, -2.13, .66); t.placa('B4L4 0', .3, .58, 2.14);
    for (const x of [-.8, .8]) for (let i = 0; i < 9; i++) t.tubo([x * 1.02, 1.06, -.45 + i * .24], [x * .95, 1.5, -.43 + i * .23], .014, t.hierro); for (let i = 0; i < 6; i++) t.tubo([-.6 + i * .24, 1.07, -.83], [-.56 + i * .22, 1.5, -.6], .016, t.hierro);
    // nido de ametralladora con sacos terreros
    for (let k = 0; k < 2; k++) for (let i = 0; i < 10; i++) { if (i === 0 && k) continue; const a = -M90 + i / 10 * 6.28 + k * .3, m = t.malla(new THREE.SphereGeometry(.17, 8, 6), t.saco, Math.cos(a) * .56, .18 + k * .15, .28 + Math.sin(a) * .6, 0, -a, 0, P.baca); m.scale.set(.62, .52, 1.25); } t.ametralladora(0, .44, .24, 1.15);
    t.caja(1.4, .05, .9, t.hierro, 0, .12, .05, .02, 0, 0, P.capo); for (let i = 0; i < 4; i++) t.caja(1.1, .02, .05, t.negro, 0, .15, -.25 + i * .16, 0, 0, 0, P.capo);
    for (const x of [-.75, -.25, .25, .75]) t.tubo([x, -.12, -.12], [x, .6, -.16], .045, t.hierro, P.parachoquesD); for (const y of [.05, .34, .6]) t.tubo([-.9, y, -.14], [.9, y, -.14], .04, t.hierro, P.parachoquesD); for (const x of [-.5, 0, .5]) t.pincho([x, .34, -.16], [0, 0, -.34], t.filo, P.parachoquesD, .06);
    t.malla(new THREE.TorusGeometry(.3, .11, 8, 18), t.negro, -.28, .34, .12, 0, 0, 0, P.parachoquesT); t.caja(1.76, .16, .1, t.hierro, 0, 0, 0, 0, 0, 0, P.parachoquesT); for (const x of [.5, .72]) t.caja(.18, .34, .12, S({ color: 0x4a5a32, roughness: .8 }), x, .3, .06, 0, 0, 0, P.parachoquesT);
    t.tubo([.78, 1.05, 1.6], [.95, 2.7, 1.75], .012, t.negro); t.caja(.34, .2, .012, t.sangre, .93, 2.5, 1.92, 0, M90, 0); t.escape(-.6, .34, 2.24); t.caja(.1, .18, .14, t.hierro, -.12, .12, 0, 0, 0, 0, P.retrovisor); t.ruedas([.42, .42], .28, 'acero');
  } },
  { id: 'puercoespin', nombre: 'El Puercoespín', precio: 700, alas: 5, frase: 'Abrazos gratis. Solo uno por zombi.', pintura: '#8a2d1c', pintura2: '#3a2a24', monta(t) {
    const P = t.piezas; t.carroceria([[-2.1, .34, .42, .6], [-1.7, .46, .34, .7], [-.9, .6, .28, .8], [0, .68, .26, .82], [.9, .68, .28, .84], [1.5, .6, .32, .9], [2, .5, .4, .86]], .02);
    // jaula de tubos, asiento y conductor de calavera
    for (const s of [-1, 1]) { const c = [[s * .62, .8, -.85], [s * .56, 1.42, -.2], [s * .56, 1.48, .65], [s * .55, .88, 1.6]]; for (let i = 0; i < 3; i++) t.tubo(c[i], c[i + 1], .045, t.hierro); t.tubo([s * .64, .8, .6], c[2], .045, t.hierro); t.tubo([s * .64, .8, .6], c[1], .03, t.hierro); t.tubo([s * .7, .42, -.8], [s * .86, .42, .8], .05, t.hierro); for (let i = 0; i < 5; i++) t.pincho([s * .78, .44, -.6 + i * .3], [s * .3, .05, 0], t.filo, t.g, .05); for (let i = 0; i < 4; i++) t.pincho([s * .57, 1.46, -.12 + i * .24], [s * .16, .26, 0], t.filo, t.g, .04); }
    for (const [y, z] of [[1.42, -.2], [1.48, .65]]) t.tubo([-.56, y, z], [.56, y, z], .045, t.hierro); t.caja(.5, .7, .14, t.negro, 0, 1, .5, -.15); t.calavera(0, 1.3, .22, .95, t.g); t.malla(new THREE.TorusGeometry(.17, .022, 6, 16), t.negro, 0, 1, -.36, -.5);
    for (let i = 0; i < 4; i++) for (const x of [-.3, 0, .3]) t.pincho([x * (1 + i * .12), -.2 + i * .035, -.45 + i * .25], [x * .2, .26, -.1], t.filo, P.capo, .04); t.caja(.9, .03, .9, t.pintura2, 0, -.17, .05, .1, 0, 0, P.capo);
    // tronco de pinchos delantero
    t.tubo([-.95, .05, -.06], [.95, .05, -.06], .16, t.hierro, P.parachoquesD, 12); for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const a = -.8 + k * .8; t.pincho([-.86 + i * .215, .05 + Math.sin(a) * .14, -.06 - Math.cos(a) * .14], [0, Math.sin(a) * .28, -Math.cos(a) * .3], t.filo, P.parachoquesD, .045); } t.calavera(0, .36, -.1, .8, P.parachoquesD);
    for (const s of [-1, 1]) { t.tubo([s * .4, .5, -1.28], [s * .74, .4, -1.28], .05, t.hierro); t.tubo([s * .45, .5, 1.25], [s * .74, .4, 1.25], .06, t.hierro); t.tubo([s * .3, .55, 1.9], [s * .36, 1.25, 2.12], .06, t.cromo); t.escapes.push(new THREE.Vector3(s * .36, .75, 2.16)); }
    t.caja(.7, .34, .6, t.arma, 0, .06, -.06, 0, 0, 0, P.maletero); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) t.tubo([s * .2, .22, -.24 + i * .18], [s * .34, .42, -.24 + i * .18], .05, t.laton, P.maletero); t.tubo([-.7, .02, .02], [.7, .02, .02], .06, t.hierro, P.parachoquesT); for (const x of [-.6, -.2, .2, .6]) t.pincho([x, .02, .04], [0, .06, .3], t.filo, P.parachoquesT, .05);
    t.caja(.2, .1, .05, t.piloto, .34, .72, 2.02); t.caja(.2, .1, .05, t.rotura, -.34, .72, 2.02); for (const [x, m] of [[.34, t.faro], [-.34, t.negro]]) t.tubo([x, .86, -1.62], [x, .86, -1.74], .12, m, t.g, 12); t.placa('AY AY', 0, .56, 2.06); t.fuego = true; t.ruedas([.36, .46], .34, 'acero', true);
  } },
  { id: 'juicio', nombre: 'Juicio Final', precio: 1200, alas: 9, frase: 'Lleva de todo. Menos frenos.', pintura: '#655a52', pintura2: '#8a2418', mate: true, monta(t) {
    const P = t.piezas; t.carroceria([[-2.12, .7, .42, .66], [-1.95, .86, .32, .78], [-1.2, .91, .28, .88], [-.5, .91, .26, .92], [.8, .91, .26, .95], [1.6, .91, .3, .98], [2.02, .88, .38, .96], [2.13, .82, .46, .88]], .015);
    t.cabina([-.62, -.02, .8, 1.6], .92, 1.31, .79, .6); t.aletas(.46, t.pintura2); t.puertas(t.hierro, t.hierro); t.luces(.8, 2.14, -2.11, .62); t.placa('4M3N', 0, .6, 2.15);
    for (let i = 0; i < 3; i++) t.caja(1.3 - i * .04, .07, .03, t.hierro, 0, 1.01 + i * .1, -.5 + i * .16, -.95); for (const s of [-1, 1]) { t.caja(.04, .2, 1, t.hierro, s * .74, 1.1, .4, 0, 0, s * .4); for (let i = 0; i < 4; i++) t.pincho([s * .9, .78, -.7 + i * .42], [s * .22, .1, 0], t.filo, t.g, .045); }
    t.cuna(P.parachoquesD, .66, t.hierro, 1.02, .8); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const k = (i + .5) / 4; t.pincho([s * k, .1, -.8 * (1 - k) - .06], [s * .08, .05, -.32], t.filo, P.parachoquesD, .06); } t.calavera(0, .5, -.72, .85, P.parachoquesD);
    t.caja(.56, .22, .66, t.arma, 0, .02, .12, 0, 0, 0, P.capo); t.caja(.46, .2, .52, t.cromo, 0, .2, .12, 0, 0, 0, P.capo); t.caja(.36, .14, .2, t.pintura2, 0, .36, .04, 0, 0, 0, P.capo); t.caja(.28, .08, .02, t.negro, 0, .36, -.065, 0, 0, 0, P.capo);
    t.caja(1.1, .06, .7, t.hierro, 0, .0, .1, 0, 0, 0, P.baca); t.ametralladora(-.3, .16, .1, .95); t.ametralladora(.3, .16, .1, .95);
    t.aleron(P.maletero, .58, .2, 2, t.pintura2, true); for (let i = 0; i < 7; i++) t.pincho([-.84 + i * .28, .6, .32], [0, .2, .1], t.filo, P.maletero, .035); t.caja(1.76, .18, .1, t.hierro, 0, 0, 0, 0, 0, 0, P.parachoquesT);
    for (const s of [-1, 1]) { for (const y of [.3, .42]) t.escape(s * .42, y, 2.28, .5, .06); for (let i = 0; i < 4; i++) t.tubo([s * .88, .62, -.95 + i * .13], [s * 1.02, .42, -.75 + i * .13], .04, t.laton); t.tubo([s * 1.02, .4, -.75], [s * 1.02, .34, .75], .06, t.laton); t.tubo([s * .6, .96, 1.78], [s * .72, 2.2, 1.98], .014, t.negro); t.caja(.02, .34, .42, t.pintura2, s * .71, 2, 2.18); }
    t.caja(.2, .12, .14, t.hierro, -.1, .02, .1, 0, 0, .2, P.retrovisor); t.fuego = true; t.ruedas([.4, .46], .34, 'acero', true);
  } },
];
const hechos = {};
function coche(id) { if (!hechos[id]) { const d = LISTA.find(c => c.id === id) || LISTA[0], t = new Taller(d); d.monta(t); hechos[id] = t.fin(d.id); } return hechos[id]; }
G.Garaje = { LISTA, coche, Taller };
})(window);
