import * as T from '../lib/three.module.min.js';
import {detail,motion} from './surfaces.js';
const loader=new T.TextureLoader(),library=new Map();
function scan(name,channel='diff',u=1,v=1){
  const key=[name,channel,u,v].join('/');
  if(library.has(key))return library.get(key);
  const t=loader.load('visual-maps/'+name+'_'+channel+'_1k.jpg');
  t.colorSpace=channel==='diff'?T.SRGBColorSpace:T.NoColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(u,v);library.set(key,t);
  return t;
}
const day={stTime:motion,stFine:detail,stSeason:{value:new T.Vector3()},stOvercast:{value:0}};
const wood={value:scan('rough_wood')};
const rock={value:scan('aerial_grass_rock')};
const path={value:scan('grass_path_2')};
export function sunlight(sh){
  Object.assign(sh.uniforms,day);
  sh.fragmentShader='uniform float stTime,stFine,stOvercast;uniform vec3 stSeason;\n'+sh.fragmentShader;
  sh.fragmentShader=sh.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    vec2 skyUV=(vWP.xz+vec2(.49,.21)*stTime)*.042;
    float skyNoise=vnoise(skyUV)*.72+vnoise(skyUV*2.6)*.28;
    float shade=smoothstep(.43,.74,skyNoise)*stOvercast;
    reflectedLight.directDiffuse*=1.-shade;
    reflectedLight.directSpecular*=1.-shade;
  `);
}
export function countryRoad(m){
  m.map=scan('grass_path_2','diff',1,5);
  m.normalMap=scan('grass_path_2','nor_gl',1,5);
  m.normalScale.set(.58,.58);
  patch(m,'road',`
    float wheel=abs(abs(vWP.x+.042*sin(vWP.z*1.17))-1.01);
    float track=smoothstep(.08,.39,wheel+.13*vnoise(vWP.xz*11.));
    float soak=uWet*(1.-smoothstep(.31,.64,vnoise(vWP.xz*.91)+track*.31));
    diffuseColor.rgb*=vec3(1.28,1.07,.91)*mix(.62,1.22,track);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.082,.086),soak*.7);
  `,{},'roughnessFactor=mix(roughnessFactor,.065,soak);');
}
function patch(m,name,code,uniforms={},rough=''){
  const old=m.onBeforeCompile;
  m.customProgramCacheKey=()=> 'estate-'+name;
  m.onBeforeCompile=function(sh,renderer){
    old.call(this,sh,renderer);
    Object.assign(sh.uniforms,uniforms);
    const prefix=Object.keys(uniforms).map(k=>'uniform sampler2D '+k+';\n').join('');
    sh.fragmentShader=prefix+sh.fragmentShader.replace('float snowAmt =',code+'\nfloat snowAmt =')
      .replace('#include <metalnessmap_fragment>',rough+'\n#include <metalnessmap_fragment>');
  };
  m.needsUpdate=true;
}
export function fieldMaterials({M,ground,renderer,leafMat,grass,windU}){
  const g=ground.material;
  g.color.set(0xebefdf);
  patch(g,'meadow',`
    vec2 xz=vWP.xz;
    vec3 detailColour=texture2D(stRock,xz*.082).rgb;
    float wide=vnoise(xz*.113)*.62+vnoise(xz*.316)*.38;
    float wear=smoothstep(.66,.87,wide+.067*vnoise(xz*4.2));
    vec2 base=abs(xz)-vec2(4.09,5.61);
    float edge=length(max(base,vec2(0.)));
    float stable=1.-smoothstep(.05,1.18,edge+.22*vnoise(xz*3.));
    diffuseColor.rgb*=.78+wide*.43+min(detailColour*1.32,vec3(.49));
    diffuseColor.rgb*=vec3(1.11,1.02,1.04)+stSeason.x*vec3(.11,.093,.04);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.101,.037)+detailColour*.21,stSeason.y*.49);
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(stSoil,xz*.46).rgb,max(wear*.8,stable*.85));
    diffuseColor.rgb*=mix(.48,1.,smoothstep(.035,.62,edge));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.39,.34),stSeason.z*(.45+wide*.39));
    float puddle=smoothstep(.64,.71,wide+.052*vnoise(xz*5.))*uWet;
    diffuseColor.rgb*=1.-puddle*.52;
  `,{stRock:rock,stSoil:path},'roughnessFactor=mix(roughnessFactor,.085,puddle);');
  M.tilled.map=scan('forest_ground_04','diff',1.2,1.2);
  M.tilled.normalMap=scan('forest_ground_04','nor_gl',1.2,1.2);
  M.tilled.color.set(0xa87d5b);M.tilled.normalScale.set(.62,.62);
  M.red.normalMap=scan('rough_wood','nor_gl',1.7,.74);M.red.normalScale.set(.31,.31);
  M.roof.normalMap=scan('corrugated_iron','nor_gl',.62,.85);
  M.roof.roughnessMap=scan('corrugated_iron','rough',.62,.85);
  M.roof.normalScale.set(.37,.37);M.roof.metalness=.32;
  M.fence.roughnessMap=scan('rough_wood','rough');M.fence.normalMap=scan('rough_wood','nor_gl');
  M.fence.normalScale.set(.41,.41);
  for(const m of [M.red,M.fence,M.trim,M.bark]){
    patch(m,'timber',`
      vec2 siding=vec2(abs(vWN.x)>.64?vWP.z:vWP.x,vWP.y+abs(vWN.y)*vWP.z);
      float grain=dot(texture2D(stWood,siding*vec2(.58,.27)).rgb,vec3(.27,.59,.14));
      float bleached=smoothstep(.19,.45,grain);
      float damp=1.-smoothstep(.04,.77,vWP.y+vnoise(vWP.xz*6.)*.27);
      diffuseColor.rgb*=clamp(.72+grain*1.8,.52,1.33);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.35,.24),bleached*.13);
      diffuseColor.rgb*=1.-damp*.46;
    `,{stWood:wood});
  }
  patch(M.roof,'tin',`
    float stripe=.5+.5*sin(vWP.z*10.91);
    float weather=vnoise(vec2(vWP.x,vWP.z*17.)*.81);
    diffuseColor.rgb*=vec3(.73,.86,1.02)*(.86+.18*stripe+.18*weather);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.084,.031),.28*smoothstep(.81,.97,weather));
  `);
  for(const m of [grass.material,leafMat]){
    const base=m.onBeforeCompile,blade=m===grass.material;
    m.customProgramCacheKey=()=>blade?'prairie':'boughs';
    m.onBeforeCompile=function(sh,r){
      base.call(this,sh,r);
      Object.assign(sh.uniforms,day);
      sh.fragmentShader=sh.fragmentShader.replace('float snowAmt =',`
        float seasonPatch=vnoise(vWP.xz*.78);
        diffuseColor.rgb*=vec3(1.07,.95,1.)+vec3(.105,.085,.015)*stSeason.x;
        ${blade?`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.27,.083)*(.54+seasonPatch),stSeason.y*.61);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.43,.32),stSeason.z*.7);`:
        `diffuseColor.rgb*=1.11+seasonPatch*.26;`}
        float snowAmt =`);
      if(!blade)sh.vertexShader='uniform float stTime;\n'+sh.vertexShader.replace('#include <project_vertex>',`
        transformed.x+=.032*sin(stTime*1.5+position.z*2.)*sin(position.y*1.3);
        #include <project_vertex>`);
    };
    m.needsUpdate=true;
  }
  for(const m of [M.stone,M.rock]){
    patch(m,'fieldstone',`
      float grain=vnoise(vWP.xz*36.+vWP.y*18.);
      float band=vnoise(vWP.xz*3.5+vWP.y);
      float moss=smoothstep(.5,.81,band+.19*grain)*clamp(.48+vWN.y*.52-vWP.y*.55,0.,1.);
      diffuseColor.rgb*=vec3(.83,.81,.77)*(.77+.38*grain);
      diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(stLichen,vWP.xz*1.14+vWP.y*.25).rgb*.67,.75*moss);
    `,{stLichen:rock});
  }
  patch(M.silo,'galvanized',`
    float drip=vnoise(vec2(vWP.x+vWP.z,vWP.y*.033)*19.);
    float seam=1.-smoothstep(.018,.083,abs(fract(vWP.y*.354+.5)-.5));
    diffuseColor.rgb*=vec3(.96,.95,.92)*(.78+drip*.28);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.063,.031),.42*seam*smoothstep(.54,.76,drip));
  `);
  water(M.water);
  return max=>{
    for(const t of library.values()){
      const level=max?renderer.capabilities.getMaxAnisotropy():2;
      if(t.anisotropy!==level){t.anisotropy=level;t.needsUpdate=true;}
    }
  };
}
export function water(m){
  m.metalness=.16;m.envMapIntensity=1.45;m.roughness=.12;
  m.color.lerp(new T.Color(0x33685b),.59);
  m.customProgramCacheKey=()=> 'wind-water';
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,day);
    sh.vertexShader='varying vec3 wPosition;\n'+sh.vertexShader.replace('#include <project_vertex>','wPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    sh.fragmentShader='varying vec3 wPosition; uniform float stTime; uniform vec3 stSeason;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 rip=wPosition.xz;
      vec2 waves=sin(rip*vec2(26.,41.)+stTime*vec2(1.8,2.3))+cos(rip.yx*19.-stTime);
      normal=normalize(normal+mat3(viewMatrix)*vec3(waves.x,0.,waves.y)*.057*(1.-stSeason.z));
      diffuseColor.rgb+=.038*pow(abs(waves.x*waves.y)*.28,3.);
      float glancing=1.-abs(dot(normal,normalize(vViewPosition)));
      diffuseColor.rgb+=vec3(.09,.16,.21)*pow(glancing,3.);
    `);
  };
  m.needsUpdate=true;
}
export function yardSurfaces(materials){
  for(const [kind,m] of Object.entries(materials)){
    if(kind==='water'){water(m);continue;}
    if(kind==='metal'){m.roughness=.39;m.metalness=.64;continue;}
    const lumber=['wood','trim','cream','blue','walls'].includes(kind);
    const roof=kind==='roof',bedding=kind==='straw'||kind==='feed';
    if(!lumber&&!roof&&!bedding&&kind!=='concrete'&&kind!=='grass')continue;
    const weather=roof?scan('corrugated_iron','rough'):lumber?wood.value:bedding?scan('forest_ground_04'):rock.value;
    const code=roof?'plates':lumber?'boards':bedding?'litter':'earth';
    m.customProgramCacheKey=()=> 'yard-'+code;
    m.onBeforeCompile=sh=>{
      sh.uniforms.stPattern={value:weather};
      sh.vertexShader='varying vec3 stYard;\n'+sh.vertexShader.replace('#include <project_vertex>','stYard=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
      sh.fragmentShader='varying vec3 stYard; uniform sampler2D stPattern;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=stYard;
        vec2 uv=vec2(p.x+p.z,p.y+.23*p.z);
        float seam=abs(fract(uv.x*4.15)-.5);
        float grain=dot(texture2D(stPattern,${lumber?'uv*vec2(.45,.26)':'p.xz*.41+p.y*.28'}).rgb,vec3(.27,.59,.14));
        diffuseColor.rgb*=clamp(.59+grain*1.93,.53,1.31);
        ${lumber?'diffuseColor.rgb*=mix(.54,1.,smoothstep(0.,.035,seam));':''}
        ${roof?'diffuseColor.rgb*=.74+.14*sin(37.*p.x);':''}
        ${bedding?'diffuseColor.rgb*=.81+.27*sin(135.*p.x+43.*sin(p.z*49.));':''}
        diffuseColor.rgb*=.69+.31*smoothstep(.02,.62,p.y);
      `);
    };
  }
}
export function setSky(season,P){
  day.stSeason.value.set(+(season==='spring'),+(season==='fall'),+(season==='winter'));
  day.stOvercast.value=P.night?.08:P.wet?.14:.36;
}
