import * as T from 'three'
import { X, Z, random, height, branch, clamp, GATES } from './world.js'
import { sunlight } from './shadows.js'

const width = 452,
  depth = 710

// Noise at several scales breaks up repeated ridges on the distant ground.
// One metre cells are sufficient outside the inner wall. No runtime animation.
function makeField() {
  const rand = random(186405)
  const grid = Float32Array.from({ length: 256 * 256 }, () => rand())
  const at = (x, y) => grid[(x & 255) + ((y & 255) << 8)]
  return (x, y) => {
    const i = Math.floor(x),
      j = Math.floor(y)
    const u = x - i,
      v = y - j
    return (
      (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
      (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
    )
  }
}
const outside = (x, z) => Math.max(Math.abs(x) - X, Math.abs(z) - Z)
export function clearingColors(trees) {
  const map = new Uint8Array(width * depth * 4)
  const field = makeField()
  for (let j = 0; j < depth; j++)
    for (let i = 0; i < width; i++) {
      const x = i + 0.5 - width / 2,
        z = depth / 2 - j - 0.5
      const edge = outside(x, z)
      if (edge < 0) continue
      const k = (j * width + i) * 4
      const variation =
        0.51 * field(i / 19, j / 19) + 0.31 * field(i / 6.3, j / 6.3) + 0.18 * field(i / 1.8, j / 1.8)
      const cover = clamp((variation - 0.41) * 3.4 + (edge - 35) * 0.007, 0, 1)
      const shade = clamp(1 - (edge - 59) * 0.018, 0.4, 1)
      const damp = clamp(Math.abs(z - branch(x)) * 0.12, 0.47, 1)
      const bright = shade * damp * (0.72 + 0.52 * field(j / 9, i / 14))
      map[k] = (202 - 132 * cover) * bright
      map[k + 1] = (144 + 19 * cover) * bright
      map[k + 2] = (90 - 37 * cover) * bright
      map[k + 3] = 255
    }
  // Bake coarse crown shadows beyond the range of the live shadow camera.
  const slope = Math.hypot(sunlight.x, sunlight.z) / sunlight.y
  for (const { x, z, h, spread, depth: crownDepth } of trees) {
    const center = h - 0.5 * crownDepth
    const cx = x + width / 2 - (center * sunlight.x) / sunlight.y
    const cy = depth / 2 - z + (center * sunlight.z) / sunlight.y
    const radius = spread * 1.1 + 0.56
    const r = Math.hypot(radius, 0.5 * crownDepth * slope)
    for (let j = Math.max(0, Math.floor(cy - r)); j < Math.min(cy + r, depth); j++) {
      for (let i = Math.max(0, Math.floor(cx - r)); i < Math.min(cx + r, width); i++) {
        const dx = i + 0.5 - cx,
          dz = j + 0.5 - cy
        const parallel = (dx * sunlight.x - dz * sunlight.z) / (slope * sunlight.y)
        const across = (dx * sunlight.z + dz * sunlight.x) / (slope * sunlight.y)
        const d = 1 - (parallel / r) ** 2 - (across / radius) ** 2
        if (d <= 0) continue
        const k = (j * width + i) * 4
        for (let c = 0; c < 3; c++) map[k + c] *= 1 - 0.43 * d
      }
    }
  }
  return new T.DataTexture(map, width, depth)
}

export function exteriorFloor() {
  const floor = new T.PlaneGeometry(width, depth, 112, 178).rotateX(-Math.PI / 2)
  const p = floor.attributes.position,
    faces = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    p.setY(i, height(x, z) - (outside(x, z) < 5 ? 2 : 0.38))
  }
  // Keep overlap with the main terrain around every edge, including corners.
  const index = floor.index.array
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j]
    if (outside(p.getX(a), p.getZ(a)) >= -4) faces.push(a, index[j + 1], index[j + 2])
  }
  floor.setIndex(faces)
  return floor
}

export function cutTrees() {
  const rand = random(4141864),
    items = []
  for (let i = 0; i < 510; i++) {
    const side = i % 4,
      along = side < 2
    const u = (rand() * 2 - 1) * (along ? Z : X)
    const edge = (side % 2 ? 1 : -1) * ((along ? X : Z) + 19 + rand() * 30)
    const x = along ? edge : u,
      z = along ? u : edge
    if (Math.abs(z - branch(x)) < 11 || (side === 0 && GATES.some((g) => Math.abs(g - u) < 6))) continue
    items.push({ x, z, d: 0.26 + rand() * 0.32, h: 0.18 + rand() * 0.41 })
  }
  return items
}

export function addClearing(scene, soil, trees) {
  const map = clearingColors(trees)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const surface = new T.MeshBasicMaterial({ map })
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.exteriorSoil = { value: soil }
    shader.fragmentShader =
      'uniform sampler2D exteriorSoil;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    diffuseColor.rgb*=texture2D(exteriorSoil,vMapUv*vec2(46.,74.)).rgb;
   `,
      )
  }
  scene.add(new T.Mesh(exteriorFloor(), surface))
  const stumps = cutTrees()
  const mesh = new T.InstancedMesh(
    new T.CylinderGeometry(0.41, 0.56, 1, 5),
    new T.MeshBasicMaterial(),
    stumps.length,
  )
  const matrix = new T.Matrix4(),
    color = new T.Color()
  stumps.forEach(({ x, z, d, h }, i) => {
    matrix.makeScale(d, h + 0.35, d).setPosition(x, height(x, z) - 0.38 + (h - 0.35) * 0.5, z)
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color.setRGB(0.099 * d, 0.069 * d, 0.043 * d))
  })
  scene.add(mesh)
}
