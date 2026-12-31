// Route coordinates are continuous. Signs, kerbs, rivals and ramps use the same surface.
const routes = [
  {
    id: 0,
    name: ['Pacific', 'Rush'],
    place: 'SUNSET COAST',
    length: 4320,
    sky: 0x237bd2,
    haze: 0xffb5a4,
    sunset: 0xff884b,
    light: 0xffd389,
    sun: [0.64, 0.092, -0.76],
    night: 0,
    accent: 0xf05226,
    edge: 0xfff5ce,
    width: 9.3,
    seed: 701,
  },
  {
    id: 1,
    name: ['Neon', 'Heights'],
    place: 'MIDNIGHT CITY',
    length: 5280,
    sky: 0x191458,
    haze: 0x645098,
    sunset: 0xed4a9e,
    light: 0xaeacff,
    sun: [0.52, 0.151, -0.823],
    night: 1,
    accent: 0xff167b,
    edge: 0x35ffff,
    width: 9.45,
    seed: 502,
  },
  {
    id: 2,
    name: ['Ember', 'Ridge'],
    place: 'RED ROCK PASS',
    length: 6240,
    sky: 0x0a79be,
    haze: 0xffd8a3,
    sunset: 0xffdda1,
    light: 0xffefa9,
    sun: [0.36, 0.207, -0.94],
    night: 0,
    accent: 0xe53b10,
    edge: 0xffc039,
    width: 9.2,
    seed: 93,
  },
].map((a) => ({
  ...a,
  sky: rgb(a.sky),
  haze: rgb(a.haze),
  sunset: rgb(a.sunset),
  light: rgb(a.light),
  sun: norm(a.sun),
}));
let startArch,
  finishArch,
  lapArch,
  pads = [],
  world = new Map(),
  panorama,
  roadWidth = 9;
const chunkLength = 160;

// A control polygon per circuit, in map coordinates. Each lap is resampled in metres.
const districts = [
  [
    'Snowy Pass',
    'Ice / packed snow',
    'Expert',
    0,
    0x467bab,
    0xe5f1ff,
    0xbcd4ff,
    0xfff3e5,
    0x54c7ff,
    0.89,
    18,
  ],
  [
    'Desert Canyon',
    'Sand & asphalt',
    'Medium',
    2,
    0x086eba,
    0xffdfa9,
    0xffb057,
    0xffe8ac,
    0xfd743c,
    0.97,
    13,
  ],
  [
    'Rainy Neon City',
    'Wet tarmac',
    'Hard',
    1,
    0x0b173c,
    0x414679,
    0xa134b1,
    0x81cdff,
    0xee28ad,
    0.92,
    4,
  ],
  [
    'Summer Coast',
    'Dry highway',
    'Normal',
    0,
    0x007ac4,
    0xacecff,
    0xffedbc,
    0xfff7dc,
    0x00c6c9,
    1.03,
    8,
  ],
  ['Night Mode', 'Night tarmac', 'Pro', 1, 0x06092a, 0x393489, 0xe23fb4, 0x8ecfff, 0x9060ff, 1, 6],
  [
    'Evening Summer',
    'Warm asphalt',
    'Sport',
    0,
    0x4d5aac,
    0xffb785,
    0xe75549,
    0xffc467,
    0xff9350,
    1,
    11,
  ],
  [
    'Volcano Ridge',
    'Basalt & ash',
    'Extreme',
    2,
    0x29162d,
    0xc75139,
    0xff3e00,
    0xff844c,
    0xff4e17,
    0.95,
    20,
  ],
];
const atlasRows = [
  // The three classic venues and the five featured race posters.
  ['Pacific Rush', 4320, 3, 5, '9 64 71 68 98 41 81 12 53 35 31 8 4 20'],
  ['Neon Heights', 5280, 3, 4, '7 66 80 66 80 49 99 49 99 10 44 10 44 32 7 32'],
  ['Ember Ridge', 6240, 3, 1, '2 60 52 48 102 67 72 29 80 3 39 9 21 35 1 28'],
  ['Tokyo Shibuya Nights', 3840, 3, 2, '12 75 97 54 86 16 56 24 55 9 8 25 19 43 4 55'],
  ['Alpes Snow Pass', 4120, 3, 0, '5 63 51 45 72 70 105 50 78 21 80 4 54 9 27 38 19 20 3 35'],
  ['Sahara Dunes Canyon', 5200, 3, 1, '10 70 59 58 93 75 86 53 107 23 73 3 53 35 22 12 24 40 3 54'],
  ['Neon Marina Bay', 4560, 3, 4, '4 57 79 74 104 49 90 15 67 12 61 32 26 20 19 39 7 34'],
  [
    'Volcano Ridge Circuit',
    4880,
    5,
    6,
    '10 76 53 47 73 75 110 62 82 36 111 9 74 2 48 26 25 2 3 28 35 42',
  ],
  // The six all-weather world map races.
  ['Snowy Pass', 4620, 3, 0, '6 75 50 61 81 79 98 55 71 27 102 10 66 1 41 36 34 10 11 23 26 39'],
  ['Desert Canyon', 5150, 3, 1, '7 61 50 40 95 64 76 33 97 7 67 7 53 23 27 4 29 27 11 32'],
  ['Rainy Neon City', 3900, 3, 2, '4 62 49 62 66 78 100 58 99 32 78 32 78 4 37 4 37 22 5 22'],
  ['Summer Coast', 4200, 3, 3, '2 74 60 55 88 71 103 52 71 32 95 5 52 13 38 36 9 26'],
  ['Night Mode', 4800, 5, 4, '8 69 55 69 61 45 94 45 94 11 12 11 12 29 30 29 30 43 8 43'],
  ['Evening Summer', 4450, 3, 5, '4 56 61 76 99 39 73 19 43 39 35 2 2 18 21 38'],
  // The 18 track directory layouts.
  [
    'Frostbite Summit',
    6100,
    3,
    0,
    '58 272 114 208 122 202 132 228 178 181 169 224 209 280 142 242 123 254 100 251',
  ],
  [
    'Ice Ridge Circuit',
    4800,
    3,
    0,
    '268 217 292 220 300 187 345 227 377 182 392 198 385 220 416 230 408 253 381 250 368 281 331 253 280 269 291 241 268 240',
  ],
  [
    'Blizzard Sprint',
    5400,
    4,
    0,
    '477 282 564 231 609 270 603 228 639 205 608 190 567 217 507 193 510 238',
  ],
  [
    'Red Rock GP',
    5800,
    3,
    1,
    '709 279 795 234 861 273 852 240 828 225 862 199 819 184 788 229 747 197 731 216 746 236',
  ],
  [
    'Oasis Dust Loop',
    4200,
    3,
    1,
    '931 242 972 243 980 278 1003 271 1018 236 1057 265 1074 241 1030 231 1060 193 1019 191 1008 232 990 223 980 190 966 201 962 218 938 225',
  ],
  [
    'Canyon Ridge',
    6500,
    3,
    1,
    '1141 247 1179 238 1192 257 1204 229 1210 281 1232 276 1233 247 1251 262 1261 239 1292 258 1289 233 1264 219 1272 191 1248 191 1245 233 1217 224 1216 199 1200 232 1173 187 1165 222 1144 222',
  ],
  [
    'Shibuya Wet Loop',
    4300,
    3,
    2,
    '72 428 121 428 121 406 176 406 176 427 191 447 166 455 154 454 132 490 111 479 111 456 72 456',
  ],
  [
    'Rainy Harbor GP',
    5200,
    4,
    2,
    '259 429 340 454 350 491 390 470 420 432 393 426 371 405 342 435 276 407',
  ],
  [
    'Downpour Streets',
    3800,
    5,
    2,
    '517 484 618 465 599 429 587 401 548 409 537 427 503 423 503 463 516 465',
  ],
  [
    'Azure Bay Circuit',
    4500,
    3,
    3,
    '709 474 772 451 804 494 818 476 816 453 870 426 848 403 796 425 752 405 739 441 719 448',
  ],
  [
    'Palm Ridge GP',
    5100,
    3,
    3,
    '916 487 990 450 1077 482 1047 441 1083 401 1043 409 1007 446 975 442 951 419 945 449',
  ],
  [
    'Marina Escape',
    4100,
    5,
    3,
    '1150 424 1247 397 1252 432 1270 430 1277 463 1240 474 1232 459 1178 481 1178 451 1150 442',
  ],
  ['Midnight Grid', 5000, 3, 4, '69 683 163 683 174 654 189 648 189 617 153 617 131 634 69 634'],
  ['Neon Harbor Ring', 4600, 5, 4, '292 624 386 624 414 659 379 689 347 665 298 690 276 669'],
  [
    'Cyber Downtown',
    5700,
    4,
    4,
    '495 665 552 665 552 687 606 687 606 663 621 663 621 637 603 637 603 617 550 617 550 628 522 628 522 639 495 639',
  ],
  [
    'Sunset Cliffs GP',
    5500,
    3,
    5,
    '704 690 752 669 771 679 790 655 846 681 871 656 827 648 843 615 805 613 784 642 755 617 730 660',
  ],
  [
    'Golden Bay Loop',
    4700,
    4,
    5,
    '939 642 953 614 1024 623 1039 644 1076 665 1051 691 1014 656 970 700 955 680 966 658',
  ],
  [
    'Dusk Ridge Circuit',
    5200,
    3,
    5,
    '1133 662 1179 649 1202 690 1241 673 1273 699 1260 665 1286 657 1260 640 1285 607 1258 611 1221 646 1171 617',
  ],
  // Blueprint alternates use the separate dimensions and layout on page seven.
  [
    'Frostbite Summit',
    4850,
    3,
    0,
    '123 244 170 219 210 173 282 227 266 178 303 191 345 144 330 185 349 204 305 214 323 253 277 231 246 265 231 211 202 239 162 251',
  ],
  [
    'Ice Ridge Ring',
    3950,
    5,
    0,
    '574 259 658 226 695 261 710 228 753 247 740 210 764 177 728 158 708 184 684 165 662 201 616 168 626 212',
  ],
  [
    'Red Rock GP',
    5300,
    3,
    1,
    '997 263 1095 214 1156 269 1164 213 1219 191 1197 149 1149 213 1090 170 1059 174 1052 215 1006 221',
  ],
  [
    'Dunes Enduro',
    6100,
    4,
    1,
    '128 381 175 363 197 316 259 353 283 312 354 332 310 362 324 425 264 402 220 374 169 421 162 396',
  ],
  [
    'Metro Wet Loop',
    4250,
    3,
    2,
    '604 405 687 405 687 388 745 388 745 346 712 346 712 324 659 324 659 345 604 345',
  ],
  [
    'Storm Harbor',
    5100,
    4,
    2,
    '1011 370 1046 321 1108 351 1182 310 1210 346 1165 372 1164 407 1112 379 1090 384 1042 422 1042 383',
  ],
  [
    'Azure Bay',
    4400,
    3,
    3,
    '131 564 204 564 232 519 319 544 325 499 351 468 322 460 276 502 201 474 170 495 176 535',
  ],
  [
    'Palm Ridge',
    5250,
    3,
    3,
    '566 578 644 548 666 526 700 574 723 552 721 512 773 557 746 511 786 461 765 453 718 503 650 487 634 526 584 540',
  ],
  ['Midnight Grid', 4900, 3, 4, '1052 564 1198 521 1183 471 1090 515 1067 509 1031 520'],
  ['Cyber Ring', 3750, 5, 4, '188 720 315 686 284 625 169 653 153 684 181 696'],
  [
    'Sunset Ridge',
    5050,
    3,
    5,
    '568 733 680 688 716 720 733 698 772 714 735 662 786 637 751 624 705 670 657 646 625 659 637 686',
  ],
  [
    'Golden Bay',
    4600,
    4,
    5,
    '1003 704 1067 724 1122 689 1157 727 1206 698 1167 660 1212 636 1177 628 1146 649 1051 656 1066 680',
  ],
];
for (let [index, [title, length, laps, zone, raw]] of atlasRows.entries()) {
  const [place, surface, difficulty, id, sky, haze, sunset, light, accent, grip, climb] =
    districts[zone];
  let base = routes[id],
    parts = title.split(' '),
    name =
      parts.length === 3 && parts[1].length < parts[2].length
        ? [parts.slice(0, 2).join(' '), parts[2]]
        : [parts[0], parts.slice(1).join(' ')];
  let venue = {
    ...base,
    sky: rgb(sky),
    haze: rgb(haze),
    sunset: rgb(sunset),
    light: rgb(light),
    accent,
    place,
    length,
    name,
    seed: 1937 + index * 523,
    edge: zone === 6 ? 0xff9b42 : zone === 0 ? 0x86efff : base.edge,
    sun: norm([0.59, zone === 3 ? 0.31 : zone === 0 ? 0.23 : 0.089, -0.76]),
  };
  if (index < 3) venue = routes[index];
  routes[index] = {
    ...venue,
    index,
    zone,
    grip,
    climb,
    laps,
    difficulty,
    surface,
    title,
    raw,
    collection: index < 3 ? 0 : index < 8 ? 1 : index < 14 ? 2 : index < 32 ? 3 : 4,
  };
}
const wrap = (n, m) => ((n % m) + m) % m;
const localS = (s) => wrap(s, theme.length);
let samples = [],
  geometry,
  sectorMarks = [];
function buildLayout(track) {
  const numbers = track.raw.split(' ').map(Number),
    len = track.length;
  let poly = [];
  for (let i = 0; i < numbers.length; i += 2) poly.push([numbers[i], numbers[i + 1]]);
  let start = 0,
    longest = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x, z] = poly[i],
      [u, v] = poly[(i + 1) % poly.length],
      d = Math.hypot(u - x, v - z);
    if (d > longest) {
      start = i;
      longest = d;
    }
  }
  poly = poly.slice(start).concat(poly.slice(0, start));
  for (let j = 0; j < 4; j++) {
    const next = [];
    poly.forEach(([x, z], i) => {
      const [u, v] = poly[(i + 1) % poly.length];
      for (let k of [0.23, 0.77]) next.push([lerp(x, u, k), lerp(z, v, k)]);
    });
    poly = next;
  }
  poly.push(poly[0]);
  const cum = [0];
  for (let i = 1; i < poly.length; i++)
    cum.push(cum[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  let sample = [],
    j = 1;
  for (let s = 0; s < len; s += 2) {
    let pos = (cum.at(-1) * s) / len;
    while (cum[j] < pos) j++;
    sample.push(
      [0, 1].map((k) => lerp(poly[j - 1][k], poly[j][k], (pos - cum[j - 1]) / (cum[j] - cum[j - 1])))
    );
  }
  const n = sample.length;
  // Smooth tight hand-drawn hairpins and reparameterize by distance.
  for (let pass = 0; pass < 4; pass++) {
    let x = 0,
      z = 0;
    const half = pass === 0 ? 15 : 11;
    for (let i = -half; i <= half; i++) {
      x += sample[wrap(i, n)][0];
      z += sample[wrap(i, n)][1];
    }
    sample = sample.map((p, i) => {
      const pt = [x / (2 * half + 1), z / (2 * half + 1)],
        a = sample[wrap(i - half, n)],
        b = sample[(i + half + 1) % n];
      x += b[0] - a[0];
      z += b[1] - a[1];
      return pt;
    });
  }
  // Spread the inside and outside edges of the tightest hairpins.
  const original = sample;
  sample = original.map(([x, z], i) => {
    const p = original[wrap(i - 25, n)],
      q = original[(i + 25) % n],
      a = original[wrap(i - 3, n)],
      b = original[(i + 3) % n];
    const angle = Math.atan2(
      (x - p[0]) * (q[1] - z) - (z - p[1]) * (q[0] - x),
      (x - p[0]) * (q[0] - x) + (z - p[1]) * (q[1] - z)
    );
    const bank = clamp((abs(angle) - 0.65) / 1.15);
    const f =
      (bank * bank * (3 - 2 * bank) * Math.sign(angle) * 12.5) /
      (Math.hypot(b[1] - a[1], b[0] - a[0]) || 1);
    return [x + f * (b[1] - a[1]), z - f * (b[0] - a[0])];
  });
  for (let pass = 0; pass < 2; pass++) {
    const before = sample;
    sample = before.map((p, i) => {
      let x = 0,
        z = 0;
      for (let j = -6; j <= 6; j++) {
        const q = before[wrap(i + j, n)];
        x += q[0];
        z += q[1];
      }
      return [x / 13, z / 13];
    });
  }
  sample.push(sample[0]);
  let lengths = [0];
  for (let i = 1; i <= n; i++)
    lengths.push(
      lengths[i - 1] + Math.hypot(sample[i][0] - sample[i - 1][0], sample[i][1] - sample[i - 1][1])
    );
  const ratio = len / lengths[n],
    angle = Math.atan2(sample[1][0] - sample[0][0], sample[0][1] - sample[1][1]),
    c = cos(angle),
    d = sin(angle);
  let pts = [],
    x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  j = 1;
  for (let i = 0; i < n; i++) {
    const v = (i * 2) / ratio;
    while (lengths[j] < v) j++;
    const f = (v - lengths[j - 1]) / (lengths[j] - lengths[j - 1]);
    const [x, z] = [0, 1].map((k) => (lerp(sample[j - 1][k], sample[j][k], f) - sample[0][k]) * ratio);
    const phase = (TAU * i) / n;
    const rise =
      track.climb *
      (0.52 * sin(phase * 2) +
        0.32 * sin(phase * 4 + track.index) +
        0.16 * sin(phase * 7 - track.index)) *
      clamp((min(i, n - i) - 45) / 160) ** 2;
    x0 = min(x0, x);
    x1 = max(x1, x);
    z0 = min(z0, z);
    z1 = max(z1, z);
    pts.push([c * x + d * z, rise, 0, c * z - d * x, x, z]);
  }
  for (let i = 0; i < n; i++) {
    const a = pts[wrap(i - 3, n)],
      b = pts[(i + 3) % n];
    pts[i][2] = Math.atan2(b[0] - a[0], a[3] - b[3]);
  }
  // Speed envelope. Look back along each braking zone so both AI and player turn smoothly.
  const pace = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let change = pts[(i + 3) % n][2] - pts[wrap(i - 3, n)][2];
    const curvature = abs(Math.atan2(sin(change), cos(change))) / 12;
    pace[i] = clamp(2.03 / (curvature + 0.0001), 32, 130);
  }
  for (let i = 2 * n - 1; i >= 0; i--)
    pace[i % n] = min(pace[i % n], sqrt(pace[(i + 1) % n] ** 2 + 104));
  return { pts, x0, x1, z0, z1, angle, pace };
}
function line(s) {
  let u = localS(s) * 0.5,
    i = floor(u),
    a = samples[i],
    b = samples[(i + 1) % samples.length],
    k = u - i;
  const diff = b[2] - a[2];
  return [
    lerp(a[0], b[0], k),
    lerp(a[1], b[1], k),
    a[2] + (diff > PI ? diff - TAU : diff < -PI ? diff + TAU : diff) * k,
    lerp(a[3], b[3], k),
  ];
}
function cornerPace(s) {
  return geometry.pace[floor(localS(s) * 0.5)];
}
function hill(s) {
  return line(s)[1];
}
function yawAt(s) {
  return line(s)[2];
}
function slope(s) {
  return atan((hill(s + 1.8) - hill(s - 1.8)) / 3.6);
}
function at(s, x = 0, y = 0) {
  let [cx, cy, yaw, cz] = line(s);
  return [cx + cos(yaw) * x, cy + y, cz + sin(yaw) * x];
}
function curve(s) {
  const d = yawAt(s + 5) - yawAt(s - 5);
  return Math.atan2(sin(d), cos(d)) * 0.1;
}
function area(s) {
  s = localS(s);
  let zone = theme.zone,
    phase = s / theme.length;
  if ((phase > 0.455 && phase < 0.518) || (zone === 4 && phase > 0.76 && phase < 0.86)) return 'tunnel';
  if (zone !== 6 && zone !== 0 && ((s >= 800 && s < 1280) || (s >= 3200 && s < 3520))) return 'bridge';
  if (zone === 0) return 'alpine';
  if (zone === 6) return 'lava';
  if (theme.id === 2) return 'desert';
  if (theme.id === 1 || (phase > 0.31 && phase < 0.43)) return 'city';
  return 'coast';
}
// Keep large structures out of the racing line on the inside of a hairpin.
function clearLot(p, r) {
  const minDist = (r + 14) ** 2;
  for (let i = 0; i < samples.length; i += 6) {
    const a = samples[i];
    if ((a[0] - p[0]) ** 2 + (a[3] - p[2]) ** 2 < minDist) return false;
  }
  return true;
}
// Uneven radial fans make a layered fir, with snow sitting on the tops
// of branches. No per-frame foliage updates or extra draw calls.
function fir(b,p,h,snow,seed) {
  const rand=rng(seed);
  const [x,y,z]=p;
  b.beam(p,add(p,[0,h*.82,0]),h*.029,0x423335,0,5,h*.009);
  const count=snow?6:4, spokes=snow?12:9;
  for(let j=0;j<count;j++){
    const f=j/count, radius=h*(.25-.158*f);
    const angle=rand()*TAU, tilt=rand()*.052;
    const apex=[x+h*tilt,y+h*(.49+f*.64),z];
    const rim=[];
    for(let i=0;i<spokes;i++){
      const a=angle+i*TAU/spokes, r=radius*(.71+rand()*.32);
      rim.push([x+cos(a)*r,y+h*(.116+.73*f+rand()*.097),z+sin(a)*r]);
    }
    for(let i=0;i<spokes;i++){
      const a=rim[i], d=rim[(i+1)%spokes];
      const green=[0x133433,0x183d3b,0x255044,0x22473d][floor(rand()*4)];
      b.tri(a,apex,d,green);
      if(snow){
        const tip=add(apex,[0,.09,0]);
        const cap=q=>add(mix3(q,apex,.12+rand()*.27),[0,.095,0]);
        b.tri(cap(a),tip,cap(d),rand()>.45?0xe8f3fa:0xbcd6ef);
      }
    }
  }
}
function ridgePeak(b,base,top,seed){
  const rand=rng(seed), rim=[], knee=[], snow=[];
  const point=(a,r,h)=>add(mix3(base,top,h),[cos(a)*r,0,sin(a)*r]);
  const peak=add(top,[(rand()-.5)*12,0,(rand()-.5)*11]);
  for(let i=0;i<13;i++){
    const a=TAU*i/13, radius=25+7*rand();
    rim.push(point(a,radius,0));
    const mid=point(a,radius*(.41+.32*rand()),.31+.22*rand());
    knee.push(mid);
    snow.push(mix3(mid,peak,.08+.49*rand()));
  }
  for(let i=0;i<13;i++){
    const j=(i+1)%13;
    const col=0x738ca7;
    b.face(rim[i],rim[j],knee[j],knee[i],col,18);
    b.face(knee[i],knee[j],snow[j],snow[i],col,18);
    b.tri(snow[i],snow[j],peak,0xe5f1fc,18);
  }
}
function alpine(b, s, k, rand, fire) {
  let x = k * (14 + rand() * 6),
    p = at(s, x, -1),
    h = rand() * 6 + 5;
  if (!fire && clearLot(p, 2)) {
    fir(b,p,h,true,theme.seed+s*113+k);
    if (s % 24 === 0) fir(b,at(s+3,x+4*k,-1),h*.64,true,theme.seed+s*331+k);
  }
  if (s % 32 !== 0) return;
  let a = k * (49 + rand() * 24),
    base = at(s, a, -14),
    height = 25 + rand() * 43;
  if (!clearLot(base, 34)) return;
  const top = at(s, a, height);
  if (!fire) ridgePeak(b,base,top,theme.seed+s*71+k);
  else {
    b.beam(base, top, 32, 0x3c2125, 18, 10, 8);
    b.beam(add(top, [0, -1, 0]), top, 8.6, 0xff4b0b, 5, 8, 8.5);
    for (let i = 0; i < 3; i++) {
      let last = at(s + i * 2, a - k * 8, height);
      for (let j = 1; j < 7; j++) {
        let pt = at(s + i * 2 + rand() * 5, a - k * (8 + 4.3 * j), height - ((height + 8) * j) / 6);
        b.beam(last, pt, 0.63, 0xff3c06, 5, 5, 0.36);
        last = pt;
      }
    }
  }
}

function designRoute(id) {
  for (let a of world.values()) {
    a.mesh.destroy();
    a.shade.destroy();
  }
  world.clear();
  if (panorama) panorama.destroy();
  theme = routes[id];
  roadWidth = theme.width;
  geometry = buildLayout(theme);
  samples = geometry.pts;
  let random = rng(theme.seed);
  sectorMarks = [round(theme.length * 0.326), round(theme.length * 0.682)];
  pads = [];
  let lanes = [-5.85, -1.94, 1.94, 5.85],
    l = 1;
  for (let i = 0, s = 132; s < theme.length - 140; i++, s += 156 + floor(random() * 6) * 12) {
    l = (l + 1 + floor(random() * 3)) % 4;
    let ramp = i % 4 === 1 || (i === 2 && id === 2);
    pads.push({ s, x: lanes[l], ramp, w: ramp ? 4.45 : 3.55, len: ramp ? 16 : 11 });
  }
  panorama = (id < 3 ? scenicView() : new Model()).upload();
  if (startArch) {
    startArch.destroy();
    finishArch.destroy();
    lapArch.destroy();
  }
  startArch = new Model();
  gate(startArch, 58, false);
  startArch.upload();
  finishArch = new Model();
  gate(finishArch, 0, true);
  finishArch.upload();
  lapArch = new Model();
  gate(lapArch, 0, false);
  lapArch.upload();
  primeGrid();
}
function primeGrid() {
  for (let i = -1; i <= 2; i++) ensureChunk(i);
  stream(0);
}
function ringSize() {
  return Math.ceil(theme.length / chunkLength);
}
function roadIndex(s) {
  return floor(s / theme.length) * ringSize() + floor(localS(s) / chunkLength);
}
function ensureChunk(i) {
  if (!world.has(i)) world.set(i, makeChunk(wrap(i, ringSize())));
  return world.get(i);
}
function stream(s) {
  let index = roadIndex(s);
  for (let [i, v] of world)
    if (i < index - 2 || i > index + 5) {
      v.mesh.destroy();
      v.shade.destroy();
      world.delete(i);
    }
  for (let i = index - 1; i <= index + 4; i++)
    if (!world.has(i)) {
      ensureChunk(i);
      break;
    }
}
function drawWorld(s, alpha) {
  let i = roadIndex(s);
  // Keep the bay in view past the pier and approaching the next lap.
  if (!alpha && theme.index < 3 && (localS(s) < 300 || localS(s) > theme.length - 140)) panorama.draw();
  if (!alpha && !freeRide() && state !== 'garage' && state !== 'home') {
    const d = localS(s);
    if (s > theme.length - 410 && (d < 20 || d > theme.length - 410)) {
      (s > raceEnd() - 410 ? finishArch : lapArch).draw();
    }
  }
  for (let j = i - 1; j <= i + (alpha ? 1 : 3); j++) {
    let ch = world.get(j);
    if (ch) (alpha ? ch.shade : ch.mesh).draw();
  }
}
function tower(b, x, y, z, w, h, l, r) {
  let c = [0x314457, 0x495a70, 0x49667a, 0x28465f, 0x546581, 0x4e475d][floor(r() * 6)];
  if (theme.night) c = [0x191837, 0x302448, 0x15162e, 0x262741][floor(r() * 4)];
  let top = y + h;
  b.box(x, y + h * 0.5, z, w, h, l, c, 7);
  b.box(x, top, z, w + 1, 1, l + 1, 0x282f48);
  if (r() > 0.39) {
    b.box(x, top + h * 0.087, z, w * 0.67, h * 0.174, l * 0.64, c, 7);
    top += h * 0.174;
  }
  if (r() > 0.49) {
    b.beam([x, top, z], [x, top + 14, z], 0.41, 0x2c334a, 0, 4, 0.06);
    b.box(x, top + 14, z, 0.6, 0.7, 0.6, 0xff3c57, 5);
  }
  const lamp = theme.night ? [0xf9319d, 0x36eaff, 0x9d5cff, 0xffd5be][floor(r() * 4)] : 0xffcdb0;
  if (theme.night || r() > 0.6) b.box(x, y + h * 0.5, z + l * 0.505, w * 0.059, h, 0.16, lamp, 5);
  if (theme.night) b.box(x, y + h * 0.96, z, w + 0.5, 0.51, l + 0.5, lamp, 5);
  // Change the big silhouettes first. The narrow edge lights then pick
  // out individual blocks from the driver's eye level.
  const style = floor(abs(x*.87+z*1.83)) % 5;
  if (style === 0 || style === 3) {
    const left=style===0?-1:1;
    for(let i=0;i<3;i++){
      const f=(.71-i*.21), h2=h*(.082-i*.009);
      b.box(x+left*w*(1-f)*.34,top+h2*.5,z,w*f,h2,l*f,c,7);
      top+=h2;
      if (theme.night) b.box(x+left*w*(1-f)*.34,top,z,w*f+.27,.38,l*f+.27,lamp,5);
    }
  }
  if (style===2 && h>27) {
    for (let k of [-1,1]) {
      const col=theme.night ? lamp : 0x92aeb9;
      b.box(x+k*w*.49,y+h*.5,z+l*.5,w*.036,h,.46,col,theme.night?5:0);
      b.box(x+k*w*.49,y+h*.5,z-l*.5,w*.036,h,.46,col,theme.night?5:0);
    }
  }
  if (style===4 || style===1) {
    for(let f of [.16,.2,.54,.77]) b.box(x,y+h*f,z,w+.45,.48,l+.45,0x263049);
  }
  if (theme.night && style===1 && w>11 && h>23) {
    // Backlit vertical sign, with the three diagonal overdrive marks.
    const left=x-.26*w, base=y+h*.41, front=z+l*.5+.4;
    b.box(left,base,front,4.8,16,.62,0x121738);
    for(let k of [-1,1]) b.box(left+2.3*k,base,front+.34,.12,16,.06,lamp,5);
    for(let i=0;i<3;i++){
      const t=base+3-i*3.36;
      b.beam([left-1.46,t-1,front+.4],[left+1.46,t+1,front+.4],.64,lamp,5,4);
    }
  }
}
function palm(b, shade, x, y, z, h, rand, shadow = true, detail = 1) {
  let base = [x, y, z],
    skew = (rand() - 0.5) * h * 0.41;
  let mid = [x + skew * 0.22, y + h * 0.55, z],
    top = [x + skew, y + h, z + 0.27];
  let t = h * 0.022;
  b.beam(base, mid, t, 0x453034, 0, 6, t * 0.7);
  b.beam(mid, top, t * 0.7, 0x3a2931, 0, 6, t * 0.56);
  if (shadow)
    shade.face(
      base,
      add(base, [0.4, 0, 0.1]),
      [x - h * 0.82, y + 0.014, z + h * 0.87 + 0.29],
      [x - h * 0.82 - 0.34, y + 0.014, z + h * 0.87],
      0x100d26,
      9
    );
  let count = detail ? 16 : 10,
    leaves = [0x193e3a, 0x14473b, 0x214c39, 0x326448, 0x385337, 0x143632];
  for (let k = 0; k < count; k++) {
    let ang = k * 2.4 + rand() * 0.46,
      reach = h * (0.23 + rand() * 0.176),
      arch = h * (k % 3 === 0 ? 0.27 : 0.14 + rand() * 0.1),
      fall = h * (0.27 + rand() * 0.13),
      color = leaves[floor(rand() * leaves.length)];
    let direction = [cos(ang), 0, sin(ang)],
      v = [-sin(ang), 0, cos(ang)];
    let point = (u, span = 0) =>
      add(
        add(top, mul(direction, reach * u)),
        add([0, arch * 1.87 * u - fall * 1.44 * u * u - abs(span) * 0.74, 0], mul(v, span))
      );
    let n = detail ? 6 : 4;
    for (let i = 0; i < n; i++) {
      let a = i / n,
        l = (i + 1) / n,
        w = h * 0.043 * sin((a + 0.07) * PI),
        w1 = h * 0.037 * sin(l * PI);
      for (let side of [-1, 1]) {
        b.face(point(a), point(a + 0.075, w * side), point(l, w1 * side), point(l), color);
        if (detail && i > 0 && i < 5)
          b.tri(
            point(a + 0.04, w * 0.55 * side),
            point(l, w1 * 0.44 * side),
            point(l + 0.11, side * (w + 0.12)),
            color
          );
      }
    }
  }
}
function mesa(b, x, y, z, w, h, rand) {
  let sides = 9,
    k = rand() * 0.4,
    tone = [0x933e28, 0xad5030, 0xb05f39, 0x85412e, 0xb85830][floor(rand() * 5)];
  let ring = Array.from({ length: sides }, (_, i) => {
    let a = (TAU * i) / sides + k,
      d = rand() * 0.32 + 0.74;
    return [cos(a) * d, sin(a) * d, rand() * 0.044];
  });
  let last;
  for (let [q, r, c] of [
    [0, 1.28, tone],
    [0.34, 0.87, tone],
    [0.42, 0.82, 0xc07445],
    [0.48, 0.69, 0x88432f],
    [0.86, 0.57, tone],
    [0.9, 0.55, 0xde8552],
    [1, 0.44, 0xbd633f],
  ]) {
    let row = ring.map(([a, d, j]) => [x + w * a * r, y + h * (q + j), z + w * d * r]);
    for (let i = 0; i < sides; i++) {
      let j = (i + 1) % sides;
      if (last) b.face(last[i], last[j], row[j], row[i], c, 18);
      if (q === 1) b.tri(row[i], row[j], [x, y + h, z], 0xda8448);
    }
    last = row;
  }
}
// A pier and a lit observation wheel form a landmark above the bay. Small
// props use a separate seed so they never move an existing ramp or tree.
function pierWheel(b, s, side) {
  const p = at(s, side, -1.55);
  if (!clearLot(p, 31)) return;
  const [x,y,z] = p, hue = theme.night ? 0x63f4ff : 0xffebc5;
  const trim = theme.night ? 0xf34ca4 : 0xff562e, steel = 0x31374b;
  const angle=yawAt(s)-.32;
  const axis=[cos(angle),0,sin(angle)], back=[-sin(angle),0,cos(angle)];
  const spot=(a,h,d=0)=>[x+axis[0]*a+back[0]*d,y+h,z+axis[2]*a+back[2]*d];
  const ring=(i,r,d=0)=>spot(r*cos(i*TAU/48),29+r*sin(i*TAU/48),d);
  b.box(x,y-2.2,z,52,5,28,steel);
  b.box(x,y+.32,z,52,.47,28,steel);
  b.box(x,y+.23,z,52.1,.18,28.1,hue,5);
  for(let k=-3;k<=3;k++) {
    b.box(x+7*k,y-2,z+14,.63,4.5,.75,0x14182c);
    b.box(x+7*k,y+1.3,z+12,.12,2,.12,steel);
    b.box(x+7*k,y+2.38,z+12,.42,.29,.42,hue,5);
  }
  for (const d of [-1.4,1.4]) {
    for (const k of [-1,1]) b.beam(spot(k*12,0,d*3),spot(0,29,d),1.1,steel,0,6,.65);
    b.beam(spot(-8,9,d*2.4),spot(8,9,d*2.4),.42,trim,5,4);
    for(let i=0;i<48;i++) {
      b.beam(ring(i,23,d),ring(i+1,23,d),.24,hue,5,4);
      if(i%2===0) b.beam(spot(0,29,d),ring(i,23,d),.088,0x9797ac,0,3);
    }
  }
  for(let i=0;i<48;i++){
    b.beam(ring(i,21),ring(i+1,21),.18,trim,5,4);
    if(i%2===0){
      const seat=ring(i,23);
      b.beam(ring(i,23,-1.4),ring(i,23,1.4),.2,steel,0,4);
      b.box(...add(seat,[0,-1.05,0]),2.45,1.84,2.45,steel);
      b.box(...add(seat,[0,-.95,0]),2.48,.76,2.48,i%6===0?trim:hue,5);
    }
  }
  b.beam(spot(0,29,-2),spot(0,29,2),2.45,trim,5,12);
}
function sailboat(b, s, offset, h) {
  const p=at(s,offset,-3.7);
  if (!clearLot(p,h*.6)) return;
  const pt=(a,y,d=0)=>add(p,[a*h,y*h,d*h]);
  b.beam(pt(-.53,0),pt(.49,0),h*.073,0xeee6dc,0,5,.19);
  b.beam(pt(-.55,.046),pt(.51,.046),.091,0x153443,0,4);
  b.beam(pt(-.48,.11),pt(.06,.11),.07,0x3b4253,0,4);
  b.beam(pt(.02,.93),pt(.49,0),.025,0x3b4253,0,3);
  b.beam(pt(0,0),pt(0,1),.072,0x41434b,0,4);
  b.tri(pt(-.43,.14),pt(-.016,.21,.058),pt(-.016,.96),0xfff2d2);
  b.tri(pt(.43,.18),pt(.02,.15),pt(.02,.78),0xff7344);
  for (let k of [.24,.32]) b.face(pt(.02,k,.01),pt(.38-(k-.24)*.69,k,.01),
    pt(.355-(k-.24)*.69,k+.035,.01),pt(.02,k+.035,.01),0xfff4da);
}
function scenicView() {
  let b = new Model(),
    r = rng(theme.seed + 122);
  if (theme.id !== 2) {
    for (let i = 0; i < 44; i++) {
      let x = 82 + r() * 91,
        z = -177 - r() * 72;
      if (x / -z > 0.535 && theme.id === 0) continue;
      let h = 19 + r() ** 2 * 33;
      tower(b, x, -18, z, 6 + r() * 7, theme.night ? h * 1.86 : h, 8 + r() * 5, r);
    }
    // A suspension span crossing the bay.
    b.box(108, -12, -214, 78, 7, 78, 0x322e44);
    let col = theme.night ? 0x562c66 : 0xb03d28,
      arch = theme.night ? 0xff319d : 0xf76431;
    const loc = (s, y, q = 0) => [94 + s * 0.92, y, -192 + s * 0.31 + q];
    b.beam(loc(-29, 3), loc(496, 3), 1.15, 0x484455, 0, 4);
    b.beam(loc(-29, 4.2), loc(496, 4.2), 0.26, theme.edge, 5);
    for (let a of [16, 112, 208, 304]) {
      for (let f of [-2.8, 2.8]) b.beam(loc(a, -16, f), loc(a, 33, f), 1.25, col, 0, 5, 0.8);
      for (let i = 0; i < 4; i++)
        b.beam(loc(a, 10 + i * 7, -2.8), loc(a, 10 + i * 7, 2.8), 0.87, col, 0, 4);
      b.beam(loc(a, 33, 2.8), loc(a, 34, 2.8), 0.37, arch, 5);
    }
    for (let c of [-80, 16, 112, 208, 304])
      for (let i = 0; i < 24; i++) {
        let s = c + i * 4,
          d = (s - c) / 96;
        let cable = (x) => loc(x, 7.3 + 25 * pow((x - c - 48) / 48, 2));
        b.beam(cable(s), cable(s + 4), 0.205, col, 0, 4);
        if (i % 2 === 0) b.beam(cable(s), loc(s, 4), 0.082, arch, 0, 3);
      }
  } else
    for (let i = 0; i < 32; i++)
      mesa(b, 94 + r() * 181, -22, -56 - r() * 160, 14 + r() * 29, 25 + r() * 51, r);
  return b;
}
function chevron(b, s, x, sign, multiple = 1) {
  let loc = (u, h, d = 0) => at(s + d, x + u, h);
  b.face(loc(-2.4, 3.2), loc(2.4, 3.2), loc(2.4, 1), loc(-2.4, 1), 0x10141e);
  for (let q = -1; q <= 1; q++) {
    let l = q * 1.47,
      t = sign;
    b.face(
      loc(l - 0.52 * t, 3, -0.04),
      loc(l + 0.05 * t, 3, -0.04),
      loc(l + 0.73 * t, 2.09, -0.04),
      loc(l + 0.18 * t, 2.09, -0.04),
      theme.night ? 0xff3999 : 0xe5ff21,
      5
    );
    b.face(
      loc(l - 0.52 * t, 1.18, -0.04),
      loc(l + 0.05 * t, 1.18, -0.04),
      loc(l + 0.73 * t, 2.09, -0.04),
      loc(l + 0.18 * t, 2.09, -0.04),
      theme.night ? 0xff3999 : 0xe5ff21,
      5
    );
  }
}
function gate(b, s, finish) {
  const pt = (x, h, z = 0) => at(s + z, x, h);
  for (let k of [-1, 1]) {
    b.beam(pt(k * 10, -0.4), pt(k * 10, 7.7), 0.43, carbon, 0, 6);
    b.beam(pt(k * 9.77, 0.4, -0.33), pt(k * 9.77, 6, -0.33), 0.1, 0xd7ff22, 5, 4);
    b.face(pt(k * 10, 8.1), pt(k * 10, 5.55), pt(k * 5, 5.55), pt(k * 5, 8.1), 0xffffff, 8, 10, 5);
  }
  b.label(pt(-5, 8.1), pt(5, 8.1), pt(5, 5.55), pt(-5, 5.55), finish ? 2 : 1);
  b.beam(pt(-10, 5.5), pt(10, 5.5), 0.115, 0xd7ff22, 5, 5);
  b.face(
    pt(-9, 0.023, -1.25),
    pt(9, 0.023, -1.25),
    pt(9, 0.023, 1.25),
    pt(-9, 0.023, 1.25),
    0xffffff,
    8,
    36,
    5
  );
}
function buildPad(b, p) {
  let { s, x, w, len, ramp } = p,
    h = ramp ? 1.54 : 0.038,
    half = w * 0.5;
  const point = (u, t, delta = 0) => at(s + len * t, x + u, 0.046 + (h - 0.038) * t + delta);
  for (let i = 0; i < 4; i++) {
    let a = i / 4,
      l = a + 0.25;
    b.face(
      point(-half, a),
      point(half, a),
      point(half, l),
      point(-half, l),
      ramp ? 0x35313a : 0x085077,
      0
    );
    for (let k of [-1, 1]) {
      b.face(
        point(k * half, a),
        point(k * (half - 0.12), a, 0.01),
        point(k * (half - 0.12), l, 0.01),
        point(k * half, l),
        ramp ? 0xffcc1d : 0x25fcff,
        5
      );
      if (ramp)
        b.face(
          point(k * half, a),
          point(k * half, l),
          point(k * half, l, -l * h),
          point(k * half, a, -a * h),
          0x202026
        );
    }
  }
  for (let i = 0; i < 3; i++) {
    let d = 0.04 + i * 0.282;
    for (let k of [-1, 1])
      b.face(
        point(0, d + 0.09, 0.052),
        point(k * half * 0.84, d, 0.052),
        point(k * half * 0.84, d + 0.123, 0.052),
        point(0, d + 0.213, 0.052),
        ramp ? 0xffd320 : 0x37ffff,
        5
      );
  }
  if (ramp) b.face(point(-half, 1), point(half, 1), point(half, 1, -h), point(-half, 1, -h), carbon);
}
function makeChunk(index) {
  let start = index * chunkLength,
    end = min(theme.length, start + chunkLength),
    rand = rng(theme.seed + index * 1723);
  let b = new Model(),
    shade = new Model(),
    w = roadWidth;
  function strip(s, t, x1, x2, h, c, m = 0, h2 = h) {
    b.face(at(s, x1, h), at(s, x2, h2), at(t, x2, h2), at(t, x1, h), c, m, x2 - x1, t - s, x1, s);
  }
  for (let s = start; s < end; s += 4) {
    let t = min(s + 4, end),
      a = area(s),
      tunnel = a === 'tunnel',
      bridge = a === 'bridge',
      dark = tunnel || theme.night;
    let asphalt = tunnel ? 0x202232 : theme.id === 2 ? 0x504848 : 0x383941;
    strip(s, t, -w - 0.85, w + 0.85, 0, asphalt, 4);
    if (s % 12 === 0)
      for (let u of [-4, 0, 4])
        strip(s, min(t, s + 3.97), u - 0.074, u + 0.074, 0.012, dark ? 0x959db0 : 0xede5d6);
    for (let k of [-1, 1]) {
      let curb = s % 8 === 0 ? theme.accent : 0xeae3d7;
      strip(s, t, k * (w - 1.06), k * (w - 0.92), 0.014, 0xfff3cd);
      strip(s, t, k * (w - 0.6), k * w, 0.015, curb);
      strip(s, t, k * w, k * w, -0.03, 0x3f485d, 0, 0.51);
      strip(s, t, k * w, k * (w + 0.42), 0.51, 0x9e9ba1);
      strip(
        s,
        t,
        k * (w - 0.032),
        k * (w - 0.032),
        0.4,
        dark ? (k > 0 ? 0x3cffff : 0xff38b4) : 0xcecbd0,
        dark ? 5 : 0,
        0.481
      );
      strip(s, t, k * w, k * w, 0.68, dark ? 0x383150 : 0x565560, 0, 0.8);
      strip(s, t, k * w, k * (w + 0.22), 0.8, dark ? theme.edge : 0xece3d6, dark ? 5 : 0);
      if (s % 8 === 0)
        b.beam(at(s, k * (w + 0.11), 0.4), at(s, k * (w + 0.11), 0.813), 0.094, trim, 0, 4);
      if (s % 16 === 0) b.box(...at(s, k * (w - 0.052), 0.552), 0.105, 0.207, 0.58, theme.edge, 5);
      if (bridge && s % 80 === 0 && !dark) {
        let p = (d, x) => at(s + d, k * x, 0.033);
        shade.face(p(0, w), p(1.38, w), p(-8, -w), p(-9.38, -w), 0x0b1326, 9);
      }
      if (!bridge && !tunnel && (a !== 'coast' || k === -1)) {
        strip(
          s,
          t,
          k * (w + 0.4),
          k * (w + 58),
          -0.45,
          a === 'alpine'
            ? 0xd9eafa
            : a === 'lava'
              ? 0x412431
              : a === 'desert'
                ? 0xbc6940
                : a === 'city'
                  ? 0x26253a
                  : 0x453f42
        );
      }
      if (tunnel) {
        strip(s, t, k * (w + 0.29), k * (w + 0.29), 0, 0x24283b, 20, 5);
        strip(s, t, k * (w + 0.29), k * (w - 3), 5, 0x39364d, 20, 7);
        strip(s, t, k * (w + .24), k * (w + .24), 3.7, 0x596583, 0, 3.86);
        strip(s, t, k * (w + .23), k * (w + .23), 2.02, 0x101422, 0, 2.34);
        strip(s, t, k * (w + 0.21), k * (w + 0.21), 1.04, k === 1 ? 0x41f1ff : 0xff227c, 5, 1.26);
        if (s % 8 === 0) {
          b.beam(at(s, k * (w + 0.12), 4.48), at(s, k * (w - 3.19), 6.92), 0.124, 0xafeeff, 5, 4);
          b.beam(at(s, k * (w + 0.12), 1.41), at(s, k * (w + 0.12), 4.48), 0.102, theme.accent, 5, 4);
        }
      }
    }
    if (tunnel) {
      strip(s, t, -w + 3, w - 3, 7, 0x282539, 20);
      for(const k of [-1,1]) {
        strip(s,t,k*2.84,k*3.36,6.93,0x131424);
        if (s%8===0) strip(s,s+2.4,k*2.96,k*3.24,6.91,0xd1f5ff,5);
      }
      strip(s, t, -0.24, 0.24, 6.95, 0xffffff, 5);
    }
  }
  if (index===1 && (theme.zone===3 || theme.zone===5 || theme.index===1)) {
    pierWheel(b,270,63);
  }
  if (index===0 && (theme.zone===3 || theme.zone===5)) {
    sailboat(b,104,53,10);
    sailboat(b,79,89,13);
    sailboat(b,102,106,8);
  }
  if (index === 0 && theme.id !== 2 && theme.zone !== 0)
    palm(b, shade, ...at(10, 11.3, -0.4), 7.6, rand, true, 1);
  for (let s = start; s < end; s += 8) {
    let a = area(s),
      bridge = a === 'bridge',
      desert = a === 'desert',
      city = a === 'city',
      tunnel = a === 'tunnel',
      night = theme.night,
      dark = night || tunnel;
    if (theme.zone === 1 && s > 320 && s % 800 === 0 && a === 'desert') {
      for (let k of [-1, 1]) {
        b.beam(at(s, k * 16, -1), at(s, k * 14, 10), 5.3, 0x8c432a, 0, 7, 3.5);
        b.beam(at(s, k * 14, 10), at(s, k * 7, 15), 3.95, 0xaa5c37, 0, 7, 3.7);
      }
      b.beam(at(s, -8, 15), at(s, 8, 15), 4.5, 0xc0764b, 0, 8, 3.46);
    }
    if (s % 24 === 0 && s > 75 && s < theme.length - 30 && abs(curve(s)) > 0.0051) {
      let dir = Math.sign(curve(s));
      chevron(b, s, -dir * (w + 1.04), dir);
    }
    if (tunnel) continue;
    for (let k of [-1, 1]) {
      if (bridge) {
        let j = ((s % 160) + 160) % 160,
          dist = (j - 80) / 80;
        let steel = night ? 0x40295c : theme.id === 2 ? 0x395665 : 0xb53625;
        if (j === 0) {
          b.beam(at(s, k * (w + 1), -9), at(s, k * (w + 1), 39), 1.263, steel, 0, 6, 0.77);
          b.beam(at(s, k * (w + 0.14), 0.5), at(s, k * (w + 0.14), 37.7), 0.17, theme.edge, 5, 5);
          if (k === 1)
            for (let h of [10, 23, 34]) b.beam(at(s, -w - 1, h), at(s, w + 1, h), 0.72, steel, 0, 5);
        }
        let h = 4 + dist * dist * 32,
          h2 = 4 + pow((j + 8 - 80) / 80, 2) * 32;
        b.beam(
          at(s, k * (w + 1), h),
          at(s + 8, k * (w + 1), h2),
          0.232,
          night ? 0xf726b2 : steel,
          night ? 5 : 0,
          5
        );
        b.beam(at(s, k * (w + 1), 0.1), at(s, k * (w + 1), h), 0.092, steel, 0, 4);
      } else if (a === 'alpine' || a === 'lava') {
        alpine(b, s, k, rand, a === 'lava');
        if (a === 'lava') {
          b.beam(at(s, k * 12, -0.15), at(s + 8, k * 12, -0.15), 0.72, 0xff4711, 5, 5);
        }
      } else if (desert) {
        if (s % 24 === 0 && (k < 0 || s > 96)) {
          let radius = 11 + rand() * 14,
            u = at(s, k * (w + 6 + radius * 1.44 + rand() * 9), -11);
          if (clearLot(u, radius * 1.22)) mesa(b, ...u, radius, 14 + rand() * 37, rand);
        }
        if (s % 56 === 0) {
          let x = k * (w + 2.6 + rand() * 4);
          b.beam(at(s, x, -0.5), at(s, x, 4.5), 0.27, 0x416243);
          for (let o of [-1, 1]) {
            b.beam(at(s, x, 1.2), at(s, x + o * 0.91, 2), 0.18, 0x3e6543);
            b.beam(at(s, x + o * 0.91, 2), at(s, x + o * 0.91, 3.2 + o * 0.42), 0.18, 0x3e6543);
          }
        }
      } else if (city && s % 24 === 0 && (s > 96 || k === -1) &&
          !(theme.index === 1 && k > 0 && s >= 120 && s <= 296)) {
        let x = k * (w + 22 + rand() * 15);
        let p = at(s, x, -3);
        if (clearLot(p, 19)) tower(b, ...p, 9 + rand() * 16, 19 + rand() * 65, 10 + rand() * 13, rand);
        let q = at(s, k * (w + 69 + rand() * 14), -13);
        if (clearLot(q, 23)) tower(b, ...q, 17 + rand() * 16, 29 + rand() * 87, 21, rand);
      } else if (!city && !night && k < 0 && s % 32 === 0 && s >= 8) {
        if (s < 290 && clearLot(at(s, -w - 19, -4), 17))
          tower(b, ...at(s, -w - 19, -4), 21, 15 + rand() * 32, 29, rand);
        else if (clearLot(at(s, -w - 34, -12), 26))
          mesa(b, ...at(s, -w - 34, -12), 14 + rand() * 7, 19 + rand() * 23, rand);
      }
      if (
        !bridge &&
        !desert &&
        theme.zone !== 0 &&
        theme.zone !== 2 &&
        theme.zone !== 6 &&
        (s % 24 === 0 || s === 16) &&
        s >= 0 &&
        (!city || s % 48 === 0)
      ) {
        const height = s <= 24 ? 6.3 + rand() * 1.6 : 7 + rand() * 7;
        if (!(k === 1 && s === 16) && !(s === 0 && k === -1))
          palm(
            b,
            shade,
            ...at(s, k * (w + 1.6 + rand() * 1.8), -0.35),
            height,
            rand,
            k === 1,
            s < 64 ? 1 : 0
          );
      }
      if (
        theme.zone !== 0 &&
        theme.zone !== 6 &&
        !bridge &&
        s % 16 === 0 &&
        s >= 64 &&
        (k < 0 || city || desert)
      ) {
        for (let i = 0; i < 4; i++) {
          let d = s + i * 4,
            r = rand() * 0.67 + 0.26,
            u = k * (w + 2 + rand() * 5);
          if (desert) {
            b.beam(at(d, u, -0.53), at(d, u, 0.04 + r), r * 1.42, 0x954428, 0, 5, r * 0.49);
            b.beam(at(d, u, 0.05 + r), at(d, u, 0.29 + r), r * 0.52, 0xc17043, 0, 5, 0.02);
          } else if (a === 'coast') {
            if (i%2===0) fir(b,at(d,u,-.75),2.3+r*2.67,false,theme.seed+d*41+k);
          } else if (!city && a!=='alpine') {
            for (let h = 0; h < 3; h++)
              b.beam(
                at(d, u, -0.54 + 0.48 * h),
                at(d, u, 1.1 + r + h * 0.46),
                1.38 * r,
                [0x153235, 0x1d4442, 0x315744][h],
                0,
                6,
                0.04
              );
          }
        }
      }
      if(city && s%16===0) {
        // Pavement, curb and shopfronts separate the street from distant towers.
        const p=(ds,x,y)=>at(s+ds,k*(w+x),y);
        b.face(p(0,.56,.12),p(16,.56,.12),p(16,9.4,.12),p(0,9.4,.12),0x363549);
        if(clearLot(p(8,13,0),7) && !(theme.index===1 && k>0 && s>=144 && s<320)) {
          const sign=(s/16+k*2+theme.index)%3===0?0xff5685:0x30ddea;
          const h=3.8+1.3*abs(sin(s));
          b.face(p(0,10,.1),p(16,10,.1),p(16,10,h),p(0,10,h),0x33384a,7,16,4);
          b.face(p(0,9.9,h-.34),p(16,9.9,h-.34),p(16,9.9,h),p(0,9.9,h),sign,5);
          b.face(p(0,9.9,h),p(16,9.9,h),p(16,14,h),p(0,14,h),0x252e43);
          for(let j=0;j<16;j+=4) b.beam(p(j,9.82,0),p(j,9.82,h),.18,0x202135,0,4);
        }
      }
      if (s % 40 === 0 && s >= 40) {
        let post = k * (w + 0.62),
          lamp = k * (w - 2);
        b.beam(at(s, post, -0.12), at(s, post, 7.3), 0.114, 0x333542, 0, 5, 0.069);
        b.beam(at(s, post, 7.2), at(s, lamp, 7.8), 0.076, 0x48465a, 0, 5);
        b.beam(at(s, lamp, 7.77), at(s, lamp - k * 0.97, 7.77), 0.113, theme.edge, 5);
        if (!dark && k === 1)
          shade.face(
            at(s, post, 0.028),
            at(s + 0.24, post, 0.028),
            at(s - 9, w - 8, 0.029),
            at(s - 9.26, w - 8, 0.029),
            0x100f22,
            9
          );
      }
      if (s % 80 === 0 && s > 60 && !bridge) {
        let u = k * (w + 0.89);
        b.beam(at(s, u, 0.4), at(s, u, 5.27), 0.063, carbon);
        b.face(
          at(s, u, 5.25),
          at(s + 1.6, u, 5.25),
          at(s + 1.6, u, 1.59),
          at(s, u, 1.11),
          theme.accent,
          5
        );
        for (let j = 0; j < 3; j++)
          b.beam(
            at(s + 0.08, u - k * 0.013, 3.4 - j * 0.42),
            at(s + 1.5, u - k * 0.013, 3.77 - j * 0.42),
            0.105,
            0xffffff,
            5,
            4
          );
      }
    }
    if (s > 150 && s % 480 === 0 && !bridge) {
      for (let k of [-1, 1]) b.beam(at(s, k * (w + 0.2), 0), at(s, k * (w + 0.2), 7.8), 0.235, trim);
      b.beam(at(s, -w - 0.35, 5.7), at(s, w + 0.35, 5.7), 0.165, theme.edge, 5);
      b.label(
        at(s, -6, 7.74),
        at(s, 6, 7.74),
        at(s, 6, 5.8),
        at(s, -6, 5.8),
        s % 960 === 0 ? (theme.zone === 0 ? 4 : theme.zone === 6 ? 7 : 5 + theme.id) : 1
      );
    }
  }

  for (let pad of pads) if (pad.s >= start && pad.s < end) buildPad(b, pad);
  return { mesh: b.upload(), shade: shade.upload() };
}
