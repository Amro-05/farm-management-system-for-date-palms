/* Draws Yaqob at the sizes the app uses (talk screen, panel, header button) into tests/out/faces.png. Build first. Run: node tests/faces.js */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1000,height:520},deviceScaleFactor:1});
await ctx.addInitScript({path:__dirname+'/mock.js'});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));
await p.goto('http://localhost:8765/index.html');await sleep(1500);
await p.evaluate(()=>{const d=document.createElement('div');d.id='PV';d.style.cssText='position:fixed;inset:0;z-index:99999;background:#888;display:flex;gap:16px;padding:16px;align-items:flex-start';
 d.innerHTML=`<div style="width:480px;height:480px">${yqSVG('a',true)}</div><div style="width:240px;height:240px">${yqSVG('b')}</div><div style="display:grid;gap:10px"><div style="width:60px;height:60px;border-radius:50%;overflow:hidden">${yqSVG('c')}</div><div style="width:34px;height:34px;border-radius:50%;overflow:hidden">${yqSVG('d')}</div></div>`;
 document.body.appendChild(d);d.querySelectorAll('svg').forEach(s=>{s.style.width='100%';s.style.height='100%';s.style.display='block'});
 const st=document.createElement('style');st.textContent='#PV *{animation:none!important;transition:none!important}';document.head.appendChild(st)});
await sleep(300);await p.screenshot({path:(require('fs').mkdirSync(__dirname+'/out',{recursive:true}),__dirname+'/out/faces.png')});console.log('errors',JSON.stringify(e));await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
