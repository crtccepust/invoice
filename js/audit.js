/* Audit log: who changed what and when (computed on the server), per-record history, security events, CSV export and print. */
const AU={tab:'data',f:{q:'',k:'',a:'',u:'',from:'',to:''},items:[],more:false,total:0};
const AUK={invoice:'Invoice',cycle:'Test cycle',rate:'Rate list',settings:'Settings',client:'Client',person:'Faculty / staff','delete request':'Delete request',roster:'Rotation roster',other:'Other'};
const AUC={create:'#1a8f4c',update:'#0b5cab',delete:'#c0392b'};
const auTime=t=>new Date(t).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const auTag=a=>`<span class="tag" style="background:${AUC[a]||'#555'}">${esc(a)}</span>`;
/** Table of data-change entries. `pre` keeps detail-row ids unique when two tables exist on screen (page + modal). */
function auTable(L,pre){pre=pre||'';return`<div class="tw"><table class="aut"><tr><th>When</th><th>User</th><th>Action</th><th>Record</th><th>What changed</th></tr>${L.map((e,k)=>`<tr><td>${auTime(e.t)}</td><td>${esc(e.n)}<br><small class="mu">${esc(e.u)}</small></td><td>${auTag(e.a)}</td><td>${esc(AUK[e.k]||e.k)}<br><b>${esc(e.ref)}</b></td>
  <td>${esc(e.s)}${(e.d||[]).length?` <button class="g noprint" onclick="adToggle('${pre}${k}')">Details</button>`:''}</td></tr>${(e.d||[]).length?`<tr class="adet" id="ad${pre}${k}" style="display:none"><td></td><td colspan="4"><table class="adt"><tr><th>Field</th><th>Before</th><th>After</th></tr>${e.d.map(x=>`<tr><td>${esc(x.f)}</td><td>${esc(x.o)||'—'}</td><td>${esc(x.n)||'—'}</td></tr>`).join('')}</table></td></tr>`:''}`).join('')||'<tr><td colspan="5">No records match.</td></tr>'}</table></div>`}
function adToggle(id){const e=$('#ad'+id);if(e)e.style.display=e.style.display==='none'?'table-row':'none'}
function vAudit(){if(!can('admin'))return go('dashboard');AU.items=[];AU.more=false;const F=AU.f,o=(v,l,c)=>`<option value="${esc(v)}" ${c==v?'selected':''}>${esc(l)}</option>`;
  $('#app').innerHTML=`<div class="row noprint"><b style="font-size:16px">Audit log</b><span class="mu">Recorded by the server for every save: who, when, and the before / after values.</span><span class="sp"></span>
  <button class="${AU.tab==='data'?'':'g'}" onclick="AU.tab='data';vAudit()">Data changes</button><button class="${AU.tab==='sec'?'':'g'}" onclick="AU.tab='sec';vAudit()">Security &amp; access</button></div>
  <div class="row noprint">${AU.tab==='data'?`<input style="max-width:220px" placeholder="Search invoice no., client, field…" value="${esc(F.q)}" oninput="AU.f.q=this.value" onkeydown="if(event.key==='Enter')auFetch(true)">
  <select style="max-width:160px" onchange="AU.f.k=this.value;auFetch(true)">${o('','All record types',F.k)}${Object.entries(AUK).map(([k,l])=>o(k,l,F.k)).join('')}</select>
  <select style="max-width:130px" onchange="AU.f.a=this.value;auFetch(true)">${o('','All actions',F.a)}${['create','update','delete'].map(a=>o(a,a,F.a)).join('')}</select>
  <input style="max-width:150px" placeholder="User" value="${esc(F.u)}" oninput="AU.f.u=this.value" onkeydown="if(event.key==='Enter')auFetch(true)">
  <input type="date" style="max-width:150px" value="${F.from}" title="From" onchange="AU.f.from=this.value;auFetch(true)"><input type="date" style="max-width:150px" value="${F.to}" title="To" onchange="AU.f.to=this.value;auFetch(true)">
  <button onclick="auFetch(true)">Apply</button><button class="g" onclick="AU.f={q:'',k:'',a:'',u:'',from:'',to:''};vAudit()">Clear</button>`:''}<span class="sp"></span><button class="g" onclick="auCSV()">Export CSV</button><button class="g" onclick="auPrint()">Print / PDF</button></div>
  <div class="aud" id="audbody"><p class="mu">Loading…</p></div>`;auFetch(true)}
async function auFetch(reset){try{
  if(AU.tab==='sec'){const j=await rpc('audit.sec',{},'Loading security log…');AU.items=j.log;AU.more=false;AU.total=j.log.length}
  else{const j=await rpc('audit.get',{f:AU.f,skip:reset?0:AU.items.length,limit:100},'Loading audit log…');AU.items=reset?j.entries:AU.items.concat(j.entries);AU.more=j.more;AU.total=j.total}
  auPaint()}catch(e){if(e.message!=='auth'&&$('#audbody'))$('#audbody').innerHTML='<p>Could not load the audit log: '+esc(e.message)+'</p>'}}
function auPaint(){const b=$('#audbody');if(!b)return;
  if(AU.tab==='sec')b.innerHTML=`<div class="tw"><table class="aut"><tr><th>When</th><th>User</th><th>Event</th></tr>${AU.items.map(l=>`<tr><td>${auTime(l.t)}</td><td>${esc(l.u)}</td><td>${esc(l.e)}</td></tr>`).join('')||'<tr><td colspan="3">No events.</td></tr>'}</table></div><p class="mu">Sign-ins, registrations, approvals, role changes and password resets (latest 300).</p>`;
  else b.innerHTML=`<p class="mu noprint" style="margin-top:0">${AU.total} matching change${AU.total==1?'':'s'}${AU.more?' – showing '+AU.items.length:''}</p>${auTable(AU.items)}${AU.more?`<div class="row noprint" style="margin-top:10px"><button class="g" onclick="auFetch(false)">Load more</button></div>`:''}`}
/** Print with every detail row expanded. */
function auPrint(){document.querySelectorAll('.adet').forEach(r=>r.style.display='table-row');printWith(true)}
function auCSV(){const sec=AU.tab==='sec',h=sec?['When','User','Event']:['When','User','Email','Action','Type','Record','Summary','Changes'],
  r=AU.items.map(e=>sec?[e.t,e.u,e.e]:[e.t,e.n,e.u,e.a,AUK[e.k]||e.k,e.ref,e.s,(e.d||[]).map(x=>x.f+': '+x.o+' → '+x.n).join(' | ')]),
  csv=[h,...r].map(x=>x.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n'),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='crtc_audit_'+(sec?'security':'changes')+'.csv';a.click()}
/** Change history of a single invoice or test cycle (Admin and Faculty). */
async function histModal(id,title){try{const j=await rpc('audit.get',{id,limit:100},'Loading history…');
  modal(`<h3 style="margin-top:0">History – ${esc(title)}</h3>${j.entries.length?auTable(j.entries,'m'):'<p class="mu">No recorded changes yet. History is recorded from the moment the audit trail was installed.</p>'}<div class="row" style="margin-top:12px"><button class="g" onclick="closeModal()">Close</button></div>`,true)}
  catch(e){if(e.message!=='auth')alert(e.message)}}
