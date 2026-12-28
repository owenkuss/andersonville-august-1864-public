import * as T from 'three'

// A small, soft patch under each close foot. A coarse baked mark cannot
// follow a lifted heel. Sample the same terrain triangles as the pose solver.
export const contactRadius = 8
const across = 3,
  along = 5,
  points = across * along,
  triangles = (across - 1) * (along - 1) * 2
export function soleContacts(scene, ground, limit = 640) {
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array(limit * points * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(limit * points * 2), 2)
  const shade = new T.BufferAttribute(new Float32Array(limit * points), 1)
  const index = []
  for (let n = 0; n < limit; n++)
    for (let j = 0; j < along; j++)
      for (let i = 0; i < across; i++) {
        const k = n * points + j * across + i
        uv.setXY(k, i - 1, j * 0.5 - 1)
        if (i && j) index.push(k - across - 1, k - 1, k - across, k - across, k - 1, k)
      }
  geo.setIndex(index)
  geo.setAttribute('position', p.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('contact', shade.setUsage(T.DynamicDrawUsage))
  geo.setAttribute('uv', uv)
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `attribute float contact; varying vec3 footprint;
  void main(){footprint=vec3(uv,contact);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    fragmentShader: `varying vec3 footprint;
  void main(){
   float d=length(footprint.xy*vec2(1.,1.13)-vec2(.0,clamp(footprint.y,-.12,.12)));
   float soft=1.-smoothstep(.16,1.,d);
   gl_FragColor=vec4(0.,0.,0.,footprint.z*soft);
  }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  scene.add(mesh)
  let count = 0
  geo.setDrawRange(0, 0)
  function patch(x, z, angle, width, length, opacity, distance) {
    if (count >= limit || distance >= contactRadius) return
    const amount = opacity * (1 - T.MathUtils.smoothstep(distance, 4.5, contactRadius))
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let i = 0; i < points; i++) {
      const k = count * points + i
      const u = uv.getX(k) * width,
        v = uv.getY(k) * length
      const px = x + c * u + s * v,
        pz = z - s * u + c * v
      p.setXYZ(k, px, ground(px, pz) + 0.0015, pz)
      shade.setX(k, amount)
    }
    count++
  }
  function add(x, z, angle, scale, lift, distance) {
    const opacity = 0.69 * (1 - 0.84 * T.MathUtils.smoothstep(lift, 0.003, 0.08))
    patch(x, z, angle, (0.132 + lift * 0.69) * scale, (0.229 + lift * 0.64) * scale, opacity, distance)
  }
  function seated(x, z, angle, scale, distance, palm) {
    patch(x, z, angle, 0.285 * scale, 0.266 * scale, 0.71, distance)
    if (palm) patch(palm[4], palm[5], angle - 0.38, 0.092 * scale, 0.144 * scale, 0.59, distance)
  }
  function flush() {
    geo.setDrawRange(0, count * triangles * 3)
    mesh.visible = count > 0
    if (count)
      for (const a of [p, shade]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * points * a.itemSize)
        a.needsUpdate = true
      }
    count = 0
  }
  return { add, seated, flush }
}
