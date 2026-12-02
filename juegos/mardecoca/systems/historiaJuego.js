// Cala Negra · modo historia (la parte que se juega). Las cuentas están en historia.js.
// Mañana en el patio, tarde en taller y comedor, noche encerrado en la celda: dormir o cavar el túnel mientras pasa la ronda.
// Compañero de celda (el Flaco), dos bandas (Norte y Hermandad, con pañuelo azul o rojo), materiales y peleas cuerpo a cuerpo.
// Si pegas a cualquiera, se cabrea y te pega (a un guardia: vienen todos). Los de tu banda te defienden.
// El Alcaide, loco perdido, monta peleas privadas de noche en el ring del patio con sus luchadores (el Martillo, la Bestia y el Ogro).
import * as THREE from 'three';
import { Persona, ponPanuelo, vistePreso } from './gente.js';
import { X, FASES, CAPITULOS, TUNEL, SITIO, RING, LUCHADORES, MATERIAL_SITIOS, nuevoEstado, fase, queda, avanza, siguienteFase, cava, pillado, guardiaEn, teOye, seAcerca, herramienta, finalTunel } from './historia.js';
import { recoge } from './fabricar.js';
import { reloj } from './carcel.js';
import { pelear, levantar, sangrar, quitaSangre, separar } from './peleaIA.js';
import { VidaCarcel } from './vidaCarcel.js';
import { Revolucion } from './revolucion.js';
const BANDA = { norte: { nombre: 'Norte', panuelo: 0x2f5fb0, sitio: [X + 17, -7] }, hermandad: { nombre: 'Hermandad', panuelo: 0xb02626, sitio: [X - 7, 18] } };
const PATIO = [[-14, -6], [-6, 2], [4, -8], [12, 2], [6, 12], [-10, 16], [0, 20], [16, 18], [-20, -10], [20, -10]];
const UNIFORME = [{ outfit_top: '#e8e4da', outfit_bottom: '#e07b2a', footwear: '#2a2a2a' }, { outfit_top: '#e07b2a', outfit_bottom: '#e07b2a', footwear: '#2a2a2a' }];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const otra = (b) => b === 'norte' ? 'hermandad' : 'norte';
export class HistoriaJuego {
  // o: {escena, mod, ciudad, jug, ley, mm, sonido, D, partida, ambiente(k), correMision(id), alFinal(clave), guarda(datos)}
  constructor(o) {
    Object.assign(this, o, { activa: false, e: null, pelea: null, noche: 0, tHerido: 0 });
    // Presos: todos con uniforme (camiseta blanca o naranja y pantalón naranja); las bandas, con pañuelo
    const pon = (k, banda) => { const fuerte = k === 2 || k === 5, p = new Persona(o.escena, o.mod, fuerte ? 'fuerte' : 'civil', 30 + k); p.preso = true; p.banda = banda; if (fuerte) Object.assign(p, { fuerza: 1.3, vidaMax: 140 }); /* uno por banda, musculado */ vistePreso(p, UNIFORME[k % 2]); if (banda) ponPanuelo(p, BANDA[banda].panuelo); return p; };
    this.presos = [0, 1, 2].map(k => pon(k, 'norte')).concat([3, 4, 5].map(k => pon(k, 'hermandad')), [6, 7].map(k => pon(k, null)));
    this.flaco = new Persona(o.escena, o.mod, 'civil', 41); vistePreso(this.flaco, UNIFORME[0]); this.flaco.preso = true; this.flaco.esFlaco = true;
    // Luchadores del Alcaide: musculados como tú
    this.luchadores = Object.fromEntries(Object.entries(LUCHADORES).map(([id, l], k) => { const p = new Persona(o.escena, o.mod, 'fuerte', k + 6); vistePreso(p, UNIFORME[(k + 1) % 2]); Object.assign(p, { preso: true, luchador: id, nombre: l.nombre, fuerza: l.fuerza, vidaMax: l.vida }); return [id, p]; }));
    this.alcaide = new Persona(o.escena, o.mod, 'civil', 44); this.alcaide.tinte({ outfit_top: '#3a3a40', outfit_bottom: '#2a2a30', footwear: '#111' });
    this.guardias = [0, 1].map(k => { const p = new Persona(o.escena, o.mod, 'policia', 20 + k); p.guardia = true; return p; }); this.ronda = new Persona(o.escena, o.mod, 'policia', 23);
    const m = new THREE.MeshStandardMaterial({ color: 0xd9c27a, emissive: 0x6a5a20, emissiveIntensity: .6 });
    this.mats = MATERIAL_SITIOS.map(([id, x, z]) => { const g = new THREE.Mesh(new THREE.BoxGeometry(.22, .12, .22), m); g.position.set(x, .12, z); g.visible = false; o.escena.add(g); return { id, x, z, g, hay: false }; });
    // A quién puedes pegar, y qué pasa si lo haces: se cabrea (un guardia: vienen todos)
    const antes = o.ley.objetivosGolpe, antesAl = o.ley.alGolpear; // la cárcel de la ciudad ya ha puesto los suyos
    o.ley.objetivosGolpe = () => this.activa ? this.todos.filter(p => p.activa) : antes?.() || [];
    o.ley.alGolpear = (p, cae) => {
      if (!this.activa) return antesAl?.(p, cae);
      if (p.guardia) { for (const g of this.guardias) if (g.activa) { g.hostil = true; g.objetivo = null; } if (!this._avisoGuardia) { this._avisoGuardia = true; this.ley.di('¡Has pegado a un guardia! Vienen todos a por ti.'); } return; }
      if (!cae) { p.hostil = true; p.objetivo = null; }
      if (p.esFlaco && !this.marcas.h_flaco_dolido) { this.marcas.h_flaco_dolido = true; this.ley.di('El Flaco no se lo esperaba de ti.'); }
      if (p.modo === 'rehen' && !p.guardia && this.vida.todos.includes(p)) p.modo = null; // el Yunque o el Tahúr: deja lo suyo y pelea
      this._llamaAliados(p);
    };
    this.vida = new VidaCarcel(this); // trabajos, pesas, pulsos, dados, Ramos, encargos, caja y cacheos
    this.rev = new Revolucion(this);
  }
  get marcas() { return this.partida.marcas; }
  get todos() { return [...this.presos, this.flaco, ...this.guardias, ...Object.values(this.luchadores), ...(this.vida?.todos || []), ...(this.rev?.extras || [])]; }
  // El más cercano para una charla con alguien sin nombre fijo («Funcionario», «Guardia», «Preso», «Funcionario Ramos»…)
  cercano(quien) {
    const j = this.jug, v = this.vida; if (v && quien === v.ramos.apodo) return v.ramos; if (v && quien === v.yunque.apodo) return v.yunque; if (v && quien === v.tahur.apodo) return v.tahur;
    const l = /Funcionario|Guardia/.test(quien) ? [...this.guardias, this.ronda] : /Preso/.test(quien) ? this.presos.filter(p => !p.hostil) : this.presos.filter(p => p.apodo === quien);
    return l.filter(p => p.activa && p.viva).sort((a, b) => dist(a, j) - dist(b, j))[0] || null;
  }
  // ---- Empezar / guardar / acabar ----
  empezar(g) {
    const j = this.jug; this.e = g?.estado ? { ...g.estado } : nuevoEstado(); this.partida.marcas = { ...(g?.marcas || {}) }; this.partida.decisiones = [...(g?.decisiones || [])];
    j.inv = { armas: ['punos'], silenciador: false, ropas: [0], coches: [], abogado: false, paquetes: 0, tabaco: 3, botin: [], materiales: {}, herramientas: [], ...(g?.inv || {}) }; j.dinero = 0; j.cargas = {}; j.reserva = 0;
    j.equipa(j.inv.armas.includes(g?.arma) ? g.arma : 'punos'); j.desarmado = true; j.vida = g?.vida || 100; j.puntos ??= 12;
    if (this.soldado) j.tinte({ '': '#ffb878', vanguard: '#ffa860' });
    this.ley.sinAbatido = true; this.activa = true; this.mm.interior({ lugar: 'prision', entra: [SITIO.celda[0] - X, SITIO.celda[1] + 4] }); this.mm.cam.yaw = 0;
    this._ponFase(true);
  }
  guardar() { this.guarda?.({ v: 1, estado: this.e, marcas: this.marcas, decisiones: this.partida.decisiones, inv: this.jug.inv, arma: this.jug.armaId, vida: Math.max(40, this.jug.vida) }); }
  acabar(clave) { if (!this.activa) return; this.activa = false; this.jug.fuerza = 1; for (const p of this.vida.todos) p.quita(); this.e.final = clave; this.ambiente(0); this.alFinal?.(clave); }
  // ---- Fases del día ----
  _ponFase() {
    for (const p of this.todos) quitaSangre(p);
    const f = fase(this.e), j = this.jug, D = this.D.prision, noche = f.id === 'noche';
    D.puerta.visible = noche; this.noche = noche ? 1 : 0; this._avisoGuardia = false;
    for (const p of this.todos) { p.hostil = false; p.objetivo = null; p.modo = null; }
    if (noche) { for (const p of [...this.presos, ...Object.values(this.luchadores), this.alcaide]) p.quita(); if (!this._enCelda(j)) { j.x = SITIO.celda[0]; j.z = SITIO.celda[1]; } this.ley.di('Noche. Cama (E): dormir hasta mañana · rincón del fondo (mantén E): cavar el túnel. Cuidado con la ronda.'); }
    else {
      for (const p of this.presos) { const s = p.banda ? BANDA[p.banda].sitio : [X + PATIO[p.k % PATIO.length][0], PATIO[p.k % PATIO.length][1]]; p.pon(s[0] + (p.banda ? Math.random() * 4 - 2 : 0), s[1] + (p.banda ? Math.random() * 4 - 2 : 0)); p.meta = null; p.espera = Math.random() * 4; }
      Object.values(this.luchadores).forEach((p, k) => { if (f.id === 'patio') { p.pon(X - 7 + k * 1.6, 11 + k); p.vida = p.vidaMax; p.meta = null; p.espera = 2 + k; } else p.quita(); }); this.alcaide.quita();
      if (f.id === 'patio') { for (const m of this.mats) m.hay = m.id === 'sabana' || Math.random() < .55; this.peleaHoy = this.e.caza ? 1 : !this.marcas.h_norte && !this.marcas.h_hermandad ? .6 : .3; this.tPelea = 40 + Math.random() * 35; }
      this.ley.di(`Día ${this.e.dia} · ${f.nombre}.`);
    }
    this.guardias.forEach((p, k) => { if (noche) p.quita(); else { p.pon(X + (k ? 13 : 0), k ? 8 : 22); p.th = k ? -Math.PI / 2 : Math.PI; } });
    if (this.marcas.h_chivato) this.flaco.quita(); else { const [x, z] = noche ? [X - 4.6, -17.6] : [X - 4, 4]; this.flaco.pon(x, z); }
    for (const m of this.mats) m.g.visible = m.hay && !noche;
    this.guardar();
    if (this.vida.encargo?.tipo === 'esconder' && !this.mm.e) this.mm.punto = null; this.vida.ponFase(f.id);
    const cap = CAPITULOS[this.e.dia]?.[f.id]; if (cap && !this.e.hechos[cap]) { this.e.hechos[cap] = true; this.correMision(cap); }
  }
  _enCelda(p) { return p.x > SITIO.celdaMin[0] && p.x < SITIO.celdaMax[0] && p.z > SITIO.celdaMin[1] && p.z < SITIO.celdaMax[1]; }
  dormir() { this.ley.di('Duermes. Amanece en Cala Negra.'); this.sonido?.pon('mensaje'); const r = siguienteFase(this.e); if (r === 'condena') return this.acabar('condena'); this._ponFase(); }
  // Después de cada capítulo: lo que cambian las decisiones
  postMision() {
    const M = this.marcas, e = this.e, j = this.jug; for (const p of this.todos) { p.modo = null; if (!this.pelea) { p.hostil = false; p.objetivo = null; } }
    e.banda = M.h_norte ? 'norte' : M.h_hermandad ? 'hermandad' : M.h_solo ? 'solo' : e.banda;
    e.caza = M.h_caza_norte ? 'norte' : M.h_caza_hermandad ? 'hermandad' : null; if (e.caza && e.banda === e.caza) e.banda = 'solo';
    if (M.h_confisca) { delete M.h_confisca; j.inv.armas = j.inv.armas.filter(a => !['pincho', 'porra', 'navaja'].includes(a)); j.equipa('punos'); this.ley.di('Te han requisado las armas.'); }
    if (M.h_tunel_flaco && !e.tunelFlaco) { e.tunelFlaco = true; e.tunel = Math.min(100, e.tunel + 30); this.ley.di('El túnel del Flaco os ahorra mucho trabajo: +30 %.'); }
    if (M.h_reduccion && !e.ultimo) { e.ultimo = Math.min(10, e.dia + 2); this.ley.di(`Te reducen la condena: sales al acabar el día ${e.ultimo}.`); }
    for (const k of ['h_premio1', 'h_premio2']) if (M[k] && !e[k]) { e[k] = true; j.inv.tabaco += 10; recoge(j.inv, 'metal'); recoge(j.inv, 'cinta'); this.ley.di('El Alcaide paga a su luchador: 10 cigarrillos, metal y cinta.'); }
    if (M.h_fuga_camion) return this.acabar('camion');
    if (M.h_fuga_motin) return this.acabar('motin');
    if (M.h_campeon_sale) return this.acabar('alcaide');
    for (const p of [...Object.values(this.luchadores), this.alcaide]) if (fase(e).id === 'noche') p.quita();
    if (fase(e).id === 'noche') { for (const p of this.presos) p.quita(); if (!this._enCelda(j)) { j.x = SITIO.celda[0]; j.z = SITIO.celda[1]; } }
    this.guardar();
  }
  // ---- Peleas ----
  // n.rivales: [[x, z]…]; n.banda: de qué banda; n.luchador: uno del Alcaide; n.publico: presos mirando alrededor del ring; n.motin: todo el patio a golpes
  empiezaPelea(n) {
    const mia = this.e.banda, enemiga = n.banda || this.e.caza || (mia === 'norte' || mia === 'hermandad' ? otra(mia) : null);
    const quien = (p) => enemiga ? p.banda === enemiga : !!p.banda;
    let rivales;
    if (n.luchador) { const p = this.luchadores[n.luchador], [x, z] = n.rivales[0]; p.pon(x, z); p.vida = n.vida || p.vidaMax; rivales = [p]; }
    else { const libres = this.presos.filter(quien).concat(this.presos.filter(p => !quien(p) && !p.banda)); rivales = n.rivales.map(([x, z], k) => { const p = libres[k % libres.length]; p.pon(x, z); p.vida = n.vida || 60; return p; }); }
    for (const p of rivales) { p.hostil = true; p.objetivo = null; p.cad = 1 + Math.random(); }
    if (n.publico) this._publico(rivales);
    if (n.motin) this._motin(rivales);
    this.pelea = { rivales, n }; this.sonido?.pon('grito', rivales[0]);
    if (!n.publico) this._llamaAliados(rivales[0]);
  }
  estadoPelea() { const P = this.pelea; if (!P) return 'gana'; if (this.jug.modo === 'herido') return 'pierde'; return P.rivales.every(p => !p.viva) ? 'gana' : false; }
  acabaPelea() { if (this.pelea) for (const p of this.todos) { p.hostil = false; p.objetivo = null; p.enGuardia = false; p.guarda = 0; if (p.modo === 'publico') p.modo = null; } this.pelea = null; }
  // Presos alrededor del ring (de noche los sacan de las celdas), el Alcaide en primera fila y los guardias mirando
  _publico(rivales) {
    const [cx, cz] = RING, sitios = this.presos.filter(p => !rivales.includes(p));
    sitios.forEach((p, k) => { const a = k / sitios.length * Math.PI * 2, r = 4.6 + (k % 2) * .8; p.pon(cx + Math.sin(a) * r, cz + Math.cos(a) * r); p.modo = 'publico'; p.th = Math.atan2(cx - p.x, cz - p.z); });
    this.alcaide.pon(cx - 4.8, cz - 2.5); this.alcaide.modo = 'publico'; this.alcaide.th = Math.atan2(cx - this.alcaide.x, cz - this.alcaide.z);
    this.guardias.forEach((p, k) => { p.pon(cx + (k ? 5 : -5.5), cz + 3.5); p.th = Math.atan2(cx - p.x, cz - p.z); });
  }
  // Motín: las bandas se pegan entre ellas por todo el patio
  _motin(rivales) {
    for (const p of this.presos) if (p.viva && p.banda && !rivales.includes(p)) { const enem = this.presos.filter(q => q.viva && q.banda && q.banda !== p.banda); const o = enem[Math.floor(Math.random() * enem.length)]; if (o) { p.hostil = true; p.objetivo = o; } }
    for (const g of this.guardias) g.quita(); // se encierran en la garita
  }
  // Los de tu banda que estén cerca vienen a ayudarte contra quien te ataque
  _llamaAliados(enemigo) {
    const mia = this.e.banda; if (!enemigo || (mia !== 'norte' && mia !== 'hermandad') || enemigo.banda === mia) return;
    const aliados = this.presos.filter(p => p.viva && p.banda === mia && !p.hostil && dist(p, this.jug) < 30).slice(0, 2);
    for (const a of aliados) { a.hostil = true; a.objetivo = enemigo; a.aliado = true; } if (aliados.length) this.ley.di(`Los del ${BANDA[mia].nombre} vienen a ayudarte.`);
  }
  _peleaSuelta() { // en el patio te pueden atacar sin capítulo (más si vas solo, y cada día si una banda te busca)
    const f = fase(this.e); if (f.id !== 'patio' || this._mision || this.pelea || this.tPelea == null) return;
    if (this.e.t < this.tPelea) return; this.tPelea = null; if (Math.random() > this.peleaHoy) return;
    const mia = this.e.banda, caza = this.e.caza, malos = this.presos.filter(p => p.viva && (caza ? p.banda === caza : mia === 'norte' || mia === 'hermandad' ? p.banda && p.banda !== mia : p.banda)); if (!malos.length) return;
    const n = caza ? 3 : 1 + (this.e.dia > 3 ? 1 : 0); for (const p of malos.slice(0, n)) { p.hostil = true; p.objetivo = null; p.vida = 60; }
    this.ley.di(caza ? `¡Los del ${BANDA[caza].nombre} vienen a por ti!` : '¡Te atacan en el patio! Defiéndete (clic izquierdo).'); this.sonido?.pon('grito', malos[0]); this._llamaAliados(malos[0]);
  }
  // Para las decisiones de los capítulos: quién es quién
  actores() { Object.assign(this.mm.actores, { cuervo: this.presos[0], moncho: this.presos[3], flaco: this.flaco, alcaide: this.alcaide, ...this.luchadores }); }
  tiene(id) { const i = this.jug.inv; return (i.armas || []).includes(id) || (i.herramientas || []).includes(id) || (i.materiales?.[id] || 0) > 0; }
  // ---- Cada fotograma ----
  paso(dt, camPos, cuadro, misActiva) {
    if (!this.activa) return; const j = this.jug, e = this.e, f = fase(e), noche = f.id === 'noche';
    // Herido: a la enfermería (o pierde la pelea del capítulo, que lo gestiona la misión)
    if (j.modo === 'herido') { if ((this.tHerido += dt) > 2.5) { this.tHerido = 0; j.revive(SITIO.celda[0], SITIO.celda[1]); j.vida = 60; j.desarmado = true; j.inv.materiales = {}; j.inv.tabaco = Math.floor((j.inv.tabaco || 0) / 2); j.inv.armas = ['punos']; j.reserva = 0; j.cargas = {}; j.equipa('punos'); /* lo de la caja no se pierde */ for (const p of this.todos) { p.hostil = false; p.objetivo = null; } this.ley.di('Despiertas en la enfermería con la cabeza abierta. Te han quitado lo que llevabas encima (lo de tu caja sigue ahí).'); } }
    if (!misActiva && !this.rev.activa) { const r = avanza(e, dt); if (r === 'condena' || (r === 'dia' && e.ultimo && e.dia > e.ultimo)) return this.acabar('condena'); if (r) this._ponFase(); }
    // Luz: día, tarde y noche
    const meta = noche ? 1 : f.id === 'tarde' ? .25 : 0; this.luz = (this.luz ?? meta) + (meta - (this.luz ?? meta)) * Math.min(1, dt * .8); this.ambiente(this.luz);
    if (noche && !misActiva && !this._enCelda(j)) { j.x = Math.max(SITIO.celdaMin[0], Math.min(SITIO.celdaMax[0], j.x)); j.z = Math.max(SITIO.celdaMin[1], Math.min(SITIO.celdaMax[1], j.z)); }
    // Ronda nocturna por el pasillo
    const gx = noche && !misActiva ? guardiaEn(e.t) : null; if (gx != null) { if (!this.ronda.activa) this.ronda.pon(gx, -12.6); this.ronda.x = gx; this.ronda.z = -12.6; this.ronda.th = Math.PI / 2; this.ronda.vel = 1.6; this.ronda.dibuja(dt, this.ciudad, camPos, cuadro); } else if (this.ronda.activa) this.ronda.quita();
    if (noche && seAcerca(e.t) && !this._avisado) { this._avisado = true; this.ley.di('Se oyen pasos en el pasillo…'); this.sonido?.pon('paso'); } if (!seAcerca(e.t)) this._avisado = false;
    // Todos: caídos se levantan; los que pelean, pelean; el público jalea; el resto pasea
    for (const p of this.todos.concat(this.alcaide)) {
      if (!p.activa) continue;
      sangrar(p, dt);
      if (levantar(p, dt)) { /* en el suelo */ }
      else if (p.modo === 'rehen') p.para(dt);
      else if (p.modo === 'publico') { p.para(dt); p.anim.pon(Math.sin(p.k * 3 + e.t * 2) > .3 ? 'hablar' : 'quieto', .4); p.mira(RING[0], RING[1], dt); }
      else if (p.hostil) { if (p.objetivo && !p.objetivo.viva) { const sig = this._siguienteEnemigo(p); p.objetivo = sig; if (!sig && p.aliado) { p.hostil = false; p.aliado = false; } } if (p.hostil) pelear(p, j, dt, this.ciudad, this.sonido); }
      else if (p === this.flaco || p.guardia || p === this.alcaide) { p.para(dt); p.mira(j.x, j.z, dt * .3); }
      else if (!p.meta || p.ve_(p.meta[0], p.meta[1], 1.1, dt, this.ciudad) < .8) { p.para(dt); if ((p.espera -= dt) <= 0) { const s = p.banda ? BANDA[p.banda].sitio : [X + PATIO[Math.floor(Math.random() * PATIO.length)][0], PATIO[Math.floor(Math.random() * PATIO.length)][1]]; p.meta = [s[0] + Math.random() * 5 - 2.5, s[1] + Math.random() * 5 - 2.5]; p.espera = 3 + Math.random() * 7; } }
      p.dibuja(dt, this.ciudad, camPos, cuadro);
    }
    separar(this.todos.concat(this.alcaide));
    this._mision = misActiva; this._peleaSuelta(); this.vida.paso(dt, misActiva); this.rev.paso(dt);
    // Materiales: lo que coges vuelve a aparecer con el tiempo (de día, unos 75 s), para seguir fabricando
    if (!noche) for (const m of this.mats) if (!m.hay && (m.t = (m.t || 0) + dt) > 75) { m.hay = true; m.t = 0; m.g.visible = true; }
    // Túnel visible
    const h = this.D.prision.hoyo; h.visible = e.tunel > 0; h.scale.setScalar(.3 + e.tunel / 100 * .9);
    if (!misActiva && !this.rev.activa) this.mm.objetivo = `Día ${e.dia} · ${f.nombre} · ${reloj(queda(e))} · Túnel ${Math.floor(e.tunel)} % · ${e.banda === 'norte' ? 'Banda: Norte' : e.banda === 'hermandad' ? 'Banda: Hermandad' : e.banda === 'solo' ? 'Vas solo' : 'Sin banda'}${e.caza ? ` · te busca la ${e.caza === 'norte' ? 'del Norte' : 'Hermandad'}` : ''}`;
  }
  // El siguiente al que pegar cuando cae el suyo (aliados y motín)
  _siguienteEnemigo(p) {
    if (this.rev.activa) return this.rev.enemigoDe(p);
    if (p.aliado) return (this.pelea?.rivales || this.presos.filter(q => q.hostil && !q.aliado && !q.objetivo)).find(q => q.viva && q !== p) || null;
    if (p.banda) { const l = this.presos.filter(q => q.viva && q.banda && q.banda !== p.banda); return l[0] || null; }
    return null;
  }
  // Interacciones con E (antes que las de la ciudad). true si se ha usado
  interaccion(j, en) {
    if (!this.activa || j.modo !== 'pie') return false; const e = this.e, noche = fase(e).id === 'noche', dt = 1 / 60;
    if (this.vida.caja(j, en) || this.vida.cachear(j, en)) return true;
    if (noche) {
      const hoyo = { x: SITIO.hoyo[0], z: SITIO.hoyo[1] }, cama = { x: SITIO.cama[0], z: SITIO.cama[1] };
      if (dist(j, hoyo) < 1.4) {
        if (e.tunel >= 100) { const falta = !(j.inv.herramientas || []).includes('cuerda'); j.aviso = falta ? 'El túnel está listo, pero sin una cuerda (2 sábanas) no podrás bajar el muro de fuera' : 'E: escapar por el túnel'; if (!falta && en.pulsada('KeyE')) this.acabar(finalTunel(this.marcas)); return true; }
        const hz = herramienta(j.inv); if (!hz) { j.aviso = 'Necesitas con qué cavar: una cuchara (comedor) o una pala improvisada'; return true; }
        if (!en.tiene('KeyE')) { j.aviso = `Mantén E: cavar el túnel con ${hz === 'pala' ? 'la pala' : 'la cuchara'} (${Math.floor(e.tunel)} %)`; return true; }
        j.cavando = true; j.vel = 0; cava(e, dt, hz); j.aviso = `Cavando… ${Math.floor(e.tunel)} %`; if (Math.random() < .04) this.sonido?.pon('paso_suave');
        const pase = Math.floor(e.t / TUNEL.guardia.periodo); // una sola vez por cada paso de la ronda
        if (teOye(e.t) && this._pase !== pase) { this._pase = pase; const fin = pillado(e), pala = (j.inv.herramientas || []).includes('pala'); j.inv.herramientas = (j.inv.herramientas || []).filter(x => x !== 'pala'); this.ley.di(fin ? '¡Te han pillado otra vez!' : `¡El guardia te ha oído! Tapan parte del túnel${pala ? ' y te quitan la pala' : ''}. (${e.pillado}/3)`); this.sonido?.pon('alarma'); if (fin) this.acabar(fin); }
        return true;
      }
      if (dist(j, cama) < 1.5) { j.aviso = 'E: dormir hasta mañana'; if (en.pulsada('KeyE')) this.dormir(); return true; }
      return false;
    }
    if (!this._mision && this.vida.interaccion(j, en)) return true;
    const m = this.mats.find(m => m.hay && dist(j, m) < 1.4); if (m) { j.aviso = `E: coger ${m.id === 'sabana' ? 'la sábana' : 'esto'} (${m.id})`; if (en.pulsada('KeyE')) { m.hay = false; m.g.visible = false; this.ley.di(recoge(j.inv, m.id) + ' · Esc → Fabricar'); this.sonido?.pon('compra'); } return true; }
    return false;
  }
  tareas() {
    const e = this.e, M = this.marcas, l = [{ titulo: `Cala Negra · día ${e.dia} de ${e.ultimo || 10}`, texto: `${fase(e).nombre} · túnel ${Math.floor(e.tunel)} % · pillado ${e.pillado}/3` }];
    if (e.tunel < 100) l.push({ titulo: 'Túnel', texto: herramienta(this.jug.inv) ? 'Por la noche, en el rincón de tu celda (mantén E)' : 'Consigue una cuchara (comedor) o fabrica una pala (metal + palo)' });
    if (!(this.jug.inv.herramientas || []).includes('cuerda')) l.push({ titulo: 'Cuerda', texto: 'Dos sábanas (una por día, en tu cama) → Esc → Fabricar' });
    if (M.h_flaco_amigo) l.push({ titulo: 'El Flaco', texto: M.h_juntos ? 'Os fugaréis juntos' : M.h_flaco_dolido ? 'Le pegaste: no se fía de ti' : 'Te debe una' });
    if (e.caza) l.push({ titulo: `Te busca la ${e.caza === 'norte' ? 'banda del Norte' : 'Hermandad'}`, texto: 'Te atacarán cada día en el patio. Los de tu banda te defienden' });
    if (M.h_luchador) l.push({ titulo: 'Luchador del Alcaide', texto: `${['h_ring1', 'h_ring2', 'h_ring3'].filter(k => M[k]).length} de 3 combates ganados` });
    if (fase(e).id !== 'noche') l.push(...this.vida.tareas());
    if (M.h_camion && !e.hechos.h6_camion) l.push({ titulo: 'El camión de la lavandería', texto: 'Mañana por la mañana, en la lavandería' });
    return l;
  }
}
