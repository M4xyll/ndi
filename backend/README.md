# Backend des comptes

Le dossier `backend` se trouve à côté du dossier `site`. Le serveur utilise uniquement les modules intégrés à Node.js et sert les fichiers du dossier `site`. Aucune installation de dépendance n'est nécessaire.

## Lancer le site

Depuis le dossier `backend` :

```bash
npm start
```

Puis ouvrir <http://127.0.0.1:3000>. Il faut passer par cette adresse et non ouvrir les fichiers HTML directement, car les formulaires communiquent avec l'API.

Pour choisir un autre port :

```bash
PORT=8080 npm start
```

## Données et sécurité

Les comptes sont enregistrés dans `backend/data/users.json`, créé automatiquement au premier démarrage et exclu de Git. Les mots de passe sont salés et hachés avec `scrypt`; leur valeur d'origine n'est jamais stockée. Les sessions utilisent un cookie `HttpOnly` et expirent après sept jours. Elles sont conservées en mémoire : un redémarrage du serveur déconnecte les utilisateurs, sans supprimer leurs comptes.

En production, définir `NODE_ENV=production` afin d'ajouter l'attribut `Secure` au cookie, puis placer le serveur derrière HTTPS.

## Vérification

```bash
npm test
```
