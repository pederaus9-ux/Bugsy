// Pigment stays in bind space. Hair striations and weave do not slide along
// the surface as a joint turns. No extra material groups or transparency.
export const motion={value:0};
export const detail={value:1};
const patched=new WeakSet();
export function finish(mat,hands=0) {
  if(patched.has(mat))return;
  patched.add(mat);
  const old=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'valley-fibre-'+hands;
  mat.onBeforeCompile=function(sh,renderer){
    old.call(this,sh,renderer);
    sh.uniforms.stTime=motion;sh.uniforms.stFine=detail;
    const common='varying vec3 stLocal; varying float stType; uniform float stTime; uniform float stFine;\n';
    sh.vertexShader=common+(hands?'':'attribute float surface; attribute float inhale; attribute float lid;\n')+sh.vertexShader;
    sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      stLocal=position; stType=${hands?hands+'.0':'surface'};
      ${hands?'':'float pulse=fract(stTime*.219+.27); transformed.y-=lid*.93*(1.-smoothstep(.003,.024,abs(pulse-.5)));transformed.x+=position.x*.012*inhale*sin(stTime*2.42+modelMatrix[3].x);'}`);
    sh.fragmentShader=(hands?'varying vec3 stLocal; varying float stType;\n':common)+`
      float sHash(vec2 q){
        vec3 p=fract(q.xyx*.1031);
        p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
      }
      float sField(vec2 v){
        vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(sHash(i),sHash(i+vec2(1,0)),f.x),mix(sHash(i+vec2(0,1)),sHash(i+1.),f.x),f.y);
      }
      float twill(vec2 p){
        vec2 l=sin(p*6.2831);
        return l.x*l.y*.045+cos(3.14*(p.x+p.y))*.052;
      }
    `+sh.fragmentShader;
    sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vec2(stLocal.x+stLocal.z*.77,stLocal.y+stLocal.z*.26);
      float closeup=stFine*(1.-smoothstep(.002,.014,length(fwidth(q))));
      vec3 tint=diffuseColor.rgb;
      if(stType>.5 && stType<3.5){
        float fleck=sField(q*32.);
        float tuft=sField(vec2(q.x*172.,q.y*53.)+fleck*4.);
        float root=smoothstep(-.12,.72,stLocal.y);
        float strand=sField(vec2(q.x*511.+q.y*66.,q.y*80.)+tuft*2.);
        tint*=.74+.22*root+.27*(fleck-.5)+closeup*(strand-.5)*.51;
        if(stType>1.5&&stType<2.5){
          float curl=sField(q*74.+vec2(fleck,tuft)*1.8);
          tint*=.97+.54*(curl-.5)+.21*(tuft-.5);
        }
        if(stType>2.5){
          float band=sin(stLocal.z*99.+1.04*sin(stLocal.y*24.)+fleck*1.5+1.9*sin(11.*stLocal.x+stLocal.y*13.));
          tint=mix(tint*vec3(1.14,1.04,.9),tint*.32,smoothstep(.48,.97,band)*smoothstep(.07,.32,stLocal.y));
        }
      }else if(stType>4.5&&stType<5.5){
        vec2 p=q*vec2(34.,51.);
        p.x+=.5*mod(floor(p.y),2.);
        float scallop=fract(p.y)+pow(fract(p.x)-.5,2.);
        tint*=.79+.18*smoothstep(.1,.84,scallop)-.12*smoothstep(.89,1.,scallop)+.18*sField(q*82.)+.13*sin(1230.*q.x+8.*scallop)*closeup;
      }else if(stType>5.5&&stType<6.5){
        tint*=vec3(1.,.81,.71)*(.96+.11*closeup*(sField(q*242.)-.5));
      }else if(stType>6.5){
        vec2 p=vec2(stLocal.x+stLocal.z*.57,stLocal.y+stLocal.z*.15);
        tint*=.89+closeup*twill(p*248.);
        if(stType>7.5&&stType<8.5){
          vec2 plaid=abs(fract(p*13.)-.5);
          tint*=.76+.24*smoothstep(.05,.08,min(plaid.x,plaid.y));
          tint=mix(tint,vec3(.78,.65,.43),.32*(1.-smoothstep(.006,.025,min(abs(plaid.x-.19),abs(plaid.y-.19)))));
        }
        if(stType>8.5)tint=mix(tint*.67,vec3(.25,.25,.24),.11+sField(q*47.)*.09);
      }
      diffuseColor.rgb=tint;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      if(abs(stType-4.)<.25)roughnessFactor=.16;
      else if(stType>.5 && stType<1.5)roughnessFactor=.62;`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(stType>.5&&stType<3.5)reflectedLight.indirectDiffuse+=diffuseColor.rgb*.15*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);`);
  };
  mat.needsUpdate=true;
}
