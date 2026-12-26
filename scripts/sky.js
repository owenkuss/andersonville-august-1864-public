// Pack the upper hemisphere of the source RGBE panorama as log RGB.
// Read as linear data. Decode in src/sky.js before the scene tone mapper.
import { readFileSync, writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { FloatType } from 'three'
import assert from 'node:assert/strict'
const input = readFileSync('.cache/summer-sky.hdr')
const { width, height, data } = new HDRLoader()
  .setDataType(FloatType)
  .parse(input.buffer.slice(input.byteOffset, input.byteOffset + input.length))
assert.equal(width, 2048)
assert.equal(height, 1024)
const rows = height / 2,
  stride = width * 3 + 1
const encoded = Buffer.alloc(rows * stride)
for (let y = 0; y < rows; y++) {
  encoded[y * stride] = 1
  for (let x = 0; x < width; x++)
    for (let k = 0; k < 3; k++) {
      const idx = (x + width * y) * 4 + k
      const pack = (v) => Math.min(255, Math.round(32 * Math.log2(1 + 12 * v)))
      encoded[y * stride + 1 + x * 3 + k] = pack(data[idx]) - (x ? pack(data[idx - 4]) : 0)
    }
}
function word(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name, body) {
  const content = Buffer.concat([Buffer.from(name), body])
  return Buffer.concat([word(body.length), content, word(crc32(content))])
}
const header = Buffer.concat([word(width), word(rows), Buffer.from([8, 2, 0, 0, 0])])
writeFileSync(
  'src/assets/sky.png',
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(encoded, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]),
)
