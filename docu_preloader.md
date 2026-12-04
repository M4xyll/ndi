# Documentation du préchargeur npm

Le package `ndi-preloader-helloworld` fournit un écran de chargement léger, accessible et personnalisable. Il affiche une animation de machine à café, une barre de progression de 0 à 100 % et deux textes personnalisables pendant le chargement de la page. Il ne possède aucune dépendance externe.

## 1. Conception

L'animation est un GIF réalisé par nos soins avec Piskel. Le package est composé de deux fichiers :

- `index.js` crée le préchargeur, suit le chargement des images, met à jour la progression et retire automatiquement l'écran lorsque la page est prête ;
- `style.css` contient toute la mise en forme, l'affichage responsive et les règles d'accessibilité liées à la réduction des animations.

Le fichier `package.json` déclare le package comme un module JavaScript ES (`"type": "module"`) et exporte la fonction principale ainsi que sa feuille de style. Seuls `index.js` et `style.css` sont inclus lors de la publication npm.

## 2. Installation

### Depuis npm

Dans un projet utilisant npm et un bundler comme Vite, exécuter :

```bash
npm install ndi-preloader-helloworld
```

### Depuis le dossier local du projet

Il est également possible de tester le package avant sa publication. Depuis le projet qui doit l'utiliser, exécuter :

```bash
npm install ../preloader
```

Le chemin doit être adapté à l'emplacement du dossier `preloader`.

### Vérification du package

Depuis le dossier `preloader`, la syntaxe du fichier JavaScript peut être vérifiée avec :

```bash
npm test
```

## 3. Utilisation

Importer la fonction et la feuille de style dans le fichier JavaScript principal de l'application, puis appeler la fonction une seule fois :

```js
import { createPreloader } from "ndi-preloader-helloworld";
import "ndi-preloader-helloworld/style.css";

createPreloader({
  gif: "/assets/New_Piskel.gif",
  title: "Votre Litha expresso se prépare…",
  subtitle: "Encore quelques instants."
});
```

Le chemin donné à `gif` doit être accessible par le navigateur. Avec Vite, par exemple, un fichier placé dans `public/assets/New_Piskel.gif` est disponible à l'adresse `/assets/New_Piskel.gif`.

L'appel doit avoir lieu lorsque `document.body` existe. Un script chargé comme module à la fin de la balise `<body>` convient :

```html
<script type="module" src="/src/main.js"></script>
```

Aucune action de l'utilisateur n'est nécessaire. Le préchargeur :

1. recense les images présentes dans la page ;
2. fait progresser la jauge jusqu'à 90 % à mesure que ces images sont chargées, y compris lorsqu'une image produit une erreur ;
3. attend l'événement `load` de la fenêtre, qui indique que les ressources de la page sont prêtes ;
4. passe à 100 %, effectue un fondu de 400 ms, puis se retire du DOM.

Si aucun GIF n'est fourni, une tasse `☕` est affichée à la place.

## 4. Options disponibles

La fonction `createPreloader(options)` accepte un objet facultatif :

| Option | Type | Valeur par défaut | Description |
| --- | --- | --- | --- |
| `gif` | `string` | `""` | URL du GIF affiché au centre du préchargeur. |
| `title` | `string` | `"Votre Litha expresso se prépare..."` | Titre principal de l'écran. |
| `subtitle` | `string` | `"Encore quelques instants."` | Texte placé sous « Chargement en cours ». |
| `devMode` | `boolean` | `false` | Force une animation de cinq secondes afin de pouvoir tester le rendu. |

Exemple de test :

```js
createPreloader({
  gif: "/assets/New_Piskel.gif",
  title: "Préparation de votre visite…",
  subtitle: "Le café est presque prêt !",
  devMode: true
});
```

`devMode` doit rester à `false` en production, car il impose une attente minimale de cinq secondes.

## 5. Personnalisation graphique

Les styles peuvent être surchargés après l'import de `ndi-preloader-helloworld/style.css`. Les principaux sélecteurs sont :

```css
/* Arrière-plan général et couleur de texte */
.coffee-preloader {
  background: #17243b;
  color: #ffffff;
  font-family: system-ui, sans-serif;
}

/* Carte centrale */
.coffee-preloader__card {
  background: #223451;
  border-color: #3c5375;
}

/* Petit texte « UN INSTANT » */
.coffee-preloader__eyebrow {
  color: #ffd166;
}

/* Sous-titre */
.coffee-preloader__heading p {
  color: #c8d4e5;
}

/* Fond des segments encore vides */
.coffee-preloader__progress > div {
  background: #52647e;
}

/* Libellés « DÉBUT » et « TERMINÉ » */
.coffee-preloader__scale {
  color: #c8d4e5;
}
```

La couleur des segments remplis évolue automatiquement selon la progression : rouge de 0 à 24 %, orange de 25 à 49 %, jaune de 50 à 74 %, puis vert à partir de 75 %. Ces couleurs sont définies dans `index.js`.

## 6. Ajouter un son de fin facultatif

Le package ne joue aucun son par défaut. Un son peut être ajouté dans l'application qui utilise le préchargeur :

```js
const endSound = new Audio("/assets/cafe-pret.mp3");

window.addEventListener("load", () => {
  endSound.play().catch(() => {
    // Certains navigateurs interdisent la lecture avant une interaction.
  });
}, { once: true });
```

Les navigateurs peuvent bloquer la lecture automatique d'un son tant que l'utilisateur n'a pas cliqué ou appuyé sur une touche. Pour une expérience fiable et accessible, il est recommandé de proposer un bouton « Activer le son » et de conserver le son comme une option désactivée par défaut.

## 7. Accessibilité et compatibilité

- La progression utilise le rôle ARIA `progressbar` et met à jour `aria-valuenow` de 0 à 100.
- Le GIF possède un texte alternatif décrivant la machine à café.
- La règle `prefers-reduced-motion` supprime les transitions pour les personnes ayant demandé moins d'animations dans leur système.
- La carte s'adapte aux petits écrans et devient défilable si sa hauteur dépasse celle de la fenêtre.
- Le package utilise les modules ES et nécessite donc un navigateur moderne ou un outil de compilation adapté.

## 8. Publication du package

Avant une nouvelle publication, augmenter le numéro de version dans `preloader/package.json`, tester le fichier puis contrôler le contenu qui sera envoyé :

```bash
cd preloader
npm test
npm pack --dry-run
npm publish
```

La commande `npm publish` nécessite un compte npm connecté et les droits de publication sur le nom `ndi-preloader-helloworld`.
