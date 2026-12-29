// Manual options retain their existing select indices. Auto starts on
// Balanced, tests complete windows and waits longer before scaling back up.
export const AUTO = 3
export class Quality {
  constructor(setting) {
    this.select(setting)
  }
  select(setting) {
    this.auto = setting === AUTO
    this.level = this.auto ? 1 : setting
    this.retryAfter = [7, 7]
    this.probing = 0
    this.restart()
  }
  restart() {
    this.fast = 0
    this.slow = 0
    this.frames = 0
    this.ms = 0
    this.warmup = 800
  }
  sample(dt) {
    if (!this.auto || !Number.isFinite(dt) || dt <= 0) return false
    // A suspended tab or shader compilation must not dominate the mean.
    if (this.warmup > 0) {
      this.warmup -= Math.min(dt, 100)
      return false
    }
    this.ms += Math.min(250, dt)
    this.frames++
    if (this.ms < 1000) return false
    const rate = (this.frames * 1000) / this.ms
    this.fast = rate >= 45 ? this.fast + 1 : 0
    this.slow = rate < 24 ? this.slow + 1 : 0
    this.ms = this.frames = 0
    // At the edge of a GPU's capacity the cheaper preset can run
    // quickly while the next one stalls. Back off only that transition
    // after an early reversal. Let a stable upgrade clear its penalty.
    if (this.slow >= 2 && this.level > -1) {
      if (this.probing) this.retryAfter[this.level] = Math.min(42, 2 * this.retryAfter[this.level])
      this.probing = 0
      this.level--
    } else {
      if (this.probing && --this.probing === 0) this.retryAfter[this.level] = 7
      if (this.level >= 1 || this.fast < this.retryAfter[this.level + 1]) return false
      this.level++
      this.probing = 5
    }
    this.restart()
    return true
  }
  get preset() {
    return Math.max(this.level, 0)
  }
  get label() {
    const value = ['Reduced', 'Low', 'Balanced', 'High'][this.level + 1]
    return this.auto ? 'Auto · ' + value : value
  }
  ratio(dpr, w, h) {
    const cap = [540, 720, 1080, 1536][this.level + 1]
    // A narrow high-density phone otherwise enlarges one scene pixel
    // across several display pixels. Keep Low and Reduced as fallbacks.
    const compact = Math.min(1, Math.max(0, (600 - Math.min(w, h)) / 180))
    const ceiling = [0.57, 0.75, 1 + 0.25 * compact, 1.5 + 0.5 * compact][this.level + 1]
    return Math.min(dpr, ceiling, cap / h, cap * Math.sqrt(16 / (9 * w * h)))
  }
}
