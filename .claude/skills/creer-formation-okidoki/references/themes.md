# Proposer des thèmes visuels

Le moteur reste le même ; l'habillage change à chaque formation. Le thème vient du monde que décrit la formation : on choisit un lieu ou un objet réel du sujet, et on en tire les couleurs, les polices, la scène et **un seul** détail mémorable.

## Méthode

1. **Inventorier le monde du sujet.**
   - L'origine des noms : Kubernetes vient du grec « timonier » ; Docker évoque les dockers d'un port.
   - Les objets du métier.
   - La culture des utilisateurs : terminal, pages de manuel, schémas au tableau.
2. **Écrire 3 thèmes contrastés**, jamais 3 variantes du même :
   - **sobre et fidèle** : l'univers de l'outil lui-même (terminal, documentation, plan technique), idéal quand la syntaxe compte ;
   - **métaphorique** : un lieu ou un métier qui a la même *structure* que le sujet. Pour Git : une gare de triage, où les voies dessinent le graphe des commits ;
   - **dessiné ou original** : style croquis, carnet ou zine, qui annonce « schéma, pas plan exact » ; ou une idée plus libre.
3. **Décrire chaque thème en 5 lignes** : monde, couleurs (4 à 6 valeurs nommées, clair et sombre), polices (titres, lecture, code), scène (comment sont dessinés les éléments du mode choisi), détail mémorable.
4. **Évaluer chaque thème** dans un petit tableau :

| Critère | Question |
|---|---|
| Congruence | La métaphore suggère-t-elle une propriété fausse ? |
| Lisibilité | Le texte atteint-il un contraste de 4,5:1, et les éléments graphiques de 3:1, dans les deux modes ? |
| Coût | Combien de formes de scène à dessiner, et y a-t-il une police à charger ? |
| Sobriété | Le décor reste-t-il en retrait du contenu ? |

5. **Rendre et montrer** (section suivante). Recommander un thème, puis demander.

## Rendre des propositions

L'utilisateur juge sur image, pas sur une description.

- **Une maquette par thème** : une page HTML de 1280×800 qui reprend la mise en page réelle (en-tête, titre de leçon, scène, carte d'étape avec « En clair » et terminal).
- **Du vrai contenu** : la même étape d'une vraie leçon, avec une vraie sortie d'essai.
- **Une capture par mode d'affichage** : Playwright, clair et sombre, assemblées l'une sous l'autre dans une seule image par thème. Envoyer les images avec SendUserFile.
- **Les polices** : si le réseau n'atteint pas Google Fonts, les installer en local avec `npm i @fontsource/<police>` et les déclarer dans un CSS local.
- **Pour comparer des modes** : même méthode, en gardant un thème neutre, pour que l'œil compare la manière de montrer et non l'habillage.

## Pièges à éviter

- **Les œuvres protégées.** Aucun personnage, logo ou élément visuel d'une marque, même en clin d'œil appuyé. Un nom ou une allusion originale reste possible (la moustache d'okidoki).
- **Les réflexes génériques.** Le fond crème avec titre serif et accent terre cuite ; le fond noir avec un seul accent néon ; les cartes arrondies identiques avec ombre grise ; les petites étiquettes en capitales espacées au-dessus de chaque titre.
- **La police de titre dans le texte courant.** Elle sert aux titres ; le texte courant utilise une police de lecture.
- **L'information portée par la couleur seule.** Doubler avec une forme, un libellé ou un motif.
- **La reprise par défaut.** Ne pas reprendre le thème d'une autre formation sans le proposer comme une option parmi d'autres.

## Thèmes déjà faits

| Formation | Monde | Polices (titres / lecture / code) | Détail mémorable |
|---|---|---|---|
| Docked | Terminal à conteneurs : quai le jour, asphalte sous les lampes la nuit | Big Shoulders / Archivo / IBM Plex Mono | Un vrai numéro de conteneur ISO 6346 par étape |
| PID 1 | Carte électronique vue de dessus | Martian Mono / Atkinson Hyperlegible Next | La puce « 1 » |
| Accueil okidoki | Borne d'arcade, jeu de plateforme rétro | Pixelify Sans / Atkinson Hyperlegible Next | Le Bonhomme qui saute et cligne des yeux |
| Git, proposition A « Aiguillage » | Gare de triage : commits en stations ou wagons, branches en signaux | Barlow Condensed / Barlow / JetBrains Mono | Tableau des départs à palettes pour les compteurs |
| Git, proposition C « Registre » | Archives : fiches tamponnées, intercalaires | Courier Prime / Libre Franklin / IBM Plex Mono | Coups de tampon rouge pour les compteurs |

## Appliquer le thème choisi

- **Le code du thème** va dans `sources/<id>/build.py` (blocs « THÈME — à remplacer »), ou dans un fichier `theme_<x>.py` exécuté par `build.py`, comme pour Git. On y règle le logo, les polices, les couleurs (`:root` avec `light-dark()`), `COL`, le fond de scène, les formes propres au thème et les notes de design en tête du CSS.
- **La carte de l'accueil** : couleur, fond et logo dans `sources/accueil/formations.json`.
