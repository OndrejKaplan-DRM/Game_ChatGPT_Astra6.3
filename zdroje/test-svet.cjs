// Ovládání v Chromiu. Vyžaduje Node.js s balíčkem playwright a Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
(async () => {
  const options = {
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-dev-shm-usage'],
  };
  if (process.env.CHROMIUM) options.executablePath = process.env.CHROMIUM;
  else if (fs.existsSync('/usr/bin/chromium')) options.executablePath = '/usr/bin/chromium';
  const browser = await chromium.launch(options);
  const errors = [];
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    p.setDefaultTimeout(50000);
    const game = process.argv[2] || path.resolve(__dirname, '..', 'Voxelizer-T460.html');
    const home = 'http://localhost:3417/';
    p.on('pageerror', (msg) => {
      console.error(msg.stack);
      errors.push(msg.stack);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await p.route('**/*', (r) => {
      if (r.request().url() === home)
        return r.fulfill({ path: game, contentType: 'text/html; charset=utf-8' });
      errors.push(r.request().url());
      return r.abort();
    });
    await p.goto(home);
    await p.click('#mCont');
    await p.waitForFunction(() => window.__vox?.app.world?.spawned);
    const setup = () =>
      p.evaluate(() => {
        const app = (window.app = __vox.app),
          w = (window.w = app.world),
          player = (window.actor = w.player);
        return {
          position: player.p.toArray(),
          spawn: w.startMs,
          requestAt: app.requestAt,
          locked: !!document.pointerLockElement,
          first: w.slots[0],
          slot: w.sel,
          block: w.block,
        };
      });
    const a = await setup();
    console.log('Start', a);
    assert.equal(a.first.id, 'tnt');
    assert.equal(a.block, 20);
    if (!a.locked) await p.click('#clickPlay');
    const draw = async (name) => {
      if (!process.env.PICTURES) return;
      const data = await p.evaluate(() => __vox.snap().split(',')[1]);
      fs.writeFileSync(name + '.png', Buffer.from(data, 'base64'));
    };
    await p.waitForTimeout(1000);
    await p.evaluate(() => {
      app.hold = true;
      app.settings.auto = false;
      app.settings.scale = 0.85;
      app.applySettings();
    });
    const step = async (frames = 1) => p.evaluate((n) => __vox.step(1 / 60, n), frames);
    await step(18);
    await draw('valley');
    await p.keyboard.press('1');
    await step();
    assert.equal(await p.evaluate(() => w.slotItem().id), 'tnt');
    await p.keyboard.press('2');
    await step();
    await p.keyboard.press('p');
    await step(2);
    assert.equal(await p.locator('#hotbar').isVisible(), false);
    await p.keyboard.press('p');
    await step(2);
    assert.equal(await p.locator('#hotbar').isVisible(), true);
    await p.keyboard.down('z');
    await step(45);
    const z = await p.evaluate(() => w.camera.zoom);
    assert.equal(z, 3);
    await p.mouse.wheel(0, -120);
    await p.waitForTimeout(110);
    await step(48);
    const wheel = await p.evaluate(() => [w.camera.zoom, w.sel, w.post.diopter]);
    console.log('Zoom', z, wheel);
    assert.equal(wheel[0], 4);
    assert.equal(wheel[1], 1);
    assert.ok(wheel[2] > 0);
    await draw('four');
    await p.keyboard.up('z');
    await step(48);
    assert.equal(await p.evaluate(() => w.camera.zoom), 1);
    await p.keyboard.down('w');
    await p.keyboard.down('Shift');
    await step(18);
    const move = await p.evaluate(() => [actor.p.toArray(), Math.hypot(actor.v.x, actor.v.z)]);
    console.log('Shift', move);
    assert.ok(move[1] > 6);
    assert.ok(move[0][0] > a.position[0] + 1);
    await p.keyboard.up('Shift');
    await p.keyboard.up('w');
    await step(15);
    await p.keyboard.press('Space');
    await step(24);
    const height = await p.evaluate(() => actor.p.y);
    console.log('Skok', height - move[0][1]);
    assert.ok(height > move[0][1] + 1.6);
    await step(50);
    await p.keyboard.press('f');
    await step();
    await p.keyboard.down('Space');
    await step(15);
    await p.keyboard.up('Space');
    await step(10);
    console.log('Let', await p.evaluate(() => [actor.fly, actor.p.y]));
    assert.ok(await p.evaluate(() => actor.fly));
    await p.mouse.move(640, 360);
    await p.waitForTimeout(140);
    await step(2);
    await p.evaluate(() => {
      actor.p.set(0.3, 30, 0.3);
      actor.yaw = -1.24;
      actor.pitch = -1.24;
      actor.v.set(0, 0, 0);
      actor.applyCamera(w.camera, 0);
    });
    await step(2);
    const base = await p.evaluate(() => {
      const h = w.target();
      return [h, w.planCube(h, w.slotItem().v)];
    });
    console.log('Podklad', base);
    assert.equal(base[1].blocked, false);
    await p.mouse.down({ button: 'right' });
    await p.mouse.up({ button: 'right' });
    await step(2);
    const stack = await p.evaluate(() => {
      let c = w.cubes.at(-1),
        B = __vox.B;
      if (!c) throw Error('Chybí první kostka');
      let [x, y, z, s] = c,
        mat = c[4];
      const hit = (x, y, z, nx, ny, nz) => ({ x, y, z, nx, ny, nz, v: mat });
      const top = hit(x + 1, y + s - 1, z + 4, 0, 1, 0),
        right = hit(x + s - 1, y + 9, z + 8, 1, 0, 0);
      const topPlan = w.planCube(top, B.prkna),
        sidePlan = w.planCube(right, B.cihla);
      if (!w.place(top, B.prkna) || !w.place(right, B.cihla)) throw Error('Selhala stavba');
      const ray = w.lod.ray;
      for (let i = 0; i < 2 * s; i++) {
        if (ray.get(x + 5, y + i, z + 4) !== (i < s ? mat : B.prkna)) throw Error('Mezera ve věži ' + i);
        if (ray.get(x + i, y + 7, z + 5) !== (i < s ? mat : B.cihla)) throw Error('Mezera ve stěně ' + i);
      }
      const starts = w.cubes.slice(-3);
      w.stream.select(w.camera.position);
      return { starts, topPlan, sidePlan, min: Math.min(...Array.from(w.stream.needed, (k) => k.L)) };
    });
    console.log('Kostky', stack);
    const [first, top, side] = stack.starts;
    assert.ok(base[0].y + 1 > first[1] && base[0].y + 1 < first[1] + first[3]);
    assert.deepEqual(top.slice(0, 3), [first[0], first[1] + 20, first[2]]);
    assert.deepEqual(side.slice(0, 3), [first[0] + 20, first[1], first[2]]);
    assert.equal(stack.min, 1);
    assert.deepEqual(first.slice(0, 3), [base[1].x, base[1].y, base[1].z]);
    await p.evaluate(async () => {
      await w.save();
      app.hold = false;
    });
    await p
      .waitForFunction(() => w.stream.stats.pending === 0 || w.stream.stats.visible > 430, null, {
        timeout: 35000,
      })
      .catch(() => {});
    await p.evaluate(() => {
      app.hold = true;
    });
    await draw('built');
    await p.keyboard.press('F2');
    await step(2);
    assert.equal(await p.evaluate(() => app.mode), 'editor');
    const dist = () => p.evaluate(() => app.editor.controls.dist);
    const d0 = await dist();
    await p.mouse.move(640, 350);
    await p.mouse.wheel(0, -100);
    await p.waitForFunction((old) => app.editor.controls.dist < old, d0);
    const d1 = await dist();
    await p.mouse.wheel(0, 100);
    await p.waitForFunction((x) => app.editor.controls.dist > x, d1);
    const d2 = await dist();
    console.log('Dílna', d0, d1, d2);
    assert.ok(Math.abs(d0 - d2) < 1e-5);
    await p.reload();
    await p.click('#mCont');
    await p.waitForFunction(() => window.__vox?.app.world?.spawned);
    await setup();
    const after = await p.evaluate(() => {
      const [x, y, z, s] = w.cubes[0];
      return [
        w.cubes.length,
        w.planCube({ x: x + 2, y: y + 2 * s - 1, z: z + 2, ny: 1, nx: 0, nz: 0 }, __vox.B.kamen).y,
        w.lod.ray.get(x, y + s, z) === __vox.B.prkna,
        app.renderer.getContext().getError(),
      ];
    });
    console.log('Načtení uložených kostek', after);
    assert.deepEqual(after, [3, first[1] + 40, true, 0]);
    assert.deepEqual(errors, []);
    console.log('OK · pohyb, zoom, lišta, stavění, obnovení světa, žádné externí požadavky');
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
