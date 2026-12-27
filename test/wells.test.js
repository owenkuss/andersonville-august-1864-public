import assert from 'node:assert/strict'
import test from 'node:test'
import { wellParts } from '../src/wells.js'
import { makeGround } from '../src/ground.js'
import { makeWorld } from '../src/world.js'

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
