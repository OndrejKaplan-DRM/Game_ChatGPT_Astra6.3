let rafStamp = 0,
  quickSamples = 0,
  observedHz = 0;
let debug = false,
  locked = false,
  drag = false,
  wasTouch = false,
  lastT = 0,
  acc = 0,
  lastUi = -1,
  lastSound = -1;
let fps = 0,
  avgCount = 0,
  avgTime = 0,
  slowTime = 0,
  fastTime = 0,
  widthGoal = 960,
  samples = [],
  tick = 1 / 120,
  needReset = false;
let benchmarkStart = 0,
  benchFrames = [],
  benchMoment = 0,
  benchNext = 0,
  benchWarm = 0,
  snapshotFPS = '',
  touchMove = { x: 0, y: 0 };
let testBursts = [
  0.55, 1.05, 1.34, 1.65, 3.8, 4.14, 4.42, 4.9, 7.2, 7.62, 8.15, 9.33, 9.56, 10.05, 10.4, 11.3,
];
function resize(force = false) {
  if (force) {
    widthGoal = settings.quality === 'lite' ? 640 : settings.quality === 'high' ? 1440 : 960;
    slowTime = fastTime = 0;
  }
  aspect = innerWidth / max(1, innerHeight);
  let w = round(min(innerWidth * min(devicePixelRatio, 1.5), widthGoal, widthGoal * 0.68 * aspect) / 2) * 2,
    h = round(w / aspect / 2) * 2;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    if (gl) gl.viewport(0, 0, w, h);
  }
  if (ready && state !== 'play' && state !== 'benchmark') draw();
}
function adapt(dt) {
  if (dt <= 0) return;
  avgTime += dt;
  avgCount++;
  samples.push(dt);
  if (samples.length > 240) samples.shift();
  if (avgTime >= 500) {
    fps = (avgCount * 1000) / avgTime;
    let interval = avgTime / 1000;
    avgTime = avgCount = 0;
    if (settings.quality === 'auto') {
      // 60 Hz není propad ze 120. Pásmo hystereze reaguje na zmeškané snímky.
      let fast = samples.length >= 16 ? quantile(samples, 0.1) : 1000 / fps;
      let target = max(
        observedHz,
        fast < 9.3 ? 120 : fast < 10.6 ? 100 : fast < 12 ? 90 : fast < 14.5 ? 75 : 60,
      );
      if (fps < target * 0.9) {
        slowTime += interval;
        fastTime = 0;
      } else if (fps > target * 0.985) {
        fastTime += interval;
        slowTime = 0;
      } else slowTime = fastTime = 0;
      if (slowTime > 1.3 && widthGoal > 640) {
        widthGoal = max(640, widthGoal - 128);
        slowTime = 0;
        resize();
      } else if (fastTime > 6 && widthGoal < 960 && !bench) {
        widthGoal = min(960, widthGoal + 64);
        fastTime = 0;
        resize();
      }
    }
  }
}
function quantile(a, p) {
  let b = a.slice().sort((x, y) => x - y);
  return b.length ? b[ceil(b.length * p) - 1] : 0;
}
const fmt = (n, d = 2) => n.toFixed(d).replace('.', ',');
const seconds = (ms) => (ms / 1000).toFixed(2).replace('.', ',') + ' s';
function resetTimer() {
  lastT = avgTime = avgCount = acc = fps = 0;
  lastUi = lastSound = -1;
  samples.length = 0;
}
function release() {
  if (document.pointerLockElement) document.exitPointerLock();
  locked = false;
  releaseKeys();
}
function releaseKeys() {
  keys = {};
  drag = false;
  mouseDown = false;
  touchMove.x = touchMove.y = 0;
  $('pad').firstElementChild.style.transform = '';
}
function lock() {
  if (!wasTouch && !document.pointerLockElement && canvas.requestPointerLock)
    try {
      let p = canvas.requestPointerLock();
      if (p && p.catch) p.catch(() => {});
    } catch {}
}
document.addEventListener('pointerlockchange', () => {
  let was = locked;
  locked = document.pointerLockElement === canvas;
  if (was && !locked && state === 'play') pauseGame();
});
function hint(text, t = 3) {
  $('hint').textContent = text;
  hintEnd = sim + t;
}
function home() {
  state = 'home';
  paused = bench = false;
  hidePanel();
  release();
  audio.pause(false);
  audio.mood(0, false);
  $('home').hidden = false;
  $('hud').hidden = true;
  $('testHud').hidden = true;
  $('stars').hidden = !settings.motion;
}
function pauseGame() {
  if (state !== 'play') return;
  state = 'pause';
  paused = true;
  release();
  audio.pause(true);
  pauseMenu();
}
function resume() {
  hidePanel();
  paused = false;
  state = 'play';
  audio.pause(false);
  resetTimer();
  lock();
}
function busy() {
  if (!gl) {
    modal(
      'error',
      'Chybí WebGL 2',
      '<p>Zapni v prohlížeči hardwarovou akceleraci a znovu jej spusť. Na Windows aktualizuj ovladač grafiky Intel a zkus aktuální Chrome, Edge nebo Firefox.</p>',
    );
    return true;
  }
  if (!ready) {
    modal('loading', 'Probouzím ostrovy…', '<p>Připravuji terén a světlo.</p>', false, false);
    return true;
  }
  return false;
}
function launch(n, sandbox, preserve = false) {
  if (busy()) {
    if (gl) {
      pending = () => launch(n, sandbox, preserve);
      lock();
    }
    return;
  }
  let t = performance.now();
  launchTime = t;
  paused = bench = false;
  hidePanel();
  releaseKeys();
  if (needReset || n !== 0) resetGame(n, sandbox, preserve);
  else free = sandbox;
  needReset = true;
  state = 'play';
  audio.pause(false);
  audio.mood(0.05, true);
  resize(true);
  $('home').hidden = true;
  $('hud').hidden = false;
  $('testHud').hidden = true;
  $('build').hidden = !free;
  $('titleLvl').textContent = '0' + (n + 1) + '   /   ' + levels[n].name;
  $('caps').innerHTML = [
    ['pulse', 'F', 'Puls'],
    ['dash', 'Q', 'Vzlet'],
    ['echo', 'E', 'Ozvěna'],
    ...(free ? [['cube', 'B', 'Stavět']] : []),
  ]
    .map(
      ([i, k, l]) =>
        '<div class="capBox">' +
        icon(i) +
        '<kbd>' +
        k +
        '</kbd>' +
        l +
        '<span id="cd' +
        i +
        '"></span></div>',
    )
    .join('');
  $('markers').replaceChildren();
  for (let c of cores)
    if (c.big) {
      let m = (c.marker = document.createElement('div'));
      m.className = 'marker';
      m.innerHTML =
        svg('<path d="M8 1l5 7-5 7-5-7Z" stroke="#fff1b1" fill="#ffb02d" stroke-width="1.5"/>') +
        '<span></span>';
      $('markers').append(m);
    }
  hint(
    free
      ? wasTouch
        ? 'Drž Puls pro kopání  ·  Stavět přidá bloky'
        : 'B staví bloky  ·  V zapne let  ·  R obnoví ostrov'
      : lvl === 1
        ? 'Modrý štít prorazíš dvěma pulsy. Oranžový krystal ho obejde.'
        : lvl === 2
          ? 'Bouře udeří každých 5 s. Zůstaň v kruhu a vlna tě vynese vzhůru.'
          : wasTouch
            ? 'Tažením zaměř zlatá jádra a zasáhni je pulsem.'
            : 'WASD pro pohyb  ·  Levým tlačítkem rozbij zlatá jádra  ·  Mezerník pro skok',
    6,
  );
  resetTimer();
  canvas.focus();
  lock();
  syncCam(0);
  draw();
  hud(true);
}
function updateLabels() {
  let count = 0;
  for (let c of cores) {
    if (!c.big) continue;
    let m = c.marker;
    if (!c.active) {
      m.hidden = true;
      continue;
    }
    let x = c.x - cam.x,
      y = c.y - cam.y + 5.9,
      z = c.z - cam.z,
      d = x * M[3] + y * M[7] + z * M[11],
      r = Math.hypot(x, c.y - cam.y, z);
    let u = M[0] * x + M[8] * z,
      v = M[1] * x + M[5] * y + M[9] * z;
    if (d < 0.1) {
      u = (u < 0 ? -1 : 1) * 1.5;
      v = 0.15 - count * 0.14;
    } else {
      u /= d;
      v /= d;
    }
    if (r < 10 && d > 0) {
      m.hidden = true;
      continue;
    }
    m.hidden = false;
    let far = abs(u) > 0.91 || d < 0;
    if (far) {
      v = 0.28 - count * 0.18;
      count++;
    }
    let px = round(innerWidth * (0.5 + 0.5 * clamp(u, -0.91, 0.91))) - 28,
      py = round(innerHeight * (0.5 - 0.5 * clamp(v, -0.55, 0.63))) - 25;
    m.style.transform = 'translate(' + px + 'px,' + py + 'px)';
    m.lastElementChild.textContent = (far && u < 0 ? '◂ ' : '') + ceil(r) + (far && u >= 0 ? ' ▸' : '');
  }
}
function hud(force = false) {
  if (!force && sim - lastUi < 0.032) return;
  lastUi = sim;
  let n = ceil(timeLeft),
    h = $('clock');
  h.textContent = free
    ? fly
      ? 'Let'
      : 'Volná hra'
    : floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  h.style.color = !free && n <= 10 ? '#ff8b6a' : '';
  $('goal').textContent = 'Jádra  ' + progress + ' / ' + levels[lvl].centers.length;
  $('score').textContent = score.toLocaleString('cs-CZ');
  $('hint').style.opacity = sim < hintEnd ? '1' : '0';
  $('combo').textContent = winAt
    ? 'Všechna jádra zničena!'
    : sim < comboEnd && combo > 1
      ? 'Řetěz ×' + combo
      : '';
  $('cdpulse').style.transform = 'scaleX(' + clamp(1 - (fireAt - sim) / shootCD, 0, 1) + ')';
  $('cddash').style.transform = 'scaleX(' + clamp(1 - (dashAt - sim) / (free ? 0.52 : dashCD), 0, 1) + ')';
  $('cdecho').style.transform = 'scaleX(' + clamp(1 - (rewindAt - sim) / (free ? 1 : echoCD), 0, 1) + ')';
  aim();
  $('cross').classList.toggle('lock', !!hitTarget || sim < hitEnd);
  updateLabels();
  if (sim - lastSound > 0.29 || force) {
    lastSound = sim;
    audio.mood(
      free ? 0.23 : min(1, 1 - timeLeft / levels[lvl].time + (sim < comboEnd ? 0.27 : 0.08)),
      true,
    );
    $('fpsHud').textContent = settings.fps && fps ? round(fps) + ' FPS' : '';
    $('debug').hidden = !debug;
    if (debug)
      $('debug').textContent =
        canvas.width +
        ' × ' +
        canvas.height +
        '  ·  P95 ' +
        fmt(quantile(samples, 0.95), 1) +
        ' ms\n' +
        visible +
        ' částí  ·  ' +
        faces +
        ' stěn\n' +
        removed +
        ' odstraněných voxelů\nSvět připraven za ' +
        seconds(worldReady);
  }
}
let gpuTimer = null,
  queries = [],
  gpuTimes = [];
function beginGPU() {
  if (!gpuTimer) return;
  if (gl.getParameter(gpuTimer.GPU_DISJOINT_EXT)) {
    for (let q of queries) gl.deleteQuery(q);
    queries = [];
    gpuTimes.length = 0;
    return;
  }
  while (queries.length && gl.getQueryParameter(queries[0], gl.QUERY_RESULT_AVAILABLE)) {
    let q = queries.shift(),
      ms = gl.getQueryParameter(q, gl.QUERY_RESULT) * 0.000001;
    if (ms > 0) gpuTimes.push(ms);
    gl.deleteQuery(q);
  }
  if (queries.length >= 6) return;
  let q = gl.createQuery();
  if (!q) return;
  gl.beginQuery(gpuTimer.TIME_ELAPSED_EXT, q);
  queries.push(q);
  return true;
}
function runTest() {
  if (busy()) {
    if (gl) pending = runTest;
    return;
  }
  bench = true;
  paused = false;
  state = 'benchmark';
  hidePanel();
  release();
  resize(true);
  resetGame(0, false);
  needReset = true;
  resetTimer();
  benchmarkStart = benchMoment = benchNext = benchWarm = 0;
  benchFrames = [];
  for (let q of queries) gl.deleteQuery(q);
  queries = [];
  gpuTimes = [];
  gpuTimer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  $('testHud').hidden = false;
  $('hud').hidden = $('home').hidden = true;
  $('reading').textContent = 'Zahřívám grafiku…';
  $('bar').style.transform = 'scaleX(0)';
  audio.mood(0.65, true);
}
function benchmark(ts, dt) {
  if (!benchWarm) benchWarm = ts;
  if (!benchmarkStart && ts - benchWarm >= 720) benchmarkStart = ts;
  if (benchmarkStart && ts > benchmarkStart) benchFrames.push(dt);
  let t = benchmarkStart ? (ts - benchmarkStart) / 1000 : 0;
  if (t >= 12) {
    report();
    return;
  }
  let orbit = (t * TAU) / 12;
  cam.x = 80 + sin(orbit) * 53;
  cam.y = 50 + sin(orbit * 2) * 7;
  cam.z = 85 + cos(orbit) * 53;
  let tx = 80 + 32 * sin(orbit * 0.95),
    tz = 79 + 27 * cos(orbit),
    ty = 33;
  cam.yaw = Math.atan2(tx - cam.x, cam.z - tz);
  cam.pitch = Math.atan2(ty - cam.y, Math.hypot(cam.x - tx, cam.z - tz));
  while (benchNext < testBursts.length && t >= testBursts[benchNext]) {
    let j = benchNext++;
    if (j === 0) ignite(cores[0]);
    else blast(tx + sin(j * 3.1) * 8, 30, tz + cos(j * 1.67) * 7, j % 4 ? 6.6 : 10, j % 4 ? 1 : 2);
  }
  let timing = benchmarkStart && beginGPU();
  draw();
  if (timing) gl.endQuery(gpuTimer.TIME_ELAPSED_EXT);
  if (benchmarkStart) {
    $('reading').textContent = fmt(12 - t, 1) + ' s   ·   ' + round(fps) + ' FPS';
    $('bar').style.transform = 'scaleX(' + t / 12 + ')';
  }
}
function report() {
  let total = benchFrames.reduce((a, b) => a + b, 0),
    mean = (1000 * benchFrames.length) / total,
    p = quantile(benchFrames, 0.95),
    w = canvas.width,
    h = canvas.height;
  home();
  let message =
    mean >= 120
      ? 'Průměr dosáhl cíle 120 FPS.'
      : mean >= 57 && mean < 64
        ? 'Výsledek odpovídá přibližně 60 Hz. Ověř obnovovací frekvenci obrazovky.'
        : 'Cíle 120 FPS se v tomto testu nepodařilo dosáhnout.';
  modal(
    'report',
    'Výsledek testu',
    '<p>' +
      message +
      '</p>' +
      row('Průměr za celý test', fmt(mean, 1) + ' FPS') +
      row('Doba snímku · 95. percentil', fmt(p) + ' ms') +
      (gpuTimes.length >= 10 ? row('GPU · 95. percentil', fmt(quantile(gpuTimes, 0.95)) + ' ms') : '') +
      row('Snímky / délka testu', benchFrames.length + ' / ' + seconds(total)) +
      row('Od načtení po připravený svět', seconds(worldReady)) +
      row('Konečné rozlišení hry', w + ' × ' + h) +
      '<p class="fine">Pro 120 FPS zbývá na snímek 8,33 ms. Měří se intervaly mezi snímky prohlížeče v popředí. Displej s 60 Hz zobrazí nejvýše 60 různých snímků za sekundu.</p>',
    true,
  );
  add('Spustit znovu', 'restart', runTest, true);
  add('Hlavní nabídka', null, home);
}
function loop(ts) {
  requestAnimationFrame(loop);
  let gap = ts - rafStamp;
  rafStamp = ts;
  if (gap > 1 && gap < 14.5) {
    if (++quickSamples >= 5)
      observedHz = max(observedHz, gap < 9.3 ? 120 : gap < 10.6 ? 100 : gap < 12 ? 90 : 75);
  } else quickSamples = 0;
  if (!ready || (state !== 'play' && state !== 'benchmark')) return;
  let dt = lastT ? ts - lastT : 0;
  lastT = ts;
  if (!firstLaunch && state === 'play') firstLaunch = performance.now() - launchTime;
  adapt(dt);
  acc += min(dt * 0.001, 0.25);
  while (acc >= tick) {
    step(tick);
    acc -= tick;
    if (state === 'end') return;
  }
  if (bench) benchmark(ts, dt);
  else {
    syncCam(dt);
    draw();
    hud();
  }
}
function initWorld() {
  if (!gl) return;
  try {
    let start = performance.now();
    resize(true);
    initRender();
    resetGame(0, false);
    draw();
    // Synchronizační objekt za prvním kompletním snímkem, bez aktivního čekání na GPU.
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    function check() {
      if (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
        requestAnimationFrame(check);
        return;
      }
      if (fence) gl.deleteSync(fence);
      navReady = worldReady = performance.now();
      initTime = worldReady - start;
      ready = true;
      if (pending && current === 'loading') {
        let fn = pending;
        pending = null;
        fn();
      }
    }
    requestAnimationFrame(check);
  } catch (e) {
    console.error(e);
    modal(
      'error',
      'Svět nelze vykreslit',
      '<p>Obnov stránku a zkontroluj hardwarovou akceleraci WebGL 2.</p>',
      false,
      false,
    );
  }
}

function rotate(dx, dy) {
  let gain = settings.sens * 0.00245;
  player.yaw += dx * gain;
  player.pitch = clamp(player.pitch - dy * gain, -1.52, 1.52);
}
function keypress(e) {
  let k = e.code;
  if (k === 'F3' && state === 'play') {
    e.preventDefault();
    debug = !debug;
    return;
  }
  if (k === 'KeyM' && !e.repeat) {
    toggleSound();
    return;
  }
  if (e.repeat) return;
  if (k === 'Escape' || (k === 'KeyP' && (state === 'play' || paused))) {
    e.preventDefault();
    if (state === 'benchmark') home();
    else if (state === 'play') pauseGame();
    else if (current === 'loading') {
      pending = null;
      home();
    } else if (current) dismiss();
    return;
  }
  if (state === 'home' && !current && k === 'Enter' && document.activeElement.tagName !== 'BUTTON') {
    press();
    playMenu();
    return;
  }
  if (state !== 'play') return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft', 'Tab'].includes(k)) e.preventDefault();
  keys[k] = true;
  // Zpracuj i krátké stisky, které celé proběhnou mezi dvěma snímky.
  if (k === 'KeyF') shoot();
  if (k === 'KeyB') place();
  if (k === 'Space') jump();
  if (k === 'KeyQ') dash();
  if (k === 'KeyE') echo();
  if (k === 'KeyV' && free) {
    fly = !fly;
    hint(fly ? 'Let  ·  Mezerník nahoru, C dolů' : 'Let vypnutý', 2);
  }
  if (k === 'KeyR' && free) retry();
}
window.addEventListener('keydown', keypress);
window.addEventListener('keyup', (e) => (keys[e.code] = false));
window.addEventListener('blur', () => {
  releaseKeys();
  if (state === 'play') pauseGame();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'play') pauseGame();
    if (bench) home();
  }
});
window.addEventListener('resize', () => resize());
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener(
  'pointerdown',
  (e) => {
    wasTouch = e.pointerType === 'touch';
  },
  true,
);
canvas.addEventListener('mousedown', (e) => {
  if (state !== 'play' || wasTouch) return;
  e.preventDefault();
  if (!locked) {
    lock();
    drag = true;
  }
  if (e.button === 0) {
    mouseDown = true;
    shoot();
  }
  if (e.button === 2) dash();
  if (e.button === 1) place();
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouseDown = false;
  drag = false;
});
window.addEventListener('mousemove', (e) => {
  if (state === 'play' && (locked || drag) && !wasTouch) rotate(e.movementX, e.movementY);
});
let touchLook = null;
canvas.addEventListener('pointerdown', (e) => {
  if (state === 'play' && wasTouch) {
    touchLook = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (state === 'play' && touchLook && e.pointerId === touchLook.id) {
    rotate((e.clientX - touchLook.x) * 2.1, (e.clientY - touchLook.y) * 2.1);
    touchLook.x = e.clientX;
    touchLook.y = e.clientY;
  }
});
canvas.onlostpointercapture = () => (touchLook = null);
for (let [id, fn] of Object.entries({
  hop: jump,
  leap: dash,
  back: () => echo(),
  build: place,
  fire: shoot,
})) {
  let el = $(id);
  el.onpointerdown = (e) => {
    e.preventDefault();
    if (state !== 'play') return;
    el.setPointerCapture(e.pointerId);
    if (id === 'fire') mouseDown = true;
    fn();
  };
  el.onlostpointercapture = () => {
    if (id === 'fire') mouseDown = false;
  };
}
let pad = $('pad');
function joy(e) {
  let r = pad.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2,
    d = max(34, Math.hypot(x, y));
  touchMove.x = x / d;
  touchMove.y = -y / d;
  pad.firstElementChild.style.transform = 'translate(' + (x / d) * 30 + 'px,' + (y / d) * 30 + 'px)';
}
pad.onpointerdown = (e) => {
  pad.setPointerCapture(e.pointerId);
  joy(e);
};
pad.onpointermove = (e) => {
  if (pad.hasPointerCapture(e.pointerId)) joy(e);
};
pad.onlostpointercapture = () => {
  touchMove.x = touchMove.y = 0;
  pad.firstElementChild.style.transform = '';
};
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  state = 'lost';
  release();
  audio.pause(true);
  modal('lost', 'Přerušení grafiky', '<p>Grafický ovladač přerušil vykreslování.</p>', false, false);
  add('Načíst znovu', null, () => location.reload(), true);
});
initHome();
requestAnimationFrame(loop);
requestAnimationFrame(() => {
  menuReady = performance.now();
  requestAnimationFrame(initWorld);
});
