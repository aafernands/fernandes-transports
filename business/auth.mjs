// Central session cookie is never exposed to browser JavaScript.
const owner=Object.freeze({getIdToken:async()=> 'workspace-session-v1-cookie'});
const auth={currentUser:owner};
const endpoint='/api/finance-business';
let first=true;
function beginLogin(){
 try{sessionStorage.setItem('workspace-auth-flow','1');sessionStorage.setItem('workspace-return-hash',location.hash);}catch{}
 location.assign('/api/workspace-auth?action=start');
}
function initialHandoff(){
 let attempted=false;try{attempted=sessionStorage.getItem('workspace-auth-flow')==='1';}catch{}
 return first&&!attempted&&!new URLSearchParams(location.search).has('workspace_error');
}
function clearFlow(){try{sessionStorage.removeItem('workspace-auth-flow');}catch{}}
function signedOut(message=''){auth.currentUser=null;cancel();busy=false;lastData=null;emit('signedOut',null,message);}
try{const hash=sessionStorage.getItem('workspace-return-hash');if(hash){sessionStorage.removeItem('workspace-return-hash');if(/^#[a-z-]+$/.test(hash))history.replaceState(null,'',location.pathname+location.search+hash);}}catch{}
let generation=0,controller=null,month=localMonth(),lastData=null,busy=false,polling=false;
function localMonth(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
const emit=(status,data=null,message='')=>window.dispatchEvent(new CustomEvent('business-state',{detail:{status,data,message,month}}));
function cancel(){generation++;controller?.abort();controller=null;}
const defaultAction=()=>location.hash==='#tax-estimator'?'businessEstimateRead':location.hash==='#mileage'?'businessMileageRead':'businessSnapshot';
async function reload(action=defaultAction(),fields={}){
 const estimateAction=action==='businessEstimateRead';
 const requestMonth=estimateAction?'2026-12':month;
 const mileageAction=['businessMileageRead','businessMileageSave','businessMileageImport'].includes(action);
 if(mileageAction&&action!=='businessMileageRead'&&!lastData?.mileage)return;
 if(busy)return;
 const user=auth.currentUser;if(!user){lastData=null;emit('signedOut');return;}
 cancel();
 const g=generation;controller=new AbortController();busy=true;
 const previous=lastData?.month===requestMonth?lastData:null;
 emit(previous?'working':'loading',previous,action==='businessHistorySync'?'Recovering available historical transactions…':action==='businessSync'?'Syncing business banks…':action==='businessReview'?'Saving category…':action==='businessSeen'?'Marking transaction seen…':action==='businessTaxSave'?'Saving business tax reserve plan…':action==='businessMileageSave'?'Saving mileage log…':action==='businessMileageImport'?'Importing reviewed Gridwise mileage…':'Loading saved business data…');
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:estimateAction?'businessSnapshot':action,month:requestMonth,...fields}),signal:controller.signal,cache:'no-store',credentials:'same-origin'});
  if(g!==generation||auth.currentUser!==user)return;
  let data;try{data=await response.json();}catch{throw new Error('The secure connection returned an unexpected response. Reload this page and try again.');}
  if(g!==generation||auth.currentUser!==user)return;
  if(response.status===401||response.status===403){const auto=initialHandoff();first=false;if(auto){beginLogin();return;}signedOut('Sign in through your secure workspace.');return;}
  if(!response.ok)throw new Error(data.code==='BUSINESS_UPSTREAM_UNAVAILABLE'?'The secure finance connection is unavailable. Reload before retrying any submitted update.':response.status===409?(mileageAction?'Mileage log changed in another session. Reload and preview again.':'Bank data changed in another session. Reload and try again.'):action==='businessMileageImport'?'Gridwise import could not be saved. No new records were confirmed. Reload before retrying.':action==='businessStatementImport'?'Bank statement import could not be saved. No new transactions were confirmed. Reload before retrying.':action==='businessStatementRemove'?'Could not remove the statement import. Reload and try again.':'The requested business update could not be completed. Try again.');
  if(estimateAction){
   const mileageResponse=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'businessMileageRead',month:'2026-12'}),signal:controller.signal,cache:'no-store',credentials:'same-origin'});
   if(g!==generation||auth.currentUser!==user)return;
   if(mileageResponse.status===401||mileageResponse.status===403){signedOut('Your secure session has expired.');return;}
   if(!mileageResponse.ok)throw new Error('2026 mileage records could not be retrieved. Reload to try again.');
   const mileageData=await mileageResponse.json();
   if(g!==generation||auth.currentUser!==user)return;
   if(mileageData.mileage?.year!=='2026'||data.annual?.year!=='2026')throw new Error('The annual records could not be verified.');
   data.estimateMileage=mileageData.mileage;
  }
  first=false;clearFlow();
  lastData=mileageAction?{...(previous||{month,mileageOnly:true}),mileage:data.mileage}:data;busy=false;
  const stmtMsg=action==='businessStatementImport'&&data.statementImportResult?('Statement imported: '+data.statementImportResult.imported+' added'+(data.statementImportResult.skippedPlaid?', '+data.statementImportResult.skippedPlaid+' already in Plaid skipped':'')+(data.statementImportResult.skippedStatement?', '+data.statementImportResult.skippedStatement+' already imported skipped':'')+'.'):action==='businessStatementRemove'&&data.statementRemoveResult?('Statement import removed ('+data.statementRemoveResult.removed+' transactions deleted).'):'';
  const message=stmtMsg||(action==='businessHistorySync'?(data.historyRecovery?.checked===0?'No assigned business bank connections to check.':data.syncFailed||data.historyRecovery?.pending?'History recovery partially completed. Some banks need another attempt. Saved records were kept.':data.annual?.complete?'Historical recovery completed; review report coverage.':'Available history recovered. Some dates still lack verified coverage; review the P&L.'):action==='businessSync'?(data.syncFailed?'Some business bank connections could not sync. Saved data was kept.':data.syncCompleted===0?'No explicitly assigned business connections to sync.':'Business bank sync completed.'):action==='businessReview'?'Category saved.':action==='businessSeen'?'Transaction marked seen.':action==='businessTaxSave'?'Business tax reserve plan saved.':action==='businessMileageSave'?'Mileage log saved.':action==='businessMileageImport'?'Gridwise import complete: '+data.importResult.imported+' saved, '+data.importResult.duplicates+' duplicate and '+data.importResult.overlaps+' overlapping rows skipped.':'');
  emit('ready',lastData,message);
  if(!estimateAction&&location.hash==='#tax-estimator')reload('businessEstimateRead');
  else if(estimateAction&&location.hash!=='#tax-estimator')reload(defaultAction());
  else if(!mileageAction&&location.hash==='#mileage')reload('businessMileageRead');
  else if(mileageAction&&location.hash!=='#mileage'&&lastData.mileageOnly)reload('businessSnapshot');
 }catch(e){if(g===generation&&e.name!=='AbortError'){busy=false;emit(previous?'ready':'error',previous,e.message||'Secure business data could not be loaded. Try again.');}}
 finally{if(g===generation)busy=false;}
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-auth]');if(!button)return;
 const action=button.dataset.auth;
 if(action==='refresh'){if(document.querySelector('#taxEstimatorForm[data-dirty=true]')&&!confirm('Discard unsaved 2026 tax estimate inputs and reload?'))return;if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard unsaved mileage entry and reload?'))return;window.dispatchEvent(new Event('business-mileage-discard'));if(document.querySelector('#businessTaxForm[data-dirty=true]')&&!confirm('Discard unsaved tax plan changes and reload?'))return;window.dispatchEvent(new Event('business-tax-discard'));await reload();return;}
 if(action==='history-sync'){await reload('businessHistorySync');return;}
 if(action==='sync'){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard unsaved mileage entry and sync?'))return;window.dispatchEvent(new Event('business-mileage-discard'));if(document.querySelector('#businessTaxForm[data-dirty=true]')&&!confirm('Discard unsaved tax plan changes and sync banks?'))return;window.dispatchEvent(new Event('business-tax-discard'));await reload('businessSync');return;}
 if(action==='mileage-read'){await reload('businessMileageRead');return;}
 if(action==='mileage-delete'){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard your unsaved entry before deleting?'))return;if(confirm('Delete this saved mileage or expense record?'))await reload('businessMileageSave',{operation:'delete',id:button.dataset.id,revision:Number(button.dataset.revision)});return;}
 if(action==='seen'){await reload('businessSeen',{reviewKey:button.dataset.reviewKey});return;}
 if(action==='logout'){
  first=false;signedOut();clearFlow();
  try{const res=await fetch('/api/workspace-auth?action=logout',{method:'POST',credentials:'same-origin',cache:'no-store'});if(!res.ok)throw Error('Sign-out failed.');}
  catch{emit('error',null,'Sign-out could not be confirmed. Try again.');}return;
 }
 if(action==='login'){beginLogin();return;}

});
document.addEventListener('submit',e=>{
 const mileageForm=e.target.closest('#businessMileageForm');
 if(mileageForm){e.preventDefault();const f=new FormData(mileageForm),record={type:mileageForm.dataset.type,date:f.get('date'),vehicle:f.get('vehicle'),purpose:f.get('purpose')};if(record.type==='trip'){record.route=f.get('route');record.miles=Number(f.get('miles'));}else{record.category=f.get('category');record.amount=Number(f.get('amount'));}reload('businessMileageSave',{revision:Number(mileageForm.dataset.revision),operation:mileageForm.dataset.id?'edit':'add',id:mileageForm.dataset.id||undefined,record});return;}
 const taxForm=e.target.closest('#businessTaxForm');
 if(taxForm){
  e.preventDefault();const data=new FormData(taxForm);
  const optionalNumber=name=>String(data.get(name)??'').trim()===''?null:Number(data.get(name));
  const settings={revision:Number(taxForm.dataset.revision),targetAmount:optionalNumber('targetAmount'),targetDate:data.get('targetDate')||null,weeklyIncome:optionalNumber('weeklyIncome'),reserveRate:Number(data.get('reserveRate'))};
  reload('businessTaxSave',{settings});return;
 }
 const form=e.target.closest('[data-business-review]');if(!form)return;
 e.preventDefault();const value=new FormData(form).get('category');
 reload('businessReview',{reviewKey:form.dataset.businessReview,category:value||null});
});
document.addEventListener('change',e=>{if(e.target.id==='businessMonth'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(e.target.value)){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard unsaved mileage entry and change month?')){e.target.value=month;return;}window.dispatchEvent(new Event('business-mileage-discard'));if(document.querySelector('#businessTaxForm[data-dirty=true]')&&!confirm('Discard unsaved tax plan changes and change month?')){e.target.value=month;return;}window.dispatchEvent(new Event('business-tax-discard'));month=e.target.value;reload();}});
if(new URLSearchParams(location.search).has('workspace_error')){first=false;clearFlow();signedOut('Workspace sign-in could not be completed. Try again.');}else reload();

// Quiet stored-snapshot refresh: no Plaid calls.
function canPollSnapshot(){return ['', '#overview','#transactions','#income','#expenses','#profit','#taxes','#accounts','#rules'].includes(location.hash)&&document.visibilityState==='visible'&&!busy&&!!lastData&&lastData.month===month&&!lastData.mileageOnly&&!!auth.currentUser&&!document.querySelector('#businessTaxForm[data-dirty=true],.statement-panel,dialog[open]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]')&&![...document.querySelectorAll('[data-business-review] select')].some(s=>s.value!==(s.querySelector('option[selected]')?.value||''));}
async function pollSnapshot(){
 if(polling||!canPollSnapshot())return;
 polling=true;const g=generation,user=auth.currentUser,selected=month;
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'businessSnapshot',month:selected}),cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(30000)});
  if(g!==generation||auth.currentUser!==user||month!==selected||!canPollSnapshot())return;
  if(response.status===401||response.status===403){signedOut('Your secure session has expired.');return;}
  if(!response.ok)return;
  const next=await response.json();
  if(g!==generation||auth.currentUser!==user||month!==selected||!canPollSnapshot())return;
  if(JSON.stringify(next)!==JSON.stringify(lastData)){lastData=next;emit('ready',next);}
 }catch{}finally{polling=false;}
}
setInterval(pollSnapshot,30000);
window.addEventListener('focus',pollSnapshot);
window.addEventListener('hashchange',pollSnapshot);
document.addEventListener('visibilitychange',pollSnapshot);

window.addEventListener('hashchange',()=>{if(busy||!auth.currentUser)return;if(location.hash==='#tax-estimator')reload('businessEstimateRead');else if(location.hash==='#mileage'&&(!lastData?.mileage||lastData.month!==month))reload('businessMileageRead');else if(location.hash!=='#mileage'&&(!lastData||lastData.mileageOnly||lastData.month!==month))reload('businessSnapshot');});

window.addEventListener('business-gridwise-import',e=>{if(location.hash==='#mileage'&&!busy&&lastData?.mileage)reload('businessMileageImport',e.detail);});

window.addEventListener('business-statement-preview',async e=>{
 const detail=e.detail||{};const user=auth.currentUser;if(!user||!detail.payload)return;
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'businessStatementPreview',month,...detail.payload}),cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(30000)});
  let data;try{data=await response.json();}catch{data={};}
  if(!response.ok){
   const msg=data.code==='BUSINESS_UPSTREAM_UNAVAILABLE'?'The secure finance endpoint is temporarily unavailable. Try again in a moment.':(data.error||'Could not check for duplicates right now.');
   window.dispatchEvent(new CustomEvent('business-statement-preview-result',{detail:{id:detail.id,error:msg}}));
   return;
  }
  window.dispatchEvent(new CustomEvent('business-statement-preview-result',{detail:{id:detail.id,duplicates:data.duplicates||[],counts:data.counts||null}}));
 }catch{
  window.dispatchEvent(new CustomEvent('business-statement-preview-result',{detail:{id:detail.id,error:'Could not reach the finance server to check duplicates. You can still review and retry.'}}));
 }
});
window.addEventListener('business-statement-import',e=>{if(!busy&&lastData)reload('businessStatementImport',e.detail);});
window.addEventListener('business-statement-remove',e=>{if(!busy&&lastData)reload('businessStatementRemove',e.detail);});

// Verify revocation even on other tabs without querying bank data.
async function checkSession(){if(!auth.currentUser||!lastData||document.visibilityState!=='visible')return;try{const r=await fetch('/api/workspace-auth?action=status',{credentials:'same-origin',cache:'no-store'});if(r.status===401)signedOut('Your secure session has expired.');}catch{}}
setInterval(checkSession,30000);window.addEventListener('focus',checkSession);document.addEventListener('visibilitychange',checkSession);
