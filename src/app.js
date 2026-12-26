{
'use strict';
const TR=__TR__;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
let lang=store.get('md-lang')==='ar'?'ar':'en';
const tr=(k,...a)=>{const s=STR[k];let t=s?s[lang==='ar'?1:0]:k;a.forEach((v,i)=>{t=t.split('{'+i+'}').join(v)});return t};
const pick=a=>a[lang==='ar'?2:1],pk2=a=>a[lang==='ar'?1:0];
const loc=()=>lang==='ar'?'ar-JO-u-nu-latn':'en-GB';
const nf=(n,d=0)=>Number(n||0).toLocaleString(loc(),{maximumFractionDigits:d});
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const okDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s);
const pd=s=>{const a=String(s||'').split('-').map(Number);return new Date(a[0]||2000,(a[1]||1)-1,a[2]||1)};
const today=()=>ymd(new Date());
const dAgo=s=>Math.round((pd(today())-pd(s))/864e5);
const fmtD=s=>okDate(s)?pd(s).toLocaleDateString(loc(),{day:'numeric',month:'short',year:'numeric'}):'—';
const fmtM=s=>okDate(s)?pd(s).toLocaleDateString(loc(),{month:'short',year:'numeric'}):'—';
const rel=s=>{const d=dAgo(s);return d<=0?tr('today'):tr('daysAgo',nf(d))};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const typeName=k=>{const t=TYPES.find(x=>x[0]===k);return t?pick(t):String(k||'')};
const issueName=k=>{const t=ISSUES.find(x=>x[0]===k);return t?pick(t):String(k||'')};
const unitName=k=>{const t=UNITS.find(x=>x[0]===k);return t?pick(t):String(k||'')};
const opts=(arr,sel,first)=>(first?`<option value="">${esc(first)}</option>`:'')+arr.map(a=>`<option value="${esc(a[0])}"${a[0]===sel?' selected':''}>${esc(pick(a))}</option>`).join('');
const NUTR=['fert','supp','manure'],NEWP={planted:'2026-11-28',ageAt:1};
const DEF={expected:1229,planted:'2023-05-01',ageAt:0,males:14,newCount:27};
const COL={healthy:'#3ddc84',watch:'#ffc21a',sick:'#ff3b3b',dead:'#8d8d8d',F:'#ffb347',M:'#5b9bff',gNew:'#2ee6f0',gYoung:'#b7f04a',gEarly:'#3ddc84',gMature:'#0f9d58',f30:'#3ddc84',f60:'#ffc21a',fOld:'#ff5a3c',yNone:'#a3a3a3'};
let FARMS={},BASE=[],map,pLayer,gLayer,lblLayer,blkLayer,rowLayer,cache={},toastT;
const palms=new Map(),MK=new Map();
const S={products:[],chat:[],aiImg:null,aiImgUrl:'',aiImages:false,aiTypes:[],docs:new Map(),events:[],settings:{},sel:new Set(),cur:null,mode:'view',color:'health',view:'map',ptab:'hist',db:null,user:null,uid:null,canWrite:false,assets:null,dl:null,sync:'conn',added:0,lastAdded:[],season:null,repFarm:'all',logF:{type:'',farm:'',year:'',q:''},logBuilt:null,busy:false,pend:null,role:null,fin:[],finF:{kind:'',cat:'',st:'',q:'',year:String(new Date().getFullYear()),month:''},finBuilt:null,finOpen:null,finLoaded:false};
const setting=()=>({...DEF,...S.settings});

/* ---------- palms ---------- */
function mkPalm(b,d){d=d&&typeof d==='object'?d:{};const st=setting();
 return {id:b.id,f:b.f,b:b.b,r:+b.r||0,p:+b.p||0,lat:isFinite(d.lat)?+d.lat:b.lat,lng:isFinite(d.lng)?+d.lng:b.lng,added:!!(b.added||d.added),gap:!!b.gap&&!d.active,
  sex:d.sex==='M'?'M':'F',planted:okDate(d.planted)?d.planted:st.planted,ageAt:isFinite(d.ageAt)?+d.ageAt:+st.ageAt||0,
  status:['healthy','watch','sick','dead','removed'].includes(d.status)?d.status:'healthy',issues:Array.isArray(d.issues)?d.issues.map(String):[],notes:typeof d.notes==='string'?d.notes:'',
  photos:Array.isArray(d.photos)?d.photos.filter(x=>x&&/^[A-Za-z0-9_-]{8,64}$/.test(x.id)):[]}}
function buildPalms(){palms.clear();
 for(const b of BASE)palms.set(b.id,mkPalm(b,S.docs.get(b.id)));
 for(const [id,d] of S.docs)if(!palms.has(id)&&d&&d.added&&FARMS[d.f]&&isFinite(d.lat)&&isFinite(d.lng)&&/^F[12]-[A-Z0-9-]+$/.test(id))palms.set(id,mkPalm({id,f:d.f,b:String(d.b||''),r:d.r,p:d.p,lat:+d.lat,lng:+d.lng,added:1},d));
 cache={}}
const live=p=>!p.gap&&p.status!=='removed';
const act=f=>{const k='a'+(f||'');return cache[k]||(cache[k]=[...palms.values()].filter(p=>live(p)&&(!f||f==='all'||p.f===f)))};
const ageOf=p=>p.ageAt+Math.max(0,(Date.now()-pd(p.planted))/31557600000);
const ageGroup=a=>a<1.5?'gNew':a<4?'gYoung':a<8?'gEarly':'gMature';
function ageTxt(a){const y=Math.floor(a+1e-6),m=Math.floor((a-y)*12+1e-6);if(y<1)return tr('mo',m);if(!m)return y===1?tr('yr1'):tr('yrs',y);return y===1&&lang==='en'?`1 yr ${m} mo`:tr('yrsMo',y,m)}
const fShort=f=>tr(f==='F1'?'farm1':'farm2');
const nP=n=>+n===1?tr('onePalm'):tr('nPalms',nf(n));
function inScope(sc,p){if(!sc||typeof sc!=='object')return false;switch(sc.k){case 'all':return true;case 'farm':return p.f===sc.f;case 'block':return p.f===sc.f&&p.b===sc.b;case 'row':return p.f===sc.f&&p.r===+sc.r;default:return Array.isArray(sc.ids)&&sc.ids.includes(p.id)}}
function scopeIds(sc){if(!sc||typeof sc!=='object')return[];if(sc.k==='palm'||sc.k==='palms')return(Array.isArray(sc.ids)?sc.ids:[]).filter(id=>palms.has(id));return act().filter(p=>inScope(sc,p)).map(p=>p.id)}
function scopeTxt(sc){if(!sc||typeof sc!=='object')return'';switch(sc.k){case 'all':return tr('scAll');case 'farm':return fShort(sc.f)+' · '+tr('whole');case 'block':return fShort(sc.f)+' · '+tr('block')+' '+sc.b;case 'row':return fShort(sc.f)+' · '+tr('row')+' '+sc.r;default:{const ids=Array.isArray(sc.ids)?sc.ids.map(String):[];if(ids.length<=3)return ids.join(', ');const fs=[...new Set(ids.map(x=>x.slice(0,2)))].filter(f=>FARMS[f]).map(fShort).join(', '),rs=ids.map(x=>+x.split('-')[1]).filter(n=>n>0),lo=Math.min(...rs),hi=Math.max(...rs);return fs+(rs.length?' · '+tr('row')+' '+(lo===hi?lo:lo+'–'+hi):'')+' · '+nP(ids.length)}}}
function scopeFarms(sc){if(!sc)return[];if(sc.k==='all')return['F1','F2'];if(sc.f)return[sc.f];return[...new Set((sc.ids||[]).map(i=>String(i).slice(0,2)))]}
function evIndex(){if(cache.ev)return cache.ev;const fed=new Map(),yld=new Map();
 const evs=[...S.events].sort((a,b)=>a.date.localeCompare(b.date));
 for(const e of evs){if(NUTR.includes(e.type))for(const id of scopeIds(e.scope))fed.set(id,e);
  if(e.type==='harvest'){const y=e.date.slice(0,4);let m=yld.get(y);if(!m)yld.set(y,m=new Map());
   if(e.per&&typeof e.per==='object'){for(const [id,kg] of Object.entries(e.per))m.set(id,(m.get(id)||0)+(+kg||0))}
   else if(+e.kg>0){const ids=scopeIds(e.scope),sh=+e.kg/(ids.length||1);for(const id of ids)m.set(id,(m.get(id)||0)+sh)}}}
 return cache.ev={fed,yld}}
const evTotal=e=>+e.total>0?+e.total:(+e.amt||0)*(+e.n||0);
const palmEvents=p=>S.events.filter(e=>inScope(e.scope,p)||(e.per&&e.per[p.id]!=null));
function seasons(){const s=new Set([String(new Date().getFullYear())]);for(const e of S.events)s.add(e.date.slice(0,4));return[...s].sort().reverse()}
function curSeason(){if(S.season)return S.season;const y=[...evIndex().yld.keys()].sort().pop();return y||String(new Date().getFullYear())}
function yMax(){const m=evIndex().yld.get(curSeason());let x=1;if(m)for(const v of m.values())x=Math.max(x,v);return x}
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return'#'+A.map((v,i)=>pad(Math.round(v+(B[i]-v)*t).toString(16))).join('')};
function colorOf(p){if(p.gap)return'transparent';switch(S.color){
 case 'age':return COL[ageGroup(ageOf(p))];case 'sex':return COL[p.sex];
 case 'fed':{const e=evIndex().fed.get(p.id);if(!e)return COL.fOld;const d=dAgo(e.date);return d<=30?COL.f30:d<=60?COL.f60:COL.fOld}
 case 'yield':{const m=evIndex().yld.get(curSeason()),kg=m&&m.get(p.id);return kg?mix('#fff3b0','#c2410c',Math.min(1,kg/yMax())):COL.yNone}
 default:return COL[p.status]||COL.healthy}}

/* ---------- storage ---------- */
function setSync(s){S.sync=s;let m={ok:['sOk','ok'],conn:['sConn','warn'],slow:['sSlow','warn'],out:['sOut','bad'],read:['sRead','warn'],err:['sErr','bad'],local:['sLocal','warn']}[s]||['sConn','warn'];
 const ro=s==='read'&&S.role==='viewer';if(ro)m=['sRead','ok'];   /* the account badge already says View only */
 const el=$('#sync');el.className='sync '+m[1];el.title=tr(m[0]);el.firstElementChild.textContent=ro?'':tr(m[0])}
function guard(k){if(!S.db){toast(tr(S.sync==='local'?'sLocal':'needSignin'));return false}
 if(!S.canWrite||(k==='fin'?!canFin():!canFarm())){toast(tr(S.role==='finance'?'noPermFarm':'noPerm'));return false}return true}
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>v===''||v===null||(typeof v==='number'&&!isFinite(v))?undefined:v));
async function retry(fn){for(let i=0;;i++){try{return await fn()}catch(e){if(i<3&&e&&(e.code==='unavailable'||e.code==='resource_exhausted')){await sleep(900*(i+1)+Math.random()*500);continue}throw e}}}
function writeErr(e){const c=e&&e.code;if(c==='invalid_argument'){S.canWrite=false;setSync('read');toast(tr('noPerm'))}else if(c==='quota_exceeded')toast(tr('quota'));else toast(tr('saveFail'))}
async function savePalms(ids,patch){if(!guard()||!ids.length)return false;if(S.busy){toast(tr('savingN','…','…'));return false}S.busy=true;let n=0;
 try{for(const id of ids){const p=palms.get(id),prev=S.docs.get(id)||{};const pt=typeof patch==='function'?patch(p,prev):patch;
   const body=clean({...prev,...pt,upd:Date.now()});await retry(()=>S.db.doc('palms/'+id).set(body));n++;if(ids.length>3)toast(tr('savingN',n,ids.length),true)}
  toast(tr('saved'));return true}catch(e){writeErr(e);return false}finally{S.busy=false}}
async function connect(){
 const C=window.claude;if(!C||typeof C.use!=='function'){S.role='preview';setSync('local');memInit();return}
 setSync('conn');initAI();let db=null,user=null;try{[db,user]=await Promise.all([C.use('db'),C.use('user')])}catch(e){}
 S.db=db;S.user=user;if(!db){S.role='preview';setSync('out');renderAll();memInit();return}
 try{S.uid=user?await user.id():null}catch(e){}
 memInit();loadName();
 let c=null;try{c=user&&user.can?await user.can('data.write'):null;S.canWrite=c!==false}catch(e){S.canWrite=true}
 S.role=await readRole(user,c);applyRole();
 C.use('assets').then(a=>{S.assets=a;renderPanel()}).catch(()=>{});
 C.use('downloads').then(d=>{S.dl=d;if(S.view!=='map')renderView()}).catch(()=>{});
 const timer=setTimeout(()=>{if(S.sync==='conn')setSync('slow')},10000);const got=new Set();
 const done=k=>{got.add(k);if(got.size>=3){clearTimeout(timer);setSync(S.canWrite?'ok':'read')}};
 const fail=()=>{clearTimeout(timer);setSync('err')};
 db.collection('palms').onSnapshot(s=>{S.docs=new Map(s.docs.map(d=>[d.id,d.data()]));buildPalms();syncMarkers();renderAll();if(!s.metadata.fromCache)done('p')},fail);
 db.collection('events').onSnapshot(s=>{S.events=s.docs.map(d=>({...d.data(),id:d.id})).filter(e=>okDate(e.date)&&typeof e.type==='string').sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0));cache={};renderAll();if(!s.metadata.fromCache)done('e')},fail);
 db.collection('products').onSnapshot(s=>{S.products=s.docs.map(d=>({...d.data(),id:d.id})).filter(p=>p&&typeof p.name==='string'&&p.name.trim());cache.prods=null;if(S.view==='supplies')renderSupplies()},()=>{});
 db.collection('finance').onSnapshot(s=>{S.fin=s.docs.map(d=>({...d.data(),id:d.id})).filter(r=>r&&okDate(r.date)&&(r.kind==='inc'||r.kind==='exp')).sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0));S.finLoaded=true;if(S.view==='finance')renderFinance();finHotTry()},()=>{});
 db.doc('settings/main').onSnapshot(s=>{S.settings=s.exists?(s.data()||{}):{};buildPalms();syncMarkers();renderAll();if(!s.metadata.fromCache)done('s')},fail)}

/* ---------- map ---------- */
const has=(z,x,y)=>{const r=TR[z];return!!r&&x>=r[0]&&x<=r[1]&&y>=r[2]&&y<=r[3]};
const t2ll=(x,y,z)=>{const n=2**z;return[Math.atan(Math.sinh(Math.PI*(1-2*y/n)))*180/Math.PI,x/n*360-180]};
const W18=256*2**18;
const toPx=(lat,lng)=>{const s=Math.sin(lat*Math.PI/180);return[(lng+180)/360*W18,(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*W18]};
const toLL=(x,y)=>[Math.atan(Math.sinh(Math.PI*(1-2*y/W18)))*180/Math.PI,x/W18*360-180];
function initMap(){const r=TR[13],bounds=L.latLngBounds(t2ll(r[0],r[2],13),t2ll(r[1]+1,r[3]+1,13));
 map=L.map('map',{preferCanvas:true,zoomControl:false,attributionControl:false,minZoom:13,maxZoom:21,zoomSnap:.5,maxBounds:bounds,maxBoundsViscosity:.9});
 L.control.zoom({position:'bottomright'}).addTo(map);
 const Sat=L.GridLayer.extend({createTile(c,done){const el=document.createElement('div');let z=c.z,x=c.x,y=c.y;
  while(z>=13&&!has(z,x,y)){z--;x=Math.floor(x/2);y=Math.floor(y/2)}
  if(z<13){setTimeout(()=>done(null,el));return el}
  const k=2**(c.z-z),src=`tiles/${z}/${x}/${y}.jpg`;el.style.backgroundImage=`url("${src}")`;el.style.backgroundSize=`${256*k}px ${256*k}px`;el.style.backgroundPosition=`${-(c.x-x*k)*256}px ${-(c.y-y*k)*256}px`;
  const im=new Image();im.onload=im.onerror=()=>done(null,el);im.src=src;return el}});
 new Sat({maxNativeZoom:18,maxZoom:21,minZoom:13,keepBuffer:3}).addTo(map);
 for(const F of Object.values(FARMS))L.polygon(F.outline,{color:'#fff',weight:1.5,opacity:.85,dashArray:'6 6',fill:false,interactive:false}).addTo(map);
 lblLayer=L.layerGroup().addTo(map);blkLayer=L.layerGroup();rowLayer=L.layerGroup();gLayer=L.layerGroup();pLayer=L.layerGroup().addTo(map);
 drawLabels();syncMarkers();
 map.on('zoomend',onZoom);map.on('click',onMapClick);
 zoomFarm('all',false);onZoom();boxSelect()}
function drawLabels(){lblLayer.clearLayers();blkLayer.clearLayers();rowLayer.clearLayers();
 const R=lang==='ar'?'خ':'R',P=lang==='ar'?'ن':'P';
 for(const [f,F] of Object.entries(FARMS)){
  F.lbl=L.marker(F.label,{icon:flIcon(f),keyboard:false}).on('click',()=>zoomFarm(f)).addTo(lblLayer);
  for(const [b,ll] of Object.entries(F.blocks))L.marker(ll,{icon:L.divIcon({className:'blab',html:esc(tr('block'))+' '+esc(b),iconSize:[90,30],iconAnchor:[45,15]}),interactive:false}).addTo(blkLayer);
  F.rowLab.forEach((ll,i)=>L.marker(ll,{icon:L.divIcon({className:'rlab',html:R+(i+1),iconSize:[30,14],iconAnchor:[15,7]}),interactive:false}).addTo(rowLayer));
  F.posLab.forEach((ll,i)=>L.marker(ll,{icon:L.divIcon({className:'rlab',html:P+(i+1),iconSize:[30,14],iconAnchor:[15,7]}),interactive:false}).addTo(rowLayer))}}
function flIcon(f){return L.divIcon({className:'',html:`<div class="flab" style="transform:translate(-50%,-100%)"><b>${esc(fShort(f))} · ${esc(FARMS[f].name)}</b>${esc(tr('nPalms',nf(act(f).length)))}</div>`,iconSize:[0,0],iconAnchor:[0,0]})}
function updateFarmLabels(){for(const [f,F] of Object.entries(FARMS))if(F.lbl)F.lbl.setIcon(flIcon(f))}
const rad=()=>{const z=map?map.getZoom():17;return z<15?1.2:z<16?1.6:z<17?2.2:z<18?3:z<19?4.5:z<20?7.5:z<21?12:18};
function styleOf(p){const r=rad(),on=S.sel.has(p.id)||S.cur===p.id;
 if(p.gap)return{radius:r*.8,color:on?'#ffe14d':'#ffffff',weight:on?3:1.2,dashArray:on?null:'3 3',opacity:.9,fillColor:'#ffffff',fillOpacity:on?.3:.02};
 if(p.status==='removed')return{radius:r*.6,color:'#d0d0d0',weight:1,dashArray:null,opacity:.8,fillColor:'#666666',fillOpacity:.7};
 return{radius:p.sex==='M'?r*1.35:r,color:on?'#ffe14d':(p.sex==='M'?'#cfe0ff':'#ffffff'),weight:on?3.5:(r>6?1.6:r>3?1:.6),dashArray:null,opacity:1,fillColor:colorOf(p),fillOpacity:.95}}
function syncMarkers(){if(!map)return;
 for(const [id,m] of MK)if(!palms.has(id)){pLayer.removeLayer(m);gLayer.removeLayer(m);MK.delete(id)}
 for(const p of palms.values()){let m=MK.get(p.id);
  if(!m){m=L.circleMarker([p.lat,p.lng],{bubblingMouseEvents:false,...styleOf(p)});m.on('click',e=>onPalmClick(p.id,e));m.bindTooltip(p.id,{direction:'top',offset:[0,-5],className:'ptip'});MK.set(p.id,m)}
  else{const ll=m.getLatLng();if(ll.lat!==p.lat||ll.lng!==p.lng)m.setLatLng([p.lat,p.lng])}
  const g=p.gap?gLayer:pLayer,o=p.gap?pLayer:gLayer;if(o.hasLayer(m))o.removeLayer(m);if(!g.hasLayer(m))g.addLayer(m)}
 restyle()}
function restyle(){if(!map)return;for(const [id,m] of MK){const p=palms.get(id);if(p)m.setStyle(styleOf(p))}
 for(const id of [...S.sel,S.cur]){const m=id&&MK.get(id);if(m&&map.hasLayer(m))m.bringToFront()}legend()}
function legend(){const it={health:['healthy','watch','sick','dead'],age:['gNew','gYoung','gEarly','gMature'],sex:['F','M'],fed:['f30','f60','fOld']}[S.color];
 let h=it?it.map(k=>`<span><i style="background:${COL[k]}"></i>${esc(tr(k))}</span>`).join(''):`<span><i style="background:${COL.yNone}"></i>${esc(tr('yNone'))}</span><span><i style="background:#fff3b0"></i>${esc(tr('yLow'))}</span><span><i style="background:#c2410c"></i>${esc(tr('yHigh'))} · ${esc(curSeason())}</span>`;
 $('#legend').innerHTML=h+`<span><i style="background:transparent;border-style:dashed"></i>${esc(tr('emptySpot'))}</span>`}
function onZoom(){const z=map.getZoom(),tg=(l,on)=>on?(map.hasLayer(l)||l.addTo(map)):(map.hasLayer(l)&&map.removeLayer(l));
 tg(gLayer,z>=17);tg(blkLayer,z>=17.5&&z<20);tg(rowLayer,z>=19.5);restyle()}
function zoomFarm(f,anim=true){if(!map)return;const pts=f==='all'?[].concat(...Object.values(FARMS).map(F=>F.outline)):FARMS[f].outline;
 const mob=innerWidth<=900,ph=mob?$('#panel').offsetHeight:0;
 map.fitBounds(L.latLngBounds(pts),{paddingTopLeft:[20,mob?150:140],paddingBottomRight:[20,ph+20],animate:anim,maxZoom:19});
 $$('#farmSeg button').forEach(b=>b.classList.toggle('on',b.dataset.f===f))}
function focusPalm(p){if(!map)return;const z=Math.max(map.getZoom(),19.5),mob=innerWidth<=900,off=mob?$('#panel').offsetHeight/2-40:0;
 map.setView(map.unproject(map.project([p.lat,p.lng],z).add([0,off]),z),z)}
function sheet(s){const p=$('#panel');p.classList.toggle('big',s==='big');p.classList.toggle('min',s==='min');$('#v-map').dataset.ps=s}
function onMapClick(e){if(S.mode==='add'){addPalmAt(e.latlng);return}if(S.boxed)return;if(S.mode==='view'&&S.cur){S.cur=null;restyle();renderPanel()}}
function onPalmClick(id,e){const oe=e.originalEvent||{};
 if(S.mode==='add'){const p=palms.get(id);if(p&&p.gap){setMode('view');openPalm(id)}else toast(tr('exists'));return}
 if(S.mode==='select'||S.mode==='box'||oe.shiftKey||oe.ctrlKey||oe.metaKey){if(S.cur&&!S.sel.size)S.sel.add(S.cur);S.cur=null;S.sel.has(id)?S.sel.delete(id):S.sel.add(id);restyle();renderPanel();return}
 openPalm(id)}
function openPalm(id,fly){const p=palms.get(id);if(!p)return;S.cur=id;S.sel.clear();S.ptab='hist';restyle();renderPanel();if(innerWidth<=900&&$('#panel').classList.contains('min'))sheet('mid');if(fly)focusPalm(p)}
function setMode(m){if(S.mode===m)m='view';S.mode=m;$$('#modebar button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
 if(map){m==='box'?map.dragging.disable():map.dragging.enable();$('#map').style.cursor=m==='add'?'crosshair':m==='box'?'cell':''}
 if(m==='add'){S.cur=null;S.sel.clear();S.added=0;S.lastAdded=[];restyle()}renderPanel()}
function boxSelect(){const el=$('#map'),B={on:false};
 el.addEventListener('pointerdown',e=>{if(S.mode!=='box'||e.button>0||e.target.closest('.leaflet-control'))return;B.on=true;B.a=map.mouseEventToLatLng(e);B.moved=false;B.rect=null});
 el.addEventListener('pointermove',e=>{if(!B.on)return;const b=map.mouseEventToLatLng(e);if(!B.moved&&map.latLngToContainerPoint(b).distanceTo(map.latLngToContainerPoint(B.a))<6)return;B.moved=true;const bb=L.latLngBounds(B.a,b);
  if(!B.rect)B.rect=L.rectangle(bb,{color:'#ffe14d',weight:1.5,fillOpacity:.12,interactive:false}).addTo(map);else B.rect.setBounds(bb)});
 const end=()=>{if(!B.on)return;B.on=false;if(B.moved&&B.rect){const bb=B.rect.getBounds();if(S.cur&&!S.sel.size)S.sel.add(S.cur);S.cur=null;
  for(const p of palms.values())if(live(p)&&bb.contains([p.lat,p.lng]))S.sel.add(p.id);B.rect.remove();restyle();renderPanel();S.boxed=true;setTimeout(()=>S.boxed=false,80)}};
 el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end)}
async function addPalmAt(ll){if(!guard())return;const [x,y]=toPx(ll.lat,ll.lng);let best=null;
 for(const [f,F] of Object.entries(FARMS)){const [ux,uy]=F.u,[vx,vy]=F.v,dx=x-F.o[0],dy=y-F.o[1],det=ux*vy-vx*uy;
  const i=Math.round((dx*vy-vx*dy)/det),j=Math.round((ux*dy-dx*uy)/det),imax=F.imin+F.pos-1,jmax=F.jmin+F.rows-1;
  const d=Math.hypot(Math.max(0,F.imin-i,i-imax),Math.max(0,F.jmin-j,j-jmax));if(!best||d<best.d)best={f,F,i,j,d}}
 if(!best||best.d>25){toast(tr('tooFar'));return}
 const {f,F,i,j}=best,nx=F.o[0]+i*F.u[0]+j*F.v[0],ny=F.o[1]+i*F.u[1]+j*F.v[1],[lat,lng]=toLL(nx,ny);
 for(const p of palms.values()){if(p.f!==f)continue;const [px,py]=toPx(p.lat,p.lng);if(Math.hypot(px-nx,py-ny)<5){if(p.gap){setMode('view');openPalm(p.id)}else if(p.status==='removed'){toast(tr('exists'));openPalm(p.id)}else toast(tr('exists'));return}}
 const r=j-F.jmin+1,pp=i-F.imin+1,b=(i<F.si?'A':'B'),blk=j<F.sj?b:(b==='A'?'C':'D');
 let id=r>=1&&pp>=1&&r<100&&pp<100?`${f}-${pad(r)}-${pad(pp)}`:'';
 if(!id||palms.has(id)){let n=1;while(palms.has(`${f}-X${String(n).padStart(3,'0')}`))n++;id=`${f}-X${String(n).padStart(3,'0')}`}
 const st=setting(),body=clean({added:1,f,b:blk,r,p:pp,lat:+lat.toFixed(7),lng:+lng.toFixed(7),planted:st.planted,ageAt:st.ageAt,upd:Date.now()});
 try{await retry(()=>S.db.doc('palms/'+id).set(body));S.added++;S.lastAdded.push(id);toast(tr('addedOne',id));renderPanel()}catch(e){writeErr(e)}}

/* ---------- panel ---------- */
function renderPanel(){const el=$('#pbody');if(!el)return;const p=S.cur&&palms.get(S.cur);
 el.innerHTML=S.mode==='add'?pAdd():S.sel.size?pMulti():p?(p.gap?pGap(p):pPalm(p)):pOverview();names(el)}
function countText(){const st=setting(),n=act().length,exp=+st.expected||0,d=exp-n;return{d,n,exp,t:d>0?tr('countText',nf(n),nf(exp),nf(d)):d<0?tr('countOver',nf(n),nf(exp),nf(-d)):tr('countOk',nf(n),nf(exp))}}
function pOverview(){const st=setting(),all=act(),males=all.filter(p=>p.sex==='M').length,nw=all.filter(p=>ageOf(p)<1.5).length,c=countText();
 const fc=f=>{const A=act(f),s=A.filter(p=>p.status==='sick').length;return`<button class="fcard" data-act="zoom" data-f="${f}"><div class="t"><b>${esc(fShort(f))}</b><span>${esc(FARMS[f].name)}</span></div><div class="nums"><span><b class="num">${nf(A.length)}</b> ${esc(tr('palms'))}</span><span><b class="num">${nf(A.filter(p=>p.sex==='M').length)}</b> ${esc(tr('males'))}</span><span><b class="num">${nf(A.filter(p=>ageOf(p)<1.5).length)}</b> ${esc(tr('newP'))}</span><span class="${s?'bad':''}"><b class="num">${nf(s)}</b> ${esc(tr('sickP'))}</span></div></button>`};
 const rec=S.events.slice(0,5);
 return`<div><h2>${esc(tr('yourFarms'))}</h2><p class="sub">${esc(tr('ovSub'))}</p></div><div class="fcards">${fc('F1')}${fc('F2')}</div>
 <div class="card ${c.d>0?'warn':''}"><h3>${esc(tr('countTitle'))}</h3><div class="meter"><i style="width:${c.exp?Math.min(100,c.n/c.exp*100):100}%"></i></div><p class="hint" style="color:inherit">${esc(c.t)}</p>
 <div class="acts"><button class="btn sm" data-act="mode" data-m="add">${esc(tr('addMissing'))}</button><button class="btn sm ghost" data-act="settings">${esc(tr('changeCount'))}</button></div></div>
 ${AI?yqCard():''}<div class="card"><h3>${esc(tr('setup'))}</h3><ul class="checks"><li class="${males>=st.males?'done':''}"><span>${esc(tr('ckMale',st.males,males))}</span></li><li class="${nw>=st.newCount?'done':''}"><span>${esc(tr('ckNew',st.newCount,nw))}</span></li><li class="${S.settings.planted?'done':''}"><span>${esc(tr('ckDate',fmtM(st.planted)))} <button class="linkbtn" data-act="settings">${esc(tr('edit'))}</button></span></li></ul><p class="hint">${esc(tr('howMark'))}</p></div>
 <div class="grid2"><button class="btn primary" data-act="log" data-type="supp">${esc(tr('giveSupp'))}</button><button class="btn primary" data-act="log" data-type="treat">${esc(tr('giveMed'))}</button><button class="btn" data-act="hsheet">${esc(tr('harvestSheet'))}</button><button class="btn" data-act="log">${esc(tr('otherWork'))}</button></div>
 <div><h3>${esc(tr('recent'))}</h3>${rec.length?`<ul class="hist">${rec.map(e=>histItem(e)).join('')}</ul>`:`<p class="empty">${esc(tr('noWork'))}</p>`}</div><p class="hint">${esc(tr('dataNote'))}</p>`}
function evLine(e,p){const b=[];if(e.product)b.push(esc(e.product));
 if(+e.amt)b.push(`${nf(e.amt,2)} ${esc(unitName(e.unit))} ${esc(tr('perPalm'))}`);
 if(e.type==='harvest'){const kg=p?(e.per?(+e.per[p.id]||0):(+e.kg||0)/(+e.n||1)):(e.per?Object.values(e.per).reduce((a,v)=>a+(+v||0),0):+e.kg||0);b.push(`${nf(kg,1)} ${esc(tr('kg'))}`)}
 if(e.target)b.push(esc(issueName(e.target)));if(e.male)b.push(esc(tr('male'))+': '+esc(e.male==='out'?tr('outside'):e.male));return b.join(' · ')}
function histItem(e,p){const l=evLine(e,p);return`<li><div class="h"><span><span class="tchip ${esc(e.type)}">${esc(typeName(e.type))}</span>${p?'':` <span class="meta">${esc(scopeTxt(e.scope))}</span>`}</span><time>${esc(fmtD(e.date))}</time></div>${l?`<div>${l}</div>`:''}${e.notes?`<div class="meta">${esc(e.notes)}</div>`:''}</li>`}
function nbr(p){const g=d=>{const id=`${p.f}-${pad(p.r)}-${pad(p.p+d)}`;return palms.has(id)?id:null};return{prev:g(-1),next:g(1)}}
function pPalm(p){const a=ageOf(p),idx=evIndex(),fe=idx.fed.get(p.id),yNow=String(new Date().getFullYear()),nb=nbr(p);
 let tot=0;const ys=[];for(const [y,m] of idx.yld){const kg=m.get(p.id);if(kg){tot+=kg;ys.push([y,kg])}}ys.sort((x,y)=>y[0].localeCompare(x[0]));
 const stage=p.sex==='M'?tr('stMale'):tr({gNew:'stNew',gYoung:'stYoung',gEarly:'stEarly',gMature:'stMature'}[ageGroup(a)]);
 let tab;if(S.ptab==='harv')tab=ys.length?`<table class="t"><thead><tr><th>${esc(tr('season'))}</th><th class="n">${esc(tr('kg'))}</th></tr></thead><tbody>${ys.map(([y,kg])=>`<tr><td>${esc(y)}</td><td class="n">${nf(kg,1)}</td></tr>`).join('')}</tbody></table>`:`<p class="empty">${esc(tr('noHarv'))}</p>`;
 else if(S.ptab==='photos')tab=(p.photos.length?`<div class="photos">${p.photos.map(ph=>`<a href="/_blob/${esc(ph.id)}" target="_blank" rel="noopener"><img src="/_blob/${esc(ph.id)}" alt="${esc(p.id)} ${esc(fmtD(ph.date))}" loading="lazy"></a>`).join('')}</div>`:`<p class="empty">${esc(tr('noPhotos'))}</p>`)+(S.assets?'':`<p class="hint">${esc(tr('photosEditors'))}</p>`);
 else{const ev=palmEvents(p);tab=ev.length?`<ul class="hist">${ev.map(e=>histItem(e,p)).join('')}</ul>`:`<p class="empty">${esc(tr('noHist'))}</p>`}
 return`<div><div class="idrow"><span class="dot" style="background:${colorOf(p)}"></span><h2>${esc(p.id)}</h2><button class="x" data-act="close" aria-label="${esc(tr('cancel'))}">×</button></div>
 <p class="sub">${esc(fShort(p.f))} · ${esc(tr('block'))} ${esc(p.b)} · ${esc(tr('row'))} ${p.r} · ${esc(tr('palm'))} ${p.p}</p></div>
 <div class="chips"><span class="chip ${p.sex==='M'?'male':''}">${esc(tr(p.sex))}</span><span class="chip">${esc(ageTxt(a))}</span><span class="chip ${esc(p.status)}">${esc(tr(p.status))}</span></div>
 <dl class="facts"><div><dt>${esc(tr('planted'))}</dt><dd>${esc(p.ageAt>0?tr('ageWhen',fmtM(p.planted),ageTxt(p.ageAt)):fmtM(p.planted))}</dd></div><div><dt>${esc(tr('stage'))}</dt><dd>${esc(stage)}</dd></div>
 <div><dt>${esc(tr('lastFed'))}</dt><dd>${fe?esc(rel(fe.date))+(fe.product?' · '+esc(fe.product):''):esc(tr('never'))}</dd></div><div><dt>${esc(tr('lastMed'))}</dt><dd>${(()=>{const lm=S.events.find(x=>x.type==='treat'&&inScope(x.scope,p));return lm?esc(rel(lm.date))+(lm.product?' · '+esc(lm.product):'')+(lm.target?' · '+esc(issueName(lm.target)):''):esc(tr('never'))})()}</dd></div>
 <div><dt>${esc(tr('harvestY',yNow))}</dt><dd>${nf((idx.yld.get(yNow)||new Map()).get(p.id)||0,1)} ${esc(tr('kg'))}</dd></div><div><dt>${esc(tr('allSeasons'))}</dt><dd>${nf(tot,1)} ${esc(tr('kg'))}</dd></div>
 <div><dt>${esc(tr('problems'))}</dt><dd>${p.issues.length?p.issues.map(i=>esc(issueName(i))).join(', '):esc(tr('none'))}</dd></div>${p.notes?`<div><dt>${esc(tr('notes'))}</dt><dd>${esc(p.notes)}</dd></div>`:''}</dl>
 <div class="acts"><button class="btn primary" data-act="logPalm" data-type="supp">${esc(tr('giveSupp'))}</button><button class="btn primary" data-act="logPalm" data-type="treat">${esc(tr('giveMed'))}</button></div><div class="acts"><button class="btn" data-act="logPalm">${esc(tr('otherRec'))}</button><button class="btn" data-act="editPalm">${esc(tr('editDetails'))}</button>${S.assets?`<label class="btn">${esc(tr('addPhoto'))}<input type="file" accept="image/*" data-act="photo" hidden></label>`:''}</div>${AI?`<div class="acts"><button class="btn ai" data-act="askPalm"><img class="yq-av sm" src="${YQ_IMG}" alt="">${esc(tr('askAbout'))}</button>${S.aiImages?`<button class="btn ai" data-act="askPhoto">${ico(IC.cam,18)}${esc(tr('askPhotoBtn'))}</button>`:''}</div>`:''}
 <div class="acts"><span class="hint" style="align-self:center">${esc(tr('markAs'))}:</span><button class="btn sm" data-act="quick" data-q="${p.sex==='M'?'F':'M'}">${esc(tr(p.sex==='M'?'F':'M'))}</button><button class="btn sm" data-act="quick" data-q="new">${esc(tr('newPlanting'))}</button></div>
 <div><div class="tabs2">${[['hist','history'],['harv','harvest'],['photos','photos']].map(([k,l])=>`<button data-act="ptab" data-k="${k}" class="${S.ptab===k?'on':''}">${esc(tr(l))}</button>`).join('')}</div>${tab}</div>
 <div class="pnav">${nb.prev?`<button class="btn sm" data-act="go" data-id="${esc(nb.prev)}">‹ ${esc(nb.prev)}</button>`:'<span></span>'}${nb.next?`<button class="btn sm" data-act="go" data-id="${esc(nb.next)}">${esc(nb.next)} ›</button>`:''}</div>
 <div class="acts"><button class="btn sm ghost" data-act="selRow">${esc(tr('selRow'))}</button><button class="btn sm ghost" data-act="selBlock">${esc(tr('selBlock',p.b))}</button></div>`}
function pGap(p){return`<div><div class="idrow"><span class="dot" style="background:transparent;border-style:dashed"></span><h2>${esc(p.id)}</h2><button class="x" data-act="close">×</button></div><p class="sub">${esc(tr('gapTitle'))} · ${esc(fShort(p.f))} · ${esc(tr('row'))} ${p.r} · ${esc(tr('palm'))} ${p.p}</p></div>
 <p style="margin:0">${esc(tr('gapText'))}</p><div class="acts"><button class="btn primary" data-act="plantGap" data-q="new">${esc(tr('preNew'))}</button><button class="btn" data-act="plantGap" data-q="2023">${esc(tr('pre2023'))}</button></div>`}
function pMulti(){const L=[...S.sel].map(id=>palms.get(id)).filter(Boolean),rows=L.map(p=>p.r),lo=Math.min(...rows),hi=Math.max(...rows);
 const farms=[...new Set(L.map(p=>p.f))].map(fShort).join(', '),blocks=[...new Set(L.map(p=>p.b))].sort().join(', ');
 return`<div><div class="idrow"><h2 style="font-size:24px">${esc(tr('nSel',nf(L.length)))}</h2><button class="x" data-act="clearSel">×</button></div><p class="sub">${esc(farms)} · ${esc(tr('block'))} ${esc(blocks)} · ${esc(tr('row'))} ${lo===hi?lo:lo+'–'+hi}</p></div>
 <div class="acts"><button class="btn primary" data-act="logSel" data-type="supp">${esc(tr('giveSupp'))}</button><button class="btn primary" data-act="logSel" data-type="treat">${esc(tr('giveMed'))}</button></div><div class="acts"><button class="btn" data-act="logSel">${esc(tr('otherRec'))}</button><button class="btn" data-act="hsheetSel">${esc(tr('harvestSheet'))}</button></div>
 <div class="card"><h3>${esc(tr('changeThese'))}</h3><div class="grid2"><button class="btn sm" data-act="bulk" data-q="M">${esc(tr('markMale'))}</button><button class="btn sm" data-act="bulk" data-q="F">${esc(tr('markFemale'))}</button><button class="btn sm" data-act="bulk" data-q="new">${esc(tr('newPlanting'))}</button><button class="btn sm" data-act="editSel">${esc(tr('plantHealth'))}</button></div></div>
 <ul class="hist">${L.slice(0,80).map(p=>`<li><div class="h"><button class="linkbtn" data-act="go" data-id="${esc(p.id)}">${esc(p.id)}</button><span class="meta">${p.gap?esc(tr('emptySpot')):esc(tr(p.sex))+' · '+esc(ageTxt(ageOf(p)))+' · '+esc(tr(p.status))}</span></div></li>`).join('')}</ul>
 <p class="hint">${esc(tr('selTip'))}</p><button class="btn ghost" data-act="clearSel">${esc(tr('clearSel'))}</button>`}
function pAdd(){const c=countText();return`<div><div class="idrow"><h2 style="font-size:24px">${esc(tr('addTitle'))}</h2><button class="x" data-act="mode" data-m="add">×</button></div><p class="sub">${esc(tr('addText'))}</p></div>
 <p style="margin:0"><b>${esc(tr('addedN',nf(S.added)))}</b></p><div class="acts">${S.lastAdded.length?`<button class="btn" data-act="undoAdd">${esc(tr('undo',S.lastAdded[S.lastAdded.length-1]))}</button>`:''}<button class="btn primary" data-act="mode" data-m="add">${esc(tr('done'))}</button></div>
 <div class="card ${c.d>0?'warn':''}"><div class="meter"><i style="width:${c.exp?Math.min(100,c.n/c.exp*100):100}%"></i></div><p class="hint" style="color:inherit">${esc(c.t)}</p></div>`}
const patchFor=q=>q==='M'?{sex:'M'}:q==='F'?{sex:'F'}:{...NEWP,active:1};
async function names(root){const els=$$('[data-uid]',root);if(!els.length)return;const ids=[...new Set(els.map(e=>e.dataset.uid))];let ps={};
 try{ps=S.user&&S.user.profiles?await S.user.profiles(ids)||{}:{}}catch(e){}
 for(const el of els){const id=el.dataset.uid;el.textContent=(ps[id]&&ps[id].name)||tr('someone')}}
async function onAct(ev){const t=ev.target.closest('[data-act]');if(!t||t.tagName==='INPUT'||t.closest('#modal'))return;const a=t.dataset.act,st=setting(),cur=S.cur&&palms.get(S.cur);
 switch(a){
 case 'zoom':zoomFarm(t.dataset.f);break;
 case 'mode':setMode(t.dataset.m);break;
 case 'settings':openSettings();break;
 case 'log':openEvent({type:t.dataset.type});break;
 case 'hsheet':openHarvest({});break;
 case 'close':S.cur=null;restyle();renderPanel();break;
 case 'logPalm':openEvent({scope:{k:'palm',ids:[S.cur]},type:t.dataset.type});break;
 case 'editPalm':openEditPalms([S.cur]);break;
 case 'quick':if(cur)savePalms([cur.id],patchFor(t.dataset.q));break;
 case 'ptab':S.ptab=t.dataset.k;renderPanel();break;
 case 'go':if(S.view!=='map'){S.pend=t.dataset.id;location.hash='map'}else openPalm(t.dataset.id,true);break;
 case 'selRow':if(cur){S.sel=new Set(act(cur.f).filter(p=>p.r===cur.r).map(p=>p.id));S.cur=null;restyle();renderPanel()}break;
 case 'selBlock':if(cur){S.sel=new Set(act(cur.f).filter(p=>p.b===cur.b).map(p=>p.id));S.cur=null;restyle();renderPanel()}break;
 case 'clearSel':S.sel.clear();restyle();renderPanel();break;
 case 'logSel':openEvent({scope:{k:'palms',ids:[...S.sel]},type:t.dataset.type});break;
 case 'hsheetSel':openHarvest({ids:[...S.sel]});break;
 case 'bulk':savePalms([...S.sel],patchFor(t.dataset.q));break;
 case 'editSel':openEditPalms([...S.sel]);break;
 case 'plantGap':if(cur)savePalms([cur.id],{active:1,...(t.dataset.q==='new'?NEWP:{planted:st.planted,ageAt:st.ageAt})});break;
 case 'undoAdd':{const id=S.lastAdded.pop();if(id&&guard()){try{await retry(()=>S.db.doc('palms/'+id).delete());S.added=Math.max(0,S.added-1);toast(tr('deleted'))}catch(e){writeErr(e)}}renderPanel();break}
 case 'evEdit':{const e=S.events.find(x=>x.id===t.dataset.id);if(e)(e.type==='harvest'&&e.per?openHarvest({edit:e}):openEvent({edit:e}));break}
 case 'evDel':if(!t.dataset.armed){t.dataset.armed=1;t.textContent=tr('confirmDel');setTimeout(()=>{if(t.isConnected){delete t.dataset.armed;t.textContent=tr('del')}},4000)}else if(guard()){try{await retry(()=>S.db.doc('events/'+t.dataset.id).delete());toast(tr('deleted'))}catch(e){writeErr(e)}}break;
 case 'useProd':{const p=prodByName(t.dataset.name);if(p)openEvent({prefill:{type:p.kind,product:p.name,amt:p.dose,unit:p.unit,method:p.method,target:p.target}});break}
 case 'editProd':{const p=prodByName(t.dataset.name);if(p)openProduct(p);break}
 case 'addProd':openProduct(null,t.dataset.k);break;
 case 'askPalm':openAI('',{mode:'talk',listen:true});break;
 case 'askPhoto':$('#aiFile').click();openAI('',{mode:'talk'});break;
 case 'openYq':openAI('',{mode:'talk',listen:true});break;
 case 'csvEv':offerCsv('makhlouf-work-log.csv',evRows());break;
 case 'csvPalms':offerCsv('makhlouf-palms.csv',palmRows());break;
 case 'finAdd':openFin({kind:t.dataset.k});break;
 case 'finEdit':{const r=S.fin.find(x=>x.id===t.dataset.id);if(r)openFin({edit:r});break}
 case 'finPay':{const r=S.fin.find(x=>x.id===t.dataset.id);if(r)openPay(r);break}
 case 'finCsv':offerCsv('makhlouf-finance.csv',finRows());break;
 case 'access':openAccess();break}}
async function onChange(ev){const t=ev.target;if(t.dataset.act==='photo'&&t.files&&t.files[0])uploadPhoto(t.files[0])}
async function shrink(file){try{const img=await createImageBitmap(file),s=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',.82))}catch(e){return file}}
async function uploadPhoto(file){if(!S.assets||!guard())return;const id=S.cur;toast(tr('uploading'),true);
 try{const blob=await shrink(file),r=await S.assets.upload(blob,{type:blob.type||'image/jpeg'}),prev=S.docs.get(id)||{};
  await savePalms([id],{photos:[...(Array.isArray(prev.photos)?prev.photos:[]),{id:r.id,date:today()}]});S.ptab='photos';renderPanel()}catch(e){toast(tr('saveFail'))}}

/* ---------- modals ---------- */
function modal(html){S.finOpen=null;const sh=$('#sheet');sh.innerHTML=html;sh.scrollTop=0;$('#modal').hidden=false;const f=$('#sheet input:not([type=hidden]),#sheet select');f&&setTimeout(()=>f.focus({preventScroll:true}),30)}
function closeModal(){$('#modal').hidden=true;$('#sheet').innerHTML='';S.finOpen=null;finHotClear()}
const head=t=>`<div class="mh"><h2>${esc(t)}</h2><button type="button" class="x" data-close aria-label="${esc(tr('cancel'))}">×</button></div>`;
const foot=(del)=>`<div class="acts">${del?`<button type="button" class="btn danger" data-del>${esc(tr('del'))}</button>`:''}<button type="button" class="btn" data-close>${esc(tr('cancel'))}</button><button class="btn primary">${esc(tr('save'))}</button></div>`;
const farmOpts=f=>['F1','F2'].map(x=>`<option value="${x}"${x===f?' selected':''}>${esc(fShort(x))} · ${esc(FARMS[x].name)}</option>`).join('');
function openEvent(o){const e=o.edit||o.prefill||{},sc=e.scope||o.scope||null,cur=S.cur&&palms.get(S.cur);
 const fixed=sc&&Array.isArray(sc.ids)?sc.ids:S.sel.size?[...S.sel]:cur?[cur.id]:[];
 const base=(sc&&sc.f)||(fixed[0]&&palms.get(fixed[0])&&palms.get(fixed[0]).f)||'F1';
 const k0=sc?(sc.ids?'fixed':sc.k):fixed.length?'fixed':'farm';
 const so=[fixed.length?['fixed',fixed.length===1?tr('scPalm',fixed[0]):tr('scSel',nf(fixed.length))]:null,['row',tr('scRow')],['block',tr('scBlock')],['farm',tr('scFarm')],['all',tr('scAll')]].filter(Boolean);
 modal(`<form id="evf" novalidate>${head(o.edit?tr('eEdit'):tr('eTitle'))}
 <div class="row2"><label class="f"><span>${esc(tr('type'))}</span><select name="type">${opts(TYPES,e.type||o.type||'fert')}</select></label><label class="f"><span>${esc(tr('date'))}</span><input type="date" name="date" value="${esc(e.date||today())}" required></label></div>
 <label class="f"><span>${esc(tr('appliesTo'))}</span><select name="sk">${so.map(([v,l])=>`<option value="${v}"${v===k0?' selected':''}>${esc(l)}</option>`).join('')}</select></label>
 <div class="row3" id="scx"><label class="f" data-for="row block farm"><span>${esc(tr('farm'))}</span><select name="sf">${farmOpts(base)}</select></label>
 <label class="f" data-for="block"><span>${esc(tr('block'))}</span><select name="sb">${['A','B','C','D'].map(b=>`<option${sc&&sc.b===b?' selected':''}>${b}</option>`).join('')}</select></label>
 <label class="f" data-for="row"><span>${esc(tr('row'))}</span><input type="number" name="sr" min="1" max="99" inputmode="numeric" value="${esc(sc&&sc.r||cur&&cur.r||1)}"></label></div>
 <div id="tf" style="display:grid;gap:14px"></div><p class="total" id="cnt"></p>
 <div class="row2"><label class="f"><span>${esc(tr('cost'))}</span><input type="number" name="cost" min="0" step="0.01" inputmode="decimal" value="${esc(e.cost??'')}"></label><span></span></div>
 <label class="f"><span>${esc(tr('notes'))}</span><textarea name="notes">${esc(e.notes||'')}</textarea></label>${foot(!!o.edit)}</form>`);
 const F=$('#evf'),el=n=>F.elements.namedItem(n),males=act().filter(p=>p.sex==='M').map(p=>p.id);
 const scope=()=>{const k=F.sk.value;return k==='fixed'?{k:fixed.length===1?'palm':'palms',ids:fixed}:k==='all'?{k}:k==='farm'?{k,f:F.sf.value}:k==='block'?{k,f:F.sf.value,b:F.sb.value}:{k,f:F.sf.value,r:+F.sr.value||1}};
 const tf=()=>{const t=F.type.value,v=n=>{const x=el(n);return x?x.value:String(e[n]??'')};const has=(...ks)=>ks.includes(t);let h='';
  if(has('fert','supp','manure','treat','other','water','thin','bag','prune','offs'))h+=`<label class="f"><span>${esc(tr('product'))}</span><input type="text" name="product" maxlength="120" list="prodList" autocomplete="off" value="${esc(v('product'))}">${allProducts().length?`<small class="note">${esc(tr('pickProd'))}</small>`:''}</label><datalist id="prodList">${prodOpts(t)}</datalist>`;
  if(has('fert','supp','manure','treat','water'))h+=`<div class="row3"><label class="f"><span>${esc(tr('amount'))}</span><input type="number" name="amt" min="0" step="any" inputmode="decimal" value="${esc(v('amt'))}"></label><label class="f"><span>${esc(tr('unit'))}</span><select name="unit">${opts(UNITS,F.dataset.ut?v('unit'):(e.unit||(t==='water'?'L':t==='supp'?'g':'kg')))}</select></label><label class="f"><span>${esc(tr('totalAll'))}</span><input type="number" name="total" min="0" step="any" inputmode="decimal" value="${esc(v('total'))}"></label></div>`;
  if(has('fert','supp','treat'))h+=`<label class="f"><span>${esc(tr('method'))}</span><select name="method">${opts(METHODS,v('method'),'—')}</select></label>`;
  if(has('treat','health'))h+=`<label class="f"><span>${esc(tr('target'))}</span><select name="target">${opts(ISSUES,v('target'),'—')}</select></label>`;
  if(has('health'))h+=`<div class="row2"><label class="f"><span>${esc(tr('severity'))}</span><select name="sev"><option value="">—</option>${[['l','sevL'],['m','sevM'],['h','sevH']].map(([x,k])=>`<option value="${x}"${v('sev')===x?' selected':''}>${esc(tr(k))}</option>`).join('')}</select></label><label class="f"><span>${esc(tr('setStatus'))}</span><select name="setStatus"><option value="">${esc(tr('noChange'))}</option>${['healthy','watch','sick','dead'].map(x=>`<option value="${x}"${v('setStatus')===x?' selected':''}>${esc(tr(x))}</option>`).join('')}</select></label></div>`;
  if(has('poll'))h+=`<label class="f"><span>${esc(tr('male'))}</span><select name="male"><option value="">—</option>${males.map(m=>`<option${v('male')===m?' selected':''}>${esc(m)}</option>`).join('')}<option value="out"${v('male')==='out'?' selected':''}>${esc(tr('outside'))}</option></select></label>`;
  if(has('harvest'))h+=`<div class="row3"><label class="f"><span>${esc(tr('kgTotal'))}</span><input type="number" name="kg" min="0" step="any" inputmode="decimal" value="${esc(v('kg'))}"></label><label class="f"><span>${esc(tr('bunches'))}</span><input type="number" name="bunches" min="0" inputmode="numeric" value="${esc(v('bunches'))}"></label><label class="f"><span>${esc(tr('grade'))}</span><select name="grade">${opts(GRADES,v('grade'),'—')}</select></label></div>`;
  $('#tf').innerHTML=h};
 const upd=()=>{const k=F.sk.value;$$('#scx [data-for]').forEach(l=>l.hidden=!l.dataset.for.split(' ').includes(k));$('#scx').hidden=k==='fixed'||k==='all';
  const n=scopeIds(scope()).length,kg=el('kg')?+el('kg').value:0;
  if(el('amt')&&el('total')){if(F.dataset.tt){if(el('total').value!=='')el('amt').value=+(+el('total').value/(n||1)).toFixed(4)}else el('total').value=el('amt').value===''?'':+(+el('amt').value*n).toFixed(3)}
  const amt=el('amt')?+el('amt').value:0;
  $('#cnt').textContent=amt?tr('totalIs',`${nf(F.dataset.tt&&el('total').value!==''?+el('total').value:amt*n,2)} ${unitName(el('unit').value)}`,nf(n)):kg?tr('perPalmIs',nf(kg/(n||1),2))+' · '+nP(n):nP(n)};
 if(+e.total>0)F.dataset.tt=1;tf();upd();F.type.onchange=()=>{tf();upd()};F.addEventListener('change',ev2=>{if(ev2.target.name==='unit')F.dataset.ut=1});F.addEventListener('input',ev2=>{if(ev2.target.name!=='product')return;F.dataset.ut=1;const p=prodByName(ev2.target.value);if(!p)return;const set=(n,val)=>{const x=el(n);if(x&&val!=null&&val!==''&&(n!=='amt'||x.value===''))x.value=val};set('amt',p.dose);set('unit',p.unit);set('method',p.method);set('target',p.target);upd()});F.oninput=ev3=>{if(ev3.target.name==='total')F.dataset.tt=1;else if(ev3.target.name==='amt')F.dataset.tt='';upd()};F.onchange=e2=>{if(e2.target.name!=='type')upd()};
 const del=$('[data-del]',F);if(del)del.onclick=async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent=tr('confirmDel');return}if(!guard())return;try{await retry(()=>S.db.doc('events/'+e.id).delete());closeModal();toast(tr('deleted'))}catch(x){writeErr(x)}};
 F.onsubmit=async ev=>{ev.preventDefault();if(!guard())return;const sc2=scope(),ids=scopeIds(sc2);if(!ids.length){toast(tr('pickScope'));return}
  if(!okDate(F.date.value)){F.date.focus();return}
  const g=n=>el(n)?el(n).value.trim():'',num=n=>el(n)&&el(n).value!==''?+el(n).value:'';
  const body=clean({type:F.type.value,date:F.date.value,scope:sc2,n:ids.length,product:g('product'),amt:num('amt'),total:F.dataset.tt?num('total'):'',unit:el('amt')?g('unit'):'',method:g('method'),target:g('target'),sev:g('sev'),setStatus:g('setStatus'),male:g('male'),kg:num('kg'),bunches:num('bunches'),grade:g('grade'),cost:num('cost'),notes:g('notes'),by:e.by||S.uid||'',at:e.at||Date.now(),upd:o.edit?Date.now():''});
  const btn=$('button.primary',F);btn.disabled=true;
  try{if(o.edit)await retry(()=>S.db.doc('events/'+e.id).set(body));else await retry(()=>S.db.collection('events').add(body));closeModal();toast(tr('saved'));
   if(body.type==='health'&&body.setStatus){const st=body.setStatus,iss=body.target;await savePalms(ids,(p,prev)=>{const is=new Set(Array.isArray(prev.issues)?prev.issues:[]);if(iss&&st!=='healthy')is.add(iss);if(st==='healthy')is.clear();return{status:st,issues:[...is]}})}}
  catch(x){btn.disabled=false;writeErr(x)}}}
function openHarvest(o){const e=o.edit||{},cur=S.cur&&palms.get(S.cur),ids0=o.ids||(e.per?Object.keys(e.per):null);
 const f0=(ids0&&ids0[0]&&ids0[0].slice(0,2))||(cur&&cur.f)||'F1',r0=(cur&&cur.r)||1;
 modal(`<form id="hsf" novalidate>${head(tr('hsTitle'))}<p class="hint">${esc(tr('hsText'))}</p>
 ${ids0?`<p style="margin:0"><b>${esc(tr('useSel'))}: ${nf(ids0.length)}</b></p>`:`<div class="row2"><label class="f"><span>${esc(tr('farm'))}</span><select name="f">${farmOpts(f0)}</select></label><label class="f"><span>${esc(tr('row'))}</span><input type="number" name="r" min="1" max="99" inputmode="numeric" value="${r0}"></label></div>`}
 <div class="row2"><label class="f"><span>${esc(tr('date'))}</span><input type="date" name="date" value="${esc(e.date||today())}"></label><label class="f"><span>${esc(tr('grade'))}</span><select name="grade">${opts(GRADES,e.grade||'','—')}</select></label></div>
 <div class="scroll"><table class="htable"><thead><tr><th>${esc(tr('palm'))}</th><th>${esc(tr('kg'))}</th><th>${esc(tr('bunches'))}</th></tr></thead><tbody id="hsr"></tbody></table></div>
 <p class="total" id="hst"></p><label class="f"><span>${esc(tr('notes'))}</span><textarea name="notes">${esc(e.notes||'')}</textarea></label>${foot(!!o.edit)}</form>`);
 const F=$('#hsf');let list=[];
 const rows=()=>{list=ids0?ids0.map(id=>palms.get(id)).filter(Boolean):act(F.f.value).filter(p=>p.r===(+F.r.value||1)).sort((a,b)=>a.p-b.p);
  $('#hsr').innerHTML=list.map(p=>`<tr><td><b>${esc(p.id)}</b>${p.sex==='M'?` <span class="chip male">${esc(tr('M'))}</span>`:''}</td><td><input type="number" min="0" step="any" inputmode="decimal" data-kg="${esc(p.id)}" value="${esc(e.per&&e.per[p.id]!=null?e.per[p.id]:'')}"></td><td><input type="number" min="0" inputmode="numeric" data-bn="${esc(p.id)}" value="${esc(e.perB&&e.perB[p.id]!=null?e.perB[p.id]:'')}"></td></tr>`).join('');tot()};
 const tot=()=>{let s=0,n=0;$$('[data-kg]',F).forEach(i=>{if(+i.value>0){s+=+i.value;n++}});$('#hst').textContent=tr('hsTotal',nf(s,1),nf(n))};
 rows();if(!ids0){F.f.onchange=rows;F.r.onchange=rows}F.oninput=tot;
 const del=$('[data-del]',F);if(del)del.onclick=async()=>{if(!del.dataset.armed){del.dataset.armed=1;del.textContent=tr('confirmDel');return}if(!guard())return;try{await retry(()=>S.db.doc('events/'+e.id).delete());closeModal();toast(tr('deleted'))}catch(x){writeErr(x)}};
 F.onsubmit=async ev=>{ev.preventDefault();if(!guard())return;const per={},perB={};let bn=0;
  $$('[data-kg]',F).forEach(i=>{if(+i.value>0)per[i.dataset.kg]=+i.value});$$('[data-bn]',F).forEach(i=>{if(+i.value>0&&per[i.dataset.bn]){perB[i.dataset.bn]=+i.value;bn+=+i.value}});
  const ids=Object.keys(per);if(!ids.length){toast(tr('pickScope'));return}
  const body=clean({type:'harvest',date:okDate(F.date.value)?F.date.value:today(),scope:{k:'palms',ids},n:ids.length,per,perB,bunches:bn||'',grade:F.grade.value,notes:F.notes.value.trim(),by:e.by||S.uid||'',at:e.at||Date.now()});
  try{if(o.edit)await retry(()=>S.db.doc('events/'+e.id).set(body));else await retry(()=>S.db.collection('events').add(body));closeModal();toast(tr('saved'))}catch(x){writeErr(x)}}}
function openEditPalms(ids){ids=ids.filter(id=>palms.has(id));if(!ids.length)return;const one=ids.length===1?palms.get(ids[0]):null,st=setting();
 const sel=(name,vals,cur)=>`<select name="${name}">${one?'':`<option value="">${esc(tr('keep'))}</option>`}${vals.map(v=>`<option value="${v}"${one&&cur===v?' selected':''}>${esc(tr(v))}</option>`).join('')}</select>`;
 modal(`<form id="epf" novalidate>${head(one?tr('editPalm',one.id):tr('editN',nf(ids.length)))}
 <div class="row2"><label class="f"><span>${esc(tr('sex'))}</span>${sel('sex',['F','M'],one&&one.sex)}</label><label class="f"><span>${esc(tr('status'))}</span>${sel('status',['healthy','watch','sick','dead','removed'],one&&one.status)}</label></div>
 <div class="row2"><label class="f"><span>${esc(tr('plantedOn'))}</span><input type="date" name="planted" value="${one?esc(one.planted):''}"></label><label class="f"><span>${esc(tr('ageAt'))}</span><input type="number" name="ageAt" min="0" max="40" step="0.5" inputmode="decimal" value="${one?esc(one.ageAt):''}"></label></div>
 <div class="presets"><button type="button" class="btn sm" data-pre="2023">${esc(tr('pre2023'))}</button><button type="button" class="btn sm" data-pre="new">${esc(tr('preNew'))}</button></div>
 <fieldset style="border:1px solid var(--line);border-radius:12px;padding:10px 12px"><legend style="padding:0 6px;color:var(--mut);font-size:14px">${esc(tr('problems'))}</legend><div class="issues">${ISSUES.map(i=>`<label><input type="checkbox" name="iss" value="${i[0]}"${one&&one.issues.includes(i[0])?' checked':''}>${esc(pick(i))}</label>`).join('')}</div></fieldset>
 ${one?`<label class="f"><span>${esc(tr('notes'))}</span><textarea name="notes" maxlength="2000">${esc(one.notes)}</textarea></label>`:''}<p class="hint">${esc(tr('removeHint'))}</p>${foot(false)}</form>`);
 const F=$('#epf');$$('[data-pre]',F).forEach(b=>b.onclick=()=>{const p=b.dataset.pre==='new'?NEWP:{planted:st.planted,ageAt:st.ageAt};F.planted.value=p.planted;F.ageAt.value=p.ageAt});
 F.onsubmit=async ev=>{ev.preventDefault();const iss=$$('[name=iss]:checked',F).map(i=>i.value),pt={};
  if(F.sex.value)pt.sex=F.sex.value;if(F.status.value)pt.status=F.status.value;if(okDate(F.planted.value))pt.planted=F.planted.value;if(F.ageAt.value!=='')pt.ageAt=+F.ageAt.value;
  if(one){pt.issues=iss;pt.notes=F.notes.value.trim()}const anyNew=!!(pt.planted||pt.status);
  closeModal();await savePalms(ids,(p,prev)=>{const o={...pt};if(!one&&iss.length)o.issues=[...new Set([...(Array.isArray(prev.issues)?prev.issues:[]),...iss])];if(p&&p.gap&&anyNew&&o.status!=='removed')o.active=1;return o})}}
function openSettings(){const st=setting();
 modal(`<form id="stf" novalidate>${head(tr('setTitle'))}<label class="f"><span>${esc(tr('expected'))}</span><input type="number" name="expected" min="0" inputmode="numeric" value="${esc(st.expected)}"></label>
 <div class="row2"><label class="f"><span>${esc(tr('defPlant'))}</span><input type="date" name="planted" value="${esc(st.planted)}"></label><label class="f"><span>${esc(tr('defAge'))}</span><input type="number" name="ageAt" min="0" max="20" step="0.5" value="${esc(st.ageAt)}"></label></div>${foot(false)}</form>`);
 const F=$('#stf');F.onsubmit=async ev=>{ev.preventDefault();if(!guard())return;const body=clean({...S.settings,expected:+F.expected.value||0,planted:okDate(F.planted.value)?F.planted.value:st.planted,ageAt:+F.ageAt.value||0,upd:Date.now()});
  try{await retry(()=>S.db.doc('settings/main').set(body));closeModal();toast(tr('saved'))}catch(x){writeErr(x)}}}

/* ---------- pages ---------- */
function renderLog(){const el=$('#logIn'),yrs=seasons(),F=S.logF;
 if(S.logBuilt!==lang+'|'+yrs.join()+'|'+!!S.dl){S.logBuilt=lang+'|'+yrs.join()+'|'+!!S.dl;
  el.innerHTML=`<div class="ph2"><div><h1>${esc(tr('logTitle'))}</h1><p>${esc(tr('logSub'))}</p></div><div class="acts"><button class="btn primary" data-act="log" data-type="supp">${esc(tr('giveSupp'))}</button><button class="btn primary" data-act="log" data-type="treat">${esc(tr('giveMed'))}</button><button class="btn" data-act="log">${esc(tr('otherWork'))}</button><button class="btn" data-act="hsheet">${esc(tr('harvestSheet'))}</button><button class="btn" data-act="csvEv">${esc(tr(S.dl?'csv':'copyCsv'))}</button></div></div>
  <div class="filters"><select id="lfType" aria-label="${esc(tr('type'))}">${opts(TYPES,F.type,tr('allTypes'))}</select><select id="lfFarm" aria-label="${esc(tr('farm'))}"><option value="">${esc(tr('both'))}</option>${['F1','F2'].map(f=>`<option value="${f}"${F.farm===f?' selected':''}>${esc(fShort(f))}</option>`).join('')}</select>
  <select id="lfYear" aria-label="${esc(tr('season'))}"><option value="">${esc(tr('allYears'))}</option>${yrs.map(y=>`<option${F.year===y?' selected':''}>${y}</option>`).join('')}</select><input type="search" id="lfQ" placeholder="${esc(tr('searchLog'))}" value="${esc(F.q)}"></div><div id="logList"></div>`;
  const on=()=>{F.type=$('#lfType').value;F.farm=$('#lfFarm').value;F.year=$('#lfYear').value;F.q=$('#lfQ').value;logList()};['lfType','lfFarm','lfYear'].forEach(i=>$('#'+i).onchange=on);$('#lfQ').oninput=on}
 logList()}
function logList(){const F=S.logF,q=F.q.trim().toLowerCase();
 const L=S.events.filter(e=>(!F.type||e.type===F.type)&&(!F.year||e.date.startsWith(F.year))&&(!F.farm||scopeFarms(e.scope).includes(F.farm))&&(!q||`${e.product||''} ${e.notes||''} ${typeName(e.type)}`.toLowerCase().includes(q)));
 if(!L.length){$('#logList').innerHTML=`<p class="empty">${esc(S.events.length?tr('noMatch'):tr('emptyLog'))}</p>`;return}
 const g=new Map();for(const e of L){const k=e.date.slice(0,7);if(!g.has(k))g.set(k,[]);g.get(k).push(e)}
 $('#logList').innerHTML=[...g].map(([k,es])=>`<div class="month"><h3>${esc(pd(k+'-01').toLocaleDateString(loc(),{month:'long',year:'numeric'}))}</h3>${es.map(e=>{const n=+e.n||scopeIds(e.scope).length,tot=evTotal({...e,n})?`${nf(evTotal({...e,n}),2)} ${esc(unitName(e.unit))} ${esc(tr('total'))}`:'',l=evLine(e);
  return`<div class="ev"><time>${esc(fmtD(e.date))}</time><div class="what"><div><span class="tchip ${esc(e.type)}">${esc(typeName(e.type))}</span> <b>${esc(scopeTxt(e.scope))}</b>${e.scope&&e.scope.ids?'':` <span class="meta">· ${esc(nP(n))}</span>`}</div>${l?`<div>${l}${tot?' · '+tot:''}</div>`:''}${e.notes?`<div>${esc(e.notes)}</div>`:''}<div class="meta">${e.by?esc(tr('by','')).trim()+' <span data-uid="'+esc(e.by)+'">…</span>':''}${+e.cost?` · ${nf(e.cost,2)} JOD`:''}</div></div>
  <div class="side"><button class="btn sm" data-act="evEdit" data-id="${esc(e.id)}">${esc(tr('edit'))}</button><button class="btn sm danger" data-act="evDel" data-id="${esc(e.id)}">${esc(tr('del'))}</button></div></div>`}).join('')}</div>`).join('');names($('#logList'))}
function bars(rows,max,cols){return`<div class="bars">${rows.map(r=>`<div class="bar"><span>${esc(r.l)}</span><span class="tr">${r.v.map((v,i)=>`<i style="width:${max?v/max*100:0}%;background:${r.c||cols[i]}"></i>`).join('')}</span><span class="v">${esc(r.t)}</span></div>`).join('')}</div>`}
function renderReports(){const yrs=seasons();if(!S.season||!yrs.includes(S.season))S.season=curSeason();if(!yrs.includes(S.season))S.season=yrs[0];
 const F=S.repFarm,A=act(F),idx=evIndex(),Y=S.season,inF=id=>{const p=palms.get(id);return!!p&&(F==='all'||p.f===F)};
 const ym=[...(idx.yld.get(Y)||new Map())].filter(([id,kg])=>inF(id)&&kg>0),yk=ym.reduce((a,[,k])=>a+k,0);
 const attn=A.filter(p=>p.status==='watch'||p.status==='sick'||p.status==='dead');
 const sy=[...yrs].sort().map(y=>{const m=idx.yld.get(y)||new Map();let a=0,b=0;for(const [id,kg] of m){const p=palms.get(id);if(!p)continue;if(p.f==='F1')a+=kg;else b+=kg}return{y,a:F==='F2'?0:a,b:F==='F1'?0:b}});
 const smax=Math.max(1,...sy.map(s=>s.a+s.b));const srt=[...ym].sort((a,b)=>b[1]-a[1]);
 const plist=(L)=>`<table class="t"><tbody>${L.map(([id,kg])=>`<tr><td><a href="#${esc(id)}">${esc(id)}</a></td><td class="n">${nf(kg,1)} ${esc(tr('kg'))}</td></tr>`).join('')}</tbody></table>`;
 const inp=new Map();for(const e of S.events){if(!e.date.startsWith(Y)||e.type==='harvest'||e.type==='health')continue;if(F!=='all'&&!scopeFarms(e.scope).includes(F))continue;
  const k=e.type+'|'+(e.product||'')+'|'+(e.unit||'');const r=inp.get(k)||{type:e.type,product:e.product||'',unit:e.unit||'',times:0,qty:0,cost:0};r.times++;r.qty+=evTotal(e);r.cost+=+e.cost||0;inp.set(k,r)}
 const ag=['gNew','gYoung','gEarly','gMature'].map(g=>({l:tr(g),c:A.filter(p=>ageGroup(ageOf(p))===g).length})),amax=Math.max(1,...ag.map(a=>a.c));
 const lastCheck=p=>{const e=palmEvents(p).find(x=>x.type==='health'||x.type==='treat');return e?fmtD(e.date):'—'};
 $('#repIn').innerHTML=`<div class="ph2"><div><h1>${esc(tr('repTitle'))}</h1><p>${esc(tr('repSub'))}</p></div><div class="filters" style="max-width:520px"><select id="rpS" aria-label="${esc(tr('season'))}">${yrs.map(y=>`<option${y===Y?' selected':''}>${y}</option>`).join('')}</select><select id="rpF" aria-label="${esc(tr('farm'))}"><option value="all">${esc(tr('both'))}</option>${['F1','F2'].map(f=>`<option value="${f}"${F===f?' selected':''}>${esc(fShort(f))}</option>`).join('')}</select></div></div>
 <div class="kpis"><div class="kpi"><span>${esc(tr('kPalms'))}</span><b>${nf(A.length)}</b><small>${esc(tr('ofPalms',nf(setting().expected)))}</small></div><div class="kpi"><span>${esc(tr('kMale'))}</span><b>${nf(A.filter(p=>p.sex==='M').length)}</b></div><div class="kpi"><span>${esc(tr('kNew'))}</span><b>${nf(A.filter(p=>ageOf(p)<1.5).length)}</b></div>
 <div class="kpi"><span>${esc(tr('kAttn'))}</span><b style="color:${attn.length?'var(--red)':'inherit'}">${nf(attn.length)}</b></div><div class="kpi"><span>${esc(tr('kYield',Y))}</span><b>${nf(yk,0)}</b><small>${esc(tr('kg'))}</small></div><div class="kpi"><span>${esc(tr('kAvg'))}</span><b>${ym.length?nf(yk/ym.length,1):'—'}</b><small>${ym.length?esc(tr('kg'))+' · '+esc(tr('nPalms',nf(ym.length))):''}</small></div></div>
 <div class="cols"><div class="box"><h2>${esc(tr('ySeason'))}</h2><p>${esc(tr('ySeasonP'))}</p><div class="key"><span><i style="background:#1c6a44"></i>${esc(tr('farm1'))}</span><span><i style="background:#e9a516"></i>${esc(tr('farm2'))}</span></div>
 ${bars(sy.map(s=>({l:s.y,v:[s.a,s.b],t:nf(s.a+s.b,0)+' '+tr('kg')})),smax,['#1c6a44','#e9a516'])}</div>
 <div class="box"><h2>${esc(tr('mixR'))}</h2>${bars(ag.map(a=>({l:a.l,v:[a.c],t:nf(a.c)})),amax,['#53a06f'])}${bars([{l:tr('F'),v:[A.filter(p=>p.sex==='F').length],t:nf(A.filter(p=>p.sex==='F').length),c:COL.F},{l:tr('M'),v:[A.filter(p=>p.sex==='M').length],t:nf(A.filter(p=>p.sex==='M').length),c:COL.M}],Math.max(1,A.length),[COL.F])}</div></div>
 ${ym.length?`<div class="cols"><div class="box"><h2>${esc(tr('topP',Y))}</h2>${plist(srt.slice(0,10))}</div><div class="box"><h2>${esc(tr('lowP',Y))}</h2>${plist(srt.slice(-10).reverse())}</div></div>`:`<div class="box"><h2>${esc(tr('topP',Y))}</h2><p>${esc(tr('noYield',Y))}</p></div>`}
 <div class="box"><h2>${esc(tr('healthR'))}</h2>${attn.length?`<div class="scroll"><table class="t stack"><thead><tr><th>${esc(tr('palm'))}</th><th>${esc(tr('farm'))}</th><th>${esc(tr('status'))}</th><th>${esc(tr('problems'))}</th><th>${esc(tr('lastCheck'))}</th></tr></thead><tbody>${attn.map(p=>`<tr><td><a href="#${esc(p.id)}">${esc(p.id)}</a></td><td>${esc(fShort(p.f))} · ${esc(tr('block'))} ${esc(p.b)} · ${esc(tr('row'))} ${p.r}</td><td><span class="chip ${esc(p.status)}">${esc(tr(p.status))}</span></td><td>${p.issues.map(i=>esc(issueName(i))).join(', ')||'—'}</td><td>${esc(lastCheck(p))}</td></tr>`).join('')}</tbody></table></div>`:`<p>${esc(tr('allHealthy'))}</p>`}</div>
 <div class="box"><h2>${esc(tr('inputsR',Y))}</h2>${inp.size?`<div class="scroll"><table class="t stack"><thead><tr><th>${esc(tr('type'))}</th><th>${esc(tr('product'))}</th><th class="n">${esc(tr('times'))}</th><th class="n">${esc(tr('totalQty'))}</th><th class="n">${esc(tr('cost'))}</th></tr></thead><tbody>${[...inp.values()].map(r=>`<tr><td>${esc(typeName(r.type))}</td><td>${esc(r.product)||'—'}</td><td class="n">${nf(r.times)}</td><td class="n">${r.qty?nf(r.qty,1)+' '+esc(unitName(r.unit)):'—'}</td><td class="n">${r.cost?nf(r.cost,2):'—'}</td></tr>`).join('')}</tbody></table></div>`:`<p>${esc(tr('noInputs',Y))}</p>`}</div>
 <div class="acts" style="justify-content:flex-start"><button class="btn" data-act="csvPalms">${esc(tr('palmCsv'))}</button><button class="btn" data-act="csvEv">${esc(tr('logTitle'))} (CSV)</button></div>`;
 $('#rpS').onchange=e=>{S.season=e.target.value;renderReports();if(S.color==='yield')restyle()};$('#rpF').onchange=e=>{S.repFarm=e.target.value;renderReports()}}
function dueList(){const st=setting(),A=act(),out=[],m=new Date().getMonth(),idx=evIndex(),males=A.filter(p=>p.sex==='M').length;
 if(males<st.males)out.push(tr('dueMales',st.males,males));
 if(!S.events.some(e=>NUTR.includes(e.type)))out.push(tr('dueFedNever',tr('both')));
 else{const nv=[],old=[];for(const f of ['F1','F2'])for(const b of ['A','B','C','D']){const L=A.filter(p=>p.f===f&&p.b===b);if(!L.length)continue;let last='';for(const p of L){const e=idx.fed.get(p.id);if(e&&e.date>last)last=e.date}
  const lab=`${fShort(f)} ${tr('block')} ${b}`;if(!last)nv.push(lab);else if(dAgo(last)>45)old.push(lab)}
  if(nv.length)out.push(tr('dueFedNever',nv.join(lang==='ar'?'، ':', ')));if(old.length)out.push(tr('dueFed',old.join(lang==='ar'?'، ':', ')))}
 const sk=A.filter(p=>p.status==='sick'||p.status==='watch').length;if(sk)out.push(tr('dueSick',nf(sk)));
 const nw=A.filter(p=>ageOf(p)<1.5).length;if(nw)out.push(tr('dueNew',nf(nw)));
 if(m===0||m===1)out.push(tr('duePoll'));if(m>=7&&m<=9)out.push(tr('dueHarv'));return out}
function renderCare(){const A=act(),m=new Date().getMonth(),young=A.filter(p=>p.sex!=='M'&&ageOf(p)>=1.5).length,nw=A.filter(p=>ageOf(p)<1.5).length,males=A.filter(p=>p.sex==='M').length,due=dueList();
 const order=[...Array(12)].map((_,i)=>(m+i)%12);
 $('#careIn').innerHTML=`<div class="ph2"><div><h1>${esc(tr('careTitle',pk2(MNAMES[m])))}</h1><p>${esc(tr('careSub',nf(young),nf(nw),nf(males||setting().males)))}</p></div></div>
 <div class="box"><h2>${esc(tr('dueNow'))}</h2><ul class="due">${due.length?due.map(d=>`<li>${esc(d)}</li>`).join(''):`<li class="ok">${esc(tr('allGood'))}</li>`}</ul></div>
 <div><h2 style="margin-bottom:12px">${esc(tr('yearRound'))}</h2><div class="months">${order.map(i=>`<div class="mcard${i===m?' now':''}"><h3>${esc(pk2(MNAMES[i]))}${i===m?`<small>${esc(tr('thisMonth'))}</small>`:''}</h3><ul>${MONTHS[i].map(t=>`<li>${esc(pk2(t))}</li>`).join('')}</ul></div>`).join('')}</div></div>
 <div class="cols"><div class="box"><h2>${esc(tr('byAge'))}</h2>${STAGES.map(s=>`<h3>${esc(pk2(s[0]))}</h3><ul>${s[1].map(t=>`<li>${esc(pk2(t))}</li>`).join('')}</ul>`).join('')}</div>
 <div class="box"><h2>${esc(tr('pestTitle'))}</h2>${PESTS.map(s=>`<h3>${esc(pk2(s[0]))}</h3><p style="margin:0;font-size:14px">${esc(pk2(s[1]))}</p>`).join('')}</div></div>
 <div class="box"><h2>${esc(tr('yieldRef'))}</h2><table class="t"><thead><tr><th>${esc(tr('age'))}</th><th class="n">${esc(tr('kg'))} / ${esc(tr('palm'))}</th></tr></thead><tbody>${YREF.map(r=>`<tr><td>${esc(tr('yrs',r[0]))}</td><td class="n">${esc(r[1])}</td></tr>`).join('')}</tbody></table><p>${esc(tr('yieldRefNote'))}</p></div>
 <p class="note">${esc(tr('careNote'))}</p>`}
const csv=rows=>rows.map(r=>r.map(v=>{v=v==null?'':String(v);return/[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(',')).join('\r\n');
async function offerCsv(name,rows){const data='﻿'+csv(rows);if(S.dl){try{await S.dl.save({filename:name,data});return}catch(e){if(e&&e.code==='declined')return}}
 try{await navigator.clipboard.writeText(data);toast(tr('copied'))}catch(e){toast(tr('saveFail'))}}
function palmRows(){const idx=evIndex(),ys=[...idx.yld.keys()].sort();
 const h=['id','farm','block','row','palm','sex','planted','age_at_planting','age_now_years','status','problems','last_fertiliser','last_fertiliser_product',...ys.map(y=>'kg_'+y),'notes','latitude','longitude'];
 return[h,...[...palms.values()].filter(p=>!p.gap).sort((a,b)=>a.id.localeCompare(b.id)).map(p=>{const fe=idx.fed.get(p.id);return[p.id,p.f,p.b,p.r,p.p,p.sex,p.planted,p.ageAt,ageOf(p).toFixed(1),p.status,p.issues.join(' | '),fe?fe.date:'',fe?fe.product||'':'',...ys.map(y=>{const v=(idx.yld.get(y)||new Map()).get(p.id);return v?v.toFixed(1):''}),p.notes,p.lat,p.lng]})]}
function evRows(){return[['date','type','applies_to','palms','product','amount_per_palm','unit','total_amount','method','problem','male_used','kg','bunches','grade','cost_jod','notes'],
 ...S.events.map(e=>{const n=+e.n||scopeIds(e.scope).length,kg=e.per?Object.values(e.per).reduce((a,v)=>a+(+v||0),0):(+e.kg||'');return[e.date,e.type,scopeTxt(e.scope),n,e.product||'',e.amt??'',e.unit||'',evTotal({...e,n})?evTotal({...e,n}).toFixed(2):'',e.method||'',e.target||'',e.male||'',kg,e.bunches??'',e.grade||'',e.cost??'',e.notes||'']})]}

/* ---------- shell ---------- */
function toast(msg,sticky){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,sticky?10000:2600)}
function renderView(){if(S.view==='log')renderLog();else if(S.view==='reports')renderReports();else if(S.view==='care')renderCare();else if(S.view==='supplies')renderSupplies();else if(S.view==='finance')renderFinance();else renderPanel()}
function renderAll(){restyle();renderPanel();updateFarmLabels();if(S.view!=='map')renderView()}
function showView(){const h=decodeURIComponent(location.hash.slice(1));let v=['map','log','supplies','reports','finance','care'].includes(h)?h:'map';if(!viewOk(v)){v='finance';if(h!=='finance')history.replaceState(null,'','#finance')}S.view=v;
 $$('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$$('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));return h}
function route(){const h=showView(),v=S.view;
 if(h==='yaqob'&&S.role!=='finance')openAI('',{mode:'talk',full:true,quiet:true});
 if(v==='map'){if(map)setTimeout(()=>map.invalidateSize(),0);const id=S.pend||h.toUpperCase();S.pend=null;if(palms.has(id))setTimeout(()=>openPalm(id,true),30)}renderView()}
function find(q){q=String(q||'').trim();let m=q.match(/^f?\s*([12])\D+(\d{1,2})\D+(\d{1,2})$/i),id='';
 if(m)id=`F${m[1]}-${pad(+m[2])}-${pad(+m[3])}`;else if((m=q.match(/^f?\s*([12])\W*x\W*(\d+)$/i)))id=`F${m[1]}-X${String(+m[2]).padStart(3,'0')}`;
 if(palms.has(id)){$('#q').blur();openPalm(id,true)}else toast(tr('notFound'))}
function applyLang(){const d=document.documentElement;d.lang=lang;d.dir=lang==='ar'?'rtl':'ltr';
 $$('[data-t]').forEach(el=>el.textContent=tr(el.dataset.t));$$('[data-tp]').forEach(el=>el.placeholder=tr(el.dataset.tp));
 $('#langBtn').textContent=tr('langBtn');document.title=lang==='ar'?'مزارع مخلوف للتمور':'Makhlouf Dates — farm map';
 $('#colorBy').innerHTML=[['health','cHealth'],['age','cAge'],['sex','cSex'],['fed','cFed'],['yield','cYield']].map(([v,k])=>`<option value="${v}"${v===S.color?' selected':''}>${esc(tr(k))}</option>`).join('');
 const b=$('#boot');if(b)b.textContent=tr('loading');setSync(S.sync);S.finBuilt=null;roleChip()}
function bind(){
 $('#langBtn').onclick=()=>{lang=lang==='ar'?'en':'ar';store.set('md-lang',lang);applyLang();S.logBuilt=null;if(map)drawLabels();renderAll();renderView();S.helloTxt='';renderChat();yqVoiceUI();yqState()};
 $('#colorBy').onchange=e=>{S.color=e.target.value;restyle();renderPanel()};
 $('#farmSeg').onclick=e=>{const b=e.target.closest('button');if(b)zoomFarm(b.dataset.f)};
 $('#modebar').onclick=e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)};
 $('#findForm').onsubmit=e=>{e.preventDefault();find($('#q').value)};
 $('#grab').onclick=()=>{const p=$('#panel');sheet(p.classList.contains('min')?'mid':p.classList.contains('big')?'min':'big')};
 document.addEventListener('click',onAct);$('#panel').addEventListener('change',onChange);
 addEventListener('hashchange',route);
 $('#modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.closest('[data-close]'))closeModal()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#modal').hidden){e.preventDefault();closeModal()}})}
async function init(){applyLang();bind();sheet('mid');
 try{const [f,b]=await Promise.all([fetch('farms.json').then(r=>{if(!r.ok)throw r;return r.json()}),fetch('palms.json').then(r=>{if(!r.ok)throw r;return r.json()})]);FARMS=f;BASE=b}
 catch(e){$('#boot').textContent=tr('loadFail');return}
 buildPalms();showView();const vm=$('#v-map');vm.classList.add('on');if(window.L)initMap();else $('#map').innerHTML=`<p style="color:#fff;padding:140px 24px;text-align:center;max-width:34em;margin:0 auto">${esc(tr('mapFail'))}</p>`;vm.classList.toggle('on',S.view==='map');$('#boot').remove();route();connect()}
/*__AI__*/
init();
}
