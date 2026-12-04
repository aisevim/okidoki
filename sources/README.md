# Sources des formations okidoki

Ce dossier contient tout ce qu'il faut pour reconstruire le site : l'accueil `index.html`, `pid1/` et `docked/`. Les pages du site sont générées : on ne les modifie jamais à la main. On modifie les sources, puis on reconstruit.

La méthode (vérification des sources, format d'une leçon, animations, thème, rédaction) est décrite dans [METHODE.md](METHODE.md).

## Contenu

| Dossier | Rôle |
|---|---|
| `moteur/moteur.html` | moteur commun des formations récentes : scène 3D, étapes, cours détaillé, glossaire, progression, traduction |
| `modele/` | modèle de nouvelle formation : moteur commun, thème de PID 1 à remplacer, une leçon d'exemple |
| `pid1/` | formation PID 1 : `content.js` (chapitre 1 et plan), `chapters/` (autres chapitres), `build.py` (thème), `VERIFICATION.md` |
| `<id>/COUVERTURE.md` | notions de la documentation officielle et leçon qui explique chacune (contrôlé par `verifier.py`) |
| `docked/` | formation Docked, avec son propre moteur plus ancien : `base.html`, `chapters/`, `lessons-new.js`, `fixes.py`, `design_patch.py`, `build.py`, `VERIFICATION.md` |
| `accueil/` | accueil okidoki : `template.html` (page), `formations.json` (liste des formations, couleurs, logos, parcours), `programme.json` (généré) |
| `outils/` | scripts : créer, construire, vérifier, comparer les sorties, capturer |
| `moteur/SCENES.md` | contrat des scènes (iso, graphe, séquence, anatomie, états), fonctions communes (quiz, essai, simplification…) et contrôles |
| `moteur/commun.py` | ajouts communs au moteur, exécutés par le `build.py` de chaque formation récente |
| `<id>/essais/` | scripts d'essai rejouables et leurs sorties réelles |
| `<id>/ETAT-DE-L-ART.md` | ce qu'on retient des formations existantes sur le sujet |

## Installer (une fois)

Il faut Python 3 et Playwright (un navigateur piloté par script) :

```sh
pip3 install playwright
python3 -m playwright install chromium
```

## Commandes

Toutes se lancent depuis la racine du site (le dossier `okidoki/`).

```sh
# créer une formation (dossier sources/<id>, entrée sur l'accueil, première construction)
python3 sources/outils/nouvelle_formation.py reseau "Paquet" "Les réseaux, du câble au navigateur"

# construire une formation, puis la copier dans le site et mettre l'accueil à jour
python3 sources/outils/construire.py reseau
python3 sources/outils/construire.py tout        # toutes les formations
python3 sources/outils/construire.py accueil     # seulement l'accueil

# contrôler : une section de cours par étape, récap, sources, glossaire, erreurs JavaScript (FR et EN),
# couverture de la documentation officielle (COUVERTURE.md), sorties comparées aux essais,
# et pour le moteur commun : quiz, essais versionnés, mouvement réduit, contrastes (outils/regles.py)
python3 sources/outils/verifier.py reseau

# sorties montrées dans les leçons comparées aux essais réels (sources/reseau/essais/*.txt)
python3 sources/outils/sorties.py reseau

# captures d'écran (clair, sombre, mobile) dans sources/reseau/captures/
python3 sources/outils/captures.py reseau                    # première leçon de chaque chapitre
python3 sources/outils/captures.py reseau lire-cette-formation
```

Deux variables d'environnement facultatives :

- `OKIDOKI_CHROME` : chemin d'un Chrome à utiliser à la place de celui de Playwright ;
- `OKIDOKI_FONTS` : fichier CSS de polices locales, pour les captures sans accès à Google Fonts.

## Créer une formation, pas à pas

1. **Créer la formation** avec `nouvelle_formation.py <id> "<Nom>" "<Accroche>" ["<Accroche en anglais>"]`. L'identifiant ne contient que des minuscules, des chiffres et des tirets ; il sert de nom de dossier et de clé de progression. Le script crée la formation avec une leçon d'exemple, l'ajoute à l'accueil et la construit.
2. **Remplir `sources/<id>/COUVERTURE.md`** à partir du sommaire de la documentation officielle. Chaque notion y est rattachée à une leçon, ou écartée avec une raison. Le plan en découle (voir METHODE.md, « Couvrir tout le sujet »).
3. **Écrire les leçons.**
   - Le chapitre 1 et le plan vont dans `sources/<id>/content.js` ; la leçon d'exemple montre chaque champ.
   - Les chapitres suivants vont dans `sources/<id>/chapters/NN-nom.js` : d'abord les leçons, puis `//@@GLOSS`, puis les entrées du glossaire.
   - Si la première leçon change, reporter son identifiant dans `PREMIERE`, en haut de `build.py`.
4. **Remplacer le thème** : les blocs marqués « THÈME — à remplacer » dans `sources/<id>/build.py` (logo, polices, couleurs, scène, mouvements, notes de design).
5. **Habiller la carte de l'accueil** dans `accueil/formations.json` : couleur, fond, logo, thème, niveau. Le champ `apercu`, facultatif, donne une adresse à ouvrir hors GitHub Pages. Le bloc `parcours` regroupe des formations dans un ordre conseillé.
6. **Construire, vérifier et capturer**, puis relire les captures.
7. **Consigner les vérifications** dans `sources/<id>/VERIFICATION.md` et dans la Sheet.
8. **Commit et push.**

## Où vont les fichiers

- `construire.py <id>` écrit `sources/<id>/index.html`, puis le copie dans `<id>/index.html` (le site).
- Il régénère ensuite `index.html` (l'accueil) et `sources/accueil/programme.json`.
- `sources/*/index.html` et `captures/` sont des fichiers produits : ils sont ignorés par git (`sources/.gitignore`).

## Avec Claude

Le skill `creer-formation-okidoki` (dossier `.claude/skills/creer-formation-okidoki/`) guide toute la démarche : cadrage, étude du sujet, choix de la façon d'expliquer et du thème, vérification, écriture, contrôles.
