'use strict';
const icons = {
 overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 transactions:'<path d="M3 7h18m-5-5 5 5-5 5M21 17H3m5-5-5 5 5 5"/>',
 income:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 expenses:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
 profit:'<path d="M3 3v18h18M7 15l4-5 4 3 6-8"/>',
 taxes:'<path d="M3 10l9-7 9 7M4 10h16M6 10v8m4-8v8m4-8v8m4-8v8M3 21h18"/>',
 accounts:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M8 6V3h8v3M3 12h18m-11 0v3h4v-3"/>',
 reserve:'<path d="M12 2l8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-4Z"/><path d="m9 12 2 2 4-4"/>',
 mileage:'<path d="M4 15l2-6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2l2 6M5 15h14a2 2 0 0 1 2 2v3H3v-3a2 2 0 0 1 2-2ZM6 20v2m12-2v2M7 17h2m6 0h2"/>',
 rules:'<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="15" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
 tools:'<path d="M21 11a8 8 0 0 1-8 8H7l-4 3 1-6a8 8 0 0 1-1-5 8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z"/><path d="M8 10h8m-8 4h5"/>',
 more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
 copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>'
};
const icon = id => '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">'+icons[id]+'</svg></span>';
const pages = [
 ['overview','Overview','Business cash flow and operating performance.'],
 ['transactions','Transactions','Review and categorize business banking activity.'],
 ['income','Income sources','Track earnings by platform and client.'],
 ['expenses','Business expenses','Understand your operating costs.'],
 ['profit','Profit & loss','Review business income and expenses.'],
 ['taxes','Tax management','Track tax reserves and estimated payments.'],
 ['accounts','Connected accounts','Manage business-only banking connections.'],
 ['mileage','Mileage','Track work-related trips and vehicle expenses.'],
 ['rules','Transaction rules','Automatically classify recurring activity.'],
 ['tools','Delivery tools','Copy and customize messages for your customers.']
];
const accounts = [['accounts','Operating checking','Business operating account'],['reserve','Tax reserve','Business savings'],['accounts','Delivery payout account','Business earnings']];
const sources = ['DoorDash','Shipt','Lyft','Roadie','Contract labor','Other business income'];
const messages = [
 ['Delivered — simple','Delivered! 🚗✨\nIt was a pleasure shopping for you today. I hope you have a great week!'],
 ['Delivered + favorite','Delivered! 🚗✨\nAdd me as a Favorite Shopper anytime so I can grab your future orders.\nThanks again!'],
 ['On the way','On the way now 🚗\nETA shortly.'],
 ['Delay update','Quick update 🚗\nRunning a few minutes behind but heading your way.\nThank you for your patience.'],
 ['Holidays','Delivered! 🚗✨\nIt was a pleasure shopping for you today. Happy Holidays! 🎄']
];
const $ = id=>document.getElementById(id);
const navLink=(p,active)=>'<a class="nav-btn'+(p[0]===active?' active':'')+'" href="#'+p[0]+'"'+(p[0]===active?' aria-current="page"':'')+'>'+icon(p[0])+'<span>'+p[1]+'</span></a>';
const link=(id,label)=>'<a class="textlink" href="#'+id+'">'+label+' →</a>';
const card=(title,id,label,body)=>'<section class="card"><div class="section-head"><h2>'+title+'</h2>'+(id?link(id,label):'')+'</div>'+body+'</section>';
const metric=(title,id,note,primary=false)=>'<section class="card metric'+(primary?' primary':'')+'"><div class="metric-head">'+title+icon(id)+'</div><div class="amount">—</div><p>'+note+'</p></section>';
const empty=(id,title,description)=>'<div class="empty">'+icon(id)+'<h3>'+title+'</h3><p>'+description+'</p></div>';
const accountRows=()=>accounts.map(([i,name,desc])=>'<div class="account">'+icon(i)+'<div><h3>'+name+'</h3><small>'+desc+' · Not connected in this preview</small></div><strong>—</strong></div>').join('');
const tools=()=>'<div class="quick-tools">'+[['tools','Delivery messages','Copy customer updates'],['rules','Transaction rules','Automate categorization'],['taxes','Tax reserve','Track set-aside funds']].map(([id,name,desc])=>'<a class="tool" href="#'+id+'"><span class="tool-icon">'+icon(id)+'</span><span><span class="tool-name">'+name+'</span><small>'+desc+'</small></span><span class="arrow">›</span></a>').join('')+'</div>';
const metrics=()=>'<div class="stats">'+metric('Available business cash','accounts','Business accounts only',true)+metric('Business income','income','Posted earnings')+metric('Operating expenses','expenses','Classified expenses')+metric('Operating result','profit','Before taxes and owner draws')+'</div>';
const overview=()=>metrics()+'<div class="layout">'+card('Business accounts','accounts','Manage',accountRows())+card('Recent activity','transactions','Review',empty('transactions','No transactions loaded','Your business transactions will appear here after secure banking is enabled.'))+'</div><div class="layout">'+card('Income by source','income','View sources',empty('income','No income data','Earnings will be grouped by delivery platform or client.'))+card('Tax reserve','taxes','Manage taxes',empty('reserve','No tax data','Reserve balances and payments will appear once connected.'))+'</div>'+card('Quick tools',null,null,tools());
const table=(headers,body)=>'<table class="table"><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
const skeletonTable=(label)=>table([label,'Amount'],sources.map(name=>'<tr><td>'+name+'</td><td>—</td></tr>').join(''));
const pending=(id,title,desc)=>card(title,null,null,empty(id,'Coming after secure integration',desc));
const pagesHTML={
 overview,
 transactions:()=>pending('transactions','Business transactions','We will reuse the existing transaction review and classification system, excluding personal and unassigned accounts.'),
 income:()=>card('Income sources',null,null,skeletonTable('Source')),
 expenses:()=>card('Expense categories',null,null,table(['Category','Amount'],['Fuel','Vehicle maintenance','Insurance','Tolls & parking','Subscriptions','Other business expenses'].map(x=>'<tr><td>'+x+'</td><td>—</td></tr>').join(''))),
 profit:()=>metrics()+card('Profit & loss',null,null,empty('profit','No financial data','A business-only report will exclude internal transfers and show owner draws separately.')),
 taxes:()=>'<div class="stats">'+metric('Tax reserve balance','reserve','Not connected')+metric('Estimated tax payments','taxes','Not connected')+metric('Tax set-asides','income','Not connected')+'</div>'+pending('taxes','Tax activity','This view will show confirmed transfers into your reserve and payment records, without generating tax estimates from incomplete data.'),
 accounts:()=>card('Business accounts',null,null,accountRows())+pending('accounts','Bank connection','Existing Plaid connections will be reused after business-account authorization is configured. No duplicate linking required for accounts already connected.'),
 mileage:()=>pending('mileage','Mileage tracker','Trip logging and mileage reports will be added in a later phase.'),
 rules:()=>pending('rules','Transaction rules','Existing classification rules will be reused for eligible business transactions.'),
 tools:()=>'<div class="message-grid">'+messages.map(([label],i)=>'<section class="card message-card"><h2>'+label+'</h2><textarea id="message-'+i+'" aria-label="'+label+' message"></textarea><button class="copy" data-copy="'+i+'">'+icon('copy')+' Copy message</button><div class="status" id="status-'+i+'" role="status"></div></section>').join('')+'</div>'
};
let current;
function render(){
 const requested=location.hash.slice(1);
 const page=pages.find(p=>p[0]===requested)||pages[0];
 current=page[0];
 $('title').textContent=page[1];$('subtitle').textContent=page[2];
 $('nav').innerHTML='<div class="group-title">Workspace</div>'+pages.slice(0,7).map(p=>navLink(p,current)).join('')+'<div class="group-title">Operations</div>'+pages.slice(7).map(p=>navLink(p,current)).join('');
 const mobileIds=['overview','transactions','profit','tools'];
 const mobileNames={overview:'Home',transactions:'Activity',profit:'P&L',tools:'Messages'};
 $('mobileNav').innerHTML=mobileIds.map(id=>navLink([id,mobileNames[id]],current)).join('')+'<button class="nav-btn'+(!mobileIds.includes(current)?' active':'')+'" id="openMore">'+icon('more')+'<span>More</span></button>';
 $('moreList').innerHTML=pages.filter(p=>!mobileIds.includes(p[0])).map(p=>navLink(p,current)).join('')+'<a class="nav-btn" href="https://alexworkspace.vercel.app/">← Alex Workspace</a>';
 $('content').innerHTML=pagesHTML[current]();
 if(current==='tools')messages.forEach((m,i)=>{$('message-'+i).value=m[1]});
 if($('moreDialog').open)$('moreDialog').close();
 window.scrollTo(0,0);
}
$('closeMore').addEventListener('click',()=>$('moreDialog').close());
document.addEventListener('click',async e=>{
 if(e.target.closest('#openMore')){$('moreDialog').showModal();return}
 const btn=e.target.closest('[data-copy]');if(!btn)return;
 const i=Number(btn.dataset.copy),field=$('message-'+i),status=$('status-'+i);
 try{await navigator.clipboard.writeText(field.value);status.textContent='Copied — ready to paste.';}
 catch{field.focus();field.select();status.textContent='Select and copy the message manually.';}
});
window.addEventListener('hashchange',render);render();
