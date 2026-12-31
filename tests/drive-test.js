// Integration tests for driving and menus using the headless simulation in test.cjs.
assert.equal(routes.length, 44);
assert.equal(tours.length, 44);
assert.equal(fleet.length, 50);
assert.equal(new Set(tourOrder).size, 44);
assert.equal(new Set(routes.map((t) => t.raw)).size, 44);
assert.equal(steeringNames.length, 12);
assert.equal(save.cash, 0);
assert.equal(save.owned.length, 1);
assert.equal(save.skin, 0);
assert.equal(config.cam, 3, 'New players start in the cockpit');
assert.equal(config.response, 1);
assert(routes.every(t=>!trackArt(t).includes('NaN')));
assert(fleet.every(v=>!carArt(v).includes('NaN')));
assert.equal(fleet[3].speed, 382);
assert.equal((28.97 / fleet[3].accel).toFixed(2), '1.84');
assert.equal($('modes').children.length, 5);
assert.equal($('palette').children.length, 14);
assert.equal(steeringNames.length, 12);
assert.equal(routes[3].length, 3840);
function checkFinite(arr) {
  for (const x of arr) assert(Number.isFinite(x), 'Expected finite coordinates');
}
function sampleCamera() {
  const cam = cameraForState();
  for (const x of [cam.pos, cam.side, cam.fw, cam.lens]) checkFinite(x);
}
function simulateWin(place = 1) {
  player.s = raceEnd() - 0.23;
  player.lastS = player.s;
  player.v = 74;
  raceClock = 80 * activeLaps + 3;
  for (let [j, car] of rivals.entries()) {
    car.s = j < place - 1 ? raceEnd() + 5 : raceEnd() - 45 - j * 10;
    car.finish = j < place - 1 ? raceClock - 1 : 0;
  }
  tick(STEP, { gas: true, steer: 0 });
  assert.equal(state, 'finish');
  assert.equal(position, place);
}
function raceStart() {
  startHeat();
  assert.equal(state, 'count');
  countdown = 0;
  switchState('race');
}
function autoTick() {
  let a = player,
    grip = carStats.grip * theme.grip;
  const side = clamp((curve(a.s + 4) * a.v * a.v * 0.075) / grip, -9.5, 9.5);
  let steer = clamp((side - a.x * 3.4 - a.vx * 0.14) / max(1, (8.1 + min(a.v / 13, 6)) * grip), -1, 1);
  tick(STEP, { gas: true, steer, nitro: a.v > 55 && a.fuel > 10 && a.s > 490 });
}
assert.equal(save.unlocked, 0);
pickEvent(3);
assert.equal(save.event, 0);
openGarage();
chooseVehicle(-1);
assert.equal(selected, 49);
acceptCar();
assert.equal(dialog, 'purchase');
back();
assert.equal(save.skin, 0);
assert(!purchase(3));
for (let i = 0; i < fleet.length; i++) {
  chooseVehicle(i);
  if (i > 2) $('kit').onclick();
  $('tuning').onclick();
  render();
  assert.equal(player.skin, i);
  assert(vehicles.size <= 22);
  checkFinite([performanceSpec(i, garageTunes[i]).speed]);
}
$('gallery').onclick();
assert.equal(dialog, 'cars');
back();
chooseVehicle(0);
$('palette').children[5].onclick();
acceptCar();
assert.equal(save.paints[0], 5);
openCabin();
for (let j = 0; j < 12; j++) {
  pendingCabin.wheel = j;
  pendingCabin.instruments = j % 3;
  pendingCabin.paddles = j % 3;
  openDialog('cockpit');
}
$('dialogBody').children.at(-1).onclick();
assert.equal(config.cam, 3);
assert.equal(config.wheel, 11);
changeCamera();
assert.equal(config.cam, 0, 'Camera cycles from cockpit to chase');
openDialog('profile');
back();
openDirectory();
back();
raceStart();
assert.equal(rivals.length, 7);
for (let i = 0; i < 15500 && state === 'race'; i++) {
  if (i % 900 === 0) {
    stream(player.s);
    sampleCamera();
    render();
  }
  autoTick();
}
assert.equal(state, 'finish');
assert.equal(position, 1, 'First race should be winnable');
assert(save.cash >= 4500);
assert(hasCar(1));
assert.equal(save.wins, 1);
assert.equal(save.unlocked, 1);
assert(lastReward.mission);
assert.equal(save.stars[0], 3);
let firstMoney = save.cash;
completeHeat();
assert.equal(save.cash, firstMoney);
assert.equal(awardHeat(), null);
log(
  'Full opening race',
  timeStr(finishTime),
  'earned',
  firstMoney,
  'CR. Reward and duplicate checks passed.'
);
goHome();
pickEvent(1);
raceStart();
simulateWin(8);
assert(!lastReward.passed);
assert.equal(save.unlocked, 1);
raceStart();
driftDist = 165;
updateSplits();
simulateWin(3);
assert.equal(lastReward.drift, 100);
assert.equal(save.unlocked, 2);
raceStart();
simulateWin(1);
assert.equal(save.unlocked, 2);
let wallet = save.cash;
assert(purchase(2));
assert(!purchase(2));
assert.equal(save.cash, wallet - fleet[2].price);
goHome();
openGarage();
chooseVehicle(2);
$('kit').onclick();
$('tuning').onclick();
acceptCar();
let prior = JSON.stringify(save);
loadPrefs();
assert.equal(JSON.stringify(save), prior);
assert.equal(save.skin, 2);
changeMode(4);
assert.equal(dialog, 'tracks');
goHome(8);
raceStart();
assert.equal(rivals.length, 0);
assert.equal(raceEnd(), Infinity);
let noPay = save.cash;
config.cam = 3;
const wheelR = min(innerHeight * 0.218, innerWidth * 0.258);
let dragTest = (type, angle) => {
  const e = {
    button: 0,
    pointerId: 9,
    clientX: innerWidth * 0.5 + cos(angle) * wheelR * 0.85,
    clientY: innerHeight * 0.654 + wheelR + sin(angle) * wheelR * 0.85,
  };
  for (const fn of cv.events[type]) fn(e);
};
dragTest('pointerdown', -PI / 2);
dragTest('pointermove', -PI / 2 + 0.5);
assert(controller().steer > 0.5);
dragTest('pointermove', -PI / 2 - 0.5);
assert(controller().steer < -0.5);
dragTest('pointerup', -PI / 2);
assert.equal(controller().steer, 0);
for (let lap = 1; lap <= 3; lap++) {
  player.s = theme.length * lap - 0.15;
  player.v = 55;
  autoTick();
  assert.equal(state, 'race');
  assert.equal(finishTime, 0);
  stream(player.s);
  render();
  assert.equal(save.cash, noPay);
}
pauseHeat();
assert.equal(state, 'paused');
resumeHeat();
assert.equal(state, 'race');
goHome();
changeMode(2);
goHome(7);
assert.equal(lapCount(), 5);
for (let laps of lapOptions) {
  save.laps = laps;
  raceStart();
  assert.equal(raceEnd(), laps * theme.length);
  for (let k = 1; k < laps; k++) {
    player.s = theme.length * k - 0.18;
    player.v = 76;
    tick(STEP, { gas: true, steer: 0.1 });
    assert.equal(state, 'race');
    assert.equal(finishTime, 0);
  }
  simulateWin();
  assert(save.records['7-' + laps] > 0);
}
goHome();
changeMode(3);
goHome(28);
assert.equal(lapCount(), 10);
changeMode(1);
goHome(10);
assert.equal(lapCount(), 1);
for (let j = 0; j < routes.length; j++) {
  goHome(j);
  raceStart();
  assert.equal(theme.index, j);
  assert.equal(position, 8);
  assert.equal(rivals.length, 7);
  assert(Math.hypot(...sub(at(0), at(theme.length))) < 0.001);
  assert(Math.hypot(...sub(at(-0.5), at(theme.length - 0.5))) < 0.001);
  assert.equal(roadIndex(theme.length), ringSize());
  for (let z = 0; z < theme.length; z += 5) {
    checkFinite(at(z, 1.35));
    checkFinite([curve(z), slope(z), yawAt(z)]);
    assert(Math.hypot(...sub(at(z), at(z + 2))) < 2.16);
  }
  config.cam = j % 4;
  sampleCamera();
  // Test the graphics math independently of the headless WebGL stand-in.
  {
    const s = theme.length * .28, plane = at(s), normal = basis(yawAt(s),slope(s)).slice(3,6);
    const eye = aim(add(plane,[0,3,5]),plane,65);
    const reflected = reflectedCamera(eye,plane,normal);
    const twice = reflectedCamera(reflected,plane,normal);
    for(const k of ['pos','fw','up','side']) assert(Math.hypot(...sub(twice[k],eye[k])) < 1e-7);
    assert(dot(sub(reflected.pos,plane),normal)<0, 'Wet camera must stay below the surface');
    const savedMotion = config.motion, savedQuality = config.quality;
    const moving = {...player, v:54, height:0, air:false, s:12};
    config.motion = true;
    assert.equal(sprayStrength(moving)>0, [0,2].includes(theme.zone));
    assert.equal(sprayStrength({...moving,air:true}),0);
    assert.equal(sprayStrength({...moving,v:0}),0);
    assert.equal(sprayStrength({...moving,s:theme.length*.48}),0);
    assert.equal(rainExposure(theme.length*.48),0);
    assert.equal(rainExposure(theme.length+12),theme.zone===2 ? 1 : 0);
    config.motion = false;
    assert.equal(sprayStrength(moving),0);
    config.quality = 2;
    assert.equal(highDetail(),false);
    config.quality = 1;
    assert.equal(highDetail(),true);
    config.motion = savedMotion;
    config.quality = savedQuality;
  }
  render();
  let pad = pads.find((p) => !p.ramp);
  player.s = pad.s;
  player.x = pad.x;
  player.v = 62;
  carPad(player, STEP);
  assert(player.boost > 0);
  assert.equal(padCount, 1);
  carPad(player, STEP);
  assert.equal(padCount, 1);
  let ramp = pads.find((p) => p.ramp);
  player.s = ramp.s;
  player.x = ramp.x;
  carPad(player, STEP);
  assert(player.onRamp);
  player.s += ramp.len;
  carPad(player, STEP);
  assert(player.air);
  player.s = theme.length - 1;
  stream(player.s);
  stream(player.s);
  stream(player.s);
  sampleCamera();
  render();
  startHeat();
  assert(world.has(0) && world.has(-1));
  assert.equal(player.s, 0);
}
log('Mirror plane, tunnel exposure, spray, motion and graphics quality checks passed.');
log('Geometry, lap seams, race modes, all car meshes, weather, jumps, restart and camera tests passed.');
changeMode(0);
for (let i = 0; i < tours.length; i++) {
  pickEvent(i);
  assert.equal(save.event, i);
  assert.equal(theme.index, tours[i].route);
  raceStart();
  maxSpeed = 345;
  driftDist = 450;
  airTime = 3.5;
  padCount = 5;
  simulateWin();
  assert.equal(save.stars[i], 3);
  if (tours[i].prize != null) assert(hasCar(tours[i].prize));
}
assert.equal(save.unlocked, 43);
loadPrefs();
assert.equal(
  save.stars.reduce((a, b) => a + b, 0),
  132
);
assert(hasCar(28));
for (let id of ['tour', 'tracks', 'profile', 'settings', 'controls']) {
  openDialog(id);
  dismiss();
}
cleanProfile({
  save: { cash: -1, skin: 777, owned: [777, 4, 4], route: 765 },
  config: { wheel: 20, cam: -1 },
});
assert.equal(save.cash, 0);
assert.equal(save.skin, 0);
assert.equal(config.cam, defaultConfig.cam, 'Invalid backup uses the default view');
assert.equal(config.wheel, 0);
log('All 44 career finishes, driver profile validation, first wins and milestone cars passed.');
