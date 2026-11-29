// Pistola sujeta a la mano derecha de una persona
import * as THREE from 'three';
// tipo: pistola, pesada, subfusil, escopeta, fusil o rifle (el cañón va hacia +z)
export function creaArma(esq, tipo = 'pistola') {
    const p = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x1c1d20, metalness: .7, roughness: .4 });
    let dest = p; const c = (a, h, f, y, z, r = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(a, h, f), m); o.position.set(0, y, z); o.rotation.x = r; o.castShadow = true; dest.add(o); };
    c(.03, .035, .19, .035, .06); c(.026, .03, .15, .008, .05); c(.028, .12, .045, -.05, -.005, .2); c(.006, .03, .05, -.015, .045);
    if (tipo === 'pesada') { c(.034, .04, .24, .036, .085); c(.02, .02, .05, .02, .2); }
    if (tipo === 'subfusil') { c(.045, .06, .3, .035, .08); c(.02, .02, .14, .04, .29); c(.026, .19, .035, -.07, .11, -.08); c(.02, .025, .2, .045, -.16); c(.02, .1, .02, .01, -.26); }
    // Armas blancas: sin la pistola de base y en vertical, saliendo del puño hacia arriba (como se coge un palo o un cuchillo)
    if (['punos', 'navaja', 'pincho', 'porra'].includes(tipo)) { p.clear(); dest = new THREE.Group(); dest.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, .35, 0).normalize()); dest.position.set(0, -.01, .02); /* en la mano, -x es arriba con el brazo colgando */ p.add(dest); }
    if (tipo === 'navaja') { c(.022, .03, .1, 0, 0); c(.008, .022, .12, .005, .11); }
    if (tipo === 'pincho') { c(.03, .03, .09, 0, 0); c(.012, .012, .13, .005, .11); }
    if (tipo === 'porra') { c(.035, .035, .45, 0, .12); c(.07, .07, .09, 0, .36); }
    if (tipo === 'escopeta') { c(.04, .05, .62, .04, .3); c(.03, .035, .16, .005, .26); c(.034, .08, .22, -.02, -.2, .25); }
    if (tipo === 'fusil') { c(.045, .07, .4, .04, .12); c(.018, .018, .22, .045, .42); c(.03, .17, .05, -.07, .14, -.25); c(.035, .07, .24, .02, -.22); c(.012, .03, .1, .095, .1); }
    if (tipo === 'rifle') { c(.04, .06, .44, .04, .12); c(.016, .016, .4, .045, .52); c(.035, .09, .3, .0, -.26, .15); const o = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .22, 10).rotateX(Math.PI / 2), m); o.position.set(0, .1, .1); p.add(o); }
    const i = esq.idx.RMano, h = esq.huesos[i], inv = esq.repQ[i].clone().invert(), es = 1 / h.getWorldScale(new THREE.Vector3()).x;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
    p.quaternion.copy(inv).multiply(q); p.position.set(-.085, -.035, .015).applyQuaternion(inv).multiplyScalar(es); p.scale.setScalar(es); h.add(p); p.visible = false;
    return p;
}
