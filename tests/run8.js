/* Desktop browser with Claude's dictation and voice: talk screen, model choice, captions, filler, memory, open, home guide, #yaqob launch */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(...a);
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
const ctx=await b.newContext({viewport:{width:1300,height:860}});
await ctx.addInitScript(()=>{window.__cfg={}});await ctx.addInitScript({path:__dirname+'/mock.js'});
const pg=await ctx.newPage();const errs=[];pg.on('pageerror',e=>errs.push(String(e)));pg.on('console',x=>{if(x.type()==='error')errs.push(x.text())});
await pg.goto(U);await sleep(2200);
// the map's Select / Box select / Add palm buttons
await pg.click('#modebar [data-m=box]');await sleep(150);log('map box-select turns on:',await pg.$eval('#modebar [data-m=box]',b=>b.classList.contains('on')));
await pg.click('#modebar [data-m=box]');await sleep(100);
// open Yaqob
await pg.click('#aiBtn');await sleep(1200);
log('panel mode:',await pg.getAttribute('#ai','data-mode'),'| full:',await pg.$eval('#ai',e=>e.classList.contains('full')),'| greeting heard:',JSON.stringify(await pg.evaluate('window.__ttsLines.map(l=>l.text+" ["+l.id+","+l.language+"]")')));
log('hello on screen:',await pg.textContent('#yqCap .cap-y'));
await pg.screenshot({path:OUT+'d1_open.png'});
const talk=async(q,wait)=>{await pg.evaluate(s=>window.__say=s,q);await pg.click('#yqTbMic');await sleep(250);const st=await pg.getAttribute('#ai','data-st'),live=await pg.textContent('#yqCapLive');await pg.click('#yqTbMic');await sleep(wait||2600);return{st,live}};
// 1) small talk -> fastest model
let n0=await pg.evaluate('window.__ttsLines.length');
let r=await talk('Hello Yaqob, how are you?');
log('\n[small talk] while listening state:',r.st,'| live words:',JSON.stringify(r.live));
log('model call:',JSON.stringify(await pg.evaluate('window.__calls.slice(-1)[0]')));
log('spoken:',JSON.stringify(await pg.evaluate(n=>window.__ttsLines.slice(n).map(l=>l.text+' ['+l.id+']'),n0)));
// 2) a real question -> the person's own model; captions follow the voice
n0=await pg.evaluate('window.__ttsLines.length');
await pg.evaluate(s=>window.__say=s,'Can you explain a watering plan for next month?');await pg.click('#yqTbMic');await sleep(200);await pg.click('#yqTbMic');
const seen=[];for(let k=0;k<40;k++){const c=await pg.evaluate(()=>{const s=[...document.querySelectorAll('#yqCapY .s')];return s.length?s.map(x=>x.classList.contains('cur')?'C':x.classList.contains('done')?'d':'.').join(''):(document.querySelector('#yqCapY')||{}).textContent||'-'});if(seen[seen.length-1]!==c)seen.push(c);await sleep(150)}
log('\n[explain] model call:',JSON.stringify(await pg.evaluate('window.__calls.slice(-1)[0]')));
log('caption states over time:',JSON.stringify(seen));
log('spoken lines:',JSON.stringify(await pg.evaluate(n=>window.__ttsLines.slice(n).map(l=>l.text+' ['+l.id+']'),n0)));
log('card with table on screen:',await pg.isVisible('#yqCap .cap-card table'),'| list items:',await pg.$$eval('#yqCap .cap-card li',x=>x.length),'| chips:',await pg.$$eval('#yqCap .chip2',x=>x.map(c=>c.textContent)));
await pg.screenshot({path:OUT+'d2_explain.png'});
// 3) slow answer -> a short "one moment" first, then the answer queued after it
n0=await pg.evaluate('window.__ttsLines.length');const c0=await pg.evaluate('window.__ttsCalls.length');
await talk('slow question about Medjool dates',7500);
log('\n[slow] spoken in order:',JSON.stringify(await pg.evaluate(n=>window.__ttsLines.slice(n).map(l=>l.text+' ['+l.id+'] @'+l.at),n0)),'| calls:',JSON.stringify(await pg.evaluate(c=>window.__ttsCalls.slice(c),c0)));
// 4) memory
await talk('Please remember that my worker is called Abu Khaled');
log('\n[memory] note under answer:',await pg.isVisible('#yqCap .memo'),'| saved privately:',JSON.stringify(await pg.evaluate("(window.__store.get('data/users/u1/yaqob')||{}).facts")));
await pg.click('#yqGear');await sleep(300);log('settings list:',JSON.stringify(await pg.$$eval('#yqMem li span',x=>x.map(s=>s.textContent))));
await pg.screenshot({path:OUT+'d3_settings.png'});
await pg.click('#yqMem [data-mem="0"]');await sleep(300);log('after delete:',await pg.$$eval('#yqMem li',x=>x.length),'| stored:',JSON.stringify(await pg.evaluate("(window.__store.get('data/users/u1/yaqob')||{}).facts")));
await pg.keyboard.press('Escape');await sleep(200);log('Escape closes settings:',await pg.isHidden('#yqSet'),'| panel still open:',await pg.isVisible('#ai'));
// 5) open a palm from the conversation (wide screen: opens beside him)
await talk('open palm F1-03-04');
log('\n[open] palm panel shows:',JSON.stringify((await pg.textContent('#pbody')).slice(0,40)),'| Yaqob still open:',await pg.isVisible('#ai'),'| open button:',await pg.isVisible('#yqCap .openb'));
await pg.screenshot({path:OUT+'d4_open.png'});
// 6) "think deeper" setting
await pg.click('#yqGear');await sleep(200);await pg.check('#yqDeepChk');await pg.click('#yqSetDone');await talk('hi');
log('\n[deep on] model call:',JSON.stringify(await pg.evaluate('window.__calls.slice(-1)[0]')));
await pg.click('#yqGear');await sleep(200);await pg.uncheck('#yqDeepChk');
// 7) Home Screen guide
await pg.click('#yqHomeBtn');await sleep(400);log('\n[home] link shown:',await pg.textContent('#sheet .hg-link code'));
await pg.screenshot({path:OUT+'d5_home.png'});
await pg.click('#sheet [data-hg=copy]');await sleep(200);log('copied:',await pg.evaluate('window.__clip'));
await pg.click('#sheet [data-hg=icon]');await sleep(800);log('icon saved:',JSON.stringify(await pg.evaluate('window.__saved')));
await pg.click('#sheet [data-close]');await sleep(200);await pg.click('#yqSetDone');
// 8) chat view
await pg.click('#yqMode');await sleep(400);
log('\n[chat] mode:',await pg.getAttribute('#ai','data-mode'),'| answers:',await pg.$$eval('#aiMsgs .ans',x=>x.length),'| tables:',await pg.$$eval('#aiMsgs .ans table',x=>x.length),'| hear/copy tools:',await pg.$$eval('#aiMsgs .tools',x=>x.length));
await pg.evaluate(()=>{const m=document.querySelector('#aiMsgs .ans table');if(m)m.scrollIntoView({block:'center'})});await sleep(200);
await pg.screenshot({path:OUT+'d6_chat.png'});
log('ERRORS (main):',JSON.stringify(errs));
// 9) opened from the Home Screen link: full screen, quiet
const c2=await b.newContext({viewport:{width:1300,height:860}});await c2.addInitScript(()=>{window.__cfg={}});await c2.addInitScript({path:__dirname+'/mock.js'});
const p2=await c2.newPage();const e2=[];p2.on('pageerror',e=>e2.push(String(e)));
await p2.goto(U+'#yaqob');await sleep(2600);
log('\n[#yaqob] open:',await p2.isVisible('#ai'),'| full screen:',await p2.$eval('#ai',e=>e.classList.contains('full')),'| mode:',await p2.getAttribute('#ai','data-mode'),'| spoke on its own:',await p2.evaluate('window.__ttsLines.length'));
await p2.screenshot({path:OUT+'d7_full.png'});
await p2.click('#aiClose');await sleep(300);log('after close, hash:',await p2.evaluate('location.hash'),'| map visible:',await p2.isVisible('#map'));
log('ERRORS (#yaqob):',JSON.stringify(e2));
await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
