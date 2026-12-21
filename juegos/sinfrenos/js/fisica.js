// FÍSICA: sólido rígido de 1.200 kg con 4 suspensiones, neumáticos con agarre limitado y aire.
// No hay frenos: tira la gravedad (y, si se compra la mejora, un empujoncito del motor).
(function (G) {
'use strict';
const THREE = G.THREE, Mundo = G.Mundo;
const V = () => new THREE.Vector3();
const C = {
  masa: 1200, g: 9.81,
  inercia: [1750, 1950, 520],        // cabeceo, guiñada, balanceo (kg·m²)
  largoMuelle: .35, radio: .32, k: 20000, amort: 2300,
  agarre: 1.4, rodadura: .012, aire: 1.4,
  salto: 5.2,                        // m/s que dan los muelles al saltar
  golpeMortal: 11.5,                 // m/s perdidos de golpe = siniestro total
  // lo que da cada nivel de mejora
  mejora: { motor: .6, chapa: .08, ruedas: .04, muelles: .22, iman: 1 },
  // alas: altura mínima (m) para abrirlas, parte del peso que sujetan, m/s de caída a los que tienden y empuje lateral (m/s²)
  alas: { altura: .8, sujeta: .62, caida: 2.3, lado: 7 },
};
const RUEDAS = [[-.74, -.05, -1.28], [.74, -.05, -1.28], [-.74, -.05, 1.25], [.74, -.05, 1.25]];
const CASCO = [[-.84, -.24, -2.05], [.84, -.24, -2.05], [-.84, -.24, 2.05], [.84, -.24, 2.05], [-.84, .25, -2.05], [.84, .25, -2.05], [-.84, .25, 2.05], [.84, .25, 2.05], [-.6, .86, -.3], [.6, .86, -.3], [-.6, .86, .8], [.6, .86, .8]];
const a = V(), b = V(), c = V(), n = V(), p = V(), r = V(), vp = V(), F = V(), T = V(), ad = V(), de = V(), ar = V(), q = new THREE.Quaternion();
const lim = (x, m) => Math.max(-m, Math.min(m, x));

// Silueta de cada objeto vista desde arriba (polígono convexo, en metros). Si el dibujo no da una más exacta, es su caja.
function planta(o) { return o.planta || (o.planta = [[-o.hx, -o.hz], [o.hx, -o.hz], [o.hx, o.hz], [-o.hx, o.hz]]); }
function dentro(o, dx, dz, margen) {
  const co = Math.cos(o.rot), se = Math.sin(o.rot), x = dx * co - dz * se, z = dx * se + dz * co, P = planta(o);
  for (let i = 0; i < P.length; i++) { const [x1, z1] = P[i], [x2, z2] = P[(i + 1) % P.length], ex = x2 - x1, ez = z2 - z1, l = Math.hypot(ex, ez); if (l > .001 && (ex * (z - z1) - ez * (x - x1)) / l < -margen) return false; }
  return true;
}

class Coche {
  constructor(mundo, { mejoras = {}, alas = false } = {}) {
    this.mej = Object.assign({ motor: 0, chapa: 0, ruedas: 0, muelles: 0, iman: 0 }, mejoras); this.conAlas = alas; this.abiertas = false; this.planeo = 0;
    this.mundo = mundo; this.pos = V(); this.vel = V(); this.w = V(); this.rot = new THREE.Quaternion();
    this.ruedas = RUEDAS.map(d => ({ d: new THREE.Vector3(...d), comp: 0, toca: false, desliza: 0, giro: 0 }));
    this.casco = CASCO.map(d => new THREE.Vector3(...d));
    this.ev = []; this.vida = 100; this.roto = false; this.dir = 0; this.enAire = 0; this.desdeSalto = 9; this.suelo = 1;
    this.volcado = 0; this.parado = 0; this.roce = 0; this.motivo = ''; this.s = 0; this.u = 0; this.t = 0; this.quemando = 0;
    const s0 = 4; this.pos.set(mundo.centro(s0), mundo.alturaSU(s0, 0) + .6, -s0);
    this.rot.setFromAxisAngle(a.set(1, 0, 0), -Math.atan(mundo.pendiente(s0)));
    this.vel.set(0, -1.5, -12);
  }
  // aplica al giro el inverso de la inercia (en ejes del coche)
  invI(v) { q.copy(this.rot).conjugate(); v.applyQuaternion(q); v.x /= C.inercia[0]; v.y /= C.inercia[1]; v.z /= C.inercia[2]; return v.applyQuaternion(this.rot); }
  velEn(r, out) { return out.copy(this.w).cross(r).add(this.vel); }
  impulso(r, J) { this.vel.addScaledVector(J, 1 / C.masa); this.w.add(this.invI(b.copy(r).cross(J))); }
  masaEf(r, n) { const x = this.invI(b.copy(r).cross(n)).cross(r); return 1 / (1 / C.masa + x.dot(n)); }

  danar(dv, motivo) {
    if (dv < 1.6) return;
    this.ev.push({ t: 'golpe', dv });
    if (this.roto) return;
    const n = this.mej.chapa * C.mejora.chapa; this.vida -= dv > C.golpeMortal * (1 + n * .6) ? 200 : (dv - 1) * 7 * (1 - n);
    if (this.vida <= 0) this.morir(motivo);
  }
  morir(motivo) { if (this.roto) return; this.vida = 0; this.roto = true; this.motivo = motivo; this.ev.push({ t: 'fin', motivo }); }

  // choque contra una pared fija (grieta, losa o fachada); n apunta hacia fuera
  pared(r, n, pen, motivo, roce) {
    this.velEn(r, vp); const vn = vp.dot(n);
    this.pos.addScaledVector(n, Math.min(pen, .12));
    if (vn >= 0) return;
    const J = -vn * 1.15 * this.masaEf(r, n);
    F.copy(vp).addScaledVector(n, -vn); const vt = F.length();
    if (vt > .1) F.multiplyScalar(-Math.min(roce * J, vt * C.masa * .25) / vt); else F.set(0, 0, 0);
    F.addScaledVector(n, J); c.copy(r); this.impulso(c, F);
    if (vt > 4) { this.roce = 1; this.ev.push({ t: 'chispas', x: this.pos.x + r.x, y: this.pos.y + r.y, z: this.pos.z + r.z }); }
    this.danar(J / C.masa * (motivo === 'muro' ? .7 : 1), motivo);
  }

  paso(dt, ent) {
    const m = this.mundo; this.t += dt; this.desdeSalto += dt; this.roce = Math.max(0, this.roce - dt * 6);
    ad.set(0, 0, -1).applyQuaternion(this.rot); de.set(1, 0, 0).applyQuaternion(this.rot); ar.set(0, 1, 0).applyQuaternion(this.rot);
    const s = this.s = -this.pos.z, u = this.u = this.pos.x - m.centro(s), v = this.vel.length();

    // --- volante: las teclas mandan; sin teclas, sigue la calle suavemente ---
    const rumbo = Math.atan2(-ad.x, -ad.z), calle = Math.atan(-m.curva(s + v * .35));
    let err = calle - rumbo; err = Math.atan2(Math.sin(err), Math.cos(err));
    const goma = 1 + this.mej.ruedas * C.mejora.ruedas, tope = Math.min(.5, 2.53 * 11.5 * goma / (v * v + 12) + .05);
    let obj = lim(err * 1.6 - (this.w.y + v * (m.curva(s + 2) - m.curva(s)) / 2) * .14, tope);
    if (ent.giro) { const izq = -ent.giro; obj = izq * tope; const libre = Mundo.MURO - 1 - u * ent.giro;   // sitio hasta la fachada de ese lado
      if (err * izq < -Math.min(.32, Math.max(.02, libre * .09))) obj = lim(err * 1.6, tope); }   // no deja cruzarse más de ~18º
    if (this.roto) obj = .2;
    this.dir += lim(obj - this.dir, 1.6 * dt);

    F.set(0, -C.masa * C.g, 0).addScaledVector(this.vel, -C.aire * v); T.set(0, 0, 0);

    // --- ruedas ---
    let tocan = 0;
    const L = C.largoMuelle + C.radio;
    for (let i = 0; i < 4; i++) {
      const R = this.ruedas[i];
      r.copy(R.d).applyQuaternion(this.rot); p.copy(this.pos).add(r).addScaledVector(ar, -L);
      const h = this.apoyo(p.x, p.y, p.z), comp = h - p.y;
      R.toca = comp > 0 && comp < .85 && ar.y > .2; R.comp = R.toca ? Math.min(comp, .34) : Math.max(0, R.comp - dt * 2);
      if (!R.toca) { R.desliza = 0; R.giro += (R.vg || 0) * dt; continue; }
      tocan++;
      this.normal(p, n); this.velEn(r, vp);
      let N = C.k * comp - C.amort * vp.dot(n); if (comp > .27) N += 110000 * (comp - .27);
      N = Math.max(0, Math.min(38000, N));
      F.addScaledVector(n, N); T.add(a.copy(r).cross(b.copy(n).multiplyScalar(N)));
      // neumático
      a.copy(ad); if (i < 2) a.applyAxisAngle(ar, this.dir);
      a.addScaledVector(n, -a.dot(n)).normalize(); c.copy(a).cross(n);
      const vl = vp.dot(a), vt = vp.dot(c), alfa = Math.atan2(vt, Math.abs(vl) + 1);
      const max = C.agarre * goma * N * (i < 2 ? 1 : 1.15), lat = -max * Math.sin(1.45 * Math.atan(8 * alfa)), lon = -C.rodadura * N * lim(vl, 1);
      R.desliza = Math.abs(alfa) > .16 && N > 500 ? Math.min(1, Math.abs(vt) / 7) : 0;
      R.vg = vl / C.radio; R.giro += R.vg * dt;
      a.multiplyScalar(lon).addScaledVector(c, lat); F.add(a);
      r.addScaledVector(ar, -L * .45); T.add(b.copy(r).cross(a));            // centro de balanceo: evita volcar por girar
    }
    if (tocan) { if (this.enAire > .45) this.ev.push({ t: 'aterriza', aire: this.enAire, fuerza: -this.vel.y }); this.enAire = 0; } else this.enAire += dt;
    this.suelo = tocan;

    // --- motor: ayuda a coger velocidad, casi nada cuando ya se va rápido ---
    if (this.mej.motor && tocan > 1 && !this.roto) F.addScaledVector(ad, C.masa * C.mejora.motor * this.mej.motor * Math.max(0, 1 - v / 33));
    // --- alas: abiertas solo mientras se mantiene pulsado saltar en el aire (ent.planear); al soltar o tocar el suelo se pliegan ---
    const pend = m.pendiente(s), alto = this.pos.y - m.base(s) - .55;
    // sobre una grieta en llamas el aire caliente sube: con las alas abiertas casi no se cae
    const hueco = this.conAlas && !tocan ? m.agujero(s, u) : null, calor = !!(hueco && hueco.total && alto > -1);
    if (tocan || this.roto || !ent.planear) this.abiertas = false;
    else if (this.conAlas && !this.abiertas && (calor || this.enAire > .1 && alto > C.alas.altura)) { this.abiertas = true; this.ev.push({ t: 'alas' }); }
    this.planeo += lim((this.abiertas ? 1 : 0) - this.planeo, dt * 4);
    if (this.abiertas) {
      // velocidad de caída respecto a la cuesta: subiendo no ayudan, bajando sujetan parte del peso y frenan la caída
      const cae = -(this.vel.y - pend * this.vel.z), k = this.planeo * Math.max(0, Math.min(1, (cae + 2) / 3));
      F.y += C.masa * (calor && cae > -.5 ? C.g + (cae + .5) * 9 : k * (C.g * C.alas.sujeta + Math.max(0, cae - C.alas.caida) * 4));
      // planeando se gira inclinándose; sin tocar nada, sigue la calle
      const lat = this.vel.x + this.vel.z * m.curva(s + v * .1);
      F.x += C.masa * this.planeo * lim((ent.giro * 8 - lat) * 3, C.alas.lado);
    }
    // --- salto: los muelles empujan la carrocería ---
    if (ent.salto && !this.roto && this.desdeSalto > .5 && (tocan >= 2 || this.enAire < .1)) {
      this.vel.y += C.salto + this.mej.muelles * C.mejora.muelles; this.desdeSalto = 0; this.w.multiplyScalar(.4); this.ev.push({ t: 'salto' });
    }
    // --- barra estabilizadora: resiste el balanceo mientras no esté ya volcado ---
    if (tocan && ar.y > .35) {
      n.set(0, 1, -m.pendiente(s)).normalize(); a.copy(ar).cross(n); const bal = a.dot(ad);
      T.addScaledVector(ad, 9000 * bal - 1500 * this.w.dot(ad));
    }
    // --- las ruedas de atrás tiran del coche hacia donde va: evita los trompos ---
    if (tocan > 1 && !this.roto && v > 2) {
      const haciaV = Math.atan2(-this.vel.x, -this.vel.z); let der = haciaV - rumbo; der = Math.atan2(Math.sin(der), Math.cos(der));
      if (Math.abs(der) > .1) T.y += C.inercia[1] * (14 * (der - Math.sign(der) * .1) - 2.5 * this.w.y);
    }
    // --- en el aire: el conductor compensa un poco para caer recto ---
    if (!tocan && !this.roto) {
      n.set(ent.giro * .4 * this.planeo, 1, m.pendiente(s) * -1).normalize(); a.copy(ar).cross(n);
      T.addScaledVector(a, C.masa * 4.2); T.addScaledVector(this.w, -C.masa * 1.5);
      T.y += (err * 1.6 - ent.giro * .9) * C.masa;
    }

    this.vel.addScaledVector(F, dt / C.masa); this.w.add(this.invI(T).multiplyScalar(dt));
    this.w.multiplyScalar(1 - .25 * dt); const wl = this.w.length(); if (wl > 9) this.w.multiplyScalar(9 / wl);
    this.pos.addScaledVector(this.vel, dt);
    q.set(this.w.x * dt / 2, this.w.y * dt / 2, this.w.z * dt / 2, 0).multiply(this.rot);
    this.rot.set(this.rot.x + q.x, this.rot.y + q.y, this.rot.z + q.z, this.rot.w + q.w).normalize();

    this.chocarCasco(dt); this.chocarObjetos(dt);

    // --- finales que no son un golpe ---
    if (this.roto) return;
    if (this.pos.y < m.base(-this.pos.z) - 5.5) this.morir('grieta');
    this.volcado = ar.y < .25 && this.casco.length ? this.volcado + dt : 0; if (this.volcado > 1.3) this.morir('volcado');
    this.parado = v < 1.6 ? this.parado + dt : 0; if (this.parado > 1.3) this.morir('zombis');
  }

  // suelo o techo de algún objeto sobre el que hemos caído
  apoyo(x, y, z) {
    let h = this.mundo.altura(x, z);
    for (const o of this.cerca()) {
      if (!o.vivo || o.m < 100 || y < o.y + o.alto - .45) continue;
      const dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > 30) continue;
      if (dentro(o, dx, dz, 0)) h = Math.max(h, o.y + o.alto);
    }
    return h;
  }
  cerca() {
    const i = Math.max(0, Math.floor(-this.pos.z / Mundo.TRAMO));
    if (this._ci !== i) {
      this._ci = i; this._c = [];
      for (let k = Math.max(0, i - 1); k <= i + 1; k++) for (const o of this.mundo.tramo(k).objs) this._c.push(o);
    }
    return this._c;
  }
  normal(p, n) {
    const m = this.mundo, e = .3, h = m.altura(p.x, p.z);
    const d = (x, z, signo) => { const k = (m.altura(x, z) - h) * signo; return Math.abs(k) > .35 ? null : k / e; };
    let gx = d(p.x + e, p.z, 1); if (gx === null) gx = d(p.x - e, p.z, -1) || 0;
    let gz = d(p.x, p.z + e, 1); if (gz === null) gz = d(p.x, p.z - e, -1) || 0;
    return n.set(-gx, 1, -gz).normalize();
  }

  chocarCasco(dt) {
    const m = this.mundo;
    for (const d of this.casco) {
      r.copy(d).applyQuaternion(this.rot); p.copy(this.pos).add(r);
      const s = -p.z, u = p.x - m.centro(s);
      if (Math.abs(u) > Mundo.MURO) {
        const sg = Math.sign(u); n.set(-sg, 0, -sg * m.curva(s)).normalize();
        this.pared(r, n, Math.abs(u) - Mundo.MURO, 'muro', .25); r.copy(d).applyQuaternion(this.rot);
      }
      const h = m.alturaSU(s, u), pen = h - p.y; if (pen <= 0) continue;
      if (pen > .5) {                                  // escalón grande: es una pared
        let mejor = null; n.set(0, 0, 0);
        for (const [ds, du] of [[-.7, 0], [0, -.7], [0, .7], [.7, 0], [-1.6, 0]]) if (m.alturaSU(s + ds, u + du) < p.y + .25) { mejor = [ds, du]; break; }
        if (!mejor) { this.pos.y += Math.min(pen, .05); if (this.vel.y < 0) this.vel.y *= .5; continue; }
        n.set(mejor[1], 0, -mejor[0]).normalize();
        this.pared(r, n, .1, 'grieta', .3); continue;
      }
      this.normal(p, n); this.velEn(r, vp); const vn = vp.dot(n);
      let N = 45000 * pen - 2500 * vn; N = Math.max(0, Math.min(90000, N)) * dt;
      a.copy(vp).addScaledVector(n, -vn); const vt = a.length();
      a.multiplyScalar(vt > .05 ? -Math.min(.4 * N, vt * 150) / vt : 0).addScaledVector(n, N); c.copy(r); this.impulso(c, a);
      if (vt > 5 && Math.random() < .12) this.ev.push({ t: 'chispas', x: p.x, y: p.y, z: p.z });
      if (vt > 3) this.roce = Math.max(this.roce, .7);
    }
  }

  chocarObjetos(dt) {
    // ejes del coche en planta
    ad.set(0, 0, -1).applyQuaternion(this.rot); const l = Math.hypot(ad.x, ad.z) || 1, fx = ad.x / l, fz = ad.z / l, rx = -fz, rz = fx;
    const bajo = this.pos.y - .52, alto = this.pos.y + .85; let quema = false;
    for (const o of this.cerca()) {
      if (!o.vivo) continue;
      const dx = o.x - this.pos.x, dz = o.z - this.pos.z; if (dx * dx + dz * dz > 60) continue;
      if (o.tipo === 'tornillo' && this.mej.iman && !this.roto) {       // el imán tira de los tornillos hacia el coche
        const dy = o.y + .4 - this.pos.y, l3 = Math.hypot(dx, dy, dz) || 1;
        if (l3 < 1.5 + this.mej.iman * C.mejora.iman) { const k = Math.min(1, (this.vel.length() + 14) * dt / l3); o.x -= dx * k; o.y -= dy * k; o.z -= dz * k; }
      }
      if (bajo > o.y + o.alto - .12 || alto < o.y) continue;
      const co = Math.cos(o.rot), se = Math.sin(o.rot), P = planta(o), W = P.map(([x, z]) => [co * x + se * z, co * z - se * x]);   // silueta girada
      let mejor = 1e9, nx = 0, nz = 0, fuera = false;
      const eje = (ex, ez) => {
        const D = dx * ex + dz * ez; let lo = 1e9, hi = -1e9; for (const [x, z] of W) { const q = x * ex + z * ez; if (q < lo) lo = q; if (q > hi) hi = q; }
        const A = .86 * Math.abs(rx * ex + rz * ez) + 2.08 * Math.abs(fx * ex + fz * ez);
        const delante = A - (D + lo), detras = D + hi + A, k = Math.min(delante, detras); if (k <= 0) { fuera = true; return; }
        if (k < mejor) { mejor = k; const g = delante < detras ? -1 : 1; nx = ex * g; nz = ez * g; }   // n: del objeto hacia el coche
      };
      eje(rx, rz); if (!fuera) eje(fx, fz); for (let i = 0; i < W.length && !fuera; i++) { const [x1, z1] = W[i], [x2, z2] = W[(i + 1) % W.length], lg = Math.hypot(x2 - x1, z2 - z1); if (lg > .01) eje((z2 - z1) / lg, (x1 - x2) / lg); }
      if (fuera) continue;
      const K = Mundo.TIPOS[o.tipo];
      if (K.suelo) { quema = true; continue; }
      if (K.premio) { if (!this.roto) { o.vivo = false; if (o.tipo === 'llave') this.vida = Math.min(100, this.vida + 35); this.ev.push({ t: 'premio', o }); } continue; }
      if (K.ligero) {
        // cantidad de movimiento: cada cosa que arrollas te roba un poco de velocidad
        o.vivo = false; const k = C.masa / (C.masa + o.m), antes = this.vel.length();
        const av = { x: this.vel.x, y: this.vel.y, z: this.vel.z }; this.vel.x *= k; this.vel.z *= k;
        this.ev.push({ t: K.zombi ? 'zombi' : 'ligero', o, v: av, lado: dx * rx + dz * rz });
        if (K.explota) { this.vel.y += 3.6; this.w.x += (Math.random() - .5) * 2; this.w.z += (Math.random() - .5) * 2.4; this.ev.push({ t: 'explosion', x: o.x, y: o.y + .5, z: o.z }); this.vida -= 16; if (this.vida <= 0) this.morir('explosion'); }
        else if (!K.zombi && antes > 8) this.ev.push({ t: 'toque', dv: 1 });
        continue;
      }
      // objeto pesado: impulso real entre dos masas
      let cx = 0, cz = 0, N = 0;
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const x = this.pos.x + rx * .86 * i + fx * 2.08 * j, z = this.pos.z + rz * .86 * i + fz * 2.08 * j;
        if (dentro(o, x - o.x, z - o.z, .06)) { cx += x; cz += z; N++; }
      }
      for (const [px, pz] of W) {
        const x = o.x + px, z = o.z + pz, ex = x - this.pos.x, ez = z - this.pos.z;
        if (Math.abs(ex * rx + ez * rz) < .92 && Math.abs(ex * fx + ez * fz) < 2.14) { cx += x; cz += z; N++; }
      }
      if (N) { cx /= N; cz /= N; } else { cx = this.pos.x - nx * .9; cz = this.pos.z - nz * .9; }
      r.set(cx - this.pos.x, -.1, cz - this.pos.z); n.set(nx, 0, nz); this.velEn(r, vp);
      const ox = cx - o.x, oz = cz - o.z, vox = o.vx + o.vr * oz, voz = o.vz - o.vr * ox;
      const vn = (vp.x - vox) * nx + (vp.z - voz) * nz, Mt = C.masa + o.m;
      this.pos.x += nx * mejor * o.m / Mt; this.pos.z += nz * mejor * o.m / Mt;
      o.x -= nx * mejor * C.masa / Mt; o.z -= nz * mejor * C.masa / Mt;
      if (vn >= 0) continue;
      const Io = o.m * (o.hx * o.hx + o.hz * o.hz) / 3, br = oz * nx - ox * nz;
      const J = -1.2 * vn / (1 / this.masaEf(r, n) + 1 / o.m + br * br / Io);
      a.set(nx * J, J * .06, nz * J); c.copy(r); this.impulso(c, a);
      o.vx -= nx * J / o.m; o.vz -= nz * J / o.m; o.vr -= br * J / Io; o.mueve = true;
      this.ev.push({ t: 'chispas', x: cx, y: this.pos.y, z: cz, n: 10 });
      this.danar(J / C.masa, o.tipo);
    }
    if (quema) { this.quemando = .3; if (!this.roto) { this.vida -= 14 * dt; if (this.vida <= 0) this.morir('fuego'); } } else this.quemando = Math.max(0, this.quemando - dt);
  }
}

// Objetos pesados que hemos empujado: resbalan, giran y pueden caer a una grieta.
function moverObjetos(mundo, lista, dt) {
  for (const o of lista) {
    if (!o.mueve || !o.vivo) continue;
    const v = Math.hypot(o.vx, o.vz), f = Math.min(1, 6 * dt / (v + .01));
    o.vx -= o.vx * f; o.vz -= o.vz * f; o.vr *= 1 - Math.min(1, 2.2 * dt); o.x += o.vx * dt; o.z += o.vz * dt; o.rot += o.vr * dt;
    const u = o.x - mundo.centro(-o.z), mx = Mundo.MURO - .6; if (Math.abs(u) > mx) { o.x -= u - Math.sign(u) * mx; o.vx *= -.3; }
    const h = mundo.altura(o.x, o.z);
    if (o.y > h + .05) { o.vy -= 9.81 * dt; o.y = Math.max(h, o.y + o.vy * dt); } else { o.y = h; o.vy = 0; if (v < .05 && Math.abs(o.vr) < .05) o.mueve = false; }
  }
}
Object.assign(Coche, { C, RUEDAS, moverObjetos });
G.Coche = Coche;
if (typeof module !== 'undefined') module.exports = Coche;
})(typeof window !== 'undefined' ? window : globalThis);
