import argparse, json, subprocess, re, datetime, urllib.request, urllib.parse, xml.etree.ElementTree as ET
from pathlib import Path
from html.parser import HTMLParser
from zoneinfo import ZoneInfo
from guard import verify_sha, cache_allowed
BASE='https://www.intimeconviction.fr'
def git(repo,*args): return subprocess.check_output(['git','-C',repo,*args],text=True).strip()
def check_sha(repo, expected=None):
    if expected is not None:
        return verify_sha(expected,git(repo,'rev-parse','HEAD'),expected)
    rows=git(repo,'ls-remote','--exit-code','origin','refs/heads/main').splitlines()
    if len(rows)!=1: raise ValueError('Ambiguous remote main')
    sha,ref=rows[0].split()
    if ref!='refs/heads/main': raise ValueError('Wrong ref')
    return verify_sha(sha,git(repo,'rev-parse','HEAD'),expected)
def paths(repo):
    editions={}; now=datetime.datetime.now(datetime.timezone.utc)
    redirects_file=Path(repo).parent / "src/lib/adresses-articles.mjs"
    redirects=set(re.findall(r"^\s*'(/[^']+)':\s*'/[^']+',?\s*$", redirects_file.read_text(encoding="utf-8"), re.M)) if redirects_file.exists() else set()
    for f in Path(repo,'articles').rglob('*.json'):
        a=json.loads(f.read_text()); p=a.get('chemin','')
        if a.get('verificationEnCours') is True or not re.fullmatch(r"rédaction d[’']intime conviction",a.get('auteur','').strip(),re.I): continue
        d=datetime.datetime.fromisoformat(a['date'].replace('Z','+00:00'))
        if d.tzinfo is None: d=d.replace(tzinfo=datetime.timezone.utc)
        if p not in redirects and d<=now and re.fullmatch(r'/[^/]+/\d{2}/\d{4}/',p): editions.setdefault(d.astimezone(ZoneInfo("Europe/Paris")).date(),set()).add(p)
    if not editions: raise ValueError('Empty edition')
    return editions[max(editions)]
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url,headers={'Cache-Control':'no-cache','User-Agent':'IC-PublicationGuard/1.0'}),timeout=15) as r:
        if r.status!=200 or urllib.parse.urlsplit(r.geturl()).netloc!=urllib.parse.urlsplit(BASE).netloc: raise ValueError('Invalid public response')
        body=r.read(4_000_001)
        if len(body)>4_000_000: raise ValueError("Response too large")
        return r.geturl(),body
class CanonicalParser(HTMLParser):
    def __init__(self):
        super().__init__(); self.urls=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='link' and 'canonical' in a.get('rel','').lower().split():
            self.urls.append(a.get('href',''))
def public_check(repo,sha,marker,fetch=get):
    expected=paths(repo); rss=set()
    for endpoint in ['/feed.xml']:
        try:
            _,body=fetch(BASE+endpoint); root=ET.fromstring(body)
            if root.tag!='rss': continue
            links={urllib.parse.urlsplit(x.text).path for x in root.findall('./channel/item/link') if x.text and x.text.startswith(BASE+'/') and not urllib.parse.urlsplit(x.text).query and not urllib.parse.urlsplit(x.text).fragment}
            if expected<=links: rss=links; break
        except Exception: continue
    public=set()
    for p in expected:
        try:
            final,body=fetch(BASE+p)
            parser=CanonicalParser()
            parser.feed(body.decode('utf-8',errors='replace'))
            if final==BASE+p and parser.urls==[BASE+p]: public.add(p)
        except Exception: continue
    return cache_allowed(sha,sha,marker,expected,rss,public)
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('mode',choices=['sha','public']); p.add_argument('repo'); p.add_argument('--expected'); p.add_argument('--marker'); a=p.parse_args(); sha=check_sha(a.repo,a.expected)
    if a.mode=='sha': print(sha)
    elif not public_check(a.repo,sha,a.marker if a.marker is not None else sha): raise SystemExit('Public RSS/pages not validated')
