import * as T from 'three'
import { breezeGLSL } from './breeze.js'
import { X, Z, LINE, branch, GATES, clamp, springRadius } from './world.js'

// Maile pp. 31–32 describes weeds in the inaccessible strip. Density and height
// are illustrative. Keep the paths through the two gate pens and water clear.
export function weedCover(x, z) {
  const edge = Math.min(X - Math.abs(x), Z - Math.abs(z))
  if (edge < 0.21 || edge >= LINE || Math.abs(z - branch(x)) < 3.5) return 0
  if (springRadius(x, z) < 1.11) return 0
  if (x < -X + LINE && GATES.some((g) => Math.abs(z - g) < 2.6)) return 0
  const cover =
    0.62 +
    0.26 * Math.sin(x * 1.13 + z * 0.39) +
    0.19 * Math.cos(z * 1.61 - x * 0.71) +
    0.13 * Math.sin(z * 0.11 + x * 0.21)
  return clamp(cover, 0.035, 1) * clamp((LINE - edge) * 2.25, 0, 1)
}

// Match straw and green patches on the hillside even beyond the last
// rendered stems. This is a colour pattern, not measured soil moisture.
export function drying(x, z) {
  return 0.5 + 0.29 * Math.sin(x * 1.3 + z * 0.41) + 0.21 * Math.cos(z * 0.92 - x * 0.34)
}
export function grassFloor(shade, x, z) {
  const f = weedCover(x, z)
  if (!f) return
  const dry = drying(x, z)
  shade.r *= 1 - f * (0.84 - 0.51 * dry)
  shade.g *= 1 - f * (0.19 + 0.11 * dry)
  shade.b *= 1 - f * (0.64 - 0.17 * dry)
}

// A clump shares a root plane. Fade the lower leaves into the ground and
// let their tips curl away from the upright culms. Preserve the original
// triangle allowance per patch, including the seed heads.
export function tuft(rand, herb) {
  const points = [],
    colors = [],
    indices = [],
    shoots = []
  let phase = 0
  const put = (x, y, z, l, dry = 0) => {
    points.push(x, y, z)
    shoots.push(phase)
    colors.push(l * (1 + 0.38 * dry), l * (1 - 0.06 * dry), l * (0.86 - 0.27 * dry))
  }
  for (let i = 0; i < (herb ? 7 : 20); i++) {
    const a = i * 2.4 + rand() * 0.92,
      r = 0.025 + Math.sqrt(rand()) * 0.175
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r
    // Every part of this shoot moves together, including its seed head.
    phase = a + r * 12
    const seed = !herb && i < 2
    const h = seed ? 0.82 + rand() * 0.31 : herb ? 0.48 + rand() * 0.43 : 0.23 + rand() * 0.58
    const bend = herb ? 0.075 : seed ? 0.11 : 0.12 + rand() * 0.34
    const dry = herb ? 0 : rand() ** 3
    const leaf = (base, angle, length, width, splay, curl, shade) => {
      const [cx, cy, cz] = base,
        k = points.length / 3
      const s = Math.sin(angle),
        c = Math.cos(angle)
      const sweep = (rand() - 0.5) * splay * 0.49
      const vertex = (u, y, v, light) =>
        put(cx + c * u + s * v, cy + y, cz - s * u + c * v, shade * light, dry)
      const twist = width * (rand() - 0.5) * 1.3
      // Narrow the leaf at the stalk, then let the blade broaden and taper.
      const lateral = herb && cy > 0
      const root = lateral ? 0.11 * width : width
      const shoulder = lateral ? width : 0.71 * width
      vertex(-root, 0, 0, lateral ? 0.49 : 0.21)
      vertex(root, 0, 0, lateral ? 0.65 : 0.33)
      vertex(sweep * 0.24 - shoulder, length * 0.62, splay * 0.31 - twist, 0.94)
      vertex(sweep * 0.24 + shoulder, length * 0.62, splay * 0.31 + twist, 0.61)
      vertex(sweep, length - curl, splay, 1.14)
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4)
      return (t) => {
        const late = t > 0.62
        const f = late ? (t - 0.62) / 0.38 : t / 0.62
        const u = sweep * (late ? 0.24 + f * 0.76 : 0.24 * f)
        const v = splay * (late ? 0.31 + f * 0.69 : 0.31 * f)
        return [cx + c * u + s * v, cy + length * t - (late ? curl * f : 0), cz - s * u + c * v]
      }
    }
    const stalk = herb || seed
    const spine = leaf(
      [x, 0, z],
      a,
      h,
      stalk ? 0.006 : 0.008 + rand() * 0.009,
      bend,
      stalk ? 0 : bend * (0.12 + rand() * 0.57),
      0.68 + rand() * 0.49,
    )
    if (herb) {
      for (let j = 1; j <= 5; j++) {
        const t = j * 0.16
        leaf(
          spine(t),
          a + 2.4 * j,
          0.09 + rand() * 0.08,
          0.02 + rand() * 0.027,
          (1 - t) * 0.25,
          0.065 * (1 - t),
          0.86 + t * 0.14,
        )
      }
    } else if (seed) {
      // Fine ochre spikes set at alternating angles along a single stem.
      for (let j = 0; j < 6; j++) {
        const [u, y, v] = spine(0.84 + j * 0.031)
        const k = points.length / 3,
          b = a + 2.4 * j,
          s = Math.sin(b),
          c = Math.cos(b)
        put(u, y, v, 0.78, 0.82)
        put(u + s * 0.025 + c * 0.011, y + 0.045, v + c * 0.025 - s * 0.011, 1.13, 0.93)
        put(u + s * 0.046, y + 0.089, v + c * 0.046, 1.55, 0.81)
        indices.push(k, k + 1, k + 2)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('shoot', new T.Float32BufferAttribute(shoots, 1))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Thin leaves transmit some light onto the reverse side. Keep this term
// inside the direct light calculation so a shaded blade stays in shade.
export function leafMaterial(time, fadeEnd) {
  const mat = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  const diffuse = T.ShaderChunk.lights_lambert_pars_fragment.replace(
    'saturate( dot( geometryNormal, directLight.direction ) )',
    '(.19 + .81 * abs(dot(geometryNormal,directLight.direction)))',
  )
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  depth.defines = { LEAF_DEPTH: 1 }
  mat.userData.depthMaterial = depth
  const motion = (shader) => {
    shader.uniforms.breezeTime = time
    shader.uniforms.fadeEnd = fadeEnd
    shader.vertexShader =
      breezeGLSL +
      'attribute float shoot; uniform float fadeEnd;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float phase=dot(instanceMatrix[3].xz,vec2(.73,.45));
      // The depth pass sees the sun's camera. Its shadows fade by 22 m,
      // within the full-size range of every preset, so omit distance there.
      #ifndef LEAF_DEPTH
      // Stagger clumps across the last part of the draw range. Collapse
      // into the root before a whole wall segment leaves the active set.
      float range=distance(cameraPosition.xz,instanceMatrix[3].xz);
      float end=fadeEnd*(.96+.04*sin(phase*11.));
      float growth=1.-smoothstep(end*.73,end,range);
      transformed*=growth;
      #endif
      // Mix growth and reaction time across one patch. Scale the whole
      // shoot about the root plane to keep its leaves attached.
      float variation=sin(phase*6.7+shoot);
      transformed.y*=1.+.18*variation;
      float gust=gustAt(phase);
      float height=transformed.y*instanceMatrix[1].y;
      vec2 drift=height*height*gust*vec2(.127*sin(phase-breezeTime*2.3),.071*cos(phase*1.8-breezeTime*3.1));
      float flutter=sin(phase*3.+shoot*7.+breezeTime*(4.6+.88*variation));
      drift+=gust*height*height*.049*vec2(flutter,variation*flutter);
      // Apply wind before projection and shadow lookup share world position.
      transformed+=inverse(mat3(instanceMatrix))*vec3(drift.x,0.,drift.y);
    `,
      )
  }
  depth.onBeforeCompile = motion
  mat.onBeforeCompile = (shader) => {
    motion(shader)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_lambert_pars_fragment>',
      diffuse,
    )
  }
  return mat
}

export function vegetation(track, time, ground, shadow) {
  let seed = 51047
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  let local = 3527
  const shape = () => (local = (Math.imul(1664525, local) + 1013904223) >>> 0) / 4294967296
  const variants = Array.from({ length: 4 }, () => [tuft(shape, false), tuft(shape, true)])
  let patch = 0
  const fadeEnd = { value: 0 }
  const mat = leafMaterial(time, fadeEnd)
  const stem = new T.Object3D()
  const pigments = [0x727431, 0x7c792c, 0xada151, 0x61702c, 0xaa8943, 0x6f732d].map(
    (c) => new T.Color(c),
  )
  const shade = new T.Color()
  // Separate segments let the renderer discard the walls behind the viewer.
  for (let wall = 0; wall < 4; wall++) {
    const half = wall < 2 ? Z : X,
      side = wall % 2 ? 1 : -1
    for (let u = -half; u < half; u += 50) {
      const length = Math.min(50, half - u)
      const capacity = Math.ceil(length * LINE * 5.2)
      const blades = variants[patch++ % variants.length]
      const mesh = blades.map((geo) => new T.InstancedMesh(geo, mat, capacity))
      for (const m of mesh) m.count = 0
      for (let n = 0; n < capacity; n++) {
        const along = u + length * rand(),
          r = LINE * rand()
        if (wall >= 2 && Math.abs(along) > X - LINE) continue
        const x = wall < 2 ? side * (X - r) : along,
          z = wall < 2 ? along : side * (Z - r)
        const f = weedCover(x, z)
        if (rand() >= f) continue
        const type = rand() < 0.18 ? 1 : 0
        const size = 0.42 + rand() * 0.56
        const group = mesh[type]
        stem.position.set(x, ground(x, z) - 0.019, z)
        stem.rotation.y = rand() * 6.283
        stem.scale.set(size, (0.21 + 0.55 * f) * (0.53 + rand() * 0.68), size)
        stem.updateMatrix()
        // Fit the root plane to the rendered ground without tilting the shoots.
        const m = stem.matrix.elements
        const slopeX = (ground(x + 0.18, z) - ground(x - 0.18, z)) / 0.36
        const slopeZ = (ground(x, z + 0.18) - ground(x, z - 0.18)) / 0.36
        m[1] = slopeX * m[0] + slopeZ * m[2]
        m[9] = slopeX * m[8] + slopeZ * m[10]
        shadow(x, z, 0.36 * size, 0.43 * size, stem.rotation.y, 0.42 + 0.25 * f)
        const color = pigments[type ? 3 : Math.floor(rand() * pigments.length)]
        shade.copy(color).multiplyScalar((wall === 0 ? 0.69 : 1) * (0.61 + 0.61 * rand()))
        // Greener pockets alternate with sun-dried ochre on the slope.
        const stress = drying(x, z)
        shade.r *= 0.78 + 0.5 * stress
        shade.g *= 1.09 - 0.21 * stress
        group.setMatrixAt(group.count, stem.matrix)
        group.setColorAt(group.count++, shade)
      }
      for (const m of mesh)
        if (m.count) {
          m.receiveShadow = m.castShadow = true
          m.customDepthMaterial = mat.userData.depthMaterial
          track(m, 1.6, fadeEnd)
        }
    }
  }
}
