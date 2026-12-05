/* Sin WebGL no hay 3D: aviso en vez de pantalla negra */
(function(){
  try{ var c=document.createElement('canvas'); if (c.getContext('webgl') || c.getContext('experimental-webgl')) return; }catch(e){}
  window.__noGL = true;
  document.addEventListener('DOMContentLoaded', function(){
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:99999;background:#05060a;color:#f3f0e6;font:22px/1.5 sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;padding:30px';
    d.innerHTML = '<div>Este navegador no tiene 3D (WebGL).<br>El juego no puede funcionar aqu\u00ed.<br><br><a href="./" style="color:#ffb000">Volver a la lista</a></div>';
    document.body.appendChild(d);
  });
})();
