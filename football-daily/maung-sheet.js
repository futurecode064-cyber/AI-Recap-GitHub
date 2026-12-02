"use strict";
(()=>{
const $=id=>document.getElementById(id);
const resultMode=/\/maung-results(?:\.html)?$/.test(location.pathname);
if(resultMode)document.body.classList.add("ms-results-page");
let verifiedCount=0;

// Per-browser visual settings. Do not change the secure server-side edit permission.
const gridColumns=[
 {name:"No.",cls:"ms-no",min:38,max:90,defaultWidth:48},
 {name:"အချိန်",cls:"ms-time",min:80,max:170,defaultWidth:80},
 {name:"ဘော်ဒီ",cls:"ms-body",min:80,max:190,defaultWidth:90},
 {name:"အပေါ်အသင်း",cls:"ms-upper",min:180,max:480,defaultWidth:220},
 {name:"ရလဒ်",cls:"ms-result",min:65,max:150,defaultWidth:96},
 {name:"အောက်အသင်း",cls:"ms-lower",min:180,max:480,defaultWidth:220},
 {name:"ဂိုးပေါင်း",cls:"ms-total",min:85,max:200,defaultWidth:90},
 {name:"လိဂ်",cls:"ms-league",min:140,max:380,defaultWidth:140}
];
const headBgDefaults=["#062979","#e6171e","#062979","#062979","#e6171e","#062979","#e6171e","#062979"];
const headFgDefaults=Array(8).fill("#ffffff");
const paletteLabels=[
 ["paper","စာရွက် နောက်ခံ"],
 ["titleBackground","ရက်စွဲခေါင်းစဉ် နောက်ခံ"],
 ["titleText","ရက်စွဲခေါင်းစဉ် စာလုံး"],
 ["oddRow","ပွဲစဉ် အတန်း (၁၊ ၃၊ ၅...)"],
 ["evenRow","ပွဲစဉ် အတန်း (၂၊ ၄၊ ၆...)"],
 ["bodyText","ဇယား စာလုံးများ"],
 ["timeText","အချိန် စာလုံး"],
 ["oddsText","ဘော်ဒီ / ဂိုးပေါင်းကြေး"],
 ["resultText","FT ဂိုးရလဒ် စာလုံး"]
];
const originalPalette={
 paper:"#ffffff",titleBackground:"#ffffff",titleText:"#101010",
 oddRow:"#ffffff",evenRow:"#fafafa",bodyText:"#111111",
 timeText:"#124d7b",oddsText:"#d41421",resultText:"#111111"
};
const isHex=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v);
const gridStorageKey="fc-main-maung-grid-style-v1";
const defaultGridStyle=()=>({
 layoutVersion:2,color:"#c2c2c2",border:1,rowHeight:46,widths:gridColumns.map(x=>x.defaultWidth),
 headerBackgrounds:headBgDefaults.slice(),headerTextColors:headFgDefaults.slice(),
 palette:{...originalPalette}
});
const boundNumber=(v,min,max,fallback)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Math.round(Number(v)))):fallback;
function cleanGridStyle(input){
 const s=defaultGridStyle();
 if(!input||typeof input!=="object")return s;
 if(/^#[0-9a-f]{6}$/i.test(String(input.color||"")))s.color=input.color;
 s.border=boundNumber(input.border,1,6,1);
 if(input.layoutVersion===2)s.rowHeight=boundNumber(input.rowHeight,44,100,46);
 if(input.layoutVersion===2&&Array.isArray(input.widths))s.widths=gridColumns.map((x,i)=>boundNumber(input.widths[i],x.min,x.max,x.defaultWidth));
 if(Array.isArray(input.headerBackgrounds))s.headerBackgrounds=headBgDefaults.map((def,i)=>isHex(input.headerBackgrounds[i])?input.headerBackgrounds[i]:def);
 if(Array.isArray(input.headerTextColors))s.headerTextColors=headFgDefaults.map((def,i)=>isHex(input.headerTextColors[i])?input.headerTextColors[i]:def);
 if(input.palette&&typeof input.palette==="object"&&!Array.isArray(input.palette))
  for(const key of Object.keys(originalPalette))if(isHex(input.palette[key]))s.palette[key]=input.palette[key];
 return s;
}
let gridStyle=defaultGridStyle();
try{gridStyle=cleanGridStyle(JSON.parse(localStorage.getItem(gridStorageKey)||"null"));}catch{}
function applyGridStyle(){
 const paper=$("msExport"),table=paper.querySelector(".ms-table");
 paper.style.setProperty("--ms-grid-color",gridStyle.color);
 paper.style.setProperty("--ms-grid-weight",gridStyle.border+"px");
 paper.style.setProperty("--ms-row-height",gridStyle.rowHeight+"px");
 const p=gridStyle.palette;
 paper.style.setProperty("--ms-paper-bg",p.paper);
 paper.style.setProperty("--ms-title-bg",p.titleBackground);
 paper.style.setProperty("--ms-title-fg",p.titleText);
 paper.style.setProperty("--ms-row-odd",p.oddRow);
 paper.style.setProperty("--ms-row-even",p.evenRow);
 paper.style.setProperty("--ms-body-fg",p.bodyText);
 paper.style.setProperty("--ms-time-fg",p.timeText);
 paper.style.setProperty("--ms-odds-fg",p.oddsText);
 paper.style.setProperty("--ms-result-fg",p.resultText);
 table.querySelectorAll("thead th").forEach((th,i)=>{
  if(i>=gridColumns.length)return;
  th.style.setProperty("--ms-header-bg",gridStyle.headerBackgrounds[i]);
  th.style.setProperty("--ms-header-fg",gridStyle.headerTextColors[i]);
 });
 table.querySelectorAll("colgroup col").forEach((col,i)=>col.style.setProperty("width",gridStyle.widths[i]+"px","important"));
 const total=gridStyle.widths.reduce((sum,w)=>sum+w,0);
 paper.style.setProperty("--ms-inner-width",total+"px");
 paper.style.setProperty("width",(total+40)+"px","important");
 for(const prop of ["width","min-width","max-width"])table.style.setProperty(prop,total+"px","important");
 if(typeof editing!=="undefined"&&!editing)requestAnimationFrame(fitSheetText);
}
function saveGridStyle(){try{localStorage.setItem(gridStorageKey,JSON.stringify(gridStyle));}catch{}applyGridStyle();}
function updateGridReadouts(){
 $("msGridColor").value=gridStyle.color;
 $("msGridWeight").value=String(gridStyle.border);
 $("msGridWeightValue").textContent=gridStyle.border+" px";
 $("msRowHeight").value=String(gridStyle.rowHeight);
 $("msRowHeightValue").textContent=gridStyle.rowHeight+" px";
 gridColumns.forEach((x,i)=>{
  const input=$("msColumn"+i),out=$("msColumnValue"+i);
  if(input)input.value=String(gridStyle.widths[i]);
  if(out)out.textContent=gridStyle.widths[i]+" px";
  const bg=$("msHeadBg"+i),fg=$("msHeadFg"+i),preview=$("msHeadPreview"+i);
  if(bg)bg.value=gridStyle.headerBackgrounds[i];
  if(fg)fg.value=gridStyle.headerTextColors[i];
  if(preview){preview.style.backgroundColor=gridStyle.headerBackgrounds[i];preview.style.color=gridStyle.headerTextColors[i];}
 });
 for(const [key] of paletteLabels){const picker=$("msPalette"+key);if(picker)picker.value=gridStyle.palette[key];}
}
function initGridControls(){
 const holder=$("msColumnWidths");
 gridColumns.forEach((x,i)=>{
  const label=document.createElement("label"),title=document.createElement("span"),slider=document.createElement("input"),out=document.createElement("output");
  title.textContent=x.name;slider.type="range";slider.id="msColumn"+i;slider.min=x.min;slider.max=x.max;slider.step="1";
  out.id="msColumnValue"+i;label.append(title,slider,out);holder.append(label);
  slider.addEventListener("input",()=>{gridStyle.widths[i]=boundNumber(slider.value,x.min,x.max,x.defaultWidth);updateGridReadouts();saveGridStyle();});
 });
 const paletteGrid=$("msPaletteGrid"),headerGrid=$("msHeaderColorGrid");
 for(const [key,name] of paletteLabels){
  const label=document.createElement("label"),txt=document.createElement("span"),picker=document.createElement("input");
  label.className="ms-color-choice";txt.textContent=name;
  picker.type="color";picker.id="msPalette"+key;picker.value=gridStyle.palette[key];
  label.append(txt,picker);paletteGrid.append(label);
  picker.addEventListener("input",()=>{
   gridStyle.palette[key]=picker.value;saveGridStyle();
  });
 }
 gridColumns.forEach((col,i)=>{
  const cell=document.createElement("div");cell.className="ms-header-color-choice";
  const preview=document.createElement("span");preview.className="ms-color-preview";preview.id="msHeadPreview"+i;preview.textContent=col.name;
  cell.append(preview);
  for(const [type,labelText] of [["Bg","နောက်ခံ"],["Fg","စာလုံး"]]){
   const label=document.createElement("label"),picker=document.createElement("input");
   label.textContent=labelText;
   picker.id="msHead"+type+i;picker.type="color";
   picker.value=type==="Bg"?gridStyle.headerBackgrounds[i]:gridStyle.headerTextColors[i];
   label.append(picker);cell.append(label);
   picker.addEventListener("input",()=>{
    if(type==="Bg")gridStyle.headerBackgrounds[i]=picker.value;
    else gridStyle.headerTextColors[i]=picker.value;
    updateGridReadouts();saveGridStyle();
   });
  }
  headerGrid.append(cell);
 });
 $("msGridColor").addEventListener("input",e=>{gridStyle.color=e.target.value;updateGridReadouts();saveGridStyle();});
 $("msGridWeight").addEventListener("input",e=>{gridStyle.border=boundNumber(e.target.value,1,6,1);updateGridReadouts();saveGridStyle();});
 $("msRowHeight").addEventListener("input",e=>{gridStyle.rowHeight=boundNumber(e.target.value,52,100,64);updateGridReadouts();saveGridStyle();});
 $("msStyleReset").addEventListener("click",()=>{gridStyle=defaultGridStyle();updateGridReadouts();saveGridStyle();});
 updateGridReadouts();applyGridStyle();
}

const firstDate="2026-11-13";
const sample=[
["7:30 PM","1+70","ကိုမိုရိုစ်","ကွန်ဂို","2=","Africa Cup",false],
["7:30 PM","1+30","ဆီနီဂေါ","ဘူရွန်ဒီ","CLOSE","〃",false],
["7:30 PM","1+30","မိုဇမ်ဘစ်","အီသီယိုးပီးယား","2-50","〃",false],
["10:30 PM","-30","တူရကီ U21","ချက် U21","2-50","EURO U21",false],
["10:30 PM","2+60","ဂါဘွန်","လီဆိုသို","3+90","Africa Cup",false],
["10:30 PM","2+90","တောင်အာဖရိက","ကင်ညာ","CLOSE","〃",false],
["10:30 PM","1+20","ဘာကီနာဖာဆို","မော်ရီတေးနီးယား","CLOSE","〃",false],
["10:30 PM","1-60","တူနီးရှား","လစ်ဗျား","CLOSE","〃",false],
["10:30 PM","2+80","ကာပိုဗာဒီ","လိုင်ဘေးရီးယား","2-100","〃",false],
["10:30 PM","2+30","နိုင်ဂျီးရီးယား","တန်ဇန်းနီးယား","3+40","〃",false],
["10:45 PM","L-100","ပိုလန် U21","အိုင်ယာလန် U21","2-70","〃",false],
["11:30 PM","-20","မော်ဒိုဗာ","ကာဇက်စတန်","CLOSE","Nations LG",false],
["12:00 AM","-60","နယ်သာလန် U21 *","ဒိန်းမတ် U21","3+70","EURO U21",true],
["12:30 AM","-70","ပွန်ဖာရာဒီနာ","ကာစီရို","CLOSE","Spain RFEF",false],
["1:30 AM","1-10","ဒီဂျွန်","အော်လန်း","CLOSE","France Cup",false],
["1:30 AM","1-80","မာလီ","ရဝမ်ဒါ","2-50","Africa Cup",false],
["2:00 AM","-30","လီဂါနက်","ဘာဂို့စ်","2-40","La Liga 2",false],
["2:15 AM","1+20","နယ်သာလန် *","ဂရိ","3+10","Nations LG",false],
["2:15 AM","2+80","ဂျာမနီ","ဆားဘီးယား","3-50","〃",true],
["2:15 AM","2+30","စကော့တလန်","မြောက်မက်ဆီဒိုးနီးယား","3+60","〃",false],
["2:15 AM","1+60","ဆွစ်ဇာလန်","ဆလိုဗေးနီးယား","2-10","〃",true],
["2:15 AM","1-70","ဆလိုဗက်ကီးယား","ဖာရိုးကျွန်းစု","3+90","〃",false],
["2:15 AM","-30","လူဇင်ဘတ်","အက်စ်တိုးနီးယား","CLOSE","〃",false],
["2:15 AM","1+80","အိုက်စ်လန်","ဘူဂေးရီးယား","2-70","〃",true],
["2:15 AM","1+50","အန်ဒိုရာ","ဂျီဘရော်တာ","2+60","〃",false],
["2:15 AM","1-100","အဇာဘိုင်ဂျန်","လက်ချင်စတိန်း","2-60","〃",true],
["2:30 AM","1+90","မွန်တီဗီဒီယို","ရေးဆင်းကလပ်","2-100","Uruguaya",false],
["2:30 AM","2+40","ဆယ်တာဗီဂို","ဆယ်မန်ကာ","CLOSE","Spain Cup",true],
["2:45 AM","-40","ကတ်တလယ်လာ","တာရာဂိုနာ","2-100","Spain RFEF",true]
].map((r,i)=>({id:"sample-"+(i+1),time:r[0],body:r[1],upper:r[2],lower:r[3],total:r[4],league:r[5],upperIsAway:r[6],result:""}));
let rows=[],canEdit=false,editing=false,loadedDate="",savedRows=[],showingDraft=false;
const clone=a=>JSON.parse(JSON.stringify(a));
const day=()=>{const p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Yangon",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const o=Object.fromEntries(p.map(v=>[v.type,v.value]));return o.year+"-"+o.month+"-"+o.day;};
const dd=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(Date.UTC(y,m-1,d));};
const weekdays=["တနင်္ဂနွေ","တနင်္လာ","အင်္ဂါ","ဗုဒ္ဓဟူး","ကြာသပတေး","သောကြာ","စနေ"];
const titleDate=s=>{let d=dd(s);return "( "+String(d.getUTCDate()).padStart(2,"0")+"."+String(d.getUTCMonth()+1).padStart(2,"0")+"."+String(d.getUTCFullYear()).slice(-2)+" ) "+weekdays[d.getUTCDay()]+"နေ့ပွဲစဉ်များ";};
const clockToMin=s=>{let m=String(s||"").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);if(!m)return 999999;let h=Number(m[1])%12+(m[3].toUpperCase()==="PM"?12:0);return (h<12?h+24:h)*60+Number(m[2]);};
function timeFrom24(s){let m=String(s||"").match(/^(\d{1,2}):(\d{2})/);if(!m)return "—";let h=Number(m[1]);return String(h%12||12)+":"+m[2]+" "+(h>=12?"PM":"AM");}
const sortRows=rs=>rs.slice().sort((a,b)=>clockToMin(a.time)-clockToMin(b.time));
const draftKey=date=>"fc-main-maung-draft-v1:"+date;
const isDitto=x=>x==="〃"||x==="Ⅱ"||x==="II";
const isClosed=x=>/^(CLOSE|ပိတ်)$/i.test(String(x||"").trim());
const formatOdds=value=>{
 const raw=String(value??"").trim();
 if(isClosed(raw))return "CLOSE";
 return raw.replace(/([+-])(\d+)$/,(_,sign,digits)=>{
  const n=Number(digits);if(n%10!==5)return sign+String(n);const rounded=sign==="-"?n+5:n-5;return rounded===0?"=":sign+String(rounded);
 });
};
const leagueLabels={
 "အင်္ဂလန် ပရီးမီးယားလိဂ်":"Premier",
 "အီတလီ ကိုပါဖလား":"Coppa Italia",
 "စပိန် လာလီဂါ":"La Liga 1",
 "ဂျာမန်ပိုကယ် ဖလား":"DFB Pokal",
 "စကော့တလန် ပရီးမီးယားရှစ်":"Scottish Premiership",
 "ပေါ်တူဂီ လိဂ် 2":"Portugal 2",
 "ဆိုက်ပရပ်လိဂ် 1":"Cyprus 1"
};
const formatLeague=value=>leagueLabels[String(value||"").trim()]||String(value||"");
const formatClock=value=>String(value||"").trim().replace(/^(\d{1,2}):(\d{1,2})\s*(am|pm)$/i,(_,h,m)=>h+":"+m.padStart(2,"0"));
function options(){
 const leagues=[...new Set(rows.map(r=>formatLeague(r.league)).filter(x=>x&&!isDitto(x)))].sort();
 const val=$("msLeague").value;$("msLeague").replaceChildren(new Option("လိဂ်အားလုံး",""),...leagues.map(x=>new Option(x,x)));
 if(leagues.includes(val))$("msLeague").value=val;
}
function resolvedLeagueMap(){
 const map=new Map();let previous="";for(const r of rows){if(r.league&&!isDitto(r.league))previous=formatLeague(r.league);map.set(r,previous);}return map;
}
function visible(){
 const q=$("msSearch").value.trim().toLowerCase(),league=$("msLeague").value,market=$("msMarket").value;
 // The sample uses ditto marks for repeated league labels. Filtering must include every row in the same league.
 const actualLeague=resolvedLeagueMap();
 return sortRows(rows).filter(r=>(!league||actualLeague.get(r)===league)&&(!q||[r.upper,r.lower,r.body,r.total,r.league,actualLeague.get(r)].some(x=>String(x||"").toLowerCase().includes(q)))&&(market==="all"||(market==="close")===(isClosed(r.total))));
}
function make(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;}
function draft(){if(!editing)return;try{localStorage.setItem(draftKey(loadedDate),JSON.stringify({date:loadedDate,rows,savedAt:new Date().toISOString()}));}catch{}}
function updateField(r,key,value){r[key]=value;draft();}
function addEditorCell(tr,r,key,type){const td=make("td"),inp=make(type==="select"?"select":"input");if(type==="checkbox"){inp.type="checkbox";inp.checked=Boolean(r[key]);inp.addEventListener("change",()=>updateField(r,key,inp.checked));}
 else{if(type==="select"){for(const x of ["", "CLOSE"])inp.add(new Option(x||"—",x));if(!["","CLOSE"].includes(r[key]))inp.add(new Option(r[key],r[key]));}
 inp.value=r[key]||"";inp.addEventListener("change",()=>updateField(r,key,inp.value));inp.addEventListener("input",()=>updateField(r,key,inp.value));}
 td.append(inp);tr.append(td);return td;}
function render(){
 document.getElementById("msExport").classList.toggle("ms-editing",editing);
 $("msTitle").textContent=resultMode?titleDate(loadedDate).replace("နေ့ပွဲစဉ်များ","နေ့ မောင်းရလဒ် (FT 90′)"):titleDate(loadedDate);
 const view=visible(),leagueMap=resolvedLeagueMap();$("msCount").textContent=view.length+" ပွဲ";$("msRows").replaceChildren();
 if(!view.length){const tr=make("tr"),td=make("td","ms-empty","ရွေးထားသည့် Filter နှင့် ကိုက်ညီသော ပွဲမရှိပါ");td.colSpan=8;tr.append(td);$("msRows").append(tr);}
 for(let i=0;i<view.length;i++){
  const r=view[i],tr=make("tr",editing?"ms-edit-row":"");tr.append(make("td","",i+1));
  if(editing){
   for(const field of ["time","body","upper","result","lower","total","league"]){if(field==="result"){tr.append(make("td","ms-score-cell"));}else addEditorCell(tr,r,field);}
   const side=tr.children[5],lab=make("label","", "(H) → ညာဘက်");const check=make("input");check.type="checkbox";check.checked=r.upperIsAway;check.addEventListener("change",()=>{updateField(r,"upperIsAway",check.checked);});lab.prepend(check);side.append(lab);
   const btn=make("button","ms-delete","×");btn.type="button";btn.title="ဤပွဲကို ဖယ်ရန်";btn.addEventListener("click",()=>{if(confirm("ဤပွဲကို ဖယ်မည်လား?")){rows=rows.filter(x=>x!==r);draft();options();render();}});tr.children[0].append(btn);
  }else{
   const ordered=[formatClock(r.time),formatOdds(r.body),r.upper,resultMode?r.result:"",r.lower,formatOdds(r.total),leagueMap.get(r)||formatLeague(r.league)];
   ordered.forEach((v,k)=>{
    let display=v;
    if(k===0&&i>0&&r.time===view[i-1].time)display="〃";
    if(k===6&&i>0&&v&&v===leagueMap.get(view[i-1]))display="〃";
    if(k===4&&r.upperIsAway)display=v+" ( H )";
    const td=make("td",(k===1||k===5)&&isClosed(v)?"closed":k===3?"ms-score-cell":"");
    if(k===3){
      const pair=String(display||"").match(/^(\d{1,2})\s*[-:]\s*(\d{1,2})$/);
      const scores=make("div","ms-score-pair");
      scores.append(make("span","",resultMode?(pair?pair[1]:"—"):""),make("span","",resultMode?(pair?pair[2]:"—"):""));
      td.append(scores);tr.append(td);return;
    }
    if(k===2||k===4||k===6){
      const span=make("span","ms-fit-label",display);
      td.append(span);td.title=String(display||"");
    }else td.textContent=String(display||"");
    tr.append(td);
   });
  }
  $("msRows").append(tr);
 }
 $("msEdit").hidden=resultMode||editing;$("msAdd").hidden=resultMode||!editing;$("msSave").hidden=resultMode||!editing;$("msCancel").hidden=resultMode||!editing;$("msSave").textContent="✓ Website ပေါ် သိမ်းရန်";
 if(!editing)requestAnimationFrame(fitSheetText);
}
function fitSheetText(){
 // Adjust only genuinely long labels; keep Myanmar text bold and highly legible.
 const cells=Array.from(document.querySelectorAll("#msRows td:nth-child(4),#msRows td:nth-child(6),#msRows td:nth-child(8)"));
 for(const td of cells){
   const span=td.querySelector(".ms-fit-label");if(!span)continue;
   td.classList.remove("ms-wrap-team");span.style.fontSize="";
   const isLeague=td.cellIndex===7,isTeam=!isLeague;
   const minimum=isLeague?14:16,maxWidth=td.clientWidth-12;
   let current=parseFloat(getComputedStyle(td).fontSize)||20;
   while(current>minimum&&span.getBoundingClientRect().width>maxWidth){
     current--;span.style.fontSize=current+"px";
   }
   if(isTeam&&span.getBoundingClientRect().width>maxWidth)td.classList.add("ms-wrap-team");
 }
}
document.fonts?.ready.then(()=>requestAnimationFrame(fitSheetText)).catch(()=>{});
function status(msg,isError=false){$("msStatus").textContent=msg;$("msStatus").style.color=isError?"#ffac91":"#d2e1ff";}
function importOdds(data){return (Array.isArray(data.matches)?data.matches:[]).map((m,i)=>{
 const home=String(m.homeDisplay||m.home||""),away=String(m.awayDisplay||m.away||""),upper=String(m.upperTeam||home);
 const upperIsAway=upper===away||upper!==home&&upper.toLowerCase()===String(m.away||"").toLowerCase();
 return {id:"odds-"+i,fixtureId:String(m.fixtureId||"").slice(0,90),time:timeFrom24(m.kickoff||m.sourceKickoff||m.kickoffDisplay),body:String(m.bodyOdds||""),upper:upperIsAway?away:home,lower:upperIsAway?home:away,total:String(m.goalTotalOdds||""),result:"",league:String(m.leagueDisplay||m.league||""),upperIsAway};
 });}

/* Verified 90-minute results for the owner's saved Maung rows.
 * Never generate scores, never use a draft, and do not alter the saved original rows.
 * The archived result must be published, FT, sourced and verification-dated.
 */
const resultName=value=>String(value||"").normalize("NFC").toLowerCase()
 .replace(/\(\s*h\s*\)/gi,"").replace(/[＊*]/g,"")
 .replace(/[\s\u200b\u200c\u200d\ufeff]+/g,"").trim();
function reliableFT(match){
 if(!match||match.status!=="finished"||!match.resultSourceUrl||!match.resultVerifiedDate)return "";
 const raw=match.resultPeriod==="AET"||match.resultPeriod==="PEN"||match.resultPeriod==="penalties"
   ?match.regulationScore:match.finalScore;
 const score=String(raw||"").trim().match(/^(\d{1,2})\s*[-:]\s*(\d{1,2})$/);
 return score?score[1]+"-"+score[2]:"";
}
function findVerifiedMatch(row,archive){
 const exactId=String(row.fixtureId||"");
 if(exactId){
  const idMatches=archive.filter(m=>m.fixtureId===exactId);
  return idMatches.length===1?idMatches[0]:null;
 }
 // Backward-compatible fallback for sheets saved before fixtureId was retained.
 // Exact pair of team display names only. Do not infer by table position.
 const upper=resultName(row.upper),lower=resultName(row.lower);
 if(!upper||!lower)return null;
 const candidates=archive.filter(m=>{
  const home=resultName(m.homeDisplay||m.home),away=resultName(m.awayDisplay||m.away);
  return (home===upper&&away===lower)||(home===lower&&away===upper);
 });
 if(candidates.length===1)return candidates[0];
 const byClock=candidates.filter(m=>String(m.kickoffDisplay||"").trim().toUpperCase()===String(row.time||"").trim().toUpperCase());
 return byClock.length===1?byClock[0]:null;
}
async function populateVerifiedResults(date){
 verifiedCount=0;
 if(!rows.length)return status("ဤရက်စွဲအတွက် သိမ်းထားသော မောင်းစာရွက် မတွေ့ပါ။ ပွဲစာရင်းတင်ထားသည့် ရက်စွဲကို ရွေးပါ။",true);
 const resultFiles=await Promise.all(["./data/archive/","./data/maung-results/"].map(async base=>{
  try{
   const response=await fetch(base+encodeURIComponent(date)+".json",{cache:"no-store"});
   if(!response.ok)return [];
   const archive=await response.json();
   if(archive.reportDate!==date||archive.published!==true||!Array.isArray(archive.matches))return [];
   return archive.matches.filter(m=>reliableFT(m));
  }catch{return [];}
 }));
 // Dedicated Maung results fill rows absent from the normal morning archive.
 // A verified supplemental record replaces an identical fixture ID, never a different fixture.
 const merged=new Map();
 for(const m of resultFiles.flat())if(m.fixtureId)merged.set(m.fixtureId,m);
 const archive={matches:[...merged.values()]};
 rows=rows.map(r=>{
  const m=findVerifiedMatch(r,archive.matches),score=reliableFT(m);
  if(!score)return {...r,result:"—"};
  const [home,away]=score.split("-");
  let awayFirst=Boolean(r.upperIsAway);
  if(!r.fixtureId&&m){
   awayFirst=resultName(r.upper)===resultName(m.awayDisplay||m.away);
  }
  verifiedCount++;
  return {...r,result:awayFirst?away+"-"+home:home+"-"+away};
 });
 status("✓ "+verifiedCount+"/"+rows.length+" ပွဲ · အတည်ပြုထားသော မိနစ် ၉၀ FT ရလဒ်များ ဖြည့်ထားပါသည်။ မပြီးသေး/အတည်မပြုရသေးသောပွဲ = —");
}

async function load({fallbackToToday=false}={}){
 const date=$("msDate").value;if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return;
 loadedDate=date;editing=false;canEdit=false;status("စာရင်းဖွင့်နေသည်…");
 let server=null,warning="";
 try{const r=await fetch("/api/maung-sheet?date="+encodeURIComponent(date),{cache:"no-store",credentials:"same-origin"});const j=await r.json();if(!r.ok)throw Error(j.error||"Server မရပါ");server=j.sheet;canEdit=Boolean(j.canEdit);if(j.warning)warning=j.warning;}
 catch(e){warning=e.message;}
 if(Array.isArray(server?.rows)&&server.rows.length){rows=clone(server.rows);status("Website ပေါ်တွင် သိမ်းထားသော မောင်းစာရွက်ကို ဖွင့်ပြီးပါပြီ။");}
 else{
  // Dedicated PDFs are published only on the owner's explicit request.
  // Never populate this page from ordinary daily odds or sample fixtures.
  try{
   const response=await fetch("./data/maung-manual/"+encodeURIComponent(date)+".json",{cache:"no-store"});
   if(!response.ok)throw Error("သီးသန့် မောင်းစာရွက် မရှိသေးပါ");
   const sheet=await response.json();
   if(sheet.date!==date||sheet.published!==true||sheet.sourceType!=="dedicated-maung-pdf"||!Array.isArray(sheet.rows))throw Error("သီးသန့် မောင်းစာရွက် အတည်မပြုရသေးပါ");
   rows=clone(sheet.rows);
   status("✓ သီးသန့် PDF မှ တင်ထားသော မောင်းစာရွက် · "+rows.length+" ပွဲ");
  }catch(e){rows=[];status("ဤရက်စွဲအတွက် သီးသန့် မောင်းစာရွက် မရှိသေးပါ။"+(warning?" "+warning:""),true);}
 }
 if(resultMode&&fallbackToToday&&!rows.length&&date!==day()){
  $("msDate").value=day();
  await load();
  if(rows.length){status("မနေ့က သိမ်းထားသော မောင်းစာရွက် မတွေ့ပါ။ ယနေ့ "+rows.length+" ပွဲကို ပြထားပါသည်။ FT အတည်ပြုပြီးမှ ရလဒ်ဖြည့်ပါမည်။");return;}
  $("msDate").value=date;
  return load();
 }
 savedRows=clone(rows);showingDraft=false;
 if(server?.gridStyle){gridStyle=cleanGridStyle(server.gridStyle);updateGridReadouts();applyGridStyle();try{localStorage.setItem(gridStorageKey,JSON.stringify(gridStyle));}catch{}}
 const local=resultMode?null:localStorage.getItem(draftKey(date));if(local){try{let d=JSON.parse(local);if(Array.isArray(d.rows)&&confirm("ဤစက်တွင် သိမ်းထားသော မောင်းစာရွက် Draft ကို ဆက်ပြင်မည်လား?")){rows=d.rows;editing=true;showingDraft=true;status("မထုတ်ဝေရသေးသော Draft ကို ဖွင့်ထားပါသည်။");}}catch{}}
 if(resultMode)await populateVerifiedResults(date);
 $("msLeague").value="";$("msSearch").value="";$("msMarket").value="all";options();render();
 
}
const requestedDate=new URLSearchParams(location.search).get("date");
const previousDay=()=>{const d=dd(day());d.setUTCDate(d.getUTCDate()-1);return d.toISOString().slice(0,10);};
$("msDate").value=/^\d{4}-\d{2}-\d{2}$/.test(requestedDate||"")?requestedDate:(resultMode?previousDay():day());
if(resultMode&&$("msRefreshResults"))$("msRefreshResults").addEventListener("click",load);
$("msDate").addEventListener("change",load);
["msLeague","msMarket","msSearch"].forEach(id=>$(id).addEventListener(id==="msSearch"?"input":"change",render));
$("msEdit").addEventListener("click",()=>{editing=true;render();status("အသင်း၊ အချိန်၊ ဘော်ဒီ၊ ဂိုးပေါင်း၊ လိဂ်၊ (H) ကို ပြင်ပြီး Website ပေါ် တိုက်ရိုက် သိမ်းနိုင်ပါသည်။");});
$("msAdd").addEventListener("click",()=>{$("msLeague").value="";$("msMarket").value="all";$("msSearch").value="";rows.push({id:"new-"+Date.now(),time:"11:30 PM",body:"",upper:"",lower:"",total:"",result:"",league:"",upperIsAway:false});options();render();draft();});
$("msCancel").addEventListener("click",()=>{if(!confirm("မထုတ်ဝေရသေးသော ပြင်ဆင်မှုများကို ပယ်ဖျက်မည်လား?"))return;rows=clone(savedRows);editing=false;localStorage.removeItem(draftKey(loadedDate));options();render();status("ပြင်ဆင်မှု မသိမ်းဘဲ မူလစာရင်းသို့ ပြန်ထားပါသည်။");});
$("msSaveColors").addEventListener("click",()=>{if(!$("msSave").disabled)$("msSave").click();});
$("msSave").addEventListener("click",async()=>{
 if(rows.some(r=>!r.time||!r.upper||!r.lower))return status("အချိန်နှင့် အသင်းနှစ်သင်းအမည် ဖြည့်ပါ။",true);
 const btn=$("msSave");btn.disabled=true;status("Website ပေါ် သိမ်းနေသည်…");
 try{
  const r=await fetch("/api/maung-sheet?date="+encodeURIComponent(loadedDate),{method:"POST",headers:{"Content-Type":"application/json","X-Football-Editor":"1"},credentials:"same-origin",body:JSON.stringify({date:loadedDate,rows,gridStyle})});
  const raw=await r.text();let j;try{j=JSON.parse(raw);}catch{throw Error("Server မှ JSON မပြန်ပါ (HTTP "+r.status+")");}
  if(!r.ok){const err=Error(j.error||"သိမ်းမရပါ (HTTP "+r.status+")");err.status=r.status;throw err;}
  localStorage.removeItem(draftKey(loadedDate));savedRows=clone(rows);editing=false;options();render();status(j.storage==="github"?"✓ Production GitHub ထဲမှာ သိမ်းပြီးပါပြီ။ Live Website Update အလိုအလျောက် ရောက်လာပါမည်။ "+rows.length+" ပွဲ":"✓ Website Database ပေါ် သိမ်းပြီးပါပြီ။ "+rows.length+" ပွဲ");
 }catch(e){draft();
   if(e.status===401){status("Main Website Login Session သက်တမ်းကုန်သွားပါပြီ။ ပြင်ဆင်မှု Draft ကို မပျောက်အောင် သိမ်းထားပြီး Main Login သို့ ပြန်ခေါ်နေပါသည်။",true);
    const back="/maung-sheet.html?date="+encodeURIComponent(loadedDate);window.location.assign("/login?next="+encodeURIComponent(back));
   }else status("Website ပေါ် မသိမ်းနိုင်သေးပါ။ "+e.message+" · ပြင်ဆင်မှုကို ဤ Browser ထဲ အလိုအလျောက် Draft သိမ်းထားပါသည်။",true);
  }finally{btn.disabled=false;}
});

const bannerStorageKey="fc-main-maung-artwork-v1";
let bannerState={top:"",bottom:""};
try{
 const stored=JSON.parse(localStorage.getItem(bannerStorageKey)||"{}");
 for(const p of ["top","bottom"])if(typeof stored[p]==="string"&&/^data:image\/(png|jpeg|webp);base64,/i.test(stored[p])&&stored[p].length<3500000)bannerState[p]=stored[p];
}catch{}
function renderBanners(){
 for(const [place,id] of [["top","msTopBanner"],["bottom","msBottomBanner"]]){
  const img=$(id);img.hidden=!bannerState[place];if(bannerState[place])img.src=bannerState[place];else img.removeAttribute("src");
 }
}
async function setBanner(place,file){
 if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>2000000){status("PNG/JPG/WebP ပုံ (2MB အောက်) ရွေးပါ။",true);return;}
 try{
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error("Banner file read failed"));reader.readAsDataURL(file);});
  bannerState[place]=data;localStorage.setItem(bannerStorageKey,JSON.stringify(bannerState));renderBanners();status((place==="top"?"အပေါ်":"အောက်")+" Banner ထည့်ပြီးပါပြီ။ Download တွင် မူရင်းအချိုးအစားအတိုင်း ပါမည်။");
 }catch(e){status("Banner သိမ်းမရပါ။ 2MB အောက်ပုံရွေးပြီး ပြန်လုပ်ပါ။",true);}
}
for(const [place,id,removeId] of [["top","msTopUpload","msTopRemove"],["bottom","msBottomUpload","msBottomRemove"]]){
 $(id).addEventListener("change",()=>setBanner(place,$(id).files[0]));
 $(removeId).addEventListener("click",()=>{bannerState[place]="";try{localStorage.setItem(bannerStorageKey,JSON.stringify(bannerState));}catch{}renderBanners();status("Banner ဖြုတ်ပြီးပါပြီ။");});
}
renderBanners();
if(new URLSearchParams(location.search).has("download-center"))document.body.classList.add("ms-embedded");
initGridControls();

$("msPrint").addEventListener("click",()=>window.print());

async function exportSheet(part="all"){
 const buttonId=part==="first"?"msPart1":part==="second"?"msPart2":"msDownload";
 const btn=$(buttonId),original=btn.textContent,wasEditing=editing;
 btn.disabled=true;btn.textContent="HD PNG ပြုလုပ်နေသည်…";
 try{
  if(typeof html2canvas!=="function")throw Error("PNG Engine မရနိုင်ပါ");
  if(wasEditing){editing=false;render();}
  await document.fonts?.ready;
  await document.fonts?.load('850 22px "FC Myanmar"');
  fitSheetText();
  await Promise.all(["msTopBanner","msBottomBanner"].map(id=>{const img=$(id);return img.hidden?Promise.resolve():img.decode?.().catch(()=>{})||Promise.resolve();}));
  const selected=visible(),split=Math.ceil(selected.length/2);
  const start=part==="second"?split:0,end=part==="first"?split:selected.length;
  if(!selected.length||end<=start)throw Error("ရွေးထားသော ပွဲမရှိပါ");
  if(resultMode&&verifiedCount===0)throw Error("အတည်ပြု FT ဂိုးရလဒ် မရသေးပါ။ ရလဒ်အတည်ပြုပြီးမှ Download လုပ်ပါ။");
  const paper=$("msExport");if(paper.getBoundingClientRect().height>12000)throw Error("စာရွက် အလွန်ရှည်နေပါသည်");
  const canvas=await html2canvas(paper,{
   backgroundColor:"#ffffff",scale:part==="all"?2.5:3,useCORS:false,logging:false,
   windowWidth:Math.max(1440,document.documentElement.clientWidth),
   onclone:doc=>{
    const p=doc.getElementById("msExport");
    const totalWidth=gridStyle.widths.reduce((sum,w)=>sum+w,0);
    p.style.setProperty("--ms-inner-width",totalWidth+"px");
    p.style.setProperty("width",(totalWidth+40)+"px","important");
    p.style.setProperty("max-width","none","important");
    p.style.setProperty("overflow","visible","important");
    const scroll=p.querySelector(".ms-scroll");
    scroll.style.setProperty("overflow","visible","important");
    scroll.style.setProperty("overflow-x","visible","important");
    scroll.style.setProperty("overflow-y","visible","important");
    scroll.style.setProperty("width",totalWidth+"px","important");
    const inner=p.querySelector("#msSheetContent");
    inner.style.setProperty("width",totalWidth+"px","important");
    inner.style.setProperty("min-width",totalWidth+"px","important");
    inner.style.setProperty("max-width",totalWidth+"px","important");
    p.querySelectorAll(".ms-banner-img").forEach(img=>img.style.setProperty("width",totalWidth+"px","important"));
    const table=p.querySelector(".ms-table");
    table.style.setProperty("width",totalWidth+"px","important");
    table.style.setProperty("min-width",totalWidth+"px","important");
    table.style.setProperty("max-width",totalWidth+"px","important");
    if(part!=="all"){
     const trs=Array.from(doc.querySelectorAll("#msRows tr"));
     trs.forEach((tr,i)=>{if(i<start||i>=end)tr.remove();});
     const first=doc.querySelector("#msRows tr");
     if(first&&first.children[1])first.children[1].textContent=formatClock(selected[start].time);
     if(first&&first.children[7])first.children[7].textContent=resolvedLeagueMap().get(selected[start])||formatLeague(selected[start].league);
    }
   }
  });
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
  if(!blob||blob.size===0)throw Error("HD PNG ဖိုင်မရပါ");
  const a=document.createElement("a"),url=URL.createObjectURL(blob);
  a.href=url;a.download=(resultMode?"Future-Code-Maung-Results-":"Future-Code-Maung-Sheet-")+loadedDate+(part==="all"?"":part==="first"?"-Part-1":"-Part-2")+".png";
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  status("✓ "+(part==="all"?"ဇယားအပြည့်":part==="first"?"အပေါ်ပိုင်း":"အောက်ပိုင်း")+" HD PNG ပြုလုပ်ပြီးပါပြီ။");
 }catch(e){status("HD PNG ထုတ်မရပါ။ "+e.message,true);}
 finally{if(wasEditing){editing=true;render();}btn.disabled=false;btn.textContent=original;}
}
$("msDownload").addEventListener("click",()=>exportSheet("all"));
$("msPart1").addEventListener("click",()=>exportSheet("first"));
$("msPart2").addEventListener("click",()=>exportSheet("second"));

load({fallbackToToday:resultMode&&!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate||"")});
})();
