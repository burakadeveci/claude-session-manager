// Shared by the tests: a made-up ~/.claude, the real server, and a real headless Edge or Chrome driven over its debugging port.
import fs from 'fs';import P from 'path';import os from 'os';import {spawn} from 'child_process';import {browser} from '../src/platform.mjs';
export const ROOT=P.join(import.meta.dirname,'..'),T=fs.realpathSync.native(fs.mkdtempSync(P.join(os.tmpdir(),'oy-e2e-'))),C=P.join(T,'claude'),W=P.join(T,'iş klasörü'),PR=P.join(C,'projects','C--Tüst'),SHOTS=process.env.OY_SHOTS;
export const ID=n=>`${n}1111111-1111-4111-8111-111111111111`,zz=ms=>new Promise(r=>setTimeout(r,ms));
let bad=0,n=0,last=Date.now();export const ok=(name,v,info)=>{n++;if(!v)bad++;const s=(Date.now()-last)/1000;last=Date.now();console.log((v?'  ok  ':'FAIL  ')+name+(s>3?` (${s.toFixed(1)} s)`:'')+(v||info===undefined?'':'  -> '+JSON.stringify(info)))};
fs.mkdirSync(PR,{recursive:true});fs.mkdirSync(W);fs.mkdirSync(P.join(C,'sessions'));
export const mk=(id,title,msgs,extra=[])=>fs.writeFileSync(P.join(PR,id+'.jsonl'),[...(title?[{type:'ai-title',aiTitle:title,sessionId:id}]:[]),...msgs.map(([type,content],i)=>({type,cwd:W,sessionId:id,timestamp:`2026-0${id[0]}-01T10:0${i%10}:00Z`,message:{content}})),...extra].map(x=>JSON.stringify(x)).join('\n')+'\n');
export const env={...process.env,CLAUDE_CONFIG_DIR:C,XDG_DATA_HOME:P.join(T,'xdg'),OY_DATA:P.join(T,'data'),OY_CLAUDE:P.join(ROOT,'tests/fake-claude.mjs'),OY_TEST:'1',OY_LATEST:'http://127.0.0.1:'+(process.env.OY_LATEST_PORT||1)+'/package.json'};
const servers=[];
export const boot=(root=ROOT)=>new Promise(r=>{const p=spawn(process.execPath,[P.join(root,'src/server.mjs')],{env});servers.push(p);p.stderr.on('data',c=>{console.log('server:',c+'');bad++});p.stdout.once('data',c=>{p.url=(c+'').trim();r(p)});p.on('exit',()=>p.gone=true)});
const ed=spawn(browser(),[...(process.env.OY_FLAGS?process.env.OY_FLAGS.split(" "):[]),'--headless=new',...(process.env.CI?['--no-sandbox']:[]),'--remote-debugging-port=0','--user-data-dir='+P.join(T,'edge'),'--window-size=1280,860','--lang=en','--no-first-run','about:blank'],{stdio:'ignore'});
let port;for(let i=0;i<400&&!port;i++){await zz(150);try{port=fs.readFileSync(P.join(T,'edge/DevToolsActivePort'),'utf8').split('\n')[0]}catch{}}
const tg=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page'),ws=new WebSocket(tg.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const wait={};export const errs=[];ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)wait[m.id](m.result||{});if(m.method==='Runtime.exceptionThrown')errs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(m.method==='Log.entryAdded'&&!/status of 400|ERR_|AudioContext|may close only/.test(m.params.entry.text))errs.push(m.params.entry.text)};
export const cdp=(method,params={})=>new Promise(r=>{wait[++id]=r;ws.send(JSON.stringify({id,method,params}))});
export const js=async x=>{const r=await cdp('Runtime.evaluate',{expression:`(async()=>{${x}})()`,awaitPromise:true,returnByValue:true,userGesture:true});return r.exceptionDetails?'!'+r.exceptionDetails.exception?.description:r.result?.value};
export const until=async(x,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms*3){if(await js('return !!('+x+')')===true)return true;await zz(60)}return false};
// Until nothing moves any more.
export const still=async()=>{await zz(60);return until('!document.getAnimations().some(a=>a instanceof CSSTransition)')};
export const btn=(t,w='document')=>js(`const b=[...${w}.querySelectorAll('button')].find(b=>(b.textContent===${JSON.stringify(t)}||b.querySelector(':scope>span')?.textContent===${JSON.stringify(t)}||b.getAttribute('aria-label')===${JSON.stringify(t)})&&b.checkVisibility({visibilityProperty:true}));if(!b)throw new Error('no button: '+${JSON.stringify(t)});if(b.disabled)return 'disabled';b.click();return 'ok'`);
export const text=s=>js(`return document.querySelector(${JSON.stringify(s)})?.innerText??''`);
export const has=(s,t)=>`document.querySelector(${JSON.stringify(s)})?.innerText.includes(${JSON.stringify(t)})`;
export const pick=t=>js(`[...document.querySelectorAll('.it .go')].find(b=>b.innerText.includes(${JSON.stringify(t)})).click()`);
// Right-click on a session in the list, then one entry of the menu.
export const ctx=async(t,item)=>{await js(`const g=[...document.querySelectorAll('.it')].find(b=>b.innerText.includes(${JSON.stringify(t)})),r=g.getBoundingClientRect();g.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:r.left+30,clientY:r.top+10}))`);if(!item)return;return js(`const b=[...document.querySelectorAll('#menu button')].find(b=>b.querySelector('span')?.textContent===${JSON.stringify(item)});if(!b)throw new Error('no entry: '+${JSON.stringify(item)});if(b.disabled)return 'disabled';b.click();return 'ok'`)};
export const tick=async t=>{const c=`[...document.querySelectorAll('.it')].find(x=>x.innerText.includes(${JSON.stringify(t)})).querySelector('input')`;if(await js(`return !!${c}`))await js(c+'.click()');else await ctx(t,'Seç')};
export const type=(s,v)=>js(`const e=document.querySelector('${s}');e.focus();e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))`);
export const key=async(k,mod=0)=>{for(const t of['keyDown','keyUp'])await cdp('Input.dispatchKeyEvent',{type:t,key:k,code:k,windowsVirtualKeyCode:k==='Enter'?13:0,modifiers:mod,...(t==='keyDown'&&k==='Enter'?{text:'\r'}:{})})};
export const titles=()=>js(`return [...document.querySelectorAll('.it b')].map(b=>b.textContent)`);
export const shot=async f=>{if(SHOTS)fs.writeFileSync(P.join(SHOTS,f+'.png'),Buffer.from((await cdp('Page.captureScreenshot')).data,'base64'))};
export const go=async u=>{await cdp('Page.navigate',{url:u});return until('document.querySelector("#app")&&!document.querySelector("#app").hidden')};
export const idle='!document.querySelector(".act .send").hidden&&!document.querySelector(".act .txt").disabled';
export const send=async t=>{
  await type('.act .txt',t);await key('Enter');
  if(!await until('document.querySelector(".act .txt").value!=='+JSON.stringify(t),1500))console.log('  not sent:',t,await js('const a=document.activeElement,p=document.querySelector(".act");return JSON.stringify([a.tagName,a.className,p.dataset.id,p.querySelector(".txt").disabled,p.querySelector(".send").disabled,p.querySelector(".send").hidden,p.querySelector(".lock").innerText,document.querySelector("#dlg").open,document.hasFocus(),document.querySelector("#toast").innerText])'));
};
for(const d of['Page','Runtime','Log'])await cdp(d+'.enable');
// The tour would cover every test's page; tour.test.mjs is the one that wants it.
if(!process.env.OY_TOUR)await cdp('Page.addScriptToEvaluateOnNewDocument',{source:"try{sessionStorage.setItem('oy-tour','1')}catch{}"});
// --lang only works on Windows, so the page is told its language here.
await cdp('Emulation.setUserAgentOverride',{userAgent:(await cdp('Browser.getVersion')).userAgent,acceptLanguage:'tr-TR'});
// Several browsers starting at once: Edge then sometimes ignores --window-size and opens a tiny window.
if(await js('return innerWidth')<1000)await cdp('Emulation.setDeviceMetricsOverride',{width:1254,height:767,deviceScaleFactor:1,mobile:false});


export async function main(f){
  try{await f()}catch(e){ok('test ran to its end',false,e.stack);if(SHOTS)await shot('failed')}
  await Promise.race([cdp('Browser.close'),zz(1500)]);for(const p of servers)p.kill();
  await Promise.race([new Promise(r=>ed.exitCode!==null?r():ed.on('exit',r)),zz(5000)]);await zz(700);
  try{fs.rmSync(T,{recursive:true,force:true,maxRetries:15,retryDelay:300})}catch{console.log('left behind:',T)}
  console.log(`${n-bad} of ${n} passed`);process.exit(bad?1:0);
}
