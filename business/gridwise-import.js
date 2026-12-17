'use strict';
/* Local CSV parsing: only reviewed, normalized business-mileage rows are sent. */
const GridwiseImport=(()=>{
 const normalize=s=>String(s??'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function parseCSV(text){
  text=String(text).replace(/^\uFEFF/,'');
  if(text.length>2000000)throw Error('Choose a CSV file under 2 MB.');
  const first=text.split(/\r?\n/).find(x=>x.trim())||'',delimiter=first.includes('\t')&&!first.includes(',')?'\t':';'===first.match(/;/)?.[0]&&!first.includes(',')?';':',';
  const rows=[];let row=[],cell='',quoted=false,closed=false;
  const endCell=()=>{row.push(cell.trim());cell='';closed=false;};
  const endRow=()=>{endCell();if(row.some(Boolean))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
   if(c===delimiter){endCell();continue;}
   if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;endRow();continue;}
   if(c==='"'&&!cell.trim()&&!closed){cell='';quoted=true;continue;}
   if(closed&&!/\s/.test(c))throw Error('CSV has invalid quoted fields.');
   if(!closed)cell+=c;
  }
  if(quoted)throw Error('CSV contains an unfinished quoted field.');
  if(row.length||cell)endRow();
  if(rows.length<2||rows.length>20000)throw Error('CSV must contain a header and at least one data row (max 20,000 lines).');
  return rows;
 }
 const aliases={date:['date','shift date','trip date','start date','start date time','start datetime','day','start time','started at','shift start'],miles:['business miles','business mileage','work miles','work mileage','tax deductible miles','deductible miles','miles','mileage','distance mi','distance miles','mileage mi','mileage miles','business mileage mi','business miles mi','distance','mileage driven','total miles','total mileage','miles driven'],purpose:['purpose','trip purpose','mileage purpose','business personal','classification','category','service','platform','company','type','trip type'],reference:['trip id','shift id','mileage id','id','start time','start','start date time','start datetime','started at'],end:['end time','end date time','end datetime','end','ended at'],route:['route','trip route','destination','location','notes','note']};
 function mapping(headers){
  const h=headers.map(normalize),result={};
  for(const [key,names] of Object.entries(aliases)){result[key]=-1;for(const name of names){const i=h.indexOf(name);if(i>=0){result[key]=i;break;}}}
  return result;
 }
 function findHeader(rows){let index=rows.findIndex(row=>{const m=mapping(row);return m.date>=0&&m.miles>=0;});return index<0?0:index;}
 function headerOptions(rows){return rows.map((row,i)=>({row,i})).filter(({row,i})=>i<30||mapping(row).date>=0&&mapping(row).miles>=0).slice(0,250);}
 function endRow(rows,header){const next=rows.findIndex((r,i)=>i>header&&mapping(r).date>=0&&r.some(v=>/^(amount|earnings|expenses|total earnings|miles|mileage|business miles|business mileage|distance)$/.test(normalize(v))));return next<0?rows.length:next;}
 function dateValue(raw){
  const s=String(raw??'').trim();let m=s.match(/^(20\d{2})-(\d{1,2})-(\d{1,2})(?:$|[T\s])/);
  let y,mo,d;if(m){[,y,mo,d]=m;}else{m=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](20\d{2})(?:$|[T\s])/);if(!m)return null;[,mo,d,y]=m;}
  const v=y+'-'+mo.padStart(2,'0')+'-'+d.padStart(2,'0'),t=Date.parse(v+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===v?v:null;
 }
 function mileValue(raw){
  const s=String(raw??'').trim().replace(/\s*(mi|miles?)$/i,'').trim();
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s))return null;
  const n=Number(s.replaceAll(',',''));return n>0&&n<=1500?Math.round(n*100)/100||null:null;
 }
 const business=s=>/\b(business|work|doordash|door dash|shipt|lyft|uber|roadie|instacart|grubhub|spark|delivery|deliveries|rideshare|amazon flex|construction|contract labor|courier)\b/i.test(s);
 const personal=s=>/\b(personal|commute|commuting|non[ -]?business|not (?:for )?business|non[ -]?work|unclassified|unknown|pending)\b/i.test(s);
 function conflict(row,records){
  const sameDate=r=>(r.sourceDate||r.date)===row.date||r.date===row.date;
  if(records.some(r=>r.type==='trip'&&r.source==='Gridwise'&&sameDate(r)&&(row.sourceReference&&r.sourceReference?row.sourceReference===r.sourceReference:(r.sourceMiles??r.miles)===row.miles)))return 'duplicate';
  if(records.some(r=>r.type==='trip'&&sameDate(r)&&(r.source!=='Gridwise'||!r.sourceReference||!row.sourceReference||r.sourceReference.split(':')[0]!==row.sourceReference.split(':')[0])))return 'overlap';
  return null;
 }
 function preview(rows,config,{year,today,existing=[]}){
  const header=rows[config.header],map=config.map,vehicle=String(config.vehicle||'').trim();
  if(!header||!Number.isInteger(map.date)||map.date<0||!Number.isInteger(map.miles)||map.miles<0||map.date===map.miles||!header[map.date]||!header[map.miles])throw Error('Choose distinct date and mileage-in-miles columns.');
  if(!vehicle||vehicle.length>80)throw Error('Enter the vehicle used for these records (max 80 characters).');
  const explicit=/^(business|work|tax deductible|deductible) (miles|mileage)( |$)/.test(normalize(header[map.miles]));
  if(/\b(km|kilometers|kilometres)\b/.test(normalize(header[map.miles])))throw Error('Select a miles column, not kilometers.');
  if(map.purpose<0&&!explicit&&!config.businessOnly)throw Error('Map the purpose column, select a business-miles column, or confirm the file contains only business mileage.');
  const end=config.endRow===undefined?endRow(rows,config.header):Number(config.endRow);
  if(!Number.isInteger(end)||end<=config.header+1||end>rows.length)throw Error('Choose a final data row after the selected header.');
  const accepted=[],counts={invalid:0,personal:0,unknown:0,otherYear:0,duplicate:0,overlap:0};
  const seen=existing.slice(),read=(r,key)=>map[key]>=0?String(r[map[key]]??'').trim():'';
  for(const r of rows.slice(config.header+1,end)){
   const date=dateValue(read(r,'date')),miles=mileValue(read(r,'miles')),purpose=read(r,'purpose');
   if(personal(purpose)){counts.personal++;continue;}
   if(!date||!miles||date>today){counts.invalid++;continue;}
   if(!date.startsWith(year+'-')){counts.otherYear++;continue;}
   if(!explicit&&!config.businessOnly&&!business(purpose)){counts.unknown++;continue;}
   const idRef=map.reference>=0&&/\bid\b/.test(normalize(header[map.reference]));
   const rawRef=read(r,'reference'),rawEnd=read(r,'end');
   const ref=rawRef||rawEnd?(idRef&&rawRef?'id:'+rawRef:'time:'+([rawRef,rawEnd].filter(Boolean).join(' | '))):'';
   if(ref.length>160||purpose.length>150){counts.invalid++;continue;}
   const route=read(r,'route');if(route.length>160){counts.invalid++;continue;}
   const record={type:'trip',date,miles,vehicle,purpose:purpose||'Business driving (Gridwise)',route:route||'Route not included in Gridwise report',sourceReference:ref};
   const why=conflict(record,seen);if(why){counts[why]++;continue;}
   accepted.push(record);seen.push({...record,source:'Gridwise',sourceDate:date,sourceMiles:miles});
  }
  if(accepted.length>1500)throw Error('More than 1,500 eligible rows. Export a smaller period.');
  return {records:accepted,counts,totalMiles:Math.round(accepted.reduce((n,r)=>n+Math.round(r.miles*100),0))/100};
 }
 return {parseCSV,mapping,findHeader,headerOptions,endRow,dateValue,mileValue,preview,conflict};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=GridwiseImport;
