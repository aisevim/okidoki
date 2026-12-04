# Formations et explications interactives existantes

Point de départ pour la phase 2. On regarde ce qu'elles font bien comprendre et comment, mais on ne recopie ni leur contenu ni leurs visuels. Pour un sujet absent de cette liste, chercher « interactive tutorial <sujet> », « visualizing <sujet> » et « explorable <sujet> », et regarder la documentation officielle (beaucoup ont un parcours d'initiation).

Les lignes marquées *(non vérifié)* n'ont pas été confirmées sur le site officiel lors de la recherche : les ouvrir avant d'en dire quoi que ce soit.

| Ressource | Format | Ce qui marche | Limites | Exactitude |
|---|---|---|---|---|
| Learn Git Branching (learngitbranching.js.org) | Simulation + niveaux à réussir | Le graphe des commits se redessine à chaque commande ; un état à atteindre | Ni l'index, ni les fichiers, ni les conflits ; une partie de Git seulement | Simulation entièrement en JavaScript, qui peut s'écarter du vrai Git |
| Oh My Git! (ohmygit.org) | Jeu de cartes + vrai terminal | Les cartes portent à la fois l'action et la doc ; les structures internes sont montrées en direct | Application de bureau, pas de version web | Vrais dépôts, vrai Git |
| Visualizing Git (git-school.github.io/visualizing-git) | Terminal simulé + graphe | Montre ce qui se passe sous le capot ; mode présentateur | Liste fermée de commandes ; écarts signalés dans ses tickets (`branch -D`, `master`/`main`) | Simulation |
| explainshell.com | Anatomie annotée d'une ligne de commande | Chaque argument est relié au passage exact de la page de manuel | Dépend des pages man indexées ; extraction automatique faillible | Source primaire (pages man) |
| Bartosz Ciechanowski (ciechanow.ski) | Essai long + simulations manipulables | Une petite simulation par notion ; progression très graduelle | Très coûteux à produire | Modèles codés à la main |
| Josh W. Comeau (joshwcomeau.com) | Guide interactif | Les démos sont du vrai CSS rendu par le navigateur du lecteur | Un seul auteur | Fidèle par construction (rendu réel) |
| Bret Victor, *Explorable Explanations* (worrydream.com, 2011) | Document réactif | Le lecteur joue avec les hypothèses de l'auteur et voit les conséquences | Concept plus que plateforme | Le modèle est exposé, donc vérifiable |
| Red Blob Games (redblobgames.com) | Diagrammes d'algorithmes manipulables | Les diagrammes exécutent l'algorithme lui-même ; code ouvert | Pseudo-code simplifié | Exécution réelle de l'algorithme |
| Distill.pub | Articles de recherche interactifs relus | Diagrammes au service de l'intuition | En pause depuis juillet 2021 (coût de relecture trop élevé) | Relecture par les pairs |
| Seeing Theory (seeing-theory.brown.edu) | Visualisations de statistiques | Rend tangibles des notions abstraites | Mises à jour incertaines | Relu par des enseignants |
| OverTheWire Bandit (overthewire.org) | Défis en vrai SSH | Chaque mot de passe s'obtient par une vraie commande | Peu d'explications | Environnement réel |
| The Missing Semester (missing.csail.mit.edu) | Notes, vidéos, exercices sur sa machine | Pragmatique, applicable tout de suite | Rien ne vérifie les exercices | Versionné par édition |
| Killercoda (killercoda.com) | Scénarios guidés en vraies VM | Vrai Linux et vrai Kubernetes dans le navigateur | Sessions limitées dans le temps ; qualité variable selon l'auteur | Réel ; scénarios versionnés dans GitHub |
| Play with Docker | Labs + hôte Docker éphémère | Vrai moteur Docker | « Plusieurs machines » simulées par Docker-in-Docker | Réel, avec cette limite |
| Tutoriels Kubernetes (kubernetes.io) | Parcours officiel | Doc versionnée | Le terminal intégré (Katacoda) a disparu en 2023 ; renvoie vers des services tiers | Officiel |
| Zines de Julia Evans (wizardzines.com) *(non vérifié)* | Bande dessinée | Une idée par page, schémas faits main, ton curieux | Pas d'interaction | À vérifier |
| Linux Journey *(non vérifié)* | Leçons courtes + quiz | Découpage fin | Pas de shell | À vérifier |
| Nicky Case (ncase.me) *(non vérifié)* | Simulations jouables + récit | Récit court, manipulation immédiate | Modèles simplifiés | Simulation explicite |
| The Pudding, scrollytelling *(non vérifié)* | Récit qui avance au défilement | Une idée par écran | Pénible au clavier, mouvement imposé | Vérification journalistique |

## Leçons pour okidoki

- **Le terminal rejoué.** Il se situe entre la simulation (Learn Git Branching) et le réel (Oh My Git!). C'est le bon compromis pour une page unique, à condition de dire qu'il rejoue un essai réel daté, et de ne pas laisser croire qu'il exécute n'importe quelle commande.
- **Une simulation avoue ses limites.** Si une scène simule, elle dit sur quelle partie du sujet elle porte.
- **Aucune dépendance à un service extérieur.** Katacoda a fermé : son accès public a cessé en juin 2022, et les tutoriels Kubernetes qui l'utilisaient ont cessé de marcher en mars 2023. Un environnement réel distant ne peut être qu'un lien « pour aller plus loin ».
- **La qualité coûte cher.** Distill s'est arrêté parce qu'un article demandait plus de 50 heures de relecture bénévole. Mieux vaut peu d'interactions, mais justes.

Sources principales : https://github.com/pcottle/learnGitBranching · https://ohmygit.org/ · https://github.com/git-school/visualizing-git/issues · https://github.com/idank/explainshell · https://worrydream.com/ExplorableExplanations/ · https://www.redblobgames.com/ · https://distill.pub/2021/distill-hiatus/ · https://seeing-theory.brown.edu/ · https://missing.csail.mit.edu/about/ · https://killercoda.com/about · https://training.play-with-docker.com/about/ · https://github.com/kubernetes/website/discussions/38878
