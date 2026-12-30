import test from 'node:test'
import assert from 'node:assert/strict'
import { drying, grassFloor, weedCover, vegetation, tuft, leafMaterial } from '../src/weeds.js'
import { ShaderLib, Mesh, Matrix4, Vector3, Raycaster } from 'three'
import { fadeShadows } from '../src/shadows.js'
import { X, Z, GATES, LINE, branch } from '../src/world.js'

test('the ground keeps green and straw patches when distant blades fade, leaving paths bare', () => {
  const soil = (x, z) => {
    const shade = { r: 1, g: 1, b: 1 }
    grassFloor(shade, x, z)
    return shade
  }
  const bare = { r: 1, g: 1, b: 1 }
  assert.deepEqual(soil(0, 0), bare)
  const x = -X + 3
  for (const z of [...GATES, branch(x)]) assert.deepEqual(soil(x, z), bare)
  let dry = 0,
    green = 0
  for (let z = -Z + 2; z < Z - 2; z += 0.5) {
    if (weedCover(x, z) < 0.65) continue
    const tint = soil(x, z)
    assert.ok(Object.values(tint).every((c) => c > 0 && c < 1))
    if (drying(x, z) < 0.16) {
      assert.ok(tint.r / tint.g < 0.65)
      green++
    }
    if (drying(x, z) > 0.84) {
      assert.ok(tint.r / tint.g > 0.8)
      dry++
    }
  }
  assert.ok(green > 10 && dry > 10)
})
test('vegetation stays behind the rail and out of water and gate tracks', () => {
  for (const gate of GATES) assert.equal(weedCover(-X + 3, gate), 0)
  for (const sign of [-1, 1]) {
    const x = sign * (X - 3)
    assert.equal(weedCover(x, branch(x)), 0)
    assert.ok(weedCover(x, 0) > 0)
    assert.ok(weedCover(0, sign * (Z - 2)) > 0)
  }
  for (let x = -X + LINE + 0.01; x < X - LINE; x += 3)
    for (let z = -Z + LINE + 0.01; z < Z - LINE; z += 3) assert.equal(weedCover(x, z), 0)
})
import { stumps } from '../src/stumps.js'
import { PATHS } from '../src/world.js'
test('timber remnants stay clear of standing areas and the crossing lanes', () => {
  const list = stumps()
  assert.ok(list.length > 10 && list.length < 33)
  for (const { x, z, diameter } of list) {
    assert.ok(PATHS.every((p) => Math.abs(x - p) >= 2))
    assert.ok(Math.abs(z - branch(x)) + diameter < 3.35)
  }
})
test('grass and broadleaf clumps keep their geometry budget and rooted stems', () => {
  for (const herb of [false, true]) {
    const g = tuft(() => 0.46, herb)
    assert.equal(g.index.count / 3, herb ? 126 : 72)
    const shoots = g.attributes.shoot
    assert.equal(shoots.count, g.attributes.position.count)
    assert.equal(new Set(shoots.array).size, herb ? 7 : 20)
    for (let k = 0; k < g.index.count; k += 3) {
      const phases = [0, 1, 2].map((i) => shoots.getX(g.index.getX(k + i)))
      assert.equal(new Set(phases).size, 1)
    }
    if (herb) {
      const point = g.attributes.position
      const width = (k) =>
        Math.hypot(point.getX(k) - point.getX(k + 1), point.getZ(k) - point.getZ(k + 1))
      assert.ok(width(5) < width(7) * 0.15)
    }
    const { position, color, normal } = g.attributes
    for (let i = 0; i < normal.count; i++)
      assert.ok(Math.abs(Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) - 1) < 1e-5)
    assert.equal(position.count, color.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(color.array.every((c) => c >= 0 && Number.isFinite(c)))
    assert.ok(g.index.array.every((k) => k < position.count))
    g.computeBoundingBox()
    assert.equal(g.boundingBox.min.y, 0)
    assert.ok(g.boundingBox.max.y <= 1.24)
  }
})
test('the rail vegetation uses backlighting, moving shadow coordinates and the scene shadow fade', () => {
  const time = { value: 0 },
    material = leafMaterial(time, { value: 60 })
  const plant = new Mesh(
    tuft(() => 0.42, false),
    material,
  )
  plant.receiveShadow = true
  fadeShadows(new Scene().add(plant))
  const shader = { ...ShaderLib.lambert, uniforms: {} }
  material.onBeforeCompile(shader)
  assert.equal(shader.uniforms.breezeTime, time)
  assert.equal(shader.uniforms.fadeEnd.value, 60)
  assert.match(shader.vertexShader, /transformed\*=growth/)
  assert.match(shader.fragmentShader, /abs\(dot\(geometryNormal,directLight.direction\)\)/)
  assert.match(shader.fragmentShader, /smoothstep\(15\.,22\.,length\(vViewPosition\)\)/)
  assert.ok(
    shader.vertexShader.indexOf('float gust') < shader.vertexShader.indexOf('#include <project_vertex>'),
  )
  assert.match(shader.vertexShader, /height\*height\*gust/)
})
test('the grass depth pass follows the same gusts without fading relative to the sun', () => {
  const time = { value: 50 }
  const leaf = leafMaterial(time, { value: 80 })
  const shadow = leaf.userData.depthMaterial
  assert.equal(shadow.defines.LEAF_DEPTH, 1)
  assert.ok(shadow.isMeshDepthMaterial)
  const movement = (material, shader) => {
    const sample = { ...shader, uniforms: {} }
    material.onBeforeCompile(sample)
    assert.equal(sample.uniforms.breezeTime, time)
    assert.match(sample.vertexShader, /#ifndef LEAF_DEPTH[\s\S]*cameraPosition.xz[\s\S]*#endif/)
    return sample.vertexShader.match(/float variation=sin[^]*?drift.y\);/)[0]
  }
  assert.equal(movement(leaf, ShaderLib.lambert), movement(shadow, ShaderLib.depth))
})
test('weed roots follow sloped terrain and every clump gets a contact shadow', () => {
  const terrain = (x, z) => 0.1 * x - 0.24 * z
  const shapes = new Set()
  let total = 0,
    stamps = 0
  vegetation(
    (m) => {
      shapes.add(m.geometry)
      assert.ok(m.receiveShadow && m.castShadow && m.material.isMeshLambertMaterial)
      assert.equal(m.customDepthMaterial, m.material.userData.depthMaterial)
      const a = m.instanceMatrix.array
      for (let j = 0; j < m.count; j++) {
        const i = j * 16
        assert.ok(Math.abs(terrain(a[i + 12], a[i + 14]) - 0.019 - a[i + 13]) < 0.00002)
        for (const k of [i, i + 8]) assert.ok(Math.abs(terrain(a[k], a[k + 2]) - a[k + 1]) < 1e-6)
        total++
      }
    },
    { value: 0 },
    terrain,
    (x, z, w, d, angle, strength) => {
      assert.ok(weedCover(x, z) > 0 && w > 0 && d > 0 && strength > 0.4 && strength < 1)
      stamps++
    },
  )
  assert.equal(shapes.size, 8)
  assert.equal(total, stamps)
  assert.ok(stamps > 10000)
})
import { middleSections, addMiddleStockade } from '../src/defences.js'
import { FT, height } from '../src/world.js'
import { Scene, MeshStandardMaterial } from 'three'
test('partial middle wall follows the hillside beyond the enclosure and stops short of the trees', () => {
  const runs = middleSections()
  assert.deepEqual(runs, middleSections())
  assert.ok(runs.length > 3)
  const scene = new Scene()
  addMiddleStockade(scene, new MeshStandardMaterial())
  assert.equal(scene.children.length, runs.length)
  runs.forEach((poles, index) => {
    const mesh = scene.children[index]
    assert.equal(mesh.count, poles.length)
    const matrix = mesh.instanceMatrix.array
    for (const [j, { x, z, base, high }] of poles.entries()) {
      const offset = Math.max(Math.abs(x) - X, Math.abs(z) - Z)
      assert.ok(offset >= 53 && offset <= 61)
      assert.ok(Math.abs(z - branch(x)) > 35)
      assert.ok(Math.abs(high - 12 * FT) <= 0.16)
      assert.equal(base, height(x, z) - 0.38)
      const y = matrix[j * 16 + 13],
        h = matrix[j * 16 + 5]
      assert.ok(y - h / 2 < base - 0.5)
      assert.ok(Math.abs(y + h / 2 - base - high) < 0.00001)
    }
  })
})
import { clearingColors, exteriorFloor, cutTrees, fieldGrass, timberShadows } from '../src/clearing.js'
test('distant timber shade follows the sun and adjoining poles share a shadow', () => {
  const pole = { x: -175.5, z: -118.5, high: 3.8, diameter: 0.33 }
  const mask = timberShadows([[pole]], [])
  const { width, height } = clearingColors([]).image
  const at = (x, z) => mask[Math.floor(width / 2 + x) + width * Math.floor(height / 2 - z)]
  assert.equal(at(pole.x, pole.z), 132)
  assert.ok(at(pole.x + 1, pole.z - 1) > 0)
  assert.equal(at(pole.x - 1, pole.z + 1), 0)
  assert.deepEqual(mask, timberShadows([[pole, pole]], []))
  assert.ok(timberShadows([], cutTrees()).some((x) => x > 50))
})
test('distant grass follows the clearing triangles and leaves gate and creek corridors open', () => {
  const floor = exteriorFloor(),
    map = clearingColors(woodlandStand())
  const grass = fieldGrass(floor, map),
    ground = new Mesh(floor)
  assert.ok(grass.count > 1500 && grass.count < 4800)
  assert.ok((grass.count * grass.geometry.attributes.position.count) / 3 < 34000)
  const m = new Matrix4(),
    down = new Vector3(0, -1, 0)
  for (let i = 0; i < grass.count; i++) {
    grass.getMatrixAt(i, m)
    const center = new Vector3().setFromMatrixPosition(m)
    const { x, z } = center
    assert.ok(Math.max(Math.abs(x) - X, Math.abs(z) - Z) > 17)
    assert.ok(Math.abs(z - branch(x)) > 9.99)
    if (x < -X) assert.ok(GATES.every((g) => Math.abs(g - z) > 6.99))
    if (i % 211 === 0) {
      const ray = new Raycaster(center.clone().addScaledVector(down, -2), down)
      const [hit] = ray.intersectObject(ground)
      assert.ok(hit.point.distanceTo(center) < 0.0001)
    }
  }
})
import { sunlight as treeSun } from '../src/shadows.js'
import {
  crownLight,
  woodlandStand,
  crownGeometry,
  crownMaterial,
  treeGeometry,
} from '../src/woodland.js'
test('each exposed limb connects one trunk to its own lower spray in a single batch', () => {
  const trees = woodlandStand()
  const { stems, crowns } = treeGeometry(trees)
  const p = crowns.attributes.position,
    frame = new Matrix4()
  assert.equal(stems.count, 6 * trees.length)
  assert.ok((stems.geometry.index.count / 3) * stems.count <= 60 * trees.length)
  for (const [i, tree] of trees.entries()) {
    stems.getMatrixAt(i, frame)
    const top = new Vector3(0, 0.5, 0).applyMatrix4(frame)
    for (let j = 0; j < 5; j++) {
      stems.getMatrixAt(trees.length + i * 5 + j, frame)
      const a = new Vector3(0, -0.5, 0).applyMatrix4(frame),
        b = new Vector3(0, 0.5, 0).applyMatrix4(frame)
      assert.ok(Math.hypot(a.x - tree.x, a.z - tree.z) < 0.0001)
      assert.ok(a.y > tree.y && a.y < top.y && a.y < b.y)
      const point = (k) => new Vector3().fromBufferAttribute(p, (i * 32 + j) * 8 + k)
      const root = point(0).lerp(point(3), 0.5),
        end = point(1).lerp(point(2), 0.5)
      assert.ok(b.distanceTo(root.lerp(end, 0.63)) < 0.0001)
    }
  }
})
test('wind moves shoot tips together without shifting roots, even when paused', () => {
  const trees = woodlandStand().slice(0, 9)
  const g = crownGeometry(trees)
  const wind = g.attributes.wind
  assert.equal(wind.count, g.attributes.position.count)
  for (let i = 0; i < wind.count; i += 8) {
    for (let k = 0; k < 8; k++) {
      assert.equal(wind.getX(i + k), wind.getX(i))
      assert.equal(wind.getZ(i + k), wind.getZ(i))
      if (k % 4 === 1 || k % 4 === 2) {
        assert.equal(wind.getY(i + k), wind.getY(i + 1))
        assert.ok(wind.getY(i + k) > 0 && wind.getY(i + k) <= 0.221)
      } else assert.equal(wind.getY(i + k), 0)
    }
  }
  const time = { value: 1 }
  for (const [mat, key] of [
    [leafMaterial(time, { value: 48 }), 'lambert'],
    [crownMaterial(null, time), 'basic'],
  ]) {
    const shader = { ...ShaderLib[key], uniforms: {} }
    mat.onBeforeCompile(shader)
    assert.equal(shader.uniforms.breezeTime, time)
    assert.ok(shader.vertexShader.includes('float gust=gustAt('))
  }
})
test('woodland shade follows the sun, keeps ambient light and ignores trees behind the sample', () => {
  const sample = { x: 0, y: 0, z: 0, h: 18, depth: 8, spread: 4 }
  const caster = (s) => ({ ...sample, x: treeSun.x * s, y: treeSun.y * s, z: treeSun.z * s })
  const light = (...others) => crownLight(sample, [sample, ...others])(0, 14, 0)
  assert.equal(light(), 1)
  assert.equal(light(caster(-0.1)), 1)
  assert.equal(light({ ...caster(0.2), z: 20 }), 1)
  const direct = light(caster(0.2))
  assert.ok(direct > 0.42 && direct < 0.47)
  assert.equal(light(caster(0.2), caster(0.25)), direct)
  const edge = light({ ...caster(0.2), z: caster(0.2).z + 3.2 })
  assert.ok(edge > direct && edge < 1)
})
test('mixed crowns have distinct profiles and share the existing geometry budget', () => {
  const trees = woodlandStand()
  for (const broad of [true, false]) {
    const group = trees.filter((t) => t.broad === broad)
    assert.ok(group.length > 50)
    assert.ok(group.every((t) => t.spread > 4.3 === broad && t.depth < t.h))
    const g = crownGeometry(group)
    const { uv, color } = g.attributes
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i) - (broad ? 0.5 : 0)
      assert.ok(x > 0.01 && x < 0.49)
      assert.ok(uv.getY(i) > 0 && uv.getY(i) < 1)
      if (i % 4 === 1) assert.ok(color.getY(i) > color.getY(i - 1))
    }
    assert.equal(g.index.count / 3, group.length * 128)
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
    assert.ok(g.index.array.every((k) => k < g.attributes.position.count))
  }
})
test('the clearing covers the full outer slope with an open interior and a shaded woodland edge', () => {
  const floor = exteriorFloor()
  const p = floor.attributes.position
  const active = new Set(floor.index.array)
  assert.ok(active.size < p.count * 0.7)
  for (let i = 0; i < p.count; i++) {
    const margin = Math.max(Math.abs(p.getX(i)) - X, Math.abs(p.getZ(i)) - Z)
    if (margin > 5) assert.ok(active.has(i))
    if (margin < -11) assert.ok(!active.has(i))
  }
  const a = clearingColors([]).image.data,
    b = clearingColors(woodlandStand()).image.data
  let darker = 0
  for (let i = 0; i < a.length; i += 4) {
    if (a[i] > b[i]) darker++
    if (b[i] > a[i] || a[i + 3] !== b[i + 3]) assert.fail('unexpected crown tint')
  }
  assert.ok(darker > 5000)
  for (const { x, z } of cutTrees()) {
    const edge = Math.max(Math.abs(x) - X, Math.abs(z) - Z)
    assert.ok(edge >= 19 && edge <= 49 && Math.abs(z - branch(x)) >= 11)
    if (x < -X) assert.ok(GATES.every((g) => Math.abs(g - z) >= 6))
  }
})
