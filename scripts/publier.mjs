/*
 * Envoie dist/ dans le dossier www/ de l'hébergement OVHcloud, en SFTP (connexion chiffrée).
 * npm run publier            construit le site, puis l'envoie. Le mot de passe est demandé par sftp : il n'est écrit nulle part.
 * npm run publier -- login   donne l'identifiant FTP. Sinon il est lu dans FTP_LOGIN, puis dans scripts/identifiant.local (jamais versionné).
 * npm run publier -- --essai montre les commandes sans rien envoyer.
 * Sur GitHub (.github/workflows/mise-en-ligne.yml), l'identifiant et le mot de passe viennent des secrets du dépôt : SSHPASS est alors rempli.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';

const LOCAL = 'scripts/identifiant.local'; // espace client OVHcloud > Hébergements > FTP - SSH
const SERVEUR = 'ftp.cluster129.hosting.ovh.net';
// Clé publique du serveur, relevée le 23/12/2026. L'envoi est refusé si un autre serveur répond à sa place.
// Si OVHcloud change sa clé : ssh-keyscan -t ed25519 ftp.cluster129.hosting.ovh.net
const CLE = 'scripts/serveur-ovh.cle';

const args = process.argv.slice(2);
const login = args.find((a) => !a.startsWith('--')) || process.env.FTP_LOGIN || (fs.existsSync(LOCAL) && fs.readFileSync(LOCAL, 'utf8').trim());
if (!/^[\w.-]+$/.test(login || '')) {
  console.error(`[publier] identifiant FTP absent : écris-le dans ${LOCAL}, ou lance npm run publier -- identifiant.`);
  process.exit(1);
}

if (!fs.existsSync('dist/index.html')) {
  console.error('[publier] dist/ est vide : lance d’abord npm run build.');
  process.exit(1);
}

const dossiers = [];
const fichiers = [];
const parcourir = (d) => {
  for (const e of fs.readdirSync(path.join('dist', d), { withFileTypes: true })) {
    const chemin = path.posix.join(d, e.name);
    if (e.isDirectory()) {
      dossiers.push(chemin);
      parcourir(chemin);
    } else if (chemin !== 'index.html') fichiers.push(chemin);
  }
};
parcourir('');

// « - » : un échec n'arrête pas l'envoi (le dossier existe déjà). « @ » : la commande n'est pas affichée.
const commandes = [
  // Les droits sont fixés ici : ceux envoyés par Windows font répondre 403 au serveur.
  ...dossiers.flatMap((d) => [`-@mkdir "www/${d}"`, `@chmod 755 "www/${d}"`]),
  ...fichiers.flatMap((f) => [`@put "dist/${f}" "www/${f}"`, `@chmod 644 "www/${f}"`]),
  // L'accueil part en dernier, sous un autre nom, puis prend sa place : il ne pointe jamais vers un fichier absent.
  // L'ancien accueil est gardé à côté de www/, hors du site.
  '@put "dist/index.html" "www/index.nouveau.html"',
  '@chmod 644 "www/index.nouveau.html"',
  '-@rm "index.precedent.html"',
  '-@rename "www/index.html" "index.precedent.html"',
  '@rename "www/index.nouveau.html" "www/index.html"',
  '@ls -la www',
];

console.log(`[publier] ${fichiers.length + 1} fichiers vers ${SERVEUR}:www/`);
if (args.includes('--essai')) {
  console.log(commandes.join('\n'));
  process.exit(0);
}

const liste = path.join(os.tmpdir(), `publier-${process.pid}.txt`);
fs.writeFileSync(liste, commandes.join('\n') + '\n');
process.on('exit', () => fs.rmSync(liste, { force: true }));
// BatchMode=no doit précéder -b : sans lui, sftp ne demanderait pas le mot de passe.
const sftp = ['-o', 'BatchMode=no', '-o', `UserKnownHostsFile=${CLE}`, '-o', 'StrictHostKeyChecking=yes', '-b', liste, `${login}@${SERVEUR}`];

// Sans personne au clavier (GitHub) : le mot de passe passe par l'environnement, jamais par la ligne de commande.
if (process.env.SSHPASS) {
  const r = spawnSync('sshpass', ['-e', 'sftp', ...sftp], { stdio: ['ignore', 'inherit', 'inherit'] });
  console.log(r.status === 0 ? '[publier] en ligne.' : `[publier] échec (${r.error?.message || `code ${r.status}`}).`);
  process.exit(r.status ?? 1);
}

// Le serveur coupe la connexion si l'invite attend trop : on ne se connecte qu'une fois le mot de passe prêt.
for (let essai = 1; essai <= 5; essai++) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  await rl.question('[publier] Prépare ton mot de passe FTP, puis appuie sur Entrée pour te connecter. ');
  rl.close();
  console.log('[publier] Tape ou colle le mot de passe (clic droit), puis Entrée. Rien ne s’affiche : c’est normal.');
  console.log('[publier] Ensuite, les lignes « mkdir … Failure » sont normales : ces dossiers existent déjà.');
  const r = spawnSync('sftp', sftp, { stdio: 'inherit' });
  if (r.status === 0) {
    console.log('[publier] en ligne.');
    process.exit(0);
  }
  console.error('[publier] envoi interrompu : lis le message ci-dessus. Nouvel essai.');
}
process.exit(1);
