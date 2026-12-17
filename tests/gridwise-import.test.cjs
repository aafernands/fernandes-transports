const test=require('node:test'),assert=require('node:assert/strict');
const g=require('../business/gridwise-import.js');
const context={year:'2026',today:'2026-12-17',existing:[]};
const config=(rows,extra={})=>{const header=g.findHeader(rows);return {header,endRow:g.endRow(rows,header),map:g.mapping(rows[header]),vehicle:'Prius',businessOnly:false,...extra};};
test('quoted CSV, BOM, date formats, business-only filtering and repeated shift references',()=>{
 const rows=g.parseCSV('\ufeffShift Date,Mileage (mi),Purpose,Shift ID,Notes\r\n12/1/2026,15.25,DoorDash,101,"Route, one"\r\n2026-12-01,20,Shipt,102,"Line 1\nLine 2"\r\n12/1/2026,15.25,DoorDash,101,Duplicate\r\n12/2/2026,7,Personal,103,Private\r\n12/3/2026,8,Unknown,104,Unknown\r\n12/4/2026,10,Nonbusiness,105,Not work\r\n2025-12-01,10,Business,106,Old\r\n2026-02-30,10,Business,107,Invalid\r\nTotal,200,,,\r\n');
 const p=g.preview(rows,config(rows),context);
 assert.equal(p.records.length,2);assert.equal(p.totalMiles,35.25);assert.equal(p.records[0].route,'Route, one');assert.equal(p.records[1].route,'Line 1\nLine 2');
 assert.deepEqual(p.counts,{invalid:2,personal:3,unknown:0,otherYear:1,duplicate:1,overlap:0});
 assert.equal(p.records[0].sourceReference,'id:101');
});
test('does not guess whether generic mileage is business; excludes personal even with confirmation',()=>{
 const rows=g.parseCSV('Date,Miles\n12/1/2026,15\n12/2/2026,25');
 assert.throws(()=>g.preview(rows,config(rows),context),/purpose column/);
 assert.equal(g.preview(rows,config(rows,{businessOnly:true}),context).totalMiles,40);
 const mixed=g.parseCSV('Date,Miles,Purpose\n12/1/2026,15,Personal\n12/2/2026,25,Other');
 assert.equal(g.preview(mixed,config(mixed,{businessOnly:true}),context).totalMiles,25);
 assert.equal(g.preview(mixed,config(mixed),context).totalMiles,0);
});
test('skips manual same-day overlap, repeat imports, and ambiguous daily vs shifts',()=>{
 const rows=g.parseCSV('Date,Business Miles,Start Time,End Time\n2026-12-01,15,09:00,11:00\n2026-12-02,25,12:00,16:00\n2026-12-03,11,12:00,15:00\n2026-12-03,12,16:00,18:00');
 const existing=[{type:'trip',date:'2026-12-01',miles:10},{type:'trip',date:'2026-12-02',source:'Gridwise',sourceDate:'2026-12-02',sourceMiles:25,sourceReference:'time:12:00 | 16:00',miles:30}];
 const p=g.preview(rows,config(rows),{...context,existing});
 assert.equal(p.totalMiles,23);assert.equal(p.counts.overlap,1);assert.equal(p.counts.duplicate,1);
 const totals=g.parseCSV('Date,Business Miles\n2026-12-03,23');
 assert.equal(g.preview(totals,config(totals),{...context,existing:p.records.map(r=>({...r,source:'Gridwise',sourceDate:r.date,sourceMiles:r.miles}))}).counts.overlap,1);
});
test('ignores later earnings section, rejects kilometers, invalid quotes and future dates',()=>{
 const rows=g.parseCSV('Report\nDate,Business Miles\n2026-12-01,15\nDate,Amount\n2026-12-02,100');
 const p=g.preview(rows,config(rows),context);assert.equal(p.totalMiles,15);
 const km=g.parseCSV('Date,Distance (km)\n2026-12-01,10');const cfg=config(km,{businessOnly:true});cfg.map.miles=1;
 assert.throws(()=>g.preview(km,cfg,context),/kilometers/);
 assert.throws(()=>g.parseCSV('Date,Miles\n2026-12-01,"10'),/unfinished/);
 const future=g.parseCSV('Date,Business Miles\n2026-12-31,10');assert.equal(g.preview(future,config(future),context).counts.invalid,1);
});
