# Social Studio

Moteur social unique d'Intime Conviction. Un dossier par réseau.

- `x/` : préparation des messages, liste anti-doublons, envoi vers Buffer puis X, et diagnostics Buffer.
- `linkedin/` : message accrocheur et professionnel, lien joint en aperçu, envoi vers Buffer puis la page LinkedIn du journal. Case, liste anti-doublons et créneaux séparés de X.

Règles communes : aucune clé dans le dépôt ; seuls les articles validés et déjà en ligne sont diffusés ; jamais deux envois du même article, même modifié.

Horaires : envoi entre 9 h et 19 h, heure de Paris, tous les jours, avec 30 minutes d'écart entre deux messages (`x/x-horaires.mjs`).

Les automatisations restent dans `.github/workflows/`, emplacement imposé par GitHub : `diffuser-x.yml` (envoi), `verifier-buffer.yml` et `diagnostic-buffer-metrics.yml` (lecture seule). La liste des articles déjà transmis est sur la branche `x-publication-state`.

LinkedIn : `diffuser-linkedin.yml` ; liste sur la branche `linkedin-publication-state`. L'envoi s'arrête si le canal Buffer n'est pas la page Intime Conviction.
