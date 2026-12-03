/* Global helpers, default data model and application state. */
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ROLE_LABEL={admin:'Admin',faculty:'Faculty',staff:'Staff',viewer:'Others (view only)'};
const R=(code,test,std,unit,rate)=>({code,test,std,unit,rate});
const DEFAULT={settings:{company:'CRTC',address:'Address line, City',phone:'',email:'',currency:'৳',tax:15,taxName:'VAT',ait:0,bin:'',tin:'',logo:'',pad:false,padTop:45,padBottom:25,apiKey:'',verifyUrl:'',incl:true,prefix:'CRTC-',dueDays:30,terms:'Payment due within 30 days. Results relate only to samples tested.',bank:'',bankName:'',accName:'CRTC',accNo:'',iban:'',swift:'',branch:''},
rates:RT(CRTC_RATES),
clients:[],invoices:[],next:1,people:{faculty:[{name:'Prof. Dr. Rashedul Haque',desig:'',active:true},{name:'Prof. Dr. Tahmin Tasnim Nahar',desig:'',active:true},{name:'Dr. Md. Motiur Rahman',desig:'',active:true},{name:'Md. Abir Hasan',desig:'',active:true},{name:'Md. Rafiqul Islam',desig:'',active:true},{name:'Md. Nasim Sarkar',desig:'',active:true}],staff:[{name:'Md. Ali Akber Talukder',desig:'',active:true},{name:'Md. Amanur Rahman',desig:'',active:true},{name:'Outsourcing',desig:'',active:true}]},cycles:[],roster:[{name:'Md. Rafiqul Islam',leave:false},{name:'Md. Abir Hasan',leave:false},{name:'Md. Nasim Sarkar',leave:false}],cycSet:{pct:100,org:'CRTC, Department of Civil Engineering, Pabna University of Science and Technology, Pabna',sig1:{name:'Dr. Md. Motiur Rahman',title:'President'},sig2:{name:'Prof. Dr. Tahmin Tasnim Nahar',title:'General Secretary'},shares:[{name:'Md. Ali Akber Talukder',pct:10},{name:'Md. Amanur Rahman',pct:10},{name:'Outsourcing',pct:80}]}};
let DB=structuredClone(DEFAULT),view='dashboard',cur=null,prev=null,SES=null,VER=0,timer=null,filter={q:'',st:''};
localStorage.removeItem('crtcDB');
const money=n=>(DB.settings.currency||'')+Number(n||0).toLocaleString('en-BD',{minimumFractionDigits:2,maximumFractionDigits:2});
const stat=m=>$('#sync').textContent=m;
/** Master people lists (Settings → Faculty & staff lists). Active names only, plus any value that is already in use. */
const peopleOf=(k,keep=[])=>{const L=((DB.people||{})[k]||[]).filter(p=>p.active!==false).map(p=>p.name);[].concat(keep).forEach(n=>{if(n&&!L.includes(n))L.push(n)});return L};
function addPersonPrompt(kind){const n=(prompt('Enter the new '+(kind==='faculty'?'faculty':'staff')+' name (it is added to the Settings list):')||'').trim();if(!n)return'';
  if(![...DB.people.faculty,...DB.people.staff].some(p=>p.name===n))DB.people[kind].push({name:n,desig:'',active:true});persist();return n}
