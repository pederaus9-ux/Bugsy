'use strict';
// Real service workers on a new loopback origin. All data below are synthetic.
// Only the finite step number leaves the test runner.
const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path');
const assert=require('node:assert/strict');
const {start,root}=require('./browser-harness.cjs');
const {updateWorker}=require('./worker-transition.cjs');
const {revealCornerAction}=require('./helpers/a52-browser-navigation.cjs');
const {receipt}=require('./helpers/a54-scope.cjs');
const report=n=>fs.writeFileSync('a54-stage.txt',String(n));
let h;
(async()=>{
  report(0);
  try {
    const missing=new Set();
    h=await start({serviceWorkers:'allow',deviceScaleFactor:1,ref:receipt.base,missingFiles:missing});
    const s=await h.setup({width:844,height:390},true,'summer-update'),p=s.page;
    const boot=async()=>{
      await p.waitForFunction(()=>window.__ready && window.__dbg && !document.getElementById('loading'),null,{timeout:90000});
      await p.evaluate(()=>{const G=__dbg.G;G.close();G.opts.quiet=true;});
    };
    await p.addInitScript(()=>{
      localStorage.setItem('sa3d-guest','1');
      localStorage.setItem('sa3d-seen','1');
      localStorage.setItem('sa3d-pov','eyes');
    });
    report(1);
    await p.goto(h.base+'farm3d/?debug&portrait&preset=noon');await boot();
    await p.evaluate(async()=>{
      const G=__dbg.G;
      G.S.tut=99;G.S.coins=9413;G.S.nextEventAt=G.S.nextRushAt=G.S.nextVisitorAt=9e15;
      G.S.pens.chicken={owned:true,list:[0,0],meta:[{name:'Crocus',love:44,loveAt:Date.now()},{name:'Penny',love:33,loveAt:Date.now()}]};
      G.S.barn={wheat:27,chicken_feed:9};G.save();
      await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
      if(!navigator.serviceWorker.controller)await new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
    });
    report(2);
    assert(await p.evaluate(async()=>(await caches.keys()).includes('sa3d-v94') && !document.querySelector('#almanacLaunch')));
    const old=await p.evaluate(()=>localStorage.getItem(__dbg.G.SAVE_KEY));
    h.serveRef(null);
    missing.add('farm3d/summer/almanac.js');
    report(3);
    await p.evaluate(async()=>{
      const r=await navigator.serviceWorker.getRegistration();
      window.__oldSummerWorker=navigator.serviceWorker.controller;
      r.addEventListener('updatefound',()=>{
        const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='redundant')window.__incompleteFair=true;});
      },{once:true});
      await r.update();
    });
    await p.waitForFunction(()=>window.__incompleteFair===true,null,{timeout:60000});
    assert(await p.evaluate(()=>navigator.serviceWorker.controller===window.__oldSummerWorker));
    assert.equal(await p.evaluate(()=>localStorage.getItem(__dbg.G.SAVE_KEY)),old);
    report(4);
    missing.clear();assert((await updateWorker(p)).requestedWorkerControls);
    const list=['./','index.html','game.js?v=36','auth.js?v=21',...Object.keys(receipt.assets).filter(x=>!x.endsWith('.json')).map(x=>x.slice(7))];
    const hashes=await p.evaluate(async list=>{
      const keys=(await caches.keys()).filter(x=>x.startsWith('sa3d-'));
      if(keys.length!==1||keys[0]!=='sa3d-v95')throw Error('worker ownership');
      const cache=await caches.open('sa3d-v95');
      const output=[];
      for(const item of list){
        const r=await cache.match(new URL(item,location.href));if(!r?.ok)throw Error('missing shell resource');
        const data=await crypto.subtle.digest('SHA-256',await r.arrayBuffer());
        output.push(Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join(''));
      }
      return output;
    },list);
    for(const [i,f] of list.entries())assert.equal(hashes[i],crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'farm3d',f==='./'?'index.html':f.split('?')[0]))).digest('hex'));
    report(5);
    await p.reload();await boot();
    const checkFarm=async()=>assert.deepEqual(await p.evaluate(()=>{
      const G=__dbg.G;return [G.S.coins,G.have('wheat'),G.have('chicken_feed'),G.S.pens.chicken.meta[0].name,G.S.pens.chicken.meta.length];
    }),[9413,27,9,'Crocus',2]);
    await checkFarm();
    report(6);
    await p.waitForFunction(()=>__dbg.animals.filter(a=>a.kind==='chicken' && a.rig3d?.card.geometry.getAttribute('surface')).length===2,null,{timeout:60000});
    const targets=await p.evaluate(()=>['almanacLaunch','fairPin'].map(id=>{
      const rect=document.getElementById(id).getBoundingClientRect();
      return Math.min(rect.height,rect.width);
    }));
    assert(targets.every(px=>px>=44));
    await p.locator('#almanacLaunch').tap();
    await p.locator('[data-fair="tab-tour"]').tap();
    await p.locator('[data-fair="east"]').tap();
    await p.locator('[data-fair="stay"]').tap();
    await checkFarm();
    report(7);
    await p.evaluate(()=>__dbg.G.openPanel('settings'));
    await p.locator('button[data-act="quality"][data-k="maximum"]').tap();
    await p.waitForFunction(()=>__dbg.G.PREFS.quality==='maximum');
    await p.locator('button[data-act="quality"][data-k="balanced"]').tap();
    await p.evaluate(()=>{__dbg.G.close();__dbg.G.save();});
    report(8);
    await s.context.setOffline(true);
    await p.reload();await boot();await checkFarm();
    assert(await p.evaluate(()=>!!navigator.serviceWorker.controller&&!!document.querySelector('#almanacLaunch')&&__dbg.G.PREFS.quality==='balanced'));
    report(9);
    await revealCornerAction(p,'#walkBtn');await p.locator('#walkBtn').tap();
    await p.waitForFunction(()=>!!__dbg.walk);
    await p.waitForFunction(()=>__dbg.camera.children.some(c=>c.userData.authoredHands && c.visible),null,{timeout:60000});
    await checkFarm();
    await s.finish();
    report(10);
  }finally{if(h)await h.close();}
})().catch(()=>{process.exitCode=1;});
