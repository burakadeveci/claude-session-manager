'use strict';
{
const $=i=>document.getElementById(i),R=document.documentElement,TOKEN=new URLSearchParams(location.search).get('t');
const BOOT=JSON.parse(R.dataset.boot),set=BOOT.set;
// Only Windows calls it the Recycle Bin.
const bin=t=>/^Win/.test(navigator.platform)?t:t.replace('Geri Dönüşüm','Çöp').replace('Recycle Bin','Trash');
let tr=true,loc='tr';const L=(t,e)=>bin(tr?t:e);
const setLang=()=>{tr=set.lang==='auto'?navigator.language.startsWith('tr'):set.lang==='tr';loc=tr?'tr':'en-GB';R.lang=tr?'tr':'en'};setLang();

const S=new Map(),sel=new Set(),chats=new Map(),notes=new Map(),drafts=new Map(),unread=new Set();
let H={folders:[],chats:{},pairs:[],limit:10,feed:[],waiting:[],paused:[]};const shut=new Set(BOOT.view?.shut);
let tab='all',live=new Set(),scanning=null,list=[];

const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c.filter(x=>x!=null));return e};
const B=(t,f,p={})=>el('button',{type:'button',textContent:t,onclick:f,...p});
const ICON={side:'M3 4h18v16H3zM12 4v16',fold:'M3 4h18v16H3zM9 4v16M16 9l-3 3 3 3',unfold:'M3 4h18v16H3zM9 4v16M13 9l3 3-3 3',min:'M5 18h14',max:'M5 5h14v14H5z',unmax:'M8 8h11v11H8zM5 16V5h11',close:'M6 6l12 12M18 6L6 18',more:'M5 12h.01M12 12h.01M19 12h.01',add:'M12 5v14M5 12h14',grid:'M4 4h16v16H4zM12 4v16M4 12h16'};
const icon=n=>{const v=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(v.namespaceURI,'path');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');p.setAttribute('d',ICON[n]);v.append(p);return v};
const IB=(n,t,f,p={})=>{const b=el('button',{type:'button',className:'ic',title:t,onclick:f,...p},icon(n));b.setAttribute('aria-label',t);return b};
const press=(b,v)=>{b.setAttribute('aria-pressed',v);return b};
const fold=s=>s.replace(/[İIı]/g,'i').toLowerCase().replace(/[çğöşüâîû]/g,c=>'cgosuaiu'['çğöşüâîû'.indexOf(c)]);
const mb=b=>b<1e5?Math.max(1,Math.round(b/1024))+' KB':(b/1048576).toLocaleString(loc,{maximumFractionDigits:b<1e7?1:0})+' MB';
const day=t=>new Date(t).toLocaleString(loc,{day:'numeric',month:'short',year:new Date(t).getFullYear()===new Date().getFullYear()?undefined:'numeric',hour:'2-digit',minute:'2-digit'});
let tt;const toast=(m,ms=5000,...x)=>{$('toast').replaceChildren(m,...x);$('toast').dataset.chat='';$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,ms)};
const copy=(t,m)=>navigator.clipboard.writeText(t).then(()=>toast(m),()=>toast(L('Panoya kopyalanamadı.','Could not copy.')));

const ERR={LIVE:['Oturum şu an bir terminalde açık. Önce orada kapat.','This session is open in a terminal. Close it there first.'],BUSY:['Bu oturumda Claude şu an cevap yazıyor.','Claude is replying in this session right now.'],
CHANGED:['Oturum listelendikten sonra değişmiş. Liste yenilendi, kontrol edip tekrar dene.','The session changed after it was listed. The list is refreshed; check it and try again.'],NOFILE:['Oturum dosyası bulunamadı.','The session file was not found.'],BADID:['Oturum kimliği geçersiz.','The session id is not valid.'],
BINOFF:['Geri Dönüşüm Kutusu bu bilgisayarda kapalı. Kalıcı silmemek için durdum.','The Recycle Bin is turned off on this computer. Stopped, so that nothing is deleted for good.'],TRASH:['Geri Dönüşüm Kutusu\'na taşınamadı.','Could not move it to the Recycle Bin.'],
NOCLAUDE:['Claude Code bulunamadı. Kurulu olduğundan ve terminalde "claude" komutunun çalıştığından emin ol.','Claude Code was not found. Make sure it is installed and that "claude" works in a terminal.'],NOCWD:['Oturumun klasörü artık yok, bu yüzden devam edilemiyor.','The folder of this session no longer exists, so it cannot continue.'],
NOTERM:['Terminal programı bulunamadı.','No terminal program was found.'],BADNAME:['Bir ad yaz.','Enter a name.'],NODIR:['Böyle bir klasör yok.','There is no such folder.'],
NOAUTO:['Bu Claude Code sürümünde Auto yok. Claude Code\'u güncelle ya da başka bir izin seç.','This version of Claude Code has no Auto mode. Update Claude Code or choose another permission.'],
NOTYET:['Uygulama henüz GitHub\'da yayınlanmadı.','The app is not published on GitHub yet.'],OFFLINE:['GitHub\'a ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.','Could not reach GitHub. Check your connection and try again.'],GONE:['Bu soru artık geçerli değil.','This question is no longer open.'],EMPTY:['Mesaj boş.','The message is empty.'],TOOBIG:['Mesaj çok uzun.','The message is too long.'],DENIED:['Erişim reddedildi. Pencereyi kapatıp uygulamayı yeniden aç.','Access denied. Close the window and start the app again.']};
const say=e=>{const m=e.message||String(e);if(ERR[m])return L(...ERR[m]);return /Failed to fetch|network/i.test(m)?L('Uygulamanın arka planı kapanmış. Pencereyi kapatıp yeniden aç.','The background part of the app has stopped. Close the window and start the app again.'):m};

async function api(op,body={},on){
  const r=await fetch('/'+op,{method:'POST',headers:{'x-token':TOKEN},body:JSON.stringify(body)});
  if(!r.ok)throw new Error(await r.text());
  const rd=r.body.pipeThrough(new TextDecoderStream()).getReader();let b='',x;
  while(!(x=await rd.read()).done){b+=x.value;const a=b.split('\n');b=a.pop();for(const l of a)if(l){const m=JSON.parse(l);if(m.t==='fail')throw new Error(m.m);on?.(m)}}
}
const ref=s=>({id:s.id,proj:s.proj,cwd:s.cwd,mtime:s.mtime,fresh:s.draft});

// ---- list ----
function put(m){
  const o=m.o,f=o.msgs.find(x=>x.r==='u');
  S.delete('new/'+m.id);S.set(m.key,{key:m.key,id:m.id,proj:m.proj,sig:m.sig,mtime:m.mtime,size:m.size,first:o.first,cwd:o.cwd,msgs:o.msgs,name:o.custom||o.ai||(f?f.t.slice(0,90):''),n:o.msgs.length,at:o.last||m.mtime,f:fold([o.custom,o.ai,...o.msgs.map(x=>x.t)].join('\n'))});
}
const title=s=>s.name||(s.draft?L('Yeni sohbet','New chat'):L('Adsız oturum','Untitled session'));
const scan=()=>scanning||=(async()=>{
  $('ref').disabled=true;$('go').hidden=true;
  const seen=new Set();let n=0,bad=0;const step=()=>{$('sum').textContent=$('note').textContent=`${L('Okunuyor','Reading')}: ${seen.size} / ${n}`};
  try{
    await api('scan',{known:Object.fromEntries([...S].filter(([,s])=>!s.draft).map(([k,s])=>[k,s.sig]))},m=>{
      if(m.t==='live')live=new Set(m.ids);else if(m.t==='n')n=m.n;else if(m.t==='bad')bad++;
      else if(m.key){seen.add(m.key);if(m.t==='s')put(m);step()}});
    for(const [k,s] of [...S])if(!seen.has(k)&&!s.draft){S.delete(k);sel.delete(k)}
    for(const k of [...sel])if(locked(S.get(k)))sel.delete(k);
    $('start').hidden=true;$('app').hidden=false;
    if(bad)toast(L(`${bad} oturum dosyası okunamadı.`,`${bad} session files could not be read.`));
    if(!P.size)restore();else prune();
    draw();for(const p of P.values())fresh(p);
  }catch(e){
    const t=L('Oturumlar okunamadı: ','Could not read the sessions: ')+say(e);
    if($('app').hidden){$('note').textContent=t;$('go').hidden=false}else{sum();toast(t,9000)}
  }finally{scanning=null;$('ref').disabled=false}
})();
const TABS=[['all',['Tümü','All'],()=>1],['live',['Açık','Open'],s=>live.has(s.id)],['empty',['Boş','Empty'],s=>!s.n],['old',['30+ gün','30+ days'],s=>Date.now()-s.at>2592e6]];
const sum=()=>{const a=[...S.values()];$('sum').textContent=L(`${a.length} oturum, toplam `,`${a.length} sessions, `)+mb(a.reduce((x,s)=>x+s.size,0))+L('',' in total')};
const Q=()=>fold($('q').value.trim());
const locked=s=>live.has(s.id)||chats.has(s.id)||!!s.draft;
const byId=id=>{for(const s of S.values())if(s.id===id)return s};
const nameOf=id=>{const s=byId(id);return s?title(s):id.slice(0,8)};
const info=id=>H.chats[id]||{folder:null,role:'',report:'done',mode:null};
const folderOf=id=>H.folders.find(f=>f.id===info(id).folder);
const MODES=()=>[['auto',L('Auto: sıradan işleri sormaz','Auto: does not ask about routine work')],['default',L('Her işlemde sor','Ask for every action')],['acceptEdits',L('Dosya düzenlemelerini sorma','Do not ask for file edits')],['plan',L('Yalnız plan yap','Plan only')]];
const modeName=m=>MODES().find(x=>x[0]===m)?.[1].split(':')[0]||m;
// A select for permissions. `base` is what applies when nothing is chosen here.
function modeSelect(value,base,f,label){
  const e=el('select',{className:'fld mode',onchange:()=>f(e.value||null)},...(base?[el('option',{value:'',textContent:base})]:[]),...MODES().map(([v,t])=>el('option',{value:v,textContent:t})));e.value=value||'';e.setAttribute('aria-label',label||L('İzinler','Permissions'));return e;
}
const inherit=id=>{const f=folderOf(id);return f?.mode?`${L('Klasörün ayarı','Folder setting')}: ${modeName(f.mode)}`:`${L('Genel ayar','General setting')}: ${modeName(set.start)}`};
const STATE={ask:['İzin bekliyor','Needs you'],run:['Yazıyor','Replying'],live:['Terminalde açık','Open in a terminal'],wait:['Sırada','In line'],new:['Yeni cevap','New reply']};
const state=s=>{const c=chats.get(s.id);return c&&!c.over?c.asks.size?'ask':'run':live.has(s.id)?'live':H.waiting.some(w=>w.to===s.id&&w.why!=='limit')?'wait':unread.has(s.id)?'new':''};
const badge=k=>k?el('em',{className:'badge',textContent:L(...STATE[k])},...(k==='run'?[el('i',{className:'dots'},el('i'),el('i'),el('i'))]:[])):null;
const peersOf=id=>{const f=folderOf(id),r=new Set(H.pairs.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]));if(f?.talk)for(const [k,c] of Object.entries(H.chats))if(c.folder===f.id)r.add(k);r.delete(id);return[...r].filter(byId)};
const link=b=>api('links',b).catch(e=>{toast(say(e));throw e});
function draw(){
  sum();attention();const a=[...S.values()],q=Q(),mx=Math.max(1,...a.map(s=>s.size)),so=$('sort').value;
  $('tabs').replaceChildren(...TABS.map(([k,l,f])=>press(B(L(...l)+' '+a.filter(f).length,()=>{tab=k;draw();$('tab-'+k).focus()},{id:'tab-'+k}),tab===k)));
  list=a.filter(TABS.find(t=>t[0]===tab)[2]).filter(s=>!q||s.f.includes(q)||s.id.startsWith(q)).sort((x,y)=>so==='last'?y.at-x.at:so==='old'?x.at-y.at:so==='title'?title(x).localeCompare(title(y),loc):y[so]-x[so]);
  const top=$('list').scrollTop,foc=document.activeElement?.closest?.('.it')?.dataset.k,item=s=>{
    const c=el('input',{type:'checkbox',checked:sel.has(s.key),disabled:locked(s),onchange(){c.checked?sel.add(s.key):sel.delete(s.key);bulk()}});c.setAttribute('aria-label',L('Seç: ','Select: ')+title(s));
    const i=el('i');i.style.width=100*s.size/mx+'%';const k=state(s),e=el('div',{className:'it',draggable:true,ondragstart(e){drag={sid:s.id};e.dataTransfer.setData('text/x-session',s.id);e.dataTransfer.effectAllowed='move'},ondragend:endDrag},el('label',{},c),
      el('button',{type:'button',className:'go',onclick(e){openPane('c:'+s.id,{beside:e.ctrlKey||e.metaKey})}},badge(k),el('b',{textContent:title(s)}),el('span',{},`${s.draft?L('henüz mesaj yok','no messages yet'):day(s.at)} · ${s.n} ${L('mesaj','messages')} · ${mb(s.size)}`),el('div',{className:'bar'},i)),
      IB('side',L('Yanda aç: ','Open beside: ')+title(s),()=>openPane('c:'+s.id,{beside:true})));
    e.dataset.k=s.key;e.dataset.s=k;e.dataset.p='c:'+s.id;return e};
  const drop=(e,f)=>{e.ondragover=x=>{if(x.dataTransfer.types.includes('text/x-session')){x.preventDefault();e.classList.add('over')}};e.ondragleave=()=>e.classList.remove('over');e.ondrop=x=>{x.preventDefault();e.classList.remove('over');const id=x.dataTransfer.getData('text/x-session');if(id)link({do:'move',ids:[id],folder:f})};return e};
  const out=[],need=a.filter(s=>state(s)==='ask');
  if(need.length)out.push(el('div',{className:'fo none need'},el('b',{textContent:L('Senden izin bekleyenler','Waiting for you')+' '+need.length})),...need.map(item));
  list=list.filter(s=>!need.includes(s));
  for(const f of H.folders){
    const m=list.filter(s=>info(s.id).folder===f.id);if(!m.length&&(q||tab!=='all'))continue;
    const open=!!q||!shut.has(f.id),d=el('i',{className:'dot'});d.style.background=f.color;
    const t=B(open?'▾':'▸',()=>{open?shut.add(f.id):shut.delete(f.id);draw();keep()},{className:'tw'});t.setAttribute('aria-expanded',open);t.setAttribute('aria-label',L('Aç veya kapat: ','Open or close: ')+f.name);
    const h=drop(el('div',{className:'fo'},t,el('button',{type:'button',className:'fn',onclick(e){openPane('f:'+f.id,{beside:e.ctrlKey||e.metaKey})}},d,el('b',{textContent:f.name}),el('span',{textContent:m.length}))),f.id);h.dataset.p='f:'+f.id;out.push(h);
    if(open)out.push(...m.map(item));
  }
  const free=list.filter(s=>!folderOf(s.id));
  if(H.folders.length&&(free.length||!q))out.push(drop(el('div',{className:'fo none'},el('span',{textContent:L('Klasörsüz','No folder')+' '+free.length})),null));
  out.push(...free.map(item));
  if(!list.length&&!need.length)out.push(el('p',{className:'empty',textContent:q?L('Aramayla eşleşen oturum yok.','No session matches the search.'):L('Bu grupta oturum yok.','No sessions in this group.')}));
  $('list').replaceChildren(...out);
  $('list').scrollTop=top;list.push(...need);bulk();marks();if(foc)$('list').querySelector(`[data-k="${CSS.escape(foc)}"] .go`)?.focus();
}
function bulk(){
  const free=list.filter(s=>!locked(s)),z=[...sel].reduce((a,k)=>a+(S.get(k)?.size||0),0);
  $('all').checked=free.length>0&&free.every(s=>sel.has(s.key));
  $('bulk').hidden=!sel.size;$('cnt').textContent=L(`${sel.size} oturum seçildi, `,`${sel.size} selected, `)+mb(z);$('allbox').hidden=!free.length;
}

// ---- reading ----
const md=t=>{const e=el('div',{className:'t'});e.innerHTML=DOMPurify.sanitize(marked.parse(t),{FORBID_TAGS:['style','img','form','button','textarea','select','svg','video','audio'],FORBID_ATTR:['style','class','id','color','bgcolor']});for(const a of e.querySelectorAll('a'))if(/^https?:/.test(a.href)&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noreferrer'}else a.removeAttribute('href');return e};
const plain=t=>el('div',{className:'t',textContent:t});
const WHO=m=>({p:m?.from,u:L('Sen','You'),a:'Claude',s:L('Özet','Summary'),c:L('Komut çıktısı','Command output')});
const tools=k=>Object.entries(k).map(([n,c])=>n+(c>1?' ×'+c:'')).join(', ');
const head=(r,ts,x='')=>el('header',{},el('b',{textContent:WHO()[r]}),ts?' '+day(ts):'',x);
function mark(){
  CSS.highlights?.delete('hit');const q=Q();if(!q||!window.Highlight)return;const rs=[];
  for(const p of P.values())if(p.sid){const w=document.createTreeWalker(p.msgs,4);let n;
    while(n=w.nextNode()){const t=fold(n.data);let i=-1;while((i=t.indexOf(q,i+1))>=0&&i+q.length<=n.length){const r=new Range;r.setStart(n,i);r.setEnd(n,i+q.length);rs.push(r)}}}
  CSS.highlights.set('hit',new Highlight(...rs));
}

// ---- panes: several chats side by side ----
// A pane is 'home', 'c:<session id>' or 'f:<folder id>' or 'e:<n>' (empty, to be filled).
// The layout is a tree: a leaf {id, w} is a pane, a branch {dir:'row'|'col', kids, w} puts its kids side by side or below each other; w is the share of space.
const P=new Map();let root=null,mini=[],big=null,act=null,drag=null,side=BOOT.view?.side||360,closed=!!BOOT.view?.closed;
const sess=p=>{const s=S.get(p.key)||byId(p.sid);if(s)p.key=s.key;return s};
const foldr=p=>H.folders.find(f=>f.id===p.fid);
const exists=id=>id==='home'||id.startsWith('e:')||(id.startsWith('c:')?!!byId(id.slice(2)):H.folders.some(f=>'f:'+f.id===id));
const leaves=n=>!n?[]:n.kids?n.kids.flatMap(leaves):[n.id];
const placed=()=>leaves(root);
const find=(id,n=root,up=null)=>{if(!n)return null;if(!n.kids)return n.id===id?{n,up}:null;for(const k of n.kids){const f=find(id,k,n);if(f)return f}return null};
const empty=()=>'e:'+Math.random().toString(36).slice(2,8);
const visible=id=>big?big===id:placed().includes(id);
const watching=sid=>document.hasFocus()&&visible('c:'+sid);
const paneTitle=id=>id==='home'?L('Ana sayfa','Home'):id.startsWith('e:')?L('Boş pencere','Empty window'):id.startsWith('c:')?nameOf(id.slice(2)):H.folders.find(f=>'f:'+f.id===id)?.name||'';
// A chat that stood at its end stays there when its window changes size, or was hidden and lost its position.
const sizes=new ResizeObserver(L=>{for(const {target:m} of L){const h=m.clientHeight;if(h&&!m.pane.hits&&(!m.was||m.end))m.scrollTop=1e9;m.was=h}});
function make(id){
  const p={id,sid:id.startsWith('c:')?id.slice(2):null,fid:id.startsWith('f:')?id.slice(2):null,shown:60,only:true,acts:null};
  p.h=el('header',{className:'ph',draggable:true,ondragstart(e){if(e.target.closest?.('button'))return e.preventDefault();drag={pane:id};e.dataTransfer.setData('text/x-pane',id);e.dataTransfer.effectAllowed='move'},ondragend:endDrag,ondblclick(e){if(!e.target.closest('button'))maximise(id)}});
  p.bar=el('div',{className:'acts row'});p.msgs=el('div',{className:'msgs',tabIndex:-1});
  p.el=el('section',{className:'pane',onpointerdown:()=>activate(id),onfocusin:()=>activate(id),
    ondragover(e){const z=zone(p,e);for(const q of P.values())if(q!==p)q.drop.hidden=true;$('edge').hidden=!z.startsWith('edge');p.drop.hidden=!z||z.startsWith('edge');if(!z)return;e.preventDefault();(p.drop.hidden?$('edge'):p.drop).className='drop '+z.replace('edge ','')},ondragleave(e){if(!p.el.contains(e.relatedTarget))p.drop.hidden=$('edge').hidden=true},
    ondrop(e){const z=zone(p,e);if(!z)return;e.preventDefault();const d=drag;endDrag();put2(d.pane||'c:'+d.sid,id,z)}},p.h,p.bar,p.msgs);
  p.drop=el('div',{hidden:true});p.el.dataset.id=id;
  if(p.sid){
    p.txt=el('textarea',{className:'txt',rows:2,value:drafts.get(p.sid)||'',onkeydown(e){if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(p)}}});
    p.mode=el('span');p.hint=el('span',{className:'small hint'});p.stop=el('button',{type:'button',className:'del stop',hidden:true,onclick:()=>api('stop',{id:p.sid}).catch(e=>toast(say(e)))});p.send=el('button',{className:'main send'});
    p.msgs.pane=p;p.msgs.end=true;p.msgs.onscroll=()=>{if(p.msgs.clientHeight===p.msgs.was)p.msgs.end=near(p)};sizes.observe(p.msgs);
    p.lock=el('div',{className:'small lock'});p.lock.setAttribute('role','status');p.box=el('div',{className:'box'},p.txt,el('div',{className:'row'},p.mode,p.hint,p.stop,p.send));
    p.form=el('form',{className:'comp',onsubmit(e){e.preventDefault();send(p)}},p.lock,p.box);p.el.append(p.form);
  }
  p.el.append(p.drop);P.set(id,p);return p;
}
function destroy(id){
  const p=P.get(id);P.delete(id);if(!p?.sid)return;sizes.unobserve(p.msgs);
  p.txt.value?drafts.set(p.sid,p.txt.value):drafts.delete(p.sid);
  const s=S.get('new/'+p.sid);if(s&&!chats.has(p.sid)&&!p.txt.value){S.delete(s.key)} // a new chat that was never used
}
// Weights are kept around 1 on average, so that a removed pane's place is shared by the rest.
const even=a=>{const t=a.reduce((x,y)=>x+y.w,0)/a.length;for(const x of a)x.w=t>0?x.w/t:1};
// Removes empty branches, and joins a branch into its parent when both run the same way.
function norm(n,keepIt=()=>true){
  if(!n)return null;if(!n.kids)return keepIt(n.id)?n:null;
  const kids=n.kids.map(k=>norm(k,keepIt)).filter(Boolean).flatMap(k=>{if(k.dir!==n.dir)return[k];const t=k.kids.reduce((x,y)=>x+y.w,0);return k.kids.map(g=>({...g,w:k.w*g.w/t}))});
  if(kids.length<2)return kids[0]?{...kids[0],w:n.w}:null;even(kids);return{dir:n.dir,kids,w:n.w};
}
function drop1(id){root=norm(root,x=>x!==id);mini=mini.filter(x=>x!==id);if(big===id)big=null}
function settle(){
  root=norm(root)||{id:'home',w:1};const v=placed();if(!v.includes(act))act=big||v.at(-1);
  for(const id of [...v,...mini])if(!P.has(id))fresh(make(id),true);for(const id of [...P.keys()])if(!v.includes(id)&&!mini.includes(id))destroy(id);
}
const DIR={left:'row',right:'row',top:'col',bottom:'col'},before=z=>z==='left'||z==='top';
// Splits the place of pane `at` in two and puts `id` on side `z`.
function insert(id,at,z){
  const f=find(at);if(!f){root={id,w:1};return}
  const d=DIR[z],leaf={id,w:1};if(f.up?.dir===d){leaf.w=f.n.w/=2;f.up.kids.splice(f.up.kids.indexOf(f.n)+!before(z),0,leaf);return}
  const old={...f.n,w:1};delete f.n.id;Object.assign(f.n,{dir:d,kids:before(z)?[leaf,old]:[old,leaf]});
}
// Puts `id` along a whole side of the window area.
const edge=(id,z)=>{const old=root;if(!old){root={id,w:1};return}const n=old.dir===DIR[z]?old.kids.length:1,leaf={id,w:1/n};root={dir:DIR[z],w:1,kids:before(z)?[leaf,{...old,w:1}]:[{...old,w:1},leaf]}};
const slot=id=>find(id)?.n;
function put2(id,at,z){ // dropped `id` on pane `at`
  if(!id||!exists(id))return;const side=z.startsWith('edge ')&&z.slice(5);if(id===at&&!side)return;
  if(z==='mid'){const a=slot(id),b=slot(at);if(a){a.id=at;b.id=id}else{mini=mini.filter(x=>x!==id);b.id=id}}
  else{drop1(id);side?edge(id,side):insert(id,at,z)}
  big=null;act=id;layout();draw();
}
// Two by two; with more than four windows, more rows of two. Free places wait to be filled.
function grid(){
  const v=placed().filter(x=>x!=='home'&&!x.startsWith('e:'));while(v.length<4||v.length%2)v.push(empty());
  const rows=[];for(let i=0;i<v.length;i+=2)rows.push({dir:'row',w:1,kids:[{id:v[i],w:1},{id:v[i+1],w:1}]});
  // Columns of windows rather than rows, so that one border moves a whole column.
  root={dir:'row',w:1,kids:[0,1].map(k=>({dir:'col',w:1,kids:rows.map(r=>r.kids[k])}))};
  big=null;const e=v.find(x=>x.startsWith('e:'));if(!v.includes(act)||e)act=e||act;layout();draw();
}
const split=(id,z)=>{const e=empty();big=null;insert(e,id,z);act=e;layout();draw()};
function splitMenu(b,id){
  const m=$('menu'),r=b.getBoundingClientRect(),it=(t,f)=>B(t,()=>{m.hidePopover();f()});
  m.replaceChildren(it(L('Sağa böl','Split to the right'),()=>split(id,'right')),it(L('Aşağı böl','Split below'),()=>split(id,'bottom')),it(L('Dörde böl (2 × 2)','Four windows (2 × 2)'),grid));
  m.showPopover();m.style.top=Math.min(r.bottom+4,innerHeight-m.offsetHeight-8)+'px';m.style.left=Math.max(8,Math.min(r.right-m.offsetWidth,innerWidth-m.offsetWidth-8))+'px';m.firstChild.focus();
}
function openPane(id,{beside=false,focus=true}={}){
  if(!exists(id))return;
  if(placed().includes(id)){if(big)big=id}
  else{
    const wasMini=mini.includes(id);drop1(id);const v=placed(),a=act&&v.includes(act)?act:v.at(-1),free=a?.startsWith('e:')?a:v.find(x=>x.startsWith('e:'));
    if(free&&(beside||wasMini||free===a)){slot(free).id=id;big=null}
    else if(!v.length||(v.length===1&&v[0]==='home'))root={id,w:1};
    else if(beside||wasMini){
      big=null;const n=root.dir==='row'?root.kids.length:1;
      if(root.dir!=='col'&&(n+1)*400<=$('work').clientWidth){insert(id,a,'right');root=norm(root);if(root.kids.some(k=>k.id===id))for(const k of root.kids)k.w=1}
      else{const R=x=>P.get(x).el.getBoundingClientRect(),t=[...v].sort((x,y)=>R(y).width*R(y).height-R(x).width*R(x).height)[0];insert(id,t,R(t).width>=800?'right':'bottom')}
    }else{slot(a).id=id;if(big)big=id}
  }
  act=id;document.body.classList.add('reading');layout();activate(id);if(focus&&P.get(id)?.sid&&!P.get(id).txt.disabled&&innerWidth>760)P.get(id).txt.focus({preventScroll:true});
}
const closePane=id=>{const s=chats.get(id.slice(2));drop1(id);layout();draw();if(s&&!s.over)toast(L('Pencere kapandı. Sohbet arka planda sürüyor.','The window is closed. The chat goes on in the background.'))};
const minimise=id=>{drop1(id);mini.push(id);layout()};
const maximise=id=>{big=big===id?null:id;act=id;layout()};
// Changes places with the neighbour on that side; without one, moves along that whole side.
function move(id,z){
  const R=x=>P.get(x).el.getBoundingClientRect(),m=R(id),h=DIR[z]==='row',lap=r=>h?Math.min(r.bottom,m.bottom)-Math.max(r.top,m.top):Math.min(r.right,m.right)-Math.max(r.left,m.left),
    gap=r=>z==='left'?m.left-r.right:z==='right'?r.left-m.right:z==='top'?m.top-r.bottom:r.top-m.bottom;
  const n=placed().filter(x=>x!==id&&gap(R(x))>-2&&lap(R(x))>0).sort((a,b)=>gap(R(a))-gap(R(b))||lap(R(b))-lap(R(a)))[0];
  if(n)put2(id,n,'mid');else put2(id,id,'edge '+z);
}
function zone(p,e){
  if(!drag||![...e.dataTransfer.types].some(t=>t==='text/x-session'||t==='text/x-pane'))return'';
  const near2=(b,x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height)=>[['left',x,x*b.width],['right',1-x,(1-x)*b.width],['top',y,y*b.height],['bottom',1-y,(1-y)*b.height]];
  if(placed().length>1&&!big){const o=near2($('work').getBoundingClientRect()).sort((a,b)=>a[2]-b[2])[0];if(o[2]<14)return'edge '+o[0]}
  if(drag.pane===p.id)return'';const d=near2(p.el.getBoundingClientRect()).sort((a,b)=>a[1]-b[1])[0];
  return p.id==='home'||p.id.startsWith('e:')?'mid':d[1]<.28?d[0]:'mid';
}
function endDrag(){drag=null;$('edge').hidden=true;for(const p of P.values())p.drop.hidden=true}
function gutter(vert,a,b,ea,eb){
  const k='w';
  const g=el('div',{className:'gut'+(vert?'':' h'),tabIndex:0,title:L('Sürükleyerek boyutlandır, çift tıklayınca eşitle','Drag to resize, double-click to make equal')});g.setAttribute('role','separator');g.setAttribute('aria-orientation',vert?'vertical':'horizontal');g.setAttribute('aria-label',L('Pencere sınırı','Window border'));
  const dim=vert?'width':'height',set2=f=>{const t=a[k]+b[k];f=Math.min(.9,Math.max(.1,f));a[k]=t*f;b[k]=t-a[k];ea.style.flexGrow=a[k];eb.style.flexGrow=b[k];g.setAttribute('aria-valuenow',Math.round(f*100));keep()};g.setAttribute('aria-valuenow',Math.round(100*a[k]/(a[k]+b[k])));
  g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);const ra=ea.getBoundingClientRect(),rb=eb.getBoundingClientRect(),t=ra[dim]+rb[dim],o=vert?ra.left:ra.top;g.onpointermove=m=>set2(((vert?m.clientX:m.clientY)-o)/t);g.onpointerup=g.onpointercancel=()=>g.onpointermove=null};
  g.ondblclick=()=>set2(.5);
  g.onkeydown=e=>{const d={ArrowLeft:vert&&-1,ArrowRight:vert&&1,ArrowUp:!vert&&-1,ArrowDown:!vert&&1}[e.key];if(d){e.preventDefault();set2(a[k]/(a[k]+b[k])+d*.04)}};
  return g;
}
function layout(){
  settle();const f=document.activeElement,top=new Map([...P].map(([k,p])=>[k,p.sid&&!p.hits&&near(p)?1e9:p.msgs.scrollTop]));
  const show=n=>{
    if(!n.kids){const e=P.get(n.id).el;e.style.flexGrow=n.w;return e}
    const e=el('div',{className:'split '+(n.dir==='row'?'across':'down')}),E=n.kids.map(show);e.style.flexGrow=n.w;E.forEach((x,i)=>e.append(...(i?[gutter(n.dir==='row',n.kids[i-1],n.kids[i],E[i-1],x)]:[]),x));return e;
  };
  $('work').replaceChildren(big?P.get(big).el:show(root),$('edge'));
  for(const [k,t] of top)if(P.has(k)&&k!=='home')P.get(k).msgs.scrollTop=t;
  if(f?.isConnected&&f!==document.activeElement&&$('work').contains(f))f.focus({preventScroll:true});
  $('dock').hidden=!mini.length;$('dock').replaceChildren(...mini.map(id=>{const s=id.startsWith('c:')&&byId(id.slice(2)),k=s?state(s):'',b=el('button',{type:'button',className:'dk',onclick:()=>openPane(id)},badge(k),el('span',{textContent:paneTitle(id)}));b.dataset.s=k;b.title=L('Pencereyi geri getir','Bring the window back');return b}));
  for(const p of P.values())headOf(p);marks();keep();
}
function activate(id){
  if(!P.has(id))return;const u=id.startsWith('c:')&&unread.delete(id.slice(2));if(act!==id||u){act=id;if(u){draw();headOf(P.get(id))}}marks();
}
function marks(){for(const [k,p] of P)p.el.classList.toggle('act',k===act);const v=placed();for(const e of $('list').querySelectorAll('[data-p]')){e.classList.toggle('on',e.dataset.p===act);e.classList.toggle('shown',v.includes(e.dataset.p))}}
let kt;const keep=()=>{clearTimeout(kt);kt=setTimeout(()=>{if($('app').hidden)return;
  const win={w:outerWidth,h:outerHeight,max:outerWidth>=screen.availWidth&&outerHeight>=screen.availHeight};
  api('view',{root:norm(structuredClone(root),id=>!byId(id.slice(2))?.draft),mini:mini.filter(id=>!byId(id.slice(2))?.draft),act,side,closed,shut:[...shut],win}).catch(()=>{})},400)};
function restore(){
  const v=BOOT.view||{},seen=new Set(),good=id=>typeof id==='string'&&exists(id)&&!seen.has(id)&&!!seen.add(id),n=x=>x>0&&x<100?x:1;
  const old=v.cols&&{dir:'row',w:1,kids:v.cols.map(c=>({dir:'col',w:c.w,kids:c.rows.map(r=>({id:r.id,w:r.h}))}))}; // version 1.2.0
  const load=(x,d=0)=>!x||d>12?null:Array.isArray(x.kids)?{dir:x.dir==='col'?'col':'row',w:n(x.w),kids:x.kids.map(k=>load(k,d+1)).filter(Boolean)}:good(x.id)?{id:x.id,w:n(x.w)}:null;
  try{root=norm(load(v.root||old));mini=(v.mini||[]).filter(good)}catch{root=null;mini=[]}
  act=v.act;layout();
}
function prune(){const v=[...placed(),...mini].filter(id=>!exists(id));for(const id of v)drop1(id);if(v.length)layout()}
function sideBar(){
  $('side').hidden=$('sgut').hidden=closed;$('strip').hidden=!closed;$('side').style.width=side+'px';$('sgut').setAttribute('aria-valuenow',side);
  $('strip').replaceChildren(IB('unfold',L('Listeyi aç','Show the list'),()=>{closed=false;sideBar();$('fold').focus()},{id:'unfold'}),IB('add',L('Yeni sohbet','New chat'),()=>newChat()));attention();keep();
}
// How many things wait for the user: shown in the window title and on the closed list.
function attention(){
  const n=[...chats.values()].filter(c=>!c.over&&c.asks.size).length+H.paused.length;document.title=(n?`(${n}) `:'')+L('Oturum Yöneticisi','Session Manager');
  $('strip').querySelector('.cnt')?.remove();if(n&&closed)$('strip').append(el('button',{type:'button',className:'cnt',textContent:n,title:L(`${n} iş senden cevap bekliyor`,`${n} waiting for you`),onclick(){closed=false;sideBar()}}));
}
const blank=()=>el('div',{className:'blank'},el('p',{textContent:L('Soldan bir oturum seç ya da buraya sürükle.','Pick a session on the left, or drag one here.')}),B(L('Yeni sohbet','New chat'),newChat));
function home(){
  const li=a=>el('ul',{},...a.map(x=>el('li',{textContent:x})));
  return el('div',{className:'home'},
    el('h2',{textContent:L('Soldan bir oturum seç ya da yeni sohbet başlat','Pick a session on the left or start a new chat')}),
    el('p',{textContent:L('Konuşmalar bu bilgisayardaki Claude Code dosyalarından okunur. Uygulama onları hiçbir yere yüklemez; yalnız mesaj gönderdiğinde Claude Code her zamanki gibi Anthropic\'e bağlanır.','Conversations are read from the Claude Code files on this computer. The app uploads them nowhere; only when you send a message does Claude Code connect to Anthropic, as it always does.')}),
    el('h3',{textContent:L('Buradan yapabildiklerin','What you can do here')}),
    li([L('Oturumları bulmak, okumak, yeniden adlandırmak ve Geri Dönüşüm Kutusu\'na taşımak.','Find, read and rename sessions, and move them to the Recycle Bin.'),
      L('Bir oturumda sohbete devam etmek. Neyi sormadan yapabileceğini izin ayarı belirler; mesaj kutusunun altından, klasörden ya da Ayarlar\'dan seçersin.','Continue the chat in a session. The permission setting decides what it may do without asking; choose it below the message box, in the folder or in Settings.'),
      L('Birkaç sohbeti yan yana açmak. Listede sağdaki düğmeye bas ya da oturumu sağ tarafa sürükle. Pencerenin başlığındaki Böl düğmesiyle sağa, aşağı ya da dörde bölebilirsin. Başlığından tutup yerini, kenarından tutup boyutunu değiştir. Pencereyi kapatmak sohbeti durdurmaz.','Open several chats side by side. Press the button at the right of a session, or drag it over here. The Split button in a window\'s title splits it to the right, below or into four. Move a window by its title and resize it at its border. Closing a window does not stop the chat.'),
      L('Oturumları klasörlere ayırmak: listeden sürükle ya da seçip Klasöre taşı\'ya bas.','Sort sessions into folders: drag them in the list, or select them and press Move to folder.'),
      L('Sohbetleri birbiriyle konuşturmak. Aynı klasördekiler kendiliğinden bağlıdır; ayrı duran ikisini Eşleştir ile bağlarsın. Bir sohbet diğerinden iş isteyebilir ya da herkese kısa not bırakabilir. Otomatik mesajlar sınıra gelince durur ve sana sorulur.','Let chats talk to each other. Those in one folder are linked by themselves; link any other two with Link. A chat can ask another for work, or leave a short note for all. Automatic messages stop at a limit and you are asked.'),
      L('/compact gibi menü açmayan komutları ve kendi skill\'lerini mesaj kutusundan çalıştırmak.','Run commands that open no menu, such as /compact, and your own skills from the message box.')]),
    el('h3',{textContent:L('Bilmen gerekenler','Good to know')}),
    li([L('Yeni sohbetler, sen değiştirmedikçe Auto ile çalışır: Claude sıradan işleri sormadan yapar, riskli gördüğünü durdurur ya da sana sorar. Yanılabilir; önemli dosyalarda "Her işlemde sor"u seç.','Unless you change it, chats run in Auto: Claude does routine work without asking, and stops or asks you when something looks risky. It can be wrong; for important files choose "Ask for every action".'),
      L('Her sohbet kendi izniyle çalışır. Başka bir sohbetten iş geldiğinde de öyle; bir sohbette seçtiğin izin diğerlerine geçmez. "Bu iş bitene kadar dosya düzenlemelerini sorma" düğmesi ise o işteki bütün sohbetler için geçerlidir.','Each chat works with its own permission, also when another chat sends it work; what you choose in one does not carry over to others. The button "Do not ask for file edits until this job ends" covers all chats in that job.'),
      L('Sohbetlerin birbirine gönderdiği otomatik mesajlar da Claude kotandan harcar.','Automatic messages between chats use your Claude plan too.'),
      L('Uygulamayı güncelleyince açık pencerelerini kapatıp simgeden yeniden aç.','After updating the app, close its windows and open it again from its icon.')]),
    el('h3',{textContent:L('Yalnız terminalde yapılabilenler','What only the terminal can do')}),
    li([L('Menü açan komutlar: /config, /model, /resume, /mcp, /permissions, /agents, /login gibi. Buraya yazarsan menü açılmaz.','Commands that open a menu, such as /config, /model, /resume, /mcp, /permissions, /agents and /login. Typed here, they open no menu.'),
      L('Görsel yapıştırmak, @ ile dosya seçmek, Esc Esc ile önceki mesaja dönmek ve klavye kısayolları.','Pasting images, picking files with @, going back to an earlier message with Esc Esc, and keyboard shortcuts.'),
      L('Terminalde açık olan bir oturuma yazmak. İki taraf aynı konuşmayı karıştırmasın diye önce terminaldekini kapatman gerekir.','Writing to a session that is open in a terminal. Close it there first, so that the two do not mix up one conversation.'),
      L('Claude\'un arka planda bıraktığı işleri beklemek. Buradaki her mesaj cevabıyla birlikte biter.','Waiting for work that Claude leaves running in the background. Here, each message ends with its reply.')]),
    el('p',{className:'small',textContent:L('Bunlar için oturumu seçip "Terminalde devam et"e bas. Uzun oturumlarda her mesaj, terminalde olduğu gibi, kullanım hakkından daha çok harcar.','For these, pick the session and press "Continue in terminal". In long sessions each message uses more of your plan, as it does in the terminal.')}));
}
// Title bar and buttons of a pane.
function headOf(p){
  const many=placed().length+mini.length>1,s=p.sid&&sess(p),k=s?state(s):'',single=!many&&p.id!=='home';p.el.dataset.s=k;
  const sig=JSON.stringify([paneTitle(p.id),k,many,big===p.id,p.acts,tr,s&&[locked(s),s.cwd,s.at,s.n,folderOf(s.id)?.name,peersOf(s.id).map(nameOf)]]);if(p.hs===sig)return;p.hs=sig;
  const foc=p.h.contains(document.activeElement)&&document.activeElement.title,open=p.acts??single,t=(n,a,f,x)=>IB(n,a,f,x);
  p.h.replaceChildren(B(L('Listeye dön','Back to list'),()=>document.body.classList.remove('reading'),{className:'back'}),el('h2',{textContent:paneTitle(p.id)}),badge(k)||'',el('span',{className:'grow'}),
    ...(p.sid?[t('more',L('Sohbetin işlemleri','Chat actions'),()=>{p.acts=!open;headOf(p)},{ariaExpanded:String(open)})]:[]),
    t('grid',L('Pencereyi böl','Split the window'),e=>splitMenu(e.currentTarget,p.id),{ariaHasPopup:'menu'}),
    ...(many?[...(p.id.startsWith('e:')?[]:[t('min',L('Küçült','Minimise'),()=>minimise(p.id))]),t(big===p.id?'unmax':'max',big===p.id?L('Eski boyuna döndür','Restore size'):L('Tam boy yap','Maximise'),()=>maximise(p.id))]:[]),
    ...(p.id!=='home'||many?[t('close',L('Pencereyi kapat','Close window'),()=>closePane(p.id))]:[]));
  if(foc)[...p.h.querySelectorAll('button')].find(b=>b.title===foc)?.focus();
  p.bar.hidden=!(p.sid&&open);if(p.bar.hidden||!s)return;
  const lk=locked(s);
  p.bar.replaceChildren(el('div',{className:'small full',textContent:`${s.first?day(s.first)+' – ':''}${s.draft?'':day(s.at)+' · '}${s.cwd||s.proj} · ${s.id.slice(0,8)}`}),
    ...(peersOf(s.id).length?[el('div',{className:'small full linked',textContent:L('Bağlı sohbetler: ','Linked chats: ')+peersOf(s.id).map(nameOf).join(', ')})]:[]),
    B(L('Terminalde devam et','Continue in terminal'),()=>api('resume',ref(s)).then(()=>toast(L('Terminal açılıyor.','Opening the terminal.')),e=>toast(say(e),8000)),{disabled:lk}),
    B(L('Yeniden adlandır','Rename'),()=>rename(sess(p)),{disabled:lk}),
    B(L('Klasör','Folder')+': '+(folderOf(s.id)?.name||L('yok','none')),()=>moveTo([s.id])),B(L('Eşleştir','Link'),()=>pairs(s)),
    B(L('Metni kopyala','Copy text'),()=>copy('# '+title(sess(p))+'\n\n'+sess(p).msgs.filter(m=>m.t).map(m=>`**${WHO(m)[m.r]}** (${day(m.ts)})\n\n${m.t}`).join('\n\n---\n\n'),L('Konuşma Markdown olarak kopyalandı.','Copied the conversation as Markdown.'))),
    B(L('Dosyayı göster','Show file'),()=>api('reveal',ref(s)).catch(e=>toast(say(e))),{disabled:!!s.draft}),B(L('Sil','Delete'),()=>ask([sess(p)]),{className:'del',disabled:lk}),
    ...(placed().length>1&&!big?[B(L('Sola taşı','Move left'),()=>move(p.id,'left')),B(L('Sağa taşı','Move right'),()=>move(p.id,'right')),B(L('Yukarı taşı','Move up'),()=>move(p.id,'top')),B(L('Aşağı taşı','Move down'),()=>move(p.id,'bottom'))]:[]));
}
// Redraws a pane only where something changed, so that reading in one is not disturbed by work in another.
function fresh(p,open){
  if(p.fid&&!foldr(p)||p.sid&&!sess(p))return;
  headOf(p);const s=p.sid&&sess(p),sig=JSON.stringify(s?[s.key,s.sig,notes.get(s.id),tr]:p.fid?[foldr(p),H.limit,set.start,tr,[...S.values()].filter(s=>info(s.id).folder===p.fid).map(s=>[s.key,title(s),info(s.id)])]:[tr]);
  if(s)composer(p);if(open||p.sig!==sig||s&&p.chat!==chats.get(s.id)){if(!open&&p.fid&&/^(INPUT|SELECT)$/.test(document.activeElement.tagName)&&p.msgs.contains(document.activeElement)){p.sig='';return}p.sig=sig;read(p,open)}
}
function read(p,open){
  const s=p.sid&&sess(p),box=p.msgs;
  if(!s){const t=box.scrollTop;box.replaceChildren(p.fid?folderPage(foldr(p)):p.id==='home'?home():blank());box.scrollTop=open?0:t;if(p.fid)feed(p);return}
  const c=chats.get(s.id),keep=box.scrollTop;p.chat=c;
  // While a turn runs, its own box shows it; what the file already holds of it is left out.
  const all=c?s.msgs.filter(m=>!m.ts||m.ts<c.ts):s.msgs,q=Q(),hits=q?all.filter(m=>fold(m.t).includes(q)):[],f=!!(q&&p.only&&hits.length&&!c),A=f?hits:all,from=Math.max(0,A.length-p.shown),out=[];p.hits=f;
  if(hits.length)out.push(el('p',{className:'row small'},L(`${hits.length} mesaj eşleşiyor.`,`${hits.length} messages match.`),B(p.only?L('Tüm konuşmayı göster','Show the whole conversation'):L('Yalnız eşleşenleri göster','Show matches only'),()=>{p.only=!p.only;read(p)})));
  if(from)out.push(el('p',{},B(L(`Önceki ${Math.min(from,100)} mesajı göster`,`Show ${Math.min(from,100)} earlier messages`),()=>{const h=box.scrollHeight-box.scrollTop;p.shown+=100;read(p);box.scrollTop=box.scrollHeight-h})));
  for(const m of A.slice(from)){
    if(m.r==='s'||m.r==='c'){out.push(el('details',{className:'m',open:f||m.r==='c'},el('summary',{textContent:m.r==='s'?L('Bağlam özeti (otomatik)','Context summary (automatic)'):WHO().c}),m.r==='s'?md(m.t):el('pre',{textContent:m.t})));continue}
    if(m.r==='p'){out.push(fromPeer(m));continue}
    out.push(el('article',{className:'m '+m.r},head(m.r,m.ts,m.k&&tools(m.k)?' · '+tools(m.k):''),m.t?(m.r==='u'?plain(m.t):md(m.t)):null));
  }
  if(!all.length&&!c)out.push(el('p',{className:'empty',textContent:s.draft?L('İlk mesajını yaz. Claude şu klasörde çalışacak: ','Write your first message. Claude will work in: ')+s.cwd:L('Bu oturumda hiç mesaj yok.','This session has no messages.')}));
  if(c)out.push(c.box);
  if(notes.has(s.id))out.push(el('p',{className:'err',textContent:notes.get(s.id)}));
  box.replaceChildren(...out);box.scrollTop=open?(f?0:box.scrollHeight):keep;mark();
}

// ---- chat ----
function composer(p){
  const s=sess(p);if(!s)return;const c=chats.get(s.id),busy=!!c,lv=live.has(s.id),m=info(s.id).mode,sig=[m,inherit(s.id),busy,tr].join('|');p.box.hidden=lv;
  p.lock.textContent=lv?L('Bu oturum şu an bir terminalde açık. Orada kapatınca buradan yazabilirsin.','This session is open in a terminal. Once it is closed there, you can write here.'):'';
  p.txt.placeholder=L('Bu oturuma mesaj yaz','Write a message to this session');p.txt.setAttribute('aria-label',p.txt.placeholder);p.hint.textContent=L('Enter gönderir, Shift+Enter satır ekler','Enter sends, Shift+Enter adds a line');p.send.textContent=L('Gönder','Send');p.stop.textContent=L('Durdur','Stop');
  p.txt.disabled=busy||!!p.sending;p.send.disabled=!!p.sending;p.send.hidden=busy;p.stop.hidden=!busy;
  if(p.ms!==sig){p.ms=sig;const e=modeSelect(m,inherit(s.id),v=>link({do:'chat-set',sid:s.id,mode:v}));e.disabled=busy;p.mode.replaceChildren(e)}
}
const near=p=>p.msgs.scrollHeight-p.msgs.scrollTop-p.msgs.clientHeight<120;
const fromPeer=m=>el('article',{className:'m p'},el('header',{},el('b',{textContent:m.from}),' '+(m.kind==='reply'?L('cevap verdi','answered'):L('bu sohbetten istedi','asked this chat'))+(m.ts?' · '+day(m.ts):'')),md(m.t));
async function send(p){
  const s=sess(p),text=p.txt.value.trim();if(!s||!text||p.sending||chats.has(s.id))return;
  allowNotes();p.sending=true;composer(p);notes.delete(s.id);
  const free=()=>{if(p.sending){p.sending=false;composer(p)}}; // normally the start of the turn does this
  try{await api('chat',{...ref(s),text});drafts.delete(s.id);p.txt.value='';p.only=false;setTimeout(free,5000)}
  catch(e){free();notes.set(s.id,say(e));if(/^(LIVE|NOFILE)$/.test(e.message))rescan();fresh(p,true)}
}

// ---- telling the user ----
const allowNotes=()=>{if(set.notify&&'Notification'in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})};
let audio;function beep(){
  try{audio||=new AudioContext();audio.resume();const t=audio.currentTime+.02;for(const [i,f] of [[0,660],[1,880]]){const o=audio.createOscillator(),g=audio.createGain(),a=t+i*.16;o.frequency.value=f;g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(.12,a+.02);g.gain.exponentialRampToValueAtTime(.001,a+.3);o.connect(g).connect(audio.destination);o.start(a);o.stop(a+.32)}}catch{}
}
function tell(id,what){
  if(set.sound)beep();if(!set.notify)return;const open=()=>{window.focus();$('toast').hidden=true;openPane('c:'+id,{beside:true})};
  if('Notification'in window&&Notification.permission==='granted'){try{const n=new Notification(nameOf(id),{body:what,tag:id,icon:'/icon.png',silent:true});n.onclick=()=>{n.close();open()};return}catch{}}
  toast(el('span',{textContent:nameOf(id)+': '+what}),20000,B(L('Göster','Show'),open));$('toast').dataset.chat=id;
}
const rescan=async()=>{while(scanning)await scanning;await scan()};
const stick=(c,f)=>{const p=P.get('c:'+c.sid),n=p&&near(p);f();if(n)p.msgs.scrollTop=p.msgs.scrollHeight};
const paint=c=>{c.raf=0;if(c.part)stick(c,()=>{const e=md(c.raw);c.part.replaceWith(e);c.part=e})};
// One event of a running turn. Turns that another chat started arrive the same way as the user's own.
function turn(m,replay){
  const id=m.sid,p=P.get('c:'+id);let c=chats.get(id);const upd=()=>{draw();if(p)headOf(p);if(mini.includes('c:'+id))layout()};
  if(m.t==='start'){
    const body=el('div'),tl=el('div',{className:'tools',textContent:L('Claude düşünüyor…','Claude is thinking…')});
    c={sid:id,body,tl,raw:'',part:null,raf:0,used:{},asks:new Map(),auto:!!m.items,ts:m.ts};
    c.box=el('div',{},...(m.items?m.items.map(x=>fromPeer({from:x.from,kind:x.kind,t:x.text,ts:m.ts})):[el('article',{className:'m u'},head('u',m.ts),plain(m.text))]),el('article',{className:'m a'},head('a',m.ts),body,tl));
    chats.set(id,c);unread.delete(id);const s=byId(id);if(s)sel.delete(s.key);notes.delete(id);upd();flow();if(p){p.sending=false;fresh(p,true)}return;
  }
  if(!c)return;
  if(m.t==='p'){if(c.raf){cancelAnimationFrame(c.raf);paint(c)}c.raw='';if(!Object.keys(c.used).length)c.tl.textContent='';c.part=el('div',{className:'t'});c.body.append(c.part)}
  else if(m.t==='d'){c.raw+=m.x;c.raf||=requestAnimationFrame(()=>paint(c))}
  else if(m.t==='tool'){c.used[m.name]=(c.used[m.name]||0)+1;stick(c,()=>c.tl.textContent=L('Çalışıyor: ','Working: ')+tools(c.used))}
  else if(m.t==='ask'){const e=question({id},m);e.tool=m.tool;c.asks.set(m.rid,e);stick(c,()=>c.box.append(e));upd();if(!replay&&!watching(id))tell(id,m.tool==='AskUserQuestion'?L('Claude sana bir soru soruyor.','Claude has a question for you.'):L('Claude senden izin bekliyor.','Claude is waiting for your permission.'));else if(p)e.querySelector('button.main')?.scrollIntoView({block:'nearest'})}
  else if(m.t==='noauto')c.box.append(el('p',{className:'small',textContent:L('Auto bu hesapta ya da modelde kullanılamıyor. Bu yüzden Claude her işlemde sana sorar.','Auto is not available for this account or model, so Claude asks you about every action.')}))
  else if(m.t==='unask'){if($('toast').dataset.chat===id)$('toast').hidden=true;const e=c.asks.get(m.rid);c.asks.delete(m.rid);if(m.allow===undefined)e?.remove();else e?.replaceChildren(el('div',{className:'small',textContent:(m.allow?L('İzin verildi: ','Allowed: '):L('Reddedildi: ','Denied: '))+(e.tool==='AskUserQuestion'?L('soru','question'):e.tool)}));upd()}
  else if(m.t==='done'){
    c.over=true;c.tl.textContent=tools(c.used);if(!watching(id))unread.add(id);upd();flow();
    if(c.raf){cancelAnimationFrame(c.raf);paint(c)}
    const er=m.err?say(m.err):m.stopped?L('Cevap durduruldu.','The reply was stopped.'):'';if(er)notes.set(id,er);
    rescan().then(()=>{if(chats.get(id)!==c)return;const p=P.get('c:'+id),n=p&&near(p);chats.delete(id);upd();flow();if(p){fresh(p,n);if(!c.auto&&act===p.id&&document.activeElement===document.body)p.txt.focus()}});
  }
}
let first=true;
function events(){
  const es=new EventSource('/events?t='+encodeURIComponent(TOKEN));
  es.onmessage=e=>{
    const m=JSON.parse(e.data);
    if(m.t==='hello'){chats.clear();for(const r of m.runs)for(const x of r.log)turn({sid:r.sid,...x},true);hub(m.state);if(!first)rescan();first=false}
    else if(m.t==='hub')hub(m.state);
    else if(m.t==='live'){const n=new Set(m.ids),gone=[...live].some(x=>!n.has(x));live=n;if($('app').hidden)return;if(gone)rescan();else{draw();for(const p of P.values())fresh(p)}}
    else turn(m);
  };
}

// ---- folders and links ----
function hub(h){
  const k=()=>JSON.stringify([H.folders,H.chats,H.pairs,H.waiting.map(w=>w.to),H.limit],(n,v)=>n==='seen'?undefined:v),was=k();H=h;if($('app').hidden)return;
  flow();if(was!==k()){prune();draw();for(const p of P.values())fresh(p)}else attention();
  for(const p of P.values())if(p.fid)feed(p);
}
const WHY={terminal:['terminalde açık, kapanınca iletilecek','open in a terminal, sent once it is closed'],busy:['sohbet meşgul, sırada','the chat is busy, in line'],folder:['aynı klasördeki işin bitmesini bekliyor','waits for work in the same project folder'],others:['diğer cevapları bekliyor','waits for the other answers'],limit:['sınır nedeniyle durdu','stopped at the limit'],gone:['sohbet bulunamadı','the chat was not found']};
function flow(){
  const w=H.waiting.filter(x=>x.why!=='limit'),n=[...chats.values()].filter(c=>c.auto&&!c.over).length,out=[];
  for(const p of H.paused)out.push(el('p',{textContent:L(`${p.n} otomatik mesajdan sonra durdu. ${p.left} mesaj bekliyor.`,`Stopped after ${p.n} automatic messages. ${p.left} waiting.`)}),el('div',{className:'row'},B(L(`${H.limit} mesaj daha`,`${H.limit} more`),()=>api('more',{id:p.id}),{className:'main'}),B(L('Bitir','End it'),()=>api('drop',{id:p.id}))));
  if(n||w.length)out.push(el('p',{textContent:[n?L(`${n} sohbet diğerleri için çalışıyor.`,`${n} working for other chats.`):'',...w.slice(0,3).map(x=>`${nameOf(x.from)} → ${nameOf(x.to)}${x.why?': '+L(...WHY[x.why]):''}`)].filter(Boolean).join('\n')}),el('div',{className:'row'},B(L('Hepsini durdur','Stop all'),()=>api('stopall').catch(e=>toast(say(e))),{className:'del'})));
  $('flow').hidden=!out.length;$('flow').replaceChildren(...out);
}
const tick=(t,v,f,d)=>{const c=el('input',{type:'checkbox',checked:v,onchange:()=>f(c.checked)});return el('label',{className:'opt'},c,el('span',{},t,d?el('div',{className:'small',textContent:d}):null))};
const REP=()=>[['done',L('İş bitince haber verir','Reports when work is done')],['asked',L('Yalnız sorulunca','Only when asked')],['never',L('Haber vermez','Does not report')]];
function member(s){
  const i=info(s.id),role=el('input',{className:'fld',value:i.role,maxLength:300,placeholder:L('Rolü (örnek: kaynakları tarar, özet çıkarır)','Its role (example: searches sources and sums them up)'),onchange:()=>link({do:'chat-set',sid:s.id,role:role.value})});role.setAttribute('aria-label',L('Rol: ','Role: ')+title(s));
  const rep=el('select',{className:'fld',onchange:()=>link({do:'chat-set',sid:s.id,report:rep.value})},...REP().map(([v,t])=>el('option',{value:v,textContent:t})));rep.value=i.report;rep.setAttribute('aria-label',L('Haber verme: ','Reporting: ')+title(s));
  const mo=modeSelect(i.mode,inherit(s.id),v=>link({do:'chat-set',sid:s.id,mode:v}),L('İzinler: ','Permissions: ')+title(s));
  return[role,rep,mo];
}
function folderPage(f){
  const m=[...S.values()].filter(s=>info(s.id).folder===f.id).sort((a,b)=>b.at-a.at);
  const col=el('input',{type:'color',className:'fcol',value:f.color,onchange:()=>link({do:'folder-set',id:f.id,color:col.value})});col.setAttribute('aria-label',L('Klasör rengi','Folder colour'));
  const lim=el('input',{type:'number',min:1,max:100,value:H.limit,className:'fld lim1',onchange:()=>link({do:'limit',n:lim.value})});
  return el('div',{className:'folder'},
    el('div',{className:'row'},B(L('Adını değiştir','Rename'),()=>input(L('Klasörün adı','Folder name'),f.name,name=>link({do:'folder-set',id:f.id,name}))),col,
      B(L('Klasörü kaldır','Remove folder'),()=>dialog(L('Klasör kaldırılsın mı?','Remove this folder?'),[el('p',{textContent:L('Yalnız klasör kalkar. İçindeki oturumlar silinmez, "Klasörsüz" altına geçer.','Only the folder goes. Its sessions are not deleted; they move to "No folder".')})],[B(L('Klasörü kaldır','Remove folder'),()=>{$('dlg').close();link({do:'folder-del',id:f.id})},{className:'del'})]),{className:'del'})),
    el('div',{className:'set'},el('b',{textContent:L('Klasörün izni','Folder permission')}),modeSelect(f.mode,`${L('Genel ayar','General setting')}: ${modeName(set.start)}`,v=>link({do:'folder-set',id:f.id,mode:v}),L('Klasörün izni','Folder permission')),el('div',{className:'small',textContent:L('Klasördeki sohbetler bununla çalışır. Kendi izni seçilmiş sohbet kendi seçimini kullanır.','Chats in the folder work with this. A chat with its own choice keeps it.')})),
    tick(L('Bu klasördeki sohbetler birbiriyle konuşabilsin','Chats in this folder can talk to each other'),f.talk,v=>link({do:'folder-set',id:f.id,talk:v})),
    tick(L('Aynı proje klasöründe aynı anda çalışabilsinler','They may work in the same project folder at the same time'),f.parallel,v=>link({do:'folder-set',id:f.id,parallel:v}),L('Araştırma gibi dosya değiştirmeyen işler için uygundur. Kapalıyken sırayla çalışırlar, birbirinin dosyasını ezmezler.','Fine for work that changes no files, such as research. When off, they take turns and do not overwrite each other\'s files.')),
    el('label',{className:'opt lim'},el('span',{textContent:L('Bir işte en fazla otomatik mesaj (bütün klasörler için)','Most automatic messages in one job (for all folders)')}),lim),
    el('h3',{textContent:L('Sohbetler','Chats')}),
    ...(m.length?m.map(s=>el('div',{className:'mem'},B(title(s),()=>openPane('c:'+s.id,{beside:true}),{className:'lnk'}),...member(s))):[el('p',{className:'small',textContent:L('Klasör boş. Listeden bir oturumu klasörün üstüne sürükle ya da oturumları seçip Klasöre taşı\'ya bas.','The folder is empty. Drag a session onto it in the list, or select sessions and press Move to folder.')})]),
    el('h3',{textContent:L('Yazışma akışı','Messages')}),el('div',{className:'feed'}));
}
function feed(p){
  const box=p.msgs.querySelector('.feed'),A=H.feed.filter(e=>[e.from,e.to].some(x=>x&&info(x).folder===p.fid)).slice(-80).reverse(),sig=A.length+':'+A[0]?.ts;if(!box||box.dataset.k===sig)return;box.dataset.k=sig;
  box.replaceChildren(...(A.length?A.map(e=>el('details',{className:'fe'},el('summary',{},el('b',{textContent:nameOf(e.from)}),e.kind==='note'?L(' not bıraktı: ',' left a note: '):e.kind==='error'?L(' çalıştırılamadı: ',' could not run: '):' → '+nameOf(e.to)+(e.kind==='reply'?L(' (cevap): ',' (answer): '):': '),e.kind==='error'?say(e.text):e.text.slice(0,140)+(e.text.length>140?'…':''),el('span',{className:'small',textContent:' '+day(e.ts)})),md(e.text))):[el('p',{className:'small',textContent:L('Henüz yazışma yok. Klasördeki bir sohbete iş ver; gerekince diğerlerine buradan ulaşır.','No messages yet. Give one of the chats a job; it contacts the others when it needs them.')})]));
}
function input(h,v,f,...more){
  const i=el('input',{id:'nm',value:v,maxLength:60});i.setAttribute('aria-label',h);const go=()=>{const x=i.value.trim();if(!x)return toast(L(...ERR.BADNAME));$('dlg').close();f(x)};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};dialog(h,[i,...more],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
function newFolder(ids){
  const m=modeSelect(null,`${L('Genel ayar','General setting')}: ${modeName(set.start)}`,()=>{},L('Bu klasör hangi izinle çalışsın?','Which permission should this folder use?'));
  input(L('Yeni klasör','New folder'),'',name=>link({do:'folder-new',name,ids,mode:m.value||null,color:COLORS[(H.folders.length+1)%COLORS.length][0]}).then(()=>{sel.clear();draw()}),
    el('div',{className:'set nf'},el('b',{textContent:L('Bu klasör hangi izinle çalışsın?','Which permission should this folder use?')}),m,el('div',{className:'small',textContent:L('Sonra klasör sayfasından değiştirebilirsin.','You can change it later on the folder page.')})));
}
// A chat that does not exist yet: Claude Code creates its file with the first message.
function newChat(){
  const recent=[...new Set([...S.values()].sort((a,b)=>b.at-a.at).map(s=>s.cwd).filter(Boolean))].slice(0,12);
  const path=el('input',{id:'cw',className:'fld',value:recent[0]||'',spellcheck:false,onkeydown(e){if(e.key==='Enter'){e.preventDefault();show(path.value)}}}),box=el('div',{className:'dirs'}),er=el('p',{className:'small',hidden:true});er.setAttribute('role','alert');path.setAttribute('aria-label',L('Proje klasörü','Project folder'));
  const last=el('select',{className:'fld',onchange(){if(last.value)show(last.value)}},el('option',{value:'',textContent:L('Son kullanılan klasörler','Recent folders')}),...recent.map(r=>el('option',{value:r,textContent:r})));last.setAttribute('aria-label',L('Son kullanılan klasörler','Recent folders'));
  const show=p=>api('dirs',{path:p},m=>{path.value=m.path;er.hidden=true;box.replaceChildren(...(m.up?[B('↑ '+L('Üst klasör','Parent folder'),()=>show(m.up))]:[]),...m.dirs.map(d=>B(d.name,()=>show(d.path))))}).then(()=>true,e=>{er.textContent=say(e);er.hidden=false;return false});
  const fo=el('select',{className:'fld'},el('option',{value:'',textContent:L('Klasörsüz','No folder')}),...H.folders.map(f=>el('option',{value:f.id,textContent:f.name}))),pre=foldr(P.get(act)||{});fo.value=pre?.id||'';fo.setAttribute('aria-label',L('Uygulamadaki klasör','Folder in the app'));
  const mb2=el('span'),base=()=>{const f=H.folders.find(x=>x.id===fo.value);return f?.mode?`${L('Klasörün ayarı','Folder setting')}: ${modeName(f.mode)}`:`${L('Genel ayar','General setting')}: ${modeName(set.start)}`};let mo;fo.onchange=()=>{mo=modeSelect(mo?.value,base(),()=>{});mb2.replaceChildren(mo)};fo.onchange();
  dialog(L('Yeni sohbet','New chat'),[el('div',{className:'set'},el('b',{textContent:L('Claude hangi klasörde çalışsın?','Which folder should Claude work in?')}),...(recent.length>1?[last]:[]),path,er,box),
    el('div',{className:'set'},el('b',{textContent:L('Uygulamadaki klasör','Folder in the app')}),fo),el('div',{className:'set'},el('b',{textContent:L('İzinler','Permissions')}),mb2)],
    [B(L('Sohbeti aç','Open chat'),async()=>{
      if(!await show(path.value))return;const id=crypto.randomUUID(),key='new/'+id;$('dlg').close();
      S.set(key,{key,id,proj:'',sig:'',size:0,first:0,cwd:path.value,msgs:[],name:'',n:0,at:Date.now(),f:'',draft:true});
      if(fo.value)await link({do:'move',ids:[id],folder:fo.value});if(mo.value)await link({do:'chat-set',sid:id,mode:mo.value});
      openPane('c:'+id,{beside:true});draw();
    },{className:'main'})]);
  show(path.value);path.focus();
}
function moveTo(ids){
  const go=f=>{$('dlg').close();link({do:'move',ids,folder:f}).then(()=>{sel.clear();draw()})};
  dialog(L('Klasöre taşı','Move to folder'),[el('div',{className:'pick'},...H.folders.map(f=>B(f.name,()=>go(f.id))),B(L('Klasörden çıkar','Take out of the folder'),()=>go(null)))],[B(L('Yeni klasör','New folder'),()=>newFolder(ids),{className:'main'})]);
}
function pairs(s){
  const mine=H.pairs.filter(p=>p.includes(s.id)).map(p=>p.find(x=>x!==s.id)).filter(byId),rest=[...S.values()].filter(x=>x.id!==s.id&&!mine.includes(x.id)).sort((a,b)=>b.at-a.at);
  const pickr=el('select',{id:'pr',className:'fld'},...rest.map(x=>el('option',{value:x.id,textContent:title(x)+(folderOf(x.id)?` (${folderOf(x.id).name})`:'')})));pickr.setAttribute('aria-label',L('Eşleştirilecek sohbet','Chat to link'));
  const set=(b,on)=>link({do:'pair',a:s.id,b,on}).then(()=>setTimeout(()=>{if($('dlg').open)pairs(s)},80));
  dialog(L('Sohbetleri eşleştir','Link chats'),[el('p',{className:'small',textContent:L('Eşleşen iki sohbet, klasörleri farklı olsa da birbirine mesaj ve not gönderebilir.','Two linked chats can send each other messages and notes, even from different folders.')}),
    ...mine.map(id=>el('div',{className:'row'},el('span',{className:'grow',textContent:nameOf(id)}),B(L('Ayır','Unlink'),()=>set(id,false)))),
    el('div',{className:'row pr'},pickr,B(L('Eşleştir','Link'),()=>pickr.value&&set(pickr.value,true),{className:'main',disabled:!rest.length})),
    el('div',{className:'set'},el('b',{textContent:L('Bu sohbet','This chat')}),...member(s))],[],L('Kapat','Close'));
}
function question(s,m){
  const i=m.input||{},done=async p=>{for(const b of e.querySelectorAll('button,input'))b.disabled=true;try{await api('answer',{id:s.id,rid:m.rid,...p})}catch(x){toast(say(x))}};
  const e=el('div',{className:'ask'});e.setAttribute('role','group');
  if(m.tool==='AskUserQuestion'&&Array.isArray(i.questions)){
    const fs=i.questions.map((q,n)=>{
      const o=(q.options||[]).map(x=>el('label',{},el('input',{type:q.multiSelect?'checkbox':'radio',name:m.rid+n,value:x.label}),el('span',{},el('b',{textContent:x.label}),x.description?el('div',{className:'small',textContent:x.description}):null)));
      const other=el('input',{className:'fld',placeholder:L('Başka bir cevap yaz','Write another answer')});
      return{q:q.question,f:el('fieldset',{},el('legend',{textContent:q.question}),...o,other),get:()=>[...o.map(l=>l.querySelector('input')).filter(x=>x.checked).map(x=>x.value),other.value.trim()].filter(Boolean).join(', ')}});
    e.append(el('h3',{textContent:L('Claude soruyor','Claude asks')}),...fs.map(x=>x.f),el('div',{className:'row'},
      B(L('Cevapla','Answer'),()=>{const a=Object.fromEntries(fs.map(x=>[x.q,x.get()]));if(Object.values(a).some(v=>!v))return toast(L('Her soruya bir cevap ver.','Answer every question.'));done({allow:true,answers:a})},{className:'main'}),
      B(L('Cevaplamadan geç','Skip'),()=>done({allow:false,message:'The user skipped this question.'}))));
    return e;
  }
  const plan=m.tool==='ExitPlanMode',T={Bash:['bir komut çalıştırmak istiyor','wants to run a command'],PowerShell:['bir komut çalıştırmak istiyor','wants to run a command'],Write:['bir dosya yazmak istiyor','wants to write a file'],Edit:['bir dosyayı değiştirmek istiyor','wants to change a file'],WebFetch:['bir web sayfası açmak istiyor','wants to open a web page']}[m.tool];
  const d=plan?null:i.command!=null?i.command:m.tool==='Edit'?`${i.file_path}\n\n- ${String(i.old_string).split('\n').join('\n- ')}\n+ ${String(i.new_string).split('\n').join('\n+ ')}`:m.tool==='Write'?`${i.file_path}\n\n${i.content}`:JSON.stringify(i,null,2);
  const pre=el('pre',{tabIndex:0});pre.textContent=d;
  e.append(el('h3',{textContent:'Claude '+(plan?L('planını onayına sunuyor','asks you to approve its plan'):T?L(...T):L(`"${m.tool}" aracını kullanmak istiyor`,`wants to use the tool "${m.tool}"`))}),
    ...(i.description?[el('p',{className:'small',textContent:i.description})]:[]),plan?md(String(i.plan||'')):pre,
    el('div',{className:'row'},B(L('İzin ver','Allow'),()=>done({allow:true}),{className:'main'}),...(m.edit?[B(L('Bu iş bitene kadar dosya düzenlemelerini sorma','Do not ask for file edits until this job ends'),()=>done({allow:true,grant:true}))]:[]),B(L('Reddet','Deny'),()=>done({allow:false}),{className:'del'})));
  return e;
}

// ---- dialogs ----
const dialog=(h,c,btns,no=L('Vazgeç','Cancel'))=>{const d=$('dlg');d.replaceChildren(el('h2',{textContent:h}),...c,el('div',{className:'row end'},B(no,()=>d.close()),...btns));if(!d.open)d.showModal()};
function rename(s){
  const i=el('input',{id:'nm',value:s.name,maxLength:120});i.setAttribute('aria-label',L('Yeni ad','New name'));
  const go=async()=>{const name=i.value.replace(/\s+/g,' ').trim();$('dlg').close();if(!name||name===s.name)return;
    try{await api('rename',{...ref(s),name});await scan();toast(L('Yeni ad kaydedildi.','New name saved.'))}catch(e){toast(say(e),8000)}};
  i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}};
  dialog(L('Yeniden adlandır','Rename'),[i],[B(L('Kaydet','Save'),go,{className:'main'})]);i.select();
}
function ask(A){
  dialog(A.length>1?L(`${A.length} oturum silinsin mi?`,`Delete ${A.length} sessions?`):L('Bu oturum silinsin mi?','Delete this session?'),
    [el('ul',{},...A.map(s=>el('li',{textContent:`${title(s)} (${day(s.at)}, ${mb(s.size)})`}))),el('p',{className:'small',textContent:L('Konuşma dosyası, ona ait klasör, dosya geçmişi ve oturuma yüklenen dosyalar Geri Dönüşüm Kutusu\'na gider; oradan geri alabilirsin.','The conversation file, its folder, its file history and the files uploaded to it go to the Recycle Bin, where you can restore them.')})],
    [B(L('Geri Dönüşüm Kutusu\'na taşı','Move to the Recycle Bin'),()=>{$('dlg').close();trash(A)},{className:'del'})]);
}
async function trash(A){
  let ok=0;const er=[];
  for(const [i,s] of A.entries()){toast(`${L('Siliniyor','Deleting')}: ${i+1} / ${A.length}`,6e5);try{await api('trash',ref(s));ok++;sel.delete(s.key)}catch(e){er.push(`${title(s)}: ${say(e)}`)}}
  await scan();
  toast((ok?L(`${ok} oturum Geri Dönüşüm Kutusu'na taşındı. `,`Moved ${ok} ${ok>1?'sessions':'session'} to the Recycle Bin. `):'')+(er.length?L('Silinemeyen: ','Not deleted: ')+er.join('; '):''),er.length?12000:5000);
}
const COLORS=[['#5f7688','Çelik','Steel'],['#2f6fd6','Mavi','Blue'],['#0f8a8a','Turkuaz','Teal'],['#4b8b3b','Yeşil','Green'],['#c98a12','Hardal','Mustard'],['#d2603a','Kiremit','Brick'],['#c2477f','Gül','Rose'],['#7a57c2','Mor','Purple']];
let sv;const save=()=>{R.dataset.theme=set.theme;R.style.setProperty('--c',set.color);clearTimeout(sv);sv=setTimeout(()=>api('settings',set).catch(e=>toast(L('Ayar kaydedilemedi: ','Could not save the setting: ')+say(e))),200)};
function prefs(){
  const seg=(k,o)=>el('div',{className:'row seg'},...o.map(([v,t])=>press(B(t,()=>{set[k]=v;save();if(k==='lang'){setLang();texts();draw();layout();for(const p of P.values())fresh(p);flow()}prefs()},{id:k+'-'+v}),set[k]===v)));
  const cus=el('input',{type:'color',id:'cus',value:set.color,oninput(){set.color=cus.value;save();for(const b of document.querySelectorAll('.sw'))press(b,false)}});cus.setAttribute('aria-label',L('Başka renk seç','Pick another colour'));
  const f=document.activeElement?.id;
  dialog(L('Ayarlar','Settings'),[
    el('div',{className:'set'},el('b',{textContent:L('Tema','Theme')}),seg('theme',[['system',L('Sistem','System')],['light',L('Açık','Light')],['dark',L('Koyu','Dark')]])),
    el('div',{className:'set'},el('b',{textContent:L('Renk','Colour')}),el('div',{className:'row'},...COLORS.map(([v,t,e])=>{const b=press(B('',()=>{set.color=v;save();prefs()},{className:'sw',id:'c-'+v.slice(1),title:L(t,e)}),set.color===v);b.setAttribute('aria-label',L(t,e));b.style.background=v;return b}),cus)),
    el('div',{className:'set'},el('b',{textContent:L('Dil','Language')}),seg('lang',[['auto',L('Otomatik','Automatic')],['tr','Türkçe'],['en','English']])),
    el('div',{className:'set'},el('b',{textContent:L('Yeni sohbet nasıl başlasın?','How should a new chat start?')}),modeSelect(set.start,null,v=>{set.start=v;save();for(const p of P.values())fresh(p)},L('Yeni sohbet nasıl başlasın?','How should a new chat start?')),
      el('div',{className:'small',textContent:L('Kendi izni ya da klasör izni seçilmemiş bütün sohbetler bununla çalışır. Auto: Claude sıradan işleri sormadan yapar, riskli gördüğünü durdurur ya da sana sorar.','Every chat without a permission of its own or of its folder works with this. Auto: Claude does routine work without asking, and stops or asks you when something looks risky.')})),
    el('div',{className:'set'},el('b',{textContent:L('Claude izin isteyince','When Claude needs your permission')}),tick(L('Ses çal','Play a sound'),set.sound,v=>{set.sound=v;save();if(v)beep()}),tick(L('Bildirim göster','Show a notification'),set.notify,v=>{set.notify=v;save();if(v)allowNotes()},'Notification'in window&&Notification.permission==='denied'?L('Tarayıcı bildirimleri engelli, o yüzden uyarı yalnız bu pencerede görünür.','Browser notifications are blocked, so the notice only appears in this window.'):'')),
    about()],[],L('Kapat','Close'));
  if(f&&$(f))$(f).focus();
}

function about(){
  const out=el('div',{className:'small up'});out.setAttribute('role','status');const git=()=>B(L('GitHub\'da aç','Open on GitHub'),()=>api('github').catch(e=>toast(say(e))));
  const b=B(L('Güncellemeyi denetle','Check for updates'),async()=>{b.disabled=true;out.textContent=L('Bakılıyor…','Checking…');
    try{await api('update',{},m=>out.replaceChildren(m.newer?L(`Yeni sürüm var: ${m.latest}. GitHub\'dan indirip kurulumu yeniden çalıştır. `,`A new version is out: ${m.latest}. Download it from GitHub and run the installer again. `):L('En güncel sürümü kullanıyorsun. ','You have the latest version. '),git()))}catch(e){out.textContent=say(e)}b.disabled=false},{id:'upd'});
  return el('div',{className:'set about'},el('b',{textContent:L('Hakkında','About')}),el('div',{className:'small',textContent:`${L('Oturum Yöneticisi','Session Manager')} ${BOOT.version} · ${L('MIT lisansı, açık kaynak','MIT licence, open source')} · ${L('Anthropic\'in resmi ürünü değildir','Not an official Anthropic product')}`}),
    el('div',{className:'row'},b),out,
    el('details',{},el('summary',{textContent:L('Nasıl çalışır?','How does it work?')}),el('ul',{className:'small'},...[
      L('Claude Code\'un bu bilgisayara kaydettiği konuşmaları okur ve listeler. Hiçbirini başka bir yere yüklemez.','It reads and lists the conversations that Claude Code saved on this computer. It uploads none of them.'),
      L('Mesaj gönderdiğinde arka planda kendi Claude Code\'unu çalıştırır; hesabın ve planın aynen kullanılır.','When you send a message, it runs your own Claude Code in the background, with your account and plan.'),
      L('Yalnız bu bilgisayardan erişilir. Pencereyi kapatınca birkaç saniye içinde arka planı da kapanır ve süren işler durur.','It can only be reached from this computer. A few seconds after you close the window, its background part closes too, and running work stops.'),
      L('Klasörler ve bağlantılar uygulamanın kendi ayarlarında durur. Dosyalarının yeri değişmez.','Folders and links are kept in the app\'s own settings. Your files stay where they are.')].map(t=>el('li',{textContent:t})))));
}

// ---- start ----
function texts(){
  $('st').textContent=L('Oturum Yöneticisi','Session Manager');
  $('home').textContent=L('Oturumlar','Sessions');$('home').title=L('Ana sayfa','Home');$('newc').textContent=L('Yeni sohbet','New chat');$('bno').textContent=L('Vazgeç','Cancel');$('alltxt').textContent=L('Hepsini seç','Select all');$('fold').replaceChildren(icon('fold'));$('fold').title=L('Listeyi daralt','Hide the list');$('fold').setAttribute('aria-label',$('fold').title);$('sgut').setAttribute('aria-label',L('Liste genişliği','List width'));sideBar();$('ref').textContent=L('Yenile','Refresh');$('cfg').textContent=L('Ayarlar','Settings');$('go').textContent=L('Tekrar dene','Try again');$('bdel').textContent=L('Sil','Delete');$('bmove').textContent=L('Klasöre taşı','Move to folder');$('newf').textContent=L('Yeni klasör','New folder');
  $('q').placeholder=L('Başlıkta ve konuşmalarda ara','Search titles and conversations');$('q').setAttribute('aria-label',$('q').placeholder);
  const opt=(id,o,v)=>{$(id).replaceChildren(...o.map(([k,t])=>el('option',{value:k,textContent:t})));$(id).value=v};
  opt('sort',[['last',L('Son kullanılan önce','Last used first')],['old',L('En eski önce','Oldest first')],['size',L('En çok yer kaplayan','Largest first')],['n',L('En uzun konuşma','Longest conversation')],['title',L('Ada göre','By name')]],$('sort').value||'last');$('sort').setAttribute('aria-label',L('Sıralama','Sort'));
}
texts();
$('go').onclick=$('ref').onclick=scan;$('cfg').onclick=prefs;
$('home').onclick=()=>openPane('home');$('newc').onclick=newChat;
$('fold').onclick=()=>{closed=true;sideBar();$('unfold').focus()};
{const g=$('sgut'),to=w=>{side=Math.round(Math.min(640,innerWidth-340,Math.max(250,w)));$('side').style.width=side+'px';g.setAttribute('aria-valuenow',side);keep()};
g.onpointerdown=e=>{e.preventDefault();g.setPointerCapture(e.pointerId);g.onpointermove=m=>to(m.clientX);g.onpointerup=g.onpointercancel=()=>g.onpointermove=null};g.onkeydown=e=>{const d={ArrowLeft:-20,ArrowRight:20}[e.key];if(d){e.preventDefault();to(side+d)}}}
$('newf').onclick=()=>newFolder([]);$('bmove').onclick=()=>moveTo([...sel].map(k=>S.get(k)?.id).filter(Boolean));$('bno').onclick=()=>{sel.clear();draw()};
addEventListener('resize',keep);addEventListener('focus',()=>{if(act)activate(act)});
let qt;$('q').oninput=()=>{clearTimeout(qt);qt=setTimeout(()=>{draw();for(const p of P.values())if(p.sid&&(p.id===act||p.hits)){p.only=true;read(p)}mark()},150)};
$('sort').onchange=draw;
$('all').onchange=e=>{for(const s of list)if(!locked(s))e.target.checked?sel.add(s.key):sel.delete(s.key);draw()};
$('bdel').onclick=()=>ask([...sel].map(k=>S.get(k)).filter(Boolean));
document.addEventListener('keydown',e=>{if(e.key==='f'&&(e.ctrlKey||e.metaKey)&&!$('app').hidden&&!$('dlg').open){e.preventDefault();if(closed){closed=false;sideBar()}$('q').focus();$('q').select()}});
events();
scan().then(()=>flow());
}
