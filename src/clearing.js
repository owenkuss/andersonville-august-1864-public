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
// Bake the distant timber shadows once. Work in ground metres and take
// the maximum coverage where adjoining poles share a texel.
export function timberShadows(runs, stumps) {
  const shade = new Uint8Array(width * depth)
  function post(x, z, h, d, strength) {
    const dx = -sunlight.x / sunlight.y,
      dz = -sunlight.z / sunlight.y
    const fall = Math.max(0.01, h + height(x, z) - height(x + h * dx, z + h * dz))
    const u = dx * fall,
      v = -dz * fall
    const cx = x + width / 2,
      cy = depth / 2 - z
    for (
      let j = Math.max(0, Math.floor(cy + Math.min(0, v) - 1));
      j < Math.min(depth, cy + Math.max(0, v) + 1);
      j++
    )
      for (
        let i = Math.max(0, Math.floor(cx + Math.min(0, u) - 1));
        i < Math.min(width, cx + Math.max(0, u) + 1);
        i++
      ) {
        const a = i + 0.5 - cx,
          b = j + 0.5 - cy
        const t = clamp((a * u + b * v) / (u * u + v * v), 0, 1)
        const radius = Math.hypot(a - u * t, b - v * t)
        const edge = 1 - T.MathUtils.smoothstep(radius, 0.4 * d, 0.58 + 0.5 * d)
        const k = i + j * width
        shade[k] = Math.max(shade[k], Math.round(strength * edge))
      }
  }
  for (const run of runs) for (const p of run) post(p.x, p.z, p.high, p.diameter, 132)
  for (const p of stumps) post(p.x, p.z, p.h, p.d, 92)
  return shade
}

export function clearingColors(trees, runs = [], stumps = []) {
  const map = new Uint8Array(width * depth * 4)
  const shadows = timberShadows(runs, stumps)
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
      const strip = x < -X ? Math.min(...GATES.map((g) => Math.abs(z - g))) : Infinity
      const traffic = 1 - T.MathUtils.smoothstep(strip, 2, 7)
      const cover = clamp((variation - 0.38) * 3.4 + (edge - 35) * 0.007, 0, 1) * (1 - traffic)
      const dry = clamp((field(i / 9.7, j / 15.4) - 0.29) * 1.65, 0, 1) * cover
      const shade = clamp(1 - (edge - 59) * 0.018, 0.4, 1)
      const damp = clamp(Math.abs(z - branch(x)) * 0.12, 0.47, 1)
      const bright = shade * damp * (0.72 + 0.52 * field(j / 9, i / 14)) * (1 - shadows[k / 4] / 255)
      map[k] = (192 - 123 * cover + 56 * dry) * bright
      map[k + 1] = (147 + 16 * cover - 15 * dry) * bright
      map[k + 2] = (94 - 36 * cover + 4 * dry) * bright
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

// The exterior is seen from across the stockade. At this distance a blade
// is smaller than a pixel. Each taper represents a small group of shoots.
export function fieldGrass(floor, map) {
  const shape = new T.BufferGeometry(),
    vertices = [],
    colors = []
  const rand = random(186418)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      c = Math.cos(a),
      s = Math.sin(a)
    const reach = 0.16 + rand() * 0.38
    for (const side of [-1, 1]) {
      vertices.push(c * 0.12 - side * s * 0.162, -0.042, s * 0.12 + side * c * 0.162)
      colors.push(0.29, 0.3, 0.26)
    }
    vertices.push(c * reach, 0.57 + rand() * 0.5, s * reach)
    colors.push(1.18, 1.12, 0.96)
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const mesh = new T.InstancedMesh(shape, material, 4800)
  mesh.count = 0
  const { widthSegments: cols, heightSegments: rows } = floor.parameters
  const p = floor.attributes.position,
    texels = map.image.data
  const color = new T.Color(),
    m = new T.Matrix4()
  for (let n = 0; n < 3960 && mesh.count < mesh.instanceMatrix.count; n++) {
    const along = n % 4 < 2,
      sign = n % 2 ? 1 : -1
    const t = (rand() * 2 - 1) * ((along ? Z : X) + 17)
    const edge = sign * ((along ? X : Z) + 19 + rand() * 44)
    const cx = along ? edge : t,
      cz = along ? t : edge
    const sample = 4 * (Math.floor(cx + width / 2) + width * Math.floor(depth / 2 - cz))
    // The same dry areas and green patches that tint the earth also govern density.
    const green = clamp((texels[sample + 1] / Math.max(1, texels[sample]) - 0.73) * 1.15, 0, 1)
    if (rand() > 0.09 + 0.68 * green) continue
    const count = 1 + Math.floor(rand() * 4)
    for (let k = 0; k < count && mesh.count < mesh.instanceMatrix.count; k++) {
      const x = cx + rand() * 3 - 1.5,
        z = cz + rand() * 3 - 1.5
      if (Math.abs(z - branch(x)) < 10 || (x < -X && GATES.some((g) => Math.abs(z - g) < 7))) continue
      // Fit the bases to the very triangle beneath this clump. Sample
      // the rendered exterior grid including its vertical offset.
      const u = (x / width + 0.5) * cols,
        v = (z / depth + 0.5) * rows
      const col = Math.floor(u),
        row = Math.floor(v),
        i = col + row * (cols + 1)
      const dx = u - col,
        dz = v - row
      const a = p.getY(i),
        b = p.getY(i + 1),
        c = p.getY(i + cols + 1),
        d = p.getY(i + cols + 2)
      const upper = dx + dz <= 1
      const y = upper
        ? a * (1 - dx - dz) + b * dx + c * dz
        : d * (dx + dz - 1) + b * (1 - dz) + c * (1 - dx)
      const gx = ((upper ? b - a : d - c) * cols) / width,
        gz = ((upper ? c - a : d - b) * rows) / depth
      const size = 0.56 + 0.8 * rand(),
        h = (0.25 + 0.54 * green) * (0.55 + rand() * 0.58)
      const angle = rand() * Math.PI * 2
      m.makeRotationY(angle)
      const e = m.elements
      e[0] *= size
      e[2] *= size
      e[8] *= size
      e[10] *= size
      e[1] = e[0] * gx + e[2] * gz
      e[9] = e[8] * gx + e[10] * gz
      e[5] = h
      m.setPosition(x, y, z)
      mesh.setMatrixAt(mesh.count, m)
      const light = ((0.63 + 0.52 * rand()) * texels[sample + 1]) / 158
      color.setRGB((0.33 - 0.17 * green) * light, (0.21 + 0.04 * green) * light, 0.051 * light)
      mesh.setColorAt(mesh.count++, color)
    }
  }
  return mesh
}

export function addClearing(scene, soil, trees, runs) {
  const stumps = cutTrees()
  const map = clearingColors(trees, runs, stumps)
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
  const floor = exteriorFloor()
  scene.add(new T.Mesh(floor, surface), fieldGrass(floor, map))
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
