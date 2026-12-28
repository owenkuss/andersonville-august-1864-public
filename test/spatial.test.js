import * as T from 'three'
import { batchFactory, terrainTiles, distantTerrain, terrainSurface } from '../src/spatial.js'
import assert from 'node:assert/strict'
import test from 'node:test'

test('active cells drop tiny distant items while retaining large structures and observer shadows', () => {
  const scene = new T.Scene(),
    b = batchFactory(scene),
    mat = new T.MeshBasicMaterial()
  b.add(mat, null, 0, 0, 0, 0.1, 0.1, 0.1, 0xffffff)
  b.add(mat, null, 70, 0, 0, 0.1, 0.1, 0.1, 0xffffff)
  b.add(mat, null, 220, 0, 0, 0.31, 5, 0.3, 0xffffff)
  b.finish()
  assert.equal(scene.children.length, 2)
  const [wall, detail] = scene.children
  const locations = () =>
    Array.from({ length: detail.count }, (_, i) => detail.instanceMatrix.array[16 * i + 12])
  b.update({ x: 0, z: 0 }, 1)
  assert.deepEqual(locations(), [0])
  const version = detail.instanceMatrix.version
  b.update({ x: 1, z: 0.5 }, 1)
  assert.equal(detail.instanceMatrix.version, version)
  b.update({ x: 0, z: 0 }, 2)
  assert.deepEqual(locations(), [0, 70])
  b.update({ x: 70, z: 0 }, 0)
  assert.deepEqual(locations(), [70])
  b.update({ x: 220, z: 0 }, 0)
  assert.ok(!detail.visible && wall.visible)
  assert.ok(scene.children.every((m) => m.castShadow && m.receiveShadow))
})

test('vegetation reaches zero size before a segment can pop into view between updates', () => {
  const b = batchFactory(new T.Scene())
  const fade = { value: 0 }
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), 1)
  mesh.setMatrixAt(0, new T.Matrix4().identity())
  b.track(mesh, 1.6, fade)
  for (const [q, reach] of [28, 51, 80].entries()) {
    const x = reach * 1.6 + 0.51
    b.update({ x, z: 0 }, q)
    assert.equal(mesh.visible, false)
    assert.equal(fade.value, reach * 1.6 - 2)
    b.update({ x: x - 1.999, z: 0 }, q)
    assert.ok(!mesh.visible && x - 1.999 - 0.5 > fade.value)
    b.update({ x: x - 2.001, z: 0 }, q)
    assert.ok(mesh.visible && x - 2.001 - 0.5 > fade.value)
  }
})

test('every terrain triangle appears once and tiles share normal and vertex data', () => {
  const input = new T.PlaneGeometry(200, 300, 121, 231)
  const tiles = terrainTiles(input)
  assert.equal(tiles.length, 6)
  const seen = new Set()
  for (const tile of tiles) {
    assert.equal(tile.attributes.position, input.attributes.position)
    assert.equal(tile.attributes.normal, input.attributes.normal)
    for (let i = 0; i < tile.index.count; i += 3) {
      const tri = tile.index.array.slice(i, i + 3).join()
      assert.ok(!seen.has(tri))
      seen.add(tri)
    }
  }
  for (let i = 0; i < input.index.count; i += 3)
    assert.ok(seen.delete(input.index.array.slice(i, i + 3).join()))
  assert.equal(seen.size, 0)
})
test('shelter proxies cover each distant position exactly once and yield to full geometry on approach', () => {
  const scene = new T.Scene(),
    b = batchFactory(scene)
  const near = new T.PlaneGeometry(1, 1, 10, 6),
    far = new T.PlaneGeometry(1, 1, 4, 2)
  b.levels(near, far)
  const cloth = new T.MeshStandardMaterial()
  const points = [-132, -72, 0, 71, 82, 193]
  for (const x of points) b.add(cloth, near, x, 1, 0, 2, 1, 2, 0xffffff)
  b.finish()
  const a = scene.children.find((m) => m.geometry === near),
    f = scene.children.find((m) => m.geometry === far)
  assert.ok(a.castShadow && !f.castShadow && f.geometry.index.count < a.geometry.index.count)
  const xs = (m) => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[i * 16 + 12])
  for (const x of points) {
    b.update({ x, z: 0 }, 1)
    assert.deepEqual(
      [...xs(a), ...xs(f)].sort((a, b) => a - b),
      points,
    )
    assert.ok(xs(a).includes(x))
    assert.ok(xs(f).every((q) => Math.abs(x - q) > 51))
  }
  b.update({ x: 512, z: 0 }, 0)
  assert.ok(!a.visible && f.visible && f.count === points.length)
})

test('fine prop ranges include transformed extents and retain nearby shadows', () => {
  const scene = new T.Scene(),
    b = batchFactory(scene)
  const proxy = new T.BoxGeometry()
  const wall = b.levels(new T.BoxGeometry(), proxy, 34)
  const small = b.levels(new T.BoxGeometry(), null, 10)
  const mat = new T.MeshLambertMaterial()
  b.add(mat, wall, 46, 0, 0, 1, 1, 4, 0xffffff, Math.PI / 2)
  b.add(mat, small, 34, 0, 0, 0.2, 0.2, 0.2, 0xffffff)
  b.finish()
  const count = (geo) => scene.children.find((m) => m.geometry === geo).count
  b.update({ x: 0, z: 0 }, 2)
  assert.deepEqual([count(wall), count(proxy), count(small)], [0, 1, 1])
  b.update({ x: 8.1, z: 0 }, 2)
  assert.deepEqual([count(wall), count(proxy)], [1, 0])
  b.update({ x: 8.1, z: 0 }, 0)
  assert.deepEqual([count(wall), count(proxy)], [0, 1])
})

test('coarse patches preserve every seam, orientation and covered cell area', () => {
  for (const [w, h] of [
    [121, 231],
    [111, 112],
    [18, 9],
  ]) {
    const input = new T.PlaneGeometry(w, h, w, h).rotateX(-Math.PI / 2)
    for (const tile of terrainTiles(input)) {
      const proxy = distantTerrain(tile)
      const { c, r, endC, endR, stride } = tile.userData.grid
      assert.equal(proxy.attributes.position, tile.attributes.position)
      const rim = new Set()
      const id = (x, y) => y * stride + x
      for (let y = r; y < endR; y++) for (const x of [c, endC]) rim.add(id(x, y) + ':' + id(x, y + 1))
      for (let x = c; x < endC; x++) for (const y of [r, endR]) rim.add(id(x, y) + ':' + id(x + 1, y))
      const edges = new Set()
      let area = 0
      const p = proxy.index.array
      for (let i = 0; i < p.length; i += 3) {
        const a = p[i],
          b = p[i + 1],
          d = p[i + 2]
        const x = (n) => n % stride,
          z = (n) => Math.floor(n / stride)
        const signed = (z(b) - z(a)) * (x(d) - x(a)) - (x(b) - x(a)) * (z(d) - z(a))
        assert.ok(signed > 0)
        area += signed * 0.5
        for (const [l, h] of [
          [a, b],
          [b, d],
          [d, a],
        ]) {
          const key = Math.min(l, h) + ':' + Math.max(l, h)
          if (!edges.delete(key)) edges.add(key)
        }
      }
      assert.equal(area, (endC - c) * (endR - r))
      assert.deepEqual(edges, rim)
    }
  }
})
test('proximity restores the exact terrain after walking across the site', () => {
  const source = new T.PlaneGeometry(220, 330, 220, 330).rotateX(-Math.PI / 2)
  const scene = new T.Scene()
  const update = terrainSurface(scene, source, new T.MeshBasicMaterial())
  const first = scene.children[0],
    fine = first.geometry
  update({ x: 90, z: 150 }, 0)
  assert.ok(first.geometry.index.count < fine.index.count * 0.2)
  update({ x: -100, z: -120 }, 0)
  assert.equal(first.geometry, fine)
})
test('the view skips distant detail behind the observer but retains offscreen shadow casters', () => {
  const scene = new T.Scene(),
    b = batchFactory(scene)
  const material = new T.MeshBasicMaterial()
  const full = b.levels(new T.BoxGeometry(), new T.BoxGeometry())
  for (const z of [-160, -46, 8, 45, 160]) b.add(material, full, 0, 1, z, 2, 1, 1, 0xffffff)
  b.finish()
  const camera = new T.PerspectiveCamera(65, 1, 0.05, 650)
  function aim(yaw, aspect = 1) {
    camera.rotation.y = yaw
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    b.update(camera.position, 1, camera)
    return scene.children
      .flatMap((m) => Array.from({ length: m.count }, (_, i) => m.instanceMatrix.array[16 * i + 14]))
      .sort((a, b) => a - b)
  }
  assert.deepEqual(aim(0), [-160, -46, 8])
  assert.deepEqual(aim(Math.PI), [8, 45, 160])
  assert.deepEqual(aim(Math.PI / 2), [8])
  assert.deepEqual(aim(Math.PI / 2, 18), [-160, -46, 8, 45, 160])
  b.update(camera.position, 1)
  assert.equal(
    scene.children.reduce((n, m) => n + m.count, 0),
    5,
  )
})

test('cached detail remains conservative through turns, eye movement and overhanging meshes', () => {
  const scene = new T.Scene(),
    b = batchFactory(scene),
    mat = new T.MeshBasicMaterial()
  const full = b.levels(new T.BoxGeometry(), new T.BoxGeometry())
  for (const [x, z, w] of [
    [64, -90, 1],
    [88, -100, 60],
    [132, -70, 1],
  ])
    b.add(mat, full, x, 1, z, w, 1, 1, 0xffffff)
  b.finish()
  const camera = new T.PerspectiveCamera(60, 1, 0.05, 650)
  const mesh = scene.children.find((m) => !m.castShadow)
  const update = () => {
    camera.updateMatrixWorld()
    b.update(camera.position, 1, camera)
    return Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[16 * i + 12])
  }
  assert.deepEqual(update(), [64, 88])
  const version = mesh.instanceMatrix.version
  camera.rotation.y = -0.134
  camera.position.x = 1.99
  assert.deepEqual(update(), [64, 88])
  assert.equal(mesh.instanceMatrix.version, version)
  assert.ok(new T.Vector3(64, 1, -90).project(camera).x < 1)
  camera.rotation.y = -0.77
  assert.ok(update().includes(132))
  assert.ok(mesh.instanceMatrix.version > version)
})
