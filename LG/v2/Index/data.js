// ====== JOURNAL DE BORD ======
// req : id du bâtiment à visiter pour "se souvenir" (null = toujours lisible, '*' = tous visités)
// [[texte]] = passage flou (souvenir incertain), lisible au survol
const JOURNAL = [
  { annee: "Avant-propos", titre: "Retour", req: null, clarte: "net",
    texte: `Bon. Je suis revenu. J'ai du mal à l'écrire sans sourire, c'est ridicule.
J'ai tapé n'importe quoi dans le prompt d'une IA un peu louche, et me voilà passé par vingt ans d'avenir, puis rejeté en 2026, avec la Nuit de l'Info qui démarre dans quelques minutes.
Je note tout de suite, parce que ça fuit déjà. Règle du carnet : ce dont je suis sûr, je l'écris net. Le reste, je dis honnêtement que je ne suis pas sûr.` },

  { annee: "2026", titre: "Un traité qui s'arrête, un ciel qui s'éteint", req: "agora", clarte: "moyen",
    texte: `Début février, le dernier traité qui limitait les arsenaux nucléaires russe et américain est arrivé à échéance. Ça, j'en suis sûr : c'était le 5. Je revois des gens devant une télé, silencieux, sans trop savoir quoi dire. [[Je crois que c'était à Genève, ou alors c'était juste un reportage.]]
Plus tard, le 12 août, l'éclipse : tout le nord de l'Espagne avait la tête en l'air. [[Burgos ? Oviedo ? Je jurerais avoir vu une cathédrale dans le décor.]]` },

  { annee: "2027", titre: "Six minutes de nuit", req: "bibliotheque", clarte: "net",
    texte: `2 août. Éclipse totale, la plus longue du siècle : plus de six minutes de nuit en plein jour. [[Six minutes vingt-trois ? Il y a un « 23 » qui me reste en tête.]]
Je me rappelle le silence des oiseaux, le froid soudain sur les bras. Et les gens qui applaudissaient. Pourquoi on applaudit un phénomène qui se fiche complètement de nous, je n'ai jamais compris, et c'est très bien comme ça.` },

  { annee: "2028", titre: "Le vaccin dont on parlait depuis des années", req: "laboratoire", clarte: "flou",
    texte: `Les années 2027-2029 se mélangent un peu. [[Premier vaccin contre un cancer autorisé… en 2028 ?]]
Ce que je sais : un matin, quelqu'un à la radio a dit « enfin » avec une voix qui tremblait. L'ARNm, la technique du covid, mais pour apprendre au corps à reconnaître sa propre tumeur. [[Je penche pour le mélanome.]]
Et Artemis III qui glissait encore : c'était devenu presque une blague.` },

  { annee: "2029", titre: "Apophis", req: "bibliotheque", clarte: "net",
    texte: `13 avril. Le souvenir le plus net que j'ai rapporté, honnêtement, on dirait que c'était hier.
Un caillou de 340 mètres qui passe à 32 000 km de nous, plus près que certains satellites, visible à l'œil nu. Zéro danger, les calculs étaient formels. Et pourtant, tout le monde regardait en l'air avec un mélange de peur et de fête.
Un petit garçon a demandé si c'était lui qui nous regardait. [[Je ne sais plus qui me l'a raconté, mais je le garde.]]` },

  { annee: "2030", titre: "L'année du « presque »", req: "centrale", clarte: "moyen",
    texte: `Année des bilans : les Objectifs de développement durable. Un mot revenait partout : « presque ». Presque atteint, presque trop tard. Je l'ai noté parce qu'il m'a marqué.
Côté énergie, en revanche, ça m'a surpris : le solaire et les batteries coûtaient une fraction de ce qu'ils coûtent aujourd'hui. [[L'objectif de tripler les renouvelables : atteint, ou frôlé ? Je ne saurais pas dire.]]
La Station spatiale prenait sa retraite à peu près à ce moment-là. Une impression de fin de chapitre.` },

  { annee: "2033", titre: "Le lézard et la voiture silencieuse", req: "maison", clarte: "flou",
    texte: `Vers 2033, [[peut-être 2032]], les traitements contre l'obésité et le diabète (les GLP-1) sont devenus banals. Des pilules, des génériques, un prix qui n'effrayait plus. On a découvert qu'ils aidaient aussi le cœur, les reins.
Détail que je veux garder : tout ça vient du venin d'un lézard, le monstre de Gila. L'histoire est tellement absurde que je ne risque pas de l'oublier.
Un jour, j'ai réalisé que je n'avais croisé aucun pot d'échappement depuis des heures. [[C'était dans quelle ville ? Aucune idée.]]` },

  { annee: "2034", titre: "Un hélicoptère sur Titan", req: "tour", clarte: "moyen",
    texte: `Dragonfly, une sonde-hélicoptère, qui se pose sur une lune de Saturne. [[2034 ? 2035 ? Je dirais 2034.]]
Je revois l'image : orange, brumeuse, un petit rotor posé au milieu d'un paysage qui n'est pas la Terre. J'avais la gorge serrée, et je sais que ça paraît ridicule.
Dans le même temps, ITER annonçait ses premières opérations scientifiques. [[Ou c'était un retard de plus ? Ils en ont eu tant.]]` },

  { annee: "2035", titre: "Le seuil", req: "grotte", clarte: "moyen",
    texte: `Je cherche une date précise et je n'en trouve pas : c'est justement ça. Personne n'a sonné de cloche. Un jour, les spécialistes ont dit que les +1,5 °C étaient dépassés pour de bon, et le monde a continué à ouvrir ses magasins.
Ce que je retiens, c'est la suite : plutôt que de pleurer, on a construit. Des digues, des villes-éponges, des forêts replantées. [[Rotterdam, je crois, pour les villes-éponges.]]
Ça m'a donné de l'espoir et ça m'a fait peur en même temps. Je laisse les deux.` },

  { annee: "2037", titre: "On ne disait plus « l'IA »", req: "atelier", clarte: "flou",
    texte: `Celle-là, je ne suis pas sûr de l'avoir comprise sur le moment. [[2037, ou un peu avant.]]
On ne disait plus « l'IA », on disait « le service », comme on dit « l'électricité ». Elle faisait mieux que les experts sur beaucoup de tâches, sans que personne ne soit d'accord pour dire si c'était « vraiment » de l'intelligence générale.
Je me souviens d'une enquête de chercheurs qui donnait 2047 comme médiane : ça me paraît à la fois tout proche et très loin. C'est exaltant, et un peu vertigineux. Le vrai sujet, c'était qui décide et qui partage.
La même année, on était neuf milliards sur Terre. Je crois.` },

  { annee: "2040", titre: "Le trou qui se referme", req: "grotte", clarte: "net",
    texte: `Un mot : ozone. À l'échelle du monde, le trou retrouvait ses niveaux de 1980. Quelqu'un disait dans un amphi : « Si on l'a fait pour ça, on peut le refaire. »
[[Je me trompe peut-être d'année : l'Antarctique, lui, attendait encore, vers 2066.]]
Je l'ai écrit en gros sur la page, parce que c'est la preuve qu'on a déjà réussi un truc planétaire, ensemble. Le protocole de Montréal, c'est 1987 : ça, c'est dans les livres, pas dans ma mémoire du futur, donc j'en suis sûr.` },

  { annee: "2042", titre: "Une prise de sang", req: "laboratoire", clarte: "flou",
    texte: `Une prise de sang, un matin, et on te dit si ta mémoire est en danger des années avant les premiers signes. Alzheimer, mais pas seulement. Des traitements préventifs.
J'ai pensé à ma grand-mère. [[Je ne sais plus si c'est un vrai souvenir ou si je l'ai ajouté après coup.]]
Je préfère ne pas trancher. Vu mon état, l'ironie est un peu cruelle.` },

  { annee: "2045", titre: "Tous les yeux au même endroit", req: "agora", clarte: "moyen",
    texte: `L'été 2045. Quatre-vingts ans de l'ONU, de la fin de la guerre, d'Hiroshima. Les derniers témoins directs n'étaient plus là, alors on racontait avec des archives et des voix reconstituées. [[Je ne suis pas sûr de ce que je ressentais, entre fierté et gêne.]]
Et le 12 août, l'éclipse qui traverse les États-Unis d'un océan à l'autre, des millions de gens dehors.
Le monde n'était pas apaisé, loin de là : tendu, multipolaire, méfiant. Mais ce jour-là, tout le monde regardait la même chose.` },

  { annee: "2046", titre: "Dernière page", req: "*", clarte: "flou",
    texte: `Il m'en reste si peu. Mars ? [[Je ne sais plus si quelqu'un y était parti. Je crois que non, pas encore.]]
Je ne me souviens plus de tous les noms, ni des dates exactes, et ça m'agace moins que prévu.
Ce qui reste, c'est ça : rien n'était écrit. Chaque réussite a commencé par quelqu'un qui n'a pas attendu qu'on lui dise de commencer, et très souvent par un hasard qu'on a su saisir.
Si tu lis ce carnet : ne me crois pas sur parole, vérifie, recoupe, et surtout, fais ta part.
Allez. La Nuit commence.` }
];

// ====== BÂTIMENTS ======
// œuvres : [titre, sens, base réelle, confiance v/j/r]
const BATIMENTS = [
  { id:"tour", nom:"La Tour d'observation", emoji:"🚀", theme:"Espace", kind:"tower", ang:-90,
    roof:"#8a97b3", wall:"#c9c2b0",
    facade:"Une tour de pierre coiffée d'un télescope et d'une fusée.",
    salles:["2026-30 · Retour vers la Lune","2031-35 · Titan et Jupiter","2036-40 · Stations et bases","2041-46 · Cap sur Mars ?"],
    oeuvres:[["Artemis II vue de la Lune","image","Retour autour de la Lune (début 2026)","j"],
             ["Le Passage d'Apophis","son","13 avril 2029, environ 32 000 km","v"],
             ["Dragonfly se pose sur Titan","image","Atterrissage prévu en 2034","j"]] },

  { id:"laboratoire", nom:"Le Laboratoire des Découvertes", emoji:"🔬", theme:"Science et médecine", kind:"house", ang:-50,
    roof:"#5fb4c9", wall:"#dfeef2",
    facade:"Un bâtiment de verre aux éprouvettes lumineuses.",
    salles:["2026-30 · Les promesses","2031-35 · Thérapies sur mesure","2036-40 · Le cosmos se précise","2041-46 · Prévenir plutôt que guérir"],
    oeuvres:[["L'énergie noire change","image","Indices DESI (environ 3-4 sigmas)","j"],
             ["La Molécule du Lézard","toucher","GLP-1 issu du monstre de Gila","v"],
             ["CRISPR, la partition","son","Premier traitement CRISPR approuvé en 2023","v"]] },

  { id:"jardin", nom:"Le Jardin des Hasards", emoji:"🎲", theme:"Sérendipité", kind:"garden", ang:-10,
    facade:"Un jardin-labyrinthe et une serre en forme d'ampoule.",
    salles:["Allée des accidents","Serre des idées","Bosquet des erreurs fécondes","Clairière des surprises"],
    oeuvres:[["Le Post-it","toucher","Un adhésif raté devenu succès","v"],
             ["La Moisissure de Fleming","image","1928, la pénicilline","v"],
             ["L'antibiotique du futur","image","Nouvelle classe découverte par IA (spéculatif)","r"]] },

  { id:"atelier", nom:"L'Atelier des Machines", emoji:"🤖", theme:"IA et technologies", kind:"house", ang:30,
    roof:"#7d8794", wall:"#a8764a",
    facade:"Un hangar d'inventeur façon concours Lépine, engrenages apparents.",
    salles:["2026-30 · Les agents","2031-35 · Le tournant","2036-40 · L'infrastructure","2041-46 · Gouverner l'IA"],
    oeuvres:[["Le sondage des 2 778 chercheurs","image","AI Impacts 2023 : médiane 2047","j"],
             ["La Voix de la traduction","son","Traduction instantanée","j"],
             ["Le Qubit","toucher","NIST : RSA déprécié en 2030, interdit en 2035","j"]] },

  { id:"maison", nom:"La Maison commune", emoji:"🏠", theme:"Société, santé, démographie", kind:"house", ang:70,
    roof:"#b5523b", wall:"#e9d3a8",
    facade:"Une grande maison de village aux fenêtres de toutes les générations.",
    salles:["Salon · Population","Cuisine · Alimentation","Chambre · Santé","Atelier de quartier · Travail"],
    oeuvres:[["Portrait de famille 2045","image","Environ 9,3 milliards d'humains en 2046 (ONU)","v"],
             ["Le premier vaccin du cancer","son","Vaccins ARNm anticancer, phase 3","j"],
             ["La Seringue de printemps","toucher","Lénacapavir, injection semestrielle","v"]] },

  { id:"bibliotheque", nom:"La Bibliothèque des Mémoires", emoji:"🏛️", theme:"Histoire et culture", kind:"house", ang:110, extra:"columns",
    roof:"#6b5b8c", wall:"#e8e0cf",
    facade:"Un bâtiment à colonnes, aux dates 2026 à 2046 gravées.",
    salles:["Salle des éclipses","Salle des anniversaires","Salle des témoins","Salle des jeux et des fêtes"],
    oeuvres:[["L'éclipse du 2 août 2027","image","Plus de 6 minutes de totalité","v"],
             ["Le Dernier Témoin","son","Disparition des derniers témoins de 1945","j"],
             ["Hiroshima, 80 ans","image","Mémoire de 2045","v"]] },

  { id:"agora", nom:"L'Agora des Nations", emoji:"🌍", theme:"Géopolitique et économie", kind:"plaza", ang:150,
    facade:"Une place ouverte, bordée de mâts et de drapeaux.",
    salles:["Tribune · Sécurité","Marché · Économie","Quai · Ressources","Parvis · Coopération"],
    oeuvres:[["Le Dernier Traité","son","New START expire le 5 février 2026","v"],
             ["Carte du monde multipolaire","image","Global Trends 2040 (NIC)","j"],
             ["Accord sur les pandémies","son","Accord de l'OMS (annexe en négociation)","j"]] },

  { id:"centrale", nom:"La Centrale du Soleil", emoji:"⚡", theme:"Énergie", kind:"house", ang:190, extra:"panels",
    roof:"#2c4a7a", wall:"#cdd5dc",
    facade:"Un toit couvert de panneaux solaires, surmonté d'un éclair.",
    salles:["2026-30 · La percée","2031-35 · Le stockage","2036-40 · Le retour du nucléaire","2041-46 · Le Soleil en bouteille ?"],
    oeuvres:[["La Courbe des batteries","image","1 400 $/kWh (2010) à environ 115 $ (2024)","v"],
             ["Le Champ de panneaux","image","Solaire : première source d'électricité neuve","v"],
             ["Le Soleil en bouteille","son","Fusion : ITER vers 2034, résultats incertains","r"]] },

  { id:"grotte", nom:"La Grotte du Temps long", emoji:"🕳️", theme:"Climat et environnement", kind:"cave", ang:230,
    facade:"Une entrée de grotte, aux stalactites de glace qui fondent avec les années.",
    salles:["2026-30 · Les signaux","2031-35 · Le seuil","2036-40 · L'adaptation","2041-46 · La réparation"],
    oeuvres:[["Chant des glaces","son","Arctique quasi sans glace entre 2030 et 2050","j"],
             ["Cartes de chaleur 2029","image","OMM : environ 70 % de dépassement de +1,5 °C sur 2025-2029","v"],
             ["Le Trou qui se referme","son","Ozone : niveaux de 1980 vers 2040","v"]] }
];
