// Generic public test positions only. Source text, runtime messages, traces
// and page data stay inside the existing isolated command.
const fs=require('node:fs'),{spawnSync}=require('node:child_process');
const suites=[
  ['regression.browser.cjs','shed-switch.browser.cjs','cow3d.browser.cjs','cow-anatomy.browser.cjs','settings-motion.browser.cjs'],
  ['farmer3d.browser.cjs','farmer3d-walk.browser.cjs','farmer3d-evidence.browser.cjs','recovery-startup.browser.cjs','farmer-depth.browser.cjs','scene-polish.browser.cjs','phase7m-color.browser.cjs'],
  ['accessibility.browser.cjs','seed-selection.browser.cjs']
];
suites[0]=['animal-visual.browser.cjs','sheep-baseline.browser.cjs','dog-baseline.browser.cjs','cat-baseline.browser.cjs','chicken-baseline.browser.cjs'];const job=+process.argv[2],out=[];
function save(){fs.writeFileSync('summer-phase.json',JSON.stringify(out))}
for(const [n,f]of suites[job].entries()){
 const row=[n,0,0,0];out.push(row);save();
 const r=spawnSync(process.execPath,[...(f==='regression.browser.cjs'?['--experimental-vm-modules']:[]),f],{encoding:'utf8',timeout:1080000,maxBuffer:16*1024*1024});
 row[1]=r.status===0?1:2;
 row[2]=Math.min(1000,(r.stdout?.match(/^PASS/gm)||[]).length);
 if(r.status!==0){
   const line=Number(r.stderr?.split(f+':')[1]?.match(/^\d+/)?.[0]||0);
   if(line<=fs.readFileSync(f,'utf8').split('\n').length)row[3]=line;
   const classes=[/TimeoutError/i,/timed? ?out|timeout \d+/i,/closed|crashed/i,/AssertionError/i,/TypeError/i,/ReferenceError/i,/SyntaxError/i,/no space|out of memory/i,/ECONN|ETIMEDOUT/i,/Error:/i];row[2]+=100*(1+classes.findIndex(e=>e.test(r.stderr)));
   process.exitCode=1;
 }
 save();
}