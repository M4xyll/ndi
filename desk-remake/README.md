# Musée des Futurs Proches · 2027 — 2046

Une exposition de fiction en forme de bureau, inspirée de [DEsk](https://github.com/fyzugx/DEsk)
(le bureau Linux skeuomorphe), pour le web. Vingt livres, un par année de 2027 à 2046,
contiennent chacun douze cartes mensuelles : 240 récits de janvier à décembre. Les objets et les chiffres font partie du récit.

On arrive devant la porte du musée, on entre, et on s'assoit au bureau.
Derrière lui, un rayonnage : **chaque livre représente une année**,
de 2027 à 2046. Les livres sont disposés en deux rangées de dix :
2027–2036 en haut, 2037–2046 en bas. On prend un livre, il est posé sur le bureau,
s'ouvre en un **carnet** au sommaire composé de douze mois. Un clic sur un mois
affiche son récit et sa notice d'archive. La feuille peut se déplacer, se plier,
se déplier ou se jeter.

## Lancer

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # version statique dans dist/
npm run preview    # sert dist/
```

Node 20.19+ ou 22.12+ (requis par Vite 8). Tout est local : la police est empaquetée, les
textures sont dessinées dans des canvas, et les sons sont synthétisés.

## Ce qu'il y a sur le bureau

| DEsk                     | Ici                                                        |
| ------------------------ | ---------------------------------------------------------- |
| fenêtres en papier       | feuilles d'encre électronique, coin corné (Plier / Déplier / Jeter), bords à tirer, rangement à gauche ou à droite en lâchant contre le bord |
| le tiroir (dock)         | le tiroir : Frise, Plan, Carnet, Guide, Réglages, Sortie (touche **D**) |
| le rayonnage d'applis    | le rayonnage des vingt années (touche **A**), la frise étant accessible avec **F** ou le tiroir |
| la boîte aux lettres     | le courrier pneumatique : messages du musée (touche **N**) |
| le Control Panel         | le pupitre : vu-mètres, volume, lampe, néons, leviers, SORTIR, clé + ÉTEINDRE (touche **C**) |
| la porte (écran verrouillé) | l'entrée du musée, à l'aller comme au retour (touche **L**) |
| la lampe qui éclaire tout | la lampe du bureau (cliquable), qui s'allume à l'entrée   |

Autres touches : **F** frise, **M** plier la feuille au premier plan,
**Tab** passer d'une feuille à l'autre, **← →** tourner les pages,
**Échap** revenir au bureau. Dans un livre, **Sommaire** revient aux douze mois ;
le sélecteur permet de choisir directement janvier, décembre ou tout autre mois.

## Modifier le contenu

Le contenu est réparti dans deux fichiers :

- `src/data/years.js` : les vingt années (titre, couleur, introduction, deux objets d’archive et douze mois) ;
- `src/data/monthly-stories.js` : les douze récits de chaque année. Chaque entrée contient un titre, un résumé et un développement ; le récit s'affiche en deux paragraphes et le résumé sert d'aperçu dans le sommaire ;
- `START_YEAR`, `END_YEAR`, `YEAR_RANGE`, `SHELF_COLUMNS` : bornes du parcours et disposition du rayonnage ;
- `LETTERS` : les messages qui arrivent dans la boîte aux lettres pendant la visite.

Le champ `art` d'un objet choisit son illustration dans `src/ui/art.js`
(dessins SVG ; on peut en ajouter).

## Organisation

```
src/
  main.js            contrôleur : vues, livres, tiroir, courrier, porte
  audio.js           sons synthétisés (Web Audio)
  tween.js           animations
  data/years.js      années 2027–2046 et objets d’archive
  data/monthly-stories.js  les 240 récits mensuels
  scene/stage.js     rendu Three.js, caméra, points de vue, qualité
  scene/room.js      la pièce : bureau, rayonnage, pupitre, boîte, lampe, porte
  scene/textures.js  textures dessinées en canvas
  ui/windows.js      les feuilles et leurs gestes
  ui/sheets.js       ce qui est imprimé sur les feuilles
  ui/console.js      le pupitre
  ui/art.js, icons.js  illustrations et icônes
  style.css          typographie, matières et adaptation aux écrans
```

Les réglages (graphismes, son, lampe, néons, animations réduites) sont gardés
dans le navigateur.

## Performances

- **Rendu à la demande** : aucune boucle de rendu au bureau ou à l'entrée
  lorsque rien ne bouge. Les gestes et les déplacements de caméra relancent
  le rendu. Le rayonnage tourne au maximum à 24 images/s au repos, le pupitre
  à 10 ; en animations réduites, leurs mises à jour sont espacées d'une seconde.
- **Onglet masqué** : le rendu et ses minuteries sont suspendus ; la scène est
  rafraîchie au retour.
- **Lueur facultative, coupée par défaut** : ses modules et ses buffers GPU
  sont créés à sa première activation. Sans lueur, le rendu est direct.
- **Graphismes Auto** : résolution limitée à deux millions de pixels,
  densité adaptée à l'appareil et baisse du niveau si le coût moyen des images
  devient trop élevé. Les choix explicites au pupitre sont conservés. Le mode
  **Éco** réduit davantage la résolution et coupe ombres et lueur.
- **Ombres sur demande** : recalcul lors des mouvements des objets, sans
  recalcul systématique pendant les déplacements de la caméra.
- **Géométries fixes regroupées par matériau**, éclairage du rayonnage
  simplifié, textures murales et sols en 512 × 512. Les livres restent indépendants
  pour conserver la sélection et leur animation.
- **Une seule police WOFF2** (JetBrains Mono, 21 Ko). Les titres et les textes
  utilisent les polices système. Les illustrations ne clignotent plus et les
  effets de scan ont été retirés.
- **Particules à la demande** : buffer alloué au premier effet, densité plafonnée,
  mémoire libérée à la fin ; aucun effet en animations réduites.
- Les réglages sont appliqués immédiatement ; leur sauvegarde est différée
  pendant le glissement des curseurs pour éviter les écritures synchrones répétées.

Le rayonnage contient vingt livres indépendants, avec douze cartes par année.
Seule la page du mois consulté est créée dans le DOM ; le sommaire n’ajoute
aucune illustration animée. Les récits s’appuient sur les objets d’archive de
chaque année. La sélection, le survol et l’animation de prise sont conservés. Le plan et la
frise donnent également accès aux vingt années, avec un défilement horizontal
sur les petits écrans.

`window.__mfp` donne accès à `stage`, `room` et `THREE` en mode développement
pour examiner les positions des livres et les statistiques du rendu.

Les carnets annuels ont une présentation sur papier clair : sommaire en deux
colonnes sur grand écran, une seule colonne sur téléphone, et récits composés
comme des pages de lecture. Les notices et dessins des objets se déplient en
bas du texte. Leur ouverture, leur pliage et leur fermeture sont immédiats,
sans retournement 3D, zoom ou particules. Les contenus des 240 mois sont
conservés.
