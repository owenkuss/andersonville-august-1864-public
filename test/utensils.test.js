import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { spoon, tinCup, utensilPlacement, canteenDish, hasCanteenDish } from '../src/utensils.js'

test('a split canteen sits flat and opens upwards on a clear part of the shelter floor', () => {
  const geo = canteenDish()
  geo.computeBoundingBox()
  const size = geo.boundingBox.getSize(new T.Vector3())
  assert.ok(size.x > 0.19 && size.x < 0.21 && size.y > 0.036 && size.y < 0.044)
  assert.ok(geo.index.count / 3 <= 360)
  const mesh = new T.Mesh(geo)
  const floor = (x) =>
    new T.Raycaster(new T.Vector3(x, 0.2, 0.002), new T.Vector3(0, -1, 0)).intersectObject(mesh)[0].point
      .y
  assert.ok(floor(0.01) < 0.005 && floor(0.01) > 0.003)
  assert.ok(floor(0.075) > floor(0.01) + 0.012)
  const hut = { model: 4, seed: 0.41, w: 1.2 }
  assert.ok(hasCanteenDish(hut))
  for (const change of [{ dug: true }, { model: 7 }, { w: 0.92 }, { seed: 0.51 }, { seed: 0.33 }])
    assert.ok(!hasCanteenDish({ ...hut, ...change }))
})
test('the cup has a darkened inset floor, a rolled rim and a handle facing out', () => {
  const cup = tinCup(),
    { position: p, color } = cup.attributes
  assert.ok(p.getY(8) > 0.005 && p.getY(8) < 0.012)
  assert.ok(color.getX(8) < 0.35)
  assert.ok(p.getZ(4) > p.getZ(6))
  cup.computeBoundingBox()
  assert.ok(cup.boundingBox.max.x > 0.1)
  assert.ok(cup.index.count / 3 < 400)
  const hit = new T.Raycaster(new T.Vector3(0.01, 0.24, 0.012), new T.Vector3(0, -1, 0)).intersectObject(
    new T.Mesh(cup),
  )
  assert.ok(hit[0].point.y < 0.012 && hit[0].point.y > 0.006)
})
test('the carved spoon has a hollow bowl and stays under 25 cm long', () => {
  const g = spoon()
  const hit = new T.Raycaster(new T.Vector3(0.085, 0.12, 0.001), new T.Vector3(0, -1, 0))
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  const [top, bottom] = hit.intersectObject(m)
  assert.ok(top.point.y - bottom.point.y > 0.004)
  hit.ray.origin.z = 0.024
  assert.ok(hit.intersectObject(m)[0].point.y > top.point.y + 0.007)
  g.computeBoundingBox()
  assert.ok(g.boundingBox.max.x - g.boundingBox.min.x < 0.25)
})
test('both utensils slope with the ground independently of shelter heading', () => {
  const ground = (x, z) => 1 - 0.14 * x + 0.07 * z
  for (const angle of [-1.1, 0.05, 2.57]) {
    const h = {
      x: 1,
      z: 2,
      w: 1.5,
      d: 1.9,
      angle,
      c: Math.cos(angle),
      s: Math.sin(angle),
      tint: 0.5,
      seed: 0.57,
      model: 1,
    }
    for (const spoon of [false, true]) {
      const p = utensilPlacement(h, ground, spoon)
      const up = new T.Vector3(0, 1, 0).applyEuler(new T.Euler(p.tilt, p.yaw, p.bank, 'YXZ'))
      assert.ok(up.distanceTo(new T.Vector3(0.14, 1, -0.07).normalize()) < 1e-6)
      assert.ok(Math.abs(p.y + 0.002 - ground(p.x, p.z)) < 1e-6)
    }
  }
})
