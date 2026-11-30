/* ================================================================
   Compléments du cours détaillé : chapitres 9 à 12
   ================================================================ */

PLUS('le-shell',{
analogy:[0,'Le shell est comme un secrétaire qui prend tes demandes au téléphone : il note la demande, complète les abréviations (« le dossier habituel » devient un chemin complet), trouve le bon service à qui la transmettre, puis te rapporte la réponse. Le travail lui-même est fait par le service.'],
add:{
0:['Le shell que tu utilises dans une fenêtre est lancé par un émulateur de terminal (GNOME Terminal, Konsole, iTerm2…). Ce sont deux programmes distincts : le terminal affiche les caractères et transmet les touches, le shell interprète les commandes.',
{table:[['Raccourci','Effet'],['Tab','compléter un nom de commande ou de fichier'],['↑ / ↓','parcourir l’historique'],['Ctrl+R','chercher dans l’historique'],['Ctrl+A / Ctrl+E','aller au début / à la fin de la ligne'],['Ctrl+C','interrompre la commande (SIGINT)'],['Ctrl+D','fin d’entrée ; sur une ligne vide, quitte le shell'],['Ctrl+L','effacer l’écran']]},
'L’historique est enregistré dans ~/.bash_history à la fermeture du shell. history l’affiche, et !! rappelle la dernière commande : sudo !! la relance avec sudo.'],
1:['Les expansions de variables savent aussi transformer une valeur au passage, sans programme externe :',
{table:[['Écriture','Avec f="rapport.txt"','Effet'],['${f%.txt}','rapport','retirer une fin'],['${f#rap}','port.txt','retirer un début'],['${f/txt/pdf}','rapport.pdf','remplacer'],['${#f}','11','longueur'],['${x:-defaut}','defaut si x est vide','valeur par défaut']]},
{code:sh('$ for f in *.txt; do mv "$f" "${f%.txt}.md"; done')},
'Cette boucle renomme tous les fichiers .txt du dossier en .md, en combinant motif, guillemets et transformation de variable.'],
3:['Une variable placée devant une commande ne vaut que pour cette commande, sans modifier le shell :',
{code:sh('$ LANG=C ls /inexistant\nls: cannot access \'/inexistant\': No such file or directory\n$ env | grep ^LANG\nLANG=fr_FR.UTF-8')},
'C’est pratique pour obtenir un message d’erreur en anglais, plus facile à chercher sur le web. Sans export, une variable reste propre au shell et n’est pas transmise aux programmes lancés.'],
4:['Un script prend des décisions avec le code de sortie des commandes. if teste ce code ; && enchaîne si la commande a réussi, || si elle a échoué.',
{code:tx('#!/usr/bin/env bash\nset -euo pipefail\nsource="${1:?usage : $0 dossier}"\nif [[ ! -d "$source" ]]; then\n    echo "dossier introuvable : $source" >&2\n    exit 1\nfi\ntar -czf "sauvegarde-$(date +%F).tar.gz" "$source" && echo "terminé"','sauvegarder.sh')},
{table:[['Test','Vrai si…'],['[[ -f f ]]','f est un fichier ordinaire'],['[[ -d d ]]','d est un dossier'],['[[ -z "$v" ]]','v est vide'],['[[ "$a" == "$b" ]]','les deux textes sont égaux'],['(( n > 3 ))','la comparaison numérique est vraie']]},
{note:'shellcheck analyse un script et signale les erreurs classiques : variable sans guillemets, test mal écrit, commande inexistante. C’est le premier outil à passer sur un script avant de s’y fier.'}]},
cas:{h:'« command not found » juste après une installation',b:[
'Tu viens d’installer un outil Python avec pipx install, qui le range dans ~/.local/bin, et le shell répond « command not found » (commande introuvable). Le programme existe ; le shell ne le trouve simplement pas.',
{steps:['Vérifier où l’outil a été installé : ls ~/.local/bin.','Regarder les dossiers où le shell cherche : echo "$PATH" | tr ":" "\\n".','Constater que ~/.local/bin n’y figure pas.','L’ajouter pour la session : export PATH="$HOME/.local/bin:$PATH".','L’ajouter durablement dans ~/.bashrc, puis recharger : source ~/.bashrc.','Si un ancien emplacement est encore utilisé, vider le cache des commandes : hash -r, et vérifier avec type -a outil.']},
'Le code de sortie était 127 : c’est la valeur que le shell renvoie quand il n’a trouvé la commande ni parmi ses alias, fonctions et primitives, ni dans le PATH.']},
myths:[['Le shell et le terminal, c’est la même chose.','Le terminal affiche et transmet les touches ; le shell est un programme qui tourne dedans.'],['sh et bash, c’est pareil.','Sur Debian et Ubuntu, sh est dash, plus léger et sans les extensions de bash comme [[ ]].'],['Guillemets simples et doubles sont équivalents.','Les doubles laissent remplacer les variables ; les simples gardent le texte tel quel.']]});

PLUS('flux-et-tubes',{
analogy:[2,'Un tube, c’est un tapis roulant entre deux postes d’un atelier : le premier y dépose les pièces dès qu’elles sont prêtes, le second les prend au fur et à mesure. Si le tapis est plein, le premier attend ; s’il est vide, le second attend.'],
add:{
0:['Le terminal lui-même est un fichier de périphérique : tty affiche celui du shell courant, par exemple /dev/pts/0. Les trois flux d’un programme lancé dans ce terminal pointent dessus.',
{code:sh('$ tty\n/dev/pts/0\n$ ls -l /proc/$$/fd   # extrait\nlrwx------ 1 alice alice 64 0 -> /dev/pts/0\nlrwx------ 1 alice alice 64 1 -> /dev/pts/0\nlrwx------ 1 alice alice 64 2 -> /dev/pts/0')},
'$$ est le PID du shell courant. C’est le principe « tout est fichier », détaillé au chapitre Fichiers : le terminal est un fichier, et lire ou écrire dedans passe par les mêmes appels que pour un fichier ordinaire.'],
1:['tee copie son entrée à la fois vers l’écran et vers un fichier : on voit le résultat tout en le gardant. C’est aussi la façon d’écrire dans un fichier réservé à root depuis un tube, car une redirection > est faite par ton shell, avec tes droits, et non par sudo.',
{code:sh('$ ./installer.sh 2>&1 | tee installation.log\n$ echo "net.ipv4.ip_forward = 1" | sudo tee /etc/sysctl.d/99-routage.conf')},
{note:'set -o noclobber protège contre l’écrasement accidentel : > refuse alors de vider un fichier existant, et il faut écrire >| pour forcer.'}],
2:['Les programmes n’écrivent pas forcément chaque ligne dès qu’elle est prête : quand leur sortie est un tube et non un terminal, la plupart regroupent les écritures par blocs de quelques Kio pour aller plus vite. Dans un tube qui suit un journal en direct, les lignes semblent alors arriver par paquets. grep --line-buffered, ou stdbuf -oL devant une commande, rétablit l’écriture ligne par ligne.',
{code:sh('$ tail -f /var/log/nginx/access.log | grep --line-buffered " 500 " | tee erreurs.log')},
'bash sait aussi présenter la sortie d’une commande comme un fichier, avec la substitution de processus <( ) : diff <(sort a.txt) <(sort b.txt) compare deux listes triées sans fichier temporaire. Un tube nommé, créé avec mkfifo, est un tube qui porte un nom dans l’arborescence, pour relier deux programmes lancés séparément.'],
3:['Les noms de fichiers peuvent contenir des espaces, voire des retours à la ligne. Pour les transmettre sans risque, find et xargs savent séparer les noms par un caractère nul, qui ne peut pas apparaître dans un nom :',
{code:sh('$ find . -name "*.tmp" -print0 | xargs -0 rm -v\n$ find . -name "*.log" -exec gzip {} +')}]},
cas:{h:'Compter les erreurs 500 d’un site, heure par heure',b:[
'Le site a renvoyé des erreurs ce matin et tu veux savoir quand. Le journal d’accès de nginx contient une ligne par requête, au format « combined » : l’adresse du client, la date entre crochets, la requête, puis le code de réponse en neuvième colonne.',
{code:tx('203.0.113.8 - - [28/Nov/2026:10:15:32 +0100] "GET /panier HTTP/1.1" 500 162 "-" "Mozilla/5.0"','/var/log/nginx/access.log (une ligne)')},
{steps:['Garder les lignes dont la colonne 9 vaut 500, et n’en extraire que l’heure (les caractères 14 et 15 de la colonne 4) : awk.','Trier ces heures pour que les identiques soient côte à côte : sort.','Compter chaque heure : uniq -c.']},
{code:sh('$ awk \'$9 == 500 {print substr($4, 14, 2)}\' /var/log/nginx/access.log | sort | uniq -c\n      2 08\n      3 09\n    418 10\n      6 11')},
'Le pic est net, entre 10 h et 11 h. Il reste à lire le journal d’erreurs de nginx et celui de l’application sur cette plage, avec journalctl --since "10:00" --until "11:00". Trois outils simples, branchés par deux tubes, ont répondu à une question qu’aucun d’eux ne sait traiter seul.']},
myths:[['Dans a | b, b attend que a ait fini.','Les deux tournent en même temps ; b lit les données au fur et à mesure qu’elles arrivent.'],['sudo echo texte > /etc/fichier écrit en root.','La redirection est faite par ton shell, avec tes droits ; on utilise sudo tee.'],['cat fichier | grep motif est indispensable.','grep motif fichier fait la même chose, avec un programme et un tube en moins.']]});

PLUS('gerer-un-service',{
analogy:[0,'systemctl est la télécommande, systemd le téléviseur : la télécommande ne fait qu’envoyer des ordres. Si le téléviseur ne réagit pas, c’est lui qu’il faut regarder, à travers son journal.'],
add:{
0:[{table:[['Commande','Effet'],['systemctl list-units --type=service','les services chargés et leur état'],['systemctl list-unit-files --state=enabled','les unités activées au démarrage'],['systemctl cat nom','le fichier de l’unité, avec ses compléments'],['systemctl edit nom','ajouter un complément (drop-in) sans modifier l’original'],['systemctl mask nom','interdire tout démarrage, même par dépendance'],['systemctl reset-failed','effacer les états d’échec']]},
'Les fichiers d’unités se trouvent à plusieurs endroits, du moins prioritaire au plus prioritaire : /usr/lib/systemd/system (installés par les paquets), /run/systemd/system (créés au démarrage), /etc/systemd/system (l’administrateur). Un fichier de /etc remplace celui du même nom dans /usr/lib.'],
1:['La place occupée par le journal se règle dans /etc/systemd/journald.conf (SystemMaxUse=) ou se réduit à la main. Un script peut aussi écrire dans le journal avec logger.',
{code:sh('$ journalctl --disk-usage\nArchived and active journals take up 1.2G in the file system.\n$ sudo journalctl --vacuum-time=2weeks\n$ logger -t sauvegarde "sauvegarde terminée"\n$ journalctl -t sauvegarde -n 1')}],
2:['Deux familles de directives sont souvent confondues : celles qui créent une dépendance et celles qui fixent un ordre.',
{table:[['Directive','Effet'],['Wants=b','démarrer b aussi, sans échouer si b échoue'],['Requires=b','démarrer b aussi, et s’arrêter si on l’arrête'],['After=b','attendre que b ait démarré avant de démarrer'],['Before=b','démarrer avant b'],['WantedBy=multi-user.target','(dans [Install]) le rattacher au démarrage normal lors de enable']]},
'Wants= sans After= démarre les deux en parallèle. Pour une application qui a besoin de sa base de données, on écrit donc les deux : Wants=postgresql.service et After=postgresql.service.'],
3:['Quand un service échoue définitivement, OnFailure= peut déclencher une autre unité, par exemple un petit service qui envoie une alerte. C’est un moyen simple d’être prévenu sans outil de supervision.',
{code:tx('[Unit]\nDescription=Application de facturation\nWants=postgresql.service\nAfter=postgresql.service network-online.target\nOnFailure=alerte@%n.service\nStartLimitIntervalSec=5min\nStartLimitBurst=3\n\n[Service]\nExecStart=/opt/facturation/bin/serveur\nUser=facturation\nRestart=on-failure\nRestartSec=5s\n\n[Install]\nWantedBy=multi-user.target','/etc/systemd/system/facturation.service')},
'%n est remplacé par le nom de l’unité qui a échoué : une même unité modèle (alerte@.service) peut ainsi servir pour tous les services.']},
cas:{h:'Modifier un service fourni par un paquet',b:[
'nginx refuse des connexions sous forte charge, avec « Too many open files » dans son journal. Il faut augmenter sa limite de fichiers ouverts, et le faire redémarrer s’il plante. Modifier /usr/lib/systemd/system/nginx.service serait une erreur : la prochaine mise à jour du paquet écraserait ce fichier.',
{steps:['Ouvrir un complément : sudo systemctl edit nginx. systemd crée /etc/systemd/system/nginx.service.d/override.conf.','Y écrire seulement ce qui change, sous la bonne section.','Enregistrer : systemd recharge sa configuration tout seul.','Vérifier le résultat fusionné : systemctl cat nginx, et la valeur effective : systemctl show nginx -p LimitNOFILE.','Redémarrer pour appliquer : sudo systemctl restart nginx.']},
{code:tx('[Service]\nLimitNOFILE=65536\nRestart=on-failure','/etc/systemd/system/nginx.service.d/override.conf')},
'Le fichier du paquet reste intact et continue de recevoir ses mises à jour ; ton complément s’applique par-dessus. systemctl revert nginx supprime les compléments et revient à l’original.']},
myths:[['On modifie les unités dans /usr/lib/systemd/system.','Ces fichiers appartiennent aux paquets ; on les complète avec systemctl edit, dans /etc.'],['After= démarre l’autre service.','After= fixe seulement l’ordre ; c’est Wants= ou Requires= qui le fait démarrer.'],['restart et reload, c’est pareil.','reload demande au service de relire sa configuration sans s’arrêter, s’il le prévoit ; restart l’arrête puis le relance.']]});

PLUS('taches-planifiees',{
analogy:[0,'cron fonctionne comme un réveil programmé : il sonne aux heures prévues, mais s’il est débranché à ce moment-là, la sonnerie est perdue. Un timer avec Persistent=true ressemble plutôt à un agenda : en revenant, on voit le rendez-vous manqué et on le rattrape.'],
add:{
0:['Chaque utilisateur a sa propre table, qu’il modifie avec crontab -e et affiche avec crontab -l. Le système a aussi les siennes, avec un champ supplémentaire : le compte sous lequel lancer la commande.',
{table:[['Emplacement','Rôle'],['crontab -e','la table personnelle de l’utilisateur'],['/etc/crontab','la table du système, avec un champ utilisateur'],['/etc/cron.d/','des tables déposées par les paquets ou l’administrateur'],['/etc/cron.daily/, weekly/, monthly/','des scripts lancés chaque jour, semaine, mois']]},
{code:tx('MAILTO=""\nPATH=/usr/local/bin:/usr/bin:/bin\n# min heure jour mois jsem  commande\n30   2     *    *    *     /usr/local/bin/sauvegarder.sh /home >> /var/log/sauvegarde.log 2>&1','crontab -e')},
'Par défaut, cron envoie par courrier local la sortie de chaque commande, que personne ne lit en général. Rediriger la sortie vers un fichier, ou vers logger, garde une trace exploitable.',
{warn:'Dans une table cron, le caractère % a un sens particulier (fin de commande et retour à la ligne). date +%F doit s’écrire date +\\%F.'}],
1:['Voici le couple complet pour une sauvegarde quotidienne :',
{code:tx('[Unit]\nDescription=Sauvegarde de /home\n\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/sauvegarder.sh /home','/etc/systemd/system/sauvegarde.service')},
{code:tx('[Unit]\nDescription=Sauvegarde quotidienne\n\n[Timer]\nOnCalendar=*-*-* 02:30\nPersistent=true\nRandomizedDelaySec=15min\n\n[Install]\nWantedBy=timers.target','/etc/systemd/system/sauvegarde.timer')},
'Pour une exécution unique, inutile d’écrire des fichiers : systemd-run crée un timer temporaire, et la commande at (paquet at) fait de même à l’ancienne.',
{code:sh('$ sudo systemd-run --on-active=10min /usr/local/bin/sauvegarder.sh /home\nRunning timer as unit: run-r3c1….timer\nWill run service as unit: run-r3c1….service\n$ echo "/usr/local/bin/sauvegarder.sh /home" | at 23:00')}],
3:['Il existe deux sortes de timers : ceux qui suivent le calendrier (OnCalendar=, appelés « realtime ») et ceux qui comptent un délai depuis un événement, comme le démarrage ou la dernière exécution (OnBootSec=, OnUnitActiveSec=, appelés « monotonic »). Les seconds ne dépendent pas de l’heure de la machine, ce qui les rend insensibles aux changements d’heure.']},
cas:{h:'« Ça marche à la main, pas dans cron »',b:[
'Ton script de sauvegarde fonctionne parfaitement quand tu le lances, mais la tâche cron de la nuit ne produit rien. Le problème vient presque toujours de l’environnement, très réduit, dans lequel cron lance les commandes.',
{steps:['Vérifier que cron a bien lancé la commande : journalctl -u cron --since yesterday (ou crond sur Fedora).','Récupérer ce que la commande a affiché : ajouter >> /tmp/sauvegarde.log 2>&1 à la ligne, et attendre la prochaine exécution (ou régler une exécution dans deux minutes).','Comparer l’environnement : ajouter une ligne temporaire * * * * * env > /tmp/env-cron.txt, puis comparer avec env dans ton shell.','Corriger : chemins complets pour les commandes, PATH défini en tête de table, % échappés, dossier de travail fixé avec cd dans le script.']},
{code:sh('$ cat /tmp/sauvegarde.log\n/usr/local/bin/sauvegarder.sh: line 9: rclone: command not found\n$ grep ^PATH /tmp/env-cron.txt\nPATH=/usr/bin:/bin')},
'rclone était installé dans /usr/local/bin, absent du PATH minimal de cron. Avec un timer systemd, ce message serait arrivé directement dans journalctl -u sauvegarde.']},
myths:[['cron rattrape les tâches manquées.','cron ignore les tâches dont l’heure est passée pendant que la machine était éteinte ; anacron ou Persistent=true le font.'],['Une tâche cron s’exécute avec mon environnement.','Elle reçoit un environnement minimal, sans ce que définit ton ~/.bashrc.'],['Pour lancer une commande une seule fois plus tard, il faut cron.','at ou systemd-run --on-active le font sans rien laisser derrière.']]});

PLUS('paquets-et-depots',{
analogy:[1,'Un dépôt fonctionne comme le catalogue d’un magasin de pièces détachées : on consulte d’abord le catalogue à jour (apt update), puis on commande la pièce, et le magasin ajoute automatiquement les vis et écrous nécessaires (les dépendances).'],
add:{
0:[{code:sh('$ dpkg -l | grep ^ii | wc -l\n1843\n$ apt list --installed 2>/dev/null | grep ^nginx\nnginx/stable,now 1.26.3-3 amd64 [installed]\n$ apt-file search bin/htpasswd\napache2-utils: /usr/bin/htpasswd')},
'apt-file (à installer, puis apt-file update) répond à la question inverse de dpkg -S : quel paquet, même non installé, fournit tel fichier. C’est la réponse à « il me manque la commande htpasswd, quel paquet installer ? ».'],
1:['Les versions récentes décrivent les dépôts dans des fichiers .sources, plus lisibles que l’ancienne ligne unique de sources.list. Ubuntu les utilise depuis la 24.04 ; sur Debian 13, apt modernize-sources convertit l’ancien format :',
{code:tx('Types: deb\nURIs: http://deb.debian.org/debian\nSuites: trixie trixie-updates\nComponents: main contrib non-free non-free-firmware\nSigned-By: /usr/share/keyrings/debian-archive-keyring.gpg','/etc/apt/sources.list.d/debian.sources')},
{table:[['Composant Debian','Contenu'],['main','logiciels libres, entièrement maintenus par Debian'],['contrib','logiciels libres qui dépendent de logiciels non libres'],['non-free','logiciels non libres'],['non-free-firmware','micrologiciels non libres (cartes Wi-Fi, processeurs graphiques)']]}],
2:['Pour ajouter le dépôt d’un éditeur, on dépose sa clé dans /etc/apt/keyrings et on la cite dans Signed-By=. L’ancienne commande apt-key add, qui donnait à la clé autorité sur tous les dépôts, est obsolète et a disparu des versions récentes.'],
4:['Les correctifs de sécurité peuvent s’installer tout seuls : unattended-upgrades sur Debian et Ubuntu, dnf-automatic sur Fedora et RHEL. Sur un serveur, c’est généralement le bon choix pour les mises à jour de sécurité, à condition de surveiller les redémarrages nécessaires.',
{code:sh('$ sudo apt install unattended-upgrades\n$ sudo dpkg-reconfigure -plow unattended-upgrades\n$ ls /var/run/reboot-required 2>/dev/null && echo "redémarrage nécessaire"')}]},
cas:{h:'Ajouter proprement le dépôt d’un éditeur',b:[
'Tu veux installer Docker Engine depuis le dépôt de Docker plutôt que la version de la distribution. La démarche est la même pour tout dépôt tiers ; voici sa version pour Debian, telle que la documentation de Docker la décrit.',
{steps:['Créer le dossier des clés : sudo install -m 0755 -d /etc/apt/keyrings.','Télécharger la clé publique de l’éditeur, depuis son site officiel, en HTTPS.','Décrire le dépôt dans un fichier .sources, avec Signed-By= pointant vers cette clé seule.','Rafraîchir les index : sudo apt update. apt vérifie la signature de ce dépôt avec cette clé.','Vérifier d’où viendra le paquet avant de l’installer : apt policy docker-ce.','Installer : sudo apt install docker-ce.']},
{code:sh('$ sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc\n$ sudo apt update\n$ apt policy docker-ce\n$ sudo apt install docker-ce')},
{warn:'Un dépôt tiers reçoit la même confiance que la distribution : ses paquets s’installent en root et leurs scripts aussi. On n’en ajoute que pour des éditeurs sérieux, et seulement ceux dont on a vraiment besoin.'}]},
myths:[['apt update met à jour les logiciels.','apt update rafraîchit seulement les index ; c’est apt upgrade qui installe les nouvelles versions.'],['apt-key add est la bonne façon d’ajouter une clé.','Elle est obsolète : on place la clé dans /etc/apt/keyrings et on la limite au dépôt avec Signed-By=.'],['Installer un .deb téléchargé ne présente aucun risque.','Ses scripts s’exécutent en root, sans la vérification de signature d’un dépôt.']]});

PLUS('distributions',{
analogy:[0,'Une distribution, c’est comme une voiture assemblée par un constructeur : le moteur (le noyau) peut être le même chez plusieurs marques, mais la carrosserie, les équipements, le carnet d’entretien et le réseau de garages (les dépôts) changent tout à l’usage.'],
add:{
0:['Pour savoir sur quelle distribution on se trouve, un fichier commun à toutes répond :',
{code:sh('$ cat /etc/os-release   # extrait\nPRETTY_NAME="Debian GNU/Linux 13 (trixie)"\nNAME="Debian GNU/Linux"\nVERSION_ID="13"\nVERSION_CODENAME=trixie\nID=debian\n$ uname -r\n6.12.57+deb13-amd64')},
'uname -r donne la version du noyau, qui n’est pas celle de la distribution : Debian 13 est livrée avec un noyau 6.12, qu’elle maintient pendant toute la durée de vie de la version.'],
1:['Alpine Linux utilise musl au lieu de glibc, et BusyBox pour la plupart des commandes de base : une image de base pèse quelques Mio. C’est pourquoi elle est si répandue dans les conteneurs, comme on le voit dans le cours Docked. La contrepartie : un programme compilé pour glibc ne fonctionne pas toujours tel quel sur Alpine.',
{table:[['','Debian, Ubuntu','Fedora, RHEL','Arch','Alpine'],['Paquets','apt','dnf','pacman','apk'],['Bibliothèque C','glibc','glibc','glibc','musl'],['Pare-feu par défaut','aucun (ufw sur Ubuntu, désactivé)','firewalld','aucun','aucun'],['Contrôle d’accès','AppArmor','SELinux','aucun par défaut','aucun par défaut']]}],
2:['Passer à la version suivante se fait sur place, sans réinstaller, avec l’outil prévu par chaque distribution :',
{table:[['Distribution','Mise à niveau de version'],['Debian','changer le nom de version dans les fichiers de dépôts, puis apt update et apt full-upgrade'],['Ubuntu','do-release-upgrade'],['Fedora','dnf system-upgrade download --releasever=N, puis dnf offline reboot (dnf system-upgrade reboot avec l’ancien DNF 4)'],['RHEL et dérivées','leapp']]},
{note:'Avant une mise à niveau : une sauvegarde, la lecture des notes de version, et si possible un essai sur une machine de test.'}],
3:[{code:sh('$ flatpak install flathub org.gimp.GIMP\n$ flatpak run org.gimp.GIMP\n$ flatpak update')}]},
cas:{h:'Se retrouver sur une machine inconnue',b:[
'On te confie l’accès SSH à un serveur que tu n’as jamais vu. Avant de taper la moindre commande d’administration, quelques vérifications indiquent dans quel environnement tu travailles.',
{steps:['La distribution et sa version : cat /etc/os-release.','Le noyau : uname -r.','Le gestionnaire de paquets présent : command -v apt dnf pacman apk.','Le système d’initialisation : ps -p 1 -o comm= (systemd presque partout).','Le contrôle d’accès : getenforce pour SELinux, ou aa-status pour AppArmor.','La date de fin de support de cette version, sur le site de la distribution.']},
{code:sh('$ cat /etc/os-release | grep PRETTY\nPRETTY_NAME="Rocky Linux 9.6 (Blue Onyx)"\n$ command -v apt dnf pacman apk\n/usr/bin/dnf\n$ getenforce\nEnforcing')},
'Résultat : famille Red Hat, dnf, SELinux actif. Tu sais déjà qu’un refus inattendu pourra venir de SELinux, et que les dépôts se trouvent dans /etc/yum.repos.d (voir « {@paquets-et-depots} »).']},
myths:[['Ubuntu, Fedora et Debian sont des systèmes différents.','Ils partagent le noyau Linux et l’essentiel des outils ; ce sont surtout les paquets et les réglages qui changent.'],['Une rolling release est forcément instable.','Les paquets sont testés ; ce qui change, c’est la fréquence des nouveautés, donc des changements à suivre.'],['La version du noyau indique la version de la distribution.','Ce sont deux numéros indépendants : une distribution choisit et maintient un noyau.']]});

PLUS('surveiller-ressources',{
analogy:[3,'La méthode USE ressemble à la visite d’un mécanicien : pour chaque organe (moteur, freins, pneus), il regarde s’il travaille, s’il est poussé au-delà de ses limites, et s’il présente un défaut. Il ne démonte rien avant d’avoir fait le tour.'],
add:{
0:['Deux commandes donnent un premier état en une seconde :',
{code:sh('$ uptime\n 10:42:07 up 12 days,  3:11,  2 users,  load average: 7.82, 7.40, 5.12\n$ nproc\n8\n$ free -h\n               total        used        free      shared  buff/cache   available\nMem:            31Gi        12Gi       1.1Gi       412Mi        18Gi        18Gi')},
'Les trois nombres de load average sont des moyennes sur 1, 5 et 15 minutes du nombre de tâches prêtes ou en attente de disque. Comparés aux 8 cœurs, ils indiquent une machine bien occupée, de plus en plus. La colonne available de free est celle qui compte : 18 Gio peuvent encore être donnés aux programmes, cache compris.'],
1:['Sur une machine virtuelle, la colonne st (steal) compte le temps où le processeur virtuel voulait travailler mais où l’hyperviseur faisait tourner une autre machine. Une valeur élevée signifie que l’hôte est surchargé : le problème n’est pas dans ta machine, et aucun réglage interne ne le résoudra.'],
2:['Pour l’espace disque, df donne la vue par système de fichiers, du la vue par dossier :',
{code:sh('$ df -h /var\nFilesystem      Size  Used Avail Use% Mounted on\n/dev/sda2        40G   37G  1.2G  97% /\n$ sudo du -xh --max-depth=1 /var | sort -h | tail -3\n2.1G\t/var/cache\n24G\t/var/lib\n27G\t/var')},
'ncdu propose la même exploration de façon interactive, en descendant dans les dossiers les plus gros.'],
3:['Pour le réseau, ip -s link donne débits et erreurs par interface, ss -s un résumé des connexions, et iftop ou nload le trafic en direct. sar (paquet sysstat) enregistre toutes ces mesures toutes les dix minutes une fois activé : c’est lui qui répond à la question « que se passait-il cette nuit à 3 h ? ».',
{code:sh('$ sar -u -s 02:50:00 -e 03:30:00   # extrait : processeur entre 2 h 50 et 3 h 30\n03:00:01     all     12.40      0.00      6.10     41.20      0.00     40.30\n03:10:01     all     10.85      0.00      5.72     48.93      0.00     34.50')}]},
cas:{h:'« Le serveur est lent depuis ce matin »',b:[
'Les utilisateurs se plaignent d’une application lente. Plutôt que de redémarrer au hasard, on applique la méthode USE, ressource par ressource.',
{steps:['Vue d’ensemble : uptime montre une charge de 9 sur 8 cœurs.','Processeur : top indique 20 % us, 5 % sy, mais 45 % wa. Les processus attendent le disque, ils ne calculent pas.','Mémoire : free -h montre beaucoup de mémoire disponible, pas de swap utilisé.','Disque : iostat -x 2 montre sda à %util proche de 100, r_await à 180 ms, une file (aqu-sz) de 30 demandes.','Saturation confirmée : cat /proc/pressure/io indique some avg60=62.','Qui ? sudo iotop -oP désigne un rsync de sauvegarde lancé par erreur en journée.']},
{code:sh('$ sudo ionice -c3 -p $(pgrep -o rsync)\n$ cat /proc/pressure/io\nsome avg10=4.12 avg60=38.40 avg300=51.02 total=812345678\nfull avg10=1.90 avg60=21.33 avg300=30.10 total=401234567')},
'ionice -c3 place la sauvegarde en classe « idle » : elle n’utilise plus le disque que lorsque personne d’autre n’en a besoin (avec l’ordonnanceur d’entrées-sorties BFQ, qui prend en compte cette classe). La pression baisse en quelques secondes. Reste à replanifier la sauvegarde la nuit, avec un timer (voir « {@taches-planifiees} »).']},
myths:[['Une charge élevée signifie un processeur saturé.','Sous Linux, la charge compte aussi les processus en attente de disque (état D).'],['%util à 100 % signifie un disque saturé.','Un SSD traite de nombreuses demandes en parallèle ; regarder plutôt await, aqu-sz et la pression io.'],['Peu de mémoire « free », c’est un problème.','La colonne free ignore le cache récupérable ; c’est available qui compte.']]});

PLUS('tracer-et-profiler',{
analogy:[0,'Les trois outils ressemblent à trois façons d’observer un employé : strace lit chaque demande qu’il dépose au guichet, perf passe toutes les quelques millisecondes voir sur quoi il travaille, et eBPF installe de petits compteurs aux endroits stratégiques du bâtiment, sans le déranger.'],
add:{
0:[{table:[['Option de strace','Usage'],['-s 200','afficher les chaînes jusqu’à 200 caractères (32 par défaut)'],['-y','afficher le fichier derrière chaque descripteur'],['-o fichier','écrire la trace dans un fichier'],['-e trace=%file','tous les appels qui manipulent des chemins']]},
'ltrace fonctionne comme strace, mais pour les appels aux bibliothèques partagées (malloc, strcmp, fonctions d’OpenSSL…) plutôt que pour les appels système.'],
1:['Un profil complet, de l’enregistrement au flame graph, tient en quelques commandes. Les scripts stackcollapse-perf.pl et flamegraph.pl viennent du dépôt FlameGraph de Brendan Gregg.',
{code:sh('$ sudo perf record -F 99 -g -p 4120 -- sleep 30\n$ sudo perf report --stdio | head\n$ sudo perf script | ./stackcollapse-perf.pl | ./flamegraph.pl > profil.svg')},
'-F 99 prélève 99 échantillons par seconde, assez pour un profil fiable et assez peu pour ne pas gêner le programme. Le fichier SVG s’ouvre dans un navigateur, et l’on clique sur une barre pour zoomer.'],
2:['Sur Debian et Ubuntu, les outils bcc sont dans le paquet bpfcc-tools et portent le suffixe -bpfcc : execsnoop-bpfcc, opensnoop-bpfcc. Quelques sondes bpftrace d’une ligne couvrent déjà beaucoup de questions :',
{table:[['Question','Sonde bpftrace'],['quels fichiers sont ouverts ?','tracepoint:syscalls:sys_enter_openat { printf("%s %s\\n", comm, str(args.filename)); }'],['qui fait le plus d’appels système ?','tracepoint:raw_syscalls:sys_enter { @[comm] = count(); }'],['quelle taille ont les lectures ?','tracepoint:syscalls:sys_exit_read /args.ret > 0/ { @ = hist(args.ret); }']]}],
3:['Quand un programme a planté, sa copie mémoire (core dump) permet d’examiner après coup où il s’est arrêté. Sur les systèmes avec systemd, coredumpctl les retrouve et les ouvre dans le débogueur gdb.',
{code:sh('$ coredumpctl list --since today\n$ coredumpctl gdb 4180\n(gdb) bt')},
'bt (backtrace) affiche la pile d’appels au moment du plantage : la première ligne désigne la fonction fautive. Pour un processus bloqué en état D, sudo cat /proc/PID/stack montre de la même façon où il attend dans le noyau.']},
cas:{h:'Un programme se bloque au démarrage, sans message',b:[
'Un outil interne reste figé plusieurs minutes au lancement, puis échoue sans explication. Rien dans son journal. strace va montrer sur quel appel il attend.',
{steps:['Lancer l’outil sous strace, en suivant les threads, avec l’heure et la durée de chaque appel : strace -f -tt -T -o trace.txt ./outil.','Attendre le blocage, puis l’arrêt.','Chercher les appels les plus longs : la durée est entre chevrons, en fin de ligne.','Lire l’appel : ici, un connect() vers 10.0.0.7, port 5432, qui a duré plus de deux minutes avant d’échouer.','Tester le réseau : nc -zv 10.0.0.7 5432 ne répond pas ; un pare-feu ignore les paquets. Le problème n’est pas dans l’outil.']},
{code:sh('$ grep -E "<[0-9]{2,}\\." trace.txt\n10:21:04.118342 connect(3, {sa_family=AF_INET, sin_port=htons(5432), sin_addr=inet_addr("10.0.0.7")}, 16) = -1 ETIMEDOUT (Connection timed out) <127.104382>')},
'Une durée d’environ deux minutes est la signature d’un connect() qui n’a jamais reçu de réponse : le noyau a renvoyé la demande de connexion plusieurs fois avant d’abandonner. On retrouve la différence vue dans « {@sockets} » entre « refusé » (une réponse) et « délai dépassé » (le silence).']},
myths:[['strace est sans risque en production.','Il ralentit fortement le programme suivi ; on le réserve aux cas ciblés, ou l’on préfère perf et eBPF.'],['Un programme eBPF est un module noyau.','Il est vérifié avant d’être chargé, et ce contrôle est conçu pour qu’il ne puisse pas planter le noyau, contrairement à un module qui a tous les droits.'],['perf ne fonctionne qu’avec du C.','Il profile tout programme ; Java, Node.js ou Python demandent seulement une option pour afficher des noms lisibles.']]});
