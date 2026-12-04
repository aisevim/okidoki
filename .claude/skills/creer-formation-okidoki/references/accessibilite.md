# Accessibilité des scènes et des thèmes

| Exigence | Ce qu'elle demande | Dans okidoki |
|---|---|---|
| WCAG 2.2.2 Mettre en pause, arrêter, masquer (niveau A) | Un mouvement qui démarre seul, dure plus de 5 secondes et s'affiche avec d'autres contenus doit pouvoir être mis en pause, arrêté ou masqué | Pas de boucle infinie dans une scène ; boutons Pause et Rejouer visibles, au clavier (Espace, R) |
| WCAG 2.3.3 Animation suite à une interaction (niveau AAA) | Un mouvement déclenché par une interaction doit pouvoir être désactivé, sauf s'il est essentiel | `commun.py` coupe les animations CSS quand le système demande moins de mouvement, ou quand le lecteur appuie sur le bouton « Réduire les animations » ; la scène passe alors directement à l'état final. `verifier.py` le contrôle |
| Contraste 1.4.3 et 1.4.11 (niveau AA) | Texte : 4,5:1 ; éléments graphiques nécessaires à la compréhension : 3:1 | `verifier.py` mesure les textes (problème sous 4,5:1) et les couleurs de scène (avertissement sous 3:1), en clair et en sombre. Si les éléments sont posés sur autre chose que le fond de scène (des fiches claires, par exemple), le thème définit `--fond-elements`. Une couleur qui doit tenir sur un fond clair et sur un fond sombre doit avoir une luminance moyenne |
| Couleur (1.4.1) | L'information ne passe pas par la couleur seule | Doubler par une forme ou un libellé : croix pour l'échec, nom de la branche écrit |
| Alternative textuelle | Un schéma qui porte une information a un équivalent en texte | Chaque élément de scène a un `aria-label`, et `commun.py` tient à jour un résumé de la scène lu par les lecteurs d'écran (`aria-live`) : éléments, mis en avant, en erreur, flux, simplification. Des libellés `l` et `s` clairs rendent ce résumé utile |
| Clavier | Tout se fait au clavier | Flèches pour les étapes, Tab pour atteindre les éléments de la scène, Entrée pour ouvrir une fiche, focus visible. Un champ de saisie (terminal) ne doit pas déclencher les raccourcis globaux |

Le mouvement est rarement « essentiel » dans une formation : l'état final, avec une phrase qui décrit le changement, transmet la même information.

Sources : https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html et https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html

## Contrôle rapide après construction

1. Captures en clair, en sombre et sur mobile (`captures.py`) : rien ne se chevauche, chaque étiquette est lisible.
2. Mouvement réduit : `verifier.py` l'ouvre avec `reduced_motion='reduce'` et vérifie qu'aucune animation CSS ne tourne ; regarder en plus une capture pour voir que l'état final est correct.
3. Parcours au clavier d'une leçon : étapes, fiche d'un élément de la scène, terminal s'il existe.
4. Contrastes : lire la section « règles » de `verifier.py` ; corriger les problèmes, et décider avec l'utilisateur des avertissements restants.
