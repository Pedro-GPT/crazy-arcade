// Construye switch/fast.html (Fast and Fuñius para el navegador de la Switch, con Joy-Con y sin táctil).
const fs = require('fs'), es = require('esbuild'), acorn = require('acorn'), path = require('path');
const [src, out] = process.argv.slice(2); let h = fs.readFileSync(src, 'utf8');
const n0 = h.length, T = __dirname;
const opts = {target: 'safari12', loader: 'js', legalComments: 'none', supported: {destructuring: true}};
const esc = s => s.replace(/<\/script/gi, '<\\/script');
const cambia = (re, por, que) => { if (!re.test(h)) throw 'no encontrado: ' + que; h = h.replace(re, por); };

// 1) Calidad de móvil (sin sombras, menos partículas…), pero sin los controles táctiles
cambia(/const IS_MOBILE = [^\n]*;/, 'const IS_MOBILE = true; /* versión Switch: calidad baja */', 'IS_MOBILE');
// 2) Que el mando pueda leer el estado y escribir dirección/gas/freno analógicos
cambia(/addEventListener\('keyup', e=>\{ keys\[e\.code\]=false; \}\);/, m => m +
  "\nwindow.__faf = { touch: touch, get paused(){ return paused; }, get menu(){ return menuState; }, get foot(){ try { return !!PS.foot; } catch(e){ return false; } } };", 'keyup');
// 3) Ayuda del menú con los Joy-Con
cambia(/<div class="mob">[\s\S]*?<\/div>\s*<\/div>/, '<div class="mob">\n        <div><b>Stick izquierdo</b> girar · <b>ZR</b> acelerar · <b>ZL</b> frenar / marcha atrás · <b>A</b> nitro · <b>B</b> freno de mano</div>\n        <div><b>X</b> bajar / subir (policía) · <b>R</b> torreta · <b>Y</b> volver a la pista · <b>+</b> pausa · en los menús: cruceta o stick y <b>A</b></div>\n      </div>', 'ayuda móvil');
// 4) CSS: fuera los controles táctiles; inset no existe en Safari 12; backdrop-filter con prefijo
h = h.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g, (a, at, css) => {
  css = css.replace(/([;{\s])inset:\s*([^;}\s]+)\s*(;|})/g, (m, p, v, e) => `${p}top:${v};right:${v};bottom:${v};left:${v}${e}`);
  css = css.replace(/([;{\s])backdrop-filter:([^;}]+)/g, '$1-webkit-backdrop-filter:$2;backdrop-filter:$2');
  if (/inset:/.test(css)) throw 'queda inset';
  return `<style${at}>${css}\n#touchUI,body.mobile #touchUI{display:none!important}</style>`; });
// 5) JS del juego a Safari 12
h = h.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g, (all, attr, code) => {
  if (/application\/json|importmap/.test(attr) || !code.trim()) return all;
  const r = es.transformSync(code, opts); acorn.parse(r.code, {ecmaVersion: 2019});
  return '<script' + attr + '>' + esc(r.code) + '</script>'; });
// 6) Aviso sin WebGL al principio; mando al final
const pieza = f => { const c = es.transformSync(fs.readFileSync(path.join(T, f), 'utf8'), opts).code; acorn.parse(c, {ecmaVersion: 2019}); return '<script>' + esc(c) + '</script>'; };
if (!/<meta charset="utf-8">/i.test(h)) throw 'sin meta charset';
h = h.replace(/<meta charset="utf-8">/i, m => m + '\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">\n' + pieza('sin_gl.js'));
h = h.replace(/\s*$/, '') + '\n' + pieza('faf_mando.js') + '\n' + pieza('mando.js') + '\n';
fs.writeFileSync(out, h); console.log('ok', n0, '->', h.length);
