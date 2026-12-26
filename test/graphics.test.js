import test from 'node:test'
import assert from 'node:assert/strict'
import { Quality, AUTO } from '../src/graphics.js'
function feed(q, count, dt) {
  let changes = 0
  for (let i = 0; i < count; i++) if (q.sample(dt)) changes++
  return changes
}
test('adaptive graphics reduce sustained load and recover gradually', () => {
  const q = new Quality(AUTO)
  assert.equal(q.level, 1)
  feed(q, 100, 16)
  q.sample(3500)
  feed(q, 100, 16)
  assert.equal(q.level, 1)
  assert.equal(feed(q, 40, 70), 1)
  assert.equal(q.level, 0)
  assert.equal(feed(q, 70, 125), 1)
  assert.equal(q.level, -1)
  assert.equal(feed(q, 400, 16), 0)
  assert.equal(feed(q, 100, 16), 1)
  assert.equal(q.level, 0)
  assert.equal(feed(q, 1200, 16), 1)
  assert.equal(q.level, 1)
})
test('manual options stay fixed and large displays respect the pixel budget', () => {
  for (const level of [0, 1, 2]) {
    const q = new Quality(level)
    assert.equal(feed(q, 500, 150), 0)
    assert.equal(feed(q, 1000, 10), 0)
    assert.equal(q.level, level)
    const ratio = q.ratio(2, 5120, 1440)
    assert.ok(5120 * 1440 * ratio ** 2 <= ([720, 1080, 1536][level] ** 2 * 16) / 9 + 0.1)
  }
  const q = new Quality(AUTO)
  feed(q, 24, 100)
  q.restart()
  assert.equal(feed(q, 11, 100), 0)
  q.select(2)
  assert.equal(q.label, 'High')
})
import { meshRadius } from '../src/outer-crowd.js'
import { figure } from '../src/figure.js'
test('projected crowd radius respects quality, resolution and field of view', () => {
  for (const level of [-1, 0, 1, 2]) {
    let last = 0
    for (const h of [200, 360, 540, 720, 1080, 1536, 2160]) {
      const r = meshRadius(level, h, 65)
      assert.ok(r >= [17, 23, 35, 48][level + 1] && r <= [40, 58, 99, 134][level + 1])
      assert.ok(r >= last && r <= meshRadius(level, h, 48))
      last = r
    }
  }
  assert.equal(meshRadius(1, 720, 65), 46)
})
test('every outer stance has head covering geometry, one shared crown and a small budget', () => {
  for (let i = 0; i < 7; i++) {
    const g = figure(i, 0)
    const part = g.attributes.part
    let crown = 0
    for (let j = 0; j < part.count; j++) if (part.getX(j) === 5) crown++
    assert.equal(crown, 30)
    assert.ok(g.index.count / 3 <= 200)
  }
})
