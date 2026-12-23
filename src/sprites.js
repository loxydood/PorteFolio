/*
 * Icônes et poussières, dessinées dans la même toile que le buste.
 *
 * Chaque icône était un calque de la page, restylé à chaque image : une soixantaine de calques, le plus gros frein
 * au défilement. Ici, elles sont rangées une fois dans une planche, puis peintes par la carte graphique d'un seul trait,
 * derrière le buste ou devant lui. Seules les icônes mises en avant (nom, pastille) restent des éléments de page.
 */
import * as THREE from 'three';
import { fusion } from './buste.js';
import { ICONES } from './layout.js';

const CASE = 128; // taille d'une case de la planche, en pixels ; elle représente les 54 px de la pastille
const POUSSIERES = { ordinateur: 70, mobile: 32 };

// Dessine chaque icône une fois. liste : [{ svg, lettres, taille }]
async function planche(liste) {
  const cote = Math.ceil(Math.sqrt(liste.length));
  const c = document.createElement('canvas');
  c.width = c.height = cote * CASE;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  await document.fonts?.ready;
  await Promise.all(
    liste.map(async ({ svg, lettres, taille }, i) => {
      const x = ((i % cote) + 0.5) * CASE;
      const y = (Math.floor(i / cote) + 0.5) * CASE;
      const t = (taille / 54) * CASE;
      if (!svg) {
        g.font = `600 ${(17.6 / 54) * CASE}px ${getComputedStyle(document.body).fontFamily}`;
        g.fillText(lettres, x, y);
        return;
      }
      const img = new Image();
      const xmlns = svg.includes('xmlns=') ? '' : ' xmlns="http://www.w3.org/2000/svg"';
      img.src = `data:image/svg+xml,${encodeURIComponent(svg.replace(/<svg([^>]*)>/, (_, a) => `<svg${xmlns}${a.replace(/\s(width|height)="[^"]*"/g, '')} width="${t}" height="${t}">`))}`;
      try {
        await img.decode();
        g.drawImage(img, x - t / 2, y - t / 2, t, t);
      } catch {
        console.info('[cv] Icône illisible :', i);
      }
    })
  );
  const carte = new THREE.CanvasTexture(c);
  carte.flipY = false;
  carte.colorSpace = THREE.NoColorSpace;
  carte.minFilter = THREE.LinearMipmapLinearFilter;
  return { carte, cote };
}

const points = (geo, mat, ordre) => {
  const o = new THREE.Points(geo, mat);
  o.frustumCulled = false;
  o.renderOrder = ordre;
  return o;
};

export function createSprites(uniforms) {
  const hex = (c) => new THREE.Color(c).convertLinearToSRGB();
  const u = { ...uniforms, uPlanche: { value: null }, uCote: { value: 1 }, uSombre: { value: hex(ICONES.couleur) }, uJour: { value: hex(ICONES.couleurClair) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    ...fusion,
    depthTest: false,
    vertexShader: /* glsl */ `
      uniform vec2 uEcran;
      uniform float uPx;
      attribute vec3 aInfo; // taille en pixels, opacité, case
      varying vec2 vInfo;
      void main() {
        vInfo = aInfo.yz;
        gl_Position = vec4(position.x / uEcran.x * 2.0 - 1.0, 1.0 - position.y / uEcran.y * 2.0, 0.0, 1.0);
        gl_PointSize = aInfo.x * uPx;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uPlanche;
      uniform float uCote;
      uniform float uClair;
      uniform vec3 uSombre;
      uniform vec3 uJour;
      varying vec2 vInfo;
      void main() {
        float i = floor(vInfo.y + 0.5);
        vec2 c = vec2(mod(i, uCote), floor(i / uCote));
        float a = texture2D(uPlanche, (c + gl_PointCoord) / uCote).a * vInfo.x;
        gl_FragColor = vec4(mix(uSombre, uJour, uClair) * a, a);
      }`,
  });
  const cotes = [];
  function preparer(liste) {
    for (const ordre of [-1, 7]) {
      const geo = new THREE.BufferGeometry();
      const pos = new THREE.BufferAttribute(new Float32Array(liste.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
      const info = new THREE.BufferAttribute(new Float32Array(liste.length * 3), 3).setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', pos).setAttribute('aInfo', info).setDrawRange(0, 0);
      const objet = points(geo, mat, ordre);
      objet.visible = false;
      cotes.push({ objet, geo, pos, info, n: 0 });
      groupe.add(objet);
    }
    return planche(liste).then(({ carte, cote }) => {
      u.uPlanche.value = carte;
      u.uCote.value = cote;
      sprites.pret = true;
    });
  }

  const groupe = new THREE.Group();
  const sprites = {
    groupe,
    pret: false,
    preparer,
    debut: () => cotes.forEach((c) => (c.n = 0)),
    poser(devant, x, y, echelle, opacite, cas) {
      const c = cotes[devant ? 1 : 0];
      c.pos.setXYZ(c.n, x, y, 0);
      c.info.setXYZ(c.n++, 54 * echelle, opacite, cas);
    },
    fin() {
      for (const c of cotes) {
        c.objet.visible = c.n > 0;
        c.geo.setDrawRange(0, c.n);
        c.pos.needsUpdate = c.info.needsUpdate = c.n > 0;
      }
    },
  };
  return sprites;
}

/*
 * Poussières : quelques points flottants. Chacun a une profondeur : plus il est proche, plus il est grand et rapide.
 * Tout le mouvement est calculé par la carte graphique.
 */
export function createPoussieres(uniforms, leger) {
  const n = leger ? POUSSIERES.mobile : POUSSIERES.ordinateur;
  const pos = new Float32Array(n * 3);
  const info = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos.set([Math.random(), Math.random(), Math.random() ** 1.7], i * 3);
    info.set([0.16 + Math.random() * 0.34, Math.random() * 6.28, 0.25 + Math.random() * 0.45], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aInfo', new THREE.BufferAttribute(info, 3));
  const mat = new THREE.ShaderMaterial({
    uniforms,
    ...fusion,
    depthTest: false,
    vertexShader: /* glsl */ `
      uniform vec2 uEcran;
      uniform float uPx;
      uniform float uTime;
      uniform float uDefile;
      uniform vec2 uMouse;
      uniform float uClair;
      attribute vec3 aInfo; // opacité, phase, rythme
      varying float vA;
      varying float vR;
      void main() {
        float z = position.z, d = 0.3 + z;
        vec2 m = uMouse.x < -5.0 ? vec2(0.0) : uMouse;
        float x = position.x * (uEcran.x + 40.0) + sin(uTime * 0.13 * d + aInfo.y) * 26.0 - m.x * 14.0 * z - 20.0;
        float y = position.y * (uEcran.y + 40.0) - uTime * 7.0 * d - uDefile * uEcran.y * 0.16 * d + m.y * 10.0 * z;
        y = mod(y, uEcran.y + 40.0) - 20.0;
        // Elles s'effacent pendant le changement de mode.
        float force = abs(uClair - 0.5) * (uClair > 0.5 ? 1.1 : 2.0);
        vA = aInfo.x * force * (0.62 + 0.38 * sin(uTime * aInfo.z + aInfo.y));
        vR = (0.55 + z * 1.5) * uPx;
        gl_Position = vec4(x / uEcran.x * 2.0 - 1.0, 1.0 - y / uEcran.y * 2.0, 0.0, 1.0);
        gl_PointSize = 2.0 * vR + 2.0;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uClair;
      varying float vA;
      varying float vR;
      void main() {
        float r = length(gl_PointCoord - 0.5) * (2.0 * vR + 2.0);
        float a = vA * clamp(vR + 0.5 - r, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(0.894, 0.937, 0.922), vec3(0.114, 0.227, 0.204), step(0.5, uClair)) * a, a);
      }`,
  });
  return points(geo, mat, -2);
}
