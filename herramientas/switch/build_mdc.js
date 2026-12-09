// Construye switch/mardecoca.html: un solo archivo, sin módulos, para Safari 12 (navegador de la Switch).
// Los datos (misiones, escenas, modelos) se leen de ../juegos/mardecoca/ mediante <base>.
const fs = require('fs'), path = require('path'), es = require('esbuild'), acorn = require('acorn');
const [SRC, OUT] = process.argv.slice(2);
const T = __dirname, NM = path.join(T, 'node_modules');
const tv = require(path.join(NM, 'three/package.json')).version;
const imp = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').match(/three@([\d.]+)/)[1];
if (tv !== imp) throw `three ${tv} instalado, el juego usa ${imp}`;

// Cambios en el código fuente (solo en la copia que se empaqueta). Cada uno debe encontrarse.
const PARCHES = {
  'systems/entrada.js': [['this.activa = false;', 'this.activa = false; window.__en = this;']],
  'systems/guardado.js': [["calidad: 'alta'", "calidad: 'baja'"]],
  // En la Switch nada táctil: todo con Joy-Con (mdc_mando.js)
  'ui/tactil.js': [["export const esTactil = () =>", "export const esTactil = () => false && "]],
  'main.js': [
    ['antialias: true', 'antialias: false'],
    // Lo oculto no se recalcula cada fotograma (hay ~570 mallas con esqueleto ocultas). Al volver a verse se recalcula entero,
    // porque con matrixAutoUpdate three fuerza la actualización de todo en cada fotograma.
    ['async function arranca() {', '{ const P = THREE.Object3D.prototype, umw = P.updateMatrixWorld; P.updateMatrixWorld = function (f) { if (!this.visible && this.parent) return; return umw.call(this, f); }; }\nasync function arranca() {'],
  ],
};
const usados = new Set();
const parchea = {
  name: 'switch',
  setup(b){
    b.onResolve({filter: /^three\/addons\//}, a => ({path: path.join(NM, 'three/examples/jsm', a.path.slice('three/addons/'.length))}));
    b.onResolve({filter: /^three$/}, () => ({path: path.join(NM, 'three/build/three.module.js')}));
    b.onLoad({filter: /\.js$/}, a => {
      const rel = path.relative(SRC, a.path).split(path.sep).join('/');
      if (rel.startsWith('..')) return null;
      let s = fs.readFileSync(a.path, 'utf8');
      for (const [x, y] of PARCHES[rel] || []){ if (!s.includes(x)) throw `parche no encaja en ${rel}: ${x}`; s = s.replace(x, y); usados.add(rel + x); }
      return {contents: s, loader: 'js'};
    });
  },
};
const opts = {target: 'safari12', supported: {destructuring: true}, legalComments: 'none', minify: true, charset: 'utf8'};
(async () => {
const r = await es.build({entryPoints: [path.join(SRC, 'main.js')], bundle: true, format: 'iife', write: false, plugins: [parchea], logLevel: 'error', ...opts});
const n = Object.values(PARCHES).flat().length; if (usados.size !== n) throw `parches aplicados ${usados.size}/${n}`;
const juego = r.outputFiles[0].text;
const poly = es.transformSync(fs.readFileSync(path.join(T, 'mdc_poly.js'), 'utf8'), opts).code;
const mando = es.transformSync(fs.readFileSync(path.join(T, 'mdc_mando.js'), 'utf8') + '\n' + fs.readFileSync(path.join(T, 'mando.js'), 'utf8'), opts).code;
for (const [k, c] of Object.entries({juego, poly, mando})) try { acorn.parse(c, {ecmaVersion: 2019}); } catch (e) { console.log(k, e.message, JSON.stringify(c.slice(e.pos - 150, e.pos + 60))); process.exit(1); }

// CSS: inset y clamp() no existen en Safari 12
let css = fs.readFileSync(path.join(SRC, 'ui/estilo.css'), 'utf8');
css = css.replace(/([;{\s])inset:\s*([^;}]+?)\s*(;|})/g, (m, p, v, e) => { const q = v.split(/\s+/); const [t, r2 = t, b = t, l = r2] = q; return `${p}top:${t};right:${r2};bottom:${b};left:${l}${e}`; });
css = css.replace(/clamp\(([^,()]+),([^,()]+),([^,()]+)\)/g, 'max($1,min($2,$3))');
if (/inset:|clamp\(/.test(css)) throw 'queda inset o clamp en el CSS';
if (/url\(/.test(css)) throw 'el CSS usa url(): revisar rutas con <base>';

// HTML: el mismo cuerpo que el original, sin importmap ni módulo, con ayuda de los Joy-Con
let h = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const cuerpo = h.match(/<body>([\s\S]*?)<script type="module"/)[1];
const ayuda = 'Stick izquierdo: andar · Stick derecho: cámara · ZL apuntar · ZR disparar (en el coche: ZR acelerar, ZL frenar) · A: coche, tienda, acción · B: manos arriba / freno de mano · X recargar · Y agacharse · L correr · R cambiar de arma · cruceta 1-4 · + pausa · − saltar cinemática · En los menús: cruceta o stick y A';
const cuerpo2 = cuerpo.replace(/<small>[\s\S]*?<\/small>/, `<small>${ayuda}</small>`);
if (cuerpo2 === cuerpo) throw 'no encontré la ayuda de teclas';
const sinGL = `(function(){try{var c=document.createElement('canvas');if(c.getContext('webgl')||c.getContext('experimental-webgl'))return}catch(e){}window.__noGL=1;document.addEventListener('DOMContentLoaded',function(){var d=document.createElement('div');d.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#05060a;color:#f3f0e6;font:22px/1.5 sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px';d.innerHTML='<div>Este navegador no tiene 3D (WebGL).<br>El juego no puede funcionar aqu\\u00ed.<br><br><a href="../../switch/" style="color:#ffb000">Volver a la lista</a></div>';document.body.appendChild(d)})})();`;
const esc = s => s.replace(/<\/script/gi, '<\\/script');
const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<title>Mar de Coca</title><base href="../juegos/mardecoca/"><link rel="icon" href="data:,">
<style>${css}</style>
<script>${esc(sinGL)}</script>
<script>${esc(poly)}</script>
</head><body>${cuerpo2}<script>${esc(juego)}</script>
<script>${esc(mando)}</script>
</body></html>`;
fs.writeFileSync(OUT, html);
console.log('ok', (html.length / 1e6).toFixed(2), 'MB · three', tv);
})().catch(e => { console.error(e); process.exit(1); });
