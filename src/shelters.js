import { bedroll, blanketMaterial, rollPlacement, boardStack } from './bedding.js'
import { tinCup, spoon, utensilPlacement, canteenDish, hasCanteenDish } from './utensils.js'
import { clayWall, clayCourses, wallOffset, wallTop } from './clay.js'
import * as T from 'three'
import { height } from './world.js'
import { breezeGLSL } from './breeze.js'

// Both the colour pass and the sun must see the same moving surface.
export function blanketShader(shader, stain, time) {
  shader.uniforms.stain = { value: stain }
  shader.uniforms.breezeTime = time
  shader.vertexShader =
    breezeGLSL +
    'attribute vec4 lift,foldX,foldZ; varying vec2 fibers,repair;\n' +
    shader.vertexShader
      .replace(
        '#include <uv_vertex>',
        `
      float phase=dot(instanceMatrix[3].xz,vec2(.73,.45));
      float wave=phase*.36-breezeTime*1.28;
      vec4 wind=gustAt(phase)*vec4(sin(wave),cos(wave),sin(2.8*wave),cos(2.8*wave));
      fibers=uv;
      repair=fract(instanceMatrix[3].xz*vec2(.791,.373));
      #include <uv_vertex>
    `,
      )
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        objectNormal=normalize(objectNormal+vec3(dot(foldX,wind),0.,dot(foldZ,wind)));`,
      )
      .replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed.y+=dot(lift,wind);
    `,
      )
  shader.fragmentShader =
    'varying vec2 fibers,repair; uniform sampler2D stain;\n' +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      float grit=texture2D(stain,fibers*.55+repair).r;
      vec2 edge=min(fibers,1.-fibers);
      vec2 wear=fibers+vec2(.009*sin(fibers.y*36.+repair.x*11.),.006*cos(fibers.x*42.));
      vec2 hole=wear-vec2(.18+repair.x*.64,.19+repair.y*.6);
      float split=length(hole*vec2(1.,.38));
      float fray=min(edge.x,edge.y)+grit*.017;
      if((fray<.009 && grit<.21) || (repair.y>.51 && split<.009+.023*repair.x-grit*.009))discard;
      #include <map_fragment>
    `,
    )
}

const palette = [
  0xf7dfbb, 0xd8ccb6, 0xa5a096, 0x776654, 0xe3d2ab, 0x6c6861, 0xa48569, 0xbbac97, 0x7d8181, 0x494951,
]

// The breeze raises vertices only along y. Each triangle's area normal
// therefore changes linearly with lift. Bake its four sine/cosine responses
// once, retaining the original area weighting even at ridges and pinned edges.
function foldResponse(geo, slack) {
  const { position: p, uv } = geo.attributes
  const lift = new Float32Array(4 * p.count)
  const foldX = new Float32Array(lift.length),
    foldZ = new Float32Array(lift.length)
  const area = Array.from({ length: p.count }, () => new T.Vector3())
  for (let i = 0; i < p.count; i++) {
    const slow = uv.getY(i) * 3.7,
      fast = uv.getX(i) * 4 + uv.getY(i) * 8
    lift.set(
      [
        slack[i] * Math.cos(slow),
        slack[i] * Math.sin(slow),
        0.31 * slack[i] * Math.cos(fast),
        0.31 * slack[i] * Math.sin(fast),
      ],
      4 * i,
    )
  }
  const at = (i) => new T.Vector3().fromBufferAttribute(p, i)
  for (let k = 0; k < geo.index.count; k += 3) {
    const a = geo.index.getX(k),
      b = geo.index.getX(k + 1),
      c = geo.index.getX(k + 2)
    const v = at(a),
      ab = at(b).sub(v),
      ac = at(c).sub(v)
    const normal = new T.Vector3().crossVectors(ab, ac)
    for (const i of [a, b, c]) {
      area[i].add(normal)
      for (let j = 0; j < 4; j++) {
        const dyAB = lift[4 * b + j] - lift[4 * a + j],
          dyAC = lift[4 * c + j] - lift[4 * a + j]
        foldX[4 * i + j] += dyAB * ac.z - ab.z * dyAC
        foldZ[4 * i + j] += ab.x * dyAC - dyAB * ac.x
      }
    }
  }
  for (let i = 0; i < p.count; i++) {
    const length = area[i].length() || 1
    for (let j = 4 * i; j < 4 * i + 4; j++) {
      foldX[j] /= length
      foldZ[j] /= length
    }
  }
  geo.setAttribute('lift', new T.BufferAttribute(lift, 4))
  geo.setAttribute('foldX', new T.BufferAttribute(foldX, 4))
  geo.setAttribute('foldZ', new T.BufferAttribute(foldZ, 4))
}

// One loosely stretched blanket per mesh, rigged to an uneven ridge or a single slope.
export function drape(id, cols = 10, rows = 6) {
  const geo = new T.PlaneGeometry(1, 1, cols, rows)
  const slack = new Float32Array(geo.attributes.position.count)
  const pos = geo.attributes.position,
    colors = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = -pos.getY(i),
      u = x + 0.5,
      t = z + 0.5
    const sag = Math.sin(t * Math.PI)
    const ridge = 1 - Math.abs(x) * 2
    const lean = id === 2 || id === 5
    let y = lean ? u : ridge
    if (id === 4) y = 0.39 + 0.61 * y
    if (id === 6) y = 0.6 + 0.4 * u
    const onBeam = lean || id === 6 ? u > 0.99 : Math.abs(x) < 0.001
    // The cloth is pulled tight at the upright posts. Slack gathers
    // between supports, especially below the ridgeline.
    const side = Math.abs(x) > 0.499
    const pinned = onBeam || (side && (id === 4 || id === 6))
    const atPost = pinned && Math.abs(z) > 0.499
    // Use cloth coordinates, never vertex indices. The far mesh samples the
    // same fabric, so its outer corners and beam stay fixed at the switch.
    const panel = lean || id === 6 ? u : ridge
    const fullness = Math.sin(Math.PI * panel)
    // Tension keeps the ridge, poles and lower edges still. The loose
    // front and rear edges lift slightly more than the span between them.
    slack[i] = side || onBeam ? 0 : fullness * (0.017 - 0.009 * sag)
    const pull = Math.sin(17 * z + 2.7 * panel + id) + 0.54 * Math.sin(29 * z - panel * 3 + id * 0.78)
    const drop = 0.066 + 0.026 * Math.sin(id) + fullness * 0.058
    if (!onBeam) {
      const tension = pinned ? sag : 1
      y -= sag * drop + fullness * (0.035 + 0.015 * Math.cos(4.7 * z + id))
      y += tension * (0.013 * pull + 0.019 * fullness * Math.sin(9 * panel + id + z))
    }
    const ragged =
      0.5 + 0.27 * Math.sin(34 * x + 21 * z + id) + 0.23 * Math.cos(17 * z - 24 * x + id * 4)
    const depth = atPost ? Math.sign(z) * 0.478 : z * (0.971 + 0.065 * ragged - 0.08 * fullness)
    // Grounded hems lie on the local plane. Slack builds toward the
    // middle of the panel rather than disappearing below the soil.
    if (id !== 4 && id !== 6 && !onBeam) {
      const foot = T.MathUtils.smoothstep(panel, 0, 0.32)
      y = panel + (y - panel) * foot
    }
    if (id === 7) y = wallTop + (1 - wallTop) * y
    y += depth * 0.115 * Math.sin(id + 2)
    const width = onBeam ? x : atPost ? Math.sign(x) * 0.49 : x + 0.024 * Math.sin(10 * z + id)
    pos.setXYZ(i, id === 7 ? width * 2 * wallOffset : width, y, depth)
    const value = (0.56 + Math.min(1, Math.max(0, y)) * 0.44) * (0.84 + ragged * 0.16)
    const patch = (id % 2 && u > 0.59 && t < 0.4) || (id === 6 && t > 0.7)
    colors.push(value, value * (patch ? 0.83 : 1), value * (patch ? 0.61 : 1))
  }
  foldResponse(geo, slack)
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

// Fit a plane to the four corners of the footprint. The uprights remain
// vertical and the ridge midpoint stays at the staged height. Only the
// loose lower edges need a correction for the tilt built into the mesh.
export function roofFit(hut, ground) {
  const { x, y, z, c, s, w, d, h, model } = hut
  const tilt = 0.115 * Math.sin(model + 2)
  if (model === 4 || model === 6) return { base: y + 0.07, scale: h, du: 0, dv: 0, rise: tilt * h }
  const corner = (i, j) =>
    ground(x + (i * c * w) / 2 + (j * s * d) / 2, z - (i * s * w) / 2 + (j * c * d) / 2)
  const a = corner(-1, -1),
    b = corner(1, -1),
    e = corner(-1, 1),
    f = corner(1, 1)
  const base = (a + b + e + f) * 0.25 + 0.012
  const du = (b + f - a - e) * 0.5
  const ridge = model === 2 || model === 5 ? 0.5 : 0
  // A lean-to has only one grounded side. Follow both ends of that hem.
  const rise = ridge ? e - a : (e + f - a - b) * 0.5
  const scale = y + 0.07 + h - base - du * ridge
  return { base, scale, du, dv: rise - tilt * scale, rise }
}

// A folded shirt drying across a short shelter pole. Both sides curl over
// the top so it holds its shape from either opening.
export function washedShirt() {
  const columns = 24,
    rows = 20
  const geo = new T.PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = 2 * uv.getX(i) - 1,
      t = 2 * uv.getY(i) - 1
    const arm = Math.max(0, (Math.abs(u) - 0.66) / 0.34)
    const hang = Math.abs(t),
      curve = Math.min(1, hang * 6)
    const fold = Math.sin(u * 17 + t * 0.94) + 0.41 * Math.cos(29 * u + t)
    const length = (t < 0 ? 0.384 : 0.348) * (1 - 0.61 * arm)
    const x = u * (0.318 - 0.035 * arm + 0.009 * hang)
    const y =
      0.024 * Math.cos(curve * Math.PI * 0.5) -
      Math.max(0, hang - 1 / 6) * length -
      0.125 * arm * curve * curve +
      0.012 * hang * fold
    const z =
      Math.sign(t) * (0.029 * Math.sin(curve * Math.PI * 0.5) + hang * 0.047) + 0.016 * hang * fold
    position.setXYZ(i, x, y, z)
  }
  geo.computeVertexNormals()
  return geo
}

// Rotate both hanging panels together. The fold around the pole stays
// fixed, and the longer side responds more strongly at its lower edge.
export function laundryShader(shader, time) {
  shader.uniforms.breezeTime = time
  shader.vertexShader =
    breezeGLSL +
    `
   mat2 laundryBend(vec3 p){
     float phase=dot(instanceMatrix[3].xz,vec2(.73,.45));
     float wave=phase*.36-breezeTime*1.28+p.x*3.1;
     float freeCloth=smoothstep(.045,.345,-p.y);
     float tilt=freeCloth*gustAt(phase)*(.105*sin(wave)+.024*sin(2.8*wave+6.*p.y));
     return mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt));
   }
 ` +
    shader.vertexShader
      .replace(
        '#include <beginnormal_vertex>',
        `
 #include <beginnormal_vertex>
 objectNormal.yz=laundryBend(position)*objectNormal.yz;
 `,
      )
      .replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 transformed.yz=laundryBend(position)*transformed.yz;
 `,
      )
}

// A narrow stick with slightly crooked growth, a knot below centre
// and rough cuts. Keep the shaft centred where it meets the bindings.
// The same equations move the rim on both the side and the end cap.
export function shelterPole(near = true) {
  const geo = new T.CylinderGeometry(0.46, 0.5, 1, near ? 7 : 3, near ? 4 : 1, !near)
  const { position: p, normal, uv } = geo.attributes
  const tint = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i)
    const cap = Math.abs(normal.getY(i)) > 0.95
    const bow = Math.max(0, 1 - 5.3 * y * y)
    const grain = Math.sin(11 * x + 6 * z + 2 * y)
    const knot = Math.max(0, 1 - 8 * Math.abs(y + 0.25)) * Math.max(0, z * 1.9)
    const swell = 1 + 0.06 * grain + 0.18 * knot
    const cut = Math.abs(y) > 0.49 ? 0.012 * x - 0.009 * z + 0.004 * grain : 0
    p.setXYZ(i, x * swell + bow * (0.115 + 0.18 * y), y + cut, z * swell - 0.096 * bow)
    const light = cap ? 1.88 : 1 + 0.19 * grain - 0.28 * knot
    tint.push(light, light * (cap ? 1.06 : 0.98), light * (cap ? 1.13 : 0.93))
    // Keep the end grain at a much smaller scale than the long axis.
    if (cap) uv.setXY(i, x * 0.15, z * 0.014)
    else uv.setXY(i, (uv.getX(i) - 0.5) * 0.15, uv.getY(i) * 0.45)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.computeVertexNormals()
  return geo
}
export function shelters(world, m, b, ground = height, time = { value: 0 }) {
  const { solid: add, levels } = b
  const pole = levels(shelterPole(), shelterPole(false))
  const stick = m.wood.clone()
  stick.vertexColors = true
  stick.onBeforeCompile = (shader) => {
    m.wood.onBeforeCompile(shader)
    shader.vertexShader = shader.vertexShader.replace(
      'vMapUv+=offset;',
      'offset.x=floor(offset.x*9.)/9.+.004; vMapUv+=offset;',
    )
  }
  const fabrics = Array.from({ length: 8 }, (_, i) => levels(drape(i), drape(i, 4, 2)))
  const shirt = levels(washedShirt())
  const clay = levels(clayWall(), clayWall(false), 34)
  // Two narrow turns just below each joint. The bands share one mesh
  // and use the same short-distance batch as other small possessions.
  const binding = levels(new T.CylinderGeometry(0.5, 0.49, 1, 7, 1, true), null, 32)
  const cord = new T.MeshStandardMaterial({ map: m.cloth.map, roughness: 0.97 })
  const linen = new T.MeshStandardMaterial({
    map: m.cloth.map,
    normalMap: m.cloth.normalMap,
    normalScale: new T.Vector2(0.17, 0.17),
    side: T.DoubleSide,
    roughness: 0.97,
  })
  const linenShadow = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide })
  linen.onBeforeCompile = linenShadow.onBeforeCompile = (shader) => laundryShader(shader, time)
  linen.userData.depthMaterial = linenShadow
  const roll = levels(bedroll(), null, 40),
    wool = blanketMaterial(m.cloth)
  const ladle = levels(spoon(), null, 32)
  const tin = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.44, roughness: 0.51 })
  const cup = levels(tinCup(), null, 36)
  const dish = levels(canteenDish(), null, 36)
  for (const hut of world.huts) {
    const { x, y, z, w, d, h, angle: a, c, s, model: k, tint, seed } = hut
    const local = (u, v) => [x + c * u + s * v, z - s * u + c * v]
    const lean = k === 2 || k === 5 || k === 6,
      ridge = lean ? w * 0.5 : 0
    const color = palette[Math.floor(tint * palette.length)]
    const fit = roofFit(hut, ground)
    add(m.cloth, fabrics[k], x, fit.base, z, w, fit.scale, d, color, a, 0, 0, fit)
    const wood = seed > 0.5 ? 0x918675 : 0xd5b58a
    for (const dir of [-1, 1]) {
      const along = dir * d * 0.478
      const rise = dir * 0.478 * fit.rise
      function post(u, top, diameter) {
        const [px, pz] = local(u, along)
        const base = ground(px, pz) - 0.081
        add(stick, pole, px, (base + top) / 2, pz, diameter, top - base, diameter * 0.93, wood, a)
        const joint = top - (u === ridge ? 0.112 : 0.044)
        for (const turn of [-1, 1]) {
          add(
            cord,
            binding,
            px,
            joint + turn * 0.01,
            pz,
            diameter + 0.012,
            0.014,
            diameter + 0.01,
            seed > 0.64 ? 0xa28c6c : 0xcab896,
            a,
            turn * 0.18,
          )
        }
      }
      post(ridge, y + h + 0.135 + rise, 0.062)
      if (k === 6 || k === 4) {
        const top = y + 0.07 + (k === 4 ? 0.39 : 0.6) * h + rise
        post(-w * 0.49, top + 0.033, 0.054)
        if (k === 4) post(w * 0.49, top + 0.033, 0.051)
        if (k === 4 && seed < 0.34 && h > 1.18 && dir === (seed < 0.17 ? 1 : -1)) {
          const [sx, sz] = local(-w * 0.245, along)
          const bar = top - 0.073
          add(stick, pole, sx, bar, sz, 0.042, w * 0.49 + 0.098, 0.042, wood, a, 0, Math.PI / 2)
          add(linen, shirt, sx, bar, sz, 0.93 + seed * 0.25, 1, 1, seed > 0.17 ? 0x939388 : 0xd6c9b4, a)
        }
      }
    }
    const [px, pz] = local(ridge, 0)
    add(
      stick,
      pole,
      px,
      y + h + 0.03,
      pz,
      0.066,
      d + 0.35,
      0.073,
      wood,
      a,
      Math.PI / 2 - Math.atan2(fit.rise, d),
    )
    if (k === 7) clayCourses(hut, fit, (...args) => add(m.clay, clay, ...args))
    if (hut.dug) continue
    if (seed < 0.38) {
      const place = rollPlacement(hut, ground)
      const shade = [0x97775c, 0x716761, 0x806c52, 0xb6a181, 0x666364][Math.floor(tint * 5)]
      add(
        wool,
        roll,
        place.x,
        place.y,
        place.z,
        place.length,
        place.thickness,
        0.23,
        shade,
        a,
        0,
        place.bank,
      )
    } else if (seed < 0.64) {
      const mug = utensilPlacement(hut, ground)
      add(
        tin,
        hasCanteenDish(hut) ? dish : cup,
        mug.x,
        mug.y,
        mug.z,
        1,
        1,
        1,
        tint < 0.5 ? 0xbbafa4 : 0xc7c4ba,
        mug.yaw,
        mug.tilt,
        mug.bank,
      )
      if (seed > 0.54) {
        const p = utensilPlacement(hut, ground, true)
        add(m.wood, ladle, p.x, p.y, p.z, 1, 1, 1, 0xbb9463, p.yaw, p.tilt, p.bank)
      }
    } else if (seed < 0.82) {
      for (const [i, p] of boardStack(hut, ground).entries())
        add(
          m.wood,
          null,
          p.pos.x,
          p.pos.y,
          p.pos.z,
          p.w,
          p.h,
          p.d,
          i ? 0xcab299 : 0x967857,
          p.angle,
          p.tilt,
          p.bank,
        )
    }
  }
}
