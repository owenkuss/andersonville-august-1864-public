import assert from 'node:assert/strict'
import test from 'node:test'
import { restAt, watchAt } from '../src/rest.js'

test('sentries look into the yard, pause and turn their shoulders after the head', () => {
  for (let i = 0; i < 54; i++) {
    const phase = i * 0.111
    let previous = watchAt(phase, 0, []),
      rests = 0,
      lead = 0
    for (let frame = 1; frame <= 1800; frame++) {
      const current = watchAt(phase, frame / 60, [])
      assert.ok(Math.abs(current[0]) <= 0.275 && Math.abs(current[2]) <= 0.69)
      assert.ok(current[1] >= 0.18 && current[1] <= 0.4)
      if (current[2] === previous[2]) rests++
      else if (current[0] === previous[0]) lead++
      assert.ok(Math.abs(previous[2] - current[2]) < 0.032)
      previous = current
    }
    assert.ok(rests > 1050 && lead > 25)
  }
})

test('standing movement has rests, gradual transfers and stable phase after long absences', () => {
  for (let i = 0; i < 32; i++) {
    const p = { phase: (6.28 * (i + 0.2)) / 32 }
    let prev = restAt(p, 0, []),
      stopped = 0,
      range = 0
    for (let frame = 1; frame <= 3600; frame++) {
      const now = restAt(p, frame / 60, [])
      if (now[0] === prev[0]) stopped++
      range += Math.abs(now[0] - prev[0])
      for (let j = 0; j < 4; j++) {
        assert.ok(Math.abs(now[j]) <= [0.048, 0.061, 0.425, 0.235][j])
        assert.ok(Math.abs(now[j] - prev[j]) * 60 < [0.075, 0.036, 1.44, 0.54][j])
      }
      prev = now
    }
    assert.ok(stopped > 1800 && range > 0.02)
    restAt(p, 1e5, [])
    assert.deepEqual(restAt(p, 60, []), prev)
  }
})
test('paired men keep a narrower field of gaze, including pairs with index zero', () => {
  const paired = { phase: 2.7, peer: 0 }
  for (let t = 0; t < 50; t += 0.1) {
    const alone = restAt({ phase: paired.phase }, t, [])
    const pair = restAt(paired, t, [])
    assert.ok(Math.abs(pair[2]) <= 0.16)
    assert.ok(Math.abs(pair[2]) <= Math.abs(alone[2]))
    assert.deepEqual(pair.slice(0, 2), alone.slice(0, 2))
  }
})
