# Vérification : formation Git

## Lot 1 — leçons d'essai « Les trois zones de Git » et « Fusionner deux branches » (2026-12-01)

**Motif.** Les deux premières leçons écrites, pour comparer les thèmes A (Aiguillage) et C (Registre) sur du vrai contenu.

**Environnement.**
- Git 2.43.0 (version disponible dans l'environnement de test). La dernière version publiée est la 2.56.1, du 2026-10-26, d'après git-scm.com.
- Configuration isolée : `GIT_CONFIG_GLOBAL=/dev/null` et `GIT_CONFIG_NOSYSTEM=1`.
  - Sans elle, la configuration de la machine de test signait les commits, ce qui ajoutait une ligne `gpgsig` aux sorties et changeait les empreintes.
- Auteur fixé (Ada, ada@exemple.fr), dates fixées et `LANG=C`. Les empreintes sont donc reproductibles : deux exécutions donnent des sorties identiques (vérifié avec `cmp`).

**Essais.** Les scripts et leurs sorties complètes sont dans `essais/` :
- `trois-zones.sh` et `trois-zones.txt` ;
- `fusionner.sh` et `fusionner.txt`.

**Contrôle des sorties.** Chaque ligne de sortie montrée dans les deux leçons a été comparée aux fichiers d'essai, en dehors des lignes de commande et des marques `# extrait`. Aucune ligne n'est absente.

**Bilan.** Toutes les affirmations des deux leçons ont été vérifiées dans les sources ci-dessous. 1 point a été corrigé et 3 ont été précisés ; les autres sont confirmés.

### Points précisés ou corrigés

- **Corrigé.** Pro Git (3.2) montre `Merge made by the 'recursive' strategy.`. Avec Git 2.43, la sortie réelle est `Merge made by the 'ort' strategy.`. La documentation de git-merge (dernière mise à jour en 2.54.0, sans changement jusqu'en 2.56.1) confirme qu'ort est la stratégie par défaut pour fusionner une seule branche, et qu'il a été écrit pour remplacer recursive. La leçon montre la sortie réelle et explique l'écart.
- **Précisé.** L'index est « un simple fichier, généralement dans le répertoire Git » (Pro Git 1.3). La leçon dit « en général rangé dans le dossier .git ».
- **Précisé.** L'empreinte rend impossible de modifier « le contenu d'un fichier ou d'un répertoire » sans que Git s'en aperçoive (Pro Git 1.3). Une première rédaction parlait d'un « commit » ; elle a été ramenée au texte de la source.
- **Précisé.** Les sorties sont montrées en anglais (`LANG=C`). Selon la langue du système, Git peut les traduire : Pro Git en français montre « Sur la branche master ».

### Particularités des essais

- `git status` propose `git rm --cached` avant le premier commit, et `git restore --staged` ensuite. Les deux formes ont été observées dans les essais.
- `git restore accueil.txt` a fait perdre une version qui n'avait jamais été indexée (« Bonjour à toutes et à tous »). La leçon le signale par un avertissement.
- `git merge --ff-only` sur un historique divergé sort avec le code 128 et un message `hint:` en neuf lignes. Ce message peut se désactiver avec `advice.diverging`.

### Sources ouvertes et lues

- Pro Git (fr), 1.3 Rudiments de Git ; 2.2 Enregistrer des modifications dans le dépôt ; 3.2 Branches et fusions : les bases.
- git-scm.com/docs : git-add (2.56.0), git-status (2.53.0), git-diff, git-restore (2.55.0), git-merge (2.54.0), git-merge-base (2.43.0), git-cat-file (2.56.0), gitglossary.
- git-scm.com/docs/BreakingChanges, pour la branche `main` par défaut et SHA-256 en Git 3.0, version sans date de sortie prévue.
- Sommaire de la couverture : git-scm.com/docs et git-scm.com/book/fr/v2 (voir `COUVERTURE.md`).

## Lot 2 — quiz, questions de rappel, bandeau d'essai (2026-12-04)

**Motif.** Ajout des fonctions communes du moteur : quiz de fin de leçon, questions de rappel, essai déclaré, simplification assumée.

**Essais.** Les deux scripts commencent maintenant par `git --version` (sortie : `git version 2.43.0`). Le reste des sorties est inchangé, et deux exécutions donnent des fichiers identiques (vérifié avec `cmp`). `sorties.py` : 140 lignes comparées, 0 absente.

**Quiz et rappels.** Chaque bonne réponse et chaque explication reprend un fait déjà vérifié au lot 1 (sources et essais ci-dessus), sans fait nouveau :
- « ?? » pour un fichier non suivi : documentation de git-status, format court ;
- `git diff --staged` compare l'index au dernier commit : documentation de git-diff ;
- `git restore` sans option restaure la copie de travail depuis l'index : documentation de git-restore, et essai ;
- deux parents pour un commit de fusion : sortie réelle de `git cat-file -p HEAD` ;
- `--ff-only` refuse quand l'historique a divergé : sortie réelle ;
- fusion refusée à cause de modifications locales : sortie réelle ;
- après `git commit`, l'index reste identique au commit : définition du glossaire (« The index is a stored version of your working tree ») et essai (`git status -s` vide après le commit).

**Simplification déclarée.** L'étape « Indexer : git add » dessine l'index comme une zone qui contient le fichier. Le glossaire de Git le décrit comme un ensemble de fichiers avec leurs informations, dont le contenu est rangé comme objets. La leçon le dit dans un encadré « Simplification ».

