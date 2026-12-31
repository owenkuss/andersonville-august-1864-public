// Render fixed exterior views and a moving sample with the project's renderer.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdirSync } from 'node:fs'
mkdirSync('.cache', { recursive: true })
const server = await createServer({ server: { host: '127.0.0.1', port: 4324 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const problems = []
page.on('pageerror', (e) => problems.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') problems.push(m.text())
})
try {
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(async () => {
    document.querySelector('#cover').hidden = true
    document.querySelector('#walk').hidden = false
    const { createRenderer } = await import('/src/renderer.js')
    window.sim = await createRenderer(document.querySelector('canvas'), 1, () => {})
  })
  const mix = await page.evaluate(async () => {
    const { Soundscape } = await import('/src/audio.js')
    const offline = new OfflineAudioContext(2, 48000, 32000)
    const sound = new Soundscape()
    sound.start(offline)
    sound.update({ x: 11, z: 73, yaw: -Math.PI / 2 }, window.sim.world, 2.56)
    sound.gain(0.45)
    sound.step(true)
    sound.gain(0, 0.75)
    const out = await offline.startRendering()
    const left = out.getChannelData(0),
      right = out.getChannelData(1)
    let peak = 0,
      difference = 0,
      tail = 0
    for (let i = 0; i < out.length; i++) {
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
      difference += Math.abs(left[i] - right[i])
      if (i > 42000) tail = Math.max(tail, Math.abs(left[i]), Math.abs(right[i]))
    }
    return { peak, stereo: difference / out.length, tail }
  })
  console.log('Offline audio', mix)
  assert.ok(mix.peak > 0.01 && mix.peak < 1 && mix.stereo > 0.0001 && mix.tail < 0.0001)
  const levels = await page.evaluate(() => {
    const sim = window.sim
    const measure = () => [sim.stats().quality, sim.stats().height]
    sim.setQuality(3)
    const before = measure()
    for (let i = 0; i < 80; i++) sim.frameTime(97)
    sim.draw({ x: -104, z: -4, yaw: Math.PI, pitch: -0.085 }, 0, 0)
    const after = measure()
    const reducedTriangles = sim.stats().triangles
    sim.setQuality(1)
    return [before, after, measure(), reducedTriangles]
  })
  console.log('Reduced opening triangles', levels[3])
  assert.ok(levels[3] < 1700000)
  assert.equal(levels[0][0], 'Auto · Balanced')
  assert.equal(levels[1][0], 'Auto · Reduced')
  assert.ok(levels[1][1] < levels[0][1])
  assert.deepEqual(levels[2], ['Balanced', 720])
  // This path deliberately compiles terrain at Reduced quality first.
  // Compare the same ground after a switch back to Balanced. Use 3:4
  // normalized positions so the Low render can be sampled at native size.
  const lighting = await page.evaluate(() => {
    const sim = window.sim,
      gl = document.querySelector('canvas').getContext('webgl2')
    function read(preset) {
      sim.setQuality(preset)
      sim.draw({ x: -104, z: -4, yaw: Math.PI, pitch: -0.085 }, 2.56, 0)
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      const pixels = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      const sample = []
      for (let y = 0; y < 55; y++)
        for (let x = 0; x < 250; x++) {
          const i = 4 * (Math.floor(((y + 0.5) * h) / 180) * w + Math.floor(((x + 35.5) * w) / 320))
          sample.push(pixels[i + 1])
        }
      return sample
    }
    const first = read(1),
      low = read(0),
      back = read(1)
    const mean = (a) => a.reduce((sum, n) => sum + n, 0) / a.length
    return {
      first: mean(first),
      low: mean(low),
      back: mean(back),
      drift: mean(first.map((p, i) => Math.abs(p - back[i]))),
    }
  })
  console.log('Ground after preset changes', lighting)
  // Look almost straight down over the channel centre to isolate water
  // from moving figures. The same clock sample should be reproducible.
  const water = await page.evaluate(async () => {
    const { branch } = await import('/src/world.js')
    const gl = document.querySelector('canvas').getContext('webgl2')
    const view = { x: 16, z: branch(16), yaw: 0, pitch: -1.53 }
    function read(t) {
      window.sim.draw(view, t, 0)
      const bytes = new Uint8Array(164 * 96 * 4)
      gl.readPixels(556, 312, 164, 96, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      return bytes
    }
    const a = read(2.56),
      b = read(3.78),
      c = read(2.56)
    return {
      moving: a.filter((v, i) => Math.abs(v - b[i]) > 2).length,
      repeat: a.filter((v, i) => v !== c[i]).length,
    }
  })
  console.log('Channel color samples', water)
  assert.ok(water.moving > 250 && water.repeat === 0, JSON.stringify(water))
  const skyMotion = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl2')
    const read = (t) => {
      window.sim.draw({ x: -104, z: -4, yaw: 2.8, pitch: 1.14 }, t, 0)
      const samples = new Uint8Array(512 * 220 * 4)
      gl.readPixels(384, 250, 512, 220, gl.RGBA, gl.UNSIGNED_BYTE, samples)
      return samples
    }
    const a = read(2.56),
      b = read(42.56),
      c = read(2.56)
    return {
      moving: a.filter((v, i) => Math.abs(v - b[i]) > 2).length,
      repeat: a.filter((v, i) => v !== c[i]).length,
    }
  })
  console.log('Sky samples', skyMotion)
  assert.ok(skyMotion.moving > 500 && skyMotion.repeat === 0, JSON.stringify(skyMotion))
  // Above the eastern stockade, only the tops of the trees move.
  const crowns = await page.evaluate(() => {
    const sim = window.sim,
      gl = document.querySelector('canvas').getContext('webgl2')
    function read(t) {
      sim.draw({ x: 16, z: 73.6, yaw: -2.6, pitch: -0.32 }, t, 0)
      const bytes = new Uint8Array(200 * 54 * 4)
      gl.readPixels(675, gl.drawingBufferHeight - 108, 200, 54, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      return bytes
    }
    const a = read(2.56),
      b = read(3.78),
      c = read(2.56)
    return {
      moving: a.filter((v, i) => v !== b[i]).length,
      repeat: a.filter((v, i) => v !== c[i]).length,
    }
  })
  console.log('Canopy color samples', crowns)
  assert.ok(crowns.moving > 20 && crowns.repeat === 0, JSON.stringify(crowns))
  assert.ok(lighting.drift < 1 && lighting.low > lighting.back + 1, JSON.stringify(lighting))
  const inspected = await page.evaluate(async () => {
    const { height, EYE } = await import('/src/world.js')
    const sim = window.sim
    const lull = sim.world.people.find((p) => p.profile?.id === 'lull-hc')
    // Look across the lane at seated torso height.
    const x = -103.8,
      z = lull.z
    const pitch = Math.atan2(lull.y + 0.55 - height(x, z) - EYE, x - lull.x)
    if (sim.world.blocked(x, z) || sim.world.occupied(x, z)) throw Error('Inspection lane is blocked')
    sim.draw({ x, z, yaw: Math.PI / 2, pitch }, 2.56, 0)
    return sim.focus()?.profile?.id
  })
  assert.deepEqual(problems, [])
  assert.equal(inspected, 'lull-hc')
  console.log('Inspected', inspected)
  await page.screenshot({ path: '.cache/view-lull.jpg', quality: 88 })
  const inspectedIds = [inspected]
  for (const id of [
    'chadwick-ra',
    'kellogg-rh',
    'gibson-sj',
    'ransom-jl',
    'rowe-wb',
    'sanders-ep',
    'mcelroy-j',
    'hall-t',
    'harman-ha',
    'belcher-os',
    'clancy-j',
    'smith-ce',
    'brown-jd',
    'fairbanks-ob',
    'terrell-hb',
    'kennell-a',
    'kellogg-aa',
    'williams-ct',
    'shatzel-ah',
    'chapin-cb',
    'goss-wl',
    'crouse-w',
    'pond-ls',
    'smith-s',
    'horne-th',
    'bradley-p',
    'conway-g',
    'gray-gw',
    'corbett-b',
    'way-tn',
    'marshall-je',
    'walker-jb',
    'snee-hr',
    'riker-sm',
    'alden-je',
    'guscetti-f',
    'fechtner-gw',
    'harris-ms',
    'roth-f',
    'hille-fw',
  ]) {
    const result = await page.evaluate(async (id) => {
      const { entryView } = await import('/src/entry-view.js')
      const sim = window.sim
      const { view, time } = entryView(sim.world, id)
      sim.draw(view, 2.56, 0)
      if (id === 'kellogg-aa') {
        // Walker 35 is crossing this sight line. Wait for the same view to clear.
        if (sim.focus()?.id !== 35) throw Error('Expected walker 35 to occlude the seated figure')
        sim.draw(view, time, 0)
      }
      return sim.focus()?.profile?.id
    }, id)
    assert.equal(result, id)
    inspectedIds.push(result)
    await page.screenshot({ path: '.cache/view-' + id + '.jpg', quality: 88 })
  }
  const assigned = await page.evaluate(async () =>
    (await import('/src/identity.js')).present.map((p) => p.id),
  )
  assert.deepEqual(inspectedIds.sort(), assigned.sort())
  const failures = await page.evaluate(async (ids) => {
    const { entryView } = await import('/src/entry-view.js')
    const sim = window.sim
    const errors = []
    for (const mode of [0, 1, 2]) {
      sim.setQuality(mode)
      for (const id of ids) {
        const { view, time } = entryView(sim.world, id)
        sim.draw(view, time, 0)
        if (sim.focus()?.profile?.id !== id) errors.push([mode, id, sim.focus()?.profile?.id])
      }
    }
    sim.setQuality(1)
    return errors
  }, assigned)
  assert.deepEqual(failures, [])
  console.log('Verified named inspection views', inspectedIds.length)
  await page.evaluate(() => {
    const sim = window.sim,
      p = sim.world.people.find((p) => p.profile?.id === 'hall-t')
    sim.draw(
      { x: p.x + Math.sin(p.angle) * 1.4, z: p.z + Math.cos(p.angle) * 1.4, yaw: p.angle, pitch: -1.17 },
      2.56,
      0,
    )
  })
  await page.screenshot({ path: '.cache/view-shoes.jpg', quality: 94 })
  await page.evaluate(() => {
    const sim = window.sim
    const p = sim.world.people.find(
      (p) =>
        p.pose === 1 &&
        !p.tucked &&
        !p.task &&
        (p.phase * 17.481) % 1 < 0.25 &&
        (p.phase * 13.57) % 1 > 0.49 &&
        (p.phase * 13.57) % 1 < 0.68,
    )
    const yaw = p.angle + 0.14
    sim.draw(
      { x: p.x + Math.sin(yaw) * 1.34, z: p.z + Math.cos(yaw) * 1.34, yaw, pitch: -1.22 },
      2.56,
      0,
    )
  })
  await page.screenshot({ path: '.cache/view-bare.jpg', quality: 94 })
  for (const raised of [false, true]) {
    await page.evaluate((raised) => {
      const sim = window.sim,
        p = sim.world.people[8322]
      if (p.task !== 'mend' || p.profile) throw Error('Mending view requires an unassigned seat')
      const yaw = p.angle + 0.28
      const x = p.x + Math.sin(yaw) * 1.34,
        z = p.z + Math.cos(yaw) * 1.34
      const seed = (p.phase * 8.63) % 1,
        t =
          ((raised ? Math.PI / 2 : Math.PI * 1.5) / 1.83 + (2 * Math.PI) / 1.83 - p.phase * 9) /
          (1.14 + 0.51 * seed)
      sim.draw({ x, z, yaw, pitch: -0.89 }, t, 0)
    }, raised)
    await page.screenshot({ path: '.cache/view-mend-' + Number(raised) + '.jpg', quality: 92 })
  }
  const clear = await page.evaluate(() => {
    const sim = window.sim,
      p = sim.world.people.find((p) => p.profile?.id === 'harman-ha')
    sim.draw({ x: -104, z: p.z, yaw: Math.PI / 2, pitch: 1.16 }, 2.56, 0)
    return sim.focus() === null
  })
  assert.ok(clear)
  for (const pose of [0, 1]) {
    const id = await page.evaluate((pose) => {
      const sim = window.sim
      const p = sim.world.people.find(
        (p) =>
          p.pose === pose &&
          (p.phase * 3.59) % 1 > 0.83 &&
          (p.phase * 8.03) % 1 < 0.8 &&
          !sim.world.blocked(p.x + Math.sin(p.angle), p.z + Math.cos(p.angle)),
      )
      const yaw = p.angle + 0.08,
        r = pose ? 1.08 : 0.69
      sim.draw(
        { x: p.x + Math.sin(yaw) * r, z: p.z + Math.cos(yaw) * r, yaw, pitch: pose ? -1.06 : -1.01 },
        2.56,
        0,
      )
      return p.id
    }, pose)
    console.log('Knee', pose, id)
    await page.screenshot({ path: '.cache/view-knee-' + pose + '.jpg', quality: 94 })
  }
  for (const rear of [false, true]) {
    const id = await page.evaluate((rear) => {
      const sim = window.sim
      const p = sim.world.people.find(
        (p) =>
          p.pose === 0 &&
          Math.abs(p.scale - 1) < 0.016 &&
          (p.phase * 19.431 + 0.35) % 1 > 0.4 &&
          (p.phase * 4.71) % 1 > 0.65,
      )
      const yaw = p.angle + (rear ? Math.PI : 0) + 0.17
      sim.draw(
        { x: p.x + Math.sin(yaw) * 0.86, z: p.z + Math.cos(yaw) * 0.86, yaw, pitch: -0.49 },
        2.56,
        0,
      )
      return p.id
    }, rear)
    console.log('Shirt', rear, id)
    await page.screenshot({ path: '.cache/view-shirt-' + Number(rear) + '.jpg', quality: 94 })
  }
  for (const rolled of [false, true]) {
    const id = await page.evaluate((rolled) => {
      const p = window.sim.world.people.find((p) => {
        const cut = (p.phase * 19.431 + 0.35) % 1
        return (
          p.pose === 0 &&
          (p.phase * 13.57) % 1 < 0.49 &&
          Math.abs(p.scale - 1) < 0.025 &&
          cut > 0.26 &&
          (rolled ? cut < 0.69 : cut > 0.77)
        )
      })
      const yaw = p.angle + 1.27
      window.sim.draw(
        { x: p.x + Math.sin(yaw) * 0.91, z: p.z + Math.cos(yaw) * 0.91, yaw, pitch: -0.65 },
        2.56,
        0,
      )
      return p.id
    }, rolled)
    console.log('Sleeve', rolled, id)
    await page.screenshot({ path: '.cache/view-sleeve-' + Number(rolled) + '.jpg', quality: 94 })
  }
  for (const style of ['wool', 'felt']) {
    const id = await page.evaluate((style) => {
      const sim = window.sim
      const p = sim.world.people.find((p) => {
        if (p.pose !== 0 || Math.abs(p.scale - 1) > 0.017 || (p.phase * 13.57) % 1 > 0.51) return false
        const f = (p.phase * 5.79) % 1
        return style === 'wool' ? f > 0.82 : f > 0.47 && f < 0.77
      })
      const a = p.angle + 0.52
      sim.draw(
        { x: p.x + Math.sin(a) * 0.73, z: p.z + Math.cos(a) * 0.73, yaw: a, pitch: 0.018 },
        2.56,
        0,
      )
      return p.id
    }, style)
    console.log(style, id)
    await page.screenshot({ path: '.cache/view-' + style + '.jpg', quality: 94 })
  }
  for (const i of [0, 1]) {
    await page.evaluate((i) => {
      const sim = window.sim
      const [wx, wz] = sim.world.wells[i]
      const yaw = i ? Math.PI / 2 : Math.PI
      const x = wx + 1.48 * Math.sin(yaw),
        z = wz + 1.48 * Math.cos(yaw)
      if (sim.world.occupied(x, z) || sim.world.blocked(x, z)) throw Error('Well inspection is blocked')
      sim.draw({ x, z, yaw, pitch: -0.79 }, 2.56, 0)
    }, i)
    await page.screenshot({ path: '.cache/view-well-' + i + '.jpg', quality: 94 })
  }
  for (const t of [0, 8]) {
    await page.evaluate(async (t) => {
      const { stations } = await import('/src/plan.js')
      const sim = window.sim
      sim.draw({ x: -110, z: stations(0)[8], yaw: Math.PI / 2, pitch: 0.38 }, t, 0)
    }, t)
    await page.screenshot({ path: '.cache/view-sentry-' + t + '.jpg', quality: 94 })
  }
  for (const closed of [false, true]) {
    await page.evaluate((closed) => {
      const sim = window.sim
      const p = sim.world.people[436] // Bareheaded adult in the fixed placement seed.
      const period = 3.2 + ((p.phase * 8.63) % 1) * 4.3
      const at = period - ((p.phase * 3.8) % period) + (closed ? 0.085 : 0.35)
      sim.draw(
        {
          x: p.x + Math.sin(p.angle) * 0.65,
          z: p.z + Math.cos(p.angle) * 0.65,
          yaw: p.angle,
          pitch: -0.08,
        },
        at,
        0,
      )
    }, closed)
    await page.screenshot({
      path: '.cache/view-eye-' + (closed ? 'closed' : 'open') + '.jpg',
      quality: 94,
    })
  }
  await page.evaluate(() => {
    const sim = window.sim,
      p = sim.world.people[436],
      angle = p.angle + 1.04
    sim.draw(
      { x: p.x + Math.sin(angle) * 0.74, z: p.z + Math.cos(angle) * 0.74, yaw: angle, pitch: -0.05 },
      2.56,
      0,
    )
  })
  await page.screenshot({ path: '.cache/view-temple.jpg', quality: 94 })
  await page.evaluate(async () => {
    const { pace } = await import('/src/pacing.js')
    const sim = window.sim
    const person = sim.world.people.find((p) => p.task === 'carry')
    const wave = Math.PI / 2 + 2 * Math.PI - 0.045
    const time = (wave - person.phase) / pace(person.phase)
    sim.draw({ x: person.x, z: person.z + 3.95, yaw: 0, pitch: -0.65 }, time, 0)
  })
  await page.screenshot({ path: '.cache/view-pivot.jpg', quality: 93 })
  await page.evaluate(async () => {
    const { poseAt, height, EYE } = await import('/src/world.js')
    const sim = window.sim
    const p = sim.world.people.find((p) => p.task === 'carry')
    const t = 2.56
    const a = poseAt(p, t, {})
    const yaw = a.angle + 1.19
    const x = a.x + 0.28 * Math.cos(a.angle) + 0.78 * Math.sin(yaw),
      z = a.z - 0.28 * Math.sin(a.angle) + 0.78 * Math.cos(yaw)
    const pitch = Math.atan2(a.y + 0.67 * p.scale - height(x, z) - EYE, 0.78)
    sim.draw({ x, z, yaw, pitch }, t, 0)
  })
  await page.screenshot({ path: '.cache/view-pail.jpg', quality: 93 })
  for (const [label, x, z, yaw, pitch] of [
    ['start', -104, -4, Math.PI, -0.085],
    ['lane', -104, -4, Math.PI, -1.02],
    ['gate-tracks', -91, 12, Math.PI / 2, -1.03],
    ['bank', 16, 73.6, 1.98, -1.02],
    ['rail', -112, 39, 2.19, -0.19],
    ['branch', -104, 69, -2.09, -0.18],
    ['shallows', -103, 74.25, -2.47, -0.76],
    ['marsh', 16, 73.6, 1.98, -0.32],
    ['spring', -112, 59.64, 1.946, -0.53],
    ['sinks', 79, 68, -2.6, -0.18],
    ['hill', 16, -164, 3.14, -0.12],
    ['clearing', -104, -35, 2.94, -0.1],
    ['north-slope', -104, 204, 0.43, -0.103],
    ['canopy', -104, 49, 1.57, 0.15],
    ['gate', -104, 12, 1.57, 0.04],
    ['cap', 102.975, -137.944, 6.209, -0.16],
    ['carry', -104.942, 95.121, 3.742, -0.34],
    ['pair', -34.752048, 115.277542, 0.069176, -0.13],
    ['drying', -86.308799, -215.920091, 2.802844, -0.847668],
    ['laundry', 10.995, 73.763, 0.767, -0.5],
    ['folded', -18.152, 89.038, 0.673, -0.435],
    ['braced', 11.671, 66.231, 1.166, -0.486],
    ['bowed', 32.428, 74.697, 1.47, -0.536],
    ['dish', -1.762, 69.224, 1.337, -0.494],
    ['side', -106.32, -1.48, 0.87, -0.34],
    ['dug', 29.337, -234.357, 0.091, -0.64],
    ['clay', 89.5909, -237.86228, 3.14994, -0.68],
    ['shelter', -108.16, -1.91, 2.986, -0.5],
    ['bedroll', -109.485, 2.313, 5.24, -0.95],
    ['half-canteen', -74.771394, -221.200631, 8.052078, -1.16],
    ['utensils', -86.66769, -8.03697, 2.80759, -1.17],
    ['near', -104.15, 1.2, 0.25, -0.14],
    ['current', 0, 74.9, 3.141593, -0.83],
    ['suspenders', -104.3, 0.38, 0.26, -0.54],
  ]) {
    console.log(
      label,
      await page.evaluate(
        ({ x, z, yaw, pitch }) => {
          window.sim.draw({ x, z, yaw, pitch }, 2.56, 0)
          const stats = window.sim.stats()
          if (!stats.triangles || !stats.visible || stats.calls > 340)
            throw Error('Invalid scene statistics ' + JSON.stringify(stats))
          if (x === -104 && z === -4 && stats.triangles > 1500000)
            throw Error('Opening geometry budget exceeded')
          if (stats.meshRange !== 46) throw Error('Balanced mesh range drifted')
          return stats
        },
        { x, z, yaw, pitch },
      ),
    )
    if (label === 'shelter') {
      const light = await page.evaluate(() => {
        const gl = document.querySelector('canvas').getContext('webgl2')
        const sample = new Uint8Array(80 * 44 * 4)
        const readFloor = () => {
          window.sim.draw({ x: -108.16, z: -1.91, yaw: 2.986, pitch: -0.5 }, 2.56, 0)
          gl.readPixels(629, 224, 80, 44, gl.RGBA, gl.UNSIGNED_BYTE, sample)
          let sum = 0
          for (let i = 1; i < sample.length; i += 4) sum += sample[i]
          return (sum * 4) / sample.length
        }
        return readFloor()
      })
      console.log('Shelter floor green channel', light)
      assert.ok(light > 7 && light < 67, 'Shelter floor lost shadow detail: ' + light)
    }
    await page.screenshot({ path: '.cache/view-' + label + '.jpg', quality: 88 })
  }
  await page.evaluate(() => {
    window.sim.setQuality(0)
    window.sim.draw({ x: -104, z: 69, yaw: -2.09, pitch: -0.18 }, 2.56, 0)
  })
  await page.screenshot({ path: '.cache/view-branch-low.jpg', quality: 88 })
  await page.evaluate(() => window.sim.draw({ x: -108.16, z: -1.91, yaw: 2.986, pitch: -0.5 }, 2.56, 0))
  await page.screenshot({ path: '.cache/view-shelter-low.jpg', quality: 88 })
  const routes = process.argv.includes('--rail') ? ['slope', 'rail'] : ['slope']
  for (const route of routes)
    for (const q of process.argv.includes('--views-only') ? [] : [0, 1, 2]) {
      console.log(
        route,
        'preset',
        q,
        await page.evaluate(
          async ({ q, route }) => {
            const sim = window.sim
            sim.setQuality(q)
            const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
            let prev = await frame()
            const start = prev
            const times = []
            while (prev - start < 5500) {
              const t = (prev - start) / 1000
              sim.draw(
                route === 'rail'
                  ? { x: -104, z: -35 + t * 1.82, yaw: 2.16 + 0.65 * Math.sin(1.15 * t), pitch: -0.26 }
                  : { x: 16, z: -132 + t * 1.82, yaw: 3.14 + 0.93 * Math.sin(1.15 * t), pitch: -0.08 },
                t,
                0,
              )
              const now = await frame()
              if (t > 1.25) times.push(now - prev)
              prev = now
            }
            times.sort((a, b) => a - b)
            return {
              median: times[Math.floor(times.length * 0.5)],
              p95: times[Math.floor(times.length * 0.95)],
              meanFPS: (1000 * times.length) / times.reduce((a, b) => a + b, 0),
              ...sim.stats(),
            }
          },
          { q, route },
        ),
      )
    }
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
