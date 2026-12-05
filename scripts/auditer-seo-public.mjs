import {prioritesSEO} from '../src/lib/priorites-seo.mjs';
import {seoLot2} from '../src/lib/seo-lot2.mjs';
import {decodeHTML} from 'entities';
import {writeFileSync} from 'node:fs';
const origin='https://www.intimeconviction.fr';
export const cibles=[...Object.entries(prioritesSEO).map(([slug,meta])=>({path:'/'+slug+'/'+(/^(isere-pont|haute-savoie-archamps)/.test(slug)?'12':'11')+'/2026/',...meta})),...Object.entries(seoLot2).map(([path,meta])=>({path,...meta}))];
const attr=(tag,key)=>decodeHTML(tag?.match(new RegExp('(?:^|\\s)'+key+'=["\\\']([^"\\\']*)["\\\']','i'))?.[1]??'');
export function examiner(html,cible){
 const tags=html.match(/<(?:meta|link)\b[^>]*>/gi)??[];
 const titre=decodeHTML(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]??'').trim();
 const description=attr(tags.find(t=>attr(t,'name')==='description'),'content');
 const canonical=attr(tags.find(t=>attr(t,'rel')==='canonical'),'href');
 const schemas=[...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(m=>{try{return [JSON.parse(m[1])]}catch{return []}});
 const article=schemas.find(s=>['Article','NewsArticle'].includes(s['@type']));
 const liens=[...html.matchAll(/<nav\b[^>]*aria-label=["'](?:Repères pour comprendre la justice|Repères judiciaires territoriaux)["'][^>]*>([\s\S]*?)<\/nav>/gi)].flatMap(m=>[...m[1].matchAll(/href=["']([^"']+)["']/g)].map(x=>decodeHTML(x[1])));
 return {titre,description,canonical,liens,checks:{titre:titre===cible.titre,description:description===cible.description,canonical:canonical===origin+cible.path,schema:article?.url===origin+cible.path&&Boolean(article.headline&&article.datePublished&&article.publisher),maillage:liens.length>0}};
}
export async function audit(){
 const rows=[];
 for(let i=0;i<cibles.length;i+=5)rows.push(...await Promise.all(cibles.slice(i,i+5).map(async c=>{try{const r=await fetch(origin+c.path,{redirect:'manual',signal:AbortSignal.timeout(20000)});return {path:c.path,status:r.status,...examiner(await r.text(),c)}}catch(e){return {path:c.path,error:String(e)}}})));
 const links=[...new Set(rows.flatMap(r=>r.liens??[]))];const destinations=[];
 for(const link of links){try{const u=new URL(link,origin);if(u.origin!==origin)continue;const r=await fetch(u,{signal:AbortSignal.timeout(20000)});const html=await r.text();const fragment=decodeURIComponent(u.hash.slice(1));destinations.push({link,status:r.status,ancre:!fragment||[...html.matchAll(/\bid=["']([^"']+)["']/g)].some(m=>m[1]===fragment)})}catch(e){destinations.push({link,error:String(e)})}}
 const valides=rows.filter(r=>r.status===200&&Object.values(r.checks??{}).every(Boolean)).length;
 const rapport={date:new Date().toISOString(),total:rows.length,valides,rows,destinations};writeFileSync('audit-seo-public.json',JSON.stringify(rapport,null,2));console.log(JSON.stringify(rapport,null,2));if(valides!==60||destinations.some(d=>d.status!==200||!d.ancre))process.exitCode=1;
}
if(process.argv.includes('--public'))await audit();
