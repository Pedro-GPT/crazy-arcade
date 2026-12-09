// Tiendas: catálogo, precios y compras. Sin Three.js.
import { condena } from './partida.js';
import { BOLSA, MAX_BOTIN } from './robo.js';
import { CARNET } from './carnet.js';
import { valorBotin } from './robo.js';
// dano/cabeza: vida que quita; cad: segundos entre disparos; cap: cargador; auto: dispara manteniendo el botón; disp: dispersión
// perdigones: balas por disparo (escopeta); zoom: campo de visión al apuntar; negro: solo en el mercado negro
export const ARMAS = {
  pistola: { nombre: 'Pistola', cap: 12, dano: 34, cabeza: 75, cad: .22, retro: 1, disp: 0, precio: 0 },
  pesada: { nombre: 'Pistola pesada', cap: 8, dano: 58, cabeza: 120, cad: .42, retro: 2, disp: 0, precio: 900, texto: 'Pega fuerte, dispara despacio' },
  subfusil: { nombre: 'Subfusil', cap: 30, dano: 21, cabeza: 45, cad: .085, retro: .5, disp: .012, auto: true, precio: 1500, texto: 'Automático; menos preciso' },
  escopeta: { nombre: 'Escopeta', cap: 6, dano: 15, cabeza: 26, cad: .85, retro: 3, disp: .055, perdigones: 8, precio: 2200, negro: true, texto: 'Ocho perdigones; demoledora de cerca' },
  fusil: { nombre: 'Fusil de asalto', cap: 30, dano: 32, cabeza: 80, cad: .11, retro: .9, disp: .007, auto: true, precio: 3800, negro: true, texto: 'Automático y preciso' },
  // Armas blancas: clic izquierdo para golpear (alcance en m). Las fabricadas no se venden
  punos: { nombre: 'Puños', blanca: true, cap: 0, dano: 10, cabeza: 10, cad: .55, alcance: 1.4, precio: 0, fabricada: true },
  navaja: { nombre: 'Navaja', blanca: true, cap: 0, dano: 30, cabeza: 30, cad: .6, alcance: 1.45, sangra: [20, 55], precio: 150, negro: true, texto: 'Arma blanca · Q para cambiar a armas blancas' },
  pincho: { nombre: 'Pincho', blanca: true, cap: 0, dano: 36, cabeza: 36, cad: .7, alcance: 1.5, sangra: [45, 100], precio: 0, fabricada: true },
  porra: { nombre: 'Porra', blanca: true, cap: 0, dano: 55, cabeza: 55, cad: 1, alcance: 1.8, precio: 0, fabricada: true },
  rifle: { nombre: 'Rifle de precisión', cap: 5, dano: 110, cabeza: 300, cad: 1.3, retro: 4, disp: 0, zoom: 18, precio: 5200, negro: true, texto: 'Mira telescópica; un disparo basta' },
};
export const PAQUETES = { lote: 10, precio: 350, max: 40 }; // mercancía para vender en la calle
export const TABACO = { cajetilla: 20, precio: 5, max: 60 };
// acel/max/giro multiplican la física del coche (systems/fisicaCoche.js)
export const COCHES = {
  utilitario: { nombre: 'Utilitario', precio: 700, color: 0xc9c5bb, acel: 1.1, max: 1, giro: 1.05, alto: 1, texto: 'Algo mejor que uno de la calle' },
  berlina: { nombre: 'Berlina', precio: 1600, color: 0x16191d, acel: 1.3, max: 1.12, giro: 1.05, alto: .98, texto: 'Rápida y discreta' },
  deportivo: { nombre: 'Deportivo', precio: 3500, color: 0xa81f1a, acel: 1.65, max: 1.28, giro: 1.15, alto: .9, texto: 'El que más corre' },
};
export const PRENDAS = ['Ropa de siempre', 'Granate', 'Azul', 'Verde', 'Gris oscuro', 'Arena'];
export const PRECIO_ROPA = 60;
export const TIENDAS = { armas: 'Armería', coches: 'Concesionario', ropa: 'Ropa', abogado: 'Abogado', negro: 'Mercado negro', estanco: 'Estanco', autoescuela: 'Autoescuela' };

// Lo que se ofrece ahora. j: {dinero, inv, armaId, ropa, reserva, chaleco}; historial: delitos pendientes
// accion: 'comprar' | 'usar' (ya es tuyo) | 'puesto' (no hay nada que hacer)
export function catalogo(tipo, j, historial = {}) {
  const l = [], pon = (id, nombre, texto, precio, accion = 'comprar') => l.push({ id, nombre, texto, precio, accion, puede: accion === 'usar' || accion === 'examen' || (accion === 'comprar' && j.dinero >= precio) });
  if (tipo === 'armas' || tipo === 'negro') {
    for (const k in ARMAS) { const a = ARMAS[k]; if (a.fabricada || !a.negro !== (tipo === 'armas')) continue; const mia = j.inv.armas.includes(k); pon(k, a.nombre, a.blanca ? a.texto : `${a.texto || 'La de siempre'} · cargador de ${a.cap}`, mia ? 0 : a.precio, !mia ? 'comprar' : j.armaId === k ? 'puesto' : 'usar'); }
    pon('balas', 'Munición (+24)', `Llevas ${j.reserva} de reserva`, 40);
    if (tipo === 'negro') { const b = j.inv.botin || []; l.push({ id: 'botin', nombre: 'Vender lo robado', texto: b.length ? b.map(o => o.nombre.replace(/^(el|la) /, '')).join(', ') : 'No llevas nada robado', precio: valorBotin(b), accion: 'vender', puede: b.length > 0 });
      pon('bolsa', 'Bolsa de deporte', `Para robar en casas: caben ${BOLSA.cabe} objetos en vez de ${MAX_BOTIN}`, BOLSA.precio, j.inv.bolsa ? 'puesto' : 'comprar');
      const n = j.inv.paquetes || 0; pon('paquetes', `Mercancía (${PAQUETES.lote} paquetes)`, n ? `Llevas ${n}. Véndelos a la gente por la calle` : 'Para vender a la gente por la calle', PAQUETES.precio, n + PAQUETES.lote > PAQUETES.max ? 'puesto' : 'comprar'); return l; }
    pon('chaleco', 'Chaleco antibalas', j.chaleco ? `Te queda un ${Math.round(j.chaleco)} %` : 'Para más de la mitad de cada bala', 300, j.chaleco >= 100 ? 'puesto' : 'comprar');
    pon('silenciador', 'Silenciador', 'Los disparos se oyen a 14 m en vez de a 45', 500, j.inv.silenciador ? 'puesto' : 'comprar');
  } else if (tipo === 'coches') for (const k in COCHES) { const c = COCHES[k], mio = j.inv.coches.includes(k); pon(k, c.nombre, c.texto + (mio ? ' · te lo sacan a la puerta' : ''), mio ? 0 : c.precio, mio ? 'usar' : 'comprar'); }
  else if (tipo === 'estanco') { const n = j.inv.tabaco || 0; pon('tabaco', `Cajetilla de tabaco (${TABACO.cajetilla})`, n ? `Te quedan ${n} cigarrillos · T: fumar` : 'T: fumar', TABACO.precio, n + TABACO.cajetilla > TABACO.max ? 'puesto' : 'comprar'); }
  else if (tipo === 'autoescuela') { const p = j.puntos ?? CARNET.inicial;
    if (p > 0) pon('curso', `Curso de recuperación (+${CARNET.curso.puntos} puntos)`, `Tienes ${p} de ${CARNET.max} · examen de 3 preguntas`, 0, p >= CARNET.max ? 'puesto' : 'examen');
    else pon('nuevo', 'Volver a sacarte el carnet', `Te lo retiraron. Examen de 3 preguntas: sales con ${CARNET.nuevo.puntos} puntos`, 0, 'examen'); }
  else if (tipo === 'ropa') PRENDAS.forEach((n, k) => { const mia = j.inv.ropas.includes(k); pon(k, n, k ? 'Si no te ven cambiarte, despista' : 'La tuya', mia ? 0 : PRECIO_ROPA, j.ropa === k ? 'puesto' : mia ? 'usar' : 'comprar'); });
  else if (tipo === 'abogado') {
    pon('iguala', 'Contratarlo por adelantado', 'La próxima condena te la rebaja sin cobrarte y no pierdes nada', 600, j.inv.abogado ? 'puesto' : 'comprar');
    const c = condena(historial), hay = c.lista.length > 0; pon('expediente', 'Cerrar el expediente', hay ? `${c.lista.length} delito${c.lista.length > 1 ? 's' : ''} pendiente${c.lista.length > 1 ? 's' : ''}` : 'No tienes nada pendiente', hay ? Math.round(c.abogado * .6 / 10) * 10 : 0, hay ? 'comprar' : 'puesto');
  }
  return l;
}
// Compra o usa. Cambia j (dinero, inventario) y devuelve {ok, msg, efecto} — el efecto lo aplica main.js
export function compra(tipo, id, j, historial = {}) {
  const a = catalogo(tipo, j, historial).find(q => q.id === id); if (!a) return { ok: false, msg: 'No existe' };
  if (a.accion === 'puesto') return { ok: false, msg: 'Ya lo tienes' }; if (!a.puede) return { ok: false, msg: 'No te llega el dinero' };
  if (a.accion === 'vender') { if (!a.puede) return { ok: false, msg: 'No llevas nada que vender' }; j.dinero += a.precio; j.inv.botin = []; return { ok: true, msg: `Vendido por ${a.precio} €` }; }
  if (a.accion === 'comprar') j.dinero -= a.precio;
  if (tipo === 'autoescuela') { j.puntos = id === 'nuevo' ? CARNET.nuevo.puntos : Math.min(CARNET.max, (j.puntos ?? 0) + CARNET.curso.puntos); return { ok: true, msg: `Carnet con ${j.puntos} puntos` }; }
  if (tipo === 'estanco') { j.inv.tabaco = (j.inv.tabaco || 0) + TABACO.cajetilla; return { ok: true, msg: 'Cajetilla comprada. T: fumar' }; }
  if (tipo === 'armas' || tipo === 'negro') {
    if (id === 'bolsa') { j.inv.bolsa = true; return { ok: true, msg: `Bolsa de deporte a la espalda: caben ${BOLSA.cabe} objetos` }; }
    if (id === 'paquetes') { j.inv.paquetes = (j.inv.paquetes || 0) + PAQUETES.lote; return { ok: true, msg: 'Mercancía en la mochila' }; }
    if (id === 'balas') { j.reserva += 24; return { ok: true, msg: 'Munición comprada' }; }
    if (id === 'chaleco') { j.chaleco = 100; return { ok: true, msg: 'Chaleco puesto' }; }
    if (id === 'silenciador') { j.inv.silenciador = true; return { ok: true, msg: 'Silenciador montado' }; }
    if (!j.inv.armas.includes(id)) { j.inv.armas.push(id); j.cargas[id] = ARMAS[id].cap; } return { ok: true, msg: a.nombre + ' en la mano', efecto: { arma: id } };
  }
  if (tipo === 'coches') { if (!j.inv.coches.includes(id)) j.inv.coches.push(id); return { ok: true, msg: a.nombre + ' en la puerta', efecto: { coche: id } }; }
  if (tipo === 'ropa') { if (!j.inv.ropas.includes(id)) j.inv.ropas.push(id); return { ok: true, msg: 'Ropa cambiada', efecto: { ropa: id } }; }
  if (id === 'iguala') { j.inv.abogado = true; return { ok: true, msg: 'El abogado está avisado' }; }
  return { ok: true, msg: 'Expediente cerrado', efecto: { expediente: true } };
}
