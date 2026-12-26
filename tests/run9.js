/* iPhone (no Claude dictation or voice): opened from the Home Screen link, Arabic, keyboard microphone, the phone's own voice */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(...a);
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
const m=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148'});
await m.addInitScript(()=>{window.__cfg={dict:false,tts:false};try{if(!sessionStorage.getItem('x')){localStorage.setItem('md-lang','ar');sessionStorage.setItem('x','1')}}catch(e){}});
await m.addInitScript({path:__dirname+'/mock.js'});
const p=await m.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));p.on('console',x=>{if(x.type()==='error')e.push(x.text())});
await p.goto(U+'#yaqob');await sleep(2800);
log('[launch] open:',await p.isVisible('#ai'),'| full:',await p.$eval('#ai',x=>x.classList.contains('full')),'| mode:',await p.getAttribute('#ai','data-mode'),'| spoke on its own:',(await p.evaluate('window.__utt')).length);
log('hello:',await p.textContent('#yqCap .cap-y'),'| status:',await p.textContent('#yqStatus'),'| mic label:',await p.textContent('#yqTbMicL'));
log('page wider than screen?',await p.evaluate('document.documentElement.scrollWidth>innerWidth'));
await p.screenshot({path:OUT+'p1_launch.png'});
// talk with the keyboard's microphone
const say=async(t,extra)=>{await p.tap('#yqTbMic');await sleep(300);await p.type('#aiText',t,{delay:8});await sleep(3300);await sleep(extra||2600)};
await p.tap('#yqTbMic');await sleep(400);log('\n[keyboard mic] hint:',await p.textContent('#yqKbT'),'| typing box focused:',await p.evaluate("document.activeElement&&document.activeElement.id"));
await p.screenshot({path:OUT+'p2_kb.png'});
await p.type('#aiText','اشرح لي خطة سقاية للشهر الجاي',{delay:8});await sleep(3300);await sleep(2600);
log('[explain] model:',JSON.stringify(await p.evaluate('window.__calls.slice(-1)[0]')));
log('spoken by the phone:',JSON.stringify((await p.evaluate('window.__utt')).map(u=>u.t+' | '+u.v+' | '+u.lang)));
log('card + table:',await p.isVisible('#yqCap .cap-card'),await p.isVisible('#yqCap .cap-card table'),'| rich layout:',await p.$eval('#ai',x=>x.classList.contains('rich')));
await p.screenshot({path:OUT+'p3_answer.png'});
let n=(await p.evaluate('window.__utt')).length;
await say('اليوم عطيت كل نخل مزرعة 1 كيلوين كمبوست');
log('\n[record] spoken:',JSON.stringify((await p.evaluate('window.__utt')).slice(n).map(u=>u.t)),'| draft shown:',await p.isVisible('#yqCap .draft'));
await p.screenshot({path:OUT+'p4_draft.png'});
n=(await p.evaluate('window.__utt')).length;
await say('احفظ',1200);
log('[save by voice] events saved:',await p.evaluate("[...window.__store.keys()].filter(k=>k.startsWith('events/')).length"),'| said:',JSON.stringify((await p.evaluate('window.__utt')).slice(n).map(u=>u.t)));
await p.screenshot({path:OUT+'p5_saved.png'});
// settings + Home Screen guide
await p.tap('#yqGear');await sleep(400);await p.screenshot({path:OUT+'p6_settings.png'});
log('\n[settings] voices:',await p.$$eval('#yqArVoice option',x=>x.map(o=>o.textContent).join(' / ')),'| tip:',(await p.textContent('#yqTip')).slice(0,60));
await p.tap('#yqHomeBtn');await sleep(400);await p.screenshot({path:OUT+'p7_home.png'});
log('[home] open section:',await p.$eval('#sheet details[open] summary',x=>x.textContent));
await p.tap('#sheet [data-close]');await sleep(200);await p.tap('#yqSetDone');await sleep(200);
// what he says vs. what is written
log('\n[speech text]');for(const t of ['نخلة F1-03-04 بدها 2 كيلو كمبوست و 0.5 لتر أمينو، والإصابة 15%.','عطيتها 2 لتر. والسعر 2 دينار.','Palm F2-05-09 needs 2 kg and 50 ml.','**مهم:** - رش الصبح\n- اسقي بالليل'])log('  ',JSON.stringify(t),'→',JSON.stringify(await p.evaluate(([t])=>speechText(t,/[؀-ۿ]/.test(t)),[t])));
await p.tap('#aiClose');await sleep(400);log('\n[close] hash:',await p.evaluate('location.hash'),'| map shown:',await p.isVisible('#map'));
log('ERRORS:',JSON.stringify(e));await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
