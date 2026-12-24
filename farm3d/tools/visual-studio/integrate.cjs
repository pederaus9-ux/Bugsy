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
  files.push('estate.js');
  const baked=JSON.parse(fs.readFileSync('hardware.json','utf8'));
  fs.writeFileSync(path.join(out,'forged.js'),'export const hardware='+JSON.stringify(baked)+';');
  sw=once(sw,'const SHELL = [','const SHELL = ["forged.js",');
  before('function makeBarn() {','import {builders} from "./estate.js"; const estate=builders({box,beam,mergeStatic,M,std});');
  after('const barn = mergeStatic(makeBarn(), (o) => o.userData.door);','estate.barn(barn);');
  patch('return mergeStatic(g);\n}\n// an invisible box','mergeStatic(g); estate.workshop(g); return g;\n}\n// an invisible box');
  for(const f of files)fs.copyFileSync(path.join(__dirname,f),path.join(out,f));
  sw=once(sw,'const SHELL = [','const SHELL = ['+files.map(f=>JSON.stringify(f)+',').join(''));
  return {html,game,sw};
};
