import { Frustum, Matrix4 } from 'three'
import { sunlight } from './shadows.js'

// Test upright or seated cylinders against each plane of the camera view.
// Sweep the cylinder along the sun's rays when it can cast a shadow.
// Only the plane facing the shadow needs extra room. Compute these
// distances once per frame, independent of crowd size.
export class CrowdView {
  constructor() {
    this.projection = new Matrix4()
    this.frustum = new Frustum()
    this.offsets = new Float64Array(24)
  }
  set(camera) {
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection)
    for (let i = 0; i < 6; i++) {
      const { normal: n, constant } = this.frustum.planes[i]
      const across = Math.hypot(n.x, n.z)
      const shadow = Math.max(0, (-n.dot(sunlight) * 3.15) / sunlight.y)
      const base = constant + Math.max(0, -n.y * 0.42)
      const upright = base + 0.72 * across + Math.max(0, 2.15 * n.y)
      const seated = base + 1.25 * across + Math.max(0, 1.4 * n.y)
      this.offsets[i] = upright
      this.offsets[i + 6] = seated
      this.offsets[i + 12] = upright + shadow
      this.offsets[i + 18] = seated + shadow
    }
  }
  includes(p, seated, casts) {
    const start = (seated ? 6 : 0) + (casts ? 12 : 0)
    for (let i = 0; i < 6; i++) {
      if (this.frustum.planes[i].normal.dot(p) + this.offsets[start + i] < 0) return false
    }
    return true
  }
}
