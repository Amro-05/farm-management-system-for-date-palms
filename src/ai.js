/* ---------- supplements & medicines ---------- */
const KINDS=[['supp','Supplement / nutrients','مكملات وعناصر غذائية'],['fert','Fertiliser','سماد'],['manure','Organic manure / compost','سماد عضوي / كمبوست'],['treat','Medicine / pesticide','دواء / مبيد']];
const kindName=k=>{const t=KINDS.find(x=>x[0]===k);return t?pick(t):String(k||'')};
const methodName=k=>{const t=METHODS.find(x=>x[0]===k);return t?pick(t):String(k||'')};
const NUTK=['fert','supp','manure','treat'];
function allProducts(){if(cache.prods)return cache.prods;const m=new Map();
 for(const p of S.products)m.set(p.name.trim().toLowerCase(),{...p,saved:true});
 const evs=S.events.filter(e=>e.product&&NUTK.includes(e.type)).slice().sort((x,y)=>x.date.localeCompare(y.date)||(x.at||0)-(y.at||0));
 for(const e of evs){const nm=String(e.product).trim(),k=nm.toLowerCase();if(!k)continue;const c=m.get(k);
  if(!c)m.set(k,{id:'',name:nm,kind:e.type,dose:e.amt,unit:e.unit,method:e.method,target:e.target,saved:false});
  else if(!c.saved)Object.assign(c,{kind:e.type,dose:e.amt??c.dose,unit:e.unit||c.unit,method:e.method||c.method,target:e.target||c.target})}
 return cache.prods=[...m.values()]}
const prodByName=n=>{n=String(n||'').trim().toLowerCase();return n?allProducts().find(p=>p.name.trim().toLowerCase()===n):null};
const prodOpts=t=>allProducts().filter(p=>t==='treat'?p.kind==='treat':['fert','supp','manure'].includes(t)?p.kind!=='treat':true).map(p=>`<option value="${esc(p.name)}">`).join('');
const prodEvents=p=>{const n=p.name.trim().toLowerCase();return S.events.filter(e=>String(e.product||'').trim().toLowerCase()===n)};
function prodUse(p){const L=prodEvents(p),q={};let cost=0,last='';for(const e of L){const u=e.unit||'';q[u]=(q[u]||0)+evTotal(e);cost+=+e.cost||0;if(e.date>last)last=e.date}return{times:L.length,qty:q,cost,last,L}}
const qtyTxt=q=>Object.entries(q).filter(([,v])=>v>0).map(([u,v])=>`${nf(v,1)} ${unitName(u)}`).join(' + ');
function renderSupplies(){const el=$('#supIn');if(!el)return;const P=allProducts(),yr=String(new Date().getFullYear()),F=S.supF||(S.supF={g:'',y:''});
 let sS=0,sM=0;for(const e of S.events)if(NUTK.includes(e.type)&&e.date.startsWith(yr)){if(e.type==='treat')sM+=+e.cost||0;else sS+=+e.cost||0}
 const recs=S.events.filter(e=>NUTK.includes(e.type));
 const card=p=>{const u=prodUse(p);return`<div class="pcard"><div class="pc-h"><span class="tchip ${esc(p.kind)}">${esc(kindName(p.kind))}</span><b>${esc(p.name)}</b>${p.saved?'':`<span class="note">${esc(tr('fromRecords'))}</span>`}</div>
  ${p.ingredient?`<div class="meta">${esc(tr('ingredient'))}: ${esc(p.ingredient)}</div>`:''}
  ${p.saved&&(+p.dose||p.method||p.target)?`<div class="meta">${+p.dose?`${esc(tr('dose'))}: ${nf(p.dose,2)} ${esc(unitName(p.unit))} ${esc(tr('perPalm'))}`:''}${p.method?' · '+esc(methodName(p.method)):''}${p.target?' · '+esc(issueName(p.target)):''}</div>`:''}
  ${p.notes?`<div class="meta" dir="auto">${esc(p.notes)}</div>`:''}
  ${u.times?`<div>${esc(tr('givenN',nf(u.times),fmtD(u.last)))}</div><div>${esc(tr('totalGiven'))}: <b>${esc(qtyTxt(u.qty)||'—')}</b>${u.cost?` · ${esc(tr('costTotal'))}: <b>${nf(u.cost,2)} JOD</b>`:''}</div>
  <details><summary>${esc(tr('showRecs',nf(u.times)))}</summary><ul class="hist">${u.L.map(e=>`<li><div class="h"><span>${esc(scopeTxt(e.scope))}</span><time>${esc(fmtD(e.date))}</time></div><div>${+e.amt?`${nf(e.amt,3)} ${esc(unitName(e.unit))} ${esc(tr('perPalm'))} · `:''}${nf(evTotal(e),2)} ${esc(unitName(e.unit))} ${esc(tr('total'))}${+e.cost?` · ${nf(e.cost,2)} JOD`:''}</div>${e.notes?`<div class="meta" dir="auto">${esc(e.notes)}</div>`:''}</li>`).join('')}</ul></details>`:`<div class="meta">${esc(tr('notUsed'))}</div>`}
  <div class="acts"><button class="btn sm primary" data-act="useProd" data-name="${esc(p.name)}">${esc(tr('giveAgain'))}</button><button class="btn sm" data-act="editProd" data-name="${esc(p.name)}">${esc(tr('editDetails'))}</button></div></div>`};
 const list=(ks,none)=>{const L=P.filter(p=>ks.includes(p.kind)).sort((x,y)=>x.name.localeCompare(y.name));return L.length?`<div class="pgrid">${L.map(card).join('')}</div>`:`<p>${esc(tr(none))}</p>`};
 const yrs=seasons();
 el.innerHTML=`<div class="ph2"><div><h1>${esc(tr('supTitle'))}</h1><p>${esc(tr('supSub'))}</p></div><div class="acts"><button class="btn primary" data-act="log" data-type="supp">${esc(tr('giveSupp'))}</button><button class="btn primary" data-act="log" data-type="treat">${esc(tr('giveMed'))}</button><button class="btn" data-act="addProd" data-k="supp">${esc(tr('addProd'))}</button></div></div>
 <div class="kpis"><div class="kpi"><span>${esc(tr('kProducts'))}</span><b>${nf(P.length)}</b></div><div class="kpi"><span>${esc(tr('kRecords'))}</span><b>${nf(recs.length)}</b></div><div class="kpi"><span>${esc(tr('kSpentS',yr))}</span><b>${nf(sS,0)}</b><small>JOD</small></div><div class="kpi"><span>${esc(tr('kSpentM',yr))}</span><b>${nf(sM,0)}</b><small>JOD</small></div></div>
 <div class="box"><h2>${esc(tr('suppsH'))}</h2>${list(['supp','fert','manure'],'noSupps')}</div><div class="box"><h2>${esc(tr('medsH'))}</h2>${list(['treat'],'noMeds')}</div>
 <div class="box"><h2>${esc(tr('everything'))}</h2><div class="filters" style="max-width:560px"><select id="spG" aria-label="${esc(tr('type'))}"><option value="">${esc(tr('grpAll'))}</option><option value="supp"${F.g==='supp'?' selected':''}>${esc(tr('grpSupp'))}</option><option value="treat"${F.g==='treat'?' selected':''}>${esc(tr('grpMed'))}</option></select><select id="spY" aria-label="${esc(tr('season'))}"><option value="">${esc(tr('allYears'))}</option>${yrs.map(y=>`<option${F.y===y?' selected':''}>${y}</option>`).join('')}</select></div><div id="spList"></div></div>`;
 $('#spG').onchange=e=>{F.g=e.target.value;spList()};$('#spY').onchange=e=>{F.y=e.target.value;spList()};spList()}
function spList(){const F=S.supF,L=S.events.filter(e=>NUTK.includes(e.type)&&(!F.g||(F.g==='treat'?e.type==='treat':e.type!=='treat'))&&(!F.y||e.date.startsWith(F.y)));
 $('#spList').innerHTML=L.length?`<div class="scroll"><table class="t stack"><thead><tr><th>${esc(tr('date'))}</th><th>${esc(tr('product'))}</th><th>${esc(tr('type'))}</th><th>${esc(tr('palmsH'))}</th><th class="n">${esc(tr('perPalmH'))}</th><th class="n">${esc(tr('totalH'))}</th><th class="n">${esc(tr('cost'))}</th><th></th></tr></thead><tbody>${L.map(e=>{const T=evTotal(e);return`<tr><td>${esc(fmtD(e.date))}</td><td><b>${esc(e.product||'—')}</b>${e.notes?`<div class="meta" dir="auto">${esc(e.notes)}</div>`:''}</td><td>${esc(typeName(e.type))}</td><td>${esc(scopeTxt(e.scope))}${e.scope&&e.scope.ids?'':' · '+esc(nP(+e.n||0))}</td><td class="n">${+e.amt?nf(e.amt,3)+' '+esc(unitName(e.unit)):'—'}</td><td class="n">${T?nf(T,2)+' '+esc(unitName(e.unit)):'—'}</td><td class="n">${+e.cost?nf(e.cost,2):'—'}</td><td><button class="btn sm" data-act="evEdit" data-id="${esc(e.id)}">${esc(tr('edit'))}</button></td></tr>`}).join('')}</tbody></table></div>`:`<p>${esc(tr('noGiven'))}</p>`}
function openProduct(p,kind){const e=p||{kind:kind||'supp'};
 modal(`<form id="pdf" novalidate>${head(p?tr('edit')+' · '+e.name:tr('newProd'))}
 <div class="row2"><label class="f"><span>${esc(tr('prodName'))}</span><input type="text" name="name" maxlength="120" required value="${esc(e.name||'')}"></label><label class="f"><span>${esc(tr('kind'))}</span><select name="kind">${opts(KINDS,e.kind)}</select></label></div>
 <div class="row2"><label class="f"><span>${esc(tr('dose'))} (${esc(tr('perPalm'))})</span><input type="number" name="dose" min="0" step="any" inputmode="decimal" value="${esc(e.dose??'')}"></label><label class="f"><span>${esc(tr('unit'))}</span><select name="unit">${opts(UNITS,e.unit||'kg')}</select></label></div>
 <div class="row2"><label class="f"><span>${esc(tr('method'))}</span><select name="method">${opts(METHODS,e.method||'','—')}</select></label><label class="f"><span>${esc(tr('target'))}</span><select name="target">${opts(ISSUES,e.target||'','—')}</select></label></div>
 <label class="f"><span>${esc(tr('ingredient'))}</span><input type="text" name="ingredient" maxlength="200" value="${esc(e.ingredient||'')}"></label>
 <label class="f"><span>${esc(tr('notes'))}</span><textarea name="notes" maxlength="1000">${esc(e.notes||'')}</textarea></label>${p&&p.id?`<p class="hint">${esc(tr('prodDelNote'))}</p>`:''}${foot(!!(p&&p.id))}</form>`);
 const F=$('#pdf'),el=n=>F.elements.namedItem(n);
 const del=$('[data-del]',F);if(del)del.onclick=async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent=tr('confirmDel');return}if(!guard())return;try{await retry(()=>S.db.doc('products/'+p.id).delete());closeModal();toast(tr('deleted'))}catch(x){writeErr(x)}};
 F.onsubmit=async ev=>{ev.preventDefault();if(!guard())return;const name=el('name').value.trim();if(!name){el('name').focus();return}
  const body=clean({name,kind:el('kind').value,dose:el('dose').value===''?'':+el('dose').value,unit:el('unit').value,method:el('method').value,target:el('target').value,ingredient:el('ingredient').value.trim(),notes:el('notes').value.trim(),upd:Date.now()});
  try{if(p&&p.id)await retry(()=>S.db.doc('products/'+p.id).set(body));else await retry(()=>S.db.collection('products').add(body));closeModal();toast(tr('saved'))}catch(x){writeErr(x)}}}

/* ---------- assistant data helpers ---------- */
function palmLine(p){const fe=evIndex().fed.get(p.id);return`${p.id}: farm ${p.f} block ${p.b} row ${p.r} palm ${p.p}; ${p.gap?'empty spot':(p.sex==='M'?'male':'female')}; planted ${p.planted} at age ${p.ageAt} (now ${ageOf(p).toFixed(1)} yrs); status ${p.status}${p.issues.length?' ('+p.issues.join(',')+')':''}${fe?'; last fertiliser/supplement '+fe.date+' '+(fe.product||''):''}${p.notes?'; notes: '+p.notes.slice(0,200):''}`}
function evCompact(e){const n=+e.n||scopeIds(e.scope).length,sc=e.scope||{};const where=sc.k==='palm'||sc.k==='palms'?(sc.ids||[]).slice(0,12).join(',')+((sc.ids||[]).length>12?'…':''):sc.k==='all'?'both farms':sc.k==='farm'?sc.f:sc.k==='block'?sc.f+' block '+sc.b:sc.f+' row '+sc.r;
 const kg=e.type==='harvest'?(e.per?Object.values(e.per).reduce((a,v)=>a+(+v||0),0):+e.kg||0):0;
 return[e.date,e.type,where,n+' palms',e.product||'',+e.amt?e.amt+' '+(e.unit||'')+'/palm':'',+e.total?'total '+e.total+' '+(e.unit||''):'',+e.cost?e.cost+' JOD':'',e.target||'',e.setStatus?'status '+e.setStatus:'',kg?kg.toFixed(1)+' kg':'',e.notes?String(e.notes).slice(0,100):''].filter(Boolean).join(' | ')}
function aiContext(msg){const A=act(),st=setting(),idx=evIndex(),L=[];
 for(const f of ['F1','F2']){const F=FARMS[f],P=A.filter(p=>p.f===f);L.push(`${f} "${F.name}": ${P.length} palms, rows 1-${F.rows}, palm numbers 1-${F.pos}, blocks ${['A','B','C','D'].map(b=>b+' '+P.filter(p=>p.b===b).length).join(', ')}.`)}
 L.push(`Palms on the map (scope "all"): ${A.length}. Your own count of palms: ${st.expected}. Default planting ${st.planted} at age ${st.ageAt}. Expected males: ${st.males}; new offshoots planted end of Nov 2026: ${st.newCount}.`);
 const males=A.filter(p=>p.sex==='M').map(p=>p.id);L.push(`Male palms marked (${males.length}): ${males.slice(0,40).join(', ')||'none yet'}.`);
 const bad=A.filter(p=>p.status!=='healthy');L.push(`Palms not healthy (${bad.length}): ${bad.slice(0,60).map(p=>p.id+' '+p.status+(p.issues.length?' '+p.issues.join('/'):'')).join('; ')||'none'}.`);
 L.push(`Palms younger than 1.5 years: ${A.filter(p=>ageOf(p)<1.5).length}.`);
 L.push('Products (saved list and products used in records): '+(allProducts().length?allProducts().slice(0,60).map(p=>{const u=prodUse(p);return`${p.name} (${p.kind}${+p.dose?', usual '+p.dose+' '+(p.unit||'')+'/palm':''}${p.method?', '+p.method:''}${p.ingredient?', '+p.ingredient:''}${p.notes?', notes: '+String(p.notes).replace(/\s+/g,' ').slice(0,400):''}${u.times?', given '+u.times+' times, total '+Object.entries(u.qty).map(([k,v])=>v.toFixed(1)+' '+k).join(' + ')+(u.cost?', cost '+u.cost+' JOD':'')+', last '+u.last:''})`}).join('; '):'none yet')+'.');
 const fedB=[];for(const f of ['F1','F2'])for(const b of ['A','B','C','D']){let last=null;for(const p of A)if(p.f===f&&p.b===b){const e=idx.fed.get(p.id);if(e&&(!last||e.date>last.date))last=e}fedB.push(`${f}-${b}: ${last?last.date+' '+(last.product||last.type):'never'}`)}
 L.push('Last fertiliser/supplement by block: '+fedB.join('; ')+'.');
 try{L.push('Needs attention now (from the app): '+(dueList().join(' | ')||'nothing'))}catch(e){}
 L.push('This month for Medjool in the Jordan Valley: '+MONTHS[new Date().getMonth()].map(t=>t[0]).join(' '));
 L.push(`Records in the log: ${S.events.length}. Newest first (up to 40):`);S.events.slice(0,40).forEach(e=>L.push('- '+evCompact(e)));
 const cur=S.cur&&palms.get(S.cur);if(cur){L.push('Palm open on screen now: '+palmLine(cur));palmEvents(cur).slice(0,15).forEach(e=>L.push('  - '+evCompact(e)))}
 if(S.sel.size){const ids=[...S.sel];L.push(`Palms selected on screen now (${ids.length}): ${ids.slice(0,80).join(', ')}${ids.length>80?'…':''}`)}
 const ment=new Set(),re=/\bF?\s?([12])\s*[-/ ]\s*(\d{1,2})\s*[-/ ]\s*(\d{1,2})\b/gi;let m;while((m=re.exec(msg))&&ment.size<20){const id=`F${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;if(palms.has(id))ment.add(id)}
 if(ment.size){L.push('Palms mentioned in the message:');for(const id of ment){const p=palms.get(id);L.push('- '+palmLine(p));palmEvents(p).slice(0,8).forEach(e=>L.push('  - '+evCompact(e)))}}
 return'FARM DATA\n'+L.join('\n')}
const inList=(v,arr)=>arr.some(a=>a[0]===v)?v:'';
const numOr=v=>v===''||v==null||!isFinite(+v)?'':+v;
const strOr=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
function normScope(s){if(!s||typeof s!=='object')return null;const f=FARMS[s.f]?s.f:null;
 switch(s.k){case 'all':return{k:'all'};case 'farm':return f?{k:'farm',f}:null;case 'block':return f&&['A','B','C','D'].includes(s.b)?{k:'block',f,b:s.b}:null;
 case 'row':return f&&+s.r>0?{k:'row',f,r:Math.round(+s.r)}:null;
 case 'palm':case 'palms':{const ids=[...new Set((Array.isArray(s.ids)?s.ids:[]).map(x=>String(x).toUpperCase().trim()).filter(id=>palms.has(id)))];return ids.length?{k:ids.length===1?'palm':'palms',ids}:null}
 default:return null}}
function normRecord(r){const o=normRecord0(r);if(o&&+o.total>0&&!(+o.amt>0))o.amt=+(o.total/(o.n||1)).toFixed(4);return o}
function normRecord0(r){if(!r||typeof r!=='object'||!TYPES.some(t=>t[0]===r.type))return null;const sc=normScope(r.scope);if(!sc)return null;const n=scopeIds(sc).length;if(!n)return null;
 return clean({type:r.type,date:okDate(r.date)?r.date:today(),scope:sc,n,product:strOr(r.product,120),amt:numOr(r.amt),unit:inList(r.unit,UNITS),method:inList(r.method,METHODS),target:inList(r.target,ISSUES),
  sev:['l','m','h'].includes(r.sev)?r.sev:'',setStatus:r.type==='health'&&['healthy','watch','sick','dead'].includes(r.setStatus)?r.setStatus:'',male:palms.has(String(r.male||'').toUpperCase())?String(r.male).toUpperCase():(r.male==='out'?'out':''),
  total:numOr(r.total),kg:numOr(r.kg),bunches:numOr(r.bunches),grade:inList(r.grade,GRADES),cost:numOr(r.cost),notes:strOr(r.notes,500)})}
function normPalm(u){if(!u||typeof u!=='object')return null;const ids=[...new Set((Array.isArray(u.ids)?u.ids:[]).map(x=>String(x).toUpperCase().trim()).filter(id=>palms.has(id)))];if(!ids.length)return null;
 const x=clean({ids,sex:['F','M'].includes(u.sex)?u.sex:'',status:['healthy','watch','sick','dead','removed'].includes(u.status)?u.status:'',issues:Array.isArray(u.issues)?u.issues.filter(i=>ISSUES.some(a=>a[0]===i)):null,planted:okDate(u.planted)?u.planted:'',ageAt:numOr(u.ageAt),notes:strOr(u.notes,500)});
 if(x.issues&&!x.issues.length)delete x.issues;return Object.keys(x).length>1?x:null}
function normProd(p){if(!p||typeof p!=='object')return null;const name=strOr(p.name,120);if(!name||!KINDS.some(k=>k[0]===p.kind))return null;
 return clean({name,kind:p.kind,dose:numOr(p.dose),unit:inList(p.unit,UNITS)||'kg',method:inList(p.method,METHODS),target:inList(p.target,ISSUES),ingredient:strOr(p.ingredient,200),notes:strOr(p.notes,500)})}
new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while((p=p.previousElementSibling))i+=p.colSpan;const tb=c.closest('table'),h=tb&&tb.tHead&&tb.tHead.rows[0];c.dataset.l=h&&h.cells[i]?h.cells[i].textContent:''}}).observe(document.body,{childList:true,subtree:true});
