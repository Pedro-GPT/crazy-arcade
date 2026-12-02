// Cala Negra · cosas que hacer de día, entre capítulo y capítulo. La moneda de la cárcel es el tabaco.
// Trabajos (cocina y taller), pesas (te hacen más fuerte), pulsos con el Yunque, dados con el Tahúr,
// el guardia Ramos (vende a escondidas) y encargos de los presos (entregar, cobrar una deuda a golpes, esconder algo).
import * as THREE from 'three';
import { Persona, vistePreso } from './gente.js';
import { X } from './historia.js';
import { recoge } from './fabricar.js';
import { barraEnManos } from './acciones.js';
import { ARMAS } from './tienda.js';
import { material, REVOLUCION } from './revolucion.js';
// Tu caja (en tu celda, junto a la puerta): lo que guardas no se pierde si te tumban
export const CAJA = [X - .9, -17.3];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// Trabajos con animación: te colocas, lo haces unos segundos y cobras (una vez por fase cada uno)
export const TRABAJOS = {
  cocina: { en: [X + 25, 1.1], mira: [X + 25, -.5], seg: 9, anim: 'registrar', paga: 2, texto: 'fregar en la cocina', haciendo: 'Fregando cacharros…' },
  taller: { en: [X - 18, 10.8], mira: [X - 18, 12], seg: 10, anim: 'caja', paga: 2, texto: 'trabajar en el taller', haciendo: 'Montando sillas en el taller…' },
  pesas: { en: [X - 6, 10.75], mira: [X - 6, 8], seg: 12, anim: 'pesas', barra: 0, texto: 'levantar pesas', haciendo: 'Levantando pesas…' },
};
export const FUERZA = { max: 10, porNivel: .04 }; // cada sesión de pesas (una por fase): +4 % de daño, hasta +40 %
export const TIENDA_RAMOS = [['venda', 'Venda (+40 vida)', 3], ['metal', 'Trozo de metal', 4], ['cinta', 'Cinta', 2], ['navaja', 'Navaja', 15]];
const APODOS = ['El Cuervo', 'el Chepas', 'el Pecas', 'Moncho', 'el Rizos', 'el Lento', 'Tomás', 'el Cojo'];
const ESCONDITES = [[X + 27.5, 15.5, 'detrás de las mesas del comedor'], [X - 27, 16, 'en la esquina del taller'], [X + 12, -13, 'junto a las celdas, al este'], [X - 26, -12, 'en la esquina oeste del patio']];
// Una tirada de dos dados
export const dados = (r = Math.random) => 2 + Math.floor(r() * 6) + Math.floor(r() * 6);
// Pulsos: lo que sube la barra cada vez que pulsas y lo que baja sola (más cuanto mejor es el Yunque)
export const PULSO = { pulsar: .05, baja: (nivel) => .25 + nivel * .06, apuesta: 3 }; // nivel 0: ganas pulsando más de ~5 veces por segundo

export class VidaCarcel {
  constructor(h) {
    this.h = h; const o = h;
    this.yunque = new Persona(o.escena, o.mod, 'fuerte', 4); vistePreso(this.yunque, { outfit_top: '#e8e4da', outfit_bottom: '#e07b2a', footwear: '#2a2a2a' }); Object.assign(this.yunque, { preso: true, nombre: 'El Yunque', apodo: 'El Yunque' });
    this.tahur = new Persona(o.escena, o.mod, 'civil', 45); vistePreso(this.tahur, { outfit_top: '#e07b2a', outfit_bottom: '#e07b2a', footwear: '#2a2a2a' }); Object.assign(this.tahur, { preso: true, apodo: 'El Tahúr' });
    this.ramos = new Persona(o.escena, o.mod, 'policia', 24); Object.assign(this.ramos, { apodo: 'Funcionario Ramos', guardia: true, preso: true });
    h.presos.forEach((p, k) => { p.apodo = APODOS[k]; });
    // Señales en el suelo de cada sitio (aros blancos) y signos de encargo (¡! amarillo sobre quien te lo da, rojo sobre el objetivo)
    const aro = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, depthWrite: false });
    this.aros = Object.values(TRABAJOS).map(t => { const m = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 28).rotateX(-Math.PI / 2), aro); m.position.set(t.en[0], .04, t.en[1]); m.visible = false; o.escena.add(m); return m; });
    this.signo = this._signo('!', '#ffd23a'); this.diana = this._signo('!', '#ff4a3a'); o.escena.add(this.signo, this.diana);
    this.t = 0; this.espera = 0;
    const caja = new THREE.Mesh(new THREE.BoxGeometry(.6, .42, .42), new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: .8 })); caja.position.set(CAJA[0], .21, CAJA[1]); caja.castShadow = true; o.escena.add(caja);
    const tapa = new THREE.Mesh(new THREE.BoxGeometry(.64, .05, .46), new THREE.MeshStandardMaterial({ color: 0x4e341c, roughness: .8 })); tapa.position.set(CAJA[0], .44, CAJA[1]); o.escena.add(tapa);
  }
  // Caja: E guarda todo lo que llevas (materiales, tabaco, armas, balas); G lo saca todo
  caja(j, en) {
    if (dist(j, { x: CAJA[0], z: CAJA[1] }) > 1.2) return false;
    const c = this.e.caja ||= { materiales: {}, tabaco: 0, armas: [], balas: 0, cargas: {} }, nm = Object.values(c.materiales).reduce((a, b) => a + b, 0);
    const hay = [nm && `${nm} materiales`, c.tabaco && `${c.tabaco} cigarrillos`, c.armas.length && c.armas.map(a => ARMAS[a]?.nombre || a).join(', '), c.balas && `${c.balas} balas`].filter(Boolean);
    j.aviso = `Tu caja: ${hay.length ? hay.join(' · ') : 'vacía'}  ·  E: guardar lo que llevas  ·  G: sacarlo todo`;
    if (en.pulsada('KeyE')) {
      for (const [k, n] of Object.entries(j.inv.materiales || {})) c.materiales[k] = (c.materiales[k] || 0) + n; j.inv.materiales = {};
      c.tabaco += j.inv.tabaco || 0; j.inv.tabaco = 0; for (const a of j.inv.armas) if (a !== 'punos' && !c.armas.includes(a)) { c.armas.push(a); c.cargas[a] = j.cargas?.[a] || 0; }
      j.inv.armas = ['punos']; c.balas += j.reserva || 0; j.reserva = 0; j.equipa('punos'); this.h.ley.di('Lo guardas todo en tu caja.'); this.h.sonido?.pon('paso_suave');
    }
    if (en.pulsada('KeyG')) {
      for (const [k, n] of Object.entries(c.materiales)) recoge(j.inv, k, n); j.inv.tabaco = (j.inv.tabaco || 0) + c.tabaco;
      for (const a of c.armas) if (!j.inv.armas.includes(a)) { j.inv.armas.push(a); j.cargas[a] = c.cargas[a] || 0; } j.reserva = (j.reserva || 0) + c.balas;
      this.e.caja = { materiales: {}, tabaco: 0, armas: [], balas: 0, cargas: {} }; this.h.ley.di('Sacas todo de tu caja.'); this.h.sonido?.pon('compra');
    }
    return true;
  }
  // Cachear a un guardia tumbado (mantén E 2 s): tabaco, a veces balas y alguna pistola
  cachear(j, en) {
    const g = [...this.h.guardias, this.h.ronda, ...(this.h.rev?.extras || [])].find(p => p.activa && p.estado === 'caida' && !p.cacheado && dist(j, p) < 1.5);
    if (!g) { this.tCacheo = 0; return false; }
    if (!en.tiene('KeyE')) { j.aviso = 'Mantén E: cachear al guardia'; this.tCacheo = 0; this.h.mm.progreso = 0; return true; }
    j.vel = 0; j.cavando = true; this.tCacheo = (this.tCacheo || 0) + 1 / 60; this.h.mm.progreso = this.tCacheo / 2; j.aviso = 'Cacheando…';
    if (this.tCacheo < 2) return true;
    g.cacheado = true; this.tCacheo = 0; this.h.mm.progreso = 0; const e = this.e, l = []; e.cacheos = (e.cacheos || 0) + 1;
    const t = 2 + Math.floor(Math.random() * 5); j.inv.tabaco = (j.inv.tabaco || 0) + t; l.push(`${t} cigarrillos`);
    if (Math.random() < .65) { j.reserva = (j.reserva || 0) + 12; l.push('12 balas'); }
    if (!j.inv.armas.includes('pistola') && (Math.random() < .45 || e.cacheos >= 3)) { j.inv.armas.push('pistola'); j.cargas.pistola = ARMAS.pistola.cap; l.push('una pistola'); }
    this.h.ley.di(`Le quitas al guardia: ${l.join(', ')}.` + (j.inv.armas.includes('pistola') ? ' (La pistola solo sirve en la revolución: escóndela en tu caja)' : '')); this.h.sonido?.pon('compra');
    return true;
  }
  get e() { return this.h.e; }
  get jug() { return this.h.jug; }
  _signo(t, color) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 5; g.strokeText(t, 32, 52); g.fillText(t, 32, 52);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.setScalar(.45); s.visible = false; s.renderOrder = 9; return s;
  }
  get todos() { return [this.yunque, this.tahur, this.ramos]; }
  // Al empezar cada fase: de día salen el Yunque (comedor), el Tahúr y Ramos; y alguien te ofrece un encargo
  ponFase(id) {
    const dia = id !== 'noche', e = this.e; e.fuerza ||= 0; e.tabacoGanado ||= 0; e.yunque ||= 0; e.hechosFase = {};
    if (dia) { this.yunque.pon(X + 19, 3.15); this.yunque.th = Math.PI; this.tahur.pon(X + 23, 7.2); this.tahur.th = Math.PI; this.ramos.pon(X - 14, -11); this.ramos.th = 0; }
    else for (const p of this.todos) p.quita();
    for (const p of [this.yunque, this.tahur]) { p.modo = 'rehen'; p.fija = 'quieto'; } this.ramos.modo = 'rehen'; this.ramos.fija = 'quieto';
    for (const a of this.aros) a.visible = dia;
    this.encargo = null; if (dia) this._nuevoEncargo();
    this.jug.fuerza = 1 + e.fuerza * FUERZA.porNivel;
  }
  _nuevoEncargo() {
    const l = this.h.presos.filter(p => p.activa && !p.hostil); if (l.length < 2) return;
    const da = l[Math.floor(Math.random() * l.length)], otros = l.filter(p => p !== da && p.banda !== da.banda || (p !== da && !da.banda)), a = otros[Math.floor(Math.random() * otros.length)] || l.find(p => p !== da);
    const tipo = ['entrega', 'cobrar', 'esconder'][Math.floor(Math.random() * 3)], s = ESCONDITES[Math.floor(Math.random() * ESCONDITES.length)];
    this.encargo = { tipo, da, a, sitio: s, estado: 'oferta', paga: tipo === 'cobrar' ? 5 : tipo === 'entrega' ? 3 : 3 };
  }
  _texto(c) {
    const n = (p) => p.apodo || 'un preso';
    return c.tipo === 'entrega' ? [`Lleva este paquete a ${n(c.a)}. Sin abrirlo, ¿eh?`, `Llévale el paquete a ${n(c.a)} (¡! rojo)`]
      : c.tipo === 'cobrar' ? [`${n(c.a)} me debe tabaco y no paga. Hazle entender que tiene que pagar.`, `Dale una paliza a ${n(c.a)} (¡! rojo) y vuelve`]
        : [`Tengo que quitarme esto de encima antes del registro. Escóndelo ${c.sitio[2]}.`, `Esconde el paquete ${c.sitio[2]}`];
  }
  paso(dt, misActiva) {
    const c = this.encargo, j = this.jug, dia = this.e && this.h.activa && !misActiva;
    this.espera = Math.max(0, this.espera - dt);
    // Signos del encargo
    const sobre = (s, p) => { s.visible = !!p && p.activa && dia; if (s.visible) s.position.set(p.x, 2.25 + Math.sin(this.t * 3) * .06, p.z); };
    this.t += dt; sobre(this.signo, c && (c.estado === 'oferta' || c.estado === 'vuelve') ? c.da : null);
    sobre(this.diana, c && c.estado === 'curso' && c.tipo !== 'esconder' ? c.a : null);
    if (dia && c?.estado === 'curso' && c.tipo === 'esconder') this.h.mm.punto = [c.sitio[0], c.sitio[1]];
    // Cobrar: al acercarte, el deudor se defiende; cuando cae, vuelve a por la paga
    if (c?.estado === 'curso' && c.tipo === 'cobrar') {
      if (!c.a.activa) { this.encargo = null; return; }
      if (!c.a.hostil && c.a.viva && dist(j, c.a) < 3) { c.a.hostil = true; c.a.objetivo = null; this.h.ley.di(`${c.a.apodo}: «¿Vienes de parte de ese? ¡Pues ven!»`); }
      if (c.a.estado === 'caida') { c.estado = 'vuelve'; this.h.ley.di(`${c.a.apodo} ha aprendido la lección. Vuelve con ${c.da.apodo} (¡! amarillo).`); }
    }
  }
  _cobra(n, msg) { const j = this.jug; j.inv.tabaco = (j.inv.tabaco || 0) + n; this.e.tabacoGanado += n; this.h.ley.di(`${msg} +${n} cigarrillos (tienes ${j.inv.tabaco}).`); this.h.sonido?.pon('compra'); }
  _charla(lineas, con) { return this.h.mm.charla({ lineas, con }).catch(() => { }); }
  // E: hacer cosas. Devuelve true si estás en un sitio con algo que hacer
  interaccion(j, en) {
    if (this.ocupado) return true;
    const e = this.e, hf = e.hechosFase ||= {}, c = this.encargo;
    // Encargos
    if (c && c.da.activa && dist(j, c.da) < 1.5 && (c.estado === 'oferta' || c.estado === 'vuelve')) {
      j.aviso = c.estado === 'oferta' ? `E: hablar con ${c.da.apodo} (encargo)` : `E: cobrar el encargo a ${c.da.apodo}`;
      if (en.pulsada('KeyE')) {
        if (c.estado === 'oferta') { const [dice, obj] = this._texto(c); c.estado = 'curso'; c.objetivo = obj; this._charla([[c.da.apodo, dice], ['Tú', 'Hecho. ¿Y qué gano yo?'], [c.da.apodo, `${c.paga} cigarrillos. Y que te deba una.`]], c.da); }
        else { this.encargo = null; this._charla([[c.da.apodo, 'Bien hecho. Toma, lo prometido.']], c.da).then(() => this._cobra(c.paga, 'Encargo cumplido.')); }
      }
      return true;
    }
    if (c?.estado === 'curso' && c.tipo === 'entrega' && c.a.activa && dist(j, c.a) < 1.5) {
      j.aviso = `E: darle el paquete a ${c.a.apodo}`; if (en.pulsada('KeyE')) { c.estado = 'vuelve'; this._charla([['Tú', `Esto es de parte de ${c.da.apodo}.`], [c.a.apodo, 'Ya era hora. Lárgate.']], c.a).then(() => this.h.ley.di(`Vuelve con ${c.da.apodo} a cobrar (¡! amarillo).`)); }
      return true;
    }
    if (c?.estado === 'curso' && c.tipo === 'esconder' && dist(j, { x: c.sitio[0], z: c.sitio[1] }) < 1.6) {
      j.aviso = 'E: esconder el paquete'; if (en.pulsada('KeyE')) { c.estado = 'vuelve'; this.h.mm.punto = null; this.h.ley.di(`Escondido. Vuelve con ${c.da.apodo} (¡! amarillo).`); this.h.sonido?.pon('paso_suave'); }
      return true;
    }
    // La revolución: se la propones al Flaco cuando tienes el material
    const fl = this.h.flaco; if (fl.activa && fl.viva && dist(j, fl) < 1.6 && !this.h.rev.activa) { const m = material(j);
      if (m.listo) { j.aviso = 'E: decirle al Flaco que empiece la revolución'; if (en.pulsada('KeyE')) this._charla([['Tú', 'Tengo una pistola, balas y tabaco para todos. Hoy se acaba esto.'], ['El Flaco', 'Pues que arda Cala Negra. Voy a avisar a todo el patio.']], fl).then(() => this.h.rev.empezar()); return true; }
      if (m.pistola) { j.aviso = `Revolución: te falta ${[m.balas < REVOLUCION.balas && `balas (${m.balas}/${REVOLUCION.balas})`, !m.blanca && 'un arma blanca', m.tabaco < REVOLUCION.tabaco && `tabaco (${m.tabaco}/${REVOLUCION.tabaco})`].filter(Boolean).join(', ')}`; return true; } }
    // Trabajos y pesas
    for (const [id, t] of Object.entries(TRABAJOS)) if (dist(j, { x: t.en[0], z: t.en[1] }) < 1.3) {
      const hecho = hf[id], pesas = id === 'pesas';
      j.aviso = hecho ? (pesas ? 'Ya has entrenado esta vez: vuelve en la siguiente fase' : 'Ya has trabajado aquí hoy: vuelve en la siguiente fase')
        : pesas ? `E: ${t.texto} (fuerza +${Math.round(e.fuerza * FUERZA.porNivel * 100)} %${e.fuerza >= FUERZA.max ? ', al máximo' : ''})` : `E: ${t.texto} (+${t.paga} cigarrillos)`;
      if (!hecho && en.pulsada('KeyE')) this._trabaja(id, t);
      return true;
    }
    // El Yunque: pulsos
    if (this.yunque.activa && dist(j, this.yunque) < 2.6 && Math.abs(j.x - this.yunque.x) < 1.6) {
      if ((j.inv.tabaco || 0) < PULSO.apuesta) { j.aviso = `El Yunque: «Pulsos por ${PULSO.apuesta} cigarrillos. Vuelve cuando tengas.»`; return true; }
      j.aviso = `E: echar un pulso al Yunque (te juegas ${PULSO.apuesta} cigarrillos · nivel ${e.yunque + 1})`; if (en.pulsada('KeyE')) this._pulso(en); return true;
    }
    // El Tahúr: dados
    if (this.tahur.activa && dist(j, this.tahur) < 2.6 && Math.abs(j.x - this.tahur.x) < 1.6) {
      if ((j.inv.tabaco || 0) < 2) { j.aviso = 'El Tahúr: «Sin tabaco no hay dados.»'; return true; }
      j.aviso = 'E: dados con el Tahúr (2 cigarrillos: el que saque más se lo lleva todo)'; if (en.pulsada('KeyE') && !this.espera) this._dados(); return true;
    }
    // Ramos: vende a escondidas (teclas 1-4)
    if (this.ramos.activa && dist(j, this.ramos) < 1.8) {
      j.aviso = 'Ramos: «Rápido, que no nos vean.» ' + TIENDA_RAMOS.map(([, n, p], k) => `${k + 1}: ${n} (${p})`).join(' · ');
      TIENDA_RAMOS.forEach(([id, n, p], k) => { if (!en.pulsada('Digit' + (k + 1))) return; if ((j.inv.tabaco || 0) < p) return this.h.ley.di(`No tienes ${p} cigarrillos.`);
        if (id === 'navaja' && j.inv.armas.includes('navaja')) return this.h.ley.di('Ya tienes una navaja.');
        j.inv.tabaco -= p; if (id === 'venda') j.vida = Math.min(100, j.vida + 40); else if (id === 'navaja') j.inv.armas.push('navaja'); else recoge(j.inv, id);
        this.h.ley.di(`Ramos te pasa: ${n}. Te quedan ${j.inv.tabaco} cigarrillos.`); this.h.sonido?.pon('compra'); });
      return true;
    }
    return false;
  }
  _trabaja(id, t) {
    const j = this.jug, e = this.e, mm = this.h.mm, barra = t.barra != null ? this.h.D.prision?.barras?.[t.barra] : null, casa = barra && { p: barra.position.clone(), r: barra.rotation.y };
    this.ocupado = true; j.x = t.en[0]; j.z = t.en[1]; let q = 0;
    j.auto = (dt) => {
      j.vel = 0; j.th = Math.atan2(t.mira[0] - j.x, t.mira[1] - j.z); j.anim.pon(t.anim, .3); j.ritmo = 1; if (barra) barraEnManos(barra, j);
      q += dt; mm.progreso = q / t.seg; j.aviso = t.haciendo;
      if (q < t.seg) return;
      j.auto = null; this.ocupado = false; mm.progreso = 0; j.anim.pon('quieto', .3); if (barra) { barra.position.copy(casa.p); barra.rotation.y = casa.r; }
      e.hechosFase[id] = true;
      if (id === 'pesas') { if (e.fuerza < FUERZA.max) e.fuerza++; j.fuerza = 1 + e.fuerza * FUERZA.porNivel; this.h.ley.di(`Entrenamiento hecho: pegas un ${Math.round(e.fuerza * FUERZA.porNivel * 100)} % más fuerte.`); }
      else { this._cobra(t.paga, 'Trabajo hecho.'); if (id === 'taller' && Math.random() < .4) this.h.ley.di(recoge(j.inv, 'metal') + ' (te lo guardas sin que te vean)'); }
    };
  }
  _pulso(en) {
    const j = this.jug, e = this.e, mm = this.h.mm, y = this.yunque, F = 1 + e.fuerza * FUERZA.porNivel; let b = .5;
    this.ocupado = true; j.x = y.x; j.z = y.z - 2.3; y.fija = 'registrar'; this.h.ley.di('¡Pulsa E muy rápido!');
    j.auto = (dt) => {
      j.vel = 0; j.th = 0; j.anim.pon('registrar', .2); j.aviso = '¡PULSA E MUY RÁPIDO!';
      b += (en.pulsada('KeyE') ? PULSO.pulsar * F : 0) - PULSO.baja(e.yunque) * dt; mm.progreso = Math.max(.01, Math.min(1, b));
      if (b > 0 && b < 1) return;
      j.auto = null; this.ocupado = false; mm.progreso = 0; y.fija = 'quieto'; j.anim.pon('quieto', .3);
      if (b >= 1) { e.yunque++; this._cobra(PULSO.apuesta, `¡Has tumbado el brazo del Yunque! (ahora irá más en serio)`); }
      else { j.inv.tabaco -= PULSO.apuesta; this.h.ley.di(`El Yunque te ha ganado. Pierdes ${PULSO.apuesta} cigarrillos.`); }
    };
  }
  _dados() {
    const j = this.jug, yo = dados(), el = dados(); this.espera = 2;
    if (yo > el) this._cobra(2, `Dados: sacas ${yo}, el Tahúr ${el}.`);
    else if (yo < el) { j.inv.tabaco -= 2; this.h.ley.di(`Dados: sacas ${yo}, el Tahúr ${el}. Pierdes 2 cigarrillos.`); }
    else this.h.ley.di(`Dados: ${yo} y ${el}. Empate, nadie gana.`);
    this.h.sonido?.pon('paso_suave');
  }
  tareas() {
    const e = this.e, c = this.encargo, l = [{ titulo: 'Tabaco y fuerza', texto: `${this.jug.inv.tabaco || 0} cigarrillos · fuerza +${Math.round((e.fuerza || 0) * FUERZA.porNivel * 100)} %` }];
    if (c && c.estado !== 'oferta') l.push({ titulo: 'Encargo', texto: c.estado === 'vuelve' ? `Vuelve con ${c.da.apodo} a cobrar` : c.objetivo });
    else if (c) l.push({ titulo: 'Encargo', texto: `${c.da.apodo} tiene un encargo para ti (¡! amarillo)` });
    const m = material(this.jug); l.push({ titulo: 'Revolución', texto: m.listo ? 'Lo tienes todo: habla con el Flaco' : `Pistola ${m.pistola ? '✓' : '✗ (cachea guardias tumbados)'} · balas ${m.balas}/${REVOLUCION.balas} · arma blanca ${m.blanca ? '✓' : '✗'} · tabaco ${m.tabaco}/${REVOLUCION.tabaco}` });
    l.push({ titulo: 'Tu caja', texto: 'En tu celda, junto a la puerta: lo que guardas no se pierde si te tumban' });
    l.push({ titulo: 'De día', texto: 'Cocina y taller (tabaco) · pesas (fuerza) · pulsos con el Yunque y dados con el Tahúr (comedor) · Ramos vende a escondidas (patio, junto a las celdas)' });
    return l;
  }
}
