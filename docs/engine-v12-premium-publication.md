# ENGINE V12 — raccordement du verrou PREMIUM V8

Le workflow de publication existant est conservé. Le checkout éditorial est épinglé au SHA choisi par le job version, avec historique complet. Le contrôle V8 s'exécute avant npm ci et la compilation ; toute erreur arrête la recette. La clé de cache change de namespace pour ne pas réutiliser une validation antérieure au verrou. Aucun déclencheur supplémentaire.

Le contrôle compare chaque article ajouté ou modifié depuis la référence éditoriale approuvée `2a385f4bb7cd6186d72fde8fe02acb4da4b4faaa` avec le lot signé exact. Il exige l'intégralité des chemins attendus, la signature Ed25519 vérifiée par IC_V8_PUBLIC_KEY, les six contrôles, le seuil 85/100 et les dix contrôles de la charte historique. En plus de l'empreinte V8 historique, chaque fiche comporte désormais `empreinteBlob` (SHA-256 du JSON exact tel que committé) : un changement de photo, de rubrique ou de métadonnée invalide donc la fiche. Le manifeste et sa signature sont lus dans le commit éditorial, pas depuis une version non commitée.

## Activation : prérequis obligatoires

Le 19 décembre 2026, 23 chemins d'articles diffèrent de la référence approuvée dans le dépôt éditorial principal et `validation-premium-v8.json` et sa signature n'y ont pas été trouvés. La fusion immédiate bloquerait toute nouvelle recette de publication ; elle n'est pas effectuée. Ne pas déplacer la référence ou fabriquer une signature pour lever ce blocage.

1. Relecture indépendante réelle de l'ensemble des chemins attendus (y compris les modifications historiques et les rattrapages). Les cinq brouillons expérimentaux ne sont pas signés et restent hors articles/.
2. Préparer `validation-premium-v8.json` à la racine du dépôt éditorial. Objet indexé par chemin relatif à articles/, sans entrée supplémentaire. Chaque fiche comporte version, empreinte, empreinteBlob, validateur réel, sources, controles, notes et charteHistorique. Pour chaque chemin, calculer empreinteBlob sur les octets du blob git committé (SHA-256), pas sur un JSON reformaté. Pour la charte, utiliser l'empreinte exacte produite par scripts/charte-historique-v8.mjs et dix justifications indépendantes. Les champs du lot ENGINE V10 ne sont pas une validation signable.
3. Faire signer le manifeste par le titulaire de la clé éditoriale approuvée, hors moteur. Utiliser scripts/signature-v8.mjs signer MANIFESTE CLE_PRIVEE SIGNATURE ; ne jamais publier ni transférer la clé privée. La variable publique existante doit correspondre à cette clé ; sa disponibilité effective reste à confirmer dans le workflow.
4. Committer manifeste et signature ensemble. Exécuter le validateur sur le checkout éditorial exact avec IC_V8_BASELINE et IC_V8_PUBLIC_KEY configurés. Ne fusionner la PR qu'après succès réel sur ce fonds et vérification de la compatibilité avec l'outil de signature, qui doit inclure empreinteBlob et charteHistorique.
5. Contrôler ensuite le workflow de production et le site public. Sur toute nouvelle modification du fonds, mettre à jour le manifeste complet et sa signature après revue indépendante. Ne jamais réutiliser une fiche pour un article modifié.

## Tests

`node --test tests/premium-v8-publication.test.mjs`

11 tests locaux passés, dépôts Git et clés Ed25519 fictifs éphémères. Pas de clé de production, de CI de publication ou de dépense supplémentaire. La préparation est isolée sur une branche issue du main actuel ; activation réelle conditionnée aux prérequis ci-dessus.
