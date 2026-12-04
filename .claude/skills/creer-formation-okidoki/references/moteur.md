# Le moteur : ce qu'il sait faire, ce qui lui manque

Les détails techniques sont dans les fichiers du dépôt, qui font foi :
- `sources/README.md` : les commandes et l'organisation ;
- `sources/METHODE.md` : le format d'une leçon ;
- `sources/moteur/SCENES.md` : le contrat de scène et le terminal.

Ce fichier dit quoi utiliser selon le besoin, et ce qui reste à construire.

## Deux moteurs

| Moteur | Formations | Particularités |
|---|---|---|
| Ancien (`docked/base.html`) | Docked | Quiz et exercices écrits à la main ; scène isométrique |
| Commun (`moteur/moteur.html` + `modele/`) | PID 1, Git, toute nouvelle formation | `content.js` + `chapters/` ; thème dans `build.py` ; scènes interchangeables par leçon (prototype Git) ; terminal à essayer (prototype Git) |

Une nouvelle formation se crée avec `python3 sources/outils/nouvelle_formation.py <id> "<Nom>" "<Accroche>" "<Accroche en anglais>"`.

## Scènes disponibles (champ `scene` d'une leçon)

| Scène | Modes servis (voir `modes-explication.md`) | État |
|---|---|---|
| `iso` (défaut) | 1 (schéma fidèle), 3 (frise), en partie 8 | Stable : Docked, PID 1 |
| `graphe` | 2 (graphe + terminal), en partie 4 | Utilisée par Git |
| `sequence` | 5 (diagramme de séquence) : formes `acteur` et `msg` | Disponible, pas encore utilisée dans une vraie formation |
| `anatomie` | 6 (anatomie annotée) : forme `tok` | Disponible, pas encore utilisée |
| `etats` | 4 (machine à états) : forme `etat` + `wires` avec libellé | Disponible, pas encore utilisée |
| simulation | 7 | À écrire au cas par cas (« Ajouter une scène ») |

Le détail des formes et des coordonnées est dans `sources/moteur/SCENES.md`. Une scène qui sert pour la première fois dans une vraie formation se relit sur captures, en clair, en sombre et sur mobile.

## Fonctions communes (`moteur/commun.py`), à utiliser dans chaque leçon

- **`quiz`** : au moins 3 questions par leçon, contrôlé par `verifier.py`. C'est la pratique de récupération.
- **`rappel`** : une question dans une étape clé.
- **`essai`** : `{outil, date, script}` pour toute leçon qui montre des sorties. Le lecteur voit l'outil, la version et la date.
- **`# non testé (documentation)`** : première ligne d'un bloc de code qui n'a pas pu être essayé.
- **`simpl`** : la simplification assumée d'un schéma, nommée.
- **Automatique** : résumé de scène pour lecteur d'écran, bouton « Réduire les animations », code en ligne entre accents graves.

Les formations du moteur commun créées avant ces fonctions les reçoivent en reconstruisant. Docked (ancien moteur) et PID 1 ne les ont pas encore.

## Manques restants

- **Scène isométrique** : pas encore sortie dans `moteur/scenes/iso.js`.
- **Scènes de simulation** : à écrire au cas par cas.
- **Polices** : elles viennent de Google Fonts. Sans réseau, la page reste lisible avec les polices du système, mais perd son habillage.

## Ajouter une scène

1. Écrire `sources/moteur/scenes/<nom>.js`, qui s'enregistre dans `SCENES.<nom> = {P, body, chip, anchor, linksUnder}` en respectant les règles de `SCENES.md` :
   - chaque élément reste un `<g class="n" data-id>` cliquable vers sa fiche ;
   - les états `hl`, `bad` et `ghost` se voient ;
   - le mouvement réduit est respecté ;
   - les couleurs viennent des variables du thème.
2. Le brancher dans le `build.py` de la formation, comme dans `sources/git/build.py`, section « SCÈNES ».
3. Les leçons qui l'utilisent déclarent `scene:'<nom>'`. Les coordonnées `x`, `y`, `w`, `d` ont le sens que la scène leur donne ; le documenter en tête du fichier.
4. Contrôler avec `verifier.py` et `captures.py`, en clair, en sombre, sur mobile et en mouvement réduit.

Prévenir l'utilisateur du coût avant de commencer : une scène nouvelle, c'est du code moteur à tester, pas seulement du contenu.

## Construire et contrôler

```sh
python3 sources/outils/construire.py <id>      # formation + accueil
python3 sources/outils/verifier.py <id>        # structure, couverture, sorties, erreurs JS (FR et EN), quiz, essais, mouvement réduit, contrastes
python3 sources/outils/sorties.py <id>         # sorties montrées comparées aux essais
python3 sources/outils/captures.py <id> <leçon>
```

Variables utiles :
- `OKIDOKI_CHROME` : un Chrome précis ;
- `OKIDOKI_FONTS` : un CSS de polices locales, pour les captures sans accès à Google Fonts ;
- `OKIDOKI_THEME` : la variante de thème, pour une formation qui en compare plusieurs.
