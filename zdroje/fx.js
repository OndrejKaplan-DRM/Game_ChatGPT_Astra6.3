// Pool úlomků: pozice, rychlost, poločas, velikost, barva a druh.
const cap = 2150,
  pool = Array.from({ length: cap }, () => ({ life: 0 })),
  bursts = [],
  rays = [];
const coral = rgb(0xff4728),
  ember = rgb(0xff6316),
  gold = rgb(0xffb120),
  ice = rgb(0x54fafa),
  hot = rgb(0xffeb9c),
  mist = rgb(0x513652),
  cream = rgb(0xffffcc);
let head = 0,
  shake = 0,
  sim = 0;
function part(x, y, z, vx, vy, vz, size, col, life, mode) {
  let p = pool[head];
  head = (head + 1) % cap;
  p.x = x;
  p.y = y;
  p.z = z;
  p.vx = vx;
  p.vy = vy;
  p.vz = vz;
  p.size = size;
  p.c = col;
  p.life = p.total = life;
  p.mode = mode;
  p.spin = rand() * 6;
}
function burst(x, y, z, r, rev = false) {
  bursts.push({ x, y, z, r, t: 0, rev });
  shake = max(shake, min(0.55, ((4 * r) / (15 + Math.hypot(x - cam.x, y - cam.y, z - cam.z))) * 0.36));
  let count = round((settings.quality === 'lite' ? 13 : 21) * r);
  // Rovnoměrné směry po Fibonacciho sféře bez shluků u pólů.
  for (let i = 0; i < count; i++) {
    let k = 1 - (2 * (i + 0.5)) / count,
      a = 2.39996323 * i,
      t = sqrt(1 - k * k),
      v = (0.5 + rand()) * r * 3.1,
      dx = cos(a) * t,
      dz = sin(a) * t;
    let col = rev ? ice : i % 2 ? gold : ember;
    if (i % 3)
      part(x, y, z, dx * v, (k + 0.4) * v, dz * v, 0.08 + rand() * 0.21, col, 0.33 + rand() * 1.04, 1);
    else
      part(
        x + dx * r * 0.38,
        y + k * r * 0.38,
        z + dz * r * 0.38,
        dx * v * 0.34,
        k * v * 0.33 + 6,
        dz * v * 0.34,
        r * (0.28 + rand() * 0.49),
        col,
        0.7 + rand() * 0.98,
        2,
      );
  }
}
function simFX(dt) {
  shake = max(0, shake - dt * 1.16);
  for (let i = bursts.length - 1; i >= 0; i--) if ((bursts[i].t += dt) > 1.25) bursts.splice(i, 1);
  for (let i = rays.length - 1; i >= 0; i--) if ((rays[i].t += dt) > 0.28) rays.splice(i, 1);
  for (let p of pool) {
    if (p.life <= 0) continue;
    p.life -= dt;
    if (p.mode === 3) continue;
    p.x += dt * p.vx;
    p.y += dt * p.vy;
    p.z += dt * p.vz;
    if (p.mode === 2) {
      p.vy += dt * 2;
      let d = 1 - 2.4 * dt;
      p.vx *= d;
      p.vz *= d;
    } else {
      p.vy -= dt * 29;
      if (p.vy < 0 && get(floor(p.x), floor(p.y), floor(p.z))) {
        p.y = floor(p.y) + 1.02;
        p.vy = -p.vy * 0.31;
        p.vx *= 0.52;
        p.vz *= 0.52;
      }
    }
  }
}
function objects() {
  light[3] = 0;
  wave[3] = 50;
  let t = sim,
    cs = cos(cam.yaw),
    sn = sin(cam.yaw);
  for (let i = 0; i < flora.length; i++) {
    let f = flora[i],
      x = f[0],
      z = f[2],
      dx = x - cam.x,
      dz = z - cam.z;
    if (
      dx * dx + dz * dz > 1650 ||
      dx * sn - dz * cs < -6 ||
      clipSphere(x, f[1], z, 1.8) ||
      !get(floor(x), f[1] - 1, floor(z))
    )
      continue;
    let h = f[4],
      y = f[1],
      m = f[3];
    if (m === 28 || m === 20) {
      obj(boxes, x, y + h * 0.32, z, 0.16, h * 0.64, 0.22, colors[m]);
      obj(boxes, x + 0.23, y + h * 0.22, z - 0.13, 0.15, h * 0.44, 0.2, colors[m]);
    } else {
      obj(boxes, x, y + h * 0.5, z, 0.1, h, 0.14, colors[9]);
      obj(boxes, x, y + h, z, 0.4, 0.32, 0.4, colors[m], 0.4, 1.14);
    }
  }
  for (let [x, y, z] of falls) {
    if (!get(floor(x), y - 1, floor(z) - 1)) continue;
    for (let j = 0; j < 7; j++) {
      let q = x + (j - 3) * 0.48;
      obj(
        boxes,
        q,
        y - 20,
        z,
        0.5,
        40,
        0.52,
        colors[j % 2 ? 19 : 17],
        0,
        0.81 + 0.16 * sin(j * 6.7 + t * 4),
      );
      for (let k = 0; k < 3; k++)
        obj(
          boxes,
          q,
          y - 1.6 - ((t * 15 + j * 2.7 + k * 10) % 30),
          z + 0.29,
          0.18,
          2.4,
          0.08,
          cream,
          0,
          0.8,
        );
    }
  }
  for (let c of cores) {
    if (!c.active || clipSphere(c.x, c.y, c.z, c.big ? 8 : 4)) continue;
    let x = c.x,
      y = c.y + 0.38 * sin(t * 2 + c.phase),
      z = c.z,
      s = c.big ? 2.16 : 0.97,
      a = t * 0.68 + c.phase;
    let color = c.big ? gold : coral;
    if (c.shield) {
      for (let j = 0; j < 20; j++) {
        let f = a * 1.9 + (j * TAU) / 20;
        obj(
          boxes,
          x + sin(f) * 3.2,
          y + sin(f * 3) * 0.51,
          z + cos(f) * 3.2,
          0.27,
          2.1,
          0.37,
          ice,
          -f,
          1.08,
        );
      }
      glow(x, y, z, 4.2, ice, 0.85, 1);
      glow(x, y, z, 5.3, ice, 0.51);
    }
    obj(gems, x, y, z, s, s * 1.73, s, color, a, 1.09);
    obj(gems, x, y, z, s * 1.065, s * 0.27, s * 1.065, c.big ? hot : gold, a + 0.39, 1.1);
    let pulse = 0.76 + 0.12 * sin(t * 4 + c.phase);
    glow(x, y, z, s * 3.5, color, pulse * 0.8);
    glow(x, y, z, s * 2.0, hot, 0.38);
    if (c.at > 0) glow(x, y, z, s * 4, cream, 1.55);
    if (c.big) {
      for (let j = 0; j < 24; j++) {
        let b = t * 0.65 + j * 2.399963,
          w = 0.07 + (0.17 * (j % 4)) / 4;
        obj(
          boxes,
          x + sin(b) * 3.3,
          y + cos(b) * 1.24 + sin(3 * b + t) * 0.56,
          z + cos(b) * 3.3,
          w,
          w,
          w,
          j % 2 ? hot : gold,
          b,
          1.33,
        );
      }
      for (let j = 0; j < 4; j++) {
        let b = t * 1.5 + j * 1.57;
        obj(gems, x + cos(b) * 2.8, y + sin(b + t) * 3, z + sin(b) * 2.8, 0.21, 0.33, 0.21, hot, a);
      }
      glow(x, y, z, 4.7, hot, 0.24, 1);
    }
  }
  for (let f of motes) {
    let x = f[0],
      z = f[2];
    if ((x - cam.x) ** 2 + (z - cam.z) ** 2 > 1550 || clipSphere(x, f[1], z, 1.5)) continue;
    let k = sin(t * 1.8 + f[3]),
      y = f[1] + k * 0.65;
    obj(boxes, x, y, z, 0.086, 0.086, 0.086, hot, f[3], 1 + k * 0.3);
    glow(x, y, z, 0.61, gold, 0.3 + 0.15 * k);
  }
  for (let p of pool) {
    if (p.life <= 0) continue;
    let q = p.life / p.total,
      s = p.size * min(1, q * 2.8),
      x = p.x,
      y = p.y,
      z = p.z;
    if (p.mode !== 3 && clipSphere(x, y, z, 1.6 * p.size)) continue;
    if (p.mode === 2) {
      let heat = max(0, q * 1.68 - 0.72),
        r = p.size * (1.36 - q * 0.79);
      let dist2 = (x - cam.x) ** 2 + (y - cam.y) ** 2 + (z - cam.z) ** 2;
      if (dist2 < 4 * r * r) continue;
      if (dist2 < 19 * r * r && p.spin < 4) continue;
      glow(x, y, z, r, mist, (1 - heat) * q * 1.04, 0, 1);
      if (heat > 0) glow(x, y, z, r * 1.14, p.c, heat * 0.37, 0, 0.68);
    } else if (p.mode === 3) {
      obj(boxes, x + p.vx * q * q, y + p.vy * q * q, z + p.vz * q * q, s, s, s, ice, q * 5);
    } else {
      obj(boxes, x, y, z, s, s, s, p.c, p.spin + q * 7, p.mode ? 1.38 : 0.97);
      if (p.mode === 1 && q > 0.31) glow(x, y, z, p.size * 5.2, p.c, 0.55 * q, 0, 0.38);
    }
  }
  for (let b of bursts) {
    let { x, y, z, r, t, rev } = b,
      fade = max(0, 1 - t * 1.45),
      w = (rev ? 1 - fade * fade : sqrt(t)) * r * 3;
    if (b.t < 0.74) {
      let proximity = min(1, Math.hypot(x - cam.x, y - cam.y, z - cam.z) / (2 * r));
      let a = fade * fade * proximity;
      if (a * 1.49 > light[3]) {
        light[0] = x;
        light[1] = y;
        light[2] = z;
        light[3] = a * 1.49;
        wave[0] = x;
        wave[1] = y;
        wave[2] = z;
        wave[3] = w;
      }
      if (w < r * 3 * proximity) glow(x, y, z, w, rev ? ice : hot, fade * 0.9, 1);
      if (proximity > 0.42) glow(x, y, z, r * 1.65, rev ? ice : gold, a * 0.81, 0, 0.61);
      glow(x, y, z, r, rev ? ice : cream, a * 1.04, 0, 0.65);
      for (let i = 0; i < 44; i++) {
        let j = (i * TAU) / 44,
          s = 0.21 * fade;
        obj(boxes, x + w * sin(j), y + 0.31 * cos(j * 5), z + w * cos(j), s, s, s * 4, rev ? ice : hot, j);
      }
    }
  }
  if (storm) {
    let { x, y, z, at } = storm,
      v = at - t;
    for (let i = 0; i < 32; i++) {
      let ang = (i * TAU) / 32 + t,
        w = 1 + 3 * v;
      obj(boxes, x + w * cos(ang), y + 0.23, z + w * sin(ang), 0.27, 0.41, 0.42, coral, ang, 1.4);
      let h = (i * 0.57 + t * 4) % 6;
      obj(boxes, x + w * cos(ang), y + h, z + w * sin(ang), 0.12, 0.87, 0.12, hot);
    }
    glow(x, y + 1, z, 4.6, coral, 0.7 + 0.3 * sin(16 * t));
    glow(x, y + 2, z, 4, coral, 0.72, 1);
  }
  for (let r of rays) {
    let f = 1 - r.t / 0.28;
    for (let j = 0; j < 32; j++) {
      let a = j / 32,
        x = mix(r.x, r.u, a),
        y = mix(r.y, r.v, a),
        z = mix(r.z, r.w, a);
      let s = f * 0.084;
      obj(boxes, x, y, z, s, s, s, r.c);
      glow(x, y, z, 0.46, r.c, 0.8 * f);
    }
  }
}
