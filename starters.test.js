import test from 'node:test';
import assert from 'node:assert/strict';
import {customPreset, starters, initialize, schemaPath} from './core/starters.js';
import {Gitara, GitCMS} from './core/git-cms.js';

function mock(files = {}) {
  const writes = [];
  return {writes, shaCache:new Map(),
    async getJSON(path) {
      if (Object.hasOwn(files,path)) this.shaCache.set(path,'existing');
      return files[path] ?? null;
    },
    async saveJSON(path, data, message, options) {
      assert.equal(options.createOnly,true);
      assert.ok(!Object.hasOwn(files,path));
      files[path] = data;
      writes.push(path);
    }};
}
for (const preset of starters) test(preset.label, async () => {
  const cms = mock();
  await initialize(cms,preset);
  assert.deepEqual(cms.writes,[...preset.schema.collections.map(c=>c.file),schemaPath]);
  await assert.rejects(initialize(cms,preset));
});
test('Preserve partial initialization and legacy clients', async () => {
  assert.equal(Gitara,GitCMS);
  const cms = mock({'data/site.json':{custom:1}});
  await initialize(cms,starters[2]);
  assert.deepEqual(cms.writes,[...starters[2].schema.collections.slice(1).map(c=>c.file),schemaPath]);
});
test('Stop before writing when data conflicts', async () => {
  for (const files of [{'data/services.json':{}},{'data/site.json':null},{[schemaPath]:{}}]) {
    const cms = mock(files);
    await assert.rejects(initialize(cms,starters[2]));
    assert.deepEqual(cms.writes,[]);
  }
});

test('Only the nine supported presets', () => {
  assert.deepEqual(starters.map(p=>p.id),'portfolio landing company blog catalog restaurant docs education custom'.split(' '));
  for (const {schema} of starters) {
    assert.equal(new Set(schema.collections.map(c=>c.file)).size,schema.collections.length);
    assert.ok(schema.collections.every(c=>c.fields.length));
  }
});
test('Custom collections preserve order and reject collisions',()=>{
  assert.deepEqual(customPreset(['Agenda','Foto acara']).schema.collections.map(c=>c.id),['agenda','foto-acara']);
  for(const names of [[],[''],['Schema'],['A','a']]) assert.throws(()=>customPreset(names));
});
