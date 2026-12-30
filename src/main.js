import { recoveryView, viewpointLink, readViewpoint } from './recovery.js'
import { Walking } from './walking.js'
import { tapAction, touchControls } from './touch.js'
import { KeyboardLook } from './keyboard.js'
import { plan, heading } from './plan.js'
import { updateLandmark } from './landmarks.js'
import { START, branch, clamp } from './world.js'
import { entryView } from './entry-view.js'
import { age, sources, present } from './identity.js'
import { Soundscape } from './audio.js'

const $ = (id) => document.getElementById(id)
const canvas = $('scene'),
  panel = $('panel'),
  body = $('walk'),
  audio = new Soundscape()
const requested = new URLSearchParams(location.search).get('near')
const person = present.find((p) => p.id === requested)
const lead = document.querySelector('.lead')
const ordinaryLead = lead.textContent
let viewpoint
// A link pasted into this tab can change the fragment without reloading.
// Update the next entrance only. Never move an observer mid-walk.
function syncEntrance() {
  viewpoint = person ? null : readViewpoint(location.hash)
  if (!person && !viewpoint) {
    lead.textContent = ordinaryLead
    return
  }
  lead.textContent = viewpoint
    ? 'Begin at a shared viewpoint in the reconstruction. Positions and appearances are approximate.'
    : 'Begin near ' +
      person.name +
      '. ' +
      (person.basis === 'entry' ? 'Dated entry. ' : 'Presence inferred. ') +
      'The position and appearance are reconstructed.'
  const usual = document.createElement('a')
  usual.textContent = 'Use the north slope entrance'
  usual.href = './'
  usual.id = 'standardEntry'
  lead.append(' ', usual)
  if (person)
    document.querySelector('.recordsLink').href =
      './records.html#profile=' + encodeURIComponent(person.id)
}
syncEntrance()
if (!person) window.addEventListener('hashchange', syncEntrance)
const enterLabel = $('enter').querySelector('span')
const defaultLabel = enterLabel.textContent
let saved = history.state?.walkRecovery
if (recoveryView(saved)) {
  enterLabel.textContent = 'Resume walk'
  $('status').textContent = 'Your position was saved after the graphics interruption.'
}
const pos = { ...START },
  walking = new Walking(),
  keyboard = new KeyboardLook()
let lossCount = 0
let sim,
  active = false,
  running = false,
  drag = false,
  focused,
  beganAt = 0,
  elapsed = 0
let last = 0,
  frames = 0,
  measure = 0,
  lookAt = 0,
  lockSeen = false,
  muted = false,
  view = ''
const fields = ['quality', 'sensitivity', 'turn', 'volume', 'bob', 'metrics']
let touch = false
const clearTouch = touchControls(
  $('pad'),
  canvas,
  () => touch && running,
  (x, z) => walking.steer(x, z, performance.now(), pos, sim.world, audio, reducedMotion()),
  rotate,
)
tapAction($('pauseTouch'), () => {
  if (running) show('paused')
})
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)')
const bob = $('bob')
function reducedMotion() {
  return bob.value === 'off' || (bob.value === 'device' && motionPreference.matches)
}
function refreshMotion() {
  bob.options[0].textContent = motionPreference.matches ? 'Device · Off' : 'Device · On'
  if (reducedMotion()) walking.bob = 0
}
motionPreference.addEventListener('change', refreshMotion)
try {
  const prefs = JSON.parse(localStorage.getItem('camp-settings')) || {}
  for (const key of fields)
    if (key in prefs) $(key)[$(key).type === 'checkbox' ? 'checked' : 'value'] = prefs[key]
  if ($('quality').selectedIndex < 0) $('quality').value = 'Auto'
  // Older previews saved the initial checkbox even without user input.
  // Keep a previously saved request for a steady camera.
  if (!Object.hasOwn(prefs, 'bob') && prefs.reduce === true) bob.value = 'off'
  if (bob.selectedIndex < 0) bob.value = 'device'
  muted = !!prefs.muted
} catch {}
refreshMotion()
function volume() {
  audio.gain(running && !muted ? +$('volume').value / 100 : 0)
  const off = muted || +$('volume').value === 0
  const level = $('volume').value + '%'
  $('volumeValue').textContent = off ? (level === '0%' ? 'Off' : 'Muted · ' + level) : level
  $('volume').setAttribute('aria-valuetext', off ? 'Muted, set to ' + level : level)
  const btn = document.querySelector('.mute')
  btn.title = off ? 'Enable audio' : 'Mute audio'
  btn.setAttribute('aria-label', btn.title)
  btn.querySelector('use').setAttribute('href', off ? '#silent' : '#sound')
}
function save() {
  volume()
  $('sensitivityValue').textContent = $('sensitivity').value
  $('turnValue').textContent = $('turn').value + '°/s'
  $('turn').setAttribute('aria-valuetext', $('turn').value + ' degrees per second')
  $('stats').hidden = !$('metrics').checked
  const prefs = { muted }
  for (const key of fields) prefs[key] = $(key).type === 'checkbox' ? $(key).checked : $(key).value
  try {
    localStorage.setItem('camp-settings', JSON.stringify(prefs))
  } catch {}
}
function mute() {
  if (+$('volume').value === 0) {
    $('volume').value = 45
    muted = false
  } else muted = !muted
  save()
}
for (const key of fields)
  $(key).oninput = () => {
    if (key === 'volume') muted = false
    if (key === 'bob') refreshMotion()
    if (key === 'quality' && sim) {
      sim.setQuality($('quality').selectedIndex)
      if (active && !running) sim.draw(pos, elapsed, walking.bob)
    }
    save()
  }
save()

async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    ;(active ? $('hint') : $('status')).textContent = 'Fullscreen unavailable. Try F11.'
  }
}
document.querySelectorAll('.fs').forEach((b) => (b.onclick = fullscreen))
document.querySelector('.mute').onclick = mute

function identify(p) {
  if (p === focused) return
  focused = p
  const tag = $('identity')
  tag.hidden = !p
  if (!p) return
  const profile = p.profile
  const title = document.createElement('h3'),
    summary = document.createElement('div'),
    details = document.createElement('small')
  title.textContent = profile?.name || 'Unidentified prisoner'
  if (profile)
    summary.textContent = [
      profile.rank,
      age(profile) && 'Age ' + age(profile),
      profile.regiment,
      profile.company && 'Co. ' + profile.company,
    ]
      .filter(Boolean)
      .join(' · ')
  details.textContent = profile
    ? (profile.basis === 'entry' ? 'Diary entry' : 'Presence inferred') +
      ' · Reconstructed appearance' +
      (touch ? '' : ' · E to inspect')
    : 'Reconstructed figure' + (touch ? '' : ' · E for details')
  tag.replaceChildren(title, summary, details)
  if (touch) {
    const open = document.createElement('button')
    open.textContent = 'Inspect'
    tapAction(open, () => {
      if (running && focused === p) inspect()
    })
    tag.append(open)
  }
}
function inspect() {
  const p = focused?.profile,
    record = $('record')
  record.replaceChildren()
  if (!p) {
    record.innerHTML =
      '<p>This figure represents someone among the thousands held here. No individual record has been assigned. Name, age, unit, capture and outcome are unknown.</p>'
  } else {
    const list = document.createElement('dl')
    for (const [label, value] of Object.entries({
      Age: age(p),
      Born: p.birth,
      Rank: p.rank,
      Regiment: p.regiment,
      Company: p.company,
      'State of service': p.state,
      Captured: p.capture,
      Location: p.location,
      Arrived: p.arrival,
      Departed: p.departure,
    })) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd')
      dt.textContent = label
      dd.textContent = value ?? 'Unknown'
      list.append(dt, dd)
    }
    record.append(list)
    for (const text of [
      p.outcome,
      (p.basis === 'entry' ? 'Dated entry. ' : 'Presence inferred. ') + p.note,
    ]) {
      const para = document.createElement('p')
      para.textContent = text
      record.append(para)
    }
    for (const id of p.sources) {
      const a = document.createElement('a')
      a.textContent = sources[id][0]
      a.href = sources[id][1]
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      record.append(a)
    }
  }
  const note = document.createElement('p')
  note.textContent =
    'Appearance, location and activity are reconstructed. No verified likeness is implied.'
  record.append(note)
  if (p) {
    const link = document.createElement('a')
    link.href = './records.html#profile=' + encodeURIComponent(p.id)
    link.textContent = 'Open biography in Prisoner records ↗'
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    record.append(link)
  }
  show('record', p?.name || 'Unidentified prisoner')
}
function stop() {
  running = false
  clearTouch()
  walking.clear()
  keyboard.clear()
  drag = false
  volume()
  if (document.pointerLockElement) document.exitPointerLock()
  lockSeen = false
}
for (const a of document.querySelectorAll('#evidence [data-source]'))
  a.href = sources[a.dataset.source][1]
function show(id, title) {
  stop()
  view = id
  for (const key of ['settings', 'help', 'paused', 'record', 'plan', 'evidence', 'unavailable'])
    $(key).hidden = key !== id
  if (id === 'plan') {
    $('viewLink').href = viewpointLink(pos, elapsed)
    plan($('plan').querySelector('svg'), pos, sim.world.wells)
    updateLandmark($('plan'), pos, sim.world.wells)
    const offset = pos.z - branch(pos.x)
    const creek =
      Math.abs(offset) < 0.5
        ? 'At the creek'
        : Math.round(Math.abs(offset)) + ' m ' + (offset < 0 ? 'north' : 'south') + ' of the creek'
    $('bearing').textContent = 'Facing ' + heading(pos.yaw) + '° from north · ' + creek
  }
  $('heading').textContent =
    title ||
    {
      settings: 'Settings',
      help: 'Controls',
      paused: 'Walk paused',
      plan: 'Stockade plan',
      evidence: 'Why August 17?',
      unavailable: 'The walk could not start',
    }[id]
  $('done').textContent = id === 'paused' || id === 'record' ? 'Resume walk' : active ? 'Back' : 'Done'
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  const initial = id === 'settings' ? $('quality') : id === 'paused' ? $('done') : $('heading')
  initial.focus({ preventScroll: true })
}
document.querySelectorAll('[data-show]').forEach((b) => (b.onclick = () => show(b.dataset.show)))
function closePanel() {
  if (active && ['settings', 'help', 'plan', 'evidence'].includes(view)) {
    const launcher = $('paused').querySelector('[data-show="' + view + '"]')
    show('paused')
    launcher?.focus()
    return
  }
  panel.close()
  if (active) resume()
}
$('closePanel').onclick = $('done').onclick = closePanel
panel.oncancel = (e) => {
  e.preventDefault()
  closePanel()
}
$('leave').onclick = () => {
  stop()
  panel.close()
  active = false
  body.hidden = true
  $('cover').hidden = false
  identify(null)
  $('enter').focus()
}
function hint(text) {
  $('hint').textContent = text
  clearTimeout(hint.timer)
  hint.timer = setTimeout(() => ($('hint').textContent = ''), 5400)
}
function resume() {
  active = running = true
  body.hidden = false
  $('cover').hidden = true
  canvas.focus()
  sim.resetTiming()
  last = measure = performance.now()
  frames = 0
  volume()
  if (touch) {
    hint(elapsed - beganAt < 1 ? 'Move with the circle · Swipe to look around' : '')
  } else {
    try {
      const request = canvas.requestPointerLock?.()
      request?.catch(() => {})
    } catch {}
    if (!document.pointerLockElement) hint('WASD to walk · Drag or use arrow keys to look · P to pause')
  }
  cancelAnimationFrame(frame.id)
  frame.id = requestAnimationFrame(frame)
}
$('enter').onclick = async (event) => {
  touch =
    event.pointerType === 'touch' ||
    event.pointerType === 'pen' ||
    matchMedia('(pointer: coarse)').matches
  $('touch').hidden = !touch
  body.classList.toggle('touch', touch)
  const enter = $('enter'),
    status = $('status')
  const generation = lossCount
  enter.disabled = true
  try {
    try {
      audio.start()?.catch(() => {})
    } catch {}
    if (!sim) {
      if (!canvas.getContext('webgl2', { powerPreference: 'high-performance', antialias: true })) {
        status.textContent = ''
        $('reason').textContent =
          'The walk requires WebGL 2. Try enabling graphics acceleration and restarting your browser.'
        show('unavailable')
        return
      }
      status.textContent = 'Loading materials…'
      const { createRenderer } = await import('./renderer.js')
      const quality = $('quality').selectedIndex
      sim = await createRenderer(canvas, quality, (text) => (status.textContent = text))
      if ($('quality').selectedIndex !== quality) sim.setQuality($('quality').selectedIndex)
    }
    status.textContent = 'Preparing the first view…'
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (generation !== lossCount || recovery.open) return
    const entry =
      recoveryView(saved, sim.world) ??
      recoveryView(viewpoint, sim.world) ??
      entryView(sim.world, person?.id)
    const start = entry?.view ?? START
    const time = entry?.time ?? 0
    sim.draw(start, time, 0)
    await new Promise((resolve) => requestAnimationFrame(resolve))
    if (generation !== lossCount || recovery.open) return
    $('stats').textContent = ''
    if (saved) {
      saved = null
      enterLabel.textContent = defaultLabel
      try {
        history.replaceState({ ...history.state, walkRecovery: null }, '')
      } catch {}
    }
    Object.assign(pos, start)
    elapsed = lookAt = beganAt = time
    walking.reset()
    status.textContent = ''
    if (!panel.open) {
      resume()
      if (viewpoint && !entry) hint('That viewpoint is no longer clear. Starting on the north slope.')
    } else {
      active = true
      body.hidden = false
      $('cover').hidden = true
      show('paused')
    }
  } catch (e) {
    if (recovery.open || generation !== lossCount) return
    console.warn(e)
    status.textContent = ''
    $('reason').textContent =
      'The scene could not load. Check your connection and try entering again. If this keeps happening, reload the page.'
    show('unavailable')
  } finally {
    enter.disabled = false
  }
}
function rotate(x, y) {
  const scale = +$('sensitivity').value * 0.000027
  pos.yaw -= x * scale
  pos.pitch = clamp(pos.pitch - y * scale, -1.38, 1.38)
}
canvas.onpointerdown = (e) => {
  if (running && e.pointerType === 'mouse') {
    canvas.setPointerCapture(e.pointerId)
    drag = true
  }
}
canvas.onpointerup = canvas.onpointercancel = (e) => {
  if (e.pointerType === 'mouse') drag = false
}
document.onmousemove = (e) => {
  if (running && (drag || document.pointerLockElement === canvas)) rotate(e.movementX, e.movementY)
}
document.onpointerlockchange = () => {
  if (document.pointerLockElement === canvas) {
    if (!running) {
      document.exitPointerLock()
      return
    }
    lockSeen = true
    if (elapsed - beganAt < 1) hint('WASD to walk · Mouse to look · E to inspect · Esc to pause')
    else hint('')
  } else if (lockSeen && running) show('paused')
}
window.onblur = () => {
  if (running) show('paused')
}
document.onvisibilitychange = () => {
  if (document.hidden && running) show('paused')
}
window.onkeydown = (e) => {
  if (recovery.open) return
  if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return
  if (e.code === 'KeyM') mute()
  if (e.code === 'KeyF') fullscreen()
  if (panel.open) {
    if (e.code === 'KeyP' && view === 'paused') closePanel()
    return
  }
  if (!running) return
  if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault()
    show('paused')
    return
  }
  if (e.code === 'KeyE' && focused) {
    inspect()
    return
  }
  if (keyboard.change(e.code, true, pos, performance.now(), +$('turn').value)) {
    e.preventDefault()
    return
  }
  if (walking.change(e.code, true, performance.now(), pos, sim.world, audio, reducedMotion()))
    e.preventDefault()
}
window.onkeyup = (e) => {
  if (running) walking.change(e.code, false, performance.now(), pos, sim.world, audio, reducedMotion())
  if (running) keyboard.change(e.code, false, pos, performance.now(), +$('turn').value)
}
function frame(now) {
  if (!running) return
  sim.frameTime(now - last)
  const dt = clamp((now - last) / 1000, 0, 0.25)
  last = now
  elapsed += dt
  keyboard.advance(pos, performance.now(), +$('turn').value)
  walking.advance(performance.now(), pos, sim.world, audio, reducedMotion())
  sim.draw(pos, elapsed, walking.bob)
  if (elapsed >= lookAt) {
    identify(sim.focus())
    audio.update(pos, sim.world, elapsed)
    lookAt = elapsed + 0.066
  }
  frames++
  if (now - measure >= 1000) {
    const { visible, width, height, quality } = sim.stats()
    $('stats').textContent =
      Math.round((frames * 1000) / (now - measure)) +
      ' fps · ' +
      width +
      ' × ' +
      height +
      ' · ' +
      visible +
      ' near models · ' +
      quality
    frames = 0
    measure = now
  }
  frame.id = requestAnimationFrame(frame)
}
// Keep the CPU scene, camera and open record while Three rebuilds GPU state.
// A restored event fires before Three's own listener has finished.
const recovery = $('recovery')
recovery.oncancel = (e) => e.preventDefault()
$('reloadWalk').onclick = () => {
  if (active) {
    try {
      history.replaceState({ ...history.state, walkRecovery: { ...pos, time: elapsed, version: 1 } }, '')
    } catch {
      $('recoveryText').textContent =
        'This browser could not save the position. Reloading will start a new walk.'
      $('reloadWalk').onclick = () => location.reload()
      return
    }
  }
  location.reload()
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lossCount++
  stop()
  cancelAnimationFrame(frame.id)
  $('recoveryText').textContent = active
    ? 'The walk is paused. Wait for graphics to return, or reload to resume from this position.'
    : 'Waiting for graphics to return. Reload to try again.'
  if (!recovery.open) recovery.showModal()
})
canvas.addEventListener('webglcontextrestored', () => {
  const current = lossCount
  requestAnimationFrame(() => {
    if (current !== lossCount) return
    try {
      if (sim) {
        sim.resize()
        if (active) sim.draw(pos, elapsed, walking.bob)
      }
      recovery.close()
      if (active && !panel.open) show('paused')
      if (!active) $('status').textContent = 'Graphics restored. Enter to start the walk.'
    } catch (error) {
      console.error(error)
      $('recoveryText').textContent = 'Graphics could not be restored. Reload and try Low in Settings.'
    }
  })
})
window.addEventListener('resize', () => {
  if (!sim || recovery.open) return
  if (touch && running) {
    clearTouch()
    walking.clear()
  }
  sim.resize()
  if (active && !running) sim.draw(pos, elapsed, walking.bob)
})
