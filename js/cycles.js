/* Test cycles: assign tested work to one or more teachers (rotation roster), track report dates and staff shares, print the cycle sheet. */
const MONF=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CST=['Assigned','In progress','Report submitted','Delivered','On hold'];
const CSC={'Assigned':'#8a94a3','In progress':'#0b5cab','Report submitted':'#c27a00','Delivered':'#1a8f4c','On hold':'#c0392b'};
const cstag=s=>`<span class="tag" style="background:${CSC[s]||'#555'}">${esc(s)}</span>`;
const tk=n=>Number(n||0).toLocaleString('en-BD',{maximumFractionDigits:2})+'/-';
const tn=c=>(c.teachers||[]).join(', ');
const tnp=c=>(c.teachers||[]).map(n=>n+' ('+(((c.tpct||{})[n])??'')+'%)').join(', ');
/** Equal split of 100% between names (last one takes the rounding remainder). */
function eqPct(names){const n=names.length,o={};if(!n)return o;const b=Math.floor(10000/n)/100;let t=0;names.forEach((x,k)=>{const v=k===n-1?+(100-t).toFixed(2):b;o[x]=v;t+=v});return o}
const cm=()=>can('del');                 // manage rotation roster & defaults (Admin, Faculty)
const CS=()=>DB.cycSet;
const late=c=>c.status!=='Delivered'&&c.status!=='On hold'&&c.deliver&&c.deliver<today();
const itemTest=x=>(x.desc||'')+(x.qty?` – ${x.qty}${x.unit?' '+x.unit:''}`:'');
const cycCount=i=>{const n=(DB.cycles||[]).filter(c=>c.inv===i.id).length;return n?` <small class="mu" title="Test cycles">⟳${n}</small>`:''};
let CF={st:'',t:''},CY=null;
/* ---------- numbering & rotation ---------- */
function cycNo(d){const dt=new Date(d+'T00:00:00'),n=(DB.cycles||[]).filter(c=>{const x=new Date(c.date+'T00:00:00');return x.getMonth()===dt.getMonth()&&x.getFullYear()===dt.getFullYear()}).length+1;return MONF[dt.getMonth()]+'/'+dt.getFullYear()+'-'+String(n).padStart(2,'0')}
function nextTurn(){const R=DB.roster||[];if(!R.length)return null;const last=(DB.cycles||[])[0],i=last?R.findIndex(r=>r.name===last.turn):-1;return R[(i+1)%R.length]}
function pickTeacher(turn){const R=DB.roster||[],i=R.findIndex(r=>r.name===turn);if(i<0)return turn;for(let k=0;k<R.length;k++){const r=R[(i+k)%R.length];if(!r.leave)return r.name}return turn}
const autoRemark=(turn,ts)=>turn&&ts.length&&!ts.includes(turn)?`As per cycle, ${turn} being on leave, ${ts.join(' and ')} ${ts.length>1?'have':'has'} been assigned to perform the work.`:'';
function cycInit(o){const d=today(),turn=(nextTurn()||{}).name||'',t=pickTeacher(turn),teachers=[t].filter(Boolean);
  return{id:'c'+Date.now(),no:cycNo(d),date:d,inv:'',invNo:'',item:null,client:'',addr:'',project:'',test:'',crtc:'',crtcDate:d,cycleVal:0,testVal:0,submit:'',deliver:'',turn,teachers,tpct:eqPct(teachers),shares:structuredClone(CS().shares),remarks:autoRemark(turn,teachers),status:'Assigned',hist:[],by:SES.user.name,created:new Date().toISOString(),...o}}
/* ---------- entry points ---------- */
function cycBlank(){if(!can('write'))return;CY=cycInit({});view='cycedit';draw()}
function cycNew(k){if(!can('write'))return;if(!cur.client)return alert('Enter the client name first.');if(!cur.id){saveInv(false);if(!cur.id)return}
  const x=cur.items[k],amt=(+x.qty||0)*(+x.rate||0);CY=cycInit({inv:cur.id,invNo:cur.no,item:k,client:cur.client,addr:cur.addr||'',project:cur.project||'',crtc:cur.crtc||'',deliver:cur.deliv||'',test:itemTest(x),cycleVal:amt,testVal:+(amt*(CS().pct||100)/100).toFixed(2)});view='cycedit';draw()}
function cycOpen(id,v){const c=DB.cycles.find(x=>x.id===id);if(!c)return;CY=structuredClone(c);view=(v==='cycedit'&&!can('write'))?'cycsheet':v;draw()}
function cycDel(id){if(!can('del')||!confirm('Delete this test cycle?'))return;DB.cycles=DB.cycles.filter(c=>c.id!==id);persist();vCycles()}
const cycBtn=k=>can('write')?`<button class="g" title="Create a test cycle for this line" onclick="cycNew(${k})">⟳</button> `:'';
function cycPanel(i){const L=i.id?(DB.cycles||[]).filter(c=>c.inv===i.id):[];
  return`<h3 style="margin:16px 0 6px">Test cycles</h3>${L.length?`<div class="tw"><table><tr><th>Cycle no.</th><th>Test</th><th>In-charge</th><th>Report delivery</th><th>Status</th><th></th></tr>${L.map(c=>`<tr><td>${esc(c.no)}</td><td>${esc(c.test)}</td><td>${esc(tn(c))}</td><td>${fd(c.deliver)}</td><td>${cstag(c.status)}</td><td><button class="g" onclick="cycOpen('${esc(c.id)}','cycedit')">Open</button></td></tr>`).join('')}</table></div>`:'<p class="mu" style="margin:0">No test cycle yet. Use the ⟳ button on an invoice line to create one.</p>'}`}
/* ---------- list, rotation roster, defaults ---------- */
function vCycles(){const C=DB.cycles||[],R=DB.roster||[],yr=String(new Date().getFullYear()),nt=nextTurn(),mg=cm(),S=CS(),
  L=C.filter(c=>(!CF.st||(CF.st==='Late'?late(c):c.status===CF.st))&&(!CF.t||(c.teachers||[]).includes(CF.t))),n=s=>C.filter(c=>c.status===s).length,
  wl=r=>{const m=C.filter(c=>(c.teachers||[]).includes(r.name)&&(c.date||'').startsWith(yr));return[m.length,m.reduce((a,c)=>a+(+c.testVal||0),0)]},
  avail=peopleOf('faculty').filter(x=>!R.some(r=>r.name===x)),
  sel=(path,v,list)=>`<select onchange="${path}=this.value;persist()">${peopleOf(list,v).map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`,
  inp=(path,v,t='text')=>`<input type="${t}" value="${esc(v??'')}" oninput="${path}=${t==='number'?'+this.value':'this.value'};persist()">`;
  $('#app').innerHTML=`<div class="stats"><div class="stat">Test cycles<b>${C.length}</b></div><div class="stat">Active<b>${n('Assigned')+n('In progress')}</b></div><div class="stat">Awaiting delivery<b>${n('Report submitted')}</b></div><div class="stat">Delivered<b>${n('Delivered')}</b></div><div class="stat">Late<b style="color:var(--er)">${C.filter(late).length}</b></div><div class="stat">Test value<b>${money(C.reduce((a,c)=>a+(+c.testVal||0),0))}</b></div></div>
  <div class="row"><input style="max-width:250px" placeholder="Search cycle, client, test, CRTC no." oninput="cycSearch(this.value)"><select style="max-width:170px" onchange="CF.st=this.value;vCycles()"><option value="">All status</option>${[...CST,'Late'].map(s=>`<option ${CF.st==s?'selected':''}>${s}</option>`).join('')}</select>
  <select style="max-width:210px" onchange="CF.t=this.value;vCycles()"><option value="">All teachers</option>${[...new Set(C.flatMap(c=>c.teachers||[]))].sort().map(t=>`<option ${CF.t==t?'selected':''}>${esc(t)}</option>`).join('')}</select><span class="sp"></span><button class="g" onclick="cycCSV()">Export CSV</button><button onclick="cycBlank()">+ New test cycle</button></div>
  <div class="tw"><table id="ct"><tr><th>Cycle no.</th><th>Date</th><th>CRTC no.</th><th>Client</th><th>Test</th><th class="r">Cycle value</th><th class="r">Test value</th><th>Teacher(s)</th><th>Submitted</th><th>Delivery</th><th>Status</th><th></th></tr>
  ${L.map(c=>`<tr data-s="${esc([c.no,c.client,c.test,c.crtc,c.invNo,c.project,tn(c)].join(' ').toLowerCase())}"><td><b>${esc(c.no)}</b></td><td>${fd(c.date)}</td><td>${esc(c.crtc||'—')}</td><td>${esc(c.client)}</td><td>${esc(c.test)}</td><td class="r">${money(c.cycleVal)}</td><td class="r">${money(c.testVal)}</td><td>${esc(tn(c))}${c.turn&&!(c.teachers||[]).includes(c.turn)?`<br><small class="mu">turn: ${esc(c.turn)}</small>`:''}</td><td>${fd(c.submit)}</td><td>${fd(c.deliver)}${late(c)?' <span class="tag" style="background:var(--er)">Late</span>':''}</td><td>${cstag(c.status)}</td>
  <td style="white-space:nowrap"><button class="g" onclick="cycOpen('${esc(c.id)}','cycsheet')">Sheet</button> <button class="g" onclick="cycOpen('${esc(c.id)}','cycedit')">Edit</button>${can('del')?` <button class="g" onclick="cycDel('${esc(c.id)}')">✕</button>`:''}</td></tr>`).join('')||'<tr><td colspan="12">No test cycles yet. Create one from an invoice line (⟳) or with “+ New test cycle”.</td></tr>'}</table></div>
  <div class="dgrid" style="margin-top:18px"><div class="dc c6"><h3>Rotation roster</h3><p class="mu" style="margin:0 0 8px">Work is assigned in this order. Next in turn: <b>${nt?esc(nt.name):'—'}</b></p>
  <div class="tw"><table><tr><th>#</th><th>Teacher</th><th>On leave</th><th class="r">Cycles ${yr}</th><th class="r">Test value</th><th></th></tr>
  ${R.map((r,k)=>{const w=wl(r);return`<tr><td>${k+1}</td><td>${esc(r.name)}${nt&&nt.name===r.name?' <span class="tag" style="background:var(--ok)">Next</span>':''}</td><td><input type="checkbox" style="width:auto" ${r.leave?'checked':''} ${mg?`onchange="rosLeave(${k},this.checked)"`:'disabled'}></td><td class="r">${w[0]}</td><td class="r">${money(w[1])}</td><td style="white-space:nowrap">${mg?`<button class="g" onclick="rosMove(${k},-1)">↑</button> <button class="g" onclick="rosMove(${k},1)">↓</button> <button class="g" onclick="rosDel(${k})">✕</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="6">No teachers in the roster.</td></tr>'}</table></div>
  ${mg?(avail.length?`<div class="row" style="margin-top:8px"><select id="rosn" style="max-width:260px">${avail.map(x=>`<option>${esc(x)}</option>`).join('')}</select><button class="g" onclick="rosAdd()">Add to roster</button></div>`:'<p class="mu" style="margin-top:8px">All active faculty are in the roster. Add more people under Settings → Faculty &amp; staff lists.</p>'):''}</div>
  <div class="dc c6"><h3>Defaults &amp; signatories</h3>${mg?`<div class="grid"><div><label>Default test value (% of cycle value)</label>${inp('CS().pct',S.pct,'number')}</div><div><label>Organisation line (under signatures)</label>${inp('CS().org',S.org)}</div></div>
  <div class="grid"><div><label>Signatory 1 – name</label>${sel('CS().sig1.name',S.sig1.name,'faculty')}</div><div><label>Signatory 1 – title</label>${inp('CS().sig1.title',S.sig1.title)}</div><div><label>Signatory 2 – name</label>${sel('CS().sig2.name',S.sig2.name,'faculty')}</div><div><label>Signatory 2 – title</label>${inp('CS().sig2.title',S.sig2.title)}</div></div>
  <label>Default staff shares (applied to new cycles)</label><div class="tw"><table>${S.shares.map((s,k)=>`<tr><td>${sel('CS().shares['+k+'].name',s.name,'staff')}</td><td style="width:90px">${inp('CS().shares['+k+'].pct',s.pct,'number')}</td><td><button class="g" onclick="CS().shares.splice(${k},1);persist();vCycles()">✕</button></td></tr>`).join('')}</table></div><div class="row" style="margin-top:6px"><button class="g" onclick="CS().shares.push({name:peopleOf('staff')[0]||'',pct:0});persist();vCycles()">+ Add share</button><span class="mu">Total ${S.shares.reduce((a,s)=>a+(+s.pct||0),0)}%</span></div>
  <p class="mu" style="margin-top:10px">Faculty and staff lists are managed in Settings.</p>`:`<p class="mu">Default test value: ${S.pct}% of cycle value.<br>Signatories: ${esc(S.sig1.name)}; ${esc(S.sig2.name)}.</p><p class="mu">Only Admin and Faculty can change the roster and defaults.</p>`}</div></div>`}
function cycSearch(v){v=v.toLowerCase();document.querySelectorAll('#ct tr[data-s]').forEach(t=>t.style.display=t.dataset.s.includes(v)?'':'none')}
function rosLeave(k,v){DB.roster[k].leave=v;persist();vCycles()}
function rosMove(k,d){const R=DB.roster,j=k+d;if(j<0||j>=R.length)return;[R[k],R[j]]=[R[j],R[k]];persist();vCycles()}
function rosDel(k){if(confirm('Remove from the rotation roster? Past cycles are not affected.')){DB.roster.splice(k,1);persist();vCycles()}}
function rosAdd(){const n=$('#rosn').value;if(!n)return;if(!DB.roster.some(r=>r.name===n))DB.roster.push({name:n,leave:false});persist();vCycles()}
/* ---------- editor ---------- */
function vCycleEdit(){const c=CY;if(!c)return go('cycles');const S=CS(),R=DB.roster||[],turns=[...new Set([...R.map(r=>r.name),c.turn].filter(Boolean))],
  f=(k,l,t='text')=>`<div><label>${l}</label><input type="${t}" ${t==='number'?'step="any"':''} value="${esc(c[k]??'')}" oninput="CY.${k}=${t==='number'?'+this.value':'this.value'};cycChg('${k}')"></div>`,
  inv=DB.invoices.find(i=>i.id===c.inv),isNew=!DB.cycles.some(x=>x.id===c.id);
  $('#app').innerHTML=`<div class="row"><b>${isNew?'New':'Edit'} test cycle</b><span class="sp"></span><button class="g" onclick="go('cycles')">Cancel</button></div>
  <div class="grid">${f('no','Cycle no.')}${f('date','Date','date')}<div><label>Status</label><select id="cst" onchange="CY.status=this.value">${CST.map(s=>`<option ${c.status===s?'selected':''}>${s}</option>`).join('')}</select></div>
  <div><label>Linked invoice</label><select onchange="cycLink(this.value)"><option value="">— none —</option>${DB.invoices.filter(i=>i.status!=='Cancelled').map(i=>`<option value="${esc(i.id)}" ${c.inv===i.id?'selected':''}>${esc(i.no)} – ${esc(i.client)}</option>`).join('')}</select></div>
  ${inv?`<div><label>Invoice line</label><select onchange="cycItem(+this.value)">${inv.items.map((x,k)=>`<option value="${k}" ${c.item===k?'selected':''}>${k+1}. ${esc((x.desc||'').slice(0,40))}</option>`).join('')}</select></div>`:''}
  ${f('crtc','CRTC no.')}${f('crtcDate','CRTC date','date')}${f('client','Client name *')}${f('addr','Client address')}${f('project','Project')}${f('test','Test name *')}
  ${f('cycleVal','Cycle value','number')}${f('testVal','Test value','number')}${f('submit','Test report submission date','date')}${f('deliver','Test report delivery date','date')}</div>
  <p class="mu" style="margin:-4px 0 10px">Default test value = ${S.pct}% of the cycle value <button class="g" onclick="CY.testVal=+((+CY.cycleVal||0)*${S.pct||100}/100).toFixed(2);vCycleEdit()">Apply</button></p>
  <h3 style="margin:10px 0 6px">Work assignment</h3>
  <div class="grid"><div><label>Turn holder (rotation)</label><select onchange="CY.turn=this.value;vCycleEdit()">${turns.map(n=>`<option ${c.turn===n?'selected':''}>${esc(n)}</option>`).join('')||'<option value="">— roster empty —</option>'}</select></div>
  </div>
  <label style="margin-top:10px">Work executing teachers * (one or more) – share %</label>
  <div class="tw"><table><tr><th>Teacher</th><th>Share %</th><th></th></tr>
  ${c.teachers.map((n,k)=>`<tr><td>${esc(n)}</td><td><input type="number" step="any" style="width:100px" value="${(c.tpct||{})[n]??0}" oninput="cycTP(${k},this.value)"></td><td><button class="g" onclick="cycTDel(${k})">✕</button></td></tr>`).join('')||'<tr><td colspan="3" class="mu">No teacher selected.</td></tr>'}
  <tr><td><b>Total</b></td><td id="tpt"></td><td></td></tr></table></div>
  <div class="row" style="margin-top:6px"><select style="max-width:260px" onchange="cycTAdd(this.value)"><option value="">+ Add teacher…</option>${peopleOf('faculty').filter(n=>!c.teachers.includes(n)).map(n=>`<option>${esc(n)}</option>`).join('')}</select><button class="g" onclick="cycEq();vCycleEdit()">Split equally</button></div>
  <div class="row" style="margin-top:8px"><button class="g" onclick="cycAuto()">Next in turn (auto)</button><button class="g" onclick="CY.remarks=autoRemark(CY.turn,CY.teachers);vCycleEdit()">Suggest remark</button></div>
  <h3 style="margin:10px 0 6px">Officers / staff shares</h3><div class="tw"><table><tr><th>Name</th><th>Share %</th><th></th></tr>
  ${c.shares.map((s,k)=>`<tr><td><select onchange="cycShName(${k},this.value)">${peopleOf('staff',s.name).map(n=>`<option ${s.name===n?'selected':''}>${esc(n)}</option>`).join('')}<option value="__new">+ Add new staff…</option></select></td><td><input type="number" step="any" style="width:100px" value="${s.pct}" oninput="CY.shares[${k}].pct=+this.value;cycShareUpd()"></td><td><button class="g" onclick="CY.shares.splice(${k},1);vCycleEdit()">✕</button></td></tr>`).join('')}
  <tr><td><b>Total</b></td><td id="spt"></td><td></td></tr></table></div>
  <div class="row" style="margin-top:6px"><button class="g" onclick="CY.shares.push({name:peopleOf('staff')[0]||'',pct:0});vCycleEdit()">+ Add person</button><button class="g" onclick="CY.shares=structuredClone(CS().shares);vCycleEdit()">Load default shares</button></div>
  <label>Remarks</label><textarea rows="3" oninput="CY.remarks=this.value">${esc(c.remarks)}</textarea>
  ${(c.hist||[]).length?`<h3 style="margin:14px 0 6px">History</h3><div class="tw"><table><tr><th>When</th><th>User</th><th>Change</th></tr>${c.hist.slice(0,8).map(h=>`<tr><td>${new Date(h.t).toLocaleString('en-GB')}</td><td>${esc(h.u)}</td><td>${esc(h.e)}</td></tr>`).join('')}</table></div>`:''}
  <div class="row" style="margin-top:14px"><button onclick="cycSave(false)">Save</button><button class="g" onclick="cycSave(true)">Save &amp; view sheet</button><button class="g" onclick="go('cycles')">Cancel</button>${!isNew&&can('del')?`<button class="g" onclick="histModal(CY.id,'Test cycle '+CY.no)">History</button>`:''}</div>`;cycShareUpd();cycTUpd()}
function cycTAdd(n){if(n&&!CY.teachers.includes(n)){CY.teachers.push(n);cycEq()}vCycleEdit()}
function cycTDel(k){CY.teachers.splice(k,1);cycEq();vCycleEdit()}
function cycEq(){CY.tpct=eqPct(CY.teachers)}
function cycTP(k,v){CY.tpct=CY.tpct||{};CY.tpct[CY.teachers[k]]=+v;cycTUpd()}
function cycTUpd(){const e=$('#tpt');if(!e)return;const t=+CY.teachers.reduce((a,n)=>a+(+(CY.tpct||{})[n]||0),0).toFixed(2);e.textContent=t+'%';e.style.color=Math.abs(t-100)>0.01?'var(--er)':'var(--ok)'}
function cycChg(k){if(k==='submit'&&CY.submit&&['Assigned','In progress'].includes(CY.status)){CY.status='Report submitted';$('#cst').value=CY.status}
  if(k==='deliver'&&CY.deliver&&CY.status!=='On hold'){CY.status='Delivered';$('#cst').value=CY.status}
  }
function cycShareUpd(){const p=+CY.shares.reduce((a,s)=>a+(+s.pct||0),0).toFixed(2),e=$('#spt');if(e){e.textContent=p+'%';e.style.color=Math.abs(p-100)>0.01?'var(--er)':'var(--ok)'}}
function cycShName(k,v){if(v==='__new'){const n=addPersonPrompt('staff');if(!n)return vCycleEdit();CY.shares[k].name=n}else CY.shares[k].name=v;vCycleEdit()}
function cycAuto(){const t=nextTurn();if(!t)return alert('Add teachers to the rotation roster first.');CY.turn=t.name;CY.teachers=[pickTeacher(t.name)];cycEq();CY.remarks=autoRemark(CY.turn,CY.teachers);vCycleEdit()}
function cycLink(id){const i=DB.invoices.find(x=>x.id===id);CY.inv=id||'';CY.item=null;if(i){Object.assign(CY,{invNo:i.no,client:i.client,addr:i.addr||'',project:i.project||'',crtc:i.crtc||CY.crtc,deliver:i.deliv||CY.deliver});if(i.items.length)return cycItem(0)}else CY.invNo='';vCycleEdit()}
function cycItem(k){const i=DB.invoices.find(x=>x.id===CY.inv);if(!i||!i.items[k])return vCycleEdit();const x=i.items[k],amt=(+x.qty||0)*(+x.rate||0);Object.assign(CY,{item:k,test:itemTest(x),cycleVal:amt,testVal:+(amt*(CS().pct||100)/100).toFixed(2)});vCycleEdit()}
function cycSave(sheet){const c=CY;if(!c.client||!c.test)return alert('Client name and test name are required.');if(!c.teachers.length)return alert('Add at least one work executing teacher.');
  const tp=+c.teachers.reduce((a,n)=>a+(+(c.tpct||{})[n]||0),0).toFixed(2);if(Math.abs(tp-100)>0.01&&!confirm('Teacher shares total '+tp+'% (not 100%). Save anyway?'))return;
  if(DB.cycles.some(x=>x.no===c.no&&x.id!==c.id)&&!confirm('Another cycle already uses the number '+c.no+'. Save anyway?'))return;
  const t=c.shares.reduce((a,s)=>a+(+s.pct||0),0);if(c.shares.length&&Math.abs(t-100)>0.01&&!confirm('Shares total '+t+'% (not 100%). Save anyway?'))return;
  const old=DB.cycles.find(x=>x.id===c.id),u=SES.user.name,at=new Date().toISOString();c.hist=c.hist||[];
  if(!old)c.hist.unshift({t:at,u,e:'Created'});else{if(old.status!==c.status)c.hist.unshift({t:at,u,e:'Status: '+old.status+' → '+c.status});if(tnp(old)!==tnp(c))c.hist.unshift({t:at,u,e:'Teachers: '+tnp(c)});if(old.testVal!==c.testVal||old.cycleVal!==c.cycleVal)c.hist.unshift({t:at,u,e:'Values updated'})}
  c.hist=c.hist.slice(0,50);c.updated=at;c.upBy=u;const i=DB.cycles.findIndex(x=>x.id===c.id);if(i<0)DB.cycles.unshift(c);else DB.cycles[i]=c;persist();stat('Test cycle saved');view=sheet?'cycsheet':'cycles';draw()}
/* ---------- printable A4 cycle sheet ---------- */
function vCycSheet(){const c=CY,S=CS(),s=DB.settings,pad=s.pad,tv=+c.testVal||0,ts=c.teachers||[],
  rows=[['Cycle no.',esc(c.no)],['Cycle value',tk(c.cycleVal)],['Test value',tk(c.testVal)],['CRTC no.',esc(c.crtc||'—')+(c.crtcDate?'; Date: '+fd(c.crtcDate):'')],c.invNo?['Invoice ref.',esc(c.invNo)]:null,['Project',esc(c.project||'—')],
  ['Client name &amp; address',esc(c.client)+(c.addr?',<br>'+esc(c.addr):'')],['Test name',esc(c.test)],['Test report submission date',fd(c.submit)],['Test report delivery date',fd(c.deliver)],[ts.length>1?'Work executing teachers':'Work executing teacher',ts.map((n,k)=>(ts.length>1?(k+1)+'. ':'')+esc(n)+' – '+(((c.tpct||{})[n])??100)+'%').join('<br>')||'—'],
  ['Work executing officers / staff',(c.shares||[]).map(x=>esc(x.name)+' – '+x.pct+'%').join('<br>')||'—'],['Remarks',esc(c.remarks||'—')]].filter(Boolean);
  $('#app').innerHTML=`<div class="row noprint"><button onclick="window.print()">Print / Save PDF</button><label class="chk"><input type="checkbox" ${pad?'checked':''} onchange="DB.settings.pad=this.checked;persist();vCycSheet()"> Official pad (no letterhead)</label>${can('write')?`<button class="g" onclick="view='cycedit';draw()">Edit</button>`:''}<button class="g" onclick="go('cycles')">Back</button></div>
  <div class="tw"><div class="inv" style="padding:${pad?(+s.padTop||45):15}mm 15mm 15mm">${pad?'':`<div class="rlh">${s.logo?`<img src="${s.logo}" style="max-height:48px" alt="">`:`<img src="assets/logo.svg" style="height:40px" alt="">`}<div><b style="font-size:14px">${esc(s.company)}</b><br>${esc(s.address)}${s.phone?' · '+esc(s.phone):''}${s.email?' · '+esc(s.email):''}</div></div>`}
  <div style="margin-top:10px">Date: <b>${fd(c.date)}</b></div><div class="cs-title">CRTC / Testing Work Cycle</div>
  <table class="cst">${rows.map(r=>`<tr><td>${r[0]} :</td><td>${r[1]}</td></tr>`).join('')}</table>
  <div class="cs-sig"><div><b>(${esc(S.sig1.name)})</b>${esc(S.sig1.title)}<br>${esc(S.org)}</div><div><b>(${esc(S.sig2.name)})</b>${esc(S.sig2.title)}<br>${esc(S.org)}</div></div></div></div>`}
/* ---------- export & dashboard widgets ---------- */
function cycCSV(){const h=['Cycle no','Date','CRTC no','Invoice','Client','Project','Test','Cycle value','Test value','Turn','Teachers','Submitted','Delivery','Status','Shares'],
  r=(DB.cycles||[]).map(c=>[c.no,c.date,c.crtc,c.invNo,c.client,c.project,c.test,c.cycleVal,c.testVal,c.turn,tnp(c),c.submit,c.deliver,c.status,(c.shares||[]).map(s=>s.name+' '+s.pct+'%').join('; ')]),
  csv=[h,...r].map(x=>x.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n'),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='crtc_test_cycles.csv';a.click()}
function cycDash(){const C=(DB.cycles||[]).filter(c=>inPeriod(c.date,DASH.p));if(!C.length)return'';
  const st=CST.map(s=>({l:s,v:C.filter(c=>c.status===s).length,c:CSC[s]})),w={};C.forEach(c=>(c.teachers||['—']).forEach(k=>{w[k]=(w[k]||0)+1}));
  return`<div class="dc c6"><h3>Test cycles by status</h3><div class="donutw">${donut(st,C.length,'cycles')}${legend(st.map(x=>({...x,t:x.v})))}</div></div><div class="dc c6"><h3>Teacher workload (cycles)</h3>${hbars(Object.entries(w).sort((a,b)=>b[1]-a[1]).map(([l,v])=>({l,v})),x=>x)}</div>`}
