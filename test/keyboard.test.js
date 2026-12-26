import { KeyboardLook } from '../src/keyboard.js'
import assert from 'node:assert/strict'
import test from 'node:test'

test('a short tap between frames moves by the held duration at any frame rate', () => {
  for (const fps of [5, 15, 30, 60, 144]) {
    const pos = { yaw: 0, pitch: 0 },
      look = new KeyboardLook()
    look.change('ArrowRight', true, pos, 10, 90)
    for (let now = 10 + 1000 / fps; now < 54; now += 1000 / fps) look.advance(pos, now, 90)
    look.change('ArrowRight', false, pos, 54, 90)
    look.advance(pos, 1000, 90)
    assert.ok(Math.abs(pos.yaw + Math.PI * 0.022) < 1e-8)
    assert.equal(pos.pitch, 0)
  }
})
test('precision turning applies for exactly the held interval and clears at pause', () => {
  const pos = { yaw: 0, pitch: 1.36 },
    look = new KeyboardLook()
  assert.equal(look.change('KeyW', true, pos, 0, 90), false)
  look.change('ArrowUp', true, pos, 0, 90)
  look.change('ArrowLeft', true, pos, 0, 90)
  look.change('ShiftRight', true, pos, 100, 90)
  look.change('ShiftRight', false, pos, 200, 90)
  assert.ok(Math.abs(pos.yaw - Math.PI * 0.061) < 1e-8)
  assert.equal(pos.pitch, 1.38)
  look.clear()
  const saved = { ...pos }
  look.advance(pos, 20000, 90)
  assert.deepEqual(pos, saved)
})
