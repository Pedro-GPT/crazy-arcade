const fs=require('fs'),es=require('esbuild'),acorn=require('acorn');
const [src,out]=process.argv.slice(2);let h=fs.readFileSync(src,'utf8');
const n0=h.length;
// 1) Siempre modo móvil
const re=/const IS_MOBILE = [^\n]*;/; if(!re.test(h)) throw 'IS_MOBILE no encontrado';
h=h.replace(re,'const IS_MOBILE = true; /* versión Switch */');
// 2) CSS: inset no existe en Safari 12; backdrop-filter con prefijo
h=h.replace(/<style([^>]*)>([\s\S]*?)<\/style>/g,(a,at,css)=>{
  css=css.replace(/([;{\s])inset:\s*([^;}\s]+)\s*(;|})/g,(m,p,v,e)=>`${p}top:${v};right:${v};bottom:${v};left:${v}${e}`);
  css=css.replace(/([;{\s])backdrop-filter:([^;}]+)/g,'$1-webkit-backdrop-filter:$2;backdrop-filter:$2');
  if(/inset:/.test(css)) throw 'queda inset';
  return `<style${at}>${css}</style>`;});
// 3) Polyfill de pointer events, lo primero del head
const poly=fs.readFileSync(__dirname+'/pe_poly.js','utf8');
acorn.parse(poly,{ecmaVersion:5});
if(!/<meta charset="utf-8">/i.test(h)) throw 'sin meta charset';
h=h.replace(/<meta charset="utf-8">/i,m=>m+'\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">\n<script>'+poly+'</script>');
// 4) JS a Safari 12
h=h.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g,(all,attr,code)=>{
  if(/application\/json|importmap/.test(attr)||!code.trim())return all;
  const r=es.transformSync(code,{target:'safari12',loader:'js',legalComments:'none',supported:{destructuring:true}});
  acorn.parse(r.code,{ecmaVersion:2018});
  return '<script'+attr+'>'+r.code.replace(/<\/script/gi,'<\/script')+'</script>';});
fs.writeFileSync(out,h);console.log('ok',n0,'->',h.length);
