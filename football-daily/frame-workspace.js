"use strict";
(function(){
const $=id=>document.getElementById(id);
const SECTION={odds:"ပေါက်ကြေး",oddsV2:"ပေါက်ကြေး Version 2",oddsCards:"မြန်မာကြေးကတ်ပုံစံ",resultsV2:"ဂိုးရလဒ် Version 2",previews:"ပွဲကြိုသုံးသပ်ချက်",previewsV2:"ပွဲကြိုသုံးသပ်ချက် Version 2",previewsV3:"ပွဲကြိုသုံးသပ်ချက် Version 3",previewsV4:"ပွဲကြိုသုံးသပ်ချက် Version 4",specials:"Special Choice",results:"ဂိုးရလဒ်",ai:"VIP Internet · Bookies · AI Tips",news:"ဘောလုံးသတင်း"},TYPES=Object.keys(SECTION);
const isPaused=k=>window.FutureCodePublicationHold?.isPaused(k)===true, ACTIVE_TYPES=TYPES.filter(k=>!isPaused(k));
const home=$("engineHome"),odds=$("engineOdds"),DB="future-code-professional-frame-studio-v2";
const IDS=["navy","gold","red","green","odds-best","odds-htet","odds-ggoal","odds-hyper-goal","odds-kmm","odds-special-one","odds-the-freedom","odds-bcf","odds-final-goal","odds-ko-chan","odds-team-pmm","odds-thuta","odds-ymc","odds-ko-tut-pi","odds-khin-khin-htar","odds-burmese-red","odds-v2-classic","results-v2-classic","preview-v2-blue","preview-v3-gold","preview-v4-red-gold","preview-bcf","preview-daily","preview-final","preview-ggoal","preview-ko","preview-pmm","preview-htet","results-best","results-htet","results-kotwat","ai-best","ai-final","ai-special","news-journal","special-choice"];
let state=null,currentId="",isNew=false,working=false,published=null,oddsData=null,archive=null,news=null,date="",savedURL=null;
const copy=o=>JSON.parse(JSON.stringify(o)),str=x=>String(x??"").trim();
const goodColor=x=>/^#[\da-f]{6}$/i.test(x||"")?x:"#16486c";
 let watermarkRemoved=false;
 function watermarkDraft(image){
  const old=frame(currentId)?.watermark||{};
  return window.FCWatermark.settings({watermark:{...old,enabled:$("wmEnabled").checked,position:$("wmPosition").value,
   x:Number($("wmX").value),y:Number($("wmY").value),opacity:Number($("wmOpacity").value),
   size:Number($("wmSize").value),blur:Number($("wmBlur").value),
   image:image===undefined?(watermarkRemoved?"":old.image||""):image}});
 }
 function watermarkValues(){
  for(const id of ["Opacity","Size","Blur","X","Y"])$("wm"+id+"Value").textContent=$("wm"+id).value+(id==="Blur"?" px":"%");
  $("wmCustomXY").hidden=$("wmPosition").value!=="custom";
 }


const layoutOptions={
 oddsCards:[["one","ပွဲအားလုံး PNG တစ်ပုံတည်း"],["two","ပွဲအားလုံး ၂ ပုံခွဲ"],["pair","၂ ပွဲကို PNG တစ်ပုံ"],["league","လိဂ်တစ်ခုလျှင် တစ်ပုံ"]],
 odds:[["two","ပွဲအားလုံးကို PNG ၂ ပုံခွဲ"],["one","ပွဲအားလုံး PNG တစ်ပုံတည်း"],["pair","၂ ပွဲကို PNG တစ်ပုံ"],["league","လိဂ်တစ်ခုလျှင် တစ်ပုံ"]],
 oddsV2:[["two","Logo-free ဇယား PNG ၂ ပုံခွဲ"],["one","Logo-free ဇယား ၁ ပုံ"],["pair","၂ ပွဲစီ ဇယားတစ်ပုံ"],["league","လိဂ်တစ်ခုစီ ဇယားတစ်ပုံ"]],
 resultsV2:[["one","မူရင်းကတ် + ဂိုးရလဒ် တစ်ပွဲတစ်ပုံ"],["pair","၂ ပွဲကို PNG တစ်ပုံ"],["league","လိဂ်တစ်ခုလျှင် တစ်ပုံ"]],
 previews:[["one","တစ်ပွဲတစ်ပုံ"],["two","၂ ပွဲ တစ်ပုံ"]],
  previewsV2:[["one","တစ်ပွဲတစ်ပုံ"],["pair","၂ ပွဲ တစ်ပုံ"],["triple","၃ ပွဲ တစ်ပုံ"]],
  previewsV3:[["one","တစ်ပွဲတစ်ပုံ"],["pair","၂ ပွဲ တစ်ပုံ"],["triple","၃ ပွဲ တစ်ပုံ"]],
  previewsV4:[["one","တစ်ပွဲတစ်ပုံ"],["pair","၂ ပွဲ တစ်ပုံ"],["triple","၃ ပွဲ တစ်ပုံ"]],
 specials:[["one","တစ်ပွဲတစ်ပုံ"],["two","၂ ပွဲ တစ်ပုံ"]],
 results:[["one","ပွဲအားလုံး တစ်ပုံ"],["two","ပွဲအားလုံး ၂ ပုံ"],["pair","၂ ပွဲကို PNG တစ်ပုံ"],["league","လိဂ်တစ်ခုလျှင် တစ်ပုံ"]],
 ai:[["one","VIP / Bookies / AI ဇယား တစ်ပုံ"],["two","ဇယားကို PNG ၂ ပုံခွဲ"],["pair","၂ ပွဲကို PNG တစ်ပုံ"],["league","လိဂ်တစ်ခုလျှင် တစ်ပုံ"]],
 news:[["one","တစ်ပုဒ်တစ်ပုံ"],["two","သတင်း ၂ ပုဒ် တစ်ပုံ"]]
};
const layoutDefaults={odds:"two",oddsV2:"two",oddsCards:"one",previews:"one",previewsV2:"pair",previewsV3:"one",previewsV4:"one",specials:"one",results:"one",resultsV2:"one",ai:"one",news:"one"};
let sectionLayouts={...layoutDefaults};
try{const from=JSON.parse(localStorage.getItem("fc-frame-section-layout-v1")||"{}");for(const k of TYPES)if(layoutOptions[k].some(opt=>opt[0]===from[k]))sectionLayouts[k]=from[k];}catch(e){console.warn("Frame layouts read",e);}
function initSectionLayouts(){
 const host=$("sectionLayoutSettings");if(!host)return;host.replaceChildren();
 for(const k of TYPES){
  const label=document.createElement("label"),select=document.createElement("select");
  label.textContent=SECTION[k];select.dataset.frameSection=k;
  for(const [value,title] of layoutOptions[k])select.add(new Option(title,value));
  select.value=sectionLayouts[k];
  select.onchange=()=>{sectionLayouts[k]=select.value;localStorage.setItem("fc-frame-section-layout-v1",JSON.stringify(sectionLayouts));status(SECTION[k]+" PNG ပုံခွဲပုံစံ သိမ်းပြီး");};
  label.append(select);host.append(label);
 }
}

const frames=()=>state?.frames||[];
const frame=id=>frames().find(f=>f.id===id);
const assigned=(id,k)=>state.placements[k]?.includes(id);
const used=id=>TYPES.filter(k=>assigned(id,k));
const status=(msg,error=false)=>{const e=$("status");e.textContent=msg;e.dataset.error=error?"1":"0";};
function clearExportPreview(){
 const preview=$("downPreviewImage"),old=preview.dataset.url;
 if(old)URL.revokeObjectURL(old);
 delete preview.dataset.url;preview.removeAttribute("src");preview.hidden=true;
 $("previewExportPlaceholder").hidden=false;
 const link=$("downloadLink");link.hidden=true;link.removeAttribute("href");
}
async function waitFor(check,timeout=60000){const start=Date.now();for(;;){try{const x=check();if(x)return x;}catch{}if(Date.now()-start>timeout)throw Error("Frame Export Engine မဖွင့်နိုင်ပါ။ Internet ပြန်စစ်ပြီး Refresh လုပ်ပါ။");await new Promise(r=>setTimeout(r,200));}}
const dbOpen=()=>new Promise((ok,bad)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("config"))r.result.createObjectStore("config");};r.onsuccess=()=>ok(r.result);r.onerror=()=>bad(r.error);});
async function dbRead(){const d=await dbOpen();return new Promise((ok,bad)=>{const t=d.transaction("config"),r=t.objectStore("config").get("main");r.onsuccess=()=>ok(r.result||null);r.onerror=()=>bad(r.error);t.oncomplete=()=>d.close();});}
async function dbWrite(value,backup=null){const d=await dbOpen();return new Promise((ok,bad)=>{const t=d.transaction("config","readwrite");const store=t.objectStore("config");if(backup){const r=store.get("pre-assignment-repair-20261229");r.onsuccess=()=>{if(!r.result)store.put(copy(backup),"pre-assignment-repair-20261229");};}store.put(copy(value),"main");t.oncomplete=()=>{d.close();ok();};t.onerror=()=>bad(t.error);});}
function normalize(){
 if(!state||state.version!==2||!Array.isArray(state.frames))state={version:2,frames:[],selected:{},placements:{}};
 state.placements=state.placements&&typeof state.placements==="object"?state.placements:{};
 state.selected=state.selected&&typeof state.selected==="object"?state.selected:{};
 const w=home.contentWindow;
 for(const id of IDS)if(!frame(id)){const original=w.FutureCodeProfessionalFrames.getFrame(id);if(original)state.frames.push(original);}
 for(const f of state.frames){
  if(typeof f.downloadName!=="string")f.downloadName=f.name||"Frame";
  f.watermark=window.FCWatermark.settings(f);
 }
  if(state.frames.length>130)throw Error("Frame အရေအတွက် ၁၃၀ ကျော်ပါသည်။");
 for(const k of TYPES){state.placements[k]=[...new Set((Array.isArray(state.placements[k])?state.placements[k]:[]).filter(id=>!!frame(id)))];
  if(!assigned(state.selected[k],k))state.selected[k]="none";}
}
// Recover missing section links without ever replacing frame artwork, names or settings.
// Older migration flags may survive a stale/empty IndexedDB workspace.
const assignmentRepairKey="fc-frame-recover-assignments-20261229-v3";
function defaultAssignments(){
 const oddsIds=frames().filter(f=>f.builtin&&f.id.startsWith("odds-")&&f.id!=="odds-v2-classic").map(f=>f.id);
 return {
  odds:oddsIds,oddsCards:oddsIds,
  previews:frames().filter(f=>f.builtin&&f.id.startsWith("preview-")&&!["preview-v2-blue","preview-v3-gold","preview-v4-red-gold"].includes(f.id)).map(f=>f.id),
  previewsV2:["preview-v2-blue"],results:frames().filter(f=>f.builtin&&f.id.startsWith("results-")&&f.id!=="results-v2-classic").map(f=>f.id),
  ai:frames().filter(f=>f.builtin&&f.id.startsWith("ai-")).map(f=>f.id),
  news:["news-journal"],specials:["special-choice"]
 };
}
function restoreMissingPlacements(force=false){
 let chosen={};try{chosen=JSON.parse(localStorage.getItem("fc-frame-download-multi-v1")||"{}")||{};}catch{}
 const defaults=defaultAssignments();
 const missing=ACTIVE_TYPES.filter(k=>defaults[k]?.some(id=>frame(id))&&!defaults[k].some(id=>assigned(id,k)));
 // Automatic repair only for widespread assignment loss. A single intentionally
 // emptied section remains unchanged; the owner can use the explicit repair button.
 if(!force&&(localStorage.getItem(assignmentRepairKey)||missing.length<2))return 0;
 let count=0;
 for(const k of ACTIVE_TYPES){
  const listed=Array.isArray(chosen[k]?.frames)?chosen[k].frames:[];
  // Restore original links in broken sections, plus specifically remembered custom links.
  const original=force||missing.includes(k)?defaults[k]||[]:[];
  for(const id of [...original,...listed])if(frame(id)&&!assigned(id,k)){
   state.placements[k].push(id);count++;
  }
  if(state.selected[k]==="none"&&state.placements[k].length&&(force||missing.includes(k)))state.selected[k]=state.placements[k][0];
 }
 return count;
}
async function repairAssignments(){
 if(working||!state)return;
 const latest=await dbRead();if(latest){state=latest;normalize();}
 // The owner explicitly requests recovery; preserve a pre-repair snapshot once.
 const before=copy(state),count=restoreMissingPlacements(true);
 if(!count){status("မူရင်း Frame ချိတ်ဆက်မှုများ ရှိပြီးသားပါ။");return;}
 await dbWrite(state,before);
 localStorage.setItem(assignmentRepairKey,"1");
 await Promise.all([home.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace(),
                    odds.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace()]);
 state=await dbRead();normalize();renderList();renderEditor();renderExportControls();
 status("Frame ချိတ်ဆက်မှု "+count+" ခု ပြန်ရပါပြီ။ မူရင်း Banner / Logo / Watermark မပြောင်းပါ။");
}
 async function restoreCustomerFrames(){
  const k=$("restoreSection").value,all=frames().filter(f=>!f.builtin&&(f.topImage||f.bottomImage));
  if(!all.length){status("Browser ထဲမှာ ပြန်ချိတ်နိုင်သည့် Custom Banner Frame မတွေ့ပါ။ Backup Import ရှိလျှင် သုံးပါ။",true);return;}
  const missing=all.filter(f=>!assigned(f.id,k));
  if(!missing.length){status(SECTION[k]+" ထဲမှာ သိမ်းထားသော Customer Banner အားလုံး ရှိပြီးသားပါ။");return;}
  if(!confirm(SECTION[k]+" Section သို့ Customer Banner "+missing.length+" ခု ပြန်ချိတ်မလား? မူရင်းပုံ/Frame မဖျက်ပါ။"))return;
  for(const f of missing)state.placements[k].push(f.id);
  await save(SECTION[k]+" အတွက် Custom Banner "+missing.length+" ခု ပြန်ချိတ်ပြီးပါပြီ။");
 }
 function assignNewV2(){
 if(localStorage.getItem("fc-new-v2-sections-assigned-v1"))return false;
 let changed=false;
 for(const [key,id] of [["resultsV2","results-v2-classic"],["oddsV2","odds-v2-classic"]]){
  if(frame(id)&&!state.placements[key].length){state.placements[key].push(id);state.selected[key]=id;changed=true;}
 }
 localStorage.setItem("fc-new-v2-sections-assigned-v1","1");
 return changed;
}
// V4 uses a separate default frame and does not modify V3 or its saved assignments.
function assignPreviewV4(){
 if(localStorage.getItem("fc-preview-v4-assignment-v1"))return false;
 const id="preview-v4-red-gold";if(!frame(id))return false;
 if(!assigned(id,"previewsV4"))state.placements.previewsV4.push(id);
 state.selected.previewsV4=id;
 localStorage.setItem("fc-preview-v4-assignment-v1","yes");return true;
}

function assignPreviewV3(){
 if(localStorage.getItem("fc-preview-v3-assignment-v1"))return false;
 const id="preview-v3-gold";if(!frame(id))return false;
 if(!assigned(id,"previewsV3"))state.placements.previewsV3.push(id);
 state.selected.previewsV3=id;
 localStorage.setItem("fc-preview-v3-assignment-v1","yes");return true;
}
function assignPreviewV2(){
 if(localStorage.getItem("fc-preview-v2-assignment-v1"))return false;
 const id="preview-v2-blue";if(!frame(id))return false;
 if(!assigned(id,"previewsV2"))state.placements.previewsV2.push(id);
 state.selected.previewsV2=id;
 localStorage.setItem("fc-preview-v2-assignment-v1","yes");return true;
}
function assignReferenceRed(){
 if(localStorage.getItem("fc-red-reference-assignment-v1"))return false;
 const id="odds-burmese-red";if(frame(id)&&!assigned(id,"odds"))state.placements.odds.push(id);
 localStorage.setItem("fc-red-reference-assignment-v1","yes");return true;
}
function migrateOddsCardsAssignment(){
  // Make every existing odds frame, including BCF and Best Your Choice, usable
  // as a branded skin for the independent Myanmar odds-card layout.
  if(localStorage.getItem("fc-odds-cards-assignments-v1"))return false;
  const ids=(state.placements.odds||[]).filter(id=>!!frame(id));
  const fallback=frames().filter(f=>f.id.startsWith("odds-")).map(f=>f.id);
  state.placements.oddsCards=[...new Set([...(state.placements.oddsCards||[]),...ids,...fallback])];
  if(!state.placements.oddsCards.length)return false;
  state.selected.oddsCards=state.placements.oddsCards.includes("odds-bcf")?"odds-bcf":state.placements.oddsCards[0];
  localStorage.setItem("fc-odds-cards-assignments-v1","yes");
  return true;
 }
 function upgradeOddsBanners(){
 if(localStorage.getItem("fc-odds-banner-default-height-v1"))return false;
 let changed=false;
 for(const f of frames()){
  if(f.builtin&&f.id.startsWith("odds-")&&f.id!=="odds-burmese-red"&&
     f.top===110&&f.bottom===75&&!f.topImage&&!f.bottomImage){
   // Reference frame ribbons were too narrow relative to exported rows.
   f.top=160;f.bottom=110;changed=true;
  }
 }
 localStorage.setItem("fc-odds-banner-default-height-v1","yes");
 return changed;
}
function migrateAssignments(){
 if(localStorage.getItem("fc-workspace-assignments-v1"))return false;
 let changed=false;
 for(const f of frames()){const k=f.id==="preview-v4-red-gold"?"previewsV4":f.id==="preview-v3-gold"?"previewsV3":f.id==="odds-v2-classic"?"oddsV2":f.id==="results-v2-classic"?"resultsV2":f.id.startsWith("odds-")?"odds":f.id.startsWith("preview-")?"previews":f.id.startsWith("results-")?"results":f.id.startsWith("ai-")?"ai":f.id==="news-journal"?"news":f.id==="special-choice"?"specials":null;
  if(k&&!assigned(f.id,k)){state.placements[k].push(f.id);changed=true;}}
 localStorage.setItem("fc-workspace-assignments-v1","yes");return changed;
}
async function readyEngines(){
 await waitFor(()=>home.contentWindow?.FutureCodeNewsPalette&&home.contentWindow?.FutureCodeNewsFrameExport?.renderDraft&&home.contentWindow?.FutureCodeProfessionalFrames?.ready&&home.contentWindow?.FutureCodeFramePreview?.render&&home.contentWindow?.FutureCodePreviewV2?.render&&(isPaused("previewsV3")||home.contentWindow?.FutureCodePreviewV3?.render)&&(isPaused("previewsV4")||home.contentWindow?.FutureCodePreviewV4?.render)&&(isPaused("resultsV2")||home.contentWindow?.FutureCodeResultsV2?.renderCanvas)&&home.contentWindow?.FutureCodeResultsFrames?.makePng&&home.contentWindow?.FutureCodeAiBulkExport?.renderBlob&&home.contentWindow?.FutureCodeFrameZip?.Archive);
 await home.contentWindow.FutureCodeProfessionalFrames.ready;
 await waitFor(()=>odds.contentWindow?.FutureCodeProfessionalFrames?.ready&&odds.contentWindow?.FutureCodeTableOddsFrames?.draw&&(isPaused("oddsV2")||odds.contentWindow?.FutureCodeOddsV2?.renderCanvas)&&odds.contentWindow?.FutureCodeBurmeseRedOddsFrame?.draw&&odds.contentWindow?.FutureCodeFrameEditor?.getOddsSheet);
 await odds.contentWindow.FutureCodeProfessionalFrames.ready;
}
function reloadOne(el){return new Promise(ok=>{el.addEventListener("load",ok,{once:true});const u=new URL(el.src,location.href);u.searchParams.set("workspaceReload",String(Date.now()));el.src=u.href;});}
async function save(message){
  if(working)throw Error("Download ဆောင်ရွက်နေချိန် Frame မပြင်ပါနှင့်။");
  normalize();await dbWrite(state);
  // Refresh renderer state from IndexedDB without reloading an iframe with stale data.
  await Promise.all([home.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace(),
                     odds.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace()]);
  state=await dbRead();normalize();renderList();renderEditor();renderExportControls();
  status(message||"Frame Settings သိမ်းပြီးပါပြီ။");
}
async function dataFetch(url){
 const w=home.contentWindow,reader=w.FootballData?.fetch||w.fetch.bind(w);
 const r=await reader(new URL(url,w.document.baseURI).href,{cache:"no-store"});if(!r.ok)throw Error(url+" HTTP "+r.status);return r.json();
}
async function loadData(){
 // Opening odds may be published before previews; always use the current Myanmar day.
 date=new Date(Date.now()+390*60000).toISOString().slice(0,10);
 const report=await dataFetch("./data/today.json").catch(()=>null);
 const data=report?.published&&report.reportDate===date&&Array.isArray(report.matches)?report:{reportDate:date,matches:[],published:false};
 published=data;
 try{await home.contentWindow.FutureCodeTipScores?.load(date,(home.contentWindow.FootballData?home.contentWindow.FootballData.fetch:home.contentWindow.fetch.bind(home.contentWindow)));}catch(e){console.info("Today's tips not yet available",e);}
 // Never export yesterday's editorial material or odds under today's date.
 oddsData=null;
 try{
  const sheet=await dataFetch("./data/odds/"+encodeURIComponent(date)+".json");
  if(sheet.reportDate!==date||!Array.isArray(sheet.matches)||!sheet.matches.length)throw Error("ပေါက်ကြေးရက်စွဲ / ပွဲစာရင်း မကိုက်ညီပါ");
  const rows=sheet.matches.map(m=>({...m}));
  const quote=q=>typeof q==="string"&&/^(?:-\d+|\d+[+-]\d+|\d+=|ဒဲ့)$/.test(q.trim())?q.trim():"";
  try{
   const latest=await dataFetch("./data/odds/evening/"+encodeURIComponent(date)+".json");
   if(latest.reportDate===date&&Array.isArray(latest.matches)){
    const byRow=new Map();
    for(const x of latest.matches){const n=Number(x.row);if(Number.isSafeInteger(n)&&n>0&&!byRow.has(n))byRow.set(n,x);}
    for(const [i,m] of rows.entries()){
     const x=byRow.get(Number(m.pdfRow||m.number||i+1));
     if(!x||["league","home","away","upperTeam","kickoffDisplay"].some(k=>String(x[k]??"")!==String(m[k]??"")))continue;
     if(String(x.morningBodyOdds)!==String(m.bodyOdds)||String(x.morningGoalTotalOdds)!==String(m.goalTotalOdds))continue;
     m.currentBodyOdds=quote(x.eveningBodyOdds)||m.currentBodyOdds;
     m.currentGoalTotalOdds=quote(x.eveningGoalTotalOdds)||m.currentGoalTotalOdds;
     if(m.myanmarOdds)m.myanmarOdds={...m.myanmarOdds,currentBodyOdds:m.currentBodyOdds,currentGoalTotalOdds:m.currentGoalTotalOdds};
    }
   }
  }catch(e){console.info("No matching evening supplement; retain published current odds",e);}
  oddsData={...sheet,matches:rows};
  // Render the same dated sheet into the DOM capture iframe, including current quotes.
  const sync=odds.contentWindow.FutureCodeOddsWorkspace?.setSheet;
  if(typeof sync==="function")sync(oddsData);
 }catch(e){console.warn("Published odds missing for "+date,e);}
 const yesterday=home.contentWindow.FutureCodeResultsFrames.yesterdayYangon();
 await Promise.all([
  dataFetch("./data/archive/"+yesterday+".json").then(x=>{archive=x.published?x:{matches:[]};}).catch(()=>{archive={matches:[]};}),
  dataFetch("./data/news/latest.json").then(x=>{news=x;}).catch(()=>{news={items:[]};})
 ]);
 $("reportDate").textContent=date+" · ပွဲကြို "+data.matches.length+" ပွဲ · ပေါက်ကြေး "+(oddsData?.matches?.length||0)+" ပွဲ";
}
// Score exports cover the complete owner odds sheet, independently of preview eligibility.
function aiExportRows(){
 const previews=published?.matches||[];
 if(!oddsData||oddsData.reportDate!==published?.reportDate)return previews;
 const originals=new Map(previews.filter(m=>m?.fixtureId).map(m=>[m.fixtureId,m]));
 const seen=new Set(),rows=[];
 for(const m of oddsData.matches||[]){
  if(!m?.fixtureId||!m.canonicalHome||!m.canonicalAway||seen.has(m.fixtureId))continue;
  seen.add(m.fixtureId);
  rows.push(originals.get(m.fixtureId)||{...m,home:m.canonicalHome,away:m.canonicalAway});
 }
 for(const m of previews)if(!m.fixtureId||!seen.has(m.fixtureId))rows.push(m);
 return rows.length>=previews.length?rows:previews;
}
const rawData=k=>isPaused(k)?[]:k==="ai"?aiExportRows():k==="previewsV2"?(published?.matches||[]).filter(m=>m.eligibleForPreview===true&&Boolean(str(m.previewV2Summary)&&str(m.previewV2Selection))):k==="previews"?(published?.matches||[]).filter(m=>m.eligibleForPreview===true&&Boolean(str(m.dailyPreviewText))):k==="previewsV4"?(published?.matches||[]).filter(m=>m.eligibleForPreview===true&&home.contentWindow?.FutureCodePreviewV4?.eligible(m)):k==="previewsV3"?(published?.matches||[]).filter(m=>m.eligibleForPreview===true&&home.contentWindow?.FutureCodePreviewV3?.eligible(m)):(k==="odds"||k==="oddsCards"||k==="oddsV2")?(oddsData?.matches||[]):k==="results"||k==="resultsV2"?(archive?.matches||[]).filter(m=>m.status==="finished"&&/^\d+\s*[-:]\s*\d+$/.test(m.finalScore||"")):k==="news"?(news?.items||[]):k==="specials"?(published?.matches||[]).filter(m=>m.eligibleForPreview===true&&m.specialChoice===true&&Boolean(m.specialAnalysisParagraphs?.length)):(published?.matches||[]);
const matchId=m=>m.fixtureId||m.id||m.home+"-"+m.away;
const matchLabel=m=>m.title||((m.homeDisplay||m.home||"")+" VS "+(m.awayDisplay||m.away||""));
function showList(){
 const k=$("librarySection").value,q=str($("search").value).toLowerCase(),host=$("frameList");host.replaceChildren();
 for(const f of frames())if((k==="all"||assigned(f.id,k))&&(!q||(f.name+" "+f.id).toLowerCase().includes(q))){
  const row=document.createElement("button");row.className="frame-row"+(f.id===currentId?" active":"");
  const color=document.createElement("i");color.className="swatch";color.style.background=goodColor(f.color);
  const details=document.createElement("span"),title=document.createElement("strong"),tags=document.createElement("small");
  title.textContent=f.name;tags.textContent=used(f.id).map(s=>SECTION[s]).join(" · ")||"Section မသတ်မှတ်ရသေး";
  details.append(title,tags);row.append(color,details);row.onclick=()=>select(f.id);host.append(row);
 }
 $("frameCount").textContent=String(host.childElementCount);
}
function paletteApi(){return home.contentWindow.FutureCodeNewsPalette;}
function readNewsColors(){return Object.fromEntries(Object.keys(paletteApi()?.fields||{}).map(k=>[k,$("newsColor-"+k).value]));}
function fillNewsColors(colors){for(const k of Object.keys(paletteApi()?.fields||{}))if($("newsColor-"+k))$("newsColor-"+k).value=colors[k];updateColorContrast();}
function updateColorContrast(){const api=paletteApi();if(!api||!$("newsColorContrast"))return;const c=readNewsColors(),ratios=[api.contrast(c.masthead,c.background),api.contrast(c.bodyText,c.leadPanel),api.contrast(c.bodyText,c.articlePanel),api.contrast(c.headline,c.glow)];$("newsColorContrast").textContent=ratios.every(r=>r>=4.5)?"စာသားနှင့် နောက်ခံ ကွဲပြားမှု ကောင်းသည်။":"ရွေးထားသော စာသား/နောက်ခံ အချို့ ရောနေပါသည်။ စာဖတ်ရလွယ်အောင် အရောင်ပြောင်းနိုင်ပါသည်။";}
function initNewsColors(){
 const api=paletteApi();if(!api||$("newsColorSettings"))return;
 const group=document.createElement("fieldset");group.id="newsColorSettings";group.style.cssText="border:1px solid #638095;padding:16px;margin:18px 0;border-radius:10px";
 const legend=document.createElement("legend");legend.textContent="ဘောလုံးသတင်း · အရောင် တစ်ခုချင်း ရွေးရန်";group.append(legend);
 const grid=document.createElement("div");grid.className="field-grid";
 for(const [key,title] of Object.entries(api.fields)){
  const label=document.createElement("label"),input=document.createElement("input");input.type="color";input.id="newsColor-"+key;input.setAttribute("aria-label",title);input.addEventListener("input",()=>{updateColorContrast();schedulePreview();});label.textContent=title;label.append(input);grid.append(label);
 }
 const reset=document.createElement("button");reset.type="button";reset.id="newsColorsAuto";reset.textContent="Theme နှင့် လိုက်ဖက်သော အရောင်များ ပြန်ရွေးမယ်";reset.onclick=()=>{fillNewsColors(api.defaults(goodColor($("frameColor").value)));schedulePreview();};
 const hint=document.createElement("p");hint.id="newsColorContrast";hint.style.fontSize="12px";
 const note=document.createElement("p");note.textContent="အရောင်ရွေးတိုင်း သတင်းပုံနမူနာ ပြောင်းပါမည်။ Download တွင် အသုံးပြုရန် ပြင်ဆင်ချက် သိမ်းမယ် ကိုနှိပ်ပါ။";note.style.cssText="font-size:12px;color:#bcd1df";
 group.append(grid,reset,hint,note);$("editorForm").querySelector(".field-grid").after(group);
}
let previewSequence=0,previewTimer=0;
function realPreview(){
 const token=++previewSequence,prior=frame(currentId),id=currentId,creating=isNew;
 if(!prior&&!creating)return;
 const w=home.contentWindow,api=w?.FutureCodeProfessionalFrames;
 if(!api?.renderSample)return;
 const urls=[];
 const config={...(prior||{id:"draft-preview",name:"Frame အသစ်",topImage:"",bottomImage:"",builtin:false}),
  name:str($("frameName").value)||prior?.name||"Frame",
  color:goodColor($("frameColor").value),newsColors:readNewsColors(),newsPaletteTheme:goodColor($("frameColor").value),
  top:Number($("frameTop").value)||0,bottom:Number($("frameBottom").value)||0,
  fit:$("frameFit").value||"contain"};
 config.watermark=watermarkDraft();
 const logoFile=$("wmFile").files[0];
 if(logoFile&&!watermarkRemoved){config.watermark.image=URL.createObjectURL(logoFile);urls.push(config.watermark.image);}
 for(const [id,key] of [["frameTopFile","topImage"],["frameBottomFile","bottomImage"]]){
  const file=$(id).files[0];if(file){config[key]=URL.createObjectURL(file);urls.push(config[key]);}
 }
 const newsMode=assigned(currentId,"news")||$("librarySection").value==="news"||!!$("scopeChecks").querySelector('input[value="news"]:checked');
 const story=news?.items?.find(s=>s.image&&!/crest|လိုဂို/i.test(s.imageAlt||""))||news?.items?.find(s=>s.image);
 const render=newsMode&&story&&w.FutureCodeNewsFrameExport?.renderDraft?w.FutureCodeNewsFrameExport.renderDraft(story,config):api.renderSample(config);
 render.then(async canvas=>{
  if(token!==previewSequence||currentId!==id||isNew!==creating)return;
  await window.FCWatermark.draw(canvas,config);
  if(token!==previewSequence||currentId!==id||isNew!==creating)return;
  $("previewImage").src=canvas.toDataURL("image/png");
  $("previewImage").hidden=false;$("previewMock").hidden=true;
 }).catch(err=>{if(token===previewSequence){console.warn("Frame preview",err);status("Preview မရပါ — "+err.message,true);}})
 .finally(()=>urls.forEach(url=>URL.revokeObjectURL(url)));
}
function schedulePreview(){
 clearTimeout(previewTimer);previewTimer=setTimeout(realPreview,140);
}
function showEditor(){
 const f=frame(currentId);$("emptyFrame").hidden=!!f||isNew;$("editorForm").hidden=!(f||isNew);
  $("frameSettingsTitle").textContent=isNew?"Frame အသစ်တိုးရန်":"Frame Settings";
  $("frameCreateHelp").hidden=!isNew;
  if(isNew){const section=$("librarySection").value;
   $("frameCreateHelp").textContent="အဆင့် ၁ — Frame နာမည်ရေးပါ။ အဆင့် ၂ — Top/Bottom Banner တင်ပါ။ အဆင့် ၃ — အောက်မှာ အသုံးပြုမည့် Section ကို ရွေးပါ"+(section!=="all"?" ("+SECTION[section]+" ကို ကြိုရွေးထားပါတယ်)":"")+"။ အဆင့် ၄ — ‘＋ Frame အသစ် ထည့်သွင်းမယ်’ ကိုနှိပ်ပါ။";}
 if(!f&&!isNew)return;
 const v=f||{name:"",color:"#194b75",top:110,bottom:75,fit:"contain",topImage:"",bottomImage:""};watermarkRemoved=false;
 $("frameName").value=v.name;$("frameDownloadName").value=v.downloadName||v.name;$("frameDownloadName").dataset.customName=(v.downloadName&&v.downloadName!==v.name)?"1":"";$("frameColor").value=goodColor(v.color);
 initNewsColors();fillNewsColors(paletteApi().resolve(v));
 $("frameTop").value=v.top;$("frameBottom").value=v.bottom;$("frameFit").value=v.fit;
 $("frameTopFile").value=$("frameBottomFile").value=$("wmFile").value="";
 const wm=window.FCWatermark.settings(v);
 $("wmEnabled").checked=wm.enabled;$("wmPosition").value=wm.position;
 $("wmOpacity").value=String(wm.opacity);$("wmSize").value=String(wm.size);
 $("wmBlur").value=String(wm.blur);$("wmX").value=String(wm.x);$("wmY").value=String(wm.y);
 $("wmFileState").textContent=wm.image?"Logo သိမ်းထားပြီး · PNG/ZIP တွင် ထည့်နိုင်ပါသည်။":"Watermark Logo မတင်ရသေးပါ။";
 watermarkValues();
 $("topFileState").textContent=v.topImage?"ကိုယ်ပိုင်ပုံ ရှိသည်":"မူရင်း Banner / အရောင်";
 $("bottomFileState").textContent=v.bottomImage?"ကိုယ်ပိုင်ပုံ ရှိသည်":"မူရင်း Banner / အရောင်";
 $("scopeChecks").replaceChildren();
 for(const k of TYPES){
  const label=document.createElement("label"),input=document.createElement("input");
  label.className="scope";input.type="checkbox";input.value=k;input.checked=f?assigned(f.id,k):(isNew&&$("librarySection").value===k);
  label.append(input,document.createTextNode(SECTION[k]));$("scopeChecks").append(label);
 }
 $("deleteFrame").hidden=!f||f.builtin;
 $("unassignFrame").hidden=!f;
 $("saveFrame").textContent=isNew?"＋ Frame အသစ် ထည့်သွင်းမယ်":"ပြင်ဆင်ချက် သိမ်းမယ်";
 const p=$("previewMock");p.style.setProperty("--frame-color",goodColor(v.color));p.querySelector(".sample-name").textContent=v.name||"FRAME အသစ်";
 $("previewImage").hidden=true;p.hidden=false;schedulePreview();
}
function select(id){currentId=id;isNew=false;showList();showEditor();}
function renderList(){showList();}
function renderEditor(){showEditor();}
async function compress(file){
 if(!file)return null;
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8000000)throw Error("PNG/JPG/WEBP 8MB အောက်သာ ရွေးပါ။");
 const img=await createImageBitmap(file);
 if(img.width<250||img.height<40){img.close();throw Error("Banner အနည်းဆုံး 250×40 px ဖြစ်ရပါမည်။");}
 img.close();
 // FileReader stores the ORIGINAL file bytes. No 1800px downscale or lossy WebP pass.
 const data=await new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>bad(reader.error||Error("မူရင်း Banner မဖတ်နိုင်ပါ"));reader.readAsDataURL(file);});
 if(data.length>=12000000)throw Error("Banner data 12MB ကျော်နေပါသည်။");
 return data;
}
async function readLogo(file){
 if(!file)return null;
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8000000)throw Error("Watermark Logo အတွက် PNG/JPG/WebP 8 MB အောက်သာ ရွေးပါ။");
 const bitmap=await createImageBitmap(file);
 try{if(bitmap.width<32||bitmap.height<32)throw Error("Watermark Logo အနည်းဆုံး 32×32 px လိုအပ်ပါသည်။");}
 finally{bitmap.close();}
 const data=await new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>bad(reader.error||Error("Watermark Logo ဖတ်မရပါ"));reader.readAsDataURL(file);});
 if(data.length>=12000000)throw Error("Watermark Logo ဖိုင် ကြီးလွန်းပါသည်။");
 return data;
}
async function submit(){
 if(working)return;
 const prior=frame(currentId),fresh=isNew;
 if(!fresh&&!prior)throw Error("Frame ရွေးပါ။");
 const name=str($("frameName").value).slice(0,70),top=Number($("frameTop").value),bottom=Number($("frameBottom").value);
 if(!name)throw Error("Frame နာမည်ထည့်ပါ။");
 if(!Number.isFinite(top)||!Number.isFinite(bottom)||top<0||bottom<0||top>360||bottom>360||top+bottom>650)throw Error("Banner အမြင့် မမှန်ပါ။");
 if(fresh&&frames().length>=130)throw Error("Frame ၁၃၀ မျိုး ပြည့်နေပါပြီ။");
 const topImage=await compress($("frameTopFile").files[0]),bottomImage=await compress($("frameBottomFile").files[0]);
 const logo=await readLogo($("wmFile").files[0]);
 const id=fresh?"pro-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7):prior.id;
 const downloadName=str($("frameDownloadName").value).slice(0,100)||name;
  const item={...(prior||{id,builtin:false,topImage:"",bottomImage:""}),name,downloadName,color:goodColor($("frameColor").value),fit:["contain","cover","stretch"].includes($("frameFit").value)?$("frameFit").value:"contain",top:Math.round(top),bottom:Math.round(bottom)};
 item.newsColors=readNewsColors();item.newsPaletteTheme=item.color;
 item.watermark=watermarkDraft(logo!==null?logo:undefined);
 if(item.watermark.enabled&&!item.watermark.image)throw Error("Watermark ON ထားလျှင် Logo Upload လုပ်ပါ။");
 if(topImage!==null)item.topImage=topImage;if(bottomImage!==null)item.bottomImage=bottomImage;
 const scopes=[...$("scopeChecks").querySelectorAll("input:checked")].map(x=>x.value);
  if(fresh&&!scopes.length)throw Error("Frame အသစ်အတွက် Section အနည်းဆုံး ၁ ခု အမှန်ခြစ်ရွေးပါ။");
 if(fresh)state.frames.push(item);else Object.assign(prior,item);
 for(const k of TYPES){
  state.placements[k]=state.placements[k].filter(x=>x!==id);
  if(scopes.includes(k))state.placements[k].push(id);
  if(!scopes.includes(k)&&state.selected[k]===id)state.selected[k]="none";
  if(scopes.includes(k)&&state.selected[k]==="none")state.selected[k]=id;
 }
 isNew=false;currentId=id;await save((fresh?"Frame အသစ် ‘"+name+"’ ထည့်သွင်းပြီး။":"‘"+name+"’ ပြင်ဆင်ချက် သိမ်းပြီး။")+" Section Filter နှင့် Download Center မှာ အသုံးပြုနိုင်ပါပြီ။");
}
function resetBanner(field){const f=frame(currentId);if(!f)return;f[field]="";save("Banner ပုံဖြုတ်ပြီး။").catch(e=>status(e.message,true));}
function exportState(){const text=JSON.stringify(state,null,2),blob=new Blob([text],{type:"application/json"});
 const a=document.createElement("a"),url=URL.createObjectURL(blob);a.href=url;a.download="future-code-frame-editor-backup.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);}
async function importState(file){
 if(!file||file.size>100000000)throw Error("JSON Backup 100MB အောက်လိုပါသည်။");
 const v=JSON.parse(await file.text());if(v?.version!==2||!Array.isArray(v.frames)||v.frames.length>130||!v.placements||!v.selected)throw Error("Frame Studio Backup v2 မဟုတ်ပါ။");
 const seen=new Set();
 for(const f of v.frames){if(!f||!(/^[a-z0-9-]{2,60}$/.test(f.id))||seen.has(f.id)||!/^#[\da-f]{6}$/i.test(f.color||"")||String(f.topImage||"").length>=12000000||String(f.bottomImage||"").length>=12000000||
  (f.watermark?.image&&(!/^data:image\/(png|jpeg|webp);base64,/i.test(f.watermark.image)||f.watermark.image.length>=12000000)))throw Error("Frame Backup မမှန်ပါ");seen.add(f.id);}
 state=v;normalize();currentId=state.frames[0]?.id||"";await save("Backup Import ပြီးပါပြီ။");
}
function renderExportControls(){
 for(const opt of $("downSection").options){if(isPaused(opt.value)){opt.disabled=true;opt.hidden=true;}}
 if(isPaused($("downSection").value))$("downSection").value="all";
 clearExportPreview();
 const section=$("downSection").value,host=$("downFrame"),old=host.value;
 host.replaceChildren(new Option("သတ်မှတ်ထားသော Frame အားလုံး","all"));
 for(const f of frames().filter(x=>section==="all"?used(x.id).some(k=>!isPaused(k)):!isPaused(section)&&assigned(x.id,section)))host.add(new Option(f.name,f.id));
 host.value=[...host.options].some(x=>x.value===old)?old:"all";
 const amount=ACTIVE_TYPES.reduce((n,k)=>n+state.placements[k].length,0);
 $("assignmentCount").textContent=amount+" Section/Frame တွဲဖက်မှု ရှိပါသည်။";
 renderLeagueFilter();
 window.FCStudioMulti?.refresh?.();
}
function renderLeagueFilter(){
 const k=$("downSection").value,host=$("leagueFilter"),old=host.value;
 host.replaceChildren(new Option("အားလုံး","all"));
 if(k!=="all")for(const value of new Set(rawData(k).map(m=>m.league||m.category).filter(Boolean)))host.add(new Option(rawData(k).find(m=>(m.league||m.category)===value)?.leagueDisplay||odds.contentWindow.FutureCodeBurmeseRedOddsFrame?.leagueName?.({league:value})||value,value));
 host.value=[...host.options].some(x=>x.value===old)?old:"all";
 renderMatchFilter();
}
function renderMatchFilter(){
 clearExportPreview();
 const k=$("downSection").value,host=$("matchFilter"),old=host.value;
 host.replaceChildren(new Option("အားလုံး","all"));
 if(k!=="all")for(const m of rawData(k).filter(m=>$("leagueFilter").value==="all"||(m.league||m.category)===$("leagueFilter").value))host.add(new Option(matchLabel(m),matchId(m)));
 host.value=[...host.options].some(x=>x.value===old)?old:"all";
}
const combos=()=>{
 const k=$("downSection").value,id=$("downFrame").value;
 return (k==="all"?ACTIVE_TYPES:[k].filter(x=>!isPaused(x))).flatMap(section=>state.placements[section].filter(x=>id==="all"||x===id).map(x=>({section,frame:frame(x)})).filter(x=>x.frame));
};
function filtered(k){
 const all=rawData(k);
 // Mixed all-section ZIP has per-section records and no cross-section league filters.
 if($("downSection").value==="all")return all;
 return all.filter(m=>($("leagueFilter").value==="all"||(m.league||m.category)===$("leagueFilter").value)&&($("matchFilter").value==="all"||matchId(m)===$("matchFilter").value));
}
function setWorking(value){working=value;$("progressWrap").hidden=!value;
 document.querySelectorAll("button").forEach(e=>e.disabled=value);}
function publishBlob(blob,filename){
 if(savedURL)URL.revokeObjectURL(savedURL);savedURL=URL.createObjectURL(blob);
 const a=$("downloadLink");a.hidden=false;a.href=savedURL;a.download=filename;a.textContent="⬇ "+filename+" ("+Math.ceil(blob.size/1024)+" KB)";a.click();
}
function tab(which){
 const lib=which==="library";$("navLibrary").classList.toggle("active",lib);$("navDownloads").classList.toggle("active",!lib);
 $("libraryView").hidden=!lib;$("downloadsView").hidden=lib;
 if(!lib)renderExportControls();
}
window.FCStudio=Object.freeze({
 TYPES:ACTIVE_TYPES,SECTION,getState:()=>state,getHome:()=>home.contentWindow,getOdds:()=>odds.contentWindow,
 getReport:()=>published,getOddsData:()=>oddsData,getArchive:()=>archive,getNews:()=>news,getDate:()=>date,getRows:rawData,
 combos,filtered,status,setWorking,publishBlob,loadData,readyEngines,clearExportPreview,getSectionLayout:k=>sectionLayouts[k]||"one"
});
$("navLibrary").onclick=()=>tab("library");$("navDownloads").onclick=()=>tab("downloads");$("toDownloads").onclick=()=>tab("downloads");
$("search").oninput=renderList;$("librarySection").onchange=renderList;
 $("scopeAll").onclick=()=>{$("scopeChecks").querySelectorAll('input[type="checkbox"]').forEach(x=>x.checked=true);};
 $("scopeNone").onclick=()=>{$("scopeChecks").querySelectorAll('input[type="checkbox"]').forEach(x=>x.checked=false);};
 $("frameColor").oninput=()=>{$("previewMock").style.setProperty("--frame-color",goodColor($("frameColor").value));fillNewsColors(paletteApi().defaults(goodColor($("frameColor").value)));schedulePreview();};
 for(const input of ["frameTop","frameBottom","frameFit"])$(input).addEventListener("input",schedulePreview);
 for(const input of ["wmEnabled","wmPosition","wmOpacity","wmSize","wmBlur","wmX","wmY"]){
  $(input).addEventListener("input",()=>{watermarkValues();schedulePreview();});
 }
 $("wmFile").addEventListener("change",async()=>{
  const file=$("wmFile").files[0];
  if(!file){schedulePreview();return;}
  try{
   if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8000000)throw Error("Logo PNG/JPG/WebP 8MB အောက်သာ ရွေးပါ။");
   const bmp=await createImageBitmap(file);const w=bmp.width,h=bmp.height;bmp.close();
   if(w<32||h<32)throw Error("Watermark Logo အနည်းဆုံး 32×32 px လိုအပ်ပါသည်။");
   watermarkRemoved=false;$("wmEnabled").checked=true;
   $("wmFileState").textContent="Logo "+w+"×"+h+" px ရွေးပြီး · Save နှိပ်လျှင် သိမ်းမည်။";
   schedulePreview();
  }catch(err){$("wmFile").value="";status(err.message,true);schedulePreview();}
 });
 $("wmRemove").onclick=()=>{
  watermarkRemoved=true;$("wmFile").value="";$("wmEnabled").checked=false;
  $("wmFileState").textContent="Logo ဖြုတ်ရန် ရွေးထားပြီး · Save နှိပ်ပါ။";schedulePreview();
 };
 async function selectedBanner(side){
  const file=$(side==="top"?"frameTopFile":"frameBottomFile").files[0];
  if(!file){schedulePreview();return;}
  try{
   if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8000000)throw Error("PNG/JPG/WEBP 8MB အောက်သာ ရွေးပါ။");
   const image=await createImageBitmap(file);
   const w=image.width,h=image.height;image.close();
   if(w<250||h<40)throw Error("Banner အနည်းဆုံး 250×40 px ဖြစ်ရပါမည်။");
   const target=$(side==="top"?"frameTop":"frameBottom");
   target.value=String(Math.min(360,Math.max(1,Math.round(1200*h/w))));
   $(side==="top"?"topFileState":"bottomFileState").textContent=
      "မူရင်းပုံ "+w+"×"+h+" px · "+(file.size/1048576).toFixed(2)+" MB · အမြင့် auto သတ်မှတ်ပြီး";
   if(w<1200)status("Banner အကျယ် "+w+" px ဖြစ်နေသည်။ 1200 px သို့မဟုတ် ပိုကြီးသောပုံက ပိုကြည်ပါသည်။",true);
   schedulePreview();
  }catch(err){status(err.message,true);$(side==="top"?"frameTopFile":"frameBottomFile").value="";schedulePreview();}
 }
 $("frameTopFile").onchange=()=>selectedBanner("top");
 $("frameBottomFile").onchange=()=>selectedBanner("bottom");
 $("frameName").oninput=()=>{
  const prior=frame(currentId),previous=prior?.name||"Frame အသစ်";
  const filename=$("frameDownloadName");
  if(!filename.dataset.customName||filename.value===previous){filename.value=$("frameName").value;filename.dataset.customName="";}
  $("previewMock").querySelector(".sample-name").textContent=$("frameName").value;
 };
 $("frameDownloadName").oninput=()=>{$("frameDownloadName").dataset.customName="1";};
function beginNewFrame(){
   tab("library");isNew=true;currentId="";renderList();renderEditor();
   $("frameName").focus({preventScroll:true});
   $("frameSettingsPanel").scrollIntoView({behavior:"smooth",block:"start"});
   status("Frame အသစ် ဖန်တီးရန် နာမည်၊ Banner နှင့် Section ရွေးပြီး အောက်ဆုံးက ‘＋ Frame အသစ် ထည့်သွင်းမယ်’ ကိုနှိပ်ပါ။");
  }
  $("addFrame").onclick=beginNewFrame;
  $("addFrameFromList").onclick=beginNewFrame;
$("saveFrame").onclick=async()=>{try{await submit();}catch(e){status("Save မရပါ — "+e.message,true);}};
 $("wmApply").onclick=async()=>{try{await submit();status("Watermark နှင့် Frame Setting သိမ်းပြီး · PNG/ZIP Download မှာ သုံးနိုင်ပါပြီ။");}catch(e){status("Watermark Save မရပါ — "+e.message,true);}};
$("unassignFrame").onclick=async()=>{if(!currentId)return;try{for(const k of TYPES){state.placements[k]=state.placements[k].filter(x=>x!==currentId);if(state.selected[k]===currentId)state.selected[k]="none";}await save("Frame ကို Section အားလုံးမှ ဖြုတ်ထားပြီး။ မူရင်းပုံ မဖျက်ထားပါ။");}catch(e){status(e.message,true);}};
$("deleteFrame").onclick=async()=>{const f=frame(currentId);if(!f||f.builtin||!confirm(f.name+" ကို အပြီးဖျက်မလား?"))return;
 try{state.frames=state.frames.filter(x=>x.id!==f.id);for(const k of TYPES){state.placements[k]=state.placements[k].filter(x=>x!==f.id);if(state.selected[k]===f.id)state.selected[k]="none";}currentId=state.frames[0]?.id||"";await save("ကိုယ်ပိုင် Frame ဖျက်ပြီး");}catch(e){status(e.message,true);}};
$("removeTop").onclick=()=>resetBanner("topImage");$("removeBottom").onclick=()=>resetBanner("bottomImage");
$("restoreFrameAssignments").onclick=async()=>{try{await repairAssignments();}catch(e){status("Frame ပြန်ချိတ်မရပါ — "+e.message,true);}};
$("restoreCustomerFrames").onclick=async()=>{try{await restoreCustomerFrames();}catch(e){status("Frame ပြန်ချိတ်မရပါ — "+e.message,true);}};
 $("backup").onclick=exportState;$("importBackup").onchange=async e=>{try{await importState(e.target.files[0]);}catch(x){status(x.message,true);}e.target.value="";};
$("downSection").onchange=()=>{$("oddsModeWrap").hidden=!("all"===$("downSection").value||"odds"===$("downSection").value||"oddsCards"===$("downSection").value);renderExportControls();};$("oddsMode").onchange=clearExportPreview;$("leagueFilter").onchange=renderMatchFilter;
$("downFrame").onchange=clearExportPreview;$("matchFilter").onchange=clearExportPreview;
$("refreshData").onclick=async()=>{try{await loadData();renderExportControls();status("Published Data ပြန်ရယူပြီး။");}catch(e){status(e.message,true);}};
(async()=>{try{
 initSectionLayouts();
 status("မူလ Website Export Engine နှစ်ခု ဖွင့်နေသည်…");await readyEngines();
 state=await dbRead();const beforeRepair=state?copy(state):null;normalize();
 const migrated=migrateAssignments(),added=assignReferenceRed(),cardUpgrade=migrateOddsCardsAssignment(),
 bannerUpgrade=upgradeOddsBanners(),previewV2Added=assignPreviewV2(),previewV3Added=assignPreviewV3(),previewV4Added=assignPreviewV4(),newV2Added=assignNewV2(),
 recovered=restoreMissingPlacements();
 if(migrated||added||cardUpgrade||bannerUpgrade||previewV2Added||previewV3Added||previewV4Added||newV2Added||recovered){
  await dbWrite(state,recovered?beforeRepair:null);
  if(recovered)localStorage.setItem(assignmentRepairKey,"1");
  await Promise.all([home.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace(),
                     odds.contentWindow.FutureCodeProfessionalFrames.reloadWorkspace()]);
 }
 let loadFailure=null;try{await loadData();}catch(e){loadFailure=e;}
 currentId=state.frames[0]?.id||"";$("oddsModeWrap").hidden=false;renderList();renderEditor();renderExportControls();
 status(loadFailure?"Frame Editor ဖွင့်ပြီး၊ Published Data မရသေးပါ — "+loadFailure.message:"Frame Editor အဆင်သင့် — မူရင်း Frame နှင့် Data မဖျက်ထားပါ။",!!loadFailure);
 }catch(e){console.error("Frame Editor",e);status("Frame Editor ဖွင့်မရပါ — "+e.message,true);}})();
// Export engine is loaded by an ordered defer tag in frame-editor.html. Do not inject it asynchronously.
})();
