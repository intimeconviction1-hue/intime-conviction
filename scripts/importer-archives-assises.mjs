import { mkdir, writeFile } from 'node:fs/promises';
const dir = 'public/images/archives-assises';
const archives = [
  ['carnavalet-assises.jpg', "File:A la cour d'assises, G.25099.jpg", ['CC0']],
  ['jury-gorguloff-1932.jpg', 'File:Procès Gorguloff, les jurés - btv1b53257852q.jpg', ['Public domain','PD']]
];
await mkdir(dir,{recursive:true});
for (const [name,title,licenses] of archives) {
  const params = new URLSearchParams({action:'query',titles:title,prop:'imageinfo',iiprop:'url|extmetadata|mime',iiurlwidth:'1200',format:'json'});
  const headers={'User-Agent':'IntimeConvictionArchiveImporter/1.0 (https://www.intimeconviction.fr/)'};
  const response=await fetch('https://commons.wikimedia.org/w/api.php?'+params,{headers,signal:AbortSignal.timeout(30000)});
  if(!response.ok) throw new Error('Notice indisponible: '+response.status);
  const data=await response.json();
  const info=Object.values(data.query.pages)[0]?.imageinfo?.[0];
  const license=info?.extmetadata?.LicenseShortName?.value;
  if(!info || !licenses.includes(license)) throw new Error('Licence non validée: '+title+' '+license);
  const allowed = value => { try { const u=new URL(value); return u.protocol==='https:' && u.hostname==='upload.wikimedia.org'; } catch { return false; } };
  const url=[info.thumburl,info.url].find(allowed);
  if(!url) throw new Error('Hôte non autorisé: '+[info.thumburl,info.url].filter(Boolean).map(v=>new URL(v).hostname).join(', '));
  const img=await fetch(url,{headers,signal:AbortSignal.timeout(60000)});
  if(!img.ok || !img.headers.get('content-type')?.includes('image/jpeg')) throw new Error('JPEG indisponible: '+title);
  const bytes=Buffer.from(await img.arrayBuffer());
  if(bytes.length>8000000 || bytes[0]!==255 || bytes[1]!==216) throw new Error('JPEG invalide');
  await writeFile(dir+'/'+name,bytes);
  await writeFile(dir+'/'+name+'.json',JSON.stringify({title,license,source:info.descriptionurl,artist:info.extmetadata?.Artist?.value,download:url},null,2));
  console.log(name,bytes.length,license);
}
