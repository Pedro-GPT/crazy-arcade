// EL DIRECTOR DEL MIEDO: decide cuántos segundos faltan para que un monstruo salga de la nada.
// El juego llama a esta función después de cada susto y programa el siguiente con el número que devuelva.
//
//   e.vida        0 a 100
//   e.piezas      piezas del motor encontradas (0 a 4)
//   e.minutos     minutos jugados
//   e.cazando     monstruos que te persiguen ahora mismo
//   e.aOscuras    true si llevas la linterna apagada
//   e.dificultad  0 Cadete · 1 Guerrero · 2 Pesadilla
//
// Se puede devolver cualquier cosa: el juego nunca lo deja por debajo de 8 ni por encima de 120 segundos.
window.segundosHastaElSusto = function (e) {
  const base = [50, 38, 26][e.dificultad]; // segundos entre sustos sin ninguna pieza
  const porPieza = 0.13;                   // cada pieza quita un 13 % de la espera (con las 4, menos de la mitad)
  return base * (1 - porPieza * e.piezas);
};
