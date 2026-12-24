'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict');
const {start}=require('./browser-harness.cjs');
const {receipt}=require('./helpers/a54-scope.cjs');
let h;
const results=[];
function report(stage) {fs.writeFileSync('fair-paired.json',JSON.stringify({stage,results}))}
(async()=>{
  report(0);
  try {
    h=await start({deviceScaleFactor:1});
    for(const old of [true,false]){
      h.serveRef(old ? receipt.base : null);
      const s=await h.setup({width:960,height:540},false,old?'v94-timing':'v95-timing'),p=s.page;
      report(old?1:4);
      await p.goto(h.base+'farm3d/?shot&debug&testfarm&portrait&season=summer&weather=clear&preset=noon&sim=0');
      await p.waitForFunction(()=>window.__done&&window.__dbg&&!document.getElementById('loading'),null,{timeout:90000});
      report(old?2:5);
      for(const mode of (old?['high']:['high','battery','balanced','maximum'])){
        const row=await p.evaluate(async mode=>{
          const d=window.__dbg,G=d.G,r=d.renderer;
          G.close();G.opts.quiet=true;
          G.PREFS.quality=mode;G.view.setQuality(mode);
          const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
          const cpu=+(!!ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL).includes('SwiftShader'));
          const buf=new Uint8Array(4),samples=[];
          r.info.autoReset=false;
          let calls,triangles;
          try{
            for(let i=0;i<10;i++){
              await new Promise(requestAnimationFrame);
              r.info.reset();
              const t=performance.now();
              d.renderScene();
              gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
              if(i>=2)samples.push(Math.round((performance.now()-t)*10));
            }
            if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
            calls=r.info.render.calls;triangles=r.info.render.triangles;
          } finally {r.info.autoReset=true}
          return [cpu,gl.drawingBufferWidth,gl.drawingBufferHeight,calls,triangles,...samples];
        },mode);
        results.push(row);
        report(old?3:6);
      }
      assert.deepEqual(s.errors,[]);await s.finish();
    }
    assert.equal(results.length,5);
  } finally {await h?.close()}
  report(7);
})().catch(()=>{process.exitCode=1});