import * as T from 'three'
import { X, branch, streamLevel, bankMargin, clamp } from './world.js'

// Extend each margin under the bank, including the shallower mud pockets.
export function channel(ground) {
  const mesh = new T.PlaneGeometry(2 * X, 12, 480, 48).rotateX(-Math.PI / 2)
  const { position: p } = mesh.attributes
  const depths = new Float32Array(p.count)
  // Integrate along the bend once. A wave takes longer to travel through
  // the broad wet patch. Spatial phase avoids shear building up with time.
  const flow = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const columns = mesh.parameters.widthSegments + 1
  let along = 0
  for (let col = 0; col < columns; col++) {
    const x = p.getX(col)
    const tangent = branch(x + 0.5) - branch(x - 0.5)
    const width = bankMargin(x, -1) + bankMargin(x, 1)
    if (col) along += (x - p.getX(col - 1)) * Math.hypot(1, tangent) * clamp(width / 1.67, 0.82, 1.85)
    for (let i = col; i < p.count; i += columns) flow.setXYZ(i, along, p.getZ(i), tangent)
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) + branch(x),
      y = streamLevel(x)
    p.setXYZ(i, x, y, z)
    depths[i] = y - ground(x, z)
  }
  mesh.computeVertexNormals()
  mesh.setAttribute('waterDepth', new T.BufferAttribute(depths, 1))
  mesh.setAttribute('channelFlow', flow)
  return mesh
}

export function createStream(ground, soil, time, sky) {
  const material = new T.MeshStandardMaterial({ color: 0x54412b, roughness: 0.32, transparent: true })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.elapsed = time
    shader.uniforms.silt = { value: soil.map }
    shader.uniforms.grainNormal = { value: soil.normalMap }
    shader.uniforms.clouds = { value: sky.clouds }
    shader.vertexShader =
      'attribute float waterDepth; attribute vec3 channelFlow; varying vec3 streamPoint,flowCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nstreamPoint=vec3(position.xz,waterDepth); flowCoord=channelFlow;',
      )
    shader.fragmentShader =
      sky.sample +
      `
    uniform float elapsed;
    uniform sampler2D silt;
    uniform sampler2D grainNormal;
    varying vec3 streamPoint,flowCoord;
   ` +
      shader.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `
      // Shore detail stays fixed in metres while two sets of ripples move east.
      vec2 bed=streamPoint.xy;
      vec2 current=flowCoord.xy-vec2(.108*elapsed,0.);
      vec2 crossFlow=mat2(.8,.6,-.6,.8)*(flowCoord.xy-vec2(.126*elapsed,0.));
      vec2 small=texture2D(grainNormal,crossFlow*vec2(.57,.41)).rg-.5;
      vec2 big=texture2D(grainNormal,current*vec2(.25,.33)).rg-.5;
      float sediment=texture2D(silt,bed*.45).r;
      float depth=smoothstep(.006,.12,streamPoint.z+(sediment-.23)*.13);
      vec2 eddy=vec2(current.x*9.7+1.8*sin(current.y*4.3+elapsed*.43)+big.x*9.,
                      crossFlow.y*13.+sin(crossFlow.x*7.1)+big.y*9.);
      // Filter the two wave trains independently at grazing angles.
      vec2 wave=sin(eddy)*(1.-smoothstep(vec2(.64),vec2(2.8),fwidth(eddy)));
      float streak=texture2D(silt,current*vec2(.081,.78)+big*.24).r;
      float film=smoothstep(.16,.42,streak+.085*(1.-depth));
      vec2 slope=(.23*small+.36*big+.021*wave)*(.29+.71*depth)*(1.-.43*film);
      vec2 axis=normalize(vec2(1.,flowCoord.z));
      slope=mat2(axis.x,axis.y,-axis.y,axis.x)*slope;
      normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
      roughnessFactor=mix(.27,.51,film);
   `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 towardsEye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-towardsEye,normal),viewMatrix);
      float incidence=clamp(dot(normal,towardsEye),0.,1.);
      float fresnel=.023+.70*pow(1.-incidence,4.);
      // Low rays meet the dark bank. No second scene pass for the crowd.
      vec3 above=min(sampleSky(ray),vec3(2.3));
      float horizon=smoothstep(.04,.255,ray.y);
      vec3 reflected=mix(vec3(.053,.041,.027),above*vec3(.54,.51,.46),horizon);
      diffuseColor.a=.16+.84*smoothstep(-.012,.051,streamPoint.z+(sediment-.22)*.12);
      outgoingLight*=mix(.63,.58,depth)*(.63+1.37*sediment);
      outgoingLight+=vec3(.032,.022,.009)*film*(.44+sediment);
      outgoingLight=mix(outgoingLight,reflected,fresnel*(.18+.82*depth)*(1.-.4*film));
      #include <opaque_fragment>
   `,
        )
  }
  const water = new T.Mesh(channel(ground), material)
  water.receiveShadow = true
  return water
}
