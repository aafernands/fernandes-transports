const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../business/gridwise-import.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../business/dashboard.js'),'utf8');
function fixture(){
 const elements=new Map(),listeners={};let clipboard='',events=[];
 const get=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',value:'',open:false,addEventListener(){},close(){this.open=false},showModal(){this.open=true},focus(){},select(){}});return elements.get(id)};
 const window={scrollTo(){},addEventListener(k,v){listeners[k]=v},dispatchEvent(e){events.push(e)}};
 const location={hash:''};
 const document={getElementById:get,addEventListener(k,v){listeners[k]=v}};
 vm.runInNewContext(code,{location,window,document,CustomEvent:class{constructor(type,options){this.type=type;this.detail=options.detail}},FormData:class{constructor(form){this.values=form.values||{}}get(k){return this.values[k]??null}},setTimeout:()=>{},navigator:{clipboard:{async writeText(s){clipboard=s}}}});
 return {get,listeners,location,events,clipboard:()=>clipboard};
}
test('all preview routes render with no actual balances',()=>{
 const f=fixture();assert.equal(f.get('title').textContent,'Overview');
 assert.equal((f.get('content').innerHTML.match(/class="amount">—/g)||[]).length,4);
 for(const id of ['transactions','income','expenses','profit','taxes','accounts','mileage','rules','tools']){
  f.location.hash='#'+id;f.listeners.hashchange();assert.ok(f.get('content').innerHTML.length>50);assert.match(f.get('nav').innerHTML,new RegExp('href="#'+id+'" aria-current="page"'));
 }
 assert.match(f.get('message-0').value,/Delivered!/);
});
test('edited message copies, More dialog opens, navigation closes it',async()=>{
 const f=fixture();f.location.hash='#tools';f.listeners.hashchange();
 f.get('message-0').value='Edited delivery update';
 await f.listeners.click({target:{closest:s=>s==='[data-copy]'?{dataset:{copy:'0'}}:null}});
 assert.equal(f.clipboard(),'Edited delivery update');assert.match(f.get('status-0').textContent,/Copied/);
 await f.listeners.click({target:{closest:s=>s==='#openMore'?{}:null}});assert.ok(f.get('moreDialog').open);
 f.location.hash='#taxes';f.listeners.hashchange();assert.equal(f.get('title').textContent,'Tax management');assert.equal(f.get('moreDialog').open,false);
});

test('business data is escaped and removed immediately on logout',()=>{
 const f=fixture();
 const data={month:'2026-12',asOf:'2026-12-17T00:00:00Z',complete:true,cashTotal:12345,reserveTotal:0,accounts:[{name:'<img src=x onerror=alert(1)>',institution:'Bank',role:'business',currency:'USD',cash:true,available:123.45}],transactions:[],report:{income:[],expenses:[],revenue:100,operating:0,result:100}};
 f.listeners['business-state']({detail:{status:'ready',data,month:'2026-12'}});
 assert.match(f.get('content').innerHTML,/\$123\.45/);
 // The compact overview links to the accounts page rather than listing accounts.
 f.location.hash='#accounts';f.listeners.hashchange();
 assert.match(f.get('content').innerHTML,/&lt;img/);
 assert.ok(!f.get('content').innerHTML.includes('<img'));
 f.listeners['business-state']({detail:{status:'signedOut',data:null}});
 assert.ok(!f.get('content').innerHTML.includes('123.45'));
});
test('business inbox distinguishes new, uncategorized and pending, and review controls disappear when signed out',()=>{
 const f=fixture();f.location.hash='#transactions';f.listeners.hashchange();
 const data={month:'2026-12',asOf:'2026-12-17T00:00:00Z',complete:true,cashTotal:100,reserveTotal:0,accounts:[],report:{income:[],expenses:[],revenue:100,operating:0,result:100},transactions:[
  {name:'Fuel',account:'Operations',date:'2026-12-17',category:'Needs review',kind:'review',amountCents:-1500,unread:true,pending:false,reviewKey:'a'.repeat(64),choices:[{id:'fuel',label:'Fuel'}],selectedCategory:''},
  {name:'Pending test',account:'Operations',date:'2026-12-17',category:'Fuel',kind:'spending',amountCents:-1000,pending:true,unread:true}
 ]};
 f.listeners['business-state']({detail:{status:'ready',data,month:'2026-12'}});
 assert.match(f.get('nav').innerHTML,/class="nav-badge"[^>]*>1</);
 assert.match(f.get('content').innerHTML,/data-business-review/);
 assert.match(f.get('content').innerHTML,/Pending test/);
 f.listeners.click({target:{closest:s=>s==='[data-tx-filter]'?{dataset:{txFilter:'review'}}:null}});
 assert.ok(!f.get('content').innerHTML.includes('Pending test'));
 f.listeners['business-state']({detail:{status:'working',data,month:'2026-12',message:'Saving category'}});
 assert.match(f.get('content').innerHTML,/disabled/);
 f.listeners['business-state']({detail:{status:'signedOut',data:null}});
 assert.ok(!f.get('content').innerHTML.includes('data-business-review'));
});
test('tax plan displays user targets, weekly schedule, and escaped business payment evidence',()=>{
 const f=fixture();f.location.hash='#taxes';f.listeners.hashchange();
 const data={month:'2026-12',asOf:'2026-12-17T00:00:00Z',complete:true,cashTotal:200000,reserveTotal:200000,accounts:[],transactions:[],report:{tax:50000,reserveIn:10000,reserveOut:0},taxWorkspace:{year:'2026',settings:{revision:1,targetAmount:6000,targetDate:'2027-01-14',weeklyIncome:1500,reserveRate:25},gap:400000,weeklyRequired:100000,contribution:37500,days:28,schedule:[{date:'2026-12-24',amount:100000,remaining:300000}],payments:[{date:'2026-12-14',amountCents:50000,account:'<img src=x onerror=alert(1)>',type:'IRS withdrawal',confirmed:true,taxYear:2026}],observedTotal:50000,confirmedTotal:50000}};
 f.listeners['business-state']({detail:{status:'ready',data,month:'2026-12'}});
 assert.match(f.get('content').innerHTML,/id="businessTaxForm"/);assert.match(f.get('content').innerHTML,/\$1,000\.00/);assert.match(f.get('content').innerHTML,/\$375\.00/);
 assert.match(f.get('content').innerHTML,/Confirmed estimated payment/);assert.ok(!f.get('content').innerHTML.includes('<img'));assert.match(f.get('content').innerHTML,/Available bank history only/);
 f.listeners['business-state']({detail:{status:'signedOut',data:null}});assert.ok(!f.get('content').innerHTML.includes('businessTaxForm'));
});
test('mileage renders signed-in trips and separates bank costs; logout clears private log',()=>{
 const f=fixture();f.location.hash='#mileage';f.listeners.hashchange();
 const data={month:'2026-12',asOf:'2026-12-17T00:00:00Z',complete:true,accounts:[],transactions:[],report:{expenses:[{label:'Fuel',cents:1500}]},mileage:{year:'2026',revision:1,summary:{year:{miles:100,estimateCents:7600,cashCents:0,trips:1},month:{miles:100,trips:1}},records:[{id:'a'.repeat(32),type:'trip',date:'2026-12-15',vehicle:'Prius',purpose:'<img src=x onerror=alert(1)>',route:'Wall to Freehold',miles:100}]}};
 f.listeners['business-state']({detail:{status:'ready',data,month:'2026-12'}});
 const html=f.get('content').innerHTML;assert.match(html,/businessMileageForm/);assert.match(html,/100 mi/);assert.match(html,/\$76\.00/);assert.match(html,/\$15\.00/);assert.match(html,/data-mileage-export/);assert.ok(!html.includes('<img'));
 f.listeners['business-state']({detail:{status:'signedOut',data:null}});assert.ok(!f.get('content').innerHTML.includes('Wall to Freehold'));
});
test('Gridwise UI locally previews a report and emits only reviewed normalized records after explicit import',async()=>{
 const f=fixture();f.location.hash='#mileage';f.listeners.hashchange();
 const data={month:'2026-12',asOf:'2026-12-17T00:00:00Z',complete:true,accounts:[],transactions:[],report:{expenses:[]},mileage:{year:'2026',revision:4,summary:{year:{miles:0,estimateCents:0,cashCents:0,trips:0},month:{miles:0,trips:0}},records:[]}};
 f.listeners['business-state']({detail:{status:'ready',data,month:'2026-12'}});
 const click=s=>f.listeners.click({target:{closest:q=>q===s?{}:null}});
 await click('[data-gridwise-toggle]');
 assert.match(f.get('content').innerHTML,/gridwiseFile/);
 const csv='Date,Business Miles,Purpose,Shift ID\n2026-01-01,42,DoorDash,1\n2026-01-02,15,Personal,2';
 await f.listeners.change({target:{id:'gridwiseFile',files:[{name:'Gridwise.csv',size:csv.length,text:async()=>csv}]}});
 assert.match(f.get('content').innerHTML,/Gridwise.csv/);
 assert.equal(f.events.length,0);
 f.listeners.submit({target:{id:'gridwiseConfig',values:{header:'0',endRow:'3',vehicle:'Prius',date:'0',miles:'1',purpose:'2',reference:'3',end:'-1',route:'-1'}},preventDefault(){}});
 assert.match(f.get('content').innerHTML,/Review before saving/);assert.match(f.get('content').innerHTML,/42 mi/);assert.match(f.get('content').innerHTML,/Import 1 records/);
 assert.equal(f.events.length,0);
 await click('[data-gridwise-commit]');
 assert.equal(f.events[0].type,'business-gridwise-import');assert.equal(f.events[0].detail.revision,4);assert.equal(f.events[0].detail.records.length,1);assert.equal(f.events[0].detail.records[0].miles,42);
 f.listeners['business-state']({detail:{status:'signedOut',data:null}});assert.doesNotMatch(f.get('content').innerHTML,/Gridwise.csv/);
});
