import * as T from './lib/three.module.min.js';
import {hardware} from './forged.js';

// Decorations are merged separately, so they never become tap or collision targets.
export function builders({box,beam,mergeStatic,M,std}){
  const iron=std({color:0x342e27,metalness:.66,roughness:.43});
  const bronze=std({color:0xae7446,metalness:.64,roughness:.38});
  function fit(parent,g){
    mergeStatic(g);
    g.traverse(o=>{if(o.isMesh){o.raycast=()=>{};o.castShadow=o.receiveShadow=true;}});
    g.name='Architectural details';parent.add(g);
  }
  function barn(root){
    const g=new T.Group(),doors=[new T.Group(),new T.Group()];
    for(const [group,material,positions,index] of hardware){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(index);
      geo.computeVertexNormals();
      const p=geo.attributes.position,uv=[];
      for(let i=0;i<p.count;i++)uv.push((p.getX(i)+p.getZ(i))*.5,p.getY(i)*.5);
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      const o=new T.Mesh(geo,({iron,bronze})[material]||M[material]);
      (group==='barn'?g:doors[group==='left'?0:1]).add(o);
    }
    for(let i=0;i<2;i++)fit(root.userData.doors[i],doors[i]);
    for(const s of [-1,1]){
      // Board and batten. Clear all doorways, windows and gable flashings.
      for(let j=-14;j<=14;j++){
        const x=j*.265,a=Math.abs(x),z=5.521*s;
        const top=a<2.75?7.43-.4*a:6.33-1.76*(a-2.75);
        const rib=(y0,y1)=>{if(y1>y0+.04)g.add(box(.042,y1-y0,.056,M.red,x,(y0+y1)/2,z));};
        if(s<0)rib(.67,top);
        else if(a<.9){rib(3.9,4.6);rib(6.23,top);}
        else if(a<2)rib(3.9,top);
        else if(a>2.27&&a<3.59){rib(.68,1.63);rib(3.15,top);}
        else rib(.68,top);
      }
      for(let j=-19;j<=19;j++){
        const z=j*.27;
        if(Math.abs(Math.abs(z)-2.6)<.71)continue;
        g.add(box(.047,3.47,.045,M.red,s*4.012,2.43,z));
      }
      // Standing seams and individual ridge flashings follow the two roof pitches.
      for(let j=-10;j<=10;j++){
        const z=j*.574;
        g.add(beam([4.51*s,3.86],[2.90*s,6.53],.046,.042,M.roof,z));
        g.add(beam([2.90*s,6.53],[0,7.709],.05,.042,M.roof,z));
      }
      g.add(box(.117,.12,11.95,M.roof,2.88*s,6.535,0));
      for(let j=0;j<12;j++)g.add(box(.134,.142,.88,M.roof,.078*s,7.676,j-.5*11));
    }
    fit(root,g);
  }
  function workshop(g){
    const d=new T.Group();
    for(const s of [-1,1]){
      const x=s*1.15;
      for(const z of [-1.53,1.53]){
        d.add(beam([0,3.94],[s*1.98,2.682],.114,.134,M.trim,z));
      }
      d.add(box(.048,.63,.059,M.trim,x,1.75,1.54),box(.71,.047,.063,M.trim,x,1.76,1.54));
      for(const t of [-1,1])d.add(box(.053,.66,.092,M.trim,x+t*.368,1.756,1.535));
      d.add(box(.115,1.82,.13,M.trim,s*.586,1.228,1.534));
      for(let j=-4;j<=4;j++)d.add(box(.045,2.24,.04,M.trim,1.705*s,1.5,j*.31));
      d.add(box(.85,.085,.238,M.fence,x,1.378,1.59));
      d.add(box(.85,.102,.14,M.trim,x,1.322,1.604));
    }
    d.add(box(3.65,.128,.37,M.roof,0,2.512,1.631));
    for(const y of [.6,1.82])d.add(box(.325,.06,.041,iron,-.44,y,1.556));
    d.add(box(.062,.182,.075,bronze,.383,1.15,1.56));
    fit(g,d);
  }
  return {barn,workshop};
}
