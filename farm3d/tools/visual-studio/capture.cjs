'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('../../tests/node_modules/playwright');
const {build}=require('./build.cjs');
const dir=path.resolve('visual-evidence');
fs.mkdirSync(dir,{recursive:true});
const report={stage:'build',errors:0};
function record(stage,add={}) {
  Object.assign(report,{stage},add);
  fs.writeFileSync(path.join(dir,'metrics.json'),JSON.stringify(report,null,2));
}
const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.jpg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary','.png':'image/png','.webmanifest':'application/manifest+json'};
function serve(folder) {
  return http.createServer((req,res)=>{
    try {
      const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      const file=path.resolve(folder,p==='/'?'index.html':'.'+p);
      if(!file.startsWith(folder+path.sep)||!fs.statSync(file).isFile())throw Error();
      res.writeHead(200,{'Content-Type':type[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
      fs.createReadStream(file).pipe(res);
    } catch {res.writeHead(404);res.end();}
  });
}
async function run(variant,benchOnly=false,design=false){
  const folder=build(variant,true),server=serve(folder);
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const name=k=>path.join(dir,variant+'-'+k);
  record(variant+'-launch');
  let browser;
  try {
    browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
    const context=await browser.newContext({viewport:{width:960,height:540},timezoneId:'America/Chicago'});
    const page=await context.newPage();
    page.setDefaultTimeout(120000);
    const errors=[];
    page.on('pageerror',e=>{
      errors.push(e.name);page.evaluate(()=>{window.__failedShot=true}).catch(()=>{});
      record(report.stage,{errors:errors.length,
        fault:['ReferenceError','SyntaxError','TypeError','RangeError'].includes(e.name)?e.name:'Error',
        frame:Array.from(e.stack.matchAll(/(?:\.js|\/\?[^\s]*?):(\d+):\d+/g),m=>+m[1]).slice(0,6)});
    });
    page.on('console',m=>{if(m.type()==='error' && /Shader Error|VALIDATE_STATUS|GL_INVALID/.test(m.text())){
      errors.push('Shader');report.errors=errors.length;report.shaderKind=['syntax error','undeclared identifier','preprocessor','function','redefinition','operand','ERROR'].find(t=>m.text().includes(t));report.shader=Array.from(m.text().matchAll(/ERROR: \d+:(\d+):/g),m=>+m[1]).slice(0,8);
    }});
    await page.addInitScript(()=>{
      let n=14271;
      Math.random=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
      Date.now=()=>1801324800000;
    });
    record(variant+'-boot');
    await page.goto(url+'?shot&debug&testfarm&artHands&theme=&season=summer&weather=clear&preset=noon&sim=0');
    await page.waitForFunction(()=>window.__done&&window.__proof?.rig()==='ready'||window.__failedShot);
    if(errors.length)throw Error('Page did not initialize');
    record(variant+'-ready',{errors:errors.length});
    await page.evaluate(()=>{document.getElementById('loading')?.remove();__dbg.G.PREFS.quality='high';window.__proof.setQuality('high')});
    const capture=async(k,args=null)=>{
      record(variant+'-'+k,{errors:errors.length});
      const data=await page.evaluate(({k,args})=>{
        const d=window.__dbg,proof=window.__proof,{renderer,scene,camera}=d;
        if(args?.preset){d.G.THEME.season=args.season;d.setPreset(args.preset)}
        if(args?.pos){camera.position.fromArray(args.pos);camera.lookAt(...args.at)}
        let restore=()=>{};
        if(args?.actor){
          const a=d.animals.find(o=>o.kind===k),p=a?a.g.position:k==='field'?d.plots[0].g.position:proof.farmer.position;
          const h=a?a.S.h:k==='field'?3:1.88;
          if(a){
            // Photography mark on the lane, after simulation is paused.
            // Return every actor before advancing the game or sampling another shot.
            const old=p.clone(),yaw=a.model.rotation.y;
            p.set(0,0,11.5);a.model.rotation.y=0;
            restore=()=>{p.copy(old);a.model.rotation.y=yaw;scene.updateMatrixWorld(true)};
            const m=k==='sheep'?1.28:k==='horse'?1.12:1;
            camera.position.set(p.x+h*1.85*m,h*.78*m,p.z-h*1.38*m);
            camera.lookAt(p.x,h*.52*m,p.z-.08*h);
          }else if(k==='field'){
            camera.position.set(p.x+2.6,2.8,p.z+3.8);camera.lookAt(p.x,.56,p.z);
          }else{
            camera.position.set(p.x+1.2,1.51,p.z+3.35);camera.lookAt(p.x,.98,p.z);
          }
        }
        if(args?.close){
          const a=d.animals.find(o=>o.kind===args.close),r=a||proof.farmer.userData.live;
          const p=r.g.position,old=p.clone(),yaw=r.model.rotation.y;
          if(a){p.set(0,0,11.5);r.model.rotation.y=0;}
          const at=r.head.getWorldPosition(new proof.THREE.Vector3());
          const h=a?a.S.h:.92;
          if(a){
            camera.position.copy(at).add(new proof.THREE.Vector3(h*.34,.067*h,-h*.99));
          }else camera.position.copy(at).add(new proof.THREE.Vector3(-.31,.06,1.14));
          camera.lookAt(at.x,at.y-.08*h,at.z);
          restore=()=>{p.copy(old);r.model.rotation.y=yaw;scene.updateMatrixWorld(true)};
        }
        if(k==='third'||k==='hands'){
          if(d.walk)proof.setWalk(false);
          proof.setWalk(true,new proof.THREE.Vector2(-1.5,13),k==='hands');
          d.walk.yaw=0;
          proof.placeWalkCamera();proof.updateHands(0,2,1);
          if(k==='hands'&&!proof.skin())throw Error('Authored hands missing');
        }
        proof.refresh();scene.updateMatrixWorld(true);
        proof.composer.render(0);
        const jpg=renderer.domElement.toDataURL('image/jpeg',.94).split(',')[1];restore();return jpg;
      },{k,args});
      fs.writeFileSync(name(k+'.jpg'),Buffer.from(data,'base64'));
      if(k==='overview')await page.screenshot({path:name('ui.png')});
    };
    let labels;
    if(design){
      const shots=[
        ['horse-yard',[-13,4.6,-12.1],[-14.15,2.36,-29]],
        ['sheep-yard',[11,4.53,-12.6],[13.51,2.07,-28.7]],
        ['dairy-yard',[-5.46,8.68,-20.3],[-2.21,2.32,-37.1]],
        ['hen-house',[-15.28,3.87,5.62],[-11.46,1.617,-1.389]],
        ['dog-basket',[4.45,2.612,-12.96],[1.969,.252,-11.54]],
        ['cat-basket',[-4.1,1.975,-10.147],[-1.667,.244,-8.93]],
        ['provisions',[11.08,7.1,23.08],[10.3,2.68,14.24]],
        ['cloth-and-milk',[8.4,4.5,30.19],[10.18,2.41,19.4]],
        ['market',[1.829,2.298,28.5],[3.7,1.367,22.64]],
        ['crossroads',[18,11,32.5],[9.8,2.741,17]],
        ['sheep-approach',[12.6,1.61,-19.6],[12.9,1.834,-28.5]],
        ['night-stable',[-18.9,2.96,-17.9],[-14.35,2.49,-29.2]]
      ];
      labels=shots.map(a=>a[0]);
      for(const [k,pos,at] of shots)await capture(k,{pos,at,...(k==='night-stable'?{preset:'night',season:'summer'}:{})});
      if(variant==='after'){
        const names=await page.evaluate(()=>{const flags=[];__dbg.scene.traverseVisible(o=>{if(/^(Trade |Homestead |Produce stand)/.test(o.name)&&!o.name.endsWith('lamps'))flags.push(o.name)});return [...new Set(flags)]});
        record('decorated',{distinctSites:names.length,sites:names.map(n=>n.replace(/ /g,'_'))});
        if(names.length!==13)throw Error('Incomplete tour');
      }
    }else{
    await capture('overview');
    record(variant+'-profile');
    const bench=()=>page.evaluate(async()=>{
      const {renderer,scene}=window.__dbg,{composer,refresh}=window.__proof;
      const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
      const buf=new Uint8Array(4),samples=[];
      renderer.info.autoReset=false;
      for(let i=0;i<10;i++){
        await new Promise(requestAnimationFrame);
        renderer.info.reset();
        const start=performance.now();
        refresh();scene.updateMatrixWorld(true);composer.render(.016);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
        if(i>=2)samples.push(+(performance.now()-start).toFixed(1));
      }
      const {calls,triangles}=renderer.info.render;
      renderer.info.autoReset=true;
      return {backend:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).includes('SwiftShader')?'SwiftShader':'other',calls,triangles,samples};
    });
    const result=await bench();
    record(variant+'-profiled',{[variant]:result});
    if(benchOnly){await page.close();return;}
    if(variant==='after'){
      await page.evaluate(()=>{__dbg.G.PREFS.quality='maximum'; window.__proof.setQuality('maximum')});
      await capture('maximum');record('maximum',{maximum:await bench()});
      for(const mode of ['battery','balanced']){
        await page.evaluate(m=>{__dbg.G.PREFS.quality=m;__proof.setQuality(m)},mode);
        await capture(mode);
        record(mode,{[mode]:await bench()});
      }
      await page.evaluate(()=>{__dbg.G.PREFS.quality='maximum';__proof.setQuality('maximum')});
    }
    await capture('wide',{pos:[-16,8.6,24],at:[-3,2,4]});
    await capture('barn',{pos:[3.2,4.8,19.5],at:[0,4.2,3.7]});
    for(const k of ['field','farmer','cow','horse','sheep','chicken','dog','cat'])await capture(k,{actor:true});
    for(const [season,preset] of [['spring','morning'],['fall','golden'],['summer','rain'],['winter','snow'],['summer','night'],['summer','noon']]){
      await capture(preset,{season,preset,pos:[5,6.9,20],at:[0,3,1]});
    }
    await capture('pens',{pos:[0,16,-6],at:[1,0,-32]});
    await capture('workshops',{pos:[7,3.3,26],at:[7,1.65,14]});
    for(const id of ['farmer','dog','cat','hen','cow','horse','sheep']){
      await capture('close-'+id,{close:id==='hen'?'chicken':id});
    }
    await capture('silo',{pos:[11.53,7.48,9.58],at:[6.2,5.61,-3.5]});
    await capture('trough',{pos:[9.21,2.23,8.03],at:[8,.69,6.2]});
    await capture('mill',{pos:[19.26,2.53,17.65],at:[15.08,1.78,14.34]});
    await capture('grove',{pos:[-13.13,2.12,12.12],at:[-8.9,3.58,4.03],season:'summer',preset:'noon'});
    await capture('grove-snow',{pos:[-13.13,2.12,12.12],at:[-8.9,3.58,4.03],season:'winter',preset:'snow'});
    await capture('harvest',{pos:[-22,3.93,17],at:[-6,2,2],season:'fall',preset:'golden'});
    await capture('third',{season:'summer',preset:'noon'});await capture('hands');
    labels='overview barn field farmer cow horse sheep chicken dog cat third hands morning golden rain snow night noon close-farmer close-dog close-cat close-hen close-cow close-horse wide pens workshops close-sheep ui-overview overview silo trough mill grove grove-snow harvest'.split(' ');
    }
    for(let i=0;i<labels.length/6;i++){
      const jpg=await page.evaluate(async images=>{
        const canvas=document.createElement('canvas');canvas.width=864;canvas.height=729;
        const ctx=canvas.getContext('2d');
        for(const [i,data] of images.entries()){
          const img=new Image();img.src='data:image/jpeg;base64,'+data;await img.decode();
          ctx.drawImage(img,i%2*432,Math.floor(i/2)*243,432,243);
        }
        return canvas.toDataURL('image/jpeg',.74).split(',')[1];
      },labels.slice(i*6,i*6+6).map(k=>fs.readFileSync(name(k==='ui-overview'?'ui.png':k+'.jpg')).toString('base64')));
      fs.writeFileSync(name('sheet'+i+'.jpg'),Buffer.from(jpg,'base64'));
    }
    if(errors.length){record(variant+'-render-errors',{errors:errors.length});throw Error('Render error')}
    await page.close();
  }finally{await browser?.close();server.close()}
}
module.exports={serve};
if(require.main===module)(async()=>{
  const version=process.argv[2];
  // Baseline and all fixed presets share the very same machine for timings.
  if(version==='architecture'){
    await run('before',false,true);await run('after',false,true);
  }else{
    if(version==='after')await run('before',true);
    await run(version);
  }
  record('done');
})().catch(e=>{
  record(report.stage,{failure:['TypeError','ReferenceError','SyntaxError','TimeoutError'].includes(e.name)?e.name:'Error',line:+(e.stack.match(/capture\.cjs:(\d+)/)?.[1]||0)});
  process.exitCode=1;
});
