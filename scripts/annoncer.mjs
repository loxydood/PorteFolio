/*
 * Après une mise en ligne : prévient les moteurs de recherche que le site a changé (protocole IndexNow).
 * Bing le lit, et avec lui DuckDuckGo, Yahoo, Ecosia et Qwant, qui reprennent ses résultats ; Yandex et Seznam aussi.
 * Google n'utilise pas ce protocole : il suit le plan du site déclaré dans la Search Console.
 * node scripts/annoncer.mjs            lit les adresses dans dist/sitemap.xml et les annonce.
 * node scripts/annoncer.mjs --essai    montre ce qui serait envoyé, sans rien envoyer.
 *
 * La clé est le fichier public/<32 caractères>.txt. Elle est publique : elle prouve que l'annonce vient bien du site.
 */
import fs from 'node:fs';
import content from '../content.js';

const adresse = content.reglages.adresse;
const cle = fs.readdirSync('public').find((f) => /^[0-9a-f]{32}\.txt$/.test(f))?.slice(0, -4);
const plan = fs.existsSync('dist/sitemap.xml') ? fs.readFileSync('dist/sitemap.xml', 'utf8') : '';
const urlList = [...plan.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!adresse || !cle || !urlList.length) {
  console.error('[annoncer] il manque l’adresse du site, la clé ou dist/sitemap.xml : rien n’est envoyé.');
  process.exit(1);
}
const corps = { host: new URL(adresse).host, key: cle, keyLocation: `${adresse}/${cle}.txt`, urlList };
if (process.argv.includes('--essai')) console.log(JSON.stringify(corps, null, 2));
else {
  const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify(corps), signal: AbortSignal.timeout(20000) });
  console.log(`[annoncer] ${urlList.length} adresses envoyées, réponse ${r.status} (200 ou 202 : acceptées).`);
  if (!r.ok) process.exit(1);
}
