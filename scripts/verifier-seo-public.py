import sys, json, urllib.request, urllib.parse, urllib.error, concurrent.futures, re, time
from html.parser import HTMLParser
from pathlib import Path
ORIGIN = "https://www.intimeconviction.fr"
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title=""; self.meta={}; self.canon=[]; self.ids=set(); self.links=[]; self.nav=None; self.in_title=False; self.ld=False; self.buf=""; self.schemas=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if a.get("id"): self.ids.add(a["id"])
        if tag=="title": self.in_title=True
        if tag=="meta": self.meta[a.get("name","").lower()]=a.get("content","")
        if tag=="link" and "canonical" in a.get("rel","").split(): self.canon.append(a.get("href"))
        if tag=="nav": self.nav=a.get("aria-label")
        if tag=="a" and self.nav and a.get("href"): self.links.append((self.nav,a["href"]))
        if tag=="script" and a.get("type")=="application/ld+json": self.ld=True; self.buf=""
    def handle_data(self,data):
        if self.in_title: self.title+=data
        if self.ld: self.buf+=data
    def handle_endtag(self,tag):
        if tag=="title": self.in_title=False
        if tag=="nav": self.nav=None
        if tag=="script" and self.ld:
            self.ld=False
            try: self.schemas.append(json.loads(self.buf))
            except ValueError: self.schemas.append({"invalid":True})
def fetch(url):
    if "--local" in sys.argv:
        path = urllib.parse.urlsplit(url).path
        p = Page(); p.feed((Path("dist") / urllib.parse.unquote(path).lstrip("/") / "index.html").read_text(encoding="utf-8"))
        return 200, url, p
    return fetch_http(url)

def fetch_http(url, opener=urllib.request.urlopen, sleep=time.sleep):
    # Un 429/5xx transitoire ne doit pas créer une fausse alerte définitive.
    # Les erreurs permanentes et les échecs après trois tentatives restent bloquants.
    for attempt in range(3):
        try:
            with opener(urllib.request.Request(url,headers={"User-Agent":"IntimeConviction-SEO-QA/1.0"}),timeout=30) as r:
                p=Page(); p.feed(r.read().decode("utf-8")); return r.status,r.url,p
        except urllib.error.HTTPError as exc:
            if exc.code not in (429, 500, 502, 503, 504) or attempt == 2: raise
            exc.close()
        except (urllib.error.URLError, TimeoutError):
            if attempt == 2: raise
        sleep(2 ** (attempt + 1))
def check_schema(article, lot):
    errors, warnings = [], []
    # Archives: ne jamais inventer une signature ou une photographie.
    # Les exigences des articles récents restent inchangées.
    for field in ("headline", "datePublished", "publisher", "author", "image"):
        if article.get(field):
            continue
        message = "JSON-LD champ absent: " + field
        if lot in (3, 4) and article.get("@type") == "Article" and field in ("author", "image") and field not in article:
            warnings.append(message)
        else:
            errors.append(message)
    return errors, warnings

def self_test():
    from unittest.mock import Mock
    failure = lambda code: urllib.error.HTTPError(ORIGIN, code, "test", {}, None)
    response = Mock(status=200, url=ORIGIN)
    response.read.return_value = b"<title>test</title>"
    from contextlib import nullcontext
    pause = Mock()
    opener = Mock(side_effect=[failure(503), nullcontext(response)])
    assert fetch_http(ORIGIN, opener, pause)[0] == 200 and opener.call_count == 2 and pause.call_count == 1
    for code, attempts in ((404, 1), (503, 3)):
        opener = Mock(side_effect=failure(code))
        try: fetch_http(ORIGIN, opener, Mock())
        except urllib.error.HTTPError as exc: assert exc.code == code and opener.call_count == attempts
        else: raise AssertionError("erreur HTTP non propagée")
    archive = {"@type":"Article","headline":"Archive","datePublished":"2009-01-01","publisher":{"name":"Journal"}}
    assert check_schema(archive, 3) == ([], ["JSON-LD champ absent: author", "JSON-LD champ absent: image"])
    assert len(check_schema(archive, 1)[0]) == 2
    assert len(check_schema(dict(archive, **{"@type":"NewsArticle"}), 3)[0]) == 2
    assert check_schema(dict(archive, author={}), 3)[0] == ["JSON-LD champ absent: author"]
    assert check_schema(dict(archive, datePublished=""), 3)[0] == ["JSON-LD champ absent: datePublished"]

def check(row):
    url=ORIGIN+row["path"]; out={"url":url,"lot":row["lot"],"errors":[]}; errors=out["errors"]
    try:
        status,final,p=fetch(url); out.update(status=status,final=final,title=p.title,description=p.meta.get("description"),canonical=p.canon)
        if status!=200 or final!=url: errors.append("HTTP ou redirection")
        if p.title.strip()!=row["titre"]: errors.append("titre")
        if p.meta.get("description")!=row["description"]: errors.append("description")
        if p.canon!=[url]: errors.append("canonical")
        if "noindex" in p.meta.get("robots","").lower(): errors.append("noindex")
        articles=[s for s in p.schemas if isinstance(s,dict) and s.get("@type") in ("Article","NewsArticle")]
        out["article_types"]=[s.get("@type") for s in articles]
        if len(articles)!=1: errors.append("JSON-LD Article")
        else:
            schema_errors, schema_warnings = check_schema(articles[0], row["lot"])
            errors.extend(schema_errors)
            out["warnings"] = schema_warnings
            if row["lot"] in (3, 4) and articles[0].get("description") != row["description"]:
                errors.append("JSON-LD description historique")
        if any(isinstance(s,dict) and s.get("invalid") for s in p.schemas): errors.append("JSON-LD invalide")
        label="Repères pour comprendre la justice" if row["lot"]==1 else ("Repères judiciaires territoriaux" if row["lot"]==2 else "Repères de lecture des archives")
        out["links"]=[href for nav,href in p.links if nav==label]
        if not out["links"]: errors.append("maillage absent")
        if row["lot"] in (3, 4) and set(out["links"])!={"/comprendre/","/jurisprudence/"}: errors.append("maillage archives incomplet")
        for href in out["links"]:
            dest=urllib.parse.urljoin(url,href); target,fragment=urllib.parse.urldefrag(dest)
            if not target.startswith(ORIGIN+"/"): errors.append("maillage externe"); continue
            try:
                code,_,linked=fetch(target)
                if code!=200 or (fragment and fragment not in linked.ids): errors.append("lien ou ancre: "+href)
            except Exception as e: errors.append("lien: "+href+" "+str(e))
    except Exception as e: errors.append("fetch: "+str(e))
    return out
self_test()
if "--self-test" in sys.argv:
    print("8 contrôles de régression réussis")
    raise SystemExit(0)
rows=json.loads(Path("scripts/seo-public-60.json").read_text())
expected=150 if "--150" in sys.argv else (100 if "--all" in sys.argv else 60)
if expected>=100: rows+=json.loads(Path("src/lib/seo-lot3-metadonnees.json").read_text())
if expected==150: rows+=json.loads(Path("src/lib/seo-lot4-metadonnees.json").read_text())
assert len(rows)==len({r["path"] for r in rows})==expected
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool: results=list(pool.map(check,rows))
report={"total":len(results),"ok":sum(not r["errors"] for r in results),"results":results}
Path("audit-seo-local.json" if "--local" in sys.argv else "audit-seo-public.json").write_text(json.dumps(report,ensure_ascii=False,indent=2))
for r in results: print(r["url"], "OK" if not r["errors"] else "; ".join(r["errors"]))
print("BILAN",report["ok"],"/",report["total"])
print("Archives avec renseignements non documentés:",sum(bool(r.get("warnings")) for r in results))
raise SystemExit(0 if report["ok"]==expected else 1)
