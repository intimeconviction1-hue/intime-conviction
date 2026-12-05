import test from 'node:test';
import assert from 'node:assert/strict';
import {mesurerDiversification} from '../scripts/auditer-diversification.mjs';
const r=(slug,clicks,impressions,position=10)=>({keys:['https://www.intimeconviction.fr/'+slug],clicks,impressions,position});
test('mesure la concentration et exclut le leader des candidats',()=>{const v=mesurerDiversification([r('a/11/2026/',70,100),r('b/11/2026/',30,80)]);assert.equal(v.partDominante,.7);assert.equal(v.clicsHorsDominante,30);assert.equal(v.candidats[0].path,'/b/11/2026/');});
test('aucun trafic ne produit pas de ratio fictif',()=>assert.equal(mesurerDiversification([]).partDominante,null));
test('fusionne les variantes URL',()=>{const v=mesurerDiversification([r('a/11/2026/',5,10),r('a/11/2026/?x=1',6,10)]);assert.equal(v.total,11);assert.equal(v.partDominante,1);});
test('refuse les mesures incohérentes',()=>assert.throws(()=>mesurerDiversification([r('a/11/2026/',20,10)])));
