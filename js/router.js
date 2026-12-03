/* Navigation and view routing. */
function nav(){const T=[['dashboard','Dashboard'],['invoices','Invoices'+(can('admin')&&(DB.delReq||[]).length?' ('+DB.delReq.length+')':'')]];if(can('write'))T.push(['edit','New / Edit Invoice']);T.push(['cycles','Test Cycles'],['rates','Test & Rate List'],['reports','Reports']);if(can('write'))T.push(['clients','Clients']);if(can('admin'))T.push(['settings','Settings'],['users','Users'+(PEND?' ('+PEND+')':'')]);
  $('#nav').innerHTML=T.map(([k,l])=>`<button class="${view==k||(k==='cycles'&&view.startsWith('cyc'))?'on':''}" onclick="go('${k}')">${l}</button>`).join('')}
function go(v){if(v==='edit'&&!can('write'))return;if((v==='settings'||v==='users')&&!can('admin'))return;if(v==='edit'&&!cur)cur=newInv();view=v;draw()}
function draw(){nav();({dashboard:vDash,reports:vReports,cycles:vCycles,cycedit:vCycleEdit,cycsheet:vCycSheet,rcpt:vRcpt,invoices:vList,edit:vEdit,rates:vRates,clients:vClients,settings:vSet,users:vUsers,preview:vPrev})[view]()}
