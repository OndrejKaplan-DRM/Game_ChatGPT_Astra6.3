// Zvuky i nástroje vzniknou jednou v paměti. Za běhu je přehrává zvukové vlákno.
const audio = (() => {
  const bank = Object.create(null),
    last = Object.create(null);
  let ctx,
    fx,
    music,
    duck,
    sfxOn = true,
    musicOn = true,
    paused = false;
  let playing = false,
    target = 0,
    energy = 0,
    next = 0,
    step = 0,
    timer = 0;
  let voices = 0,
    chain = 0,
    lastChain = -10,
    blast = 0;
  const clip = (x) => Math.max(0, Math.min(1, x));
  // První syntéza využije jiné jádro, když prohlížeč umožní lokální worker.
  function palette() {
    const hz = 24000,
      rad = (Math.PI * 2) / hz,
      abs = Math.abs,
      exp = Math.exp;
    const patches = Object.create(null);
    function sample(name, length, volume, patch, interval = 0.05) {
      patches[name] = { length, volume, patch, interval };
    }
    function bake(name) {
      const spec = patches[name],
        n = Math.round(spec.length * hz);
      const out = new Float32Array(n);
      let seed = 43 + n;
      function random() {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return (seed >>> 0) * 2.3283064365386963e-10;
      }
      // Klouzání výšky a dozvuk používají rekurence místo exponenciál pro každý vzorek.
      function tone(at, f0, f1, length, gain, sweep = 0.028, attack = 0.003) {
        let i = Math.round(at * hz),
          end = Math.min(n, i + length * hz);
        let phase = 0,
          base = f1 * rad,
          diff = (f0 - f1) * rad;
        const q = exp(-1 / (hz * sweep)),
          decay = exp(-5 / (hz * length)),
          rise = 1 / (hz * attack);
        for (let a = 0; i < end; i++, a += rise) {
          out[i] += Math.sin(phase) * gain * Math.min(a, 1);
          phase += base + diff;
          diff *= q;
          gain *= decay;
        }
      }
      function air(at, length, gain, hi0, hi1, lo, attack = 0.002) {
        let i = Math.round(at * hz),
          end = Math.min(n, i + length * hz);
        let low = 0,
          sub = 0,
          k = 1 - exp(-rad * hi0);
        const stop = 1 - exp(-rad * hi1),
          hp = 1 - exp(-rad * lo);
        const q = 6 / (hz * length),
          decay = exp(-4.4 / (hz * length)),
          rise = 1 / (hz * attack);
        for (let a = 0; i < end; i++, a += rise) {
          low += k * (2 * random() - 1 - low);
          sub += hp * (low - sub);
          out[i] += (low - sub) * gain * Math.min(a, 1);
          gain *= decay;
          k += (stop - k) * q;
        }
      }
      function bell(t, f, len, v) {
        tone(t, f * 1.007, f, len, v, 0.016, 0.006);
        tone(t, f * 2.005, f * 2.005, len * 0.6, v * 0.31);
        tone(t, f * 3.99, f * 3.99, len * 0.2, v * 0.09);
      }
      spec.patch(tone, air, bell, random);
      let peak = 0.001;
      for (let i = 0; i < n; i++) peak = Math.max(peak, abs(out[i]));
      for (let i = 0; i < n; i++) out[i] *= Math.min(1, (n - i - 1) / 80) / peak;
      return out;
    }

    // Úder, tlaková vlna, dlouhý spodní dozvuk a drobné odrazy úlomků.
    for (let j = 0; j < 3; j++)
      sample(
        'blast' + j,
        1.57 + j * 0.07,
        0.76,
        (t, a, b, r) => {
          t(0, 269, 47 - j * 3, 1.06, 0.94, 0.031);
          t(0.024, 114, 34, 1.44, 0.54, 0.095, 0.035);
          t(0.003, 550, 108, 0.18, 0.38, 0.011);
          a(0, 0.13, 1.4, 9400, 1100, 440, 0.0006);
          a(0.009, 0.51, 2.45, 4900, 510, 86, 0.008);
          a(0.012, 1.5, 3.5, 1350, 130, 39, 0.027);
          for (let i = 0; i < 4; i++)
            a(0.067 + i * 0.12 + r() * 0.052, 0.75, 1.33 / (i + 1), 1290, 181, 50, 0.011);
          for (let i = 0; i < 14; i++) {
            const dt = 0.1 + r() * 0.78,
              f = 810 + r() * 2420;
            a(dt, 0.024 + r() * 0.067, 0.28 * (1 - dt), 7200, 1600, 1210, 0.0006);
            if (i & 1) t(dt, f, f * 0.71, 0.082, 0.075 * (1 - dt));
          }
        },
        0.049,
      );
    sample('pulse', 0.43, 0.37, (t, a, b) => {
      t(0, 890, 130, 0.33, 0.71, 0.042);
      t(0.004, 210, 62, 0.32, 0.91);
      a(0, 0.19, 0.82, 6600, 520, 425);
      b(0.038, 740, 0.25, 0.22);
      b(0.115, 370, 0.29, 0.16);
    });
    sample(
      'chain',
      0.69,
      0.29,
      (t, a, b) => {
        t(0, 1110, 185, 0.19, 0.57);
        a(0, 0.13, 0.57, 4100, 900, 362);
        b(0.008, 370, 0.66, 0.72);
        b(0.046, 554.37, 0.42, 0.43);
      },
      0.058,
    );
    sample('jump', 0.34, 0.18, (t, a) => {
      t(0, 122, 392, 0.29, 0.45, 0.096, 0.016);
      a(0, 0.34, 1.3, 330, 2200, 87, 0.026);
    });
    sample(
      'land',
      0.26,
      0.21,
      (t, a) => {
        t(0, 129, 58, 0.24, 0.84);
        a(0, 0.22, 1.8, 1310, 410, 77);
        a(0.034, 0.13, 0.68, 2700, 620, 410);
      },
      0.085,
    );
    sample('dash', 0.53, 0.32, (t, a) => {
      a(0, 0.53, 2, 490, 5300, 351, 0.064);
      a(0.1, 0.31, 1, 2990, 370, 140);
      t(0.023, 146, 370, 0.38, 0.34, 0.16, 0.058);
      t(0.099, 220, 56, 0.35, 0.58);
    });
    sample(
      'hit',
      0.37,
      0.36,
      (t, a) => {
        t(0, 385, 82, 0.33, 0.87);
        t(0.026, 340, 75, 0.32, 0.57);
        a(0, 0.22, 1.28, 7300, 270, 258);
      },
      0.085,
    );
    sample(
      'collect',
      1.01,
      0.33,
      (t, a, b) => {
        [493.88, 739.99, 987.77, 1108.73].forEach((f, i) => b(i * 0.067, f, 0.63 + 0.05 * i, 1 - i * 0.11));
      },
      0.078,
    );
    sample('tick', 0.13, 0.15, (t, a) => {
      t(0, 1380, 880, 0.13, 0.66, 0.006);
      a(0, 0.043, 0.62, 7400, 3100, 2370);
    });
    sample('ui', 0.13, 0.14, (t, a, b) => b(0, 740, 0.126, 1));
    sample(
      'win',
      2.84,
      0.43,
      (t, a, b) => {
        [369.99, 440, 554.37, 659.25, 739.99, 880, 1108.73, 1174.66].forEach((f, i) =>
          b(i * 0.103 + (i === 7 ? 0.09 : 0), f, i < 7 ? 0.94 : 1.9, 0.7),
        );
        [146.83, 220, 293.66, 369.99, 554.37].forEach((f) => t(0.79, f * 0.99, f, 2, 0.46, 0.06, 0.075));
      },
      0.6,
    );
    sample(
      'lose',
      2.23,
      0.35,
      (t, a, b) => {
        [440, 369.99, 293.66, 246.94].forEach((f, i) => b(0.22 * i, f, 1.48, 0.55));
        t(0.63, 130, 123.47, 1.53, 0.5, 0.15, 0.12);
      },
      0.6,
    );

    sample('pad', 3.52, 0.061, (t, a) => {
      [219.62, 220.38, 330.11, 440.25].forEach((f, i) =>
        t(0, f, f, 3.52, [1, 0.87, 0.32, 0.19][i], 0.08, 0.28),
      );
      a(0.11, 3, 0.11, 1200, 320, 170, 0.37);
    });
    sample('pluck', 1.29, 0.077, (t, a, b) => {
      b(0, 440, 1.25, 0.78);
      t(0.007, 441, 441, 0.89, 0.38, 0.01, 0.028);
    });
    sample('bass', 0.88, 0.104, (t) => {
      t(0, 119, 110, 0.86, 1, 0.016, 0.013);
      t(0, 220, 220, 0.73, 0.36, 0.01, 0.014);
      t(0, 330, 330, 0.51, 0.12, 0.01, 0.009);
    });
    sample('kick', 0.47, 0.16, (t, a) => {
      t(0, 188, 50, 0.46, 1, 0.019);
      a(0, 0.049, 0.37, 3200, 600, 110);
    });
    sample('rim', 0.24, 0.057, (t, a) => {
      t(0, 245, 180, 0.17, 0.49);
      a(0, 0.24, 1.21, 5200, 1500, 720);
      a(0.024, 0.17, 0.91, 5900, 2700, 1660);
    });
    sample('hat', 0.15, 0.032, (t, a) => a(0, 0.15, 1, 9700, 4800, 4200));

    return { hz, patches, bake };
  }

  const { hz, patches, bake } = palette();
  const pcm = Object.create(null);
  function preload() {
    let url;
    function fallback() {
      if (!window.requestIdleCallback) return;
      const queue = Object.keys(patches);
      requestIdleCallback(function fill(deadline) {
        while (queue.length && deadline.timeRemaining() > 2) {
          const name = queue.shift();
          if (!bank[name] && !pcm[name]) pcm[name] = bake(name);
        }
        if (queue.length) requestIdleCallback(fill);
      });
    }
    function generate(factory) {
      const { patches, bake } = factory();
      const data = {};
      for (const name in patches) data[name] = bake(name);
      self.postMessage(
        data,
        Object.values(data).map((a) => a.buffer),
      );
      self.close();
    }
    try {
      url = URL.createObjectURL(
        new Blob(['(', generate.toString(), ')(', palette.toString(), ')'], { type: 'text/javascript' }),
      );
      const worker = new Worker(url);
      worker.onmessage = (e) => {
        for (const name in e.data) if (!bank[name]) pcm[name] = e.data[name];
      };
      worker.onerror = (e) => {
        e.preventDefault();
        fallback();
      };
    } catch {
      fallback();
    } finally {
      if (url) URL.revokeObjectURL(url);
    }
  }
  setTimeout(preload, 0);
  function buffer(name) {
    const data = pcm[name] || bake(name);
    const buf = ctx.createBuffer(1, data.length, hz);
    buf.getChannelData(0).set(data);
    delete pcm[name];
    return (bank[name] = buf);
  }

  function voice(name, bus, when, gain, pan = 0, speed = 1) {
    if (gain < 0.002) return;
    const source = ctx.createBufferSource(),
      level = ctx.createGain();
    source.buffer = bank[name] || buffer(name);
    source.playbackRate.value = speed;
    level.gain.value = patches[name].volume * gain;
    source.connect(level);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      level.connect(p);
      p.connect(bus);
    } else level.connect(bus);
    if (bus === fx) {
      voices++;
      source.onended = () => voices--;
    }
    source.start(when);
  }

  // Osm taktů. Rozložené akordy střídají akcenty a při vyšším napětí zhoustne rytmus.
  const chords = [
    [35, 54, 59, 62, 66, 69, 73],
    [31, 55, 59, 62, 66, 69, 71],
    [38, 54, 57, 62, 64, 69, 73],
    [33, 52, 57, 61, 64, 69, 71],
    [35, 54, 59, 62, 66, 69, 74],
    [31, 55, 59, 62, 67, 69, 74],
    [40, 55, 59, 62, 64, 67, 71],
    [33, 52, 57, 62, 64, 69, 73],
  ];
  const phrases = [
    [2, 0, 4, 0, 3, 0, 5, 4],
    [3, 0, 2, 4, 0, 5, 0, 6],
    [4, 0, 3, 0, 2, 0, 4, 0],
    [3, 2, 0, 4, 0, 6, 5, 0],
  ];
  const pitch = (note, base) => 2 ** ((note - base) / 12);
  function schedule() {
    if (!ctx || paused || !musicOn || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    next = Math.max(next, now + 0.006);
    while (next < now + 0.167) {
      energy += ((playing ? target : 0) - energy) * 0.24;
      const bar = step >> 3,
        j = step & 7,
        c = chords[bar % 8];
      const p = phrases[(bar + (bar >> 3)) % 4][j];
      const beat = 30 / (99 + energy * 26);
      const when = next + (j & 1 ? beat * 0.052 : 0);
      if (!j) {
        voice('pad', music, when, 0.88, -0.34, pitch(c[1], 57));
        voice('pad', music, when + 0.047, 0.78, 0.34, pitch(c[3], 57));
      }
      if (p && (playing || !(j & 1))) {
        voice(
          'pluck',
          music,
          when,
          (j & 1 ? 0.61 : 0.93) * (playing ? 1 : 0.72),
          (((j + bar) % 3) - 1) * 0.4,
          pitch(c[p], 69),
        );
        if (j === 2 || j === 5) voice('pluck', music, when + beat * 1.5, 0.23, 0.52, pitch(c[p], 69));
      }
      if (playing) {
        if (!j || j === 4 || (energy > 0.48 && j === 7))
          voice('bass', music, when, j ? 0.84 : 1, 0, pitch(c[0] + (j === 7 ? 7 : 0), 45));
        if (!j || (energy > 0.17 && j === 4) || (energy > 0.7 && j === 3))
          voice('kick', music, when, 0.61 + 0.39 * energy);
        if (j === 2 || j === 6) voice('rim', music, when, 0.49 + 0.45 * energy, -0.17);
        if (j & 1 || energy > 0.67)
          voice('hat', music, when, (j & 1 ? 0.95 : 0.42) * (0.36 + 0.63 * energy), 0.22, 1 + 0.03 * j);
      }
      next += beat;
      step++;
    }
  }
  function update() {
    if (!ctx) return;
    fx.gain.setTargetAtTime(sfxOn && !paused ? 0.94 : 0, ctx.currentTime, 0.012);
    music.gain.setTargetAtTime(musicOn && !paused ? 0.87 : 0, ctx.currentTime, 0.036);
    if (musicOn && !paused && !timer) {
      schedule();
      timer = setInterval(schedule, 83);
    } else if ((!musicOn || paused) && timer) {
      clearInterval(timer);
      timer = 0;
    }
  }
  function init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      try {
        ctx = new AC({ latencyHint: 'interactive' });
      } catch {
        return;
      }
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.ratio.value = 12;
      limiter.knee.value = 6;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.14;
      fx = ctx.createGain();
      music = ctx.createGain();
      duck = ctx.createGain();
      const output = ctx.createGain();
      output.gain.value = 0.88;
      music.connect(duck);
      duck.connect(limiter);
      fx.connect(limiter);
      limiter.connect(output);
      output.connect(ctx.destination);
      update();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  function play(event, intensity = 1, pan = 0) {
    if (!ctx || !sfxOn || paused || !(intensity > 0)) return;
    if (voices >= 22 && event !== 'win' && event !== 'lose' && event !== 'collect') return;
    const now = ctx.currentTime,
      name = event === 'blast' ? 'blast' + blast : event;
    if (!patches[name] || now - last[event] < patches[name].interval) return;
    last[event] = now;
    let rate = 1;
    if (event === 'chain') {
      chain = now - lastChain > 1.3 ? 0 : (chain + 1) % 8;
      lastChain = now;
      rate = pitch([0, 3, 5, 7, 10, 12, 15, 17][chain], 0);
    } else if (event === 'blast') {
      blast = (blast + 1) % 3;
      rate = 1.15 - 0.23 * clip(intensity) + 0.13 * Math.random();
      duck.gain.cancelScheduledValues(now);
      duck.gain.setTargetAtTime(1 - 0.52 * clip(intensity), now, 0.012);
      duck.gain.setTargetAtTime(1, now + 0.1, 0.23);
    } else if (event === 'pulse' || event === 'land' || event === 'hit') rate = 0.95 + Math.random() * 0.1;
    voice(name, fx, now, Math.min(1.35, intensity), pan, rate);
  }
  return {
    init,
    play,
    settings(sfx, tunes) {
      sfxOn = !!sfx;
      musicOn = !!tunes;
      update();
    },
    mood(tension, active) {
      target = clip(tension);
      playing = !!active;
    },
    pause(flag) {
      paused = !!flag;
      update();
    },
  };
})();
