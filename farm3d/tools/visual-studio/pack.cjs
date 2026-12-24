'use strict';
// Portable review copy: inline the real ESM graph including async dependencies,
// bind every asset to local Blob bytes, and bundle both pen workers separately.
const fs=require('node:fs'),path=require('node:path');
const esbuild=require('../../../visual-deps/node_modules/esbuild');
const {build}=require('./build.cjs');
function pack(variant){
  const dir=build(variant),read=f=>fs.readFileSync(path.join(dir,f),'utf8');
  let html=read('index.html');
  if(html.includes('__proof='))throw Error('Test hooks cannot ship in the portable copy');
  const media={};
  function put(key,folder,type){
    media[key]=[type,fs.readFileSync(path.join(dir,folder)).toString('base64')];
  }
  for(const folder of ['art','tex','visual-maps']){
    if(!fs.existsSync(path.join(dir,folder)))continue;
    for(const f of fs.readdirSync(path.join(dir,folder))){
      if(!/\.(jpg|webp)$/.test(f))continue;
      put(folder+'/'+f,folder+'/'+f,f.endsWith('webp')?'image/webp':'image/jpeg');
    }
  }
  put('hands','assets/hands/hands-candidate.glb','model/gltf-binary');
  const js=(source,name)=>{
    const bundled=esbuild.buildSync({stdin:{contents:source,resolveDir:dir,sourcefile:name,loader:'js'},
      write:false,bundle:true,format:'esm',target:'es2022',platform:'browser',minify:false,legalComments:'inline'});
    return bundled.outputFiles[0].text;
  };
  for(const w of ['pasture','placement']){
    const name='animal-pen-'+w+'-worker.js';
    media[w]=['text/javascript',Buffer.from(js(read(name),name)).toString('base64')];
  }
  const update=(file,transform)=>{
    const src=read(file),dest=transform(src);
    if(src===dest)throw Error('Stale media anchor '+file);
    fs.writeFileSync(path.join(dir,file),dest);
  };
  update('animal-pen-placement-controller.js',s=>s.replace("new URL('./animal-pen-placement-worker.js?v=4',import.meta.url)","globalThis.reviewMedia.placement"));
  update('art/authored-hands.js',s=>s.replace("new URL('../assets/hands/hands-candidate.glb?v=2',import.meta.url)","{href:globalThis.reviewMedia.hands}"));
  update('game.js',s=>s.replace('${ART_PATH.p}${k}.webp',"${globalThis.reviewMedia['art/'+k+'.webp']}"));
  if(variant==='after')update('valley.js',s=>s.replace("loader.load('visual-maps/'+name+'_'+channel+'_1k.jpg')","loader.load(globalThis.reviewMedia['visual-maps/'+name+'_'+channel+'_1k.jpg'])"));
  html=html.replace(/<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/g,'')
    .replace(/<link rel="stylesheet" href="([\w-]+\.css)[^"]*">/g,(_,f)=>'<style>'+read(f)+'</style>')
    .replace(/<script type="module" src="([^"]+)"><\/script>/g,(_,f)=>'<script type="module">import "./'+f+'";</script>')
    .replace(/<script type="module"([^>]*)>([\s\S]*?)<\/script>/g,(_,attributes,source)=>{
      const local=source.replace(/TEX \+ "([^"]+)"/g,"globalThis.reviewMedia['tex/$1']")
        .replace(/ART \+ ([\w.]+) \+ "\.webp"/g,"globalThis.reviewMedia['art/'+$1+'.webp']")
        .replace(/\$\{ART \+ ([\w.]+)\}\.webp/g,(_,k)=>"${globalThis.reviewMedia['art/'+k+'.webp']}")
        .replace("new URL('./animal-pen-pasture-worker.js?v=1',location.href)","globalThis.reviewMedia.pasture");
      const bundle=js(local,'entry.js');
      if(/<\/script/i.test(bundle))throw Error('Unsafe script boundary');
      return '<script type="module"'+attributes+'>'+bundle+'</script>';
    });
  const intro='<script>globalThis.reviewMedia={};for(const [key,[type,raw]] of Object.entries('+JSON.stringify(media)+')){const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));globalThis.reviewMedia[key]=URL.createObjectURL(new Blob([bytes],{type}));}</script>';
  html=html.replace("connect-src 'self';","connect-src blob:;").replace("script-src 'self' 'unsafe-inline'","script-src 'unsafe-inline' blob:")
    .replace("style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:","style-src 'unsafe-inline'; font-src data:")
    .replace('</head>',()=>intro+'</head>');
  if(!html.includes('globalThis.reviewMedia.hands')||html.includes('firebaseapp.com')||html.includes('discord.com/api/webhooks'))throw Error('Review boundary');
  const output=path.resolve('portable');
  fs.mkdirSync(output,{recursive:true});
  fs.writeFileSync(path.join(output,'Sunny-Acres-'+variant+'.html'),html);
  fs.copyFileSync(path.join(dir,'lib/THREE-LICENSE.txt'),path.join(output,'THREE-LICENSE.txt'));
  if(variant==='after')fs.copyFileSync(path.join(dir,'visual-maps/license.json'),path.join(output,'Poly-Haven.json'));
  return output;
}
module.exports={pack};
if(require.main===module)pack(process.argv[2]||'after');
