/*
 * Tout ce qui est « fil » :
 *  - les cheveux : 1 700 mèches fines posées sur la coiffure sculptée. Direction et clarté viennent des photos,
 *    comme les cheveux fous qui dépassent. Chacune est doublée de quelques fibres ;
 *  - les lignes volantes : des brins qui tournent autour du buste, s'écartent, se touchent et s'écartent encore.
 *    Là où ils se touchent, un point de lumière glisse le long du fil.
 *
 * Les trajets sont calculés d'avance et rangés dans public/models/fils.bin :
 *  - en-tête Uint16 : mèches, points par mèche, fils, points par fil ;
 *  - Int16 (× 14000) : points des fils, puis premier point de chaque mèche ;
 *  - Int8 (× 2000) : pas d'un point de mèche au suivant ;
 *  - Uint8 : clarté de la mèche en chaque point, relevée sur les photos.
 * Repère du modèle. Sans ce fichier, le buste s'affiche sans fils.
 */
import * as THREE from 'three';
import { HEAD_GLSL, fusion } from './buste.js';

const ECHELLE = 14000;
const PAS = 2000;

export async function chargerFils(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    const [guides, pg, fils, pf] = new Uint16Array(buf, 0, 4);
    const nf = fils * pf * 3;
    const n16 = nf + guides * 3;
    const n8 = guides * (pg - 1) * 3;
    if (buf.byteLength !== 8 + n16 * 2 + n8 + guides * pg) return null;
    const v = new Int16Array(buf, 8, n16);
    const pas = new Int8Array(buf, 8 + n16 * 2, n8);
    // Rangement : toutes les mèches, puis tous les fils.
    const points = new Float32Array(guides * pg * 3 + nf);
    for (let k = 0; k < guides; k++)
      for (let c = 0; c < 3; c++) {
        let x = v[nf + k * 3 + c] / ECHELLE;
        points[k * pg * 3 + c] = x;
        for (let i = 1; i < pg; i++) points[(k * pg + i) * 3 + c] = x += pas[(k * (pg - 1) + i - 1) * 3 + c] / PAS;
      }
    for (let i = 0; i < nf; i++) points[guides * pg * 3 + i] = v[i] / ECHELLE;
    return { guides, pg, fils, pf, points, tons: new Uint8Array(buf, 8 + n16 * 2 + n8) };
  } catch {
    return null;
  }
}

// Hasard reproductible : la coiffure est la même à chaque visite.
const suite = (graine) => () => ((graine = (graine * 16807) % 2147483647) - 1) / 2147483646;

/* ---------- Cheveux ---------- */
function cheveux(d, uniforms, parGuide, force) {
  const al = suite(11);
  const n = d.guides * parGuide;
  const N = n * d.pg;
  const pos = new Float32Array(N * 3);
  const tan = new Float32Array(N * 3);
  const inf = new Float32Array(N * 3); // avancement 0..1, teinte propre au cheveu, clarté sur la photo
  const index = new Uint32Array(n * (d.pg - 1) * 2);
  const g = (k, i, c) => d.points[(k * d.pg + i) * 3 + c];
  let q = 0;
  let e = 0;
  for (let b = 0; b < parGuide; b++)
    for (let k = 0; k < d.guides; k++) {
      // La première fibre suit exactement la mèche de la photo ; les autres l'épaississent.
      const ec = b ? 0.02 : 0;
      const jx = (al() - 0.5) * ec, jy = (al() - 0.5) * ec, jz = (al() - 0.5) * ec;
      const teinte = al();
      const onde = al() * 6.28;
      const court = b ? 0.72 + 0.28 * al() : 1;
      const start = q;
      for (let i = 0; i < d.pg; i++, q++) {
        const s = i / (d.pg - 1);
        const u = Math.min(d.pg - 1.001, s * court * (d.pg - 1));
        const j = Math.floor(u);
        const f = u - j;
        const serre = (1 - 0.72 * s) + 0.12 * Math.sin(s * 7 + onde);
        const jit = [jx, jy, jz];
        for (let c = 0; c < 3; c++) pos[q * 3 + c] = g(k, j, c) * (1 - f) + g(k, j + 1, c) * f + jit[c] * serre;
        inf[q * 3] = s;
        inf[q * 3 + 1] = teinte;
        inf[q * 3 + 2] = (d.tons[k * d.pg + j] * (1 - f) + d.tons[k * d.pg + j + 1] * f) / 255;
        if (i) (index[e++] = q - 1), (index[e++] = q);
      }
      for (let i = 0; i < d.pg; i++) {
        const a = start + Math.max(0, i - 1);
        const z = start + Math.min(d.pg - 1, i + 1);
        for (let c = 0; c < 3; c++) tan[(start + i) * 3 + c] = pos[z * 3 + c] - pos[a * 3 + c];
      }
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(tan, 3)); // tangente du cheveu
  geo.setAttribute('aInfo', new THREE.BufferAttribute(inf, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uForce: { value: force } },
    ...fusion,
    vertexShader:
      HEAD_GLSL +
      /* glsl */ `
      // Tout l'éclairage se calcule ici, une fois par point de mèche : le faire pour chaque pixel de chaque cheveu
      // coûtait plus cher que tout le reste du buste.
      uniform vec3 uColor;
      uniform vec3 uInk;
      uniform vec3 uFond;
      uniform float uClair;
      uniform float uReveal;
      uniform float uForce;
      attribute vec3 aInfo;
      varying vec4 vTeinte;
      void main() {
        vec3 p = position, t = normal;
        vec3 r = normalize(position - vec3(0.0, 0.25, -0.03));
        vec3 p2 = p;
        headPose(p, t);
        headPose(p2, r);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        t = normalize(normalMatrix * t);
        r = normalize(normalMatrix * r);
        vec3 v = normalize(-mv.xyz);
        vec3 cle = normalize(vec3(0.0, 0.7, 0.71)); // la même source que buste.js, un peu plus haute
        // Reflet d'un cheveu (Kajiya-Kay) : une bande de lumière en travers des mèches.
        vec3 demi = normalize(cle + v);
        float th = dot(t, demi);
        float brillant = pow(sqrt(max(0.0, 1.0 - th * th)), 90.0);
        float th2 = th + 0.14 + 0.1 * (aInfo.y - 0.5);
        float brillant2 = pow(sqrt(max(0.0, 1.0 - th2 * th2)), 26.0);
        float tl = dot(t, cle);
        float diffus = sqrt(max(0.0, 1.0 - tl * tl));
        float jour = smoothstep(-0.35, 0.85, dot(r, cle));
        float contre = pow(1.0 - abs(dot(r, v)), 3.0);
        // La clarté de la photo mène ; la lumière du studio et les reflets l'accompagnent quand la tête tourne.
        float ton = aInfo.z * aInfo.z * (3.0 - 2.0 * aInfo.z);
        float I = 0.02 + (0.04 + 0.4 * ton) * (0.3 + 0.7 * diffus * jour) * (0.7 + 0.6 * aInfo.y) + (brillant * 0.12 + brillant2 * 0.07 * aInfo.y) * jour + contre * 0.09;
        float a = uForce * smoothstep(1.0, 0.75, aInfo.x) * smoothstep(0.0, 0.14, aInfo.x);
        a *= smoothstep(uReveal, uReveal - 0.03, position.y);
        // Sombre : fibres claires sur une masse noire. Clair : fibres d'encre, éclaircies par le reflet.
        vec3 nuit = uFond * 0.6 + uColor * I;
        vec3 jourC = mix(uInk, vec3(0.93), clamp(I * 0.8, 0.0, 0.7));
        vTeinte = vec4(mix(nuit, jourC, uClair) * a, a);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vTeinte;
      void main() {
        gl_FragColor = vTeinte;
      }`,
  });
  const o = new THREE.LineSegments(geo, mat);
  o.renderOrder = 4;
  o.frustumCulled = false;
  return o;
}

/* ---------- Lignes volantes ---------- */
function volants(d, uniforms, { brins, ampleur, largeur, force = 1 }) {
  const al = suite(23);
  const base = d.guides * d.pg;
  const P = d.pf;
  const n = d.fils * brins;
  const N = n * P * 2;
  const A = { position: 3, aSuiv: 3, aN: 3, aB: 3, aInfo: 4, aBrin: 3 };
  const at = Object.fromEntries(Object.entries(A).map(([k, s]) => [k, new Float32Array(N * s)]));
  const index = new Uint32Array(n * (P - 1) * 6);
  const pt = (f, i) => new THREE.Vector3().fromArray(d.points, (base + f * P + Math.min(P - 1, Math.max(0, i))) * 3);
  let q = 0;
  let e = 0;
  const B = new THREE.Vector3();
  // Repère le long d'un fil : vers l'extérieur du buste tant que c'est possible, sinon la direction voisine.
  const reperes = (f) => {
    const T = Array.from({ length: P }, (_, i) => new THREE.Vector3().subVectors(pt(f, i + 1), pt(f, i - 1)).normalize());
    const O = [];
    const pose = (i, avant) => {
      const c = pt(f, i);
      const o = new THREE.Vector3(c.x, 0.15 * c.y, c.z).normalize();
      o.addScaledVector(T[i], -o.dot(T[i]));
      const w = avant ? THREE.MathUtils.smoothstep(o.length(), 0.35, 0.8) : 1;
      o.normalize();
      if (avant) o.multiplyScalar(w).addScaledVector(avant, w < 1 ? 1.2 - w : 0.2);
      O[i] = o.addScaledVector(T[i], -o.dot(T[i])).normalize();
    };
    const m = P >> 1;
    pose(m);
    for (let i = m + 1; i < P; i++) pose(i, O[i - 1]);
    for (let i = m - 1; i >= 0; i--) pose(i, O[i + 1]);
    return { T, O };
  };
  for (let f = 0; f < d.fils; f++) {
    const phase = al() * 6.28;
    const noeuds = 4 + Math.round(al() * 2);
    const rep = reperes(f);
    for (let b = 0; b < brins; b++) {
      const ang = (b / brins) * Math.PI * 2 + al() * 0.7;
      const amp = ampleur * (0.45 + 0.75 * al());
      const eclat = b === 0 ? 1 : 0.45 + 0.4 * al();
      for (let i = 0; i < P; i++) {
        const c = pt(f, i);
        const s = pt(f, i + 1);
        const T = rep.T[i];
        const O = rep.O[i];
        B.crossVectors(T, O);
        if (i === P - 1) s.copy(c).addScaledVector(T, 0.01);
        for (const cote of [-1, 1]) {
          c.toArray(at.position, q * 3);
          s.toArray(at.aSuiv, q * 3);
          O.toArray(at.aN, q * 3);
          B.toArray(at.aB, q * 3);
          at.aInfo.set([i / (P - 1), phase, noeuds, cote * largeur], q * 4);
          at.aBrin.set([Math.cos(ang) * amp, Math.sin(ang) * amp, eclat], q * 3);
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
  for (const k in A) geo.setAttribute(k, new THREE.BufferAttribute(at[k], A[k]));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const vertexShader =
    HEAD_GLSL +
    /* glsl */ `
    uniform float uTime;
    uniform vec2 uEcran;
    attribute vec3 aSuiv;
    attribute vec3 aN;
    attribute vec3 aB;
    attribute vec4 aInfo; // avancement, phase, contacts, côté du ruban × largeur
    attribute vec3 aBrin; // écart maximal (normale, binormale), éclat
    varying float vContact;
    varying float vS;
    varying float vCote;
    varying float vEclat;
    varying float vY;
    varying float vPortee;
    // Tous les brins d'un fil partagent la même onde : quand elle s'annule, ils se touchent.
    float onde(float s) { return sin(3.14159 * aInfo.z * s - uTime * 0.32 + aInfo.y); }
    vec3 place(vec3 c, float s) {
      float env = 0.45 + 1.5 * pow(abs(2.0 * s - 1.0), 2.0);
      float w = onde(s) * env;
      float flotte = 0.012 * sin(uTime * 0.5 + s * 9.0 + aInfo.y);
      return c + aN * (abs(aBrin.x * w) + flotte) + aB * aBrin.y * w;
    }
    void main() {
      float s = aInfo.x;
      vec3 p = place(position, s), q = place(aSuiv, s + 1.0 / ${(P - 1).toFixed(1)});
      vY = p.y;
      vec3 z = vec3(0.0, 0.0, 1.0), z2 = z;
      headPose(p, z);
      headPose(q, z2);
      vec4 a = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      vec4 b = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
      vec2 dir = (b.xy / b.w - a.xy / a.w) * uEcran;
      dir = normalize(dir + 1e-5);
      float w = onde(s);
      vContact = exp(-w * w * 26.0) * smoothstep(0.02, 0.12, s) * smoothstep(0.98, 0.88, s);
      float large = abs(aInfo.w) * (1.0 + 1.3 * vContact) + 0.6;
      a.xy += vec2(-dir.y, dir.x) * sign(aInfo.w) * large / uEcran * 2.0 * a.w;
      vCote = sign(aInfo.w) * large;
      vS = s;
      vEclat = aBrin.z;
      // Distance au buste, à l'écran : les lignes s'éteignent avant d'atteindre les textes.
      float loin = abs((modelViewMatrix * vec4(p, 1.0)).x - modelViewMatrix[3].x) / length(modelViewMatrix[1].xyz);
      vPortee = 1.0 - smoothstep(0.34, 0.46, loin) * mix(0.94, 0.72, smoothstep(-0.2, 0.05, p.y));
      gl_Position = a;
    }`;
  const fragmentShader = /* glsl */ `
    uniform float uDerriere;
    uniform vec3 uColor;
    uniform vec3 uInk;
    uniform vec3 uAccent;
    uniform float uClair;
    uniform float uTime;
    uniform float uReveal;
    uniform float uForce;
    varying float vContact;
    varying float vS;
    varying float vCote;
    varying float vEclat;
    varying float vY;
    varying float vPortee;
    void main() {
      float demi = 0.5 + 1.1 * vContact;
      float bord = smoothstep(demi + 0.7, demi - 0.3, abs(vCote));
      float bouts = smoothstep(0.0, 0.2, vS) * smoothstep(1.0, 0.8, vS);
      float pouls = pow(0.5 + 0.5 * sin(6.2832 * (vS * 1.3 - uTime * 0.07)), 10.0);
      float a = bord * bouts * uForce * (vEclat * (0.34 + 0.4 * pouls) + 0.75 * vContact) * smoothstep(uReveal, uReveal - 0.05, vY);
      a *= (smoothstep(-0.52, -0.34, vY) * 0.75 + 0.25) * vPortee;
      vec3 c = mix(mix(uColor, uInk, uClair), uAccent, 0.35 * pouls + 0.5 * vContact * (1.0 - uClair));
      // Vus à travers le verre : nets dans le tissu et le cou, absents derrière le visage, où ils ressembleraient à des griffures.
      a = clamp(a * mix(1.0, mix(1.0, 0.0, smoothstep(-0.22, -0.12, vY)), uDerriere), 0.0, 1.0);
      gl_FragColor = vec4(c * a, a);
    }`;
  const make = (force, depthTest, ordre) => {
    const o = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...uniforms, uForce: { value: force }, uDerriere: { value: depthTest ? 0 : 1 } }, vertexShader, fragmentShader, ...fusion, depthTest, side: THREE.DoubleSide }));
    o.renderOrder = ordre;
    o.frustumCulled = false;
    return o;
  };
  // Derrière le buste : dessinés avant lui, on les devine à travers le verre. Devant : par-dessus.
  return [make(1.4 * force, false, 1), make(0.9 * force, true, 5)];
}

export function createFils(d, uniforms, reglages) {
  return [cheveux(d, uniforms, reglages.fibres, reglages.cheveux), ...volants(d, uniforms, reglages)];
}
