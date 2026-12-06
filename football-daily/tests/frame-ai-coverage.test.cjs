const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../frame-workspace.js'),'utf8');
const helper=source.slice(source.indexOf('function aiExportRows(){'),source.indexOf('const rawData='));
test('Tips exports retain preview research and include every eligible odds identity once',()=>{
 const preview={fixtureId:'a',home:'Canonical A',away:'Canonical B',research:'verified'};
 const published={reportDate:'2026-12-06',matches:[preview]};
 const extra={fixtureId:'b',home:'PDF C',away:'PDF D',canonicalHome:'Canonical C',canonicalAway:'Canonical D',homeDisplay:'PDF C'};
 const oddsData={reportDate:published.reportDate,matches:[{...extra,fixtureId:'a'},extra,extra]};
 const run=()=>vm.runInNewContext(helper+'aiExportRows()',{published,oddsData});
 const rows=run();assert.equal(rows.length,2);assert.equal(rows[0],preview);
 assert.equal(rows[1].home,'Canonical C');assert.equal(rows[1].homeDisplay,'PDF C');
 oddsData.reportDate='2026-12-05';assert.equal(run()[0],preview);assert.equal(run().length,1);
});
