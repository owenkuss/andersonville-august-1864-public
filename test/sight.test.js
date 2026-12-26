import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { visiblePart, visibleHit, hiddenByTerrain } from '../src/sight.js'

test('visibility follows hat, cuff, beard, shoes, bucket and wash choices', () => {
  for (let i = 0; i < 1000; i++) {
    const phase = Math.fround(i * 0.00628),
      hat = (phase * 5.79) % 1
    const shown = (item) => visiblePart(item, 2, phase, 0)
    assert.equal(shown(5), hat >= 0.44 && hat < 0.8)
    assert.equal(shown(7), shown(5))
    assert.equal(shown(19), hat >= 0.8)
    assert.equal(shown(20), shown(19))
    assert.equal(shown(21), shown(19))
    assert.notEqual(shown(15), shown(16))
    assert.equal(shown(23), (phase * 8.03) % 1 > 0.829)
    assert.equal(
      shown(9),
      [3, 5, 6].includes(Math.floor(((phase * 3.737 + 2 * 0.131) % 1) * 7)) &&
        (phase * 4.873) % 1 >= 0.28,
    )
  }
  assert.equal(visiblePart(13, 32, 0.03, 0), false)
  for (const action of [0, 1, 2, 3, 4]) {
    assert.equal(visiblePart(8, 2, 0, action), action !== 3)
    assert.equal(visiblePart(17, 2, 0, action), action === 4)
    assert.equal(visiblePart(18, 2, 0, action), action === 3)
  }
})

test('a collapsed accessory cannot intercept a gaze meant for someone behind it', () => {
  const geometry = new T.PlaneGeometry(1, 1)
  geometry.setAttribute('part', new T.Float32BufferAttribute([17, 3, 17, 3, 17, 3, 17, 3], 2))
  const persona = new T.InstancedBufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0, 4, 0]), 4)
  geometry.setAttribute('persona', persona)
  geometry.computeBoundingBox()
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial(), 2)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, -1))
  mesh.setMatrixAt(1, new T.Matrix4().makeTranslation(0, 0, -3))
  const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, 0, -1), 0, 4.4)
  const hits = []
  assert.equal(visibleHit(ray, mesh, hits).instanceId, 1)
  persona.setZ(0, 4)
  assert.equal(visibleHit(ray, mesh, hits).instanceId, 0)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, -5))
  mesh.count = 1
  assert.equal(visibleHit(ray, mesh, hits), undefined)
  assert.equal(
    hiddenByTerrain(ray.ray, 3, (x, z) => (z < -2 ? 0.1 : -1)),
    true,
  )
  assert.equal(
    hiddenByTerrain(ray.ray, 1, (x, z) => (z < -2 ? 0.1 : -1)),
    false,
  )
})
import { sightObstacles } from '../src/sight.js'
import { batchFactory } from '../src/spatial.js'
import { shelters } from '../src/shelters.js'
import { height } from '../src/world.js'

test('an open end admits the gaze while the same pitched blanket and thin posts block it', () => {
  const mat = new T.MeshStandardMaterial()
  for (const angle of [0, 1.3, Math.PI]) {
    const x = 3.97,
      z = -4.14,
      y = height(x, z)
    const hut = {
      x,
      y,
      z,
      w: 2.1,
      d: 2.2,
      h: 1.4,
      c: Math.cos(angle),
      s: Math.sin(angle),
      angle,
      model: 1,
      tint: 0.4,
      seed: 0.91,
    }
    const factory = batchFactory(new T.Scene())
    shelters({ huts: [hut] }, { wood: mat, cloth: mat, plain: mat }, factory)
    factory.finish()
    factory.update({ x, z }, 0)
    const segment = (from, to) => {
      const world = ([a, b, c]) =>
        new T.Vector3(x + a * hut.c + c * hut.s, y + b, z - a * hut.s + c * hut.c)
      const origin = world(from),
        delta = world(to).sub(origin)
      return factory.sight.hidden(new T.Ray(origin, delta.clone().normalize()), delta.length())
    }
    assert.ok(!segment([0.26, 0.63, 2], [0.26, 0.63, -2]))
    assert.ok(segment([0, 0.63, 2], [0, 0.63, -2]))
    assert.ok(segment([2, 0.64, 0], [-2, 0.64, 0]))
    assert.ok(segment([0, 0.64, 0], [2, 0.64, 0]))
    assert.ok(!segment([2, 0.64, 0], [1, 0.64, 0]))
    assert.ok(!segment([2, 1.74, 0], [-2, 1.74, 0]))
  }
})

test('a ray ends at the person even with rotated, scaled obstacles in the next grid cell', () => {
  const wall = sightObstacles()
  const matrix = new T.Matrix4()
    .makeRotationY(0.47)
    .scale(new T.Vector3(1.2, 0.067, 2.6))
    .setPosition(4.02, 0.9, -8)
  wall.put(new T.BoxGeometry().toNonIndexed(), matrix)
  const from = new T.Vector3(4.02, 2.1, -8)
  const down = new T.Ray(from, new T.Vector3(0, -1, 0))
  assert.ok(!wall.hidden(down, 1.16))
  assert.ok(wall.hidden(down, 1.18))
  assert.ok(!wall.hidden(new T.Ray(from, new T.Vector3(0, 1, 0)), 3))
})
