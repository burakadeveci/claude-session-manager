// The tour at the first start: its buttons, when it comes back, and where it points.
process.env.OY_TOUR='1';
const {boot,btn,cdp,errs,go,has,ID,js,key,main,mk,ok,shot,still,T,text,until,zz}=await import('./harness.mjs');const fs=await import('fs');
for(const n of[1,2])mk(ID(n),['Bir','İki'][n-1],[['user','selam'],['assistant',[{type:'text',text:'merhaba'}]]]);
const sv=await boot(),open='document.querySelector("#tour").open',shut='!'+open,saved=()=>{try{return JSON.parse(fs.readFileSync(T+'/data/settings.json','utf8')).tour}catch{}};
// A new window has a sessionStorage of its own; a plain reload does not.
const fresh=async()=>{await js('sessionStorage.clear()');await go(sv.url)};
// The text is inside the window, and does not lie on the part it explains unless that fills most of the window.
const seen=async()=>{await still();return js(`const c=document.querySelector('.card').getBoundingClientRect(),s=document.querySelector('.spot').getBoundingClientRect(),none=document.querySelector('.spot').classList.contains('none');return{t:document.querySelector('#tour h2').innerText,none,inside:c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight&&s.left>=0&&s.right<=innerWidth&&s.bottom<=innerHeight,over:!none&&c.left<s.right&&c.right>s.left&&c.top<s.bottom&&c.bottom>s.top,big:s.width*s.height>innerWidth*innerHeight*.4}`)};
await main(async()=>{
  console.log('Tour');await go(sv.url);ok('it opens at the first start',await until(open)&&await until(has('#tour','Hoş geldin')));await shot('tour-1');
  ok('no way back on the first page',await js('return ![...document.querySelectorAll("#tour button")].find(b=>b.textContent==="Geri").checkVisibility()'));
  await btn('İleri');await btn('Geri');ok('forward and back',await js(`return ${has('#tour','1 / 9')}`));
  const all=[await seen()];for(let i=2;i<=9;i++){await btn('İleri');all.push(await seen());await shot('tour-'+i)}
  ok('every page fits in the window',all.every(x=>x.inside),all);ok('and points at something, without covering it',all.slice(1).every(x=>!x.none&&(!x.over||x.big)),all);
  ok('nothing is saved before the end',saved()!==false);await btn('Bitir');ok('the end closes it',await until(shut));await zz(500);ok('and is remembered',saved()===false);await fresh();await zz(500);ok('it does not come again',await js('return '+shut));
  await btn('Ayarlar');await btn('Tanıtımı aç');ok('the settings open it again',await until(open)&&!await js('return document.querySelector("#dlg").open'));ok('without the question about next time',!(await text('#tour')).includes('Bir daha gösterme'));
  await key('ArrowRight');ok('the arrow keys turn the pages',await until(has('#tour','2 / 9')));await btn('Atla');ok('and it can be left',await until(shut));

  fs.writeFileSync(T+'/data/settings.json','{"lang":"tr"}');await fresh();ok('settings from an older version: it opens once',await until(open));
  await btn('Atla');await zz(400);await go(sv.url);await zz(500);ok('skipped: not again in this window',await js('return '+shut)&&saved()!==false);
  await fresh();ok('but the next time',await until(open));await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});ok('Esc skips too',await until(shut)&&saved()!==false);
  await fresh();await until(open);await btn('Bir daha gösterme');await until(shut);await zz(500);await fresh();await zz(500);ok('"do not show again" is kept',await js('return '+shut)&&saved()===false);

  fs.writeFileSync(T+'/data/settings.json','{"lang":"en","open":"new"}');await fresh();await until('document.querySelector("#dlg").open');await zz(300);ok('it waits for another dialog',await js('return '+shut));await js('document.querySelector("#dlg").close()');ok('and then opens, in English',await until(open)&&await until(has('#tour','Welcome')));await btn('Skip');
  fs.writeFileSync(T+'/data/settings.json','{"lang":"tr"}');await js('document.querySelector("#fold").click()');const folded=()=>{try{return JSON.parse(fs.readFileSync(T+'/data/view.json','utf8')).closed}catch{}};for(let i=0;i<100&&!folded();i++)await zz(100);await fresh();await until(open);ok('a hidden list is shown for the tour',await js('return document.querySelector("#side").checkVisibility()'));await btn('Atla');ok('and hidden again',await until('!document.querySelector("#side").checkVisibility()'));
  await js('document.querySelector("#unfold").click()');await cdp('Emulation.setDeviceMetricsOverride',{width:420,height:560,deviceScaleFactor:1,mobile:false});await fresh();await until(open);const nar=[await seen()];for(let i=2;i<=9;i++){await btn('İleri');nar.push(await seen())}ok('it fits in a small window',nar.every(x=>x.inside),nar);
  ok('no errors in the page',!errs.length,errs);
});
