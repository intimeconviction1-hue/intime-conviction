import test from 'node:test';
import assert from 'node:assert/strict';
import {sectionActive} from '../src/lib/navigation-premium.mjs';
const actualite={titre:'Actualité',href:'/rubrique/cours-du-jour/#articles-redaction',liens:[{href:'/rubrique/la-cour-se-leve/'}]};
const agenda={titre:'Agenda',href:'/agenda/',liens:[{href:'/annuaire/#repertoire'}]};
test('rubrique active sur les articles sans modifier leur URL historique',()=>{
  assert.equal(sectionActive(actualite,'/proces/12/2026/','la-cour-se-leve'),true);
  assert.equal(sectionActive(agenda,'/proces/12/2026/','la-cour-se-leve'),false);
});
test('sous-parcours et routes exactes actifs, sans faux préfixe',()=>{
  assert.equal(sectionActive(agenda,'/agenda/75/'),true);
  assert.equal(sectionActive(agenda,'/annuaire/'),true);
  assert.equal(sectionActive(agenda,'/agenda-autre/'),false);
  assert.equal(sectionActive(actualite,'/rubrique/cours-du-jour/'),true);
});
