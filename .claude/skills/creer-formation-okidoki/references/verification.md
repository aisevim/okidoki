# Vérifier : sources, essais, traces

## 1. Les sources

- **Ordre de préférence.** Documentation officielle de l'outil (git-scm.com, kubernetes.io, docs.docker.com, man7.org, kernel.org…), lue à la section précise ; de préférence ses sources (dépôt du site de doc en Markdown). Ensuite seulement le livre officiel quand il existe (Pro Git sur git-scm.com).
- **Ce qui ne suffit pas.** Un souvenir, un extrait de moteur de recherche, un blog ou une réponse de forum ne valent pas une source. Ils peuvent seulement aider à trouver la page officielle.
- **La version.** Noter la version de la page lue (« git-merge, dernière mise à jour en 2.54.0 »). Si la doc est versionnée (Kubernetes publie un site par version mineure), citer la version qui correspond à l'essai.
- **Les écarts.** Quand deux sources officielles divergent (un livre plus ancien que la référence), montrer la sortie réelle, expliquer l'écart dans le texte, et le noter comme « Corrigé » dans VERIFICATION.md.
- **Le texte de la leçon.** Il cite la source en clair (« D'après la documentation de git status… ») et reste au niveau de ce qu'elle dit. Ne pas durcir une nuance (« en général » reste « en général »).

## 2. La couverture

`sources/<id>/COUVERTURE.md` liste chaque notion du sommaire officiel, sa page, et la leçon qui l'explique ou `hors sujet : raison`. `verifier.py` bloque :
- une notion sans source ;
- une notion sans leçon, ou rattachée à une leçon inconnue ;
- un « hors sujet » sans raison.

Il avertit quand une notion est nommée avant la leçon qui l'explique. Pendant la construction d'une formation, les notions des leçons pas encore écrites apparaissent comme « leçon inconnue » : c'est attendu, et c'est la liste de ce qui reste à faire.

## 3. Les essais

Chaque commande montrée vient d'un essai **scripté et rejouable**, rangé dans `sources/<id>/essais/` : `<leçon>.sh` et sa sortie `<leçon>.txt`.

Fixer tout ce qui varie, pour que deux exécutions donnent exactement la même sortie :
- **la langue** : `LANG=C LC_ALL=C` (et le dire dans la leçon) ;
- **la configuration** : isolée de celle de la machine. Pour Git : `GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1`. Sans cela, une configuration locale (signature des commits, éditeur, alias) change les sorties et les empreintes ;
- **l'identité et les dates** : `GIT_AUTHOR_NAME`, `GIT_AUTHOR_EMAIL`, `GIT_AUTHOR_DATE`, `GIT_COMMITTER_*`. Les empreintes deviennent reproductibles ;
- **les chemins** : un dossier de travail parlant (`/tmp/git-fusionner`), car il apparaît dans certaines sorties ;
- **la version de l'outil** : la noter (`git --version`, `kubectl version`), et si possible l'épingler (image de conteneur précise) ;
- **ce qui ne peut pas être fixé** : identifiants de conteneurs, durées, adresses. Les montrer tels quels, et régénérer la leçon si l'essai est relancé.

Modèle de script :

```bash
set -e
export LANG=C LC_ALL=C GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=Ada GIT_AUTHOR_EMAIL=ada@exemple.fr GIT_COMMITTER_NAME=Ada GIT_COMMITTER_EMAIL=ada@exemple.fr
d(){ export GIT_AUTHOR_DATE="2026-12-01T$1:00+01:00" GIT_COMMITTER_DATE="2026-12-01T$1:00+01:00"; }
rm -rf /tmp/git-lecon && mkdir /tmp/git-lecon && cd /tmp/git-lecon
x(){ echo "\$ $*"; eval "$@" || echo "[code de sortie $?]"; echo; }
d 09:00; x git init -b main
```

- **Noter la version dans l'essai.** Le script commence par afficher la version (`x git --version`), et la leçon déclare `essai:{outil:'Git 2.43.0', date:'2026-12-01', script:'<leçon>'}`. `verifier.py` vérifie que la version déclarée figure bien dans `essais/<leçon>.txt`, et la page l'affiche au-dessus de chaque sortie.
- **Vérifier la reproductibilité.** Lancer deux fois et comparer (`cmp`).
- **Les lignes de progression.** Certaines commandes réécrivent une ligne avec des retours chariot (`Rebasing (1/1)`). Garder ce que le terminal affiche à la fin, sans changer de valeur, avec un filtre commenté dans le script, et le noter dans VERIFICATION.md.
- **Les barres obliques inverses.** Dans `sh(`…`)`, le code est un gabarit JavaScript : une barre oblique inverse seule disparaît à l'affichage (`|\` de `git log --graph` devient `| `). L'écrire doublée. `sorties.py` compare le texte tel qu'il s'affiche, donc une barre oubliée est signalée.
- **Comparer la leçon aux essais.** `python3 sources/outils/sorties.py <id>` vérifie que chaque ligne de sortie montrée dans les leçons existe dans les fichiers d'essai. `verifier.py` le lance quand `essais/` existe.
- **Les lignes autorisées hors essai.** Les lignes `$ …` et la marque `# extrait` ne sont pas comparées. Une sortie coupée porte `# extrait`, et on ne change jamais une valeur.
- **Un essai impossible.** Si un essai n'est pas possible (matériel, cluster multi-nœuds, action destructrice), commencer le bloc de code par `# non testé (documentation)` : la page affiche « Non testé : tiré de la documentation », et `sorties.py` ne compare pas ce bloc. Le dire aussi dans le texte.

## 4. Les trois statuts

Ce que montre une leçon est toujours dans l'un de ces cas, et le texte le dit quand ce n'est pas le premier :

| Statut | Sens |
|---|---|
| Testé | Sortie d'un essai, avec version et date (dans VERIFICATION.md, et dans la leçon quand c'est utile) |
| Documenté, non testé | Tiré de la doc officielle, sans essai : bloc qui commence par `# non testé (documentation)` |
| Simplification | Le schéma omet volontairement un détail : champ `simpl` de l'étape (encadré sur la scène), et détail nommé dans le cours détaillé |

## 5. Les traces

- **VERIFICATION.md.** Une entrée par lot dans `sources/<id>/VERIFICATION.md` :
  - le motif et l'environnement (versions, isolation) ;
  - les essais (scripts et sorties) et le contrôle des sorties ;
  - les points **précisés** (juste mais limité) et **corrigés** (texte changé après vérification), chacun avec sa source ;
  - les particularités des essais ;
  - la liste des sources ouvertes et lues.
- **Pas de bilan inventé.** N'écrire un nombre (« 31 affirmations ») que s'il a été réellement compté. Sinon, écrire « toutes les affirmations des leçons du lot ont été vérifiées dans les sources ci-dessous », puis lister les points précisés et corrigés.
- **La Sheet.** Si l'utilisateur tient une Sheet de vérification pour cette formation, y ajouter une ligne par affirmation, avec le statut Confirmé, Précisé ou Corrigé. Sinon, ne pas en créer sans le lui demander.

## 6. Auditer une formation existante

1. **Lancer** `verifier.py` et `sorties.py`, et lire VERIFICATION.md.
2. **Choisir** quelques affirmations par leçon (chiffres, valeurs par défaut, comportements) et les revérifier dans la doc **actuelle** : les outils évoluent.
3. **Relancer** les essais si l'outil a changé de version, puis comparer.
4. **Rapporter** ce qui est confirmé, ce qui a changé et ce qui n'a pas pu être vérifié, avant de modifier quoi que ce soit.
