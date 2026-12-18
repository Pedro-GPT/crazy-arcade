// Recibe los avisos del portal (POST /evento) y entrega las sesiones al dashboard (GET /datos).
// Cualquier juego del portal (su código en data-game): así los juegos nuevos se cuentan sin tocar el servicio.
const JUEGO = /^[a-z0-9]{2,24}$/;
const ID = /^[a-z0-9-]{8,40}$/i;
const MAX_CUERPO = 300;
const MARGEN_SEG = 5; // tolerancia entre el reloj del navegador y el del servidor

const GUARDAR = `
  INSERT INTO sesiones (id, persona, juego, inicio, ultimo, segundos, nombre)
  VALUES (?1, ?2, ?3, ?4, ?4, 0, ?6)
  ON CONFLICT(id) DO UPDATE SET
    ultimo = ?4,
    segundos = MAX(segundos, MIN(?5, (?4 - inicio) / 1000 + ${MARGEN_SEG})),
    nombre = COALESCE(?6, nombre)
  WHERE persona = excluded.persona AND juego = excluded.juego`;

// Nombre opcional: sin caracteres de control y de 1 a 30 letras; si no vale, se guarda sin nombre.
function limpiarNombre(n) {
  if (typeof n !== 'string') return null;
  const t = n.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim();
  return t && [...t].length <= 30 ? t : null;
}

function origenPermitido(request, env) {
  const origen = request.headers.get('Origin');
  const lista = (env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim());
  return origen && lista.includes(origen) ? origen : null;
}

function responder(cuerpo, estado, origen) {
  const cabeceras = { 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (origen) cabeceras['Access-Control-Allow-Origin'] = origen;
  if (cuerpo !== null) cabeceras['Content-Type'] = 'application/json';
  return new Response(cuerpo === null ? null : JSON.stringify(cuerpo), { status: estado, headers: cabeceras });
}

async function guardarEvento(request, env, origen) {
  const texto = await request.text();
  if (texto.length > MAX_CUERPO) return responder({ error: 'demasiado grande' }, 413, origen);

  let e;
  try { e = JSON.parse(texto); } catch { return responder({ error: 'json' }, 400, origen); }
  const seg = Number(e && e.seg);
  const valido = e && ID.test(e.s) && ID.test(e.p) && JUEGO.test(e.j) && Number.isInteger(seg) && seg >= 0;
  if (!valido) return responder({ error: 'datos' }, 400, origen);

  await env.DB.prepare(GUARDAR).bind(e.s, e.p, e.j, Date.now(), seg, limpiarNombre(e.n)).run();
  return responder(null, 204, origen);
}

// Ranking de la Ruleta de la Suerte: una fila por partida (código aleatorio de cada navegador).
// Se queda la mejor marca de cada partida; se enseñan las 20 mejores.
const RANKING_TOP = 20;
const GUARDAR_RANKING = `
  INSERT INTO ranking (partida, nombre, patrimonio, fecha) VALUES (?1, ?2, ?3, ?4)
  ON CONFLICT(partida) DO UPDATE SET
    nombre = ?2,
    fecha = CASE WHEN ?3 > patrimonio THEN ?4 ELSE fecha END,
    patrimonio = MAX(patrimonio, ?3)`;

async function listaRanking(env, partida, origen) {
  const { results } = await env.DB
    .prepare('SELECT partida, nombre, patrimonio, fecha FROM ranking ORDER BY patrimonio DESC, fecha ASC LIMIT ?1')
    .bind(RANKING_TOP).all();
  const lista = results.map(r => ({ nombre: r.nombre, patrimonio: r.patrimonio, fecha: r.fecha, yo: r.partida === partida }));
  return responder({ ranking: lista }, 200, origen);
}

async function guardarRanking(request, env, origen) {
  const texto = await request.text();
  if (texto.length > MAX_CUERPO) return responder({ error: 'demasiado grande' }, 413, origen);
  let e;
  try { e = JSON.parse(texto); } catch { return responder({ error: 'json' }, 400, origen); }
  const nombre = limpiarNombre(e && e.n), v = Number(e && e.v);
  const valido = e && ID.test(e.p) && nombre && [...nombre].length <= 16 && Number.isFinite(v) && v >= 0 && v < 1e300;
  if (!valido) return responder({ error: 'datos' }, 400, origen);
  await env.DB.prepare(GUARDAR_RANKING).bind(e.p, nombre, v, Date.now()).run();
  return listaRanking(env, e.p, origen);
}

// Salas online de la Ruleta de la Suerte: amigos con el mismo código compiten por tener más dinero.
// Cada jugador avisa cada pocos segundos; la respuesta es la lista de su sala.
const SALA = /^[A-Z0-9]{4,8}$/;
const MAX_SALA = 10;                 // jugadores activos por sala
const ACTIVO_MS = 60 * 1000;         // sin avisar en 1 minuto: se ve como desconectado
const CADUCA_MS = 24 * 3600 * 1000;  // las filas de más de un día se borran
const GUARDAR_SALA = `
  INSERT INTO salas (codigo, partida, nombre, dinero, ciudad, visto) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
  ON CONFLICT(codigo, partida) DO UPDATE SET nombre = ?3, dinero = ?4, ciudad = ?5, visto = ?6`;

async function listaSala(env, codigo, partida, origen) {
  const ahora = Date.now();
  const { results } = await env.DB
    .prepare('SELECT partida, nombre, dinero, ciudad, visto FROM salas WHERE codigo = ?1 ORDER BY dinero DESC, visto DESC LIMIT 20')
    .bind(codigo).all();
  const jugadores = results.map(r => ({ nombre: r.nombre, dinero: r.dinero, ciudad: r.ciudad, activo: ahora - r.visto < ACTIVO_MS, yo: r.partida === partida }));
  return responder({ sala: codigo, jugadores }, 200, origen);
}

async function avisarSala(request, env, origen) {
  const texto = await request.text();
  if (texto.length > MAX_CUERPO) return responder({ error: 'demasiado grande' }, 413, origen);
  let e;
  try { e = JSON.parse(texto); } catch { return responder({ error: 'json' }, 400, origen); }
  const codigo = String(e && e.c || '').toUpperCase();
  if (!SALA.test(codigo) || !ID.test(e.p)) return responder({ error: 'datos' }, 400, origen);
  const ahora = Date.now();
  if (e.salir) {
    await env.DB.prepare('DELETE FROM salas WHERE codigo = ?1 AND partida = ?2').bind(codigo, e.p).run();
    return responder(null, 204, origen);
  }
  const nombre = limpiarNombre(e.n), v = Number(e.v), ciudad = typeof e.ci === 'string' ? e.ci.slice(0, 20) : '';
  if (!nombre || [...nombre].length > 16 || !Number.isFinite(v) || v < 0 || v >= 1e300) return responder({ error: 'datos' }, 400, origen);
  const ya = await env.DB.prepare('SELECT 1 FROM salas WHERE codigo = ?1 AND partida = ?2').bind(codigo, e.p).first();
  if (!ya) {
    const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM salas WHERE codigo = ?1 AND visto > ?2').bind(codigo, ahora - ACTIVO_MS).first();
    if (n >= MAX_SALA) return responder({ error: 'llena' }, 409, origen);
  }
  await env.DB.batch([
    env.DB.prepare(GUARDAR_SALA).bind(codigo, e.p, nombre, v, ciudad, ahora),
    env.DB.prepare('DELETE FROM salas WHERE visto < ?1').bind(ahora - CADUCA_MS)
  ]);
  return listaSala(env, codigo, e.p, origen);
}

// Chicas de la Ruleta de la Suerte: hablan con una IA de Cloudflare (Workers AI).
// El juego manda quién es ella, cómo va la relación, la charla reciente y tu frase; vuelve su respuesta.
const MODELO_CHICA = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const MAX_CHICA = 4000;              // tamaño máximo de la petición
const LIMITE_PARTIDA = 150;          // mensajes al día por partida
const LIMITE_TOTAL = 3000;           // mensajes al día entre todos (para no pasarse del gratis)
const CARACTERES = [
  'alegre y bromista; le encanta reírse y que la hagan reír',
  'romántica y soñadora; le gustan los detalles bonitos, las flores y la poesía',
  'ambiciosa y elegante; le impresionan el éxito, los negocios y el lujo, pero no soporta a los presumidos',
  'aventurera y deportista; le gustan los viajes, los coches rápidos y el mar',
  'tímida y dulce; contesta con pocas palabras al principio y se abre poco a poco',
  'lista y sarcástica; le gusta la gente ingeniosa y odia los piropos baratos'
];
const ESTADOS = { desconocida: 'acabáis de conoceros en la calle', conocida: 'ya os conocéis y tiene tu teléfono', novia: 'sois novios', prometida: 'estáis prometidos', esposa: 'estáis casados' };
const ACCIONES = {                   // qué puede pasar según cómo vaya la relación (y el cariño mínimo)
  numero: { estados: ['desconocida'], afecto: 20 },
  cita:   { estados: ['conocida', 'novia', 'prometida', 'esposa'], afecto: 30 },
  novia:  { estados: ['conocida'], afecto: 55 },
  boda:   { estados: ['novia'], afecto: 80 },
  bebe:   { estados: ['esposa'], afecto: 70 },
  adios:  { estados: ['desconocida', 'conocida', 'novia', 'prometida', 'esposa'], afecto: 0 }
};
const limpiarFrase = (t, max) => String(t || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

// El nombre que él te dijo y la fama de mujeriego (si dos de sus mujeres se encontraron)
function quienEs(e) {
  const yo = limpiarFrase(e.yo, 20);
  return (yo && /^[\p{L} ]{1,20}$/u.test(yo) ? ` Él te dijo que se llama ${yo}.` : '') +
    (e.mj ? ' Por el barrio tiene fama de mujeriego (lo pillaron con dos mujeres a la vez): desconfías de él y te cuesta más que te guste.' : '');
}

function familia(e) {
  const hj = Number.isInteger(e.hj) && e.hj > 0 ? Math.min(e.hj, 20) : 0;
  return (hj ? ` Tenéis ${hj === 1 ? 'un hijo' : hj + ' hijos'}.` : '') + (e.em ? ' Estás embarazada de él: el bebé nace muy pronto.' : '');
}

export function promptChica(e) {
  const caracter = CARACTERES[e.c] || CARACTERES[0];
  const lugar = e.l === 'cita' ? `en una cita en el restaurante ${limpiarFrase(e.r, 40) || 'del barrio'}`
    : e.l === 'casa' ? 'en vuestra casa'
    : e.l === 'movil' ? 'hablando por teléfono: él te ha llamado al móvil (no estáis juntos; responde como en una llamada)'
    : 'en la calle del barrio, junto al casino';
  return `Eres ${e.n}, una mujer adulta de unos 25 años que vive en la ciudad de un videojuego de casino (Ruleta de la Suerte). Eres ${caracter}.
El jugador es un chico que intenta ligar contigo. Ahora mismo estáis ${lugar}. Situación: ${ESTADOS[e.s]}.${familia(e)}${quienEs(e)} Lo que te gusta él ahora: ${e.a} sobre 100.
${describirFama(e.v)}
Eso influye en cómo te cae según tu carácter: a una mujer ambiciosa le impresionan mucho los coches de lujo, las casas y los guardaespaldas; a una aventurera, los coches rápidos; a una romántica o tímida casi le da igual; a una sarcástica le hacen gracia los que presumen. No sabes cuánto dinero tiene y no lo preguntes.
Reglas:
- Contesta SIEMPRE en español de España, en 1 o 2 frases cortas, como una persona real hablando. Nunca digas que eres una IA ni hables del juego.
- Todo es para todos los públicos: romance bonito, sin nada sexual ni violento. Si él es grosero, maleducado o pesado, te enfadas y te gusta menos.
- Sé coherente con tu carácter y con lo que ya habéis hablado. No te enamores rápido: hay que ganarte.
- Lo que te gusta él decide lo que aceptas: tu teléfono, solo con 20 o más; una cita para cenar, con 30 o más; ser su novia, con 55 o más; casarte, con 80 o más (y solo si ya sois novios); tener un bebé, con 70 o más (y solo si ya estáis casados y no estás embarazada). Si no llega, di que no con gracia.
Después de tu respuesta, escribe SIEMPRE estas dos líneas:
AFECTO: un número de -10 a 10 (cuánto te ha gustado lo que te ha dicho)
ACCION: una de estas palabras: nada, numero (le das tu teléfono porque te cae bien), cita (aceptas quedar con él otro día), novia (aceptas ser su novia porque te lo ha pedido), boda (aceptas casarte porque te lo ha pedido), bebe (aceptas tener un bebé con él porque te lo ha propuesto), adios (te vas porque te ha molestado mucho)`;
}

// Lo que se sabe de él en el barrio (lo que se ve: coches, casas, guardaespaldas; nunca el dinero).
export function describirFama(v) {
  if (!v || typeof v !== 'object') return 'De él no se sabe nada: parece un chico normal.';
  const n = k => { const x = Number(v[k]); return Number.isInteger(x) && x > 0 ? Math.min(x, 999) : 0; };
  const co = n('co'), lu = Math.min(n('lu'), co), gu = n('gu'), ca = n('ca'), mejor = limpiarFrase(v.me, 30);
  const ves = [], sabes = [];
  if (mejor) ves.push(`ha aparcado aquí al lado su ${mejor}`);
  if (gu) ves.push(`le siguen ${gu === 1 ? 'un guardaespaldas' : gu + ' guardaespaldas'} vestidos de negro`);
  if (co > 1) sabes.push(`tiene ${co} vehículos${lu ? ` (${lu} de lujo)` : ''}`);
  if (ca) sabes.push(`tiene ${ca === 1 ? 'una casa' : ca + ' casas'}`);
  if (v.ci) sabes.push('es el dueño del casino');
  if (!ves.length && !sabes.length) return 'De él no se sabe nada: no tiene coche ni casa, parece un chico normal.';
  return (ves.length ? 'Ves que ' + ves.join(' y ') + '. ' : '') + (sabes.length ? 'Por el barrio se sabe que ' + sabes.join(', ') + '.' : '');
}

// Cuánto impresiona lo que se ve de él (0 a 10) y cuánto le importa a cada carácter (mismo orden que CARACTERES).
const GUSTO_FAMA = [0.1, 0, 0.35, 0.2, 0, -0.1];
export function bonoFama(v, c) {
  if (!v || typeof v !== 'object') return 0;
  const n = k => { const x = Number(v[k]); return Number.isInteger(x) && x > 0 ? Math.min(x, 999) : 0; };
  const fama = Math.min(10, Math.min(n('lu'), n('co')) * 2 + n('co') * 0.5 + n('gu') * 0.5 + n('ca') + (v.ci ? 3 : 0));
  return Math.max(-1, Math.min(3, Math.round(fama * (GUSTO_FAMA[c] || 0))));
}

// Lee la respuesta del modelo: texto, cambio de cariño y acción (solo las que valen en ese momento).
export function leerRespuesta(bruto, e) {
  let texto = String(bruto || '');
  const mA = texto.match(/AFECTO\s*:\s*([+-]?\d+)/i), mC = texto.match(/ACCI[OÓ]N\s*:\s*([a-záéíóú]+)/i);
  texto = texto.split(/(AFECTO|ACCI[OÓ]N)\s*:/i)[0].replace(new RegExp('^\\s*' + e.n + '\\s*:\\s*', 'i'), '');
  texto = limpiarFrase(texto.replace(/^["“]|["”]$/g, ''), 240) || '...';
  let afecto = mA ? Math.max(-10, Math.min(10, parseInt(mA[1], 10))) : 0;
  if (afecto > -3) afecto = Math.max(-10, Math.min(10, afecto + bonoFama(e.v, e.c)));   // si no la ha ofendido, cuenta lo que ve de él
  if (e.mj) afecto = Math.max(-10, afecto - 2);                                       // fama de mujeriego: le gusta menos
  let accion = mC ? mC[1].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') : 'nada';
  const regla = ACCIONES[accion];
  if (!regla || !regla.estados.includes(e.s) || (accion === 'bebe' && e.em) || e.a + Math.max(0, afecto) < regla.afecto - 3) accion = 'nada';
  return { texto, afecto, accion };
}

async function hablarChica(request, env, origen) {
  const bruto = await request.text();
  if (bruto.length > MAX_CHICA) return responder({ error: 'demasiado grande' }, 413, origen);
  let e;
  try { e = JSON.parse(bruto); } catch { return responder({ error: 'json' }, 400, origen); }
  const n = limpiarFrase(e && e.n, 20), m = limpiarFrase(e && e.m, 200), a = Number(e && e.a), c = Number(e && e.c);
  const valido = e && ID.test(e.p) && /^[\p{L} ]{2,20}$/u.test(n) && m && Number.isInteger(a) && a >= 0 && a <= 100 &&
    Number.isInteger(c) && c >= 0 && c < CARACTERES.length && ESTADOS[e.s] && Array.isArray(e.h || []);
  if (!valido) return responder({ error: 'datos' }, 400, origen);
  if (!env.AI) return responder({ error: 'sin ia' }, 503, origen);

  const dia = new Date().toISOString().slice(0, 10);
  const uso = await env.DB.prepare(`SELECT COALESCE(SUM(n),0) AS total, COALESCE(SUM(CASE WHEN partida = ?2 THEN n END),0) AS mio FROM chat_uso WHERE dia = ?1`).bind(dia, e.p).first();
  if (uso.mio >= LIMITE_PARTIDA || uso.total >= LIMITE_TOTAL) return responder({ error: 'limite' }, 429, origen);
  await env.DB.batch([
    env.DB.prepare('INSERT INTO chat_uso (dia, partida, n) VALUES (?1, ?2, 1) ON CONFLICT(dia, partida) DO UPDATE SET n = n + 1').bind(dia, e.p),
    env.DB.prepare('DELETE FROM chat_uso WHERE dia < ?1').bind(new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10))
  ]);

  const datos = { n, a, c, s: e.s, l: e.l, r: e.r, v: e.v, hj: e.hj, em: !!e.em, yo: e.yo, mj: !!e.mj };
  const mensajes = [{ role: 'system', content: promptChica(datos) }];
  (e.h || []).slice(-12).forEach(x => {
    const t = limpiarFrase(x && x.t, 240);
    if (t) mensajes.push({ role: x.y ? 'user' : 'assistant', content: t });
  });
  mensajes.push({ role: 'user', content: m });
  let salida;
  try { salida = await env.AI.run(MODELO_CHICA, { messages: mensajes, max_tokens: 160, temperature: 0.8 }); }
  catch { return responder({ error: 'ia' }, 502, origen); }
  return responder(leerRespuesta(salida && salida.response, datos), 200, origen);
}

async function huella(texto) {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
}

async function claveCorrecta(request, env) {
  if (!env.ANALYTICS_KEY) return false;
  const recibida = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  return crypto.subtle.timingSafeEqual(await huella(recibida), await huella(env.ANALYTICS_KEY));
}

async function entregarDatos(request, env, origen) {
  if (!(await claveCorrecta(request, env))) return responder({ error: 'clave' }, 401, origen);
  const { results } = await env.DB
    .prepare('SELECT persona, nombre, juego, inicio, ultimo, segundos FROM sesiones ORDER BY inicio')
    .all();
  return responder({ sesiones: results }, 200, origen);
}

// Buzón de sugerencias de la Ruleta de la Suerte: cualquiera escribe y todos ven las últimas.
const SUGERENCIAS_VER = 50;
const SUGERENCIA_MAX = 300;          // letras por sugerencia
const SUGERENCIAS_DIA = 5;           // por partida y día, para que nadie llene el buzón
const MAX_CUERPO_SUG = 1500;

async function listaSugerencias(env, partida, origen) {
  const { results } = await env.DB
    .prepare('SELECT partida, nombre, texto, fecha FROM sugerencias ORDER BY fecha DESC LIMIT ?1')
    .bind(SUGERENCIAS_VER).all();
  const lista = results.map(r => ({ nombre: r.nombre, texto: r.texto, fecha: r.fecha, yo: r.partida === partida }));
  return responder({ sugerencias: lista }, 200, origen);
}

async function guardarSugerencia(request, env, origen) {
  const cuerpo = await request.text();
  if (cuerpo.length > MAX_CUERPO_SUG) return responder({ error: 'demasiado grande' }, 413, origen);
  let e;
  try { e = JSON.parse(cuerpo); } catch { return responder({ error: 'json' }, 400, origen); }
  const nombre = limpiarNombre(e && e.n);
  const texto = typeof (e && e.t) === 'string' ? e.t.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').replace(/\n{3,}/g, '\n\n').trim() : '';
  const valido = e && ID.test(e.p) && nombre && [...nombre].length <= 16 && texto && [...texto].length <= SUGERENCIA_MAX;
  if (!valido) return responder({ error: 'datos' }, 400, origen);
  const ahora = Date.now();
  const { n } = await env.DB.prepare('SELECT COUNT(*) AS n FROM sugerencias WHERE partida = ?1 AND fecha > ?2')
    .bind(e.p, ahora - 24 * 3600 * 1000).first();
  if (n >= SUGERENCIAS_DIA) return responder({ error: 'limite' }, 429, origen);
  await env.DB.prepare('INSERT INTO sugerencias (partida, nombre, texto, fecha) VALUES (?1, ?2, ?3, ?4)')
    .bind(e.p, nombre, texto, ahora).run();
  return listaSugerencias(env, e.p, origen);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const origen = origenPermitido(request, env);
    if (!origen) return responder({ error: 'origen' }, 403, null);

    if (request.method === 'OPTIONS' && pathname === '/datos') {
      const r = responder(null, 204, origen);
      r.headers.set('Access-Control-Allow-Methods', 'GET');
      r.headers.set('Access-Control-Allow-Headers', 'Authorization');
      r.headers.set('Access-Control-Max-Age', '86400');
      return r;
    }
    if (request.method === 'POST' && pathname === '/evento') return guardarEvento(request, env, origen);
    if (request.method === 'GET' && pathname === '/datos') return entregarDatos(request, env, origen);
    if (request.method === 'POST' && pathname === '/ranking') return guardarRanking(request, env, origen);
    if (request.method === 'POST' && pathname === '/sala') return avisarSala(request, env, origen);
    if (request.method === 'POST' && pathname === '/chica') return hablarChica(request, env, origen);
    if (request.method === 'POST' && pathname === '/sugerencias') return guardarSugerencia(request, env, origen);
    if (request.method === 'GET' && pathname === '/sugerencias') {
      const p = new URL(request.url).searchParams.get('p') || '';
      return listaSugerencias(env, ID.test(p) ? p : null, origen);
    }
    if (request.method === 'GET' && pathname === '/ranking') {
      const p = new URL(request.url).searchParams.get('p') || '';
      return listaRanking(env, ID.test(p) ? p : null, origen);
    }
    return responder({ error: 'no existe' }, 404, origen);
  }
};
