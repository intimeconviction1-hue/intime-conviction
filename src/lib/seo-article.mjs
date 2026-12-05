export function donneesArticle({article,canonique,image,description,site,noindex=false}) {
  if(!article||noindex)return null;
  const url=new URL(canonique,site).href;
  const date=Date.parse(article.datePublished);
  const mod=Date.parse(article.dateModified);
  const dateModifiee=Number.isFinite(mod)&&Number.isFinite(date)&&mod>=date?article.dateModified:undefined;
  const auteur=typeof article.author==='string'?article.author.trim():'';
  const organisation=new URL('/#organisation',site).href;
  return {'@context':'https://schema.org','@type':article.type==='NewsArticle'?'NewsArticle':'Article','@id':url+'#article',url,headline:article.headline,description,datePublished:article.datePublished,...(dateModifiee?{dateModified:dateModifiee}:{}),...(auteur?{author:{'@type':article.authorType==='Organization'?'Organization':'Person',name:auteur,...(article.authorType==='Organization'?{url:new URL('/ligne-editoriale/',site).href}:{})}}:{}),publisher:{'@type':'Organization','@id':organisation,name:'Intime Conviction',url:new URL('/',site).href,logo:{'@type':'ImageObject',url:new URL('/favicon.svg',site).href}},...(image?{image:[{...image,...(article.imageCredit?{creditText:article.imageCredit}:{}),...(article.imageLicence&&/^https?:\/\//i.test(article.imageLicence)?{license:article.imageLicence}:{})}]}:{}),...(article.section?{articleSection:article.section}:{}),mainEntityOfPage:{'@type':'WebPage','@id':url},isAccessibleForFree:true,inLanguage:'fr-FR'};
}
export function jsonLd(obj){return JSON.stringify(obj).replace(/</g,'\\u003c');}
