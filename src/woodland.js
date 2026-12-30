import * as T from 'three'
import { sunlight } from './shadows.js'
import { breezeGLSL } from './breeze.js'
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

// Two silhouettes share one atlas. Sprays grow from a darker central twig
// with distinct gaps between clumps, even after distant mip filtering.
function foliage() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d'),
    rand = random(186403)
  function line(x, y, u, v, w) {
    ctx.strokeStyle = '#544c32'
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  for (const broad of [false, true]) {
    ctx.save()
    if (broad) ctx.translate(128, 0)
    ctx.beginPath()
    ctx.rect(2, 2, 124, 124)
    ctx.clip()
    line(2, 64, 115, 64, 2)
    // Extend pairs of shoots along each limb. Keep a slender pointed tip
    // on the narrow trees, with overlapping leaf clusters on wider crowns.
    for (let j = 0; j < 22; j++) {
      const t = (j + rand() * 0.65) / 22
      const side = j % 2 ? 1 : -1
      const x = 3 + t * 99
      const reach =
        (broad ? Math.sin((0.11 + 0.8 * t) * Math.PI) ** 0.58 : 1 - t * t) * (0.66 + 0.34 * rand())
      const dx = (broad ? 11 : 22) * (1 - t * 0.54)
      const dy = side * reach * (broad ? 47 : 49)
      line(x, 64, x + dx, 64 + dy, 1.6)
      for (let k = 0; k < 4; k++) {
        const f = (k + rand() * 0.8) / 4
        const u = x + dx * f + rand() * 6
        const v = 64 + dy * f
        const r = (broad ? 12 : 8) * (0.61 + 0.7 * rand())
        const shade = 101 + rand() * 83 + f * 39
        for (let i = 0; i < 44; i++) {
          const theta = rand() * Math.PI * 2,
            d = r * Math.sqrt(rand())
          const light = Math.round(Math.min(255, shade + rand() * 54 - 19))
          ctx.fillStyle = 'rgb(' + light + ',' + light + ',' + light + ')'
          ctx.beginPath()
          ctx.ellipse(
            u + d * Math.cos(theta),
            v + d * Math.sin(theta),
            broad ? 3.6 : 5.1,
            broad ? 2.4 : 1.36,
            side * (0.09 + rand() * 1.33),
            0,
            Math.PI * 2,
          )
          ctx.fill()
        }
      }
    }
    ctx.restore()
  }
  return new T.CanvasTexture(canvas)
}

// The trees are outside the moving shadow map. Approximate each nearby
// crown as an ellipsoid and bake its soft shade into the colour of a spray.
// Only compare a limb with other trees. Its own canopy is shaded by height.
export function crownLight(tree, trees) {
  const neighbours = []
  for (const other of trees) {
    if (other === tree || other.y + other.h < tree.y + tree.h - tree.depth - 2) continue
    const reach =
      tree.spread * 1.7 +
      other.spread * 1.24 +
      ((other.y + other.h - tree.y - tree.h + tree.depth + 2) * Math.hypot(sunlight.x, sunlight.z)) /
        sunlight.y
    if (Math.hypot(tree.x - other.x, tree.z - other.z) > reach) continue
    const r = 1 / (other.spread * 1.12),
      v = 2 / other.depth
    const axis = new T.Vector3(sunlight.x * r, sunlight.y * v, sunlight.z * r).normalize()
    neighbours.push({ x: other.x, y: other.y + other.h - other.depth * 0.5, z: other.z, r, v, axis })
  }
  return (x, y, z) => {
    let cover = 0
    for (const c of neighbours) {
      const a = (c.x - x) * c.r,
        b = (c.y - y) * c.v,
        d = (c.z - z) * c.r
      const along = a * c.axis.x + b * c.axis.y + d * c.axis.z
      if (along <= 0) continue
      const dist2 = Math.max(0, a * a + b * b + d * d - along * along)
      const shade = (1 - T.MathUtils.smoothstep(dist2, 0.04, 1.18)) * Math.min(1, along)
      // Use the deepest shadow so overlapping crowns retain ambient light.
      cover = Math.max(cover, shade)
    }
    return 1 - 0.56 * cover
  }
}

const forks = 5
export function crownGeometry(trees, addBranch) {
  const rand = random(186404)
  const points = [],
    uv = [],
    wind = [],
    colors = [],
    indices = []
  const tint = new T.Color()
  for (const tree of trees) {
    const { x, y, z, h, broad, spread, depth } = tree
    const illumination = crownLight(tree, trees)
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
      const w = (broad ? 1.13 : 0.52) + rand() * 0.59,
        lift = rand() * 1.52 - 0.28 + (broad ? (0.53 - t) * 2.3 : 0)
      const sample = length * 0.83 - 0.31
      tint.multiplyScalar(light * illumination(x + dx * sample, tip + lift * 0.65, z + dz * sample))
      // Connect the exposed lower sprays to the trunk. Stop the wood
      // inside the foliage so the last part can move freely in the breeze.
      if (addBranch && j < forks) {
        const at = 0.63,
          off = length * at * 1.28 - 0.31
        const rise = (broad ? 1.55 : 0.78) + 0.27 * length
        addBranch(
          new T.Vector3(x, tip - rise, z),
          new T.Vector3(x + dx * off, tip + at * lift, z + dz * off),
          broad ? 0.56 : 0.39,
        )
      }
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
          // One phase and one displacement for the two crossed planes.
          // Roots stay fixed. Longer limbs respond more at their tips.
          wind.push(0.73 * x + 0.45 * z, u * Math.min(0.22, length * (broad ? 0.032 : 0.045)), a + t * 2)
          points.push(
            x + dx * off - dz * w * v,
            tip + sign * w * v * 0.77 + u * lift,
            z + dz * off + dx * w * v,
          )
          uv.push((broad ? 0.5 : 0) + 0.013 + 0.474 * u, 0.5 + 0.48 * v)
          // Reduce light toward the trunk and the underside of each spray.
          const k = (sign * v > 0 ? 1.61 : 0.52) * (0.68 + 0.5 * u)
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
  crowns.setAttribute('wind', new T.Float32BufferAttribute(wind, 3))
  crowns.setIndex(indices)
  crowns.computeBoundingSphere()
  crowns.boundingSphere.radius += 0.25
  return crowns
}

export function crownMaterial(map, time) {
  const mat = new T.MeshBasicMaterial({
    map,
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.38,
    alphaToCoverage: true,
    toneMapped: false,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.breezeTime = time
    shader.vertexShader =
      breezeGLSL +
      'attribute vec3 wind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float gust=gustAt(wind.x);
      float wave=wind.x*.36-breezeTime*1.28;
      float sway=wind.y*gust;
      transformed+=sway*vec3(.73*sin(wave),.37*sin(2.1*wave+wind.z),.43*cos(wave+.34));
    `,
      )
  }
  return mat
}

export function treeGeometry(trees) {
  const stems = new T.InstancedMesh(
    new T.CylinderGeometry(0.142, 0.25, 1, 5, 1, true),
    new T.MeshLambertMaterial({ color: 0x544a3c }),
    trees.length * (1 + forks),
  )
  const frame = new T.Matrix4()
  for (const [i, { x, y, z, h, broad, depth }] of trees.entries()) {
    const thickness = broad ? 1.48 : 1
    const length = h - depth * (broad ? 0.35 : 0.06)
    frame.makeScale(thickness, length, thickness).setPosition(x, y + 0.5 * length, z)
    stems.setMatrixAt(i, frame)
  }
  let index = trees.length
  const up = new T.Vector3(0, 1, 0),
    unit = new T.Vector3(),
    scale = new T.Vector3(),
    q = new T.Quaternion()
  const crowns = crownGeometry(trees, (start, tip, width) => {
    unit.subVectors(tip, start)
    scale.set(width, unit.length(), width)
    q.setFromUnitVectors(up, unit.normalize())
    frame.compose(start.lerp(tip, 0.5), q, scale)
    stems.setMatrixAt(index++, frame)
  })
  return { stems, crowns }
}

export function addWoodland(scene, trees, time) {
  const { stems, crowns } = treeGeometry(trees)
  const mat = crownMaterial(foliage(), time)
  scene.add(stems, new T.Mesh(crowns, mat))
}
