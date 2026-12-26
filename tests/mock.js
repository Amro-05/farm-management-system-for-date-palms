/* Test double of the Claude artifact platform. window.__cfg (set by an earlier init script) picks what this "device" offers:
   {dict:bool, tts:bool, platSound:bool, ttsLangs:[...], tiers:[...]|null, images:bool, voices:bool, role:'owner'|'finance'|'viewer'} */
(()=>{const cfg=Object.assign({dict:true,tts:true,platSound:false,ttsLangs:['en','ar'],tiers:['default','complex','quick','inherit'],images:true,voices:true},window.__cfg||{});
const store=new Map(),subs=[];let n=0;
/* cfg.role picks who is looking: 'owner' (default), 'finance' (shared with edit access) or 'viewer' (view access).
   Writes follow the same rules as the real database: farm records owner only, finance anyone with edit access, own private data.
   Like the real database, a refused write rejects with invalid_argument. */
const ROLE=cfg.role||'owner',UID={owner:'u1',finance:'u2',viewer:'u3'}[ROLE]||'u1',LVL={owner:3,finance:2,viewer:0}[ROLE]??3;
/* levels: 0 view, 1 interact, 2 admin (edit access), 3 owner */
const NEED={palms:3,events:3,products:3,settings:3,finance:1};
window.__refused=[];
const allowed=(path)=>{const top=path.split('/')[0];if(top==='data')return path.startsWith('data/users/'+UID+'/')&&LVL>0;return LVL>=(NEED[top]??2)};
const check=(path)=>{if(!allowed(path)){window.__refused.push(path);const e=new Error('not allowed by the rules');e.code='invalid_argument';throw e}};
const snapDoc=(path)=>{const d=store.get(path);return{id:path.split('/').pop(),exists:!!d,data:()=>d&&JSON.parse(JSON.stringify(d)),metadata:{fromCache:false,hasPendingWrites:false}}};
const colDocs=(col)=>[...store.keys()].filter(k=>{const s=k.split('/');return s.slice(0,-1).join('/')===col}).sort().map(snapDoc);
const notify=()=>setTimeout(()=>subs.forEach(s=>s()),0);
const docRef=(path)=>({id:path.split('/').pop(),path,get:async()=>snapDoc(path),set:async(d)=>{check(path);store.set(path,JSON.parse(JSON.stringify(d)));notify()},update:async(d)=>{check(path);store.set(path,{...store.get(path),...d});notify()},delete:async()=>{check(path);store.delete(path);notify()},
 onSnapshot:(next)=>{const f=()=>next(snapDoc(path));subs.push(f);setTimeout(f,5);return()=>{}}});
const colRef=(path)=>({path,doc:(id)=>docRef(path+'/'+(id||('auto'+(++n)))),add:async(d)=>{const r=docRef(path+'/auto'+(++n));await r.set(d);return r},get:async()=>{const docs=colDocs(path);return{docs,size:docs.length,empty:!docs.length}},
 onSnapshot:(next)=>{const f=()=>{const docs=colDocs(path);next({docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:false,hasPendingWrites:false}})};subs.push(f);setTimeout(f,5);return()=>{}}});
const db={doc:docRef,collection:colRef};
const NAMES={u1:'Sami Test',u2:'Rana Finance',u3:'Omar Viewer'};
const user={id:async()=>UID,me:async()=>({id:UID,name:NAMES[UID]}),can:async(k)=>k==='data.write'?LVL>0:null,isOwner:async()=>ROLE==='owner',canEdit:async()=>LVL>=2,
 profiles:async(ids)=>Object.fromEntries(ids.map(i=>[i,{name:NAMES[i]||'Sami Test'}]))};
let an=0;const assets={upload:async(blob)=>({id:'asset'+String(++an).padStart(8,'0')})};
const downloads={save:async(r)=>{window.__saved={filename:r.filename,type:r.data&&r.data.type,size:r.data&&r.data.size};return{status:'saved'}}};
/* ---- the model ---- */
window.__calls=[];
const sample=async()=>({text:'ok',truncated:false});
sample.limits=async()=>{const l={maxPromptBytes:262144,tools:{maxCount:8}};if(cfg.images)l.images={maxCount:5,maxInputBytes:2e7,mediaTypes:['image/jpeg','image/png','image/webp','image/gif']};if(cfg.tiers)l.modelTiers=cfg.tiers;return l};
const LONG_EN='Here is a simple irrigation plan for next month.\n\n**Young palms (2023)** need water little and often.\n\n| Week | Litres per palm | Days |\n|---|---|---|\n| 1 | 40 | Sun, Wed |\n| 2 | 45 | Sun, Wed |\n| 3 | 45 | Sun, Tue, Thu |\n| 4 | 50 | Sun, Tue, Thu |\n\n1. Check the soil at 30 cm before each watering.\n2. Water early in the morning.\n- Keep the basin clean of weeds.\n- Watch the **new 2026 palms** closely: they dry out fast.';
const LONG_AR='هاي خطة سقاية بسيطة للشهر الجاي.\n\n**النخل الصغير (2023)** بدّه ميّ شوي وعلى دفعات.\n\n| الأسبوع | لتر لكل نخلة | الأيام |\n|---|---|---|\n| 1 | 40 | الأحد، الأربعاء |\n| 2 | 45 | الأحد، الأربعاء |\n| 3 | 45 | الأحد، الثلاثاء، الخميس |\n| 4 | 50 | الأحد، الثلاثاء، الخميس |\n\n1. افحص التربة على عمق 30 سم قبل كل سقاية.\n2. اسقي الصبح بكير.\n- خلّي الحوض نظيف من العشب.\n- انتبه عالنخل **الجديد تبع 2026**، بنشف بسرعة.';
function answer(q){const ar=/[؀-ۿ]/.test(q),l=q.toLowerCase();
 if(/compost|كمبوست/.test(l))return ar?{speak:'تمام، رح أسجّل 2 كيلو كمبوست لكل نخلة بمزرعة 1. أحفظه؟',reply:'جاهز للحفظ: كمبوست، 2 كيلو لكل نخلة بمزرعة 1. أحفظه؟',mood:'neutral',records:[{type:'manure',date:'2026-12-03',scope:{k:'farm',f:'F1'},product:'Compost',amt:2,unit:'kg'}],suggestions:['احفظ','لا تحفظ']}
  :{speak:'Okay, 2 kg of compost for every palm in Farm 1. Shall I save it?',reply:'Ready to save: compost, 2 kg per palm, Farm 1. Save it?',records:[{type:'manure',date:'2026-12-03',scope:{k:'farm',f:'F1'},product:'Compost',amt:2,unit:'kg'}],suggestions:['Save']};
 if(/remember|تذكّر|تذكر|اسمه/.test(l))return ar?{speak:'تكرم، رح أتذكّر إنه العامل اسمه أبو خالد.',reply:'تكرم، رح أتذكّر إنه العامل اسمه أبو خالد.',remember:['العامل اسمه أبو خالد'],mood:'happy'}:{speak:'Sure, I will remember that your worker is Abu Khaled.',reply:'Sure, I will remember that your worker is Abu Khaled.',remember:['The worker is called Abu Khaled']};
 if(/forget|انسى|انسا/.test(l))return{speak:ar?'خلص، نسيتها.':'Done, I have forgotten that.',reply:ar?'خلص، نسيتها.':'Done, I have forgotten that.',forget:[ar?'العامل اسمه أبو خالد':'The worker is called Abu Khaled']};
 if(/open|افتح|وريني/.test(l))return ar?{speak:'هي نخلة مزرعة 1، خط 3، نخلة 4 عالشاشة.',reply:'فتحتلك F1-03-04 عالخريطة.',open:{palm:'F1-03-04'}}:{speak:'Here is palm F1-03-04 on the map.',reply:'I opened F1-03-04 on the map.',open:{palm:'F1-03-04'}};
 if(/plan|explain|خطة|خطه|اشرح/.test(l))return ar?{speak:'آه والله، سؤال منيح. باختصار، النخل الصغير بِدّو ميّ على دفعات، وبتزيد الكمية شوَيّ كل أسبوع. حطّيتلك التفاصيل عالشاشة.',reply:LONG_AR,suggestions:['وشو بالنسبة للتسميد؟']}:{speak:'Sure. In short, young palms need water little and often, a bit more each week. I put the details on the screen.',reply:LONG_EN,suggestions:['What about fertiliser?']};
 if(/^(hi|hello|hey)|مرحبا|اهلين|أهلين|كيفك|السلام/.test(l))return ar?{speak:'أهلين وسهلين! الحمد لله منيح، وإنتَ كيفك؟',reply:'أهلين وسهلين! الحمد لله منيح، وإنتَ كيفك؟',mood:'happy'}:{speak:'Hey! I am good, thanks. How are you doing?',reply:'Hey! I am good, thanks. How are you doing?',mood:'happy'};
 return ar?{speak:'نخلة مزرعة 1، خط 3، نخلة 4 بدها 2 كيلو كمبوست و50 مل أمينو.',reply:'- F1-03-04: 2 كيلو كمبوست\n- 50 مل Amino Plus رش ورقي'}:{speak:'Palm F1-03-04 needs 2 kg of compost and 50 ml of Amino Plus this week.',reply:'- F1-03-04: 2 kg compost\n- 50 ml Amino Plus (foliar)'}}
sample.json=async(input,opts)=>{const last=input[input.length-1].content;window.__ai=input;window.__calls.push({tier:opts.modelTier,effort:opts.effort,cache:opts.cache,q:last.slice(0,80),first:input[0].content.length,images:opts.images?opts.images.length:0});
 const slow=/slow|بطيء|ببطء|wait/.test(last.toLowerCase());const out=opts.images&&opts.images.length?{speak:'Hmm, I can see sticky honeydew on the fronds. It looks like dubas bug, so I put what to do on the screen.',reply:'Most likely **dubas bug**: sticky honeydew and black sooty mould on the fronds.',mood:'concern',diagnosis:{subject:'Fronds of a young Medjool palm',healthy:false,urgency:'medium',confidence:'medium',findings:[{code:'dubas',name:'Dubas bug',likelihood:'high',signs:'Sticky honeydew, sooty mould'},{code:'mite',name:'Dust mite',likelihood:'low',signs:'No webs seen'}],actions:['Spray the approved insecticide in the early morning','Wash the fronds after a week'],checks:['Look under the fronds for nymphs'],betterPhoto:'A close-up of the underside of a frond'},records:[]}:answer(last);const txt=JSON.stringify(out);
 await new Promise((r,j)=>{const t=setTimeout(r,slow?4200:500);if(opts.signal)opts.signal.addEventListener('abort',()=>{clearTimeout(t);j({code:'cancelled'})})});
 if(opts.onText){for(let k=24;k<txt.length+24;k+=24){if(opts.signal&&opts.signal.aborted)throw{code:'cancelled'};await new Promise(r=>setTimeout(r,45));opts.onText({text:txt.slice(0,k),delta:''})}}
 await new Promise(r=>setTimeout(r,250));if(opts.signal&&opts.signal.aborted)throw{code:'cancelled'};window.__aiDoneAt=performance.now();return out};
/* ---- dictation: says window.__say when the person taps the mic again ---- */
const dictation=(()=>{let st='idle';const hp=[],hf=[],hs=[];const set=(s,r)=>{st=s;hs.forEach(h=>h(r?{state:s,reason:r}:{state:s}))};
 return{start:async(o)=>{set('starting');set('listening');setTimeout(()=>hp.forEach(h=>h({text:(window.__say||'').split(' ').slice(0,3).join(' ')})),60)},
  stop:async()=>{set('finishing');await new Promise(r=>setTimeout(r,40));hp.forEach(h=>h({text:''}));hf.forEach(h=>h({text:window.__say||'hello'}));set('idle','stopped')},active:()=>st!=='idle',
  onPartial:h=>{hp.push(h);return()=>{}},onFinal:h=>{hf.push(h);return()=>{}},onState:h=>{hs.push(h);return()=>{}}}})();
/* ---- Claude's voice: the newer reading API (lines, add, onLine, sound button) ---- */
window.__ttsLines=[];window.__ttsCalls=[];
const tts=(()=>{let st='idle',lineN=0,q=[],timer=null,sound=false;const hs=[],hl=[],hsn=[];
 const set=(s,r)=>{st=s;hs.forEach(h=>h(r?{state:s,reason:r}:{state:s}))};
 const norm=(w,o)=>(typeof w==='string'?[{text:w}]:w).map(l=>({...l,voice:l.voice||(o&&o.voice),language:l.language||(o&&o.language)}));
 function next(){if(!q.length){set('idle','completed');return}const L=q.shift();hl.forEach(h=>h({line:lineN,id:L.id}));window.__ttsLines.push({n:lineN++,id:L.id,text:L.text,voice:L.voice,language:L.language,at:Math.round(performance.now())});
  timer=setTimeout(()=>{if(L.done)L.done({playedMs:500});next()},260+L.text.length*6)}
 function take(ls,res,rej){ls.forEach(l=>l.fail=rej);ls[ls.length-1].done=res}
 function fail(reason){const old=q;q=[];clearTimeout(timer);const seen=new Set();old.forEach(l=>{if(!seen.has(l.fail)){seen.add(l.fail);l.fail({code:'stopped',reason})}})}
 const begin=()=>{set('starting');setTimeout(()=>{set('speaking');next()},40)};
 return{speak:(w,o)=>new Promise((res,rej)=>{window.__ttsCalls.push('speak');if(cfg.platSound&&!sound){rej({code:'stopped',reason:'not_granted'});return}fail('replaced');lineN=0;const ls=norm(w,o);take(ls,res,rej);q.push(...ls);begin()}),
  add:(w,o)=>new Promise((res,rej)=>{window.__ttsCalls.push('add');const ls=norm(w,o);take(ls,res,rej);const was=st!=='idle';q.push(...ls);if(!was){lineN=0;begin()}}),
  stop:async()=>{fail('stopped');if(st!=='idle')set('idle','stopped')},pause:async()=>{},resume:async()=>{},setRate:async(r)=>{window.__rate=r},
  active:()=>st!=='idle',voices:async()=>['buttery','airy','glassy','rounded'],languages:async()=>cfg.ttsLangs,
  onState:h=>{hs.push(h);return()=>{}},onLine:h=>{hl.push(h);return()=>{}},onPosition:h=>()=>{},
  soundButton:async(slot,o)=>{window.__sndSlot=slot?{id:slot.id,tone:o&&o.tone}:null;if(cfg.platSound&&slot){setTimeout(()=>hsn.forEach(h=>h({drawn:true,on:sound})),5)}return!!cfg.platSound},
  mute:async()=>{sound=false},onSound:h=>{hsn.push(h);return()=>{}},__turnOn:()=>{sound=true;hsn.forEach(h=>h({drawn:true,on:true}))}}})();
window.__tts=tts;window.__store=store;
/* hot: what the page keeps across a reload by a new version. cfg.hot is what the last page kept; window.__hotFn reads what this one keeps now */
const hot={snapshot:fn=>{window.__hotFn=fn},ready:cb=>{setTimeout(()=>cb(cfg.hot),0)}};
window.claude={use:async(name)=>({db,user,downloads,sample,assets:LVL>=2?assets:null,dictation:cfg.dict?dictation:null,tts:cfg.tts?tts:null}[name]??null),hot};
/* ---- the device's own voice ---- */
window.__utt=[];window.__vis=new Set();
window.SpeechSynthesisUtterance=class{constructor(t){this.text=t}};
const VOICES=cfg.voices==='compact'?[{name:'Majed',lang:'ar-SA',localService:true,voiceURI:'com.apple.voice.compact.ar-001.Maged'},{name:'Samantha',lang:'en-US',localService:true,voiceURI:'com.apple.voice.compact.en-US.Samantha'}]
 :cfg.voices?[{name:'Majed',lang:'ar-SA',localService:true},{name:'Majed (Enhanced)',lang:'ar-SA',localService:true},{name:'Tarik',lang:'ar-SA',localService:true},{name:'Samantha',lang:'en-US',localService:true},{name:'Daniel (Enhanced)',lang:'en-GB',localService:true}]:[];
/* like a real phone: one utterance at a time, the rest wait in a queue; cancel() drops them all and reports "interrupted" a moment later */
let cur=null,queue=[];window.__synLog=[];
const playNext=()=>{if(cur||!queue.length)return;const u=cur=queue.shift();
 setTimeout(()=>{if(cur!==u)return;window.__synLog.push({ev:'start',t:u.text.slice(0,30),at:Math.round(performance.now())});u.onstart&&u.onstart();let k=0;const n=Math.max(4,Math.round(u.text.length/10));
  const w=setInterval(()=>{if(cur!==u){clearInterval(w);return}u.onboundary&&u.onboundary({name:'word'});const s=document.querySelector('#yqBig svg');if(s)window.__vis.add(s.getAttribute('data-vis'));
   if(++k>n){clearInterval(w);cur=null;window.__synLog.push({ev:'end',t:u.text.slice(0,30),at:Math.round(performance.now())});u.onend&&u.onend();playNext()}},60)},10)};
const syn={getVoices:()=>VOICES,cancel(){const all=[cur,...queue].filter(Boolean);cur=null;queue=[];all.forEach(u=>setTimeout(()=>u.onerror&&u.onerror({error:'interrupted'}),0))},
 get speaking(){return!!cur},get pending(){return queue.length>0},
 speak(u){if(u.volume===0)return;window.__utt.push({t:u.text,v:u.voice&&u.voice.name,lang:u.lang,rate:u.rate,at:Math.round(performance.now())});queue.push(u);playNext()}};
Object.defineProperty(window,'speechSynthesis',{value:syn,configurable:true});
Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.__clip=t}},configurable:true});
})();
