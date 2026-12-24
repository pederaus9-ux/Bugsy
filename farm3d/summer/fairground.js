import {verge} from './meadow.js';
import * as T from '../lib/three.module.min.js';

// Scenic pieces use local coordinates. Bake their transforms once, including normals,
// then submit a single vertex-coloured mesh per moving assembly.
const tau=2*Math.PI,V=T.Vector3, up=new V(0,1,0);
export function atelier(sortBySize=false){
  const post=new T.BoxGeometry(), ball=new T.SphereGeometry(1,12,8);
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide});
  const lamp=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const transform=new T.Object3D(),v=new V(),normal=new T.Matrix3(),paint=new T.Color();
  let xyz=[],norm=[],rgb=[],face=[],accents=[],fine=[];
  function part(geo,col,x,y,z,w=1,h=1,d=1,rotation=null){
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    transform.quaternion.identity();
    if(rotation?.isQuaternion)transform.quaternion.copy(rotation);
    else if(rotation)transform.rotation.set(...rotation);
    transform.updateMatrix();normal.getNormalMatrix(transform.matrix);
    const p=geo.attributes.position,n=geo.attributes.normal,base=xyz.length/3;
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(transform.matrix);xyz.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();norm.push(v.x,v.y,v.z);
      paint.set(typeof col==='function'?col(i,p):col);rgb.push(paint.r,paint.g,paint.b);
    }
    // Keep complete primitives together. A draw range can omit details
    // smaller than a few projected pixels without dropping a wall or a rail.
    const span=sortBySize?Math.max(w,h,d)*(geo.type==='SphereGeometry'?2:1):Infinity;
    const indices=span<.144?fine:span<.328?accents:face;
    if(geo.index)for(const i of geo.index.array)indices.push(base+i);
    else for(let i=0;i<p.count;i++)indices.push(base+i);
  }
  const oval=(...a)=>part(ball,...a),box=(...a)=>part(post,...a);
  function shaft(c,a,b,width,depth=width){
    const p=new V(...a),q=new V(...b),n=q.clone().sub(p),r=new T.Quaternion().setFromUnitVectors(up,n.clone().normalize());
    part(post,c,...p.lerp(q,.5).toArray(),width,n.length(),depth,r);
  }
  const cone=(c,t,b,h,y,n=24,x=0,z=0)=>part(new T.CylinderGeometry(t,b,h,n),c,x,y,z);
  function cast(parent,name,glow=false){
    const geo=new T.BufferGeometry();
    for(const [key,a] of [['position',xyz],['color',rgb],['normal',norm]])geo.setAttribute(key,new T.Float32BufferAttribute(a,3));
    if(sortBySize){
      geo.userData.building=face.length;
      geo.userData.fitted=face.length+accents.length;
      geo.setIndex(face.concat(accents,fine));
      accents=[];fine=[];
    }else geo.setIndex(face);
    const m=new T.Mesh(geo,glow?lamp:mat);
    m.name=name;m.raycast=()=>{};m.receiveShadow=!glow;
    parent.add(m);xyz=[];norm=[];rgb=[];face=[];
    return m;
  }
  return {part,oval,box,shaft,cone,cast};
}
function ridge(island,b,rand,foliage){
  const {part,box,shaft,cast}=b;
  const height=(x,z)=>{
    const r=Math.hypot(x*.74,z);
    return 7-.009*r*r+Math.min(1,r*.076)*(.42*Math.sin(.34*x+.36*z)+.36*Math.cos(.33*z-.16*x));
  };
  const path=z=>Math.sin((z-4)*.31)*Math.min(6,z*.38)+.24*Math.max(0,z-5);
  const geo=new T.PlaneGeometry(100,78,135,115);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position,c=new T.Color(),palette=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=height(x,z),d=Math.abs(x-path(z));
    p.setY(i,y);
    const patch=Math.sin(x*.34+z*.24)+Math.sin(z*.91+x*.4)*.55+rand()*.72;
    const wheat=(x<-10||x>14)&&z<13&&z>-15;
    c.set(wheat?(Math.sin(z*3+x*.28)>.1?0xb99b48:0xd2aa5b):patch>1?0x7b994c:patch>.1?0x6e9346:0x588240);
    if(Math.hypot(x,z)<5.3||z>0&&d<1.5+rand()*.28)c.set(d<.56?0xab915d:0xcfaf73);
    palette.push(c.multiplyScalar(.73+rand()*.34).clone());
  }
  geo.computeVertexNormals();
  part(geo,i=>palette[i],0,0,0);
  // The cart track descends from the actual doorway. Post tops follow the slope.
  for(const side of [-1,1]){
    let prev=null;
    for(let i=0;i<17;i++){
      const z=5+i*1.46,x=path(z)+side*2.1,y=height(x,z);
      box(0x4a372d,x,y+.57,z,.106,1.32,.116);
      if(prev)for(const h of [.48,1.01])shaft(0x906844,[prev.x,prev.y+h,prev.z],[x,y+h,z],.096);
      prev={x,y,z};
    }
  }
  for(let i=0;i<2;i++){
    const x=i?11:-9,z=i?-6:-4.5,y=height(x,z),s=i?.84:1;
    box(0x975344,x,y+.88,z,5.1*s,3.5,3.48);
    for(const k of [-1,1]){
      box(0x71362e,x,y+3.14,z+k,5.8*s,.2,2.45,[k*.45,0,0]);
      for(let j=0;j<3;j++)box(0x524336,x+k*1.32*s,y+1.28+j*.35,z+1.749,.86,.29,.08);
    }
    box(0xf5dcbc,x,y+2.58,z+1.77,5.2*s,.13,.14);
    box(0x543328,x,y+1.15,z+1.76,1.23,2.34,.11);
    box(0x614e45,x+1.29,y+3.87,z, .45,1.7,.47);
  }
  const xyz=[],normal=[],uv=[],rgb=[],idx=[];
  const card=(x,y,z,width,hue,w,a)=>{
    const q=xyz.length/3,cos=Math.cos(a),sin=Math.sin(a);
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const half=(u*2-1)*width*(1-v*.34);
      xyz.push(x+cos*half,y+w*v,z+sin*half);
      normal.push(.52*sin,.78,-.52*cos);uv.push(u,v);
      const shade=hue*(.57+.43*v);
      rgb.push(.45*shade,.64*shade,.47*shade);
    }
    idx.push(q,q+1,q+2,q+2,q+3,q);
  };
  for(let i=0;i<154;i++){
    const x=(rand()-.5)*91,z=rand()*37-21;
    if((Math.abs(x)<16&&z>1)||Math.abs(x)<6||((Math.abs(x)<15)&&z>-12))continue;
    const h=rand()*7+2.2,y=height(x,z),factor=.46+rand()*.44,broad=i%3===1;
    box(0x543d2b,x,y+.33*h,z,.036*h,h*.78,.038*h);
    for(let k=0;k<6;k++){
      const f=k/6,r=h*(broad?.27:.32-f*.22)*(.91+rand()*.22);
      for(let j=0;j<3;j++)card(x+rand()*.72,y+h*(.23+f*.63),z+rand()*.72,r,factor,h*.4,j*1.047+.37*k+rand()*.37);
    }
  }
  for(let i=0;i<860;i++){
    const x=(rand()-.5)*56,z=rand()*29-6,d=Math.abs(x-path(z));
    if(d<1.7||Math.hypot(x,z)<6.1)continue;
    const f=.43+rand()*.7,y=height(x,z);
    card(x,y-.08,z,.71*f,.88,.86*f,rand()*Math.PI);
    card(x,y-.08,z,.72*f,.95,.82*f,rand()*Math.PI);
    if(i%2===0)continue;
    for(let j=0;j<3;j++)box([0xffc553,0xc6584d,0xffe7b9,0x9879b7][i%4],x+.25*rand(),y+f*(.62+.41*rand()),z+rand()*.26,.115,.135,.133);
  }
  const leaves=new T.BufferGeometry();
  for(const [key,value,n]of [['position',xyz,3],['normal',normal,3],['uv',uv,2],['color',rgb,3]])
    leaves.setAttribute(key,new T.Float32BufferAttribute(value,n));
  leaves.setIndex(idx);
  const hedges=new T.Mesh(leaves,new T.MeshLambertMaterial({vertexColors:true,map:foliage.map,alphaTest:.4,side:T.DoubleSide}));
  hedges.name='Foxglove hedges';hedges.raycast=()=>{};island.add(hedges);
  cast(island,'Wheat, pasture and cart track');
}
function windmill(scene,b,rand,foliage){
  const {oval,shaft,box,cone,cast,part}=b;
  const wood=0x573a2c,lime=0xfff0c9,iron=0x2b4249,copper=0x44716c,tile=0xbb5039;
  const island=new T.Group();
  island.name='Foxglove Ridge';island.position.set(-43,0,-156);island.rotation.y=.23;scene.add(island);
  // No solid structure or obstacle inside the live farm's 109 m placement boundary.
  ridge(island,b,rand,foliage);
  box(wood,0,8.41,4.31,1.89,3.12,.56);
  for(const x of [-1,1])box(lime,x*.94,8.44,4.56,.15,3.17,.16);
  for(let k=-3;k<=3;k++)box(0x7b4631,k*.234,8.37,4.61,.204,2.94,.095);
  for(const y of [7.6,9.46])box(iron,0,y,4.67,1.69,.13,.086);
  box(lime,0,10.02,4.57,2.15,.19,.28);
  cone(0xb9a386,3.95,4.42,3.7,8.36,32);cone(lime,2.48,3.96,9.9,15.12,32);
  for(let i=0;i<32;i++){
    const a=tau*i/32,s=Math.sin(a),c=Math.cos(a);
    for(const k of [2.5,3.16,3.75])box(wood,s*k,10.75,c*k,.69,.19,1.38,[0,a,0]);
    if(i%2===0){
      shaft(wood,[s*3.98,8.75,c*3.98],[s*5.04,10.75,c*5.04],.19);
      box(wood,s*5,11.32,c*5,.12,1.35,.12);
    }
    for(const y of [11.25,11.92])box(wood,s*5,y,c*5,1.04,.105,.14,[0,a,0]);
    if(i%4===0){
      for(const y of [13.7,17.25]){
        const r=4-(y-10.1)*.15;
        box(wood,s*r,y,c*r,1.0,1.75,.39,[0,a,0]);
        for(const u of [-1,1])for(const j of [-1,1])box(0x91c6c5,s*(r+.21)+c*.21*u,y+.365*j,c*(r+.21)-s*.21*u,.335,.64,.085,[0,a,0]);
        box(tile,s*r,y-.92,c*r,1.38,.18,.85,[0,a,0]);
      }
    }
  }
  cone(wood,5.24,5.1,.32,10.73,32);cone(wood,2.7,2.68,.34,19.88);
  cone(iron,3.11,2.81,.42,20.23);cone(copper,2.63,3.1,1.05,20.95);
  cone(copper,.91,2.66,1.68,22.25);cone(iron,.12,.94,.58,23.36);
  cone(wood,.08,.08,1.4,24);oval(0xe9a13f,0,24.75,0,.28,.3,.28);
  box(wood,0,20.34,3,1.05,1.09,2.45);
  cast(island,'Limewashed mill and gallery');
  for(let j=0;j<4;j++){
    const a=j*tau/4,c=Math.cos(a),s=Math.sin(a);
    const sail=(x,y,z,w,h,d,col)=>box(col,c*x-s*y,s*x+c*y,z,w,h,d,[0,0,a]);
    sail(0,5.58,0,.24,11.3,.34,wood);
    for(let k=0;k<4;k++)sail(.37+k*.53,7.42,0,.079,7.28,.115,wood);
    for(let k=0;k<15;k++)sail(.94,3.91+k*.51,.05,2.29,.095,.125,wood);
    for(let k=0;k<7;k++){
      sail(.92,4.44+k*1.02,.084,1.77,1,.05,k%2?0xf1d49b:0xffe6b6);
      sail(.92,4.39+k*1.02,.121,1.86,.039,.03,0xba9665);
    }
    sail(.92,10.48,.156,1.81,.49,.04,tile);
    sail(.92,9.87,.156,1.81,.16,.04,tile);
  }
  oval(tile,0,0,.18,.93,.93,.49);oval(0xe4bb53,0,0,.61,.45,.45,.22);
  const rotor=cast(island,'Four reefed canvas sails');rotor.position.set(0,20.35,4.47);
  rotor.rotation.z=-.74;
  return rotor;
}
function balloon(scene,b,hues,x,y,z){
  const {part,shaft,cone,cast}=b;
  const levels=[[.53,1.45],[.69,2.04],[1.51,2.94],[2.4,4.13],[2.87,5.31],[2.93,6.44],[2.7,7.32],[2.26,8],[1.47,8.52],[.78,8.78],[.09,8.84]];
  for(let k=0;k<16;k++){
    const a=k*tau/16,mesh=new T.PlaneGeometry(1,1,5,10),p=mesh.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=(i%6)/5,[r,h]=levels[Math.floor(i/6)],v=(u+k)*tau/16,w=r*(1+.047*Math.sin(u*Math.PI));
      p.setXYZ(i,Math.sin(v)*w,h,Math.cos(v)*w);
    }
    mesh.computeVertexNormals();
    part(mesh,i=>(Math.floor(i/6)===3||Math.floor(i/6)===8)?0xffd580:hues[k%hues.length],0,0,0);
    if(k%4===0)shaft(0x382b24,[Math.sin(a)*.51,.18,Math.cos(a)*.51],[Math.sin(a)*.67,2,Math.cos(a)*.67],.043);
  }
  cone(0x7b4a28,.74,.55,.86,0,12);cone(0x4f321f,.75,.76,.14,.42,12);
  cone(0x482b18,.63,.61,.15,1.46,16);
  const m=cast(scene,'Silk and wicker');m.position.set(x,y,z);
  return m;
}
function garlands(scene,b){
  const {shaft,part,cast,oval}=b;
  const shape=new T.Shape();shape.moveTo(-.215,0);shape.lineTo(0,-.56);shape.lineTo(.215,0);
  const cloth=new T.ShapeGeometry(shape),g=new T.Group();scene.add(g);
  for(const s of [-1,1]){
    const f=x=>4.92-1.1*Math.sin(x*Math.PI/4.3)-.16*x;
    for(let i=0;i<16;i++){
      const x=i*.256;
      shaft(0x39291e,[x*s,f(x),5.99],[(x+.256)*s,f(x+.256),5.99],.032);
      if(i%2)part(cloth,[0xe76946,0xf9c54a,0x439080,0xffefd0][(i>>1)%4],s*x,f(x),6,.94,.9,1,[.15,0,Math.atan((f(x+.1)-f(x))/.1)*s]);
    }
  }
  cast(g,'Harvest pennants');
  for(let i=-14;i<=14;i++){
    const z=i*.39;
    for(const s of [-1,1])oval(0xffda68,s*4.37,3.55-.19*Math.cos(z*1.13),z,.076,.106,.076);
  }
  const bulbs=cast(g,'Honey light bulbs',true);
  return {g,bulbs};
}
// Fitted cedar planters, staggered phlox, and two fan trellises at the entrance.
// The hanging baskets and brackets stay above the foundation ledge.
function espalier(scene,b,rand){
  const {oval,shaft,box,cast,part}=b;
  const terracotta=0x934834,trim=0xeeb17c,cedar=0x905539;
  for(const s of [-1,1]){
    const cx=s*2.94;
    for(let i=0;i<3;i++)box(i===1?0xad6641:cedar,cx,1.237+i*.11,5.86,1.54,.105,.078);
    for(const dx of [-.733,.733]){
      box(trim,cx+dx,1.33,5.695,.08,.34,.4);
      shaft(0x283e37,[cx+dx*.72,.94,5.55],[cx+dx*.72,1.21,5.88],.069);
      for(let k=0;k<3;k++)oval(0x402a22,cx+dx*.89,1.237+k*.11,5.906,.022,.022,.015);
    }
    box(terracotta,cx,1.26,5.71,1.46,.33,.26);
    box(trim,cx,1.54,5.88,1.56,.062,.11);
    box(0x37281e,cx,1.48,5.72,1.45,.05,.28);
    for(let i=0;i<6;i++)shaft(cedar,[s*3.7,.59,5.61],[(3.29+.138*i)*s,3.8,5.61],.025);
    for(let i=0;i<9;i++)box(cedar,3.71*s,.71+i*.368,5.627,.49+i*.033,.036,.035);
  }
  cast(scene,'Cedar garden boxes');
  const leaf=new T.SphereGeometry(1,6,4);
  function bloom(x,y,z,r,col){
    for(let j=0;j<6;j++){
      const a=tau*j/6;
      part(leaf,col,x+r*Math.cos(a),y+r*Math.sin(a),z-.28*r*Math.sin(a),r*.95,r*.62,r*.39,[0,0,a]);
    }
    part(leaf,0xf6bb32,x,y,z+r*.33,r*.67,r*.67,r*.48);
  }
  for(const s of [-1,1]){
    const palette=[0xffeed2,0xdb4162,0xff7d6c,0xffb21f,0xd33242];
    for(let j=0;j<26;j++){
      const x=2.94*s+1.25*(rand()-.5),y=1.56+rand()*.32,z=5.78+rand()*.12;
      shaft(0x45713d,[x,1.45,z],[x,y,z],.015);
      for(let k=0;k<6;k++){
        const a=tau*k/6+rand();
        part(leaf,[0x2f5820,0x49922e,0x689e40][k%3],x+.074*Math.cos(a),y-.067+rand()*.06,z+.091*Math.sin(a),.112,.038,.069,[rand(),a,-.33]);
      }
      bloom(x,y,z+.056,.035+rand()*.033,palette[j%5]);
    }
    for(let j=0;j<3;j++){
      let p=[3.72*s,.67,5.68];
      for(let k=0;k<18;k++){
        const q=[(3.77+.123*Math.sin(.91*k+2*j))*s,.8+.17*k,5.696+.066*Math.sin(.74*k+j)];
        shaft(0x365721,p,q,.024);p=q;
        part(leaf,k%2?0x649535:0x385419,q[0]+.064*(k%2?1:-1),q[1],q[2],.129,.072,.042,[-.34,j*.4,k%2?.57:-.55]);
        if((j*4+k)%5===1)bloom(q[0],q[1],q[2]+.07,.044,k%2?0xe48072:0xfff1c8);
      }
    }
  }
  return cast(scene,'Climbing roses and phlox');
}
function crest(scene,b){
  const shape=new T.Shape();
  for(let i=0;i<10;i++){
    const a=i*tau/10,r=i%2?.139:.268;
    shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
  }
  shape.closePath();
  const g=new T.Group();scene.add(g);g.name='County fair crest';
  b.oval(0x233931,0,6.73,5.75,.396,.396,.072);
  b.part(new T.TorusGeometry(.364,.028,9,44),0xffd690,0,6.73,5.788);
  b.cast(g,'Medallion');
  b.part(new T.ExtrudeGeometry(shape,{depth:.052,bevelSize:.018,bevelThickness:.014,bevelSegments:2}),0xffffff,0,6.73,5.824);
  const m=b.cast(g,'Embossed star');
  m.material=m.material.clone();m.material.metalness=.52;m.material.roughness=.34;
  let last;
  return n=>{
    if(n===last)return;
    g.visible=!!n;last=n;
    if(n)m.material.color.set([0,0xe9955e,0xf0f7ff,0xffcc4b][n]);
  };
}
function swifts(scene,b){
  const g=new T.Group();scene.add(g);
  const shape=new T.Shape();shape.moveTo(0,0);
  shape.quadraticCurveTo(.32,.17,.68,-.12);
  shape.lineTo(.33,-.09);shape.lineTo(.14,-.21);shape.lineTo(0,-.15);shape.closePath();
  b.oval(0x253537,0,0,0,.068,.074,.292);
  b.oval(0xc3b9a1,0,-.043,.046,.058,.047,.178);
  for(const s of [-1,1])b.shaft(0x243542,[0,0,-.16],[.102*s,0,-.43],.038,.04);
  b.cast(g,'Swallow');
  const wing=new T.ShapeGeometry(shape,6);
  for(const s of [-1,1]){
    b.part(wing,0x1a2c38,0,0,.047,s,1,1,[Math.PI/2,0,0]);
    b.cast(g,'Scythe wing');
  }
  const flock=[g,g.clone(),g.clone()];
  scene.add(flock[1],flock[2]);
  return (t,visible)=>{
    flock.forEach((m,i)=>{
      m.visible=visible;
      if(!visible)return;
      const a=t*.38+i*.112,d=19+2*i,h=t*1.46+i,w=Math.max(.05,Math.sin(t*1.33+i));
      m.position.set(-4+Math.sin(a)*d,10+i+1.3*Math.sin(h*.73),-3+Math.cos(a)*d*.66);
      m.rotation.set(.17*Math.cos(h*.73),Math.atan2(Math.cos(a),-.66*Math.sin(a)),.24*Math.sin(a*1.3+i),'YXZ');
      m.children[1].rotation.z=-(m.children[2].rotation.z=.17+w*.73*Math.sin(t*23+2*i));
    });
  };
}
export function fairground({scene,G,preset,foliage}){
  let seed=184721;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const b=atelier(),rotor=windmill(scene,b,random,foliage),flags=garlands(scene,b);
  const flowers=verge(scene,random),garden=espalier(scene,b,random),birds=swifts(scene,b),badge=crest(scene,b);
  const fleet=[balloon(scene,b,[0xa32e23,0xe65035,0xffefe2,0xffcf73],-31,15,-48),
    balloon(scene,b,[0x256664,0x4da7a2,0xffecb4,0xffce68],-2,23,-71),
    balloon(scene,b,[0x375f83,0x8ea7c1,0xe0b159,0xffe4bb],-65,23,-91)];
  const centers=fleet.map(m=>m.position.clone());
  return (t,rewards,medal)=>{
    badge(medal);
    t=G.reducedMotion()?0:t;
    const sky=preset(),eco=G.PREFS.quality==='battery';
    flowers(t,sky,eco,G.PREFS.quality==='maximum');
    garden.visible=!sky.snow&&!eco;
    birds(t,!sky.night&&!sky.rain&&!sky.snow&&!eco);
    rotor.rotation.z=-.74+t*.172;
    flags.g.visible=rewards[0];flags.bulbs.visible=rewards[1];
    for(let i=0;i<3;i++){
      const m=fleet[i];m.visible=i===0||rewards[2]||rewards[3];
      m.position.x=centers[i].x+Math.sin(t*.044+i)*10;
      m.position.y=centers[i].y+Math.sin(t*.23+i)*.8;
      m.rotation.y=i+t*.042;m.rotation.z=.026*Math.cos(t*.35+i);
    }
  };
}
