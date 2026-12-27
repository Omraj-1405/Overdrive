// These thumbnails are drawn from the game's data, without external image sheets.
function trackArt(t) {
  const points=t.raw.split(' ').map(Number), xs=points.filter((_,i)=>i%2===0), ys=points.filter((_,i)=>i%2);
  const x=min(...xs), y=min(...ys), w=max(...xs)-x, h=max(...ys)-y;
  const factor=min(188/max(w,1),72/max(h,1));
  const pts=xs.map((a,i)=>[125+(a-x-w/2)*factor,48+(ys[i]-y-h/2)*factor]);
  const path=pts.map(([a,b],i)=>{
    const next=pts[(i+1)%pts.length];
    return 'Q'+a+' '+b+' '+(a+next[0])/2+' '+(b+next[1])/2;
  }).join(' ');
  const first=pts[0],last=pts[pts.length-1];
  const origin='M'+(first[0]+last[0])/2+' '+(first[1]+last[1])/2;
  return '<div class="route-preview" style="--zone:#'+t.accent.toString(16).padStart(6,'0')+'"><svg aria-hidden="true" viewBox="0 0 250 96"><path d="'+origin+' '+path+' Z"/><circle cx="'+first[0]+'" cy="'+first[1]+'" r="3.6"/></svg></div>';
}
function carArt(v) {
  const ink=cssColor(paints[v.def]), roof= v.kind==='GT' ? 18 : 23;
  return '<div class="car-preview" style="--zone:'+ink+'"><svg aria-hidden="true" viewBox="0 0 245 80"><ellipse cx="125" cy="65" rx="100" ry="6" fill="#050910"/><path fill="currentColor" d="M21 55 L26 35 67 31 Q83 '+roof+' 109 '+roof+' L136 '+roof+' 171 35 210 42 225 55 219 61 24 61Z"/><path fill="#102033" d="M75 33L101 '+(roof+3)+'H133L157 34ZM83 52L153 44 102 57Z"/><path stroke="#faffff" d="M196 45L212 48M88 38L174 38"/><path stroke="#ff6860" d="M24 40L43 42"/>'+[61,181].map(x=>'<circle cx="'+x+'" cy="57" r="14" fill="#09111c"/><circle cx="'+x+'" cy="57" r="9" fill="#354250" stroke="#c3d4e6"/><circle cx="'+x+'" cy="57" r="3" fill="#101420"/>').join('')+'</svg></div>';
}
function node(type, parent, css, text) {
  let n = document.createElement(type);
  if (css) n.className = css;
  if (text !== undefined) n.textContent = text;
  parent.append(n);
  return n;
}
function filters(parent, labels, index, change) {
  let bar = node('div', parent, 'filters');
  labels.forEach((v, i) => {
    let b = node('button', bar, i === index ? 'on' : '', v);
    b.setAttribute('aria-pressed', String(i === index));
    b.onclick = () => change(i);
  });
  return bar;
}
function detailRow(parent, title, value) {
  let r = node('div', parent, 'result');
  node('span', r, '', title);
  node('strong', r, '', value);
  return r;
}
function tracksPanel(content, career) {
  $('dialogTitle').textContent = career ? 'Horizon Tour' : 'World map';
  $('overline').textContent = career
    ? save.stars.filter(Boolean).length + ' / 44  CLEARED'
    : modes[save.mode] + '  /  44 TRACKS';
  if (career) {
    filters(
      content,
      ['01 – 08', '09 – 16', '17 – 24', '25 – 32', '33 – 40', '41 – 44'],
      pickerPage,
      (i) => {
        pickerPage = i;
        openDialog('tour');
      }
    );
    node(
      'p',
      content,
      'hint',
      'Meet the finish target to open the next level. Earn a second star for the mission and one for winning. A car prize requires first place.'
    );
  } else {
    filters(content, chapters, pickerPage, (i) => {
      pickerPage = i;
      openDialog('tracks');
    });
    if (save.mode === 2) {
      const row = filters(
        content,
        ['Default', ...lapOptions.map((n) => n + ' laps')],
        [0, ...lapOptions].indexOf(save.laps),
        (i) => {
          save.laps = [0, ...lapOptions][i];
          remember();
          refreshHome();
          openDialog('tracks');
        }
      );
      row.classList.add('lapChoices');
    }
  }
  const grid = node('div', content, 'tiles venues');
  let list = career
    ? tours.slice(pickerPage * 8, pickerPage * 8 + 8)
    : routes.filter((t) => t.collection === pickerPage).map((t) => ({ route: t.index }));
  for (let e of list) {
    const t = routes[e.route],
      lock = career && e.level - 1 > save.unlocked,
      active = save.route === t.index;
    let item = node('button', grid, 'tile' + (active ? ' chosen' : '') + (lock ? ' locked' : ''));
    let top = career
      ? 'LEVEL ' +
        fmt(e.level) +
        '  /  ' +
        (lock ? 'LOCKED' : save.stars[e.level - 1] ? '★'.repeat(save.stars[e.level - 1]) : 'OPEN')
      : t.difficulty + '   /   ' + t.surface;
    let laps = career ? e.laps : save.mode === 1 ? 1 : save.mode === 3 ? 10 : save.laps || t.laps;
    let art = trackArt(t);
    item.innerHTML =
      '<div class="picture">' +
      art +
      '<span>' +
      top +
      '</span></div><div class="info"><b>' +
      t.title +
      '</b><div>' +
      (t.length / 1000).toFixed(2) +
      ' KM &nbsp; / &nbsp; ' +
      (freeRide() ? 'ENDLESS' : laps + (laps === 1 ? ' LAP' : ' LAPS')) +
      (t.collection === 4 ? ' &nbsp; / &nbsp; ALT' : '') +
      '</div>' +
      (career
        ? '<div class="task">' +
          goalText(e) +
          '<br>' +
          taskText(e) +
          '</div><em>' +
          (e.prize != null
            ? 'WIN   ›   ' + carTitle(e.prize)
            : save.stars[e.level - 1]
              ? 'CLEARED'
              : 'BONUS   +' + cash(e.bonus)) +
          '</em>'
        : '<em>' + t.place + '</em>') +
      '</div>';
    item.disabled = lock;
    item.onclick = () => {
      if (career) pickEvent(e.level - 1);
      else goHome(e.route);
    };
  }
}
function carsPanel(content) {
  $('dialogTitle').textContent = 'Collection';
  $('overline').textContent = save.owned.length + ' / 50 OWNED   ·   ' + cash(save.cash);
  let filtersList = ['All', 'Owned', 'For sale', 'Hyper', 'GT', 'Drift', 'Prototype'];
  filters(content, filtersList, carFilter, (i) => {
    carFilter = i;
    carPage = 0;
    openDialog('cars');
  });
  const list = fleet
    .map((v, i) => i)
    .filter(
      (i) =>
        !carFilter ||
        (carFilter === 1
          ? hasCar(i)
          : carFilter === 2
            ? !hasCar(i)
            : fleet[i].kind === filtersList[carFilter])
    );
  if (list.length > 10)
    filters(
      content,
      Array.from(
        { length: Math.ceil(list.length / 10) },
        (_, i) => fmt(i * 10 + 1) + ' – ' + fmt(min(list.length, i * 10 + 10))
      ),
      carPage,
      (i) => {
        carPage = i;
        openDialog('cars');
      }
    );
  let grid = node('div', content, 'tiles cars');
  for (let i of list.slice(carPage * 10, carPage * 10 + 10)) {
    let v = fleet[i],
      item = node('button', grid, 'tile' + (selected === i ? ' chosen' : ''));
    item.innerHTML =
      '<div class="picture">' +
      carArt(v) +
      '</div><div class="info"><div>' +
      fmt(i + 1) +
      ' &nbsp; / &nbsp; ' +
      v.kind +
      (v.edition ? ' · ' + v.edition : '') +
      '</div><b>' +
      carTitle(i) +
      '</b><div>' +
      v.speed +
      ' KM/H</div><em class="' +
      (hasCar(i) ? 'owned' : 'price') +
      '">' +
      (hasCar(i) ? (i === save.skin ? 'EQUIPPED' : 'OWNED') : cash(v.price)) +
      '</em></div>';
    item.onclick = () => {
      dismiss();
      chooseVehicle(i);
    };
  }
  node(
    'p',
    content,
    'hint',
    'Choose a design to inspect it in 3D. A locked car can be previewed and customized before purchase. Editions share their base model’s concept art.'
  );
}
function resultPanel(content) {
  const r = lastReward,
    e = eventNow(),
    career = save.mode === 0;
  $('dialogTitle').textContent =
    position === 1
      ? 'Victory'
      : position + ['', 'st', 'nd', 'rd', 'th', 'th', 'th', 'th', 'th'][position] + ' place';
  $('overline').textContent =
    theme.title + '   /   ' + (career ? (r.passed ? 'LEVEL CLEARED' : 'RETRY LEVEL') : 'FINISH');
  node('div', content, 'payout', '+' + cash(r.pay) + '   /   +' + r.xp + ' XP');
  if (r.prize >= 0) node('div', content, 'prize', 'CAR WON   ›   ' + carTitle(r.prize));
  if (career) {
    detailRow(content, goalText(e), r.passed ? '★'.repeat(r.stars) + '  CLEARED' : 'TRY AGAIN');
    detailRow(content, taskText(e), r.mission ? '+750 CR' : 'MISSED');
  }
  detailRow(content, r.pb ? 'Personal best' : 'Race time', timeStr(finishTime));
  if (lapTimes.length > 1) detailRow(content, 'Best lap', timeStr(min(...lapTimes)));
  detailRow(content, 'Top speed  /  Drift', round(maxSpeed) + ' KM/H  /  ' + floor(driftDist) + ' M');
  detailRow(content, 'Race  /  Drift bonus', cash(r.racePay) + '  /  ' + cash(r.drift));
  if (r.first) detailRow(content, 'First clear', cash(e.bonus));
  detailRow(content, 'Balance', cash(save.cash));
  if (career && r.passed && save.event < tours.length - 1)
    option('NEXT LEVEL   ›   ' + fmt(e.level + 1), () => pickEvent(save.event + 1), true);
  else if (career && r.passed) node('div', content, 'prize', 'HORIZON TOUR COMPLETE   /   44 LEVELS');
  option('RACE AGAIN', startHeat, !career || !r.passed || save.event === tours.length - 1);
  if (r.prize >= 0)
    option('VIEW PRIZE CAR', () => {
      goHome();
      openGarage();
      chooseVehicle(r.prize);
    });
  option('MAIN MENU', () => goHome());
}
function shopPanel(content) {
  let id = selected,
    v = fleet[id],
    gap = v.price - save.cash;
  $('overline').textContent = 'GARAGE   /   ' + cash(save.cash);
  $('dialogTitle').textContent = gap > 0 ? 'Car locked' : 'Buy car?';
  node('div', content, 'prize', carTitle(id));
  detailRow(content, 'Price', cash(v.price));
  if (gap > 0) {
    detailRow(content, 'Still needed', cash(gap));
    const e = tours.find((e) => e.prize === id);
    node(
      'p',
      content,
      '',
      'Earn credits in scored races.' +
        (e ? ' A win on career level ' + e.level + ' also awards this car.' : '')
    );
    option('BACK TO GARAGE', back, true);
  } else {
    detailRow(content, 'After purchase', cash(save.cash - v.price));
    option(
      'BUY & EQUIP',
      () => {
        if (dialog === 'purchase' && selected === id && purchase(id)) acceptCar();
      },
      true
    );
    option('CANCEL', back);
  }
}
function profilePanel(content) {
  $('dialogTitle').textContent = 'Driver';
  $('overline').textContent = 'HORIZON TOUR   /   LEVEL ' + fmt(driverLevel());
  detailRow(content, 'Credits', cash(save.cash));
  detailRow(content, 'Wins', save.wins);
  detailRow(content, 'Driver XP', save.xp + '  /  ' + driverLevel() * 500);
  detailRow(content, 'Career stars', save.stars.reduce((a, b) => a + b, 0) + ' / 132');
  detailRow(content, 'Collection', save.owned.length + ' / 50');
  node(
    'p',
    content,
    '',
    live.connected ? 'Cloud saves are on. Graphics and controls stay on this device.' : bankOK
      ? 'Progress saves in this browser. Export a backup before moving devices.'
      : 'Browser storage unavailable. Export this session to keep your progress.'
  );
  option('DRIVER ID / CLOUD SAVES',()=>openDialog('online'));
  option(
    'EXPORT SAVE',
    () => {
      const blob = new Blob([JSON.stringify({ version: 'horizon2', save, config })], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob),
        a = document.createElement('a');
      a.href = url;
      a.download = 'Overdrive-save.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    },
    true
  );
  const input = node('input', content);
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  option('IMPORT SAVE', () => input.click());
  const note = node('p', content, 'hint', '');
  input.onchange = async () => {
    const f = input.files?.[0];
    if (!f) return;
    try {
      if (f.size > 200000) throw Error();
      let data = JSON.parse(await f.text());
      if (data.version !== 'horizon2' || !Array.isArray(data.save?.owned) || !data.config) throw Error();
      if (dialog !== 'profile') return;
      note.textContent = 'Replace the current profile with this backup?';
      let confirmButton = option('REPLACE CURRENT PROFILE', () => {
        cleanProfile(data);
        goHome();
      });
      confirmButton.scrollIntoView({ block: 'nearest' });
    } catch {
      note.textContent = 'Choose a valid Overdrive Horizon save.';
    }
  };
}
function customPanel(id, content) {
  if (['online','lobby','duelFinish','exitDuel','duelFail'].includes(id)) {live.panel(id,content);return true;}
  switch (id) {
    case 'tour':
    case 'tracks':
      tracksPanel(content, id === 'tour');
      break;
    case 'cars':
      carsPanel(content);
      break;
    case 'purchase':
      shopPanel(content);
      break;
    case 'finish':
      resultPanel(content);
      break;
    case 'profile':
      profilePanel(content);
      break;
    case 'cockpit':
      interiorPanel(content);
      break;
    default:
      return false;
  }
  return true;
}
