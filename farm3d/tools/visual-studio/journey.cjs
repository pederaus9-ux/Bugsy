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
async function mobile(browser,url,label,replaceWorker){
  const portable=label==='portable';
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
  if(label==='worker')result.autoOverhead=await samples();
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
  // Pose changes use the loaded GLB, including its skinned finger chains.
  const sampleHand=()=>page.evaluate(()=>{
    const rig=__dbg.camera.getObjectByName('Authored first-person hands');
    rig.updateMatrixWorld(true);
    return rig.matrixWorld.toArray().map(x=>Math.round(x*1e5));
  });
  const pose=await sampleHand();
  if(label==='worker')result.autoFirst=await samples();
  const moved=await page.evaluate(async()=>{
    const a=__dbg.walk.pos.clone();
    const emit=t=>window.dispatchEvent(new KeyboardEvent(t,{code:'KeyW',key:'w',bubbles:true}));
    emit('keydown');
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
    emit('keyup');return __dbg.walk.pos.distanceTo(a);
  });
  checkpoint(label+'-movement',{[label+'Authored']:rig,[label+'MovedMm']:Math.round(moved*1000)});
  assert(moved>.001);
  assert.notDeepEqual(await sampleHand(),pose);
  await capture('stride');
  if(portable){
    checkpoint('portable-hands');
    // At neutral pitch the original game rests the arms beside the player.
    // Look down in the real game loop. Do not substitute a test hand or
    // disable the player motion, camera attachment or action adapters.
    await page.evaluate(async()=>{
      __dbg.walk.pitch=-1.26;
      for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
    });
    await capture('lookdown');
    const feed=await page.evaluate(async()=>{
      const d=__dbg,c=d.camera,rig=c.getObjectByName('Authored first-person hands');
      const control=rig.userData.authoredHands,update=control.update;
      let phase=-1,observed=0,pose=null,slotCount=0;
      control.update=function(input){
        const value=update.call(this,input);
        if(input.visible&&input.kind==='feed'){phase=input.phase;observed++;}
        return value;
      };
      const frame=()=>new Promise(requestAnimationFrame);
      const project=()=>{
        c.updateMatrixWorld(true);
        let count=0;
        const v=c.position.clone();
        rig.traverseVisible(o=>{
          if(!o.isSkinnedMesh)return;
          const total=o.geometry.attributes.position.count;
          for(let i=0;i<total;i+=8){
            o.getVertexPosition(i,v);
            v.applyMatrix4(o.matrixWorld).project(c);
            if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))<1)count++;
          }
        });
        return count;
      };
      const rest=project();
      try{
        document.getElementById('throwBtn').click();
        for(let i=0;i<12;i++){
          await frame();
          if(phase>.22&&phase<.99){
            slotCount=project();
            if(slotCount){
              d.renderScene();
              pose=d.renderer.domElement.toDataURL('image/jpeg',.9).split(',')[1];
              break;
            }
          }
        }
      }finally{control.update=update;d.walk.pitch=-.1}
      return {rest,observed,slotCount,pose};
    });
    checkpoint('portable-reach',{restVertices:feed.rest,reachVertices:feed.slotCount,feedSamples:feed.observed});
    assert(feed.rest>0&&feed.observed>0&&feed.slotCount>0&&feed.pose);
    fs.writeFileSync(path.join(out,'portable-reach.jpg'),Buffer.from(feed.pose,'base64'));
  }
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
    if(replaceWorker){
      checkpoint('update-ready');
      assert(await page.evaluate(()=>caches.has('sunny-studio-after-initial')));
      replaceWorker();
      checkpoint('update-install');
      await page.evaluate(async()=>{
        const sw=navigator.serviceWorker;
        const prior=sw.controller;
        const reg=await sw.ready;
        window.updatedWorker=false;
        sw.addEventListener('controllerchange',()=>{window.updatedWorker=!!sw.controller&&prior!==sw.controller;},{once:true});
        await reg.update();
      });
      // Controller handoff may precede the activate event's cache cleanup.
      await page.waitForFunction(()=>window.updatedWorker&&navigator.serviceWorker.controller?.state==='activated');
      checkpoint('update-activated');
      assert.equal(await page.evaluate(()=>caches.has('sunny-studio-after-initial')),false);
      checkpoint('update-installed',{workerChanged:true});
    }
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
  if(replaceWorker){
    assert(await page.evaluate(()=>!!__dbg.scene.getObjectByName('Architectural details')));
    result.upgradedScene=true;
  }
  if(portable){
    checkpoint('portable-settings');
    await tap('#preview-tools-launch');
    await tap('#preview-tools-menu [data-p="settings"]');
    const choice='[data-act="quality"][data-k="maximum"]';
    await tap(choice);
    await page.waitForFunction(()=>__dbg.G.PREFS.quality==='maximum');
    assert.equal(await page.locator(choice).getAttribute('aria-pressed'),'true');
    await capture('graphics');
    await tap('[data-act="quality"][data-k="auto"]');
    await page.waitForFunction(()=>__dbg.G.PREFS.quality==='auto');
    result.changedPreset=true;
    const source=['hud.png','first.png','lookdown.png','reach.jpg','offline.png','graphics.png'].map(n=>{
      const b=fs.readFileSync(path.join(out,label+'-'+n));
      return 'data:image/'+(n.endsWith('jpg')?'jpeg':'png')+';base64,'+b.toString('base64');
    });
    const review=await page.evaluate(async images=>{
      const canvas=document.createElement('canvas');canvas.width=888;canvas.height=648;
      const ctx=canvas.getContext('2d');
      for(const [i,data] of images.entries()){
        const img=new Image();img.src=data;await img.decode();
        ctx.drawImage(img,i%2*444,Math.floor(i/2)*216,444,216);
      }
      for(const quality of [.76,.67,.57,.45]){
        const jpeg=canvas.toDataURL('image/jpeg',quality).split(',')[1];
        if(jpeg.length*3/4<215000)return jpeg;
      }
      throw Error('Thumbnail outside review budget');
    },source);
    fs.writeFileSync(path.join(out,'mobile-sheet0.jpg'),Buffer.from(review,'base64'));
  }
  assert.equal(result.external,0);assert.equal(result.errors,0);assert.equal(result.blocked,0);
  checkpoint(label+'-pass',{[label+'Reload']:true});
  await context.close();
}
async function main(){
  const mode=process.argv[2];
  assert(['portable','worker','update','fair','compact'].includes(mode));
  checkpoint('launch');
  const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
  try{
    if(mode==='fair'||mode==='compact'){
      const folder=pack('after');
      await require('./festival.cjs')(browser,pathToFileURL(path.join(folder,'Sunny-Acres-after.html')).href,checkpoint,result,mode==='compact');
    }else if(mode==='portable'){
      const folder=pack('after');
      await mobile(browser,pathToFileURL(path.join(folder,'Sunny-Acres-after.html')).href,mode);
    }else{
      const candidate=build('after');
      let root=candidate,upgrade;
      if(mode==='update'){
        root=build('before');
        // Both synthetic installs share a dedicated disposable namespace.
        // Only their private cache names differ. No real release number.
        for(const f of fs.readdirSync(root).filter(n=>n.endsWith('.js')||n==='index.html')){
          const p=path.join(root,f);
          const body=fs.readFileSync(p,'utf8').replaceAll('sunny-studio-before-','sunny-studio-after-');
          fs.writeFileSync(p,f==='sw.js'?body.replace('sunny-studio-after-v94','sunny-studio-after-initial'):body);
        }
        upgrade=()=>{
          fs.renameSync(root,root+'-original');
          fs.renameSync(candidate,root);
        };
      }
      const server=serve(root);
      await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
      try{await mobile(browser,'http://127.0.0.1:'+server.address().port+'/',mode,upgrade)}
      finally{server.close()}
    }
    checkpoint('passed');
  }finally{await browser.close()}
}
main().catch(e=>{
  checkpoint(result.stage,{failure:e.name?.replace(/[^a-zA-Z]/g,'').slice(0,22),cause:['Timeout','closed','crashed','attached','strict','visible','intercept','SyntaxError','ERR_','limit','bounds','Assertion','Protocol'].filter(k=>e.message.includes(k)),fairLine:+(e.stack.match(/festival\.cjs:(\d+)/)?.[1]||0),line:+(e.stack.match(/journey\.cjs:(\d+)/)?.[1]||0),packLine:+(e.stack.match(/pack\.cjs:(\d+)/)?.[1]||0),timeout:e.name==='TimeoutError'});
  process.exitCode=1;
});
