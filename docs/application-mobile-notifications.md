# Notifications éditoriales PWA

Le service worker sait recevoir les événements Web Push et ouvrir une URL du journal. Cette étape ne souscrit aucun lecteur et n’envoie aucune alerte.

## Mise en service restante

- Choisir un service d’envoi Web Push et une base privée des abonnements; ne jamais publier les endpoints des abonnés ni les clés privées dans le dépôt.
- Générer les clés VAPID côté serveur et exposer uniquement la clé publique.
- Ajouter une interface explicite de consentement et de désabonnement. Aucun prompt automatique.
- Enregistrer et supprimer les abonnements via une API sécurisée et limitée en débit. Préférences par catégorie et suppression des endpoints expirés.
- Réserver l’envoi à la rédaction authentifiée, avec validation éditoriale humaine, déduplication et journal d’envoi.
- Tester Android et iOS avec application installée, sur appareils de test et sans audience réelle.
- Compléter la politique de confidentialité avant activation publique.

## Contrat du message

JSON : type (audience, requisitions ou verdict), title (120 caractères maximum), body (220 caractères maximum), url (même origine), id (identifiant unique de publication).

Pas d’alerte sur une simple reprise de flux, sur une audience non confirmée ni sur un verdict non vérifié. Respecter la présomption d’innocence et les restrictions de publication.

## Hébergement
Le site Astro est statique sur GitHub Pages : prévoir une API séparée pour les abonnements et les envois. Aucun secret ni abonnement dans le site statique. La réception seule reste inactive tant que le serveur, le consentement et les essais réels ne sont pas opérationnels.
