// Runs the test files a few at a time and prints each one's output when it is done.
import fs from 'fs';import os from 'os';import P from 'path';import {spawn} from 'child_process';
const D=import.meta.dirname,t=Date.now(),L=fs.readdirSync(D).filter(f=>f.endsWith('.test.mjs')).sort().reverse();let bad=0;
const one=f=>new Promise(ok=>{let o='';const p=spawn(process.execPath,[P.join(D,f)],{env:process.env});for(const s of[p.stdout,p.stderr])s.on('data',c=>o+=c);p.on('close',c=>{console.log(`== ${f}\n${o}`);bad+=c?1:0;ok()})});
await Promise.all(Array.from({length:Math.min(4,Math.max(2,os.cpus().length>>1))},async()=>{for(let f;f=L.shift();)await one(f)}));
console.log(`${bad?'FAILED':'All passed'} in ${Math.round((Date.now()-t)/1000)} s`);process.exit(bad?1:0);
