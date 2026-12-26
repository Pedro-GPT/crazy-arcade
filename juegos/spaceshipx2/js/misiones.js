// LOS DATOS DEL JUEGO: naves, misiones, compañeros y diálogos. Para cambiar el juego casi siempre basta con tocar este archivo.
window.Datos = {
  // vida y escudo · vel: metros por segundo · giro: lo rápido que gira · dano por disparo · ritmo: disparos por segundo
  NAVES: [
    { id: 'halcon', n: 'Halcón', precio: 0, vida: 110, escudo: 70, vel: 115, giro: 1.45, dano: 10, ritmo: 6, misiles: 2, laser: 0xff5a2a, d: 'La nave de los cadetes. Honrada y resistente.' },
    { id: 'centella', n: 'Centella', precio: 2500, vida: 95, escudo: 90, vel: 160, giro: 1.95, dano: 10, ritmo: 8, misiles: 2, laser: 0xffd21f, d: 'Una aguja con motor. Nadie la alcanza.' },
    { id: 'tiburon', n: 'Tiburón', precio: 5500, vida: 210, escudo: 130, vel: 120, giro: 1.45, dano: 18, ritmo: 7, misiles: 4, laser: 0x3aa8ff, d: 'Cuatro cañones y mucha coraza. Muerde.' },
    { id: 'manta', n: 'Manta', precio: 9500, vida: 180, escudo: 240, vel: 145, giro: 1.8, dano: 21, ritmo: 7, misiles: 5, laser: 0x2affc8, d: 'Un ala viva con el mejor escudo de su clase.' },
    { id: 'dragon', n: 'Dragón', precio: 15000, vida: 290, escudo: 250, vel: 150, giro: 1.75, dano: 29, ritmo: 8, misiles: 8, laser: 0xff2a4a, d: 'Seis cañones y ocho misiles. Da miedo verla venir.' },
    { id: 'fenix', n: 'Fénix X', precio: 24000, vida: 360, escudo: 380, vel: 185, giro: 2.1, dano: 38, ritmo: 9, misiles: 12, laser: 0xffa21f, d: 'Solo existe una. Lo mejor que ha construido la humanidad.' },
  ],

  // vida · vel · giro · dano · ritmo · paga: dinero por derribarlo · r: tamaño para acertarle
  ENEMIGOS: {
    avispa: { n: 'Avispa', vida: 38, vel: 98, giro: 1.35, dano: 4, ritmo: 2.2, paga: 60, r: 7 },
    mantis: { n: 'Mantis', vida: 80, vel: 88, giro: 1.15, dano: 6, ritmo: 2.4, paga: 100, r: 8.5 },
    escarabajo: { n: 'Escarabajo', vida: 190, vel: 62, giro: .75, dano: 13, ritmo: 1.1, paga: 170, r: 12 },
    colmillo: { n: 'Colmillo', vida: 330, vel: 118, giro: 1.6, dano: 8, ritmo: 3.4, paga: 400, r: 9 },
    crucero: { n: 'Crucero', vida: 1300, vel: 22, giro: .16, dano: 11, ritmo: 3.2, paga: 700, r: 30 },
    torreta: { n: 'Torreta', vida: 110, dano: 7, ritmo: 1.2, paga: 80, r: 10, fijo: true },
    generador: { n: 'Generador', vida: 360, paga: 150, r: 17, fijo: true },
  },

  // Los de tu bando. Vuelan contigo y entran contigo en las naves nodriza.
  // Cuando caen en la misión 11, el juego vacía esta lista y no vuelven a aparecer en ninguna otra.
  EQUIPO: [
    { id: 'vega', n: 'Vega', nave: 'centella', color: '#ffd21f', piel: 0xc98d62, pelo: 0x2a1510, traje: 0xd8a51c, largo: true },
    { id: 'toro', n: 'Toro', nave: 'tiburon', color: '#58b4ff', piel: 0x7a4a2c, pelo: 0x0c0a0a, traje: 0x2f6fb0, ancho: 1.16 },
    { id: 'nube', n: 'Nube', nave: 'halcon', color: '#7dffb0', piel: 0xf0c8a8, pelo: 0xc8472a, traje: 0x3a9a5a, largo: true },
  ],

  // tipo: caza (acaba con todos) · escolta · defensa · captura (toma la nave nodriza) · destruye (sobrecarga su motor y escapa)
  MISIONES: [
    { n: 'Bautismo de fuego', tipo: 'caza', cielo: 'tierra', premio: 900, oleadas: [{ avispa: 5 }, { avispa: 7 }],
      d: 'Una patrulla de Avispas merodea cerca de la Tierra. Acaba con todas.',
      radio: ['Vega: Bienvenido al escuadrón, Leo. Pégate a nosotros.', 'Toro: ¡Avispas a la vista! Esto va a ser divertido.'] },
    { n: 'El convoy', tipo: 'escolta', cielo: 'luna', premio: 1200, cargueros: 3, oleadas: [{ avispa: 7 }, { avispa: 6, mantis: 3 }, { mantis: 6 }],
      d: 'Tres cargueros llevan comida a la colonia lunar. Que llegue al menos uno.',
      radio: ['Carguero: Aquí el convoy. ¡Se nos echan encima!', 'Nube: Yo cubro el flanco izquierdo.'] },
    { n: 'Cinturón de piedra', tipo: 'caza', cielo: 'hielo', premio: 1500, rocas: 130, oleadas: [{ mantis: 4 }, { avispa: 6, mantis: 3 }, { escarabajo: 2, mantis: 3 }],
      d: 'Se esconden entre los asteroides. Búscalos, y no te comas ninguna piedra.',
      radio: ['Vega: Ojo con las rocas, Leo. No perdonan.', 'Toro: ¡Los tengo en el radar!'] },
    { n: 'La Larva', tipo: 'captura', cielo: 'roja', premio: 2600, nodriza: { n: 'La Larva', tam: .7, torretas: 5, generadores: 3, tono: 0xff6a1c }, oleadas: [{ avispa: 6 }, { mantis: 5 }],
      dentro: { plano: 0, bichos: { reptador: 5, acechador: 4, escupidor: 1 } },
      d: 'CAPTURA su nave nodriza: revienta los generadores, entra por la boca y toma el puente de mando.',
      radio: ['Coloso: La queremos entera, pilotos. Nada de hacerla estallar.', 'Vega: Primero los generadores del escudo.'] },
    { n: 'El nido de los anillos', tipo: 'destruye', cielo: 'anillos', premio: 3400, nodriza: { n: 'El Nido', tam: .85, torretas: 7, generadores: 3, tono: 0x7dff3a }, oleadas: [{ avispa: 8 }, { mantis: 6, escarabajo: 1 }],
      dentro: { plano: 1, bichos: { reptador: 6, acechador: 5, escupidor: 2, bruto: 1 } },
      d: 'DESTRUYE TODO: limpia la nave, sobrecarga su motor y sal de allí en 4 minutos.',
      radio: ['Coloso: De esa nave no debe quedar ni un tornillo.', 'Toro: ¡Por fin una misión de las mías!'] },
    { n: 'Defended el Coloso', tipo: 'defensa', cielo: 'tierra', premio: 3200, oleadas: [{ mantis: 6, escarabajo: 2 }, { avispa: 8, escarabajo: 3 }, { escarabajo: 4, mantis: 4 }, { crucero: 1, avispa: 6 }],
      d: 'Vienen a por nuestra casa. Los Escarabajos son bombarderos: derríbalos primero.',
      radio: ['Coloso: ¡Nos atacan! ¡Todos los pilotos a sus naves!', 'Nube: Los gordos van a por el Coloso. ¡A por ellos!'] },
    { n: 'Los siete Colmillos', tipo: 'caza', cielo: 'violeta', premio: 4200, rocas: 50, oleadas: [{ colmillo: 2, avispa: 5 }, { colmillo: 2, mantis: 4 }, { colmillo: 3 }],
      d: 'Sus siete mejores pilotos te buscan a ti. Que te encuentren.',
      radio: ['Vega: Son los Colmillos. Nadie ha sobrevivido a los siete.', 'Leo: Pues hoy será la primera vez.'] },
    { n: 'El Kraken', tipo: 'captura', cielo: 'hielo', premio: 5200, nodriza: { n: 'El Kraken', tam: 1, torretas: 9, generadores: 4, tono: 0x2ac8ff }, oleadas: [{ mantis: 7, colmillo: 1 }, { avispa: 7, escarabajo: 3 }],
      dentro: { plano: 2, bichos: { reptador: 7, acechador: 6, escupidor: 3, bruto: 2 } },
      d: 'CAPTURA El Kraken. En su ordenador está el camino hasta la nave de la reina.',
      radio: ['Coloso: Necesitamos los mapas que hay ahí dentro.', 'Nube: Es enorme… ¿De verdad vamos a entrar?'] },
    { n: 'La colmena roja', tipo: 'destruye', cielo: 'roja', premio: 6500, rocas: 40, nodriza: { n: 'La Colmena', tam: 1.15, torretas: 11, generadores: 4, tono: 0xff2a1c }, oleadas: [{ mantis: 7, escarabajo: 2 }, { crucero: 1, avispa: 6 }, { colmillo: 2, mantis: 4 }],
      dentro: { plano: 3, bichos: { reptador: 8, acechador: 7, escupidor: 3, bruto: 3 } },
      d: 'DESTRUYE TODO: aquí fabrican sus naves. Sobrecarga el motor y corre.',
      radio: ['Toro: Huele a quemado desde aquí.', 'Vega: Sin fábrica no hay más naves. Vamos.'] },
    { n: 'La reina', tipo: 'destruye', cielo: 'violeta', premio: 12000, final: true, nodriza: { n: 'La Corona', tam: 1.4, torretas: 14, generadores: 5, tono: 0xd83aff }, oleadas: [{ colmillo: 2, mantis: 6 }, { crucero: 2, avispa: 6 }, { colmillo: 3, escarabajo: 3, mantis: 3 }],
      dentro: { plano: 4, bichos: { reina: 1, reptador: 8, acechador: 8, escupidor: 4, bruto: 3 } },
      d: 'DESTRUYE TODO. La reina duerme junto al motor. Acaba con ella y termina la guerra.',
      radio: ['Coloso: Todo se decide hoy. Suerte, escuadrón.', 'Leo: Por la Perséfone.', 'Toro: ¡Por la Perséfone!'] },
    { n: 'La última señal', tipo: 'rescate', cielo: 'tierra', premio: 25000,
      d: 'La nave Argos desapareció hace años. Hoy ha vuelto a pedir socorro. Entrad, buscad supervivientes y salid.',
      radio: [] },
  ],

  TIPOS: { caza: 'Caza', escolta: 'Escolta', defensa: 'Defensa', captura: 'Captura la nodriza', destruye: 'Destruye todo', rescate: 'Rescate' },

  // La animación del principio
  LLAMADA: [
    ['Leo', '¿Sí? ¿Quién es?'],
    ['Voz desconocida', '¿Leo? Le llama el general Walker, del Ejército de los Estados Unidos.'],
    ['Leo', '¿El ejército? Creo que se ha equivocado de número.'],
    ['General Walker', 'Usted salió vivo de la Perséfone. Nadie más puede decir eso.'],
    ['Leo', 'Y prometí no volver a subirme a una nave.'],
    ['General Walker', 'Lo que vio allí era solo la avanzadilla. Ahora viene la flota entera.'],
    ['Leo', '¿Cuántos son?'],
    ['General Walker', 'Demasiados. Tiene que volver a las filas espaciales, Leo. Hay un coche esperándole.'],
    ['Leo', 'Está bien. Pero esta vez… la nave la conduzco yo.'],
  ],
  FRASES: {
    baja: ['Vega: ¡Buen disparo, Leo!', 'Toro: ¡Uno menos!', 'Nube: ¡Le has dado de lleno!', 'Toro: ¡Así se hace!', 'Vega: Sigue así.'],
    suya: ['Vega: Ese era mío.', 'Toro: ¡Toma ya!', 'Nube: ¡Derribado!', 'Nube: ¡Uno a la saca!'],
    ayuda: ['Vega: ¡Leo, llevas uno en la cola!', 'Nube: ¡Cuidado, te están dando!', 'Toro: ¡Aguanta, voy para allá!'],
    atacad: ['Vega: ¡Recibido, a por él!', 'Toro: ¡Todos al mismo!'], cubrid: ['Nube: Te cubrimos, Leo.', 'Vega: Pegados a ti.'],
    oleada: ['Nube: ¡Vienen más!', 'Coloso: Detectamos otra oleada.', 'Toro: ¡Más comida!'],
    dentro: ['Toro: Luces fuera. Dedo en el gatillo.', 'Nube: Qué asco… las paredes se mueven.', 'Vega: Yo cubro la espalda.'],
    huye: ['Vega: ¡Esto va a estallar! ¡Corred!', 'Toro: ¡Leo, muévete!', 'Nube: ¡No mires atrás!'],
  },
};
