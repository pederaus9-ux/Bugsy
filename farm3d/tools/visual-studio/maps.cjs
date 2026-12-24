'use strict';
// Poly Haven CC0 scans. Fetch only static images during trusted preparation,
// never from the game, and record the exact bytes in the review bundle.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const maps={
  rough_wood:['diff','nor_gl','rough'],
  forest_ground_04:['diff','nor_gl'],
  grass_path_2:['diff','nor_gl'],
  corrugated_iron:['nor_gl','rough'],
  aerial_grass_rock:['diff']
};
const dest=path.resolve('visual-maps');
async function prepare(){
  fs.mkdirSync(dest);
  const receipt={license:'https://polyhaven.com/license',files:{}};
  for(const [id,channels] of Object.entries(maps)){
    for(const channel of channels){
      const name=id+'_'+channel+'_1k.jpg';
      const url='https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/'+id+'/'+name;
      let jpg;
      for(let attempt=0;attempt<2;attempt++){
        try{
          const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
          if(!r.ok)throw Error(String(r.status));
          const bytes=Buffer.from(await r.arrayBuffer());
          if(bytes.length>6e6||bytes.readUInt16BE(0)!==0xffd8||bytes.readUInt16BE(bytes.length-2)!==0xffd9)throw Error('invalid JPEG');
          jpg=bytes;break;
        }catch(e){console.warn(name, e.message)}
      }
      if(!jpg)continue;
      fs.writeFileSync(path.join(dest,name),jpg);
      const sha256=crypto.createHash('sha256').update(jpg).digest('hex');
      receipt.files[name]={source:'https://polyhaven.com/a/'+id,url,sha256};
      console.log('Texture',name,sha256);
    }
  }
  fs.writeFileSync(path.join(dest,'license.json'),JSON.stringify(receipt,null,2));
}
if(require.main===module)prepare().catch(()=>{process.exitCode=1});
module.exports=maps;
