// CRASH & RECOVERY • Edit the times here, in seconds. The first 0.5 s is
// included in the 2.5 s wreck. Pausing the race freezes all of these clocks.
const CRASH_SETTINGS = {
  slowSeconds: 0.50,
  slowRate: 0.25,        // 0.25 = quarter-speed action
  shakeSeconds: 0.54,
  slideSeconds: 1.94,    // comes to rest before the new car arrives
  respawnSeconds: 2.50,
  shieldSeconds: 2.00,
  blinkSeconds: 0.50,    // one pulse
  accelerationSeconds: 2.35,
  sparkLife: 0.52,
  smokeLife: 1.16,
  wallCooldown: .42,      // light contacts cannot be charged twice in a row
  trafficCooldown: .37,
  // Impact thresholds in metres per second. A fast, shallow scrape stays a bump.
  wallSpeed: 34,
  wallSideSpeed: 8.4,
  rearClosingSpeed: 22,
  sideClosingSpeed: 14,
  // Optional PNG, JPEG or WebP data URLs. Empty fields use the built-in 3D models.
  images: { wreck: '', front: '', rear: '', door: '', wheel: '', glass: '' }
};


// Racing simulation. Fixed 120 Hz tick, independent of refresh rate.
let carStats,
  activeLaps = 1,
  padCount = 0,
  collisions = 0,
  lapTimes = [],
  lastSplit = 0,
  splitIndex = 0,
  splitDelta = 0,
  splitHistory = [],
  earnedDrift = 0;
const freeRide = () => save.mode === 4,
  raceEnd = () => (freeRide() ? Infinity : theme.length * activeLaps);
let state = 'home',
  player,
  rivals = [],
  raceClock = 0,
  countdown = 0,
  position = 8,
  finishTime = 0,
  maxSpeed = 0;
let driftDist = 0,
  airTime = 0,
  shove = 0,
  nitroFX = 0,
  shake = 0,
  signal = '',
  signalTime = 0,
  signalColor = '',
  cameraTilt = 0,
  camX = 0,
  flashes = [],
  skid = [],
  rotation = 0;
let config = {
  skill: 1,
  auto: false,
  cam: 3,
  response: 1,
  quality: 0,
  motion: true,
  touch: matchMedia('(pointer:coarse)').matches,
};
let save;
function initCar(index, skin, paint, x, s) {
  let car = {
    index,
    skin,
    paint,
    player: !index,
    x,
    s,
    lastS: s,
    v: 0,
    vx: 0,
    height: 0,
    spin: 0,
    rise: 0,
    lean: 0,
    slip: 0,
    steer: 0,
    fuel: 68,
    boost: 0,
    using: false,
    drift: false,
    onRamp: null,
    passed: null,
    air: false,
    airStart: 0,
    inv: 0,
    passUntil: 0,
    passLane: x,
    followSpeed: Infinity,
    slipstream: false,
    progress: 0,
    finish: 0,
  };
  transform(car);
  return car;
}
function prepareHeat() {
  crash.reset();
  primeGrid();
  activeLaps = lapCount();
  padCount = collisions = lastSplit = splitIndex = splitDelta = earnedDrift = 0;
  lapTimes = [];
  splitHistory = [];
  carStats = performanceSpec(save.skin, save.tunes[save.skin]);
  player = initCar(0, save.skin, save.paints[save.skin], 0, 0);
  let paint = [1, 3, 2, 5, 4, 0, 6].filter((k) => k !== player.paint);
  rivals = freeRide()
    ? []
    : [
        [-4.1, 8],
        [4.25, 10],
        [-1.97, 18],
        [5.95, 24],
        [-5.92, 30],
        [1.91, 34],
        [-2.17, 39],
      ].map(([x, s], i) =>
        initCar(i + 1, (save.route * 3 + i * 7 + 1) % fleet.length, paint[i % paint.length], x, s)
      );
  raceClock =
    finishTime =
    maxSpeed =
    airTime =
    driftDist =
    shake =
    shove =
    nitroFX =
    camX =
    cameraTilt =
    signalTime =
      0;
  position = rivals.length + 1;
  signal = '';
  rotation = 0;
  skid = [];
  flashes = [];
  countdown = 3.2;
  for (let car of rivals) car.lane = car.x;
}
function transform(car) {
  let { s, x, height, slip, lean } = car,
    angle = yawAt(s),
    pitch = slope(s);
  car.ground = at(s, x);
  car.pos = add(car.ground, [0, height, 0]);
  car.floorRot = basis(angle + slip, pitch);
  car.rot = basis(angle + slip, pitch + lean, car.player ? -car.steer * 0.022 * clamp(car.v / 45) : 0);
}
function announce(text, color = '#d5ff26', time = 1) {
  signal = text;
  signalColor = color;
  signalTime = time;
}
function particle(where, vel, size, color, life, kind) {
  if (flashes.length < 175) flashes.push({ pos: where, vel, size, color, life, start: life, kind });
}
// Light bumps only scrub speed. Only a hard hit starts the cinematic.
function hardWallHit(car, side) {
  const intoWall = side*car.vx;
  return car.v >= CRASH_SETTINGS.wallSpeed && intoWall >= CRASH_SETTINGS.wallSideSpeed;
}
function carPad(car, dt) {
  let { x } = car,
    ramp = car.onRamp,
    s = localS(car.s);
  if (floor(car.lastS / theme.length) !== floor(car.s / theme.length)) car.passed = null;
  if (!ramp && !car.air) {
    for (let p of pads) {
      if (s < p.s || s > p.s + p.len || car.passed === p || abs(x - p.x) > p.w * 0.5 + 0.19) continue;
      if (p.ramp && s - p.s > 3.5) continue;
      car.passed = p;
      if (car.player && !p.ramp) padCount++;
      if (p.ramp) {
        car.onRamp = p;
        ramp = p;
      } else {
        car.boost = max(car.boost, 1.27);
        if (car.player) {
          car.fuel = min(100, car.fuel + 20);
          announce('BOOST PAD   +20', '#6cfbff');
        }
      }
      break;
    }
  }
  if (ramp) {
    let t = clamp((s - ramp.s) / ramp.len);
    car.height = 0.045 + 1.5 * t;
    car.lean = damp(car.lean, 0.084, 26, dt);
    if (t >= 1 || abs(x - ramp.x) > ramp.w * 0.5 + 0.4) {
      car.onRamp = null;
      car.air = true;
      car.airStart = raceClock;
      car.rise = min(car.v * 0.129, 11.8) * t;
      car.height += 0.008;
    }
  } else if (car.air) {
    car.rise -= 21 * dt;
    car.height += car.rise * dt;
    car.lean = damp(car.lean, clamp(car.rise * 0.012, -0.12, 0.15), 9, dt);
    if (car.height <= 0) {
      car.height = 0;
      car.lean = -0.04;
      car.rise = 0;
      car.air = false;
      if (car.player) {
        const duration = raceClock - car.airStart;
        shake = min(0.56, duration * 0.43);
        airTime += duration;
        car.fuel = min(100, car.fuel + duration * 16);
        if (duration > 0.32) announce('AIR TIME   ' + duration.toFixed(2) + ' S', '#ffe079');
      }
    }
  } else car.lean = damp(car.lean, 0, 12, dt);
}
function move(car, dt) {
  car.lastS = car.s;
  const safe = cornerPace(car.s) * (car.drift ? 1.075 : 1);
  if (car.v > safe && !car.air) {
    const scrub = !car.player || config.skill === 0 ? 68 : 27 + min(23,(car.v-safe)*1.12);
    car.v = max(safe, car.v - scrub * dt);
  }
  car.x += car.vx * dt;
  let edge = roadWidth - 1.14;
  if (car.player && !car.air && !crash.shielded) {
    const rail = clamp((abs(car.x) - (edge - .85)) / .79);
    // Continuous tyre scrub is independent of the bump cooldown.
    car.v = max(0, car.v - rail * rail * (min(17, car.v * 0.6) + max(0, car.v - 44) * 1.42) * dt);
  }
  if (abs(car.x) > edge) {
    let n = Math.sign(car.x);
    if (car.player && crash.shielded) {
      // Keep the recovering car on the tarmac without taking damage.
      car.x = n * edge;
      car.vx = 0;
    } else {
      if (car.player && car.inv <= 0 && car.v > 7) {
        if (hardWallHit(car,n)) {
          car.x = n * edge;
          crash.start(n,true);
          return;
        }
        collisions++;
        car.inv = CRASH_SETTINGS.wallCooldown;
        car.v *= .91 - .22 * clamp(abs(car.vx) / 12);
        car.boost = 0;
      }
      car.x = n * (edge - 0.12);
      // A glancing rub should not catapult a driver back into traffic.
      // Deflect in proportion to the incoming lateral speed.
      car.vx = -n * min(6, max(0, n * car.vx) * 0.46 + min(2, car.v * 0.16));
      car.steer *= 0.45;
      car.slip *= 0.3;
    }
  }
  car.s += sqrt(max(0, car.v * car.v - car.vx * car.vx)) * dt;
  car.spin = (car.spin + (car.v * dt) / 0.394) % TAU;
  car.inv = max(0, car.inv - dt);
  car.boost = max(0, car.boost - dt);
  carPad(car, dt);
  if (car.s >= raceEnd() && !car.finish) {
    car.finish = raceClock - (car.s - raceEnd()) / max(car.v, 0.01);
    if (car.player) finishTime = car.finish;
  }
}
function drive(dt, control) {
  const a = player,
    spec = carStats,
    turn = clamp(control.steer, -1, 1);
  const throttle = (control.gas || config.auto || config.touch) && !control.brake;
  // The same steering curve applies to all 12 wheels. Small stick movements
  // give fine corrections while a held key still reaches full lock.
  const response = [.78, 1, 1.26][config.response] || 1;
  const fast = clamp((a.v - 20) / 85);
  // At speed, reduce the sensitivity of small wheel movements. Full lock is unchanged.
  const precision = 0.21 + 0.16 * fast;
  const shaped = turn * (1 - precision + precision * turn * turn);
  const changing = Math.sign(turn) !== Math.sign(a.steer);
  const rate = !turn ? 19 : changing ? 18 : lerp(12.4, 8.1, fast) * response;
  a.steer = damp(a.steer, shaped, rate, dt);
  if (!turn && abs(a.steer) < .002) a.steer = 0;
  let bend = curve(a.s + 4),
    v = a.v;
  a.drift = !!(
    control.drift &&
    !a.air &&
    !a.onRamp &&
    v > 12 &&
    (abs(a.steer) > 0.125 || abs(bend) > 0.00125)
  );
  let slipstream = false;
  if (!live.racing) for (let o of rivals) if (o.s - a.s > 5 && o.s - a.s < 27 && abs(o.x - a.x) < 1.56) slipstream = true;
  a.slipstream = slipstream;
  if (!control.nitro) a.burnt = false;
  const burn = !!(control.nitro && !a.burnt && a.fuel > 0.08 && !control.brake);
  if (burn) {
    a.fuel = max(0, a.fuel - 24 * dt);
    if (a.fuel < 0.1) a.burnt = true;
  } else
    a.fuel = min(100, a.fuel + ((v > 15 ? 1.24 : 0) + (a.drift ? 17 : 0) + (slipstream ? 8 : 0)) * dt);
  a.using = (burn || a.boost > 0) && !control.brake;
  const top = spec.speed / 3.6 + (a.using ? 23.4 : 0) + (slipstream ? 2.3 : 0);
  if (!a.air) {
    if (control.brake) a.v -= 31 * dt;
    else if (a.using) a.v += (23 + spec.accel * 0.62) * dt;
    else if (throttle) a.v += spec.accel * (1 - 0.58 * clamp(v / top) ** 1.3) * dt;
    else a.v -= (4.8 + 0.065 * v) * dt;
    if (a.drift) {
      a.v -= dt * (v > 63 ? 9.6 : 5.4);
      driftDist += v * dt;
    }
    if (!a.drift && control.drift && v > 16) a.v -= dt * 14;
    if (a.v > top) a.v = max(top, v - dt * 14.7);
  }
  crash.rollOn(a,control,dt);
  a.v = clamp(a.v, 0, 128);
  maxSpeed = max(maxSpeed, a.v * 3.6);
  let grip = spec.grip * theme.grip,
    cornering = clamp((bend * v * v * (config.skill===0 ? .062 : .087)) / grip, -9.6, 9.6);
  let sideMove = a.steer * (8.6 + min(v / 13, 6)) * (1 - .11 * fast) * grip * clamp(v / 15);
  if (a.drift) {
    cornering *= 0.38;
    sideMove *= 0.94;
  }
  const recovery = !turn ? 13.2 : changing ? 13 : 10.5;
  if (!a.air) a.vx = damp(a.vx, sideMove - cornering, a.drift ? 4.7 : recovery * theme.grip, dt);
  else a.vx *= exp(-.75*dt);
  a.vx = clamp(a.vx, -.62*a.v, .62*a.v);
  if (a.v < 1) a.vx *= 0.9;
  let yaw =
    (a.drift ? 0.31 : 0.055) * a.steer +
    0.0066 * a.vx +
    (a.drift ? 6.2 : 1.8) * clamp(bend, -0.025, 0.025);
  a.slip = damp(a.slip, yaw * clamp(v / 14), a.drift ? 6 : 10, dt);
  move(a, dt);
  if (crash.active) return;
  if (a.drift) {
    for (let k of [-1, 1]) {
      let q = at(a.s - 1.44, a.x + k * 0.92 - sin(a.slip) * 1.44, 0.049);
      if (Math.random() < dt * 32)
        particle(
          q,
          [(Math.random() - 0.5) * 1.5, 0.93 + Math.random(), 1.4],
          0.5 + Math.random() * 0.56,
          0xddddec,
          0.43 + Math.random() * 0.33,
          0
        );
    }
  }
  if ((a.drift || (control.brake && v > 12)) && !a.air) {
    let last = skid.at(-1);
    if (!last || last.s < a.s - 0.51) skid.push({ s: a.s, x: a.x - sin(a.slip) * 1.4, time: raceClock });
  }
  while (skid.length && (skid[0].s < a.s - 27 || raceClock - skid[0].time > 2)) skid.shift();
}
function contacts() {
  let a = player;
  if (a.inv > 0 || crash.ghost) return;
  for (let o of rivals) {
    if (o.finish) continue;
    let z = o.s - a.s,
      x = o.x - a.x;
    if (abs(x) >= 2.08 || abs(z) >= 4.59 || abs(o.height - a.height) > 1.18) continue;
    let n = Math.sign(x || 0.1);
    // Measure the speed into the other car, not the number on the speedometer.
    // An offset rear-quarter clip transfers less energy than a square hit.
    const overlap = clamp((2.08 - abs(x)) / 1.3);
    const frontOrBack = abs(z) > 3.1 && abs(x) < 1.64 &&
      Math.sign(z) * (a.v - o.v) * overlap >= CRASH_SETTINGS.rearClosingSpeed;
    const side = abs(z) <= 3.1 && n*(a.vx-o.vx) >= CRASH_SETTINGS.sideClosingSpeed;
    if (frontOrBack || side) {
      crash.start(n,false);
      return;
    }
    if (z > 3.1 && abs(x) < 1.64) {
      const excess = max(0, a.v - o.v);
      a.v = max(0, min(a.v, o.v) - min(excess * 0.33 + 1.2, 6));
      o.v += min(6, excess * 0.35);
      a.s = max(a.lastS, o.s - 4.66);
      a.vx -= n * 3.4;
    } else if (z < -3.2 && abs(x) < 1.51) {
      o.v = min(a.v * 0.92, o.v);
      o.s = max(o.lastS, a.s - 4.66);
      a.v *= .994;
    } else {
      a.vx = -n * 4.6;
      o.vx = n * 4.5;
      let delta = (2.13 - abs(x)) * 0.5;
      o.x = clamp(o.x + n * delta, -7.86, 7.86);
      a.x = clamp(a.x - n * delta, -7.86, 7.86);
      a.v *= 0.983;
    }
    collisions++;
    a.inv = CRASH_SETTINGS.trafficCooldown;
    break;
  }
}
function tick(realDt, control) {
  // Real race time runs even in slow motion. Physics uses a scaled step.
  // The outer frame loop calls neither clock while the game is paused.
  const dt = realDt * crash.timeScale();
  raceClock += realDt;
  signalTime = max(0, signalTime - realDt);
  if (live.racing) live.glide(realDt);
  else if (rivals.length) {
    const traffic = [player, ...rivals];
    for (const opponent of rivals) pilot(opponent, dt, traffic);
  }
  if (crash.active) {
    crash.advance(realDt,dt);
  } else {
    drive(dt,control);
    if (!player.finish && !live.racing && !crash.ghost) contacts();
    crash.recover(realDt);
  }
  updateSplits();
  position =
    1 +
    rivals.filter((o) => (o.finish ? (player.finish ? o.finish < player.finish : true) : o.s > player.s))
      .length;
  shake *= exp(-6 * dt);
  shove *= exp(-9 * dt);
  nitroFX = damp(nitroFX, player.using ? 1 : 0, 5.8, dt);
  camX = damp(camX, player.x, 10, dt);
  cameraTilt = damp(
    cameraTilt,
    -player.steer * 0.027 - clamp(curve(player.s + 7) * 1.5, -0.052, 0.052),
    5,
    dt
  );
  for (let a of flashes) {
    a.life -= dt;
    a.pos = add(a.pos, mul(a.vel, dt));
    if (a.kind === 1) a.vel[1] -= dt * 7.5;
  }
  flashes = flashes.filter((a) => a.life > 0);
  if (finishTime) { if (live.racing) live.finish(); else completeHeat(); }
}
function chase() {
  const a = player,
    s = a.s,
    view = crash.external ? 0 : config.cam,
    mobile = innerWidth / innerHeight < 1.1,
    fx = config.motion;
  let yaw = yawAt(s),
    pitch = slope(s),
    spd = clamp(a.v / 90);
  const look = mix3(at(s + 13, a.x * 0.74), at(s + 8, a.x), 0.45),
    ahead = Math.atan2(look[0] - a.ground[0], a.ground[2] - look[2]);
  let swivel = mix3(a.ground, at(s, camX), 0.69),
    h = a.height;
  let fov = [60.5, 64, 76, 74][view] + spd * 3.4 + (fx ? nitroFX * 7 : 0) + (mobile ? 15 : 0);
  let roll = fx ? cameraTilt * spd : 0;
  if (view >= 2) {
    let eye = add(a.pos, dir(a.rot, view === 3 ? [0, 1.26, -0.17] : [0, 1.13, -0.94]));
    let target = add(
      eye,
      dir(
        basis(
          yaw + clamp(a.slip * .34, -.18, .18) + clamp(curve(s + 9) * 4.1, -.19, .19),
          pitch + a.lean * 0.6
        ),
        [0, -0.036, -8]
      )
    );
    return aim(eye, target, fov, 0, view === 3 ? .118 : -.06, view===3 ? roll*.54 : roll);
  }
  let back = [6.88, 5.82][view] + (mobile ? 1.26 : 0),
    height = [3.35, 2.11][view] + (mobile ? 0.7 : 0);
  let yawCam =
    yaw + 0.54 * Math.atan2(sin(ahead - yaw), cos(ahead - yaw)) + shove * 0.27 + a.slip * 0.145;
  let pos = add(swivel, dir(basis(yawCam, pitch), [0, height + h * 0.73, back]));
  if (fx) {
    pos[1] += shake * (Math.random() - 0.5) * 0.36;
    pos[0] += shake * (Math.random() - 0.5) * 0.17;
  }
  let target = add(a.ground, [0, 0.72 + h * 0.875, 0]);
  target = add(target, dir(basis(yaw), [0, 0, -1.35]));
  return aim(pos, target, fov, 0, -0.146 + spd * 0.023, roll);
}
function exhibition() {
  let mobile = innerWidth / innerHeight < 1.1,
    aspect = innerWidth / innerHeight;
  let garage = state === 'garage',
    pan = sin(curTime * 0.29) * (config.motion ? 0.019 : 0);
  let yaw = (garage ? 0.86 : 0.636) + pan + rotation;
  let scale = garage ? 1.13 : 1;
  let dist = 9.42 * scale;
  let fov = (2 * atan(((Math.tan(0.262) * 1.773) / aspect) * (mobile ? 0.617 : 1)) * 180) / PI;
  if (aspect > 2.05) fov = 26.3;
  let h = mobile ? 1.97 : 1.72;
  return aim(
    [-sin(yaw) * dist, h + pan, cos(yaw) * dist],
    [0, 0.729, 0],
    fov,
    mobile ? -0.046 : 0.24,
    mobile ? -0.215 : -0.122
  );
}
function cameraForState() {
  if (state === 'home' || state === 'garage') return exhibition();
  if (crash.active) return crash.shot();
  if (state === 'count' && countdown > 2.14 && !live.racing && config.cam!==3) {
    let a = exhibition(),
      b = chase(),
      f = clamp((3.2 - countdown) / 1.06);
    f = f * f * (3 - 2 * f);
    let pos = mix3(a.pos, b.pos, f),
      target = mix3([0, 0.729, 0], add(b.pos, mul(b.fw, 8)), f);
    return aim(
      pos,
      target,
      lerp((2 * atan(1 / a.lens[1]) * 180) / PI, (2 * atan(1 / b.lens[1]) * 180) / PI, f),
      lerp(a.shift[0], b.shift[0], f),
      lerp(a.shift[1], b.shift[1], f)
    );
  }
  return chase();
}
const clouds = new Model(),
  sparks = new Model(),
  trail = new Model();
function billboard(b, pos, wx, h, c, tag) {
  let r = mul(camera.side, wx),
    u = mul(camera.up, h);
  b.face(sub(add(pos, u), r), add(add(pos, u), r), add(sub(pos, u), r), sub(sub(pos, u), r), c, tag);
}
// A short, speed-dependent wake behind each rear contact patch. Tying age
// to simulation time keeps the mist still while paused.
function sprayStrength(car) {
  if (!config.motion || car.height > .06 || car.air || car.v < 12 ||
      (theme.zone !== 2 && theme.zone !== 0) || area(car.s) === 'tunnel') return 0;
  const exposure = theme.zone===2 ? rainExposure(car.s) : 1;
  return exposure * clamp((car.v - 12) / 54) * (1 - clamp((car.s - player.s - 32) / 53));
}
function tyreSpray(cars) {
  const count = highDetail() ? 7 : 3;
  for (const car of cars) {
    const speed = sprayStrength(car);
    if (!speed) continue;
    for (const side of [-1, 1]) {
      for (let i=0; i<count; i++) {
        const age = (curTime*3.9 + i/count + (side+1)*.15 + car.skin*.141) % 1;
        const spread = (.22 + .48*age)*speed;
        const dx = side*(.92 + age*speed*.53) + sin(13*i+car.skin)*age*.18;
        const behind = 1.64 + age*(.84+speed*3.6);
        if (area(car.s-behind)==='tunnel') continue;
        const p = add(car.ground, dir(car.floorRot, [dx,.09+age*speed*.60,behind]));
        const color = theme.zone===2 ? [ .48,.66,.88 ] : [.92,.96,1.];
        billboard(clouds,p,spread*(1-age*.48),spread*.69,color,19);
      }
    }
  }
}
function drawParticles(cars) {
  tyreSpray(cars);
  for (let part of flashes) {
    let t = part.life / part.start;
    if (part.kind === 0) {
      let size = part.size * (1 - t * 0.8);
      billboard(clouds, part.pos, size, size * .88, mul(rgb(part.color), .74+t*.26), crash.active ? 17 : 10);
    } else {
      let tip = add(part.pos, mul(part.vel, 0.095)),
        q = mul(camera.up, 0.012);
      sparks.face(
        add(part.pos, q),
        sub(part.pos, q),
        sub(tip, q),
        add(tip, q),
        mul(rgb(part.color), 0.72 + t),
        5
      );
      billboard(sparks, part.pos, 0.105, 0.1, part.color, 10);
    }
  }
  for (let i = 1; i < skid.length; i++) {
    let a = skid[i - 1],
      b = skid[i];
    if (b.s - a.s > 2.3 || b.time - a.time > 0.12) continue;
    for (let k of [-1, 1]) {
      let p = (o, z) => at(o.s - 1.5, o.x + k * 0.95 + z, 0.027);
      trail.face(p(a, -0.145), p(a, 0.145), p(b, 0.145), p(b, -0.145), 0x090912, 13);
    }
  }
  if (trail.a.length) trail.upload(true).draw(zero, I, bodyWhite, 0.91);
  if (clouds.a.length) clouds.upload(true).draw(zero, I, bodyWhite, 0.47);
  blending(2);
  for (let car of cars) {
    let geo = meshFor(car),
      { pos, rot } = car;
    if (car.height < 0.32) {
      let dark = theme.night || area(car.s) === 'tunnel';
      spill.draw(car.ground, car.floorRot, bodyWhite, car.braking ? 0.56 : dark ? 0.37 : 0.105);
      if (dark) beams.draw(car.ground, car.floorRot, bodyWhite, 0.23);
    }
    geo.glow.draw(pos, rot, bodyWhite, car.braking ? 1.6 : 0.72);
    if (car.using || car.boost > 0.02) {
      for (let k of [-1, 1]) {
        const jet = add(pos, dir(rot, [0.697 * k, 0.344, 2.493])),
          tail = add(jet, dir(rot, [0, 0.013, 1.1 + Math.random() * 0.85]));
        billboard(sparks, jet, 0.68, 0.42, 0x179bff, 10);
        for (let j of [-1, 1]) {
          let p = add(jet, dir(rot, [0.095 * j, 0, 0])),
            tip = add(tail, dir(rot, [0.069 * j, 0, 0]));
          sparks.beam(p, tip, 0.103, 0x095cff, 5, 6, 0.002);
          sparks.beam(p, mix3(p, tip, 0.71), 0.085, 0x55efff, 5, 5, 0.006);
          billboard(sparks, p, 0.239, 0.219, 0x7cffff, 10);
        }
      }
    }
  }
  if (sparks.a.length) sparks.upload(true).draw();
}
function paintScene() {
  const idle = state === 'home' || state === 'garage',
    s = player.s;
  transform(player);
  let cars = idle ? [] : rivals.filter((o) => !o.finish && o.s > s - 5 && o.s < s + 282);
  // Hide an overlapping remote car before it clips through the driver's camera.
  if(live.racing) cars=cars.filter(o=>abs(o.s-s)>4.4||abs(o.x-player.x)>2.05);
  // A passing car may not obscure the wreck or the shielded driver.
  if (crash.ghost) cars = cars.filter(o=>o.s>s+4.8 || o.s<s-4.8 || abs(o.x-player.x)>3.1);
  for (let c of cars) transform(c);
  const visible = idle || config.cam < 2 || crash.external ||
    (state === 'count' && countdown > 2.2 && config.cam!==3 && !live.racing);
  if (visible && !crash.active) cars.push(player);
  const view = cameraForState();
  roadMirror.render(view, cars);
  beginFrame(view);
  drawWorld(s, false);
  if (!idle && s < 74 && !freeRide()) startArch.draw();
  for (let c of cars) drawCar(c);
  if (crash.active) {
    const roof = area(s)==='tunnel';
    gl.uniform4f(uniforms.laneLight, ...at(s,0,roof?7:40),roof?1:0);
  }
  if (crash.active) crash.draw();
  blending(1);
  drawWorld(s, true);
  castBodyShadows(cars);
  for (let c of cars) drawShadow(c);
  if (crash.active) crash.shadows();
  drawParticles(cars);
  blending(0);
}


// Optional art uses the same depth test as the 3D cars. Remove the pink
// background once on load, keeping the original transparency and soft edges.
const crashArt = (() => {
  const loaded = new Map();
  function removeMagenta(rgba) {
    for (let i = 0; i < rgba.length; i += 4) {
      const red = rgba[i], green = rgba[i+1], blue = rgba[i+2];
      const excess = min(red, blue) - green;
      const key = clamp((excess - 48) / 118) * clamp((min(red, blue) - 88) / 100);
      if (key <= 0) continue;
      rgba[i+3] = round(rgba[i+3] * (1 - key));
      // Despill the partially transparent fringe.
      rgba[i] = max(0, red - excess * key);
      rgba[i+2] = max(0, blue - excess * key);
    }
  }
  function load(name, url) {
    if (!/^data:image\/(?:png|jpeg|webp);base64,/i.test(url)) return;
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = min(1, 1024 / max(image.naturalWidth, image.naturalHeight));
        const w = canvas.width = max(1, round(image.naturalWidth * scale));
        const h = canvas.height = max(1, round(image.naturalHeight * scale));
        const pen = canvas.getContext('2d');
        pen.drawImage(image, 0, 0, w, h);
        const pixels = pen.getImageData(0, 0, w, h);
        removeMagenta(pixels.data);
        if (!pixels.data.some((v,i) => i%4 === 3 && v > 90)) return;
        pen.putImageData(pixels, 0, 0);
        const plane = new Model(), x = w / max(w,h) / 2, y = h / max(w,h) / 2;
        plane.face([-x,y,0],[x,y,0],[x,-y,0],[-x,-y,0],0xffffff,16);
        const tex = texture(1, canvas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        loaded.set(name, { tex, mesh: plane.upload() });
      } catch { /* Invalid artwork uses the matching 3D part. */ }
      finally {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, labelTexture);
      }
    };
    image.src = url;
  }
  function draw(name, pos, size, angle) {
    const part = loaded.get(name);
    if (!part) return false;
    const face = [...mul(camera.side,size), ...mul(camera.up,size), ...mul(camera.fw,-size)];
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, part.tex);
    part.mesh.draw(pos, matrix(face, basis(0,0,angle)));
    gl.bindTexture(gl.TEXTURE_2D, labelTexture);
    return true;
  }
  for (const [name,url] of Object.entries(CRASH_SETTINGS.images)) load(name,url);
  return { draw, removeMagenta };
})();

// Only the wreck gets this treatment. The showroom and clean racing meshes
// remain untouched. Each triangle has three vertices, with 12 numbers each.
function damageBody(b, side) {
  const src = b.a, out = [];
  for (let i = 0; i < src.length; i += 36) {
    const center = k => (src[i+k] + src[i+k+12] + src[i+k+24]) / 3;
    const x = center(0), y = center(1), z = center(2);
    const missingDoor = side*x > .82 && abs(z) < .81 && y > .25 && y < 1.08;
    if (missingDoor || (abs(z) > 2.105 && y < .60)) continue;
    for (let j = i; j < i+36; j += 12) {
      const u = src[j], v = src[j+1], d = src[j+2];
      const crush = clamp((abs(d) - 1.42) * 1.12);
      const fold = sin(d*23 + u*6 + v*3) * crush;
      const dent = clamp((side*u - .49)*2) * clamp(1.4 - abs(d+.45));
      out.push(u * (1 - .16*crush - .24*dent) + fold*.065,
        max(.09, v + .125*fold + crush*(d < 0 ? .19 : -.08) - dent*.08),
        d - Math.sign(d)*crush*(.34 + .16*side*u) + fold*.055);
      for (let k = 3; k < 12; k++) {
        const scorch = k >= 6 && k <= 8 ? 1 - .54*crush - .46*dent : 1;
        out.push(src[j+k] * scorch);
      }
    }
  }
  b.a = out;
  // Exposed frame, sill, torn door opening, cracked windscreen and bare wheel hub.
  b.box(0,.29,0,1.76,.24,3.87,carbon);
  b.box(0,.47,-1.93,1.54,.32,.12,trim,3);
  b.box(0,.44,1.94,1.6,.28,.16,0x22252a,3);
  const inside = (y,z,offset=.83) => [side*offset,y,z];
  b.box(.704*side,.558,-.03,.123,.6,1.63,0x0a0d13);
  // A bucket seat and diagonal roll bars show through the open door.
  b.box(.787*side,.381,.036,.086,.133,.665,0x333c4c);
  b.beam(inside(.38,.26),inside(.84,.41,.77),.097,0x242b37,0,7,.069);
  b.beam(inside(.37,.16,.86),inside(.8,.32,.841),.022,0xcc3115,3);
  b.beam(inside(.423,-.75,.767),inside(.69,-.57,.806),.071,trim,3);
  b.beam(inside(.245,-.82,.95),inside(.738,.631,.829),.028,0x7e8a98,3,7);
  b.beam(inside(.224,.724,.93),inside(.678,-.753,.836),.021,0x616b79,3,7);
  b.beam(inside(.28,.74,.942),inside(.822,.604,.788),.032,carbon);
  b.beam(inside(.66,-.75,.831),inside(1.136,-.177,.612),.028,body,1);
  b.beam(inside(.371,-.793,.948),inside(.254,-.342,.957),.021,trim,3);
  b.beam(inside(.219,.83,.91),inside(.728,.755,.888),.021,chrome,3);
  b.beam([.88*side,.26,-.81],[.94*side,.19,.93],.048,chrome,3);
  const hub = x => [x*side,.395,wheelZ[1]];
  b.beam(hub(0),hub(.95),.14,trim,3,10);
  b.beam(hub(.95),hub(1.015),.214,0x787d88,3,20);
  b.beam(hub(1.015),hub(1.035),.112,carbon,3,14);
  b.beam(hub(1.03),hub(1.078),.061,chrome,3,8);
  for (let i=0; i<5; i++) {
    const lug = [0,.087*cos(i*TAU/5),.087*sin(i*TAU/5)];
    b.beam(add(hub(1.033),lug),add(hub(1.06),lug),.012,chrome,3,6);
  }
  for (let k = 0; k < 7; k++) {
    const xx = (k-3)*.217;
    b.beam([xx,.30,2.025],[xx+.11,.51+.05*sin(k),2.01],.022,chrome,3);
    b.beam([.23*side,1.075,-.68],[.23*side+.31*cos(k*2.33),1.075+.151*sin(k*2.33),-.68+.292*sin(k*2.33)],.006,0xaacada,3);
  }
  return b.upload();
}

// Reuse the game's tyre, paint and glass materials. Keep one damaged body
// in memory and reuse the same small set of parts for every collision.
const crashMeshes = (() => {
  let parts, damaged, key;
  function build() {
    function bumper(front) {
      const b = new Model(), bend = front ? 1 : -1;
      b.box(0,0,0,1.78,.27,.15,body,1);
      b.box(0,-.105,0,1.87,.077,.21,carbon,3);
      b.box(0,.015,0,1.02,.144,.17,carbon);
      for (const k of [-1,1]) {
        b.box(k*.896,0,bend*.117,.158,.25,.37,body,1);
        b.box(k*.684,.066,0,.258,.047,.163,front ? ice : led,5);
        b.beam([k*.84,.11,0],[k*.97,.02,bend*.31],.042,trim,3);
      }
      return b.upload();
    }
    const door = new Model(), glass = new Model();
    door.box(0,-.15,0,.112,.56,1.56,body,1);
    door.box(0,-.39,0,.12,.095,1.61,trim,3);
    door.box(0,.095,.52,.135,.041,.265,carbon);
    door.face([0,.13,-.75],[0,.48,-.29],[0,.46,.626],[0,.13,.76],windowGlass,2);
    door.beam([0,.13,-.76],[0,.49,-.28],.026,trim,3);
    door.beam([0,.49,-.28],[0,.47,.65],.028,carbon);
    door.beam([0,.47,.65],[0,.13,.77],.028,body,1);
    glass.tri([-.079,-.058,0],[.091,-.019,.02],[.034,.128,-.045],0xb3e4ff,3);
    glass.tri([-.079,-.058,0],[-.091,.021,-.015],[.034,.128,-.045],0x84c8ed,5);
    return { front:bumper(true), rear:bumper(false), glass:glass.upload(),
      door:door.upload(), left:wheelMesh(false,-1), right:wheelMesh(false,1) };
  }
  function get(side) {
    if (!parts) parts = build();
    const kit = save.kits[player.skin], next = [player.skin,kit,side].join('/');
    if (key !== next) {
      if (damaged) damaged.destroy();
      damaged = makeCar(player.skin,kit,side);
      key = next;
    }
    return { ...parts, damaged };
  }
  return { get };
})();

const crash = (() => {
  const cfg = CRASH_SETTINGS;
  let wreck = null, recovery = null;
  const isProtected = () => recovery !== null && recovery.time+1e-8 < cfg.shieldSeconds;
  const chaseOverride = () => isProtected() && !recovery.cameraChanged && config.cam >= 2;
  function reset() {
    wreck = recovery = null;
  }
  function timeScale() {
    if (!wreck || wreck.time+1e-8 >= cfg.slowSeconds) return 1;
    return clamp(cfg.slowRate,.01,1);
  }
  function pulse() {
    if (!isProtected()) return 0;
    return .5 - .5*cos(TAU*recovery.time / max(.01,cfg.blinkSeconds));
  }

  // Parts inherit forward momentum. The door and rear tyre leave from
  // the open side of the vehicle, away from the barrier.
  function breakApart(side, speed) {
    const pieces = [], a = player;
    function toss(name, dx, height, forward, vx, vy, v, spin, radius, size) {
      pieces.push({ name, x:a.x+dx, s:a.s+forward, y:a.height+height,
        vx, vy, v, spin, radius, size, angles:[a.slip,0,0], grounded:false });
    }
    toss('front',0,.47,2.21, side*1.24,4.9,speed*.81,[4*side,6,4],.15,1.98);
    toss('rear',0,.42,-2.17, side*5.3,4.25,speed*.79,[-5,6,3*side],.16,1.91);
    toss('door',side,.73,.1, side*8.6,6.8,speed*.86,[6,3,-6*side],.1,1.65);
    toss('wheel',side,.43,-1.46, side*2.6,5.65,speed*.72,[.66,-speed/.394,.58],.394,.79);
    for (let j = 0; j < 24; j++) {
      const r = Math.random;
      toss('glass',(r()-.5)*1.58,1.02,r()*1.15-.35,side*(r()*13-4),
        1.8+r()*6.2, speed*(.45+r()*.73),[r()*17,r()*20,r()*24],.034,.21);
    }
    return pieces;
  }
  function movePart(p, dt) {
    const tire = p.name === 'wheel';
    const drag = exp(-(p.grounded ? (tire ? 1.48 : 4.8) : (p.name === 'glass' ? 1.54 : .62))*dt);
    p.x += p.vx*dt;
    p.s += p.v*dt;
    p.vx *= drag;
    p.v *= drag;
    if (abs(p.x) > roadWidth-p.radius) {
      p.x = Math.sign(p.x)*(roadWidth-p.radius);
      p.vx *= -.36;
    }
    for (let j=0; j<3; j++) {
      p.angles[j] += p.spin[j]*dt;
      p.spin[j] *= drag;
    }
    if (p.grounded) {
      // Let flat panels settle onto the asphalt and let the wheel roll.
      const rest = p.name === 'door' ? PI/2 : 0;
      for (const j of [1,2]) {
        if (tire && j === 1) continue;
        const flat = j === 2 ? rest : 0;
        p.angles[j] = damp(p.angles[j],flat+PI*round((p.angles[j]-flat)/PI),12,dt);
      }
    }
    const floorY = p.radius + (tire || p.name === 'glass' ? 0 :
      p.name === 'door' ? .68*abs(sin(p.angles[1])) + .32*abs(cos(p.angles[2])) :
      .8*abs(sin(p.angles[2])) + .09*abs(sin(p.angles[1])));
    if (p.grounded) { p.y = floorY; return; }
    p.vy -= 12.4*dt;
    p.y += p.vy*dt;
    if (p.y <= floorY && p.vy < 0) {
      p.y = floorY;
      p.vy *= tire ? -.52 : -.24;
      p.v *= tire ? .88 : .61;
      p.vx *= .68;
      p.grounded = p.vy < 1.05;
      for (let j=0; j<3; j++) p.spin[j] *= tire && j===1 ? .84 : .48;
    }
  }

  function spray(pos, count, speed) {
    const frame = basis(yawAt(player.s),slope(player.s));
    const colors = [0xff6013,0xffac32,0xffde79,0xfff4bc];
    for (let j=0; j<count; j++) {
      const r = Math.random;
      const velocity = dir(frame, [(r()-.5)*15, .35+r()*6.8, (r()-.52)*21 - speed*.42]);
      particle(add(pos,[(r()-.5)*.39,r()*.325,(r()-.5)*.36]), velocity,
        .097,colors[j%4],cfg.sparkLife*(.49+.68*r()),1);
    }
  }
  function start(impactSide, wall) {
    const a = player;
    if (wreck || isProtected() || a.finish) return;
    const side = abs(a.x) > roadWidth*.47 ? -Math.sign(a.x) : -impactSide;
    const speed = clamp(a.v*.47,12,26);
    const slideTime = clamp(cfg.slideSeconds,.01,max(.01,cfg.respawnSeconds));
    // Convert the real-time slide to physics time so drag still stops the car.
    const duration = max(.01, slideTime - min(slideTime,cfg.slowSeconds)*(1-clamp(cfg.slowRate,.01,1)));
    wreck = {
      time:0, age:0, speed, duration, side, heading:a.slip, yaw:a.slip,
      lateral:side*(wall ? 7.75 : 5.3), lift:max(0,a.rise*.45)+3.75,
      pitch:0, roll:0, nextSmoke:0, nextSpark:0, mesh:crashMeshes.get(side),
      pieces:breakApart(side,speed)
    };
    recovery = null;
    collisions++;
    raceAudio.impact();
    clearInputs();
    a.v = speed;
    a.vx = a.steer = a.boost = a.inv = a.lean = 0;
    a.using = a.drift = a.braking = a.slipstream = a.air = false;
    a.onRamp = null;
    shove = shake = nitroFX = signalTime = cameraTilt = 0;
    flashes = [];
    spray(at(a.s + (wall ? .43 : 1.95),a.x + impactSide*(wall ? 1 : .46),a.height+.34),54,speed);
    spray(at(a.s - 1.59,a.x + side*.91,a.height+.28),28,speed);
  }

  // Prefer one of the four lanes, with room for the whole car and traffic
  // approaching from behind. Never advance along the course to escape a crash.
  function safeSpot() {
    let best, bestScore = -Infinity;
    const lane = min(1.98,(roadWidth-1.9)/3);
    const backLimit = max(0, player.s - floor(player.s/theme.length)*theme.length);
    for (const back of [0,6,12,18,24,30]) {
      if (back > backLimit || (back && live.racing)) break;
      const s = player.s - back;
      for (const x of [-lane,lane,-3*lane,3*lane,0,-2*lane,2*lane]) {
        let score = -back*1.5 - abs(x)*.32 - abs(x-player.x)*.057;
        if (x === 0 || abs(x) === 2*lane) score -= 8;
        for (const p of pads) {
          const gap = p.s - localS(s);
          if (gap >= -p.len-3 && gap < 16 && abs(x-p.x)<p.w*.5+1.3)
            score -= gap < 3 ? 20000 : 35;
        }
        for (const o of rivals) {
          if (o.finish) continue;
          const dz = o.s-s, gap = dz - round(dz/theme.length)*theme.length;
          if (abs(gap)<6.4 && abs(o.x-x)<2.65) score -= 10000;
          for (const t of [0,.32,.72,1.16]) {
            const dx = o.x+o.vx*t-x, ds = gap+o.v*t-8*t-6*t*t;
            score -= 21*clamp(1-abs(ds)/17)*clamp(1-abs(dx)/3.42);
          }
        }
        if (score > bestScore) { bestScore = score; best = { x,s }; }
      }
      if (bestScore > -9000) break;
    }
    return best;
  }
  function respawn() {
    const {x,s} = safeSpot();
    const {skin,paint,fuel,passed,burnt} = player;
    // Preserve the driver's identity, fuel, score and already collected pads.
    Object.assign(player,initCar(0,skin,paint,x,s),{fuel,passed,burnt,v:8,braking:false});
    camX = x;
    cameraTilt = signalTime = nitroFX = 0;
    flashes = [];
    wreck = null;
    recovery = { time:0, cameraChanged:false, accelerating:true };
  }

  function advance(realDt, dt) {
    const w = wreck, a = player;
    w.time += realDt;
    w.age += dt;
    const t = clamp(w.age / w.duration);
    a.lastS = a.s;
    a.v = w.speed * (1-t)**1.36;
    a.s = min(a.s + a.v*dt, max(a.s,raceEnd()-.5));
    a.x += w.lateral*(1-t)**1.8*dt;
    a.spin = (a.spin + a.v*dt/.395) % TAU;
    // Ballistic hop with a small second bounce. The spin eases to rest.
    w.lift -= 13.7*dt;
    a.height += w.lift*dt;
    if (a.height <= 0) {
      a.height = 0;
      if (w.lift < -2.2) spray(at(a.s,a.x,.13),16,a.v);
      w.lift = w.lift < -1 ? -.21*w.lift : 0;
    }
    w.yaw = w.heading + w.side*(TAU+1.04)*(1-(1-t)**2.12);
    w.roll = w.side*(.45*sin(w.age*9.1)*(1-t)**2 - .073*t);
    w.pitch = .158*sin(w.age*12.5)*(1-t)**2 + .031*t;
    a.slip = Math.atan2(sin(w.yaw),cos(w.yaw));
    // A spinning coupe needs more space sideways than one facing forward.
    const limit = roadWidth - 1.13*abs(cos(w.yaw)) - 2.13*abs(sin(w.yaw));
    a.x = clamp(a.x,-limit,limit);
    for (const p of w.pieces) movePart(p,dt);
    if (a.height < .12 && a.v > 1.1 && w.age >= w.nextSpark) {
      spray(at(a.s-.61,a.x,.12),3,a.v);
      w.nextSpark = w.age + cfg.sparkLife/15;
      skid.push({s:a.s,x:a.x,time:raceClock});
    }
    if (w.age >= w.nextSmoke) {
      const r = Math.random;
      const hood = dir(basis(yawAt(a.s)+w.yaw),[0,.64+a.height,-1.46]);
      const pos = add(at(a.s,a.x),hood);
      particle(add(pos,[r()-.5,r()*.17,r()-.5]),[.67+r()*.44,1.4+r()*.95,.29],
        1.14+r()*1.14,theme.night ? 0x909ab2 : (r()<.55 ? 0x303542 : 0x686c7b),
        cfg.smokeLife*(.76+r()*.45),0);
      w.nextSmoke = w.age + cfg.smokeLife/34;
    }
    if (w.time + 1e-8 >= cfg.respawnSeconds) respawn();
  }
  function recover(dt) {
    if (!recovery) return;
    recovery.time += dt;
    if (recovery.time+1e-8 >= max(cfg.shieldSeconds,cfg.accelerationSeconds) || player.finish) recovery = null;
  }
  function rollOn(car, control, dt) {
    if (!recovery || !recovery.accelerating) return;
    if (control.brake || control.drift) recovery.accelerating = false;
    if (!recovery.accelerating || car.air || recovery.time >= cfg.accelerationSeconds) return;
    const t = clamp(recovery.time / max(.01,cfg.accelerationSeconds));
    const target = 8 + 31*t*t*(3-2*t);
    // This is a gentle launch, not a teleport to top speed. Braking cancels it.
    car.v = min(max(car.v,target),car.v+dt*21);
  }

  // Follow the wreck from the open side of the road, including when the
  // driver's normal view is inside the car. No random camera motion on pause.
  function shot() {
    const a = player, w = wreck, narrow = innerWidth / innerHeight < 1.1;
    const portrait = clamp((1.08-innerWidth/innerHeight)*1.65);
    const t = clamp(w.time / max(.01,cfg.respawnSeconds));
    const arc = config.motion ? t*t*(3-2*t) : .37;
    const lateral = clamp(a.x + w.side*(2.54+arc*2.33),2-roadWidth,roadWidth-2);
    const back = 5.82 + portrait*3.5 - arc*2.23;
    const pos = at(a.s-back,lateral,2.02 + 1.43*sin(arc*PI) + a.height*.48 + portrait*1.45);
    const target = at(a.s,a.x,.79 + a.height*.72);
    const shake = config.motion ? clamp(1 - w.time/max(.01,cfg.shakeSeconds))**2 : 0;
    pos[1] += shake*.21*sin(81*w.time);
    pos[0] += shake*.22*cos(63*w.time);
    return aim(pos,target, (narrow ? 64 : 51)-arc*10+portrait*18,0,-.042,
      w.side*(shake*.053*sin(w.time*75)+(config.motion ? .044*sin(t*PI) : 0)));
  }
  function draw() {
    const a = player, w = wreck, m = w.mesh;
    const road = basis(yawAt(a.s),slope(a.s));
    const rot = matrix(road,basis(w.yaw,w.pitch,w.roll));
    const center = add(a.pos, dir(road,[0,.65+abs(sin(w.roll))*.54,0]));
    const origin = sub(center,dir(rot,[0,.65,0]));
    const paint = paints[a.paint];
    if (!crashArt.draw('wreck',center,4.42,w.yaw)) {
      m.damaged.draw(origin,rot,paint);
      for (let k=0; k<2; k++) {
        const mesh = k === 0 ? wheels : (w.side>0 ? m.left : m.right);
        const ax = add(origin,dir(rot,[0,.395,wheelZ[k]]));
        const rim = matrix(rot,basis(0,-a.spin));
        mesh.draw(add(ax,dir(rim,[0,-.395,0])),rim);
      }
    }
    for (const p of w.pieces) {
      const center = at(p.s,p.x,p.y);
      if (crashArt.draw(p.name,center,p.size,p.angles[2]+p.angles[1])) continue;
      const rot = matrix(basis(yawAt(p.s),slope(p.s)),basis(...p.angles));
      if (p.name === 'wheel') {
        const wheel = w.side > 0 ? m.right : m.left;
        wheel.draw(sub(center,dir(rot,[.941*w.side,.395,0])),rot);
      } else m[p.name].draw(center,rot,paint);
    }
  }
  function shadows() {
    drawShadow(player);
    for (const p of wreck.pieces) {
      if (p.name === 'glass') continue;
      const size = p.size*.42, plane = basis(yawAt(p.s)+p.angles[0],slope(p.s));
      const mat = [...mul(plane.slice(0,3),size),...plane.slice(3,6),...mul(plane.slice(6),size*.37)];
      shadow.draw(at(p.s,p.x),mat,bodyWhite,.72/(1+p.y));
    }
  }

  function overlay(w,h) {
    if (!wreck && !isProtected()) return;
    ctx.save();
    if (wreck) {
      const t = wreck.time/max(.01,cfg.respawnSeconds);
      const flash = config.motion ? clamp(1-wreck.time/max(.01,cfg.shakeSeconds))**3 : 0;
      // A warm impact vignette and a short letterbox, below the existing HUD.
      const radius = Math.hypot(w,h)*.56;
      const vignette = ctx.createRadialGradient(w*.5,h*.53,h*.16,w*.5,h*.53,radius);
      vignette.addColorStop(0,'rgba(7,6,13,0)');
      vignette.addColorStop(.69,'rgba(20,12,23,.24)');
      vignette.addColorStop(1,'rgba(2,3,10,.88)');
      ctx.fillStyle = vignette;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle = 'rgba(255,133,57,' + flash*.19 + ')';
      ctx.fillRect(0,0,w,h);
      const bar = h*.044*min(1,t*12,(1-t)*14);
      ctx.fillStyle = '#050710e8';
      ctx.fillRect(0,0,w,bar);
      ctx.fillRect(0,h-bar,w,bar);
    } else {
      const beam = ctx.createLinearGradient(0,0,w,0);
      beam.addColorStop(0,'#2de6ff');
      beam.addColorStop(.115,'#45efff00');
      beam.addColorStop(.885,'#45efff00');
      beam.addColorStop(1,'#2de6ff');
      ctx.globalAlpha = .055+.13*pulse();
      ctx.fillStyle = beam;
      ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  function notice() {
    const el = $('notice');
    const phase = wreck ? 'wreck' : isProtected() ? 'shield' : '';
    if (el.dataset.phase !== phase) el.dataset.phase = phase;
    if (!phase) return false;
    const length = wreck ? cfg.respawnSeconds : cfg.shieldSeconds;
    const remaining = max(0,length-(wreck || recovery).time);
    el.style.setProperty('--left',clamp(remaining / max(.01,length))*100+'%');
    el.style.color = wreck ? '#ffac54' : '#6ff7ff';
    const timer = (Math.ceil(remaining*10-1e-6)/10).toFixed(1);
    el.textContent = (wreck ? 'WRECKED   /   ' : 'SHIELD   /   ') + timer + ' s';
    return true;
  }
  return {
    get active() { return !!wreck; },
    get shielded() { return isProtected(); },
    get external() { return !!wreck || chaseOverride(); },
    get ghost() { return !!wreck || isProtected(); },
    changeCamera() { if (recovery) recovery.cameraChanged = true; },
    reset, timeScale, start, advance, recover, rollOn, shot, draw, shadows, overlay, notice, pulse
  };
})();
