import { height, EYE, poseAt } from './world.js'
import { stanceFor, lean } from './postures.js'

// A viewing position on the open lane. Neither the observer nor the
// prisoner is assigned a documented historical location.
export function entryView(world, id) {
  if (!id) return null
  const p = world.people.find((person) => person.profile?.id === id)
  if (!p) return null
  // At the centre of the lane walker 35 now passes inside the camera
  // fade. Step back far enough to put his opaque torso in the ray.
  // Keep the observer clear of the shoes projecting into the lane.
  const approaches = {
    'lull-hc': [-103.8, p.z],
    'chadwick-ra': [-104, -3],
    'ransom-jl': [-104, 16],
    'rowe-wb': [-104.45, 16.55],
    'sanders-ep': [-103.6, 19.5],
    'williams-ct': [-103.8, p.z],
    'kellogg-aa': [poseAt(world.people[35], 2.56, {}).x - 0.64, p.z],
  }
  const [x, z] = approaches[id] ?? [-104, p.z]
  // Aim at the leaned ribcage from the walking lane.
  const chest = 1.245 - (p.pose === 1 ? 0.745 : 0)
  const offset = (1.245 - 0.89) * lean[stanceFor(p)] * p.scale
  const dx = x - p.x - Math.sin(p.angle) * offset,
    dz = z - p.z - Math.cos(p.angle) * offset
  const pitch = Math.atan2(p.y + chest * p.scale - height(x, z) - EYE, Math.hypot(dx, dz))
  if (world.blocked(x, z) || world.occupied(x, z)) return null
  const view = { x, z, yaw: Math.atan2(dx, dz), pitch }

  // The crossing walker clears this one seat three seconds later.
  return { view, time: id === 'kellogg-aa' ? 5.56 : 2.56 }
}
