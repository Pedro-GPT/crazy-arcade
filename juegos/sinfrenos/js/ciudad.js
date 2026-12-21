// DIBUJO 2: la ciudad en ruinas, construida tramo a tramo por delante del coche.
(function (G) {
'use strict';
const { THREE, entre, Piezas, llama, humo, matPieza, matPremio, GEO, texRuido } = G.Graficos, Mundo = G.Mundo, R = Math.random;
const T = Mundo.TRAMO, A = Mundo.ANCHO, ARRIBA = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(), _v = new THREE.Vector3();
const uno = l => l[R() * l.length | 0];

class Ciudad {
  constructor(escena) {
    this.esc = escena; this.tramos = new Map(); G.Graficos.modelos();
    const S = o => new THREE.MeshStandardMaterial(o), a = G.Graficos.texAsfalto();
    this.asfalto = S({ map: a.map, bumpMap: a.bumpMap, bumpScale: 2.2, emissiveMap: a.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .88, metalness: .05 });
    this.acera = S({ roughness: .95, map: texRuido('#4d453d', ['#3a342e', '#5d544a', '#2c2724', '#6a5f53'], 9000, (g, w, h) => {
      g.strokeStyle = 'rgba(10,8,7,.8)'; g.lineWidth = 4;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); }
      const q = []; for (let i = 0; i < 9; i++) G.Graficos.grieta(R() * w, R() * h, R() * 6.3, 16, 1, q); G.Graficos.trazar(g, q, '#0b0908', 4);
    }) });
    this.solar = S({ map: texRuido('#2b241f', ['#1b1613', '#40362e', '#54402f', '#120e0c'], 14000), roughness: 1 });
    this.corte = new THREE.MeshBasicMaterial({ map: texRuido('#b0a498', ['#776b60', '#d8cbbb', '#4d443c'], 7000), vertexColors: true, side: THREE.DoubleSide });
    this.lava = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, .5, .06), map: texRuido('#a04010', ['#200800', '#ff9030', '#551500', '#ffd060'], 5000) });
    this.fachadas = [['#6b4b3a', '#3a271d', .1], ['#5c5750', '#37322c', .08], ['#4b3d38', '#241c19', .17], ['#7c6a52', '#453a2c', .06]].map(f => {
      const t = G.Graficos.texFachada(...f); for (const k of [t.map, t.emissiveMap]) k.repeat.set(1 / 17, 1 / 34);
      return S({ map: t.map, emissiveMap: t.emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.7, roughness: .95 });
    });
    this.edificios = Array.from({ length: 12 }, (_, i) => this.edificio(entre(11, 19), i < 3 ? entre(9, 14) : entre(17, 46)));
    this.carteles = [['EVACUACIÓN', 'SIGA CUESTA ABAJO', '#c9a227', '#1b1510'], ['¡NO PARES!', 'ELLOS TAMPOCO', '#8e1c10', '#efe0c4'], ['ZONA INFECTADA', 'PROHIBIDO EL PASO', '#d8cdb5', '#8e1c10'], ['FRENOS PEPE', 'REVISIÓN GRATIS', '#27506b', '#f0e3c6'], ['REFUGIO 47 KM', 'TODO RECTO', '#2c5a35', '#f0e9d4']]
      .map(c => { const map = G.Graficos.cartel(...c); return S({ map, roughness: .8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .22 }); });
    this.geoCartel = new THREE.PlaneGeometry(3.4, 1.7);
  }
  // Bloque con la parte de arriba arrancada. La cara z = 0 es la que mira a la calle.
  edificio(w, h) {
    const s = new THREE.Shape(), n = 7; let y = h * entre(.7, 1); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, y);
    for (let i = 1; i < n; i++) { const x = w / 2 - w * i / n; s.lineTo(x + entre(0, .8), y); y = Math.max(h * .5, Math.min(h * 1.05, y + entre(-.16, .16) * h)); s.lineTo(x, y); }
    s.lineTo(-w / 2, y);
    const V2 = (a, b) => new THREE.Vector2(a, b);
    const UVGenerator = {
      generateTopUV: (g, v, a, b, c) => [a, b, c].map(i => V2(v[i * 3], v[i * 3 + 1])),
      generateSideWallUV: (g, v, a, b, c, d) => [a, b, c, d].map(i => Math.abs(v[a * 3 + 1] - v[b * 3 + 1]) < .01 ? V2(v[i * 3] * .01, v[i * 3 + 2] * .01) : V2(v[i * 3 + 2], v[i * 3 + 1])),
    };
    const g = new THREE.ExtrudeGeometry(s, { depth: 13, bevelEnabled: false, UVGenerator }); g.userData = { w, h }; return g;
  }

  crear(mundo, i) {
    const t = mundo.tramo(i), g = new THREE.Group(), propios = [], fuegos = [], ox = mundo.centro(t.s), oy = mundo.base(t.s);
    g.position.set(ox, oy, -t.s);
    const X = (s, u) => u + mundo.centro(s) - ox, giroCalle = s => Math.atan(-mundo.curva(s));
    const pon = (geo, mat, s, u, y) => { const m = new THREE.Mesh(geo, mat); m.position.set(X(s, u), y - oy, -(s - t.s)); g.add(m); return m; };
    const arde = (w, h, s, u, y, hum) => {
      g.add(llama(w, h, X(s, u), y - oy, -(s - t.s))); if (hum) g.add(humo(hum, hum * 2.2, X(s, u), y - oy + h * .5, -(s - t.s)));
      fuegos.push({ x: u + mundo.centro(s), y: y + 1, z: -s, w });
    };
    const hueco = (s, u) => t.agujeros.some(h => s > h.s0 && s < h.s1 && u > h.u0 && u < h.u1);

    // --- calzada y aceras: rejilla con cortes exactos en el borde de cada grieta ---
    const S = new Set(), U = new Set([-10, -A, A, 10]);
    for (let k = i ? 0 : -40; k <= T; k += 2) S.add(t.s + k); for (let u = -6; u < 7; u++) U.add(u);      // el primero tiene calle también por detrás
    for (const h of t.agujeros) { S.add(h.s0); S.add(h.s1); if (!h.total) { U.add(h.u0); U.add(h.u1); } }
    for (const r of t.rampas) S.add(r.s0);
    const ss = [...S].sort((a, b) => a - b), us = [...U].sort((a, b) => a - b), nuevo = () => ({ p: [], u: [] }), calle = nuevo(), acera = nuevo(), corte = Object.assign(nuevo(), { c: [] });
    for (let a = 0; a < ss.length - 1; a++) for (let b = 0; b < us.length - 1; b++) {
      const s0 = ss[a], s1 = ss[a + 1], u0 = us[b], u1 = us[b + 1], ms = (s0 + s1) / 2, mu = (u0 + u1) / 2;
      if (s1 - s0 < .01 || u1 - u0 < .01 || hueco(ms, mu)) continue;
      const alt = (s, u) => mundo.firme(s + Math.sign(ms - s) * 1e-4, u + Math.sign(mu - u) * 1e-4) - oy;   // altura vista desde dentro de la celda
      const esA = Math.abs(mu) > A, D = esA ? acera : calle;
      for (const [s, u] of [[s0, u0], [s0, u1], [s1, u0], [s1, u0], [s0, u1], [s1, u1]]) { D.p.push(X(s, u), alt(s, u), -(s - t.s)); esA ? D.u.push(u / 4, s / 4) : D.u.push((u + 7) / 14, s / 28); }
      const muro = (sa, ua, sb, ub, alto, luz) => {
        const ya = alt(sa, ua), yb = alt(sb, ub);
        for (const [s, u, y, f] of [[sa, ua, ya, 0], [sb, ub, yb, 0], [sa, ua, ya - alto, 1], [sa, ua, ya - alto, 1], [sb, ub, yb, 0], [sb, ub, yb - alto, 1]]) {
          corte.p.push(X(s, u), y, -(s - t.s)); corte.u.push((s + u) * .18, y * .18); f && luz ? corte.c.push(2.6, .62, .06) : luz ? corte.c.push(.26, .12, .07) : corte.c.push(.2, .15, .12);
        }
      };
      if (hueco(s1 + .01, mu)) muro(s1, u0, s1, u1, 13, 1); if (hueco(s0 - .01, mu)) muro(s0, u0, s0, u1, 13, 1);
      if (hueco(ms, u1 + .01)) muro(s0, u1, s1, u1, 13, 1); if (hueco(ms, u0 - .01)) muro(s0, u0, s1, u0, 13, 1);
      if (u0 === A) muro(s0, A, s1, A, .2, 0); if (u1 === -A) muro(s0, -A, s1, -A, .2, 0);
    }
    const malla = (D, mat, sombra) => {
      if (!D.p.length) return; const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(D.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(D.u, 2)); if (D.c) q.setAttribute('color', new THREE.Float32BufferAttribute(D.c, 3));
      q.computeVertexNormals(); const m = new THREE.Mesh(q, mat); m.receiveShadow = sombra; g.add(m); propios.push(q);
    };
    malla(calle, this.asfalto, true); malla(acera, this.acera, true); malla(corte, this.corte, false);
    const solar = nuevo();
    for (let s = i ? t.s : -40; s < t.s + T; s += 10) for (const k of [-1, 1]) {
      if (t.agujeros.some(h => h.total && s + 10 > h.s0 && s < h.s1)) continue;
      const q = [[s, 10], [s, 150], [s + 10, 10], [s + 10, 10], [s, 150], [s + 10, 150]]; if (k < 0) q.reverse();
      for (const [a, u] of q) { solar.p.push(X(a, u * k), mundo.base(a) + .1 - oy, -(a - t.s)); solar.u.push(u / 8, a / 8); }
    }
    malla(solar, this.solar, false);

    // --- grietas: fondo ardiendo, llamaradas, cascotes y hierros del hormigón ---
    for (const h of t.agujeros) {
      const a = h.total ? -90 : h.u0, b = h.total ? 90 : h.u1, sm = (h.s0 + h.s1) / 2, q = new THREE.PlaneGeometry(b - a, h.s1 - h.s0 + (h.total ? 50 : 0)); q.rotateX(-Math.PI / 2); propios.push(q);
      pon(q, this.lava, sm, (a + b) / 2, mundo.base(sm) - 12.5);
      const ca = Math.max(-10, h.u0), cb = Math.min(10, h.u1);
      for (let k = 0; k < (h.total ? 9 : 3); k++) { const u = entre(ca, cb), s = entre(h.s0 + 1, h.s1 - 1); arde(entre(4, 7), entre(12, 16), s, u, mundo.base(s) - 12.4); }
      for (let u = ca; u <= cb; u += 1.3) pon(uno(GEO.rocas), matPieza, h.s1 + .25, u, mundo.base(h.s1) - .25).rotation.y = R() * 6;
      if (h.total) {
        const r = t.rampas[0], p = new Piezas(); for (let u = -7; u < 7.2; u += .8) p.barra('#6b3a1e', [u, 0, 0], [u + entre(-.2, .2), entre(-.5, .1), -entre(.5, 1.5)], .04);
        const q = p.fin(); propios.push(q); pon(q, matPieza, r.s1, 0, mundo.base(r.s1) + r.h - .3);
      }
    }
    // --- losas levantadas ---
    for (const l of t.losas) {
      const L = l.s1 - l.s0, W = l.u1 - l.u0, sm = (l.s0 + l.s1) / 2, y0 = mundo.base(l.s0), y1 = mundo.base(l.s1) + l.h, q = new THREE.BoxGeometry(W, .45, Math.hypot(L, y1 - y0)), uv = q.attributes.uv; propios.push(q);
      for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * W / 14 + .1, uv.getY(k) * L / 28);
      const m = pon(q, this.asfalto, sm, (l.u0 + l.u1) / 2, (y0 + y1) / 2 - .18); m.castShadow = m.receiveShadow = true; m.rotation.order = 'YXZ'; m.rotation.set(Math.atan2(y1 - y0, L), giroCalle(sm), 0);
      for (let u = l.u0; u <= l.u1; u += .9) pon(uno(GEO.rocas), matPieza, l.s1 - .5, u, mundo.base(l.s1) + .2).scale.setScalar(1.3);
    }
    // --- edificios ---
    for (const k of [-1, 1]) {
      let s = t.s + entre(0, 3);
      while (s < t.s + T - 4) {
        const geo = uno(this.edificios), { w, h } = geo.userData, c = s + w / 2; s += w + (R() < .3 ? entre(3, 9) : .4);
        if (t.agujeros.some(a => a.total && c + w / 2 > a.s0 - 1 && c - w / 2 < a.s1 + 1)) continue;
        const u = k * entre(10.6, 12.5), y = mundo.base(c) - w * .16 - 1.5, m = pon(geo, uno(this.fachadas), c, u, y);
        m.rotation.order = 'YXZ'; m.rotation.set(0, k * Math.PI / 2 + giroCalle(c), R() < .2 ? entre(-.09, .09) : entre(-.015, .015));
        if (R() < .38) arde(entre(5, 9), entre(7, 13), c, u + k * 2, y + h * entre(.6, .85), R() < .55 ? entre(13, 20) : 0);
        if (R() < .3) arde(entre(2, 3.4), entre(3, 5), c + entre(-3, 3), u - k * .5, y + entre(4, 9));
      }
    }
    // segunda fila: tapa el vacío que queda entre edificios y al otro lado de las grietas
    for (const k of [-1, 1]) for (let s = t.s + 8; s < t.s + T; s += 21) {
      const geo = uno(this.edificios), u = k * entre(29, 34), m = pon(geo, uno(this.fachadas), s, u, mundo.base(s) - 14);
      m.rotation.order = 'YXZ'; m.rotation.set(0, k * Math.PI / 2 + giroCalle(s), entre(-.03, .03)); m.scale.set(1.35, 1.5, 1);
    }
    // --- farolas, árboles quemados y carteles ---
    for (let n = 0; n < 5; n++) {
      const k = n % 2 ? 1 : -1, s = t.s + 6 + n * 15 + entre(-3, 3), q = R(); if (hueco(s, k * 8.4) || t.agujeros.some(h => h.total && Math.abs(s - h.s0) < 14)) continue;
      const m = pon(q < .55 ? GEO.farolaPie : q < .78 ? GEO.arbol : GEO.rocas[0], matPieza, s, k * 9.2, mundo.base(s)); m.rotation.set(entre(-.22, .22), k > 0 ? Math.PI : 0, entre(-.1, .16)); m.castShadow = true;
    }
    if (i % 2 === 0) {
      const k = i % 4 ? -1 : 1, s = t.s + 20;
      if (!hueco(s, k * 9)) {
        const rz = entre(-.14, .14), q = new Piezas().barra('#3d3630', [-1.2, -3.2, 0], [-1.2, .6, 0], .12).barra('#3d3630', [1.2, -3.2, 0], [1.2, .6, 0], .12).fin(); propios.push(q);
        pon(this.geoCartel, this.carteles[(i / 2) % this.carteles.length], s, k * 8.8, mundo.base(s) + 3.1).rotation.set(0, k * -.25, rz); const m = pon(q, matPieza, s + .1, k * 8.8, mundo.base(s) + 3.1); m.rotation.set(0, k * -.25, rz);
      }
    }
    this.esc.add(g);

    // --- cosas con las que se choca: van sueltas en la escena porque se mueven ---
    for (const o of t.objs) {
      let m; const premio = o.tipo === 'tornillo' || o.tipo === 'llave';
      if (o.tipo === 'zombi') m = G.Graficos.zombi(o.id * 97 | 0);
      else if (o.tipo === 'fuego') { m = new THREE.Group(); m.add(llama(2.9, 2.5, 0, -.05, 0), llama(1.8, 1.6, .7, 0, .5), llama(1.5, 1.5, -.7, 0, .3)); fuegos.push({ x: o.x, y: o.y + 1, z: o.z, w: 2.5 }); }
      else { const v = GEO[o.tipo], geo = v[o.id * v.length | 0]; if (geo.userData.planta) { o.planta = geo.userData.planta; o.alto = geo.userData.alto; }   // se choca con lo que se ve
        m = new THREE.Mesh(geo, premio ? matPremio : matPieza); m.castShadow = true; m.receiveShadow = !premio; }
      if (o.tipo === 'escombro') {          // columna de fuego: los montones de hormigón se distinguen desde lejos
        m.add(llama(2, 6.5, 0, .5, 0), llama(1.5, 3.4, 0, .4, .1), humo(3.4, 10, 0, 4, 0)); fuegos.push({ x: o.x, y: o.y + 2, z: o.z, w: 3 });
      } else if (o.arde && o.m > 900) {
        const b = o.tipo === 'bus'; m.add(llama(b ? 4.5 : 2.6, b ? 4.6 : 3.2, 0, b ? 1.8 : .7, b ? -2 : -1.1)); if (b) m.add(llama(3.5, 4, 0, 1.6, 2.6));
        m.add(humo(b ? 9 : 5, b ? 18 : 11, 0, 2, b ? 0 : -1)); fuegos.push({ x: o.x, y: o.y + 2, z: o.z, w: b ? 5 : 3 });
      }
      m.position.set(o.x, o.y, o.z); m.userData.inc = new THREE.Quaternion().setFromUnitVectors(ARRIBA, _v.set(0, 1, -mundo.pendiente(o.s)).normalize());
      o.malla = m; this.orientar(o); this.esc.add(m);
    }
    this.tramos.set(i, { g, propios, cosas: t.objs, fuegos });
  }
  orientar(o) { if (o.tipo === 'zombi') o.malla.rotation.y = o.rot; else o.malla.quaternion.copy(o.malla.userData.inc).multiply(_q.setFromAxisAngle(ARRIBA, o.rot)); }
  quitar(i) {
    const t = this.tramos.get(i); if (!t) return; this.esc.remove(t.g); for (const p of t.propios) p.dispose();
    for (const o of t.cosas) if (o.malla) { this.esc.remove(o.malla); o.malla = null; }
    this.tramos.delete(i);
  }
  // Mantiene la ciudad alrededor del coche; como mucho un tramo por fotograma para no dar tirones.
  actualizar(mundo, s, todo) {
    const i = Math.max(0, Math.floor(s / T)), N = 5;
    for (const k of [...this.tramos.keys()]) if (k < i - 1 || k > i + N) this.quitar(k);
    for (let k = Math.max(0, i - 1); k <= i + N; k++) if (!this.tramos.has(k)) { this.crear(mundo, k); if (!todo) break; }
  }
  vaciar() { for (const k of [...this.tramos.keys()]) this.quitar(k); }
  fuegosCerca(z, n) {
    const l = []; for (const t of this.tramos.values()) for (const f of t.fuegos) { const d = z - f.z; if (d > 75 || d < -8) continue; l.push([Math.abs(d - 14), f]); }
    return l.sort((a, b) => a[0] - b[0]).slice(0, n).map(q => q[1]);
  }
}
G.Ciudad = Ciudad;
})(window);
