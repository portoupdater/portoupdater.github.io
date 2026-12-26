#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {mkdir,writeFile,readFile,lstat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {starters,customPreset,initialize} from './core/starters.js';

async function main() {
  const {values,positionals:[command,target='.',...extra]} = parseArgs({
    allowPositionals:true,options:{preset:{type:'string'},collections:{type:'string'},'dry-run':{type:'boolean'}}
  });
  if (!command || command==='list') {
    console.log('gitara init [folder] --preset <id> [--collections "Agenda,Galeri"] [--dry-run]');
    for (const p of starters) console.log(p.id,p.label);
    return;
  }
  let chosen=starters.find(p=>p.id===values.preset);
  if (command!=='init'||extra.length||!chosen) throw Error('Gunakan gitara list untuk melihat pilihan.');
  if (values.collections!==undefined) {
    if (chosen.id!=='custom') throw Error('--collections hanya untuk custom.');
    chosen=customPreset(values.collections.split(','));
  }
  const root=resolve(target);
  const stat=async path=>lstat(path).catch(e=>{if(e.code!=='ENOENT') throw e;});
  const data=await stat(resolve(root,'data'));
  if (data && !data.isDirectory()) throw Error('data harus berupa direktori asli.');
  const shaCache=new Map();
  await initialize({
    shaCache,
    async getJSON(path) {
      const file=resolve(root,path), info=await stat(file);
      if (!info) return null;
      if (!info.isFile()) throw Error('Bukan file biasa: '+path);
      shaCache.set(path,true);
      return JSON.parse(await readFile(file,'utf8'));
    },
    async saveJSON(path,value) {
      console.log('+',resolve(root,path));
      if (values['dry-run']) return;
      await mkdir(resolve(root,'data'),{recursive:true});
      await writeFile(resolve(root,path),JSON.stringify(value,null,2)+'\n',{flag:'wx'});
    }
  },chosen);
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
