import { complexionGLSL } from './complexion.js'
import { balanceGLSL } from './rest.js'
import { leanGLSL } from './postures.js'
import * as T from 'three'

// Limit the last 3D ring by projected standing height. The sheet has about
// 35 useful vertical pixels for a standing man. Leave extra resolution for
// oblique directions and keep 3D figures beyond the shadowed neighbourhood.
export function meshRadius(level, pixels, fov) {
  const i = level + 1
  const length = (1.76 * pixels) / (2 * Math.tan((fov * Math.PI) / 360))
  return Math.ceil(
    Math.min([40, 58, 99, 134][i], Math.max([17, 23, 35, 48][i], length / [28, 26, 22, 18][i])),
  )
}

// At this scale individual face and cloth samples are subpixel. Keep the
// palette, sleeve and trouser cuts, hat, stride and directional light.
export function outerMaterial(palette, time, tones) {
  return new T.ShaderMaterial({
    uniforms: { tones, palette: { value: palette }, elapsed: time },
    vertexShader: `
  ${complexionGLSL}
  attribute vec2 part;
  attribute vec4 persona,stride;
  attribute vec3 color;
  ${leanGLSL}
  varying vec3 tint;
  uniform sampler2D palette;
  uniform float elapsed;
  ${balanceGLSL}
  void main(){
    float phase=persona.y;
    float item=part.x,bone=abs(part.y);
    bool guard=persona.x==32.;
    bool sitting=persona.z==1.||persona.z==3.;
    float cut=guard?.95:fract(phase*19.431+.35);
    float hat=guard?.58:fract(phase*5.79);
    vec3 p=position;
    vec3 facing=normal;
    if(item==11.)item=cut<.215?3.:1.;
    else if(item==12.)item=cut>.73?1.:3.;
    else if(item==22.)item=!guard&&fract(phase*8.03)>.829?3.:2.;
    else if(item==26.)item=!guard&&fract(phase*17.481)<.265?3.:6.;
    if(item==5.){
      float ht=position.y+(sitting?.745:0.);
      if(hat<.44)item=4.;
      else if(hat>=.8)item=0.;
      vec2 offset=vec2(0.,.02+(ht-.89)*bodyLeans[int(persona.w)]);
      float brim=1.-smoothstep(1.65,1.67,ht);
      float scale=hat<.44?1.:hat<.8?1.075+brim*.70:1.09;
      p.xz=offset+(p.xz-offset)*scale;
      p.y+=hat>=.44 && hat<.8?.03*smoothstep(1.66,1.73,ht):0.;
      if(hat>=.8)p.z+=brim*max(0.,position.z-offset.y)*.72;
    }
    if((sitting || (!guard && persona.z==0.)) && bone==2. && persona.w!=7.){
      float lean=bodyLeans[int(persona.w)];
      vec3 neck=vec3(0.,sitting?.685:1.43,.018+.54*lean);
      p-=neck;
      p.z-=p.y*lean;
      vec2 c=cos(stride.zw),s=sin(stride.zw);
      mat2 swivel=mat2(c.x,s.x,-s.x,c.x);
      mat2 bow=mat2(c.y,s.y,-s.y,c.y);
      p.xz=swivel*p.xz;
      p.yz=bow*p.yz;
      facing.y+=lean*facing.z;
      facing.xz=swivel*facing.xz;
      facing.yz=bow*facing.yz;
      p+=neck;
    }
    if(bone!=2.)p.x*=guard?.98:.795+.195*fract(phase*8.63);
    if(persona.z==2.||persona.z==4.){
      vec2 foot=part.y<0.?stride.xy:stride.zw;
      if(bone==4.)p.yz+=foot.yx*(1.-smoothstep(.115,.862,p.y));
      if(bone==3.)p.z-=foot.x*max(0.,1.35-p.y);
    }
    p.z+=.005*sin(elapsed*1.27+phase*9.)*smoothstep(.1,.95,position.y);
    if(!guard&&persona.z==0.)p=atRest(p,position.y,stride);
    if(guard){
      p=watchPost(p,position.y,stride.x);
      facing=watchPost(facing,position.y,stride.x);
      if(bone==2.){
        float angle=stride.z-stride.x;
        mat2 glance=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
        p.xz=glance*p.xz;
        facing.xz=glance*facing.xz;
      }
    }
    vec3 n=normalize(mat3(instanceMatrix)*facing);
    float sun=max(0.,dot(n,vec3(-.552,.743,.376)));
    float shade=(.36+.12*n.y+.62*sun)*(.58+.42*smoothstep(.018,.66,p.y));
    vec3 tone=item==3.?tones[faceIndex(persona.x,phase)]:texture2D(palette,vec2((item+.5)/11.,(persona.x+.5)/34.)).rgb;
    tint=color*tone*shade;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
  }`,
    fragmentShader: `
    varying vec3 tint;
    void main(){
      gl_FragColor=vec4(tint,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}
