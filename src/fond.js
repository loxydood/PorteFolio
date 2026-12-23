/*
 * Fond animé : une toile de studio. De grands plis de lumière glissent lentement, comme un tissu tendu ;
 * un halo suit le buste. Les teintes changent doucement au fil de la page. (Les poussières sont dans sprites.js.)
 *
 * Les plis sont dessinés en très petit (un pixel sur six) puis agrandis : le flou est voulu, le coût presque nul.
 * Sans WebGL, le halo en CSS (style.css > .halo) prend le relais.
 * Mouvement réduit : tout reste immobile.
 */
const REDUCTION = 6;

const SOMMETS = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const PLIS = /* glsl */ `
  precision highp float;
  uniform vec2 uTaille;
  uniform vec2 uBuste; // centre du buste, en part de la hauteur
  uniform float uTemps;
  uniform float uPage; // avancement dans la page, 0 à 1
  uniform float uClair;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float bruit(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec2 p = gl_FragCoord.xy / uTaille.y;
    float t = uTemps * 0.028;
    // Le tissu se tord un peu, puis se plisse en biais.
    vec2 q = p + vec2(0.0, -uPage * 1.6);
    vec2 w = vec2(bruit(q * 1.3 + t), bruit(q * 1.3 + vec2(5.2, 1.3) - t));
    float a = 0.62 + 0.5 * sin(uPage * 5.0);
    float f = dot(q, vec2(cos(a), sin(a))) * 1.5 + 1.25 * bruit(q * 0.9 + w * 1.1 + t * 0.7);
    float large = 0.5 + 0.5 * sin(f * 6.2832);
    float fin = 0.5 + 0.5 * sin(f * 15.0 + w.x * 5.0);
    float pli = pow(large, 2.2) * 0.8 + pow(fin, 3.0) * 0.2 * large;
    // Lumière du studio : autour du buste, plus une lampe haute à gauche.
    float d = length((p - uBuste) * vec2(0.8, 1.0));
    float halo = exp(-d * d * 1.5);
    float haut = exp(-pow(length(p - vec2(0.05 * uTaille.x / uTaille.y, 1.1)), 2.0) * 1.3);
    float lum = 0.3 + 0.8 * halo + 0.35 * haut;
    float chaud = smoothstep(0.45, 0.85, bruit(q * 0.8 + vec2(9.0, 3.0) - t * 0.5));
    vec3 nuit = vec3(0.036, 0.043, 0.044)
      + mix(vec3(0.080, 0.150, 0.138), vec3(0.150, 0.108, 0.086), chaud) * pli * lum
      + vec3(0.030, 0.070, 0.112) * (1.0 - large) * w.y * lum
      + vec3(0.022, 0.034, 0.031) * halo;
    vec3 jour = vec3(0.972, 0.976, 0.975)
      - vec3(0.125, 0.082, 0.092) * pli * (0.45 + 0.65 * lum)
      - vec3(0.075, 0.052, 0.022) * (1.0 - large) * w.y
      - vec3(-0.035, 0.018, 0.055) * chaud * pli;
    gl_FragColor = vec4(mix(nuit, jour, uClair), 1.0);
  }`;

function toile(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  let dessin = gl && preparer(canvas, gl);
  if (!dessin) return null;
  // Carte graphique reprise puis rendue par l'appareil : on prépare de nouveau le dessin, sans recharger la page.
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    dessin = null;
    canvas.style.visibility = 'hidden';
  });
  canvas.addEventListener('webglcontextrestored', () => {
    dessin = preparer(canvas, gl);
    canvas.style.visibility = dessin ? '' : 'hidden';
  });
  return (...a) => dessin?.(...a);
}

function preparer(canvas, gl) {
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, PLIS]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['uTaille', 'uBuste', 'uTemps', 'uPage', 'uClair'].map((k) => [k, gl.getUniformLocation(prog, k)]));
  gl.viewport(0, 0, canvas.width, canvas.height);
  return (w, h, bx, by, temps, page, clair) => {
    const W = Math.ceil(w / REDUCTION);
    const H = Math.ceil(h / REDUCTION);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
      gl.viewport(0, 0, W, H);
    }
    gl.uniform2f(u.uTaille, W, H);
    gl.uniform2f(u.uBuste, bx / h, 1 - by / h);
    gl.uniform1f(u.uTemps, temps);
    gl.uniform1f(u.uPage, page);
    gl.uniform1f(u.uClair, clair);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export function createFond(el) {
  const halo = el.querySelector('.halo');
  const plis = toile(el.querySelector('.toile'));
  el.classList.toggle('avec-toile', !!plis);
  el.style.setProperty('--grain', `url(${grain()})`);

  let signature = '';

  function update({ pose, clock, page, vw, vh, motion }) {
    if (!motion) {
      const s = [vw, vh, pose.clair.toFixed(2), pose.cx.toFixed(0), page.toFixed(2)].join();
      if (s === signature) return;
      signature = s;
    }
    if (plis) plis(vw, vh, pose.cx, pose.cy, motion ? clock : 40, page, pose.clair);
    else halo.style.transform = `translate3d(${pose.cx.toFixed(1)}px, ${(pose.cy - pose.s * 0.12).toFixed(1)}px, 0)`;
  }
  return { update };
}

// Grain très léger : sans lui, un dégradé aussi doux montre des paliers.
function grain() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < 0.5 ? 0 : 255;
    d.data[i + 3] = Math.random() * 7;
  }
  g.putImageData(d, 0, 0);
  return c.toDataURL();
}
