/* ================================================================
   11 · Paquets et distributions
   ================================================================ */

L({id:'paquets-et-depots',t:'Paquets et dépôts',sub:'Comment un logiciel arrive sur ta machine, et pourquoi on peut lui faire confiance.',min:7,lvl:'Débutant',
learn:['Décrire ce que contient un paquet','Expliquer comment les signatures protègent les dépôts','Expliquer comment apt résout les dépendances','Mettre à jour un système sans mauvaise surprise'],
refs:[['Debian : apt(8)','https://manpages.debian.org/stable/apt/apt.8.en.html'],['Fedora : DNF','https://docs.fedoraproject.org/en-US/quick-docs/dnf/'],['Debian : SecureApt','https://wiki.debian.org/SecureApt'],['Debian Policy Manual','https://www.debian.org/doc/debian-policy/']],
wires:[['repo','apt'],['apt','dpkg'],['dpkg','fs'],['key','apt']],
nodes:[
N('repo',0,0,1.8,1.4,1.2,'gray','dépôt',{kk:'warehouse',gk:'depot'}),
N('key',0,3.4,1,1,1.2,'red','signature',{kk:'shield',gk:'signature'}),
N('apt',3.8,0,1.3,1.3,.5,'orange','apt',{gk:'gestionnairepaquets'}),
N('pkg',3.8,3.2,1.1,1.1,1.1,'yellow','nginx.deb',{kk:'doc',gk:'paquet'}),
N('dpkg',7.4,0,1.3,1.3,.5,'teal','dpkg',{gk:'gestionnairepaquets'}),
N('fs',11,0,2.4,2.4,.3,'slate','système',{lp:'top',pos:'front',kk:'machine',gk:'racine'}),
N('dep',7.4,3.2,1.1,1.1,1.1,'yellow','libssl3.deb',{kk:'doc',gk:'dependance'})],
steps:[
{k:'co',t:'Un paquet, c’est quoi ?',show:['pkg'],hl:['pkg'],
code:sh('$ dpkg-deb -I nginx_1.26.3-3_amd64.deb   # extrait\n Package: nginx\n Version: 1.26.3-3\n Architecture: amd64\n Depends: …, libssl3t64 (>= 3.0.0), …\n Description: small, powerful, scalable web/proxy server'),
simple:'Un paquet est une archive qui contient le logiciel, la liste de ce dont il a besoin, et des scripts d’installation.',
p:'Sous Linux, on installe rarement un logiciel en téléchargeant un installateur. On passe par des paquets : des archives (.deb sur Debian et Ubuntu, .rpm sur Fedora et RHEL) qui contiennent les fichiers du logiciel à leur place dans l’arborescence, des métadonnées (nom, version, dépendances, description) et des scripts lancés avant ou après l’installation.',
more:['dpkg -L nginx (ou rpm -ql nginx) liste tous les fichiers installés par un paquet ; dpkg -S /usr/sbin/nginx dit à quel paquet appartient un fichier.']},
{k:'co',t:'Les dépôts',add:['repo','apt'],hl:['repo'],flows:[['apt','repo','req',0],['repo','apt','data',1]],
code:sh('$ cat /etc/apt/sources.list.d/debian.sources\nTypes: deb\nURIs: https://deb.debian.org/debian\nSuites: trixie trixie-updates\nComponents: main\nSigned-By: /usr/share/keyrings/debian-archive-keyring.gpg'),
simple:'Les paquets viennent de dépôts : des serveurs de la distribution qui publient la liste et le contenu de milliers de logiciels.',
p:'Une distribution publie ses paquets dans des dépôts, des serveurs qui contiennent les paquets et un index de tous ceux disponibles. apt update télécharge ces index ; apt install télécharge les paquets demandés depuis le dépôt et les installe. Les dépôts à utiliser sont listés dans /etc/apt/sources.list.d/ (Debian, Ubuntu) ou /etc/yum.repos.d/ (Fedora, RHEL).',
more:['Debian propose plus de 60 000 paquets pour chaque architecture : l’essentiel des logiciels libres courants est à une commande de distance.']},
{k:'me',t:'Les signatures',add:['key'],hl:['key'],flows:[['key','apt','ctl']],code:null,
simple:'Chaque index de dépôt est signé : apt vérifie la signature avant de faire confiance à ce qu’il télécharge.',
p:'Comment être sûr qu’un paquet n’a pas été modifié en chemin ? L’index du dépôt est signé avec la clé de la distribution, et il contient l’empreinte de chaque paquet. apt vérifie la signature de l’index avec la clé publique installée sur la machine, puis l’empreinte de chaque paquet téléchargé. Le moindre octet modifié est détecté, même si le serveur miroir a été piraté.',
key:'La confiance repose sur la clé de la distribution, pas sur le serveur qui distribue les paquets.',
warn:'Ajouter un dépôt tiers, c’est donner à son éditeur le droit d’installer n’importe quoi en root sur ta machine. On ne le fait que pour des sources de confiance.'},
{k:'me',t:'Les dépendances',add:['dpkg','dep','fs'],hl:['dep'],flows:[['apt','dep','req',0],['apt','dpkg','ctl',1],['dpkg','fs','data',2]],
code:sh('$ sudo apt install nginx   # extrait (apt 3.0 de Debian 13)\nInstalling:\n  nginx\n\nInstalling dependencies:\n  nginx-common\n\nContinue? [Y/n]'),
simple:'apt calcule tout ce dont le logiciel a besoin, et installe ces dépendances avec lui.',
p:'Un programme a besoin de bibliothèques, elles-mêmes issues d’autres paquets. apt lit les dépendances, calcule l’ensemble des paquets à ajouter ou mettre à jour pour que tout soit cohérent, l’affiche, puis confie l’installation à dpkg, l’outil de bas niveau qui décompresse les fichiers et lance les scripts. Grâce à ce partage, une faille dans une bibliothèque se corrige en mettant à jour un seul paquet.',
more:['Sur Fedora, dnf joue le rôle d’apt et rpm celui de dpkg.']},
{k:'ca',t:'Mettre à jour',hl:['apt'],code:sh('$ sudo apt update\n$ apt list --upgradable\n$ sudo apt upgrade'),
simple:'apt update rafraîchit la liste des paquets ; apt upgrade installe les nouvelles versions.',
p:'Mettre à jour se fait en deux temps. apt update télécharge les derniers index des dépôts, sans rien installer. apt upgrade installe les nouvelles versions des paquets présents. Sur une distribution stable, ces mises à jour sont surtout des correctifs de sécurité, qui ne changent pas le comportement des logiciels. Sur Fedora, dnf upgrade fait les deux d’un coup.',
more:['unattended-upgrades (Debian, Ubuntu) ou dnf-automatic (Fedora) installent automatiquement les correctifs de sécurité.'],
warn:'Une mise à jour du noyau ou de la bibliothèque C ne prend effet qu’après un redémarrage (ou le redémarrage des services concernés). needrestart indique ce qui doit être relancé.'}],
read:[
{s:0,h:'Ce que contient un paquet',b:[
'Un paquet .deb est une archive qui contient deux autres archives : les fichiers à installer, rangés selon l’arborescence finale (/usr/bin, /etc, /usr/share/doc…), et les informations de contrôle.',
{table:[['Élément','Rôle'],['fichiers','le programme, ses bibliothèques, sa configuration par défaut, sa documentation'],['control','nom, version, architecture, dépendances, description'],['postinst, prerm…','scripts lancés après l’installation, avant la suppression, etc.'],['conffiles','les fichiers de configuration, que les mises à jour ne doivent pas écraser']]},
{code:sh('$ dpkg -L nginx | head -4\n/.\n/usr\n/usr/sbin\n/usr/sbin/nginx\n$ dpkg -S /usr/sbin/nginx\nnginx: /usr/sbin/nginx')},
{note:'Quand tu as modifié un fichier de configuration et qu’une mise à jour en apporte une nouvelle version, apt te demande quoi faire au lieu d’écraser tes réglages.'}]},
{s:1,h:'Les dépôts',b:[
'Un dépôt est un simple serveur web qui expose une arborescence standard : des index (Packages, Release) et les paquets eux-mêmes. De nombreux miroirs dans le monde en conservent des copies, pour répartir la charge.',
{table:[['Distribution','Gestionnaire','Bas niveau','Configuration des dépôts'],['Debian, Ubuntu','apt','dpkg','/etc/apt/sources.list.d/'],['Fedora, RHEL','dnf','rpm','/etc/yum.repos.d/'],['Arch Linux','pacman','pacman','/etc/pacman.conf'],['Alpine','apk','apk','/etc/apk/repositories'],['openSUSE','zypper','rpm','/etc/zypp/repos.d/']]},
{table:[['Action','apt','dnf'],['rafraîchir les index','apt update','dnf makecache'],['installer','apt install nom','dnf install nom'],['supprimer','apt remove nom','dnf remove nom'],['chercher','apt search mot','dnf search mot'],['mettre à jour tout','apt upgrade','dnf upgrade'],['informations','apt show nom','dnf info nom']]}]},
{s:2,h:'La chaîne de confiance',b:[
'Le principe ressemble à Secure Boot, vu au chapitre Démarrage : une chaîne de vérifications qui remonte à une clé de confiance.',
{list:['la distribution signe le fichier Release de chaque dépôt avec sa clé privée ;','Release contient les empreintes des index Packages ;','chaque index contient l’empreinte de chaque paquet ;','apt vérifie la signature avec la clé publique installée localement, puis chaque empreinte.']},
'Les clés publiques des distributions sont installées avec le système, dans /usr/share/keyrings. Pour un dépôt tiers, la ligne Signed-By= limite la clé de cet éditeur à son seul dépôt.',
{warn:'Les commandes du type curl https://… | sudo bash, fréquentes dans les instructions d’installation, exécutent en root un script téléchargé sans aucune vérification. Mieux vaut le télécharger, le lire, puis l’exécuter.'}]},
{s:3,h:'Dépendances et bibliothèques partagées',b:[
'Les distributions partagent au maximum : une seule copie d’OpenSSL, de la bibliothèque C ou de zlib sert à tous les programmes. C’est économe, et surtout, une faille dans OpenSSL se corrige en mettant à jour un seul paquet pour tous les logiciels qui l’utilisent.',
{code:sh('$ apt-cache depends nginx | grep Depends | sort\n  Depends: iproute2\n  Depends: libc6\n  Depends: libcrypt1\n  Depends: libpcre2-8-0\n  Depends: libssl3t64\n  Depends: nginx-common\n  Depends: zlib1g\n$ apt-cache rdepends --installed libssl3t64 | wc -l\n38')},
'La contrepartie : toutes les versions doivent être compatibles entre elles. C’est le travail des mainteneurs de la distribution, qui testent l’ensemble avant chaque publication.',
{note:'apt autoremove supprime les dépendances installées automatiquement et devenues inutiles.'}]},
{s:4,h:'Mettre à jour en sécurité',b:[
{table:[['Commande','Effet'],['apt update','rafraîchit les index, n’installe rien'],['apt upgrade','met à jour sans supprimer de paquet'],['apt full-upgrade','met à jour, quitte à ajouter ou supprimer des paquets'],['apt-mark hold nom','bloquer la version d’un paquet']]},
'Après une mise à jour de la bibliothèque C, d’OpenSSL ou du noyau, les programmes déjà lancés continuent d’utiliser l’ancienne version en mémoire. Il faut redémarrer les services concernés, voire la machine pour le noyau.',
{code:sh('$ sudo needrestart -r l   # extrait\nServices to be restarted:\n systemctl restart nginx.service')}]}],
recap:['Un paquet contient les fichiers du logiciel, ses métadonnées (dont ses dépendances) et des scripts.','Les dépôts publient paquets et index ; apt update rafraîchit les index, apt install télécharge et installe.','Les index sont signés par la distribution et contiennent l’empreinte de chaque paquet : toute modification est détectée.','apt calcule les dépendances et confie l’installation à dpkg ; dnf et rpm font de même sur Fedora.','Les correctifs de sécurité ne prennent effet qu’après le redémarrage des programmes concernés.']});

L({id:'distributions',t:'Les distributions',sub:'Un même noyau, des systèmes très différents.',min:6,lvl:'Débutant',
learn:['Expliquer ce qu’est une distribution','Situer les grandes familles : Debian, Red Hat, Arch…','Choisir entre stable, LTS et rolling release','Installer un logiciel hors des dépôts en connaissant les risques'],pre:['paquets-et-depots'],
refs:[['The Linux Kernel Archives','https://www.kernel.org/'],['Debian : about','https://www.debian.org/intro/about'],['Fedora : Fedora Project','https://docs.fedoraproject.org/en-US/project/'],['Ubuntu : release cycle','https://ubuntu.com/about/release-cycle']],
wires:[['kern','distro'],['gnu','distro'],['pm','distro'],['distro','you']],
nodes:[
N('kern',0,0,1.4,1.4,.5,'blue','noyau Linux',{kk:'cube',gk:'noyau'}),
N('gnu',0,2.6,1.4,1.4,.5,'teal','outils GNU, systemd',{kk:'cube',gk:'programme'}),
N('pm',0,5.2,1.4,1.4,.5,'orange','gestionnaire de paquets',{kk:'cube',gk:'gestionnairepaquets'}),
N('distro',4.6,2.2,2.4,2.4,.6,'violet','distribution',{kk:'cube',gk:'distribution'}),
N('you',9.4,2.8,1,1,1.3,'orange','toi',{kk:'person',gk:'utilisateur'})],
steps:[
{k:'co',t:'Une distribution, c’est un assemblage',show:['kern','gnu','pm','distro'],hl:['distro'],flows:[['kern','distro','data',0],['gnu','distro','data',0],['pm','distro','data',0]],
code:sh('$ cat /etc/os-release | head -3\nPRETTY_NAME="Debian GNU/Linux 13 (trixie)"\nNAME="Debian GNU/Linux"\nVERSION_ID="13"'),
simple:'Linux n’est que le noyau ; une distribution l’assemble avec des milliers de logiciels, des réglages et un système de mise à jour.',
p:'Linux, au sens strict, n’est que le noyau. Pour obtenir un système utilisable, il faut lui ajouter la bibliothèque C, un shell et les outils de base (souvent ceux du projet GNU), systemd, un gestionnaire de paquets, des milliers de logiciels, et faire des choix : réglages par défaut, rythme des mises à jour, outils d’installation. Une distribution est cet assemblage, avec l’équipe qui le maintient.',
more:['/etc/os-release identifie la distribution et sa version, dans un format commun à toutes.']},
{k:'co',t:'Les grandes familles',hl:['distro'],stats:[['Debian','Ubuntu, Mint'],['Red Hat','Fedora, RHEL, Rocky'],['indépendantes','Arch, Alpine, openSUSE']],code:null,
simple:'La plupart des distributions descendent de quelques grandes familles, qui partagent leur format de paquets.',
p:'Les distributions se regroupent en familles qui partagent le format de paquets et les habitudes. Debian, communautaire et réputée pour sa stabilité, a donné Ubuntu, elle-même à l’origine de Linux Mint. Côté Red Hat, Fedora sert de terrain d’innovation, RHEL est la version commerciale supportée, et Rocky Linux ou AlmaLinux en sont des reconstructions gratuites. Arch, Alpine et openSUSE suivent leur propre voie.',
more:['Alpine, très petite et basée sur musl plutôt que glibc, est très utilisée comme base d’images de conteneurs.']},
{k:'me',t:'Stable, LTS ou rolling',stats:[['Debian stable','tous les 2 ans environ'],['Ubuntu LTS','tous les 2 ans, 5 ans de support'],['Arch','en continu']],code:null,
simple:'Certaines distributions publient des versions figées et testées ; d’autres se mettent à jour en continu.',
p:'Deux philosophies s’opposent. Les distributions à versions (Debian, Ubuntu LTS, RHEL) figent les versions des logiciels pour plusieurs années et n’y apportent que des correctifs : idéal pour un serveur. Les distributions en publication continue (rolling release), comme Arch ou openSUSE Tumbleweed, proposent toujours les dernières versions : idéal pour qui veut les nouveautés, au prix de changements plus fréquents.',
more:['Ubuntu publie une version tous les six mois, et une version LTS (Long Term Support) tous les deux ans, maintenue cinq ans en standard.']},
{k:'ca',t:'Installer hors des dépôts',add:['you'],stats:null,hl:['you'],flows:[['distro','you','res']],
code:sh('$ flatpak install flathub org.gimp.GIMP\n$ snap install code --classic'),
simple:'Pour des versions plus récentes ou des logiciels absents des dépôts, il existe des formats qui embarquent leurs propres bibliothèques.',
p:'Quand un logiciel manque dans les dépôts ou y est trop ancien, plusieurs formats permettent de l’installer sans casser le système : Flatpak (surtout pour les applications de bureau, via le catalogue Flathub), Snap (porté par Ubuntu), AppImage (un fichier unique), ou les conteneurs. Ils embarquent leurs propres bibliothèques, ce qui les rend indépendants de la distribution, au prix de plus de place et de mises à jour gérées à part.',
more:['Pour les serveurs, les conteneurs jouent ce rôle : leur fonctionnement est expliqué dans « {@isolation-des-processus} », et leur usage dans le cours Docked.']}],
read:[
{s:0,h:'Ce qu’est une distribution',b:[
'Le noyau Linux, publié sur kernel.org, ne suffit pas à faire un système. Une distribution assemble :',
{list:['le noyau, souvent avec ses propres correctifs et réglages ;','la bibliothèque C (glibc ou musl) et les outils de base (coreutils, bash…) ;','le système d’initialisation, le plus souvent systemd ;','un gestionnaire de paquets et des dépôts avec des milliers de logiciels ;','un installateur, des réglages par défaut, de la documentation ;','une politique : rythme de publication, durée de support, choix techniques.']},
'Le nom GNU/Linux, que Debian utilise, rappelle que les outils de base viennent largement du projet GNU, lancé en 1983, et le noyau de Linus Torvalds, en 1991.']},
{s:1,h:'Les familles',b:[
{table:[['Famille','Distributions','Paquets','Caractéristiques'],['Debian','Debian, Ubuntu, Linux Mint, Raspberry Pi OS','.deb, apt','communautaire (Debian), très répandue, énorme catalogue'],['Red Hat','Fedora, RHEL, Rocky Linux, AlmaLinux, CentOS Stream','.rpm, dnf','entreprise (RHEL), innovation (Fedora)'],['SUSE','openSUSE Leap et Tumbleweed, SLES','.rpm, zypper','outil d’administration YaST, Btrfs et instantanés'],['Arch','Arch Linux, Manjaro, EndeavourOS','pacman','minimaliste, rolling, wiki très complet'],['Alpine','Alpine Linux','apk','très légère, musl, base de conteneurs']]},
'Les connaissances se transportent bien d’une famille à l’autre : le noyau, systemd, le shell et les outils sont les mêmes. Ce qui change surtout, ce sont le gestionnaire de paquets et l’emplacement de certains fichiers de configuration.']},
{s:2,h:'Rythmes de publication',b:[
{table:[['Distribution','Rythme','Support d’une version'],['Debian stable','environ tous les 2 ans','environ 3 ans, plus 2 ans de support étendu (LTS)'],['Ubuntu LTS','tous les 2 ans (avril des années paires)','5 ans standard, jusqu’à 15 avec abonnement (Ubuntu Pro et option Legacy)'],['Fedora','tous les 6 mois','environ 13 mois'],['RHEL','majeure tous les 3 ans environ','10 ans'],['Arch, Tumbleweed','en continu','toujours la dernière version']]},
'Le choix dépend de l’usage. Pour un serveur qui doit tourner sans surprise, une version stable avec un long support. Pour un poste de développeur qui veut des outils récents, Fedora ou une rolling.',
{warn:'Une version arrivée en fin de support ne reçoit plus de correctifs de sécurité. Il faut prévoir la mise à niveau avant cette date.'}]},
{s:3,h:'Installer hors des dépôts',b:[
{table:[['Format','Pour quoi','Particularité'],['Flatpak','applications de bureau','isolées dans un bac à sable, catalogue Flathub'],['Snap','applications et services','porté par Ubuntu, mises à jour automatiques'],['AppImage','applications de bureau','un seul fichier, à rendre exécutable'],['Conteneurs','services, outils de développement','toute une arborescence isolée, voir Docked'],['Compilation','cas particuliers','installer dans /usr/local ou /opt, jamais dans /usr']]},
{note:'Mélanger des paquets de plusieurs distributions, ou installer à la main des fichiers dans /usr, finit souvent par casser les mises à jour. Les formats ci-dessus existent justement pour éviter cela.'}]}],
recap:['Linux n’est que le noyau ; une distribution l’assemble avec outils, logiciels, paquets et réglages.','Les grandes familles : Debian (Ubuntu), Red Hat (Fedora, RHEL), SUSE, Arch, Alpine.','Versions stables à long support pour les serveurs, rolling release pour les dernières nouveautés.','/etc/os-release identifie la distribution.','Flatpak, Snap, AppImage et conteneurs installent des logiciels sans toucher aux paquets du système.']});
//@@GLOSS
paquet:G('Paquet','Une archive qui contient un logiciel, ses métadonnées (version, dépendances) et ses scripts d’installation.',['paquet','paquets','.deb','.rpm'],null,'apt show nom'),
depot:G('Dépôt','Un serveur qui publie les paquets d’une distribution et leur index signé.',['dépôt','dépôts'],null,'apt update'),
gestionnairepaquets:G('Gestionnaire de paquets','L’outil qui installe, met à jour et supprime les paquets en gérant les dépendances : apt, dnf, pacman…',['gestionnaire de paquets','apt','dnf','dpkg','rpm','pacman']),
dependance:G('Dépendance','Un paquet dont un autre a besoin pour fonctionner, le plus souvent une bibliothèque.',['dépendance','dépendances']),
signature:G('Signature','Une preuve cryptographique qu’un fichier vient bien de son auteur et n’a pas été modifié.',['signature','signatures','signé']),
distribution:G('Distribution','Un système complet construit autour du noyau Linux : outils, logiciels, paquets, réglages et équipe de maintenance.',['distribution','distributions','distro'],null,'cat /etc/os-release'),
rolling:G('Rolling release','Un modèle de publication en continu, sans versions figées : les logiciels sont toujours à jour.',['rolling release','rolling','LTS'])
