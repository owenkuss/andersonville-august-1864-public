import * as T from 'three'
import { figure } from './figure.js'
import { stances } from './postures.js'

// Eight orthographic views of each posture, bare, broad-brimmed and capped.
// Store palette indices and a shading factor, so the same sheet can
// represent every wardrobe. Only these two bytes are needed per texel.
export const views = 8,
  size = 48,
  span = 2.4
export function silhouetteSheet() {
  const cols = views * size,
    rows = stances.length * size * 3
  const data = new Uint8Array(cols * rows * 2),
    depth = new Float32Array(size * size)
  const scale = size / span
  for (let pose = 0; pose < stances.length; pose++) {
    const geo = figure(pose, 1),
      { position, part, normal, color } = geo.attributes
    const indices = geo.index.array
    const xs = new Float32Array(position.count),
      ys = new Float32Array(position.count),
      zs = new Float32Array(position.count)
    for (let side = 0; side < views; side++) {
      const a = (side * 2 * Math.PI) / views,
        c = Math.cos(a),
        s = Math.sin(a)
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        xs[i] = (x * c - z * s) * scale + size / 2
        ys[i] = y * scale + 1
        zs[i] = x * s + z * c
      }
      for (let hat = 0; hat < 3; hat++) {
        depth.fill(-Infinity)
        const origin = side * size + (3 * pose + hat) * size * cols
        for (let k = 0; k < indices.length; k += 3) {
          const i = indices[k],
            j = indices[k + 1],
            l = indices[k + 2]
          let id = part.getX(i)
          if (
            (hat !== 1 && (id === 5 || id === 7)) ||
            (hat !== 2 && id >= 19 && id <= 21) ||
            id === 23 ||
            id === 16 ||
            id === 17 ||
            id === 18
          )
            continue
          // Four separately filtered weights preserve clothing cuts at the
          // transition to the last 3D ring. A turned cuff follows the upper arm.
          if (id === 11 || id === 13) id = 11
          else if (id === 22) id = 13
          else if (id === 26) id = 14
          else if (id === 25) id = 1
          else if (id === 19) id = 0
          else if (id >= 14) id = 6
          const x = xs[i],
            y = ys[i],
            ax = xs[j] - x,
            ay = ys[j] - y,
            bx = xs[l] - x,
            by = ys[l] - y
          const det = ax * by - bx * ay
          if (Math.abs(det) < 1e-6) continue
          const left = Math.max(0, Math.floor(Math.min(x, xs[j], xs[l]))),
            right = Math.min(size - 1, Math.floor(Math.max(x, xs[j], xs[l])))
          const bottom = Math.max(0, Math.floor(Math.min(y, ys[j], ys[l]))),
            top = Math.min(size - 1, Math.floor(Math.max(y, ys[j], ys[l])))
          const light = Math.max(
            0,
            normal.getY(i) * 0.69 + (normal.getX(i) * s + normal.getZ(i) * c) * 0.46,
          )
          const shade = Math.min(255, Math.round(color.getX(i) * (135 + light * 105)))
          for (let v = bottom; v <= top; v++)
            for (let u = left; u <= right; u++) {
              const dx = u + 0.5 - x,
                dy = v + 0.5 - y
              const b = (dx * by - dy * bx) / det,
                d = (ax * dy - ay * dx) / det
              if (b < 0 || d < 0 || b + d > 1) continue
              const z = zs[i] + b * (zs[j] - zs[i]) + d * (zs[l] - zs[i])
              const index = u + v * size
              if (z <= depth[index]) continue
              depth[index] = z
              const start = (origin + v * cols + u) * 2
              data[start] = id + 1
              data[start + 1] = shade
            }
        }
      }
    }
    geo.dispose()
  }
  return new T.DataTexture(data, cols, rows, T.RGFormat)
}

// Palette IDs cannot be interpolated. Instead store eleven independently
// filtered material weights and coverage, one isolated layer per view.
// All figure variants reuse these layers, even at the smallest mip level.
export function filteredViews(sheet = silhouetteSheet()) {
  const { width, data } = sheet.image
  const count = stances.length * 3 * views
  const texture = () => {
    const array = new T.DataArrayTexture(new Uint8Array(size * size * count * 4), size, size, count)
    array.generateMipmaps = true
    array.minFilter = T.LinearMipmapLinearFilter
    array.magFilter = T.LinearFilter
    array.needsUpdate = true
    return array
  }
  const bodies = texture(),
    details = texture(),
    limbs = texture()
  const base = bodies.image.data,
    trim = details.image.data,
    cuts = limbs.image.data
  for (let tile = 0; tile < count; tile++) {
    const origin = (tile % views) * size + Math.floor(tile / views) * size * width
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const source = (origin + y * width + x) * 2
        const id = data[source] - 1
        if (id < 0) continue
        const shade = data[source + 1],
          target = ((tile * size + y) * size + x) * 4
        base[target + 3] = 255
        if (id >= 1 && id <= 3) base[target + id - 1] = shade
        else if (id >= 11) cuts[target + id - 11] = shade
        else trim[target + (id === 4 || id === 9 ? 0 : id === 5 ? 1 : id === 0 ? 2 : 3)] = shade
      }
  }
  sheet.dispose()
  return { bodies, details, limbs }
}
