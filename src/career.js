// Horizon Tour. Only the finish line can pay out. Free Drive is unscored.
const modes = ['Career', 'Sprint', 'Laps', 'Endurance', 'Free Drive'];
const lapOptions = [3, 4, 5, 8, 10];
const chapters = ['Classics', 'Showcase', 'World map', 'Variations', 'Blueprints'];
const tourOrder = [
  0, 11, 9, 1, 3, 2, 13, 10, 8, 6, 4, 5, 12, 7, 23, 17, 20, 14, 29, 26, 24, 18, 21, 15, 30, 27, 25, 19,
  22, 16, 31, 28, 38, 34, 36, 32, 42, 40, 39, 35, 37, 33, 43, 41,
];
const prizeCars = {
  1: 1,
  3: 2,
  5: 5,
  8: 15,
  11: 6,
  14: 3,
  18: 9,
  22: 22,
  26: 27,
  30: 26,
  35: 43,
  40: 49,
  44: 28,
};
const tours = tourOrder.map((route, i) => {
  let level = i + 1;
  let goal = i < 3 ? 4 : i < 12 ? 3 : i < 27 ? 2 : level % 3 === 0 || level >= 41 ? 1 : 2;
  let laps = level % 11 === 0 ? 3 : level % 4 === 0 || level > 32 ? 2 : 1;
  let mission = i % 5;
  let target = [
    220 + floor(i / 5) * 10,
    75 + floor(i / 5) * 25,
    1 + floor(i / 14),
    0.45 + floor(i / 10) * 0.23,
    8 - floor(i / 7),
  ][mission];
  return { route, level, goal, laps, mission, target, prize: prizeCars[level], bonus: 1100 + 150 * i };
});
const cash = (n) => Math.round(n).toLocaleString('en-US') + ' CR';
const hasCar = (i) => save.owned.includes(i);
const eventNow = () => tours[save.event];
const driverLevel = () => 1 + floor(save.xp / 500);
const lapCount = () => [eventNow().laps, 1, save.laps || theme.laps, 10, 0][save.mode];
const recordKey = () => theme.index + '-' + lapCount();
const goalText = (e) => (e.goal === 1 ? 'Win the race' : 'Finish top ' + e.goal);
function taskText(e) {
  const t = e.target;
  return [
    'Reach ' + t + ' km/h',
    'Drift ' + t + ' m',
    'Hit ' + t + ' boost pad' + (t === 1 ? '' : 's'),
    'Get ' + t.toFixed(2) + ' s of air',
    'At most ' + t + ' impacts',
  ][e.mission];
}
function taskResult(e) {
  let n = [maxSpeed, driftDist, padCount, airTime, collisions][e.mission];
  return {
    value: e.mission === 3 ? n.toFixed(2) : floor(n),
    done: e.mission === 4 ? n <= e.target : n >= e.target,
  };
}
let garageKits = [],
  garageTunes = [],
  bankOK = true,
  lastReward = null,
  pickerPage = 0,
  carPage = 0,
  carFilter = 0;
const defaultConfig = { ...config, wheel: 0, instruments: 0, paddles: 0, trim: 0, thread: 0 };
function cleanProfile(data) {
  const d = data?.save || {},
    c = data?.config || {};
  const uint = (x, cap = 1e9, def = 0) => (Number.isSafeInteger(x) && x >= 0 && x <= cap ? x : def);
  const list = (field, limit, fn = () => 0) => fleet.map((v, i) => uint(d[field]?.[i], limit, fn(i)));
  const unlocked = uint(d.unlocked, tours.length - 1);
  let owned = [
    ...new Set([
      0,
      ...(Array.isArray(d.owned) ? d.owned : []).filter((i) => Number.isInteger(i) && fleet[i]),
    ]),
  ];
  let event = uint(d.event, unlocked, unlocked),
    mode = uint(d.mode, 4),
    route = mode === 0 ? tours[event].route : uint(d.route, routes.length - 1);
  const records = {};
  for (const [key, v] of Object.entries(d.records || {}))
    if (/^\d{1,2}-(1|2|3|4|5|8|10)$/.test(key) && Number.isFinite(v) && v > 0) records[key] = v;
  save = {
    unlocked,
    owned,
    event,
    mode,
    route,
    records,
    cash: uint(d.cash),
    xp: uint(d.xp),
    wins: uint(d.wins),
    skin: owned.includes(d.skin) ? d.skin : 0,
    paints: list('paints', paints.length - 1, (i) => fleet[i].def),
    kits: list('kits', 2),
    tunes: list('tunes', 3),
    stars: tours.map((_, i) => uint(d.stars?.[i], 3)),
    laps: lapOptions.includes(d.laps) ? d.laps : 0,
  };
  config = { ...defaultConfig };
  const limits = {
    skill: 2,
    response: 2,
    cam: 3,
    quality: 2,
    wheel: 11,
    instruments: 2,
    paddles: 2,
    trim: 2,
    thread: 5,
  };
  for (let k of Object.keys(config)) {
    if (typeof config[k] === 'boolean') {
      if (typeof c[k] === 'boolean') config[k] = c[k];
    } else config[k] = uint(c[k], limits[k], config[k]);
  }
}
function loadPrefs() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(storageKey));
  } catch {}
  cleanProfile(data);
}
function remember() {
  if (live.racing) return;
  if (live.connected) { live.schedule(); return; }
  try {
    localStorage.setItem(storageKey, JSON.stringify({ save, config }));
    bankOK = true;
  } catch {
    bankOK = false;
  }
  $('saveAlert').hidden = bankOK;
}
function updateSplits() {
  let s = player.s,
    lap = floor(s / theme.length);
  const sec = localS(s) < sectorMarks[0] ? 0 : localS(s) < sectorMarks[1] ? 1 : 2;
  let next = lap * 3 + sec;
  if (next > splitIndex) {
    splitIndex = next;
    const stamp = (finishTime || raceClock) - lastSplit;
    lastSplit = finishTime || raceClock;
    const index = (next - 1) % 3,
      previous = splitHistory[index];
    splitDelta = previous ? stamp - previous : 0;
    splitHistory[index] = stamp;
    if (index === 2) {
      let t = splitHistory.reduce((a, b) => a + b, 0);
      lapTimes.push(t);
      if (lapTimes.length > 12) lapTimes.shift();
      if (!freeRide() && !finishTime)
        announce(
          lap + 1 === activeLaps ? 'FINAL LAP' : 'LAP ' + (lap + 1) + ' / ' + activeLaps,
          '#cfff32',
          1.3
        );
    }
  }
  const n = floor(driftDist / 75);
  if (n > earnedDrift && !freeRide()) {
    earnedDrift = n;
    if (!live.racing) announce('DRIFT   +50 CR', '#d1ff20', 0.85);
  }
}
function awardHeat() {
  if (freeRide() || lastReward || !finishTime || player.s < raceEnd()) return null;
  const e = eventNow(),
    career = save.mode === 0,
    won = position === 1;
  const passed = career && position <= e.goal,
    mission = career && taskResult(e).done;
  let place = [0, 3400, 2350, 1750, 1320, 1050, 875, 725, 575][position];
  let racePay =
    round(
      (place *
        (1 + 0.08 * config.skill) *
        (1 + 0.53 * (activeLaps - 1)) *
        (career ? 1 + save.event * 0.03 : 1)) /
        5
    ) * 5;
  let first = passed && !save.stars[save.event],
    stars = passed ? 1 + Number(mission) + Number(won) : 0;
  let bonus = (first ? e.bonus : 0) + (mission ? 750 : 0),
    prize = -1;
  if (passed) {
    save.stars[save.event] = max(stars, save.stars[save.event]);
    save.unlocked = max(save.unlocked, min(tours.length - 1, save.event + 1));
  }
  if (won) {
    save.wins++;
    const gift = save.wins === 1 ? 1 : career ? e.prize : undefined;
    if (gift != null && !hasCar(gift)) {
      save.owned.push(gift);
      prize = gift;
    }
    if (career && e.prize != null && !hasCar(e.prize)) {
      save.owned.push(e.prize);
      prize = e.prize;
    }
  }
  let xp = 55 + (9 - position) * 15 + 50 * (activeLaps - 1) + (mission ? 50 : 0) + (passed ? 75 : 0);
  const drift = 50 * earnedDrift,
    pay = racePay + bonus + drift;
  save.cash += pay;
  save.xp += xp;
  let key = recordKey(),
    pb = !save.records[key] || finishTime < save.records[key];
  if (pb) save.records[key] = finishTime;
  lastReward = { passed, mission, stars, first, prize, racePay, bonus, drift, pay, xp, pb };
  remember();
  return lastReward;
}
function purchase(id) {
  const v = fleet[id];
  if (!v || hasCar(id) || v.price > save.cash) return false;
  save.cash -= v.price;
  save.owned.push(id);
  remember();
  return true;
}
function updateBank() {
  $('rank').textContent = 'LV ' + fmt(driverLevel());
  $('wallet').textContent = cash(save.cash);
  $('xpProgress').style.width = (save.xp % 500) / 5 + '%';
  $('profile').title =
    save.xp + ' XP · ' + (500 - (save.xp % 500)) + ' XP to rank up · ' + save.wins + ' wins';
}
function changeMode(i) {
  if (i === save.mode) {
    openDirectory();
    return;
  }
  save.mode = i;
  if (i === 0) {
    save.event = save.unlocked;
    goHome();
  } else {
    save.laps = 0;
    goHome(save.route);
    pickerPage = theme.collection;
    openDialog('tracks');
  }
}
function pickEvent(i) {
  if (i < 0 || i > save.unlocked) return;
  save.mode = 0;
  save.event = i;
  goHome();
}
function stepRoute(n) {
  if (save.mode === 0) {
    if (save.unlocked === 0) {
      openDialog('tour');
      return;
    }
    pickEvent(wrap(save.event + n, save.unlocked + 1));
  } else goHome(save.route + n);
}
function openDirectory() {
  pickerPage = save.mode === 0 ? floor(save.event / 8) : theme.collection;
  openDialog(save.mode === 0 ? 'tour' : 'tracks');
}
function refreshHome() {
  updateBank();
  let career = save.mode === 0,
    e = eventNow(),
    v = fleet[save.skin];
  const a = theme.name[0],
    b = theme.name[1],
    longest = max(a.length, b.length);
  $('name1').textContent = a;
  $('name2').textContent = b;
  $('homeTitle').style.setProperty('--fit', min(1, 7.3 / longest));
  $('series').textContent = career ? 'Career level' : modes[save.mode];
  $('eventNo').textContent = fmt(1 + (career ? save.event : save.route));
  $('outOf').textContent = '/ ' + routes.length;
  $('distance').textContent = (theme.length / 1000).toFixed(2) + ' KM';
  $('gridLabel').textContent = freeRide() ? 'SOLO  /  ENDLESS' : '8 RACERS';
  $('lapLabel').textContent = freeRide()
    ? theme.surface
    : lapCount() + (lapCount() === 1 ? ' LAP' : ' LAPS');
  $('lapLabel').disabled = save.mode !== 2;
  $('directory').textContent = career ? 'ALL LEVELS' : 'WORLD MAP';
  $('currentCar').innerHTML = v.name + ' <b>' + v.code + '</b>';
  $('previewPaint').style.background = cssColor(paints[save.paints[save.skin]]);
  $('launch').textContent = freeRide() ? 'FREE DRIVE' : 'START RACE';
  let record = save.records[recordKey()];
  $('best').textContent =
    (!freeRide() && record ? 'BEST  ' + timeStr(record) + '   /   ' : '') + theme.place;
  let bounty = e.prize != null && !hasCar(e.prize) ? e.prize : save.wins === 0 ? 1 : -1;
  $('goalText').innerHTML = career
    ? '<b>' + goalText(e) + '</b>   /   ' + taskText(e) + ' <small>+750 CR</small>'
    : freeRide()
      ? '<b>Free Drive</b>   /   Explore without a finish line'
      : '<b>' + theme.difficulty + '</b>   /   ' + theme.surface;
  $('goalBonus').textContent = career
    ? bounty >= 0
      ? 'WIN   ›   ' + carTitle(bounty)
      : !save.stars[save.event]
        ? 'LEVEL BONUS   +' + cash(e.bonus)
        : '★'.repeat(save.stars[save.event]) + '   /   LEVEL CLEARED'
    : freeRide()
      ? 'NO RIVALS   /   NO REWARDS'
      : save.mode === 2
        ? 'CHANGE LAPS  ›  TAP LAP COUNT'
        : save.mode === 3
          ? '10 LAPS   /   EXTENDED PAYOUT'
          : '1 LAP   /   RACE FOR CASH';
  [...$('modes').children].forEach((btn, i) => {
    btn.classList.toggle('on', i === save.mode);
    btn.setAttribute('aria-pressed', String(i === save.mode));
  });
  dirty = true;
}
function goHome(route = save.route) {
  if (live.racing) { live.leave(); return; }
  dismiss();
  clearInputs();
  switchState('home');
  save.route = save.mode === 0 ? eventNow().route : wrap(route, routes.length);
  if (!theme || theme.index !== save.route) designRoute(save.route);
  prepareHeat();
  refreshHome();
  remember();
  scale = 1;
  resize();
}
function openGarage() {
  garageColors = save.paints.slice();
  garageKits = save.kits.slice();
  garageTunes = save.tunes.slice();
  switchState('garage');
  chooseVehicle(save.skin);
}
function chooseVehicle(i) {
  selected = wrap(i, fleet.length);
  const v = performanceSpec(selected, garageTunes[selected]),
    owned = hasCar(selected);
  player.skin = selected;
  player.paint = garageColors[selected];
  rotation = 0;
  $('modelName').innerHTML = v.name + ' <span>' + v.code + '</span>';
  $('modelName').style.setProperty('--fit', min(1, 12 / carTitle(selected).length));
  $('carNo').textContent = fmt(selected + 1);
  $('classLabel').textContent =
    v.kind +
    '   /   ' +
    (v.edition ? v.edition + ' edition' : selected === 3 ? 'V16 Hybrid' : owned ? 'Owned' : 'Locked');
  $('specs').innerHTML = [
    ['TOP SPEED', v.speed + ' KM/H', v.speed / 4.1],
    ['0–100 KM/H', (28.97 / v.accel).toFixed(2) + ' S', v.accel * 4.1],
    ['HANDLING', round(v.grip * 82) + '/100', v.grip * 82],
  ]
    .map(
      ([key, val, n]) =>
        '<div class="spec"><div class="row"><span>' +
        key +
        '</span><strong>' +
        val +
        '</strong></div><div class="line"><div style="width:' +
        min(n, 100) +
        '%"></div></div></div>'
    )
    .join('');
  [...$('palette').children].forEach((item, j) => {
    item.classList.toggle('selected', player.paint === j);
    item.setAttribute('aria-pressed', String(player.paint === j));
  });
  $('kit').textContent = 'Kit  /  ' + kitNames[garageKits[selected]];
  $('tuning').textContent = 'Tune  /  ' + tuneNames[garageTunes[selected]];
  $('shopText').textContent = owned
    ? 'SELECT CAR'
    : (save.cash >= v.price ? 'BUY  ·  ' : 'LOCKED  ·  ') + cash(v.price);
  $('gallery').textContent = 'COLLECTION   ' + save.owned.length + '/' + fleet.length;
  let winLevel = tours.find((e) => e.prize === selected);
  $('carInfo').textContent = owned
    ? 'Drag the car to rotate'
    : (winLevel ? 'Win level ' + winLevel.level + ' or buy for ' : 'Buy for ') + cash(v.price);
  updateBank();
  dirty = true;
}
function acceptCar() {
  if (!hasCar(selected)) {
    openDialog('purchase');
    return;
  }
  save.skin = selected;
  save.paints[selected] = garageColors[selected];
  save.kits[selected] = garageKits[selected];
  save.tunes[selected] = garageTunes[selected];
  goHome();
}
function completeHeat() {
  if (state !== 'race' || freeRide()) return;
  if (!awardHeat()) return;
  hud();
  switchState('finish');
  clearInputs();
  openDialog('finish');
}
