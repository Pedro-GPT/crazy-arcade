// MEJORAS: lo que se compra con tornillos además de coches. Valen para TODOS los coches: ninguno es mejor que otro.
// precio = lo que cuesta el primer nivel; cada nivel siguiente multiplica por el número de NIVELES.
const NIVELES = [1, 2, 3, 5, 8];
const MEJORAS = [
  { id: 'motor', nombre: 'Aceleración', que: 'Coge velocidad antes, sobre todo después de un golpe', precio: 60 },
  { id: 'chapa', nombre: 'Chapa gorda', que: 'Los golpes quitan menos vida', precio: 50 },
  { id: 'ruedas', nombre: 'Neumáticos', que: 'Gira más y derrapa menos', precio: 40 },
  { id: 'muelles', nombre: 'Muelles', que: 'Salta más alto', precio: 35 },
  { id: 'iman', nombre: 'Imán', que: 'Atrae los tornillos que pasan cerca', precio: 25 },
];
