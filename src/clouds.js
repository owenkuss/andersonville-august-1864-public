import * as T from 'three'

// Seamless density for a broken, thin layer of high cloud. Each octave
// interpolates its own toroidal lattice. Reuse the same texture across
// the sky and the water, including at the panorama's longitude seam.
export function cloudDensity(seed = 18640817) {
  const width = 256
  const field = new Float32Array(width * width)
  const ease = (t) => t * t * (3 - 2 * t)
  for (let n = 4, weight = 1; n <= 128; n *= 2, weight *= 0.63) {
    const lattice = new Float32Array(n * n)
    for (let i = 0; i < lattice.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      lattice[i] = (seed / 4294967296 - 0.5) * weight
    }
    const step = width / n
    for (let z = 0; z < width; z++) {
      const v = ease((z % step) / step)
      const row = Math.floor(z / step) * n,
        next = (row + n) % lattice.length
      for (let x = 0; x < width; x++) {
        const i = Math.floor(x / step),
          j = (i + 1) % n
        const u = ease((x % step) / step)
        const a = lattice[row + i] * (1 - u) + lattice[row + j] * u
        const b = lattice[next + i] * (1 - u) + lattice[next + j] * u
        field[z * width + x] += a * (1 - v) + b * v
      }
    }
  }
  const data = Uint8Array.from(field, (f) => Math.round(255 * T.MathUtils.smoothstep(f, 0.025, 0.67)))
  const tex = new T.DataTexture(data, width, width, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Intersect the view ray with a level layer, then advect the density
// along the breeze. The height and wind speed are illustrative. Taper
// out well above the tree line. The distant sun and clouds stay fixed.
export const skyLayer = `
 uniform sampler2D vapour;
 uniform float skyTime;
 vec3 highCloud(vec3 ray,vec3 behind){
   vec2 position=cameraPosition.xz+ray.xz*(2200.-cameraPosition.y)/max(.24,ray.y);
   vec2 uv=(position-vec2(7.3,4.5)*skyTime)/4096.;
   float density=texture2D(vapour,uv).r;
   float cover=.29*density*smoothstep(.24,.54,ray.y);
   vec3 sunlight=normalize(vec3(-30.4,40.9,20.7));
   float glow=pow(max(0.,dot(ray,sunlight)),9.);
   vec3 light=vec3(1.48,1.41,1.37)*(1.+.85*glow-.18*density);
   return mix(behind,light,cover);
 }
`
