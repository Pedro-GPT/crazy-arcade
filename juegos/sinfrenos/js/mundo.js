// MUNDO: la cuesta infinita. Solo datos y alturas, sin dibujar nada (se puede probar en Node).
// Coordenadas: s = metros cuesta abajo (s = -z), u = metros desde el centro de la calle (u = x - centro(s)).
(function (G) {
'use strict';
const ANCHO = 7;      // media calzada
const MURO = 9.5;     // fachadas
const TRAMO = 80;     // metros por tramo
const FONDO = 14;     // profundidad de las grietas

// Tipos de objeto: medio ancho, medio largo, alto, masa (kg)
const TIPOS = {
  coche:    { hx: .9,  hz: 2.1, alto: 1.35, m: 1100 },
  furgon:   { hx: 1.1, hz: 2.7, alto: 2.3,  m: 2200 },
  bus:      { hx: 1.3, hz: 5.2, alto: 2.9,  m: 7000 },
  hormigon: { hx: 1.6, hz: .35, alto: .8,   m: 2500 },
  farola:   { hx: 4.6, hz: .16, alto: .36,  m: 400 },
  escombro: { hx: 1.3, hz: 1.2, alto: 1.1,  m: 3000 },
  bidon:    { hx: .3,  hz: .3,  alto: .9,   m: 25, ligero: true },
  rojo:     { hx: .3,  hz: .3,  alto: .9,   m: 30, ligero: true, explota: true },
  cono:     { hx: .2,  hz: .2,  alto: .6,   m: 3,  ligero: true },
  caja:     { hx: .45, hz: .45, alto: .8,   m: 20, ligero: true },
  neumatico:{ hx: .45, hz: .45, alto: .8,   m: 35, ligero: true },
  valla:    { hx: 1.1, hz: .15, alto: 1,    m: 18, ligero: true },
  zombi:    { hx: .32, hz: .32, alto: 1.75, m: 70, ligero: true, zombi: true },
  fuego:    { hx: 1.2, hz: 1.2, alto: .8,   m: 0,  suelo: true },
  tornillo: { hx: .9,  hz: .9,  alto: 1.4,  m: 0,  premio: true },
  llave:    { hx: 1,   hz: 1,   alto: 1.6,  m: 0,  premio: true },
};

function azar(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const suave = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

class Mundo {
  constructor(semilla) {
    this.sem = semilla >>> 0;
    this.tramos = new Map();
    this.ultimo = null;
  }
  centro(s) { return s <= 0 ? 0 : suave(s / 350) * (22 * Math.sin(s / 170) + 8 * Math.sin(s / 73 + 1)); }
  curva(s) { return (this.centro(s + .5) - this.centro(s - .5)); }        // dx/ds
  // La pendiente crece del 15 % al 25 %: por eso el coche corre cada vez más.
  base(s) {
    if (s < 0) return 1.575 - .15 * s;
    return -(.15 * s + .10 * (s + 2500 * Math.exp(-s / 2500) - 2500)) + 1.575 * Math.cos(s / 45);
  }
  pendiente(s) { return (this.base(s - .5) - this.base(s + .5)); }

  tramo(i) {
    let t = this.tramos.get(i);
    if (!t) {
      // se generan en orden: cada tramo necesita saber cómo acabó el anterior
      const previo = i > 0 ? (this.tramos.get(i - 1) || this.tramo(i - 1)) : null;
      t = this.crear(i, previo);
      this.tramos.set(i, t);
      this.tramos.delete(i - 14);
    }
    return t;
  }
  rasgos(s) { return this.tramo(Math.max(0, Math.floor(s / TRAMO))); }

  agujero(s, u) {
    const a = this.rasgos(s).agujeros;
    for (let k = 0; k < a.length; k++) { const h = a[k]; if (s > h.s0 && s < h.s1 && u > h.u0 && u < h.u1) return h; }
    return null;
  }
  // altura del suelo sin contar agujeros (lo usa también el dibujo)
  firme(s, u) {
    let y = this.base(s) + .02 * Math.sin(s * 1.1 + u * .7) * Math.sin(u * 1.3 + s * .2);
    if (Math.abs(u) > ANCHO) y += .16;
    const t = this.rasgos(s);
    for (const r of t.rampas) if (s >= r.s0 && s <= r.s1) y += r.h * Math.pow((s - r.s0) / (r.s1 - r.s0), 1.6);
    return y;
  }
  alturaSU(s, u) {
    let y = this.agujero(s, u) ? this.base(s) - FONDO : this.firme(s, u);
    for (const l of this.rasgos(s).losas)
      if (s >= l.s0 && s <= l.s1 && u >= l.u0 && u <= l.u1) y = Math.max(y, this.base(s) + .05 + l.h * (s - l.s0) / (l.s1 - l.s0));
    return y;
  }
  altura(x, z) { const s = -z; return this.alturaSU(s, x - this.centro(s)); }

  camino(s) { const t = this.rasgos(s), k = s / TRAMO - t.i; return t.p0 + (t.p1 - t.p0) * suave(k); }

  crear(i, previo) {
    const R = azar(this.sem + i * 7919), S = i * TRAMO, d = Math.min(1, i / 35);
    const entre = (a, b) => a + R() * (b - a);
    const t = { i, s: S, agujeros: [], rampas: [], losas: [], objs: [], tipo: '', p0: previo ? previo.p1 : 0, p1: 0 };
    const tope = 5.2, giro = 3.5 + 3 * d;
    t.p1 = i < 2 ? 0 : Math.max(-tope, Math.min(tope, t.p0 + entre(-giro, giro)));
    const camino = s => t.p0 + (t.p1 - t.p0) * suave((s - S) / TRAMO);

    const vuela = previo && (previo.tipo === 'grieta' || previo.tipo === 'losas');
    const bolsa = [['coches', 3], ['horda', 2.2], ['socavon', 1.6], ['bus', 1.6], ['bidones', 1.8], ['grieta', vuela ? 0 : 3.4], ['saltar', vuela ? 0 : 1.8], ['losas', vuela ? 0 : 2]];
    if (i === 0) t.tipo = 'inicio';
    else if (i === 1) t.tipo = 'horda';
    else if (i === 2) t.tipo = 'grieta';               // el primer gran salto llega pronto
    else {
      let total = 0; for (const b of bolsa) if (b[0] !== previo.tipo) total += b[1];
      let r = R() * total;
      for (const b of bolsa) { if (b[0] === previo.tipo) continue; r -= b[1]; if (r <= 0) { t.tipo = b[0]; break; } }
    }
    const s0 = S + (vuela ? 26 : 5), s1 = S + TRAMO - 4;

    const pon = (tipo, s, u, rot, extra) => {
      const T = TIPOS[tipo];
      const o = Object.assign({ tipo, s, u, rot: rot || 0, hx: T.hx, hz: T.hz, alto: T.alto, m: T.m, vivo: true, vx: 0, vy: 0, vz: 0, vr: 0, eleva: 0, id: R() }, extra);
      o.z = -s; o.x = u + this.centro(s); o.y = this.alturaSU(s, u);
      t.objs.push(o); return o;
    };
    // cuánto ocupa a lo ancho / a lo largo según cómo esté girado
    const ext = (T, rot) => { const c = Math.abs(Math.cos(rot)), n = Math.abs(Math.sin(rot)); return [T.hx * c + T.hz * n, T.hx * n + T.hz * c]; };
    // coloca un obstáculo duro SIN tapar nunca el camino bueno
    const duro = (tipo, a, b, rotMax, holgura) => {
      const T = TIPOS[tipo];
      for (let k = 0; k < 14; k++) {
        const s = entre(a, b), rot = entre(-rotMax, rotMax), [eu, es] = ext(T, rot), u = entre(-ANCHO + eu * .6, ANCHO - eu * .6);
        let mal = Math.abs(u - camino(s)) < eu + holgura || Math.abs(u - camino(s - es)) < eu + holgura || Math.abs(u - camino(s + es)) < eu + holgura;
        for (const g of t.agujeros) if (s + es > g.s0 - 1 && s - es < g.s1 + 1 && u + eu > g.u0 && u - eu < g.u1) mal = true;
        for (const g of t.losas) if (s + es > g.s0 - 14 && s - es < g.s1 + 1 && u + eu > g.u0 - .5 && u - eu < g.u1 + .5) mal = true;
        for (const o of t.objs) if (o.m > 100 && Math.abs(o.s - s) < es + 3.5 && Math.abs(o.u - u) < eu + 1.6) mal = true;
        if (!mal) return pon(tipo, s, u, rot, { arde: R() < .45 });
      }
      return null;
    };
    const zombis = (n, a, b) => { for (let k = 0; k < n; k++) { const s = entre(a, b), u = entre(-8.6, 8.6); if (!this.enAgujero(t, s, u)) pon('zombi', s, u, entre(-3, 3), { ritmo: entre(.5, 1.4) }); } };
    const tornillos = (n, a, paso, alto) => { for (let k = 0; k < n; k++) { const s = a + k * paso; pon('tornillo', s, camino(s), 0, { eleva: alto ? alto(k / Math.max(1, n - 1)) : .7 }); } };
    const holg = 2.3 - .6 * d;

    switch (t.tipo) {
      case 'inicio':
        for (const [s, u] of [[30, -5.6], [46, 5.4], [64, -5.8]]) pon('coche', s, u, entre(-.5, .5), { arde: true });
        tornillos(4, 40, 6);
        zombis(3, 50, 76);
        break;
      case 'coches': {
        const n = 4 + Math.round(5 * d);
        for (let k = 0; k < n; k++) duro(R() < .62 ? 'coche' : R() < .5 ? 'furgon' : 'escombro', s0 + 4, s1, 1.5, holg);
        tornillos(5, s0 + 10, 8); zombis(2 + 3 * d, s0, s1);
        break;
      }
      case 'horda':
        zombis(i === 1 ? 8 : 12 + 8 * d, s0 + 5, s1);
        if (i > 1) { duro('coche', s0 + 10, s1, 1.5, holg); duro('escombro', s0 + 10, s1, 1, holg); }
        tornillos(3, s0 + 25, 8);
        break;
      case 'grieta': {
        const largo = i === 2 ? 7 : entre(8, 11 + 8 * d), a = S + 34, lr = 10;
        t.rampas.push({ s0: a - lr, s1: a, h: entre(1.1, 1.5) });
        t.agujeros.push({ s0: a, s1: a + largo, u0: -30, u1: 30, total: true });
        tornillos(5, a - 2, (largo + 8) / 4, k => 1.9 + 5 * k * (1 - k));
        zombis(5 * d + 2, a + largo + 8, s1);
        break;
      }
      case 'socavon': {
        const n = 2 + (R() < d ? 1 : 0), paso = (s1 - s0 - 4) / n;
        for (let k = 0; k < n; k++) {
          const a = s0 + 4 + k * paso, l = entre(7, 12), m1 = Math.min(camino(a - 3), camino(a + l + 3)), m2 = Math.max(camino(a - 3), camino(a + l + 3));
          const izq = m1 + 7 > 7 - m2;                  // se hunde el lado con más sitio
          const u0 = izq ? -8.6 : m2 + holg, u1 = izq ? m1 - holg : 8.6;
          if (u1 - u0 > 2) t.agujeros.push({ s0: a, s1: a + l, u0, u1 });
        }
        tornillos(6, s0 + 8, 8); zombis(3, s0, s1); duro('coche', s0, s1, 1.5, holg);
        break;
      }
      case 'bus': {
        const s = S + 46, c = camino(s), lado = c > 0 ? -1 : 1;
        const T = TIPOS.bus, rot = Math.PI / 2 + entre(-.2, .2), u = c + lado * (T.hz + holg + .5);
        pon('bus', s, u, rot, { arde: true });
        duro('coche', s0 + 6, S + 30, 1.5, holg); duro('furgon', S + 58, s1, 1, holg);
        tornillos(5, S + 30, 8); zombis(4 + 3 * d, s0, s1);
        break;
      }
      case 'saltar': {
        const lineas = d > .4 ? [24, 71] : [44];
        for (const k of lineas) {
          if (R() < .55) { pon('farola', S + k, -4.1, entre(-.08, .08)); pon('farola', S + k + 1.1, 4.2, entre(-.08, .08)); }
          else for (let u = -6.6; u < 7; u += 3.3) pon('hormigon', S + k, u, entre(-.05, .05));
          tornillos(3, S + k - 4, 4, q => 1.7 + 2.4 * q * (1 - q));
        }
        zombis(4, s0, s1);
        break;
      }
      case 'bidones':
        for (let k = 0; k < 18; k++) {
          const s = entre(s0 + 8, s1), u = entre(-6.4, 6.4), q = R();
          const tipo = q < .2 ? 'bidon' : q < .4 ? 'caja' : q < .58 ? 'cono' : q < .74 ? 'neumatico' : q < .86 ? 'valla' : 'rojo';
          if (tipo === 'rojo' && Math.abs(u - camino(s)) < 1.8) continue;
          pon(tipo, s, u, entre(-.6, .6));
        }
        duro('escombro', s0 + 5, s1, 1, holg); duro('furgon', s0 + 5, s1, 1.5, holg); if (d > .3) duro('coche', s0, s1, 1.5, holg);
        tornillos(4, s0 + 12, 9);
        break;
      case 'losas': {
        const a = S + 30, c = camino(a + 8);
        t.losas.push({ s0: a, s1: a + 9, u0: c - 2.3, u1: c + 2.3, h: entre(1.4, 1.8) });
        // coches justo detrás: por la losa se vuelan; el resto de la calle queda más libre
        pon('coche', a + 15, c - .6, 1.5, { arde: true });
        if (d > .25) pon('coche', a + 19, c + .6, 1.65, { arde: true });
        tornillos(4, a + 9, 5, k => 2.3 + 4 * k * (1 - k));
        zombis(5, s0, s1);
        break;
      }
    }
    // charcos de fuego, nunca en el camino bueno
    if (i > 2) for (let k = 0; k < 1 + 3 * d; k++) {
      const s = entre(s0, s1), u = entre(-6, 6);
      if (Math.abs(u - camino(s)) > 2.6 && !this.enAgujero(t, s, u)) pon('fuego', s, u);
    }
    if (i > 3 && i % 6 === 0) { const s = S + 14; pon('llave', s, camino(s), 0, { eleva: .8 }); }
    return t;
  }
  enAgujero(t, s, u) { for (const h of t.agujeros) if (s > h.s0 - 1.5 && s < h.s1 + 1.5 && u > h.u0 - 1 && u < h.u1 + 1) return true; return false; }
}
// la altura se consulta mientras el tramo aún se está creando
const _rasgos = Mundo.prototype.rasgos;
const _crear = Mundo.prototype.crear;
Mundo.prototype.crear = function (i, p) {
  const vacio = { i, s: i * TRAMO, agujeros: [], rampas: [], losas: [], objs: [], p0: 0, p1: 0 };
  const ant = this._enObra; this._enObra = vacio;
  const t = _crear.call(this, i, p); this._enObra = ant;
  // con el tramo completo ya se puede apoyar cada cosa a su altura real
  this.tramos.set(i, t);
  for (const o of t.objs) o.y = (o.tipo === 'tornillo' ? this.base(o.s) : this.alturaSU(o.s, o.u)) + o.eleva;
  return t;
};
Mundo.prototype.rasgos = function (s) {
  const i = Math.max(0, Math.floor(s / TRAMO));
  if (this._enObra && this._enObra.i === i) return this._enObra;
  return _rasgos.call(this, s);
};
Object.assign(Mundo, { ANCHO, MURO, TRAMO, FONDO, TIPOS, azar, suave });
G.Mundo = Mundo;
if (typeof module !== 'undefined') module.exports = Mundo;
})(typeof window !== 'undefined' ? window : globalThis);
