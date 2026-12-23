/*
 * Fabrique le CV en PDF (une page A4) à partir de content.js : npm run pdf
 * Le PDF est écrit dans public/, sous le nom indiqué par contact.cvPdf.
 * Utilise Edge, Chrome ou Chromium, déjà installé sur l'ordinateur (ou la variable NAVIGATEUR).
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import c from '../content.js';
import { esc, isTodo, remplis } from '../src/page.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nom = c.contact.cvPdf || 'cv.pdf';
const sortie = join(root, 'public', nom);
const navigateur = [
  process.env.NAVIGATEUR,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
if (!navigateur) {
  console.error('[pdf] Aucun navigateur trouvé. Indique son chemin dans la variable NAVIGATEUR.');
  process.exit(1);
}

const police = readFileSync(join(root, 'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2')).toString('base64');
const t = (s) => (isTodo(s) ? '' : esc(s));
const court = (url) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
const p = c.pdf;
const o = c.identite.offre;
const liens = [...(c.reglages.adresse ? [{ url: c.reglages.adresse }] : []), ...c.contact.liens].filter((x) => /^https:/.test(x.url));
const ligne = (x, corps) => `<div class="ligne"><div class="tete"><h3>${t(x.lieu)}</h3><p class="quand">${t(x.dates)}</p></div>${corps}</div>`;
const detail = (x) => ligne(x, `<p>${t(x.role)}</p><ul class="points">${x.points.map((y) => `<li>${t(y)}</li>`).join('')}</ul>`);
const defs = (l) => `<ul class="defs">${l.map((x) => `<li><b>${t(x.nom)} :</b> ${t(x.texte)}</li>`).join('')}</ul>`;
const bloc = (titre, corps) => `<section><h2>${t(titre)}</h2>${corps}</section>`;

// Présentation classique, sur une colonne : lisible en quelques secondes, et par les logiciels de tri des recruteurs.
const html = `<!doctype html><html lang="fr"><meta charset="utf-8"><title>CV ${esc(c.identite.prenom)} ${esc(c.identite.nom)}, Licence en apprentissage</title><style>
@font-face { font-family: Instrument; src: url(data:font/woff2;base64,${police}) format('woff2'); font-weight: 400 700; }
@page { size: A4; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
/* Interlettrage presque nul : sinon les logiciels de tri collent les mots entre eux. */
body { width: 210mm; height: 296mm; padding: 11mm 16mm 10mm; font-family: Instrument; font-size: 9.2pt; line-height: 1.34; word-spacing: .06em; color: #161a19; display: flex; flex-direction: column; justify-content: space-between; -webkit-print-color-adjust: exact; }
a { color: inherit; text-decoration: none; }
ul { list-style: none; }
header { display: flex; justify-content: space-between; align-items: flex-start; }
header > div:first-child { width: 0; }
h1 { font-size: 27pt; font-weight: 600; letter-spacing: -.012em; word-spacing: .1em; line-height: 1; }
.titre { margin-top: 2.6mm; font-size: 12.5pt; font-weight: 600; line-height: 1.25; color: #1f5347; white-space: nowrap; }
.liens { padding-top: .6mm; text-align: right; font-size: 9.4pt; line-height: 1.42; white-space: nowrap; }
.offre { display: flex; justify-content: space-between; padding: 2.1mm 0; border-block: .25mm solid #1f5347; }
.offre b { font-weight: 640; }
h2 { padding-bottom: .6mm; margin-bottom: 1.3mm; border-bottom: .2mm solid #c9d1ce; font-size: 11.4pt; font-weight: 640; color: #1f5347; }
h3 { font-size: 9.9pt; font-weight: 640; }
.ligne + .ligne { margin-top: 1.4mm; }
.formation .ligne + .ligne { margin-top: .7mm; }
.formation h3 span { font-weight: 400; }
.tete { display: flex; justify-content: space-between; gap: 6mm; }
.quand { color: #56605e; white-space: nowrap; }
.points li, .defs li { position: relative; padding-left: 4mm; }
.points li::before, .defs li::before { content: ''; position: absolute; left: .6mm; top: .62em; width: 1.1mm; height: 1.1mm; border-radius: 50%; background: #1f5347; }
.defs li + li { margin-top: .3mm; }
.defs b { font-weight: 640; }
</style><body>
<header><div><h1 style="white-space:nowrap">${t(c.identite.prenom)} ${t(c.identite.nom)}</h1></div>
<div class="liens">${c.contact.telephone ? `<b>${t(c.contact.telephone)}</b><br>` : ''}<a href="mailto:${esc(c.contact.email)}">${t(c.contact.email)}</a>${liens.map((x) => `<br><a href="${esc(x.url)}">${esc(court(x.url))}</a>`).join('')}</div></header>
<p class="titre">${t(p.titre)}</p>
<div class="offre">${remplis(o.details).map((x) => `<p>${t(x.nom)} : <b>${t(x.texte)}</b></p>`).join('')}</div>
${bloc('Profil', `<p>${t(p.profil)}</p>`)}
${bloc('Expérience professionnelle', p.experience.map(detail).join(''))}
${bloc('Concours', detail(p.concours))}
${bloc('Réalisations techniques', defs(p.realisations))}
${bloc('Compétences', defs(p.competences))}
${bloc('Formation', `<div class="formation">${p.formation.map((x) => `<div class="ligne tete"><h3>${t(x.lieu)}<span>, ${t(x.texte)}</span></h3><p class="quand">${t(x.dates)}</p></div>`).join('')}</div>`)}
${bloc('Informations complémentaires', defs(p.plus))}
</body></html>`;

const dossier = mkdtempSync(join(tmpdir(), 'cv-pdf-'));
try {
  const page = join(dossier, 'cv.html');
  writeFileSync(page, html);
  // Le navigateur reste parfois ouvert après avoir écrit : on s'arrête dès que le fichier est complet.
  rmSync(sortie, { force: true });
  const nav = spawn(
    navigateur,
    ['--headless=new', `--user-data-dir=${join(dossier, 'profil')}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${sortie}`, pathToFileURL(page).href],
    { stdio: 'ignore' }
  );
  let fini = false;
  nav.on('exit', () => (fini = true));
  const complet = () => existsSync(sortie) && readFileSync(sortie, 'latin1').trimEnd().endsWith('%%EOF');
  for (let i = 0; i < 150 && !complet() && !(fini && i > 5); i++) await new Promise((r) => setTimeout(r, 200));
  nav.kill();
} finally {
  try {
    rmSync(dossier, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  } catch {} // le navigateur libère parfois ses fichiers en retard
}
if (!existsSync(sortie)) {
  console.error('[pdf] Le navigateur n’a rien écrit.');
  process.exit(1);
}
const pages = (readFileSync(sortie, 'latin1').match(/\/Type\s*\/Page\b/g) || []).length;
console.log(`[pdf] public/${nom} : ${Math.round(statSync(sortie).size / 1024)} Ko, ${pages} page${pages > 1 ? 's : trop long pour une page A4, raccourcis le bloc « pdf » de content.js' : ''}.`);
