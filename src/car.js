// Original mid-engined coupe, with separate wheels and three aero packages.
const rubber = 0x101116,
  carbon = 0x171b23,
  trim = 0x303746,
  body = 0xffffff,
  chrome = 0xc1cedb,
  windowGlass = 0x142135,
  led = 0xff1022,
  ice = 0xb7eeff;
const paints = [
  0xff4a0b, 0xabfb14, 0x00b9ff, 0xfe1640, 0xb158ff, 0xecf4ff, 0x303440, 0x09ffdf, 0xffbf05, 0x0da151,
  0xa7acbb, 0xae582e, 0x153376, 0xff2c9a,
].map(rgb);
const fleet = [
  { name: 'STRADA', code: 'V12', speed: 306, accel: 16.2, grip: 1, def: 0 },
  { name: 'VECTOR', code: 'RS', speed: 292, accel: 19.1, grip: 1.17, def: 2 },
  { name: 'FALCON', code: 'GT', speed: 322, accel: 14.8, grip: 0.91, def: 1 },
];

// The first three cars carry over. Slots 4–29 are the showcase and the roster.
// Fields are model, trim, class, km/h, launch, handling, paint, body family and price in CR.
const collection = [
  ['CHRONOS', 'V16 EVO', 'Hyper', 382, 15.745, 96, 1, 2, 79000],
  ['KRONOS', 'V16', 'Hyper', 370, 18.7, 94, 1, 0, 61000],
  ['TEMPEST', 'RS', 'GT', 314, 18.4, 97, 7, 1, 14500],
  ['VORTEX', 'EV', 'Hyper', 350, 22, 88, 2, 1, 36000],
  ['PHANTOM', 'GT', 'Hyper', 353, 17.1, 93, 6, 0, 42500],
  ['APEX', 'STRADA', 'GT', 328, 18.7, 90, 3, 0, 19200],
  ['VALKYRIE', 'GT-R', 'Hyper', 363, 19.8, 92, 8, 2, 54500],
  ['NEBULA', 'R', 'Hyper', 344, 18.1, 95, 4, 1, 29500],
  ['IGNIS', 'V12', 'Hyper', 359, 16.9, 89, 0, 0, 37600],
  ['SOLARIS', 'CONCEPT', 'GT', 333, 17.5, 93, 5, 1, 22300],
  ['ZENITH', 'RS', 'Hyper', 356, 19.9, 96, 9, 2, 47200],
  ['CYPHER', 'EV', 'Hyper', 348, 23, 89, 10, 1, 33500],
  ['BLITZ', 'GT', 'Drift', 318, 20.4, 99, 8, 2, 11500],
  ['TALON', 'V8', 'Hyper', 339, 18.1, 91, 2, 0, 25200],
  ['TITAN', 'X', 'Hyper', 365, 15.7, 85, 11, 0, 41000],
  ['CHRONO', 'LM', 'GT', 342, 19, 94, 7, 2, 32800],
  ['RAPTOR', 'GT', 'Hyper', 346, 18.8, 93, 0, 2, 35100],
  ['AURA', 'HYBRID', 'GT', 332, 20.1, 97, 7, 1, 28200],
  ['SPECTRE', 'RS', 'Hyper', 355, 19.2, 95, 5, 0, 44200],
  ['VENOM', 'X', 'Hyper', 375, 17.7, 92, 6, 2, 62100],
  ['HELIOS', 'GT', 'Hyper', 359, 17, 94, 8, 0, 48000],
  ['AERO-X', '', 'Hyper', 368, 18.2, 96, 5, 1, 56000],
  ['STORM', 'V10', 'Hyper', 367, 18.8, 90, 12, 0, 49300],
  ['COSMOS', 'LM', 'Prototype', 386, 20, 97, 13, 2, 92500],
  ['HORIZON', 'V12', 'Hyper', 379, 18.1, 93, 11, 1, 70500],
  ['OVERDRIVE', 'X-1', 'Hyper', 398, 21, 98, 1, 2, 118000],
];
fleet.forEach((v, i) =>
  Object.assign(v, {
    kind: ['GT', 'Drift', 'GT'][i],
    price: [0, 4500, 7800][i],
    family: i,
    photo: -1,
    origin: i,
  })
);
for (const [j, [name, code, kind, speed, accel, handling, def, family, price]] of collection.entries())
  fleet.push({
    name,
    code,
    kind,
    speed,
    accel,
    grip: handling / 82,
    def,
    family,
    price,
    photo: j - 1,
    origin: j + 3,
  });
for (let j = 0; j < 21; j++) {
  let origin = [0, 1, 2, 5, 6, 8, 15, 12, 7, 10, 16, 9, 14, 19, 20, 22, 18, 23, 24, 25, 3][j],
    base = fleet[origin];
  const type = j % 3;
  fleet.push({
    ...base,
    code: base.code + [' R', ' S', ' LM'][type],
    edition: ['Track', 'Street', 'Works'][type],
    family: (base.family + 1 + (type % 2)) % 3,
    def: (base.def + 4 + (j % 5)) % paints.length,
    kind: type === 2 ? 'Prototype' : base.kind,
    speed: base.speed + [15, 6, 21][type],
    grip: min(100 / 82, base.grip + [0.04, 0.065, -0.018][type]),
    accel: base.accel + [0.52, 1.88, 0.14][type],
    price: base.price + 8700 + j * 530,
  });
}
const carTitle = (i) => (fleet[i].name + ' ' + fleet[i].code).trim();
const kitNames = ['Factory', 'Circuit', 'Aeroblade'],
  tuneNames = ['Balanced', 'Launch', 'Velocity', 'Grip'];
function performanceSpec(id, tune) {
  const base = fleet[id];
  return {
    ...base,
    speed: base.speed + [0, -7, 10, -4][tune],
    grip: min(100 / 82, base.grip + [0, 0, -0.045, 0.075][tune]),
    accel: base.accel * [1, 1.14, 0.94, 1.02][tune],
  };
}
function coachwork(b, glow, id, kit) {
  if (id <= 2 && !kit) return;
  const v = fleet[id],
    silhouette = v.origin % 6,
    accent = [0xc3ff12, 0x17ecff, 0xff5035, 0xfcc246, 0xff42aa, 0xf6faff][silhouette];
  const roof = [0.76, 1.23, 0.91, 0.71, 1.18, 0.83][silhouette],
    width = [1.06, 0.985, 1.018, 1.085, 0.97, 1.042][silhouette];
  const extended = v.kind === 'Prototype' || id === 3 || id === 9 || id === 18;
  // Add aerodynamic appendages before warping the roof line, haunches, nose and diffuser.
  const touring = v.kind === 'GT' || v.kind === 'Drift';
  const electric = v.code.includes('EV') || id === 24;
  if (extended) {
    for (let k of [-1, 1]) {
      b.box(k * 0.989, 0.164, -1.928, 0.275, 0.065, 1.2, carbon, 3);
      b.box(k * 1.101, 0.22, -1.912, 0.047, 0.161, 1.18, carbon, 3);
      b.box(k * 1.111, 0.3, -1.912, 0.044, 0.021, 1.17, accent, 5);
      b.beam([k * 0.055, 1.228, 0.38], [k * 0.73, 1.003, 1.678], 0.047, carbon, 3);
      b.box(k * 0.956, 0.211, 1.97, 0.34, 0.16, 0.86, carbon, 3);
      b.box(k * 0.967, 0.272, 1.989, 0.316, 0.033, 0.876, accent, 5);
      b.face(
        [k * 0.31, 0.82, 1.03],
        [k * 0.79, 0.92, 1.15],
        [k * 0.93, 1.17, 2.154],
        [k * 0.75, 1.15, 2.154],
        body,
        1
      );
    }
    b.box(0, 1.279, 0.275, 0.361, 0.13, 0.677, carbon, 3);
    b.box(0, 1.29, -0.071, 0.29, 0.07, 0.024, trim, 12);
  }
  if (touring) {
    b.box(0, 0.833, 2.222, 2.016, 0.081, 0.243, body, 1);
    for (let k of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        let x = k * (0.56 + j * 0.255);
        b.beam([x, 0.622, 2.355], [x, 0.622, 2.426], 0.114, carbon, 3, 20);
        b.beam([x, 0.622, 2.426], [x, 0.622, 2.441], 0.084, led, 5, 20);
        b.beam([x, 0.622, 2.441], [x, 0.622, 2.448], 0.048, 0x390f16, 3, 20);
      }
    }
  }
  if (electric) {
    b.box(0, 0.661, 2.41, 1.93, 0.167, 0.048, 0x070914, 3);
    b.box(0, 0.695, 2.44, 1.899, 0.044, 0.02, 0xff1933, 5);
    b.box(0, 0.64, 2.447, 1.658, 0.012, 0.018, 0xff907f, 5);
    for (let k of [-1, 1]) {
      b.box(k * 0.713, 0.335, 2.464, 0.564, 0.242, 0.069, carbon, 12);
      b.box(k * 0.713, 0.268, 2.504, 0.473, 0.02, 0.029, 0x16edff, 5);
    }
  }
  if (extended || kit === 2) {
    b.box(0, 1.228, 2.19, 2.28, 0.048, 0.352, carbon, 3);
    b.box(0, 1.25, 2.36, 2.28, 0.031, 0.034, accent, 5);
    for (let side of [-1, 1]) {
      b.beam([side * 0.52, 0.81, 1.94], [side * 0.52, 1.22, 2.17], 0.037, carbon, 3);
      b.box(side * 1.114, 1.238, 2.16, 0.041, 0.267, 0.46, carbon, 3);
      b.box(side * 1.116, 1.352, 2.17, 0.055, 0.034, 0.47, accent, 5);
    }
  }
  if (kit === 1 || v.edition) {
    for (let side of [-1, 1]) {
      b.box(side * 1.067, 0.15, 0, 0.17, 0.096, 2.17, carbon, 3);
      b.box(side * 1.15, 0.16, 0, 0.027, 0.029, 2.19, accent, 5);
      for (let j = 0; j < 3; j++)
        b.box(side * (0.52 + j * 0.166), 0.153, 2.36, 0.029, 0.179, 0.39, accent, 3);
      b.box(side * 0.963, 0.26, -2.388, 0.28, 0.048, 0.33, carbon, 3);
    }
  }
  if (extended) b.tri([0, 0.864, 1.97], [0, 1.24, 0.48], [0, 1.36, 1.66], carbon, 3);
  for (let k of [-1, 1]) {
    const n = 2 + (id % 4);
    if (touring || electric) {
    } else if (id % 3 === 1 || kit === 1) {
      b.box(k * 0.61, 0.654, 2.433, 0.84, 0.04, 0.019, led, 5);
      glow.box(k * 0.61, 0.654, 2.451, 0.837, 0.02, 0.01, 0x941111, 5);
    } else
      for (let j = 0; j < n; j++) {
        const x = k * (0.56 + j * 0.084);
        b.beam([x, 0.55, 2.422], [x + k * 0.07, 0.71, 2.401], 0.016, id % 2 ? led : 0xff390d, 5);
      }
    b.box(k * 0.813, 0.156, 2.47, 0.415, 0.028, 0.037, accent, 3);
  }
  for (let mesh of [b, glow])
    for (let j = 0; j < mesh.a.length; j += 12) {
      const x = mesh.a[j],
        y = mesh.a[j + 1],
        z = mesh.a[j + 2];
      mesh.a[j] =
        x *
        lerp(1, width, clamp((y - 0.27) * 2.25)) *
        (1 -
          (extended ? 0.235 : electric ? 0.085 : 0.015) *
            clamp((y - 0.85) * 3.3) *
            clamp(1.89 - abs(z)));
      if (touring) mesh.a[j] *= 1 + 0.037 * clamp(abs(z) - 0.3);
      mesh.a[j + 1] =
        y + (roof - 1) * max(0, y - 0.69) + 0.09 * sin(id * 1.7) * max(0, -z - 1.76) * clamp(y - 0.19);
      mesh.a[j + 2] =
        z +
        (touring ? 0.23 : extended ? -0.26 : 0) * clamp((y - 0.75) * 2.1) * clamp(1.82 - abs(z)) +
        max(0, y - 0.72) * sin(id * 2) * 0.31 +
        max(0, abs(z) - 1.96) * cos(id) * 0.21 * Math.sign(z);
    }
}

const wheelZ = [-1.485, 1.465];
function wheelMesh(level, sideOnly = 0) {
  let b = new Model(),
    n = level ? 16 : 40;
  function ring(x, r, x1, r1, c, m = 0) {
    function pt(i, t, sz) {
      return [t, 0.395 + sz * cos((i * TAU) / n), sz * sin((i * TAU) / n)];
    }
    for (let i = 0; i < n; i++)
      b.face(pt(i, x, r), pt(i + 1, x, r), pt(i + 1, x1, r1), pt(i, x1, r1), c, m);
  }
  for (let side of [-1, 1]) {
    if (sideOnly && side !== sideOnly) continue;
    const x = (q) => side * (0.941 + q);
    ring(x(-0.17), 0.35, x(-0.135), 0.393, rubber);
    ring(x(-0.135), 0.393, x(0.099), 0.393, 0x16171d);
    ring(x(0.099), 0.393, x(0.149), 0.374, 0x1d1e23);
    ring(x(0.149), 0.374, x(0.156), 0.308, rubber);
    ring(x(0.156), 0.308, x(0.159), 0.295, 0x656875, 3);
    ring(x(0.159), 0.295, x(0.1), 0.29, carbon);
    ring(x(0.1), 0.29, x(0.1), 0, 0x111319);
    ring(x(0.107), 0.244, x(0.107), 0, 0x53545a, 3);
    if (!level) {
      ring(x(0.157), 0.36, x(0.157), 0.352, 0x24252a);
      ring(x(0.162), 0.306, x(0.162), 0.302, chrome, 3);
      ring(x(0.11), 0.215, x(0.11), 0.213, 0xa7a9ab, 3);
      for (let i = 0; i < 40; i++) {
        let a = (i * TAU) / 40;
        b.box(x(0.11), 0.395 + 0.195 * cos(a), 0.195 * sin(a), 0.006, 0.015, 0.015, rubber);
      }
    }
    for (let i = 0; i < 10; i++) {
      let a = (i * TAU) / 10;
      function pt(r, d, dx = 0.165) {
        return [x(dx), 0.395 + r * cos(a + d), r * sin(a + d)];
      }
      b.face(pt(0.049, -0.26), pt(0.049, 0.22), pt(0.3, 0.25), pt(0.3, 0.045), 0x525969, 3);
      b.face(
        pt(0.08, -0.22, 0.17),
        pt(0.27, 0.05, 0.17),
        pt(0.29, 0.085, 0.17),
        pt(0.08, -0.07, 0.17),
        chrome,
        3
      );
      if (!level) b.face(pt(0.15, 0.2), pt(0.18, 0.15), pt(0.295, 0.47), pt(0.295, 0.52), 0x787e86, 3);
    }
    ring(x(0.168), 0.072, x(0.168), 0, trim, 3);
    ring(x(0.171), 0.036, x(0.171), 0, 0xffad22, 5);
  }
  return b.upload();
}
function makeCar(id, kit = 0, damageSide = 0) {
  let variant = fleet[id].family,
    simple = false;
  const b = new Model(),
    glow = new Model(),
    blade = variant === 2,
    rs = variant === 1;
  const shape = [
    [-2.39, 0.843, 0.485, 0.448],
    [-2.26, 1.008, 0.573, 0.495],
    [-1.97, 1.074, 0.742, 0.577],
    [-1.57, 1.092, 0.83, 0.64],
    [-1.29, 1.071, 0.819, 0.68],
    [-0.97, 1.027, 0.733, 0.712],
    [-0.44, 0.992, 0.701, 0.733],
    [0.15, 0.978, 0.72, 0.756],
    [0.72, 1.02, 0.816, 0.795],
    [1.11, 1.081, 0.89, 0.836],
    [1.5, 1.117, 0.931, 0.837],
    [1.93, 1.099, 0.894, 0.807],
    [2.21, 1.055, 0.852, 0.791],
    [2.33, 1.001, 0.808, 0.756],
  ];
  function profile(z) {
    let i = 1;
    while (i < shape.length - 1 && shape[i][0] < z) i++;
    let a = shape[i - 1],
      d = shape[i],
      t = clamp((z - a[0]) / (d[0] - a[0]));
    return [1, 2, 3].map((k) => lerp(a[k], d[k], t));
  }
  let zs = shape.map((s) => s[0]);
  for (let axle of wheelZ) for (let i = 0; i <= 18; i++) zs.push(axle + 0.443 * cos((PI * i) / 18));
  zs.sort((a, b) => a - b);
  for (let sign of [-1, 1]) {
    const pt = (x, y, z) => [x * sign, y, z];
    function bodyLine(z) {
      let [w, h, k] = profile(z),
        ax = min(...wheelZ.map((q) => abs(z - q))),
        t = ax < 0.444 ? 0.391 + sqrt(max(0, 0.443 ** 2 - ax * ax)) : 0.171;
      const top = max(t + 0.022, h - 0.085);
      return [
        pt(0, k, z),
        pt(w * 0.52, k + 0.008, z),
        pt(w * 0.72, lerp(k, h, 0.77) + 0.008, z),
        pt(w * 0.88, max(h, top + 0.02), z),
        pt(w * 0.972, max(h - 0.027, top + 0.012), z),
        pt(w, top, z),
        pt(w - 0.023, lerp(top, t, 0.38), z),
        pt(w - 0.05, lerp(top, t, 0.81), z),
        pt(w - (ax < 0.444 ? 0 : 0.072), t, z),
      ];
    }
    let grid = zs.map(bodyLine);
    const normal = (i, j) => {
      const a = grid[i],
        n = norm(
          cross(
            sub(grid[min(zs.length - 1, i + 1)][j], grid[max(0, i - 1)][j]),
            sub(a[min(8, j + 1)], a[max(0, j - 1)])
          )
        );
      return mul(n, sign);
    };
    let norms = grid.map((a, i) => a.map((p, j) => normal(i, j)));
    for (let i = 0; i < zs.length - 1; i++) {
      let q = grid[i],
        v = grid[i + 1],
        n = norms[i],
        m = norms[i + 1];
      for (let j = 0; j < 8; j++) {
        if ((id === 3 || fleet[id].kind === 'Prototype' || kit === 1) && j === 0 && zs[i] < -1.01)
          b.face(q[j], q[j + 1], v[j + 1], v[j], carbon, 3);
        else if ((fleet[id].edition || kit === 1) && j === 6)
          b.face(q[j], q[j + 1], v[j + 1], v[j], carbon, 3);
        else if (j === 5 || j === 7) b.face(q[j], q[j + 1], v[j + 1], v[j], body, 1);
        else b.smooth(q[j], q[j + 1], v[j + 1], v[j], n[j], n[j + 1], m[j + 1], m[j], body, 1);
      }
      b.face(q[8], v[8], add(v[8], [-sign * 0.29, 0, 0]), add(q[8], [-sign * 0.29, 0, 0]), carbon);
    }
    for (let z of wheelZ) {
      b.box(0.966 * sign, 0.4, z + 0.16, 0.115, 0.253, 0.09, 0xff3214, 14);
      if (!simple)
        for (let i = 0; i < 24; i++) {
          let a = (PI * i) / 24,
            d = (PI * (i + 1)) / 24;
          const edge = (angle, r) =>
            pt(profile(z + r * cos(angle))[0] + 0.002, 0.394 + sin(angle) * r, z + r * cos(angle));
          b.face(edge(a, 0.43), edge(a, 0.446), edge(d, 0.446), edge(d, 0.43), trim, 3);
        }
    }
    // Carbon side sill and recessed side air intake.
    b.face(
      pt(1.032, 0.215, -1.054),
      pt(1.088, 0.155, -1.055),
      pt(1.117, 0.135, 1.028),
      pt(1.071, 0.26, 1.043),
      carbon,
      3
    );
    b.face(
      pt(1.088, 0.155, -1.055),
      pt(1.088, 0.13, -1.055),
      pt(1.117, 0.117, 1.028),
      pt(1.117, 0.155, 1.028),
      trim,
      3
    );
    b.face(
      pt(0.984, 0.315, 0.041),
      pt(1.05, 0.623, 0.952),
      pt(1.056, 0.252, 1.017),
      pt(1.009, 0.218, 0.407),
      0x0a0e16
    );
    b.tri(pt(1.065, 0.615, 0.978), pt(1.064, 0.257, 1.007), pt(1.093, 0.24, 0.832), body, 1);
    b.tri(
      pt(0.986, 0.321, 0.047),
      pt(0.995, 0.37, -0.815),
      pt(1.052, 0.634, 0.92),
      [0.84, 0.84, 0.84],
      1
    );
    b.beam(pt(0.993, 0.613, 0.355), pt(1.006, 0.624, 0.538), 0.013, trim, 3);
    // A pillars, side glass, roof rails and flying buttresses.
    const A = pt(0.856, 0.742, -1.047),
      B = pt(0.634, 1.204, -0.225),
      D = pt(0.737, 1.156, 0.505),
      E = pt(0.907, 0.854, 1.312);
    const L = pt(0.846, 0.773, -0.902),
      M = pt(0.654, 1.162, -0.174),
      N = pt(0.739, 1.114, 0.417),
      P = pt(0.852, 0.899, 0.878),
      Q = pt(0.883, 0.8, 0.62);
    b.face(A, B, M, L, body, 1);
    b.face(B, D, N, M, body, 1);
    b.smooth(L, M, N, Q,
      norm([sign, .40, -.26]), norm([sign, .65, -.23]),
      norm([sign, .61, .13]), norm([sign, .38, .12]), windowGlass, 2);
    b.beam(M, N, .012, 0x697680, 3, 4);
    b.tri(N, P, Q, windowGlass, 2);
    b.face(D, E, P, N, body, 1);
    b.tri(P, E, Q, body, 1);
    b.face(A, L, Q, pt(0.886, 0.732, 0.687), body, 1);
    b.face(pt(0.886, 0.732, 0.687), Q, E, pt(0.988, 0.83, 1.126), body, 1);
    b.beam(L, Q, 0.016, carbon);
    b.beam(N, pt(0.872, 0.797, 0.444), 0.016, carbon);
    b.face(pt(0, 1.254, -0.24), B, A, pt(0, 0.717, -1.14), windowGlass, 2);
    // A shallow crown catches a moving ribbon of light across the roof.
    const roofN = (side, back) => norm([sign * side, 1, back]);
    b.smooth(pt(0, 1.254, -0.24), B, D, pt(0, 1.234, 0.51),
      roofN(0, -.085), roofN(.23, -.085), roofN(.29, .15), roofN(0, .15),
      rs ? carbon : body, rs ? 3 : 1);
    b.face(pt(0, 1.235, 0.508), D, pt(0.733, 0.866, 1.62), pt(0, 0.866, 1.62), windowGlass, 2);
    b.face(D, E, pt(0.883, 0.91, 1.688), pt(0.733, 0.866, 1.62), body, 1);
    b.beam(pt(0.655, 1.177, 0.523), pt(0.74, 0.855, 1.71), 0.032, carbon, 3);
    b.beam(pt(0.881, 0.789, -0.647), pt(1.083, 0.886, -0.684), 0.026, carbon);
    b.box(sign * 1.115, 0.904, -0.68, 0.227, 0.092, 0.126, body, 1);
    b.box(sign * 1.116, 0.896, -0.611, 0.199, 0.066, 0.015, windowGlass, 2);
    // Recessed headlights and front ducts.
    let head = [
      pt(0.508, 0.535, -2.284),
      pt(0.952, 0.635, -2.165),
      pt(1.021, 0.769, -1.912),
      pt(0.721, 0.67, -1.996),
    ];
    b.face(...head, carbon);
    b.beam(head[0], head[1], 0.021, ice, 5);
    b.beam(head[1], head[2], 0.018, ice, 5);
    b.beam(add(head[0], [0, 0.039, 0.044]), add(head[1], [0, 0.043, 0.04]), 0.01, ice, 5);
    b.face(
      pt(0.545, 0.195, -2.431),
      pt(0.989, 0.174, -2.272),
      pt(0.976, 0.469, -2.277),
      pt(0.459, 0.409, -2.428),
      carbon,
      12
    );
    b.beam(pt(0.552, 0.158, -2.419), pt(0.443, 0.445, -2.417), 0.044, body, 1);
    b.tri(pt(0.184, 0.619, -1.768), pt(0.33, 0.669, -1.495), pt(0.43, 0.706, -1.199), carbon);
    // Tail housing, slim wraparound LED bars and haunch bevel.
    const U = pt(0, 0.743, 2.359),
      T = pt(0.919, 0.787, 2.351),
      J = pt(1.027, 0.69, 2.31),
      K = pt(0.981, 0.553, 2.33),
      O = pt(0, 0.562, 2.381);
    b.face(U, T, K, O, 0x0c0e16);
    b.tri(T, J, K, carbon);
    b.face(J, pt(1.097, 0.761, 1.99), pt(1.083, 0.603, 2.023), K, carbon);
    b.face(U, T, pt(0.992, 0.815, 2.306), pt(0, 0.804, 2.321), body, 1);
    b.beam(pt(0.98, 0.73, 2.34), pt(1.105, 0.78, 1.974), 0.018, led, 5);
    for (let j = 0; j < (rs ? 1 : 2); j++) {
      let y = 0.701 - j * 0.059;
      let s = pt(0.169 + 0.096 * j, y, 2.393),
        e = pt(0.822, y + 0.029, 2.386),
        f = pt(0.978 - 0.068 * j, y + 0.021, 2.36);
      if (!blade) {
        b.beam(s, e, rs ? 0.028 : 0.017, led, 5, 6);
        b.beam(e, f, rs ? 0.027 : 0.017, led, 5, 6);
        b.beam(add(s, [0, 0.004, 0.014]), add(e, [0, 0.004, 0.014]), 0.006, 0xff9a81, 5);
      } else
        for (let i = 0; i < 4; i++)
          b.beam(
            pt(0.34 + i * 0.162, y - 0.013, 2.395),
            pt(0.428 + i * 0.162, y + 0.035, 2.395),
            0.023,
            led,
            5
          );
    }
    glow.face(
      pt(0.06, 0.832, 2.43),
      pt(1.14, 0.849, 2.43),
      pt(1.14, 0.538, 2.43),
      pt(0.06, 0.516, 2.43),
      0xff0918,
      10
    );
    b.face(K, O, pt(0, 0.466, 2.404), pt(1.011, 0.435, 2.337), body, 1);
    b.face(
      pt(1.011, 0.435, 2.337),
      pt(0.908, 0.218, 2.328),
      pt(0.283, 0.21, 2.42),
      pt(0.34, 0.464, 2.413),
      carbon,
      12,
      0.67,
      0.26
    );
    b.face(
      pt(1.011, 0.437, 2.337),
      pt(0.908, 0.218, 2.328),
      pt(1.027, 0.16, 2.233),
      pt(1.075, 0.493, 2.1),
      body,
      1
    );
    b.face(
      pt(1.009, 0.493, 2.376),
      pt(0.897, 0.488, 2.39),
      pt(0.873, 0.18, 2.4),
      pt(0.959, 0.18, 2.4),
      body,
      1
    );
    b.beam(pt(1.006, 0.497, 2.333), pt(0.948, 0.178, 2.388), 0.047, body, 1);
    b.beam(pt(0.951, 0.18, 2.38), pt(0.748, 0.117, 2.425), 0.044, carbon, 3);
    b.beam(pt(0.345, 0.48, 2.41), pt(0.52, 0.126, 2.412), 0.034, trim, 3);
    for (let j = 0; j < 2; j++) {
      let x = (0.606 + j * 0.195) * sign;
      b.beam([x, 0.347, 2.35], [x, 0.347, 2.469], 0.094, chrome, 3, 14, 0.086);
      b.beam([x, 0.347, 2.47], [x, 0.347, 2.451], 0.072, rubber, 0, 14, 0.005);
      b.box(x, 0.347, 2.449, 0.085, 0.085, 0.002, 0x030409);
    }
    if (!rs) {
      const h = blade ? 1.168 : 1.013;
      b.face(
        pt(0.581, 0.808, 1.77),
        pt(0.581, 0.806, 2.109),
        pt(0.581, h, 2.236),
        pt(0.581, h, 2.09),
        carbon
      );
      b.face(
        pt(0.586, 0.808, 1.77),
        pt(0.586, 0.806, 2.109),
        pt(0.586, h, 2.236),
        pt(0.586, h, 2.09),
        carbon
      );
      b.beam(pt(0.583, 0.833, 1.81), pt(0.583, h, 2.08), 0.023, trim, 3);
      b.face(
        pt(1.084, h - 0.069, 2.026),
        pt(1.084, h - 0.057, 2.354),
        pt(1.084, h + 0.108, 2.367),
        pt(1.084, h + 0.061, 2.021),
        carbon,
        3
      );
      b.beam(pt(1.084, h + 0.061, 2.021), pt(1.084, h + 0.108, 2.367), 0.012, body, 1);
    }
  }
  if (!rs) {
    let h = blade ? 1.168 : 1.013;
    b.box(0, h, 2.17, 2.173, 0.047, 0.289, carbon, 3);
    b.box(0, h + 0.027, 2.315, 2.159, 0.021, 0.026, trim, 3);
  } else {
    b.box(0, 0.841, 2.235, 1.941, 0.052, 0.125, carbon, 3);
    b.box(0, 0.702, 2.395, 0.362, 0.032, 0.032, led, 5);
  }
  b.box(0, 0.365, 0.015, 1.751, 0.428, 4.46, carbon);
  b.box(0, 0.294, -2.346, 1.67, 0.345, 0.128, body, 1);
  b.box(0, 0.283, -2.413, 0.89, 0.231, 0.013, rubber, 12);
  b.box(0, 0.138, -2.293, 2.075, 0.066, 0.328, carbon, 3);
  b.box(0, 0.412, 2.287, 1.83, 0.294, 0.08, carbon);
  b.box(0, 0.201, 2.259, 1.938, 0.093, 0.289, carbon, 3);
  b.box(0, 0.358, 2.397, 0.786, 0.255, 0.055, 0x10121a);
  b.box(0, 0.378, 2.431, 0.513, 0.154, 0.022, trim, 3);
  b.label(
    [-0.239, 0.441, 2.444],
    [0.239, 0.441, 2.444],
    [0.239, 0.315, 2.444],
    [-0.239, 0.315, 2.444],
    0
  );
  for (let j = -3; j <= 3; j++) b.box(j * 0.15, 0.148, 2.29, 0.024, 0.15, 0.391, trim, 3);
  for (let j = 0; j < 3; j++)
    b.beam([-0.077 + j * 0.054, 0.614, 2.402], [-0.028 + j * 0.054, 0.701, 2.402], 0.012, chrome, 5);
  for (let j = 0; j < 6; j++) {
    let z = 0.7 + j * 0.166,
      y = 1.23 - (z - 0.51) * 0.33;
    b.box(0, y, z, 1.325 + j * 0.01, 0.027, 0.095, 0x141822, 3);
    b.box(0, y + .009, z + .048, 1.315 + j * .01, .008, .006, 0x526272, 3);
  }
  b.box(0, 0.835, 1.844, 1.293, 0.04, 0.271, carbon, 3);
  for (let j = 0; j < 4; j++) b.box(0, 0.86, 1.734 + j * 0.071, 1.217, 0.022, 0.044, trim);
  coachwork(b, glow, id, kit);
  if (damageSide) return damageBody(b, damageSide);
  return { body: b.upload(), glow: glow.upload() };
}
const vehicles = new Map();
function meshFor(car) {
  const kit = car.player ? (state === 'garage' ? garageKits[car.skin] : save.kits[car.skin]) : (car.kit || 0);
  const key = car.skin * 3 + kit;
  if (!vehicles.has(key)) {
    if (vehicles.size > 21) {
      const first = vehicles.keys().next().value;
      let m = vehicles.get(first);
      m.body.destroy();
      m.glow.destroy();
      vehicles.delete(first);
    }
    vehicles.set(key, makeCar(car.skin, kit));
  }
  return vehicles.get(key);
}
const wheels = wheelMesh(false),
  botWheels = wheelMesh(true);
let shadow = new Model();
shadow.face(
  [-1.79, 0.021, -3.16],
  [1.79, 0.021, -3.16],
  [1.79, 0.021, 3.16],
  [-1.79, 0.021, 3.16],
  0x03040a,
  6
);
shadow.upload();
let shadowSoft = new Model();
shadowSoft.face(
  [-2.47, 0.016, -3.5],
  [1.92, 0.016, -3.5],
  [1.92, 0.016, 3.98],
  [-2.47, 0.016, 3.98],
  0x090818,
  6
);
shadowSoft.upload();
function drawCar(car) {
  let { rot, pos, skin, paint, spin, steer, player } = car;
  // Place the light at the same interval as the posts or tunnel fixtures.
  const inside = area(car.s) === 'tunnel', span = inside ? 8 : 40;
  const station = round(localS(car.s) / span) * span;
  const lamp = at(station, inside ? 0 : clamp(car.x, -6.8, 6.8), inside ? 6.95 : 7.77);
  if (!inside && (station === 0 || station >= theme.length)) lamp[1] += 40;
  gl.uniform4f(uniforms.laneLight, ...lamp, inside ? 1 : 0);
  if (player && crash.shielded) gl.uniform1f(uniforms.shieldPulse, crash.pulse());
  meshFor(car).body.draw(pos, rot, paints[paint]);
  for (let j = 0; j < 2; j++) {
    let w = add(pos, dir(rot, [0, 0.395, wheelZ[j]]));
    let rim = matrix(rot, basis(0, -spin));
    let offset = dir(rim, [0, -0.395, 0]);
    (player ? wheels : botWheels).draw(add(w, offset), rim);
  }
  if (player && crash.shielded) gl.uniform1f(uniforms.shieldPulse, 0);
}
// Cast a soft, swept body silhouette away from the sun. Work in track space
// to keep the shadow on slopes and clip it against the kerbs at tight turns.
const sunShadows = new Model();
function castBodyShadows(cars) {
  if (theme.night || theme.zone === 6) return;
  for (const car of cars) {
    if (car.s - player.s > 110 || area(car.s) === 'tunnel') continue;
    const a = yawAt(car.s), light = theme.sun;
    const reach = min(4.8, .94 / max(.1, light[1]));
    const lateral = -dot(light, [cos(a), 0, sin(a)]) * reach;
    const along = -dot(light, [sin(a), 0, -cos(a)]) * reach;
    const length = Math.hypot(lateral, along);
    const dx = lateral / length, ds = along / length;
    const width = 1.08 * abs(ds) + 2.05 * abs(dx);
    const fade = 1 - clamp(car.height * .34);
    if (!fade) continue;
    const foot = (k, t) => {
      const distance = t * (length + 1.3) + car.height * .73;
      const wide = k * width * (1 - .38 * t);
      return at(car.s + ds * distance + dx * wide,
        clamp(car.x + dx * distance - ds * wide, -roadWidth, roadWidth), .028);
    };
    for (const [from,to] of [[0,.7],[.7,1]]) {
      const alpha = t => (t === 1 ? 0 : 1-.36*t)*fade;
      for (const [l,r] of [[-1,-.78],[-.78,.78],[.78,1]]) {
        const a=foot(l,from), b=foot(r,from), c=foot(r,to), d=foot(l,to);
        const ink=0x111024, left=abs(l)===1?0:1, right=abs(r)===1?0:1;
        const a0=left*alpha(from), a1=right*alpha(from), a2=right*alpha(to), a3=left*alpha(to);
        sunShadows.tri(a,b,c,ink,21,null,[0,a0,0,a1,0,a2]);
        sunShadows.tri(a,c,d,ink,21,null,[0,a0,0,a2,0,a3]);
      }
    }
  }
  if (sunShadows.a.length) sunShadows.upload(true).draw();
}
function drawShadow(car) {
  shadowSoft.draw(car.ground, car.floorRot, bodyWhite, 0.49 * (1 - clamp(car.height * 0.36)));
  shadow.draw(car.ground, car.floorRot, bodyWhite, 1 - clamp(car.height * 0.27));
}
const bodyWhite = [1, 1, 1];
const spill = new Model(),
  beams = new Model();
for (let k of [-1, 1]) {
  const q = (x, z) => [k * x, 0.041, z];
  spill.face(q(-0.71, 1.4), q(2.03, 1.4), q(2.03, 5.2), q(-0.71, 5.2), 0xf7110a, 10);
  beams.face(q(-0.9, -0.9), q(2.47, -0.9), q(4.59, -15), q(-1.66, -15), 0x79b7ff, 10);
}
spill.upload();
beams.upload();
