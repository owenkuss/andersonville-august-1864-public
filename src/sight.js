import * as T from 'three'
import { Cells } from './world.js'
// Raycasting sees every accessory in the undeformed mesh. Mirror the
// shader's visibility choices using the float values actually sent to WebGL.
const fraction = (n) => Math.fround(n) - Math.floor(Math.fround(n))
export function visiblePart(item, id, phase, action) {
  const guard = id === 32
  if (item === 5 || item === 7 || (item >= 19 && item <= 21)) {
    const hat = guard ? 0.58 : fraction(phase * Math.fround(5.79))
    return item < 19 ? hat >= 0.44 && hat < 0.8 : hat >= 0.8
  }
  if (item === 8) return action !== 3
  if (item === 9) {
    const face =
      id === 33 ? 7 : Math.floor(fraction(phase * Math.fround(3.737) + id * Math.fround(0.131)) * 7)
    return (face === 3 || face === 5 || face === 6) && fraction(phase * Math.fround(4.873)) >= 0.28
  }
  if (item === 13) {
    const cut = fraction(phase * Math.fround(19.431) + 0.35)
    return !guard && cut >= 0.215 && cut <= 0.73
  }
  if (item === 15 || item === 16) {
    const bare = !guard && fraction(phase * Math.fround(17.481)) < 0.265
    return item === 16 ? bare : !bare
  }
  if (item === 17) return action === 4
  if (item === 18) return action === 3
  if (item === 23) return !guard && fraction(phase * Math.fround(8.03)) > 0.829
  return true
}

export function visibleHit(ray, mesh, hits) {
  // Each mesh is repopulated as people cross the detail boundary. Its
  // instance bounds change, but its local box is shared by all instances.
  mesh.boundingSphere = null
  const { part, persona } = mesh.geometry.attributes
  hits.length = 0
  ray.intersectObject(mesh, false, hits)
  for (const hit of hits) {
    const i = hit.instanceId
    if (visiblePart(part.getX(hit.face.a), persona.getX(i), persona.getY(i), persona.getZ(i))) return hit
  }
}

export function hiddenByTerrain(ray, range, ground) {
  const { origin: o, direction: d } = ray
  for (let r = 0.08; r < range - 0.025; r += 0.08) {
    if (o.y + d.y * r < ground(o.x + d.x * r, o.z + d.z * r) - 0.005) return true
  }
  return false
}

// Keep the same near meshes and placement matrices used for drawing. Only
// static, opaque obstacles are registered. The movement grid is deliberately
// separate, since an observer cannot walk through a low opening.
export function sightObstacles() {
  const cells = new Cells(4)
  let reach = 0
  const local = new T.Ray(),
    inverse = new T.Matrix4(),
    end = new T.Vector3()
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3(),
    hit = new T.Vector3()
  function put(geometry, matrix, extraScale = 0) {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const { center, radius } = geometry.boundingSphere
    // For fitted coverings the tall edge may be outside an unsheared sphere.
    const r = radius * (matrix.getMaxScaleOnAxis() + extraScale)
    reach = Math.max(reach, r)
    const { x, y, z } = a.copy(center).applyMatrix4(matrix)
    cells.put({ x, y, z, r, geometry, matrix })
  }
  function hidden(ray, distance) {
    const { origin: o } = ray
    const limit = Math.max(0, distance - 0.001)
    return cells.near(o.x, o.z, limit + reach, (part) => {
      const { x, y, z, r, geometry, matrix } = part
      a.set(x, y, z)
      if (ray.distanceSqToPoint(a) > r * r || o.distanceToSquared(a) > (limit + r) ** 2) return false
      inverse.copy(matrix).invert()
      local.copy(ray).applyMatrix4(inverse)
      if (!local.intersectsBox(geometry.boundingBox)) return false
      // Recompute the segment length in model space for nonuniform scales.
      ray.at(limit, end).applyMatrix4(inverse)
      const maxSq = local.origin.distanceToSquared(end)
      const p = geometry.attributes.position,
        idx = geometry.index
      const count = idx ? idx.count : p.count
      for (let i = 0; i < count; i += 3) {
        a.fromBufferAttribute(p, idx ? idx.getX(i) : i)
        b.fromBufferAttribute(p, idx ? idx.getX(i + 1) : i + 1)
        c.fromBufferAttribute(p, idx ? idx.getX(i + 2) : i + 2)
        if (local.intersectTriangle(a, b, c, false, hit) && local.origin.distanceToSquared(hit) < maxSq)
          return true
      }
      return false
    })
  }
  return { put, hidden }
}
