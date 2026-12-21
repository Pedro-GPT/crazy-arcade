// PUNTOS: cuánto vale cada cosa. Aquí se decide qué tipo de jugador gana.
const PUNTOS = { metro: 1, tornillo: 25, zombi: 15, trasto: 5, disparo: 5 };

// Se llama cada vez que el coche aterriza.
//   segundos: tiempo que ha estado en el aire (un salto con la tecla dura más o menos 1; una buena grieta, 1,5 o más)
//   zombis:   zombis atropellados en los últimos 3 segundos
//   vida:     chapa que queda, de 0 a 100
// Devuelve los puntos que da el salto (0 = no da nada).
function puntosPorSalto(segundos, zombis, vida) {
  // Premia los saltos largos: el doble de tiempo en el aire vale ocho veces más.
  if (segundos < .8) return 0;                 // un bache no es un salto
  return Math.round(40 * segundos ** 3);
}
