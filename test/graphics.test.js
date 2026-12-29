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
test('failed automatic upgrades wait longer without delaying a necessary downgrade', () => {
  const q = new Quality(AUTO)
  const slow = () => assert.equal(feed(q, 30, 100), 1)
  const fast = (seconds) => feed(q, 50 * seconds, 20)
  slow()
  assert.equal(fast(8), 1)
  slow()
  assert.equal(fast(8), 0)
  assert.equal(q.level, 0)
  assert.equal(fast(7), 1)
  slow()
  slow()
  assert.equal(q.level, -1)
  // Reduced can recover into Low at the original speed.
  assert.equal(fast(8), 1)
  assert.equal(fast(27), 0)
  assert.equal(fast(2), 1)
  assert.equal(q.level, 1)
  // A sustained recovery clears the earlier penalty.
  fast(7)
  slow()
  assert.equal(fast(8), 1)
})
test('manual selection clears retry history and cannot switch itself', () => {
  const q = new Quality(AUTO)
  feed(q, 30, 100)
  feed(q, 400, 20)
  feed(q, 30, 100)
  q.select(2)
  assert.equal(feed(q, 200, 100), 0)
  assert.equal(q.level, 2)
  q.select(AUTO)
  feed(q, 30, 100)
  assert.equal(feed(q, 400, 20), 1)
})
test('two minutes with a slow Balanced preset does not keep cycling every ten seconds', () => {
  const q = new Quality(AUTO)
  let elapsed = 0,
    changes = 0
  while (elapsed < 120000) {
    const ms = q.level === 1 ? 56 : 17
    elapsed += ms
    if (q.sample(ms)) changes++
  }
  assert.ok(changes <= 9)
  assert.ok(changes >= 7)
  assert.equal(q.level, 0)
})
test('small high-density views gain detail without raising fallback or desktop budgets', () => {
  for (const [w, h] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [412, 915],
  ]) {
    const q = new Quality(AUTO)
    const balanced = q.ratio(3, w, h)
    assert.ok(balanced > 1.1 && balanced <= 1.25)
    assert.equal(q.ratio(1, w, h), 1)
    assert.equal(q.ratio(3, 1280, 720), 1)
    feed(q, 40, 100)
    assert.equal(q.ratio(3, w, h), Math.min(0.75, 720 / h))
    feed(q, 40, 100)
    assert.equal(q.ratio(3, w, h), Math.min(0.57, 540 / h))
    q.select(2)
    assert.ok(q.ratio(3, w, h) > 1.5 && q.ratio(3, w, h) <= 2)
    assert.equal(q.ratio(2, 1280, 720), 1.5)
  }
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
