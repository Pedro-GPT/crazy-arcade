// Lo que pasa de verdad en el mundo alrededor de las decisiones y las tareas de misión:
// - durante una decisión (cámara lenta): alguien corre hacia algo, se acerca…
// - al elegir: el personaje lo hace (hablar, dar la mano, dar la espalda, disparar al techo, reducir a alguien…)
// - en "mantener" con anim: el personaje se coloca y hace la tarea (pesas, caja fuerte…) sin poder moverse
// Lo usa mundoMision.js. Se trabaja con promesas que acaban cuando termina la acción.
import * as THREE from 'three';
const angDif = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export class Acciones {
  constructor(mm) { this.mm = mm; }
  get jug() { return this.mm.jug; }
  actor(n) { return n && this.mm.actores?.[n]; }
  // Lleva al jugador a (x, z) andando y lo deja mirando a "mira". Devuelve una promesa
  anda(x, z, mira, vel = 1.7) {
    const j = this.jug; return new Promise(r => {
      j.auto = (dt) => {
        const dx = x - j.x, dz = z - j.z, d = Math.hypot(dx, dz);
        if (d > .15) { const a = Math.atan2(dx, dz); j.th += angDif(a, j.th) * Math.min(1, dt * 8); const v = Math.min(vel, d * 3); j.x += Math.sin(j.th) * v * dt; j.z += Math.cos(j.th) * v * dt; j.vel = v; j.anim.pon('andar', .2); j.ritmo = v / 1.65; return; }
        if (mira) j.th += angDif(Math.atan2(mira[0] - j.x, mira[1] - j.z), j.th) * Math.min(1, dt * 8);
        j.vel = 0; j.anim.pon('quieto', .25); j.auto = null; r();
      };
    });
  }
  // Deja al jugador quieto haciendo "anim" (cuerpo y/o torso) durante "seg" s, mirando a "mira"
  haz(anim, seg, mira, torso) {
    const j = this.jug; let t = 0; return new Promise(r => {
      j.auto = (dt) => { t += dt; j.vel = 0; if (mira) j.th += angDif(Math.atan2(mira[0] - j.x, mira[1] - j.z), j.th) * Math.min(1, dt * 6); if (anim) j.anim.pon(anim, .25); if (torso) j.anim.ponTorso(torso, .1); if (t >= seg) { j.auto = null; if (torso) j.anim.ponTorso(null, .2); j.anim.pon('quieto', .3); r(); } };
    });
  }
  // Durante la decisión: alguien empieza a hacer algo (a cámara lenta, porque el mundo va despacio mientras decides)
  durante(d) {
    const p = this.actor(d.quien); if (!p) return; this.mm.foco = p;
    if (d.corre) { p.modo = 'corre'; p.meta = d.corre; p.velMeta = d.vel || 4.2; }
    else if (d.anda) { p.modo = 'corre'; p.meta = d.anda; p.velMeta = 1.4; }
    else if (d.acerca) { const j = this.jug, a = Math.atan2(p.x - j.x, p.z - j.z); p.modo = 'corre'; p.meta = [j.x + Math.sin(a) * 1.3, j.z + Math.cos(a) * 1.3]; p.velMeta = d.vel || 1.4; } // se te acerca
    else if (d.huye) { const j = this.jug, a = Math.atan2(p.x - j.x, p.z - j.z); p.modo = 'corre'; p.meta = [p.x + Math.sin(a) * 20, p.z + Math.cos(a) * 20]; p.velMeta = 4.5; } // sale corriendo
  }
  // Después de elegir: lo hace. Devuelve una promesa (la misión sigue cuando acaba; "reducir" con compañeros sigue a la vez)
  async haga(a, d) {
    const j = this.jug, p = this.actor(a.quien || d?.quien), donde = p ? [p.x, p.z] : null; this.mm.foco = null;
    const para = (anim = 'rendirse') => { if (p) { p.modo = 'rehen'; p.fija = anim; p.vel = 0; } };
    if (p && p.modo === 'corre' && a.tipo !== 'alarma') para('quieto'); // al decidir, el que corría se frena (salvo si le dejas llegar a la alarma)
    switch (a.tipo) {
      case 'hablar': if (p) para(a.reaccion || p.fija || 'quieto'); await this.haz('hablar', a.seg || 2.4, donde); break;
      case 'mano': if (p) { para('quieto'); await this.anda(p.x - Math.sin(Math.atan2(p.x - j.x, p.z - j.z)) * 1.1, p.z - Math.cos(Math.atan2(p.x - j.x, p.z - j.z)) * 1.1, donde); p.fija = 'hablar'; } await this.haz('hablar', 2, donde); break;
      case 'espalda': { // le da la espalda y se va
        const ang = p ? Math.atan2(j.x - p.x, j.z - p.z) : j.th + Math.PI; if (p) para('quieto');
        await this.anda(j.x + Math.sin(ang) * (a.metros || 5), j.z + Math.cos(ang) * (a.metros || 5)); break;
      }
      case 'disparoTecho': {
        const cab = this.mm.cam.pitch; await this.haz(null, .35, donde, 'apuntar'); this.mm.cam.pitch = .9; this.mm.sonido.pon('disparo'); j.luz.position.set(j.x, 2.2, j.z); j.luz.intensity = 30; j.anim.ponTorso('disparar', .05, true);
        if (p) { para('rendirse'); } for (const q of this.mm.gente || []) { q.fija = 'rendirse'; } await this.haz(null, .9, donde, 'apuntar'); this.mm.cam.pitch = cab; break;
      }
      case 'matar': if (p) { await this.haz(null, .35, donde, 'apuntar'); this.mm.sonido.pon('disparo'); j.luz.position.set(j.x, 1.6, j.z); j.luz.intensity = 30; p.modo = null; p.herir(999); await this.haz(null, .8, donde, 'apuntar'); } break;
      case 'reducir': if (p) {
        const comp = (this.mm.companeros || []).filter(c => c.viva);
        if (a.por !== 'jugador' && comp.length) { // los compañeros lo reducen mientras tú sigues a lo tuyo
          p.modo = 'rehen'; p.fija = 'quieto'; for (const c of comp.slice(0, 2)) { c.modo = 'reduce'; c.objetivo = p; } this.mm.ley.di('Tus compañeros se encargan de él.'); break;
        }
        await this.anda(p.x - Math.sin(Math.atan2(p.x - j.x, p.z - j.z)) * 1, p.z - Math.cos(Math.atan2(p.x - j.x, p.z - j.z)) * 1, donde, 3.2); j.anim.ponTorso('golpe', .05, true); this.mm.sonido.pon('golpe', p); p.modo = null; p.derriba(999); await this.haz(null, .6, donde);
      } break;
      case 'alarma': if (p && d?.corre) { p.velMeta = 4.2; await this.mm.hasta(() => Math.hypot(p.x - d.corre[0], p.z - d.corre[1]) < .6); para('quieto'); this.mm.sonido.pon('alarma'); } break;
      case 'irA': await this.anda(a.a[0], a.a[1], a.mira); break;
      case 'huir': { const ang = p ? Math.atan2(j.x - p.x, j.z - p.z) : j.th; if (p) para('quieto'); await this.anda(j.x + Math.sin(ang) * (a.metros || 10), j.z + Math.cos(ang) * (a.metros || 10), null, 5); break; }
      case 'rendirse': await this.haz('rendirse', a.seg || 2.5, donde); break;
      case 'empujar': if (p) { await this.anda(p.x - Math.sin(Math.atan2(p.x - j.x, p.z - j.z)) * 1, p.z - Math.cos(Math.atan2(p.x - j.x, p.z - j.z)) * 1, donde, 2.6); j.anim.ponTorso('golpe', .05, true); this.mm.sonido.pon('golpe', p); p.modo = null; p.derriba(2.5); await this.haz(null, 1, donde); } break;
      case 'dejarIr': if (p) { const ang = Math.atan2(p.x - j.x, p.z - j.z); p.modo = 'corre'; p.meta = [p.x + Math.sin(ang) * 25, p.z + Math.cos(ang) * 25]; p.velMeta = 4.5; } await this.haz('hablar', 1.2, donde); break;
      // En el coche: frenar (hasta parar) o pisar a fondo
      case 'frenar': { const c = j.coche; if (c) await this.mm.hasta(dt => { c.vx *= Math.exp(-dt * 3); c.vz *= Math.exp(-dt * 3); return Math.hypot(c.vx, c.vz) < .4; }); break; }
      case 'acelerar': { const c = j.coche; if (c) { c.vx += Math.sin(c.th) * 9; c.vz += Math.cos(c.th) * 9; } break; }
    }
  }
  // Mantener con animación: se coloca en el sitio y la hace (sin moverse) hasta que la barra se llena
  coloca(n) { const [x, z] = n.desde || n.punto; return this.anda(x, z, n.mira || null, 1.9); }
}
// La barra de pesas sigue a las manos mientras levanta
export function barraEnManos(barra, jug) {
  const E = jug.esq, a = E.huesos[E.idx.LMano].getWorldPosition(new THREE.Vector3()), b = E.huesos[E.idx.RMano].getWorldPosition(new THREE.Vector3());
  const m = a.clone().add(b).multiplyScalar(.5); m.y -= .02; barra.position.copy(barra.parent.worldToLocal(m)); barra.rotation.set(0, Math.atan2(-(b.z - a.z), b.x - a.x), 0); // la barra va a lo largo de su eje x
}
