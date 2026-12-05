import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export function mesurerDiversification(rows){
 const pages=new Map();
 for(const r of rows){
  const u=new URL(r.keys[0]);
  if(u.hostname!=='www.intimeconviction.fr'&&u.hostname!=='intimeconviction.fr')continue;
  const path=u.pathname;
  const p=pages.get(path)??{path,clicks:0,impressions:0,positionSum:0};
  const clicks=Number(r.clicks),impressions=Number(r.impressions),position=Number(r.position);
  if(!Number.isFinite(clicks)||!Number.isFinite(impressions)||!Number.isFinite(position)||clicks<0||impressions<0||clicks>impressions||position<1)throw Error('Mesure Search Console invalide');
  p.clicks+=clicks;p.impressions+=impressions;p.positionSum+=position*impressions;pages.set(path,p);
 }
 const sorted=[...pages.values()].sort((a,b)=>b.clicks-a.clicks||a.path.localeCompare(b.path));
 const total=sorted.reduce((s,p)=>s+p.clicks,0);
 const dominant=sorted[0]??null;
 const candidates=sorted.filter(p=>p!==dominant&&/^\/[^/]+\/\d{2}\/2026\/$/.test(p.path)&&p.impressions>=10).map(p=>({...p,position:p.positionSum/p.impressions,ctr:p.clicks/p.impressions})).sort((a,b)=>b.impressions-a.impressions||a.path.localeCompare(b.path)).slice(0,30);
 return {total,dominant:dominant?.path??null,partDominante:total?dominant.clicks/total:null,clicsHorsDominante:total-(dominant?.clicks??0),candidats:candidates};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){const d=JSON.parse(readFileSync(process.argv[2],'utf8'));if(d.hasMore)throw Error('Export incomplet');console.log(JSON.stringify(mesurerDiversification(d.rows),null,2));}
