import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The section runs under the base, up the outer wall, around a rolled lip
// and down the inside. Darken the recessed bottom independently of sunlight.
export function tinCup() {
  const sections = [
    [0, 0, 0.43],
    [0.058, 0, 0.53],
    [0.062, 0.004, 0.68],
    [0.066, 0.122, 0.88],
    [0.069, 0.125, 1],
    [0.066, 0.129, 1],
    [0.063, 0.126, 0.81],
    [0.059, 0.011, 0.42],
    [0, 0.008, 0.25],
  ]
  const body = new T.LatheGeometry(
    sections.map(([r, y]) => new T.Vector2(r, y)),
    16,
  )
  const p = body.attributes.position
  const color = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(x, z)
    const dent = 1 - y * (0.09 + 0.15 * Math.sin(3 * a) + 0.11 * Math.cos(5 * a))
    p.setXYZ(i, x * dent, y * (1 + 0.013 * Math.cos(4 * a)), z * dent)
    const tone = sections[i % sections.length][2] * (0.96 + 0.08 * Math.sin(a * 6 + 0.51))
    color.push(tone, tone * 0.97, tone * 0.89)
  }
  body.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  body.computeVertexNormals()
  // Flatten the loop into a strip with both ends meeting the wall.
  const handle = new T.TorusGeometry(0.039, 0.004, 6, 10, Math.PI)
  handle.rotateZ(-Math.PI / 2)
  handle.scale(1, 0.96, 1.97)
  handle.translate(0.063, 0.068, 0)
  handle.setAttribute(
    'color',
    new T.Float32BufferAttribute(new Float32Array(handle.attributes.position.count * 3).fill(0.79), 3),
  )
  return mergeGeometries([body, handle])
}

// Ransom, May 27. The profile uses roughly half the thickness and
// the width of a surviving Army canteen. The dents and rim are conjectural.
export function canteenDish() {
  const section = [
    [0, 0, 0.44],
    [0.026, 0, 0.48],
    [0.061, 0.009, 0.62],
    [0.088, 0.024, 0.7],
    [0.099, 0.036, 0.85],
    [0.1, 0.039, 1.26],
    [0.096, 0.039, 1.14],
    [0.095, 0.035, 0.86],
    [0.084, 0.025, 0.65],
    [0.06, 0.013, 0.59],
    [0.026, 0.004, 0.49],
    [0, 0.004, 0.45],
  ]
  const g = new T.LatheGeometry(
    section.map(([r, y]) => new T.Vector2(r, y)),
    16,
  )
  const p = g.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i),
      a = Math.atan2(x, z)
    const dent = y * (0.69 * Math.sin(3 * a) + 0.44 * Math.cos(7 * a))
    const height = y * (1 + dent + 0.05 * Math.sin(5 * a))
    p.setXYZ(i, x * (1 + dent), Math.hypot(x, z) > 0.027 ? height : y, z * (1 + dent))
    const v = section[i % section.length][2] * (1 + 0.074 * Math.sin(104 * x - 45 * z))
    colors.push(v, v * 0.966, v * 0.894)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

export function hasCanteenDish(h) {
  return !h.dug && h.model !== 7 && h.seed >= 0.38 && h.seed < 0.49 && h.w > 1.1
}

// Transverse sections of a wooden spoon, in metres. Lower the centre
// of each wide section so the bowl is concave and has a rounded underside.
export function spoon() {
  const sections = [
    [-0.12, 0.001, 0.007, 0.001, 0],
    [-0.113, 0.012, 0.007, 0.006, 0],
    [-0.081, 0.011, 0.006, 0.006, 0],
    [0.015, 0.008, 0.011, 0.005, 0],
    [0.037, 0.009, 0.015, 0.005, 0],
    [0.048, 0.017, 0.017, 0.004, 0.004],
    [0.064, 0.025, 0.018, 0.003, 0.01],
    [0.087, 0.029, 0.019, 0.003, 0.016],
    [0.106, 0.023, 0.021, 0.003, 0.011],
    [0.118, 0.012, 0.022, 0.003, 0.004],
    [0.121, 0.001, 0.022, 0.001, 0],
  ]
  const vertices = [],
    uv = [],
    faces = []
  const sides = 12
  for (const [x, r, y, t, bowl] of sections) {
    const start = vertices.length / 3
    for (let i = 0; i < sides; i++) {
      const theta = (i * 2 * Math.PI) / sides
      const f = Math.sin(theta)
      vertices.push(x, y + t * Math.cos(theta) - bowl * (1 - f * f), f * r)
      uv.push((x + 0.12) * 2.3, (0.03 + f * r) * 0.17)
      if (start) {
        const a = start + i,
          b = start + ((i + 1) % sides)
        faces.push(a - sides, b - sides, a, b - sides, b, a)
      }
    }
  }
  const end = vertices.length / 3 - sides
  for (let j = 1; j < sides - 1; j++) faces.push(0, j + 1, j, end, end + j, end + j + 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}

// Tilt with the same terrain triangles used by the camera. The handle
// faces out of the opening, away from ridge posts and the clay walls.
export function utensilPlacement(hut, ground, isSpoon = false) {
  const { x, z, c, s, angle, w, d, tint, seed, model } = hut
  const u = isSpoon ? (model === 7 ? 0.128 : 0.172) * w : -(model === 7 ? 0.122 : 0.185) * w
  const v = -d * (model === 7 ? 0.56 : 0.47)
  const px = x + c * u + s * v,
    pz = z - s * u + c * v
  const yaw =
    angle + (isSpoon ? 0.52 * (tint - 0.5) : Math.PI / 2 + 1.35 * (seed - 0.51) + 0.9 * (tint - 0.5))
  const cos = Math.cos(yaw),
    sin = Math.sin(yaw)
  const sample = (a, b) => ground(px + a * cos + b * sin, pz - a * sin + b * cos)
  const radius = isSpoon ? 0.1 : 0.059
  const du = (sample(radius, 0) - sample(-radius, 0)) / (2 * radius)
  const dv = (sample(0, 0.059) - sample(0, -0.059)) / 0.118
  const tilt = -Math.atan(dv)
  return { x: px, z: pz, y: sample(0, 0) - 0.002, yaw, tilt, bank: Math.atan(du * Math.cos(tilt)) }
}
