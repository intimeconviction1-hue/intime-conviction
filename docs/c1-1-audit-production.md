# C1.1 — Audit de la chaîne rédactionnelle
Ticket #70. Inventaire initial du 1er décembre 2026.
## Existant vérifié
- scripts/actualites.mjs délègue au collecteur privé outils/actualites.mjs : RSS Google, validation et déduplication source/titre, cache de secours.
- scripts/radar-judiciaire.mjs : quatre flux, fonds JSON récursif, export GSC facultatif, validation explicite facultative.
- src/lib/radar-recommandations.mjs : rapprochement par alias, création/enrichissement/suivi/vérification ; nouveauté factuelle non établie automatiquement.
- Workflow privé radar-redactionnel-prive.yml : moteur public épinglé, rapport et captures privés, créneau 7h30 Paris. La validation facultative n'est pas passée dans la commande actuelle.
- PR #69 : manifeste de publication et priorité de dernière édition, contrôles visuels.
- Échantillon Bordeaux Saint-Genès : auteur, chemin, date, sources HTML, métadonnées SEO ; légende indique provenance à contrôler.
## Écarts et priorités
1. Construire un registre privé des décisions rédactionnelles, avec preuve de validation, identifiant affaire, références et article cible.
2. Distinguer quota quotidien et enrichissements ; exclure brouillons, futurs, redirections et doublons. Ne pas inférer une publication effective d'un fichier JSON.
3. Vérifier la déduplication revue de presse et la correspondance URL Google / URL éditeur avant modification ; jamais d'exclusion sur un simple rapprochement incertain.
4. Mettre à jour la référence du moteur privé uniquement après tests et validation.
5. Contrôler les sources et illustrations effectives, pas seulement la présence de champs.
## Limites
Inventaire ciblé, pas exhaustif ; volumes réels des flux et du fonds, règles d'exclusion de la revue, historique de publication et preuves de production restent à mesurer. C0 : recette publique non clôturée.
