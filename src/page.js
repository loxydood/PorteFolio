/*
 * Fabrique le HTML des pages à partir de content.js (rien à modifier ici pour changer le texte).
 * Appelé par vite.config.js : le contenu est écrit dans la page à la construction,
 * Google et les navigateurs sans JavaScript le lisent directement.
 *
 * Les textes « [À COMPLÉTER : indication] » s'affichent sous la forme de l'indication,
 * encadrée en pointillés.
 */

import fs from 'node:fs';
import { TAILLE_CARTE, contourCorse, contourFrance, faisceau, placer } from './france.js';

const TODO = /^\s*\[\s*À COMPLÉTER/i;
export const isTodo = (s) => typeof s === 'string' && TODO.test(s);
const hint = (s) => s.replace(/^\s*\[\s*À COMPLÉTER\s*:?\s*/i, '').replace(/\]\s*$/, '').trim() || 'à compléter';

export const esc = (s) =>
  String(s ?? '')
    // Typographie française : pas de « : » ni de « ? » seul en début de ligne.
    .replace(/ ([:;?!»%])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Texte affiché : l'indication encadrée si c'est un emplacement à compléter.
const t = (s) => (isTodo(s) ? `<span class="todo">${esc(hint(s))}</span>` : esc(s));

// Dans une liste, une ligne à compléter reste masquée jusqu'à ce qu'elle soit remplie.
export const remplis = (liste) => (liste || []).filter((x) => !isTodo(x?.texte ?? x));

const isUrl = (s) => typeof s === 'string' && /^https?:\/\//i.test(s.trim()) && !isTodo(s);
export const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

const ARROW =
  '<svg class="fleche" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5l7-7M5.5 4.5h6v6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';

// Lien : une adresse https:// s'ouvre dans un nouvel onglet, une page du site dans le même.
const link = (url, text) =>
  isUrl(url)
    ? `<a class="lien" href="${esc(url.trim())}" target="_blank" rel="noopener">${esc(text)} ${ARROW}</a>`
    : url && !isTodo(url)
      ? `<a class="lien" href="${esc(url)}">${esc(text)}</a>`
      : '';

// Contour de la barre d'en-tête : il se trace à mesure que la page défile (src/scroll.js).
const contour = '<svg class="barre-contour" aria-hidden="true"><rect width="100%" height="100%" pathLength="1"/></svg>';
const chevron = '<svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 6.3L8 9.8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

const icons = (list) => list.map((x) => `<li data-icone="${esc(x.nom)}">${t(x.nom)}</li>`).join('');

function hero(c) {
  const id = c.identite;
  const o = id.offre;
  return `
  <section id="accueil" class="accueil" data-scene="accueil" aria-label="Accueil">
    <h1 class="geant"><span class="geant-g">${t(id.prenom)}</span> <span class="geant-d">${t(id.nom)}</span></h1>
    <div class="flanc">
      ${
        o
          ? `<div class="offre">
        <p class="offre-titre">${t(o.titre)}</p>
        <p class="offre-but">${t(o.but)}</p>
        ${remplis(o.details).length ? `<dl>${remplis(o.details).map((x) => `<div><dt>${t(x.nom)}</dt><dd>${t(x.texte)}</dd></div>`).join('')}</dl>` : ''}
      </div>`
          : '<div></div>'
      }
      <div>
        ${id.medaille && c.distinction ? `<a class="medaille" href="#distinction">${dessin('medal')}<span>${t(id.medaille)}</span></a>` : ''}
        <p class="metier">${t(id.metier)}</p>
        <p class="flanc-texte">${t(id.phrase)}</p>
        <div class="boutons">
          <a class="bouton" href="#contact">${esc(id.bouton || 'Me contacter')}</a>
          ${c.contact.cvPdf ? `<a class="lien" href="./${esc(c.contact.cvPdf)}" download>CV en PDF</a>` : ''}
        </div>
      </div>
    </div>
  </section>`;
}

// Une étape du défilement : `cote` est le côté du texte (g ou d), le buste se tourne vers lui.
const etape = (id, cote) => `data-etape="${id}"${cote ? ` data-cote="${cote}"` : ''}`;
const cote = (i) => (i % 2 ? 'd' : 'g');

/* La recherche d'entreprise : un texte qui s'éclaire en défilant, puis la carte de France qui se trace. */
function search(c) {
  const r = c.recherche;
  if (!r) return '';
  const mots = isTodo(r.texte)
    ? t(r.texte)
    : r.texte
        .replace(/ ([:;?!»])/g, '\u00a0$1')
        .split(/ +/)
        .map((w) => `<span class="mot">${esc(w)}</span>`)
        .join(' ');
  return `
  <section id="recherche" class="section recherche" data-scene="recherche">
    <div class="colonne">
      <h2>${esc(r.titre)}</h2>
      <p class="recit">${mots}</p>
      <dl class="conditions">
        ${remplis(r.lignes).map((x) => `<div><dt>${t(x.nom)}</dt><dd>${t(x.texte)}</dd></div>`).join('')}
      </dl>
      <a class="bouton" href="#contact">${esc(r.bouton || 'Me contacter')}</a>
    </div>
  </section>${r.carte ? map(r) : ''}`;
}

function map({ carte: k, trajet }) {
  const depart = placer(k.depart[1], k.depart[2]);
  const [L, H] = TAILLE_CARTE;
  const nom = ([x, y], texte, cote, plus = '') =>
    `<text class="ville-nom${plus}" x="${(x + (cote === 'g' ? -16 : 16)).toFixed(1)}" y="${(y + 8).toFixed(1)}"${cote === 'g' ? ' text-anchor="end"' : ''}>${esc(texte)}</text>`;
  return `
  <section class="carte" data-scene="carte" data-nav="recherche" aria-label="${esc(k.titre)}">
    <div class="carte-cadre">
      <svg viewBox="0 0 ${L} ${H}" role="img" aria-label="Carte de France : ${esc([k.depart[0], ...k.villes.map((v) => v[0])].join(', '))}">
        <path class="carte-contour" pathLength="1" d="${contourFrance}"/>
        <path class="carte-contour" pathLength="1" d="${contourCorse}"/>
        ${k.villes
          .map(([n, lon, lat, cote], i) => {
            const p = placer(lon, lat);
            return `<g class="ville" data-seuil="${(0.28 + (0.56 * i) / k.villes.length).toFixed(3)}">${faisceau(depart, p).map((d) => `<path pathLength="1" d="${d}"/>`).join('')}<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="5.5"/>${nom(p, n, cote)}</g>`;
          })
          .join('')}
        <circle class="depart-onde" cx="${depart[0].toFixed(1)}" cy="${depart[1].toFixed(1)}" r="9"/><circle class="depart" cx="${depart[0].toFixed(1)}" cy="${depart[1].toFixed(1)}" r="9"/>
        ${nom([depart[0] - 4, depart[1]], k.depart[0], k.depart[3], ' est-depart')}
      </svg>
      <div class="carte-texte">
        <h2>${t(k.titre)}</h2>
        <p>${t(k.texte)}</p>
        ${trajet?.length ? `<ol class="trajet">${trajet.map((x) => `<li><span class="trajet-quand">${t(x.quand)}</span><b>${t(x.nom)}</b></li>`).join('')}</ol>` : ''}
      </div>
    </div>
  </section>`;
}

/* À propos : une qualité par écran. Chaque mot bouge comme ce qu'il dit (src/scroll.js > GESTES). */
function about(c) {
  const a = c.apropos;
  if (!a?.liste?.length) return '';
  const lettres = (mot) => [...mot].map((l) => `<span data-l="${esc(l)}">${esc(l)}</span>`).join('');
  return `
  <section id="apropos" class="apropos" data-scene="apropos">
    <h2 class="geant"><span class="geant-g">${t(a.gauche)}</span> <span class="geant-d">${t(a.droite)}</span></h2>
    <div class="qualites" data-scene="qualites" data-nav="apropos" style="--n:${a.liste.length}"><ol class="qualites-scene">
      ${a.liste
        .map(
          (x, i) => `<li class="qualite" ${etape(`qualite-${i}`, cote(i))} data-geste="${esc(x.geste)}" style="--l:${[...x.nom].length}">
        <div class="qualite-cadre">
          <h3 aria-label="${esc(x.nom)}"><span class="qualite-mot" aria-hidden="true">${lettres(x.nom)}</span></h3>
          <p>${t(x.texte)}</p>
        </div>
      </li>`
        )
        .join('')}
    </ol></div>
  </section>`;
}

/* Compétences : une roue de titres à gauche, le détail à droite, les icônes en orbite autour du buste. */
function skills(c) {
  const k = c.competences;
  return `
  <section id="competences" class="competences" data-scene="competences" style="--n:${k.groupes.length}">
    <div class="competences-cadre">
      <h2>${esc(k.titre)}</h2>
      <ol class="groupes">
        ${k.groupes
          .map(
            (g, i) => `
        <li class="groupe${i ? '' : ' est-actif'}" data-groupe="${i}" style="--i:${i}">
          <h3><button type="button" data-aller="${i}">${t(g.nom)}</button></h3>
          <div class="groupe-corps">
            <p>${t(g.exemple)}</p>
            ${g.pratique?.length ? `<ul class="pratique">${g.pratique.map((x) => `<li>${t(x)}</li>`).join('')}</ul>` : ''}
            <ul class="outils">${icons(g.liste)}</ul>
          </div>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>`;
}

// Dessin d'une icône, écrit dans la page et teinté comme le texte.
const dessin = (nom) => {
  const svg = fs
    .readFileSync(new URL(`./icones/${nom}.svg`, import.meta.url), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/fill="(?!none)[^"]*"/g, 'fill="currentColor"')
    .trim();
  const teinte = /<svg[^>]*\sfill=/.test(svg) ? '' : ' fill="currentColor"';
  return svg.replace(/<svg/, `<svg aria-hidden="true"${teinte}`);
};

/* Intelligence artificielle : deux grands mots glissent derrière le buste, une phrase suffit. */
function ai(c) {
  const a = c.ia;
  if (!a?.titre) return '';
  return `
  <section id="ia" class="ia" data-scene="ia">
    <div class="ia-mots" aria-hidden="true">
      ${(a.mots || []).map((x) => `<p>${esc(x)}</p>`).join('')}
    </div>
    <div class="flanc">
      <div>
        <h2>${t(a.titre)}</h2>
        <p class="ia-phrase">${t(a.texte)}</p>
      </div>
    </div>
  </section>`;
}

const timeline = (list, key, avant = '') => `
      <ol class="frise">${avant}
        ${list
          .map(
            (x, i) => `
        <li class="etape" data-etape="${key}-${i}"${x.annee ? ` data-annee="${x.annee}"` : ''}>
          <p class="etape-dates">${t(x.dates)}</p>
          <h3>${t(x.lieu)}</h3>
          <p class="etape-role">${t(x.role)}</p>
          ${remplis(x.points).length ? `<ul>${remplis(x.points).map((y) => `<li>${t(y)}</li>`).join('')}</ul>` : ''}
        </li>`
          )
          .join('')}
      </ol>`;

// L'année en grand : quatre rouleaux de chiffres, comme un compteur (src/scroll.js).
const compteur = (n) =>
  `<div class="compteur" aria-hidden="true">${String(n)
    .split('')
    .map((d) => `<span style="--c:${d}"><i>0 1 2 3 4 5 6 7 8 9</i></span>`)
    .join('')}</div>`;

function career(c) {
  const p = c.parcours;
  const f = p.formation;
  const n = p.suite;
  // La place à prendre : elle ouvre la frise.
  const suite = n
    ? `
        <li class="etape etape-suite" data-etape="suite" data-annee="${n.annee}">
          <p class="etape-dates">${t(n.dates)}</p>
          <h3>${t(n.lieu)}</h3>
          <p class="etape-role">${t(n.role)}</p>
          <a class="bouton" href="#contact">${esc(n.bouton)}</a>
        </li>`
    : '';
  return `
  <section id="parcours" class="section parcours" data-scene="parcours">
    <div class="parcours-cadre">
      ${p.liste[0]?.annee ? compteur(n?.annee || p.liste[0].annee) : ''}
      <div>
        <h2>${esc(p.titre)}</h2>
        ${timeline(p.liste, 'parcours', suite)}
        ${f?.liste?.length ? `<div class="formation"><h2>${esc(f.titre)}</h2>${timeline(f.liste, 'formation')}</div>` : ''}
      </div>
    </div>
  </section>`;
}

function award(c) {
  const d = c.distinction;
  if (!d) return '';
  return `
  <section id="distinction" class="distinction" data-scene="distinction" data-etape="distinction">
    <h2 class="geant"><span class="geant-g">${t(d.gauche)}</span> <span class="geant-d">${t(d.droite)}</span></h2>
    <div class="flanc">
      <div>
        <p class="metier">${t(d.evenement)}</p>
        <p class="statut">${t(d.date)}</p>
      </div>
      <div>
        <p class="distinction-epreuve">${t(d.epreuve)}</p>
        <p class="flanc-texte">${t(d.texte)}</p>
      </div>
    </div>
  </section>`;
}

/* Le projet d'équipe : les couches de l'infrastructure s'assemblent en défilant. */
function team(p) {
  const e = p.equipe;
  if (!e) return '';
  const n = e.couches.length;
  return `
  <section id="projets" class="equipe" data-scene="equipe" data-nav="projets" style="--n:${n}">
    <div class="equipe-cadre">
      <div class="equipe-texte">
        <p class="projet-etat">${t(e.etat)}</p>
        <h2>${t(e.nom)}</h2>
        <p>${t(e.texte)}</p>
        <p class="equipe-apport">${t(e.apport)}</p>
      </div>
      <ol class="pile">
        ${e.couches
          .map(
            (x, i) => `<li class="couche${x.moi ? ' est-moi' : ''}" style="--i:${i}" data-couche="${i}">
          <div class="plaque" aria-hidden="true"><i></i><i></i><i></i><i></i><span>${dessin(x.icone)}</span></div>
          <div class="couche-nom"><h3>${t(x.nom)}</h3><p>${t(x.tache)}</p>${x.moi ? `<p class="couche-moi">${t(x.moi)}</p>` : ''}</div>
        </li>`
          )
          .join('')}
      </ol>
    </div>
  </section>`;
}

/* Les projets de cours : un seul fil passe par chaque étape de chaque projet (src/scroll.js le trace). */
function projects(c) {
  const p = c.projets;
  if (!p) return '';
  const k = p.cours;
  const q = p.perso;
  return `${team(p)}
  <section ${p.equipe ? '' : 'id="projets" '}class="cours" data-scene="cours" data-nav="projets" aria-label="${esc(k.titre)}">
    <div class="cours-cadre">
      <h2>${esc(k.titre)}</h2>
      <div class="fil-piste"><ol class="fil">
        ${k.liste
          .map(
            (x) => `<li class="maille">
          <h3>${t(x.nom)}</h3>
          <ul class="notions">${x.notions.map((y) => `<li>${t(y)}</li>`).join('')}</ul>
          <ol class="chemin">${x.chemin.map((y) => `<li class="noeud"><p>${t(y)}</p></li>`).join('')}</ol>
        </li>`
          )
          .join('')}
        ${
          q?.liste?.length
            ? `<li class="maille maille-perso">
          <h3>${t(q.titre)}</h3>
          <ul class="chemin">${q.liste.map((x) => `<li class="noeud"><h4>${t(x.nom)}</h4><p>${t(x.texte)}</p></li>`).join('')}</ul>
        </li>`
            : ''
        }
      </ol>
      <svg class="fil-trace" aria-hidden="true"><path class="fil-ombre"/><path class="fil-brin" pathLength="1"/><path class="fil-brin" pathLength="1"/><path class="fil-brin" pathLength="1"/></svg></div>
    </div>
  </section>`;
}

/* Loisirs : aux quatre coins du buste, qui joue chacun d'eux à son tour (src/layout.js > POSES). */
function hobbies(c) {
  const l = c.loisirs;
  if (!l?.liste?.length) return '';
  // La page mannequinat n'est proposée que lorsqu'elle a quelque chose à montrer.
  const pret = (x) => x.lien !== 'mannequinat.html' || c.mannequinat?.photos?.length;
  return `
  <section id="loisirs" class="loisirs" data-scene="loisirs">
    <div class="loisirs-cadre">
    <h2>${esc(l.titre)}</h2>
    <span class="ballon" aria-hidden="true">${dessin('volleyball')}</span>
    <div class="coins">
      ${l.liste
        .map(
          (x, i) => `
      <article class="loisir" ${etape(`loisir-${i}`, cote(i))} data-pose="${esc(x.pose || '')}" data-survol>
        <h3>${t(x.nom)}</h3>
        ${x.texte ? `<p>${t(x.texte)}</p>` : ''}
        ${x.apport ? `<p class="loisir-apport">${t(x.apport)}</p>` : ''}
        ${pret(x) ? link(x.lien, x.lienTexte || 'En savoir plus') : ''}
      </article>`
        )
        .join('')}
    </div>
    </div>
  </section>`;
}

// 06 12 34 56 78 → tel:+33612345678, pour appeler aussi depuis l'étranger.
const lienTel = (n) => `tel:${n.replace(/[^\d+]/g, '').replace(/^0(?=\d{9}$)/, '+33')}`;

function contact(c) {
  const b = c.contact;
  const mail = isEmail(b.email) ? b.email.trim() : '';
  return `
  <section id="contact" class="contact" data-scene="contact">
    <h2>${esc(b.titre)}</h2>
    <div class="contact-bas">
      <div>
        <p>${t(b.phrase)}</p>
        ${mail ? `<a class="contact-mail" href="mailto:${esc(mail)}">${esc(mail)}</a>` : `<p>${t(b.email)}</p>`}
        ${
          b.telephone
            ? `<br><a class="contact-mail contact-tel" href="${lienTel(b.telephone)}">${esc(b.telephone)}</a>
        ${b.telephoneNote ? `<p class="contact-note">${t(b.telephoneNote)}</p>` : ''}`
            : ''
        }
      </div>
      <ul class="contact-liens">
        ${mail ? `<li><button class="lien" type="button" data-copier="${esc(mail)}"><span aria-live="polite">Copier l’adresse</span></button></li>` : ''}
        ${b.cvPdf ? `<li><a class="lien" href="./${esc(b.cvPdf)}" download>Télécharger le CV en PDF</a></li>` : ''}
        ${b.liens.map((x) => (isUrl(x.url) ? `<li>${link(x.url, x.libelle)}</li>` : `<li>${esc(x.libelle)} ${t(x.url)}</li>`)).join('')}
      </ul>
    </div>
  </section>`;
}

const footer = (c, up) =>
  `<footer class="site-pied"><span>© ${new Date().getFullYear()} ${t(c.identite.prenom)} ${t(c.identite.nom)}</span>${up}</footer>`;

// Sombre ou clair (public/debut.js) : le soleil s'affiche en mode sombre, la lune en mode clair.
const themeBouton =
  '<button class="theme-bouton" type="button" aria-label="Changer de mode"><svg class="pour-sombre" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M18.5 5.5l-1.4 1.4M6.9 17.1l-1.4 1.4"/></svg><svg class="pour-clair" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/></svg></button>';

/* ---------- Page principale ---------- */
/*
 * En-tête : une pastille centrée. En haut de page elle montre toutes les sections ; dès que l'on défile, elle se replie
 * sur la section lue, et se redéplie au survol, au clic ou au clavier (src/entete.js).
 */
export function cvPage(c) {
  const nav = [
    c.recherche && ['recherche', c.recherche.nav || c.recherche.titre],
    ['parcours', c.parcours.titre],
    c.distinction && ['distinction', c.distinction.nav],
    c.apropos?.liste?.length && ['apropos', c.apropos.nav],
    ['competences', c.competences.titre],
    c.ia?.titre && ['ia', c.ia.nav],
    c.projets && ['projets', c.projets.titre],
    c.loisirs?.liste?.length && ['loisirs', c.loisirs.titre],
  ].filter(Boolean);
  const ici = [['accueil', 'Accueil'], ...nav, ['contact', 'Contact']];
  return `
    <header class="site-tete">
      <div class="barre">
        ${contour}
        <button class="barre-ici" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Sections">
          <span class="ici-mots" aria-hidden="true">${ici.map(([k, v]) => `<span data-ici="${k}">${esc(v)}</span>`).join('')}</span>${chevron}
        </button>
        <nav class="site-nav" id="site-nav" aria-label="Sections">
          <ul><li class="glisseur" aria-hidden="true"></li>${nav.map(([href, label]) => `<li><a href="#${href}" data-section="${href}">${esc(label)}</a></li>`).join('')}</ul>
        </nav>
        <a class="barre-contact" href="#contact" data-section="contact">Contact</a>
        ${themeBouton}
      </div>
    </header>
    <main id="content">${[hero, search, career, award, about, skills, ai, projects, hobbies, contact].map((f) => f(c)).join('')}</main>
    ${footer(c, '<a href="#accueil">Haut de page</a>')}`;
}

/* ---------- Page mannequinat ---------- */
export function modelPage(c) {
  const m = c.mannequinat;
  const mail = isEmail(c.contact.email) ? c.contact.email.trim() : '';
  const photos = m.photos || [];
  return `
    <header class="site-tete">
      <div class="barre">
        ${contour}
        <a class="site-retour" href="./">Retour au CV</a>
        ${themeBouton}
      </div>
    </header>
    <main class="book">
      <h1>${t(m.titre)}</h1>
      <div class="book-texte">
        <p>${t(m.texte)}</p>
        ${mail ? `<a class="bouton" href="mailto:${esc(mail)}?subject=Mannequinat">M’écrire</a>` : ''}
      </div>
      ${
        photos.length
          ? `<ul class="book-photos">${photos.map((p, i) => `<li><img src="./${esc(p)}" alt="${esc(`${c.identite.prenom} ${c.identite.nom}, photo ${i + 1}`)}" ${i > 1 ? 'loading="lazy" ' : ''}/></li>`).join('')}</ul>`
          : `<img class="book-buste pour-sombre" src="./images/buste.webp" alt="" loading="lazy" /><img class="book-buste pour-clair" src="./images/buste-clair.webp" alt="" loading="lazy" />`
      }
    </main>
    ${footer(c, '<a href="./">Retour au CV</a>')}`;
}

/* ---------- Données structurées pour les moteurs de recherche (schema.org) ----------
 * Trois blocs reliés : le site, la page de profil, la personne. Le nom du site affiché par Google vient du premier. */
export function structuredData(c, jour) {
  const id = c.identite;
  const nom = `${id.prenom} ${id.nom}`;
  const url = c.reglages.adresse ? `${c.reglages.adresse}/` : '';
  const langue = c.reglages.langue || 'fr';
  const etudes = (c.parcours.formation?.liste || []).map((x) => ({ encours: /en cours/i.test(x.role), ecole: { '@type': 'EducationalOrganization', name: x.role.split(',')[0].trim() } }));
  const person = {
    '@type': 'Person',
    '@id': `${url}#personne`,
    name: nom,
    alternateName: `${id.nom} ${id.prenom}`,
    givenName: id.prenom,
    familyName: id.nom,
    jobTitle: id.poste || id.metier,
    description: c.reglages.description,
    ...(url && { url, image: { '@type': 'ImageObject', '@id': `${url}#image`, url: `${url}images/partage.jpg`, width: 1200, height: 630, caption: `${nom}, CV en ligne` } }),
    ...(isEmail(c.contact.email) && { email: `mailto:${c.contact.email.trim()}` }),
    ...(c.reglages.region && { homeLocation: { '@type': 'Place', name: `${c.reglages.region}, France` } }),
    sameAs: c.contact.liens.filter((x) => /linkedin|github/i.test(x.url) && isUrl(x.url)).map((x) => x.url.trim()),
    knowsAbout: c.competences.groupes.flatMap((g) => g.liste.map((x) => x.nom)).filter((x) => !/anglais|support/i.test(x)),
    worksFor: c.parcours.liste.filter((x) => /^depuis/i.test(x.dates)).map((x) => ({ '@type': 'Organization', name: x.lieu })),
    affiliation: etudes.filter((x) => x.encours).map((x) => x.ecole),
    alumniOf: etudes.filter((x) => !x.encours).map((x) => x.ecole),
    ...(c.distinction && { award: `${c.distinction.gauche} ${c.distinction.droite}, ${c.distinction.evenement}` }),
  };
  const profil = { '@type': 'ProfilePage', '@id': `${url}#page`, ...(url && { url }), name: c.reglages.titreOnglet, inLanguage: langue, ...(jour && { dateModified: jour }), mainEntity: { '@id': person['@id'] } };
  const site = { '@type': 'WebSite', '@id': `${url}#site`, url, name: nom, alternateName: [c.reglages.titreOnglet, url.replace(/^https:\/\/|\/$/g, '')], inLanguage: langue, publisher: { '@id': person['@id'] } };
  return { '@context': 'https://schema.org', '@graph': [...(url ? [{ ...profil, isPartOf: { '@id': site['@id'] } }, site] : [profil]), person] };
}
