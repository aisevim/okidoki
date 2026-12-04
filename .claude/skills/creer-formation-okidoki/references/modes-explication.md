# Choisir la façon d'expliquer

## Sommaire
1. Le principe : la représentation a la structure du concept
2. Types de sujets et représentations
3. Les 10 modes d'explication
4. Schéma fidèle ou métaphore
5. Quand animer, quand ne pas animer
6. Revoir une formation existante : le diagnostic
7. Présenter les propositions à l'utilisateur

## 1. Le principe

Tversky, Morrison et Bétrancourt (2002, *International Journal of Human-Computer Studies*) posent deux conditions pour qu'un schéma animé aide :
- **la congruence** : ce qui change à l'écran correspond à ce qui change dans le concept ;
- **l'appréhension** : le changement est assez lent et assez clair pour être perçu.

Ils montrent aussi que beaucoup de « succès » de l'animation venaient en fait de l'interactivité, ou d'une version animée qui contenait plus d'information que la version fixe.
https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf

Conséquence : on choisit d'abord ce que *fait* le sujet (une structure, une suite d'états, un échange), puis la représentation qui a la même forme. Le style vient ensuite.

## 2. Types de sujets et représentations

| Type de sujet | Représentation recommandée | Exemples réels | Métaphore utile et son piège |
|---|---|---|---|
| Architecture, composants | Schéma de blocs fidèle, révélé couche par couche ; surbrillance de ce dont on parle ; isométrique seulement si l'empilement a un sens (hôte → noyau → conteneur) | Scène de Docked ; schémas de Julia Evans | « Conteneur = boîte maritime » : juste pour l'emballage standard, faux pour l'isolation (le conteneur partage le noyau de l'hôte, ce n'est pas une VM) |
| Processus dans le temps (démarrage, cycle de vie, pipeline) | Frise avancée par le lecteur ; une étape = un état stable ; retour arrière possible | Démarrage de PID 1 | « Relais » : juste pour l'ordre, mais il cache ce qui se passe en parallèle (services lancés en même temps par systemd) |
| Graphes, structures de données (historique Git, arbres, dépendances) | Graphe 2D fidèle ; on n'anime que la différence avant/après une commande | Learn Git Branching, Visualizing Git, Oh My Git! | « Branche = copie du code » : idée reçue grave. Une branche est une étiquette mobile qui pointe sur un commit. À réfuter |
| Machine à états (états d'un fichier Git, phases d'un pod, états d'un processus) | Diagramme d'états où le lecteur déclenche les transitions ; état courant en surbrillance ; transition impossible refusée et expliquée | Diagrammes d'états Mermaid | Feu tricolore : juste pour la notion d'état, faux s'il fait croire à un cycle fixe |
| Algorithme | Simulation qui exécute le vrai algorithme, pas à pas, avec réglage de vitesse | Red Blob Games | Métaphores physiques (eau qui se répand) : utiles si la simulation reste exacte |
| Protocole, échange entre acteurs (HTTP, TLS, DNS, kubectl → API → kubelet) | Diagramme de séquence : acteurs en colonnes, un message par étape, contenu réel du message (`curl -v`, `dig`) | Diagrammes de séquence Mermaid | « Lettre et enveloppe » : juste pour l'encapsulation, faux pour TLS si on laisse croire que tout est chiffré dès le premier message |
| Configuration, syntaxe (YAML, ligne de commande, `ls -l`) | Anatomie annotée : chaque élément relié au passage de la doc officielle ; montrer l'erreur réelle produite par une faute | explainshell | Pas de métaphore : le fichier lui-même est le meilleur schéma |
| Performances, ordres de grandeur | Échelle comparative manipulable ; ramener à l'échelle humaine ; bascule linéaire / logarithmique | Essais de Bartosz Ciechanowski ; documents réactifs de Bret Victor | Frappant, mais chaque chiffre doit être sourcé et daté (le matériel change) |
| Concept abstrait (permissions, isolation, espaces de noms) | De la scène concrète au schéma, puis à la vraie notation (`rwxr-x---`) | Zines de Julia Evans ; OverTheWire Bandit (les permissions vécues en vrai) | « Pièces avec serrures » : juste pour lire et écrire, faux pour `x` sur un répertoire (droit de traverser) |

## 3. Les 10 modes d'explication

| # | Mode | Ce que c'est | Pour | Exemple | Risque |
|---|---|---|---|---|---|
| 1 | Schéma fidèle pas à pas | Le vrai schéma du système, révélé couche par couche au rythme du lecteur | Architecture | Docked | Tout montrer d'emblée, et surcharger |
| 2 | Graphe vivant + terminal rejoué | Commande réelle → sortie réelle → différence animée dans le graphe | Git, arbres, dépendances | Learn Git Branching (simulé), Oh My Git! (réel) | Sorties périmées si on ne les régénère pas |
| 3 | Frise | Une étape = un état stable ; aller-retour libre | Démarrage, cycle de vie, CI | PID 1 | Cacher le parallélisme |
| 4 | Machine à états jouable | Le lecteur déclenche les transitions ; les transitions impossibles sont refusées et expliquées | États de fichiers Git, phases d'un pod | Mermaid | Oublier des transitions réelles |
| 5 | Diagramme de séquence | Acteurs en colonnes, un message par étape, contenu réel | HTTP, TLS, DNS, API Kubernetes | Mermaid | Simplifier jusqu'à l'erreur (aller-retour oublié) |
| 6 | Anatomie annotée | Chaque morceau d'une commande ou d'un fichier relié à la doc | YAML, options, `ls -l` | explainshell | Paraphraser la doc de travers |
| 7 | Simulation manipulable | Curseurs ou paramètres qui recalculent un modèle | Algorithmes, ordonnancement, ordres de grandeur | Red Blob Games, Ciechanowski | Modèle faux mais séduisant : l'exposer et le sourcer |
| 8 | Récit avec réfutation | Un personnage, un problème concret, un encadré « Idée reçue » | Motiver un outil, concepts abstraits | Zines de Julia Evans | Détails de décor inutiles ; métaphore trompeuse |
| 9 | Défi | Un état à atteindre en peu de commandes | Consolider, se tester | Niveaux de Learn Git Branching ; Bandit | Décourager un débutant complet : donner de l'aide, puis l'estomper |
| 10 | Exemple travaillé estompé | Solution complète → solution à trous → problème | Toute procédure en plusieurs commandes | Scénarios Killercoda | Rester trop longtemps en mode exemple : les avancés s'ennuient |

**Règles de proposition.**
- **Combien de modes.** Proposer 2 ou 3 modes adaptés au type de sujet, et dire pour chacun pourquoi il convient.
- **Combiner.** Les modes se combinent : 2 + 10 + 9 pour Git, 3 + 8 pour le démarrage de Linux, 5 + 6 pour HTTP. Le mode 8 (récit) peut servir de fil à toute une formation.
- **Changer de mode.** Une même formation peut changer de mode d'un chapitre à l'autre : chaque leçon choisit sa scène (`scene:'…'`).

## 4. Schéma fidèle ou métaphore

Prendre le **schéma fidèle** dans deux cas :
- le lecteur devra un jour lire la représentation réelle : `git log --graph`, `ls -l`, un YAML, `kubectl get` ;
- la métaphore impose une propriété fausse : copie, cycle fixe, chiffrement total, machine virtuelle.

Garder la **métaphore** pour entrer dans le sujet, puis l'estomper vers la vraie notation en trois temps au plus : scène imagée, schéma épuré, sortie réelle. C'est le « concreteness fading » (Fyfe, McNeil, Son et Goldstone, 2014, *Educational Psychology Review* 26, 9-25). https://link.springer.com/article/10.1007/s10648-014-9249-3

Un thème peut être métaphorique (gare de triage pour Git) tant que la *structure* du schéma reste fidèle : les voies dessinent le vrai graphe des commits.

## 5. Quand animer, quand ne pas animer

La méta-analyse de Höffler et Leutner (2007, *Learning and Instruction* 17(6), 722-738) porte sur 26 études et 76 comparaisons. Elle trouve un avantage moyen et modeste des animations sur les images fixes (d = 0,37). L'avantage est plus fort quand l'animation montre le phénomène lui-même (d = 0,40) que quand elle décore. Il est le plus fort pour les savoir-faire procéduraux (d = 1,06). https://fis.leuphana.de/en/publications/instructional-animation-versus-static-pictures-a-meta-analysis/

Animer :
- ce qui change réellement dans le temps : une étiquette de branche qui avance, un paquet qui circule, un état qui bascule ;
- seulement le changement entre deux étapes, lentement, de façon à pouvoir le rejouer et le mettre en pause.

Ne pas animer :
- ce qui est une structure fixe : une séquence d'images fixes avancées par le lecteur suffit ;
- les décors, particules, rotations 3D et boucles qui ne disent rien. Ils prennent l'attention sans rien apprendre (principe de cohérence de Mayer).

## 6. Revoir une formation existante : le diagnostic

Avant de proposer, écrire un diagnostic court, leçon par leçon :
1. Quel est le type de sujet (section 2) ?
2. Que montre la scène actuelle, et est-ce la même structure que le concept ?
3. Où la scène trahit-elle le concept ? Les signes à chercher :
   - mouvement décoratif ;
   - plusieurs changements à la fois ;
   - métaphore qui induit une propriété fausse ;
   - étiquettes loin des objets ;
   - placement à la main de ce qui devrait découler des données (comme les commits Git placés par coordonnées dans la scène isométrique).
4. Que retenir des formations existantes sur ce point (`etat-de-l-art.md`) ?

Puis proposer 2 ou 3 modes, avec une maquette de la même étape dans chacun.

## 7. Présenter les propositions à l'utilisateur

Pour chaque proposition, donner :
- **une image** : la même étape réelle, en clair et en sombre ;
- **une ligne de justification** : le type de sujet et la raison du choix ;
- **une ligne de risque ou de coût** : par exemple une nouvelle scène à écrire dans le moteur ;
- **les formations existantes** qui le font, s'il y en a.

Finir par la recommandation et la question. Ne pas commencer la production avant la réponse, sauf si l'utilisateur a dit de choisir à sa place.
