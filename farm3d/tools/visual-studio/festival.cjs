'use strict';
// Test the exact portable page offline, using the public UI in a disposable context.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function festival(browser,url,checkpoint,result,compact=false){
  const viewport=compact?{width:640,height:320}:{width:740,height:360};
  const c=await browser.newContext({isMobile:true,hasTouch:true,screen:viewport,viewport,deviceScaleFactor:1});
  await c.setOffline(true);
  const p=await c.newPage();
  p.setDefaultTimeout(85000);
  p.on('pageerror',err=>{result.errors++;result.fault=err.name});
  p.on('request',r=>{if(/^https?:/.test(r.url()))result.external++});
  p.on('console',m=>{if(/content security policy|shader error|gl_invalid/i.test(m.text()))result.blocked++});
  const ready=async()=>p.waitForFunction(()=>window.__ready&&!document.querySelector('#loading'),null,{timeout:120000});
  const settled=async()=>{
    await p.evaluate(async()=>{
      const dialog=document.querySelector('#almanac[open]');
      if(dialog)await Promise.allSettled(dialog.getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().iterations!==Infinity).map(a=>a.finished));
      for(let i=0;i<3;i++)await new Promise(requestAnimationFrame);
    });
  };
  const img=async(name,plate)=>{
    await settled();
    const b=await p.screenshot({type:'jpeg',quality:81,animations:'disabled',timeout:110000});
    if(name==='journal'||name==='prizes'||name==='compact'){
      // Verify painted paper. The hit boxes can exist even if a compositor
      // layer failed and the player only sees the terrain below it.
      const paper=await p.evaluate(async src=>{
        const image=new Image();image.src=src;await image.decode();
        const canvas=document.createElement('canvas');
        canvas.width=image.width;canvas.height=image.height;
        const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
        const {data}=ctx.getImageData(0,0,image.width,image.height);
        let n=0;
        for(let i=0;i<data.length;i+=4)if(data[i]>232&&data[i+1]>221&&data[i+2]>179)n++;
        return Math.round(1000*n/(data.length/4));
      },'data:image/jpeg;base64,'+b.toString('base64'));
      result[name+'Paper']=paper;
    }
    fs.writeFileSync(path.join('visual-evidence','fair-'+name+'.jpg'),b);
    if(plate)fs.writeFileSync(path.join('visual-evidence','mobile-sheet'+plate+'.jpg'),b);
    if(name+'Paper' in result)assert(result[name+'Paper']>65);
  };
  async function tap(sel){
    const node=p.locator(sel);
    await node.waitFor({state:'visible'});
    await node.evaluate(async el=>{
      const book=el.closest('dialog');
      if(book)await Promise.allSettled(book.getAnimations().filter(a=>a.effect.getComputedTiming().iterations!==Infinity).map(a=>a.finished));
    });
    await node.scrollIntoViewIfNeeded();
    const r=await node.boundingBox(),v=p.viewportSize();
    if(!r||r.width<43.9||r.height<41.9||r.x<-.1||r.y<-.1||r.x+r.width>v.width+1||r.y+r.height>v.height+1){
      checkpoint('bounds',{where:sel.replace(/[^a-z0-9]/gi,''),rect:r&&[r.x,r.y,r.width,r.height].map(Math.round),screen:[v.width,v.height]});
      await img('bounds',5);assert.fail(sel);
    }
    await node.tap();
  }
  const action=key=>tap('[data-fair="'+key+'"]:visible');
  const stamp=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('sunny-studio-after-fair-v1')));
  const save=()=>p.evaluate(()=>{
    const {S}=__dbg.G;
    return JSON.stringify([S.coins,S.gems,S.xp,S.level,S.barn,S.layout,S.stats,S.pens.cow.list.length]);
  });
  const cam=()=>p.evaluate(()=>{const m=__dbg.cam;return [m.dist,m.pitch,m.yaw,...m.target.toArray()]});
  checkpoint('fair-boot');
  await p.goto(url+'?debug&weather=clear&season=summer&theme=&preset=noon');
  await ready();
  if(compact){
    // A complete second launch in a small viewport. Rotation is covered by
    // the separate hosted test, using both portrait and landscape.
    checkpoint('compact-open');
    await p.waitForFunction(()=>innerWidth===640&&innerHeight===320);
    await tap('#almanacLaunch');await action('tab-daily');
    await img('compact',1);
    checkpoint('compact-close');
    await tap('#almanac .fairClose');
    const start=await cam(),names=new Set();
    await tap('#almanacLaunch');await action('tab-tour');
    for(let i=0;i<14;i++){
      checkpoint('compact-site'+i);
      const title=p.locator('#fairStage .trackTop');
      assert((await title.locator('small').textContent()).includes((i+1)+' of 14'));
      names.add(await title.locator('strong').innerText());
      if([0,1,2,3].includes(i))await img('site'+i,i+2);
      else await img('site'+i);
      await action('east');
    }
    assert.equal(names.size,14);result.tourStops=names.size;
    await tap('#fairStage .fairClose');
    assert.deepEqual(await cam(),start);
    checkpoint('compact-barn');
    await tap('#preview-barn-launch');await img('barnMenu');
    assert.equal(result.external+result.errors+result.blocked,0);
    await c.close();
    return;
  }
  const initial=await save();
  checkpoint('fair-open');
  await tap('#almanacLaunch');
  await p.waitForSelector('#almanac[open] .locations');
  await img('journal',1);
  await action('tab-fair');await p.waitForSelector('#almanac .prizes');await img('prizes',2);
  checkpoint('tour-open');
  await action('tab-tour');await p.waitForSelector('#fairStage .survey');
  await img('stables');
  await action('east');await action('west');await tap('#fairStage .fairClose');
  await p.waitForSelector('#almanacLaunch');
  await tap('#almanacLaunch');
  await action('tab-baskets');await p.waitForSelector('.basketList');await img('baskets');
  await action('crop-wheat');await p.waitForSelector('#fairSpot');
  await tap('#almanacLaunch');
  await action('tab-fair');await action('unpin');await action('unpin');
  await action('tab-daily');await img('quests');
  await action('tab-sky');await img('light');
  await action('tab-trail');
  const home=await cam();
  await action('find2');
  await tap('#fairStage .fairClose');
  assert.deepEqual(await cam(),home);
  assert.deepEqual((await stamp()).stamps,[0,0,0]);
  await tap('#fairPin');
  for(let i=0;i<3;i++){
    checkpoint('fair-location'+i);
    await action('find'+i);
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(!i){
      const wrong=p.locator('[data-bug]:not([data-bug="0"])').first();
      await wrong.tap();assert(await wrong.isDisabled());
      assert.deepEqual((await stamp()).stamps,[0,0,0]);
    }
    for(let j=0;j<3;j++){
      checkpoint('location'+i+'-round'+j);
      const n=3+j;
      await p.waitForFunction(n=>document.querySelectorAll('[data-bug]').length===n,n);
      if(j===2)await img('stop'+i,[3,null,4][i]);
      await tap('[data-bug="'+i+'"]');
    }
    await p.waitForSelector('.postcard');
    assert.equal((await stamp()).stamps[i],1);
    if(i<2)await action('back');
  }
  await img('album');
  checkpoint('fair-flight');
  await action('fly');
  await img('flight',5);
  for(let i=0;i<5;i++){
    await p.waitForSelector('.flightTarget:enabled');
    await tap('.flightTarget');
  }
  await p.waitForSelector('.postcard');
  const best=(await stamp()).best;
  assert(best>=50&&best<=500);
  await img('score');
  await tap('.postcard [data-fair="close"]');
  assert.deepEqual(await cam(),home);
  assert.equal(await save(),initial);
  checkpoint('fair-prizes',{stamps:3,matches:9,best,unchangedEconomy:true,returnedCamera:true});
  const garden=await p.evaluate(()=>{
    const d=__dbg.G;
    return [0,4,8].every(i=>d.harvest(i,true))&&[24,25].every(i=>d.plant(i,'wheat',true))&&!!d.save();
  });
  assert(garden);
  await p.waitForFunction(()=>__dbg.scene.getObjectByName('Harvest pennants')?.parent.visible&&__dbg.scene.getObjectByName('Honey light bulbs')?.visible);
  checkpoint('fair-reload');
  await p.reload();await ready();
  assert.deepEqual((await stamp()).stamps,[1,1,1]);
  assert.equal((await stamp()).best,best);
  assert.equal((await stamp()).sown,2);
  assert.deepEqual((await stamp()).picks.sort(),['carrot','tomato','wheat']);
  assert.equal(await p.evaluate(()=>__dbg.scene.getObjectByName('County fair crest').visible),true);
  result.basket=true;
  assert.equal(await p.evaluate(()=>__dbg.scene.getObjectByName('Harvest pennants').parent.visible),true);
  await tap('#almanacLaunch');await action('tab-fair');await action('task0');
  await p.waitForFunction(()=>Math.abs(__dbg.view.dist-18)<1);
  await img('earned');
  await tap('#almanacLaunch');await action('tab-sky');await action('sky-night');await img('lamps');
  assert.equal(await p.evaluate(()=>__dbg.G.THEME.season),'summer');
  checkpoint('fair-dark',{reload:true});
  await tap('#almanacLaunch');await action('tab-sky');await action('sky-local');
  assert.equal(result.external+result.errors+result.blocked,0);
  await c.close();
};
