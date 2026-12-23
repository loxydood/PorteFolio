import content from '../content.js';
import { BUSTE, FLUIDITE, LIGNES, MOBILE, TAILLE } from './layout.js';
import { hasWebGL, createScene } from './scene.js';
import { createIcons } from './icones.js';
import { setupScroll } from './scroll.js';
import { createFond } from './fond.js';
import { setupEntete } from './entete.js';

// Tests en développement : ?test=reduit (mouvement réduit) ou ?test=sans3d (WebGL indisponible).
const TEST = import.meta.env.DEV ? new URLSearchParams(location.search).get('test') : null;

const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const loader = $('loader');

/* ---------- Préférences et souris ---------- */
const mqReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const mqMobile = window.matchMedia(MOBILE);
const reduced = () => TEST === 'reduit' || mqReduced.matches;
const applyReduced = () => root.classList.toggle('mouvement-reduit', reduced());
applyReduced();
mqReduced.addEventListener('change', applyReduced);

let mouse = null; // nx, ny : -1..1, y vers le haut
if (window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener(
    'pointermove',
    (e) => (mouse = { nx: (e.clientX / window.innerWidth) * 2 - 1, ny: 1 - (e.clientY / window.innerHeight) * 2 }),
    { passive: true }
  );
  root.addEventListener('pointerleave', () => (mouse = null));
}

/* ---------- Copier l'adresse e-mail ---------- */
document.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-copier]');
  if (!btn) return;
  const label = btn.firstElementChild;
  try {
    await navigator.clipboard.writeText(btn.dataset.copier);
    label.textContent = 'Adresse copiée';
  } catch {
    label.textContent = 'Copie impossible, sélectionnez l’adresse';
  }
  setTimeout(() => (label.textContent = 'Copier l’adresse'), 2200);
});

/* ---------- Chargement ---------- */
let shownPct = 0;
function setProgress(p) {
  const v = Math.round(Math.max(0, Math.min(1, p)) * 100);
  if (v < shownPct) return;
  shownPct = v;
  $('loader-pct').textContent = v;
}

/* ---------- Apparition des blocs : ils montent légèrement en entrant à l'écran ---------- */
if (!reduced() && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (list) => list.forEach((e) => e.isIntersecting && (e.target.classList.add('est-vu'), io.unobserve(e.target))),
    { rootMargin: '0px 0px -12% 0px' }
  );
  for (const el of document.querySelectorAll('.section h2, .etape, .conditions, .equipe-texte')) {
    el.classList.add('a-voir');
    io.observe(el);
  }
}

/* ---------- Mise en scène ---------- */
const entete = setupEntete();
const { cible, measure } = setupScroll({ reduced, surSection: entete.section });
const icons = createIcons(content, { back: $('jetons-derriere'), front: $('jetons-devant') });
const fond = createFond($('fond'));
let scene = null;
const clair = () => (root.dataset.theme === 'clair' ? 1 : 0); // mode choisi par public/debut.js

const pose = { x: cible.x, y: cible.y, corps: cible.corps, tete: 0, tangage: 0, zoom: 1, roulis: 0, icones: cible.icones, teinte: 0, clair: clair(), spin: 0, flash: 0, trace: 0, cx: 0, cy: 0, s: 1 };
const EASED = ['x', 'y', 'corps', 'tete', 'tangage', 'zoom', 'roulis', 'icones', 'teinte', 'spin'];
let opening = null; // ouverture : les lignes dessinent le buste de bas en haut
let ready = false;
let vw = 0;
let vh = 0;
let clock = 0;
let last = performance.now();
let lastSig = '';
let present = 1;
const calques = ['scene', 'jetons-derriere', 'jetons-devant'].map($);
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/*
 * Fluidité : si les images durent trop longtemps, le buste est dessiné un peu moins fin, palier par palier.
 * Si même le dernier palier n'y change rien (écran à 30 images/s, par exemple), on revient au dessin le plus fin.
 */
const rythme = { duree: 16, palier: 0, depart: 0, prochain: 0, fini: false };
function surveiller(now, ms) {
  if (rythme.fini || !scene || ms > 200) return;
  rythme.duree += (Math.min(ms, 40) - rythme.duree) * 0.03; // un à-coup isolé ne compte presque pas
  if (now < rythme.prochain) return;
  const dernier = FLUIDITE.paliers.length - 1;
  if (rythme.palier === dernier) {
    if (rythme.duree > rythme.depart * 0.85) scene.resize(vw, vh, FLUIDITE.paliers[(rythme.palier = 0)]);
    rythme.fini = true;
  } else if (rythme.duree > FLUIDITE.seuil) {
    if (!rythme.palier) rythme.depart = rythme.duree;
    scene.resize(vw, vh, FLUIDITE.paliers[++rythme.palier]);
    rythme.prochain = now + 1800;
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!ready) return;
  const ms = now - last;
  const dt = Math.min(0.1, ms / 1000);
  last = now;
  const motion = !reduced();
  if (motion) {
    clock += dt;
    surveiller(now, ms);
  }

  // La barre d'adresse mobile change la hauteur : on ne redimensionne que si l'écart est réel.
  const nw = window.innerWidth;
  const nh = window.innerHeight;
  if (nw !== vw || Math.abs(nh - vh) > (nw < 768 ? 120 : 0)) {
    vw = nw;
    vh = nh;
    scene?.resize(vw, vh);
    lastSig = '';
  }

  // Vers la cible, en douceur. La tête suit la souris.
  const k = motion ? 1 - Math.exp(-dt * BUSTE.souplesse) : 1;
  const look = motion && mouse && !mqMobile.matches ? mouse : null;
  for (const p of EASED) {
    let to = cible[p];
    if (look && p === 'tete') to += Math.max(-1, Math.min(1, look.nx - pose.x)) * BUSTE.regard.lacet;
    if (look && p === 'tangage') to -= look.ny * BUSTE.regard.tangage;
    pose[p] += (to - pose[p]) * k;
  }

  // Le flash part d'un coup et s'éteint doucement.
  if (cible.flash) (pose.flash = cible.flash), (cible.flash = 0);
  pose.flash = pose.flash < 0.004 ? 0 : pose.flash * Math.exp(-dt * 3.2);

  pose.clair += (clair() - pose.clair) * (motion ? 1 - Math.exp(-dt * 7) : 1);

  const size = TAILLE[mqMobile.matches ? 'mobile' : 'ordinateur'];
  const ratio = scene?.ratio || 0.766;
  pose.s = Math.min(size.hauteur * vh, (size.largeur * vw) / ratio) * pose.zoom;
  pose.cx = (0.5 + pose.x / 2) * vw;
  pose.cy = (0.5 - pose.y / 2) * vh;
  // Écran étroit et haut : le buste reste posé sur le bas de l'écran.
  if (!mqMobile.matches) pose.cy = Math.max(pose.cy, vh * 1.01 - pose.s / 2);

  pose.trace = 1;
  if (opening) {
    const t = (now - opening) / 1000;
    pose.trace = ease(t / 2.2);
    if (t > 2.4) opening = null;
  }

  icons.update({ pose, mode: root.classList.contains('est-pret') ? cible.mode : '', titre: cible.titre, actif: cible.actif, spin: pose.spin, clock, dt, vw, small: mqMobile.matches, mouse: look, motion });

  fond.update({ pose, clock, page: cible.page, vw, vh, motion });

  // Mobile : le buste s'efface derrière les longs textes. Invisible, il n'est plus dessiné du tout.
  if (cible.present !== present) {
    present = cible.present;
    for (const el of calques) {
      el.style.opacity = present < 1 ? present.toFixed(3) : '';
      el.style.display = present < 0.004 ? 'none' : '';
    }
  }
  if (present < 0.004) return;

  // Mouvement réduit : on ne redessine que si l'image change.
  if (!motion) {
    const sig = [pose.cx, pose.cy, pose.s, pose.corps, pose.teinte, pose.clair, vw, vh].map((v) => v.toFixed(3)).join() + icons.empreinte;
    if (sig === lastSig) return;
    lastSig = sig;
  }
  scene?.render(pose, clock, look, motion, cible.scroll);
}

function open() {
  setProgress(1);
  ready = true;
  last = performance.now();
  rythme.prochain = last + 3000; // l'ouverture ne compte pas
  if (scene && !reduced()) opening = last + 250;
  root.classList.remove('en-chargement');
  loader.classList.add('est-fini');
  setTimeout(() => root.classList.add('est-pret'), scene && !reduced() ? 900 : 0);
  setTimeout(() => loader.remove(), 1200);
  measure();
}

function withoutWebGL() {
  root.classList.add('sans-3d');
  $('scene').remove();
  scene = null;
  open();
}

/*
 * L'appareil peut reprendre la carte graphique à tout moment (veille, mémoire, autre onglet gourmand).
 * La page n'est jamais rechargée : le buste revient sur place. S'il tarde, son image fixe prend le relais en attendant.
 */
function surveillerToile(toile) {
  let attente = 0;
  const image = (oui) => {
    root.classList.toggle('sans-3d', oui);
    icons.toileActive(!oui);
    lastSig = '';
  };
  const replier = () => (document.hidden ? (attente = setTimeout(replier, 2000)) : image(true));
  toile.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // autorise le navigateur à rendre la main
    toile.style.visibility = 'hidden';
    clearTimeout(attente);
    attente = setTimeout(replier, 2500);
  });
  toile.addEventListener('webglcontextrestored', () => {
    clearTimeout(attente);
    toile.style.visibility = '';
    image(false);
    scene.resize(vw, vh);
    rythme.prochain = performance.now() + 3000;
  });
}

async function init() {
  requestAnimationFrame(frame);
  if (!hasWebGL() || TEST === 'sans3d') return withoutWebGL();
  try {
    const d = content.distinction;
    scene = createScene($('scene'), { lines: LIGNES, metal: d?.metal, metalClair: d?.metalClair, accent: content.reglages.accent, accentClair: content.reglages.accentClair, leger: mqMobile.matches });
  } catch (err) {
    console.warn('[cv] WebGL indisponible :', err);
    return withoutWebGL();
  }
  surveillerToile($('scene'));
  scene.setOrientation(content.modele.orientation, content.modele.inclinaison);

  let steps = 0;
  icons.peindre(scene.sprites).then(() => (lastSig = ''));
  await scene.loadModel(`${import.meta.env.BASE_URL}${content.modele.fichier.replace(/^\//, '')}`, (loaded, total) =>
    setProgress(total > 0 ? (loaded / total) * 0.98 : Math.min(0.95, (steps += 0.02)))
  );
  open();
}

init();

if (import.meta.env.DEV) window.__cv = { cible, pose, rythme, get scene() { return scene; } }; // inspection en développement uniquement
