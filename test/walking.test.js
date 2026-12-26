import { Walking } from '../src/walking.js'
import { branch } from '../src/world.js'
import assert from 'node:assert/strict'
import test from 'node:test'

function travel(fps, hold, keys = ['KeyW'], start = -80, reduced = false) {
  const walk = new Walking(),
    pos = { x: 0, z: start, yaw: Math.PI }
  const world = {
    walk(p, x, z) {
      assert.ok(Math.hypot(x, z) < 0.031)
      p.x += x
      p.z += z
    },
  }
  const steps = [],
    audio = {
      step(wet) {
        steps.push(wet)
      },
    }
  const advance = (t) => walk.advance(t, pos, world, audio, reduced)
  for (const key of keys) walk.change(key, true, 0, pos, world, audio, reduced)
  let max = 0
  for (let t = 1000 / fps; t < hold; t += 1000 / fps) {
    advance(t)
    max = Math.max(max, Math.abs(walk.bob))
  }
  for (const key of keys) walk.change(key, false, hold, pos, world, audio, reduced)
  for (let t = hold + 1000 / fps; t <= hold + 1500; t += 1000 / fps) advance(t)
  return { distance: Math.hypot(pos.x, pos.z - start), steps, max }
}
test('WASD tap, coast and diagonal distances are consistent even below 10 fps', () => {
  for (const fps of [5, 9, 24, 60, 144]) {
    for (const hold of [34, 640, 3200]) {
      const expected = (hold * 1.82) / 1000
      for (const keys of [['KeyA'], ['KeyW', 'KeyA'], ['KeyS'], ['KeyD']]) {
        const { distance, steps } = travel(fps, hold, keys)
        assert.ok(Math.abs(distance - expected) < 0.00001)
        assert.equal(steps.length, Math.floor(expected / 0.86))
        assert.ok(!steps.some(Boolean))
      }
    }
  }
})
test('mud, reduced motion, opposing keys and clearing during pause stay independent', () => {
  const wet = travel(24, 1000, ['KeyW'], branch(0) - 0.52, true)
  assert.ok(Math.abs(wet.distance - 1.05) < 0.00001)
  assert.deepEqual(wet.steps, [true])
  assert.equal(wet.max, 0)
  assert.equal(travel(5, 800, ['KeyS', 'KeyW']).distance, 0)
  assert.ok(travel(60, 920).max > 0.004)
  const w = new Walking(),
    pos = { x: 0, z: 0, yaw: 0 }
  w.change('KeyW', true, 0, pos)
  w.clear()
  w.advance(10000, pos)
  assert.equal(pos.z, 0)
})
