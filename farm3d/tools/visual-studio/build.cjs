'use strict';
// Generate only disposable, dedicated-origin builds. The checked-in game stays sealed.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');
const src = path.join(root,'farm3d');
const out = path.join(root,'safe-test-preview');
const read = file => fs.readFileSync(path.join(out,file),'utf8');
const write = (file,data) => fs.writeFileSync(path.join(out,file),data);
function once(source, find, replace) {
  if(source.split(find).length!==2) throw Error('Anchor drift: '+find.slice(0,60));
  return source.replace(find,()=>replace);
}
function build(variant, probe=false) {
  if(!['before','after'].includes(variant) || process.env.SAFE_PREVIEW_OUTPUT) throw Error('Unexpected build target');
  const builder = require.resolve('../build-safe-test-preview.cjs');
  delete require.cache[builder];
  require(builder);
  for(const f of ['compact-ui.css','sunny-ui.css','characters3d.html']) fs.copyFileSync(path.join(src,f),path.join(out,f));
  let html=read('index.html'), game=read('game.js'), sw=read('sw.js');
  // Scope ALL storage, including preferences and restore journals. No live origin.
  const ns='sunny-studio-'+variant+'-';
  html=once(html,'<style>body.pen-editing #previewNotice', '<style>#previewNotice{display:none!important}body.pen-editing #previewNotice');
  html=html.replace(" https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:", "; font-src 'self' data:").replace(/<link[^>]+fonts\.google[^>]+>/g,'');
  const local='["127.0.0.1","localhost","[::1]"].includes(location.hostname)';
  const stop='if(!('+local+') && location.protocol!=="file:")throw Error("Local preview only");';
  html=once(html,'import * as THREE from "./lib/three.module.min.js";',stop+'\nimport * as THREE from "./lib/three.module.min.js";');
  html=once(html,'<head>','<head><script>if(!('+local+')&&location.protocol!=="file:")document.write(\'<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;">\');</script>');
  sw='if(!('+local+'))throw Error("Loopback only");\n'+sw;
  html=once(html,'// The disposable preview does not install a persistent service worker.',
    'if ("serviceWorker" in navigator && !qs.has("shot") && location.protocol!=="file:") navigator.serviceWorker.register("./sw.js");');
  // Use a private cache family. Never remove another worker’s caches.
  sw=sw.replaceAll('sa3d-',ns).replace('const SHELL = [','const SHELL = ["tex/grass.jpg","tex/leaves.webp","tex/bark.jpg",'+
    fs.readdirSync(path.join(out,'art')).filter(f=>f.endsWith('.webp')).map(f=>JSON.stringify('art/'+f)+',').join(''));
  if(variant==='after') {
    ({html,game,sw}=require('./integrate.cjs')({html,game,sw,once,out,ns}));
  }
  if(probe) html=once(html,'window.__ready = true;', 'window.__proof={THREE,farmer,setWalk,updateHands,handPunch,setQuality,placeWalkCamera,composer,rig:()=>authoredHands?.state.status, skin:()=>!hands.visible&&camera.children.some(c=>c.visible&&c.userData.authoredHands),refresh:()=>{'+
    (variant==='after'?'studio.update(0,2);':'')+'}};\nwindow.__ready = true;');
  write('index.html',html);
  write('game.js',game);
  write('sw.js',sw);
  for(const file of fs.readdirSync(out).filter(f=>f.endsWith('.js')||f==='index.html')){
    if(file==='sw.js')continue;
    write(file,read(file).replaceAll('sunny-acres-3d-v1',ns+'farm').replaceAll('sa3d-',ns));
  }
  const target=path.join(root,'visual-output',variant);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  if(fs.existsSync(target))throw Error('Refusing to replace existing build');
  fs.renameSync(out,target);
  return target;
}
module.exports={build};
if(require.main===module) build(process.argv[2]||'after');
