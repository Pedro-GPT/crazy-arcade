// MISIÓN 11 por dentro: la emboscada, la nave a oscuras, las siete piezas, el brazo y la Devoradora.
// Es el motor de terror del primer SpaceshipX metido en una función: devuelve { esc, cam, manos, E, paso, ... } como el combate a pie de interior.js.
// Actos (E.acto): 'llegada' con el equipo y las luces encendidas · 'emboscada' · 'oscuro' tú solo. Dentro de 'oscuro', E.fase: 0 buscar piezas · 1 arrancar el motor · 2 la Devoradora · 3 fin
(function () {
'use strict';
const C = window.Argos, G = window.Graficos, D = window.Datos, S = window.Sonido, R = THREE, OBJ = C.OBJ, PI = Math.PI;
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), azar = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), uno = l => l[Math.floor(Math.random() * l.length)], sua = (a, b, t) => { const k = lim((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, mez = (a, b, k) => a + (b - a) * k;
const giro = a => Math.atan2(Math.sin(a), Math.cos(a));
const DIF = [{ dano: .55, vida: .75 }, { dano: 1, vida: 1 }, { dano: 1.45, vida: 1.25 }], TOTAL = C.PIEZAS.length, ROJO = new R.Color(0xff2010), BLANCO = new R.Color(0xf4f8ff);
const EQUIPO = D.EQUIPO.slice(); // aquí mueren: después de la emboscada el juego los borra de D.EQUIPO

// en el hangar está aparcada tu propia nave, la que pilotas
let tuya = ['halcon', '']; G.naveRepuesto = () => { const g = new R.Group(), c = G.caza(...tuya); c.fuegos.forEach(f => { f.visible = false; }); const b = new R.Box3().setFromObject(c), t = b.getSize(new R.Vector3()), k = Math.min(9.4 / t.z, 8 / t.x); c.scale.setScalar(k); c.rotation.y = PI / 2; c.position.y = .45 - b.min.y * k; g.add(c); [-1.6, 1.6].forEach(x => G.pon(g, G.caja(.5, .5, 1.6), G.mat.oscuro, x, .25, 0)); return g; };

G.terror = ({ dif, g, nave: miNave, nombre, usa }) => { tuya = [miNave || 'halcon', nombre || '']; // g: partida guardada de esta misión, 'solo' (ya murieron: se empieza a oscuras) o null · usa: { aviso, dice, sala, velo, prompt, T, raton, tactil, musica, guarda, caidos, fin }
const { T, raton, tactil } = usa, aviso = usa.aviso; let esc, mapa, nave, luz, E = null, idM = 0, enMano = null;
const cam = new R.PerspectiveCamera(74, 1, .04, 60); cam.rotation.order = 'YXZ'; const manos = G.manos();
const CAMPOS = ['x', 'z', 'ry', 'vida', 'bat', 'linterna', 'detector', 'llaves', 'mun', 'inv', 'puestas', 't', 'muertes', 'cogidas', 'muertos', 'salas', 'fase', 'gen', 'fusibles', 'manco', 'chapas', 'cuerpos', 'brazoT', 'jefa'];

// ---------- empezar ----------
function montar() {
  esc = new R.Scene(); esc.background = new R.Color(0); esc.fog = new R.FogExp2(0x000000, .045); esc.add(cam);
  mapa = C.crear(); const puestos = C.amueblar(mapa); nave = G.nave(mapa, puestos); esc.add(nave.g);
  nave.motor = puestos.find(p => p.t === 'motor').malla; nave.reactor = puestos.find(p => p.t === 'reactor').malla;
  nave.motor.huecos.forEach(h => nave.motor.remove(h)); nave.huecos = C.PIEZAS.map((_, i) => { const h = new R.Group(); h.position.set(-2.7, 1.15, 3.6 - i * 1.2); G.pon(h, G.caja(.35, .9, .95), G.mat.negro); [-.5, .5].forEach(z => G.pon(h, G.caja(.05, .95, .06), G.mat.amarillo, -.17, 0, z)); nave.motor.add(h); return h; });
  luz = { amb: new R.HemisphereLight(0x8fb0d0, 0x20180f, .1), traje: new R.PointLight(0x9fc8ff, 3.2, 7, 1.7), foco: new R.SpotLight(0xfff0d2, 0, 26, .5, .55, 1.4), tiro: new R.PointLight(0xffc27a, 0, 16, 1.6), sala: [], bengala: [] };
  luz.foco.castShadow = true; luz.foco.shadow.mapSize.set(1024, 1024); luz.foco.shadow.camera.near = .15; luz.foco.shadow.bias = -.002; luz.foco.shadow.normalBias = .03;
  for (let i = 0; i < 4; i++) { const l = new R.PointLight(0xffffff, 0, 11, 1.7); luz.sala.push(l); esc.add(l); } for (let i = 0; i < 2; i++) { const l = new R.PointLight(0xff4a30, 0, 14, 1.5); luz.bengala.push(l); esc.add(l); }
  esc.add(luz.amb, luz.traje, luz.foco, luz.foco.target, luz.tiro);
  luz.fijas = C.LUCES.map(([x, y, c, t, h]) => { const [cx, cz] = mapa.centro(x, y), m = G.brillo(c, 1), s = mapa.en(x, y).sala, b = t === 'fuego' ? null : G.pon(esc, G.caja(.36, .08, .12), m, cx, Math.min(h + .12, s ? s.t - .06 : h), cz); return { x: cx, y: h, z: cz, c: new R.Color(c), t, b, m, f: Math.random() * 9 }; });
  part.crear();
  const [ix, iz] = mapa.centro(...C.INICIO), guardada = g && typeof g === 'object' ? g : null;
  E = { x: ix, z: iz, ry: PI, rx: 0, y: 1.62, vida: 100, bat: 100, linterna: false, encendida: false, detector: false, llaves: {}, mun: { balas: 0, cartuchos: 0, plasma: 0, energia: 0 }, inv: [{ t: 'cuchillo', n: 1 }], sel: 0, puestas: [], fase: 0, arranque: 0, t: 0, muertes: 0, golpes: 0, cogidas: {}, muertos: {}, salas: {}, dif, acto: 'llegada', gen: 0, fusibles: 0, manco: false, chapas: [], cuerpos: [], brazoT: null, jefa: 1, lucha: null, dichas: 0,
    ataque: 0, enfria: 0, recarga: 0, cura: 0, mano: 1, bamb: 0, paso: 0, vx: 0, vz: 0, sacude: 0, patada: 0, agachado: false, herida: 0, susto: 45, mant: 0, campoT: 0, peligro: 0, muerto: 0, bip: 0, bajas: 0 };
  E.cosas = []; E.monstruos = []; E.vuelan = []; E.bengalas = []; E.acidos = []; E.equipo = []; montaCajitas();
  if (guardada) { ultima = guardada; CAMPOS.forEach(k => { if (guardada[k] !== undefined) E[k] = guardada[k]; }); E.acto = 'oscuro'; E.encendida = E.linterna; guardada.puertas.forEach(i => { mapa.puertas[i].forzada = true; }); (guardada.rotas || []).forEach(([i, l]) => { const h = nave.puertas.find(q => q.p.i === i); if (h && h.cajitas[l]) rompe(h, h.cajitas[l], true); }); guardada.rejas.forEach(i => { mapa.rejillas[i].abierta = true; G.tiraReja(nave.rejas.find(h => h.r.i === i)); }); if (E.gen) corriente(true); }
  C.COSAS.forEach(([t, x, y], i) => { if (!E.cogidas[i]) ponCosa({ t, id: i, n: 1 }, ...mapa.centro(x, y)); });
  if (guardada) (guardada.sueltas || []).forEach(s => ponCosa(s.i, s.x, s.z));
  const [bx, bz] = mapa.centro(...C.MESA); E.baliza = new R.Group(); E.baliza.position.set(bx, .82, bz); G.pon(E.baliza, G.cil(.12, .16, .14, 16), G.mat.oscuro, 0, .07); E.balizaLuz = G.pon(E.baliza, G.esf(.08, 14), G.brillo(0xff3020, 2), 0, .18); esc.add(E.baliza);
  if (g) { if (!guardada) { [E.x, E.z] = mapa.centro(C.MESA[0], C.MESA[1] + 2); E.cuerpos = [['Vega', bx - 3, bz + 1.5, 2], ['Toro', bx + 2.5, bz + 3.4, .7]]; } oscuridad(!guardada); }
  else { const h = nave.puertas.find(q => q.p.cierre === 'motor').p; h.forzada = true; E.inv = [{ t: 'rifle', n: 1, car: 40 }, { t: 'cuchillo', n: 1 }]; E.mun.energia = 600; EQUIPO.forEach(ponCompa); usa.musica('tension'); usa.dice(['Vega: La Argos. Gemela de la Perséfone… pero construida al revés.', 'Leo: Prometí no volver a pisar una de estas.', 'Toro: Entramos, sacamos a quien quede vivo y nos vamos a cenar.', 'Nube: La señal de socorro sale del comedor. Está cruzando el pasillo.']); }
  if (E.fase === 2) { if (E.jefa > 0) naceJefa(); repone(); } E.puestas.forEach(ponEnMotor); ponEnMano(0); campos(); if (E.manco) manos.izq.visible = false;
}
// La Devoradora: E.jefa es la parte de vida que le queda (de 1 a 0). Se guarda a cada golpe, así que lo que ya le has quitado no lo recupera aunque mueras.
let ultima = null;
function naceJefa() { const m = nace('devoradora', ...mapa.centro(...C.NIDO), { fijo: 1 }); m.vida *= E.jefa; return m; }
function repone() { // a la pelea final siempre se llega con vida, una cura y algo que disparar
  E.vida = 100; if (!lleva('kit')) E.inv.push({ t: 'kit', n: 1 }); [['escopeta', 'cartuchos', 12], ['pistola', 'balas', 24], ['cortador', 'plasma', 8]].forEach(([a, b, n]) => { if (lleva(a)) E.mun[b] = Math.max(E.mun[b], n); }); pintaInv();
}
function hiereJefa(m) {
  const antes = E.jefa; E.jefa = Math.max(0, m.vida / (m.d.vida * DIF[E.dif].vida)); if (ultima) { ultima.jefa = E.jefa; usa.guarda(ultima); } if (E.jefa <= 0) return;
  if ([.75, .5, .25].some(k => antes > k && E.jefa <= k)) { // tres veces se queda aturdida y suelta provisiones
    m.aturde = 1.6; m.prepara = 0; m.carga = 0; m.enfria = 2; E.sacude = Math.max(E.sacude, .3); S.toca('devoradora', [m.x, 2, m.z]); const armas = [['escopeta', 'cartuchos'], ['cortador', 'plasma'], ['pistola', 'balas']].filter(([a]) => lleva(a)).map(([, b]) => b), hay = ['kit', ...(armas.length ? armas.slice(0, 2) : ['hacha'])];
    hay.forEach((t, i) => { const a = i * 2.1 + E.t, x = m.x + Math.cos(a) * 1.3, z = m.z + Math.sin(a) * 1.3, mal = mapa.choca(x, z, .3); ponCosa({ t, n: 1 }, mal ? E.x : x, mal ? E.z : z); }); aviso('¡Está aturdida! Ha soltado provisiones', 3);
  }
}
function guardar() {
  if (E.acto !== 'oscuro' || E.lucha || E.muerto) return; const o = {}; CAMPOS.forEach(k => { o[k] = E[k]; }); o.vida = Math.max(o.vida, 45); if (o.fase === 1) o.fase = 0;
  o.puertas = mapa.puertas.filter(p => p.forzada && p.cierre !== 'corriente').map(p => p.i); o.rotas = mapa.puertas.filter(p => p.rota).map(p => [p.i, p.lado]); o.rejas = mapa.rejillas.filter(r => r.abierta).map(r => r.i); o.sueltas = E.cosas.filter(c => c.item.id === undefined).map(c => ({ i: c.item, x: c.x, z: c.z })); ultima = JSON.parse(JSON.stringify(o)); usa.guarda(ultima);
}
const lleva = t => E.inv.some(i => i.t === t), tengo = () => E.puestas.length + C.PIEZAS.filter(lleva).length;
function objetivo() {
  if (E.acto === 'llegada') return 'Ve al comedor: la señal de socorro sale de allí'; if (E.acto === 'emboscada') return E.em.t < 5 ? '…' : '¡Aguanta con tu equipo!';
  if (E.lucha) return ''; if (E.fase === 3) return ''; if (E.fase === 2) return E.monstruos.some(m => m.t === 'devoradora' && !m.muerto) ? 'Ve al hangar y acaba con la Devoradora: no te dejará irte' : 'Sube a la nave y sal de aquí'; if (E.fase === 1) return 'Aguanta en la sala de motores hasta que arranque'; if (!E.linterna) return 'Todo está a oscuras. Busca la linterna: tiene que estar por el comedor';
  const faltan = C.PIEZAS.filter(p => !E.puestas.includes(p) && !lleva(p)), encima = C.PIEZAS.filter(lleva), gen = E.gen ? '' : ` · Fusibles ${E.fusibles}/2`;
  if (E.puestas.length === TOTAL) return E.gen ? 'Arranca el motor en la consola de la sala de motores' : 'El motor no tiene corriente: enciende el generador de Refrigeración' + gen; if (!faltan.length) return 'Lleva las piezas a la sala de motores' + gen;
  return `Piezas del motor ${TOTAL - faltan.length}/${TOTAL} · Faltan en: ${faltan.map(p => C.SITIO[p]).join(', ')}${encima.length ? ' · Llevas ' + encima.length : ''}${gen}`;
}
const pintaInv = () => { E.invV = (E.invV || 0) + 1; };

// ---------- partículas ----------
const gota = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.arc(16, 16, 14, 0, 7); q.fill(); return new R.CanvasTexture(c); })();
const SANGRE = { 0xc01010: 0x6e0404, 0xd01414: 0x7a0505, 0x6aff20: 0x4fd414 }; // la sangre no brilla: va en su propio grupo de puntos
const puntos = (n, material) => ({ n, crear() { const g = new R.BufferGeometry(); this.p = new Float32Array(this.n * 3).fill(-99); this.c = new Float32Array(this.n * 3); this.v = Array.from({ length: this.n }, () => ({ t: 0 })); this.i = 0; g.setAttribute('position', new R.BufferAttribute(this.p, 3)); g.setAttribute('color', new R.BufferAttribute(this.c, 3)); this.m = new R.Points(g, new R.PointsMaterial({ map: gota, vertexColors: true, transparent: true, depthWrite: false, ...material })); this.m.frustumCulled = false; esc.add(this.m); },
  suelta(x, y, z, k, col, f = 2, vida = .7, sube = 1) { const c = new R.Color(col); for (let j = 0; j < k; j++) { const i = this.i = (this.i + 1) % this.n, v = this.v[i]; this.p.set([x, y, z], i * 3); this.c.set([c.r, c.g, c.b], i * 3); v.x = azar(-f, f); v.y = azar(-f * .3, f) * sube; v.z = azar(-f, f); v.t = azar(.4, 1) * vida; } },
  paso(dt) { for (let i = 0; i < this.n; i++) { const v = this.v[i]; if (v.t <= 0) continue; v.t -= dt; v.y -= 7 * dt; const k = i * 3; this.p[k] += v.x * dt; this.p[k + 1] = Math.max(.02, this.p[k + 1] + v.y * dt); this.p[k + 2] += v.z * dt; if (v.t <= 0) this.p[k + 1] = -99; } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.color.needsUpdate = true; } });
const chispas = puntos(900, { size: .045, blending: R.AdditiveBlending }), sangre = puntos(900, { size: .034, alphaTest: .4 });
const part = { crear() { chispas.crear(); sangre.crear(); }, paso(dt) { chispas.paso(dt); sangre.paso(dt); }, suelta(x, y, z, k, col, ...r) { SANGRE[col] ? sangre.suelta(x, y, z, k * 2, SANGRE[col], ...r) : chispas.suelta(x, y, z, k, col, ...r); } };

// ---------- objetos ----------
function ponCosa(item, x, z) { const m = G.cosaSuelo(item.t, OBJ[item.t].clase); m.position.set(x, 0, z); esc.add(m); const c = { item, x, z, m }; E.cosas.push(c); return c; }
const esArma = t => ['golpe', 'fuego'].includes(OBJ[t].clase) && t !== 'cuchillo';
function coger(c) {
  const t = c.item.t, o = OBJ[t]; let clave = false;
  if (o.clase === 'municion') { E.mun[t] += o.da; aviso(`+${o.da} ${o.n.toLowerCase()}`); }
  else if (o.clase === 'equipo') { if (t === 'bateria') { if (E.bat > 95 && E.linterna) return aviso('La linterna ya está cargada'); E.bat = Math.min(100, E.bat + 60); aviso('Batería: linterna recargada'); } else if (t === 'linterna') { E.linterna = E.encendida = true; clave = true; aviso('¡Linterna! F para encender y apagar. Con luz ves… y te ven', 5); E.susto = 14; usa.dice(['Leo: El hangar no tiene corriente. Sin el motor no se abre… y al motor le faltan piezas. Siete.']); } else if (t === 'fusible') { E.fusibles++; clave = true; aviso(`Fusible ${E.fusibles}/2 para el generador de Refrigeración`, 5); } else if (t === 'detector') { E.detector = true; clave = true; aviso('Detector de movimiento: pita cuando algo se mueve cerca', 5); } else { E.llaves[t] = true; clave = true; aviso(`${o.n}: abre las puertas con luz ${t}`, 4); } }
  else {
    const ya = o.junta && E.inv.find(i => i.t === t);
    if (ya) ya.n++; else {
      if (esArma(t) && E.inv.filter(i => esArma(i.t)).length >= 6) { let k = E.sel; if (!esArma(E.inv[k].t)) k = E.inv.findIndex(i => esArma(i.t)); const f = E.inv.splice(k, 1)[0]; ponCosa(f, E.x, E.z); }
      const it = { ...c.item, n: c.item.n || 1 }; delete it.id; if (o.aguante && it.dur === undefined) it.dur = o.aguante; if (o.cargador && it.car === undefined) it.car = o.cargador; E.inv.push(it); const eraPuno = E.inv[E.sel] ? E.inv[E.sel].t === 'cuchillo' : true;
      if (eraPuno && t !== 'kit' || o.clase === 'pieza') ponEnMano(o.clase === 'pieza' ? E.sel : E.inv.length - 1); else if (E.sel >= E.inv.length) ponEnMano(0);
    }
    aviso(o.clase === 'pieza' ? `¡${o.n}! Pieza del motor conseguida` : t === 'kit' ? 'Kit de curas (Q para curarte)' : t === 'bengala' ? 'Bengala (clic derecho para lanzarla)' : o.n, o.clase === 'pieza' ? 5 : 2.5); clave = clave || o.clase === 'pieza' || o.clase === 'fuego'; if (o.clase === 'pieza') { E.susto = Math.min(E.susto, 7); if (tengo() >= 3 && !E.manco && E.brazoT === null) E.brazoT = 16; }
  }
  S.toca(o.clase === 'pieza' ? 'pieza' : 'coge'); esc.remove(c.m); E.cosas.splice(E.cosas.indexOf(c), 1); if (c.item.id !== undefined) E.cogidas[c.item.id] = 1; if (E.inv[E.sel] === undefined) ponEnMano(0); pintaInv(); if (clave) guardar();
}
function ponEnMano(k) { if (!E.inv.length) return; E.sel = (k + E.inv.length) % E.inv.length; E.recarga = 0; E.cura = 0; if (enMano) manos.der.puno.remove(enMano); const t = E.inv[E.sel].t; enMano = null; { enMano = G.objeto(t); if (OBJ[t].clase === 'golpe' || OBJ[t].clase === 'pieza') { enMano.rotation.set(-.85, 0, .22); enMano.scale.setScalar(.72); if (t === 'cuchillo') enMano.rotation.set(-.5, 0, .1); } manos.der.puno.add(enMano); } E.saca = 1; pintaInv(); }
function gasta(it) { it.n--; if (it.n <= 0) { E.inv.splice(E.inv.indexOf(it), 1); ponEnMano(0); } pintaInv(); }
function lanzar() {
  const it = E.inv[E.sel], o = OBJ[it.t]; if (E.enfria > 0 || E.lucha || E.muerto) return; if (it.t === 'cuchillo') return aviso('El cuchillo mejor no soltarlo'); if (it.t === 'rifle') return; if (it.t === 'kit') return curar(); if (o.clase === 'pieza') return aviso('¡No tires las piezas del motor!');
  const f = mira(), b = it.t === 'bengala', m = G.objeto(it.t); esc.add(m); E.vuelan.push({ item: b ? { t: 'bengala', n: 1 } : { ...it }, m, x: E.x, y: E.y - .1, z: E.z, vx: f.x * 11, vy: f.y * 11 + 2.2, vz: f.z * 11, enc: b, dano: b ? 15 : (o.dano || 25) * 1.5, vivo: true }); S.toca(b ? 'bengala' : 'aire'); E.enfria = .5; E.ataque = 1; E.golpeado = true; E.gesto = 'lanza';
  if (b) gasta(it); else { E.inv.splice(E.sel, 1); ponEnMano(0); }
}
function curar() { const k = E.inv.find(i => i.t === 'kit'); if (!k) return aviso('No te quedan kits de curas'); if (E.vida >= 100) return aviso('Estás a tope de vida'); if (E.cura <= 0) { E.cura = 1.1; S.toca('cura'); } }
function vuelan(dt) {
  E.vuelan = E.vuelan.filter(v => {
    v.vy -= 11 * dt; const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt; if (mapa.solido(nx, v.z)) { v.vx *= -.35; S.toca('metal', [v.x, v.y, v.z], .4); } else v.x = nx; if (mapa.solido(v.x, nz)) v.vz *= -.35; else v.z = nz; v.y += v.vy * dt; v.m.rotation.x += dt * 9; v.m.position.set(v.x, v.y, v.z);
    if (v.vivo) { const m = E.monstruos.find(m => !m.muerto && Math.hypot(m.x - v.x, m.z - v.z) < (m.t === 'devoradora' ? 1.6 : m.d.r) + .25 && v.y < m.d.alto + .2); if (m) { v.vivo = false; danar(m, v.dano, v.vx, v.vz); v.vx *= -.2; v.vz *= -.2; if (v.item.dur) v.item.dur -= 3; } }
    if (v.vivo) { const cj = cajitaEn(v.x, v.y, v.z, .5); if (cj) { v.vivo = false; golpeaCajita(cj, v.dano); v.vx *= -.2; v.vz *= -.2; } }
    if (v.y > .06) return true; ruido(v.x, v.z, 13); S.toca('metal', [v.x, .1, v.z], .7); esc.remove(v.m);
    if (v.enc) { const m = G.objeto('bengala'); m.rotation.z = PI / 2; m.position.set(v.x, .05, v.z); esc.add(m); E.bengalas.push({ x: v.x, z: v.z, t: 45, m }); } else if (v.item.dur === undefined || v.item.dur > 0) ponCosa(v.item, v.x, v.z); else { S.toca('roto', [v.x, .1, v.z]); }
    return false; });
  E.bengalas = E.bengalas.filter(b => { b.t -= dt; if (Math.random() < dt * 25) part.suelta(b.x, .1, b.z, 1, 0xff8855, 1.2, .5, 2.5); if (b.t <= 0) esc.remove(b.m); return b.t > 0; });
}

// ---------- combate ----------
const mira = () => { const c = Math.cos(E.rx); return { x: -Math.sin(E.ry) * c, y: Math.sin(E.rx), z: -Math.cos(E.ry) * c }; };
function rayo(x, y, z, d, max) { for (let l = .2; l < max; l += .12) { const px = x + d.x * l, py = y + d.y * l, pz = z + d.z * l, c = mapa.casilla(px, pz); if (py < 0 || py > (c.sala ? c.sala.t : c.tipo === 'v' ? 1 : 2.3)) return l; if (c.cajas && c.tipo === '.') { if (c.cajas.some(b => py < b.alto && px > b.x0 && px < b.x1 && pz > b.z0 && pz < b.z1)) return l; } else if (mapa.solido(px, pz)) return l; } return max; }
function atacar(culata) {
  if (E.enfria > 0 || E.cura > 0 || E.muerto || E.lucha) return; const it = E.inv[E.sel], o = OBJ[it.t];
  if (o.clase === 'fuego' && !culata) {
    if (E.recarga > 0) return; if (it.car > 0) return disparar(it, o); if (E.mun[o.bala] > 0) return recargar(); S.toca('clic'); aviso('Sin munición: a culatazos', 1.2);
  }
  E.ataque = 1; E.golpeado = false; E.gesto = 'golpe'; E.mano *= -1; E.enfria = o.ritmo && o.clase !== 'fuego' ? o.ritmo : .6; E.golpeT = E.enfria * .3; S.toca('aire');
}
function impacto() { // el momento en que el golpe llega
  const it = E.inv[E.sel], o = OBJ[it.t], al = o.alcance || 1.8, f = mira(); let dado = null, md = 9;
  E.monstruos.forEach(m => { if (m.muerto || m.y > 2) return; const d = dist(m, E) - (m.t === 'devoradora' ? 1.8 : m.d.r); if (d > al || d > md) return; const k = ((m.x - E.x) * f.x + (m.z - E.z) * f.z) / (Math.hypot(m.x - E.x, m.z - E.z) || 1) / (Math.hypot(f.x, f.z) || 1); if (k > (d < .5 ? .2 : .72) && mapa.ve(E.x, E.z, m.x, m.z)) { md = d; dado = m; } });
  if (dado) { danar(dado, (o.clase === 'fuego' ? o.culata : o.dano) * azar(.85, 1.15), f.x, f.z, o.clase === 'fuego' || o.dano > 25 ? 1.4 : .8); E.sacude = .12; S.toca(it.t === 'sarten' || it.t === 'extintor' || it.t === 'llave' || it.t === 'tuberia' ? 'metal' : 'carne', null, .5); S.toca('carne', [dado.x, 1, dado.z]);
    if (o.aguante) { it.dur--; if (it.dur <= 0) { S.toca('roto'); aviso(`Se te ha roto: ${o.n}`); E.inv.splice(E.sel, 1); ponEnMano(0); } else pintaInv(); } return; }
  const cj = cajitaDelante(f, al); if (cj) { E.sacude = .1; return golpeaCajita(cj, o.clase === 'fuego' ? o.culata : o.dano || 12); }
  const r = nave.rejas.find(h => !h.r.abierta && Math.hypot(h.r.x * 2 + 1 + mapa.DIR[h.r.d][0] - E.x, h.r.y * 2 + 1 + mapa.DIR[h.r.d][1] - E.z) < 1.6); if (r) return abreReja(r);
  const l = rayo(E.x, E.y, E.z, f, al); if (l < al) { S.toca('metal', null, .35); part.suelta(E.x + f.x * l, E.y + f.y * l, E.z + f.z * l, 4, 0xffcc66, 1.4, .3); ruido(E.x, E.z, 7); }
}
function disparar(it, o) {
  it.car--; E.enfria = o.ritmo; E.ataque = 1; E.golpeado = true; E.gesto = 'tiro'; E.patada = (it.t === 'escopeta' ? .09 : it.t === 'rifle' ? .012 : .035) * (E.manco ? 1.7 : 1); E.fogonazo = 1; E.colorTiro = it.t === 'cortador' || it.t === 'rifle' ? 0x55f2ff : 0xffc27a; S.toca(it.t === 'rifle' ? 'laser' : it.t); ruido(E.x, E.z, it.t === 'cortador' ? 14 : 24); const heridos = new Map();
  for (let k = 0; k < o.perdigones; k++) { const f = mira(); f.x += azar(-o.abre, o.abre); f.y += azar(-o.abre, o.abre); f.z += azar(-o.abre, o.abre); const tope = rayo(E.x, E.y, E.z, f, 40), dan = [];
    E.monstruos.forEach(m => { if (m.muerto) return; const b = m.y, h = m.d.alto; (m.t === 'devoradora' ? [[.5, 1, 0, 1.45], [.53, 1.8, 1.1, .7]] : [[.25, 1], [.55, 1], [.88, 1.8]]).forEach(([q, x, del = 0, r]) => { const px = m.x + Math.sin(m.ry) * del - E.x, py = b + h * q - E.y, pz = m.z + Math.cos(m.ry) * del - E.z, l = px * f.x + py * f.y + pz * f.z; if (l < 0 || l > tope + .3) return; const e = Math.hypot(px - f.x * l, py - f.y * l, pz - f.z * l); if (e < (r || (x > 1 ? m.d.r * .6 : m.d.r * .95)) + .04) { const y = dan.find(d => d.m === m); if (!y) dan.push({ m, l, x }); else if (x > y.x) y.x = x; } }); });
    dan.sort((a, b) => a.l - b.l); (o.atraviesa ? dan : dan.slice(0, 1)).forEach(d => heridos.set(d.m, (heridos.get(d.m) || 0) + o.dano * d.x * (it.t === 'escopeta' ? lim(1.3 - d.l / 16, .3, 1) : 1)));
    if (!dan.length || o.atraviesa) { const cj = cajitaEn(E.x + f.x * tope, E.y + f.y * tope, E.z + f.z * tope, .34); if (cj) golpeaCajita(cj, o.dano); }
    if (!dan.length || o.atraviesa) part.suelta(E.x + f.x * tope, E.y + f.y * tope, E.z + f.z * tope, it.t === 'escopeta' ? 2 : 7, E.colorTiro, 2, .35); if (it.t === 'cortador') for (let l = .8; l < tope; l += .35) part.suelta(E.x + f.x * l, E.y - .12 + f.y * l, E.z + f.z * l, 1, 0x33ddff, .25, .35); }
  const f = mira(); heridos.forEach((d, m) => danar(m, d, f.x, f.z, it.t === 'escopeta' ? 2 : .6)); pintaInv();
}
function recargar() { const it = E.inv[E.sel], o = OBJ[it.t]; if (o.clase !== 'fuego' || E.recarga > 0 || it.car >= o.cargador) return; if (!E.mun[o.bala]) return aviso('No te queda munición: ' + OBJ[o.bala].n.toLowerCase()); E.recarga = o.recarga * (E.manco ? 1.7 : 1); S.toca('recarga'); }
function danar(m, d, fx = 0, fz = 0, emp = .8) {
  if (m.muerto) return; m.vida -= d; m.brillo = .15; m.caza = true; m.memoria = 12; const l = Math.hypot(fx, fz) || 1, peso = m.t === 'bruto' || m.t === 'ahogado' ? .25 : m.t === 'devoradora' ? .04 : 1; m.ex = fx / l * 4 * emp * peso; m.ez = fz / l * 4 * emp * peso; if (peso === 1 && d > 12) m.aturde = .32; part.suelta(m.x, m.y + m.d.alto * .6, m.z, 12, m.t === 'espectro' ? 0x88aaff : 0xa8e030, 2, .8);
  if (m.t === 'devoradora') hiereJefa(m); if (m.vida <= 0) { m.muerto = .01; E.muertes++; if (m.nido !== undefined) E.muertos[m.nido] = 1; S.toca('muere', [m.x, 1, m.z]); part.suelta(m.x, m.d.alto / 2, m.z, 26, m.t === 'espectro' ? 0x88aaff : 0xa8e030, 3, 1.1); if (m.t === 'devoradora') { usa.musica(null); usa.dice(['Leo: Por Vega. Por Toro. Por Nube.']); aviso('¡La Devoradora ha caído! Sube a la nave.', 6); guardar(); } } else if (Math.random() < .5) S.toca(m.t, [m.x, 1, m.z], .7);
}
function herir(d, de) { if (E.muerto || E.fase === 3 || E.lucha) return; E.vida -= d * DIF[E.dif].dano * (E.acto === 'emboscada' ? .4 : 1); if (E.acto !== 'oscuro') E.vida = Math.max(E.vida, 25); E.herida = 1; E.sacude = .3; E.golpes++; E.mant = 0; S.toca('herida'); if (E.vida <= 0) { E.vida = 0; morir(de); } }
function morir(de) { E.muerto = .01; E.causa = de; S.toca('susto'); S.calla(); usa.musica(null); }

// ---------- monstruos ----------
function nace(t, x, z, o = {}) { const c = G.criatura(t), d = C.MONSTRUOS[t]; const m = { t, d, id: idM++, x, z, y: 0, ry: azar(0, 6), vida: d.vida * DIF[E.dif].vida, c, v: 0, fase: azar(0, 6), golpe: 0, enfria: azar(.2, .8), piensa: 0, memoria: o.caza ? 15 : 0, ex: 0, ez: 0, aturde: 0, muerto: 0, voz: azar(2, 9), quietoM: t === 'mimo' && !o.caza, ...o }; if (m.quietoM) m.ry = Math.floor(azar(0, 4)) * PI / 2; c.g.position.set(m.x, m.y, m.z); c.g.visible = false; if (t === 'mimo') c.g.rotation.y = m.ry; esc.add(c.g); E.monstruos.push(m); return m; }
function ruido(x, z, radio) { E.monstruos.forEach(m => { if (!m.muerto && !m.quietoM && Math.hypot(m.x - x, m.z - z) < radio * (m.t === 'ciego' ? 1.7 : 1)) { const c = mapa.casilla(m.x, m.z); if ((m.d.grande ? E.campoG : E.campoP)[mapa.ix(c.x, c.y)] < 0) return; if (m.t === 'ciego') { const q = mapa.casilla(x, z); if (q.tipo !== '#') { m.meta = mapa.campo(q.x, q.y, { conductos: false, rejas: true }, 40); m.metaT = 12; } } if (Math.hypot(E.x - x, E.z - z) < 2) { if (!m.caza) S.toca(m.t, [m.x, 1, m.z]); m.caza = true; m.memoria = m.t === 'ciego' ? 1.6 : Math.max(m.memoria, 7); } else if (!m.caza) { const q = mapa.casilla(x, z); if (q.tipo !== '#') { m.meta = mapa.campo(q.x, q.y, { conductos: !m.d.grande, rejas: true }, 30); m.metaT = 12; } } } }); }
// Cuerpo real de cada monstruo: medio ancho y alto en metros. Sirve para que no asome por paredes ni techos.
const CUERPO = { acechador: [.78, 2.05], reptador: [.42, .4], bruto: [1.05, 2.5], escupidor: [.95, 1.4], espectro: [.65, 2.05], desgarrador: [.6, 1.4], segador: [.85, 2.7], ciego: [.8, 2.2], mimo: [.75, 1.3], ahogado: [.72, 2.1], devoradora: [1.9, 3.5] };
const ALCE = { acechador: 1, reptador: .3, bruto: 1.05, escupidor: 1.15, espectro: 1.25, desgarrador: 1.3, segador: 1.5, ciego: 1, mimo: .8, ahogado: .9, devoradora: 1.9 }; // hasta dónde llegan por delante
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
    if (m.muerto) { m.muerto += dt; const k = Math.min(1, m.muerto * 2.4), g = m.c.g, e = m.esc || 1, plano = m.t === 'devoradora' || m.t === 'desgarrador' || m.t === 'mimo' || m.t === 'escupidor' || m.t === 'reptador' || m.conducto; if (!m.lado) m.lado = plano || m.t === 'espectro' ? { gx: 0, gz: 0, k: 1 } : cae(m); m.recoge = 1; m.v = 0; m.golpe = 0; if (k < 1 && m.t !== 'espectro') m.c.anima(m, dt, E.t);
      g.rotation.order = 'YXZ'; g.rotation.set(m.lado.gx * k * 1.45, m.ry, m.lado.gz * k * 1.45); g.scale.set(m.ancho || e, e * (plano ? 1 - k * .55 : 1 - k * (1 - m.lado.k)), m.ancho || e); g.position.set(m.x, m.t === 'espectro' ? 0 : -Math.max(0, m.muerto - (m.t === 'devoradora' ? 90 : 5)) * .3 + (plano ? 0 : k * p.r * .4), m.z); if (m.t === 'espectro') { m.vis = 1 - k; m.c.anima(m, dt, E.t); } if (m.muerto > (m.t === 'espectro' ? .6 : m.t === 'devoradora' ? 60 : 8)) { esc.remove(m.c.g); return false; } return true; }
    const d = dist(m, E); if (m.quietoM) { if (d < 2.6 && mapa.ve(m.x, m.z, E.x, E.z) || m.vida < p.vida * DIF[E.dif].vida) { m.quietoM = false; m.caza = true; m.memoria = 12; m.enfria = .5; S.toca('mimo', [m.x, 1, m.z]); S.toca('susto', null, .7); E.sacude = .25; } else { m.c.g.visible = d < 26; if (m.c.g.visible) m.c.anima(m, dt, E.t); return true; } }
    const ve = d < p.vista * (E.encendida ? 1.25 : E.agachado ? .5 : .8) && mapa.ve(m.x, m.z, E.x, E.z), miraA = Math.cos(giro(Math.atan2(E.x - m.x, E.z - m.z) - m.ry));
    if (m.cae) { m.vy = (m.vy || 0) - 14 * dt; m.y += m.vy * dt; if (m.y <= 0) { m.y = 0; m.cae = false; S.toca('pisada', [m.x, 0, m.z]); E.sacude = Math.max(E.sacude, .2); part.suelta(m.x, .1, m.z, 14, 0x777777, 2, .5); m.enfria = .7; } }
    if (E.fase === 2 && m.t === 'devoradora' && (d < 16 || m.vida < p.vida * .95)) { if (!m.rabia) { m.rabia = 1; S.toca('devoradora', [m.x, 2, m.z]); usa.musica('combate'); usa.dice(['Leo: Así que eras tú la que daba las órdenes.']); } m.caza = true; m.memoria = 9; }
    if (ve && !E.muerto && (miraA > .2 || d < (E.agachado ? 1.6 : 3.5) || m.caza)) { if (!m.caza) S.toca(d < 6 ? 'chillido' : m.t, [m.x, 1, m.z]); m.caza = true; m.memoria = 9; } else if (m.memoria > 0) { m.memoria -= dt; if (m.memoria <= 0 && !m.fijo) m.caza = false; }
    if (m.caza) cazan++; if (d < 14) peligro = Math.max(peligro, (m.caza ? 1 : .55) * (1 - d / 15));
    m.voz -= dt; if (m.voz < 0) { m.voz = azar(m.caza ? 2.5 : 6, m.caza ? 6 : 15); if (d < 24) S.toca(m.t, [m.x, 1, m.z], m.caza ? .8 : .45); }
    m.enfria -= dt; m.aturde -= dt; m.golpe = Math.max(0, m.golpe - dt * 2.4); const viejo = [m.x, m.z]; let vx = 0, vz = 0, vel = 0; const c = mapa.casilla(m.x, m.z); m.conducto = c.tipo === 'v';
    if (m.t === 'ciego' && ve && d < 2.6) m.memoria = 3; if (m.t === 'espectro') { // surge y se desvanece; la luz le hace daño y lo frena
      m.vida2 = (m.vida2 || 0) + dt; m.vis = lim(m.vida2 / 1.2, 0, 1) * lim((m.dura - m.vida2) / 1.2, 0, 1); const f = mira(), l = d || 1, luzD = E.encendida && E.bat > 0 && d < 9 && ((m.x - E.x) * f.x + (m.z - E.z) * f.z) / l > .9 && mapa.ve(E.x, E.z, m.x, m.z); m.freno = luzD ? .3 : 1; const b = E.bengalas.some(b => dist(b, m) < 5);
      if (luzD || b) { m.quema = (m.quema || 0) + dt; if (m.quema > .3) { m.quema = 0; danar(m, 6, m.x - E.x, m.z - E.z, .5); if (m.muerto) return true; } } if (m.vida2 > m.dura) { esc.remove(m.c.g); return false; } if (m.vis < .7) m.enfria = Math.max(m.enfria, .1);
    }
    if (!m.cae && m.aturde <= 0) {
      const alcanza = d < p.alcance && (ve || mapa.ve(m.x, m.z, E.x, E.z)), salta = m.t === 'reptador' || m.t === 'desgarrador';
      if (m.aire > 0) { m.aire -= dt; m.y = Math.max(0, Math.sin(lim(m.aire / .55, 0, 1) * PI) * .9); vx = m.sx; vz = m.sz; vel = 7; if (d < (m.t === 'desgarrador' ? 1.15 : .75) && !m.dio) { m.dio = true; herir(p.dano, p.n); } }
      else if (m.caza && !E.muerto) {
        if (salta && ve && d < (m.t === 'desgarrador' ? 4.6 : 3.6) && (m.t === 'reptador' || d > 2) && m.enfria <= 0 && miraA > .6) { m.aire = .55; m.dio = false; m.sx = (E.x - m.x) / d; m.sz = (E.z - m.z) / d; m.enfria = m.t === 'desgarrador' ? azar(2, 3.2) : azar(1.2, 2.2); S.toca('chillido', [m.x, .5, m.z], .5); }
        if ((m.t === 'bruto' || m.t === 'devoradora') && ve && d > 3.5 && d < 10 && m.enfria <= 0 && !(m.carga > 0) && miraA > .8) { m.carga = 1.4; m.enfria = m.t === 'bruto' ? 5 : 3.4; S.toca(m.t, [m.x, 1, m.z]); } if (m.carga > 0) m.carga -= dt;
        if (m.t === 'escupidor' && ve && d < 11 && d > 1.8) { if (m.enfria <= 0 && miraA > .85) { m.enfria = p.ritmo; m.golpe = 1; S.toca('escupe', [m.x, 1, m.z]); const l = Math.hypot(E.x - m.x, E.z - m.z); E.acidos.push({ x: m.x + (E.x - m.x) / l * .7, y: 1.05, z: m.z + (E.z - m.z) / l * .7, vx: (E.x - m.x) / l * 8.5, vy: (E.y - .4 - 1.05) / l * 8.5 + l / 8.5 * 1.5, vz: (E.z - m.z) / l * 8.5, t: 3 }); } vx = E.x - m.x; vz = E.z - m.z; vel = d < 4 ? -p.vel * .5 : 0; }
        else if (!alcanza || d > p.alcance * .8) {
          const o = !(m.atasco > .4) && ve && d < 9 && (c.tipo === '.' || c.puerta) && !enDucto ? E : null; let q = o; if (m.atasco > .4) { m.atasco += dt; if (m.atasco > 1.8) m.atasco = 0; }
          if (!q) { const s = haciaDonde(m, m.d.grande ? E.campoG : E.campoP); if (s) { const [a, b] = mapa.centro(s.x, s.y); q = { x: a, z: b }; } else if (d < 4 && ve) q = E; }
          if (q) { vx = q.x - m.x; vz = q.z - m.z; vel = p.vel * (m.carga > 0 ? 2.4 : 1) * (m.conducto ? .7 : 1) * (m.freno || 1) * (E.dif === 2 ? 1.1 : 1); }
        } else { vx = E.x - m.x; vz = E.z - m.z; }
        if (alcanza && m.enfria <= 0 && m.t !== 'reptador' && !(m.prepara > 0)) { m.prepara = m.t === 'devoradora' ? .7 : m.t === 'segador' || m.t === 'ahogado' ? .45 : .32; m.enfria = p.ritmo; S.toca('aire', [m.x, 1, m.z]); }
        if (m.t === 'devoradora') { m.cria = (m.cria === undefined ? 10 : m.cria) - dt; if (m.cria < 0 && E.cazan < 5) { m.cria = [28, 22, 16][E.dif]; S.toca('devoradora', [m.x, 2, m.z]); E.sacude = .3; for (let i = 0; i < 2; i++) nace('reptador', m.x + azar(-1, 1), m.z + azar(-1, 1), { caza: true, memoria: 20 }); } m.escT = (m.escT || 4) - dt; if (m.escT < 0 && ve && d > 5) { m.escT = azar(3, 5); m.golpe = 1; S.toca('escupe', [m.x, 1, m.z]); const a0 = Math.atan2(E.x - m.x, E.z - m.z); [-.22, 0, .22].forEach(q => { const a = a0 + q; E.acidos.push({ x: m.x + Math.sin(a) * 1.5, y: 1.7, z: m.z + Math.cos(a) * 1.5, vx: Math.sin(a) * 10, vy: (E.y - .4 - 1.7) / d * 10 + d / 10 * 1.5, vz: Math.cos(a) * 10, t: 3 }); }); } }
      } else { // ronda: pasea a ciegas o va hacia un ruido
        m.metaT = (m.metaT || 0) - dt; const s = m.meta && m.metaT > 0 ? haciaDonde(m, m.meta) : null; if (s) { const [a, b] = mapa.centro(s.x, s.y); vx = a - m.x; vz = b - m.z; vel = p.ronda; } else { m.meta = null; m.espera = (m.espera || 0) - dt; if (m.espera < 0) { m.espera = azar(2, 7); if (d < 45) { const f = mapa.campo(c.x, c.y, { conductos: !p.grande, rejas: true }, 9), op = mapa.cas.filter(q => f[mapa.ix(q.x, q.y)] > 3); if (op.length) { const q = uno(op); m.meta = mapa.campo(q.x, q.y, { conductos: !p.grande, rejas: true }, 14); m.metaT = 14; } } } }
      }
      const l = Math.hypot(vx, vz); if (l > .02) { vx /= l; vz /= l; if (!(m.aire > 0)) m.ry += giro(Math.atan2(vx, vz) - m.ry) * Math.min(1, dt * 8); }
      E.monstruos.forEach(o => { if (o !== m && !o.muerto && o.t !== 'espectro') { const e = dist(o, m), h = (o.d.r + p.r) * .95; if (e < h && e > .01) { vx += (m.x - o.x) / e * .7; vz += (m.z - o.z) / e * .7; } } });
      const mx = vx * vel * dt + m.ex * dt, mz = vz * vel * dt + m.ez * dt; if (vel || m.ex || m.ez) { const x0 = m.x, z0 = m.z; mapa.mover(m, mx, mz, p.grande ? .5 : Math.min(p.r, .42), p.grande); if (vel > .5 && Math.hypot(m.x - x0, m.z - z0) < vel * dt * .25) m.atasco = (m.atasco || 0) + dt; }
    }
    if (m.prepara > 0) { m.prepara -= dt; m.golpe = Math.max(m.golpe, 1 - m.prepara * 2); if (m.prepara <= 0 && d < p.alcance + .45 && ve) herir(p.dano, p.n); }
    separa(m, dt);
    m.ex *= Math.exp(-dt * 7); m.ez *= Math.exp(-dt * 7); m.v = m.v * .8 + .2 * Math.hypot(m.x - viejo[0], m.z - viejo[1]) / dt; const f0 = m.fase; m.fase += m.v * dt * (m.t === 'reptador' ? 6 : m.t === 'bruto' ? 2.8 : m.t === 'devoradora' ? 1.8 : 2.7);
    if (m.v > .4 && Math.floor(m.fase / PI) !== Math.floor(f0 / PI) && d < 18 && m.t !== 'espectro') { S.toca(m.conducto ? 'ducto' : m.t === 'bruto' || m.t === 'ahogado' || m.t === 'devoradora' ? 'pisada' : 'pata', [m.x, 0, m.z], m.caza ? .9 : .5); if (m.t === 'devoradora' && d < 9) E.sacude = Math.max(E.sacude, .06); }
    nave.rejas.forEach(h => { if (!h.r.abierta && !p.grande && m.t !== 'espectro') { const e = Math.hypot(h.b.parent.position.x - m.x, h.b.parent.position.z - m.z); if (e < .75 && (m.caza || m.meta)) abreReja(h, true); } });
    const g = m.c.g; g.visible = d < 32; if (g.visible) { g.position.set(m.x, m.y, m.z); g.rotation.y = m.ry; const at = [-Math.sin(m.ry), -Math.cos(m.ry)], lc = { acechador: 1.9, desgarrador: 1.4, escupidor: 1.2, reptador: .65 }[m.t]; if (lc) { const q = m.conducto ? 0 : 1 - hueco(m.x, m.z, at[0], at[1], lc) / lc; m.recoge = (m.recoge || 0) + (q - (m.recoge || 0)) * Math.min(1, dt * 12); } m.c.anima(m, dt, E.t); } if (m.brillo > 0) m.brillo -= dt; const [an, al] = CUERPO[m.t], techo = c.tipo === 'D' ? 2.3 : c.tipo === 'v' ? 1 : c.sala ? c.sala.t : 3, cabe = Math.min(1, (techo - .08) / al, c.tipo === 'D' ? .8 / an : 1); m.esc = m.conducto ? .45 : (m.esc || cabe) + (cabe - (m.esc || cabe)) * Math.min(1, dt * 14);
    const fr = ALCE[m.t] * (m.esc || 1), libre = m.conducto ? 1 : Math.max(.3, Math.min(1, hueco(m.x, m.z, Math.sin(m.ry), Math.cos(m.ry), fr) / fr)); m.frente = libre < (m.frente || 1) ? libre : (m.frente || 1) + (libre - (m.frente || 1)) * Math.min(1, dt * 8);
    m.ancho = m.conducto ? Math.min(1, .58 / an) : m.esc; const bri = m.brillo > 0 ? 1.04 : 1, alto = m.conducto ? Math.min(1, .88 / al) : Math.min(m.esc, Math.max(.3, (techo - .05 - m.y) / al)); g.scale.set(m.ancho * bri, alto * bri, m.conducto ? 1 : m.ancho * bri * m.frente); // se encoge para pasar por puertas, conductos y techos bajos
    return true; });
  E.peligro += (peligro - E.peligro) * Math.min(1, dt * 1.5); E.cazan = cazan;
  E.acidos = E.acidos.filter(a => { a.t -= dt; a.vy -= 3 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; part.suelta(a.x, a.y, a.z, 2, 0xb6ff30, .35, .35); if (Math.hypot(a.x - E.x, a.z - E.z) < .45 && a.y < E.y + .25) { herir(C.MONSTRUOS.escupidor.dano, 'el ácido'); S.toca('acido'); return false; } if (a.t < 0 || a.y < 0 || mapa.solido(a.x, a.z)) { S.toca('acido', [a.x, a.y, a.z], .6); part.suelta(a.x, Math.max(.1, a.y), a.z, 14, 0xb6ff30, 1.5, .7); return false; } return true; });
}

// ---------- sustos: monstruos que salen de la nada ----------
function sitioLejos(min, max, grande) { const f = grande ? E.campoG : E.campoP, op = mapa.cas.filter(c => { const v = f[mapa.ix(c.x, c.y)]; return c.tipo === '.' && !c.mueble && v >= min && v <= max; }).map(c => mapa.centro(c.x, c.y)), oc = op.filter(([x, z]) => !mapa.ve(x, z, E.x, E.z)); return uno(oc.length ? oc : op); }
function susto(forzado) {
  const c = mapa.casilla(E.x, E.z), ops = []; if (E.cazan < 3 && E.monstruos.length < 60) {
    const rj = nave.rejas.filter(h => { const q = mapa.en(h.r.x, h.r.y), v = E.campoP[mapa.ix(q.x, q.y)]; return v >= 2 && v <= 6; }); if (rj.length) ops.push(['conducto', uno(rj)], ['conducto', uno(rj)]);
    const te = mapa.cas.filter(q => q.tipo === '.' && !q.mueble && E.campoG[mapa.ix(q.x, q.y)] >= 2 && E.campoG[mapa.ix(q.x, q.y)] <= 3 && mapa.ve(...mapa.centro(q.x, q.y), E.x, E.z)); if (te.length && c.tipo === '.') ops.push(['techo', uno(te)], ['techo', uno(te)]); const es = mapa.cas.filter(q => q.tipo === '.' && !q.mueble && E.campoG[mapa.ix(q.x, q.y)] >= 2 && E.campoG[mapa.ix(q.x, q.y)] <= 3 && mapa.ve(...mapa.centro(q.x, q.y), E.x, E.z)); if (es.length && c.tipo !== 'v') { const f = mira(), tras = es.filter(q => { const [x, z] = mapa.centro(q.x, q.y); return (x - E.x) * f.x + (z - E.z) * f.z < 0; }), q = uno(tras.length && Math.random() < .65 ? tras : es); ops.push(['espectro', q], ['espectro', q]); } }
  if (!forzado) ops.push(['nada']); let [t, q] = forzado ? ops.find(o => o[0] === forzado) || [] : uno(ops); if (!t) return;
  if (t === 'conducto') { abreReja(q, true); const [x, z] = mapa.centro(q.r.x, q.r.y); for (let i = 0; i < (E.dif === 2 ? 3 : 2); i++) nace('reptador', x, z, { caza: true, memoria: 14 }); S.toca('chillido', [x, .5, z]); }
  else if (t === 'techo') { const [x, z] = mapa.centro(q.x, q.y); nace(uno(E.manco ? ['acechador', 'desgarrador', 'segador', 'ciego'] : ['acechador', 'acechador', 'segador']), x, z, { caza: true, memoria: 14, cae: true, y: q.sala.t - 1.2, ry: Math.atan2(E.x - x, E.z - z) }); S.toca('susto'); S.toca('chillido', [x, 2, z]); E.apagon = 1.1; }
  else if (t === 'espectro') { const [x, z] = mapa.centro(q.x, q.y); nace('espectro', x, z, { caza: true, memoria: 30, fijo: 1, dura: azar(11, 16), vis: 0, ry: Math.atan2(E.x - x, E.z - z) }); S.toca('espectro', [x, 1.4, z]); E.apagon = .8; }
  else { const a = azar(0, 6.3); S.toca(uno(['golpes', 'chirrido', 'ciego', 'segador', 'golpes']), [E.x + Math.sin(a) * 6, 1.5, E.z + Math.cos(a) * 6], .8); E.apagon = Math.random() < .4 ? .7 : 0; }
  return t;
}
function director(dt) { // constante: cada pieza que consigues acorta la espera
  if (E.muerto || E.acto !== 'oscuro') return;
  if (E.fase === 0) {
    if (E.linterna) { E.susto -= dt; if (E.susto <= 0) { susto(); E.susto = [46, 36, 26][E.dif] * (1 - .07 * tengo()) * azar(.8, 1.2); } }
    if (!E.manco && E.brazoT !== null) { E.brazoT -= dt; if (E.brazoT < 0 && (E.cazan === 0 || E.brazoT < -14)) empiezaLucha(); }
  } else if (E.fase === 1) {
    const c = mapa.casilla(E.x, E.z), dentro = c.sala && c.sala.id === 'motores'; if (dentro) { E.arranque += dt * 2; E.avisado = 0; } else if (!E.avisado) { E.avisado = 1; aviso('¡Vuelve a la sala de motores o el arranque se para!'); }
    E.oleada -= dt; if (E.oleada <= 0) { E.oleada = 9 - E.dif * 1.5; const t = ['reptador', 'acechador', 'desgarrador', 'escupidor', 'segador', 'reptador', 'ciego', 'desgarrador', 'bruto'][E.nOla++ % 9], k = t === 'reptador' ? 2 : 1; for (let i = 0; i < k; i++) { const s = sitioLejos(6, 14, C.MONSTRUOS[t].grande); if (s && E.cazan < 5) nace(t, ...s, { caza: true, memoria: 40 }); } }
    if (E.arranque >= 100) arrancado();
  } else if (E.fase === 2) { E.oleada -= dt; if (E.oleada <= 0) { E.oleada = 24 - E.dif * 4; const s = sitioLejos(7, 13, true); if (s && E.cazan < 3) nace(uno(['acechador', 'desgarrador', 'reptador']), ...s, { caza: true, memoria: 20 }); } }
}
function arrancado() { E.fase = 2; E.oleada = 20; abreMotor(); S.toca('motor'); S.toca('acepta'); E.sacude = .6; usa.musica(null); aviso('¡MOTOR EN MARCHA! Las puertas del hangar se han abierto.', 6); usa.dice(['Leo: Vamos, vamos… Al hangar. Se acabó.']); E.monstruos.forEach(m => { if (!m.muerto && dist(m, E) > 20) m.caza = false; }); naceJefa(); repone(); setTimeout(() => S.toca('devoradora', [E.x + 9, 1, E.z + 9]), 2500); guardar(); }
const abreMotor = () => mapa.puertas.forEach(p => { if (p.cierre === 'motor') p.forzada = true; });
function corriente(callado) { E.gen = 1; nave.puertas.forEach(h => { if (h.p.cierre === 'corriente') { h.p.forzada = true; h.led.color.set(0x7fe9b0); } }); if (callado) return; S.toca('motor', null, .5); S.toca('acepta'); E.sacude = .3; aviso('¡Vuelve la corriente! Se abren Cuarentena y Reciclaje.', 6); E.susto = 3; ruido(E.x, E.z, 30); campos(); guardar(); }

// ---------- la cajita de las puertas azules y rojas ----------
// Es un truco secreto: ningún texto del juego lo cuenta y la cajita es igual que la luz de las demás puertas. p.rota: la puerta se queda abierta para siempre. E.rotas: las que aún echan rayos, humo y chispas. Romperla hace mucho ruido: ese es el precio de no buscar la tarjeta.
const RAYOS = 7, TRAMOS = 8; let rayitos = null, humos = [];
const humoTx = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), d = q.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(255,255,255,.8)'); d.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); return new R.CanvasTexture(c); })();
function montaCajitas() {
  E.rotas = []; humos = []; rayitos = new R.Group(); rayitos.visible = false; const m = new R.MeshBasicMaterial({ color: 0x4fb0ff }), g = G.caja(.008, .008, 1); for (let i = 0; i < RAYOS * TRAMOS; i++) rayitos.add(new R.Mesh(g, m)); esc.add(rayitos);
  nave.puertas.forEach(h => h.cajitas.forEach(c => { c.pos = c.a.getWorldPosition(new R.Vector3()); c.sale = c.a.getWorldDirection(new R.Vector3()); }));
}
function cajitaEn(x, y, z, r) { for (const h of nave.puertas) if (!h.p.rota) for (const c of h.cajitas) if (Math.hypot(c.pos.x - x, c.pos.y - y, c.pos.z - z) < r) return [h, c]; return null; }
function cajitaDelante(f, al) { // la que tienes a mano y estás mirando, para los golpes
  for (const h of nave.puertas) if (!h.p.rota) for (const c of h.cajitas) { const x = c.pos.x - E.x, y = c.pos.y - E.y, z = c.pos.z - E.z, d = Math.hypot(x, y, z); if (d < al + .25 && (x * f.x + y * f.y + z * f.z) / d > .86 && x * c.sale.x + z * c.sale.z < 0) return [h, c]; } return null;
}
function golpeaCajita([h, c], d) {
  if (E.acto !== 'oscuro' || h.p.rota) return; c.vida -= d; const { x, y, z } = c.pos; S.toca('metal', [x, y, z], .7); S.toca('chispa', [x, y, z], .8); part.suelta(x, y, z, 14, 0xaaddff, 1.6, .5); if (c.vida <= 0) rompe(h, c); else ruido(E.x, E.z, 9);
}
function rompe(h, c, callado) {
  h.p.rota = h.p.forzada = true; h.p.lado = h.cajitas.indexOf(c); G.rompeCajita(c); h.led.color.set(0x1a1a1a); E.rotas.push({ c, t: callado ? 99 : 0, k: 0 }); if (callado) { h.p.a = 1; h.p.abierta = true; return; }
  const { x, y, z } = c.pos; S.toca('roto', [x, y, z]); S.toca('escopeta', [x, y, z], .5); S.toca('chispa', [x, y, z]); part.suelta(x, y, z, 60, 0xaaddff, 3, .9); part.suelta(x, y, z, 45, 0xffb040, 2.6, 1.1); E.sacude = Math.max(E.sacude, .22);
  campos(); ruido(E.x, E.z, 20); guardar();
}
function rayo1(i, o, s) { // un rayito quebrado que sale de la cajita
  const a = new R.Vector3().copy(o), b = new R.Vector3(), l = azar(.04, .11); for (let j = 0; j < TRAMOS; j++) { b.set(a.x + azar(-l, l) + s.x * l * .5, a.y + azar(-l, l), a.z + azar(-l, l) + s.z * l * .5); const m = rayitos.children[i * TRAMOS + j]; m.position.copy(a).lerp(b, .5); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b)); a.copy(b); }
}
function cajitas(dt) {
  let luzR = null; rayitos.visible = false;
  E.rotas.forEach(r => { const { x, y, z } = r.c.pos, s = r.c.sale; r.t += dt; if (Math.hypot(x - E.x, z - E.z) > 16) return;
    r.k -= dt; if (r.t < 1.1 ? r.k <= -.05 : r.k <= -.12 && Math.random() < dt * (r.t < 9 ? 1.6 : .2)) { r.k = r.t < 1.1 ? .05 : .12; if (r.t >= 1.1) { S.toca('chispa', [x, y, z], .5); part.suelta(x + s.x * .08, y, z + s.z * .08, 12, 0xaaddff, 1.3, .7); } r.dib = 1; }
    if (r.k > 0 || r.t < 1.1) { if (r.dib) { r.dib = 0; for (let i = 0; i < RAYOS; i++) rayo1(i, r.c.pos, s); } rayitos.visible = true; luzR = r; }
    if (r.t < 7 && (r.h = (r.h || 0) - dt) <= 0) { r.h = r.t < .5 ? .035 : .08; const m = new R.Sprite(new R.SpriteMaterial({ map: humoTx, color: 0x8d949a, transparent: true, depthWrite: false, opacity: 0, rotation: azar(0, 6) })); m.position.set(x + s.x * .1 + azar(-.05, .05), y + .05, z + s.z * .1 + azar(-.05, .05)); esc.add(m); humos.push({ m, t: 0, d: azar(2, 3.4), vx: s.x * .12 + azar(-.07, .07), vz: s.z * .12 + azar(-.07, .07), v: azar(.3, .5) }); } });
  humos = humos.filter(h => { h.t += dt; const k = h.t / h.d; if (k >= 1) { esc.remove(h.m); h.m.material.dispose(); return false; } h.m.position.x += h.vx * dt; h.m.position.y += h.v * dt; h.m.position.z += h.vz * dt; h.m.scale.setScalar(.2 + k * .8); h.m.material.opacity = .8 * Math.min(1, k * 6) * (1 - k); return true; });
  const l = luz.bengala[1]; if (E.bengalas.length < 2) { if (luzR) { const { pos, sale } = luzR.c; l.color.set(0x9fd4ff); l.position.set(pos.x + sale.x * .4, pos.y, pos.z + sale.z * .4); l.intensity = (luzR.t < .15 ? 60 : 14) * azar(.5, 1); } else l.intensity = 0; } if (!luzR) l.color.set(0xff4a30);
}

// ---------- interactuar ----------
function abreReja(h, m) { if (h.r.abierta) return; h.r.abierta = true; G.tiraReja(h); const p = h.b.parent.position; S.toca('reja', [p.x, .5, p.z]); if (!m) ruido(p.x, p.z, 9); else if (Math.hypot(p.x - E.x, p.z - E.z) < 7) E.sacude = Math.max(E.sacude, .12); }
function ponEnMotor(t) { const hueco = nave.huecos[C.PIEZAS.indexOf(t)], o = G.objeto(t); o.scale.setScalar(1.25); o.position.set(-.26, -.3, 0); hueco.add(o); }
const listo = () => E.puestas.length === TOTAL && E.gen;
function candidato() {
  const f = mira(), l = Math.hypot(f.x, f.z) || 1, op = []; const pon = (x, z, max, txt, hace, dura = 0, ang = .5) => { const dx = x - E.x, dz = z - E.z, d = Math.hypot(dx, dz); if (d > max) return; const k = d < .7 ? 1 : (dx * f.x + dz * f.z) / d / l; if (k < ang) return; op.push({ p: d - k * 1.5, txt, hace, dura }); };
  E.cosas.forEach(c => { if (Math.abs(c.x - E.x) < 2.3 && Math.abs(c.z - E.z) < 2.3 && mapa.ve(E.x, E.z, c.x, c.z)) pon(c.x, c.z, 2.1, `Coger: ${OBJ[c.item.t].n}`, () => coger(c)); });
  if (E.acto === 'llegada') { const b = E.baliza.position; pon(b.x, b.z, 2.5, 'Mirar la baliza de socorro', empiezaEmboscada, 0, .1); op.sort((a, b) => a.p - b.p); return op[0] || null; } if (E.acto === 'emboscada') return null;
  E.cuerpos.forEach(([n, x, z]) => { if (!E.chapas.includes(n)) pon(x, z, 2, `Coger la chapa de ${n} (mantén)`, () => { E.chapas.push(n); S.toca('coge'); usa.dice([{ Vega: 'Leo: Lo contaré, Vega. Te lo prometo.', Toro: 'Leo: Te debo una cena, grandullón.', Nube: 'Leo: Nube… No te he dejado sola. Llego tarde, pero no te he dejado sola.' }[n]]); guardar(); }, .9, .2); });
  if (E.fase === 0 && !E.gen) pon(...C.GENERADOR, 2.4, E.fusibles >= 2 ? 'Poner los fusibles y encender el generador (mantén)' : `Generador: hacen falta 2 fusibles (tienes ${E.fusibles})`, () => E.fusibles >= 2 ? corriente() : S.toca('niega'), E.fusibles >= 2 ? 2.2 : 0, 0);
  nave.puertas.forEach(({ p, led }) => { if (!mapa.bloqueada(p)) return; const x = p.x * 2 + 1, z = p.y * 2 + 1; if (Math.hypot(x - E.x, z - E.z) > 2.4) return; const lado = p.eje === 'v' ? (E.z > z ? 's' : 'n') : (E.x > x ? 'e' : 'o'); let si = false, no = ''; if (p.cierre === 'atascada') { si = lado === p.desde; no = 'Atascada: solo se abre desde el otro lado. Busca un conducto'; } else if (p.cierre === 'motor') no = 'El hangar: no se abre sin el motor'; else if (p.cierre === 'corriente') no = 'Sin corriente: enciende el generador de Refrigeración'; else { si = !!E.llaves[p.cierre]; no = `Hace falta la tarjeta ${p.cierre}`; }
    pon(x, z, 2.4, si ? (p.cierre === 'atascada' ? 'Desatascar la puerta (mantén)' : 'Abrir con la tarjeta') : no, () => { if (si) { p.forzada = true; led.color.set(0x7fe9b0); S.toca('acepta'); campos(); guardar(); } else { S.toca('niega'); aviso(no); } }, si && p.cierre === 'atascada' ? 1.2 : 0); });
  nave.rejas.forEach(h => { if (!h.r.abierta) { const p = h.b.parent.position; pon(p.x, p.z, 1.9, 'Arrancar la rejilla', () => abreReja(h)); } });
  if (E.fase === 0) { const [mx, mz] = C.ENCHUFE, encima = C.PIEZAS.find(lleva); if (Math.abs(E.x - mx) < 2.8 && Math.abs(E.z - mz) < 4) { if (encima) op.push({ p: .4, txt: `Montar: ${OBJ[encima].n} (mantén)`, dura: E.manco ? 1.9 : 1.3, hace: () => { E.inv.splice(E.inv.findIndex(i => i.t === encima), 1); ponEnMano(0); E.puestas.push(encima); ponEnMotor(encima); S.toca('pieza'); S.toca('metal'); aviso(`${OBJ[encima].n} montado · ${E.puestas.length}/${TOTAL}`); guardar(); } }); else if (E.puestas.length < TOTAL) op.push({ p: 3, txt: `El motor necesita ${TOTAL - E.puestas.length} pieza${E.puestas.length === TOTAL - 1 ? '' : 's'} más`, hace: () => S.toca('niega') }); }
    pon(...C.ARRANQUE, 2.4, listo() ? 'ARRANCAR EL MOTOR (mantén)' : E.puestas.length < TOTAL ? 'Consola de arranque: faltan piezas' : 'Consola de arranque: no hay corriente', () => { if (!listo()) return S.toca('niega'); E.fase = 1; E.arranque = 0; E.oleada = 3; E.nOla = 0; S.toca('motor'); E.sacude = .4; aviso('Arrancando… ¡el ruido los atrae! Aguanta aquí', 5); usa.musica('combate'); guardar(); }, listo() ? 1.5 : 0, -.2); }
  if (E.fase === 2) { const viva = E.monstruos.some(m => m.t === 'devoradora' && !m.muerto); pon(...C.ESCOTILLA, 3, viva ? 'La Devoradora no te va a dejar subir' : 'SUBIR A LA NAVE (mantén)', () => { if (viva) return S.toca('niega'); E.fase = 3; S.calla(); usa.fin('salvado'); }, viva ? 0 : 2, -.2); } op.sort((a, b) => a.p - b.p); return op[0] || null;
}

// ---------- jugador ----------
function jugador(dt) {
  if (E.muerto) { E.muerto += dt; E.y += (.25 - E.y) * Math.min(1, dt * 3); E.incl = Math.min(1.2, (E.incl || 0) + dt * 1.4); if (E.muerto > 2.6 && !E.acabado) { E.acabado = 1; usa.fin('muerto', E.causa); } return; }
  const c = mapa.casilla(E.x, E.z), ducto = c.tipo === 'v', f = [-Math.sin(E.ry), -Math.cos(E.ry)]; let mx = (T.KeyD || T.ArrowRight ? 1 : 0) - (T.KeyA || T.ArrowLeft ? 1 : 0) + tactil.x, mz = (T.KeyW || T.ArrowUp ? 1 : 0) - (T.KeyS || T.ArrowDown ? 1 : 0) + tactil.z; const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  // delante de un conducto abierto te agachas solo
  const ax = E.x + f[0] * .9, az = E.z + f[1] * .9, cerca = mapa.casilla(ax, az).tipo === 'v' && nave.rejas.some(h => h.r.abierta && Math.hypot(h.b.parent.position.x - E.x, h.b.parent.position.z - E.z) < 1.1); E.agachado = ducto || cerca || !!E.quiereAgachar; const corre = (T.ShiftLeft || T.ShiftRight || tactil.corre) && !E.agachado && mz > 0 && E.cura <= 0;
  const v = ducto ? 1.9 : E.agachado ? 1.7 : corre ? 5.1 : 3.1, tx = (f[0] * mz - f[1] * mx) * v, tz = (f[1] * mz + f[0] * mx) * v, k = Math.min(1, dt * 11); E.vx += (tx - E.vx) * k; E.vz += (tz - E.vz) * k; const x0 = E.x, z0 = E.z; mapa.mover(E, E.vx * dt, E.vz * dt, .3);
  const an = Math.hypot(E.x - x0, E.z - z0); E.y += ((ducto || cerca ? .6 : E.agachado ? 1 : 1.62) - E.y) * Math.min(1, dt * 9); E.bamb += an * (ducto ? 3.4 : 2.1); E.paso += an; if (E.paso > (ducto ? .8 : corre ? 1.7 : 1.35)) { E.paso = 0; S.toca(ducto ? 'ducto' : 'paso', null, E.agachado && !ducto ? .25 : corre ? 1 : .6); if (!E.agachado || ducto) ruido(E.x, E.z, corre ? 11 : ducto ? 5 : 4.5); }
  if (c.sala && !E.salas[c.sala.id]) { E.salas[c.sala.id] = 1; if (!c.sala.pasillo) { usa.sala(c.sala.n); if (E.acto === 'oscuro' && C.VOCES[c.sala.id]) usa.dice(['Leo: ' + C.VOCES[c.sala.id]]); } if (E.t > 3 && E.cazan === 0 && E.vida > 30 && E.fase === 0) guardar(); }
  E.enfria -= dt; if (E.golpeT > 0) { E.golpeT -= dt; if (E.golpeT <= 0 && !E.golpeado) { E.golpeado = true; impacto(); } } E.ataque = Math.max(0, E.ataque - dt / (E.gesto === 'tiro' ? .22 : .42)); if (raton.izq) atacar(); if (E.recarga > 0) { E.recarga -= dt; if (E.recarga <= 0) { const it = E.inv[E.sel], o = OBJ[it.t], n = Math.min(o.cargador - it.car, E.mun[o.bala]); it.car += n; E.mun[o.bala] -= n; pintaInv(); } }
  if (E.cura > 0) { E.cura -= dt; if (E.cura <= 0) { const k = E.inv.find(i => i.t === 'kit'); if (k) { E.vida = Math.min(100, E.vida + OBJ.kit.cura); gasta(k); aviso('Vendado: +45 de vida', 2); } } }
  if (E.encendida) { E.bat = Math.max(0, E.bat - dt * .2); if (E.bat <= 0) { E.encendida = false; aviso('La linterna se ha quedado sin batería'); } }
  const q = candidato(); E.cand = q; if (q && T.KeyE) { if (!E.eUsada) { E.mant += dt; if (E.mant >= q.dura) { E.mant = 0; E.eUsada = true; q.hace(); } } } else { E.mant = 0; if (!T.KeyE) E.eUsada = false; }
}
function puertas(dt) {
  nave.puertas.forEach(h => { const p = h.p, x = p.x * 2 + 1, z = p.y * 2 + 1; let ab = false; if (p.rota) ab = true; else if (!mapa.bloqueada(p)) ab = Math.hypot(E.x - x, E.z - z) < 2.3 || E.equipo.some(m => !m.muerto && Math.abs(m.x - x) < 2.1 && Math.abs(m.z - z) < 2.1) || E.monstruos.some(m => !m.muerto && !m.quietoM && Math.abs(m.x - x) < 2.1 && Math.abs(m.z - z) < 2.1); if (ab !== p.abierta) { p.abierta = ab; S.toca('puerta', [x, 1, z], .8); } p.a = lim(p.a + (ab ? dt : -dt) * 3.2, 0, 1); h.h.forEach((o, i) => { o.position.x = (i ? 1 : -1) * p.a * .8; o.visible = p.a < .99; }); });
}

// ---------- luces y cámara ----------
function luces(dt) {
  const al = E.fase === 2, t = E.t, dia = E.acto !== 'oscuro', par = dia && E.acto === 'emboscada' ? (E.em.t < 5 ? (Math.random() < .25 ? .3 : 1) : .55 + .45 * Math.sin(t * 9)) : 1; luz.amb.intensity = dia ? 2.6 * par : .1; esc.fog.density = dia ? .014 : .045; E.apagon = Math.max(0, (E.apagon || 0) - dt); luz.traje.position.set(E.x, E.y - .25, E.z);
  const r = [Math.cos(E.ry), -Math.sin(E.ry)], f = mira(); luz.foco.position.set(E.x - r[0] * .22 + f.x * .1, E.y - .16, E.z - r[1] * .22 + f.z * .1); luz.foco.target.position.set(E.x + f.x * 8, E.y + f.y * 8, E.z + f.z * 8); const debil = E.bat < 15 ? (Math.random() < .1 ? .1 : .6) : 1, ap = E.apagon > 0 ? (Math.random() < .5 ? 0 : .5) : 1; luz.foco.intensity = E.encendida ? 105 * debil * ap : 0; luz.foco.shadow.autoUpdate = E.encendida;
  E.fogonazo = Math.max(0, (E.fogonazo || 0) - dt * 13); luz.tiro.color.set(E.colorTiro || 0xffc27a); luz.tiro.intensity = E.fogonazo * 110; luz.tiro.position.set(E.x + f.x * .8, E.y + f.y * .8, E.z + f.z * .8); manos.fogonazo.intensity = E.fogonazo * 6;
  luz.fijas.forEach(l => { l.f += dt; l.i = l.t === 'fija' ? 1 : l.t === 'late' ? .15 + .85 * Math.max(0, Math.sin(l.f * 2.2)) : l.t === 'falla' ? (Math.sin(l.f * 7) + Math.sin(l.f * 17.3) + Math.sin(l.f * 3.1) > .2 ? 1 : .04) : l.t === 'fuego' ? .7 + Math.random() * .4 : 0; if (l.t === 'chispa') { l.k = Math.max(0, (l.k || 0) - dt * 6); if (Math.random() < dt * .7) { l.k = 1; part.suelta(l.x, l.y, l.z, 16, 0xaaddff, 1.8, .9); if (Math.hypot(l.x - E.x, l.z - E.z) < 14) S.toca('chispa', [l.x, l.y, l.z], .6); } l.i = l.k * 2; } if (l.t === 'fuego' && Math.random() < dt * 30) part.suelta(l.x + azar(-.3, .3), .2, l.z + azar(-.3, .3), 1, 0xff7722, .4, 1, 9); if (al) l.i = .2 + .8 * Math.max(0, Math.sin(t * 5)); if (E.apagon > 0) l.i *= Math.random() < .5 ? 0 : 1; if (dia) l.i = l.t === 'fuego' ? 0 : par; if (l.b) l.m.color.copy(al ? ROJO : dia ? BLANCO : l.c).multiplyScalar(.05 + l.i * .9); });
  luz.orden = (luz.orden || 0) - dt; if (luz.orden <= 0) { luz.orden = .25; luz.cerca = luz.fijas.slice().sort((a, b) => Math.hypot(a.x - E.x, a.z - E.z) - Math.hypot(b.x - E.x, b.z - E.z)).slice(0, 4); } luz.sala.forEach((s, i) => { const l = luz.cerca[i]; s.position.set(l.x, l.y - .1, l.z); s.color.copy(al ? ROJO : dia ? (E.acto === 'emboscada' && E.em.t > 5 ? ROJO : BLANCO) : l.c); const d = Math.hypot(l.x - E.x, l.z - E.z); s.intensity = l.i * (dia ? 26 : 13) * lim((22 - d) / 6, 0, 1); });
  luz.bengala.forEach((s, i) => { const b = E.bengalas[E.bengalas.length - 1 - i] || (i === 0 && E.vuelan.find(v => v.enc)); s.intensity = b ? (70 + Math.random() * 25) * lim((b.t || 9) / 4, 0, 1) : 0; if (b) s.position.set(b.x, (b.y || 0) + .35, b.z); });
  const on = E.fase === 2 ? 1 : E.fase === 1 ? E.arranque / 100 : 0; nave.motor.anillos.forEach((a, i) => a.rotation.z += dt * on * (i % 2 ? 9 : -9)); nave.motor.luz.color.setRGB(.03 + on * 1.2, .04 + on * .5, .05 + on * .15); nave.reactor.luz.color.setRGB(.03, .28 + Math.sin(t * 1.5) * .1, .36 + Math.sin(t * 1.5) * .12);
}
function camara(dt) {
  E.sacude = Math.max(0, E.sacude - dt * 1.1); E.patada *= Math.exp(-dt * 9); if (E.fase === 2 && Math.random() < dt * .1) { E.sacude = .2; S.toca('pisada', null, .5); } const b = Math.sin(E.bamb * 2) * .03, s = E.sacude * .06; cam.position.set(E.x, E.y + b, E.z); cam.rotation.set(lim(E.rx + E.patada + azar(-s, s), -1.5, 1.5), E.ry + azar(-s, s), (E.incl || 0) + Math.sin(E.bamb) * .006 + azar(-s, s) * .6);
  // manos
  const a = E.ataque, qx = Math.cos(E.bamb) * .012, qy = Math.abs(Math.sin(E.bamb)) * .014 + Math.sin(E.t * 1.6) * .004; E.saca = Math.max(0, (E.saca || 0) - dt * 4); const t = E.inv[E.sel].t, o = OBJ[t], D = manos.der, I = manos.izq, ducto = E.agachado && E.y < .8 ? 1 : 0; let dx = .165, dy = -.165, dz = -.46, rx = .42, ry = .16, rz = 0; let ix = -.175, iy = -.17, iz = -.46, irx = .42, iry = -.16;
  if (o.clase === 'fuego') { dx = .13; dy = -.17; dz = -.42; rx = .31; ry = .03; if (E.recarga > 0) { rx = -.6 * Math.sin(E.recarga / o.recarga * PI); rz = .5 * Math.sin(E.recarga / o.recarga * PI); ix = .02; iy = -.24; iz = -.42 + Math.sin(E.recarga * 9) * .03; } else if (!E.encendida && t !== 'pistola') { ix = .03; iy = -.2; iz = -.62; iry = .5; } } if (E.gesto === 'tiro' && a > 0) { dz += a * .07; rx += a * .25; }
  else if (a > 0) { const k = 1 - a, sube = Math.sin(Math.min(1, k / .25) * PI / 2) * (k < .25 ? 1 : 0), baja = k < .25 ? 0 : Math.sin((k - .25) / .75 * PI); if (t === 'ninguna') { if (E.mano > 0 || E.encendida) { dz -= baja * .3; dx -= baja * .16; dy += baja * .1; ry += baja * .3; } else { iz -= baja * .3; ix += baja * .16; iy += baja * .1; iry -= baja * .3; } } else if (E.gesto === 'golpe') { rx += sube * .9 - baja * 1.15; rz += baja * .75 - sube * .2; dy += sube * .14 + baja * .07; dx -= baja * .17; dz -= baja * .17; } else { rx += sube - baja * 1.2; dz -= baja * .25; } }
  if (E.cura > 0) { const k = Math.sin((1.1 - E.cura) * 14) * .03; dx = .05 + k; dy = -.13; dz = -.34; ry = .9; ix = -.07; iy = -.17; iz = -.33; iry = -.7; } if (ducto && a <= 0) { dy -= .02; const g = Math.sin(E.bamb); dz -= g * .06; iz += g * .06; } dy -= E.saca * .25; if (E.mant > 0) { iz -= .12; iy += .05; ix += .05; }
  const m = (g, x, y, z, a, b, c) => { const k = Math.min(1, dt * (E.ataque > 0 ? 30 : 13)); g.position.x += (x - g.position.x) * k; g.position.y += (y - g.position.y) * k; g.position.z += (z - g.position.z) * k; g.rotation.x += (a - g.rotation.x) * k; g.rotation.y += (b - g.rotation.y) * k; g.rotation.z += (c - g.rotation.z) * k; }; m(D, dx + qx, dy - qy, dz, rx, ry, rz); m(I, ix + qx, iy - qy, iz, irx, iry, 0);
  manos.izq.visible = !E.manco; manos.linterna.visible = E.linterna; manos.linterna.foco && (manos.linterna.foco.visible = E.encendida); manos.pinta(E.vida, E.linterna ? E.bat : 0, E.t);
}

// ---------- pantalla: detector y mapa ----------
function detector(g) { { const on = (E.t * .7) % 1; g.fillStyle = 'rgba(2,14,8,.92)'; g.fillRect(0, 0, 150, 90); g.strokeStyle = '#1f7a48'; g.lineWidth = 1; [30, 55, 80].forEach(r => { g.beginPath(); g.arc(75, 86, r, PI, 0); g.stroke(); }); g.strokeStyle = `rgba(90,255,150,${1 - on})`; g.lineWidth = 2; g.beginPath(); g.arc(75, 86, on * 82, PI, 0); g.stroke(); let mas = 99; E.monstruos.forEach(m => { if (m.muerto || m.v < .25) return; const dx = m.x - E.x, dz = m.z - E.z, d = Math.hypot(dx, dz); if (d > 17) return; const a = Math.atan2(dx, dz) - E.ry, x = Math.sin(a) * d, y = -Math.cos(a) * d; if (y < 0) return; mas = Math.min(mas, d); g.fillStyle = '#aaffcc'; g.beginPath(); g.arc(75 + x * 4.8, 86 - y * 4.8, 4, 0, 7); g.fill(); }); g.fillStyle = '#7dffae'; g.font = '11px monospace'; g.fillText(mas < 99 ? mas.toFixed(0) + ' m' : '--', 6, 14); E.bip -= .016; if (mas < 99 && E.bip <= 0) { E.bip = .15 + mas / 14; S.toca('bip'); } } }
function pintaMapa(g, W, H) { const an = Math.min(W * .86, H * 1.05), k = an / mapa.ANCHO, al = k * mapa.ALTO; g.save(); g.translate((W - an) / 2, (H - al) / 2); g.fillStyle = 'rgba(3,12,16,.94)'; g.fillRect(0, 0, an, al);
  mapa.cas.forEach(q => { if (q.tipo === '.') { g.fillStyle = E.salas[q.sala.id] ? (q.sala.pasillo ? '#1d4a55' : '#2a6675') : '#0d2229'; g.fillRect(q.x * k, q.y * k, k + .5, k + .5); } else if (q.tipo === 'v') { const co = mapa.cas.some(o => o.red === q.red && o.rejas && Object.values(o.rejas).some(r => r.abierta)); if (co) { g.fillStyle = '#5a5233'; g.fillRect(q.x * k + k * .3, q.y * k + k * .3, k * .4, k * .4); } } }); mapa.puertas.forEach(p => { g.fillStyle = !mapa.bloqueada(p) ? '#7fe9b0' : { azul: '#3f9bff', verde: '#5dff6a', roja: '#ff4a3a', motor: '#ffb020', corriente: '#ffb020', atascada: '#999' }[p.cierre]; g.fillRect(p.x * k + 2, p.y * k + 2, k - 4, k - 4); }); g.fillStyle = '#cdeff7'; g.textAlign = 'center'; g.font = `${k * .95}px Arial`; mapa.SALAS.filter(s => !s.pasillo).forEach(s => { const p = s.n.split(' '), n = p.length > 2 ? [p.slice(0, -1).join(' '), p[p.length - 1]] : [s.n]; n.forEach((t, i) => g.fillText(t, (s.x + s.w / 2) * k, (s.y + s.h / 2 + i * 1.1) * k, s.w * k)); }); g.save(); g.translate(E.x / 2 * k, E.z / 2 * k); g.rotate(-E.ry); g.fillStyle = '#ffde59'; g.beginPath(); g.moveTo(0, -k * .9); g.lineTo(k * .6, k * .6); g.lineTo(-k * .6, k * .6); g.fill(); g.restore(); g.restore();
}

// ---------- el equipo ----------
function ponCompa(e, i) { const p = G.persona({ ...e, ropa: 'astro', casco: true }), a = G.objeto('cortador'); p.traverse(o => { if (o.isMesh) o.castShadow = false; }); a.scale.setScalar(1.35); a.position.set(0, -.08, .04); a.rotation.set(PI / 2, 0, 0); p.bra[1].m.add(a); const c = { p, e, n: e.n, x: E.x + (i - 1) * 1.7, z: E.z + (i === 1 ? 3.4 : 2.7), ry: i === 1 ? 0 : (i ? .5 : -.5), f: i, v: 0, tira: 0, muerto: 0, d: { grande: 1, r: .3 }, lado: i - 1 }; esc.add(p); E.equipo.push(c); return c; }
function compas(dt) {
  E.equipo.forEach((c, i) => { const p = c.p; if (c.guion) return; if (c.muerto) return; const d = dist(c, E), ve = mapa.ve(c.x, c.z, E.x, E.z); let tx = 0, tz = 0;
    const ax = E.x + Math.cos(E.ry) * c.lado * 1.5 + Math.sin(E.ry) * (c.lado ? .6 : 1.9), az = E.z - Math.sin(E.ry) * c.lado * 1.5 + Math.cos(E.ry) * (c.lado ? .6 : 1.9); if (d > 2.6 || d < 1) { let q = ve ? { x: ax, z: az } : null; if (d < 1) q = { x: c.x * 2 - E.x, z: c.z * 2 - E.z }; if (!q) { const s = haciaDonde(c, E.campoG); if (s) { const [a, b] = mapa.centro(s.x, s.y); q = { x: a, z: b }; } } if (q) { const l = Math.hypot(q.x - c.x, q.z - c.z) || 1; if (l > .3) { tx = (q.x - c.x) / l; tz = (q.z - c.z) / l; } } }
    E.equipo.forEach(o => { if (o !== c && !o.muerto) { const l = dist(o, c); if (l < .9 && l > .01) { tx += (c.x - o.x) / l * .7; tz += (c.z - o.z) / l * .7; } } }); if (E.mirar && d < 7) { const f = mira(), l = Math.hypot(f.x, f.z) || 1, fx = f.x / l, fz = f.z / l, ad = (c.x - E.x) * fx + (c.z - E.z) * fz, la = (c.x - E.x) * -fz + (c.z - E.z) * fx; if (ad > 0 && Math.abs(la) < 1.3) { const q = la < 0 ? -1 : 1; tx = -fz * q; tz = fx * q; } } /* que no tape lo que está pasando */ const x0 = c.x, z0 = c.z, h = Math.max(1, Math.hypot(tx, tz)), v = d > 6 ? 5.6 : 3.3; mapa.mover(c, tx / h * v * dt, tz / h * v * dt, .3, true); const vr = Math.hypot(c.x - x0, c.z - z0) / dt; c.v += (Math.min(1, vr / 3.4) - c.v) * Math.min(1, dt * 8);
    let ob = c.v > .1 ? Math.atan2(tx, tz) : E.ry + PI, bl = null, md = 14; E.monstruos.forEach(m => { const l = dist(m, c); if (!m.muerto && l < md && mapa.ve(c.x, c.z, m.x, m.z)) { md = l; bl = m; } }); c.tira -= dt; if (bl) { ob = Math.atan2(bl.x - c.x, bl.z - c.z); if (c.tira <= 0) { c.tira = azar(.3, .65); S.toca('laser', [c.x, 1.3, c.z], .4); const n = 12; for (let k = 2; k < n; k++) part.suelta(mez(c.x, bl.x, k / n), mez(1.25, bl.d.alto * .6, k / n), mez(c.z, bl.z, k / n), 1, 0x55e8ff, .1, .16); danar(bl, 9, bl.x - c.x, bl.z - c.z, .4); } }
    c.ry += giro(ob - c.ry) * Math.min(1, dt * 8); c.f += dt * (2 + vr * 1.9); postura(c); p.position.set(c.x, 0, c.z); p.rotation.set(0, c.ry, 0); p.cara(dt); });
}
function postura(c) { const p = c.p; if (c.v > .08) p.anda(c.f, Math.min(1.15, c.v)); else p.quieto(E.t + c.lado); p.bra[1].h.rotation.set(-1.05, 0, -.12); p.bra[1].c.rotation.set(-.42, 0, 0); p.bra[0].h.rotation.set(-.95, 0, .45); p.bra[0].c.rotation.set(-.75, 0, .4); }
function tumba(e, x, z, ry) { const p = G.persona({ ...e, ropa: 'astro', casco: true }); p.quieto(0); p.bra[0].h.rotation.set(-.4, 0, -1.1); p.bra[1].h.rotation.set(-2.4, 0, .5); p.pie[0].h.rotation.x = -.35; p.pie[0].c.rotation.x = .6; p.cue.rotation.y = .5; p.r.cierra = 1; p.cara(.01); p.rotation.order = 'YXZ'; p.rotation.set(-PI / 2, ry, 0); p.position.set(x, .13, z); esc.add(p); charco(x, z, .8, 0x4a0304); return p; }
const discoG = new R.CircleGeometry(1, 26); function charco(x, z, r, c) { const m = G.pon(esc, discoG, new R.MeshPhongMaterial({ color: c, specular: 0xffffff, shininess: 160, transparent: true, opacity: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), x, .016, z, -PI / 2, 0, azar(0, 6)); m.scale.set(r, r * .8, 1); return m; }

// ---------- LA EMBOSCADA ----------
const enComedor = () => { const l = mapa.cas.filter(c => c.tipo === '.' && !c.mueble && c.sala.id === 'comedor').map(c => mapa.centro(c.x, c.y)).filter(([x, z]) => Math.hypot(x - E.x, z - E.z) > 3); return uno(l); };
const delTecho = (t, n = 1) => { for (let i = 0; i < n; i++) { const [x, z] = enComedor(); nace(t, x, z, { caza: true, memoria: 60, cae: true, y: 1.7, ry: azar(0, 6) }); S.toca('chillido', [x, 2, z], .7); } };
const compa = n => E.equipo.find(c => c.n === n), miraA = (x, z, y = 1, s = 2.2) => { E.mirar = { x, z, y, t: s }; };
function empiezaEmboscada() {
  E.acto = 'emboscada'; E.em = { t: 0, i: 0 }; S.toca('acepta'); usa.musica(null); nave.puertas.forEach(h => { const p = h.p; if ((p.x === 56 - 21 && p.y === 20) || (p.x === 56 - 22 && p.y === 28)) { p.cierre = 'sellada'; p.forzada = false; h.led.color.set(0xff3020); } });
  E.equipo.forEach((c, i) => { const q = mapa.casilla(c.x, c.z); if (!q.sala || q.sala.id !== 'comedor') [c.x, c.z] = mapa.centro(C.MESA[0] - 1 + i, C.MESA[1] + 2); });
}
const ACTOS = [
  [.2, () => { S.toca('puerta'); usa.dice(['Vega: Es una grabación. Lleva años sonando.']); }], [3.4, () => { usa.dice(['Toro: Entonces… ¿quién la ha encendido?']); S.toca('golpes', [E.x, 3, E.z]); }],
  [6.6, () => { S.toca('susto'); usa.musica('combate'); aviso('¡ES UNA TRAMPA!', 3); delTecho('acechador', 2); delTecho('reptador', 2); E.sacude = .4; }], [12, () => delTecho('acechador', 2)],
  [17, () => { const c = compa('Nube'); c.guion = 'nube'; c.gt = 0; usa.dice(['Nube: ¡Me ha cogido! ¡LEO! ¡LEEEO!']); S.toca('chillido', [c.x, .4, c.z]); miraA(c.x, c.z, .6, 3.4); }], [21.6, () => usa.dice(['Vega: ¡NUBE!'])],
  [23, () => { delTecho('reptador', 3); delTecho('acechador', 1); }], [30, () => { const c = compa('Toro'); c.guion = 'toro'; c.gt = 0; usa.dice(['Toro: ¡Vienen del techo! ¡Cuidado, detrás de…!']); miraA(c.x, c.z, 1.6, 4); c.seg = nace('segador', c.x - Math.sin(c.ry) * 1.1, c.z - Math.cos(c.ry) * 1.1, { cae: true, y: 1.6, ry: c.ry, caza: true, memoria: 60, aturde: 4.2 }); }],
  [35, () => usa.dice(['Vega: ¡Toro! No… no, no, no.'])], [37, () => { delTecho('acechador', 3); delTecho('bruto', 1); }], [43.5, () => usa.dice(['Vega: Son demasiados. Escúchame, Leo: alguien tiene que salir y contarlo.'])],
  [49, () => { const c = compa('Vega'); c.guion = 'vega'; c.gt = 0; miraA(c.x, c.z, 1.2, 5); usa.dice(['Vega: Ha sido un honor volar contigo.']); S.toca('fija'); }],
  [53.4, () => { S.toca('explota'); S.toca('bum'); usa.velo('#fff', 1); E.sacude = 1; usa.musica(null); }], [53.9, () => usa.velo('#000', 1)], [57.5, () => { const v = compa('Vega'), t = compa('Toro'); E.cuerpos = [['Vega', v.x, v.z, v.ry], ['Toro', t.x, t.z, t.ry]]; E.equipo.forEach(c => esc.remove(c.p)); E.equipo = []; oscuridad(true); }],
];
function emboscada(dt) {
  const M = E.em; M.t += dt; while (M.i < ACTOS.length && M.t >= ACTOS[M.i][0]) { ACTOS[M.i++][1](); if (E.acto !== 'emboscada') return; }
  E.equipo.forEach(c => { if (!c.guion || c.muerto) return; const p = c.p, k = c.gt += dt;
    if (c.guion === 'nube') { const bx = 61.4, bz = 55; if (!c.o) c.o = [c.x, c.z]; const cae = sua(0, .5, k), tir = lim((k - 1) / 1.9, 0, 1) ** 2; c.x = mez(c.o[0], bx, tir); c.z = mez(c.o[1], bz, tir); c.ry = Math.atan2(c.o[0] - bx, c.o[1] - bz); if (k > .6 && !c.rj) { c.rj = 1; const h = nave.rejas.reduce((a, b) => Math.hypot(b.b.parent.position.x - bx, b.b.parent.position.z - bz) < Math.hypot(a.b.parent.position.x - bx, a.b.parent.position.z - bz) ? b : a); abreReja(h, true); } p.quieto(0); p.bra.forEach(b => { b.h.rotation.set(-2.7 + Math.sin(k * 15 + b.s) * .4, 0, b.s * .4); b.c.rotation.x = -.3; }); p.pie.forEach(b => { b.h.rotation.x = Math.sin(k * 17 + b.s * 2) * .3; }); p.r.boca = 1; p.cara(dt); p.rotation.order = 'YXZ'; p.rotation.set(PI / 2 * cae, c.ry, 0); p.position.set(c.x, .16 * cae, c.z); if (E.mirar) { E.mirar.x = c.x; E.mirar.z = c.z; } if (tir > 0 && Math.random() < .7) part.suelta(c.x, .15, c.z, 2, 0xc01010, .8, .5); if (tir > 0 && Math.random() < dt * 9) S.toca('pata', [c.x, .2, c.z]); if (tir >= 1) { c.muerto = 1; p.visible = false; S.toca('carne', [bx, .5, bz]); S.toca('chillido', [bx - 2, .5, bz], .6); part.suelta(bx, .5, bz, 70, 0xc01010, 3, 1); charco(bx + .4, bz, .7, 0x4a0304); } }
    if (c.guion === 'toro') { const s = c.seg, sube = sua(.9, 1.3, k) * (1 - sua(3, 3.35, k)), ti = sua(3, 3.6, k); if (!c.o) c.o = [c.x, c.z]; if (k > .9 && !c.cl) { c.cl = 1; S.toca('carne', [c.x, 1, c.z]); S.toca('herida', [c.x, 1, c.z]); E.sacude = .3; } if (s && !s.muerto) { s.aturde = Math.max(s.aturde, .1); s.vida = Math.max(s.vida, 60); if (k > .5 && k < 3.2) s.golpe = 1; } if (k > .9 && k < 3.2) part.suelta(c.x, 1.2 + sube * .8, c.z, 3, 0xc01010, 1.4, .7); if (ti > 0 && !c.la) { c.la = 1; const o = { x: c.x, z: c.z }; mapa.mover(o, Math.sin(c.ry) * 1.7, Math.cos(c.ry) * 1.7, .4, true); c.hasta = [o.x, o.z]; } if (c.hasta) { c.x = mez(c.o[0], c.hasta[0], ti); c.z = mez(c.o[1], c.hasta[1], ti); } p.quieto(0); p.bra.forEach(b => { b.h.rotation.set(-.6 + Math.sin(k * 9 + b.s) * .3 * sube, 0, b.s * (.5 + sube * .5)); }); p.pie.forEach(b => { b.h.rotation.x = Math.sin(k * 11 + b.s * 2) * .35 * sube; }); p.r.boca = sube; p.cara(dt); p.rotation.order = 'YXZ'; p.rotation.set(-.35 * sube - PI / 2 * ti, c.ry, 0); p.position.set(c.x, sube * .8 + .13 * ti, c.z); if (k > 3.7) { c.muerto = 1; S.toca('pisada', [c.x, 0, c.z]); charco(c.x, c.z, .8, 0x4a0304); } }
    if (c.guion === 'vega') { c.v *= .9; p.quieto(E.t); const q = sua(.3, 1.4, k); p.bra[1].h.rotation.set(-1.9 * q, 0, .2); p.bra[1].c.rotation.set(-.7 * q, 0, 0); p.bra[0].h.rotation.set(-1.1, 0, .5); p.bra[0].c.rotation.set(-1, 0, .3); c.ry += giro(Math.atan2(E.x - c.x, E.z - c.z) - c.ry) * Math.min(1, dt * 5); if (!c.gr) { c.gr = G.pon(p.bra[1].m, G.esf(.07, 12), G.brillo(0xff4a20, 2), 0, -.12, .02); } c.gr.scale.setScalar(1 + Math.sin(k * (8 + k * 6)) * .35); p.position.set(c.x, 0, c.z); p.rotation.set(0, c.ry, 0); p.cara(dt); if (Math.random() < dt * 5) S.toca('bip'); } });
}
// se apagan las luces: a partir de aquí es el juego del 1
function oscuridad(despierta) {
  E.acto = 'oscuro'; E.monstruos.forEach(m => esc.remove(m.c.g)); E.monstruos = []; E.acidos = []; E.mirar = null; usa.musica(null); S.zumba(1); if (E.balizaLuz) E.balizaLuz.visible = false; nave.puertas.forEach(h => { const p = h.p; if (p.cierre === 'sellada') { p.cierre = null; h.led.color.set(0x7fe9b0); } if (p.cierre === 'motor' && E.fase < 2) p.forzada = false; });
  E.cuerpos.forEach(([n, x, z, ry]) => tumba(EQUIPO.find(e => e.n === n), x, z, ry)); if (!E.cuerpos.some(c => c[0] === 'Nube')) { const [x, z] = mapa.centro(56 - 50, 39); E.cuerpos.push(['Nube', x, z, 1]); tumba(EQUIPO.find(e => e.n === 'Nube'), x, z, 1); }
  C.NIDOS.concat(E.manco ? C.NIDOS2 : []).forEach(([t, x, y], i) => { if (!E.muertos[i]) { const [cx, cz] = mapa.centro(x, y); if (Math.hypot(cx - E.x, cz - E.z) > 7) nace(t, cx, cz, { nido: i }); } });
  usa.caidos(); if (!despierta) return; E.bajas = E.muertes; E.inv = [{ t: 'cuchillo', n: 1 }]; E.mun = { balas: 0, cartuchos: 0, plasma: 0, energia: 0 }; E.vida = 70; E.desp = 0; E.salas = { comedor: 1 }; E.sel = 0; ponEnMano(0); campos(); usa.velo('#000', 1); S.toca('latido'); usa.dice(['Leo: …¿Vega?', 'Leo: ¿Toro? ¿Nube?… ¿Alguien?', 'Leo: Están muertos. Todos. Solo quedo yo.', 'Leo: El rifle se ha partido en la explosión. Me queda el cuchillo.']);
}

// ---------- EL BRAZO ----------
function empiezaLucha() { // busca hacia dónde hay más sitio; si no hay, espera a que salgas a un lugar más ancho
  const c = mapa.casilla(E.x, E.z); if (c.tipo !== '.' || E.muerto || E.cura > 0) return; let mejor = 0, a = 0; for (let i = 0; i < 24; i++) { const q = i * PI / 12, x = -Math.sin(q), z = -Math.cos(q); let l = 0; while (l < 6 && !mapa.solido(E.x + x * l + z * .55, E.z + z * l - x * .55, true) && !mapa.solido(E.x + x * l - z * .55, E.z + z * l + x * .55, true)) l += .2; const v = l - Math.abs(giro(q - E.ry)) * .25; if (l >= 4.2 && v > mejor) { mejor = v; a = q; } } if (!mejor) return;
  const m = G.criatura('desgarrador'); esc.add(m.g); E.recarga = E.ataque = E.mant = 0; E.cand = null; E.agachado = E.quiereAgachar = false; E.monstruos.forEach(q => { q.c.g.visible = false; if (!q.muerto) { q.caza = false; q.memoria = 0; if (dist(q, E) < 9 && !q.quietoM) { const s = sitioLejos(12, 26, q.d.grande); if (s) [q.x, q.z] = s; } } }); E.acidos = [];
  E.lucha = { t: 0, a, m, ry: E.ry, rx: E.rx, q: { id: 1, v: 0, fase: 0, golpe: 0, boca: 0, caza: true, aire: 0 }, clava: -1, espera: 0, hecho: {}, sel: E.sel }; ponEnMano(E.inv.findIndex(i => i.t === 'cuchillo')); manos.der.visible = manos.izq.visible = true; cam.add(manos.der, manos.izq); E.lucha.manga = G.pon(manos.der, G.cil(.064, .08, .7, 18), G.mat.traje, .012, 0, .8, PI / 2); if (enMano) enMano.visible = false; S.calla(); usa.musica('agonia'); S.toca('susto'); S.toca('desgarrador', [E.x - Math.sin(a) * 4, 1, E.z - Math.cos(a) * 4]);
}
const vA = new R.Vector3();
function lucha(dt) {
  const L = E.lucha, una = (n, t) => { if (!L.hecho[n] && L.t >= t) { L.hecho[n] = 1; return true; } return false; }, lento = L.t > 5.6 && L.t < 7.3 ? .5 : 1; dt *= lento; if (L.clava >= 0) L.clava += dt; else if (L.t < 8.8) L.t += dt; else L.espera += dt; E.t += dt; const t = L.t, a = L.a, f = [-Math.sin(a), -Math.cos(a)], r = [Math.cos(a), -Math.sin(a)], w = (ad, la) => [E.x + f[0] * ad + r[0] * la, E.z + f[1] * ad + r[1] * la], g = L.m.g, q = L.q, k = L.clava, D = manos.der, I = manos.izq, temb = Math.sin(E.t * 31) * .012, muerde = sua(4.1, 4.45, t) * (1 - sua(5.6, 5.8, t)), arr = sua(5.6, 6, t), vuelve = sua(7.3, 7.9, t), cae = sua(.55, 1.2, t), sube = k > 2.9 ? sua(2.9, 4.5, k) : 0;
  // el monstruo
  const em = .5 + .5 * Math.sin(E.t * 7.5), at = t > 1.2 && (t < 4.1 || t > 7.3) && k < 0 ? em ** 3 : 0; let ad = t < .75 ? mez(4.4, 1.42, sua(0, .75, t)) : 1.42 - at * .13 + muerde * .1 + arr * (1 - vuelve) * .35, la = -muerde * .2 + arr * (1 - vuelve) * .75, my = t < .75 ? Math.sin(sua(0, .75, t) * PI) * .75 : .02; q.aire = t < .7 ? 1 : 0; q.boca = t < .75 ? 1 : muerde > .5 ? .35 : k >= 0 ? .5 : .45 + at * .55; q.v = 0; L.m.anima(q, dt, E.t); L.m.cue.rotation.x = .15 + at * .2; L.m.cab.rotation.x = .05; L.m.cue.rotation.y = -muerde * .3 + Math.sin(E.t * 19) * .22 * muerde; L.m.cab.rotation.z = Math.sin(E.t * 19 + 1) * .3 * muerde;
  let gz = 0; if (k >= 0) { const mu = k > .22 && k < 1.3 ? Math.sin(k * 60) * .03 : 0; la += mu; gz = sua(1.5, 2.3, k) * 1.35; la -= sua(1.5, 2.4, k) * .75; my -= sua(1.6, 2.4, k) * .35; L.m.cab.rotation.z += sua(.1, .3, k) * .25; } const [gx, gzz] = w(ad, la); g.position.set(gx, my, gzz); g.rotation.set(0, a, gz); g.updateMatrixWorld(true);
  // los ojos de Leo
  const y = mez(mez(1.62, .4, cae), 1.62, sube), mal = Math.max(muerde, at * .5) * .03 + (t > .7 && t < 1.4 ? .05 : 0), s = () => azar(-1, 1) * mal; const [cx, cz] = w(-.28 * cae * (1 - sube), 0); cam.position.set(cx + s(), y + s(), cz + s()); E.ry = L.ry + giro(a - L.ry) * sua(0, .45, t); E.rx = mez(L.rx * (1 - sua(0, .4, t)), .5, cae) - muerde * .12 - arr * (1 - vuelve) * .3; E.rx = mez(E.rx, 0, sube); cam.rotation.set(E.rx + s(), E.ry + muerde * .22 + arr * (1 - vuelve) * .1 + s(), (cae - sube) * .05 * Math.sin(E.t * 1.7) + s()); cam.updateMatrixWorld(true);
  // las manos: sujetan la cabeza, se llevan la izquierda, la derecha busca el cuchillo
  const suj = sua(.9, 1.3, t); D.position.set(mez(.165, .17, suj), mez(-.165, -.07, suj) + temb - at * .02, mez(-.46, -.5 + at * .05, suj)); D.rotation.set(mez(.42, .75, suj), mez(.16, .3, suj), 0);
  if (!L.brazo) { I.position.set(mez(-.175, -.17, suj) + muerde * (.02 + Math.sin(E.t * 19) * .05), mez(-.17, -.07, suj) - temb + muerde * .05, mez(-.46, -.5 + at * .05, suj) - muerde * .1); I.rotation.set(mez(.42, .75, suj) - muerde * .3, mez(-.16, -.3, suj), Math.sin(E.t * 19) * .2 * muerde); }
  if (t > 6.2) { const b = sua(6.6, 7.6, t); D.position.set(mez(.17, .3, b), mez(-.07, -.2, b) + temb, mez(-.5, -.42, b)); D.rotation.set(.75, .3 * (1 - b), 0); if (enMano) enMano.visible = b > .6; }
  // golpes de la escena
  if (una('gol', .72)) { S.toca('pisada'); S.toca('herida'); E.herida = 1; E.vida = Math.min(E.vida, 60); } if (una('sue', 1.2)) { S.toca('golpes'); usa.dice(['Leo: ¡Quítate! ¡QUÍTATE DE ENCIMA!']); } if (at > .97 && t < 8.8 && Math.random() < .3) S.toca('desgarrador', [gx, 1, gzz], .6); if (una('mu', 4.3)) { S.toca('carne'); S.toca('chillido'); usa.dice(['Leo: ¡El brazo no! ¡NO, NO, AAAH!']); } if (muerde > .3) { I.getWorldPosition(vA); part.suelta(vA.x, vA.y, vA.z, 3, 0xd01414, 1.3, .6); E.herida = Math.max(E.herida, .7); }
  if (una('arr', 5.6)) { S.toca('roto'); S.toca('carne'); S.toca('carne', null, .8); E.vida = 30; E.herida = 1; I.getWorldPosition(vA); cam.remove(I); esc.add(I); I.position.copy(vA); G.pon(I, G.esf(.055, 12), new R.MeshPhongMaterial({ color: 0x8a0a0a, specular: 0xff9999, shininess: 120 }), -.012, 0, .46); G.pon(I, G.cil(.016, .016, .07, 8), G.mat.blanco, -.012, 0, .5, PI / 2); L.brazo = { x: vA.x, y: vA.y + .15, z: vA.z, vx: f[0] * 2.9 - r[0] * .35, vy: 3.9, vz: f[1] * 2.9 - r[1] * .35, s: 0 }; }
  const B = L.brazo; if (B) { if (!B.s) { B.vy -= 7.2 * dt; if (!mapa.solido(B.x + B.vx * dt, B.z + B.vz * dt, true)) { B.x += B.vx * dt; B.z += B.vz * dt; } B.y += B.vy * dt; I.rotation.x += dt * 11; I.rotation.y += dt * 5; I.rotation.z += dt * 7; part.suelta(B.x, B.y, B.z, 5, 0xd01414, .9, .8); if (B.y < .07) { B.y = .07; if (B.vy < -1.4) { B.vy *= -.3; B.vx *= .4; B.vz *= .4; S.toca('carne', [B.x, 0, B.z]); } else { B.s = 1; I.rotation.set(0, a + 1.1, 1.2); B.ch = charco(B.x, B.z, .1, 0x5a0405); } } I.position.set(B.x, B.y, B.z); } else { B.s += dt; const e = Math.min(.55, .1 + B.s * .14); B.ch.scale.set(e, e * .75, 1); if (B.s < 5) part.suelta(B.x, .1, B.z, 1, 0xd01414, .5, .5); } }
  if (una('v1', 6.5)) usa.dice(['Leo: Mi brazo… No. No puedo… Se acabó. Voy a morir aquí.']); if (una('v2', 7.5)) S.toca('desgarrador', [gx, 1, gzz]);
  if (t > 5.8 && k < 1.5 && Math.random() < dt * 14) { vA.set(-.2, -.25, -.3); cam.localToWorld(vA); part.suelta(vA.x, vA.y, vA.z, 2, 0xd01414, .8, .5); }
  // ¡corre!
  if (t >= 8.8 && k < 0) { usa.prompt(true); E.vida = Math.max(1, 30 - L.espera * 3.4); E.herida = Math.max(E.herida, .35 + at * .4); if (Math.random() < dt * 2.4) S.toca('latido'); if (raton.izq && !L.ap) { L.clava = 0; usa.prompt(false); S.toca('aire'); } else if (L.espera > [13, 9, 6.5][E.dif]) { usa.prompt(false); L.fin = 1; } } L.ap = raton.izq;
  if (L.fin) { acabaLucha(false); E.vida = 0; return morir('un Desgarrador. Había que clavarle el cuchillo'); }
  // el cuchillo entra por la sien
  if (k >= 0) { vA.set(.2, .07, .06); L.m.cab.localToWorld(vA); const sien = vA.clone(); cam.worldToLocal(vA); const den = k < .22 ? 1 - sua(0, .22, k) : k > 1.25 ? sua(1.25, 1.45, k) : 0, baja = sua(1.9, 2.8, k); D.position.set(mez(vA.x + .13 + den * .3, .165, baja), mez(vA.y - .015 + den * .1, -.3, baja), mez(vA.z + .02 + den * .05, -.46, baja)); D.rotation.set(mez(0, .42, baja), mez(.25, .16, baja), mez(PI / 2 - den * .5, 0, baja)); if (enMano) { enMano.visible = true; enMano.rotation.set(0, 0, 0); enMano.scale.setScalar(.72); }
    if (k > .2 && !L.hecho.cl) { L.hecho.cl = 1; S.toca('carne'); S.toca('roto', null, .7); S.toca('muere', [gx, 1, gzz]); E.sacude = .4; part.suelta(sien.x, sien.y, sien.z, 24, 0x6aff20, 1.6, .7); } if (k > .25 && k < 1.25 && Math.random() < .5) part.suelta(sien.x, sien.y, sien.z, 1, 0x6aff20, .5, .6); if (k > 1.28 && !L.hecho.sa) { L.hecho.sa = 1; S.toca('carne'); S.toca('acido', null, .7); usa.salpica(); } if (k > 1.28 && k < 2.7) { const c = 9 * (1 - (k - 1.28) / 1.5) + 1 | 0; part.suelta(sien.x, sien.y, sien.z, c, 0x6aff20, 2.1, .9, 1.6); } if (k > 1.7 && !L.ch) { const [x, z] = w(1.1, -.7); L.ch = charco(x, z, .1, 0x2a8a10); S.toca('pisada'); } if (L.ch) { const e = Math.min(1, .1 + (k - 1.7) * .5); L.ch.scale.set(e, e * .8, 1); } if (k > 2.2 && !L.hecho.mu) { L.hecho.mu = 1; usa.musica(null); usa.dice(['Leo: …Sigo vivo. Con un brazo menos… pero sigo vivo.']); } if (k > 4.6) return acabaLucha(true); }
  // luces cercanas para que se vea
  luces(0); luz.traje.color.set(0xfff2e6); luz.foco.intensity = Math.min(luz.foco.intensity, 9); luz.traje.position.set(cx + r[0] * .5, .95 + sube * .5, cz + r[1] * .5); luz.traje.intensity = 2.6; luz.tiro.intensity = B ? 9 : t > .6 ? 3 : 0; luz.tiro.color.set(B ? 0xff8a70 : 0xffb0a0); const [lx, lz] = B ? [B.x, B.z] : w(2.6, 0); luz.tiro.position.set(lx, 1.7, lz); E.herida = Math.max(0, E.herida - dt * 1.2); part.paso(dt); manos.pinta(E.vida, E.linterna ? E.bat : 0, E.t); S.oye(E.x, .5, E.z, f[0], f[1]);
}
function acabaLucha(bien) {
  const L = E.lucha; E.lucha = null; cam.remove(manos.der, manos.izq); manos.der.remove(L.manga); manos.esc.add(manos.der); if (!L.brazo) manos.izq.visible = false; E.manco = true; E.brazoT = null; E.ry = L.a; E.rx = 0; E.vx = E.vz = 0; E.enfria = .5; if (enMano) { enMano.rotation.set(-.5, 0, .1); enMano.visible = true; } luz.traje.intensity = 3.2; luz.traje.color.set(0x9fc8ff); if (!bien) return; E.muertes++; E.vida = 45; E.susto = 25; E.monstruos.push({ t: 'desgarrador', d: C.MONSTRUOS.desgarrador, c: L.m, x: L.m.g.position.x, z: L.m.g.position.z, y: 0, ry: L.a, muerto: 1, lado: { gx: 0, gz: 1, k: 1 }, ancho: 1, fase: 0, golpe: 0, id: 1, recoge: 1 });
  C.NIDOS2.forEach(([t, x, y], i) => { const [cx, cz] = mapa.centro(x, y); if (Math.hypot(cx - E.x, cz - E.z) > 12) nace(t, cx, cz, { nido: C.NIDOS.length + i }); }); aviso('Sin el brazo izquierdo recargas más despacio. La linterna, enganchada al pecho.', 6); guardar();
}

// ---------- bucle ----------
const yo = { terror: true, get esc() { return esc; }, cam, manos, get E() { return E; }, get mapa() { return mapa; }, get nave() { return nave; }, objetivo, susto, empiezaLucha, empiezaEmboscada, oscuridad, corriente, arrancado, guardar, nace, coger, danar, OBJ };
yo.gira = (dx, dy) => { if (E.muerto || E.lucha || E.desp < 3) return; E.ry -= dx; E.rx = lim(E.rx - dy, -1.4, 1.4); };
yo.tecla = k => { if (E.muerto || E.lucha) return; if (k === 'KeyF') { if (E.acto !== 'oscuro' || !E.linterna) return aviso('No tienes linterna'); if (E.bat <= 0) return aviso('Sin batería: busca otra'); E.encendida = !E.encendida; S.toca('clic'); } if (k === 'KeyC') E.quiereAgachar = !E.quiereAgachar; if (k === 'KeyR') recargar(); if (k === 'KeyQ') curar(); if (k === 'KeyV') atacar(true); if (k === 'KeyG' || k === 'Space') lanzar(); if (k === 'KeyX') ponEnMano(E.sel + 1); if (/^Digit[1-9]$/.test(k) && +k[5] <= E.inv.length) ponEnMano(+k[5] - 1); };
yo.rueda = d => { if (!E.muerto && !E.lucha) ponEnMano(E.sel + d); };
yo.accion = () => E.cand && !E.muerto && !E.lucha ? E.cand : null;
yo.lista = () => E.inv.map((i, k) => { const o = OBJ[i.t]; return { k, sel: k === E.sel, n: o.n, clase: o.clase, x: o.clase === 'fuego' ? `${i.car}/${i.t === 'rifle' ? '∞' : E.mun[o.bala]}` : o.junta ? '×' + i.n : o.aguante ? Math.ceil(i.dur / o.aguante * 100) + '%' : '' }; });
yo.detector = detector; yo.mapaGrande = pintaMapa; yo.libera = () => esc.traverse(o => { if (o.geometry) o.geometry.dispose(); });
yo.paso = dt => {
  if (E.lucha) return lucha(dt); E.t += dt; E.campoT -= dt; if (E.campoT <= 0) { E.campoT = .25; campos(); }
  if (E.desp !== undefined && E.desp < 4.2) { E.desp += dt; usa.velo('#000', 1 - sua(.6, 2.6, E.desp)); const k = sua(1.6, 4, E.desp); E.incl = 1.15 * (1 - k); E.y = mez(.3, 1.62, k); for (const q in T) if (q !== 'KeyP') T[q] = false; if (E.desp >= 4.2) { E.incl = 0; usa.velo('#000', 0); guardar(); } }
  if (E.mirar) { const m = E.mirar; m.t -= dt; const ry = Math.atan2(E.x - m.x, E.z - m.z), d = Math.hypot(m.x - E.x, m.z - E.z); E.ry += giro(ry - E.ry) * Math.min(1, dt * 5); E.rx += (Math.atan2(m.y - E.y, d) - E.rx) * Math.min(1, dt * 5); if (m.t <= 0) E.mirar = null; }
  jugador(dt); if (E.acabado) return; puertas(dt); if (E.acto === 'emboscada') emboscada(dt); compas(dt); monstruos(dt); vuelan(dt); director(dt); if (E.lucha) return lucha(0); part.paso(dt); luces(dt); cajitas(dt); camara(dt); E.herida = Math.max(0, E.herida - dt * 2); if (E.balizaLuz) E.balizaLuz.scale.setScalar(1 + Math.sin(E.t * 6) * .25);
  const f = mira(); S.oye(E.x, E.y, E.z, f.x, f.z); if (E.acto === 'oscuro' && !E.muerto) S.ambiente(dt, E.peligro, E.vida, E.fase === 2);
};
montar(); return yo;
};
})();
