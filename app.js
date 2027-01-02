/* Sermon & Notes Library, standalone version (GitHub Pages + Supabase). */
{
const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const isWide=()=>matchMedia('(min-width:960px)').matches;
const ISO=/^\d{4}-\d{2}-\d{2}$/;

/* ---------- Bible books and reference parsing ---------- */
const RAW=["Genesis|gen|ge|gn:50","Exodus|exod|exo|ex:40","Leviticus|lev|lv:27","Numbers|num|nu|nm|numb:36","Deuteronomy|deut|deu|dt:34","Joshua|josh|jos:24","Judges|judg|jdg|jg:21","Ruth|rut|rth:4","1 Samuel|1 sam|1 sa|1 sm:31","2 Samuel|2 sam|2 sa|2 sm:24","1 Kings|1 kgs|1 ki|1 kin:22","2 Kings|2 kgs|2 ki|2 kin:25","1 Chronicles|1 chron|1 chr|1 ch:29","2 Chronicles|2 chron|2 chr|2 ch:36","Ezra|ezr:10","Nehemiah|neh:13","Esther|esth|est:10","Job|jb:42","Psalms|psalm|ps|psa|pss|psm:150","Proverbs|prov|prv|pro:31","Ecclesiastes|eccl|eccles|ecc|qoh:12","Song of Solomon|song of songs|song|sos|song of sol|canticles:8","Isaiah|isa:66","Jeremiah|jer|jr:52","Lamentations|lam:5","Ezekiel|ezek|eze|ezk:48","Daniel|dan|dn:12","Hosea|hos:14","Joel|jl:3","Amos|amo:9","Obadiah|obad|ob:1","Jonah|jon|jnh:4","Micah|mic|mc:7","Nahum|nah:3","Habakkuk|hab|hb:3","Zephaniah|zeph|zep:3","Haggai|hag|hg:2","Zechariah|zech|zec:14","Malachi|mal:4","Matthew|matt|mat|mt:28","Mark|mrk|mk:16","Luke|luk|lk:24","John|jn|jhn|joh:21","Acts|act|ac:28","Romans|rom|ro|rm:16","1 Corinthians|1 cor|1 co:16","2 Corinthians|2 cor|2 co:13","Galatians|gal|ga:6","Ephesians|eph|ephes:6","Philippians|phil|php|pp:4","Colossians|col:4","1 Thessalonians|1 thess|1 thes|1 th:5","2 Thessalonians|2 thess|2 thes|2 th:3","1 Timothy|1 tim|1 ti:6","2 Timothy|2 tim|2 ti:4","Titus|tit:3","Philemon|philem|phm|phlm:1","Hebrews|heb:13","James|jas|jm:5","1 Peter|1 pet|1 pe|1 pt:5","2 Peter|2 pet|2 pe|2 pt:3","1 John|1 jn|1 jhn|1 jo|1 joh:5","2 John|2 jn|2 jhn|2 jo|2 joh:1","3 John|3 jn|3 jhn|3 jo|3 joh:1","Jude|jud|jd:1","Revelation|rev|re|rv|revelations|apocalypse:22"];
const BOOKS=[],KEY=new Map(),PARTS=new Set();
RAW.forEach((s,i)=>{const[n,ch]=s.split(':');const al=n.split('|');BOOKS.push({name:al[0],ch:+ch,nt:i>=39});al.forEach(a=>{const lo=a.toLowerCase();KEY.set(lo.replace(/[\s.]/g,''),i);PARTS.add(lo.replace(/^[123]\s*/,''))})});
const NAMES=[...PARTS].sort((a,b)=>b.length-a.length).map(n=>esc(n).replace(/\s+/g,'\\s+')).join('|');
const NUM='\\d{1,3}',CV=`${NUM}(?:(?::|\\.(?=\\d))\\s*${NUM})?`,RG=`${CV}(?:\\s*[-–—]\\s*${CV})?`;
const REST=`(${RG}(?:\\s*[,;]\\s*${RG})*)`;
const PRE='(?:(1st|2nd|3rd|first|second|third|iii|ii|i)\\s+|([123])\\s*)?';
const RX_REQ=new RegExp(`(?<![\\w])${PRE}(${NAMES})\\.?\\s*${REST}(?!\\d)`,'gi');
const RX_OPT=new RegExp(`(?<![\\w])${PRE}(${NAMES})\\.?(?:\\s*${REST})?(?![\\w])`,'gi');
const ROMAN={i:1,first:1,'1st':1,ii:2,second:2,'2nd':2,iii:3,third:3,'3rd':3};

function parseRest(b,rest){
 const ch=BOOKS[b].ch,one=ch===1,out=[];
 for(const seg of rest.split(';')){
  let cur=null,vm=false;
  for(const part of seg.split(',')){
   const m=part.trim().match(/^(\d+)(?:\s*[:.]\s*(\d+))?(?:\s*[-–—]\s*(\d+)(?:\s*[:.]\s*(\d+))?)?$/);
   if(!m)continue;
   const a=+m[1],v=m[2]!=null?+m[2]:null,x=m[3]!=null?+m[3]:null,y=m[4]!=null?+m[4]:null;let r;
   if(one&&v==null&&!vm){r={c1:1,v1:a,c2:1,v2:x??a};cur=1;vm=true}
   else if(v!=null){r=(x!=null&&y!=null)?{c1:a,v1:v,c2:x,v2:y}:{c1:a,v1:v,c2:a,v2:x??v};cur=r.c2;vm=true}
   else if(vm&&cur){r={c1:cur,v1:a,c2:cur,v2:x??a}}
   else{r=(x!=null&&y!=null)?{c1:a,v1:1,c2:x,v2:y}:{c1:a,v1:null,c2:x??a,v2:null};cur=r.c2}
   if(r.c1<1||r.c1>ch)continue;
   r.c2=Math.min(Math.max(r.c2,r.c1),ch);
   if(r.v1!=null&&r.c1===r.c2&&r.v2<r.v1)r.v2=r.v1;
   out.push({b,...r});
  }
 }
 return out;
}
function scan(text,{strict=false,bookOnly=false}={}){
 const rx=bookOnly?RX_OPT:RX_REQ;rx.lastIndex=0;const out=[];let m;
 while((m=rx.exec(text))){
  const[all,rom,dig,name,rest]=m;
  if(strict&&!/^[A-Z]/.test(name))continue;
  const p=rom?ROMAN[rom.toLowerCase()]:dig?+dig:'';
  const nk=name.toLowerCase().replace(/[\s.]/g,'');
  let b=KEY.get(p+nk),start=m.index;
  if(b==null&&p!==''){b=KEY.get(nk);if(b!=null)start=m.index+all.toLowerCase().indexOf(name.toLowerCase())}
  if(b==null)continue;
  const refs=rest?parseRest(b,rest):[{b,c1:1,v1:null,c2:BOOKS[b].ch,v2:null,book:true}];
  if(refs.length)out.push({start,end:m.index+all.length,refs});
 }
 return out;
}
const lo=r=>r.c1*1000+(r.v1??0),hi=r=>r.c2*1000+(r.v2??999);
const overlap=(r,s)=>r.b===s.b&&lo(r)<=hi(s)&&lo(s)<=hi(r);
function fmt(r){const n=r.b===18&&!r.book&&r.c1===r.c2?'Psalm':BOOKS[r.b].name;if(r.book)return n;if(r.v1==null)return r.c1===r.c2?`${n} ${r.c1}`:`${n} ${r.c1}–${r.c2}`;if(r.c1===r.c2)return r.v1===r.v2?`${n} ${r.c1}:${r.v1}`:`${n} ${r.c1}:${r.v1}–${r.v2}`;return `${n} ${r.c1}:${r.v1}–${r.c2}:${r.v2}`}
const uniq=a=>[...new Set(a)];

/* ---------- state ---------- */
const S={entries:[],sched:[],schedErr:false,loaded:false,q:'',asWords:false,type:'all',book:'',topic:'',place:'',sort:'auto',view:'library',openId:null,editing:null,offline:false,snapAt:''};
let sb=null,user=null,CFG=null,lastLoad=0;
const cache=new Map();
function meta(e){
 const k=(e.updated||'')+'|'+JSON.stringify(e.preached||[])+'|'+(e.title||'').length+'|'+(e.body||'').length+'|'+(e.passages||'')+'|'+(e.tags||[]).join(',');
 let m=cache.get(e.id);if(m&&m.k===k)return m;
 const main=scan(e.passages||'',{bookOnly:true}).flatMap(x=>x.refs);
 const ment=[...scan(e.title||'',{strict:true}),...scan(e.body||'',{strict:true})].flatMap(x=>x.refs);
 const tags=(e.tags||[]).map(tagKey);
 const pre=preachedList(e);
 const hay=[e.title,e.speaker,e.passages,(e.tags||[]).join(' '),pre.map(x=>x.place).join(' '),e.body,e.date].join('\n').toLowerCase();
 m={k,main,ment,tags,hay,pre,last:pre[0]||null,places:pre.map(x=>x.place.toLowerCase()).filter(Boolean),books:new Set([...main,...ment].map(r=>r.b))};cache.set(e.id,m);return m;
}
const byId=id=>S.entries.find(e=>e.id===id);

/* ---------- Supabase data layer ---------- */
const CFG_KEY='sl-connection';
function readCfg(){
 const c=window.SERMONS_CONFIG||{};
 if(c.url&&c.key)return{url:c.url,key:c.key,topics:c.topics||'words'};
 try{const j=JSON.parse(localStorage.getItem(CFG_KEY)||'null');if(j&&j.url&&j.key)return{topics:c.topics||'words',...j}}catch(e){}
 return null;
}
const fromRow=(r,pre)=>({id:r.id,type:r.type==='note'?'note':'sermon',title:r.title||'',date:r.date||'',speaker:r.speaker||'',passages:r.passages||'',tags:Array.isArray(r.tags)?r.tags:[],body:r.body||'',...(r.file_created?{fileCreated:r.file_created}:{}),...(r.file_modified?{fileModified:r.file_modified}:{}),created:r.created||'',updated:r.updated||'',preached:cleanPreached(pre||[])});
async function fetchAll(table,cols){
 const out=[];
 for(let from=0;;from+=1000){
  const{data,error}=await sb.from(table).select(cols).range(from,from+999);
  if(error)throw error;out.push(...data);if(data.length<1000)break;
 }
 return out;
}
async function loadSched(){
 try{const rows=await fetchAll('schedule','id,date,time,place,sermon_id,note,updated');S.sched=rows.map(fromSched);S.schedErr=false}
 catch(err){S.schedErr=true}
}
async function load(){
 const{data:ses}=await sb.auth.getSession();
 if(!ses||!ses.session)throw new Error(storedUid()?'network: sign-in could not be refreshed':'not authenticated');
 const[rows,pre]=await Promise.all([fetchAll('sermons','*'),fetchAll('preachings','sermon_id,date,place'),loadSched()]);
 const pm=new Map();for(const p of pre){const a=pm.get(p.sermon_id)||[];a.push({date:p.date||'',place:p.place||''});pm.set(p.sermon_id,a)}
 S.entries=rows.map(r=>fromRow(r,pm.get(r.id)));
 S.loaded=true;S.loadErr=false;lastLoad=Date.now();
 if(S.openId&&!byId(S.openId)&&!S.editing)S.openId=null;
 if(S.offline)leaveOffline();
 renderAll();saveSnapSoon();
}
async function reload(){if(navigator.onLine===false&&S.loaded){goOffline();return}try{await load()}catch(err){if(!goOffline(err))toast(friendly(err))}}
/* save a whole entry; preached is replaced only when withPreached is true */
async function putDoc(id,doc,withPreached=true){
 needOnline();
 const p={id,type:doc.type,title:doc.title,date:doc.date||'',speaker:doc.speaker||'',passages:doc.passages||'',tags:doc.tags||[],body:doc.body||'',fileCreated:doc.fileCreated||'',fileModified:doc.fileModified||'',created:doc.created||'',updated:doc.updated||new Date().toISOString()};
 const{error}=await sb.rpc('save_sermon',{p,p_preached:withPreached?cleanPreached(doc.preached):null});
 if(error)throw error;
 const i=S.entries.findIndex(x=>x.id===id),next={id,...doc,preached:cleanPreached(withPreached?doc.preached:(byId(id)?.preached||[]))};
 if(i<0)S.entries.push(next);else S.entries[i]=next;
 saveSnapSoon();
}
async function updateDoc(id,ch){
 const cur=byId(id);if(!cur)throw Object.assign(new Error('That entry is no longer in your library.'),{code:'missing'});
 await putDoc(id,{...cur,...ch},'preached' in ch);
}
async function deleteDoc(id){
 needOnline();
 const{error}=await sb.from('sermons').delete().eq('id',id);if(error)throw error;
 S.entries=S.entries.filter(x=>x.id!==id);
 S.sched.forEach(x=>{if(x.sermonId===id)x.sermonId=''});
 saveSnapSoon();
}
function friendly(err){
 if(err&&err.code==='offline')return OFF_MSG;
 const m=String(err&&(err.message||err.error_description)||err||'');
 if(/fetch|network|load failed|timed? ?out/i.test(m))return'Couldn’t reach your library. Check your connection and try again.';
 if(/JWT|expired|not authenticated|401/i.test(m))return'Your sign-in ran out. Please sign in again.';
 if(/not allowed|row-level security|permission/i.test(m))return'This entry can only be changed by its owner.';
 if(/too long|value too long|check constraint/i.test(m))return'This entry is too long to save. Try splitting it into two parts.';
 if(/save_sermon|does not exist|schema cache/i.test(m))return'Your library’s tables aren’t set up yet. Run the setup script in Supabase first.';
 return'Something went wrong: '+m;
}

/* ---------- saved copy for reading with no internet ---------- */
const OFF_MSG='You’re offline, so changes wait until you’re connected again. Your saved copy is for reading.';
function needOnline(){if(S.offline)throw Object.assign(new Error('offline'),{code:'offline'})}
function offBlock(){if(S.offline){toast(OFF_MSG);return true}return false}
const SNAP_DB='sermons-offline',SNAP_LS='sl-offline';
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open(SNAP_DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('snap');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
function idbDo(mode,fn){return idb().then(d=>new Promise((res,rej)=>{const t=d.transaction('snap',mode),st=t.objectStore('snap');let out;const q=fn(st);if(q)q.onsuccess=()=>{out=q.result};t.oncomplete=()=>{d.close();res(out)};t.onerror=t.onabort=()=>{d.close();rej(t.error)}}))}
async function snapGet(){try{const v=await idbDo('readonly',st=>st.get('library'));if(v)return v}catch(e){}try{return JSON.parse(localStorage.getItem(SNAP_LS)||'null')}catch(e){return null}}
async function snapPut(v){try{await idbDo('readwrite',st=>st.put(v,'library'));try{localStorage.removeItem(SNAP_LS)}catch(e){}}catch(e){try{localStorage.setItem(SNAP_LS,JSON.stringify(v))}catch(e2){}}}
async function snapClear(){try{await idbDo('readwrite',st=>st.delete('library'))}catch(e){}try{localStorage.removeItem(SNAP_LS)}catch(e){}}
let snapT=0;
function saveSnapSoon(){clearTimeout(snapT);snapT=setTimeout(saveSnap,700)}
async function saveSnap(){
 if(!user||S.offline||!S.loaded)return;
 let sched=S.sched;if(S.schedErr){const old=await snapGet();sched=old&&old.uid===user.id&&Array.isArray(old.sched)?old.sched:[]}
 await snapPut({uid:user.id,email:user.email||'',at:new Date().toISOString(),entries:S.entries,sched});
}
function storedUid(){try{const j=JSON.parse(localStorage.getItem('sl-auth')||'null');return String(j&&(j.user&&j.user.id||j.currentSession&&j.currentSession.user&&j.currentSession.user.id)||'')}catch(e){return''}}
function isNetErr(err){
 if(navigator.onLine===false)return true;if(!err)return false;
 const m=String(err.message||err.error_description||err||'')+' '+String(err.name||'');
 return/AuthRetryableFetchError|failed to fetch|load failed|networkerror|network request failed|network connection|internet connection|timed? ?out|aborted|offline/i.test(m);
}
/* true when Supabase can't be reached at all (no signal, or Wi-Fi with no internet) */
async function probeDown(){
 if(navigator.onLine===false)return true;if(!CFG)return true;
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),6000);
 try{await fetch(CFG.url+'/auth/v1/health',{headers:{apikey:CFG.key},cache:'no-store',signal:ac.signal});return false}catch(e){return true}finally{clearTimeout(t)}
}
function goOffline(err){if(err&&!isNetErr(err))return false;startOffline();return true}
let offP=null,offTimer=0;
function startOffline(){return offP||(offP=openOffline().finally(()=>{offP=null}))}
async function openOffline(){
 if(S.offline){showOffBar();return}
 const uid=user?.id||storedUid();
 if(S.loaded&&user&&S.entries.length){S.offline=true;S.snapAt=lastLoad?new Date(lastLoad).toISOString():'';showOffBar();renderAll();hideSplash();watchOnline();return}
 const snap=uid?await snapGet():null;
 if(!snap||snap.uid!==uid||!Array.isArray(snap.entries)){
  if(document.body.classList.contains('gated')||!entered)gate(g=>{g.append(el('h2',null,'You’re offline'),el('p',null,uid?'This phone doesn’t have a saved copy of your library yet. Open the app once with internet, and after that you can read your sermons offline too.':'The app needs an internet connection to sign in. Check your connection and try again.'));const b=btn('Try again','main',()=>location.reload());b.style.marginTop='8px';g.append(b)});
  else{S.loadErr='offline';renderList();hideSplash()}
  watchOnline();return;
 }
 if(S.editing){S.offline=true;S.snapAt=snap.at||'';showOffBar();watchOnline();return}
 S.entries=snap.entries;S.sched=Array.isArray(snap.sched)?snap.sched:[];S.schedErr=false;S.loaded=true;S.loadErr=false;S.offline=true;S.snapAt=snap.at||'';
 if(document.body.classList.contains('gated')){
  document.body.classList.remove('gated');$('#gate').textContent='';
  const h=decodeURIComponent((location.hash||'').slice(1));if(h&&/^[A-Za-z0-9_-]{1,80}$/.test(h))S.openId=h;
  let local=null;try{local=JSON.parse(localStorage.getItem('sl-draft')||'null')}catch(e){}if(local)showDraftBar(local);
 }
 if(S.openId&&!byId(S.openId))S.openId=null;
 showOffBar();renderAll();if(S.openId&&!S.editing)openEntry(S.openId,true);hideSplash();watchOnline();
}
function showOffBar(){
 let bar=$('#offbar');if(!bar){bar=el('div');bar.id='offbar';const d=$('#draftbar');d.parentNode.insertBefore(bar,d)}
 bar.textContent='';const b=el('div','banner');b.style.background='var(--accbg)';
 const when=S.snapAt?new Date(S.snapAt):null;
 b.append(el('span',null,'Offline, showing your saved copy'+(when&&!isNaN(when)?' from '+when.toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'')+'. Changes wait until you’re connected.'),el('span','sp'),btn('Try again','',()=>tryOnline(true)));
 bar.append(b);
}
function leaveOffline(){try{sessionStorage.removeItem('sl-offre')}catch(e){}S.offline=false;clearInterval(offTimer);offTimer=0;const bar=$('#offbar');if(bar)bar.textContent='';toast('Back online. Your library is up to date.')}
function watchOnline(){if(!offTimer)offTimer=setInterval(()=>{if(S.offline&&document.visibilityState==='visible'&&navigator.onLine!==false)tryOnline(false)},60000)}
let tryBusy=false;const STILL_OFF='Still offline. Your saved copy stays on screen.';
async function tryOnline(manual){
 if(tryBusy)return;tryBusy=true;
 try{
  if(!sb){if(manual||navigator.onLine!==false)location.reload();return}
  if(await probeDown()){if(manual)toast(STILL_OFF);return}
  if(user){try{await load();return}catch(err){}}
  else{const{data}=await sb.auth.getSession();if(data.session)return}
  /* the connection is back but the sign-in library is still waiting out a failed refresh, so start fresh (the app files are saved, so this is quick) */
  const n=+(sessionStorage.getItem('sl-offre')||0);
  if(manual||n<3){sessionStorage.setItem('sl-offre',String(n+1));saveDraftNow();location.reload()}
 }catch(e){if(manual)toast(STILL_OFF)}
 finally{tryBusy=false}
}
window.addEventListener('online',()=>{if(S.offline)setTimeout(()=>tryOnline(false),1500)});

function analyze(q){
 q=q.trim().replace(/(\d)_(\d)/g,'$1:$2');if(!q)return{refs:[],terms:[]};
 let refs=[],left=q;
 if(!S.asWords){const hits=scan(q,{bookOnly:true});refs=hits.flatMap(h=>h.refs);for(const h of hits.slice().reverse())left=left.slice(0,h.start)+' '+left.slice(h.end)}
 const terms=[];left.replace(/"([^"]+)"|(\S+)/g,(_,a,b)=>{const t=(a||b).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'');if(t)terms.push(t);return ''});
 return{refs,terms};
}
function results(){
 const A=analyze(S.q),out=[];
 for(const e of S.entries){
  const m=meta(e);
  if(S.type!=='all'&&e.type!==S.type)continue;
  if(S.book!==''&&!m.books.has(+S.book))continue;
  if(S.topic&&!m.tags.includes(S.topic))continue;
  if(S.place&&!m.places.includes(S.place))continue;
  let score=0;const hits=[];
  if(A.refs.length){let ok=false;
   for(const q of A.refs){for(const r of m.main)if(overlap(q,r)){score+=10;ok=true;hits.push({r,main:true})}for(const r of m.ment)if(overlap(q,r)){score+=3;ok=true;hits.push({r,main:false})}}
   if(!ok)continue}
  if(A.terms.length){let ok=true;const tl=(e.title||'').toLowerCase();
   for(const t of A.terms){if(!m.hay.includes(t)){ok=false;break}if(tl.includes(t))score+=6;if(m.tags.some(x=>x.includes(t)))score+=4;score+=1}
   if(!ok)continue}
  out.push({e,score,hits});
 }
 const mode=S.sort==='auto'?((A.refs.length||A.terms.length)?'best':'new'):S.sort;
 const d=x=>(x.e.date||'')+'|'+(x.e.updated||'');
 out.sort((a,b)=>mode==='best'?(b.score-a.score)||d(b).localeCompare(d(a)):mode==='old'?d(a).localeCompare(d(b)):mode==='title'?(a.e.title||'').localeCompare(b.e.title||''):mode==='preached'?((meta(b.e).last?.date||'')+'').localeCompare((meta(a.e).last?.date||'')+'')||d(b).localeCompare(d(a)):mode==='preached-old'?lpOld(a.e,b.e)||d(b).localeCompare(d(a)):d(b).localeCompare(d(a)));
 return{list:out,A};
}
/* oldest last-preached first; sermons never preached go to the end */
function lpOld(a,b){const x=meta(a).last?.date||'',y=meta(b).last?.date||'';if(!x&&!y)return 0;if(!x)return 1;if(!y)return -1;return x.localeCompare(y)}
function related(e){
 const m=meta(e),out=[];
 for(const x of S.entries){
  if(x.id===e.id)continue;const n=meta(x);let s=0;const why=new Set();
  for(const r of m.main){
   for(const q of n.main){if(overlap(r,q)){s+=6;why.add('Both on '+BOOKS[r.b].name+' '+Math.max(r.c1,q.c1))}else if(r.b===q.b&&r.c1<=q.c2&&q.c1<=r.c2){s+=3;why.add('Same chapter, '+BOOKS[r.b].name+' '+Math.max(r.c1,q.c1))}}
   for(const q of n.ment)if(overlap(r,q)){s+=2;why.add('Mentions '+fmt(q))}
  }
  for(const r of m.ment)for(const q of n.main)if(overlap(r,q)){s+=2;why.add('Covers '+fmt(q))}
  const shared=(x.tags||[]).filter(t=>m.tags.includes(tagKey(t)));
  shared.forEach(t=>{s+=3;why.add('Topic: '+t)});
  if(!s){const sb2=[...n.books].filter(b=>m.books.has(b));if(sb2.length){s+=1;why.add('Also uses '+BOOKS[sb2[0]].name)}}
  if(s>=1)out.push({x,s,why:[...why].slice(0,3)});
 }
 return out.sort((a,b)=>b.s-a.s).slice(0,8);
}

/* ---------- text rendering ---------- */
function markInto(node,text,terms){
 if(!text)return;if(!terms||!terms.length){node.append(text);return}
 const rx=new RegExp(terms.map(esc).join('|'),'gi');let i=0,m;
 while((m=rx.exec(text))){if(!m[0]){rx.lastIndex++;continue}node.append(text.slice(i,m.index));node.append(el('mark',null,m[0]));i=m.index+m[0].length}
 node.append(text.slice(i));
}
function rich(node,text,terms){
 let i=0;
 for(const h of scan(text,{strict:true})){markInto(node,text.slice(i,h.start),terms);const b=el('button','ref',text.slice(h.start,h.end));b.type='button';b.dataset.q=h.refs.map(fmt).join('; ');b.title='Find everything on '+b.dataset.q;node.append(b);i=h.end}
 markInto(node,text.slice(i),terms);
}
function renderBody(box,text,terms){
 const lines=String(text||'').replace(/\r/g,'').split('\n');let para=[],list=null;
 const flush=()=>{if(para.length){const p=el('p');rich(p,para.join('\n'),terms);box.append(p);para=[]}};
 for(const ln of lines){const t=ln.trim();let m;
  if(!t){flush();list=null;continue}
  if((m=t.match(/^#{1,3}\s+(.*)/))){flush();list=null;const h=el('h3');rich(h,m[1],terms);box.append(h);continue}
  if((m=t.match(/^(?:[-*•]|\d+[.)])\s+(.*)/))){flush();if(!list){list=el('ul');box.append(list)}const li=el('li');rich(li,m[1],terms);list.append(li);continue}
  list=null;para.push(ln)}
 flush();
}
function snippet(body,terms){
 const b=String(body||'').replace(/\s+/g,' ').replace(/(^|\s)#{1,3}\s/g,'$1'),low=b.toLowerCase();let idx=-1;
 for(const t of terms){const k=low.indexOf(t);if(k>=0&&(idx<0||k<idx))idx=k}
 if(idx<0)return b.slice(0,170)+(b.length>170?'…':'');
 const s=Math.max(0,idx-60);return(s?'…':'')+b.slice(s,s+190)+(s+190<b.length?'…':'');
}
const niceDate=d=>{if(!d)return'';const[y,m,dd]=d.split('-').map(Number);if(!y||!m||!dd)return d;return new Date(y,m-1,dd).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})};
const typeName=t=>t==='sermon'?'Sermon':'Note';
function badge(e){return el('span','badge'+(e.type==='sermon'?' sermon':''),typeName(e.type))}

/* ---------- list ---------- */
function renderList(){
 const list=$('#list');list.textContent='';
 const{list:rs,A}=results();
 renderHint(A);
 const total=S.entries.length;
 $('#count').textContent=S.loaded?(total===1?'1 entry':total+' entries'):'';
 if(!S.loaded){$('#rescount').textContent=S.loadErr==='offline'?'You’re offline, and this phone doesn’t have a saved copy of your library yet. Open the app once with internet, and after that you can read it offline too.':S.loadErr?'Your library couldn’t load. Pull down or reopen the app to try again.':'Loading your library…';return}
 if(!total){
  $('#rescount').textContent='';
  const e=el('div','empty');e.append(el('h2',null,'Your library is empty'),el('p',null,'Add your first sermon or study note, or bring in a backup from your old library with Backup & import.'));
  const b=el('button','primary','Add your first entry');b.type='button';b.onclick=()=>openEditor({});
  const b2=el('button','btn','Import a backup or Word files');b2.type='button';b2.style.marginLeft='8px';b2.onclick=openBackup;
  e.append(b,b2);list.append(e);return}
 const filtered=S.q.trim()||S.type!=='all'||S.book!==''||S.topic||S.place;
 $('#rescount').textContent=filtered?(rs.length===1?'1 match':rs.length+' matches'):(total===1?'1 entry':total+' entries, newest first');
 if(!rs.length){const e=el('div','empty');e.append(el('p',null,'Nothing matches that yet. Try fewer words, another passage, or clear the filters.'));const b=el('button','btn','Clear search and filters');b.type='button';b.onclick=clearAll;e.append(b);list.append(e);return}
 const frag=document.createDocumentFragment();
 for(const x of rs.slice(0,300)){
  const e=x.e,b=el('button','item'+(e.id===S.openId?' on':''));b.type='button';b.dataset.id=e.id;
  const row=el('span','row');row.append(badge(e));if(e.date)row.append(el('span',null,niceDate(e.date)));b.append(row);
  b.append(el('span','t',e.title||'Untitled'));
  const sub=[e.speaker,e.passages].filter(Boolean).join(' · ');if(sub)b.append(el('span','s',sub));
  const lp=meta(e).last;if(lp)b.append(el('span','s',lastLine(lp,meta(e).pre.length)));
  const sn=el('span','snip');markInto(sn,snippet(e.body,A.terms),A.terms);if(sn.textContent)b.append(sn);
  if(x.hits.length){const c=el('span','chips');const seen=new Set();for(const h of x.hits){const f=fmt(h.r);if(seen.has(f))continue;seen.add(f);c.append(el('span','chip ref'+(h.main?'':' dim'),(h.main?'':'Mentions ')+f))}b.append(c)}
  else if((e.tags||[]).length){const c=el('span','chips');e.tags.slice(0,5).forEach(t=>c.append(el('span','chip',t)));b.append(c)}
  frag.append(b);
 }
 list.append(frag);
 if(rs.length>300)list.append(el('p','hint','Showing the first 300. Narrow the search to see the rest.'));
}
function renderHint(A){
 const h=$('#qhint');h.textContent='';if(!S.q.trim())return;
 if(A.refs.length){h.append('Looking for passages: '+uniq(A.refs.map(fmt)).join('; ')+(A.terms.length?' with “'+A.terms.join(' ')+'”':'')+' ');const b=el('button',null,'Search these as words instead');b.type='button';b.onclick=()=>{S.asWords=true;renderList()};h.append(b)}
 else if(S.asWords){h.append('Searching as words. ');const b=el('button',null,'Search as Scripture');b.type='button';b.onclick=()=>{S.asWords=false;renderList()};h.append(b)}
}
function fillFilters(){
 const fb=$('#fbook'),ft=$('#ftopic');
 const bc=new Map(),tc=new Map();
 for(const e of S.entries){const m=meta(e);m.books.forEach(b=>bc.set(b,(bc.get(b)||0)+1));(e.tags||[]).forEach(t=>{const k=tagKey(t);const o=tc.get(k)||{n:0,d:String(t)};o.n++;tc.set(k,o)})}
 fb.length=1;[...bc.keys()].sort((a,b)=>a-b).forEach(b=>fb.add(new Option(`${BOOKS[b].name} (${bc.get(b)})`,String(b))));fb.value=S.book;if(fb.value!==S.book){S.book='';fb.value=''}
 ft.length=1;[...tc.entries()].sort((a,b)=>a[1].d.localeCompare(b[1].d)).forEach(([k,o])=>ft.add(new Option(`${o.d} (${o.n})`,k)));ft.value=S.topic;if(ft.value!==S.topic){S.topic='';ft.value=''}
 const pc=new Map();for(const e of S.entries){const seen=new Set();for(const x of meta(e).pre){if(!x.place)continue;const k=x.place.toLowerCase();if(seen.has(k))continue;seen.add(k);const o=pc.get(k)||{n:0,d:x.place};o.n++;pc.set(k,o)}}
 const fp=$('#fplace');fp.length=1;[...pc.entries()].sort((a,b)=>a[1].d.localeCompare(b[1].d)).forEach(([k,o])=>fp.add(new Option(`${o.d} (${o.n})`,k)));fp.value=S.place;if(fp.value!==S.place){S.place='';fp.value=''}fp.hidden=!pc.size;
 S.topicCounts=tc;S.bookCounts=bc;S.placeCounts=pc;
}

/* ---------- reader ---------- */
function setReading(on){document.body.classList.toggle('reading',!!on&&!isWide())}
function openEntry(id,noPush){
 const deeper=!noPush&&!document.body.classList.contains('reading')&&!S.editing&&!isWide();
 S.openId=id;S.editing=null;renderReader();setReading(true);if(deeper)pushLevel();
 document.querySelectorAll('.item').forEach(b=>b.classList.toggle('on',b.dataset.id===id));
 $('#reader').scrollTop=0;if(!isWide())$('#reader').focus?.({preventScroll:true});
}
function closeReader(){if(lv>0){history.back();return}closeReaderNow()}
function closeReaderNow(){setReading(false);if(!isWide()){S.openId=null;S.editing=null;renderReader();document.querySelectorAll('.item.on').forEach(b=>b.classList.remove('on'))}}
function placeholder(){const r=$('#reader');r.textContent='';const p=el('div','placeholder');p.append(el('h2',null,'Pick an entry to read'),el('p',null,'Or start a new sermon or note with the New entry button.'));r.append(p)}
function btn(label,cls,fn){const b=el('button','btn'+(cls?' '+cls:''),label);b.type='button';b.onclick=fn;return b}
function renderReader(){
 if(S.editing)return;
 const r=$('#reader'),e=S.openId&&byId(S.openId);
 if(!e){placeholder();return}
 r.textContent='';
 const head=el('div','rhead');const sp=el('span','sp');sp.style.flex='1';head.append(btn('‹ Back','back',closeReader),sp);
 head.append(btn('Edit','main',()=>openEditor(e)));
 head.append(btn('Copy text','',()=>copy(entryMd(e),'Copied this entry')));
 head.append(btn('Download','',()=>save(slug(e.title||'entry')+'.md',entryMd(e),'text/markdown')));
 head.append(btn('Delete','danger',()=>confirmDelete(e)));
 r.append(head);
 const d=el('article','doc');
 const row=el('div','row');row.style.cssText='display:flex;gap:8px;align-items:center';row.append(badge(e));d.append(row);
 d.append(el('h2',null,e.title||'Untitled'));
 const mt=[e.date?'Written '+niceDate(e.date):'',e.speaker].filter(Boolean).join(' · ');if(mt)d.append(el('div','meta',mt));
 const m=meta(e);
 if(m.pre.length){const ul=el('ul','preached');m.pre.forEach(x=>{const li=el('li');li.append('Preached ');if(x.date)li.append(el('b',null,niceDate(x.date)));if(x.place){li.append(x.date?' at ':'at ');const pb=el('button','chip',x.place);pb.type='button';pb.dataset.place=x.place.toLowerCase();pb.title='Show everything preached at '+x.place;li.append(pb)}ul.append(li)});d.append(ul)}
 const sc=upcoming().filter(x=>x.sermonId===e.id);
 if(sc.length){const ul=el('ul','preached');sc.forEach(x=>{const li=el('li');li.append('Scheduled ');li.append(el('b',null,dayDate(x.date)));if(x.place)li.append(' at '+x.place);if(x.time)li.append(', '+x.time);ul.append(li)});d.append(ul)}
 if(m.main.length){const c=el('div','chips');m.main.forEach(x=>{const b=el('button','chip ref',fmt(x));b.type='button';b.dataset.q=fmt(x);b.title='Find everything on '+fmt(x);c.append(b)});d.append(c)}
 else if(e.passages){d.append(el('div','meta','Passage: '+e.passages))}
 if((e.tags||[]).length){const c=el('div','chips');e.tags.forEach(t=>{const b=el('button','chip','# '+t);b.type='button';b.dataset.topic=tagKey(t);c.append(b)});d.append(c)}
 const sbx=el('div');sbx.id='rs-box';d.append(sbx);renderSuggestBox(sbx,e);
 const body=el('div','body');renderBody(body,e.body,analyze(S.q).terms);d.append(body);
 const ments=uniq(m.ment.map(fmt));
 if(ments.length){const s=el('div','sect');s.append(el('h3',null,'Scripture in this entry'));const c=el('div','chips');ments.forEach(f=>{const b=el('button','chip ref',f);b.type='button';b.dataset.q=f;c.append(b)});s.append(c);d.append(s)}
 const rel=related(e),s=el('div','sect');s.append(el('h3',null,'Related entries'));
 if(!rel.length)s.append(el('p','hint','Nothing related yet. Entries that share a passage or a topic with this one will show here.'));
 rel.forEach(o=>{const b=el('button','rel');b.type='button';b.dataset.id=o.x.id;b.append(el('b',null,o.x.title||'Untitled'),el('span',null,[typeName(o.x.type),niceDate(o.x.date),o.why.join(' · ')].filter(Boolean).join(' · ')));s.append(b)});
 d.append(s);
 if(e.updated)d.append(el('p','hint','Last saved '+new Date(e.updated).toLocaleString()));
 r.append(d);
}

/* ---------- preached dates and places ---------- */
function cleanPreached(a){return(Array.isArray(a)?a:[]).map(x=>({date:ISO.test(x&&x.date||'')?x.date:'',place:String(x&&x.place||'').trim().slice(0,120)})).filter(x=>x.date||x.place).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100)}
function preachedList(e){return cleanPreached(e.preached)}
function lastLine(x,n){return 'Last preached'+(x.date?' '+niceDate(x.date):'')+(x.place?' at '+x.place:'')+(n>1?` · ${n} times`:'')}
function addPrRow(x){
 const row=el('div','pr'),d=el('input'),p=el('input'),rm=el('button',null,'×');
 d.type='date';d.value=x.date||'';d.setAttribute('aria-label','Date preached');
 p.type='text';p.value=x.place||'';p.placeholder='Type any church or place';p.enterKeyHint='done';p.setAttribute('aria-label','Where you preached it');p.autocomplete='off';
 rm.type='button';rm.setAttribute('aria-label','Remove this one');rm.onclick=()=>{row.remove();F('f-body')?.dispatchEvent(new Event('input',{bubbles:true}))};
 row.append(d,p,rm);F('pr-rows').append(row);
}
function emptyPlaceInput(){const rows=[...document.querySelectorAll('#pr-rows .pr')];let t=rows.map(r=>r.querySelector('input[type=text]')).find(i=>!i.value.trim());if(!t){addPrRow({date:today(),place:''});t=[...document.querySelectorAll('#pr-rows .pr input[type=text]')].pop()}return t}
function placeSugg(){
 const box=F('pr-sugg');if(!box)return;box.textContent='';
 const all=[...(S.placeCounts||new Map()).values()].sort((a,b)=>b.n-a.n);
 all.slice(0,12).forEach(o=>{const b=el('button','chip','+ '+o.d);b.type='button';b.onclick=()=>{emptyPlaceInput().value=o.d;F('f-body').dispatchEvent(new Event('input',{bubbles:true}))};box.append(b)});
 const nb=el('button','chip','+ New place');nb.type='button';nb.onclick=()=>emptyPlaceInput().focus();box.append(nb);
}

/* ---------- editor ---------- */
const FORM=`<form id="ed" novalidate><div class="rhead" style="display:flex"><h2 id="edh" style="font-size:30px;flex:1"></h2></div>
<div class="two"><div><label for="f-type">Type</label><select id="f-type"><option value="sermon">Sermon</option><option value="note">Study note</option></select></div>
<div><label for="f-date">Date written</label><input id="f-date" type="date"></div></div>
<label for="f-title">Title</label><input id="f-title" autocomplete="off" placeholder="e.g. The blessing Jacob took">
<label for="f-speaker">Speaker or source</label><input id="f-speaker" autocomplete="off" placeholder="Who preached it, or where the notes came from">
<label>When and where you preached it <span class="hint" style="font-weight:400">(optional)</span></label><div id="pr-rows"></div><button type="button" class="btn" id="pr-add">+ Add a time you preached it</button><p class="hint" style="margin:8px 0 4px">Type the name of any place, new or old. Places you’ve used before are below for a quick tap.</p><div class="chips" id="pr-sugg"></div>
<label for="f-passages">Main passage</label><input id="f-passages" autocomplete="off" placeholder="e.g. Genesis 27:1-29; Hebrews 12:16-17">
<div class="pv" id="pv-pass"></div>
<label for="f-tags">Topics</label><input id="f-tags" autocomplete="off" placeholder="Separate with commas: grace, family, prayer">
<div class="chips" id="tag-sugg"></div><div id="ed-ai"></div>
<label for="f-body">Text</label><textarea id="f-body" placeholder="Paste or type the sermon or notes. Lines starting with # become headings, lines starting with - become bullet points."></textarea>
<div class="pv" id="pv-body"></div>
<div class="formbar"><button type="submit" class="btn main" id="f-save">Save</button><button type="button" class="btn" id="f-cancel">Cancel</button><span style="flex:1"></span><span class="hint" id="f-state"></span></div></form>`;
const F=id=>document.getElementById(id);
function readForm(){return{type:F('f-type').value,date:F('f-date').value,title:F('f-title').value,speaker:F('f-speaker').value,passages:F('f-passages').value,tags:F('f-tags').value,body:F('f-body').value,preached:[...document.querySelectorAll('#pr-rows .pr')].map(r=>({date:r.querySelector('input[type=date]').value,place:r.querySelector('input[type=text]').value}))}}
function openEditor(src,noPush){
 if(offBlock())return;
 if(!noPush){pushLevel();edFromEntry=!!(src&&src.id&&document.body.classList.contains('reading'))}
 const isEntry=src&&src.id&&byId(src.id)&&src.updated!==undefined;
 S.editing={id:src.id||null};S.openId=src.id||S.openId;
 const r=$('#reader');r.innerHTML=FORM;
 F('edh').textContent=src.id?'Edit entry':'New entry';
 F('f-type').value=src.type==='note'?'note':'sermon';
 F('f-date').value=src.date||(src.id?'':today());
 F('f-title').value=src.title||'';F('f-speaker').value=src.speaker||'';F('f-passages').value=src.passages||'';
 F('f-tags').value=Array.isArray(src.tags)?src.tags.join(', '):(src.tags||'');
 F('f-body').value=src.body||'';
 (Array.isArray(src.preached)?src.preached:[]).forEach(x=>addPrRow(x));
 F('pr-add').onclick=()=>{addPrRow({date:today(),place:''});const rows=document.querySelectorAll('#pr-rows .pr');rows[rows.length-1]?.querySelector('input[type=text]').focus()};
 placeSugg();
 F('ed').onsubmit=ev=>{ev.preventDefault();saveEntry()};
 F('f-cancel').onclick=()=>{clearDraft();if(lv>0){history.back();return}leaveEditor()};
 updatePreviews();suggestTags();edAi();setReading(true);r.scrollTop=0;
 if(!src.id&&!src.title&&isWide())setTimeout(()=>F('f-title')?.focus({preventScroll:true}),250);
 if(!isEntry&&(src.title||src.body))F('f-state').textContent='Draft restored';
}
let pvT=0,drT=0;
function onFormInput(ev){
 if(!S.editing||!F('ed'))return;
 clearTimeout(pvT);pvT=setTimeout(updatePreviews,350);
 if(ev.target.id==='f-tags')suggestTags();
 clearTimeout(drT);drT=setTimeout(()=>{try{localStorage.setItem('sl-draft',JSON.stringify({...readForm(),id:S.editing?.id||null,ts:Date.now()}))}catch(e){}F('f-state')&&(F('f-state').textContent='Draft kept on this device')},500);
}
function updatePreviews(){
 if(!F('ed'))return;
 const pass=scan(F('f-passages').value,{bookOnly:true}).flatMap(x=>x.refs),pp=F('pv-pass');pp.textContent='';
 if(F('f-passages').value.trim()){if(pass.length){pp.append('Reads as: ');pass.forEach((r,i)=>{if(i)pp.append(' · ');pp.append(el('b',null,fmt(r)))})}else pp.append('I can’t read that as a passage yet. Try a form like Genesis 27:1-10.')}
 const body=scan(F('f-body').value,{strict:true}).flatMap(x=>x.refs),pb=F('pv-body');pb.textContent='';
 const u=uniq(body.map(fmt));if(u.length){pb.append('Scripture found in the text: ');u.slice(0,20).forEach((f,i)=>{if(i)pb.append(' · ');pb.append(el('b',null,f))});if(u.length>20)pb.append(' and '+(u.length-20)+' more')}
}
function tagKey(t){return String(t||'').toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu,' ').replace(/\s+/g,' ').trim().replace(/ies$/,'y').replace(/(?<![su])s$/,'')}
function canonTag(t){const k=tagKey(t);for(const e of S.entries)for(const x of e.tags||[])if(tagKey(x)===k)return String(x);return t}
function splitTags(s){const seen=new Set(),out=[];String(s||'').split(/[,;\n]/).map(t=>t.trim().replace(/^#\s*/,'').replace(/\s+/g,' ')).filter(Boolean).forEach(t=>{const k=tagKey(t);if(k&&!seen.has(k)){seen.add(k);out.push(canonTag(t).slice(0,60))}});return out.slice(0,30)}
function suggestTags(){
 const box=F('tag-sugg');if(!box)return;box.textContent='';
 const have=new Set(splitTags(F('f-tags').value).map(tagKey));
 const all=[...(S.topicCounts||new Map()).entries()].filter(([k])=>!have.has(k)).sort((a,b)=>b[1].n-a[1].n).slice(0,14);
 all.forEach(([k,o])=>{const b=el('button','chip','+ '+o.d);b.type='button';b.onclick=()=>{const cur=F('f-tags').value.trim().replace(/,\s*$/,'');F('f-tags').value=(cur?cur+', ':'')+o.d;F('f-tags').dispatchEvent(new Event('input',{bubbles:true}))};box.append(b)});
}
function clearDraft(){try{localStorage.removeItem('sl-draft')}catch(e){}}
const newId=()=>'e'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function saveEntry(){
 const f=readForm();if(!f.title.trim()){toast('Add a title first');F('f-title').focus();return}
 const id=S.editing.id||newId(),prev=byId(id),now=new Date().toISOString();
 const doc={type:f.type==='note'?'note':'sermon',title:f.title.trim().slice(0,300),date:f.date||'',speaker:f.speaker.trim().slice(0,200),passages:f.passages.trim().slice(0,500),tags:splitTags(f.tags),preached:cleanPreached(f.preached),body:f.body,...(prev?.fileCreated?{fileCreated:prev.fileCreated}:{}),...(prev?.fileModified?{fileModified:prev.fileModified}:{}),created:prev?.created||now,updated:now};
 if(f.body.length>400000){toast('This text is too long to save as one entry. Try splitting it into two parts.');return}
 const b=F('f-save');b.disabled=true;b.textContent='Saving…';
 try{await putDoc(id,doc,true);clearDraft();S.editing=null;setTimeout(maybeApplyPending,1200);fillFilters();renderList();openEntry(id,true);if(edFromEntry&&lv>0){edFromEntry=false;skipPop=true;history.back()}toast('Saved')}
 catch(err){b.disabled=false;b.textContent='Save';toast(friendly(err)+' Your draft is kept on this device.')}
}
function confirmDelete(e){
 if(offBlock())return;
 modal(box=>{box.append(el('h2',null,'Delete this entry?'),el('p',null,'“'+(e.title||'Untitled')+'” will be removed from your library. This can’t be undone, so download a backup first if you might want it later.'));
  const a=el('div','acts');a.append(btn('Delete entry','danger',async()=>{closeModal();try{await deleteDoc(e.id);S.openId=null;placeholder();setReading(false);renderAll();toast('Deleted')}catch(err){toast(friendly(err))}}),btn('Keep it','',closeModal));box.append(a)});
}

/* ---------- index view ---------- */
function renderIndex(){
 const box=$('#idx');box.textContent='';
 const books=new Map();
 for(const e of S.entries){const m=meta(e);for(const r of [...m.main,...m.ment]){let o=books.get(r.b);if(!o){o={ids:new Set(),ch:new Map()};books.set(r.b,o)}o.ids.add(e.id);if(!r.book)for(let c=r.c1;c<=Math.min(r.c2,r.c1+30);c++){const s=o.ch.get(c)||new Set();s.add(e.id);o.ch.set(c,s)}}}
 if(!S.entries.length){box.append(el('p','empty','Once you add entries, every book, chapter and topic you have covered will be listed here.'));return}
 const tc=[...(S.topicCounts||new Map()).entries()].sort((a,b)=>b[1].n-a[1].n||a[1].d.localeCompare(b[1].d));
 box.append(el('h3',null,'Topics'));box.append(el('p','hint','A number after a topic shows how many sermons share it.'));
 const bb=el('div');bb.id='bulk-sugg';box.append(bb);renderBulk(bb);
 if(tc.length){const c=el('div','chips');tc.forEach(([k,o])=>{const b=el('button','chip','# '+o.d+(o.n>1?' ('+o.n+')':''));b.title=o.n===1?'Used on 1 sermon':'Used on '+o.n+' sermons';b.type='button';b.dataset.topic=k;c.append(b)});box.append(c)}else box.append(el('p','hint','No topics yet. Add some when you edit an entry.'));
 const pcs=[...(S.placeCounts||new Map()).entries()].sort((a,b)=>a[1].d.localeCompare(b[1].d));
 box.append(el('h3',null,'Places you’ve preached'));
 if(pcs.length){pcs.forEach(([k,o])=>{const row=el('div','book');row.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap';const t=el('button',null,o.d);t.type='button';t.dataset.place=k;t.append(el('span',null,o.n===1?'1 sermon':o.n+' sermons'));const sp=el('span','sp');sp.style.flex='1';row.append(t,sp,btn('Rename','',()=>renamePlace(o.d)));box.append(row)})}
 else box.append(el('p','hint','None yet. Add when and where you preached a sermon when you edit it.'));
 for(const[label,nt]of[['Old Testament',false],['New Testament',true]]){
  const keys=[...books.keys()].filter(b=>BOOKS[b].nt===nt).sort((a,b)=>a-b);if(!keys.length)continue;
  box.append(el('h3',null,label));
  keys.forEach(b=>{const o=books.get(b),row=el('div','book');const t=el('button',null,BOOKS[b].name);t.type='button';t.dataset.q=BOOKS[b].name;t.append(el('span',null,o.ids.size===1?'1 entry':o.ids.size+' entries'));row.append(t);
   if(o.ch.size){const c=el('div','chips');[...o.ch.keys()].sort((x,y)=>x-y).forEach(ch=>{const n=o.ch.get(ch).size;const bb2=el('button','chip ref',`${ch}`+(n>1?` · ${n}`:''));bb2.type='button';bb2.dataset.q=`${BOOKS[b].name} ${ch}`;bb2.title=`${BOOKS[b].name} ${ch}`;c.append(bb2)});row.append(c)}
   box.append(row)});
 }
}

/* ---------- backup and import ---------- */
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'entry';
function entryMd(e){
 const lines=['# '+(e.title||'Untitled'),'','- Type: '+typeName(e.type)];
 if(e.date)lines.push('- Date: '+e.date);if(e.speaker)lines.push('- Speaker or source: '+e.speaker);if(e.passages)lines.push('- Main passage: '+e.passages);if((e.tags||[]).length)lines.push('- Topics: '+e.tags.join(', '));
 preachedList(e).forEach(x=>lines.push('- Preached: '+[x.date,x.place].filter(Boolean).join(' at ')));
 lines.push('',String(e.body||''));return lines.join('\n');
}
const allSorted=()=>S.entries.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
const backupJson=()=>JSON.stringify({app:'sermon-notes-library',version:1,exported:new Date().toISOString(),entries:allSorted().map(e=>({...e}))},null,2);
const backupMd=()=>allSorted().map(entryMd).join('\n\n---\n\n');
async function save(name,data,type){
 const blob=new Blob([data],{type:type||'text/plain'});
 try{const file=new File([blob],name,{type:type||'text/plain'});if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});return}}catch(e){if(e&&e.name==='AbortError')return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg||'Copied')}catch(e){toast('Copying didn’t work here. Try Download instead.')}}
function openBackup(){
 modal(box=>{box.append(el('h2',null,'Backup & import'),el('p',null,'Keep a copy of everything you’ve saved, or bring in sermons you already have: Word files, .txt or .md files, or a backup from your old library.'));
  const a=el('div','acts'),n=S.entries.length,d=today();
  a.append(btn('Save a backup (.json, '+n+' entries)','',()=>save('sermon-library-'+d+'.json',backupJson(),'application/json')),btn('Save as readable text (.md)','',()=>save('sermon-library-'+d+'.md',backupMd(),'text/markdown')));
  a.append(btn('Copy backup to clipboard','',()=>copy(backupJson(),'Backup copied')));
  const lab=el('label','btn');lab.style.cssText='display:block;cursor:pointer';lab.textContent='Import files (Word .docx, .txt, .md, or a .json backup)…';const inp=el('input');inp.type='file';inp.multiple=true;inp.accept='.docx,.json,.txt,.md,.markdown,text/plain,application/json,application/vnd.openxmlformats-officedocument.wordprocessingml.document';inp.style.display='none';inp.onchange=()=>importFiles([...inp.files]);lab.append(inp);a.append(lab);
  a.append(btn('Close','',closeModal));box.append(a);
  box.append(el('p','hint','Pick several files at once if you like. A .json backup keeps every sermon’s topics and preaching dates, and importing the same backup twice updates entries instead of copying them. Importing a Word file that’s already in your library just adds its creation date. Older .doc files need to be saved as .docx first.'));
 });
}
const cleanId=id=>/^[A-Za-z0-9_-]{1,80}$/.test(String(id||''))?String(id):newId();
function cleanEntry(o){const now=new Date().toISOString();return{type:o.type==='note'?'note':'sermon',title:String(o.title||'Untitled').slice(0,300),date:ISO.test(o.date||'')?o.date:'',speaker:String(o.speaker||'').slice(0,200),passages:String(o.passages||'').slice(0,500),tags:splitTags(Array.isArray(o.tags)?o.tags.join(','):o.tags),preached:cleanPreached(o.preached),...(ISO.test(o.fileCreated||'')?{fileCreated:o.fileCreated}:{}),...(ISO.test(o.fileModified||'')?{fileModified:o.fileModified}:{}),body:String(o.body||''),created:String(o.created||now),updated:/^\d{4}-\d{2}-\d{2}T/.test(o.updated||'')?o.updated:now}}
function fromText(name,text){
 text=String(text).replace(/\r/g,'');
 const dm=name.match(/(\d{4})[-_.](\d{2})[-_.](\d{2})/);
 let base=name.replace(/\.[^.]+$/,'').replace(/(\d{4})[-_.](\d{2})[-_.](\d{2})/,' ').replace(/(\d)\s*_\s*(\d)/g,'$1:$2').replace(/_+/g,' ').replace(/\s+/g,' ').trim();
 let title=base,passages='';
 const fn=scan(base)[0];
 if(fn){passages=fn.refs.map(fmt).join('; ');title=(base.slice(0,fn.start)+passages+base.slice(fn.end)).replace(/\s+/g,' ').trim()}
 const h=text.match(/^\s*#\s+(.+)/);if(h){title=h[1].trim();text=text.replace(/^\s*#\s+.+\n?/,'')}
 const lab=text.slice(0,1500).match(/\b(?:main text|text|passage|scripture|focal passage|reading)\b\s*[:\-–]\s*([^\n]{0,80})/i),lr=lab&&scan(lab[1])[0];
 if(lr&&(!passages||(fn.refs.every(r=>r.v1==null)&&lr.refs.every(r=>fn.refs.some(q=>overlap(q,r))))))passages=lr.refs.map(fmt).join('; ');
 if(!passages){const first=scan(title+'\n'+text.slice(0,600),{strict:true})[0];if(first)passages=first.refs.map(fmt).join('; ')}
 return{type:/note/i.test(name)?'note':'sermon',title:title||'Untitled',date:dm?`${dm[1]}-${dm[2]}-${dm[3]}`:'',speaker:'',passages,tags:[],body:text.trim()};
}
async function importFiles(files){
 if(!files.length)return;if(offBlock())return;closeModal();let ok=0,bad=0,skipped=0,i=0,upd=0;
 for(const f of files){
  i++;toast(files.length>1?`Importing ${i} of ${files.length}…`:'Importing…');
  try{let items=[];
   if(/\.docx$/i.test(f.name)){const buf=await f.arrayBuffer(),body=docxToText(await docxXml(buf));if(!body.trim())throw new Error('empty');
    const fd=await docxDates(buf),same=findSame(body);
    if(same){const ch={updated:new Date().toISOString()};if(fd.created){ch.fileCreated=fd.created;if(!same.date)ch.date=fd.created}if(fd.modified)ch.fileModified=fd.modified;
     try{await updateDoc(same.id,ch);upd++}catch(e){bad++}continue}
    const doc=cleanEntry(fromText(f.name,body));if(fd.created){doc.fileCreated=fd.created;if(!doc.date)doc.date=fd.created}if(fd.modified)doc.fileModified=fd.modified;items=[{id:newId(),doc}]}
   else{const text=await f.text();
    if(/\.json$/i.test(f.name)||/^\s*[\[{]/.test(text)){const j=JSON.parse(text);const arr=Array.isArray(j)?j:(j.entries||[]);items=arr.filter(x=>x&&typeof x==='object').map(x=>({id:cleanId(x.id),doc:cleanEntry(x)}))}
    else items=[{id:newId(),doc:cleanEntry(fromText(f.name,text))}];}
   for(const it of items){if(it.doc.body.length>400000){skipped++;continue}const had=!!byId(it.id);try{await putDoc(it.id,it.doc,true);had?upd++:ok++}catch(e){bad++;if(/not set up|sign-in ran out/.test(friendly(e))){toast(friendly(e));renderAll();return}}}
  }catch(e){bad++}
 }
 renderAll();
 toast(`Imported ${ok} ${ok===1?'entry':'entries'}`+(upd?`, updated ${upd} already in your library`:'')+(skipped?`, ${skipped} too long to save`:'')+(bad?`, ${bad} couldn’t be read`:''));
}

/* ---------- Word (.docx) reading, no outside libraries ---------- */
async function docxXml(buf,want='word/document.xml'){
 const u=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder();let e=-1;
 for(let i=u.length-22;i>=Math.max(0,u.length-66000);i--){if(dv.getUint32(i,true)===0x06054b50){e=i;break}}
 if(e<0)throw new Error('not a Word file');
 const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true),hit=null;
 for(let k=0;k<n&&p+46<=u.length;k++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true);
  if(td.decode(u.subarray(p+46,p+46+nl))===want){hit={m:dv.getUint16(p+10,true),cs:dv.getUint32(p+20,true),off:dv.getUint32(p+42,true)};break}
  p+=46+nl+xl+cl;
 }
 if(!hit)throw new Error(want==='word/document.xml'?'not a Word file':'missing part');
 const lo2=hit.off,start=lo2+30+dv.getUint16(lo2+26,true)+dv.getUint16(lo2+28,true),data=u.subarray(start,start+hit.cs);
 if(hit.m===0)return td.decode(data);
 if(hit.m!==8||typeof DecompressionStream==='undefined')throw new Error('unsupported');
 return await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
function docxToText(xml){
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 const near=(n,name)=>{while(n&&n.localName!==name)n=n.parentNode;return n};
 const out=[];
 for(const p of [...doc.getElementsByTagName('*')].filter(x=>x.localName==='p')){
  let t='';
  for(const x of p.getElementsByTagName('*')){
   if(near(x.parentNode,'p')!==p)continue;
   if(x.localName==='t')t+=x.textContent;else if(x.localName==='tab')t+='\t';else if(x.localName==='br'||x.localName==='cr')t+='\n';
  }
  t=t.replace(/[ \t]+\n/g,'\n').trim();
  let style='',list=false;
  for(const x of p.getElementsByTagName('*')){if(x.localName==='pStyle'&&near(x.parentNode,'p')===p)style=x.getAttribute('w:val')||'';if(x.localName==='numPr'&&near(x.parentNode,'p')===p)list=true}
  const kind=!t?'blank':/^(title|subtitle|heading ?[1-4])$/i.test(style)?'h':list?'li':'p';
  out.push({kind,t});
 }
 let s='',prev='blank';
 for(const o of out){
  if(o.kind==='blank'){prev='blank';continue}
  const line=o.kind==='h'?'# '+o.t.replace(/\n/g,' '):o.kind==='li'?'- '+o.t.replace(/\n/g,' '):o.t;
  s+=(s?(o.kind==='li'&&prev==='li'?'\n':'\n\n'):'')+line;prev=o.kind;
 }
 return s.replace(/\n{3,}/g,'\n\n');
}
function docxDates(buf){return docxXml(buf,'docProps/core.xml').then(x=>{const g=t=>{const m=x.match(new RegExp('<dcterms:'+t+'[^>]*>([^<]+)<'));if(!m)return'';const d=new Date(m[1].trim());if(isNaN(d)||d.getFullYear()<1990)return'';return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};return{created:g('created'),modified:g('modified')}}).catch(()=>({}))}
const normBody=t=>String(t||'').toLowerCase().replace(/[#*•\-]/g,' ').replace(/\s+/g,' ').trim();
function findSame(body){const a=normBody(body),b=normBody(String(body).replace(/^\s*#\s+.+\n?/,''));if(b.length<40)return null;return S.entries.find(e=>{const n=normBody(e.body);return n===a||n===b})||null}

function renamePlace(old){
 if(offBlock())return;
 modal(box=>{box.append(el('h2',null,'Rename this place'),el('p',null,'This changes “'+old+'” on every sermon that lists it. You can also type the name of another place to combine the two.'));
  const inp=el('input');inp.type='text';inp.value=old;inp.autocomplete='off';inp.style.cssText='width:100%;font-size:16px;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);margin-top:6px';box.append(inp);
  const a=el('div','acts');a.append(btn('Save new name','main',async()=>{const nw=inp.value.trim().slice(0,120);if(!nw||nw===old){closeModal();return}closeModal();
   const lo3=old.toLowerCase(),hits=S.entries.filter(e=>(e.preached||[]).some(x=>String(x.place||'').toLowerCase()===lo3));let n=0,bad=0;
   for(const e of hits){const pre=cleanPreached((e.preached||[]).map(x=>String(x.place||'').toLowerCase()===lo3?{...x,place:nw}:x));try{await updateDoc(e.id,{preached:pre,updated:new Date().toISOString()});n++}catch(err){bad++}}
   if(S.place===lo3)S.place=nw.toLowerCase();renderAll();
   toast(`Renamed on ${n} ${n===1?'sermon':'sermons'}`+(bad?`, ${bad} couldn’t be changed`:''));}),btn('Cancel','',closeModal));box.append(a);
  setTimeout(()=>inp.focus(),50);
 });
}

/* ---------- topic suggestions (never saved without a tap) ---------- */
const THEMES=[['Grace',/\bgrace\b/g],['Faith',/\bfaith(ful)?\b/g],['Prayer',/\bpray(er|ing|ed|s)?\b/g],['Love',/\blov(e|ed|es|ing)\b/g],['Forgiveness',/\bforgiv(e|en|eness|ing)\b/g],['Repentance',/\brepent(ance|ed|ing)?\b/g],['Salvation',/\bsav(ed|ior|iour)\b|\bsalvation\b/g],['Holiness',/\bholi(ness)?\b|\bholy\b/g],['Obedience',/\bobe(y|yed|dience|dient)\b/g],['Humility',/\bhumb(le|led|ly)\b|\bhumility\b/g],['Pride',/\bpride|proud\b/g],['Anger',/\bang(er|ry)\b|\bwrath\b/g],['Temptation',/\btempt(ed|ation|er)?\b/g],['Marriage',/\bmarri(age|ed)\b|\bhusband|\bwife\b/g],['Divorce',/\bdivorc/g],['Purity',/\bpur(e|ity)\b|\blust\b/g],['Generosity',/\bgener(ous|osity)\b|\bgiving\b|\balms\b/g],['Money and possessions',/\bmoney\b|\bwealth\b|\btreasure/g],['Kingdom of God',/\bkingdom\b/g],['Righteousness',/\brighteous(ness)?\b/g],['The law',/\bthe law\b|\bcommandment/g],['Holy Spirit',/\bholy spirit\b|\bspirit\b/g],['Worship',/\bworship/g],['Thanksgiving',/\bthank(s|ful|fulness|sgiving)\b|\bgratitude\b/g],['Second coming',/\breturn\b|\bsecond coming\b|\bready\b/g],['Loving enemies',/\benem(y|ies)\b/g],['Discipleship',/\bdisciple(s|ship)?\b|\bfollow(ers|ing)? (jesus|christ|him)\b/g],['Witness',/\bwitness|\blight of the world\b|\bsalt\b/g],['Suffering',/\bsuffer(ing|ed)?\b|\btrial(s)?\b/g],['Hope',/\bhope\b/g],['Peace',/\bpeace\b/g],['Joy',/\bjoy\b/g],['Fear',/\bfear\b|\bafraid\b/g],['Sin',/\bsin(s|ful|ned)?\b/g],['Hypocrisy',/\bhypocri/g],['Truth',/\btruth|\bhonest/g],['Church',/\bchurch\b|\bbelievers\b/g],['Family',/\bfamily|\bfather and mother\b|\bchildren\b/g]];
function keywordTopics(e,have){const t=((e.title||'')+'\n'+(e.body||'')).toLowerCase();return THEMES.map(([n,rx])=>[n,(t.match(rx)||[]).length]).filter(([n,c])=>c>=3&&!have.has(tagKey(n))).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0])}
function cleanSugg(arr,have){const out=[],seen=new Set(have);for(const x of Array.isArray(arr)?arr:[]){const t=canonTag(String(x||'').replace(/^#\s*/,'').trim().slice(0,40));const k=tagKey(t);if(t&&k&&!seen.has(k)){seen.add(k);out.push(t)}if(out.length>=6)break}return out}
const allTopics=()=>[...(S.topicCounts||new Map()).values()].map(o=>o.d);
async function suggestTopics(list){
 const res=new Map();
 if(CFG&&CFG.topics==='ai'){
  try{
   for(let i=0;i<list.length;i+=6){
    const part=list.slice(i,i+6),cut=list.length===1?8000:3500;
    const{data,error}=await sb.functions.invoke('suggest-topics',{body:{existing:allTopics(),sermons:part.map(e=>({id:e.id,title:e.title||'',passages:e.passages||'',tags:e.tags||[],body:String(e.body||'').slice(0,cut)}))}});
    if(error)throw error;
    for(const o of Array.isArray(data)?data:[]){if(o&&part.some(e=>e.id===String(o.id)))res.set(String(o.id),o.topics)}
   }
  }catch(err){toast('Topic suggestions came from a word scan this time.')}
 }
 for(const e of list){const have=new Set((e.tags||[]).map(tagKey));let t=cleanSugg(res.get(e.id),have);if(!t.length)t=keywordTopics(e,have);res.set(e.id,t)}
 return res;
}
async function addTags(e,tags){const cur=byId(e.id)||e;const merged=splitTags([...(cur.tags||[]),...tags].join(','));try{await updateDoc(e.id,{tags:merged,updated:new Date().toISOString()});return true}catch(err){toast(friendly(err));return false}}
const SG=new Map();
function suggChips(box,e,list,onAdd){const c=el('div','chips');list.forEach(t=>{const b=el('button','chip ref','+ '+t);b.type='button';b.onclick=()=>onAdd([t]);c.append(b)});box.append(c)}
function renderSuggestBox(box,e){
 box.textContent='';const sg=SG.get(e.id);
 if(!sg){const b=btn('Suggest topics','',async()=>{b.disabled=true;b.textContent='Reading the sermon…';const r=await suggestTopics([e]);SG.set(e.id,r.get(e.id)||[]);renderSuggestBox(box,e)});b.style.marginTop='10px';box.append(b);return}
 if(!sg.length){box.append(el('p','hint','No new topics to suggest for this one.'));return}
 const p=el('div','banner');p.style.display='block';p.append(el('div',null,'Suggested topics. Tap one to add it, or skip them.'));
 suggChips(p,e,sg,async ts=>{if(await addTags(e,ts)){SG.set(e.id,(SG.get(e.id)||[]).filter(x=>!ts.includes(x)));fillFilters();renderReader()}});
 const a=el('div','chips');a.append(btn('Add all','main',async()=>{if(await addTags(e,sg)){SG.set(e.id,[]);fillFilters();renderReader()}}),btn('Skip','',()=>{SG.set(e.id,[]);box.textContent=''}));p.append(a);box.append(p);
}
function edAi(){
 const box=F('ed-ai');if(!box)return;box.textContent='';
 const b=btn('Suggest topics from the text','',async()=>{b.disabled=true;b.textContent='Reading the text…';const f=readForm();const tmp={id:'draft',title:f.title,passages:f.passages,body:f.body,tags:splitTags(f.tags)};const r=await suggestTopics([tmp]);const list=r.get('draft')||[];box.textContent='';
  if(!list.length){box.append(el('p','hint','No new topics to suggest yet.'));return}
  box.append(el('p','hint','Tap a topic to add it. Nothing is saved until you tap Save.'));
  suggChips(box,tmp,list,ts=>{const cur=F('f-tags').value.trim().replace(/,\s*$/,'');F('f-tags').value=(cur?cur+', ':'')+ts.join(', ');F('f-tags').dispatchEvent(new Event('input',{bubbles:true}));[...box.querySelectorAll('.chip')].forEach(c=>{if(ts.includes(c.textContent.slice(2)))c.remove()})});
 });
 b.style.marginTop='8px';box.append(b);
}
let bulkRunning=false;
function renderBulk(box){
 box.textContent='';
 const pending=S.entries.filter(e=>(SG.get(e.id)||[]).length);
 if(!pending.length){
  const b=btn(bulkRunning?'Reading your sermons…':'Suggest topics for every sermon','',async()=>{if(bulkRunning)return;bulkRunning=true;renderBulk(box);const r=await suggestTopics(S.entries.slice());r.forEach((v,k)=>SG.set(k,v));bulkRunning=false;const n=[...r.values()].filter(v=>v.length).length;if(!n)toast('No new topics to suggest.');renderIndex()});
  b.disabled=bulkRunning;box.append(b,el('p','hint','You’ll see the suggestions first. Nothing is added until you tap it.'));return}
 const wrap=el('div','banner');wrap.style.display='block';wrap.append(el('div',null,'Suggested topics for '+pending.length+(pending.length===1?' sermon':' sermons')+'. Tap one to add it.'));
 pending.forEach(e=>{const row=el('div','book');row.append(el('b',null,e.title||'Untitled'));const list=SG.get(e.id);suggChips(row,e,list,async ts=>{if(await addTags(e,ts)){SG.set(e.id,(SG.get(e.id)||[]).filter(x=>!ts.includes(x)));fillFilters();renderIndex()}});const a=el('div','chips');a.append(btn('Add all','',async()=>{if(await addTags(e,list)){SG.set(e.id,[]);fillFilters();renderIndex()}}),btn('Skip','',()=>{SG.set(e.id,[]);renderIndex()}));row.append(a);wrap.append(row)});
 const done=btn('Skip the rest','',()=>{pending.forEach(e=>SG.set(e.id,[]));renderIndex()});done.style.marginTop='10px';wrap.append(done);
 box.append(wrap);
}

/* ---------- upcoming preaching schedule ---------- */
const fromSched=r=>({id:r.id,date:r.date||'',time:r.time||'',place:r.place||'',sermonId:r.sermon_id||'',note:r.note||'',updated:r.updated||''});
const schedKey=x=>x.date+'|'+(x.time||'');
function upcoming(){const t=today();return S.sched.filter(x=>x.date>=t).sort((a,b)=>schedKey(a).localeCompare(schedKey(b)))}
function pastSched(){const t=today();return S.sched.filter(x=>x.date<t).sort((a,b)=>schedKey(b).localeCompare(schedKey(a)))}
const dayDate=d=>{if(!d)return'';const[y,m,dd]=d.split('-').map(Number);return new Date(y,m-1,dd).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'})};
function daysUntil(d){const[y,m,dd]=d.split('-').map(Number),[a,b,c]=today().split('-').map(Number);return Math.round((Date.UTC(y,m-1,dd)-Date.UTC(a,b-1,c))/864e5)}
function whenWords(d){const n=daysUntil(d);return n===0?'Today':n===1?'Tomorrow':n<0?(n===-1?'Yesterday':(-n)+' days ago'):'In '+n+' days'}
function hasPreached(x){const e=x.sermonId&&byId(x.sermonId);return!!e&&preachedList(e).some(p=>p.date===x.date)}
function renderNext(){
 const box=$('#nextbar');if(!box)return;box.textContent='';const n=upcoming()[0];if(!n||!S.loaded)return;
 const b=el('button','nextbtn');b.type='button';b.onclick=()=>setView('up');
 b.append(el('span','k','Next time you preach'),el('span','v',dayDate(n.date)+(n.place?' at '+n.place:'')),el('span','w',whenWords(n.date)+(n.sermonId&&byId(n.sermonId)?' · '+byId(n.sermonId).title:' · No sermon chosen yet')));
 box.append(b);
}
function schedCard(x,past){
 const c=el('div','sched'+(past?' past':''));const top=el('div','row');
 top.append(el('span','badge'+(past?'':' sermon'),past?dayDate(x.date):whenWords(x.date)));c.append(top);
 c.append(el('span','t',past?(x.place||'No place given'):dayDate(x.date)));
 const sub=[past?'':x.place,x.time].filter(Boolean).join(' · ');if(sub)c.append(el('span','s',sub));
 const e=x.sermonId&&byId(x.sermonId);
 if(e){const b=el('button','chip ref',e.title||'Untitled');b.type='button';b.title='Open this sermon';b.onclick=()=>openEntry(e.id);const w=el('div','chips');w.append(b);c.append(w)}
 else c.append(el('span','s',past?'No sermon was chosen':'No sermon chosen yet'));
 if(x.note){const nt=el('p','note');nt.textContent=x.note;c.append(nt)}
 const a=el('div','chips');a.append(btn(past?'Edit':'Edit or choose sermon','',()=>openSchedEditor(x)));
 if(past&&e&&!hasPreached(x))a.append(btn('Add to preaching history','main',()=>markPreached(x)));
 else if(past&&e)a.append(el('span','hint','In this sermon’s preaching history'));
 c.append(a);return c;
}
let showPast=false;
function renderUpcoming(){
 const box=$('#up');box.textContent='';
 const head=el('div','uphead');head.append(el('h3',null,'Where you’re preaching next'),btn('+ Add a date','main',()=>openSchedEditor({})));box.append(head);
 box.append(el('p','hint','Reminders for these dates are under Account at the top.'));
 if(S.schedErr){box.append(el('p','hint','Your schedule couldn’t load. Pull down or reopen the app to try again.'));return}
 const up=upcoming();
 if(!up.length){const em=el('div','empty');em.append(el('p',null,'Nothing scheduled yet. Add the next date you’re booked to preach, even before you’ve picked the sermon.'));box.append(em)}
 else{box.append(el('p','hint',up.length===1?'1 date coming up':up.length+' dates coming up, soonest first'));up.forEach(x=>box.append(schedCard(x,false)))}
 const pa=pastSched();
 if(pa.length){const t=btn((showPast?'Hide':'Show')+' past dates ('+pa.length+')','',()=>{showPast=!showPast;renderUpcoming()});t.style.marginTop='22px';box.append(t);
  if(showPast){box.append(el('p','hint','Dates that have gone by. If you preached a sermon you chose, add it to that sermon’s preaching history with one tap.'));pa.forEach(x=>box.append(schedCard(x,true)))}}
}
function schedPlaces(){const m=new Map();for(const o of (S.placeCounts||new Map()).values())m.set(o.d.toLowerCase(),{d:o.d,n:o.n});for(const x of S.sched)if(x.place){const k=x.place.toLowerCase(),o=m.get(k)||{d:x.place,n:0};o.n++;m.set(k,o)}return[...m.values()].sort((a,b)=>b.n-a.n).slice(0,12)}
function openSchedEditor(x){
 if(offBlock())return;
 modal(box=>{
  box.append(el('h2',null,x.id?'Edit this date':'Add a date to preach'));
  const f=el('form');f.noValidate=true;f.className='sform';
  const d=field(f,'sc-date','Date','date',{value:x.date||''});
  const tm=field(f,'sc-time','Time (optional)','text',{value:x.time||'',placeholder:'e.g. 11:00 a.m.',autocomplete:'off'});
  const pl=field(f,'sc-place','Place','text',{value:x.place||'',placeholder:'Type any church or place',autocomplete:'off'});
  const chips=el('div','chips');schedPlaces().forEach(o=>{const b=el('button','chip','+ '+o.d);b.type='button';b.onclick=()=>{pl.value=o.d};chips.append(b)});f.append(chips);
  const sl=el('label',null,'Sermon (optional)');sl.htmlFor='sc-sermon';const se=el('select');se.id='sc-sermon';se.add(new Option('Not chosen yet',''));
  S.entries.filter(e=>e.type==='sermon').sort((a,b)=>(a.title||'').localeCompare(b.title||'')).forEach(e=>{const lp=meta(e).last;se.add(new Option((e.title||'Untitled')+(lp&&lp.date?' (last preached '+niceDate(lp.date)+')':''),e.id))});
  se.value=x.sermonId&&byId(x.sermonId)?x.sermonId:'';f.append(sl,se);
  const nl=el('label',null,'Note (optional)');nl.htmlFor='sc-note';const nt=el('textarea');nt.id='sc-note';nt.value=x.note||'';nt.placeholder='Anything to remember, like who to contact or what they asked for';nt.maxLength=1000;f.append(nl,nt);
  const err=el('p','hint');err.style.color='var(--bad)';f.append(err);
  const a=el('div','acts');const ok=el('button','btn main','Save');ok.type='submit';a.append(ok);
  if(x.id)a.append(btn('Delete this date','danger',()=>confirmSchedDelete(x)));
  a.append(btn('Cancel','',closeModal));f.append(a);
  f.onsubmit=async ev=>{ev.preventDefault();err.textContent='';if(!ISO.test(d.value)){err.textContent='Pick a date first.';return}
   const row={date:d.value,time:tm.value.trim().slice(0,40),place:pl.value.trim().slice(0,120),sermon_id:se.value||null,note:nt.value.trim().slice(0,1000),updated:new Date().toISOString()};
   ok.disabled=true;ok.textContent='Saving…';
   try{const q=x.id?sb.from('schedule').update(row).eq('id',x.id):sb.from('schedule').insert(row);const{data,error}=await q.select('id,date,time,place,sermon_id,note,updated').single();if(error)throw error;
    const item=fromSched(data),i=S.sched.findIndex(y=>y.id===item.id);if(i<0)S.sched.push(item);else S.sched[i]=item;closeModal();renderAll();toast('Saved')}
   catch(e2){ok.disabled=false;ok.textContent='Save';err.textContent=/schedule/.test(String(e2&&e2.message))&&/does not exist|schema cache/.test(String(e2&&e2.message))?'The schedule isn’t set up in your library yet.':friendly(e2)}};
  box.append(f);
 });
}
function confirmSchedDelete(x){
 if(offBlock())return;
 modal(box=>{box.append(el('h2',null,'Delete this date?'),el('p',null,dayDate(x.date)+(x.place?' at '+x.place:'')+' will come off your schedule. Your sermons and their preaching history stay as they are.'));
  const a=el('div','acts');a.append(btn('Delete date','danger',async()=>{closeModal();try{const{error}=await sb.from('schedule').delete().eq('id',x.id);if(error)throw error;S.sched=S.sched.filter(y=>y.id!==x.id);renderAll();toast('Deleted')}catch(err){toast(friendly(err))}}),btn('Keep it','',closeModal));box.append(a)});
}
async function markPreached(x){
 if(offBlock())return;
 const e=byId(x.sermonId);if(!e)return;
 try{await updateDoc(e.id,{preached:cleanPreached([...preachedList(e),{date:x.date,place:x.place}]),updated:new Date().toISOString()});renderAll();toast('Added to “'+(e.title||'Untitled')+'”')}catch(err){toast(friendly(err))}
}

/* ---------- phone reminders (Web Push from the Home Screen app) ---------- */
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let swReg=null,pushKey=null,pushState='unknown',pushBusy=false;
async function getReg(){if(swReg)return swReg;await navigator.serviceWorker.register('sw.js',{updateViaCache:'none'});swReg=await navigator.serviceWorker.ready;return swReg}
async function getKey(){if(pushKey)return pushKey;const{data,error}=await sb.functions.invoke('send-reminders',{body:{action:'key'}});if(error||!data||!data.publicKey)throw error||new Error('no key');return pushKey=data.publicKey}
const keyBytes=k=>{const t=k.replace(/-/g,'+').replace(/_/g,'/');const s=atob(t+'='.repeat((4-t.length%4)%4));return Uint8Array.from(s,c=>c.charCodeAt(0))};
const b64=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function sameKey(sub,key){try{const k=sub.options&&sub.options.applicationServerKey;return!k||b64(k)===key}catch(e){return true}}
async function saveSub(sub){const j=sub.toJSON();const{error}=await sb.from('push_subs').upsert({endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,device:String(navigator.userAgent||'').slice(0,200)},{onConflict:'endpoint'});if(error)throw error}
async function refreshPush(){
 if(!pushOK()){pushState=isIOS()&&!standalone()?'needs-home':'unsupported';renderPushBox();return}
 if(Notification.permission==='denied'){pushState='denied';renderPushBox();return}
 try{const reg=await getReg();const sub=await reg.pushManager.getSubscription();pushState=sub?'on':'off';renderPushBox();getKey().catch(()=>{});if(sub)saveSub(sub).catch(()=>{})}
 catch(e){pushState='off';renderPushBox()}
}
async function turnOnPush(){
 if(pushBusy||offBlock())return;pushBusy=true;renderPushBox();
 try{
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){pushState=perm==='denied'?'denied':'off';return}
  const reg=await getReg(),key=await getKey();let sub=await reg.pushManager.getSubscription();
  if(sub&&!sameKey(sub,key)){await sub.unsubscribe();sub=null}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(key)});
  await saveSub(sub);pushState='on';toast('Reminders are on for this device');
 }catch(err){toast('Reminders couldn’t be turned on: '+(err&&err.message||err))}
 finally{pushBusy=false;renderPushBox()}
}
async function turnOffPush(){
 if(pushBusy||offBlock())return;pushBusy=true;renderPushBox();
 try{const reg=await getReg(),sub=await reg.pushManager.getSubscription();if(sub){const ep=sub.endpoint;await sub.unsubscribe();await sb.from('push_subs').delete().eq('endpoint',ep)}pushState='off';toast('Reminders are off for this device')}
 catch(err){toast(friendly(err))}finally{pushBusy=false;renderPushBox()}
}
async function testPush(){
 if(pushBusy||offBlock())return;pushBusy=true;renderPushBox();
 try{const{data,error}=await sb.functions.invoke('send-reminders',{body:{action:'test'}});if(error)throw error;
  toast(data&&data.sent?'Test sent. It should show up in a few seconds.':'No device got it. Try Turn off, then turn reminders on again.')}
 catch(err){toast('The test couldn’t be sent: '+(err&&err.message||err))}finally{pushBusy=false;renderPushBox()}
}
function renderPushBox(){
 const box=$('#pushbox');if(!box)return;box.textContent='';
 const p=el('div','banner');p.style.display='block';const a=el('div','chips');
 const say=t=>p.append(el('div',null,t));
 if(pushState==='needs-home')say('Phone reminders work from the Home Screen app. Open Sermons from its Home Screen icon, then turn them on here in Account.');
 else if(pushState==='unsupported')say('This browser can’t show reminders. On iPhone, open Sermons from its Home Screen icon.');
 else if(pushState==='denied')say('Notifications are off for Sermons on this device. You can turn them on in iPhone Settings, under Notifications, then Sermons.');
 else if(pushState==='on'){say('Reminders are on for this device. They come at 8 a.m. on the Monday, Wednesday and Friday before each date.');const t=btn(pushBusy?'Working…':'Send a test','',testPush);t.disabled=pushBusy;a.append(t,btn('Turn off','',turnOffPush))}
 else if(pushState==='off'){say('Get a reminder at 8 a.m. on the Monday, Wednesday and Friday before each date.');const t=btn(pushBusy?'Working…':'Turn on reminders','main',turnOnPush);t.disabled=pushBusy;a.append(t)}
 else say('Checking reminders…');
 if(a.childNodes.length)p.append(a);box.append(p);
}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.view==='up'&&!document.body.classList.contains('gated'))setView('up')});

/* ---------- small ui helpers ---------- */
let tT=0;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('on'),3600)}
function modal(build){closeModal();const m=el('div','modal');m.id='modal';const box=el('div');box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');build(box);m.append(box);m.onclick=e=>{if(e.target===m)closeModal()};document.body.append(m);box.querySelector('button')?.focus({preventScroll:true})}
function closeModal(){$('#modal')?.remove()}
function setView(v,noPush){if(v!=='library'&&S.view==='library'&&!noPush)pushLevel();S.view=v;document.querySelectorAll('.tabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));$('#lib').hidden=v!=='library';$('#idx').hidden=v!=='index';$('#up').hidden=v!=='up';if(v==='index')renderIndex();else if(v==='up')renderUpcoming();else renderList()}
function setQuery(q){S.q=q;S.asWords=false;$('#q').value=q;if(S.view!=='library')setView('library');else renderList();if(!isWide()){setReading(false)}window.scrollTo({top:0,behavior:'smooth'})}
function clearAll(){S.q='';$('#q').value='';S.type='all';S.book='';S.topic='';S.place='';$('#fplace').value='';$('#fbook').value='';$('#ftopic').value='';document.querySelectorAll('#type button').forEach(b=>b.classList.toggle('on',b.dataset.t==='all'));renderList()}
function renderAll(){if(user&&S.loaded&&!S.offline)saveSnapSoon();fillFilters();if(S.view==='index')renderIndex();else if(S.view==='up')renderUpcoming();else renderList();renderNext();if(!S.editing)renderReader()}
function showDraftBar(d){
 const bar=$('#draftbar');bar.textContent='';if(!d||!(d.title||d.body))return;
 const b=el('div','banner');b.append(el('span',null,'You have an unsaved draft'+(d.title?': “'+String(d.title).slice(0,60)+'”':'')+'.'),el('span','sp'));
 b.append(btn('Resume','main',()=>{bar.textContent='';openEditor(d)}),btn('Discard','',()=>{clearDraft();bar.textContent=''}));bar.append(b);
}

/* ---------- connection and sign-in screens ---------- */
function decodeRole(key){try{const p=key.split('.')[1];return JSON.parse(atob(p.replace(/-/g,'+').replace(/_/g,'/'))).role||''}catch(e){return''}}
function gate(build){document.body.classList.add('gated');const g=$('#gate');g.textContent='';build(g);hideSplash()}
function field(form,id,label,type,attrs){const l=el('label',null,label);l.htmlFor=id;const i=el('input');i.id=id;i.type=type;Object.assign(i,attrs||{});form.append(l,i);return i}
function showConnect(){
 gate(g=>{
  g.append(el('h2',null,'Connect your library'),el('p',null,'This only happens once on each device. Paste two things from your Supabase project’s settings, under API keys.'));
  const f=el('form');f.noValidate=true;
  const u=field(f,'c-url','Project URL','url',{placeholder:'https://abcdefgh.supabase.co',autocomplete:'off',autocapitalize:'off',spellcheck:false});
  const k=field(f,'c-key','Publishable key (also called anon public)','text',{placeholder:'sb_publishable_… or eyJ…',autocomplete:'off',autocapitalize:'off',spellcheck:false});
  const err=el('p','err');const b=el('button','btn main','Connect');b.type='submit';f.append(b,err);
  f.onsubmit=ev=>{ev.preventDefault();const url=u.value.trim().replace(/\/+$/,''),key=k.value.trim();
   if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)){err.textContent='The Project URL should look like https://abcdefgh.supabase.co';return}
   if(/^sb_secret_/i.test(key)||decodeRole(key)==='service_role'){err.textContent='That’s the secret key. Please use the publishable (anon public) key instead, and keep the secret one private.';return}
   if(!/^sb_publishable_/i.test(key)&&decodeRole(key)!=='anon'){err.textContent='That doesn’t look like the publishable key. It starts with sb_publishable_ or eyJ.';return}
   try{localStorage.setItem(CFG_KEY,JSON.stringify({url,key}))}catch(e){}
   boot()};
  g.append(f);
 });
}
function showSignIn(msg){
 gate(g=>{
  g.append(el('h2',null,'Sign in'),el('p',null,'Your sermons are private to your account.'));
  const f=el('form');f.noValidate=true;
  const em=field(f,'s-email','Email','email',{autocomplete:'username',autocapitalize:'off',spellcheck:false});
  const pw=field(f,'s-pass','Password','password',{autocomplete:'current-password'});
  const err=el('p','err',msg||'');const b=el('button','btn main','Sign in');b.type='submit';f.append(b,err);
  f.onsubmit=async ev=>{ev.preventDefault();err.textContent='';if(!em.value.trim()||!pw.value){err.textContent='Enter your email and password.';return}
   b.disabled=true;b.textContent='Signing in…';
   const{error}=await sb.auth.signInWithPassword({email:em.value.trim(),password:pw.value});
   b.disabled=false;b.textContent='Sign in';
   if(error){err.textContent=/invalid/i.test(error.message)?'That email and password don’t match. Try again.':friendly(error);return}
  };
  g.append(f);
  const fb=btn('Forgot password?','',async()=>{err.textContent='';const email=em.value.trim();if(!email){err.textContent='Type your email above first, then tap Forgot password.';return}
   fb.disabled=true;const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});fb.disabled=false;
   err.textContent=error?friendly(error):'If that email has a login, a reset link is on its way. Open it on this phone, then choose a new password.'});
  fb.style.cssText='margin-top:12px;width:100%';g.append(fb);
  const d=el('details');d.append(el('summary',null,'Connected to the wrong project?'));const r=btn('Change the connection','',()=>{try{localStorage.removeItem(CFG_KEY)}catch(e){}location.reload()});r.style.marginTop='8px';d.append(r);g.append(d);
 });
}
function openAccount(){
 modal(box=>{box.append(el('h2',null,'Account'),el('p',null,'Signed in as '+(user?.email||'you')+'.'));if(S.offline)box.append(el('p','hint','You’re offline. This phone is showing the copy it saved'+(S.snapAt?' on '+new Date(S.snapAt).toLocaleString():'')+'.'));
  const a=el('div','acts');
  a.append(btn('Refresh library','',()=>{closeModal();if(S.offline){tryOnline(true);return}reload().then(()=>{if(!S.offline)toast('Up to date')})}));
  a.append(btn('Change password','',()=>{closeModal();askNewPassword(false)}));
  a.append(btn('Sign out','danger',async()=>{closeModal();await snapClear();if(!sb){try{localStorage.removeItem('sl-auth')}catch(e){}location.reload();return}const{error}=await sb.auth.signOut(S.offline||navigator.onLine===false?{scope:'local'}:undefined);if(error)await sb.auth.signOut({scope:'local'})}));
  a.append(btn('Close','',closeModal));box.append(a);
  box.append(el('h3',null,'Reminders'));const pb=el('div');pb.id='pushbox';box.append(pb);renderPushBox();refreshPush();
  box.append(el('p','hint','On iPhone, open this page in Safari, tap Share, then Add to Home Screen, and it opens full screen like an app.'));box.append(el('p','hint','App version '+APP_VERSION+'. Updates load on their own when you open the app. This phone keeps a copy of your library, so you can read it with no internet.'));
 });
}
function askNewPassword(fromLink){
 if(!fromLink&&offBlock())return;
 modal(box=>{box.append(el('h2',null,fromLink?'Choose a new password':'Change password'),el('p',null,'Use at least 8 characters.'));
  const f=el('form');f.noValidate=true;
  const p1=field(f,'np1','New password','password',{autocomplete:'new-password'});
  const p2=field(f,'np2','Type it again','password',{autocomplete:'new-password'});
  [p1,p2].forEach(i=>i.style.cssText='width:100%;font-size:16px;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card)');
  const err=el('p','hint');err.style.color='var(--bad)';
  const a=el('div','acts');const ok=el('button','btn main','Save new password');ok.type='submit';a.append(ok,btn('Cancel','',closeModal));f.append(err,a);
  f.onsubmit=async ev=>{ev.preventDefault();if(p1.value.length<8){err.textContent='Use at least 8 characters.';return}if(p1.value!==p2.value){err.textContent='The two passwords don’t match.';return}
   ok.disabled=true;ok.textContent='Saving…';const{error}=await sb.auth.updateUser({password:p1.value});ok.disabled=false;ok.textContent='Save new password';
   if(error){err.textContent=friendly(error);return}closeModal();toast('Your new password is saved. Use it next time you sign in.')};
  box.append(f);setTimeout(()=>p1.focus(),50);
 });
}
let lv=0,skipPop=false,edFromEntry=false;
function pushLevel(){try{history.pushState({sl:Date.now()},'');lv++}catch(e){}}
function leaveEditor(){setTimeout(maybeApplyPending,0);const id=S.editing&&S.editing.id;S.editing=null;if(id&&byId(id)&&!isWide())openEntry(id,true);else if(id&&byId(id))openEntry(id,true);else{S.openId=null;placeholder();setReading(false)}}
function goUp(){
 if($('#modal')){closeModal();return true}
 if(S.editing){leaveEditor();return true}
 if(document.body.classList.contains('reading')){closeReaderNow();return true}
 if(S.view!=='library'){setView('library',true);return true}
 return false;
}
/* a level with nothing left to close (say the sermon was deleted) passes the back on, so no swipe is wasted */
window.addEventListener('popstate',()=>{if(lv>0)lv--;if(skipPop){skipPop=false;return}if(document.body.classList.contains('gated'))return;if(!goUp())history.back()});
function enterApp(){
 document.body.classList.remove('gated');$('#gate').textContent='';
 const h=decodeURIComponent((location.hash||'').slice(1));if(h&&/^[A-Za-z0-9_-]{1,80}$/.test(h))S.openId=h;
 let local=null;try{local=JSON.parse(localStorage.getItem('sl-draft')||'null')}catch(e){}
 if(local)showDraftBar(local);
 if(!S.offline){S.loaded=false;renderList()}
 const wantUp=/[?&]view=up/.test(location.search);if(wantUp){try{history.replaceState(history.state,'',location.pathname+location.hash)}catch(e){}}
 refreshPush();
 const was=S.openId;
 load().then(()=>{if(wantUp)setView('up');if(S.openId&&byId(S.openId)&&!S.editing&&(!document.body.classList.contains('reading')||S.openId!==was))openEntry(S.openId);hideSplash()}).catch(err=>{if(goOffline(err))return;S.loadErr=true;renderList();hideSplash();toast(friendly(err))});
 watchdog();
}

/* ---------- events ---------- */
let qT=0;
$('#q').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{S.q=e.target.value;S.asWords=false;if(S.view!=='library')setView('library');else renderList();if(S.openId&&!S.editing&&isWide())renderReader()},150)});
$('#q').addEventListener('keydown',e=>{if(e.key==='Enter')e.target.blur()});
$('#new').onclick=()=>openEditor({});
$('#bk').onclick=openBackup;
$('#acct').onclick=openAccount;
$('#reader').addEventListener('input',onFormInput);
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>setView(b.dataset.v));
$('#type').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.type=b.dataset.t;document.querySelectorAll('#type button').forEach(x=>x.classList.toggle('on',x===b));renderList()};
$('#fbook').onchange=e=>{S.book=e.target.value;renderList()};
$('#ftopic').onchange=e=>{S.topic=e.target.value;renderList()};
$('#fplace').onchange=e=>{S.place=e.target.value;renderList()};
$('#fsort').onchange=e=>{S.sort=e.target.value;renderList()};
document.addEventListener('click',e=>{
 if(e.target.closest('#gate'))return;
 const q=e.target.closest('[data-q]');if(q){e.preventDefault();setQuery(q.dataset.q);return}
 const t=e.target.closest('[data-topic]');if(t){S.topic=t.dataset.topic;fillFilters();$('#ftopic').value=S.topic;if(S.view!=='library')setView('library');else renderList();if(!isWide())setReading(false);window.scrollTo({top:0,behavior:'smooth'});return}
 const pl=e.target.closest('[data-place]');if(pl){S.place=pl.dataset.place;fillFilters();$('#fplace').value=S.place;if(S.view!=='library')setView('library');else renderList();if(!isWide())setReading(false);window.scrollTo({top:0,behavior:'smooth'});return}
 const it=e.target.closest('.item[data-id],.rel[data-id]');if(it){if(S.editing&&!confirmLeave())return;openEntry(it.dataset.id)}
});
function confirmLeave(){const f=F('ed')&&readForm();if(!f||!(f.title||f.body))return true;toast('Your draft is kept on this device. Save or cancel it first.');return false}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if($('#modal')){closeModal();return}if(!S.editing&&document.body.classList.contains('reading'))closeReader()}
 if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')&&!document.body.classList.contains('gated')){e.preventDefault();$('#q').focus()}
});
matchMedia('(min-width:960px)').addEventListener?.('change',()=>{setReading(!!(S.openId||S.editing))});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(S.offline){tryOnline(false);return}if(user&&!S.editing&&Date.now()-lastLoad>60000)reload()});

/* ---------- updates: the Home Screen app keeps an old copy, so check for a newer one and load it ---------- */
const APP_VERSION=11;
let pendingUpdate=0,updT=0;
function showSplash(msg){let sp=$('#splash');if(!sp){sp=el('div');sp.id='splash';const i=el('div','sp-in'),im=el('img');im.src='icon-192.png';im.alt='';const d=el('div','sp-dots');d.append(el('span'),el('span'),el('span'));const m=el('div','sp-msg');m.id='splash-msg';i.append(im,el('div','sp-name','Sermons'),d,m);sp.append(i);document.body.append(sp)}
 sp.classList.remove('hide');const m=$('#splash-msg');if(m)m.textContent=msg||''}
function hideSplash(){const sp=$('#splash');if(sp&&!sp.classList.contains('hide')){sp.classList.add('hide');setTimeout(()=>{if(sp.classList.contains('hide'))sp.remove()},450)}}
setTimeout(hideSplash,20000);
function saveDraftNow(){try{if(S.editing&&F('ed'))localStorage.setItem('sl-draft',JSON.stringify({...readForm(),id:S.editing?.id||null,ts:Date.now()}))}catch(e){}}
function applyUpdate(v){
 const k='sl-upd-'+v,n=+(sessionStorage.getItem(k)||0);
 if(n>=2){showUpdBar(v,true);return} // tried twice already this session; let him tap instead of looping
 sessionStorage.setItem(k,String(n+1));
 saveDraftNow();showSplash('Updating to version '+v+'…');
 Promise.all([fetch('./?u='+v,{cache:'reload'}),fetch('version.json?t='+Date.now(),{cache:'reload'})]).catch(()=>{}).finally(()=>location.replace(location.pathname+'?u='+v+'&t='+Date.now()+location.hash));
}
function showUpdBar(v,stuck){
 const bar=$('#updbar');if(!bar)return;bar.textContent='';
 const b=el('div','banner');b.style.cssText='position:fixed;left:12px;right:12px;top:calc(10px + var(--st));z-index:55;margin:0;box-shadow:0 6px 24px rgba(0,0,0,.2)';
 b.append(el('span',null,stuck?'Version '+v+' is out, but your phone kept the old copy.':'Version '+v+' is ready. It loads as soon as you save or cancel this entry.'),el('span','sp'));
 if(stuck)b.append(btn('Update now','main',()=>{sessionStorage.removeItem('sl-upd-'+v);applyUpdate(v)}));
 bar.append(b);
}
function maybeApplyPending(){if(pendingUpdate&&!S.editing){const v=pendingUpdate;pendingUpdate=0;$('#updbar').textContent='';setTimeout(()=>applyUpdate(v),600)}}
async function checkUpdate(manual){
 try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('http '+r.status);const j=await r.json();const v=+j.v||0;
  if(v>APP_VERSION){if(S.editing){pendingUpdate=v;showUpdBar(v,false);return}if(manual)sessionStorage.removeItem('sl-upd-'+v);applyUpdate(v);return}
  if(manual)toast('You have the newest version ('+APP_VERSION+').')}
 catch(e){if(manual)toast('Couldn’t check for updates. Check your connection.')}
}
if(/[?&]u=/.test(location.search)){try{history.replaceState(history.state,'',location.pathname+location.hash)}catch(e){}}
{const vb=$('#ver');if(vb){vb.textContent='Version '+APP_VERSION+' · Check for updates';vb.onclick=()=>checkUpdate(true)}}
checkUpdate();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()});
window.addEventListener('pageshow',e=>{if(e.persisted)checkUpdate()});
setInterval(()=>{if(document.visibilityState==='visible')checkUpdate()},5*60*1000);

/* ---------- start ---------- */
let entered=false;
function boot(){
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
 CFG=readCfg();
 if(!CFG){showConnect();return}
 if(!window.supabase?.createClient){if(storedUid()){startOffline();return}gate(g=>g.append(el('h2',null,'Can’t load right now'),el('p',null,'The app needs an internet connection to open. Check your connection and try again.')));return}
 sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit',storageKey:'sl-auth'}});
 sb.auth.onAuthStateChange((ev,session)=>{
  user=session?.user||null;
  if(ev==='PASSWORD_RECOVERY'&&session)setTimeout(()=>askNewPassword(true),700);
  if(user&&!entered){entered=true;setTimeout(enterApp,0)}
  else if(!user){entered=false;
   if(ev==='SIGNED_OUT'){snapClear();S.offline=false;clearInterval(offTimer);offTimer=0;const ob=$('#offbar');if(ob)ob.textContent='';S.entries=[];S.sched=[];S.loaded=false;S.openId=null;S.editing=null;showSignIn('You’re signed out.')}
   else noSession();
  }
 });
 sb.auth.getSession().then(({data})=>{if(!data.session)noSession()}).catch(()=>noSession());
 if(navigator.onLine===false&&storedUid())startOffline();
 watchdog();
}
/* no session came back: if this phone is still signed in but can't reach Supabase, show the saved copy instead of the sign-in screen */
async function noSession(){
 if(user)return;
 if(storedUid()&&(S.offline||await probeDown())){if(!user)startOffline();return}
 if(!user&&!S.offline){S.entries=[];S.loaded=false;S.openId=null;S.editing=null;showSignIn('')}
}
/* signing in or loading can hang on a weak signal, so after a few seconds check and fall back to the saved copy */
function watchdog(){setTimeout(async()=>{if(S.loaded||S.offline||!storedUid())return;if(await probeDown()&&!S.loaded)startOffline()},4000)}
boot();
}
