import * as T from 'three'
import { random } from './world.js'

// Tile a small area of churned soil. One texel is about 11 mm on the
// ground. R records compression. GB encode the X and Z slopes of the rim.
export const tileMetres = 5.6
const size = 512
const wrap = (i) => i & (size - 1)
const index = (x, z) => wrap(x) + size * wrap(z)
// The weight-bearing outer edge alternates sides with each step.
// Local coordinates are in metres about the sole center.
export function soleDistance(u, v, side, bare) {
  const outer = u * side
  const heel = (u / (bare ? 0.034 : 0.041)) ** 2 + ((v + 0.082) / 0.05) ** 2
  const arch =
    ((outer - (bare ? 0.024 : 0.013)) / (bare ? 0.018 : 0.028)) ** 2 + ((v + 0.023) / 0.068) ** 2
  if (!bare) return Math.min((u / 0.054) ** 2 + ((v - 0.061) / 0.075) ** 2, heel, arch + 0.47)
  const ball = (u / 0.049) ** 2 + ((v - 0.049 + outer * 0.18) / 0.049) ** 2
  let d = Math.min(ball, heel, arch + 0.34)
  if (v > 0.067)
    for (let i = 0; i < 5; i++) {
      const x = -0.033 + 0.019 * i
      const z = 0.117 - 0.002 * i - 0.0013 * i * i
      d = Math.min(d, ((outer - x) / (0.014 - 0.00135 * i)) ** 2 + ((v - z) / (0.018 - 0.0016 * i)) ** 2)
    }
  return d
}
export function impressions(seed = 18640817, scuffs = null) {
  const rand = random(seed),
    drag = random(seed + 1),
    bed = new Float32Array(size * size)
  const unit = tileMetres / size
  function stamp(x, z, bearing, weight, scale, bare, side) {
    const c = Math.cos(bearing),
      s = Math.sin(bearing)
    const ix = Math.floor(x / unit),
      iz = Math.floor(z / unit)
    // A sliding heel pushes a short uneven streak through the dust.
    // Use the spare channel of the same tile and keep the print RNG stable.
    if (scuffs && drag() < 0.68) {
      const reach = 0.07 + 0.21 * drag(),
        drift = (drag() - 0.5) * 0.05,
        width = (bare ? 0.035 : 0.047) * scale
      const strength = 0.36 + 0.55 * drag()
      for (let j = iz - 38; j <= iz + 38; j++)
        for (let i = ix - 38; i <= ix + 38; i++) {
          const dx = i * unit - x,
            dz = j * unit - z
          const v = -(s * dx + c * dz) - 0.076 * scale
          if (v < -0.05 || v > reach) continue
          const t = Math.max(0, v / reach)
          const u = (c * dx - s * dz - drift * t) / (width * (1 + 0.35 * t))
          if (Math.abs(u) > 1.45) continue
          const grit = 0.73 + 0.18 * Math.sin(10 * u + t) + 0.09 * Math.cos(22 * u - 2 * t)
          const dragMark = Math.max(0, 1 - u * u * 0.65) * Math.min(1, 1 + 20 * v) * (1 - t) * grit
          const k = index(i, j)
          scuffs[k] = Math.max(scuffs[k], strength * dragMark)
        }
    }
    for (let j = iz - 18; j <= iz + 18; j++) {
      for (let i = ix - 18; i <= ix + 18; i++) {
        const dx = i * unit - x,
          dz = j * unit - z
        const u = (c * dx - s * dz) / scale,
          v = (s * dx + c * dz) / scale
        const d = soleDistance(u, v, side, bare)
        if (d > 1.64) continue
        const wear = 0.92 + 0.16 * (rand() - 0.5) + 0.09 * Math.sin(i * 0.75 + j * 0.54)
        const t = Math.min(1, Math.max(0, (wear - d) * 1.9))
        const pressure = t * t * (3 - 2 * t)
        const ridge = Math.max(0, 1 - Math.abs(d - wear - 0.11) * 2.8)
        const amount = weight * (pressure * (bare ? 0.76 : 1) - 0.18 * ridge)
        const k = index(i, j)
        bed[k] = Math.min(0.98, Math.max(-0.19, bed[k] + amount * (1 - Math.max(0, bed[k]))))
      }
    }
  }
  for (let n = 0; n < 38; n++) {
    const heading = (n % 2 ? 0 : Math.PI) + (rand() - 0.5) * (n % 3 ? 1 : 6)
    let x = rand() * tileMetres,
      z = rand() * tileMetres
    const bare = rand() < 0.27,
      length = 0.43 + rand() * 0.21,
      scale = 0.84 + rand() * 0.26
    for (let i = 0; i < 7; i++) {
      const side = i % 2 ? 1 : -1
      stamp(
        x + 0.086 * side * Math.cos(heading),
        z - 0.086 * side * Math.sin(heading),
        heading + side * 0.15 + (rand() - 0.5) * 0.32,
        0.18 + 0.76 * rand() ** 2,
        scale,
        bare,
        side,
      )
      x += Math.sin(heading) * length + (rand() - 0.5) * 0.09
      z += Math.cos(heading) * length + (rand() - 0.5) * 0.09
    }
  }
  return bed
}

export function trackTexture() {
  const scuffs = new Float32Array(size * size)
  const bed = impressions(18640817, scuffs)
  const data = new Uint8Array(size * size * 4)
  const slope = (a, b) => Math.round(128 + 100 * (bed[b] - bed[a]))
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const k = index(x, z)
      data[4 * k] = Math.round(Math.max(0, bed[k]) * 255)
      data[4 * k + 1] = slope(index(x - 1, z), index(x + 1, z))
      data[4 * k + 2] = slope(index(x, z - 1), index(x, z + 1))
      data[4 * k + 3] = Math.round(scuffs[k] * 255)
    }
  const texture = new T.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
