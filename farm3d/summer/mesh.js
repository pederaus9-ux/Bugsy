// Ring sections are measured in each joint's rest space. Preserve the bind
// matrices and joint indices used by locomotion, contact IK and wardrobe.
import * as T from '../lib/three.module.min.js';
const V=T.Vector3, tau=Math.PI*2;
export function sculpt(card) {
  const bones=card.skeleton.bones, ids=new Map(bones.map((b,i)=>[b.name,i]));
  const rest=card.skeleton.boneInverses.map(m=>new V().setFromMatrixPosition(m.clone().invert()));
  const preserved=[],lids=[];
  let lid=null;
  const eyelid=level=>{lid=level};
  const xyz=[],rgb=[],skin=[],weights=[],faces=[],finish=[],breath=[];
  const tmp=new T.Color();
  function origin(name){
    const p=rest[ids.get(name)];if(!p)throw Error('Missing studio bone '+name);return p;
  }
  function point(bone,x,y,z,col,surface,amount=0){
    const id=ids.get(bone),p=rest[id];
    xyz.push(p.x+x,p.y+y,p.z+z);tmp.set(col);rgb.push(tmp.r,tmp.g,tmp.b);
    skin.push(id,0,0,0);weights.push(1,0,0,0);finish.push(surface);breath.push(amount);lids.push(lid===null?0:(y-lid));
  }
  // Sections [axis, lateral offset, vertical/depth offset, width, thickness].
  // Cubic interpolation keeps the contour tangent continuous at each section.
  function loft(bone,col,axis,rows,surface=1,n=18,steps=2,shape=null) {
    const start=xyz.length/3,last=rows.length-1,slices=steps*last;
    for(let j=0;j<=slices;j++){
      const k=Math.min(last-1,Math.floor(j/steps)),u=j/steps-k;
      const [a,x,y,w,h]=rows[k].map((v,i)=>{
        const A=rows[Math.max(0,k-1)][i],B=rows[k+1][i],C=rows[Math.min(k+2,last)][i];
        return v+u*.5*((B-A)+u*(2*A-5*v+4*B-C+u*(3*(v-B)+C-A)));
      });
      for(let i=0;i<n;i++){
        const t=i*tau/n,l=x+Math.max(.00005,w)*Math.cos(t),r=y+Math.max(.00005,h)*Math.sin(t);
        const v=axis==='y'?[l,a,2*y-r]:[l,r,a];
        if(shape)shape(v,t,j/slices);
        point(bone,...v,typeof col==='function'?col(...v,t):col,surface,bone==='body'&&axis==='z'?Math.sin(j/slices*Math.PI):0);
        if(j===0)continue;
        const m=start+(j-1)*n+i,q=start+(j-1)*n+(i+1)%n;
        faces.push(m,q,m+n,q,q+n,m+n);
      }
    }
    for(let i=1;i<n-1;i++){
      const end=start+slices*n;
      faces.push(start,start+i+1,start+i,end,end+i,end+i+1);
    }
  }
  function lens(b,c,[x,y,z],[w,h,d],s=0,n=12,angle=0){
    const rows=Array.from({length:9},(_,i)=>{
      const t=Math.PI*(i/8-.5);return [z+d*Math.sin(t),x,y,w*Math.cos(t),h*Math.cos(t)];
    });
    loft(b,c,'z',rows,s,n,1,angle?v=>{
      const dx=v[0]-x,dy=v[1]-y;
      v[0]=x+dx*Math.cos(angle)-dy*Math.sin(angle);v[1]=y+dy*Math.cos(angle)+dx*Math.sin(angle);
    }:null);
  }
  function line(b,c,pts,r,s=0,n=6,taper=.22) {
    const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)));
    const seg=(pts.length-1)*3,frames=curve.computeFrenetFrames(seg,false),start=xyz.length/3;
    for(let j=0;j<=seg;j++){
      const p=curve.getPointAt(j/seg),width=r*(1-(1-taper)*Math.pow(j/seg,2));
      for(let i=0;i<n;i++){
        const v=p.clone().addScaledVector(frames.normals[j],width*Math.cos(tau*i/n)).addScaledVector(frames.binormals[j],width*Math.sin(tau*i/n));
        point(b,v.x,v.y,v.z,c,s);
        if(!j)continue;
        const a=start+(j-1)*n+i,d=start+(j-1)*n+(i+1)%n;
        faces.push(a,d,a+n,d,d+n,a+n);
      }
    }
  }
  function copy(source,keep=()=>true,warp=null){
    const a=source.attributes,idx=source.index;
    const lut=new Map();
    for(let i=0;i<(idx?idx.count:a.position.count);i++){
      const j=idx?idx.getX(i):i;
      if(!keep(j))continue;
      if(!lut.has(j)){
        lut.set(j,xyz.length/3);preserved.push([xyz.length/3,new V().fromBufferAttribute(a.normal,j)]);
        const v=new V().fromBufferAttribute(a.position,j);
        const c=new T.Color().fromBufferAttribute(a.color,j),b=bones[a.skinIndex.getX(j)].name;
        const s=warp?warp(v,c,b,j):1;
        xyz.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b);
        finish.push(s);breath.push(0);lids.push(0);
        for(let k=0;k<4;k++){skin.push(a.skinIndex.getComponent(j,k));weights.push(a.skinWeight.getComponent(j,k))}
      }
      faces.push(lut.get(j));
    }
  }
  // Feather the overlaps in rest space. In a stride the elbows and knees
  // remain tied to their actual parents instead of poking through the chest.
  function bindEdge(name,parent,low,high,amount){
    const bone=ids.get(name),other=ids.get(parent);
    if(bone==null||other==null)return;
    const base=rest[bone].y;
    for(let i=0;i<xyz.length/3;i++){
      if(skin[4*i]!==bone||weights[4*i+1])continue;
      const f=T.MathUtils.clamp((xyz[3*i+1]-base-low)/(high-low),0,1);
      if(!f)continue;
      const alpha=f*f*(3-2*f)*amount;
      skin[4*i+1]=other;weights[4*i]=1-alpha;weights[4*i+1]=alpha;
    }
  }
  function bake(){
    const g=new T.BufferGeometry();
    for(const [name,a,n] of [['position',xyz,3],['color',rgb,3],['skinWeight',weights,4],['surface',finish,1],['inhale',breath,1],['lid',lids,1]]){
      g.setAttribute(name,new T.Float32BufferAttribute(a,n));
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
    g.setIndex(faces);g.computeVertexNormals();g.computeBoundingSphere();
    for(const [i,v] of preserved)g.attributes.normal.setXYZ(i,v.x,v.y,v.z);
    return g;
  }
  return {loft,lens,line,copy,bake,bindEdge,origin,eyelid};
}
