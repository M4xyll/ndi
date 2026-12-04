# Documentation du projet — Musée du futur

## Informations générales

- **Projet :** Musée du futur — Nuit de l’Info 2026
- **Version en ligne :** <https://ndi.atacq.fr>
- **Format :** expérience web interactive composée d’un musée, de mini-jeux, d’un espace de compte et de plusieurs expériences annexes
- **Technologies principales :** HTML, CSS, JavaScript, Canvas 2D, Three.js, Node.js, Caddy et systemd

> La section « Solutions détaillées des énigmes » contient tous les spoilers nécessaires à l’évaluation du projet.

---

## 1. Présentation du projet

Le Musée du futur propose une exploration allant de 2026 à 2046. Le visiteur découvre une cité interactive, des pavillons thématiques, des habitants, des objets et des projections sur la technologie, l’environnement, la santé, l’espace et la société.

Le projet ne se limite pas à une suite de pages. La carte centrale permet de se déplacer librement, d’entrer dans des bâtiments, de rencontrer des personnages et de lancer différentes expériences :

- un questionnaire de sensibilisation à la cybersécurité ;
- un jeu de recherche visuelle parmi de nombreux boutons ;
- un casino futuriste utilisant les points du compte ;
- un musée en trois dimensions, appelé **Desk Remake** ;
- une démonstration du préchargeur publié sous forme de package npm ;
- une boutique fictive présentant plusieurs interfaces produit adaptatives.

La progression des jeux et les points sont rattachés au compte du visiteur. La visite narrative de la carte est sauvegardée localement dans le navigateur.

---

## 2. Parcours utilisateur

### 2.1 Accueil

La page d’accueil présente le musée, sa chronologie et l’équipe. Une barre de navigation commune permet d’accéder aux principales pages du projet.

Le bouton **Commencer la visite** ouvre la carte interactive.

### 2.2 Carte de la cité

La carte est le centre de l’expérience. Le personnage peut se déplacer à la souris, au clavier ou à l’aide du plan. Le visiteur peut :

- entrer dans neuf pavillons du musée ;
- examiner quatre œuvres par pavillon ;
- parler aux habitants ;
- visiter leurs maisons ;
- accomplir quatre projets de quartier ;
- retrouver des fragments de mémoire ;
- rejoindre les expériences annexes grâce aux maisons-portails.

### 2.3 Maisons-portails

Dans le plan, la section **Maisons et passages** contient quatre destinations spéciales :

| Maison | Destination |
| --- | --- |
| La Maison des défis | Questionnaire cybersécurité |
| La Maison du hasard | Casino futuriste v2 |
| La Maison du passage | Démonstration du préchargeur |
| La Maison du bureau | Desk Remake |

Les six autres maisons appartiennent aux habitants et restent liées aux quêtes narratives.

### 2.4 Comptes et progression

Un compte est obligatoire pour les jeux qui attribuent ou utilisent des points. Le visiteur peut :

- créer un compte ;
- se connecter et se déconnecter ;
- consulter son nombre de points ;
- modifier son mot de passe ;
- supprimer définitivement son compte.

Toute nouvelle inscription doit être validée par un administrateur avant la première connexion. L’administrateur dispose d’une page dédiée pour consulter les demandes, les approuver ou les refuser. Cette décision est contrôlée par le backend lors de chaque tentative de connexion.

### Comptes de démonstration

| Profil | Identifiant | Mot de passe |
| --- | --- | --- |
| Utilisateur validé | `visiteur_demo` | `Visiteur-NDI-2026!` |
| Administrateur | `admin_demo` | `Admin-NDI-2026!` |

Application : <https://ndi.atacq.fr> — Administration : <https://ndi.atacq.fr/admin.html>

Nous avons retenu une validation humaine obligatoire pour donner un rôle concret à l’administration et protéger l’accès aux jeux qui manipulent les points. Le contrôle est effectué côté serveur : masquer un bouton dans le navigateur ne permet pas de contourner un statut en attente ou refusé. Les anciens comptes restent approuvés afin que la migration ne coupe pas leur accès.

Les mots de passe ne sont jamais enregistrés en clair. Ils sont salés puis hachés avec `scrypt`. La session utilise un cookie `HttpOnly`, `SameSite=Strict` et `Secure` en production.

---

## 3. Fonctionnement technique

### 3.1 Organisation générale

```text
NuitDeLinfo-2026/
├── backend/       Serveur Node.js, API, comptes et points
├── desk-remake/   Musée en trois dimensions construit avec Vite et Three.js
├── LG/            Carte principale et casinos
├── preloader/     Package npm autonome du préchargeur
└── site/          Accueil, comptes, questionnaire, jeu des boutons et boutique
```

### 3.2 Frontend principal

Le dossier `site` contient les pages classiques et leurs ressources. Les scripts communiquent avec le backend par l’intermédiaire de routes `/api/...` sur le même domaine.

La barre de navigation détecte la session active : le lien **Connexion** devient automatiquement **Mon compte** lorsque le visiteur est authentifié.

### 3.3 Carte interactive

La carte `LG/v1/index.html` utilise un canvas et du JavaScript sans framework. Les bâtiments et les décors sont dessinés ou générés en SVG. Elle comprend :

- un système de déplacement et de recherche de chemin ;
- une caméra et une mini-carte ;
- des scènes intérieures ;
- des dialogues à choix ;
- des quêtes persistantes dans le navigateur ;
- des réglages d’accessibilité et de commandes ;
- une ambiance sonore synthétisée localement.

### 3.4 Backend Node.js

Le backend est volontairement léger et n’utilise aucune dépendance externe. Il repose sur les modules natifs de Node.js.

Il assure :

- l’inscription et la connexion ;
- les sessions ;
- le changement de mot de passe et la suppression du compte ;
- la lecture et la mise à jour des points ;
- la validation serveur des réponses du questionnaire ;
- la sélection serveur du bouton intrus ;
- les parties et mises du casino.

Les données sont enregistrées dans `backend/data/users.json`. Les écritures sont sérialisées et passent par un fichier temporaire avant un remplacement atomique, afin de limiter les risques de corruption.

### 3.5 Desk Remake

Desk Remake utilise Three.js et Vite. Il représente un bureau en trois dimensions contenant vingt livres, de 2027 à 2046, ainsi que des fiches mensuelles et des outils de navigation.

En développement, Vite utilise le port `5173`. En production, l’application compilée est servie sous `/desk-remake/`. Un bouton **Retour à la carte** permet de revenir au musée principal.

### 3.6 Préchargeur npm

Le dossier `preloader` contient le package `ndi-preloader-helloworld`. Il fournit une fonction `createPreloader` et une feuille de style autonome. Le composant :

- suit le chargement des images ;
- affiche une progression visuelle ;
- respecte la préférence de réduction des animations ;
- se retire automatiquement lorsque la page est prête.

### 3.7 Production

En production :

- Caddy sert le domaine et gère automatiquement HTTPS ;
- le backend écoute uniquement sur l’interface locale ;
- Caddy transmet les appels API au backend ;
- systemd démarre le backend au démarrage du VPS et le relance en cas de panne ;
- les comptes sont conservés dans un répertoire persistant séparé du code déployé.

---

## 4. Installation locale

### 4.1 Prérequis

- Node.js 18 ou une version plus récente ;
- npm ;
- un navigateur moderne.

### 4.2 Lancer le site et le backend

Depuis le dossier `backend` :

```bash
npm start
```

Le site principal devient accessible sur <http://127.0.0.1:3000>. Il faut utiliser le serveur Node pour les comptes, le questionnaire, le jeu des boutons et le casino.

### 4.3 Lancer Desk Remake

Depuis le dossier `desk-remake` :

```bash
npm install
npm run dev
```

Desk Remake devient accessible sur <http://127.0.0.1:5173>.

### 4.4 Vérifications

```bash
cd backend
npm test

cd ../preloader
npm test

cd ../desk-remake
npm run build
```

---

## 5. Accessibilité

Le projet intègre plusieurs mesures d’accessibilité :

- navigation au clavier ;
- styles de focus visibles ;
- régions `aria-live` pour les retours des jeux ;
- textes alternatifs sur les images ;
- balises sémantiques ;
- contrastes renforcés ;
- prise en charge de `prefers-reduced-motion` ;
- mode de lecture épurée et ajustement typographique dans la boutique ;
- commandes personnalisables sur la carte ;
- contenus importants disponibles sous forme de texte.

---

# 6. Solutions détaillées des énigmes

## 6.1 Questionnaire cybersécurité

Le questionnaire comporte neuf questions. Chaque bonne réponse révèle un fragment de la phrase finale.

| Nº | Question résumée | Bonne réponse | Mot révélé |
| ---: | --- | --- | --- |
| 1 | Mot de passe le plus difficile à deviner | **Camion!Nuage7Citron** | Si |
| 2 | E-mail demandant le mot de passe | **Ne pas répondre et vérifier par un canal officiel** | vous |
| 3 | Utilité de l’authentification à deux facteurs | **Ajouter une étape de vérification** | aimez |
| 4 | Pièce jointe inattendue | **Vérifier l’expéditeur avant de l’ouvrir** | KPS |
| 5 | Pourquoi installer les mises à jour de sécurité ? | **Elles corrigent parfois des failles** | participez |
| 6 | Pourquoi sauvegarder ses fichiers ? | **Pour pouvoir les récupérer en cas de problème** | à la |
| 7 | Demande téléphonique d’un code de connexion | **Ne pas le communiquer** | nuit |
| 8 | Signe possible d’hameçonnage | **Un message qui demande d’agir immédiatement** | de |
| 9 | Vérification avant de saisir un mot de passe | **Que l’adresse correspond bien au site officiel** | l’info! |

### Phrase finale

```text
Si vous aimez KPS participez à la nuit de l'info!
```

La comparaison ignore les majuscules, les espaces répétés, les variantes d’apostrophe et la ponctuation finale.

### Attribution des points

Chaque question vaut initialement **10 points**. Une mauvaise tentative réduit de **5 points** la récompense de cette question, sans descendre sous zéro. Une question déjà validée ne rapporte pas de points supplémentaires.

---

## 6.2 Jeu des boutons — Trouver l’intrus

La page affiche **180 boutons** de même taille et de couleurs aléatoires. Le serveur choisit un index secret pour chaque compte.

Le bon bouton contient la phrase :

```text
C'est pas pas le bon bouton
```

Les autres contiennent :

```text
C'est pas le bon bouton
```

La largeur fixe masque volontairement la différence au premier regard. Il faut donc inspecter attentivement les libellés.

### Score

- valeur de départ : **50 points** ;
- chaque mauvais clic retire **10 points** à la récompense potentielle ;
- le score peut devenir négatif ;
- le gain ou la perte est appliqué au compte lorsque le bon bouton est trouvé ;
- la partie est ensuite marquée comme terminée.

Il n’existe pas de position universelle à indiquer : l’index du bouton intrus est généré aléatoirement et conservé dans la progression du compte.

---

## 6.3 Quête de Lina — La serre reprend vie

### Déclenchement

1. Parler à **Lina**.
2. Lui proposer de l’aider.
3. Rejoindre la serre indiquée par le suivi de quête.

### Solution

Activer les trois commandes dans cet ordre précis :

1. **Récupérer la pluie** ;
2. **Filtrer l’eau** ;
3. **Irriguer les racines**.

Une erreur remet toutes les vannes à zéro. Il faut alors recommencer par la pluie. Lorsque les racines reçoivent l’eau, la serre redémarre et la quête est validée.

---

## 6.4 Quête d’Elio — Un signal dans la nuit

### Déclenchement

1. Parler à **Elio**.
2. Accepter de calibrer son installation.
3. Rejoindre l’Antenne des étoiles.

### Solution

Reproduire la séquence suivante :

1. **Lune** ;
2. **Terre** ;
3. **Étoile** ;
4. **Lune**.

La séquence reste affichée à l’écran et peut également être écoutée. Une erreur remet la progression au premier symbole. La quatrième note correcte établit la liaison et termine la quête.

---

## 6.5 Quête de Nora — Une lumière à partager

### Déclenchement

1. Parler à **Nora**.
2. Accepter de réparer l’éclairage du quartier.

### Solution

Trois balises éteintes se trouvent autour de la maison de Nora. Elles sont signalées par un symbole de rotation lorsque la quête est active.

1. Activer chacune des trois balises ; leur ordre n’a pas d’importance.
2. Revenir parler à Nora lorsque le compteur indique **3 / 3**.
3. Choisir une ambiance : lumière dorée ou lumière bleue.

Les deux choix valident la quête. Ils ne changent que l’apparence de l’éclairage final.

---

## 6.6 Quête de Mira — Les voix de la cité

### Déclenchement

Parler à **Mira**, près du refuge du voyageur, puis accepter de recueillir les histoires du quartier.

### Solution

1. Écouter l’histoire complète d’au moins **trois habitants**.
2. Entrer dans au moins **deux maisons d’habitants**.
3. Retourner voir Mira.
4. Choisir l’une des deux phrases proposées pour le parvis.

Les deux phrases terminent correctement la quête :

- « Nous réparons le monde ensemble. »
- « Gardons une place pour l’inattendu. »

Le choix est narratif et modifie le message affiché sur le parvis.

---

## 6.7 Fin de la campagne de la carte

Pour obtenir la conversation finale :

1. terminer **Les voix de la cité** ;
2. terminer **La serre reprend vie** ;
3. terminer **Une lumière à partager** ;
4. terminer **Un signal dans la nuit** ;
5. retrouver Mira près du refuge.

La campagne n’impose ni chronomètre ni ordre unique entre les quatre projets.

---

## 6.8 Casino futuriste

Le casino ne possède pas de solution déterministe : les tirages sont réalisés côté serveur avec le générateur cryptographique de Node.js. Les résultats ne peuvent donc pas être déduits depuis le navigateur.

Les jeux disponibles comprennent notamment la roulette, les machines à sous, le blackjack, le poker et la résonance. Les mises sont retirées avant le tirage, puis les gains éventuels sont ajoutés au même solde de points que le questionnaire et le jeu des boutons.

---

## 7. Résumé pour l’évaluation

Le projet associe une exploration narrative, des énigmes, une progression persistante et plusieurs expérimentations d’interface. Les validations importantes sont réalisées côté serveur afin d’éviter qu’un simple changement dans le navigateur permette de s’attribuer des points. Le déploiement HTTPS, le redémarrage automatique du backend et la séparation entre le code et les données assurent enfin un fonctionnement continu en production.
