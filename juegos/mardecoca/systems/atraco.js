// Atraco libre al banco: se puede repetir cuando quieras fuera de las misiones, y cada vez es más difícil.
// Devuelve una misión con el mismo formato que missions/*.json, para que la juegue el mismo motor. Sin Three.js.
export const PUERTA_BANCO = [0, 23];
const SITIOS_GUARDIA = [[-5.5, -4], [5.5, -4], [0, -8], [-6, 3], [6, 3]];
// n: atracos hechos antes de este (0 = el primero)
export function dificultad(n) {
  return {
    guardias: Math.min(SITIOS_GUARDIA.length, n),   // el primero, nadie; luego uno más cada vez
    vidaGuardia: Math.min(250, 50 + 10 * n),          // sigue subiendo cuando lo demás ya está al máximo (hasta el 21.º)
    segCaja: Math.min(16, 8 + n),                    // la caja tarda más (más seguridad)
    estrellas: Math.min(5, 2 + Math.floor(n / 2)),   // al salir, más policía
    pago: Math.min(4000, 1500 + 250 * n),
  };
}
// desde: 'dentro' (entra y empieza) o 'aviso' (ya estás dentro: empieza donde estés)
export function atraco(n, desde = 'dentro') {
  const d = dificultad(n), X = 1820, hay = d.guardias > 0;
  return {
    id: 'atraco', titulo: 'Atraco al banco', libre: true, inicio: desde,
    pasos: {
      dentro: { tipo: 'interior', lugar: 'banco', entra: [0, 7], gente: [[-4, 1.5, 'rendirse'], [4.2, 2.2, 'rendirse']], sig: 'aviso' },
      aviso: { tipo: 'mensaje', quien: 'Atraco', texto: hay ? `Esta vez te esperaban: ${d.guardias} guardia${d.guardias > 1 ? 's' : ''} armado${d.guardias > 1 ? 's' : ''}.` : 'Nadie se lo espera. Ve a la caja fuerte.', efectos: { marca: { atr_alarma: false } }, sig: hay ? 'guardias' : 'rehen' },
      ...(hay ? { guardias: { tipo: 'combate', objetivo: 'Reduce a los guardias', rivales: SITIOS_GUARDIA.slice(0, d.guardias).map(([x, z]) => [X + x, z]), vida: d.vidaGuardia, sig: 'rehen' } } : {}),
      // Un cliente corre hacia la alarma: a cámara lenta mientras decides
      rehen: { tipo: 'decision', texto: 'Un cliente corre hacia el botón de la alarma.', segundos: 8, durante: { quien: 'rehen1', corre: [X + 7.4, -1.5], lento: .12 }, opciones: [
        { id: 'techo', texto: 'Disparar al techo', resumen: 'Disparaste al techo para frenar al cliente', accion: { tipo: 'disparoTecho' }, sig: 'caja' },
        { id: 'reducir', texto: 'Reducirlo tú mismo', resumen: 'Reduciste al cliente a la fuerza', accion: { tipo: 'reducir', por: 'jugador' }, sig: 'caja' },
        { id: 'matar', texto: 'Dispararle', resumen: 'Disparaste al cliente que iba a la alarma', accion: { tipo: 'matar' }, sig: 'caja' },
        { id: 'nada', texto: 'Dejarle', peor: true, resumen: 'Dejaste que tocara la alarma', efectos: { marca: 'atr_alarma' }, accion: { tipo: 'alarma' }, sig: 'caja' }] },
      caja: { tipo: 'mantener', objetivo: 'Abre la caja fuerte y llena las bolsas', punto: [X, -6.2], radio: 2.2, seg: d.segCaja, accion: 'Vaciando la caja…', anim: 'caja', mira: [X, -8.8], desde: [X, -6.6], sig: 'salida' },
      salida: { tipo: 'interactuar', objetivo: 'Sal del banco', punto: [X, 8], radio: 2.2, accion: 'salir', sig: 'fuera' },
      fuera: { tipo: 'salir', sig: 'calor' },
      calor: { tipo: 'si', cond: { marca: 'atr_alarma' }, sig: 'calorMas', sino: 'calorNormal' },
      calorNormal: { tipo: 'poner', estrellas: d.estrellas, sig: 'perder' },
      calorMas: { tipo: 'poner', estrellas: Math.min(5, d.estrellas + 1), sig: 'perder' }, // con la alarma, más policía
      perder: { tipo: 'perder', objetivo: 'Despista a la policía con el botín', sig: 'fin' },
      fin: { tipo: 'fin', resultado: 'problemas', pago: 0, sinEscena: true, efectos: { dinero: d.pago }, reaccion: '' },
    },
  };
}
