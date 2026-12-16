#!/usr/bin/env python3
"""Contrôle des publications du jour sur le domaine public.

Le contrôle lit le site tel que le voit le public, donc à travers le cache de
GitHub Pages (max-age=600). Juste après un déploiement, ce cache sert encore
l'ancienne version pendant quelques minutes : un article neuf peut y répondre
404 et manquer à l'accueil comme aux sitemaps. Le contrôle reprend donc ses
mesures jusqu'à expiration du cache avant de conclure. Passé ce délai, tout
défaut restant fait échouer le contrôle.

Un nombre de publications inférieur à l'objectif n'est qu'un avertissement :
la charte interdit d'écrire un article pour remplir un quota.
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

OBJECTIF = 5
NEWS_NS = '{http://www.google.com/schemas/sitemap-news/0.9}'


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'IntimeConviction-PublicationCheck/1.0', 'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(req, timeout=12) as res:
        return res.status, res.geturl(), res.headers.get('Content-Type', ''), res.read()


def norm(url):
    return urllib.parse.urlsplit(url).path.rstrip('/')


def hote(url):
    return urllib.parse.urlsplit(url).hostname


class Meta(HTMLParser):
    def __init__(self):
        super().__init__()
        self.title = ''
        self.in_title = False
        self.image = ''
        self.canonical = ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'meta' and a.get('property') == 'og:image':
            self.image = a.get('content', '')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a.get('href', '')

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data


class Accueil(HTMLParser):
    def __init__(self, base):
        super().__init__()
        self.base = base
        self.links = set()

    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            href = dict(attrs).get('href', '')
            if href:
                self.links.add(norm(urllib.parse.urljoin(self.base, href)))


def sitemap(base, url, visited):
    if url in visited:
        return set()
    visited.add(url)
    _, _, _, data = get(url)
    root = ET.fromstring(data)
    locs = [x.text.strip() for x in root.findall('.//{*}loc') if x.text]
    if root.tag.endswith('sitemapindex'):
        found = set()
        for loc in locs:
            if hote(loc) == hote(base):
                found.update(sitemap(base, loc, visited))
        return found
    return {norm(loc) for loc in locs}


def mesurer(base, manifest):
    """Un passage complet du contrôle. Renvoie le rapport et la liste des défauts."""
    paths = sorted(set(manifest['paths']) | set(manifest.get('priorityPaths', [])))
    urls = set()
    sitemap_error = None
    for name in ('/sitemap-index.xml', '/sitemap.xml'):
        try:
            urls.update(sitemap(base, base + name, set()))
        except Exception as e:
            sitemap_error = str(e)

    news_error = None
    news_urls = set()
    news_perimees = []
    try:
        status, final, _, data = get(base + '/news-sitemap.xml')
        if status != 200 or hote(final) != hote(base):
            raise ValueError('News sitemap HTTP/hôte invalide')
        root = ET.fromstring(data)
        if root.tag != '{http://www.sitemaps.org/schemas/sitemap/0.9}urlset':
            raise ValueError('News sitemap XML invalide')
        now = datetime.datetime.now(datetime.timezone.utc)
        for node in root.findall('{*}url'):
            loc = node.find('{*}loc')
            news = node.find(NEWS_NS + 'news')
            if loc is not None and loc.text and news is not None and hote(loc.text) == hote(base):
                date = news.findtext(NEWS_NS + 'publication_date')
                d = datetime.datetime.fromisoformat(date.replace('Z', '+00:00'))
                if d > now or now - d > datetime.timedelta(hours=48):
                    news_perimees.append(norm(loc.text))
                news_urls.add(norm(loc.text))
    except Exception as e:
        news_error = str(e)
    news_expected = {norm(p) for p in manifest.get('newsPaths', [])}
    missing_news = sorted(news_expected - news_urls)

    home = Accueil(base)
    accueil_error = None
    try:
        _, _, _, accueil = get(base + '/')
        home.feed(accueil.decode('utf-8', errors='replace'))
    except Exception as e:
        accueil_error = str(e)

    report = []
    for path in paths:
        url = base + path
        row = {'url': url, 'sitemap': norm(url) in urls, 'http': None, 'title': None, 'canonical_ok': False,
               'image_ok': False, 'error': None, 'accueil': norm(url) in home.links}
        try:
            status, final, _, data = get(url)
            row['http'] = status
            p = Meta()
            p.feed(data.decode('utf-8', errors='replace'))
            row['title'] = p.title.strip()
            row['canonical_ok'] = p.canonical == url and final == url
            if p.image:
                img = urllib.parse.urljoin(url, p.image)
                row['image'] = img
                if hote(img) == hote(base):
                    code, _, content_type, _ = get(img)
                    row['image_ok'] = code == 200 and content_type.startswith('image/')
        except Exception as e:
            row['error'] = str(e)
            row['http'] = getattr(e, 'code', row['http'])
        row['news_sitemap'] = norm(path) in news_urls if norm(path) in news_expected else None
        row['ok'] = (row['news_sitemap'] is not False and row['http'] == 200 and bool(row['title'])
                     and row['canonical_ok'] and row['image_ok'] and row['sitemap'] and row['accueil'])
        report.append(row)

    defauts = []
    if news_error:
        defauts.append('news sitemap illisible : ' + news_error)
    for p in missing_news:
        defauts.append('absent du news sitemap : ' + p)
    for p in news_perimees:
        defauts.append('date périmée ou future dans le news sitemap : ' + p)
    if accueil_error:
        defauts.append("page d'accueil illisible : " + accueil_error)
    if not report:
        defauts.append('aucune publication à contrôler')
    for row in report:
        if row['ok']:
            continue
        manques = []
        if row['http'] != 200:
            manques.append('HTTP ' + str(row['http']))
        if not row['title']:
            manques.append('titre absent')
        if not row['canonical_ok']:
            manques.append('canonical faux')
        if not row['image_ok']:
            manques.append('image absente ou illisible')
        if not row['sitemap']:
            manques.append('absent du sitemap')
        if not row['accueil']:
            manques.append("absent de l'accueil")
        if row['news_sitemap'] is False:
            manques.append('absent du news sitemap')
        defauts.append(row['url'] + ' : ' + ', '.join(manques))

    rapport = {'date': manifest['date'], 'objectif': OBJECTIF, 'nombre': len(paths), 'sitemap_entries': len(urls),
               'sitemap_error': None if urls else sitemap_error, 'news_sitemap_error': news_error,
               'news_sitemap_missing': missing_news, 'news_sitemap_perimees': news_perimees,
               'accueil_error': accueil_error, 'publications_du_jour': len(manifest['paths']), 'articles': report}
    return rapport, defauts


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('--manifest', default='controle-quotidien/manifest.json')
    ap.add_argument('--base', default='https://www.intimeconviction.fr')
    ap.add_argument('--sortie', default='controle-public/rapport.json')
    ap.add_argument('--attente-initiale', type=float, default=20, help='secondes avant la première mesure')
    ap.add_argument('--delai-max', type=float, default=720,
                    help='secondes pendant lesquelles un défaut peut encore venir du cache (max-age=600 + marge)')
    ap.add_argument('--intervalle', type=float, default=45, help='secondes entre deux mesures')
    args = ap.parse_args(argv)
    base = args.base.rstrip('/')
    manifest = json.loads(Path(args.manifest).read_text(encoding='utf-8'))

    time.sleep(args.attente_initiale)
    debut = time.monotonic()
    tentative = 0
    while True:
        tentative += 1
        rapport, defauts = mesurer(base, manifest)
        ecoule = time.monotonic() - debut
        if not defauts or ecoule + args.intervalle > args.delai_max:
            break
        print('Mesure {} : {} défaut(s), le cache public peut encore servir l\'ancienne version. Nouvelle mesure dans {:.0f} s.'
              .format(tentative, len(defauts), args.intervalle), flush=True)
        for d in defauts:
            print('  - ' + d, flush=True)
        time.sleep(args.intervalle)
    rapport['tentatives'] = tentative
    rapport['defauts'] = defauts

    sortie = Path(args.sortie)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text(json.dumps(rapport, ensure_ascii=False, indent=2), encoding='utf-8')

    resume = os.environ.get('GITHUB_STEP_SUMMARY')
    if resume:
        with open(resume, 'a', encoding='utf-8') as f:
            f.write('### Contrôle public des publications du jour\n\n')
            f.write('Objectif : {} originaux ; publications du jour : {} ; dernières publications contrôlées : {} ; mesures : {}.\n\n'
                    .format(OBJECTIF, rapport['publications_du_jour'], rapport['nombre'], tentative))
            f.write('| Article | HTTP | Canonical | Image | Sitemap | Accueil | Résultat |\n|---|---|---|---|---|---|---|\n')
            for row in rapport['articles']:
                f.write('| {} | {} | {} | {} | {} | {} | {} |\n'.format(row['url'], row['http'], row['canonical_ok'], row['image_ok'],
                                                                      row['sitemap'], row['accueil'], 'OK' if row['ok'] else 'À vérifier'))
            if defauts:
                f.write('\n**Défauts constatés :**\n\n' + ''.join('- ' + d + '\n' for d in defauts))

    if rapport['publications_du_jour'] < OBJECTIF:
        print('::warning::Objectif rédactionnel quotidien non atteint : {}/{} (avertissement, sans effet sur le résultat)'
              .format(rapport['publications_du_jour'], OBJECTIF))
    if defauts:
        for d in defauts:
            print('::error::' + d)
        print('Contrôle public en échec après {} mesure(s) sur {:.0f} s.'.format(tentative, time.monotonic() - debut))
        return 1
    print('Contrôle public réussi à la mesure {} : {} publication(s) vérifiée(s).'.format(tentative, rapport['nombre']))
    return 0


if __name__ == '__main__':
    sys.exit(main())
