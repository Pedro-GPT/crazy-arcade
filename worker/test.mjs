// Pruebas con el motor real de Workers y una base D1 local en memoria.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Miniflare } from 'miniflare';

const ORIGEN = 'https://pedro-gpt.github.io';
const CLAVE = 'clave-de-prueba';
const URL_BASE = 'http://worker.test';
let mf;

const evento = (cuerpo, origen = ORIGEN) => mf.dispatchFetch(`${URL_BASE}/evento`, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain', Origin: origen },
  body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
});
const datos = (clave = CLAVE) => mf.dispatchFetch(`${URL_BASE}/datos`, {
  headers: { Origin: ORIGEN, Authorization: `Bearer ${clave}` }
});
const sesiones = async () => (await (await datos()).json()).sesiones;
const limpiar = async () => (await mf.getD1Database('DB')).exec('DELETE FROM sesiones');

before(async () => {
  mf = new Miniflare({
    modules: true,
    scriptPath: 'src/index.js',
    compatibilityDate: '2026-07-01',
    d1Databases: ['DB'],
    bindings: { ALLOWED_ORIGINS: ORIGEN, ANALYTICS_KEY: CLAVE }
  });
  const db = await mf.getD1Database('DB');
  const sql = readFileSync('schema.sql', 'utf8').replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
  await db.exec(sql);
});
after(() => mf.dispose());

test('el mismo dispositivo entrando 5 veces cuenta como 1 persona y 5 veces', async () => {
  await limpiar();
  for (let i = 0; i < 5; i++) {
    const r = await evento({ s: `sesion-hermano-${i}`, p: 'persona-hermano', j: 'parabolica', seg: 0 });
    assert.equal(r.status, 204);
  }
  const filas = await sesiones();
  assert.equal(filas.length, 5);
  assert.equal(new Set(filas.map(f => f.persona)).size, 1);
});

test('los avisos de una misma partida no crean visitas nuevas', async () => {
  await limpiar();
  const base = { s: 'sesion-unica-1', p: 'persona-uno', j: 'acero2' };
  await evento({ ...base, seg: 0 });
  await evento({ ...base, seg: 2 });
  await evento({ ...base, seg: 3 });
  const filas = await sesiones();
  assert.equal(filas.length, 1);
  assert.equal(filas[0].segundos, 3);
});

test('los segundos no bajan y no pueden superar el tiempo transcurrido', async () => {
  await limpiar();
  const base = { s: 'sesion-trampa', p: 'persona-uno', j: 'cielo' };
  await evento({ ...base, seg: 0 });
  await evento({ ...base, seg: 4 });
  await evento({ ...base, seg: 1 });
  assert.equal((await sesiones())[0].segundos, 4);
  await evento({ ...base, seg: 99999 });
  assert.ok((await sesiones())[0].segundos <= 6);
});

test('una sesión no puede cambiar de juego ni de persona', async () => {
  await limpiar();
  await evento({ s: 'sesion-fija-1', p: 'persona-uno', j: 'salto', seg: 0 });
  await evento({ s: 'sesion-fija-1', p: 'persona-dos', j: 'salto', seg: 1 });
  await evento({ s: 'sesion-fija-1', p: 'persona-uno', j: 'cielo', seg: 2 });
  const [f] = await sesiones();
  assert.equal(f.persona, 'persona-uno');
  assert.equal(f.juego, 'salto');
  assert.equal(f.segundos, 0);
});

test('se aceptan todos los juegos del portal, también los que se añadan después', async () => {
  await limpiar();
  const html = readFileSync('../index.html', 'utf8');
  const juegos = [...new Set([...html.matchAll(/data-game="([^"]+)"/g)].map(m => m[1])), 'juegonuevo2027'];
  assert.ok(juegos.length >= 15);
  for (const j of juegos) assert.equal((await evento({ s: `sesion-${j}`, p: 'persona-uno', j, seg: 0 })).status, 204, j);
  assert.equal((await sesiones()).length, juegos.length);
});

test('rechaza datos no válidos, otras webs y cuerpos grandes', async () => {
  await limpiar();
  const ok = { s: 'sesion-valida', p: 'persona-uno', j: 'salto', seg: 0 };
  assert.equal((await evento({ ...ok, j: 'No Vale!' })).status, 400);
  assert.equal((await evento({ ...ok, j: 'x'.repeat(25) })).status, 400);
  assert.equal((await evento({ ...ok, s: 'x' })).status, 400);
  assert.equal((await evento({ ...ok, seg: -1 })).status, 400);
  assert.equal((await evento({ ...ok, seg: 1.5 })).status, 400);
  assert.equal((await evento('no es json')).status, 400);
  assert.equal((await evento('null')).status, 400);
  assert.equal((await evento('x'.repeat(301))).status, 413);
  assert.equal((await evento(ok, 'https://otra-web.example')).status, 403);
  assert.equal((await sesiones()).length, 0);
});

test('guarda el nombre, lo limpia y permite cambiarlo', async () => {
  await limpiar();
  await evento({ s: 'sesion-nombre-1', p: 'persona-uno', j: 'salto', seg: 0, n: '  Ana \n María ' });
  await evento({ s: 'sesion-nombre-2', p: 'persona-dos', j: 'salto', seg: 0 });
  await evento({ s: 'sesion-nombre-3', p: 'persona-tres', j: 'salto', seg: 0, n: 'x'.repeat(31) });
  await evento({ s: 'sesion-nombre-1', p: 'persona-uno', j: 'salto', seg: 1 });
  let f = await sesiones();
  assert.deepEqual(f.map(x => x.nombre), ['Ana María', null, null]);
  await evento({ s: 'sesion-nombre-1', p: 'persona-uno', j: 'salto', seg: 2, n: 'Ana' });
  assert.equal((await sesiones())[0].nombre, 'Ana');
});

test('los datos solo se entregan con la clave correcta', async () => {
  assert.equal((await datos('clave-mala')).status, 401);
  const sinClave = await mf.dispatchFetch(`${URL_BASE}/datos`, { headers: { Origin: ORIGEN } });
  assert.equal(sinClave.status, 401);
  const r = await datos();
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), ORIGEN);
});

test('permite al dashboard enviar la clave desde el navegador', async () => {
  const r = await mf.dispatchFetch(`${URL_BASE}/datos`, { method: 'OPTIONS', headers: { Origin: ORIGEN } });
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('Access-Control-Allow-Headers'), 'Authorization');
});

const ranking = (cuerpo, origen = ORIGEN) => mf.dispatchFetch(`${URL_BASE}/ranking`, {
  method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: origen }, body: JSON.stringify(cuerpo)
});
const verRanking = (p = '') => mf.dispatchFetch(`${URL_BASE}/ranking?p=${p}`, { headers: { Origin: ORIGEN } });

test('ranking: partidas distintas se ordenan por patrimonio y cada una ve la suya', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM ranking');
  assert.equal((await ranking({ p: 'partida-pedro-1', n: 'Pedro', v: 1e18 })).status, 200);
  const r = await (await ranking({ p: 'partida-otro-22', n: 'Hermano', v: 1e21 })).json();
  assert.deepEqual(r.ranking.map(x => x.nombre), ['Hermano', 'Pedro']);
  const mia = await (await verRanking('partida-pedro-1')).json();
  assert.deepEqual(mia.ranking.map(x => x.yo), [false, true]);
});

test('ranking: una partida tiene una sola fila y se queda su mejor marca', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM ranking');
  await ranking({ p: 'partida-pedro-1', n: 'Pedro', v: 5000 });
  await ranking({ p: 'partida-pedro-1', n: 'Pedro', v: 100 });
  const r = await (await ranking({ p: 'partida-pedro-1', n: 'Perico', v: 9000 })).json();
  assert.equal(r.ranking.length, 1);
  assert.equal(r.ranking[0].patrimonio, 9000);
  assert.equal(r.ranking[0].nombre, 'Perico');
});

test('ranking: rechaza datos malos y otros orígenes', async () => {
  assert.equal((await ranking({ p: 'x', n: 'Pedro', v: 1 })).status, 400);
  assert.equal((await ranking({ p: 'partida-pedro-1', n: '', v: 1 })).status, 400);
  assert.equal((await ranking({ p: 'partida-pedro-1', n: 'Pedro', v: -5 })).status, 400);
  assert.equal((await ranking({ p: 'partida-pedro-1', n: 'Pedro', v: 1 }, 'https://malo.example')).status, 403);
});

const sala = (cuerpo, origen = ORIGEN) => mf.dispatchFetch(`${URL_BASE}/sala`, {
  method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: origen }, body: JSON.stringify(cuerpo)
});

test('sala online: cada uno ve a los de su código, ordenados por dinero', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM salas');
  await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: 'Pedro', v: 500, ci: 'Montecarlo' });
  await sala({ c: 'abcd1', p: 'partida-hermano', n: 'Hermano', v: 9000, ci: 'Macao' });
  await sala({ c: 'OTRA1', p: 'partida-extrano', n: 'Otro', v: 1e9, ci: '' });
  const r = await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: 'Pedro', v: 700, ci: 'Montecarlo' });
  assert.equal(r.status, 200);
  const { jugadores } = await r.json();
  assert.deepEqual(jugadores.map(j => [j.nombre, j.dinero, j.yo, j.activo]), [['Hermano', 9000, false, true], ['Pedro', 700, true, true]]);
});

test('sala online: salir te quita de la lista; datos malos y otros orígenes no entran', async () => {
  await sala({ c: 'ABCD1', p: 'partida-hermano', salir: 1 });
  const { jugadores } = await (await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: 'Pedro', v: 1 })).json();
  assert.deepEqual(jugadores.map(j => j.nombre), ['Pedro']);
  assert.equal((await sala({ c: 'A', p: 'partida-pedro-1', n: 'Pedro', v: 1 })).status, 400);
  assert.equal((await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: '', v: 1 })).status, 400);
  assert.equal((await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: 'Pedro', v: -5 })).status, 400);
  assert.equal((await sala({ c: 'ABCD1', p: 'partida-pedro-1', n: 'Pedro', v: 1 }, 'https://malo.example')).status, 403);
});

test('sala online: como mucho 10 jugadores activos', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM salas');
  for (let i = 0; i < 10; i++) assert.equal((await sala({ c: 'LLENA', p: `partida-num-${i}`, n: 'J' + i, v: i })).status, 200);
  assert.equal((await sala({ c: 'LLENA', p: 'partida-num-10', n: 'J10', v: 1 })).status, 409);
  assert.equal((await sala({ c: 'LLENA', p: 'partida-num-3', n: 'J3', v: 99 })).status, 200);   // los que ya están sí siguen
});

// --- Chicas (IA) ---
import { leerRespuesta, describirFama, bonoFama, promptChica } from './src/index.js';
const chica = (cuerpo) => mf.dispatchFetch(`${URL_BASE}/chica`, {
  method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: ORIGEN }, body: JSON.stringify(cuerpo)
});
const BUENA = { p: 'partida-prueba-1', n: 'Laura', m: 'Hola, ¿cómo te llamas?', a: 10, c: 0, s: 'desconocida', l: 'calle', h: [] };

test('chica: datos malos se rechazan y sin IA responde 503', async () => {
  assert.equal((await chica({ ...BUENA, n: 'L<script>' })).status, 400);
  assert.equal((await chica({ ...BUENA, a: 500 })).status, 400);
  assert.equal((await chica({ ...BUENA, s: 'jefa' })).status, 400);
  assert.equal((await chica({ ...BUENA, m: '' })).status, 400);
  assert.equal((await chica(BUENA)).status, 503);
});

test('chica: se lee la respuesta y solo valen las acciones permitidas', () => {
  const e = { n: 'Laura', s: 'desconocida', a: 20 };
  let r = leerRespuesta('Laura: ¡Qué gracioso eres! Toma mi número.\nAFECTO: 7\nACCION: numero', e);
  assert.deepEqual(r, { texto: '¡Qué gracioso eres! Toma mi número.', afecto: 7, accion: 'numero' });
  r = leerRespuesta('Vale.\nAFECTO: 3\nACCIÓN: boda', e);            // no se puede casar con una desconocida
  assert.equal(r.accion, 'nada');
  r = leerRespuesta('Hmm.\nAFECTO: 40\nACCION: nada', e);             // el cariño se limita a ±10
  assert.equal(r.afecto, 10);
  r = leerRespuesta('No te lo doy tan fácil. AFECTO: 5 ACCION: nada', e);
  assert.deepEqual(r, { texto: 'No te lo doy tan fácil.', afecto: 5, accion: 'nada' });
  r = leerRespuesta('', e);
  assert.equal(r.texto, '...');
});

test('chica: lo que se sabe de él (sin dinero)', () => {
  assert.match(describirFama(null), /chico normal/);
  assert.match(describirFama({}), /chico normal/);
  const f = describirFama({ co: 3, lu: 2, me: 'Ferrari F8', gu: 4, ca: 1, ci: 1 });
  assert.match(f, /aparcado aquí al lado su Ferrari F8/); assert.match(f, /3 vehículos \(2 de lujo\)/);
  assert.match(f, /una casa/); assert.match(f, /4 guardaespaldas/); assert.match(f, /dueño del casino/);
  assert.equal(describirFama({ co: 2, lu: 9 }).includes('2 de lujo'), true);   // no más de lujo que vehículos
  assert.equal(describirFama({ co: -5, gu: 'x' }).includes('chico normal'), true);
});

test('chica: lo que se ve de él le gusta más o menos según su carácter', () => {
  const rico = { co: 3, lu: 3, me: 'Ferrari F8', gu: 4, ca: 2, ci: 1 };
  assert.equal(bonoFama(rico, 2), 3);       // ambiciosa: mucho
  assert.equal(bonoFama(rico, 1), 0);       // romántica: le da igual
  assert.equal(bonoFama(rico, 5), -1);      // sarcástica: le parece presumido
  assert.equal(bonoFama(null, 2), 0);
  const e = { n: 'Carmen', s: 'desconocida', a: 10, c: 2, v: rico };
  assert.equal(leerRespuesta('Hola. AFECTO: 2 ACCION: nada', e).afecto, 5);
  assert.equal(leerRespuesta('¡Grosero! AFECTO: -8 ACCION: nada', e).afecto, -8);   // si la ofendes, no cuenta
});

test('chica: bebé solo casados y sin estar ya embarazada', () => {
  const casada = { n: 'Laura', s: 'esposa', a: 80, c: 0 };
  assert.equal(leerRespuesta('¡Sí! AFECTO: 3 ACCION: bebe', casada).accion, 'bebe');
  assert.equal(leerRespuesta('¡Sí! AFECTO: 3 ACCION: bebe', { ...casada, em: true }).accion, 'nada');
  assert.equal(leerRespuesta('¡Sí! AFECTO: 3 ACCION: bebe', { ...casada, s: 'novia' }).accion, 'nada');
  assert.equal(leerRespuesta('Vale. AFECTO: 0 ACCION: bebe', { ...casada, a: 40 }).accion, 'nada');
});

test('chica: la fama de mujeriego resta cariño', () => {
  const e = { n: 'Lucía', s: 'conocida', a: 40, c: 1 };
  assert.equal(leerRespuesta('Hola. AFECTO: 3 ACCION: nada', e).afecto, 3);
  assert.equal(leerRespuesta('Hola. AFECTO: 3 ACCION: nada', { ...e, mj: true }).afecto, 1);
});

test('chica: si él la llama al móvil, sabe que es una llamada', () => {
  const e = { n: 'Lucía', s: 'conocida', a: 40, c: 1 };
  assert.match(promptChica({ ...e, l: 'movil' }), /teléfono/);
  assert.match(promptChica({ ...e, l: 'calle' }), /en la calle del barrio/);
});

const sugerir = (cuerpo, origen = ORIGEN) => mf.dispatchFetch(`${URL_BASE}/sugerencias`, {
  method: 'POST', headers: { 'Content-Type': 'text/plain', Origin: origen },
  body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
});

test('sugerencias: todos ven las de todos, las nuevas primero, y cada uno sabe cuáles son suyas', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM sugerencias');
  assert.equal((await sugerir({ p: 'partida-pedro-1', n: 'Pedro', t: 'Más ruletas' })).status, 200);
  const r = await (await sugerir({ p: 'partida-otro-22', n: 'Ana', t: 'Un acuario' })).json();
  assert.deepEqual(r.sugerencias.map(x => x.texto), ['Un acuario', 'Más ruletas']);
  const v = await (await mf.dispatchFetch(`${URL_BASE}/sugerencias?p=partida-pedro-1`, { headers: { Origin: ORIGEN } })).json();
  assert.deepEqual(v.sugerencias.map(x => x.yo), [false, true]);
});

test('sugerencias: como mucho 5 al día por partida y rechaza datos malos', async () => {
  await (await mf.getD1Database('DB')).exec('DELETE FROM sugerencias');
  for (let i = 0; i < 5; i++) assert.equal((await sugerir({ p: 'partida-pedro-1', n: 'Pedro', t: 'Idea ' + i })).status, 200);
  assert.equal((await sugerir({ p: 'partida-pedro-1', n: 'Pedro', t: 'Otra' })).status, 429);
  assert.equal((await sugerir({ p: 'partida-pedro-1', n: 'Pedro', t: '' })).status, 400);
  assert.equal((await sugerir({ p: 'partida-pedro-2', n: 'Pedro', t: 'x'.repeat(301) })).status, 400);
  assert.equal((await sugerir({ p: 'x', n: 'Pedro', t: 'Hola' })).status, 400);
  assert.equal((await sugerir({ p: 'partida-pedro-3', n: 'Pedro', t: 'Hola' }, 'https://malo.example')).status, 403);
});
