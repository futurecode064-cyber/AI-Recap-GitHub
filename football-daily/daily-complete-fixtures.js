"use strict";
/* Join all same-date source rows while retaining researched editorial objects. */
(function(root){
 const api={join(report,sheet){
  const previews=Array.isArray(report?.matches)?report.matches:[];
  if(sheet?.reportDate!==report?.reportDate||!Array.isArray(sheet?.matches))return previews;
  const original=new Map(previews.filter(m=>m?.fixtureId).map(m=>[m.fixtureId,m]));
  const seen=new Set(),rows=[];
  for(const row of [...sheet.matches,...previews]){
   if(!row?.fixtureId||seen.has(row.fixtureId))continue;
   const m=original.get(row.fixtureId)||row;
   if(!(m.canonicalHome||m.home)||!(m.canonicalAway||m.away))continue;
   seen.add(row.fixtureId);rows.push({...m,home:m.canonicalHome||m.home,away:m.canonicalAway||m.away});
  }
  return rows;
 }};
 if(typeof module==="object"&&module.exports)module.exports=api;
 if(root)root.FutureCodeDailyFixtures=Object.freeze(api);
})(typeof window!=="undefined"?window:null);
