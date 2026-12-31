// Seconds in the simulation clock. Each transition starts and ends at
// rest, with longer pauses for shifts of weight than for changes of gaze.
function blend(t) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * u * (u * (u * 6 - 15) + 10)
}
function sample(phase, beat) {
  // Deterministic for any time, even after leaving and re-entering a cell.
  let x = ((phase * 1e7) | 0) ^ Math.imul(beat, 0x9e3779b1)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
function hold(phase, time, period, duration) {
  const beat = Math.floor(time / period)
  const from = sample(phase, beat)
  return from + (sample(phase, beat + 1) - from) * blend((time - beat * period) / duration)
}
export function restAt(person, seconds, out, restingPitch = 0) {
  const phase = person.phase
  const t = seconds + phase * 47
  const transfer = hold(phase, t, 6.5 + 4.5 * sample(phase, 103), 2.45)
  const lean = hold(phase + 1, t + 5, 9 + 5 * sample(phase, 107), 3.2)
  const glance = hold(phase + 2, t, 3.1 + 3.4 * sample(phase, 109), 1.11)
  const lowered = hold(phase + 3, t + 3, 4.6 + 3.7 * sample(phase, 113), 1.68)
  out[0] = 0.096 * (transfer - 0.5)
  out[1] = 0.061 * lean
  out[2] = (glance - 0.5) * (person.peer == null ? 0.85 : 0.32)
  out[3] = restingPitch + lowered * lowered * 0.235
  if (person.peerTurn != null) {
    // Independent intervals of attention, evaluated from the scene clock
    // so neither visibility nor the observer's path affects a pair.
    const interval = 3.7 + 2.1 * sample(phase, 123)
    const beat = Math.floor(t / interval)
    const start = Number(sample(phase + 6, beat) > 0.51)
    const end = Number(sample(phase + 6, beat + 1) > 0.51)
    const focus = start + (end - start) * blend((t - beat * interval) / 1.36)
    out[2] += (person.peerTurn - out[2]) * focus
    out[3] += (person.peerPitch - out[3]) * focus
  }
  return out
}

// Keep a supported head close to the hand, and give someone holding
// a dish a lower line of sight. Idle glances pause for different spans
// and do not depend on the observer or the number of frames rendered.
export function seatedLook(phase, seconds, stance, out) {
  const t = seconds + phase * 43
  const turn = hold(phase + 4, t, 5 + 5 * sample(phase, 141), 1.48) - 0.5
  const drop = hold(phase + 5, t + 1.73, 6 + 7 * sample(phase, 143), 2.32)
  out[0] = out[1] = 0
  out[2] = turn * (stance === 5 ? 0.109 : stance === 6 ? 0.33 : 0.74)
  out[3] =
    stance === 5
      ? 0.39 + 0.073 * drop
      : stance === 6
        ? 0.37 + 0.35 * drop
        : stance === 4
          ? 0.054 + 0.29 * drop
          : 0.21 + 0.28 * drop
  return out
}

// Head turns lead the shoulders. Dwell between glances instead of
// sweeping continuously through the rail. All angles are in radians.
export function watchAt(phase, seconds, out) {
  const t = seconds + phase * 37
  const interval = 4.8 + 3.4 * sample(phase, 98)
  const yaw = hold(phase, t, interval, 1.4) - 0.5
  const follow = hold(phase, t - 0.27, interval, 1.95) - 0.5
  out[0] = 0.55 * follow
  out[1] = 0.18 + 0.22 * hold(phase + 1, t + 2, 5.55, 1.85)
  out[2] = 1.38 * yaw
  out[3] = 0
  return out
}

// Standing figures reuse the four stride channels. Both materials must
// displace the hips by the same amount at the detail boundary.
export const balanceGLSL = `
vec3 atRest(vec3 p,float height,vec4 state){
  float support=smoothstep(.16,.86,height);
  float upper=max(0.,height-.86);
  p.x+=state.x*(support-.63*upper);
  p.y-=support*(.004+state.y*.077+.036*state.x*p.x);
  p.z+=upper*state.y;
  return p;
}
vec3 watchPost(vec3 p,float height,float shoulders){
  float turn=shoulders*smoothstep(.8,1.36,height);
  p.xz=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p.xz;
  return p;
}`
