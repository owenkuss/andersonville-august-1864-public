const turns = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ShiftLeft', 'ShiftRight'])

// Integrate before every change as well as on animation frames. Two key
// events can arrive between frames on a heavily loaded machine.
export class KeyboardLook {
  constructor() {
    this.keys = new Set()
    this.clear()
  }
  clear() {
    this.keys.clear()
    this.last = null
  }
  advance(pos, now, degrees) {
    const dt = this.last === null ? 0 : Math.max(0, Math.min(250, now - this.last))
    this.last = Math.max(this.last ?? now, now)
    if (!dt || !this.keys.size) return
    const axis = (a, b) => Number(this.keys.has(a)) - Number(this.keys.has(b))
    const fine = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
    const step = (((degrees * Math.PI) / 180) * (fine ? 0.22 : 1) * dt) / 1000
    pos.yaw += axis('ArrowLeft', 'ArrowRight') * step
    pos.pitch = Math.max(-1.38, Math.min(1.38, pos.pitch + axis('ArrowUp', 'ArrowDown') * step))
  }
  change(code, down, pos, now, degrees) {
    if (!turns.has(code)) return false
    this.advance(pos, now, degrees)
    if (down) this.keys.add(code)
    else this.keys.delete(code)
    return true
  }
}
