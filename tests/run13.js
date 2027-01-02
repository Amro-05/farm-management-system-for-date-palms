/* Accounts and access: the owner does everything, the finance employee works in Finance only, a view-only account changes nothing.
   Also checks the finance page: its sums, adding, paying, editing and deleting a record, and the CSV. Exits 1 if any check fails. */
const {chromium}=require('playwright');const {spawn}=require('child_process');
const OUT=__dirname+'/out/';require('fs').mkdirSync(OUT,{recursive:true});const sleep=ms=>new Promise(r=>setTimeout(r,ms));
/* The sample records are from late 2026 and the Finance page opens on the current year, so each browser's clock starts on this day. */
const TODAY=new Date('2026-12-20T10:00:00');
let bad=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)bad++};
const SEED=()=>{const t=setInterval(()=>{if(!window.__store)return;clearInterval(t);const s=window.__store;
 s.set('events/e1',{type:'fert',date:'2026-12-02',scope:{k:'palms',ids:['F1-03-04']},n:1,product:'NPK 20-20-20',amt:2,unit:'kg',cost:35,by:'u1',at:1});
 s.set('products/p1',{name:'NPK 20-20-20',kind:'fert',unit:'kg',by:'u1',at:1});
 s.set('finance/f1',{kind:'exp',date:'2026-11-20',cat:'wages',desc:'Pruning team, 3 days',party:'Abu Khaled',qty:3,unit:'day',price:25,amount:75,paid:0,due:'2026-12-01',method:'cash',by:'u1',at:1});
 s.set('finance/f2',{kind:'inc',date:'2026-10-15',cat:'dates',desc:'Medjool grade 1',party:'Amman market',qty:500,unit:'kg',price:6,amount:3000,paid:3000,paidOn:'2026-10-15',method:'bank',by:'u2',at:2})},1)};
const WRITE='[data-act=log],[data-act=logPalm],[data-act=logSel],[data-act=hsheet],[data-act=hsheetSel],[data-act=editPalm],[data-act=editSel],[data-act=quick],[data-act=bulk],[data-act=plantGap],[data-act=undoAdd],[data-act=evEdit],[data-act=evDel],[data-act=useProd],[data-act=editProd],[data-act=addProd],[data-act=settings],[data-act=finAdd],[data-act=finEdit],[data-act=finPay],[data-m=add],label.btn:has(input[data-act=photo])';
(async()=>{const srv=spawn('python3',['-m','http.server','8765','--directory',__dirname+'/../public'],{stdio:'ignore'});await sleep(900);
try{const b=await chromium.launch();const U='http://localhost:8765/index.html';
 const open=async(role,hash,vp,noMock)=>{const c=await b.newContext({viewport:vp||{width:1300,height:860}});await c.clock.install({time:TODAY});
  if(!noMock){await c.addInitScript(r=>{window.__cfg={role:r}},role);await c.addInitScript({path:__dirname+'/mock.js'});await c.addInitScript(SEED)}
  const p=await c.newPage();const e=[];p.on('pageerror',x=>e.push(String(x)));await p.goto(U+(hash||''));await sleep(2300);return{c,p,e}};
 const vis=(p,sel)=>p.$$eval(sel,els=>els.filter(e=>e.getClientRects().length>0).length);
 const tabs=p=>p.$$eval('.tabs a',a=>a.filter(x=>x.getClientRects().length>0).map(x=>x.dataset.v));
 const kpis=p=>p.$$eval('#finSum .kpi',k=>Object.fromEntries(k.map(x=>[x.querySelector('span').textContent,+x.querySelector('b').textContent.replace(/,/g,'')])));
 const fin=p=>p.evaluate(()=>Object.fromEntries([...window.__store.entries()].filter(([k])=>k.startsWith('finance/')).map(([k,v])=>[k.slice(8),JSON.parse(JSON.stringify(v))])));
 const go=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await sleep(500)};
 const toast=p=>p.$eval('#toast',t=>t.textContent.trim());

 /* ---------- owner ---------- */
 {const {c,p,e}=await open('owner','#finance');console.log('\n== owner');
  ok(await p.$eval('#roleBtn',x=>!x.hidden&&x.textContent)==='Owner','role badge says Owner');
  ok(JSON.stringify(await tabs(p))===JSON.stringify(['map','log','supplies','reports','finance','care']),'owner sees every tab',await tabs(p));
  ok(await p.$eval('#v-finance',x=>x.classList.contains('on')),'Finance page is open');
  let k=await kpis(p);ok(k.Income===3000&&k.Expenses===75&&k.Profit===2925&&k['Owed to you']===0&&k['You owe']===75,'totals from the saved records',k);
  ok(/1 overdue/.test(await p.$eval('#finSum',x=>x.textContent)),'the unpaid wages show as overdue');
  await p.click('[data-act=finAdd][data-k=exp]');await sleep(300);
  await p.selectOption('#ffm [name=cat]','fuel');await p.fill('#ffm [name=desc]','Diesel for the pump');await p.fill('#ffm [name=party]','Karameh fuel station');
  await p.fill('#ffm [name=qty]','200');await p.selectOption('#ffm [name=unit]','L');await p.fill('#ffm [name=price]','0.65');
  ok(await p.inputValue('#ffm [name=amount]')==='130','amount is worked out from quantity × price',await p.inputValue('#ffm [name=amount]'));
  await p.selectOption('#ffm [name=pst]','unpaid');ok(await vis(p,'#ffm [name=due]')===1&&await vis(p,'#ffm [name=paid]')===0,'unpaid shows the due date and hides "paid so far"');
  await p.fill('#ffm [name=due]','2027-01-10');await p.screenshot({path:OUT+'fin_form.png'});
  await p.click('#ffm .acts .btn.primary');await sleep(600);
  let F=await fin(p);const nid=Object.keys(F).find(x=>!['f1','f2'].includes(x)),n=F[nid]||{};
  ok(n.kind==='exp'&&n.cat==='fuel'&&n.amount===130&&n.paid===0&&n.due==='2027-01-10'&&n.qty===200&&n.unit==='L'&&n.price===0.65&&n.by==='u1','new expense saved with its details',n);
  k=await kpis(p);ok(k.Expenses===205&&k['You owe']===205,'totals update straight away',k);
  await p.click('#finSum [data-act=finPay][data-id=f1]');await sleep(300);
  ok(await p.inputValue('#fpm [name=amt]')==='75','payment form starts with what is still due');
  await p.click('#fpm .acts .btn.primary');await sleep(600);F=await fin(p);
  ok(F.f1.paid===75&&F.f1.pays&&F.f1.pays.length===1&&F.f1.pays[0].amt===75,'payment recorded on the wages',{paid:F.f1.paid,pays:F.f1.pays});
  k=await kpis(p);ok(k['You owe']===130,'what you owe drops after the payment',k);
  await p.click('#finList [data-act=finEdit][data-id=f2]');await sleep(300);
  await p.fill('#ffm [name=notes]','Paid on delivery');await p.click('#ffm .acts .btn.primary');await sleep(600);F=await fin(p);
  ok(F.f2.notes==='Paid on delivery'&&F.f2.by==='u2'&&F.f2.eby==='u1'&&F.f2.amount===3000,'edit keeps who first added it and records who changed it',{by:F.f2.by,eby:F.f2.eby});
  await p.click(`#finList [data-act=finEdit][data-id=${nid}]`);await sleep(300);await p.click('#ffm [data-del]');await p.click('#ffm [data-del]');await sleep(600);
  ok(!(nid in await fin(p)),'delete needs a second press, then removes the record');
  await p.selectOption('#ffKind','inc');await sleep(200);ok(await p.$$eval('#finList .ev.fin',x=>x.length)===1,'filter by income');await p.selectOption('#ffKind','');
  await p.fill('#ffQ','khaled');await sleep(200);ok(await p.$$eval('#finList .ev.fin',x=>x.length)===1,'search by name');await p.fill('#ffQ','');
  await p.click('[data-act=finCsv]');await sleep(400);const sv=await p.evaluate(()=>window.__saved),rows=await p.evaluate(()=>finRows());ok(sv&&sv.filename==='makhlouf-finance.csv','finance CSV download',sv);
  ok(rows.length===3&&rows[0][0]==='date'&&rows.some(r=>r[3]==='Pruning team, 3 days'&&r[11]==='paid'&&r[10]==='0.000'),'CSV has a header and one row per record',rows.slice(1).map(r=>r.slice(0,4).concat(r[8],r[11])));
  await p.screenshot({path:OUT+'fin_owner.png',fullPage:true});
  await p.click('#roleBtn');await sleep(500);
  ok(await p.$$eval('#sheet .acc',x=>x.length)===3,'Accounts and access lists the three kinds of account');
  ok(JSON.stringify(await p.$$eval('#sheet .hist [data-uid]',x=>x.map(s=>s.textContent).sort()))===JSON.stringify(['Rana Finance','Sami Test']),'it names the people who added records');
  await p.screenshot({path:OUT+'acc_owner.png'});await p.click('#sheet [data-close]');await sleep(300);
  ok(await p.evaluate(()=>guard()&&guard('fin')),'owner may save farm and finance records');
  ok(!/ACCESS:/.test(await p.evaluate(()=>yqRules())),'Yaqob gets no restriction for the owner');
  const roles=await p.evaluate(async()=>{const t=async()=>true,f=async()=>false,x=async()=>{throw new Error('x')};return [
   await readRole({isOwner:t,canEdit:t},true),await readRole({isOwner:f,canEdit:t},true),await readRole({isOwner:f,canEdit:f},true),
   await readRole({isOwner:f,canEdit:f},false),await readRole({isOwner:f},null),await readRole({canEdit:t},true),await readRole({isOwner:x},false),await readRole(null,null)]});
  ok(JSON.stringify(roles)===JSON.stringify(['owner','finance','finance','viewer','viewer','owner','viewer','owner']),'role from what the platform reports; unknown owner status falls back safely',roles);
  await p.click('#langBtn');await sleep(600);ok(await p.$eval('#finIn h1',x=>x.textContent)==='المالية','Finance page in Arabic');
  await p.screenshot({path:OUT+'fin_owner_ar.png',fullPage:true});
  ok(!(await p.evaluate(()=>window.__refused)).length,'nothing refused by the database',await p.evaluate(()=>window.__refused));
  ok(!e.length,'no page errors',e);await c.close()}

 /* ---------- finance employee ---------- */
 {const {c,p,e}=await open('finance','');console.log('\n== finance employee');
  ok(await p.$eval('#roleBtn',x=>!x.hidden&&x.textContent)==='Finance','role badge says Finance');
  ok(await p.evaluate(()=>location.hash)==='#finance'&&await p.$eval('#v-finance',x=>x.classList.contains('on')),'opens straight on Finance');
  ok(JSON.stringify(await tabs(p))==='["finance"]','only the Finance tab is shown',await tabs(p));
  ok(await vis(p,'#aiBtn')===0,'Yaqob button is hidden');
  for(const h of ['log','map','supplies','F1-03-04']){await go(p,h);ok(await p.$eval('#v-finance',x=>x.classList.contains('on'))&&await p.evaluate(()=>location.hash)==='#finance','link to #'+h+' stays on Finance')}
  await go(p,'yaqob');ok(await p.$eval('#ai',x=>x.hidden||!x.getClientRects().length),'link to #yaqob does not open Yaqob');
  await p.click('[data-act=finAdd][data-k=inc]');await sleep(300);
  ok(await p.$eval('#ffK .on',x=>x.dataset.k)==='inc'&&await p.$eval('#ffPartyL',x=>x.textContent)==='Received from (buyer)','income form asks who paid');
  await p.selectOption('#ffm [name=cat]','offshoots');await p.fill('#ffm [name=desc]','10 offshoots');await p.fill('#ffm [name=party]','Neighbour farm');await p.fill('#ffm [name=amount]','450');
  await p.click('#ffm .acts .btn.primary');await sleep(600);const F=await fin(p),n=Object.values(F).find(x=>x.desc==='10 offshoots')||{};
  ok(n.kind==='inc'&&n.amount===450&&n.paid===450&&n.by==='u2','finance employee saves income',n);
  ok(await p.evaluate(()=>guard('fin')),'may save finance records');
  ok(!(await p.evaluate(()=>guard())),'may not save farm records');ok(await toast(p)==='Your account is for finance only.','and is told why',await toast(p));
  ok(await p.evaluate(async()=>{const db=await window.claude.use('db');try{await db.doc('palms/F1-03-04').set({status:'dead'});return 'saved'}catch(x){return x.code}})==='invalid_argument','the test database refuses a farm write too (sanity check)');
  await p.click('#roleBtn');await sleep(500);const t=await p.$eval('#sheet',x=>x.textContent);
  ok(await p.$$eval('#sheet .acc',x=>x.length)===1&&/Finance only/.test(t),'"Your access" explains the finance account');await p.screenshot({path:OUT+'acc_fin.png'});await p.click('#sheet [data-close]');
  await p.screenshot({path:OUT+'fin_finance.png'});
  ok(!e.length,'no page errors',e);await c.close()}
 {const {c,p,e}=await open('finance','',{width:390,height:844});await p.screenshot({path:OUT+'fin_phone.png'});
  ok(JSON.stringify(await tabs(p))==='["finance"]'&&!e.length,'phone: Finance only, no errors',e);
  await p.click('[data-act=finAdd][data-k=exp]');await sleep(300);await p.screenshot({path:OUT+'fin_phone_form.png'});await c.close()}

 /* ---------- view only ---------- */
 {const {c,p,e}=await open('viewer','');console.log('\n== view only');
  ok(await p.$eval('#roleBtn',x=>!x.hidden&&x.textContent)==='View only','role badge says View only');
  ok(await p.$eval('#sync',x=>x.textContent.trim())==='','save status shows only its dot, since the badge already says View only');
  ok(JSON.stringify(await tabs(p))===JSON.stringify(['map','log','supplies','reports','finance','care']),'sees every tab, finance included',await tabs(p));
  ok(await vis(p,'#aiBtn')===1,'can still ask Yaqob');
  for(const v of ['map','log','supplies','reports','finance','care']){await go(p,v);
   const inDom=await p.$$eval(WRITE,x=>x.length),shown=await vis(p,WRITE);ok(shown===0,`${v}: no add, edit or delete buttons shown (${inDom} in the page, all hidden)`)}
  await go(p,'log');ok(await p.$$eval('#v-log .ev',x=>x.length)>=1,'work log entries are visible');await p.screenshot({path:OUT+'log_viewer.png'});
  await go(p,'map');await p.fill('#q','F1-03-04');await p.click('#findForm button');await sleep(900);
  ok((await p.$eval('#pbody',x=>x.textContent.trim().length))>20&&await vis(p,'#pbody '+WRITE.split(',').join(',#pbody '))===0,'palm details open, with no edit buttons');
  await p.screenshot({path:OUT+'palm_viewer.png'});
  await go(p,'finance');ok(await p.$$eval('#finList .ev.fin',x=>x.length)===2&&await vis(p,'[data-act=finCsv]')===1,'finance records visible, CSV allowed');
  await p.screenshot({path:OUT+'fin_viewer.png',fullPage:true});
  ok(!(await p.evaluate(()=>guard()))&&!(await p.evaluate(()=>guard('fin'))),'may not save anything');ok(await toast(p)==='You can view this farm but not change it.','and is told why',await toast(p));
  ok(/view-only account/.test(await p.evaluate(()=>yqRules())),'Yaqob is told this person can only view');
  await p.click('#roleBtn');await sleep(500);ok(/View only/.test(await p.$eval('#sheet',x=>x.textContent))&&await p.$$eval('#sheet .acc',x=>x.length)===1,'"Your access" explains the view-only account');
  await p.click('#sheet [data-close]');
  ok(!(await p.evaluate(()=>window.__refused)).length,'the app never tried to write',await p.evaluate(()=>window.__refused));
  ok(!e.length,'no page errors',e);await c.close()}

 /* ---------- a new version reloads the page: a half-typed money record comes back ---------- */
 {const {c,p}=await open('owner','#finance');console.log('\n== update while typing');
  await p.click('[data-act=finAdd][data-k=inc]');await sleep(300);
  await p.fill('#ffm [name=desc]','Half-typed sale');await p.fill('#ffm [name=qty]','100');await p.fill('#ffm [name=price]','4.5');await p.selectOption('#ffm [name=pst]','part');await p.fill('#ffm [name=paid]','200');
  const snap=await p.evaluate(()=>window.__hotFn&&window.__hotFn());ok(snap&&snap.fin&&snap.fin.kind==='inc'&&snap.fin.vals.desc==='Half-typed sale','what is being typed is kept for the reload',snap&&snap.fin);await c.close();
  const c2=await b.newContext({viewport:{width:1300,height:860}});await c2.clock.install({time:TODAY});await c2.addInitScript(h=>{window.__cfg={role:'owner',hot:h}},snap);await c2.addInitScript({path:__dirname+'/mock.js'});await c2.addInitScript(SEED);
  const p2=await c2.newPage();const e2=[];p2.on('pageerror',x=>e2.push(String(x)));await p2.goto(U+'#finance');await sleep(2300);
  const back=await p2.evaluate(()=>{const F=document.querySelector('#ffm');return F&&{kind:(document.querySelector('#ffK .on')||{}).dataset.k,desc:F.desc.value,qty:F.qty.value,price:F.price.value,amount:F.amount.value,pst:F.pst.value,paid:F.paid.value,paidShown:F.paid.getClientRects().length>0}});
  ok(back&&back.kind==='inc'&&back.desc==='Half-typed sale'&&back.amount==='450'&&back.pst==='part'&&back.paid==='200'&&back.paidShown,'after the reload the form opens again with what was typed',back);
  await p2.click('#ffm [data-close]');await sleep(200);const after=await p2.evaluate(()=>window.__hotFn&&window.__hotFn());ok(!after||!after.fin,'closing the form forgets the draft',after);
  ok(!e2.length,'no page errors',e2);await c2.close()}

 /* ---------- preview outside Claude: everything shown, nothing saved ---------- */
 {const {c,p,e}=await open('','#finance',null,true);console.log('\n== preview outside Claude');
  ok(await p.$eval('#roleBtn',x=>x.hidden),'no role badge in preview');
  await p.click('[data-act=finAdd][data-k=exp]');await sleep(300);await p.fill('#ffm [name=amount]','10');await p.click('#ffm .acts .btn.primary');await sleep(300);
  ok(await p.$('#ffm')!==null,'preview keeps the form open: nothing to save to',await toast(p));ok(!e.length,'no page errors',e);await c.close()}
 await b.close()}finally{srv.kill()}
 console.log(bad?`\n${bad} check(s) FAILED`:'\nALL CHECKS PASSED');process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
