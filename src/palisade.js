import * as T from 'three'

// Model one pine log, flattened on the meeting faces (N2). In the local
// frame +Z faces the enclosure. Keep both side seats full width to prevent
// sightlines through the fence on uneven ground.
export function paling(variant) {
  const foot = [
    [-0.5, 0.25],
    [-0.5, -0.24],
    [-0.34, -0.47],
    [0.27, -0.48],
    [0.5, -0.26],
    [0.5, 0.27],
    [0.34, 0.48],
    [-0.26, 0.5],
  ]
  const cut = [
    [-0.5, 0.32],
    [-0.5, -0.26],
    [-0.28, -0.45],
    [0.38, -0.47],
    [0.5, -0.29],
    [0.5, 0.18],
    [0.24, 0.5],
    [-0.35, 0.41],
  ]
  const tip = cut.map(([u, v], i) => {
    const x = variant ? -cut[(5 - i + 8) % 8][0] : u
    const z = variant ? cut[(5 - i + 8) % 8][1] : v
    const y = 0.5 + (variant ? -0.011 : 0.008) * x + 0.004 * z + 0.0028 * Math.sin(i * 8 + variant)
    return [x, y, z]
  })
  const geo = new T.BufferGeometry()
  const pos = [],
    uv = [],
    colors = [],
    index = []
  const emit = ([x, y, z], u, v, tone) => {
    pos.push(x, y, z)
    uv.push(u, v)
    colors.push(tone, tone * 0.99, tone * 0.95)
  }
  // Continue one strip of grain around the exposed face. The colour
  // and normal maps show nine boards with two nail heads per board.
  // Stay within 17 texels of a board's centre, clear of the nails and
  // gaps. Let the grain follow the taper to the top of the timber.
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8,
      k = pos.length / 3
    const seat = i === 0 || i === 4
    for (const n of [i, j]) {
      const [x, z] = foot[n],
        u = (seat ? z : x) * 0.15
      const tint = seat ? 0.57 : Math.abs(x) === 0.5 ? 0.82 : 1.24
      emit([x, -0.5, z], u, 0, tint * 0.58)
      emit(tip[n], u, 1, tint * 1.35)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const top = pos.length / 3
  for (const v of tip) emit(v, v[0] * 0.15, (v[2] + 0.5) * 0.16, 1.53)
  for (let i = 1; i < 7; i++) index.push(top, top + i + 1, top + i)
  geo.setIndex(index)
  for (const [name, values, size] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, size))
  geo.computeVertexNormals()
  return geo
}

// The foot extends 70 cm below the hillside. Vary the damp boundary
// per tree and keep its height in metres even when timber lengths differ.
export function finishPaling(shader) {
  const header = 'varying float timberHeight;\n'
  shader.vertexShader =
    header +
    shader.vertexShader.replace(
      'vMapUv+=offset;',
      `
      float tree=fract(offset.x*31. + offset.y*7.);
      // Roughly 20:1 grain aspect for a 30 cm trunk.
      float grain=.33 + .16*tree;
      vMapUv.y*=grain;
      vNormalMapUv.y*=grain;
      timberHeight=(position.y+.5)*length(instanceMatrix[1].xyz)-.70+.18*(tree-.5);
      // Skip the three strips with large, pale paint remnants.
      float strip=floor(offset.x*6.)+1.;
      offset.x=(strip+step(6.,strip))/9.+.004;
      vMapUv+=offset;`,
    )
  shader.fragmentShader =
    header +
    shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
     float dry=smoothstep(-.03,.48,timberHeight+1.4*(diffuseColor.r-.08));
     diffuseColor.rgb*=mix(vec3(.38,.32,.26),vec3(1.),dry);`,
    )
}

// Long grain follows the rail. Units are normalized before scaling to each
// sloping span. The underside stays level at both post centres.
export function railBoard() {
  const shapes = [
    [
      [-0.5, -0.47],
      [0.24, -0.49],
      [0.5, -0.39],
      [0.49, 0.45],
      [0.21, 0.5],
      [-0.5, 0.46],
    ],
    [
      [-0.57, -0.44],
      [0.22, -0.49],
      [0.42, -0.33],
      [0.39, 0.4],
      [0.19, 0.49],
      [-0.61, 0.42],
    ],
    [
      [-0.5, -0.47],
      [0.27, -0.49],
      [0.52, -0.4],
      [0.48, 0.39],
      [0.19, 0.47],
      [-0.5, 0.46],
    ],
  ]
  const p = [],
    uv = [],
    colors = [],
    idx = []
  const emit = (ring, n, u, light) => {
    const [y, z] = shapes[ring][n]
    p.push((ring - 1) * 0.5, y, z)
    uv.push(u, ring * 0.29)
    const l = light * (ring === 1 ? 1 : 0.69)
    colors.push(l, l * 0.985, l * 0.93)
  }
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6,
      k = p.length / 3
    const width = Math.hypot(
      (shapes[0][j][0] - shapes[0][i][0]) * 0.123,
      (shapes[0][j][1] - shapes[0][i][1]) * 0.38,
    )
    for (let ring = 0; ring < 3; ring++) {
      emit(ring, i, -width * 0.45, i === 5 ? 0.69 : 1)
      emit(ring, j, width * 0.45, i === 5 ? 0.58 : 1.16)
      if (ring === 2) continue
      const a = k + ring * 2
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  for (const ring of [0, 2]) {
    const k = p.length / 3
    for (let i = 0; i < 6; i++) {
      emit(ring, i, shapes[ring][i][1] * 0.38, 0.78)
      uv[uv.length - 1] = shapes[ring][i][0] * 0.016
    }
    for (let i = 1; i <= 4; i++) idx.push(k, k + i + (ring ? 0 : 1), k + i + (ring ? 1 : 0))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

export function railStake() {
  const geo = paling(1)
  const { position, uv, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const top = position.getY(i) > 0
    position.setY(i, top ? 0.5 : -0.5)
    uv.setXY(i, i < 32 ? (i % 4 < 2 ? -0.13 : 0.13) : (uv.getX(i) - 0.5) * 0.32, uv.getY(i) * 0.29)
    if (i < 32) {
      const l = top ? 1.23 : 0.56
      color.setXYZ(i, l, l * 0.99, l * 0.93)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Each side has increasing local coordinates. Alternate which end owns
// the corner posts so the low and high corners both have one support.
export function* boardSpans(half, inset, alongZ, sign) {
  const reach = half - inset
  const n = Math.ceil((2 * reach) / 2.85)
  const span = (2 * reach) / n
  for (let i = 0; i < n; i++) {
    const u = -reach + i * span
    yield { u, span, support: alongZ === sign < 0 ? u : u + span }
  }
}
