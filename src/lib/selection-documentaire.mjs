// Sélection déterministe : une preuve documentaire prime sur la rotation.
export function choisirPhotos(articles, catalogue, droits, historique={}, reserves=[]){
 const normal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const valide=s=>typeof s==='string'&&s.trim().length>0;
 const autorise=x=>{const d=droits[x.image];if(x.statut==='unique'&&d?.statut==='autorise_responsable'&&d.usageEditorial===true&&d.portee==='generique'&&d.contexteGeneriqueAutorise===true&&['frontons','architecture'].includes(x.categorie)&&valide(d.legende)&&valide(d.creditCatalogue))return true;return x.statut==='unique'&&d?.statut==='verifie'&&d?.usageEditorial===true&&['juridiction','generique'].includes(d.portee)&&[d.auteur,d.licence,d.source,d.lienLicence,d.legende].every(valide)&& (d.portee==='generique'?d.sansPersonneIdentifiable===true:Array.isArray(d.juridictions)&&d.juridictions.length>0);};
 const candidats=catalogue.filter(autorise).filter(x=>!reserves.includes(x.image));
 const counts=new Map(), recent=new Map(), categories=new Map(), selections={}, manquants=[];
 const jour=s=>{const t=Date.parse(s);return Number.isFinite(t)?t:NaN;};
 const rotationMs=90*86400000;
 const categorie=x=>x.categorie||droits[x.image]?.categorie||'';
 const dernierUsage=(image,date)=>{const t=jour(date);return Number.isFinite(t)&&(recent.get(image)??[]).some(v=>v>=t-rotationMs&&v<=t)?1:0;};
 // Les affectations historiques sont réservées même si la page disparaît.
 for(const x of Object.values(historique)){if(x?.image){counts.set(x.image,(counts.get(x.image)??0)+1);const t=jour(x.date);if(Number.isFinite(t)){const dates=recent.get(x.image)??[];dates.push(t);recent.set(x.image,dates);}}}
 const ordre=[...articles].sort((a,b)=>String(b.date).localeCompare(String(a.date))||a.chemin.localeCompare(b.chemin));
 for(const a of ordre){
  const lieu=normal(a.juridiction);
  const pertinence=x=>{const d=droits[x.image];return d.portee==='juridiction'&&lieu&&d.juridictions.some(j=>normal(j)===lieu)?2:d.portee==='generique'?1:0;};
  const eligibles=candidats.filter(x=>pertinence(x)>0);
  const precedent=eligibles.find(x=>x.image===historique[a.chemin]?.image);
  const meilleur=Math.max(0,...eligibles.map(pertinence));
  const choisi=precedent&&pertinence(precedent)===meilleur?precedent:eligibles.sort((x,y)=>pertinence(y)-pertinence(x)||dernierUsage(x.image,a.date)-dernierUsage(y.image,a.date)||(counts.get(x.image)??0)-(counts.get(y.image)??0)||(categories.get(categorie(x))??0)-(categories.get(categorie(y))??0)||x.image.localeCompare(y.image))[0];
  if(!choisi){manquants.push(a.chemin);continue;}
  const d=droits[choisi.image];selections[a.chemin]={...d,image:choisi.image,auteur:d.auteur??'Auteur individuel non renseigné',source:d.source??'/ligne-editoriale/',licence:d.licence??'Autorisation déclarée par le responsable du fonds',lienLicence:d.lienLicence??'/ligne-editoriale/',creditCatalogue:d.creditCatalogue};
  if(historique[a.chemin]?.image!==choisi.image){counts.set(choisi.image,(counts.get(choisi.image)??0)+1);const t=jour(a.date);if(Number.isFinite(t)){const dates=recent.get(choisi.image)??[];dates.push(t);recent.set(choisi.image,dates);}}
  categories.set(categorie(choisi),(categories.get(categorie(choisi))??0)+1);
 }
 return {selections,manquants,usages:Object.fromEntries(counts)};
}
