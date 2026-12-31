import assert from 'node:assert/strict'
import test from 'node:test'
import { restAt, watchAt, seatedLook } from '../src/rest.js'

test('seated glances pause, respect supported postures and replay independently of frame rate', () => {
  for (const stance of [3, 4, 5, 6]) {
    for (const phase of [0.008, 1.017, 2.4, 5.92]) {
      let previous = seatedLook(phase, 0, stance, []),
        still = 0,
        changes = 0
      const start = seatedLook(phase, 2.56, stance, [])
      for (let i = 1; i <= 900; i++) {
        const sample = seatedLook(phase, i / 30, stance, [])
        assert.ok(Math.abs(sample[2]) <= (stance === 5 ? 0.055 : 0.37))
        assert.ok(sample[3] >= 0.05 && sample[3] <= 0.73)
        if (stance === 5) assert.ok(sample[3] >= 0.39 && sample[3] <= 0.464)
        assert.ok(Math.abs(sample[2] - previous[2]) < 0.032 && Math.abs(sample[3] - previous[3]) < 0.011)
        if (sample[2] === previous[2]) still++
        else changes++
        previous = sample
      }
      assert.ok(still > 450 && changes > 50)
      assert.deepEqual(seatedLook(phase, 2.56, stance, []), start)
    }
  }
})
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
test('pairs alternate looking away and facing each other without moving their feet', () => {
  const p = { phase: 1.61, peer: 0, peerTurn: 0.36, peerPitch: -0.19 }
  let direct = 0,
    away = 0,
    previous = restAt(p, 0, [], 0.2)
  for (let frame = 1; frame <= 3600; frame++) {
    const t = frame / 60,
      pose = restAt(p, t, [], 0.2)
    const still = restAt({ phase: p.phase, peer: 0 }, t, [], 0.2)
    assert.deepEqual(pose.slice(0, 2), still.slice(0, 2))
    if (Math.abs(pose[2] - p.peerTurn) < 1e-7 && Math.abs(pose[3] - p.peerPitch) < 1e-7) direct++
    if (pose[2] === still[2] && pose[3] === still[3]) away++
    for (const i of [2, 3]) assert.ok(Math.abs(pose[i] - previous[i]) < 0.026)
    previous = pose
  }
  assert.ok(direct > 600 && away > 600)
  restAt(p, 1e5, [], 0.2)
  assert.deepEqual(restAt(p, 60, [], 0.2), previous)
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
