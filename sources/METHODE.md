# Méthode des formations interactives okidoki

Ce fichier reprend le document « Méthode des formations interactives » (https://claude.ai/artifact/QHPUUU9Bnry1kASvWWAS3Y), adapté à l'organisation de `sources/`.

## Les principes

Chaque formation est un site d'une seule page, en français. Elle part de zéro et se suit seule : aucun prérequis n'est caché, et chaque notion est expliquée avant d'être utilisée.

| Principe | Ce qu'il implique |
|---|---|
| Partir de zéro | Le lecteur ne connaît rien. Chaque terme est défini à sa première apparition, puis dans le glossaire. |
| Être complet | La leçon couvre tout son sujet. Un lien vers la doc officielle complète l'explication, il ne la remplace pas. |
| Tout vérifier | Chaque affirmation vient d'une source officielle ouverte et lue. Chaque sortie de commande vient d'un essai réel. |
| Montrer avant d'expliquer | Chaque étape a un schéma animé, puis un texte court, puis le cours détaillé. |
| Un thème par sujet | L'habillage visuel vient du monde décrit (port à conteneurs, carte électronique), jamais d'un modèle générique. |
| Une notion, un ordre | Le plan suit les dépendances : rien n'est utilisé avant d'avoir été présenté. |

## Vérifier les sources et les sorties

Rien n'est publié sans une source officielle ouverte et lue. Un souvenir, un extrait de moteur de recherche ou un blog ne suffisent pas.

1. **Lister les affirmations** de la leçon : chiffres, valeurs par défaut, versions, comportements, noms de champs et de commandes.
2. **Les vérifier dans la documentation officielle.** Le mieux est de lire ses sources, par exemple le dépôt GitHub du site de doc en Markdown, plutôt qu'une page résumée.
3. **Lancer chaque commande montrée** sur un vrai système et enregistrer sa sortie dans un fichier. La leçon recopie cette sortie, jamais une sortie inventée.
4. **Marquer `# extrait`** toute sortie dont on a retiré des lignes ou des colonnes. Ne jamais en changer une valeur.
5. **Dire ce qui n'a pas été testé**, et ce qui est propre à l'environnement de test : seuil modifié, version, nombre de ressources.
6. **Relancer un essai si l'environnement a redémarré.** Un identifiant ou une durée qui change est mis à jour dans la leçon.
7. **Relire la leçon** et comparer les sorties montrées aux fichiers d'essai.

Chaque vérification laisse deux traces :

- **Une ligne par affirmation dans la Sheet**, onglet « Vérification sourcée ». La ligne donne l'affirmation, la source, la vérification faite et un statut :
  - « Confirmé » : vérifié dans la source ouverte et lue.
  - « Précisé » : juste mais limité (non testé, propre au cluster, observé mais non documenté).
  - « Corrigé » : le texte a été changé après vérification.
- **Une entrée par lot dans `sources/<id>/VERIFICATION.md`.** Elle donne le motif, l'environnement, le bilan chiffré, les points précisés ou corrigés et les sources.

## La structure

Le contenu s'emboîte sur cinq niveaux : site okidoki, formation, chapitre, leçon, étape. La leçon est l'unité de travail ; l'étape est l'unité de lecture.

Quand une notion est utilisée avant d'avoir été présentée, elle demande une leçon dédiée, placée avant sa première utilisation. Une nouvelle leçon se justifie quand deux conditions sont réunies :

- le sujet a sa propre page dans la documentation officielle ;
- il donne assez de matière pour 5 à 6 étapes.

Sinon, il devient une section d'une leçon existante.

### Couvrir tout le sujet : COUVERTURE.md

Pour ne pas oublier une notion importante, le plan se tire de la documentation officielle, pas de mémoire. Avant d'écrire, on remplit `sources/<id>/COUVERTURE.md` :

1. Noter l'adresse du sommaire de la documentation officielle (table des matières, index des concepts, pages de manuel).
2. Recopier chaque notion du sommaire dans le tableau, avec l'adresse de sa page.
3. Rattacher chaque notion à la leçon qui l'explique, ou l'écarter avec `hors sujet : <raison>`.
4. Ajouter au plan une leçon (ou une section) pour chaque notion qui n'a pas encore de place.

```
Sommaire officiel : https://kubernetes.io/docs/concepts/

| Notion | Source officielle | Leçon | Mots repérés |
|---|---|---|---|
| Pod | https://kubernetes.io/docs/concepts/workloads/pods/ | pods | pod, pods |
| Nœuds Windows | https://kubernetes.io/docs/concepts/windows/ | hors sujet : formation centrée sur Linux | |
```

`verifier.py` bloque dans ces cas :

- le fichier est absent ;
- le sommaire n'est pas renseigné ;
- une notion n'a pas de source ;
- une notion n'est rattachée à rien, ou à une leçon qui n'existe pas ;
- un « hors sujet » n'a pas de raison.

Il avertit aussi dans deux cas :

- **Une notion nommée avant la leçon qui l'explique.** Elle est repérée par les « mots repérés ». Un mot avec une majuscule, comme « Service », est cherché tel quel ; un mot en minuscules, sans tenir compte de la casse. Selon le cas, déplacer la leçon, définir le mot sur place ou ajouter un lien `{@id}`.
- **Une leçon rattachée à aucune notion.**

## Le format d'une leçon

Une leçon dure 6 à 9 minutes et compte 5 à 8 étapes. Elle se lit de deux façons : la scène animée, étape par étape, et le cours détaillé en dessous, avec une section par étape.

| Partie | Contenu | Règle |
|---|---|---|
| En-tête | titre, sous-titre, durée, niveau, prérequis | les prérequis renvoient vers des leçons déjà vues |
| Objectifs | « À la fin de cette leçon, tu sauras » : 4 à 5 cases | même liste dans la scène et dans le cours |
| Étape | type (Problème, Concept, Mécanisme, Cas pratique, À noter, Récap), titre court, « En clair » en une phrase, un paragraphe, parfois du code, des chiffres, un avertissement | « En clair » se comprend sans vocabulaire technique |
| Cours détaillé | une section par étape : texte, tableaux, commandes et sorties réelles, notes, avertissements | chaque section reprend le titre de son étape |
| Pour se représenter | une analogie de la vie courante | une seule par leçon |
| Cas pratique | un incident réaliste : symptôme, diagnostic en 3 étapes, correction | vérifié par un essai quand c'est possible |
| Idées reçues | 2 à 4 idées reçues corrigées | la correction cite l'essai ou la doc |
| Animation pas à pas | 4 images légendées dans le cours détaillé | voir « Animations » |
| Récap | 4 à 5 phrases | résume, n'ajoute rien |
| Quiz (Docked seulement) | 3 à 4 questions à 3 choix, avec explication | l'explication renvoie au fait vérifié |
| Exercices | 2 à 4 commandes à taper, avec le résultat attendu (fiches tirées des exemples dans PID 1 et le modèle) | commandes testées |
| Sources officielles | 4 à 10 liens | pages réellement ouvertes |

Différence entre les deux moteurs : Docked a un quiz et des exercices écrits à la main pour chaque leçon. PID 1 et le modèle n'ont pas de quiz ; leurs « fiches » de commandes sont tirées automatiquement des exemples de terminal (`code:sh('$ …')`). Pour ajouter un quiz au modèle, il faudrait reprendre le bloc `QUIZ`/`EXO` du moteur de Docked.

Le texte `{@id-de-la-leçon}` devient un lien cliquable vers la leçon. Chaque élément du schéma ouvre une fiche du glossaire ; un élément sans fiche est une erreur, que `verifier.py` signale.

### Écrire une leçon dans `content.js` (format du modèle)

La leçon d'exemple de `sources/modele/content.js` montre chaque champ. En résumé :

```js
L({id:'mon-id', t:'Titre', sub:'Sous-titre', min:7, lvl:'Débutant',
  learn:['objectif 1', …],                 // objectifs
  refs:[['Titre de la page', 'https://…'], …],
  read:[{s:0, h:'Titre de l’étape 0', b:['texte', {table:[…]}, {code:…}, {note:'…'}, {warn:'…'}, {steps:[…]}]}, …],
  recap:['…', …],
  nodes:[N('id', x, y, largeur, profondeur, hauteur, 'couleur', 'libellé', {kk:'forme', gk:'clé du glossaire'}), …],
  steps:[{k:'pb'|'co'|'me'|'ca'|'no'|'re', t:'Titre', show:[…]|add:[…]|rm:[…], hl:[…], flows:[[de, vers, 'req'|'res'|'ctl'|'data'|'bad']],
          code:sh('$ commande\nsortie réelle'), simple:'En clair', p:'paragraphe'}, …]});
PLUS('mon-id', {analogy:[n° d’étape, 'texte'], cas:{h:'…', b:[…]}, myths:[['idée reçue', 'en réalité'], …]});
ANIM('mon-id', n° d’étape, {t:'Titre', h:200, els:[…], frames:[['légende', {changements}], …]});
```

- Les leçons suivantes vont dans `chapters/NN-nom.js` : d'abord les leçons, puis la ligne `//@@GLOSS`, puis les entrées du glossaire.
- L'ordre des chapitres et des leçons se règle dans le bloc `PLAN` de `content.js`.
- Les formes possibles pour `kk` sont, entre autres : cube, doc, gear, machine, disk, plat, person, term, pc, switch, shield, wall, globe, clock, safe, router, warehouse.

## Animations et schémas

Chaque leçon a deux sortes d'animation : la scène, qui change à chaque étape, et une animation pas à pas dans le cours détaillé.

**La scène** est un plateau en perspective. Chaque objet du sujet y a une forme reconnaissable. Chaque étape décrit seulement ce qui change :

| Effet | Sens pour le lecteur |
|---|---|
| montrer, ajouter, retirer (`show`, `add`, `rm`) | les éléments qui entrent ou sortent du sujet |
| mettre en avant (`hl`) | ce dont parle l'étape (un ou deux éléments) |
| fantôme (`ghost`) | ce qui a disparu ou ne reçoit plus rien |
| en erreur (`bad`) | la panne ou le maillon cassé |
| flux animés (`flows`) | qui parle à qui, dans quel sens |
| liens nommés (`links`) | une relation durable (« possède », « monte ») |
| compteurs (`stats`) | un ou deux chiffres réels de l'essai |

**L'animation pas à pas** raconte un seul mécanisme en 4 images légendées. Elle utilise des boîtes, des pods, des textes et des flèches. Les couleurs ont un sens fixe : vert pour ce qui marche, rouge pour l'erreur, orange pour l'attente, gris pour l'inactif.

Règles :

- **Une idée par étape**, et un seul changement à suivre des yeux.
- **Des valeurs réelles**, issues des essais.
- **Le schéma ne contredit pas le texte** : même vocabulaire, même ordre.
- **Des captures de contrôle** (`captures.py`) après chaque ajout : étiquettes lisibles, rien qui se chevauche.
- **Moins de mouvement sur demande** : si l'appareil le demande, les animations sont coupées et l'état final est affiché.

## Un thème propre à chaque formation

Le thème vient du monde que la formation décrit. On choisit un lieu ou un objet réel du sujet, puis on en tire les couleurs, les polices, la scène et un seul détail mémorable. Le moteur reste le même ; seul l'habillage change. Dans `build.py`, chaque bloc à adapter est marqué « THÈME — à remplacer ».

| | Docked | PID 1 | okidoki (accueil) |
|---|---|---|---|
| Monde | terminal à conteneurs | carte électronique vue de dessus | borne d'arcade, jeu de plateforme rétro |
| Logo | conteneur orange en perspective | circuit intégré marqué « 1 » | le Bonhomme : moustache et yeux en pixel art |
| Titres | Big Shoulders | Martian Mono | Pixelify Sans |
| Lecture | Archivo ; IBM Plex Mono pour les commandes | Atkinson Hyperlegible Next | Atkinson Hyperlegible Next |
| Scène | dalles de quai, marques jaunes, numéro de baie | plaque de circuit et pistes | fond à points, ombres dures |
| Détail mémorable | un vrai numéro de conteneur ISO 6346 par étape | la puce « 1 » | le Bonhomme qui saute et cligne des yeux |

Règles communes :

- **Lisibilité d'abord.** La police d'affichage sert aux titres ; le texte courant utilise une police de lecture.
- **Un thème clair et un thème sombre**, tous deux conçus.
- **Accessibilité** : focus clavier visible, contrastes suffisants, mouvement réduit respecté, version mobile.
- **Aucune reproduction d'œuvre protégée** : ni personnage, ni logo, ni élément visuel d'une marque.
- **Pas de réflexe générique** (fond crème avec accent terre cuite, cartes arrondies identiques).
- **Proposer avant de choisir.** Pour un logo ou une mise en page, montrer trois propositions rendues, dans les deux thèmes et en petit.

## Rédiger

On écrit pour quelqu'un qui ne connaît rien au sujet et qui lit vite : phrases courtes, mots simples, un exemple concret pour chaque idée.

| Règle | Exemple |
|---|---|
| Définir chaque terme à sa première apparition | « un nœud (node), c'est-à-dire une machine du cluster » |
| Distinguer les homonymes | namespaces Linux et namespaces Kubernetes, dans une note dédiée |
| Une phrase « En clair » sans jargon par étape | « Le firmware vérifie et réveille les composants. » |
| Citer la source dans le texte | « D'après la documentation, … », « Essai réel : … » |
| Chiffrer plutôt qu'évaluer | « 42 requêtes sur 400 (10,5 %) » plutôt que « une petite part » |
| Dire la limite d'un essai | « drain a été essayé en simulation » |
| Tableaux pour comparer, listes numérotées pour un déroulé | commandes et effets ; étapes d'une requête |
| Une seule forme d'adresse au lecteur | « tu », partout |

Les sorties de commandes sont montrées telles que la machine les affiche, sans traduction.

## Produire et publier

Une formation est un seul fichier `index.html`, assemblé par `build.py` à partir du moteur commun et des fichiers de contenu. On n'édite jamais `index.html` à la main : on modifie le contenu, puis on reconstruit. Les commandes sont décrites dans `README.md`.

Cycle d'une modification :

1. Mettre à jour `COUVERTURE.md` si la modification ajoute, déplace ou écarte une notion.
2. Faire les essais réels et lire les sources ; enregistrer les sorties dans des fichiers.
3. Écrire la scène, puis le cours.
4. Construire : `python3 sources/outils/construire.py <id>`. Cette commande met aussi à jour l'accueil.
5. Contrôler : `python3 sources/outils/verifier.py <id>`. Il ne doit signaler aucun problème, aucune erreur JavaScript, et ses avertissements de couverture doivent être relus.
6. Relire les captures (`captures.py`) en clair, en sombre et sur mobile.
7. Écrire l'onglet de la Sheet et l'entrée de `VERIFICATION.md`.
8. Faire le commit et le push toi-même.

## Avant de publier une leçon

- [ ] `COUVERTURE.md` à jour : chaque notion du sommaire officiel est rattachée à une leçon ou écartée avec une raison
- [ ] Chaque notion utilisée est expliquée dans cette leçon ou une précédente (avertissements de couverture relus)
- [ ] Chaque affirmation a une source officielle ouverte et lue
- [ ] Chaque sortie vient d'un essai enregistré ; les extraits sont marqués
- [ ] Ce qui n'a pas été testé est dit dans le texte
- [ ] Une section de cours par étape, avec le même titre
- [ ] Analogie, cas pratique, idées reçues, animation, récap, sources (et quiz, exercices pour Docked)
- [ ] Chaque élément du schéma a sa fiche de glossaire
- [ ] Liens `{@…}` ajoutés depuis les leçons voisines
- [ ] Plan à jour, formation et accueil reconstruits
- [ ] `verifier.py` sans erreur ; captures relues
- [ ] Sheet et `VERIFICATION.md` à jour
