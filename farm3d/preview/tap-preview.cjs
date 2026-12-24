const {chromium}=require('../tests/node_modules/playwright'), fs=require('node:fs'), path=require('node:path');
const report={stage:'launch',errors:0,external:0,policy:0};
function step(stage){
 report.stage=stage;fs.writeFileSync('tap-result.json',JSON.stringify(report));
}
(async()=>{
 const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:780,height:360},screen:{width:780,height:360}});
  page.setDefaultTimeout(120000);
  page.on('pageerror',e=>{report.errors++;report.name=e.name;report.kind=['SecurityError','SyntaxError','ReferenceError','TypeError','RangeError'].includes(e.name)?e.name:'Error';report.where=Array.from((e.stack||'').matchAll(/:(\d+):\d+/g),x=>Number(x[1])).slice(0,4);report.fault=['URL','storage','localStorage','worker','permission','Security','sandbox','undefined','origin','denied','WebGL','Window','null','module'].filter(x=>e.message.includes(x))});
  page.on('console',m=>{const str=m.text();if(/security policy|blocked script|blocked by cors/i.test(str))report.policy++;if(/policy|blocked|CORS|refused|error|not allowed/i.test(str))report.console=['URL','storage','localStorage','worker','Security','sandbox','undefined','origin','denied','WebGL','Window','Content Security Policy','not allowed','CORS','Refused','integrity','font','script','Blob'].filter(x=>str.includes(x))});
  const url='https://htmlpreview.github.io/?https://github.com/pederaus9-ux/Bugsy/blob/sunny-farmstead-play/farm3d/preview/index.html',raw='https://raw.githubusercontent.com/pederaus9-ux/Bugsy/sunny-farmstead-play/farm3d/preview/';
  const files={
   [url]:['preview-ui.html','text/html'],
   'https://htmlpreview.github.io/htmlpreview.js':['preview-ui.js','application/javascript'],
   [raw+'index.html']:['viewer.html','text/plain'],[raw+'farm.txt']:['farm-data.txt','text/plain'],
   'https://raw.githubusercontent.com/pederaus9-ux/Bugsy/27af7b7ed914f2210f467ec64cd88755f730fa8c/farm3d/tools/visual-studio/review/_plates/after-5.jpg':['farm3d/tools/visual-studio/review/_plates/after-5.jpg','image/jpeg']
  };
  // Use only the fetched public bytes, in the existing network-isolated test runner.
  await page.route('**/*',async route=>{
    const u=route.request().url(),entry=files[u];
    if(!entry){if(/^https?:/.test(u))report.external++;return route.abort()}
    await route.fulfill({body:fs.readFileSync(entry[0]),headers:{'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'},contentType:entry[1]});
  });
  step('opening');
  await page.goto(url);
  await page.waitForSelector('iframe#play',{timeout:15000});
  await page.waitForFunction(()=>document.getElementById('play').srcdoc.length>10000000,null,{timeout:25000});
  const child=await (await page.$('#play')).contentFrame();
  step('game');
  await child.waitForFunction(()=>!!window.__ready&&!document.getElementById('loading'),null,{timeout:120000});
  await page.waitForFunction(()=>document.getElementById('splash').hidden);
  report.disposable=await child.evaluate(()=>window.origin==='null'&&!window.saAuth?.fb&&localStorage.getItem('sunny-studio-after-farm')?.length>50);
  step('overhead');
  await page.screenshot({path:'tap-view.jpg',quality:78,timeout:110000});
  if(!report.disposable||report.errors||report.external)throw Error('Check isolation');
  await child.waitForFunction(()=>!document.body.classList.contains('introing'),null,{timeout:40000});
  step('orientation');
  await page.setViewportSize({width:390,height:844});
  await child.waitForSelector('#rotate:not([hidden])',{timeout:30000});
  await page.setViewportSize({width:780,height:360});
  await child.waitForSelector('#rotate[hidden]',{state:'attached',timeout:30000});
  report.rotated=true;
  step('hud');
  await page.screenshot({path:'tap-hud.jpg',quality:80});
  await child.locator('#almanacLaunch').tap({timeout:45000});
  await child.waitForSelector('#almanac[open] .locations',{timeout:35000});
  await child.evaluate(async()=>{await Promise.allSettled(document.getElementById('almanac').getAnimations().map(a=>a.finished));await new Promise(requestAnimationFrame)});
  await page.screenshot({path:'tap-journal.jpg',quality:80});
  step('tour');
  await child.locator('[data-fair="tab-tour"]').tap({timeout:45000});
  await child.waitForSelector('#fairStage .survey',{timeout:35000});
  const settle=()=>child.evaluate(async()=>{for(let j=0;j<3;j++)await new Promise(requestAnimationFrame)});
  await settle();
  report.stops=await child.locator('#fairStage .trackTop small').textContent();
  await page.screenshot({path:'tap-stable.jpg',quality:84});
  await child.locator('#fairStage [data-fair="east"]').tap({timeout:45000});
  await settle();
  await child.locator('#fairStage [data-fair="stay"]').tap({timeout:45000});
  await child.waitForSelector('#almanacLaunch',{timeout:35000});
  await child.locator('#almanacLaunch').tap({timeout:45000});
  await child.waitForSelector('#almanac[open] .locations',{timeout:35000});
  step('trail');
  await child.locator('[data-fair="find2"]').tap({timeout:45000});
  await child.waitForFunction(()=>document.querySelectorAll('[data-bug]').length===3,null,{timeout:35000});
  await child.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  await page.screenshot({path:'tap-ridge.jpg',quality:82});
  await child.locator('[data-bug="2"]').tap({timeout:45000});
  await child.waitForFunction(()=>document.querySelectorAll('[data-bug]').length===4,null,{timeout:35000});
  report.trail=true;
  await child.locator('#fairStage .fairClose').tap({timeout:45000});
  step('walk');
  await child.locator('#preview-tools-launch').tap({timeout:35000});
  await child.locator('#walkBtn').tap({timeout:35000});
  await child.waitForFunction(()=>document.body.classList.contains('walking'),null,{timeout:45000});
  await page.screenshot({path:'tap-walk.jpg',quality:78});
  if(report.errors||report.external)throw Error('Interaction check failed');
  step('passed');
 }catch(err){
  report.timeout=err.name==='TimeoutError';
  report.line=Number((err.stack?.match(/tap-preview\.cjs:(\d+)/)||[])[1]||0);
  await browser.contexts()[0]?.pages()[0]?.screenshot({path:'tap-failure.jpg',quality:75,timeout:15000}).catch(()=>{});
  step(report.stage);process.exitCode=1;
 }finally{await browser.close()}
})()