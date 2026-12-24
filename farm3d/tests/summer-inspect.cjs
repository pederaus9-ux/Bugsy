const fs=require('node:fs'),{spawnSync}=require('node:child_process');
const names=[...fs.readFileSync('run-core-game-tests.mjs','utf8').split('const nodeFiles=')[1].split('\n];')[0].matchAll(/'([^']+\.test\.[cm]js)'/g)].map(m=>m[1]);
const out=[],save=()=>fs.writeFileSync('summer-result.json',JSON.stringify(out));save();
for(const [index,f] of names.entries()){
 if(!/^[a-z0-9-]+\.test\.[cm]js$/.test(f))throw Error('File');
 // Heavy visual suite gets its original isolated execution on the PR.
 if(![19,22,43,44,61,83].includes(index)) continue;
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-concurrency=1',f],{encoding:'utf8',timeout:150000,maxBuffer:16*1024*1024});
 if(r.status===0)continue;
 const s=r.stdout||'',bad=[...s.matchAll(/^not ok (\d+)/gm)].map(m=>Number(m[1])).filter(n=>n<40000);
 out.push([index,...bad.slice(0,31)]);save();
}
if(out.length)process.exitCode=1;
