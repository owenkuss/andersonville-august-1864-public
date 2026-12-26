// Walking paths occupy five metres. Keep distance, facing and the step
// cycle in phase for the near mesh, the distant figure and the sound source.
export const halfPath = 2.5
function smooth(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export function pace(phase) {
  return 0.392 + 0.069 * Math.sin(phase * 6.19)
}
export function walkCycle(phase, time) {
  return phase + time * pace(phase)
}
export function travelAt(wave) {
  const s = Math.sin(wave),
    a = Math.abs(s)
  // Approach a complete stop at each end before changing direction.
  return halfPath * Math.sign(s) * (a + (1 - a) * smooth(0.58, 0.942, a))
}
export function facingAt(wave) {
  return Math.PI * (1 - smooth(-0.27, 0.27, Math.cos(wave)))
}
export function stepStrength(travel) {
  return smooth(0, 0.27, halfPath - Math.abs(travel))
}
// Four alternating steps. While one foot travels the other keeps a
// fixed heading in the camp. The return turn traverses the same arc in reverse.
export function pivotHeading(angle, side) {
  if (angle <= 0 || angle >= Math.PI) return angle
  const t = (4 * angle) / Math.PI
  const middle = side === 1 ? 1.5 : 2.5
  const start = 1 - side
  return (
    (Math.PI / 4) *
    (middle * smooth(start, start + 1, t) + (4 - middle) * smooth(start + 2, start + 3, t))
  )
}
export function pivotLift(angle, side) {
  if (angle <= 0 || angle >= Math.PI) return 0
  const t = (4 * angle) / Math.PI
  return Math.floor(t) % 2 === side ? 0 : 0.047 * Math.sin(Math.PI * t) ** 2
}

export const walkingDistance = (wave, travel) => (Math.cos(wave) >= 0 ? travel : 2 * halfPath - travel)

// A foot takes the load each half metre. Ignore pauses, turning steps and
// long gaps in rendering instead of playing old contacts all at once.
export function plantedSince(phase, previous, time) {
  if (!(time > previous) || time - previous > 0.25) return false
  const wave = walkCycle(phase, time),
    travel = travelAt(wave)
  if (Math.abs(travel) > 2.29) return false
  const before = walkCycle(phase, previous)
  return (
    Math.floor(2 * walkingDistance(wave, travel)) !==
    Math.floor(2 * walkingDistance(before, travelAt(before)))
  )
}
