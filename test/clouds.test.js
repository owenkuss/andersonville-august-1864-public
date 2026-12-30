import test from 'node:test'
import assert from 'node:assert/strict'
import { RepeatWrapping } from 'three'
import { cloudDensity } from '../src/clouds.js'

test('one reproducible high cloud map wraps at both edges with clear patches', () => {
  const texture = cloudDensity()
  const { data, width, height } = texture.image
  assert.equal(data.length, width * height)
  assert.ok(data.length <= 65536)
  assert.deepEqual(data, cloudDensity().image.data)
  assert.equal(texture.wrapS, RepeatWrapping)
  assert.equal(texture.wrapT, RepeatWrapping)
  assert.equal(texture.generateMipmaps, true)
  let edge = 0
  for (let i = 0; i < width; i++) {
    edge += Math.abs(data[i] - data[(height - 1) * width + i])
    edge += Math.abs(data[i * width] - data[i * width + width - 1])
  }
  assert.ok(edge / (2 * width) < 15)
  assert.ok(data.filter((v) => !v).length > data.length * 0.25)
  assert.ok(data.filter((v) => v > 128).length > data.length * 0.04)
})
