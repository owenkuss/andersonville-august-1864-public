import { complexionGLSL } from './complexion.js'
import { leanGLSL } from './postures.js'
import { trousersGLSL } from './trousers.js'
import { balanceGLSL } from './rest.js'
import * as T from 'three'

export function fabrics() {
  const pixels = []
  const shirts = [0xb0a592, 0x706858, 0xb4ab98, 0x374455, 0x978979, 0x646366, 0xc4b6a6, 0x8d8376]
  const pants = [0x47566a, 0x655950, 0x3a3e45, 0x61696f, 0x3b4859]
  const faces = [0xb57750, 0xb67e5c, 0xd69770, 0xc0845e, 0xa37057, 0xd79b7a]
  const hair = [0x423124, 0x231e1b, 0x6c5032, 0x38291f, 0x635044]
  const hats = [0x564739, 0x4c4942, 0x927554, 0x3a3832, 0x343b44]
  for (let i = 0; i < 34; i++) {
    const colors = [
      0x344158,
      i === 32 ? 0x736e61 : shirts[i % 8],
      i === 32 ? 0x625c52 : pants[i % 5],
      i === 33 ? 0x74462d : faces[i % 6],
      hair[(i * 3) % 5],
      hats[Math.floor(i / 2) % 5],
      0x3e3027,
      0x372e26,
      0x989289,
      hair[(i * 3) % 5],
    ]
    colors.push(i % 3 ? 0x49362a : 0x78614b)
    for (const color of colors) {
      const c = new T.Color(color)
      pixels.push(c.r * 255, c.g * 255, c.b * 255, 255)
    }
  }
  const map = new T.DataTexture(new Uint8Array(pixels), 11, 34)
  map.needsUpdate = true
  return map
}

export function animateMaterial(mat, time, palette, wearMap, faces, tones) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.elapsed = time
    shader.uniforms.palette = { value: palette }
    if (wearMap) {
      shader.uniforms.tones = tones
      shader.uniforms.weather = { value: wearMap }
      shader.uniforms.portraits = { value: faces }
      shader.fragmentShader =
        'uniform sampler2D weather, portraits; varying float coverage; varying vec3 drapeUV, portraitUV; varying vec4 garment; varying float layer, straps;\n' +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            `
          #include <roughnessmap_fragment>
          roughnessFactor=max(.46,roughnessFactor-.19*dampCloth);
          if(layer< -8.5)roughnessFactor=layer< -9.5?.46:.56+.22*wear;
          if(layer< -10.5)roughnessFactor=.33+.29*grain+.12*stain;
        `,
          )
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        if(coverage<1.){
          float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(stipple>=coverage)discard;
        }
        vec2 cloth=drapeUV.xy;
        float grain=texture2D(weather,cloth*1.51).r;
        float stain=texture2D(weather,cloth*.46).r;
        float wear=garment.w;
        float dampCloth=0.;
        float wrinkle=sin(103.*cloth.y+cos(cloth.x*41.)*2.15+sin(cloth.y*21.)+grain*4.)*.064;
        float value=clamp(.36+grain*.69+stain*.89+wrinkle,.23,1.23);
        diffuseColor.rgb*=mix(.76+grain*.54,value,drapeUV.z);
        if(portraitUV.z < -1.5 && layer>-.5){
          // Across the elbow the ring frame follows the arm, even when folded.
          float nearSleeve=1.-smoothstep(1.3,4.2,length(vViewPosition));
          float t=garment.x;
          vec2 around=garment.yz;
          float dust=clamp(.69+.51*wear-.8*stain-.47*grain,0.,1.);
          if(portraitUV.z < -2.5){
            float turned=t+.041*around.y+.065*grain;
            float ridge=sin(turned*14.2+.5*around.x);
            float edge=1.-smoothstep(.012,.063,abs(turned-.87));
            diffuseColor.rgb*=1.+nearSleeve*(.19*ridge-.45*edge);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.71,.59,.45),.72*dust);
          }else{
            float bend=1.-smoothstep(.07,.44,abs(t-1.));
            float wrinkle=sin(49.*t+3.*around.x+2.*grain+sin(25.*t+around.y*3.));
            float yoke=abs(t-.105-.038*around.x);
            float wrist=t+.02*around.x+.013*grain;
            float cuff=smoothstep(1.79,1.82,wrist);
            float piping=min(yoke,abs(wrist-1.8));
            float thread=smoothstep(.0,.52,sin(around.x*47.+around.y*23.));
            float seam=(1.-smoothstep(.004,.016,piping))*(.51-.27*thread);
            float join=1.-smoothstep(.014,.069,abs(around.x-.3+.041*wrinkle));
            float seamShade=.28*join*smoothstep(.02,.19,t)*(1.-cuff);
            float pleat=wrinkle*(.08+.17*bend)*(1.-cuff);
            diffuseColor.rgb*=1.+nearSleeve*(pleat-seam-seamShade-.12*cuff);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.57,.41),dust*(.42*bend+.84*cuff));
          }
        }
        if(layer>.5 && layer<1.5){
          float closeUp=1.-smoothstep(4.,11.,length(vViewPosition));
          float folds=sin(garment.y*73.+garment.x*24.+wear*19.);
          float seam=abs(abs(garment.x)-(.133+.009*folds));
          diffuseColor.rgb*=1.-closeUp*(.135*(1.-smoothstep(.001,.004,seam))+.07*folds);
          float dirt=1.-smoothstep(.004,.042,abs(garment.y-1.385)+.011*grain);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.71,.57,.39),dirt*wear);
        }
        if(layer<-.5 && layer> -1.5){
          // Hair uses the unused portrait coordinates to follow each lock.
          // Taper the wisps in model space so they do not flicker with the camera.
          if(portraitUV.z<-.5){
            float t=portraitUV.y;
            float strand=portraitUV.x+.047*sin(t*8.+wear*5.);
            float whisker=sin(strand*17.+sin(t*6.)*.69);
            float edge=abs(strand)+t*t*(.24+.15*whisker);
            if(edge>1.04)discard;
            float fineLock=1.-smoothstep(.75,2.6,length(vViewPosition));
            diffuseColor.rgb*=1.+fineLock*(.23*whisker+.13*cos(strand*32.-t*4.));
          }
          float arc=atan(garment.x,garment.z-.026);
          float locks=arc*53.+sin(garment.y*42.+wear*7.+arc*2.)*4.+grain*3.;
          float fine=1.-smoothstep(.6,3.,length(vViewPosition));
          diffuseColor.rgb*=.72+.77*grain+fine*(.21*sin(locks)+.16*cos(locks*2.3)+.08*cos(locks*4.2));
        }
        if(layer>.5){
          vec3 p=garment.xyz;
          float stainMask=1.-smoothstep(.058,.214,stain+.18*grain);
          float grime=layer>1.5?1.-smoothstep(.1,.49,p.y):1.-smoothstep(.92,1.32,p.y);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.63,.462,.314),min(.93,wear*stainMask+grime*.51));
          if(layer<1.5){
            // Each shirt has a fixed cut. Fade stitching before it resolves to subpixels.
            vec2 cut=portraitUV.xy;
            float fine=1.-smoothstep(1.,3.6,length(vViewPosition));
            // Capillary darkening around the collar and under the arms.
            // Follow the unposed shirt. Let the same grain break up the
            // edges on the back, shoulders and front of the neckline.
            float across=abs(p.x);
            float back=1.-smoothstep(-.06,.035,p.z);
            float wick=.053*(stain-.31)+.029*(grain-.31);
            float collarY=1.403-.044*(1.-back)+.014*cut.x;
            float depth=max(0.,collarY-p.y+wick);
            float bib=length(vec2(across,depth*(1.05-.51*back)));
            float mark=1.-smoothstep(.042,.095+.045*cut.y,bib+wick);
            float hollow=length(vec2(.176-across,(p.y-1.302)*.79));
            float underarm=1.-smoothstep(.039,.113,hollow+wick);
            underarm*=1.-smoothstep(.056,.112,abs(p.z));
            float heat=smoothstep(.17,.89,fract(cut.x*5.9+cut.y*1.63));
            dampCloth=max(mark,underarm)*(.21+.72*heat);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.54,.45),dampCloth);
            // Shade the cloth under the chin and collar, including when
            // the low graphics setting has no shadow map.
            float neck=smoothstep(1.322,1.457,p.y)*(1.-smoothstep(.04,.124,across));
            diffuseColor.rgb*=1.-.29*neck;
            float edge=abs(p.x+.005*sin(24.*p.y+cut.x*6.)+.008*(cut.y-.5));
            float start=1.065+.103*cut.x;
            float front=smoothstep(.036,.084,p.z)*smoothstep(start,start+.012,p.y);
            float width=.011+.007*cut.y;
            float piping=1.-smoothstep(.001,.003,abs(edge-width));
            float thread=smoothstep(.15,.75,sin(p.y*705.+grain*2.));
            float placket=1.-smoothstep(width-.003,width+.004,edge);
            diffuseColor.rgb*=1.-front*(.14*placket+fine*piping*(.35-.31*thread));
            float pitch=.058+.024*cut.y;
            float offset=mod(p.y-start+.5*pitch-.019,pitch)-.5*pitch;
            float stud=length(vec2(edge,offset));
            float button=front*(1.-smoothstep(.004,.007,stud));
            diffuseColor.rgb*=1.-button*(.62+fine*.28*clamp(offset*230.,-1.,1.));
            // Work in the cloth's unposed coordinates, so the stitching
            // follows the lower edge when a shirt hangs loose.
            float hem=p.y-.92;
            float arc=atan(p.x,p.z);
            float hemWidth=.011+.005*cut.x+.0018*sin(arc*11.+wear*6.);
            float seam=1.-smoothstep(.0007,.0026,abs(hem-hemWidth));
            float stitch=smoothstep(.17,.69,sin(arc*98.+grain*2.));
            float wornEdge=1.-smoothstep(.0,.013,hem+.006*(grain-.38));
            float fold=sin(arc*13.+2.*sin(arc*3.+cut.y*7.)+p.y*16.);
            float bunch=(1.-smoothstep(.01,.161,hem))*(.47+.53*cut.y);
            float sideSeam=1.-smoothstep(.001,.005,abs(p.z+.004*sin(p.y*32.)));
            diffuseColor.rgb*=1.+.21*bunch*fold+fine*(.28*wornEdge*wear
              -seam*(.32-.38*stitch)-.21*sideSeam*(1.-smoothstep(1.19,1.34,p.y)));
            float slope=smoothstep(.936,1.36,p.y);
            float path=.076+.024*cut.x+.033*slope+.007*sin(14.*p.y+wear+sign(p.x)*cut.y);
            float rear=1.-smoothstep(-.05,.04,p.z);
            path*=mix(1.,.26+.61*cut.y,rear*(1.-slope));
            float strap=abs(abs(p.x)-path);
            float band=.009+.008*cut.y;
            float strapMask=(1.-smoothstep(band-.002,band+.002,strap))*straps;
            vec3 webbing=mix(vec3(.068,.043,.026),vec3(.26,.207,.145),cut.x)*value;
            if(straps>.5 && strap<band+.013 && fine>0.){
              // Give the webbing a raised edge and compress the shirt beneath it.
              float lip=1.-smoothstep(.0004,.0024,abs(strap-band+.003));
              float shadowEdge=abs(abs(p.x-.003)-path);
              float indent=1.-smoothstep(band-.002,band+.008,shadowEdge);
              diffuseColor.rgb*=1.-fine*indent*.39;
              float rib=cos((p.y+grain*.004)*842.+wear);
              webbing*=1.+fine*(lip*(.28*thread-.17)+rib*.064-.26*grime);
            }
            webbing*=1.-.35*smoothstep(band-.004,band,strap);
            diffuseColor.rgb=mix(diffuseColor.rgb,webbing,strapMask);
            if(straps>.5 && p.z>.035 && strap<band+.008 && cut.y>.25){
              // A small adjustment frame. The source establishes only period hardware.
              float buckleY=1.068+.135*cut.x+.013*sign(p.x)*(cut.y-.5);
              float rise=p.y-buckleY+.09*(abs(p.x)-path);
              float bar=max(strap-band-.0015,abs(rise)-.009);
              float centre=max(strap-band,abs(rise)-.0006);
              float metal=1.-smoothstep(.0007,.0025,min(abs(bar),centre));
              float visible=1.-smoothstep(1.6,4.6,length(vViewPosition));
              vec3 patina=mix(vec3(.113,.068,.033),vec3(.43,.31,.16),clamp(grain+.16-wear*.23,0.,1.));
              patina*=.79+.64*smoothstep(-.002,.006,rise);
              diffuseColor.rgb=mix(diffuseColor.rgb,patina,visible*metal);
            }
            float opening=1.-smoothstep(.001,.006,edge-max(0.,p.y-1.27-.07*cut.y)*(.08+wear*.15));
            opening*=smoothstep(1.247,1.318,p.y);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.29,.23,.18),front*opening);
          }
          if(layer>1.5 && portraitUV.z>.003){
            vec2 knee=portraitUV.xy;
            float front=smoothstep(.003,.035,portraitUV.z);
            float rubbed=front*(1.-smoothstep(.048,.137,length(knee)+.018*grain));
            diffuseColor.rgb+=vec3(.040,.033,.022)*rubbed*(.25+wear)*value;
            if(wear>.59 && p.x*(wear>.8?1.:-1.)>0.){
              float seed=fract(wear*41.13);
              knee.y+=.017*(seed-.5);
              knee.x+=knee.y*(seed-.5)*.51;
              vec2 edges=abs(knee)-vec2(.039+.016*seed,.055+.024*fract(wear*23.));
              float border=max(edges.x,edges.y)+.008*(grain-.38);
              float fine=1.-smoothstep(1.25,4.75,length(vViewPosition));
              float seam=1.-smoothstep(.0006,.0028,abs(border+.006));
              float thread=smoothstep(.12,.59,sin(680.*(edges.x>edges.y?knee.y:knee.x)+grain));
              vec3 scrap=mix(vec3(.055,.071,.086),vec3(.177,.119,.068),seed)*value;
              scrap*=1.-.38*smoothstep(-.006,.001,border);
              scrap+=seam*fine*(vec3(.19,.161,.117)*thread-.34*scrap);
              diffuseColor.rgb=mix(diffuseColor.rgb,scrap,front*.88*(1.-smoothstep(-.002,.003,border)));
            }
          }
        }
        if(layer< -6.5){
          vec3 p=garment.xyz;
          float closeUp=1.-smoothstep(2.5,7.,length(vViewPosition));
          float roughness=clamp(.86*grain+.68*stain,0.,1.);
          if(layer> -8.5){
            // Soft crown, a raised top seam and a sweat-darkened base.
            bool wool=layer< -7.5;
            float base=wool?1.651:1.688;
            float arc=atan(p.x,p.z-(wool?.046:.018));
            float pinch=sin(arc*5.+wear*8.+p.y*43.);
            float sweat=1.-smoothstep(.0,.04,abs(p.y-base)+.011*grain);
            float fade=smoothstep(.0,.08,p.y-base)*(.22+.44*wear);
            float seam=abs(p.y-1.705+.002*pinch);
            float rim=1.-smoothstep(.0005,.003,seam);
            float panel=1.-smoothstep(.001,.0035,abs(p.x));
            float stitch=step(.47,fract(arc*21.))*(1.-smoothstep(.0004,.0019,abs(seam-.0037)));
            float leatherLine=wool?rim*.31+panel*.28*step(p.y,1.706):0.;
            diffuseColor.rgb*=.82+.64*roughness-.44*sweat+.13*pinch-.16*leatherLine;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.26,.211,.156),fade*roughness*.48);
            if(wool)diffuseColor.rgb*=1.+closeUp*(stitch*.43-leatherLine);
            else{
              float edge=1.-smoothstep(.927,.997,length((p.xz-vec2(0.,.025))/vec2(.165,.177)));
              diffuseColor.rgb*=.64+edge*.41;
            }
          }else if(layer> -9.5){
            // Worn leather on the peak and band, with an abraded edge.
            float brim=length((p.xz-vec2(0.,.13))/vec2(.083,.067));
            float lip=smoothstep(.88,1.,brim)*step(.137,p.z);
            float scratches=smoothstep(.32,.58,grain+.12*wear);
            float trim=1.-smoothstep(.0,.0026,abs(brim-.925));
            diffuseColor.rgb*=.62+roughness*.69+lip*.74+closeUp*(scratches*.53-trim*.38);
            diffuseColor.rgb+=vec3(.066,.038,.019)*lip*(.25+wear);
          }else if(layer> -10.5){
            diffuseColor.rgb*=vec3(1.21,.85,.38)*(.72+.71*grain);
          }else{
            // Rolled metal, a vertical seam and traces of dirt at the foot.
            vec2 offset=p.xz-vec2(.205,.066);
            float joint=step(.02,offset.x)*(1.-smoothstep(.0007,.003,abs(offset.y+.24*offset.x)));
            float soil=1.-smoothstep(.428,.47,p.y+.025*(grain-stain));
            float rolled=1.-smoothstep(.001,.004,abs(p.y-.613));
            float rub=smoothstep(.31,.58,grain)*closeUp;
            diffuseColor.rgb*=vec3(.97,1.02,1.08)*(.8+.32*roughness+.48*rolled+rub*.23-joint*.36*closeUp);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.48,.28),soil);
          }
        }
        if(layer< -5.5 && layer> -6.5){
          vec2 panel=garment.xy-vec2(.015,.338);
          panel.y+=.23*panel.x;
          float d=max(abs(panel.x)-.061,abs(panel.y)-.069);
          float repair=1.-smoothstep(-.002,.002,d+grain*.003);
          float stitch=(1.-smoothstep(.001,.003,abs(d+.006)))*step(.48,fract((panel.x+panel.y)*92.));
          diffuseColor.rgb*=mix(vec3(.93,.85,.73),vec3(.32,.42,.51),repair);
          diffuseColor.rgb+=stitch*vec3(.18,.15,.09);
        }
        if(layer< -3.5 && layer> -5.5){
          vec3 p=garment.xyz;
          float closeUp=1.-smoothstep(3.,8.,length(vViewPosition));
          float dust=(1.-smoothstep(.016,.095,p.y+.015*grain))*(.58+wear*.64);
          float toe=smoothstep(.105,.176,p.z+grain*.018);
          float upper=step(-4.5,layer);
          diffuseColor.rgb*=mix(.65,1.25+stain,upper);
          diffuseColor.rgb+=vec3(.046,.031,.019)*(dust*.6+toe*upper*.46)*(.38+grain);
          if(upper>.5 && closeUp>.001){
            float a=abs(p.x);
            float band=1.-smoothstep(.056,.089,abs(p.z-.067));
            float cord=abs(fract((p.y+.034*p.z+.28*a)/.014)-.5)*.014;
            float tongue=(1.-smoothstep(.017,.021,a))*smoothstep(.068,.075,p.y)*band;
            float tie=1.-smoothstep(.001,.0035,cord);
            float wrinkle=sin(p.z*413.+a*41.+grain*6.)*smoothstep(.059,.092,p.z)*(1.-toe);
            diffuseColor.rgb*=1.+closeUp*(wrinkle*.19+(.25*grain-.58)*tongue);
            diffuseColor.rgb+=vec3(.061,.047,.031)*closeUp*tongue*tie;
          }
        }
        if(layer< -2.5 && layer> -3.5){
          float earth=texture2D(weather,cloth*.85+vec2(.12,.16)).r;
          float crease=1.-smoothstep(.012,.041,abs(garment.y-1.055+grain*.013));
          float feet=1.-smoothstep(.04,.35,garment.y);
          float soil=clamp((.65-earth)*(.35+wear*.7)+feet*.31,0.,.81);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.56,.48,.38),soil);
          diffuseColor.rgb*=.82+earth*.45+grain*.41-.08*crease;
        }
        if(layer<1.5 && portraitUV.z>.01){
          vec3 selected=texture2D(portraits,portraitUV.xy).rgb*vec3(1.05,.965,.87);
          if(layer<-.5 && layer> -1.5)selected*=.86+.13*sin(garment.x*719.+.65*sin(garment.y*60.)+grain*5.)+.39*grain;
          if(layer< -1.5 && layer> -2.5)selected*=vColor.r;
          diffuseColor.rgb=mix(diffuseColor.rgb,selected,portraitUV.z);
        }
      `,
          )
    }
    shader.vertexShader =
      `${complexionGLSL}
varying float coverage;
      attribute vec2 part;
      attribute vec4 persona,stride,flex;
      attribute vec4 slope;
      attribute vec2 twist;
      attribute vec3 radial;
      attribute vec3 grade;
      ${leanGLSL}
      ${trousersGLSL}
      ${balanceGLSL}
      varying vec4 garment;
      varying float layer, straps;
      varying vec3 drapeUV,portraitUV;
      uniform float elapsed;
      uniform sampler2D palette;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float id=persona.x,phase=persona.y;
      float style=persona.w;
      float bodyLean=bodyLeans[int(style)];
      float bone=abs(part.y),item=part.x;
      bool washing=persona.z==3.,carrying=persona.z==4.;
      bool sitting=persona.z==1.||washing;
      bool guard=id==32.;
      bool walking=persona.z==2.||carrying;
      coverage=walking?smoothstep(.30,.52,length(instanceMatrix[3].xz-cameraPosition.xz)):1.;
      float seed=fract(phase*8.63);
      float cut=guard?.95:fract(phase*19.431+.35);
      float wear=guard?.2:fract(phase*3.59);
      float wave=elapsed*(1.14+.51*seed)+phase*9.;
      float breath=sin(wave);
      float drop=sitting?.745:0.;
      float yHead=position.y+drop;
      float zHead=position.z-(yHead-.89)*bodyLean;
      float face=float(faceIndex(id,phase));
      float build=fract(phase*4.873), lengthBias=fract(phase*11.319)-.5;
      vec2 headUV=clamp(vec2(.508+position.x*4.54,.391-(yHead-1.589)*3.94),.02,.98);
      portraitUV=vec3((vec2(mod(face,4.),floor(face*.25))+headUV)*vec2(.25,.5),
        bone==2. && item==3.?smoothstep(.036,.105,zHead)*smoothstep(1.435,1.46,yHead):0.);
      portraitUV.y=1.-portraitUV.y;
      float fabricPart=item;
      bool bare=!guard && fract(phase*17.481)<.265;
      // Surface IDs are shared by the colour and shadow passes.
      bool shortened=!guard && fract(phase*8.03)>.829;
      if(item==25.){
        fabricPart=1.;
      }else if(item==24.){
        fabricPart=3.;
        portraitUV=vec3((vec2(mod(face,4.),floor(face*.25))+vec2(headUV.x,.32+.019*radial.y))*vec2(.25,.5),.95);
        portraitUV.y=1.-portraitUV.y;
      }else if(item==19.||item==20.||item==21.){
        fabricPart=item==19.?0.:item==20.?7.:8.;
      }else if(item==22.){
        fabricPart=shortened?3.:2.;
        if(shortened)transformed-=radial*(.23+.145*wear);
      }else if(item==23.){
        fabricPart=2.;
        if(!shortened)transformed=vec3(0.,.86-drop,0.);
        else transformed.y+=.006*sin(87.*position.x+phase+63.*position.z);
      }else if(item==17.){
        fabricPart=8.;
      }else if(item==18.){
        fabricPart=1.;
        if(!washing)transformed=vec3(0.,.27,0.);
      }else if(washing && item==8.)transformed=vec3(0.,.27,0.);
      else if(item==11.){
        fabricPart=cut<.215?3.:1.;
        if(cut<.215)transformed-=radial*.142;
      }else if(item==12.){
        fabricPart=cut>.73?1.:3.;
        transformed+=radial*(cut>.73?.32:-.069);
      }else if(item==13.){
        fabricPart=1.;
        if(cut<.215||cut>.73)transformed=vec3(0.,1.11-drop,0.);
      }else if(item>=14.){
        fabricPart=bare?3.:6.;
        if((item==15. && bare)||(item==16. && !bare))transformed=vec3(0.,.86-drop,0.);
        bool separateToes=item==14.;
        if(item==26.)item=14.;
        if(bare && item==14.){
          float forward=radial.y+radial.z;
          float outside=sign(part.y)*radial.x;
          float arch=(1.-smoothstep(.006,.049,abs(forward-.024)))*
            (1.-smoothstep(-.043,-.009,outside));
          transformed.y*=.84-.14*smoothstep(.075,.153,forward);
          transformed.y+=.014*arch*(1.-smoothstep(.015,.07,position.y));
          transformed.x-=radial.x*(.14*(1.-smoothstep(-.03,.065,forward))+.23*arch);
          // End the common surface at the roots of the toes.
          if(separateToes)transformed.z-=(.038+.22*outside)*smoothstep(.073,.158,forward);
        }
      }
      straps=!guard && cut>.215 && fract(phase*4.71)>.58 ? 1. : 0.;
      if(bone==2.){
        // A rigid head turns about the neck, independent of the shirt's lean.
        float root=1.43-drop;
        vec3 neck=vec3(0.,root,.54*bodyLean+.018);
        vec3 local=vec3(position.x,yHead-1.43,zHead-.018);
        if(item==24.){
          float interval=3.2+seed*4.3;
          float t=mod(elapsed+phase*3.8,interval);
          float closed=smoothstep(.0,.072,t)*(1.-smoothstep(.103,.207,t));
          local.y+=radial.x*(1.-closed);
          local.z+=.0025*closed*sin(3.14159*radial.y);
        }
        float hat=guard?.58:fract(phase*5.79);
        if(item==5. || item==7.){
          float atBrim=1.-smoothstep(.226,.247,local.y);
          float brim=.76+.42*seed;
          local.xz*=mix(1.,brim,atBrim);
          local.y-=max(0.,local.y-.229)*(.13+.35*seed);
          local.y+=atBrim*(sin(local.x*17.+phase)*.012+local.x*(seed-.5)*.22);
          if(hat<.44||hat>=.8)local=vec3(0.,.194,0.);
        }
        if(item>=19. && item<=21.){
          if(hat<.8)local=vec3(0.,.194,0.);
          else{
            local.y+=.012*local.x+.018*seed-.008;
            local.y-=smoothstep(.215,.278,local.y)*(.03*local.z+.012*wear);
            local.x+=smoothstep(.21,.28,local.y)*(seed-.5)*.032;
          }
        }
        if(item==4.){
          float low=1.-smoothstep(.138,.259,local.y);
          float temple=smoothstep(.059,.103,local.z);
          float recession=temple*max(0.,.051-.084*wear);
          float lengthAtNape=smoothstep(.52,.94,build);
          float back=1.-smoothstep(-.064,.019,local.z);
          float fringe=1.-smoothstep(.0,.68,radial.x);
          float sidePart=sin(phase*3.+local.x*26.+local.z*23.);
          local.y-=low*(1.-temple)*.058*lengthAtNape;
          // Break up the horizontal cut at the nape and bring short hair
          // in towards the neck. Keep the lower ear visible on either side.
          local.y+=fringe*(.014*sidePart-.012*back);
          local.y+=.012*low*(1.-back)*(1.-temple)*(1.-lengthAtNape);
          local.z+=.013*back*low*(1.-lengthAtNape);
          local.x*=1.-.105*low*back;
          local.y+=low*(.024-.074*seed)+recession*(1.-smoothstep(.196,.298,local.y));
          local.z-=recession*.45;
          portraitUV=vec3(radial.zy,-1.);
          float tip=max(0.,radial.y);
          float wavelet=sin(phase*8.+local.y*66.+local.x*47.);
          local.x+=tip*(.007*wavelet+.014*(wear-.5));
          local.y-=tip*tip*.012*(1.-temple*.7)*seed;
          local.xz*=1.01+.055*seed+.029*tip*wavelet;
          if(hat>=.44){
            // Only tuck the loose ends. Shrinking the shell separately
            // from the skull here let the temples show through the hair.
            float tuck=smoothstep(.156,.215,local.y);
            local.xz*=1.-.102*tuck*tip;
            local.z+=.004*tuck;
            local.xz*=1.-.046*smoothstep(.205,.24,local.y);
          }
        }
        if(hat>=.44 && item!=5. && item!=7. && (item<19.||item==24.)){
          local.xz*=1.-.19*smoothstep(.185,.243,local.y);
          local.y=min(.254,local.y);
        }
        if(item==9.){
          if((face!=3.&&face!=5.&&face!=6.)||build<.28)local=vec3(0.,.113,.016);
          else{
            float fringe=1.-smoothstep(.004,.09,local.y);
            local.y-=fringe*(.042*build+.006*sin(local.x*213.+phase));
            local.x*=1.-fringe*.23*seed;
            vec2 beardUV=vec2(headUV.x,clamp(.834-(yHead-1.466)*3.24,.62,.965));
            portraitUV=vec3((vec2(mod(face,4.),floor(face*.25))+beardUV)*vec2(.25,.5),.84*smoothstep(.036,.093,zHead));
            portraitUV.y=1.-portraitUV.y;
          }
        }
        float chin=1.-smoothstep(.055,.139,local.y);
        float jaw=1.+chin*(.24*build-.134);
        local.x*=jaw;
        local.y+=.115*lengthBias*(local.y-.052);
        local.z+=smoothstep(.113,.14,local.z)*.021*lengthBias;
        float turn=(style==5.?.065:.29)*sin(wave*.267)+.22*(seed-.5);
        float nod=.084+.17*wear+.055*sin(wave*.53)+max(bodyLean,0.)*.58;
        if(guard){
          // Head angle is relative to the post, shoulders already follow below.
          turn=stride.x-stride.z;
          nod=stride.y;
        }else if(sitting){
          turn=stride.z;
          nod=stride.w+.009*breath;
        }else if(persona.z==0.){
          turn=stride.z+.018*sin(.43*wave);
          nod=.057+.13*wear+stride.w+.016*breath+bodyLean*.54;
        }
        if(style==7.){
          turn=(.29*sin(wave*.267)+.22*(seed-.5))*.21;
          nod=.93+.044*sin(wave*.82);
        }
        mat2 swivel=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
        mat2 bow=mat2(cos(nod),sin(nod),-sin(nod),cos(nod));
        float headWidth=.924+.159*fract(phase*4.397);
        local.xz=swivel*local.xz;
        local.yz=bow*local.yz;
        transformed=neck+local;
        transformed.x*=headWidth;
        #ifdef STANDARD
          // The source normals include the torso's forward shear. Undo
          // it in normal space, then follow the skull and the hat together.
          vec3 facing=normal;
          facing.y+=bodyLean*facing.z;
          facing.xy/=vec2(jaw,1.+.115*lengthBias);
          facing.xz=swivel*facing.xz;
          facing.yz=bow*facing.yz;
          facing.x/=headWidth;
          if(guard)facing=watchPost(facing,position.y,stride.x);
          // Each instance has uniform scale. Keep Three's shadow offset
          // in step with its diffuse and specular lighting.
          transformedNormal=normalize(normalMatrix*mat3(instanceMatrix)*facing);
          vNormal=transformedNormal;
        #endif
        transformed.y+=.0035*breath;
      }else{
        float width=guard?.98:.795+seed*.195;
        transformed.x*=width;
        if(!guard && bone!=4.){
          float rib=smoothstep(.91,1.33,position.y+drop);
          transformed.x*=1.+rib*(build-.52)*.164;
          if(bone==1.)transformed.z+=radial.z*(build-.5)*.31;
        }
        if(bone!=4.)transformed.z*=.915+.086*seed;
        if(fabricPart==1. || fabricPart==2.){
          float pleat=sin(position.y*60.+position.x*42.+phase);
          transformed+=radial*(pleat*.041+wear*.034);
          if(bone==1. && item==1.){
            float hem=1.-smoothstep(.92,1.054,yHead);
            float loose=smoothstep(.32,.64,wear);
            // A light asymmetric drape at the waist. Broad folds keep
            // adjacent vertices on the same curve as the fabric lifts.
            float arc=atan(position.x,zHead);
            float gather=.012*sin(3.*arc+phase)+.006*cos(5.*arc-seed*7.);
            float lift=.004*loose*sin(wave*1.51+arc*2.);
            transformed.y-=hem*(.009+.046*loose+gather*(.63+loose)-lift);
            transformed.xz+=radial.xz*hem*(.047+.086*loose+.037*cos(arc*5.+phase));
          }
        }
      }
      if(bone!=4.){
        float upper=smoothstep(.89,1.35,transformed.y+drop);
        transformed.z+=breath*.0045*upper;
        transformed.x+=(seed-.5)*.044*upper;
        if(!sitting && !walking)transformed.x+=.009*sin(wave*.34)*upper;
        if(style==7. && bone==3.){
          // Keep the support hand and cloth together. The other hand
          // lifts away from the seam in short strokes separated by rests.
          float hold=smoothstep(.25,.44,position.z);
          float gather=.008*sin(wave*.82);
          transformed.y+=hold*gather;
          if(part.y>0.){
            float draw=pow(max(0.,sin(wave*1.83)),2.)*smoothstep(-.72,.19,cos(wave*.33));
            vec2 pivot=vec2(.356,.256*(.915+.086*seed));
            float bend=hold*(.43*draw+.016*sin(wave*4.));
            transformed.yz=pivot+mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*(transformed.yz-pivot);
          }else if(item==25.)transformed.z+=.009*sin(wave*.82)*(1.-smoothstep(.15,.42,position.y));
        }
        if(style==6. && bone==3.){
          float grip=smoothstep(.23,.46,position.z);
          float squeeze=sin(1.39*wave)*(.55+.45*sin(.29*wave));
          transformed.y+=grip*(washing?.059*squeeze+.19*position.x*sin(wave):.012*sin(.65*wave));
          if(washing)transformed.z+=grip*.034*cos(1.39*wave);
        }
        if(style==0. && bone==3. && !walking && !guard){
          float hand=1.-smoothstep(.84,1.34,position.y);
          transformed.z+=hand*(.014*sin(wave*.46)+.067*(seed-.5)*sign(part.y));
          transformed.x+=hand*sign(part.y)*(.01+.009*sin(.57*wave));
        }
      }
      if(bone==4. && (item==14. || item==(bare?16.:15.))){
        float tilt=part.y<0.?slope.x:slope.y;
        float roll=part.y<0.?slope.z:slope.w;
        float across=transformed.x-(position.x-radial.x)*(guard?.98:.795+seed*.195);
        float offset=radial.z+radial.y-.045+(transformed.z-position.z);
        if(walking){
          vec2 foot=part.y<0.?stride.xy:stride.zw;
          tilt+=foot.y*foot.x*7.;
        }
        float rise=transformed.y*cos(roll)+across*sin(roll);
        transformed.x+=across*(cos(roll)-1.)-transformed.y*sin(roll);
        transformed.y=rise*cos(tilt)+offset*sin(tilt);
        transformed.z+=offset*(cos(tilt)-1.)-rise*sin(tilt);
      }
      if(walking){
        vec2 stepNow=part.y<0.?stride.xy:stride.zw;
        if(bone==4.){
          vec2 knee=part.y<0.?flex.xy:flex.zw;
          float support=part.y<0.?grade.x:grade.y;
          vec2 ankle=vec2(stepNow.y+support,stepNow.x);
          float along=position.y;
          float pivot=part.y<0.?twist.x:twist.y;
          if(pivot!=0. && along<.495){
            float c=cos(pivot),s=sin(pivot);
            vec2 turned=mat2(c,-s,s,c)*transformed.xz;
            transformed.xz=mix(turned,transformed.xz,clamp((along-.136)/.359,0.,1.));
          }
          vec2 change=along<.495?mix(ankle,knee,clamp((along-.115)/.38,0.,1.)):
             mix(knee,vec2(grade.z,0.),clamp((along-.495)/.367,0.,1.));
          transformed.yz+=change;
        }else{
          transformed.y+=grade.z;
          transformed.x+=.019*(stride.y-stride.w)/.081;
        }
        if(bone==3.){
          if(carrying && part.y>0.){
            if(item==17.){
              // A small pendulum swing around the grip. Foot lift shifts
              // the phase at mid-stride and tapers as the walker stops.
              float swing=clamp(-.21*stepNow.x+.43*(stride.w-stride.y),-.074,.074);
              vec2 pivot=vec2(.743,.066*(.915+.086*seed));
              // Torso rise is applied to the whole load above.
              pivot.x+=grade.z;
              transformed.yz=pivot+mat2(cos(swing),sin(swing),-sin(swing),cos(swing))*(transformed.yz-pivot);
            }
            transformed.x+=smoothstep(.02,.52,1.35-position.y)*.096;
            transformed.z-=.15*stepNow.x*smoothstep(.02,.52,1.35-position.y);
          }else transformed.z-=stepNow.x*max(0.,1.35-position.y)*1.19;
        }

      }
      float touch=1.-smoothstep(.115,sitting?.45:.88,position.y);
      if(!guard && persona.z==0.)transformed=atRest(transformed,position.y,stride);
      if(guard)transformed=watchPost(transformed,position.y,stride.x);
      if(!walking && bone==4.)transformed.y+=touch*(part.y<0.?grade.x:grade.y);
      if(bone==3. && style==4. && part.y>0.){
        vec2 palm=vec2(.312*(.795+.195*seed),-.34*(.915+.086*seed));
        transformed.y+=touch*(grade.z+dot(twist,transformed.xz-palm));
      }
      bool cloth=fabricPart==1.||fabricPart==2.||item==5.||item==4.||item==9.||item==19.;
      drapeUV=vec3(position.x+position.z*.68+phase*.38,position.y+seed*.87,cloth?1.:0.);
      garment=vec4(position.x,bone<3.?yHead:position.y,
        bone<3.?zHead:position.z,wear);
      layer=item==24.?-2.:fabricPart==3.?-3.:(item==4.||item==9.)?-1.:fabricPart==1. && bone==1.?1.:fabricPart==2.&&bone==4.?2.:0.;
      if(item==25.)layer=-6.;
      if(layer==1.)portraitUV=vec3(seed,build,0.);
      if(layer==2.){
        int k=int(style)*2+(part.y<0.?0:1);
        vec3 offset=position-kneeTable[k];
        vec2 axis=alongTable[k];
        portraitUV=vec3(offset.x,dot(offset.yz,axis),dot(offset.yz,vec2(-axis.y,axis.x)));
      }
      if(item==5.)layer=-7.;
      if(item==19.)layer=-8.;
      if(item==7. || item==20.)layer=-9.;
      if(item==21.)layer=-10.;
      if(item==17.)layer=-11.;
      if(!bare && (item==14. || item==15.)){
        layer=item==14.?-4.:-5.;
        garment.xyz=vec3(radial.x,position.y,radial.z+radial.y);
      }
      #ifdef USE_COLOR
        if(item==11.||item==12.||item==13.){
          if(fabricPart==1.){
            // Interpolate the unit circle across the angle wrap.
            garment.xyz=vec3(color.g,cos(color.b),sin(color.b));
            portraitUV.z=item==13.?-3.:-2.;
          }
          vColor.rgb=vColor.rrr;
        }
        if(item!=24. && fabricPart==3.) vColor.rgb*=tones[int(face)];
        else if(item!=24.)vColor.rgb*=texture2D(palette,vec2((fabricPart+.5)/11.,(id+.5)/34.)).rgb;
        vColor.rgb*=.58+.42*smoothstep(.018,.66,position.y);
        if(cloth)vColor.rgb*=1.12-.28*wear;
        if(item==25.)vColor.rgb=mix(vColor.rgb,vec3(.39,.273,.16),.54);
        if(item==4.||item==9.)vColor.rgb=mix(vColor.rgb,vec3(.198,.175,.153),.62*smoothstep(.74,.98,fract(phase*9.37)));
      #endif
    `,
      )
  }
  return mat
}
