import { defineConfig } from 'astro/config';
import { redirectionsDesCategories } from './src/lib/anciennes-adresses.mjs';

export default defineConfig({
  site: 'https://www.intimeconviction.fr',
  vite: { server: { allowedHosts: ['terminal.local'] }, build: { assetsInlineLimit: 4096 } },
  // Les adresses de l'ancien WordPress finissent toutes par une barre
  // (/titre/mois/année/) : on garde la même forme, sinon chaque lien déjà
  // partagé passerait par une redirection.
  trailingSlash: 'always',
  // Les petites feuilles de styles sont intégrées au HTML sans flash de rendu.
  // Les feuilles plus volumineuses restent mutualisées et mises en cache.
  build: { format: 'directory', inlineStylesheets: 'auto' },
  // GitHub Pages ne sait pas renvoyer un vrai 301 : Astro écrit une page de
  // redirection immédiate (meta refresh + adresse canonique), que Google
  // traite comme une redirection permanente.
  // /culture/ et /juridictions/ n'ont que des sous-pages : un lecteur qui
  // remonte l'adresse d'une fiche tombait sur la page 404.
  redirects: {
    ...redirectionsDesCategories(),
    '/culture/': '/rubrique/le-greffe/',
    '/juridictions/': '/annuaire/',
  },
});
