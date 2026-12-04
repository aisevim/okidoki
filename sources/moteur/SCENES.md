# Scènes du moteur : le contrat

Le moteur commun (le **socle**) gère la navigation, les étapes, le cours détaillé, le glossaire, la progression et la traduction. La **scène**, elle, dessine le schéma d'une étape. Chaque leçon peut choisir la sienne avec `scene:'nom'` dans `L({...})`. Sans ce champ, la leçon garde la scène isométrique d'origine (`iso`), celle de Docked et PID 1.

## Ce que le socle fournit à une scène

- L'état cumulé de l'étape, calculé par le socle à partir de `show`, `add`, `rm` et `set` :
  - les éléments visibles ;
  - la géométrie de chaque élément (`x`, `y`, `w`, `d`, `h`, `z`) ;
  - ses libellés `l` et `s` ;
  - sa forme `kk`.
- Les liens (`links`, `wires`) et les flux (`flows`), que le socle trace entre les points d'attache.
- Le cadrage automatique, les animations d'entrée, le clic vers la fiche du glossaire, et les boutons rejouer et pause.

## Ce qu'une scène doit fournir

Une scène s'enregistre dans `SCENES.nom = {…}`. Ses fichiers sont dans `moteur/scenes/`.

| Membre | Rôle |
|---|---|
| `P(x, y, z)` | projette un point de la leçon en pixels |
| `body(g, f)` | dessine un élément dans son repère local ; `f` vaut `{hl, bad, ghost}` |
| `chip(g, f)` | dessine l'étiquette de l'élément (chaîne vide si `body` l'écrit déjà) |
| `anchor(g)` | donne le point d'attache des liens et des flux |
| `linksUnder` | à `true`, les liens passent sous les éléments |

## Règles à respecter

- **Glossaire.** Chaque élément reste un `<g class="n" data-id="…">`. Le socle s'en sert pour ouvrir la fiche, et `verifier.py` pour vérifier qu'elle existe.
- **États.** `hl`, `bad` et `ghost` doivent se voir : mis en avant, en erreur, effacé.
- **Mouvement réduit.** Pas d'animation propre à la scène quand le système demande moins de mouvement.
- **Thèmes.** Les couleurs passent par les variables CSS du thème (`--ink`, `--panel`, `--acc`…) et par `COL`. Un thème peut régler un style de scène, par exemple `G2D_STYLE` pour la scène graphe.

## Scènes disponibles

| Scène | Pour | Formes (`kk`) | Formation |
|---|---|---|---|
| `iso` (défaut) | des objets posés sur un plateau : machines, conteneurs, puces | celles du thème | Docked, PID 1 |
| `graphe` | historique de commits, zones, étiquettes qui se déplacent | `plat`, `doc`, `commit`, `ref`, `person` | Git |
| `sequence` | protocole, échange entre acteurs | `acteur` (en-tête + ligne de vie, `d` = longueur), `msg` (flèche de `x` à `x+w`, `dir:'left'` pour l'autre sens, `l` au-dessus, `s` en dessous) | à venir |
| `anatomie` | commande ou fichier annoté | `tok` (morceau, annoté par `s`) | à venir |
| `etats` | machine à états | `etat` ; transitions par `wires` ou `links` avec libellé ; l'état courant en `hl` | à venir |

`sequence`, `anatomie` et `etats` utilisent la même scène à plat que `graphe` (`moteur/scenes/graphe.js`). On peut donc mélanger leurs formes dans une même leçon. Les coordonnées sont en unités de 40 px. Laisser assez d'écart entre deux états pour le libellé de la transition (au moins 3 unités).

## Ajouts communs (`moteur/commun.py`)

`build.py` exécute `commun.py` après le thème, dans `modele/` comme dans `git/`. Il ajoute :

| Fonction | Dans la leçon | Ce que voit le lecteur |
|---|---|---|
| Code en ligne | `` `git add` `` dans un texte | du code, sans glossaire à l'intérieur |
| Quiz de fin de leçon | `quiz:[{q, c:[…], r, e}]` (au moins 3 questions, contrôlé) | « Teste-toi » à la dernière étape et à la fin du cours détaillé ; réponse et explication au clic |
| Question de rappel | `rappel:{q, c, r, e}` dans une étape | « Avant de continuer » sous l'étape |
| Essai de la leçon | `essai:{outil:'Git 2.43.0', date:'2026-12-01', script:'trois-zones'}` | « Testé avec Git 2.43.0 » dans l'en-tête ; « Sortie réelle · Git 2.43.0 · essai du 1 décembre 2026 » au-dessus du terminal et des blocs de code |
| Code non testé | première ligne du bloc : `# non testé (documentation)` | bandeau « Non testé : tiré de la documentation » ; ces lignes ne sont pas comparées aux essais |
| Simplification assumée | `simpl:'…'` dans une étape | encadré « Simplification » sur la scène |
| Résumé de scène | automatique | texte lu par les lecteurs d'écran (`aria-live`) : éléments, mise en avant, flux, simplification |
| Réduire les animations | automatique | bouton dans la barre du haut (gardé dans le navigateur) ; le réglage du système est aussi respecté |
| Une animation par étape | automatique | les flux de la scène passent une fois à l'arrivée sur l'étape, puis la scène s'immobilise ; « Rejouer » (R) les relance. Pas de voyant qui clignote, de halo qui pulse ni de pointillés qui défilent sans fin |

## Terminal à essayer

`moteur/modules/terminal.js` ajoute un bouton « Essayer » au panneau Terminal.
- **Ce qu'il rejoue.** Le lecteur tape les commandes de l'étape (Tab les complète) et voit la sortie enregistrée dans le code de l'étape, c'est-à-dire celle d'un essai réel. Rien n'est exécuté.
- **Une commande d'une autre étape** est signalée avec le numéro de cette étape.
- **Toute autre commande** reçoit un message qui rappelle que le terminal rejoue un essai et ne lance pas l'outil.

## Contrôles (`outils/verifier.py`, `outils/regles.py`)

Sur une formation du moteur commun, `verifier.py` bloque dans ces cas :
- une leçon a moins de 3 questions de quiz ;
- une leçon montre des sorties sans `essai` déclaré ;
- l'essai déclaré n'a pas de fichier `essais/<script>.txt` contenant la version de l'outil ;
- une animation CSS continue avec le mouvement réduit demandé ;
- un texte n'atteint pas 4,5:1 de contraste, en clair ou en sombre.

Il avertit quand une couleur de scène n'atteint pas 3:1 sur le fond des éléments. Ce fond est celui de la scène, ou `--fond-elements` si le thème le définit, par exemple des fiches claires sur un fond sombre.

## État actuel

- **Docked et PID 1** gardent leur moteur. Ils ne passent pas encore par `commun.py`, c'est prévu lors de leur révision.
- **La scène isométrique** n'est pas encore sortie dans `scenes/iso.js`.
