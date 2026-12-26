import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitMarkdown,joinMarkdown} from './content.js';
import {Gitara,GitCMS} from './core/git-cms.js';
test('Preserve front matter and original line endings',()=>{
  const prefix='---\r\ntitle: Profil\r\ncustom: [1,2]\r\n---\r\n';
  assert.equal(joinMarkdown(splitMarkdown(prefix+'lama'),'isi\nbaru'),prefix+'isi\r\nbaru');
  for(const raw of ['','---\nunfinished','abc\n---\ntext\n---\n','# 🚀']){
    const doc=splitMarkdown(raw);
    assert.equal(doc.prefix,'');assert.equal(joinMarkdown(doc,doc.body),raw);
  }
});
test('Existing JSON and Markdown files use independent SHAs',async t=>{
  assert.equal(GitCMS,Gitara);
  const cms=new Gitara({owner:'example',repo:'site'});
  const contents={'profile.json':'{"version":1,"extra":["é"]}','intro.md':'# Halo 🌏'};
  t.mock.method(globalThis,'fetch',async (url,opts)=>{
    const file=new URL(url).pathname.split('/').pop();
    if(opts.method==='PUT'){
      const {sha,content}=JSON.parse(opts.body);
      assert.equal(sha,file); contents[file]=Buffer.from(content,'base64').toString();
      return Response.json({content:{sha:'new'}});
    }
    return Response.json({encoding:'base64',content:Buffer.from(contents[file]).toString('base64'),sha:file});
  });
  const json=await cms.getJSON('profile.json');
  assert.equal(await cms.getText('intro.md'),'# Halo 🌏');
  await cms.saveText('intro.md','# Baru');
  await cms.saveJSON('profile.json',json);
  assert.deepEqual(JSON.parse(contents['profile.json']),{version:1,extra:['é']});
  assert.equal(contents['intro.md'],'# Baru');
});
