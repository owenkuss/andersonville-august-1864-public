import { sightObstacles } from './sight.js'
import * as T from 'three'

// Leave room for movement between two successive visibility updates.
const refreshDistance = 2
const refreshAngle = 0.14
// Shadows fade out at 22 m. Keep a further 10 m around the observer for
// offscreen casters, including tall props on the slope above the creek.
const shadowReach = 32

// The bounds use the whole transformed mesh, including the part crossing
// into another cell. Distant scenery keeps the full walls and roofs.
export function batchFactory(scene) {
  const sight = sightObstacles()
  const batches = new Map(),
    nearby = [],
    loose = new Map(),
    farShapes = new Map()
  const temp = new T.Object3D(),
    cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(0.46, 0.5, 1, 7)
  // Explicitly opt an asset into distance-based detail before placing it.
  // With a proxy, keep a one-to-one instance on the far side of the cutoff.
  function levels(near, far = null, limit = Infinity) {
    // Limit only detail too small to resolve beyond the shadow area.
    farShapes.set(near, { far, limit: Math.max(shadowReach, limit) })
    return near
  }
  function place(opaque, mat, geo, x, y, z, w, h, d, tint, angle = 0, tilt = 0, bank = 0, grade = null) {
    geo = geo || cube
    const detail = farShapes.has(geo) || Math.max(w, h, d) < 0.72
    // Compact the visible detail cells into one draw per material/geometry.
    // Larger objects stay in static 130 m batches for shadow and camera culling.
    const cell = detail ? 16 : 130
    const key = [mat.id, geo.id, cell, Math.floor(x / cell), Math.floor(z / cell)].join(':')
    if (!batches.has(key))
      batches.set(key, {
        mat,
        geo,
        detail,
        items: [],
      })
    temp.position.set(x, y, z)
    temp.rotation.set(tilt, angle, bank, 'YXZ')
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    const matrix = temp.matrix.clone()
    if (grade) {
      matrix.elements[1] += grade.du
      matrix.elements[9] += grade.dv
    }
    batches.get(key).items.push([matrix, new T.Color(tint)])
    if (opaque) sight.put(geo, matrix, grade ? Math.hypot(grade.du, grade.dv) : 0)
    return matrix
  }
  const add = place.bind(null, false)
  const solid = place.bind(null, true)
  function track(mesh, range = 1, fadeEnd = null) {
    mesh.computeBoundingBox()
    mesh.boundingSphere = mesh.boundingBox.getBoundingSphere(new T.Sphere())
    if (range) nearby.push({ mesh, range, fadeEnd })
    mesh.matrixAutoUpdate = false
    scene.add(mesh)
  }
  function finish() {
    const transformed = new T.Box3()
    for (const batch of batches.values()) {
      const { mat, geo, items, detail } = batch
      if (detail) {
        // A rotated, draped or sloping item may extend beyond its home cell.
        // The same bounds must include both levels of detail.
        const local = new T.Box3(),
          world = new T.Box3()
        const { far, limit = Infinity } = farShapes.get(geo) ?? {}
        for (const shape of [geo, far]) {
          if (!shape) continue
          if (!shape.boundingBox) shape.computeBoundingBox()
          local.union(shape.boundingBox)
        }
        for (const [matrix] of items) world.union(transformed.copy(local).applyMatrix4(matrix))
        batch.bounds = world.getBoundingSphere(new T.Sphere())
        batch.box = world
        const id = mat.id + ':' + geo.id
        if (!loose.has(id)) loose.set(id, { mat, geo, cells: [], total: 0, limit })
        const group = loose.get(id)
        group.cells.push(batch)
        group.total += items.length
        continue
      }
      const mesh = new T.InstancedMesh(geo, mat, items.length)
      items.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, c)
      })
      mesh.receiveShadow = mesh.castShadow = true
      track(mesh, 0)
    }
    for (const group of loose.values()) {
      const make = (shape, near) => {
        const mesh = new T.InstancedMesh(shape, group.mat, group.total)
        mesh.setColorAt(0, new T.Color())
        mesh.castShadow = mesh.receiveShadow = near
        if (near && group.mat.userData.depthMaterial)
          mesh.customDepthMaterial = group.mat.userData.depthMaterial
        mesh.matrixAutoUpdate = false
        mesh.frustumCulled = false
        mesh.count = 0
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
        mesh.instanceColor.setUsage(T.DynamicDrawUsage)
        scene.add(mesh)
        return mesh
      }
      group.mesh = make(group.geo, true)
      const far = farShapes.get(group.geo)?.far
      if (far) group.far = make(far, false)
    }
    batches.clear()
  }
  function flush(mesh) {
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    for (const attr of [mesh.instanceMatrix, mesh.instanceColor]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, mesh.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  let lastX = Infinity,
    lastZ = Infinity,
    preset = -1
  const view = new T.Frustum(),
    eye = new T.Vector3(),
    rotation = new T.Quaternion()
  const projection = new T.Matrix4(),
    clip = new T.Matrix4(),
    margin = new T.Sphere()
  let hasView = false
  function update(pos, quality, camera) {
    const stable =
      hasView === !!camera &&
      (!camera ||
        (projection.equals(camera.projectionMatrix) &&
          eye.distanceToSquared(camera.position) < refreshDistance ** 2 &&
          rotation.angleTo(camera.quaternion) < refreshAngle))
    if (
      quality === preset &&
      stable &&
      (lastX - pos.x) ** 2 + (lastZ - pos.z) ** 2 < refreshDistance ** 2
    )
      return
    hasView = !!camera
    if (camera) {
      eye.copy(camera.position)
      rotation.copy(camera.quaternion)
      projection.copy(camera.projectionMatrix)
      view.setFromProjectionMatrix(clip.multiplyMatrices(projection, camera.matrixWorldInverse))
    }
    preset = quality
    lastX = pos.x
    lastZ = pos.z
    const reach = [28, 51, 80][quality]
    for (const { mesh, far, cells, limit } of loose.values()) {
      mesh.count = 0
      if (far) far.count = 0
      const radius2 = (Math.min(reach, limit) + refreshDistance) ** 2
      for (const { box, items, bounds } of cells) {
        const dx = Math.max(0, box.min.x - pos.x, pos.x - box.max.x)
        const dz = Math.max(0, box.min.z - pos.z, pos.z - box.max.z)
        const target = dx * dx + dz * dz > radius2 ? far : mesh
        if (!target) continue
        if (camera) {
          const distance = eye.distanceTo(bounds.center)
          if (target === far || distance - bounds.radius > shadowReach + refreshDistance) {
            // The center can travel at most angle * distance under rotation.
            // Expand by that arc and the full eye movement between refreshes.
            margin.copy(bounds)
            margin.radius += refreshDistance + distance * refreshAngle
            if (!view.intersectsSphere(margin)) continue
          }
        }
        for (const [matrix, color] of items) {
          target.setMatrixAt(target.count, matrix)
          target.setColorAt(target.count++, color)
        }
      }
      flush(mesh)
      if (far) flush(far)
    }
    for (const { mesh, range, fadeEnd } of nearby) {
      const { min, max } = mesh.boundingBox
      const dx = Math.max(0, min.x - pos.x, pos.x - max.x)
      const dz = Math.max(0, min.z - pos.z, pos.z - max.z)
      mesh.visible = dx * dx + dz * dz <= (reach * range) ** 2
      if (fadeEnd) fadeEnd.value = reach * range - refreshDistance
    }
  }
  return { add, solid, sight, levels, pole, track, finish, update }
}
// Share all vertex data, including normals, so adjacent patches meet
// exactly. Only the indices and conservative bounds are per patch.
export function terrainTiles(terrain) {
  const { widthSegments: w, heightSegments: h } = terrain.parameters
  const tiles = [],
    v = terrain.attributes.position,
    step = 110
  for (let r = 0; r < h; r += step)
    for (let c = 0; c < w; c += step) {
      const endR = Math.min(r + step, h),
        endC = Math.min(c + step, w)
      const indices = new Uint32Array(6 * (endR - r) * (endC - c))
      const tile = new T.BufferGeometry(),
        box = new T.Box3(),
        point = new T.Vector3()
      for (let row = r; row <= endR; row++) {
        if (row < endR)
          indices.set(
            terrain.index.array.subarray((row * w + c) * 6, (row * w + endC) * 6),
            (row - r) * (endC - c) * 6,
          )
        for (let col = c; col <= endC; col++)
          box.expandByPoint(point.fromBufferAttribute(v, row * (w + 1) + col))
      }
      tile.setIndex(new T.BufferAttribute(indices, 1))
      for (const [key, attr] of Object.entries(terrain.attributes)) tile.setAttribute(key, attr)
      tile.boundingBox = box
      tile.boundingSphere = box.getBoundingSphere(new T.Sphere())
      tile.userData.grid = { c, r, endC, endR, stride: w + 1 }
      tiles.push(tile)
    }
  return tiles
}
// Retain every outer vertex so any two neighbours can use different
// densities. A boundary block fans from its interior to each original edge
// interval. Inner blocks need only their four corners.
export function distantTerrain(tile) {
  const { c, r, endC, endR, stride } = tile.userData.grid
  const indices = []
  const at = (x, y) => y * stride + x
  const interval = (start, end, step) => {
    const out = [start]
    for (let n = start + step; n < end - 1; n += step) out.push(n)
    out.push(end)
    return out
  }
  // The dense bank rows also contain Providence Spring.
  const fine = tile.boundingBox.min.z < 89 && tile.boundingBox.max.z > 55
  const rows = interval(r, endR, fine ? 2 : 5),
    cols = interval(c, endC, fine ? 2 : 5)
  if (endC - c < 2 || endR - r < 2) return tile
  for (let j = 1; j < rows.length; j++)
    for (let i = 1; i < cols.length; i++) {
      const x = cols[i - 1],
        y = rows[j - 1],
        u = cols[i],
        v = rows[j]
      const a = at(x, y),
        b = at(x, v),
        d = at(u, v),
        e = at(u, y)
      if (x !== c && y !== r && u !== endC && v !== endR) {
        indices.push(a, b, e, b, d, e)
        continue
      }
      const mid = at((x + u) >> 1, (y + v) >> 1)
      const fan = (first, last, step) => {
        for (let k = first; k !== last; k += step) indices.push(mid, k, k + step)
      }
      fan(a, b, x === c ? stride : b - a)
      fan(b, d, v === endR ? 1 : d - b)
      fan(d, e, u === endC ? -stride : e - d)
      fan(e, a, y === r ? -1 : a - e)
    }
  const coarse = new T.BufferGeometry()
  coarse.setIndex(indices)
  for (const [key, attr] of Object.entries(tile.attributes)) coarse.setAttribute(key, attr)
  coarse.boundingBox = tile.boundingBox
  coarse.boundingSphere = tile.boundingSphere
  return coarse
}

export function terrainSurface(scene, terrain, material, selectMaterial = () => material) {
  const patches = terrainTiles(terrain).map((tile) => {
    const mesh = new T.Mesh(tile, selectMaterial(tile.boundingBox))
    mesh.receiveShadow = true
    scene.add(mesh)
    return { mesh, tile, coarse: distantTerrain(tile) }
  })
  return (pos, quality) => {
    const radius = [30, 48, 80][quality]
    for (const { mesh, tile, coarse } of patches) {
      const { min, max } = tile.boundingBox
      const x = Math.max(min.x - pos.x, pos.x - max.x, 0)
      const z = Math.max(min.z - pos.z, pos.z - max.z, 0)
      mesh.geometry = x * x + z * z <= radius * radius ? tile : coarse
    }
  }
}
