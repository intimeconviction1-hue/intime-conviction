import test from 'node:test';
import assert from 'node:assert/strict';
import {donneesArticle,jsonLd} from '../src/lib/seo-article.mjs';
const a={article:{type:'NewsArticle',headline:'Titre',author:'Rédaction',authorType:'Organization',datePublished:'2026-12-05T00:00:00Z',imageCredit:'Crédit',imageLicence:'https://creativecommons.org/licenses/by-sa/4.0/'},canonique:'/article/12/2026/',site:'https://www.intimeconviction.fr',description:'Résumé',image:{'@type':'ImageObject',url:'https://www.intimeconviction.fr/photo.webp',width:1200,height:800}};
test('NewsArticle avec auteur éditeur image et canonical',()=>{const r=donneesArticle(a);assert.equal(r['@type'],'NewsArticle');assert.equal(r.author['@type'],'Organization');assert.equal(r.publisher.name,'Intime Conviction');assert.equal(r.mainEntityOfPage['@id'],r.url);assert.equal(r.image[0].creditText,'Crédit');assert.equal(r.image[0].license,a.article.imageLicence);});
test('aucune signature ni date de modification inventée',()=>{const r=donneesArticle({...a,article:{...a.article,author:null,dateModified:'2026-12-04'}});assert.ok(!('author' in r));assert.ok(!('dateModified' in r));});
test('noindex exclu',()=>assert.equal(donneesArticle({...a,noindex:true}),null));
test('date de modification valide',()=>assert.equal(donneesArticle({...a,article:{...a.article,dateModified:'2026-12-06'}}).dateModified,'2026-12-06'));
test('JSON-LD échappe les fermetures de script',()=>{const x={titre:'</script>'};assert.ok(!jsonLd(x).includes('<'));assert.deepEqual(JSON.parse(jsonLd(x)),x);});
