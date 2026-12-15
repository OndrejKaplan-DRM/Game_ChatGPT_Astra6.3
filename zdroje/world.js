// Z je sever–jih. Dva 32bitové sloupce na každé (x,z), výška 64.
const N = 160,
  H = 64,
  C = N * N,
  V = new Uint8Array(C * H),
  low = new Uint32Array(C),
  high = new Uint32Array(C),
  topY = new Uint8Array(C),
  sunY = new Int16Array(C),
  dirty = new Set();
const TAU = Math.PI * 2,
  { sin, cos, sqrt, floor, ceil, abs, min, max, round } = Math,
  clamp = (n, a, b) => min(b, max(a, n)),
  mix = (a, b, t) => a + (b - a) * t;
let seed = 991;
function rand() {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return (seed >>> 0) / 4294967296;
}
function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function noisy(x, z) {
  return (hash(x + z * 16381 + 13763) & 65535) / 65536;
}
function noise(x, z) {
  let a = floor(x),
    b = floor(z),
    u = x - a,
    v = z - b;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return mix(mix(noisy(a, b), noisy(a + 1, b), u), mix(noisy(a, b + 1), noisy(a + 1, b + 1), u), v);
}
const rgb = (h) => [h >> 16, (h >> 8) & 255, h & 255];
const colors = [
  0, 0x98c454, 0x965650, 0x71546b, 0x536178, 0xb7afac, 0x8c869d, 0x754545, 0x247566, 0x348e65, 0x6bb855,
  0xe6bc8b, 0xff9638, 0xffc64a, 0xff6945, 0xa18ece, 0x25736e, 0x55ffe0, 0xffe98a, 0x50ccee, 0x8a9e49,
  0x8a665b, 0xc96a6b, 0xff9764, 0x9a6da8, 0x8a76aa, 0x46516b, 0x759d72, 0x9ad951, 0xf5cace, 0x39435e,
  0xb78255,
].map(rgb);
function get(x, y, z) {
  return x < 0 || x >= N || z < 0 || z >= N || y < 0 || y >= 64 ? 0 : V[(x + N * z) * 64 + y];
}
function set(x, y, z, m) {
  if (x <= 0 || x >= N - 1 || z <= 0 || z >= N - 1 || y <= 0 || y >= 63) return;
  let i = x + z * N,
    bit = 1 << y,
    mask = y < 32 ? low : high;
  V[i * 64 + y] = m;
  if (m) {
    mask[i] |= bit;
    if (y + 1 > topY[i]) topY[i] = y + 1;
  } else {
    mask[i] &= ~bit;
    if (topY[i] === y + 1) topY[i] = high[i] ? 64 - Math.clz32(high[i]) : 32 - Math.clz32(low[i]);
  }
}
function mark(x, z) {
  let a = clamp(x - 1, 0, 159) >> 4,
    b = clamp(x + 1, 0, 159) >> 4,
    c = clamp(z - 1, 0, 159) >> 4,
    d = clamp(z + 1, 0, 159) >> 4;
  dirty.add(a + 10 * c);
  dirty.add(b + 10 * c);
  dirty.add(a + 10 * d);
  dirty.add(b + 10 * d);
}
function box(x, y, z, w, h, d, m) {
  for (let u = x; u < x + w; u++)
    for (let v = z; v < z + d; v++) for (let j = y; j < y + h; j++) set(u, j, v, m);
}
function lightMap(all = false) {
  // Horizont paprsku ze SZ postupuje o 1/2 sloupce na řádek.
  for (let z = 1; z < N; z++)
    for (let i = z * N + 1, end = i + N - 2; i < end; i++) {
      let k = i - N - (z & 1),
        h = max(sunY[k] - 1, topY[k] - 1, 0);
      if (!all && h !== sunY[i] && topY[i]) dirty.add(((i - z * N) >> 4) + (z >> 4) * 10);
      sunY[i] = h;
    }
}
const levels = [
  {
    name: 'Zlaté údolí',
    time: 90,
    centers: [
      [80, 108],
      [47, 73],
      [108, 42],
    ],
    nodes: [
      [80, 135, 17],
      [80, 107, 25],
      [46, 75, 26],
      [107, 45, 28],
      [97, 73, 16],
      [66, 36, 13],
      [121, 103, 10],
      [34, 120, 9],
      [135, 65, 8],
    ],
    route: [
      [0, 1],
      [1, 2],
      [1, 4],
      [2, 4],
      [4, 3],
      [2, 5],
      [5, 3],
    ],
  },
  {
    name: 'Rozlomené věže',
    time: 95,
    centers: [
      [57, 104],
      [112, 90],
      [124, 41],
      [50, 44],
    ],
    nodes: [
      [80, 135, 17],
      [57, 104, 20],
      [111, 91, 21],
      [124, 40, 22],
      [49, 45, 24],
      [80, 72, 17],
      [31, 80, 11],
      [93, 26, 10],
    ],
    route: [
      [0, 1],
      [0, 2],
      [1, 5],
      [5, 3],
      [5, 4],
      [2, 3],
      [1, 6],
      [6, 4],
      [3, 7],
      [7, 4],
    ],
  },
  {
    name: 'Srdce bouře',
    time: 100,
    centers: [
      [80, 87],
      [32, 99],
      [46, 38],
      [113, 37],
      [128, 96],
    ],
    nodes: [
      [80, 135, 16],
      [80, 83, 22],
      [31, 100, 18],
      [46, 38, 19],
      [113, 37, 20],
      [128, 96, 19],
      [81, 25, 11],
      [55, 72, 10],
      [106, 68, 12],
    ],
    route: [
      [0, 1],
      [0, 2],
      [0, 5],
      [1, 7],
      [1, 8],
      [7, 2],
      [8, 5],
      [7, 3],
      [8, 4],
      [3, 6],
      [6, 4],
      [3, 2],
      [4, 5],
    ],
  },
];
let cores = [],
  falls = [],
  flora = [],
  farIsles = [],
  motes = [],
  lvl = 0,
  spawn;
function tree(x, y, z, h, red = false) {
  let trunk = max(1, floor(h / 8));
  box(x, y - 1, z, trunk, h + 1, trunk, 7);
  for (let j = 3; j <= h + 1; j++) {
    let radius = floor((h + 1 - j) * 0.29) + ((h - j) % 3 === 0 ? 1 : 0);
    for (let u = -radius; u <= radius; u++)
      for (let v = -radius; v <= radius; v++) {
        if (u * u + v * v > radius * radius * 1.35 + 0.55 || (!u && !v && j < h)) continue;
        if (rand() < 0.09 && abs(u) + abs(v) > 1) continue;
        set(x + u, y + j, z + v, red ? (rand() < 0.6 ? 22 : 23) : j > h - 3 || rand() < 0.3 ? 9 : 8);
      }
  }
}
function pillar(x, y, z, h) {
  box(x - 1, y - 2, z - 1, 3, h + 2, 3, 6);
  box(x - 2, y, z - 2, 5, 1, 5, 5);
  box(x - 1, y + 1, z - 1, 3, 1, 3, 26);
  box(x - 1, y + h - 2, z - 1, 3, 1, 3, 31);
  box(x - 2, y + h, z - 2, 5, 1, 5, 5);
  box(x, y + 3, z + 1, 1, max(1, h - 6), 1, 30);
  set(x, y + 4, z + 1, 13);
  set(x, y + 5, z + 1, 12);
  for (let j = 0; j < 4; j++)
    box(x + ((rand() * 5) | 0) - 2, y + h + 1, z + ((rand() * 5) | 0) - 2, 1, 1, 1, 20);
}
function makeWorld(n) {
  lvl = n;
  seed = 123413 + n * 7729;
  cores = [];
  flora = [];
  falls = [];
  farIsles = [];
  motes = [];
  V.fill(0);
  low.fill(0);
  high.fill(0);
  topY.fill(0);
  sunY.fill(0);
  dirty.clear();
  const { nodes, centers, route } = levels[n],
    path = new Uint8Array(C),
    near = new Float32Array(C).fill(100);
  for (let [a, b] of route) {
    let [x, z] = nodes[a],
      [u, v] = nodes[b],
      l = Math.hypot(u - x, v - z);
    for (let t = 0; t <= l; t += 0.7) {
      let cx = round(mix(x, u, t / l)),
        cz = round(mix(z, v, t / l));
      for (let i = cx - 7; i <= cx + 7; i++)
        for (let j = cz - 7; j <= cz + 7; j++) {
          let d = (i - cx) ** 2 + (j - cz) ** 2,
            k = j * N + i;
          if (d < near[k]) near[k] = d;
        }
    }
  }
  for (let z = 3; z < N - 3; z++)
    for (let x = 3; x < N - 3; x++) {
      let col = z * N + x,
        r = 1.5;
      for (let [a, b, s] of nodes) r = min(r, sqrt((x - a) ** 2 + (z - b) ** 2) / s);
      let edge = r + 0.22 * (noise(x * 0.11, z * 0.11) - 0.5) + 0.1 * (noisy(x, z) - 0.5);
      let dist = sqrt(near[col]),
        trail = dist < 2.1 + noisy(x, z) * 1.3,
        bridge = edge > 0.91 && dist < 4.6 - 0.42 * n;
      if (edge > 1 && !bridge) continue;
      let height =
        30 +
        round(
          (noise(x / 14 + n, z / 14) - 0.5) * min(12, dist * 0.95) * min(1, r * 2.7) +
            (noise(x / 5, z / 5) - 0.5) * min(2, dist * 0.24),
        );
      if (bridge) height = 30;
      let base = bridge
        ? 27 + (dist > 2 ? 1 : 0)
        : height - 5 - floor((1 - edge) * 23 + noise(x / 6, z / 6) * 6 + rand() * 2.2);
      for (let j = max(2, base); j < height; j++)
        set(
          x,
          j,
          z,
          bridge ? (j === 29 ? 11 : 21) : j < height - 4 ? (noise((x + j) / 7, z / 6) < 0.47 ? 4 : 3) : 2,
        );
      let m = trail ? (rand() < 0.55 ? 11 : rand() < 0.5 ? 5 : 21) : noise(x / 9, z / 9) < 0.37 ? 10 : 1;
      if (bridge && dist > 3 && ((x + z) & 3) < 2) m = 31;
      set(x, height - 1, z, m);
      path[col] = trail || bridge;
      if (!bridge && edge > 0.9 && rand() < 0.14) {
        let len = rand() * 6 + 2;
        for (let j = 1; j < len; j++) set(x, base - j, z, rand() < 0.5 ? 16 : 8);
      }
    }
  // Volný prostor kolem oltářů a výchozího bodu.
  for (let [x, z] of [[80, 135], ...centers]) {
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++)
        if (i * i + j * j <= 90) {
          let h = topY[(z + j) * N + x + i];
          if (h < 1) continue;
          for (let y = 26; y <= max(h, 30); y++)
            set(x + i, y, z + j, y > 29 ? 0 : y < 29 ? 2 : path[(z + j) * N + x + i] ? 11 : 1);
        }
  }
  spawn = { x: 80.5, y: 30.02, z: 136.5 };
  for (let attempt = 0; attempt < 550; attempt++) {
    let x = 5 + floor(rand() * 150),
      z = 5 + floor(rand() * 150),
      i = z * N + x,
      y = topY[i];
    if (
      !y ||
      y > 35 ||
      near[i] < 52 ||
      path[i] ||
      centers.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 154) ||
      (abs(x - 80) < 9 && z > 105)
    )
      continue;
    if ([topY[i - 4], topY[i + 4], topY[i + 4 * N], topY[i - 4 * N]].some((v) => v > y + 3)) continue;
    tree(x, y, z, 7 + floor(rand() * 9), n === 1 ? rand() < 0.67 : rand() < 0.105);
  }
  for (let [i, [x, z]] of centers.entries()) {
    box(x - 5, 30, z - 5, 11, 1, 11, 6);
    box(x - 4, 31, z - 4, 9, 1, 9, 5);
    box(x - 3, 32, z - 3, 7, 1, 7, 30);
    box(x - 2, 33, z - 2, 5, 1, 5, 31);
    box(x - 1, 34, z - 1, 3, 1, 3, 18);
    for (let dx of [-7, 7]) {
      pillar(x + dx, 30, z - 4, dx === 7 ? 10 : 13);
      pillar(x + dx, 30, z + 5, dx === 7 ? 4 : 6);
    }
    box(x - 6, 43, z - 5, 5, 2, 3, 5);
    box(x + 4, 40, z - 5, 4, 1, 3, 5);
    for (let dx of [-4, 4]) for (let dy of [-4, 4]) set(x + dx, 32, z + dy, 13);
    cores.push({ x: x + 0.5, y: 39, z: z + 0.5, big: true, active: true, phase: i * 1.75, at: 0 });
    // Korálové rezonátory propojují jednotlivé svatyně.
    for (let j = 0; j < 3; j++) {
      let ang = [0.394, 1.5, 3.8][j] + i * 0.37,
        r = j === 0 ? 11 : 13,
        ax = round(x + sin(ang) * r),
        az = round(z + cos(ang) * r),
        h = topY[ax + az * N];
      if (h < 25 || h > 36) continue;
      box(ax - 1, h - 1, az - 1, 3, 2, 3, 6);
      box(ax, h + 1, az, 1, 1, 1, 12);
      cores.push({ x: ax + 0.5, y: h + 4, z: az + 0.5, big: false, active: true, phase: j + i * 3, at: 0 });
    }
  }
  for (let [x, z, r] of nodes) {
    let u = x + floor(r * 0.46),
      v = z;
    while (v < 157 && topY[u + N * (v + 1)] > 20 && v < z + r + 5) v++;
    if (v < 157 && topY[u + N * (v + 1)] < 20 && topY[u + N * v] > 22 && topY[u + N * v] < 37) {
      let h = topY[u + N * v];
      falls.push([u + 0.5, h, v + 1.25]);
      for (let i = -1; i <= 1; i++)
        for (let j = -3; j <= 0; j++) set(u + i, topY[u + i + N * (v + j)] - 1, v + j, 19);
    }
  }
  for (let z = 2; z < 158; z++)
    for (let x = 2; x < 158; x++) {
      let i = x + z * N,
        h = topY[i],
        m = get(x, h - 1, z);
      if ((m === 1 || m === 10) && rand() < 0.2)
        flora.push([
          x + 0.5,
          h,
          z + 0.5,
          rand() < 0.22 ? [13, 14, 29, 24][floor(rand() * 4)] : rand() < 0.52 ? 28 : 20,
          rand() * 0.6 + 0.32,
        ]);
    }
  for (let i = 0; i < 36; i++) {
    let th = (TAU * (i + rand() * 0.6)) / 36,
      r = 120 + rand() * 74;
    farIsles.push([80 + sin(th) * r, 5 + rand() * 48, 80 - cos(th) * r, 4 + rand() * 13, rand()]);
  }
  for (let i = 0; i < 550; i++)
    motes.push([rand() * 144 + 8, 28 + rand() * 17, rand() * 144 + 8, rand() * TAU]);
  lightMap(true);
  for (let i = 0; i < 100; i++) dirty.add(i);
}
