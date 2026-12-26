/* Planting date check: a 2023 palm shows May 2023 and its age; the checklist item is ticked once the date is saved */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));const log=(...a)=>console.log(...a);
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
for(const saved of [false,true]){
 const c=await b.newContext({viewport:{width:1300,height:860}});await c.addInitScript(()=>{window.__cfg={}});await c.addInitScript({path:__dirname+'/mock.js'});
 if(saved)await c.addInitScript(()=>{const t=setInterval(()=>{if(window.__store){window.__store.set('settings/main',{planted:'2023-05-01',upd:1});clearInterval(t)}},1)});
 const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));
 await p.goto(U);await sleep(2200);
 const ck=await p.$$eval('.checks li',x=>x.map(l=>(l.className==='done'?'[done] ':'[ ] ')+l.textContent.replace(/\s+/g,' ').trim()));
 await p.fill('#q','F1-03-04');await p.click('#findForm button');await sleep(800);
 const facts=await p.$$eval('#pbody .facts div',x=>x.slice(0,2).map(d=>d.textContent.replace(/\s+/g,' ').trim()));
 log((saved?'[farm setting saved]':'[no farm setting, built-in default]'),'checklist:',JSON.stringify(ck[2]),'| palm F1-03-04:',JSON.stringify(facts),'| chips:',JSON.stringify(await p.$$eval('#pbody .chips span, #pbody .chip',x=>x.map(s=>s.textContent).slice(0,4))),'| errors:',JSON.stringify(e));
 if(saved)await p.screenshot({path:OUT+'pl_palm.png'});await c.close()}
await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
