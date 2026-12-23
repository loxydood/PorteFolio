/*
 * Après une mise en ligne : le site affiché est-il bien celui qui vient d'être construit ?
 * node scripts/verifier.mjs   compare l'accueil et ses fichiers à dist/.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import content from '../content.js';

const adresse = content.reglages.adresse;
const empreinte = (b) => createHash('sha256').update(b).digest('hex');
const accueil = fs.readFileSync('dist/index.html');
const fichiers = [...new Set([...accueil.toString().matchAll(/(?:src|href)="\.\/((?:assets|images|models)\/[^"]+)"/g)].map((m) => m[1])), content.modele.fichier, content.contact.cvPdf].filter((f) => f && fs.existsSync(`dist/${f}`));

const lire = async (chemin) => {
  const r = await fetch(`${adresse}/${chemin}?v=${Date.now()}`, { headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`${chemin || 'accueil'} : code ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
};

for (let essai = 1; ; essai++) {
  try {
    if (empreinte(await lire('')) !== empreinte(accueil)) throw new Error('l’accueil en ligne n’est pas encore le nouveau');
    for (const f of fichiers) if (empreinte(await lire(f)) !== empreinte(fs.readFileSync(`dist/${f}`))) throw new Error(`${f} diffère`);
    console.log(`[verifier] ${adresse} : accueil et ${fichiers.length} fichiers identiques à la construction.`);
    break;
  } catch (e) {
    if (essai === 6) {
      console.error(`[verifier] ${e.message}`);
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 8000));
  }
}
