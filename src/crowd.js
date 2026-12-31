import { soleContacts, contactRadius } from './sole-contacts.js'
import { CrowdView } from './crowd-view.js'
import { visibleHit, hiddenByTerrain } from './sight.js'
import { skinPalette } from './complexion.js'
import { meshRadius, outerMaterial } from './outer-crowd.js'
import * as T from 'three'
import {
  lean,
  stanceFor,
  stances,
  gaitAt,
  contactsAt,
  fitStride,
  soleSlope,
  soleRoll,
  pivotAnkle,
  palmGrade,
} from './postures.js'
import { pivotHeading } from './pacing.js'
import { poseAt } from './world.js'
import { distantCrowd } from './distance.js'
import { figure } from './figure.js'
import { fabrics, animateMaterial } from './figure-material.js'
import { restAt, watchAt, seatedLook } from './rest.js'

export class Crowd {
  constructor(scene, world, guards, time, weather, faces, ground, sight) {
    this.world = world
    this.layers = []
    this.closeLayers = []
    this.knees = new Float32Array(4)
    this.balance = new Float32Array(4)
    this.stride = new Float32Array(4)
    this.ground = ground
    this.soles = soleContacts(scene, ground)
    this.sight = sight
    this.contact = new Float32Array(6)
    this.palm = new Float32Array(2)
    this.stance = world.people.map(stanceFor)
    this.ray = new T.Raycaster()
    this.ray.far = 4.4
    this.hits = []
    this.center = new T.Vector2()
    this.temp = new T.Object3D()
    const palette = fabrics(),
      tones = skinPalette(faces.image)
    this.distant = distantCrowd(scene, world.people, palette, tones)
    this.cutoff = this.distant.cutoff
    const outer = outerMaterial(palette, time, tones)
    const fabric = animateMaterial(
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }),
      time,
      palette,
      weather,
      faces,
      tones,
    )
    const depth = animateMaterial(
      new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }),
      time,
      palette,
    )
    // Most standing figures never carry a pail. Keep two small instanced
    // batches for the carriers so the other figures skip that geometry.
    const carriers = world.people.filter((p) => p.task === 'carry').length
    this.carryLayer = []
    const batches = [0, 1, 2].flatMap((lod) => stances.map((_, stance) => ({ lod, stance })))
    if (carriers) for (const lod of [1, 2]) batches.push({ lod, stance: 0, carrying: true })
    for (const { lod, stance, carrying } of batches) {
      if (carrying) this.carryLayer[lod] = this.layers.length
      const geo = figure(stance, lod, carrying)
      if (lod === 2) geo.computeBoundingBox()
      const max = carrying ? carriers : [9600, 2000, 460][lod]
      const make = (name, size) => {
        const attr = new T.InstancedBufferAttribute(new Float32Array(max * size), size)
        attr.setUsage(T.DynamicDrawUsage)
        geo.setAttribute(name, attr)
        return attr
      }
      const buffer = make('persona', 4),
        motion = make('stride', 4),
        flex = make('flex', 4),
        slope = make('slope', 4),
        twist = make('twist', 2),
        grade = make('grade', 3)
      const mesh = new T.InstancedMesh(geo, lod ? fabric : outer, max)
      mesh.customDepthMaterial = depth
      mesh.frustumCulled = false
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.castShadow = lod !== 0
      mesh.receiveShadow = lod !== 0
      scene.add(mesh)
      const group = { mesh, buffer, grade, motion, flex, slope, twist, people: [], max, stance, lod }
      this.layers.push(group)
      if (lod === 2) this.closeLayers.push(group)
    }
    this.guards = guards
    this.view = new CrowdView()
    this.here = {}
  }

  add(layer, x, y, z, a, s, id, phase, pose, p, distance = Infinity) {
    const { mesh, buffer, grade, motion, flex, slope, twist, people, max, stance, lod } =
      this.layers[layer]
    if (mesh.count >= max) return
    this.temp.position.set(x, p ? y - (pose === 1 ? 0.004 : 0.008) : y, z)
    this.temp.rotation.y = a
    this.temp.scale.setScalar(s)
    this.temp.updateMatrix()
    const i = mesh.count++
    mesh.setMatrixAt(i, this.temp.matrix)
    buffer.setXYZW(i, id, phase, p?.task === 'wash' ? 3 : p?.task === 'carry' ? 4 : pose, stance)
    const step = this.stride
    if (pose === 2) {
      gaitAt(phase, this.seconds, step)
      step[0] /= s
      step[2] /= s
    } else step.fill(0)
    if (pose === 0) {
      // Keep the step array at zero for the sole contact solver.
      const balance = p
        ? restAt(
            p,
            this.seconds,
            this.balance,
            0.057 + 0.13 * ((phase * 3.59) % 1) + lean[stance] * 0.54,
          )
        : watchAt(phase, this.seconds, this.balance)
      motion.setXYZW(i, balance[0], balance[1], balance[2], balance[3])
    } else if (pose === 1 && stance !== 7) {
      // The foot solver still receives a stationary pair of soles.
      const gaze = seatedLook(phase, this.seconds, stance, this.balance)
      motion.setXYZW(i, 0, 0, gaze[2], gaze[3])
    } else motion.setXYZW(i, step[0], step[1], step[2], step[3])
    let left = 0,
      right = 0,
      vertical = 0
    const k = this.knees
    const turning = pose === 2 && lod && a > 0 && a < Math.PI
    const la = turning ? pivotHeading(a, 0) : a
    const ra = turning ? pivotHeading(a, 1) : a
    if (lod) twist.setXY(i, la - a, ra - a)
    if (p && lod > 0) {
      const pts = contactsAt(stance, phase, s, a, x, z, step, this.contact, la, ra)
      if (distance < contactRadius) {
        this.soles.add(pts[0], pts[1], la, s, step[1], distance)
        this.soles.add(pts[2], pts[3], ra, s, step[3], distance)
        if (pose === 1) this.soles.seated(x, z, a, s, distance, stance === 4 ? pts : null)
      }
      left = (this.ground(pts[0], pts[1]) - y) / s
      right = (this.ground(pts[2], pts[3]) - y) / s
      if (stance === 4) {
        vertical = (this.ground(pts[4], pts[5]) - y) / s
        // Seated figures never pivot, freeing this pair for palm gradients.
        const g = palmGrade(this.ground, pts[4], pts[5], a, s, this.palm)
        twist.setXY(i, g[0], g[1])
      }
      if (lod === 2 || pose === 2) {
        const lp = soleSlope(this.ground, pts[0], pts[1], la, s)
        const rp = soleSlope(this.ground, pts[2], pts[3], ra, s)
        slope.setXYZW(
          i,
          lp,
          rp,
          soleRoll(this.ground, pts[0], pts[1], la, s, lp),
          soleRoll(this.ground, pts[2], pts[3], ra, s, rp),
        )
      } else slope.setXYZW(i, 0, 0, 0, 0)
    } else slope.setXYZW(i, 0, 0, 0, 0)
    if (pose === 2) {
      if (turning) {
        step[0] += pivotAnkle(phase, 0, la - a)
        step[2] += pivotAnkle(phase, 1, ra - a)
      }
      vertical = fitStride(step, left, right, k)
      flex.setXYZW(i, k[0], k[1], k[2], k[3])
    }
    grade.setXYZ(i, left, right, vertical)
    people[i] = p
  }

  update(camera, t, quality, pixels) {
    for (const { mesh } of this.layers) mesh.count = 0
    const { x, z } = camera.position
    this.view.set(camera)
    // Preserve the four metre inspection radius even on Auto's lowest step.
    const limit = meshRadius(quality, pixels, camera.fov),
      mid = [10, 14, 23, 32][quality + 1],
      near = [5, 6, 9, 12][quality + 1]
    this.cutoff.value = limit
    this.distant.update(t)
    this.seconds = t
    this.world.grid.near(x, z, limit + 3, (p) => {
      const a = poseAt(p, t, this.here),
        dx = a.x - x,
        dz = a.z - z,
        d2 = dx * dx + dz * dz
      if (d2 > limit * limit || (p.pose === 2 && d2 < 0.09)) return
      const casts = quality > 0 && d2 < mid * mid && d2 < 625
      if (!this.view.includes(a, p.pose === 1, casts)) return
      const lod = d2 < near * near ? 2 : d2 < mid * mid ? 1 : 0
      const layer =
        lod && p.task === 'carry' ? this.carryLayer[lod] : lod * stances.length + this.stance[p.id]
      this.add(
        layer,
        a.x,
        lod ? this.ground(a.x, a.z) : a.y,
        a.z,
        a.angle,
        p.scale,
        p.variant,
        p.phase,
        p.pose,
        p,
        d2 < contactRadius * contactRadius ? Math.sqrt(d2) : Infinity,
      )
    })
    for (const g of this.guards) {
      const d = Math.hypot(g.x - x, g.z - z)
      this.add(d < 30 ? stances.length : 0, g.x, g.y, g.z, g.angle, 1, 32, g.phase, 0, null)
    }
    this.soles.flush()
    this.visible = 0
    for (const { mesh, buffer, grade, motion, flex, slope, twist } of this.layers) {
      this.visible += mesh.count
      const buffers = mesh.castShadow
        ? [mesh.instanceMatrix, buffer, grade, motion, flex, slope, twist]
        : [mesh.instanceMatrix, buffer, motion]
      for (const attr of buffers) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, mesh.count * attr.itemSize)
        if (mesh.count) attr.needsUpdate = true
      }
    }
  }

  focus(camera) {
    const { ray, center } = this
    ray.setFromCamera(center, camera)
    let closest = Infinity,
      person = null
    for (const { mesh, people } of this.closeLayers) {
      if (!mesh.count) continue
      const hit = visibleHit(ray, mesh, this.hits)
      if (hit && hit.distance < closest) {
        closest = hit.distance
        person = people[hit.instanceId]
        if (person?.pose === 2) {
          const walker = poseAt(person, this.seconds, this.here)
          if (Math.hypot(walker.x - camera.position.x, walker.z - camera.position.z) < 0.48)
            person = null
        }
      }
    }
    if (!person || hiddenByTerrain(ray.ray, closest, this.ground)) return null
    return this.sight.hidden(ray.ray, closest) ? null : person
  }
}
