"""Préparer 50 archives supplémentaires sans modifier les 150 URL validées."""
import json, re, xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html.parser import HTMLParser

ORIGIN = "https://www.intimeconviction.fr"
class Metadata(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ""; self.in_title = False; self.description = ""; self.canon = []; self.noindex = False
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title": self.in_title = True
        if tag == "meta" and a.get("name") == "description": self.description = a.get("content", "")
        if tag == "meta" and a.get("name") == "robots": self.noindex |= "noindex" in a.get("content", "").lower()
        if tag == "link" and "canonical" in a.get("rel","").split(): self.canon.append(a.get("href"))
    def handle_data(self, data):
        if self.in_title: self.title += data
    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False

def select(paths, existing, read, count=50):
    rows = []
    for path in sorted(set(paths) - set(existing), key=lambda p: (p.split("/")[-2], p)):
        if not re.fullmatch(r"/[^/]+/(?:0[1-9]|1[0-2])/(?:200[0-9]|201[0-9]|202[0-5])/", path): continue
        p = Metadata()
        try: p.feed(read(path))
        except (OSError, UnicodeError): continue
        if p.noindex or p.canon != [ORIGIN+path] or not p.title.strip() or not p.description.strip(): continue
        rows.append(dict(path=path, lot=5, titre_actuel=p.title.strip(), description_actuelle=p.description.strip()))
        if len(rows) == count: break
    return rows

def self_test():
    p="/archive/01/2009/"; q="/autre/02/2010/"
    def html(path): return f'<title>Archive</title><meta name="description" content="Résumé"><link rel="canonical" href="{ORIGIN+path}">'
    assert len(select([p,p,q], [p], html)) == 1
    assert select([q], [], lambda p: html(p)+'<meta name="robots" content="noindex">') == []
    assert select([q], [], lambda p: html("/wrong/")) == []
    assert select(["/agenda/"], [], html) == []
    assert select([p,q], [], html, 1)[0]["path"] == p
    print("5 tests sélection lot 5 réussis")

def main():
    self_test()
    if "--self-test" in __import__("sys").argv: return
    existing = json.loads(Path("scripts/seo-public-60.json").read_text()) + json.loads(Path("src/lib/seo-lot3-metadonnees.json").read_text()) + json.loads(Path("src/lib/seo-lot4-metadonnees.json").read_text())
    known = {r["path"] for r in existing}
    assert len(existing) == len(known) == 150
    paths = set()
    for xml in Path("dist").glob("sitemap*.xml"):
        root = ET.parse(xml).getroot()
        if root.tag.endswith("urlset"):
            for loc in root.findall("./{*}url/{*}loc"):
                if loc.text and loc.text.startswith(ORIGIN+"/"): paths.add(urlsplit(loc.text).path)
    missing = sorted(known - paths)
    rows = select(paths, known, lambda p: (Path("dist") / unquote(p).lstrip("/") / "index.html").read_text(encoding="utf-8"))
    report = {"base":len(known), "sitemap_entries":len(paths), "base_absente_sitemap":missing, "candidats":rows, "statut":"à enrichir et valider individuellement"}
    Path("seo-candidats-lot5-50.json").write_text(json.dumps(report, ensure_ascii=False, indent=2))
    print(f"Base sitemap: {150-len(missing)}/150; candidats: {len(rows)}/50")
    if missing or len(rows)!=50: raise SystemExit(1)

if __name__ == "__main__": main()
