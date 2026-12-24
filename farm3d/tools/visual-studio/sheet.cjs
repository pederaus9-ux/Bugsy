'use strict';
// Only finite synthetic JPEG galleries and numeric receipts cross the runner boundary.
const fs=require('node:fs');
const path=require('node:path');
const dest=path.resolve('visual-evidence');
const listed='overview barn field farmer cow horse sheep chicken dog cat third hands morning golden rain snow night noon'.split(' ');
const read=f=>fs.readFileSync(path.join(dest,f));
if(fs.existsSync(path.join(dest,'metrics.json'))){
  const s=read('metrics.json').toString();
  if(s.length<2500&&/^[\s{}":,\w.\[\]-]+$/.test(s))console.log('MEASURE '+JSON.stringify(JSON.parse(s)));
}
for(const v of ['before','after']){
  for(let i=0;i<5;i++){
    const f=v+'-sheet'+i+'.jpg';
    if(!fs.existsSync(path.join(dest,f)))continue;
    const b=read(f);
    if(b.length>220000||b.readUInt16BE(0)!==0xffd8)throw Error('Invalid contact sheet');
    const parts=b.toString('base64').match(/.{1,4000}/g);
    for(const p of parts)console.log('PLATE '+v+i+' '+p);
  }
}
