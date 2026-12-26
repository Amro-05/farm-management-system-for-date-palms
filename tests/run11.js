/* Speech checks: when the filler starts, first sentence early, Stop in the middle, captions without reading marks, iPhone voice tip */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(...a);
const TK=/[ً-ِْ]/;   // vowel marks other than the shadda
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
// A) desktop with Claude's voice, Arabic
const a=await b.newContext({viewport:{width:1300,height:860}});await a.addInitScript(()=>{window.__cfg={};try{localStorage.setItem('md-lang','ar')}catch(e){}});await a.addInitScript({path:__dirname+'/mock.js'});
const p=await a.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));p.on('console',x=>{if(x.type()==='error')e.push(x.text())});
await p.goto(U);await sleep(2000);await p.click('#aiBtn');await sleep(900);
const ask=async q=>{await p.evaluate(s=>window.__say=s,q);await p.click('#yqTbMic');await sleep(150);const t0=await p.evaluate(()=>performance.now());await p.click('#yqTbMic');return t0};
// 1) a slow answer: a short reaction after about a second, then the answer
let n=await p.evaluate('window.__ttsLines.length');let t0=await ask('wait, سؤال بطيء عن المجهول');await sleep(7000);
let L=await p.evaluate(n=>window.__ttsLines.slice(n),n);
log('[slow] filler after',L[0]?Math.round(L[0].at-t0):'-','ms:',JSON.stringify(L.map(l=>l.text+' ['+l.id+']')));
// 2) small talk: fastest model, no filler, first sentence spoken before the rest is written
n=await p.evaluate('window.__ttsLines.length');t0=await ask('مرحبا كيفك');await sleep(2500);
L=await p.evaluate(n=>window.__ttsLines.slice(n),n);log('[small talk] first word after',L[0]?Math.round(L[0].at-t0):'-','ms | lines:',JSON.stringify(L.map(l=>l.text+' ['+l.id+']')),'| model:',JSON.stringify(await p.evaluate('window.__calls.slice(-1)[0].tier')));
// 3) a question with a long written answer: speech starts while the screen text is still coming
n=await p.evaluate('window.__ttsLines.length');t0=await ask('اشرح لي خطة سقاية');
let firstAt=null,doneAt=null;for(let k=0;k<60;k++){const s=await p.evaluate(n=>({l:window.__ttsLines.length-n,st:document.querySelector('#ai').dataset.st,d:window.__aiDoneAt||0}),n);if(s.l>0&&firstAt===null)firstAt=Math.round(await p.evaluate(()=>performance.now())-t0);await sleep(100)}
doneAt=Math.round(await p.evaluate('window.__aiDoneAt')-t0);
L=await p.evaluate(n=>window.__ttsLines.slice(n),n);
log('[explain] voice started after ~',firstAt,'ms; whole answer finished after',doneAt,'ms');
log('  spoken (with reading marks):',JSON.stringify(L.map(l=>l.text+' ['+l.id+']')));
const capTxt=await p.textContent('#yqCapY');log('  caption on screen:',JSON.stringify(capTxt),'| has reading marks:',TK.test(capTxt),'| spoken has marks:',L.some(l=>TK.test(l.text)));
log('  calls:',JSON.stringify(await p.evaluate('window.__ttsCalls.slice(-3)')));
await p.screenshot({path:OUT+'s1_explain.png'});
// 4) the Stop button in the middle: nothing more is said, the written answer still arrives
n=await p.evaluate('window.__ttsLines.length');await ask('اشرح لي خطة تسميد');
for(let k=0;k<60;k++){if(await p.evaluate(n=>window.__ttsLines.length>n,n))break;await sleep(50)}
const before=await p.evaluate('window.__ttsLines.length'),stBefore=await p.getAttribute('#ai','data-st'),gen1=(await p.textContent('#aiSend')).trim();
await p.click('#yqStop');await sleep(2600);
log('\n[Stop button] state before:',stBefore,'(answer still coming: '+gen1+') | lines said before:',before-n,'| said after Stop:',await p.evaluate('window.__ttsLines.length')-before,'| state now:',await p.getAttribute('#ai','data-st'),'| table on screen:',await p.isVisible('#yqCap .cap-card table'));
// 5) tap the mic while he is talking and the answer is still coming: he stops, listens, and the new question goes through
n=await p.evaluate('window.__ttsLines.length');await ask('اشرح لي خطة سقاية');
for(let k=0;k<60;k++){if(await p.evaluate(n=>window.__ttsLines.length>n,n))break;await sleep(50)}
const gen2=(await p.textContent('#aiSend')).trim(),st2=await p.getAttribute('#ai','data-st');
await p.evaluate(s=>window.__say=s,'مرحبا كيفك');await p.click('#yqTbMic');await sleep(200);
log('[mic while talking] state was:',st2,'(answer still coming: '+gen2+') -> now:',await p.getAttribute('#ai','data-st'),'| voice active:',await p.evaluate('window.__tts.active()'));
const k0=await p.evaluate('window.__ttsLines.length');await p.click('#yqTbMic');await sleep(2600);
log('  new question answered:',JSON.stringify(await p.evaluate(k=>window.__ttsLines.slice(k).map(l=>l.text),k0)),'| sent:',JSON.stringify(await p.evaluate('window.__calls.slice(-1)[0].q')),'| state:',await p.getAttribute('#ai','data-st'));
log('  earlier answer kept on screen:',JSON.stringify(await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('md-yaqob-chat')||'[]').filter(m=>m.role==='assistant');const m=c[c.length-2];return m&&m.text.slice(0,50)})));
log('ERRORS A:',JSON.stringify(e));
// B) iPhone with only the basic voice
const m=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'});
await m.addInitScript(()=>{window.__cfg={dict:false,tts:false,voices:'compact'};try{if(!sessionStorage.getItem('x')){localStorage.setItem('md-lang','ar');sessionStorage.setItem('x','1')}}catch(e){}});await m.addInitScript({path:__dirname+'/mock.js'});
const q=await m.newPage();const e2=[];q.on('pageerror',x=>e2.push(String(x)));
await q.goto(U+'#yaqob');await sleep(2600);
log('\n[iPhone] tip before any answer:',await q.isVisible('.vtip'));
await q.tap('#yqTbMic');await sleep(300);await q.type('#aiText','اشرح لي خطة سقاية للشهر الجاي',{delay:8});
let caps=[];for(let k=0;k<80;k++){const c=await q.evaluate(()=>{const s=[...document.querySelectorAll('#yqCapY .s')];return s.map(x=>x.classList.contains('cur')?'C':x.classList.contains('done')?'d':'.').join('')||'-'});if(caps[caps.length-1]!==c)caps.push(c);await sleep(100)}
const syn=await q.evaluate('window.__synLog');let overlap=false,open=0;for(const ev of syn){open+=ev.ev==='start'?1:-1;if(open>1)overlap=true}
log('[iPhone] utterances:',JSON.stringify((await q.evaluate('window.__utt')).map(u=>u.t+' | '+u.v)));
log('  played one after another:',!overlap,'| events:',syn.map(x=>x.ev[0]).join(''),'| caption states:',JSON.stringify(caps),'| state now:',await q.getAttribute('#ai','data-st'));
log('  tip shown:',await q.isVisible('.vtip'),'|',JSON.stringify((await q.textContent('.vtip')).slice(0,90)));
await q.screenshot({path:OUT+'s2_tip.png'});
await q.tap('.vtip [data-ai=vtipok]');await sleep(300);log('  after "تمام": tip shown:',await q.isVisible('.vtip'));
await q.reload();await sleep(2600);log('  after reload: tip shown:',await q.isVisible('.vtip'),'(conversation kept:',(await q.$$eval('#aiMsgs .ans',x=>x.length))+')');
// interrupt while he is talking: tap the mic
await q.tap('#yqTbMic');await sleep(300);await q.type('#aiText','اليوم عطيت كل نخل مزرعة 1 كيلوين كمبوست',{delay:8});
for(let k=0;k<60;k++){if(await q.getAttribute('#ai','data-st')==='speaking')break;await sleep(100)}
const u0=(await q.evaluate('window.__utt')).length;await q.tap('#yqTbMic');await sleep(1200);
log('[iPhone interrupt] state (should be listening):',await q.getAttribute('#ai','data-st'),'| phone still talking:',await q.evaluate('speechSynthesis.speaking'),'| new utterances after tap:',(await q.evaluate('window.__utt')).length-u0);
log('ERRORS B:',JSON.stringify(e2));await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
