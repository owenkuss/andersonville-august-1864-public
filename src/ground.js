import * as T from 'three'
import {
  height,
  clamp,
  GATES,
  PATHS,
  branch,
  X,
  Z,
  LINE,
  spring,
  springRadius,
  streamLevel,
  marsh,
} from './world.js'

// Traffic follows the same gaps left between groups of shelters.
export function tread(x, z, direction = 'both') {
  if (Math.abs(x) >= X - LINE || Math.abs(z) >= Z - LINE) return 0
  const across = x + 0.49 * Math.sin(z * 0.27) + 0.23 * Math.sin(z * 0.73)
  const along = z + 0.42 * Math.sin(x * 0.19) + 0.31 * Math.cos(x * 0.53)
  let d = Infinity
  if (direction !== 'gate') for (const center of PATHS) d = Math.min(d, Math.abs(across - center))
  if (x < 19 && direction !== 'lane') for (const gate of GATES) d = Math.min(d, Math.abs(along - gate))
  return clamp((1.9 - d) / 1.52, 0, 1) * (0.77 + 0.19 * Math.sin(0.61 * x + 0.67 * z))
}
export function moisture(x, z) {
  if (Math.abs(x - spring.x) < 2 && Math.abs(z - spring.z) < 2)
    return clamp((1.47 - springRadius(x, z)) * 1.6, 0, 1)
  const delta = height(x, z) - streamLevel(x)
  const d = Math.abs(z - branch(x))
  const soft = clamp((0.22 - delta) * 5, 0, 1) * clamp((9 - d) / 3, 0, 1)
  const patch = 0.51 + 0.28 * Math.sin(x * 0.64 + z * 0.57) + 0.18 * Math.sin(z * 1.07 - x * 0.31)
  return Math.max(soft, marsh(x) * patch * clamp((12 - d) / 5, 0, 1))
}

// Use dense rows for the stream. Positions and inverse mapping must use the
// same row boundaries so contact points follow the triangles actually drawn.
const width = 262,
  depth = 524,
  cols = 400,
  rows = 600
const bands = [
  [0, -262],
  [308, 57],
  [334, 64],
  [340, 66],
  [430, 86],
  [600, 262],
]
function mapBand(value, from) {
  const to = 1 - from
  for (let i = 1; i < bands.length; i++) {
    const a = bands[i - 1],
      b = bands[i]
    if (value <= b[from]) {
      const mix = (value - a[from]) / (b[from] - a[from])
      return a[to] + (b[to] - a[to]) * mix
    }
  }
  return bands.at(-1)[to]
}

export function makeGround(huts = []) {
  const terrain = new T.PlaneGeometry(width, depth, cols, rows).rotateX(-Math.PI / 2)
  const { position, uv } = terrain.attributes
  for (let r = 0; r <= rows; r++) {
    const z = mapBand(r, 0)
    for (let col = 0; col <= cols; col++) {
      const i = r * (cols + 1) + col,
        x = position.getX(i)
      uv.setY(i, 0.5 - z / depth)
      let y = height(x, z)
      if (Math.abs(x - spring.x) < 2 && Math.abs(z - spring.z) < 2) {
        const r = springRadius(x, z)
        const bowl = spring.level - 0.21 + 0.32 * r * r
        const mix = 1 - T.MathUtils.smoothstep(r, 1.27, 1.98)
        y = T.MathUtils.lerp(
          y,
          Math.min(spring.level + 0.128 + 0.024 * Math.sin(x * 13 + z * 8), bowl),
          mix,
        )
      }
      position.setXYZ(i, x, y, z)
    }
  }
  // Shallow reconstructions confined to the covered northern excavations.
  for (const hut of huts) {
    if (!hut.dug) continue
    const col = Math.round((hut.x / width + 0.5) * cols),
      row = Math.round(mapBand(hut.z, 1))
    for (let r = row - 2; r <= row + 2; r++)
      for (let c = col - 3; c <= col + 3; c++) {
        const i = r * (cols + 1) + c,
          dx = position.getX(i) - hut.x,
          dz = position.getZ(i) - hut.z
        const u = (dx * hut.c - dz * hut.s) / hut.w,
          v = (dx * hut.s + dz * hut.c) / hut.d
        const depth = (0.52 + hut.tint * 0.23) * clamp(1.55 - 6.5 * (u * u + v * v), 0, 1)
        if (depth > 0) position.setY(i, position.getY(i) - depth)
      }
  }
  terrain.computeVertexNormals()
  function ground(x, z) {
    const u = clamp(x / width + 0.5, 0, 1) * cols,
      v = mapBand(clamp(z, -depth / 2, depth / 2), 1)
    const c = Math.min(cols - 1, Math.floor(u)),
      r = Math.min(rows - 1, Math.floor(v))
    const i = r * (cols + 1) + c,
      dx = u - c,
      dz = v - r
    const b = position.getY(i + 1),
      d = position.getY(i + cols + 1)
    // PlaneGeometry splits the cell along the top-right to bottom-left edge.
    if (dx + dz <= 1) return (1 - dx - dz) * position.getY(i) + dx * b + dz * d
    return (dx + dz - 1) * position.getY(i + cols + 2) + (1 - dz) * b + (1 - dx) * d
  }
  return { terrain, ground }
}
