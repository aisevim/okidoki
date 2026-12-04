set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export LANG=C LC_ALL=C GIT_AUTHOR_NAME=Ada GIT_AUTHOR_EMAIL=ada@exemple.fr GIT_COMMITTER_NAME=Ada GIT_COMMITTER_EMAIL=ada@exemple.fr
d(){ export GIT_AUTHOR_DATE="2026-12-01T$1:00+01:00" GIT_COMMITTER_DATE="2026-12-01T$1:00+01:00"; }
rm -rf /tmp/git-fusionner && mkdir /tmp/git-fusionner && cd /tmp/git-fusionner
x(){ echo "\$ $*"; eval "$@" || echo "[code de sortie $?]"; echo; }
x git --version
git init -q -b main
d 09:00; echo "Bonjour" > accueil.txt; git add .; git commit -qm "Ajoute l’accueil"
echo "### avance rapide"
x git switch -c correctif
d 09:10; x 'echo "Bonjour à tous" > accueil.txt && git commit -qam "Salue tout le monde"'
x git switch main
x git merge correctif
x git log --oneline --graph --all
x git branch -d correctif
echo "### fusion à trois sources"
x git switch -c lisezmoi
d 09:20; x 'echo "# Projet" > LISEZMOI.md && git add LISEZMOI.md && git commit -qm "Ajoute le lisez-moi"'
x git switch main
d 09:30; x 'echo "Merci" > merci.txt && git add merci.txt && git commit -qm "Ajoute les remerciements"'
x git log --oneline --graph --all
x git merge-base main lisezmoi
x git merge --ff-only lisezmoi
d 09:40; x git merge lisezmoi -m '"Fusionne lisezmoi"'
x git log --oneline --graph --all
x git cat-file -p HEAD
x git merge lisezmoi
echo "### --no-ff"
x git switch -c doc
d 09:50; x 'echo "Aide" > aide.txt && git add aide.txt && git commit -qm "Ajoute l’aide"'
x git switch main
d 10:00; x git merge --no-ff doc -m '"Fusionne doc"'
x git log --oneline --graph
echo "### modifications locales"
x git switch -c titre
d 10:10; x 'echo "Bonjour à tous, bienvenue" > accueil.txt && git commit -qam "Souhaite la bienvenue"'
x git switch main
x 'echo "Bonjour, chers amis" > accueil.txt'
x git merge titre
x git status -s
x git restore accueil.txt
d 10:20; x git merge titre
x 'cat .git/ORIG_HEAD'
x git log --oneline -1 ORIG_HEAD
