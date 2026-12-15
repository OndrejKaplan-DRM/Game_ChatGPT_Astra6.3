// Izolovaný test herní fyziky. Měří dráhu postavy na rovině při různých časových krocích.
const fs = require('node:fs'),
  vm = require('node:vm'),
  assert = require('node:assert/strict');
const html = fs.readFileSync(require('node:path').resolve(__dirname, '..', 'Voxelizer-T460.html'), 'utf8');
const read = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a)));
const source = read('  var It = ei(1),', '  function VA(') + read('  var St = {', '  dr();');
class z {
  constructor(x = 0, y = 0, z = 0) {
    this.set(x, y, z);
  }
  set(x, y, z) {
    Object.assign(this, { x, y, z });
  }
}
const Player = vm.runInNewContext(source + '\nal;', {
  z,
  ei: (k) => 0.01 * (1 << k),
  Rc: (n) => n === 1,
  be: { mat: [0, 1] },
});
const empty = { state: 2, uni: 0 },
  ground = {
    cyMin: 0,
    cyMax: 500,
    below: 1,
    chunk() {
      return empty;
    },
  };
let world = { sampleP: (x, y, z) => +(y < 0), levels: [null, ground] };
for (const hz of [30, 60, 90, 120, 165]) {
  const p = new Player(world);
  p.p.set(2, 0.0001, 2);
  for (let i = 0; i < 30; i++) p.update(1 / hz, { keys: {} });
  let max = 0;
  for (let i = 0; i < 2 * hz; i++) {
    p.update(1 / hz, { keys: { fwd: true, run: true, jump: i === 0, jumpPressed: i === 0 } });
    max = Math.max(max, p.p.y - 0.0001);
  }
  console.log(
    hz +
      ' Hz · výška skoku ' +
      max.toFixed(4) +
      ' m · sprint ' +
      Math.hypot(p.v.x, p.v.z).toFixed(2) +
      ' m/s',
  );
  assert.ok(p.ground && Math.abs(p.p.y - 0.0001) < 0.00001);
  {
    assert.ok(Math.abs(max - 2.596) < 0.006);
    assert.ok(Math.abs(p.v.z + 10.8) < 0.001);
  }
}
