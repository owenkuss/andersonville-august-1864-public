import * as T from 'three'

// Based on the platform and trap door in Maile, pp. 55–56. Dimensions,
// board layout and the choice of which well to cover are illustrative.
export function wellParts(x, z, ground, covered) {
  let high = ground(x, z),
    low = high
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const y = ground(x + 0.66 * Math.sin(a), z + 0.66 * Math.cos(a))
    high = Math.max(high, y)
    low = Math.min(low, y)
  }
  const boards = []
  const base = high + 0.125
  const board = (kind, dx, dz, bottom, w, h, d, tint, angle = 0) => {
    boards.push({ kind, x: x + dx, y: bottom + h / 2, z: z + dz, w, h, d, tint, angle })
  }
  const from = low - 0.065
  if (!covered) {
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      board(
        'rim',
        0.601 * Math.sin(a),
        0.601 * Math.cos(a),
        from,
        0.238,
        base - from + 0.017 * Math.sin(37 * i),
        0.102,
        0.76 + 0.13 * Math.cos(41 * i),
        a,
      )
    }
  } else {
    for (const s of [-1, 1]) {
      board('sill', s * 0.555, 0, from, 0.15, base - from, 1.3, 0.78)
      board('sill', 0, s * 0.515, from, 0.96, base - from, 0.15, 0.74)
      board('joist', s * 0.34, 0, base - 0.067, 0.105, 0.067, 0.88, 0.81)
      for (let i = 0; i < 2; i++) {
        board(
          'deck',
          s * (0.425 + i * 0.17),
          0,
          base,
          0.165,
          0.045,
          1.345 + 0.014 * Math.sin(11 * i + s),
          1.08 + 0.08 * s - 0.11 * i,
        )
        for (const end of [-1, 1])
          board(
            'deck',
            s * (0.085 + 0.17 * i),
            end * 0.51,
            base,
            0.165,
            0.045,
            0.33,
            0.98 - 0.07 * s + 0.09 * end,
          )
      }
    }
    for (let i = 0; i < 4; i++)
      board('hatch', 0, (i - 1.5) * 0.169, base, 0.664, 0.045, 0.164, 0.76 + 0.065 * i)
    const top = base + 0.045
    for (const s of [-1, 1]) {
      board('batten', 0.224 * s, 0, top, 0.057, 0.027, 0.604, 0.87)
      board('peg', s * 0.059, -0.183, top, 0.027, 0.047, 0.04, 0.69)
    }
    board('grip', 0, -0.183, top + 0.047, 0.17, 0.026, 0.038, 1.07)
  }
  return { boards, high, low, base }
}

// Only terrain tiles touched by the mouth need the fragment cutout. Keep
// the rest of the stockade on the ordinary opaque terrain shader.
export function wellSurface(material, point) {
  if (!point) return () => material
  const [x, z] = point,
    radius = 0.595
  const clipped = material.clone()
  clipped.onBeforeCompile = (shader) => {
    material.onBeforeCompile(shader)
    shader.uniforms.mouth = { value: new T.Vector3(x, z, radius * radius) }
    shader.fragmentShader =
      'uniform vec3 mouth;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec2 deltaMouth=soilPoint-mouth.xy;
      if(dot(deltaMouth,deltaMouth)<mouth.z)discard;
      #include <map_fragment>`,
      )
  }
  return (box) =>
    box.min.x <= x + radius &&
    box.max.x >= x - radius &&
    box.min.z <= z + radius &&
    box.max.z >= z - radius
      ? clipped
      : material
}

// A short section below the rim falls into darkness. The bottom cap
// prevents seeing the underside of the scene and implies no known depth.
export function shaft() {
  const sides = 48
  const layers = [
    [0.046, 0.568, 1],
    [0, 0.537, 0.84],
    [-0.09, 0.528, 0.74],
    [-0.19, 0.541, 0.49],
    [-0.34, 0.529, 0.25],
    [-0.58, 0.505, 0.085],
    [-0.88, 0.52, 0.021],
    [-1.22, 0.495, 0.003],
    [-1.82, 0.5, 0],
  ]
  const vertices = [],
    colors = [],
    uv = [],
    indices = []
  for (let j = 0; j < layers.length; j++) {
    const [y, r, light] = layers[j]
    for (let i = 0; i <= sides; i++) {
      const a = ((i % sides) * Math.PI * 2) / sides
      const radius = r + 0.011 * Math.sin(a * 9 + j * 0.71) + 0.008 * Math.cos(a * 17 + j * 1.8)
      vertices.push(radius * Math.sin(a), y + 0.014 * Math.sin(5 * a + j * 0.5), radius * Math.cos(a))
      const tone = light * (1 + 0.15 * Math.sin(8 * a + j) + 0.08 * Math.cos(19 * a))
      colors.push(0.32 * tone, 0.163 * tone, 0.073 * tone)
      uv.push((i * 3) / sides, -y)
      if (j && i) {
        const p = vertices.length / 3 - 1,
          top = p - sides - 1
        indices.push(top - 1, top, p, top - 1, p, p - 1)
      }
    }
  }
  const center = vertices.length / 3
  vertices.push(0, -1.83, 0)
  colors.push(0, 0, 0)
  uv.push(0.5, 0.5)
  for (let i = center - sides - 1; i < center - 1; i++) indices.push(center, i, i + 1)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
