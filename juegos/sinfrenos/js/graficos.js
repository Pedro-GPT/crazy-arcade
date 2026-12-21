// DIBUJO 1: texturas pintadas con canvas, llamas, humo, cielo, partículas y modelos.
(function (G) {
'use strict';
const THREE = G.THREE, R = Math.random;
const entre = (a, b) => a + R() * (b - a);
const NIEBLA = new THREE.Color(.36, .145, .06);
const tiempo = { value: 0 };

// ---------- texturas ----------
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function textura(c, color) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (color !== false) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function motas(g, w, h, n, cols, a, b) { for (let i = 0; i < n; i++) { g.fillStyle = cols[R() * cols.length | 0]; const s = entre(a, b); g.fillRect(R() * w, R() * h, s, s); } }
function grieta(x, y, ang, largo, ramas, out) {
  const pts = [[x, y]];
  for (let i = 0; i < largo; i++) {
    ang += entre(-.55, .55); x += Math.cos(ang) * 9; y += Math.sin(ang) * 9; pts.push([x, y]);
    if (ramas && R() < .12) grieta(x, y, ang + (R() < .5 ? 1 : -1) * entre(.5, 1.2), largo * .45, ramas - 1, out);
  }
  out.push(pts);
}
function trazar(g, gs, color, f) {
  g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
  for (const p of gs) for (let i = 1; i < p.length; i++) { g.lineWidth = f * (1.15 - i / p.length); g.beginPath(); g.moveTo(...p[i - 1]); g.lineTo(...p[i]); g.stroke(); }
}

// Calzada: 14 m de ancho por 28 m de largo
function texAsfalto() {
  const W = 1024, H = 2048, gr = [], ar = [];
  for (let i = 0; i < 13; i++) grieta(R() * W, R() * H, R() * 6.3, entre(10, 34) | 0, 2, gr);
  for (let i = 0; i < 5; i++) grieta(entre(150, W - 150), entre(150, H - 400), entre(1, 2.1), entre(14, 26) | 0, 1, ar);
  const color = lienzo(W, H, g => {
    g.fillStyle = '#37332f'; g.fillRect(0, 0, W, H);
    motas(g, W, H, 26000, ['#2b2825', '#45403b', '#524b44', '#1f1d1b', '#3b3631'], 1, 3);
    for (let i = 0; i < 26; i++) {
      const x = R() * W, y = R() * H, r = entre(40, 190), q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, R() < .6 ? 'rgba(8,6,5,.55)' : 'rgba(112,88,64,.28)'); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(20,18,17,.75)'; g.fillRect(R() * W, R() * H, entre(60, 200), entre(80, 260)); }
    g.fillStyle = 'rgba(206,188,150,.62)';
    for (let y = 0; y < H; y += 256) g.fillRect(W / 2 - 7, y + 30, 14, 140);
    g.fillRect(34, 0, 12, H); g.fillRect(W - 46, 0, 12, H);
    g.fillStyle = '#37332f'; g.globalAlpha = .8;
    for (let i = 0; i < 260; i++) { const k = [W / 2, 40, W - 40][R() * 3 | 0]; g.fillRect(k + entre(-14, 8), R() * H, entre(3, 14), entre(4, 36)); }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(12,10,9,.5)';
    for (let i = 0; i < 7; i++) {                                     // frenazos
      g.lineWidth = 13; const x = entre(120, W - 230), y = R() * H, d = entre(-120, 120);
      for (const o of [0, 105]) { g.beginPath(); g.moveTo(x + o, y); g.bezierCurveTo(x + o, y + 160, x + o + d, y + 260, x + o + d, y + 430); g.stroke(); }
    }
    for (let i = 0; i < 6; i++) {                                     // manchas
      const x = entre(80, W - 80), y = R() * H;
      for (let k = 0; k < 24; k++) {
        const a = R() * 6.3, r = Math.pow(R(), 2) * 80;
        g.fillStyle = `rgba(${60 + R() * 30 | 0},${8 + R() * 10 | 0},6,.55)`;
        g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, entre(2, 18) * (1 - r / 110), 0, 7); g.fill();
      }
    }
    trazar(g, gr, 'rgba(110,98,86,.3)', 8); trazar(g, gr, '#0f0c0a', 4.5); trazar(g, ar, '#080403', 17);
  });
  const brillo = lienzo(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    g.shadowColor = '#ff4a00'; g.shadowBlur = 26; trazar(g, ar, '#b32a00', 9); g.shadowBlur = 8; trazar(g, ar, '#ffa030', 4);
  });
  const relieve = lienzo(W / 2, H / 2, g => {
    g.scale(.5, .5); g.fillStyle = '#888'; g.fillRect(0, 0, W, H); motas(g, W, H, 16000, ['#777', '#999', '#a5a5a5', '#666'], 2, 5);
    trazar(g, gr, '#111', 8); trazar(g, ar, '#000', 20);
  });
  return { map: textura(color), emissiveMap: textura(brillo), bumpMap: textura(relieve, false) };
}
const texRuido = (base, cols, n, extra) => textura(lienzo(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); motas(g, w, h, n, cols, 1, 5); if (extra) extra(g, w, h); }));

// Fachada: 8 x 16 ventanas = 24 x 48 m
function texFachada(pared, junta, ardor) {
  const W = 512, H = 1024, cw = W / 8, ch = H / 16, luz = [];
  const color = lienzo(W, H, g => {
    g.fillStyle = pared; g.fillRect(0, 0, W, H);
    motas(g, W, H, 7000, ['rgba(0,0,0,.16)', 'rgba(255,220,180,.07)', 'rgba(30,15,5,.22)'], 2, 7);
    g.fillStyle = junta; for (let y = 0; y < 16; y++) g.fillRect(0, y * ch, W, 5);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const px = x * cw + 13, py = y * ch + 15, w = cw - 26, h = ch - 26, q = R();
      if (q < .06) {                                                  // boquete de cañonazo
        g.fillStyle = '#0b0705'; g.beginPath();
        for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, r = entre(26, 40); g.lineTo(px + w / 2 + Math.cos(a) * r, py + h / 2 + Math.sin(a) * r); }
        g.fill(); if (R() < .6) luz.push([px, py, w, h, 1]); continue;
      }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(px - 3, py - 3, w + 6, h + 7);
      g.fillStyle = q < .55 ? '#0d0b0b' : q < .8 ? '#1d2022' : '#15100d'; g.fillRect(px, py, w, h);
      if (q > .8) {                                                   // tapiada con tablones
        g.fillStyle = '#4b3524'; g.save(); g.translate(px + w / 2, py + h / 2);
        for (let k = -1; k < 2; k++) { g.rotate(entre(-.12, .12)); g.fillRect(-w / 2 - 4, k * 13 - 4, w + 8, 8); }
        g.restore();
      } else {
        g.strokeStyle = 'rgba(150,150,140,.3)'; g.lineWidth = 1.5; g.beginPath();
        for (let k = 0; k < 4; k++) { g.moveTo(px + R() * w, py); g.lineTo(px + w / 2, py + h * R()); g.lineTo(px + w * R(), py + h); }
        g.stroke();
      }
      if (R() < ardor) luz.push([px, py, w, h, R() < .5 ? 1 : .55]);
    }
    for (const [x, y, w] of luz) {                                    // hollín encima de cada ventana en llamas
      const q = g.createLinearGradient(0, y, 0, y - 95); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q; g.fillRect(x - 8, y - 95, w + 16, 97);
    }
    for (let i = 0; i < 24; i++) {
      const x = R() * W, y = R() * H, q = g.createLinearGradient(0, y, 0, y + 180); q.addColorStop(0, 'rgba(10,6,3,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = q; g.fillRect(x, y, entre(3, 16), 180);
    }
    const gr = []; for (let i = 0; i < 7; i++) grieta(R() * W, R() * H, entre(.6, 2.4), 24, 1, gr); trazar(g, gr, 'rgba(8,5,4,.9)', 4);
  });
  const em = lienzo(W, H, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (const [x, y, w, h, f] of luz) {
      const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, `rgba(150,36,4,${f})`); q.addColorStop(1, `rgba(255,150,40,${f})`);
      g.fillStyle = q; g.fillRect(x, y, w, h);
    }
  });
  return { map: textura(color), emissiveMap: textura(em) };
}
function cartel(txt, sub, fondo, tinta) {
  return textura(lienzo(512, 256, (g, w, h) => {
    g.fillStyle = fondo; g.fillRect(0, 0, w, h); g.strokeStyle = tinta; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = tinta; g.textAlign = 'center';
    let t = 88; do { t -= 4; g.font = `900 ${t}px Impact,"Arial Black",sans-serif`; } while (g.measureText(txt).width > w - 60);
    g.fillText(txt, w / 2, 128); g.font = '700 36px Arial,sans-serif'; g.fillText(sub, w / 2, 196);
    motas(g, w, h, 900, ['rgba(40,20,8,.5)', 'rgba(0,0,0,.4)', 'rgba(90,45,15,.5)'], 2, 9);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#0a0706'; g.beginPath(); g.arc(R() * w, R() * h, entre(5, 10), 0, 7); g.fill(); }
  }));
}

// ---------- unir piezas en una sola malla con color por vértice (una llamada de dibujo por objeto) ----------
const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color();
class Piezas {
  constructor() { this.p = []; this.n = []; this.c = []; }
  mete(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, ruido = .12) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(_m.compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s)); g.computeVertexNormals();
    _c.set(color); const P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 9) {
      const k = 1 + entre(-ruido, ruido);
      for (let j = 0; j < 9; j++) { this.p.push(P[i + j]); this.n.push(N[i + j]); }
      for (let j = 0; j < 3; j++) this.c.push(_c.r * k, _c.g * k, _c.b * k);
    }
    return this;
  }
  caja(c, w, h, d, ...r) { return this.mete(new THREE.BoxGeometry(w, h, d), c, ...r); }
  barra(c, a, b, g) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), geo = new THREE.BoxGeometry(g, d.length(), g);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return this.mete(geo, c, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
  }
  fin() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
}
function roca(r, f = .3) {
  const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position, m = {};
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), s = m[k] || (m[k] = entre(1 - f, 1 + f));
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * .8, p.getZ(i) * s);
  }
  return g;
}
// Superficie entre perfiles simétricos: da formas de chapa curvada
function loft(est) {
  const pos = [], uv = [], idx = [], m = est[0].p.length * 2 - 1;
  const uvde = (x, y, z) => uv.push(z * .23 + .5, y * .4 + x * .23);
  for (const e of est) for (const q of [...e.p.map(q => [-q[0], q[1]]), ...e.p.slice(0, -1).reverse()]) { pos.push(q[0], q[1], e.z); uvde(q[0], q[1], e.z); }
  for (let i = 0; i < est.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (const [k, inv] of [[0, 0], [est.length - 1, 1]]) {
    const b = pos.length / 3, e = k * m;
    for (let j = 0; j < m; j++) { const x = pos[(e + j) * 3], y = pos[(e + j) * 3 + 1], z = pos[(e + j) * 3 + 2]; pos.push(x, y, z); uv.push(x * .3 + .5, y * .4); }
    for (let j = 1; j < m - 1; j++) inv ? idx.push(b, b + j, b + j + 1) : idx.push(b, b + j + 1, b + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- sombreadores: llamas, humo y cielo ----------
const rgb = c => `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`;
const RUIDO = `
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ns(p)*.5+ns(p*2.03)*.25+ns(p*4.1)*.125+ns(p*8.2)*.0625;}
`;
// el plano siempre mira a la cámara, pero girando solo en vertical
const VERT_CARTEL = `
varying vec2 vUv;varying float vS,vD;
void main(){
  vUv=uv;vec3 c=modelMatrix[3].xyz;vS=fract(sin(dot(floor(c.xz*.5),vec2(12.98,78.23)))*437.5)*50.;
  vec3 d=cameraPosition-c;vec2 k=normalize(d.xz);vec2 e=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));
  vec3 w=c+vec3(k.y,0.,-k.x)*position.x*e.x+vec3(0.,1.,0.)*position.y*e.y;
  vD=length(d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
}`;
const matLlama = new THREE.ShaderMaterial({
  uniforms: { t: tiempo }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: VERT_CARTEL,
  fragmentShader: `uniform float t;varying vec2 vUv;varying float vS,vD;${RUIDO}
void main(){
  vec2 p=vUv;float x=(p.x-.5)*2.;x+=(ns(vec2(p.y*3.-t*2.2,vS))-.5)*.7*p.y;
  float f=fbm(vec2(x*2.2+vS,p.y*2.1-t*1.7));
  float m=1.-smoothstep(0.,1.,abs(x)*(1.+p.y*1.5));
  float a=m*(1.25-p.y)-(1.-f*1.75)*(.25+p.y*1.15);
  a=clamp(a*2.1,0.,1.)*smoothstep(0.,.06,p.y)*smoothstep(1.,.75,p.y);
  vec3 c=mix(vec3(.85,.1,.01),vec3(1.,.5,.07),smoothstep(.1,.6,a));c=mix(c,vec3(1.,.92,.5),smoothstep(.7,1.,a));
  gl_FragColor=vec4(c*a*1.25*exp(-vD*.0022),a);
}` });
const matHumo = new THREE.ShaderMaterial({
  uniforms: { t: tiempo }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT_CARTEL,
  fragmentShader: `uniform float t;varying vec2 vUv;varying float vS,vD;${RUIDO}
void main(){
  vec2 p=vUv;float x=(p.x-.5)*2.+p.y*p.y*.35;float an=.28+p.y*.6;
  float f=fbm(vec2(x*2.4+vS,p.y*3.5-t*.32));
  float a=(1.-smoothstep(an*.15,an,abs(x)+(f-.45)*.55))*smoothstep(0.,.12,p.y)*(1.-smoothstep(.45,1.,p.y))*.72;
  vec3 c=mix(vec3(.5,.17,.05),vec3(.045,.035,.034),smoothstep(0.,.35,p.y+f*.2));
  c=mix(c,${rgb(NIEBLA)},smoothstep(120.,480.,vD)*.75);
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}` });
const matCielo = new THREE.ShaderMaterial({
  uniforms: { t: tiempo }, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
  fragmentShader: `uniform float t;varying vec3 d;${RUIDO}
void main(){
  vec3 v=normalize(d);float y=v.y;float az=atan(v.x,-v.z);vec3 nb=${rgb(NIEBLA)};
  vec3 c=mix(nb*1.15,vec3(.16,.05,.035),smoothstep(.02,.35,y));c=mix(c,vec3(.028,.018,.028),smoothstep(.25,.85,y));
  vec2 q=v.xz/(abs(y)+.22);float f=fbm(q*1.6+t*.012)+.5*fbm(q*3.7-t*.02);
  c=mix(c,c*.22,smoothstep(.45,.95,f)*smoothstep(0.,.25,y));
  c+=vec3(.55,.13,.02)*(1.-smoothstep(.3,.62,f))*(1.-smoothstep(.02,.55,y))*.35;
  vec3 sol=normalize(vec3(.32,.2,-1.));float s=dot(v,sol);
  c+=vec3(1.,.35,.08)*pow(max(s,0.),40.)*.55;
  c=mix(c,vec3(1.,.42,.16),smoothstep(.9965,.9972,s)*(.95-.75*smoothstep(.5,.85,f)));
  for(int i=0;i<2;i++){
    float k=float(1-i);float e=26.+k*17.;float b=floor(az*e);
    float al=.035+.15*hs(vec2(b,k*7.+3.))*(1.-k*.3)+.05*k;al-=.035*step(.6,hs(vec2(floor(az*e*2.),4.)))*fract(az*e*2.);
    vec3 ed=mix(nb,vec3(.06,.03,.025),.75-.4*k);
    ed+=vec3(.9,.3,.04)*step(.965,hs(floor(vec2(az*e*6.,y*190.))+k))*.6;
    c=mix(c,ed,step(y,al)*smoothstep(-.06,.06,y)*(.9-.45*k));
  }
  c=mix(nb,c,smoothstep(-.05,.07,y));gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
const geoPlano = new THREE.PlaneGeometry(1, 1); geoPlano.translate(0, .5, 0);
geoPlano.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .5, 0), 1.2);
function plano(mat, orden, w, h, x, y, z) { const m = new THREE.Mesh(geoPlano, mat); m.scale.set(w, h, w); m.position.set(x, y, z); m.renderOrder = orden; return m; }
const llama = (...a) => plano(matLlama, 3, ...a), humo = (...a) => plano(matHumo, 2, ...a);

// ---------- partículas (chispas, ceniza, polvo, baba) ----------
class Particulas {
  constructor(n, aditiva) {
    this.n = n; this.i = 0; this.d = Array.from({ length: n }, () => ({ v: 0 }));
    const g = this.g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('col', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('tam', new THREE.BufferAttribute(new Float32Array(n), 1));
    this.esc = { value: 600 };
    this.malla = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { e: this.esc }, transparent: true, depthWrite: false, blending: aditiva ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 col;attribute float tam;uniform float e;varying vec4 c;
void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(tam*e/max(.3,-p.z),260.);gl_Position=projectionMatrix*p;if(col.a<=0.)gl_Position=vec4(9.,9.,9.,1.);}`,
      fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=(1.-smoothstep(${aditiva ? '.1' : '0.'},1.,d))*c.a;if(a<.01)discard;gl_FragColor=vec4(c.rgb,a);}` }));
    this.malla.frustumCulled = false; this.malla.renderOrder = 4;
  }
  // posición, velocidad, duración, tamaño, color, opacidad, gravedad, crecimiento
  echa(x, y, z, vx, vy, vz, T, s, r, g, b, a = 1, gr = 0, cr = 0) { this.d[this.i] = { v: T, T, x, y, z, vx, vy, vz, s, r, g, b, a, gr, cr }; this.i = (this.i + 1) % this.n; }
  paso(dt, o) {
    const P = this.g.attributes.position, C = this.g.attributes.col, T = this.g.attributes.tam;
    this.malla.position.copy(o);       // relativas al coche: no pierden precisión a kilómetros del origen
    for (let i = 0; i < this.n; i++) {
      const p = this.d[i]; if (p.v <= 0) { C.array[i * 4 + 3] = 0; continue; }
      p.v -= dt; p.vy -= p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = Math.max(0, p.v / p.T);
      P.array[i * 3] = p.x - o.x; P.array[i * 3 + 1] = p.y - o.y; P.array[i * 3 + 2] = p.z - o.z;
      C.array[i * 4] = p.r; C.array[i * 4 + 1] = p.g; C.array[i * 4 + 2] = p.b; C.array[i * 4 + 3] = p.a * Math.min(1, k * 2); T.array[i] = p.s + p.cr * (1 - k);
    }
    P.needsUpdate = C.needsUpdate = T.needsUpdate = true;
  }
  vaciar() { for (const p of this.d) p.v = 0; }
}

// ---------- modelos ----------
const matPieza = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: .12 });
const matPremio = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .6, emissive: 0xff8a10, emissiveIntensity: .16 });
const GEO = {}, M90 = Math.PI / 2;
const cil = (a, b, h, n) => new THREE.CylinderGeometry(a, b, h, n);
function rueda(p, c, x, y, z, r = .33) { p.mete(cil(r, r, .22, 12), '#14110f', x, y, z, 0, 0, M90); p.mete(cil(r * .55, r * .55, .24, 8), c, x, y, z, 0, 0, M90); }

function cocheQuemado(c1, c2) {
  const p = new Piezas(), A = [[0, .3], [.8, .3], [.88, .5], [.88, .75]];
  p.mete(loft([{ z: -2.1, p: [...A, [.8, .8], [0, .84]] }, { z: -1.95, p: [...A, [.84, .86], [0, .9]] }, { z: -.8, p: [...A, [.84, .96], [0, 1]] }, { z: 1.3, p: [...A, [.84, .98], [0, 1]] }, { z: 2.1, p: [...A, [.8, .88], [0, .9]] }]), c1, 0, 0, 0, 0, 0, 0, .25);
  p.mete(loft([{ z: -.75, p: [[.78, .95], [.76, .98], [0, 1]] }, { z: -.2, p: [[.78, .95], [.6, 1.3], [0, 1.33]] }, { z: .75, p: [[.78, .95], [.6, 1.34], [0, 1.37]] }, { z: 1.4, p: [[.78, .95], [.74, .98], [0, 1]] }]), '#0c0a0a', 0, 0, 0, 0, 0, 0, .3);
  p.caja(c2, 1.2, .05, .95, 0, 1.37, .28, 0, 0, .04);
  for (const x of [-.7, .7]) { p.barra(c2, [x, .97, -.75], [x * .86, 1.35, -.2], .06); p.barra(c2, [x, .97, 1.4], [x * .86, 1.36, .75], .07); p.barra(c2, [x, .97, .3], [x * .86, 1.36, .3], .06); }
  p.caja(c2, .9, .04, .9, .1, 1.02, -1.4, -.25, .12, .05);
  for (const z of [-1.3, 1.3]) for (const x of [-.8, .8]) if (R() < .8) rueda(p, '#3b322b', x, .3, z);
  p.caja('#241d19', 1.7, .16, .14, 0, .4, -2.12, 0, .06, .05).caja('#241d19', 1.7, .16, .14, 0, .42, 2.12);
  return p.fin();
}
function modelos() {
  GEO.coche = [['#4a2e22', '#2a1c17'], ['#3a4347', '#22272a'], ['#5c5344', '#332c24'], ['#612019', '#2d1310']].map(c => cocheQuemado(...c));
  let p = new Piezas();
  p.caja('#6d6a60', 2.15, 1.7, 3.6, 0, 1.4, .85, 0, 0, 0, .2).caja('#5e5b52', 2.05, 1.15, 1.5, 0, 1.05, -1.8, 0, 0, 0, .2).caja('#0b0a0a', 1.9, .55, 1.1, 0, 1.75, -1.65).caja('#8a2f1d', 2.18, .22, 3.62, 0, 1.3, .85).caja('#26211d', 2.1, .2, .15, 0, .5, -2.6);
  for (const z of [-1.7, 1.6]) for (const x of [-1, 1]) rueda(p, '#4a4038', x, .38, z, .4);
  GEO.furgon = [p.fin()];
  p = new Piezas();
  p.caja('#7d5a1e', 2.55, 2.1, 10.3, 0, 1.75, 0, 0, 0, 0, .2).caja('#3a2c18', 2.45, .18, 10.1, 0, 2.85, 0).caja('#2a2018', 2.58, .25, 10.35, 0, .75, 0);
  for (let i = 0; i < 7; i++) for (const x of [-1.27, 1.27]) p.caja(i % 3 ? '#0d0b0b' : '#2b1508', .05, .8, 1.15, x, 2.15, -4.2 + i * 1.4);
  p.caja('#0d0b0b', 2.2, 1, .06, 0, 2.05, -5.17).caja('#0d0b0b', 2.2, .8, .06, 0, 2.2, 5.17);
  for (const z of [-3.4, 3.2]) for (const x of [-1.15, 1.15]) rueda(p, '#3b322b', x, .48, z, .5);
  GEO.bus = [p.fin()];
  p = new Piezas();
  const eh = new THREE.ExtrudeGeometry(new THREE.Shape([[-.35, 0], [.35, 0], [.35, .12], [.16, .35], [.11, .8], [-.11, .8], [-.16, .35], [-.35, .12]].map(q => new THREE.Vector2(...q))), { depth: 3.2, bevelEnabled: false }); eh.translate(0, 0, -1.6);
  p.mete(eh, '#8b8278', 0, 0, 0, 0, M90, 0, .16);
  for (let i = 0; i < 5; i++) for (const k of [-1, 1]) p.caja(i % 2 ? '#c9b48a' : '#a32914', .62, .14, .02, -1.25 + i * .62, .55, .15 * k, -.12 * k);
  GEO.hormigon = [p.fin()];
  p = new Piezas();
  p.mete(cil(.1, .17, 8.6, 8), '#55504a', 0, .18, 0, 0, 0, M90).caja('#3b3733', .5, .4, .5, -4.35, .2, 0, 0, .2, .2).barra('#55504a', [4.2, .2, 0], [4.5, .3, .9], .12).caja('#ffb35c', .3, .1, .6, 4.55, .3, 1.1, .1, .3);
  GEO.farola = [p.fin()];
  GEO.escombro = [0, 1].map(() => {
    const p = new Piezas();
    for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = R(), r = entre(.2, .6) * (1.2 - d * .6); p.mete(roca(r), ['#6c5f52', '#544a41', '#7c4a35', '#463d36'][i % 4], Math.cos(a) * d, r * .45 + (1 - d) * .45, Math.sin(a) * d, R() * 3, R() * 3); }
    p.caja('#746759', 1.6, .18, 1.1, .2, .85, .1, .35, .4, .3); const sil = silueta(p.p);      // los hierros sueltos no cuentan como choque
    for (let i = 0; i < 5; i++) p.barra('#5f3219', [entre(-.7, .7), .4, entre(-.7, .7)], [entre(-1.1, 1.1), entre(1, 1.5), entre(-1.1, 1.1)], .035);
    const g = p.fin(); g.userData = sil; return g;
  });
  const bidon = (c, d) => { const p = new Piezas(); p.mete(cil(.29, .29, .88, 12), c, 0, .44, 0, 0, 0, 0, .22); for (const y of [.04, .3, .6, .86]) p.mete(cil(.31, .31, .04, 12), d, 0, y, 0); return p; };
  GEO.bidon = [bidon('#3f5358', '#2a3437').fin()];
  GEO.rojo = [bidon('#c02812', '#5f140a').caja('#ffc233', .34, .3, .02, 0, .46, .285).caja('#ffc233', .34, .3, .02, 0, .46, -.285).fin()];
  GEO.cono = [new Piezas().caja('#1c1816', .42, .05, .42, 0, .03, 0).mete(new THREE.ConeGeometry(.16, .58, 10), '#d8541a', 0, .32, 0).mete(cil(.08, .112, .13, 10), '#cbbfae', 0, .34, 0).fin()];
  p = new Piezas().caja('#7c5a36', .84, .74, .84, 0, .4, 0, 0, 0, 0, .25); for (const y of [.08, .72]) p.caja('#59402a', .9, .12, .9, 0, y, 0);
  GEO.caja = [p.fin()];
  p = new Piezas(); for (let i = 0; i < 4; i++) p.mete(new THREE.TorusGeometry(.33, .12, 7, 14), '#1c1a19', entre(-.06, .06), .11 + i * .2, entre(-.06, .06), M90 + entre(-.05, .05));
  GEO.neumatico = [p.fin()];
  p = new Piezas(); for (let i = 0; i < 6; i++) p.caja(i % 2 ? '#d2c5ae' : '#b5301a', .37, .24, .05, -.92 + i * .37, .82, 0); p.caja('#8b8073', 2.2, .1, .04, 0, .45, 0);
  for (const x of [-.9, .9]) p.barra('#4b443d', [x, 0, -.25], [x, .95, 0], .06).barra('#4b443d', [x, 0, .25], [x, .95, 0], .06);
  GEO.valla = [p.fin()];
  // premios
  p = new Piezas().mete(cil(.34, .34, .2, 6), '#e0b04a', 0, .3, 0).mete(cil(.16, .16, .62, 8), '#c9974a', 0, -.06, 0); for (let i = 0; i < 4; i++) p.mete(new THREE.TorusGeometry(.17, .025, 4, 10), '#8d6427', 0, -.32 + i * .12, 0, M90);
  GEO.tornillo = [p.fin()];
  p = new Piezas().caja('#b9c4c9', .2, 1, .1); for (const y of [.6, -.6]) p.mete(new THREE.TorusGeometry(.2, .085, 6, 8, 4.6), '#dfe8ec', 0, y, 0, 0, 0, y > 0 ? 2.4 : -.75);
  GEO.llave = [p.fin()];
  // zombis: cuerpo, brazo y pierna por separado para que anden
  GEO.zombi = [['#5f7a3c', '#4a3b52', '#2c2f38'], ['#7b8a52', '#7a3323', '#3d3226'], ['#56704a', '#8a8171', '#23282f'], ['#8a9463', '#35505a', '#4a3a26'], ['#667f4a', '#b5862c', '#1f1c1c']].map(([piel, ropa, pant], k) => {
    const osc = '#4b0f0c', b = new Piezas();
    b.mete(cil(.24, .19, .58, 7), ropa, 0, 1.1, 0, .12, 0, entre(-.06, .06), .2).mete(cil(.2, .2, .18, 7), pant, 0, .8, 0).mete(cil(.07, .08, .12, 6), piel, 0, 1.43, .03).mete(roca(.18, .1), piel, 0, 1.6, .06, 0, 0, .18, .1);
    b.caja(osc, .17, .05, .05, .02, 1.53, .2, .3, 0, .15).caja(osc, .18, .2, .03, .05, 1.1, .21, .1, 0, .4);
    for (const x of [-.065, .065]) b.mete(new THREE.SphereGeometry(.03, 6, 5), new THREE.Color(5, 4, .7), x, 1.64, .2, 0, 0, 0, 0);
    if (k % 2) b.mete(roca(.16, .2), '#1d1512', 0, 1.71, 0, 0, 0, 0, .3); else b.caja(osc, .12, .1, .1, -.08, 1.7, .02, .3, .4, 0);
    const br = new Piezas().caja(ropa, .11, .26, .12, 0, -.1, 0).caja(piel, .085, .4, .085, 0, -.4, 0).caja(piel, .1, .12, .05, 0, -.63, .01);
    const pi = new Piezas().caja(pant, .15, .48, .16, 0, -.2, 0).caja(k === 2 ? piel : pant, .125, .36, .13, 0, -.56, 0).caja('#17120f', .13, .09, .25, 0, -.76, .05);
    return { cuerpo: b.fin(), brazo: br.fin(), pierna: pi.fin() };
  });
  GEO.rocas = [0, 1, 2].map(() => { const p = new Piezas(); for (let i = 0; i < 5; i++) { const r = entre(.15, .42); p.mete(roca(r), ['#4b443d', '#342f2b', '#5e4a3c'][i % 3], entre(-.7, .7), r * .3, entre(-.5, .5), R() * 3, R() * 3); } return p.fin(); });
  GEO.farolaPie = new Piezas().mete(cil(.08, .14, 7.4, 7), '#35312d', 0, 3.7, 0).barra('#35312d', [0, 7.3, 0], [1.9, 7.8, 0], .1).caja('#2b2724', .7, .12, .28, 2.1, 7.78, 0).fin();
  p = new Piezas().barra('#3d2a1c', [0, 0, 0], [.1, 2.6, .1], .28);
  for (let i = 0; i < 7; i++) { const a = i * 2.4, y = 1.4 + i * .2; p.barra('#2e2017', [.08, y, .05], [Math.cos(a) * entre(.7, 1.5), y + entre(.6, 1.5), Math.sin(a) * entre(.7, 1.5)], .09); }
  GEO.arbol = p.fin();
}
// Silueta desde arriba de lo que de verdad puede tocar la carrocería: envolvente convexa de los vértices por encima de 25 cm
function silueta(p) {
  const v = []; let alto = 0; for (let i = 0; i < p.length; i += 3) { alto = Math.max(alto, p[i + 1]); if (p[i + 1] > .25) v.push([p[i], p[i + 2]]); }
  v.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const media = l => { const h = []; for (const q of l) { while (h.length > 1 && giro(h[h.length - 2], h[h.length - 1], q) <= 1e-6) h.pop(); h.push(q); } h.pop(); return h; };
  return { planta: [...media(v), ...media([...v].reverse())], alto };
}
function zombi(k) {
  const g = new THREE.Group(), z = GEO.zombi[k % GEO.zombi.length], c = new THREE.Mesh(z.cuerpo, matPieza), e = []; c.castShadow = true; g.add(c);
  for (const x of [-.29, .29]) { const b = new THREE.Mesh(z.brazo, matPieza); b.position.set(x, 1.33, .03); g.add(b); e.push(b); }
  for (const x of [-.11, .11]) { const b = new THREE.Mesh(z.pierna, matPieza); b.position.set(x, .8, 0); b.castShadow = true; g.add(b); e.push(b); }
  g.userData = { e, c }; return g;
}

G.Graficos = { THREE, entre, NIEBLA, tiempo, texAsfalto, texRuido, texFachada, cartel, grieta, trazar, Piezas, roca, llama, humo, matCielo, Particulas, matPieza, matPremio, GEO, modelos, zombi, lienzo, textura, motas, loft };
})(window);
