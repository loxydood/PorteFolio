/*
 * Compresse public/models/model.glb s'il dépasse 5 Mo.
 * Lancé automatiquement avant `npm run dev` et `npm run build`.
 * `npm run compress` force la compression quelle que soit la taille.
 *
 * L'original est gardé dans models-source/ (non publié).
 * Géométrie : meshopt, sans simplification si possible (tout le détail est gardé),
 * sinon simplifiée par paliers. Textures : WebP 2048 px (1024 px au dernier palier).
 */
import { existsSync, statSync, mkdirSync, copyFileSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const model = join(root, 'public', 'models', 'model.glb');
const backupDir = join(root, 'models-source');
const backup = join(backupDir, 'model.original.glb');
const LIMIT = 5 * 1024 * 1024;
const force = process.argv.includes('--force');
const mb = (b) => (b / 1024 / 1024).toFixed(2) + ' Mo';

if (!existsSync(model)) {
  console.log('[modèle] public/models/model.glb absent : la forme provisoire sera affichée.');
  process.exit(0);
}

const size = statSync(model).size;
if (size <= LIMIT && !force) {
  console.log(`[modèle] ${mb(size)} : pas de compression nécessaire.`);
  process.exit(0);
}

const bin = join(root, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
if (!existsSync(bin)) {
  console.warn('[modèle] gltf-transform introuvable (lance `npm install`). Modèle laissé tel quel.');
  process.exit(0);
}

mkdirSync(backupDir, { recursive: true });
// Un modèle de plus de 5 Mo vient d'être déposé : il devient l'original, le précédent est gardé à côté.
if (size > LIMIT) {
  if (existsSync(backup)) renameSync(backup, join(backupDir, `model.precedent-${Date.now()}.glb`));
  copyFileSync(model, backup);
} else if (!existsSync(backup)) copyFileSync(model, backup);

const tmp = model + '.tmp.glb';
const run = (ratio, textureSize) => {
  console.log(`[modèle] ${mb(size)} → compression (géométrie ${Math.round(ratio * 100)} %, textures ${textureSize} px)…`);
  execFileSync(
    process.execPath,
    [
      bin,
      'optimize', backup, tmp,
      '--compress', 'meshopt',
      ...(ratio < 1 ? ['--simplify-ratio', String(ratio), '--simplify-error', '0.001'] : ['--simplify', 'false']),
      '--texture-compress', 'webp', '--texture-size', String(textureSize),
    ],
    { stdio: 'inherit' }
  );
  return statSync(tmp).size;
};

try {
  // Du plus détaillé au plus léger : on s'arrête au premier palier sous 5 Mo.
  let out = run(1, 2048);
  if (out > LIMIT) out = run(0.5, 2048);
  if (out > LIMIT) out = run(0.3, 1024);
  try {
    renameSync(tmp, model);
  } catch {
    // Windows : fichier ouvert ailleurs (serveur de dev) → copie puis suppression.
    copyFileSync(tmp, model);
    rmSync(tmp);
  }
  console.log(`[modèle] Terminé : ${mb(out)} (original gardé dans models-source/).`);
} catch (err) {
  if (existsSync(tmp)) rmSync(tmp);
  console.warn('[modèle] Compression impossible, modèle laissé tel quel :', err.message);
}
