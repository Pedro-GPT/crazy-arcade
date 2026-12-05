/* Switch (Safari 12): no hay Pointer Events. Se crean a partir de toques y ratón. */
(function(){
  if (window.PointerEvent) return;
  window.PointerEvent = function(){};
  var tgt = {}, lastTouch = 0;
  function fire(type, el, src, id, kind){
    if (!el || !el.dispatchEvent) return false;
    var ev = document.createEvent('Event'); ev.initEvent(type, true, true);
    ev.pointerId = id; ev.pointerType = kind; ev.isPrimary = true; ev.button = 0; ev.buttons = type === 'pointerup' ? 0 : 1;
    ev.clientX = src.clientX; ev.clientY = src.clientY; ev.pageX = src.pageX; ev.pageY = src.pageY;
    el.dispatchEvent(ev);
    return ev.defaultPrevented;
  }
  function onTouch(type){
    return function(e){
      lastTouch = Date.now();
      var stop = false, ts = e.changedTouches;
      for (var i = 0; i < ts.length; i++){
        var t = ts[i], id = t.identifier + 2;
        var el = type === 'pointerdown' ? t.target : (tgt[id] || t.target);
        if (type === 'pointerdown') tgt[id] = el;
        if (fire(type, el, t, id, 'touch')) stop = true;
        if (type === 'pointerup' || type === 'pointercancel') delete tgt[id];
      }
      if (stop && e.cancelable) e.preventDefault();
    };
  }
  var o = {capture: true, passive: false};
  document.addEventListener('touchstart', onTouch('pointerdown'), o);
  document.addEventListener('touchmove', onTouch('pointermove'), o);
  document.addEventListener('touchend', onTouch('pointerup'), o);
  document.addEventListener('touchcancel', onTouch('pointercancel'), o);
  var down = null;
  function onMouse(type){
    return function(e){
      if (Date.now() - lastTouch < 1000) return;
      var el = type === 'pointerdown' ? e.target : (down || e.target);
      if (type === 'pointerdown') down = el;
      if (type === 'pointermove' && !down) el = e.target;
      if (fire(type, el, e, 1, 'mouse')) e.preventDefault();
      if (type === 'pointerup') down = null;
    };
  }
  document.addEventListener('mousedown', onMouse('pointerdown'), true);
  document.addEventListener('mousemove', onMouse('pointermove'), true);
  document.addEventListener('mouseup', onMouse('pointerup'), true);
})();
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
