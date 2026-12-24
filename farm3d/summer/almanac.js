import {wings,icon,print,fruit} from './plates.js';
import {settlements} from './village.js';
import {fairground} from './fairground.js';
const basketNames=['Farm stand','Green pantry','Pie contest'];
const baskets=[['wheat','carrot','tomato'],['corn','soybean','sugarcane'],['tomato','strawberry','pumpkin']];
const crops=[...new Set(baskets.flat())];
const basketFull=(s,i)=>baskets[i].every(k=>s.picks.includes(k));
const medals=['Copper','Silver','Gold'];
function showBaskets(s,G){
  const n=baskets.filter((_,i)=>basketFull(s,i)).length;
  return `<div class="miniHead"><strong>Market baskets</strong><span>${n?medals[n-1]+' barn crest':'Harvest to fill each basket'}</span></div>
    <div class="basketList">${baskets.map((row,i)=>`<article><strong>${basketNames[i]} ${basketFull(s,i)?'✓':''}</strong>
      <div>${row.map(k=>button('crop-'+k,fruit(k)+`<small>${G.ITEMS[k].n}</small>${s.picks.includes(k)?'<i>✓</i>':''}`,s.picks.includes(k)?'picked':'')).join('')}</div></article>`).join('')}</div>
    <div class="footnote">${n?button('crest','See your crest ›','leaf'):icon('compass')} Tap a crop to find it. Keep every harvest.</div>`;
}

const names=['Monarch','Meadow blue','Tiger swallowtail','Rose skipper','Clover green'];
const trail=[
  ['Clover Lane','Orange wings with black veins',[-8,2.3,9,.07,.2,14]],
  ['Red Barn','Round wings edged in blue',[-.5,3.5,2,.38,.17,19]],
  ['Foxglove Ridge','Gold wings with two long tails',[-43,16,-156,.44,.12,55]]
];
const skies=[['noon','High summer',0],['golden','Golden hour',1],['night','Midnight',2],['morning','Daybreak',5],['rain','Showers',4],['snow','Snowfall',3]];
const prizes=[
  ['Harvest 3 fields','Barn pennants','barn',3],['Plant 2 seeds','Lantern lights','journal',2],
  ['Make a good or deliver an order','Balloon parade','balloon',1],['Finish the butterfly trail','Balloon ride','compass',3]
];
const $=s=>document.querySelector(s);
// Mirror the journal labels without changing quest definitions, rewards or rolls.
const titles={
  "harvest": "Harvest {n} crops",
  "orders": "Deliver {n} truck orders",
  "water": "Water {n} fields",
  "make": "Make {n} goods in your buildings",
  "feed": "Make {n} animal feed",
  "egg": "Collect {n} eggs",
  "milk": "Collect {n} milk",
  "love": "Pet or brush animals {n} times",
  "market": "Earn {n} 🪙 at your roadside shop",
  "gold": "Grow {n} gold crops or goods",
  "visitor": "Help {n} visitor"
};
const fairTask=q=>(titles[q.m]||'Daily quest').replace('{n}',String(q.n));
function journalKey(){
  try {
    const owner=localStorage.getItem('sa3d-save-owner');
    return 'sa3d-fair-v1:'+(owner?'account:'+owner:'guest');
  } catch { return null; }
}
const button=(key,body,cls='')=>`<button type="button" data-fair="${key}" class="${cls}">${body}</button>`;
const close=button('close','<span aria-hidden="true">×</span><span class="srFair">Close</span>','fairClose');
function add(tag,id){
  const element=document.createElement(tag);
  element.id=id;document.body.append(element);return element;
}
function ledger(G){
  const storage=journalKey();
  const stats=()=>[G.S.stats.harvests||0,(G.S.stats.made||0)+(G.S.stats.orders||0)];
  const s={base:stats(),sown:0,picks:[],stamps:[0,0,0],best:0,festive:true};
  try{
    const raw=storage && JSON.parse(localStorage.getItem(storage));
    if(Array.isArray(raw?.base)&&raw.base.length===2&&raw.base.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=s.base[i])){
      s.base=raw.base;
      if(Array.isArray(raw.picks))s.picks=crops.filter(k=>raw.picks.includes(k));
      for(const key of ['sown','best'])if(Number.isInteger(raw[key])&&raw[key]>=0)s[key]=Math.min(raw[key],key==='best'?500:2);
      s.festive=raw.festive!==false;
      s.stamps=s.stamps.map((_,i)=>raw.stamps?.[i]===1?1:0);
    }
  }catch{}
  function save(){if(storage && storage===journalKey())try{localStorage.setItem(storage,JSON.stringify(s))}catch{}}
  function progress(){
    const [h,g]=stats();
    return [Math.max(0,Math.min(3,h-s.base[0])),s.sown,Math.max(0,Math.min(1,g-s.base[1])),s.stamps.reduce((a,b)=>a+b,0)];
  }
  return {s,save,progress};
}
export function almanac({G,scene,cam,view,plots,ready,focus,openSeeds,sky,setSky,preset,project,foliage,sites,shops}){
  const district=settlements(sites,preset,()=>G.PREFS.quality);
  const scenery=fairground({G,scene,preset,foliage}),ledgerData=ledger(G);
  let {s,progress,save}=ledgerData;
  const launcher=add('button','almanacLaunch'),pin=add('button','fairPin'),book=add('dialog','almanac'),stage=add('dialog','fairStage');
  const notice=add('div','fairNotice'),mark=add('div','fairSpot');
  mark.hidden=true;
  let tracked=-1;
  notice.setAttribute('role','status');notice.hidden=true;
  launcher.innerHTML=icon('journal')+'<span>Journal</span><i></i>';
  launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-label','Open field journal');
  book.setAttribute('aria-label','Field journal');stage.setAttribute('aria-label','Countryside trail');
  let page='trail',pinned='trail',previous='',last=-1,viewpoint=null,mode='',round=0,stop=0,misses=0;
  let medal=0,ribbons=[],active=[],flightTime=0,points=0,tries=0,ride=null,guide=null,spot=null;
  let timer,stampTimer;
  const chance=()=>{
    const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;
  };
  function flourish(parent){
    if(G.reducedMotion())return;
    for(let i=0;i<26;i++){
      const p=document.createElement('i');p.className='glint';parent.append(p);
      const a=i*2.4,r=46+i*4;
      p.style.background=['#fccd54','#ffffdc','#ef815d','#ace8ba'][i%4];
      const anim=p.animate([{transform:'translate(-50%,-50%) scale(.5)'},{opacity:1,offset:.35},
        {transform:'translate('+Math.sin(a)*r+'px,'+(Math.cos(a)*r+24)+'px) rotate('+i*93+'deg)',opacity:0}],{duration:700+chance()*560,easing:'ease-out'});
      anim.onfinish=()=>p.remove();
    }
  }
  function celebrate(message,kind='ribbon'){
    clearTimeout(timer);notice.hidden=false;
    notice.innerHTML=icon(kind)+`<span>${message}</span>`;
    if(!book.open&&!stage.open)flourish(notice);
    timer=setTimeout(()=>notice.hidden=true,3300);
  }
  function sync(){
    const values=progress(),earned=values.map((n,i)=>n===prizes[i][3]);
    const first=earned.findIndex((b,i)=>b&&!ribbons[i]);
    if(first>=0&&ribbons.length){
      if(!stage.open)celebrate(prizes[first][1]+' unlocked');
      save();
    }
    active=earned.map(b=>b&&s.festive);
    ribbons=earned;
    medal=baskets.filter((_,i)=>basketFull(s,i)).length;
    launcher.querySelector('i').textContent=earned.filter(Boolean).length||'';
    let label,detail,ico;
    if(crops.includes(pinned)){
      const done=s.picks.includes(pinned);
      const i=locate(pinned),p=G.S.plots[i];
      tracked=done?-1:i;
      label=G.ITEMS[pinned].n;ico=fruit(pinned);
      detail=done?'Picked':!p?'Plant':p.end<=G.now()?'Ready':Math.ceil((p.end-G.now())/1000)+' s';
    }else if(pinned==='trail'){
      label=earned[3]?'Balloon ride':'Butterfly trail';detail=earned[3]?'Play':values[3]+' / 3';ico=earned[3]?icon('balloon'):wings(0);
    }else if(typeof pinned==='number'){
      label=earned[pinned]?'Ribbon earned':prizes[pinned][0];
      detail=earned[pinned]?'View':values[pinned]+' / '+prizes[pinned][3];ico=icon(prizes[pinned][2]);
    }else if(pinned){
      const q=G.S.quests?.list?.find(q=>q.m===pinned&&!q.got);
      if(q){label=fairTask(q);detail=q.prog>=q.n?'Claim':q.prog+' / '+q.n;ico=icon('ribbon')}
      else pinned=null;
    }
    pin.hidden=pinned===null;
    if(!pin.hidden){
      const content=ico+'<span>'+label+'</span><b>'+detail+'</b>';
      if(content!==previous){pin.innerHTML=content;previous=content}
    }
  }
  function draw(){
    sync();
    const tabs=[['trail','Trail'],['tour','Tour'],['fair','Fair'],['baskets','Baskets'],['daily','Quests'],['sky','Skies']];
    let content='';
    const values=progress();
    if(page==='trail'){
      content=`<div class="miniHead"><strong>Butterfly trail</strong><span>${values[3]} of 3 stamps</span></div>
      <div class="locations">${trail.map(([place],i)=>button('find'+i,`<div>${print([0,5,1][i])}${wings(i)}${s.stamps[i]?'<i>✓</i>':''}</div>
        <small>${place}</small><strong>${names[i]}</strong><em>${s.stamps[i]?'Play again':'Find it'} ›</em>`)).join('')}</div>
      <div class="footnote">${icon('balloon')}${ribbons[3]?button('fly','Fly now · Best '+s.best,'leaf'):'Match all three to unlock a balloon ride.'}</div>`;
    }else if(page==='fair'){
      content=`<div class="miniHead"><strong>Summer fair</strong><span>${ribbons.filter(Boolean).length} of 4 ribbons</span></div>
      <div class="prizes">${prizes.map(([task,reward,ic,max],i)=>button('task'+i,`${icon(ribbons[i]?'ribbon':ic)}<span><small>${task}</small><strong>${reward}</strong></span>
        <em>${ribbons[i]?(i===3?'Fly':'See'):values[i]+'/'+max+' ›'}</em>`)).join('')}</div>
      <div class="footnote">${button('dress',s.festive?'Hide decorations':'Show decorations','line')+button('unpin',pinned===null?'Show trail pin':'Hide pin','line')}</div>`;
    }else if(page==='baskets'){
      content=showBaskets(s,G);
    }else if(page==='daily'){
      content=`<div class="miniHead"><strong>Today on the farm</strong><span>Tap a task to pin it</span></div><div class="dailyFair">${G.questsToday().list.map(q=>
        button('quest-'+q.m,`${icon(q.got?'ribbon':'compass')}<span>${fairTask(q)}<i><b style="width:${Math.min(100,100*q.prog/q.n)}%"></b></i></span><em>${q.got?'Done':q.prog>=q.n?'Claim ›':q.prog+' / '+q.n}</em>`)).join('')}</div>
        <div class="footnote">${button('quests','Rewards & achievements ›','line')}</div>`;
    }else{
      content=`<div class="skies">${skies.map(([name,title,i])=>button('sky-'+name,print(i)+'<strong>'+title+'</strong>',sky()===name?'chosen':'')).join('')}</div>
        <div class="footnote">Lighting only ${button('sky-local','Use farm weather','line')}</div>`;
    }
    book.innerHTML=`<div class="leaves"><header>${icon('journal')}<h2>Field journal</h2>${close}</header>
      <nav>${tabs.map(([key,title])=>button('tab-'+key,title,key===page?'selected':'')).join('')}</nav>
      <section>${content}</section></div>`;
    book.querySelector('.selected').setAttribute('aria-pressed','true');
  }
  function journal(key=page){
    if(!ready())return;
    page=key;draw();
    // Place the book in the ordinary HUD layer. On some WebGL devices the
    // first top-layer dialog accepts input while its entire surface is blank.
    if(!book.open)book.show();
    book.querySelector('.selected').focus({preventScroll:true});
  }
  function put([x,y,z,yaw,pitch,dist],snap=false){
    for(const a of snap?[cam,view]:[cam]){
      a.target.set(x,y,z);a.yaw=yaw;a.pitch=pitch;a.dist=dist;
    }
  }
  function visit(next){
    if(book.open)book.close();
    if(!viewpoint)viewpoint=[...cam.target.toArray(),cam.yaw,cam.pitch,cam.dist];
    mode=next;
    document.body.classList.add('onTrail');
    if(!stage.open)stage.showModal();
  }
  function leave(back=false){
    clearTimeout(stampTimer);
    mode='';ride=null;guide=null;
    if(stage.open)stage.close();
    stage.replaceChildren();document.body.classList.remove('onTrail');
    if(viewpoint)put(viewpoint,true);
    viewpoint=null;
    if(back)journal('trail');
    else launcher.focus({preventScroll:true});
  }
  const destinations=()=>{
    const yards=sites(),list=[];
    for(const [id,name] of Object.entries({horse:'Copperleaf Stables',sheep:'Shepherd’s Fold',cow:'Clover Dairy',chicken:'Rose Cottage',dog:'Bramble Basket',cat:'Velvet Nook'})){
      const yard=yards[id];if(!yard?.group.visible)continue;
      const house=yard.layout.shelter;
      let position;
      if(id==='cow'){
        const shift=yard.components.shelter[2].position;
        position=[shift.x-3.6,2.7,shift.z+yard.group.position.z-13.25,.1,.36,19.5];
      }else if(id==='chicken'){
        const {x,z}=yard.components.coop[0].position;
        position=[x,1.617,z+.811,-.445,.282,10];
      }else if(id==='horse'||id==='sheep'){
        position=[house.x,2.21,house.z,.176,.283,17.1];
      }else{
        const [x,,z]=yard.layout.stations.find(s=>s.kind==='bed').dock;
        position=[x,.219,z,.51,.91,10];
      }
      list.push([name,position]);
    }
    list.push(['Red Barn',[0,3.41,1.12,.29,.193,19.1]]);
    for(const id of ['feedmill','bakery','sugarmill','dairy','kitchen','loom']){
      if(!G.S.buildings[id]?.owned)continue;
      const spot=shops()[id]?.g?.position;if(!spot)continue;
      list.push([G.BUILDINGS[id].n,[spot.x,2.07,spot.z,.126,id==='feedmill'||id==='bakery'||id==='sugarmill'?.61:.31,10.5]]);
    }
    list.push(['Farm Shop',[3.7,1.24,22.6,-.28,.241,10]]);
    return list;
  };
  let index=0;
  function tour(i){
    visit('tour');
    const all=destinations();
    index=(i+all.length)%all.length;
    const [name,position]=all[index];put(position,true);
    stage.innerHTML=`<div class="trackTop">${icon('barn')}<div><small>Farm tour · ${index+1} of ${all.length}</small><strong>${name}</strong></div></div>${close}
      <div class="survey">${button('west','‹ Back','line')+button('stay','Explore here','leaf')+button('east','Next ›','line')}</div>`;
    stage.querySelector('[data-fair=east]').focus({preventScroll:true});
  }

  function seek(i){
    visit('trail');stop=i;round=0;misses=0;
    put(trail[i][2],true);nextRound();
  }
  function nextRound(){
    const [place,clue]=trail[stop];
    const count=3+round;
    const others=[0,1,2,3,4].filter(i=>i!==stop);
    const choices=[stop];
    while(choices.length<count)choices.push(others.splice(Math.floor(chance()*others.length),1)[0]);
    const match=Math.floor(chance()*count);
    [choices[match],choices[0]]=[choices[0],choices[match]];
    stage.innerHTML=`<div class="trackTop">${wings(stop)}<div><small>${place} · ${round+1} of 3</small><strong>Find the ${names[stop]}</strong></div></div>${close}
      <div class="meadow">${choices.map((id,j)=>`<button aria-label="${names[id]}" data-bug="${id}" style="left:${(j+.5)*100/count}%;top:${j%2?69:32}%;--delay:-${(chance()*4).toFixed(2)}s">${wings(id)}</button>`).join('')}</div>
      <div class="trackTip" role="status">${clue}</div>`;
    stage.querySelector('.fairClose').focus({preventScroll:true});
  }
  function sight(b){
    if(mode!=='trail'||b.disabled)return;
    if(Number(b.dataset.bug)!==stop){
      misses++;b.disabled=true;
      stage.querySelector('.trackTip').textContent='Look for '+trail[stop][1].toLowerCase();
      return;
    }
    mode='stamped';round++;flourish(b);b.classList.add('found');
    stage.querySelector('.trackTip').textContent=round===3?'Stamp collected':'Spotted!';
    if(round===3){s.stamps[stop]=1;save();sync()}
    stampTimer=setTimeout(()=>{
      if(round<3){mode='trail';nextRound();return}
      const next=s.stamps.indexOf(0);
      stage.innerHTML=`<section class="postcard">${print([0,5,1][stop])}${wings(stop)}<small>${trail[stop][0]} · ${misses?'Stamp collected':'Perfect match'}</small><strong>${names[stop]}</strong>
       <p>${next<0?'Balloon ride unlocked!':progress()[3]+' of 3 butterfly stamps'}</p>
       <div>${button('back','Journal','line')}${next<0?button('fly','Take flight','leaf'):button('find'+next,'Next stop ›','leaf')}</div></section>${close}`;
      stage.querySelector('.leaf').focus();flourish(stage.querySelector('section'));
    },G.reducedMotion()?120:620);
  }
  function takeFlight(){
    if(!ribbons[3])return;
    visit('ride');points=0;tries=0;flightTime=0;
    put([0,3,0,.2,.38,34],true);
    stage.innerHTML=`<div class="trackTop">${icon('balloon')}<div><small>Ribbon flight</small><strong></strong></div></div>${close}
      <button class="flightTarget" aria-label="Catch ribbon">${icon('ribbon')}<i></i></button>
      <div class="trackTip" role="status">Tap when the gold ring fits the ribbon</div>`;
    ride=stage.querySelector('.flightTarget');
    ride.onclick=catchRibbon;
    nextRibbon();
  }
  function nextRibbon(){
    ride.style.left=(20+chance()*60)+'%';ride.style.top=(39+chance()*26)+'%';
    ride.disabled=false;ride.focus({preventScroll:true});
    guide=ride.querySelector('i');
    stage.querySelector('.trackTop strong').textContent='Ribbon '+(tries+1)+' / 5 · '+points+' pts';
    flightTime=0;spot=0;
    if(G.reducedMotion())stage.querySelector('.trackTip').textContent='Tap each ribbon';
  }
  function catchRibbon(){
    if(mode!=='ride'||ride.disabled)return;
    const score=G.reducedMotion()?100:Math.max(10,100-Math.round(90*Math.abs(spot-1)));
    tries++;points+=score;ride.disabled=true;
    stage.querySelector('.trackTip').textContent='+'+score+' points';
    flourish(ride);
    if(tries===5){s.best=Math.max(s.best,points);save()}
    stampTimer=setTimeout(()=>{
      if(tries<5){nextRibbon();return}
      mode='landed';ride=null;
      stage.innerHTML=`<section class="postcard">${print(1)}${icon('balloon')}<small>Flight complete</small>
      <strong>${points} / 500</strong><p>Personal best · ${s.best}</p>
      <div>${button('close','Land','line')+button('fly','Fly again','leaf')}</div></section>${close}`;
      stage.querySelector('.leaf').focus();
    },550);
  }
  function help(key){
    book.close();
    const i=G.S.plots.findIndex(p=>key==='sow'?!p.crop:key==='water'?p.crop&&!p.water&&p.end>G.now():p.crop&&p.end<=G.now());
    if(['sow','harvest','water','gold'].includes(key)){
      const v=plots[Math.max(0,i)]?.g?.position;
      if(v)put([v.x,1,v.z,.15,.8,17]);
      if(i<0)celebrate(key==='sow'?'Harvest a field to plant again':key==='water'?'Plant a seed to water it':'Fields are still growing','journal');
      else if(key==='sow')openSeeds(i);
      else celebrate(key==='water'?'Tap a growing crop to water it':'Swipe across ripe crops','journal');
    }else if(key==='orders')G.openPanel('orders');
    else if(key==='goods'){focus('building:feedmill');celebrate('Use the feed mill or fill an order','barn')}
    else focus(({visitor:'visitor',market:'stand',make:'building:bakery',egg:'chicken:eggs',milk:'cow:tank',feed:'building:feedmill',love:'animal:chicken:0'})[key]||'board');
  }
  function locate(k){
    let best=-1;
    G.S.plots.forEach((p,i)=>{if(p.crop===k&&(best<0||p.end<G.S.plots[best].end))best=i});
    return best;
  }
  function follow(){
    if(crops.includes(pinned)){
      if(s.picks.includes(pinned))return journal('baskets');
      book.close();
      const i=locate(pinned),v=plots[i]?.g.position;
      if(!v){help('sow');return}
      put([v.x,1,v.z,.22,.88,14]);
      return;
    }
    if(pinned==='trail'||pinned===3)return ribbons[3]?takeFlight():journal('trail');
    if(typeof pinned==='number'){
      if(ribbons[pinned])return journal('fair');
      return help(['harvest','sow','goods'][pinned]);
    }
    const q=G.S.quests?.list?.find(q=>q.m===pinned);
    if(q&&q.prog>=q.n){book.close();G.openPanel('quests')}
    else if(q)help(q.m);
  }
  function handle(e){
    const bug=e.target.closest('[data-bug]');
    if(bug)return sight(bug);
    const key=e.target.closest('[data-fair]')?.dataset.fair;
    if(!key)return;
    if(key==='close')return stage.open?leave():book.close();
    if(key==='back')return leave(true);
    if(key==='tab-tour')return tour(index);
    if(key==='east'||key==='west')return tour(index+(key==='east'?1:-1));
    if(key==='stay'){viewpoint=null;leave();return}
    if(key==='fly')return takeFlight();
    if(key.startsWith('find'))return seek(Number(key.slice(4)));
    if(key.startsWith('tab-'))return journal(key.slice(4));
    if(key.startsWith('sky-')){book.close();setSky(key.slice(4));return}
    if(key==='crest'){
      book.close();s.festive=true;save();sync();put([0,5.1,5.7,.16,.18,10]);return;
    }
    if(key.startsWith('crop-')){
      const id=key.slice(5);if(!crops.includes(id))return;
      pinned=id;sync();
      if(s.picks.includes(id)){
        book.close();const i=locate(id),v=plots[i]?.g.position;
        if(v)put([v.x,1,v.z,.22,.88,14]);
        celebrate(G.ITEMS[id].n+' is in the basket','journal');return;
      }
      follow();return;
    }
    if(key==='dress'){s.festive=!s.festive;save();draw();return}
    if(key==='unpin'){pinned=pinned===null?'trail':null;draw();return}
    if(key==='quests'){book.close();G.openPanel('quests');return}
    if(key.startsWith('task')){
      const i=Number(key.slice(4));
      if(i===3){pinned='trail';sync();return follow()}
      if(ribbons[i]){
        book.close();s.festive=true;save();sync();put(i===2?[-10,9,-15,.25,.15,36]:[0,3,2,.42,.21,18]);
        celebrate(prizes[i][1]);return;
      }
      pinned=i;sync();follow();return;
    }
    if(key.startsWith('quest-')){
      const id=key.slice(6),q=G.S.quests.list.find(q=>q.m===id);
      if(q&&!q.got){pinned=id;sync();follow()}
      else{book.close();G.openPanel('quests')}
    }
  }
  for(const el of [stage,book]){
    el.addEventListener('click',handle);
    el.addEventListener('cancel',e=>{e.preventDefault();if(el===stage)leave();else book.close()});
  }
  // Background controls are removed from focus order by the same visibility
  // rule that hides them. Keep keyboard navigation inside the active page.
  book.setAttribute('aria-modal','true');
  book.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();book.close();launcher.focus({preventScroll:true});return}
    if(e.key!=='Tab')return;
    const list=[...book.querySelectorAll('button:not(:disabled)')].filter(b=>b.getClientRects().length);
    if(!list.length)return;
    const edge=e.shiftKey?0:list.length-1;
    if(document.activeElement===list[edge]){
      e.preventDefault();list[e.shiftKey?list.length-1:0].focus();
    }
  });
  launcher.onclick=()=>journal();
  pin.onclick=()=>{if(ready())follow()};
  window.addEventListener('fair-plant',()=>{if(s.sown<2&&G.S&&!document.body.classList.contains('visiting')){s.sown++;save();sync()}});
  window.addEventListener('fair-pick',e=>{
    const id=e.detail;
    if(!crops.includes(id)||s.picks.includes(id)||document.body.classList.contains('visiting'))return;
    const rank=()=>baskets.filter((_,i)=>basketFull(s,i)).length;
    const old=rank();
    s.picks.push(id);save();sync();
    if(rank()>old)celebrate(medals[rank()-1]+' crest on your barn');
    else if(pinned===id)celebrate(G.ITEMS[id].n+' harvested','journal');
  });
  // Linking a guest can change the active account without a reload.
  window.addEventListener('sa3d:linked',()=>{
    if(stage.open)leave();if(book.open)book.close();
    ({s,progress,save}=ledger(G));ribbons=[];pinned='trail';sync();
  });
  const intro=$('#intro');
  intro.innerHTML=`<section><div>${print()}</div><p>The summer fair</p><h1>Sunny Acres</h1><small>Tap to play <span>›</span></small></section>`;
  function paint(){
    for(const [id,key] of [['tools','menu'],['barn','barn']]){
      const node=$('#preview-'+id+'-launch .preview-launch-icon');if(node)node.innerHTML=icon(key);
    }
  }
  paint();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',paint,{once:true});
  if(document.getElementById("authGate").hidden)save();
  sync();
  let rideElapsed=0;
  return function update(dt,t){
    if(t-last>.22||last<0){last=t;if(!document.body.classList.contains('visiting'))sync()}
    if(!document.getElementById('authGate').hidden){if(stage.open)leave();if(book.open)book.close();}
    district();scenery(t,active,s.festive?medal:0);
    if(tracked>=0&&crops.includes(pinned)&&!stage.open&&!book.open&&ready()&&plots[tracked]){
      const point=project('plot:'+tracked);
      mark.hidden=!point||point.x<0||point.y<0||point.x>innerWidth||point.y>innerHeight;
      if(!mark.hidden)mark.style.transform='translate('+Math.round(point.x-11)+'px,'+Math.round(point.y-26)+'px)';
    }else if(!mark.hidden)mark.hidden=true;
    if(mode==='ride'&&ride){
      rideElapsed+=dt;
      if(!G.reducedMotion()){
        cam.yaw=.2+rideElapsed*.125;cam.pitch=.47+.14*Math.sin(rideElapsed*.29);
        cam.dist=36+5*Math.sin(rideElapsed*.37);
      }
      if(!ride.disabled){
        flightTime+=dt;spot=G.reducedMotion()?1:1.44+.66*Math.cos(flightTime*(1.9+tries*.27));
        guide.style.transform='scale('+spot+')';
        guide.classList.toggle('centered',Math.abs(spot-1)<.13);
      }
    }else rideElapsed=0;
  };
}
