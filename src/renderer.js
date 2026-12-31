import { setShadows, fadeShadows } from './shadows.js'
import { Quality } from './graphics.js'
import * as T from 'three'
import { makeWorld, EYE } from './world.js'
import { batchFactory } from './spatial.js'
import { landscape, materials } from './landscape.js'
import { shelters } from './shelters.js'
import { atmosphere } from './sky.js'
import { Crowd } from './crowd.js'

export async function createRenderer(canvas, quality, progress) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance', antialias: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.91
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.052, 650)
  const time = { value: 0 }
  const manager = new T.LoadingManager()
  manager.onProgress = (_, n, total) => progress('Loading materials… ' + n + ' / ' + total)
  const loader = new T.TextureLoader(manager)
  let light, m, world
  try {
    const loading = Promise.all([atmosphere(scene, loader, time), materials(renderer, time, loader)])
    world = makeWorld()
    ;[light, m] = await loading
  } catch (error) {
    // A retry reuses this canvas, so release the failed renderer's listeners.
    renderer.dispose()
    throw error
  } finally {
    // Late image completions from a failed attempt must not replace the next status.
    manager.onProgress = undefined
  }
  progress('Building the enclosure…')
  await new Promise((r) => setTimeout(r, 20))
  const batches = batchFactory(scene)
  const { guards, ground, updateGround, updateStream } = landscape(scene, world, m, batches, time, light)
  shelters(world, m, batches, ground, time)
  batches.finish()
  const crowd = new Crowd(scene, world, guards, time, m.ground.map, m.faceMap, ground, batches.sight)
  fadeShadows(scene)
  const mode = new Quality(quality)
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(mode.ratio(devicePixelRatio, innerWidth, innerHeight))
    renderer.setSize(innerWidth, innerHeight, false)
    setShadows(renderer, light.sun, mode.preset !== 0)
  }
  resize()
  return {
    resize,
    world,
    setQuality(next) {
      mode.select(next)
      resize()
    },
    resetTiming() {
      mode.restart()
    },
    frameTime(ms) {
      if (mode.sample(ms)) resize()
    },
    draw(pos, t, bob) {
      const quality = mode.preset
      time.value = t
      camera.position.set(pos.x, ground(pos.x, pos.z) + EYE + bob, pos.z)
      camera.rotation.set(pos.pitch, pos.yaw, 0, 'YXZ')
      camera.updateMatrixWorld()
      updateGround(pos, quality)
      updateStream(t)
      batches.update(pos, quality, camera)
      light.update(camera)
      crowd.update(camera, t, mode.level, canvas.height)
      renderer.render(scene, camera)
    },
    focus: () => crowd.focus(camera),
    stats: () => ({
      visible: crowd.visible,
      meshRange: crowd.cutoff.value,
      quality: mode.label,
      triangles: renderer.info.render.triangles,
      calls: renderer.info.render.calls,
      width: canvas.width,
      height: canvas.height,
    }),
  }
}
