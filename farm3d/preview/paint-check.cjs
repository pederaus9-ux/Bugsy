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
    await tap('#almanacLaunch');
  const sample=async(id)=>{
    await settled();
    const metrics=await p.evaluate(()=>{
      const element=(e)=>{
        const computed=getComputedStyle(e);
        const box=e.getBoundingClientRect(),clean=v=>String(v).replace(/[^a-z0-9.-]/gi,'').slice(0,65);
        return [e.id||e.tagName,computed.display,computed.visibility,computed.opacity,clean(computed.backgroundColor),clean(computed.clipPath),clean(computed.transform),clean(computed.filter),clean(computed.zIndex),...([box.x,box.y,box.width,box.height].map(v=>Math.round(v)))];
      };
      const page=document.getElementById('almanac'),w=innerWidth,h=innerHeight;
      return {dims:[w,h],styles:[page,page.querySelector('.leaves'),page.querySelector('.miniHead')].map(element),cover:document.elementsFromPoint(w/2,h/2).map(e=>e.id||e.tagName).slice(0,6),modal:page.matches(':modal')};
    });
    checkpoint('sample'+id,metrics);
    const b=await p.screenshot({type:'jpeg',quality:79});
    fs.writeFileSync(path.join('visual-evidence','mobile-sheet'+id+'.jpg'),b);
  };
  await sample(0);
  await p.evaluate(()=>{
    const d=document.getElementById('almanac');
    d.setAttribute('style','opacity:1!important;visibility:visible!important;position:fixed!important;display:grid!important;background-color:#472d5f!important;z-index:9999!important;transform:none!important;filter:none!important;');
  });
  await sample(1);
  await p.evaluate(()=>{
    const d=document.getElementById('almanac');d.close();d.setAttribute('open','');
  });
  await sample(2);
  await p.evaluate(()=>{
    const d=document.getElementById('almanac');d.close();
    const t=document.getElementById('fairStage');t.innerHTML=d.innerHTML;t.showModal();t.style.background='#40755f';
  });
  await sample(3);
  await p.evaluate(()=>{
    const t=document.getElementById('fairStage');t.close();t.replaceChildren();
    const d=document.getElementById('almanac');d.removeAttribute('style');d.showModal();
  });
  await sample(4);
  await p.evaluate(()=>{
    const d=document.getElementById('almanac');
    d.querySelectorAll('svg').forEach(n=>n.remove());d.querySelector('.leaves').style.animation='none';
  });
  await sample(5);
  await c.close();return;
  }
};

const {chromium}=require('../tests/node_modules/playwright'),{pack}=require('../tools/visual-studio/pack.cjs'),{pathToFileURL}=require('node:url');
fs.mkdirSync('visual-evidence',{recursive:true});
const result={errors:0,external:0,blocked:0};
const checkpoint=(stage,fields={})=>{
 Object.assign(result,{stage},stage.startsWith('sample')?{[stage]:fields}:fields);
 fs.writeFileSync('visual-evidence/journey.json',JSON.stringify(result));
};
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
   const folder=pack('after');
   await module.exports(browser,pathToFileURL(path.join(folder,'Sunny-Acres-after.html')).href,checkpoint,result,true);
   checkpoint('passed');
 }finally{await browser.close()}
})().catch(e=>{checkpoint('failed',{fault:e.name,line:+(e.stack.match(/paint-check\.cjs:(\d+)/)?.[1]||0)});process.exitCode=1});
