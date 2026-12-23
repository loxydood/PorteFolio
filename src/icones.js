/*
 * Icônes flottantes.
 *
 * Chaque icône tourne lentement autour du buste. Selon sa profondeur, elle passe derrière lui ou devant.
 * Tant qu'elle flotte, elle est peinte dans la toile du buste (sprites.js) ; mise en avant, elle devient
 * un élément de page, avec sa pastille et son nom. Sans 3D, toutes sont des éléments de page.
 * Quand un groupe devient actif (catégorie de compétences, étape du parcours, projet),
 * ses icônes viennent se ranger devant, plus grandes, avec leur nom.
 */
import { ICONES } from './layout.js';

const FILES = import.meta.glob('./icones/*.svg', { query: '?raw', import: 'default', eager: true });

function drawing(name, label) {
  const raw = FILES[`./icones/${name}.svg`];
  if (!raw) return `<span class="jeton-lettres">${label.replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase()}</span>`;
  const svg = raw.slice(raw.indexOf('<svg')).replace(/<title>.*?<\/title>/s, '');
  const stroked = svg.includes('stroke="currentColor"');
  return (stroked ? svg : svg.replace(/fill="#[0-9a-f]{3,8}"/gi, '').replace('<svg', '<svg fill="currentColor"')).replace('<svg', '<svg aria-hidden="true"');
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export function createIcons(content, { back, front }) {
  const items = [];
  const cases = new Map(); // dessin : place dans la planche
  let sprites = null;
  let toile = true; // faux tant que la carte graphique est indisponible
  const add = (x, key, star = false) => {
    const el = document.createElement('div');
    el.className = 'jeton';
    el.dataset.logo = x.icone || '';
    el.dataset.nom = x.nom;
    el.innerHTML = `<span class="jeton-corps">${drawing(x.icone, x.nom)}</span><span class="jeton-nom"></span>`;
    el.lastElementChild.textContent = x.court || x.nom;
    front.append(el);
    const corps = el.firstElementChild;
    const id = x.icone && FILES[`./icones/${x.icone}.svg`] ? x.icone : corps.textContent;
    if (!cases.has(id)) cases.set(id, { i: cases.size, svg: corps.querySelector('svg')?.outerHTML, lettres: corps.textContent, taille: x.icone === 'vmware' ? 42 : 28 });
    items.push({ el, key, nom: x.nom, star, cas: cases.get(id).i, layer: front, x: 0, y: 0, k: 0.4, a: 0, on: 0, px: 0, py: 0 });
  };

  content.competences.groupes.forEach((g, i) => g.liste.forEach((x) => add(x, `comp-${i}`, !!x.vedette)));
  content.apropos?.liste?.forEach((r, i) => r.icones?.forEach((x) => add(x, `qualite-${i}`)));
  content.ia?.icones?.forEach((x) => add(x, 'ia'));
  content.parcours.suite?.icones?.forEach((x) => add(x, 'suite'));
  content.parcours.liste.forEach((p, i) => p.icones?.forEach((x) => add(x, `parcours-${i}`)));
  content.parcours.formation?.liste?.forEach((p, i) => p.icones?.forEach((x) => add(x, `formation-${i}`)));
  content.distinction?.icones?.forEach((x) => add(x, 'distinction'));
  content.loisirs?.liste?.forEach((p, i) => p.icones?.forEach((x) => add(x, `loisir-${i}`)));

  // Place sur l'orbite : réparties sur cinq étages, deux voisines jamais au même.
  const orbit = (list) =>
    list.forEach((it, i) => {
      it.theta = (i / list.length) * Math.PI * 2;
      it.level = [-0.36, -0.04, 0.26, -0.2, 0.11][i % 5];
      it.far = 1 + ((i * 7) % 5) * 0.035;
    });
  let empreinte = 0; // change dès qu'une icône bouge (mouvement réduit : évite de redessiner pour rien)
  for (const it of items) it.isSkill = it.key.startsWith('comp-');
  const skills = items.filter((it) => it.isSkill);
  const stars = skills.filter((it) => it.star);
  orbit(skills);
  // Étages choisis pour passer au-dessus et au-dessous du nom, sans descendre sur l'offre.
  stars.forEach((it, i) => (it.star = { theta: (i / stars.length) * Math.PI * 2 + 0.35, level: [-0.37, -0.035, -0.05][i % 3] }));

  const groups = new Map();
  for (const it of items) groups.set(it.key, [...(groups.get(it.key) || []), it]);
  for (const g of groups.values()) g.forEach((it, i) => ((it.i = i), (it.n = g.length)));

  // Survol d'un nom dans la page, ou de l'icône elle-même.
  let surPage = '';
  let viseur = null; // place de la souris quand aucun texte ne la couvre
  document.addEventListener('pointerover', (e) => (surPage = e.target.closest?.('[data-icone]')?.dataset.icone || ''));
  document.addEventListener(
    'pointermove',
    (e) => (viseur = e.pointerType !== 'touch' && !e.target.closest?.('a, button, p, li, dl, h2, h3, h4, header') ? [e.clientX, e.clientY] : null),
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => (viseur = null));
  const vise = (it) => it.visible && Math.hypot(it.px - viseur[0], it.py - viseur[1]) < 27 * it.ech;

  /*
   * pose : cx, cy, s (pixels), icones (rayon). mode : 'vedettes' | 'orbite' | '' ; actif : clé du groupe en avant.
   * titre : un titre occupe le haut à gauche de l'écran, aucune icône ne passe dessus. small : mise en page mobile. spin : rotation supplémentaire liée au défilement, en radians.
   */
  function update({ pose, mode, actif, spin, clock, dt, vw, small, mouse, motion, titre }) {
    const base = ICONES.taille * Math.min(1, Math.max(0.62, pose.s / 830));
    const time = motion ? clock : 0;
    const peints = toile && sprites?.pret ? sprites : null;
    const hovered = surPage || (viseur && items.find(vise)?.nom) || '';
    // Écran étroit : l'orbite se resserre pour que les icônes restent entières.
    const orbite = small && mode === 'vedettes' ? Math.min(pose.icones, (vw / 2 - 30) / pose.s / 1.12) : pose.icones;
    peints?.debut();
    empreinte = 0;
    for (const it of items) {
      const isSkill = it.isSkill;
      const on = it.key === actif;
      let x, y, k, a, z;
      if (on) {
        // Rangées en arc devant le buste ; au-delà de 3 sur mobile, deux lignes.
        const perRow = small ? 3 : 6;
        const rows = Math.ceil(it.n / perRow);
        const row = Math.floor(it.i / perRow);
        const inRow = row < rows - 1 ? perRow : it.n - row * perRow;
        const u = inRow > 1 ? ((it.i % perRow) / (inRow - 1)) * 2 - 1 : 0;
        const spread = small ? Math.min(0.29, 0.14 * inRow) : Math.min(0.42, 0.11 * inRow);
        x = u * spread;
        y = (small ? (inRow > 1 ? 0.1 : 0.14) : 0.24) + (1 - u * u) * 0.055 + row * 0.19 + Math.sin(time * 0.9 + it.i * 1.7) * 0.008;
        k = small ? 1.12 : 1.28;
        a = 1;
        z = 1;
      } else {
        const place = mode === 'vedettes' && it.star ? it.star : it;
        const th = (place.theta ?? 0) + time * ICONES.vitesse + spin;
        const r = orbite * (it.far ?? 1);
        z = Math.cos(th);
        x = Math.sin(th) * r;
        y = (place.level ?? 0) + z * (place === it.star ? 0.02 : 0.05) + Math.sin(time * 0.6 + (it.theta ?? 0) * 3) * 0.014;
        k = 0.8 + 0.2 * z;
        const shown = isSkill && (mode === 'orbite' || (mode === 'vedettes' && it.star));
        // Jamais sur le visage : l'icône s'efface en passant devant ou derrière lui.
        const face = Math.hypot(x / 0.27, (y + 0.16) / 0.36);
        a = shown ? (mode === 'orbite' ? 0.34 + 0.2 * z : 0.72 + 0.28 * z) : 0;
        a *= clamp01((face - 0.85) / 0.3);
        // Écran étroit : les textes montent plus haut, aucune icône ne doit les croiser.
        if (mode === 'vedettes' && !small && vw < 1200 && y > -0.2) a = 0;
        if (mode === 'vedettes' && titre && !small && x < -0.15 && y < -0.1) a = 0;
        if (!shown) k *= 0.5;
      }
      const hot = hovered === it.nom && a > 0 ? 1 : 0;
      const e = motion ? 1 - Math.exp(-dt * (on ? 5.5 : 4)) : 1;
      it.x += (x - it.x) * e;
      it.y += (y - it.y) * e;
      it.k += (k * (hot ? 1.18 : 1) - it.k) * e;
      it.a += ((hot ? 1 : a) - it.a) * e;
      it.on += ((on || hot ? 1 : 0) - it.on) * e;

      const visible = (it.visible = it.a > 0.015);
      // En avant, ou sans toile 3D : élément de page. Sinon : peinte avec le buste.
      const derriere = z < 0 && it.on < 0.3;
      const page = visible && (!peints || (it.on > 0.01 && !derriere));
      if (page !== it.page) it.el.style.visibility = (it.page = page) ? 'visible' : 'hidden';
      if (!visible) continue;
      const drift = motion && mouse ? 10 * (0.4 + z * 0.6) : 0;
      let px = pose.cx + it.x * pose.s + (mouse ? mouse.nx * drift : 0);
      // Rangée, une icône et son nom restent entiers dans l'écran.
      if (on) px = Math.min(vw - 62, Math.max(62, px));
      const py = pose.cy + it.y * pose.s - (mouse ? mouse.ny * drift : 0);
      it.px = px;
      it.py = py;
      it.ech = (base * it.k) / 54;
      empreinte += px + 3 * py + 900 * it.a + 90 * it.ech;
      if (!page) {
        peints.poser(!derriere, px, py, it.ech, clamp01(it.a), it.cas);
        continue;
      }
      const layer = derriere ? back : front;
      if (layer !== it.layer) layer.append(it.el), (it.layer = layer);
      it.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${it.ech.toFixed(3)})`;
      it.el.style.opacity = clamp01(it.a).toFixed(3);
      const act = it.on > 0.5;
      if (act !== it.act) it.el.classList.toggle('est-actif', (it.act = act));
    }
    peints?.fin();
  }
  return {
    update,
    // Confie les icônes flottantes à la toile du buste.
    peindre(s) {
      sprites = s;
      return s.preparer([...cases.values()]);
    },
    toileActive(oui) {
      toile = oui;
    },
    get empreinte() {
      return empreinte.toFixed(1);
    },
  };
}
