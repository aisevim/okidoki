---
name: creer-formation-okidoki
description: Générateur de formations interactives okidoki (pages d'apprentissage pas à pas comme PID 1, Docked ou Git). Sert à créer une formation sur un nouveau sujet, ajouter ou réécrire une leçon, revoir des animations qui expliquent mal, choisir une façon de montrer ou un thème visuel, vérifier une formation sur les sources officielles et des essais réels, puis construire et contrôler les pages. À utiliser dès qu'on parle d'okidoki, d'une formation, d'un cours ou d'une leçon interactive à créer, enrichir, corriger ou auditer, ou d'un sujet technique à enseigner à des débutants (Linux, Git, réseau, conteneurs, Kubernetes, etc.), même si le mot « okidoki » n'est pas prononcé.
---

# Générateur de formations okidoki

Une formation okidoki est une page web unique, en français, qui enseigne un sujet technique à quelqu'un qui part de zéro.
- **Les étapes.** Chaque étape a une scène qui montre, une phrase « En clair » et un cours détaillé.
- **Les compléments.** Un glossaire, des sources officielles et des sorties de commandes issues d'essais réels.
- **Le site.** Il est dans le dépôt `okidoki` (publié sur https://aisevim.github.io/okidoki/). Tout ce qui sert à le produire est dans `sources/`. Les chemins ci-dessous partent de la racine du dépôt.

Le but n'est pas de remplir un gabarit : c'est que le lecteur comprenne. La forme (manière de montrer, animations, narration, thème) se choisit donc pour chaque sujet, et peut être complètement différente d'une formation à l'autre. Le fond (exactitude, sources, essais) suit toujours les mêmes règles.

## Les règles qui ne bougent pas

1. **Rien ne vient de mémoire.**
   - Chaque affirmation vient d'une source officielle ouverte et lue.
   - Chaque sortie de commande vient d'un essai réel, scripté et rejouable.

   Une erreur dans une formation pour débutants se propage : le lecteur n'a aucun moyen de la repérer.
2. **La forme suit le sujet, pas la formation précédente.** Un historique Git est un graphe, un démarrage une suite d'états, un protocole un échange entre acteurs. La représentation doit avoir la même structure que le concept : c'est le principe de congruence. Une vue reprise par habitude, comme l'isométrique de Docked pour Git, ajoute du bruit sans rien expliquer.
3. **On propose, l'utilisateur choisit.**
   - **La façon d'expliquer** : au moins 2 modes d'explication, chacun montré sur la même étape.
   - **Le thème** : au moins 3 thèmes, rendus en clair et en sombre.
   - **La décision** : recommander une option en disant pourquoi, puis attendre la réponse.

   L'utilisateur a son goût et son public, et refaire une formation entière coûte cher.
4. **Poser les questions qui changent le résultat.** Avant de concevoir, poser les questions dont la réponse change ce qu'on va construire, pas celles dont la réponse est déjà connue.
5. **Pas de commit ni de push.** Donner les commandes git ; l'utilisateur les lance lui-même.

## Trouver le bon parcours

| Demande | Parcours |
|---|---|
| Nouvelle formation sur un sujet | Phases 1 à 6 |
| Nouvelle leçon dans une formation existante | Phases 2, 4, 5, 6. Le mode et le thème sont déjà choisis. Si la leçon relève d'un autre type de sujet que le reste (par exemple un protocole dans une formation d'architecture), repasser par la phase 3 pour cette leçon |
| « Les animations expliquent mal », revoir la forme | Phase 3 (diagnostic et propositions), puis 5 et 6 |
| Nouveau thème | Phase 3, partie thème, puis 6 |
| Vérifier ou auditer une formation | Phase 4 sur l'existant, puis 6 ; lire `references/verification.md` |
| Créer une nouvelle façon de montrer dans le moteur | `references/moteur.md`, partie « Ajouter une scène » |

Avant tout, lire `sources/README.md` (commandes, organisation) et regarder la formation concernée : `COUVERTURE.md`, `VERIFICATION.md`, son `build.py`.

## Phase 1 : cadrer

Poser les questions en une fois (outil de questions si disponible, 4 questions au plus par carte), en proposant des réponses par défaut. Ne pas reposer une question dont la réponse est déjà dans la conversation ou dans la mémoire.

- **Public et niveau** : qui apprend ? A-t-il déjà ouvert un terminal ? Quelles idées reçues a-t-il probablement ?
- **Objectif** : que saura-t-il *faire* à la fin ? Formuler une tâche observable (« créer une branche et la fusionner »).
- **Environnement** : système et versions des outils à tester ; le lecteur pratiquera-t-il sur sa machine ou seulement dans la page ?
- **Durée** : temps total et par séance. Cela fixe le nombre de leçons.
- **Exactitude** : qui relit ? Des illustrations non testées sont-elles acceptables si elles sont étiquetées ?
- **Accessibilité** : contraintes connues (lecteur d'écran, sensibilité au mouvement) ?

Sans réponse, prendre la lecture la plus raisonnable, la dire en une ligne, et continuer.

## Phase 2 : étudier le sujet

1. **La couverture.** Ouvrir le sommaire de la documentation officielle et remplir `sources/<id>/COUVERTURE.md` : chaque notion, sa page, la leçon qui l'explique ou « hors sujet : raison ». Le format est dans `outils/couverture.py`, et `verifier.py` le contrôle. C'est ce qui évite d'oublier une notion importante.
2. **L'état de l'art.** Regarder 2 à 4 formations ou explications existantes du même sujet (WebSearch, WebFetch), en partant de `references/etat-de-l-art.md`. Pour chacune, noter :
   - ce qu'elle fait bien comprendre, et comment (mode, interaction) ;
   - ce qu'elle simplifie à tort, ou ses erreurs ;
   - ce qui manque à un débutant.

   Le noter dans `sources/<id>/ETAT-DE-L-ART.md`. On s'en inspire pour la manière de montrer, jamais pour le contenu ni les visuels, qu'on ne recopie pas.
3. **Les idées reçues.** Lister les erreurs probables du débutant sur ce sujet (FAQ officielles, avertissements de la doc, « idées reçues » des formations existantes). Chacune deviendra une réfutation dans la leçon qui la touche.
4. **Le plan.** En tirer un plan qui suit les dépendances : rien n'est utilisé avant d'avoir été présenté, et le vocabulaire vient avant le mécanisme.

Montrer à l'utilisateur le plan, le résumé de la couverture (notions écartées comprises) et ce qu'on retient des formations existantes. Attendre son accord avant la phase 3.

## Phase 3 : choisir la façon d'expliquer et le thème

### La façon d'expliquer

Lire `references/modes-explication.md`.
1. **Classer.** Classer chaque chapitre selon son type de sujet : architecture, processus dans le temps, graphe, machine à états, protocole, syntaxe, ordres de grandeur, concept abstrait.
2. **Choisir des modes.** Retenir 2 ou 3 modes qui conviennent. Une formation peut changer de mode d'un chapitre à l'autre, puisque chaque leçon choisit sa scène.
3. **Montrer.** Dessiner la même étape réelle dans chaque mode : maquette HTML, capture en clair et en sombre (voir `references/themes.md`, « Rendre des propositions »). Envoyer les images.
4. **Recommander.** Pour chaque mode, dire en une ligne pourquoi il convient à ce type de sujet et son risque. Recommander un mode, puis demander.
5. **Chiffrer.** Si le mode choisi demande une scène que le moteur n'a pas encore, le dire, avec le travail que cela représente (`references/moteur.md`).

Quand on revoit des animations existantes, commencer par le diagnostic : quel est le type de sujet, que montre la scène actuelle, et où elle trahit le concept (mouvement décoratif, métaphore qui induit une propriété fausse, trop de choses qui changent en même temps). Ensuite seulement, proposer.

### Le thème

Lire `references/themes.md`.
1. **Proposer 3 thèmes contrastés**, tirés du monde du sujet : un sobre et fidèle, un métaphorique, un dessiné ou original.
2. **Les montrer sur la même étape**, en clair et en sombre.
3. **Évaluer chacun** sur la congruence, la lisibilité, le coût et la sobriété.
4. **Recommander, puis demander.**

Ne jamais reprendre par défaut le thème d'une autre formation.

## Phase 4 : vérifier et essayer

Lire `references/verification.md`. En bref :
- **Les affirmations.** Lister les affirmations de la leçon et les vérifier une par une dans la source officielle, à la section précise, en notant la version de la doc.
- **Les essais.** Écrire un script d'essai rejouable dans `sources/<id>/essais/<leçon>.sh`, avec sa sortie dans `<leçon>.txt`. On fixe tout ce qui varie (dates, identité, configuration, langue, version) pour que deux exécutions donnent la même sortie. On ne recopie jamais une sortie à la main.
- **Les statuts.** Chaque élément montré est soit testé (version et date), soit tiré de la documentation et non testé, soit une simplification pédagogique. Le texte le dit.
- **La version.** Chaque leçon qui montre des sorties déclare `essai:{outil, date, script}` ; le script affiche la version de l'outil en premier.
- **La trace.** Consigner le lot dans `sources/<id>/VERIFICATION.md` : environnement, essais, points précisés ou corrigés, sources lues.

Ne pas inventer de bilan chiffré : ne compter que ce qui a été compté.

## Phase 5 : écrire et animer

Lire `references/pedagogie.md` et, pour le format technique d'une leçon, `sources/METHODE.md` et `sources/moteur/SCENES.md`. Les règles qui comptent le plus :

- **Une seule chose nouvelle par étape** : un seul changement à suivre des yeux, et du mouvement seulement là où quelque chose change vraiment dans le temps.
- **Le vocabulaire avant le mécanisme.** Une étape ou une fiche présente les mots avant de s'en servir.
- **Le texte collé au schéma.** Les étiquettes sont dans la scène, et ce dont parle « En clair » est mis en surbrillance.
- **Un exemple complet d'abord, puis on estompe.** Commande expliquée, puis commande à compléter, puis commande à écrire. On peut s'appuyer sur le terminal à essayer quand le moteur l'a.
- **Se tester.** Chaque leçon a un `quiz` d'au moins 3 questions, plus une question de `rappel` sur une ou deux étapes clés. Quand une idée reçue est en jeu, la réfuter explicitement.
- **Dire ce que le schéma simplifie.** Quand il omet un détail, le nommer dans `simpl` : le lecteur voit l'encadré « Simplification ».
- **Une métaphore pour entrer, puis la vraie notation.** On part de l'image, on passe au schéma épuré, puis à la vraie sortie, en trois étapes au plus.
- **Le ton.** On tutoie, avec des phrases courtes et un exemple concret par idée. Chaque terme est défini à sa première apparition.

## Phase 6 : construire, contrôler, montrer

- **Construire.** `python3 sources/outils/construire.py <id>` construit la formation et l'accueil.
- **Vérifier.** `python3 sources/outils/verifier.py <id>` doit signaler zéro problème et zéro erreur JavaScript. Il contrôle :
  - la structure et la couverture ;
  - les sorties, comparées aux essais ;
  - les quiz et les essais déclarés avec leur version ;
  - le mouvement réduit et les contrastes.

  Relire chaque avertissement, et décider avec l'utilisateur de ceux qu'on garde.
- **Regarder.** `python3 sources/outils/captures.py <id> <leçon>` fait les captures ; les regarder vraiment, en clair, en sombre et sur mobile. Contrôler l'accessibilité avec `references/accessibilite.md`.
- **Montrer.** Publier un aperçu (artifact) et demander l'avis avant de tout copier dans le dépôt.
- **Copier.** Copier dans `~/Dev/okidoki`, puis donner les commandes git.

Réponse finale courte, en français : ce qui a changé, ce qui a été précisé ou corrigé, ce qui reste à décider, et les commandes git.

## Références

| Fichier | À lire quand |
|---|---|
| `references/modes-explication.md` | On choisit ou revoit la manière de montrer (phase 3) |
| `references/pedagogie.md` | On écrit ou anime une leçon (phase 5) |
| `references/themes.md` | On propose des thèmes ou des maquettes de modes (phase 3) |
| `references/verification.md` | On vérifie, on fait des essais, on audite (phase 4) |
| `references/accessibilite.md` | On contrôle une scène ou un thème (phase 6) |
| `references/etat-de-l-art.md` | On étudie les formations existantes (phase 2) |
| `references/moteur.md` | On a besoin de savoir ce que le moteur sait faire, ou d'y ajouter une scène |
