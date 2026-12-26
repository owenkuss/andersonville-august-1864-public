import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { CrowdView } from '../src/crowd-view.js'
import { sunlight } from '../src/shadows.js'
import { random } from '../src/world.js'

test('a figure behind the observer is retained when its shadow can enter the frame', () => {
  const camera = new PerspectiveCamera(65, 16 / 9, 0.052, 650)
  camera.position.y = 1.6
  camera.rotation.y = -Math.PI / 2
  camera.rotation.order = 'YXZ'
  camera.rotation.x = -0.87
  camera.updateMatrixWorld()
  const view = new CrowdView()
  view.set(camera)
  const p = { x: -1.2, y: 0, z: 0.84 }
  assert.equal(view.includes(p, false, false), false)
  assert.equal(view.includes(p, false, true), true)
  assert.equal(view.includes({ x: -4, y: 0, z: 0 }, true, true), false)
})

test('no sampled visible body or shadow point is removed while turning or looking down', () => {
  const r = random(983),
    camera = new PerspectiveCamera(65, 16 / 9, 0.052, 650)
  const view = new CrowdView()
  let checked = 0,
    culled = 0
  for (let i = 0; i < 32; i++) {
    camera.position.set(12, 3.64, -14)
    camera.rotation.set(r() * 2.76 - 1.38, r() * Math.PI * 2, 0, 'YXZ')
    camera.updateMatrixWorld()
    view.set(camera)
    for (let j = 0; j < 600; j++) {
      const p = new Vector3(4 + r() * 16, 1.5 + r(), -22 + r() * 16)
      const seated = r() < 0.5,
        casts = r() < 0.5
      const a = r() * Math.PI * 2,
        reach = seated ? 1.23 : 0.7
      const point = p
        .clone()
        .add(new Vector3(reach * Math.sin(a), r() * (seated ? 1.72 : 2.48) - 0.39, reach * Math.cos(a)))
      if (casts) point.addScaledVector(sunlight, (-r() * 3) / sunlight.y)
      const inside = view.includes(p, seated, casts)
      if (!inside) culled++
      if (view.frustum.containsPoint(point)) {
        assert.ok(inside)
        checked++
      }
    }
  }
  assert.ok(checked > 600 && culled > 4000)
})
