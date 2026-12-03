/* Business logic: totals (VAT-inclusive/exclusive, AIT), status, amount in words, record hash, data migration. */
const calc=i=>{const sub=i.items.reduce((s,x)=>s+(+x.qty||0)*(+x.rate||0),0),disc=sub*(+i.disc||0)/100,g=sub-disc,r=(+i.tax||0)/100,base=i.incl?g/(1+r):g,tx=i.incl?g-base:g*r,total=base+tx,ait=base*(+i.ait||0)/100,paid=(i.pay||[]).reduce((a,p)=>a+(+p.amt||0),0);return{sub,disc,base,tx,total,ait,paid,due:total-ait-paid}};
const status=i=>{if(i.status==='Draft'||i.status==='Cancelled')return i.status;const t=calc(i);if(t.total>0&&t.due<=0.005)return'Paid';return i.due&&i.due<today()?'Overdue':t.paid>0?'Partial':'Sent'};
const today=()=>new Date().toISOString().slice(0,10);
function migPeople(){const P=DB.people=DB.people||structuredClone(DEFAULT.people);P.faculty=P.faculty||[];P.staff=P.staff||[];
  const has=n=>[...P.faculty,...P.staff].some(p=>p.name===n),add=(n,k)=>{if(n&&!has(n))P[k].push({name:n,desig:'',active:true})},cs=DB.cycSet||{};
  (DB.checkers||[]).forEach(n=>add(n,'faculty'));(DB.roster||[]).forEach(r=>add(r.name,'faculty'));(cs.staff||[]).forEach(n=>add(n,'staff'));(cs.shares||[]).forEach(s=>add(s.name,'staff'));
  (DB.cycles||[]).forEach(c=>{if(!c.teachers)c.teachers=c.teacher?[c.teacher]:[];if(!c.tpct)c.tpct=eqPct(c.teachers);c.teachers.forEach(n=>add(n,'faculty'));(c.shares||[]).forEach(s=>add(s.name,'staff'))});
  DB.invoices.forEach(i=>(i.pay||[]).forEach(p=>add(p.by,'faculty')))}
function mig(){const s=DB.settings;migPeople();if(DB.rates.some(r=>r.code==='C-01'&&r.rate===15)&&DB.rates.length<=21)DB.rates=RT(CRTC_RATES);if(s.currency==='$'||!s.currency){s.currency='৳';if(!+s.tax)s.tax=15}
  DB.invoices.forEach(i=>{if(!i.pay)i.pay=[];if(i.status==='Paid'&&!i.pay.length){const t=calc(i);i.pay.push({date:i.date,method:'Bank transfer',ref:'',amt:t.total-t.ait});i.status='Sent'}})}
function words(n){let t=Math.floor(Math.round(n*100)/100),p=Math.round(n*100)%100;const a=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],b=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
  const h=x=>x<20?a[x]:b[Math.floor(x/10)]+(x%10?' '+a[x%10]:''),th=x=>(x>99?a[Math.floor(x/100)]+' Hundred'+(x%100?' ':''):'')+(x%100?h(x%100):'');
  if(!t&&!p)return'Zero Taka Only';const o=[];[[1e7,'Crore'],[1e5,'Lakh'],[1e3,'Thousand']].forEach(([d,l])=>{const q=Math.floor(t/d);if(q){o.push(th(q)+' '+l);t%=d}});if(t)o.push(th(t));
  return 'Taka '+(o.join(' ')||'Zero')+(p?' and '+h(p)+' Paisa':'')+' Only'}
async function hash(i){const t=calc(i),str=[i.no,i.date,i.client,t.total.toFixed(2),i.items.map(x=>x.desc+x.qty+x.rate).join('|')].join('~');
  try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));return[...new Uint8Array(b)].slice(0,8).map(x=>x.toString(16).padStart(2,'0')).join('')}
  catch(e){let a=0xdeadbeef,b=0x41c6ce57;for(let k=0;k<str.length;k++){const c=str.charCodeAt(k);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return((b>>>0).toString(16).padStart(8,'0')+(a>>>0).toString(16).padStart(8,'0'))}}
/* ---------- uniqueness of invoice numbers and CRTC numbers ---------- */
const nk=s=>String(s||'').trim().replace(/\s+/g,'').toLowerCase();
const crtcToks=v=>String(v||'').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean).map(x=>({raw:x,k:nk(x)}));
/** Conflicts of an invoice (being created or edited) with all other invoices and with numbers of deleted invoices. */
function invDup(inv){const others=DB.invoices.filter(i=>i.id!==inv.id),r={no:null,crtc:null},n=nk(inv.no);
  if(n){const o=others.find(i=>nk(i.no)===n);if(o)r.no={inv:o};else if((DB.void||[]).some(v=>nk(v)===n))r.no={voided:true}}
  for(const t of crtcToks(inv.crtc)){const o=others.find(i=>crtcToks(i.crtc).some(x=>x.k===t.k));if(o){r.crtc={raw:t.raw,inv:o};break}}return r}
function freeNo(){const s=DB.settings;let n=DB.next;const used=x=>DB.invoices.some(i=>nk(i.no)===nk(x))||(DB.void||[]).some(v=>nk(v)===nk(x)),f=n=>s.prefix+String(n).padStart(4,'0');while(used(f(n)))n++;return f(n)}
const dupMsg=(r,inv)=>[r.no?(r.no.voided?`Invoice number ${inv.no} was used by a deleted invoice and cannot be reused.`:`Invoice number ${inv.no} already exists (${r.no.inv.client}, ${fd(r.no.inv.date)}). Use a different number.`):'',r.crtc?`CRTC number ${r.crtc.raw} is already used on invoice ${r.crtc.inv.no} (${r.crtc.inv.client}).`:''].filter(Boolean);
