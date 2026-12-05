/* Mar de Coca en Switch (Safari 12): piezas que faltan en ese navegador */
(function(){
  var W = window;
  if (!W.globalThis) W.globalThis = W;
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', {configurable:true, writable:true, value:function(i){ i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; }});
  if (!String.prototype.at) Object.defineProperty(String.prototype, 'at', {configurable:true, writable:true, value:function(i){ i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this.charAt(i) || undefined; }});
  if (!Object.fromEntries) Object.fromEntries = function(it){ var o = {}; Array.from(it).forEach(function(p){ o[p[0]] = p[1]; }); return o; };
  function rc(){ while (this.firstChild) this.removeChild(this.firstChild); if (arguments.length) this.append.apply(this, arguments); }
  if (!Element.prototype.replaceChildren) Element.prototype.replaceChildren = rc;
  if (!DocumentFragment.prototype.replaceChildren) DocumentFragment.prototype.replaceChildren = rc;
  // Sonido: Safari 12 solo tiene webkitAudioContext y no tiene StereoPanner
  if (!W.AudioContext && W.webkitAudioContext) W.AudioContext = W.webkitAudioContext;
  var AC = W.AudioContext;
  if (AC){
    var P = AC.prototype;
    if (!P.createStereoPanner) P.createStereoPanner = function(){
      var g = this.createGain(), f = function(){ return this; };
      g.pan = {value:0, setValueAtTime:f, setTargetAtTime:f, linearRampToValueAtTime:f, exponentialRampToValueAtTime:f, cancelScheduledValues:f};
      return g;
    };
    var AN = W.AudioNode && W.AudioNode.prototype, con = AN && AN.connect;
    if (con) AN.connect = function(d){ var r = con.apply(this, arguments); return r === undefined ? d : r; };
  }
})();
