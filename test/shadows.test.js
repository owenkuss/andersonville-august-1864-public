import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { sunlight, anchorSun, setShadows, fadeShadows } from '../src/shadows.js'

test('shadow grid advances in whole pixels on both light axes', () => {
  const eye = new T.Vector3(14.26, 5, -123.49),
    step = 50 / 1536
  const grid = anchorSun(eye, new T.Vector3(), step)
  assert.ok(grid.distanceTo(eye) < step)
  const axes = new T.Matrix4().lookAt(sunlight, new T.Vector3(), new T.Vector3(0, 1, 0))
  const p = grid.applyMatrix4(axes.invert()).divideScalar(step)
  for (const n of [p.x, p.y]) assert.ok(Math.abs(n - Math.round(n)) < 1e-8)
})

test('quality switches update the light and pass together and preserve custom shading', () => {
  const renderer = { shadowMap: {} },
    sun = new T.DirectionalLight(),
    scene = new T.Scene()
  for (const enabled of [false, true, false]) {
    setShadows(renderer, sun, enabled)
    assert.equal(sun.castShadow, enabled)
    assert.equal(renderer.shadowMap.enabled, enabled)
  }
  let count = 0
  const mat = new T.MeshStandardMaterial()
  mat.onBeforeCompile = () => {
    count++
  }
  const other = new T.MeshStandardMaterial()
  for (const material of [mat, mat, other]) {
    const mesh = new T.Mesh(new T.PlaneGeometry(), material)
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  fadeShadows(scene)
  const shader = { fragmentShader: T.ShaderLib.standard.fragmentShader }
  mat.onBeforeCompile(shader, renderer)
  assert.equal(count, 1)
  assert.match(shader.fragmentShader, /smoothstep\(15\.,22\.,length\(vViewPosition\)\)/)
  assert.notEqual(mat.customProgramCacheKey(), other.customProgramCacheKey())
})

import { scatter, pebble } from '../src/nature.js'
import { random } from '../src/world.js'
test('weathered stones remain sealed and use fewer faces than the original 36', () => {
  const g = pebble()
  const { position, normal, color } = g.attributes
  assert.ok(position.count / 3 < 36)
  const edges = new Map()
  const p = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const j = i % 3 === 2 ? i - 2 : i + 1
    const key = [i, j]
      .map((k) => p.fromBufferAttribute(position, k).toArray().join(','))
      .sort()
      .join('/')
    edges.set(key, (edges.get(key) ?? 0) + 1)
    assert.ok(Math.abs(p.fromBufferAttribute(normal, i).length() - 1) < 1e-6)
    assert.ok(color.getX(i) > 0.4 && color.getX(i) < 1.2)
  }
  assert.ok([...edges.values()].every((n) => n === 2))
  g.dispose()
})
test('ground litter follows rendered elevations and only larger stones darken the soil', () => {
  const ground = (x, z) => 42 + x * 0.031 - z * 0.11
  let stones = 0,
    marks = 0,
    twigs = 0
  const pole = {}
  const batch = {
    pole,
    add(mat, geo, x, y, z, w, h) {
      if (geo === pole) {
        twigs++
        assert.ok(Math.abs(y - ground(x, z) - w * 0.24) < 1e-6)
      } else {
        if (w > 1.34 * 0.088) stones++
        assert.equal(y, ground(x, z))
      }
    },
  }
  scatter(ground, batch, {}, random(54), () => marks++)
  assert.equal(stones, marks)
  assert.ok(stones > 1000 && twigs > 1000)
})
