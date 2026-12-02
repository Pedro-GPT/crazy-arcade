// Cala Negra · modo historia: las cuentas (días, fases, túnel, rondas del guardia, finales). Sin Three.js.
// La parte que se ve y se juega está en historiaJuego.js; los capítulos, en missions/historia/*.json.
export const X = 2100; // la cárcel está en x = 2100 (scenes/decorados.js)
export const FASES = [
  { id: 'patio', nombre: 'Mañana · patio', seg: 150 },
  { id: 'tarde', nombre: 'Tarde · taller y comedor', seg: 110 },
  { id: 'noche', nombre: 'Noche · celda', seg: 160 },
];
export const DIAS = 10; // si llegas al final del día 10 sin fugarte, cumples la condena
// Túnel: % por segundo excavando según lo que uses; el guardia pasa por el pasillo cada "periodo" s
export const TUNEL = { ritmo: { cuchara: 1.1, pala: 2.4 }, guardia: { periodo: 32, cruce: 12, oye: 9, pasos: 20 }, pillado: 25, maxPillado: 3, flaco: 30 };
// Capítulos de la historia: día → fase → misión (missions/historia/<id>.json)
export const CAPITULOS = {
  1: { patio: 'h1_llegada' }, 2: { patio: 'h2_deuda' }, 3: { tarde: 'h3_armas', noche: 'h3_alcaide' }, 4: { patio: 'h4_registro' }, 5: { noche: 'h5_plan' },
  6: { patio: 'h6_camion', tarde: 'h6_caza' }, 7: { noche: 'h7_bestia' }, 8: { patio: 'h8_motin' }, 9: { noche: 'h9_ogro' },
};
// El ring del Alcaide (en el patio) y sus luchadores: vida y fuerza (multiplica el daño de sus golpes)
export const RING = [X + 2, 19];
export const LUCHADORES = { martillo: { nombre: 'El Martillo', vida: 150, fuerza: 1.25 }, bestia: { nombre: 'La Bestia', vida: 190, fuerza: 1.45 }, ogro: { nombre: 'El Ogro', vida: 240, fuerza: 1.65 } };
// Sitios (coordenadas de la cárcel, x ya sumada)
export const SITIO = {
  celda: [X - 3, -19], cama: [X - 4.6, -21.8], hoyo: [X - 1.2, -23], puerta: [X - 3, -15.2],
  celdaMin: [X - 5.8, -23.6], celdaMax: [X - .2, -15.7],
};
// Materiales que aparecen cada día: [material, x, z]
export const MATERIAL_SITIOS = [['cuchara', X + 24, 12], ['cinta', X - 22, 15], ['palo', X - 10, -12.5], ['piedra', X + 6, 14], ['metal', X - 24, 2.5], ['sabana', X - 4.6, -22.6], ['cinta', X + 20, 16], ['piedra', X - 14, 20]];
export const FINALES = {
  juntos: 'Saliste por el túnel con el Flaco. Al amanecer, dos sombras cruzaban el monte hacia el mar.',
  solo: 'Saliste solo por el túnel. Nadie en Cala Negra volvió a pronunciar tu nombre.',
  camion: 'Saliste escondido entre sábanas sucias en el camión de la lavandería. La banda cobrará el favor algún día.',
  condena: 'Cumpliste la condena. Al salir, la ciudad seguía allí, esperándote.',
  traslado: 'Te pillaron excavando demasiadas veces. Te trasladaron a una prisión de máxima seguridad.',
  motin: 'En pleno motín, mientras las bandas se mataban en el patio, saliste por el portón que nadie vigilaba.',
  revolucion: 'La revolución triunfó: los presos tomaron Cala Negra y saliste por el portón con una pistola en la mano.',
  alcaide: 'El Alcaide cumplió su palabra: saliste por la puerta de atrás. Ahora peleas para él en sótanos de toda la costa.',
};
export function nuevoEstado() { return { dia: 1, fase: 0, t: 0, tunel: 0, pillado: 0, banda: null, final: null, hechos: {} }; }
export const fase = (e) => FASES[e.fase];
export const queda = (e) => Math.max(0, fase(e).seg - e.t);
// Avanza el reloj. Devuelve 'fase' si cambia de fase, 'dia' si empieza un día nuevo, 'condena' si se acaba la condena
export function avanza(e, dt) {
  e.t += dt; if (e.t < fase(e).seg) return null;
  return siguienteFase(e);
}
export function siguienteFase(e) {
  e.t = 0; e.fase++;
  if (e.fase < FASES.length) return 'fase';
  e.fase = 0; e.dia++; if (e.dia > DIAS) { e.final = 'condena'; return 'condena'; }
  return 'dia';
}
// Excavar. herramienta: 'pala' | 'cuchara' | null. Devuelve el % del túnel
export function cava(e, dt, herramienta) { if (!herramienta) return e.tunel; e.tunel = Math.min(100, e.tunel + TUNEL.ritmo[herramienta] * dt); return e.tunel; }
export function pillado(e) { e.pillado++; e.tunel = Math.max(0, e.tunel - TUNEL.pillado); if (e.pillado >= TUNEL.maxPillado) e.final = 'traslado'; return e.final; }
// Dónde está el guardia de la ronda nocturna (x) en el instante t de la noche; null si no está en el pasillo
export function guardiaEn(t) { const g = TUNEL.guardia, k = (t % g.periodo) / g.cruce; return k > 1 ? null : X - 26 + 52 * k; }
// ¿Te oye el guardia excavando? (está en el pasillo cerca de tu celda)
export function teOye(t) { const x = guardiaEn(t); return x != null && Math.abs(x - SITIO.celda[0]) < TUNEL.guardia.oye; }
export function seAcerca(t) { const x = guardiaEn(t); return x != null && Math.abs(x - SITIO.celda[0]) < TUNEL.guardia.pasos; }
// Con qué excavas: la pala es mejor; si no, una cuchara (material)
export const herramienta = (inv) => (inv.herramientas || []).includes('pala') ? 'pala' : (inv.materiales?.cuchara || 0) > 0 ? 'cuchara' : null;
// Final de la fuga por el túnel
export const finalTunel = (marcas) => marcas.h_juntos ? 'juntos' : 'solo';
