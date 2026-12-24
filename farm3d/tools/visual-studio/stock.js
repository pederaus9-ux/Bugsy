// Full replacement skins for the small livestock and companions, articulated
// on the game's existing bones. Local -Z points towards the nose.
import {sculpt} from './mesh.js';
const ink=0x211a18,ivory=0xf2e7ce;
const sides=[-1,1];
function small(r,k,m){
  const {loft,lens,line}=m,sheep=k==='sheep',dog=k==='dog',cat=k==='cat',spec=r.spec;
  const coat=sheep?0xe2d7c3:dog?0xc58a4c:0x958979,face=sheep?0x3d3129:coat;
  const light=sheep?0x75645a:dog?0xd7a15c:0xc9bd9e,dark=sheep?0x312826:dog?0x83532f:0x473c35;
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
      const tip=i===r.tail.length-1,tail='tail'+i;
      if(tip&&dog){
        loft(tail,coat,'z',[[-.028,0,-.009,.028,.031],[0,0,.003,.031,.036],[.067,0,.024,.03,.044],[.134,.004,.047,.023,.033],[.189,.013,.044,.014,.022],[.23,.027,.033,.002,.004]],1,14,3);
        // The retriever's fringe hangs from the underside of the moving tail.
        for(let j=0;j<17;j++){
          const v=j/17,z=.174*v,x=.016*Math.sin(j*2.43),y=.04*v;
          line(tail,j%3?light:0xe6bd7f,[[x,y,z],[x,y-.026,z+.037],[x*.8,y-.078+.045*v,z+.073]],.014,1,7,.045);
        }
      }else if(tip){
        loft(tail,dark,'z',[[-.023,0,-.007,w*.62,w],[0,0,0,w,w],[.051,0,end*.59,w,w],[.094,0,end*.86,w*.89,w],[.133,.003,end*.67,w*.72,w*.78],[.145,.004,.014,.003,.004]],fur,12,3);
      }else{
        loft(tail,coat,'z',[[-.025,0,0,w*.65,w],[0,0,0,w,w*1.12],[.048,0,end*.56,w*.94,w],[.083,0,end,w*.86,w*.9],[.106,0,end*1.2,.001,.002]],fur,12);
      }
    }
  }
  const snout=sheep?.147:dog?.145:.111;
  loft('head',face,'z',scale([[-snout,0,-.035,.018,.014],[-snout+.019,0,-.034,.042,.035],[-.083,0,-.013,sheep?.062:cat?.05:.054,.052],[-.05,0,.005,sheep?.069:.076,.074],[-.006,0,.012,.084,.078],[.046,0,.013,.065,.067],[.08,0,.01,.012,.018]]),cat?3:1,26,4);
  const h=(c,p,q,s=1,a=0)=>lens('head',c,p.map(t=>t*size),q.map(t=>t*size),s,14,a);
  const L=(c,ps,r,s=0)=>line('head',c,scale(ps),r*size,s);
  if(sheep){
    h(0xe1d4bc,[0,.064,.004],[.082,.032,.068],2);
    for(let i=0;i<16;i++){
      const a=6.283*i/16;
      h(i%3?0xe4d8c7:0xd4c6ac,[.066*Math.cos(a),.07+.006*Math.sin(a*5),.003+.053*Math.sin(a)],[.021,.022,.018],2);
    }
    h(0x635249,[0,-.037,-.122],[.043,.029,.034]);
    h(0x362f2e,[0,-.028,-.143],[.025,.013,.015],4);
    L(ink,[[0,-.028,-.159],[0,-.042,-.156],[0,-.055,-.145]],.0019);
  }
  if(dog){
    h(0xd4a568,[0,-.048,-.108],[.039,.027,.047]);
    h(dark,[0,-.049,-.117],[.042,.011,.041]);
  }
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
    const x=side*(sheep?.060:cat?.040:.043),z=sheep?-.061:cat?-.080:-.077;
    h(face,[x*.95,.013,z+.012],[.023,.023,.02],1);
    L(sheep?face:dog?0x985f2b:0x605543,[[x*.53,.018,z+.003],[x,.028,z-.003],[x+side*.019,.021,z+.015]],cat?.0033:.0042,1);
    if(cat){
      for(let j=0;j<3;j++){
        const a=side*(.009+j*.009);
        L(0x514536,[[a,.046+.004*j,-.069+.003*j],[a*1.12,.067,-.054+.003*j],[a*1.34,.082,-.03+.004*j]],.0047,1);
      }
      L(0x544237,[[side*.053,.012,-.073],[side*.069,.006,-.057],[side*.079,.011,-.037]],.0032,1);
      h(0xb6a488,[side*.049,-.012,-.06],[.022,.022,.018]);
    }else if(dog){
      h(0xdca35c,[side*.038,.035,-.072],[.014,.007,.009]);
      L(0x96653a,[[side*.018,-.016,-.132],[side*.024,-.004,-.106],[side*.029,.004,-.089]],.004,1);
    }
    m.eyelid(.015*size);
    h(ink,[x,.015,z],[.015,.011,.009],1,-side*.13);
    h(cat?0x889348:0x66381d,[x,.015,z-.003],[.012,.009,.009],4);
    h(0x0b0a08,[x,.015,z-.008],cat?[.0055,.008,.005]:sheep?[.011,.003,.005]:[.008,.008,.006],4);
    h(0xfff8db,[x+.003,.019,z-.013],[.0031,.0031,.0022],4);
    m.eyelid(null);
    if(!sheep){
      h(light,[side*.016,-.03,-snout+.029],[cat?.022:.028,cat?.018:.024,.025]);
      h(light,[side*.019,-.039,-snout+.016],[cat?.019:.021,cat?.015:.018,.019]);
    }
    if(!sheep)for(let i=0;i<4;i++){
      L(0xbfb197,[[side*.029,-.035-i*.004,-snout],[side*.065,-.03-i*.008,-snout-.004],[side*(.105-i*.005),-.031-i*.014,-snout+.011]],cat?.0008:.00064);
    }
    L(ink,[[0,-.052,-snout],[side*.025,-.054,-snout+.006],[side*.045,-.038,-snout+.037]],.0016);
    if(sheep)h(ink,[side*.014,-.026,-snout-.008],[.008,.0035,.005],4,.45*side);
  }
  if(!sheep)h(light,[0,-.045,-snout+.036],[cat?.031:.041,.02,.037]);
  if(cat){
    loft('head',0x8a514b,'y',scale([[-.033,0,-.115,.002,.002],[-.023,0,-.115,.013,.008],[-.019,0,-.114,.014,.005]]),4,14);
    L(ink,[[0,-.029,-.115],[0,-.04,-.115],[0,-.052,-.111]],.0013);
  }
  if(dog){
    h(ink,[0,-.022,-snout-.005],[.022,.014,.014],4);
    for(const s of sides)h(0x100f0f,[s*.011,-.023,-snout-.016],[.005,.003,.003],0);
  }
  for(let i=0;i<4;i++){
    const front=i<2,hip='hip'+i,knee='knee'+i,foot='hoof'+i,c=sheep?dark:coat;
    const u=spec.upper,d=spec.lower,a=sheep?.084:cat?.028:.04;
    loft(hip,coat,'y',[[-u-.009,0,0,a*.4,a*.46],[-u*.85,0,0,a*.65,a*.71],[-u*.42,0,front?.008:-.012,a*.89,a*1.04],[.014,0,0,a*1.06,a*1.31],[u*.44,0,0,a*.866,a*1.164],[u*.693,0,0,a*.27,a*.369]],fur,16);
    loft(knee,c,'y',[[-d-.012,0,0,a*.36,a*.38],[-d*.78,0,.002,a*.34,a*.4],[-d*.35,0,front?0:a*.42,a*.45,a*.52],[.004,0,0,a*.65,a*.68],[d*.15,0,0,a*.46,a*.48]],1,12);
    m.bindEdge(hip,'body',-u*.236,u*.52,.965);
    m.bindEdge(knee,hip,-d*.28,.012,.52);
    const f=sheep?.04:spec.hoof;
    lens(foot,c,[0,f*.21,0],[a*.47,f*.69,a*.49],1,10);
    for(let toe=0;toe<(sheep?2:3);toe++){
      lens(foot,sheep?0x231d1b:light,[(toe-(sheep?.5:1))*a*.36,-f*.32,-a*.24],[a*.23,f*.68,a*.74],sheep?0:1,10);
    }
  }
}
function hen(m){
  const {loft,lens,line}=m;
  const down=0xd59952,chest=0xc37f38,wing=0x643422,red=0xac2720;
  loft('body',down,'z',[[-.207,0,.04,.009,.02],[-.143,0,.016,.083,.097],[-.052,0,-.015,.125,.123],[.072,0,-.016,.123,.128],[.15,0,.008,.092,.096],[.217,0,.055,.012,.02]],5,26,4);
  loft('neck',(x,y)=>y<-.032?down:chest,'y',[[-.131,0,.032,.071,.074],[-.078,0,.019,.085,.081],[.008,0,-.032,.055,.058],[.064,0,-.045,.05,.052],[.087,0,-.049,.032,.04]],5);
  lens('head',down,[0,.017,-.009],[.057,.065,.067],5,20);
  // Overlapping golden cape feathers follow the breast rather than the wing.
  for(let row=0;row<2;row++)for(let i=0;i<22;i++){
    const a=(i+row*.5)*6.2831853/22,x=Math.cos(a),z=Math.sin(a);
    const y=-.062+row*.041+.004*Math.sin(i*3.67);
    const r=.086-.016*row,p=.011-.028*row;
    // Round the tip and roll each vane onto the neck surface.
    loft('neck',[0xd79951,0xd0944b,0xe0a254,0xc98945][(i+row)%4],'y',[
      [y-.029,0,0,.003,.002],[y-.024,0,0,.009,.004],[y-.008,0,0,.013,.007],
      [y+.011,0,0,.012,.006],[y+.035,0,0,.006,.004]
    ],5,8,2,v=>{
      const u=v[0],d=r-(v[1]-y)*.276+v[2];
      v[0]=x*d-z*u;v[2]=p+z*d+x*u-(v[1]-y)*.61;
    });
  }
  for(let i=0;i<5;i++)lens('head',red,[0,.077+.008*Math.sin(i),-.052+i*.022],[.009,.02+.008*Math.sin(i),.016],0,10);
  loft('head',0xd99c34,'z',[[-.13,0,-.004,.0002,.0003],[-.088,0,.01,.017,.014],[-.048,0,.007,.022,.018]],0,10);
  for(const sd of sides){
    lens('head',red,[sd*.011,-.023,-.058],[.01,.023,.013]);
    lens('head',0xbf773d,[sd*.045,.027,-.041],[.012,.016,.016]);
    lens('head',0xe79c2a,[sd*.055,.031,-.045],[.007,.011,.012],4);
    lens('head',ink,[sd*.057,.031,-.051],[.006,.007,.009],4);
    lens('head',0xffffff,[sd*.059,.034,-.059],[.002,.002,.002],4,6);
    const b='wing'+sd;
    for(let layer=0;layer<3;layer++)for(let f=0;f<7;f++){
      const p=layer*.014+f*.013;
      loft(b,[wing,0x964627,0xca8442][layer],'z',[[-.094+f*.009,-sd*.04,-.087+p,.009,.011],[-.043+f*.012,sd*(.004+layer*.004),-.105+p,.014,.022],[.082+f*.008,sd*(-.013+layer*.007),-.095+p,.011,.02],[.2-f*.003-layer*.021,-sd*.064,-.055+p,.001,.003]],5,8,1);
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
    if(b.startsWith('eye')||(!cow&&b==='head'&&c.r<.016))return 4;
    if(!cow&&b==='head'){
      const head=m.origin('head');
      const y=v.y-head.y,z=v.z-head.z;
      const along=-.643*y-.766*z,up=.766*y-.643*z;
      const stripe=Math.exp(-(((v.x-head.x+.006*Math.sin(51*along))/.021)**2));
      if(up>.016&&along>.056&&along<.381)c.lerp({r:.86,g:.74,b:.59},stripe*(1-Math.sin(along*5)*.31));
    }
    if(b.startsWith('hoof'))return 0;
    if(cow&&b==='jaw'){
      const o=m.origin(b),a=Math.abs(v.x-o.x),h=v.y-o.y,z=v.z-o.z;
      // Narrow the upper bridge, swell the chin, curve the soft nose pad back at its edges.
      const near=Math.max(0,Math.min(1,(-z-.17)*6.1));
      v.x=o.x+(v.x-o.x)*(1-.10*near);
      v.y+=near*((h+.06)*.2-.009*(a/.15)**2);
      v.z+=near*.028*(a/.17)**2;
      if(c.r>c.g*1.16)c.multiplyScalar(.81+.075*Math.sin(123*v.x+Math.sin(v.y*57)));
      return 6;
    }
    if(!cow&&b==='body'){
      v.y+=.034*Math.exp(-((v.z+.49)**2)/.052)*Math.max(0,v.y-1)*3;
      c.multiplyScalar(1+.14*Math.cos(v.z*6)*Math.cos(v.y*3));
    }
    return 1;
  });
  if(cow){
    for(const s of sides){
      line('jaw',0x6f4137,[[0,-.065,-.335],[.078*s,-.063,-.33],[.133*s,-.061,-.295],[.154*s,-.049,-.256]],.0046);
      line('jaw',0xd09684,[[.038*s,-.023,-.331],[.068*s,.006,-.326],[.097*s,-.001,-.318],[.109*s,-.023,-.315]],.006);
      lens('jaw',0x472521,[s*.078,-.016,-.324],[.028,.016,.008],4,16,s*.19);
      for(let i=0;i<9;i++)line('jaw',ivory,[[s*(.073+i*.007),-.064+i*.004,-.312],[s*(.12+i*.008),-.071+i*.005,-.349]],.001,0,4);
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
