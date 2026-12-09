// Registro de visitas para los juegos abiertos fuera del portal: botón "Pestaña nueva" o enlace directo.
// Cada juego lo carga con: <script src="https://pedro-gpt.github.io/crazy-arcade/visitas.js" data-juego="CÓDIGO" defer></script>
// Usa el mismo código de persona y el mismo nombre que el portal (todas las webs están en pedro-gpt.github.io).
(function(){
  var yo=document.currentScript;
  var juego=yo&&yo.getAttribute('data-juego');
  if(!juego)return;
  // Dentro del portal el juego va en un marco y ya lo cuenta el portal: aquí no se cuenta para no sumarlo dos veces.
  if(window.top!==window)return;

  var local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var API=local?'http://localhost:8787':'https://crazy-arcade-visitas.crazy-arcade-visitas.workers.dev';
  var CADA_MS=60000;
  function leer(k){try{return localStorage.getItem(k);}catch(e){return null;}}

  // Solo cuenta a quien ya ha pasado por el portal (allí ve el aviso y puede decir "No contar mis visitas").
  var persona=leer('ca_persona');
  if(!persona||leer('ca_no_contar')==='1')return;

  function codigo(){
    if(crypto.randomUUID)return crypto.randomUUID();
    return [].map.call(crypto.getRandomValues(new Uint8Array(16)),function(b){return ('0'+b.toString(16)).slice(-2);}).join('');
  }
  var sesion=codigo(),acumulado=0,desde=0,enviado=-1;
  function pausar(){if(desde){acumulado+=performance.now()-desde;desde=0;}}
  function seguir(){if(!desde&&!document.hidden)desde=performance.now();}
  function segundos(){return Math.round((acumulado+(desde?performance.now()-desde:0))/1000);}
  function enviar(){
    var seg=segundos();
    if(seg===enviado)return;
    enviado=seg;
    var e={s:sesion,p:persona,j:juego,seg:seg},n=leer('ca_nombre');
    if(n)e.n=n;
    var cuerpo=JSON.stringify(e);
    try{if(navigator.sendBeacon&&navigator.sendBeacon(API+'/evento',cuerpo))return;}catch(x){}
    try{fetch(API+'/evento',{method:'POST',body:cuerpo,keepalive:true}).catch(function(){});}catch(x){}
  }

  seguir();
  enviar();
  setInterval(function(){if(!document.hidden)enviar();},CADA_MS);
  // Al ocultar la pestaña se envía lo acumulado: en móvil es el último momento seguro.
  document.addEventListener('visibilitychange',function(){if(document.hidden){pausar();enviar();}else seguir();});
  window.addEventListener('pagehide',function(){pausar();enviar();});
  window.addEventListener('pageshow',seguir);
})();
