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
  const review=url.replace('/preview/index.html','/preview/review/index.html');
  files[review]=['preview-ui.html','text/html'];
  const folder='farm3d/preview/review/';
  for(const entry of fs.readdirSync(folder))if(/^(index\.html|[a-zA-Z0-9-]+\.(?:jpg|png))$/.test(entry)){
    files[raw+'review/'+entry]=[folder+entry,entry.endsWith('.jpg')?'image/jpeg':entry.endsWith('.png')?'image/png':'text/plain'];
  }
  // Use only the fetched public bytes, in the existing network-isolated test runner.
  await page.route('**/*',async route=>{
    const u=route.request().url(),entry=files[u];
    if(!entry){if(/^https?:/.test(u))report.external++;return route.abort()}
    await route.fulfill({body:fs.readFileSync(entry[0]),headers:{'Access-Control-Allow-Origin':'*','X-Content-Type-Options':'nosniff'},contentType:entry[1]});
  });
  step('review');
  await page.goto(review);
  await page.waitForFunction(()=>document.querySelector('#select')?.length===47,null,{timeout:25000});
  const test=await page.evaluate(async()=>{
    const pick=document.querySelector('#select');
    const states=new Set(),photos=Array.from(document.querySelectorAll('[data-stop]'));
    if(pick.value!=='36')throw Error('Wrong initial slide');
    for(let i=0;i<pick.length;i++){
      const layer=document.querySelector('#old');
      states.add(layer.style.backgroundImage);
      for(const key of ['link-old','link-new']){
        const shot=new Image();shot.src=document.getElementById(key).href;await shot.decode();
        if(shot.naturalWidth!==960||shot.naturalHeight!==540)throw Error('Image dimensions');
      }
      document.querySelector('#next').click();
    }
    for(const b of photos){
      b.click();
      if(pick.value!==b.dataset.stop)throw Error('Photo target');
    }
    document.querySelector('[data-stop="36"]').click();
    const range=document.querySelector('#split');
    range.value='44';range.dispatchEvent(new Event('input'));
    const left=document.querySelector('#photo').style.getPropertyValue('--x');
    if(left!=='44%'||document.documentElement.scrollWidth>innerWidth+1)throw Error('Review layout');
    return {pairs:states.size,references:photos.length};
  });
  Object.assign(report,test);
  if(test.pairs!==47||test.references!==12)throw Error('Missing reference');
  await page.screenshot({path:'tap-gallery.jpg',quality:82});
  await page.setViewportSize({width:390,height:844});
  await page.locator('#targets').scrollIntoViewIfNeeded();
  await page.evaluate(()=>document.querySelector('#targets').scrollIntoView());
  await page.waitForFunction(()=>document.images.length>=12);
  const good=await page.evaluate(async()=>{
    const list=[...document.images];
    for(const i of list)i.loading='eager';
    await Promise.all(list.map(i=>i.decode()));
    return {loaded:list.length,phoneWidth:document.documentElement.scrollWidth};
  });
  Object.assign(report,good);
  await page.screenshot({path:'tap-targets.jpg',quality:80});
  if(good.phoneWidth>391||report.external||report.errors)throw Error('Narrow gallery');
  step('passed');
 }catch(err){
  report.reason=['Image dimensions','Photo target','Review layout','Narrow gallery','Wrong initial slide','Missing reference','could not be decoded'].findIndex(s=>err.message.includes(s));
  report.timeout=err.name==='TimeoutError';
  report.line=Number((err.stack?.match(/tap-preview\.cjs:(\d+)/)||[])[1]||0);
  await browser.contexts()[0]?.pages()[0]?.screenshot({path:'tap-failure.jpg',quality:75,timeout:15000}).catch(()=>{});
  step(report.stage);process.exitCode=1;
 }finally{await browser.close()}
})()