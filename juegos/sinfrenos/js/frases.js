// FRASES AL MORIR: las escribió Pedro. Una lista por cada forma de morir, y unas pocas que valen para cualquiera.
(function (G) {
'use strict';
const POR_MOTIVO = {
  furgon: [
    'Furgón 1, tú 0',
    'Te quedaste más plano que un sello de correos.',
    'Acabaste convertido en el nuevo adorno de su parachoques.',
    'Hoy el envío urgente eras tú, directo al desguace.',
    'Era gigante, gris y no se movía... ¿de verdad no lo viste?',
    'Qué valiente, enfrentarte a un camión con un coche de juguete.',
    'Bonito intento de pasar por debajo.',
    'Entre toda la rampa vacía, fuiste a darle justo al bulto más grande.',
    'Menos mal que el furgón venía de frente; llega a esconderse y no lo ves ni mañana.',
  ],
  explosion: [
    'Bidón rojo: mala idea',
    'Ahora estás en todas partes a la vez.',
    'Al menos no sufriste... mucho rato.',
    'Ese ruido no era el tubo de escape.',
    'Te fuiste por todo lo alto... literalmente.',
    'Saltaste por los aires sin necesidad de rampa.',
    'Tu vehículo ahora es un puzle de mil piezas sueltas.',
    '¡Bum! Así de rápido se resume tu talento al volante.',
    'Por lo menos los fuegos artificiales de tu derrota han quedado bonitos.',
    '¿Viste algo a punto de explotar y dijiste «voy a acercarme a ver qué pasa»?',
    'Un final explosivo para una conducción bastante olvidable.',
    'No hacía falta que te esforzaras tanto en destruir el coche de golpe.',
    'Si el objetivo era desintegrarse en tiempo récord, has batido todos los registros.',
    'Qué espectáculo tan emocionante para durar tan poco en la pista.',
    'Tranquilo, que las piezas que quedan enteras caben en una bolsa de la compra.',
    '¿Y si para saltar usas el espacio y no el explosivo?',
  ],
  escombro: [      // los montones de escombros en llamas
    'El hormigón gana siempre',
    'Esquivar piedras es básico; hacerlo cuando arden, obligatorio.',
    'Un trozo de carretera ardiente acabó con tu racha.',
    'De coche deportivo a cenicero con ruedas.',
    'Tu coche no está homologado para hacer de parrilla.',
    'Eres tan malo que hasta una piedra quieta te gana.',
    '¿Te dio envidia ver una piedra en llamas y quisiste imitarla?',
    'Ni siquiera se movía y aun así te ha ganado el duelo.',
  ],
  farola: [
    'Farolazo',
    'Se te apagaron las luces de golpe.',
    'Buen golpe, pero la farola ni se ha inmutado.',
    'Necesitabas luz en el camino, no encima del parabrisas.',
    'Chocaste contra la única luz que quedaba encendida.',
    'La farola llevaba horas caída esperando a alguien tan despistado como tú.',
    'No hacía falta que comprobaras si el poste era de metal.',
    'A ver si en la próxima bajada enciendes tú las luces, porque vaya tela.',
    'Te ha vencido un palo de metal que ni siquiera estaba de pie.',
  ],
  coche: [
    'Empotrado en un coche',
    'Aparcó fatal, pero tú chocaste aún peor.',
    'Dos coches ardiendo hacen el doble de chatarra.',
    '¿No viste las llamas o querías calentar el motor?',
    'Chocar contra una hoguera con ruedas tiene estas cosas.',
    'Quedarse a mirar el incendio nunca fue buena idea.',
    'Ahora hay dos chatarras humeantes bloqueando el carril.',
    'Estaba quieto, echando humo y en llamas... más pistas no te podía dar.',
    '¿Viste un accidente y pensaste «yo también quiero salir en la foto»?',
    'Entre esquivar y empotrarte contra un incendio, elegiste la opción más brillante.',
    'Ese coche ya había perdido la partida y tú decidiste empatar con él.',
    'Si querías aparcar en doble fila, ese no era el sitio más fresco.',
  ],
  muro: [
    'Contra la pared',
    'No hay atajo atravesando el muro.',
    'La rampa seguía, pero tú decidiste aparcar en vertical.',
    'La pared sigue intacta; tu coche, en piezas.',
    'Frenar con el morro contra la pared no suele funcionar.',
    'La pared lleva ahí desde que se diseñó el juego, pero tú vas y te sorprendes.',
    'Girar hacia la pista en lugar de hacia el muro suele funcionar mejor.',
    'Ese muro no se ha movido en toda la partida, ¿cuál es tu excusa?',
    'Qué forma tan rápida de comprobar si funcionan los airbags.',
  ],
  grieta: [
    'Te tragó la grieta',
    'Te tragó la carretera, literalmente.',
    'Caíste en el hueco y ahí se quedó tu récord.',
    'Vaya, parece que hoy no tocaba mirar por dónde pisabas.',
    '¿Pensabas que tu coche sabía volar o simplemente querías explorar el subsuelo?',
    'Te ha tragado la tierra... literalmente, por despistado.',
    'Buen viaje al fondo del abismo, avisa cuando llegues.',
    'La grieta era grande, pero tu falta de atención ha sido todavía mayor.',
    '¿Te aburrías arriba en la partida y decidiste bajar a ver qué había debajo?',
  ],
  hormigon: [      // la fila de barreras roja y blanca
    'El hormigón gana siempre',
    'El cinturón de seguridad no te ha salvado de esto.',
    'Tu coche se dobló como un acordeón contra el bloque.',
    'Dejaste la marca de tu matrícula grabada en el cemento y este te dejó sin nada.',
    'El bloque sigue en su sitio; tu motor, en el asiento trasero.',
    '¿De verdad pensabas que el hormigón se iba a apartar por educación?',
    'Con esa puntería, mejor dedícate a los coches de choque.',
    'Qué precisión la tuya: ni un centímetro a la izquierda ni a la derecha, justo al centro.',
    'El premio al peor conductor del día ya tiene dueño y matrícula.',
    'No te preocupes, el bloque de hormigón está perfectamente, gracias por preguntar.',
    'Girar el volante antes de chocar suele dar mejores resultados, pruébalo.',
  ],
  fuego: [
    'Quisiste jugar con fuego y acabaste… en fin.',
    'Tu tubo de escape ya no es lo único que echa humo.',
    '¿En serio viste una hoguera gigante y pensaste «por ahí quepo»?',
    'Te han faltado manos para girar y te ha sobrado fuego para arder.',
    'Tranquilo, el olor a coche quemado le da un toque muy tuyo a la pista.',
    'No sabía que estabas jugando en modo barbacoa.',
    'Si querías broncearte, había formas mucho más baratas.',
    'El volante sirve para girar, por si no te habías dado cuenta.',
    'Tu nivel de conducción es tan malo que hasta el coche prefirió prenderse fuego.',
    'Te has quemado más rápido que tu dignidad en esta partida.',
  ],
  bus: [
    'Si la misión era estamparse contra el vehículo más grande de la rampa, ¡prueba superada!',
    'Mide doce metros, pesa quince toneladas y ni siquiera se movía... ¿Tan malo eres?',
    'No hacía falta que compraras billete para subirte por la ventana.',
    'El conductor del autobús ni estaba dentro y ya conduce mejor que tú.',
    '¿Pensabas que si ibas muy rápido podías pasarle por debajo?',
    'Llevaba ahí aparcado desde antes de que empezaras la partida, tiempo de sobra para verlo.',
    'Has convertido tu coche en el nuevo maletero trasero del autobús.',
    '¿De verdad esperabas que el autobús arrancara y se quitara para dejarte pasar?',
    'Ni queriendo se puede chocar uno contra esto… ¿Necesitas un nivel en modo super ultra mega fácil o, peor aún, uno que se pueda pasar Yoel?',
    'Tienes que revisarte la vista si no ves un transporte escolar parado en mitad de la bajada.',
  ],
  volcado: ['Panza arriba'],
  zombis: ['Te han pillado los zombis'],
};
// solo sale después de haber muerto 3 veces contra la pared
const MURO_TERCA = 'No hay ningún pasadizo secreto detrás de esa pared, deja de intentarlo.';
// valen para cualquier muerte
const SUELTAS = [
  'He probado a no moverme y he acabado haciendo el doble que tú.',
  'Has conseguido hacerme llorar, y solo soy un código…',
  'Juegas con las mismas ganas con las que te hicieron: -π^π',
  'No es por nada, pero deja de enseñarme lo que es un desperdicio humano.',
];

let ultima = '';
// elige una frase para esta muerte; murosAntes = veces que ya habías muerto contra la pared
function elige(motivo, murosAntes, azar = Math.random) {
  const lista = (POR_MOTIVO[motivo] || ['Siniestro total']).slice();
  if (motivo === 'muro' && murosAntes >= 3) lista.push(MURO_TERCA);
  const fuente = azar() < .15 ? SUELTAS : lista;      // una de cada siete, más o menos, es de las que valen para todo
  let f = fuente[Math.floor(azar() * fuente.length)];
  if (f === ultima && fuente.length > 1) f = fuente[(fuente.indexOf(f) + 1) % fuente.length];      // nunca la misma dos veces seguidas
  ultima = f; return f;
}
const F = { POR_MOTIVO, SUELTAS, MURO_TERCA, elige };
if (typeof module !== 'undefined') module.exports = F; else G.Frases = F;
})(typeof window !== 'undefined' ? window : globalThis);
