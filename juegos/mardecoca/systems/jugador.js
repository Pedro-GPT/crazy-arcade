// Lógica del protagonista: a pie, armas y coche
import * as THREE from 'three';
import { CATALOGO } from '../animations/catalogo.js';
import { creaArma } from './arma.js';
const LARGAS = ['subfusil', 'escopeta', 'fusil', 'rifle']; // se cogen con las dos manos (posturas apuntar_larga, disparar_larga y portar)
const ATAQUE = { navaja: 'tajo', pincho: 'tajo', porra: 'porrazo' }, ATAQUES = ['golpe', 'tajo', 'porrazo'];
import { ROPA } from './gente.js';
import { ARMAS } from './tienda.js';
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export class Jugador {
  constructor(escena, ciudad, per, coches) {
    this.cargas = {}; this.armaId = 'pistola'; this.chaleco = 0; this.inv = { armas: ['pistola'], silenciador: false, ropas: [0], coches: [], abogado: false, paquetes: 0, tabaco: 0, botin: [], materiales: {}, herramientas: [] }; this.cigarro = 0; this.puntos = 12; // puntos del carnet (systems/carnet.js)
    Object.assign(this, { escena, ciudad, coches, esq: per.esq, anim: per.anim, x: -80, z: 108, y: .15, th: Math.PI, vel: 0, modo: 'pie', agachado: false, rendido: false, vida: 100, balas: 12, reserva: 60, coche: null, espera: 0, dinero: 250, ropa: 0, tinte: per.tinte, tDisparo: 99, mundo: null, ritmo: 1, aviso: '' });
    escena.add(this.esq.raiz); this.g = this.esq.raiz; this.nombres = Object.keys(CATALOGO);
    // Pistola sujeta a la mano derecha: en reposo (T) el cañón sigue los dedos y el pulgar queda arriba
    this.modelos = { pistola: this.arma = creaArma(this.esq) };
    this.luz = new THREE.PointLight(0xffc36b, 0, 8); escena.add(this.luz);
    this.marcas = new THREE.InstancedMesh(new THREE.CircleGeometry(.045, 8), new THREE.MeshBasicMaterial({ color: 0x151515, polygonOffset: true, polygonOffsetFactor: -2 }), 60); this.marcas.count = 0; this.marcas.frustumCulled = false; escena.add(this.marcas); this.nMarca = 0;
  }
  // ---- Armas: cada una guarda sus balas; la reserva es común ----
  get esp() { return ARMAS[this.armaId]; }
  get balas() { return this.cargas[this.armaId] || 0; }
  set balas(n) { this.cargas[this.armaId] = Math.min(n, this.esp.cap); }
  equipa(id) { if (!ARMAS[id]) return; this.arma.visible = false; this.armaId = id; this.arma = this.modelos[id] ||= creaArma(this.esq, id); if (['recargar', 'apuntar', 'disparar', 'apuntar_larga', 'disparar_larga', 'portar'].includes(this.anim.torso)) this.anim.ponTorso(null); }
  sinBalas() { this.cargas = {}; this.reserva = 0; }
  // Q: pasa a la siguiente arma blanca que tengas (los puños siempre)
  siguienteBlanca() { const l = ['punos', ...Object.keys(ARMAS).filter(k => ARMAS[k].blanca && k !== 'punos' && this.inv.armas.includes(k))], i = l.indexOf(this.armaId); this.equipa(l[(i + 1) % l.length]); this.mundo?.di?.('En la mano: ' + this.esp.nombre); }
  paso(dt, en, cam) {
    this.aviso = ''; this.tDisparo += dt; this.tHerido = Math.max(0, (this.tHerido || 0) - dt); this.espera = Math.max(0, this.espera - dt); this.luz.intensity *= Math.exp(-dt * 35); this.mirando = false;
    if (this.visor != null) this._visor(dt, en);
    else if (this.modo === 'pie') this._pie(dt, en, cam);
    else if (this.modo === 'coche') this._conduce(dt, en, cam);
    else if (this.modo === 'oculto') this._oculto(dt, en);
    else this._transicion(dt);
    this.g.visible = this.modo !== 'oculto';
    this.anim.estado.cab = this.mirando ? -cam.pitch * 57.3 : 0; this.anim.estado.larga = LARGAS.includes(this.armaId); // la recarga cambia con el arma
    this.anim.paso(dt, this.ritmo);
    const larga = LARGAS.includes(this.armaId);
    this.arma.visible = this.esp.blanca ? this.armaId !== 'punos' && this.modo === 'pie' : larga ? this.modo === 'pie' && !['encender', 'calada'].includes(this.anim.torso) && !this.rendido : !!this.anim.torso && !['impacto', 'encender', 'calada'].includes(this.anim.torso) || ['apuntar', 'disparar', 'recargar'].includes(this.anim.cuerpo);
    if (this.modo !== 'coche' || this.visor != null) { this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(0, this.th, 0); }
    else { const c = this.coche, p = c.punto(.38, -.25); this.g.position.set(p.x, c.y, p.z); this.g.rotation.set(0, c.th, 0); }
    this._fuma(dt, en);
    // Armas blancas: el mango dentro del puño (justo delante de la muñeca). En reposo o en guardia, hacia arriba;
    // al atacar siguen al antebrazo: el pincho apunta adelante en el tajo y la porra baja con el brazo
    // Armas largas: el cañón va de la mano derecha a la izquierda (y el arma, derecha hacia arriba)
    if (larga && this.arma.visible) {
      this.g.updateMatrixWorld(true); const E = this.esq, pos = (i) => E.huesos[i].getWorldPosition(new THREE.Vector3()), recarga = this.anim.torso === 'recargar' && !this.anim.torsoTerminado, f = new THREE.Vector3(Math.sin(this.th), 0, Math.cos(this.th)), izq = new THREE.Vector3(Math.cos(this.th), 0, -Math.sin(this.th));
      const dir = recarga ? f.multiplyScalar(.85).addScaledVector(izq, .3).add(new THREE.Vector3(0, -.42, 0)).normalize() : pos(E.idx.LMano).sub(pos(E.idx.RMano)).normalize(); // recargando: el arma, hacia abajo y adelante (la izquierda va al cargador)
      const qm = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)));
      this.arma.quaternion.copy(this.arma.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qm));
    }
    this._bolsa();
    const d = this.esp.blanca && this.arma.visible && this.arma.children[0];
    if (d) {
      this.g.updateMatrixWorld(true); const E = this.esq, pos = (i) => E.huesos[i].getWorldPosition(new THREE.Vector3()), mano = pos(E.idx.RMano), ante = mano.clone().sub(pos(E.idx.RAnte)).normalize();
      const ataca = ATAQUES.includes(this.anim.torso) && !this.anim.torsoTerminado, arriba = new THREE.Vector3(Math.sin(this.th) * .45, 1, Math.cos(this.th) * .45).normalize();
      const w = ataca ? ante.clone().lerp(arriba, this.armaId === 'porra' ? .35 : .1).normalize() : arriba;
      d.position.copy(this.arma.worldToLocal(mano.clone().addScaledVector(ante, .07)));
      d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), w.applyQuaternion(this.arma.getWorldQuaternion(new THREE.Quaternion()).invert()));
    }
  }
  // Bolsa de deporte (mercado negro): colgada a la espalda, a la altura de los omóplatos
  _bolsa() {
    const ver = !!this.inv.bolsa && this.modo === 'pie' && this.g.visible;
    if (!this.bolsaMalla) { if (!ver) return;
      const g = this.bolsaMalla = new THREE.Group(), tela = new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: .85 }), negro = new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: .6 });
      const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .46, 14).rotateZ(Math.PI / 2), tela); cuerpo.castShadow = true; g.add(cuerpo);
      for (const s of [-1, 1]) { const tapa = new THREE.Mesh(new THREE.CircleGeometry(.12, 14), negro); tapa.position.x = s * .231; tapa.rotation.y = s * Math.PI / 2; g.add(tapa); }
      const cremallera = new THREE.Mesh(new THREE.BoxGeometry(.4, .012, .02), negro); cremallera.position.set(0, .118, 0); g.add(cremallera);
      this.escena.add(g); }
    this.bolsaMalla.visible = ver; if (!ver) return;
    const E = this.esq, p = E.huesos[E.pecho].getWorldPosition(new THREE.Vector3()), th = this.g.rotation.y;
    this.bolsaMalla.position.set(p.x - Math.sin(th) * .19, p.y - .16, p.z - Math.cos(th) * .19); this.bolsaMalla.rotation.set(0, th, .15);
  }
  // ---- Tabaco: T enciende un cigarrillo (dura unos 40 s) o lo tira. Solo se ve: no cambia nada del juego ----
  _fuma(dt, en) {
    if (en.pulsada('KeyT') && (this.modo === 'pie' || this.modo === 'coche') && this.visor == null) {
      if (this.cigarro > 0) { this.cigarro = 0; this.mundo?.di?.('Tiras el cigarrillo.'); }
      else if (this.inv.tabaco > 0) { this.inv.tabaco--; this.cigarro = 40; this.tCalada = 7; this.anim.ponTorso('encender', .2, true); this.sonido?.pon('mechero'); }
      else this.mundo?.di?.('No te queda tabaco: hay un estanco en el mapa (círculo blanco).');
    }
    if (!this.cig) {
      const papel = new THREE.MeshStandardMaterial({ color: 0xefe9dc, roughness: .8 }), g = this.cig = new THREE.Group(); g.rotation.order = 'YXZ';
      const cil = (r, l, m, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 8).rotateX(Math.PI / 2), m); o.position.z = z; g.add(o); return o; };
      cil(.0048, .085, papel, .06); cil(.005, .026, new THREE.MeshStandardMaterial({ color: 0xc58a4a, roughness: .9 }), .009); this.brasa = cil(.0049, .007, new THREE.MeshBasicMaterial({ color: 0xff5a1a }), .105); // largo: que no desaparezca en la boca
      const lz = document.createElement('canvas'); lz.width = lz.height = 64; const x = lz.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      const tex = new THREE.CanvasTexture(lz); this.humo = Array.from({ length: 28 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xd9d9d6, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.vida = 0; this.escena.add(s); return s; });
      this.llama = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffa040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.llama.scale.setScalar(.035); this.llama.visible = false; this.escena.add(this.llama);
      this.escena.add(g); this.tHumo = 0;
    }
    const on = this.cigarro > 0 && this.modo !== 'oculto' && this.visor == null; this.cig.visible = on; if (!on && this.llama) this.llama.visible = false;
    if (on) {
      this.cigarro -= dt; if (this.cigarro <= 0) this.mundo?.di?.('Se acabó el cigarrillo.');
      this.g.updateMatrixWorld(true); const E = this.esq, pos = (i) => E.huesos[i].getWorldPosition(new THREE.Vector3()), th = this.g.rotation.y, f = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
      const b = pos(E.idx.Head), B = this.boca || { f: .155, y: .03 }; b.addScaledVector(f, B.f).y += B.y; // la boca, respecto al hueso de la cabeza
      // El cigarrillo va entre los dedos de la mano derecha (sigue la dirección antebrazo → mano); solo llega a la boca en las caladas
      const mano = pos(E.idx.RMano), dir = mano.clone().sub(pos(E.idx.RAnte)).normalize(); this.cig.position.copy(mano).addScaledVector(dir, .075); this.cig.lookAt(this.cig.position.clone().add(dir));
      const punta = this.cig.position.clone().addScaledVector(dir, .108), A = this.anim, tt = A.tt, enciende = A.torso === 'encender' && !A.torsoTerminado, fuma = A.torso === 'calada' && !A.torsoTerminado;
      this.llama.visible = enciende && tt > 1.6 && tt < 2.4; if (this.llama.visible) { this.llama.position.copy(pos(E.idx.LMano)).addScaledVector(f, .05).y += .05; this.llama.scale.setScalar(.03 + Math.random() * .012); }
      if (!enciende && !fuma && (this.tCalada -= dt) <= 0 && !this.mirando && !this.rendido && (this.modo === 'pie' || this.modo === 'coche') && (!A.torso || A.torsoTerminado)) { A.ponTorso('calada', .2, true); this.tCalada = 6 + Math.random() * 4; this.soplo = false; }
      this.brasa.material.color.setHex((fuma && tt > .7 && tt < 1.5) || (enciende && tt > 2 && tt < 2.6) ? 0xffb04a : 0xff4a12);
      if ((this.tHumo -= dt) <= 0) { this.tHumo = .22; this._bocanada(punta, .04, .4); }
      if (fuma && tt > 1.7 && !this.soplo) { this.soplo = true; this.sonido?.pon('calada'); for (let k = 0; k < 4; k++) this._bocanada(b.clone().addScaledVector(f, .05 + k * .05), .09, .75, f); }
    }
    for (const s of this.humo || []) if (s.vida > 0) { s.vida -= dt; const k = 1 - s.vida / s.dur; s.position.y += dt * .22; s.position.addScaledVector(s.v, dt); s.scale.setScalar(s.ini + k * .32); s.material.opacity = s.op * (1 - k); if (s.vida <= 0) s.visible = false; }
  }
  _bocanada(p, tam, op, f) { const s = this.humo.find(q => q.vida <= 0) || this.humo[0]; s.position.copy(p); s.ini = tam; s.op = op; s.dur = s.vida = 2.2; s.v = f ? f.clone().multiplyScalar(.35) : new THREE.Vector3((Math.random() - .5) * .05, 0, (Math.random() - .5) * .05); s.visible = true; }
  _pie(dt, en, cam) {
    if (this.auto) { this.aviso = ''; return this.auto(dt); } // lo mueve una acción de misión (systems/acciones.js)
    if (en.pulsada('Space')) { this.rendido = !this.rendido; this.agachado = false; }
    if (en.pulsada('KeyC') && !this.rendido) this.agachado = !this.agachado;
    const a = this.anim, ad = en.eje('KeyW', 'KeyS'), la = en.eje('KeyA', 'KeyD'), hay = (ad || la) && !this.rendido;
    const apunta = en.apunta && !this.rendido && !this.desarmado && !this.esp.blanca; this.mirando = apunta; // desarmado: en la cárcel (solo armas blancas)
    const guardia = en.apunta && !this.rendido && this.esp.blanca; this.bloqueando = guardia && this.armaId === 'punos'; this.enGuardia = guardia; // con los puños, la guardia para los golpes
    const corre = hay && en.tiene('ShiftLeft') && !apunta && !guardia; if (corre) this.agachado = false;
    const meta = !hay ? 0 : this.agachado ? 1.3 : corre ? 5.2 : apunta || guardia ? 1.5 : 1.9;
    this.vel += (meta - this.vel) * (1 - Math.exp(-dt * 9)); if (this.vel < .03) this.vel = 0;
    if (hay) this.rumbo = Math.atan2(la, ad) + cam.yaw;
    if (apunta) this.th += angDif(cam.yaw, this.th) * (1 - Math.exp(-dt * 16)); else if (hay) this.th += angDif(this.rumbo, this.th) * (1 - Math.exp(-dt * 11));
    if (this.vel) { const r = this.rumbo ?? this.th; this.x += Math.sin(r) * this.vel * dt; this.z += Math.cos(r) * this.vel * dt; }
    this._choca(); 
    // Animación de base. Si se apunta andando hacia atrás, el paso va al revés
    const atras = apunta && Math.cos(angDif(this.rumbo ?? 0, this.th)) < -.3 ? -1 : 1;
    const cava = this.cavando; this.cavando = false; // lo pone el modo historia mientras excavas
    if (cava) a.pon('excavar', .2);
    else if (this.rendido) a.pon('rendirse', .4);
    else if (this.vel > 3.2) { a.pon('correr'); this.ritmo = this.vel / 3.6; }
    else if (this.vel > .25) { a.pon(this.agachado ? 'andar_agachado' : 'andar'); this.ritmo = atras * this.vel / (this.agachado ? 1.1 : 1.65); }
    else a.pon(this.agachado ? 'agacharse' : 'quieto', .28);
    // Arma
    if (en.pulsada('KeyQ')) this.siguienteBlanca();
    for (const [k, id] of Object.keys(ARMAS).filter(q => !ARMAS[q].blanca).entries()) if (!this.desarmado && en.pulsada('Digit' + (k + 1)) && this.inv.armas.includes(id) && id !== this.armaId) this.equipa(id);
    const recarga = a.torso === 'recargar' && !a.torsoTerminado;
    if (this.rendido) a.ponTorso(null);
    else if (this.esp.blanca) { // cuerpo a cuerpo: clic izquierdo = golpe
      if (en.dispara && !this.espera) { const an = ATAQUE[this.armaId] || 'golpe'; this.espera = this.esp.cad; a.ponTorso(an, .05, true); this.tGolpe = an === 'porrazo' ? .32 : an === 'tajo' ? .1 : .01; }
      else if (ATAQUES.includes(a.torso) && !a.torsoTerminado) { }
      else if (guardia) a.ponTorso('guardia', .12);
      else if (!['impacto', 'encender', 'calada', ...ATAQUES].includes(a.torso) || a.torsoTerminado) a.ponTorso(null, .25);
      if (this.tGolpe > 0 && (this.tGolpe -= dt) <= 0) { this.sonido?.pon('golpe'); this.mundo?.golpe?.(this, this.fuerza > 1 ? { ...this.esp, dano: this.esp.dano * this.fuerza } : this.esp); } /* fuerza: las pesas de Cala Negra */ /* el golpe llega cuando el brazo baja */
    }
    else if (recarga) { }
    else {
      if (a.torso === 'recargar') { const n = Math.max(0, Math.min(this.esp.cap - this.balas, this.reserva)); this.balas += n; this.reserva -= n; }
      if (en.pulsada('KeyR') && this.balas < this.esp.cap && this.reserva) { a.ponTorso('recargar'); this.sonido?.pon('recarga'); }
      else if (apunta) {
        const L = LARGAS.includes(this.armaId), AP = L ? 'apuntar_larga' : 'apuntar', DS = L ? 'disparar_larga' : 'disparar';
        if ((en.dispara || (this.esp.auto && en.mantiene && this.balas)) && !this.espera) { if (this.balas) { this._dispara(cam); a.ponTorso(DS, .05, true); } else if (this.reserva) { a.ponTorso('recargar'); this.sonido?.pon('recarga'); } else this.sonido?.pon('vacio'); }
        else if (a.torso !== DS || a.torsoTerminado) a.ponTorso(AP, .18);
      } else if (!['impacto', 'encender', 'calada'].includes(a.torso) || a.torsoTerminado) a.ponTorso(LARGAS.includes(this.armaId) && this.modo === 'pie' ? 'portar' : null, .25);
    }
    // Interacciones: contenedor, ropa, coche
    if (!this.rendido && this.mundo.interaccion(this, en)) return;
    if (this.rendido) { this.aviso = 'Espacio: bajar las manos'; return; }
    let mejor = null, d = 3; for (const c of this.coches) { const q = Math.min(...c.circulos().map(k => Math.hypot(k.x - this.x, k.z - this.z))); if (q < d) { d = q; mejor = c; } }
    if (mejor && Math.abs(mejor.v) < 5) { this.aviso = mejor.robado || mejor.propio || mejor === this.suyo ? 'E: entrar en el coche' : 'E: robar el coche'; if (en.pulsada('KeyE')) { this.mundo.roba(mejor); this._entra(mejor); } }
  }
  _choca() {
    const r = .34; this.ciudad.col.resolver(this, r);
    for (const c of this.coches) for (const k of c.circulos()) { const dx = this.x - k.x, dz = this.z - k.z, d = Math.hypot(dx, dz) || .01; if (d < 1.28) { this.x = k.x + dx / d * 1.28; this.z = k.z + dz / d * 1.28; } }
    // Las personas no se atraviesan: chocas con ellas. En la cárcel, a un preso de mal humor (o al que empujas mucho) le sienta mal
    for (const p of this.mundo?.cuerpos?.() || []) { const dx = this.x - p.x, dz = this.z - p.z, d = Math.hypot(dx, dz) || .01, toca = d < .66;
      if (toca) { this.x = p.x + dx / d * .66; this.z = p.z + dz / d * .66; }
      if (toca && !p._toca && p.preso && !p.hostil && !p.guardia && !p.esFlaco && p.modo !== 'publico') { p.roces = (p.roces || 0) + 1; if ((p.malHumor ??= Math.random() < .3) || p.roces >= 3) { this.mundo.alGolpear?.(p, false); this.mundo.di?.('«¿Qué empujas?» Se ha cabreado contigo.'); } }
      p._toca = toca; }
    this.ciudad.col.resolver(this, r);
    const l = this.ciudad.limites; if (this.x < 1000) { this.x = Math.max(l.x0, Math.min(l.x1, this.x)); this.z = Math.max(l.z0, Math.min(l.z1, this.z)); }
    this.y += (this.ciudad.suelo(this.x, this.z) - this.y) * .25;
  }
  _dispara(cam) {
    const A = this.esp; this.balas--; this.espera = A.cad; this.sonido?.pon(this.inv.silenciador ? 'disparo_silenciado' : 'disparo' + (this.armaId === 'pistola' ? '' : '_' + this.armaId)); this.tDisparo = 0;
    for (let k = 0; k < (A.perdigones || 1); k++) this._bala(cam, A, k > 0);
    this.arma.getWorldPosition(this.luz.position); this.luz.intensity = 30;
    cam.pitch -= .018 * A.retro; cam.yaw += (Math.random() - .5) * .012 * A.retro; cam.sacudida = .03 * Math.min(2, A.retro); // retroceso
  }
  // Una bala (o un perdigón): busca el blanco y deja la marca en la pared
  _bala(cam, A, perdigon) {
    const o = cam.cam.position.clone(), d = cam.dir(); if (A.disp) { d.x += (Math.random() - .5) * A.disp * 2; d.y += (Math.random() - .5) * A.disp * 2; d.z += (Math.random() - .5) * A.disp * 2; d.normalize(); } let t = this.ciudad.col.rayo(o, d, 150);
    if (d.y < 0) t = Math.min(t, (o.y - this.y) / -d.y);
    const blanco = this.mundo.impacto(o, d, t, perdigon); if (blanco) t = blanco;
    const p = o.clone().addScaledVector(d, t - .01);
    if (t < 150 && !blanco) { const q = new THREE.Object3D(); q.position.copy(p); const e = [.02, .02]; // normal: se busca el lado de la caja que se ha tocado
      let n = new THREE.Vector3(0, 1, 0); for (const c of this.ciudad.col.cerca(p.x, p.z)) { if (p.y > c.h) continue; for (const [v, nx, nz] of [[p.x - c.x0, -1, 0], [p.x - c.x1, 1, 0], [p.z - c.z0, 0, -1], [p.z - c.z1, 0, 1]]) if (Math.abs(v) < e[0] && p.x > c.x0 - .02 && p.x < c.x1 + .02 && p.z > c.z0 - .02 && p.z < c.z1 + .02) n.set(nx, 0, nz); }
      q.position.addScaledVector(n, .02); q.lookAt(q.position.clone().add(n)); q.updateMatrix(); this.marcas.setMatrixAt(this.nMarca % 60, q.matrix); this.nMarca++; this.marcas.count = Math.min(60, this.nMarca); this.marcas.instanceMatrix.needsUpdate = true; }
  }
  // Golpe o bala: lo usarán la policía y las misiones
  // tipo 'golpe': puñetazo o arma blanca; con la guardia de puños se para casi todo
  herir(n, tipo) { if (tipo === 'golpe' && this.bloqueando && this.modo === 'pie') { this.sonido?.pon('paso_suave'); return; } /* con la guardia de puños no entra nada */
    if (this.chaleco > 0) { const q = Math.min(this.chaleco, n * .6); this.chaleco -= q; n -= q; } this.tHerido = .5; this.vida = Math.max(0, this.vida - n); if (!this.vida && (this.modo === 'pie' || this.modo === 'coche') && this.modo !== 'herido') { if (this.coche) { const p = this.coche.punto(1.6, -.1); this.coche.vx = this.coche.vz = 0; this.coche.ocupado = false; this.coche = null; this.x = p.x; this.z = p.z; } this.modo = 'herido'; this.anim.ponTorso(null); this.anim.pon('caer_herido'); } else if (this.modo === 'pie') this.anim.ponTorso('impacto', .06, true); }
  oculta(sitio) { this.modo = 'oculto'; this.sitio = sitio; this.volver = { x: this.x, z: this.z }; this.x = sitio.x; this.z = sitio.z; this.vel = 0; this.agachado = false; this.anim.ponTorso(null); this.anim.pon('agacharse'); }
  _oculto(dt, en) { this.aviso = 'Escondido · E: salir'; if (en.pulsada('KeyE')) { this.modo = 'pie'; this.x = this.volver.x; this.z = this.volver.z; } }
  vistete(n) { this.ropa = n; this.tinte(ROPA[n]); }
  detener() { if (this.coche) { const p = this.coche.punto(1.42, -.1); this.coche.vx = this.coche.vz = 0; this.coche.ocupado = false; this.coche = null; this.x = p.x; this.z = p.z; } this.modo = 'detenido'; this.vel = 0; this.rendido = false; this.anim.ponTorso(null); this.anim.pon('esposado', .4); }
  revive(x, z) { this.visor = null; if (this.coche) { this.coche.ocupado = false; this.coche = null; } Object.assign(this, { x, z, y: .15, th: Math.PI, modo: 'pie', vida: 100, vel: 0, rendido: false, agachado: false }); this.anim.ponTorso(null); this.anim.pon('quieto'); }
  _entra(c) { this.coche = c; c.ocupado = true; this.modo = 'entrando'; this.tt = 0; this.agachado = false; this.anim.ponTorso(null); this.de = { x: this.x, z: this.z, th: this.th }; c.puertaObj = 1; }
  _transicion(dt) {
    if (this.modo === 'herido' || this.modo === 'detenido') return;
    const c = this.coche, pu = c.punto(1.42, -.1), si = c.punto(.38, -.25), mez = (a, b, k) => a + (b - a) * k; this.tt += dt; c.pinta(dt);
    if (this.modo === 'entrando') {
      const ta = Math.max(.35, Math.hypot(pu.x - this.de.x, pu.z - this.de.z) / 2.4);
      if (this.tt < ta) { // camina a la puerta; si está al otro lado, rodea por delante
        const k = this.tt / ta, loc = (q) => ({ x: (q.x - c.x) * Math.cos(c.th) - (q.z - c.z) * Math.sin(c.th), z: (q.x - c.x) * Math.sin(c.th) + (q.z - c.z) * Math.cos(c.th) }), L = loc(this.de);
        let p; if (L.x < .9) { const m = c.punto(L.x * .5, L.z < -1.3 ? -3.2 : 3.2), u = 1 - k; p = { x: u * u * this.de.x + 2 * u * k * m.x + k * k * pu.x, z: u * u * this.de.z + 2 * u * k * m.z + k * k * pu.z }; } else p = { x: mez(this.de.x, pu.x, k), z: mez(this.de.z, pu.z, k) };
        const dx = p.x - this.x, dz = p.z - this.z; if (Math.hypot(dx, dz) > .003) this.th += angDif(Math.atan2(dx, dz), this.th) * Math.min(1, dt * 10); this.x = p.x; this.z = p.z; this.anim.pon('andar'); this.ritmo = 1.4;
      } else { const k = Math.min(1, (this.tt - ta) / 1), s = k * k * (3 - 2 * k); this.anim.pon('entrar_coche', .25); this.x = mez(pu.x, si.x, s); this.z = mez(pu.z, si.z, s); this.th += angDif(c.th, this.th) * Math.min(1, dt * 8); this.y += (c.y - this.y) * .2; if (k >= 1) { c.puertaObj = 0; this.modo = 'coche'; this.anim.pon('conducir', .3); } }
    } else {
      const k = Math.min(1, this.tt / .9), s = k * k * (3 - 2 * k), o = this.sal; this.x = mez(si.x, o.x, s); this.z = mez(si.z, o.z, s); this.th = c.th;
      if (k >= 1) { c.puertaObj = 0; c.ocupado = false; this.modo = 'pie'; this.coche = null; this.vel = 0; this.anim.pon('quieto', .3); }
    }
  }
  _conduce(dt, en, cam) {
    const c = this.coche, e = { gas: en.eje('KeyW', 'KeyS'), dir: en.eje('KeyA', 'KeyD'), mano: en.tiene('Space') };
    // pasos fijos para que no dependa de los fps
    let golpe = 0; const n = Math.max(1, Math.ceil(dt / .0084)); for (let i = 0; i < n; i++) golpe = Math.max(golpe, c.paso(dt / n, e, this.ciudad, this.coches));
    if (golpe > 9) this.mundo?.accidente?.('choque');
    if (golpe > 5) { this.sonido?.pon(golpe > 9 ? 'choque' : 'golpe'); cam.sacudida = Math.min(.4, golpe * .02); if (golpe > 12) this.vida = Math.max(5, this.vida - golpe * .5); }
    this.x = c.x; this.z = c.z; this.y = c.y; this.th = c.th; this.anim.estado.dir = c.giro / .3;
    cam.sinRaton += dt; if (cam.sinRaton > 1.2 && Math.abs(c.v) > 3) cam.yaw += angDif(c.th + (c.v < 0 ? Math.PI : 0), cam.yaw) * (1 - Math.exp(-dt * 2.2));
    if (Math.abs(c.v) < 4) { this.aviso = 'E: salir'; if (en.pulsada('KeyE')) {
      // sale por la izquierda; si está tapada, por la derecha
      for (const lado of [1.42, -1.42]) { const p = c.punto(lado, -.1), q = { ...p }; if (!this.ciudad.col.resolver(q, .34) && !this.coches.some(o => o !== c && o.circulos().some(k => Math.hypot(k.x - p.x, k.z - p.z) < 1.28))) { c.vx = c.vz = c.v = 0; this.sal = p; this.modo = 'saliendo'; this.tt = 0; c.puertaObj = lado > 0 ? 1 : 0; const s = c.punto(.38, -.25); this.x = s.x; this.z = s.z; this.anim.pon('salir_coche', .2); break; } }
      if (this.modo === 'coche') this.aviso = 'No hay sitio para salir'; } }
  }
  alternaVisor() { if (this.modo !== 'pie') return; if (this.visor == null) { this.visor = 0; this.anim.ponTorso(null); this._pontVisor(); } else { this.visor = null; this.anim.pon('quieto'); } }
  _pontVisor() { const n = this.nombres[this.visor]; this.anim.ponTorso(null); if (CATALOGO[n].torso) { this.anim.pon('quieto'); this.anim.ponTorso(n, .2, true); } else this.anim.pon(n); this.esperaV = 0; }
  _visor(dt, en) {
    const n = this.nombres.length; this.ritmo = this.nombres[this.visor] === 'correr' ? 1.4 : 1;
    if (en.pulsada('ArrowRight')) { this.visor = (this.visor + 1) % n; this._pontVisor(); }
    if (en.pulsada('ArrowLeft')) { this.visor = (this.visor + n - 1) % n; this._pontVisor(); }
    const d = CATALOGO[this.nombres[this.visor]].dur; this.esperaV += dt; if (d && this.esperaV > d + 1) { this.esperaV = 0; this.anim._corte(.2); this.anim.t = this.anim.tt = 0; }
  }
}
