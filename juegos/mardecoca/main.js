// Arranque y bucle principal
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { creaCiudad } from './scenes/ciudad.js';
import { cargaModelos, creaPersona } from './systems/cargaPersonaje.js';
import { Entrada } from './systems/entrada.js';
import { Camara } from './systems/camara.js';
import { Coche } from './systems/coche.js';
import { Jugador } from './systems/jugador.js';
import { Peatones } from './systems/gente.js';
import { Trafico } from './systems/trafico.js';
import { Ley } from './systems/ley.js';
import { Partida, Decision, texto } from './systems/partida.js';
import { Sonido } from './systems/sonido.js';
import { Cine } from './scenes/cine.js';
import { UiCine } from './ui/cine.js';
import { Misiones, Cancelada } from './systems/misiones.js';
import { MundoMision } from './systems/mundoMision.js';
import { Hud } from './ui/hud.js';
import { Menu, pantallaTienda, pantallaCaja, eligePersonaje } from './ui/menu.js';
import { esTactil, controlesTactiles } from './ui/tactil.js';
import { pintaInventario } from './ui/inventario.js';
import { RECETAS, MATERIALES, fabricar, falta as faltaReceta, tiene as tieneReceta } from './systems/fabricar.js';
import { valorBotin, CASAS, pista } from './systems/robo.js';
import { elegido, desbloqueado, nuevosDesbloqueos } from './systems/personajes.js';
import { TITULAR } from './systems/carnet.js';
import { ARMAS, COCHES, PRENDAS, TIENDAS, catalogo, compra } from './systems/tienda.js';
import { Calle } from './systems/calle.js';
import { Robo } from './systems/roboCasa.js';
import { HistoriaJuego } from './systems/historiaJuego.js';
import { FINALES } from './systems/historia.js';
import { CarcelJuego } from './systems/carcelJuego.js';
import { valida } from './systems/misiones.js';
import { texto as textoCarnet, pendientes, retira } from './systems/carnet.js';
import { atraco, dificultad, PUERTA_BANCO } from './systems/atraco.js';
import { CALIDADES, leeOpciones, guardaOpciones, guarda, carga, borra, nueva, aplica } from './systems/guardado.js';
const $ = (id) => document.getElementById(id), params = new URLSearchParams(location.search);
addEventListener('error', e => { $('carga').textContent = 'Error: ' + e.message; });

async function arranca() {
  const lienzo = $('lienzo'), ren = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio, 1.5)); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = .56;
  const escena = new THREE.Scene(), cam3 = new THREE.PerspectiveCamera(60, 1, .1, 3000);
  escena.fog = new THREE.Fog(0xb9c7d3, 250, 1300); // niebla azulada, del color del cielo lejano
  // Cielo y luz de media tarde
  const sol = new THREE.Vector3().setFromSphericalCoords(1, (90 - 32) * Math.PI / 180, 2.3), cielo = new Sky(); cielo.scale.setScalar(2800);
  Object.assign(cielo.material.uniforms, {}); for (const [k, v] of [['turbidity', 1.6], ['rayleigh', .7], ['mieCoefficient', .003], ['mieDirectionalG', .8]]) /* cielo más azul y limpio */ cielo.material.uniforms[k].value = v; cielo.material.uniforms.sunPosition.value.copy(sol); 
  const pm = new THREE.PMREMGenerator(ren), esc2 = new THREE.Scene(); esc2.add(cielo); escena.environment = pm.fromScene(esc2, 0, .1, 4000).texture; escena.add(cielo);
  const luz = new THREE.DirectionalLight(0xffe2b8, 4.6); /* sol más fuerte y cálido: más contraste con las sombras */ luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 320 }); luz.shadow.bias = -.0004; luz.shadow.normalBias = .04; const hemi = new THREE.HemisphereLight(0xcfe0f5, 0x8a7560, .45); escena.add(luz, luz.target, hemi);
  // Luz del día (0) a la noche (1): la usa el modo historia de Cala Negra
  const noche = new THREE.Color(0x0a0f1c), niebla = new THREE.Color(0xb9c7d3);
  const ambiente = (k) => { luz.intensity = 4.6 * (1 - k) + .35 * k; hemi.intensity = .45 * (1 - k) + .18 * k; cielo.visible = k < .6; escena.background = k >= .6 ? noche : null; escena.fog.color.copy(niebla).lerp(noche, k); ren.toneMappingExposure = .56 - .18 * k; };

  $('carga').textContent = 'Construyendo la ciudad…'; await new Promise(r => setTimeout(r, 30));
  const ciudad = creaCiudad(escena), coches = [];
  // Texturas nítidas aunque se vean de lado (suelos, aceras, fachadas lejanas); apenas cuesta rendimiento
  { const a = Math.min(8, ren.capabilities.getMaxAnisotropy()); escena.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k] && m[k].anisotropy < a) { m[k].anisotropy = a; m[k].needsUpdate = true; } }); }
  for (const [x, z, th, c] of [[-68, 124.4, 1.571, 0x7d2b27], [-115.6, 70, 0, 0x31526b], [-124.4, 20, 3.142, 0xc9c5bb], [-44.4, 90, 3.142, 0x2c2f31], [-160, 124.4, 1.571, 0x6b7a4b], [-10, 44.4, 1.571, 0x1f2d3d], [44.4, 10, 0, 0xb9bcbd], [60, 35.6, -1.571, 0x8b1e1e], [160, 44.4, 1.571, 0xd0cfc9], [204.4, 80, 0, 0x4b4f52], [60, 204.4, 1.571, 0x35506e], [-150, 204.4, 1.571, 0xc49a3c], [-35.6, -320, 0, 0x565b3f], [70, -565.5, 1.571, 0x24384d]]) coches.push(new Coche(escena, x, z, th, c));
  $('carga').textContent = 'Cargando personas…';
  // Personaje elegido (opciones guardadas) y los que hay (models/personajes.json)
  let almacen = null; try { almacen = window.localStorage; } catch { }
  const opIni = leeOpciones(almacen), personajes = await fetch('models/personajes.json').then(r => r.json()).catch(() => []), yo = elegido(personajes, opIni.personaje, opIni.desbloqueos) || { id: 'pedro', nombre: 'Pedro' };
  if (yo.carnet) Object.assign(TITULAR, yo.carnet);
  const mod = await cargaModelos(yo.archivo), per = creaPersona(mod.prota, { sinClips: params.has('sinclips'), extra: mod.extra });
  const en = new Entrada(lienzo), cam = new Camara(cam3, ciudad.col), jug = new Jugador(escena, ciudad, per, coches), hud = new Hud(ciudad);
  jug.suyo = coches[0]; if (yo.boca) jug.boca = yo.boca; // dónde va el cigarrillo según la cara del personaje
  const peatones = new Peatones(escena, mod, ciudad), trafico = new Trafico(escena, ciudad, coches), ley = new Ley({ escena, ciudad, coches, jug, peatones, trafico, mod });
  jug.mundo = ley; trafico.alChocar = (c) => { if (jug.coche) ley._conductor(c); };
  let pausa = true, ultimo = 0, fps = 60;
  // ---- Escenas, decisiones y finales ----
  let guardado = null; try { guardado = window.localStorage; for (const k of ['partida', 'opciones', 'vistas']) { const v = guardado.getItem('mdp_' + k); if (v != null && guardado.getItem('mdc_' + k) == null) guardado.setItem('mdc_' + k, v); } } catch { } // mdp_ = nombre antiguo (Mar de Plomo)
  const partida = new Partida(guardado), sonido = new Sonido(), ui = new UiCine(), cine = new Cine({ escena, cielo, ren, cam3, luz, sol, ciudad, coches, jug, ley, peatones, trafico, mod, partida, sonido, ui });
  jug.sonido = ley.sonido = peatones.sonido = sonido;
  let decision = null, pantalla = false; const control = { x: -80, z: 108 };
  const decide = (def) => new Promise(r => { decision = new Decision(def, (o, porTiempo) => { decision = null; ui.decision(null); partida.decisiones.push({ decision: def.id, opcion: o.id, resumen: o.resumen || o.texto, porTiempo }); partida.aplica(o.efectos, { jug, ley, carcel: mm.mundo.carcel }); r(o); }); });
  const conPantalla = async (p) => { pantalla = true; en.suelta(); const r = await p; pantalla = false; vuelve(); return r; };
  const vuelve = () => { en.suelta(); ultimo = 0; juega(); };
  async function desenlace(t) {
    const m = mis.activa, enMision = !!m && !m.libre; mis.corta(); if (m?.libre) mis.activa = null; // el atraco libre no tiene punto de control await new Promise(r => setTimeout(r, t === 'detenido' ? 900 : 0));
    if (m && m[t === 'detenido' ? 'alDetener' : 'alMorir']) { mm.despeja(); const c = m[t === 'detenido' ? 'alDetener' : 'alMorir']; await cine.pon(t === 'detenido' ? 'arresto' : 'abatido', { rendido: ley.fin?.rendido }); mis.activa = null; await finDe(c, m); campanaDesde(0); return; }
    const sigue = () => { mm.despeja(); const f = mis.foto; if (enMision && f) { partida.marcas = { ...f.marcas }; partida.confianza = Math.max(0, f.confianza - 3); partida.decisiones.length = f.n; } else autoguarda(); campanaDesde(partida.siguiente, enMision ? mis.control || m.inicio : null); }; const hist = { ...ley.b.historial };
    if (t === 'detenido') {
      await cine.pon('arresto', { rendido: ley.fin?.rendido });
      if (pendientes(jug)) { const rc = retira(jug); await conPantalla(ui.carnet(jug.puntos, rc, fotoCarnet)); } // los accidentes pendientes se cobran al detenerte
      const { r, c } = await conPantalla(ui.condena(hist, jug.dinero, jug.inv.abogado));
      let m2; if (r === 'abogado') { jug.dinero -= c.abogado; jug.inv.abogado = false; m2 = `El abogado rebaja la condena a ${texto(c.conAbogado)}. Conservas tus cosas.`; ley.limpia(control); }
      else { jug.sinBalas(); ley.limpia(control); const modo = await carcel.cumplir(c.meses); m2 = modo === 'fuga' ? 'Te has fugado de Cala Negra. Te buscan.' : 'Sales de Cala Negra. Te quitaron la munición al entrar.'; if (modo === 'fuga') { mm.poner({ estrellas: 4 }); ley.b.delito('fuga', jug); } }
      ley.di(m2); sigue();
    } else { await cine.pon('abatido'); const q = Math.round(jug.dinero * .2); jug.dinero -= q; ley.limpia(control); ley.di(`Pierdes ${q} €.`); sigue(); }
  }
  // ---- Campaña ----
  const mm = new MundoMision({ escena, ciudad, coches, jug, ley, cine, decide, en, mod, ui, sonido, partida, cam }), mis = new Misiones(mm, partida), lista = await Promise.all((await (await fetch('missions/indice.json')).json()).map(f => fetch('missions/' + f).then(r => r.json())));
  mm.vars = { jefe: 'Salvatierra' }; const SEDE = [26, 218]; let campana = null;
  const finDe = async (clave, m) => { await conPantalla(ui.fin(m.finales[clave], partida.decisiones)); if (!prueba) borra(guardado); mm.despeja(); pon(nueva()); };
  // Entre misiones: el líder llama y hay que ir a verle. Con poca confianza, antes manda a alguien a por ti
  async function entreMisiones(m) {
    mis.token++; const tk = mis.token, vivo = () => { if (tk !== mis.token) throw new Cancelada(); };
    await mm.esperar({ seg: 2 }); vivo(); await mm.llamada({ lineas: [['Salvatierra', partida.confianza < 25 ? 'Tenemos que hablar. Ya.' : partida.confianza >= 75 ? 'Amigo mío, pásate por la oficina.' : 'Tengo trabajo para ti. Ven al puerto.']] }); vivo();
    if (partida.confianza < 25 && !partida.marcas.emboscada && !m.finales) { /* la última misión (la de los finales) no tiene emboscada previa */ partida.marcas.emboscada = true; await mm.combate({ objetivo: 'Alguien te ha mandado un aviso: defiéndete', rivales: [[jug.x + 25, jug.z + 18], [jug.x - 25, jug.z + 20]], vida: 60, escapa: SEDE }); vivo(); }
    await mm.interactuar({ objetivo: `Ve a ver a Salvatierra: «${m.titulo}»`, punto: SEDE, radio: 3, accion: 'entrar en la oficina' }); vivo();
  }
  async function campanaDesde(i, paso) {
    const yo = campana = {};
    try {
      for (; i < lista.length;) {
        const m = lista[i]; partida.siguiente = i;
        if (!paso) { await entreMisiones(m); hud.cartel(m.titulo, 'Misión ' + (i + 1)); Object.assign(control, { x: 30, z: 214 }); if (jug.modo === 'pie') { jug.x = 30; jug.z = 214; } mis.control = null; }
        const r = await mis.corre(m, paso || m.inicio); paso = null;
        if (r.final) { await finDe(r.final, m); i = 0; continue; }
        hud.cartel('Misión completada', { limpio: 'Éxito limpio', problemas: 'Éxito con problemas', traicion: 'Has traicionado a Salvatierra' }[r.resultado], 6); sonido.pon('logro'); i++; partida.siguiente = i; desbloquea(i); ley.limpia({ x: 30, z: 214 }); Object.assign(control, { x: 30, z: 214 }); const mio = jug.inv.coches.at(-1); if (mio) sacaCoche(mio, 24, 204.6); autoguarda();
      }
    } catch (e) { if (!(e instanceof Cancelada)) { console.error(e); ley.di('Error de misión: ' + e.message); } }
  }
  // ---- Fuera de las misiones: vender por la calle y atracar el banco cuando quieras ----
  const calle = new Calle({ ley, peatones, sonido }), deAntes = ley.interaccion;
  // Banco: entras como un cliente más. Si sacas la pistola dentro, empieza el atraco ahí mismo (sin cambiar de escena)
  let enBanco = false;
  const banco = (j, en) => {
    // El banco está abierto siempre, también con una misión en curso: la misión queda para luego (Salvatierra vuelve a llamar al salir).
    // Solo no se ofrece si la misión que llevas te está mandando justo al banco (esa la lleva la misión)
    if (j.modo !== 'pie') return false; const m = mis.activa;
    if (enBanco && mm.int === 'banco') { if (Math.hypot(j.x - 1820, j.z - 8) > 2.2) return false; j.aviso = 'E: salir del banco'; if (en.pulsada('KeyE')) { enBanco = false; mm.despeja(); campanaDesde(partida.siguiente); } return true; }
    if (mm.int || Math.hypot(j.x - PUERTA_BANCO[0], j.z - PUERTA_BANCO[1]) > 2.6) return false;
    if (m && mm.punto && Math.hypot(mm.punto[0] - PUERTA_BANCO[0], mm.punto[1] - PUERTA_BANCO[1]) < 30) return false;
    if (ley.b.estrellas) { j.aviso = 'Con la policía detrás no te dejan entrar'; return true; }
    j.aviso = m && !m.libre ? `E: entrar en el Banco del Litoral (la misión «${m.titulo}» queda para luego)` : 'E: entrar en el Banco del Litoral'; if (en.pulsada('KeyE')) { enBanco = true; mis.corta(); mm.interior({ lugar: 'banco', entra: [0, 7], gente: [[-4, 1.5, 'quieto'], [4.2, 2.2, 'hablar'], [-5.4, -3.2, 'quieto']] }); ley.di('Estás dentro del banco. Si sacas la pistola, será un atraco.'); } return true;
  };
  const vigilaBanco = () => { if (!enBanco || mis.activa || mm.int !== 'banco' || !(jug.mirando || jug.tDisparo < .3)) return; enBanco = false; for (const p of mm.gente || []) p.fija = 'rendirse'; sonido.pon('grito', jug); atracoLibre(true); };
  const robo = new Robo({ escena, D: cine.D, jug, ley, mm, sonido });
  // Casas: se puede robar aunque lleves una misión; esa misión queda para luego y Salvatierra vuelve a llamar al salir
  robo.abreCaja = (k) => conPantalla(pantallaCaja(k, pista)); // caja fuerte de las casas
  Object.assign(robo, { mision: () => mis.activa && !mis.activa.libre ? mis.activa.titulo : '', pausaMision: () => mis.corta(), retomaMision: () => campanaDesde(partida.siguiente) });
  const carcel = new CarcelJuego({ escena, mod, ciudad, jug, ley, mm, sonido }); carcel.soldado = !!yo.ropaPreso || per.url.startsWith('http'); mm.mundo.carcel = carcel;
  // Cala Negra · modo historia: otro juego dentro del juego (partida aparte, clave mdc_carcel)
  const CLAVE_HISTORIA = 'mdc_carcel', leeHistoria = () => { try { const g = JSON.parse(guardado?.getItem(CLAVE_HISTORIA) || 'null'); return g?.v === 1 && g.estado ? g : null; } catch { return null; } };
  const historia = new HistoriaJuego({ escena, mod, ciudad, jug, ley, mm, sonido, D: cine.D, partida, ambiente,
    guarda: (g) => { try { guardado?.setItem(CLAVE_HISTORIA, JSON.stringify(g)); } catch { } },
    correMision: async (id) => { const m = valida(await fetch(`missions/historia/${id}.json`).then(r => r.json())); mis.corta(); for (const p of mm.banda) p.quita(); mm.rivales = []; mis.control = null; historia.actores(); hud.cartel(m.titulo, 'Cala Negra', 5); try { await mis.corre(m); } catch (e) { if (!(e instanceof Cancelada)) { console.error(e); ley.di('Error del capítulo: ' + e.message); } return; } historia.postMision(); },
    alFinal: async (clave) => { await conPantalla(ui.fin(FINALES[clave], partida.decisiones)); try { guardado?.removeItem(CLAVE_HISTORIA); } catch { } location.reload(); } });
  historia.soldado = !!yo.ropaPreso || per.url.startsWith('http'); mm.historia = historia;
  const empiezaHistoria = (g) => { prueba = true; juega(); empezada = true; mis.corta(); historia.empezar(g); };
  // Misiones secundarias (en la ciudad) y de la cárcel: opcionales, se empiezan en su círculo con E
  const cargaLista = async (d) => (await Promise.all((await (await fetch(d + 'indice.json')).json()).map(f => fetch(d + f).then(r => r.json())))).map(valida);
  const libres = [...await cargaLista('missions/secundarias/'), ...await cargaLista('missions/carcel/')];
  for (const m of libres) { m.aro = new THREE.Mesh(new THREE.TorusGeometry(1, .07, 8, 32).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: m.carcel ? 0xf4f4f4 : 0xffd23f })); m.aro.position.set(m.punto[0], .25, m.punto[1]); escena.add(m.aro); }
  const hecha = (m) => partida.secundarias[m.id] === 'limpio' && m.id !== 'c_tabaco'; // si sale mal se puede repetir; el tabaco, siempre
  const disponible = (m) => !hecha(m) && !historia.activa && (m.carcel ? carcel.activa : !carcel.activa);
  const misionLibre = (j, en) => {
    if (mis.activa || j.modo !== 'pie') return false; const m = libres.find(m => disponible(m) && Math.hypot(j.x - m.punto[0], j.z - m.punto[1]) < 2.2); if (!m) return false;
    if (ley.b.estrellas && !carcel.activa) { j.aviso = 'Con la policía detrás nadie quiere hablar contigo'; return true; }
    j.aviso = `E: ${m.carcel ? 'misión de la cárcel' : 'misión secundaria'} «${m.titulo}»`; if (en.pulsada('KeyE')) correLibre(m); return true;
  };
  async function correLibre(m) {
    mis.corta(); if (!mm.int) mm.despeja(); else { for (const p of mm.banda) p.quita(); mm.rivales = []; mm.companeros = []; } mis.control = null; hud.cartel(m.titulo, m.carcel ? 'Misión de la cárcel' : 'Misión secundaria (opcional)', 4);
    let r; try { r = await mis.corre(m); } catch (e) { if (!(e instanceof Cancelada)) { console.error(e); ley.di('Error de la misión: ' + e.message); } return; }
    partida.secundarias[m.id] = r.resultado; sonido.pon('logro'); hud.cartel(r.resultado === 'limpio' ? 'Misión completada' : 'Misión terminada', m.titulo, 5);
    if (partida.marcas.fugado) { delete partida.marcas.fugado; carcel.salir('fuga'); return; }
    if (!carcel.activa) { autoguarda(); campanaDesde(partida.siguiente); }
  }
  ley.interaccion = (j, en) => historia.interaccion(j, en) || misionLibre(j, en) || robo.interaccion(j, en, !mis.activa) || calle.interaccion(j, en, !mis.activa) || banco(j, en) || deAntes(j, en);
  async function atracoLibre(dentro) {
    const n = partida.atracos || 0, d = dificultad(n); partida.atracos = n + 1; // cuenta al empezar: cada intento sube la dificultad
    mis.corta(); if (!dentro) mm.despeja(); mis.control = null; hud.cartel('¡Atraco!', (n ? `${n + 1}.º · ${d.guardias} guardia${d.guardias > 1 ? 's' : ''} · ` : '') + 've tú a la caja fuerte, al fondo', 5);
    try { await mis.corre(atraco(n, dentro ? 'aviso' : 'dentro')); } catch (e) { if (!(e instanceof Cancelada)) { console.error(e); ley.di('Error del atraco: ' + e.message); } return; }
    hud.cartel('Atraco completado', `Botín: ${d.pago.toLocaleString('es-ES')} €`, 6); sonido.pon('logro'); autoguarda(); campanaDesde(partida.siguiente);
  }
  // ---- Accidentes: cuando estás libre (sin misión ni persecución) viene la policía, te lleva a comisaría y allí te quitan los puntos ----
  let tAtestado = 0, enAtestado = false;
  const libre = () => !mis.activa && !ley.b.estrellas && !mm.int && !cine.activo && !decision && !pantalla && (jug.modo === 'pie' || jug.modo === 'coche') && jug.visor == null;
  // Ya no viene la policía sola por un accidente: los puntos quedan pendientes y te los quitan si te detienen (desenlace 'detenido')
  const vigilaAccidentes = () => { tAtestado = 0; };
  async function atestado() {
    enAtestado = true; tAtestado = 0;
    if (jug.coche) { const c = jug.coche, p = c.punto(1.42, -.1); c.vx = c.vz = c.v = 0; c.ocupado = false; jug.coche = null; jug.x = p.x; jug.z = p.z; } jug.modo = 'pie'; jug.vel = 0; jug.cigarro = 0;
    await cine.pon('atestado'); const r = retira(jug); await conPantalla(ui.carnet(jug.puntos, r, fotoCarnet));
    Object.assign(jug, { x: 80, z: 104, y: .15, th: 0, modo: 'pie', vel: 0 }); cam.foco.set(80, 1.5, 104); cam.yaw = Math.PI;
    autoguarda(); ley.di(r.despues > 0 ? `Atestado firmado: te quedan ${r.despues} puntos.` : 'Atestado firmado: te han retirado el carnet.'); enAtestado = false;
  }
  // ---- Partida guardada, opciones y tiendas ----
  let prueba = false; const LIM = { misiones: lista.length, armas: Object.keys(ARMAS), ropas: PRENDAS.length, coches: Object.keys(COCHES) };
  const autoguarda = () => { if (prueba || mis.activa || carcel.activa) return; if (guarda(guardado, partida, jug)) ley.di('Partida guardada.'); else ley.di('No se ha podido guardar.'); };
  const pon = (g) => { aplica(g, partida, jug); Object.assign(control, g.siguiente ? { x: 30, z: 214 } : { x: -80, z: 108 }); ley.limpia(control); const c = g.inv.coches.at(-1); if (c) sacaCoche(c, 24, 204.6); };
  function sacaCoche(id, x, z) {
    const f = COCHES[id]; for (const o of coches.filter(o => o.propio && o !== jug.coche)) { coches.splice(coches.indexOf(o), 1); o.quita(); }
    for (const o of coches.filter(o => o !== jug.coche && !o.misionV && !ley.patrullas.includes(o) && Math.hypot(o.x - x, o.z - z) < 5)) { if (o.trafico) trafico.suelta(o); coches.splice(coches.indexOf(o), 1); o.quita(); }
    const c = new Coche(escena, x, z, Math.PI / 2, f.color); c.ficha = f; c.propio = true; c.g.scale.y = f.alto; c.y = ciudad.suelo(x, z); c.pinta(.02); coches.push(c); return c;
  }
  ley.alEntrar = async (s) => {
    const antes = jug.ropa; await conPantalla(pantallaTienda(TIENDAS[s.tipo], () => jug.dinero, () => catalogo(s.tipo, jug, ley.b.historial), (id) => {
      const r = compra(s.tipo, id, jug, ley.b.historial), e = r.efecto || {}; if (!r.ok) return r; sonido.pon('compra');
      if (e.arma) jug.equipa(e.arma); if (e.ropa != null) jug.vistete(e.ropa); if (e.coche) sacaCoche(e.coche, s.x + 6, s.z + 2.2); if (e.expediente) ley.b.historial = {};
      return r;
    }));
    if (jug.ropa !== antes) ley.di(ley.visto > .2 ? 'Te han visto cambiarte: no sirve de disfraz.' : 'Ropa cambiada.');
    autoguarda();
  };
  // Personajes: desbloqueos (para siempre, en las opciones) y elección
  function desbloquea(hechas) { const n = nuevosDesbloqueos(personajes, op.desbloqueos, hechas); if (!n.length) return; op.desbloqueos.push(...n); guardaOpciones(guardado, op); for (const id of n) hud.cartel('¡Personaje desbloqueado!', personajes.find(p => p.id === id).nombre + ' · cámbialo en el menú', 7); }
  const cambiaPersonaje = async () => { $('portada').hidden = true; const id = await eligePersonaje(personajes.map(p => ({ ...p, bloqueado: !desbloqueado(p, op.desbloqueos), como: p.desbloqueo?.texto })), yo.id); $('portada').hidden = false; if (id) { op.personaje = id; guardaOpciones(guardado, op); location.reload(); } };
  const op = leeOpciones(guardado), tactil = esTactil();
  if (tactil && !/"calidad"/.test(localStorage.getItem('mdc_opciones') || '')) op.calidad = 'baja'; // en el móvil, de entrada, calidad baja
  const alCambiar = (k) => {
    if (k) sonido.arranca(); sonido.ajusta(op.volumen / 100, op.musica / 100); cam.sens = .0022 * op.sensibilidad;
    if (!k || k === 'calidad') { const q = CALIDADES[op.calidad]; ren.setPixelRatio(Math.min(devicePixelRatio, q.ppp)); ajusta(); luz.castShadow = !!q.sombra; if (q.sombra && luz.shadow.mapSize.x !== q.sombra) { luz.shadow.mapSize.set(q.sombra, q.sombra); luz.shadow.map?.dispose(); luz.shadow.map = null; } trafico.n = q.trafico; }
    if (k) { guardaOpciones(guardado, op); sonido.pon('mensaje'); }
  };
  const menu = new Menu(op, alCambiar);
  const empieza = (g) => { prueba = false; pon(g); juega(); empezada = true; campanaDesde(g.siguiente); };
  const menuInicio = () => {
    const g = carga(guardado, LIM), b = [];
    if (g) b.push([`Continuar · misión ${g.siguiente + 1}: ${lista[g.siguiente].titulo}`, () => empieza(g)]);
    b.push(['Nueva partida', () => { borra(guardado); empieza(nueva()); }, g && '¿Borrar la guardada? Pulsa otra vez']); const h = leeHistoria(); if (h) b.push([`Cala Negra · continuar (día ${h.estado.dia})`, () => empiezaHistoria(h)]); b.push(['Cala Negra · modo historia (nuevo)', () => { try { guardado?.removeItem(CLAVE_HISTORIA); } catch { } empiezaHistoria(null); }, h && '¿Empezar de cero Cala Negra? Pulsa otra vez']); b.push([`Personaje: ${yo.nombre}`, cambiaPersonaje]); menu.pinta(`Juegas con ${yo.nombre}`, b);
    if (g) desbloquea(g.siguiente);
  };
  // ---- Inventario (Esc) ----
  function datosInventario() {
    const i = jug.inv, tareas = historia.activa ? historia.tareas() : [], objetos = [];
    if (carcel.activa) tareas.push({ titulo: 'Cala Negra', texto: `Te quedan ${carcel.condena.texto} de condena. Habla con los presos (círculos blancos)` });
    if (!historia.activa && partida.siguiente < lista.length) tareas.push({ titulo: `Misión ${partida.siguiente + 1}: ${lista[partida.siguiente].titulo}`, texto: mis.activa && !mis.activa.libre ? (mm.objetivo || 'En curso') : 'Ve a ver a Salvatierra a la oficina del puerto' });
    for (const m of libres) if (disponible(m)) tareas.push({ titulo: (m.carcel ? 'Cárcel: ' : 'Secundaria: ') + m.titulo, texto: m.carcel ? 'Círculo blanco en el patio' : `${m.punto[0] > 1000 ? '' : ciudad.zonaDe(m.punto[0], m.punto[1])} · cuadrado amarillo en el mapa` });
    if (pendientes(jug)) tareas.push({ titulo: 'Carnet', texto: `Tienes ${pendientes(jug)} puntos pendientes: te los quitarán si la policía te detiene` });
    tareas.push({ titulo: 'Robar en casas', texto: 'Puertas de madera (cuadrados marrones en el mapa): mantén E para forzarlas. Sin policía detrás y sin misión en curso' });
    if (jug.puntos <= 0) tareas.push({ titulo: 'Carnet retirado', texto: 'Sácatelo otra vez en la autoescuela (círculo amarillo)' });
    if (i.botin?.length) tareas.push({ titulo: 'Botín sin vender', texto: `${i.botin.length} objetos (unos ${valorBotin(i.botin)} €): mercado negro, en el polígono` });
    if (i.paquetes) tareas.push({ titulo: 'Mercancía', texto: `${i.paquetes} paquetes: véndelos a la gente por la calle (mantén E)` });
    if (!historia.activa) tareas.push({ titulo: 'Banco del Litoral', texto: `${partida.atracos || 0} atracos hechos${partida.atracos ? ' · el próximo, con más vigilancia' : ''}` });
    if (i.tabaco) objetos.push({ nombre: `Tabaco ×${i.tabaco}`, texto: 'T: fumar' }); if (i.paquetes) objetos.push({ nombre: `Mercancía ×${i.paquetes}` }); if (i.botin?.length) objetos.push({ nombre: `Robado ×${i.botin.length}`, texto: i.botin.map(o => o.nombre).join(', ') });
    if (i.coches?.length) objetos.push({ nombre: 'Coches', texto: i.coches.map(c => COCHES[c].nombre).join(', ') }); if (i.abogado) objetos.push({ nombre: 'Abogado contratado' }); for (const h of i.herramientas || []) objetos.push({ nombre: RECETAS[h]?.nombre || h });
    const armas = ['punos', ...i.armas.filter(k => k !== 'punos')].filter(k => ARMAS[k]).map(k => ({ id: k, nombre: ARMAS[k].nombre, blanca: !!ARMAS[k].blanca, enMano: jug.armaId === k, balas: jug.cargas[k] || 0, silenciador: i.silenciador && !ARMAS[k].blanca, bloqueada: jug.desarmado && !ARMAS[k].blanca }));
    return { dinero: jug.dinero, vida: jug.vida, chaleco: jug.chaleco, carnet: textoCarnet(jug), reserva: jug.reserva, armas, objetos, tareas,
      materiales: Object.fromEntries(Object.entries(i.materiales || {}).filter(([, n]) => n > 0).map(([m, n]) => [MATERIALES[m] || m, n])), recetas: Object.keys(RECETAS).map(id => ({ id, ...RECETAS[id], tienes: tieneReceta(i, id), falta: faltaReceta(i, id) })) };
  }
  const inventario = () => pintaInventario($('inventario'), datosInventario(), (tipo, id) => {
    if (tipo === 'arma') { jug.equipa(id); sonido.pon('recarga'); }
    if (tipo === 'fabricar') { const r = fabricar(jug.inv, id); ley.di(r.msg); if (r.ok) sonido.pon('compra'); }
    inventario();
  });
  const menuPausa = () => { inventario(); menu.pinta('Pausa · Inventario', [['Seguir jugando', () => juega()], [`Personaje: ${yo.nombre}`, cambiaPersonaje, 'Se pierde lo no guardado. Pulsa otra vez'], ['Ver mi carnet', async () => { $('portada').hidden = true; await ui.carnet(jug.puntos, null, fotoCarnet); $('portada').hidden = false; }], ['Salir al menú', () => location.reload(), 'Se pierde la misión en curso. Pulsa otra vez']]); };
  // El punto de control guarda también dónde estabas
  Object.defineProperty(mis, 'control', { get() { return this._c; }, set(v) { this._c = v; if (v && jug.x < 1000) Object.assign(control, { x: jug.x, z: jug.z }); this.foto = { marcas: { ...partida.marcas }, confianza: partida.confianza, dinero: jug.dinero, n: partida.decisiones.length }; } });
  const ejecuta = async (motivo, jefe = 'Salvatierra') => { await cine.pon('ejecucion', { jefe }); await conPantalla(ui.fin(motivo, partida.decisiones)); ley.limpia(control); };
  ley.alAcabar = (t) => desenlace(t).catch(e => { console.error(e); ley.limpia(control); });
  const PRUEBAS = {
    'Arresto (rendido)': () => { Object.assign(ley.b.historial, { robo: 2, agredirPolicia: 1 }); ley.fin = { t: 'detenido', s: 0, rendido: true }; return desenlace('detenido'); },
    'Arresto (derribado)': () => { Object.assign(ley.b.historial, { disparo: 3, matarPolicia: 1 }); ley.fin = { t: 'detenido', s: 0, rendido: false }; return desenlace('detenido'); },
    'Cárcel': async () => { const modo = await carcel.cumplir(40); ley.di(modo === 'fuga' ? 'Te has fugado.' : 'Condena cumplida.'); },
    'Abatido': () => desenlace('abatido'), 'Ejecución': () => ejecuta('Salvatierra descubrió que le traicionabas.'),
    'Éxito': () => cine.pon('exito', { jefe: 'Salvatierra', reaccion: 'Limpio y sin ruido. Así me gusta.', parte: '1.200' }),
    'Decisión': async () => { const o = await decide(await fetch('scenes/datos/decision_prueba.json').then(r => r.json())); ley.di('Elegiste: ' + o.texto + ' · confianza ' + partida.confianza); },
  };
  lista.forEach((m, i) => PRUEBAS['M' + (i + 1)] = async () => { partida.siguiente = i; Object.assign(control, { x: 30, z: 214 }); jug.x = 30; jug.z = 214; mis.control = null; campanaDesde(i, m.inicio); });
  for (const n in PRUEBAS) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => { if (cine.activo || decision) return; prueba = true; juega(); empezada = true; mis.corta(); mm.despeja(); ley.di('Modo pruebas: no se guarda la partida.'); PRUEBAS[n]().catch(e => { console.error(e); ley.di('Error: ' + e.message); }); }; $('pruebas').append(b); } $('cajaPruebas').hidden = false;
  addEventListener('keydown', e => { if (pausa || pantalla) return; if (decision && /^(Digit|Numpad)[1-4]$/.test(e.code)) decision.elige(+e.code.slice(-1) - 1); else if (cine.activo && e.code === 'Enter') cine.saltar(); });
  let cuadro = 0;
  for (const c of coches) { c.y = ciudad.suelo(c.x, c.z); c.pinta(.016); }
  const ajusta = () => { ren.setSize(innerWidth, innerHeight, false); cam3.aspect = innerWidth / innerHeight; cam3.updateProjectionMatrix(); }; addEventListener('resize', ajusta); ajusta();

  const juega = () => { $('inventario').hidden = true; sonido.arranca(); pausa = false; en.activa = true; $('portada').hidden = true; $('hud').hidden = false; document.body.classList.add('jugando'); if (tactil) return; try { lienzo.requestPointerLock()?.catch?.(() => { }); } catch { } };
  const para = () => { pausa = true; en.activa = false; en.suelta(); toques?.suelta(); document.body.classList.remove('jugando'); $('portada').hidden = false; menuPausa(); };
  // Móvil: joystick, cámara con el dedo y botones (ui/tactil.js). El botón de arma va pasando por las que tienes
  const siguienteArma = () => {
    const fuego = Object.keys(ARMAS).filter(k => !ARMAS[k].blanca), mias = fuego.filter(k => jug.inv.armas.includes(k)), blancas = ['punos', ...jug.inv.armas.filter(k => ARMAS[k]?.blanca && k !== 'punos')];
    const dig = (id) => 'Digit' + (fuego.indexOf(id) + 1), i = mias.indexOf(jug.armaId);
    if (i >= 0) return i + 1 < mias.length ? dig(mias[i + 1]) : 'KeyQ';
    if (blancas.indexOf(jug.armaId) < blancas.length - 1 || jug.desarmado || !mias.length) return 'KeyQ';
    return dig(mias[0]);
  };
  // Botones del móvil: solo los que sirven ahora (E cuando hay algo que hacer cerca o vas en coche, R si puedes recargar…)
  const botonesTactiles = () => { if (!toques) return; const j = jug, pie = j.modo === 'pie', esp = j.esp, i = j.inv;
    const armas = i.armas.filter(k => ARMAS[k] && (!j.desarmado || ARMAS[k].blanca)).length + (i.armas.includes('punos') ? 0 : 1);
    toques.muestra({ accion: !!j.aviso || j.modo === 'coche', disparo: pie && !j.rendido, apunta: pie && !j.rendido, recarga: pie && !esp.blanca && j.balas < esp.cap && j.reserva > 0,
      arma: pie && armas > 1, agacha: pie, espacio: j.modo === 'coche' || ley.b.estrellas > 0 || j.rendido, fumar: (pie || j.modo === 'coche') && ((i.tabaco || 0) > 0 || j.cigarro > 0), caja: /G: sacar/.test(j.aviso || '') }); };
  const toques = tactil ? controlesTactiles(en, { pausa: () => { if (!pausa && !pantalla) para(); }, siguienteArma, enCoche: () => jug.modo === 'coche' }) : null;
  let empezada = false; lienzo.onclick = () => { if (!pausa && document.pointerLockElement !== lienzo) try { lienzo.requestPointerLock()?.catch?.(() => { }); } catch { } };
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== lienzo && !pausa && !pantalla) para(); });
  addEventListener('keydown', e => { if (e.code === 'Escape' && !pausa && !pantalla) para(); });
  addEventListener('blur', () => { if (!pausa && !pantalla && !tactil) para(); });

  // Charla cara a cara: bandas negras, subtítulos y la cámara de mm.encuadra (sin HUD)
  const charlaUI = Object.assign(document.createElement('div'), { id: 'charla', innerHTML: '<i></i><i></i><p></p>' }); document.body.append(charlaUI); let charlaTxt = '';
  function charlaCine() {
    const pl = mm.plano; document.body.classList.toggle('charla', !!pl); if (!pl) { charlaTxt = ''; return; }
    mm.encuadra(cam3); if (charlaTxt !== pl.texto) { charlaTxt = pl.texto; charlaUI.lastChild.replaceChildren(Object.assign(document.createElement('b'), { textContent: pl.quien }), pl.texto); }
  }
  function simula(dt, lento) { if (lento) en.suelta();
    if (en.pulsada('KeyV')) jug.alternaVisor();
    cam.raton(en.mx, en.my); calle.paso(dt); robo.paso(dt); vigilaAccidentes(dt); vigilaBanco(); historia.paso(dt, cam3.position, cuadro, !!mis.activa); carcel.paso(dt, cam3.position, cuadro); if (carcel.activa && !mis.activa) mm.objetivo = `Cala Negra · te quedan ${carcel.condena.texto} de condena · círculos blancos: misiones`;
    for (const m of libres) { const v = disponible(m) && !mis.activa; m.aro.visible = v; if (v) m.aro.rotation.y += dt; } jug.paso(dt, en, cam); ciudad.paso(dt); cuadro++;
    if (!mm.int) { trafico.paso(dt, jug, ley.personas); peatones.paso(dt, jug, ley); } ley.paso(dt, cam); mm.paso(dt);
    for (const p of ley.personas) if (p.activa) p.dibuja(dt, ciudad, cam3.position, cuadro);
    for (const c of coches) { c.g.visible = Math.hypot(c.x - jug.x, c.z - jug.z) < 260; if (c !== jug.coche && !c.trafico && !(ley.patrullas.includes(c) && !c.control)) { if (Math.hypot(c.vx, c.vz) > .05) c.paso(dt, { gas: 0, dir: 0, mano: true }, ciudad, coches); else c.pinta(dt); } }
    const enCoche = jug.modo === 'coche', v = enCoche ? Math.abs(jug.coche.v) : 0;
    cam.paso(dt, { x: jug.x, y: jug.y, z: jug.z }, enCoche ? { alto: 1.5, dist: 6.2 + v * .04, lado: 0, fov: 62 + v * .35 } : jug.mirando ? { alto: jug.agachado ? 1.15 : 1.55, dist: jug.esp.zoom ? .9 : 1.6, lado: .58, fov: jug.esp.zoom || 48 } : { alto: jug.agachado ? 1.15 : 1.5, dist: jug.visor != null ? 3.6 : 2.9, lado: jug.visor != null ? 0 : .42, fov: 60 });
    charlaCine(); botonesTactiles();
    luz.target.position.set(jug.x, 0, jug.z); luz.position.copy(luz.target.position).addScaledVector(sol, 160); cielo.position.copy(cam3.position);
    $('visor').hidden = jug.visor == null; if (jug.visor != null) $('visor').textContent = `← ${jug.nombres[jug.visor]} (${jug.visor + 1}/${jug.nombres.length}) →  ·  V: salir`;
    hud.pinta({ x: jug.x, z: jug.z, th: jug.th, yaw: cam.yaw, vida: jug.vida, dinero: jug.dinero, estrellas: ley.b.estrellas, ley, ropa: jug.ropa, coche: jug.coche, balas: (jug.esp.blanca ? `${jug.esp.nombre} · Q cambia` : `${jug.esp.nombre} ${jug.balas} / ${jug.reserva}`) + (jug.inv.paquetes ? ` · ${jug.inv.paquetes} paquetes` : '') + (jug.inv.tabaco ? ` · ${jug.inv.tabaco} cigarrillos` : '') + (jug.inv.botin?.length ? ` · ${jug.inv.botin.length} robados` : ''), chaleco: jug.chaleco, herido: jug.tHerido || 0, dt, objetivo: mm.objetivo, mision: mm, lugar: mm.int === 'casa' ? 'Casa ajena' : mm.int === 'prision' ? 'Cárcel de Cala Negra' : null, marcas: libres.filter(m => m.aro.visible).map(m => ({ x: m.punto[0], z: m.punto[1], color: m.carcel ? '#f4f4f4' : '#ffd23f' })).concat(jug.x < 1000 ? robo.casas.map(([x, z]) => ({ x, z, color: '#e08a2e' })) : []), confianza: partida.confianza, carnet: textoCarnet(jug), puntos: jug.puntos, aviso: jug.aviso, mira: jug.mirando, vel: enCoche ? v * 3.6 : null, coches });
    en.finFotograma();
  }
  function avanza(dt) {
    if (pantalla) return;
    if (cine.activo) { cine.paso(dt); cielo.position.copy(cam3.position); ciudad.paso(dt); en.finFotograma(); }
    else if (decision) { const d = decision; d.paso(dt); if (decision) ui.decision(d); const f = mm.foco; if (f) { const a = Math.atan2(f.x - jug.x, f.z - jug.z); cam.yaw += Math.atan2(Math.sin(a - cam.yaw), Math.cos(a - cam.yaw)) * Math.min(1, dt * 2.5); } simula(dt * (mm.lento || .04), true); } // cámara lenta mirando a lo que pasa
    else simula(dt);
  }
  const suena = (dt) => sonido.paso(dt, pausa || pantalla || cine.activo ? null : { jug, yaw: cam.yaw, patrullas: ley.patrullas.filter(c => !c.control || Math.hypot(c.x - jug.x, c.z - jug.z) < 60), trafico: trafico.l, heli: ley.heli.visible ? ley.heli.position : null, peatones: peatones.l, estrellas: ley.b.estrellas, visto: ley.visto > 0, combate: mm.rivales.some(p => p.viva && p.modo === 'rival'), dentro: !!mm.int });
  simula(.016);
  // Foto del carnet: retrato de la cara del protagonista con fondo liso (solo con un personaje propio, no el provisional de la red)
  let fotoCarnet = null;
  if (!per.url.startsWith('http')) try {
    const h = jug.esq.huesos[jug.esq.idx.Head].getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(Math.sin(jug.th), 0, Math.cos(jug.th)), antes = { fondo: escena.background, niebla: escena.fog, far: cam3.far, fov: cam3.fov };
    cam3.position.copy(h).addScaledVector(f, 1.05).y += .06; cam3.lookAt(h.x, h.y + .06, h.z); Object.assign(cam3, { far: 1.8, fov: 30 }); cam3.updateProjectionMatrix();
    escena.background = new THREE.Color(0xdfe6ee); escena.fog = null; ren.render(escena, cam3);
    const W = lienzo.width, H = lienzo.height, alto = H * .9, ancho = alto * .78, c = document.createElement('canvas'); c.width = 240; c.height = Math.round(240 / .78);
    c.getContext('2d').drawImage(lienzo, (W - ancho) / 2, (H - alto) / 2, ancho, alto, 0, 0, c.width, c.height); fotoCarnet = c.toDataURL('image/jpeg', .85);
    escena.background = antes.fondo; escena.fog = antes.niebla; Object.assign(cam3, { far: antes.far, fov: antes.fov }); cam3.updateProjectionMatrix();
  } catch (e) { console.warn('Sin foto de carnet:', e); }
  globalThis.__J = { jug, cam, en, coches, ley, peatones, trafico, mod, ciudad, ren, escena, cam3, simula, avanza, cine, partida, mis, mm, lista, campanaDesde, control, decide, ui, PRUEBAS, ejecuta, get decision() { return decision; }, juega, sonido, hud, pon, empieza, sacaCoche, calle, atracoLibre, atestado, robo, carcel, libres, correLibre, yo, personajes, desbloquea, datosInventario, historia, empiezaHistoria, ambiente, autoguarda, op, alCambiar, guardado, LIM, dibuja: () => ren.render(escena, cam3), get fps() { return fps; }, url: per.url, get fotoCarnet() { return fotoCarnet; } }; // para pruebas
  alCambiar(); menuInicio(); addEventListener('storage', () => { if (!empezada) menuInicio(); });
  // Contra los tirones: si van menos de ~42 fotogramas por segundo, baja un poco la resolución; si va sobrado, la recupera
  let escalaAuto = 1, tEscala = 0;
  const resolucionAuto = (dt) => { if (pausa || (tEscala += dt) < 2) return; tEscala = 0; const antes = escalaAuto;
    if (fps < 42 && escalaAuto > .6) escalaAuto = Math.max(.6, escalaAuto - .1); else if (fps > 57 && escalaAuto < 1) escalaAuto = Math.min(1, escalaAuto + .05);
    if (antes !== escalaAuto) { ren.setPixelRatio(Math.min(devicePixelRatio, CALIDADES[op.calidad].ppp) * escalaAuto); ajusta(); } };
  ren.setAnimationLoop(t => { const dt = Math.min(.05, (t - ultimo) / 1000 || .016); if (ultimo) fps += (1000 / (t - ultimo) - fps) * .05; ultimo = t; resolucionAuto(dt); if (!pausa) avanza(dt); suena(dt); ren.render(escena, cam3); });
}
arranca().catch(e => { console.error(e); $('carga').textContent = 'No se pudo arrancar: ' + e.message; });
