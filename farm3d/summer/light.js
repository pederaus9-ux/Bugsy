import * as T from '../lib/three.module.min.js';
import {ShaderPass} from '../lib/addons/postprocessing/ShaderPass.js';
import {motion,detail} from './surfaces.js';
import {setSky,fieldMaterials} from './valley.js';
import {windbreak} from './orchard.js';
import {chaff} from './harvest.js';

// Depth is sampled before bloom/tone mapping. Compare opposing depth
// gradients to reject flat surfaces, and ignore distant silhouettes.
function contacts(composer,camera) {
  const pass=new ShaderPass({
    uniforms:{tDiffuse:{value:null},zBuf:{value:null},size:{value:new T.Vector2()},planes:{value:new T.Vector2()}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv; uniform sampler2D tDiffuse,zBuf;uniform vec2 size,planes;
      float eye(vec2 p){float z=texture2D(zBuf,p).x;return planes.x*planes.y/(planes.y-z*(planes.y-planes.x));}
      void main(){
        float z=eye(vUv);vec3 rgb=texture2D(tDiffuse,vUv).rgb;
        float occ=0.;
        if(z<95.){
          for(int i=0;i<10;i++){
            float k=float(i)+.5,a=k*2.399963;
            float r=clamp(.08*size.y/max(1.,z),2.,17.)*sqrt(k*.1);
            vec2 off=r*vec2(sin(a),cos(a))/size;
            float front=z-eye(vUv+off),back=z-eye(vUv-off);
            float limit=max(.055,z*.013);
            float curve=(front+back)/limit;
            float w=1.-smoothstep(1.,4.,max(abs(front),abs(back))/limit);
            occ+=w*smoothstep(.023,.46,curve);
          }
        }
        gl_FragColor=vec4(rgb*(1.-occ*vec3(.047,.044,.037)),1.);
      }`
  });
  pass.enabled=false;
  const draw=pass.render.bind(pass);
  pass.render=(r,w,b,dt,mask)=>{
    pass.uniforms.zBuf.value=b.depthTexture;
    pass.uniforms.size.value.set(b.width,b.height);
    pass.uniforms.planes.value.set(camera.near,camera.far);
    draw(r,w,b,dt,mask);
  };
  composer.insertPass(pass,1);
  return on=>{
    if(on===pass.enabled)return;
    pass.enabled=on;
    for(const target of [composer.renderTarget1,composer.renderTarget2]){
      target.dispose();
      target.depthTexture=on?new T.DepthTexture(target.width,target.height,T.UnsignedIntType):null;
    }
  };
}
// Wooded ridgelines sit well beyond the buildable terrain. No new obstacles.
function valley(scene){
  const geo=new T.BufferGeometry(),p=[],c=[],idx=[];
  const count=832;
  for(let tier=0;tier<3;tier++){
    for(let i=0;i<=count;i++){
      const a=i/count*2*Math.PI,sa=Math.sin(a),ca=Math.cos(a);
      const radius=173+42*tier+6*Math.sin(7*a);
      const rise=14+tier*13+5*Math.sin(a*5+4*tier)+4*Math.sin(a*12+tier)+2*Math.sin(a*24)+1.1*Math.sin(a*65+tier);
      const r=p.length/3;
      p.push(sa*radius,-9,ca*radius,sa*(radius+17),rise,ca*(radius+17));
      c.push(.034,.066,.055,.084+.031*tier,.15+.042*tier,.129+.054*tier);
      if(i)idx.push(r-2,r,r+1,r+1,r-1,r-2);
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(idx);geo.computeVertexNormals();
  const hills=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  hills.raycast=()=>{};scene.add(hills);
}
function weatherParticles(m,flake){
  m.material.onBeforeCompile=sh=>{
    sh.uniforms.seasonClock=motion;
    sh.vertexShader='uniform float seasonClock;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float headY=position.y+${flake?'0.':'float(gl_VertexID%2)*.7'};
      transformed.y=mod(headY-seasonClock*${flake?'1.28':'21.'},30.)+(position.y-headY);
      transformed.x+=${flake?'sin(position.y+seasonClock*1.2)*.63+sin(position.z+seasonClock*.4)*1.07':'(position.y-transformed.y)*.105'};
      transformed.z+=${flake?'.56*cos(position.x+seasonClock*.73)':'0.'};
    `);
    if(flake)sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
      diffuseColor.a*=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));
      #include <opaque_fragment>`);
  };
  m.material.opacity=flake?.82:.32;
  m.material.customProgramCacheKey=()=>flake?'drift':'rain';
  m.frustumCulled=false;
}
export function daylight(o){
  const {G,scene,renderer,camera,composer,grade,bloom,sun,hemi,rain,snow,setShadow,lamp,tiltH,tiltV}=o;
  const quality=fieldMaterials(o),occlusion=contacts(composer,camera);
  const dust=chaff(scene);valley(scene);
  const border=windbreak(scene,o.leafMat);
  weatherParticles(rain,false);weatherParticles(snow,true);
  let previous,season,lastMode;
  const rim=new T.DirectionalLight(0xfff2ce,.64);
  rim.position.set(12,10,-23);scene.add(rim);
  const tiles=scene.children.filter(c=>c.name==='grass tile');
  const skin=grade.uniforms;
  const far=new T.Vector3();
  const idlePlots=new WeakMap();
  // Only switch geometry. Growth, fruit, draw transforms and harvest targets
  // continue to use the original plot records, including while moving a farm.
  function cropDistance(){
    for(const plot of o.plots){
      const mesh=plot.mesh;
      if(!mesh)continue;
      const [light,full]=mesh.userData.silhouettes;
      const was=idlePlots.get(mesh);
      const range=lastMode==='battery'?0:lastMode==='balanced'?7:lastMode==='auto'?(o.phone?9:16):23;
      const high=lastMode==='maximum'||(range>0&&camera.position.distanceToSquared(far.copy(plot.g.position))<(range+(was?2:0))**2);
      if(high!==was){
        mesh.geometry=high?full:light;
        mesh.material.vertexColors=high;
        mesh.material.needsUpdate=true;
        mesh.boundingSphere=mesh.boundingBox=null;
        idlePlots.set(mesh,high);
      }
    }
  }
  function configure(q){
    lastMode=q;
    const max=q==='maximum',eco=q==='battery',balanced=q==='balanced';
    detail.value=eco?0:balanced?.42:1;
    quality(max);occlusion(max);
    border.grove.visible=!eco;
    scene.traverse(object=>{
      if(object.name==='Winter branchwork')object.visible=!eco;
    });
    if(max){
      const shadow=Math.min(4096,renderer.capabilities.maxTextureSize);
      setShadow(shadow);
      sun.shadow.normalBias=.014;
    }else sun.shadow.normalBias=.028;
    if(max||eco||q==='auto'||balanced)tiltH.enabled=tiltV.enabled=false;
    if(eco||balanced||(q==='auto'&&o.phone)){bloom.enabled=false;setShadow(1024)}
    for(const tile of tiles)tile.count=Math.floor(tile.instanceMatrix.count*(eco?.25:balanced?.55:q==='auto'&&o.phone?.6:1));
  }
  // Re-applying the same preset resets the base renderer too. Restore its
  // full lighting immediately so no frame sees mismatched exposure and fog.
  function applyLighting(){
    const p=o.preset();
    previous=p;season=o.season();setSky(season,p);
    border.m.color.set(season==='winter'?0xbcdbff:season==='fall'?0xece0ad:0xd8f2dd);
    const evening=p.sunEl<15,night=!!p.night,cloud=!!(p.rain||p.snow);
    scene.environmentIntensity=night?.16:cloud?.36:.44;
    sun.intensity=p.sunI*(evening?.86:1.09);
    hemi.intensity=p.hemiI*(night?1.21:1.1);
    rim.color.set(night?0x6693fa:evening?0xffae61:0xffebc3);
    rim.intensity=night?.23:cloud?.12:evening?.87:.42;
    lamp.intensity=night?3.8:evening?.42:0;
    lamp.position.set(0,3.93,6.14);
    o.M.glass.emissiveIntensity=night?1.22:evening?.37:.03;
    renderer.toneMappingExposure=night?1.32:evening?1.09:p.snow?.89:p.rain?1.05:1.04;
    skin.uVig.value=night?.23:.138;skin.uSat.value=night?.91:cloud?.85:.94;
    skin.uContrast.value=night?1.01:1.055;
    bloom.strength=night?.44:evening?.21:.1;
    bloom.threshold=.96;
    scene.fog.density=p.night?.007:p.rain?.013:p.snow?.011:o.walking()?.0056:.0037;
  }
  return {configure,applyLighting,emit:(p,h)=>{if(!G.reducedMotion())dust.emit(p,h)},
    update(dt,t){
      motion.value=G.reducedMotion()?0:t;
      const p=o.preset();
      if(previous!==p||season!==o.season())applyLighting();
      for(const fx of [rain,snow])if(fx.visible){
        const focus=o.walking()?camera.position:o.target;
        fx.position.set(Math.round(focus.x/16)*16,0,Math.round(focus.z/16)*16);
      }
      cropDistance();dust.tick(dt);
    }
  };
}
