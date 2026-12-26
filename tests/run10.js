/* Extra checks: platform sound button, reload keeps the conversation, saying "save" after a reload, Stop while thinking, photo check in the talk view */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(...a);
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
// A) a view where the platform owns the sound button (sound starts off)
const a=await b.newContext({viewport:{width:1300,height:860}});await a.addInitScript(()=>{window.__cfg={dict:false,tts:true,platSound:true}});await a.addInitScript({path:__dirname+'/mock.js'});
const pa=await a.newPage();const ea=[];pa.on('pageerror',x=>ea.push(String(x)));
await pa.goto(U);await sleep(2000);await pa.click('#aiBtn');await sleep(900);
log('[sound button] slot given:',JSON.stringify(await pa.evaluate('window.__sndSlot')),'| status:',await pa.textContent('#yqStatus'),'| greeting spoken:',await pa.evaluate('window.__ttsLines.length+window.__utt.length'));
await pa.click('#yqMode');await sleep(200);await pa.fill('#aiText','hello');await pa.click('#aiSend');await sleep(2200);
log('answer while sound is off -> Claude voice lines:',await pa.evaluate('window.__ttsLines.length'),'| phone voice:',await pa.evaluate('window.__utt.length'),'(both should be 0)');
await pa.evaluate(()=>window.__tts.__turnOn());await sleep(200);await pa.click('#yqMode');await sleep(200);
log('after the viewer turns sound on, status:',await pa.textContent('#yqStatus'));
await pa.click('#yqTbType');await sleep(100);await pa.fill('#aiText','What does palm F1-03-04 need?');await pa.click('#aiSend');await sleep(2600);
log('now spoken:',JSON.stringify(await pa.evaluate('window.__ttsLines.map(l=>l.text)')));
log('ERRORS A:',JSON.stringify(ea));
// B) reload keeps the conversation; "save" typed after a reload saves the pending record; Stop while thinking
const c=await b.newContext({viewport:{width:1300,height:860}});await c.addInitScript(()=>{window.__cfg={}});await c.addInitScript({path:__dirname+'/mock.js'});
const pc=await c.newPage();const ec=[];pc.on('pageerror',x=>ec.push(String(x)));
await pc.goto(U);await sleep(2000);await pc.click('#aiBtn');await sleep(500);await pc.click('#yqMode');await sleep(200);
await pc.fill('#aiText','Today I gave 2 kg of compost to every palm in Farm 1');await pc.click('#aiSend');await sleep(2400);
log('\n[reload] before: messages',await pc.$$eval('#aiMsgs .bub.u, #aiMsgs .msg-y',x=>x.length),'| drafts',await pc.$$eval('#aiMsgs .draft',x=>x.length));
await pc.goto(U);await sleep(2000);await pc.click('#aiBtn');await sleep(500);
log('after reload: messages',await pc.$$eval('#aiMsgs .bub.u, #aiMsgs .msg-y',x=>x.length),'| pending Save buttons',await pc.$$eval('#aiMsgs [data-ai=save]',x=>x.length));
await pc.fill('#aiText','save');await pc.click('#aiSend');await sleep(900);
log('typed "save" -> events saved:',await pc.evaluate("[...window.__store.keys()].filter(k=>k.startsWith('events/')).length"));
await pc.fill('#aiText','wait, what needs doing this week?');await pc.click('#aiSend');await sleep(300);
log('thinking:',await pc.getAttribute('#ai','data-st'),'| send button now says:',await pc.textContent('#aiSend'));
await pc.click('#aiSend');await sleep(500);
log('after Stop: state',await pc.getAttribute('#ai','data-st'),'| last answer:',JSON.stringify(await pc.$$eval('#aiMsgs .ans',x=>x[x.length-1].textContent.trim().slice(0,60))),'| send button:',await pc.textContent('#aiSend'));
// C) photo check from the talk view
await pc.click('#yqMode');await sleep(300);
await pc.setInputFiles('#aiFile',__dirname+'/palm.jpg');await sleep(400);log('\n[photo] state while looking:',await pc.getAttribute('#ai','data-st'));
await sleep(3200);
log('model call:',JSON.stringify(await pc.evaluate('window.__calls.slice(-1)[0]')),'| diagnosis card:',await pc.isVisible('#yqCap .diag'),'| face:',await pc.$eval('#yqBig svg',s=>s.getAttribute('data-face')));
log('spoken:',JSON.stringify(await pc.evaluate('window.__ttsLines.slice(-3).map(l=>l.text+" ["+l.id+"]")')));
await pc.screenshot({path:OUT+'x1_photo.png'});
// D) wide screen: palm card beside Yaqob
await pc.evaluate(s=>window.__say=s,'open palm F1-03-04');await pc.click('#yqTbMic');await sleep(200);await pc.click('#yqTbMic');await sleep(2600);
const box=await pc.evaluate(()=>{const r=e=>{const b=document.querySelector(e).getBoundingClientRect();return[Math.round(b.left),Math.round(b.right)]};return{map:r('#map'),panel:r('#panel'),yaqob:r('#ai')}});
log('\n[side by side] map',box.map,'palm card',box.panel,'Yaqob',box.yaqob,'| palm card shows:',JSON.stringify((await pc.textContent('#pbody')).slice(0,12)));
await pc.screenshot({path:OUT+'x2_side.png'});
log('ERRORS B/C/D:',JSON.stringify(ec));await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
