set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export LANG=C LC_ALL=C GIT_AUTHOR_NAME=Ada GIT_AUTHOR_EMAIL=ada@exemple.fr GIT_COMMITTER_NAME=Ada GIT_COMMITTER_EMAIL=ada@exemple.fr
export GIT_AUTHOR_DATE="2026-12-01T09:00:00+01:00" GIT_COMMITTER_DATE="2026-12-01T09:00:00+01:00"
rm -rf /tmp/git-trois-zones && mkdir /tmp/git-trois-zones && cd /tmp/git-trois-zones
x(){ echo "\$ $*"; eval "$@"; echo; }
x git --version
x git init -b main
x 'echo "Bonjour" > accueil.txt'
x git status
x git status -s
x git add accueil.txt
x git status
x 'git commit -m "Ajoute l’accueil"'
x 'echo "Bonjour à tous" > accueil.txt'
x git status -s
x git diff
x git add accueil.txt
x 'echo "Bonjour à toutes et à tous" > accueil.txt'
x git status
x git status -s
x git diff
x git diff --staged
x 'git commit -m "Salue tout le monde"'
x git status -s
x git diff HEAD
x git restore accueil.txt
x git status -s
x 'echo "Merci" > merci.txt'
x 'echo "Bonjour à tous !" > accueil.txt'
x git status -s
x 'git commit -a -m "Ponctue"'
x git status -s
x git add merci.txt
x git restore --staged merci.txt
x git status -s
x git log --oneline
x ls .git
x git ls-files --stage
