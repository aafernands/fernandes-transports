const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../business/dashboard.js'),'utf8');
function fixture(){
 const elements=new Map(),listeners={};let clipboard='';
 const get=id=>{if(!elements.has(id))elements.set(id,{innerHTML:'',textContent:'',value:'',open:false,addEventListener(){},close(){this.open=false},showModal(){this.open=true},focus(){},select(){}});return elements.get(id)};
 const window={scrollTo(){},addEventListener(k,v){listeners[k]=v}};
 const location={hash:''};
 const document={getElementById:get,addEventListener(k,v){listeners[k]=v}};
 vm.runInNewContext(code,{location,window,document,navigator:{clipboard:{async writeText(s){clipboard=s}}}});
 return {get,listeners,location,clipboard:()=>clipboard};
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
