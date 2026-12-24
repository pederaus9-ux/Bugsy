'use strict';
// Ephemeral loopback state only. Simulate the local event from auth.js, without
// authenticating or ever allowing the request to leave the isolated guest.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {start}=require('./browser-harness.cjs');
const stage=i=>fs.writeFileSync('ledger-probe.txt',String(i));
(async()=>{
  let h;stage(0);
  try{
    h=await start({deviceScaleFactor:1});
    const session=await h.setup({width:844,height:390},true,'journal-local');
    const p=session.page;
    await p.addInitScript(()=>{
      localStorage.setItem('sa3d-guest','1');localStorage.setItem('sa3d-seen','1');
    });
    await p.goto(h.base+'farm3d/?debug&portrait&preset=noon');
    await p.waitForFunction(()=>window.__ready&&window.__dbg&&!document.querySelector('#loading'),null,{timeout:90000});
    stage(1);
    const checks=await p.evaluate(()=>{
      const g=__dbg.G,ls=localStorage,pre='sa3d-fair-v1:',owner='sa3d-save-owner';
      const before=ls.getItem(g.SAVE_KEY);
      const profile=key=>JSON.parse(ls.getItem(pre+key));
      const link=id=>{
        if(id)ls.setItem(owner,id);else ls.removeItem(owner);
        window.dispatchEvent(new Event('sa3d:linked'));
      };
      const plant=()=>window.dispatchEvent(new Event('fair-plant'));
      const pick=detail=>window.dispatchEvent(new CustomEvent('fair-pick',{detail}));
      const out=[];
      out.push(!ls.getItem(owner)&&document.getElementById('authGate').hidden);
      plant();pick('wheat');pick('wheat');
      out.push(profile('guest').sown===1&&profile('guest').picks.join()==='wheat');
      const first=ls.getItem(pre+'guest');
      link('synthetic-one');plant();plant();pick('corn');
      out.push(profile('account:synthetic-one').sown===2&&profile('account:synthetic-one').picks.join()==='corn'&&ls.getItem(pre+'guest')===first);
      const one=ls.getItem(pre+'account:synthetic-one');
      document.body.classList.add('visiting');pick('tomato');document.body.classList.remove('visiting');
      out.push(one===ls.getItem(pre+'account:synthetic-one'));
      ls.setItem(owner,'synthetic-two');pick('carrot');
      out.push(ls.getItem(pre+'account:synthetic-two')===null&&one===ls.getItem(pre+'account:synthetic-one'));
      link('synthetic-two');pick('tomato');
      out.push(profile('account:synthetic-two').sown===0&&profile('account:synthetic-two').picks.join()==='tomato');
      link('synthetic-one');pick('carrot');
      out.push(profile('account:synthetic-one').picks.length===2&&profile('account:synthetic-one').picks.includes('corn'));
      link('');plant();
      out.push(profile('guest').sown===2&&profile('guest').picks.join()==='wheat');
      link('synthetic-blocked');
      const set=Storage.prototype.setItem;
      try{
        Storage.prototype.setItem=()=>{throw new DOMException('Storage unavailable','QuotaExceededError')};
        plant();pick('tomato');
      }finally{Storage.prototype.setItem=set}
      link('');out.push(!ls.getItem(pre+'account:synthetic-blocked'));
      out.push(before===ls.getItem(g.SAVE_KEY));
      return out;
    });
    assert.equal(checks.length,10);
    for(const [i,v]of checks.entries()){stage(i+2);assert.equal(v,true)}
    stage(12);
    await p.reload();
    await p.waitForFunction(()=>window.__ready&&window.__dbg&&!document.querySelector('#loading'),null,{timeout:90000});
    assert(await p.evaluate(()=>{
      const info=JSON.parse(localStorage.getItem('sa3d-fair-v1:guest'));
      return info.sown===2&&info.picks.join()==='wheat'&&!localStorage.getItem('sa3d-save-owner');
    }));
    stage(13);
    assert.deepEqual(session.errors,[]);
    await session.finish();
  }finally{if(h)await h.close();}
  stage(14);
})().catch(()=>{process.exitCode=1});