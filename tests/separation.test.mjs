import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const script=readFileSync(new URL('../business/dashboard.js',import.meta.url),'utf8');
function setup(){
 const elements=new Map(),el=id=>{if(!elements.has(id))elements.set(id,{open:false,innerHTML:'',textContent:'',addEventListener(){}});return elements.get(id)};
 const context=vm.createContext({document:{getElementById:el,addEventListener(){}},window:{addEventListener(){},scrollTo(){}},location:{hash:'#profit'},setTimeout(){}});
 vm.runInContext(script,context);
 const report={revenue:10000,operating:1500,result:8500,income:[{label:'=custom',cents:10000}],expenses:[{label:'Fuel',cents:1500}],ownerOut:0,ownerIn:0,tax:0,debt:0};
 context.fixture={report,complete:false,annual:{year:'2026',through:'2026-12-21',available:true,complete:false,report,periods:[{month:'2026-01',available:false,future:false,revenue:null,operating:null,result:null},{month:'2026-12',available:true,complete:false,future:false,revenue:10000,operating:1500,result:8500}]},daily:{postedRevenue:10000}};
 vm.runInContext("live=fixture; selectedMonth='2026-12'; reportPeriod='year';",context);
 return context;
}
test('annual report displays available numbers and compresses unavailable months',()=>{
 const c=setup(),html=vm.runInContext('profitReport()',c);
 assert.match(html,/\$100\.00/);assert.match(html,/\$85\.00/);assert.match(html,/1 unavailable month/);assert.match(html,/Export available CSV/);
 assert.match(html,/not zero/);
 const csv=vm.runInContext('annualCSV(live.annual)',c);
 assert.match(csv,/"2026-01","Unavailable","","",""/);
 assert.match(csv,/"'=custom","100.00"/);
 assert.match(csv,/"2026-12","Partial history","100.00","15.00","85.00"/);
});
test('overview links to the existing daily earnings target without fabricating a target',()=>{
 const c=setup(),html=vm.runInContext('earningsCard()',c);
 assert.match(html,/fernandes-finances\.vercel\.app\/finance\.html#earningsTarget/);
 assert.match(html,/\$100\.00/);
 assert.match(html,/posting dates, not work dates/);
});
test('daily target shows one remaining requirement and posted income without double subtraction',()=>{
 const c=setup();
 vm.runInContext("live.earningsTarget={state:'active',scheduledToday:true,requiredPerWorkday:30000,remainingToday:30000,postedToday:10000,rollingTarget:40000,provisional:false};",c);
 const html=vm.runInContext('earningsCard()',c);
 for(const value of ['Still to earn today','$300.00','$100.00','not subtracted again'])assert.ok(html.includes(value),value);
 assert.doesNotMatch(html,/\$400\.00|rolling target|progressbar/);
});
test('incomplete or expired goals do not invent a rolling target or progress',()=>{
 const c=setup();
 vm.runInContext("live.earningsTarget={state:'active',scheduledToday:true,requiredPerWorkday:30000,remainingToday:30000,postedToday:null,rollingTarget:null,provisional:true,historyIncomplete:true};",c);
 let html=vm.runInContext('earningsCard()',c);
 assert.match(html,/Bank history is incomplete/);assert.ok(!html.includes('role="progressbar"'));
 vm.runInContext("live.earningsTarget={state:'expired',scheduledToday:false,requiredPerWorkday:null,postedToday:10000};",c);
 html=vm.runInContext('earningsCard()',c);assert.match(html,/Plan deadline passed/);assert.ok(!html.includes('Still to earn today'));
});
test('daily allocation shows exactly the new earnings split and timing warning, without exposing personal details',()=>{
 const c=setup();
 vm.runInContext("live.earningsTarget={state:'active',scheduledToday:true,remainingToday:30000,provisional:true,allocation:{total:30000,parts:[{id:'reserve',amount:7500},{id:'bills',amount:12500},{id:'irs',amount:10000}],reserveActive:true,timingGap:5000}};",c);
 const html=vm.runInContext('allocationCard()',c);
 for(const v of ['Estimated allocation','$75.00','$125.00','$100.00','$50.00','No money has been moved.','data-earnings-allocation','#earningsForecast'])assert.ok(html.includes(v),v);
 assert.ok(!html.includes('data-earnings-allocation open'));assert.doesNotMatch(html,/\$300\.00/);
 vm.runInContext("live.earningsTarget.allocation.parts[0].amount=7501",c);
 assert.equal(vm.runInContext('allocationCard()',c),'');
 vm.runInContext("live.earningsTarget.allocation.parts[0]={id:'<script>',amount:7500}",c);
 assert.equal(vm.runInContext('allocationCard()',c),'');
});
test('business overview shows the shared target without repeating personal debt numbers',()=>{
 const c=setup();
 vm.runInContext("live.earningsTarget={state:'active',scheduledToday:true,requiredPerWorkday:27600,remainingToday:42500,postedToday:10000,rollingTarget:52500,timing:{nextDate:'2026-12-23',nextAmount:7400,initialBillGap:109548,bindingDate:'2026-12-23',undated:130000}}",c);
 const html=vm.runInContext('earningsCard()',c);
 for(const v of ['$425.00','Personal payment needs attention','#earningsForecast'])assert.ok(html.includes(v),v);
 for(const v of ['$276.00','Next outstanding payment','$74.00','$1,095.48','$1,300.00'])assert.ok(!html.includes(v),v);
});

test('annual P&L offers historical recovery and exposes incomplete connection ranges safely',()=>{
 const c=setup();
 vm.runInContext("live.annual.coverage=[{name:'<img src=x>',institution:'Bank',from:'2026-10-01',through:'2026-12-21'}];",c);
 const html=vm.runInContext('profitReport()',c);
 assert.match(html,/data-auth="history-sync"/);
 assert.match(html,/Incomplete bank history/);
 assert.match(html,/2026-10-01/);
 assert.match(html,/&lt;img/);
 assert.doesNotMatch(html,/<img/);
 assert.match(html,/0 of 2 elapsed months/);
 assert.match(vm.runInContext('annualCSV(live.annual)',c),/Account coverage/);
});
