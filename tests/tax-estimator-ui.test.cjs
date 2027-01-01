const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../business',p),'utf8');
test('estimator uses annual bank coverage, grouped mileage, matching tax-year evidence and escaped labels',()=>{
 const ctx={document:{addEventListener(){}},window:{addEventListener(){}},authStatus:'ready',escapeHTML:s=>String(s??'').replaceAll('<','&lt;').replaceAll('"','&quot;'),money:c=>Number.isFinite(c)?'$'+(c/100).toFixed(2):'—'};
 vm.createContext(ctx);vm.runInContext(read('tax-estimator.js')+'\n'+read('tax-estimator-ui.js'),ctx);
 const data={annual:{year:'2026',complete:false,periods:[{complete:true},{complete:false}],report:{revenue:150000,operating:20000,expenses:[{label:'Banking & transfer fees',cents:1000},{label:'Fuel',cents:5000},{label:'Tolls & parking',cents:2000}]}},taxWorkspace:{payments:[{confirmed:true,taxYear:2026,amountCents:12345},{confirmed:true,taxYear:2025,amountCents:70000},{confirmed:false,taxYear:2026,amountCents:90000}]},estimateMileage:{summary:{year:{miles:300}},records:[{vehicle:'<Prius>',type:'trip',date:'2026-01-01',miles:100},{vehicle:'<prius>',type:'trip',date:'2026-07-01',miles:200}]}};
 const html=ctx.renderTaxEstimator(data);assert.match(html,/1 \/ 12/);assert.match(html,/Bank history is incomplete/);assert.match(html,/value="1500.00"/);assert.match(html,/name="other"[^>]+value="10.00"/);assert.match(html,/name="tolls"[^>]+value="20.00"/);assert.match(html,/value="&lt;Prius>"/);assert.doesNotMatch(html,/<Prius>/);
 assert.equal((html.match(/data-estimate-vehicle>/g)||[]).length,1);assert.match(html,/name="first"[^>]+value="100"/);assert.match(html,/name="second"[^>]+value="200"/);assert.match(html,/\$123.45/);assert.doesNotMatch(html,/\$700.00|\$900.00/);assert.match(html,/name="federalPaid"[^>]+value=""/);
});
test('auth reads only existing annual snapshot and mileage APIs, without changing normal month',async()=>{
 const calls=[],events=[],listeners={};const location={hash:'#tax-estimator',search:''};
 const context={location,URLSearchParams,AbortController,AbortSignal,sessionStorage:{getItem:()=>null,removeItem(){}},setInterval(){},document:{addEventListener(){},visibilityState:'visible'},window:{addEventListener(k,v){(listeners[k]??=[]).push(v)},dispatchEvent(e){events.push(e.detail)}},CustomEvent:class{constructor(type,options){this.detail=options.detail}},fetch:async(_url,opt)=>{const b=JSON.parse(opt.body);calls.push(b);return {ok:true,status:200,json:async()=>b.action==='businessSnapshot'?{month:b.month,annual:{year:b.month.slice(0,4)}}:{month:b.month,mileage:{year:'2026',records:[]}}};}};
 vm.createContext(context);vm.runInContext(read('auth.mjs'),context);
 await new Promise(r=>setImmediate(r));
 assert.deepEqual(calls,[{action:'businessSnapshot',month:'2026-12'},{action:'businessMileageRead',month:'2026-12'}]);assert.equal(events.at(-1).status,'ready');assert.equal(events.at(-1).data.estimateMileage.year,'2026');
 assert.equal(events.at(-1).month,vm.runInContext('localMonth()',context));
});
