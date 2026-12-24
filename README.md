# CV interactif de Mathias Fourrer

En ligne : **https://mathias-fourrer.fr**

Une page qui défile autour d'un buste 3D : yeux, t-shirt et cheveux gris, peau de verre (`src/buste.js`) derrière laquelle
volent des lignes (`src/flux.js`). D'autres lignes l'entourent, s'écartent et se touchent (`src/fils.js`). Il se déplace d'une section à l'autre, tourne sur lui-même,
et son regard reste sur le visiteur. Des icônes tournent autour de lui ; celles de la catégorie, de l'étape
ou du projet affiché viennent se ranger devant, avec leur nom.

Style minimaliste : texte, buste, et une toile de studio animée : plis de lumière lents, teintes qui changent au fil de la page (`src/fond.js`), poussières (`src/sprites.js`).

Fluidité : les icônes flottantes et les poussières sont peintes dans la toile du buste (`src/sprites.js`), et rien n'est mesuré dans la page pendant le défilement (`src/scroll.js`). Si l'appareil ne suit pas, le buste est dessiné un peu moins fin, par paliers (`src/layout.js` > `FLUIDITE`).
L'en-tête (`src/entete.js`) est une pastille centrée et bordée. En haut de page, elle montre toutes les sections ; pendant la lecture, elle se replie
sur le nom de la section, qui roule quand on en change. Au survol, au clavier ou au toucher, elle se redéplie. Son contour se trace à mesure que la page est lue.
Sur l'accueil, le nom passe derrière la tête (`corps` et `corpsClair` dans `src/layout.js` règlent ce que le buste cache). Deux modes, sombre et clair : le site suit l'appareil, et le bouton
de l'en-tête permet de changer (le choix est retenu). En clair, le buste est dessiné à l'encre.

Sections, et ce que le défilement y anime (`src/scroll.js`) :

- **Accueil** : l'offre, Licence en apprentissage, et la médaille.
- **Recherche** : le texte s'éclaire mot à mot, puis la carte de France se trace et les trajets partent de Normandie (`src/france.js`).
- **Expérience** : l'année tourne comme un compteur ; la première place est libre, c'est celle de l'entreprise.
- **WorldSkills** : le bronze monte le long du buste.
- **À propos** : une séance photo. À chaque qualité, un nouvel angle (`PLANS` dans `src/layout.js`) ; le buste traverse l'écran, le mot passe derrière lui et se comporte comme ce qu'il dit (`GESTES`).
- **Compétences**, puis **IA** : icônes en orbite, deux lignes de grands mots qui glissent derrière le buste.
- **Projets** : l'infrastructure du projet d'équipe s'assemble couche par couche, puis un fil relie les réalisations, étape par étape.
- **Loisirs** : le buste les joue l'un après l'autre (`POSES` dans `src/layout.js`).

Page à part : `mannequinat.html`. Le lien vers elle n'apparaît dans Loisirs que si `mannequinat.photos` contient des photos.

Sur téléphone, le buste s'efface quand un long texte passe devant le visage (`passages`, dans `src/scroll.js`).

La page ne se recharge jamais seule : si l'appareil reprend la carte graphique, le buste revient sur place, ou laisse son image fixe (`surveillerToile`, dans `src/main.js`).
En revanche, `npm run dev` recharge la page à chaque fichier modifié : c'est normal, et propre au développement.

Vite · Three.js. Police : Instrument Sans (hébergée avec le site).

Le texte du CV est écrit dans le HTML au moment de la construction (`src/page.js`, appelé par
`vite.config.js`) : Google et les visiteurs sans JavaScript lisent tout.

## Modifier le contenu

Tout est dans **`content.js`** : textes, compétences, expériences, projets, loisirs, recherche, contact, couleurs.
Un texte `[À COMPLÉTER : …]` s'affiche encadré en pointillés tant qu'il n'est pas remplacé. Dans les listes (offre, recherche,
points d'une expérience), la ligne reste invisible sur le site et dans le PDF tant qu'elle n'est pas remplie.

Après une modification, refaire le CV en PDF (une page A4 ; ses textes courts sont dans `content.js` > `pdf`) :

```powershell
npm run pdf
```

Page mannequinat : déposer les photos dans `public/images/` et les lister dans `mannequinat.photos`.
Tant que la liste est vide, la page annonce le book et demande à Google de ne pas la référencer.

Icônes : `icone: 'python'` affiche `src/icones/python.svg`. Pour en ajouter une, déposer un fichier SVG
dans ce dossier. Sans fichier, les initiales s'affichent.

Trajet et taille du buste, transparence, densité des cheveux, lignes volantes, icônes : `src/layout.js` (commenté).

## Lancer en local

Il faut [Node.js](https://nodejs.org) 20.19 ou plus récent.

```powershell
npm install
```

```powershell
npm run dev
```

Puis ouvrir l'adresse affichée (http://localhost:5173).

Tests (en local uniquement) : ajouter `?test=reduit` à l'adresse pour le mode « mouvement réduit »,
`?test=sans3d` pour simuler un appareil sans WebGL.

## Changer le modèle 3D

Remplacer `public/models/model.glb`. S'il dépasse 5 Mo, il est compressé automatiquement
au prochain `npm run dev` ou `npm run build` (l'original est gardé dans `models-source/`, non publié).
Forcer la compression : `npm run compress`. Sans fichier, une forme provisoire s'affiche.

Le modèle actuel est fabriqué par une suite de scripts, à partir du corps humain anatomique de MakeHuman (domaine public, CC0) :
visage ajusté à des photos par des repères mesurés, bras baissés, t-shirt drapé par une simulation de tissu, coiffure
poussée mèche par mèche, puis ombres cuites. Il ne contient aucune texture. Quatre matières, reconnues par leur nom : `peau`, `oeil`, `tissu`, `cheveux`.
La couleur des sommets porte la lumière reçue et les zones utiles (lèvres, sourcils, racines des cheveux).
Un autre modèle fonctionne aussi : il est rendu en entier avec la matière de la peau.

`public/models/fils.bin` contient les trajets des mèches et des lignes volantes, calculés pour ce modèle précis (format décrit dans `src/fils.js`).
`public/models/visage.webp` donne les tons gris du visage (sourcils, paupières, lèvres), posés de face sur la peau. Avec un autre modèle, elle est ignorée.
**Avec un autre modèle, supprimer ce fichier** : le buste s'affiche alors sans fils, au lieu de les montrer à côté de la tête.

Les images `public/images/buste.webp` et `buste-clair.webp` (une par mode) remplacent le buste sur les appareils
sans 3D. Si le modèle change, les remplacer par des captures du nouveau buste, sur fond transparent, et refaire `public/images/partage.jpg` (1200 × 630, aperçu du lien sur LinkedIn et ailleurs).

Hors du dépôt : `models-source/` (originaux et scripts du buste), `notes/`, `sauvegarde/`.

Icônes : Simple Icons (CC0), Devicon (MIT), Lucide (ISC). Les logos restent la propriété de leurs marques.

## Mettre en ligne

**Chaque envoi sur la branche `main` met le site à jour** : GitHub construit le site, l'envoie chez OVHcloud en SFTP, puis vérifie
que la page en ligne est bien la nouvelle (`.github/workflows/mise-en-ligne.yml`).

```powershell
git add -A
```

```powershell
git commit -m "Ce qui a changé"
```

```powershell
git push
```

À régler une seule fois, sur GitHub : *Settings > Secrets and variables > Actions*, deux secrets, `FTP_LOGIN` et `FTP_PASSWORD`.
Sans eux, GitHub construit le site mais n'envoie rien. La clé du serveur est vérifiée à chaque envoi (`scripts/serveur-ovh.cle`).

Référencement : titre, description, données de la personne et plan du site sont écrits à la construction (`vite.config.js`, `src/page.js` > `structuredData`),
à partir de `content.js`. Après chaque envoi, `scripts/annoncer.mjs` prévient Bing et les moteurs qui s'en servent (IndexNow) ; le fichier
`public/<32 caractères>.txt` est la clé de cette annonce, publique par principe : ne pas le supprimer. Google suit le plan du site déclaré dans la Search Console.

Sans passer par GitHub, depuis l'ordinateur (le mot de passe est demandé, l'identifiant est lu dans `scripts/identifiant.local`) :

```powershell
npm run publier
```

L'ancien accueil reste sur l'hébergement, hors du site, sous le nom `index.precedent.html`. Les anciens fichiers de `www/assets/` ne sont pas
effacés : moins d'un Mo par version, sur 100 Mo. À vider une fois par an, en gardant les plus récents.

`public/.htaccess` règle la redirection HTTPS, les en-têtes de sécurité et le cache. Il ne fonctionne que sur un
serveur Apache, comme l'hébergement web d'OVHcloud. Pour tester la version construite avec ces en-têtes : `npm run preview`.
