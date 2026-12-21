// JUEGO: bucle, cámara, controles, marcador y efectos.
(function () {
'use strict';
const $ = id => document.getElementById(id), T3 = window.THREE, Gr = window.Graficos, { entre, NIEBLA } = Gr, S = window.Sonido;
let ren;
try { ren = new T3.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('err').style.display = 'grid'; $('err').textContent = 'Este navegador no puede mostrar gráficos 3D. Prueba a abrir el juego en Chrome con la aceleración por hardware activada.'; return; }
ren.outputColorSpace = T3.SRGBColorSpace; ren.toneMapping = T3.ACESFilmicToneMapping; ren.toneMappingExposure = 1.15; ren.shadowMap.enabled = true; ren.shadowMap.type = T3.PCFSoftShadowMap;
const esc = new T3.Scene(); esc.fog = new T3.FogExp2(NIEBLA, .0052);
const cam = new T3.PerspectiveCamera(62, 1, .1, 900);
const cielo = new T3.Mesh(new T3.SphereGeometry(50, 32, 20), Gr.matCielo); cielo.frustumCulled = false; cielo.renderOrder = -10; esc.add(cielo);
esc.add(new T3.HemisphereLight(0xd9c2b4, 0x3a3230, 1.25));
const sol = new T3.DirectionalLight(0xffc596, 2.6); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -.0006; sol.shadow.normalBias = .04;
Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 40, bottom: -22, near: 1, far: 140 }); esc.add(sol, sol.target);
const luces = Array.from({ length: 4 }, () => { const l = new T3.PointLight(0xff8f4a, 0, 34, 1.7); esc.add(l); return l; });
const faro = new T3.SpotLight(0xffdfae, 160, 70, .42, .7, 1.4); esc.add(faro, faro.target);

// ---------- garaje: lo comprado se guarda en este navegador ----------
const Garaje = window.Garaje, leer = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null ? d : v; } catch (e) { return d; } }, PRUEBA = new URLSearchParams(location.search).get('prueba') === 'alas', guardar = (k, v) => { if (!PRUEBA) localStorage.setItem(k, JSON.stringify(v)); };   // ?prueba=alas: todos los coches con alas y sin guardar nada
const datos = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
let mejoras = datos(leer('sf_mejoras', {})), aireTotal = +leer('sf_aire', 0) || 0, conAlas = leer('sf_alas', []); if (!Array.isArray(conAlas)) conAlas = [];
const nivel = id => Math.max(0, Math.min(NIVELES.length, mejoras[id] | 0)), alasDe = id => conAlas.includes(id) && aireTotal >= Garaje.LISTA.find(c => c.id === id).alas * 60;
let monedero = +leer('sf_tornillos', 0) || 0, mios = leer('sf_coches', ['tartana']), elegido = leer('sf_elegido', 'tartana'), visto = 0, coche3d = null;
if (!Array.isArray(mios) || !mios.includes('tartana')) mios = ['tartana']; if (PRUEBA) { mios = Garaje.LISTA.map(c => c.id); conAlas = [...mios]; aireTotal = 60 * Math.max(...Garaje.LISTA.map(c => c.alas)); } if (!mios.includes(elegido)) elegido = 'tartana';
function ponCoche(id) { if (coche3d) esc.remove(coche3d.raiz); coche3d = Garaje.coche(id); for (const k in coche3d.piezas) coche3d.piezas[k].visible = true; esc.add(coche3d.raiz); }
ponCoche(elegido);
const ciudad = new window.Ciudad(esc), fuego = new Gr.Particulas(900, true), polvo = new Gr.Particulas(700, false); esc.add(fuego.malla, polvo.malla);

let mundo, coche, estado = 'menu', trozos = [], puntos = 0, tornillos = 0, atropellos = [], totalZ = 0, mejorAire = 0, sacudida = 0, lento = 1, tFin = 0, acum = 0, t = 0, pAnt = {}, piezasFuera = 0, hitos = 0, tGemido = 0, record = 0;
// ---------- motores: cuántos se han ganado y cuál lleva cada coche
let motoresGanados = PRUEBA ? 10 : Math.max(0, Math.min(10, leer('sf_motores_ganados', 0) | 0)), motorDe = datos(leer('sf_motores', {})), motorNuevo = null, vieneDe = 'menu';
const motoresAbiertos = () => Motores.LIBRES ? Motores.LISTA.length : motoresGanados;
const motorPuesto = id => { const i = Motores.LISTA.findIndex(m => m.id === motorDe[id]); return i >= 0 && i < motoresAbiertos() ? motorDe[id] : ''; };
const panel = PanelMotores({ coches: Garaje.LISTA, sonido: S, ganados: motoresAbiertos, puesto: motorPuesto, elegido: () => elegido, poner(c, m) { motorDe[c] = m; guardar('sf_motores', motorDe); } });
function miraMotores() {
  const m = Motores.LISTA[motoresGanados]; if (motorNuevo || !m || totalZ < m.zombis) return;
  motorNuevo = m; motoresGanados++; guardar('sf_motores_ganados', motoresGanados); S.llave(); aviso(`¡Motor ganado: ${m.nombre}!`, false, true);
}
// ---------- retos ----------
document.body.classList.toggle('prueba', PRUEBA);
let hechos = datos(leer('sf_retos', {})), cuenta = new Cuenta(), tReto = 0;
const ganados = [];
const enGaraje = () => estado === 'garaje' || estado === 'mejoras', enMenu = () => estado === 'menu' || estado === 'motores' || enGaraje();
let nuevasAlas = [], alasFuera = 0; const balas = [];
let giroExpo = 2.4, saltoHasta = -1;                       // un toque de salto vale durante 0,18 s aunque aún no toque el suelo
let planear = false; const saltando = new Set();         // alas: hay que volver a pulsar saltar en el aire y mantenerlo
let desdeModo = 0; const dedos = new Map();               // dedos en la pantalla: id -> 'izq' o 'der'
const ent = { izq: false, der: false }, camPos = new T3.Vector3(), camMira = new T3.Vector3(), a = new T3.Vector3(), b = new T3.Vector3(), q = new T3.Quaternion(), CERO = new T3.Vector3();
const ORDEN = ['parachoquesT', 'retrovisor', 'puertaD', 'capo', 'baca', 'parachoquesD', 'maletero', 'puertaI'];
const MOTIVOS = { coche: 'Empotrado en un coche', furgon: 'Furgón 1, tú 0', bus: 'El bus no se apartó', hormigon: 'El hormigón gana siempre', escombro: 'Hecho escombros', farola: 'Farolazo', muro: 'Contra la pared', grieta: 'Te tragó la grieta', volcado: 'Panza arriba', zombis: 'Te han pillado los zombis', explosion: 'Bidón rojo: mala idea', fuego: 'Coche a la brasa' };

const sueltaTodo = () => { dedos.clear(); planear = false; saltando.clear(); for (const k in ent) ent[k] = false; };
function modo(m) { if (estado === 'motores') panel.apaga(); if (m === 'menu' || m === 'garaje') S.ponMotor(''); estado = m; S.bocinaFin(); desdeModo = performance.now(); sueltaTodo(); document.body.classList.remove('menu', 'garaje', 'mejoras', 'motores', 'retos', 'jugando', 'fin', 'pausa'); document.body.classList.add(m); pintaMenu(); }
function nueva(jugar) {
  ciudad.vaciar(); for (const x of trozos) esc.remove(x.m); trozos = []; fuego.vaciar(); polvo.vaciar();
  record = +localStorage.getItem('sf_record') || 0; cuenta = new Cuenta(); tReto = 0; ganados.length = 0;
  mundo = new window.Mundo(Math.random() * 1e9 | 0);
  coche = new window.Coche(mundo, { mejoras: Object.fromEntries(MEJORAS.map(m => [m.id, nivel(m.id)])), alas: alasDe(elegido) }); nuevasAlas = []; motorNuevo = null; alasFuera = 0; for (const b of balas) b.m.visible = false; let turno = 0;
  ponCoche(elegido); for (const m of coche3d.torretas) m.userData.espera = .5 + .5 * turno++;      // con dos metralletas se turnan: un tiro cada medio segundo
  puntos = tornillos = totalZ = mejorAire = piezasFuera = hitos = sacudida = acum = 0; atropellos = []; lento = 1; pAnt = {}; saltoHasta = -1; $('msg').innerHTML = '';
  ciudad.actualizar(mundo, 0, true); colocarCoche(); camara(1, true); modo(jugar ? 'jugando' : 'menu');
  if (jugar) { S.arrancar(); const mio = motorPuesto(elegido); S.ponMotor(mio); aviso('¡No hay frenos!'); if (mio) aviso(`Motor ${Motores.LISTA.find(m => m.id === mio).nombre}`); }
}
function aviso(txt, malo, largo) { const d = document.createElement('div'); d.textContent = txt; if (malo) d.className = 'malo'; const m = $('msg'); if (largo) d.style.animationDuration = '3.6s'; m.appendChild(d); while (m.children.length > 2) m.firstChild.remove(); setTimeout(() => d.remove(), largo ? 3600 : 1500); }

// ---------- restos volando ----------
function lanza(m, vx, vy, vz, vida = 4, r = .15) { if (m.parent !== esc) esc.attach(m); trozos.push({ m, vx, vy, vz, wx: entre(-9, 9), wy: entre(-5, 5), wz: entre(-9, 9), vida, r }); if (trozos.length > 90) esc.remove(trozos.shift().m); }
function moverTrozos(dt) {
  for (let i = trozos.length - 1; i >= 0; i--) {
    const x = trozos[i], p = x.m.position; x.vida -= dt; x.vy -= 9.81 * dt; p.x += x.vx * dt; p.y += x.vy * dt; p.z += x.vz * dt;
    x.m.rotation.x += x.wx * dt; x.m.rotation.y += x.wy * dt; x.m.rotation.z += x.wz * dt;
    const h = mundo.altura(p.x, p.z) + x.r; if (p.y < h && p.y > h - 2) { p.y = h; x.vy = Math.abs(x.vy) * .38; const f = Math.exp(-3 * dt); if (x.vy < 1) { x.vx *= f; x.vz *= f; x.wx *= f; x.wy *= f; x.wz *= f; } else { x.vx *= .8; x.vz *= .8; x.wx *= .7; x.wz *= .7; } }
    const u = p.x - mundo.centro(-p.z); if (Math.abs(u) > 9.6) { p.x -= u - Math.sign(u) * 9.6; x.vx *= -.5; }
    if (x.vida <= 0) { esc.remove(x.m); trozos.splice(i, 1); }
  }
}
function soltarPieza(nombre, f = 1) {
  const p = coche3d.piezas[nombre]; if (!p || !p.visible) return; const c = p.clone(); coche3d.cuerpo.add(c); p.visible = false;
  lanza(c, coche.vel.x * .75 + entre(-3, 3) * f, entre(2.5, 5) * f, coche.vel.z * .75 + entre(-2, 3) * f, 5);
}
function chispas(x, y, z, n, f = 1) { for (let i = 0; i < n; i++) fuego.echa(x, y, z, coche.vel.x * .6 + entre(-4, 4) * f, entre(.5, 5) * f, coche.vel.z * .6 + entre(-4, 4) * f, entre(.2, .7), entre(.04, .1), 1, entre(.45, .85), .2, 1, 9); }
function explosion(x, y, z) {
  for (let i = 0; i < 46; i++) { const h = entre(0, 6.28), v = entre(1, 9); fuego.echa(x, y, z, Math.cos(h) * v + coche.vel.x * .35, entre(1, 9), Math.sin(h) * v + coche.vel.z * .35, entre(.3, .9), entre(.5, 1.5), 1, entre(.25, .6), .06, .8, 2, 2); }
  for (let i = 0; i < 22; i++) polvo.echa(x, y, z, entre(-3, 3) + coche.vel.x * .3, entre(1, 5), entre(-3, 3) + coche.vel.z * .3, entre(1, 2.2), 1, .05, .04, .04, .7, -1, 4);
  chispas(x, y, z, 30, 2); luces[0].userData.flash = 1; sacudida = Math.max(sacudida, 1); S.explota();
}

// el zombi salta en pedazos; vx, vy, vz: hacia dónde salen
function revienta(o, v, lado, f = 1) {
  const m = o.malla; if (m) { for (const x of m.userData.e) lanza(x, v.x * entre(.7, 1.25) + entre(-4, 4) * f, entre(3, 8) * f, v.z * entre(.7, 1.15), 3.5); lanza(m.userData.c, v.x + Math.sign(lado || 1) * entre(1, 5) * f, entre(4, 8) * f, v.z * entre(.95, 1.2), 4, .3); esc.remove(m); o.malla = null; }
  for (let i = 0; i < 16; i++) polvo.echa(o.x, o.y + 1, o.z, v.x * .75 + entre(-4, 4) * f, entre(0, 5) * f, v.z * .75 + entre(-4, 4) * f, entre(.4, .9), entre(.1, .3), .16, .26, .05, .95, 10);
}
// ---------- metralletas: un tiro por segundo cada una ----------
const geoBala = new T3.BoxGeometry(.07, .07, 1); geoBala.translate(0, 0, .5); const matBala = new T3.MeshBasicMaterial({ color: new T3.Color(3, 2.1, .7), transparent: true, blending: T3.AdditiveBlending, depthWrite: false });
function dispara(m, presa) {
  if (presa) m.rotation.y = apunta(presa);
  coche3d.raiz.updateMatrixWorld(true); const boca = m.localToWorld(m.userData.boca.clone()), fin = presa ? new T3.Vector3(presa.x, presa.y + 1.1, presa.z) : m.localToWorld(new T3.Vector3(0, .1, -45)), v = coche.vel;
  trazo(boca, fin);
  for (let i = 0; i < 5; i++) fuego.echa(boca.x, boca.y, boca.z, v.x + entre(-1.5, 1.5), v.y + entre(0, 1.5), v.z - entre(1, 8), entre(.05, .1), entre(.3, .55), 1, .75, .3, 1);
  polvo.echa(boca.x, boca.y, boca.z, v.x * .8, 1, v.z * .8, .5, .15, .5, .48, .45, .2, 0, .5); S.disparo(); sacudida = Math.max(sacudida, .1);
  if (presa) { presa.vivo = false; totalZ++; cuenta.zombi(); puntos += PUNTOS.disparo; revienta(presa, { x: 0, z: -6 }, Math.random() - .5, .6); }
}
function trazo(boca, fin) {
  let b = balas.find(x => !x.m.visible); if (!b) { b = { m: new T3.Mesh(geoBala, matBala) }; b.m.frustumCulled = false; esc.add(b.m); balas.push(b); }
  b.m.position.copy(boca); b.m.lookAt(fin); b.m.scale.set(1, 1, boca.distanceTo(fin)); b.m.visible = true; b.t = .06;
}
// cada reto se paga una sola vez
function miraRetos() {
  for (const r of RETOS) { if (hechos[r.id] === true || r.va(cuenta) < r.meta) continue; hechos[r.id] = true; monedero += r.da; ganados.push(r); guardar('sf_retos', hechos); guardar('sf_tornillos', monedero); S.llave(); aviso(`Reto cumplido: +${r.da} tornillos`, false, true); }
}
const apunta = o => { a.set(o.x - coche.pos.x, 0, o.z - coche.pos.z).applyQuaternion(q.copy(coche3d.raiz.quaternion).invert()); return Math.atan2(-a.x, -a.z); };

// ---------- lo que cuenta la física ----------
function eventos() {
  for (const e of coche.ev) {
    if (e.t === 'chispas') { if (e.n || Math.random() < .4) chispas(e.x, e.y, e.z, e.n || 2); }
    else if (e.t === 'golpe') { cuenta.golpe();
      S.choque(e.dv); sacudida = Math.max(sacudida, Math.min(1.2, e.dv / 9)); $('dano').style.opacity = Math.min(.9, e.dv / 8);
      const deben = Math.min(8, Math.ceil((100 - Math.max(0, coche.vida)) / 12)); while (piezasFuera < deben) soltarPieza(ORDEN[piezasFuera++]);
    }
    else if (e.t === 'zombi') { cuenta.zombi();
      totalZ++; atropellos.push(t); puntos += PUNTOS.zombi; S.zombi(); sacudida = Math.max(sacudida, .16); revienta(e.o, e.v, e.lado);
      const n = atropellos.filter(x => x > t - 3).length; if (n === 3 || n === 6 || n === 10) aviso(`¡${n} zombis seguidos!`);
    }
    else if (e.t === 'ligero') { puntos += PUNTOS.trasto; S.chapa(); sacudida = Math.max(sacudida, .12); const m = e.o.malla; if (m) { if (e.o.tipo === 'rojo') esc.remove(m); else lanza(m, e.v.x * entre(.9, 1.2) + Math.sign(e.lado || 1) * entre(0, 4), entre(3, 7), e.v.z * entre(.95, 1.2), 5, .3); e.o.malla = null; } }
    else if (e.t === 'explosion') explosion(e.x, e.y, e.z);
    else if (e.t === 'premio') {
      const m = e.o.malla; if (m) { esc.remove(m); e.o.malla = null; } for (let i = 0; i < 8; i++) fuego.echa(e.o.x, e.o.y, e.o.z, coche.vel.x * .9 + entre(-3, 3), entre(0, 4), coche.vel.z * .9 + entre(-3, 3), .4, .12, 1, .75, .25, 1, 4);
      if (e.o.tipo === 'llave') { S.llave(); aviso('Reparado con cinta americana'); piezasFuera = Math.max(0, piezasFuera - 3); for (let i = piezasFuera; i < 8; i++) coche3d.piezas[ORDEN[i]].visible = true; } else { tornillos++; cuenta.tornillos++; monedero++; guardar('sf_tornillos', monedero); puntos += PUNTOS.tornillo; S.tornillo(); }
    }
    else if (e.t === 'alas') { S.alas(); for (let i = 0; i < 10; i++) polvo.echa(coche.pos.x + entre(-2.5, 2.5), coche.pos.y + .3, coche.pos.z, coche.vel.x * .7, entre(-1, 1), coche.vel.z * .7, .5, .3, .6, .55, .5, .25, 0, .8); }
    else if (e.t === 'salto') { S.salto(); for (let i = 0; i < 12; i++) polvo.echa(coche.pos.x + entre(-.9, .9), coche.pos.y - .5, coche.pos.z + entre(-1.5, 1.5), coche.vel.x * .5 + entre(-2, 2), entre(0, 1.5), coche.vel.z * .5, .8, .4, .25, .18, .13, .5, 0, 1); }
    else if (e.t === 'aterriza') {
      S.aterriza(e.fuerza); sacudida = Math.max(sacudida, Math.min(.7, e.aire * .3)); mejorAire = Math.max(mejorAire, e.aire); cuenta.aterriza(e.aire); if (!coche.roto) sumaAire(e.aire);
      for (let i = 0; i < 16; i++) polvo.echa(coche.pos.x + entre(-1, 1), coche.pos.y - .5, coche.pos.z + entre(-1.5, 1.5), coche.vel.x * .6 + entre(-3, 3), entre(0, 2), coche.vel.z * .6, 1, .4, .25, .18, .13, .55, 0, 1.6); chispas(coche.pos.x, coche.pos.y - .5, coche.pos.z + 1, 10);
      const p = coche.roto ? 0 : Math.max(0, Math.round(+puntosPorSalto(e.aire, atropellos.filter(x => x > t - 3).length, coche.vida) || 0)); if (p && e.aire > .8) { puntos += p; S.bonus(); aviso(`Salto de ${e.aire.toFixed(1).replace('.', ',')} s  +${p}`); }
    }
    else if (e.t === 'fin') {
      tFin = 0; lento = .3; S.fin(); if (['grieta', 'zombis', 'volcado'].indexOf(e.motivo) < 0) { explosion(coche.pos.x, coche.pos.y + .3, coche.pos.z - 1); for (const k of ORDEN) soltarPieza(k, 1.6); }
    }
  }
  coche.ev.length = 0;
}
// los segundos en el aire se suman de una partida a otra y van desbloqueando alas
function sumaAire(s) {
  const antes = aireTotal; aireTotal += s; guardar('sf_aire', Math.round(aireTotal * 100) / 100);
  for (const c of Garaje.LISTA) if (antes < c.alas * 60 && aireTotal >= c.alas * 60) { nuevasAlas.push(c.nombre); S.llave(); aviso(`¡Alas para ${c.nombre}!`, false, true); }
}
const reloj = s => { s = Math.floor(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function terminar() {
  miraRetos(); miraMotores(); for (const r of RETOS) if (hechos[r.id] !== true) hechos[r.id] = Math.max(+hechos[r.id] || 0, Math.floor(r.va(cuenta))); guardar('sf_retos', hechos);
  const d = Math.floor(coche.s), p = total(), nuevo = p > record; if (nuevo) { record = p; guardar('sf_record', p); }
  $('mot').textContent = MOTIVOS[coche.motivo] || 'Siniestro total'; $('fd').textContent = d.toLocaleString('es-ES') + ' m'; $('rec').textContent = nuevo ? `¡Récord! ${p.toLocaleString('es-ES')} puntos` : `${p.toLocaleString('es-ES')} puntos · récord ${record.toLocaleString('es-ES')}`;
  $('fl').innerHTML = `<li><b>${totalZ}</b>zombis</li><li><b>+${tornillos}</b>tornillos (tienes ${monedero.toLocaleString('es-ES')})</li><li><b>${mejorAire.toFixed(1).replace('.', ',')} s</b>mejor salto</li><li><b>${reloj(aireTotal)}</b>en el aire en total</li>`; $('fa').textContent = [...ganados.map(r => `Reto cumplido: ${r.txt} (+${r.da})`), nuevasAlas.length ? `Alas desbloqueadas: ${nuevasAlas.join(', ')}. Pónselas en el garaje.` : '', motorNuevo ? `Motor ganado: ${motorNuevo.nombre}. Pónselo a un coche en Motores.` : Motores.LISTA[motoresGanados] ? `Próximo motor, ${Motores.LISTA[motoresGanados].nombre}: ${totalZ} de ${Motores.LISTA[motoresGanados].zombis} zombis` : ''].filter(Boolean).join(' · ');
  modo('fin');
}
const total = () => Math.max(0, Math.floor(coche.s * PUNTOS.metro) + puntos);

// ---------- dibujar el estado de la física ----------
function colocarCoche() {
  coche3d.raiz.position.copy(coche.pos); coche3d.raiz.quaternion.copy(coche.rot);
  if (enGaraje()) coche3d.raiz.quaternion.multiply(q.setFromAxisAngle(a.set(0, 1, 0), giroExpo));   // gira como en un escaparate
  coche.ruedas.forEach((r, i) => { const w = coche3d.ruedas[i]; w.g.position.set(r.d.x + w.sale, r.d.y - (.35 - Math.min(.3, r.comp)) + w.sube, r.d.z); w.g.rotation.y = i < 2 ? coche.dir : 0; w.s.rotation.x = -r.giro + (w.baila ? Math.sin(r.giro) * .12 : 0); w.s.rotation.z = w.baila ? .06 : 0; });
  const v = coche.vel.length(), tr = coche.suelo ? Math.min(1, v / 25) : .2; coche3d.cuerpo.rotation.set(Math.sin(t * 41) * .003 * tr, 0, Math.sin(t * 37) * .004 * tr);
  const tiene = enGaraje() ? alasDe(Garaje.LISTA[visto].id) : coche.conAlas, k = enGaraje() ? 1 : alasFuera, e = k * k * (3 - 2 * k), aleteo = k * Math.sin(t * 31) * .012 * Math.min(1, v / 20);
  for (const w of coche3d.alas) { const s = w.userData.s; w.visible = tiene; w.rotation.set(-M90 * (1 - e), -s * M90 * (1 - e), s * (.13 * e + aleteo)); }
  const P = coche3d.piezas; P.capo.rotation.x = .04 + Math.abs(Math.sin(t * 17)) * .05 * tr; P.maletero.rotation.x = -Math.abs(Math.sin(t * 13)) * .07 * tr; P.parachoquesT.rotation.z = Math.sin(t * 19) * .05 * tr; P.puertaD.rotation.y = Math.abs(Math.sin(t * 11)) * .04 * tr;
}
function camara(dt, ya) {
  const p = coche.pos, v = coche.vel.length(), k = v / 40;
  if (enMenu()) { const g = Math.sin(t * .22) * .35 - .55, r = enGaraje() ? (innerWidth < innerHeight ? 9 : 6.3) * (alasDe(Garaje.LISTA[visto].id) ? 1.2 : 1) : 6.2; a.set(p.x + Math.sin(g) * r, p.y + 2.1 + Math.sin(t * .31) * .25, p.z + Math.cos(g) * r); a.y = Math.max(a.y, mundo.altura(a.x, a.z) + .8); cam.position.copy(a); if (enGaraje()) cam.lookAt(p.x, p.y + .12, p.z); else cam.lookAt(p.x - (innerWidth < innerHeight ? 0 : 1.7), p.y + .75, p.z - 2.5); cam.fov = innerWidth < innerHeight ? 74 : 54; cam.updateProjectionMatrix(); return; }
  // sigue la calle más que el morro, para que se vea venir el siguiente tramo
  const s = coche.s, atras = 6.1 + k * 1.3, sc = s - atras, u = coche.u * .9; a.set(mundo.centro(sc) + u, 0, -sc); a.y = Math.max(p.y + 2.35 + mundo.pendiente(s) * atras * .85, mundo.base(sc) + 1.6);
  b.set(mundo.centro(s + 11) + coche.u * .62, p.y * .5 + mundo.base(s) * .5 - mundo.pendiente(s) * 11 + .75, -(s + 11));
  if (coche.motivo === 'grieta') { a.y = mundo.base(s) + 4.5; b.copy(p); }
  const f = ya ? 1 : 1 - Math.exp(-9 * dt); camPos.x += (a.x - camPos.x) * f; camPos.y += (a.y - camPos.y) * (ya ? 1 : 1 - Math.exp(-7 * dt)); camPos.z = a.z; camMira.lerp(b, ya ? 1 : 1 - Math.exp(-11 * dt)); camMira.z = b.z;
  const x = sacudida * sacudida * .55; cam.position.set(camPos.x + entre(-x, x), camPos.y + entre(-x, x), camPos.z); cam.lookAt(camMira); cam.rotation.z += coche.w.y * -.02 + entre(-x, x) * .05;
  cam.fov = 60 + k * k * 17 + (innerWidth < innerHeight ? 14 : 0); cam.updateProjectionMatrix();
}
const M90 = Math.PI / 2, uno = l => l[Math.random() * l.length | 0], sitio = e => new T3.Vector3().copy(e).applyQuaternion(coche3d.raiz.quaternion).add(coche3d.raiz.position), QUIETO = new T3.Vector3();
function ambiente(dt) {
  const p = coche.pos, v = enMenu() ? QUIETO : coche.vel, act = estado === 'jugando' || enMenu();
  for (let i = 0; i < 2; i++) fuego.echa(p.x + entre(-16, 16), p.y + entre(-1, 9), p.z - entre(4, 45), entre(-1.5, 1.5), entre(.3, 2), entre(-.5, 2), entre(1.5, 3), entre(.04, .11), 1, entre(.35, .6), .1, .9);   // pavesas
  if (act && Math.random() < dt * 22) { const e = sitio(uno(coche3d.escapes)); polvo.echa(e.x, e.y, e.z, v.x * .75 + entre(-.4, .4), entre(.2, .9), v.z * .75, 1.1, .22, ...(coche.vida > 10 ? [.42, .41, .4, .1] : [.1, .08, .07, .4]), -.4, 1.3); }          // escape
  if (act && coche3d.fuego && Math.random() < dt * 45) { const e = sitio(uno(coche3d.escapes)), k = enMenu() ? 0 : .97; fuego.echa(e.x, e.y, e.z, v.x * k, entre(.2, .9), v.z * k, entre(.08, .2), entre(.14, .3), 1, entre(.35, .6), .1, .9, 0, -.1); }
  if (coche.vida < 55 && Math.random() < dt * 40) polvo.echa(p.x + entre(-.45, .45), p.y + .45, p.z - 1.4, v.x * .8, entre(.8, 2), v.z * .8, 1.2, .35, ...(coche.vida > 10 ? [.45, .44, .43, .11] : [.06, .05, .05, .5]), -.5, 1.7);      // gris translúcido; negro y espeso con un 10 % de vida o menos
  if (coche.vida < 28 || coche.quemando) for (let i = 0; i < 2; i++) fuego.echa(p.x + entre(-.45, .45), p.y + .45, p.z - 1.4 + entre(-.3, .3), v.x * .9, entre(1, 2.6), v.z * .9, entre(.2, .45), entre(.3, .6), 1, entre(.3, .6), .06, .75, -1);
  const el = new T3.Vector3(); coche.ruedas.forEach(r => { if (r.desliza > .25 && r.toca && Math.random() < .5) { el.copy(r.d).applyQuaternion(coche.rot).add(p); polvo.echa(el.x, el.y - .45, el.z, v.x * .3, entre(.3, 1), v.z * .3, 1, .35, .3, .24, .2, .33 * r.desliza, 0, 1.6); } });
  // luces: las cuatro hogueras más cercanas iluminan de verdad
  const F = ciudad.fuegosCerca(p.z, 4); luces.forEach((l, i) => { const f = F[i]; l.userData.flash = Math.max(0, (l.userData.flash || 0) - dt * 3); if (i === 0 && l.userData.flash > 0) { l.position.copy(p).y += 2; l.intensity = 900 * l.userData.flash; return; } if (f) { l.position.set(f.x, f.y + .8, f.z); l.intensity = 55 + f.w * 22 + Math.sin(t * 13 + i * 2) * 14 + Math.sin(t * 29 + i) * 10; } else l.intensity = 0; });
  if (enGaraje()) { const l = luces[0]; l.color.set(0xffe9d0); l.position.set(p.x + 1.5, p.y + 4.2, p.z + 4.2); l.intensity = 75; } else luces[0].color.set(0xff8f4a);      // foco de taller
  sol.position.set(p.x + 24, p.y + 34, p.z - 46); sol.target.position.set(p.x, p.y, p.z - 10); cielo.position.copy(cam.position);
  a.set(.56, .1, -2.1).applyQuaternion(coche3d.raiz.quaternion).add(p); faro.position.copy(a); a.set(.4, -1.4, -22).applyQuaternion(coche3d.raiz.quaternion).add(p); faro.target.position.copy(a); const on = Math.sin(t * 47) * Math.sin(t * 5.3) > -.82 && !coche.roto; faro.intensity = on ? 170 : 20; coche3d.faro.emissiveIntensity = on ? 3 : .3;
}
function zombis(dt) {
  let cerca = 0, presa = null, dPresa = 55; const p = coche.pos;
  for (const tr of ciudad.tramos.values()) for (const o of tr.cosas) {
    const m = o.malla; if (!m || !o.vivo) continue; const d = p.z - o.z; if (d > 130 || d < -14) continue;
    if (o.tipo === 'zombi') {
      // caminan hacia el coche, pero nunca se tiran a una grieta
      const dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz) || 1; if (l < 60) { const x = o.x + dx / l * o.ritmo * dt, z = o.z + dz / l * o.ritmo * .5 * dt; if (!mundo.agujero(-z, x - mundo.centro(-z))) { o.x = x; o.z = z; o.y = mundo.altura(x, z); } o.rot = Math.atan2(dx, dz); cerca = Math.max(cerca, 1 - l / 60); } if (d > 4 && Math.abs(dx) < d && l < dPresa) { dPresa = l; presa = o; }
      const f = t * o.ritmo * 5 + o.id * 9, e = m.userData.e; m.position.set(o.x, o.y + Math.abs(Math.sin(f)) * .04, o.z); m.rotation.set(0, o.rot, Math.sin(f) * .09); const alza = l < 35 ? -1.35 : -.35; e[0].rotation.x = alza + Math.sin(f) * .18; e[1].rotation.x = alza * .8 - Math.sin(f) * .22; e[2].rotation.x = Math.sin(f) * .55; e[3].rotation.x = -Math.sin(f) * .42;
    } else if (o.tipo === 'tornillo' || o.tipo === 'llave') { m.position.set(o.x, o.y + Math.sin(t * 3 + o.s) * .12, o.z); m.rotation.set(.35, t * 2.6 + o.s, .2); }
    else if (o.mueve) { m.position.set(o.x, o.y, o.z); ciudad.orientar(o); }
  }
  // las metralletas apuntan al zombi más cercano que tengan delante y disparan una vez por segundo
  for (const b of balas) if (b.m.visible && (b.t -= dt) <= 0) b.m.visible = false;
  for (const m of coche3d.torretas) { let g = Math.sin(t * .8) * .5; if (presa) g = apunta(presa); const dg = Math.atan2(Math.sin(g - m.rotation.y), Math.cos(g - m.rotation.y)); m.rotation.y += dg * Math.min(1, dt * 9);
    if (estado === 'jugando' && !coche.roto && coche3d.piezas.baca.visible && (m.userData.espera -= dt) <= 0) { m.userData.espera += 1; dispara(m, presa && presa.vivo ? presa : null); }
  }
  tGemido -= dt; if (tGemido < 0 && cerca > 0 && estado === 'jugando') { S.gemido(cerca); tGemido = entre(.5, 1.6); }
}

// ---------- bucle ----------
const ajuste = { n: 0, suma: 0, previa: 0, antes: 0, listo: false };
let ultimo = 0, calidad = Math.min(1.75, devicePixelRatio || 1);
function medida() { ren.setPixelRatio(calidad); ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); const e = innerHeight * calidad * .85; fuego.esc.value = polvo.esc.value = e; }
addEventListener('resize', medida);
const mandos = () => { const giro = (ent.der ? 1 : 0) - (ent.izq ? 1 : 0); return { giro, salto: t < saltoHasta, planear }; };
function avanza(real) {
  const dt = real * lento; t += dt; giroExpo += dt * .55; Gr.tiempo.value = t % 1000;
  if (estado === 'jugando' || estado === 'fin') {
    acum = Math.min(acum + dt, .07);
    while (acum >= 1 / 240) { coche.paso(1 / 240, mandos()); if (coche.suelo) planear = false; if (coche.desdeSalto < .01) saltoHasta = -1; window.Coche.moverObjetos(mundo, coche.cerca(), 1 / 240); acum -= 1 / 240; }
    if (!coche.roto) cuenta.paso(coche.s, dt, coche.vida); eventos(); if (estado === 'jugando' && (tReto -= real) < 0) { tReto = .3; miraRetos(); miraMotores(); }
    if (coche.roto && estado === 'jugando') { tFin += real; if (tFin > 1.5) { lento = 1; terminar(); } }
    const km = Math.floor(coche.s / 1000); if (km > hitos && !coche.roto) { hitos = km; puntos += 250; S.bonus(); aviso(km === 1 ? '¡Un kilómetro! +250' : `¡${km} kilómetros! +250`); }
    if (atropellos.length > 40) atropellos.splice(0, 20);
    ciudad.actualizar(mundo, coche.s);
  }
  sacudida = Math.max(0, sacudida - real * 2.2); const D = $('dano'); if (D.style.opacity > 0) D.style.opacity = Math.max(0, D.style.opacity - real * 1.6);
  alasFuera += ((coche.abiertas ? 1 : 0) - alasFuera) * Math.min(1, dt * (coche.abiertas ? 9 : 14));
  moverTrozos(dt); zombis(dt); colocarCoche(); camara(real); ambiente(dt); fuego.paso(dt, coche.pos); polvo.paso(dt, coche.pos);
  const v = coche.vel.length(), des = Math.max(0, ...coche.ruedas.map(r => r.desliza)); S.vivo(v, coche.suelo > 0, des, coche.roce, ciudad.fuegosCerca(coche.pos.z, 1).length ? 1 : 0, estado === 'jugando', coche.roto); if (estado === 'motores') panel.paso(real);
  if (estado === 'jugando') {
    const pon = (id, x) => { if (pAnt[id] !== x) { pAnt[id] = x; $(id).textContent = x; } }; pon('dn', Math.max(0, Math.floor(coche.s)).toLocaleString('es-ES')); pon('vel', Math.round(v * 3.6)); pon('pts', total().toLocaleString('es-ES')); pon('tor', tornillos); pon('zom', totalZ);
    const vd = Math.max(0, Math.round(coche.vida)); if (pAnt.vida !== vd) { pAnt.vida = vd; const B = $('barra').firstChild; B.style.width = vd + '%'; B.style.background = vd > 55 ? '#d98b35' : vd > 28 ? '#e8641f' : '#e02a12'; }
  }
}
function cuadro(ms) {
  requestAnimationFrame(cuadro); const real = Math.min(.1, (ms - ultimo) / 1000 || .016); ultimo = ms; if (estado === 'pausa') return;
  avanza(real); ren.render(esc, cam);
  // si el ordenador va justo, baja la nitidez; si bajarla no acelera nada, la devuelve y no insiste
  if (estado !== 'jugando' || ajuste.listo) return;
  ajuste.n++; ajuste.suma += real; if (ajuste.n < 90) return;
  const media = ajuste.suma / ajuste.n; ajuste.n = ajuste.suma = 0;
  if (ajuste.previa && media > ajuste.previa * .9) { calidad = ajuste.antes; ajuste.listo = true; medida(); return; }
  if (media < .021 || calidad <= .75) { ajuste.previa = 0; return; }
  ajuste.previa = media; ajuste.antes = calidad; calidad = Math.max(.75, calidad * .72); medida();
}

// ---------- controles ----------
function accion() { if (estado === 'menu' || estado === 'fin') nueva(true); else if (estado === 'pausa') pausa(); }
function pausa() { if (estado === 'jugando') { modo('pausa'); S.vivo(0, 0, 0, 0, 0, false); } else if (estado === 'pausa') { modo('jugando'); ultimo = performance.now(); } }
function pintaRetos() {
  const n = x => x.toLocaleString('es-ES');
  $('rl').innerHTML = RETOS.map(r => { const h = hechos[r.id] === true, v = Math.min(+hechos[r.id] || 0, r.meta); return `<div class="reto${h ? ' si' : ''}"><p>${r.txt}</p><b>${h ? 'Cumplido' : `+${r.da} tornillos`}</b>${!h && r.meta > 1 ? `<small>Lo más cerca: ${n(v)} de ${n(r.meta)}</small>` : ''}</div>`; }).join('');
}
function aMotores() { vieneDe = estado === 'garaje' ? 'garaje' : 'menu'; modo('motores'); }
function alMenu() { nueva(false); }
function alGaraje() { if (estado !== 'menu') nueva(false); visto = Math.max(0, Garaje.LISTA.findIndex(c => c.id === elegido)); giroExpo = 2.4; modo('garaje'); }
const avisaNo = b => { S.pedal(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); };
function mejorar(m, b) {
  const n = nivel(m.id), cuesta = m.precio * NIVELES[n]; S.arrancar(); if (n >= NIVELES.length) return; if (monedero < cuesta) { avisaNo(b); return; }
  monedero -= cuesta; mejoras[m.id] = n + 1; guardar('sf_tornillos', monedero); guardar('sf_mejoras', mejoras); S.llave(); pintaMenu();
}
function ponerAlas() {
  const c = Garaje.LISTA[visto]; S.arrancar(); if (!mios.includes(c.id) || aireTotal < c.alas * 60) { avisaNo($('ga')); return; }
  conAlas = conAlas.includes(c.id) ? conAlas.filter(x => x !== c.id) : [...conAlas, c.id]; guardar('sf_alas', conAlas); S.alas(); pintaMenu();
}
function pasar(n) { visto = (visto + n + Garaje.LISTA.length) % Garaje.LISTA.length; ponCoche(Garaje.LISTA[visto].id); S.arrancar(); S.chapa(); pintaMenu(); }
function comprarOElegir() {
  const c = Garaje.LISTA[visto]; S.arrancar();
  if (!mios.includes(c.id)) {
    if (monedero < c.precio) { avisaNo($('gb')); return; }
    monedero -= c.precio; mios.push(c.id); guardar('sf_tornillos', monedero); guardar('sf_coches', mios); S.llave();
  } else if (elegido === c.id) { nueva(true); return; } else S.tornillo();
  elegido = c.id; guardar('sf_elegido', elegido); pintaMenu();
}
function pintaMenu() {
  if (estado === 'retos') pintaRetos(); if (estado === 'motores') panel.pinta();
  const n = x => x.toLocaleString('es-ES'); for (const e of document.querySelectorAll('.mon')) e.textContent = n(monedero);
  const c = Garaje.LISTA[visto], mio = mios.includes(c.id), b = $('gb'); $('gn').textContent = c.nombre; $('gf').textContent = c.frase;
  b.textContent = !mio ? `Comprar por ${n(c.precio)} tornillos` : elegido === c.id ? 'Tirarse con este' : 'Elegir'; b.classList.toggle('caro', !mio && monedero < c.precio);
  $('ge').textContent = !mio ? (monedero < c.precio ? `Te faltan ${n(c.precio - monedero)} tornillos` : 'Te llega de sobra') : alasDe(c.id) ? 'En el aire, vuelve a pulsar saltar y mantenlo para planear' : elegido === c.id ? 'Es tu coche' : 'Ya es tuyo';
  $('gp').innerHTML = Garaje.LISTA.map((x, i) => `<i class="${i === visto ? 'ya' : ''}${mios.includes(x.id) ? ' mio' : ''}"></i>`).join('');
  const falta = c.alas * 60 - aireTotal, w = $('ga'); w.textContent = falta > 0 ? `Alas: ${reloj(aireTotal)} de ${c.alas}:00 en el aire` : !mio ? 'Alas listas: compra el coche' : conAlas.includes(c.id) ? 'Quitar alas' : 'Poner alas'; w.classList.toggle('caro', falta > 0 || !mio);
  for (const m of MEJORAS) { const k = nivel(m.id), f = $('m_' + m.id), b2 = f.querySelector('button'), cuesta = m.precio * NIVELES[k]; f.querySelector('.niv').innerHTML = NIVELES.map((_, i) => `<i class="${i < k ? 'mio' : ''}"></i>`).join(''); b2.textContent = k >= NIVELES.length ? 'Al máximo' : `${n(cuesta)} tornillos`; b2.disabled = k >= NIVELES.length; b2.classList.toggle('caro', k < NIVELES.length && monedero < cuesta); b2.setAttribute('aria-label', `${m.nombre}: ${b2.textContent}`); }
}
for (const m of MEJORAS) { const d = document.createElement('div'); d.id = 'm_' + m.id; d.className = 'mej'; d.innerHTML = `<div><b>${m.nombre}</b><span class="niv"></span><p>${m.que}</p></div><button class="bt pri"></button>`; $('ml').appendChild(d); d.querySelector('button').onclick = e => { e.currentTarget.blur(); mejorar(m, e.currentTarget); }; }
let tPedal = -9; function pedal() { if (estado !== 'jugando' || t - tPedal < 1) return; tPedal = t; S.pedal(); aviso(['¿Qué frenos?', 'Clonc. Nada.', 'El pedal se ha caído', 'Aquí no se frena'][Math.random() * 4 | 0], true); }
const pulsa = k => { if (k === 'salto') { saltoHasta = t + .18; if (coche.conAlas && !coche.suelo && coche.enAire >= .1) planear = true; } else ent[k] = true; };
const TEC = { ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der', Space: 'salto', ArrowUp: 'salto', KeyW: 'salto' };
addEventListener('keydown', e => {
  if (estado === 'motores') {      // aquí las flechas son para los desplegables
    if (e.code === 'Escape') { modo(vieneDe); return; } if (e.target.closest('select')) return;
    if (e.code === 'Space' && (!e.target.closest('button') || e.target.id === 'mtg')) { e.preventDefault(); if (!e.repeat) panel.pisa(true); } else if (/^[0-9]$/.test(e.key) && !e.repeat) panel.enciende((+e.key + 9) % 10); else if (e.code === 'KeyM' && !e.repeat) sonido(); return;
  }
  const k = TEC[e.code]; if (k || e.code === 'ArrowDown') e.preventDefault(); if (e.repeat) return;
  document.body.classList.remove('tactil');
  if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest && e.target.closest('button')) return;   // ya lo pulsa el navegador
  if (estado === 'garaje') { if (k === 'izq') pasar(-1); else if (k === 'der') pasar(1); else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); comprarOElegir(); } else if (e.code === 'Escape') alMenu(); else if (e.code === 'KeyM') sonido(); return; }
  if (estado === 'retos') { if (e.code === 'Escape' || e.code === 'KeyT') modo('menu'); else if (e.code === 'KeyM') sonido(); return; }
  if (e.code === 'KeyT' && estado === 'menu') { modo('retos'); return; }
  if (estado === 'mejoras') { if (e.code === 'Escape') modo('garaje'); else if (e.code === 'KeyM') sonido(); return; }
  if (e.code === 'KeyG' && estado !== 'jugando') { alGaraje(); return; }
  if (estado === 'menu' && (e.code === 'Space' || e.code === 'Enter')) { nueva(true); return; }
  if (estado !== 'jugando') { if (e.code === 'Space' || e.code === 'Enter') { accion(); return; } }
  if (k === 'salto') saltando.add(e.code); if (k) pulsa(k); if (e.code === 'ArrowDown' || e.code === 'KeyS') pedal(); if (e.code === 'KeyB') { S.arrancar(); S.bocina(); } if (e.code === 'KeyP' || e.code === 'Escape') pausa(); if (e.code === 'KeyM') sonido(); if (e.code === 'KeyR' && estado === 'jugando') nueva(true);
});
addEventListener('keyup', e => { if (estado === 'motores' && e.code === 'Space') panel.pisa(false); if (saltando.delete(e.code) && !saltando.size) planear = false; if (e.code === 'KeyB') S.bocinaFin(); const k = TEC[e.code]; if (k && k !== 'salto') ent[k] = false; });
addEventListener('blur', () => { S.bocinaFin(); sueltaTodo(); if (estado === 'motores') panel.pisa(false); if (estado === 'jugando') pausa(); });
// táctil: mitad izquierda gira a la izquierda, mitad derecha a la derecha, las dos a la vez salta
const lado = e => e.clientX < innerWidth / 2 ? 'izq' : 'der', conDedos = () => { const l = [...dedos.values()]; ent.izq = l.includes('izq'); ent.der = l.includes('der'); if (!(ent.izq && ent.der)) planear = false; };
addEventListener('pointerdown', e => {
  const tactil = e.pointerType !== 'mouse'; if (tactil) document.body.classList.add('tactil');
  if (e.target.closest('button')) return;
  if (estado !== 'jugando') { if (estado !== 'fin' || performance.now() - desdeModo > 700) accion(); return; }   // quien se estrella pulsando ve su resultado
  if (!tactil) return;
  const antes = ent.izq && ent.der; dedos.set(e.pointerId, lado(e)); conDedos(); if (!antes && ent.izq && ent.der) pulsa('salto');
});
addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) { dedos.set(e.pointerId, lado(e)); conDedos(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (dedos.delete(e.pointerId)) conDedos(); if (n === 'pointerup' && estado === 'jugando') S.arrancar(); });   // los móviles solo dejan sonar al levantar el dedo
addEventListener('visibilitychange', () => { if (document.hidden && estado === 'jugando') pausa(); if (document.hidden && estado === 'motores') panel.apaga(); });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('gesturestart', e => e.preventDefault());
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('tactil');
addEventListener('contextmenu', e => e.preventDefault());
function icono() { $('bs').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/>${S.esMudo() ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>'}</svg>`; }
function sonido() { S.mudo(); icono(); } $('bs').onclick = e => { sonido(); e.currentTarget.blur(); }; $('bp').onclick = e => { pausa(); e.currentTarget.blur(); };

const boton = (id, f) => { $(id).onclick = e => { e.currentTarget.blur(); f(); }; };
boton('mg', alGaraje); boton('gv', alMenu); boton('mr', () => modo('retos')); boton('mm', aMotores); boton('gt', aMotores); boton('tv', () => modo(vieneDe)); boton('rv', () => modo('menu')); boton('gi', () => pasar(-1)); boton('gd', () => pasar(1)); boton('gb', comprarOElegir); boton('gm', () => modo('mejoras')); boton('mv', () => modo('garaje')); boton('ga', ponerAlas); boton('fg', alGaraje); boton('fm', alMenu); boton('pg', pausa); boton('pm', alMenu);
icono(); medida(); nueva(false); requestAnimationFrame(cuadro);
// para las pruebas: avanzar sin esperar al reloj
window.__J = { get coche3d() { return coche3d; }, get coche() { return coche; }, get mundo() { return mundo; }, get estado() { return estado; }, ent, pulsa, nueva, get cuenta() { return cuenta; }, get balas() { return balas; }, avanza, ren, cam, esc, dibuja: () => ren.render(esc, cam) };
})();
