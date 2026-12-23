/*
 * ============================================================
 *  TOUT LE CONTENU DU SITE EST ICI.
 *
 *  C'est un CV : le site dit ce que je sais faire, il n'explique pas le métier.
 *
 *  Ce qui manque s'écrit « [À COMPLÉTER : …] ». Le site affiche alors
 *  l'indication, encadrée en pointillés : tu repères tout d'un coup d'œil.
 *
 *  Pour ajouter une compétence, une expérience, un projet… :
 *  copie un bloc { … }, colle-le à la suite et modifie-le.
 *  Pour en retirer un : supprime son bloc.
 *
 *  ICÔNES : « icone » est le nom d'un fichier de src/icones/, sans « .svg »
 *  (python, debian, shield, wifi…). Pour en ajouter une, dépose un .svg dans
 *  ce dossier (logos : simpleicons.org, symboles : lucide.dev).
 *  Sans icône, le site affiche les premières lettres du nom.
 *
 *  Après une modification : « npm run pdf » refait le CV en PDF.
 * ============================================================
 */

export default {
  /* ---------- Réglages généraux et référencement ---------- */
  reglages: {
    // Adresse du site, avec https:// et sans barre à la fin (ex. 'https://exemple.fr').
    // Elle sert à Google : adresse officielle, plan du site, aperçu de partage. '' = pas encore connue.
    adresse: 'https://mathias-fourrer.fr',
    // Titre et description affichés dans Google et dans les aperçus de lien.
    titreOnglet: 'Mathias Fourrer cherche une Licence en apprentissage : systèmes, réseaux et cybersécurité',
    description:
      'Mathias Fourrer, apprenti à la DGFiP, cherche une entreprise pour sa Licence en apprentissage dès août 2027. Mobilité nationale. BTS SIO SISR, 3e aux WorldSkills Normandie.',
    langue: 'fr',
    // Couleur d'accent (format #RRGGBB) : celle de tes yeux. La seconde, plus foncée, sert au mode clair.
    accent: '#A9CFC4',
    accentClair: '#2B6B5C',
  },

  /* ---------- Buste 3D ---------- */
  modele: {
    // Fichier dans public/models/. S'il est absent, une forme provisoire s'affiche.
    fichier: 'models/model.glb',
    // Si le buste ne regarde pas l'écran au départ, ajuste ce nombre (en degrés : 90, 180, -90…).
    orientation: 0,
    // Inclinaison avant (en degrés) : redresse une tête qui regarde trop haut ou trop bas.
    inclinaison: 1.5,
  },

  /* ---------- Accueil ---------- */
  identite: {
    prenom: 'Mathias',
    nom: 'Fourrer',
    metier: 'Systèmes, réseaux et cybersécurité',
    // Intitulé de poste lu par Google (non affiché).
    poste: 'Technicien informatique de proximité en apprentissage',
    // Ton offre, affichée en grand sur la première page (et en tête du PDF).
    offre: {
      titre: 'Je cherche l’entreprise de ma Licence',
      but: 'En apprentissage, en systèmes, réseaux et cybersécurité',
      details: [
        { nom: 'Début', texte: 'Août 2027' },
        { nom: 'Durée', texte: 'Un an, trois possibles' },
        { nom: 'Mobilité', texte: 'Nationale' },
      ],
    },
    phrase: 'Aujourd’hui apprenti à la DGFiP, en BTS SIO. Demain, de nouveaux horizons.',
    bouton: 'Me contacter',
  },

  /* ---------- Recherche : juste après l'accueil ---------- */
  recherche: {
    titre: 'De nouveaux horizons',
    nav: 'Recherche',
    // Le texte s'éclaire mot après mot pendant le défilement.
    texte:
      'J’ai 20 ans et je suis apprenti à la DGFiP, le temps de mon BTS SIO. Pour la suite, je cherche une entreprise qui accompagne mes études : une Licence en apprentissage, avec des missions techniques. J’arriverai avec deux ans de terrain : des utilisateurs, un parc, des serveurs, un réseau. Et si nous travaillons bien ensemble, je poursuis jusqu’au Master en cybersécurité.',
    lignes: [
      { nom: 'Contrat', texte: 'Apprentissage, en Licence (Bac+3)' },
      { nom: 'Domaine', texte: 'Systèmes, réseaux et cybersécurité' },
      { nom: 'Durée', texte: 'Un an, trois ans possibles' },
      { nom: 'Conditions', texte: 'Ouvertes, à négocier avec vous' },
    ],
    bouton: 'Me proposer un contrat',
    // La carte se dessine pendant le défilement. Villes : [nom, longitude, latitude, côté du nom (g ou d)].
    carte: {
      titre: 'Mobilité nationale',
      texte: 'Je vis en Normandie et je peux m’installer dans toute la France, selon le poste proposé.',
      depart: ['Caen', -0.37, 49.18, 'g'],
      villes: [
        ['Paris', 2.35, 48.86, 'd'],
        ['Lille', 3.06, 50.63, 'd'],
        ['Rennes', -1.68, 48.11, 'g'],
        ['Nantes', -1.55, 47.22, 'g'],
        ['Strasbourg', 7.75, 48.58, 'g'],
        ['Dijon', 5.04, 47.32, 'd'],
        ['Bordeaux', -0.58, 44.84, 'd'],
        ['Lyon', 4.84, 45.76, 'd'],
        ['Toulouse', 1.44, 43.6, 'g'],
        ['Marseille', 5.37, 43.3, 'g'],
        ['Nice', 7.26, 43.7, 'g'],
      ],
    },
    // La première année est celle du contrat cherché ; les deux suivantes sont une possibilité.
    trajet: [
      { quand: 'Août 2027', nom: 'Licence' },
      { quand: '2028', nom: 'Master 1' },
      { quand: '2029', nom: 'Master 2' },
    ],
  },

  /* ---------- À propos de moi : une qualité par écran ---------- */
  apropos: {
    nav: 'À propos',
    // Les deux morceaux s'affichent de chaque côté du visage.
    gauche: 'À propos',
    droite: 'de moi',
    // geste : comment le mot bouge pendant le défilement (src/scroll.js > GESTES).
    //   patient, calme, curieux, passionne, rigoureux, equipier
    liste: [
      {
        nom: 'Patient',
        geste: 'patient',
        texte: 'Un problème qui résiste, je le reprends depuis le début, une piste après l’autre. Et face à quelqu’un de bloqué, je prends le temps.',
        icones: [{ nom: 'Support N2', icone: 'headset' }],
      },
      {
        nom: 'Calme',
        geste: 'calme',
        texte: 'Plus ça presse, plus je suis méthodique. Je teste, je note, j’agis. Ça m’a servi aux WorldSkills, face au chronomètre.',
        icones: [{ nom: '3e en Normandie', icone: 'medal' }],
      },
      {
        nom: 'Curieux',
        geste: 'curieux',
        texte: 'Toujours à la recherche d’une compétence ou d’une information de plus. Ce que je ne sais pas aujourd’hui, je l’ai compris demain.',
        icones: [
          { nom: 'Veille', icone: 'radar' },
          { nom: 'Lecture', icone: 'book-open' },
        ],
      },
      {
        nom: 'Passionné',
        geste: 'passionne',
        texte: 'Je pratique énormément chez moi : administration réseau, serveurs, projets personnels. J’y essaie tout ce que je ne tenterais jamais en production.',
        icones: [
          { nom: 'Réseau', icone: 'network' },
          { nom: 'Serveurs', icone: 'server' },
          { nom: 'Projets', icone: 'terminal' },
        ],
      },
      {
        nom: 'Rigoureux',
        geste: 'rigoureux',
        texte: 'Chaque intervention laisse une procédure claire. Celui qui passe après moi sait ce qui a changé, pourquoi, et comment revenir en arrière.',
        icones: [
          { nom: 'Procédures', icone: 'clipboard-list' },
          { nom: 'Comptes rendus', icone: 'file-text' },
        ],
      },
      {
        nom: 'Équipier',
        geste: 'equipier',
        texte: 'Au volley comme en projet, chacun tient son poste. Je dis ce que je fais, et je donne un coup de main à celui d’à côté.',
        icones: [
          { nom: 'Équipe', icone: 'users' },
          { nom: 'Volley', icone: 'volleyball' },
        ],
      },
    ],
  },

  /* ---------- Compétences (icônes flottantes autour du buste) ---------- */
  competences: {
    titre: 'Compétences',
    // exemple : le résumé.   pratique : ce que tu sais faire de tes mains.
    // vedette: true → l'icône flotte aussi autour du buste sur l'accueil et le contact.
    groupes: [
      {
        nom: 'Réseaux',
        exemple: 'Du plan d’adressage au dernier port, je monte un réseau d’entreprise et je prouve que chaque règle tient.',
        pratique: [
          'Switchs : VLAN, trunks, agrégats LACP, Spanning Tree',
          'Routeurs : routage inter-VLAN, OSPF, NAT et PAT',
          'Passerelle de secours en HSRP',
          'Deux sites reliés par un tunnel IPsec',
        ],
        liste: [
          { nom: 'Cisco', icone: 'cisco', vedette: true },
          { nom: 'HP', icone: 'hp' },
          { nom: 'Switchs', icone: 'router' },
          { nom: 'Wi-Fi', icone: 'wifi' },
          { nom: 'Wireshark', icone: 'wireshark' },
        ],
      },
      {
        nom: 'Systèmes',
        exemple: 'Windows Server et Debian, côte à côte, avec les services dont une entreprise a besoin chaque matin.',
        pratique: [
          'Active Directory, DNS et stratégies de groupe',
          'Comptes créés en masse avec PowerShell',
          'DHCP sur Debian, avec un serveur de secours',
          'Apache en HTTPS, charge répartie par HAProxy',
        ],
        liste: [
          { nom: 'Windows Server', icone: 'windows', vedette: true },
          { nom: 'Debian', icone: 'debian', vedette: true },
          { nom: 'Ubuntu', icone: 'ubuntu' },
          { nom: 'PowerShell', icone: 'powershell', vedette: true },
          { nom: 'Bash', icone: 'bash' },
        ],
      },
      {
        nom: 'Cybersécurité',
        exemple: 'J’attaque mon propre labo pour savoir quoi fermer chez vous. Toujours dans un cadre autorisé.',
        pratique: [
          'Ports : adresses MAC limitées, DHCP snooping',
          'Administration : SSH v2 par clés, dans son VLAN',
          'Filtrage : ACL étendues, pare-feu par zones',
          'Preuve : une capture avant, une capture après',
        ],
        liste: [
          { nom: 'Kali Linux', icone: 'kali', vedette: true },
          { nom: 'Parrot OS', icone: 'parrot' },
          { nom: 'Stormshield', icone: 'shield' },
          { nom: 'Palo Alto', icone: 'paloalto', vedette: true },
          { nom: 'Sophos', icone: 'shield-check' },
          { nom: 'Darktrace', icone: 'radar' },
        ],
      },
      {
        nom: 'Virtualisation',
        exemple: 'Une machine physique, des serveurs isolés, et des services que je peux détruire puis relancer en une minute.',
        pratique: [
          'Proxmox : machines, réseaux isolés, sauvegardes',
          'Docker : un service, sa base et ses volumes dans un fichier Compose',
          'Stockage : RAID, NAS, restauration testée',
        ],
        liste: [
          { nom: 'Proxmox', icone: 'proxmox', vedette: true },
          { nom: 'VMware', icone: 'vmware' },
          { nom: 'VirtualBox', icone: 'virtualbox' },
          { nom: 'Docker', icone: 'docker', vedette: true },
          { nom: 'TrueNAS', icone: 'truenas' },
        ],
      },
      {
        nom: 'Procédures',
        exemple: 'J’écris pour quelqu’un qui n’était pas là, un lundi matin, avec le téléphone qui sonne.',
        pratique: [
          'Une gestion des incidents en 23 étapes : rôles, priorités, délais',
          'Un guide d’installation DHCP, avec tests et retour arrière',
          'Un compte rendu par réalisation : but, configuration, preuve',
        ],
        liste: [
          { nom: 'Procédures', icone: 'clipboard-list' },
          { nom: 'ITIL 4', icone: 'layers' },
          { nom: 'ISO 27001', icone: 'lock' },
          { nom: 'RGPD', icone: 'scale' },
          { nom: 'GLPI', icone: 'headset' },
        ],
      },
      {
        nom: 'Intelligence artificielle',
        exemple: 'Mon outil de tous les jours. Elle propose vite, je vérifie tout, et je sais expliquer chaque ligne.',
        pratique: [
          'Mener un projet entier avec un assistant de code',
          'Relire une configuration ou un journal anonymisé',
          'Écrire un script, puis le tester en labo',
          'Vérifier chaque réponse avant de m’en servir',
        ],
        liste: [
          { nom: 'Claude Code', icone: 'bot', vedette: true },
          { nom: 'IA générative', icone: 'sparkles' },
          { nom: 'Automatisation', icone: 'terminal' },
        ],
      },
      {
        nom: 'Développement',
        exemple: 'Du script d’administration à l’application web, je sais lire le code et en écrire.',
        pratique: [
          'Automatiser une tâche en Python ou en PowerShell',
          'Construire un site ou une application en React',
          'Concevoir une base de données et ses droits d’accès',
        ],
        liste: [
          { nom: 'Python', icone: 'python', vedette: true },
          { nom: 'React', icone: 'react' },
          { nom: 'TypeScript', icone: 'typescript' },
          { nom: 'JavaScript', icone: 'javascript' },
          { nom: 'Supabase', icone: 'supabase' },
          { nom: 'C++', icone: 'cplusplus' },
        ],
      },
      {
        nom: 'Support et parc',
        exemple: 'Un poste prêt, un utilisateur qui comprend ce qui s’est passé, un ticket bien fermé.',
        pratique: [
          'Résoudre un incident de niveau 2',
          'Préparer une image et déployer des postes',
          'Tenir un inventaire à jour',
          'Expliquer sans jargon, en anglais aussi (B1)',
        ],
        liste: [
          { nom: 'Support N2', icone: 'headset' },
          { nom: 'Gestion de parc', icone: 'monitor' },
          { nom: 'Masterisation', icone: 'layers' },
          { nom: 'Office', icone: 'file-text' },
          { nom: 'Suite Adobe', icone: 'palette' },
          { nom: 'Anglais B1', icone: 'languages' },
        ],
      },
    ],
  },

  /* ---------- Intelligence artificielle : six chantiers concrets ---------- */
  ia: {
    nav: 'IA',
    titre: 'L’IA, mise au travail',
    phrase: 'Six chantiers que je peux ouvrir chez vous. Ce site a été construit avec elle.',
    regles: ['Aucune donnée sensible.', 'Rien en production sans test.'],
    // Six verbes : ils traversent l'écran derrière le buste, deux par ligne.
    usages: [
      { nom: 'Auditer', texte: 'Les configurations de vos switchs et routeurs, anonymisées, comparées à une liste de règles : SSH v2 seul, ports libres fermés, ACL cohérentes. Je vérifie chaque écart, puis je corrige.' },
      { nom: 'Surveiller', texte: 'Un script Python rassemble les journaux, un modèle hébergé sur place regroupe les anomalies. Le matin, dix lignes à lire au lieu de dix mille.' },
      { nom: 'Automatiser', texte: 'L’arrivée d’un salarié en une commande PowerShell : compte Active Directory, groupes, dossiers, fiche dans GLPI. Écrite avec elle, testée en labo.' },
      { nom: 'Documenter', texte: 'Un historique de commandes devient une procédure au format du service, retour arrière compris. Je relis, je complète, je publie.' },
      { nom: 'Dépanner', texte: 'Un assistant interne, nourri de vos procédures et de vos anciens tickets. Le support trouve la bonne fiche pendant l’appel, et rien ne sort de chez vous.' },
      { nom: 'Sensibiliser', texte: 'Une campagne de faux courriels piégés, décidée avec la direction. Puis cinq minutes pour expliquer, sans montrer personne du doigt.' },
    ],
    icones: [
      { nom: 'Claude Code', icone: 'bot' },
      { nom: 'IA générative', icone: 'sparkles' },
    ],
  },

  /* ---------- Parcours (le plus récent en premier) ---------- */
  parcours: {
    titre: 'Expérience',
    // La prochaine étape, affichée avant les autres : la place à prendre. suite: null = masquée.
    suite: {
      annee: 2027,
      dates: 'Dès août 2027',
      lieu: 'Votre entreprise ?',
      role: 'Licence en apprentissage. La place est libre.',
      bouton: 'La prendre',
      icones: [{ nom: 'Licence', icone: 'graduation-cap' }],
    },
    // « icones » : ce qui flotte autour du buste quand l'étape est à l'écran.
    // « annee » : l'année affichée en grand à côté de l'étape.
    liste: [
      {
        annee: 2025,
        dates: 'Depuis août 2025',
        lieu: 'Direction générale des Finances publiques',
        role: 'Technicien informatique de proximité, en apprentissage à Saint-Lô',
        points: [
          'Support utilisateur de niveau 2',
          'Gestion du parc informatique',
          'Maintenance des infrastructures d’un site de plusieurs centaines d’agents',
        ],
        icones: [
          { nom: 'Support N2', icone: 'headset' },
          { nom: 'Parc', icone: 'monitor' },
          { nom: 'Infrastructures', icone: 'server' },
        ],
      },
      {
        annee: 2024,
        dates: 'Juin 2024, sept.–oct. 2024, mars 2025',
        lieu: 'Cotral Lab',
        role: 'Trois stages, support et gestion de parc',
        points: [
          'Réseau local avec pare-feu et bornes Wi-Fi',
          'Installation, masterisation et dépannage de postes',
          'Mise en relation entre les clients et le support',
        ],
        icones: [
          { nom: 'Pare-feu', icone: 'shield' },
          { nom: 'Bornes Wi-Fi', icone: 'wifi' },
          { nom: 'Masterisation', icone: 'layers' },
        ],
      },
      {
        annee: 2023,
        dates: 'Juin–juillet 2023',
        lieu: 'SDIS 50',
        role: 'Stage au service informatique des sapeurs-pompiers de la Manche',
        points: ['Configuration de switchs, de PC et d’un NAS', 'Découverte d’un système réseau en service'],
        icones: [
          { nom: 'Switchs', icone: 'router' },
          { nom: 'NAS', icone: 'server' },
        ],
      },
    ],
    formation: {
      titre: 'Formation',
      liste: [
        {
          annee: 2025,
          dates: 'Depuis septembre 2025',
          lieu: 'BTS SIO, option SISR',
          role: 'CaenSup Sainte-Ursule, systèmes et réseaux, en cours',
          points: [],
          icones: [{ nom: 'BTS SIO, en cours', icone: 'graduation-cap' }],
        },
        {
          annee: 2022,
          dates: '2022–2025',
          lieu: 'Bac professionnel RISC, avec mention',
          role: 'Lycée Charles Tellier, réseaux informatiques et systèmes communicants',
          points: [],
          icones: [{ nom: 'Bac pro, mention', icone: 'school' }],
        },
        {
          annee: 2018,
          dates: '2018–2022',
          lieu: 'Brevet des collèges, avec mention',
          role: 'Collège Raymond Queneau',
          points: [],
          icones: [{ nom: 'Brevet, mention', icone: 'book-open' }],
        },
      ],
    },
  },

  /* ---------- WorldSkills : le buste prend la couleur de la médaille ---------- */
  distinction: {
    nav: 'WorldSkills',
    // Les deux morceaux s'affichent de chaque côté du visage.
    gauche: 'Médaille',
    droite: 'de bronze',
    metal: '#E3A878', // couleur du buste dans cette section, mode sombre
    metalClair: '#8A4B14', // la même en mode clair
    evenement: 'Troisième place aux WorldSkills Normandie',
    date: 'Compétition régionale, 49e édition, novembre 2026',
    epreuve: 'Administration des systèmes et des réseaux informatiques',
    // Ce que l'épreuve demande de savoir faire, et que tu as révisé.
    texte:
      'Côté systèmes : Active Directory, RAID, IIS, Apache, WireGuard, Docker. Côté réseaux : agrégats, Spanning Tree, HSRP, OSPF, NAT, VPN. Le tout contre la montre.',
    icones: [
      { nom: 'Systèmes', icone: 'server' },
      { nom: 'Réseaux', icone: 'network' },
    ],
  },

  /* ---------- Projets : ce que tu as monté, avec quoi, et comment ---------- */
  projets: {
    titre: 'Projets',
    // Le projet d'équipe : les couches s'assemblent pendant le défilement, de bas en haut. moi : ta part.
    equipe: {
      nom: 'L’infrastructure complète d’une entreprise',
      etat: 'Montée à dix',
      texte: 'Un cœur de réseau, quatre hyperviseurs, un domaine répliqué, des services internes. Chacun son rôle, un seul résultat.',
      apport: 'Ma part : le serveur intranet et sa base de données, de l’installation à la mise en service. Et l’un des hyperviseurs, que nous administrons à deux.',
      couches: [
        { nom: 'Réseau', tache: 'Plus de dix VLAN', icone: 'network' },
        { nom: 'Virtualisation', tache: 'Quatre Proxmox', icone: 'proxmox', moi: 'J’en administre un' },
        { nom: 'Annuaire', tache: 'Domaine en double', icone: 'windows' },
        { nom: 'Services', tache: 'Debian et MariaDB', icone: 'database', moi: 'Mon serveur' },
      ],
    },
    // Ce que tu sais monter : les services utilisés, puis comment tu t'y prends, en trois étapes. Un fil les relie.
    cours: {
      titre: 'Ce que je sais monter',
      liste: [
        {
          nom: 'Un réseau cloisonné',
          notions: ['VLAN', 'Trunks', 'Routage inter-VLAN', 'DHCP', 'ACL étendues'],
          chemin: ['Un plan d’adressage, un VLAN par service, des trunks entre les switchs.', 'Le routage par sous-interfaces, puis une plage DHCP par VLAN.', 'Des ACL : les visiteurs n’atteignent jamais les serveurs. Vérifié poste par poste.'],
        },
        {
          nom: 'Des équipements verrouillés',
          notions: ['Port security', 'DHCP snooping', 'SSH v2', 'Kali Linux'],
          chemin: ['J’attaque mon labo : usurpation ARP, interception d’une session.', 'Je ferme : adresses MAC limitées par port, SSH réservé au VLAN d’administration.', 'Je rejoue l’attaque. Elle échoue, capture à l’appui.'],
        },
        {
          nom: 'Deux sites, un tunnel chiffré',
          notions: ['VPN IPsec', 'ISAKMP', 'RIP v2', 'Wireshark'],
          chemin: ['Le routage, jusqu’à ce que les deux sites se répondent.', 'Le tunnel : phase 1, phase 2, et l’ACL qui choisit le trafic à chiffrer.', 'Un port en miroir, deux captures : le texte lisible a disparu.'],
        },
        {
          nom: 'Un domaine prêt à l’emploi',
          notions: ['Active Directory', 'DNS', 'GPO', 'PowerShell', 'Droits'],
          chemin: ['Les unités d’organisation et les groupes, avant les comptes.', 'Des comptes créés par script, des postes réglés par GPO.', 'Les droits donnés aux groupes, puis testés un par un.'],
        },
        {
          nom: 'Un site qui ne tombe pas',
          notions: ['HAProxy', 'Apache', 'Debian', 'TLS 1.3'],
          chemin: ['Trois serveurs web identiques, en HTTPS, anciens protocoles coupés.', 'HAProxy devant : il répartit le trafic et surveille les serveurs.', 'J’en éteins un, exprès. Le site répond toujours.'],
        },
        {
          nom: 'Des services en conteneurs',
          notions: ['Docker', 'Compose', 'Volumes', 'Réseaux isolés'],
          chemin: ['Un seul fichier décrit l’application, sa base et leur réseau privé.', 'Les données dans des volumes, les secrets à part, un seul port ouvert.', 'Je détruis le conteneur, je le relance : rien n’est perdu.'],
        },
      ],
    },
    // Projets personnels. La liste vide les masque.
    perso: {
      titre: 'Projets personnels',
      liste: [
        { nom: 'GuardSafe', texte: 'Le registre de sécurité d’un bâtiment, en application web et mobile. Bases de données, droits d’accès, mise en production.' },
        { nom: 'Outils d’audit en Python', texte: 'Recherche en sources ouvertes, solidité des mots de passe, tenue en charge. Avec l’accord du propriétaire, toujours.' },
      ],
    },
  },

  /* ---------- Loisirs : aux quatre coins du buste ---------- */
  loisirs: {
    titre: 'Loisirs',
    // texte : ce que tu fais.   apport : ce que ça change dans ton travail ('' = rien).
    liste: [
      {
        nom: 'Psychologie',
        pose: 'esprit', // ce que fait le buste quand ce loisir est lu (src/layout.js > POSES)
        texte: 'Le comportement humain me passionne. Je lis, j’écoute, j’apprends : comment on décide, pourquoi on fait confiance, ce qui aide à aller mieux.',
        apport: 'J’aime aider les autres, du mieux que je peux. C’est aussi pour ça que le support me plaît.',
        icones: [
          { nom: 'Comportement humain', icone: 'brain' },
          { nom: 'Aider les autres', icone: 'handshake' },
        ],
      },
      {
        nom: 'Mannequinat',
        pose: 'photo',
        texte: 'Modèle photo pour IMG Models, à Paris, depuis août 2025.',
        apport: 'Arriver prêt, écouter une direction, rester précis quand tout le monde regarde.',
        icones: [
          { nom: 'IMG Models', icone: 'camera' },
          { nom: 'Présence', icone: 'eye' },
        ],
        // Page à part, à remplir plus tard (voir « mannequinat » plus bas).
        lien: 'mannequinat.html',
        lienTexte: 'Voir la page',
      },
      {
        nom: 'Volley',
        pose: 'ballon',
        texte: 'ESC Carpiquet UFOLEP Départemental',
        icones: [
          { nom: 'Volley', icone: 'volleyball' },
          { nom: 'Esprit d’équipe', icone: 'users' },
        ],
      },
      {
        nom: 'Lecture',
        pose: 'livre',
        texte: 'Des essais de psychologie et de philosophie, pour apprendre à douter de mes propres certitudes.',
        icones: [
          { nom: 'Essais', icone: 'book-open' },
          { nom: 'Philosophie', icone: 'library' },
        ],
      },
    ],
  },

  /* ---------- Contact ---------- */
  contact: {
    titre: 'Et si c’était chez vous ?',
    phrase: 'Un contrat, un entretien, une question : je vous réponds.',
    email: 'mathias.fourrer@gmail.com',
    // Numéro public : visible de tous une fois le site en ligne. '' = masqué, ici et dans le CV en PDF.
    telephone: '06 60 36 49 79',
    telephoneNote: 'Si je ne réponds pas, laissez-moi un message : je vous rappelle.',
    // CV à télécharger, refait par « npm run pdf ». '' = masqué.
    cvPdf: 'cv-mathias-fourrer.pdf',
    // Liens : adresse complète commençant par https://
    liens: [{ libelle: 'LinkedIn', url: 'https://www.linkedin.com/in/mathias-fourrer-4a511326a/' }],
  },

  /* ---------- CV en PDF : une page, présentation classique. Refait par « npm run pdf » ----------
   * L'offre et le contact viennent des blocs ci-dessus. Le reste est écrit ici. */
  pdf: {
    titre: 'Alternance en Licence : systèmes, réseaux et cybersécurité',
    profil:
      'Apprenti technicien à la Direction générale des Finances publiques et étudiant en BTS SIO, option SISR, je cherche une entreprise pour poursuivre mon apprentissage en Licence, avec un Master en cybersécurité comme objectif. À l’aise avec les utilisateurs comme avec les équipements : j’installe, je sécurise, je documente.',
    experience: [
      {
        dates: 'Depuis août 2025',
        lieu: 'Direction générale des Finances publiques, Saint-Lô',
        role: 'Technicien informatique de proximité, en apprentissage',
        points: ['Support utilisateur de niveau 2 et gestion du parc informatique', 'Maintenance des infrastructures d’un site de plusieurs centaines d’agents'],
      },
      {
        dates: '2024 – 2025',
        lieu: 'Cotral Lab',
        role: 'Technicien support, trois stages',
        points: ['Réseau local avec pare-feu et bornes Wi-Fi', 'Installation, masterisation et dépannage de postes, lien entre les clients et le support'],
      },
      {
        dates: 'Juin – juillet 2023',
        lieu: 'SDIS 50, sapeurs-pompiers de la Manche',
        role: 'Stage au service informatique',
        points: ['Configuration de switchs, de PC et d’un NAS'],
      },
    ],
    realisations: [
      { nom: 'Infrastructure d’entreprise, à dix', texte: 'serveur intranet et base de données (Debian, Apache, PHP, MariaDB), un serveur Proxmox administré à deux' },
      { nom: 'Réseau cloisonné', texte: 'VLAN, routage inter-VLAN, DHCP, ACL étendues, SSH v2 réservé à l’administration' },
      { nom: 'Interconnexion de deux sites', texte: 'VPN IPsec, chiffrement vérifié avec Wireshark' },
      { nom: 'Service web redondant', texte: 'trois serveurs Apache derrière HAProxy, en TLS 1.2 et 1.3' },
    ],
    competences: [
      { nom: 'Réseaux', texte: 'Cisco, HP, VLAN, ACL, NAT, OSPF, HSRP, VPN IPsec, Wi-Fi' },
      { nom: 'Systèmes', texte: 'Windows Server, Active Directory, GPO, DNS, DHCP, Debian, PowerShell, Bash' },
      { nom: 'Sécurité', texte: 'Stormshield, Palo Alto, Sophos, Kali Linux, Wireshark, notions ISO 27001 et RGPD' },
      { nom: 'Virtualisation', texte: 'Proxmox, VMware, Docker, TrueNAS' },
      { nom: 'Support', texte: 'GLPI, ITIL 4, masterisation, rédaction de procédures' },
      { nom: 'Développement et IA', texte: 'Python, JavaScript, assistants de code, automatisation' },
    ],
    formation: [
      { dates: '2025 – 2027', lieu: 'BTS SIO, option SISR (en cours)', texte: 'CaenSup Sainte-Ursule, Caen' },
      { dates: '2022 – 2025', lieu: 'Bac professionnel RISC, avec mention', texte: 'Lycée Charles Tellier' },
    ],
    distinction: { dates: 'Novembre 2026', lieu: 'Médaille de bronze, WorldSkills Normandie', texte: 'systèmes et réseaux' },
    plus: [
      { nom: 'Langue', texte: 'anglais, niveau B1' },
      { nom: 'Qualités', texte: 'patient, calme, curieux, rigoureux' },
      { nom: 'Centres d’intérêt', texte: 'psychologie et comportement humain, lecture, volley en club, mannequinat' },
    ],
  },

  /* ---------- Page mannequinat (mannequinat.html), à remplir plus tard ---------- */
  mannequinat: {
    titre: 'Mannequinat',
    texte: 'Modèle photo pour IMG Models, à Paris. Le book arrive bientôt sur cette page.',
    // Photos à déposer dans public/images/book/ (ex. ['images/book/01.webp']). Tant que la liste
    // est vide, Google n'indexe pas la page.
    photos: [],
  },
};
