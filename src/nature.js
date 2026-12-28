import { addMiddleStockade, middleSections } from './defences.js'
import { addClearing } from './clearing.js'
import { addWoodland, woodlandStand } from './woodland.js'
import * as T from 'three'
import { height, X, Z } from './world.js'

// A continuous skirt follows the slope on each side. Mirrored UVs avoid hard
// seams at the texture edges. The second line has independent heights and phase.
export function forest(scene, texture, soil, wood, time) {
  const trees = woodlandStand()
  const runs = middleSections()
  addClearing(scene, soil, trees, runs)
  addMiddleStockade(scene, wood, runs)
  addWoodland(scene, trees, time)
  texture.anisotropy = 4
  texture.wrapS = T.MirroredRepeatWrapping
  texture.colorSpace = T.SRGBColorSpace
  for (let row = 0; row < 2; row++) {
    const mat = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      map: texture,
      alphaTest: 0.39,
      alphaToCoverage: true,
      color: row ? 0xbecdda : 0xeafaec,
      toneMapped: false,
    })
    for (let side = 0; side < 4; side++) {
      const half = side < 2 ? Z : X,
        dir = side % 2 ? 1 : -1
      const span = half + 108,
        steps = Math.ceil(span / 2)
      const geo = new T.PlaneGeometry(1, 1, steps, 1)
      const { position, uv } = geo.attributes
      for (let i = 0; i < position.count; i++) {
        const u = (uv.getX(i) * 2 - 1) * span
        const edge = dir * ((side < 2 ? X : Z) + 77 + row * 23 + 5 * Math.sin(u * 0.065 + side))
        const [x, z] = side < 2 ? [edge, u] : [u, edge]
        const wave = side + row * 3.7
        const top = (row ? 18 : 12) + 1.9 * Math.sin(u * 0.094 + wave) + 1.8 * Math.cos(u * 0.077 + wave)
        const y = height(x, z)
        position.setXYZ(i, x, y - 7 + uv.getY(i) * (top + 7), z)
        uv.setX(i, u / (row ? 85 : 67) + wave)
      }
      scene.add(new T.Mesh(geo, mat))
    }
  }
}

// Use the same displacement for shared corners, including the UV seam.
export function pebble() {
  const geo = new T.IcosahedronGeometry(0.5)
  const { position, normal, uv } = geo.attributes
  const colors = []
  const p = new T.Vector3(),
    smooth = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const chip = Math.sin(11 * p.x + 17 * p.z + 4 * p.y)
    p.multiplyScalar(1 + 0.16 * chip)
    p.y += p.x * 0.19 - p.z * 0.08
    position.setXYZ(i, p.x, p.y, p.z)
    uv.setXY(i, 0.26 * p.x, -0.26 * p.z)
    const light = 0.55 + 0.55 * T.MathUtils.smoothstep(p.y, -0.1, 0.36) + chip * 0.065
    colors.push(light, light, light)
  }
  geo.computeVertexNormals()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i).normalize()
    smooth.fromBufferAttribute(normal, i).lerp(p, 0.56).normalize()
    normal.setXYZ(i, smooth.x, smooth.y, smooth.z)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geo
}

export function scatter(ground, b, m, rand, shadow) {
  const rock = pebble()
  for (let i = 0; i < 18400; i++) {
    const x = (rand() * 2 - 1) * X,
      z = (rand() * 2 - 1) * Z
    const y = ground(x, z)
    if (rand() < 0.27) {
      const length = 0.12 + rand() ** 2 * 0.38,
        angle = rand() * Math.PI * 2
      const dx = Math.sin(angle) * length * 0.5,
        dz = Math.cos(angle) * length * 0.5
      const rise = ground(x + dx, z + dz) - ground(x - dx, z - dz)
      const radius = 0.005 + rand() * 0.008
      b.add(
        m.wood,
        b.pole,
        x,
        y + radius * 0.48,
        z,
        radius * 2,
        length,
        radius * 2,
        0xb79b75,
        angle,
        Math.PI / 2 - Math.atan2(rise, length),
      )
    } else {
      const size = 0.027 + rand() ** 3 * 0.19
      const turn = rand() * 6
      const depth = size * (0.77 + 0.29 * Math.sin(i * 3.57))
      if (size > 0.088) shadow(x, z, size * 1.18, depth * 0.93, turn, 0.47)
      b.add(
        m.stone,
        rock,
        x,
        y,
        z,
        size * 1.34,
        size * (0.49 + 0.16 * Math.cos(i * 1.31)),
        depth,
        [0x835b3c, 0xaa7e58, 0x6e523f, 0x996345][i % 4],
        turn,
        0.18 * Math.sin(i * 2.54),
      )
    }
  }
}
