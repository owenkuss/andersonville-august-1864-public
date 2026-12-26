import test from 'node:test'
import assert from 'node:assert/strict'
import { fitSeating } from '../src/seating.js'
import { contactsAt, stanceFor } from '../src/postures.js'
import { makeWorld, Cells, poseAt } from '../src/world.js'

test('facing seats separate their shoes without moving a documented placement', () => {
  const a = { id: 0, x: 0, z: 0, pose: 1, phase: 0.19, angle: 0, scale: 1, profile: { id: 'fixed' } }
  const b = { id: 1, x: 0, z: 1.47, pose: 1, phase: 0.19, angle: Math.PI, scale: 1 }
  const people = [a, b],
    spacing = {
      near(x, z, r, visit) {
        people.forEach(visit)
      },
    }
  const before = structuredClone(a)
  const result = fitSeating(people, spacing, () => false)
  assert.equal(result.changed, 1)
  assert.deepEqual(a, before)
  assert.notEqual(b.angle, Math.PI)
  assert.deepEqual([b.x, b.z], [0, 1.47])
  assert.deepEqual(
    fitSeating(people, spacing, () => false),
    { changed: 0, unresolved: 0 },
  )
})

test('blocked shelters and nearby knees trigger only the necessary changes', () => {
  const seat = { id: 0, x: 0, z: 0, pose: 1, phase: 0.23, angle: 0, scale: 1 }
  const spacing = { near() {} }
  const blocked = (x, z) => z > 0.61
  assert.equal(fitSeating([seat], spacing, blocked).changed, 1)
  assert.equal(fitSeating([seat], spacing, blocked).changed, 0)
})
test('all final seats clear the sampled legs, fixed bodies and obstacles on a second pass', () => {
  const { seating, people, blocked } = makeWorld()
  assert.ok(seating.changed > 1200)
  assert.equal(seating.unresolved, 0)
  const fixed = people.find((p) => p.profile?.id === 'brown-jd')
  assert.equal(fixed.id, 4087)
  assert.equal(fixed.angle, Math.PI / 2)
  const grid = new Cells(1)
  for (const p of people) grid.put(p)
  assert.deepEqual(fitSeating(people, grid, blocked), { changed: 0, unresolved: 0 })
})
test('a blocked named seat stays fixed and reports the unsolved constraint', () => {
  const p = { id: 0, x: 0, z: 0, phase: 0.12, pose: 1, scale: 1, profile: { id: 'fixed' }, angle: 0.14 }
  const before = structuredClone(p)
  const result = fitSeating([p], { near() {} }, () => true)
  assert.deepEqual(result, { changed: 0, unresolved: 1 })
  assert.deepEqual(p, before)
})

test('supporting palms clear adjacent hands, shoes and obstacles across the stockade', () => {
  const { people, blocked } = makeWorld(),
    grid = new Cells(1),
    palms = []
  for (const p of people) {
    if (p.tucked) {
      assert.ok(!p.profile && p.pose === 1 && stanceFor(p) === 3)
    }
    if (p.pose !== 1) continue
    const points = []
    contactsAt(stanceFor(p), p.phase, p.scale, p.angle, p.x, p.z, [0, 0, 0, 0], points)
    for (let i = 0; i < points.length; i += 2) {
      const forward = i === 4 ? 0 : 0.06 * p.scale
      const q = {
        x: points[i] + forward * Math.sin(p.angle),
        z: points[i + 1] + forward * Math.cos(p.angle),
      }
      if (i === 4) palms.push(q)
      grid.put(q)
    }
  }
  assert.ok(palms.length > 4500)
  for (const p of palms) {
    assert.ok(!blocked(p.x, p.z, 0.115))
    grid.near(p.x, p.z, 0.17, (q) => {
      if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 0.17)
    })
  }
})

test('an anonymous seat only changes posture when its support hand cannot fit', () => {
  const seat = { id: 0, x: 0, z: 0, pose: 1, angle: 0, scale: 1, phase: 0.04 }
  const gap = (x, z) => z < -0.05 || Math.abs(x) > 0.35
  assert.equal(stanceFor(seat), 4)
  assert.deepEqual(fitSeating([seat], { near() {} }, gap), { changed: 1, unresolved: 0 })
  assert.equal(stanceFor(seat), 3)
  assert.equal(seat.angle, 0)
})

test('seated feet and supporting hands clear every five metre walking path including the turns', () => {
  const { people, grid } = makeWorld()
  let checks = 0
  for (const walker of people) {
    if (walker.pose !== 2) continue
    const x = poseAt(walker, 0, {}).x
    grid.near(x, walker.z, 4, (p) => {
      if (p.pose !== 1) return
      const points = []
      contactsAt(stanceFor(p), p.phase, p.scale, p.angle, p.x, p.z, [0, 0, 0, 0], points)
      for (let i = 0; i < points.length; i += 2) {
        const reach = i < 4 ? 0.06 * p.scale : 0
        const u = points[i] + Math.sin(p.angle) * reach,
          v = points[i + 1] + Math.cos(p.angle) * reach
        const z = Math.max(walker.z - 2.5, Math.min(walker.z + 2.5, v))
        assert.ok(Math.hypot(u - x, v - z) >= 0.32, 'seat ' + p.id + ' and walker ' + walker.id)
        checks++
      }
    })
  }
  assert.ok(checks > 1000)
})
