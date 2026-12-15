let state = 'home',
  free = false,
  keys = {},
  mouseDown = false,
  fly = false,
  player = {},
  timeLeft = 90,
  progress = 0,
  score = 0,
  prevScore = 0,
  combo = 0,
  bestCombo = 0,
  comboEnd = 0,
  winAt = 0,
  shots = 0,
  removed = 0;
let rewindAt = 0,
  dashAt = 0,
  fireAt = 0,
  snapshotAt = 0,
  historyPos = [],
  edits = [],
  hintEnd = 0,
  hitEnd = 0,
  nextTick = 0,
  hitTarget = null,
  bench = false;
let storm = null,
  nextStorm = 0,
  clearTime = 0;
const range = 36,
  echoTime = 4,
  dashCD = 1.65,
  echoCD = 6,
  shootCD = 0.38;
function resetGame(n, sandbox, preserve = false) {
  sim = 0;
  storm = null;
  nextStorm = 4;
  clearTime = 0;
  free = sandbox;
  progress = 0;
  timeLeft = levels[n].time;
  prevScore = score = preserve ? score : 0;
  shake =
    rewindAt =
    dashAt =
    fireAt =
    snapshotAt =
    hitEnd =
    combo =
    bestCombo =
    comboEnd =
    winAt =
    shots =
    removed =
      0;
  fly = false;
  nextTick = 10;
  hintEnd = 0;
  hitTarget = null;
  for (let p of pool) p.life = 0;
  rays.length = bursts.length = historyPos.length = edits.length = 0;
  makeWorld(n);
  for (let c of cores) c.shield = c.big && n === 1 && !free;
  background();
  updateMap(true);
  respawn();
  syncCam(0);
  camera();
}
function respawn() {
  let y = topY[136 * N + 80];
  if (!y) {
    box(78, 28, 134, 5, 2, 5, 6);
    mark(80, 136);
    mark(78, 134);
    y = 30;
  }
  player = {
    ...spawn,
    y: y + 0.001,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: lvl === 1 ? -0.61 : 0,
    pitch: lvl === 0 ? 0.194 : 0.135,
    on: true,
    boost: 0,
    coyote: 0.12,
    steps: 0,
  };
  historyPos.length = 0;
  historyPos.push({ time: sim, x: player.x, y: player.y, z: player.z, on: true });
  snapshotAt = sim + 0.065;
  dashAt = 0;
}
function syncCam(dt) {
  let p = player,
    s = settings.motion ? shake : 0;
  cam.x = p.x;
  cam.y = p.y + 3.03 + (settings.motion && p.on ? sin(p.steps) * 0.055 : 0);
  cam.z = p.z;
  cam.yaw = p.yaw + sin(103 * sim) * s * 0.035;
  cam.pitch = p.pitch + cos(sim * 127) * s * 0.047;
  zoom = 1.49 - (settings.motion ? 0.108 * min(1, p.boost * 4) : 0);
}
function collide(x, y, z) {
  let l = floor(y + 0.0001),
    h = floor(y + 3.44);
  if (x < 0 || x >= N || z < 0 || z >= N || h < 0 || l >= 64) return false;
  let bottom = l >= 32 ? 0 : (-1 << max(0, l)) & (-1 >>> (31 - min(31, h)));
  let upper = h < 32 ? 0 : (-1 << max(0, l - 32)) & (-1 >>> (63 - min(63, h)));
  for (let j = floor(z - 0.55); j <= z + 0.55; j++)
    for (let i = floor(x - 0.55); i <= x + 0.55; i++) {
      let k = i + j * N;
      if (low[k] & bottom || high[k] & upper) return true;
    }
  return false;
}
function move(dt) {
  const p = player;
  let turn = dt * 1.95;
  p.yaw += ((keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)) * turn;
  p.pitch = clamp(p.pitch + ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * turn * 0.7, -1.52, 1.52);
  let a = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touchMove.y,
    b = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touchMove.x;
  let v = (fly ? 21 : keys.ShiftLeft || keys.ShiftRight ? 17.8 : 12.3) / max(1, sqrt(a * a + b * b)),
    s = sin(p.yaw),
    c = cos(p.yaw);
  let gain = min(1, (p.boost > 0 ? 1.18 : p.on || fly ? 19 : 5.7) * dt);
  p.boost = max(0, p.boost - dt);
  p.vx += ((s * a + c * b) * v - p.vx) * gain;
  p.vz += ((-c * a + s * b) * v - p.vz) * gain;
  if (fly) p.vy = ((keys.Space ? 1 : 0) - (keys.KeyC ? 1 : 0)) * 13;
  else p.vy = max(-65, p.vy - 43 * dt);
  let tx = p.x + p.vx * dt,
    tz = p.z + p.vz * dt;
  if (!collide(tx, p.y, p.z)) p.x = tx;
  else if (p.on && !collide(tx, p.y + 1.01, p.z)) {
    p.x = tx;
    p.y += 1.01;
  } else p.vx = 0;
  if (!collide(p.x, p.y, tz)) p.z = tz;
  else if (p.on && !collide(p.x, p.y + 1.01, tz)) {
    p.z = tz;
    p.y += 1.01;
  } else p.vz = 0;
  let ty = p.y + p.vy * dt,
    ground = false;
  if (!collide(p.x, ty, p.z)) p.y = ty;
  else {
    if (p.vy < 0) {
      if (!p.on && p.vy < -13) audio.play('land', 0.42);
      ground = true;
      p.y = floor(p.y + 0.0001) + 0.001;
    } else p.y = ceil(ty + 3.44) - 1 - 3.441;
    p.vy = 0;
  }
  p.x = clamp(p.x, -3, N + 3);
  p.z = clamp(p.z, -3, N + 3);
  if (p.y > 82) {
    p.y = 82;
    p.vy = min(p.vy, 0);
  }
  p.on = ground;
  p.coyote = ground ? 0.105 : max(0, p.coyote - dt);
  p.steps += min(17, abs(p.vz) + abs(p.vx)) * dt * 0.84;
  if (p.y < 1) {
    if (canEcho()) echo(true);
    else {
      respawn();
      if (!free) timeLeft = max(0, timeLeft - 4);
      audio.play('hit');
      hint(free ? 'Zpátky na ostrově' : 'Pád do mraků  −4 s', 2);
    }
  }
}
function jump() {
  let p = player;
  if (!fly && p.coyote > 0) {
    p.vy = 16;
    p.coyote = 0;
    p.on = false;
    audio.play('jump', 0.65);
  }
}
function dash() {
  if (sim < dashAt || winAt) return;
  let p = player;
  dashAt = sim + (free ? 0.52 : dashCD);
  p.on = false;
  p.coyote = 0;
  p.vx = sin(p.yaw) * 32;
  p.vz = -cos(p.yaw) * 32;
  p.vy = 22 + sin(p.pitch) * 6;
  p.boost = 0.63;
  burst(p.x, p.y - 0.15, p.z, 2.1, true);
  audio.play('dash', 0.79);
}
// Parametrická DDA: každá navštívená buňka právě jednou, v pořadí od oka.
function trace(length) {
  let { x, y, z, fx: a, fy: b, fz: c } = cam,
    X = floor(x),
    Y = floor(y),
    Z = floor(z),
    u = a < 0 ? -1 : 1,
    v = b < 0 ? -1 : 1,
    w = c < 0 ? -1 : 1;
  let dx = 1 / abs(a || 1e-10),
    dy = 1 / abs(b || 1e-10),
    dz = 1 / abs(c || 1e-10);
  let x1 = (u > 0 ? X + 1 - x : x - X) * dx,
    y1 = (v > 0 ? Y + 1 - y : y - Y) * dy,
    z1 = (w > 0 ? Z + 1 - z : z - Z) * dz,
    d = 0;
  while (d < length) {
    if (get(X, Y, Z)) return d;
    if (x1 < y1 && x1 < z1) {
      X += u;
      d = x1;
      x1 += dx;
    } else if (y1 < z1) {
      Y += v;
      d = y1;
      y1 += dy;
    } else {
      Z += w;
      d = z1;
      z1 += dz;
    }
  }
  return length;
}
function aim() {
  let r = trace(range),
    best = null,
    limit = r;
  for (let q of cores) {
    if (!q.active || q.at) continue;
    let x = q.x - cam.x,
      y = q.y + 0.38 * sin(sim * 2 + q.phase) - cam.y,
      z = q.z - cam.z;
    let t = x * cam.fx + y * cam.fy + z * cam.fz,
      d = x * x + y * y + z * z - t * t,
      h = q.big ? 3.12 : 1.75;
    if (t > 0 && d < h * h && t - h * 0.61 <= limit) {
      limit = t - h * 0.61;
      best = q;
    }
  }
  hitTarget = best;
  return r;
}
function shoot() {
  if (sim < fireAt || winAt) return;
  fireAt = sim + shootCD;
  syncCam(0);
  camera();
  let d = aim(),
    q = hitTarget;
  let x = q ? q.x : cam.x + cam.fx * d,
    y = q ? q.y : cam.y + cam.fy * d,
    z = q ? q.z : cam.z + cam.fz * d;
  rays.push({
    x: cam.x + cos(cam.yaw) * 0.54,
    y: cam.y - 0.32,
    z: cam.z + sin(cam.yaw) * 0.54,
    u: x,
    v: y,
    w: z,
    c: ice,
    t: 0,
  });
  shots++;
  audio.play('pulse', 0.64);
  if (q) {
    if (q.shield) {
      q.shield = false;
      burst(x, y, z, 4.2, true);
      audio.play('hit', 0.82);
      hint('Štít praskl  ·  Ještě jeden puls!', 1.5);
    } else ignite(q);
    return;
  }
  if (d < range) {
    let nearest = null,
      r = 36;
    for (let c of cores) {
      if (c.active && !c.at) {
        let l = (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2;
        if (l < r) {
          r = l;
          nearest = c;
        }
      }
    }
    if (nearest) nearest.at = sim + 0.13;
    blast(x, y, z, free ? 6 : 4, 0);
  } else if (!free && sim > hintEnd) hint('Přibliž se k cíli  ·  dosah 36 bloků', 1.45);
}
function place() {
  if (!free || sim < fireAt) return;
  syncCam(0);
  camera();
  let d = trace(17);
  if (d >= 17) return;
  let x = floor(cam.x + cam.fx * (d - 0.11)),
    y = floor(cam.y + cam.fy * (d - 0.11)),
    z = floor(cam.z + cam.fz * (d - 0.11));
  let group = [];
  for (let i = x - 1; i <= x + 1; i++)
    for (let k = z - 1; k <= z + 1; k++)
      for (let j = y - 1; j <= y + 1; j++) {
        if (get(i, j, k) || i < 1 || k < 1 || i >= 159 || k >= 159 || j < 1 || j > 62) continue;
        if (
          abs(player.x - i - 0.5) < 1.07 &&
          abs(player.z - k - 0.5) < 1.07 &&
          j < player.y + 3.45 &&
          j + 1 > player.y
        )
          continue;
        group.push(((i + N * k) * 64 + j) * 32);
        set(i, j, k, j === y + 1 ? 1 : 6);
        mark(i, k);
      }
  if (group.length) {
    edits.push({ time: sim, changes: group });
    audio.play('land', 0.87);
    fireAt = sim + 0.12;
  }
}
// Zásah je vodorovný řez voxelovou koulí. Deník ukládá jen původní hodnoty.
function blast(x, y, z, r, type) {
  let group = [],
    l = r * r,
    step = r > 6 ? 11 : 4;
  for (let j = max(1, floor(z - r)); j <= min(158, z + r); j++) {
    let row = l - (j + 0.5 - z) ** 2;
    if (row <= 0) continue;
    for (let i = max(1, floor(x - sqrt(row))); i <= min(158, x + sqrt(row)); i++) {
      let span = row - (i + 0.5 - x) ** 2;
      if (span <= 0) continue;
      let half = sqrt(span),
        any = false;
      for (let k = max(1, ceil(y - half - 0.5)); k <= min(topY[i + N * j] - 1, y + half - 0.5); k++) {
        let idx = (i + N * j) * 64 + k,
          m = V[idx];
        if (!m) continue;
        group.push(idx * 32 + m);
        set(i, k, j, 0);
        any = true;
        if (group.length % step === 0) {
          let f = (rand() + 0.57) * 2.65;
          part(
            i + 0.5,
            k + 0.5,
            j + 0.5,
            (i + 0.5 - x) * f,
            (k + 0.5 - y) * f + rand() * 12 + 8,
            (j + 0.5 - z) * f,
            rand() * 0.45 + 0.21,
            colors[m],
            1.2 + rand(),
            0,
          );
        }
      }
      if (any) mark(i, j);
    }
  }
  if (group.length) {
    edits.push({ time: sim, changes: group });
    removed += group.length;
  }
  burst(x, y, z, r);
  let p = player,
    dx = p.x - x,
    dz = p.z - z,
    d = Math.hypot(dx, p.y + 2 - y, dz),
    kick = max(0, 1 - d / (r * 1.87));
  let pan = clamp((-dx * cos(p.yaw) - dz * sin(p.yaw)) / max(1, d), -1, 1);
  audio.play('blast', (type === 2 ? 1.24 : type ? 0.91 : 0.64) * clamp(28 / max(1, d), 0.38, 1), pan);
  if (!bench && !fly && kick > 0.02) {
    p.vy = max(p.vy, 15 * kick);
    p.vx += dx * kick * 2.7;
    p.vz += dz * kick * 2.7;
    p.on = false;
  }
}
function ignite(q) {
  if (!q.active) return;
  q.active = false;
  q.at = 0;
  blast(q.x, q.y, q.z, q.big ? 11.8 : 6.4, q.big ? 2 : 1);
  if (bench) return;
  combo = sim < comboEnd ? combo + 1 : 1;
  bestCombo = max(combo, bestCombo);
  comboEnd = sim + 2.25;
  hitEnd = sim + 0.18;
  score += (q.big ? 500 : 100) * min(combo, 10);
  audio.play('chain', 0.9);
  if (q.big) {
    progress++;
    audio.play('collect', 0.77);
    if (!free && progress === levels[lvl].centers.length) {
      winAt = sim + 1.65;
      clearTime = sim;
      storm = null;
      hintEnd = 0;
    } else if (!free && progress === 1 && lvl === 0)
      hint('Q tě vynese vpřed  ·  E vrátí tebe i terén až o 4 s zpět', 5.5);
  } else {
    dashAt = 0;
    if (!free && !winAt) timeLeft += 1;
  }
  for (let c of cores) {
    if (!c.active || c.at) continue;
    let d = Math.hypot(c.x - q.x, c.y - q.y, c.z - q.z);
    if (d < 16.8) {
      c.at = sim + 0.055 + d * 0.016;
      rays.push({ x: q.x, y: q.y, z: q.z, u: c.x, v: c.y, w: c.z, c: gold, t: 0 });
    }
  }
}
function canEcho() {
  return sim >= rewindAt && (edits.length || historyPos.some((p) => p.on));
}
function echo(auto = false) {
  if (!canEcho() || winAt) return;
  let p = player,
    dest = historyPos.find((k) => k.on) || historyPos[0];
  // Bezpečné místo pro návrat se hledá nezávisle na stáří změn terénu.
  const from = sim - echoTime - 1e-8;
  while (edits.length && edits[edits.length - 1].time >= from) {
    let g = edits.pop().changes;
    for (let i = g.length - 1; i >= 0; i--) {
      let idx = g[i] >> 5,
        y = idx & 63,
        h = idx >> 6,
        x = h % N,
        z = floor(h / N),
        m = g[i] & 31;
      set(x, y, z, m);
      mark(x, z);
      if (i % 8 === 0)
        part(
          x + 0.5,
          y + 0.5,
          z + 0.5,
          rand() * 13 - 6,
          5 + rand() * 14,
          rand() * 13 - 6,
          0.55,
          ice,
          0.38 + rand() * 0.56,
          3,
        );
    }
  }
  if (dest) {
    Object.assign(p, { x: dest.x, y: dest.y, z: dest.z, vx: 0, vy: 0, vz: 0, boost: 0, on: dest.on });
    if (p.y < 4 || collide(p.x, p.y, p.z)) respawn();
  }
  for (let c of cores) c.at = 0;
  historyPos.length = 0;
  edits.length = 0;
  rewindAt = sim + (free ? 1 : echoCD);
  burst(player.x, player.y, player.z, 3, true);
  audio.play('collect');
  hint(auto ? 'Ozvěna tě zachránila' : 'Ozvěna  ·  návrat v čase', 1.5);
}
function step(dt) {
  sim += dt;
  simFX(dt);
  if (bench) return;
  if (winAt && sim >= winAt) {
    finish(true);
    return;
  }
  if (!free && !winAt) {
    timeLeft = max(0, timeLeft - dt);
    if (timeLeft < nextTick) {
      audio.play('tick');
      nextTick--;
    }
    if (timeLeft <= 0) {
      finish(false);
      return;
    }
  }
  // Bouře si zapamatuje souřadnice. Hráč stihne uskočit nebo se svézt na vlně.
  if (!free && lvl === 2 && !winAt) {
    if (!storm && sim >= nextStorm) {
      let x = player.x,
        z = player.z,
        y = player.y;
      for (let h = floor(y); h >= 0; h--)
        if (get(floor(x), h, floor(z))) {
          y = h + 1;
          break;
        }
      storm = { x, y, z, at: sim + 1.6 };
      audio.play('tick');
      hint('Bouře  ·  Uhni, nebo se nech vynést!', 1.6);
    }
    if (storm && sim >= storm.at) {
      let { x, y, z } = storm;
      storm = null;
      nextStorm = sim + 3.4;
      blast(x, y, z, 5.6, 1);
      if (Math.hypot(player.x - x, player.z - z) < 5.7 && abs(player.y - y) < 8) {
        player.vy = 30;
        player.on = false;
        dashAt = 0;
        audio.play('dash');
        hint('Vzestupný proud  ·  Q je připravené', 1.8);
      }
    }
  }
  move(dt);
  if (sim >= snapshotAt) {
    snapshotAt = sim + 0.065;
    let p = player;
    historyPos.push({ time: sim, x: p.x, y: p.y, z: p.z, on: p.on });
    while (historyPos.length && historyPos[0].time < sim - echoTime) historyPos.shift();
    while (edits.length && edits[0].time < sim - echoTime - 1e-8) edits.shift();
  }
  for (let q of cores) if (q.at && sim >= q.at) ignite(q);
  if (mouseDown || keys.KeyF) shoot();
  if (keys.KeyB) place();
}
