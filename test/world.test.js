import { channel } from '../src/stream.js'
import { woodlandStand } from '../src/woodland.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  makeWorld,
  poseAt,
  X,
  Z,
  LIMIT_X,
  LIMIT_Z,
  LINE,
  FT,
  START,
  TOTAL,
  branch,
  bankMargin,
  streamLevel,
  height,
} from '../src/world.js'
import { present, people, age } from '../src/identity.js'
import { entryView } from '../src/entry-view.js'
const world = makeWorld()
test('only assigned profiles open a clear approach inside inspection distance', () => {
  for (const p of people) {
    const start = entryView(world, p.id)
    assert.equal(!!start, present.includes(p), p.id)
    if (!start) continue
    const {
      view: { x, z, yaw, pitch },
      time,
    } = start
    const target = world.people.find((q) => q.profile?.id === p.id)
    assert.ok(!world.blocked(x, z) && !world.occupied(x, z))
    assert.ok([x, z, yaw, pitch, time].every(Number.isFinite))
    assert.ok(Math.abs(pitch) <= 1.38 && Math.hypot(x - target.x, z - target.z) < 4.4)
  }
  for (const id of [null, undefined, '', 'constructor', 'unlisted'])
    assert.equal(entryView(world, id), null)
})

test('large steps cannot cross shelter, wells and downstream obstacles', () => {
  assert.ok(world.wells.length)
  for (const [x, z] of world.wells) assert.ok(world.blocked(x, z))
  assert.ok(world.blocked(47, branch(47) + 4.85))
  const shelter = world.huts.find((h) => !world.blocked(h.x - 2, h.z))
  const pos = { x: shelter.x - 2, z: shelter.z }
  world.move(pos, 4, 0)
  assert.ok(pos.x < shelter.x && !world.blocked(pos.x, pos.z))
})
test('seed reproduces profile mapping and pose across spatial cells', () => {
  const second = makeWorld()
  for (const i of [0, 3, 6, 45, 999, 12477, TOTAL - 1]) {
    assert.deepEqual(world.people[i], second.people[i])
    const p = world.people[i]
    let hits = 0
    world.grid.near(p.x, p.z, 8, (o) => {
      if (o === p) hits++
    })
    assert.equal(hits, 1)
  }
})
test('scale, stream and impassable perimeter', () => {
  assert.equal(X * 2, 779 * FT)
  assert.equal(Z * 2, 1620 * FT)
  assert.equal(LINE, 19 * FT)
  for (const sign of [-1, 1]) {
    assert.ok(world.blocked(sign * (LIMIT_X + 0.01), 0))
    assert.ok(world.blocked(0, sign * (LIMIT_Z + 0.01)))
    assert.ok(height(0, 200 * sign) > height(0, branch(0)))
  }
  assert.ok(height(80, branch(80)) < height(-80, branch(-80)))
})
test('walk across both banks, stop at rail without tunneling', () => {
  const pos = { ...START }
  world.move(pos, 0, 600)
  assert.ok(Math.abs(pos.z - LIMIT_Z) < 0.16)
  world.move(pos, 0, -600)
  assert.ok(Math.abs(pos.z + LIMIT_Z) < 0.16)
  assert.ok(world.huts.length > 3000)
  for (const h of world.huts) assert.ok(world.blocked(h.x, h.z))
})
test('the reassessed work assignment does not move other witnesses or relabel the same figure', () => {
  for (const [id, name] of [
    [9912, 'mcelroy-j'],
    [6514, 'hall-t'],
    [10557, 'harman-ha'],
    [7500, 'lull-hc'],
    [2991, 'shatzel-ah'],
    [22398, 'chapin-cb'],
    [20603, 'goss-wl'],
  ])
    assert.equal(world.people[id].profile.id, name)
  assert.equal(world.people[31395].profile, null)
  assert.equal(world.people[31395].variant, 33)
  assert.ok(!world.people.some((p) => p.profile?.id === 'hawkins-is'))
})
test('stable identities, full population and no occupied shelter centers', () => {
  assert.equal(world.people.length, TOTAL)
  assert.equal(new Set(world.people.map((p) => p.id)).size, TOTAL)
  assert.deepEqual(
    world.people
      .filter((p) => p.profile)
      .map((p) => p.profile.id)
      .sort(),
    present.map((p) => p.id).sort(),
  )
  assert.equal(age(people[0]), 32)
  assert.ok(!present.some((p) => p.basis === 'excluded'))
  for (const p of world.people) {
    for (const t of p.pose === 2 ? [0, 3, 9, 16] : [0]) {
      const { x, z } = poseAt(p, t, {})
      assert.ok(!world.blocked(x, z, 0.08))
    }
  }
})
import { makeGround, tread, moisture } from '../src/ground.js'
test('covered hollows depress actual terrain and remain inside blocked shelters', () => {
  const pits = world.huts.filter((h) => h.dug)
  const { ground } = makeGround(world.huts)
  assert.ok(pits.length > 0)
  for (const h of pits) {
    assert.ok(h.z < -65 && h.model === 2 && world.blocked(h.x, h.z))
    assert.ok(ground(h.x, h.z) < h.y - 0.04)
  }
  assert.ok(Math.abs(ground(START.x, START.z) - height(START.x, START.z)) < 0.01)
})
test('trodden lanes stop at the deadline and damp ground follows the creek', () => {
  for (const x of [-103, 0, 99]) {
    assert.equal(moisture(x, branch(x)), 1)
    assert.equal(moisture(x, branch(x) + 12), 0)
    assert.ok(tread(x, 12) > 0.3 || x > 19)
  }
  assert.ok(moisture(0, branch(0) + 10) > 0.015)
  assert.equal(tread(-X + 1, 12), 0)
  assert.ok(tread(START.x, START.z) > 0)
})
import { stations, heading, PEN } from '../src/plan.js'
import { GATES } from '../src/world.js'
test('plan and sentry spacing respect gate pens and camera direction', () => {
  assert.deepEqual([0, -Math.PI / 2, Math.PI, Math.PI / 2].map(heading), [0, 90, 180, 270])
  const posts = [0, 1, 2, 3].map(stations)
  assert.equal(posts.flat().length, 54)
  for (const g of GATES) for (const u of posts[0]) assert.ok(Math.abs(u - g) > PEN / 2 + 1)
  for (const side of posts)
    for (let i = 1; i < side.length; i++) assert.ok(Math.abs(side[i] - side[i - 1] - 90 * FT) < 5)
})
test('observer can pass a person without displacing them or increasing speed', () => {
  const pos = { ...START }
  const target = world.people[0]
  const copy = { ...target }
  for (let i = 0; i < 155; i++) {
    const before = { ...pos }
    world.walk(pos, 0, 0.05)
    assert.ok(!world.occupied(pos.x, pos.z) && !world.blocked(pos.x, pos.z))
    assert.ok(Math.hypot(pos.x - before.x, pos.z - before.z) <= 0.0500001)
  }
  assert.ok(pos.z > target.z + 1)
  assert.deepEqual(target, copy)
  for (const p of world.people.slice(0, 6)) assert.ok(world.occupied(p.x, p.z))
})

import { stanceFor, contactsAt } from '../src/postures.js'
test('the observer avoids every seated shoe, shin and planted hand across grid boundaries', () => {
  const points = new Float64Array(6),
    still = [0, 0, 0, 0]
  let shoes = 0,
    palms = 0
  for (const p of world.people) {
    if (p.pose !== 1) continue
    const stance = stanceFor(p)
    contactsAt(stance, p.phase, p.scale, p.angle, p.x, p.z, still, points)
    for (const i of [0, 2]) {
      const x = points[i],
        z = points[i + 1]
      assert.ok(world.occupied(x, z))
      assert.ok(world.occupied(x + 0.18 * Math.sin(p.angle), z + 0.18 * Math.cos(p.angle)))
      assert.ok(world.occupied((p.x + x) / 2, (p.z + z) / 2))
      shoes++
    }
    if (stance === 4) {
      assert.ok(world.occupied(points[4], points[5]))
      palms++
    }
  }
  assert.ok(shoes > 30000 && palms > 3000)
  assert.equal(world.occupied(START.x, START.z), false)
})
test('holding forward clears seated legs in the opening lane through the stream', () => {
  for (const step of [0.08, 1.82 / 60, 1.82 / 144, 0.005]) {
    const pos = { ...START }
    for (let i = 0; i < 105 / step; i++) {
      world.walk(pos, 0, step)
      assert.ok(!world.occupied(pos.x, pos.z))
    }
    assert.ok(pos.z > 98 && Math.abs(pos.x - START.x) < 0.2)
  }
})
test('a direct approach deflects around a torso, even with a long input step', () => {
  const p = world.people[0],
    pos = { x: p.x, z: p.z - 2 }
  world.walk(pos, 0, 2)
  assert.ok(Math.hypot(pos.x - p.x, pos.z - p.z) >= 0.418 * p.scale)
  assert.ok(Math.abs(pos.x - p.x) > 0.05)
  assert.ok(!world.blocked(pos.x, pos.z))
})
test('continuous observer steps keep the perimeter and bodies solid', () => {
  const pos = { ...START }
  for (let i = 0; i < 4500; i++) {
    const yaw = i * 0.0022
    world.walk(pos, Math.sin(yaw) * 0.159, Math.cos(yaw) * 0.159)
    assert.ok(!world.blocked(pos.x, pos.z) && !world.occupied(pos.x, pos.z))
  }
})
import { spring } from '../src/world.js'
import { weedCover } from '../src/weeds.js'
test('spring emerges beyond the rail with a wet hollow and clear collection point', () => {
  const { x, z, level } = spring
  const { ground } = makeGround(world.huts)
  assert.ok(x > -X && x < -X + LINE && world.blocked(x, z))
  assert.ok(z < branch(x) && ground(x, z) < level - 0.08)
  assert.equal(moisture(x, z), 1)
  assert.equal(weedCover(x, z), 0)
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    assert.ok(ground(x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1) > level)
  }
})
test('the distant woodland leaves the clearing open and follows the outer terrain', () => {
  const trees = woodlandStand()
  assert.deepEqual(trees, woodlandStand())
  assert.ok(trees.length > 200 && trees.length < 600)
  for (const { x, y, z, h } of trees) {
    assert.ok(Math.max(Math.abs(x) - X, Math.abs(z) - Z) >= 69)
    assert.equal(y, height(x, z) - 1)
    assert.ok(h >= 13 && h <= 27)
  }
})
import { floatingWood } from '../src/stream.js'
test('wood fragments ride the current east and follow the waterline through clock jumps', () => {
  const water = channel(height),
    { mesh, update } = floatingWood(water)
  const data = mesh.instanceMatrix.array
  const first = data.slice()
  assert.ok(mesh.count < 160 && (mesh.count * mesh.geometry.attributes.position.count) / 3 < 3000)
  let slow = 0,
    fast = 0
  update(1)
  for (let i = 0; i < mesh.count; i++) {
    const x = first[16 * i + 12],
      dx = data[16 * i + 12] - x
    if (dx < -200) continue
    assert.ok(dx > 0.05 && dx < 0.14)
    if (Math.abs(x) < 12 && dx < 0.085) slow++
    if (Math.abs(x) > 65 && dx > 0.092) fast++
  }
  assert.ok(slow > 0 && fast > 0)
  for (const t of [0, 13.45, 1726, 15023, 1e7]) {
    update(t)
    for (let i = 12; i < data.length; i += 16) {
      const [x, y, z] = data.subarray(i, i + 3)
      assert.ok(Math.abs(y - streamLevel(x)) < 0.001)
      assert.ok(height(x, z) < y)
      assert.ok(Math.abs(z - branch(x)) < 0.39)
    }
  }
  update(0)
  assert.deepEqual(data, first)
})
test('the stream descends east, runs below both banks and covers the channel center', () => {
  const { ground } = makeGround()
  const { position: p, waterDepth: d } = channel(ground).attributes
  const row = 481
  for (let i = 0; i < row; i++) {
    const x = p.getX(i)
    assert.ok(d.getX(i) < -0.01 && d.getX(48 * row + i) < -0.01)
    const depth = d.getX(24 * row + i)
    assert.ok(depth > 0.065 && depth < 0.215)
    assert.ok(Math.abs(p.getY(i) - streamLevel(x)) < 1e-6)
    if (i) assert.ok(p.getY(i) < p.getY(i - 1))
  }
})
test('flow follows the bend, moving more slowly through the broad section without crossing banks', () => {
  const { position: p, channelFlow: f } = channel(height).attributes
  let center = 0,
    outer = 0,
    nc = 0,
    no = 0
  for (let i = 1; i < 481; i++) {
    const x = p.getX(i),
      rate = (f.getX(i) - f.getX(i - 1)) / (x - p.getX(i - 1))
    assert.ok(rate >= 0.81 && rate < 1.91)
    if (Math.abs(x) < 15) {
      center += rate
      nc++
    }
    if (Math.abs(x) > 65) {
      outer += rate
      no++
    }
    assert.ok(Math.abs(f.getZ(i) - (branch(x + 0.5) - branch(x - 0.5))) < 1e-6)
    for (let j = i; j < p.count; j += 481) {
      assert.equal(f.getX(i), f.getX(j))
      assert.ok(Math.abs(p.getZ(j) - branch(x) - f.getY(j)) < 1e-5)
    }
  }
  assert.ok(center / nc > (1.35 * outer) / no)
})
test('Tracy’s width estimate guides the narrower reach, with broader water in the middle', () => {
  const { ground } = makeGround()
  const width = (x) => {
    const z = branch(x)
    let wet = 0
    for (let n = -120; n <= 120; n++) if (ground(x, z + n * 0.025) < streamLevel(x)) wet += 0.025
    return wet
  }
  const mean = (center) =>
    Array.from({ length: 31 }, (_, i) => width(center + i - 15)).reduce((a, b) => a + b) / 31
  for (const x of [-85, 85]) assert.ok(mean(x) > 5 * FT && mean(x) < 6 * FT)
  assert.ok(mean(0) > 2.3)
})

test('the eroded banks vary separately and meet without a ridge under the stream', () => {
  let north = 0,
    south = 0
  for (let x = -X; x < X; x += 0.125) {
    const delta = bankMargin(x, 1) - bankMargin(x, -1)
    if (delta > 0.15) north++
    if (delta < -0.15) south++
    for (const sign of [-1, 1]) {
      const margin = bankMargin(x, sign)
      assert.ok(margin > 0.4 && margin < 2.7)
      assert.ok(Math.abs(bankMargin(x + 0.001, sign) - margin) < 0.002)
      assert.ok(Math.abs(height(x, branch(x) + sign * 0.001) - height(x, branch(x))) < 0.00015)
    }
  }
  assert.ok(north > 100 && south > 100)
})
