// Jediná equirektangulární textura. Rozptýlené světlo, mraky a hřebeny se počítají jen při startu.
function makeSky(direct = false) {
  const w = 1536,
    h = 768,
    sx = 688,
    sy = 357;
  const im = new ImageData(w, h),
    p = new Int32Array(im.data.buffer);
  let seed = 2179;
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  function color(rgb) {
    return 0xff000000 | ((rgb & 255) << 16) | (rgb & 65280) | (rgb >> 16);
  }
  function mix(a, b, t) {
    const u = 256 - (t = (t * 256) | 0);
    return (
      0xff000000 |
      ((((a & 0xff00ff) * u + (b & 0xff00ff) * t) >>> 8) & 0xff00ff) |
      ((((a & 0xff00) * u + (b & 0xff00) * t) >> 8) & 0xff00)
    );
  }
  function ramp(stops) {
    const arr = new Int32Array(h);
    for (let i = 1; i < stops.length; i++) {
      const lo = stops[i - 1][0],
        hi = stops[i][0],
        a = color(stops[i - 1][1]),
        b = color(stops[i][1]);
      for (let y = lo; y < hi; y++) arr[y] = mix(a, b, (y - lo) / (hi - lo));
    }
    return arr;
  }
  const sky = ramp([
    [0, 0x100f32],
    [170, 0x221952],
    [242, 0x472576],
    [277, 0x76378f],
    [315, 0xc84887],
    [343, 0xf86581],
    [366, 0xff9776],
    [383, 0xffb98a],
    [430, 0xe077a2],
    [495, 0x8d589b],
    [590, 0x452a6e],
    [740, 0x211638],
    [h, 0x211638],
  ]);
  for (let y = 0; y < h; y++) p.fill(sky[y], y * w, y * w + w);
  function glow(x, y, rx, ry, col, opacity) {
    for (let j = -ry; j <= ry; j++) {
      const row = (y + j) * w + x,
        dy = 1 - (j * j) / (ry * ry),
        len = (Math.sqrt(dy) * rx) | 0;
      for (let i = -len; i <= len; i++) {
        const s = dy - (i * i) / (rx * rx);
        p[row + i] = mix(p[row + i], col, opacity * s * s);
      }
    }
  }
  glow(sx, sy, 187, 86, color(0xff9b58), 0.48);
  glow(sx, sy, 63, 54, color(0xffd264), 0.74);
  const gold = color(0xfff9ad),
    star = color(0xffdfa0);
  for (let i = 0; i < 986; i++) {
    const x = (rnd() * w) | 0,
      y = (42 + Math.sqrt(rnd()) * 253) | 0,
      q = y * w + x,
      a = rnd() ** 2;
    p[q] = mix(p[q], i % 4 ? -1 : star, 0.16 + a * 0.8);
    if (a > 0.94 && i % 2 === 0 && x > 4 && x < w - 4) {
      glow(x, y, 5, 4, star, 0.23);
      p[q - 1] = p[q + 1] = p[q - w] = p[q + w] = mix(p[q], sky[y], 0.65);
      p[q] = -1;
    }
  }
  for (let i = -22; i < 22; i++) {
    const dx = Math.round(Math.sqrt(22 * 22 - (i + 0.5) * (i + 0.5)));
    p.fill(mix(gold, color(0xffdf82), (i + 22) / 75), w * (sy + i) + sx - dx, w * (sy + i) + sx + dx);
  }
  const rose = [0x963c7e, 0xb64279, 0xdb4b71, 0xff6a69, 0xff9a70].map(color),
    apricot = [0xe5617e, 0xf87573, 0xffa26b, 0xffbf79, 0xffd281].map(color),
    lilac = [0x783c8b, 0x9a418c, 0xbd4789, 0xdc5582, 0xf5767e].map(color);
  // Shluky elipsoidů s vlastními stíny. Zlato na okraji přivráceném ke slunci.
  function bank(x, y, r, flatten, pal, fade = 1) {
    const dir = x > sx && x < sx + w / 2 ? -1 : 1;
    function puff(cx, cy, a, way, light) {
      const b = a * way,
        top = (cy - b) | 0,
        bottom = (cy + b) | 0,
        iy = 1 / b;
      for (let Y = top; Y <= bottom; Y++) {
        const dy = (Y + 0.5 - cy) * iy,
          st = 1 - dy * dy;
        if (st <= 0) continue;
        const rad = Math.sqrt(st) * a,
          l = Math.ceil(cx - rad),
          rr = Math.ceil(cx + rad);
        const line = Y * w;
        for (let X = l; X < rr; X++) {
          const dx = (X - cx) / a,
            q = (dx * dir + 0.72) * (dx * dir + 0.72) + (dy - 0.51) * (dy - 0.51) + light;
          const k = line + ((X + w) % w),
            cl = pal[q > 3.18 ? 4 : q > 2.42 ? 3 : q > 1.47 ? 2 : q > 0.72 ? 1 : 0];
          p[k] = fade === 1 ? cl : mix(p[k], cl, fade);
        }
      }
    }
    // Nejdříve základna, pak hlavní kopule a drobné obloučky.
    puff(x, y, r * 3.3, flatten * 0.078, -0.54);
    for (let i = 0; i < 8; i++) {
      let f = (i / 7) * 2 - 1;
      let radius = (0.18 + rnd() * 0.14 + 0.7 * (1 - f * f)) * (0.55 + rnd() * 0.79) * r;
      const X = x + dir * 2.35 * r * f,
        Y = y - flatten * (radius - r * 0.09) * 0.89;
      puff(X, Y, radius, flatten, -0.14);
      for (let j = 0; j < 8; j++) {
        const a = 0.1 + rnd() * 3.05;
        const rr = radius * (0.07 + rnd() * 0.24);
        const light = Math.max(-0.99, Math.cos(a) * dir * 0.71 + Math.sin(a) * 0.59 - 0.65) + rnd() * 0.45;
        puff(
          X + Math.cos(a) * radius * 0.87,
          Y - Math.sin(a) * radius * 0.87 * flatten,
          rr,
          flatten,
          light,
        );
      }
    }
    for (let i = 0; i < 18; i++) {
      const xx = x + (rnd() - 0.5) * r * 7.7;
      const op = (rnd() - 0.55) * r * flatten * 0.64;
      puff(xx, y + op, r * (0.27 + rnd() * 0.65), flatten * 0.122, 0.27);
    }
  }
  for (let i = 0; i < 19; i++) {
    let x = rnd() * w,
      y = 203 + rnd() * 59;
    bank(x, y, 6 + rnd() * 22, 0.24 + rnd() * 0.49, lilac, 0.48);
  }
  for (let i = 0; i < 12; i++) {
    let x = rnd() * w;
    if (Math.abs(x - sx) > 220) bank(x, 281 + rnd() * 43, 16 + rnd() * 26, 0.61 + rnd() * 0.3, rose, 0.82);
  }
  bank(sx - 154, 312, 34, 0.91, rose, 0.82);
  bank(sx + 185, 306, 38, 0.93, rose, 0.82);
  bank(sx - 37, 282, 13, 0.64, rose, 0.75);
  bank(sx + 28, 297, 7, 0.54, rose, 0.78);
  bank(sx + 36, 340, 9, 0.3, apricot, 0.87);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w;
    const y = 321 + rnd() * 48;
    if (Math.abs(x - sx) < 46) continue;
    bank(x, y, rnd() * 12 + 3, 0.1 + rnd() * 0.28, y > 339 ? apricot : rose, 0.86);
  }
  bank(sx - 66, 337, 14, 0.62, apricot, 0.94);
  bank(sx - 27, 354, 6, 0.32, apricot, 0.87);
  bank(sx + 25, 365, 9, 0.23, apricot, 0.89);
  const oldSeed = seed;
  bank(sx - 56, 316, 10, 0.39, rose, 0.74);
  bank(sx + 67, 321, 11, 0.48, rose, 0.77);
  bank(sx - 98, 316, 9, 0.83, rose, 0.7);
  bank(sx + 100, 316, 13, 0.83, rose, 0.69);
  bank(sx + 4, 307, 4, 0.28, rose, 0.61);
  bank(sx + 53, 308, 7, 0.28, rose, 0.64);
  bank(sx + 13, 328, 4, 0.35, apricot, 0.59);
  bank(sx + 40, 333, 4, 0.35, apricot, 0.59);
  bank(sx - 29, 361, 7, 0.29, apricot, 0.69);
  bank(sx - 47, 345, 8, 0.35, apricot, 0.69);
  bank(sx + 47, 354, 7, 0.48, apricot, 0.69);
  seed = oldSeed;
  // Hřebeny s postupně dělenými hranami a protisvětlem podél hřebene.
  const peaks = new Float32Array(w + 1);
  function hills(y, amp, amount, dark, lit, tint, role) {
    dark = color(dark);
    lit = color(lit);
    tint = color(tint);
    let first = (peaks[0] = y - rnd() * amp * 0.3);
    for (let i = 0; i < amount; i++) {
      let start = Math.round((w * i) / amount),
        mid = start + Math.floor((w * (0.26 + rnd() * 0.48)) / amount),
        end = Math.round((w * (i + 1)) / amount);
      peaks[mid] = y - amp * (0.3 + rnd() * 0.74);
      peaks[end] = i === amount - 1 ? first : y - rnd() * amp * 0.25;
      split(start, mid);
      split(mid, end);
    }
    function split(a, b) {
      if (b <= a + 1) return;
      const mid = (a + b) >> 1;
      peaks[mid] = (peaks[a] + peaks[b]) * 0.5 + (rnd() - 0.5) * Math.pow(b - a, 0.85) * 0.76;
      split(a, mid);
      split(mid, b);
    }
    for (let x = 0; x < w; x++) {
      const d = Math.min(1, Math.abs(sx - x) / (145 - role * 24)),
        xDir = x < sx ? 1 : -1;
      const base = Math.round(y - amp * 0.02 + (peaks[x] - y) * d);
      const bright = (peaks[(x + 6 * xDir + w) % w] - peaks[x] + 0.5) * d;
      const shade = mix(dark, lit, 0.016 + Math.min(0.09, Math.max(0, bright * 0.014)));
      const litWidth = Math.round(Math.max(0, bright * 0.81 + rnd() * 2.4));
      const dim = mix(shade, lit, 0.33);
      for (let k = base; k < y + 20; k++) {
        const offset = k - base;
        let col = offset < litWidth ? lit : shade;
        if (offset >= litWidth && offset < 15) {
          const a = (x + Math.round(offset * 0.67 * xDir) + w) % w;
          if (peaks[a] - peaks[x] > (offset - litWidth) * 0.88 + 1.25) col = dim;
        }
        const index = k * w + x,
          t = Math.max(0, Math.min(1, 1 + (k - y) / (amp * 0.54)));
        p[index] = mix(p[index], mix(col, tint, t), (0.18 + 0.82 * d) * (1 - Math.max(0, (k - y) / 20)));
      }
    }
  }
  hills(388, 46, 16, 0x84438a, 0xffb68d, 0xe475a1, 1);
  hills(401, 39, 14, 0x683778, 0xce6196, 0xc86aa7, 0);
  hills(416, 25, 24, 0x783c81, 0xd46690, 0xcd699d, 1);
  // Vrstvy spodního moře oblaků.
  const wave = new Float32Array(w);
  for (let j = 0; j < 6; j++) {
    const r = 5 + j * 3,
      ht = 397 + j * j * 5;
    wave.fill(ht + r * 0.87);
    for (let step = 0; step < 3; step++) {
      let count = (w / (r + 3)) * (1 + step),
        a = r * (1 - 0.38 * step);
      for (let i = 0; i < count; i++) {
        const x = ((((i + rnd()) * w) / count) | 0) % w,
          y = step === 0 ? ht + rnd() * r * 1.5 : wave[x] + rnd() * a * 0.89;
        const radius = a * (0.5 + rnd() * 0.8);
        for (let k = -Math.floor(radius); k <= radius; k++) {
          let id = (x + k + w) % w;
          wave[id] = Math.min(wave[id], y - Math.sqrt(radius * radius - k * k) * 0.83);
        }
      }
    }
    // Obálka horizontu drží mělké sklony i v mezerách mezi sousedními oblaky.
    for (let i = 0; i < w + 42; i++) {
      const left = (w + 42 - i) % w,
        right = i % w;
      wave[right] = Math.min(wave[right], wave[(right + w - 1) % w] + 0.92);
      wave[left] = Math.min(wave[left], wave[(left + 1) % w] + 0.92);
    }
    const rim = mix(color(0xffb184), color(0x854396), j * 0.144),
      shade = mix(color(0xe46c96), color(0x392268), j * 0.158);
    for (let x = 0; x < w; x++) {
      const start = Math.floor(wave[x] + Math.sin(x * 0.024544) * r * 0.43),
        d = Math.min(1, Math.abs(sx - x) / (91 + j * 63));
      const alpha = j === 0 ? 1 - d : 0.93 - j * 0.052;
      if (alpha <= 0) continue;
      const light = (wave[(x + (x > sx ? -4 : 4) + w) % w] - wave[x]) * 0.037;
      const bright = mix(rim, shade, Math.max(0, Math.min(1, 0.04 + d * 0.45 - light)));
      for (let y = start; y < start + r * 2; y++) {
        let t = (y - start) / r;
        const index = y * w + x;
        p[index] = mix(p[index], mix(bright, shade, Math.min(1, t * 1.26)), alpha * (1 - t * t * 0.25));
      }
    }
  }
  glow(sx, sy + 22, 117, 72, color(0xff9967), 0.12);
  if (direct) return im;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { alpha: false, willReadFrequently: true });
  ctx.putImageData(im, 0, 0);
  return c;
}
