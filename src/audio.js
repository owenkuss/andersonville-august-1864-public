import { plantedSince } from './pacing.js'
import { branch, poseAt } from './world.js'
// Listener right is (cos(yaw), -sin(yaw)) in the horizontal plane.
// A finite source radius keeps pans continuous while passing through a source.
export function panAt(yaw, dx, dz, radius = 1) {
  return (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / Math.hypot(dx, dz, radius)
}
export function localSound(pos, world, time, previous = time) {
  const groups = Array.from({ length: 4 }, () => ({ x: 0, z: 0, mass: 0 }))
  const current = {}
  let step = null,
    motion = null,
    closest = 7
  world.grid.near(pos.x, pos.z, 15, (p) => {
    // Don't invent individual actions or speech for named profiles.
    if (p.profile) return
    poseAt(p, time, current)
    const x = current.x - pos.x,
      z = current.z - pos.z
    const d = Math.hypot(x, z)
    if (d >= 12) return
    const source = groups[p.id % 4]
    const weight = ((p.peer !== undefined ? 1.35 : 1) * (1 - d / 12) ** 2) / (1 + 0.23 * d * d)
    source.mass += weight
    source.x += weight * x
    source.z += weight * z
    if (
      p.pose === 2 &&
      d < 6 &&
      d > 0.36 &&
      d < (step?.distance ?? Infinity) &&
      plantedSince(p.phase, previous, time)
    ) {
      const barefoot = (p.phase * 17.481) % 1 < 0.265
      step = {
        pan: panAt(pos.yaw, x, z, 0.7),
        distance: d,
        level: (barefoot ? 0.28 : 0.46) * (1 - d / 6) ** 2,
        barefoot,
      }
    }
    if ((p.task || p.pose === 2) && d < closest) {
      closest = d
      motion = { pan: panAt(pos.yaw, x, z), distance: d, wash: p.task === 'wash' }
    }
  })
  const delta = branch(pos.x) - pos.z
  const slope = branch(pos.x + 0.5) - branch(pos.x - 0.5)
  const perpendicular = delta / (1 + slope * slope)
  return {
    motion,
    step,
    water: {
      pan: panAt(pos.yaw, -slope * perpendicular, perpendicular, 3),
      gain: 0.31 / (1 + Math.abs(delta) * 0.32),
    },
    crowd: groups.map((g) => ({
      pan: panAt(pos.yaw, g.x, g.z, 1.2 + g.mass) * 0.84,
      gain: 0.08 + 0.17 * (1 - Math.exp(-g.mass)),
    })),
  }
}

// All sources are synthesized after a user gesture. No recordings or words.
export class Soundscape {
  start(context) {
    if (this.ctx) return this.ctx.resume()
    const c = (this.ctx = context ?? new AudioContext())
    const output = (this.output = c.createGain())
    output.gain.value = 0
    output.connect(c.destination)
    const noise = (this.noise = c.createBuffer(1, 8 * c.sampleRate, c.sampleRate))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    function bed(freq, gain, pan, rate, q, source = noise) {
      const loop = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        level = c.createGain()
      const panner = c.createStereoPanner(),
        pulse = c.createOscillator(),
        depth = c.createGain()
      loop.buffer = source
      loop.loop = true
      filter.type = 'bandpass'
      filter.frequency.value = freq
      filter.Q.value = q
      level.gain.value = gain
      depth.gain.value = gain * 0.38
      pulse.frequency.value = rate
      pulse.connect(depth).connect(level.gain)
      panner.pan.value = pan
      loop.connect(filter).connect(level).connect(panner).connect(output)
      pulse.start()
      loop.start(0, Math.random() * 7)
      return { level, panner, depth }
    }
    bed(310, 0.31, -0.14, 0.12, 0.73)
    bed(1320, 0.044, 0.28, 0.075, 1)
    this.water = bed(2640, 0.034, 0, 0.47, 1.8)
    this.crowd = []
    // Overlapping voiced harmonics with uneven envelopes give a distant murmur.
    for (let i = 0; i < 4; i++) {
      const buffer = c.createBuffer(1, 8 * 16000, 16000),
        samples = buffer.getChannelData(0)
      for (let k = 0; k < 68; k++) {
        const at = Math.floor(Math.random() * 117000),
          len = 2100 + Math.floor(Math.random() * 7800)
        const f = ((88 + Math.random() * 88) * 2 * Math.PI) / 16000
        for (let j = 0; j < len; j++) {
          const u = j / len,
            a = j * f * (1 + 0.025 * Math.sin(7 * u))
          samples[at + j] +=
            0.12 *
            Math.sin(Math.PI * u) ** 2 *
            (Math.sin(a) + 0.61 * Math.sin(a * 2) + 0.36 * Math.sin(a * 4) + 0.2 * Math.sin(a * 7))
        }
      }
      this.crowd.push(bed(470 + i * 36, 0.23, 0, 0.29 + i * 0.1, 0.8, buffer))
    }
    this.nextMotion = 0
    this.foot = 1
    if (!c.startRendering) return c.resume()
  }
  gain(value, at = this.ctx?.currentTime) {
    if (this.ctx) this.output.gain.setTargetAtTime(value, at, 0.045)
  }
  update(pos, world, time) {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    const mix = localSound(pos, world, time, this.lastTime)
    this.lastTime = time
    if (mix.step) this.step(false, mix.step)
    function track(bed, source) {
      bed.level.gain.setTargetAtTime(source.gain, now, 0.16)
      bed.depth.gain.setTargetAtTime(source.gain * 0.24, now, 0.16)
      bed.panner.pan.setTargetAtTime(source.pan, now, 0.105)
    }
    track(this.water, mix.water)
    this.crowd.forEach((bed, i) => track(bed, mix.crowd[i]))
    if (mix.motion && now >= this.nextMotion) {
      this.rustle(mix.motion)
      this.nextMotion = now + 1.7 + Math.random() * 2.6
    }
  }
  rustle({ pan, distance, wash }) {
    const c = this.ctx
    const source = c.createBufferSource(),
      band = c.createBiquadFilter(),
      gain = c.createGain(),
      stereo = c.createStereoPanner()
    const now = c.currentTime
    source.buffer = this.noise
    source.playbackRate.value = 0.85 + Math.random() * 0.3
    band.type = 'bandpass'
    band.frequency.setValueAtTime(wash ? 1950 : 1020, now)
    band.frequency.exponentialRampToValueAtTime(wash ? 620 : 410, now + 0.27)
    band.Q.value = 1.1
    const peak = (wash ? 0.19 : 0.12) / (1 + 0.27 * distance)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.055)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35)
    stereo.pan.value = pan
    source.connect(band).connect(gain).connect(stereo).connect(this.output)
    source.start(now, Math.random() * 6, 0.45)
  }
  step(wet, nearby = null) {
    if (!this.ctx) return
    const c = this.ctx,
      now = c.currentTime
    const foot = c.createStereoPanner()
    if (!nearby) this.foot *= -1
    foot.pan.value = nearby ? nearby.pan : this.foot * 0.115
    foot.connect(this.output)
    for (const f of [138, wet ? 670 : nearby?.barefoot ? 930 : 1770, wet ? 2400 : 0]) {
      if (!f) continue
      const s = c.createBufferSource(),
        g = c.createGain(),
        filter = c.createBiquadFilter()
      s.buffer = this.noise
      filter.type = 'lowpass'
      filter.frequency.value = f * (0.89 + Math.random() * 0.22)
      g.gain.setValueAtTime(0.001, now)
      g.gain.exponentialRampToValueAtTime(
        (f === 138 ? 1.42 : f === 2400 ? 0.065 : 0.15) * (nearby?.level ?? 1),
        now + (f === 2400 ? 0.067 : 0.018),
      )
      g.gain.exponentialRampToValueAtTime(0.001, now + (wet ? 0.32 : 0.2))
      s.connect(filter).connect(g).connect(foot)
      s.start(now, Math.random() * 6, 0.36)
    }
  }
}
