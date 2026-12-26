import * as T from 'three'
import { spring, X, LINE, height } from './world.js'

// A small emergence beyond the west deadline. Place no later spring house
// or completed trough here. Cloth, tin, sizes and the arrangement are inferred.
export function addSpring(scene, m, b, ground, time) {
  const { x, z, level: y } = spring
  const { add, pole } = b
  const pool = new T.PlaneGeometry(2.56, 2.56, 32, 32).rotateX(-Math.PI / 2)
  const pos = pool.attributes.position,
    color = []
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i),
      dz = pos.getZ(i)
    const depth = y - ground(x + dx, z + dz)
    const v = T.MathUtils.smoothstep(depth, 0, 0.135)
    color.push(0.26 - 0.18 * v, 0.17 - 0.082 * v, 0.088 + 0.006 * v)
  }
  pool.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const clear = new T.MeshStandardMaterial({ roughness: 0.19, vertexColors: true })
  clear.onBeforeCompile = (shader) => {
    shader.uniforms.flowTime = time
    shader.vertexShader =
      'varying vec2 basin;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbasin=position.xz;',
      )
    shader.fragmentShader =
      'varying vec2 basin; uniform float flowTime;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     if(length(basin)>1.1)discard;
     float r=length(basin+vec2(.15,.09));
     float wave=sin(58.*r-flowTime*4.+sin(22.*basin.x)*.28);
     float slope=clamp(dot(normal,normalize(vViewPosition))+.045*wave,0.,1.);
     float reflection=.1+.65*pow(1.-slope,3.);
     outgoingLight=mix(outgoingLight,vec3(.39,.48,.54),reflection)+.085*pow(max(wave,0.),9.)*exp(-r*2.);
     #include <opaque_fragment>
   `,
      )
  }
  const water = new T.Mesh(pool, clear)
  water.position.set(x, y, z)
  water.receiveShadow = true
  scene.add(water)
  const rock = new T.DodecahedronGeometry(0.5, 0)
  for (let i = 0; i < 29; i++) {
    const a = i * 2.4,
      r = 0.57 + 0.27 * Math.sin(17 * i) ** 2
    const xx = x + Math.cos(a) * r,
      zz = z + Math.sin(a) * r
    const w = 0.066 + 0.15 * Math.cos(i * 4) ** 4
    add(
      m.plain,
      rock,
      xx,
      ground(xx, zz),
      zz,
      w * 1.18,
      w * 0.52,
      w,
      i % 2 ? 0x755237 : 0x5d4932,
      a,
      0.13,
    )
  }
  const tin = new T.MeshStandardMaterial({
    color: 0xb6afa1,
    roughness: 0.38,
    metalness: 0.37,
    side: T.DoubleSide,
  })
  const cup = new T.CylinderGeometry(0.5, 0.46, 1, 16, 1, true)
  add(tin, cup, x, y + 0.065, z, 0.159, 0.157, 0.159, 0xffffff)
  add(m.plain, pole, x, y + 0.056, z, 0.144, 0.006, 0.144, 0x544633)
  const wire = new T.TorusGeometry(0.083, 0.004, 4, 20, Math.PI)
  add(tin, wire, x, y + 0.127, z, 1, 1, 1, 0xffffff, Math.PI / 2)
  const cross = -X + LINE - x
  const bottom = y + 0.217
  const rise = (height(-X + LINE, z) + 0.88 - bottom) / cross
  const length = cross + 0.36
  add(
    m.wood,
    pole,
    x + length / 2,
    bottom + (length * rise) / 2,
    z,
    0.041,
    length * Math.hypot(1, rise) + 0.09,
    0.037,
    0xa98a5f,
    0,
    0,
    Math.atan(rise) - Math.PI / 2,
  )
  for (const offset of [0.027, 0.055, 0.08])
    add(
      m.plain,
      pole,
      x + offset,
      bottom + offset * rise,
      z,
      0.05,
      0.014,
      0.05,
      0x71593c,
      0,
      0,
      Math.atan(rise) - Math.PI / 2,
    )
}
