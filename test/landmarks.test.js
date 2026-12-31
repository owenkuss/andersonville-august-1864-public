import test from 'node:test'
import assert from 'node:assert/strict'
import { landmarks, locate, wellLandmarks, relativeBearing } from '../src/landmarks.js'
import { START, X, Z, LINE, branch, GATES } from '../src/world.js'

test('gate and rail comparisons preserve the limits of the photograph captions', () => {
  const comparisons = landmarks.filter((p) => p.photo)
  assert.deepEqual(
    comparisons.map((p) => p.name),
    ['North gate', 'South gate', 'Nearest deadline rail'],
  )
  const [north, south, rail] = comparisons
  assert.deepEqual(north.photo, south.photo)
  assert.match(north.photo[2], /without specifying north or south/)
  assert.match(rail.photo[2], /later print/)
  assert.notEqual(north.photo[1], rail.photo[1])
})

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

test('relative directions on the paused plan use the shortest turn, including across north', () => {
  const yaw = (degrees) => (-degrees * Math.PI) / 180
  assert.equal(relativeBearing(START.yaw, 180), 'Straight ahead')
  assert.equal(relativeBearing(START.yaw, 270), '90° to your right')
  assert.equal(relativeBearing(START.yaw, 90), '90° to your left')
  assert.equal(relativeBearing(yaw(358), 2), '4° to your right')
  assert.equal(relativeBearing(yaw(722), 358), '4° to your left')
  assert.equal(relativeBearing(yaw(-45), 135), 'Directly behind you')
  assert.equal(relativeBearing(yaw(359.8), 0), 'Straight ahead')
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
