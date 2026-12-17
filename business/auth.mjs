import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,setPersistence,browserSessionPersistence,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
// Firebase Web configuration is public. No Plaid credentials or Firestore
// financial reads are present here; the existing finance server authorizes data.
const app=initializeApp({apiKey:"AIzaSyA1hOmbUtYsZ8aV6dFll-Q_kI7EO1U_6cU",authDomain:"fernandes-finances.firebaseapp.com",projectId:"fernandes-finances",storageBucket:"fernandes-finances.firebasestorage.app",messagingSenderId:"520197313974",appId:"1:520197313974:web:9f0fc883c0120013f65d17"});
const auth=getAuth(app);
const provider=new GoogleAuthProvider();
provider.setCustomParameters({prompt:'select_account'});
const endpoint='https://personal-finance-landing.vercel.app/api/business';
const persistence=setPersistence(auth,browserSessionPersistence);
let generation=0,controller=null,month=localMonth();
function localMonth(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
const emit=(status,data=null,message='')=>window.dispatchEvent(new CustomEvent('business-state',{detail:{status,data,message,month}}));
function cancel(){generation++;controller?.abort();controller=null;}
async function reload(){
 cancel();
 const user=auth.currentUser;if(!user){emit('signedOut');return;}
 const g=generation;controller=new AbortController();emit('loading');
 try{
  const token=await user.getIdToken();
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'businessSnapshot',month}),signal:controller.signal,cache:'no-store',credentials:'omit'});
  if(g!==generation||auth.currentUser!==user)return;
  const data=await response.json();
  if(g!==generation||auth.currentUser!==user)return;
  if(response.status===401||response.status===403){cancel();await signOut(auth);emit('signedOut',null,'Access denied. Sign in with your authorized Google account.');return;}
  if(!response.ok)throw new Error('Secure business data is unavailable. Try again or sync banks in Fernandes Finances.');
  emit('ready',data);
 }catch(e){if(g===generation&&e.name!=='AbortError')emit('error',null,'Secure business data could not be loaded. Try again or sync banks in Fernandes Finances.');}
}
document.addEventListener('click',async e=>{
 const button=e.target.closest('[data-auth]');if(!button)return;
 const action=button.dataset.auth;
 if(action==='refresh'){await reload();return;}
 if(action==='logout'){cancel();emit('signedOut');try{await signOut(auth);}catch{emit('error',null,'Sign-out failed. Try again.');}return;}
 if(action==='login'){
  try{emit('loading');await persistence;await signInWithPopup(auth,provider);}
  catch(error){emit('signedOut',null,error.code==='auth/unauthorized-domain'?'Google sign-in requires the Fernandes Transports domain in Firebase Authorized domains.':'Google sign-in did not complete. Try again.');}
 }
});
document.addEventListener('change',e=>{if(e.target.id==='businessMonth'&&/^20\d{2}-(0[1-9]|1[0-2])$/.test(e.target.value)){month=e.target.value;reload();}});
persistence.then(()=>onAuthStateChanged(auth,user=>{if(user)reload();else{cancel();emit('signedOut');}})).catch(()=>emit('error',null,'Secure authentication could not start. Refresh this page.'));
