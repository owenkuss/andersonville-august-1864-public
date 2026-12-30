import { LIMIT_X, LIMIT_Z } from './world.js'

// View links use a versioned fragment. Keep full precision near collision
// boundaries and serialize only the observer state, never browser settings.
export function viewpointLink({ x, z, yaw, pitch }, time) {
  return './#view=' + [1, x, z, yaw, pitch, time].join(',')
}
export function readViewpoint(hash) {
  if (!hash.startsWith('#view=') || hash.length > 180) return null
  const values = hash.slice(6).split(',')
  if (
    values.length !== 6 ||
    values[0] !== '1' ||
    !values.every((v) => /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v))
  )
    return null
  const [version, x, z, yaw, pitch, time] = values.map(Number)
  const record = { version, x, z, yaw, pitch, time }
  return recoveryView(record) ? record : null
}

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
