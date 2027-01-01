'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const expected = [
  {slug:'bw-sport',brand:'BW SPORT ဘောလုံးဂျာနယ်',tag:'journal-compatible-update-20261115',apk:'FC-bw-v1.0.5-UPDATE.apk',version:'1.0.5'},
  {slug:'ykz-family',brand:'YKZ FAMILY GROUP',tag:'journal-compatible-update-20261115',apk:'FC-ykz-v1.2.4-UPDATE.apk',version:'1.2.4'},
  {slug:'ko-thet-family',brand:'Ko Thet Family ဘောလုံးဂျာနယ်',tag:'journal-compatible-update-20261115',apk:'FC-kothet-v1.0.6-UPDATE.apk',version:'1.0.6'}
];
for (const e of expected) {
 test(e.slug + ' has correct APK release and two platforms only', () => {
   const html=fs.readFileSync(path.join(root,e.slug,'android','index.html'),'utf8');
   const apkUrl='https://github.com/futurecode064-cyber/future-code-football-daily/releases/download/'+e.tag+'/'+e.apk;
   assert.ok(html.includes(e.brand));
   assert.ok(html.includes('src="../assets/logo.webp"'));
   assert.ok(html.includes('href="../assets/logo.webp"'));
   assert.ok(html.includes('href="../../brand-app-download.css"'));
   assert.ok(html.includes('href="'+apkUrl+'"'));
   assert.ok(html.includes('Android APK v'+e.version));
   assert.ok(html.includes('Download · v'+e.version));
   assert.equal((html.match(/href="\.\.\/"/g)||[]).length,1,'iOS website link');
   assert.doesNotMatch(html,/Android APK ဖိုင် မတင်ရသေးပါ/);
   assert.doesNotMatch(html,/facebook|tiktok|telegram|social-links|follow/i);
   assert.ok(html.includes('iOS Website ဖွင့်ရန်'));
 });
}
