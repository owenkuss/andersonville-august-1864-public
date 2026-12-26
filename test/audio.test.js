import test from 'node:test'
import assert from 'node:assert/strict'
import { localSound, panAt } from '../src/audio.js'
import { branch } from '../src/world.js'

test('water pans smoothly through centre and weakens away from the bank', () => {
  const world = { grid: { near() {} } }
  const water = (d, yaw) => localSound({ x: 0, z: branch(0) - d, yaw }, world, 0).water
  assert.ok(water(5, Math.PI / 2).pan < 0)
  assert.ok(water(5, -Math.PI / 2).pan > 0)
  assert.equal(Math.abs(water(0, Math.PI).pan), 0)
  assert.ok(Math.abs(water(0.001, Math.PI / 2).pan) < 0.001)
  assert.ok(water(3, 0).gain > water(24, 0).gain)
  assert.ok(panAt(0, 5, 0) > 0 && panAt(Math.PI, 5, 0) < 0)
})
test('only local anonymous activity influences rustle and crowd positioning', () => {
  const positions = [
    { x: 2, z: 1, id: 0, pose: 1, task: 'wash' },
    { x: -1, z: 0, id: 1, profile: {}, pose: 2 },
    { x: 40, z: 0, id: 2, pose: 1 },
  ]
  const world = {
    grid: {
      near(x, z, r, visit) {
        positions.forEach(visit)
      },
    },
  }
  const mix = localSound({ x: 0, z: 0, yaw: 0 }, world, 0)
  assert.ok(mix.motion.pan > 0 && mix.motion.wash)
  assert.ok(mix.crowd[0].gain > mix.crowd[1].gain)
  assert.equal(mix.crowd[1].gain, mix.crowd[2].gain)
  assert.equal(mix.crowd[1].pan, 0)
  assert.ok(localSound({ x: 0, z: 0, yaw: Math.PI }, world, 0).crowd[0].pan < 0)
})

import { plantedSince, pace } from '../src/pacing.js'
import { gaitAt } from '../src/postures.js'

test('spatial contacts alternate with the visible gait without extra sounds during turns', () => {
  const phase = 0,
    cycle = (2 * Math.PI) / pace(phase)
  for (const fps of [8, 15, 60]) {
    let count = 0,
      last = -Infinity,
      left = true
    for (let i = 0; i <= Math.ceil(cycle * fps); i++) {
      const time = i / fps
      if (plantedSince(phase, time - 1 / fps, time)) {
        if (time - last > 2) left = true // Turn in place omitted the contact at the endpoint.
        const feet = gaitAt(phase, time, [])
        assert.ok(feet[left ? 1 : 3] < 1e-5 && feet[left ? 0 : 2] > 0)
        left = !left
        last = time
        count++
      }
    }
    assert.equal(count, 19)
  }
  assert.equal(plantedSince(phase, -0.5, 0.01), false)
  assert.equal(plantedSince(phase, 0.01, 0.01), false)
})

test('only the closest audible anonymous step is panned and attenuated', () => {
  const p = { id: 3, x: 2, z: 0, pose: 2, phase: 0 }
  const others = [{ ...p, x: 1, profile: {} }, { ...p, x: -4 }, { ...p, x: -0.1 }, p]
  const world = {
    grid: {
      near(x, z, r, visit) {
        others.forEach(visit)
      },
    },
  }
  const mix = (yaw) => localSound({ x: 0, z: 0, yaw }, world, 0.01, -0.04)
  assert.ok(mix(0).step.pan > 0.5)
  assert.ok(mix(Math.PI).step.pan < -0.5)
  const level = mix(0).step.level
  p.x = 3.5
  assert.ok(mix(0).step.level < level)
  assert.equal(localSound({ x: 0, z: 0, yaw: 0 }, world, 0.01).step, null)
})
