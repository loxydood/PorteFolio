/*
 * En-tête : une pastille centrée qui change de forme.
 *  - en haut de page : toutes les sections ;
 *  - pendant le défilement : elle se replie sur le nom de la section lue, qui roule quand on en change ;
 *  - au survol, au clavier ou au toucher : elle se redéplie.
 * Une plaque glisse sous le lien visé. Le contour se trace à mesure que la page est lue (scroll.js).
 * Sans JavaScript, toutes les sections restent visibles.
 */
const LARGE = '(min-width: 1100px)';

export function setupEntete() {
  const tete = document.querySelector('.site-tete');
  const barre = tete.querySelector('.barre');
  const ici = tete.querySelector('.barre-ici');
  const nav = tete.querySelector('.site-nav');
  const liste = nav.querySelector('ul');
  const glisseur = nav.querySelector('.glisseur');
  const mots = [...ici.querySelectorAll('[data-ici]')];
  const liens = [...barre.querySelectorAll('a[data-section]')];
  const large = window.matchMedia(LARGE);
  let survole = false;
  let ouvert = false; // demandé au clic ou au toucher
  let depuis = 0; // place dans la page à ce moment-là
  let deplie = null;

  const poser = (a) => {
    glisseur.classList.toggle('est-vu', !!a);
    if (!a) return;
    glisseur.style.setProperty('--x', `${a.offsetLeft}px`);
    glisseur.style.setProperty('--y', `${a.offsetTop}px`);
    glisseur.style.setProperty('--w', `${a.offsetWidth}px`);
    glisseur.style.setProperty('--h', `${a.offsetHeight}px`);
  };
  const courant = () => liste.querySelector('[aria-current]');

  function etat() {
    const oui = ouvert || (large.matches && (survole || window.scrollY < window.innerHeight * 0.4 || nav.contains(document.activeElement)));
    if (oui === deplie) return;
    deplie = oui;
    tete.classList.toggle('est-deplie', oui);
    ici.setAttribute('aria-expanded', String(oui));
    nav.inert = !oui;
  }
  const fermer = () => {
    ouvert = false;
    etat();
  };

  function mesurer() {
    nav.style.setProperty('--nav-l', `${liste.scrollWidth}px`);
    nav.style.setProperty('--nav-h', `${liste.scrollHeight}px`);
    poser(courant());
  }

  function section(id) {
    liens.forEach((a) => (a.dataset.section === id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    const i = Math.max(0, mots.findIndex((m) => m.dataset.ici === id));
    mots.forEach((m, k) => m.style.setProperty('--d', k - i));
    ici.style.setProperty('--ici', `${Math.ceil(mots[i].offsetWidth)}px`);
    poser(courant());
  }

  ici.addEventListener('click', () => {
    ouvert = !ouvert;
    depuis = window.scrollY;
    etat();
  });
  barre.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && ((survole = true), etat()));
  barre.addEventListener('pointerleave', () => {
    survole = false;
    if (large.matches) ouvert = false;
    etat();
  });
  barre.addEventListener('focusin', etat);
  barre.addEventListener('focusout', () => setTimeout(etat));
  liste.addEventListener('pointerover', (e) => poser(e.target.closest('a') || courant()));
  liste.addEventListener('pointerleave', () => poser(courant()));
  barre.addEventListener('click', (e) => {
    if (!e.target.closest('a')) return;
    fermer();
    if (e.detail) e.target.closest('a').blur(); // clic, pas clavier : la barre peut se replier
  });
  document.addEventListener('pointerdown', (e) => ouvert && !barre.contains(e.target) && fermer());
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !ouvert) return;
    fermer();
    ici.focus();
  });
  // Reprendre sa lecture referme le menu.
  window.addEventListener('scroll', () => (ouvert && Math.abs(window.scrollY - depuis) > 80 ? fermer() : etat()), { passive: true });
  large.addEventListener('change', () => {
    ouvert = false;
    mesurer();
    etat();
  });
  document.fonts?.ready.then(() => {
    mesurer();
    section(liens.find((a) => a.hasAttribute('aria-current'))?.dataset.section || 'accueil');
  });
  mesurer();
  etat();
  return { section };
}
