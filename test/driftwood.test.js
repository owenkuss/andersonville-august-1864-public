import test from 'node:test'
import assert from 'node:assert/strict'
import { addDriftwood, splinter } from '../src/driftwood.js'
import { random, branch, streamLevel } from '../src/world.js'

test('broken timber follows the bank and preserves subsequent scenery placements', () => {
  const rand = random(1718),
    other = random(1718)
  const bed = (x, z) => streamLevel(x) + 0.13 * Math.abs(z - branch(x))
  let count = 0,
    marks = 0
  const b = {
    add(_m, piece, x, y, z, w, h, l, color, angle, tilt) {
      count++
      assert.ok(w > 0 && h > 0 && l > w && Number.isFinite(color))
      assert.ok(Math.abs(y - bed(x, z)) < 0.01)
      const end = (t) => bed(x + t * Math.sin(angle), z + t * Math.cos(angle))
      assert.ok(Math.abs(Math.tan(tilt) * l - (end(-l * 0.5) - end(l * 0.5))) < 1e-6)
    },
  }
  addDriftwood(b, {}, bed, rand, () => marks++)
  assert.ok(count > 1300 && count < 2300 && marks > 300)
  for (let i = 0; i < 970 * 5; i++) other()
  assert.equal(rand(), other())
})

test('wood splinters have outward facing ridges and finite texture coordinates', () => {
  const shape = splinter()
  const { normal, uv, position } = shape.attributes
  assert.ok(uv.array.every(Number.isFinite))
  assert.equal(uv.count, position.count)
  for (let i = 2; i < position.count - 10; i += 5) assert.ok(normal.getY(i) > 0.25)
  assert.ok(normal.getZ(position.count - 8) < -0.99)
  assert.ok(normal.getZ(position.count - 3) > 0.99)
  assert.ok(shape.index.count / 3 <= 40)
})
