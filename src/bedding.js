import * as T from 'three'

// The ties press into the same blanket mesh. A flattened underside gives it a
// contact patch. Use separate end vertices for the cross section and normals.
export function bedroll() {
  const sections = [
    [-0.5, 0.91],
    [-0.43, 1.01],
    [-0.32, 0.98],
    [-0.276, 0.8],
    [-0.23, 0.99],
    [0.03, 1.04],
    [0.21, 1],
    [0.268, 0.81],
    [0.32, 0.98],
    [0.5, 0.95],
  ]
  const p = [],
    uv = [],
    color = [],
    indices = []
  const sides = 10
  const put = (x, y, z, u, v, tone) => {
    p.push(x, y, z)
    uv.push(u, v)
    color.push(tone, tone * 0.965, tone * 0.93)
  }
  sections.forEach(([x, size], row) => {
    for (let i = 0; i <= sides; i++) {
      const t = i / sides,
        a = 2 * Math.PI * t
      const radius = size * (0.49 + 0.025 * Math.sin(3 * a + 4 * x) + 0.012 * Math.cos(4 * a - x))
      const rim = Math.abs(x) === 0.5 ? 0.013 * Math.sin(3 * a + x * 16) : 0
      const y = i === sides / 2 ? 0 : Math.max(0, 0.418 + Math.cos(a) * radius)
      const z = Math.sin(a) * radius + 0.024 * Math.cos(x * 8)
      const k = p.length / 3
      put(x + rim, y, z, 0.48 * (x + 0.5), t * 0.39, (0.64 + 0.35 * y) * size)
      if (row && i) {
        const b = k - sides - 1
        indices.push(b - 1, b, k - 1, b, k, k - 1)
      }
    }
  })
  for (const sign of [-1, 1]) {
    const start = sign === 1 ? (sections.length - 1) * (sides + 1) : 0
    const k = p.length / 3
    put(sign * 0.485, 0.42, 0, 2.5, 0.5, 0.58)
    for (let j = 0; j < sides; j++) {
      const id = (start + j) * 3,
        y = p[id + 1],
        z = p[id + 2]
      put(p[id], y, z, 2 + y, 0.5 + z, 0.84 + 0.14 * y)
    }
    for (let j = 0; j < sides; j++) {
      const a = k + 1 + j,
        b = k + 1 + ((j + 1) % sides)
      indices.push(k, sign === 1 ? a : b, sign === 1 ? b : a)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [id, values, size] of [
    ['position', p, 3],
    ['color', color, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(id, new T.Float32BufferAttribute(values, size))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export function blanketMaterial(cloth) {
  const fabric = new T.MeshStandardMaterial({
    map: cloth.map,
    normalMap: cloth.normalMap,
    normalScale: new T.Vector2(0.16, 0.16),
    vertexColors: true,
    roughness: 0.97,
  })
  fabric.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec4 bundled;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
   #include <begin_vertex>
   bundled=vec4(position,step(1.,uv.x));
   `,
      )
    shader.fragmentShader =
      'varying vec4 bundled;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
   #include <color_fragment>
   vec2 section=bundled.yz-vec2(.418,0.);
   float radius=length(section);
   float angle=atan(section.y,section.x+.00001);
   float closeUp=1.-smoothstep(1.8,6.,length(vViewPosition));
   if(bundled.w>.5){
     float fold=fract(8.*radius-angle/6.283185);
     float groove=1.-smoothstep(.0,.24,min(fold,1.-fold));
     diffuseColor.rgb*=.84+.34*radius-.51*groove*closeUp;
   }else{
     float offset=bundled.x+.004*sin(angle*3.);
     float tie=min(abs(offset+.276),abs(offset-.268));
     float edge=1.-smoothstep(.017,.022,tie);
     float thread=.4+.18*closeUp*sin(offset*630.);
     diffuseColor.rgb*=mix(1.,thread,edge);
     float hem=1.-smoothstep(.002,.008,abs(angle-1.12+.08*sin(7.*offset))*.21);
     diffuseColor.rgb*=1.-.42*hem;
   }
   `,
      )
  }
  return fabric
}

// Fit the long axis to the terrain at the two ends. Leave space between
// clay walls by shortening rolls in the narrowest shelters.
export function rollPlacement(hut, ground) {
  const { w, d, x, z, c, s, model, seed } = hut
  const offset = model === 7 ? 0 : -w * 0.22
  const front = model === 7 ? -d * 0.29 : -d * 0.47
  const cx = x + c * offset + s * front,
    cz = z - s * offset + c * front
  const length = model === 7 ? Math.min(0.76, w * 0.52 - 0.27) : w * 0.37
  const a = ground(cx - (c * length) / 2, cz + (s * length) / 2)
  const b = ground(cx + (c * length) / 2, cz - (s * length) / 2)
  return {
    x: cx,
    z: cz,
    y: (a + b) * 0.5 - 0.009,
    bank: Math.atan2(b - a, length),
    length: Math.hypot(length, b - a),
    thickness: 0.184 + seed * 0.087,
  }
}

// Set a pair of salvaged boards in the dry opening. The upper piece
// pivots on the lower one, including on a cross slope.
export function boardStack(hut, ground) {
  const { x, z, w, d, s, c, model, angle, tint } = hut
  const clay = model === 7
  const highSide = model === 2 || model === 5
  const u = clay ? 0 : (highSide || tint > 0.5 ? 1 : -1) * 0.184 * w
  const v = (clay ? -0.22 : -0.3) * d
  const px = x + c * u + s * v,
    pz = z - s * u + c * v
  const length = clay ? Math.min(0.5, 0.5 * w - 0.24) : Math.min(0.49, 0.274 * w)
  const width = 0.212 + 0.052 * tint
  const at = (i, j) => ground(px + c * length * i + s * width * j, pz - s * length * i + c * width * j)
  const a = at(-0.5, -0.5),
    b = at(0.5, -0.5),
    l = at(-0.5, 0.5),
    r = at(0.5, 0.5)
  const tilt = -Math.atan((l + r - a - b) / 2 / width)
  const bank = Math.atan(((b + r - a - l) * Math.cos(tilt)) / 2 / length)
  const center = new T.Vector3(px, (a + b + l + r) * 0.25 - 0.006, pz)
  const frame = new T.Quaternion().setFromEuler(new T.Euler(tilt, angle, bank, 'YXZ'))
  const normal = new T.Vector3(0, 1, 0).applyQuaternion(frame)
  const turn = (tint - 0.5) * 0.62
  const upper = new T.Euler().setFromQuaternion(
    frame.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), turn)),
    'YXZ',
  )
  return [
    {
      pos: center.clone().addScaledVector(normal, 0.021),
      w: length,
      d: width,
      h: 0.042,
      angle,
      tilt,
      bank,
    },
    {
      pos: center.addScaledVector(normal, 0.056),
      w: length * 0.68,
      d: width * 0.47,
      h: 0.028,
      angle: upper.y,
      tilt: upper.x,
      bank: upper.z,
    },
  ]
}
