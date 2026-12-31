'use strict';
// The small window that speaks for the app while the app itself is closed.
{
const R=document.documentElement,set=JSON.parse(R.dataset.boot).set,TOKEN=new URLSearchParams(location.search).get('t'),box=document.getElementById('box');
const tr=set.lang==='auto'?navigator.language.startsWith('tr'):set.lang==='tr',L=(t,e)=>tr?t:e;R.lang=tr?'tr':'en';document.title=L('Oturum Yöneticisi','Session Manager');
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c.filter(x=>x!=null));return e},B=(t,f,p={})=>el('button',{type:'button',textContent:t,onclick:f,...p});
const api=(op,b={})=>fetch('/'+op,{method:'POST',headers:{'x-token':TOKEN},body:JSON.stringify(b)}).then(async r=>{if(!r.ok)throw new Error(await r.text())});
// Bottom right, just large enough for what it says.
const fit=()=>{try{const h=Math.min(screen.availHeight-40,box.scrollHeight+outerHeight-innerHeight+4),w=440;resizeTo(w,h);moveTo(screen.availLeft+screen.availWidth-w-12,screen.availTop+screen.availHeight-h-12)}catch{}};
function beep(){try{const a=new AudioContext(),t=a.currentTime+.05;for(const [i,f] of [[0,660],[1,880]]){const o=a.createOscillator(),g=a.createGain(),s=t+i*.16;o.frequency.value=f;g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.12,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.3);o.connect(g).connect(a.destination);o.start(s);o.stop(s+.32)}}catch{}}
let gone=false;const shut=()=>{gone=true;window.close();setTimeout(()=>box.replaceChildren(el('p',{textContent:L('Bu pencereyi kapatabilirsin.','You can close this window.')})),300)};
const main=id=>api('main',{id}).then(shut,()=>{});
const nm=n=>n.name||L('Sohbet','Chat');
let state={items:[],running:[]};
const done=n=>api('seen',{id:n.id}).then(()=>{state.items=state.items.filter(x=>x!==n);state.items.length?draw():shut()},()=>{});
function card(n){
  if(n.kind==='leave'){
    const r=state.running,off=el('input',{type:'checkbox',onchange:()=>api('settings',{...set,leave:!off.checked})}),k=r.length;
    return el('section',{},el('h1',{textContent:k?L(`${k} sohbet hâlâ çalışıyor`,`${k} ${k>1?'chats are':'chat is'} still working`):L('Çalışan sohbet kalmadı','No chat is working any more')}),
      ...(k?[el('ul',{},...r.map(x=>el('li',{textContent:(x.name||L('Sohbet','Chat'))+(x.ask?L(' (izin bekliyor)',' (needs you)'):'')}))),el('p',{textContent:L('Arka planda sürebilir. Bitince haber veririm.','They can go on in the background. You will hear when they are done.')})]:[]),
      el('div',{className:'row'},B(k?L('Arka planda sürsün','Keep working'):L('Tamam','OK'),()=>done(n),{className:'main'}),...(k?[B(L('Hepsini durdur','Stop all'),()=>api('stopall').then(()=>done(n)),{className:'del'})]:[]),B(L('Uygulamaya dön','Back to the app'),()=>main())),
      el('label',{className:'opt'},off,L('Bir daha sorma','Do not ask again')));
  }
  const [h,p]={ask:[nm(n),n.q?L('Claude sana bir soru soruyor.','Claude has a question for you.'):L('Claude senden izin bekliyor.','Claude is waiting for your permission.')],
    done:[nm(n),n.err?L('Bir hatayla durdu.','It stopped with an error.'):L('İş bitti.','The work is done.')],
    remind:[L('Hatırlatma','Reminder'),n.text+(n.sid?'\n'+nm(n):'')],
    missed:[L('Görev çalışmadı','A task did not run'),(n.text||'').slice(0,200)+'\n'+(n.e==='LATE'?L('Saati geldiğinde bilgisayar kapalıydı.','The computer was off when it was due.'):n.e==='NOCWD'?L('Proje klasörü bulunamadı.','Its project folder was not found.'):L('Başlatılamadı: ','Could not start: ')+n.e)]}[n.kind];
  return el('section',{className:n.kind},el('h1',{textContent:h}),el('p',{textContent:p}),el('div',{className:'row'},
    ...(n.kind==='missed'?[B(L('Şimdi çalıştır','Run now'),()=>api('plan',{do:'run',id:n.pid}).then(()=>done(n),()=>main()),{className:'main'}),B(L('Atla','Skip'),()=>api('plan',{do:'skip',id:n.pid}).then(()=>done(n)))]
      :[...(n.sid?[B(L('Sohbeti aç','Open the chat'),()=>main(n.sid),{className:'main'})]:[]),B(L('Tamam','OK'),()=>done(n))])));
}
function draw(){if(gone)return;const A=state.items;box.replaceChildren(...A.map(card));fit()}
const es=new EventSource('/events?small=1&t='+encodeURIComponent(TOKEN));
es.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='close')return shut();if(m.t!=='notices')return;state=m;if(!m.items.length)return shut();draw();const n=m.items.at(-1);if(m.ring&&(n.kind==='done'?set.doneSound:set.sound))beep()};
es.onerror=()=>{es.close();shut()};
}
