# ERP HBC – portail (interface seulement)

Interface React + Vite du portail ERP HBC : écran de chargement, connexion, tuiles des applications.
**Pas de serveur ni de comptes à lui** : la connexion est celle de GestiStock (session Django, cookie).

## Lancer sur le PC
1. Lancer GestiStock comme d'habitude : `demarrer-gestistock.bat` (Django sur le port 8000).
2. Double-cliquer sur **`demarrer-erp.bat`** (la première fois, il installe les modules : 1 à 2 minutes).
3. Ouvrir **http://127.0.0.1:3001** (toujours `127.0.0.1`, pas `localhost` : c'est ce qui partage la connexion avec GestiStock sur `127.0.0.1:3000`).

## Vérifier la réponse de GestiStock
Une fois connecté, ouvrir **http://127.0.0.1:3001/api/session/** : le navigateur affiche ce que GestiStock renvoie
(nom, département, rôles). À recopier dans la note du projet si les noms de champs diffèrent de ceux attendus dans `src/api.js` (`lireSession`).

## Fichiers
- `vite.config.js` : port 3001, proxy `/api` → `http://127.0.0.1:8000` (en-tête Host conservé : `changeOrigin: false`).
- `src/api.js` : appels `/api/session/`, `/api/connexion/`, `/api/deconnexion/` (jeton `X-CSRFToken` lu dans le cookie `csrftoken`), messages d'erreur.
- `src/config.js` : liste des applications (ordre des designs), adresse de GestiStock, durée du chargement, tuiles vides.
- `src/pages/` : `Chargement.jsx`, `Connexion.jsx`, `Portail.jsx`.
- `src/assets/` : logo HBC (copie de `logo-hbc.png`) et images des tuiles, préparées à partir du dossier `icônes/` (taille et position de chaque image reprises des designs, 300 × 300 px).
- Adresse de la tuile GestiStock : réglée dans `src/config.js` (développement : `http://127.0.0.1:3000` ; version construite : `/stock/`). On peut la forcer avec la variable `VITE_ADRESSE_GESTISTOCK` dans un fichier `.env.local`.

## Construire
`npm run build` → dossier `dist/` (servi plus tard à la racine `/` par le service Render de GestiStock).
