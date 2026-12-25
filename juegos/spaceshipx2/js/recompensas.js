// LA PAGA: decide cuánto dinero te da el Coloso al terminar una misión.
// El juego llama a esta función una sola vez, en la pantalla de «Misión cumplida». (Lo de cada derribo se cobra aparte.)
//
//   e.premio      lo que promete la misión (de 900 a 12000)
//   e.bajas       enemigos que has derribado tú
//   e.equipo      enemigos que han derribado tus compañeros
//   e.vida        vida con la que terminas, de 0 a 100
//   e.minutos     lo que has tardado
//   e.repetida    true si ya habías superado antes esta misión
//   e.dificultad  0 Cadete · 1 Guerrero · 2 Pesadilla
//
// Se puede devolver cualquier número: el juego nunca paga menos de 100 ni más de 30000.
window.pagaDeMision = function (e) {
  // TODO(human): decide qué se premia. Ahora mismo solo se paga lo prometido, y la mitad si la repites.
  return e.repetida ? e.premio / 2 : e.premio;
};
