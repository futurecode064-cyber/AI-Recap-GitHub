import json, pathlib, re, html, urllib.parse, urllib.request, subprocess
from concurrent.futures import ThreadPoolExecutor
root=pathlib.Path("football-daily")
date="2026-12-14"
paths=[root/"data/news/latest.json",root/f"data/news/archive/{date}.json"]
doc=json.loads(paths[0].read_text())
assert doc["date"]==date and len(doc["items"])==10
files=[
("Emirates Stadium - East stand Club Level.jpg","Emirates Stadium"),
("Stadio Olimpico Roma.jpg","Stadio Olimpico"),
("Coventry Building Society Arena november 2025.jpg","Coventry Building Society Arena"),
("Selhurst Park Stadium.jpg","Selhurst Park"),
("Milano - stadio Giuseppe Meazza - 202209050049.jpeg","San Siro"),
("Stadio Diego Armando Maradona 2022 (1).jpg","Stadio Diego Armando Maradona"),
("170928 Estadio Santiago Bernabéu (2).jpg","Santiago Bernabéu"),
("Estadio Metropolitano de Madrid.jpg","Metropolitano"),
("PreZero Arena wiki.jpg","PreZero Arena"),
("Roazhon Park 20190814.jpg","Roazhon Park")]
ua="FutureCodeFootballDaily/1.0 (licensed Commons editorial archive photo attribution)"
def clean(s):return html.unescape(re.sub(r"<[^>]+>","",s)).strip()
def fetch_one(x):
 i,(name,subject)=x
 params=urllib.parse.urlencode({"action":"query","titles":"File:"+name,"prop":"imageinfo","iiprop":"url|extmetadata","iiurlwidth":"1200","format":"json","redirects":"1"})
 req=urllib.request.Request("https://commons.wikimedia.org/w/api.php?"+params,headers={"User-Agent":ua})
 with urllib.request.urlopen(req,timeout=40) as res: data=json.load(res)
 page=next(iter(data["query"]["pages"].values()));info=page["imageinfo"][0];meta=info["extmetadata"]
 val=lambda k:clean(meta.get(k,{}).get("value",""))
 license=val("LicenseShortName");artist=val("Artist")
 assert license.startswith(("CC BY","CC0","Public domain","Public Domain")) and artist,(name,license,artist)
 dest=f"/assets/editorial-photos/{date}/{i+1:02d}.jpg";p=root/dest.lstrip("/");p.parent.mkdir(parents=True,exist_ok=True)
 url=info.get("thumburl") or info["url"]
 subprocess.run(["curl","--fail","--location","--silent","--show-error","--retry","2","--max-time","40","-A",ua,url,"-o",str(p)],check=True)
 assert p.read_bytes()[:2]==b"\xff\xd8" and p.stat().st_size>10000,(name,p)
 source=info["descriptionurl"];cap=f"မှတ်တမ်းဓာတ်ပုံ · {subject} · {artist} · {license} · ယခုဖြစ်ရပ်ဓာတ်ပုံ မဟုတ်ပါ။"
 story=doc["items"][i];story.update(image=dest,imageCredit=artist,imageCaption=cap,imageAlt=subject+" · မှတ်တမ်းဓာတ်ပုံ",imageSourceUrl=source,imageLicense=license,imageLicenseUrl=val("LicenseUrl"),imageFit="contain",photoVerification={"kind":"archive-photo","subject":subject,"sourceUrl":source,"captureDate":val("DateTimeOriginal"),"verifiedDate":date,"isCurrentEventPhoto":False})
 print("VERIFIED ARCHIVE PHOTO",i+1,subject,license,flush=True)
with ThreadPoolExecutor(max_workers=4) as e:list(e.map(fetch_one,enumerate(files)))
assert all(x.get("image") and x.get("imageLicense") for x in doc["items"])
for p in paths:p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
