import test from 'node:test'
import assert from 'node:assert/strict'
import { landmarks, locate } from '../src/landmarks.js'
import { START, X, Z, LINE, branch, GATES } from '../src/world.js'

test('the map measures bearings clockwise from north and distances on the horizontal plane', () => {
  const [stream, , north, south, rail, post] = landmarks
  assert.equal(locate(stream, START).degrees, 180)
  assert.equal(locate(stream, START).metres, branch(START.x) - START.z)
  assert.equal(locate(stream, { x: 11, z: branch(11) }).metres, 0)
  assert.equal(locate(north, { x: 0, z: GATES[0] }).degrees, 270)
  assert.equal(locate(south, { x: 0, z: GATES[1] }).metres, X)
  assert.equal(post.points(START).length, 54)
  for (const [x, z, direction] of [
    [-X + 7, 0, 'W'],
    [X - 7, 0, 'E'],
    [0, -Z + 7, 'N'],
    [0, Z - 7, 'S'],
  ]) {
    const mark = locate(rail, { x, z })
    assert.ok(Math.abs(mark.metres - (7 - LINE)) < 1e-6)
    assert.equal(mark.direction, direction)
    assert.equal(
      locate(post, { x, z }).metres,
      Math.min(...post.points().map((p) => Math.hypot(x - p.x, z - p.z))),
    )
  }
})
