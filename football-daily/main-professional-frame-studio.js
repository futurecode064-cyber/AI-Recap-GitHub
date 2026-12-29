"use strict";
/* Shared main-only frame decorations; does not change source publishing data. */
(function(){
if(document.documentElement.dataset.footballBrandName||!(/^\/(?:index\.html)?$/.test(location.pathname)||/^\/odds(?:\.html)?\/?$/.test(location.pathname)))return;
const labels={results:"ဂိုးရလဒ်",resultsV2:"ဂိုးရလဒ် Version 2",oddsV2:"ပေါက်ကြေး Version 2",previews:"ပွဲကြိုသုံးသပ်ချက်",previewsV2:"ပွဲကြိုသုံးသပ်ချက် Version 2",previewsV3:"ပွဲကြိုသုံးသပ်ချက် Version 3",previewsV4:"ပွဲကြိုသုံးသပ်ချက် Version 4",specials:"Special Choice",odds:"ပေါက်ကြေး",oddsCards:"မြန်မာကြေးကတ်ပုံစံ",ai:"AI ခန့်မှန်းချက်",news:"ဘောလုံးသတင်း"},types=Object.keys(labels);
const templates=[["navy","Professional Navy","#16486c"],["gold","Premium Gold","#856119"],["red","Editorial Red","#842630"],["green","Sports Green","#18553d"]].map(a=>({id:a[0],name:a[1],color:a[2],top:110,bottom:75,fit:"contain",topImage:"",bottomImage:"",builtin:true}));
/* Preserved original artwork templates are available for every eligible download section. */
const originalArtwork={"odds-best":{"top":"./assets/table-odds-frames/best-top.jpg","bottom":"./assets/table-odds-frames/best-bottom.jpg"},"odds-htet":{"top":"./assets/table-odds-frames/htet-top.jpg","bottom":"./assets/table-odds-frames/htet-bottom.jpg"},"odds-ggoal":{"full":"./assets/table-odds-frames/ggoal-frame.jpg","t":0.166016,"b":0.052734},"odds-hyper-goal":{"full":"./assets/table-odds-frames/hyper-goal-frame.jpg","t":0.129504,"b":0.101914},"odds-kmm":{"full":"./assets/table-odds-frames/kmm-frame.jpg","t":0.10498,"b":0.064941},"odds-special-one":{"full":"./assets/table-odds-frames/special-one-frame.jpg","t":0.073313,"b":0.037145},"odds-the-freedom":{"full":"./assets/table-odds-frames/the-freedom-frame.jpg","t":0,"b":0},"odds-bcf":{"full":"./assets/table-odds-frames/bcf-frame.jpg","t":0.092773,"b":0.072265},"odds-final-goal":{"full":"./assets/table-odds-frames/final-goal-frame.jpg","t":0.148571,"b":0.037142},"odds-ko-chan":{"full":"./assets/table-odds-frames/ko-chan-frame.jpg","t":0.134645,"b":0},"odds-team-pmm":{"full":"./assets/table-odds-frames/team-pmm-frame.jpg","t":0.15625,"b":0.118652},"odds-thuta":{"full":"./assets/table-odds-frames/thuta-frame.jpg","t":0.131835,"b":0.096679},"odds-ymc":{"full":"./assets/table-odds-frames/ymc-frame.jpg","t":0.160481,"b":0.117352},"odds-ko-tut-pi":{"full":"./assets/table-odds-frames/ko-tut-pi-frame.jpg","t":0.143162,"b":0.142628},"odds-khin-khin-htar":{"full":"./assets/table-odds-frames/khin-khin-htar-frame.jpg","t":0.186757,"b":0.134125},"preview-bcf":{"top":"./assets/preview-frames/bcf-top.jpg","bottom":"./assets/preview-frames/bcf-bottom.jpg"},"preview-daily":{"top":"./assets/preview-frames/daily-top.jpg","bottom":"./assets/preview-frames/daily-bottom.jpg"},"preview-final":{"top":"./assets/preview-frames/final-top.jpg","bottom":"./assets/preview-frames/final-bottom.jpg"},"preview-ggoal":{"top":"./assets/preview-frames/ggoal-top.jpg","bottom":"./assets/preview-frames/ggoal-bottom.jpg"},"preview-ko":{"top":"./assets/preview-frames/ko-top.jpg"},"preview-pmm":{"top":"./assets/preview-frames/pmm-top.jpg"},"preview-htet":{"top":"./assets/preview-frames/htet-top.jpg","bottom":"./assets/preview-frames/htet-bottom.jpg"},"results-best":{"top":"./assets/table-odds-frames/best-top.jpg","bottom":"./assets/table-odds-frames/best-bottom.jpg"},"results-htet":{"top":"./assets/table-odds-frames/htet-top.jpg","bottom":"./assets/table-odds-frames/htet-bottom.jpg"},"results-kotwat":{"full":"./assets/table-odds-frames/ko-tut-pi-frame.jpg","t":0.29,"b":0.21}};
const allTemplates=[...templates,...[{"id":"odds-best","name":"Best Your Choice · ပေါက်ကြေး","color":"#132ab0","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-htet","name":"Htet Ko · ပေါက်ကြေး","color":"#145800","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-ggoal","name":"GGOAL · ပေါက်ကြေး","color":"#b58100","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-hyper-goal","name":"Hyper Goal · ပေါက်ကြေး","color":"#986100","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-kmm","name":"KMM · ပေါက်ကြေး","color":"#a50918","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-special-one","name":"Special One · ပေါက်ကြေး","color":"#236c87","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-the-freedom","name":"The Freedom · ပေါက်ကြေး","color":"#8b6d24","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-bcf","name":"BCF · ပေါက်ကြေး","color":"#073682","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-final-goal","name":"Final Goal · ပေါက်ကြေး","color":"#876013","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-ko-chan","name":"Ko Chan · ပေါက်ကြေး","color":"#0d1745","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-team-pmm","name":"Team PMM · ပေါက်ကြေး","color":"#5e0814","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-thuta","name":"THUTA · ပေါက်ကြေး","color":"#115136","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-ymc","name":"YMC · ပေါက်ကြေး","color":"#16113d","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-ko-tut-pi","name":"ကိုတွတ်ပီ · ပေါက်ကြေး","color":"#9a1114","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"odds-khin-khin-htar","name":"ခင်ခင်ထား · ပေါက်ကြေး","color":"#77005b","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-bcf","name":"BCF · ပွဲကြို","color":"#16486c","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-daily","name":"Daily Double · ပွဲကြို","color":"#842630","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-final","name":"Final Goal · ပွဲကြို","color":"#856119","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-ggoal","name":"GGOAL · ပွဲကြို","color":"#856119","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-ko","name":"Ko Chan · ပွဲကြို","color":"#16486c","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-pmm","name":"Team PMM · ပွဲကြို","color":"#842630","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"preview-htet","name":"Htet Ko · ပွဲကြို","color":"#18553d","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"results-best","name":"Best Your Choice · ဂိုးရလဒ်","color":"#161cbe","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"results-htet","name":"Htet Ko · ဂိုးရလဒ်","color":"#126c21","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"results-kotwat","name":"ကိုတွတ်ပီ · ဂိုးရလဒ်","color":"#ba1114","top":110,"bottom":75,"fit":"contain","topImage":"","bottomImage":"","builtin":true}]];
allTemplates.push({id:"odds-burmese-red",name:"မြန်မာကြေး · အနီရောင်နမူနာ",downloadName:"မြန်မာကြေး-အနီရောင်",color:"#b71624",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
allTemplates.push(...[{"id":"ai-best","name":"Best Your Choice · AI","color":"#132ab0","top":0,"bottom":0,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"ai-final","name":"Final Goal · AI","color":"#856119","top":0,"bottom":0,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"ai-special","name":"Special One · AI","color":"#236c87","top":0,"bottom":0,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"news-journal","name":"Future Code · ဘောလုံးသတင်း","color":"#16486c","top":90,"bottom":65,"fit":"contain","topImage":"","bottomImage":"","builtin":true},{"id":"special-choice","name":"Special Choice · Gold","color":"#856119","top":90,"bottom":65,"fit":"contain","topImage":"","bottomImage":"","builtin":true}]);
allTemplates.push({id:"preview-v2-blue",name:"Version 2 · Editorial Blue",downloadName:"ပွဲကြိုသုံးသပ်ချက်-Version-2",color:"#07527a",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
allTemplates.push({id:"preview-v3-gold",name:"Version 3 · Navy & Gold",downloadName:"ပွဲကြိုသုံးသပ်ချက်-Version-3",color:"#e9b85a",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
allTemplates.push({id:"preview-v4-red-gold",name:"Version 4 · Red Black Gold TikTok",downloadName:"ပွဲကြိုသုံးသပ်ချက်-Version-4",color:"#b3192c",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
allTemplates.push({id:"results-v2-classic",name:"ဂိုးရလဒ် V2 · မူရင်းကတ် + အနီဝိုင်း",downloadName:"ဂိုးရလဒ်-Version-2",color:"#07527a",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
allTemplates.push({id:"odds-v2-classic",name:"ပေါက်ကြေး V2 · Logo-free ဇယား",downloadName:"ပေါက်ကြေး-Version-2",color:"#113c86",top:0,bottom:0,fit:"contain",topImage:"",bottomImage:"",builtin:true});
const sectionDefaults={previewsV2:"preview-v2-blue",previewsV3:"preview-v3-gold",previewsV4:"preview-v4-red-gold",resultsV2:"results-v2-classic",oddsV2:"odds-v2-classic"};
const empty=()=>{const value={version:2,frames:allTemplates.map(x=>({...x})),selected:Object.fromEntries(types.map(x=>[x,"none"])),placements:Object.fromEntries(types.map(x=>[x,[]]))};for(const [key,id] of Object.entries(sectionDefaults)){value.placements[key]=[id];value.selected[key]=id;}return value;};
let state=empty(),panel=null,active="navy",queue=Promise.resolve();
const get=id=>state.frames.find(f=>f.id===id);
const color=s=>/^#[\da-f]{6}$/i.test(s||"")?s:"#16486c";
const number=(v,d)=>Number.isFinite(+v)?Math.max(0,Math.min(360,Math.round(+v))):d;
const trim=(s,max=70)=>String(s||"").trim().slice(0,max);
const pic=x=>typeof x==="string"&&/^data:image\/(png|webp|jpeg);base64,/.test(x)&&x.length<12000000?x:"";
function validate(v){
if(!v||v.version!==2||!Array.isArray(v.frames)||v.frames.length>130)throw Error("Frame Backup v2 မမှန်ပါ");
const out=empty(),used=new Set();
out.frames=v.frames.filter(x=>x&&/^[a-z0-9-]{2,60}$/.test(x.id)&&!used.has(x.id)&&used.add(x.id)).map(x=>({
id:x.id,name:trim(x.name)||"My Frame",color:color(x.color),newsPaletteTheme:/^#[0-9a-f]{6}$/i.test(x.newsPaletteTheme||"")?x.newsPaletteTheme:undefined,newsColors:Object.fromEntries(Object.entries(x.newsColors||{}).filter(([k,v])=>/^[a-zA-Z]+$/.test(k)&&/^#[0-9a-f]{6}$/i.test(v))),top:number(x.top,110),bottom:number(x.bottom,75),
fit:["contain","cover","stretch"].includes(x.fit)?x.fit:"contain",downloadName:trim(x.downloadName||x.name,100),topImage:pic(x.topImage),bottomImage:pic(x.bottomImage),builtin:allTemplates.some(t=>t.id===x.id),
 watermark:x.watermark&&typeof x.watermark==="object"?{
  enabled:x.watermark.enabled===true,image:pic(x.watermark.image),
  position:["top-left","top-center","top-right","middle-left","center","middle-right","bottom-left","bottom-center","bottom-right","custom"].includes(x.watermark.position)?x.watermark.position:"center",
  x:Number.isFinite(+x.watermark.x)?Math.max(0,Math.min(100,+x.watermark.x)):50,
  y:Number.isFinite(+x.watermark.y)?Math.max(0,Math.min(100,+x.watermark.y)):50,
  opacity:Number.isFinite(+x.watermark.opacity)?Math.max(0,Math.min(100,+x.watermark.opacity)):12,
  size:Number.isFinite(+x.watermark.size)?Math.max(5,Math.min(80,+x.watermark.size)):34,
  blur:Number.isFinite(+x.watermark.blur)?Math.max(0,Math.min(12,+x.watermark.blur)):1
 }:undefined}));
for(const f of allTemplates)if(!out.frames.some(x=>x.id===f.id))out.frames.push({...f});
for(const k of types){
 const id=v.selected?.[k];out.selected[k]=getId(id,out.frames)?id:"none";
 const listed=Array.isArray(v.placements?.[k])?v.placements[k]:sectionDefaults[k]?[sectionDefaults[k]]:id&&id!=="none"?[id]:[];
 out.placements[k]=[...new Set(listed.filter(x=>out.frames.some(f=>f.id===x)))];
 if(sectionDefaults[k]&&!Array.isArray(v.placements?.[k]))out.selected[k]=sectionDefaults[k];
 if(out.selected[k]!=="none"&&!out.placements[k].includes(out.selected[k]))out.placements[k].push(out.selected[k]);
}
return out;
}
function getId(id,frames){return id==="none"||frames.some(f=>f.id===id);}
function openDB(){return new Promise((resolve,reject)=>{
const r=indexedDB.open("future-code-professional-frame-studio-v2",1);
r.onupgradeneeded=()=>r.result.createObjectStore("config");
r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});}
async function load(){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction("config"),r=t.objectStore("config").get("main");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);t.oncomplete=()=>d.close();});}
async function persist(){const snapshot=JSON.parse(JSON.stringify(state)),d=await openDB();return new Promise((res,rej)=>{const t=d.transaction("config","readwrite");t.objectStore("config").put(snapshot,"main");t.oncomplete=()=>{d.close();res();};t.onerror=()=>rej(t.error);});}
function save(){window.__fcFrameRevision=(window.__fcFrameRevision||0)+1;queue=queue.catch(()=>{}).then(persist);return queue;}
// A selection-only change must not overwrite the full workspace from a stale
// main/odds tab. Read the current record and update only the selected keys in
// the same IndexedDB transaction; preserve frames, placements and artwork.
function saveSelection(changes){
 window.__fcFrameRevision=(window.__fcFrameRevision||0)+1;
 queue=queue.catch(()=>{}).then(async()=>{
  const d=await openDB();
  return new Promise((res,rej)=>{
   const t=d.transaction("config","readwrite"),store=t.objectStore("config"),r=store.get("main");
   let latest;
   r.onsuccess=()=>{
    latest=r.result||JSON.parse(JSON.stringify(state));
    if(latest.version!==2||!Array.isArray(latest.frames)||!latest.placements){t.abort();return;}
    latest.selected=latest.selected||{};
    for(const [key,id] of Object.entries(changes)){
     if(!types.includes(key))continue;
     if(id==="none"||latest.placements[key]?.includes(id)&&latest.frames.some(f=>f.id===id))latest.selected[key]=id;
    }
    store.put(latest,"main");
   };
   t.oncomplete=()=>{d.close();state=validate(latest);res();};
   t.onabort=t.onerror=()=>{d.close();rej(t.error||Error("Frame selection save failed"));};
  });
 });
 return queue;
}
const ready=load().then(v=>{if(v)state=validate(v);}).catch(e=>console.warn("Professional frames: browser storage",e));
function shade(hex,scale){return "#"+hex.slice(1).match(/../g).map(v=>Math.round(parseInt(v,16)*scale).toString(16).padStart(2,"0")).join("");}
function image(src){const load=window.FutureCodeCanvasKit?.requiredImage;if(load)return load(src).catch(e=>{throw Error('Banner ပုံ ဖတ်မရပါ — '+e.message);});return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(Error("Banner ပုံ ဖတ်မရပါ"));im.src=src;});}
function artwork(ctx,img,w,h,y,fit){
if(!img||h<=0)return;
const iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;
ctx.save();ctx.beginPath();ctx.rect(0,y,w,h);ctx.clip();
if(fit==="stretch"){ctx.drawImage(img,0,0,iw,ih,0,y,w,h);}
else if(fit==="cover"){const s=Math.max(w/iw,h/ih),cw=w/s,ch=h/s;ctx.drawImage(img,(iw-cw)/2,(ih-ch)/2,cw,ch,0,y,w,h);}
else{const s=Math.min(w/iw,h/ih),dw=iw*s,dh=ih*s;ctx.drawImage(img,(w-dw)/2,y+(h-dh)/2,dw,dh);}
ctx.restore();
}
function band(ctx,w,y,h,hex){
if(!h)return;
const g=ctx.createLinearGradient(0,y,w,y+h);g.addColorStop(0,shade(hex,.35));g.addColorStop(.5,hex);g.addColorStop(1,shade(hex,.4));
ctx.fillStyle=g;ctx.fillRect(0,y,w,h);ctx.fillStyle="rgba(255,255,255,.34)";ctx.fillRect(18,y+h-3,w-36,2);
}
async function composite(source,f){
const w=source.width;
const original=originalArtwork[f.id];
const [a,b,full,originalTop,originalBottom]=await Promise.all([
 f.topImage?image(f.topImage):null,f.bottomImage?image(f.bottomImage):null,
 original?.full?image(original.full):null,original?.top?image(original.top):null,original?.bottom?image(original.bottom):null]);
// Built-in artwork always uses its source aspect ratio, independently of daily row count.
// Keep user-uploaded "contain" banners full-width at their original aspect ratio.
 // The old forced ribbon height caused blank bars and a shrunken centered banner.
 const fullWidthHeight=img=>Math.round(w*img.naturalHeight/img.naturalWidth);
 const top=a?(f.fit==="contain"?fullWidthHeight(a):Math.round(f.top*w/1200)):full?Math.floor(full.height*original.t)*w/full.width:originalTop?originalTop.height*w/originalTop.width:Math.round(f.top*w/1200);
 const bottom=b?(f.fit==="contain"?fullWidthHeight(b):Math.round(f.bottom*w/1200)):full?Math.floor(full.height*original.b)*w/full.width:originalBottom?originalBottom.height*w/originalBottom.width:Math.round(f.bottom*w/1200);
const pad=Math.max(10,Math.round(w*.012)),h=top+source.height+bottom+pad*2;
if(h>32767||h*w>110000000)throw Error("PNG ပုံအမြင့်များလွန်းပါသည်။ Banner အမြင့်လျှော့ပါ။");
const out=document.createElement("canvas");out.width=w;out.height=h;
const c=out.getContext("2d");if(!c)throw Error("Canvas မရနိုင်ပါ");c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
c.fillStyle=shade(f.color,.33);c.fillRect(0,0,w,h);band(c,w,0,top,f.color);band(c,w,h-bottom,bottom,f.color);

 if(original){
  if(original.full){
   const im=full,th=Math.floor(im.height*original.t),bh=Math.floor(im.height*original.b);
   if(th>0&&top>0)c.drawImage(im,0,0,im.width,th,0,0,w,top);
   if(bh>0&&bottom>0)c.drawImage(im,0,im.height-bh,im.width,bh,0,h-bottom,w,bottom);
  }else{
   // Existing branded banner files are complete artwork (not backgrounds). Fill the chosen ribbon area without clipping their names/logos.
   if(original.top&&top>0)artwork(c,originalTop,w,top,0,"contain");
   if(original.bottom&&bottom>0)artwork(c,originalBottom,w,bottom,h-bottom,"contain");
  }
 }
 artwork(c,a,w,top,0,f.fit);artwork(c,b,w,bottom,h-bottom,f.fit);
 // Keep theme visible even when banners contain fully opaque artwork.
 const stripe=Math.max(4,Math.round(w*.006));
 c.fillStyle=f.color;c.fillRect(0,top,w,stripe);
 c.fillRect(0,h-bottom-stripe,w,stripe);
c.drawImage(source,0,top+pad);
c.strokeStyle=f.color;c.lineWidth=Math.max(3,Math.floor(pad/2));c.strokeRect(c.lineWidth/2,top+pad+c.lineWidth/2,w-c.lineWidth,source.height-c.lineWidth);
return out;
}
// Render the same frame layout used by the real export (including native ribbon aspect ratio).
async function renderSample(f,sourceCanvas){
 if(sourceCanvas)return composite(sourceCanvas,f);
 const width=600,source=document.createElement("canvas");source.width=width;source.height=270;
 const ctx=source.getContext("2d");ctx.fillStyle="#eef4f8";ctx.fillRect(0,0,width,270);
 ctx.fillStyle=shade(color(f.color),.48);ctx.fillRect(20,18,width-40,58);
 ctx.fillStyle="#fff";ctx.font="bold 27px sans-serif";ctx.fillText("MATCH PREVIEW",34,57);
 ctx.fillStyle="#173247";ctx.font="bold 25px sans-serif";ctx.fillText("HOME     VS     AWAY",38,145);
 ctx.fillStyle="#9bb7c4";for(let i=0;i<4;i++)ctx.fillRect(38,176+i*19,width-76,7);
 return composite(source,f);
}
/* The optional third argument gives a specific download design. "none" disables
   extra artwork so all-frames ZIPs keep their original unmodified designs. */
async function wrap(canvas,section,frameId){
 if(!canvas||!types.includes(section))return canvas;
 await ready;
 let id=frameId===undefined?state.selected[section]:frameId;
 if(typeof id==="string"&&id.startsWith("pro:"))id=id.slice(4);
 if(!id||id==="none")return canvas;
 const f=get(id);
 if(frameId!==undefined&&typeof frameId==="string"&&frameId.startsWith("pro:")&&!state.placements[section].includes(id))return canvas;
 return f?composite(canvas,f):canvas;
}
const available=section=>(state.placements[section]||[]).map(get).filter(Boolean);
const attached=new Map();
let refreshing=false;
function nativeId(sel){return sel.value.startsWith("pro:")?sel.value.slice(4):"";}
function syncNative(){
 if(refreshing)return;
 refreshing=true;
 try{
  for(const [select,sections] of attached){
   if(!select.isConnected){attached.delete(select);continue;}
   const matches=[...new Map([...sections].flatMap(k=>available(k)).map(f=>[f.id,f])).values()];
   const expected=matches.map(f=>f.id+"|"+f.name+" · Professional").join(";");
   const current=[...select.options].filter(o=>o.dataset.fcProfessional).map(o=>o.dataset.fcProfessional+"|"+o.text).join(";");
   if(expected!==current){
    const oldValue=select.value;
    for(const option of [...select.options])if(option.dataset.fcProfessional)option.remove();
    matches.forEach(f=>{const opt=new Option(f.name+" · Professional","pro:"+f.id);opt.dataset.fcProfessional=f.id;select.add(opt);});
    if([...select.options].some(o=>o.value===oldValue))select.value=oldValue;
   }
   const selected=[...sections].map(k=>state.selected[k]).find(id=>id&&matches.some(f=>f.id===id));
   if(selected&&select.value.startsWith("pro:")===false)select.value="pro:"+selected;
  }
 }finally{refreshing=false;}
}
function attach(section,select){
 if(!types.includes(section)||!select)return;
 if(attached.has(select)){attached.get(select).add(section);syncNative();return;}
 attached.set(select,new Set([section]));
 select.addEventListener("change",event=>{
  if(!event.isTrusted)return;
  const chosen=nativeId(select),scopes=attached.get(select);
  const changes=Object.fromEntries([...scopes].map(key=>[key,chosen||"none"]));
  saveSelection(changes).then(()=>{syncMini();status("Download Frame ရွေးပြီးပါပြီ");}).catch(e=>status(e.message,true));
 });
 let refreshTimer=0;
 const watcher=new MutationObserver(()=>{if(refreshing||refreshTimer)return;refreshTimer=setTimeout(()=>{refreshTimer=0;syncNative();},100);});
 watcher.observe(select,{childList:true});
 ready.then(syncNative);
}
function refresh(){syncNative();syncMini();}
 async function reloadWorkspace(){
  await ready;
  const latest=await load();
  if(latest)state=validate(latest);
  refresh();return true;
 }
 const getFrame=id=>{const f=get(String(id||"").replace(/^pro:/,""));return f?{...f}:null;};
window.FutureCodeProfessionalFrames=Object.freeze({
 wrap,ready,attach,refresh,reloadWorkspace,getFrame,renderSample,
 list:async section=>(await ready,available(section).map(f=>({...f}))),
 getSelected:async name=>(await ready,state.selected[name]||"none"),sections:labels
});
const el=id=>panel?.querySelector("#"+id);
function status(msg,error){const n=el("fcpStatus");if(n){n.textContent=msg;n.style.color=error?"#ff9c9c":"#aef3ca";}}
function preview(){
 const f=get(active),canvas=el("fcpPreview");if(!f||!canvas)return;
 renderSample(f).then(out=>{
  if(active!==f.id)return;
  canvas.width=out.width;canvas.height=out.height;
  canvas.getContext("2d").drawImage(out,0,0);
 }).catch(e=>status(e.message,true));
}
function fill(){
const f=get(active);if(!f)return;
el("fcpFrame").value=f.id;el("fcpName").value=f.name;el("fcpColor").value=f.color;el("fcpTop").value=f.top;el("fcpBottom").value=f.bottom;el("fcpFit").value=f.fit;
el("fcpTopFile").value="";el("fcpBottomFile").value="";
el("fcpTopState").textContent=f.topImage?"အပေါ် Banner ပုံ ထည့်ထားသည်":"အပေါ် Banner မရှိပါ";
el("fcpBottomState").textContent=f.bottomImage?"အောက် Banner ပုံ ထည့်ထားသည်":"အောက် Banner မရှိပါ";
el("fcpDelete").disabled=f.builtin;
 panel.querySelectorAll('#fcpPlacement input[type="checkbox"]').forEach(input=>{input.checked=state.placements[input.value].includes(f.id);});
 preview();
}
function syncControls(){
if(!panel)return;
const sel=el("fcpFrame");sel.replaceChildren(...state.frames.map(f=>new Option(f.name,f.id)));
if(!get(active))active=state.frames[0].id;sel.value=active;
const host=el("fcpAssignments");host.replaceChildren();
for(const key of types){
const label=document.createElement("label"),select=document.createElement("select");
label.textContent=labels[key];select.dataset.section=key;
select.add(new Option("မူရင်းအတိုင်း (Frame မထည့်)","none"));
available(key).forEach(f=>select.add(new Option(f.name,f.id)));
select.value=state.selected[key];
select.onchange=async()=>{
 try{await saveSelection({[key]:select.value});refresh();status(labels[key]+" Download Frame ရွေးပြီး");}
 catch(e){select.value=state.selected[key];status(e.message,true);}
};
label.append(select);host.append(label);
}
fill();refresh();
}
function syncMini(){
document.querySelectorAll(".fcp-mini select[data-section]").forEach(select=>{
const key=select.dataset.section;select.replaceChildren(new Option("မူရင်းပုံ","none"),...available(key).map(f=>new Option(f.name,f.id)));
select.value=state.selected[key]||"none";
});
}
function mini(){let created=false;
const targets={results:"#mainResultsFrameStudio",previews:"#brandPreviewStudio",odds:/^\/odds/.test(location.pathname)?"#mainTableOddsFrames":"#brandOddsStudio",ai:"#fcAiExportPanel",news:"#fcNewsSection"};
for(const [key,selector] of Object.entries(targets)){
const target=document.querySelector(selector);if(!target||target.querySelector(".fcp-mini"))continue;
const row=document.createElement("div");row.className="fcp-mini";
const label=document.createElement("label"),select=document.createElement("select"),link=document.createElement("a");
label.textContent="Professional Frame";select.dataset.section=key;label.append(select);
link.href="#fcProfessionalFrameStudio";link.textContent="Frame / Banner ပြင်မယ်";
select.onchange=async()=>{
 try{await saveSelection({[key]:select.value});const master=el("fcpAssignments")?.querySelector('select[data-section="'+key+'"]');if(master)master.value=select.value;syncNative();status(labels[key]+" Frame သိမ်းပြီး");}
 catch(e){status(e.message,true);}};

row.append(label,link);target.prepend(row);created=true;
}if(created)syncMini();
}
async function compress(file){
 if(!file)return null;
 if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>8000000)throw Error("PNG/JPG/WEBP 8MB အောက် ပုံရွေးပါ။");
 const src=URL.createObjectURL(file);
 try{
  const im=await image(src);
  if(im.naturalWidth<250||im.naturalHeight<40)throw Error("Banner အနည်းဆုံး 250×40 px လိုအပ်ပါသည်။");
  // Preserve the original compressed PNG/JPG/WebP bytes; never replace with downscaled WebP.
  const uri=await new Promise((ok,bad)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=()=>bad(reader.error||Error("Banner ဖတ်မရပါ"));reader.readAsDataURL(file);});
  if(uri.length>=12000000)throw Error("မူရင်း Banner ပုံဖိုင် အရွယ်အစား ကြီးလွန်းပါသည်");
  return uri;
 }finally{URL.revokeObjectURL(src);}
}
function downloadJson(){const b=new Blob([JSON.stringify(state,null,2)],{type:"application/json"}),url=URL.createObjectURL(b),a=document.createElement("a");a.href=url;a.download="future-code-pro-frame-settings-v2.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function init(){
panel=document.createElement("section");panel.id="fcProfessionalFrameStudio";
panel.innerHTML='<div class="fcp-head"><div><small>FUTURE CODE · MAIN WEBSITE</small><h2>Frame Editor — Frame အားလုံး တစ်နေရာတည်း</h2><p>Frame အသစ်ထည့်ပါ၊ မူရင်းပုံ ၂၅ မျိုးထဲက ရွေးပါ၊ နာမည်/အရောင်/Banner ပြင်ပါ၊ ဘယ် Download Section မှာ အသုံးပြုမလဲ ရွေးပါ။ ပုံဖိုင်မဖျက်ဘဲ ဖြုတ်/ပြန်ဖော်နိုင်ပါတယ်။</p></div><a href="./odds.html">ပေါက်ကြေးစာမျက်နှာ</a></div>'+
'<div class="fcp-grid"><div class="fcp-card"><label>Frame ရွေးရန်<select id="fcpFrame"></select></label><label>Frame နာမည်<input id="fcpName" type="text" maxlength="70"></label>'+
'<div class="fcp-pair"><label>Frame အရောင်<input id="fcpColor" type="color"></label><label>Banner Fit<select id="fcpFit"><option value="contain">အပြည့်ပေါ် (မဖြတ်)</option><option value="cover">အပြည့်ဖြည့် (အနားဖြတ်)</option><option value="stretch">အကျယ်/အမြင့် အပြည့် (မဖြတ်)</option></select></label></div>'+
'<div class="fcp-pair"><label>အပေါ် Banner အမြင့်<input id="fcpTop" type="number" min="0" max="360"></label><label>အောက် Banner အမြင့်<input id="fcpBottom" type="number" min="0" max="360"></label></div>'+
'<div class="fcp-upload"><b>အပေါ် Banner ပုံ (Top)</b><input type="file" id="fcpTopFile" accept="image/png,image/jpeg,image/webp"><small id="fcpTopState"></small><button id="fcpRemoveTop">Top Banner ဖြုတ်</button></div>'+
'<div class="fcp-upload"><b>အောက် Banner ပုံ (Bottom)</b><input type="file" id="fcpBottomFile" accept="image/png,image/jpeg,image/webp"><small id="fcpBottomState"></small><button id="fcpRemoveBottom">Bottom Banner ဖြုတ်</button></div>'+
'<fieldset class="fcp-upload"><legend><b>ဒီ Frame ထည့်မည့် Download Section များ ရွေးပါ</b></legend><div id="fcpPlacement"></div><small>ရွေးထားသော Section များ၏ မူရင်း Frame dropdown ထဲသို့ Add နှိပ်ပြီးချင်း ပေါင်းထည့်ပါမည်။</small></fieldset>'+ 
'<div class="fcp-buttons"><button id="fcpAdd">＋ Frame အသစ် Add to Sections</button><button id="fcpSave">ပြင်ဆင်ချက် သိမ်းမယ်</button><button id="fcpDelete">Frame ဖျက်မယ်</button><button id="fcpReset">မူရင်း Frame ပြန်ထား</button></div></div>'+
'<div class="fcp-card"><h3>Frame Preview</h3><canvas id="fcpPreview" width="500" height="300"></canvas><p>Download ပုံထဲမှာ စာ/ဇယားကို မဖုံးဘဲ Banner များကို အပေါ်နှင့်အောက် သီးခြားထည့်ပေးပါမည်။</p><h3>Section အလိုက် Frame ချိတ်ဆက်ရန်</h3><div id="fcpAssignments"></div></div></div>'+
'<div class="fcp-buttons"><button id="fcpBackup">Settings Backup Download</button><label>Backup Import<input id="fcpImport" type="file" accept=".json,application/json"></label><span id="fcpStatus" role="status" aria-live="polite"></span></div>'+
'<section id="fcpOriginalFrames" aria-label="မူရင်း Frame စီမံခြင်း"><h3>မူရင်း Frame Library — ပြင် / ဖြုတ် / ပြန်ဖော်</h3><p>အောက်မှာ ပွဲကြို၊ ဂိုးရလဒ် သို့မဟုတ် ပေါက်ကြေးအလိုက် ရှိပြီးသား Frame များကို ပြင်နိုင်ပါတယ်။ ဖြုတ်ထားသော Frame ကို ပြန်ဖော်နိုင်ပြီး PNG/ZIP Download ထဲလည်း လိုက်ပြောင်းပါမယ်။</p></section>'+
 '<p>အပြောင်းအလဲတွေကို ဒီ Browser တွင် သိမ်းပါတယ်။ တခြား Device သို့ ပြောင်းရန် Backup/Import လုပ်ပါ။ မူရင်း Data မပြောင်းပါ။</p>';
if(/^\/odds/.test(location.pathname))document.querySelector("main")?.prepend(panel);else document.querySelector("main>.hero")?.after(panel);
 for(const [key,name] of Object.entries(labels)){
  const holder=document.createElement("label"),checkbox=document.createElement("input");
  holder.className="fcp-check";checkbox.type="checkbox";checkbox.value=key;
  holder.append(checkbox,document.createTextNode(name));el("fcpPlacement").append(holder);
 }
const css=document.createElement("style");css.textContent='#fcProfessionalFrameStudio{max-width:1180px;box-sizing:border-box;margin:20px auto;padding:24px;background:#102937;color:#ecf5fc;border:1px solid #527b8f;border-radius:17px;font:14px/1.8 "Noto Sans Myanmar",sans-serif}#fcProfessionalFrameStudio *{box-sizing:border-box}#fcProfessionalFrameStudio h2{font-size:25px;margin:0;color:#ffe1ad}#fcProfessionalFrameStudio h3{color:#ffe1ad}#fcProfessionalFrameStudio p,#fcProfessionalFrameStudio small{color:#c9dde6}#fcProfessionalFrameStudio .fcp-head{display:flex;justify-content:space-between;gap:20px}#fcProfessionalFrameStudio a{color:#ffdb9f}#fcProfessionalFrameStudio .fcp-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:20px 0}#fcProfessionalFrameStudio .fcp-card{padding:18px;background:#1a3848;border:1px solid #446a7c;border-radius:12px}#fcProfessionalFrameStudio label{display:flex;flex-direction:column;gap:5px;margin:8px 0;font-weight:700;color:#fff}#fcProfessionalFrameStudio .fcp-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}#fcProfessionalFrameStudio select,#fcProfessionalFrameStudio input:not([type=color]){width:100%;min-height:39px;padding:8px;background:#fff;color:#172e3a;border:1px solid #a2bdc8;border-radius:7px;font:inherit}#fcProfessionalFrameStudio input[type=color]{width:100%;height:43px}#fcProfessionalFrameStudio .fcp-upload{border:1px dashed #6f94a6;border-radius:9px;padding:12px;margin:12px 0;display:grid;gap:6px}#fcProfessionalFrameStudio button{background:#f1bf78;color:#203443;padding:9px 12px;border:0;border-radius:8px;font:700 13px "Noto Sans Myanmar",sans-serif;cursor:pointer}#fcProfessionalFrameStudio button:disabled{opacity:.4}#fcProfessionalFrameStudio .fcp-buttons{display:flex;gap:9px;flex-wrap:wrap;align-items:center;margin:15px 0}#fcProfessionalFrameStudio #fcpDelete{background:#ec9292}#fcProfessionalFrameStudio canvas{display:block;width:100%;height:auto;border-radius:6px}#fcProfessionalFrameStudio #fcpAssignments{display:grid;grid-template-columns:1fr 1fr;gap:8px}#fcpOriginalFrames{margin:22px 0;padding:14px;border-top:2px solid #68899b}#fcpOriginalFrames .fc-built-in-frame-editor,#fcpOriginalFrames #futureCodeFrameEditor{margin:16px 0}#fcProfessionalFrameStudio #fcpStatus{flex:1 1 100%}.fcp-mini{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:10px 0;padding:10px;background:#183d4b;border:1px solid #508095;border-radius:10px;color:#fff}.fcp-mini label{display:flex;align-items:center;gap:8px;color:#fff!important}.fcp-mini select{max-width:260px;min-height:34px;background:#fff;color:#163345;border-radius:6px;padding:5px}.fcp-mini a{color:#ffdda2;text-decoration:underline}@media(max-width:760px){#fcProfessionalFrameStudio .fcp-grid{grid-template-columns:1fr}#fcProfessionalFrameStudio #fcpAssignments{grid-template-columns:1fr}}';css.textContent+='#fcProfessionalFrameStudio #fcpPlacement{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}#fcProfessionalFrameStudio #fcpPlacement .fcp-check{display:flex;flex-direction:row;gap:9px;align-items:center;margin:4px 0;background:#234556;padding:8px;border-radius:7px}#fcProfessionalFrameStudio #fcpPlacement input{width:18px;height:18px;min-height:auto;accent-color:#f2bf77}';
document.head.append(css);
el("fcpFrame").onchange=e=>{active=e.target.value;fill();};
function chosenSections(){return [...panel.querySelectorAll('#fcpPlacement input:checked')].map(x=>x.value);}
async function formFrame(existing){
 const name=trim(el("fcpName").value);
 if(!name)throw Error("Frame နာမည် ထည့်ပါ။");
 const top=number(el("fcpTop").value,110),bottom=number(el("fcpBottom").value,75);
 if(top+bottom>650)throw Error("Banner နှစ်ခု အမြင့်များနေသည်။");
 const out={...existing,name,downloadName:existing.downloadName&&existing.downloadName!==existing.name?existing.downloadName:name,color:color(el("fcpColor").value),top,bottom,fit:el("fcpFit").value};
 if(el("fcpTopFile").files[0])out.topImage=await compress(el("fcpTopFile").files[0]);
 if(el("fcpBottomFile").files[0])out.bottomImage=await compress(el("fcpBottomFile").files[0]);
 return out;
}
function assignFrame(id,sections){
 for(const key of types){
  const had=state.placements[key].includes(id),need=sections.includes(key);
  state.placements[key]=state.placements[key].filter(x=>x!==id);
  if(need)state.placements[key].push(id);
  if(need&&!had)state.selected[key]=id;
  if(!need&&state.selected[key]===id)state.selected[key]="none";
 }
}
el("fcpAdd").onclick=async()=>{
 try{
  if(state.frames.length>=130)throw Error("Frame အများဆုံး ၁၃၀ မျိုးသာ ဖန်တီးနိုင်သည်");
  const sections=chosenSections();if(!sections.length)throw Error("ထည့်မည့် Section အနည်းဆုံးတစ်ခု ရွေးပါ။");
  const id="pro-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
  const template={id,name:"Frame အသစ်",color:"#244c75",top:110,bottom:75,fit:"contain",topImage:"",bottomImage:"",builtin:false};
  const frame=await formFrame(template);
  state.frames.push(frame);assignFrame(id,sections);
  for(const key of sections)state.selected[key]=id;
  await save();active=id;syncControls();
  status("Frame အသစ်ကို "+sections.map(x=>labels[x]).join("၊ ")+" Download ရွေးချယ်စာရင်းထဲ ထည့်ပြီးပါပြီ။");
 }catch(e){status(e.message,true);}
};
el("fcpSave").onclick=async()=>{const f=get(active);if(!f)return;try{
 const next=await formFrame(f);
 Object.assign(f,next);assignFrame(f.id,chosenSections());
 await save();syncControls();status("Frame ပြင်ဆင်ချက်နှင့် Section Download စာရင်းများ သိမ်းပြီးပါပြီ။");
}catch(e){status(e.message,true);}};
el("fcpRemoveTop").onclick=async()=>{get(active).topImage="";await save();fill();status("အပေါ် Banner ဖြုတ်ပြီး");};
el("fcpRemoveBottom").onclick=async()=>{get(active).bottomImage="";await save();fill();status("အောက် Banner ဖြုတ်ပြီး");};
el("fcpDelete").onclick=async()=>{const f=get(active);if(f.builtin||!confirm("ဤ Frame ဖျက်မလား?"))return;state.frames=state.frames.filter(x=>x.id!==active);for(const k of types){state.placements[k]=state.placements[k].filter(id=>id!==active);if(state.selected[k]===active)state.selected[k]="none";}await save();active="navy";syncControls();status("Frame ကို Download စာရင်းအားလုံးမှ ဖယ်ရှားပြီး");};
el("fcpReset").onclick=async()=>{const f=get(active),t=allTemplates.find(x=>x.id===active);if(!t)return status("မူရင်း Template မဟုတ်ပါ",true);Object.assign(f,{...t});await save();syncControls();status("မူရင်း Frame ပြန်ထားပြီး");};
el("fcpBackup").onclick=downloadJson;
el("fcpImport").onchange=async e=>{try{const file=e.target.files[0];if(!file||file.size>100000000)throw Error("Backup ဖိုင် ကြီးလွန်းသည်");state=validate(JSON.parse(await file.text()));await save();active=state.frames[0].id;syncControls();status("Backup Import ပြီးပါပြီ");}catch(err){status(err.message,true);}finally{e.target.value="";}};
syncControls();mini();syncNative();
 for(const [section,selector] of [["previews","#fcMatchCustomFrame"],["specials","#fcSpecialCustomFrame"],["ai","#fcAiFrameStyle"],["news","#fcNewsCustomFrame"]]){
  attach(section,document.querySelector(selector));
 }
let miniTimer=0;const obs=new MutationObserver(()=>{if(miniTimer)return;miniTimer=setTimeout(()=>{miniTimer=0;mini();},100);});obs.observe(document.body,{childList:true,subtree:false});
const main=document.querySelector("main");if(main)obs.observe(main,{childList:true,subtree:true});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>ready.then(init),{once:true});else ready.then(init);
})();
