// Screens scaled to 125 or 150 % give windows of e.g. 947.55 px. Nothing may shake there.
process.env.OY_FLAGS='--force-device-scale-factor='+(process.env.OY_SCALE||1.25);
const {boot,cdp,js,go,mk,ID,main,ok,zz,pick}=await import('./harness.mjs');
for(const n of[1,2])mk(ID(n),['Bir','İki'][n-1],Array.from({length:40},(_,i)=>[i%2?'assistant':'user','satır '+i+' '+'kelime '.repeat(30)]));
const sv=await boot();
// Sizes that change by themselves from one frame to the next, and scroll bars, over many fractional sizes.
const look=async(w,h,n)=>{const bad=[];for(let i=0;i<n;i++){const r=await js(`document.querySelector('#side').style.width=${w}+${i}*.13+'px';document.querySelector('main').style.height=${h}+${i}*.17+'px';const f=()=>new Promise(requestAnimationFrame),e=document.querySelector('#work'),s=[];await f();await f();await f();for(let i=0;i<6;i++){await f();s.push([e.clientWidth,e.clientHeight,e.offsetHeight-e.clientHeight>2,e.offsetWidth-e.clientWidth>2,document.querySelector('#panes').style.width].join())}return[new Set(s).size,s[0],s[1]]`);bad.push(r)}return bad};
await main(async()=>{
  console.log('Scaled screens');await go(sv.url);await pick('Bir');await zz(400);
  ok('the screen is scaled',await js('return devicePixelRatio')!==1);
  let r=await look(300,600,50);ok('one window stands still',r.every(x=>x[0]===1),r.filter(x=>x[0]!==1).slice(0,3));ok('without a scroll bar around it',r.every(x=>/false,false/.test(x[1])),r[0]);
  await js(`[...document.querySelectorAll('.it .go')].find(b=>b.innerText.includes('İki')).dispatchEvent(new MouseEvent('click',{bubbles:true,ctrlKey:true}))`);await zz(400);
  ok('two are open',await js('return document.querySelectorAll(".pane:not(.off)").length')===2);
  r=await look(300,600,30);ok('two windows stand still',r.every(x=>x[0]===1&&/false,false/.test(x[1])),r.filter(x=>x[0]!==1).slice(0,3));
  r=await look(720,600,20);ok('too little room: stands still',r.every(x=>x[0]===1),r.filter(x=>x[0]!==1).slice(0,3));ok('and can be scrolled sideways only',r.every(x=>/true,false/.test(x[1])),r[0]);
  await js(`const e=document.querySelector('#work');e.scrollLeft=999`);ok('up to the last window',await js(`const e=document.querySelector('#work').getBoundingClientRect(),p=[...document.querySelectorAll('.pane:not(.off)')].map(x=>x.getBoundingClientRect().right);return Math.max(...p)<=e.right+1&&document.querySelector('#work').scrollLeft>0`));
  r=await look(720,150,20);ok('too little room both ways: stands still',r.every(x=>x[0]===1&&/true,true/.test(x[1])),r.filter(x=>x[0]!==1||!/true,true/.test(x[1])).slice(0,3));
});
