import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'

// The sides support a short roof in this illustrative northern shelter.
export const wallTop = 0.34
export const wallOffset = 0.32

function clayBlock(detail = true) {
  const n = detail ? 3 : 1
  const block = new T.BoxGeometry(1, 1, 1, n, n, n)
  const { position: p, uv } = block.attributes
  const tones = []
  for (let i = 0; i < p.count; i++) {
    // Each face owns its normals. Displace coincident corners identically.
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const chip = Math.sin(16 * x + 10 * y - 29 * z)
    const edge = Number(Math.abs(x) > 0.4) + Number(Math.abs(y) > 0.4) + Number(Math.abs(z) > 0.4)
    if (detail) {
      const inset = (edge - 1) * (0.026 + 0.012 * chip)
      const bevel = (v, t) => Math.sign(v) * (Math.abs(v) > 0.4 ? 0.5 - inset : t)
      p.setXYZ(i, bevel(x, 0.409), bevel(y, 0.34) + chip * 0.014, bevel(z, 0.457))
    }
    const light = detail ? 0.91 + 0.11 * y + 0.065 * chip - 0.074 * (edge - 1) : 0.9
    tones.push(light, light * 0.97, light * 0.93)
    uv.setXY(i, uv.getX(i) * 0.4, uv.getY(i) * 0.21)
  }
  block.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  block.computeVertexNormals()
  return block
}

// Keep a single instance per wall at either distance, including for
// ray tests. The near mesh has staggered joints and worn edges.
export function clayWall(detail = true) {
  if (!detail) return clayBlock(false)
  const blocks = []
  for (let row = 0; row < 4; row++) {
    const count = 4 + (row % 2)
    for (let j = 0; j < count; j++) {
      const block = clayBlock()
      const chip = Math.sin(j * 17 + row * 7 + 0.36)
      block.scale(1 + chip * 0.07, 0.269, 1 / count + 0.006)
      block.translate(0.032 * chip, (row + 0.5) / 4 - 0.5, (j + 0.5) / count - 0.5)
      const { color } = block.attributes
      for (let i = 0; i < color.array.length; i++) color.array[i] *= 1 + 0.13 * chip
      blocks.push(block)
    }
  }
  return mergeGeometries(blocks)
}

export function clayCourses(hut, fit, place) {
  const { x, z, c, s, w, d, angle, seed } = hut
  const height = fit.scale * wallTop + 0.071
  for (const side of [-1, 1]) {
    const u = wallOffset * w * side
    const y = fit.base + (fit.du * u) / w - 0.071 + height * 0.5
    const width = 0.237 + 0.021 * Math.sin(seed * 53 + side)
    place(
      x + c * u,
      y,
      z - s * u,
      width,
      height,
      d,
      Math.sin(seed * 31 + side) > 0 ? 0x996746 : 0x865436,
      angle,
      0,
      0,
      { du: (fit.du * width) / w, dv: fit.rise },
    )
  }
}
