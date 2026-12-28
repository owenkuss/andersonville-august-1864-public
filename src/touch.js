// The axes share the keyboard movement integrator, including its collision,
// retreat, terrain, footstep and reduced-motion behavior.
export function padVector(x, y, radius) {
  const distance = Math.hypot(x, y)
  const fraction = Math.min(1, distance / radius)
  const speed = Math.max(0, (fraction - 0.13) / 0.87)
  const scale = distance ? speed / distance : 0
  return { side: x * scale, forward: -y * scale }
}

// A swipe can suppress Chrome's next synthesized click. Honor a short tap
// directly, while retaining click for a keyboard or assistive input.
export function tapAction(button, action) {
  let start
  button.ontouchstart = (event) => {
    start = event.changedTouches[0]
  }
  button.ontouchcancel = () => {
    start = null
  }
  button.ontouchend = (event) => {
    // Keep the synthetic click from landing on the newly opened dialog.
    if (event.cancelable) event.preventDefault()
    const end = event.changedTouches[0]
    if (!start || end.identifier !== start.identifier) return
    const distance = Math.hypot(end.clientX - start.clientX, end.clientY - start.clientY)
    start = null
    if (distance < 12) action()
  }
  button.onclick = action
}

export function touchControls(pad, canvas, active, steer, rotate) {
  let moveId = null,
    lookId = null,
    lastX,
    lastY,
    rect
  const knob = pad.firstElementChild
  function move(e) {
    if (e.pointerId !== moveId) return
    const r = rect.width * 0.36
    const { side, forward } = padVector(
      e.clientX - rect.left - rect.width / 2,
      e.clientY - rect.top - rect.height / 2,
      r,
    )
    knob.style.transform = 'translate(' + side * r + 'px,' + -forward * r + 'px)'
    steer(side, forward)
  }
  function release() {
    moveId = null
    knob.style.transform = ''
  }
  pad.onpointerdown = (e) => {
    if (!active() || moveId !== null) return
    pad.setPointerCapture(e.pointerId)
    rect = pad.getBoundingClientRect()
    moveId = e.pointerId
    move(e)
  }
  pad.onpointermove = move
  pad.onlostpointercapture =
    pad.onpointerup =
    pad.onpointercancel =
      (e) => {
        if (moveId !== e.pointerId) return
        release()
        steer(0, 0)
      }
  canvas.addEventListener('pointerdown', (e) => {
    if (!active() || e.pointerType === 'mouse' || lookId !== null) return
    canvas.setPointerCapture(e.pointerId)
    lookId = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
  })
  canvas.addEventListener('pointermove', (e) => {
    if (lookId !== e.pointerId) return
    rotate(3 * (e.clientX - lastX), 3 * (e.clientY - lastY))
    lastX = e.clientX
    lastY = e.clientY
  })
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(type, (e) => {
      if (lookId === e.pointerId) lookId = null
    })
  return () => {
    release()
    lookId = null
  }
}
