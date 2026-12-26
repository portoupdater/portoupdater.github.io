import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
await build({entryPoints:['editor.src.js'],outfile:'editor.js',bundle:true,format:'esm',minify:true,legalComments:'inline',banner:{js:'/*! Third-party notices: EDITOR-LICENSES.txt */'}});
const parts=[];
for(const [name,file] of [['dompurify','LICENSE'],['marked','LICENSE.md'],['turndown','LICENSE']]){
  parts.push(name+'\n'+await readFile('node_modules/'+name+'/'+file,'utf8'));
}
await writeFile('EDITOR-LICENSES.txt',parts.join('\n\n'));
