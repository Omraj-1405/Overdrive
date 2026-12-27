// OVERDRIVE | lightweight WebGL 2 renderer. Geometry is measured in metres.
'use strict';
const $ = (id) => document.getElementById(id),
  cv = $('scene');
const gl = cv.getContext('webgl2', {
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
if (!gl) {
  $('compat').hidden = false;
  throw new Error('WebGL 2 required');
}
const PI = Math.PI,
  TAU = PI * 2,
  { sin, cos, atan, abs, min, max, exp, sqrt, floor, round, pow } = Math;
const clamp = (a, l = 0, h = 1) => Math.max(l, Math.min(h, a)),
  lerp = (a, b, t) => a + (b - a) * t,
  damp = (a, b, k, t) => lerp(a, b, 1 - Math.exp(-k * t));
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1)),
  mix3 = (a, b, t) => a.map((e, i) => lerp(e, b[i], t)),
  rgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1],
  zero = [0, 0, 0];
function basis(yaw = 0, pitch = 0, roll = 0) {
  const r = [cos(yaw), 0, sin(yaw)],
    b = [-sin(yaw) * cos(pitch), -sin(pitch), cos(yaw) * cos(pitch)],
    u = cross(b, r);
  return [
    ...add(mul(r, cos(roll)), mul(u, sin(roll))),
    ...add(mul(u, cos(roll)), mul(r, -sin(roll))),
    ...b,
  ];
}
function dir(m, v) {
  return [0, 1, 2].map((i) => m[i] * v[0] + m[i + 3] * v[1] + m[i + 6] * v[2]);
}
function matrix(a, b) {
  return [...dir(a, b.slice(0, 3)), ...dir(a, b.slice(3, 6)), ...dir(a, b.slice(6))];
}
function shader(vs, fs) {
  const p = gl.createProgram();
  for (let [s, k] of [
    [vs, gl.VERTEX_SHADER],
    [fs, gl.FRAGMENT_SHADER],
  ]) {
    let o = gl.createShader(k);
    gl.shaderSource(o, '#version 300 es\nprecision highp float;\n' + s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
    gl.deleteShader(o);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  let u = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    let key = gl.getActiveUniform(p, i).name;
    u[key] = gl.getUniformLocation(p, key);
  }
  return { p, u };
}
const common = `
uniform vec3 cam,side,up,fw,sun,sky,haze,sunset,light;
uniform vec2 shift,lens;
uniform float night,clock,mode;
uniform vec3 headPos,headDir;
uniform sampler2D noiseTex;
float noise(vec2 p){return texture(noiseTex,p/256.).r;}
float fBm(vec2 p){return .52*noise(p)+.27*noise(p*2.12)+.135*noise(p*4.31)+.075*noise(p*8.3);}
vec3 atmosphere(vec3 r){
 float s=max(dot(sun,r),0.);
 float t=clamp(r.y*3.74,0.,1.);
 vec3 h=mix(haze,sunset,clamp(s*s*s*.83+.13,0.,1.));
 vec3 c=mix(h,sky,pow(t,.78));
 c=mix(c,sky*.54,pow(max(r.y,0.),1.45));
 return c+light*(pow(s,9.)*.092+pow(s,60.)*.11+pow(s,330.)*.22);
}
`;
const skyProgram = shader(
  `
out vec2 screen;
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);screen=p;gl_Position=vec4(p,1.,1.);}
`,
  common +
    `
in vec2 screen;
out vec4 frag;
void main(){
 vec2 h=(screen-shift)/lens;vec3 r=normalize(fw+side*h.x+up*h.y);
 float s=max(dot(sun,r),0.);
 vec3 c=atmosphere(r);
 vec2 cloudUV=(r.xz/(abs(r.y)+.065))*vec2(1.3,3.8)+vec2(clock*.002,36.);
 float cloud=fBm(cloudUV);
 float alpha=smoothstep(.49,.74,cloud)*smoothstep(.012,.23,r.y);
 c=mix(c,mix(mix(vec3(.99,.73,.63),vec3(1.),s),vec3(.27,.12,.45),night),alpha*.76);
 c+=light*(1.-smoothstep(.028,.029,length(r-sun)))*vec3(1.25,1.18,1.)+light*.45*pow(s,1100.);
 if(night>.1 && r.y>.05){
  vec2 star=r.xy*400.;float n=noise(floor(star)+.5);
  c+=smoothstep(.993,1.,n)*(1.-smoothstep(.02,.32,length(fract(star)-.5)))*.9;
 }
 float ang=atan(r.x,-r.z);
 if(r.y<.32){
  for(int i=0;i<4;i++){
   float j=float(i);float a=ang*6.2+32.*j+mode*15.;
   float rough=fBm(vec2(a,3.45*j))+.14*noise(vec2(a*6.,1.+j))+.048*noise(vec2(a*26.,1.+j));
   float ht=(rough-.37)*(.37-.056*j)+.011;
   ht*=mix(.22,1.4,smoothstep(.04,.9,abs(sin(ang-.52))))+step(1.5,mode)*.4;
   ht=max(-.007,ht);
   vec3 rock=mix(vec3(.42,.315,.50),vec3(.075,.15,.25),j/3.);
   if(mode==3.)rock=mix(vec3(.99),vec3(.47,.61,.75),j/3.);else if(mode==5.)rock=mix(vec3(.26,.11,.16),vec3(.61,.22,.12),j/3.);else if(mode==2.)rock=mix(vec3(.86,.44,.28),vec3(.43,.19,.16),j/3.);
   rock=mix(rock,vec3(.078,.052,.2),night*.85);
   rock=mix(rock,mix(haze,sunset,s*s),(.49-.113*j)+.21*pow(s,10.));
   rock+=light*.11*pow(s,60.);
   if(r.y<ht)c=rock;
  }
 }
 if(r.y<-.018){
  vec2 pos=r.xz/(-r.y);
  float sparkle=noise(pos*vec2(4.,28.)+vec2(0.,clock*.46))*.65+noise(pos*vec2(12.,63.)-clock*.37)*.35;
  float path=pow(max(0.,dot(normalize(r.xz),normalize(sun.xz))),35.);
  c=mix(vec3(.017,.27,.39),haze,.23+sparkle*.32);
  c=mix(c,vec3(.035,.067,.17)+sky*.32* sparkle,night);
  c+=light*(sparkle*path*.46+smoothstep(.52,.8,sparkle)*path*.85);
  if(mode==3.)c=vec3(.79,.85,.92)*(.93+sparkle*.06);else if(mode==5.)c=mix(vec3(.20,.05,.03),vec3(1.,.24,.01),sparkle);else if(mode==2.)c=vec3(.64,.34,.19)*(sparkle*.25+.7);
 }
 float halo=pow(s,92.)*.17+pow(s,17.)*.09;
 c+=light*halo*smoothstep(-.015,.12,r.y);
 c+=(noise(gl_FragCoord.xy)-.5)*.007;
 frag=vec4(c,1.);
}`
);
const worldProgram = shader(
  common +
    `
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in vec3 params;
uniform mat3 basis;
uniform vec3 origin;
out vec3 pos,N,C;
out vec2 uv;
flat out int type;
void main(){
 pos=origin+basis*position;N=basis*normal;C=tint;type=int(params.x+.1);uv=params.yz;
 vec3 v=pos-cam;float z=dot(fw,v);
 gl_Position=vec4(vec2(dot(v,side),dot(v,up))*lens+shift*z,z*1.00018-.18002,z);
}`,
  common +
    `
in vec3 pos,N,C;
in vec2 uv;
flat in int type;
out vec4 frag;
uniform sampler2D labels;
uniform vec3 paint;
uniform float fade;
uniform float shieldPulse;
vec3 env(vec3 r){
 float y=r.y;
 vec3 upper=mix(haze,sky,smoothstep(0.,.64,y));
 vec3 below=mix(vec3(.086,.09,.128),vec3(.31,.31,.35),(1.-smoothstep(-.98,-.20,y)));
 below*=1.-.62*night;
 float strip=sin(atan(r.x,r.z)*17.+pos.z*.15)*.04;
 vec3 c=mix(below,upper,smoothstep(.06+strip,.10+strip,y));
 c+=vec3(.25,.25,.27)*(1.-smoothstep(.0,.047,abs(y+.2)))*(.78+.22*sin(r.x*15.));
 c+=light*pow(max(0.,dot(r,sun)),24.)*1.05;
 return c;
}
void main(){
 vec3 V=normalize(cam-pos);vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 float nl=max(0.,dot(n,sun));float f=pow(1.-max(0.,dot(n,V)),3.);
 
 vec3 r=reflect(-V,n);
 vec3 l=vec3(.63,.68,.80)+.2*n.y+nl*light*.52;
 l=mix(l,vec3(.38,.43,.7)+.3*n.y+nl*light*.54,night);
 vec3 c=C*l;float alpha=1.;
 if(type==1 || type==2 || type==3 || type==14){
  vec3 field=env(r);
  float hl=max(dot(r,sun),0.);
  if(type==1 || type==14){
   vec3 base=type==1?paint*C:C;
   float band=smoothstep(-.08,.28,n.y);
   c=base*(.64+.41*band+.34*nl+.15*n.y)*mix(vec3(1.,.98,1.),vec3(.69,.64,1.),night);
   c+=base*.09*pow(max(n.y,0.),4.);
   c*=.95+.17*smoothstep(.0,.05,r.y);
   c=mix(c,field,.15+f*.55);
   float clearcoat=pow(max(0.,1.-abs(r.y-.098-.018*sin(pos.x*1.4+pos.z*.83))),68.);
   c+=mix(vec3(.81,.91,1.),vec3(.34,.78,1.),night)*clearcoat*(.11+.38*f);
   c+=light*pow(hl,110.)*.4;
   c*=mix(.74,1.,smoothstep(-.7,.18,n.y));
   c+=field*pow(max(0.,1.-abs(r.y-.22)),32.)*.32;
   c+=light*(pow(hl,50.)*.39+pow(hl,400.)*.7);
   c+=night*mix(vec3(1.,.04,.21),vec3(.03,.64,1.),smoothstep(-.49,.51,r.x))*smoothstep(.74,.96,abs(r.x))*.36;
   c+=night*vec3(.22,.18,.36)*max(0.,r.y)*smoothstep(.74,1.,sin(pos.z*.8));
   c+=vec3(.17,.18,.22)*smoothstep(.99,1.,dot(r,normalize(vec3(-.8,.42,.13))));
  }else if(type==2){
   c=mix(C*.45,field,.23+f*.62)+light*pow(hl,220.)*.54;
   c*=vec3(.56,.76,.99);c+=vec3(.11,.14,.17)*(1.-smoothstep(.0,.08,abs(r.y-.052)));
  }else c=C*(.24+.85*field)+.6*pow(hl,120.);
 }else if(type==4){
  vec2 map=pos.xz;
  float d=length(cam-pos);
  float grit=(noise(map*58.)-.5)*.17+(noise(map*13.)-.5)*.09+(noise(map*2.)-.5)*.051;
  float streak=noise(vec2(uv.x*8.,pos.z*.061))-.5;
  float outEdge=smoothstep(7.2,9.8,abs(uv.x));
  float rubber=smoothstep(.62,1.,cos(uv.x*3.14159));
  c=C+grit*(.92-.66*smoothstep(8.,54.,d))+streak*.05-.029*rubber;
  c*=1.-outEdge*.53;
  c*=mix(vec3(1.),vec3(.45,.43,.61),night);
  c+=vec3(.38,.47,.58)*f*.21;
  c+=light*pow(max(0.,dot(r,sun)),29.)*(.21+grit*.93+streak*.08);
  vec3 neons=mix(vec3(.95,.02,.22),vec3(.0,.72,1.),step(.0,uv.x));
  float reflectMask=clamp(streak*.5+grit+.76,0.,1.);
  float brightness=max(night,1.-smoothstep(.125,.18,C.r));
  float shine=(.48+.36*pow(.5+.5*sin(pos.z*.78),3.))*reflectMask;
  c+=brightness*pow(abs(uv.x)*.103,2.45)*neons*shine*.64;
  c+=night*pow(clamp(1.-abs(abs(uv.x)-5.75)*.22,0.,1.),3.)*shine*vec3(.065,.095,.21);
  c+=.024*brightness*vec3(.6,.64,1.)*cos(pos.z*.7854);
  c+=.031*vec3(.8,.89,.99)*reflectMask*pow(.5+.5*sin(uv.x*2.37),6.);
  c*=1.-.15*pow(abs(uv.x)*.105,2.);
  // Twin cones are projected in road space, so they follow the cockpit in curves.
  vec2 offset=pos.xz-headPos.xz;
  float front=dot(offset,headDir.xz);
  float lateral=dot(offset,vec2(-headDir.z,headDir.x));
  float beam=1.-smoothstep(0.,1.5+max(front,0.)*.14,abs(abs(lateral)-.77));
  beam*=smoothstep(.4,2.,front)*(1.-smoothstep(4.,37.,front));
  c+=vec3(.36,.51,.68)*beam*beam*brightness*(.72+reflectMask*.38);
  float lamp=exp2(-abs(abs(lateral)-.81)*1.8-abs(front+3.9)*.73);
  c+=vec3(.74,.035,.012)*lamp*brightness;
  c*=1.-.10*(1.-smoothstep(.07,.51,abs(abs(uv.x)-.92)))*(1.-smoothstep(6.,52.,d));
if(mode==4.){
  float pool=smoothstep(.39,.64,noise(map*.37)+grit*.4);
  c=mix(c,env(r)*.54, pool*clamp(f*.49,0.,.48));
  float wet=clamp(.65+noise(map*.72)*.48+grit,0.,1.); float streaks=pow(.5+.5*sin(uv.y*.33+sin(uv.x*2.)+.14*streak),5.);c+=neons*(.10+.67*streaks)*wet*pow(.23+abs(uv.x)*.07,1.6);c+=vec3(.27,.44,.67)*pow(f,2.)*wet;}
if(mode==3.)c=mix(c,vec3(.83,.91,.99)+grit,.18+outEdge*.59);
if(mode==5.)c+=vec3(.92,.12,.01)*outEdge*(.52+grit);
 
 }else if(type==5)c=C;
 else if(type==6){
  vec2 q=abs(uv*2.-1.);
  alpha=(1.-smoothstep(.4,1.,length(max(q-.35,0.))/.65))*.92;
  c=C;
 }else if(type==7){
  vec2 grid=uv*vec2(.59,.41);vec2 cell=fract(grid);
  float w=step(.09,cell.x)*step(.26,cell.y)*step(cell.y,.82);
  float k=noise(floor(grid)+.5);
  c=mix(c,c*1.15+sky*.19,w);
  c+=w*step(.77-night*.08,k)*mix(vec3(1.,.66,.35),vec3(.33,.84,1.),step(.91,k))*(night*.79+.21)*k;
  c+=.4*w*light*pow(max(dot(r,sun),0.),16.);
 }else if(type==8){c=C*mix(.1,1.,mod(floor(uv.x)+floor(uv.y),2.));}
 else if(type==9){c=C;alpha=.3;}
 else if(type==10 || type==15){
  vec2 g=uv*2.-1.;float z=dot(g,g);
  alpha=(1.-smoothstep(.0,1.,z))*exp(-z*3.7);
  c=C;
 }else if(type==11){vec4 label=texture(labels,uv);c=label.rgb;alpha=label.a;}
 else if(type==12){
  vec2 t=uv*vec2(91.,65.);
  t.x+=.5*mod(floor(t.y),2.);
  c=C*(.24+smoothstep(.33,.42,length(fract(t)-.5))*.82);
 }else if(type==13){c=C;alpha=.5;}
  else if(type==16){
    vec4 art=texture(labels,uv);
    if(art.a<.35)discard;
    c=art.rgb;
  }
  else if(type==17){
    // Break up the rising smoke with the game's existing noise texture.
    vec2 q=uv*2.-1.;
    vec2 cell=uv*6.+vec2(pos.x*.82+pos.z*.43,pos.y*1.3+clock*1.44);
    float turbulence=.56*noise(cell)+.29*noise(cell*2.7)+.15*noise(cell*5.6);
    alpha=(1.-smoothstep(.04,.94,dot(q,q)+.31-.62*turbulence))*.75;
    c=C*(.71+.59*turbulence);
  }
 float dist=length(cam-pos);
 float fog=1.-exp(-max(0.,dist-13.)*(.0033+night*.00042));
 vec3 fogcolor=mix(haze,sunset,pow(max(dot(-V,sun),0.),3.))*.94;
 if(type==5)fog*=.75;
 c=mix(c,fogcolor,fog);
 c+=light*(.065*pow(max(0.,dot(-V,sun)),24.))*(.35+.65*fog);
 // A pulsing, translucent cyan car marks invulnerability. Screen-door
 // transparency keeps the nearest body panels in front of the interior.
 if(shieldPulse > 0.){
   float coverage = fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)));
   if(coverage < .49*shieldPulse-.07)discard;
   c=mix(c, vec3(.1,.88,1.)+f*.5,shieldPulse*(.44+f*.43));
 }
 frag=vec4(c,alpha*fade);
}`
);
function texture(id, source) {
  let t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + id);
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else {
    let r = rng(731);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      256,
      256,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      Uint8Array.from({ length: 65536 }, () => r() * 256)
    );
  }
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, source ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  if (source) gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}
texture(0);
const atlas = document.createElement('canvas');
atlas.width = 1024;
atlas.height = 1024;
const pen = atlas.getContext('2d');
pen.textAlign = 'center';
pen.textBaseline = 'middle';
pen.fillStyle = '#fff';
pen.fillRect(0, 0, 1024, 1024);
for (let [i, str] of [
  'OVR • 01',
  'OVERDRIVE',
  'FINISH',
  'N I T R O',
  'HORIZON',
  'PACIFIC',
  'NIGHTFALL',
  'INFERNO',
].entries()) {
  pen.fillStyle = i === 0 ? '#ece8cf' : i === 2 ? '#d6ff23' : '#0b0f18';
  pen.fillRect(0, i * 128, 1024, 128);
  pen.fillStyle = i === 2 || i === 0 ? '#10121b' : i === 3 ? '#37f2ff' : '#ffffff';
  pen.save();
  pen.translate(512, i * 128 + 69);
  pen.font = 'italic 1000 116px Arial';
  pen.scale(935 / pen.measureText(str).width, 0.93);
  pen.fillText(str, 0, 0);
  pen.restore();
}
const labelTexture = texture(1, atlas);
let camera, theme;
function aim(pos, target, fov, offsetX = 0, offsetY = 0, tilt = 0) {
  let fw = norm(sub(target, pos)),
    side = norm(cross(fw, [0, 1, 0])),
    up = cross(side, fw);
  if (tilt) {
    side = add(mul(side, cos(tilt)), mul(up, sin(tilt)));
    up = cross(side, fw);
  }
  let focus = 1 / Math.tan((fov * PI) / 360),
    lens = [(focus * cv.height) / cv.width, focus];
  return { pos, fw, side, up, lens, shift: [offsetX, offsetY] };
}
function project(point) {
  const d = sub(point, camera.pos),
    z = dot(d, camera.fw);
  if (z < 0.1) return null;
  return [
    (1 + camera.shift[0] + (dot(d, camera.side) * camera.lens[0]) / z) * innerWidth * 0.5,
    (1 - camera.shift[1] - (dot(d, camera.up) * camera.lens[1]) / z) * innerHeight * 0.5,
    z,
  ];
}
let uniforms,
  curTime = 0;
function use(program) {
  gl.useProgram(program.p);
  let u = program.u;
  uniforms = u;
  let a = camera;
  for (let [key, v] of Object.entries({
    cam: a.pos,
    side: a.side,
    up: a.up,
    fw: a.fw,
    sun: theme.sun,
    sky: theme.sky,
    haze: theme.haze,
    sunset: theme.sunset,
    light: theme.light,
  }))
    gl.uniform3fv(u[key], v);
  if(u.headPos && player){
    const yaw=yawAt(player.s)+player.slip*.61;
    gl.uniform3fv(u.headPos,player.pos);
    gl.uniform3f(u.headDir,sin(yaw),0,-cos(yaw));
  }
  gl.uniform2fv(u.shift, a.shift);
  gl.uniform2fv(u.lens, a.lens);
  gl.uniform1f(u.night, theme.night);
  gl.uniform1f(u.mode, theme.zone === 0 ? 3 : theme.zone === 2 ? 4 : theme.zone === 6 ? 5 : theme.id);
  gl.uniform1f(u.clock, curTime);
  gl.uniform1i(u.noiseTex, 0);
  if (u.labels) gl.uniform1i(u.labels, 1);
}
function beginFrame(cam) {
  camera = cam;
  gl.viewport(0, 0, cv.width, cv.height);
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);
  use(skyProgram);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  use(worldProgram);
}
function blending(mode) {
  gl.depthMask(!mode);
  if (!mode) {
    gl.disable(gl.BLEND);
    return;
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, mode === 1 ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
}
const colorCache = new Map();
function tint(c) {
  if (typeof c !== 'number') return c;
  if (!colorCache.has(c)) colorCache.set(c, rgb(c));
  return colorCache.get(c);
}
class Model {
  constructor() {
    this.a = [];
  }
  vertex(pos, n, c, m, u, v) {
    this.a.push(...pos, ...n, ...c, m, u, v);
  }
  tri(a, b, c, col, m = 0, n, uv = [0, 0, 1, 0, 0, 1]) {
    let t = tint(col),
      d = n || norm(cross(sub(b, a), sub(c, a)));
    this.vertex(a, d, t, m, uv[0], uv[1]);
    this.vertex(b, d, t, m, uv[2], uv[3]);
    this.vertex(c, d, t, m, uv[4], uv[5]);
  }
  face(a, b, c, d, col, m = 0, u = 1, v = 1, ox = 0, oy = 0) {
    let t = tint(col),
      n = norm(cross(sub(c, a), sub(d, b)));
    this.vertex(a, n, t, m, ox, oy);
    this.vertex(b, n, t, m, u + ox, oy);
    this.vertex(c, n, t, m, u + ox, v + oy);
    this.vertex(a, n, t, m, ox, oy);
    this.vertex(c, n, t, m, u + ox, v + oy);
    this.vertex(d, n, t, m, ox, v + oy);
  }
  smooth(a, b, c, d, na, nb, nc, nd, col, m) {
    let t = tint(col);
    this.vertex(a, na, t, m, 0, 0);
    this.vertex(b, nb, t, m, 1, 0);
    this.vertex(c, nc, t, m, 1, 1);
    this.vertex(a, na, t, m, 0, 0);
    this.vertex(c, nc, t, m, 1, 1);
    this.vertex(d, nd, t, m, 0, 1);
  }
  box(x, y, z, w, h, l, col, m = 0) {
    let a = x - w / 2,
      b = x + w / 2,
      c = y - h / 2,
      d = y + h / 2,
      e = z - l / 2,
      f = z + l / 2;
    this.face([a, d, f], [b, d, f], [b, c, f], [a, c, f], col, m, w, h);
    this.face([b, d, e], [a, d, e], [a, c, e], [b, c, e], col, m, w, h);
    this.face([a, d, e], [a, d, f], [a, c, f], [a, c, e], col, m, l, h);
    this.face([b, d, f], [b, d, e], [b, c, e], [b, c, f], col, m, l, h);
    this.face([a, d, e], [b, d, e], [b, d, f], [a, d, f], col, m, w, l);
    this.face([a, c, e], [b, c, e], [b, c, f], [a, c, f], col, m, w, l);
  }
  beam(a, b, r, c, m = 0, count = 5, r2 = r) {
    let v = norm(sub(b, a)),
      u = norm(cross(v, abs(v[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])),
      w = cross(v, u);
    let prev = u;
    for (let i = 1; i <= count; i++) {
      let q = (TAU * i) / count,
        k = add(mul(u, cos(q)), mul(w, sin(q)));
      this.smooth(
        add(a, mul(prev, r)),
        add(a, mul(k, r)),
        add(b, mul(k, r2)),
        add(b, mul(prev, r2)),
        prev,
        k,
        k,
        prev,
        c,
        m
      );
      prev = k;
    }
  }
  label(a, b, c, d, i) {
    this.face(a, b, c, d, 0xffffff, 11, 0.998, 0.123, 0.001, i * 0.125 + 0.001);
  }
  upload(dynamic = false) {
    if (!this.vao) {
      this.vao = gl.createVertexArray();
      gl.bindVertexArray(this.vao);
      this.buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, 12 * i);
      }
    } else gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    this.count = this.a.length / 12;
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.a), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    this.a = [];
    return this;
  }
  draw(pos = zero, rot = I, paint = [1, 1, 1], fade = 1) {
    if (!this.count) return;
    let u = uniforms;
    gl.uniform3fv(u.origin, pos);
    gl.uniformMatrix3fv(u.basis, false, rot);
    gl.uniform3fv(u.paint, paint);
    gl.uniform1f(u.fade, fade);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, this.count);
  }
  destroy() {
    gl.deleteVertexArray(this.vao);
    gl.deleteBuffer(this.buf);
  }
}
