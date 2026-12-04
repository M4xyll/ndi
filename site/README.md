# Boutique sportive du Musée du futur

## Liens

- **Page déployée et fonctionnelle :** <https://ndi.atacq.fr/shop.html>
- **Code source du projet :** <https://github.com/M4xyll/ndi>
- **Code source du shop :** <https://github.com/M4xyll/ndi/tree/main/site>

## Application et comptes de test

- **Application :** <https://ndi.atacq.fr>
- **Administration :** <https://ndi.atacq.fr/admin.html>

| Profil | Identifiant | Mot de passe |
| --- | --- | --- |
| Utilisateur validé | `visiteur_demo` | `Visiteur-NDI-2026!` |
| Administrateur | `admin_demo` | `Admin-NDI-2026!` |

Les nouvelles inscriptions ne donnent pas immédiatement accès à l’application : elles apparaissent avec le statut **en attente** dans l’interface d’administration. Un administrateur doit les valider avant leur première connexion.

### Justification du choix

Nous avons choisi une validation humaine obligatoire afin de donner un rôle concret à l’administration et de maîtriser l’accès aux jeux qui modifient un solde de points partagé. Le statut est vérifié côté serveur, et non uniquement masqué dans l’interface : un compte en attente ou refusé ne peut obtenir aucune session. Les comptes existants ont été conservés comme validés pour assurer une migration sans perte d’accès.

## Présentation

Cette boutique fictive a été réalisée dans le cadre de la Nuit de l’Info 2026. Elle présente quatre produits conservés depuis la première version du projet :

- le livre **Déchackton : apprends à coder** ;
- les **Chaussettes Decathon** ;
- le vélo gravel **Vélo Décadent** ;
- le lot de papeterie **Dé4lot**.

L’objectif était de construire une interface capable de changer de niveau de détail selon la nature du produit. Une paire de chaussettes demande surtout un choix de lot, une taille et des informations de résistance. Un vélo nécessite au contraire une géométrie, des composants, un guide de taille, des accessoires et un suivi en atelier.

Le catalogue sert donc de page synthétique. Le bouton **Voir la fiche** transforme ensuite la même page en fiche produit complète, sans rechargement.

## Fonctionnalités

### Interface à géométrie variable

Les cartes n’utilisent pas toutes le même contenu :

- le livre affiche son programme, sa fabrication et ses usages pédagogiques ;
- les chaussettes proposent le choix du lot, un guide de pointure et les consignes d’entretien ;
- le vélo dispose d’une fiche plus technique avec géométrie, transmission, freinage, tableau des tailles et disponibilité atelier ;
- le lot détaille ses composants, son encombrement et la séparation des matériaux en fin de vie.

### Écosystème sportif et durabilité

La boutique comprend :

- des guides de taille contextuels ;
- des recommandations d’accessoires ;
- des informations de résistance ;
- des conseils d’entretien ;
- des pistes de réparation, de réemploi et de Seconde Vie ;
- des indicateurs présentés sous forme de barres de progression ;
- une disponibilité atelier pour le vélo.

### Accessibilité

Deux modes sont disponibles depuis l’en-tête :

- **Lecture épurée**, qui masque les visuels décoratifs et affiche les produits sur une seule colonne ;
- **Texte agrandi**, qui augmente la taille typographique générale.

L’interface utilise également :

- des balises sémantiques ;
- des textes alternatifs pour les visuels ;
- des labels associés aux champs ;
- des sorties dynamiques annoncées avec `aria-live` ;
- des barres munies de `role="progressbar"` et de valeurs accessibles ;
- une navigation complète au clavier ;
- des styles de focus visibles ;
- la touche Échap pour quitter une fiche produit.

## Technologies utilisées

Le shop est volontairement léger :

- HTML5 pour la structure et la sémantique ;
- CSS natif pour la grille, le responsive, les modes d’affichage et la direction artistique ;
- JavaScript natif pour les fiches dynamiques, les guides de taille et l’historique du navigateur ;
- aucune bibliothèque frontend et aucune dépendance nécessaire pour cette page.

Les fichiers principaux sont :

```text
site/
├── shop.html
├── scripts/shop.js
├── styles/shop.css
└── assets/shop/
```

## Instructions pour lancer le projet

### Méthode recommandée : avec le serveur du projet

Prérequis : Node.js 18 ou une version plus récente.

Depuis la racine du dépôt :

```bash
cd backend
npm start
```

Ouvrir ensuite :

<http://127.0.0.1:3000/shop.html>

Le backend ne possède aucune dépendance externe : aucun `npm install` n’est nécessaire pour le lancer.

### Méthode rapide : serveur statique

Le shop ne dépend pas de l’API des comptes. Il peut donc aussi être ouvert avec un serveur statique, par exemple :

```bash
npx serve site
```

Puis ouvrir l’adresse indiquée par la commande et rejoindre `/shop.html`.

Il est déconseillé d’ouvrir directement le fichier avec une URL `file://`, car le comportement peut varier selon les restrictions du navigateur.

## Réalisation et choix techniques

### Une seule page, plusieurs niveaux de lecture

Nous avons choisi de conserver le catalogue et les fiches détaillées dans le même document HTML. Au clic sur **Voir la fiche**, JavaScript active le produit choisi et masque les autres. Ce choix apporte plusieurs avantages :

- navigation instantanée ;
- absence de duplication entre catalogue et fiche ;
- conservation des quatre produits dans une structure commune ;
- liens directs grâce aux fragments d’URL, par exemple `shop.html#book-title` ;
- retour arrière pris en charge avec l’historique du navigateur.

### Contenu adapté au produit

Une mise en page totalement uniforme aurait rendu les produits artificiels. Les informations sont donc sélectionnées selon l’usage réel : tailles et abrasion pour le textile, composants et géométrie pour le vélo, fabrication et transmission pour le livre.

### Direction artistique

La boutique reprend l’univers sombre et futuriste du musée sans imiter une interface de commerce électronique générique. Les lignes cyan, les panneaux bleu nuit et les détails techniques assurent la continuité avec le reste du site. Les visuels restent contenus dans leur cadre afin de conserver une respiration régulière.

### JavaScript progressif

Les informations principales restent présentes dans le HTML. JavaScript ajoute les interactions :

- ouverture et fermeture des fiches ;
- mise à jour de l’URL ;
- navigation précédent/suivant du navigateur ;
- recommandations de taille ;
- modes de confort de lecture.

## Usage de l’intelligence artificielle

Une IA générative a été utilisée comme assistant de développement pour :

- proposer et itérer certaines structures HTML et règles CSS ;
- aider à la rédaction des détails produits ;
- accélérer le débogage du responsive et des interactions JavaScript ;
- vérifier l’accessibilité et la cohérence des liens ;
- préparer et reformuler la documentation.

Les choix de produits, la direction artistique, les arbitrages fonctionnels et la validation finale ont été réalisés dans le cadre du projet par l’équipe. Le code proposé a été relu, adapté au dépôt existant et testé avant son déploiement. L’IA n’est pas utilisée par la boutique au moment de l’exécution : aucune donnée du visiteur n’est envoyée à un service d’IA.

## Défi CESI — Mascotte

### Concept

**Luciole** est le guide contextuel du musée. Cette petite présence lumineuse apparaît en bas à droite et intervient uniquement avec des conseils liés à la page et à l’action en cours. Elle accompagne notamment la création de compte, la connexion et les opérations sensibles du profil, sans lire, afficher ni enregistrer les valeurs des formulaires.

### Situations déclenchantes à tester

| Situation | Reproduction rapide | Réaction de Luciole |
| --- | --- | --- |
| Arrivée sur une page compatible | Ouvrir l’accueil, la connexion, l’inscription ou le compte après avoir rétabli les préférences | Elle ouvre une aide adaptée à la page |
| Nom d’utilisateur manquant | Sur `inscription.html`, placer le curseur dans le nom d’utilisateur puis quitter le champ vide | Elle signale le champ vide et propose d’y revenir |
| Mot de passe trop court | Sur `inscription.html`, saisir moins de douze caractères dans le mot de passe puis quitter le champ | Elle recommande une phrase plus longue et peut replacer le focus |
| Champ sensible du compte | Sur `compte.html`, placer le curseur dans la confirmation de suppression | Elle rappelle que la suppression est définitive |
| Inactivité | Choisir le mode Équilibrée ou Bavarde, puis ne rien faire pendant quarante-cinq secondes | Elle propose une action pertinente pour la page actuelle |

Pour enchaîner rapidement les conseils non urgents, ouvrir **Luciole → Réglages → Bavarde**, puis attendre environ cinq secondes entre deux actions. Les avertissements d’erreur, comme un nom vide ou un mot de passe trop court, restent prioritaires.

### Régler ou couper l’intrusion

Ouvrir Luciole avec le bouton situé en bas à droite, puis développer **Réglages** :

- **Discrète** : conseils espacés d’au moins soixante secondes et aucun conseil d’inactivité ;
- **Équilibrée** : conseils espacés d’au moins vingt secondes ;
- **Bavarde** : conseils espacés d’environ cinq secondes — mode bonus de démonstration ;
- **Faire taire les conseils automatiques** : coupe entièrement les apparitions automatiques.

Même lorsque les conseils automatiques sont coupés, le bouton Luciole reste disponible pour demander manuellement de l’aide. Réduire le panneau empêche également les nouvelles ouvertures automatiques jusqu’à sa réouverture. Les préférences sont conservées localement dans le navigateur.

## Difficultés rencontrées

### Faire varier la quantité d’information

La principale difficulté consistait à éviter quatre cartes identiques tout en gardant un catalogue cohérent. La solution a été de partager une structure visuelle commune, mais de laisser chaque produit disposer de modules spécifiques.

### Conserver des cartes lisibles

Les premiers essais provoquaient des titres sur trop de lignes et des boutons qui chevauchaient le contenu. La grille, les espacements et la disposition des titres ont été revus pour laisser le contenu déterminer naturellement la hauteur des cartes.

### Afficher les visuels sans les déformer

Certaines images remplissaient excessivement leur cadre. Le comportement a été adapté par type de média. Le livre utilise notamment `object-fit: contain` et une marge intérieure, tandis que les visuels de terrain peuvent conserver un cadrage plus immersif.

### Concilier richesse et accessibilité

Les fiches techniques peuvent devenir denses. Le mode de lecture épurée, l’agrandissement du texte, les sections repliables et les fiches individuelles permettent de limiter la surcharge cognitive sans retirer d’information.

### Gérer l’URL sans multiplier les pages

L’API History du navigateur est utilisée afin que chaque fiche puisse être ouverte avec un fragment d’URL et que les boutons précédent et suivant continuent de fonctionner normalement.

## Vérification

Après lancement, les points suivants peuvent être testés :

1. ouvrir et fermer chacune des quatre fiches ;
2. utiliser les boutons précédent et suivant du navigateur ;
3. essayer les guides de taille des chaussettes et du vélo ;
4. activer la lecture épurée ;
5. activer le texte agrandi ;
6. naviguer uniquement avec Tab, Entrée et Échap ;
7. contrôler le responsive sur mobile ;
8. ouvrir directement une fiche avec un fragment d’URL.

## Équipe

- Maxence Detournière
- Benjamin Laterrade
- Héloïse Brousier
- Louis-Gabriel Leone
- Liam Mouhoubi
