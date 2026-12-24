import {clad} from './presentation.js';
import * as T from '../lib/three.module.min.js';
import {atelier} from './fairground.js';

// Non-interactive ornament, batched in the owner's local coordinate space.
// No new primitive enters a station group or a pen's collision/placement data.
const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.81});
paint.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 timber;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;');
  sh.fragmentShader='varying vec3 timber;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grain=sin(dot(timber,vec3(14.8,111.,6.8))+2.8*sin(timber.x*3.2+timber.z*4.3));
    float pore=fract(sin(dot(floor(timber*125.),vec3(5.7,17.4,25.9)))*1971.2);
    diffuseColor.rgb*=.988+.038*grain+.064*(pore-.5);`);
};
const bulb=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,emissive:0xe68c31,emissiveIntensity:.23});
const pine=0x365e4b,teal=0x335970,cream=0xffedc3,brick=0x9c4533,oak=0xaa6e3f,light=0xd59a59,iron=0x2b363a,slate=0x414d53,
  brass=0xe2aa52,dark=0x462e23,white=0xfff6dd,clay=0xaf4c32,plum=0x744364,glass=0x3c5d62;
const tau=Math.PI*2,signs=[-1,1],unit=new T.SphereGeometry(1,7,4),ring=new T.TorusGeometry(1,.112,5,24);
let readQuality=()=> 'auto';
function fitDetail(mesh){
  const shape=mesh.geometry,counts=shape.userData,all=shape.index.count;
  if(counts.building===all)return;
  shape.computeBoundingSphere();
  const center=new T.Vector3(),eye=new T.Vector3();
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const q=readQuality();
    if(q==='maximum'){shape.setDrawRange(0,all);return}
    center.copy(shape.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
    eye.setFromMatrixPosition(camera.matrixWorld);
    const dist=Math.max(.1,eye.distanceTo(center)-shape.boundingSphere.radius*.26);
    const pixels=renderer.domElement.height*camera.projectionMatrix.elements[5]/(2*dist);
    const density=q==='battery'?1.7:q==='balanced'?1.22:1;
    shape.setDrawRange(0,pixels<25*density?counts.building:pixels<44*density?counts.fitted:all);
  };
  mesh.onBeforeShadow=()=>shape.setDrawRange(0,readQuality()==='maximum'?all:counts.building);
}
function bench(){
  const b=atelier(true),{box,shaft,part,cone}=b;
  let seed=17;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const mix=(c,a=.82)=>new T.Color(c).multiplyScalar(a+(1-a)*2*rand());
  const bead=(c,x,y,z,r,h=r,d=r,rot)=>part(unit,c,x,y,z,r,h,d,rot);
  const round=(c,x,y,z,r,w=r,h=r,rot)=>part(ring,c,x,y,z,r,w,h,rot);
  const lights=[],panes=[];
  const wrap=(g,name,drawShadow=true)=>{
    const done=(lit)=>{
      const m=b.cast(g,name+(lit?' lamps':''),lit);m.material=lit?bulb:paint;
      m.castShadow=!lit&&drawShadow;m.receiveShadow=!lit;m.userData.scenery=true;
      m.renderOrder=0;
      if(!lit)fitDetail(m);
    };
    done(false);
    if(lights.length||panes.length){
      for(const pane of panes)box(...pane);
      for(const a of lights)bead(0xffdb7d,...a);
      done(true);
    }
  };
  function lamp(x,y,z,r=.11){
    box(iron,x,y+.021,z,r*1.69,r*2.52,r*1.54);
    cone(iron,r*.21,r*1.6,r*.81,y+1.61*r,8,x,z);
    bead(brass,x,y+2.02*r,z,r*.31);
    lights.push([x,y,z+r*.53,r*.736,r*1.07,r*.56]);
    for(const s of signs)box(brass,x+s*r*.74,y,z+.79*r,r*.106,r*2.16,r*.17);
  }
  function window(x,y,z,w,h,frame=cream,shutters=null){
    box(dark,x,y,z,w+.086,h+.08,.09);
    panes.push([glass,x,y,z+.049,w,h,.043]);
    for(const s of signs){
      box(frame,x+s*w*.5,y,z+.088,.065,h+.115,.098);
      box(frame,x,y+s*h*.5,z+.088,w+.125,.066,.098);
      if(shutters){
        box(shutters,x+s*(w*.68+.073),y,z+.065,w*.33,h,.084);
        for(let i=0;i<6;i++)box(mix(shutters),x+s*(w*.68+.073),y+(i-2.5)*h*.154,z+.118,w*.307,.035,.042,[.27,0,0]);
      }
    }
    box(frame,x,y,z+.08,.033,h,.07);box(frame,x,y+.05,z+.08,w,.034,.07);
    box(oak,x,y-h*.5-.086,z+.086,w+.21,.086,.21);
  }
  function stone(x,y,z,w,h,n=5){
    const m=Math.ceil(w/.524);
    for(let j=0;j<n;j++){
      for(let i=0;i<m+(j%2);i++){
        const l=Math.max(0,(i-.5*(j%2))/m),r=Math.min(1,(i+1-.5*(j%2))/m);
        box(mix([0xa19784,0x908775,0xb8aa90,0x958270][(i+j*3)%4],.74),x+(l+r-1)*w/2,y+h*(j+.5)/n,z,(r-l)*w-.015,h/n-.014,.118+rand()*.066,[0,0,(rand()-.5)*.033]);
      }
    }
  }
  function garden(x,y,z,w,palette){
    box(dark,x,y,z,w,.19,.248);
    for(let k=0;k<2;k++)box(k?light:oak,x,y+.055-k*.093,z+.125,w+.029,.082,.036);
    for(const s of signs)box(iron,x+w*.395*s,y,z+.151,.042,.21,.046);
    for(let j=0;j<Math.ceil(8*w);j++){
      const px=x+w*(rand()-.5),h=y+.15+.14*rand();
      bead(mix(0x508334),px,h-.047,z,.125,.078,.123);
      bead(0x396529,px+.05,h-.091,z+.075,.077,.149,.076,[.65,0,.21]);
      const c=palette[j%palette.length];
      for(let i=0;i<4;i++)bead(c,px+Math.cos(i*1.57)*.044,h+.052+Math.sin(i*1.57)*.044,z+.076,.043,.043,.03);
      bead(0xffcf44,px,h+.047,z+.1,.022);
    }
  }
  function peak(x,y,z,w,h,d,color,trim=cream,count=12){
    const a=Math.atan2(h,w/2),len=Math.hypot(h,w/2);
    for(const k of signs){
      box(color,x+k*w/4,y+h/2,z,len+.028,.106,d,[0,0,-k*a]);
      for(let j=0;j<count;j++){
        const t=(j+.5)/count;
        box(mix(color),x+k*w/4,y+h/2+.065,z+(t-.5)*d,len+.044,.066,.039,[0,0,-k*a]);
      }
      box(trim,x+k*w/2,y-.049,z,.102,.178,d+.096);
      for(const e of signs)shaft(trim,[x+k*w/2,y,z+e*d*.5],[x,y+h,z+e*d*.5],.124,.114);
    }
    box(trim,x,y+h+.045,z,.124,.146,d+.13);
  }
  // A through ridge runs parallel to the feed line. The two pitches fall
  // towards the gutters, broken up by narrow standing seams and bargeboards.
  function ridge(x,y,z,w,h,d,color,trim){
    const a=Math.atan2(h,d/2),len=Math.hypot(h,d/2);
    for(const k of signs){
      const yaw=[k*a,0,0],edge=z+k*d/2;
      box(color,x,y+h/2,z+k*d/4,w,.112,len+.035,yaw);
      const count=Math.ceil(w/.484);
      for(let j=0;j<count;j++){
        const px=x+w*((j+.5)/count-.5);
        box(mix(color,.57),px,y+h/2+.065,z+k*d/4,.038,.053,len+.047,yaw);
      }
      box(trim,x,y,edge,w+.1,.169,.119);
      box(slate,x,y-.067,edge+k*.086,w+.136,.104,.112);
      for(const side of signs){
        shaft(trim,[x+side*w*.5,y,edge],[x+side*w*.5,y+h,z],.135,.153);
        if(d<2.5)continue;
        const px=x+side*(w*.5-.339);
        box(slate,px,(y-.09)*.5,edge,.082,y-.09,.079);
        for(const yy of [.38,1.364,y-.255])box(iron,px,yy,edge,.095,.047,.102);
      }
    }
    box(color,x,y+h+.055,z,w+.104,.115,.162);
  }
  function cupola(x,y,z,s,body,roof){
    box(body,x,y+.25*s,z,s*.92,s*.98,s*.92);
    for(const t of signs){
      box(iron,x,y+.39*s,z+t*.461*s,.64*s,.52*s,.04);
      box(iron,x+t*.461*s,y+.39*s,z,.04,.52*s,.64*s);
      for(let j=0;j<4;j++){
        box(body,x,y+(.16+j*.135)*s,z+t*.484*s,.65*s,.039*s,.068*s);
        box(body,x+t*.484*s,y+(.16+j*.135)*s,z,.068*s,.039*s,.65*s);
      }
    }
    box(cream,x,y+s*.748,z,s*1.13,.11*s,s*1.13);
    part(new T.CylinderGeometry(.062,.901,.654,4),roof,x,y+1.135*s,z,s,s,s,[0,.7854,0]);
    cone(brass,.018,.023,s*.559,y+1.623*s,8,x,z);
    bead(brass,x,y+1.906*s,z,s*.085);
  }
  // Open post caps and pin hinges. Never span a gap with a rail or a closed gate.
  function surround(edges,material,north=0,heavy=false){
    for(const [ax,az,bx,bz] of edges){
      const n=Math.max(1,Math.round(Math.hypot(bx-ax,bz-az)/3.65));
      for(let j=0;j<=n;j++){
        const x=ax+(bx-ax)*j/n,z=az+north+(bz-az)*j/n;
        const end=j===0||j===n,h=end?1.61:1.28,w=end?.191:.125;
        box(material,x,h/2,z,w,h,w);
        box(cream,x,h-.086,z,w+.046,.066,w+.046);
        part(new T.CylinderGeometry(.01,w*.91,.16,4),heavy?slate:oak,x,h+.045,z,1,1,1,[0,.785,0]);
        if(end){
          for(let i=0;i<2;i++)box(iron,x,.44+i*.52,z,w+.037,.077,w+.037);
          bead(brass,x,h+.129,z,.041);
        }
      }
    }
  }
  return {box,shaft,cone,part,bead,round,lamp,window,stone,garden,peak,ridge,cupola,surround,wrap,rand,mix};
}

// A raised central hay loft breaks the roof silhouette without placing posts
// across the feeding lane. The central opening is framed all the way through.
function loft(b,x,y,z,w,d,color,front){
  const {box,shaft,peak,round,window}=b;
  const e=z+d*.5;
  box(front,x,y+.51,z,w-.35,1.45,d-.25);
  peak(x,y+1.21,z,w,1.37,d,color,cream,10);
  for(const s of signs){
    for(let i=0;i<9;i++){
      const t=(i+.5)/9;
      box(i%2?front:b.mix(front),x+s*t*(w-.38)*.5,y+1.158+.633*(1-t),e-.143,(w-.38)/18+.004,1.305*(1-t),.113);
    }
    shaft(oak,[x+s*(w/2-.13),y+1.15,e],[x,y+2.45,e],.108,.113);
  }
  box(cream,x,y+1.17,e,w-.12,.12,.12);
  round(brass,x,y+1.73,e,.303);
  b.bead(iron,x,y+1.73,e-.01,.295,.295,.057);
  for(const h of [0,1])box(cream,x,y+1.73,e+.068,h?.053:.58,h?.58:.053,.038);
  window(x,y+.62,e-.08,1.4,.76,cream,front);
}
function roofTruss(b,x,y,z,w,h,color){
  const {shaft,box,bead}=b;
  for(const sign of signs){
    shaft(color,[x,y+h,z],[x+sign*w/2,y,z],.122,.142);
    shaft(color,[x,y+.04,z],[x+sign*w*.26,y+h*.47,z],.088,.109);
    for(let i=0;i<2;i++)bead(iron,x+sign*w*(i?.26:.45),y+(i?h*.47:.084),z+.083,.038);
  }
  box(color,x,y,z,w,.152,.161);
  box(color,x,y+h*.5,z,.097,h,.134);
}
function longhouse(b,kind,s){
  const {box,bead,shaft,peak,stone,window,cupola,lamp,garden,mix,rand}=b;
  const horse=kind==='horse',cow=kind==='cow',sheep=kind==='sheep';
  const {x,z,width:w,depth:d,height:y}=s,front=z+d*.5,back=z-d*.5;
  const roof=horse?0x303e43:cow?0x2c5b62:0x596972;
  const frame=horse?light:cow?cream:0xe9d5b5;
  const wall=horse?0x492f29:cow?0xa63e2a:0x7e765e;
  const rise=horse?1.54:cow?1.24:1.08;
  const bays=horse?4:5,step=w/bays,rowZ=back+.116;
  b.ridge(x,y+.201,z,w+.393,rise,d+.51,roof,frame);
  box(wall,x,y+.085,z,w+.074,.195,d+.119);
  // Weatherboard infill across the existing back wall. The open front stays clear.
  box(wall,x,y*.5,back+.057,w-.09,y,.136);
  for(let j=0;j<w/.21-1;j++){
    const px=x-w/2+.17+j*.21;
    box(mix(wall),px,y*.49,back+.141,.198,y*.98,.063);
    if(j%2===0)box(mix(frame,.72),px,y*.5,back-.089,.038,y,.036);
  }
  if(sheep)stone(x,.04,back+.162,w,.984,4);
  if(cow)stone(x,.13,back+.176,w,.58,3);
  for(let i=0;i<=bays;i++){
    const px=x-w/2+step*i;
    box(frame,px,y/2,rowZ+.17,.182,y,.174);
    box(frame,px,y+.068,z,.17,.191,d+.31);
    box(iron,px,y-.076,front+.1,.163,.098,.116);
    if(i===bays)continue;
    const mx=px+step*.5;
    if(!cow)window(mx,y-(horse?.992:.752),rowZ+.166,sheep?.83:1.213,sheep?.697:1.019,frame,sheep?pine:oak);
    if(horse){
      // Lower kick doors and diagonal braces are flush with the solid rear wall.
      for(const side of signs){
        const ex=mx+side*(step*.5-.263);
        box(oak,mx,side<0?.127:1.263,rowZ+.1,step-.302,.104,.079);
        shaft(oak,[ex,.18,rowZ+.1],[mx,1.211,rowZ+.1],.074,.086);
        box(iron,ex,1.092,rowZ+.146,.257,.077,.043);
        bead(brass,ex,1.095,rowZ+.176,.021);
        for(let j=0;j<3;j++)box(mix(oak),ex-side*.158,1.811+j*.195,rowZ+.116,.493,.123,.053,[.18,0,0]);
      }
    }
    if(cow){
      for(let j=0;j<5;j++)box(j%2?wall:iron,mx,1.72+j*.145,rowZ+.154,step-.253,.105,.114,[.29,0,0]);
    }
    for(const sign of signs){
      const edge=mx+sign*(step*.5-.1);
      shaft(frame,[edge,y+.047,front+.189],[mx+sign*step*.16,y+.67,front+.189],.104,.129);
    }
    // Projecting vent gables close into the long roof on both sides.
    for(let j=-7;j<=7;j++){
      const r=1-Math.abs(j/8),high=.081+.558*r;
      box(mix(horse?0x713823:wall),mx+j*(step-.16)/15,y+.136+high/2,front+.112,(step-.16)/15+.004,high,.104);
      if(Math.abs(j)<4)box(frame,mx+j*.183,y+.17+high*.415,front+.188,.057,high*.82,.081);
    }
    for(const side of signs){
      const len=step*.5-.084;
      box(roof,mx+side*len*.5,y+.5,front-.464,Math.hypot(len,.576),.072,1.499,[0,0,-side*Math.atan2(.576,len)]);
      shaft(frame,[mx+side*len,y+.222,front+.288],[mx,y+.809,front+.288],.088,.098);
    }
    if(i%2===0)lamp(mx,y-.085,front+.196,.114);
    if(i<bays-1)garden(px+step,y+.118,front+.184,.83,sheep?[0xb19bee,white]:[0xd95546,0xffcd56]);
  }
  for(const k of signs){
    const a=x+k*(w/2+.041);
    for(let i=0;i<29;i++){
      const t=(i-14)/14,hh=.19+(1-Math.abs(t))*rise;
      box(mix(wall),a,y+hh/2,z+t*d*.482,.102,hh,d/29);
    }
    for(const offset of [-.39,.39])shaft(frame,[a+k*.082,y+.145,z],[a+k*.082,y+.53,z+d*offset],.131,.146);
    box(frame,a+k*.068,y+.134,z,.141,.194,d+.14);
    box(frame,a+k*.082,y+rise*.5,z,.143,rise,.149);
    // Stone-socked end bents occupy only the existing outer post line.
    for(const edge of [front-.124,back+.129]){
      box(horse?oak:frame,a-k*.157,y*.5,edge,.232,y,.236);
      for(let j=0;j<3;j++)box(mix(0x95866f),a-k*.157,.116+j*.211,edge,.31,.195,.336);
      shaft(horse?oak:frame,[a-k*.157,y-.724,edge],[a-k*1.079,y-.023,edge],.121,.14);
    }
  }
  if(horse){
    loft(b,x,y+.88,z+.044,4.66,d+.81,roof,0x75432a);
    for(const k of signs){
      cupola(x+w*.33*k,y+rise+.24,z,.869,cream,0x69948a);
      for(const t of signs){
        const px=x+k*(w*.32+t*1.088);
        box(oak,px,y+.36,front+.21,.172,.59,.196);
        bead(brass,px,y+.363,front+.322,.047);
      }
    }
    roofTruss(b,x,y+.47,front+.565,4.41,1.283,light);
  }
  if(cow){
    // A louvred roof monitor vents the entire length of the milking hall.
    box(brick,x,y+rise+.365,z,w*.8,.52,1.43);
    for(const k of signs)for(let i=0;i<3;i++)
      box(i%2?0x263336:cream,x,y+rise+.256+i*.149,z+k*.734,w*.795,.088,.078);
    b.ridge(x,y+rise+.663,z,w*.825,.421,1.87,roof,cream);
    for(const k of signs)cupola(x+k*w*.31,y+rise+1.083,z,1.083,cream,0xa26939);
    for(let j=0;j<24;j++)box(cream,x+(j/23-.5)*w*.786,y+rise+.421,z+.806,.061,.53,.067);
    for(let i=0;i<2;i++)roofTruss(b,x+w*(i?-.278:.278),y+.223,front+.242,4.21,.626,cream);
  }
  if(sheep){
    // Moss green dormers and masonry chimney pots on the lower sheep byre.
    for(let j=-1;j<=1;j++){
      const px=x+j*w*.295;
      box(pine,px,y+1.096,z+.759,1.548,.877,1.357);
      peak(px,y+1.543,z+.81,1.842,.533,1.654,slate,cream,8);
      roofTruss(b,px,y+1.508,z+1.607,1.662,.516,cream);
      window(px,y+1.153,z+1.468,1.034,.53,cream);
    }
    for(let j=0;j<9;j++)box(mix(0x947d64),x+w*.404,y+.689+j*.206,z,.781,.197,.653);
    box(slate,x+w*.404,y+2.44,z,.916,.169,.78);
    for(const k of signs)b.cone(clay,.118,.155,.396,y+2.711,10,x+w*.404+k*.195,z);
    for(let j=0;j<58;j++){
      const px=x+(rand()-.5)*w;
      bead(mix(0x798649),px,y+.177,front+.122,.22+rand()*.1,.044+rand()*.077,.116);
    }
  }
}
function aviary(b,coop){
  const {box,round,peak,shaft,bead,garden,cupola,window,lamp}=b;
  const {x,z}=coop.position,face=z+2.528;
  for(const k of signs){
    box(pine,x+k*3.024,1.54,z,.128,1.88,5.026);
    for(let j=-7;j<=7;j++)box(cream,x+k*3.098,1.51,z+j*.311,.071,1.668,.046);
    shaft(cream,[x,3.061,face+.264],[x+k*3.247,2.304,face+.264],.137,.099);
    shaft(pine,[x+k*.109,2.39,face+.246],[x+k*1.358,2.73,face+.246],.112,.083);
    box(cream,x+k*3.27,2.348,z,.116,.119,5.55);
  }
  box(pine,x,2.321,face+.155,6.29,.137,.147);
  cupola(x,3.143,z,.921,cream,pine);
  round(brass,x,2.64,face+.267,.197);
  bead(iron,x,2.64,face+.22,.198,.197,.043);
  for(const dx of [-.2,1.9]){
    for(const s of signs)box(pine,x+dx+s*.808,1.311,face+.152,.146,1.289,.121);
    box(pine,x+dx,1.984,face+.183,1.759,.156,.145);
    for(let j=-4;j<=4;j++){
      box(j%2?cream:0x698445,x+dx+j*.191,2.107,face+.307,.189,.054,.598,[.314,0,0]);
      bead(j%2?cream:0x698445,x+dx+j*.191,2.005,face+.577,.101,.097,.055);
    }
  }
  window(x-2.084,1.8,face+.106,1.062,.538,cream,pine);
  garden(x-2.084,1.29,face+.187,1.422,[0xd54847,white,0xffb544]);lamp(x+.859,1.963,face+.263);
  // Top-hinged nesting box on the sheltered side.
  for(let j=-1;j<2;j++){
    box(pine,x+3.153,1.342,z+j*1.182,.356,.596,1.067);
    box(brick,x+3.227,1.687,z+j*1.182,.492,.073,1.119,[0,0,-.18]);
    box(brass,x+3.333,1.455,z+j*1.182,.059,.096,.264);
  }
}

function smallholding(b,kind,l){
  const {box,bead,shaft,round,cone,mix}=b;
  const bed=l.stations.find(s=>s.kind==='bed');
  if(!bed)return;
  const [x,,z]=bed.dock,[w,d]=l.bedSize;
  const dog=kind==='dog',linen=dog?0x43657b:0xae6551;
  // Keep the original mattress at the care contact height. Add a rolled
  // blanket and piping on the back edge only, opposite the access path.
  for(let i=0;i<13;i++){
    const px=x+w*.059*(i-6);
    bead(i%3?linen:cream,px,.17,z-d*.4,w*.051,.09,d*.097);
  }
  for(const k of signs)for(let i=0;i<10;i++)
    box(mix(oak),x+w*.5*k,.065,z+d*.092*(i-4.5),.046,.086,.089*d);
  // Fitted wicker baskets leave the entire approach edge open.
  for(let j=0;j<45;j++){
    const a=tau*j/45;
    bead(mix(linen),x+w*.437*Math.sin(a),.127,z+d*.421*Math.cos(a),w*.088,.068,d*.098);
  }
  for(let j=0;j<30;j++){
    const angle=k=>Math.PI*(.42+1.16*k/30),px=k=>x+w*.49*Math.sin(angle(k)),pz=k=>z+d*.481*Math.cos(angle(k));
    const h=.16-.062*Math.cos(angle(j));
    if(j%2===0)box(oak,px(j),h*.5,pz(j),.036,h,.04);
    for(let k=0;k<4;k++)shaft(mix(k%2?light:oak),[px(j),h*(.25+k*.23),pz(j)],[px(j+1),h*(.25+k*.23),pz(j+1)],.04);
  }
  for(const s of l.stations.filter(s=>s.kind!=='bed')){
    const [cx,y,cz]=s.contact;
    round(s.kind==='feed'?brass:teal,cx,y+.015,cz,.237,.189,.19,[Math.PI/2,0,0]);
    box(linen,cx,y*.5,cz+.26,.259,y*.75,.02);
    bead(cream,cx,y*.5,cz+.275,.05,.034,.014);
    for(const k of [-1,0,1])bead(cream,cx+k*.044,y*.5+.039,cz+.273,.018);
  }
}
function dress(yard,kind){
  const b=bench(),l=yard.layout;
  if(kind==='cow'){
    const base=yard.components.shelter[2].position;
    longhouse(b,kind,{x:-3.6+base.x,z:-13.25+base.z,width:20.8,depth:3.9,height:2.86});
    const {x,z}=yard.components.robot[0].position;
    b.peak(x-3.25,2.72,z-11.3,2.72,.696,4.37,teal,white,14);
    b.peak(x,2.903,z-11.3,2.43,.58,2.33,teal,white,8);
    roofTruss(b,x-3.25,2.74,z-9.06,2.68,.671,cream);
    for(const side of signs){
      b.round(dark,x+side*.725,1,z-11.3,.699,.699,.283,[0,Math.PI/2,0]);
      b.lamp(x-3.25+side*1.023,2.42,z-9.13,.112);
    }
    const f=yard.components.feedBunk[0].position;
    b.peak(f.x-8.2,2.414,f.z-8.52,5.783,.427,1.792,brick,white,14);
    b.surround(l.fenceSegments,cream,-yard.group.position.z,true);
  }else if(kind==='chicken'){
    aviary(b,yard.components.coop[0]);
    b.surround(l.fenceSegments,pine);
  }else if(l.polygon){
    longhouse(b,kind,l.shelter);
    b.surround(yard.fences,kind==='horse'?dark:0x897452,0,true);
    for(const s of l.stations)if(s.kind!=='bed'){
      const [x,y,z]=s.contact,w=kind==='horse'?.72:.533,d=kind==='horse'?.55:.42;
      for(const side of signs){
        b.box(oak,x,y,z+side*d*.5,w+.056,.051,.039);
        b.box(dark,x+side*w*.5,y,z,.042,.052,d);
        b.box(iron,x+side*w*.373,y/2,z+d*.5+.014,.059,y,.028);
      }
    }
    for(const s of l.stations)if(s.kind==='bed'){
      const [x,,z]=s.dock;
      for(let i=0;i<35;i++){
        const px=x+(b.rand()-.5)*l.bedSize[0]*.89,pz=z+(b.rand()-.5)*l.bedSize[1]*.921;
        b.box(b.mix(0xc69a48),px,l.bedSurface+.011,pz,.19,.018,.023,[0,b.rand()*3,.1]);
      }
    }
  }else smallholding(b,kind,l);
  b.wrap(yard.group,'Homestead '+kind);
}
export function settlements(read,preset,quality){
  readQuality=quality;
  const attached=new WeakSet();
  return ()=>{
    const yards=read();
    for(const kind of ['chicken','cow','horse','sheep','cat','dog']){
      const yard=yards[kind];
      if(!yard?.group.visible||attached.has(yard.group))continue;
      clad(yard.group);dress(yard,kind);attached.add(yard.group);
    }
    const p=preset();bulb.emissiveIntensity=p.night?.867:p.sunEl<19?.341:.018;
  };
}
function awning(b,x,y,z,w,c,n=11){
  for(let i=0;i<n;i++){
    const dx=x-w*.5+w*(i+.5)/n,col=i%2?white:c;
    b.box(col,dx,y,z,w/n+.001,.059,.478,[.335,0,0]);
    b.bead(col,dx,y-.122,z+.214,.51*w/n,.117,.041);
  }
  for(const s of signs)b.shaft(iron,[x+s*w*.47,y-.314,z-.183],[x+s*w*.47,y-.072,z+.171],.037);
}
function stacks(b,x,y,z,colour){
  for(let i=0;i<9;i++){
    b.box(i%3?b.mix(colour):b.mix(0x93402e),x,y+.113*i,z,.496,.106,.489);
    b.box(0xb48067,x+(i%2?.076:-.098),y+.113*i,z+.243,.021,.105,.012);
  }
  for(const dx of [-.125,.125])b.cone(0x8f432d,.083,.115,.228,y+1.105,12,x+dx,z);
  b.box(iron,x,y+.97,z,.574,.089,.559);
}
export function trades(g,id){
  const b=bench(),{shaft,box,round,peak,cone,bead,window,cupola,garden,rand}=b;
  const accent={bakery:brick,feedmill:pine,dairy:teal,loom:plum,sugarmill:0x80582f,kitchen:0x4d7040}[id];
  const field=id==='feedmill'||id==='sugarmill';
  if(id==='bakery'||id==='kitchen'){
    stacks(b,.85,3.183,-.724,id==='bakery'?brick:0xc47746);
    awning(b,0,2.356,1.771,3.473,accent);
  }
  if(id==='bakery'){
    box(brick,-.777,3.852,-.462,.56,1.13,.588);
    cone(slate,.18,.422,.23,4.466,12,-.777,-.462);
    for(const k of signs)for(let j=-1;j<2;j++){
      const x=k*1.161+j*.217;
      bead(0xcd8135,x,1.533,1.678,.11,.089,.132,[0,.12*j,0]);
      shaft(cream,[x-.053,1.592,1.772],[x+.072,1.568,1.762],.018);
    }
    for(let j=0;j<10;j++)for(const k of signs)
      box(j%2?brick:0xb9553e,k*1.656,.421+j*.19,1.484,.19,.167,.144);
  }else if(id==='feedmill'){
    // Tall grain elevator, top pulley house with framed clerestory.
    box(0x93542d,0,4.121,-.54,1.615,1.621,1.698);
    peak(0,4.92,-.54,2.059,.775,2.115,pine,cream,9);
    roofTruss(b,0,4.939,.538,1.968,.763,light);
    window(0,4.438,.334,.776,.536,cream,pine);
    for(let j=-4;j<=4;j++)box(0xc78045,.816,4.086,-.55+j*.179,.063,1.589,.042);
    for(const k of signs){
      box(cream,k*.79,4.169,.338,.086,1.487,.091);
      for(let j=0;j<3;j++){
        const x=k*(.887+.275*j);
        bead(0xae8b53,x,.546,1.661,.159,.232,.13);
        cone(0xc39c67,.072,.044,.083,.755,9,x,1.662);
      }
    }
  }else if(id==='dairy'){
    cupola(0,3.995,.003,1.193,white,teal);
    for(let j=-4;j<=4;j++)for(const k of signs)box(cream,1.02*k,3.41,j*.388,2.373,.078,.048,[0,0,-k*.56]);
    awning(b,0,2.368,1.713,1.548,teal,7);
    for(const s of signs){
      const x=s*1.162;
      cone(0x9eb1ae,.195,.211,.558,.635,16,x,1.74);
      cone(0xbac9c3,.104,.198,.123,.953,16,x,1.74);
      cone(slate,.134,.134,.044,1.034,16,x,1.74);
      round(iron,x,.788,1.74,.219,.219,.133,[Math.PI/2,0,0]);
    }
  }else if(id==='sugarmill'){
    // Twin fluted copper boiling vessels with vent caps and return pipes.
    for(const s of signs){
      const x=.698*s;
      cone(0x924e29,.404,.462,1.473,3.801,24,x,-.582);
      cone(0xc7883d,.027,.472,.569,4.796,24,x,-.582);
      for(const y of [3.781,4.348,4.505])round(brass,x,y,-.582,.452,.452,.178,[Math.PI/2,0,0]);
      cone(iron,.067,.069,.287,5.042,12,x,-.582);
      for(let j=-1;j<=1;j++)shaft(oak,[x+j*.079,.36,1.653],[x+j*.123,1.198,1.641],.062);
    }
    shaft(brass,[-.697,4.256,-.582],[.697,4.256,-.582],.103);
  }else if(id==='loom'){
    // A long clerestory admits north light above the weaving room.
    box(plum,0,3.987,-.117,1.14,.862,2.826);
    peak(0,4.398,-.117,1.549,.428,3.1,0x72344f,cream,11);
    for(const s of signs){
      box(glass,.583*s,4.047,-.119,.063,.499,2.596);
      for(let j=-4;j<=4;j++)box(cream,.621*s,4.047,-.115+j*.305,.072,.53,.049);
      const x=s*1.142;
      for(let i=0;i<7;i++){
        const k=(i+1)%3;
        box([plum,0xc0695f,cream][k],x+(i-3)*.099,1.056,1.727,.099,.713,.051);
        shaft(cream,[x+(i-3)*.099,.686,1.728],[x+(i-3)*.099,.596,1.738],.021);
      }
    }
    window(0,4.038,1.316,.604,.388,cream);
  }else{
    for(const k of signs){
      garden(k*1.152,1.326,1.687,.838,[0xdd6449,white,0xd59f2b]);
      for(let i=0;i<5;i++)bead(0x628248,k*1.161+(rand()-.5)*.631,1.548,1.673,.066,.174,.086);
    }
    box(0x658466,-.843,3.653,.234,1.032,.81,1.415);
    peak(-.843,4.021,.264,1.304,.441,1.659,0x89362c,cream,6);
    window(-.843,3.712,.954,.633,.476,cream);
  }
  for(const s of signs){
    const a=s*1.638;
    box(accent,a,1.44,1.502,.143,2.23,.159);
    box(iron,a,.523,1.515,.158,.227,.172);
    if(field)garden(s*1.142,1.329,1.651,.839,[white,0xebaa3f]);
    b.lamp(s*.701,1.999,1.682,.068);
    shaft(accent,[s*.61,2.766,1.58],[s*1.532,2.885,1.58],.107);
  }
  b.wrap(g,'Trade '+id);
}
export function market(g){
  const b=bench();
  awning(b,0,2.091,.74,2.924,clay,12);
  for(const s of signs){
    b.lamp(1.26*s,1.834,.584,.086);
    b.box(pine,1.327*s,.566,.541,.118,1.112,.105);
  }
  for(let j=-2;j<=2;j++){
    const x=j*.463;
    b.box(dark,x,.99,.303,.44,.068,.368);
    b.box(oak,x,1.048,.482,.439,.105,.046);
    for(let k=0;k<5;k++){
      const u=x-.16+.08*k,v=1.107+.028*Math.sin(k*3.36);
      b.bead([0xe79535,0x8fad45,0xb8392d,0xebae4c,0x96507b][j+2],u,v,.389,.048,.05,.061);
      b.bead(pine,u+.009,v+.042,.389,.021,.018,.029);
    }
    b.box(pine,x,.527,.556,.427,.615,.054);
    b.box(cream,x,.779,.604,.162,.066,.038);
  }
  b.wrap(g,'Produce stand');
}
