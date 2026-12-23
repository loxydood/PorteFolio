/*
 * Mise en scène : place du buste section par section, taille, matière, fils, icônes.
 * Les textes sont dans content.js ; ici, uniquement l'apparence et le mouvement.
 */

// Mise en page mobile : téléphones, et tablettes tenues en portrait. Même condition dans style.css.
export const MOBILE = '(max-width: 767px), (max-width: 1099px) and (orientation: portrait)';

// Taille du buste : la même sur toute la page.
//   hauteur : part de la hauteur de l'écran
//   largeur : part maximale de la largeur de l'écran (écrans étroits)
export const TAILLE = {
  ordinateur: { hauteur: 0.88, largeur: 0.48 },
  mobile: { hauteur: 0.62, largeur: 1.2 }, // les épaules sortent un peu de l'écran, le visage reste grand
};

// Trajet du buste.
//   x : -1 bord gauche, 0 centre, 1 bord droit      y : -1 bas, 0 centre, 1 haut
//   corps : rotation du buste, en degrés (négatif = il regarde vers la gauche)
//   tete : rotation de la tête seule, en plus du corps   tangage : tête baissée (+) ou levée (-)
//   icones : distance des icônes autour du buste (part de sa hauteur)
//   zoom : plan plus serré (1 = taille normale)   roulis : tête et épaules penchées, en degrés
//   teinte : 1 = les lignes prennent la couleur de la médaille (content.js > distinction.metal)
export const SCENES = {
  ordinateur: {
    accueil: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: 0, icones: 0.68 },
    recherche: { x: 0.5, y: -0.1, corps: -30, tete: -2, tangage: 0, icones: 0.47 },
    carte: { x: 0.74, y: -0.1, corps: -38, tete: 8, tangage: 0, icones: 0.47 },
    apropos: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: 0, icones: 0.5 },
    qualites: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: 0, icones: 0.47 },
    competences: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: 0, icones: 0.36 },
    ia: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: -2, icones: 0.6 },
    parcours: { x: -0.52, y: -0.1, corps: 30, tete: 6, tangage: 0, icones: 0.47 },
    distinction: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: -3, icones: 0.68, teinte: 1 },
    equipe: { x: 0.74, y: -0.1, corps: -36, tete: 6, tangage: 2, icones: 0.47 },
    cours: { x: 0.64, y: -0.1, corps: -30, tete: 0, tangage: 0, icones: 0.47 },
    loisirs: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: 0, icones: 0.5 },
    contact: { x: 0, y: -0.1, corps: 0, tete: 0, tangage: -2, icones: 0.68 },
  },
  mobile: {
    accueil: { x: 0, y: 0.15, corps: 0, tete: 0, tangage: 0, icones: 0.4 },
    recherche: { x: 0.06, y: 0.2, corps: -26, tete: -8, tangage: 1, icones: 0.4 },
    carte: { x: 0.06, y: 0.24, corps: -26, tete: 0, tangage: 1, icones: 0.4 },
    apropos: { x: 0, y: 0.1, corps: 0, tete: 0, tangage: 0, icones: 0.4 },
    qualites: { x: 0, y: 0.2, corps: 0, tete: 0, tangage: 0, icones: 0.4 },
    competences: { x: 0, y: 0.32, corps: 0, tete: 0, tangage: 0, icones: 0.44, zoom: 0.8 },
    ia: { x: 0, y: 0.1, corps: 0, tete: 0, tangage: -2, icones: 0.4 },
    parcours: { x: -0.06, y: 0.2, corps: 30, tete: 4, tangage: 0, icones: 0.4 },
    distinction: { x: 0, y: 0.16, corps: 0, tete: 0, tangage: -2, icones: 0.4, teinte: 1, zoom: 0.92 },
    equipe: { x: 0.06, y: 0.24, corps: -26, tete: 4, tangage: 2, icones: 0.4 },
    cours: { x: 0.06, y: 0.24, corps: -26, tete: 0, tangage: 2, icones: 0.4 },
    loisirs: { x: 0, y: 0.2, corps: 0, tete: 0, tangage: 0, icones: 0.4 },
    contact: { x: 0, y: 0.22, corps: 0, tete: 0, tangage: 0, icones: 0.4 },
  },
};

// À propos : un plan par qualité, comme une séance photo (content.js > apropos.liste > geste).
// D'un plan au suivant, le buste traverse l'écran en tournant et le mot passe derrière lui.
//   x : place du buste, du côté opposé au texte      les autres valeurs comme dans SCENES
export const PLANS = {
  patient: { corps: -66, tete: 12, tangage: 1, zoom: 1.08 }, // profil
  calme: { corps: 10, tete: -4, tangage: 0, zoom: 1.36 }, // gros plan, les yeux dans les yeux
  curieux: { corps: -30, tete: -14, tangage: -5, zoom: 1.12, roulis: 7 }, // tête penchée
  passionne: { corps: 36, tete: 2, tangage: -13, zoom: 1.18 }, // vu d'en bas
  rigoureux: { corps: -146, tete: -8, tangage: 3, zoom: 1.1 }, // de dos
  equipier: { corps: -326, tete: 6, tangage: 0, zoom: 1 }, // il finit son tour et revient
};
export const PLACE_PLANS = { ordinateur: 0.46, mobile: 0.12 };

// Loisirs : le buste joue chacun d'eux (content.js > loisirs.liste > pose), en plus de sa place dans la page.
//   photo : pose de trois-quarts, un flash part   ballon : il suit le ballon   livre : il baisse la tête
export const POSES = {
  photo: { corps: -40, tete: 16, tangage: -2, flash: true },
  ballon: { corps: 18, tete: 8, tangage: -13 },
  esprit: { corps: 0, tete: 0, tangage: 3 },
  livre: { corps: -16, tete: -6, tangage: 15 },
};

export const BUSTE = {
  pas: 13, // d'une étape à l'autre (expérience, projet, loisir), le buste pivote de tant de degrés
  tours: 1, // tours complets pendant la section Compétences
  regard: { lacet: 5, tangage: 3 }, // amplitude, en degrés, quand la tête suit la souris (les yeux, eux, restent sur le visiteur)
  souplesse: 4.2, // vitesse à laquelle le buste rejoint sa place (plus grand = plus vif)
};

// Matière du buste, cheveux et lignes volantes.
export const LIGNES = {
  couleur: '#F1F6F3', // lumière, en mode sombre
  encre: '#101615', // encre, en mode clair
  // Couleurs de la page (les mêmes que --fond dans style.css) et part de ce fond que le buste cache (0 à 1).
  fond: '#0b0d0d',
  fondClair: '#f7f8f8',
  corps: 0.7,
  corpsClair: 0.8,
  fibres: { ordinateur: 4, mobile: 2 }, // cheveux par mèche (1 700 mèches)
  cheveux: 0.7, // opacité d'un cheveu
  brins: 6, // brins par ligne volante
  ampleur: 0.03, // écart entre deux brins, en part de la hauteur du buste
  largeur: 0.6, // épaisseur d'un brin, en pixels
  vitesse: 1, // vitesse des lignes volantes (0 = immobiles)
  // L'intérieur du visage : faisceaux de la spirale, brins par faisceau, écart, épaisseur, éclat, poussières.
  visage: {
    ordinateur: { lignes: 34, brins: 5, ampleur: 0.014, largeur: 0.45, force: 1, poussieres: 160 },
    mobile: { lignes: 16, brins: 4, ampleur: 0.017, largeur: 0.4, force: 0.8, poussieres: 60 },
  },
};

// Icônes flottantes.
export const ICONES = {
  taille: 54, // en pixels, pour un buste de 830 px de haut
  vitesse: 0.075, // rotation autour du buste, en radians par seconde (lente)
  // Les mêmes que --doux dans style.css.
  couleur: '#9ba6a3',
  couleurClair: '#56605e',
};

// Fluidité : si l'ordinateur ou le téléphone ne suit pas, le buste est dessiné un peu moins fin, par paliers.
export const FLUIDITE = {
  seuil: 21, // durée moyenne d'une image, en millisecondes, au-delà de laquelle on descend d'un palier (60 images/s = 16,7)
  pixels: 4.5e6, // le buste n'est jamais dessiné avec plus de pixels que cela (grands écrans, 4K)
  paliers: [1, 0.8, 0.64], // finesse du dessin à chaque palier
};
