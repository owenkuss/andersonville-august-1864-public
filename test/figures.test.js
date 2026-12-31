import test from 'node:test'
import assert from 'node:assert/strict'
import { animateMaterial } from '../src/figure-material.js'
import { ShaderLib, Vector3 } from 'three'
import { figure } from '../src/figure.js'
import { makeGround } from '../src/ground.js'
import { stanceFor, stances, contactsAt, FIRST_SEATED, gaitAt, joints } from '../src/postures.js'
import { makeWorld } from '../src/world.js'
import { kneeFrame } from '../src/trousers.js'

test('lit heads use the pose rotations before the shadow offset while depth shares the motion', () => {
  for (const kind of ['standard', 'depth']) {
    const lit = kind === 'standard'
    const shader = { ...ShaderLib[kind], uniforms: {} }
    animateMaterial({}, { value: 1 }, {}, lit ? {} : null, {}, {}).onBeforeCompile(shader)
    const source = shader.vertexShader
    assert.ok(source.includes('local.xz=swivel*local.xz'))
    assert.ok(source.includes('local.yz=bow*local.yz'))
    if (lit) {
      const base = source.indexOf('#include <normal_vertex>')
      const head = source.indexOf('vNormal=transformedNormal;')
      assert.ok(base >= 0 && head > base && head < source.indexOf('#include <shadowmap_vertex>'))
      assert.ok(source.includes('facing.xz=swivel*facing.xz'))
      assert.ok(source.includes('facing.yz=bow*facing.yz'))
    }
  }
})
test('both knee panels follow the bend and face away from the back of the leg in every pose', () => {
  for (let i = 0; i < stances.length; i++)
    for (const s of [-1, 1]) {
      const {
        knee,
        along: [y, z],
      } = kneeFrame(i, s)
      const { hip, ankle } = joints(i, s)
      assert.deepEqual(knee, joints(i, s).knee)
      assert.ok(Math.abs(Math.hypot(y, z) - 1) < 1e-9)
      const project = (p) => (p[1] - knee[1]) * y + (p[2] - knee[2]) * z
      assert.ok(project(hip) > 0.12 && project(ankle) < -0.12)
      // The repair should face upward on a bent knee, forward on a standing one.
      assert.ok(i >= FIRST_SEATED ? -z > 0.98 : y > 0.98)
    }
})

test('sleeve sides face out through every elbow bend in all three cuts', () => {
  for (let stance = 0; stance < stances.length; stance++)
    for (const detail of [1, 2]) {
      const g = figure(stance, detail)
      const { position, part, radial } = g.attributes
      const vector = (a, k) => new Vector3().fromBufferAttribute(a, k)
      let sides = 0
      for (let j = 0; j < g.index.count; j += 3) {
        const keys = Array.from(g.index.array.subarray(j, j + 3))
        if (!keys.every((k) => [11, 12].includes(part.getX(k)))) continue
        const centers = keys.map((k) => vector(position, k).sub(vector(radial, k)))
        if (centers.every((c) => c.distanceTo(centers[0]) < 1e-6)) continue // shoulder cap
        const out = keys.reduce((v, k) => v.add(vector(radial, k)), new Vector3())
        for (const [upper, lower] of [
          [0.858, 0.931],
          [1, 0.931],
          [1, 1.32],
        ]) {
          const [a, b, c] = keys.map((k, i) =>
            centers[i].clone().addScaledVector(vector(radial, k), part.getX(k) === 11 ? upper : lower),
          )
          assert.ok(b.sub(a).cross(c.sub(a)).dot(out) > 0)
        }
        sides++
      }
      assert.equal(sides, detail === 1 ? 168 : 816)
      g.dispose()
    }
})

test('sleeve and cuff coordinates follow both arms through every posture', () => {
  for (const level of [1, 2])
    for (let stance = 0; stance < stances.length; stance++) {
      const mesh = figure(stance, level)
      const { part, color } = mesh.attributes
      for (const arm of [-3, 3])
        for (const cuff of [false, true]) {
          let t = -Infinity,
            first = Infinity,
            rows = 0
          let sum = 0,
            ring = 0
          for (let i = 0; i < part.count; i++) {
            if (part.getY(i) !== arm || !(cuff ? [13] : [11, 12]).includes(part.getX(i))) continue
            assert.ok(color.getX(i) > 0.25)
            const y = color.getY(i)
            if (y !== t) {
              if (ring) assert.ok(Math.abs(sum / ring) < 0.04)
              assert.ok(y > t)
              first = Math.min(first, y)
              t = y
              sum = ring = 0
              rows++
            }
            sum += Math.cos(color.getZ(i))
            ring++
          }
          assert.ok(first <= 0 && t >= (cuff ? 0.99 : 1.99))
          assert.equal(rows, cuff ? (level === 2 ? 8 : 2) : level === 2 ? 18 : 7)
        }
      mesh.dispose()
    }
})

test('postures keep standing, walking and seated groups distinct across the census', () => {
  const world = makeWorld()
  const counts = stances.map(() => 0)
  for (const p of world.people) {
    const stance = stanceFor(p)
    counts[stance]++
    assert.equal(stance >= FIRST_SEATED, p.pose === 1)
    if (p.profile) assert.notEqual(stances[stance], 'dish')
    if (p.pose === 2) assert.equal(stance, 0)
  }
  assert.ok(counts.every((c) => c > 0))
  console.log('postures', Object.fromEntries(stances.map((key, i) => [key, counts[i]])))
})

test('all figure resolutions have valid meshes with the same shoulder and heel anchors', () => {
  for (let i = 0; i < stances.length; i++) {
    let previous = 0
    for (let detail = 0; detail < 3; detail++) {
      const g = figure(i, detail),
        v = g.attributes.position
      for (const attribute of Object.values(g.attributes)) {
        assert.equal(attribute.count, v.count)
        assert.ok(attribute.array.every(Number.isFinite))
      }
      assert.ok(g.index.array.every((j) => j < v.count))
      assert.ok(g.index.count > previous)
      previous = g.index.count
      g.computeBoundingBox()
      assert.ok(g.boundingBox.max.y > (i < FIRST_SEATED ? 1.6 : 0.92))
      for (const side of [-1, 1]) {
        const { ankle, shoulder } = joints(i, side)
        for (const position of [ankle, shoulder]) {
          const target = new Vector3(...position)
          let found = false
          for (let j = 0; j < v.count && !found; j++) {
            if (new Vector3().fromBufferAttribute(v, j).distanceTo(target) < 0.095) found = true
          }
          assert.ok(found)
        }
      }
    }
  }
})

test('every shoulder rim has a matching face on the inside of each edge', () => {
  for (let stance = 0; stance < stances.length; stance++) {
    for (const [detail, sides] of [4, 7, 12].entries()) {
      const g = figure(stance, detail)
      const { part } = g.attributes
      const idx = g.index.array
      for (const sign of [-1, 1]) {
        let first = 0
        while (first < part.count && !(part.getX(first) === 11 && part.getY(first) === 3 * sign)) first++
        assert.ok(first + sides <= part.count)
        const edges = new Map()
        for (let i = 0; i < idx.length; i += 3) {
          for (let j = 0; j < 3; j++) {
            const a = idx[i + j] - first,
              b = idx[i + ((j + 1) % 3)] - first
            if (a < 0 || b < 0 || a >= sides || b >= sides) continue
            const key = a * sides + b
            edges.set(key, (edges.get(key) ?? 0) + 1)
          }
        }
        for (let j = 0; j < sides; j++) {
          const k = (j + 1) % sides
          assert.equal(edges.get(j * sides + k), 1)
          assert.equal(edges.get(k * sides + j), 1)
        }
      }
      g.dispose()
    }
  }
})

test('the supporting foot stays planted between turns and the opposite foot lifts', () => {
  const out = new Float32Array(4)
  for (const direction of [1, -1]) {
    for (const scale of [0.914, 1, 1.048]) {
      let planted
      for (let i = 1; i < 49; i++) {
        const arc = i * 0.01
        const wave = (direction === 1 ? 0 : Math.PI) + Math.asin(arc / 2.5)
        const [z, lift, , opposite] = gaitAt(wave, 0, out)
        assert.equal(lift, 0)
        assert.ok(opposite > 0 && opposite < 0.083)
        out[0] = z / scale
        out[2] /= scale
        const sole = contactsAt(
          0,
          wave,
          scale,
          direction === 1 ? 0 : Math.PI,
          0,
          2.5 * Math.sin(wave),
          out,
          [],
        )[1]
        if (i === 1) planted = sole
        assert.ok(Math.abs(sole - planted) < 0.00001)
      }
    }
  }
  assert.ok(gaitAt(Math.PI / 2, 0, out).every((x) => Math.abs(x) < 1e-6))
})

test('foot sampling agrees with the rendered triangle planes on both slopes and in the creek', () => {
  const { terrain, ground } = makeGround()
  const indices = terrain.index.array
  for (const row of [1, 131, 339, 340, 374, 429, 430, 511, 599]) {
    for (const face of [0, 1]) {
      const offset = 3 * ((row * 400 + 67) * 2 + face)
      const sample = new Vector3()
      for (let i = 0; i < 3; i++) {
        const v = new Vector3().fromBufferAttribute(terrain.attributes.position, indices[offset + i])
        sample.addScaledVector(v, [0.16, 0.33, 0.51][i])
      }
      assert.ok(Math.abs(ground(sample.x, sample.z) - sample.y) < 0.00001)
    }
  }
})

test('sculpted faces have paired recessed eyes and the brow above them', () => {
  const { position: p, part } = figure(0, 2).attributes
  for (const sign of [-1, 1]) {
    const depth = (y) => {
      let z = 0
      for (let i = 0; i < p.count; i++)
        if (
          part.getX(i) === 3 &&
          part.getY(i) === 2 &&
          Math.abs(p.getY(i) - y) < 0.001 &&
          Math.abs(p.getX(i) * sign - 0.031) < 0.006
        )
          z = Math.max(z, p.getZ(i))
      assert.ok(z > 0.07)
      return z
    }
    assert.ok(depth(1.613) > depth(1.583))
  }
})

test('staged groups and chores leave historical assignments and walker paths alone', () => {
  const { people } = makeWorld()
  for (const task of ['carry', 'wash']) {
    const group = people.filter((p) => p.task === task)
    assert.ok(group.length > 0)
    for (const p of group) {
      assert.ok(!p.profile)
      assert.equal(p.pose, task === 'carry' ? 2 : 1)
      assert.equal(stanceFor(p), task === 'carry' ? 0 : 6)
    }
  }
  const paired = people.filter((p) => p.peer != null)
  assert.ok(paired.length > 0)
  for (const p of paired) {
    const q = people[p.peer]
    assert.equal(q.peer, p.id)
    assert.ok(Math.abs(p.peerPitch + q.peerPitch) < 1e-12)
    const bearing = Math.atan2(q.x - p.x, q.z - p.z)
    assert.ok(Math.cos(p.angle - p.peerTurn - bearing) > 1 - 1e-10)
    assert.ok(Math.abs(p.peerPitch) <= 0.22)
    assert.equal(Math.sign(p.peerPitch), Math.sign(p.y - q.y + 1.59 * (p.scale - q.scale)))
    assert.ok(!p.profile && p.pose === 0 && Math.hypot(q.x - p.x, q.z - p.z) < 2)
  }
})
import { filteredViews, silhouetteSheet, size, views } from '../src/silhouettes.js'
test('distant body projections retain clothing, hats, limbs and posture for every facing', () => {
  const atlas = silhouetteSheet()
  const { data, width, height } = atlas.image
  assert.equal(width, size * views)
  assert.equal(height, stances.length * size * 3)
  for (let row = 0; row < stances.length * 3; row++)
    for (let col = 0; col < views; col++) {
      const parts = new Set()
      let peak = 0,
        base = size
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const index = ((row * size + y) * width + col * size + x) * 2
          if (data[index]) {
            parts.add(data[index] - 1)
            peak = Math.max(peak, y)
            base = Math.min(base, y)
            assert.ok(data[index] <= 15 && data[index + 1] > 0)
          }
        }
      assert.ok(base <= 3 && peak > (row < 9 ? 31 : 16) && peak < (row < 9 ? 39 : 25))
      assert.ok(parts.has(1) && parts.has(2))
      assert.equal(parts.has(5), row % 3 === 1)
      assert.equal(parts.has(0), row % 3 === 2)
    }
})
test('the outer 3D ring keeps a planted toe and heel at each ankle for twelve triangles per figure', () => {
  for (let i = 0; i < stances.length; i++) {
    const g = figure(i, 0)
    const { part, position } = g.attributes
    assert.ok(g.index.count / 3 <= 200)
    for (const side of [-1, 1]) {
      const { ankle } = joints(i, side)
      const offsets = []
      let triangles = 0
      for (let k = 0; k < g.index.count; k += 3) {
        const v = g.index.getX(k)
        if (part.getX(v) !== 26 || part.getY(v) !== 4 * side) continue
        triangles++
        assert.ok(position.getY(v) < 0.005)
        offsets.push(position.getZ(v) - ankle[2])
      }
      assert.equal(triangles, 6)
      assert.ok(Math.max(...offsets) > 0.17 && Math.min(...offsets) < -0.08)
    }
  }
})
test('the shortened trouser hems overlap the knee on each posture', () => {
  for (let stance = 0; stance < stances.length; stance++) {
    const { part, position } = figure(stance, 2).attributes
    for (const side of [-1, 1]) {
      const joint = new Vector3(...joints(stance, side).knee)
      let d = Infinity
      for (let j = 0; j < part.count; j++)
        if (part.getX(j) === 23 && part.getY(j) === side * 4)
          d = Math.min(d, new Vector3().fromBufferAttribute(position, j).distanceTo(joint))
      assert.ok(d < 0.072)
    }
  }
})
test('a connected beard shell and paired eyelids follow the head on all poses', () => {
  for (let i = 0; i < stances.length; i++) {
    const { part, position, radial } = figure(i, 2).attributes
    let beard = 0
    const lids = [0, 0]
    for (let k = 0; k < position.count; k++) {
      const surface = part.getX(k)
      if (surface === 9) beard++
      if (surface === 24) {
        assert.equal(part.getY(k), 2)
        assert.ok(radial.getX(k) >= 0 && radial.getX(k) < 0.017)
        lids[Number(position.getX(k) > 0)]++
      }
    }
    assert.equal(beard, 8 * 36)
    assert.deepEqual(lids, [52, 52])
  }
})
import { fitStride, soleSlope, soleRoll, palmGrade } from '../src/postures.js'
test('walking joint solution preserves the two segment lengths over uneven ground', () => {
  const step = new Float32Array(4),
    k = new Float32Array(4)
  for (const scale of [0.914, 1, 1.048])
    for (let frame = 0; frame < 650; frame++) {
      const time = frame / 40
      gaitAt(1.26, time, step)
      step[0] /= scale
      step[2] /= scale
      const heights = [0.029 * Math.sin(time * 2), 0.027 * Math.cos(time * 3)]
      const y = 0.862 + fitStride(step, ...heights, k)
      assert.ok(y <= 0.862 && y > 0.76)
      for (const i of [0, 2]) {
        const kneeY = 0.495 + k[i],
          kneeZ = 0.024 + k[i + 1]
        const ankle = 0.092 + step[i + 1] + heights[i / 2]
        assert.ok(Math.abs(Math.hypot(kneeY - y, kneeZ) - Math.hypot(0.367, 0.024)) < 0.00001)
        assert.ok(
          Math.abs(Math.hypot(kneeY - ankle, kneeZ + 0.011 - step[i]) - Math.hypot(0.403, 0.035)) <
            0.00001,
        )
      }
    }
})
test('toe inclination reverses on turning around and stays scale independent', () => {
  const ground = (x, z) => 0.14 * x - 0.08 * z
  for (const angle of [0, 0.76, Math.PI / 2, 3])
    for (const scale of [0.914, 1.048]) {
      const tilt = soleSlope(ground, 16, 120, angle, scale)
      assert.ok(Math.abs(Math.tan(tilt) - (0.14 * Math.sin(angle) - 0.08 * Math.cos(angle))) < 1e-8)
      assert.ok(Math.abs(tilt + soleSlope(ground, 16, 120, angle + Math.PI, scale)) < 1e-8)
    }
})
test('filtered silhouettes preserve occupancy and lighting without interpolating wardrobe IDs', () => {
  const sheet = silhouetteSheet(),
    { data, width } = sheet.image
  const { bodies, details, limbs, surface } = filteredViews(sheet)
  assert.ok(surface.generateMipmaps)
  assert.equal(bodies.image.depth, stances.length * 3 * views)
  assert.ok(bodies.generateMipmaps && details.generateMipmaps && limbs.generateMipmaps)
  const c = limbs.image.data
  const totals = [0, 0, 0, 0]
  const a = bodies.image.data,
    b = details.image.data
  for (let i = 0; i < a.length; i += 4) {
    const pixel = i / 4,
      tile = Math.floor(pixel / (size * size))
    const x = (tile % views) * size + (pixel % size)
    const y = Math.floor(tile / views) * size + (Math.floor(pixel / size) % size)
    const source = (y * width + x) * 2
    assert.equal(a[i + 3], data[source] ? 255 : 0)
    const normals = surface.image.data
    assert.equal(normals[i + 3], a[i + 3])
    if (a[i + 3]) {
      const length = Math.hypot(
        normals[i] / 127.5 - 1,
        normals[i + 1] / 127.5 - 1,
        normals[i + 2] / 127.5 - 1,
      )
      assert.ok(Math.abs(length - 1) < 0.007)
    } else assert.equal(normals[i] + normals[i + 1] + normals[i + 2], 0)
    for (let k = 0; k < 4; k++) {
      if (c[i + k]) assert.equal(data[source], k + 12)
      totals[k] += c[i + k]
    }
    assert.equal(
      a[i] +
        a[i + 1] +
        a[i + 2] +
        b[i] +
        b[i + 1] +
        b[i + 2] +
        b[i + 3] +
        c[i] +
        c[i + 1] +
        c[i + 2] +
        c[i + 3],
      data[source + 1],
    )
  }
  assert.ok(totals.every((v) => v > 0))
})
test('close hair has tapered locks bound to each head and a limited triangle budget', () => {
  for (let i = 0; i < stances.length; i++) {
    const g = figure(i, 2),
      { part, radial, position } = g.attributes
    let tips = 0
    for (let j = 0; j < part.count; j++) {
      if (part.getX(j) !== 4 || radial.getY(j) !== 1) continue
      assert.equal(part.getY(j), 2)
      assert.equal(radial.getZ(j), tips % 2 === 0 ? -1 : 1)
      assert.ok(radial.getX(j) < 0)
      const y = position.getY(j) + (i >= FIRST_SEATED ? 0.745 : 0)
      assert.ok(y > 1.49 && y < 1.7)
      tips++
    }
    assert.equal(tips, 108)
    assert.ok(g.index.count / 3 < 8000)
  }
})
import { sampleTones } from '../src/complexion.js'
test('face samples stay inside each tile and exclude dark borders and facial features', () => {
  const pixels = new Uint8Array(400 * 200 * 4)
  for (let y = 0; y < 200; y++)
    for (let x = 0; x < 400; x++) {
      const face = Math.floor(x / 100) + 4 * Math.floor(y / 100)
      const u = x % 100,
        v = y % 100
      if (v >= 45 && v <= 55 && ((u >= 26 && u <= 38) || (u >= 62 && u <= 74)))
        pixels[(400 * y + x) * 4] = 20 + face * 22
    }
  const tones = sampleTones(pixels, 400, 200)
  assert.equal(tones.length, 8)
  assert.ok(tones.every((tone, i) => tone.r > (i ? tones[i - 1].r : 0) && !tone.g && !tone.b))
  assert.throws(() => sampleTones(pixels, 400, 201))
})

test('heel, toe and both edges sit on a compound grade for any heading', () => {
  const ground = (x, z) => 0.22 * x - 0.16 * z
  for (const angle of [0, 0.55, 1.8, 3.2, 4.79, 5.78]) {
    const pitch = soleSlope(ground, 0, 0, angle, 1.04)
    const roll = soleRoll(ground, 0, 0, angle, 1.04, pitch)
    for (const u of [-0.044, 0.044])
      for (const v of [-0.104, 0.104]) {
        const x = u * Math.cos(roll)
        const y = u * Math.sin(roll) * Math.cos(pitch) + v * Math.sin(pitch)
        const z = v * Math.cos(pitch) - u * Math.sin(roll) * Math.sin(pitch)
        const c = Math.cos(angle),
          s = Math.sin(angle)
        assert.ok(Math.abs(y - ground(x * c + z * s, z * c - x * s)) < 1e-10)
      }
  }
})

test('shoe uppers, toes and stepped heels rotate around the same ankle in every pose', () => {
  for (let i = 0; i < stances.length; i++) {
    const { position, part, radial } = figure(i, 2).attributes
    for (const side of [-1, 1]) {
      let heel = false,
        toe = false
      const { ankle } = joints(i, side)
      for (let j = 0; j < part.count; j++) {
        if (part.getY(j) !== side * 4 || ![14, 15, 16].includes(part.getX(j))) continue
        assert.ok(Math.abs(position.getX(j) - ankle[0] - radial.getX(j)) < 1e-6)
        const z = position.getZ(j) - ankle[2]
        assert.ok(Math.abs(z - radial.getY(j) - radial.getZ(j)) < 1e-6)
        if (position.getY(j) === 0) {
          assert.ok(z < 0.02)
          heel ||= z < -0.07
        }
        toe ||= z > 0.169 && position.getY(j) < 0.015
      }
      assert.ok(heel && toe)
    }
  }
})

test('bare toes taper toward the outside of each foot in all postures', () => {
  for (let stance = 0; stance < stances.length; stance++) {
    const mesh = figure(stance, 2),
      middle = figure(stance, 1)
    const { position, part } = mesh.attributes
    for (const side of [-1, 1]) {
      const { ankle } = joints(stance, side)
      const tips = Array.from({ length: part.count }, (_, i) => i).filter(
        (i) => part.getX(i) === 16 && part.getY(i) === side * 4,
      )
      assert.equal(tips.length, 125)
      const forward = Array.from({ length: 5 }, (_, j) =>
        Math.max(...tips.slice(j * 25, j * 25 + 25).map((i) => position.getZ(i) - ankle[2])),
      )
      assert.ok(forward[0] > 0.17 && forward[0] < 0.18)
      assert.ok(forward[4] > 0.13 && forward[4] < 0.145)
      for (let j = 1; j < 5; j++) assert.ok(forward[j] < forward[j - 1])
      assert.ok(tips.every((i) => position.getY(i) > 0.004 && position.getY(i) < 0.043))
    }
    const ids = middle.attributes.part
    assert.equal(
      Array.from({ length: ids.count }, (_, i) => ids.getX(i)).filter((id) => id === 26).length,
      84,
    )
    mesh.dispose()
    middle.dispose()
  }
})

test('only anonymous seated figures mend cloth and their hands meet the upper fold', () => {
  const workers = makeWorld().people.filter((p) => p.task === 'mend')
  assert.ok(workers.length > 0 && workers.length < 500)
  assert.ok(workers.every((p) => !p.profile && p.pose === 1 && stances[stanceFor(p)] === 'mend'))
  const id = stances.indexOf('mend')
  for (const level of [1, 2]) {
    const { part, position } = figure(id, level).attributes
    for (const s of [-1, 1]) {
      const { hand, wrist } = joints(id, s)
      const grip = new Vector3(...wrist).addScaledVector(
        new Vector3(...hand).normalize(),
        s > 0 ? 0.135 : 0.103,
      )
      let gap = Infinity
      for (let j = 0; j < position.count; j++)
        if (part.getX(j) === 25)
          gap = Math.min(gap, grip.distanceTo(new Vector3().fromBufferAttribute(position, j)))
      assert.ok(gap < 0.04)
    }
  }
})
test('relaxed hands spread across the palm and curl toward it on both sides', () => {
  const { part, position } = figure(0, 2).attributes
  for (const s of [-1, 1]) {
    const { wrist, hand } = joints(0, s)
    const along = new Vector3(...hand).normalize(),
      width = new Vector3().crossVectors(along, new Vector3(1, 0, 0)).normalize()
    const curl = new Vector3().crossVectors(along, width).multiplyScalar(s)
    const points = []
    for (let k = 0; k < part.count; k++)
      if (part.getX(k) === 3 && part.getY(k) === 3 * s) {
        const v = new Vector3().fromBufferAttribute(position, k).sub(new Vector3(...wrist))
        points.push({ length: v.dot(along), across: v.dot(width), inward: v.dot(curl) })
      }
    const palm = points.filter((p) => Math.abs(p.length - 0.061) < 1e-5)
    assert.equal(palm.length, 8)
    assert.ok(Math.max(...palm.map((p) => p.across)) > 0.036)
    assert.ok(Math.max(...palm.map((p) => p.inward)) < 0.02)
    const tips = [-1.5, -0.5, 0.5, 1.5].map(
      (j) =>
        points
          .filter((p) => Math.abs(p.across - j * 0.017) < 0.007)
          .sort((a, b) => b.length - a.length)[0],
    )
    assert.ok(
      tips[0].length < tips[1].length &&
        tips[1].length < tips[2].length &&
        tips[3].length < tips[2].length,
    )
    assert.ok(tips[0].inward > tips[3].inward && tips[3].inward > 0.019)
    assert.ok(points.some((p) => p.across > 0.04 && p.inward > 0.02))
  }
})
test('the wool crown follows the head and has a raised uneven top seam', () => {
  for (let stance = 0; stance < stances.length; stance++) {
    const { position, part, normal } = figure(stance, 2).attributes
    const heights = []
    for (let i = 0; i < part.count; i++)
      if (part.getX(i) === 19) {
        assert.equal(part.getY(i), 2)
        heights.push(position.getY(i) + (stance >= FIRST_SEATED ? 0.745 : 0))
        assert.ok(Number.isFinite(normal.getY(i)))
      }
    assert.equal(heights.length, 96)
    const seam = heights.slice(48, 64)
    assert.ok(Math.max(...seam) - Math.min(...seam) > 0.009)
    assert.ok(Math.min(...heights) > 1.62 && Math.max(...heights) < 1.74)
  }
})
import { soleContacts } from '../src/sole-contacts.js'
import { Scene } from 'three'
test('the braced palm and seat share terrain contacts and cast differently sized shadows', () => {
  const ground = (x, z) => x * 0.17 - z * 0.22
  const a = 1.72,
    c = Math.cos(a),
    s = Math.sin(a)
  const g = palmGrade(ground, 2, -3, a, 1.02, [])
  assert.ok(Math.abs(g[0] - ground(c, -s)) < 1e-10 && Math.abs(g[1] - ground(s, c)) < 1e-10)
  const pts = contactsAt(4, 0, 1, 0, 0, 0, [0, 0, 0, 0], [])
  assert.deepEqual(pts.slice(4), [0.312 * 0.795, -0.34 * 0.915])
  const scene = new Scene(),
    batch = soleContacts(scene, ground, 4)
  batch.seated(0, 0, 0, 1, 1, pts)
  batch.seated(1, 2, 0, 1, 1, null)
  batch.flush()
  const geo = scene.children[0].geometry,
    p = geo.attributes.position
  assert.equal(geo.drawRange.count, 3 * 16 * 3)
  assert.ok(Math.abs(p.getX(22) - pts[4]) < 1e-6 && Math.abs(p.getZ(22) - pts[5]) < 1e-6)
  assert.ok(p.getX(8) > 2 * (p.getX(23) - p.getX(22)))
  const { position, part } = figure(4, 2).attributes
  const hand = []
  for (let i = 0; i < part.count; i++)
    if (part.getX(i) === 3 && part.getY(i) === 3) hand.push(position.getY(i))
  assert.ok(hand.length > 100 && Math.min(...hand) > 0 && Math.min(...hand) < 0.009)
})

test('near sole shading conforms to the ground, follows lifted feet and fades before the detail cutoff', () => {
  const ground = (x, z) => x * 0.108 + z * 0.24 + 0.01 * Math.cos(z * 3)
  const scene = new Scene(),
    batch = soleContacts(scene, ground, 3)
  batch.add(1, -2, 0.25, 1, 0, 2)
  batch.add(-0.71, 2.2, -0.5, 1, 0.08, 2)
  batch.add(1.12, -1, 0.4, 1, 0, 7.2)
  batch.add(0, 0, 0, 1, 0, 9)
  batch.flush()
  const mesh = scene.children[0],
    geo = mesh.geometry
  assert.equal(geo.drawRange.count, 3 * 16 * 3)
  assert.ok(mesh.visible && !mesh.material.depthWrite)
  const { position: p, contact } = geo.attributes
  assert.equal(p.getX(7), 1)
  assert.equal(p.getZ(7), -2)
  for (let i = 0; i < p.count; i++)
    assert.ok(Math.abs(ground(p.getX(i), p.getZ(i)) + 0.0015 - p.getY(i)) < 1e-6)
  assert.ok(contact.getX(15) < contact.getX(0) * 0.25)
  assert.ok(contact.getX(30) < contact.getX(0) * 0.25)
  for (let i = 0; i < geo.drawRange.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => new Vector3().fromBufferAttribute(p, geo.index.getX(i + j)))
    assert.ok(b.sub(a).cross(c.sub(a)).y > 0)
  }
  batch.add(0, 0, 0, 1, 0, 5)
  batch.add(0, 0, 0, 1, 0, 6)
  batch.add(0, 0, 0, 1, 0, 7)
  batch.flush()
  assert.ok(contact.getX(0) > 0.58)
  assert.ok(contact.getX(0) > contact.getX(15) && contact.getX(15) > contact.getX(30))
  batch.add(0, 0, 0, 1, 0, 8)
  batch.flush()
  assert.equal(geo.drawRange.count, 0)
  assert.ok(!mesh.visible)
})
test('only carriers have pails and their grip sits within the curled fingers', () => {
  for (const detail of [1, 2]) {
    const plain = figure(0, detail)
    const loaded = figure(0, detail, true)
    assert.ok(plain.index.count < loaded.index.count)
    assert.ok(loaded.index.count / 3 < 8000)
    const part = plain.attributes.part
    for (let i = 0; i < part.count; i++) assert.notEqual(part.getX(i), 17)
    const { part: id, position: p } = loaded.attributes
    let grip = 0,
      fingers = 0,
      inner = Infinity,
      leg = -Infinity
    for (let i = 0; i < id.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      if (id.getX(i) === 17) {
        inner = Math.min(inner, x)
        if (Math.hypot(x - 0.205, y - 0.743, z - 0.066) < 0.012) grip++
      }
      if (id.getY(i) === 4 && y > 0.33 && y < 0.73) leg = Math.max(leg, x)
      if (id.getX(i) === 3 && id.getY(i) === 3 && Math.hypot(x - 0.205, y - 0.743, z - 0.066) < 0.024)
        fingers++
    }
    assert.ok(grip > 0 && fingers > 0)
    // Allow the full lateral weight shift and widest body at either detail.
    assert.ok(inner + 0.096 - 0.019 > leg + 0.006)
  }
})
test('the pail has a rolled lip with an inner wall and closed base at both detail levels', () => {
  for (const lod of [1, 2]) {
    const g = figure(0, lod, true)
    const { position: p, part, color } = g.attributes
    const radius = (i) => Math.hypot(p.getX(i) - 0.205, p.getZ(i) - 0.066)
    const vertices = Array.from({ length: p.count }, (_, i) => i).filter((i) => part.getX(i) === 17)
    const bottom = vertices.filter((i) => radius(i) < 1e-5)
    assert.equal(bottom.length, lod === 2 ? 24 : 16)
    assert.ok(bottom.some((i) => p.getY(i) > 0.432 && color.getX(i) < 0.3))
    const lip = vertices.filter((i) => radius(i) > 0.093 && p.getY(i) > 0.615)
    assert.equal(lip.length, lod === 2 ? 12 : 8)
    assert.ok(lip.every((i) => color.getX(i) > 1.4))
  }
})
