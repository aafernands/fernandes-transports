// 2026-only estimates for a full-year NJ resident filing Single or Head of Household.
// IRS Rev. Proc. 2025-32, IRS SE tax, standard mileage rates, and NJ-1040 instructions.
(function(root){
'use strict';
const brackets={
 single:[12400,50400,105700,201775,256225,640600,Infinity],
 head:[17700,67450,105700,201750,256200,640600,Infinity]
};
const federalRates=[.10,.12,.22,.24,.32,.35,.37];
const progressive=(income,limits,rates)=>{let tax=0,lower=0;for(let i=0;i<limits.length;i++){tax+=Math.max(0,Math.min(income,limits[i])-lower)*rates[i];if(income<=limits[i])break;lower=limits[i];}return tax;};
const njRows={
 single:[[20000,.014,0],[35000,.0175,70],[40000,.035,682.50],[75000,.05525,1492.50],[500000,.0637,2126.25],[1000000,.0897,15126.25],[Infinity,.1075,32926.25]],
 head:[[20000,.014,0],[50000,.0175,70],[70000,.0245,420],[80000,.035,1154.50],[150000,.05525,2775],[500000,.0637,4042.50],[1000000,.0897,17042.50],[Infinity,.1075,34842.50]]
};
const round=n=>Math.round((n+Number.EPSILON)*100)/100;
const valid=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=10000000;
const mileage=(v)=>valid(v.first)&&valid(v.second)?round(v.first*.725+v.second*.76):null;
function calculate(s,vehicleDeduction){
 if(!s||!brackets[s.status]||!valid(vehicleDeduction))return null;
 for(const k of ['gross','other','tolls','wages','otherIncome','adjustments','federalCredits','federalPaid','statePaid','stateDeductions','stateCredits','stateExemptions'])if(!valid(s[k]))return null;
 if(typeof s.stateAdjustment!=='number'||!Number.isFinite(s.stateAdjustment)||Math.abs(s.stateAdjustment)>10000000)return null;
 if(s.itemized!==null&&!valid(s.itemized))return null;
 const profit=round(s.gross-s.other-s.tolls-vehicleDeduction);
 // Business losses, carryforwards, QBI above the threshold and complex returns require a preparer.
 if(profit<0)return {unsupported:'Business loss scenarios require tax-preparer review.'};
 const netSE=profit*.9235;
 const se=netSE>=400?Math.min(netSE,Math.max(0,184500-s.wages))*.124+netSE*.029:0;
 const additionalMedicare=.009*Math.max(0,Math.max(0,s.wages+netSE-200000)-Math.max(0,s.wages-200000));
 const wageAdditionalMedicare=.009*Math.max(0,s.wages-200000);
 const agi=Math.max(0,profit+s.wages+s.otherIncome-se/2-s.adjustments);
 const standard=s.status==='head'?24150:16100;
 const deduction=s.itemized===null?standard:Math.max(standard,s.itemized);
 const beforeQBI=Math.max(0,agi-deduction);
 if(beforeQBI>201750)return {unsupported:'Taxable income exceeds this estimator’s supported QBI threshold.'};
 const qualified=Math.max(0,profit-se/2-s.adjustments);
 const qbi=s.qbi?Math.min(beforeQBI,Math.max(Math.min(qualified*.2,beforeQBI*.2),qualified>=1000?400:0)):0;
 const federalIncome=Math.max(0,progressive(Math.max(0,beforeQBI-qbi),brackets[s.status],federalRates)-s.federalCredits);
 const fed=round(federalIncome+se+additionalMedicare+wageAdditionalMedicare);
 const njBusiness=profit+s.stateAdjustment;
 if(njBusiness<0)return {unsupported:'NJ business loss rules require tax-preparer review.'};
 const njGross=njBusiness+s.wages+s.otherIncome;
 const njTaxable=Math.max(0,njGross-s.stateExemptions-s.stateDeductions);
 const row=njRows[s.status].find(r=>njTaxable<=r[0]);
 const nj=round(njGross<=(s.status==='head'?20000:10000)?0:Math.max(0,njTaxable*row[1]-row[2]-s.stateCredits));
 return {profit,vehicleDeduction:round(vehicleDeduction),se:round(se),additionalMedicare:round(additionalMedicare+wageAdditionalMedicare),federalIncome:round(federalIncome),federal:fed,nj,qbi:round(qbi),federalTaxable:round(Math.max(0,beforeQBI-qbi)),njTaxable:round(njTaxable),total:round(fed+nj),federalBalance:round(fed-s.federalPaid),stateBalance:round(nj-s.statePaid),remaining:round(Math.max(0,fed-s.federalPaid)+Math.max(0,nj-s.statePaid))};
}
function scenarios(s,vehicles){
 if(!Array.isArray(vehicles)||!vehicles.length||vehicles.length>30)return null;
 const names=vehicles.map(v=>String(v.name||'').trim().toLowerCase());
 if(names.some(x=>!x)||new Set(names).size!==names.length)return null;
 const m=vehicles.map(mileage),a=vehicles.map(v=>valid(v.actual)?v.actual:null);
 const chosen=vehicles.map((v,i)=>v.method==='mileage'&&v.mileageEligible?m[i]:v.method==='actual'?a[i]:null);
 const total=xs=>xs.some(x=>x===null)?null:round(xs.reduce((n,x)=>n+x,0));
 const calc=xs=>{const t=total(xs);return t===null?null:calculate(s,t);};
 return {mileage:vehicles.every(v=>v.mileageEligible)?calc(m):null,actual:calc(a),selected:calc(chosen)};
}
const api={calculate,scenarios,mileage};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.TaxEstimator=api;
})(typeof globalThis!=='undefined'?globalThis:this);
