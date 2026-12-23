/*
 * L'intérieur du visage : un espace en profondeur où volent de longues lignes.
 *
 * La peau est un verre (buste.js). Les pixels où elle est visible forment une fenêtre, repérée au pochoir ; ces lignes ne se
 * dessinent que là, derrière le verre. Elles montent en spirale du cou aux cheveux, en faisceaux qui se touchent par endroits,
 * comme ceux qui volent autour du buste (fils.js).
 * Leurs trajets suivent la forme mesurée du visage, à plusieurs profondeurs : plus elles sont loin, plus elles sont pâles.
 * Tout est calculé ici : aucun fichier à charger.
 */
import * as THREE from 'three';
import { FENETRE, HEAD_GLSL, fusion } from './buste.js';

const POINTS = 64;
const AXE = 0.02; // profondeur de l'axe vertical autour duquel la forme est mesurée
const BAS = -0.42; // hauteurs mesurées, dans le repère du buste (hauteur 1, centré)
const HAUT = 0.48;
const NA = 48;
const NY = 60;

const suite = (graine) => () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;

// Rayon de la peau autour de l'axe, par angle (0 = face) et par hauteur, adouci pour que les lignes restent souples.
function forme(peau) {
  let R = new Float32Array(NA * NY);
  const P = peau.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i);
    const z = P.getZ(i) - AXE;
    const h = Math.round(((P.getY(i) - BAS) / (HAUT - BAS)) * (NY - 1));
    if (h < 0 || h >= NY) continue;
    const a = ((Math.round((Math.atan2(x, z) / (2 * Math.PI)) * NA) % NA) + NA) % NA;
    R[h * NA + a] = Math.max(R[h * NA + a], Math.hypot(x, z));
  }
  for (let t = 0; t < 14; t++) {
    const S = new Float32Array(R.length);
    for (let h = 0; h < NY; h++)
      for (let a = 0; a < NA; a++) {
        let v = 0;
        let w = 0;
        for (const [da, dh, k] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) {
          const r = R[THREE.MathUtils.clamp(h + dh, 0, NY - 1) * NA + ((a + da + NA) % NA)];
          if (r) (v += r * k), (w += k);
        }
        S[h * NA + a] = w ? v / w : 0;
      }
    R = S;
  }
  return (a, y) => {
    const u = ((((a / (2 * Math.PI)) * NA) % NA) + NA) % NA;
    const v = THREE.MathUtils.clamp(((y - BAS) / (HAUT - BAS)) * (NY - 1), 0, NY - 1.001);
    const i = Math.floor(u);
    const j = Math.floor(v);
    const lit = (jj) => THREE.MathUtils.lerp(R[jj * NA + (i % NA)], R[jj * NA + ((i + 1) % NA)], u - i);
    return THREE.MathUtils.lerp(lit(j), lit(j + 1), v - j);
  };
}

// Bord de la mâchoire : angle autour de l'axe (0 = face) et hauteur, du menton à l'oreille.
const MACHOIRE = [[-0.3, -0.139], [0, -0.144], [0.45, -0.135], [0.9, -0.11], [1.25, -0.08], [1.48, -0.035], [1.58, 0.03], [1.62, 0.09]];

// Trajets : une seule spirale, du cou aux cheveux. Toutes les lignes tournent dans le même sens et avec presque la même
// pente ; elles s'écartent et se resserrent ensemble, sans jamais former de grille.
function trajets(n, rayon, al) {
  const L = [];
  for (let k = 0; k < n; k++) {
    const proche = k % 3 !== 2; // deux lignes sur trois frôlent la peau, la troisième vole plus au fond
    const fond = proche ? 0.86 + 0.1 * al() : 0.45 + 0.35 * al();
    const y0 = -0.3 + 0.68 * ((k + 0.8 * al()) / n); // hauteur de la ligne au milieu du visage
    const tour = 2.6 + 1.5 * al();
    const a0 = -tour * (0.3 + 0.4 * al());
    const pente = 0.085 + 0.012 * al();
    const ph = al() * 6.283;
    const pts = [];
    for (let i = 0; i < POINTS; i++) {
      const t = i / (POINTS - 1);
      const a = a0 + tour * t;
      const y = y0 + pente * a + 0.022 * Math.sin(a * 1.7 + y0 * 9) + 0.006 * Math.sin(a * 3.1 + ph);
      const r = rayon(a, y) * Math.min(0.97, fond * (1 + 0.05 * Math.sin(ph + t * 5)));
      pts.push(new THREE.Vector3(Math.sin(a) * r, y, AXE + Math.cos(a) * r));
    }
    L.push({ pts, fond, eclat: 0.4 + 0.6 * al() ** 1.6, serre: 1 });
  }
  // Le trait de la mâchoire : de l'oreille au menton, des deux côtés.
  const bord = new THREE.CatmullRomCurve3(MACHOIRE.map(([a, y]) => new THREE.Vector3(a, y, 0)));
  for (const sg of [-1, 1])
    for (let k = 0; k < 2; k++) {
      const pts = bord.getSpacedPoints(POINTS - 1).map((p) => {
        const y = p.y + k * 0.012;
        const r = rayon(p.x, y) * (0.97 - k * 0.04);
        return new THREE.Vector3(Math.sin(sg * p.x) * r, y, AXE + Math.cos(p.x) * r);
      });
      L.push({ pts, fond: 1, eclat: 0.6 - 0.25 * k, serre: 0.4 });
    }
  return L;
}

// peau : le maillage de la peau, dans le repère du buste.
export function createFlux(uniforms, peau, { lignes: nombre, brins, ampleur, largeur, force, poussieres }) {
  const al = suite(29);
  const rayon = forme(peau);
  const L = trajets(nombre, rayon, al);
  const N = L.length * brins * POINTS * 2;
  const taille = { position: 3, aSuiv: 3, aN: 3, aB: 3, aInfo: 4, aBrin: 4 };
  const at = Object.fromEntries(Object.entries(taille).map(([k, s]) => [k, new Float32Array(N * s)]));
  const index = new Uint32Array(L.length * brins * (POINTS - 1) * 6);
  const T = new THREE.Vector3();
  const O = new THREE.Vector3();
  const B = new THREE.Vector3();
  let q = 0;
  let e = 0;
  for (const { pts, fond, eclat: vif, serre } of L) {
    const phase = al() * 6.283;
    const noeuds = 3 + Math.round(al() * 2);
    for (let b = 0; b < brins; b++) {
      const ang = (b / brins) * 6.283 + al() * 0.7;
      const amp = ampleur * serre * (0.4 + 0.8 * al());
      const eclat = vif * (b ? 0.35 + 0.45 * al() : 1);
      for (let i = 0; i < POINTS; i++) {
        const p = pts[i];
        const s = i < POINTS - 1 ? pts[i + 1] : p.clone().multiplyScalar(2).sub(pts[i - 1]);
        T.subVectors(s, p).normalize();
        O.set(p.x, 0, p.z - AXE);
        O.addScaledVector(T, -O.dot(T)).normalize();
        B.crossVectors(T, O);
        for (const cote of [-1, 1]) {
          p.toArray(at.position, q * 3);
          s.toArray(at.aSuiv, q * 3);
          O.toArray(at.aN, q * 3);
          B.toArray(at.aB, q * 3);
          at.aInfo.set([i / (POINTS - 1), phase, noeuds, cote], q * 4);
          at.aBrin.set([Math.cos(ang) * amp, Math.sin(ang) * amp, eclat, fond], q * 4);
          q++;
        }
        if (i) {
          const k = q - 4;
          index.set([k, k + 1, k + 2, k + 2, k + 1, k + 3], e);
          e += 6;
        }
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  for (const k in at) geo.setAttribute(k, new THREE.BufferAttribute(at[k], taille[k]));
  geo.setIndex(new THREE.BufferAttribute(index, 1));

  const fenetre = { depthTest: false, stencilWrite: true, stencilRef: FENETRE, stencilFunc: THREE.EqualStencilFunc };
  const commun = { ...uniforms, uForce: { value: force }, uLarge: { value: largeur } };
  const TOURNE = /* glsl */ `
    uniform float uTime;
    uniform float uReveal;
    uniform vec2 uBas;
    // Lent va-et-vient autour de l'axe : les plans glissent les uns devant les autres.
    vec3 tourne(vec3 p, float phase) {
      float a = 0.16 * sin(uTime * 0.17 + phase), c = cos(a), s = sin(a), z = p.z - ${AXE};
      return vec3(p.x * c + z * s, p.y, ${AXE} - p.x * s + z * c);
    }
    // 0 au fond de la tête, 1 juste derrière le verre.
    float avant(vec3 vue, vec3 centre, float e) { return smoothstep(-0.2, 0.2, (vue.z - centre.z) / e); }
  `;
  const lignes = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({
      uniforms: commun,
      ...fusion,
      ...fenetre,
      side: THREE.DoubleSide,
      vertexShader:
        HEAD_GLSL +
        TOURNE +
        /* glsl */ `
        uniform vec2 uEcran;
        uniform float uLarge;
        attribute vec3 aSuiv;
        attribute vec3 aN;
        attribute vec3 aB;
        attribute vec4 aInfo; // avancement, phase, contacts, côté du ruban
        attribute vec4 aBrin; // écart (normale, binormale), éclat, profondeur (1 = contre la peau)
        uniform vec4 uOeil[2];
        uniform sampler2D uTons;
        uniform vec4 uPlan;
        varying float vA;
        varying float vCote;
        varying float vDemi;
        varying float vVif;
        uniform float uClair;
        float onde(float s) { return sin(3.14159 * aInfo.z * s - uTime * 0.3 + aInfo.y); }
        vec3 place(vec3 c, float s) {
          float w = onde(s);
          c += aN * aBrin.x * w + aB * aBrin.y * w;
          c.y += 0.006 * sin(uTime * 0.35 + s * 6.0 + aInfo.y);
          return tourne(c, aInfo.y);
        }
        void main() {
          float s = aInfo.x;
          vec3 p = place(position, s), q = place(aSuiv, s + 1.0 / ${(POINTS - 1).toFixed(1)});
          float y = p.y;
          // Le regard et les traits restent dégagés : les lignes pâlissent en passant derrière.
          float libre = 1.0;
          for (int i = 0; i < 2; i++) libre *= mix(0.06, 1.0, smoothstep(0.7, 1.5, length((p.xy - uOeil[i].xy) / vec2(0.062, 0.04))));
          float trait = texture2D(uTons, (p.xy - uPlan.xy) / uPlan.zw).r;
          trait = mix(1.0, smoothstep(0.3, 0.8, trait), step(0.0, p.z));
          vec3 z = normalize(vec3(p.x, 0.0, p.z - ${AXE})), z2 = z;
          headPose(p, z);
          headPose(q, z2);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec4 a = projectionMatrix * mv;
          vec4 mq = modelViewMatrix * vec4(q, 1.0);
          vec4 b = projectionMatrix * mq;
          vec2 pas = (b.xy / b.w - a.xy / a.w) * uEcran;
          vec2 dir = normalize(pas + 1e-5);
          // Vue par la pointe, une ligne se tasserait en un point brillant : elle s'efface.
          float file = smoothstep(0.12, 0.5, length(pas) * a.w / (length(mq.xyz - mv.xyz) * projectionMatrix[1][1] * uEcran.y));
          float pres = avant(mv.xyz, modelViewMatrix[3].xyz, length(modelViewMatrix[1].xyz));
          float w = onde(s);
          float contact = exp(-w * w * 24.0);
          // Même lumière que le visage : plus claire du côté de la lampe.
          vec3 vn = normalize(normalMatrix * z);
          float lum = 0.45 + 0.75 * clamp((dot(vn, vec3(-0.3015, 0.603, 0.7387)) + 0.3) / 1.1, 0.0, 1.0);
          lum = mix(lum, 1.0, 0.4 * uClair) * smoothstep(-0.15, 0.35, vn.z);
          float bouts = smoothstep(0.0, 0.18, s) * smoothstep(1.0, 0.82, s);
          // Petit à l'écran, le visage porterait trop de lignes : elles s'allègent avec lui.
          float grand = length(modelViewMatrix[1].xyz) * projectionMatrix[1][1] * uEcran.y * 0.5 / a.w;
          float leger = mix(0.5, 1.0, smoothstep(500.0, 1500.0, grand));
          // De face, le milieu du visage reste clair ; les lignes se lisent surtout sur ses côtés, où elles fuient.
          leger *= mix(1.15, 0.72, smoothstep(0.7, 0.98, vn.z));
          // Un éclat file le long de chaque ligne, avec sa traîne. À l'encre il reste discret : un trait court et sombre ferait une griffure.
          float d = fract(uTime * 0.075 + aInfo.y * 3.7) * 1.8 - 0.3 - s;
          float pouls = smoothstep(-0.05, 0.02, d) * exp(-max(d, 0.0) * 3.4);
          vVif = 0.55 * pouls + 0.45 * contact;
          vA = bouts * aBrin.z * mix(0.2, 1.0, pres * pres) * mix(0.45, 1.0, aBrin.w * aBrin.w) * mix(0.32 + 0.9 * pouls + 0.35 * contact, 0.62 + 0.3 * pouls, uClair) * lum * libre * leger * mix(0.25, 1.0, trait);
          vA *= file * smoothstep(uReveal, uReveal - 0.05, y) * smoothstep(uBas.x, uBas.y, y);
          vDemi = uLarge * mix(0.6, 1.0, pres) * (1.0 + 0.9 * contact);
          float large = vDemi + 0.7;
          a.xy += vec2(-dir.y, dir.x) * aInfo.w * large / uEcran * 2.0 * a.w;
          vCote = aInfo.w * large;
          gl_Position = a;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uInk;
        uniform vec3 uAccent;
        uniform float uForce;
        varying float vA;
        varying float vCote;
        varying float vDemi;
        varying float vVif;
        uniform float uClair;
        void main() {
          float a = clamp(vA * uForce * mix(1.0, 0.5, uClair) * smoothstep(vDemi + 0.7, vDemi - 0.35, abs(vCote)), 0.0, 1.0);
          vec3 c = mix(mix(uColor, uInk, uClair), uAccent, vVif * mix(0.55, 0.75, uClair));
          gl_FragColor = vec4(c * a, a);
        }`,
    })
  );
  lignes.renderOrder = 2.6;

  // Des poussières entre les lignes : elles donnent la profondeur quand la tête tourne.
  const pos = new Float32Array(poussieres * 3);
  const h = new Float32Array(poussieres);
  for (let i = 0; i < poussieres; i++) {
    const a = (al() * 2 - 1) * 2.4;
    const y = -0.34 + 0.72 * al();
    const r = rayon(a, y) * 0.95 * Math.sqrt(al());
    pos.set([Math.sin(a) * r, y, AXE + Math.cos(a) * r], i * 3);
    h[i] = al();
  }
  const gp = new THREE.BufferGeometry();
  gp.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  gp.setAttribute('aH', new THREE.BufferAttribute(h, 1));
  const points = new THREE.Points(
    gp,
    new THREE.ShaderMaterial({
      uniforms: commun,
      ...fusion,
      ...fenetre,
      vertexShader:
        HEAD_GLSL +
        TOURNE +
        /* glsl */ `
        uniform float uPx;
        uniform float uClair;
        attribute float aH;
        varying float vA;
        void main() {
          vec3 p = tourne(position, aH * 6.0), n = vec3(0.0, 0.0, 1.0);
          float y = p.y;
          headPose(p, n);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float pres = avant(mv.xyz, modelViewMatrix[3].xyz, length(modelViewMatrix[1].xyz));
          gl_PointSize = uPx * mix(1.3, 2.6, pres * aH);
          vA = mix(0.1, 0.6, pres) * (1.0 - 0.9 * uClair) * // à l'encre, elles feraient des taches
             (0.55 + 0.45 * sin(uTime * (0.4 + aH) + aH * 40.0)) * smoothstep(uReveal, uReveal - 0.05, y) * smoothstep(uBas.x, uBas.y, y);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uInk;
        uniform float uClair;
        varying float vA;
        void main() {
          float a = vA * smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5));
          gl_FragColor = vec4(mix(uColor, uInk, uClair) * a, a);
        }`,
    })
  );
  points.renderOrder = 2.6;
  for (const o of [lignes, points]) o.frustumCulled = false;
  return [lignes, points];
}
