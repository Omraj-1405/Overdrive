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
uniform float night,clock,mode,detail;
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
 // Distinct cloud bases, a warm rim on the sunward edge and thin high cirrus.
 vec2 p=r.xz/(max(r.y,0.)+.077);
 vec2 uvSky=p*vec2(1.9,4.2)+vec2(clock*.013,36.);
 float wisps=fBm(uvSky), sunward=pow(s,7.);
 float body=smoothstep(.428,.724,wisps);
 float cloudAlpha=body*smoothstep(.006,.16,r.y);
 float rim=smoothstep(.035,.19,wisps-.4)*(1.-smoothstep(.55,.69,wisps));
 vec3 cloudLight=mix(mix(vec3(.97,.81,.82),vec3(.53,.61,.80),body),
                      vec3(.22,.18,.41),night);
 cloudLight+=light*(.18+sunward*.72)*(1.-body*.64)+rim*sunset*.33;
 if(mode==4.){
   cloudLight=vec3(.12,.17,.29)+sunset*.29*(1.-body);
   cloudAlpha=mix(.49,.91,body);
 }
 c=mix(c,cloudLight,cloudAlpha*.91);
 if(detail>.5){
   float cirrus=fBm(uvSky*vec2(.55,2.6)+vec2(57.,clock*.008));
   c+=mix(light,vec3(.39,.42,.9),night)*smoothstep(.54,.83,cirrus)*.21*smoothstep(.02,.14,r.y);
 }
 float disc=1.-smoothstep(.025,.0265,length(r-sun));
 c+=light*(disc*vec3(1.25,1.18,1.)+pow(s,1100.)*.42)*(1.-.73*cloudAlpha);
 if(night>.1 && r.y>.05 && mode!=4.){
  vec2 star=r.xy*400.;float n=noise(floor(star)+.5);
  c+=smoothstep(.993,1.,n)*(1.-smoothstep(.02,.35,length(fract(star)-.5)))*.86*(1.-cloudAlpha);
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
      // Lighter ridges recede into the haze. The faces share the road's sun direction.
   float edge=clamp((ht-r.y)*8.,0.,1.);
   float facet=noise(vec2(a*11.+r.y*17.,j+3.));
   rock+=light*(.11*pow(s,60.)+.16*(facet-.48)*(1.-night));
   rock=mix(rock,mix(haze,sunset,sunward),(.08+.24*edge)*(1.-.48*night));
   if(mode==3.)rock+=vec3(.26,.25,.21)*smoothstep(.11,.19,r.y+facet*.055);
   if(r.y<ht)c=rock;
  }
 }
 if(r.y<-.018){
  vec2 pos=r.xz/(-r.y)+cam.xz*.018;
  float sparkle=noise(pos*vec2(4.,28.)+vec2(0.,clock*.46))*.65+noise(pos*vec2(12.,63.)-clock*.37)*.35;
  float path=pow(max(0.,dot(normalize(r.xz),normalize(sun.xz))),35.);
  c=mix(vec3(.017,.27,.39),haze,.23+sparkle*.32);
  c=mix(c,vec3(.035,.067,.17)+sky*.32* sparkle,night);
  c=mix(c,haze,.19*(1.-smoothstep(.018,.097,-r.y)));
   c+=light*(sparkle*path*.39+smoothstep(.55,.82,sparkle)*path*.79);
   c+=vec3(.69,.85,1.)*smoothstep(.72,.9,sparkle)*.24;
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
uniform vec4 laneLight; // nearest overhead light in world space and tunnel factor
uniform sampler2D mirrorMap;
uniform vec2 mirrorPixel;
uniform float mirrorAmount;
uniform vec3 origin;
uniform mat3 basis;
// Approximate the horizon and overhanging light strips on curved panels.
// The view changes with each panel normal, even while rotating a parked car.
vec3 env(vec3 r){
 float y=r.y;
 vec3 below=mix(vec3(.066,.079,.113),vec3(.30,.28,.32),smoothstep(-.9,.0,y))*(1.-.7*night);
 vec3 upper=atmosphere(r);
 float az=atan(r.x,r.z)*6.+pos.z*.022;
 float ridge=.023+.096*noise(vec2(az,14.))+.043*noise(vec2(az*3.,17.));
 float city=step(.5,night);
 float skyline=mix(ridge,.13+.39*noise(vec2(floor(az*1.9)+.5,3.5)),city);
 vec3 c=mix(below,upper,smoothstep(skyline-.018,skyline+.022,y));
 float skylineRim=1.-smoothstep(0.,.045,abs(y-skyline));
 c+=vec3(.36,.4,.47)*skylineRim;
 c+=light*pow(max(0.,dot(r,sun)),32.)*.92;
 if(night>.5) {
   float windows=step(.76,noise(floor(vec2(az*9.,y*31.))+.5));
   c+=vec3(.34,.72,1.)*windows*step(y,skyline)*smoothstep(.0,.12,y)*.68;
 }
 return c;
}
void main(){
 vec3 V=normalize(cam-pos);vec3 n=normalize(N);if(dot(n,V)<0.)n=-n;
 float nl=max(0.,dot(n,sun));float f=pow(clamp(1.-dot(n,V),0.,1.),3.);
 
 vec3 r=reflect(-V,n);
 vec3 l=vec3(.63,.68,.80)+.2*n.y+nl*light*.52;
 l=mix(l,vec3(.38,.43,.7)+.3*n.y+nl*light*.54,night);
 vec3 c=C*l;float alpha=1.;
 if(type==1 || type==2 || type==3 || type==14){
  vec3 local=transpose(basis)*(pos-origin);
  vec3 field=env(r);
  float cover=laneLight.w;
  float hl=max(dot(r,sun),0.)*(1.-cover);
  float cabin=max(night,cover);
  vec3 lamp=laneLight.xyz-pos;
  float overhead=exp2(-dot(lamp,lamp)*.011);
  vec3 strips=mix(vec3(1.,.075,.31),vec3(.05,.78,1.),smoothstep(-.12,.12,r.x));
  vec3 indoor=vec3(.055,.069,.12)+strips*pow(abs(r.x),6.)*.7;
  indoor+=vec3(.65,.92,1.)*pow(max(0.,r.y),15.);
  field=mix(field,indoor,cover);
  vec3 key=mix(light,vec3(.65,.85,1.),cabin);
  float glint=pow(max(0.,dot(normalize(lamp),r)),24.)*overhead;
  float lip=smoothstep(.02,.82,local.y);
  vec3 skyKey=mix(vec3(.87,.93,1.),vec3(.23,.75,1.),cabin);
  if(type==1 || type==14){
   vec3 base=type==1?paint*C:C;
   float band=smoothstep(-.18,.58,n.y);
   vec3 fill=mix(vec3(.91,.96,1.07),vec3(.57,.60,.91),cabin);
   c=base*(fill*(.48+.65*band)+key*(.39*nl*(1.-cover)+overhead*cabin*.54));
   c*=mix(.63,1.,lip);
   // Pigmented base under a narrow, colourless clear coat.
   c=mix(c,field,.085+.45*f+.072*band);
   c+=field*pow(max(0.,1.-abs(r.y-.18)),25.)*(.24+.19*f);
   c+=key*(.30*pow(hl,30.)+.83*pow(hl,255.)+glint*.84*cabin);
   c+=strips*cabin*(.10+.57*f)*smoothstep(.55,.95,abs(r.x));
   c+=base*overhead*cabin*.12;
   float edgeLight=abs(r.y-.34+.18*r.x+.053*local.z);
   c+=skyKey*.19*pow(max(0.,1.-edgeLight),17.)*band;
   c+=base*.13*lip*(1.-cabin*.35);
   c+=vec3(.16,.21,.25)*smoothstep(.985,1.,dot(r,normalize(vec3(-.8,.42,.13))));
  }else if(type==2){
   c=mix(C*.41,field,.29+.60*f)*vec3(.62,.82,.99);
   c+=key*(pow(hl,165.)*.65+glint*.86*cabin);
   c+=vec3(.12,.17,.23)*(1.-smoothstep(.0,.065,abs(r.y-.05)));
   c+=strips*cabin*pow(abs(r.x),5.)*.30;
   float band=1.-smoothstep(.0,.048,abs(r.y-.23+.115*r.z));
   c+=vec3(.39,.57,.74)*(.24*band+.08*max(0.,n.y));
   c+=mix(sunset,sky,.43)*smoothstep(.05,.40,local.y-.72)*.13;
  }else{
   // Satin carbon and polished metal have different highlight widths.
   float metal=smoothstep(.21,.41,C.r);
   c=C*(.33+.89*field)+field*(.045+.19*f)*lip;
   c+=key*(.30+.34*metal)*(pow(hl,mix(37.,142.,metal))+glint*cabin);
   c+=strips*cabin*f*.15;
  }
 }else if(type==4){
  // Track coordinates are in metres along the lap, including bends.
  float d=length(cam-pos);
  float nearRoad=1.-smoothstep(9.,54.,d);
  float fine=1.-smoothstep(.4,2.4,length(fwidth(uv*18.)));
  float grit=(noise(uv*38.)-.5)*.126*fine+(noise(uv*8.)-.5)*.086*nearRoad;
  float patchValue=noise(uv*vec2(.41,.18));
  float streak=noise(uv*vec2(9.,.12))-.5;
  float edge=smoothstep(7.1,9.6,abs(uv.x));
  float track=abs(fract(uv.x*.25+.01*streak)-.5)*4.;
  float wear=1.-smoothstep(.06,.49,abs(track-.94));
  float rubber=wear*(.54+.43*noise(uv*vec2(.61,.042)));
  float inside=1.-smoothstep(.13,.18,C.r);
  float brightness=max(night,inside);
  float wet=mode==4.?1.-inside:0.;
  float blade=1.-smoothstep(.015,.045+fwidth(uv.x),abs(track-1.63+.016*streak));
  float aggregate=grit+streak*.052+patchValue*.046-.024;
  c=C+aggregate*(.46+.54*nearRoad)-(.046*rubber+.026*blade*nearRoad);
  c*=mix(vec3(1.),vec3(.39,.41,.58),night)*(1.-edge*.46);
  c+=vec3(.35,.47,.68)*f*.21;
  float sunGloss=pow(max(0.,dot(r,sun)),34.);
  // Daylight grazes the road at sunset. Thin patch seams break the sheen.
  float seal=abs(fract(uv.y*.042+.12*patchValue+.016*streak)-.5);
  c*=1.-.145*(1.-smoothstep(.0004,.0026+fwidth(uv.y)*.017,seal))*nearRoad;
  c+=light*(.017+.036*patchValue)*f*(1.-brightness);
  c+=light*sunGloss*(.26+aggregate*.98+.087*rubber)*(1.-brightness);
  vec3 neons=mix(vec3(.98,.03,.26),vec3(.02,.72,1.),step(.0,uv.x));
  float reflectMask=clamp(.76+streak*.52+grit+.12*patchValue,0.,1.);
  float shine=(.58+.28*pow(.5+.5*cos(uv.y*.785398),3.))*reflectMask;
  float border=pow(clamp(abs(uv.x)*.104,0.,1.),2.45);
  c+=brightness*border*neons*shine*(.49+.21*wet);
  // Pools follow the 40 m lamps. Tunnels have an 8 m light rhythm.
  float gap=mix(40.,8.,inside);
  float ds=abs(mod(uv.y+.5*gap,gap)-.5*gap);
  float footprint=abs(abs(uv.x)-6.8);
  float lampMask=mix(step(20.,uv.y),1.,inside);
  float pool=exp2(-.026*ds*ds-.071*footprint*footprint)*lampMask;
  c+=brightness*pool*mix(vec3(.10,.16,.24),neons*.14,inside)*reflectMask;
  c+=inside*.036*vec3(.61,.72,1.)*(.5+.5*cos(uv.y*.785398));
  if(wet>.0){
    float puddle=smoothstep(.29,.76,patchValue+aggregate*.85-rubber*.13);
    float film=clamp(.34+.49*puddle+f*.33-rubber*.15,0.,.95);
    vec3 reflected=mix(haze*.62,sky,.35)+neons*(.13+.62*pool)*border;
    if(mirrorAmount>.0 && d<78.){
      vec2 screen=gl_FragCoord.xy*mirrorPixel;
      float ripple=noise(uv*vec2(3.,16.))-.5;
      vec2 scatter=vec2(streak*.013,ripple*.043+grit*.26)*(1.23-puddle*.7);
      vec2 tex=screen+scatter*nearRoad;
      vec3 sampleA=texture(mirrorMap,tex).rgb;
      vec3 sampleB=texture(mirrorMap,tex+vec2(0.,.016*nearRoad)).rgb;
      reflected=mix(reflected,mix(sampleA,sampleB,.31),mirrorAmount*(1.-smoothstep(28.,78.,d)));
    }
    c=mix(c*.79,reflected,film*.68)+.033*film*vec3(.44,.66,1.);
    c+=neons*border*(.14+.49*puddle)*shine;
  }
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
  if(mode==3. && inside<.5){
    float snow=smoothstep(.34,.82,edge+.17*patchValue+streak*.21);
    c=mix(c,vec3(.81,.89,.98)+grit,(.19+.69*snow)*(1.-.74*rubber));
  }
  if(mode==5. && inside<.5)c+=vec3(.92,.12,.01)*edge*(.52+grit);
 }else if(type==5)c=C;
 else if(type==6){
  vec2 q=abs(uv*2.-1.);
  alpha=(1.-smoothstep(.4,1.,length(max(q-.35,0.))/.65))*.92;
  c=C;
 }else if(type==7){
  // Glazed floor bands with correlated office lighting and filtered mullions.
  vec2 grid=uv*vec2(.52,.32);
  vec2 cell=fract(grid);
  vec2 aa=clamp(fwidth(grid),vec2(.009),vec2(.49));
  vec2 pane=1.-smoothstep(vec2(.436,.324)-aa*.5,vec2(.436,.324)+aa*.5,abs(cell-.5));
  float w=pane.x*pane.y;
  float block=noise(floor(grid*vec2(.24,1.))+.5+C.r*46.);
  float k=noise(floor(grid)+.5+C.g*73.);
  float lit=smoothstep(.56,.72,.68*k+.32*block);
  float height=smoothstep(-1.,21.,pos.y);
  vec3 paneColor=mix(haze,sky,clamp(.32+.58*r.y+.21*height,0.,1.));
  c*=.62+.32*height;
  c=mix(c,c*.47+paneColor*(.27+.17*height+.14*k),w);
  vec3 room=mix(vec3(1.,.67,.36),vec3(.29,.74,1.),step(.52,block));
  c+=w*lit*room*(night*.82+.13)*(.61+.42*k);
  c+=.64*w*light*pow(max(dot(r,sun),0.),28.);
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
  else if(type==18){
    // Strata, seams and fluting stay anchored in the rock.
    vec2 uvRock=vec2((pos.x+pos.z*.74)*.19,pos.y*.39);
    float cut=noise(uvRock*vec2(.53,.32));
    float layers=noise(vec2(.5,uvRock.y*2.6+cut*2.1));
    float cracks=noise(uvRock*vec2(3.3,.51));
    float vein=noise(uvRock*vec2(3.9,1.7)+vec2(cut,cracks)*1.6);
    float relief=.68+.15*layers+.27*cracks+.24*vein;
    if(mode==3.)relief=.65+.14*cracks+.17*vein+.12*cut;
    c*=relief;
    if(mode==5.)c+=vec3(.97,.16,.02)*smoothstep(.78,.97,vein+.12*cracks);
  }else if(type==19){
    vec2 q=uv*2.-1.;
    alpha=(1.-smoothstep(.15,1.,dot(q,q)))*.29;
    c=C;
  }else if(type==21){
    c=C;alpha=.39*uv.y;
  }else if(type==20){
    // Edge-lit service panels on the inside of the tunnel.
    float joint=1.-smoothstep(.015,.051,abs(fract(uv.y*.25)-.5));
    float flood=exp2(-1.4*abs(mod(uv.y+4.,8.)-4.));
    c+=C*.25+vec3(.28,.42,.62)*flood*.43;
    c*=1.-.51*joint;
  }
 float dist=length(cam-pos);
 float fog=1.-exp(-max(0.,dist-13.)*(.0030+night*.00028+(mode==4.?.00115:0.)));
 vec3 fogcolor=mix(haze,sunset,pow(max(dot(-V,sun),0.),3.))*.94;
 if(type==5)fog*=.68;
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
  gl.uniform1f(u.clock, config.motion ? curTime : 0);
  gl.uniform1f(u.detail, highDetail() ? 1 : 0);
  if (u.laneLight) gl.uniform4f(u.laneLight, 0, 10000, 0, 0);
  if (u.mirrorMap) {
    gl.uniform1i(u.mirrorMap, 2);
    gl.uniform2f(u.mirrorPixel, 1 / cv.width, 1 / cv.height);
    gl.uniform1f(u.mirrorAmount, roadMirror.strength);
  }
  gl.uniform1i(u.noiseTex, 0);
  if (u.labels) gl.uniform1i(u.labels, 1);
}
// Tunnel portals fade over a car length as the camera crosses them.
function rainExposure(s) {
  if (theme.zone !== 2) return 0;
  const u = localS(s);
  const entry = 4 * (floor(theme.length * .455 / 4) + 1);
  const exit = 4 * Math.ceil(theme.length * .518 / 4);
  return clamp(max(entry - u, u - exit) / 6);
}
// A small second camera looks up from the other side of the wet asphalt.
// It only draws nearby opaque shapes. A separate shader avoids reading the
// texture we are drawing to, and the road itself never occludes the reflection.
function highDetail() {
  return config.quality === 1 || (config.quality === 0 && scale >= .8);
}
function reflectedCamera(view, point, normal) {
  const flip = v => sub(v, mul(normal, 2 * dot(v, normal)));
  return {
    ...view, pos: add(point, flip(sub(view.pos, point))),
    fw: flip(view.fw), side: flip(view.side), up: flip(view.up),
  };
}
const roadMirror = (() => {
  let target, depth, program, width, height, unavailable = false;
  const map = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.activeTexture(gl.TEXTURE1);
  function prepare() {
    if (!program) {
      program = shader(`
        layout(location=0) in vec3 position;
        layout(location=2) in vec3 tint;
        layout(location=3) in vec3 params;
        uniform vec3 cam,side,up,fw,origin,paint;
        uniform vec2 lens,shift;
        uniform mat3 basis;
        uniform vec4 plane;
        out vec3 color;
        out vec2 windowUV;
        out float height;
        flat out int kind;
        void main(){
          kind=int(params.x+.1);
          vec3 p=origin+basis*position;
          vec3 v=p-cam;
          float z=dot(fw,v);
          height=dot(p,plane.xyz)+plane.w;
          color=tint;
          if(kind==1)color*=paint;
          if(kind==5)color*=1.45;
          else if(kind!=1)color*=.48;
          windowUV=params.yz;
          gl_Position=vec4(vec2(dot(v,side),dot(v,up))*lens+shift*z,z*1.00018-.18002,z);
          if(kind==4 || kind==8 || kind==11)gl_Position=vec4(2.,2.,2.,1.);
        }`, `
        in vec3 color;
        in vec2 windowUV;
        in float height;
        flat in int kind;
        out vec4 frag;
        void main(){
          if(height<.04)discard;
          vec3 c=color;
          if(kind==7){
            vec2 pane=fract(windowUV*vec2(.52,.32));
            c+=step(.38,pane.y)*step(.19,pane.x)*vec3(.21,.39,.56);
          }
          frag=vec4(c,1.);
        }`);
      target = gl.createFramebuffer();
      depth = gl.createRenderbuffer();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    const ratio = min(.38, 600 / max(cv.width, cv.height));
    const w = max(1, round(cv.width * ratio)), h = max(1, round(cv.height * ratio));
    if (w !== width || h !== height) {
      width = w;
      height = h;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      gl.bindRenderbuffer(gl.RENDERBUFFER, null);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        unavailable = true;
        return false;
      }
    }
    return true;
  }
  function render(view, cars) {
    this.strength = 0;
    if (theme.zone !== 2 || unavailable || !highDetail() || !worldProgram.u.mirrorMap) return;
    const s = player.s;
    // Fade at portals so a hard cut in the mirror cannot flash across the road.
    const exposure = rainExposure(s);
    if (!exposure) return;
    const point = player.ground, normal = basis(yawAt(s), slope(s)).slice(3, 6);
    try {
      if (!prepare()) return;
      camera = reflectedCamera(view, point, normal);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.BLEND);
      gl.depthMask(true);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(.12, .19, .32, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      use(program);
      gl.uniform4f(uniforms.plane, ...normal, -dot(point, normal));
      const i = roadIndex(s);
      for (let j = i - 1; j <= i + 1; j++) world.get(j)?.mesh.draw();
      if (s < 74 && !freeRide() && state !== 'home' && state !== 'garage') startArch.draw();
      for (const car of cars) {
        if (car.s - s > 64 || (car.player && crash.shielded)) continue;
        meshFor(car).body.draw(car.pos, car.rot, paints[car.paint]);
      }
      this.strength = exposure;
    } catch (err) {
      // Optional reflections must never stop an otherwise playable race.
      unavailable = true;
      console.warn('Wet reflections unavailable', err);
    } finally {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      camera = view;
    }
  }
  return { render, strength: 0 };
})();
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
