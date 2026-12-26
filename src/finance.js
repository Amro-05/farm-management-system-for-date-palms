/* ---------- finance: money in and out of the farms ----------
   finance/<id>: {kind:'exp'|'inc', date, cat, desc, party, qty, unit, price, amount, paid, paidOn, pays:[{date,amt,method,by}],
                  method, due, inv, farm, photo, notes, by, at, upd, eby}. Amounts are in JOD.
   amount is the record's total and paid is what has been paid so far, so a record is paid, partly paid or unpaid. */
const FCATS={exp:[['fert','Fertilisers & supplements','أسمدة ومكملات'],['treat','Pesticides & medicines','مبيدات وأدوية'],['water','Irrigation water','مياه الري'],['power','Electricity','كهرباء'],['fuel','Fuel','محروقات'],['wages','Workers’ wages','أجور العمال'],['pollen','Pollination','التلقيح'],['pack','Packing & boxes','تعبئة وكراتين'],['transport','Transport','نقل'],['equip','Equipment & tools','معدات وأدوات'],['repair','Maintenance & repairs','صيانة وتصليح'],['plants','Offshoots & seedlings','فسائل وأشتال'],['rent','Rent & fees','إيجار ورسوم'],['other','Other expenses','مصاريف أخرى']],
 inc:[['dates','Date sales','بيع التمور'],['offshoots','Offshoot sales','بيع الفسائل'],['grant','Support & grants','دعم ومنح'],['otherIn','Other income','دخل آخر']]};
const FUNITS=[['kg','kg','كغ'],['ton','ton','طن'],['box','box','كرتونة'],['bag','bag','كيس'],['L','litre','لتر'],['m3','m³','م³'],['kWh','kWh','كيلوواط ساعة'],['day','day','يوم'],['h','hour','ساعة'],['pc','piece','قطعة']];
const FMETH=[['cash','Cash','نقدًا'],['bank','Bank transfer','تحويل بنكي'],['cliq','CliQ','كليك'],['cheque','Cheque','شيك'],['card','Card','بطاقة'],['other','Other','غير ذلك']];
const C_INC='var(--green)',C_EXP='var(--date)';
const fAmt=r=>Math.max(0,+r.amount||0),fPaid=r=>Math.min(fAmt(r),Math.max(0,+r.paid||0)),fDue=r=>Math.max(0,fAmt(r)-fPaid(r));
const fState=r=>fDue(r)<0.005?'paid':fPaid(r)>0?'part':'unpaid';
const fLate=r=>fState(r)!=='paid'&&okDate(r.due)&&r.due<today();
const fCat=(k,c)=>{const t=(FCATS[k]||[]).find(x=>x[0]===c)||[...FCATS.exp,...FCATS.inc].find(x=>x[0]===c);return t?pick(t):String(c||'')};
const fUnit=u=>{const t=FUNITS.find(x=>x[0]===u);return t?pick(t):String(u||'')};
const fMeth=m=>{const t=FMETH.find(x=>x[0]===m);return t?pick(t):String(m||'')};
const money=v=>nf(v,3)+' '+tr('jod');
const sumOf=(L,f)=>L.reduce((a,r)=>a+f(r),0);
const okAsset=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{8,64}$/.test(id);
function finYears(){const s=new Set([String(new Date().getFullYear())]);for(const r of S.fin)s.add(r.date.slice(0,4));return[...s].sort().reverse()}
const inPeriod=(r,F)=>(!F.year||r.date.startsWith(F.year))&&(!F.month||r.date.slice(5,7)===F.month);
function catOpts(kind,sel,first){const g=k=>FCATS[k].map(a=>`<option value="${esc(a[0])}"${a[0]===sel?' selected':''}>${esc(pick(a))}</option>`).join('');
 return(first?`<option value="">${esc(first)}</option>`:'')+(kind?g(kind):`<optgroup label="${esc(tr('finExp'))}">${g('exp')}</optgroup><optgroup label="${esc(tr('finInc'))}">${g('inc')}</optgroup>`)}

function renderFinance(){const el=$('#finIn');if(!el)return;const F=S.finF,yrs=finYears(),w=canFin(),key=[lang,yrs.join(),w,!!S.dl].join('|');
 if(S.finBuilt!==key){S.finBuilt=key;if(F.year&&!yrs.includes(F.year))F.year='';
  el.innerHTML=`<div class="ph2"><div><h1>${esc(tr('finTitle'))}</h1><p>${esc(tr('finSub'))}</p></div><div class="acts">${w?`<button class="btn primary" data-act="finAdd" data-k="exp">${esc(tr('finAddExp'))}</button><button class="btn primary" data-act="finAdd" data-k="inc">${esc(tr('finAddInc'))}</button>`:''}<button class="btn" data-act="finCsv">${esc(tr(S.dl?'csv':'copyCsv'))}</button></div></div>
  <div class="filters fper"><select id="ffYear" aria-label="${esc(tr('season'))}"><option value="">${esc(tr('allYears'))}</option>${yrs.map(y=>`<option${F.year===y?' selected':''}>${y}</option>`).join('')}</select><select id="ffMonth" aria-label="${esc(tr('finMonth'))}"><option value="">${esc(tr('finAllMonths'))}</option>${MNAMES.map((m,i)=>`<option value="${pad(i+1)}"${F.month===pad(i+1)?' selected':''}>${esc(pk2(m))}</option>`).join('')}</select></div>
  <div id="finSum"></div>
  <div class="box"><h2>${esc(tr('finRecords'))}</h2><div class="filters"><select id="ffKind" aria-label="${esc(tr('type'))}"><option value="">${esc(tr('finAllKinds'))}</option><option value="exp"${F.kind==='exp'?' selected':''}>${esc(tr('finExp'))}</option><option value="inc"${F.kind==='inc'?' selected':''}>${esc(tr('finInc'))}</option></select>
  <select id="ffCat" aria-label="${esc(tr('finCat'))}">${catOpts(F.kind,F.cat,tr('finAllCats'))}</select><select id="ffSt" aria-label="${esc(tr('finPayL'))}"><option value="">${esc(tr('finAllStates'))}</option>${['paid','part','unpaid','late'].map(k=>`<option value="${k}"${F.st===k?' selected':''}>${esc(tr(k==='late'?'finLate':'fin_'+k))}</option>`).join('')}</select>
  <input type="search" id="ffQ" placeholder="${esc(tr('finSearch'))}" value="${esc(F.q)}"></div><div id="finList"></div></div><div id="finMore"></div>`;
  $('#ffYear').onchange=e=>{F.year=e.target.value;finSummary();finList()};$('#ffMonth').onchange=e=>{F.month=e.target.value;finSummary();finList()};
  $('#ffKind').onchange=e=>{F.kind=e.target.value;if(F.cat&&F.kind&&!FCATS[F.kind].some(c=>c[0]===F.cat))F.cat='';$('#ffCat').innerHTML=catOpts(F.kind,F.cat,tr('finAllCats'));finList()};
  $('#ffCat').onchange=e=>{F.cat=e.target.value;finList()};$('#ffSt').onchange=e=>{F.st=e.target.value;finList()};$('#ffQ').oninput=e=>{F.q=e.target.value;finList()}}
 finSummary();finList()}

function finSummary(){const F=S.finF,L=S.fin.filter(r=>inPeriod(r,F)),w=canFin();
 const inc=sumOf(L.filter(r=>r.kind==='inc'),fAmt),exp=sumOf(L.filter(r=>r.kind!=='inc'),fAmt),net=inc-exp;
 const owedIn=sumOf(S.fin.filter(r=>r.kind==='inc'),fDue),owedOut=sumOf(S.fin.filter(r=>r.kind!=='inc'),fDue),late=S.fin.filter(fLate).length;
 const per=F.year?(F.month?pk2(MNAMES[+F.month-1])+' '+F.year:F.year):tr('allYears');
 const cm=new Map();for(const r of L)if(r.kind!=='inc')cm.set(r.cat||'other',(cm.get(r.cat||'other')||0)+fAmt(r));
 const cats=[...cm].sort((a,b)=>b[1]-a[1]),cmax=Math.max(1,...cats.map(c=>c[1]));
 const im=new Map();for(const r of L)if(r.kind==='inc')im.set(r.cat||'otherIn',(im.get(r.cat||'otherIn')||0)+fAmt(r));
 const incs=[...im].sort((a,b)=>b[1]-a[1]),imax=Math.max(1,...incs.map(c=>c[1]));
 const Y=F.year||String(new Date().getFullYear());
 const months=MNAMES.map((m,i)=>{const R=S.fin.filter(r=>r.date.startsWith(Y+'-'+pad(i+1)));return{m:pk2(m),a:sumOf(R.filter(r=>r.kind==='inc'),fAmt),b:sumOf(R.filter(r=>r.kind!=='inc'),fAmt)}});
 const now=new Date(),lastData=months.reduce((m,x,j)=>x.a||x.b?j:m,-1),upto=Y===String(now.getFullYear())?Math.max(now.getMonth(),lastData):11;
 const un=S.fin.filter(r=>fState(r)!=='paid').sort((a,b)=>(a.due||a.date).localeCompare(b.due||b.date));
 const pm=new Map();for(const r of S.fin){const p=String(r.party||'').trim();if(!p)continue;const k=p.toLowerCase(),o=pm.get(k)||{n:p,out:0,in:0,dOut:0,dIn:0};
  if(r.kind==='inc'){o.in+=fAmt(r);o.dIn+=fDue(r)}else{o.out+=fAmt(r);o.dOut+=fDue(r)}pm.set(k,o)}
 const parties=[...pm.values()].sort((a,b)=>(b.out+b.in)-(a.out+a.in)).slice(0,30);
 const wl=S.events.filter(e=>+e.cost>0&&inPeriod(e,F)),wlc=sumOf(wl,e=>+e.cost||0);
 const n2=v=>v?esc(nf(v,3)):'—';
 $('#finSum').innerHTML=`<div class="kpis fk">
 <div class="kpi"><span>${esc(tr('finInc'))}</span><b class="pos">${esc(nf(inc,3))}</b><small>${esc(tr('jod'))} · ${esc(per)}</small></div>
 <div class="kpi"><span>${esc(tr('finExp'))}</span><b class="neg">${esc(nf(exp,3))}</b><small>${esc(tr('jod'))} · ${esc(per)}</small></div>
 <div class="kpi"><span>${esc(tr(net<0?'finLoss':'finProfit'))}</span><b class="${net<0?'neg':'pos'}">${esc(nf(Math.abs(net),3))}</b><small>${esc(tr('jod'))} · ${esc(per)}</small></div>
 <div class="kpi"><span>${esc(tr('finOwedIn'))}</span><b>${esc(nf(owedIn,3))}</b><small>${esc(tr('jod'))} · ${esc(tr('finNow'))}</small></div>
 <div class="kpi"><span>${esc(tr('finOwedOut'))}</span><b>${esc(nf(owedOut,3))}</b><small>${esc(tr('jod'))}${late?` · <em class="late">${esc(tr('finLateN',nf(late)))}</em>`:` · ${esc(tr('finNow'))}`}</small></div></div>
 <div class="box"><h2>${esc(tr('finUnpaid'))}</h2><p>${esc(tr('finUnpaidP'))}</p>${un.length?`<div class="scroll"><table class="t stack"><thead><tr><th>${esc(tr('finWho'))}</th><th>${esc(tr('finWhat'))}</th><th class="n">${esc(tr('finLeft'))}</th><th>${esc(tr('finDue'))}</th>${w?'<th></th>':''}</tr></thead><tbody>
 ${un.map(r=>`<tr><td>${esc(r.party||'—')}</td><td><span class="tchip ${r.kind==='inc'?'finc':'fexp'}">${esc(tr(r.kind==='inc'?'finTheyOwe':'finYouOwe'))}</span> ${esc(r.desc||fCat(r.kind,r.cat))}</td><td class="n">${esc(money(fDue(r)))}</td><td class="${fLate(r)?'late':''}">${okDate(r.due)?esc(fmtD(r.due)):'—'}</td>${w?`<td><button class="btn sm" data-act="finPay" data-id="${esc(r.id)}">${esc(tr(r.kind==='inc'?'finGotPay':'finPayBtn'))}</button></td>`:''}</tr>`).join('')}</tbody></table></div>`:`<p class="empty">${esc(tr('finAllPaid'))}</p>`}</div>
 <div class="cols"><div class="box"><h2>${esc(tr('finByCat'))}</h2><p>${esc(per)}</p>${cats.length?bars(cats.map(([c,v])=>({l:fCat('exp',c),v:[v],t:money(v)})),cmax,[C_EXP]):`<p class="empty">${esc(tr('finNoExp'))}</p>`}
 ${wl.length?`<p class="hint">${esc(tr('finWorkLog',money(wlc)))}</p>`:''}</div>
 <div class="box"><h2>${esc(tr('finIncBy'))}</h2><p>${esc(per)}</p>${incs.length?bars(incs.map(([c,v])=>({l:fCat('inc',c),v:[v],t:money(v)})),imax,[C_INC]):`<p class="empty">${esc(tr('finNoInc'))}</p>`}</div></div>`;
 const mo=$('#finMore');if(mo)mo.innerHTML=`<div class="box"><h2>${esc(tr('finByMonth',Y))}</h2><div class="scroll"><table class="t"><thead><tr><th>${esc(tr('finMonth'))}</th><th class="n">${esc(tr('finInc'))}</th><th class="n">${esc(tr('finExp'))}</th><th class="n">${esc(tr('finNet'))}</th></tr></thead><tbody>
 ${months.slice(0,upto+1).map(x=>`<tr><td>${esc(x.m)}</td><td class="n">${n2(x.a)}</td><td class="n">${n2(x.b)}</td><td class="n ${x.a-x.b<0?'neg':x.a-x.b>0?'pos':''}">${x.a||x.b?esc(nf(x.a-x.b,3)):'—'}</td></tr>`).join('')}
 <tr class="tot"><td>${esc(tr('total'))}</td><td class="n">${n2(sumOf(months,x=>x.a))}</td><td class="n">${n2(sumOf(months,x=>x.b))}</td><td class="n">${esc(nf(sumOf(months,x=>x.a-x.b),3))}</td></tr></tbody></table></div></div>
 ${parties.length?`<div class="box"><h2>${esc(tr('finParties'))}</h2><div class="scroll"><table class="t stack"><thead><tr><th>${esc(tr('finWho'))}</th><th class="n">${esc(tr('finPaidTo'))}</th><th class="n">${esc(tr('finGotFrom'))}</th><th class="n">${esc(tr('finYouOwe'))}</th><th class="n">${esc(tr('finTheyOwe'))}</th></tr></thead><tbody>
 ${parties.map(o=>`<tr><td>${esc(o.n)}</td><td class="n">${n2(o.out)}</td><td class="n">${n2(o.in)}</td><td class="n">${n2(o.dOut)}</td><td class="n">${n2(o.dIn)}</td></tr>`).join('')}</tbody></table></div></div>`:''}`}

function finList(){const F=S.finF,q=F.q.trim().toLowerCase(),w=canFin();
 const L=S.fin.filter(r=>inPeriod(r,F)&&(!F.kind||r.kind===F.kind)&&(!F.cat||r.cat===F.cat)&&(!F.st||(F.st==='late'?fLate(r):fState(r)===F.st))
  &&(!q||`${r.desc||''} ${r.party||''} ${r.inv||''} ${r.notes||''} ${fCat(r.kind,r.cat)}`.toLowerCase().includes(q)));
 const el=$('#finList');if(!el)return;
 if(!L.length){el.innerHTML=`<p class="empty">${esc(S.fin.length?tr('noMatch'):tr(w?'finEmpty':'finEmptyRO'))}</p>`;return}
 const g=new Map();for(const r of L){const k=r.date.slice(0,7);if(!g.has(k))g.set(k,[]);g.get(k).push(r)}
 el.innerHTML=[...g].map(([k,rs])=>{const a=sumOf(rs.filter(r=>r.kind==='inc'),fAmt),b=sumOf(rs.filter(r=>r.kind!=='inc'),fAmt);
  return`<div class="month"><h3>${esc(pd(k+'-01').toLocaleDateString(loc(),{month:'long',year:'numeric'}))}<small>${a?`<span class="pos">+${esc(nf(a,3))}</span>`:''}${b?`<span class="neg">−${esc(nf(b,3))}</span>`:''}</small></h3>${rs.map(r=>finRow(r,w)).join('')}</div>`}).join('');
 names(el)}
function finRow(r,w){const st=fState(r),late=fLate(r),qty=+r.qty&&r.unit?`${nf(r.qty,3)} ${esc(fUnit(r.unit))}${+r.price?' × '+esc(money(r.price)):''}`:'';
 const meta=[`<span class="chip ${late?'late':st}">${esc(tr(late?'finLate':'fin_'+st))}</span>`];
 if(st!=='paid')meta.push(esc(tr('finLeftAmt',money(fDue(r)))));if(r.method)meta.push(esc(fMeth(r.method)));if(r.inv)meta.push(esc(tr('finInvNo',r.inv)));if(r.farm&&FARMS[r.farm])meta.push(esc(fShort(r.farm)));
 if(r.by)meta.push(esc(tr('by','')).trim()+' <span data-uid="'+esc(r.by)+'">…</span>');
 return`<div class="ev fin ${r.kind==='inc'?'inc':'exp'}"><time>${esc(fmtD(r.date))}</time><div class="what"><div><span class="tchip ${r.kind==='inc'?'finc':'fexp'}">${esc(fCat(r.kind,r.cat))}</span> <b>${esc(r.desc||'')}</b></div>
 ${r.party||qty?`<div>${esc(r.party||'')}${r.party&&qty?' · ':''}${qty}</div>`:''}<div class="meta">${meta.join(' · ')}</div>${r.notes?`<div class="meta">${esc(r.notes)}</div>`:''}</div>
 <div class="side"><b class="amt">${r.kind==='inc'?'+':'−'}${esc(money(fAmt(r)))}</b>${okAsset(r.photo)?`<a class="btn sm" href="/_blob/${esc(r.photo)}" target="_blank" rel="noopener">${esc(tr('finPhoto'))}</a>`:''}${w&&st!=='paid'?`<button class="btn sm" data-act="finPay" data-id="${esc(r.id)}">${esc(tr(r.kind==='inc'?'finGotPay':'finPayBtn'))}</button>`:''}${w?`<button class="btn sm" data-act="finEdit" data-id="${esc(r.id)}">${esc(tr('edit'))}</button>`:''}</div></div>`}

function openFin(o){if(!canFin()){toast(tr('noPerm'));return}const r=o.edit||{},isNew=!o.edit;let K=r.kind||o.kind||'exp',photo=okAsset(r.photo)?r.photo:'';
 const parties=[...new Set(S.fin.map(x=>String(x.party||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const st=isNew?'paid':fState(r);
 modal(`<form id="ffm" novalidate>${head(tr(isNew?'finNew':'finEditT'))}
 <div class="seg fkind" id="ffK" role="group"><button type="button" data-k="exp">${esc(tr('finExpOne'))}</button><button type="button" data-k="inc">${esc(tr('finIncOne'))}</button></div>
 <div class="row2"><label class="f"><span>${esc(tr('date'))}</span><input type="date" name="date" value="${esc(r.date||today())}"></label><label class="f"><span>${esc(tr('finCat'))}</span><select name="cat"></select></label></div>
 <label class="f"><span>${esc(tr('finWhatL'))}</span><input type="text" name="desc" maxlength="200" autocomplete="off" value="${esc(r.desc||'')}"></label>
 <label class="f"><span id="ffPartyL"></span><input type="text" name="party" maxlength="120" list="ffParties" autocomplete="off" value="${esc(r.party||'')}"><datalist id="ffParties">${parties.map(p=>`<option value="${esc(p)}">`).join('')}</datalist></label>
 <div class="row3"><label class="f"><span>${esc(tr('finQty'))}</span><input type="number" name="qty" min="0" step="any" inputmode="decimal" value="${esc(r.qty??'')}"></label><label class="f"><span>${esc(tr('unit'))}</span><select name="unit">${opts(FUNITS,r.unit||'','—')}</select></label><label class="f"><span>${esc(tr('finPrice'))}</span><input type="number" name="price" min="0" step="any" inputmode="decimal" value="${esc(r.price??'')}"></label></div>
 <label class="f"><span>${esc(tr('finAmount'))}</span><input type="number" name="amount" min="0" step="any" inputmode="decimal" value="${esc(r.amount??'')}"></label>
 <div class="row2"><label class="f"><span>${esc(tr('finPayL'))}</span><select name="pst">${['paid','unpaid','part'].map(k=>`<option value="${k}"${st===k?' selected':''}>${esc(tr('fin_'+k))}</option>`).join('')}</select></label><label class="f"><span>${esc(tr('finMethod'))}</span><select name="method">${opts(FMETH,r.method||'cash')}</select></label></div>
 <div class="row2" id="ffDue"><label class="f" id="ffPaid"><span>${esc(tr('finPaidSoFar'))}</span><input type="number" name="paid" min="0" step="any" inputmode="decimal" value="${esc(st==='part'?fPaid(r):'')}"></label><label class="f"><span>${esc(tr('finDue'))}</span><input type="date" name="due" value="${esc(r.due||'')}"></label></div>
 <div class="row2"><label class="f"><span>${esc(tr('finInv'))}</span><input type="text" name="inv" maxlength="60" autocomplete="off" value="${esc(r.inv||'')}"></label><label class="f"><span>${esc(tr('farm'))}</span><select name="farm"><option value="">${esc(tr('both'))}</option>${['F1','F2'].map(f=>`<option value="${f}"${r.farm===f?' selected':''}>${esc(fShort(f))}</option>`).join('')}</select></label></div>
 ${S.assets?`<div class="f"><span>${esc(tr('finPhotoL'))}</span><div class="fphoto" id="ffPh"></div></div>`:''}
 <label class="f"><span>${esc(tr('notes'))}</span><textarea name="notes" maxlength="2000">${esc(r.notes||'')}</textarea></label>${foot(!isNew)}</form>`);S.finOpen={f:'fin',id:isNew?'':r.id,kind:K};
 const F=$('#ffm');let touched=!!r.amount;
 const kind=k=>{K=k;if(S.finOpen)S.finOpen.kind=k;$$('#ffK button').forEach(b=>b.classList.toggle('on',b.dataset.k===K));const c=F.cat.value||r.cat;F.cat.innerHTML=catOpts(K,FCATS[K].some(x=>x[0]===c)?c:FCATS[K][0][0]);$('#ffPartyL').textContent=tr(K==='inc'?'finFrom':'finTo');F.desc.placeholder=tr(K==='inc'?'finWhatInc':'finWhatExp')};
 const pay=()=>{const v=F.pst.value;$('#ffDue').hidden=v==='paid';$('#ffPaid').hidden=v!=='part'};
 const calc=()=>{const q=parseFloat(F.qty.value),p=parseFloat(F.price.value);if(!touched&&q>0&&p>0)F.amount.value=String(+(q*p).toFixed(3))};
 const ph=()=>{const el=$('#ffPh');if(!el)return;el.innerHTML=photo?`<a href="/_blob/${esc(photo)}" target="_blank" rel="noopener"><img src="/_blob/${esc(photo)}" alt=""></a><button type="button" class="btn sm" id="ffPhX">${esc(tr('finPhotoDel'))}</button>`:`<label class="btn sm">${esc(tr('finPhotoAdd'))}<input type="file" accept="image/*" id="ffFile" hidden></label>`;
  const x=$('#ffPhX');if(x)x.onclick=()=>{photo='';ph()};const fi=$('#ffFile');if(fi)fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f||!guard('fin'))return;toast(tr('uploading'),true);
   try{const b=await shrink(f),u=await S.assets.upload(b,{type:b.type||'image/jpeg'});if(okAsset(u&&u.id)){photo=u.id;toast(tr('finPhotoOk'))}else toast(tr('saveFail'))}catch(e){toast(tr('saveFail'))}ph()}};
 $('#ffK').onclick=e=>{const b=e.target.closest('button');if(b)kind(b.dataset.k)};F.pst.onchange=pay;F.qty.oninput=calc;F.price.oninput=calc;F.amount.oninput=()=>{touched=F.amount.value!==''};kind(K);pay();ph();
 F.onsubmit=async ev=>{ev.preventDefault();if(!guard('fin'))return;const num=n=>{const v=parseFloat(String(F[n].value).replace(',','.'));return isFinite(v)&&v>0?v:0};
  const amount=+num('amount').toFixed(3);if(!amount){toast(tr('finNeedAmt'));F.amount.focus();return}
  const date=okDate(F.date.value)?F.date.value:today(),pst=F.pst.value,paid=pst==='paid'?amount:pst==='unpaid'?0:Math.min(amount,+num('paid').toFixed(3));
  const body=clean({kind:K,date,cat:F.cat.value,desc:F.desc.value.trim(),party:F.party.value.trim(),qty:num('qty')||'',unit:num('qty')?F.unit.value:'',price:num('price')||'',
   amount,paid,paidOn:paid>0?(okDate(r.paidOn)?r.paidOn:date):'',pays:Array.isArray(r.pays)&&r.pays.length?r.pays:undefined,method:F.method.value,due:pst!=='paid'&&okDate(F.due.value)?F.due.value:'',
   inv:F.inv.value.trim(),farm:F.farm.value,photo,notes:F.notes.value.trim(),by:r.by||S.uid||'',at:r.at||Date.now(),upd:Date.now(),eby:isNew?'':(S.uid||'')});
  try{if(isNew)await retry(()=>S.db.collection('finance').add(body));else await retry(()=>S.db.doc('finance/'+r.id).set(body));closeModal();toast(tr('saved'))}catch(x){writeErr(x)}};
 const del=$('[data-del]',F);if(del)del.onclick=async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent=tr('confirmDel');return}if(!guard('fin'))return;
  try{await retry(()=>S.db.doc('finance/'+r.id).delete());closeModal();toast(tr('deleted'))}catch(x){writeErr(x)}}}

function openPay(r){if(!canFin()){toast(tr('noPerm'));return}const left=fDue(r);
 modal(`<form id="fpm" novalidate>${head(tr(r.kind==='inc'?'finGotPayT':'finPayT'))}<p class="sub">${esc(r.party||'')}${r.party?' · ':''}${esc(r.desc||fCat(r.kind,r.cat))}</p>
 <p>${esc(tr('finLeftAmt',money(left)))}</p><div class="row2"><label class="f"><span>${esc(tr('finPayAmt'))}</span><input type="number" name="amt" min="0" step="any" inputmode="decimal" value="${esc(String(+left.toFixed(3)))}"></label><label class="f"><span>${esc(tr('date'))}</span><input type="date" name="date" value="${esc(today())}"></label></div>
 <label class="f"><span>${esc(tr('finMethod'))}</span><select name="method">${opts(FMETH,r.method||'cash')}</select></label>${foot(false)}</form>`);S.finOpen={f:'pay',id:r.id};
 const F=$('#fpm');F.onsubmit=async ev=>{ev.preventDefault();if(!guard('fin'))return;const a=parseFloat(String(F.amt.value).replace(',','.'));if(!(a>0)){toast(tr('finNeedAmt'));return}
  const date=okDate(F.date.value)?F.date.value:today(),pays=[...(Array.isArray(r.pays)?r.pays:[]),clean({date,amt:+a.toFixed(3),method:F.method.value,by:S.uid||''})];
  const {id,...rest}=r,body=clean({...rest,paid:+Math.min(fAmt(r),fPaid(r)+a).toFixed(3),paidOn:date,method:F.method.value,pays,upd:Date.now(),eby:S.uid||''});
  try{await retry(()=>S.db.doc('finance/'+id).set(body));closeModal();toast(tr('saved'))}catch(x){writeErr(x)}}}

function finRows(){return[['date','type','category','description','paid_to_or_received_from','quantity','unit','unit_price_jod','amount_jod','paid_jod','still_due_jod','status','payment_method','due_date','invoice_no','farm','notes'],
 ...S.fin.map(r=>[r.date,r.kind==='inc'?'income':'expense',fCat(r.kind,r.cat),r.desc||'',r.party||'',r.qty??'',r.unit||'',r.price??'',fAmt(r).toFixed(3),fPaid(r).toFixed(3),fDue(r).toFixed(3),fLate(r)?'overdue':fState(r),r.method||'',r.due||'',r.inv||'',r.farm||'',r.notes||''])]}

/* A new version of the app reloads it for everyone who has it open. Keep the money record someone is typing, and open it again after the reload. */
let finHot=null,finHotPend=null;
function finHotInit(){const h=window.claude&&window.claude.hot;if(!h)return;
 try{if(typeof h.ready==='function')h.ready(d=>{if(d&&d.fin&&typeof d.fin==='object')finHotPend=d.fin;finHotTry()})}catch(e){}
 document.addEventListener('input',finHotSave,true);document.addEventListener('change',finHotSave,true)}
function finHotSave(e){const h=window.claude&&window.claude.hot,f=e.target&&e.target.closest?e.target.closest('#ffm,#fpm'):null;if(!h||!f||!S.finOpen)return;
 const vals={};for(const el of f.elements)if(el.name&&el.type!=='file')vals[el.name]=String(el.value);finHot={...S.finOpen,vals};try{h.snapshot(()=>({fin:finHot}))}catch(x){}}
function finHotClear(){if(!finHot)return;finHot=null;const h=window.claude&&window.claude.hot;try{if(h)h.snapshot(()=>({}))}catch(x){}}
function finHotTry(){const d=finHotPend;if(!d||!S.finLoaded||!canFin()||!$('#modal').hidden)return;finHotPend=null;
 const r=d.id?S.fin.find(x=>x.id===d.id):null;if(d.id&&!r)return;
 if(d.f==='pay')openPay(r);else openFin(r?{edit:r}:{kind:d.kind==='inc'?'inc':'exp'});
 const F=$(d.f==='pay'?'#fpm':'#ffm');if(!F)return;if(d.f!=='pay'){const b=$(`#ffK [data-k="${d.kind==='inc'?'inc':'exp'}"]`);if(b)b.click()}
 for(const [k,v] of Object.entries(d.vals||{})){const el=F.elements[k];if(el&&el.name===k&&typeof v==='string'){el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}}}
finHotInit();
