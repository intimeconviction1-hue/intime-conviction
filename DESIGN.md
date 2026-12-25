# Intime Conviction — direction éditoriale

Refonte du 4 novembre 2026 : un journal contemporain, fond papier ivoire, noir
profond et rouge judiciaire. Grand titre typographique romain, navigation claire,
une photographique avec source et crédit explicites, deux nouvelles secondaires
numérotées. La photographie du palais appartient au journal et reste un fond
fixe de la page ; elle n’est jamais présentée comme la photo de l’affaire citée.

Les six rubriques gardent leurs noms. Cartes numérotées et filets noirs structurent
les entrées ; trois pavés sombres identifient la culture ; l’archive reste
explorable par année. Newsreader romain et Libre Franklin sont auto-hébergées.
La lecture des articles, la recherche, les sources et le fil automatique restent
fonctionnels. La une utilise des titres réels de la revue de presse.

Sur téléphone, la une, le fil et les rubriques passent sur une colonne.
Les cibles tactiles et le focus clavier restent visibles. Aucun abonnement ni
service supplémentaire n’est présenté comme actif.

## Couche WOW — audit design 2026-12-25

Objectif : présence premium, effet d’impact sans gadget.

### Principes
- **Contraste** : header sombre massif, filet rouge judiciaire affirmé
- **Échelle** : titres de une et de sections plus monumentaux
- **Tension** : ombres portées légères, lift au survol des cartes
- **Cinéma** : léger zoom sur les images de une au hover
- **Lecture** : mesure d’article resserrée, corps un peu plus grand
- **Mouvement** : transitions courtes (160–420 ms), respect de `prefers-reduced-motion`

### Ne pas faire
- Pas d’animations décoratives continues
- Pas de gradient flashy hors accent rouge
- Pas de perte de lisibilité ni de contraste WCAG
