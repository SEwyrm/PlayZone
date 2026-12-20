# PlayZone

Site de jeux pour navigateur. La refonte propose le mode solo contre un bot et des salons privés entre amis.

## Jeux

- **UNO** · 2 à 4 joueurs, couleurs, cartes d’action, changement de sens et choix de couleur pour les cartes noires. Une manche se termine quand une main est vide.
- **Puissance 4** · 2 joueurs, chute des jetons, alignements et match nul. Le bot recherche plusieurs coups à l’avance.
- **Billard** · 2 joueurs, collisions, rebonds, poches, groupes de billes et règle de la boule noire. Un coup est défini par sa direction et sa puissance.
- **Football** · séance de tirs au but à deux, avec choix de la zone de tir et de la position du gardien. Cinq tirs chacun puis départage en cas d’égalité.
- **Mini-golf** · 1 à 4 joueurs, obstacles, rebonds et score au nombre de coups. Le mode solo ajoute un bot.

## Lancer le site

Servir le dossier avec un serveur HTTP local. Avec Python installé, ouvrir un terminal dans le dossier du projet puis lancer

    python -m http.server 8000

Ouvrir http://localhost:8000 dans le navigateur. Les modules JavaScript nécessitent un serveur HTTP. Le site peut aussi être hébergé sur GitHub Pages depuis la branche choisie dans les réglages Pages.

## Salons et chat

Choisir « Jouez ensemble », créer un salon et partager son code à 6 caractères. Les autres joueurs ouvrent la même version du site et saisissent le code. Le créateur choisit le jeu et lance la partie. Il doit rester connecté. Les actions et les messages sont relayés par son navigateur. Le chat propose 12 GIFs animés intégrés.

La connexion utilise WebRTC via PeerJS. Le service public PeerJS Cloud sert à mettre les navigateurs en relation. Une connexion Internet est nécessaire. Certains réseaux empêchent les connexions directes. Cette version ne fournit pas de relais TURN. Pour un déploiement durable, prévoir un service de mise en relation maîtrisé et, si nécessaire, un relais TURN. Un code de salon est destiné à être partagé uniquement avec les invités.

## Tests

Avec Node.js 18 ou ultérieur

    node tests/engine.test.mjs
    node tests/session.test.mjs

Les tests couvrent les règles, les tours, les bots, les GIFs et un salon simulé. Pour vérifier la connexion réelle, ouvrir le site dans deux navigateurs distincts, créer un salon dans le premier, rejoindre depuis le second et jouer quelques tours. Envoyer un message et un GIF dans les deux sens.
