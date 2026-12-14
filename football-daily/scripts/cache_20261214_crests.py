import json, pathlib, re, struct, subprocess
from concurrent.futures import ThreadPoolExecutor
root=pathlib.Path("football-daily")
day="2026-12-14"
paths=[root/"data/today.json",root/f"data/odds/{day}.json"]
docs=[json.loads(p.read_text()) for p in paths]
assert all(d["reportDate"]==day and len(d["matches"])==17 for d in docs)
jobs={}
for d in docs:
 for m in d["matches"]:
  for key in ["homeCrestUrl","awayCrestUrl","leagueLogoUrl"]:
   url=m[key]
   match=re.fullmatch(r"https://media\.api-sports\.io/football/(teams|leagues)/(\d+)\.png",url)
   if match:
    kind,id=match.groups()
    local=f"/assets/team-logos/{day}/api-{id}.png" if kind=="teams" else f"/assets/league-logos/{m['leagueCode']}.png"
    jobs[url]=local
    m[key]=local
def validate(p):
 b=p.read_bytes()
 assert b[:8]==b'\x89PNG\r\n\x1a\n' and len(b)>100, str(p)
 w,h=struct.unpack(">II",b[16:24]); assert 20<=w<=3000 and 20<=h<=3000,(str(p),w,h)
def download(item):
 url,local=item
 if url=="https://media.api-sports.io/football/teams/3483.png":url="https://www.chrobry-glogow.pl/klub/herby/chrobry-glogow-herb-RGB.png"
 p=root/local.lstrip("/")
 p.parent.mkdir(parents=True,exist_ok=True)
 subprocess.run(["curl","--fail","--location","--silent","--show-error","--retry","2","--max-time","35",url,"-o",str(p)],check=True)
 validate(p)
 print("VALID PNG",url,local,flush=True)
with ThreadPoolExecutor(max_workers=6) as e: list(e.map(download,jobs.items()))
aliases={}
for d in docs:
 for m in d["matches"]:
  for key in ["homeCrestUrl","awayCrestUrl","leagueLogoUrl"]:
   url=m[key];assert url.startswith("/assets/"),url
   validate(root/url.lstrip("/"))
  for label in [m["league"],m["leagueDisplay"]]:aliases[label]=m["leagueLogoUrl"]
for p,d in zip(paths,docs):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
for name in ["main-export-logos.js","brand-export-data.js"]:
 p=root/name;s=p.read_text()
 marker="function leagueCrest(league){"
 assert s.count(marker)==1
 s=s.replace(marker,marker+"\n const fcDec14Aliases="+json.dumps(aliases,ensure_ascii=False)+"; if(fcDec14Aliases[league])return new URL(fcDec14Aliases[league],document.baseURI).href;")
 marker="function imageUrl(src){"
 assert s.count(marker)==1
 s=s.replace(marker,marker+"\n if(typeof src==='string' && /^\\/assets\\//.test(src))return new URL(src,document.baseURI).href;")
 p.write_text(s,encoding="utf-8")
for brand in ["ykz-family","kmm-sport-hub","ko-thet-family","bw-sport","future-code-journal"]:
 for name in ["index.html","odds.html"]:
  p=root/brand/name;s=p.read_text();s,n=re.subn(r"brand-export-data\.js\?v=[^\"']+", "brand-export-data.js?v=20261214-complete-logos",s)
  assert n==1,(brand,name,n)
  p.write_text(s,encoding="utf-8")
p=root/"tests/brand-png-daily-contract.test.cjs"
s=p.read_text().replace(r"brand-export-data\.js\?v=20261115-(?:complete-logos|ktf-export-js-crash-fix|daily-png-contract)",r"brand-export-data\.js\?v=(?:20261115-(?:complete-logos|ktf-export-js-crash-fix|daily-png-contract)|20261214-complete-logos)")
p.write_text(s,encoding="utf-8")
print("All 34 club crest references and 17 league crest references point to validated local PNG files.")
