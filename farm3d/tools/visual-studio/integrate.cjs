'use strict';
const fs=require('node:fs'),path=require('node:path');
// Every hook must have a unique match in the disposable copy or generation fails.
module.exports=({html,game,sw,once,out,ns})=>{
  const files=['mesh.js','stock.js','tailor.js','surfaces.js'];
  const patch=(a,b)=>{html=once(html,a,b)};
  const after=(a,b)=>patch(a,a+'\n'+b);
  const before=(a,b)=>patch(a,b+'\n'+a);
  const edit=(name,change)=>{
    const file=path.join(out,name);
    fs.writeFileSync(file,change(fs.readFileSync(file,'utf8')));
  };
  after('import * as THREE from "./lib/three.module.min.js";',
    'import {skinStock} from "./stock.js"; import {finish,motion,detail} from "./surfaces.js";');
  after('this.rig3d = live || (Cow3D && kind === "cow" ? A : null);',
    'if(this.rig3d){skinStock(this.rig3d,kind);finish(this.rig3d.card.material);}');
  edit('farmer3d.js',s=>'import {tailor} from "./tailor.js";import {finish} from "./surfaces.js";\n'+
    once(once(s,'updateFarmer3D(r,0,0,1/60); return r;', 'tailor(r); finish(material); updateFarmer3D(r,0,0,1/60); return r;'),
      'wardrobeMaterial=material.clone();','wardrobeMaterial=material.clone(); finish(wardrobeMaterial);'));
  before('const playerMotion = installPlayerMotion({THREE,G,camera,fallback:hands,',
    'finish(hands.userData.skin,6); finish(hands.userData.sleeve,8);');
  before('bootStep("drawing the first picture");',
    'const studio={update(dt,t){motion.value=G.reducedMotion()?0:t;}};');
  before('if (perf) perf.render(); else composer.render();','studio.update(dt,t);');
  edit('farmer3d.js',s=>once(s,"if(act==='interact') {",`const breath=motion?.reducedMotion?0:Math.sin(s.time*2.23)*(1-amount);
  r.torso.rotation.x+=.008*breath;
  r.torso.rotation.z=.027*Math.cos(s.phase*2*Math.PI)*amount;
  r.neck.rotation.x=.017*breath;
  r.neck.rotation.z=-r.torso.rotation.z*.85;
  for(let i=0;i<2;i++){
    r.elbows[i].rotation.x-=.11*(1-amount);
    r.arms[i].rotation.z+=(i?1:-1)*(.038+.017*breath);
  }
  s.reachBlend=(s.reachBlend||0)+((act==='interact'?1:0)-(s.reachBlend||0))*(1-Math.exp(-dt*22));
  if(act==='interact'||s.reachBlend>.01) {`).replace('const reach=clamp(motion?.reach??1,0,1);','const reach=s.reachBlend*clamp(motion?.reach??1,0,1);'));
  files.push('estate.js');
  const baked=JSON.parse(fs.readFileSync('hardware.json','utf8'));
  fs.writeFileSync(path.join(out,'forged.js'),'export const hardware='+JSON.stringify(baked)+';');
  sw=once(sw,'const SHELL = [','const SHELL = ["forged.js",');
  before('function makeBarn() {','import {builders} from "./estate.js"; const estate=builders({box,beam,mergeStatic,M,std});');
  after('const barn = mergeStatic(makeBarn(), (o) => o.userData.door);','estate.barn(barn);');
  patch('return mergeStatic(g);\n}\n// an invisible box','mergeStatic(g); estate.workshop(g,bid); return g;\n}\n// an invisible box');
  files.push('valley.js','light.js','harvest.js','orchard.js');
  before('function makeTree(seed) {','import {coppice} from "./orchard.js";');
  after('g.userData.canopy = sway;','coppice(sway,top,tips,seed,M.bark);');
  patch('const [fc, fx] = canvas(128);','const [fc, fx] = canvas(512);fx.scale(4,4);');
  patch('const fg = new THREE.PlaneGeometry(.16, .16);','const fg = new THREE.PlaneGeometry(.16, .16, 3, 3);for(let i=0;i<16;i++){const p=fg.attributes.position;p.setZ(i,1.55*(p.getX(i)**2+p.getY(i)**2));}fg.computeVertexNormals();');
  after('const silo = mergeStatic(makeSilo());','estate.silo(silo);');
  fs.cpSync('visual-maps',path.join(out,'visual-maps'),{recursive:true});
  const maps=fs.readdirSync('visual-maps').filter(f=>f.endsWith('.jpg'));
  sw=once(sw,'const SHELL = [','const SHELL = ['+maps.map(f=>JSON.stringify('visual-maps/'+f)+',').join(''));
  for(const n of ['chicken-yard.js','cow-yard.js','remaining-care-yard.js']){
    edit(n,s=>{
      const row=s.split('\n').find(l=>l.trim().startsWith('const materials='));
      return 'import {yardSurfaces} from "./valley.js";\n'+once(s,row,row+'\n  yardSurfaces(materials);');
    });
  }
  after('import * as THREE from "./lib/three.module.min.js";',
    'import {sunlight,countryRoad} from "./valley.js"; import {daylight} from "./light.js"; import {cultivar} from "./harvest.js";');
  before('}\nfunction weatherize(mat)','  sunlight(sh);');
  before('pm.rotation.x = -Math.PI / 2;', 'countryRoad(pm.material);');
  patch('const studio={update(dt,t){motion.value=G.reducedMotion()?0:t;}};',
    'const studio=daylight({G,M,plots,phone:PHONE,target:cam.target,ground,grass:GRASS.grass,windU,leafMat,scene,renderer,camera,composer,grade,bloom,sun,hemi,rain,snow,setShadow,lamp,tiltH,tiltV,preset:()=>P,walking:()=>!!walk});');
  patch('const mesh = new THREE.InstancedMesh(cropGeo[L.shape], P.mat, L.n);',
    'const light=cropGeo[L.shape],full=cultivar(crop); const mesh=new THREE.InstancedMesh(light,P.mat,L.n); mesh.userData.silhouettes=[light,full]; const hit=mesh.raycast;mesh.raycast=function(ray,hits){const draw=this.geometry,sphere=this.boundingSphere;try{this.geometry=light;this.boundingSphere=null;hit.call(this,ray,hits)}finally{this.geometry=draw;this.boundingSphere=sphere}};');
  patch('if (r === true) { sliceFx(i, crop);', 'if (r === true) { studio.emit(plots[i].g.position,true);sliceFx(i, crop);');
  after('if (p && !p.crop && G.plant(i, armed, farmDrag && farmDrag.n > 0)) {','studio.emit(plots[i].g.position,false);');
  patch('4 * QUALITY.pr;','1.45 * QUALITY.pr;');
  patch('setShadow(2048); bloom.enabled = true; tiltH.enabled = tiltV.enabled = false;',
    'setShadow(2048); bloom.enabled = true; tiltH.enabled = tiltV.enabled = false;studio.configure(G.PREFS.quality);');
  patch('if (walk) return; // Walk mode runs at full quality; the chosen setting comes back when you stop walking',
    'if (walk) {ultra(true);return;}');
  patch('if (QUALITY.auto) watchFrames();','studio.configure(q); if (QUALITY.auto) watchFrames();');
  patch('  applySize();\n  studio.configure(q);','  if(q==="maximum") QUALITY.pr=devicePixelRatio||1;\n  applySize();\n  studio.configure(q);');
  patch('farmer.rotation.y += d * .2;', 'farmer.rotation.y += d * (1-Math.exp(-13.4*(w.gdt||1/60)));');
  patch('const k = qs.has("shot") ? 1 : 1 - Math.exp(-dt * 9);','const k = qs.has("shot") || G.reducedMotion() ? 1 : 1 - Math.exp(-dt * 11);');
  patch('const lowGrass = PHONE;', 'const lowGrass = PHONE && G.PREFS.quality !== "maximum";');

  patch('const auto = (G.PREFS.quality || "auto") === "auto"; QUALITY.fps30 = false;', 'const auto = (G.PREFS.quality || "auto") === "auto"; QUALITY.fps30 = G.PREFS.quality==="battery";');
  patch('QUALITY.pr = window.devicePixelRatio || 1;', 'QUALITY.pr = G.PREFS.quality==="battery"?Math.min(1,DPR):G.PREFS.quality==="balanced"?Math.min(1.5,DPR):window.devicePixelRatio || 1;');
  patch('grassMesh.setColorAt(k, t.c);','grassMesh.setColorAt(k, t.c.multiplyScalar(.80));');
  patch('multiplyScalar(on ? 2.6 : 1)','multiplyScalar(on ? 1.38 : 1)');
  patch('M.red.normalMap = tex(n);','if(!M.red.normalMap?.image?.src?.includes("visual-maps"))M.red.normalMap = tex(n);');
  patch('M.roof.normalMap = tex(n);','if(!M.roof.normalMap?.image?.src?.includes("visual-maps"))M.roof.normalMap = tex(n);');
  patch('float n = fbm(uv * 1.4);','float n = fbm(uv * 1.4) + .041 * fbm(uv * 8.);');
  patch('c = mix(c, cc, cov * .96);','cc+=sunCol*pow(s,12.)*pow(1.-abs(cov-.5),4.)*.47; c=mix(c,cc,cov*.94);');
  game=once(game,'["high", "💎 Best"]','["high", "High"], ["maximum", "Maximum"]');
  game=once(game,'Battery saver is gentlest on the battery.','Maximum adds contact shading and full-resolution shadows. Battery saver reduces grass and effects.');
  patch('scene.add(f); mergeStatic(f); fences.push(f);','scene.add(f); mergeStatic(f); estate.rails(f,len); fences.push(f);');
  before('if (busy && B.g.userData.chimney','estate.drive(B.g,busy,dt,G.reducedMotion());');
  patch('s.position.x += dt * .25 * (1 + wind); s.scale.setScalar(.3 + s.userData.t * .55);','s.position.x+=dt*(.25*(1+wind)+.16*Math.sin(t*2.4+s.userData.t));s.position.z+=.12*dt*Math.cos(t*3.6);s.material.rotation+=.36*dt;s.scale.setScalar(.24+s.userData.t*.6);');
  files.push('studio.css');
  after('<link rel="stylesheet" href="compact-ui.css?v=1">','<link rel="stylesheet" href="studio.css">');
  function badge(icon,art){
    patch('<span class="ic">'+icon+'</span>', '<span class="ic"><svg aria-hidden="true" viewBox="0 0 32 32">'+art+'</svg></span>');
  }
  badge('🪙','<circle cx="16" cy="17" r="14" fill="#a76321"/><circle cx="16" cy="15" r="13" fill="#ffc650" stroke="#fff5b2" stroke-width="1.6"/><circle cx="16" cy="15" r="9" stroke="#cc8021" stroke-width="1.5" fill="#ec9d31"/><path d="m16 7 2.5 5.4 5.6.6-4.4 4.1 1.2 5.2-4.9-2.8-5 2.8 1.3-5.2L8 13l5.5-.6z" fill="#fff3a4"/>');
  badge('💎','<path d="M2 13 9 5H23L30 13 16 29Z" fill="#1b78a1" stroke="#12536e" stroke-linejoin="round"/><path d="M2 13 9 5H23L30 13Z" fill="#64dbe4"/><path d="M10 13 16 5 22 13 16 28Z" fill="#36b2cf"/><path d="M10 13 16 5 22 13Z" fill="#b8ffff"/><path d="M2 13 10 13 16 28Z" fill="#82e4ef"/><path d="M7 9 9 3 11 9 16 10 11 11 9 16 8 11 3 10Z" fill="#fff"/>');
  files.push('fairground.js','village.js','meadow.js','almanac.js','plates.js','journal.css');
  after('<link rel="stylesheet" href="studio.css">','<link rel="stylesheet" href="journal.css">');
  after('import * as THREE from "./lib/three.module.min.js";','import {almanac} from "./almanac.js";');
  // Keep the season, clocks and weather effects used for production and XP.
  // Only the visual lens changes in the disposable play edition.
  before('let weatherSeason = null;', 'let fairSky = qs.has("shot")||qs.has("debug")||qs.has("preset") ? null : "noon";');
  patch('applyWeather() { seasonalLeaves.setSeason(G.THEME.season);','applyWeather() { if(fairSky)return; seasonalLeaves.setSeason(G.THEME.season);');
  patch('weatherSeason = G.THEME.season;\n  seasonalLeaves.setSeason(G.THEME.season);',
    'weatherSeason = G.THEME.season;\n  seasonalLeaves.setSeason(fairSky?(fairSky==="snow"?"winter":"summer"):G.THEME.season);');
  patch('setPreset(qs.get("preset") || G.lookNow());','setPreset(fairSky || qs.get("preset") || G.lookNow());');
  before('bootStep("drawing the first picture");',
    'const fair=almanac({G,scene,cam,view,plots,sites:()=>({chicken:chickenYard,cow:cowYard,...remainingYards}),shops:()=>buildings,foliage:leafMat,project:key=>GV.screenPos(key),preset:()=>P,ready:()=>!walk&&!editMode&&!wardrobeOn&&!visiting&&!animalPenEditing&&!photoMode&&!intro&&!G.panel,focus:focusOn,openSeeds,sky:()=>fairSky,setSky:name=>{fairSky=name==="local"?null:name;setPreset(fairSky||G.lookNow());}});');
  after('studio.update(dt,t);','fair(dt,t);');
  patch('dur:5200, done, to, from:{yaw:to.yaw + 2.4, pitch:1.1, dist:68, target:to.target.clone().add(new THREE.Vector3(-8, 0, -6))}',
    'dur:7200, done, to, from:{yaw:.33, pitch:.125, dist:22, target:new THREE.Vector3(-6,3.25,4)}');
  patch('el.addEventListener("pointerdown", done);',
    'el.addEventListener("pointerdown",()=>{done();if(intro){const b=intro.to;Object.assign(cam,{yaw:b.yaw,pitch:b.pitch,dist:b.dist});cam.target.copy(b.target);intro=null;}});');
  game=once(game,'sfx("plant");','sfx("plant");window.dispatchEvent(new Event("fair-plant"));');
  game=once(game,'export function questsToday() {','export const fairTask=q=>questDef(q.m).t.replace("{n}",q.n);\nexport function questsToday() {');
  game=once(game,'setTimeout(() => toast("💾 Tip: back up your farm. Tap ⚙️ → Backup."), 5000);','// The preview has its own session notice.');
  game=once(game,"metric('harvest');","metric('harvest'); window.dispatchEvent(new CustomEvent('fair-pick',{detail:crop}));");
  before('const fair=almanac({G,scene,cam,view,plots,', 'document.addEventListener("click",e=>{if(e.target.closest?.("[data-act=look],[data-act=wxOff]"))fairSky=null;},true);');
  patch('preset:()=>P,walking:()=>!!walk','season:()=>fairSky?(fairSky==="snow"?"winter":"summer"):G.THEME.season,preset:()=>P,walking:()=>!!walk');
  after('import * as THREE from "./lib/three.module.min.js";','import {trades,market} from "./village.js";');
  patch('estate.workshop(g,bid); return g;', 'estate.workshop(g,bid);trades(g,bid); return g;');
  after('const stall = makeStall();','market(stall);');
  for(const f of files)fs.copyFileSync(path.join(__dirname,f),path.join(out,f));
  sw=once(sw,'const SHELL = [','const SHELL = ['+files.map(f=>JSON.stringify(f)+',').join(''));
  return {html,game,sw};
};
