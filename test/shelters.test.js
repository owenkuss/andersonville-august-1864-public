import test from 'node:test'
import assert from 'node:assert/strict'
import {
  washedShirt,
  laundryShader,
  shelterPole,
  drape,
  roofFit,
  blanketShader,
} from '../src/shelters.js'
import { ShaderLib, Vector4 } from 'three'
import { makeWorld } from '../src/world.js'
import { makeGround } from '../src/ground.js'
import { clayWall, clayCourses, wallTop, wallOffset } from '../src/clay.js'

test('shelter poles keep cut ends on the supports and closed rims at close range', () => {
  for (const near of [true, false]) {
    const g = shelterPole(near)
    const { position: p, normal, color, uv } = g.attributes
    assert.ok(normal.array.every(Number.isFinite))
    assert.ok(uv.array.every(Number.isFinite))
    assert.equal(color.count, p.count)
    assert.equal(g.index.count / 3, near ? 70 : 6)
    const edges = new Map()
    const vertex = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((x) => Math.round(x * 1e5)).join(',')
    for (let i = 0; i < g.index.count; i++) {
      const a = g.index.getX(i),
        b = g.index.getX(i % 3 === 2 ? i - 2 : i + 1)
      const key = [vertex(a), vertex(b)].sort().join('/')
      edges.set(key, (edges.get(key) ?? 0) + 1)
      if (Math.abs(p.getY(a)) > 0.4) {
        assert.ok(Math.abs(Math.abs(p.getY(a)) - 0.5) < 0.014)
        assert.ok(Math.hypot(p.getX(a), p.getZ(a)) < 0.54)
      }
    }
    if (near) assert.ok([...edges.values()].every((n) => n === 2))
  }
})
test('drying shirts rest on their pole and share a fixed fold across light and shadow passes', () => {
  const { position: p, uv } = washedShirt().attributes
  let top = 0
  for (let i = 0; i < p.count; i++) {
    if (uv.getY(i) === 0.5) {
      assert.ok(Math.abs(p.getY(i) - 0.024) < 1e-6 && !p.getZ(i))
      top++
    }
    assert.ok(Math.hypot(p.getY(i), p.getZ(i)) > 0.021)
  }
  assert.equal(top, 25)
  const time = { value: 1 }
  for (const kind of ['depth', 'standard']) {
    const shader = { ...ShaderLib[kind], uniforms: {} }
    laundryShader(shader, time)
    assert.equal(shader.uniforms.breezeTime, time)
    assert.match(shader.vertexShader, /transformed.yz=laundryBend\(position\)/)
    if (kind === 'standard') assert.match(shader.vertexShader, /objectNormal.yz=laundryBend/)
  }
})
test('the baked light response matches a fresh normal calculation on each windblown roof', () => {
  for (let id = 0; id < 8; id++)
    for (const detail of [
      [10, 6],
      [4, 2],
    ]) {
      const geo = drape(id, ...detail)
      const { normal, lift, foldX, foldZ, uv } = geo.attributes
      for (const wave of [0, 1.04, -3.47, 21.35]) {
        const wind = new Vector4(
          Math.sin(wave),
          Math.cos(wave),
          Math.sin(2.8 * wave),
          Math.cos(2.8 * wave),
        ).multiplyScalar(0.79)
        const moved = geo.clone()
        const p = moved.attributes.position
        const dot = (attr, i) => new Vector4().fromBufferAttribute(attr, i).dot(wind)
        for (let i = 0; i < p.count; i++) {
          const slack = Math.hypot(lift.getX(i), lift.getY(i))
          const rise =
            0.79 *
            slack *
            (Math.sin(wave + uv.getY(i) * 3.7) +
              0.31 * Math.sin(2.8 * wave + uv.getX(i) * 4 + uv.getY(i) * 8))
          assert.ok(Math.abs(rise - dot(lift, i)) < 1e-7)
          p.setY(i, p.getY(i) + rise)
        }
        moved.computeVertexNormals()
        for (let i = 0; i < p.count; i++) {
          const predicted = new Vector3()
            .fromBufferAttribute(normal, i)
            .add(new Vector3(dot(foldX, i), 0, dot(foldZ, i)))
            .normalize()
          const measured = new Vector3().fromBufferAttribute(moved.attributes.normal, i)
          assert.ok(predicted.distanceTo(measured) < 3e-6)
        }
      }
    }
})

test('the sun and view use the same moving folds, holes and frayed edges', () => {
  const time = { value: 1 },
    stain = {}
  for (const material of [ShaderLib.depth, ShaderLib.standard]) {
    const shader = { ...material, uniforms: {} }
    blanketShader(shader, stain, time)
    assert.equal(shader.uniforms.breezeTime, time)
    assert.equal(shader.uniforms.stain.value, stain)
    assert.match(shader.vertexShader, /transformed.y\+=dot\(lift,wind\)/)
    if (material === ShaderLib.standard)
      assert.match(shader.vertexShader, /objectNormal=normalize\(objectNormal.*dot\(foldZ,wind\)/)
    assert.match(shader.fragmentShader, /fray<.*discard/)
  }
  for (let id = 0; id < 8; id++)
    for (const detail of [
      [10, 6],
      [4, 2],
    ]) {
      const { uv, lift } = drape(id, ...detail).attributes
      let moving = 0
      for (let i = 0; i < uv.count; i++) {
        const x = uv.getX(i),
          s = Math.hypot(lift.getX(i), lift.getY(i))
        if (x === 0 || x === 1 || (![2, 5, 6].includes(id) && x === 0.5)) assert.equal(s, 0)
        assert.ok(s >= 0 && s < 0.0171)
        if (s > 0) moving++
      }
      assert.ok(moving > 0)
    }
})

test('low hems follow the rendered terrain while raised blankets stay open', () => {
  const { huts } = makeWorld()
  const { ground } = makeGround(huts)
  const covers = Array.from({ length: 8 }, (_, id) => drape(id).attributes.position)
  let n = 0
  for (const hut of huts) {
    const { x, y, z, c, s, w, d, h, model: k } = hut
    const { base, du, dv, scale, rise } = roofFit(hut, ground)
    const lean = [2, 5, 6].includes(k)
    const pos = covers[k]
    assert.ok(scale > 0.3)
    for (const row of [0, 6]) {
      const level = (i) => base + pos.getX(i) * du + pos.getZ(i) * dv + scale * pos.getY(i)
      const post = row * 11 + (lean ? 10 : 5)
      assert.ok(Math.abs(level(post) - y - h - 0.07 - rise * pos.getZ(post)) < 1e-6)
      if (k === 4 || k === 6) {
        assert.equal(base, y + 0.07)
        assert.equal(scale, h)
        continue
      }
      for (const col of lean ? [0] : [0, 10]) {
        const i = row * 11 + col,
          u = pos.getX(i) * w,
          v = pos.getZ(i) * d
        const actual =
          k === 7
            ? base + (du * u) / w + (rise * v) / d + scale * wallTop
            : ground(x + c * u + s * v, z - s * u + c * v)
        assert.ok(Math.abs(level(i) - actual) < 0.05)
        n++
      }
    }
  }
  assert.ok(n > 11000)
})

test('clay courses fit below the roof and embed into the slope on both sides', () => {
  const { huts } = makeWorld()
  const { ground } = makeGround(huts)
  for (const hut of huts.filter((h) => h.model === 7)) {
    const fit = roofFit(hut, ground)
    let count = 0
    clayCourses(hut, fit, (x, y, z, w, h, d, tint, angle, tilt, bank, grade) => {
      const { s, c } = hut
      const u = ((x - hut.x) * c - (z - hut.z) * s) / hut.w
      const v = ((x - hut.x) * s + (z - hut.z) * c) / hut.d
      count++
      for (const end of [-0.5, 0, 0.5]) {
        const edge = y + end * grade.dv
        assert.ok(edge - h / 2 < ground(x + end * d * s, z + end * d * c))
      }
      {
        const target = fit.base + fit.du * u + fit.rise * v + fit.scale * wallTop
        assert.ok(Math.abs(y + h / 2 - target) < 0.006)
        assert.ok(Math.abs(Math.abs(u) - wallOffset) * hut.w < w / 2)
      }
      assert.ok(Number.isFinite(grade.du + grade.dv))
    })
    assert.equal(count, 2)
  }
  for (const detail of [true, false]) {
    const g = clayWall(detail)
    assert.equal(g.index.count / 3, detail ? 108 * 18 : 12)
    assert.ok(g.attributes.normal.array.every(Number.isFinite))
    assert.equal(g.attributes.position.count, g.attributes.color.count)
  }
})

test('blanket corners, beam and midpoint anchors stay put across the detail switch', () => {
  for (let id = 0; id < 8; id++) {
    const near = drape(id),
      far = drape(id, 4, 2)
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i <= 2; i++) {
        for (const key of ['position', 'color']) {
          const a = near.attributes[key],
            b = far.attributes[key]
          for (const component of ['getX', 'getY', 'getZ']) {
            assert.equal(a[component](j * 33 + i * 5), b[component](j * 5 + i * 2))
          }
        }
      }
    near.dispose()
    far.dispose()
  }
})

test('blankets land on their supporting poles at both viewing distances', () => {
  for (let id = 0; id < 8; id++) {
    const slope = [2, 5, 6].includes(id)
    const posts = [[slope ? 0.5 : 0, 1]]
    if (id === 4) posts.push([-0.49, 0.39], [0.49, 0.39])
    if (id === 6) posts.push([-0.49, 0.6])
    for (const [cols, rows] of [
      [10, 6],
      [4, 2],
    ]) {
      const geo = drape(id, cols, rows)
      const { position: p, normal } = geo.attributes
      assert.ok(normal.array.every(Number.isFinite))
      for (const z of [-0.478, 0.478])
        for (const [x, h] of posts) {
          const y = h + z * 0.115 * Math.sin(id + 2)
          let nearest = Infinity
          for (let i = 0; i < p.count; i++)
            nearest = Math.min(nearest, Math.hypot(p.getX(i) - x, p.getY(i) - y, p.getZ(i) - z))
          assert.ok(nearest < 0.000001, 'missing support on blanket ' + id)
        }
    }
  }
})
import { bedroll, rollPlacement, boardStack } from '../src/bedding.js'
import { Vector3, Euler } from 'three'

test('stacked boards rest on sloping ground and clear the posts and claywork', () => {
  const { huts } = makeWorld(),
    { ground } = makeGround(huts)
  let stacks = 0
  for (const hut of huts) {
    if (hut.dug || hut.seed < 0.64 || hut.seed >= 0.82) continue
    const boards = boardStack(hut, ground)
    const corner = (p, i, j, k) =>
      new Vector3(i * p.w, j * p.h, k * p.d)
        .applyEuler(new Euler(p.tilt, p.angle, p.bank, 'YXZ'))
        .add(p.pos)
    const [base, top] = boards
    assert.ok(corner(base, 0, 0.5, 0).distanceTo(corner(top, 0, -0.5, 0)) < 1e-6)
    const normal = corner(base, 0, 0.5, 0).sub(base.pos).normalize()
    for (const i of [-0.5, 0.5])
      for (const k of [-0.5, 0.5]) {
        const foot = corner(base, i, -0.5, k)
        assert.ok(Math.abs(foot.y - ground(foot.x, foot.z)) < 0.025)
        assert.ok(Math.abs(corner(top, i, -0.5, k).sub(base.pos).dot(normal) - base.h / 2) < 1e-6)
        const u = (foot.x - hut.x) * hut.c - (foot.z - hut.z) * hut.s
        const v = (foot.x - hut.x) * hut.s + (foot.z - hut.z) * hut.c
        if (hut.model === 7) assert.ok(Math.abs(u) < wallOffset * hut.w - 0.15)
        assert.ok(Math.abs(v) < 0.478 * hut.d - 0.04)
      }
    stacks++
  }
  assert.ok(stacks > 500)
})
test('rolled blankets have compressed ties, closed ends and a flat underside', () => {
  const geo = bedroll()
  const { position: p, uv, normal } = geo.attributes
  assert.ok(normal.array.every(Number.isFinite))
  assert.equal(geo.index.count / 3, 200)
  for (const row of [3, 7]) {
    assert.ok(p.getY(row * 11) < p.getY((row - 1) * 11) - 0.04)
    assert.ok(p.getY(row * 11) < p.getY((row + 1) * 11) - 0.04)
  }
  for (let j = 0; j < 10; j++) {
    assert.equal(p.getY(j * 11 + 5), 0)
    for (const [offset, copy] of [
      [0, 111],
      [99, 122],
    ]) {
      for (const key of ['getX', 'getY', 'getZ']) assert.equal(p[key](offset + j), p[key](copy + j))
      assert.ok(uv.getX(copy + j) > 1)
    }
  }
  assert.ok(normal.getX(110) < -0.98 && normal.getX(121) > 0.98)
})
test('blanket ends meet tilted ground and clear the sides of clay shelters', () => {
  const ground = (x, z) => 0.21 * x - 0.07 * z
  for (const model of [2, 4, 7])
    for (const a of [-0.1, 1.49, 3.8]) {
      const c = Math.cos(a),
        s = Math.sin(a)
      const hut = { w: 1.32, d: 2.1, x: 3, z: 20, c, s, model, seed: 0.24 }
      const p = rollPlacement(hut, ground)
      for (const sign of [-1, 1]) {
        const run = sign * 0.5 * p.length * Math.cos(p.bank)
        const y = p.y + sign * 0.5 * p.length * Math.sin(p.bank)
        assert.ok(Math.abs(y + 0.009 - ground(p.x + run * c, p.z - run * s)) < 1e-6)
      }
      if (model === 7) assert.ok(p.length * 0.52 < 0.32 * hut.w - 0.14)
    }
})
