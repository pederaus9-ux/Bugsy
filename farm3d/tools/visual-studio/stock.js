// Full replacement skins for the small livestock and companions, articulated
// on the game's existing bones. Local -Z points towards the nose.
import {sculpt} from './mesh.js';
import * as T from './lib/three.module.min.js';
const ink=0x211a18,ivory=0xf2e7ce;
const sides=[-1,1];
function small(r,k,m){
  const {loft,lens,line}=m,sheep=k==='sheep',dog=k==='dog',cat=k==='cat',spec=r.spec;
  const coat=sheep?0xe2d7c3:dog?0xc58a4c:0x958979,face=sheep?0x403733:coat;
  const light=sheep?0x75645a:dog?0xe4b778:0xe3dfcf,dark=sheep?0x312826:dog?0x83532f:0x473c35;
  const size=dog?1:cat?.77:1.93, fur=sheep?2:cat?3:1;
  const scale=rows=>rows.map(row=>row.map(t=>t*size));
  // Loin, shoulder, barrel, tuck and haunch. The ewe carries the fleece
  // lower on the flanks, the cat has a deeper scapular notch and longer waist.
  const body=sheep?
    [[-.466,0,.06,.012,.04],[-.4,0,.044,.167,.205],[-.29,0,.024,.23,.266],[-.07,0,-.012,.26,.287],[.16,0,-.016,.277,.299],[.34,0,-.006,.238,.253],[.44,0,0,.145,.179],[.476,0,.015,.01,.029]]:
    scale([[-.269,0,.02,.01,.022],[-.226,0,.004,.075,.108],[-.159,0,-.01,.109,.153],[-.062,0,-.003,.11,.141],[.04,0,.009,.085,cat?.105:.099],[.145,0,.01,.102,.114],[.202,0,.007,.08,.097],[.25,0,.018,.005,.018]]);
  loft('body',coat,'z',body,fur,36,5,sheep?(v,a,t)=>{
    const ripple=.006*Math.sin(17*a+t*21)*Math.sin(31*t)+.004*Math.cos(23*a+32*t);
    v[0]+=ripple*Math.cos(a);v[1]+=ripple*Math.sin(a);
  }:null);
  loft('neck',face,'z',scale([[-.138,0,.024,.017,.032],[-.105,0,.024,.052,.058],[-.047,0,.012,.066,.076],[.026,0,-.015,.074,.083],[.096,0,-.042,.09,.097],[.152,0,-.046,.04,.08]]),sheep?1:fur,22,3);
  if(sheep){
    lens('neck',coat,[0,.006,.044],[.194,.178,.156],2,24);
    lens('tail',0xc6b799,[0,-.055,.042],[.067,.123,.062],2);
  }else{
    for(let i=0;i<r.tail.length;i++){
      const w=(dog?.039:.021)*(1-i*.13),end=-spec.tailDrop;
      loft('tail'+i,dog&&i===1?light:coat,'z',[[-.025,0,0,w*.65,w],[0,0,0,w,w*1.12],[.048,0,end*.56,w*.94,w],[.083,0,end,w*.86,w*.9],[.106,0,end*1.2,.001,.002]],fur,12);
    }
  }
  const snout=sheep?.147:dog?.145:.104;
  loft('head',face,'z',scale([[-snout,0,-.035,.018,.014],[-snout+.019,0,-.034,.042,.035],[-.083,0,-.013,.054,.052],[-.05,0,.005,.076,.074],[-.006,0,.012,.084,.078],[.046,0,.013,.065,.067],[.08,0,.01,.012,.018]]),cat?3:1,26,4);
  const h=(c,p,q,s=1,a=0)=>lens('head',c,p.map(t=>t*size),q.map(t=>t*size),s,14,a);
  const L=(c,ps,r,s=0)=>line('head',c,scale(ps),r*size,s);
  if(sheep)h(0xeee3cf,[0,.07,-.006],[.083,.039,.069],2);
  for(const side of sides){
    const ear='ear'+side;
    if(dog){
      loft(ear,dark,'y',[[-.159,side*.031,0,.005,.004],[-.12,side*.041,-.004,.017,.031],[-.055,side*.034,0,.021,.045],[.002,side*.013,.004,.025,.04],[.018,0,.002,.012,.02]],1);
    }else if(cat){
      loft(ear,dark,'y',[[-.034,0,.007,.028,.028],[0,0,.005,.024,.02],[.045,side*.012,0,.002,.002]],1);
      lens(ear,0xc48d79,[0,.004,-.011],[.013,.025,.005],0,10,-side*.24);
    }else{
      line(ear,dark,[[0,0,0],[side*.083,.023,.008],[side*.155,.001,.024]],.038,1,12);
      lens(ear,0xab8279,[side*.075,.023,-.02],[.065,.017,.013],0,12,-.1*side);
    }
    const x=side*(sheep?.074:.051),z=sheep?-.071:-.085;
    h(dark,[x,.017,z+.005],[.021,.018,.013],1,-side*.1);
    h(cat?0x93a45a:0x855428,[x,.017,z-.004],[.014,.012,.009],4);
    h(0x0b0a08,[x,.017,z-.009],cat?[.004,.011,.005]:sheep?[.013,.004,.006]:[.009,.01,.006],4);
    h(0xffffff,[x+.004*side,.021,z-.015],[.0035,.0035,.0027],4);
    if(!sheep)h(light,[side*.018,-.028,-snout+.034],[.034,.033,.033]);
    h(light,[side*.021,-.039,-snout+.016],[.025,.022,.024]);
    if(!sheep)for(let i=0;i<4;i++){
      L(0xbfb197,[[side*.029,-.035-i*.004,-snout],[side*.065,-.03-i*.008,-snout-.004],[side*(.105-i*.005),-.031-i*.014,-snout+.011]],cat?.0008:.00064);
    }
    L(ink,[[0,-.052,-snout],[side*.025,-.054,-snout+.006],[side*.045,-.038,-snout+.037]],.0016);
    if(sheep)h(ink,[side*.017,-.028,-snout-.005],[.007,.004,.004],4,.4*side);
  }
  if(!sheep)h(light,[0,-.04,-snout+.035],[.042,.028,.043]);
  if(!sheep)h(cat?0x9f6158:ink,[0,-.025,-snout-.005],[.024,.016,.014],4);
  for(let i=0;i<4;i++){
    const front=i<2,hip='hip'+i,knee='knee'+i,foot='hoof'+i,c=sheep?dark:coat;
    const u=spec.upper,d=spec.lower,a=sheep?.084:cat?.029:.044;
    loft(hip,coat,'y',[[-u-.009,0,0,a*.4,a*.46],[-u*.85,0,0,a*.65,a*.71],[-u*.42,0,front?.008:-.012,a*.89,a*1.04],[.014,0,0,a*1.06,a*1.31],[u*.65,0,0,a,a*1.26],[u,0,0,a*.38,a*.44]],fur,16);
    loft(knee,c,'y',[[-d-.012,0,0,a*.36,a*.38],[-d*.78,0,.002,a*.34,a*.4],[-d*.35,0,front?0:a*.42,a*.45,a*.52],[.004,0,0,a*.65,a*.68],[d*.15,0,0,a*.46,a*.48]],1,12);
    const f=sheep?.04:spec.hoof;
    lens(foot,c,[0,f*.21,0],[a*.47,f*.69,a*.49],1,10);
    for(let toe=0;toe<(sheep?2:3);toe++){
      lens(foot,sheep?0x231d1b:light,[(toe-(sheep?.5:1))*a*.36,-f*.32,-a*.24],[a*.23,f*.68,a*.74],sheep?0:1,10);
    }
  }
}
function hen(m){
  const {loft,lens,line}=m;
  const down=0xe4be8a,chest=0xc98644,wing=0x8b4628,red=0xb32920;
  loft('body',down,'z',[[-.187,0,.033,.01,.02],[-.134,0,.014,.085,.117],[-.042,0,-.018,.134,.142],[.072,0,-.019,.132,.136],[.15,0,-.01,.096,.097],[.212,0,.033,.012,.02]],5,26,4);
  loft('neck',chest,'y',[[-.131,0,.028,.085,.094],[-.078,0,.01,.095,.086],[.008,0,-.032,.055,.058],[.064,0,-.045,.05,.052],[.087,0,-.049,.032,.04]],5);
  lens('head',down,[0,.017,-.009],[.057,.065,.067],5,20);
  for(let i=0;i<5;i++)lens('head',red,[0,.077+.008*Math.sin(i),-.052+i*.022],[.009,.02+.008*Math.sin(i),.016],0,10);
  loft('head',0xd99c34,'z',[[-.13,0,-.004,.0002,.0003],[-.088,0,.01,.017,.014],[-.048,0,.007,.022,.018]],0,10);
  for(const sd of sides){
    lens('head',red,[sd*.016,-.032,-.058],[.011,.027,.013]);
    lens('head',0xbf773d,[sd*.045,.027,-.041],[.012,.016,.016]);
    lens('head',0xe79c2a,[sd*.055,.031,-.045],[.007,.011,.012],4);
    lens('head',ink,[sd*.059,.031,-.047],[.005,.007,.007],4);
    lens('head',0xffffff,[sd*.063,.034,-.048],[.002,.002,.002],4,6);
    const b='wing'+sd;
    for(let layer=0;layer<3;layer++)for(let f=0;f<7;f++){
      const p=layer*.013+f*.013;
      loft(b,[wing,0xc98648,0xe4ad71][layer],'z',[[-.094+f*.009,-sd*.04,-.087+p,.009,.011],[-.043+f*.012,sd*(.008+layer*.006),-.102+p,.017,.027],[.082+f*.008,sd*(-.011+layer*.007),-.106+p,.011,.023],[.144+f*.008,-sd*.058,-.095+p,.001,.003]],5,8,1);
    }
    const x=sd*.05;
    line('hip'+x,down,[[0,.06,0],[0,0,0],[0,-.09,0]],.041,5,10,.6);
    line('knee'+x,0xcc8231,[[0,.012,0],[0,-.03,0],[0,-.083,0]],.012,0,8,.72);
    for(let i=-1;i<=1;i++)line('foot'+x,0xc68a3e,[[0,0,0],[i*.012,-.026,-.016],[i*.028,-.032,-.061]],.006,0,6);
  }
  for(let i=-4;i<=4;i++){
    const a=i*.022;
    loft('body',i%2?0x493f37:0x302f2e,'z',[[.081,a,0,.012,.011],[.16,a,.063,.032,.054],[.24,a*.74,.122-Math.abs(a),.023,.055],[.29,a*.45,.165-Math.abs(a),.003,.007]],5,10);
  }
}

// Keep both large animals' existing muscle surfaces and multijoint weights.
// Add guard hairs, a layered mane, chin, lips, nose folds and heel detail.
function large(r,k,m) {
  const cow=k==='cow', {lens,line}=m;
  m.copy(r.card.geometry,()=>true,(v,c,b)=>{
    if(b.startsWith('eye'))return 4;
    if(b.startsWith('hoof'))return 0;
    if(cow&&b==='jaw')return 6;
    if(!cow&&b==='body'){
      v.y+=.034*Math.exp(-((v.z+.49)**2)/.052)*Math.max(0,v.y-1)*3;
      c.multiplyScalar(1+.14*Math.cos(v.z*6)*Math.cos(v.y*3));
    }
    return 1;
  });
  if(cow){
    for(const s of sides){
      line('jaw',0xa35f55,[[0,-.061,-.333],[.087*s,-.061,-.334],[.148*s,-.058,-.311],[.161*s,-.046,-.26]],.005);
      line('jaw',0xd8a195,[[.041*s,-.026,-.329],[.076*s,-.003,-.329],[.108*s,-.008,-.327],[.121*s,-.026,-.328]],.007);
      for(let i=0;i<9;i++)line('jaw',ivory,[[s*(.081+i*.008),-.06+i*.004,-.319],[s*(.12+i*.008),-.071+i*.005,-.349]],.001,0,4);
      for(let i=0;i<11;i++)line('head',0x36261d,[[s*.14,.07,-.13],[s*(.161+i*.002),.09,-.144+i*.002]],.002,0,4);
    }
    for(let i=0;i<25;i++){
      const x=(i-12)*.005;
      line('head',i%3?0xe8d7b6:0xb69d7e,[[x,.23,-.064],[x*.8,.261+.01*Math.cos(i),-.094],[x+.021,.193+.026*Math.sin(i*5),-.15]],.007,1,5);
    }
  }else{
    for(let i=0;i<62;i++){
      const u=i/61,z=.091-u*.51,y=.15+.203*Math.sin(u*1.85),s=i%5===0?-1:1;
      line('neck',i%4===0?0x452e22:0x211913,[[0,y-.02,z],[s*.042,y+.03,z+.018],[s*.087,y-.04,z+.044],[s*(.112+.025*Math.sin(i*6)),y-.134+.037*Math.sin(i*4),z+.08]],.011,1,5);
    }
    for(let i=0;i<18;i++){
      const x=.03*Math.sin(i*4.2);
      line('head',0x2b201b,[[x,.044,0],[x,.095,-.07],[x+.025,.012+.023*Math.sin(i),-.15]],.009,1,5);
    }
  }
  const tail=cow?2:5;
  for(let i=0;i<22;i++){
    const x=Math.cos(i*2.4)*.026,z=Math.sin(i*2.4)*.026;
    line('tail'+tail,0x302521,[[x,0,z],[1.33*x,-.128,z+.018],[2*x,-.252+.032*Math.sin(i),z+.053]],.007,1,5);
  }
}
const stock=new Map();
export function skinStock(r,k) {
  if(!stock.has(k)){
    const m=sculpt(r.card);
    if(k==='cow'||k==='horse')large(r,k,m);
    else if(k==='chicken')hen(m);
    else small(r,k,m);
    stock.set(k,m.bake());
  }
  const hitShape=r.card.geometry,hit=r.card.raycast;
  let bounds=null;
  // Keep selection at the original skinned outline even on the richer meshes.
  r.card.raycast=function(ray,hits){
    const drawing=this.geometry,sphere=this.boundingSphere;
    try{
      this.geometry=hitShape;this.boundingSphere=bounds;
      hit.call(this,ray,hits);bounds=this.boundingSphere;
    }finally{this.geometry=drawing;this.boundingSphere=sphere}
  };
  r.card.geometry=stock.get(k);
  r.card.boundingSphere=null;
}
