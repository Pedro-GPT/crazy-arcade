// Venta de mercancía a los peatones, fuera de las misiones.
// Te acercas a alguien que pasea, mantienes E y responde: compra, pasa de ti o llama a la policía.
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const VENTA = { seg: 1.4, radio: 1.9, precio: [60, 110] };
// Respuesta de un peatón. r: azar 0-1; ventas: cuántas has hecho hace poco por la zona (la gente se va enterando)
export function respuesta(r, ventas = 0) {
  const chivato = Math.min(.4, .12 + ventas * .03), no = .3;
  return r < chivato ? 'chivato' : r < chivato + no ? 'no' : 'compra';
}
export const precio = (r) => Math.round(VENTA.precio[0] + (VENTA.precio[1] - VENTA.precio[0]) * r);
export class Calle {
  constructor({ ley, peatones, sonido }) { Object.assign(this, { ley, peatones, sonido, t: 0, cliente: null, ventas: 0, dt: .016 }); }
  paso(dt) { this.dt = dt; this.ventas = Math.max(0, this.ventas - dt / 60); } // se olvida una venta por minuto
  // Igual que ley.interaccion: devuelve true si se ha usado E. libre: no hay misión en curso
  interaccion(j, en, libre) {
    const dt = this.dt; j.vendiendo = false;
    // Atraco: con una navaja o un pincho en guardia (botón derecho), E delante de alguien: te da lo que lleva.
    // Luego llamará a la policía… salvo que no llegue a hacerlo. Si alguien te ve, también puede llamar
    if (libre && j.modo === 'pie' && j.enGuardia && j.armaId !== 'punos') {
      const v = this.peatones.l.find(q => q.activa && q.viva && q.estado !== 'atracado' && !q.atracado && !(q.llama > 0) && dist(q, j) < 1.9);
      if (v) { j.aviso = `E: atracarle con ${j.esp.nombre.toLowerCase()}`; if (en.pulsada('KeyE')) this._atraca(v, j); return true; }
    }
    if (!libre || j.modo !== 'pie' || j.mirando || !(j.inv.paquetes > 0)) return this._suelta();
    const p = this.peatones.l.find(q => q.activa && q.viva && q.estado === 'ruta' && !q.tratado && !(q.llama > 0) && dist(q, j) < VENTA.radio);
    if (!p) return this._suelta();
    if (this.ley.b.estrellas) { j.aviso = 'Con la policía detrás nadie te compra'; return false; }
    if (p !== this.cliente) this.t = 0; this.cliente = p;
    if (!en.tiene('KeyE')) { this.t = Math.max(0, this.t - dt); j.aviso = `Mantén E: ofrecer mercancía (te quedan ${j.inv.paquetes})`; return true; }
    j.vendiendo = true; p.trato = .4; p.mira(j.x, j.z, dt); this.t += dt;
    const k = Math.min(1, this.t / VENTA.seg); j.aviso = 'Ofreciendo… ' + '▮'.repeat(Math.round(k * 8)) + '▯'.repeat(8 - Math.round(k * 8));
    if (this.t >= VENTA.seg) { p.tratado = true; this.t = 0; this.cliente = null; j.vendiendo = false; this._cierra(p, j, respuesta(Math.random(), this.ventas)); }
    return true;
  }
  _suelta() { this.t = 0; this.cliente = null; return false; }
  _atraca(v, j) {
    const q = 40 + Math.floor(Math.random() * 15) * 10; j.dinero += q; Object.assign(v, { estado: 'atracado', atracado: true, t: 0, vel: 0, modo: 'rehen', fija: 'rendirse' });
    this.sonido?.pon('compra'); this.ley.di(`«¡Vale, vale! Toma, no me hagas nada.» Te da ${q} €.`); this.ley.delito('robo', 10);
  }
  _cierra(p, j, r) {
    if (r === 'compra') { const q = precio(Math.random()); j.inv.paquetes--; j.dinero += q; this.ventas++; p.trato = 1.2; this.sonido?.pon('compra'); this.ley.di(`Te compra un paquete por ${q} €.`); }
    else if (r === 'no') { p.trato = .6; this.ley.di('«No me interesa.» Sigue su camino.'); }
    else { // se va con el móvil: a los pocos segundos llama a la policía (systems/gente.js → ley.llamada)
      p.llama = 6; p.delito = 'venta'; p.vio = { ropa: j.ropa, coche: j.coche, x: j.x, z: j.z }; this.ley.llamadas++; this.ley.di('Se aparta y saca el móvil… va a llamar a la policía.');
    }
  }
}
