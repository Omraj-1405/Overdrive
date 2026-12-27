// A real-time instrument layer above the moving WebGL camera.
const steeringNames = [
  'Apex-V16 Carbon',
  'Vector GT',
  'Formula LM',
  'Drift Classic',
  'Helix R',
  'Strada RS',
  'Polar GT',
  'Rally Pro',
  'Orbit EV',
  'Sprint X',
  'Titan Sport',
  'Valkyrie V',
];
const threads = ['#ccff24', '#42edff', '#ff6542', '#e9efff', '#d282ff', '#ffbe25'];
let pendingCabin;
function paintWheel(c, cfg, turn, speed, boost, gear, rpm) {
  const m = cfg.wheel,
    style = m % 4,
    thread = threads[cfg.thread],
    metal = ['#8d99aa', '#924127', '#c4cacd'][cfg.trim];
  const flat = style !== 1,
    yoke = style === 2;
  const finish = c.createLinearGradient(-145, -127, 105, 145);
  [
    [0, '#7c8593'],
    [0.17, '#262c38'],
    [0.34, '#10141b'],
    [0.5, '#39404b'],
    [0.74, '#0a0f19'],
    [1, '#32384a'],
  ].forEach(([t, k]) => finish.addColorStop(t, k));
  function plate(x, y, w, h, r, fill, edge, weight = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = weight;
      c.stroke();
    }
  }
  function polygon(points, fill, edge, width = 1) {
    c.beginPath();
    for (let [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    if (edge) {
      c.lineWidth = width;
      c.strokeStyle = edge;
      c.stroke();
    }
  }
  function circle(x, y, r, color, border) {
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fillStyle = color;
    c.fill();
    if (border) {
      c.strokeStyle = border;
      c.lineWidth = 1.4;
      c.stroke();
    }
  }
  function label(t, x, y, size, col = '#fff', align = 'center') {
    c.fillStyle = col;
    c.font = '900 ' + size + 'px Arial';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(t, x, y);
  }
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.rotate(turn);
  for (let k of [-1, 1]) {
    c.save();
    c.scale(k, 1);
    if (cfg.paddles !== 2) {
      const reach = cfg.paddles === 0 ? -100 : -69;
      polygon(
        [
          [74, 47],
          [80, reach + 9],
          [98, reach - 5],
          [105, -47],
          [92, 51],
        ],
        finish,
        '#707b8a',
        2
      );
      polygon(
        [
          [89, reach + 2],
          [98, reach - 3],
          [101, -55],
          [94, -58],
        ],
        thread
      );
      label(k > 0 ? '+' : '−', 92, reach + 20, 16);
    }
    polygon(
      [
        [7, 27],
        [29, -28],
        [123, -45],
        [121, 15],
        [47, 50],
        [34, 109],
        [8, 114],
      ],
      finish,
      metal,
      2
    );
    polygon(
      [
        [23, 54],
        [44, 62],
        [31, 111],
        [16, 114],
      ],
      '#0d1016',
      metal
    );
    polygon(
      [
        [46, 6],
        [48, -22],
        [123, -32],
        [111, 7],
        [68, 31],
      ],
      '#060b12',
      '#606779'
    );
    if (style === 3 || m >= 8)
      polygon(
        [
          [45, 8],
          [116, 28],
          [105, 39],
          [46, 28],
        ],
        thread
      );
    c.restore();
  }
  function rim() {
    c.beginPath();
    if (yoke) {
      c.moveTo(-86, -66);
      c.bezierCurveTo(-160, -114, -160, 55, -117, 75);
      c.lineTo(-68, 100);
      c.lineTo(68, 100);
      c.lineTo(117, 75);
      c.bezierCurveTo(160, 55, 160, -114, 86, -66);
    } else if (!flat) c.arc(0, 0, 135, 0, TAU);
    else {
      let top = style === 3 ? -103 : -132 + (m >= 8 ? 22 : 0);
      c.moveTo(0, top);
      c.bezierCurveTo(-155, top, -177, 22, -82, 101);
      c.quadraticCurveTo(-62, 117, -32, 115);
      c.lineTo(32, 115);
      c.quadraticCurveTo(62, 117, 82, 101);
      c.bezierCurveTo(177, 22, 155, top, 0, top);
      c.closePath();
    }
  }
  rim();
  for (let [width, col] of [
    [40, '#03060b'],
    [35, metal],
    [33, '#0a0e15'],
    [25, finish],
    [13, '#161c26'],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = width;
    c.stroke();
  }
  c.save();
  c.scale(0.904, 0.9);
  rim();
  c.strokeStyle = thread;
  c.lineWidth = 1.65;
  c.setLineDash([2, 4]);
  c.stroke();
  c.restore();
  if (!yoke)
    plate(-6, (style === 3 ? -103 : flat ? -132 + (m >= 8 ? 22 : 0) : -135) - 17, 12, 34, 2, thread);
  for (let k of [-1, 1]) {
    c.save();
    c.scale(k, 1);
    for (let i = 0; i < 15; i++)
      for (let j = 0; j < 3; j++)
        circle(
          (yoke ? 139 : flat ? 126 : 134) - j * 5 - abs(i - 7) * 0.42,
          -25 + i * 3.9 + (j % 2) * 2,
          0.94,
          '#030910'
        );
    c.restore();
    for (let j = 0; j < 3; j++)
      circle(
        k * (72 + 16 * j),
        -16 - j * 1.4,
        6,
        ['#ecefff', k === 1 ? '#ff5845' : '#45bfff', thread][j],
        '#000'
      );
    circle(k * 84, 5, 12, '#05080e', metal);
    circle(k * 84, 5, 9, finish, thread);
    label(k === 1 ? 'B' : 'M', k * 84, 5, 9);
  }
  plate(-64, -51, 128, 103, 20, finish, metal, 2);
  plate(-58, -44, 116, 86, 13, '#0c121a', '#03050b', 3);
  for (let j = 0; j < 15; j++) {
    let on = j / 15 < rpm,
      clr = j > 11 ? '#ff4b45' : j > 7 ? '#ffcc29' : thread;
    if (on) {
      c.shadowBlur = 6;
      c.shadowColor = clr;
    }
    plate(-51 + j * 7, -39, 5, 5, 2, on ? clr : '#363d4b');
    c.shadowBlur = 0;
  }
  plate(-51, -28, 102, 57, 5, '#03070d', '#343c49');
  let styleDash = cfg.instruments;
  if (styleDash === 0) {
    label(gear, -30, -4, 33, thread);
    label(speed, 17, -6, 25);
    label('KM/H', 18, 10, 8, '#8fa7c1');
    plate(-43, 18, 86, 4, 2, '#2c3043');
    if (boost > 0) plate(-43, 18, max(1, 0.86 * boost), 4, 2, '#20eaff');
  } else if (styleDash === 1) {
    label(speed, 0, -9, 28);
    label('G ' + gear + '    /    ' + round(boost) + '%', 0, 13, 11, thread);
  } else {
    c.beginPath();
    c.arc(0, 6, 26, PI * 0.91, PI * (0.91 + 1.16 * rpm));
    c.strokeStyle = thread;
    c.lineWidth = 4;
    c.stroke();
    label(gear, 0, 1, 23);
    label(speed + ' KM/H', 0, 18, 8, thread);
  }
  label('O V E R D R I V E', 0, 36, 6.3, metal);
  for (let k of [-1, 1]) {
    circle(k * 56, 37, 2.8, '#10141a', metal);
    circle(k * 56, -36, 2.8, '#10141a', metal);
  }
  c.restore();
}
function cockpit(w, h) {
  const c = ctx;
  c.save();
  const thread = threads[config.thread];
  const dash = c.createLinearGradient(0, h * 0.67, 0, h);
  [
    [0, '#525766'],
    [0.17, '#181f27'],
    [0.32, '#090d16'],
    [0.64, '#1a2028'],
    [1, '#030509'],
  ].forEach(([v, col]) => dash.addColorStop(v, col));
  for (let k of [-1, 1]) {
    c.save();
    c.translate(k === 1 ? w : 0, 0);
    c.scale(-k, 1);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0.18 * w, 0);
    c.lineTo(0.025 * w, h * 0.59);
    c.lineTo(0.12 * w, h * 0.79);
    c.lineTo(0, h);
    c.closePath();
    c.fillStyle = '#0d131e';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = '#353d49';
    c.stroke();
    c.restore();
  }
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, 0.67 * h);
  c.quadraticCurveTo(w * 0.32, h * 0.83, w * 0.38, h * 0.71);
  c.quadraticCurveTo(w * 0.5, h * 0.635, w * 0.62, h * 0.71);
  c.quadraticCurveTo(w * 0.68, h * 0.83, w, h * 0.67);
  c.lineTo(w, h);
  c.closePath();
  c.fillStyle = dash;
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = '#79808c';
  c.stroke();
  c.clip();
  c.lineWidth = 0.65;
  for (let i = -h; i < w; i += config.trim === 0 ? 6 : 12) {
    c.beginPath();
    c.moveTo(i, h);
    c.lineTo(i + h * 0.4, h * 0.6);
    c.strokeStyle = config.trim === 1 ? '#c7825130' : '#c2dfff0c';
    c.stroke();
  }
  c.beginPath();
  c.moveTo(0, h * 0.76);
  c.quadraticCurveTo(w * 0.5, h * 0.935, w, h * 0.76);
  c.lineWidth = 2;
  c.strokeStyle = thread;
  c.shadowColor = thread;
  c.shadowBlur = 10;
  c.stroke();
  c.restore();
  let speed = round(player.v * 3.6),
    gear = min(8, floor(speed / 48) + 1);
  const radius = min(h*.218,w*.258);
  // Shift lights sit above the wheel. Side readouts show the next bend and
  // the gap to a nearby car outside the driver's field of view.
  c.save();
  c.translate(w*.5, h*.642);
  const dashScale=min(h/770,w/1030);
  c.scale(dashScale,dashScale);
  c.fillStyle='#060e1ade';
  c.beginPath();c.moveTo(-120,11);c.lineTo(-108,-14);c.lineTo(108,-14);c.lineTo(120,11);c.closePath();c.fill();
  for (let i=0;i<14;i++) {
    const active=i<clamp(.18+(speed-(gear-1)*48)/54)*14;
    const col = i<8 ? '#46f5cd' : i<11 ? '#faff66' : '#ff5e45';
    c.shadowColor=col;c.shadowBlur=active ? 8 : 0;
    c.fillStyle=active ? col : '#243642';
    c.fillRect(i*15-103,-6,11,6);
  }
  c.shadowBlur=0;
  if(w>h*1.1) {
    const turn=curve(player.s+clamp(player.v*.7,17,62));
    const slow=cornerPace(player.s+35)+4<player.v;
    c.font='bold 17px Bahnschrift, sans-serif'; c.textAlign='center';
    c.fillStyle=slow ? '#ff9951' : '#a8efff';
    c.fillText(slow?'BRAKE':abs(turn)<.005?'STRAIGHT':turn>0?'TURN RIGHT':'TURN LEFT',-270,129);
    c.fillStyle=thread;c.fillRect(-343,140,146,2);
    c.fillStyle='#b9d1dc';c.fillText('NITRO   '+round(player.fuel)+'%',270,129);
    c.fillStyle='#263745';c.fillRect(197,140,146,3);c.fillStyle='#68ebff';c.fillRect(197,140,146*player.fuel/100,3);
  }
  c.restore();
  c.save();
  c.translate(w * 0.5, h * 0.654 + radius + player.height * 1.1);
  c.scale(radius / 152, radius / 152);
  paintWheel(
    c,
    config,
    player.steer * 0.76 + player.slip * 0.43,
    speed,
    player.fuel,
    speed ? gear : 'N',
    clamp(0.16 + (speed - (gear - 1) * 48) / 56)
  );
  c.restore();
}
function interiorPanel(content) {
  $('dialogTitle').textContent = 'Cockpit';
  $('overline').textContent = 'STEERING WHEEL   /   ' + fmt(pendingCabin.wheel + 1) + ' OF 12';
  const grid = node('div', content, 'interior');
  const preview = node('div', grid, 'wheelPreview');
  const canvas = node('canvas', preview);
  canvas.width = 720;
  canvas.height = 552;
  const c = canvas.getContext('2d');
  c.save();
  c.translate(360, 278);
  c.scale(1.66, 1.66);
  paintWheel(c, pendingCabin, 0, 312, 84, 7, 0.86);
  c.restore();
  const form = node('div', grid, 'cabinet');
  for (let [label, key, choices] of [
    ['Wheel', 'wheel', steeringNames],
    ['Digital dash', 'instruments', ['Telemetry', 'Minimal', 'Arc']],
    ['Paddles', 'paddles', ['Extended', 'Compact', 'Hidden']],
    ['Trim', 'trim', ['Carbon', 'Bronze', 'Titanium']],
    ['Stitch', 'thread', ['Acid lime', 'Ice blue', 'Vermilion', 'Pearl', 'Iris', 'Amber']],
  ]) {
    const row = node('div', form, 'setting');
    node('span', row, '', label);
    let cycle = node('button', row, '', choices[pendingCabin[key]] + '  ›');
    cycle.onclick = () => {
      pendingCabin[key] = (pendingCabin[key] + 1) % choices.length;
      openDialog('cockpit');
    };
  }
  node(
    'p',
    form,
    'hint',
    ['Smooth', 'Balanced', 'Quick'][config.response] +
      ' steering. Change response in Settings. Drag the rim or use A and D to steer.'
  );
  option(
    'APPLY & USE COCKPIT CAMERA',
    () => {
      Object.assign(config, pendingCabin, { cam: 3 });
      live.cameraLabel();
      remember();
      dirty = true;
      back();
    },
    true
  );
}
function openCabin() {
  pendingCabin = {};
  for (let k of ['wheel', 'instruments', 'paddles', 'trim', 'thread']) pendingCabin[k] = config[k];
  openDialog('cockpit');
}
function weather(w, h) {
  const zone = theme.zone;
  if (![0, 2, 6].includes(zone) || area(player.s) === 'tunnel') return;
  const count = zone === 2 ? 160 : zone === 0 ? 92 : 48,
    t = config.motion ? curTime : 0;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const k = 1 + (i % 7) * 0.17;
    let x = ((((i * 0.61803 + t * (zone === 2 ? -0.053 : 0.021) * k + 2) % 1) + 1) % 1) * w;
    let y =
      ((((i * 0.23864 + t * k * (zone === 2 ? 0.92 : zone === 6 ? -0.18 : 0.14)) % 1) + 1) % 1) * h;
    if (zone === 0) x += 10 * sin(t * 2 + i * 31);
    ctx.globalAlpha = ((i % 5) + 1) * 0.092;
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (zone === 2) {
      ctx.strokeStyle = '#b3e0ff';
      ctx.lineWidth = 0.7 * k;
      ctx.lineTo(x - 2, y + (10 + player.v * 0.05) * k);
    } else {
      ctx.strokeStyle = zone === 6 ? '#ff9941' : '#edfcff';
      ctx.lineWidth = k * 1.5;
      ctx.lineTo(x + 1, y + 1.2 * k);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function minimap(w, h) {
  const k = max(0.43, min(w / 1280, h / 760)),
    size = k * 160;
  const ox = size * 0.84,
    oy = h - (config.touch ? max(144, 185 * k) : k * 120);
  const { pts, x0, x1, z0, z1, angle } = geometry,
    ratio = size / max(x1 - x0, z1 - z0);
  const point = (s) => {
    let p = pts[floor(localS(s) * 0.5)];
    return [(p[4] - (x0 + x1) / 2) * ratio, (p[5] - (z0 + z1) / 2) * ratio];
  };
  ctx.save();
  ctx.translate(ox, oy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < pts.length; i += 6) ctx.lineTo(...point(i * 2));
  ctx.closePath();
  for (let [col, width] of [
    ['#060b18d4', 11],
    ['#edf4ffdf', 6],
    ['#607890', 3],
  ]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = width * k;
    ctx.stroke();
  }
  function pin(s, r, c) {
    ctx.beginPath();
    ctx.arc(...point(s), r * k, 0, TAU);
    ctx.fillStyle = c;
    ctx.fill();
    ctx.strokeStyle = '#090f20';
    ctx.lineWidth = k;
    ctx.stroke();
  }
  for (let s of sectorMarks) pin(s, 4, '#60fdff');
  pin(0, 5, '#fff');
  for (let car of rivals) if (!car.finish) pin(car.s, 4, '#ff6450');
  ctx.translate(...point(player.s));
  ctx.rotate(yawAt(player.s) + angle + player.slip);
  ctx.scale(k, k);
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(9, 9);
  ctx.lineTo(0, 6);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#081326';
  ctx.stroke();
  ctx.fillStyle = '#d2ff22';
  ctx.fill();
  ctx.restore();
}
function tourHUD() {
  const s = player.s,
    section = splitIndex % 3;
  $('posTitle').textContent = freeRide() ? 'FREE DRIVE' : 'POSITION';
  $('pos').textContent = freeRide() ? (s / 1000).toFixed(1) : position;
  $('racerCount').textContent = freeRide() ? 'KM' : live.racing ? '/ 2' : '/ 8';
  $('fuelLabel').textContent = round(player.fuel) + '%';
  $('lapInfo').textContent = freeRide()
    ? 'SOLO'
    : 'LAP ' + min(activeLaps, 1 + floor(s / theme.length)) + ' / ' + activeLaps;
  let gap = 0;
  if (rivals.length) {
    const lead = max(...rivals.map((v) => v.s));
    gap = (lead - s) / max(12, player.v);
  }
  let delta = splitIndex > 3 ? splitDelta : gap;
  $('delta').textContent = freeRide()
    ? ''
    : (splitIndex > 3 ? 'SPLIT ' : 'GAP ') + (delta > 0 ? '+' : '') + delta.toFixed(2) + ' s';
  $('delta').style.color = delta <= 0 ? '#ceff40' : '#ffac87';
  $('sector').textContent = 'S' + (section + 1);
  const e = eventNow(),
    m = taskResult(e);
  $('objective').textContent =
    save.mode === 0
      ? goalText(e) + '   /   ' + taskText(e) + '   ·   ' + (m.done && e.mission !== 4 ? '✓' : m.value)
      : theme.title;
  if(live.racing) $('objective').textContent = live.hud();
  $('hud').classList.toggle('inside', config.cam === 3 && !crash.external);
}
