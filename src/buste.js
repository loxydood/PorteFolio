/*
 * Le buste : quatre matières translucides en tons de gris, éclairées comme en studio.
 *
 *  - la peau : lumière douce de portrait. Sourcils, paupières, narines et lèvres viennent d'une image en gris
 *    relevée de face (public/models/visage.webp), sans grain ni couleur ;
 *  - les yeux : de vraies sphères. Iris, pupille et reflet sont calculés ici ; le regard reste fixé
 *    sur le visiteur (uRegard) ;
 *  - le t-shirt : un tissu mat, drapé d'avance, et son col côtelé ;
 *  - les cheveux, cils et sourcils : des mèches en volume, striées de fibres, avec le reflet en bande
 *    propre aux cheveux.
 *
 * Le modèle range dans COLOR_0 ce que chaque point reçoit de lumière (rouge) et trois valeurs propres à sa matière
 * (pour les cheveux : la mèche, le genre de poil et la clarté relevée sur les photos).
 * Le fond, le nom et les fils se devinent à travers : le verre est plus dense là où il fuit le regard.
 * Mode clair (uClair) : la même matière à l'encre, la lumière devient le papier.
 * La tête peut tourner sans les épaules (HEAD_GLSL). Deux passes : profondeur seule, puis surface.
 */
import * as THREE from 'three';

// Pochoir : valeur des pixels où la peau est visible. Les lignes de flux.js ne se dessinent que là.
export const FENETRE = 255;

// Rotation de la tête autour du cou : pleine sur le visage, nulle sur les épaules.
// uHead : lacet et tangage, en radians. Repère : buste de hauteur 1, centré.
export const HEAD_GLSL = /* glsl */ `
  uniform vec2 uHead;
  void headPose(inout vec3 p, inout vec3 n) {
    float w = smoothstep(-0.27, -0.12, p.y);
    float cy = cos(uHead.x * w), sy = sin(uHead.x * w);
    float cx = cos(uHead.y * w), sx = sin(uHead.y * w);
    const vec3 pivot = vec3(0.0, -0.2, -0.045);
    vec3 q = p - pivot;
    q = vec3(q.x, q.y * cx - q.z * sx, q.y * sx + q.z * cx);
    p = vec3(q.x * cy + q.z * sy, q.y, -q.x * sy + q.z * cy) + pivot;
    vec3 m = vec3(n.x, n.y * cx - n.z * sx, n.y * sx + n.z * cx);
    n = vec3(m.x * cy + m.z * sy, m.y, -m.x * sy + m.z * cy);
  }
`;

// Fibres d'une mèche : clarté propre à chacune, et pointes effilochées. Partagé par les deux passes.
const FIBRES_GLSL = /* glsl */ `
  float hasard(float x) { return fract(sin(x * 91.17) * 43758.55); }
  float fibre(float u, float n, float graine) {
    float x = u * n, i = floor(x), f = fract(x);
    return mix(hasard(i + graine * 57.0), hasard(mod(i + 1.0, n) + graine * 57.0), f * f * (3.0 - 2.0 * f));
  }
  // Trop fine à l'écran, une fibre ferait des pointillés : la mèche garde alors sa pointe pleine.
  bool effile(vec2 uv, vec4 c) { return c.b < 0.1 && fwidth(uv.x) * 18.0 < 0.8 && uv.y > 0.5 && fibre(uv.x, 18.0, c.g) < (uv.y - 0.5) * 1.75; }
`;

// invariant : la passe de profondeur et la passe visible calculent exactement la même position.
const vertexShader = HEAD_GLSL + /* glsl */ `
  invariant gl_Position;
  attribute vec4 aTon;
  #ifdef CHEVEUX
    attribute vec3 aFil;
    varying vec3 vT;
  #endif
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vV;
  varying vec4 vClip;
  varying vec2 vUv;
  varying vec4 vTon;
  void main() {
    vUv = uv;
    vTon = aTon;
    vP = position;
    vec3 p = position;
    vec3 nn = normal;
    headPose(p, nn);
    #ifdef CHEVEUX
      vec3 q = position, t = aFil;
      headPose(q, t);
      vT = normalMatrix * t;
    #endif
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vN = normalMatrix * nn;
    vV = -mv.xyz;
    gl_Position = projectionMatrix * mv;
    vClip = gl_Position;
  }
`;

const fragmentShader = FIBRES_GLSL + /* glsl */ `
  uniform vec3 uFond;
  uniform float uClair;
  uniform float uReveal;
  uniform float uCorps;
  uniform float uAspect;
  uniform vec2 uMouse;
  uniform vec2 uBas;
  uniform vec2 uRegard;
  uniform float uMire; // hauteur de l'iris au repos : le milieu des paupières
  uniform vec4 uOeil[2]; // centre et rayon de chaque œil
  uniform sampler2D uTons; // tons gris du visage : 1 = la peau, moins = sourcils, paupières, lèvres
  uniform vec4 uPlan; // coin et taille du visage dans cette image
  uniform float uPetit; // 1 : le buste est petit à l’écran (téléphone), la lumière et les ombres sont plus franches
  uniform float uVerre; // 1 : la peau est un verre, on voit l'espace de flux.js à travers ; 0 : peau pleine
  uniform float uTeinte;
  uniform float uFlash;
  uniform vec3 uNeutre;
  uniform vec3 uMetal;
  varying vec3 vP;
  varying vec3 vN;
  varying vec3 vV;
  varying vec4 vClip;
  varying vec2 vUv;
  varying vec4 vTon;
  #ifdef CHEVEUX
    varying vec3 vT;
  #endif

  // Lumière de portrait : une grande source au-dessus de l'appareil photo, un peu de côté, et deux contre-jours.
  const vec3 CLE = vec3(-0.3015, 0.603, 0.7387);
  const vec3 APPOINT = vec3(0.6963, 0.0995, 0.7108);

  float reflet(vec3 n, vec3 l, vec3 v, float dur) { return pow(max(dot(n, normalize(l + v)), 0.0), dur); }

  void main() {
    vec3 n = normalize(vN);
    #ifdef TISSU
      if (!gl_FrontFacing) n = -n; // l'intérieur du col, derrière le cou
    #endif
    vec3 v = normalize(vV);
    float ndv = clamp(dot(n, v), 0.0, 1.0);
    float jour = vTon.r; // lumière du ciel reçue : 0 au fond d'un pli, 1 à découvert
    float rim = pow(1.0 - ndv, 3.0);
    float contre = max(dot(n, vec3(-0.93, 0.25, -0.27)), dot(n, vec3(0.93, 0.25, -0.27)));
    contre = clamp(contre, 0.0, 1.0);
    float tone, dense, plein;
    float cache = 1.0; // part du fond que la matière cache

    #ifdef PEAU
      // Les traits viennent des tons relevés de face ; la lumière reste douce, pour ne pas les durcir.
      vec2 plan = (vP.xy - uPlan.xy) / uPlan.zw;
      float releve = texture2D(uTons, vec2(plan.x, plan.y)).r;
      float traits = mix(1.0, releve * releve * 1.6, smoothstep(0.03, 0.09, vP.z));
      float l = dot(n, CLE);
      // La lumière pénètre un peu la peau : l'ombre commence plus loin, sans bord dur.
      float d = clamp((l + 0.75) / 1.75, 0.0, 1.0);
      d = mix(d, d * d * (3.0 - 2.0 * d), 0.6);
      float a = clamp((dot(n, APPOINT) + 0.4) / 1.4, 0.0, 1.0);
      float ombre = smoothstep(0.0, 0.7, jour);
      tone = (0.1 + 0.46 * d + 0.13 * a) * (0.58 + 0.42 * ombre) * traits;
      tone += 0.1 * contre * jour;
      float levre = smoothstep(0.3, 0.7, vTon.g);
      tone *= mix(1.0, smoothstep(0.02, 0.2, jour), levre); // la jointure des lèvres reste sombre
      tone += (0.05 + 0.05 * levre) * reflet(n, CLE, v, mix(16.0, 30.0, levre)) * ombre * smoothstep(0.35, 0.9, traits);
      // Sous les cheveux, le cuir chevelu disparaît dans l'ombre.
      float racine = smoothstep(0.15, 0.75, vTon.b);
      tone = mix(tone, 0.05 + 0.05 * d, racine);
      // Bord de la mâchoire, du menton à l'oreille : positif dessous, négatif dessus. L'os accroche la lumière.
      float bord = -0.146 + 0.36 * (0.27 - vP.z) - vP.y;
      tone += 0.085 * exp(-pow((bord + 0.019) / 0.014, 2.0)) * smoothstep(-0.02, 0.07, vP.z) * (0.3 + 0.7 * jour) * (1.0 - racine);
      dense = mix(1.0, 1.25, racine);
      plein = racine;
    #endif

    #ifdef OEIL
      vec4 o = uOeil[vTon.g > 0.5 ? 1 : 0];
      vec3 p = normalize(vP - o.xyz);
      vec3 g = normalize(vec3(uRegard + vec2(0.0, uMire), 1.0));
      vec3 gx = normalize(cross(vec3(0.0, 1.0, 0.0), g));
      vec3 gy = cross(g, gx);
      vec2 q = vec2(dot(p, gx), dot(p, gy)) / 0.415; // 1 = bord de l'iris
      float r = length(q);
      float px = fwidth(r) * 0.9 + 0.01;
      float an = atan(q.y, q.x);
      float voile = 0.3 + 0.7 * smoothstep(0.05, 0.62, jour); // ombre de la paupière
      float blanc = 0.5 * (0.7 + 0.3 * smoothstep(1.9, 0.9, r));
      float raies = 0.5 + 0.5 * sin(an * 31.0 + 2.2 * sin(an * 9.0) + 1.3 * sin(an * 17.0));
      float iris = mix(0.15, 0.25, smoothstep(0.95, 0.45, r)) + 0.07 * (raies - 0.5) * smoothstep(0.33, 0.6, r);
      iris += 0.08 * smoothstep(0.35, -0.75, q.y) * smoothstep(0.35, 0.75, r); // la lumière traverse et ressort en bas
      iris *= 1.0 - 0.75 * smoothstep(0.76, 0.98, r); // cerne
      iris = mix(0.012, iris, smoothstep(0.32 - px, 0.35 + px, r)); // pupille
      tone = mix(iris, blanc, smoothstep(0.97 - px, 1.03 + px, r)) * voile;
      // Reflet de la lampe, net, du même côté dans les deux yeux ; un second, plus faible, en bas.
      tone += 1.0 * smoothstep(1.0 + 0.25, 0.75, length((q - vec2(-0.2, 0.13)) / vec2(0.12, 0.14))) * smoothstep(0.1, 0.3, jour);
      tone += 0.13 * smoothstep(1.3, 0.4, length((q - vec2(0.3, -0.42)) / vec2(0.2, 0.12)));
      dense = 1.3;
      plein = 0.6;
      rim = 0.0;
    #endif

    #ifdef TISSU
      // Lumière plus rasante que sur le visage : elle dessine les omoplates, la colonne et les plis.
      float l = dot(n, normalize(vec3(-0.68, 0.62, 0.4)));
      float d = clamp((l + 0.3) / 1.3, 0.0, 1.0);
      float ombre = smoothstep(0.25, 1.0, jour);
      tone = 0.025 + (0.46 * d * d + 0.07 * clamp(dot(n, APPOINT), 0.0, 1.0)) * (0.35 + 0.65 * ombre) + 0.09 * contre * jour;
      // Col : côtes fines et couture.
      float cotes = 0.5 + 0.5 * sin(vUv.x * 6.2832 * 230.0);
      float loin = smoothstep(0.9, 0.35, fwidth(vUv.x * 230.0));
      tone *= mix(1.0, (0.86 + 0.2 * cotes * loin) * mix(0.62, 1.0, smoothstep(0.1, 0.22, vUv.y)), step(0.5, vTon.g));
      if (!gl_FrontFacing) tone *= 0.45;
      dense = 0.76;
      plein = 0.0;
    #endif

    #ifdef CHEVEUX
      if (effile(vUv, vTon)) discard;
      float poil = smoothstep(0.3, 0.45, vTon.b); // cils et sourcils : mats
      // Vues de loin, les fibres se fondent au lieu de scintiller.
      float fin = fwidth(vUv.x);
      float f = mix(0.5, fibre(vUv.x, 26.0, vTon.g), smoothstep(1.0, 0.45, fin * 26.0));
      float f2 = mix(0.5, fibre(vUv.x, 61.0, vTon.g + 0.3), smoothstep(1.0, 0.45, fin * 61.0));
      vec3 t = normalize(normalize(vT) + n * (f - 0.5) * 0.34);
      float tl = dot(t, CLE), diffus = sqrt(max(0.0, 1.0 - tl * tl));
      float face = clamp((dot(n, CLE) + 0.45) / 1.45, 0.0, 1.0);
      float th = dot(t, normalize(CLE + v)), th2 = th + 0.12;
      float bande = pow(sqrt(max(0.0, 1.0 - th * th)), 110.0);
      float bande2 = pow(sqrt(max(0.0, 1.0 - th2 * th2)), 28.0);
      float ombre = smoothstep(0.04, 0.8, jour);
      // La clarté de chaque mèche est celle de la photo : masse sombre, quelques crêtes éclairées.
      tone = 0.014 + (0.05 + 0.42 * vTon.a * vTon.a) * (0.45 + 0.75 * f + 0.3 * f2) * (0.55 + 0.45 * diffus) * (0.45 + 0.55 * face) * (0.25 + 0.75 * ombre) * (0.75 + 0.5 * vTon.g);
      tone += (0.09 * bande * (0.4 + f2) + 0.06 * bande2 * f) * ombre * face * smoothstep(0.02, 0.3, vUv.y);
      tone += 0.1 * contre * jour * (0.5 + f);
      tone = mix(tone, 0.1 + 0.12 * f * face, poil);
      rim *= 0.35;
      dense = 1.3;
      plein = 1.0;
    #endif

    // Lumière posée sur le verre (mode sombre), ou encre (mode clair).
    float sombre = pow(max(tone, 0.0), 1.12) * 1.02 + rim * mix(0.24, 0.1, plein) * (0.15 + 0.85 * jour);
    float encre = pow(clamp(1.0 - tone * 1.1, 0.0, 1.0), 1.5) * mix(0.8, 0.97, plein) + rim * 0.12;
    #ifdef PEAU
      // Peau de verre : la lumière n'accroche que les reliefs, les traits restent, le reste laisse voir l'intérieur.
      float v0 = uVerre * (1.0 - racine);
      float marque = smoothstep(0.82, 0.3, traits);
      // Les creux restent profonds : pommette, dessous de la mâchoire, cou.
      float creux = mix(0.26, 1.0, smoothstep(0.42, 0.95, jour));
      // L'ombre portée de la mâchoire : son bord monte du menton vers l'oreille.
      // Nette sous l'os, elle se perd derrière l'oreille.
      float sous = smoothstep(-0.004, mix(0.2, 0.016, smoothstep(-0.12, 0.05, vP.z)), bord);
      creux *= mix(1.0, mix(0.14, 0.55, smoothstep(-0.14, -0.33, vP.y)), sous);
      // Les plans tournés vers la lampe (front, pommette, arête du nez, os de la mâchoire) se détachent du reste.
      float plans = smoothstep(0.3, 0.62, tone);
      sombre = mix(sombre, creux * pow(max(tone, 0.0), 2.5) * mix(0.78, 1.3, plans) * mix(1.28, 1.5, uPetit) + rim * 0.36 * (0.2 + 0.8 * jour), v0);
      encre = mix(encre, max(pow(encre * 1.25, 1.25) * mix(0.98, 0.6, plans) * mix(1.1, 1.2, uPetit), encre * marque) + 0.3 * (1.0 - creux) + rim * 0.26, v0);
      cache = mix(1.0, 0.9 * marque, v0);
    #endif
    #ifdef TISSU
      // Le t-shirt reste en retrait : c'est le visage qui porte la lumière.
      sombre *= mix(1.0, 0.6, uVerre);
      encre *= mix(1.0, 0.8, uVerre);
    #endif
    float I = mix(sombre, encre, uClair);

    // La souris éclaire comme une lampe de poche.
    vec2 dm = (vClip.xy / vClip.w - uMouse) * vec2(uAspect, 1.0);
    I *= 1.0 + exp(-dot(dm, dm) * 9.0) * mix(0.35, 0.16, uClair);

    // Un flash de photographe.
    I *= 1.0 + uFlash * mix(1.3, -0.75, uClair);

    float vis = smoothstep(uReveal + 0.004, uReveal - 0.03, vP.y);
    float lisere = exp(-pow((vP.y - uReveal) / 0.01, 2.0));
    float fondu = smoothstep(uBas.x, uBas.y, vP.y);
    I = (I * vis + lisere * 0.5) * fondu;

    // Densité du verre : claire de face, plus épaisse sur les bords ; pleine sous les cheveux.
    float corps = min(1.0, uCorps * dense * mix(0.9 + 0.1 * (1.0 - ndv), 1.0, plein) * mix(1.0, 1.22, smoothstep(-0.2, -0.08, vP.y))) * fondu * vis * cache;
    float A = clamp(I, 0.0, 1.0);
    // La couleur de la médaille monte comme un métal qu'on coule, avec un bord lumineux.
    float niveau = mix(-0.6, 0.62, uTeinte) + 0.012 * sin(vP.x * 14.0 + uTeinte * 20.0) + 0.008 * sin(vP.z * 23.0 - uTeinte * 13.0);
    float coule = smoothstep(niveau + 0.012, niveau - 0.012, vP.y);
    float front = exp(-pow((vP.y - niveau) / 0.011, 2.0)) * step(0.002, uTeinte) * step(uTeinte, 0.998);
    A = clamp(A + front * 0.55 * vis * fondu, 0.0, 1.0);
    vec3 teinte = mix(uNeutre, uMetal, max(coule, front));
    gl_FragColor = vec4(uFond * corps * (1.0 - A) + teinte * A, corps * (1.0 - A) + A);
  }
`;

export const fusion = {
  transparent: true,
  premultipliedAlpha: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.OneFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
  depthWrite: false,
};

const MATIERES = { peau: 'PEAU', oeil: 'OEIL', tissu: 'TISSU', cheveux: 'CHEVEUX' };

// Sans l'image des tons, la peau reste unie : une image d'un seul point, au ton neutre.
function neutre() {
  const t = new THREE.DataTexture(new Uint8Array([202, 202, 202, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}

export function createMaterials() {
  const uniforms = {
    uColor: { value: new THREE.Color(1, 1, 1) },
    uInk: { value: new THREE.Color(0, 0, 0) },
    uFond: { value: new THREE.Color(0, 0, 0) },
    uClair: { value: 0 },
    uTime: { value: 0 },
    uReveal: { value: -0.7 },
    uCorps: { value: 0.8 },
    uAspect: { value: 1 },
    uPx: { value: 1 },
    uEcran: { value: new THREE.Vector2(1, 1) },
    uOeil: { value: [new THREE.Vector4(9, 9, 9, 1), new THREE.Vector4(9, 9, 9, 1)] },
    uRegard: { value: new THREE.Vector2() },
    uMire: { value: 0 },
    uVerre: { value: 0 },
    uPetit: { value: 0 },
    uTons: { value: neutre() },
    uPlan: { value: new THREE.Vector4(0, 0, 1, 1) },
    uTeinte: { value: 0 },
    uFlash: { value: 0 },
    uNeutre: { value: new THREE.Color(1, 1, 1) },
    uMetal: { value: new THREE.Color(1, 1, 1) },
    uBas: { value: new THREE.Vector2(-0.5, -0.4) }, // le bas du buste se dissout entre ces deux hauteurs
    uHead: { value: new THREE.Vector2() },
    uMouse: { value: new THREE.Vector2(-9, -9) },
  };
  // Pochoir : chaque pixel du buste n'est peint qu'une fois, même là où deux couches se frôlent.
  const surface = (define) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      defines: { [define]: 1 },
      ...fusion,
      side: THREE.FrontSide,
      stencilWrite: true,
      stencilRef: 0,
      stencilFunc: THREE.EqualStencilFunc,
      stencilZPass: THREE.IncrementStencilOp,
    });
  // La fenêtre : là où la peau est visible, on peint le fond de l'espace intérieur et on le note au pochoir.
  const fenetre = new THREE.ShaderMaterial({
    vertexShader: `${HEAD_GLSL}
      invariant gl_Position;
      varying float vY;
      void main() {
        vec3 p = position, n = normal;
        vY = p.y;
        headPose(p, n);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uFond;
      uniform float uVerre;
      uniform float uReveal;
      uniform vec2 uBas;
      varying float vY;
      void main() {
        float a = 0.94 * uVerre * smoothstep(uReveal + 0.004, uReveal - 0.03, vY) * smoothstep(uBas.x, uBas.y, vY);
        gl_FragColor = vec4(uFond * a, a);
      }`,
    uniforms,
    ...fusion,
    side: THREE.FrontSide,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: THREE.EqualStencilFunc,
    stencilZPass: THREE.InvertStencilOp, // 0 devient 255 : FENETRE
  });
  const profondeur = (cheveux) =>
    new THREE.ShaderMaterial({
      vertexShader:
        HEAD_GLSL +
        `invariant gl_Position;
        attribute vec4 aTon;
        varying vec2 vUv;
        varying vec4 vTon;
        void main() {
          vUv = uv;
          vTon = aTon;
          vec3 p = position, n = normal;
          headPose(p, n);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: cheveux
        ? `${FIBRES_GLSL} varying vec2 vUv; varying vec4 vTon; void main() { if (effile(vUv, vTon)) discard; gl_FragColor = vec4(0.0); }`
        : 'void main() { gl_FragColor = vec4(0.0); }',
      uniforms,
      colorWrite: false,
      side: THREE.FrontSide,
      // Légèrement reculée : sans cela, la surface se perd par plaques dans sa propre profondeur.
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 2,
    });
  const plein = profondeur(false);
  const surfaces = Object.fromEntries(Object.entries(MATIERES).map(([nom, define]) => [nom, surface(define)]));
  // Le t-shirt a deux faces : sans l'envers, on verrait le fond entre le cou et le col.
  const envers = profondeur(false);
  for (const m of [surfaces.tissu, envers]) Object.assign(m, { side: THREE.DoubleSide, forceSinglePass: true });
  Object.assign(surfaces.peau, { stencilRef: FENETRE, stencilZPass: THREE.DecrementStencilOp });
  return { uniforms, surfaces, fenetre, depth: { peau: plein, oeil: plein, tissu: envers, cheveux: profondeur(true) } };
}

// Les passes d'un maillage : profondeur, puis surface ; pour la peau, la fenêtre entre les deux. nom : peau, oeil, tissu ou cheveux.
export function busteMeshes(geometry, mats, nom) {
  const depth = new THREE.Mesh(geometry, mats.depth[nom]);
  depth.renderOrder = 2;
  const surface = new THREE.Mesh(geometry, mats.surfaces[nom]);
  surface.renderOrder = 3;
  const passes = [depth, surface];
  if (nom === 'peau') {
    const fenetre = new THREE.Mesh(geometry, mats.fenetre);
    fenetre.renderOrder = 2.5;
    passes.push(fenetre);
  }
  for (const m of passes) m.frustumCulled = false;
  return passes;
}
