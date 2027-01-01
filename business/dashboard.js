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
icons['tax-estimator']=icons.taxes;
const icon = id => '<span class="ico" aria-hidden="true"><svg viewBox="0 0 24 24">'+icons[id]+'</svg></span>';
const pages = [
 ['overview','Overview','Business cash flow and operating performance.'],
 ['transactions','Transactions','Review and categorize business banking activity.'],
 ['income','Income sources','Track earnings by platform and client.'],
 ['expenses','Business expenses','Understand your operating costs.'],
 ['profit','Profit & loss','Review business income and expenses.'],
 ['taxes','Tax management','Track tax reserves and estimated payments.'],
 ['accounts','Connected accounts','Manage business-only banking connections.'],
 ['tax-estimator','2026 tax estimator','Compare vehicle deductions and estimate federal and New Jersey taxes.'],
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
const navLink=(p,active)=>'<a class="nav-btn'+(p[0]===active?' active':'')+'" href="#'+p[0]+'"'+(p[0]===active?' aria-current="page"':'')+'>'+icon(p[0])+'<span>'+p[1]+'</span>'+(p[0]==='transactions'&&notificationCount()?'<span class="nav-badge" aria-label="'+notificationCount()+' transactions to review">'+(notificationCount()>99?'99+':notificationCount())+'</span>':'')+'</a>';
const link=(id,label)=>'<a class="textlink" href="#'+id+'">'+label+' →</a>';
const card=(title,id,label,body)=>'<section class="card"><div class="section-head"><h2>'+title+'</h2>'+(id?link(id,label):'')+'</div>'+body+'</section>';
const metric=(title,id,note,primary=false)=>'<section class="card metric'+(primary?' primary':'')+'"><div class="metric-head">'+title+icon(id)+'</div><div class="amount">—</div><p>'+note+'</p></section>';
const empty=(id,title,description)=>'<div class="empty">'+icon(id)+'<h3>'+title+'</h3><p>'+description+'</p></div>';
const accountRows=()=>accounts.map(([i,name,desc])=>'<div class="account">'+icon(i)+'<div><h3>'+name+'</h3><small>'+desc+' · Not connected in this preview</small></div><strong>—</strong></div>').join('');
const tools=()=>'<div class="quick-tools">'+[['tools','Delivery messages','Copy customer updates'],['rules','Transaction rules','Automate categorization'],['taxes','Tax reserve','Track set-aside funds'],['mileage','Mileage log','Record business trips']].map(([id,name,desc])=>'<a class="tool" href="#'+id+'"><span class="tool-icon">'+icon(id)+'</span><span><span class="tool-name">'+name+'</span><small>'+desc+'</small></span><span class="arrow">›</span></a>').join('')+'</div>';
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
 'tax-estimator':()=>card('2026 tax estimator',null,null,empty('taxes',authStatus==='signedOut'?'Sign in to estimate taxes':'Loading 2026 records','The estimator uses the annual business P&L and mileage log.')),
 accounts:()=>card('Business accounts',null,null,accountRows())+pending('accounts','Bank connection','Existing Plaid connections will be reused after business-account authorization is configured. No duplicate linking required for accounts already connected.'),
 mileage:()=>card('Mileage tracker',null,null,empty('mileage',authStatus==='signedOut'?'Sign in to log business mileage':authStatus==='error'?'Mileage connection unavailable':'Loading mileage records',authStatus==='error'?'Retry to retrieve your saved mileage.':'Your trips and vehicle costs are stored securely in your workspace.')),
 rules:()=>pending('rules','Transaction rules','Existing classification rules will be reused for eligible business transactions.'),
 tools:()=>'<div class="message-grid">'+messages.map(([label],i)=>'<section class="card message-card"><h2>'+label+'</h2><textarea id="message-'+i+'" aria-label="'+label+' message"></textarea><button class="copy" data-copy="'+i+'">'+icon('copy')+' Copy message</button><div class="status" id="status-'+i+'" role="status"></div></section>').join('')+'</div>'
};
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=c=>Number.isFinite(c)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100):'—';
let reportPeriod='year';
let live=null,authStatus='loading',authMessage='',selectedMonth='',txFilter='all',txLimit=40,taxDraft=null;
function notificationCount(){return (live?.transactions||[]).filter(r=>!r.pending&&(r.unread||r.kind==='review')).length;}
const liveMetric=(title,id,value,note,primary=false)=>metric(title,id,note,primary).replace('class="amount">—','class="amount">'+money(value));
const liveMetrics=()=>{const r=live.report, show=live.complete;return '<div class="stats">'+liveMetric('Available business cash','accounts',live.cashTotal,'Available balances',true)+liveMetric('Business income','income',show?r.revenue:null,'Classified posted income')+liveMetric('Operating expenses','expenses',show?r.operating:null,'Classified business outflows')+liveMetric('Operating result','profit',show?r.result:null,'Before taxes and owner draws')+'</div>';};
const actualAccounts=()=>live.accounts.length?live.accounts.map(a=>'<div class="account">'+icon(a.role==='tax'?'reserve':'accounts')+'<div><h3>'+escapeHTML(a.name)+'</h3><small>'+escapeHTML(a.institution)+' · '+(a.role==='tax'?'Tax reserve':'Business')+'</small></div><strong>'+escapeHTML(a.currency==='USD'&&a.cash?money(a.available===null?null:Math.round(a.available*100)):'—')+'</strong></div>').join(''):empty('accounts','No explicitly assigned business accounts','In Fernandes Finances, assign Operating / business checking or Tax reserve to the relevant accounts, then reload here.');
const breakdown=rows=>rows.length?table(['Category','Amount'],rows.map(r=>'<tr><td>'+escapeHTML(r.label)+'</td><td>'+money(r.cents)+'</td></tr>').join('')):empty('transactions','No classified activity','No matching posted activity in the saved snapshot.');
const reviewControls=r=>{
 if(!r.reviewKey||r.pending)return '';
 const disabled=authStatus==='working'?' disabled':'';
 return '<form class="review-form" data-business-review="'+escapeHTML(r.reviewKey)+'"><select name="category" aria-label="Category for '+escapeHTML(r.name)+'"'+disabled+'><option value="">Automatic ('+escapeHTML(r.category)+')</option>'+r.choices.map(c=>'<option value="'+escapeHTML(c.id)+'"'+(r.selectedCategory===c.id?' selected':'')+'>'+escapeHTML(c.label)+'</option>').join('')+'</select><button class="review-save" type="submit"'+disabled+'>Save</button>'+(r.unread?'<button class="review-seen" type="button" data-auth="seen" data-review-key="'+escapeHTML(r.reviewKey)+'"'+disabled+'>Mark seen</button>':'')+'</form>';
};
const transactionRows=(limit,editable=false,rows=live.transactions)=>rows.length?'<div class="transaction-list">'+rows.slice(0,limit).map(r=>'<div class="transaction-entry"><div class="transaction-row"><div><strong>'+escapeHTML(r.name)+'</strong><small>'+escapeHTML(r.date)+' · '+escapeHTML(r.account)+'</small><small>'+escapeHTML(r.category)+(r.pending?' · Pending':r.unread?' · New':'')+'</small></div><strong class="'+(r.amountCents>=0?'positive':'')+'">'+money(r.amountCents)+'</strong></div>'+(editable?reviewControls(r):'')+'</div>').join('')+'</div>':empty('transactions','No matching transactions','Try another filter or sync your business banks.');
function transactionInbox(){
 const rows=live.transactions,newCount=rows.filter(r=>!r.pending&&r.unread).length,reviewCount=rows.filter(r=>!r.pending&&r.kind==='review').length,pendingCount=rows.filter(r=>r.pending).length;
 const filters=[['all','All',rows.length],['new','New',newCount],['review','Needs review',reviewCount],['pending','Pending',pendingCount]];
 const filtered=rows.filter(r=>txFilter==='all'||(txFilter==='pending'?r.pending:!r.pending&&(txFilter==='new'?r.unread:r.kind==='review')));
 return '<div class="tx-filters" aria-label="Transaction filters">'+filters.map(([id,label,n])=>'<button type="button" data-tx-filter="'+id+'" class="'+(txFilter===id?'selected':'')+'" aria-pressed="'+(txFilter===id)+'">'+label+' <span>'+n+'</span></button>').join('')+'</div>'+transactionRows(txLimit,true,filtered)+'<div class="tx-footer"><p>Showing '+Math.min(txLimit,filtered.length)+' of '+filtered.length+' business transactions this month. Pending activity cannot be edited.</p>'+(filtered.length>txLimit?'<button class="review-save" data-tx-more>Show more</button>':'')+'</div>';
}
const financeLink='<a class="textlink" href="https://fernandes-finances.vercel.app/finance.html#banks">Manage account assignments in Fernandes Finances →</a>';
function taxWorkspace(){
 const t=live.taxWorkspace;
 if(!t)return card('Tax reserve',null,null,empty('taxes','Tax planning is not available','Reload to retrieve the updated business tax plan.'));
 const s=t.settings,working=authStatus==='working',disabled=working?' disabled':'';
 const draft=taxDraft?.revision===s.revision?taxDraft:null;
 const value=name=>escapeHTML(draft?.[name]??s[name]??'');
 const input=(name,label,type,attrs='')=>'<label class="tax-field"><span>'+label+'</span><input name="'+name+'" type="'+type+'" value="'+value(name)+'" '+attrs+disabled+'></label>';
 const form='<form data-dirty="'+!!draft+'" id="businessTaxForm" data-revision="'+s.revision+'"><div class="tax-fields">'+input('targetAmount','Reserve target ($)','number','min="0" max="999999999" step="0.01" placeholder="Enter amount"')+input('targetDate','Target date','date')+input('weeklyIncome','Expected weekly income ($)','number','min="0" max="999999999" step="0.01" placeholder="Enter amount"')+input('reserveRate','Reserve contribution (%)','number','min="0" max="100" step="0.01" required')+'</div><p>Shared with <a href="https://fernandes-finances.vercel.app/finance.html#taxTracker">Fernandes Finances</a>. Saved edits appear in either app. This cash-savings plan is not a tax liability estimate.</p><button type="submit" class="review-save"'+disabled+'>Save reserve plan</button></form>';
 const goal=Number.isFinite(s.targetAmount)?Math.round(s.targetAmount*100):null;
 const pct=goal>0&&Number.isFinite(t.reserveTotal)?Math.max(0,Math.min(100,100*t.reserveTotal/goal)):null;
 const progress='<div class="reserve-progress"><div><span>Available reserve</span><strong>'+money(t.reserveTotal)+'</strong></div><div><span>Target</span><strong>'+money(goal)+'</strong></div></div>'+(pct===null?'':'<div class="reserve-track" role="progressbar" aria-label="Reserve progress" aria-valuenow="'+Math.round(pct)+'" aria-valuemin="0" aria-valuemax="100"><span style="width:'+pct+'%"></span></div><p>'+Math.round(pct)+'% of your target funded</p>')+'<div class="tax-plan-summary"><div><span>Remaining to save</span><strong>'+money(t.gap)+'</strong></div><div><span>Required weekly saving</span><strong>'+money(t.weeklyRequired)+'</strong></div><div><span>Planned weekly contribution</span><strong>'+money(t.contribution)+'</strong></div></div>'+(t.days!==null&&t.days<0?'<p class="tax-warning">Your selected target date has passed. Update it to plan future contributions.</p>':t.weeklyRequired!==null&&t.contribution!==null&&t.contribution<t.weeklyRequired?'<p class="tax-warning">Your planned weekly contribution is '+money(t.weeklyRequired-t.contribution)+' below the weekly amount needed for this target.</p>':'');
 const schedule=t.schedule?.length?'<details class="tax-schedule"><summary>Weekly savings schedule ('+t.schedule.length+' contributions)</summary>'+table(['Date','Save','Remaining'],t.schedule.map(r=>'<tr><td>'+escapeHTML(r.date)+'</td><td>'+money(r.amount)+'</td><td>'+money(r.remaining)+'</td></tr>').join(''))+'</details>':'<p>Choose a target amount and date, with a connected reserve balance, to calculate the schedule.</p>';
 const payments=t.payments.length?'<div class="transaction-list">'+t.payments.map(r=>'<div class="transaction-row"><div><strong>'+escapeHTML(r.type)+'</strong><small>'+escapeHTML(r.date)+' · '+escapeHTML(r.account)+'</small><small>'+ (r.confirmed?'Confirmed estimated payment · Tax year '+escapeHTML(r.taxYear):'Not matched to estimated payment evidence')+'</small></div><strong>'+money(r.amountCents)+'</strong></div>').join('')+'</div>':empty('taxes','No tax withdrawals in available history','Sync your business banks to check for new activity.');
 return '<div class="stats">'+liveMetric('Tax reserve balance','reserve',live.reserveTotal,'Available business reserve',true)+liveMetric('Classified tax payments','taxes',live.complete?live.report.tax:null,'Posted in selected month')+liveMetric('Transfers into reserve','income',live.complete?live.report.reserveIn:null,'Selected month')+liveMetric('Transfers out of reserve','expenses',live.complete?live.report.reserveOut:null,'Selected month')+'</div><div class="layout">'+card('Reserve savings plan',null,null,form)+card('Target progress',null,null,progress)+'</div><div class="full">'+card('Weekly schedule',null,null,schedule)+'</div><div class="full">'+card('Business tax payment activity · '+escapeHTML(t.year),null,null,'<div class="tax-plan-summary"><div><span>Observed withdrawals</span><strong>'+money(t.observedTotal)+'</strong></div><div><span>Matched estimated evidence</span><strong>'+money(t.confirmedTotal)+'</strong></div></div><p>Available bank history only, not a full-year tax total. Reserve transfers are not tax payments. Existing confirmed estimates are matched without adding them again.</p>'+payments+'<a class="textlink" href="https://fernandes-finances.vercel.app/finance.html#taxTracker">Review payment allocation in Fernandes Finances →</a>')+'</div>';
}
let mileageDraft=null,mileageType='trip',mileageLimit=30;
let gridwiseFile=null,gridwiseConfig=null,gridwisePreview=null,gridwiseError='',gridwiseOpen=false,gridwiseEpoch=0,gridwiseShowAll=false;
let statementOpen=false,statementQueue=[],statementError='',statementBusy=false,statementSeq=0;
function clearStatements(){statementOpen=false;statementQueue=[];statementError='';statementBusy=false;statementSeq++;}
function statementAccounts(){return (live?.accounts||[]).filter(a=>a&&a.accountKey&&a.currency==='USD');}
function matchAccountKeyByLast4(last4){
 const accts=statementAccounts();
 if(last4){const exact=accts.find(a=>a.last4&&a.last4===last4);if(exact)return exact.accountKey;}
 return accts.length===1?accts[0].accountKey:'';
}
function requestStatementPreview(item){
 if(!item||!item.accountKey||!item.parsed?.rows?.length)return;
 item.previewStatus='loading';item.previewError='';item.duplicates=null;item.duplicateCounts=null;
 window.dispatchEvent(new CustomEvent('business-statement-preview',{detail:{id:item.id,payload:{
  accountKey:item.accountKey,
  fileHash:item.parsed.fileHash,
  fileName:item.parsed.fileName,
  bankFormat:item.parsed.bankFormat,
  statementPeriod:item.parsed.statementPeriod,
  openingBalanceCents:item.parsed.reconciliation?.openingBalanceCents??null,
  closingBalanceCents:item.parsed.reconciliation?.closingBalanceCents??null,
  reconciled:item.parsed.reconciliation?.reconciled??null,
  rows:item.parsed.rows,
 }}}));
}
function formatBankName(fmt){return fmt==='bofa'?'Bank of America':fmt==='capital-one'?'Capital One':'Generic bank';}
function statementUploadPanel(){
 const accts=statementAccounts();
 const acctOptions=key=>'<option value="">Choose business account…</option>'+accts.map(a=>'<option value="'+escapeHTML(a.accountKey)+'"'+(a.accountKey===key?' selected':'')+'>'+escapeHTML(a.name)+(a.last4?' (••'+escapeHTML(a.last4)+')':'')+(a.institution?' — '+escapeHTML(a.institution):'')+'</option>').join('');
 const cards=statementQueue.map(item=>{
  const p=item.parsed,r=p.reconciliation,t=p.totals;
  const dups=item.duplicates||[];
  const selectedCount=item.selected.filter(Boolean).length;
  const reconBadge=r.hasBalances
   ?(r.reconciled
     ?'<span class="statement-badge ok">Reconciled (Opening + Net = Closing)</span>'
     :'<span class="statement-badge warn">Reconciliation mismatch: difference of '+money(r.differenceCents)+'</span>')
   :'<span class="statement-badge muted">Balances not found on PDF — verify totals manually</span>';
  const dupNote=item.previewStatus==='loading'?'<p class="statement-note">Checking against existing Plaid &amp; imported transactions…</p>'
   :item.previewError?'<p class="tax-warning">'+escapeHTML(item.previewError)+'</p>'
   :item.duplicateCounts?'<p class="statement-note">Duplicate check: '+item.duplicateCounts.newRows+' new'+(item.duplicateCounts.plaidDuplicates?', '+item.duplicateCounts.plaidDuplicates+' already in Plaid (auto-deselected)':'')+(item.duplicateCounts.statementDuplicates?', '+item.duplicateCounts.statementDuplicates+' already imported (auto-deselected)':'')+'.</p>':'';
  const maxShow=item.showAll?p.rows.length:Math.min(p.rows.length,25);
  const rowsHtml=p.rows.slice(0,maxShow).map((row,idx)=>{
   const dup=dups[idx]||null;
   const checked=item.selected[idx]?' checked':'';
   const badge=dup==='plaid'?'<span class="statement-badge dup">In Plaid</span>':dup==='statement'?'<span class="statement-badge dup">Already imported</span>':'<span class="statement-badge ok">New</span>';
   return '<tr class="'+(dup?'statement-row-dup':'')+'"><td><input type="checkbox" data-stmt-row="'+item.id+'" data-stmt-idx="'+idx+'" aria-label="Include transaction '+escapeHTML(row.description)+'"'+checked+'></td><td>'+escapeHTML(row.authorizedDate||row.date)+'</td><td>'+escapeHTML(row.description)+(row.authorizedDate&&row.authorizedDate!==row.date?'<small>Posted '+escapeHTML(row.date)+'</small>':'')+'</td><td class="num '+(row.amountCents>=0?'pos':'neg')+'">'+money(row.amountCents)+'</td><td>'+badge+'</td></tr>';
  }).join('');
  return '<div class="statement-card" data-stmt-card="'+item.id+'"><div class="statement-head"><div><strong>'+escapeHTML(p.fileName)+'</strong><small>'+escapeHTML(formatBankName(p.bankFormat))+' · '+escapeHTML(p.statementPeriod.start)+' to '+escapeHTML(p.statementPeriod.end)+(p.accountLast4?' · Detected ••'+escapeHTML(p.accountLast4):'')+'</small></div><button type="button" class="auth-button" data-stmt-dismiss="'+item.id+'">Discard</button></div>'
   +'<label class="statement-acct-label">Business / tax account<select data-stmt-account="'+item.id+'">'+acctOptions(item.accountKey)+'</select></label>'
   +'<div class="statement-recon">'+reconBadge+'<div class="statement-totals"><span>Deposits: <strong>'+money(t.depositsCents)+'</strong></span><span>Withdrawals: <strong>'+money(t.withdrawalsCents)+'</strong></span><span>Net: <strong>'+money(t.netActivityCents)+'</strong></span>'+(r.hasBalances?'<span>Opening: <strong>'+money(r.openingBalanceCents)+'</strong></span><span>Closing: <strong>'+money(r.closingBalanceCents)+'</strong></span>':'')+'</div></div>'
   +dupNote
   +'<div class="statement-select-bar"><button type="button" class="textlink" data-stmt-all="'+item.id+'">Select all new</button><button type="button" class="textlink" data-stmt-none="'+item.id+'">Deselect all</button><span>'+selectedCount+' of '+p.rows.length+' selected</span></div>'
   +'<div class="table-wrap"><table class="statement-table"><thead><tr><th></th><th>Date</th><th>Description</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>'+rowsHtml+'</tbody></table></div>'
   +(p.rows.length>maxShow?'<p><button type="button" class="textlink" data-stmt-more="'+item.id+'">Show all '+p.rows.length+' rows</button></p>':'')
   +'<div class="report-actions"><button type="button" class="auth-button primary" data-stmt-commit="'+item.id+'"'+(!item.accountKey||!selectedCount||authStatus==='working'?' disabled':'')+'>Confirm &amp; import '+selectedCount+' transaction'+(selectedCount===1?'':'s')+'</button></div></div>';
 }).join('');
 return '<section class="card statement-panel"><div class="section-head"><h2>Upload bank statements (PDF)</h2><button type="button" class="auth-button" data-stmt-toggle>Close</button></div>'
  +'<p>Fill missing 2026 months by uploading digital PDF statements (Bank of America, Capital One, or other US banks). PDFs are read privately in your browser (max 10 MB each); nothing is saved until you review and confirm. Overlapping Plaid transactions are automatically skipped so nothing is counted twice.</p>'
  +(accts.length?'<div class="statement-picker"><label class="auth-button" for="statementFiles">'+(statementBusy?'Reading PDF…':'Choose PDF statement(s)')+'</label><input id="statementFiles" type="file" accept="application/pdf,.pdf" multiple hidden></div>':'<p class="tax-warning">No assigned USD business or tax accounts found. Assign your business accounts in Fernandes Finances first.</p>')
  +(statementError?'<p class="tax-warning" role="alert">'+escapeHTML(statementError)+'</p>':'')
  +cards+'</section>';
}
function importedStatementsCard(){
 const list=live?.statementImports||[];
 if(!list.length)return '';
 const rows=list.map(imp=>'<tr><td>'+escapeHTML(imp.accountName)+'<small>'+escapeHTML(imp.institution)+'</small></td><td>'+escapeHTML(imp.periodStart)+' – '+escapeHTML(imp.periodEnd)+'</td><td>'+imp.rowCount+' rows<small>'+escapeHTML(formatBankName(imp.bankFormat))+(imp.reconciled===true?' · Reconciled':imp.reconciled===false?' · Check balance':'')+'</small></td><td>'+(imp.statementKey?'<button type="button" class="auth-button" data-stmt-remove="'+escapeHTML(imp.statementKey)+'" data-stmt-label="'+escapeHTML(imp.accountName+' ('+imp.periodStart+' – '+imp.periodEnd+')')+'"'+(authStatus==='working'?' disabled':'')+'>Remove import</button>':'')+'</td></tr>').join('');
 return card('Imported bank statements',null,null,'<p>Saved statement imports fill missing bank history across both Fernandes Transports and Fernandes Finances. Removing an import deletes only that statement’s rows and keeps all Plaid data intact.</p>'+table(['Account','Statement period','Details','Action'],rows));
}
function clearGridwise(){gridwiseEpoch++;gridwiseFile=null;gridwiseConfig=null;gridwisePreview=null;gridwiseError='';gridwiseOpen=false;gridwiseShowAll=false;}
function gridwisePanel(m,working){
 const disabled=working?' disabled':'',file=gridwiseFile,config=gridwiseConfig,p=gridwisePreview;
 let body='<p>In Gridwise, open Earnings → Export Tax Reports → CSV, choose your date range and send the report. Save the CSV from the email. <a href="https://help.gridwise.io/hc/en-us/articles/1500001430821-Exporting-Tax-Reports" target="_blank" rel="noopener">Gridwise export instructions</a>.</p><p>Import the selected year ('+escapeHTML(m.year)+') only. The file stays in your browser. Only the normalized mileage records you confirm are sent to your secure workspace.</p><label class="tax-field gridwise-file"><span>Gridwise CSV report</span><input type="file" id="gridwiseFile" accept=".csv,text/csv"'+disabled+'></label>';
 if(file&&config){
  const headers=file.rows[config.header],options=(key,required=false)=>'<select name="'+key+'" data-gridwise-map="'+key+'"'+disabled+'><option value="-1">'+(required?'Choose column':'Not included')+'</option>'+headers.map((h,i)=>'<option value="'+i+'"'+(config.map[key]===i?' selected':'')+'>'+escapeHTML(h||'Column '+(i+1))+'</option>').join('')+'</select>';
  const field=(key,label,required=false)=>'<label class="tax-field"><span>'+label+'</span>'+options(key,required)+'</label>';
  body+='<p class="gridwise-filename"><strong>'+escapeHTML(file.name)+'</strong> · '+file.rows.length+' nonempty rows</p><form id="gridwiseConfig"><div class="tax-fields"><label class="tax-field"><span>Header row</span><select name="header"'+disabled+'>'+GridwiseImport.headerOptions(file.rows).map(({row:r,i})=>'<option value="'+i+'"'+(i===config.header?' selected':'')+'>Row '+(i+1)+' · '+escapeHTML(r.join(' | ').slice(0,110))+'</option>').join('')+'</select></label><label class="tax-field"><span>Last data row (nonempty rows)</span><input name="endRow" type="number" min="'+(config.header+2)+'" max="'+file.rows.length+'" value="'+config.endRow+'" required'+disabled+'></label><label class="tax-field"><span>Vehicle for this import</span><input name="vehicle" placeholder="e.g. Toyota Prius" maxlength="80" value="'+escapeHTML(config.vehicle)+'" required'+disabled+'></label>'+field('date','Trip / shift date',true)+field('miles','Mileage (miles, not km)',true)+field('purpose','Purpose / service')+field('reference','Unique trip ID or start time')+field('end','End time (optional)')+field('route','Route / note (optional)')+'</div><label class="gridwise-check"><input type="checkbox" name="businessOnly"'+(config.businessOnly?' checked':'')+disabled+'> I confirm this report contains only business mileage. Leave unchecked if business and personal miles are mixed.</label><p>Prefer mapping a business-mileage column or a purpose column. Personal and clearly nonbusiness rows are always excluded. Missing route details are labeled, not invented. Select a unique trip ID or start/end times to distinguish multiple shifts on one date.</p><button class="review-save" type="submit"'+disabled+'>Preview import</button></form>';
 }
 if(gridwiseError)body+='<p class="tax-warning" role="alert">'+escapeHTML(gridwiseError)+'</p>';
 if(p){
  const c=p.counts;
  body+='<div class="gridwise-preview"><h3>Review before saving</h3><div class="tax-plan-summary"><div><span>Ready to import</span><strong>'+p.records.length+'</strong></div><div><span>Business miles</span><strong>'+miles(p.totalMiles)+'</strong></div><div><span>Already saved / repeated</span><strong>'+c.duplicate+'</strong></div><div><span>Potential overlap</span><strong>'+c.overlap+'</strong></div></div><p>Skipped: '+c.personal+' personal/nonbusiness · '+c.unknown+' unknown purpose · '+c.otherYear+' outside selected year · '+c.invalid+' invalid or summary rows. Existing entries on the same day without distinct IDs or times are skipped conservatively.</p>'+p.records.slice(0,gridwiseShowAll?p.records.length:20).map(r=>'<div class="transaction-row"><div><strong>'+escapeHTML(r.date)+' · '+escapeHTML(r.purpose)+'</strong><small>'+escapeHTML(r.vehicle)+' · '+escapeHTML(r.sourceReference||'No trip ID/time')+'</small></div><strong>'+miles(r.miles)+'</strong></div>').join('')+(p.records.length>20&&!gridwiseShowAll?'<p>Showing first 20 of '+p.records.length+' eligible rows.</p><button class="review-seen" data-gridwise-show-all>Show all records</button>':'')+'<button class="review-save" data-gridwise-commit'+(working||!p.records.length?' disabled':'')+'>Import '+p.records.length+' records</button></div>';
 }
 return '<section class="card gridwise-panel"><div class="section-head"><h2>Import Gridwise mileage</h2><button class="review-seen" data-gridwise-toggle'+disabled+'>'+(gridwiseOpen?'Close':'Import CSV')+'</button></div>'+(gridwiseOpen?body:'<p>Bring your existing Gridwise trip or shift records into the mileage log. Preview before saving and skip duplicate or potentially overlapping entries.</p>')+'</section>';
}
function readGridwiseConfig(form){
 const f=new FormData(form),header=Number(f.get('header')),vehicle=String(f.get('vehicle')||''),businessOnly=f.get('businessOnly')!==null;
 const map=Object.fromEntries(['date','miles','purpose','reference','end','route'].map(k=>[k,Number(f.get(k))]));
 return {header,endRow:Number(f.get('endRow')),vehicle,businessOnly,map};
}

const expenseTypes=['Fuel','Maintenance & repairs','Vehicle insurance','Tolls & parking','Rental','Other vehicle cost'];
const miles=n=>Number.isFinite(n)?new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)+' mi':'—';
function mileageWorkspace(){
 const m=live.mileage,working=authStatus==='working',disabled=working?' disabled':'';
 if(!m)return card('Mileage log',null,null,'<p>'+ (working?'Loading saved mileage records…':'Load your saved mileage records.')+'</p><button class="review-save" data-auth="mileage-read"'+disabled+'>Load mileage</button>');
 const summary=m.summary,year=m.year,month=selectedMonth;
 const draft=mileageDraft?.revision===m.revision?mileageDraft:null,type=draft?.type||mileageType;
 const date=new Date(),today=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
 const defaultDate=today.startsWith(month)?today:month+'-01';
 const fields=(name,label,inputType,attrs='',fallback='')=>'<label class="tax-field"><span>'+label+'</span><input name="'+name+'" type="'+inputType+'" value="'+escapeHTML(draft?.[name]??fallback)+'" '+attrs+disabled+'></label>';
 const tripFields=fields('route','Start / destination or work route','text','maxlength="160" required placeholder="e.g. Wall to Freehold"')+fields('miles','Business miles','number','min="0.01" max="1500" step="0.01" required inputmode="decimal"');
 const expenseFields='<label class="tax-field"><span>Expense category</span><select name="category" required'+disabled+'>'+expenseTypes.map(t=>'<option'+(draft?.category===t?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'+fields('amount','Cash / unlinked expense ($)','number','min="0.01" max="100000" step="0.01" required inputmode="decimal"');
 const form='<div class="tx-filters"><button type="button" data-mileage-type="trip" class="'+(type==='trip'?'selected':'')+'"'+disabled+'>Business trip</button><button type="button" data-mileage-type="expense" class="'+(type==='expense'?'selected':'')+'"'+disabled+'>Unlinked expense</button></div><form id="businessMileageForm" data-revision="'+m.revision+'" data-type="'+type+'" data-id="'+escapeHTML(draft?.id||'')+'" data-dirty="'+!!draft+'"><div class="tax-fields">'+fields('date','Date','date','required min="'+year+'-01-01" max="'+(year===today.slice(0,4)?today:year+'-12-31')+'"',defaultDate)+fields('vehicle','Vehicle','text','maxlength="80" required placeholder="e.g. Toyota Prius"')+fields('purpose',type==='trip'?'Business purpose / platform':'Vendor / business purpose','text','maxlength="150" required placeholder="e.g. DoorDash deliveries"')+(type==='trip'?tripFields:expenseFields)+'</div>'+(type==='expense'?'<p>Only add costs that are NOT already imported from a connected account. These are separate records, not added to bank P&L.</p>':'<p>Log actual business mileage from your records; exclude personal and commuting miles.</p>')+'<div class="tx-filters"><button class="review-save" type="submit"'+disabled+'>'+(draft?.id?'Save changes':'Add record')+'</button>'+(draft?'<button class="review-seen" type="button" data-mileage-cancel'+disabled+'>Cancel</button>':'')+'</div></form>';
 const records=m.records.filter(r=>r.date.startsWith(month+'-'));
 const row=r=>'<div class="transaction-entry mileage-record"><div class="transaction-row"><div><strong>'+escapeHTML(r.purpose)+'</strong><small>'+escapeHTML(r.date)+' · '+escapeHTML(r.vehicle)+(r.source==='Gridwise'?' · Gridwise':'')+'</small><small>'+escapeHTML(r.type==='trip'?r.route:r.category)+'</small></div><strong>'+ (r.type==='trip'?miles(r.miles):money(Math.round(r.amount*100)))+'</strong></div><div class="tx-filters"><button class="review-seen" data-mileage-edit="'+escapeHTML(r.id)+'"'+disabled+'>Edit</button><button class="review-seen" data-auth="mileage-delete" data-id="'+escapeHTML(r.id)+'" data-revision="'+m.revision+'"'+disabled+'>Delete</button></div></div>';
 const bank=(live.report?.expenses||[]).filter(r=>['Fuel','Transportation','Insurance','Vehicle maintenance','Car insurance','Tolls & parking','Car rental','Vehicle registration'].includes(r.label));
 const bankHtml=bank.length?bank.map(r=>'<div class="transaction-row"><div><strong>'+escapeHTML(r.label)+'</strong></div><strong>'+money(r.cents)+'</strong></div>').join(''):'<p>No classified vehicle-related expenses in available bank history for this month.</p>';
 const metricMiles=(title,v,note)=>metric(title,'mileage',note).replace('class="amount">—','class="amount">'+miles(v));
 return '<div class="stats">'+metricMiles('Business miles this month',summary.month.miles,summary.month.trips+' logged trips')+metricMiles(year+' business miles',summary.year.miles,summary.year.trips+' logged trips')+liveMetric('Estimated mileage deduction','taxes',summary.year.estimateCents,'Standard mileage method · logged miles only')+liveMetric('Unlinked vehicle expenses','expenses',summary.year.cashCents,year+' · separate manual log')+'</div>'+gridwisePanel(m,working)+'<div class="layout">'+card('Log a trip or expense',null,null,form)+card('Vehicle-related bank spending',null,null,'<p>Classified posted spending for '+escapeHTML(month)+'. Transportation and insurance may include non-vehicle costs; review categories before relying on these totals.</p>'+(!live.complete?'<p class="tax-warning">Bank history is incomplete for this month.</p>':'')+bankHtml+'<a class="textlink" href="#transactions">Review transactions →</a>')+'</div>'+card('Saved records · '+escapeHTML(month),null,null,'<div class="tx-footer"><p>'+records.length+' records this month</p><button class="review-seen" data-mileage-export'+disabled+'>Export '+escapeHTML(year)+' CSV</button></div>'+(records.length?records.slice(0,mileageLimit).map(row).join(''):empty('mileage','No records for this month','Add your first business trip or unlinked vehicle expense.'))+(records.length>mileageLimit?'<button class="review-seen" data-mileage-more>Show more</button>':'')+'<p class="tax-warning">Mileage estimate is not a tax return calculation. Do not add fuel, repairs, insurance or other costs covered by the standard mileage method to that estimate. Business parking and tolls may be separately deductible; review with your tax preparer. Eligibility and business-use records must be verified. <a href="https://www.irs.gov/tax-professionals/standard-mileage-rates" target="_blank" rel="noopener">IRS mileage rates</a>.</p>');
}
const personalURL='https://fernandes-finances.vercel.app/finance.html';
const personalLink=(section,label)=>'<a class="textlink" href="'+personalURL+'#'+section+'">'+label+' →</a>';
function earningsCard(){
 const g=live.earningsTarget,d=live.daily;
 const edit=personalLink('earningsTarget','Daily plan');
 if(!g||g.state==='unavailable')return '<section class="card earnings-focus"><div class="section-head"><h2>Today’s work</h2>'+edit+'</div><div class="earnings-hero"><small>Posted business revenue today</small><div class="amount">'+money(d?.postedRevenue)+'</div></div><small>Plan target unavailable · posting dates, not work dates.</small></section>';
 const active=g.state==='active'&&g.scheduledToday;
 const status=g.state==='expired'?'Plan deadline passed':g.state==='upcoming'?'Plan starts later':g.state==='no-workdays'?'No scheduled workdays left':!g.scheduledToday?'Rest day in your plan':g.provisional?'Estimate · check inputs':'Plan estimate';
 const warning=g.historyIncomplete?'Bank history is incomplete.':g.cashUnavailable?'Current cash is not verified.':g.manualCash?'Using your manual cash override.':'';
 const urgent=g.timing?.initialBillGap>0;
 return '<section class="card earnings-focus"><div class="section-head"><h2>Today’s work</h2>'+edit+'</div><div class="earnings-hero"><small>'+(active?'Still to earn today':['expired','no-workdays'].includes(g.state)?'Daily plan':'Next workday target')+'</small><div class="amount">'+money(active?g.remainingToday:g.timing?.suggested??g.requiredPerWorkday)+'</div><small>'+escapeHTML(status)+'</small></div><div class="earnings-posted"><small>Posted income today</small><strong>'+money(g.postedToday)+'</strong></div>'+(warning||urgent?'<p class="earnings-warning" role="status">'+escapeHTML(warning)+(warning&&urgent?' ':'')+(urgent?'Personal payment needs attention. ':' ')+personalLink('earningsForecast','Review plan')+'</p>':'')+'<details class="earnings-explain"><summary>How this works</summary><p>Current requirement from your shared Finances plan. Already posted income is not subtracted again because it is reflected in available cash. Targets change as cash and bills change; deposits must arrive in time. Posting dates, not work dates.</p></details></section>';
}
const allocationLabels={reserve:'New tax reserve',irs:'IRS payment goal',bills:'Bills & living costs',arrears:'Past-due bills',work:'Work & maintenance',other:'Other planned expenses',taxAccrued:'Earlier tax reserve gap',openingGap:'Opening cash shortfall',buffer:'Extra plan buffer'};
function allocationCard(){
 const g=live.earningsTarget,a=g?.allocation;
 if(g?.state!=='active'||!g.scheduledToday||!a||!Number.isSafeInteger(a.total)||a.total<0||a.total!==g.remainingToday||!Array.isArray(a.parts)||a.parts.length>Object.keys(allocationLabels).length)return '';
 const known=a.parts.every(p=>p&&Object.hasOwn(allocationLabels,p.id)&&Number.isSafeInteger(p.amount)&&p.amount>0);
 if(!known||new Set(a.parts.map(p=>p.id)).size!==a.parts.length||a.parts.reduce((sum,p)=>sum+p.amount,0)!==a.total)return '';
 const forecast=personalLink('earningsForecast','Cash flow');
 const date=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)?new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'}):'';
 const reserveNote=!a.reserveActive&&Number.isFinite(a.taxRate)&&date(a.reserveStart)?a.taxRate+'% tax reserve starts '+date(a.reserveStart)+'.':'';
 const warning=Number.isSafeInteger(a.timingGap)&&a.timingGap>0?'<p class="earnings-warning">Cash timing gap at average pace: '+money(a.timingGap)+'. Check payment dates in the forecast.</p>':'';
 const bar=a.total?'<div class="allocation-bar" aria-hidden="true">'+a.parts.map(p=>'<span class="allocation-'+p.id+'" style="width:'+p.amount/a.total*100+'%"></span>').join('')+'</div>':'';
 const rows=a.parts.map(p=>'<div class="allocation-row"><span><i class="allocation-'+p.id+'" aria-hidden="true"></i>'+allocationLabels[p.id]+'</span><strong>'+money(p.amount)+'</strong></div>').join('');
 return '<details class="card daily-allocation" data-earnings-allocation><summary><strong>Where new earnings go</strong><small>'+(g.provisional?'Estimated allocation':'Suggested allocation')+'</small></summary>'+bar+(a.total?rows:'<p>No additional earnings estimated under the saved assumptions.</p>')+'<p>'+escapeHTML(reserveNote)+' No money has been moved.</p>'+warning+forecast+'</details>';
}
const coverageLabel=p=>p.future?'Future':!p.available?'Unavailable':p.coverageSource==='statement'?'Statement import':p.coverageSource==='statement-partial'?'Partial statement':p.complete?'Imported coverage':'Partial history';
function profitReport(){
 const a=live.annual,annual=reportPeriod==='year',period=a?.periods.find(p=>p.month===selectedMonth);
 const available=annual?!!a?.available:period?period.available:live.complete;
 const r=annual?a?.report:live.report,show=n=>available?n:null;
 const controls='<div class="report-controls" role="group" aria-label="Report period">'+[['month','Monthly'],['year','Full year']].map(([id,label])=>'<button type="button" class="auth-button'+(reportPeriod===id?' selected':'')+'" data-profit-period="'+id+'" aria-pressed="'+(reportPeriod===id)+'">'+label+'</button>').join('')+'</div>';
 const title=annual?(a?.year||selectedMonth.slice(0,4)):selectedMonth;
 const notice=annual?(a?.available?'Available activity through '+a.through+' · '+a.periods.filter(p=>p.complete).length+' of '+a.periods.filter(p=>!p.future).length+' elapsed months have imported coverage. Missing months are not zero.':'No available activity for this year.'):(available?(period?.complete||!period&&live.complete?'Imported coverage':'Partial bank history; totals may change.'):'No available business history for this month.');
 const gap=annual&&a&&!a.complete;
 const history=annual?'<div class="report-actions"><button class="auth-button" type="button" data-stmt-toggle>'+(statementOpen?'Hide statement upload':'Upload bank statements')+'</button><button class="auth-button" type="button" data-auth="history-sync"'+(authStatus==='working'?' disabled':'')+'>Recover bank history</button>'+(available?'<button class="auth-button" type="button" data-profit-export>'+(gap?'Export available CSV':'Export CSV')+'</button>':'')+'</div>'+ (gap?'<p class="tax-warning">Incomplete bank history. These are partial totals, not a complete annual P&amp;L. Recovery can retrieve history Plaid still holds; it cannot extend an existing bank connection’s original history window.</p>':'')+(authMessage?'<p role="status">'+escapeHTML(authMessage)+'</p>':''):'';
 const coverage=annual&&a?.coverage?.length?card('Bank history coverage',null,null,'<p>Saved connection-level date ranges. Compare with January 1 and the report end date; confirm against statements. Other connected accounts with unassigned roles or missing history may also prevent complete coverage.</p>'+table(['Business / tax account','History begins','Through'],a.coverage.map(c=>'<tr><td>'+escapeHTML(c.name)+'<small>'+escapeHTML(c.institution)+'</small></td><td>'+escapeHTML(c.from||'Unknown')+(c.statementPeriods?.length?'<small>Statements: '+c.statementPeriods.map(s=>escapeHTML(s.from)+'–'+escapeHTML(s.through)).join(', ')+'</small>':'')+'</td><td>'+escapeHTML(c.through||'Unknown')+'</td></tr>').join(''))+(gap?'<p class="report-note">If recovery still leaves missing months, obtain the missing bank statements. Do not disconnect accounts just to extend history; existing records and matches may be lost.</p>':'')+'<a class="textlink" href="https://fernandes-finances.vercel.app/finance.html#banks">Review connected accounts in Fernandes Finances →</a>'):'';
 const head='<section class="card report-header"><div class="section-head"><h2>Profit &amp; loss · '+escapeHTML(title)+'</h2>'+controls+'</div><p>'+escapeHTML(notice)+'</p>'+history+'</section>';
 const metrics='<div class="stats report-stats">'+liveMetric('Revenue','income',show(r?.revenue),'Classified posted income')+liveMetric('Operating expenses','expenses',show(r?.operating),'Excludes income tax and debt')+liveMetric('Operating result','profit',show(r?.result),'Revenue less operating expenses',true)+'</div>';
 let trend='';
 if(annual&&a){const periods=a.periods.filter(p=>p.available&&!p.future),missing=a.periods.filter(p=>!p.available&&!p.future),max=Math.max(1,...periods.flatMap(p=>[p.revenue,p.operating]));trend=card('Monthly performance',null,null,'<div class="report-legend"><span><i></i>Revenue</span><span><i></i>Expenses</span></div>'+periods.map(p=>'<div class="report-month"><div class="report-month-head"><strong>'+escapeHTML(new Date(p.month+'-01T12:00:00').toLocaleDateString('en-US',{month:'short',year:'numeric'}))+'</strong><small>'+coverageLabel(p)+'</small></div>'+[['revenue',p.revenue],['expenses',p.operating]].map(([kind,n])=>'<div class="report-bar-row"><div class="report-bar '+kind+'"><span style="width:'+Math.max(0,Math.min(100,n/max*100))+'%"></span></div><strong>'+money(n)+'</strong></div>').join('')+'<div class="report-month-result"><span>Operating result</span><strong>'+money(p.result)+'</strong></div></div>').join('')+(missing.length?'<details class="report-missing"><summary>'+missing.length+' unavailable month'+(missing.length===1?'':'s')+'</summary><p>'+missing.map(p=>escapeHTML(p.month)).join(', ')+'</p></details>':'')+(!periods.length?'<p>No months with available activity.</p>':''));}
 const details=available&&r?'<div class="layout">'+card('Revenue by source',null,null,breakdown(r.income))+card('Operating expenses',null,null,breakdown(r.expenses))+'</div>'+card('Excluded activity',null,null,'<details><summary>Owner transfers, taxes, debt and review</summary>'+table(['Type','Amount'],[['Owner transfers out',r.ownerOut],['Owner transfers in',r.ownerIn],['Tax payments',r.tax],['Debt payments',r.debt],['Tax reserve transfers in',r.reserveIn],['Tax reserve transfers out',r.reserveOut],['Other credits',r.credits],['Unclassified inflows',r.reviewIn],['Unclassified outflows',r.reviewOut]].map(([label,n])=>'<tr><td>'+label+'</td><td>'+money(n)+'</td></tr>').join(''))+'</details>'):'';
 const unclassified=available&&r&&r.reviewOut>0?'<p class="report-note unclassified-note"><strong>Unclassified outflows: '+money(r.reviewOut)+'</strong> · withdrawals not yet categorized, so they are not counted in operating expenses. <a class="textlink" href="#transactions">Review them in Activity →</a></p>':'';
 return head+(statementOpen?statementUploadPanel():'')+metrics+unclassified+coverage+importedStatementsCard()+trend+(available&&r?.withheldPayoutFees?'<p class="report-note">Includes '+money(r.withheldPayoutFees)+' in withheld payout fees, counted in both revenue and expenses.</p>':'')+details+'<p class="report-note">Imported bank activity only. Reconcile annual statements and deductions before using this report for tax filing.</p>';
}
function annualCSV(a){
 if(!a?.available||!a.report)return '';
 const amount=n=>Number.isFinite(n)?(n/100).toFixed(2):'',r=a.report;
 const rows=[['Calendar year',a.year],['Through',a.through],['Coverage',a.complete?'Imported coverage through report date; reconcile statements':'Incomplete; missing or partial history'],['Warning','Available classified bank activity only; not a tax-ready statement'],['Account coverage (connection-level)','From','Through'],...(a.coverage||[]).map(c=>[c.name+' · '+c.institution,c.from||'',c.through||'']),[],['Month','Coverage','Revenue','Operating expenses','Operating result'],...a.periods.map(p=>[p.month,coverageLabel(p),amount(p.revenue),amount(p.operating),amount(p.result)]),[],['Revenue',amount(r.revenue)],...r.income.map(x=>[x.label,amount(x.cents)]),['Operating expenses',amount(r.operating)],...r.expenses.map(x=>[x.label,amount(x.cents)]),['Operating result',amount(r.result)],['Withheld fees included in revenue and expenses',amount(r.withheldPayoutFees)],['Owner transfers out',amount(r.ownerOut)],['Owner transfers in',amount(r.ownerIn)],['Tax payments excluded',amount(r.tax)],['Debt payments excluded',amount(r.debt)],['Other credits excluded',amount(r.credits)],['Tax reserve transfers in',amount(r.reserveIn)],['Tax reserve transfers out',amount(r.reserveOut)],['Unclassified inflows',amount(r.reviewIn)],['Unclassified outflows',amount(r.reviewOut)]];
 // User-created source labels can contain formula prefixes; numeric fields are known values.
 return rows.map(row=>row.map((v,i)=>{let s=String(v??'');if(i===0&&/^\s*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n')+'\r\n';
}
const livePages={
 overview:()=>earningsCard()+allocationCard()+'<section class="card business-focus-summary"><div class="section-head"><h2>Business this month</h2><a class="textlink" href="#profit">P&amp;L →</a></div><div class="business-focus-rows"><div><small>Revenue</small><strong>'+money(live.complete?live.report.revenue:null)+'</strong></div><div><small>Operating expenses</small><strong>'+money(live.complete?live.report.operating:null)+'</strong></div><div><small><a class="textlink" href="#accounts">Bank cash available</a></small><strong>'+money(live.cashTotal)+'</strong></div><div><small><a class="textlink" href="#taxes">Tax reserve balance</a></small><strong>'+money(live.reserveTotal)+'</strong></div></div>'+(!live.complete?'<small class="muted">Bank history incomplete · view P&amp;L for available detail</small>':'')+'</section>'+card('Recent activity','transactions','Review',transactionRows(3))+'<details class="card business-fold"><summary>Business tools</summary>'+tools()+'</details>', 
 accounts:()=>card('Business accounts',null,null,actualAccounts()+financeLink),
 transactions:()=>card('Business transactions',null,null,transactionInbox()),
 income:()=>card('Classified income sources',null,null,breakdown(live.report.income)),
 expenses:()=>card('Classified operating expenses',null,null,breakdown(live.report.expenses)),
 profit:profitReport,
 taxes:()=>card('2026 tax estimator','tax-estimator','Open estimator','<p>Compare mileage and actual vehicle costs, then estimate federal and New Jersey income taxes and self-employment tax.</p>')+taxWorkspace(),
 'tax-estimator':()=>live.estimateMileage&&live.annual?.year==='2026'?renderTaxEstimator(live):pagesHTML['tax-estimator'](),
 mileage:mileageWorkspace,
 rules:()=>card('Transaction rules',null,null,'<p>Your saved business transaction rules are applied by the finance server. Create or edit those rules in Fernandes Finances.</p><a class="textlink" href="https://fernandes-finances.vercel.app/finance.html#rules">Manage transaction rules →</a>')
};
function renderAuth(){
 const controls=$('authControls'),notice=$('bankNotice');if(!controls||!notice)return;
 const button=(action,label)=>'<button class="auth-button" data-auth="'+action+'">'+label+'</button>';
 if((authStatus==='ready'||authStatus==='working')&&live){
   const working=authStatus==='working';
   controls.innerHTML=location.hash==='#tax-estimator'?'<span class="preview">Tax year 2026</span>'+(working?'<span class="preview">Loading</span>':button('refresh','Reload records'))+button('logout','Sign out'):'<input type="month" id="businessMonth" aria-label="Selected month" value="'+escapeHTML(selectedMonth)+'"'+(working?' disabled':'')+'>'+(working?'<span class="preview"><span></span> Working</span>':(live.mileageOnly?'':button('sync','Sync banks'))+button('refresh','Reload'))+button('logout','Sign out');
   const stamp=live.asOf?new Date(live.asOf).toLocaleString():'No bank snapshot';
   if(live.mileageOnly){notice.innerHTML='<strong>Secure mileage workspace</strong><span>'+escapeHTML(authMessage||'Mileage records are independent of bank synchronization.')+'</span>';return;}
   notice.innerHTML='<strong>Business accounts only</strong><span>Saved bank data: '+escapeHTML(stamp)+(live.complete?' · Sync banks to update transactions.':' · Coverage incomplete; totals may be unavailable.')+(authMessage?' · '+escapeHTML(authMessage):'')+'</span>';
 }else if(authStatus==='loading'){
   controls.innerHTML='<span class="preview"><span></span> Connecting</span>';
   notice.innerHTML='<strong>Secure business workspace</strong><span>Restoring your session or loading saved business bank data…</span>';
 }else{
   controls.innerHTML=authStatus==='signedOut'?button('login','Continue to Alex Workspace'):button('refresh','Retry')+button('logout','Sign out');
   notice.innerHTML='<strong>'+ (authStatus==='signedOut'?'Private business workspace':'Connection unavailable')+'</strong><span>'+escapeHTML(authMessage||(authStatus==='signedOut'?'Continue through Alex Workspace to access business bank data. Delivery tools remain available.':'Retry the connection.'))+'</span>';
 }
}
window.addEventListener('business-mileage-discard',()=>{mileageDraft=null;mileageLimit=30;clearGridwise();});
window.addEventListener('business-tax-discard',()=>{taxDraft=null;});
window.addEventListener('business-state',e=>{
 const {status,data,message,month}=e.detail;authStatus=status;live=status==='ready'||status==='working'?data:null;authMessage=message||'';selectedMonth=month||'';
 if(status==='signedOut'||status==='error'||(live?.taxWorkspace?.settings&&taxDraft?.revision!==live.taxWorkspace.settings.revision))taxDraft=null;
 if(status==='signedOut'||status==='error'||message==='Mileage log saved.')mileageDraft=null;
 if(status==='signedOut'||status==='error'||message?.startsWith('Gridwise import complete'))clearGridwise();
 if(status==='signedOut'||status==='error')clearStatements();
 if(status==='ready'&&message?.startsWith('Statement imported:'))statementQueue=statementQueue.filter(q=>!q.committing);
 if(gridwisePreview&&message&&status==='ready'&&message.includes('changed in another session'))gridwiseError='The saved log changed. Reload the log and preview your CSV again.';
 renderAuth();if(current!=='tools')render(false);
});
window.addEventListener('business-statement-preview-result',e=>{
 const d=e.detail||{};const item=statementQueue.find(x=>x.id===d.id);if(!item)return;
 item.previewStatus='done';
 if(d.error){item.previewError=d.error;}
 else{
  item.duplicates=d.duplicates||[];item.duplicateCounts=d.counts||null;
  item.selected=item.parsed.rows.map((_,i)=>!item.duplicates[i]);
 }
 render(false);
});
let current;
function render(scroll=true){
 const requested=location.hash.slice(1);
 const page=pages.find(p=>p[0]===requested)||pages[0];
 current=page[0];
 renderAuth();
 $('title').textContent=page[1];$('subtitle').textContent=page[2];
 $('nav').innerHTML='<div class="group-title">Workspace</div>'+pages.slice(0,7).map(p=>navLink(p,current)).join('')+'<div class="group-title">Operations</div>'+pages.slice(7).map(p=>navLink(p,current)).join('');
 const mobileIds=['overview','transactions','profit','mileage'];
 const mobileNames={overview:'Home',transactions:'Activity',profit:'P&L',mileage:'Mileage'};
 $('mobileNav').innerHTML=mobileIds.map(id=>navLink([id,mobileNames[id]],current)).join('')+'<button class="nav-btn'+(!mobileIds.includes(current)?' active':'')+'" id="openMore">'+icon('more')+'<span>More</span></button>';
 $('moreList').innerHTML=pages.filter(p=>!mobileIds.includes(p[0])).map(p=>navLink(p,current)).join('')+'<a class="nav-btn" href="'+personalURL+'">← Fernandes Finances</a><a class="nav-btn" href="https://alexworkspace.vercel.app/">← Alex Workspace</a>';
 const allocationWasOpen=!!$('content').querySelector?.('[data-earnings-allocation]')?.open;
 $('content').innerHTML=live&&livePages[current]&&(!live.mileageOnly||current==='mileage')?livePages[current]():pagesHTML[current]();
 if(allocationWasOpen){const details=$('content').querySelector?.('[data-earnings-allocation]');if(details)details.open=true;}
 if(current==='tools')messages.forEach((m,i)=>{$('message-'+i).value=m[1]});
 if($('moreDialog').open)$('moreDialog').close();
 if(scroll)window.scrollTo(0,0);
}
document.addEventListener('input',e=>{
 const gForm=e.target.closest('#gridwiseConfig');if(gForm){const next=readGridwiseConfig(gForm),changed=gridwiseConfig.header!==next.header;gridwiseConfig=next;gridwisePreview=null;gridwiseError='';if(changed){gridwiseConfig.map=GridwiseImport.mapping(gridwiseFile.rows[next.header]);gridwiseConfig.endRow=GridwiseImport.endRow(gridwiseFile.rows,next.header);render(false);}else {const preview=document.querySelector('.gridwise-preview');if(preview)preview.remove();}return;}
 const mileageForm=e.target.closest('#businessMileageForm');if(mileageForm){mileageForm.dataset.dirty='true';mileageDraft={revision:Number(mileageForm.dataset.revision),type:mileageForm.dataset.type,id:mileageForm.dataset.id};for(const field of ['date','vehicle','purpose','route','miles','category','amount']){const el=mileageForm.elements.namedItem(field);if(el)mileageDraft[field]=el.value;}return;}
 const form=e.target.closest('#businessTaxForm');if(!form)return;
 form.dataset.dirty="true";taxDraft={revision:Number(form.dataset.revision)};
 for(const name of ['targetAmount','targetDate','weeklyIncome','reserveRate'])taxDraft[name]=form.elements.namedItem(name).value;
});
document.addEventListener('change',async e=>{
 if(e.target.id==='statementFiles'){
  const files=[...(e.target.files||[])];e.target.value='';
  if(!files.length)return;
  statementBusy=true;statementError='';render(false);
  const errors=[];
  for(const file of files){
   try{
    if(typeof StatementImport==='undefined')throw new Error('Statement reader is not loaded. Reload this page.');
    const parsed=await StatementImport.parsePdfFile(file);
    const id='s'+(++statementSeq);
    const accountKey=matchAccountKeyByLast4(parsed.accountLast4);
    const item={id,parsed,accountKey,selected:parsed.rows.map(()=>true),duplicates:null,duplicateCounts:null,previewStatus:'idle',previewError:'',showAll:false,committing:false};
    statementQueue.push(item);
    if(accountKey)requestStatementPreview(item);
   }catch(err){
    errors.push((file.name||'PDF')+': '+(err?.message||'Could not read PDF statement.'));
   }
  }
  statementBusy=false;statementError=errors.join(' ');render(false);return;
 }
 const acctSel=e.target.closest?.('[data-stmt-account]');
 if(acctSel){
  const item=statementQueue.find(x=>x.id===acctSel.dataset.stmtAccount);
  if(item){item.accountKey=acctSel.value;item.duplicates=null;item.duplicateCounts=null;item.previewError='';item.previewStatus='idle';if(item.accountKey)requestStatementPreview(item);render(false);}
  return;
 }
 const rowCb=e.target.closest?.('[data-stmt-row]');
 if(rowCb){
  const item=statementQueue.find(x=>x.id===rowCb.dataset.stmtRow);
  const idx=Number(rowCb.dataset.stmtIdx);
  if(item&&Number.isInteger(idx)&&idx>=0&&idx<item.selected.length){item.selected[idx]=rowCb.checked;render(false);}
  return;
 }
 if(e.target.id!=='gridwiseFile'||!live?.mileage)return;
 const file=e.target.files?.[0];if(!file)return;
 const epoch=++gridwiseEpoch;gridwisePreview=null;gridwiseError='';
 try{if(file.size>2000000)throw Error('Choose a CSV file under 2 MB.');const rows=GridwiseImport.parseCSV(await file.text());if(epoch!==gridwiseEpoch||!live?.mileage)return;const header=GridwiseImport.findHeader(rows);gridwiseFile={name:file.name,rows};gridwiseConfig={header,endRow:GridwiseImport.endRow(rows,header),vehicle:'',businessOnly:false,map:GridwiseImport.mapping(rows[header])};}
 catch(err){if(epoch!==gridwiseEpoch)return;gridwiseFile=null;gridwiseConfig=null;gridwiseError=err.message||'Could not read CSV.';}
 render(false);
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='gridwiseConfig'||!gridwiseFile||!live?.mileage)return;
 e.preventDefault();gridwiseConfig=readGridwiseConfig(e.target);gridwiseShowAll=false;gridwisePreview=null;gridwiseError='';
 const date=new Date(),today=date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
 try{gridwisePreview={...GridwiseImport.preview(gridwiseFile.rows,gridwiseConfig,{year:live.mileage.year,today,existing:live.mileage.records}),revision:live.mileage.revision,year:live.mileage.year};}
 catch(err){gridwiseError=err.message||'Could not preview CSV.';}
 render(false);
});
$('closeMore').addEventListener('click',()=>$('moreDialog').close());
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-stmt-toggle]')){statementOpen=!statementOpen;render(false);return;}
 const stmtDismiss=e.target.closest('[data-stmt-dismiss]');if(stmtDismiss){statementQueue=statementQueue.filter(x=>x.id!==stmtDismiss.dataset.stmtDismiss);render(false);return;}
 const stmtAll=e.target.closest('[data-stmt-all]');if(stmtAll){const item=statementQueue.find(x=>x.id===stmtAll.dataset.stmtAll);if(item){item.selected=item.parsed.rows.map((_,i)=>!(item.duplicates&&item.duplicates[i]));render(false);}return;}
 const stmtNone=e.target.closest('[data-stmt-none]');if(stmtNone){const item=statementQueue.find(x=>x.id===stmtNone.dataset.stmtNone);if(item){item.selected=item.parsed.rows.map(()=>false);render(false);}return;}
 const stmtMore=e.target.closest('[data-stmt-more]');if(stmtMore){const item=statementQueue.find(x=>x.id===stmtMore.dataset.stmtMore);if(item){item.showAll=true;render(false);}return;}
 const stmtCommit=e.target.closest('[data-stmt-commit]');if(stmtCommit&&authStatus==='ready'&&live){
  const item=statementQueue.find(x=>x.id===stmtCommit.dataset.stmtCommit);
  if(!item||!item.accountKey)return;
  const rows=item.parsed.rows.filter((_,i)=>item.selected[i]);
  if(!rows.length)return;
  item.committing=true;
  window.dispatchEvent(new CustomEvent('business-statement-import',{detail:{
   accountKey:item.accountKey,
   fileHash:item.parsed.fileHash,
   fileName:item.parsed.fileName,
   bankFormat:item.parsed.bankFormat,
   statementPeriod:item.parsed.statementPeriod,
   openingBalanceCents:item.parsed.reconciliation?.openingBalanceCents??null,
   closingBalanceCents:item.parsed.reconciliation?.closingBalanceCents??null,
   reconciled:item.parsed.reconciliation?.reconciled??null,
   rows,
  }}));
  return;
 }
 const stmtRem=e.target.closest('[data-stmt-remove]');if(stmtRem&&authStatus==='ready'&&live){
  if(!confirm('Remove statement import for '+(stmtRem.dataset.stmtLabel||'this period')+'? Only this statement’s transactions will be deleted.'))return;
  window.dispatchEvent(new CustomEvent('business-statement-remove',{detail:{statementKey:stmtRem.dataset.stmtRemove}}));
  return;
 }
 if(e.target.closest('[data-gridwise-show-all]')){gridwiseShowAll=true;render(false);return;}
 if(e.target.closest('[data-gridwise-toggle]')){gridwiseOpen=!gridwiseOpen;render(false);return;}
 if(e.target.closest('[data-gridwise-commit]')&&authStatus==='ready'&&live?.mileage&&gridwisePreview?.records.length){if(gridwisePreview.revision!==live.mileage.revision||gridwisePreview.year!==live.mileage.year){gridwiseError='The mileage log changed; preview again.';gridwisePreview=null;render(false);return;}window.dispatchEvent(new CustomEvent('business-gridwise-import',{detail:{revision:gridwisePreview.revision,records:gridwisePreview.records}}));return;}
 const type=e.target.closest('[data-mileage-type]');if(type){if(mileageDraft&&!confirm('Discard unsaved entry?'))return;mileageDraft=null;mileageType=type.dataset.mileageType;render(false);return;}
 if(e.target.closest('[data-mileage-cancel]')){mileageDraft=null;render(false);return;}
 const edit=e.target.closest('[data-mileage-edit]');if(edit&&live?.mileage){if(mileageDraft&&!confirm('Discard unsaved entry?'))return;const record=live.mileage.records.find(r=>r.id===edit.dataset.mileageEdit);if(record){mileageDraft={...record,revision:live.mileage.revision};render(false);$('businessMileageForm')?.scrollIntoView?.({block:'start'});}return;}
 if(e.target.closest('[data-mileage-more]')){mileageLimit+=30;render(false);return;}
 if(e.target.closest('[data-mileage-export]')&&live?.mileage){const quote=v=>{let s=String(v??'');if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};const rows=[['Date','Type','Vehicle','Business purpose','Route','Miles','Expense category','Unlinked cost USD','Source','Source reference','Original source date','Original source miles'],...live.mileage.records.map(r=>[r.date,r.type,r.vehicle,r.purpose,r.route,r.miles,r.category,r.amount,r.source,r.sourceReference,r.sourceDate,r.sourceMiles])];const csv=rows.map(r=>r.map(quote).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='business-mileage-'+live.mileage.year+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 const reportToggle=e.target.closest('[data-profit-period]');if(reportToggle){reportPeriod=reportToggle.dataset.profitPeriod;render(false);document.querySelector('[data-profit-period="'+reportPeriod+'"]')?.focus();return;}
 if(e.target.closest('[data-profit-export]')&&live?.annual?.available){const csv=annualCSV(live.annual),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='fernandes-transports-pl-'+live.annual.year+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 const filter=e.target.closest('[data-tx-filter]');if(filter){txFilter=filter.dataset.txFilter;txLimit=40;render(false);return;}
 if(e.target.closest('[data-tx-more]')){txLimit+=40;render(false);return;}
 if(e.target.closest('#openMore')){$('moreDialog').showModal();return}
 const btn=e.target.closest('[data-copy]');if(!btn)return;
 const i=Number(btn.dataset.copy),field=$('message-'+i),status=$('status-'+i);
 try{await navigator.clipboard.writeText(field.value);status.textContent='Copied — ready to paste.';}
 catch{field.focus();field.select();status.textContent='Select and copy the message manually.';}
});
window.addEventListener('hashchange',()=>render());render();
setTimeout(()=>{if(authStatus==='loading'&&!selectedMonth){authStatus='error';authMessage='Authentication did not initialize. Reload this page.';renderAuth();}},12000);
