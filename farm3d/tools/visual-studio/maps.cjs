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
const pins={
  "rough_wood_diff_1k.jpg": "abc46d8e3163d911220f4ec3a4043b68d2b0c6d750513f80871211acfefb2a98",
  "rough_wood_nor_gl_1k.jpg": "3d1c6f098b66d93e52071b41834dd14a424d8cd2f7c4130c62dc062acfa65011",
  "rough_wood_rough_1k.jpg": "4e9ea9962a7e8b69057937e6723c4b0134b949c1ee5cdb5f3687a54113027b09",
  "forest_ground_04_diff_1k.jpg": "50a4dda30875020c64385261aa7e00e2155b592302fa6794165f58fae73cbd2c",
  "forest_ground_04_nor_gl_1k.jpg": "9c3a0200e02ce40edffbbf9f5f623ef08ea9b1b7812b556182ec978f88887151",
  "grass_path_2_diff_1k.jpg": "7f30b163739435c11f500f3818c7bb4922bab5f2734cc9ba6dd36817f0c9a8ab",
  "grass_path_2_nor_gl_1k.jpg": "4f6e911619d4c79a6bc340a64eac1e5fcbae8e54ea2674ed1892f6a9a1dfb5fa",
  "corrugated_iron_nor_gl_1k.jpg": "e98b839ae681ba929eb80f07348c70d0731b48239abe69268effab18420cd271",
  "corrugated_iron_rough_1k.jpg": "1addcfc0210fc101f9f12c8e4dbd7a7d2642a5ef76699a8a485f00b5476af357",
  "aerial_grass_rock_diff_1k.jpg": "57b8041bfe0d0f01430e4dbaad45e7ddddf0a9fc97317f90dbc51f7b0d9e1b5d"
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
      if(!jpg)throw Error('Scan unavailable '+name);
      fs.writeFileSync(path.join(dest,name),jpg);
      const sha256=crypto.createHash('sha256').update(jpg).digest('hex');
      if(sha256!==pins[name])throw Error('Review new scan provenance before use');
      receipt.files[name]={source:'https://polyhaven.com/a/'+id,url,sha256};
      console.log('Texture',name,sha256);
    }
  }
  fs.writeFileSync(path.join(dest,'license.json'),JSON.stringify(receipt,null,2));
}
if(require.main===module)prepare().catch(()=>{process.exitCode=1});
module.exports=maps;
