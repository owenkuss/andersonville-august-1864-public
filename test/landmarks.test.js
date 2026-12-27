import test from 'node:test'
import assert from 'node:assert/strict'
import { landmarks, locate, wellLandmarks } from '../src/landmarks.js'
import { START, X, Z, LINE, branch, GATES } from '../src/world.js'

test('well landmarks follow the simulated coordinates and distinguish the two sources', () => {
  const wells = [
    [51, 7],
    [-91, -120],
  ]
  const places = wellLandmarks(wells)
  assert.deepEqual(wellLandmarks([]), [])
  assert.deepEqual(
    places.map((p) => p.name),
    ['Covered well', 'Open well'],
  )
  for (const [index, place] of places.entries()) {
    const [x, z] = wells[index]
    assert.equal(locate(place, { x, z }).metres, 0)
    assert.equal(new URL(place.source[1]).hash, index ? '#page=34' : '#Page_55')
  }
})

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
