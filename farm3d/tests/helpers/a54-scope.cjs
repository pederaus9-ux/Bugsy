'use strict';
// A54 is the outermost layer. Only the two exact reviewed Git blobs have
// inverses. Current package and browser comparisons always use the live files.
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict'), crypto = require('node:crypto');
function blob(b) {
  return crypto.createHash('sha1').update('blob ' + Buffer.byteLength(b) + '\0').update(b).digest('hex');
}
const raw = fs.readFileSync(path.resolve(__dirname, '../fixtures/a54-summer-fair.json'));
assert.equal(blob(raw), '2f9f1906574ef3467c296dcea99c7b4f15e8daa4', 'Exact A54 receipt');
const receipt = JSON.parse(raw);
assert.equal(receipt.schema,1);
assert.equal(receipt.amendment,'A54');
assert.equal(receipt.cache,'sa3d-v95');
assert.deepEqual(Object.keys(receipt.files).sort(),['farm3d/index.html','farm3d/sw.js']);
const scope = f => receipt.files[f.startsWith('farm3d/') ? f : 'farm3d/'+f];
function rewrite(file,input,forward) {
  const entry = scope(file);
  if (!entry) return input;
  const [from,to] = forward ? ['before','after'] : ['after','before'];
  assert.equal(blob(input),entry[from],'Exact A54 '+from+' '+file);
  let text = input.toString();
  for (const h of forward ? entry.hunks : [...entry.hunks].reverse()) {
    assert.equal(text.slice(h.at,h.at+h[from].length),h[from],'Exact A54 hunk in '+file);
    text=text.slice(0,h.at)+h[to]+text.slice(h.at+h[from].length);
  }
  assert.equal(blob(text),entry[to],'Exact reconstructed A54 '+to+' '+file);
  return Buffer.isBuffer(input) ? Buffer.from(text) : text;
}
const previous = (f,b) => rewrite(f,b,false);
const replay = (f,b) => rewrite(f,b,true);
const current = (f,b) => !!scope(f) && blob(b) === scope(f).after;
function verify(file,bytes) {
  assert(Object.hasOwn(receipt.assets,file),'Unknown Summer Fair asset');
  assert.equal(blob(bytes),receipt.assets[file],'Changed A54 asset '+file);
}
module.exports = {blob,receipt,previous,replay,current,verify};
