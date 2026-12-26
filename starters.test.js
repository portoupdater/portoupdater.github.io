import test from 'node:test';
import assert from 'node:assert/strict';
import {starters, initialize, schemaPath} from './core/starters.js';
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
  await initialize(cms,starters[0]);
  assert.deepEqual(cms.writes,['data/pages.json',schemaPath]);
});
test('Stop before writing when data conflicts', async () => {
  for (const files of [{'data/pages.json':{}},{'data/site.json':null},{[schemaPath]:{}}]) {
    const cms = mock(files);
    await assert.rejects(initialize(cms,starters[0]));
    assert.deepEqual(cms.writes,[]);
  }
});
