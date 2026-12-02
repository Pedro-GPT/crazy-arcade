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
    if (request.method === 'GET' && pathname === '/ranking') {
      const p = new URL(request.url).searchParams.get('p') || '';
      return listaRanking(env, ID.test(p) ? p : null, origen);
    }
    return responder({ error: 'no existe' }, 404, origen);
  }
};
