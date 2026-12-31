import { poseAt } from './world.js'
import { complexionGLSL } from './complexion.js'
import { filteredViews, views, size, span } from './silhouettes.js'
import { stanceFor } from './postures.js'
import * as T from 'three'

// Distant figures are only a few pixels high. A single instanced batch keeps
// every home slot present on the opposite slopes, even at the Low setting.
export function distantSlots(geo, people) {
  const homes = new Float32Array(people.length * 4),
    styles = new Float32Array(people.length * 4)
  people.forEach((p, i) => {
    homes.set([p.x, p.y, p.z, p.scale], i * 4)
    styles.set([p.variant, p.pose, p.phase, p.angle], i * 4)
  })
  geo.instanceCount = people.length
  geo.setAttribute('home', new T.InstancedBufferAttribute(homes, 4))
  geo.setAttribute('style', new T.InstancedBufferAttribute(styles, 4))
  geo.setAttribute('posture', new T.InstancedBufferAttribute(Float32Array.from(people, stanceFor), 1))
  const movers = []
  people.forEach((p, i) => {
    if (p.pose === 2) movers.push(i)
  })
  const { home, style } = geo.attributes
  const attributes = [home, style]
  for (const a of attributes) a.setUsage(T.DynamicDrawUsage)
  const current = {}
  return (seconds) => {
    if (!movers.length) return
    for (const i of movers) {
      poseAt(people[i], seconds, current)
      home.setXYZ(i, current.x, current.y, current.z)
      style.setW(i, current.angle)
    }
    // Home slots are stable. The walkers occupy a contiguous block in
    // the seed, so each attribute needs just one small transfer.
    const start = movers[0] * 4,
      count = (movers.at(-1) + 1) * 4 - start
    for (const a of attributes) {
      a.clearUpdateRanges()
      a.addUpdateRange(start, count)
      a.needsUpdate = true
    }
  }
}
export function distantCrowd(scene, people, palette, tones) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  const update = distantSlots(geo, people)
  const { bodies, details, limbs, surface } = filteredViews()
  const cutoff = { value: 0 }
  const mat = new T.ShaderMaterial({
    uniforms: {
      tones,
      cutoff,
      palette: { value: palette },
      bodies: { value: bodies },
      details: { value: details },
      limbs: { value: limbs },
      surface: { value: surface },
    },
    alphaToCoverage: true,
    vertexShader: `
    ${complexionGLSL}
    attribute vec4 home;
    attribute vec4 style;
    attribute float posture;
    uniform float cutoff;
    uniform sampler2D palette;
    varying vec3 tileUV;
    varying mat3 cloth;
    varying vec3 hair,hatTint,sunLocal;
    varying vec4 exposed;
    vec3 fabric(float id){
      return texture2D(palette,vec2((id+.5)/11.,(style.x+.5)/34.)).rgb;
    }
    void main(){
      vec3 base=home.xyz;
      float heading=style.w;
      vec2 delta=base.xz-cameraPosition.xz;
      if(dot(delta,delta)<=cutoff*cutoff){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      bool seated=style.y==1.;
      vec2 observer=-normalize(delta);
      float angle=atan(observer.x,observer.y)-heading;
      float side=mod(floor(angle*float(${views})/6.2831853+.5),float(${views}));
      float choice=fract(style.z*5.79); float hat=step(.44,choice)+step(.8,choice);
      vec2 local=vec2(position.x*(seated?2.32:1.04),uv.y*(seated?1.18:1.86));
      vec2 uvLocal=local/float(${span})+vec2(.5,1./float(${size}));
      tileUV=vec3(uvLocal,(posture*3.+hat)*float(${views})+side);
      float cut=fract(style.z*19.431+.35);
      exposed=vec4(float(cut<.215),float(cut<=.73),float(fract(style.z*8.03)>.829),float(fract(style.z*17.481)<.265));
      // Inverse of the figure's rotation about world Y. Match the outer 3D ring.
      float c=cos(heading),s=sin(heading);
      sunLocal=vec3(-.552*c-.376*s,.743,.376*c-.552*s);
      float tone=.97+.06*fract(style.z*7.);
      cloth=mat3(fabric(1.),fabric(2.),tones[faceIndex(style.x,style.z)])*tone;
      hair=fabric(4.)*tone;
      hatTint=fabric(5.)*tone;
      base.xz+=local.x*home.w*vec2(observer.y,-observer.x);
      base.y+=local.y*home.w;
      gl_Position=projectionMatrix*viewMatrix*vec4(base,1.);
    }`,
    fragmentShader: `
    uniform highp sampler2DArray bodies,details,limbs,surface;
    varying vec3 tileUV;
    varying mat3 cloth;
    varying vec3 hair,hatTint,sunLocal;
    varying vec4 exposed;
    void main(){
      // Clamp the filter footprint for the most distant heads on the slope.
      vec2 dx=dFdx(tileUV.xy),dy=dFdy(tileUV.xy);
      float lod=clamp(.5*log2(max(1.,max(dot(dx,dx),dot(dy,dy))*float(${size * size}))),0.,2.6);
      vec4 body=textureLod(bodies,tileUV,lod);
      if(body.a<.115)discard;
      vec4 trim=textureLod(details,tileUV,lod);
      vec4 limb=textureLod(limbs,tileUV,lod);
      vec4 skin=exposed*limb;
      vec4 covered=limb-skin;
      body.rgb+=vec3(covered.r+covered.g,covered.b,dot(skin,vec4(1.)));
      trim.a+=covered.a;
      vec3 lit=cloth*body.rgb+hair*trim.r+hatTint*trim.g;
      lit+=vec3(.026,.039,.065)*trim.b+vec3(.039,.026,.019)*trim.a;
      // Unpremultiply coverage but keep the averaged normal length.
      // A small, mixed patch should not flash as its texels change.
      vec4 mean=textureLod(surface,tileUV,lod);
      vec3 n=2.*mean.rgb/max(mean.a,.001)-1.;
      float sun=max(0.,dot(n,sunLocal));
      float shade=.36+.12*n.y+.62*sun;
      gl_FragColor=vec4(lit*shade/body.a,smoothstep(.12,.72,body.a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  scene.add(mesh)
  return { cutoff, update }
}
