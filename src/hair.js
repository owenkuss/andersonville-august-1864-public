import { MathUtils } from 'three'

// Hair follows the head joint. The shell closes at the crown. Close figures
// also have tapered, swept locks that cross its lower edge at different heights.
export function scalp(detail, drop, lean, { pos, parts, radial, colors, index }) {
  const tau = 2 * Math.PI
  const ringSize = detail === 2 ? 54 : 14
  const rings = detail === 2 ? [0, 0.045, 0.1, 0.26, 0.48, 0.68, 0.84, 1] : [0, 0.2, 0.6, 1]
  function vertex(theta, t, thickness, tint, loose = 0, edgeSide = 0) {
    const f = Math.cos(theta),
      side = Math.sin(theta)
    const front = MathUtils.smoothstep(f, 0.54, 0.96)
    const edge = -0.96 + 0.49 * (1 + f) + 0.35 * front + 0.055 * Math.sin(theta * 4 + 0.38)
    const wave = 0.063 * Math.cos(10 * theta + t * 5) + 0.046 * Math.sin(17 * theta - 3 * t)
    const angle = (edge + wave) * (1 - t) + Math.PI * 0.5 * t
    const radius = Math.cos(angle) * (thickness + wave * 0.37 + 0.023 * Math.cos(theta * 7 + 7 * t))
    const x = 0.086 * radius * side + 0.008 * t * t
    const y =
      1.624 + 0.108 * Math.sin(angle) + 0.004 * Math.sin(theta * 6 - 2 * t) * Math.sin(Math.PI * t)
    const z = 0.022 + 0.113 * radius * f
    pos.push(x, y - drop, z + lean * (y - 0.89))
    parts.push(4, 2)
    radial.push(t, loose, edgeSide)
    const value = tint * (0.72 + 0.32 * t) * (1 + wave * 1.56)
    colors.push(value, value, value)
  }
  for (let j = 0; j < rings.length; j++) {
    const t = rings[j],
      base = pos.length / 3
    for (let i = 0; i < ringSize; i++) {
      const theta = (tau * i) / ringSize
      vertex(theta, t, j === 0 ? 0.88 : 1.025, 0.95)
      if (j) {
        const u = base + i,
          v = base + ((i + 1) % ringSize)
        index.push(u - ringSize, v - ringSize, u, v - ringSize, v, u)
      }
    }
  }
  if (detail !== 2) return
  for (let i = 0; i < ringSize; i++) {
    const theta = (tau * (i + 0.3 * Math.sin(i * 15))) / ringSize
    const length = 0.04 + 0.055 * Math.cos(i * 23) ** 2
    const curve = 0.08 + 0.09 * Math.sin(i * 3.31)
    const tint = 0.88 + 0.48 * Math.sin(i * 21.2) ** 2
    const w = 0.041 + 0.043 * Math.cos(i * 2.3) ** 2
    // Build up from the tapered tip. Roots are recessed under the shell.
    for (let j = 0; j <= 5; j++) {
      const t = j / 5
      const sweep = theta + curve * Math.sin(t * 4.2) + 0.16 * (t - 0.4)
      const width = w * (0.025 + 0.975 * Math.sin(2.65 * t) ** 1.3)
      const lift = j === 5 ? 0.94 : 1.045 + 0.074 * Math.sin(3.2 * t)
      const h = -length * (1 - t) + 0.64 * t
      const u = pos.length / 3
      vertex(sweep - width, h, lift, tint, 1 - t, -1)
      vertex(sweep + width, h, lift + 0.008, tint * 0.88, 1 - t, 1)
      if (j) index.push(u - 2, u - 1, u, u - 1, u + 1, u)
    }
  }
}
