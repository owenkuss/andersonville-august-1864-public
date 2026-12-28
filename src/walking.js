import { branch, clamp, height, streamLevel } from './world.js'

const actions = new Set(['KeyA', 'KeyD', 'KeyW', 'KeyS'])
export class Walking {
  constructor() {
    this.keys = new Set()
    this.reset()
  }
  reset() {
    this.clear()
    this.distance = 0
    this.bob = 0
  }
  clear() {
    this.keys.clear()
    this.last = null
    this.forward = this.side = 0
    this.vx = this.vz = 0
  }
  change(key, down, now, pos, world, audio, reduced) {
    if (!actions.has(key)) return false
    this.advance(now, pos, world, audio, reduced)
    if (down) this.keys.add(key)
    else this.keys.delete(key)
    return true
  }
  steer(side, forward, now, pos, world, audio, reduced) {
    this.advance(now, pos, world, audio, reduced)
    this.forward = forward
    this.side = side
  }
  advance(now, pos, world, audio, reduced) {
    // Integrate the exponential approach to target velocity analytically
    // so a press and release between display frames still moves the observer.
    const duration = clamp(now - (this.last ?? now), 0, 250) / 1000
    this.last = Math.max(now, this.last ?? now)
    if (reduced) this.bob = 0
    const idle = !this.keys.size && !this.forward && !this.side
    if (!duration || (idle && !this.bob && !this.vx && !this.vz)) return
    const axis = (a, b) => Number(this.keys.has(a)) - Number(this.keys.has(b))
    const forward = axis('KeyW', 'KeyS') + this.forward,
      side = axis('KeyD', 'KeyA') + this.side
    const c = Math.cos(pos.yaw),
      s = Math.sin(pos.yaw)
    const length = Math.max(1, Math.hypot(forward, side))
    const slices = Math.ceil(duration * 60),
      dt = duration / slices
    const blend = -Math.expm1(-dt * 15)
    for (let i = 0; i < slices; i++) {
      const x = pos.x,
        z = pos.z
      const mud = clamp((7 - Math.abs(z - branch(x))) / 5, 0, 1)
      const rate = (1.82 - 0.77 * mud) / length
      const tx = (side * c - forward * s) * rate,
        tz = (-forward * c - side * s) * rate
      const dx = (tx - this.vx) * blend,
        dz = (tz - this.vz) * blend
      world.walk(pos, tx * dt - dx / 15, tz * dt - dz / 15)
      this.vx += dx
      this.vz += dz
      const travel = Math.hypot(pos.x - x, pos.z - z)
      this.distance += travel
      if (this.distance >= 0.86) {
        this.distance -= 0.86
        audio.step(mud > 0.3 && height(pos.x, pos.z) - streamLevel(pos.x) < 0.083)
      }
      const target =
        travel > dt * 0.061 && !reduced ? 0.014 * Math.sin((this.distance * 2 * Math.PI) / 0.86) : 0
      this.bob += (target - this.bob) * blend
    }
    if (idle && Math.hypot(this.vx, this.vz) < 0.00001) this.vx = this.vz = 0
    if (Math.abs(this.bob) < 0.000001) this.bob = 0
  }
}
