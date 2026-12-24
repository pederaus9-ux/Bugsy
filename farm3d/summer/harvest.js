import * as T from '../lib/three.module.min.js';
// A folded leaflet has a midrib, shoulder, arch and a drooping tip.
// Use a common mesh per species inside the original crop instances.
const plants=new Map();
export function cultivar(crop) {
  if(plants.has(crop))return plants.get(crop);
  const p=[],idx=[],tint=[];
  function ribbon(y,a,length,width,rise,droop,light,segments=4){
    const start=p.length/3,s=Math.sin(a),c=Math.cos(a);
    for(let j=0;j<=segments;j++){
      const f=j/segments,l=length*f,w=width*(.055+Math.sin(Math.PI*f)**.74);
      const h=y+f*rise-f*f*droop;
      for(const side of [-1,0,1]){
        p.push(l*c-w*s*side,h+(side?0:w*.32),l*s+w*c*side);
        const shade=light*(side===0?1.19:side<0?.84:1.0);
        tint.push(shade,shade,shade*.96);
      }
      if(!j)continue;
      for(let k=0;k<2;k++){
        const b=start+(j-1)*3+k;idx.push(b,b+1,b+3,b+1,b+4,b+3);
      }
    }
  }
  const wheat=crop==='wheat',tall=['corn','sugarcane'].includes(crop);
  if(wheat||tall){
    const h=wheat?.64:.74,w=wheat?.005:.011;
    p.push(-w,0,0,w,0,0,0,0,w,w,h,0,-w,h,0,0,h,w);
    idx.push(0,1,3,0,3,4,1,2,5,1,5,3,2,0,4,2,4,5);
    for(let i=0;i<6;i++)tint.push(.87,.81,.62);
    if(wheat){
      for(let j=0;j<3;j++)ribbon(.1+j*.12,j*2.4,.14,.011,.28,.17,.89,3);
      for(let j=0;j<8;j++)ribbon(.562+.017*j,j*2.4,.023,.011,.072,.008,1.22,2);
    }else for(let j=0;j<7;j++)ribbon(.058+j*.084,j*2.54,.155,.033,.31,.23,1.08);
  }else{
    const carrot=crop==='carrot',vine=crop==='pumpkin'||crop==='strawberry';
    for(let j=0;j<5;j++)ribbon(.001,j*2.4,.11+.025*j,carrot?.023:vine?.096:.067,.54+j*.035,vine?.46:.294,1-j*.035);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  g.setIndex(idx);g.computeVertexNormals();
  plants.set(crop,g);return g;
}
export function chaff(scene){
  // A fixed ring of particles, with no allocations in the update loop.
  const count=144,geom=new T.BufferGeometry();
  const p=new Float32Array(count*3),colour=new Float32Array(count*3),velocity=new Float32Array(count*3);
  const age=new Float32Array(count);age.fill(10);
  geom.setAttribute('position',new T.BufferAttribute(p,3));
  geom.setAttribute('color',new T.BufferAttribute(colour,3));
  const mesh=new T.Points(geom,new T.PointsMaterial({size:.044,vertexColors:true,depthWrite:false}));
  mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.visible=false;scene.add(mesh);
  let cursor=0,live=0,seed=20;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  return {
    emit(at,harvest){
      for(let i=0;i<(harvest?32:13);i++){
        const j=cursor++%count,o=j*3,a=rand()*Math.PI*2,s=.5+rand()*1.7;
        age[j]=0;p[o]=at.x+rand()-.5;p[o+1]=harvest?.74:.22;p[o+2]=at.z+rand()-.5;
        velocity[o]=Math.cos(a)*s;velocity[o+1]=rand()*(harvest?2.8:1.5)+.45;velocity[o+2]=Math.sin(a)*s;
        const c=new T.Color(harvest?(i%2?0xe6c174:0x97ad47):0x724223).multiplyScalar(.6+rand()*.4);
        c.toArray(colour,o);
      }
      live=1;geom.attributes.color.needsUpdate=true;
    },
    tick(dt){
      if(!live)return;
      live=0;
      for(let i=0;i<count;i++){
        const o=i*3;
        if(age[i]>=1){p[o+1]=-100;continue;}
        age[i]+=dt;velocity[o+1]-=dt*9.81;
        p[o]+=velocity[o]*dt;p[o+1]+=velocity[o+1]*dt;p[o+2]+=velocity[o+2]*dt;
        if(p[o+1]<.1)age[i]=1;
        live++;
      }
      geom.attributes.position.needsUpdate=true;mesh.visible=!!live;
    }
  };
}
