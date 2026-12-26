import * as T from 'three'
import { branch, PATHS, random, streamLevel } from './world.js'

export function stumps() {
  const rand = random(186408)
  const list = []
  for (let i = 0; i < 32; i++) {
    const x = (rand() - 0.5) * 88
    if (PATHS.some((lane) => Math.abs(x - lane) < 2)) continue
    const z = branch(x) + (rand() > 0.5 ? 1 : -1) * (1.55 + rand() * 1.14)
    if (list.some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) continue
    list.push({
      x,
      z,
      diameter: 0.18 + rand() * 0.28,
      h: 0.11 + rand() ** 2 * 0.29,
      angle: rand() * 6.28,
    })
  }
  return list
}
export function addStumps(b, m, ground) {
  const rand = random(1217)
  const wood = new T.CylinderGeometry(0.39, 0.54, 1, 11, 3)
  const p = wood.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i))
    const scale = 1 + 0.11 * Math.sin(a * 4) + 0.052 * Math.cos(a * 3)
    const end = p.getY(i) > 0.4 ? 0.18 * Math.sin(a * 4.1) + 0.071 * Math.cos(a * 7) : 0
    p.setXYZ(i, p.getX(i) * scale, p.getY(i) + end, p.getZ(i) * scale)
  }
  wood.computeVertexNormals()
  for (const { x, z, h, angle, diameter: d } of stumps()) {
    const y = Math.max(ground(x, z), streamLevel(x) - 0.04)
    b.add(m.wood, wood, x, y + h * 0.5 - 0.1, z, d, h + 0.2, d * 0.92, 0x7a6042, angle, 0.11)
    for (let j = 0; j < 5; j++) {
      const a = j * 1.256 + angle + rand() * 0.66
      const l = d * (0.64 + 0.4 * rand())
      b.add(
        m.wood,
        b.pole,
        x + Math.sin(a) * l * 0.62,
        y + 0.006,
        z + Math.cos(a) * l * 0.62,
        d * 0.27,
        l,
        d * 0.28,
        0x624b37,
        a,
        1.99,
      )
    }
  }
}
