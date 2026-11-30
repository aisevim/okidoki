---
name: creer-formation-okidoki
description: Créer ou enrichir une formation interactive okidoki (comme PID 1 ou Docked) — nouveau sujet, nouvelles leçons, thème, vérification des sources, construction et contrôle.
---

# Créer une formation okidoki

Les formations okidoki sont des sites d'une seule page, en français, qui partent de zéro. Chaque étape montre une scène animée, puis un cours détaillé. Le site est publié sur https://aisevim.github.io/okidoki/. Tout ce qui sert à le construire est dans `sources/`. Les chemins ci-dessous partent de la racine du dépôt.

## Avant de commencer

1. Lire `sources/README.md` (commandes, organisation des dossiers) et `sources/METHODE.md` (principes, vérification, format d'une leçon, animations, thème, rédaction, checklist). Ces deux fichiers font foi.
2. Ne jamais éditer un `index.html` à la main : modifier les sources, puis reconstruire.
3. Installer Playwright si besoin : `pip3 install playwright`, puis `python3 -m playwright install chromium`.

## Nouveau sujet

1. **Créer la formation** :
   `python3 sources/outils/nouvelle_formation.py <id> "<Nom>" "<Accroche>" "<Accroche en anglais>"`
2. **La couverture.** Remplir `sources/<id>/COUVERTURE.md` à partir du sommaire de la documentation officielle, ouvert et lu, jamais de mémoire.
   - Recopier chaque notion du sommaire avec l'adresse de sa page.
   - Rattacher chaque notion à une leçon, ou l'écarter avec `hors sujet : <raison>`.
   - Montrer le tableau à l'utilisateur, en signalant ce qui est écarté.
3. **Le plan.** En tirer un plan de chapitres et de leçons qui suit les dépendances : rien n'est utilisé avant d'être présenté. Le faire valider.
4. **Le thème.** Proposer 3 thèmes tirés du monde du sujet : un lieu ou un objet réel, dont on tire les couleurs, les polices, la scène et un détail mémorable. Les montrer rendus en clair et en sombre, et faire choisir.
   - Aucun personnage, logo ou élément visuel d'une marque.
   - Pas de fond crème avec accent terre cuite.
5. **Habiller la formation.**
   - Remplacer les blocs « THÈME — à remplacer » de `sources/<id>/build.py`.
   - Habiller la carte de l'accueil dans `sources/accueil/formations.json` : couleur, fond, logo, thème, niveau. Ajouter un `parcours` si la formation s'inscrit dans un ordre conseillé.

## Chaque leçon

1. **Mettre à jour la couverture.** Si la leçon ajoute, déplace ou écarte une notion, mettre à jour `COUVERTURE.md`. Une nouvelle notion se cherche d'abord dans le sommaire officiel, pour voir ce qui l'entoure et qu'il ne faut pas oublier.
2. **Vérifier les sources.** Lister les affirmations et les vérifier dans la documentation officielle, ouverte et lue (de préférence ses sources en Markdown). Un souvenir ou un blog ne suffit pas.
3. **Faire des essais réels.** Lancer chaque commande montrée sur un vrai système et enregistrer sa sortie dans un fichier.
   - La leçon recopie ces sorties sans changer aucune valeur.
   - Une sortie coupée est marquée « # extrait ».
   - Le texte dit ce qui n'a pas été testé.
4. **Écrire la leçon.**
   - **Où :** le chapitre 1 et le plan (`PLAN`) vont dans `content.js`. Les chapitres suivants vont dans `chapters/NN-nom.js` : les leçons, puis `//@@GLOSS`, puis les entrées du glossaire.
   - **Format** (celui de la leçon d'exemple) :
     - 5 à 8 étapes, chacune avec une phrase « En clair » sans jargon ;
     - une section `read` par étape, avec le même titre ;
     - `PLUS` : analogie, cas pratique, idées reçues ;
     - `ANIM` : une animation de 4 images ;
     - un récap de 4 à 5 phrases et 4 à 10 sources ;
     - une fiche de glossaire par élément du schéma, et les liens `{@id}`.
   - **Ton :** tutoyer le lecteur.
5. **Construire et contrôler.**
   - `python3 sources/outils/construire.py <id>` construit la formation et l'accueil.
   - `python3 sources/outils/verifier.py <id>` doit signaler zéro problème et zéro erreur JavaScript, couverture comprise.
   - Relire chaque avertissement de couverture. Pour une notion nommée avant sa leçon, déplacer la leçon, définir le mot sur place ou ajouter un lien `{@id}`.
   - `python3 sources/outils/captures.py <id> <leçon>` fait les captures ; les regarder en clair, en sombre et sur mobile.
6. **Garder une trace.**
   - Une ligne par affirmation dans la Sheet, onglet « Vérification sourcée », avec le statut Confirmé, Précisé ou Corrigé.
   - Une entrée dans `sources/<id>/VERIFICATION.md`.

## Finir

- Ne jamais faire de commit ni de push : donner les commandes `git add`, `git commit` et `git push`, que l'utilisateur lance lui-même.
- Réponse finale courte, en français : ce qui a changé, les points précisés ou corrigés, et les commandes git.
