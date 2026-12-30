// Runs the test files side by side and prints their output one after the other.
import fs from 'fs';import P from 'path';import {spawn} from 'child_process';
const D=import.meta.dirname,t=Date.now();
const r=await Promise.all(fs.readdirSync(D).filter(f=>f.endsWith('.test.mjs')).map(f=>new Promise(ok=>{let o='';const p=spawn(process.execPath,[P.join(D,f)],{env:process.env});for(const s of[p.stdout,p.stderr])s.on('data',c=>o+=c);p.on('close',c=>{console.log(`== ${f}\n${o}`);ok(c)})})));
console.log(`${r.some(Boolean)?'FAILED':'All passed'} in ${Math.round((Date.now()-t)/1000)} s`);process.exit(r.some(Boolean)?1:0);
