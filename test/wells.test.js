import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { wellParts, shaft, wellSurface } from '../src/wells.js'
import { makeGround } from '../src/ground.js'
import { makeWorld } from '../src/world.js'

test('the well has inward-facing earth and a closed dark interior at every angle', () => {
  const g = shaft(),
    m = new T.Mesh(g, new T.MeshBasicMaterial())
  for (let i = 0; i < 128; i++) {
    const angle = (i * Math.PI) / 64
    const ray = new T.Raycaster(
      new T.Vector3(0, -0.28, 0),
      new T.Vector3(Math.sin(angle), 0, Math.cos(angle)),
    )
    const [hit] = ray.intersectObject(m)
    assert.ok(hit.distance > 0.47 && hit.distance < 0.58)
    ray.ray.origin.set(0.38 * Math.sin(angle), 0.2, 0.38 * Math.cos(angle))
    ray.ray.direction.set(0, -1, 0)
    assert.ok(ray.intersectObject(m)[0].point.y < -1.8)
  }
  assert.ok(g.index.count / 3 < 900)
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
})
test('only the tiles sharing the mouth use a cutout, even across a corner', () => {
  const original = new T.MeshStandardMaterial()
  const select = wellSurface(original, [1, 2])
  const box = (x, z) => new T.Box3(new T.Vector3(x, 0, z), new T.Vector3(x + 1, 1, z + 1))
  const clipped = select(box(0, 1))
  assert.notEqual(clipped, original)
  assert.equal(select(box(1, 2)), clipped)
  assert.equal(select(box(2, 2)), original)
  assert.equal(wellSurface(original, null)(box(0, 1)), original)
})
test('both wells stay inside the blocked footprint and meet the hillside', () => {
  const world = makeWorld()
  const { ground } = makeGround(world.huts)
  assert.equal(world.wells.length, 2)
  for (const [i, [x, z]] of world.wells.entries()) {
    const { boards } = wellParts(x, z, ground, !i)
    for (const p of boards)
      for (const sign of [-1, 1])
        for (const end of [-1, 1]) {
          const u = (sign * p.w) / 2,
            v = (end * p.d) / 2
          const a = p.x + u * Math.cos(p.angle) + v * Math.sin(p.angle)
          const b = p.z - u * Math.sin(p.angle) + v * Math.cos(p.angle)
          assert.ok(world.blocked(a, b, 0))
          if (['rim', 'sill'].includes(p.kind)) {
            assert.ok(ground(a, b) > p.y - p.h / 2)
            assert.ok(ground(a, b) < p.y + p.h / 2)
          } else assert.ok(ground(a, b) < p.y - p.h / 2)
        }
  }
})
test('the closed hatch rests on two joists and clears the surrounding deck', () => {
  const { boards } = wellParts(0, 0, () => 0, true)
  const parts = (k) => boards.filter((p) => p.kind === k)
  function overlap(p, q) {
    return Math.abs(p.x - q.x) < (p.w + q.w) / 2 && Math.abs(p.z - q.z) < (p.d + q.d) / 2
  }
  assert.equal(parts('hatch').length, 4)
  for (const h of parts('hatch')) {
    assert.equal(parts('deck').filter((d) => overlap(d, h)).length, 0)
    assert.equal(
      parts('joist').filter((d) => overlap(d, h) && Math.abs(d.y + d.h / 2 - h.y + h.h / 2) < 1e-6)
        .length,
      2,
    )
  }
  assert.equal(parts('batten').length, 2)
  assert.ok(parts('peg').every((p) => overlap(p, parts('grip')[0])))
})
