import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,setPersistence,browserSessionPersistence,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
// Firebase Web configuration is public. No Plaid credentials or Firestore
// financial reads are present here; the existing finance server authorizes data.
const app=initializeApp({apiKey:"AIzaSyA1hOmbUtYsZ8aV6dFll-Q_kI7EO1U_6cU",authDomain:"fernandes-finances.firebaseapp.com",projectId:"fernandes-finances",storageBucket:"fernandes-finances.firebasestorage.app",messagingSenderId:"520197313974",appId:"1:520197313974:web:9f0fc883c0120013f65d17"});
const auth=getAuth(app);
const provider=new GoogleAuthProvider();
provider.setCustomParameters({prompt:'select_account'});
const endpoint='/api/finance-business';
const persistence=setPersistence(auth,browserSessionPersistence);
let generation=0,controller=null,month=localMonth(),lastData=null,busy=false,polling=false;
function localMonth(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
const emit=(status,data=null,message='')=>window.dispatchEvent(new CustomEvent('business-state',{detail:{status,data,message,month}}));
function cancel(){generation++;controller?.abort();controller=null;}
async function reload(action=location.hash==='#mileage'?'businessMileageRead':'businessSnapshot',fields={}){
 const mileageAction=['businessMileageRead','businessMileageSave','businessMileageImport'].includes(action);
 if(mileageAction&&action!=='businessMileageRead'&&!lastData?.mileage)return;
 if(busy)return;
 const user=auth.currentUser;if(!user){lastData=null;emit('signedOut');return;}
 cancel();
 const g=generation;controller=new AbortController();busy=true;
 const previous=lastData?.month===month?lastData:null;
 emit(previous?'working':'loading',previous,action==='businessSync'?'Syncing business banks…':action==='businessReview'?'Saving category…':action==='businessSeen'?'Marking transaction seen…':action==='businessTaxSave'?'Saving business tax reserve plan…':action==='businessMileageSave'?'Saving mileage log…':action==='businessMileageImport'?'Importing reviewed Gridwise mileage…':'Loading saved business data…');
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action,month,...fields}),signal:controller.signal,cache:'no-store',credentials:'same-origin'});
  if(g!==generation||auth.currentUser!==user)return;
  let data;try{data=await response.json();}catch{throw new Error('The secure connection returned an unexpected response. Reload this page and try again.');}
  if(g!==generation||auth.currentUser!==user)return;
  if(response.status===401||response.status===403){cancel();lastData=null;busy=false;await signOut(auth);emit('signedOut',null,'Access denied. Sign in with your authorized Google account.');return;}
  if(!response.ok)throw new Error(data.code==='BUSINESS_UPSTREAM_UNAVAILABLE'?'The secure finance connection is unavailable. Reload before retrying any submitted update.':response.status===409?(mileageAction?'Mileage log changed in another session. Reload and preview again.':'Bank data changed in another session. Reload and try again.'):action==='businessMileageImport'?'Gridwise import could not be saved. No new records were confirmed. Reload before retrying.':'The requested business update could not be completed. Try again.');
  lastData=mileageAction?{...(previous||{month,mileageOnly:true}),mileage:data.mileage}:data;busy=false;
  const message=action==='businessSync'?(data.syncFailed?'Some business bank connections could not sync. Saved data was kept.':data.syncCompleted===0?'No explicitly assigned business connections to sync.':'Business bank sync completed.'):action==='businessReview'?'Category saved.':action==='businessSeen'?'Transaction marked seen.':action==='businessTaxSave'?'Business tax reserve plan saved.':action==='businessMileageSave'?'Mileage log saved.':action==='businessMileageImport'?'Gridwise import complete: '+data.importResult.imported+' saved, '+data.importResult.duplicates+' duplicate and '+data.importResult.overlaps+' overlapping rows skipped.':'';
  emit('ready',lastData,message);
  if(!mileageAction&&location.hash==='#mileage')reload('businessMileageRead');
  else if(mileageAction&&location.hash!=='#mileage'&&lastData.mileageOnly)reload('businessSnapshot');
 }catch(e){if(g===generation&&e.name!=='AbortError'){busy=false;emit(previous?'ready':'error',previous,e.message||'Secure business data could not be loaded. Try again.');}}
 finally{if(g===generation)busy=false;}
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-auth]');if(!button)return;
 const action=button.dataset.auth;
 if(action==='refresh'){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard unsaved mileage entry and reload?'))return;window.dispatchEvent(new Event('business-mileage-discard'));if(document.querySelector('#businessTaxForm[data-dirty=true]')&&!confirm('Discard unsaved tax plan changes and reload?'))return;window.dispatchEvent(new Event('business-tax-discard'));await reload();return;}
 if(action==='sync'){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard unsaved mileage entry and sync?'))return;window.dispatchEvent(new Event('business-mileage-discard'));if(document.querySelector('#businessTaxForm[data-dirty=true]')&&!confirm('Discard unsaved tax plan changes and sync banks?'))return;window.dispatchEvent(new Event('business-tax-discard'));await reload('businessSync');return;}
 if(action==='mileage-read'){await reload('businessMileageRead');return;}
 if(action==='mileage-delete'){if(document.querySelector('#businessMileageForm[data-dirty=true]')&&!confirm('Discard your unsaved entry before deleting?'))return;if(confirm('Delete this saved mileage or expense record?'))await reload('businessMileageSave',{operation:'delete',id:button.dataset.id,revision:Number(button.dataset.revision)});return;}
 if(action==='seen'){await reload('businessSeen',{reviewKey:button.dataset.reviewKey});return;}
 if(action==='logout'){cancel();lastData=null;busy=false;emit('signedOut');try{await signOut(auth);}catch{emit('error',null,'Sign-out failed. Try again.');}return;}
 if(action==='login'){
  try{emit('loading');await persistence;await signInWithPopup(auth,provider);}
  catch(error){emit('signedOut',null,error.code==='auth/unauthorized-domain'?'Google sign-in requires the Fernandes Transports domain in Firebase Authorized domains.':'Google sign-in did not complete. Try again.');}
 }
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
persistence.then(()=>onAuthStateChanged(auth,user=>{if(user)reload();else{cancel();busy=false;lastData=null;emit('signedOut');}})).catch(()=>emit('error',null,'Secure authentication could not start. Refresh this page.'));

// Quiet stored-snapshot refresh: no Plaid calls.
function canPollTax(){return location.hash==='#taxes'&&document.visibilityState==='visible'&&!busy&&!!lastData&&!lastData.mileageOnly&&!!auth.currentUser&&!document.querySelector('#businessTaxForm[data-dirty=true],dialog[open]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable=true]');}
async function pollTax(){
 if(polling||!canPollTax())return;
 polling=true;const g=generation,user=auth.currentUser,selected=month;
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'businessSnapshot',month:selected}),cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(30000)});
  if(g!==generation||auth.currentUser!==user||month!==selected||!canPollTax())return;
  if(response.status===401||response.status===403){await signOut(auth);return;}
  if(!response.ok)return;
  const next=await response.json();
  if(g!==generation||auth.currentUser!==user||month!==selected||!canPollTax())return;
  if(JSON.stringify(next)!==JSON.stringify(lastData)){lastData=next;emit('ready',next);}
 }catch{}finally{polling=false;}
}
setInterval(pollTax,30000);
window.addEventListener('focus',pollTax);
window.addEventListener('hashchange',pollTax);
document.addEventListener('visibilitychange',pollTax);

window.addEventListener('hashchange',()=>{if(busy||!auth.currentUser)return;if(location.hash==='#mileage'&&!lastData?.mileage)reload('businessMileageRead');else if(location.hash!=='#mileage'&&(!lastData||lastData.mileageOnly))reload('businessSnapshot');});

window.addEventListener('business-gridwise-import',e=>{if(location.hash==='#mileage'&&!busy&&lastData?.mileage)reload('businessMileageImport',e.detail);});
