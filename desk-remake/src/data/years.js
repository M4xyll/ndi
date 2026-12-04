// Un livre par année. Les objets et leurs histoires composent une exposition de fiction.
import { createMonths } from './monthly-stories.js';
export const START_YEAR = 2027;
export const END_YEAR = 2046;
export const YEAR_RANGE = `${START_YEAR} — ${END_YEAR}`;
export const SHELF_COLUMNS = 10;

const object = (name, art, origin, material, text) => ({ name, art, origin, material, text });

export const YEARS = [
  {
    title: 'Les premiers agents', short: 'AGENTS', color: '#a9bdab', theme: 'Apprendre à travailler avec les machines',
    intro: "Les agents logiciels arrivent dans les classes et les ateliers. Ils savent rendre service, mais demandent encore beaucoup de consignes, de corrections et de patience.",
    objects: [
      object('Le carnet de consignes', 'notebook', 'Lagos, Nigeria', 'Papier, stylo bille', "Une ingénieure y recopie les instructions qui ont fonctionné et barre les autres. Dans la marge, elle a écrit : « À vérifier avec quelqu'un. » Les pages les plus utiles sont aussi les plus raturées."),
      object('Borne de quartier réparable', 'modem', 'Nairobi, Kenya', 'Aluminium, carte mère libre', "Les vis sont visibles et les pièces numérotées. La notice, collée sous le capot, explique comment remplacer l'alimentation avec un tournevis. Deux réparations sont déjà notées au feutre."),
    ],
  },
  {
    title: "L'énergie du toit", short: 'SOLAIRE', color: '#c7b183', theme: 'Produire près de chez soi',
    intro: "Une rue commence à produire une partie de son électricité. Les voisins découvrent que partager un toit implique aussi de se mettre d'accord sur les horaires et les factures.",
    objects: [
      object('Tuile solaire de la rue Haute', 'tile', 'Séville, Espagne', 'Verre, pérovskite, terre cuite', "Sa forme reprend celle des tuiles voisines. Cet exemplaire a servi aux essais avant d'équiper les premières maisons. Au dos, les installateurs ont inscrit la production du premier jour."),
      object('Compteur de palier partagé', 'meter', 'Copenhague, Danemark', 'Laiton, encre électronique', "Il indique la production du toit et la consommation de l'immeuble. Une famille a ajouté un petit papier : « La lessive peut attendre cet après-midi. » Le papier est devenu la pièce la plus commentée de l'installation."),
    ],
  },
  {
    title: 'Le droit de réparer', short: 'RÉPARER', color: '#b7bda0', theme: 'Garder les objets en service',
    intro: "Dans les ateliers de quartier, on emprunte des outils aussi souvent que des livres. Les fabricants commencent à livrer leurs appareils avec des pièces et de vraies notices.",
    objects: [
      object('Batterie de vélo démontable', 'battery', 'Shenzhen, Chine', 'Sodium, carbone, boîtier vissé', "On peut remplacer ses cellules sans jeter le boîtier. Le livreur qui l'utilisait a collé à l'intérieur la liste de ses tournées et la date de chaque intervention."),
      object('Clé du local de réparation', 'key', 'Roubaix, France', 'Acier, étiquette manuscrite', "Cette clé passe d'un bénévole à l'autre chaque samedi. Sur l'étiquette figurent le numéro du local et une seule consigne : laisser le tournevis à sa place."),
    ],
  },
  {
    title: 'La rue en chantier', short: 'HABITER', color: '#8fb69e', theme: 'Transformer les espaces du quotidien',
    intro: "On enlève des places de stationnement et on cherche des matériaux moins lourds à produire. Les nouveaux plans de quartier portent autant d'annotations que de traits droits.",
    objects: [
      object('Brique de mycélium', 'brick', 'Rotterdam, Pays-Bas', 'Mycélium, chanvre', "Le bloc a poussé dans un moule d'atelier. Son coin cassé laisse voir les fibres. Les premiers habitants ont demandé qu'un échantillon reste accessible pour comprendre de quoi leurs murs étaient faits."),
      object('Plan de la Rue Longue', 'map', 'Montréal, Canada', 'Calque, crayon de couleur', "Les habitants ont dessiné les traversées difficiles, les arbres et les endroits où s'asseoir. Les annotations des enfants sont en vert. Plusieurs de leurs bancs ont trouvé une place sur le plan définitif."),
    ],
  },
  {
    title: "L'air au balcon", short: 'MESURER', color: '#9ab9af', theme: 'Observer et comparer les mesures',
    intro: "Des capteurs apparaissent aux fenêtres. Pour comparer les résultats, les habitants doivent apprendre à documenter la pluie, le vent et les petites erreurs de leurs appareils.",
    objects: [
      object("Capteur d'air citoyen", 'sensor', 'Delhi, Inde', 'Bambou, capteur optique', "Il a été accroché au même balcon pendant trois années. Les relevés du matin sont conservés avec ceux de la rue voisine. La première semaine a surtout servi à comprendre pourquoi la pluie faussait les résultats."),
      object('Carnet des relevés', 'notebook', 'Bruxelles, Belgique', 'Papier, encre, ruban adhésif', "À côté des chiffres, on lit « travaux », « bus arrêté » ou « grand vent ». Ces notes ont permis de retrouver les anomalies que les graphiques seuls n'expliquaient pas."),
    ],
  },
  {
    title: 'Sous la surface', short: 'OCÉAN', color: '#8faec1', theme: 'Observer les récifs sans les abîmer',
    intro: "Les équipes de terrain disposent de petits robots plus discrets. Les pêcheurs testent des filets qui résistent à une saison de travail sans rester des siècles au fond de la mer.",
    objects: [
      object('Sentinelle de récif', 'drone', 'Suva, Fidji', 'Céramique, propulsion à aileron', "Sa silhouette rappelle celle d'une raie. Elle photographie une zone de récif depuis les mêmes points, sortie après sortie. Une rayure sur le flanc marque sa rencontre avec une coque de bateau."),
      object('Filet à fil rouge', 'net', 'Douarnenez, France', "Fibre d'algue tressée", "Le fil rouge désigne la partie à contrôler après chaque sortie. Les pêcheurs ont conservé cet échantillon avec les résultats d'usure, puis accepté de laisser au musée les nœuds qu'ils jugeaient ratés."),
    ],
  },
  {
    title: "L'eau en commun", short: 'EAU', color: '#91b5bd', theme: 'Suivre les usages de l’eau',
    intro: "Après plusieurs étés secs, les réserves du quartier deviennent visibles. On suit les fuites, on répare les fontaines et on débat du partage avant les premières restrictions.",
    objects: [
      object('Compteur de la citerne commune', 'meter', 'Tunis, Tunisie', 'Laiton, verre, circuit basse consommation', "L'aiguille indique le niveau disponible pour le jardin et le nettoyage de la rue. Un trait peint à la main rappelle la semaine où les habitants ont trouvé puis réparé une fuite souterraine."),
      object('Sonde du ruisseau', 'sensor', 'Grenoble, France', 'Céramique, capteur de conductivité', "Des promeneurs relèvent cette sonde chaque dimanche. Le boîtier porte encore le nom du ruisseau, écrit au marqueur pour qu'elle ne soit pas confondue avec un déchet."),
    ],
  },
  {
    title: 'La serre du quartier', short: 'CULTIVER', color: '#a7bd8e', theme: 'Cultiver près des cuisines',
    intro: "Une ancienne cour de livraison accueille une serre. On y apprend autant à partager les récoltes qu'à régler la lumière et l'arrosage.",
    objects: [
      object('Graines du premier été', 'seed', 'Lyon, France', 'Graines de tomate, enveloppe en papier', "L'enveloppe contient les graines de la première récolte. Chaque famille en a reçu quelques-unes, avec une place pour noter ce qui avait poussé et ce qui avait séché."),
      object('Plan des tables de culture', 'map', 'Rosario, Argentine', 'Papier quadrillé, crayon', "Les rectangles portent des noms de cuisines plutôt que des numéros. Le plan a été repris plusieurs fois pour laisser une allée assez large aux fauteuils et aux chariots."),
    ],
  },
  {
    title: 'Réparer les corps', short: 'SOIGNER', color: '#c49b97', theme: 'Adapter les soins à chacun',
    intro: "Les ateliers de fabrication travaillent avec les soignants et les patients. Les objets de cette année ont été ajustés après les remarques de ceux qui les utilisent.",
    objects: [
      object('Main imprimée à code ouvert', 'prosthesis', 'Beyrouth, Liban', 'Nylon, tendons en fil de pêche', "Ses plans peuvent être repris et adaptés. Cette main a été ajustée pour une enfant de huit ans, qui a choisi ses autocollants avant même le dernier essai de montage."),
      object('Pansement de suivi', 'patch', 'Kigali, Rwanda', 'Textile, encres réactives', "Les motifs indiquent quand remplacer le pansement. Sur la notice, les soignants ont remplacé les premiers pictogrammes après les avoir essayés avec les familles du dispensaire."),
    ],
  },
  {
    title: 'Se comprendre', short: 'LANGUES', color: '#bca3af', theme: 'Traduire sans effacer les voix',
    intro: "Les sous-titres accompagnent les conversations. Ils aident à se rencontrer, mais les pauses et les expressions locales demandent toujours du temps et des explications.",
    objects: [
      object('Lunettes de traduction', 'glasses', 'Séoul, Corée du Sud', "Titane, verre à guide d'ondes", "Le propriétaire de cette paire l'a portée pendant une réunion de famille. Il a gardé une capture du premier mot que le logiciel avait traduit de travers : c'était le surnom de sa grand-mère."),
      object('Dictionnaire de la cantine', 'notebook', 'Marseille, France', 'Cahier à spirale, feutres', "Les employés y ont rassemblé les mots qui manquaient dans le traducteur. Les noms de plats occupent la moitié du cahier ; plusieurs pages sont tachées d'huile."),
    ],
  },
  {
    title: 'Des portes plus faciles', short: 'ACCÈS', color: '#c4b393', theme: 'Rendre les services accessibles',
    intro: "Les bibliothèques et les guichets municipaux revoient leurs parcours. On mesure le temps perdu à comprendre une borne autant que le temps passé à attendre.",
    objects: [
      object('Clé de la bibliothèque partagée', 'key', 'Dakar, Sénégal', 'Céramique, puce passive', "Cette clé ouvre un compte commun pour emprunter des outils, des livres et du matériel de mesure. Le premier modèle a été agrandi après les essais avec des personnes qui le perdaient au fond de leur poche."),
      object('Plan des trajets accessibles', 'map', 'Lisbonne, Portugal', 'Papier gaufré, encre', "Les côtes, les bancs et les portes lourdes y sont signalés. Des habitants ont parcouru chaque trajet avant de valider le plan ; leurs corrections sont encore visibles."),
    ],
  },
  {
    title: 'Faire de la place en orbite', short: 'ORBITE', color: '#a99bb8', theme: 'Retirer les objets abandonnés',
    intro: "Les premiers chantiers de récupération orbitale rapportent des pièces sur Terre. Les équipes conservent les ratés et les reprises de trajectoire dans leurs comptes rendus.",
    objects: [
      object('Fragment de panneau récupéré', 'debris', 'Orbite basse, 780 km', "Aluminium, feuille d'or", "Ce morceau de panneau a longtemps tourné au-dessus de nos têtes. Une étiquette donne sa dernière position avant la capture ; une seconde indique la caisse utilisée pour son retour au musée."),
      object('Maquette du remorqueur orbital', 'drone', 'Toulouse, France', 'Résine, métal, câble', "La maquette montre les bras et le filet de récupération. Le câble ajouté à la main représente une pièce qui a dû être changée entre les essais au sol et le vol."),
    ],
  },
  {
    title: 'Suivre le ciel ensemble', short: 'VEILLER', color: '#9daec0', theme: 'Partager les observations orbitales',
    intro: "Des écoles rejoignent les stations d'observation. Les relevés permettent de vérifier les annonces des opérateurs et de retrouver les objets qu'ils ne suivent plus.",
    objects: [
      object('Antenne du toit de l’école', 'antenna', "Désert d'Atacama, Chili", 'Bois, câble de cuivre', "Sur le pied en bois figurent les prénoms de l'équipe et le jour du premier signal reçu. La vis de réglage a été remplacée par une poignée utilisable avec des gants."),
      object('Montre de navigation commune', 'watch', 'Genève, Suisse', 'Acier, quartz, verre saphir', "Elle reçoit le signal d'un réseau de positionnement géré en commun. Le boîtier rayé a été conservé après une campagne de mesures en montagne."),
    ],
  },
  {
    title: 'Mettre les règles par écrit', short: 'COMMUNS', color: '#b8bca5', theme: 'Décider comment partager',
    intro: "L'eau, les archives et les réseaux ont désormais leurs assemblées d'usagers. Les accords tiennent parfois dans un dossier mince, annoté après chaque réunion.",
    objects: [
      object('Clé des archives publiques', 'key', 'Montevideo, Uruguay', 'Acier, puce passive', "Elle donne accès aux données de la ville sans autoriser leur revente. Les archives conservent aussi les demandes refusées, avec les raisons du refus et les recours possibles."),
      object('La lettre des usagers', 'letter', 'Bruxelles, Belgique', 'Papier, signatures manuscrites', "Des habitants ont envoyé cette lettre avant la première assemblée. Ils demandaient surtout que les horaires permettent de venir après le travail. La réunion suivante a commencé deux heures plus tard."),
    ],
  },
  {
    title: 'Les premiers murs lunaires', short: 'LUNE', color: '#c7c9b8', theme: 'Construire avec ce qui est sur place',
    intro: "Une petite base scientifique s'installe au pôle Sud lunaire. Les premières constructions utilisent le sol du site et beaucoup de pièces encore apportées depuis la Terre.",
    objects: [
      object('Brique de régolithe', 'regolith', 'Cratère Shackleton, Lune', 'Poussière lunaire frittée', "Elle a été fabriquée avec le sol du chantier, chauffé au soleil concentré. Une face garde les traces du moule. Le morceau exposé a été prélevé lors des essais de résistance."),
      object('Batterie du chariot de chantier', 'battery', 'Base Shackleton, Lune', 'Cellules sodium-ion, enveloppe isolante', "Le chariot transporte les outils entre les modules. Son équipe a peint la batterie en clair pour mieux la retrouver dans la poussière, puis ajouté une poignée assez grande pour les gants."),
    ],
  },
  {
    title: 'Onze tomates', short: 'RÉCOLTE', color: '#b9c597', theme: 'Faire pousser loin de la Terre',
    intro: "La serre de la base donne sa première petite récolte. Les comptes rendus parlent de lumière, de moisissures et du temps passé à surveiller onze tomates.",
    objects: [
      object('Graine de la serre polaire', 'seed', 'Base Shackleton, Lune', 'Graine de tomate, résine', "Née de la première récolte, elle a fait le voyage retour dans un petit sachet numéroté. Une partie des graines a été semée dans un jardin partagé de Toulouse."),
      object('Panneau de la serre', 'tile', 'Base Shackleton, Lune', 'Verre, cellules solaires, protection thermique', "Ce panneau alimentait une partie de l'éclairage horticole. Les responsables de la serre ont noté au dos les réglages qui avaient précédé la première floraison."),
    ],
  },
  {
    title: 'Le courrier du pôle Sud', short: 'COURRIER', color: '#c4b4c1', theme: 'Garder le lien à distance',
    intro: "Les appels sont réguliers, mais les habitants de la base gardent aussi du papier. Une lettre écrite loin de chez soi ne raconte pas tout à fait la même chose qu'un compte rendu de mission.",
    objects: [
      object('La lettre de la géologue', 'letter', 'Base Shackleton, Lune', 'Papier, encre', "« La Terre reste presque au même endroit dans notre ciel. Je la regarde en attendant votre appel. » La lettre était adressée à sa grand-mère, qui en a offert une copie au musée."),
      object('Lunettes du poste de liaison', 'glasses', 'Base Shackleton, Lune', 'Titane, verre, composants réparables', "Cette paire affichait les messages pendant les interventions. La mousse du tour de tête a été remplacée avec un morceau découpé dans une protection de colis."),
    ],
  },
  {
    title: 'Ce que les archives oublient', short: 'ARCHIVES', color: '#b6ab93', theme: 'Conserver les détails ordinaires',
    intro: "Le musée demande des objets faciles à négliger : des notices corrigées, des carnets de service, des boîtes vides. Les grands récits de progrès y gagnent quelques contretemps.",
    objects: [
      object('Boîte des petites pannes', 'capsule', 'Nantes, France', 'Acier, étiquettes, composants usés', "Chaque pièce est accompagnée d'un mot expliquant la panne. La plus petite a immobilisé un atelier pendant deux jours, faute d'une référence lisible sur la facture."),
      object('Cahier de permanence', 'notebook', 'Leipzig, Allemagne', 'Papier, encre, agrafes', "Les bénévoles y notaient les emprunts, les retards et les objets introuvables. Le dernier feuillet donne la recette du gâteau préparé pour la fermeture estivale."),
    ],
  },
  {
    title: 'Transmettre les plans', short: 'TRANSMETTRE', color: '#a5bba8', theme: 'Permettre à d’autres de reprendre',
    intro: "Une génération d'ateliers prépare la relève. Les plans sont classés avec les erreurs connues, les adresses des fournisseurs et les numéros de ceux qui savent encore réparer.",
    objects: [
      object('Plan annoté de l’atelier', 'map', 'Saint-Nazaire, France', 'Calque, crayon, ruban adhésif', "Les prises, les arrivées d'eau et les pièces en réserve y sont repérées. Une flèche ajoutée en rouge indique simplement : « Ici, ça fuit quand il pleut. »"),
      object('La borne qui fonctionne encore', 'modem', 'Nairobi, Kenya', 'Aluminium, carte mère remplacée', "Le boîtier reprend celui des premières bornes du parcours. Presque tout a été remplacé à l'intérieur. Les anciennes dates de réparation ont été gardées sous le capot."),
    ],
  },
  {
    title: 'Ouvrir la capsule', short: 'RETROUVAILLES', color: '#d0bf87', theme: 'Relire ce qu’on avait imaginé',
    intro: "La capsule préparée au début du parcours est ouverte devant le musée. Certaines prévisions font sourire ; d'autres rappellent le travail qu'il reste à faire.",
    objects: [
      object('La capsule retrouvée', 'capsule', 'Vannes, France', 'Acier, verre, souvenirs', "Enterrée en 2027, elle contient une clé USB, une photo et une lettre : « Dites-nous ce qui vous fait rire là-dedans. » La boîte a été ouverte en public, avec ceux qui avaient pu revenir."),
      object('Ce bureau', 'desk', 'Ici', 'Code, textes, dessins', "Les vingt livres rassemblent des objets d'un futur possible. Ce bureau sert à les ouvrir, à les comparer et à prendre des notes. Le carnet du tiroir garde les vôtres sur cet appareil."),
    ],
  },
].map((volume, index) => {
  const year = START_YEAR + index;
  const objects = volume.objects.map((item) => ({ ...item, date: String(year) }));
  const months = createMonths(year, objects);
  return {
    ...volume,
    id: String(year), year, name: String(year), period: String(year),
    numeral: String(index + 1).padStart(2, '0'),
    facts: [['Année', String(year)], ['Au sommaire', `${months.length} mois`], ['Fil rouge', volume.theme]],
    objects,
    months,
  };
});

export const LETTERS = [
  {
    from: 'Accueil du musée', subject: 'Vingt années à feuilleter', delay: 0,
    body: "Bonsoir et bienvenue. Les vingt livres du rayonnage racontent les années 2027 à 2046.\n\nLevez les yeux avec la touche A : 2027 à 2036 sont en haut, 2037 à 2046 en bas. Cliquez sur une année pour poser son livre sur le bureau. Ses douze cartes racontent les mois de janvier à décembre ; le bouton « Sommaire » ramène aux douze mois.\n\nLe tiroir (D) contient la frise, le plan et votre carnet. Le pupitre à gauche règle la lumière et le son.\n\nBonne visite.",
  },
  {
    from: 'Les archives', subject: 'La capsule est ouverte', delay: 45000,
    body: "La capsule enterrée en 2027 a été ouverte en 2046. La lettre, la photo de groupe et la clé USB ont rejoint la collection.\n\nVous les retrouverez dans le dernier livre, tout à droite de la rangée du bas.",
  },
  {
    from: 'Le coin des feuilles', subject: 'Le coin de chaque feuille', delay: 110000,
    body: "Le coin corné de chaque feuille se soulève au survol ou au toucher.\n\n— Plier : la feuille attend en bas du bureau.\n— Déplier : elle occupe tout le bureau.\n— Jeter : elle se ferme.\n\nVous pouvez aussi tirer un bord pour l'agrandir.",
  },
  {
    from: 'Accueil du musée', subject: 'La nuit continue', delay: 200000,
    body: "Vous pouvez ouvrir les années dans l'ordre que vous voulez. Votre carnet reste enregistré sur cet appareil.\n\nPour quitter le bureau, utilisez la touche L ou le bouton SORTIR du pupitre. Merci de votre visite.",
  },
];
