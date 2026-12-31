import { fitSeating, touchesSeat } from './seating.js'
import { walkCycle, travelAt, facingAt } from './pacing.js'
import { arrangeActivity } from './activity.js'
import { present } from './identity.js'

export const FT = 0.3048,
  X = (779 * FT) / 2,
  Z = (1620 * FT) / 2,
  LINE = 19 * FT,
  WALL = 15 * FT
export const LIMIT_X = X - LINE - 0.3,
  LIMIT_Z = Z - LINE - 0.3
export const GATES = [12, 154],
  EYE = 1.62,
  TOTAL = 32500
export const START = { x: -104, z: -4, yaw: Math.PI, pitch: -0.085 }
export const PATHS = [START.x, -42, 16, 79]
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
export const streamLevel = (x) => 0.018 - 0.008 * x
export const branch = (x) => 76 + Math.sin(x * 0.049) * 2.4 + Math.sin(x * 0.14) * 0.45
// Tracy estimates a five to six foot channel, spreading near the centre.
// Reconstruct an irregular central wet patch without assuming a surveyed area.
export const marsh = (x) => Math.exp(-((x / 36) ** 2))

// Small washouts on opposite banks are independent. Sample a continuous
// field along each side so the surface stays stable between mesh samples.
const bankRandom = random(186416)
const bankNoise = Float32Array.from({ length: 1024 }, () => bankRandom() * 2 - 1)
function bankField(t) {
  const i = Math.floor(t),
    f = t - i
  const a = bankNoise[i & 1023],
    b = bankNoise[(i + 1) & 1023]
  return a + (b - a) * f * f * (3 - 2 * f)
}
export function bankMargin(x, side) {
  const basin = marsh(x)
  const along = x + side * 141
  const wash = 0.56 * bankField(along / 2.38) + 0.44 * bankField(along / 0.78)
  return (
    0.835 +
    0.057 * Math.cos(x * 0.73) +
    0.022 * Math.sin(x * 1.47) +
    basin * (0.68 + 0.39 * Math.sin(x * 0.27)) +
    wash * (0.31 + 0.24 * basin)
  )
}
export function height(x, z) {
  const delta = z - branch(x),
    d = Math.abs(delta),
    bank = clamp((d - 1.6) / 6, 0, 1)
  const rise = Math.max(0, d - 10)
  const rough =
    0.37 * Math.sin(x * 0.043 + z * 0.022) +
    0.18 * Math.sin(z * 0.134 - x * 0.063) +
    0.059 * Math.sin(z * 0.59) * Math.cos(x * 0.42) +
    0.027 * Math.sin(x * 1.34 + z * 0.83)
  const silt =
    (0.074 * Math.sin(x * 1.35 + z * 0.85) +
      0.051 * Math.cos(z * 2.2 - x * 0.77) +
      0.057 * Math.cos(x * 0.36)) *
    clamp(1 - d / 14, 0, 1)
  const valley =
    -x * 0.008 +
    silt +
    bank * (0.26 + rough * clamp(d / 38, 0, 1)) +
    rise * (z > 76 ? 0.111 : 0.083) * (1 - 0.00095 * rise)
  if (d >= 5.5) return valley
  const basin = marsh(x)
  const margin = bankMargin(x, delta < 0 ? -1 : 1)
  const cut = d - margin
  const floor = -0.146
  const gradient = 0.256 + 0.051 * bankField(x * 0.47 + Math.sign(delta) * 42)
  const shore = clamp(cut * gradient, floor, 0.089)
  // Bring the banks together on a common, continuous channel floor.
  const blend = clamp(d / 0.39, 0, 1)
  const bed = floor + (shore - floor) * blend * blend * (3 - 2 * blend) + silt * (0.105 + basin * 0.24)
  const bankHeight = streamLevel(x) + bed
  const w = clamp((d - 1.1) / 4.4, 0, 1)
  return bankHeight + (valley - bankHeight) * w * w * (3 - 2 * w)
}

const springX = -X + 4.18,
  springZ = branch(springX) - 17
export const spring = { x: springX, z: springZ, level: height(springX, springZ) - 0.035 }
export function springRadius(x, z) {
  const dx = x - springX,
    dz = z - springZ
  return Math.hypot(dx + Math.sin(8 * dz) * 0.055, dz * 1.17)
}
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export class Cells {
  constructor(size) {
    this.size = size
    this.cells = new Map()
  }
  key(i, j) {
    return i * 4096 + j
  }
  put(o) {
    const k = this.key(Math.floor(o.x / this.size), Math.floor(o.z / this.size))
    if (!this.cells.has(k)) this.cells.set(k, [])
    this.cells.get(k).push(o)
  }
  near(x, z, r, visit) {
    const s = this.size
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++)
      for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) {
        const list = this.cells.get(this.key(i, j))
        if (list) for (const o of list) if (visit(o)) return true
      }
    return false
  }
}

export function inside(o, x, z, pad = 0) {
  const dx = x - o.x,
    dz = z - o.z
  return Math.abs(dx * o.c - dz * o.s) < o.w / 2 + pad && Math.abs(dx * o.s + dz * o.c) < o.d / 2 + pad
}

const headings = [18, -18, 36, -36, 54, -54, 72, -72, 90, -90].map((degrees) => {
  const radians = (degrees * Math.PI) / 180
  return [Math.cos(radians), Math.sin(radians), Math.max(0.45, Math.cos(radians))]
})

export function makeWorld(count = TOTAL) {
  const rng = random(18640817),
    range = (a, b) => a + rng() * (b - a)
  const huts = [],
    obstacles = new Cells(5),
    people = [],
    grid = new Cells(8),
    spacing = new Cells(1)
  function addHut(x, z, angle, w, d, h, model) {
    const o = {
      x,
      z,
      y: height(x, z),
      angle,
      c: Math.cos(angle),
      s: Math.sin(angle),
      w,
      d,
      h,
      model,
      tint: rng(),
      seed: rng(),
    }
    if (model === 7 && o.seed < 0.48) {
      o.dug = true
      o.model = 2
      o.h *= 0.79
    }
    huts.push(o)
    obstacles.put(o)
  }
  function blocked(x, z, pad = 0.23) {
    return (
      Math.abs(x) > LIMIT_X ||
      Math.abs(z) > LIMIT_Z ||
      obstacles.near(x, z, 3, (o) => inside(o, x, z, pad))
    )
  }
  // Leave irregular passageways between groups and along both gate approaches.

  for (let z0 = -236; z0 < 238; z0 += 3.76) {
    for (let x0 = -109; x0 < 110; x0 += 3.73) {
      const x = x0 + range(-0.59, 0.59) + 0.72 * Math.sin(z0 * 0.18)
      const z = z0 + range(-0.53, 0.53) + 0.8 * Math.sin(x0 * 0.146)
      if (
        Math.abs(z - branch(x)) < range(11, 21) ||
        PATHS.some((p) => Math.abs(x - p) < 3) ||
        GATES.some((g) => Math.abs(z - g) < 3.2 && x < 19) ||
        (Math.abs(z + 4) < 3 && x < -94) ||
        rng() < 0.18 + 0.12 * Math.sin(x * 0.17) * Math.cos(z * 0.17)
      )
        continue
      let angle = range(-0.45, 0.45) + (rng() < 0.48 ? Math.PI / 2 : 0) + Math.floor(rng() * 2) * Math.PI
      const w = range(1.32, 2.27),
        d = range(1.54, 2.47)
      if (obstacles.near(x, z, 3.6, (o) => Math.hypot(x - o.x, z - o.z) < 2.87)) continue
      addHut(x, z, angle, w, d, range(0.83, 1.57), Math.floor(range(0, z < -65 ? 8 : 7)))
    }
  }

  function place(x, z, pose, angle, profile = null) {
    const p = {
      id: people.length,
      x,
      z,
      y: height(x, z),
      angle,
      scale: range(0.914, 1.048),
      pose,
      phase: rng() * 6.283,
      variant: Math.floor(rng() * 32),
      profile,
    }
    people.push(p)
    grid.put(p)
    spacing.put(p)
  }
  // Staging positions are illustrative and deliberately reproducible.
  const anchors = new Map([
    ['chadwick-ra', [-104.52, -0.45, 0, 0.28]],
    ['kellogg-rh', [-103, 6, 1, 3.8]],
    ['gibson-sj', [-105, 10, 0, 1.99]],
    ['ransom-jl', [-103.3, 17, 1, 3.53]],
    ['rowe-wb', [-104.36, 17.72, 1, 2.12]],
    ['sanders-ep', [-102.71, 18.34, 1, 4.4]],
  ])
  for (const [id, a] of anchors) place(...a, present.find((p) => p.id === id) ?? null)
  // Walking corridors clear of shelters. Motion stays within 2.5m of the home cell.
  for (const lane of PATHS)
    for (let z = -228; z < 230; z += range(6.4, 10.3)) {
      if (Math.abs(z - 76) < 9 || (lane === START.x && Math.abs(z - 6) < 19)) continue
      place(lane + range(-0.42, 0.42), z, 2, 0)
    }
  let attempts = 0
  while (people.length < count && attempts++ < count * 18) {
    const x = range(-LIMIT_X + 0.6, LIMIT_X - 0.6),
      z = range(-LIMIT_Z + 0.6, LIMIT_Z - 0.6)
    const delta = Math.abs(z - branch(x))
    if (
      delta < 3.35 ||
      (delta < 13 && rng() < 0.82) ||
      (x > 42 && delta < 8) ||
      PATHS.some((p) => Math.abs(x - p) < 0.92) ||
      (Math.abs(x - START.x) < 1.9 && Math.abs(z - START.z) < 5.7) ||
      blocked(x, z, 0.26) ||
      spacing.near(x, z, 0.86, (p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 0.73)
    )
      continue
    place(x, z, rng() < (delta < 10 ? 0.81 : 0.54) ? 1 : 0, range(0, 6.283), null)
  }
  // Assign newly reviewed names to already-generated slots, keeping the same
  // seed, pose and spatial indices for everyone else.
  // Spread the additional witnesses down the same accessible lane.
  // IDs refer to existing anonymous seats in this placement seed.
  const seats = new Map([
    ['mcelroy-j', 9912],
    ['hall-t', 6514],
    ['harman-ha', 10557],
    ['lull-hc', 7500],
    ['smith-ce', 27460],
    ['belcher-os', 5374],
    ['clancy-j', 8995],
    ['brown-jd', 4087],
    ['fairbanks-ob', 15959],
    ['terrell-hb', 17904],
    ['kennell-a', 26279],
    ['kellogg-aa', 17940],
    ['williams-ct', 16490],
    ['shatzel-ah', 2991],
    ['chapin-cb', 22398],
    ['goss-wl', 20603],
    ['crouse-w', 484],
    ['pond-ls', 8233],
    ['smith-s', 13568],
    ['horne-th', 1575],
    ['bradley-p', 12088],
    ['conway-g', 13330],
    ['gray-gw', 9995],
    ['corbett-b', 15943],
    ['way-tn', 25514],
    ['marshall-je', 27881],
    ['walker-jb', 14349],
    ['snee-hr', 17137],
    ['riker-sm', 18384],
    ['alden-je', 19186],
    ['guscetti-f', 20748],
    ['fechtner-gw', 28192],
    ['harris-ms', 8330],
    ['roth-f', 14643],
    ['hille-fw', 11210],
  ])
  for (const p of present) {
    if (anchors.has(p.id)) continue
    const person = people[seats.get(p.id)]
    if (!person || person.pose !== 1 || person.profile) throw Error('Missing available seat for ' + p.id)
    // Stage seat 4087 facing the lane. Its generated heading put a shoe
    // against the torso of the neighboring seated figure.
    if (p.id === 'brown-jd') person.angle = Math.PI / 2
    // Keep the rotation this seat received from the anonymous clearance pass.
    if (p.id === 'shatzel-ah') person.angle -= 0.55
    person.profile = p
  }
  // Preserve the anonymous figure at the former Hawkins slot. His work
  // outside the enclosure leaves his location on August 17 uncertain.
  for (const p of people) {
    if (!p.profile && (p.id === 31395 || p.id % 491 === 0)) p.variant = 33
  }
  if (people.length !== count) throw Error('Unable to place requested population')
  const wells = []
  for (const [x, z] of [
    [-65, -130],
    [11, -176],
    [52, -103],
    [92, -204],
    [-88, -168],
  ]) {
    for (let step = 0; step < 14; step++) {
      const z1 = z + step
      if (
        blocked(x, z1, 0.9) ||
        spacing.near(x, z1, 1.1, (p) => (p.x - x) ** 2 + (p.z - z1) ** 2 < 1.21)
      )
        continue
      wells.push([x, z1])
      obstacles.put({ x, z: z1, w: 1.42, d: 1.42, c: 1, s: 0, y: height(x, z1), h: 0.22, model: -1 })
      break
    }
  }
  for (let x = 47; x < 109; x += 2.2) {
    const z = branch(x) + 4.85
    obstacles.put({ x, z, w: 2.25, d: 1.13, c: 1, s: 0, y: height(x, z), h: 0.47, model: -1 })
  }
  arrangeActivity(people, spacing, branch, blocked)
  const seating = fitSeating(people, spacing, blocked)
  // A moving observer skirts stationary bodies. Walking figures keep their
  // own path and timing even if the observer stops in their way.
  function occupied(x, z, contact) {
    // The longest seated projection reaches about one metre from its origin.
    return spacing.near(x, z, 1.25, (p) => {
      if (p.pose === 2) return false
      const d2 = (p.x - x) ** 2 + (p.z - z) ** 2
      if (p.pose === 1) return d2 < 1.25 ** 2 && touchesSeat(p, x, z, contact)
      if (d2 >= (0.418 * p.scale) ** 2) return false
      if (contact) {
        contact.x = x - p.x
        contact.z = z - p.z
      }
      return true
    })
  }
  const contact = { x: 0, z: 0 }
  function walk(pos, dx, dz) {
    const count = Math.ceil(Math.hypot(dx, dz) / 0.08)
    if (!count) return
    const sx = dx / count,
      sz = dz / count
    const clear = (x, z) => !blocked(x, z) && !occupied(x, z)
    for (let i = 0; i < count; i++) {
      if (blocked(pos.x + sx, pos.z + sz)) {
        if (clear(pos.x + sx, pos.z)) pos.x += sx
        if (clear(pos.x, pos.z + sz)) pos.z += sz
        continue
      }
      if (!occupied(pos.x + sx, pos.z + sz, contact)) {
        pos.x += sx
        pos.z += sz
        continue
      }
      let moved = false
      // Prefer the tangent pointing away from contact. Always trying the
      // same side first can cause oscillation along a nearly flat shin.
      const side = sx * contact.z - sz * contact.x < 0 ? -1 : 1
      for (const [c, turn, speed] of headings) {
        const s = turn * side
        const x = pos.x + speed * (sx * c - sz * s),
          z = pos.z + speed * (sz * c + sx * s)
        if (!clear(x, z)) continue
        pos.x = x
        pos.z = z
        moved = true
        break
      }
      if (!moved) return
    }
  }
  function move(pos, dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15))
    for (let i = 0; i < n; i++) {
      if (!blocked(pos.x + dx / n, pos.z)) pos.x += dx / n
      if (!blocked(pos.x, pos.z + dz / n)) pos.z += dz / n
    }
  }
  return { people, huts, blocked, move, walk, occupied, grid, obstacles, wells, seating }
}

export function poseAt(p, t, out) {
  out.x = p.x
  out.z = p.z
  out.angle = p.angle
  out.y = p.y
  if (p.pose === 2) {
    const wave = walkCycle(p.phase, t)
    out.x = p.pathX ?? p.x
    out.z += travelAt(wave)
    out.angle = facingAt(wave)
    out.y = height(out.x, out.z)
  }
  return out
}
