import { stances, joints } from './postures.js'

// A patch runs along the bend of the knee. The bisector keeps its axes
// continuous across the separately modeled thigh, kneecap and shin.
export function kneeFrame(stance, side) {
  const { hip, knee, ankle } = joints(stance, side)
  const up = (a, b) => {
    const y = a[1] - b[1],
      z = a[2] - b[2],
      length = Math.hypot(y, z)
    return [y / length, z / length]
  }
  const a = up(hip, knee),
    b = up(knee, ankle)
  const y = a[0] + b[0],
    z = a[1] + b[1],
    length = Math.hypot(y, z)
  return { knee, along: [y / length, z / length] }
}

// These are bind-pose coordinates. They travel with the vertex through
// the gait and slope transforms without an extra instanced attribute.
const frames = stances.flatMap((_, i) => [-1, 1].map((s) => kneeFrame(i, s)))
function table(key, n) {
  const values = frames.map((f) => 'vec' + n + '(' + f[key].map((v) => v.toFixed(6)).join(',') + ')')
  return (
    'const vec' +
    n +
    ' ' +
    key +
    'Table[' +
    frames.length +
    ']=vec' +
    n +
    '[' +
    frames.length +
    '](' +
    values.join(',') +
    ');'
  )
}
export const trousersGLSL = table('knee', 3) + '\n' + table('along', 2)
