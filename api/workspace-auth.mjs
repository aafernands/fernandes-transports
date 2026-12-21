// Only host-specific opaque cookies are stored in the browser. The server
// exchanges a one-time, PKCE-bound code with the central finance origin.
import {createHash,randomBytes} from 'node:crypto';
const ORIGIN='https://fernandes-transports.vercel.app',CENTRAL='https://fernandes-finances.vercel.app';
const FLOW='__Host-alex-transports-flow',SESSION='__Host-alex-transports';
const valid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
const random=()=>randomBytes(32).toString('base64url');
const hash=v=>createHash('sha256').update(v).digest('hex');
const secure={'Cache-Control':'no-store, private','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const cookie=(name,value,maxAge)=>name+'='+value+'; Path=/; Max-Age='+maxAge+'; Secure; HttpOnly; SameSite=Lax';
function read(request,name){
 const values=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith(name+'='));
 return values.length===1?values[0].slice(name.length+1):null;
}
function redirect(url,cookies=[]){
 const h=new Headers({...secure,Location:url});for(const c of cookies)h.append('Set-Cookie',c);return new Response(null,{status:303,headers:h});
}
const json=(body,status=200,cookies=[])=>{const h=new Headers({...secure,'Content-Type':'application/json'});for(const c of cookies)h.append('Set-Cookie',c);return new Response(JSON.stringify(body),{status,headers:h});};
export function createWorkspaceAuth({token,fetcher=fetch,production=()=>process.env.VERCEL_ENV==='production',now=()=>Date.now()}={}){
 async function upstream(body){
  const trust=await token();if(!trust)throw Error('Missing project identity');
  const res=await fetcher(CENTRAL+'/api/workspace-transports',{method:'POST',headers:{Origin:ORIGIN,'Content-Type':'application/json','x-vercel-trusted-oidc-idp-token':trust},body:JSON.stringify(body),redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(25000)});
  if(!/^application\/json/i.test(res.headers.get('content-type')||''))throw Error('Unexpected central response');
  return {res,data:await res.json()};
 }
 return async request=>{
  const url=new URL(request.url);
  if(!production()||url.origin!==ORIGIN)return json({error:'Use the production business workspace.'},403);
  const action=url.searchParams.get('action');
  if(request.method==='GET'&&action==='start'){
   const state=random(),verifier=random();
   return redirect(CENTRAL+'/workspace-signin.html?next=transports&state='+state+'&challenge='+hash(verifier),[cookie(FLOW,state+'.'+verifier,300)]);
  }
  if(request.method==='GET'&&action==='callback'){
   const state=url.searchParams.get('state'),code=url.searchParams.get('code'),[saved,verifier,...rest]=(read(request,FLOW)||'').split('.');
   const failed=()=>redirect(ORIGIN+'/business/?workspace_error=1',[cookie(FLOW,'',0)]);
   if(!valid(state)||!valid(code)||!valid(saved)||!valid(verifier)||rest.length||state!==saved)return failed();
   try{
    const {res,data}=await upstream({action:'redeem',code,state,verifier});
    const ttl=data.expiresAt-Math.floor(now()/1000);
    if(!res.ok||!valid(data.grant)||!Number.isSafeInteger(ttl)||ttl<=0||ttl>86400)return failed();
    return redirect(ORIGIN+'/business/',[cookie(FLOW,'',0),cookie(SESSION,data.grant,ttl)]);
   }catch{return failed();}
  }
  if(request.method==='GET'&&action==='status'){
   const grant=read(request,SESSION);if(!valid(grant))return json({signedIn:false},401);
   try{const {res,data}=await upstream({action:'status',grant});if(res.status===401)return json({signedIn:false},401,[cookie(SESSION,'',0)]);if(!res.ok||data.signedIn!==true)throw Error('Status unavailable');return json({signedIn:true});}catch{return json({error:'Session status unavailable.'},503);}
  }
  if(request.method==='POST'&&action==='logout'&&request.headers.get('origin')===ORIGIN){
   const grant=read(request,SESSION);
   try{if(valid(grant)){const {res,data}=await upstream({action:'logout',grant});if(!res.ok||data.signedIn!==false)throw Error('Sign-out unavailable');}return json({signedIn:false},200,[cookie(SESSION,'',0),cookie(FLOW,'',0)]);}catch{return json({error:'Sign-out could not be confirmed.'},503);}
  }
  return json({error:'Request not allowed.'},403);
 };
}
const handler=createWorkspaceAuth({token:async()=>{const {getVercelOidcToken}=await import('@vercel/oidc');return getVercelOidcToken();}});
export default {fetch:handler};
