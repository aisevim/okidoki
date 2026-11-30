/* ================================================================
   Compléments du cours détaillé : chapitres 5 à 8
   ================================================================ */

PLUS('tout-est-fichier',{
analogy:[0,'L’arborescence est comme le plan d’une grande bibliothèque : une seule entrée, des salles, des rayons, des étagères. Les disques sont des annexes reliées par des couloirs : on y entre sans même s’apercevoir qu’on a changé de bâtiment.'],
add:{
0:['Se déplacer et regarder autour de soi demande quelques commandes de base :',
{table:[['Commande','Effet'],['pwd','afficher le dossier courant'],['cd /etc','aller dans /etc (cd seul ramène au dossier personnel)'],['cd ..','remonter d’un niveau'],['ls -la','lister, avec les fichiers cachés (leur nom commence par un point)'],['tree -L 2','afficher l’arborescence sur deux niveaux'],['find /etc -name "*.conf"','chercher des fichiers par nom']]},
'Sous Linux, les noms sont sensibles à la casse : Notes.txt et notes.txt sont deux fichiers différents. Un nom qui commence par un point est simplement caché par défaut : c’est la convention des fichiers de configuration personnels, comme ~/.bashrc.'],
1:['La plupart des distributions ont fusionné /bin, /sbin et /lib dans /usr (on parle de « usr merge »). Les anciens chemins restent valables grâce à des liens symboliques, pour que les scripts existants continuent de fonctionner.',
{code:sh('$ ls -ld /bin /lib\nlrwxrwxrwx 1 root root 7 /bin -> usr/bin\nlrwxrwxrwx 1 root root 7 /lib -> usr/lib')},
{table:[['Pour trouver…','Regarder dans'],['la configuration d’un service','/etc/nom-du-service/'],['ses journaux','/var/log/ ou journalctl -u nom'],['ses données','/var/lib/nom-du-service/'],['les fichiers d’un paquet','dpkg -L paquet ou rpm -ql paquet'],['les logiciels installés à la main','/usr/local/ ou /opt/']]}],
3:['Quelques fichiers de /proc rendent service au quotidien :',
{table:[['Fichier','Ce qu’on y apprend'],['/proc/cpuinfo','le modèle et les capacités des processeurs'],['/proc/meminfo','l’usage détaillé de la mémoire'],['/proc/mounts','les systèmes de fichiers montés'],['/proc/loadavg','la charge moyenne'],['/proc/PID/cmdline','la commande complète d’un processus'],['/proc/sys/vm/swappiness','un réglage du noyau, modifiable']]},
{code:sh('$ echo "vm.swappiness = 10" | sudo tee /etc/sysctl.d/90-swap.conf\n$ sudo sysctl --system')}]},
cas:{h:'Retrouver où un programme range ses fichiers',b:[
'Tu viens d’installer PostgreSQL et tu cherches sa configuration, ses données et ses journaux. Inutile de fouiller au hasard : la FHS et quelques commandes répondent.',
{steps:['Les fichiers installés par le paquet : dpkg -L postgresql-17 | grep -E "etc|bin" | head.','La configuration, par convention dans /etc : ls /etc/postgresql/.','Les données, par convention dans /var/lib : sudo ls /var/lib/postgresql/.','Les journaux : journalctl -u postgresql ou /var/log/postgresql/.','Les fichiers ouverts par le processus en cours, pour être sûr : sudo ls -l /proc/$(pgrep -o postgres)/fd | head.']},
'La même démarche vaut pour n’importe quel service : la FHS dit où regarder, et /proc confirme ce que le programme utilise réellement.']},
myths:[['Linux n’a qu’un seul disque parce qu’il n’y a pas de C: ni D:.','Tous les disques sont montés quelque part dans l’arborescence unique.'],['/proc contient des fichiers sur le disque.','Son contenu est fabriqué par le noyau à chaque lecture ; il n’occupe aucune place sur le disque.'],['Un fichier sans extension n’est pas un vrai fichier.','Linux ignore les extensions ; file examine le contenu pour en deviner le type.']]});

PLUS('inodes-et-liens',{
analogy:[1,'Une bibliothèque range ses livres par numéro (l’inode) et tient un catalogue par titre (le dossier). Un même livre peut apparaître sous deux titres dans le catalogue (lien physique), ou une fiche peut dire « voir à tel autre titre » (lien symbolique).'],
add:{
0:['Trois dates sont gardées dans l’inode, et souvent confondues :',
{table:[['Date','Mise à jour quand…','Afficher'],['mtime (modification)','le contenu change','ls -l'],['ctime (changement)','l’inode change : droits, propriétaire, nombre de liens… ou le contenu','ls -lc'],['atime (accès)','le fichier est lu (souvent de façon espacée, option relatime)','ls -lu']]},
'Contrairement à une idée répandue, ctime n’est pas la date de création. ext4 garde bien une date de création (crtime) : stat l’affiche sur la ligne « Naissance », mais la plupart des outils classiques, comme ls -l, l’ignorent.'],
1:[{code:sh('$ df -i /\nFilesystem       Inodes  IUsed    IFree IUse% Mounted on\n/dev/nvme0n1p2 31064064 512830 30551234    2% /')}],
3:['On repère vite les liens cassés d’une arborescence :',
{code:sh('$ find /etc -xtype l\n/etc/nginx/sites-enabled/ancien-site')}]},
cas:{h:'Le disque est plein, mais on ne trouve rien à supprimer',b:[
'df affiche 100 %, et pourtant du ne trouve pas de quoi expliquer l’occupation. Deux causes, qui découlent toutes deux du fonctionnement des inodes.',
{h4:'Première cause : un fichier supprimé encore ouvert'},
{steps:['Lister les fichiers supprimés encore ouverts : sudo lsof +L1.','Repérer le processus et la taille (souvent un journal énorme).','Redémarrer le programme (systemctl restart), ou vider le fichier via /proc/PID/fd/N.']},
{h4:'Deuxième cause : plus d’inodes'},
{steps:['Vérifier : df -i. Si IUti% est à 100 %, il n’y a plus de place pour de nouveaux fichiers, même si des blocs restent libres.','Trouver le dossier qui contient des millions de petits fichiers : sudo du --inodes -x / 2>/dev/null | sort -n | tail.','Nettoyer ces fichiers (sessions, caches, files d’attente de courrier) et corriger ce qui les produit.']},
'Dans les deux cas, la clé est de comprendre qu’un fichier, c’est un inode et des blocs, et que les noms ne sont qu’un moyen d’y accéder.']},
myths:[['Supprimer un fichier efface ses données.','rm retire un nom ; les blocs ne sont libérés qu’au dernier nom et à la dernière fermeture.'],['ctime est la date de création.','C’est la date du dernier changement de l’inode (droits, propriétaire, liens).'],['Un lien symbolique est une copie.','Il ne contient qu’un chemin ; si la cible disparaît, il est cassé.']]});

PLUS('montages',{
analogy:[0,'Monter un disque, c’est comme brancher une rallonge sur une prise murale : la prise (le dossier) existe déjà dans la maison ; une fois la rallonge branchée, ce qu’on trouve à cet endroit vient d’ailleurs.'],
add:{
0:['Le montage d’une clé USB par l’environnement graphique passe par udisks, un service qui permet à un utilisateur ordinaire de monter des supports amovibles sans être root. En ligne de commande, udisksctl fait la même chose.',
{code:sh('$ udisksctl mount -b /dev/sdb1\nMounted /dev/sdb1 at /media/alice/CLE\n$ udisksctl unmount -b /dev/sdb1')}],
1:['Avant de pouvoir écrire, la VFS vérifie aussi les options de montage. Un système monté en lecture seule (ro) refuse toute écriture avec l’erreur EROFS, quels que soient les droits du fichier. C’est pourquoi le noyau remonte parfois la racine en lecture seule de lui-même après une erreur grave du disque : pour éviter d’aggraver les dégâts.'],
2:['Un montage « bind » rend un même dossier visible à un second endroit de l’arborescence. Les conteneurs s’en servent pour partager un dossier de l’hôte, et les chroot pour y rendre /dev ou /proc accessibles.',
{code:sh('$ sudo mount --bind /srv/partage /home/alice/partage\n$ findmnt /home/alice/partage\nTARGET               SOURCE                         FSTYPE\n/home/alice/partage  /dev/nvme0n1p2[/srv/partage]   ext4')}],
3:['Pour les partages réseau, la logique est la même : on monte un dossier distant, en NFS (entre machines Unix) ou en CIFS/SMB (partages Windows), et il s’utilise ensuite comme un dossier local.',
{code:tx('srv-fichiers:/export/projets  /mnt/projets  nfs   defaults,_netdev,nofail  0 0\n//nas/photos                  /mnt/photos   cifs  credentials=/etc/nas.cred,uid=1000,nofail  0 0','/etc/fstab (partages réseau)')},
'_netdev indique que le montage dépend du réseau : systemd attend que celui-ci soit prêt avant de le tenter.',
{warn:'Le fichier de mots de passe d’un partage (credentials=) doit être lisible par root seul : chmod 600.'}]},
cas:{h:'Ajouter un second disque et le monter durablement',b:[
'Tu ajoutes un disque de données dans un serveur, et il doit être monté sur /srv/donnees à chaque démarrage.',
{steps:['Repérer le nouveau disque, vide : lsblk (par exemple /dev/sdb, sans partition).','Créer une partition qui occupe tout le disque : sudo parted /dev/sdb --script mklabel gpt mkpart donnees ext4 0% 100%.','Formater : sudo mkfs.ext4 -L donnees /dev/sdb1.','Lire son UUID : sudo blkid /dev/sdb1.','Créer le point de montage : sudo mkdir -p /srv/donnees.','Ajouter la ligne dans /etc/fstab : UUID=… /srv/donnees ext4 defaults,nofail 0 2.','Tester sans redémarrer : sudo systemctl daemon-reload, puis sudo mount -a et findmnt /srv/donnees.']},
'Le test avec mount -a est l’étape à ne jamais sauter : une faute dans fstab se découvre alors tout de suite, et non au prochain redémarrage.']},
myths:[['Un dossier de montage doit être vide.','Il peut contenir des fichiers ; ils sont simplement masqués tant que le montage est en place.'],['Débrancher une clé sans la démonter ne pose pas de problème.','Des écritures peuvent encore être en mémoire ; umount attend qu’elles soient terminées.'],['/proc et /tmp sont des dossiers comme les autres.','Ce sont des systèmes de fichiers montés, fabriqués par le noyau ou gardés en mémoire.']]});

PLUS('disques-et-partitions',{
analogy:[3,'LVM fonctionne comme une réserve d’eau commune : chaque disque y verse sa capacité (les volumes physiques), et l’on remplit à la demande des bouteilles de toutes tailles (les volumes logiques). Si une bouteille doit grossir, on puise dans la réserve.'],
add:{
0:['On peut connaître le modèle, la taille et l’état de chaque disque sans rien démonter :',
{code:sh('$ lsblk -d -o NAME,MODEL,SIZE,ROTA,TRAN\nNAME    MODEL                 SIZE ROTA TRAN\nnvme0n1 Samsung SSD 980 PRO 465.8G    0 nvme\nsdb     WDC WD10EZEX-08WN4A0 931.5G    1 sata')},
'La colonne ROTA indique un disque à plateaux (1) ou un SSD (0). Sur un SSD, le système envoie régulièrement la liste des blocs libérés (TRIM, souvent lancé chaque semaine par le timer systemd fstrim.timer) pour que le disque garde ses performances.'],
1:['Les noms de partitions dépendent du type de disque : sda1, sda2 pour un disque SATA, nvme0n1p1 pour un NVMe (avec un p, puisque le nom du disque se termine déjà par un chiffre), mmcblk0p1 pour une carte SD.',
{table:[['Outil','Pour'],['lsblk','voir la structure, sans rien modifier'],['fdisk, gdisk','modifier une table en mode texte, interactif'],['parted','modifier une table, aussi en une seule commande (scriptable)'],['GParted, GNOME Disques','modifier en interface graphique, déplacer et redimensionner']]}],
3:['Pour suivre un volume, les commandes de résumé (pvs, vgs, lvs) et de détail (pvdisplay, vgdisplay, lvdisplay) suffisent. Les volumes apparaissent sous deux noms équivalents : /dev/vg0/home et /dev/mapper/vg0-home.',
{note:'Les instantanés LVM (lvcreate --snapshot) figent l’état d’un volume à un instant donné. On sauvegarde l’instantané tranquillement pendant que le volume d’origine continue d’évoluer, puis on le supprime.'}]},
cas:{h:'/home est plein, il reste de la place ailleurs',b:[
'Un serveur installé avec LVM : /home est à 98 %, alors qu’un disque vient d’être ajouté. Voici l’opération complète, sans arrêt de service.',
{steps:['Repérer le nouveau disque : lsblk (par exemple /dev/sdb, vide).','En faire un volume physique : sudo pvcreate /dev/sdb.','L’ajouter au groupe : sudo vgextend vg0 /dev/sdb.','Vérifier la place libre : sudo vgs (colonne VFree).','Agrandir le volume et son système de fichiers : sudo lvextend -r -L +200G /dev/vg0/home.','Contrôler : df -h /home.']},
{code:sh('$ df -h /home\nFilesystem            Size  Used Avail Use% Mounted on\n/dev/mapper/vg0-home  1.1T  880G  220G  81% /home')},
'Les utilisateurs n’ont rien remarqué : ext4 s’agrandit pendant qu’il est monté et utilisé.']},
myths:[['Il faut réinstaller pour changer la taille des partitions.','Avec LVM, on agrandit en ligne ; sans LVM, des outils comme GParted redimensionnent, hors ligne.'],['GPT ne sert qu’aux gros disques.','GPT est le format standard avec UEFI, quelle que soit la taille, et il est plus robuste que MBR.'],['LVM ralentit les disques.','Le surcoût du device mapper est négligeable pour l’usage courant.']]});

PLUS('systemes-de-fichiers',{
analogy:[2,'Le journal fonctionne comme un chirurgien qui note sur une fiche chaque geste qu’il s’apprête à faire. Si une panne de courant l’interrompt, l’équipe suivante lit la fiche et sait exactement ce qui a été fait et ce qui reste à faire.'],
add:{
0:['Formater efface l’accès aux données existantes. On vérifie donc toujours la cible avec lsblk avant mkfs, et on donne une étiquette (-L) qui permettra de reconnaître le système de fichiers.',
{table:[['Commande','Crée un système de fichiers'],['mkfs.ext4 -L nom /dev/x','ext4'],['mkfs.xfs -L nom /dev/x','XFS'],['mkfs.btrfs -L nom /dev/x','Btrfs'],['mkfs.vfat -F 32 /dev/x','FAT32 (ESP, clés anciennes)'],['mkfs.exfat /dev/x','exFAT (clés partagées)']]}],
1:['fsck (file system check) répare les incohérences. Il doit être lancé sur un système de fichiers démonté, sinon il risque d’aggraver les choses. Pour la racine, on le déclenche au démarrage suivant, ou depuis une clé de secours.',
{code:sh('$ sudo umount /srv/donnees\n$ sudo fsck.ext4 -f /dev/sdb1\ne2fsck 1.47.2 (1-Jan-2025)\nPass 1: Checking inodes, blocks, and sizes\n…\ndonnees: 11/13107200 files (0.0% non-contiguous), 1102342/52428800 blocks')}],
3:['Btrfs apporte des fonctions qu’on trouvait autrefois seulement dans des outils séparés :',
{table:[['Fonction','Commande','Usage'],['sous-volumes','btrfs subvolume create','découper un même système de fichiers en zones indépendantes'],['instantanés','btrfs subvolume snapshot','revenir en arrière après une mise à jour ratée'],['compression','option compress=zstd','gagner de la place et souvent du débit'],['vérification','btrfs scrub start /','relire toutes les données et détecter une corruption']]}]},
cas:{h:'Un serveur redémarre en lecture seule',b:[
'Après une coupure, les services d’un serveur échouent avec « Read-only file system ». Le noyau a remonté la racine en lecture seule parce qu’il a détecté des erreurs : c’est l’option errors=remount-ro vue dans fstab, qui protège les données.',
{steps:['Confirmer dans le journal du noyau : journalctl -k | grep -iE "ext4|I/O error".','Vérifier l’état matériel du disque : sudo smartctl -H /dev/sda.','Planifier une vérification au prochain démarrage (ou démarrer sur une clé de secours) et lancer fsck sur la partition démontée.','Si le disque lui-même signale des erreurs, sauvegarder en priorité, puis le remplacer.']},
{code:sh('$ journalctl -k -b | grep -i ext4 | tail -2\nEXT4-fs error (device sda2): ext4_lookup:1806: inode #262401: comm nginx: deleted inode referenced: 262433\nEXT4-fs (sda2): Remounting filesystem read-only')},
'Le passage en lecture seule n’est pas la panne : c’est la protection. La panne est en dessous, dans le système de fichiers ou dans le disque.']},
myths:[['Le journal garantit qu’aucune donnée n’est perdue.','Il garantit la cohérence du système de fichiers ; les toutes dernières écritures peuvent être perdues lors d’une coupure.'],['Il faut défragmenter régulièrement sous Linux.','ext4, XFS et Btrfs limitent la fragmentation d’eux-mêmes ; sur un SSD, c’est inutile.'],['fsck peut tourner sur un disque monté sans risque.','Il doit tourner sur un système de fichiers démonté, sinon il peut aggraver les dégâts.']]});

PLUS('utilisateurs-et-groupes',{
analogy:[0,'Pour le noyau, un utilisateur, c’est comme un numéro de badge dans une entreprise : les portes vérifient le numéro, pas le nom écrit dessus. Changer le nom sur l’annuaire ne change pas ce que le badge ouvre.'],
add:{
0:['Comme les fichiers gardent le numéro du propriétaire et non son nom, supprimer un compte puis en recréer un autre avec le même UID lui donne accès aux anciens fichiers. Inversement, un fichier dont le propriétaire n’existe plus affiche simplement un numéro dans ls -l.'],
1:['getent interroge toutes les sources de comptes configurées (fichiers locaux, annuaire LDAP, Active Directory), là où lire /etc/passwd ne montre que les comptes locaux. C’est la commande à préférer dans les scripts.',
{table:[['Commande','Effet'],['useradd -m nom','créer un compte avec son dossier personnel'],['passwd nom','définir ou changer son mot de passe'],['usermod -aG groupe nom','ajouter à un groupe supplémentaire'],['userdel -r nom','supprimer le compte et son dossier personnel'],['groupadd nom','créer un groupe'],['su - nom','ouvrir une session sous un autre compte']]}],
2:[{code:sh('$ sudo chage -l alice   # extrait\nLast password change\t\t\t\t\t: Nov 28, 2026\nPassword expires\t\t\t\t\t: never\nMinimum number of days between password change\t\t: 0\nMaximum number of days between password change\t\t: 99999')},
'Pour les connexions à distance, les clés SSH sont préférables aux mots de passe : la clé privée reste sur ton poste, la clé publique est déposée dans ~/.ssh/authorized_keys sur le serveur, et rien de secret ne transite.']},
cas:{h:'Donner à un collègue l’accès à un dossier partagé',b:[
'Bob doit pouvoir lire et modifier les fichiers de /srv/compta, comme Alice, sans avoir d’autres droits.',
{steps:['Créer un groupe pour ce partage : sudo groupadd compta.','Y ajouter les deux personnes : sudo usermod -aG compta alice, puis bob.','Donner le dossier au groupe : sudo chgrp -R compta /srv/compta.','Donner les droits au groupe, et faire hériter le groupe aux nouveaux fichiers : sudo chmod -R g+rwX /srv/compta, puis sudo chmod g+s /srv/compta.','Bob se déconnecte et se reconnecte, puis vérifie avec id.']},
'La leçon suivante détaille les droits rwX et le bit setgid utilisés ici. L’idée à retenir : on donne les droits à un groupe, puis on gère qui en fait partie, plutôt que de donner des droits personne par personne.']},
myths:[['/etc/passwd contient les mots de passe.','Il ne contient plus qu’un x ; les empreintes sont dans /etc/shadow, lisible par root seul.'],['Un nouvel ajout à un groupe prend effet immédiatement.','Il faut une nouvelle session (ou newgrp) pour que les processus portent le nouveau groupe.'],['Les comptes système sont des comptes de personnes oubliés.','Ils servent à isoler les services, et ne permettent pas de se connecter.']]});

PLUS('permissions',{
analogy:[0,'Les permissions ressemblent aux clés d’un immeuble : le propriétaire a son jeu, les membres du conseil syndical (le groupe) en ont un autre, et les visiteurs (les autres) un troisième. Chaque jeu ouvre plus ou moins de portes : lire, écrire, entrer.'],
add:{
1:['Un piège fréquent : l’erreur « Permission denied » sur un fichier qui semble lisible. Le problème est souvent sur un dossier parent, auquel il manque le droit x. namei affiche les droits de chaque élément du chemin.',
{code:sh('$ namei -l /srv/compta/rapport.txt\nf: /srv/compta/rapport.txt\ndrwxr-xr-x root  root   /\ndrwxr-xr-x root  root   srv\ndrwxr-x--- alice compta compta\n-rw-r----- alice compta rapport.txt')}],
2:['chown change le propriétaire et le groupe en une seule commande (chown alice:compta fichier) ; seul root peut donner un fichier à quelqu’un d’autre. chgrp change seulement le groupe, ce qu’un propriétaire peut faire vers un groupe dont il est membre.'],
4:['Le umask se règle pour une session avec la commande umask, pour un service avec UMask= dans son unité systemd. Un umask de 027 est un bon choix sur un serveur : rien n’est lisible par les « autres » par défaut.']},
cas:{h:'Un site web affiche « 403 Forbidden »',b:[
'Après avoir copié un site dans /var/www/blog, le serveur web répond 403 : il n’a pas le droit de lire les fichiers. Le serveur tourne sous le compte www-data.',
{steps:['Lire le journal du serveur : il cite le fichier refusé (« Permission denied »).','Vérifier tout le chemin, du point de vue de www-data : sudo -u www-data namei -l /var/www/blog/index.html.','Repérer l’élément bloquant : souvent un dossier en 700 ou des fichiers en 600, hérités d’une copie depuis un dossier personnel.','Corriger sans tout ouvrir : sudo chmod -R u=rwX,go=rX /var/www/blog.','Sous SELinux (voir « {@sudo-et-capacites} »), vérifier aussi l’étiquette : ls -Z, et restorecon -Rv /var/www/blog si besoin.']},
'u=rwX,go=rX donne la lecture à tous, l’entrée dans les dossiers (X majuscule), et l’écriture au seul propriétaire. C’est bien plus sûr que le réflexe chmod 777.']},
myths:[['chmod 777 règle les problèmes de droits.','Il les remplace par un problème de sécurité : n’importe quel compte peut alors modifier le fichier.'],['Pour supprimer un fichier, il faut avoir le droit d’écrire dessus.','Il faut le droit d’écrire sur le dossier qui le contient.'],['Le propriétaire a toujours plus de droits que les autres.','Seule la première catégorie qui correspond s’applique : un propriétaire en --- ne peut rien faire, même si les autres ont r.']]});

PLUS('sudo-et-capacites',{
analogy:[0,'sudo ressemble à un agent de sécurité qui garde la clé du local technique : il vérifie ta carte, consulte la liste des personnes autorisées, ouvre pour une intervention précise, et note le passage dans son registre.'],
add:{
0:['Sur Ubuntu, le compte root n’a pas de mot de passe et ne peut pas se connecter directement : toute l’administration passe par sudo, avec le groupe sudo. Fedora et RHEL utilisent le groupe wheel pour le même rôle.'],
2:['Un programme peut aussi renoncer définitivement à ses privilèges. NoNewPrivileges=yes dans une unité systemd interdit au service et à ses enfants de regagner des droits, même en lançant un programme setuid comme sudo.',
{code:tx('[Service]\nUser=web\nAmbientCapabilities=CAP_NET_BIND_SERVICE\nCapabilityBoundingSet=CAP_NET_BIND_SERVICE\nNoNewPrivileges=yes\nProtectSystem=strict\nProtectHome=yes\nPrivateTmp=yes','/etc/systemd/system/web.service (extrait)')},
'Ce service peut écouter sur le port 80 sans être root, ne peut obtenir aucune autre capacité, voit le système en lecture seule et n’a pas accès aux dossiers personnels.'],
3:[{table:[['Commande SELinux','Effet'],['getenforce','mode actuel'],['sudo setenforce 0','passer en mode permissif jusqu’au redémarrage (diagnostic)'],['ls -Z, ps -Z','voir les étiquettes des fichiers et des processus'],['sudo ausearch -m avc -ts recent','les refus récents'],['sudo restorecon -Rv chemin','remettre les étiquettes par défaut'],['sudo setsebool -P httpd_can_network_connect on','activer une autorisation prévue (booléen)']]}]},
cas:{h:'Permettre à une application d’écouter sur le port 443 sans root',b:[
'Une application Node.js doit répondre directement sur le port 443. La lancer en root serait dangereux : la moindre faille donnerait tout le système.',
{steps:['Créer un compte dédié : sudo useradd --system --shell /usr/sbin/nologin app.','Écrire son unité systemd avec User=app et AmbientCapabilities=CAP_NET_BIND_SERVICE.','Ajouter CapabilityBoundingSet=CAP_NET_BIND_SERVICE et NoNewPrivileges=yes pour qu’elle ne puisse rien obtenir d’autre.','Démarrer, puis vérifier : sudo ss -ltnp | grep 443 et grep Cap /proc/$(pgrep -o node)/status.','Mesurer l’exposition restante : systemd-analyze security app.']},
'Résultat : l’application a exactement un privilège, celui dont elle a besoin. C’est le moindre privilège appliqué en cinq lignes de configuration.']},
myths:[['sudo, c’est devenir root.','sudo exécute une commande précise en root, après vérification de règles, et la note dans le journal.'],['Désactiver SELinux règle les problèmes.','Cela retire une protection ; les journaux indiquent comment autoriser précisément ce qui est légitime.'],['Seul root peut écouter sur le port 80.','Un programme avec la capacité CAP_NET_BIND_SERVICE le peut aussi, sans être root.']]});

PLUS('sockets',{
analogy:[0,'Une socket est comme un guichet dans un bureau de poste : le programme y dépose ses lettres et y récupère son courrier. Le tri, les tampons, l’acheminement et les relances sont faits par la poste, c’est-à-dire le noyau.'],
add:{
0:['Les sockets Unix méritent d’être connues : elles relient deux programmes d’une même machine, sans passer par le réseau, et elles ont des droits comme un fichier. C’est par une socket Unix que la commande docker parle au démon Docker, ou que psql parle souvent à PostgreSQL.',
{code:sh('$ ls -l /run/docker.sock\nsrw-rw---- 1 root docker 0 Nov 28 09:12 /run/docker.sock')},
'Appartenir au groupe docker, qui peut écrire dans cette socket, revient à pouvoir piloter Docker, et donc en pratique à être root sur la machine.'],
1:[{table:[['Port','Service habituel'],['22','SSH'],['25, 587','envoi de courrier (SMTP)'],['53','DNS'],['80, 443','web (HTTP, HTTPS)'],['5432','PostgreSQL'],['3306','MySQL, MariaDB'],['6379','Redis']]},
'Ces correspondances sont des conventions, listées dans /etc/services. Rien n’empêche un service d’écouter ailleurs.'],
2:['UDP fonctionne sans connexion : pas de poignée de main, pas de garantie d’arrivée ni d’ordre. Chaque message part seul. C’est plus léger et plus rapide, ce qui convient au DNS (une question, une réponse), à la voix, à la vidéo et aux jeux, où un paquet en retard ne sert plus à rien.']},
cas:{h:'« Connexion refusée » ou « délai dépassé » : diagnostiquer',b:[
'Une application n’arrive pas à joindre sa base de données sur le serveur 10.0.0.7, port 5432. Le message d’erreur indique déjà où chercher.',
{steps:['Sur le serveur de base : la base écoute-t-elle ? sudo ss -ltnp | grep 5432.','Sur quelle adresse ? 127.0.0.1:5432 signifie qu’elle n’accepte que les connexions locales : régler listen_addresses dans la configuration de PostgreSQL.','Depuis le client, tester le port seul : nc -zv 10.0.0.7 5432.','« Connection refused » : rien n’écoute à cette adresse et ce port (ou un pare-feu rejette activement).','Délai dépassé : les paquets sont ignorés en chemin, typiquement par un pare-feu ; regarder les règles nftables des deux machines et du réseau (voir « {@pile-reseau} »).']},
{code:sh('$ nc -zv 10.0.0.7 5432\nnc: connect to 10.0.0.7 port 5432 (tcp) failed: Connection refused\n$ ssh db1 sudo ss -ltn | grep 5432\nLISTEN 0      200        127.0.0.1:5432      0.0.0.0:*')},
'La base n’écoutait que sur la boucle locale. Le message « refusé » l’annonçait : le noyau du serveur a répondu, mais personne n’écoutait sur l’adresse demandée.']},
myths:[['Un port ouvert est forcément une faille.','Un port ouvert est un service qui écoute ; le risque dépend du service et de qui peut le joindre.'],['localhost et l’adresse de la machine, c’est pareil.','Un service qui écoute sur 127.0.0.1 n’est pas joignable depuis le réseau.'],['UDP n’est pas fiable, donc inutile.','UDP est choisi justement quand la rapidité compte plus que la garantie : DNS, voix, vidéo.']]});

PLUS('pile-reseau',{
analogy:[2,'Le parcours d’un paquet ressemble à celui d’un colis dans un centre de tri : réception sur le quai (la carte), contrôle à l’entrée (le pare-feu), lecture de l’adresse (le routage), puis soit livraison à un destinataire du bâtiment (une socket locale), soit réexpédition par le bon camion (une autre interface).'],
add:{
0:[{table:[['Commande','Effet'],['ip -br addr','adresses de chaque interface, en résumé'],['ip -br link','interfaces et état (UP, DOWN)'],['ip -s link show eth0','compteurs, dont les erreurs et les paquets perdus'],['nmcli device status','vue de NetworkManager'],['ethtool eth0','vitesse et état du lien physique']]}],
2:['Un pare-feu minimal pour un serveur web suit toujours la même logique : tout refuser en entrée par défaut, puis autoriser explicitement les réponses aux connexions déjà établies, la boucle locale, et les quelques ports nécessaires. C’est exactement ce que fait la règle nftables de l’étape.',
{code:sh('$ sudo ufw default deny incoming\n$ sudo ufw allow 22/tcp\n$ sudo ufw allow 443/tcp\n$ sudo ufw enable')},
{warn:'Sur une machine distante, autoriser SSH avant d’activer un pare-feu qui refuse tout. Sinon, la connexion en cours est coupée, et la suivante refusée.'}],
3:['Le NAT (traduction d’adresses) permet à plusieurs machines d’un réseau privé de sortir sur Internet avec une seule adresse publique : la box remplace l’adresse source de chaque paquet par la sienne, et note la correspondance pour renvoyer les réponses. Linux sait faire la même chose avec une règle masquerade de nftables ; c’est ce que Docker met en place pour ses conteneurs.']},
cas:{h:'« Internet ne marche plus » : remonter la pile',b:[
'Un poste n’accède plus à aucun site. Plutôt que de tout essayer, on remonte le trajet d’un paquet, de la carte jusqu’au nom de domaine.',
{steps:['L’interface est-elle active et a-t-elle une adresse ? ip -br addr.','Y a-t-il une route par défaut ? ip route.','La passerelle répond-elle ? ping -c 3 192.168.1.1.','Internet répond-il, sans passer par les noms ? ping -c 3 1.1.1.1.','La résolution de noms fonctionne-t-elle ? resolvectl query debian.org.','Une connexion HTTPS aboutit-elle ? curl -sI https://debian.org | head -1.']},
'La première étape qui échoue désigne la couche en panne : pas d’adresse (DHCP, câble, Wi-Fi), pas de route (configuration), passerelle muette (box), Internet joignable mais pas les noms (DNS), noms résolus mais pas de connexion (pare-feu ou proxy).',
{note:'mtr combine ping et traceroute : il montre en continu chaque routeur traversé et le taux de perte à chaque étape, idéal pour savoir où un trajet se dégrade.'}]},
myths:[['Si ping ne répond pas, la machine est éteinte.','Beaucoup de pare-feu bloquent ping ; tester plutôt le port du service (nc -zv).'],['Modifier /etc/resolv.conf à la main règle le DNS durablement.','Il est souvent géré par systemd-resolved ou NetworkManager, qui le réécrivent ; il faut passer par eux.'],['iptables est obsolète, donc le pare-feu ne fonctionne plus.','iptables est remplacé par nftables, mais netfilter, le mécanisme du noyau, reste le même.']]});
