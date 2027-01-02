// Le déroulé du procès. Un générateur produit des temps (répliques, pièces, choix) ; le moteur lui renvoie les choix du joueur.
import {FAITS, QUESTIONS, cite} from './dossier.mjs';

// ---------- temps élémentaires
const dit=(qui,texte,o={})=>({t:'dit',qui,texte,...o});
const recit=(texte,o={})=>({t:'recit',texte,...o});
const prive=(texte)=>({t:'prive',texte});
const fait=(id,o={})=>({t:'dit',qui:FAITS[id].qui,texte:FAITS[id].cit,fait:id,piece:FAITS[id].p,...o});
const note=id=>({t:'note',fait:id});
const piece=(id,o={})=>({t:'piece',id,...o});
const son=(nom,texte)=>({t:'son',nom,texte});
const plan=(nom,duree=3)=>({t:'plan',nom,duree});
const carton=(titre,heure,sous)=>({t:'carton',titre,heure,sous});
const question=(id,invite,options,o={})=>({t:'choix',id,invite,options,...o});

// Qui parle quand le joueur agit, selon sa place
const voix=(c,q,qp=q)=>({
 defense:[dit('defense',q,{moi:true})],'avocat-general':[dit('avocat-general',q,{moi:true})],president:[dit('president',qp,{moi:true})],
 jure:[recit('Votre billet passe de main en main jusqu’à la présidente.'),dit('president',qp,{billet:true})],
 accuse:[recit('Vous vous penchez. Maître Sarr écoute, puis se lève.'),dit('defense',q)],
}[c.role]??[dit('defense',q)]);

// ---------- séquence 1 : la voix
const VOIX={
 vue:{
  l:{defense:'« Vous étiez où, à ce moment-là ? »','avocat-general':'« Dites à la cour où vous vous teniez. »',president:'« Situez-vous dans le bâtiment, madame. »',jure:'Faire demander où elle se tenait',accuse:'Souffler un mot à votre avocate : « vestiaire »',temoin:'Dire où vous étiez'},
  q:'Vous étiez où, à ce moment-là ?',aide:'Elle a entendu. A-t-elle pu voir ?',mots:['ou','place','tenait','teniez','situ','vestiaire','vu','voir','vue','visible','palier','porte'],
  *joue(c){ yield* voix(c,this.q); yield dit('vignal','Au vestiaire. J’avais encore le ticket du monsieur du balcon dans la main.',{son:'ticket'}); },
  relances:{
   ouie:{q:'Vous l’avez donc entendu ?',lt:'« Oui. Je n’ai jamais dit que je l’avais vu. »',aide:'Distinguer ce qu’elle a vu de ce qu’elle a entendu.',*joue(c){yield* voix(c,this.q);yield dit('vignal','Oui.');yield fait('OUIE');if(c.role==='defense')yield recit('Un juré raye un mot dans son carnet. Il avait écrit « vu ».')}},
   champ:{q:'Montrez-nous le vestiaire sur la maquette.',lt:'Vous placer vous-même sur la maquette',aide:'Vérifier ce qu’on aperçoit depuis le comptoir.',*joue(c){yield* voix(c,this.q);yield piece('P2',{jeu:'champ'});yield fait('CHAMP')}},
   trop:{seul:['temoin'],lt:'« C’était lui, je vous dis. »',aide:'Une affirmation trop large peut vous être relue.',*joue(c){yield dit('vignal','C’était lui, je vous dis.',{moi:true});yield dit('defense','Je demande la lecture de sa première déposition.');yield piece('P1');yield fait('RECIT');yield dit('defense','Le pas, madame. Pas l’homme.');
     const r=yield question('rectifier','La salle attend.',[{id:'oui',label:'Rectifier : « Le pas. J’ai entendu un pas. »',aide:'Votre première phrase reste au dossier. La seconde s’y ajoute.'},{id:'non',label:'Ne rien ajouter'}]);
     if(r==='oui'){yield dit('vignal','Le pas. J’ai entendu un pas.',{moi:true,rectifie:true});yield fait('OUIE')}else yield recit('Vous gardez les mains posées bien à plat. Le greffier a tout noté.')}},
  }},
 colette:{
  l:{defense:'« À qui en avez-vous parlé en premier ? »','avocat-general':'« Qui avez-vous prévenu ? »',president:'« Qui vous a parlé en premier, ce soir-là ? »',jure:'Faire demander à qui elle en a parlé',accuse:'Écrire un prénom sur un papier : « Colette »',temoin:'Raconter ce qui s’est passé juste après'},
  q:'À qui en avez-vous parlé en premier ?',aide:'Un souvenir peut recevoir un nom après coup.',mots:['colette','ouvreuse','parle','premier','prevenu','raconte','souffle','nom','dit quoi','mots'],
  *joue(c){ yield* voix(c,this.q); yield dit('vignal','À Colette. Enfin, c’est elle qui m’a parlé.'); },
  relances:{
   mots:{q:'Quels ont été ses mots, exactement ?',lt:'« Elle m’a demandé : “C’était encore Simon ?” »',aide:'Demander les mots exacts, pas le résumé.',*joue(c){yield* voix(c,this.q);yield recit('Elle regarde ses mains. Longtemps.');yield fait('COL_MOTS');yield* rappelColette(c)}},
   presence:{q:'Colette se trouvait donc avec vous ?',lt:'« Elle était là, c’est tout. »',aide:'Établir sa présence, sans demander ce qu’elle a dit.',*joue(c){yield* voix(c,this.q);yield fait('COL_PRESENTE');yield prive(c.role==='temoin'?'Vous n’avez pas répété sa phrase. Personne ne vous l’a demandée.':'Elle a hésité avant de répondre. Vous n’avez pas demandé ce que Colette avait dit.')}},
  }},
 pas:{
  l:{defense:'« Vous vous êtes trompée, alors ? »','avocat-general':'« Décrivez-nous ce pas. »',president:'« Qu’avez-vous entendu, précisément ? »',jure:'Faire demander ce qu’elle a entendu au juste',accuse:'Vous lever : « C’était pas moi ! »',temoin:'Décrire le bruit, rien que le bruit'},
  q:'Qu’avez-vous entendu, précisément ?',aide:'Reconnaît-on quelqu’un à son pas ?',mots:['pas','bruit','entendu','marche','grince','son','rythme','trompe','reconnu','reconnaitre','erreur'],
  *joue(c){
   if(c.role==='defense'){yield dit('defense','Vous vous êtes trompée, alors ?',{moi:true});yield dit('vignal','Je vous ai dit ce que j’ai entendu.');yield dit('president','Maître, précisez votre question.')}
   else if(c.role==='accuse'){yield dit('simon','C’était pas moi !',{moi:true});yield dit('president','Monsieur Renaud, asseyez-vous. Vous aurez la parole. Madame, qu’avez-vous entendu, précisément ?')}
   else yield* voix(c,this.q);
   yield dit('vignal','Quelqu’un qui descendait. Et puis le choc.'); },
  relances:{
   rythme:{q:'Comment sonnait ce pas ?',lt:'« Il y avait un arrêt, entre deux marches. »',aide:'Faire entendre l’escalier à la cour.',*joue(c){yield* voix(c,this.q);yield fait('PAS');yield dit('president','La cour va entendre deux passages enregistrés dans l’escalier. Les marcheurs sont anonymes.');yield {t:'ecoute'};yield recit('Deux personnes différentes. Le même bois. Dans la salle, personne ne se risque à les distinguer.')}},
   bois:{q:'Ces marches grincent-elles pour tout le monde ?',lt:'« Ces marches-là, elles grincent pour tout le monde. »',aide:'Le relevé des lieux parle de ces marches.',*joue(c){yield* voix(c,this.q);yield dit('president','Monsieur le greffier, lisez-nous le relevé des lieux.');yield fait('GRINCE');yield dit('vignal','Oui. Mais pas toutes pareil.')}},
  }},
 recit:{
  l:{defense:'Demander la lecture du premier récit','avocat-general':'« Relisons sa première déposition. »',president:'Faire relire le premier récit',jure:'Faire demander ses tout premiers mots',accuse:'Faire signe à votre avocate : le procès-verbal',temoin:'Vous en tenir à votre première déposition'},
  q:'Je demande la lecture de la première déposition.',qp:'Monsieur le greffier, relisez-nous la première déposition.',aide:'Comparer les mots d’alors et ceux d’aujourd’hui.',mots:['deposition','premier recit','gendarmes','enquete','lecture','relire','proces verbal','pv','declare','change'],
  *joue(c){ yield* voix(c,this.q,this.qp); yield piece('P1'); yield fait('RECIT'); yield dit('vignal','C’est pareil.'); },
  relances:{
   nuance:{q:'Le pas, ou l’homme ?',lt:'« Le pas. »',aide:'Un pas n’est pas encore une personne.',*joue(c){yield* voix(c,this.q);yield dit('vignal','Le pas. … Le pas.');yield fait('OUIE')}},
   sure:{q:'Vous en êtes toujours aussi sûre ?',lt:'« Je n’ai pas changé d’avis. »',aide:'Mesurer son assurance. L’assurance n’est pas une preuve.',*joue(c){yield* voix(c,this.q);yield dit('vignal','Je dors mal depuis. Mais je n’ai pas changé d’avis.')}},
  }},
};
function* rappelColette(c){
 if(c.role==='president'){
  const r=yield question('ordre','Colette attend dans la salle des témoins. Comment l’entendre ?',[{id:'separe',label:'L’entendre seule, puis revenir à Mme Vignal',aide:'Deux récits séparés, puis comparés.'},{id:'face',label:'Les entendre face à face',aide:'Chacune entend l’autre.'}]);
  yield recit(r==='face'?'Les deux femmes se tiennent à un mètre l’une de l’autre. Aucune ne tourne la tête.':'Mme Vignal va s’asseoir. Colette entre sans savoir ce qui vient d’être dit.');
  c.marque('ordre:'+r);
 } else yield dit('president','Faites entrer Colette.');
 yield {t:'barre',nom:'colette'}; yield dit('president','Avez-vous prononcé cette phrase ?'); yield fait('COL_CONFIRME'); yield {t:'barre',nom:'vignal'};
}

// ---------- séquence 2 : la porte
const PORTE={
 bande:{
  l:{defense:'Faire réécouter la bande jusqu’au bout','avocat-general':'« Écoutons la phrase entière. »',president:'Faire repasser la bande',jure:'Demander à réentendre la bande',accuse:'Demander à réécouter votre voix',temoin:'Parler de la sonnerie'},
  q:'Je demande que l’on réécoute la bande.',qp:'Repassez-nous la bande, s’il vous plaît.',aide:'Où la phrase s’arrête-t-elle ?',mots:['bande','message','repondeur','phrase','ecouter','jure que','menace','voix','sonnerie','signe'],
  *joue(c){ if(c.role==='temoin'){yield dit('vignal','La sonnerie, c’est celle de la fin de séance. Quand elle part, on n’entend plus rien.',{moi:true})}else if(c.role==='accuse')yield dit('simon','Je voudrais la réentendre.',{moi:true});else yield* voix(c,this.q,this.qp); yield piece('P3',{jeu:'bande'}); yield fait('INACHEVE'); },
  relances:{
   lieu:{q:'D’où appelait-il ?',lt:'Écouter la question de la défense : d’où appelait-il ?',aide:'L’heure est connue. Le lieu ?',*joue(c){yield* voix(c,this.q);yield fait('BANDE_LIEU')}},
   suite:{q:'Monsieur Renaud, qu’alliez-vous dire ?',lt:'Regarder Simon',la:'Répondre vous-même : qu’alliez-vous dire ?',aide:'Il est le seul à pouvoir répondre. Il peut aussi se taire.',*joue(c){ if(c.role==='accuse')yield dit('president','Monsieur Renaud, qu’alliez-vous dire ?');else if(c.role!=='temoin')yield* voix(c,this.q);else yield dit('president',this.q);
     if(c.role==='accuse'){const r=yield question('bandeSuite','Toute la salle écoute.',[{id:'dire',label:'« J’étais en colère. Je ne sais plus. »',aide:'Vous reconnaissez la colère, rien d’autre.'},{id:'taire',label:'Garder le silence',aide:'C’est votre droit. Il n’ajoute aucun indice.'}]);if(r==='taire'){yield fait('SILENCE',{moi:true});yield dit('president','C’est votre droit. La cour n’en tirera aucune conséquence.');return}}
     yield fait('COLERE',{moi:c.role==='accuse'})}},
  }},
 badge:{
  l:{defense:'« Que mesure exactement ce lecteur ? »','avocat-general':'« Comment fonctionne cette porte ? »',president:'Faire expliquer le registre',jure:'Faire demander comment marche le badge',accuse:'Montrer la ligne du registre à votre avocate',temoin:'Dire ce que vous savez de cette porte'},
  q:'Que mesure exactement ce lecteur ?',aide:'Une trace numérique a aussi ses limites.',mots:['badge','lecteur','registre','porte','service','21 h 53','21h53','fonctionne','mesure','entre','sorti','sens'],
  *joue(c){ if(c.role==='temoin')yield dit('vignal','Tout le personnel passe par là. On badge, et puis c’est tout.',{moi:true});else yield* voix(c,this.q); yield dit('greffier','Il enregistre un badge, une porte et une heure.'); },
  relances:{
   sens:{q:'Entrée ou sortie ?',lt:'Écouter la question suivante : entrée ou sortie ?',aide:'De quel côté était-il ?',*joue(c){yield* voix(c,this.q);yield fait('SENS');yield recit('Le stylo de l’avocat général s’arrête.')}},
   qui:{q:'Qui tenait ce badge ?',lt:'Écouter la question suivante : qui tenait le badge ?',aide:'Un badge se prête, se perd, se ramasse.',*joue(c){yield* voix(c,this.q);yield fait('PORTEUR')}},
  }},
 trajet:{
  l:{defense:'« Monsieur Renaud, par où êtes-vous parti ? »','avocat-general':'« Par où êtes-vous parti ? »',president:'Interroger Simon sur son départ',jure:'Faire demander à Simon par où il est parti',accuse:'Raconter votre départ',temoin:'Écouter Simon raconter son départ'},
  q:'Monsieur Renaud, par où êtes-vous parti ?',aide:'Ce sera sa parole. Elle peut être confrontée à d’autres.',mots:['trajet','parti','partir','depart','sortie','manteau','chemin','simon','apres la dispute','vestiaire'],
  *joue(c){ if(c.role==='accuse')yield dit('president',this.q);else if(c.role==='temoin')yield dit('president',this.q);else yield* voix(c,this.q); yield dit('simon','Par la porte de service. J’ai badgé pour sortir. Luc était debout.',{moi:c.role==='accuse'}); },
  relances:{
   detour:{q:'Directement ?',lt:'Attendre la suite',la:'Parler du manteau et du bouton',aide:'Un détail tu jusqu’ici peut surgir.',*joue(c){ if(c.role==='accuse')yield recit('Vous regardez Maître Sarr. Elle ferme les yeux, une seconde.');else yield* voix(c,this.q);yield fait('DETOUR',{moi:c.role==='accuse'});yield recit('Un murmure court dans le public.');yield {t:'barre',nom:'vignal'};yield dit('president','Madame Vignal, ce manteau, vous l’avez vu ?');yield fait('MANTEAU',{moi:c.role==='temoin'})}},
   vu:{q:'Quelqu’un vous a-t-il vu sortir ?',lt:'Entendre la question de l’avocat général',la:'Dire que personne ne vous a vu',aide:'Une absence de témoin ne prouve rien. Elle pèse.',*joue(c){ if(c.role==='accuse')yield dit('avocat-general',this.q);else yield* voix(c,this.q);yield fait('SANS_TEMOIN',{moi:c.role==='accuse'})}},
  }},
};

// ---------- séquence 3 : l'escalier
const ESCALIER={
 equilibre:{
  l:{defense:'« A-t-il pu perdre l’équilibre ? »','avocat-general':'« Pouvait-il tomber seul ? »',president:'Interroger sur une chute accidentelle',jure:'Faire demander s’il a pu tomber seul',accuse:'Souffler : « Il montait ces marches dix fois par jour. »',temoin:'Écouter la question sur l’accident'},
  q:'A-t-il pu perdre l’équilibre ?',aide:'« Compatible » ne veut pas dire « prouvé ».',mots:['equilibre','accident','tomber','tombe','seul','glisse','chute','trebuche'],
  *joue(c){ yield* voix(c,this.q); yield fait('EQUILIBRE'); },
  relances:{
   choisir:{q:'Et pouvez-vous écarter un geste ?',lt:'Écouter la question suivante',aide:'Lui demander la limite de son savoir.',*joue(c){yield* voix(c,this.q);yield dit('experte','Non plus.');yield fait('GESTE')}},
   etpoussee:{q:'Une poussée laisserait-elle les mêmes lésions ?',lt:'Écouter l’avocat général',aide:'L’autre hypothèse, dans les mêmes termes.',*joue(c){ if(c.role==='temoin'||c.role==='accuse')yield dit('avocat-general',this.q);else yield* voix(c,this.q);yield fait('POUSSEE')}},
  }},
 poussee:{
  l:{defense:'« Une poussée : l’affirmez-vous ? »','avocat-general':'« Une poussée est-elle possible ? »',president:'Interroger sur une poussée',jure:'Faire demander si on a pu le pousser',accuse:'Ne pas bouger. Écouter la question que vous redoutez',temoin:'Écouter la question sur le geste'},
  q:'Une poussée est-elle possible ?',aide:'Possible n’est pas établi.',mots:['pousse','poussee','geste','volontaire','force','main','frappe','coup'],
  *joue(c){ if(c.role==='accuse'||c.role==='temoin')yield dit('avocat-general',this.q);else yield* voix(c,this.q); yield fait('POUSSEE'); },
  relances:{
   probable:{q:'Est-ce plus probable qu’un accident ?',lt:'Attendre la réponse',aide:'Lui demander de choisir.',*joue(c){yield* voix(c,this.q);yield dit('experte','Vous me demandez mon avis. Je ne peux vous donner que mon expertise.');yield fait('GESTE')}},
   retour:{q:'Et une simple perte d’équilibre ?',lt:'Écouter la défense',aide:'Remettre les deux hypothèses côte à côte.',*joue(c){ if(c.role==='avocat-general'||c.role==='temoin')yield dit('defense',this.q);else yield* voix(c,this.q);yield fait('EQUILIBRE')}},
  }},
 plan:{
  l:{defense:'Reprendre la maquette des lieux','avocat-general':'« Reprenons les deux trajets. »',president:'Faire approcher la maquette',jure:'Demander à revoir la maquette',accuse:'Montrer l’autre escalier à votre avocate',temoin:'Vous replacer sur la maquette'},
  q:'Je voudrais que l’on reprenne la maquette.',qp:'Approchez la maquette, s’il vous plaît.',aide:'Deux chemins mènent au même hall.',mots:['plan','maquette','escalier','deux','trajet','chemin','cabine','hall','lieux'],
  *joue(c){ yield* voix(c,this.q,this.qp); yield piece('P2',{jeu:'escaliers'}); yield fait('DEUXESC'); },
  relances:{
   grince:{q:'Lesquelles de ces marches grincent ?',lt:'Parler du bois qui grince',aide:'Revenir au relevé des lieux.',*joue(c){yield* voix(c,this.q);yield fait('GRINCE')}},
   champ2:{q:'Et depuis le vestiaire, que voit-on ?',lt:'Dire ce que vous voyiez du comptoir',aide:'Replacer Mme Vignal derrière son comptoir.',*joue(c){yield* voix(c,this.q);yield piece('P2',{jeu:'champ'});yield fait('CHAMP')}},
  }},
};
export const SEQUENCES={voix:VOIX,porte:PORTE,escalier:ESCALIER};

// ---------- interventions du joueur : deux par séquence, une relance à chaque fois
function* interventions(c,cle,sujet){
 const S=SEQUENCES[cle], faits=new Set();
 for(let tour=0;tour<2;tour++){
  const dispo=Object.entries(S).filter(([k])=>!faits.has(k));
  const o=dispo.map(([id,n])=>({id,label:n.l[c.role],aide:n.aide}));
  const invite=tour?({temoin:'On vous interroge encore.',accuse:'L’audience continue.',jure:'Une dernière question, peut-être.'}[c.role]??'Une dernière intervention.'):({temoin:'Que répondez-vous ?',accuse:'Que faites-vous ?',jure:'Que voulez-vous savoir ?',president:'Que faites-vous préciser ?'}[c.role]??'Votre intervention.');
  const r=yield question(cle+tour,invite,o,{libre:c.role!=='temoin',sequence:cle,sujet,depart:cle==='voix'&&tour===0});
  faits.add(r); const n=S[r]; yield* n.joue(c);
  const rel=Object.entries(n.relances).filter(([,x])=>!x.seul||x.seul.includes(c.role)).map(([id,x])=>({id,label:c.role==='temoin'?x.lt:c.role==='accuse'&&x.la?x.la:c.role==='jure'?'Faire préciser : « '+x.q+' »':c.role==='accuse'?'Souffler : « '+x.q+' »':'« '+x.q+' »',aide:x.aide}));
  const s=yield question(cle+tour+'r',c.role==='temoin'?'La question suivante arrive.':'Vous insistez ?',[...rel,{id:'rien',label:c.role==='temoin'?'Ne rien ajouter':'En rester là',discret:true}],{relance:true});
  if(s!=='rien')yield* n.relances[s].joue(c); else yield recit('Un silence. Le greffier relève la tête, puis se remet à écrire.');
 }
 // l'audience continue sans vous : un autre acteur prend l'initiative
}
function* autre(c,cle){
 const A={voix:[['COL_MOTS','defense',VOIX.colette.relances.mots],['OUIE','defense',VOIX.vue.relances.ouie]],porte:[['SENS','defense',PORTE.badge.relances.sens],['SANS_TEMOIN','avocat-general',PORTE.trajet.relances.vu]],escalier:[['POUSSEE','avocat-general',ESCALIER.poussee],['GESTE','defense',ESCALIER.poussee.relances.probable]]}[cle];
 // une seule initiative, jamais celle de votre place, jamais un point que vous avez laissé de côté en le sachant
 const x={voix:c.a('OUIE')||c.role==='defense'||c.role==='temoin'?null:['defense','Vous l’avez entendu, madame. Vous ne l’avez pas vu.','OUIE'],porte:c.a('SANS_TEMOIN')||c.role==='avocat-general'||c.a('SILENCE')?null:['avocat-general','Monsieur Renaud, quelqu’un vous a-t-il vu sortir ?','SANS_TEMOIN'],escalier:c.a('POUSSEE')||c.role==='avocat-general'?null:['avocat-general','Docteur, une poussée laisserait-elle les mêmes lésions ?','POUSSEE']}[cle];
 if(!x||!A)return; yield dit(x[0],x[1]); yield fait(x[2],{moi:(x[2]==='SANS_TEMOIN'&&c.role==='accuse')});
}
const conviction=(c,moment)=>({t:'conviction',moment,invite:{jure:'Votre conviction, à cet instant',president:'Votre conviction, à cet instant','avocat-general':'La solidité de votre dossier, à cet instant'}[c.role]??'Ce que la cour semble croire, à cet instant'});

// ---------- l'audience complète
export function* audience(c){
 const R=c.role, moi=q=>({moi:R===q});
 // ouverture
 yield {t:'heure',nom:'matin'}; yield carton('Les Silences de Saint-Aubin','9 h 38','Cour d’assises. Premier jour.');
 yield plan('allee',6); yield recit('La salle se remplit. Sur les bancs, on parle bas.');
 yield son('sonnette','Une sonnette.'); yield dit('greffier','La cour !',{fort:true}); yield plan('cour',4);
 yield dit('president','L’audience est ouverte. Vous pouvez vous asseoir.',moi('president'));
 if(R==='jure'){ yield dit('president','Mesdames et messieurs les jurés, levez-vous. Vous jurez et promettez d’examiner avec l’attention la plus scrupuleuse les charges qui seront portées contre Simon Renaud ; de ne trahir ni les intérêts de l’accusé, ni ceux de la société qui l’accuse, ni ceux de la victime…',{lent:true}); yield dit('president','… de vous rappeler que l’accusé est présumé innocent et que le doute doit lui profiter…',{lent:true}); yield {t:'serment',texte:'Je le jure.'}; }
 yield {t:'fiche'};
 yield plan('vers:simon',3); yield dit('president','Simon Renaud, vous êtes accusé d’avoir volontairement donné la mort à votre frère, Luc Renaud, propriétaire du cinéma de Saint-Aubin.',moi('president'));
 yield dit('president','Vous pouvez faire des déclarations, répondre aux questions, ou vous taire.',moi('president'));
 if(R==='accuse'){ const r=yield question('version','C’est à vous.',[{id:'parler',label:'« On s’est disputés. Luc était debout quand je suis parti. »',aide:'Votre version, en une phrase.'},{id:'taire',label:'Garder le silence',aide:'C’est votre droit. Le silence n’ajoute aucun indice à charge.'}]); if(r==='parler')yield dit('simon','On s’est disputés. Pour la vente du cinéma. Luc était debout quand je suis parti.',{moi:true}); else {yield fait('SILENCE',{moi:true});yield dit('president','C’est votre droit.')} }
 else yield dit('simon','On s’est disputés. Pour la vente du cinéma. Luc était debout quand je suis parti.');
 yield dit('president','La cour devra répondre à trois questions. Qui se trouvait sur le palier ? Qu’est-ce qui a provoqué la chute ? Que peut-on établir de l’intention ?',moi('president'));
 yield conviction(c,'Ouverture');

 // 1. la voix
 yield {t:'heure',nom:'midi'}; yield carton('La voix','11 h 45','Mme Vignal est appelée à la barre.');
 yield {t:'barre',nom:'vignal'}; yield plan('large',5); yield dit('president','Vous jurez de parler sans haine et sans crainte, de dire toute la vérité, rien que la vérité. Levez la main droite et dites : je le jure.',moi('president'));
 if(R==='temoin')yield {t:'serment',texte:'Je le jure.'}; yield dit('vignal','Je le jure.',moi('temoin'));
 yield dit('vignal','Je tiens le vestiaire. Il était 22 h 12. J’ai entendu le pas de Simon dans l’escalier du fond. Et puis un choc.',moi('temoin'));
 yield dit('vignal','Je l’ai reconnu tout de suite.',moi('temoin')); yield {t:'croquis',nom:'vignal',legende:'Mme Vignal, à la barre'};
 yield dit(R==='avocat-general'?'avocat-general':'avocat-general','Vous en êtes certaine, madame Vignal ?',moi('avocat-general')); yield fait('DIXSEPT',moi('temoin'));
 yield* interventions(c,'voix','vignal'); yield* autre(c,'voix');
 yield conviction(c,'La voix');

 // 2. la porte
 yield {t:'heure',nom:'apresmidi'}; yield carton('La porte','15 h 10','Une bande. Un registre. Six minutes entre les deux.');
 yield plan('pieces',4); yield dit('president','La cour va entendre le message laissé sur le répondeur du cinéma. Il est 21 h 47.',moi('president')); yield piece('P3',{jeu:'bande'}); yield note('MESSAGE');
 yield plan('vers:simon',3); yield recit('Simon regarde le sol.'); yield dit('greffier','À 21 h 53, la porte de service s’ouvre. Badge de Simon Renaud.'); yield piece('P4'); yield note('BADGE'); yield {t:'croquis',nom:'simon',legende:'Simon Renaud, dans le box'};
 yield* interventions(c,'porte','simon'); yield* autre(c,'porte');
 yield conviction(c,'La porte');

 // 3. l'escalier
 yield {t:'heure',nom:'soir'}; yield carton('L’escalier','17 h 50','Le docteur Mbaye, médecin légiste.');
 yield {t:'barre',nom:'experte'}; yield plan('fenetres',5); yield dit('president','Vous jurez de rendre compte de vos recherches et de vos constatations en votre honneur et conscience.',moi('president')); yield dit('experte','Je le jure.');
 yield dit('experte','Les lésions sont compatibles avec une chute dans l’escalier.'); yield piece('P5'); yield {t:'croquis',nom:'experte',legende:'Le docteur Mbaye'};
 yield* interventions(c,'escalier','experte'); yield* autre(c,'escalier');
 yield conviction(c,'L’escalier');

 // 4. prendre position
 yield {t:'heure',nom:'nuit'}; yield carton('Les dernières paroles','20 h 40','Réquisitions. Plaidoirie. L’accusé parle en dernier.'); yield {t:'barre',nom:null};
 yield plan('haut',6); yield* requisitions(c); yield* plaidoirie(c); yield* derniersMots(c);
 yield dit('president','Les débats sont terminés.',moi('president'));

 // 5. délibéré ou attente
 if(R==='jure'||R==='president')yield* delibere(c); else yield* attente(c);
 const v=c.scrutin();
 yield {t:'heure',nom:'nuit'}; yield carton('Le prononcé','23 h 05',null); yield {t:'salle'}; yield plan('vide',5); yield son('sonnette','Une sonnette.'); yield dit('greffier','La cour !',{fort:true}); yield {t:'debout',oui:true};
 yield plan('cour',4); yield dit('president','À la question de savoir si Simon Renaud est coupable d’avoir volontairement donné la mort à Luc Renaud, la cour et le jury ont répondu…',{lent:true,...moi('president')});
 yield {t:'verdict',coupable:v.coupable};
 if(v.coupable){ yield plan('vers:vignal',3.5); yield recit('Mme Vignal cherche Colette des yeux.') } else { yield plan('vers:simon',3.5); yield recit('Le premier rang se lève. Simon attend qu’on lui dise où sortir.') }
 yield {t:'croquis',nom:v.coupable?'vignal':'simon',legende:v.coupable?'À la lecture de la décision':'Après la décision'};
 yield {t:'bilan'};
}

// ---------- choisir deux éléments entendus, puis répondre à une objection
const OBJ={
 charge:{presence:'Et si le nom de Simon lui avait été soufflé ?',geste:'Et s’il était tombé seul ?',intention:'Et si cette phrase n’annonçait rien ?'},
 doute:{presence:'Dix-sept ans de travail côte à côte : elle connaissait son pas.',geste:'Un homme qui descend cet escalier chaque soir ne tombe pas le soir d’une dispute.',intention:'Six minutes après la menace, son badge ouvre la porte.'},
};
function* position(c,sens,{qui}){
 const el=yield {t:'elements',id:'elements',sens,invite:sens>0?'Choisissez deux éléments entendus qui soutiennent l’accusation.':'Choisissez deux éléments entendus qui nourrissent le doute.'};
 const ids=String(el).split(',').filter(x=>FAITS[x]&&c.a(x)); for(const id of ids){c.argument(id,sens);yield dit(qui,FAITS[id].t,{moi:true,cite:id})}
 const q=c.pointFaible(sens); yield dit(sens>0?'defense':'avocat-general',OBJ[sens>0?'charge':'doute'][q]);
 const contre=c.faits().filter(f=>FAITS[f].q===q&&FAITS[f].sens===sens&&!ids.includes(f))[0];
 const r=yield question('objection','Comment répondez-vous à l’objection ?',[...(contre?[{id:'citer',label:'Citer : '+cite(FAITS[contre].cit),aide:'Répondre par un élément entendu.'}]:[]),{id:'reconnaitre',label:'Reconnaître que ce point reste ouvert',aide:'Une limite admise vaut mieux qu’une limite découverte.'},{id:'assurer',label:'Redire votre certitude',aide:'L’assurance d’une voix ne prouve rien.'}]);
 if(r==='citer'){c.argument(contre,sens,1);yield dit(qui,FAITS[contre].t,{moi:true,cite:contre})}
 else if(r==='reconnaitre'){c.marque('limite:'+q);yield dit(qui,'Ce point reste ouvert. Je ne vous dirai pas le contraire.',{moi:true})}
 else {c.marque('assurance');yield dit(qui,sens>0?'J’en suis certain.':'J’en suis certaine.',{moi:true});yield recit('La phrase retombe. Aucun juré ne la note.')}
}
function* requisitions(c){
 if(c.role==='avocat-general'){
  const r=yield question('requisitions','Que demandez-vous à la cour ?',[{id:'condamner',label:'Requérir la condamnation',aide:'Vous soutenez que les éléments réunis suffisent.'},{id:'acquitter',label:'Renoncer à soutenir l’accusation',aide:'Votre parole est libre. Vous pouvez demander l’acquittement.'}]); c.marque('req:'+r);
  yield dit('avocat-general',r==='condamner'?'Un pas, une phrase, une porte. Pris un à un, ils sont fragiles. Je vous demande de les regarder ensemble.':'Je suis venu avec trois éléments. Je repars avec trois questions. Je ne vous demanderai pas de condamner cet homme.',{moi:true}); yield* position(c,r==='condamner'?1:-1,{qui:'avocat-general'});
 } else { yield plan('vers:avocat-general',3); yield dit('avocat-general','Un pas, une phrase, une porte. Pris un à un, ils sont fragiles. Je vous demande de les regarder ensemble.'); if(!c.a('SENS'))yield dit('avocat-general','À 21 h 53, il était là.'); else yield dit('avocat-general','On vous dira que la porte ne parle pas. Elle s’est pourtant ouverte avec son badge.'); yield dit('avocat-general','Je vous demande de déclarer Simon Renaud coupable.') }
}
function* plaidoirie(c){
 if(c.role==='defense'){ yield dit('defense','On vous a présenté un bruit, et on vous a demandé d’y voir un homme.',{moi:true}); yield* position(c,-1,{qui:'defense'}) }
 else { yield plan('vers:defense',3); yield dit('defense','On vous a présenté un bruit, et on vous a demandé d’y voir un homme.'); yield dit('defense',c.a('COL_MOTS')?'Et ce nom, qui l’a prononcé le premier ? Vous le savez maintenant.':c.a('SENS')?'Une porte s’ouvre. De quel côté était-il ? Personne n’a pu vous le dire.':'Entre ce pas et cette chute, il manque quelqu’un qui ait vu.'); yield dit('defense','Je vous demande de l’acquitter.') }
}
function* derniersMots(c){
 if(c.role==='temoin'){ yield recit('Votre déposition est posée sur vos genoux. Vous la relisez.'); const r=yield question('preciser','Une phrase vous retient. Voulez-vous la préciser à la cour ?',[{id:'vu',label:'« J’ai reconnu » : dire que c’était un bruit',aide:'Ajoute une précision. L’ancienne phrase reste au dossier.'},...(c.a('COL_MOTS')?[]:[{id:'colette',label:'Dire enfin ce que Colette vous a demandé',aide:'Personne ne vous a posé la question.'}]),{id:'rien',label:'Laisser la déposition telle quelle',discret:true}]);
  if(r==='vu'){yield dit('vignal','Madame la présidente… Quand j’ai dit que je l’avais reconnu, je parlais du bruit.',{moi:true,rectifie:true});if(!c.a('OUIE'))yield fait('OUIE',{moi:true});c.argument('OUIE',-1)} else if(r==='colette'){yield dit('president','La parole est à Mme Vignal. Les parties pourront répondre.');yield fait('COL_MOTS',{moi:true});yield* rappelColette(c);yield {t:'barre',nom:null}} else yield recit('Vous repliez la feuille en quatre.') }
 if(c.role==='jure'){ yield {t:'relire'} }
 if(c.role==='president'){ const r=yield question('retour','Avant de clore, un point vous semble-t-il mériter une réponse ?',[{id:'chaine',label:'Demander aux deux parties ce que prouve la porte',aide:'Chacun doit pouvoir répondre sur chaque élément.'},{id:'expert',label:'Leur demander ce que prouve l’expertise'},{id:'clore',label:'Clore les débats',discret:true}]); if(r==='chaine'){yield dit('defense','Elle prouve qu’une porte s’est ouverte.');if(!c.a('SENS'))yield fait('SENS');yield dit('avocat-general','Avec le badge de l’accusé. Six minutes après la menace.')} else if(r==='expert'){yield dit('avocat-general','Qu’une poussée est possible.');if(!c.a('GESTE')){yield dit('defense','Qu’elle n’est pas établie.');yield note('GESTE')}else yield dit('defense','Qu’elle n’est pas établie.')} }
 yield plan('vers:simon',3); yield dit('president','Simon Renaud, avez-vous quelque chose à ajouter ?',{moi:c.role==='president'});
 if(c.role==='accuse'){ const r=yield question('dernier','Le dernier mot est pour vous.',[{id:'luc',label:'« Luc m’a appris à charger un projecteur. »',aide:'Parler de votre frère.'},{id:'nie',label:'« Je ne l’ai pas poussé. »',aide:'Répondre à l’accusation.'},{id:'manteau',label:c.a('DETOUR')?'« Je vous ai tout dit. »':'« Il y a une chose que je n’ai pas dite. »',aide:c.a('DETOUR')?'Vous n’avez rien gardé.':'Le manteau. Le bouton.'},{id:'rien',label:'Ne rien ajouter',discret:true}]);
  if(r==='luc'){yield dit('simon','Luc m’a appris à charger un projecteur. J’avais neuf ans. C’est tout ce que j’ai à dire.',{moi:true});c.marque('mot:luc')} else if(r==='nie'){yield dit('simon','Je ne l’ai pas poussé.',{moi:true});c.marque('mot:nie')} else if(r==='manteau'){ if(c.a('DETOUR'))yield dit('simon','Je vous ai tout dit.',{moi:true}); else {yield fait('DETOUR',{moi:true});yield dit('avocat-general','Pourquoi le dire maintenant ?');yield dit('simon','Parce qu’on ne me l’avait pas demandé.',{moi:true});c.marque('mot:tard')} } else yield recit('Vous secouez la tête. Le greffier écrit une ligne.');
 } else yield dit('simon','Je ne l’ai pas poussé.');
 yield {t:'croquis',nom:'simon',legende:'Le dernier mot'};
}

// ---------- délibéré
function* delibere(c){
 yield carton('Le délibéré','21 h 20','Trois magistrats. Six jurés. Aucun témoin.'); yield {t:'deliberer'};
 yield dit('president','« La loi ne demande pas compte à chacun des juges et jurés des moyens par lesquels ils se sont convaincus… Elle ne leur fait que cette seule question, qui renferme toute la mesure de leurs devoirs : avez-vous une intime conviction ? »',{lent:true,moi:c.role==='president'});
 const T=[
  ['presence','jure6',()=>c.a('SENS')?'Son badge ouvre la porte. D’accord, on ne sait pas dans quel sens.':'Son badge, six minutes après ce message, ça le met sur place.','jure7',()=>c.a('COL_MOTS')?'Et le nom de Simon, c’est Colette qui l’a dit la première.':c.a('OUIE')?'Elle a entendu un pas. Elle n’a vu personne.':'On sait que la porte s’ouvre. Est-ce qu’on sait de quel côté il était ?'],
  ['geste','jure1',()=>c.a('GESTE')?'Le médecin refuse de choisir. Alors comment nous, on choisirait ?':'Le médecin dit que c’est compatible. Pour moi, c’est clair.','jure0',()=>'Compatible, c’est un mot qui laisse la porte ouverte des deux côtés.'],
  ['intention','jure8',()=>c.a('INACHEVE')?'« Je te jure que je… » On a tous fini la phrase dans notre tête. C’est bien le problème.':'« Je te jure que je… » On sait tous comment ça finit, une phrase pareille.','assesseur2',()=>'Nous jugeons ce qui a été dit. Pas ce que nous aurions entendu.'],
 ];
 for(const [q,a,ta,b,tb] of T){
  yield {t:'question',q,texte:QUESTIONS[q]}; yield plan('vers:'+a,2); yield dit(a,ta()); yield plan('vers:'+b,2); yield dit(b,tb());
  const d=c.faits().filter(f=>FAITS[f].q===q&&FAITS[f].sens<0), p=c.faits().filter(f=>FAITS[f].q===q&&FAITS[f].sens>0); d.sort((x,y)=>FAITS[y].f-FAITS[x].f);p.sort((x,y)=>FAITS[y].f-FAITS[x].f);
  const r=yield question('del-'+q,'Autour de la table, on se tourne vers vous.',[...(d[0]?[{id:'doute',label:'Rappeler : '+cite(FAITS[d[0]].cit),aide:'Un élément entendu qui nourrit le doute.'}]:[]),...(p[0]?[{id:'charge',label:'Rappeler : '+cite(FAITS[p[0]].cit),aide:'Un élément entendu qui soutient l’accusation.'}]:[]),{id:'ouvert',label:'Dire que ce point vous échappe',aide:'Une question peut rester sans réponse.'}]);
  if(r==='doute'){c.argument(d[0],-1,1);yield dit(c.role==='president'?'president':'jure2',FAITS[d[0]].t,{moi:true,cite:d[0]});yield recit('L’étudiante relit ses notes. Elle en barre une ligne.')}
  else if(r==='charge'){c.argument(p[0],1,1);yield dit(c.role==='president'?'president':'jure2',FAITS[p[0]].t,{moi:true,cite:p[0]});yield recit('L’artisan hoche la tête.')}
  else {c.marque('ouvert:'+q);yield dit(c.role==='president'?'president':'jure2','Ce point m’échappe. Je préfère vous le dire.',{moi:true});yield recit('Personne ne sourit. Le comptable pose son stylo.')}
 }
 yield conviction(c,'Le délibéré');
 yield {t:'bulletin',id:'vote',texte:'Sur mon honneur et en ma conscience, ma déclaration est…'};
 yield {t:'depouillement'};
}
function* attente(c){
 yield carton('L’attente','21 h 20','La cour s’est retirée. Vous ne saurez rien de ce qui se dit derrière la porte.'); yield {t:'vide'}; yield plan('vide',6);
 if(c.role==='defense'){ yield recit('Simon tourne un bouton entre ses doigts. Il manque à son manteau.'); const r=yield question('attente','Il attend que vous parliez.',[{id:'verite',label:'« Je ne sais pas ce qu’ils vont faire. »'},{id:'espoir',label:'« Ils ont écouté. Je les ai vus écouter. »'},{id:'rien',label:'Vous asseoir à côté de lui, sans parler',discret:true}]); yield r==='verite'?dit('simon','Merci de ne pas mentir.'):r==='espoir'?dit('simon','Écouter, ça veut dire quoi ?'):recit('Vous restez là. Le radiateur claque.') }
 else if(c.role==='avocat-general'){ yield recit('Votre dossier est refermé. Le greffier vous demande si vous voulez un café.'); const r=yield question('attente','Une phrase du procès vous revient.',[{id:'vignal',label:'« Je l’ai reconnu tout de suite. »'},{id:'simon',label:'« Luc était debout quand je suis parti. »'}]); yield recit(r==='vignal'?'Tout de suite. Vous n’avez jamais su quand commençait ce « tout de suite ».':'Debout. Personne d’autre que lui ne peut le dire. Personne ne peut le démentir.') }
 else if(c.role==='accuse'){ yield recit('Une cellule du palais. Un banc. Une ampoule dans sa cage.'); const r=yield question('attente','À quoi pensez-vous ?',[{id:'cabine',label:'À la cabine, et au bruit du projecteur'},{id:'bouton',label:'Au bouton du manteau'},{id:'rien',label:'À rien. Compter les pas dans le couloir',discret:true}]); yield recit(r==='cabine'?'Vous connaissez ce bruit par cœur. Comme elle connaissait votre pas.':r==='bouton'?'Il a roulé quelque part dans le vestiaire. Personne ne l’a cherché.':'Les pas s’arrêtent devant votre porte. Puis ils repartent.') }
 else { yield recit('Colette est assise au bout du banc. Vous ne vous êtes pas parlé depuis ce matin.'); const r=yield question('attente','Elle relève la tête.',[{id:'demander',label:'« Pourquoi tu m’as dit son nom ? »'},{id:'rien',label:'Regarder la porte',discret:true}]); yield r==='demander'?dit('colette','Parce que c’était toujours lui, d’habitude.'):recit('Elle non plus ne dit rien.') }
 yield conviction(c,'L’attente');
}
