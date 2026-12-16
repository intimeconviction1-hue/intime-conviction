# Veille de presse horaire

## Fonctionnement

Le workflow `.github/workflows/veille-presse.yml` tourne dans ce dépôt public, à la 41e minute de chaque heure, et peut être lancé à la main. Les tâches planifiées du dépôt privé des articles ne se déclenchent plus depuis le 12 décembre 2026 (dernière exécution le 11) ; ici, Actions fonctionne.

Il interroge deux flux RSS officiels de Google Actualités, en français, édition France :

- `"cour d'assises"` : https://news.google.com/rss/search?q=%22cour%20d'assises%22&hl=fr&gl=FR&ceid=FR:fr
- `"cour criminelle départementale"` : même adresse avec cette expression.

La page de résultats Google n'est jamais lue. L'analyse du flux réutilise `outils/actualites.mjs` du dépôt privé (titre, média, lien Google, date ; la description n'est jamais conservée), le regroupement réutilise le radar (`src/lib/radar-flux.mjs`, `src/lib/radar-recommandations.mjs`, `src/lib/radar-alias.json`).

## Où elle écrit

Dans le dépôt privé `intime-conviction-articles`, branche `main`, uniquement quand au moins un article nouveau est trouvé (commit marqué `[skip ci]`) :

1. `veille-alertes-ajouts.json` : registre déjà utilisé par le site et le radar. Chaque nouvel article y entre avec `titre`, `source`, `lien`, `dateAlerte`, `publieLe`, `rubrique`, `requete` et `etat: "Collecte RSS : source originale à vérifier"`. Déduplication par lien et par couple média + titre normalisé.
2. `radar/veille-presse.json` : vue par affaire sur sept jours. Pour chaque affaire : `titre`, `rapprochement` (`alias`, `titre exact` ou `similarité de titres, à confirmer`), nombre de médias, première et dernière référence, `nouvellesReferences` (arrivées au dernier relevé), `actionRadar` et `motifRadar` du radar existant, `articleCible` et `articlesCouvrants` (articles de la rédaction déjà consacrés au sujet), puis la liste des `references` attribuées.

## Ce que l'édition quotidienne doit lire

Ajouter à la consigne de la tâche « Édition quotidienne Intime Conviction » :

1. Lire `radar/veille-presse.json` du dépôt des articles. Vérifier `releveLe` : s'il date de plus de 6 heures, le signaler dans le compte rendu et ne pas en tirer de conclusion sur l'absence d'actualité.
2. Ne retenir que les affaires dont `derniereReference` tombe dans les 48 dernières heures. Traiter d'abord celles qui ont plusieurs médias ou une `actionRadar` à `creation` ou `enrichissement`.
3. Pour chaque affaire retenue, appliquer `redaction/selection-2026-11-07.md` :
   - article original seulement si au moins une information judiciaire substantielle est vérifiée en ouvrant la source originale (pas le seul titre Google), juridiction, qualification et état de la procédure établis ;
   - sinon simple référence attribuée au média, avec son lien, sans transformer le titre en article ;
   - reporter si date, identité, décision ou qualification restent contradictoires ;
   - si `articlesCouvrants` ou `articleCible` n'est pas vide, enrichir l'article existant plutôt qu'en créer un second, et seulement si le fait est nouveau et vérifié.
4. Rédiger selon `redaction/charte-ecriture-judiciaire.md` : récit de synthèse original, jamais de reprise du texte ni du titre d'un média, aucune présence simulée à l'audience, sources réunies en fin d'article.
5. Une affaire marquée `similarité de titres, à confirmer` peut regrouper deux dossiers distincts : confirmer qu'il s'agit bien de la même affaire avant de fusionner les sources.
6. Ne jamais modifier `veille-alertes-ajouts.json` ni `radar/veille-presse.json` : ces fichiers appartiennent à la veille.

## Mise en service

Créer une clé de déploiement avec accès en écriture sur `intime-conviction-articles` et enregistrer sa partie privée dans le secret `ARTICLES_VEILLE_KEY` de ce dépôt. Sans ce secret, le workflow s'arrête avec un message explicite et n'écrit rien.
