/* Renders Yaqob's Home Screen icon (public/yaqob-icon.png, 1024x1024) from the drawing in src/yaqob_svg.js. Build first. Run: node tools/make-icon.js */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1100,height:1100},deviceScaleFactor:1});
await ctx.addInitScript({path:__dirname+'/../tests/mock.js'});const p=await ctx.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));
await p.goto('http://localhost:8765/index.html');await sleep(1500);
await p.evaluate(()=>{const d=document.createElement('div');d.id='ICON';d.style.cssText='position:fixed;left:0;top:0;width:1024px;height:1024px;z-index:99999;overflow:hidden;background:#173d2e';
 d.innerHTML=yqSVG('icon',true);const s=d.firstElementChild;s.setAttribute('viewBox','17 2 206 206');s.setAttribute('width','1024');s.setAttribute('height','1024');s.style.display='block';document.body.appendChild(d);
 const st=document.createElement('style');st.textContent='#ICON *{animation:none!important;transition:none!important}';document.head.appendChild(st)});
await sleep(300);await (await p.$('#ICON')).screenshot({path:__dirname+'/../public/yaqob-icon.png'});
console.log('icon errors:',JSON.stringify(e));await b.close()}finally{srv.kill()}})().catch(e=>{console.error('FAIL',e);process.exit(1)});
