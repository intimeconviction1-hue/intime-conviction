# Veille de presse horaire

## Fonctionnement

Le workflow `.github/workflows/veille-presse.yml` tourne dans ce dépôt public, à la 41e minute de chaque heure, et peut être lancé à la main. Les tâches planifiées du dépôt privé des articles ne se déclenchent plus depuis le 12 décembre 2026 (dernière exécution le 11) ; ici, Actions fonctionne.

Il interroge deux flux RSS officiels de Google Actualités, en français, édition France :

- `"cour d'assises"` : https://news.google.com/rss/search?q=%22cour%20d'assises%22&hl=fr&gl=FR&ceid=FR:fr
- `"cour criminelle départementale"` : même adresse avec cette expression.

La page de résultats Google n'est jamais lue. L'analyse du flux réutilise `outils/actualites.mjs` du dépôt privé (titre, média, lien Google, date ; la description n'est jamais conservée), le regroupement réutilise le radar (`src/lib/radar-flux.mjs`, `src/lib/radar-recommandations.mjs`, `src/lib/radar-alias.json`).

## Où elle écrit

Dans la branche `veille-presse` de ce dépôt public, créée au premier passage, et seulement quand au moins un article nouveau est trouvé. Le dépôt privé des articles est seulement lu, avec la clé de lecture du site : aucun secret supplémentaire.

1. `veille-alertes-ajouts.json` : registre des titres collectés. Chaque entrée porte `titre`, `source`, `lien`, `dateAlerte`, `publieLe`, `rubrique`, `requete` et `etat: "Collecte RSS : source originale à vérifier"`. Déduplication par lien et par couple média + titre normalisé, y compris contre le registre privé existant.
2. `veille-presse.json` : vue par affaire sur sept jours. Pour chaque affaire : `titre`, `rapprochement` (`alias`, `titre exact` ou `similarité de titres, à confirmer`), nombre de médias, première et dernière référence, `nouvellesReferences` (arrivées au dernier relevé), `actionRadar` et `motifRadar` du radar existant, `articleCible` et `articlesCouvrants` (articles déjà publiés par la rédaction sur le sujet), puis la liste des `references` attribuées.

Ces fichiers sont publics : ils ne contiennent que des titres de presse, des liens Google Actualités et des articles déjà en ligne. Les brouillons et les articles programmés ne sont jamais pris en compte. La branche ne déclenche pas la publication du site, qui ne suit que `main`.

Adresses de lecture directe :

- https://raw.githubusercontent.com/intimeconviction1-hue/intime-conviction/veille-presse/veille-presse.json
- https://raw.githubusercontent.com/intimeconviction1-hue/intime-conviction/veille-presse/veille-alertes-ajouts.json

## Ce que l'édition quotidienne doit lire

Ajouter à la consigne de la tâche « Édition quotidienne Intime Conviction » :

1. Lire `veille-presse.json` dans la branche `veille-presse` du dépôt `intimeconviction1-hue/intime-conviction` (par exemple `git fetch origin veille-presse` puis `git show origin/veille-presse:veille-presse.json`, ou l'adresse brute ci-dessus). Vérifier `releveLe` : s'il date de plus de 6 heures, le signaler dans le compte rendu et ne pas en tirer de conclusion sur l'absence d'actualité.
2. Ne retenir que les affaires dont `derniereReference` tombe dans les 48 dernières heures. Traiter d'abord celles qui ont plusieurs médias ou une `actionRadar` à `creation` ou `enrichissement`.
3. Pour chaque affaire retenue, appliquer `redaction/selection-2026-11-07.md` du dépôt des articles :
   - article original seulement si au moins une information judiciaire substantielle est vérifiée en ouvrant la source originale (pas le seul titre Google), juridiction, qualification et état de la procédure établis ;
   - sinon simple référence attribuée au média, avec son lien, sans transformer le titre en article ;
   - reporter si date, identité, décision ou qualification restent contradictoires ;
   - si `articlesCouvrants` ou `articleCible` n'est pas vide, enrichir l'article existant plutôt qu'en créer un second, et seulement si le fait est nouveau et vérifié.
4. Rédiger selon `redaction/charte-ecriture-judiciaire.md` : récit de synthèse original, jamais de reprise du texte ni du titre d'un média, aucune présence simulée à l'audience, sources réunies en fin d'article.
5. Une affaire marquée `similarité de titres, à confirmer` peut regrouper deux dossiers distincts : confirmer qu'il s'agit bien de la même affaire avant de fusionner les sources.
6. Ne jamais modifier la branche `veille-presse` : elle appartient à la veille.
