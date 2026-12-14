"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),read=p=>fs.readFileSync(path.join(root,p),"utf8");
test("ZIP preview selections obey explicit owner eligibility while odds retain every fixture",()=>{
const source=read("frame-workspace.js");const line=source.split("\n").find(l=>l.startsWith("const rawData="));assert.ok(line);
const matches=[{fixtureId:"approved",eligibleForPreview:true,dailyPreviewText:"approved",previewV2Summary:"approved",previewV2Selection:"team",specialChoice:true,specialAnalysisParagraphs:["approved"]},{fixtureId:"excluded",eligibleForPreview:false,dailyPreviewText:"stale",previewV2Summary:"stale",previewV2Selection:"team",specialChoice:true,specialAnalysisParagraphs:["stale"]},{fixtureId:"unspecified",dailyPreviewText:"stale",previewV2Summary:"stale",previewV2Selection:"team"},{fixtureId:"odds-only",eligibleForPreview:false}];
const ctx={published:{matches},oddsData:{matches},isPaused:()=>false,str:x=>String(x??"").trim(),home:{contentWindow:{FutureCodePreviewV3:{eligible:()=>true},FutureCodePreviewV4:{eligible:()=>true}}}};
const raw=vm.runInNewContext(line+"\nrawData",ctx);
for(const k of ["previews","previewsV2","previewsV3","previewsV4","specials"])assert.equal(Array.from(raw(k),m=>m.fixtureId).join(","),"approved",k);
assert.equal(raw("odds").length,4);
});
