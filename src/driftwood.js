import * as T from 'three'
import { X, branch, random, streamLevel } from './world.js'

// A broken piece of wood. Length follows local Z. The uneven upper ridge
// catches light while the lower half beds into the bank.
export function splinter() {
  const vertices = [],
    uv = [],
    triangles = []
  const sections = [
    [-0.5, 0.09, 0.35, -0.21],
    [-0.28, 0.46, 0.42, -0.08],
    [0.12, 0.41, 0.52, 0.08],
    [0.39, 0.35, 0.31, 0.06],
    [0.5, 0.05, 0.31, 0.22],
  ]
  for (const [z, r, h, dx] of sections) {
    const base = vertices.length / 3
    for (const [x, y, u] of [
      [-r, -0.5, 0],
      [-r, 0.24, 0.12],
      [r * 0.19, h, 0.51],
      [r, -0.04, 0.88],
      [r, -0.5, 1],
    ]) {
      vertices.push(x + dx, y, z)
      uv.push(u * 0.43, (z + 0.5) * 0.22)
    }
    if (base)
      for (let i = base; i < base + 4; i++) {
        triangles.push(i - 5, i, i + 1, i - 5, i + 1, i - 4)
      }
  }
  // Give both broken ends their own vertices to keep the cap normals
  // from darkening the top ridge.
  for (const start of [0, (sections.length - 1) * 5]) {
    const base = vertices.length / 3
    for (let i = start; i < start + 5; i++) {
      const [x, y, z] = vertices.slice(i * 3, i * 3 + 3)
      vertices.push(x, y, z)
      uv.push(x + 0.5, y * 0.09)
    }
    for (let i = 1; i <= 3; i++) {
      if (start === 0) triangles.push(base, base + i, base + i + 1)
      else triangles.push(base, base + i + 1, base + i)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(triangles)
  shape.computeVertexNormals()
  return shape
}

export function addDriftwood(b, m, ground, rand, shadow) {
  const piece = splinter(),
    detail = random(186417)
  const colors = [0x735841, 0x644936, 0x967550, 0x483626, 0x745842]
  // Keep the five landscape samples per location so unrelated structures
  // do not move as we vary the chips around each branch.
  for (let i = 0; i < 970; i++) {
    const x0 = (rand() * 2 - 1) * X,
      z0 = branch(x0) + (rand() < 0.5 ? -1 : 1) * (1.8 + rand() * 3.5)
    const length = 0.09 + rand() ** 1.5 * 0.44,
      bearing = rand() * Math.PI * 2
    const n = detail() < 0.31 ? 2 + Math.floor(detail() * 3) : 1
    for (let j = 0; j < n; j++) {
      const x = x0 + (j ? (detail() - 0.5) * 0.31 : 0),
        z = z0 + (j ? (detail() - 0.5) * 0.31 : 0)
      const l = j ? length * (0.32 + detail() * 0.51) : length
      const w = l * (0.062 + 0.25 * detail() ** 2),
        h = 0.009 + detail() * 0.029
      const angle = bearing + (j ? (detail() - 0.5) * 2.4 : 0)
      const bed = (t) =>
        Math.max(ground(x + t * Math.sin(angle), z + t * Math.cos(angle)), streamLevel(x) - 0.008)
      const y = bed(0),
        slope = Math.atan2(bed(-l * 0.5) - bed(l * 0.5), l)
      const color = colors[Math.floor(detail() * colors.length)]
      b.add(m.wood, piece, x, y + h * 0.12, z, w, h, l, color, angle, slope, (detail() - 0.5) * 0.55)
      if (l > 0.17) shadow(x, z, w + 0.063, l * 0.54, angle, 0.49)
    }
  }
}
