/* ---------- accounts and access ----------
   What each person may do comes from how the owner shares this app in Claude:
   - owner: everything;
   - edit access: the finance employee, who works in Finance only;
   - view access: sees everything, finance included, and changes nothing.
   The database rules enforce the same split: farm records are written by the owner only, finance records by the owner and anyone with edit access. */
const ROLES={owner:['roleOwner','roleOwnerD'],finance:['roleFin','roleFinD'],viewer:['roleView','roleViewD']};
const canFarm=()=>!S.role||S.role==='owner'||S.role==='preview';
const canFin=()=>canFarm()||S.role==='finance';
const viewOk=v=>S.role==='finance'?v==='finance':true;
/* c is what user.can('data.write') said. If the platform can't say whether this is the owner, keep the old behaviour
   (anyone who may write sees everything): locking the owner out would be worse, and the database rules still apply. */
function readRole(user,c){const ask=async f=>{try{return user&&typeof user[f]==='function'?await user[f]():null}catch(x){return null}};
 return (async()=>{const o=user?await ask('isOwner'):null;if(o===true||(o!==false&&c!==false))return 'owner';if(o!==false)return 'viewer';
 return (await ask('canEdit')===true||c===true)?'finance':'viewer'})()}
function roleChip(){const rb=$('#roleBtn');if(!rb)return;const r=S.role;rb.hidden=!S.db||!ROLES[r];if(ROLES[r]){rb.textContent=tr(ROLES[r][0]);rb.dataset.r=r}}
function applyRole(){const r=S.role||'owner',b=document.body;
 b.classList.toggle('ro-farm',!canFarm());b.classList.toggle('r-fin',r==='finance');b.classList.toggle('r-view',r==='viewer');roleChip();
 if(!canFarm()&&S.mode!=='view')setMode('view');
 if(!viewOk(S.view)){route();return}
 renderAll()}
/* Yaqob is told when the person talking to him can only look */
function yqAccess(){return S.role==='viewer'?`ACCESS: the person talking to you now is not the owner. They have a view-only account: they can look at everything but cannot save, change or delete anything. Never prepare anything to save: keep "records", "palmUpdates" and "products" empty. If they ask you to record or change something, tell them kindly that their account can only view, and that the owner can change that.\n`:''}
async function openAccess(){const r=S.role||'owner';let myName='';
 try{const p=S.user&&S.user.me?await S.user.me():null;myName=(p&&p.name)||''}catch(e){}
 const card=(k,how)=>`<div class="acc ${k}${k===r?' me':''}"><div class="acc-h"><b>${esc(tr(ROLES[k][0]))}</b>${k===r?`<span class="chip">${esc(tr('accYou'))}</span>`:''}</div><p>${esc(tr(ROLES[k][1]))}</p>${how?`<p class="hint">${esc(how)}</p>`:''}</div>`;
 const done=`<div class="acts"><button type="button" class="btn primary" data-close>${esc(tr('done'))}</button></div>`;
 if(r!=='owner'){modal(`<div class="mb">${head(tr('accMine'))}${myName?`<p class="sub">${esc(tr('accAs',myName))}</p>`:''}<div class="accs">${card(r,'')}</div><p class="hint">${esc(tr('accAsk'))}</p>${done}</div>`);return}
 const by=new Map();for(const x of [...S.events,...S.fin])if(x.by)by.set(x.by,(by.get(x.by)||0)+1);
 modal(`<div class="mb">${head(tr('accTitle'))}<p class="sub">${esc(tr('accSub'))}</p>
 <div class="accs">${card('owner','')}${card('finance',tr('accHowFin'))}${card('viewer',tr('accHowView'))}</div>
 <div class="card"><h3>${esc(tr('accSteps'))}</h3><ol class="steps"><li>${esc(tr('accS1'))}</li><li>${esc(tr('accS2'))}</li><li>${esc(tr('accS3'))}</li><li>${esc(tr('accS4'))}</li></ol><p class="hint">${esc(tr('accNote'))}</p></div>
 ${by.size?`<div><h3>${esc(tr('accWho'))}</h3><ul class="hist">${[...by].map(([id,n])=>`<li><div class="h"><span data-uid="${esc(id)}">…</span><span class="meta">${esc(recN(n))}${id===S.uid?' · '+esc(tr('accYou')):''}</span></div></li>`).join('')}</ul></div>`:''}${done}</div>`);
 names($('#sheet'))}
