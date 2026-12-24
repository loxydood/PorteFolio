import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import content from './content.js';
import { cvPage, esc, isTodo, modelPage, structuredData } from './src/page.js';

const r = content.reglages;
const adresse = /^https:\/\/[^\s/]+$/.test(r.adresse || '') ? r.adresse : '';
const texte = (s) => (isTodo(s) ? '' : esc(s));
const couleur = (v, sinon) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : sinon);
const accent = couleur(r.accent, '#A9CFC4');
const accentClair = couleur(r.accentClair, '#2B6B5C');
const d = content.distinction;
const bookVide = !content.mannequinat.photos?.length;
const nom = `${content.identite.prenom} ${content.identite.nom}`;
const jour = new Date().toISOString().slice(0, 10);

// Tout ce que Google et les aperçus de lien (LinkedIn, messageries) lisent dans l'en-tête.
function seo(file) {
  const book = file === 'mannequinat.html';
  const titre = book ? `${content.mannequinat.titre}, ${content.identite.prenom} ${content.identite.nom}` : r.titreOnglet;
  const description = book ? content.mannequinat.texte : r.description;
  const url = adresse && `${adresse}/${book ? file : ''}`;
  return [
    `<title>${texte(titre) || 'CV'}</title>`,
    `<meta name="description" content="${texte(description)}" />`,
    `<meta name="author" content="${esc(nom)}" />`,
    book && bookVide ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />',
    url && `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${book ? 'website' : 'profile'}" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:site_name" content="${esc(nom)}" />`,
    !book && `<meta property="profile:first_name" content="${esc(content.identite.prenom)}" /><meta property="profile:last_name" content="${esc(content.identite.nom)}" />`,
    `<meta property="og:title" content="${texte(titre)}" />`,
    `<meta property="og:description" content="${texte(description)}" />`,
    url && `<meta property="og:url" content="${url}" />`,
    url && `<meta property="og:image" content="${adresse}/images/partage.jpg" />`,
    url && '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />',
    url && `<meta property="og:image:alt" content="${esc(nom)}, CV en ligne" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    !book && `<script type="application/ld+json">${JSON.stringify(structuredData({ ...content, reglages: { ...r, adresse } }, jour)).replace(/</g, '\\u003c')}</script>`,
  ]
    .filter(Boolean)
    .join('\n    ');
}

const pagesDepuisLeContenu = {
  name: 'pages-depuis-le-contenu',
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      const file = ctx.filename.split(/[\\/]/).pop();
      const corps = file === 'mannequinat.html' ? modelPage(content) : cvPage(content);
      return html
        .replace('<!--SEO-->', () => seo(file))
        .replace('<!--PAGE-->', () => corps)
        .replaceAll('%ACCENT%', accent)
        .replaceAll('%ACCENT_CLAIR%', accentClair)
        .replaceAll('%METAL%', couleur(d?.metal, accent))
        .replaceAll('%METAL_CLAIR%', couleur(d?.metalClair, accentClair))
        .replaceAll('%NOM%', esc(nom))
        .replaceAll('%LANGUE%', esc(r.langue || 'fr'));
    },
  },
  // robots.txt et plan du site : le plan n'existe que si l'adresse est connue.
  generateBundle() {
    const robots = ['User-agent: *', 'Allow: /', ...(adresse ? ['', `Sitemap: ${adresse}/sitemap.xml`] : [])].join('\n') + '\n';
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
    if (!adresse) return this.warn('content.js > reglages.adresse est vide : ni adresse officielle, ni plan du site, ni image de partage.');
    const pages = ['', ...(bookVide ? [] : ['mannequinat.html']), ...(content.contact.cvPdf ? [content.contact.cvPdf] : [])];
    const image = `<image:image><image:loc>${adresse}/images/partage.jpg</image:loc></image:image>`;
    const plan = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${pages.map((p) => `  <url><loc>${adresse}/${p}</loc><lastmod>${jour}</lastmod>${p ? '' : image}</url>`).join('\n')}\n</urlset>\n`;
    this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: plan });
  },
};

// Mêmes en-têtes de sécurité que chez l'hébergeur (public/.htaccess), pour les tester avec « npm run preview ».
const htaccess = readFileSync(new URL('./public/.htaccess', import.meta.url), 'utf8');
const headers = Object.fromEntries([...htaccess.matchAll(/^ {2}Header always set (\S+) "(.*)"$/gm)].map((m) => [m[1], m[2]]).filter(([k]) => k !== 'Strict-Transport-Security'));

export default defineConfig({
  // Chemins relatifs : le site marche à la racine d'un domaine comme dans un sous-dossier.
  base: './',
  plugins: [pagesDepuisLeContenu],
  preview: { headers },
  build: {
    // Three.js pèse ~800 ko non compressé (~220 ko gzip) : normal pour un site 3D.
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: { cv: 'index.html', mannequinat: 'mannequinat.html' } },
  },
});
