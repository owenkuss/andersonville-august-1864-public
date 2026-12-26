import { stanceFor, contactsAt } from './postures.js'
import { halfPath } from './pacing.js'

// Approximate the lower legs with three circles along each shin and shoe.
// A braced seat also needs clear space behind it for the supporting hand.
// Solve in the ground plane only, while staging the static population.
const still = [0, 0, 0, 0]
const steps = [
  0.29,
  -0.29,
  0.57,
  -0.57,
  0.91,
  -0.91,
  1.27,
  -1.27,
  1.66,
  -1.66,
  2.13,
  -2.13,
  2.66,
  -2.66,
  Math.PI,
]
function project(p, angle, points) {
  contactsAt(stanceFor(p), p.phase, p.scale, angle, p.x, p.z, still, points)
  if (points.length === 14) {
    points[12] = points[4]
    points[13] = points[5]
  }
  for (let j = 0; j < 4; j += 2) {
    const dx = points[j] - p.x,
      dz = points[j + 1] - p.z
    points[j + 4] = p.x + dx * 0.72
    points[j + 5] = p.z + dz * 0.72
    points[j + 8] = p.x + dx * 0.5
    points[j + 9] = p.z + dz * 0.5
    points[j] += 0.06 * p.scale * Math.sin(angle)
    points[j + 1] += 0.06 * p.scale * Math.cos(angle)
  }
}

// A continuous capsule keeps the camera from wedging between a knee
// and a shoe. Work in body coordinates with the same anchors as the rig.
const local = new Float64Array(6)
export function touchesSeat(p, x, z, contact) {
  const stance = stanceFor(p)
  contactsAt(stance, p.phase, 1, 0, 0, 0, still, local)
  const c = Math.cos(p.angle),
    s = Math.sin(p.angle)
  const u = ((x - p.x) * c - (z - p.z) * s) / p.scale
  const v = ((x - p.x) * s + (z - p.z) * c) / p.scale
  const end = Math.max(local[1], local[3]) - 0.045
  const front = Math.min(end, Math.max(0.06, v))
  const legs = u * u + (v - front) ** 2 < 0.345 ** 2
  if (!legs && !(stance === 4 && (u - local[4]) ** 2 + (v - local[5]) ** 2 < 0.19 ** 2)) return false
  if (contact) {
    const across = legs ? u : u - local[4],
      along = v - (legs ? front : local[5])
    contact.x = across * c + along * s
    contact.z = along * c - across * s
  }
  return true
}

function pathDistance2(x, z, path) {
  return (x - path.x) ** 2 + Math.max(0, Math.abs(z - path.z) - halfPath) ** 2
}
function crosses(leg, path) {
  for (let i = 0; i < leg.length; i += 2)
    if (pathDistance2(leg[i], leg[i + 1], path) < 0.32 ** 2) return true
  return false
}
// Index the few walkers once, rather than expanding the search radius for
// every seat. Keep home coordinates stable for the placement and render grids.
function reservePaths(people, spacing, footprints, blocked) {
  for (const w of people) {
    if (w.pose !== 2) continue
    const path = { x: w.x, z: w.z }
    const neighbors = []
    spacing.near(w.x, w.z, halfPath + 2, (q) => {
      if (q.pose !== 2 && pathDistance2(q.x, q.z, path) < 2 ** 2) neighbors.push(q)
    })
    const fixed = neighbors.filter((q) => q.profile && q.pose === 1)
    const clips = () => fixed.some((q) => crosses(footprints[q.id].legs, path))
    if (clips()) {
      for (const offset of [0.16, -0.16, 0.28, -0.28]) {
        path.x = w.x + offset
        if (clips() || neighbors.some((q) => pathDistance2(q.x, q.z, path) < 0.5 ** 2)) continue
        let clear = true
        for (let dz = -halfPath; dz <= halfPath; dz += 0.25)
          if (blocked(path.x, w.z + dz, 0.31)) {
            clear = false
            break
          }
        if (clear) {
          w.pathX = path.x
          break
        }
      }
      path.x = w.pathX ?? w.x
    }
    for (const q of neighbors) {
      if (q.pose === 1) (footprints[q.id].paths ??= []).push(path)
    }
  }
}

function conflict(leg, near, blocked, paths) {
  if (paths?.some((path) => crosses(leg, path))) return true
  // The other bodies and shelter roofs do not rotate with this seat.
  for (let i = 0; i < leg.length; i += 2) {
    const x = leg[i],
      z = leg[i + 1]
    if ((i < 4 || i >= 8) && blocked(x, z, i === 12 ? 0.115 : 0.135)) return true
    for (const q of near) {
      if ((q.x - x) ** 2 + (q.z - z) ** 2 < 0.305 ** 2) return true
      if (!q.legs) continue
      for (let j = 0; j < q.legs.length; j += 2) {
        const clearance = i === 12 || j === 12 ? 0.17 : 0.185
        if ((q.legs[j] - x) ** 2 + (q.legs[j + 1] - z) ** 2 < clearance ** 2) return true
      }
    }
  }
  return false
}

// Only the few remaining crowded seats need a one-degree search. Defer
// it until all neighbors have had the chance to settle in the first pass.
const fineSteps = Array.from(
  { length: 359 },
  (_, j) => ((j % 2 ? -1 : 1) * (1 + (j >> 1)) * Math.PI) / 180,
)
export function fitSeating(people, spacing, blocked) {
  const seats = [],
    footprints = []
  for (const p of people) {
    const record = { x: p.x, z: p.z, legs: null }
    footprints[p.id] = record
    if (p.pose !== 1) continue
    const legs = new Float64Array(stanceFor(p) === 4 ? 14 : 12)
    project(p, p.angle, legs)
    record.legs = legs
    seats.push(p)
  }
  reservePaths(people, spacing, footprints, blocked)
  let changed = 0,
    unresolved = 0
  const near = [],
    legsOnly = new Float64Array(12),
    braced = new Float64Array(14)
  function adjust(p, angles) {
    const candidate = footprints[p.id].legs.length === 14 ? braced : legsOnly
    near.length = 0
    spacing.near(p.x, p.z, 2.35, (q) => {
      if (q !== p && q.pose !== 2 && (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < 2.35 ** 2)
        near.push(footprints[q.id])
    })
    const { legs, paths } = footprints[p.id]
    if (!conflict(legs, near, blocked, paths)) return true
    if (!p.profile)
      for (const step of angles) {
        if (p.task === 'wash' && Math.abs(step) > 0.91) break
        project(p, p.angle + step, candidate)
        if (conflict(candidate, near, blocked, paths)) continue
        p.angle += step
        footprints[p.id].legs.set(candidate)
        changed++
        return true
      }
    return false
  }
  const retry = seats.filter((p) => !adjust(p, steps))
  for (const p of retry) {
    if (adjust(p, fineSteps)) continue
    // Some narrow gaps cannot fit both the rear hand and the extended
    // foot. Test a knees-up pose before committing any alternate staging.
    if (!p.profile && stanceFor(p) === 4) {
      const compact = { ...p, tucked: true }
      const step = [0, ...fineSteps].find((offset) => {
        project(compact, p.angle + offset, legsOnly)
        return !conflict(legsOnly, near, blocked, footprints[p.id].paths)
      })
      if (step !== undefined) {
        p.tucked = true
        p.angle += step
        footprints[p.id].legs = legsOnly.slice()
        changed++
        continue
      }
    }
    unresolved++
  }
  return { changed, unresolved }
}
