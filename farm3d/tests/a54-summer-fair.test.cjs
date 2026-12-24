'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {receipt,blob,verify,previous,replay}=require('./helpers/a54-scope.cjs');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../..',f));
const old=require('./helpers/a53-cow-recovery-scope.cjs');
for (const f of Object.keys(receipt.files)) {
  test('A54 '+f+' reverses exactly and rejects partial or unrelated changes',()=>{
    const live=read(f),base=previous(f,live);
    assert.equal(old.sha(base),old.scope.files[f].afterSha256);
    assert.deepEqual(replay(f,base),live);
    assert.equal(previous(f,live.toString()),base.toString());
    assert.throws(()=>previous(f,base));
    assert.throws(()=>previous(f,Buffer.concat([live,Buffer.from(' ')])));
    assert.throws(()=>replay(f,live));
    assert.throws(()=>previous(f,live.subarray(1)));
  });
}
test('A54 packages the complete reviewed art and preserves offline worker lifecycle',()=>{
  const source=read('farm3d/sw.js').toString();
  const old=previous('sw.js',source);
  assert.equal(source.slice(source.indexOf('self.addEventListener')),old.slice(old.indexOf('self.addEventListener')));
  const shell=s=>JSON.parse(s.match(/const SHELL = (\[[^\]]*\])/)[1]);
  const all=shell(source),added=all.filter(f=>!shell(old).includes(f));
  assert.deepEqual(all.filter(f=>!added.includes(f)),shell(old));
  assert.equal(new Set(all).size,all.length);
  assert.equal(added.length,28);
  const files=Object.keys(receipt.assets);
  assert.equal(files.length,29);
  for(const f of files) {
    assert.match(f,/^farm3d\/(summer|visual-maps)\/[\w.-]+$/);
    const b=read(f);verify(f,b);
    assert.throws(()=>verify(f,b.subarray(1)));
    if(!f.endsWith('license.json'))assert(added.includes(f.slice(7)));
  }
  assert(!all.some(x=>/preview|studio-guest|^https?:/.test(x)&&!x.startsWith('animal-pen-')));
  assert(source.includes('const CACHE = "sa3d-v95";'));
  assert.throws(()=>previous('sw.js',source.replace('sa3d-v95','sa3d-v96')));
});
test('production account, saves, economy, AI and geometry controllers keep the v94 bytes',()=>{
  const pins={
  "farm3d/analytics.js": "c6ecfb3a6948cb05239f2f792a415a13928586da",
  "farm3d/animal-pen-layout.js": "7c99434c616a8a0d938d80bf2fa5e0a5c83850aa",
  "farm3d/animal-pen-runtime.js": "75e04f8448a5a881966e2f36fa078e989cf5d0fc",
  "farm3d/animal-pen-scene.js": "b5cded726604f566b4e197d23b147c07de29e773",
  "farm3d/animal-pen-validation.js": "ba6c8eca8499edacd17492fc00ccc5169eff9905",
  "farm3d/animal-stations.js": "1224d4257f1fdc80fc5667d2bb4eeab274557554",
  "farm3d/auth.js": "0e4f6c2310fb35f0c6b1144fdb999984c6188714",
  "farm3d/canon.js": "30735950fbf837fb97a212eba7247641a2a16d35",
  "farm3d/chicken-care.js": "aadb5ab1058a43cb9fffc99d20bb53c3b54c867c",
  "farm3d/chicken-stations.js": "ab4f511513dc307c9cb81946c5540e02ab2c7fea",
  "farm3d/chicken-yard.js": "ffae8160dc200dc8527686251bc4681e54edd993",
  "farm3d/cow-care.js": "ecc9c71602d8277955e4a516a481fa1b1d31cd71",
  "farm3d/cow-stations.js": "aa732ec4dafeff44bebfef1f269f28531f39b5e9",
  "farm3d/cow-yard.js": "c30244da609c654b76f837a45fb4764f9201c0d9",
  "farm3d/cow3d.js": "7f256fe87c39d7aba5e2a72c67994cc8dd9faa95",
  "farm3d/farmer3d.js": "e51790cd50d4254ee22a7e2bcfca4d16aea6f187",
  "farm3d/friends.js": "7697bc7176b8d4505bda8b56f337958d50184de9",
  "farm3d/game.js": "49bfc91f677baf661b0bde6eb0fb94d7f1fda1e3",
  "farm3d/live3d.js": "ba5d685bb6885e058eae60d1d00257f7b46a425d",
  "farm3d/perf.js": "c116fdbd7084a6e826d80678a5484e1a2b4d292a",
  "farm3d/player-motion.js": "670a454120890f0feff40031df26731cbb4be2f6",
  "farm3d/remaining-care-layout.js": "bb98c913b40eb8ab3ae0428054fc9dc696448cb3",
  "farm3d/remaining-care-yard.js": "be695a1b117b9a8be3d8da8de08eb231d103123a",
  "farm3d/restore-recovery.js": "f5de3876a7c5432865d8782b0719862639b0626d",
  "farm3d/verified.js": "57b3ca1067676d7c63a90b110c2f1679a7befa69"
};
  for (const [f,id] of Object.entries(pins))assert.equal(blob(read(f)),id,f);
  const page=read('farm3d/index.html').toString();
  assert.match(page,/let fairSky = null;/);
  const herd=s=>s.slice(s.indexOf('class Beast {'),s.indexOf('animals.push(new Beast(')+120);
  assert(herd(page).length>25000);
  assert.equal(herd(page),herd(previous('index.html',page)),'Animal AI, collision and pen behavior unchanged');
  assert(page.includes('skinStock(rig, animal.kind)'));
  assert(page.includes('presentHerd();'));
  assert.match(read('farm3d/summer/journal.css').toString(),/#fairPin\{[^}]*min-height:46px/);
  assert(!page.includes('sunny-studio-'));
  const main=read('farm3d/game.js').toString(),journal=read('farm3d/summer/almanac.js').toString();
  for(const label of main.split('const QUESTS = [')[1].split('];')[0].matchAll(/m:"(\w+)", t:"([^"]+)"/g))assert(journal.includes(JSON.stringify(label[1])+': '+JSON.stringify(label[2])));
  assert.equal((journal.match(/localStorage\.setItem/g)||[]).length,1);
  assert(journal.includes("storage===journalKey()"));
});
