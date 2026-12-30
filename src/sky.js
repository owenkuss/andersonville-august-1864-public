import { anchorSun, sunlight } from './shadows.js'
import * as T from 'three'
import summerSky from './assets/sky.png'
import { cloudDensity, skyLayer } from './clouds.js'

export async function atmosphere(scene, loader, time) {
  const vapour = cloudDensity()
  const clouds = await loader.loadAsync(summerSky)
  clouds.wrapS = T.RepeatWrapping
  const sample =
    skyLayer +
    `
      uniform sampler2D clouds;
      vec3 sampleSky(vec3 d){
        // The original sun is at (1218,239) in the full 2048 x 1024 image.
        float u=atan(d.z,d.x)/6.2831853 + .18972;
        float v=asin(clamp(d.y,0.,1.))/1.5707963;
        // Across the atan wrap a full turn is the same longitude.
        // Use shortest signed derivatives for continuous mip selection.
        vec2 st=vec2(u,v),gx=dFdx(st),gy=dFdy(st);
        gx.x-=floor(gx.x+.5);
        gy.x-=floor(gy.x+.5);
        vec3 packedSky=textureGrad(clouds,st,gx,gy).rgb;
        vec3 color=(exp2(packedSky*7.96875)-1.)/12.;
        color*=vec3(1.46,1.27,1.05);
        color+=vec3(.125,.108,.09)*pow(1.-v,7.);
        return min(highCloud(d,color),vec3(14.));
      }`
  const sky = new T.Mesh(
    new T.SphereGeometry(520, 36, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
      void main(){dir=position;gl_Position=(projectionMatrix*modelViewMatrix*vec4(position,1.)).xyww;}`,
      uniforms: { clouds: { value: clouds }, vapour: { value: vapour }, skyTime: time },
      fragmentShader: `varying vec3 dir;
      ${sample}
      void main(){
        vec3 color=sampleSky(normalize(dir));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.renderOrder = 5
  scene.add(sky)
  const sun = new T.DirectionalLight(0xffebc8, 3.1)
  sun.castShadow = true
  const shadow = sun.shadow
  Object.assign(shadow.camera, { left: -25, right: 25, top: 25, bottom: -25, near: 1, far: 115 })
  shadow.camera.updateProjectionMatrix()
  // At 50 m across the map a texel spans 3.3 cm. Keep the bias
  // below a texel so the leg shadows reach the contact under each heel.
  shadow.bias = -0.00009
  shadow.normalBias = 0.016
  shadow.radius = 1.28
  shadow.mapSize.set(1536, 1536)
  scene.add(sun, sun.target, new T.HemisphereLight(0xc5dcff, 0xcdb49e, 1.54))
  function update(camera) {
    sky.position.copy(camera.position)
    anchorSun(camera.position, sun.target.position, 50 / shadow.mapSize.x)
    sun.position.copy(sunlight).add(sun.target.position)
  }
  return { clouds, vapour, sample, update, sun }
}
