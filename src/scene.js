/*
 * Le buste, sur une toile transparente placée entre le nom géant et les textes.
 * Une matière translucide (buste.js), des cheveux et des lignes volantes (fils.js).
 * La tête tourne indépendamment des épaules.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { createMaterials, busteMeshes } from './buste.js';
import { chargerFils, createFils } from './fils.js';
import { createFlux } from './flux.js';
import { createSprites, createPoussieres } from './sprites.js';
import { FLUIDITE } from './layout.js';

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'));
  } catch {
    return false;
  }
}

const rad = THREE.MathUtils.degToRad;

// L'appareil est placé comme pour les photos : même recul (en hauteurs de buste), tête au repos à la même inclinaison.
// De plus loin ou de plus bas, le visage s'élargit et ne ressemble plus.
const RECUL = 2.36;
const REPOS = 4.6;
const DEMI = 1.587; // demi-hauteur de la scène, en unités 3D

const toFloat = (attr) => {
  const out = new Float32Array(attr.count * attr.itemSize);
  for (let i = 0; i < attr.count; i++) for (let c = 0; c < attr.itemSize; c++) out[i * attr.itemSize + c] = attr.getComponent(i, c);
  return new THREE.BufferAttribute(out, attr.itemSize);
};

export function createScene(canvas, { lines, metal, metalClair, accent, accentClair, leger }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 5, 14);

  const mats = createMaterials();
  const u = mats.uniforms;
  // Les shaders écrivent la couleur telle quelle : on la garde en sRGB.
  const srgb = (hex) => new THREE.Color(hex).convertLinearToSRGB();
  const white = srgb(lines.couleur);
  const bronze = srgb(metal || lines.couleur);
  const ink = srgb(lines.encre);
  const bronzeInk = srgb(metalClair || lines.encre);
  const vert = srgb(accent || lines.couleur);
  const vertClair = srgb(accentClair || lines.encre);
  u.uAccent = { value: vert.clone() };
  const nuit = srgb(lines.fond);
  const papier = srgb(lines.fondClair);

  // holder (place à l'écran) > spinner (rotation) > maillages normalisés
  const holder = new THREE.Group();
  const spinner = new THREE.Group();
  holder.add(spinner);
  scene.add(holder);
  u.uDefile = { value: 0 };
  if (leger) u.uBas.value.set(-0.5, -0.28); // sur mobile, le texte commence sous les épaules
  const sprites = createSprites(u);
  scene.add(sprites.groupe, createPoussieres(u, leger));

  let ratio = 0.766; // largeur / hauteur du buste
  let orientation = 0;
  let pitch = 0;

  // Géométrie ramenée à une hauteur de 1, centrée sur l'axe du cou : les shaders calculent dans ce repère.
  // Cadrage du modèle : hauteur visible, sommet des cheveux, axe de rotation, largeur des épaules.
  const CADRE = { hauteur: 2.0033, haut: 1.0367, axe: -0.1, epaules: 1.95 };
  function mount(object, fils) {
    spinner.clear();
    const wrap = new THREE.Group();
    wrap.rotation.set(pitch, orientation, 0, 'YXZ');
    wrap.add(object);
    wrap.updateMatrixWorld(true);

    const parts = [];
    let rep = null;
    object.traverse((o) => {
      if (!o.isMesh) return;
      const g = new THREE.BufferGeometry();
      const at = o.geometry.attributes;
      g.setAttribute('position', toFloat(at.position));
      if (at.normal) g.setAttribute('normal', toFloat(at.normal));
      const n = g.attributes.position.count;
      g.setAttribute('uv', at.uv ? toFloat(at.uv) : new THREE.BufferAttribute(new Float32Array(n * 2), 2));
      g.setAttribute('aTon', at.color ? toFloat(at.color) : new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
      if (at.tangent) {
        const t = toFloat(at.tangent);
        const fil = new Float32Array(n * 3);
        const m = new THREE.Matrix3().setFromMatrix4(o.matrixWorld);
        const v = new THREE.Vector3();
        for (let i = 0; i < n; i++) v.set(t.getX(i), t.getY(i), t.getZ(i)).applyMatrix3(m).normalize().toArray(fil, i * 3);
        g.setAttribute('aFil', new THREE.BufferAttribute(fil, 3));
      }
      g.setIndex(o.geometry.index || [...Array(n).keys()]);
      if (!g.attributes.normal) g.computeVertexNormals();
      g.applyMatrix4(o.matrixWorld);
      if (o.material.userData?.yeux) rep = o.material.userData;
      parts.push([g, ['peau', 'oeil', 'tissu', 'cheveux'].includes(o.material.name) ? o.material.name : 'peau']);
    });
    const box = new THREE.Box3();
    for (const [g] of parts) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position));
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    if (rep) {
      size.set(CADRE.epaules, CADRE.hauteur, 1);
      center.set(0, CADRE.haut - CADRE.hauteur / 2, CADRE.axe);
    }
    const s = 1 / (size.y || 1);
    ratio = size.x * s;
    if (rep) rep.yeux.forEach(([x, y, z, r], i) => u.uOeil.value[i].set((x - center.x) * s, (y - center.y) * s, (z - center.z) * s, r * s));

    if (rep?.plan && tonsVisage) {
      u.uTons.value = tonsVisage;
      const [x0, x1, y0, y1] = rep.plan;
      u.uPlan.value.set((x0 - center.x) * s, (y0 - center.y) * s, (x1 - x0) * s, (y1 - y0) * s);
    }
    if (rep) u.uMire.value = (rep.ouverture[2] - rep.yeux[0][1]) / rep.yeux[0][3] - 0.035 - 0.8 * Math.tan(rad(REPOS));
    for (const [g, nom] of parts) {
      g.translate(-center.x, -center.y, -center.z);
      g.scale(s, s, s);
      spinner.add(...busteMeshes(g, mats, nom));
    }
    if (rep?.plan) {
      u.uVerre.value = 1;
      spinner.add(...createFlux(u, parts.find(([, nom]) => nom === 'peau')[0], leger ? lines.visage.mobile : lines.visage.ordinateur));
    }
    if (fils) {
      const versBuste = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-center.x, -center.y, -center.z)).multiply(wrap.matrixWorld);
      const p = new THREE.Vector3();
      for (let k = 0; k < fils.points.length; k += 3) p.fromArray(fils.points, k).applyMatrix4(versBuste).toArray(fils.points, k);
      spinner.add(...createFils(fils, u, { ...lines, fibres: leger ? lines.fibres.mobile : lines.fibres.ordinateur, brins: leger ? 4 : lines.brins, force: leger ? 0.6 : 1 }));
    }
  }

  function placeholder() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 24), new THREE.MeshStandardMaterial()));
    return g;
  }

  // Tons du visage : une image en gris, posée de face sur la peau. Elle ne vaut que pour le modèle qui en donne la place (plan).
  let tonsVisage = null;
  function chargerTons(url) {
    return new Promise((fin) =>
      new THREE.TextureLoader().load(
        url,
        (t) => {
          t.anisotropy = leger ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
          t.generateMipmaps = true;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          renderer.initTexture(t);
          fin(t);
        },
        undefined,
        () => fin(null) // sans elle, la peau reste unie
      )
    );
  }

  function loadModel(url, onProgress) {
    const tons = chargerTons(url.replace(/[^/]+$/, 'visage.webp'));
    const fils = chargerFils(url.replace(/[^/]+$/, 'fils.bin'));
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
    loader.setDRACOLoader(draco);
    loader.setMeshoptDecoder(MeshoptDecoder);
    return new Promise((resolve) => {
      loader.load(
        url,
        async (gltf) => {
          tonsVisage = await tons;
          mount(gltf.scene, await fils);
          warmUp();
          resolve({ ok: true });
        },
        (e) => onProgress?.(e.loaded, e.total),
        (err) => {
          console.info('[cv] Modèle introuvable ou illisible, forme provisoire affichée.', err?.message || '');
          mount(placeholder());
          warmUp();
          resolve({ ok: false });
        }
      );
    });
  }

  // Compile les matériaux avant l'ouverture : pas d'à-coup au premier affichage.
  function warmUp() {
    renderer.compile(scene, camera);
  }

  let vw = 0;
  let vh = 0;
  let finesse = 1; // baisse par paliers si l'appareil ne suit pas (main.js)
  function resize(w, h, f = finesse) {
    vw = w;
    vh = h;
    finesse = f;
    // Écran standard : on dessine plus fin que l'écran puis on réduit, pour des contours et des fils nets.
    const dpr = Math.min(window.devicePixelRatio || 1, vw < 768 ? 1.5 : 2);
    const plafond = Math.sqrt(FLUIDITE.pixels / (vw * vh));
    renderer.setPixelRatio(Math.max(0.75, Math.min(Math.max(dpr, 1.35), plafond) * finesse));
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    u.uAspect.value = camera.aspect;
    u.uPx.value = renderer.getPixelRatio();
    u.uEcran.value.set(vw, vh);
  }

  /*
   * pose : cx, cy (centre du buste) et s (hauteur), en pixels ; corps, tete, tangage en degrés ;
   * trace 0..1 (apparition de bas en haut à l'ouverture) ; teinte 0..1 (couleur de la médaille) ;
   * clair 0..1 (mode sombre : lumière ; mode clair : encre).
   */
  function render(pose, clock, mouse, motion, defile = 0) {
    const px = (2 * DEMI) / vh; // unités 3D par pixel
    const taille = pose.s * px;
    holder.scale.setScalar(taille);
    camera.position.z = RECUL * taille;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(DEMI / camera.position.z));
    camera.near = camera.position.z - taille * 0.75; // plans serrés : profondeur précise, sans scintillement
    camera.far = camera.position.z + taille * 0.75;
    camera.updateProjectionMatrix();
    // Le buste reste face à l'appareil : c'est l'image qu'on décale, il ne se déforme donc pas au bord de l'écran.
    camera.projectionMatrix.elements[8] = 1 - (2 * pose.cx) / vw;
    camera.projectionMatrix.elements[9] = (2 * pose.cy) / vh - 1;
    spinner.rotation.y = rad(pose.corps);
    holder.rotation.z = rad(pose.roulis || 0);

    const breath = motion ? Math.sin(clock * 1.1) * 0.35 : 0;
    u.uHead.value.set(rad(pose.tete), rad(pose.tangage + REPOS + breath));
    // Regard fixe : quand le visage tourne, les yeux restent sur le visiteur, tant que l'œil le permet.
    const tour = THREE.MathUtils.euclideanModulo(pose.corps + pose.tete + 180, 360) - 180;
    const borne = Math.abs(tour) > 90 ? 0 : Math.max(-24, Math.min(24, tour));
    u.uRegard.value.set(-Math.tan(rad(borne)) * 0.8, Math.tan(rad(pose.tangage + REPOS + breath)) * 0.8);
    u.uReveal.value = -0.62 + pose.trace * 1.37;
    u.uTime.value = clock * lines.vitesse;
    u.uDefile.value = defile;
    u.uPetit.value = 1 - THREE.MathUtils.smoothstep(pose.s, 420, 760);
    u.uFlash.value = pose.flash || 0;
    // La peau garde sa couleur neutre : le bronze la gagne de bas en haut, dans le shader.
    u.uTeinte.value = pose.teinte || 0;
    u.uNeutre.value.lerpColors(white, ink, pose.clair || 0);
    u.uMetal.value.lerpColors(bronze, bronzeInk, pose.clair || 0);
    u.uColor.value.lerpColors(white, bronze, pose.teinte || 0);
    u.uInk.value.lerpColors(ink, bronzeInk, pose.teinte || 0);
    u.uAccent.value.lerpColors(vert, vertClair, pose.clair || 0).lerp(u.uClair.value > 0.5 ? bronzeInk : bronze, pose.teinte || 0);
    u.uClair.value = pose.clair || 0;
    u.uFond.value.lerpColors(nuit, papier, pose.clair || 0);
    u.uCorps.value = lines.corps + (lines.corpsClair - lines.corps) * (pose.clair || 0);
    u.uMouse.value.set(mouse ? mouse.nx : -9, mouse ? mouse.ny : -9);

    renderer.render(scene, camera);
  }

  return {
    sprites,
    loadModel,
    resize,
    render,
    get ratio() {
      return ratio;
    },
    setOrientation(deg, tiltDeg = 0) {
      orientation = rad(deg || 0);
      pitch = rad(tiltDeg || 0);
    },
  };
}
