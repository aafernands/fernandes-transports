import test from 'node:test';
import assert from 'node:assert/strict';
import {createProxy} from '../api/finance-business.mjs';
const origin='https://fernandes-transports.vercel.app';
const bearer='Bearer '+ 'a'.repeat(30);
const make=(body={action:'businessSnapshot',month:'2026-12'}, extra={}) => new Request(origin+'/api/finance-business',{
  method:'POST',headers:{origin,authorization:bearer,'content-type':'application/json',cookie:'private=cookie','x-vercel-trusted-oidc-idp-token':'untrusted',...extra},
  body: typeof body==='string'?body:JSON.stringify(body)
});
const reply=(data,status=200,headers={})=>Response.json(data,{status,headers:{'access-control-allow-origin':origin,...headers}});
let handler=(upstream, overrides={})=>createProxy({isProduction:()=>true,getToken:async()=> 'test-project-token',requestUpstream:upstream,log:()=>{},...overrides});
test('forwards only permitted request and server token',async()=>{
  const h=handler(async (url,opts)=>{
    assert.equal(url,'https://fernandes-finances.vercel.app/api/business');
    assert.equal(opts.headers.Authorization,bearer);
    assert.equal(opts.headers['x-vercel-trusted-oidc-idp-token'],'test-project-token');
    assert.equal(opts.headers.Origin,origin);
    assert.equal(opts.headers.cookie,undefined);
    assert.equal(opts.redirect,'manual');
    assert.deepEqual(JSON.parse(opts.body),{action:'businessSnapshot',month:'2026-12'});
    return reply({month:'2026-12',availableCash:123});
  });
  const res=await h(make()); assert.equal(res.status,200);assert.equal(res.headers.get('cache-control'),'no-store, private');assert.deepEqual(await res.json(),{month:'2026-12',availableCash:123});
});
test('rejects methods, origins, tokens, malformed requests, invalid actions and months before upstream',async()=>{
  const h=handler(()=>assert.fail('must not call upstream'));
  assert.equal((await h(new Request(origin,{method:'PUT'}))).status,405);
  assert.equal((await h(make(undefined,{origin:'https://evil.invalid'}))).status,403);
  assert.equal((await h(make(undefined,{authorization:'Bearer invalid'}))).status,401);
  assert.equal((await h(make(undefined,{'content-type':'text/plain'}))).status,415);
  assert.equal((await h(make('not JSON'))).status,400);
  assert.equal((await h(make({action:'getAccounts',month:'2026-12'}))).status,400);
  assert.equal((await h(make({action:'businessSnapshot',month:'2026-13'}))).status,400);
  assert.equal((await h(make({action:'businessSnapshot',month:'2026-12',junk:'a'.repeat(12001)}))).status,413);
  assert.equal((await h(make({action:'businessMileageImport',month:'2026-12',junk:'a'.repeat(650001)}))).status,413);
  assert.equal((await handler(()=>assert.fail(),{isProduction:()=>false})(make())).status,503);
});
test('mileage import is limited to business API and large reviewed payloads permitted',async()=>{
  let body={action:'businessMileageImport',month:'2026-12',records:['x'.repeat(14000)]};
  let resp=await handler(async(_,opts)=>{assert.deepEqual(JSON.parse(opts.body),body);return reply({mileage:{}})})(make(body));assert.equal(resp.status,200);
});
test('passes real API authorization denials and safe setup errors',async()=>{
  for(const status of [401,403,409,503]){
    const r=await handler(async()=>reply({error:'safe',code:'ERROR'},status))(make());
    assert.equal(r.status,status);assert.deepEqual(await r.json(),{error:'safe',code:'ERROR'});
  }
});
test('Vercel HTML or JSON protection page, redirect, or network error returns safe 502',async()=>{
  for (const f of [()=>new Response('<html>Login</html>',{status:401}),()=>Response.json({error:'denied'},{status:403}),()=>new Response(null,{status:302,headers:{location:'https://other.invalid'}}),()=>{throw Error('secret');}]){
    const r=await handler(f)(make());assert.equal(r.status,502);assert.equal((await r.json()).code,'BUSINESS_UPSTREAM_UNAVAILABLE');
  }
});
test('health probe uses no Firebase credentials and requires actual API denial',async()=>{
  const h=handler(async(_,opts)=>{assert.equal(opts.headers.Authorization,undefined);assert.equal(opts.body,'{}');return reply({error:'Sign in again.',code:'ERROR'},401);});
  const r=await h(new Request(origin+'/api/finance-business'));assert.equal(r.status,200);assert.deepEqual(await r.json(),{connection:'ready',firebaseAuthorization:'required'});
  assert.equal((await handler(async()=>Response.json({error:'not allowed'},{status:401}))(new Request(origin+'/api/finance-business'))).status,502);
});

test('explicit historical recovery forwards through the same secure business proxy',async()=>{
 const payload={action:'businessHistorySync',month:'2026-12'};
 const response=await handler(async(_,opts)=>{assert.deepEqual(JSON.parse(opts.body),payload);return reply({historyRecovery:{checked:1,completed:1,pending:0}})})(make(payload));
 assert.equal(response.status,200);assert.equal((await response.json()).historyRecovery.completed,1);
});

test('statement import and preview actions permit large payloads and forward safely', async () => {
  const body = { action: 'businessStatementImport', month: '2026-01', rows: ['x'.repeat(14000)] };
  const resp = await handler(async (_, opts) => {
    assert.deepEqual(JSON.parse(opts.body), body);
    return reply({ statementImportResult: { imported: 1 } });
  })(make(body));
  assert.equal(resp.status, 200);
  const rm = await handler(async () => reply({ statementRemoveResult: { removed: 1 } }))(
    make({ action: 'businessStatementRemove', month: '2026-01', statementKey: 'a'.repeat(64) })
  );
  assert.equal(rm.status, 200);
});
