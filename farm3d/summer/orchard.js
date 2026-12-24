import * as T from '../lib/three.module.min.js';
const V=T.Vector3;
function randomStream(seed){
  let n=(seed*27883+103)>>>0;
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
}
// Secondary growth uses the original branch endpoints. Winter keeps the fine
// twigs, and the same parent transform handles moving and clearing the tree.
export function coppice(sway,top,tips,seed,bark){
  if(seed>=201&&seed<=204)return;
  const r=randomStream(seed),pos=[],uv=[],idx=[];
  const wood=(base,dir,len,root,tip)=>{
    const head=base.clone().addScaledVector(dir,len),n=5,start=pos.length/3;
    const axis=new V().crossVectors(dir,new V(1,0,0)).normalize(),side=new V().crossVectors(dir,axis);
    for(let k=0;k<=n;k++){
      const t=k*Math.PI*2/n;
      const offset=axis.clone().multiplyScalar(Math.cos(t)).addScaledVector(side,Math.sin(t));
      for(let j=0;j<2;j++){
        const p=(j?head:base).clone().addScaledVector(offset,j?tip:root).sub(sway.position);
        pos.push(p.x,p.y,p.z);uv.push(k/n*root*4,j*len*.6);
      }
      if(k){
        const a=start+2*k-2;idx.push(a,a+2,a+1,a+1,a+2,a+3);
      }
    }
    return head;
  };
  for(const start of [top,...tips.slice(1)]){
    const phi=Math.atan2(start.z,start.x);
    for(let j=0;j<3;j++){
      const a=phi+j*2.4-.7+r()*.8,reach=.41+r()*.56;
      const dir=new V(Math.cos(a),.42+r()*1.8,Math.sin(a)).normalize();
      const near=wood(start,dir,reach*.66,.051,.028);
      const last=wood(near,dir.clone().add(new V(.2,.23,-.19)).normalize(),reach*.48,.029,.014);
      for(let j=0;j<4;j++){
        const b=a+j*1.97;
        const forkDir=dir.clone().multiplyScalar(.78).add(new V(Math.cos(b),.33+r(),Math.sin(b))).normalize();
        const fork=wood(j===0?near:last,forkDir,.18+r()*.46,.019,.006);
        wood(fork,forkDir.add(new V(-.5,.38,.28)).normalize(),.11+.18*r(),.006,.001);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const mesh=new T.Mesh(g,bark);
  mesh.name='Winter branchwork';mesh.raycast=()=>{};mesh.receiveShadow=true;sway.add(mesh);
}
// Conifer windbreaks sit past the clearing. Each crown is a stack of
// swept, interleaved spray cards, coloured by their distance into the crown.
export function windbreak(scene,foliage){
  const r=randomStream(851),p=[],n=[],uv=[],colors=[],idx=[];
  const g=new T.BufferGeometry();
  for(let i=0;i<34;i++){
    const a=(i+.4*r())*Math.PI*2/34,depth=89+r()*32,h=5.2+r()*6.8;
    const density=6+Math.floor(r()*11),spread=.22+r()*.26;
    for(let j=0;j<density;j++){
      const angle=a+(r()-.5)*spread,d=depth+r()*16;
      const x=d*Math.sin(angle),z=d*Math.cos(angle),height=h*(.59+r()*.57);
      const levels=8,lean=(r()-.5)*.132,broad=r()>.66;
      for(let k=0;k<levels;k++){
        const f=k/(levels-1),w=(broad?.39-.21*f+.099*Math.sin(f*3.14):.337-f*.249)*height*(.86+r()*.34);
        for(let side=0;side<3;side++){
          const phi=side*1.0472+.49*k+r()*.46,c=Math.cos(phi),s=Math.sin(phi);
          const b=p.length/3,green=.26+r()*.34;
          for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
            const half=(2*u-1)*w*(1-v*.53);
            p.push(x+half*c+lean*f*height,(.98*f+.32*v)*height-2,z+half*s);
            n.push(Math.sin(phi)*.42,.8,-Math.cos(phi)*.42);
            uv.push(u,v);
            const tint=green*(.65+.28*v+.12*f);
            colors.push(tint*.48,tint*.57,tint*.73);
          }
          idx.push(b,b+1,b+2,b,b+2,b+3);
        }
      }
    }
  }
  for(const [key,data,size] of [['position',p,3],['normal',n,3],['color',colors,3],['uv',uv,2]]){
    g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  }
  g.setIndex(idx);
  const m=new T.MeshLambertMaterial({map:foliage.map,alphaTest:.45,vertexColors:true,side:T.DoubleSide});
  const grove=new T.Mesh(g,m);grove.name='Conifer windbreak';grove.raycast=()=>{};scene.add(grove);
  return {grove,m};
}
