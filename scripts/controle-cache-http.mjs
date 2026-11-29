// Contrôle non bloquant des en-têtes réellement servis par l'hébergement.
import { mkdir, writeFile } from 'node:fs/promises';
const base = new URL(process.env.IC_VISUAL_BASE_URL || 'https://www.intimeconviction.fr/');
const routes = new Set(['/', '/agenda/', '/feed.xml', '/sitemap.xml']);
const rapport = [];
try {
  const reponse = await fetch(base, {signal: AbortSignal.timeout(15000)});
  const html = await reponse.text();
  for (const match of html.matchAll(/(?:href|src)="(\/_astro\/[^"]+|\/illustrations-articles\/[^"]+)"/g)) {
    routes.add(match[1]);
    if (routes.size >= 16) break;
  }
} catch (error) { rapport.push({url:base.href, erreur:String(error)}); }
for (const route of routes) {
  const url = new URL(route, base);
  try {
    const res = await fetch(url, {method:'HEAD', signal:AbortSignal.timeout(12000)});
    rapport.push({url:url.href, statut:res.status, cacheControl:res.headers.get('cache-control'), age:res.headers.get('age'), etag:res.headers.get('etag'), lastModified:res.headers.get('last-modified'), type:res.headers.get('content-type')});
  } catch (error) { rapport.push({url:url.href, erreur:String(error)}); }
}
await mkdir('controle-cache-http', {recursive:true});
await writeFile('controle-cache-http/rapport.json', JSON.stringify(rapport,null,2)+'\n');
console.log(JSON.stringify(rapport,null,2));
