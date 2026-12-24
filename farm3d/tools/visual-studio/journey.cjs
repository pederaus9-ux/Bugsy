'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../../tests/node_modules/playwright');
const {serve}=require('./capture.cjs'),{pack}=require('./pack.cjs'),{build}=require('./build.cjs');
const out=path.resolve('visual-evidence');
fs.mkdirSync(out,{recursive:true});
const result={errors:0,external:0,blocked:0};
const checkpoint=(stage,extra={})=>{
  Object.assign(result,{stage},extra);
  fs.writeFileSync(path.join(out,'journey.json'),JSON.stringify(result));
};
async function mobile(browser,url,portable){
  const label=portable?'portable':'worker';
  const context=await browser.newContext({isMobile:true,hasTouch:true,deviceScaleFactor:1,
    screen:{width:740,height:360},viewport:{width:740,height:360}});
  const page=await context.newPage();
  page.setDefaultTimeout(105000);
  page.on('pageerror',e=>{
    result.errors++;
    result.errorType=['SyntaxError','TypeError','ReferenceError'].includes(e.name)?e.name:'Error';
    result.lines=Array.from(e.stack.matchAll(/:(\d+):\d+/g),m=>+m[1]).slice(0,4);
    page.evaluate(()=>{window.mobileFailed=true}).catch(()=>{});
  });
  page.on('console',m=>{
    const t=m.text();
    if(m.type()==='error'&&/shader error|validate_status|gl_invalid/i.test(t))result.errors++;
    if(/content security policy/i.test(t))result.blocked++;
  });
  page.on('request',r=>{
    const u=new URL(r.url());if(u.protocol.startsWith('http')&&u.hostname!=='127.0.0.1')result.external++;
  });
  if(portable)await context.setOffline(true);
  checkpoint(label+'-boot');
  const ready=async()=>{
    await page.waitForFunction(()=>window.mobileFailed||window.__ready&&!document.getElementById('loading')&&!document.getElementById('authGate')?.matches(':not([hidden])'));
    assert.equal(result.errors,0);
  };
  await page.goto(url+'?debug&weather=clear&theme=&season=summer&preset=noon');
  await ready();
  checkpoint(label+'-overhead');
  assert(await page.evaluate(()=>{
    const d=window.__dbg;
    return !d.walk&&d.G.S.level===12&&!d.G.SANDBOX&&d.animals.length>=9&&navigator.maxTouchPoints>0&&
      !window.saAuth?.fb&&d.G.SAVE_KEY==='sunny-studio-after-farm';
  }));
  const capture=async k=>page.screenshot({path:path.join(out,label+'-'+k+'.png')});
  await capture('hud');
  const samples=async()=>page.evaluate(async()=>{
    const data=[];let prev;
    for(let i=0;i<14;i++){
      const v=await new Promise(requestAnimationFrame);
      if(i>=2)data.push(+(v-prev).toFixed(1));
      prev=v;
    }
    return data;
  });
  if(!portable)result.autoOverhead=await samples();
  const tap=async selector=>{
    const b=await page.locator(selector).boundingBox();assert(b&&b.width>0&&b.x>=0&&b.x+b.width<=741);
    await page.locator(selector).tap({timeout:30000});
  };
  checkpoint(label+'-menu');
  await tap('#preview-tools-launch');
  await capture('tools');
  await tap('#walkBtn');
  checkpoint(label+'-first');
  await page.waitForFunction(()=>window.__dbg.walk&&__dbg.camera.getObjectByName('Authored first-person hands')?.visible);
  const rig=await page.evaluate(()=>{
    let n=0;
    __dbg.camera.getObjectByName('Authored first-person hands').traverseVisible(o=>{if(o.isSkinnedMesh&&o.skeleton.bones.length)n++});
    return n;
  });
  assert(rig>0);
  await capture('first');
  if(!portable)result.autoFirst=await samples();
  const moved=await page.evaluate(async()=>{
    const a=__dbg.walk.pos.clone();
    const emit=t=>window.dispatchEvent(new KeyboardEvent(t,{code:'KeyW',key:'w',bubbles:true}));
    emit('keydown');
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
    emit('keyup');return __dbg.walk.pos.distanceTo(a);
  });
  checkpoint(label+'-movement',{[label+'Authored']:rig,[label+'MovedMm']:Math.round(moved*1000)});
  assert(moved>.001);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!__dbg.walk);
  checkpoint(label+'-save');
  const saved=await page.evaluate(()=>{
    const G=__dbg.G;
    if(!G.harvest(0,true)||!G.plant(24,'corn',true)||!G.save())return null;
    return [G.S.coins,G.S.barn.corn,G.S.plots[24].crop,G.S.pens.cow.list.length,JSON.stringify(G.S.layout?.animalPens)];
  });
  assert(saved);
  if(!portable){
    checkpoint('precache');
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    assert(await page.evaluate(async()=>{
      const c=await caches.open('sunny-studio-after-v94');
      return (await Promise.all(['index.html','assets/hands/hands-candidate.glb?v=2','visual-maps/rough_wood_diff_1k.jpg','surfaces.js','forged.js'].map(k=>c.match(k)))).every(r=>r?.ok);
    }));
    await context.setOffline(true);
  }
  checkpoint(label+'-offline');
  await page.reload();await ready();
  await page.waitForFunction(()=>__dbg.camera.getObjectByName('Authored first-person hands')?.userData.authoredHands.state.status==='ready');
  const restored=await page.evaluate(()=>{
    const G=__dbg.G;
    return [G.S.coins,G.S.barn.corn,G.S.plots[24].crop,G.S.pens.cow.list.length,JSON.stringify(G.S.layout?.animalPens)];
  });
  assert.deepEqual(restored,saved);
  await capture('offline');
  assert.equal(result.external,0);assert.equal(result.errors,0);
  checkpoint(label+'-pass',{[label+'Reload']:true});
  await context.close();
}
async function main(){
  checkpoint('pack');
  const folder=pack('after');
  checkpoint('launch');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  try{
    await mobile(browser,pathToFileURL(path.join(folder,'Sunny-Acres-after.html')).href,true);
    fs.renameSync('visual-output/after','visual-output/packed-source');
    checkpoint('build-worker');
    const server=serve(build('after'));
    await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
    try{await mobile(browser,'http://127.0.0.1:'+server.address().port+'/',false)}
    finally{server.close()}
    checkpoint('passed');
  }finally{await browser.close()}
}
main().catch(e=>{
  checkpoint(result.stage,{line:+(e.stack.match(/journey\.cjs:(\d+)/)?.[1]||0),packLine:+(e.stack.match(/pack\.cjs:(\d+)/)?.[1]||0),timeout:e.name==='TimeoutError'});
  process.exitCode=1;
});
