// Les Silences de Saint-Aubin : ce qui ne change jamais d'une partie à l'autre.
// Aucune partie ne déplace la porte, ne complète la bande, ni ne crée un témoin oculaire.

export const ROLES=[
 {id:'jure',nom:'Juré',article:'le juré',corps:'jure2',accroche:'On vous a tiré au sort. Ce soir, vous voterez.',mission:'Vous ne savez que ce qui est dit à l’audience. Faites poser vos questions par la présidente, puis délibérez et votez.',prive:'Aucune fiche. Vous découvrez l’affaire en même temps que la salle.'},
 {id:'defense',nom:'Avocate de la défense',article:'l’avocate de la défense',corps:'defense',accroche:'Simon vous a tout raconté. À vous de choisir ce que la cour entendra.',mission:'Éprouvez chaque élément à charge et plaidez pour Simon Renaud.',prive:'Simon vous a parlé d’un détour par le vestiaire avant de sortir. Un bouton de son manteau s’est arraché. Il n’en a rien dit aux enquêteurs.'},
 {id:'avocat-general',nom:'Avocat général',article:'l’avocat général',corps:'avocat-general',accroche:'Vous portez l’accusation. Rien ne vous oblige à la soutenir jusqu’au bout.',mission:'Faites entendre les charges, mesurez ce qu’elles prouvent, puis prenez vos réquisitions.',prive:'Votre dossier repose sur trois éléments : un pas, une phrase, une porte. Six minutes séparent la phrase de la porte. Dix-neuf séparent la porte du choc.'},
 {id:'president',nom:'Présidente',article:'la présidente',corps:'president',accroche:'Vous tenez l’ordre des paroles. Cet ordre change ce que l’on entend.',mission:'Dirigez les débats, laissez chacun répondre, puis présidez le délibéré.',prive:'Colette, l’ouvreuse, attend dans la salle des témoins. Vous pouvez la faire entendre à tout moment.'},
 {id:'accuse',nom:'Accusé',article:'l’accusé',corps:'simon',accroche:'Vous êtes Simon. Votre frère est mort. On vous regarde.',mission:'Parlez, faites parler votre avocate, ou gardez le silence. C’est votre droit.',prive:'Vous avez repris votre manteau après la dispute. Un bouton s’est arraché. Vous ne l’avez jamais dit à personne, sauf à votre avocate.'},
 {id:'temoin',nom:'Témoin',article:'le témoin',corps:'vignal',accroche:'Vous êtes Mme Vignal. Vous savez ce que vous avez entendu. Et qui a parlé la première.',mission:'Répondez à la barre. Ce que vous affirmez peut vous être relu mot pour mot.',prive:'Ce que vous avez perçu : un pas, un arrêt, un choc. Ce que vous en avez déduit : Simon. Ce que Colette vous a dit juste après : « C’était encore Simon ? »'},
];
export const cite=t=>'« '+t.replace(/«\s*/g,'“').replace(/\s*»/g,'”')+' »';
export const minuscule=t=>t.charAt(0).toLowerCase()+t.slice(1);
export const role=id=>ROLES.find(r=>r.id===id);

export const NOMS={president:'La présidente','avocat-general':'L’avocat général',defense:'Maître Sarr',simon:'Simon Renaud',accuse:'Simon Renaud',vignal:'Mme Vignal',temoin:'Mme Vignal',colette:'Colette',experte:'Le docteur Mbaye',greffier:'Le greffier',
 jure0:'La retraitée',jure1:'Le professeur',jure2:'Une jurée',jure6:'L’artisan',jure7:'L’étudiante',jure8:'Le comptable',assesseur1:'Le premier assesseur',assesseur2:'La seconde assesseure'};

export const PIECES={
 P1:{titre:'Première déposition de Mme Vignal',source:'Procès-verbal d’enquête',texte:'« J’ai reconnu le pas de Simon, puis j’ai entendu un choc. Il était 22 h 12. »',limite:'De sa place, la porte coupe la vue sur le palier. Elle n’a vu personne tomber.',type:'pv'},
 P2:{titre:'Plan des escaliers',source:'Relevé des lieux',texte:'La cabine communique avec deux escaliers. Les trois dernières marches de celui du fond grincent sous tous les pas.',limite:'Le plan ne dit pas qui marchait.',type:'plan'},
 P3:{titre:'Bande du répondeur',source:'Répondeur du cinéma, 21 h 47',texte:'« Si tu signes demain, je te jure que je… » La suite est couverte par la sonnerie de fin de séance.',limite:'L’enregistrement ne situe pas l’appelant. La phrase n’a pas de fin.',type:'bande'},
 P4:{titre:'Registre de la porte de service',source:'Lecteur de badges',texte:'21 h 53. Porte de service ouverte. Badge de Simon Renaud.',limite:'Le registre ne garde ni le sens du passage, ni le visage du porteur.',type:'registre'},
 P5:{titre:'Expertise médicale',source:'Rapport du docteur Mbaye',texte:'Les lésions sont compatibles avec une chute dans l’escalier.',limite:'Les seules constatations ne départagent pas une perte d’équilibre et une poussée.',type:'rapport'},
};

// Ce que les débats peuvent établir. sens : -1 fragilise l'accusation, +1 la soutient. q : présence, geste, intention.
export const FAITS={
 DIXSEPT:{t:'Mme Vignal a travaillé dix-sept ans avec Simon.',cit:'J’ai travaillé avec lui dix-sept ans. Vous croyez que je ne sais pas comment il marche ?',qui:'vignal',p:'P1',q:'presence',sens:1,f:1},
 MESSAGE:{t:'À 21 h 47, Simon laisse une phrase de colère sur le répondeur.',cit:'Si tu signes demain, je te jure que je…',qui:'simon',p:'P3',q:'intention',sens:1,f:1},
 BADGE:{t:'À 21 h 53, le badge de Simon ouvre la porte de service.',cit:'21 h 53. Badge de Simon Renaud.',qui:'greffier',p:'P4',q:'presence',sens:1,f:1},
 OUIE:{t:'Mme Vignal a entendu. Elle n’a pas vu.',cit:'Je n’ai jamais dit que je l’avais vu.',qui:'vignal',p:'P1',q:'presence',sens:-1,f:.7},
 CHAMP:{t:'Depuis le vestiaire, la porte masque le palier.',cit:'La porte est là. Je ne vois pas le palier.',qui:'vignal',p:'P2',q:'presence',sens:-1,f:.8},
 RECIT:{t:'Le premier récit parle d’un pas, pas d’un homme.',cit:'J’ai reconnu le pas de Simon.',qui:'greffier',p:'P1',q:'presence',sens:-1,f:.4},
 COL_PRESENTE:{t:'Colette se trouvait près du vestiaire.',cit:'Elle ramassait les programmes, à deux mètres.',qui:'vignal',p:'P1',q:'presence',sens:0,f:0},
 COL_MOTS:{t:'Colette a prononcé le nom de Simon avant la déposition.',cit:'Elle m’a demandé : « C’était encore Simon ? »',qui:'vignal',p:'P1',q:'presence',sens:-1,f:1.2},
 COL_CONFIRME:{t:'Colette confirme sa question. Elle ignore ce que Mme Vignal pensait déjà.',cit:'J’ai posé la question. Ce qu’elle pensait avant, je n’en sais rien.',qui:'colette',p:'P1',q:'presence',sens:-1,f:.3},
 PAS:{t:'Le pas marquait un arrêt entre deux marches.',cit:'Un temps d’arrêt. Entre deux marches. Et puis il reprenait.',qui:'vignal',p:'P1',q:'presence',sens:1,f:.6},
 GRINCE:{t:'Les trois dernières marches grincent sous tous les pas.',cit:'Les trois dernières marches grincent sous tous les pas.',qui:'greffier',p:'P2',q:'presence',sens:-1,f:.9},
 INACHEVE:{t:'La phrase du répondeur n’a pas de fin.',cit:'La phrase s’arrête là. Personne ici ne peut la finir.',qui:'president',p:'P3',q:'intention',sens:-1,f:.9},
 BANDE_LIEU:{t:'La bande ne dit pas d’où Simon appelait.',cit:'L’enregistrement ne situe pas l’appelant.',qui:'greffier',p:'P3',q:'presence',sens:-1,f:.5},
 COLERE:{t:'Simon reconnaît sa colère.',cit:'J’étais en colère. Je ne sais plus ce que j’allais dire.',qui:'simon',p:'P3',q:'intention',sens:1,f:.6},
 SENS:{t:'Le registre ne dit pas si la porte servait à entrer ou à sortir.',cit:'Le registre ne le dit pas.',qui:'greffier',p:'P4',q:'presence',sens:-1,f:1.1},
 PORTEUR:{t:'Le registre garde un numéro de badge, pas un visage.',cit:'Un numéro. Pas un visage.',qui:'greffier',p:'P4',q:'presence',sens:-1,f:.6},
 DETOUR:{t:'Simon dit être passé au vestiaire avant de sortir.',cit:'Je suis repassé au vestiaire prendre mon manteau. Un bouton s’est arraché.',qui:'simon',p:'P4',q:'presence',sens:-1,f:.3},
 MANTEAU:{t:'Mme Vignal a vu le manteau en début de séance. Après, elle n’a pas regardé.',cit:'Il était au crochet au début de la séance. Après, je n’ai pas regardé.',qui:'vignal',p:'P4',q:'presence',sens:0,f:0},
 SANS_TEMOIN:{t:'Personne n’a vu Simon sortir.',cit:'Personne. J’étais seul.',qui:'simon',p:'P4',q:'presence',sens:1,f:.8},
 SILENCE:{t:'Simon a gardé le silence. Ce silence n’ajoute aucun indice.',cit:'Je préfère me taire.',qui:'simon',p:null,q:'presence',sens:0,f:0},
 EQUILIBRE:{t:'Une perte d’équilibre est compatible avec les lésions.',cit:'Une perte d’équilibre est compatible avec ce que j’ai constaté.',qui:'experte',p:'P5',q:'geste',sens:-1,f:1},
 POUSSEE:{t:'Une poussée est compatible avec les lésions.',cit:'Une poussée est compatible, elle aussi.',qui:'experte',p:'P5',q:'geste',sens:1,f:1.1},
 GESTE:{t:'L’experte ne peut pas choisir entre les deux.',cit:'Je ne peux pas choisir à votre place. Pas à partir des seules constatations.',qui:'experte',p:'P5',q:'geste',sens:-1,f:.9},
 DEUXESC:{t:'Deux escaliers relient la cabine au hall.',cit:'Deux escaliers descendent de la cabine.',qui:'president',p:'P2',q:'presence',sens:-1,f:.5},
};
export const QUESTIONS={presence:'Qui se trouvait sur le palier ?',geste:'Qu’est-ce qui a provoqué la chute ?',intention:'Que peut-on établir de son intention ?'};

export const LEXIQUE={
 'avocat général':'Magistrat qui représente la société et porte l’accusation. Il peut aussi demander l’acquittement.',
 'assesseurs':'Les deux magistrats qui siègent de part et d’autre de la présidente.',
 'greffier':'Il consigne ce qui se passe à l’audience et garde les pièces.',
 'réquisitions':'Le discours dans lequel l’avocat général dit ce qu’il demande à la cour.',
 'barre':'L’endroit où l’on témoigne, face à la cour.',
 'délibéré':'La discussion secrète entre les trois magistrats et les six jurés, puis leur vote.',
 'acquittement':'La décision qui met fin aux poursuites : l’accusé est déclaré non coupable.',
 'intime conviction':'La seule question que la loi pose aux juges et aux jurés : êtes-vous, au fond de vous, convaincu ?',
 'box':'L’espace où l’accusé est assis, sous la garde de l’escorte.',
};
