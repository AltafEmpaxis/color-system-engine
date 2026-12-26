// Generate a sorted public API snapshot from built type declarations.
// Run after `npm run build:lib`: node scripts/api-snapshot.mjs > api-snapshot.txt
// Includes export lines and interface/type member lines so shape changes show.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = 'dist';
const files = [];
(function walk(dir){ for(const e of readdirSync(dir)){ const p=join(dir,e);
  if(statSync(p).isDirectory()) walk(p); else if(p.endsWith('.d.ts')) files.push(p); } })(root);
files.sort();
console.log('## cli');
console.log('cse build');
console.log('cse check');
for(const f of files){
  console.log(`## ${relative(root,f)}`);
  const text = readFileSync(f,'utf8').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/.*$/gm,'');
  for(const raw of text.split('\n')){
    const t=raw.trim().replace(/\s+/g,' ');
    if(!t) continue;
    if(/^export\b/.test(t) || /^[A-Za-z_$][\w$]*\??:/.test(t) || /^[A-Za-z_$][\w$]*\(/.test(t)) console.log(t);
  }
}
