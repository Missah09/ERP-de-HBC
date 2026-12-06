# ERP HBC : note de départ (03/12/2026)

## Objectif
Construire l'interface du **portail ERP HBC** : un écran de connexion unique, puis un accueil avec les tuiles des applications. **GestiStock** (gestion de stock, déjà en service) est la première application. On se connecte une seule fois sur l'ERP, puis on ouvre chaque application sans se reconnecter.

## Règles du projet
- **Ne jamais modifier le dossier « Gestion de Stock »** (Bureau › Gestion de Stock) depuis ce projet. Seul le dossier **Bureau › Interface ERP** est connecté ici.
- L'ERP est **une interface seulement** (React + Vite). Il n'a **pas de serveur ni de comptes à lui** : il utilise la connexion de GestiStock (Django).
- Pas de mot de passe stocké dans le navigateur. Pas de jeton maison : on utilise la **session Django** (cookie).
- Toujours appeler l'API avec des **adresses relatives** (`/api/...`), jamais `http://127.0.0.1:8000/...`. C'est ce qui permettra l'intégration sans rien changer.
- Interface en **français**.

## Utilisateurs et principes d'écran
- Entreprise **HBC** (« To create a sustainable future ») : déploiement et maintenance de fibre optique. Utilisateurs d'une soixantaine d'années.
- Texte de 15 px, boutons de 42 à 52 px, menus avec icônes et libellés, lien Aide.

## Charte graphique HBC
- Bleu HBC #415F83 · bleu clair #4A86A8 · gris #919296 · anthracite #383838 · gris texte #626262.
- Fond gris-bleu léger #E6EBF1 ; cartes et tableaux blancs avec une fine ombre.
- Élément actif du menu : bleu foncé #2F4763 + barre bleu clair. Boutons principaux bleu HBC.
- Rouge réservé aux erreurs et aux alertes.
- Logos : à copier depuis GestiStock (`frontend/src/assets/logo-hbc.png` et `logo-hbc-symbole.png`) vers le dossier ERP. **Ne pas les déplacer**, les copier.

## La connexion (fournie par GestiStock)
GestiStock : Django 5.2 + Django REST Framework, base PostgreSQL. Sur le PC, Django tourne sur le port **8000**, et l'interface GestiStock sur **http://127.0.0.1:3000**.

- `GET /api/session/` : dit qui est connecté (nom, département, rôles) et pose le **cookie CSRF**. À appeler au démarrage de l'ERP.
- `POST /api/connexion/` avec `{identifiant, mot_de_passe}`.
  - En cas d'erreur, message « Identifiant ou mot de passe incorrect ».
  - **Blocage de 5 minutes après 5 essais ratés.**
  - L'identifiant ne tient pas compte des majuscules.
- `POST /api/deconnexion/`.
- Tous les envois (POST…) doivent porter l'en-tête **`X-CSRFToken`**, avec la valeur du cookie `csrftoken`. C'est ce que fait déjà `api.js` dans GestiStock.
- Si l'utilisateur n'est pas connecté, l'API répond **401**. Il faut alors revenir à l'écran de connexion.
- **Durée de la session** : elle se ferme quand on ferme le navigateur, et dure au plus 10 h.
- **1 compte = 1 appareil** : une nouvelle connexion déconnecte l'ancien appareil. Celui-ci reçoit alors des 401. Prévoir dans ce cas le message « Votre compte vient d'être ouvert sur un autre appareil… ».
- **À vérifier au premier essai** : le format exact de la réponse de `/api/session/` (noms des champs, libellés des rôles). L'appeler une fois et noter la réponse ici.

## Rôles (pour afficher les tuiles)
- **Tout compte actif** peut faire des demandes de stock.
- **Responsable Technique** : valide les demandes.
- **Responsable Logistique** : vise les réquisitions, imprime les bons, gère les mouvements de stock et les articles.
- **Administrateur** (super-utilisateur, service Informatique) : a tous les rôles ; crée les comptes dans l'écran « Comptes » de GestiStock.
- Chaque compte porte un **département** : Logistique, Technique, Finance, Direction, Informatique…
- Les comptes se gèrent **uniquement dans GestiStock**. L'ERP n'a pas d'écran de création de compte.

## Développement sur le PC
1. Lancer GestiStock comme d'habitude : `demarrer-gestistock.bat`.
2. Lancer l'ERP sur le **port 3001**. Le port 3000 est pris par GestiStock, et le port 5173 est réservé par Windows sur ce PC.
3. Configurer le proxy dans le `vite.config.js` de l'ERP :
   ```js
   export default {
     server: {
       port: 3001,
       proxy: { '/api': 'http://127.0.0.1:8000' },
     },
   }
   ```
4. **Seule retouche côté GestiStock** (configuration, pas de code) : autoriser l'origine `http://127.0.0.1:3001` pour la protection CSRF. On fait cette retouche dans le projet Claude de GestiStock, pas ici.
5. Les cookies ne dépendent pas du port. Une fois connecté sur l'ERP (port 3001), GestiStock (port 3000) est déjà connecté dans le même navigateur.
6. **Adresse de la tuile « Stock »** : la mettre dans une variable de configuration.
   - En développement : `http://127.0.0.1:3000`.
   - Après l'intégration : `/stock/`.

## Écrans à faire (d'après le design)
1. Connexion :
   - logo HBC, Identifiant, Mot de passe avec « Afficher », gros bouton « Se connecter » ;
   - mention « Mot de passe oublié ? Demandez au service Informatique. » ;
   - messages d'erreur et de blocage.
2. Accueil / portail :
   - tuiles des applications selon les rôles ;
   - nom, département et rôles de la personne ;
   - bouton « Se déconnecter ».
3. Le reste du design, écran par écran.

## Hébergement et intégration (plus tard, dans le projet GestiStock)
- **Le code reste séparé pendant le développement. L'hébergement sera commun** : le même service Render que GestiStock servira l'ERP à la racine (`/`), GestiStock sous `/stock/`, et l'API sous `/api/`. Une seule adresse, donc un seul cookie de session : c'est ce qui donne la connexion unique.
- Pas d'hébergeur séparé (Netlify, Vercel, autre service Render) pour la version réelle : le cookie de connexion n'y serait pas partagé. Les adresses `…onrender.com` ne peuvent pas non plus partager de cookie entre elles.
- Retouches prévues dans GestiStock au moment de l'intégration :
  - fonctionner sous `/stock/` (`base` de Vite) ;
  - après « Se déconnecter », revenir à la connexion de l'ERP ;
  - ajouter un bouton « ← Accueil ERP » ;
  - faire construire les deux interfaces par `build.sh`.
- Adresse conseillée : `erp.hbc-mg.com`.
