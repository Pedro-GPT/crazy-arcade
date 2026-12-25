// El juego: jugador, combate, monstruos, sustos, motor y huida.
(function () {
'use strict';
const C = window.Contenido, G = window.Graficos, S = window.Sonido, R = THREE, OBJ = C.OBJ, PI = Math.PI;
const $ = id => document.getElementById(id), lim = (v, a, b) => Math.max(a, Math.min(b, v)), azar = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), uno = l => l[Math.floor(Math.random() * l.length)];
const giro = a => Math.atan2(Math.sin(a), Math.cos(a));
const DIF = [{ n: 'Cadete', dano: .55, vida: .75 }, { n: 'Guerrero', dano: 1, vida: 1 }, { n: 'Pesadilla', dano: 1.5, vida: 1.25 }];
const HUIDA = [240, 180, 140], GUARDADO = 'sl_partida';

const ren = new R.WebGLRenderer({ canvas: $('lienzo'), antialias: true, powerPreference: 'high-performance' });
ren.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5)); ren.autoClear = false; ren.shadowMap.enabled = true; ren.shadowMap.type = R.PCFSoftShadowMap; ren.toneMapping = R.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15;
G.preparar();
const cam = new R.PerspectiveCamera(74, 1, .04, 60); cam.rotation.order = 'YXZ';
const manos = G.manos();
const luzDia = new R.HemisphereLight(0xe4f0ff, 0x8a8478, 2.2); let final = null, repite = false, despega, esc, mapa, nave, luz, E = null, modo = 'menu', dif = +(localStorage.getItem('sl_dif') || 1);
const talla = () => { ren.setSize(innerWidth, innerHeight, false); cam.aspect = manos.cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); manos.cam.updateProjectionMatrix(); }; addEventListener('resize', talla); talla();

// ---------- empezar ----------
function montar(g) { // g: partida guardada o null
  document.body.classList.remove('tierra'); cam.near = .04; cam.far = 60; cam.updateProjectionMatrix(); manos.esc.remove(luzDia); clearTimeout(despega); if (esc) esc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  esc = new R.Scene(); esc.background = new R.Color(0); esc.fog = new R.FogExp2(0x000000, .045);
  mapa = window.Mapa.crear(); const puestos = C.amueblar(mapa); nave = G.nave(mapa, puestos); esc.add(nave.g);
  nave.motor = puestos.find(p => p.t === 'motor').malla; nave.reactor = puestos.find(p => p.t === 'reactor').malla; nave.huecos = nave.motor.huecos;
  luz = { amb: new R.HemisphereLight(0x8fb0d0, 0x20180f, .1), traje: new R.PointLight(0x9fc8ff, 3.2, 7, 1.7), foco: new R.SpotLight(0xfff0d2, 0, 26, .5, .55, 1.4), tiro: new R.PointLight(0xffc27a, 0, 16, 1.6), sala: [], bengala: [] };
  luz.foco.castShadow = true; luz.foco.shadow.mapSize.set(1024, 1024); luz.foco.shadow.camera.near = .15; luz.foco.shadow.bias = -.002; luz.foco.shadow.normalBias = .03;
  for (let i = 0; i < 4; i++) { const l = new R.PointLight(0xffffff, 0, 11, 1.7); luz.sala.push(l); esc.add(l); } for (let i = 0; i < 2; i++) { const l = new R.PointLight(0xff4a30, 0, 14, 1.5); luz.bengala.push(l); esc.add(l); }
  esc.add(luz.amb, luz.traje, luz.foco, luz.foco.target, luz.tiro);
  luz.fijas = C.LUCES.map(([x, y, c, t, h]) => { const [cx, cz] = mapa.centro(x, y), m = G.brillo(c, 1); let ly = h; const s = mapa.en(x, y).sala; const b = t === 'fuego' ? null : G.pon(esc, G.caja(.36, .08, .12), m, cx, Math.min(h + .12, s ? s.t - .06 : h), cz); return { x: cx, y: ly, z: cz, c: new R.Color(c), t, b, m, f: Math.random() * 9 }; });
  part.crear();
  const [ix, iz] = mapa.centro(...C.INICIO);
  E = { x: ix, z: iz, ry: PI * .15, rx: 0, y: 1.62, vida: 100, bat: 100, linterna: false, encendida: false, detector: false, llaves: {}, mun: { balas: 0, cartuchos: 0, plasma: 0 }, inv: [{ t: 'punos', n: 1 }], sel: 0, puestas: [], fase: 0, arranque: 0, cuenta: HUIDA[dif], t: 0, muertes: 0, golpes: 0, cogidas: {}, muertos: {}, salas: {}, dif,
    ataque: 0, enfria: 0, recarga: 0, cura: 0, mano: 1, bamb: 0, paso: 0, vx: 0, vz: 0, sacude: 0, patada: 0, agachado: false, herida: 0, susto: 55, mant: 0, campoT: 0, peligro: 0, muerto: 0, bip: 0 };
  E.cosas = []; E.monstruos = []; E.vuelan = []; E.bengalas = []; E.acidos = [];
  if (g) { ['x', 'z', 'ry', 'vida', 'bat', 'linterna', 'detector', 'llaves', 'mun', 'inv', 'puestas', 't', 'muertes', 'cogidas', 'muertos', 'salas', 'dif', 'fase', 'cuenta'].forEach(k => { if (g[k] !== undefined) E[k] = g[k]; }); E.encendida = E.linterna; g.puertas.forEach(i => { mapa.puertas[i].forzada = true; }); g.rejas.forEach(i => { mapa.rejillas[i].abierta = true; G.tiraReja(nave.rejas.find(h => h.r.i === i)); }); }
  C.COSAS.forEach(([t, x, y], i) => { if (!E.cogidas[i]) { const [cx, cz] = mapa.centro(x, y); ponCosa({ t, id: i, n: 1 }, cx, cz); } });
  if (g && g.sueltas) g.sueltas.forEach(s => ponCosa(s.i, s.x, s.z));
  C.NIDOS.forEach(([t, x, y], i) => { if (!E.muertos[i]) { const [cx, cz] = mapa.centro(x, y); if (Math.hypot(cx - E.x, cz - E.z) > 7) nace(t, cx, cz, { nido: i }); } });
  if (E.fase === 2) nace('reina', ...mapa.centro(33, 37), { caza: true });
  E.puestas.forEach(ponEnMotor); ponEnMano(0); campos(); objetivo(); pintaInv();
}
function guardar() {
  const o = {}; ['x', 'z', 'ry', 'vida', 'bat', 'linterna', 'detector', 'llaves', 'mun', 'inv', 'puestas', 't', 'muertes', 'cogidas', 'muertos', 'salas', 'dif', 'fase', 'cuenta'].forEach(k => o[k] = E[k]); o.vida = Math.max(o.vida, 40); if (o.fase === 1) o.fase = 0; o.cuenta = Math.max(o.cuenta, 120);
  o.puertas = mapa.puertas.filter(p => p.forzada).map(p => p.i); o.rejas = mapa.rejillas.filter(r => r.abierta).map(r => r.i); o.sueltas = E.cosas.filter(c => c.item.id === undefined).map(c => ({ i: c.item, x: c.x, z: c.z }));
  try { localStorage.setItem(GUARDADO, JSON.stringify(o)); } catch (e) { return; } $('guardado').className = 'ver'; setTimeout(() => $('guardado').className = '', 1500);
}
const leer = () => { try { return JSON.parse(localStorage.getItem(GUARDADO)); } catch (e) { return null; } };

// ---------- textos ----------
let avisoT; const aviso = (t, s = 3.2) => { const e = $('aviso'); e.textContent = t; e.className = 'ver'; clearTimeout(avisoT); avisoT = setTimeout(() => e.className = '', s * 1000); };
const SITIO = { inyector: 'Laboratorio', bobina: 'Cuarentena', valvula: 'Refrigeración', nucleo: 'Reactor' };
const lleva = t => E.inv.some(i => i.t === t);
function objetivo() {
  let t; const faltan = C.PIEZAS.filter(p => !E.puestas.includes(p) && !lleva(p)), encima = C.PIEZAS.filter(lleva);
  if (E.fase === 3) t = ''; else if (E.fase === 2) t = '¡El motor va a estallar! Corre al hangar y sube a la nave de repuesto'; else if (E.fase === 1) t = 'Aguanta en la sala de motores hasta que arranque'; else if (E.puestas.length === 4) t = 'Arranca el motor en la consola';
  else if (!E.salas.p5 && !E.salas.p2 && !E.salas.enfermeria && !E.salas.laboratorio) t = 'La puerta está atascada. Sal por la rejilla del aire'; else if (!faltan.length) t = 'Lleva las piezas a la sala de motores (popa)'; else t = `Piezas del motor ${4 - faltan.length}/4 · Faltan en: ${faltan.map(p => SITIO[p]).join(', ')}` + (encima.length ? ' · Llevas ' + encima.length : '');
  $('objetivo').textContent = t;
}
function pintaInv() {
  $('inv').innerHTML = E.inv.map((i, k) => { const o = OBJ[i.t]; let x = ''; if (o.clase === 'fuego') x = `${i.car}/${E.mun[o.bala]}`; else if (o.junta) x = '×' + i.n; else if (o.aguante) x = Math.ceil(i.dur / o.aguante * 100) + '%'; return `<div class="${k === E.sel ? 'sel ' : ''}${o.clase}" data-k="${k}"><b>${k + 1}</b>${o.n}<i>${x}</i></div>`; }).join('');
}

// ---------- partículas ----------
const part = { n: 420, crear() { const g = new R.BufferGeometry(); this.p = new Float32Array(this.n * 3).fill(-99); this.c = new Float32Array(this.n * 3); this.v = Array.from({ length: this.n }, () => ({ t: 0 })); this.i = 0; g.setAttribute('position', new R.BufferAttribute(this.p, 3)); g.setAttribute('color', new R.BufferAttribute(this.c, 3)); this.m = new R.Points(g, new R.PointsMaterial({ size: .045, vertexColors: true, transparent: true, blending: R.AdditiveBlending, depthWrite: false })); this.m.frustumCulled = false; esc.add(this.m); },
  suelta(x, y, z, k, col, f = 2, vida = .7, sube = 1) { const c = new R.Color(col); for (let j = 0; j < k; j++) { const i = this.i = (this.i + 1) % this.n, v = this.v[i]; this.p.set([x, y, z], i * 3); this.c.set([c.r, c.g, c.b], i * 3); v.x = azar(-f, f); v.y = azar(-f * .3, f) * sube; v.z = azar(-f, f); v.t = azar(.4, 1) * vida; } },
  paso(dt) { for (let i = 0; i < this.n; i++) { const v = this.v[i]; if (v.t <= 0) continue; v.t -= dt; v.y -= 7 * dt; const k = i * 3; this.p[k] += v.x * dt; this.p[k + 1] = Math.max(.02, this.p[k + 1] + v.y * dt); this.p[k + 2] += v.z * dt; if (v.t <= 0) this.p[k + 1] = -99; } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.color.needsUpdate = true; } };

// ---------- objetos ----------
function ponCosa(item, x, z) { const m = G.cosaSuelo(item.t, OBJ[item.t].clase); m.position.set(x, 0, z); esc.add(m); const c = { item, x, z, m }; E.cosas.push(c); return c; }
const esArma = t => ['golpe', 'fuego'].includes(OBJ[t].clase) && t !== 'punos';
function coger(c) {
  const t = c.item.t, o = OBJ[t]; let clave = false;
  if (o.clase === 'municion') { E.mun[t] += o.da; aviso(`+${o.da} ${o.n.toLowerCase()}`); }
  else if (o.clase === 'equipo') { if (t === 'bateria') { if (E.bat > 95 && E.linterna) return aviso('La linterna ya está cargada'); E.bat = Math.min(100, E.bat + 60); aviso('Batería: linterna recargada'); } else if (t === 'linterna') { E.linterna = E.encendida = true; clave = true; aviso('¡Linterna! F para encender y apagar. Con luz ves… y te ven', 5); } else if (t === 'detector') { E.detector = true; clave = true; aviso('Detector de movimiento: pita cuando algo se mueve cerca', 5); } else { E.llaves[t] = true; clave = true; aviso(`${o.n}: abre las puertas con luz ${t}`, 4); } }
  else {
    const ya = o.junta && E.inv.find(i => i.t === t);
    if (ya) ya.n++; else {
      if (esArma(t) && E.inv.filter(i => esArma(i.t)).length >= 6) { let k = E.sel; if (!esArma(E.inv[k].t)) k = E.inv.findIndex(i => esArma(i.t)); const f = E.inv.splice(k, 1)[0]; ponCosa(f, E.x, E.z); }
      const it = { ...c.item, n: c.item.n || 1 }; delete it.id; if (o.aguante && it.dur === undefined) it.dur = o.aguante; if (o.cargador && it.car === undefined) it.car = o.cargador; E.inv.push(it); const eraPuno = E.inv[E.sel] ? E.inv[E.sel].t === 'punos' : true;
      if (eraPuno && t !== 'kit' || o.clase === 'pieza') ponEnMano(E.inv.length - 1); else if (E.sel >= E.inv.length) ponEnMano(0);
    }
    aviso(o.clase === 'pieza' ? `¡${o.n}! Pieza del motor conseguida` : t === 'kit' ? 'Kit de curas (Q para curarte)' : t === 'bengala' ? 'Bengala (clic derecho para lanzarla)' : o.n, o.clase === 'pieza' ? 5 : 2.5); clave = clave || o.clase === 'pieza' || o.clase === 'fuego';
  }
  S.toca(o.clase === 'pieza' ? 'pieza' : 'coge'); esc.remove(c.m); E.cosas.splice(E.cosas.indexOf(c), 1); if (c.item.id !== undefined) E.cogidas[c.item.id] = 1; if (E.inv[E.sel] === undefined) ponEnMano(0); objetivo(); pintaInv(); if (clave) guardar();
}
let enMano = null;
function ponEnMano(k) { if (!E.inv.length) return; E.sel = (k + E.inv.length) % E.inv.length; E.recarga = 0; E.cura = 0; if (enMano) manos.der.puno.remove(enMano); const t = E.inv[E.sel].t; enMano = null; if (t !== 'punos') { enMano = G.objeto(t); if (OBJ[t].clase === 'golpe' || OBJ[t].clase === 'pieza') { enMano.rotation.set(-.85, 0, .22); enMano.scale.setScalar(.72); } manos.der.puno.add(enMano); } E.saca = 1; pintaInv(); }
function gasta(it) { it.n--; if (it.n <= 0) { E.inv.splice(E.inv.indexOf(it), 1); ponEnMano(0); } pintaInv(); }
function lanzar() {
  const it = E.inv[E.sel], o = OBJ[it.t]; if (it.t === 'punos' || E.enfria > 0) return; if (it.t === 'kit') return curar(); if (o.clase === 'pieza') return aviso('¡No tires las piezas del motor!');
  const f = mira(), b = it.t === 'bengala', m = G.objeto(it.t); esc.add(m); E.vuelan.push({ item: b ? { t: 'bengala', n: 1 } : { ...it }, m, x: E.x, y: E.y - .1, z: E.z, vx: f.x * 11, vy: f.y * 11 + 2.2, vz: f.z * 11, enc: b, dano: b ? 15 : (o.dano || 25) * 1.5, vivo: true }); S.toca(b ? 'bengala' : 'aire'); E.enfria = .5; E.ataque = 1; E.golpeado = true; E.gesto = 'lanza';
  if (b) gasta(it); else { E.inv.splice(E.sel, 1); ponEnMano(0); }
}
function curar() { const k = E.inv.find(i => i.t === 'kit'); if (!k) return aviso('No te quedan kits de curas'); if (E.vida >= 100) return aviso('Estás a tope de vida'); if (E.cura <= 0) { E.cura = 1.1; S.toca('cura'); } }
function vuelan(dt) {
  E.vuelan = E.vuelan.filter(v => {
    v.vy -= 11 * dt; const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt; if (mapa.solido(nx, v.z)) { v.vx *= -.35; S.toca('metal', [v.x, v.y, v.z], .4); } else v.x = nx; if (mapa.solido(v.x, nz)) v.vz *= -.35; else v.z = nz; v.y += v.vy * dt; v.m.rotation.x += dt * 9; v.m.position.set(v.x, v.y, v.z);
    if (v.vivo) { const m = E.monstruos.find(m => !m.muerto && Math.hypot(m.x - v.x, m.z - v.z) < m.d.r + .25 && v.y < m.d.alto + .2); if (m) { v.vivo = false; danar(m, v.dano, v.vx, v.vz); v.vx *= -.2; v.vz *= -.2; if (v.item.dur) v.item.dur -= 3; } }
    if (v.y > .06) return true; ruido(v.x, v.z, 13); S.toca('metal', [v.x, .1, v.z], .7); esc.remove(v.m);
    if (v.enc) { const m = G.objeto('bengala'); m.rotation.z = PI / 2; m.position.set(v.x, .05, v.z); esc.add(m); E.bengalas.push({ x: v.x, z: v.z, t: 45, m }); } else if (v.item.dur === undefined || v.item.dur > 0) ponCosa(v.item, v.x, v.z); else { S.toca('roto', [v.x, .1, v.z]); }
    return false; });
  E.bengalas = E.bengalas.filter(b => { b.t -= dt; if (Math.random() < dt * 25) part.suelta(b.x, .1, b.z, 1, 0xff8855, 1.2, .5, 2.5); if (b.t <= 0) esc.remove(b.m); return b.t > 0; });
}

// ---------- combate ----------
const mira = () => { const c = Math.cos(E.rx); return { x: -Math.sin(E.ry) * c, y: Math.sin(E.rx), z: -Math.cos(E.ry) * c }; };
function rayo(x, y, z, d, max) { for (let l = .2; l < max; l += .12) { const px = x + d.x * l, py = y + d.y * l, pz = z + d.z * l, c = mapa.casilla(px, pz); if (py < 0 || py > (c.sala ? c.sala.t : c.tipo === 'v' ? 1 : 2.3)) return l; if (c.cajas && c.tipo === '.') { if (c.cajas.some(b => py < b.alto && px > b.x0 && px < b.x1 && pz > b.z0 && pz < b.z1)) return l; } else if (mapa.solido(px, pz)) return l; } return max; }
function atacar(culata) {
  if (E.enfria > 0 || E.cura > 0 || E.muerto) return; const it = E.inv[E.sel], o = OBJ[it.t];
  if (o.clase === 'fuego' && !culata) {
    if (E.recarga > 0) return; if (it.car > 0) return disparar(it, o); if (E.mun[o.bala] > 0) return recargar(); S.toca('clic'); aviso('Sin munición: a culatazos', 1.2);
  }
  E.ataque = 1; E.golpeado = false; E.gesto = 'golpe'; E.mano *= -1; E.enfria = o.ritmo && o.clase !== 'fuego' ? o.ritmo : .6; E.golpeT = E.enfria * .3; S.toca('aire');
}
function impacto() { // el momento en que el golpe llega
  const it = E.inv[E.sel], o = OBJ[it.t], al = o.alcance || 1.8, f = mira(); let dado = null, md = 9;
  E.monstruos.forEach(m => { if (m.muerto || m.y > 2) return; const d = dist(m, E) - m.d.r; if (d > al || d > md) return; const k = ((m.x - E.x) * f.x + (m.z - E.z) * f.z) / (Math.hypot(m.x - E.x, m.z - E.z) || 1) / (Math.hypot(f.x, f.z) || 1); if (k > (d < .5 ? .2 : .72) && mapa.ve(E.x, E.z, m.x, m.z)) { md = d; dado = m; } });
  if (dado) { danar(dado, (o.clase === 'fuego' ? o.culata : o.dano) * azar(.85, 1.15), f.x, f.z, o.clase === 'fuego' || o.dano > 25 ? 1.4 : .8); E.sacude = .12; S.toca(it.t === 'sarten' || it.t === 'extintor' || it.t === 'llave' || it.t === 'tuberia' ? 'metal' : 'carne', null, .5); S.toca('carne', [dado.x, 1, dado.z]);
    if (o.aguante) { it.dur--; if (it.dur <= 0) { S.toca('roto'); aviso(`Se te ha roto: ${o.n}`); E.inv.splice(E.sel, 1); ponEnMano(0); } else pintaInv(); } return; }
  const r = nave.rejas.find(h => !h.r.abierta && Math.hypot(h.r.x * 2 + 1 + mapa.DIR[h.r.d][0] - E.x, h.r.y * 2 + 1 + mapa.DIR[h.r.d][1] - E.z) < 1.6); if (r) return abreReja(r);
  const l = rayo(E.x, E.y, E.z, f, al); if (l < al) { S.toca('metal', null, .35); part.suelta(E.x + f.x * l, E.y + f.y * l, E.z + f.z * l, 4, 0xffcc66, 1.4, .3); ruido(E.x, E.z, 7); }
}
function disparar(it, o) {
  it.car--; E.enfria = o.ritmo; E.ataque = 1; E.golpeado = true; E.gesto = 'tiro'; E.patada = it.t === 'escopeta' ? .09 : .035; E.fogonazo = 1; E.colorTiro = it.t === 'cortador' ? 0x55f2ff : 0xffc27a; S.toca(it.t); ruido(E.x, E.z, it.t === 'cortador' ? 14 : 24); const heridos = new Map();
  for (let k = 0; k < o.perdigones; k++) { const f = mira(); f.x += azar(-o.abre, o.abre); f.y += azar(-o.abre, o.abre); f.z += azar(-o.abre, o.abre); const tope = rayo(E.x, E.y, E.z, f, 40), dan = [];
    E.monstruos.forEach(m => { if (m.muerto) return; const b = m.y, h = m.d.alto; [[.25, 1], [.55, 1], [.88, 1.8]].forEach(([q, x]) => { const px = m.x - E.x, py = b + h * q - E.y, pz = m.z - E.z, l = px * f.x + py * f.y + pz * f.z; if (l < 0 || l > tope + .3) return; const e = Math.hypot(px - f.x * l, py - f.y * l, pz - f.z * l); if (e < (x > 1 ? m.d.r * .6 : m.d.r * .95) + .04) { const y = dan.find(d => d.m === m); if (!y) dan.push({ m, l, x }); else if (x > y.x) y.x = x; } }); });
    dan.sort((a, b) => a.l - b.l); (o.atraviesa ? dan : dan.slice(0, 1)).forEach(d => heridos.set(d.m, (heridos.get(d.m) || 0) + o.dano * d.x * (it.t === 'escopeta' ? lim(1.3 - d.l / 16, .3, 1) : 1)));
    if (!dan.length || o.atraviesa) part.suelta(E.x + f.x * tope, E.y + f.y * tope, E.z + f.z * tope, it.t === 'escopeta' ? 2 : 7, E.colorTiro, 2, .35); if (it.t === 'cortador') for (let l = .8; l < tope; l += .35) part.suelta(E.x + f.x * l, E.y - .12 + f.y * l, E.z + f.z * l, 1, 0x33ddff, .25, .35); }
  const f = mira(); heridos.forEach((d, m) => danar(m, d, f.x, f.z, it.t === 'escopeta' ? 2 : .6)); pintaInv();
}
function recargar() { const it = E.inv[E.sel], o = OBJ[it.t]; if (o.clase !== 'fuego' || E.recarga > 0 || it.car >= o.cargador) return; if (!E.mun[o.bala]) return aviso('No te queda munición: ' + OBJ[o.bala].n.toLowerCase()); E.recarga = o.recarga; S.toca('recarga'); }
function danar(m, d, fx = 0, fz = 0, emp = .8) {
  if (m.muerto) return; m.vida -= d; m.brillo = .15; m.caza = true; m.memoria = 12; const l = Math.hypot(fx, fz) || 1, peso = m.t === 'bruto' ? .25 : m.t === 'reina' ? .1 : 1; m.ex = fx / l * 4 * emp * peso; m.ez = fz / l * 4 * emp * peso; if (peso === 1 && d > 12) m.aturde = .32; part.suelta(m.x, m.y + m.d.alto * .6, m.z, 12, m.t === 'espectro' ? 0x88aaff : 0xa8e030, 2, .8);
  if (m.vida <= 0) { m.muerto = .01; E.muertes++; if (m.nido !== undefined) E.muertos[m.nido] = 1; S.toca('muere', [m.x, 1, m.z]); part.suelta(m.x, m.d.alto / 2, m.z, 26, m.t === 'espectro' ? 0x88aaff : 0xa8e030, 3, 1.1); if (m.t === 'reina') aviso('¡Has matado a la Reina!', 5); } else if (Math.random() < .5) S.toca(m.t, [m.x, 1, m.z], .7);
}
function herir(d, de) { if (E.muerto || E.fase === 3) return; E.vida -= d * DIF[E.dif].dano; E.herida = 1; E.sacude = .3; E.golpes++; E.mant = 0; S.toca('herida'); if (E.vida <= 0) { E.vida = 0; morir(de); } }
function morir(de) { E.muerto = .01; E.causa = de; S.toca('susto'); S.calla(); }

// ---------- monstruos ----------
let idM = 0;
function nace(t, x, z, o = {}) { const c = G.criatura(t), d = C.MONSTRUOS[t]; const m = { t, d, id: idM++, x, z, y: 0, ry: azar(0, 6), vida: d.vida * DIF[E.dif].vida, c, v: 0, fase: azar(0, 6), golpe: 0, enfria: azar(.2, .8), piensa: 0, memoria: o.caza ? 15 : 0, ex: 0, ez: 0, aturde: 0, muerto: 0, voz: azar(2, 9), ...o }; c.g.position.set(m.x, m.y, m.z); c.g.visible = false; esc.add(c.g); E.monstruos.push(m); return m; }
function ruido(x, z, radio) { E.monstruos.forEach(m => { if (!m.muerto && Math.hypot(m.x - x, m.z - z) < radio) { const c = mapa.casilla(m.x, m.z); if ((m.d.grande ? E.campoG : E.campoP)[mapa.ix(c.x, c.y)] < 0) return; if (Math.hypot(E.x - x, E.z - z) < 2) { if (!m.caza) S.toca(m.t, [m.x, 1, m.z]); m.caza = true; m.memoria = Math.max(m.memoria, 7); } else if (!m.caza) { const q = mapa.casilla(x, z); if (q.tipo !== '#') { m.meta = mapa.campo(q.x, q.y, { conductos: !m.d.grande, rejas: true }, 30); m.metaT = 12; } } } }); }
// Cuerpo real de cada monstruo: medio ancho y alto en metros. Sirve para que no asome por paredes ni techos.
const CUERPO = { acechador: [.78, 2.05], reptador: [.42, .4], bruto: [1.05, 2.5], escupidor: [.95, 1.4], espectro: [.65, 2.05], reina: [1.5, 4.45] };
const ALCE = { acechador: 1, reptador: .3, bruto: 1.05, escupidor: 1.15, espectro: 1.25, reina: 2.2 }; // hasta dónde llegan por delante
const pared = (x, z) => { const c = mapa.casilla(x, z); return c.tipo === '#' || c.tipo === 'v' || (c.tipo === 'D' && mapa.solido(x, z)); };
const hueco = (x, z, dx, dz, max) => { for (let l = .1; l < max; l += .1) if (pared(x + dx * l, z + dz * l)) return l - .1; return max; };
function separa(m, dt) { // lo aparta de las paredes lo que ocupa su cuerpo, salvo al cruzar puertas y conductos
  const c = mapa.casilla(m.x, m.z); if (c.tipo !== '.') return; for (const d of mapa.DIRS) { const o = mapa.en(c.x + mapa.DIR[d][0], c.y + mapa.DIR[d][1]); if (o.tipo === 'D' || (o.tipo === 'v' && !m.d.grande)) { const [ox, oz] = mapa.centro(o.x, o.y), lado = mapa.DIR[d][0] ? Math.abs(m.z - oz) : Math.abs(m.x - ox); if (lado < .45) return; } }
  const rv = CUERPO[m.t][0] * (m.esc || 1); let px = 0, pz = 0; for (let i = 0; i < 12; i++) { const a = i * PI / 6, x = Math.cos(a), z = Math.sin(a), h = hueco(m.x, m.z, x, z, rv); if (h < rv) { px -= x * (rv - h); pz -= z * (rv - h); } } const l = Math.hypot(px, pz); if (l > .01) { const k = Math.min(l, 5 * dt) / l; mapa.mover(m, px * k, pz * k, m.d.grande ? .5 : Math.min(m.d.r, .42), m.d.grande); }
}
function cae(m) { // elige hacia dónde se desploma: el lado con más sitio
  const h = CUERPO[m.t][1] * (m.esc || 1), s = Math.sin(m.ry), c = Math.cos(m.ry), ops = [[-c, s, 0, 1], [c, -s, 0, -1], [s, c, 1, 0], [-s, -c, -1, 0]].map(([x, z, gx, gz]) => ({ x, z, gx, gz, l: hueco(m.x, m.z, x, z, h + .2) })).sort((a, b) => b.l - a.l), o = ops[0], falta = h + .1 - o.l; if (falta > 0) mapa.mover(m, -o.x * falta, -o.z * falta, .4, m.d.grande); 
  // y a lo ancho: se centra entre las paredes de los lados y, si aun así no cabe, queda encogido
  const an = CUERPO[m.t][0] * (m.esc || 1), der = hueco(m.x, m.z, -o.z, o.x, an), izq = hueco(m.x, m.z, o.z, -o.x, an), k = (der - izq) / (der < an && izq < an ? 2 : 1); if (k) mapa.mover(m, -o.z * k, o.x * k, .4, m.d.grande);
  let largo = h, lado = an; for (let l = 0; l <= h; l += .25) { const x = m.x + o.x * l, z = m.z + o.z * l; if (pared(x, z)) { largo = Math.max(.1, l - .25); break; } lado = Math.min(lado, hueco(x, z, -o.z, o.x, an), hueco(x, z, o.z, -o.x, an)); }
  o.k = Math.min(1, Math.max(.3, largo / h)); m.ancho = (m.esc || 1) * Math.min(1, Math.max(.4, lado / an)); return o;
}
function campos() { const c = mapa.casilla(E.x, E.z); E.campoP = mapa.campo(c.x, c.y, { conductos: true, rejas: true }); E.campoG = mapa.campo(c.x, c.y, { conductos: false, rejas: true }); }
function haciaDonde(m, f) { // la casilla vecina que acerca más
  const c = mapa.casilla(m.x, m.z), q = { conductos: !m.d.grande, rejas: true }; let v = f[mapa.ix(c.x, c.y)], mejor = null; if (v < 0) { v = 9999; }
  for (const d of mapa.DIRS) { const o = mapa.pasa(c, d, q); if (o) { const w = f[mapa.ix(o.x, o.y)]; if (w >= 0 && w < v) { v = w; mejor = o; } } } return mejor;
}
function monstruos(dt) {
  const enDucto = mapa.casilla(E.x, E.z).tipo === 'v'; let peligro = 0, cazan = 0;
  E.monstruos = E.monstruos.filter(m => {
    const p = m.d;
    if (m.muerto) { m.muerto += dt; const k = Math.min(1, m.muerto * 2.4), g = m.c.g, e = m.esc || 1, plano = m.t === 'escupidor' || m.t === 'reptador' || m.conducto; if (!m.lado) m.lado = plano || m.t === 'espectro' ? { gx: 0, gz: 0, k: 1 } : cae(m); m.recoge = 1; m.v = 0; m.golpe = 0; if (k < 1 && m.t !== 'espectro') m.c.anima(m, dt, E.t);
      g.rotation.order = 'YXZ'; g.rotation.set(m.lado.gx * k * 1.45, m.ry, m.lado.gz * k * 1.45); g.scale.set(m.ancho || e, e * (plano ? 1 - k * .55 : 1 - k * (1 - m.lado.k)), m.ancho || e); g.position.set(m.x, m.t === 'espectro' ? 0 : -Math.max(0, m.muerto - 5) * .3 + (plano ? 0 : k * p.r * .4), m.z); if (m.t === 'espectro') { m.vis = 1 - k; m.c.anima(m, dt, E.t); } if (m.muerto > (m.t === 'espectro' ? .6 : 8)) { esc.remove(m.c.g); return false; } return true; }
    const d = dist(m, E), ve = d < p.vista * (E.encendida ? 1.25 : E.agachado ? .5 : .8) && mapa.ve(m.x, m.z, E.x, E.z), miraA = Math.cos(giro(Math.atan2(E.x - m.x, E.z - m.z) - m.ry));
    if (m.cae) { m.vy = (m.vy || 0) - 14 * dt; m.y += m.vy * dt; if (m.y <= 0) { m.y = 0; m.cae = false; S.toca('pisada', [m.x, 0, m.z]); E.sacude = Math.max(E.sacude, .2); part.suelta(m.x, .1, m.z, 14, 0x777777, 2, .5); m.enfria = .7; } }
    if (E.fase === 2 && m.t === 'reina') { m.caza = true; m.memoria = 9; }
    if (ve && !E.muerto && (miraA > .2 || d < (E.agachado ? 1.6 : 3.5) || m.caza)) { if (!m.caza) S.toca(d < 6 ? 'chillido' : m.t, [m.x, 1, m.z]); m.caza = true; m.memoria = 9; } else if (m.memoria > 0) { m.memoria -= dt; if (m.memoria <= 0 && !m.fijo) m.caza = false; }
    if (m.caza) cazan++; if (d < 14) peligro = Math.max(peligro, (m.caza ? 1 : .55) * (1 - d / 15));
    m.voz -= dt; if (m.voz < 0) { m.voz = azar(m.caza ? 2.5 : 6, m.caza ? 6 : 15); if (d < 24) S.toca(m.t, [m.x, 1, m.z], m.caza ? .8 : .45); }
    m.enfria -= dt; m.aturde -= dt; m.golpe = Math.max(0, m.golpe - dt * 2.4); const viejo = [m.x, m.z]; let vx = 0, vz = 0, vel = 0; const c = mapa.casilla(m.x, m.z); m.conducto = c.tipo === 'v';
    if (m.t === 'espectro') { // surge y se desvanece; la luz le hace daño y lo frena
      m.vida2 = (m.vida2 || 0) + dt; m.vis = lim(m.vida2 / 1.2, 0, 1) * lim((m.dura - m.vida2) / 1.2, 0, 1); const f = mira(), l = d || 1, luzD = E.encendida && E.bat > 0 && d < 9 && ((m.x - E.x) * f.x + (m.z - E.z) * f.z) / l > .9 && mapa.ve(E.x, E.z, m.x, m.z); m.freno = luzD ? .3 : 1; const b = E.bengalas.some(b => dist(b, m) < 5);
      if (luzD || b) { m.quema = (m.quema || 0) + dt; if (m.quema > .3) { m.quema = 0; danar(m, 6, m.x - E.x, m.z - E.z, .5); if (m.muerto) return true; } } if (m.vida2 > m.dura) { esc.remove(m.c.g); return false; } if (m.vis < .7) m.enfria = Math.max(m.enfria, .1);
    }
    if (!m.cae && m.aturde <= 0) {
      const alcanza = d < p.alcance && ve;
      if (m.aire > 0) { m.aire -= dt; m.y = Math.max(0, Math.sin(lim(m.aire / .55, 0, 1) * PI) * .9); vx = m.sx; vz = m.sz; vel = 7; if (d < .75 && !m.dio) { m.dio = true; herir(p.dano, p.n); } }
      else if (m.caza && !E.muerto) {
        if (m.t === 'reptador' && ve && d < 3.6 && m.enfria <= 0 && miraA > .6) { m.aire = .55; m.dio = false; m.sx = (E.x - m.x) / d; m.sz = (E.z - m.z) / d; m.enfria = azar(1.2, 2.2); S.toca('chillido', [m.x, .5, m.z], .5); }
        if (m.t === 'bruto' && ve && d > 3.5 && d < 10 && m.enfria <= 0 && !(m.carga > 0) && miraA > .8) { m.carga = 1.4; m.enfria = 5; S.toca('bruto', [m.x, 1, m.z]); } if (m.carga > 0) m.carga -= dt;
        if (m.t === 'escupidor' && ve && d < 11 && d > 1.8) { if (m.enfria <= 0 && miraA > .85) { m.enfria = p.ritmo; m.golpe = 1; S.toca('escupe', [m.x, 1, m.z]); const l = Math.hypot(E.x - m.x, E.z - m.z); E.acidos.push({ x: m.x + (E.x - m.x) / l * .7, y: 1.05, z: m.z + (E.z - m.z) / l * .7, vx: (E.x - m.x) / l * 8.5, vy: (E.y - .4 - 1.05) / l * 8.5 + l / 8.5 * 1.5, vz: (E.z - m.z) / l * 8.5, t: 3 }); } vx = E.x - m.x; vz = E.z - m.z; vel = d < 4 ? -p.vel * .5 : 0; }
        else if (!alcanza || d > p.alcance * .8) {
          const o = !(m.atasco > .4) && ve && d < 9 && (c.tipo === '.' || c.puerta) && !enDucto ? E : null; let q = o; if (m.atasco > .4) { m.atasco += dt; if (m.atasco > 1.8) m.atasco = 0; }
          if (!q) { const s = haciaDonde(m, m.d.grande ? E.campoG : E.campoP); if (s) { const [a, b] = mapa.centro(s.x, s.y); q = { x: a, z: b }; } else if (d < 4 && ve) q = E; }
          if (q) { vx = q.x - m.x; vz = q.z - m.z; vel = p.vel * (m.carga > 0 ? 2.4 : 1) * (m.conducto ? .7 : 1) * (m.freno || 1) * (E.dif === 2 ? 1.1 : 1); }
        } else { vx = E.x - m.x; vz = E.z - m.z; }
        if (alcanza && m.enfria <= 0 && m.t !== 'reptador' && !(m.prepara > 0)) { m.prepara = m.t === 'reina' ? .45 : .32; m.enfria = p.ritmo; S.toca('aire', [m.x, 1, m.z]); }
        if (m.t === 'reina') { m.cria = (m.cria === undefined ? 9 : m.cria) - dt; if (m.cria < 0 && E.monstruos.length < 14) { m.cria = 15; S.toca('reina', [m.x, 2, m.z]); E.sacude = .3; for (let i = 0; i < 2; i++) nace('reptador', m.x, m.z, { caza: true, memoria: 20 }); } }
      } else { // ronda: pasea a ciegas o va hacia un ruido
        m.metaT = (m.metaT || 0) - dt; const s = m.meta && m.metaT > 0 ? haciaDonde(m, m.meta) : null; if (s) { const [a, b] = mapa.centro(s.x, s.y); vx = a - m.x; vz = b - m.z; vel = p.ronda; } else { m.meta = null; m.espera = (m.espera || 0) - dt; if (m.espera < 0) { m.espera = azar(2, 7); if (d < 45) { const f = mapa.campo(c.x, c.y, { conductos: !p.grande, rejas: true }, 9), op = mapa.cas.filter(q => f[mapa.ix(q.x, q.y)] > 3); if (op.length) { const q = uno(op); m.meta = mapa.campo(q.x, q.y, { conductos: !p.grande, rejas: true }, 14); m.metaT = 14; } } } }
      }
      const l = Math.hypot(vx, vz); if (l > .02) { vx /= l; vz /= l; if (!(m.aire > 0)) m.ry += giro(Math.atan2(vx, vz) - m.ry) * Math.min(1, dt * 8); }
      E.monstruos.forEach(o => { if (o !== m && !o.muerto && o.t !== 'espectro') { const e = dist(o, m), h = (o.d.r + p.r) * .95; if (e < h && e > .01) { vx += (m.x - o.x) / e * .7; vz += (m.z - o.z) / e * .7; } } });
      const mx = vx * vel * dt + m.ex * dt, mz = vz * vel * dt + m.ez * dt; if (vel || m.ex || m.ez) { const x0 = m.x, z0 = m.z; mapa.mover(m, mx, mz, p.grande ? .5 : Math.min(p.r, .42), p.grande); if (vel > .5 && Math.hypot(m.x - x0, m.z - z0) < vel * dt * .25) m.atasco = (m.atasco || 0) + dt; }
    }
    if (m.prepara > 0) { m.prepara -= dt; m.golpe = Math.max(m.golpe, 1 - m.prepara * 2); if (m.prepara <= 0 && d < p.alcance + .45 && ve) herir(p.dano, p.n); }
    separa(m, dt);
    m.ex *= Math.exp(-dt * 7); m.ez *= Math.exp(-dt * 7); m.v = m.v * .8 + .2 * Math.hypot(m.x - viejo[0], m.z - viejo[1]) / dt; const f0 = m.fase; m.fase += m.v * dt * (m.t === 'reptador' ? 6 : m.t === 'bruto' ? 2.8 : m.t === 'reina' ? 1.6 : 2.7);
    if (m.v > .4 && Math.floor(m.fase / PI) !== Math.floor(f0 / PI) && d < 18 && m.t !== 'espectro') { S.toca(m.conducto ? 'ducto' : m.t === 'bruto' || m.t === 'reina' ? 'pisada' : 'pata', [m.x, 0, m.z], m.caza ? .9 : .5); if (m.t === 'reina' && d < 9) E.sacude = Math.max(E.sacude, .06); }
    nave.rejas.forEach(h => { if (!h.r.abierta && !p.grande && m.t !== 'espectro') { const e = Math.hypot(h.b.parent.position.x - m.x, h.b.parent.position.z - m.z); if (e < .75 && (m.caza || m.meta)) abreReja(h, true); } });
    const g = m.c.g; g.visible = d < 32; if (g.visible) { g.position.set(m.x, m.y, m.z); g.rotation.y = m.ry; const at = [-Math.sin(m.ry), -Math.cos(m.ry)], lc = { acechador: 1.9, reina: 3.5, escupidor: 1.2, reptador: .65 }[m.t]; if (lc) { const q = m.conducto ? 0 : 1 - hueco(m.x, m.z, at[0], at[1], lc) / lc; m.recoge = (m.recoge || 0) + (q - (m.recoge || 0)) * Math.min(1, dt * 12); } m.c.anima(m, dt, E.t); } if (m.brillo > 0) m.brillo -= dt; const [an, al] = CUERPO[m.t], techo = c.tipo === 'D' ? 2.3 : c.tipo === 'v' ? 1 : c.sala ? c.sala.t : 3, cabe = Math.min(1, (techo - .08) / al, c.tipo === 'D' ? .8 / an : 1); m.esc = m.conducto ? .45 : (m.esc || cabe) + (cabe - (m.esc || cabe)) * Math.min(1, dt * 14);
    const fr = ALCE[m.t] * (m.esc || 1), libre = m.conducto ? 1 : Math.max(.3, Math.min(1, hueco(m.x, m.z, Math.sin(m.ry), Math.cos(m.ry), fr) / fr)); m.frente = libre < (m.frente || 1) ? libre : (m.frente || 1) + (libre - (m.frente || 1)) * Math.min(1, dt * 8);
    m.ancho = m.conducto ? Math.min(1, .58 / an) : m.esc; const bri = m.brillo > 0 ? 1.04 : 1, alto = m.conducto ? Math.min(1, .88 / al) : Math.min(m.esc, Math.max(.3, (techo - .05 - m.y) / al)); g.scale.set(m.ancho * bri, alto * bri, m.conducto ? 1 : m.ancho * bri * m.frente); // se encoge para pasar por puertas, conductos y techos bajos
    return true; });
  E.peligro += (peligro - E.peligro) * Math.min(1, dt * 1.5); E.cazan = cazan;
  E.acidos = E.acidos.filter(a => { a.t -= dt; a.vy -= 3 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; part.suelta(a.x, a.y, a.z, 2, 0xb6ff30, .35, .35); if (Math.hypot(a.x - E.x, a.z - E.z) < .45 && a.y < E.y + .25) { herir(C.MONSTRUOS.escupidor.dano, 'Escupidor'); S.toca('acido'); return false; } if (a.t < 0 || a.y < 0 || mapa.solido(a.x, a.z)) { S.toca('acido', [a.x, a.y, a.z], .6); part.suelta(a.x, Math.max(.1, a.y), a.z, 14, 0xb6ff30, 1.5, .7); return false; } return true; });
}

// ---------- sustos: monstruos que salen de la nada ----------
function sitioLejos(min, max, grande) { const f = grande ? E.campoG : E.campoP, op = mapa.cas.filter(c => { const v = f[mapa.ix(c.x, c.y)]; return c.tipo === '.' && !c.mueble && v >= min && v <= max; }).map(c => mapa.centro(c.x, c.y)), oc = op.filter(([x, z]) => !mapa.ve(x, z, E.x, E.z)); return uno(oc.length ? oc : op); }
function susto(forzado) {
  const c = mapa.casilla(E.x, E.z), ops = []; if (E.cazan < 3 && E.monstruos.length < 34) {
    const rj = nave.rejas.filter(h => { const q = mapa.en(h.r.x, h.r.y), v = E.campoP[mapa.ix(q.x, q.y)]; return v >= 2 && v <= 6; }); if (rj.length) ops.push(['conducto', uno(rj)], ['conducto', uno(rj)]);
    const te = mapa.cas.filter(q => q.tipo === '.' && !q.mueble && E.campoG[mapa.ix(q.x, q.y)] >= 2 && E.campoG[mapa.ix(q.x, q.y)] <= 3 && mapa.ve(...mapa.centro(q.x, q.y), E.x, E.z)); if (te.length && c.tipo === '.') ops.push(['techo', uno(te)], ['techo', uno(te)]); const es = mapa.cas.filter(q => q.tipo === '.' && !q.mueble && E.campoG[mapa.ix(q.x, q.y)] >= 2 && E.campoG[mapa.ix(q.x, q.y)] <= 3 && mapa.ve(...mapa.centro(q.x, q.y), E.x, E.z)); if (es.length && c.tipo !== 'v') { const f = mira(), tras = es.filter(q => { const [x, z] = mapa.centro(q.x, q.y); return (x - E.x) * f.x + (z - E.z) * f.z < 0; }), q = uno(tras.length && Math.random() < .65 ? tras : es); ops.push(['espectro', q], ['espectro', q]); } }
  if (!forzado) ops.push(['nada']); let [t, q] = forzado ? ops.find(o => o[0] === forzado) || [] : uno(ops); if (!t) return;
  if (t === 'conducto') { abreReja(q, true); const [x, z] = mapa.centro(q.r.x, q.r.y); for (let i = 0; i < (E.dif === 2 ? 3 : 2); i++) nace('reptador', x, z, { caza: true, memoria: 14 }); S.toca('chillido', [x, .5, z]); }
  else if (t === 'techo') { const [x, z] = mapa.centro(q.x, q.y); nace('acechador', x, z, { caza: true, memoria: 14, cae: true, y: q.sala.t - 1.2, ry: Math.atan2(E.x - x, E.z - z) }); S.toca('susto'); S.toca('chillido', [x, 2, z]); E.apagon = 1.1; }
  else if (t === 'espectro') { const [x, z] = mapa.centro(q.x, q.y); nace('espectro', x, z, { caza: true, memoria: 30, fijo: 1, dura: azar(11, 16), vis: 0, ry: Math.atan2(E.x - x, E.z - z) }); S.toca('espectro', [x, 1.4, z]); E.apagon = .8; }
  else { const a = azar(0, 6.3); S.toca(uno(['golpes', 'chirrido', 'acechador', 'golpes']), [E.x + Math.sin(a) * 6, 1.5, E.z + Math.cos(a) * 6], .8); E.apagon = Math.random() < .4 ? .7 : 0; }
  return t;
}
function director(dt) {
  if (E.muerto) return; if (E.fase === 0) { if (E.salas.crio === 1 && Object.keys(E.salas).length < 2) return; E.susto -= dt; if (E.susto <= 0) { susto(); let s = +window.segundosHastaElSusto({ vida: E.vida, piezas: E.puestas.length + C.PIEZAS.filter(lleva).length, minutos: E.t / 60, cazando: E.cazan, aOscuras: !E.encendida, dificultad: E.dif }); if (!isFinite(s)) s = 38; E.susto = lim(s, 8, 120) * azar(.8, 1.2); } }
  else if (E.fase === 1) { const c = mapa.casilla(E.x, E.z), dentro = c.sala && c.sala.id === 'motores'; if (dentro) E.arranque += dt * 2.5; else if (!E.avisado) { E.avisado = 1; aviso('¡Vuelve a la sala de motores o el arranque se para!'); } if (dentro) E.avisado = 0; E.oleada -= dt; if (E.oleada <= 0) { E.oleada = 9 - E.dif * 1.5; const t = ['reptador', 'acechador', 'reptador', 'escupidor', 'acechador', 'bruto', 'acechador'][E.nOla++ % 7], k = t === 'reptador' ? 2 : 1; for (let i = 0; i < k; i++) { const s = sitioLejos(6, 14, C.MONSTRUOS[t].grande); if (s && E.cazan < 6) nace(t, ...s, { caza: true, memoria: 40 }); } } if (E.arranque >= 100) arrancado(); }
  else if (E.fase === 2) { const a = Math.ceil(E.cuenta); E.cuenta -= dt; if (Math.ceil(E.cuenta) !== a && (a === 121 || a === 61 || a === 31)) aviso(`¡${a - 1} segundos para la explosión!`); E.oleada -= dt; if (E.oleada <= 0) { E.oleada = 20 - E.dif * 3; const s = sitioLejos(6, 12); if (s && E.cazan < 4) nace(uno(['acechador', 'reptador']), ...s, { caza: true, memoria: 20 }); } if (E.cuenta <= 0) { S.toca('explota'); E.vida = 0; morir('La explosión del motor'); } }
}
function arrancado() { E.fase = 2; E.cuenta = HUIDA[E.dif]; E.oleada = 14; mapa.puertas.forEach(p => { if (p.cierre === 'motor') p.forzada = true; }); S.toca('motor'); S.toca('acepta'); E.sacude = .6; aviso('¡MOTOR EN MARCHA! Pero está dañado y va a estallar. ¡Al hangar!', 6); nace('reina', ...mapa.centro(33, 37), { caza: true, fijo: 1 }); objetivo(); guardar(); }

// ---------- interactuar ----------
function abreReja(h, m) { if (h.r.abierta) return; h.r.abierta = true; G.tiraReja(h); const p = h.b.parent.position; S.toca('reja', [p.x, .5, p.z]); if (!m) ruido(p.x, p.z, 9); else if (Math.hypot(p.x - E.x, p.z - E.z) < 7) E.sacude = Math.max(E.sacude, .12); }
function ponEnMotor(t) { const hueco = nave.huecos[C.PIEZAS.indexOf(t)], o = G.objeto(t); o.scale.setScalar(1.25); o.position.set(-.26, -.3, 0); hueco.add(o); }
function candidato() {
  const f = mira(), l = Math.hypot(f.x, f.z) || 1, op = []; const pon = (x, z, max, txt, hace, dura = 0, ang = .5) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); if (d > max) return; const k = d < .7 ? 1 : (dx * f.x + dz * f.z) / d / l; if (k < ang) return; op.push({ p: d - k * 1.5, txt, hace, dura }); };
  E.cosas.forEach(c => { if (Math.abs(c.x - E.x) < 2.3 && Math.abs(c.z - E.z) < 2.3 && mapa.ve(E.x, E.z, c.x, c.z)) pon(c.x, c.z, 2.1, `Coger: ${OBJ[c.item.t].n}`, () => coger(c)); });
  nave.puertas.forEach(({ p, led }) => { if (!mapa.bloqueada(p)) return; const x = p.x * 2 + 1, z = p.y * 2 + 1; if (Math.hypot(x - E.x, z - E.z) > 2.4) return; const lado = p.eje === 'v' ? (E.z > z ? 's' : 'n') : (E.x > x ? 'e' : 'o'); let si = false, no = ''; if (p.cierre === 'atascada') { si = lado === p.desde; no = 'Atascada: solo se abre desde el otro lado. Busca un conducto'; } else if (p.cierre === 'motor') no = 'Sin energía: hay que arrancar el motor'; else { si = !!E.llaves[p.cierre]; no = `Hace falta la tarjeta ${p.cierre}` + (p.cierre === 'azul' ? '… o un conducto' : ''); }
    pon(x, z, 2.4, si ? (p.cierre === 'atascada' ? 'Desatascar la puerta (mantén)' : 'Abrir con la tarjeta') : no, () => { if (si) { p.forzada = true; led.color.set(0x7fe9b0); S.toca('acepta'); campos(); guardar(); } else { S.toca('niega'); aviso(no); } }, si && p.cierre === 'atascada' ? 1.2 : 0); });
  nave.rejas.forEach(h => { if (!h.r.abierta) { const p = h.b.parent.position; pon(p.x, p.z, 1.9, 'Arrancar la rejilla', () => abreReja(h)); } });
  if (E.fase === 0) { const [mx, mz] = C.ENCHUFE, encima = C.PIEZAS.find(lleva); if (Math.abs(E.x - mx) < 2.8 && Math.abs(E.z - mz) < 4) { if (encima) op.push({ p: .4, txt: `Montar: ${OBJ[encima].n} (mantén)`, dura: 1.3, hace: () => { E.inv.splice(E.inv.findIndex(i => i.t === encima), 1); ponEnMano(0); E.puestas.push(encima); ponEnMotor(encima); S.toca('pieza'); S.toca('metal'); aviso(`${OBJ[encima].n} montado · ${E.puestas.length}/4`); objetivo(); guardar(); } }); else if (E.puestas.length < 4) op.push({ p: 3, txt: `El motor necesita ${4 - E.puestas.length} pieza${E.puestas.length === 3 ? '' : 's'} más`, hace: () => S.toca('niega') }); }
    pon(...C.ARRANQUE, 2.4, E.puestas.length === 4 ? 'ARRANCAR EL MOTOR (mantén)' : 'Consola de arranque: faltan piezas', () => { if (E.puestas.length < 4) return S.toca('niega'); E.fase = 1; E.arranque = 0; E.oleada = 3; E.nOla = 0; S.toca('motor'); E.sacude = .4; aviso('Arrancando… ¡el ruido los atrae! Aguanta aquí', 5); objetivo(); }, E.puestas.length === 4 ? 1.5 : 0, -.2); }
  if (E.fase === 2) pon(...C.ESCOTILLA, 2.6, 'SUBIR A LA NAVE DE REPUESTO (mantén)', ganar, 2.5, -.2); op.sort((a, b) => a.p - b.p); return op[0] || null;
}

// ---------- jugador ----------
const T = {}, raton = { izq: false, der: false }, tactil = { x: 0, z: 0 };
function jugador(dt) {
  if (E.muerto) { E.muerto += dt; E.y += (.25 - E.y) * Math.min(1, dt * 3); E.incl = Math.min(1.2, (E.incl || 0) + dt * 1.4); if (E.muerto > 2.6 && modo === 'juego') finMuerte(); return; }
  const c = mapa.casilla(E.x, E.z), ducto = c.tipo === 'v', f = [-Math.sin(E.ry), -Math.cos(E.ry)]; let mx = (T.KeyD || T.ArrowRight ? 1 : 0) - (T.KeyA || T.ArrowLeft ? 1 : 0) + tactil.x, mz = (T.KeyW || T.ArrowUp ? 1 : 0) - (T.KeyS || T.ArrowDown ? 1 : 0) + tactil.z; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  // delante de un conducto abierto te agachas solo
  const ax = E.x + f[0] * .9, az = E.z + f[1] * .9, cerca = mapa.casilla(ax, az).tipo === 'v' && nave.rejas.some(h => h.r.abierta && Math.hypot(h.b.parent.position.x - E.x, h.b.parent.position.z - E.z) < 1.1); E.agachado = ducto || cerca || !!E.quiereAgachar; const corre = (T.ShiftLeft || T.ShiftRight || E.correTactil) && !E.agachado && mz > 0 && E.cura <= 0;
  const v = ducto ? 1.9 : E.agachado ? 1.7 : corre ? 5.1 : 3.1, tx = (f[0] * mz - f[1] * mx) * v, tz = (f[1] * mz + f[0] * mx) * v, k = Math.min(1, dt * 11); E.vx += (tx - E.vx) * k; E.vz += (tz - E.vz) * k; const x0 = E.x, z0 = E.z; mapa.mover(E, E.vx * dt, E.vz * dt, .3);
  const an = Math.hypot(E.x - x0, E.z - z0); E.y += ((ducto || cerca ? .6 : E.agachado ? 1 : 1.62) - E.y) * Math.min(1, dt * 9); E.bamb += an * (ducto ? 3.4 : 2.1); E.paso += an; if (E.paso > (ducto ? .8 : corre ? 1.7 : 1.35)) { E.paso = 0; S.toca(ducto ? 'ducto' : 'paso', null, E.agachado && !ducto ? .25 : corre ? 1 : .6); if (!E.agachado || ducto) ruido(E.x, E.z, corre ? 11 : ducto ? 5 : 4.5); }
  if (c.sala && !E.salas[c.sala.id]) { E.salas[c.sala.id] = 1; if (!c.sala.pasillo) { $('sala').textContent = c.sala.n; $('sala').className = 'ver'; setTimeout(() => $('sala').className = '', 2600); } objetivo(); if (E.t > 3 && E.cazan === 0 && E.vida > 30 && E.fase === 0) guardar(); }
  E.enfria -= dt; if (E.golpeT > 0) { E.golpeT -= dt; if (E.golpeT <= 0 && !E.golpeado) { E.golpeado = true; impacto(); } } E.ataque = Math.max(0, E.ataque - dt / (E.gesto === 'tiro' ? .22 : .42)); if (raton.izq) atacar(); if (E.recarga > 0) { E.recarga -= dt; if (E.recarga <= 0) { const it = E.inv[E.sel], o = OBJ[it.t], n = Math.min(o.cargador - it.car, E.mun[o.bala]); it.car += n; E.mun[o.bala] -= n; pintaInv(); } }
  if (E.cura > 0) { E.cura -= dt; if (E.cura <= 0) { const k = E.inv.find(i => i.t === 'kit'); if (k) { E.vida = Math.min(100, E.vida + OBJ.kit.cura); gasta(k); aviso('Vendado: +45 de vida', 2); } } }
  if (E.encendida) { E.bat = Math.max(0, E.bat - dt * .28); if (E.bat <= 0) { E.encendida = false; aviso('La linterna se ha quedado sin batería'); } }
  const q = candidato(); E.cand = q; if (q && T.KeyE) { if (!E.eUsada) { E.mant += dt; if (E.mant >= q.dura) { E.mant = 0; E.eUsada = true; q.hace(); } } } else { E.mant = 0; if (!T.KeyE) E.eUsada = false; }
}
function puertas(dt) {
  nave.puertas.forEach(h => { const p = h.p, x = p.x * 2 + 1, z = p.y * 2 + 1; let ab = false; if (!mapa.bloqueada(p)) ab = Math.hypot(E.x - x, E.z - z) < 2.3 || E.monstruos.some(m => !m.muerto && Math.abs(m.x - x) < 2.1 && Math.abs(m.z - z) < 2.1); if (ab !== p.abierta) { p.abierta = ab; S.toca('puerta', [x, 1, z], .8); } p.a = lim(p.a + (ab ? dt : -dt) * 3.2, 0, 1); h.h.forEach((o, i) => { o.position.x = (i ? 1 : -1) * p.a * .8; o.visible = p.a < .99; }); });
}

// ---------- luces y cámara ----------
function luces(dt) {
  const al = E.fase === 2, t = E.t; E.apagon = Math.max(0, (E.apagon || 0) - dt); luz.traje.position.set(E.x, E.y - .25, E.z);
  const r = [Math.cos(E.ry), -Math.sin(E.ry)], f = mira(); luz.foco.position.set(E.x - r[0] * .22 + f.x * .1, E.y - .16, E.z - r[1] * .22 + f.z * .1); luz.foco.target.position.set(E.x + f.x * 8, E.y + f.y * 8, E.z + f.z * 8); const debil = E.bat < 15 ? (Math.random() < .1 ? .1 : .6) : 1, ap = E.apagon > 0 ? (Math.random() < .5 ? 0 : .5) : 1; luz.foco.intensity = E.encendida ? 105 * debil * ap : 0;
  E.fogonazo = Math.max(0, (E.fogonazo || 0) - dt * 13); luz.tiro.color.set(E.colorTiro || 0xffc27a); luz.tiro.intensity = E.fogonazo * 110; luz.tiro.position.set(E.x + f.x * .8, E.y + f.y * .8, E.z + f.z * .8); manos.fogonazo.intensity = E.fogonazo * 6;
  luz.fijas.forEach(l => { l.f += dt; l.i = l.t === 'fija' ? 1 : l.t === 'late' ? .15 + .85 * Math.max(0, Math.sin(l.f * 2.2)) : l.t === 'falla' ? (Math.sin(l.f * 7) + Math.sin(l.f * 17.3) + Math.sin(l.f * 3.1) > .2 ? 1 : .04) : l.t === 'fuego' ? .7 + Math.random() * .4 : 0; if (l.t === 'chispa') { l.k = Math.max(0, (l.k || 0) - dt * 6); if (Math.random() < dt * .7) { l.k = 1; part.suelta(l.x, l.y, l.z, 16, 0xaaddff, 1.8, .9); if (Math.hypot(l.x - E.x, l.z - E.z) < 14) S.toca('chispa', [l.x, l.y, l.z], .6); } l.i = l.k * 2; } if (l.t === 'fuego' && Math.random() < dt * 30) part.suelta(l.x + azar(-.3, .3), .2, l.z + azar(-.3, .3), 1, 0xff7722, .4, 1, 9); if (al) l.i = .2 + .8 * Math.max(0, Math.sin(t * 5)); if (E.apagon > 0) l.i *= Math.random() < .5 ? 0 : 1; if (l.b) l.m.color.copy(al ? ROJO : l.c).multiplyScalar(.05 + l.i * .9); });
  luz.orden = (luz.orden || 0) - dt; if (luz.orden <= 0) { luz.orden = .25; luz.cerca = luz.fijas.slice().sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z)).slice(0, 4); } luz.sala.forEach((s, i) => { const l = luz.cerca[i]; s.position.set(l.x, l.y - .1, l.z); s.color.copy(al ? ROJO : l.c); const d = Math.hypot(l.x - E.x, l.z - E.z); s.intensity = l.i * 13 * lim((22 - d) / 6, 0, 1); });
  luz.bengala.forEach((s, i) => { const b = E.bengalas[E.bengalas.length - 1 - i] || (i === 0 && E.vuelan.find(v => v.enc)); s.intensity = b ? (70 + Math.random() * 25) * lim((b.t || 9) / 4, 0, 1) : 0; if (b) s.position.set(b.x, (b.y || 0) + .35, b.z); });
  const on = E.fase === 2 ? 1 : E.fase === 1 ? E.arranque / 100 : 0; nave.motor.anillos.forEach((a, i) => a.rotation.z += dt * on * (i % 2 ? 9 : -9)); nave.motor.luz.color.setRGB(.03 + on * 1.2, .04 + on * .5, .05 + on * .15); nave.reactor.luz.color.setRGB(.03, .28 + Math.sin(t * 1.5) * .1, .36 + Math.sin(t * 1.5) * .12);
}
const ROJO = new R.Color(0xff2010);
function camara(dt) {
  E.sacude = Math.max(0, E.sacude - dt * 1.1); E.patada *= Math.exp(-dt * 9); if (E.fase === 2 && Math.random() < dt * .25) { E.sacude = .3; S.toca('pisada'); } const b = Math.sin(E.bamb * 2) * .03, s = E.sacude * .06; cam.position.set(E.x, E.y + b, E.z); cam.rotation.set(lim(E.rx + E.patada + azar(-s, s), -1.5, 1.5), E.ry + azar(-s, s), (E.incl || 0) + Math.sin(E.bamb) * .006 + azar(-s, s) * .6);
  // manos
  const a = E.ataque, qx = Math.cos(E.bamb) * .012, qy = Math.abs(Math.sin(E.bamb)) * .014 + Math.sin(E.t * 1.6) * .004; E.saca = Math.max(0, (E.saca || 0) - dt * 4); const t = E.inv[E.sel].t, o = OBJ[t], D = manos.der, I = manos.izq, ducto = E.agachado && E.y < .8 ? 1 : 0; let dx = .165, dy = -.165, dz = -.46, rx = .42, ry = .16, rz = 0; let ix = -.175, iy = -.17, iz = -.46, irx = .42, iry = -.16;
  if (o.clase === 'fuego') { dx = .13; dy = -.17; dz = -.42; rx = .31; ry = .03; if (E.recarga > 0) { rx = -.6 * Math.sin(E.recarga / o.recarga * PI); rz = .5 * Math.sin(E.recarga / o.recarga * PI); ix = .02; iy = -.24; iz = -.42 + Math.sin(E.recarga * 9) * .03; } else if (!E.encendida && t !== 'pistola') { ix = .03; iy = -.2; iz = -.62; iry = .5; } } if (E.gesto === 'tiro' && a > 0) { dz += a * .07; rx += a * .25; }
  else if (a > 0) { const k = 1 - a, sube = Math.sin(Math.min(1, k / .25) * PI / 2) * (k < .25 ? 1 : 0), baja = k < .25 ? 0 : Math.sin((k - .25) / .75 * PI); if (t === 'punos') { if (E.mano > 0 || E.encendida) { dz -= baja * .3; dx -= baja * .16; dy += baja * .1; ry += baja * .3; } else { iz -= baja * .3; ix += baja * .16; iy += baja * .1; iry -= baja * .3; } } else if (E.gesto === 'golpe') { rx += sube * .9 - baja * 1.15; rz += baja * .75 - sube * .2; dy += sube * .14 + baja * .07; dx -= baja * .17; dz -= baja * .17; } else { rx += sube - baja * 1.2; dz -= baja * .25; } }
  if (E.cura > 0) { const k = Math.sin((1.1 - E.cura) * 14) * .03; dx = .05 + k; dy = -.13; dz = -.34; ry = .9; ix = -.07; iy = -.17; iz = -.33; iry = -.7; } if (ducto && a <= 0) { dy -= .02; const g = Math.sin(E.bamb); dz -= g * .06; iz += g * .06; } dy -= E.saca * .25; if (E.mant > 0) { iz -= .12; iy += .05; ix += .05; }
  const m = (g, x, y, z, a, b, c) => { const k = Math.min(1, dt * (E.ataque > 0 ? 30 : 13)); g.position.x += (x - g.position.x) * k; g.position.y += (y - g.position.y) * k; g.position.z += (z - g.position.z) * k; g.rotation.x += (a - g.rotation.x) * k; g.rotation.y += (b - g.rotation.y) * k; g.rotation.z += (c - g.rotation.z) * k; }; m(D, dx + qx, dy - qy, dz, rx, ry, rz); m(I, ix + qx, iy - qy, iz, irx, iry, 0);
  manos.linterna.visible = E.linterna; manos.linterna.foco && (manos.linterna.foco.visible = E.encendida); manos.pinta(E.vida, E.linterna ? E.bat : 0, E.t);
}

// ---------- pantalla ----------
let hudT = 0; const ctxD = $('detector').getContext('2d');
function hud(dt) {
  hudT -= dt; $('rojo').style.opacity = lim(E.herida * .8 + (E.vida < 30 ? .25 + Math.sin(E.t * 5) * .1 : 0), 0, 1); E.herida = Math.max(0, E.herida - dt * 2); if (hudT > 0) return; hudT = .06;
  $('vida').style.width = E.vida + '%'; $('vida').className = E.vida < 30 ? 'mal' : ''; const q = E.cand; $('usar').textContent = q && !E.muerto ? 'E · ' + q.txt : ''; $('barra').style.width = q && q.dura ? E.mant / q.dura * 100 + '%' : 0; const f = E.fase; $('cuenta').style.display = f === 1 || f === 2 ? 'block' : 'none'; if (f === 1) $('cuenta').textContent = 'ARRANQUE ' + Math.floor(E.arranque) + '%'; if (f === 2) { const s = Math.max(0, Math.ceil(E.cuenta)); $('cuenta').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); } $('punto').className = E.inv[E.sel] && OBJ[E.inv[E.sel].t].clase === 'fuego' ? 'arma' : '';
  $('detector').style.display = E.detector ? 'block' : 'none'; if (E.detector) { const g = ctxD, on = (E.t * .7) % 1; g.fillStyle = 'rgba(2,14,8,.92)'; g.fillRect(0, 0, 150, 90); g.strokeStyle = '#1f7a48'; g.lineWidth = 1; [30, 55, 80].forEach(r => { g.beginPath(); g.arc(75, 86, r, PI, 0); g.stroke(); }); g.strokeStyle = `rgba(90,255,150,${1 - on})`; g.lineWidth = 2; g.beginPath(); g.arc(75, 86, on * 82, PI, 0); g.stroke(); let mas = 99; E.monstruos.forEach(m => { if (m.muerto || m.v < .25) return; const dx = m.x - E.x, dz = m.z - E.z, d = Math.hypot(dx, dz); if (d > 17) return; const a = Math.atan2(dx, dz) - E.ry, x = Math.sin(a) * d, y = -Math.cos(a) * d; if (y < 0) return; mas = Math.min(mas, d); g.fillStyle = '#aaffcc'; g.beginPath(); g.arc(75 + x * 4.8, 86 - y * 4.8, 4, 0, 7); g.fill(); }); g.fillStyle = '#7dffae'; g.font = '11px monospace'; g.fillText(mas < 99 ? mas.toFixed(0) + ' m' : '--', 6, 14); E.bip -= .06; if (mas < 99 && E.bip <= 0) { E.bip = .15 + mas / 14; S.toca('bip'); } }
  if ($('mapa').style.display === 'block') pintaMapa();
}
function pintaMapa() {
  const c = $('mapa'), g = c.getContext('2d'), k = c.width / mapa.ANCHO; g.fillStyle = 'rgba(3,12,16,.94)'; g.fillRect(0, 0, c.width, c.height); mapa.cas.forEach(q => { if (q.tipo === '.') { g.fillStyle = E.salas[q.sala.id] ? (q.sala.pasillo ? '#1d4a55' : '#2a6675') : '#0d2229'; g.fillRect(q.x * k, q.y * k, k + .5, k + .5); } else if (q.tipo === 'v') { const co = mapa.cas.some(o => o.red === q.red && o.rejas && Object.values(o.rejas).some(r => r.abierta)); if (co) { g.fillStyle = '#5a5233'; g.fillRect(q.x * k + k * .3, q.y * k + k * .3, k * .4, k * .4); } } }); mapa.puertas.forEach(p => { g.fillStyle = !mapa.bloqueada(p) ? '#7fe9b0' : { azul: '#3f9bff', roja: '#ff4a3a', motor: '#ffb020', atascada: '#999' }[p.cierre]; g.fillRect(p.x * k + 2, p.y * k + 2, k - 4, k - 4); }); g.fillStyle = '#cdeff7'; g.textAlign = 'center'; g.font = `${k * .95}px Arial`; mapa.SALAS.filter(s => !s.pasillo).forEach(s => { const p = s.n.split(' '), n = p.length > 2 ? [p.slice(0, -1).join(' '), p[p.length - 1]] : [s.n]; n.forEach((t, i) => g.fillText(t, (s.x + s.w / 2) * k, (s.y + s.h / 2 + i * 1.1) * k, s.w * k)); }); g.save(); g.translate(E.x / 2 * k, E.z / 2 * k); g.rotate(-E.ry); g.fillStyle = '#ffde59'; g.beginPath(); g.moveTo(0, -k * .9); g.lineTo(k * .6, k * .6); g.lineTo(-k * .6, k * .6); g.fill(); g.restore();
}

// ---------- pantallas ----------
const cursor = () => { const c = $('lienzo'); if (!TACTIL && c.requestPointerLock) { try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* se puede arrastrar con el ratón */ } } };
const pantalla = id => { ['menu', 'pausa', 'muerte', 'victoria', 'intro'].forEach(p => $(p).style.display = p === id ? 'flex' : 'none'); $('hud').style.display = modo === 'juego' || modo === 'base' ? 'block' : 'none'; $('cine').style.display = modo === 'final' ? 'block' : 'none'; $('dedos').style.display = modo === 'juego' && TACTIL ? 'block' : 'none'; };
const TACTIL = matchMedia('(pointer: coarse)').matches; const sueltaTodo = () => { for (const k in T) T[k] = false; raton.izq = raton.der = false; tactil.x = tactil.z = 0; };
function jugar(g) { S.arranca(); repite = false; sueltaTodo(); if (!g) localStorage.removeItem(GUARDADO); montar(g); if (g) { modo = 'juego'; pantalla(); cursor(); aviso('Partida recuperada'); } else { modo = 'intro'; pantalla('intro'); S.toca('explota'); } }
function empezar() { modo = 'juego'; pantalla(); cursor(); S.toca('golpes', [E.x + 5, 1, E.z]); aviso(TACTIL ? 'Izquierda: andar · Derecha: mirar' : 'WASD andar · Ratón mirar · E coger · Clic golpear', 6); }
function pausa(v) { if (v && modo === 'juego') { modo = 'pausa'; S.calla(); document.exitPointerLock && document.exitPointerLock(); pantalla('pausa'); $('mapa').style.display = 'none'; } else if (!v && modo === 'pausa') { sueltaTodo(); modo = 'juego'; pantalla(); cursor(); } }
function finMuerte() { modo = 'muerte'; document.exitPointerLock && document.exitPointerLock(); $('causa').textContent = 'Te ha matado: ' + E.causa; $('btnRepite').style.display = leer() ? '' : 'none'; pantalla('muerte'); }
function ganar() { // la huida: primero el vuelo hasta la base y luego se baja andando
  E.fase = 3; E.fin = E.t; S.calla(); if (!repite) localStorage.removeItem(GUARDADO); modo = 'final'; pantalla(); $('mapa').style.display = 'none'; $('negro').style.opacity = 1; $('rotulo').textContent = ''; document.exitPointerLock && document.exitPointerLock();
  const v = final; final = null; despega = setTimeout(() => { final = v || G.final(); final.t = 0; }, 60); // así se ve el fundido a negro mientras se prepara el viaje
}
const ROTULOS = [['salida', ''], ['explosion', 'La Perséfone no aguanta más'], ['tierra', 'La Tierra. Once semanas después'], ['atmosfera', 'Entrando en la atmósfera'], ['bajada', 'Base espacial. Pista 01'], ['rodar', '']];
const SUENA = { explota: 'explota', motor: 'motor', entrada: 'entrada', turbina: 'turbina', posa: 'posa' };
function vuelo(dt) { if (!final) return; final.t += dt; final.paso(final.t, innerWidth / innerHeight).forEach(n => S.toca(SUENA[n])); $('negro').style.opacity = final.negro(final.t); const r = ROTULOS.filter(q => final.t >= G.TOMAS[q[0]] + .5).pop(); $('rotulo').textContent = r ? r[1] : ''; if (final.t >= G.TOMAS.fin) bajar(); }
function bajar() { // Leo ya está en el hangar
  final.t = G.TOMAS.fin; final.aparca(); $('negro').style.opacity = 0; modo = 'base'; sueltaTodo(); document.body.classList.add('tierra'); Object.assign(E, G.SALIDA_NAVE, { ry: 0, rx: 0, y: 1.62, vx: 0, vz: 0, bamb: 0, paso: 0, vida: 100, herida: 0, sacude: 0, patada: 0, ataque: 0, recarga: 0, cura: 0, mant: 0, incl: 0, agachado: false, linterna: false, encendida: false, cand: null }); ponEnMano(0); cam.near = .06; cam.far = 6000; cam.updateProjectionMatrix(); manos.esc.add(luzDia); $('rojo').style.opacity = 0; $('usar').textContent = ''; $('barra').style.width = 0; $('objetivo').textContent = 'Ve al laboratorio'; pantalla(); cursor(); aviso('Estás en casa, Leo. Ve al laboratorio', 6);
}
function pasea(dt) {
  E.t += dt; let mx = (T.KeyD || T.ArrowRight ? 1 : 0) - (T.KeyA || T.ArrowLeft ? 1 : 0) + tactil.x, mz = (T.KeyW || T.ArrowUp ? 1 : 0) - (T.KeyS || T.ArrowDown ? 1 : 0) + tactil.z; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const corre = (T.ShiftLeft || T.ShiftRight || E.correTactil) && mz > 0, v = modo === 'base' ? corre ? 5.6 : 3.4 : 0, f = [-Math.sin(E.ry), -Math.cos(E.ry)], k = Math.min(1, dt * 11); E.vx += ((f[0] * mz - f[1] * mx) * v - E.vx) * k; E.vz += ((f[1] * mz + f[0] * mx) * v - E.vz) * k; const x = E.x, z = E.z; final.dentro.mueve(E, E.vx * dt, E.vz * dt); const an = Math.hypot(E.x - x, E.z - z); E.bamb += an * 2.1; E.paso += an; if (E.paso > (corre ? 1.7 : 1.35)) { E.paso = 0; S.toca('paso', null, .7); }
  final.dentro.paso(dt, E).forEach(q => S.toca('puerta', [0, 1, q], .8)); camara(dt); S.oye(E.x, E.y, E.z, f[0], f[1]); if (modo === 'base' && E.z < G.VER_FINAL) victoria();
}
function aPortales() { // dentro de Crazy Arcade cambia de juego en la propia página; fuera, abre su web
  try { const d = parent !== window && parent.document, b = d && ([...d.querySelectorAll('#sidelist button')].find(q => q.textContent.includes('Veinte Portales')) || d.querySelector('[data-game="portales"]')); if (b) return b.click(); } catch (e) { /* no estamos dentro del portal */ }
  location.href = /\/juegos\/sinluz\//.test(location.pathname) ? '../portales.html' : 'https://pedro-gpt.github.io/crazy-arcade/juegos/portales.html';
}
const reloj = s => Math.floor(s / 60) + ' min ' + Math.floor(s % 60) + ' s';
function victoria() { modo = 'victoria'; sueltaTodo(); document.exitPointerLock && document.exitPointerLock(); S.toca('pieza'); if (!repite) { const m = +(localStorage.getItem('sl_mejor') || 0); if (!m || E.fin < m) localStorage.setItem('sl_mejor', E.fin); } $('datos').innerHTML = repite ? '' : `Tiempo: <b>${reloj(E.fin)}</b> · Monstruos matados: <b>${E.muertes}</b> · Veces herido: <b>${E.golpes}</b> · Dificultad: <b>${DIF[E.dif].n}</b>`; pantalla('victoria'); }
function menu() { modo = 'menu'; S.calla && S.calla(); $('btnSigue').style.display = leer() ? '' : 'none'; const m = +localStorage.getItem('sl_mejor'); repite = false; $('btnFinal').style.display = m ? '' : 'none'; $('mejor').textContent = m ? 'Mejor huida: ' + reloj(m) : ''; document.querySelectorAll('#dif button').forEach((b, i) => b.className = i === dif ? 'sel' : ''); pantalla('menu'); }

// ---------- controles ----------
const mirar = (dx, dy, k = .0022) => { if (E && !E.muerto) { E.ry -= dx * k; E.rx = lim(E.rx - dy * k, -1.4, 1.4); } };
addEventListener('keydown', e => { if (modo === 'final' && final && !e.repeat && ['Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); return bajar(); } if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return; T[e.code] = true; if (e.code === 'KeyN') { S.silencio(!S.silencio()); } if (modo === 'intro' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE')) return empezar(); if (modo === 'pausa' && e.code === 'KeyP') return pausa(false); if (modo !== 'juego') return; accion(e.code); });
function accion(k) { if (modo !== 'juego') return; if (k === 'KeyP' || k === 'Escape') return pausa(true); if (E.muerto) return; if (/^Digit[1-9]$/.test(k) && +k[5] <= E.inv.length) ponEnMano(+k[5] - 1); if (k === 'KeyF') { if (!E.linterna) aviso('Aún no tienes linterna'); else if (E.bat <= 0) aviso('Sin batería'); else { E.encendida = !E.encendida; S.toca('clic'); } } if (k === 'KeyR') recargar(); if (k === 'KeyQ') curar(); if (k === 'KeyV') atacar(true); if (k === 'KeyG') lanzar(); if (k === 'KeyC') E.quiereAgachar = !E.quiereAgachar; if (k === 'KeyM' || k === 'Tab') { const m = $('mapa'); m.style.display = m.style.display === 'block' ? 'none' : 'block'; } }
addEventListener('keyup', e => { T[e.code] = false; }); addEventListener('blur', () => { sueltaTodo(); if (modo === 'juego') pausa(true); });
const li = $('lienzo'); let arrastra = false;
li.addEventListener('mousedown', e => { if (modo !== 'juego' && modo !== 'base') return; if (!TACTIL && document.pointerLockElement !== li) cursor(); if (e.button === 0) raton.izq = true; if (e.button === 2 && modo === 'juego') lanzar(); arrastra = true; }); addEventListener('mouseup', e => { if (e.button === 0) raton.izq = false; arrastra = false; }); addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if ((modo === 'juego' || modo === 'base') && !TACTIL && (document.pointerLockElement === li || arrastra)) mirar(lim(e.movementX, -150, 150), lim(e.movementY, -150, 150)); }); addEventListener('wheel', e => { if (modo === 'juego' && !E.muerto) ponEnMano(E.sel + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === li) document.body.dataset.fijo = 1; else if (document.body.dataset.fijo) { delete document.body.dataset.fijo; if (modo === 'juego') pausa(true); } });
$('inv').addEventListener('click', e => { const d = e.target.closest('[data-k]'); if (d) ponEnMano(+d.dataset.k); });
{ const dedo = {}; li.addEventListener('touchstart', e => { for (const t of e.changedTouches) dedo[t.identifier] = { x: t.clientX, y: t.clientY, ix: t.clientX, iy: t.clientY, izq: t.clientX < innerWidth * .42 }; e.preventDefault(); }, { passive: false }); li.addEventListener('touchmove', e => { for (const t of e.changedTouches) { const d = dedo[t.identifier]; if (!d) continue; if (d.izq) { tactil.x = lim((t.clientX - d.ix) / 55, -1, 1); tactil.z = lim((d.iy - t.clientY) / 55, -1, 1); E.correTactil = d.iy - t.clientY > 95; } else if (modo === 'juego' || modo === 'base') mirar(t.clientX - d.x, t.clientY - d.y, .006); d.x = t.clientX; d.y = t.clientY; } e.preventDefault(); }, { passive: false }); const fin = e => { for (const t of e.changedTouches) { if (dedo[t.identifier] && dedo[t.identifier].izq) { tactil.x = tactil.z = 0; if (E) E.correTactil = false; } delete dedo[t.identifier]; } }; li.addEventListener('touchend', fin); li.addEventListener('touchcancel', fin);
  document.querySelectorAll('#dedos button').forEach(b => { const k = b.dataset.t; b.addEventListener('touchstart', e => { e.preventDefault(); if (k === 'golpe') raton.izq = true; else if (k === 'cambia') ponEnMano(E.sel + 1); else { T[k] = true; if (k !== 'KeyE') accion(k); } }, { passive: false }); b.addEventListener('touchend', () => { if (k === 'golpe') raton.izq = false; else T[k] = false; }); }); }
$('btnNueva').onclick = () => jugar(null); $('btnSigue').onclick = () => jugar(leer()); $('btnRepite').onclick = () => jugar(leer()); $('btnOtra').onclick = () => jugar(null); $('btnPortales').onclick = aPortales; $('cine').onclick = () => { if (final) bajar(); }; $('btnFinal').onclick = () => { S.arranca(); montar(null); repite = true; ganar(); }; $('btnVuelve').onclick = () => pausa(false); $('intro').onclick = empezar; ['btnMenu1', 'btnMenu2', 'btnMenu3'].forEach(b => $(b).onclick = () => { montar(null); menu(); }); document.querySelectorAll('#dif button').forEach((b, i) => b.onclick = () => { dif = i; localStorage.setItem('sl_dif', i); menu(); });

// ---------- bucle ----------
function paso(dt) { E.t += dt; E.campoT -= dt; if (E.campoT <= 0) { E.campoT = .25; campos(); } jugador(dt); puertas(dt); monstruos(dt); vuelan(dt); director(dt); part.paso(dt); E.cosas.forEach(c => { c.m.visible = dist(c, E) < 22; c.m.halo.material.opacity = .45 + Math.sin(E.t * 3 + c.x) * .3; }); luces(dt); camara(dt); hud(dt); const f = mira(); S.oye(E.x, E.y, E.z, f.x, f.z); S.ambiente(dt, E.muerto ? 0 : E.peligro, E.vida, E.fase === 2); }
function dibuja() { ren.clear(); if (modo === 'final') { if (final) ren.render(final.esc, final.cam); return; } ren.render(modo === 'base' || modo === 'victoria' ? final.esc : esc, cam); if (modo !== 'menu') { ren.clearDepth(); ren.render(manos.esc, manos.cam); } }
let ant = 0, lento = 16, nitidez = Math.min(devicePixelRatio || 1, 1.5); function bucle(ms) { requestAnimationFrame(bucle); const dt = Math.min(.05, (ms - ant) / 1000 || .016); const real = ms - ant; ant = ms; if (window.SL.parado) return; if (modo === 'juego' && real < 200) { lento = lento * .97 + real * .03; if (lento > (window.__CA && window.__CA.fps < 60 ? 45 : 24) && nitidez > .6) { nitidez -= .15; lento = 16; ren.setPixelRatio(nitidez); talla(); } } if (modo === 'juego') paso(dt); else if (modo === 'menu') { E.t += dt; E.x = 28 + 24 * (1 + Math.sin(E.t * .05)); E.z = 38; E.y = 1.5; E.ry = -PI / 2 + Math.sin(E.t * .2) * .5; E.bamb = 0; part.paso(dt); luces(dt); camara(dt); luz.traje.intensity = .5; } else if (modo === 'final') vuelo(dt); else if (modo === 'base' || modo === 'victoria') pasea(dt); dibuja(); }
window.SL = { get E() { return E; }, get modo() { return modo; }, get mapa() { return mapa; }, get nave() { return nave; }, get luz() { return luz; }, get ren() { return ren; }, T, raton, paso, dibuja, jugar, empezar, susto, nace, coger, ganar, bajar, vuelo, pasea, danar, guardar, leer, ponEnMano, atacar, lanzar, candidato, final: () => final };
window.__setMute = v => S.silencio(!!v); // botón de sonido de Crazy Arcade
montar(null); menu(); requestAnimationFrame(bucle);
})();
