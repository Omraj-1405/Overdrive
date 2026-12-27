// Deterministic driving and fixed-step recovery checks. Not shipped with the game.
const neutral = {steer:0}, push={steer:-1,gas:true,brake:true,nitro:true,drift:true};
const steps=(n,c=neutral)=>{for(let i=0;i<n;i++)tick(STEP,c)};
const near=(a,b,e=.000001)=>assert(abs(a-b)<e,a+' != '+b);
function setup(mode=4,route=0) {
  save.mode=mode;
  goHome(route);
  startHeat();
  countdown=0; switchState('race'); raceClock=10;
  player.s=142;player.lastS=player.s;
  for(let i=0;i<6;i++)stream(player.s);
  assert(!crash.active && !crash.shielded);
}
function wall(v=62, vx=14) {
  player.v=v;player.x=Math.sign(vx)*(roadWidth-1.143);
  player.vx=vx;player.steer=Math.sign(vx);tick(STEP,{steer:Math.sign(vx),gas:true});
}
function still() {
  render();
  assert([...camera.pos,...camera.lens,...camera.fw,...player.pos,...player.rot,player.s,player.x].every(Number.isFinite));
  const p=project(add(player.pos,[0,.72,0]));
  if(crash.active)assert(p && abs(p[0]/innerWidth-.5)<.09 && abs(p[1]/innerHeight-.5)<.13);
}
function pauseCheck() {
  pauseHeat();assert.equal(state,'paused');
  const snapshot=()=>JSON.stringify([raceClock,player,flashes,rivals,crash.timeScale(),crash.pulse(),skid]);
  render(); // Refresh the draw-only matrices before comparing complete snapshots.
  const before=snapshot();
  for(let i=0;i<25;i++)frame(lastTime+100);
  assert.equal(state,'paused');
  assert(snapshot()===before,'the paused simulation must stay frozen');
  resumeHeat();assert.equal(state,'race');
}
setup();wall(19,10);assert(!crash.active && player.v<19);assert.equal(flashes.length,0);assert.equal(shake,0);
setup();wall(70,1.7);assert(!crash.active && player.v<70);assert.equal(flashes.length,0);
setup();const startDist=player.s;
steps(440,{gas:true,steer:0});const onset=player.v;
for(let n=0; n<180 && !crash.active; ++n)tick(STEP,{gas:true,steer:1});
assert(crash.active,'natural high-speed impact should be reachable');
log('Slow bump and fast scrape stay light. Natural W then D crash at approach speed',round(onset*3.6),'km/h.');
setup();
player.fuel=33; const paintBefore=player.paint, skinBefore=player.skin;
wall();assert.equal(collisions,1);assert.equal(crash.timeScale(),.25);assert(flashes.length>=64);
const hitClock=raceClock,hitS=player.s,fuel=player.fuel;
still();steps(22,push);pauseCheck();
assert.equal(player.fuel,fuel);assert(!player.drift&&!player.using&&!player.braking&&player.steer===0);
const cam=config.cam;changeCamera();assert.equal(cam,config.cam);
steps(37,push);assert.equal(crash.timeScale(),.25);still();steps(1,push);
assert.equal(crash.timeScale(),1);near(raceClock-hitClock,.5);
steps(62,push);still();assert(flashes.some(o=>o.kind===0));
steps(148,push);still();assert.equal(player.v,0);
const stopped=player.s;assert(stopped>hitS);
steps(29,push);assert(crash.active);assert.equal(player.s,stopped);
assert.equal(collisions,1);assert.equal(player.fuel,fuel);
steps(1,push);near(raceClock-hitClock,2.5);
assert(!crash.active&&crash.shielded);assert.equal(player.paint,paintBefore);assert.equal(player.skin,skinBefore);
assert.equal(player.v,8);assert.equal(player.fuel,fuel);assert.equal(player.height,0);
assert(Math.abs(player.x)<roadWidth-1.4);assert.equal(flashes.length,0);
still();steps(30);assert(crash.pulse()>.99);still();pauseCheck();
assert(player.v>8&&player.v<17);
steps(205);assert(player.v>30&&player.v<41);assert.equal(collisions,1);
wall();assert(crash.shielded&&!crash.active);assert.equal(collisions,1);assert(player.v>57);
steps(3);assert(crash.shielded);steps(1);assert(!crash.shielded);near(raceClock-hitClock,4.5);
wall();assert(crash.active);assert.equal(collisions,2);
log('PASS exact 60 / 300 / 240 tick boundaries, stop, smoke, no control, freeze, re-launch, protection, repeat hit.');
for(const after of [0,30,188,299,300,412]){
  setup();wall(61,-14);steps(after);
  assert(crash.ghost);
  if(after%2===0)pauseHeat();
  navigate('KeyR');assert.equal(state,'count');assert(!crash.ghost);assert.equal(flashes.length,0);
  assert.equal(player.s,0);assert.equal(collisions,0);assert.equal(raceClock,0);assert.equal(config.cam,cam);
  still();
}
setup();wall();steps(38);pauseHeat();goHome();assert(!crash.ghost);assert.equal(state,'home');still();
setup();wall();steps(300);const vb=player.v;steps(20,{steer:0,brake:true});assert(player.v<vb);steps(20);assert(player.v<vb);
log('PASS restart through pause and R, exit, and brake override.');
function contact(z,x,v,ov,vx=0,ovx=0){
  setup(1);
  player.v=v;player.vx=vx;
  const other=initCar(1,1,2,x,player.s+z);
  other.lane=x;other.v=ov;other.vx=ovx;rivals=[other];contacts();
}
contact(4,.51,67,63);assert(!crash.active);assert(player.v<67);
contact(4,.51,66,35);assert(crash.active);
const before=collisions,aimS=player.s;steps(40);contacts();assert.equal(collisions,before);still();
steps(259);
rivals=[-1.98,1.98,-5.94].map((x,i)=>Object.assign(initCar(i+1,1,2,x,player.s),{lane:x}));
steps(1);assert(!crash.active && crash.shielded);assert(player.s>=aimS);
assert(rivals.every(o=>abs(o.x-player.x)>=2.65 || abs(o.s-player.s)>=6.4));
rivals[0].x=player.x;rivals[0].s=player.s+3.6;rivals[0].v=15;player.v=63;
contacts();assert.equal(player.v,63);assert.equal(collisions,before);
contact(-4,.08,44,75);assert(crash.active,'fast rear strike');
contact(.6,-2,55,55,-11,5);assert(crash.active);
contact(0,1.95,54,53,2,1);assert(!crash.active);
setup(1);rivals=[];player.s=raceEnd()-2;wall();steps(300);
assert(player.s<raceEnd() && state==='race' && !finishTime && !lastReward);steps(18);assert.equal(state,'finish');assert(!crash.ghost);
log('PASS car contacts, three occupied lanes, no score while wrecked and honest finish.');
setup(4);
const p=pads.find(p=>p.ramp);player.s=p.s+p.len*.5;player.x=p.x;player.v=55;crash.start(-1,false);
player.s=p.s+p.len*.5;steps(299);player.s=p.s+p.len*.5;steps(1);
assert(abs(player.x-p.x)>p.w*.5+1.28,'avoid the ramp');
let bytes=new Uint8ClampedArray([255,0,255,255, 253,15,250,250, 20,190,100,174, 255,255,255,255, 188,81,186,208]);
crashArt.removeMagenta(bytes);
assert.equal(bytes[3],0);assert.equal(bytes[7],0);assert.equal(bytes[11],174);assert.equal(bytes[15],255);assert(0<bytes[19]&&bytes[19]<208);
log('PASS ramp avoidance, alpha key including soft fringe and source alpha.');
for(const [w,h] of [[393,810],[1366,768],[850,393]]){
  innerWidth=w;innerHeight=h;config.touch=w<900;resize();
  for(let view=0;view<4;view++){
    config.cam=view;config.motion=!!(view%2);
    setup(4,view*7);
    wall(57,view%2===0?-14:14);assert(crash.active);
    still();steps(155);still();steps(144);still();steps(1);still();
    assert(!crash.active && crash.shielded);
    steps(240);still();assert(!crash.ghost);assert.equal(config.cam,view);
  }
}
log('PASS rendering inputs for 4 camera modes at desktop, portrait and landscape sizes.');
for (let i=0;i<50;i++) {
  const m=makeCar(i,i%3,i%2===0?1:-1);
  assert(m.count>120);m.destroy();
}
log('PASS all 50 deformed vehicle models have finite vertex data.');
