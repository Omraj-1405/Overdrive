// Menu, controls, race HUD and local records

// Entry point. This script runs after the renderer, vehicle, road and racing scripts.
raceAudio.capture();
const fx = $('effects'),
  ctx = fx.getContext('2d'),
  keys = new Set(),
  pressed = new Map(),
  storageKey = 'overdrive.horizon.live.v1';
let dialog = '',
  selected = 0,
  garageColors = [],
  lastTime = 0,
  frameBank = 0,
  scale = 1,
  frameCount = 0,
  frameTotal = 0,
  dirty = true,
  seenPad = false,
  lastPad = [];
const fmt = (n) => String(n).padStart(2, '0'),
  timeStr = (t) => fmt(floor(t / 60)) + ':' + fmt(floor(t) % 60) + '.' + fmt(floor(t * 100) % 100);
const cssColor = (arr) => 'rgb(' + arr.map((v) => round(v * 255)).join(',') + ')';

// Graphics quality controls the number of pixels rendered. The HUD has its own scale.
function resize() {
  let w = innerWidth,
    h = innerHeight,
    px = w * h;
  let ratio =
    config.quality === 0
      ? min(devicePixelRatio, 1.6, Math.sqrt(2300000 / px)) * scale
      : config.quality === 1
        ? min(2, devicePixelRatio * 1.25, Math.sqrt(3700000 / px))
        : min(1, Math.sqrt(885000 / px));
  cv.width = max(1, round(w * ratio));
  cv.height = max(1, round(h * ratio));
  let r = min(1.5, devicePixelRatio);
  fx.width = w * r;
  fx.height = h * r;
  ctx.setTransform(r, 0, 0, r, 0, 0);
  document.body.classList.toggle('mobile', config.touch);
  dirty = true;
}
function switchState(next) {
  state = next;
  raceAudio.onState(next);
  document.body.dataset.state = next;
  dirty = true;
  lastTime = performance.now();
  frameBank = 0;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

let wheelDrag = null,
  wheelAxis = 0;
function clearInputs() {
  wheelDrag = null;
  wheelAxis = 0;
  keys.clear();
  pressed.clear();
  document.querySelectorAll('.held').forEach((el) => el.classList.remove('held'));
}
function startHeat() {
  if(live.room && !live.racing) return;
  const held = ['KeyW', 'ArrowUp'].filter((k) => keys.has(k));
  dismiss();
  clearInputs();
  for (let k of held) keys.add(k);
  lastReward = null;
  prepareHeat();
  switchState('count');
  if (freeRide()) countdown = 1.1;
  frameCount = frameTotal = 0;
  $('counter').textContent = '';
  $('notice').textContent = '';
  $('boostKey').textContent = seenPad ? 'A' : 'SPACE';
}
let priorState = 'race';
function pauseHeat() {
  if (live.racing) return;
  if (!['race', 'count'].includes(state)) return;
  priorState = state;
  switchState('paused');
  clearInputs();
  openDialog('pause');
}
function resumeHeat() {
  if (state !== 'paused') return;
  dismiss();
  clearInputs();
  switchState(priorState);
}

function dismiss() {
  raceAudio.closePanel();
  dialog = '';
  $('overlay').hidden = true;
  document.querySelectorAll('main,#garage,#top,#hud').forEach((a) => (a.inert = false));
  dirty = true;
}
function back() {
  if(dialog==='exitDuel'){dismiss();return}
  if(live.room) { if(dialog || !live.racing) live.leave(); else openDialog('exitDuel'); return; }
  if (dialog === 'finish') goHome();
  else if (dialog === 'pause') resumeHeat();
  else if (dialog && state === 'paused') openDialog('pause');
  else if (dialog) dismiss();
  else if (state === 'garage') goHome();
  else pauseHeat();
}
function option(text, fn, main = false) {
  let item = document.createElement('button');
  item.className = main ? 'primary' : 'secondary';
  item.textContent = text;
  item.onclick = fn;
  $('dialogBody').append(item);
  return item;
}

// Create the controls, settings, pause and finish panels on demand.
function openDialog(id) {
  raceAudio.closePanel();
  dialog = id;
  dirty = true;
  let content = $('dialogBody');
  content.innerHTML = '';
  document.querySelectorAll('main,#garage,#top,#hud').forEach((a) => (a.inert = true));
  $('overlay').hidden = false;
  $('overline').textContent = 'OVERDRIVE';
  $('close').title = 'Close';
  $('modal').dataset.panel = id;
  if (customPanel(id, content)) {
    /* Built by panels.js */
  } else if (id === 'sound') {
    $('dialogTitle').textContent = 'Sound';
    raceAudio.panel(content);
    option('DONE', back, true);
  } else if (id === 'controls') {
    $('dialogTitle').textContent = 'Controls';
    let bindings = config.touch
      ? [
          ['Steer', 'Left / Right'],
          ['Accelerate', 'Automatic'],
          ['Brake', 'Brake'],
          ['Drift', 'Drift + steer'],
          ['Nitro', 'Nitro'],
          ['Camera', 'Camera icon'],
        ]
      : [
          ['Accelerate', 'W   /   ↑', 'RT'],
          ['Brake', 'S   /   ↓', 'LT'],
          ['Steer', 'A  D   /   ←  →', 'Stick'],
          ['Drift', 'Shift + steer', 'X'],
          ['Nitro', 'Space', 'A'],
          ['Camera', 'C', 'Y'],
          ['Pause', 'Esc', 'Start'],
        ];
    if (!config.touch)
      content.innerHTML =
        '<div class="binding caption">Driving<span>Keys &nbsp; / &nbsp; Gamepad</span></div>';
    content.innerHTML +=
      bindings
        .map(
          ([act, key, pad]) =>
            '<div class="binding">' +
            act +
            '<span><kbd>' +
            key +
            '</kbd>' +
            (pad || '') +
            '</span></div>'
        )
        .join('') +
      '<p>Drift through a bend or draft behind a rival to refill nitro. Hit blue strips for a boost and gold ramps for air time. Cycle four cameras to reach the cockpit. Pick a wheel in Settings. Drag the wheel rim to steer in the cockpit. Tap your credits to export progress.</p>' +
      '<p>Hard impacts start an automatic recovery. Once the car flashes blue, steer away from traffic. ' +
      (config.touch ? 'Use Pause to restart a solo drive.' : 'Press R during a solo crash to restart the race.') + '</p>';
    option('GOT IT', back, true);
  } else if (id === 'settings') {
    $('dialogTitle').textContent = 'Settings';
    let opts = [
      ['Difficulty', 'skill', ['Rookie', 'Sport', 'Pro']],
      ['Steering', 'response', ['Smooth', 'Balanced', 'Quick']],
      ['Graphics', 'quality', ['Adaptive', 'High', 'Performance']],
      ['Camera', 'cam', ['Chase', 'Low chase', 'Hood', 'Cockpit']],
      ['Camera motion', 'motion', ['Off', 'On']],
      ['Touch controls', 'touch', ['Off', 'On']],
      ['Auto-accelerate', 'auto', ['Off', 'On']],
    ];
    for (let [name, key, values] of opts) {
      const row = document.createElement('div'),
        label = document.createElement('span'),
        btn = document.createElement('button');
      label.textContent = name;
      row.className = 'setting';
      btn.textContent = key === 'auto' && config.touch ? 'On · Touch' : values[+config[key]];
      btn.disabled = key === 'auto' && config.touch;
      btn.setAttribute('aria-label', name + ' · ' + btn.textContent);
      btn.onclick = () => {
        let n = (Number(config[key]) + 1) % values.length;
        config[key] = typeof config[key] === 'boolean' ? !!n : n;
        if(key==='cam') live.cameraLabel();
        remember();
        scale = 1;
        resize();
        openDialog('settings');
        $('dialogBody')
          .querySelectorAll('.setting button')
          [opts.findIndex((o) => o[1] === key)].focus({ preventScroll: true });
      };
      row.append(label, btn);
      content.append(row);
    }
    option('CUSTOMIZE COCKPIT', openCabin);
    option('DONE', back, true);
  } else if (id === 'pause') {
    $('dialogTitle').textContent = 'Paused';
    $('overline').textContent = theme.name.join(' ');
    option('RESUME', resumeHeat, true);
    option(freeRide() ? 'RESTART DRIVE' : 'RESTART RACE', startHeat);
    option('CONTROLS', () => openDialog('controls'));
    option('SOUND', () => openDialog('sound'));
    option('SETTINGS', () => openDialog('settings'));
    option('MAIN MENU', () => goHome());
  }
  $('overlay').firstElementChild.scrollTop = 0;
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    $('full').hidden = true;
  }
}
document.addEventListener('fullscreenchange', () => {
  $('fullIcon').setAttribute('href', document.fullscreenElement ? '#i-exit' : '#i-full');
  resize();
});
if (!document.fullscreenEnabled) $('full').hidden = true;
const actions = {
  driverID: () => openDialog('online'),
  duel: () => openDialog('online'),
  viewMode: () => {changeCamera();live.cameraLabel();},
  prev: () => stepRoute(-1),
  next: () => stepRoute(1),
  directory: openDirectory,
  lapLabel: openDirectory,
  profile: () => openDialog('profile'),
  saveAlert: () => openDialog('profile'),
  gallery: () => {
    carFilter = 0;
    carPage = floor(selected / 10);
    openDialog('cars');
  },
  kit: () => {
    garageKits[selected] = (garageKits[selected] + 1) % 3;
    chooseVehicle(selected);
  },
  tuning: () => {
    garageTunes[selected] = (garageTunes[selected] + 1) % 4;
    chooseVehicle(selected);
  },
  custom: openCabin,
  start: startHeat,
  garageButton: openGarage,
  carLink: openGarage,
  prevCar: () => chooseVehicle(selected - 1),
  nextCar: () => chooseVehicle(selected + 1),
  drive: acceptCar,
  cancelGarage: () => goHome(),
  full: fullscreen,
  controls: () => openDialog('controls'),
  audioBtn: () => openDialog('sound'),
  settings: () => openDialog('settings'),
  pause: () => live.racing?openDialog('exitDuel'):pauseHeat(),
  close: back,
  camera: changeCamera,
};
for (let id in actions) $(id).onclick = actions[id];
$('overlay').onclick = (e) => {
  if (e.target === $('overlay') && dialog !== 'finish') back();
};
function changeCamera() {
  if (crash.active) return;
  crash.changeCamera();
  wheelDrag = null;
  wheelAxis = 0;
  config.cam = (config.cam + 1) % 4;
  live.cameraLabel();
  remember();
  announce(['CHASE', 'LOW CHASE', 'HOOD', 'COCKPIT'][config.cam], '#ffffff', 0.91);
  dirty = true;
}
function navigate(k) {
  if (k === 'KeyM') {
    let silent = raceAudio.mute();
    if (state === 'race') announce(silent ? 'SOUND OFF' : 'SOUND ON', '#ffffff', 0.85);
    return;
  }
  if (k === 'Escape' || (k === 'KeyP' && state !== 'home')) {
    back();
    return;
  }
  if (k === 'KeyC' && state==='home' && !dialog) {changeCamera();live.cameraLabel();return;}
  if (k === 'KeyF') {
    fullscreen();
    return;
  }
  if (dialog) {
    if (k === 'Enter') $('dialogBody').querySelector('.primary')?.click();
    if (dialog === 'pause' && k === 'KeyR') startHeat();
    return;
  }
  let n = ['ArrowRight', 'KeyD'].includes(k) ? 1 : ['ArrowLeft', 'KeyA'].includes(k) ? -1 : 0;
  if (state === 'home' || state === 'garage') {
    if (k === 'KeyH') openDialog('controls');
    else if (state === 'home') {
      if (k === 'KeyG') openGarage();
      else if (k === 'Enter' || k === 'Space' || k === 'KeyW' || k === 'ArrowUp') startHeat();
      else if (n) stepRoute(n);
      else if (k === 'KeyT') openDirectory();
    } else {
      if (k === 'Enter') acceptCar();
      else if (n) chooseVehicle(selected + n);
      else if (k === 'ArrowUp' || k === 'ArrowDown') {
        garageColors[selected] = wrap(player.paint + (k === 'ArrowUp' ? 1 : -1), paints.length);
        chooseVehicle(selected);
      }
    }
  } else if (k === 'KeyC') changeCamera();
  else if (k === 'KeyR' && state === 'race' && crash.ghost && !live.racing) startHeat();
}
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (['INPUT','SELECT','TEXTAREA'].includes(e.target?.tagName) && e.code !== 'Escape') return;
  if (
    (e.code === 'Enter' || e.code === 'Space') &&
    (e.target instanceof HTMLButtonElement || e.target?.tagName==='A') &&
    !['race', 'count'].includes(state)
  )
    return;
  if (e.code.startsWith('Arrow') || ['Space', 'Escape', 'Enter'].includes(e.code)) e.preventDefault();
  if (!crash.active) keys.add(e.code);
  if (!e.repeat) navigate(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => {
  raceAudio.stopPreview();
  clearInputs();
  pauseHeat();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseHeat();
  lastTime = performance.now();
});
window.addEventListener('resize', resize);
cv.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  pauseHeat();
  $('compat').hidden = false;
});
cv.addEventListener('webglcontextrestored', () => location.reload());
for (let btn of document.querySelectorAll('[data-input]')) {
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (crash.active) return;
    btn.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, btn.dataset.input);
    btn.classList.add('held');
  });
  const off = (e) => {
    pressed.delete(e.pointerId);
    btn.classList.remove('held');
  };
  for (let key of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(key, off);
}
let dragStart = null;
// The visible wheel doubles as an analogue control for mouse and touch.
function wheelPoint(e) {
  const radius = min(innerHeight * 0.218, innerWidth * 0.258);
  const x = e.clientX - innerWidth * 0.5,
    y = e.clientY - (innerHeight * 0.654 + radius);
  return { angle: Math.atan2(y, x), d: Math.hypot(x, y) / radius };
}
cv.addEventListener('pointerdown', (e) => {
  if (crash.active) return;
  if (config.cam !== 3 || state !== 'race' || dialog || wheelDrag !== null || e.button !== 0) return;
  const p = wheelPoint(e);
  if (p.d > 1.16 || p.d < 0.18) return;
  cv.setPointerCapture(e.pointerId);
  wheelDrag = { pointer: e.pointerId, angle: p.angle, delta:0 };
  wheelAxis = 0;
});
cv.addEventListener('pointermove', (e) => {
  if (!wheelDrag || wheelDrag.pointer !== e.pointerId) return;
  const atWheel=wheelPoint(e);
  if(atWheel.d<.15) return;
  const d = atWheel.angle-wheelDrag.angle;
  wheelDrag.angle=atWheel.angle;
  wheelDrag.delta=clamp(wheelDrag.delta + Math.atan2(sin(d), cos(d)), -.88,.88);
  wheelAxis=clamp(wheelDrag.delta/.88,-1,1);
});
for (let event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  cv.addEventListener(event, (e) => {
    if (wheelDrag?.pointer === e.pointerId) {
      wheelDrag = null;
      wheelAxis = 0;
    }
  });
cv.addEventListener('pointerdown', (e) => {
  if (state === 'garage') {
    cv.setPointerCapture(e.pointerId);
    dragStart = [e.clientX, rotation];
  }
});
cv.addEventListener('pointermove', (e) => {
  if (dragStart && state === 'garage') {
    rotation = dragStart[1] + ((e.clientX - dragStart[0]) * 5) / innerWidth;
    dirty = true;
  }
});
cv.addEventListener('lostpointercapture', () => (dragStart = null));

// Keep key bindings here in sync with the text in the controls dialog.
function controller() {
  let pad;
  try {
    pad = Array.from(navigator.getGamepads?.() || []).find(Boolean);
  } catch {}
  let buttons = pad ? pad.buttons.map((a) => a.pressed) : [],
    stick = pad?.axes[0] || 0;
  const down = (i) => buttons[i] && !lastPad[i];
  if (pad) {
    seenPad = true;
    if (down(9)) {
      if (state === 'home' && !dialog) startHeat();
      else navigate('Escape');
    } else if (down(1)) navigate('Escape');
    else if (down(3)) navigate('KeyC');
    else if (!['race', 'count'].includes(state)) {
      if (down(0)) navigate('Enter');
      if (down(14) || down(4)) navigate('ArrowLeft');
      if (down(15) || down(5)) navigate('ArrowRight');
      if (down(2)) navigate('KeyG');
      if (down(12)) navigate('ArrowUp');
      if (down(13)) navigate('ArrowDown');
    }
  }
  lastPad = buttons;
  let touch = new Set(pressed.values()),
    right = keys.has('ArrowRight') || keys.has('KeyD') || touch.has('right') || buttons[15],
    left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.has('left') || buttons[14];
  return {
    steer:
      wheelDrag && config.cam === 3
        ? wheelAxis
        : right
          ? 1
          : left
            ? -1
            : abs(stick) > 0.12
              ? (Math.sign(stick) * (abs(stick) - 0.12)) / 0.88
              : 0,
    gas: keys.has('KeyW') || keys.has('ArrowUp') || buttons[7],
    brake: keys.has('KeyS') || keys.has('ArrowDown') || touch.has('brake') || buttons[6],
    drift: keys.has('ShiftLeft') || keys.has('ShiftRight') || touch.has('drift') || buttons[2],
    nitro: keys.has('Space') || touch.has('nitro') || buttons[0],
  };
}
function hud() {
  const a = player,
    percent = (freeRide() ? localS(a.s) / theme.length : clamp(a.s / raceEnd())) * 100,
    speed = round(a.v * 3.6);
  tourHUD();
  $('elapsed').textContent = freeRide() ? 'FREE' : timeStr(finishTime || raceClock);
  $('digits').textContent = String(speed).padStart(3, '0');
  $('percent').textContent = floor(percent) + '%';
  $('distanceFill').style.width = percent + '%';
  $('marker').style.left = percent + '%';
  $('charge').style.width = a.fuel + '%';
  const gear = min(floor(speed / 48) + 1, 8);
  $('tach').style.strokeDasharray = max(1, min(100, speed / 4.6)) + ' 100';
  $('gear').textContent = speed ? gear : 'N';
  $('rpm').style.setProperty('--r', min(100, 21 + (speed - 48 * (gear - 1)) * 1.64) + '%');
  $('digits').style.color = a.using ? '#5cf4ff' : 'white';
  let count = state === 'count' ? Math.ceil(min(countdown, 3)) : raceClock < 0.78 ? 'GO!' : '';
  if(live.racing && state==='count' && countdown>3)count='READY';
  $('counter').textContent = crash.ghost ? '' : count;
  $('counter').style.color = state === 'count' ? 'white' : '#d1ff20';
  $('counter').style.opacity = state === 'count' ? 1 : clamp(2 - raceClock * 2.6);
  if (crash.notice()) return;
  let msg = '',
    color = '#fff';
  if (countdown > 0 || (!a.s && a.v < 0.3))
    msg =
      config.auto || config.touch
        ? 'AUTO-ACCELERATE'
        : seenPad
          ? 'HOLD RT TO ACCELERATE'
          : 'HOLD W OR ↑ TO ACCELERATE';
  else if (a.air) {
    msg = 'AIR TIME  ' + (raceClock - a.airStart).toFixed(2) + ' S';
    color = '#ffe26a';
  } else if (signalTime > 0) {
    msg = signal;
    color = signalColor;
  } else if (a.drift) {
    msg = 'DRIFT   + NITRO';
    color = '#cfff2a';
  } else if (cornerPace(a.s + 35) < 58 && a.v > 49 && !a.drift) {
    msg = curve(a.s + 37) > 0 ? 'HAIRPIN   ››' : '‹‹   HAIRPIN';
    color = '#ffe171';
  } else if (a.using) {
    msg = 'NITRO';
    color = '#59faff';
  } else if (a.slipstream) {
    msg = 'DRAFTING';
    color = '#8afffb';
  } else if (raceEnd() - a.s < 250 && raceEnd() - a.s > 42)
    msg = Math.ceil(raceEnd() - a.s) + ' M TO FINISH';
  else if (a.v < 1.5 && !config.auto && !config.touch) msg = 'HOLD W OR ↑ TO ACCELERATE';
  $('notice').textContent = msg;
  $('notice').style.color = color;
}

// Draw screen-space effects on the transparent second canvas above the 3D scene.
function effects() {
  let w = innerWidth,
    h = innerHeight;
  ctx.clearRect(0, 0, w, h);
  let idle = state === 'home' || state === 'garage';
  const sun = project(add(camera.pos, mul(theme.sun, 200)));
  if (sun && area(player.s) !== 'tunnel' && sun[0] > 0 && sun[0] < w && sun[1] > 0 && sun[1] < h) {
    let x = sun[0],
      y = sun[1],
      r = h * 0.54;
    let halo = ctx.createRadialGradient(x, y, 0, x, y, r);
    halo.addColorStop(0, '#ffbb7e65');
    halo.addColorStop(0.33, '#ff763e23');
    halo.addColorStop(1, '#ff823600');
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = theme.night ? 0.45 : idle ? 1 : 0.45;
    ctx.fillStyle = halo;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  weather(w, h);
  if (idle) return;
  if (config.motion && nitroFX > 0.04) {
    let focusX = w * 0.5,
      focusY = h * 0.45;
    ctx.save();
    let g = ctx.createRadialGradient(focusX, focusY, h * 0.27, focusX, focusY, w * 0.63);
    g.addColorStop(0, '#218bff00');
    g.addColorStop(1, '#118fff9a');
    ctx.globalAlpha = nitroFX;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(focusX, focusY);
    for (let i = 0; i < 64; i++) {
      let ang = i * 2.39996,
        r = 0.34 + ((raceClock * 2 + i * 0.618) % 1) * 0.5,
        len = 0.03 + (i % 9) / 65;
      ctx.beginPath();
      ctx.moveTo(cos(ang) * w * r, sin(ang) * h * r);
      ctx.lineTo(cos(ang) * w * (r + len), sin(ang) * h * (r + len));
      ctx.lineWidth = (i % 3) + 1;
      ctx.strokeStyle = i % 2 ? '#8ed5ff63' : '#ffffff70';
      ctx.stroke();
    }
    ctx.restore();
  }
  if (config.motion && shake > 0.62) {
    ctx.fillStyle = 'rgba(255,68,14,' + 0.18 * shake + ')';
    ctx.fillRect(0, 0, w, h);
  }
  if(live.racing) live.marker(w,h);
  if (config.cam === 3 && !crash.external) cockpit(w,h);
  crash.overlay(w,h);
  minimap(w, h);
}
function render() {
  paintScene();
  effects();
  if (state === 'race' || state === 'count') hud();
  dirty = false;
}

// Accumulate real time and run physics at 120 steps per second.
// The adaptive graphics setting changes resolution independently of the fixed step.
const STEP = 1 / 120;
let lastDraw = 0;
function frame(now) {
  let frameLength = (now - lastTime) / 1000,
    dt = clamp(frameLength, 0, 0.125);
  lastTime = now;
  if (dialog === 'avatar') { requestAnimationFrame(frame); return; }
  let c = controller();
  if (document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  let racing = state === 'race' || state === 'count';
  if ((!dialog || (live.racing && dialog==='exitDuel')) && state !== 'paused') {
    curTime += dt * crash.timeScale();
    stream(player.s);
    if (state === 'count') {
      if(live.racing) countdown=live.countdown(); else countdown-=dt;
      if (countdown <= 0) {
        countdown = 0;
        switchState('race');
      }
    } else if (state === 'race') {
      frameBank += dt;
      player.braking = !crash.active && (c.brake || c.drift);
      while (frameBank >= STEP && state === 'race') {
        frameBank -= STEP;
        tick(STEP, c);
      }
    }
  }
  raceAudio.update(state, player, !crash.active && c.gas, !crash.active && (config.auto || config.touch), crash.active);
  if (config.quality === 0 && state === 'race' && frameLength > 0.002 && frameLength < 0.5) {
    frameTotal += frameLength;
    frameCount++;
    if (frameTotal > 1.25) {
      let fps = frameCount / frameTotal,
        before = scale;
      scale = clamp(scale * (fps < 38 ? 0.84 : fps > 56 ? 1.06 : 1), 0.58, 1);
      if (abs(before - scale) > 0.01) resize();
      frameTotal = frameCount = 0;
    }
  }
  if (dirty || ((!dialog || (live.racing && dialog==='exitDuel')) && (racing || (config.motion && now - lastDraw >= 33)))) {
    render();
    lastDraw = now;
  }
  requestAnimationFrame(frame);
}

// Start the application after registering the controls.
loadPrefs();
modes.forEach((name, i) => {
  const btn = node('button', $('modes'), '', name);
  btn.onclick = () => changeMode(i);
});

paints.forEach((paint, i) => {
  let btn = document.createElement('button'),
    name = [
      'Solar orange',
      'Acid lime',
      'Glacier blue',
      'Crimson',
      'Iris',
      'Pearl white',
      'Graphite',
      'Aqua',
      'Sunburst',
      'Emerald',
      'Titanium',
      'Copper',
      'Deep blue',
      'Fuchsia',
    ][i];
  btn.className = 'paint';
  btn.title = name;
  btn.setAttribute('aria-label', name);
  btn.style.background = cssColor(paint);
  btn.onclick = () => {
    garageColors[selected] = i;
    chooseVehicle(selected);
  };
  $('palette').append(btn);
});
goHome();
render();
live.boot();
requestAnimationFrame(frame);
