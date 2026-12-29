import { LIMIT_X, LIMIT_Z } from './world.js'

// A recovery belongs to just the interrupted history entry. Copy primitive
// coordinates only. Never use a saved object directly as the movement state.
export function recoveryView(saved, world) {
  if (!saved || saved.version !== 1) return null
  const { x, z, pitch, yaw, time } = saved
  if (
    ![x, z, pitch, yaw, time].every(Number.isFinite) ||
    Math.abs(x) > LIMIT_X ||
    Math.abs(z) > LIMIT_Z ||
    Math.abs(pitch) > 1.38 ||
    Math.abs(yaw) > 1e6 ||
    time < 0 ||
    time > 1e7
  )
    return null
  if (world && (world.blocked(x, z) || world.occupied(x, z))) return null
  return { view: { x, z, pitch, yaw }, time }
}
