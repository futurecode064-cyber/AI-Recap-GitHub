'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const workspace=fs.readFileSync(path.join(__dirname,'../frame-workspace.js'),'utf8');
const studio=fs.readFileSync(path.join(__dirname,'../main-professional-frame-studio.js'),'utf8');
const repair=workspace.slice(workspace.indexOf('const assignmentRepairKey='),workspace.indexOf('async function repairAssignments()'));
const active=['odds','oddsCards','previews','previewsV2','results','ai','news','specials'];
const paused=['oddsV2','previewsV3','previewsV4','resultsV2'];
const ids=['odds-best','odds-bcf','odds-burmese-red','odds-v2-classic','preview-bcf','preview-v2-blue','preview-v3-gold','preview-v4-red-gold','results-best','results-v2-classic','ai-best','news-journal','special-choice'];
function harness({marker=false,healthy=false,prefs={}}={}){
 const custom={id:'pro-user',name:'Owner Original',builtin:false,topImage:'data:image/png;base64,abcd',downloadName:'Original File',watermark:{enabled:true,image:'data:image/png;base64,efgh'}};
 const frames=[...ids.map(id=>({id,builtin:true})),custom];
 const placements=Object.fromEntries([...active,...paused].map(k=>[k,[]]));
 if(healthy)Object.assign(placements,{odds:['odds-best'],oddsCards:['odds-best'],previews:['preview-bcf'],previewsV2:['preview-v2-blue'],results:['results-best'],ai:['ai-best'],news:['news-journal'],specials:['special-choice']});
 else Object.assign(placements,{ai:['ai-best'],oddsCards:['pro-user']});
 placements.previewsV3=['preview-v3-gold'];
 const selected=Object.fromEntries([...active,...paused].map(k=>[k,placements[k][0]||'none']));
 const state={frames,placements,selected};
 const context={state,frames:()=>frames,frame:id=>frames.find(f=>f.id===id),assigned:(id,k)=>placements[k].includes(id),ACTIVE_TYPES:active,
   localStorage:{getItem:key=>key==='fc-frame-download-multi-v1'?JSON.stringify(prefs):marker?'1':null}};
 vm.createContext(context);vm.runInContext(repair+';this.run=restoreMissingPlacements;',context);
 return {state,run:context.run};
}
test('widespread missing links recover original frame choices and saved custom IDs without changing artwork',()=>{
 const h=harness({prefs:{odds:{frames:['pro-user']}}}),before=JSON.stringify(h.state.frames),held=JSON.stringify(paused.map(k=>h.state.placements[k]));
 assert.ok(h.run()>0);
 for(const k of active)assert.ok(h.state.placements[k].length,k);
 assert.ok(h.state.placements.odds.includes('pro-user'));
 assert.ok(h.state.placements.oddsCards.includes('pro-user'));
 assert.equal(h.state.selected.oddsCards,'pro-user');
 assert.equal(JSON.stringify(h.state.frames),before);
 assert.equal(JSON.stringify(paused.map(k=>h.state.placements[k])),held);
 assert.ok(!h.state.placements.previews.includes('preview-v3-gold'));
 assert.ok(!h.state.placements.odds.includes('odds-v2-classic'));
 assert.equal(h.run(),0,'repeat safe');
});
test('one deliberately empty section is not modified by automatic migration; explicit repair works',()=>{
 const h=harness({healthy:true});h.state.placements.odds=[];h.state.selected.odds='none';
 assert.equal(h.run(),0);assert.equal(h.state.placements.odds.length,0);
 assert.ok(h.run(true)>0);assert.ok(h.state.placements.odds.includes('odds-best'));
});
test('existing migration marker protects later deliberate edits; manual recovery still works',()=>{
 const h=harness({marker:true});
 assert.equal(h.run(),0);assert.ok(h.run(true)>0);
});
test('selection-only saving reads latest stored config and changes only selected keys',async()=>{
 const source=studio.slice(studio.indexOf('function saveSelection(changes)'),studio.indexOf('const ready=load()'));
 const persisted={version:2,frames:[{id:'odds-best',topImage:'original'},{id:'custom',topImage:'owner artwork'}],placements:{odds:['odds-best','custom'],news:['custom']},selected:{odds:'odds-best',news:'custom'}};
 let saved=structuredClone(persisted),state={version:2,frames:[{id:'odds-best'}],placements:{odds:[]},selected:{}};
 const openDB=async()=>({close(){},transaction(){const t={objectStore(){return {get(){const r={result:structuredClone(saved)};queueMicrotask(()=>r.onsuccess());return r;},put(value){saved=structuredClone(value);queueMicrotask(()=>t.oncomplete());}};}};return t;}});
 const ctx={window:{},queue:Promise.resolve(),openDB,types:['odds','news'],state,validate:x=>x,Promise,Object,JSON,Error};
 vm.createContext(ctx);vm.runInContext(source+';this.select=saveSelection;',ctx);
 await ctx.select({odds:'custom'});assert.equal(saved.selected.odds,'custom');assert.equal(saved.selected.news,'custom');
 assert.deepEqual(saved.placements,persisted.placements);assert.deepEqual(saved.frames,persisted.frames);
 await ctx.select({odds:'missing'});assert.equal(saved.selected.odds,'custom');
});
test('HTML cache busts restored code and provides explicit repair control without changing export hold',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../frame-editor.html'),'utf8');
 assert.match(html,/frame-workspace\.js\?v=20261229-assignment-recovery-v3/);
 assert.match(html,/id="restoreFrameAssignments"/);
 assert.match(html,/publication-hold-20261210\.js/);
 assert.match(workspace,/pre-assignment-repair-20261229/);
});
