import { walkingDistance, walkCycle, travelAt, stepStrength, pivotLift, facingAt } from './pacing.js'
// Local skeletons in metres. +Z points forward, +Y up. The same joints are
// used on both sides of a mesh-detail transition and for shadow rendering.
// These are staging choices, never inferred from a name or a service record.
export const stances = ['idle', 'folded', 'holding', 'knees', 'braced', 'bowed', 'dish', 'mend']
export const FIRST_SEATED = stances.indexOf('knees')
export const lean = [0, 0.08, 0.13, 0.25, -0.24, 0.41, 0.22, 0.33]
// Reuse the stance index in persona.w. Repeating the same lean on every
// vertex would exhaust the WebGL attribute budget for instanced figures.
export const leanGLSL = `const float bodyLeans[${lean.length}] = float[${lean.length}](${lean.map((v) => v.toFixed(4)).join(',')});`

export function stanceFor(person) {
  if (person.tucked) return 3
  if (person.task === 'mend') return 7
  if (person.task === 'wash') return 6
  if (person.pose === 2) return 0
  const n = (person.phase * 13.57) % 1
  if (person.pose === 0) return n < 0.51 ? 0 : n < 0.78 ? 1 : 2
  if (n < 0.085 && !person.profile) return 6
  return n < 0.44 ? 3 : n < 0.72 ? 4 : 5
}

export function joints(stance, side) {
  const s = side,
    seated = stance >= FIRST_SEATED
  const hip = [s * 0.078, seated ? 0.117 : 0.862, 0]
  const shoulder = [s * 0.172, seated ? 0.598 : 1.343, -0.021 + 0.453 * lean[stance]]
  const knee = [s * 0.099, 0.495, 0.024],
    ankle = [s * 0.128, 0.092, -0.011]
  const relaxed = {
    elbow: [s * 0.219, 1.066, -0.041],
    wrist: [s * 0.205, 0.815, 0.047],
    hand: [0.04 * s, -0.94, 0.27],
  }
  let left = relaxed,
    right = relaxed
  switch (stances[stance]) {
    case 'folded':
      left = { elbow: [-0.209, 1.097, 0.135], wrist: [0.041, 1.136, 0.196], hand: [0.97, 0.18, -0.19] }
      right = { elbow: [0.21, 1.055, 0.125], wrist: [-0.05, 1.045, 0.143], hand: [-0.95, 0.18, -0.29] }
      ankle[2] += 0.086 * s
      knee[2] += 0.046 * s
      break
    case 'holding':
      left = { elbow: [-0.229, 1.067, 0.041], wrist: [-0.182, 0.824, 0.127], hand: [0.28, -0.95, 0.11] }
      right = { elbow: [0.19, 1.079, 0.144], wrist: [-0.064, 1.095, 0.151], hand: [-0.89, 0.01, -0.46] }
      ankle[0] *= 1.34
      break
    case 'knees':
      knee.splice(0, 3, s * 0.155, 0.391 + s * 0.038, 0.321)
      ankle.splice(0, 3, s * 0.176, 0.095, 0.64 - s * 0.054)
      left = { elbow: [-0.217, 0.411, 0.275], wrist: [-0.057, 0.413, 0.465], hand: [0.68, -0.66, 0.24] }
      right = { elbow: [0.226, 0.483, 0.326], wrist: [0.06, 0.418, 0.497], hand: [-0.69, -0.68, 0.21] }
      break
    case 'braced':
      knee.splice(0, 3, s * 0.16, s > 0 ? 0.215 : 0.396, s > 0 ? 0.408 : 0.316)
      ankle.splice(0, 3, s * 0.21, 0.095, s > 0 ? 0.822 : 0.604)
      left = { elbow: [-0.238, 0.379, 0.071], wrist: [-0.176, 0.489, 0.335], hand: [0.65, -0.17, 0.72] }
      right = {
        elbow: [0.227, 0.337, -0.232],
        wrist: [0.285, 0.055, -0.274],
        hand: [0.33, -0.39, -0.85],
      }
      break
    case 'bowed':
      knee.splice(0, 3, s * 0.159, s > 0 ? 0.441 : 0.318, s > 0 ? 0.28 : 0.371)
      ankle.splice(0, 3, s * 0.154, 0.095, s > 0 ? 0.536 : 0.732)
      left = { elbow: [-0.212, 0.4, 0.354], wrist: [-0.021, 0.322, 0.492], hand: [0.88, -0.34, -0.2] }
      right = { elbow: [0.182, 0.501, 0.353], wrist: [0.096, 0.72, 0.399], hand: [-0.46, 0.87, -0.21] }
      break
    case 'mend':
      knee.splice(0, 3, s * 0.221, 0.263, 0.374)
      ankle.splice(0, 3, s * 0.245, 0.095, 0.738 - s * 0.055)
      left = { elbow: [-0.214, 0.333, 0.257], wrist: [-0.119, 0.376, 0.48], hand: [0.76, 0.36, 0.51] }
      right = { elbow: [0.244, 0.356, 0.256], wrist: [0.117, 0.48, 0.46], hand: [-0.76, -0.38, 0.49] }
      break
    case 'dish':
      knee.splice(0, 3, s * 0.258, 0.256, 0.353)
      ankle.splice(0, 3, s * 0.215, 0.091, 0.77)
      left = { elbow: [-0.203, 0.334, 0.247], wrist: [-0.118, 0.322, 0.461], hand: [0.21, 0.19, 0.9] }
      right = { elbow: [0.203, 0.334, 0.247], wrist: [0.118, 0.322, 0.461], hand: [-0.21, 0.19, 0.9] }
      break
  }
  return { hip, knee, ankle, shoulder, ...(s < 0 ? left : right) }
}

// The path is 5 m from one turn to the next. Each full stride spans one
// metre. In the supporting half of the stride the sole stays fixed in space.
export function gaitAt(phase, seconds, out) {
  const wave = walkCycle(phase, seconds)
  const travel = travelAt(wave)
  const along = walkingDistance(wave, travel)
  const stride = along - Math.floor(along)
  const fade = stepStrength(travel)
  const angle = facingAt(wave)
  for (let side = 0; side < 2; side++) {
    const f = (stride + side * 0.5) % 1
    const t = Math.max(0, 2 * f - 1)
    const swing = t * t * (3 - 2 * t)
    out[side * 2] = fade * (f < 0.5 ? 0.25 - f : swing * 0.5 - 0.25)
    out[side * 2 + 1] = fade * 0.081 * Math.sin(t * Math.PI) + pivotLift(angle, side)
  }
  return out
}

// Store the centers of shoe soles and the supporting palm in body space.
const anchors = stances.map((_, stance) => [-1, 1].map((side) => joints(stance, side).ankle))
export function contactsAt(stance, phase, scale, angle, x, z, steps, out, left = angle, right = angle) {
  const width = 0.795 + ((phase * 8.63) % 1) * 0.195
  for (let i = 0; i < (stance === 4 ? 3 : 2); i++) {
    const hand = i === 2
    const heading = hand ? angle : i === 0 ? left : right
    const c = Math.cos(heading),
      s = Math.sin(heading)
    const ankle = anchors[stance][hand ? 1 : i]
    const u = (hand ? 0.312 : ankle[0]) * width * scale
    const v =
      (hand ? -0.34 * (0.915 + 0.086 * ((phase * 8.63) % 1)) : ankle[2] + 0.045 + steps[i * 2]) * scale
    out[2 * i] = x + c * u + s * v
    out[2 * i + 1] = z - s * u + c * v
  }
  return out
}

// Fit the palm to the local tangent in body coordinates.
export function palmGrade(ground, x, z, angle, scale, out) {
  const r = 0.059 * scale,
    c = Math.cos(angle) * r,
    s = Math.sin(angle) * r
  out[0] = (ground(x + c, z - s) - ground(x - c, z + s)) / (2 * r)
  out[1] = (ground(x + s, z + c) - ground(x - s, z - c)) / (2 * r)
  return out
}

// The stance is the walking skeleton. During a turn the entire foot
// rotates around the root. Fit the knee to the displaced ankle.
export function pivotAnkle(phase, side, twist) {
  const [x, , z] = anchors[0][side]
  const width = 0.795 + ((phase * 8.63) % 1) * 0.195
  return z * (Math.cos(twist) - 1) - x * width * Math.sin(twist)
}
// Solve hip, knee and ankle in the forward/vertical plane. Both feet
// share one pelvis. Heights are in unscaled body space, like joints().
const thigh = Math.hypot(0.862 - 0.495, 0.024)
const shin = Math.hypot(0.495 - 0.092, 0.035)
export function fitStride(step, leftGround, rightGround, knees) {
  const reach = thigh + shin - 0.0008
  let hip = 0.862
  for (let i = 0; i < 4; i += 2) {
    const z = step[i] - 0.011,
      heel = 0.092 + step[i + 1] + (i === 0 ? leftGround : rightGround)
    hip = Math.min(hip, heel + Math.sqrt(Math.max(0, reach * reach - z * z)))
  }
  for (let i = 0; i < 4; i += 2) {
    const z = step[i] - 0.011,
      dy = hip - 0.092 - step[i + 1] - (i === 0 ? leftGround : rightGround)
    const distance = Math.max(0.001, Math.hypot(z, dy))
    const along = (thigh * thigh - shin * shin + distance * distance) / (2 * distance)
    const flex = Math.sqrt(Math.max(0, thigh * thigh - along * along))
    knees[i] = hip + (z * flex - dy * along) / distance - 0.495
    knees[i + 1] = (z * along + dy * flex) / distance - 0.024
  }
  return hip - 0.862
}
// Slope under each sole, sampled from heel to toe in the direction of travel.
export function soleSlope(ground, x, z, angle, scale) {
  const dx = Math.sin(angle) * scale * 0.108,
    dz = Math.cos(angle) * scale * 0.108
  return Math.atan2(ground(x + dx, z + dz) - ground(x - dx, z - dz), 0.216 * scale)
}

// Pitch is applied after roll, so a unit of lateral rise also moves the
// sole back along the grade. Resolve both axes in the same tangent plane.
export function soleRoll(ground, x, z, angle, scale, pitch) {
  const dx = Math.cos(angle) * scale * 0.048,
    dz = -Math.sin(angle) * scale * 0.048
  const rise = ground(x + dx, z + dz) - ground(x - dx, z - dz)
  return Math.atan2(rise * Math.cos(pitch), 0.096 * scale)
}
