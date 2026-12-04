# ndi-preloader-helloworld

Préchargeur léger sans dépendance, utilisé par le site de la Nuit de l'Info.

```js
import { createPreloader } from "ndi-preloader-helloworld";
import "ndi-preloader-helloworld/style.css";

createPreloader({
  gif: "/assets/chargement.gif",
  title: "La visite se prépare…",
  subtitle: "Encore quelques instants."
});
```

L'option `devMode: true` force une animation de cinq secondes pour tester le rendu. Le préchargeur suit sinon le chargement des images de la page, atteint 100 % à l'événement `load`, puis se retire du DOM.
