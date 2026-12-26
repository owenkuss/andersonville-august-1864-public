import * as T from 'three'
import { X, Z, height, random } from './world.js'

// The treeline is an interpretation. Keep the cleared strip around the
// enclosure uninterrupted and use a separate seed from the population.
export function woodlandStand() {
  const rand = random(186402)
  const form = random(186411)
  const trees = []
  for (let side = 0; side < 4; side++) {
    const along = side < 2 ? Z : X,
      normal = side < 2 ? X : Z
    for (let u = -along - 50; u < along + 50; u += 12 + rand() * 32) {
      const reach = 16 + rand() * 7
      // The proportions and locations are artistic choices (source N3a).
      // Some groups favour low spreading crowns, others narrow leaders.
      const mix = form() < 0.32 ? 0.83 : 0.18
      for (let i = 0, n = 2 + Math.floor(rand() * 6); i < n; i++) {
        const edge = (side % 2 ? 1 : -1) * (normal + 69 + rand() * 25)
        const offset = u + rand() * 25 - 12
        const [x, z] = side < 2 ? [edge, offset] : [offset, edge]
        const broad = form() < mix
        const h = (reach - 3 + rand() * 6) * (broad ? 0.76 : 1) + (broad ? 3.2 : 0)
        const spread = broad ? 4.4 + form() * 2.4 : 2.1 + form() * 2.2
        const depth = h * (broad ? 0.4 + form() * 0.22 : 0.21 + form() * 0.25)
        trees.push({ x, z, y: height(x, z) - 1, h, broad, spread, depth })
      }
    }
  }
  return trees
}

// The cutout resolves as small clumps of leaves at this viewing distance.
function foliage() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d'),
    rand = random(186403)
  for (let i = 0; i < 74; i++) {
    const a = rand() * Math.PI * 2,
      r = Math.sqrt(rand()) * 50
    const x = 64 + r * Math.cos(a),
      y = 64 + r * Math.sin(a)
    for (let j = 0; j < 54; j++) {
      const b = rand() * Math.PI * 2,
        l = rand() * 14
      const v = 128 + Math.floor(100 * rand() + 26 * (1 - y / 128))
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
      ctx.fillRect(x + Math.cos(b) * l, y + Math.sin(b) * l, 2 + rand() * 3, 1.5 + rand() * 2)
    }
  }
  return new T.CanvasTexture(canvas)
}

export function crownGeometry(trees) {
  const rand = random(186404)
  const points = [],
    uv = [],
    colors = [],
    indices = []
  const tint = new T.Color()
  for (const { x, y, z, h, broad, spread, depth } of trees) {
    const green = rand() * 0.036
    const skew = rand() * Math.PI * 2
    for (let j = 0; j < 32; j++) {
      const t = (j + rand()) / 32
      const a = j * 2.4 + rand() * 0.6,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const outline = broad ? Math.sqrt(1 - (t * 1.82 - 0.87) ** 2) : Math.sqrt(1 - t * t)
      const length = spread * (0.62 + rand() * 0.45) * outline * (1 + 0.19 * Math.cos(a - skew))
      const tip = y + h - (1 - t) * depth
      const light = (0.57 + 0.5 * t) * (0.82 + rand() * 0.27 - 0.23 * dx + 0.16 * dz)
      if (broad) tint.setRGB(0.128 + green, 0.163 + green, 0.037 + green)
      else tint.setRGB(0.088 + green, 0.117 + green, 0.044 + green)
      tint.multiplyScalar(light)
      const w = (broad ? 1.13 : 0.52) + rand() * 0.59,
        lift = rand() * 1.52 - 0.28 + (broad ? (0.53 - t) * 2.3 : 0)
      // Cross two inclined planes along each radial branch, with darker undersides.
      for (const sign of [-1, 1]) {
        const base = points.length / 3
        for (const [u, v] of [
          [0, -1],
          [1, -1],
          [1, 1],
          [0, 1],
        ]) {
          const off = length * u * 1.28 - 0.31
          points.push(
            x + dx * off - dz * w * v,
            tip + sign * w * v * 0.77 + u * lift,
            z + dz * off + dx * w * v,
          )
          uv.push(u, 0.5 + 0.5 * v)
          const k = sign * v > 0 ? 1.52 : 0.56
          colors.push(tint.r * k, tint.g * k, tint.b * k)
        }
        indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
      }
    }
  }
  const crowns = new T.BufferGeometry()
  crowns.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  crowns.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  crowns.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  crowns.setIndex(indices)
  return crowns
}

export function addWoodland(scene, trees) {
  const stems = new T.InstancedMesh(
    new T.CylinderGeometry(0.08, 0.23, 1, 5, 1, true),
    new T.MeshBasicMaterial({ color: 0x514337 }),
    trees.length,
  )
  const frame = new T.Matrix4()
  for (const [i, { x, y, z, h, broad, depth }] of trees.entries()) {
    const thickness = broad ? 1.48 : 1
    const length = h - depth * (broad ? 0.35 : 0.06)
    frame.makeScale(thickness, length, thickness).setPosition(x, y + 0.5 * length, z)
    stems.setMatrixAt(i, frame)
  }
  const mat = new T.MeshBasicMaterial({
    map: foliage(),
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.38,
    alphaToCoverage: true,
    toneMapped: false,
  })
  scene.add(stems, new T.Mesh(crownGeometry(trees), mat))
}
