import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { paling, railBoard, railStake, boardSpans } from '../src/palisade.js'

test('hewn faces meet on both sides and the cut top closes the stockade', () => {
  for (const variant of [0, 1]) {
    const geo = paling(variant)
    const { position: p, normal, uv } = geo.attributes
    assert.ok(normal.array.every(Number.isFinite) && uv.array.every(Number.isFinite))
    const read = (i) => new Vector3().fromBufferAttribute(p, i)
    for (let i = 0; i < 8; i++) {
      assert.ok(read(i * 4 + 1).equals(read(32 + i)))
      assert.ok(read(i * 4 + 3).equals(read(32 + ((i + 1) % 8))))
    }
    for (const start of [0, 16]) {
      for (let j = 0; j < 4; j++) {
        const corner = read(start + j)
        assert.equal(corner.x, start ? 0.5 : -0.5)
        assert.ok(Math.abs(corner.z) >= 0.17)
      }
    }
    for (let i = 0; i < geo.index.count; i += 3) {
      const [a, b, c] = [i, i + 1, i + 2].map((n) => read(geo.index.getX(n)))
      const center = a.clone().add(b).add(c)
      const n = b.sub(a).cross(c.sub(a)).normalize()
      if (i >= 48) assert.ok(n.y > 0.95)
      else assert.ok(n.dot(center) > 0.75)
    }
    assert.ok(geo.index.count / 3 <= 22)
  }
})
test('the stockade samples grain inside one board and carries it across both hewn corners', () => {
  for (const variant of [0, 1]) {
    const uv = paling(variant).attributes.uv
    for (let i = 0; i < uv.count; i++) assert.ok(Math.abs(uv.getX(i) * 0.22 * 1024) < 17)
    for (const face of [1, 2, 5, 6]) {
      for (const rise of [0, 1]) assert.equal(uv.getX(4 * face + 2 + rise), uv.getX(4 * face + 4 + rise))
    }
    for (const i of [8, 24]) assert.ok(Math.abs(uv.getX(i + 2) - uv.getX(i)) > 0.07)
  }
})
test('thin horizontal boards meet the stake tops with long grain and closed ends', () => {
  const rail = railBoard(),
    stake = railStake()
  const { position: p, uv, normal } = rail.attributes
  assert.equal(rail.index.count / 3, 32)
  assert.ok(normal.array.every(Number.isFinite))
  for (let i = 0; i < 36; i += 6) {
    assert.equal(p.getX(i), -0.5)
    assert.equal(p.getX(i + 4), 0.5)
    assert.equal(uv.getX(i), uv.getX(i + 4))
    assert.ok(uv.getY(i + 4) - uv.getY(i) > 0.5)
    for (const j of [i, i + 4]) assert.ok(p.getY(j) >= -0.5 && p.getY(j) < 0.54)
  }
  for (let j = 36; j < 48; j++) assert.equal(normal.getX(j), j < 42 ? -1 : 1)
  for (let j = 32; j < 40; j++) assert.equal(stake.attributes.position.getY(j), 0.5)
  assert.ok(stake.attributes.normal.array.every(Number.isFinite))
})
test('each board joint has one post, including all four enclosure corners', () => {
  const joints = new Set(),
    supports = new Set()
  for (const alongZ of [false, true])
    for (const dir of [-1, 1]) {
      const key = (u) =>
        [alongZ ? dir * 15 : u, alongZ ? u : dir * 26].map((x) => Math.round(x * 10000)).join(',')
      for (const { u, span, support } of boardSpans(alongZ ? 28 : 17, 2, alongZ, dir)) {
        joints.add(key(u))
        joints.add(key(u + span))
        assert.ok(!supports.has(key(support)))
        supports.add(key(support))
      }
    }
  assert.deepEqual(supports, joints)
  for (const g of [railBoard(), railStake()]) {
    const { uv } = g.attributes
    for (let i = 0; i < uv.count; i++) assert.ok(Math.abs(uv.getX(i) * 0.22) < 0.044)
  }
})
