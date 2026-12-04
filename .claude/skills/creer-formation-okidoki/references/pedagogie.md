# Écrire et animer une leçon : principes fondés sur la recherche

Chaque ligne dit ce que montre la recherche, puis ce que cela change concrètement dans une étape okidoki. La plupart des études portent sur les sciences et les mathématiques. L'application à Linux, Git ou Kubernetes est une déduction raisonnable, pas un résultat démontré.

## Les principes

| Principe | Ce que montre la recherche | Dans une étape okidoki |
|---|---|---|
| **Cohérence** (Mayer) | On apprend mieux sans matériel superflu | Pas de décor animé ni de 3D gratuite. Tout élément de la scène est nommé dans le texte ou le glossaire |
| **Signalement** (Mayer) | Mettre en évidence l'essentiel aide | Surbrillance de ce dont parle « En clair » ; flèche ou halo sur ce qui change |
| **Segmentation** (Mayer) | Des segments au rythme du lecteur valent mieux qu'un flux continu | Le lecteur avance avec « Suivant » ; une transformation par étape ; pas d'enchaînement automatique |
| **Pré-entraînement** (Mayer) | Connaître d'abord les noms et les caractéristiques des concepts aide (Mayer rapporte d = 0,85) | Le vocabulaire (commit, HEAD, branche) est présenté avant le mécanisme, par une étape courte ou une fiche de glossaire |
| **Contiguïté** (Mayer) | Mettre les mots près des images, et au même moment | Étiquettes dans la scène, pas dans une légende lointaine ; « En clair » s'affiche avec l'animation |
| **Personnalisation** (Mayer) | Le style conversationnel bat le style formel | Tutoiement, phrases directes : « Tu viens de créer un commit » |
| **Charge cognitive** (Sweller) | La mémoire de travail est limitée | Une seule nouveauté par étape ; on n'oblige pas à lire en même temps le terminal, le graphe et un long texte |
| **Exemple travaillé, puis estompage** (Renkl, Atkinson ; inversion de l'expertise de Kalyuga) | Les débutants apprennent mieux en étudiant des exemples résolus ; retirer peu à peu les étapes résolues aide à passer à l'autonomie ; chez les avancés, l'effet disparaît ou s'inverse | Étape N : commande expliquée. N+1 : commande à compléter. N+2 : commande à écrire. Les avancés peuvent sauter |
| **Pratique de récupération** (Roediger et Karpicke, 2006) | Se tester retient mieux que relire : à une semaine, 61 % contre 40 %, avec 3,4 lectures contre 14,2 | `quiz` de 3 à 5 questions par leçon (contrôlé), et `rappel` sur une ou deux étapes clés (« Où pointe main maintenant ? »). L'explication de chaque réponse renvoie au fait vérifié ou à l'essai |
| **Du concret à l'abstrait** (Fyfe et al., 2014) | Partir du concret, puis l'estomper explicitement vers l'abstrait | Image → schéma épuré → vraie sortie de commande, en trois étapes au plus |
| **Textes de réfutation** (Tippett, 2010 ; Schroeder et Kucera, 2022 : 44 comparaisons, 3 869 participants, g = 0,41) | Énoncer l'idée reçue, la réfuter, puis expliquer la bonne idée | Un encadré « Idée reçue » pour chaque concept à risque (« une branche copie les fichiers » → non, c'est une étiquette) |
| **Animation contre images fixes** (Höffler et Leutner, 2007 ; Tversky et al., 2002) | Gain moyen modeste, qui dépend de la congruence et de l'appréhension | N'animer que ce qui change vraiment, lentement, avec pause, retour et rejouer |
| **Récit** | Le style conversationnel est établi. L'effet propre du storytelling dans l'enseignement technique n'est pas démontré | Un fil léger (un personnage, un problème concret) est permis, sans détail de décor inutile |

Sources :
- Mayer, *Multimedia Learning*, 2e éd. 2009 (12 principes) et 3e éd. 2020 (15 principes) ; synthèse : https://ugc.futurelearn.com/uploads/files/7d/d6/7dd6188d-c343-4311-b064-ac98d2c95abc/Multimedia_Principles._R._E._Mayer__2020.pdf
- Exemples travaillés et inversion de l'expertise : http://www.cee.uma.pt/ron/Salden%20et%20al.%20-%20The%20Expertise%20Reversal%20Effect%20and%20Worked%20Examples.pdf
- Roediger et Karpicke, 2006, *Psychological Science* 17(3), 249-255.
- Concreteness fading : https://link.springer.com/article/10.1007/s10648-014-9249-3
- Textes de réfutation, méta-analyse : https://link.springer.com/article/10.1007/s10648-021-09656-z
- Animation : https://fis.leuphana.de/en/publications/instructional-animation-versus-static-pictures-a-meta-analysis/ et https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf

## Gabarit d'une étape

1. **Ce qui change** : une seule chose, mise en surbrillance dans la scène.
2. **En clair** : une phrase sans aucun mot technique non défini.
3. **Le paragraphe** : le mécanisme précis, avec la source dans le texte (« D'après la documentation… », « Essai réel : … »).
4. **Le code** : la commande et la sortie réelle, éventuellement marquée « # extrait ».
5. **Si besoin** : la réfutation d'une idée reçue, une question de rappel (`rappel`), ou la simplification assumée du schéma (`simpl`).

## Gabarit d'une leçon

1. **Ouverture** : un problème concret que le lecteur reconnaît (étape « Problème »).
2. **Vocabulaire** : les mots nécessaires, s'ils n'ont pas été vus.
3. **Mécanisme** : 3 à 5 étapes, une nouveauté chacune.
4. **Cas pratique** : un incident réaliste, avec le symptôme, le diagnostic en 3 étapes et la correction, vérifié par un essai.
5. **Rappel** : `quiz` d'au moins 3 questions, à trois choix, dont un seul juste, avec une explication qui renvoie au fait vérifié ; puis récap de 4 à 5 phrases qui n'ajoutent rien.

   Pour les mauvais choix, reprendre les idées reçues réelles du sujet, pas des réponses absurdes.
6. **Sources officielles** : les pages réellement ouvertes.

## Ton

- Tutoyer, partout.
- Phrases courtes, mots simples.
- Un exemple concret par idée.
- Chaque terme défini à sa première apparition, puis dans le glossaire.
- Chiffrer plutôt qu'évaluer (« 42 requêtes sur 400 » plutôt que « une petite part »).
- Dire la limite d'un essai.
- Montrer les sorties de commandes telles que la machine les affiche, en précisant la langue si elle peut changer.
