# GDED – Gestion des Demandes d'Engagement de Dépenses (HBC)

Module de l'ERP HBC. Interface seulement pour l'instant (React 18 + Vite 6), d'après la maquette
« GDED - Maquette Application » et la charte HBC (comme GestiStock et l'accueil de l'ERP).

## Lancer
Double-cliquer sur `demarrer-gded.bat`. Le navigateur s'ouvre sur http://127.0.0.1:3002.
Au premier lancement, les modules sont installés (une ou deux minutes, Internet nécessaire).

## Version de démonstration
Le serveur du GDED n'existe pas encore. En attendant :
- en bas du menu, **« Voir en tant que »** permet de prendre le rôle de chacun (Mme Hasina saisisseur Logistique,
  Mr Haja Valideur N1 Logistique, Comptable, Valideur N2, Trésorier, Administrateur…) ;
- les DED et les budgets sont gardés **dans le navigateur** de ce PC ; « Remettre les données d'exemple » repart de zéro ;
- chaque onglet garde son propre compte : ouvrir le Saisisseur dans un onglet et le Valideur dans un autre montre
  la mise à jour automatique (sans rafraîchir).

## Circuit d'une DED
Saisie (Saisisseur) → Valideur N1 (son département) → Comptable (catégorie + budget) → Valideur N2 (contrôle
budgétaire : alerte à partir de 80 %, **validation bloquée au-delà de 100 %**) → Trésorier (paiement : date,
référence, observation ; le moyen de paiement peut changer).
N° automatique : `26_LOG_0005` (année, département, numéro).

## Écrans
Tableau de bord · Saisie (+ Mes demandes avec « Où en est-elle ? ») · Valideur N1 · Comptable · Valideur N2 ·
Trésorerie · Budgets (créés et modifiés par le Comptable) · Journal (page blanche pour l'instant).
Le menu ne montre que les écrans du rôle de la personne.

## Plus tard : branchement sur le serveur
- `src/config.js` : passer `MODE_DEMO` à `false`. Le GDED utilisera alors la connexion de l'accueil de l'ERP
  (`/api/session/`, même session que GestiStock) et les rôles GDED donnés par le serveur.
- `src/donnees/service.js` : chaque fonction (envoyer, valider, imputer, payer, budgets…) deviendra un appel
  à l'API `/api/gded/…`. Les règles « qui voit quoi » seront appliquées par le serveur.
- Le proxy de `vite.config.js` envoie déjà `/api` au Django de l'ERP (port 8000).

## Fichiers
`src/App.jsx` (écrans et menu selon le rôle) · `src/pages/` (un fichier par écran) · `src/composants/`
(menu, fenêtres, jauges, fiche d'une DED, écran de validation commun N1/N2) · `src/donnees/` (références,
données d'exemple, service) · `src/styles.css` (charte HBC) · `src/assets/gded.png` (icône de la tuile GDED).
