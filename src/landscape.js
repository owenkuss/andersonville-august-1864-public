import { rollPlacement, boardStack } from './bedding.js'
import { utensilPlacement } from './utensils.js'
import { soilContact } from './shadows.js'
import { paling, railBoard, railStake, boardSpans } from './palisade.js'
import { trackTexture, tileMetres } from './tracks.js'
import { addDriftwood } from './driftwood.js'
import { createStream } from './stream.js'
import { addStumps } from './stumps.js'
import { addSpring } from './spring.js'
import { wellParts, wellSurface, shaft } from './wells.js'
import { terrainSurface } from './spatial.js'
import { PEN, stations } from './plan.js'
import * as T from 'three'
import { makeGround, tread, moisture } from './ground.js'
import { stanceFor, contactsAt } from './postures.js'
import { forest, scatter } from './nature.js'
import { vegetation, weedCover } from './weeds.js'
import faceURL from './assets/faces.jpg'
import forestURL from './assets/forest.webp'
import { X, Z, LINE, WALL, GATES, branch, height, clamp } from './world.js'

export async function materials(renderer) {
  const files = import.meta.glob('./assets/*_1k.jpg', { eager: true, query: '?url', import: 'default' })
  const loader = new T.TextureLoader()
  const [faceMap, woodland] = await Promise.all([faceURL, forestURL].map((url) => loader.loadAsync(url)))
  faceMap.colorSpace = T.SRGBColorSpace
  const maps = {}
  await Promise.all(
    Object.entries(files).map(async ([key, url]) => {
      const tex = await loader.loadAsync(url)
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
      if (key.includes('_diff_')) tex.colorSpace = T.SRGBColorSpace
      maps[key.split('/').pop().replace('_1k.jpg', '')] = tex
    }),
  )
  function create(id, scale, repeats, extra = {}) {
    const map = maps[id + '_diff'],
      normalMap = maps[id + '_nor_gl']
    for (const m of [map, normalMap]) m.repeat.set(...repeats)
    return new T.MeshStandardMaterial({
      map,
      normalMap,
      normalScale: new T.Vector2(scale, scale),
      roughness: 0.96,
      ...extra,
    })
  }
  const wood = create('weathered_planks', 0.75, [0.22, 1.8])
  wood.color.setRGB(1.92, 1.68, 1.41)
  wood.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      vec2 timber=instanceMatrix[3].xz;
      vec2 offset=fract(vec2(dot(timber,vec2(.378,.627)),dot(timber,vec2(.719,.835))));
      vMapUv+=offset;
      vNormalMapUv+=offset;
    `,
    )
  }
  const cloth = create('hessian_230', 0.32, [2, 2], { side: T.DoubleSide, vertexColors: true })
  cloth.color.setRGB(1.91, 2.18, 2.64)
  function gradeNormals(shader) {
    // The standard instancing shortcut assumes orthogonal columns. Here
    // the local vertical rise across a roof or wall introduces a small shear.
    shader.vertexShader = shader.vertexShader.replace(
      '#include <defaultnormal_vertex>',
      'vec3 transformedNormal = normalMatrix * transpose(inverse(mat3(instanceMatrix))) * objectNormal;',
    )
  }
  cloth.onBeforeCompile = (shader) => {
    gradeNormals(shader)
    shader.vertexShader =
      'varying vec2 fibers,repair;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        fibers=uv;
        repair=fract(instanceMatrix[3].xz*vec2(.791,.373));
        // Vary density with the covering's actual dimensions. Fold lines
        // interrupt the weave but do not move the outer hems.
        vec2 panel=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz));
        vec2 weave=uv*panel*(1.87+repair.y*.54);
        weave.x+=.014*sin(uv.y*19.+repair.x*5.+uv.x*7.);
        vMapUv=weave+repair;
        vNormalMapUv=vMapUv;`,
      )
    shader.fragmentShader =
      'varying vec2 fibers,repair; uniform sampler2D stain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      float grit=texture2D(stain,fibers*.55+repair).r;
      vec2 edge=min(fibers,1.-fibers);
      vec2 wear=fibers+vec2(.009*sin(fibers.y*36.+repair.x*11.),.006*cos(fibers.x*42.));
      vec2 hole=wear-vec2(.18+repair.x*.64,.19+repair.y*.6);
      float split=length(hole*vec2(1.,.38));
      float fray=min(edge.x,edge.y)+grit*.017;
      if((fray<.009 && grit<.21) || (repair.y>.51 && split<.009+.023*repair.x-grit*.009))discard;
      float detail=1.-smoothstep(2.,9.,length(vViewPosition));
      float selvedge=edge.y-(.036+.045*repair.x);
      float hem=1.-smoothstep(.006,.014,abs(selvedge));
      float second=1.-smoothstep(.002,.006,abs(selvedge-.026));
      float stripe=(hem+.72*detail*second)*step(.36,repair.y);
      vec2 patchDist=abs(wear-vec2(.22+.52*repair.y,.21+.53*repair.x))-vec2(.079,.101);
      float border=max(patchDist.x,patchDist.y);
      float patchArea=(1.-smoothstep(-.002,.003,border))*step(repair.y,.39);
      float stitch=detail*(1.-smoothstep(.001,.003,abs(border+.009)))*step(.5,fract((wear.x+wear.y)*63.));
      vec3 patchColor=mix(vec3(.57,.47,.35),vec3(.53,.59,.68),step(.49,repair.x));
      diffuseColor.rgb*=mix(vec3(1.),patchColor+vec3(.34*stitch),patchArea);
      diffuseColor.rgb*=min(1.42,.54+grit*1.64)*(1.-stripe*.35);
      diffuseColor.rgb*=.72+.28*smoothstep(.005,.044,fray);
    `,
      )
    shader.uniforms.stain = { value: maps.gravelly_sand_diff }
  }
  const ground = create('gravelly_sand', 0.76, [74, 149], { vertexColors: true })
  // Share the image while keeping the small stones' UV scale independent of the terrain.
  const stoneNormal = ground.normalMap.clone()
  stoneNormal.repeat.set(1, 1)
  const stone = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.98,
    normalMap: stoneNormal,
    normalScale: new T.Vector2(0.71, 0.71),
  })
  const clay = stone.clone()
  clay.onBeforeCompile = gradeNormals
  return {
    stone,
    clay,
    wood,
    cloth,
    ground,
    faceMap,
    woodland,
    plain: new T.MeshStandardMaterial({ roughness: 0.94 }),
  }
}

export function landscape(scene, world, m, b, time, sky) {
  let seed = 1864
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  const { add, pole } = b
  const tint = (v) => new T.Color().setRGB(v, v * 0.96, v * 0.9)
  const { terrain, ground } = makeGround(world.huts)
  const v = terrain.attributes.position,
    surface = [],
    colors = [],
    shade = new T.Color()
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      d = Math.abs(z - branch(x))
    const wet = clamp((d + 1.8 * Math.sin(x * 0.45) - 3) / 12, 0, 1)
    shade
      .setRGB(0.115, 0.113, 0.094)
      .lerp(new T.Color(0.83, 0.7, 0.55), wet)
      .multiplyScalar(0.79 + 0.14 * Math.sin(x * 0.3 + z * 0.16) + rand() * 0.31)
    const wetness = moisture(x, z)
    surface.push(tread(x, z, 'lane'), wetness, tread(x, z, 'gate'))
    if (wetness > 0.1 && d > 12) shade.multiplyScalar(0.41)
    const green = weedCover(x, z)
    shade.r *= 1 - 0.69 * green
    shade.g *= 1 - 0.29 * green
    shade.b *= 1 - 0.59 * green
    colors.push(shade.r, shade.g, shade.b)
  }
  terrain.setAttribute('surfaceKind', new T.Float32BufferAttribute(surface, 3))
  terrain.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  // Local contact darkening remains visible with shadow maps disabled.
  const sheet = document.createElement('canvas')
  sheet.width = 1536
  sheet.height = 3072
  const ctx = sheet.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1536, 3072)
  ctx.translate(768, 1536)
  ctx.scale(1536 / 262, 1536 / 262)
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 48
  const brush = stamp.getContext('2d')
  const g = brush.createRadialGradient(24, 24, 4, 24, 24, 24)
  g.addColorStop(0, 'black')
  g.addColorStop(1, 'transparent')
  brush.fillStyle = g
  brush.fillRect(0, 0, 48, 48)
  function shadow(x, z, w, d, angle, strength) {
    ctx.save()
    ctx.translate(x, z)
    ctx.rotate(-angle)
    ctx.globalAlpha = strength
    ctx.drawImage(stamp, -w, -d, 2 * w, 2 * d)
    ctx.restore()
  }
  for (const h of world.huts) {
    shadow(h.x, h.z, h.w, h.d, h.angle, 0.82)
    if (!h.dug && h.seed < 0.38) {
      const roll = rollPlacement(h, ground)
      shadow(roll.x, roll.z, roll.length * 0.71, 0.195, h.angle, 0.89)
    } else if (!h.dug && h.seed < 0.64) {
      const cup = utensilPlacement(h, ground)
      shadow(cup.x, cup.z, 0.128, 0.128, cup.yaw, 0.87)
      if (h.seed > 0.54) {
        const spoon = utensilPlacement(h, ground, true)
        shadow(spoon.x, spoon.z, 0.17, 0.065, spoon.yaw, 0.78)
      }
    } else if (!h.dug && h.seed < 0.82) {
      const [p] = boardStack(h, ground)
      shadow(p.pos.x, p.pos.z, 0.71 * p.w, 0.86 * p.d, p.angle, 0.86)
    }
  }
  const still = [0, 0, 0, 0],
    contact = new Float32Array(6)
  for (const [x, z] of world.wells) shadow(x, z, 1.08, 1.08, 0, 0.93)
  for (const p of world.people) {
    if (p.pose === 2) continue
    const seated = p.pose === 1
    shadow(p.x, p.z, seated ? 0.55 : 0.44, seated ? 0.64 : 0.4, p.angle, seated ? 0.75 : 0.47)
    const posture = stanceFor(p)
    contactsAt(posture, p.phase, p.scale, p.angle, p.x, p.z, still, contact)
    for (let i = 0; i < (posture === 4 ? 6 : 4); i += 2)
      shadow(contact[i], contact[i + 1], 0.19, 0.25, p.angle, 0.75)
  }
  m.ground.aoMap = new T.CanvasTexture(sheet)
  const tracks = trackTexture()
  m.ground.onBeforeCompile = (shader) => {
    shader.uniforms.tracks = { value: tracks }
    shader.vertexShader =
      'attribute vec3 surfaceKind; varying vec3 vSurface; varying vec2 soilPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSurface=surfaceKind;soilPoint=position.xz;',
      )
    shader.fragmentShader =
      'varying vec3 vSurface; varying vec2 soilPoint; uniform sampler2D tracks;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float grain=texture2D(map,vMapUv*.24).r;
      float worn=max(vSurface.x,vSurface.z)*(.51+.49*smoothstep(.07,.33,grain));
      float damp=smoothstep(.13,.99,vSurface.y+grain*.55);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.59,.69,.81),worn);
      vec2 footUV=soilPoint/${tileMetres}+vec2(.004,-.003)*grain;
      vec4 imprint=texture2D(tracks,footUV);
      // Exchange the two slope channels as well as the coordinates.
      vec4 crossing=texture2D(tracks,footUV.yx+vec2(.23,.71)).rbga;
      float lengthwise=clamp(1.28*vSurface.x+.93*damp,0.,1.);
      float across=clamp(1.28*vSurface.z,0.,1.);
      bool crossTrack=(crossing.r+.25*crossing.a+.05)*across>(imprint.r+.25*imprint.a+.05)*lengthwise;
      if(crossTrack)imprint=crossing;
      float traffic=(crossTrack?across:lengthwise)*(1.-smoothstep(5.,14.,length(vViewPosition)));
      float indent=traffic*pow(imprint.r,.73);
      float scuff=traffic*imprint.a;
      // Fine dust softens the gravel texture where feet repeatedly pass.
      float powder=smoothstep(.15,.9,worn)*(1.-damp);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.,1.1,1.16)+vec3(.023,.014,.008),powder);
      diffuseColor.rgb*=1.-.23*damp;
      diffuseColor.rgb*=1.-indent*(.73-.08*damp);
      diffuseColor.rgb*=1.+scuff*(.78-.92*damp);
      diffuseColor.rgb*=.64+grain;
    `,
        )
        .replace('#include <aomap_fragment>', soilContact)
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=max(.22,mix(roughnessFactor-.21*worn,.32,damp)-indent*.18);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    vec2 trackSlope=(imprint.gb-vec2(128./255.))*traffic*(.95+.2*damp);
    vec3 rim=mat3(viewMatrix)*vec3(trackSlope.x,0.,trackSlope.y);
    normal=normalize(mix(normal,nonPerturbedNormal,min(.9,.43*worn+.32*damp+.28*powder+.27*scuff))+rim);
    `,
        )
  }
  const updateGround = terrainSurface(scene, terrain, m.ground, wellSurface(m.ground, world.wells[1]))
  scene.add(createStream(ground, m.ground, time, sky))
  addDriftwood(b, m, ground, rand, shadow)

  // Remnants of cut timber in the central wet ground. Preserve walking lanes.
  addStumps(b, m, ground)
  // Walls, sentry platforms and the single rail. u follows a wall, inset points inward.
  const guards = []
  const timbers = [paling(0), paling(1)]
  const rail = railBoard(),
    stake = railStake()
  const pine = m.wood.clone()
  pine.onBeforeCompile = m.wood.onBeforeCompile
  pine.vertexColors = true
  // Sample inside one of the nine weathered boards. An arbitrary horizontal
  // offset would project the gaps in the photograph onto a solid rail.
  const board = pine.clone()
  board.onBeforeCompile = (shader) => {
    m.wood.onBeforeCompile(shader)
    shader.vertexShader = shader.vertexShader.replace(
      'vMapUv+=offset;',
      'offset.x=floor(offset.x*9.)/9.+.004; vMapUv+=offset;',
    )
  }
  for (let side = 0; side < 4; side++) {
    const alongZ = side < 2,
      sign = side % 2 ? 1 : -1,
      half = alongZ ? Z : X,
      edge = alongZ ? X : Z
    const angle = alongZ ? (-sign * Math.PI) / 2 : sign === 1 ? Math.PI : 0
    const point = (u, inset) => (alongZ ? [sign * (edge - inset), u] : [u, sign * (edge - inset)])
    const cell = (u, inset, y, w, h, d, color, geo, tilt = 0) => {
      const [x, z] = point(u, inset)
      add(timbers.includes(geo) ? pine : m.wood, geo, x, y, z, w, h, d, color, angle, tilt)
    }
    const level = (u, r) => height(...point(u, r))
    const gate = (u) => side === 0 && GATES.some((g) => Math.abs(u - g) < 2.25)
    for (let u = -half; u < half;) {
      const w = 0.21 + rand() * 0.112,
        h = WALL + 0.55 + rand() * 0.34
      if (!gate(u + w / 2))
        cell(
          u + w / 2,
          rand() * 0.065,
          level(u, 0) + h / 2 - 0.7,
          w + 0.008,
          h,
          0.31,
          tint(0.78 + rand() * 0.58),
          timbers[w > 0.265 ? 1 : 0],
        )
      u += w
    }
    // Maile's four-foot estimate and McElroy's four-inch strip. Surface
    // weathering, height variation, nail placement and spacing are illustrative.
    const seat = (u) => {
      const [x, z] = point(u, LINE)
      return ground(x, z) + 1.187 + 0.035 * Math.sin(0.77 * x + 1.31 * z)
    }
    for (const { u, span, support } of boardSpans(half, LINE, alongZ, sign)) {
      const [x, z] = point(support, LINE)
      const top = seat(u)
      const postTop = seat(support)
      const tone = 1.22 + 0.23 * Math.sin(x * 0.37 + z * 4)
      const foot = ground(x, z) - 0.19
      add(
        board,
        stake,
        x,
        (postTop + foot) / 2,
        z,
        0.103,
        postTop - foot,
        0.098,
        tint(tone),
        angle + 0.08 * Math.cos(u),
      )
      shadow(x, z, 0.19, 0.21, angle, 0.64)
      const next = seat(u + span),
        rise = next - top
      const [mx, mz] = point(u + span / 2, LINE)
      add(
        board,
        rail,
        mx,
        (next + top) * 0.5 + 0.016,
        mz,
        Math.hypot(span, rise) - 0.002,
        0.033,
        0.1016,
        tint(1.2 * tone),
        alongZ ? -Math.PI / 2 : 0,
        0,
        Math.atan2(rise, span),
      )
      // Keep the nail heads in the near-detail batch.
      for (const end of [0, 1]) {
        const inset = end ? -0.029 : 0.029
        const [nx, nz] = point(u + span * end + inset, LINE)
        add(
          m.wood,
          pole,
          nx,
          (end ? next : top) + (rise * inset) / span + 0.033,
          nz,
          0.013,
          0.0035,
          0.013,
          tint(0.21),
        )
      }
    }
    for (const u of stations(side)) {
      const y = level(u, 0) + 3.56
      // Rear supports descend below grade. Roof posts also carry a crossbeam.
      for (const du of [-0.77, 0.77]) {
        const base = level(u + du, -1.27) - 0.26
        cell(u + du, -1.27, (base + y) / 2, 0.19, y - base, 0.2, tint(0.79))
        cell(u + du, -0.66, y + 2.314, 0.118, 0.145, 1.84, tint(0.95), null, -0.16)
      }
      for (const r of [-1.27, -0.08]) cell(u, r, y - 0.16, 1.9, 0.16, 0.19, tint(0.82))
      cell(u, -0.65, y, 1.93, 0.18, 1.58, tint(1))
      for (const du of [-0.77, 0.77])
        for (const r of [-1.27, -0.08]) cell(u + du, r, y + 1.18, 0.098, 2.56, 0.098, tint(0.85))
      for (let j = 0; j < 8; j++)
        cell(
          u - 0.91 + 0.26 * j,
          -0.66,
          y + 2.41,
          0.255,
          0.072,
          1.93,
          tint(0.87 + rand() * 0.49),
          null,
          -0.16,
        )
      const [x, z] = point(u, -0.4)
      guards.push({ x, y: y + 0.08, z, angle, phase: rand() * 6 })
    }
  }
  forest(scene, m.woodland, m.ground.map, m.wood, time)
  vegetation(b.track, time, ground, shadow)
  scatter(ground, b, m, rand, shadow)
  for (const z of GATES) {
    const y = height(-X, z)
    // Two matching pairs of closed leaves across the ends of the entry pen.
    for (const offset of [0, PEN]) {
      const gx = -X - offset
      for (let i = -10; i < 10; i++)
        add(
          m.wood,
          null,
          gx,
          y + 1.78,
          z + (i + 0.5) * 0.234,
          0.238,
          4.62,
          0.23,
          tint(1.15 + rand() * 0.45),
          Math.PI / 2,
        )
      for (const dir of [-1, 1]) {
        if (!offset)
          for (let i = 0; i < 36; i++) {
            const timber = PEN / 36
            add(
              m.wood,
              null,
              -X - (i + 0.5) * timber,
              y + 1.82,
              z + (dir * PEN) / 2,
              timber + 0.004,
              5.1 + 0.16 * rand(),
              0.29,
              tint(0.75 + rand() * 0.45),
            )
          }
        if (offset)
          for (let i = 0; i < 9; i++)
            add(
              m.wood,
              null,
              gx,
              y + 1.85,
              z + dir * (2.45 + i * 0.25),
              0.3,
              5.19,
              0.255,
              tint(0.8 + rand() * 0.34),
            )
      }
    }
    for (const s of [-1, 1]) {
      add(m.wood, null, -X + 0.18, y + 2.13, z + s * 2.34, 0.42, 5.26, 0.41, tint(0.65))
      for (const dy of [1, 3.35])
        add(m.wood, null, -X + 0.16, y + dy, z + s * 1.13, 0.15, 0.23, 2.21, tint(0.66))
      add(m.wood, null, -X + 0.16, y + 2.15, z + s * 1.13, 0.14, 0.17, 3, tint(0.79), 0, 0.83 * s)
      for (const dy of [1, 3.35]) {
        add(m.plain, null, -X + 0.259, y + dy, z + s * 1.92, 0.047, 0.102, 0.78, 0x403b35)
        for (const du of [-0.27, 0, 0.27])
          add(
            m.plain,
            pole,
            -X + 0.286,
            y + dy,
            z + s * (1.92 + du),
            0.048,
            0.032,
            0.048,
            0x665c51,
            0,
            0,
            Math.PI / 2,
          )
      }
      add(m.wood, null, -X + 0.28, y + 2.1, z + s * 0.09, 0.09, 0.18, 0.18, 0x483d36)
    }
    add(m.wood, null, -X, y + 4.31, z, 0.59, 0.49, 5.47, tint(1))
  }

  // Downstream sinks, raised rough boards and rails in the marsh.
  for (let x = 47; x < 109; x += 2.2) {
    const z = branch(x) + 4.85,
      y = height(x, z) + 0.4
    for (const dz of [-0.33, 0.33]) {
      b.solid(m.wood, null, x, y, z + dz, 2.24, 0.09, 0.31, tint(0.63 + rand() * 0.4))
      b.solid(m.wood, pole, x - 1, y - 0.32, z + dz, 0.12, 1.28, 0.12, tint(1))
    }
    b.solid(m.wood, pole, x, y + 0.68, z + 0.37, 0.09, 2.34, 0.09, tint(1), 0, Math.PI / 2, 0.03)
  }
  addSpring(scene, m, b, ground, time)
  for (const [i, [x, z]] of world.wells.entries()) {
    const covered = i === 0
    const { boards, high } = wellParts(x, z, ground, covered)
    if (covered) b.solid(m.plain, pole, x, high - 0.017, z, 1.02, 0.068, 1.02, 0x18130d)
    else {
      const lining = new T.Mesh(shaft(), m.stone)
      lining.position.set(x, high, z)
      lining.receiveShadow = true
      scene.add(lining)
    }
    for (const piece of boards) {
      b.solid(
        m.wood,
        null,
        piece.x,
        piece.y,
        piece.z,
        piece.w,
        piece.h,
        piece.d,
        tint(piece.tint),
        piece.angle,
      )
    }
  }
  return { guards, ground, updateGround }
}
