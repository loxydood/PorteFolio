/*
 * Défilement → intentions : où doit être le buste, comment il se tient, quelles icônes sont en avant,
 * et où en est chaque scène de la page (carte, qualités, infrastructure, fil des projets…).
 * Le buste n'est pas dessiné ici : main.js lit « cible » à chaque image et l'y amène en douceur.
 */
import { BUSTE, MOBILE, PLACE_PLANS, PLANS, POSES, SCENES } from './layout.js';

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const x = clamp01(v);
  return x * x * (3 - 2 * x);
};

/*
 * Les mots de « À propos » bougent comme ce qu'ils disent.
 * p : avancement 0..1   i, n : rang de la lettre et nombre de lettres   rend x, y (en em), r (degrés), o (opacité), f (remplissage)
 */
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const GESTES = {
  // Chaque lettre attend son tour.
  patient: (p, i, n) => {
    const q = smooth(p * (n + 0.6) - i);
    return { o: q, x: (1 - q) * 0.3 };
  },
  // Une mer agitée qui s'aplanit.
  calme: (p, i) => {
    const a = Math.pow(1 - p, 1.4);
    return { y: Math.sin(i * 1.35 + p * 15) * a * 0.42, r: Math.cos(i * 1.35 + p * 15) * a * 16 };
  },
  // Les lettres cherchent, puis trouvent.
  curieux: (p, i, n) => {
    const trouve = p * (n + 1) > i + 1;
    return { lettre: trouve ? '' : ALPHABET[(Math.floor(p * 60) * 5 + i * 7) % 26], o: trouve ? 1 : 0.38 };
  },
  // L'énergie monte.
  passionne: (p, i, n) => ({ f: clamp01(p * 1.5 - 0.42 * Math.abs(Math.sin(i * 2.1 + p * 4)) * (1 - p) - 0.08) }),
  // Tout était de travers ; chaque lettre se met d'équerre, d'un coup.
  rigoureux: (p, i, n) => (p * (n + 1) > i + 1 ? {} : { y: [0.2, -0.16, 0.1, -0.22][i % 4], r: [-13, 9, 17, -8][(i * 3) % 4], o: 0.5 }),
  // Deux moitiés qui se rejoignent.
  equipier: (p, i, n) => {
    const q = smooth(p * 1.15);
    return { x: (i < n / 2 ? -1 : 1) * (1 - q) * 1.7, o: 0.25 + 0.75 * q };
  },
};

export function setupScroll({ reduced, surSection }) {
  const mqMobile = window.matchMedia(MOBILE);
  const sections = [...document.querySelectorAll('[data-scene]')];
  const groups = [...document.querySelectorAll('[data-groupe]')];
  const steps = [...document.querySelectorAll('[data-etape]')];
  const words = [...document.querySelectorAll('.mot')];
  const story = document.querySelector('.recit');
  const skillsEl = document.querySelector('.competences');
  const contour = document.querySelector('.barre-contour rect');
  const TURN = 360 * BUSTE.tours;
  const roue = document.querySelector('.groupes');
  const mots = document.querySelector('.ia-mots');
  const chiffres = [...document.querySelectorAll('.compteur span')];
  const carte = document.querySelector('.carte');
  const villes = [...document.querySelectorAll('.ville')];
  const qualites = [...document.querySelectorAll('.qualite')].map((el) => ({ el, geste: GESTES[el.dataset.geste], lettres: [...el.querySelectorAll('[data-l]')], vu: -1, pas: '' }));
  const equipe = document.querySelector('.equipe');
  const couches = [...document.querySelectorAll('[data-couche]')];
  const cours = document.querySelector('.cours');
  const piste = document.querySelector('.fil-piste');
  const noeuds = [...document.querySelectorAll('.fil .noeud')];
  const brins = [...document.querySelectorAll('.fil-trace path')];
  const ballon = document.querySelector('.ballon');
  // Mobile : les longs textes passent là où se tient le buste. Il s'efface pendant qu'on les lit, puis revient.
  const lectures = [...document.querySelectorAll('.colonne, .carte, .parcours-cadre, .equipe, .cours-cadre, .loisirs-cadre')];
  const VITESSE_FIL = 1.6; // le fil des projets avance plus vite que le défilement

  const cible = { x: 0, y: 0, corps: 0, tete: 0, tangage: 0, zoom: 1, roulis: 0, icones: 0.6, mode: 'vedettes', actif: '', teinte: 0, spin: 0, scroll: 0, page: 0, flash: 0, present: 1 };

  // Tout est mesuré une fois, puis relu : interroger la page pendant le défilement forcerait une mise en page à chaque image.
  let metrics = [];
  let marches = [];
  let passages = [];
  let recit = null;
  let fin = 1;
  let trace = '';
  let vh = window.innerHeight;
  let vw = window.innerWidth;
  let current = '';
  let group = -1;
  let read = -1;
  let glisse = 0; // distance que le fil des projets parcourt
  let fil = null; // points du fil : position dans la piste, part de la longueur
  let carteVue = false;
  let annee = '';
  let survol = ''; // loisir sous la souris
  let pose = ''; // loisir joué par le buste

  /* Le fil : trois brins qui passent par chaque étape, s'écartent entre deux, et se touchent sur le point. */
  function tendre() {
    const r0 = piste.getBoundingClientRect();
    const pts = noeuds.map((el) => {
      const r = el.getBoundingClientRect();
      const point = getComputedStyle(el, '::before'); // le point peut être décalé du texte
      return [r.left - r0.left + parseFloat(point.left) + 5, r.top - r0.top + parseFloat(point.top) + 5];
    });
    const debout = !glisse;
    const debut = debout ? [pts[0][0], 0] : [0, pts[0][1] + 60];
    const bout = debout ? [pts.at(-1)[0], r0.height] : [r0.width, pts.at(-1)[1] - 40];
    const L = [debut, ...pts, bout];
    const chemin = (ecart) =>
      L.map(([x, y], i) => {
        if (!i) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
        const [a, b] = L[i - 1];
        const e = (i % 2 ? 1 : -1) * ecart;
        const m = debout ? (y - b) * 0.45 : (x - a) * 0.45;
        const c = debout ? [a + e, b + m, x + e, y - m] : [a + m, b + e, x - m, y + e];
        return `C${[...c, x, y].map((v) => v.toFixed(1)).join(' ')}`;
      }).join('');
    const large = debout ? 9 : 18;
    [0, 0, large, -large].forEach((e, k) => brins[k]?.setAttribute('d', chemin(e)));
    // Correspondance entre la place dans la page et la longueur du fil.
    const p = brins[1];
    const l = p.getTotalLength();
    const table = Array.from({ length: 121 }, (_, i) => {
      const q = p.getPointAtLength((l * i) / 120);
      return debout ? q.y : q.x;
    });
    fil = { debout, table, pts, lu: -1, top: r0.top + window.scrollY };
  }
  const part = (v) => {
    let i = 0;
    while (i < 120 && fil.table[i + 1] < v) i++;
    return clamp01((i + clamp01((v - fil.table[i]) / Math.max(1, fil.table[Math.min(120, i + 1)] - fil.table[i]))) / 120);
  };

  function measure() {
    vh = window.innerHeight;
    vw = document.documentElement.clientWidth;
    const set = SCENES[mqMobile.matches ? 'mobile' : 'ordinateur'];
    let tours = 0;
    // Projets de cours : épinglés sur ordinateur, le fil avance à l'horizontale ; sinon il descend le long de la page.
    if (cours) {
      const pin = !mqMobile.matches && !reduced();
      cours.classList.toggle('est-epingle', pin);
      piste.style.transform = '';
      glisse = pin ? Math.max(0, piste.offsetWidth - vw) : 0;
      cours.style.height = pin ? `calc(150svh + ${glisse / VITESSE_FIL}px)` : ''; // un temps d'arrêt au début et à la fin
      tendre();
    }
    const place = (el) => {
      const r = el.getBoundingClientRect();
      return { top: r.top + window.scrollY, height: r.height };
    };
    marches = steps.map((el) => ({ etape: el.dataset.etape, cote: el.dataset.cote, annee: el.dataset.annee, pose: el.dataset.pose, geste: el.dataset.geste, scene: el.closest('[data-scene]').dataset.scene, ...place(el) }));
    qualites.forEach((q) => Object.assign(q, { vu: -1, pas: '' }));
    recit = story && place(story);
    passages = mqMobile.matches ? lectures.map(place) : [];
    fin = Math.max(1, document.documentElement.scrollHeight - vh);
    metrics = sections.map((el) => {
      const id = el.dataset.scene;
      const cfg = { teinte: 0, zoom: 1, roulis: 0, ...set[id] };
      // Après un tour complet (À propos, puis Compétences), les angles suivants gardent ce tour :
      // le buste ne repart pas en arrière.
      cfg.corps -= tours;
      if (id === 'qualites') tours += 360;
      if (id === 'competences') tours += TURN;
      return { el, id, nav: el.dataset.nav || id, ...place(el), cfg };
    });
    update();
  }

  const section = (id) => metrics.find((m) => m.id === id);
  const visible = (m, sy) => m && sy > m.top - vh && sy < m.top + m.height;
  const avance = (m, sy) => clamp01((sy - m.top) / Math.max(1, m.height - vh)); // part d'une section épinglée déjà défilée

  /* Carte : le contour se trace, puis les trajets partent un par un. */
  function dessinerCarte(sy, still) {
    const m = section('carte');
    const vue = !!m && visible(m, sy);
    if (carte && vue !== carteVue) carte.classList.toggle('est-vue', (carteVue = vue));
    if (!carte || !(still || vue)) return;
    const p = still ? 1 : clamp01((sy - m.top + vh * 0.45) / (m.height - vh * 0.75));
    carte.style.setProperty('--p', smooth(p * 2.6).toFixed(4));
    villes.forEach((v) => v.classList.toggle('est-atteinte', p > Number(v.dataset.seuil)));
    carte.classList.toggle('est-finie', p > 0.9);
  }

  // À propos : où l'on en est, en nombre de qualités (négatif : la section arrive).
  const rangQualite = (sy) => {
    const m = section('qualites');
    return m && qualites.length ? ((sy - m.top) / Math.max(1, m.height - vh)) * qualites.length : -9;
  };

  function animerMots(sy, still) {
    const P = rangQualite(sy);
    if (!still && (P < -2 || P > qualites.length + 2)) return;
    const dernier = qualites.length - 1;
    qualites.forEach((q, i) => {
      if (!still) {
        // Le mot sort de derrière le buste, puis y retourne quand le buste traverse l'écran.
        const entree = i ? 1 - smooth((P - i) / 0.2) : 0;
        const sortie = i < dernier ? smooth((P - i - 0.8) / 0.17) : 0;
        const e = Math.max(entree, sortie);
        const pas = `${((q.el.dataset.cote === 'g' ? 1 : -1) * e).toFixed(3)} ${(1 - e).toFixed(3)}`;
        if (pas !== q.pas) {
          q.pas = pas;
          const [x, o] = pas.split(' ');
          q.el.style.setProperty('--x', x);
          q.el.style.setProperty('--o', o);
        }
        if (e >= 1) return;
      }
      const p = still ? 1 : Math.round(clamp01(i ? (P - i - 0.05) / 0.5 : (P + 0.35) / 0.7) * 400) / 400;
      if (!q.geste || p === q.vu) return;
      q.vu = p;
      const n = q.lettres.length;
      q.lettres.forEach((el, i) => {
        const g = p >= 1 ? {} : q.geste(p, i, n);
        el.style.transform = g.x || g.y || g.r ? `translate(${(g.x || 0).toFixed(3)}em, ${(g.y || 0).toFixed(3)}em) rotate(${(g.r || 0).toFixed(1)}deg)` : '';
        el.style.opacity = g.o === undefined ? '' : g.o.toFixed(2);
        if (g.f !== undefined || q.el.dataset.geste === 'passionne') el.style.setProperty('--f', `${((g.f ?? 1) * 100).toFixed(1)}%`);
        const l = g.lettre || el.dataset.l;
        el.classList.toggle('cherche', !!g.lettre);
        if (el.textContent !== l) el.textContent = l;
      });
    });
  }

  /* Infrastructure : chaque couche arrive à son tour, puis tout se resserre. */
  function assembler(sy, still) {
    const m = section('equipe');
    if (!equipe || !(still || visible(m, sy))) return;
    const p = still ? 1 : clamp01((sy - m.top + vh * 0.35) / (m.height - vh * 0.75));
    const n = couches.length;
    couches.forEach((el, i) => {
      const q = smooth((p * (n + 1.4) - i * 0.95) / 1.1);
      el.style.setProperty('--q', q.toFixed(3));
      el.classList.toggle('est-posee', q > 0.75);
    });
    equipe.style.setProperty('--serre', smooth((p - 0.78) / 0.2).toFixed(3));
  }

  function filer(sy, still) {
    const m = section('cours');
    if (!cours || !fil || !(still || visible(m, sy))) return;
    let bord;
    if (fil.debout) bord = still ? Infinity : sy + vh * 0.62 - fil.top;
    else {
      const lu = sy - m.top;
      const x = Math.min(glisse, Math.max(0, (lu - vh * 0.35) * VITESSE_FIL));
      piste.style.transform = `translate3d(${-x.toFixed(1)}px, 0, 0)`;
      bord = x + vw * (0.02 + 0.32 * clamp01((lu + vh * 0.3) / (vh * 0.65)) + 0.28 * clamp01(x / Math.max(1, glisse)));
    }
    const f = bord === Infinity ? 1 : part(bord);
    if (Math.abs(f - fil.lu) < 0.0005) return;
    fil.lu = f;
    for (let k = 1; k < brins.length; k++) brins[k].style.strokeDashoffset = (1 - f).toFixed(4);
    noeuds.forEach((el, i) => el.classList.toggle('est-atteint', fil.pts[i][fil.debout ? 1 : 0] <= bord + 2));
  }

  function update() {
    if (!metrics.length) return;
    const sy = window.scrollY;
    const still = reduced();
    cible.scroll = still ? 0 : sy / vh;
    cible.page = clamp01(sy / fin);
    // Part visible du buste : il s'efface quand un texte monte à la hauteur du visage, et revient quand le texte est passé.
    let couvert = 0;
    for (const { top, height } of passages) couvert = Math.max(couvert, smooth((sy + vh * 0.5 - top) / (vh * 0.24)) * (1 - smooth((sy + vh * 0.46 - top - height) / (vh * 0.3))));
    cible.present = 1 - couvert;
    // Part de la page déjà lue : le contour de l'en-tête se trace d'autant.
    const reste = (1 - cible.page).toFixed(3);
    if (contour && reste !== trace) contour.style.strokeDashoffset = trace = reste;

    // Avancement dans les compétences (section épinglée).
    const sk = section('competences');
    const p = sk ? avance(sk, sy) : 0;
    const inSkills = sk && sy > sk.top - vh * 0.35 && sy < sk.top + sk.height - vh * 0.75;

    // Section au centre de l'écran, et passage progressif vers la suivante.
    let i = 0;
    for (let k = 0; k < metrics.length; k++) if (metrics[k].top <= sy + vh * 0.55) i = k;
    const but = { ...metrics[0].cfg };
    const poids = metrics.map((_, k) => (still ? +(k === i) : +!k)); // part de chaque section dans la pose
    if (still) Object.assign(but, metrics[i].cfg);
    else
      for (let k = 1; k < metrics.length; k++) {
        const e = smooth((sy + vh * 0.92 - metrics[k].top) / (vh * 0.78));
        if (e <= 0) break;
        for (let q = 0; q < k; q++) poids[q] *= 1 - e;
        poids[k] = e;
        // La couleur de la médaille monte et redescend avec la section, sans attendre la moitié de l'écran.
        for (const key of Object.keys(but)) but[key] += (metrics[k].cfg[key] - but[key]) * e;
        // Le tour complet s'ajoute pendant la section, avant de viser la pose suivante.
        if (metrics[k].id === 'competences') but.corps -= TURN * p;
      }
    Object.assign(cible, but);
    cible.spin = still ? 0 : -p * Math.PI * 1.5;

    if (metrics[i].id !== current) {
      current = metrics[i].id;
      surSection?.(metrics[i].nav);
    }

    // Catégorie de compétences active.
    const g = inSkills ? Math.min(groups.length - 1, Math.floor(p * groups.length * 0.9999)) : -1;
    if (g !== group) {
      group = g;
      const lit = g >= 0 ? g : p > 0.5 ? groups.length - 1 : 0;
      groups.forEach((el, k) => el.classList.toggle('est-actif', k === lit));
      roue?.style.setProperty('--a', lit);
    }

    // Étape active : celle qui passe à mi-écran. D'une étape à l'autre, le buste pivote un peu.
    let marche = null;
    if (!inSkills) for (const m of marches) if (m.scene !== 'qualites' && m.top - sy < vh * 0.62 && m.top + m.height - sy > vh * 0.3) marche = m;
    // Loisirs sur un seul écran : celui que l'on survole, sinon chacun son tour pendant le défilement.
    const ml = section('loisirs');
    if (ml && current === 'loisirs' && !mqMobile.matches) {
      const liste = marches.filter((m) => m.scene === 'loisirs');
      marche = liste.find((m) => m.etape === survol) || liste[Math.min(liste.length - 1, Math.floor(clamp01((sy - ml.top + vh * 0.25) / Math.max(1, ml.height - vh * 0.75)) * liste.length))];
    }
    // À propos : un plan par qualité. Le buste part un peu avant le mot suivant, pour lui laisser la place.
    const rang = rangQualite(sy);
    if (rang > -0.45 && rang < qualites.length + 0.45) marche = marches.find((m) => m.etape === `qualite-${Math.min(qualites.length - 1, Math.max(0, Math.floor(rang + 0.14)))}`);
    const step = marche?.etape || '';
    if (marche && !still) {
      const m = section(marche.scene);
      const w = poids[metrics.indexOf(m)];
      const joue = POSES[marche.pose];
      if (joue) for (const k of ['corps', 'tete', 'tangage']) cible[k] += joue[k] * w;
      else if (marche.scene === 'qualites') {
        const plan = PLANS[marche.geste] || {};
        const mobile = mqMobile.matches;
        for (const k of ['corps', 'tete', 'tangage', 'roulis']) cible[k] += (plan[k] || 0) * w;
        cible.zoom += ((plan.zoom || 1) - 1) * (mobile ? 0.5 : 1) * w;
        cible.x += (marche.cote === 'g' ? 1 : -1) * PLACE_PLANS[mobile ? 'mobile' : 'ordinateur'] * w;
      } else if (!marche.cote && Number(step.split('-')[1] || 0) % 2) cible.corps += BUSTE.pas * w;
    }
    // Mouvement réduit : pas de plans, le buste se range à droite et laisse la place aux mots.
    if (still && !mqMobile.matches && qualites.length) {
      const w = poids[metrics.indexOf(section('qualites'))];
      cible.x += PLACE_PLANS.ordinateur * w;
      cible.corps -= 28 * w;
    }
    if ((marche?.pose || '') !== pose) {
      pose = marche?.pose || '';
      if (POSES[pose]?.flash && !still) cible.flash = 1; // main.js le consomme et le laisse s'éteindre
      steps.forEach((el) => el.dataset.pose !== undefined && el.classList.toggle('est-joue', el.dataset.pose === pose && !!pose));
      ballon?.classList.toggle('vole', pose === 'ballon' && !still);
    }
    // L'année suit la dernière étape atteinte, même après un saut dans la page.
    let an = '';
    for (const m of marches) if (m.annee && m.top - sy < vh * 0.62) an = m.annee;
    if (an && an !== annee) {
      annee = an;
      chiffres.forEach((el, k) => el.style.setProperty('--c', annee[k]));
    }

    dessinerCarte(sy, still);
    animerMots(sy, still);
    assembler(sy, still);
    filer(sy, still);

    // Intelligence artificielle : les deux grands mots glissent en sens contraire, sans arrêt.
    const mia = section('ia');
    if (!still && mots && visible(mia, sy)) mots.style.setProperty('--p', clamp01((sy + vh - mia.top) / (mia.height + vh)).toFixed(4));

    cible.actif = inSkills ? `comp-${g}` : step || (current === 'ia' ? 'ia' : '');
    cible.mode = inSkills ? 'orbite' : current === 'accueil' || current === 'contact' ? 'vedettes' : '';
    cible.titre = current === 'contact';

    // Lecture mot à mot.
    if (recit && words.length) {
      const n = still ? words.length : Math.round(clamp01((vh * 0.82 - recit.top + sy) / (recit.height + vh * 0.22)) * words.length);
      if (n !== read) {
        read = n;
        words.forEach((w, k) => w.classList.toggle('est-lu', k < n));
      }
    }
  }

  // Clic sur une catégorie : on défile jusqu'à elle.
  skillsEl?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-aller]');
    const sk = section('competences');
    if (!b || !sk) return;
    const y = sk.top + ((Number(b.dataset.aller) + 0.5) / groups.length) * (sk.height - vh);
    window.scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' });
  });

  document.addEventListener('pointerover', (e) => {
    const id = e.target.closest?.('[data-survol]')?.dataset.etape || '';
    if (id !== survol) (survol = id), current === 'loisirs' && update();
  });

  let ticking = false;
  window.addEventListener(
    'scroll',
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    },
    { passive: true }
  );
  // La barre d'adresse mobile change la hauteur en plein défilement : seule la largeur, ou un vrai écart, relance la mesure.
  let rt;
  window.addEventListener('resize', () => {
    if (document.documentElement.clientWidth === vw && Math.abs(window.innerHeight - vh) < (mqMobile.matches ? 160 : 1)) return;
    clearTimeout(rt);
    rt = setTimeout(measure, 120);
  });
  mqMobile.addEventListener('change', measure);
  // Une police arrive, un texte change : la page change de hauteur, on mesure à nouveau.
  let hauteur = 0;
  if ('ResizeObserver' in window)
    new ResizeObserver(([e]) => {
      const h = Math.round(e.contentRect.height);
      if (h !== hauteur) (hauteur = h), measure();
    }).observe(document.body);
  document.fonts?.ready.then(measure);
  window.addEventListener('load', measure);
  measure();
  return { cible, measure };
}
