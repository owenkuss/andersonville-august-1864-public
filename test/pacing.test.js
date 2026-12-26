import test from 'node:test'
import assert from 'node:assert/strict'
import { InstancedBufferGeometry } from 'three'
import { makeWorld, poseAt } from '../src/world.js'
import { travelAt, walkCycle, facingAt, pace, pivotHeading } from '../src/pacing.js'
import { gaitAt, contactsAt, pivotAnkle } from '../src/postures.js'
import { distantSlots } from '../src/distance.js'

test('walkers vary their pace, stop before turning and pivot with alternating feet', () => {
  const speeds = new Set()
  for (const phase of [0.1, 0.34, 0.62, 1.72, 2.1, 4.89]) {
    speeds.add(pace(phase))
    let previous = travelAt(phase)
    const steps = new Set()
    let paused = 0
    for (let i = 1; i < 2501; i++) {
      const time = i * 0.01,
        wave = walkCycle(phase, time)
      const travel = travelAt(wave),
        a = facingAt(wave)
      assert.ok(Math.abs(travel - previous) < 0.016)
      assert.ok(Math.abs(travel) <= 2.5)
      if (Math.abs(travel) === 2.5) paused++
      if (a > 0.0001 && a < Math.PI - 0.0001) {
        assert.equal(Math.abs(travel), 2.5)
        const gait = gaitAt(phase, time, [])
        assert.ok(gait[1] * gait[3] === 0)
        if (gait[1] > 0.04) steps.add('left')
        if (gait[3] > 0.04) steps.add('right')
      }
      previous = travel
    }
    assert.ok(paused > 270 && paused < 800)
    assert.equal(steps.size, 2)
  }
  assert.equal(speeds.size, 6)
})

test('one sole holds its position and heading throughout each of four turning steps', () => {
  for (const end of [Math.PI / 2, 1.5 * Math.PI]) {
    let previous = [null, null],
      swings = 0
    const phase = 0.712,
      scale = 1.053
    for (let n = -300; n <= 300; n++) {
      const wave = end + n / 1000
      const angle = facingAt(wave)
      const step = gaitAt(phase, (wave - phase) / pace(phase), [])
      const headings = [pivotHeading(angle, 0), pivotHeading(angle, 1)]
      const feet = contactsAt(0, phase, scale, angle, 10, travelAt(wave), step, [], ...headings)
      assert.ok(step[1] === 0 || step[3] === 0)
      for (const side of [0, 1]) {
        const delta = headings[side] - angle
        assert.ok(Math.abs(delta) < 0.9)
        assert.ok(Math.abs(pivotAnkle(phase, side, delta)) < 0.11)
        if (step[side * 2 + 1] > 1e-12) {
          if (previous[side]) swings++
          previous[side] = null
          continue
        }
        const now = [headings[side], feet[2 * side], feet[2 * side + 1]]
        if (previous[side]) now.forEach((v, j) => assert.ok(Math.abs(v - previous[side][j]) < 1e-9))
        previous[side] = now
      }
    }
    assert.equal(swings, 4)
  }
})

test('near and distant walkers share elevation and heading through every turn', () => {
  const world = makeWorld(),
    geo = new InstancedBufferGeometry()
  const update = distantSlots(geo, world.people)
  const { home, style } = geo.attributes
  const movers = world.people.filter((p) => p.pose === 2)
  const initial = home.getZ(0)
  for (const time of [0, 1, 5, 10.73, 26.4, 1589, 20034]) {
    update(time)
    for (const p of movers) {
      const { x, y, z, angle } = poseAt(p, time, {})
      const i = p.id
      assert.deepEqual(
        [home.getX(i), home.getY(i), home.getZ(i), style.getW(i)],
        [x, y, z, angle].map(Math.fround),
      )
    }
    assert.equal(home.getZ(0), initial)
    for (const a of [style, home]) {
      assert.equal(a.updateRanges.length, 1)
      assert.equal(a.updateRanges[0].count, 4 * movers.length)
    }
  }
})
