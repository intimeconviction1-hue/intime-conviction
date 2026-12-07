# A3-AUDIENCE — mesure de l'audience publique

Ce document ne contient aucune donnée d'audience privée. Les chiffres réels restent dans la propriété Analytics et dans les rapports privés de la rédaction. Ne pas publier un tableau de bord d'administration sur le site.

## Séparation

| Flux | Traitement | Contrôle |
| --- | --- | --- |
| Lecteur public | GA4 seulement après consentement explicite | Page vue, source, engagement |
| Rédaction | Mode interne persistant volontaire sur chaque navigateur | Aucun chargement GA ; vérification sur ordinateur et téléphone |
| Audit technique | Mode audit limité à la session ou webdriver détecté ; blocage réseau Google lors des recettes | Zéro requête de collecte |
| Aperçu Vercel | Collecte désactivée sur les hôtes *.vercel.app | Test simulé, aucun trafic réel |

Le mode audit est réservé aux contrôles techniques et ne doit pas être communiqué aux lecteurs. Il est distinct du marquage persistant de la rédaction. Les visites déjà collectées ne peuvent pas être reclassées avec certitude.

## Tableau de bord privé (7 jours complets, Europe/Paris)

- **Audience** : sessions, utilisateurs actifs dédupliqués si le rapport les fournit, pages vues, taux d'engagement.
- **Origines** : Google organique, ChatGPT (source chatgpt.com), accès direct, réseaux, autres. Les utilisateurs ne s'additionnent pas entre sources.
- **Entrées** : page d'entrée × source/medium de session, filtrer chatgpt.com pour les entrées IA ; indiquer non disponible si la dimension croisée ne peut pas être lue.
- **Série quotidienne** : sessions Google et ChatGPT pour chaque jour ; comparaison des sept jours précédents si données comparables.
- **Contrôle indépendant** : clics Search Console sur une période consolidée ; ne pas les assimiler aux sessions GA4.
- **Qualité des données** : date de dernière journée complète, état des règles de trafic interne et développeur (test/actif/inactif/inconnu), date du contrôle technique, limites de consentement, preuve de validation réelle.

Aucune estimation de visites internes n'est déduite des seuls canaux. Ne jamais soustraire les visites ChatGPT de l'audience publique par défaut. Lorsque les filtres sont inconnus, afficher « audience mesurée, trafic interne résiduel non quantifié ».

## Recette avant toute mise en production

1. Recette Playwright locale : lecteur, appareil interne, robot, audit explicite, persistance et réversibilité de session, aperçu synthétique ; ordinateur et mobile.
2. Contrôle de la production existante, sans requête GA réelle, pour les mécanismes déjà déployés.
3. Vérification GA4 en lecture seule des règles et filtres ; aucun filtre définitif sans accord. L'exclusion définitive des données entrantes est irréversible.
4. Validation humaine de l'activation sur les appareils de la rédaction et observation de sept jours complets.
