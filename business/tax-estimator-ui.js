'use strict';
// All calculations occur within the signed-in business workspace. Inputs
// are temporary and never change the bank P&L, mileage log or IRS tracker.
const estimateDollars=c=>Number.isFinite(c)?(c/100).toFixed(2):'';
const estimateMoney=n=>Number.isFinite(n)?money(Math.round(n*100)):'—';
function estimateField(name,label,value='',extra=''){
 return '<label class="tax-field">'+label+'<input name="'+name+'" type="number" step="0.01" min="0" max="10000000" value="'+escapeHTML(value)+'" '+extra+'></label>';
}
function estimateVehicle(v={}){
 return '<fieldset class="estimate-vehicle" data-estimate-vehicle><legend>Vehicle</legend><div class="tax-fields">'+
 '<label class="tax-field">Vehicle name<input name="vehicleName" maxlength="80" required value="'+escapeHTML(v.name||'')+'" placeholder="e.g. Prius or rental"></label>'+
 '<label class="tax-field">Method for selected estimate<select name="method" required><option value="">Select a method</option><option value="mileage">Standard mileage</option><option value="actual">Actual expenses</option></select></label>'+
 estimateField('first','Jan–Jun business miles',v.first??'')+estimateField('second','Jul–Dec business miles',v.second??'')+
 estimateField('actual','Actual business-use costs ($), excluding tolls', '')+
 '<div class="estimate-mileage-hint"><small>Logged standard mileage deduction</small><strong>'+estimateMoney(TaxEstimator.mileage(v))+'</strong><small>Manual vehicle cost log (not added automatically): '+estimateMoney(v.logged??0)+'</small></div></div>'+
 '<label class="gridwise-check"><input type="checkbox" name="mileageEligible">Mileage method is eligible for this vehicle; mileage amounts are verified.</label>'+
 '<button type="button" class="review-seen" data-estimate-remove>Remove vehicle</button></fieldset>';
}
function renderTaxEstimator(data){
 const annual=data.annual, r=annual.report, expenses=r?.expenses||[], labels=['Fuel','Vehicle maintenance','Car insurance','Car rental','Vehicle registration'];
 const sum=ls=>expenses.filter(x=>ls.includes(x.label)).reduce((n,x)=>n+x.cents,0);
 const grouped=new Map();
 for(const row of data.estimateMileage.records||[]){
  if(!row.date?.startsWith('2026-')||!row.vehicle)continue;
  const key=row.vehicle.trim().toLowerCase(),v=grouped.get(key)||{name:row.vehicle,first:0,second:0,logged:0};
  if(row.type==='trip'&&Number.isFinite(row.miles))v[row.date<'2026-07-01'?'first':'second']+=row.miles;
  if(row.type==='expense'&&row.category!=='Tolls & parking'&&Number.isFinite(row.amount))v.logged+=row.amount;
  grouped.set(key,v);
 }
 const vehicles=[...grouped.values()].map(v=>({...v,first:Math.round(v.first*100)/100,second:Math.round(v.second*100)/100}));
 const complete=annual.periods.filter(p=>p.complete).length;
 const paid=(data.taxWorkspace?.payments||[]).filter(p=>p.confirmed&&Number(p.taxYear)===2026).reduce((n,p)=>n+p.amountCents,0);
 const body=expenses.length?'<div class="estimate-scroll"><table class="table"><thead><tr><th>Classified bank expense</th><th>Recorded amount</th></tr></thead><tbody>'+expenses.map(x=>'<tr><td>'+escapeHTML(x.label)+'</td><td>'+money(x.cents)+'</td></tr>').join('')+'</tbody></table></div>':'<p>No annual expense totals are available.</p>';
 const disabled=authStatus==='working'?' disabled':'';
 return '<section class="card estimate-section"><div class="section-head"><h2>2026 records</h2><a class="textlink" href="#profit">Review annual P&amp;L →</a></div>'+
 '<div class="tax-plan-summary"><div><span>Covered months</span><strong>'+complete+' / 12</strong></div><div><span>Classified gross revenue</span><strong>'+money(r?.revenue)+'</strong></div><div><span>Operating cash expenses</span><strong>'+money(r?.operating)+'</strong></div><div><span>Logged business miles</span><strong>'+Number(data.estimateMileage.summary?.year?.miles||0).toLocaleString('en-US')+'</strong></div></div>'+
 (!annual.complete||complete!==12?'<p class="tax-warning">Bank history is incomplete. Imported totals may omit earlier earnings or expenses. Enter reconciled full-year figures before relying on an estimate.</p>':'<p>All 12 months have recorded coverage. Reconcile bank totals to platform statements, receipts and tax documents.</p>')+
 '<p>Unclassified inflows: '+money(r?.reviewIn)+' · unclassified outflows: '+money(r?.reviewOut)+' · other credits: '+money(r?.credits)+'. These are not automatically treated as deductions or income.</p>'+
 '<details><summary>Review recorded cash expense breakdown</summary>'+body+'<p>Recorded vehicle cash costs (fuel, maintenance, insurance, rental, registration): '+money(sum(labels))+'. Tolls and parking: '+money(sum(['Tolls & parking']))+'. Bank totals do not establish deductible business use.</p></details></section>'+
 '<form id="taxEstimatorForm"><fieldset class="estimate-main"'+disabled+'><section class="card estimate-section"><h2>1. Annual business income &amp; deductions</h2><p>Prefilled values are candidates from available bank records, not tax-ready totals. Replace them with reconciled 2026 amounts.</p><div class="tax-fields">'+estimateField('gross','Full-year gross business revenue ($)',estimateDollars(r?.revenue),'required')+
 estimateField('other','Non-vehicle deductible business expenses ($)',r?estimateDollars(sum(['Banking & transfer fees','Office supplies'])):'','required')+
 estimateField('tolls','Separate eligible business tolls & parking ($)',r?estimateDollars(sum(['Tolls & parking'])):'','required')+'</div><p>The non-vehicle candidate includes only classified office supplies and banking/transfer fees. Add other eligible costs after review (e.g. business-use phone, subscriptions); exclude personal costs, vehicle costs, taxes, owner draws, debt principal and duplicate fees.</p></section>'+
 '<section class="card estimate-section"><div class="section-head"><h2>2. Vehicle deduction comparison</h2><a class="textlink" href="#mileage">Review mileage log →</a></div><p>2026 rates: 72.5¢ per business mile January–June and 76¢ July–December. Enter actual deductible business-use costs (including eligible depreciation or rental costs) for each vehicle separately. Exclude parking and tolls; enter those once above. Do not combine actual costs and mileage for the same vehicle.</p><div id="estimateVehicles">'+(vehicles.length?vehicles:[{}]).map(estimateVehicle).join('')+'</div><button type="button" class="review-seen" data-estimate-add>Add vehicle</button></section>'+
 '<section class="card estimate-section"><h2>3. Tax return assumptions</h2><p>Supports a full-year New Jersey resident with Schedule C sole-proprietor income, filing single or head of household.</p><div class="tax-fields"><label class="tax-field">Filing status<select name="status" required><option value="">Select filing status</option><option value="single">Single</option><option value="head">Head of household</option></select></label>'+
 estimateField('wages','W-2 taxable wages ($)',0,'required')+estimateField('otherIncome','Other ordinary taxable income ($)',0,'required')+
 estimateField('federalPaid','Total 2026 federal estimates & withholding ($)','','required')+estimateField('statePaid','Total 2026 NJ estimates & withholding ($)','','required')+'</div>'+
 '<p>Matched IRS payment evidence in available business bank history: <strong>'+money(paid)+'</strong> allocated to 2026. Enter your verified total, including any such payments once, and payments made outside these bank records. Prior-year installments and reserve transfers do not count. Enter 0 only if none.</p>'+
 '<details><summary>Additional deductions, QBI &amp; credits</summary><div class="tax-fields">'+estimateField('adjustments','Eligible business-related AGI adjustments ($)',0,'required')+estimateField('itemized','Federal itemized deductions ($), optional')+estimateField('federalCredits','Federal nonrefundable income tax credits ($)',0,'required')+
 '<label class="tax-field">NJ business profit adjustment ($), signed<input name="stateAdjustment" type="number" step="0.01" min="-10000000" max="10000000" value="0" required></label>'+
 estimateField('stateDeductions','NJ-only eligible deductions ($)',0,'required')+estimateField('stateExemptions','NJ personal/dependent exemptions ($)',1000,'required')+estimateField('stateCredits','NJ nonrefundable tax credits ($)',0,'required')+'</div><p>Business-related adjustments include eligible self-employed health insurance or retirement deductions; the calculator already handles half of regular self-employment tax. Wages and ordinary income are assumed taxable in both jurisdictions and wages are assumed subject to Social Security and Medicare. Enter separate NJ adjustments if needed. Federal QBI assumes no carryforward or capital gains.</p></details>'+
 '<label class="gridwise-check"><input name="qbi" type="checkbox">Apply qualified business income (QBI) deduction if eligible.</label>'+
 '<label class="gridwise-check"><input type="checkbox" name="reviewed" required>I reviewed annual income, eligible expenses, miles, payment totals and assumptions. I understand this is an estimate, not a tax return.</label>'+
 '<button class="review-save" type="submit">Calculate 2026 estimated taxes</button><p class="estimate-note">Calculations are temporary; they do not alter your financial records. Export a result to retain it.</p></section></fieldset></form>'+
 '<div id="estimateResults" aria-live="polite"></div><section class="card estimate-section"><h2>Calculation sources &amp; limits</h2><p>Ordinary income only; no AMT, capital gains, refundable credits, loss carryforwards, penalties or special tax situations. NJ uses rate schedules (tax-table amounts may differ slightly). Verify with a tax professional before filing.</p><div class="estimate-sources"><a href="https://www.irs.gov/irb/2025-45_IRB" target="_blank" rel="noopener">2026 federal rates and standard deduction</a><a href="https://www.irs.gov/tax-professionals/standard-mileage-rates" target="_blank" rel="noopener">IRS mileage rates</a><a href="https://www.irs.gov/taxtopics/tc510" target="_blank" rel="noopener">Vehicle deduction rules</a><a href="https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes" target="_blank" rel="noopener">Self-employment tax</a><a href="https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf" target="_blank" rel="noopener">New Jersey income tax instructions</a></div></section>';
}
const estimateRead=(f,key)=>{const v=f.get(key);return v===null||String(v).trim()===''?null:Number(v);};
const estimateMetrics=[['vehicleDeduction','Vehicle deduction'],['profit','Schedule C profit'],['qbi','QBI deduction'],['federalTaxable','Federal taxable income'],['federalIncome','Federal income tax'],['se','Self-employment tax'],['additionalMedicare','Additional Medicare tax'],['federal','Total federal tax'],['nj','New Jersey income tax'],['total','Combined tax liability'],['federalBalance','Federal balance / (overpayment)'],['stateBalance','NJ balance / (overpayment)'],['remaining','Estimated remaining to pay']];
let estimateExport=null;
function displayEstimate(s,vehicles,r){
 const el=document.getElementById('estimateResults');
 if(!r||!r.selected||r.selected.unsupported){
  el.innerHTML='<section class="card estimate-section"><p class="tax-warning">'+escapeHTML(r?.selected?.unsupported||'Select one eligible method for each uniquely named vehicle, enter the required amounts, and review the tax assumptions.')+'</p></section>';estimateExport=null;return;
 }
 const choices=[['mileage','All mileage'],['actual','All actual'],['selected','Selected methods']];
 const cell=(v,k)=>v&&!v.unsupported?estimateMoney(v[k]):'—';
 const notes=choices.filter(([key])=>!r[key]||r[key].unsupported).map(([key,label])=>label+': '+(r[key]?.unsupported||'Missing eligible mileage or actual costs.'));
 el.innerHTML='<section class="card estimate-section"><div class="section-head"><h2>Estimated 2026 tax liability</h2><button type="button" class="review-seen" data-estimate-export>Export CSV</button></div><div class="estimate-hero"><small>Estimated remaining to pay · selected methods</small><strong>'+estimateMoney(r.selected.remaining)+'</strong><p>Federal: '+estimateMoney(Math.max(0,r.selected.federalBalance))+' · NJ: '+estimateMoney(Math.max(0,r.selected.stateBalance))+'</p></div><p class="tax-warning">Provisional scenario only. Verify all source records, method eligibility and payment totals. An overpayment in one jurisdiction does not offset a balance in another.</p><div class="estimate-scroll"><table class="estimate-compare"><thead><tr><th>Calculation</th>'+choices.map(([,label])=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+estimateMetrics.map(([key,label])=>'<tr><th scope="row">'+label+'</th>'+choices.map(([kind])=>'<td>'+cell(r[kind],key)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+notes.map(n=>'<p>'+escapeHTML(n)+'</p>').join('')+'</section>';
 estimateExport={s,vehicles,r};
 el.scrollIntoView?.({block:'start',behavior:'smooth'});
}
document.addEventListener('submit',e=>{
 const form=e.target.closest('#taxEstimatorForm');if(!form)return;
 e.preventDefault();
 const f=new FormData(form),s={status:f.get('status'),qbi:f.has('qbi')};
 for(const k of ['gross','other','tolls','wages','otherIncome','adjustments','federalCredits','federalPaid','statePaid','stateDeductions','stateCredits','stateExemptions','stateAdjustment','itemized'])s[k]=estimateRead(f,k);
 const vehicles=[...form.querySelectorAll('[data-estimate-vehicle]')].map(v=>{const get=n=>v.querySelector('[name="'+n+'"]');const num=n=>get(n).value.trim()===''?null:Number(get(n).value);return {name:get('vehicleName').value,method:get('method').value,first:num('first'),second:num('second'),actual:num('actual'),mileageEligible:get('mileageEligible').checked};});
 if(!f.has('reviewed'))return;
 displayEstimate(s,vehicles,TaxEstimator.scenarios(s,vehicles));
});
document.addEventListener('input',e=>{const f=e.target.closest('#taxEstimatorForm');if(f){f.dataset.dirty='true';estimateExport=null;document.getElementById('estimateResults').innerHTML='';}});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-estimate-add],[data-estimate-remove],[data-estimate-export]');if(!b)return;
 const form=document.getElementById('taxEstimatorForm');
 if(b.hasAttribute('data-estimate-add')&&form){if(form.querySelectorAll('[data-estimate-vehicle]').length<30)document.getElementById('estimateVehicles').insertAdjacentHTML('beforeend',estimateVehicle());}
 else if(b.hasAttribute('data-estimate-remove')&&form){if(form.querySelectorAll('[data-estimate-vehicle]').length>1)b.closest('[data-estimate-vehicle]').remove();else return;}
 else if(b.hasAttribute('data-estimate-export')&&estimateExport){
  const {s,vehicles,r}=estimateExport;
  const rows=[['2026 provisional tax estimate – not a tax return'],['Input','Value'],...Object.entries(s),[],['Vehicle','Method','Jan-Jun miles','Jul-Dec miles','Actual expense','Mileage eligible'],...vehicles.map(v=>[v.name,v.method,v.first,v.second,v.actual,v.mileageEligible]),[],['Calculation','All mileage','All actual','Selected methods'],...estimateMetrics.map(([k,label])=>[label,r.mileage?.[k],r.actual?.[k],r.selected?.[k]])];
  const quote=v=>{let a=String(v??'');if(/^[\s]*[=+@-]/.test(a)&&typeof v!=='number')a="'"+a;return '"'+a.replaceAll('"','""')+'"';};
  const csv=rows.map(r=>r.map(quote).join(',')).join('\r\n'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='fernandes-transports-2026-tax-estimate.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;
 }
 if(form){form.dataset.dirty='true';estimateExport=null;document.getElementById('estimateResults').innerHTML='';}
});
window.addEventListener('business-state',()=>{estimateExport=null;});
