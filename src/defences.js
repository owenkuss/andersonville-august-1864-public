import * as T from 'three'
import { FT, X, Z, height, random } from './world.js'

// A partial middle stockade, visible only from inside. The extents of
// individual runs on August 17 are unknown. Leave the corners, stream and
// west gate approaches open. N2b in HISTORICAL_SOURCES.md discusses the dates.
const runs = [
  [0, -190, -97, 56],
  [0, 172, 225, 57],
  [1, -153, -69, 59],
  [1, 120, 184, 59],
  [2, -86, -19, 54],
  [3, -85, 41, 60],
]
export function middleSections() {
  const rand = random(186420)
  return runs.map(([side, start, end, distance]) => {
    const poles = []
    const alongZ = side < 2
    const sign = side % 2 ? 1 : -1
    for (let u = start; u < end;) {
      const diameter = 0.24 + 0.115 * rand()
      const edge = sign * ((alongZ ? X : Z) + distance + 0.044 * (rand() - 0.5))
      const x = alongZ ? edge : u,
        z = alongZ ? u : edge
      const base = height(x, z) - 0.38
      poles.push({
        x,
        z,
        base,
        diameter,
        high: 12 * FT + 0.32 * (rand() - 0.5),
        tone: 0.73 + 0.53 * rand(),
      })
      u += diameter * 0.84
    }
    return poles
  })
}

export function addMiddleStockade(scene, wood, runs = middleSections()) {
  const section = new T.CylinderGeometry(0.475, 0.5, 1, 6)
  const uv = section.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 0.74)
  const item = new T.Object3D()
  const tint = new T.Color()
  for (const poles of runs) {
    // One batch per run so the opposite hillside can be culled. The lower
    // half metre overlaps the coarser, interpolated exterior surface.
    const mesh = new T.InstancedMesh(section, wood, poles.length)
    poles.forEach(({ x, z, base, diameter, high, tone }, i) => {
      item.position.set(x, base + (high - 0.52) * 0.5, z)
      item.scale.set(diameter, high + 0.52, diameter)
      item.rotation.y = i * 0.91
      item.updateMatrix()
      mesh.setMatrixAt(i, item.matrix)
      mesh.setColorAt(i, tint.setRGB(tone, tone * 0.96, tone * 0.91))
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
}
