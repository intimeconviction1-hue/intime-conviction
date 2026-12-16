# Intime Conviction

Média français consacré aux cours d'assises : le suivi des audiences, les règles du
procès, l'histoire et la culture criminelles.

Site : [intimeconviction.fr](https://www.intimeconviction.fr) · X : [@IntimeConv](https://x.com/IntimeConv)

## Rédaction des comptes rendus

Ouvrir sur un fait d’audience documenté et dérouler le récit avec les pièces, les déclarations et les décisions. Attribuer les versions à ceux qui les défendent. Rassembler les références de presse et les liens à la fin de l’article. Réserver les mentions de sources dans le corps aux passages où elles éclairent une divergence ou une limite de vérification.

## Les six rubriques

| Rubrique | Ce qu'on y trouve |
|---|---|
| **Cours du Jour** | Suivi d'audience |
| **Le Banc des Jurés** | Les règles du procès |
| **La Cour se Lève** | Chroniques et ambiances |
| **Délibéré** | Réflexions et opinions |
| **L'Exposé** | Analyses et décryptages |
| **Le Greffe** | Culture criminelle |

Ces noms sont fixés. Ils ne se renomment pas, et aucune rubrique ne s'ajoute sans
décision éditoriale.

## Où on en est

- L'ancien site WordPress est suspendu chez o2switch depuis au moins le
  31 octobre 2026. Ce dépôt le remplace par un site statique (Astro) : une page
  HTML par article, sans base de données.
- 3 436 articles importés de l'export du 29 juillet 2026 (70 écartés faute de
  texte). Ils gardent leur ancienne adresse, `/titre/mois/année/`.
- La correspondance entre les 23 anciennes catégories et les six rubriques est
  validée par la rédaction depuis le 31 octobre 2026 : `src/lib/rubriques.mjs`.
- Une veille des affaires d'assises alimente le compte X. Rien ne part sans qu'un
  humain ait validé le commentaire.

## Faire tourner

Les articles sont dans le dépôt **privé** `intime-conviction-articles`. Le site
le lit **à l'intérieur** de ce dépôt-ci, dans `articles-prives/` (ignoré par
Git), comme le fait le workflow de publication : le collecteur d'actualités du
dépôt privé importe `../../src/lib/` et ne fonctionne qu'à cet emplacement. Un
clone placé à côté (`../intime-conviction-articles`) ne suffit pas, `npm run
build` échoue alors sur `articles-prives/outils/actualites.mjs` introuvable.

```
git clone <dépôt privé intime-conviction-articles> articles-prives
npm install
```

Construire comme la CI (PowerShell : `$env:IC_ARTICLES="articles-prives/articles"`, etc.) :

```
export IC_ARTICLES=articles-prives/articles
export IC_VEILLE=articles-prives/veille-alertes.json
export IC_VEILLE_AJOUTS=articles-prives/veille-alertes-ajouts.json
node scripts/preparer-illustrations.mjs   # copie les photos attribuées (ImageMagick requis)
npm run build                             # relève le fil Google Actualités puis fabrique dist/
npm run preview                           # sert dist/ sur http://localhost:4321
```

Sans accès à Google Actualités ni relevé en cache, `npm run build` s'arrête au
relevé : `npx astro build` construit alors le site sans le fil de presse.

Pour réimporter depuis un nouvel export WordPress (réécrit tout le dossier
`articles/` du dépôt privé) :

```
npm run import -- "<chemin de l'export>.xml"
```

Sans second argument, l'import écrit dans `../intime-conviction-articles/articles` ; ajouter
`articles-prives/articles` après le chemin de l'export pour viser le montage décrit ci-dessus.

## Ce que ce dépôt ne contiendra jamais

Le dépôt est public. Donc jamais :

- de mot de passe, de clé, de code de récupération ou de fichier `.env` ;
- d'export WordPress : il contient les adresses e-mail des commentateurs ;
- de photo ou de dessin d'audience dont les droits ne sont pas à nous.

Le `.gitignore` couvre ces cas. Une règle se pose **avant** d'ajouter le fichier,
et se vérifie avec `git check-ignore -v <chemin>` — sans barre `/` à la fin.

## Recherche et lecture

Recherche dans les titres et résumés avec filtres par rubrique et année.
Les articles proposent un texte agrandissable, une progression de lecture et
la copie du lien. Les six rubriques et les adresses existantes sont conservées.

Le fonds reste dans le dépôt privé d’articles et est chargé par IC_ARTICLES.


### Actualités automatiques

L’accueil affiche les huit titres de suivi d’audience les plus récents de la recherche Google
Actualités « cour d’assises », avec média, date et lien. Aucun article intégral,
image, résumé ou commentaire éditorial n’est recopié ou généré. Le fil est séparé
du fonds d’articles d’Intime Conviction et identifié comme revue de presse automatique.

`npm run build` relève le flux avant de construire. `npm run actualites` permet un
relevé manuel ; `npm test` vérifie le tri, le dédoublonnage et le repli sur panne.
Le relevé `.cache/actualites.json` est ignoré par Git : les titres ne s’accumulent
pas dans l’historique du dépôt public.

Le workflow « Publier le site » est planifié tous les quarts d’heure (minutes 7,
22, 37 et 52 UTC). En pratique, GitHub n’exécute qu’une à quatre de ces
publications planifiées par jour (relevé du 3 au 16 décembre 2026) : sans autre
déclencheur, le fil peut accuser plusieurs heures de retard. Une publication se
relance à la main depuis l’onglet Actions (« Run workflow ») ou par un appel
`workflow_dispatch` venu d’un service de planification externe.

Le dernier relevé est conservé dans le cache GitHub pour les pannes de Google.
Sa date reste affichée ; au-delà de six heures, un message signale le retard.
Sans aucun relevé utilisable, la construction échoue et laisse le site publié en place.


### Classement des nouvelles de presse

Le fil de l’accueil porte le nom de la rubrique **Cours du Jour** et n’affiche
que les procès et verdicts. Les nouvelles Google sont classées par genre dans
les six rubriques existantes, puis affichées dans la première page de chacune,
au-dessus des articles d’archives. Elles restent attribuées à leur média.
Le lien historique `/#actualites` est conservé, sans rubrique « Actualités » en plus.

Le classement est déterministe, d’après les indices explicites du titre
(`src/lib/classer-nouvelles.mjs`) : règles et jurés → Le Banc des Jurés ;
chroniques d’audience → La Cour se Lève ; tribunes et éditoriaux → Délibéré ;
analyses et décryptages → L’Exposé ; œuvres et critiques → Le Greffe.
Sans indice de genre suffisamment explicite, la nouvelle reste dans Cours du Jour.
Les caches existants sont reclassés à la lecture. Ce mécanisme ne modifie
aucun des anciens articles du dépôt privé.

## Publication après correction des articles

Les textes et métadonnées des articles résident dans le dépôt privé
`intime-conviction-articles`. Une modification de ce dépôt ne déclenche pas à elle
seule le workflow du dépôt public. Pour la rendre visible, relancer « Publier le
site » depuis GitHub Actions ou attendre la prochaine exécution programmée.
Le workflow relit le dépôt privé, exécute les tests et construit le site avant
de publier son artefact sur GitHub Pages. Contrôler ensuite les pages publiques.
