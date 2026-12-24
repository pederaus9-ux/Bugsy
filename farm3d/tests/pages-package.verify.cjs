'use strict';
// Verifies a real Jekyll output. --source-only never claims a built package pass.
const fs = require('node:fs');
const {normalizeCowSettleScope} = require('./helpers/cow-settle-scope.cjs');
const ui = require('./helpers/a52-scope.cjs');
const cowRecovery = require('./helpers/a53-cow-recovery-scope.cjs');
const path = require('node:path');
const crypto = require('node:crypto');
const {gzipSync} = require('node:zlib');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {normalizeFieldScope,verifyFieldAsset,scope:fieldScope}=require('./helpers/field-support-scope.cjs');
const ROOT = path.resolve(__dirname, '../..');
const EVIDENCE = 'farm3d/tests/evidence/';
const CACHE_SNAPSHOTS = 'farm3d/tests/fixtures/cache-source-snapshots/';
const includedSourcePath = file => !file.startsWith(EVIDENCE) && !file.startsWith(CACHE_SNAPSHOTS);
const LIMIT = 1_000_000_000;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const blob = b => crypto.createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');
const git = (...args) => execFileSync('git', args, {cwd: ROOT, encoding: 'utf8'}).trim();
const defaults = ['Gemfile', 'Gemfile.lock', 'node_modules', 'vendor/bundle/',
  'vendor/cache/', 'vendor/gems/', 'vendor/ruby/', 'CNAME', 'farm3d/tests/evidence',
  'farm3d/tests/fixtures/cache-source-snapshots'];

function configCheck() {
  const lines = fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8').split(/\r?\n/)
    .map(l => l.replace(/#.*$/, '').trim()).filter(Boolean);
  assert.equal(lines.shift(), 'exclude:', 'Only the exclusion configuration is authorized');
  assert.deepEqual(lines.map(l => {assert(l.startsWith('- ')); return l.slice(2);}), defaults,
    'Preserve default and evidence excludes; add only frozen cache snapshots');
}

function localPath(from, spec) {
  if (!spec || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(spec)) return null;
  const clean = decodeURIComponent(spec.split(/[?#]/)[0]);
  if (!clean) return null;
  const resolved = path.posix.normalize(clean.startsWith('/') ? clean.slice(1) : path.posix.join(path.posix.dirname(from), clean));
  assert(!resolved.startsWith('../'), `Dependency leaves website: ${from} -> ${spec}`);
  return clean.endsWith('/') || resolved === '.' ? `${resolved === '.' ? '' : resolved.replace(/\/$/, '') + '/'}index.html` : resolved;
}

function dependencies(file, buffer) {
  if (!/\.(?:js|html|css)$/.test(file)) return [];
  const text = buffer.toString('utf8'), result = new Set();
  const add = spec => {const p = localPath(file, spec); if (p) result.add(p);};
  // Static/dynamic relative module imports and worker/module URL construction.
  for (const m of text.matchAll(/\b(?:from\s*|import\s*(?:\(\s*)?)["'](\.{1,2}\/[^"']+)["']/g)) add(m[1]);
  for (const m of text.matchAll(/new\s+URL\(\s*["'](\.{1,2}\/[^"']+)["']\s*,\s*import\.meta\.url/g)) add(m[1]);
  // Script templates are executable expressions, not static HTML attributes.
  const markup = /\.html$/.test(file) ? text.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>') : text;
  if (/\.html$/.test(file)) {
    for (const m of markup.matchAll(/<(?:script|link|img|audio|source|video)\b[^>]*?\b(?:src|href|poster)=["']([^"']+)["']/gi)) add(m[1]);
  }
  if (/\.(?:html|css)$/.test(file)) {
    for (const m of markup.matchAll(/url\(\s*["']?([^\s)'";]+)["']?\s*\)/g)) add(m[1]);
  }
  return [...result];
}

function verifyPackage(source, output, totalBytes) {
  assert(totalBytes < LIMIT, `Built output exceeds Pages limit: ${totalBytes}`);
  for (const name of output.keys()) {
    assert(!name.startsWith(EVIDENCE), `Evidence leaked into output: ${name}`);
    assert(!name.startsWith(CACHE_SNAPSHOTS), `Cache snapshots leaked into output: ${name}`);
  }
  let dependencyCount = 0, shellCount = 0;
  for (const [file, bytes] of source) {
    assert(!file.startsWith(CACHE_SNAPSHOTS), `Runtime asset requires excluded cache snapshot: ${file}`);
    assert(output.has(file), `Missing runtime asset: ${file}`);
    assert.equal(sha(output.get(file)), sha(bytes), `Changed runtime asset: ${file}`);
    for (const dep of dependencies(file, bytes)) {
      assert(!dep.startsWith(CACHE_SNAPSHOTS), `Runtime dependency requires excluded cache snapshot: ${file} -> ${dep}`);
      assert(output.has(dep), `Missing dependency: ${file} -> ${dep}`);
      dependencyCount++;
    }
    if (file === 'farm3d/sw.js') {
      const match = bytes.toString('utf8').match(/const SHELL\s*=\s*(\[[^;]+\]);/);
      assert(match, 'Expected unchanged service-worker shell');
      const shell = JSON.parse(match[1]);
      for (const spec of shell) {const dep = localPath(file, spec); assert(!dep || !dep.startsWith(CACHE_SNAPSHOTS), `Service-worker requires excluded cache snapshot: ${spec}`); assert(dep && output.has(dep), `Missing cached resource: ${spec}`); shellCount++;}
    }
  }
  return {runtimeAssets: source.size, dependencyReferences: dependencyCount, serviceWorkerEntries: shellCount, bytes: totalBytes};
}

function negativeControls() {
  const source = new Map([
    ['farm3d/index.html', Buffer.from('<script type="module" src="./entry.js"></script>')],
    ['farm3d/entry.js', Buffer.from('import "./extra.js";')],
    ['farm3d/sw.js', Buffer.from('const SHELL = ["./", "cached.png"];')]
  ]);
  const good = new Map([...source, ['farm3d/extra.js', Buffer.from('export{}')], ['farm3d/cached.png', Buffer.from('image')]]);
  verifyPackage(source, good, 500);
  // Only synthetic bytes are used here. Frozen historical snapshots are never read.
  const snapshotGzip = `${CACHE_SNAPSHOTS}synthetic/index.html.gz`, snapshotManifest = `${CACHE_SNAPSHOTS}manifest.json`;
  const syntheticGzip = gzipSync(Buffer.from('synthetic cache snapshot, no historical content'));
  const syntheticManifest = Buffer.from(JSON.stringify({synthetic:true,files:['index.html.gz']}));
  const outside = `${CACHE_SNAPSHOTS.slice(0,-1)}-public/manifest.json`;
  const withOutside = new Map([...good,[outside,Buffer.from('public similar-name fixture')]]);
  verifyPackage(source, withOutside, 500);
  const tracked = new Map([...withOutside,[snapshotGzip,syntheticGzip],[snapshotManifest,syntheticManifest],[`${EVIDENCE}synthetic.json`,Buffer.from('{}')]]);
  const filtered = new Map([...tracked].filter(([file])=>includedSourcePath(file)));
  assert(!filtered.has(snapshotGzip));assert(!filtered.has(snapshotManifest));assert(!filtered.has(`${EVIDENCE}synthetic.json`));
  assert(filtered.has(outside),'A similarly named directory remains publishable');
  verifyPackage(source, filtered, 500);
  const controls = [
    ['evidence leak', m => m.set(`${EVIDENCE}kept.zip`, Buffer.from('zip')), /Evidence leaked/],
    ['cache snapshot gzip leak', m => m.set(snapshotGzip, syntheticGzip), /Cache snapshots leaked/],
    ['cache snapshot manifest leak', m => m.set(snapshotManifest, syntheticManifest), /Cache snapshots leaked/],
    ['missing runtime', m => m.delete('farm3d/index.html'), /Missing runtime/],
    ['modified runtime', m => m.set('farm3d/entry.js', Buffer.from('changed')), /Changed runtime/],
    ['missing import', m => m.delete('farm3d/extra.js'), /Missing dependency/],
    ['missing cached resource', m => m.delete('farm3d/cached.png'), /Missing cached resource/]
  ];
  for (const [, mutate, expected] of controls) {const copy = new Map(good); mutate(copy); assert.throws(() => verifyPackage(source, copy, 500), expected);}
  assert.throws(() => verifyPackage(source, good, LIMIT), /exceeds Pages limit/);
  // Production references must fail explicitly, even after source-only filtering.
  const dependencyControls = [
    ['snapshot static import','farm3d/entry.js','import "./tests/fixtures/cache-source-snapshots/hidden.js";'],
    ['snapshot dynamic import','farm3d/entry.js','import("./tests/fixtures/cache-source-snapshots/hidden.js");'],
    ['snapshot worker URL','farm3d/entry.js','new URL("./tests/fixtures/cache-source-snapshots/worker.js",import.meta.url);'],
    ['snapshot HTML resource','farm3d/index.html','<script src="./tests/fixtures/cache-source-snapshots/hidden.js"></script>'],
    ['snapshot CSS resource','farm3d/styles.css','body{background:url("./tests/fixtures/cache-source-snapshots/image.png")}'],
    ['snapshot encoded import','farm3d/entry.js','import "./tests/fixtures/cache%2Dsource-snapshots/hidden.js?v=1#fixture";']
  ];
  for(const [,file,text] of dependencyControls){const current=new Map(source),output=new Map(good),bytes=Buffer.from(text);current.set(file,bytes);output.set(file,bytes);assert.throws(()=>verifyPackage(current,output,500),/Runtime dependency requires excluded cache snapshot/);}
  const shellSource=new Map(source),shellOutput=new Map(good),shellBytes=Buffer.from('const SHELL = ["./", "./tests/fixtures/cache-source-snapshots/manifest.json"];');
  shellSource.set('farm3d/sw.js',shellBytes);shellOutput.set('farm3d/sw.js',shellBytes);
  assert.throws(()=>verifyPackage(shellSource,shellOutput,500),/Service-worker requires excluded cache snapshot/);
  const runtimeSource=new Map(source);runtimeSource.set(`${CACHE_SNAPSHOTS}runtime.js`,Buffer.from('export{}'));
  assert.throws(()=>verifyPackage(runtimeSource,good,500),/Runtime asset requires excluded cache snapshot/);
  return [...controls.map(c => c[0]), 'oversize output',...dependencyControls.map(c=>c[0]),'snapshot service-worker entry','snapshot runtime asset'];
}

function readOutput(dir) {
  const files = new Map(); let bytes = 0;
  function visit(base) {
    for (const entry of fs.readdirSync(base, {withFileTypes: true})) {
      const full = path.join(base, entry.name);
      assert(!entry.isSymbolicLink(), `Unexpected built symlink: ${full}`);
      if (entry.isDirectory()) visit(full);
      else {const name = path.relative(dir, full).split(path.sep).join('/'); const data = fs.readFileSync(full); files.set(name, data); bytes += data.length;}
    }
  }
  visit(dir); return {files, bytes};
}

const {normalizeCowAimCacheScope}=require('./helpers/cow-aim-cache-scope.cjs');
const {normalizeCowSpaceScope}=require('./helpers/cow-space-scope.cjs'); // A40
const {normalizePastureScope}=require('./helpers/pasture-scope.cjs'); // A41
const {normalizeAnimalArtScope,scope:animalArtScope}=require('./helpers/animal-art-scope.cjs'); // A45 animal art
// A39 (owner-approved 2026-10-30): the first-person aim pick helper/hook in cow3d.js and quadruped3d.js
// and the sa3d-v78 cache name are the only new runtime bytes; strip exactly those, then account as before.
function normalizeCowAimScope(file,text){
  if(file==='sw.js')return normalizeCowAimCacheScope(file,normalizeCowSpaceScope(file,normalizePastureScope(file,text)));
  if(animalArtScope.files[file]){ // A45 animal art (Austin 21:09/21:52/22:01 CDT 2026-10-30): whole-file pin, then strip exactly its hunks
    assert.equal(sha(Buffer.from(text)),animalArtScope.files[file].afterSha256,'A45 exact current bytes: '+file);
    text=normalizeAnimalArtScope(file,text);
  }
  if(file!=='cow3d.js'&&file!=='quadruped3d.js')return text;
  const pick=JSON.parse(fs.readFileSync(path.join(__dirname,'animal-pen-authorized-adapters.json'),'utf8')).files[file].aimPick;
  assert.equal(text.split(pick.helper).length,2,'A39 unique helper: '+file);assert.equal(text.split(pick.hook).length,2,'A39 unique hook: '+file);
  const prior=text.replace(pick.helper,'').replace(pick.hook,'');
  assert.equal(sha(Buffer.from(prior)),pick.priorReviewedSha256,'A39 exact reconstruction: '+file);
  return prior;
}
// A39: account for only the approved A38 postimages. The original manifest stays frozen;
// output validation below still compares the actual, current bytes without normalization.
const summer=require('./helpers/a54-scope.cjs');
function historicalAccounting(source, manifest) {
  for(const file of Object.keys(summer.receipt.assets))summer.verify(file,source.get(file));
  for(const file of Object.keys(summer.receipt.files))assert(summer.current(file,source.get(file)),'Exact Summer Fair production source');
  // Normalize a NEW map for historical accounting only; source/output verification remains raw.
  source=new Map([...source].map(([file,bytes])=>[file,cowRecovery.normalizeA53CowRecovery(file,bytes)]));
  for(const file of Object.keys(ui.scope.assets)){assert(source.has(file),'Missing A52 asset');ui.verifyA52Asset(file,source.get(file));}
  for(const file of ['farm3d/index.html','farm3d/sw.js'])assert.equal(sha(source.get(file)||Buffer.alloc(0)),ui.scope.files[file].afterSha256,'Exact current A52 runtime');
  const raw = fs.readFileSync(path.join(__dirname, 'fixtures/release-blocker-scope.json'));
  assert.equal(sha(raw), 'f900182d2ed27b926b1a90d4d940e9bfc8ef48b5588e46e8ef1f8f9cf9848ee4', 'Frozen A38 scope receipt');
  const approved = JSON.parse(raw).files;
  const changes = [], unchanged = [];
  for (const entry of manifest.staticSource) {
    assert(source.has(entry.path), `Missing current source: ${entry.path}`);
    const file = entry.path.replace(/^farm3d\//, ''), rawBytes = source.get(entry.path);
    // A43: reverse only the approved cow-settle hunks (game.js, index.html, sw.js) before older receipts.
    const a43Text = normalizeCowSettleScope(file, rawBytes.toString('utf8')), bytes = a43Text === rawBytes.toString('utf8') ? rawBytes : Buffer.from(a43Text);
    let historical = bytes;
    const a39Text=normalizeCowAimScope(file,bytes.toString('utf8')),a39Bytes=a39Text===bytes.toString('utf8')?bytes:Buffer.from(a39Text);
    const fieldNormalized=normalizeFieldScope(file,a39Bytes.toString('utf8'));
    const fieldBytes=fieldNormalized===a39Bytes.toString('utf8')?a39Bytes:Buffer.from(fieldNormalized);
    if (a39Bytes !== bytes && file !== 'sw.js') historical = a39Bytes;
    if (file === 'auth.js' || file === 'index.html') {
      const exact = approved[file];
      assert.equal(sha(fieldBytes), exact.afterSha256, `Unknown A38 current bytes: ${entry.path}`);
      let text = fieldBytes.toString('utf8');
      for (const h of exact.hunks) {
        assert.equal(text.split(h.after).length, 2, `A38 unique approved hunk: ${entry.path}`);
        text = text.replace(h.after, h.before);
      }
      historical = Buffer.from(text);
      assert.equal(sha(historical), exact.beforeSha256, `A38 exact reconstruction: ${entry.path}`);
    } else if (file === 'sw.js') {
      assert.equal(sha(fieldBytes), '82e259feda9c3fedc0b492d737c35eef08aa4d208195542b4b403d47038109ad', 'Unknown A38 current service worker');
      let text = fieldBytes.toString('utf8');
      for (const [after, before] of [['const CACHE = "sa3d-v75";', 'const CACHE = "sa3d-v74";'], ['"auth.js?v=21"', '"auth.js?v=20"']]) {
        assert.equal(text.split(after).length, 2, 'A38 unique service-worker version hunk');
        text = text.replace(after, before);
      }
      historical = Buffer.from(text);
      assert.equal(sha(historical), '490ca027327721412f0c67a315ac2db63ea98f2562d500214ac9c8cc667c98c0', 'A38 exact service-worker reconstruction');
    }
    assert.equal(blob(historical), entry.blob, `Source changed since tested checkpoint: ${entry.path}`);
    if (historical === bytes) unchanged.push(entry.path);
    else changes.push({path: entry.path, currentSha256: sha(bytes), originalBlob: entry.blob});
  }
  assert.equal(unchanged.length, 114, 'All other runtime assets stay unchanged'); // A45: sheep3d.js and chicken3d.js join the accounted changes
  assert.deepEqual(changes.map(c => c.path).sort(), ['farm3d/auth.js', 'farm3d/chicken3d.js', 'farm3d/cow3d.js', 'farm3d/index.html', 'farm3d/quadruped3d.js', 'farm3d/sheep3d.js', 'farm3d/sw.js']);
  return {unchangedRuntimeAssets: unchanged.length, approvedRuntimeChanges: changes};
}

function accountingControls(source, manifest) {
  historicalAccounting(source, manifest);
  const controls = [
    ['wrong auth', m => m.set('farm3d/auth.js', Buffer.concat([m.get('farm3d/auth.js'), Buffer.from('\n/* unrelated */')]))],
    ['unrelated game change', m => m.set('farm3d/game.js', Buffer.concat([m.get('farm3d/game.js'), Buffer.from('\n/* unrelated */')]))], // A44/A43 strip only their exact hunks
    ['unrelated sheep change', m => m.set('farm3d/sheep3d.js', Buffer.concat([m.get('farm3d/sheep3d.js'), Buffer.from('\n/* unrelated */')]))], // A45 whole-file pin
    ['unrelated chicken change', m => m.set('farm3d/chicken3d.js', Buffer.concat([m.get('farm3d/chicken3d.js'), Buffer.from('\n/* unrelated */')]))], // A45 whole-file pin
    ['unrelated index change', m => m.set('farm3d/index.html', Buffer.concat([m.get('farm3d/index.html'), Buffer.from('\n<!-- unrelated -->')]))],
    ['missing service worker', m => m.delete('farm3d/sw.js')],
    ['wrong cache version', m => m.set('farm3d/sw.js', Buffer.from(ui.normalizeA52Source('sw.js',cowRecovery.normalizeA53CowRecovery('sw.js',m.get('farm3d/sw.js').toString())).replace('sa3d-v85', 'sa3d-v86')))], // A46: current cache is sa3d-v85
    ['unrelated unchanged asset', m => {const file = manifest.staticSource.find(e => !['farm3d/auth.js','farm3d/index.html','farm3d/sw.js'].includes(e.path)).path; m.set(file, Buffer.concat([m.get(file), Buffer.from('corrupt')]));}]
  ];
  controls.push(
    ['downgraded A52 cache version',m=>m.set('farm3d/sw.js',Buffer.from(m.get('farm3d/sw.js').toString().replace('sa3d-v95','sa3d-v93')))],
    ['unknown A53 cache version',m=>m.set('farm3d/sw.js',Buffer.from(summer.previous('sw.js',m.get('farm3d/sw.js')).toString().replace('sa3d-v94','sa3d-v95')))],
    ['unassigned worker version',m=>m.set('farm3d/sw.js',Buffer.from(m.get('farm3d/sw.js').toString().replace('sa3d-v95','sa3d-v96')))],
    ['wrong Summer Fair asset',m=>m.set('farm3d/summer/light.js',Buffer.from('broken'))],
    ...Object.keys(ui.scope.assets).flatMap(file=>[
      ['missing A52 '+file,m=>m.delete(file)],
      ['corrupt A52 '+file,m=>m.set(file,Buffer.from('corrupt'))]
    ])
  );
  for (const [, mutate] of controls) {const copy = new Map(source); mutate(copy); assert.throws(() => historicalAccounting(copy, manifest));}
  return controls.map(c => c[0]);
}

configCheck();
const controls = negativeControls();
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, EVIDENCE,
  'pen-editing-implementation/task8-codex-a28-publication-branch-20261025/provenance.json'), 'utf8'));
assert.equal(manifest.staticSource.length, 121);
const source = new Map(manifest.staticSource.map(entry => {
  const bytes = fs.readFileSync(path.join(ROOT, entry.path));
  return [entry.path, bytes];
}));
verifyFieldAsset('plot-support.js',fs.readFileSync(path.join(ROOT,'farm3d/plot-support.js')));
source.set('farm3d/plot-support.js',fs.readFileSync(path.join(ROOT,'farm3d/plot-support.js')));
assert.equal(source.size,122,'121 preserved runtime entries plus one exact field helper');
for(const file of Object.keys(ui.scope.assets)){const bytes=fs.readFileSync(path.join(ROOT,file));ui.verifyA52Asset(file,bytes);source.set(file,bytes);}
assert.equal(source.size,125,'122 historical assets plus three exact A52 UI assets');
for(const f of Object.keys(summer.receipt.assets)){
  const b=fs.readFileSync(path.join(ROOT,f));summer.verify(f,b);assert(!source.has(f));source.set(f,b);
}
assert.equal(source.size,154,'125 existing runtime files plus 29 Summer Fair assets');
const accounting = historicalAccounting(source, manifest);
const sourceControls = accountingControls(source, manifest);
const evidenceDiff=git('diff','--name-only','2f9a8241b8230938dd816e1c0fac52551a263f69','HEAD','--',EVIDENCE).split('\n').filter(Boolean);
for(const file of evidenceDiff){assert(Object.hasOwn(fieldScope.addedEvidence,file),'No unknown evidence edits');assert.equal(sha(fs.readFileSync(path.join(ROOT,file))),fieldScope.addedEvidence[file],'Exact new field checkpoint');assert.throws(()=>execFileSync('git',['cat-file','-e','2f9a8241b8230938dd816e1c0fac52551a263f69:'+file],{cwd:ROOT,stdio:'pipe'}),'No existing evidence overwritten');}
const report = {head: git('rev-parse', 'HEAD'), source: manifest.source, sourceAssetsExact: source.size,
  controls, sourceControls, ...accounting, gameRuntimeChanged: true, evidencePreservedInGit: true, status: 'SOURCE_ONLY_OUTPUT_NOT_BUILT'};
// Check source references before requesting the real build. These are not output bytes.
const sourcePaths = new Map(git('ls-files').split('\n').filter(includedSourcePath).map(p => [p, Buffer.alloc(0)]));
for (const [file, bytes] of source) sourcePaths.set(file, bytes);
const references = verifyPackage(source, sourcePaths, 0);
report.sourceDependencyReferences = references.dependencyReferences;
report.sourceServiceWorkerEntries = references.serviceWorkerEntries;
if (!process.argv.includes('--source-only')) {
  const oi = process.argv.indexOf('--output'); assert(oi >= 0 && process.argv[oi + 1], 'Provide real Jekyll --output');
  const output = readOutput(path.resolve(ROOT, process.argv[oi + 1]));
  Object.assign(report, verifyPackage(source, output.files, output.bytes), {outputFiles: output.files.size, evidenceOutputFiles: 0, cacheSnapshotOutputFiles: 0, status: 'PASS'});
}
const ri = process.argv.indexOf('--report');
if (ri >= 0) fs.writeFileSync(process.argv[ri + 1], JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
