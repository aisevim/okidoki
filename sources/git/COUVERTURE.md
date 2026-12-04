# Couverture : Git

Sommaire officiel : https://git-scm.com/docs https://git-scm.com/book/fr/v2

Version de référence : Git 2.56.1 (dernière version publiée, 2026-10-26, d'après git-scm.com). Les changements prévus pour Git 3.0 (branche `main` par défaut, SHA-256) viennent de https://git-scm.com/docs/BreakingChanges.

| Notion | Source officielle | Leçon | Mots repérés |
|---|---|---|---|
| Gestion de version, centralisée et distribuée | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-%c3%80-propos-de-la-gestion-de-version | pourquoi-versionner | gestion de version |
| Histoire de Git | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Une-rapide-histoire-de-Git | pourquoi-versionner | |
| Instantanés plutôt que différences | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Rudiments-de-Git | trois-zones | instantané, instantanés |
| Installation | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Installation-de-Git | installer-configurer | |
| git config (niveaux system, global, local) | https://git-scm.com/docs/git-config | installer-configurer, alias-config | git config |
| Identité : user.name, user.email | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Param%c3%a9trage-%c3%a0-la-premi%c3%a8re-utilisation-de-Git | installer-configurer | user.name, user.email |
| Nom de la branche initiale (init.defaultBranch, main en Git 3.0) | https://git-scm.com/docs/BreakingChanges | installer-configurer | defaultBranch |
| Obtenir de l'aide (git help) | https://git-scm.com/docs/git-help | installer-configurer | git help |
| git bugreport | https://git-scm.com/docs/git-bugreport | hors sujet : sert à signaler un bogue au projet Git | |
| Conventions de la ligne de commande | https://git-scm.com/docs/gitcli | installer-configurer | |
| Dépôt, dossier .git | https://git-scm.com/docs/git-init | depot | dépôt, .git |
| git init | https://git-scm.com/docs/git-init | depot | git init |
| git clone | https://git-scm.com/docs/git-clone | depot, depots-distants | git clone |
| Copie de travail, index, dépôt (les trois états) | https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Rudiments-de-Git | trois-zones | index, zone d'index |
| git add | https://git-scm.com/docs/git-add | premier-commit | git add |
| git status | https://git-scm.com/docs/git-status | premier-commit | git status |
| git diff | https://git-scm.com/docs/git-diff | premier-commit | git diff |
| git commit | https://git-scm.com/docs/git-commit | premier-commit | git commit |
| git rm | https://git-scm.com/docs/git-rm | premier-commit | git rm |
| git mv | https://git-scm.com/docs/git-mv | premier-commit | git mv |
| Ignorer des fichiers (.gitignore) | https://git-scm.com/docs/gitignore | ignorer | gitignore |
| git check-ignore | https://git-scm.com/docs/git-check-ignore | ignorer | check-ignore |
| git log | https://git-scm.com/docs/git-log | historique | git log |
| git show | https://git-scm.com/docs/git-show | historique | git show |
| git shortlog | https://git-scm.com/docs/git-shortlog | historique | shortlog |
| Plomberie et porcelaine | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Plomberie-et-porcelaine | objets | plomberie |
| Objets : blob, tree, commit, tag | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Les-objets-de-Git | objets | blob, tree |
| Empreinte des objets (SHA-1, passage à SHA-256) | https://git-scm.com/docs/BreakingChanges | objets | SHA-1, SHA-256 |
| git cat-file, git hash-object, git ls-tree | https://git-scm.com/docs/git-cat-file | objets | cat-file, hash-object |
| Références, branches comme fichiers | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-R%c3%a9f%c3%a9rences-Git | references | référence, références |
| HEAD et HEAD détachée | https://git-scm.com/docs/gitglossary | references | HEAD |
| git rev-parse, git symbolic-ref, git show-ref | https://git-scm.com/docs/git-rev-parse | references | rev-parse |
| Désigner une version (gitrevisions : ~, ^, .., ...) | https://git-scm.com/docs/gitrevisions | nommer-versions | |
| git describe | https://git-scm.com/docs/git-describe | etiqueter | git describe |
| Branches en bref | https://git-scm.com/book/fr/v2/Les-branches-avec-Git-Les-branches-en-bref | branches | branche, branches |
| git branch | https://git-scm.com/docs/git-branch | branches | git branch |
| git switch | https://git-scm.com/docs/git-switch | branches | git switch |
| git checkout | https://git-scm.com/docs/git-checkout | branches | git checkout |
| Fusion : avance rapide et fusion à trois sources | https://git-scm.com/book/fr/v2/Les-branches-avec-Git-Branches-et-fusions%c2%a0:-les-bases | fusionner | fusion, avance rapide |
| git merge | https://git-scm.com/docs/git-merge | fusionner | git merge |
| git merge-base | https://git-scm.com/docs/git-merge-base | fusionner | merge-base |
| Conflits de fusion | https://git-scm.com/docs/git-merge#_how_conflicts_are_presented | conflits | conflit, conflits |
| git mergetool | https://git-scm.com/docs/git-mergetool | conflits | mergetool |
| Fusion avancée (stratégies, annuler une fusion) | https://git-scm.com/book/fr/v2/Utilitaires-Git-Fusion-avanc%c3%a9e | conflits | |
| rerere | https://git-scm.com/book/fr/v2/Utilitaires-Git-Rerere | conflits | rerere |
| Rebaser, et quand ne pas le faire | https://git-scm.com/book/fr/v2/Les-branches-avec-Git-Rebaser-Rebasing | rebaser | rebase, rebaser |
| git rebase | https://git-scm.com/docs/git-rebase | rebaser, reecrire-historique | git rebase |
| git stash | https://git-scm.com/docs/git-stash | remiser | stash, remiser |
| git clean | https://git-scm.com/docs/git-clean | remiser | git clean |
| Étiquettes légères et annotées | https://git-scm.com/book/fr/v2/Les-bases-de-Git-%c3%89tiquetage | etiqueter | étiquette, tag |
| git tag | https://git-scm.com/docs/git-tag | etiqueter | git tag |
| git restore | https://git-scm.com/docs/git-restore | annuler-modifs | git restore |
| Corriger le dernier commit (commit --amend) | https://git-scm.com/book/fr/v2/Les-bases-de-Git-Annuler-des-actions | annuler-modifs | amend |
| git reset (soft, mixed, hard) | https://git-scm.com/book/fr/v2/Utilitaires-Git-Reset-d%c3%a9mystifi%c3%a9 | reset | git reset |
| git revert | https://git-scm.com/docs/git-revert | revert | git revert |
| git reflog | https://git-scm.com/docs/git-reflog | reflog | reflog |
| Récupération de données | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Maintenance-et-r%c3%a9cup%c3%a9ration-de-donn%c3%a9es | reflog | |
| git fsck | https://git-scm.com/docs/git-fsck | reflog | fsck |
| Dépôts distants | https://git-scm.com/book/fr/v2/Les-bases-de-Git-Travailler-avec-des-d%c3%a9p%c3%b4ts-distants | depots-distants | dépôt distant, remote |
| git remote | https://git-scm.com/docs/git-remote | depots-distants | git remote |
| Protocoles (local, HTTPS, SSH) | https://git-scm.com/book/fr/v2/Git-sur-le-serveur-Protocoles | depots-distants | SSH, HTTPS |
| Clés SSH | https://git-scm.com/book/fr/v2/Git-sur-le-serveur-G%c3%a9n%c3%a9ration-des-cl%c3%a9s-publiques-SSH | depots-distants | clé SSH |
| Stockage des identifiants (credential helpers) | https://git-scm.com/doc/credential-helpers | depots-distants | credential |
| git fetch | https://git-scm.com/docs/git-fetch | fetch-pull-push | git fetch |
| git pull | https://git-scm.com/docs/git-pull | fetch-pull-push | git pull |
| git push | https://git-scm.com/docs/git-push | fetch-pull-push | git push |
| Branches de suivi à distance | https://git-scm.com/book/fr/v2/Les-branches-avec-Git-Branches-de-suivi-%c3%a0-distance | fetch-pull-push | suivi à distance, upstream |
| La refspec | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-La-refspec | fetch-pull-push | refspec |
| Flux de travail distribués | https://git-scm.com/book/fr/v2/Git-distribu%c3%a9-D%c3%a9veloppements-distribu%c3%a9s | flux-de-travail | flux de travail |
| gitworkflows | https://git-scm.com/docs/gitworkflows | flux-de-travail | gitworkflows |
| Contribuer à un projet (messages de commit, petites modifications) | https://git-scm.com/book/fr/v2/Git-distribu%c3%a9-Contribution-%c3%a0-un-projet | flux-de-travail | message de commit |
| Forges (GitHub, GitLab) : demandes de fusion | https://git-scm.com/book/fr/v2/GitHub-Contribution-%c3%a0-un-projet | flux-de-travail | pull request, merge request |
| Everyday Git (commandes du quotidien) | https://git-scm.com/docs/giteveryday | flux-de-travail | |
| Indexation interactive (add -p) | https://git-scm.com/book/fr/v2/Utilitaires-Git-Indexation-interactive | indexation-partielle | add -p |
| Réécrire l'historique (rebase -i, fixup) | https://git-scm.com/book/fr/v2/Utilitaires-Git-R%c3%a9%c3%a9crire-l%e2%80%99historique | reecrire-historique | rebase -i, fixup |
| git filter-branch | https://git-scm.com/docs/git-filter-branch | hors sujet : la documentation officielle elle-même déconseille son usage ; cité dans reecrire-historique | |
| git cherry-pick | https://git-scm.com/docs/git-cherry-pick | cherry-pick | cherry-pick |
| git range-diff | https://git-scm.com/docs/git-range-diff | hors sujet : usage avancé de relecture de séries de patchs | |
| Recherche : git grep, git log -S | https://git-scm.com/book/fr/v2/Utilitaires-Git-Recherche | chercher | git grep |
| git blame | https://git-scm.com/docs/git-blame | chercher | blame |
| git bisect | https://git-scm.com/docs/git-bisect | bisect | bisect |
| git worktree | https://git-scm.com/docs/git-worktree | worktree | worktree |
| Sous-modules | https://git-scm.com/docs/gitsubmodules | sous-modules | sous-module, submodule |
| git submodule, .gitmodules | https://git-scm.com/docs/git-submodule | sous-modules | gitmodules |
| Alias | https://git-scm.com/book/fr/v2/Les-bases-de-Git-Les-alias-Git | alias-config | alias |
| Configuration avancée (éditeur, pull.rebase, couleurs) | https://git-scm.com/book/fr/v2/Personnalisation-de-Git-Configuration-de-Git | alias-config | core.editor |
| Attributs, fins de ligne (gitattributes) | https://git-scm.com/docs/gitattributes | attributs | gitattributes, fin de ligne |
| Crochets (hooks) | https://git-scm.com/docs/githooks | hooks | hook, hooks |
| Signer son travail (GPG, SSH) | https://git-scm.com/book/fr/v2/Utilitaires-Git-Signer-votre-travail | signer | signature, signé |
| git notes | https://git-scm.com/docs/git-notes | hors sujet : rarement utilisé, non affiché par les forges | |
| Fichiers groupés (packfiles), git gc | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Fichiers-group%c3%a9s | paquets-maintenance | packfile, gc |
| git count-objects, git verify-pack | https://git-scm.com/docs/git-count-objects | paquets-maintenance | count-objects |
| Protocoles de transfert | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Les-protocoles-de-transfert | paquets-maintenance | |
| git archive, git bundle | https://git-scm.com/docs/git-bundle | hors sujet : export et transport hors réseau, usages rares | |
| git replace | https://git-scm.com/book/fr/v2/Utilitaires-Git-Replace | hors sujet : usage avancé et rare | |
| Variables d'environnement de Git | https://git-scm.com/book/fr/v2/Les-tripes-de-Git-Les-variables-d%e2%80%99environnement | hors sujet : référence ; les variables utiles sont citées dans leur leçon | |
| Courriel : am, apply, format-patch, send-email, imap-send, request-pull | https://git-scm.com/docs/git-format-patch | hors sujet : flux par courriel, propre à quelques projets (dont Git et Linux) ; cité dans flux-de-travail | |
| Systèmes externes : svn, fast-import, migration | https://git-scm.com/book/fr/v2/Git-et-les-autres-syst%c3%a8mes-Migration-vers-Git | hors sujet : migration depuis d'autres outils | |
| Héberger Git sur un serveur (daemon, HTTP, GitWeb, GitLab, instaweb) | https://git-scm.com/book/fr/v2/Git-sur-le-serveur-Mise-en-place-du-serveur | hors sujet : administration d'un serveur ; la formation utilise une forge existante | |
| Scripts pour GitHub, gestion d'organisation | https://git-scm.com/book/fr/v2/GitHub-%c3%89criture-de-scripts-pour-GitHub | hors sujet : propre à GitHub | |
| Interfaces graphiques et intégration aux éditeurs | https://git-scm.com/book/fr/v2/Annexe-A:-Git-dans-d%e2%80%99autres-environnements-Interfaces-graphiques | hors sujet : la formation apprend la ligne de commande, que les interfaces reprennent | |
| Bibliothèques (libgit2, JGit, go-git, Dulwich) | https://git-scm.com/book/fr/v2/Annexe-B:-Embarquer-Git-dans-vos-applications-Libgit2 | hors sujet : programmation avec Git | |
| Autres commandes de plomberie (read-tree, write-tree, update-index…) | https://git-scm.com/docs/git#_low_level_commands | hors sujet : seules celles qui montrent les objets sont vues dans objets | |
