import test from 'node:test'
import assert from 'node:assert/strict'
import { recoveryView } from '../src/recovery.js'
import { START, LIMIT_X, LIMIT_Z } from '../src/world.js'

const saved = { ...START, time: 25.77, version: 1 }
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
