import test from 'node:test'
import assert from 'node:assert/strict'
import { RepeatWrapping, LinearMipmapLinearFilter } from 'three'
import { impressions, trackTexture, soleDistance } from '../src/tracks.js'
import { tread } from '../src/ground.js'

test('alternating feet place the arch on the inside and the big toe nearest the other foot', () => {
  for (const s of [-1, 1]) {
    for (const bare of [true, false]) {
      assert.ok(soleDistance(s * 0.024, -0.023, s, bare) < 0.7)
      assert.ok(soleDistance(-s * 0.024, -0.023, s, bare) > 1)
      assert.equal(soleDistance(0.017, 0.068, s, bare), soleDistance(-0.017, 0.068, -s, bare))
    }
    assert.ok(soleDistance(-s * 0.033, 0.117, s, true) < 0.1)
    assert.ok(soleDistance(s * 0.033, 0.117, s, true) > 1)
  }
})
test('gate tracks cross the long lanes and stop before the far side', () => {
  for (const z of [12, 154]) {
    assert.ok(tread(-91, z, 'gate') > 0.3)
    assert.equal(tread(-91, z, 'lane'), 0)
    assert.equal(tread(48, z, 'gate'), 0)
    assert.ok(tread(-104, z, 'lane') > 0.3 && tread(-104, z, 'gate') > 0.3)
  }
  assert.equal(tread(-104, -4, 'gate'), 0)
})

test('the soil retains scattered worn impressions, raised rims and untouched patches', () => {
  const bed = impressions()
  assert.deepEqual(bed, impressions())
  assert.ok(bed.every((x) => x >= -0.2 && x <= 1))
  const ratio = bed.filter((x) => x > 0.1).length / bed.length
  assert.ok(ratio > 0.06 && ratio < 0.26)
  assert.ok(bed.some((x) => x < -0.1))
  assert.ok(bed.filter((x) => x === 0).length > bed.length * 0.5)
})

test('heel scuffs use the spare channel without shifting steps or leaving a solid path', () => {
  const tile = trackTexture()
  const { width, height, data } = tile.image
  const scuffs = new Float32Array(width * height)
  const prints = impressions(18640817, scuffs)
  assert.deepEqual(prints, impressions())
  let marked = 0,
    outside = 0
  for (let k = 0; k < scuffs.length; k++) {
    assert.equal(data[4 * k + 3], Math.round(scuffs[k] * 255))
    if (scuffs[k] > 0.04) {
      marked++
      if (prints[k] === 0) outside++
    }
  }
  assert.ok(marked > scuffs.length * 0.04 && marked < scuffs.length * 0.22)
  assert.ok(outside > marked * 0.25)
  tile.dispose()
})

test('the track map samples the opposite edge at tile boundaries and mipmaps at distance', () => {
  const t = trackTexture()
  const { width: w, height: h, data } = t.image
  assert.equal(w, h)
  assert.equal(t.wrapS, RepeatWrapping)
  assert.equal(t.wrapT, RepeatWrapping)
  assert.equal(t.minFilter, LinearMipmapLinearFilter)
  assert.ok(t.generateMipmaps)
  const bed = impressions()
  for (let i = 0; i < w; i++) {
    assert.equal(data[4 * w * i + 1], Math.round(128 + 100 * (bed[w * i + 1] - bed[w * i + w - 1])))
    assert.equal(data[4 * i + 2], Math.round(128 + 100 * (bed[i + w] - bed[i + (h - 1) * w])))
  }
  t.dispose()
})
