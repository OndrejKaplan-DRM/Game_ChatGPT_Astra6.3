const canvas = document.getElementById('gl'),
  gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    powerPreference: 'high-performance',
    depth: true,
    stencil: false,
  });
const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 },
  M = new Float32Array(16),
  eye = new Float32Array(3);
let aspect = 1,
  zoom = 1.48;
function camera() {
  let { x, y, z, yaw, pitch } = cam,
    c = cos(yaw),
    s = sin(yaw),
    cy = cos(pitch),
    sy = sin(pitch);
  eye[0] = x;
  eye[1] = y;
  eye[2] = z;
  cam.fx = s * cy;
  cam.fy = sy;
  cam.fz = -c * cy;
  // Perspektiva s nekonečnou vzdálenou rovinou, near 0.075.
  M[0] = (c * zoom) / aspect;
  M[4] = 0;
  M[8] = (s * zoom) / aspect;
  M[1] = -s * sy * zoom;
  M[5] = cy * zoom;
  M[9] = c * sy * zoom;
  M[3] = M[2] = s * cy;
  M[7] = M[6] = sy;
  M[11] = M[10] = -c * cy;
  for (let i = 0; i < 4; i++) M[12 + i] = -x * M[i] - y * M[i + 4] - z * M[i + 8];
  M[14] -= 0.15;
}
function program(v, f, names = []) {
  let p = gl.createProgram();
  function add(type, src) {
    let sh = gl.createShader(type);
    gl.shaderSource(sh, '#version 300 es\nprecision highp float;\n' + src);
    gl.compileShader(sh);
    gl.attachShader(p, sh);
    return sh;
  }
  let vs = add(gl.VERTEX_SHADER, v),
    fs = add(gl.FRAGMENT_SHADER, f);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw Error(gl.getShaderInfoLog(vs) + gl.getShaderInfoLog(fs) + gl.getProgramInfoLog(p));
  let obj = { p };
  for (let k of ['vp', 'eye', 'flash', 'shock', ...names]) obj[k] = gl.getUniformLocation(p, k);
  return obj;
}
function attrib(i, n, type, stride, offset, div = 0, norm = false) {
  gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(i, n, type, norm, stride, offset);
  if (div) gl.vertexAttribDivisor(i, div);
}
function buffer(data, usage = gl.STATIC_DRAW, target = gl.ARRAY_BUFFER) {
  let a = gl.createBuffer();
  gl.bindBuffer(target, a);
  gl.bufferData(target, data, usage);
  return a;
}
function texture(w, h, pixels, smooth = false) {
  let t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (pixels instanceof HTMLCanvasElement || pixels instanceof ImageData)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  for (let k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, smooth ? gl.LINEAR : gl.NEAREST);
  return t;
}
const sharedVS = `
uniform mat4 vp;uniform vec3 eye;uniform vec4 flash,shock;
out vec3 col;
vec3 shade(vec3 pos,vec3 c){
 vec3 d=pos-eye;
 float dist=length(d);
 if(flash.w>0.){
 vec3 light=pos-flash.xyz;
 float l=max(0.,1.-dot(light,light)*.0028);
 c+=vec3(1.,.51,.12)*flash.w*l*l;
 float r=length(pos-shock.xyz)-shock.w;
 c+=vec3(.56,.38,.16)*max(0.,1.-abs(r)*.74)*max(0.,1.-abs(shock.w)*.041);
 }
 float mist=clamp((dist-22.)*.0062,0.,.94);
 float low=clamp((24.-pos.y)*.035,0.,.91);
 return mix(c,mix(vec3(.86,.51,.65),vec3(.67,.44,.68),low),max(low,mist));
}`;
let terrain,
  skyP,
  solid,
  sprites,
  skyTex,
  tileTex,
  skyVA,
  skyCount,
  indices,
  boxes,
  gems,
  glows,
  staticBoxes;
const chunks = Array.from({ length: 100 }, (_, k) => ({
  x: (k % 10) * 16 + 8,
  z: floor(k / 10) * 16 + 8,
  count: 0,
  cap: 0,
}));
function initRender() {
  terrain = program(
    sharedVS +
      `
 layout(location=0) in vec4 xyz;layout(location=1) in vec4 tint;out vec2 uv;
 void main(){gl_Position=vp*vec4(xyz.xyz,1.);col=shade(xyz.xyz,tint.rgb);
 int q=int(xyz.w);uv=vec2((float(q>>2)+.02+.96*float(q&1))/8.,.02+.96*float((q>>1)&1));}`,
    `in vec3 col;in vec2 uv;uniform sampler2D tex;out vec4 outColor;
 void main(){outColor=vec4(col*(texture(tex,uv).rgb*1.35),1.);}`,
  );
  skyP = program(
    `uniform mat4 vp;layout(location=0)in vec3 p;layout(location=1)in vec2 t;out vec2 uv;
 void main(){vec4 pos=vp*vec4(p,0.);gl_Position=pos.xyww;uv=t;}`,
    `in vec2 uv;uniform sampler2D tex;out vec4 c;void main(){c=texture(tex,uv);}`,
  );
  solid = program(
    sharedVS +
      `
 layout(location=0)in vec4 a;layout(location=1)in vec4 center;layout(location=2)in vec3 scale;layout(location=3)in vec3 tint;
 void main(){float s=sin(center.w),c=cos(center.w);vec3 p=a.xyz*scale;p.xz=mat2(c,s,-s,c)*p.xz;
 p+=center.xyz;gl_Position=vp*vec4(p,1.);col=shade(p,tint*a.w);}`,
    `in vec3 col;out vec4 outColor;void main(){outColor=vec4(col,1.);}`,
  );
  sprites = program(
    `layout(location=0) in vec2 corner;layout(location=1)in vec4 center;layout(location=2)in vec3 tint;layout(location=3)in vec3 fx;
 uniform mat4 vp;uniform vec2 size;out vec2 uv;out vec4 rgba;out vec2 style;
 void main(){vec4 a=vp*vec4(center.xyz,1.);a.xy+=size*corner*center.w;gl_Position=a;uv=corner;rgba=vec4(tint,fx.x);style=fx.yz;}`,
    `in vec2 uv;in vec4 rgba;in vec2 style;out vec4 result;
 void main(){
 float d=dot(uv,uv),q=max(1.-d,0.);
 float v=style.x>.5?max(0.,1.-abs(d-.86)*12.):q*q*q;
 result=vec4(rgba.rgb*v*rgba.a,rgba.a*v*style.y);
 }`,
    ['size'],
  );
  // Obloha na síti meridiánů. Žádné trigonometrické funkce po pixelech.
  skyVA = gl.createVertexArray();
  gl.bindVertexArray(skyVA);
  let arr = [];
  for (let i = 0; i < 64; i++)
    for (let j = 0; j < 32; j++)
      for (let ix of [0, 1, 3, 0, 3, 2]) {
        let u = (i + (ix & 1)) / 64,
          v = (j + (ix >> 1)) / 32,
          a = (u - 0.5) * TAU,
          b = (0.5 - v) * Math.PI;
        arr.push(sin(a) * cos(b), sin(b), -cos(a) * cos(b), u, v);
      }
  buffer(new Float32Array(arr));
  skyCount = arr.length / 5;
  attrib(0, 3, gl.FLOAT, 20, 0);
  attrib(1, 2, gl.FLOAT, 20, 12);
  skyTex = texture(0, 0, makeSky(true));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindVertexArray(null);
  let pix = new Uint8Array(8 * 16 * 16 * 4);
  for (let t = 0; t < 8; t++)
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        let k = ((y * 8 + t) * 16 + x) * 4,
          r = noisy(x, y + t * 16),
          q = noisy(x >> 1, (y >> 1) + t * 8);
        let a = 181 + q * 19 + (r - 0.5) * 9;
        if (t === 0 || t === 1) {
          a += q > 0.83 ? 22 : q < 0.13 ? -24 : 0;
          if (t === 1 && y < 11 - noisy(x, 4) * 2) a *= 0.72;
        }
        if (t === 2 || t === 4 || t === 6) {
          if (x === 0 || y === 0) a -= t === 2 ? 27 : 13;
          if (y === 15 || x === 15) a += 23;
          if (t === 4 && q < 0.16) a -= 24;
          if (t === 6) a += sin(x * 3 + y * 0.46) * 10;
        }
        if (t === 3) a += q < 0.23 ? -33 : q > 0.8 ? 38 : 0;
        if (t === 5 && q < 0.2) a -= 16;
        pix[k] = pix[k + 1] = pix[k + 2] = a;
        pix[k + 3] = 255;
      }
  tileTex = texture(128, 16, pix);
  let ids = new Uint16Array(16384 * 6);
  for (let i = 0; i < 16384; i++) {
    let j = 4 * i;
    ids.set([j, j + 1, j + 2, j + 2, j + 1, j + 3], i * 6);
  }
  indices = buffer(ids, gl.STATIC_DRAW, gl.ELEMENT_ARRAY_BUFFER);
  let cube = [],
    gem = [];
  for (let [i, j, k, b] of [
    [0, 1, 2, 0.81],
    [1, 2, 0, 1.1],
    [2, 0, 1, 0.9],
  ]) {
    for (let sign of [1, -1])
      for (let q of [0, 1, 2, 2, 1, 3]) {
        let p = [0, 0, 0];
        p[i] = sign * 0.5;
        p[j] = (q & 1) - 0.5;
        p[k] = (q >> 1) - 0.5;
        cube.push(...p, sign < 0 ? (i === 1 ? 0.59 : 1.04) : b);
      }
  }
  for (let i = 0; i < 8; i++) {
    let a = (i * TAU) / 8,
      b = a + TAU / 8,
      h = [1.05, 0.74, 1.35, 0.93, 1.22, 0.72, 1.12, 0.93][i];
    for (let s of [1, -1])
      gem.push(0, s, 0, h * 0.93, cos(a), 0, sin(a), h * 1.38, cos(b), 0, sin(b), h * 0.91);
  }
  boxes = batch(cube, 5200);
  staticBoxes = batch(cube, 6400);
  gems = batch(gem, 200);
  glows = batch([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1], 2200, 2);
  gl.bindVertexArray(null);
  gl.clearColor(0.5, 0.32, 0.6, 1);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.DEPTH_TEST);
}
function batch(vertices, cap, n = 4) {
  let vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  buffer(new Float32Array(vertices));
  attrib(0, n, gl.FLOAT, n * 4, 0);
  let data = new Float32Array(cap * 10),
    vbo = buffer(data.byteLength, gl.DYNAMIC_DRAW);
  attrib(1, 4, gl.FLOAT, 40, 0, 1);
  attrib(2, 3, gl.FLOAT, 40, 16, 1);
  attrib(3, 3, gl.FLOAT, 40, 28, 1);
  return { vao, vbo, data, count: 0, verts: vertices.length / n, cap };
}
function obj(b, x, y, z, w, h, d, c, a = 0, l = 1) {
  if (b.count >= b.cap) return;
  let p = b.data,
    k = b.count++ * 10;
  p[k] = x;
  p[k + 1] = y;
  p[k + 2] = z;
  p[k + 3] = a;
  p[k + 4] = w;
  p[k + 5] = h;
  p[k + 6] = d;
  p[k + 7] = (c[0] * l) / 255;
  p[k + 8] = (c[1] * l) / 255;
  p[k + 9] = (c[2] * l) / 255;
}
function glow(x, y, z, r, c, alpha, ring = 0, op = 0) {
  if (glows.count >= glows.cap || alpha <= 0) return;
  let p = glows.data,
    k = glows.count++ * 10;
  p[k] = x;
  p[k + 1] = y;
  p[k + 2] = z;
  p[k + 3] = r;
  p[k + 4] = c[0] / 255;
  p[k + 5] = c[1] / 255;
  p[k + 6] = c[2] / 255;
  p[k + 7] = alpha;
  p[k + 8] = ring;
  p[k + 9] = op;
}
function uploadBatch(b) {
  gl.bindBuffer(gl.ARRAY_BUFFER, b.vbo);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, b.data, 0, b.count * 10);
}
function drawBatch(b) {
  if (!b.count) return;
  gl.bindVertexArray(b.vao);
  if (b !== staticBoxes) uploadBatch(b);
  gl.drawArraysInstanced(gl.TRIANGLES, 0, b.verts, b.count);
}
// Pro vzdálené ostrovy uložíme rozsahy instancí. Na GPU putují jen viditelné skupiny.
let backdrop = [],
  frontOrder = chunks.slice(),
  lastCell = -1;
function clipSphere(x, y, z, r) {
  x -= cam.x;
  y -= cam.y;
  z -= cam.z;
  let d = x * M[3] + y * M[7] + z * M[11];
  return (
    d < -r ||
    abs(M[0] * x + M[8] * z) > d + r * (1 + zoom / aspect) ||
    abs(M[1] * x + M[5] * y + M[9] * z) > d + r * (1 + zoom)
  );
}
function drawDistant() {
  let b = staticBoxes,
    n = 0;
  for (let a of backdrop) {
    if (clipSphere(a.x, a.y, a.z, a.r)) continue;
    b.data.set(b.all.subarray(a.from, a.to), n);
    n += a.to - a.from;
  }
  if (!n) return;
  b.count = n / 10;
  uploadBatch(b);
  drawBatch(b);
}
function background() {
  backdrop.length = 0;
  let b = staticBoxes;
  b.count = 0;
  for (let [x, y, z, r, t] of farIsles) {
    let from = b.count * 10;
    for (let i = 0; i < 7; i++) {
      let w = (1 - i * 0.11) * r * 1.5;
      obj(b, x, y - i * r * 0.235, z, w, r * 0.25, w, i === 0 ? colors[27] : colors[i % 2 ? 4 : 3], t);
    }
    for (let i = 0; i < 5; i++) {
      let a = (t + i * 0.2) * TAU,
        xx = x + sin(a) * r * 0.56,
        zz = z + cos(a) * r * 0.56,
        h = r * (0.53 + 0.8 * noisy(i, floor(x)));
      obj(b, xx, y + h * 0.4, zz, h * 0.12, h, h * 0.12, colors[7]);
      for (let j = 0; j < 4; j++)
        obj(
          b,
          xx,
          y + h * (0.38 + j * 0.19),
          zz,
          h * (0.57 - 0.13 * j),
          h * 0.33,
          h * (0.57 - 0.13 * j),
          colors[8],
          t,
        );
    }
    if (t < 0.48) obj(b, x, y - 21, z + r * 0.87, r * 0.18, 44, r * 0.18, colors[19]);
    backdrop.push({ x, y: y - 10, z, r: max(37, 2 * r + 13), from, to: b.count * 10 });
  }
  b.all = b.data.slice(0, b.count * 10);
}

// Každý vrchol je zabalen do dvou slov. Seznam rohů včetně sousedů pro ambientní stín.
const scratch = new Uint32Array(16384 * 8),
  bytes = new Uint8Array(scratch.buffer),
  stride = [64, 1, 64 * N],
  units = [1, 256, 65536];
const sides = Array.from({ length: 6 }, (_, f) => {
  let a = f >> 1,
    neg = f & 1,
    u = (a + (neg ? 2 : 1)) % 3,
    v = (a + (neg ? 1 : 2)) % 3;
  return [0, 1, 2, 3].map((q) => {
    let du = q & 1,
      dv = q >> 1;
    return {
      off: (neg ? 0 : units[a]) + du * units[u] + dv * units[v] + (q << 24),
      u: stride[u] * (du ? 1 : -1),
      v: stride[v] * (dv ? 1 : -1),
      n: stride[a] * (neg ? -1 : 1),
    };
  });
});
const dirLight = [0.76, 1.05, 1.13, 0.53, 0.87, 1.1],
  paletteTile = [
    0, 0, 5, 4, 4, 2, 2, 6, 3, 3, 0, 4, 2, 2, 2, 4, 3, 2, 2, 4, 0, 6, 3, 3, 3, 4, 2, 3, 3, 1, 2, 6,
  ];
function remesh(k) {
  let ch = chunks[k],
    o = 0,
    hmin = 63,
    hmax = 0;
  for (let z = ch.z - 8; z < ch.z + 8; z++)
    for (let x = ch.x - 8; x < ch.x + 8; x++) {
      let i = z * N + x;
      if (!topY[i]) continue;
      hmax = max(hmax, topY[i]);
      for (let w = 0; w < 2; w++) {
        let mask = w ? high : low,
          m = mask[i];
        if (!m) continue;
        hmin = min(hmin, w * 32 + 31 - Math.clz32(m & -m));
        for (let f = 0; f < 6; f++) {
          let cover =
            f === 0
              ? mask[i + 1]
              : f === 1
                ? mask[i - 1]
                : f === 2
                  ? (m >>> 1) | (w ? 0 : high[i] << 31)
                  : f === 3
                    ? (m << 1) | (w ? low[i] >>> 31 : 0)
                    : f === 4
                      ? mask[i + N]
                      : mask[i - N];
          let bits = m & ~cover;
          while (bits) {
            let y = w * 32 + 31 - Math.clz32(bits & -bits);
            bits &= bits - 1;
            let j = i * 64 + y,
              mat = V[j],
              c = colors[mat],
              corners = sides[f],
              p = x | (y << 8) | (z << 16) | (paletteTile[mat] << 26);
            let r = ((hash(j) & 255) - 128) * 0.00072;
            let sun = clamp((y - sunY[i] + 1.5) * 0.54, 0, 1),
              base = dirLight[f] + r;
            let glow = mat === 13 || mat === 18 || mat === 17;
            let red = glow ? 279 : c[0] * base * (0.63 + 0.48 * sun),
              green = glow ? 212 : c[1] * base * (0.7 + 0.3 * sun),
              blue = glow ? 95 : c[2] * (base * 0.79 + 0.21) + 12 * (1 - sun);
            orderFace(o, f, x & 15, y, z & 15);
            let s = j + corners[0].n;
            for (let t = 0; t < 4; t++) {
              let q = corners[t],
                a = V[s + q.u] ? 1 : 0,
                b = V[s + q.v] ? 1 : 0,
                h = 1 - 0.108 * (a && b ? 3 : a + b + (V[s + q.u + q.v] ? 1 : 0));
              scratch[o++] = p + q.off;
              scratch[o++] =
                min(255, red * h) | (min(255, green * h) << 8) | (min(255, blue * h) << 16) | 0xff000000;
            }
          }
        }
      }
    }
  uploadChunk(ch, o, hmin, hmax);
}

// Prefixy seřazené podle normály a souřadnice roviny.
// Obě orientace osy jsou za sebou sestupně. Vše viditelné tvoří jeden interval.
const ordered = new Uint32Array(scratch.length),
  vb = new Uint8Array(ordered.buffer),
  faceKey = new Uint16Array(16384);
const counts = new Uint16Array(399),
  farGrid = new Uint8Array(80 * 80 * 32),
  farCols = new Uint32Array(80 * 80);
function orderFace(o, f, x, y, z) {
  let key = f * 66 + 64 - ((f < 2 ? x : f < 4 ? y : z) + (f % 2 ? 0 : 1));
  faceKey[o >> 3] = key;
  counts[key]++;
}
function uploadChunk(ch, o, hmin, hmax) {
  if (o > scratch.length) throw Error('Překročena kapacita sítě');
  ch.count = o * 0.75;
  ch.y = (hmin + hmax) * 0.5;
  ch.dy = (hmax - hmin) * 0.5;
  if (!o) return;
  if (!ch.bound) ch.bound = new Uint32Array(399);
  let total = 0;
  for (let i = 0; i < 399; i++) {
    let n = counts[i];
    ch.bound[i] = total * 6;
    counts[i] = total;
    total += n;
  }
  for (let i = 0; i < o; i += 8) {
    let j = counts[faceKey[i >> 3]]++ * 8;
    ordered[j] = scratch[i];
    ordered[j + 1] = scratch[i + 1];
    ordered[j + 2] = scratch[i + 2];
    ordered[j + 3] = scratch[i + 3];
    ordered[j + 4] = scratch[i + 4];
    ordered[j + 5] = scratch[i + 5];
    ordered[j + 6] = scratch[i + 6];
    ordered[j + 7] = scratch[i + 7];
  }
  counts.fill(0);
  if (!ch.vao) {
    ch.vao = gl.createVertexArray();
    gl.bindVertexArray(ch.vao);
    ch.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
    attrib(0, 4, gl.UNSIGNED_BYTE, 8, 0);
    attrib(1, 4, gl.UNSIGNED_BYTE, 8, 4, 0, true);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  } else gl.bindBuffer(gl.ARRAY_BUFFER, ch.vbo);
  if (ch.cap < o * 4) {
    ch.cap = 2 ** ceil(Math.log2(o * 4));
    gl.bufferData(gl.ARRAY_BUFFER, ch.cap, gl.DYNAMIC_DRAW);
  }
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, vb, 0, o * 4);
}
function issue(ch, axis, coord) {
  let cut = 64 - clamp(floor(coord), -1, 64),
    a = ch.bound[axis + cut],
    b = ch.bound[axis + 66 + cut];
  if (b > a) {
    faces += (b - a) / 6;
    gl.drawElements(gl.TRIANGLES, b - a, gl.UNSIGNED_SHORT, a * 2);
  }
}
// Horizontální dvojice bitů sloučíme a stlačíme jako u dekódování Mortonova kódu.
function compact(n) {
  n = (n | (n >>> 1)) & 0x55555555;
  n = (n | (n >>> 1)) & 0x33333333;
  n = (n | (n >>> 2)) & 0x0f0f0f0f;
  n = (n | (n >>> 4)) & 0x00ff00ff;
  return (n | (n >>> 8)) & 65535;
}
function lodCols(k) {
  let ch = chunks[k];
  for (let z = ch.z - 8; z < ch.z + 8; z += 2)
    for (let x = ch.x - 8; x < ch.x + 8; x += 2) {
      let i = z * N + x,
        j = i + N,
        m = (z * 80 + x) >> 1;
      let mask =
        compact(low[i] | low[i + 1] | low[j] | low[j + 1]) |
        (compact(high[i] | high[i + 1] | high[j] | high[j + 1]) << 16);
      farCols[m] = mask;
      while (mask) {
        let y = 31 - Math.clz32(mask & -mask);
        mask &= mask - 1;
        let a = i * 64 + 2 * y,
          b = a + N * 64;
        farGrid[m * 32 + y] =
          V[a + 1] || V[a + 65] || V[b + 1] || V[b + 65] || V[a] || V[a + 64] || V[b] || V[b + 64];
      }
    }
}
function remeshFar(k) {
  let ch = chunks[k],
    o = 0;
  for (let z = ch.z - 8; z < ch.z + 8; z += 2)
    for (let x = ch.x - 8; x < ch.x + 8; x += 2) {
      let i = (z * 80 + x) >> 1,
        m = farCols[i];
      if (!m) continue;
      for (let f = 0; f < 6; f++) {
        let cover =
          f === 0
            ? farCols[i + 1]
            : f === 1
              ? farCols[i - 1]
              : f === 2
                ? m >>> 1
                : f === 3
                  ? m << 1
                  : f === 4
                    ? farCols[i + 80]
                    : farCols[i - 80];
        let bits = m & ~cover;
        // Na hraně se jemnější soused může dotýkat jen části stěny.
        if (
          (f === 0 && x % 16 === 14) ||
          (f === 1 && x % 16 === 0) ||
          (f === 4 && z % 16 === 14) ||
          (f === 5 && z % 16 === 0)
        ) {
          let a = x + z * N + (f === 0 ? 2 : f === 1 ? -1 : f === 4 ? 2 * N : -N),
            b = a + (f < 2 ? N : 1);
          let l = low[a] & low[b],
            h = high[a] & high[b];
          let full = compact(l & (l >>> 1) & 0x55555555) | (compact(h & (h >>> 1) & 0x55555555) << 16);
          bits = m & ~full;
        }
        while (bits) {
          let y = 31 - Math.clz32(bits & -bits);
          bits &= bits - 1;
          let mat = farGrid[i * 32 + y],
            c = colors[mat],
            corners = sides[f],
            p = x | (y << 9) | (z << 16) | (paletteTile[mat] << 26);
          let sun = clamp((2 * y - sunY[x + z * N] + 1.7) * 0.53, 0, 1),
            base = dirLight[f] - 0.05;
          let red = c[0] * base * (0.63 + 0.48 * sun),
            green = c[1] * base * (0.7 + 0.3 * sun),
            blue = c[2] * (base * 0.79 + 0.21) + 12 * (1 - sun);
          let col = min(255, red) | (min(255, green) << 8) | (min(255, blue) << 16) | 0xff000000;
          orderFace(o, f, (x & 15) + (!f ? 1 : 0), 2 * y + (f === 2 ? 1 : 0), (z & 15) + (f === 4 ? 1 : 0));
          for (let j = 0; j < 4; j++) {
            let off = corners[j].off;
            scratch[o++] = p + off + (off & 0xffffff);
            scratch[o++] = col;
          }
        }
      }
    }
  if (!ch.far) ch.far = { cap: 0 };
  uploadChunk(ch.far, o, 0, 64);
}
function updateMap(initial = false) {
  if (!dirty.size) return;
  if (!initial) lightMap();
  for (let k of dirty) lodCols(k);
  // Kolize už mají nová data. Výrobu sítě dělíme po částech, nejblíže hráči napřed.
  let cap = initial ? Infinity : performance.now() + 2,
    queue = initial
      ? dirty
      : [...dirty].sort((a, b) => chunkDistance(chunks[a]) - chunkDistance(chunks[b]));
  for (let k of queue) {
    remesh(k);
    remeshFar(k);
    dirty.delete(k);
    if (!initial && performance.now() > cap) break;
  }
}
function chunkDistance(c) {
  return (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2;
}
let light = new Float32Array(4),
  wave = new Float32Array(4),
  visible = 0,
  faces = 0;
function use(s) {
  gl.useProgram(s.p);
  gl.uniformMatrix4fv(s.vp, false, M);
  if (s.eye) {
    gl.uniform3fv(s.eye, eye);
    gl.uniform4fv(s.flash, light);
    gl.uniform4fv(s.shock, wave);
  }
}
function draw() {
  camera();
  updateMap();
  boxes.count = gems.count = glows.count = 0;
  objects();
  visible = faces = 0;
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.CULL_FACE);
  gl.bindTexture(gl.TEXTURE_2D, tileTex);
  use(terrain);
  // Test podpůrného bodu AABB vůči čtyřem bočním rovinám frusta.
  let cell = floor(cam.x / 5) + floor(cam.z / 5) * 64;
  if (lastCell !== cell) {
    frontOrder.sort((a, b) => chunkDistance(a) - chunkDistance(b));
    lastCell = cell;
  }
  outer: for (let c of frontOrder) {
    if (!c.count) continue;
    let x = c.x - cam.x,
      y = c.y - cam.y,
      z = c.z - cam.z;
    for (let p = 0; p < 4; p++) {
      let a = p >> 1,
        s = p & 1 ? 1 : -1,
        dx = M[3] + s * M[a],
        dy = M[7] + s * M[a + 4],
        dz = M[11] + s * M[a + 8];
      if (x * dx + y * dy + z * dz + 8 * (abs(dx) + abs(dz)) + c.dy * abs(dy) < 0) continue outer;
    }
    visible++;
    let radius = settings.quality === 'high' ? 130 : settings.quality === 'lite' ? 39 : 53;
    let ch = x * x + z * z > radius * radius ? c.far : c;
    if (!ch.count) continue;
    gl.bindVertexArray(ch.vao);
    issue(ch, 0, 8 - x);
    issue(ch, 132, cam.y);
    issue(ch, 264, 8 - z);
  }
  gl.disable(gl.CULL_FACE);
  use(solid);
  drawBatch(boxes);
  drawBatch(gems);
  drawDistant();
  use(skyP);
  gl.bindTexture(gl.TEXTURE_2D, skyTex);
  gl.bindVertexArray(skyVA);
  gl.drawArrays(gl.TRIANGLES, 0, skyCount);
  gl.depthMask(false);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  use(sprites);
  gl.uniform2f(sprites.size, zoom / aspect, zoom);
  drawBatch(glows);
  gl.disable(gl.BLEND);
  gl.depthMask(true);
}
