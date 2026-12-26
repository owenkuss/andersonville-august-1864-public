import * as T from 'three'

// Translate the light by whole shadow texels in the two axes of its map.
// Motion along the light ray has no effect on the orthographic footprint.
export const sunlight = new T.Vector3(-30.4, 40.9, 20.7)
const right = new T.Vector3().crossVectors(new T.Vector3(0, 1, 0), sunlight).normalize()
const up = new T.Vector3().crossVectors(sunlight, right).normalize()
export function anchorSun(point, target, texel) {
  target.copy(point)
  for (const axis of [right, up]) {
    const u = point.dot(axis)
    target.addScaledVector(axis, Math.round(u / texel) * texel - u)
  }
  return target
}

// Keep Three's light count and its shadow pass in sync. Toggling only the
// renderer can leave already compiled materials using the previous variant.
export function setShadows(renderer, sun, enabled) {
  renderer.shadowMap.enabled = enabled
  sun.castShadow = enabled
}

export function fadeShadows(scene) {
  const seen = new Set()
  const lighting = T.ShaderChunk.lights_fragment_begin.replace(
    'directionalLightShadow.shadowIntensity,',
    'directionalLightShadow.shadowIntensity*(1.-smoothstep(15.,22.,length(vViewPosition))),',
  )
  scene.traverse(({ material: mat, receiveShadow }) => {
    if (!receiveShadow || !(mat?.isMeshStandardMaterial || mat?.isMeshLambertMaterial) || seen.has(mat))
      return
    seen.add(mat)
    const compile = mat.onBeforeCompile,
      key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-fade-shadow-1'
    mat.onBeforeCompile = function (shader, renderer) {
      compile.call(this, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', lighting)
    }
  })
}

// Contact marks attenuate the indirect light under shelters and feet.
// The sun already has a shadow map nearby, so only apply the stronger
// direct-light approximation where that map fades out or is disabled.
export const soilContact = `
#ifdef USE_AOMAP
  float contact=1.-texture2D(aoMap,vAoMapUv).r;
  float sunContact=.70;
  #ifdef USE_SHADOWMAP
    sunContact=mix(.27,.70,smoothstep(15.,22.,length(vViewPosition)));
  #endif
  reflectedLight.indirectDiffuse*=1.-.64*contact;
  reflectedLight.directDiffuse*=1.-sunContact*contact;
  reflectedLight.directSpecular*=1.-sunContact*contact;
#endif
`
