import test from 'node:test'
import assert from 'node:assert/strict'
import { recoveryView, viewpointLink, readViewpoint } from '../src/recovery.js'
import { readFileSync } from 'node:fs'
import { START, LIMIT_X, LIMIT_Z, makeWorld } from '../src/world.js'

const saved = { ...START, time: 25.77, version: 1 }
test('a viewpoint round trips without settings, near-zero angles or edge positions being rounded away', () => {
  const pos = { ...START, x: -LIMIT_X + 1e-9, yaw: 1e-8, quality: 2, person: 'unused' }
  const url = new URL(viewpointLink(pos, 1.625), 'https://example.org/camp/?near=example')
  assert.equal(url.pathname, '/camp/')
  assert.equal(url.search, '')
  assert.deepEqual(recoveryView(readViewpoint(url.hash)), {
    view: { ...START, x: pos.x, yaw: pos.yaw },
    time: 1.625,
  })
  for (const s of [
    '1,,,,,',
    '1,1,2,3,0,0,1',
    '2,1,2,3,0,1',
    '1,0,0,NaN,0,1',
    '1,1e900,2,3,0,1',
    '1,0,0,1,0,-1',
    '1,0,300,1,0,1',
    '1,0,0,1,1.4,1',
  ])
    assert.equal(readViewpoint('#view=' + s), null)
})
test('all eight gallery links land in distinct unobstructed positions', () => {
  const world = makeWorld()
  const params = Array.from(
    readFileSync('views.html', 'utf8').matchAll(/href="\.\/(#view=[^"]+)"/g),
    (m) => m[1],
  )
  assert.equal(params.length, 8)
  const points = new Set()
  for (const hash of params) {
    const saved = readViewpoint(hash)
    assert.ok(recoveryView(saved, world), hash)
    points.add([saved.x, saved.z].join(','))
  }
  assert.equal(points.size, 8)
})
test('restoring graphics copies just the camera and elapsed time', () => {
  const next = recoveryView(
    { ...saved, unexpected: true },
    { blocked: () => false, occupied: () => false },
  )
  assert.deepEqual(next, { view: START, time: 25.77 })
  next.view.x++
  assert.equal(saved.x, START.x)
})
test('invalid state and blocked or occupied positions fall back to normal entry', () => {
  for (const bad of [
    null,
    {},
    2,
    '',
    ...[
      { version: 2 },
      { x: Infinity },
      { yaw: NaN },
      { pitch: 1.5 },
      { z: '3' },
      { time: -1 },
      { x: -LIMIT_X - 1 },
      { z: LIMIT_Z + 1 },
    ].map((v) => ({ ...saved, ...v })),
  ])
    assert.equal(recoveryView(bad), null)
  for (const blocked of [true, false])
    assert.equal(recoveryView(saved, { blocked: () => blocked, occupied: () => !blocked }), null)
})
