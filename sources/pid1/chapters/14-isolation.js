/* ================================================================
   Leçon ajoutée : isoler des processus (chapitre Processus)
   ================================================================ */

L({id:'isolation-des-processus',t:'Isoler des processus',sub:'Namespaces, cgroups et seccomp : ce qui permet les conteneurs et les services cloisonnés.',min:9,lvl:'Avancé',
learn:['Expliquer pourquoi on isole un processus','Expliquer ce qu’un namespace change dans la vue du système','Limiter les ressources d’un processus avec les cgroups','Expliquer comment seccomp filtre les appels système','Expliquer comment ces briques forment un service isolé ou un conteneur'],pre:['sudo-et-capacites','naissance-processus'],
refs:[['Linux : namespaces(7)','https://man7.org/linux/man-pages/man7/namespaces.7.html'],['Linux : cgroups(7)','https://man7.org/linux/man-pages/man7/cgroups.7.html'],['Linux : seccomp(2)','https://man7.org/linux/man-pages/man2/seccomp.2.html'],['systemd : systemd.exec(5)','https://man7.org/linux/man-pages/man5/systemd.exec.5.html'],['Kernel docs : Control Group v2','https://docs.kernel.org/admin-guide/cgroup-v2.html']],
wires:[['host','kern']],
nodes:[
N('host',0,0,8,4.4,.3,'slate','machine',{lp:'top',pos:'front',kk:'machine',gk:'materiel'}),
N('p1',.7,.7,1.1,1.1,.5,'orange','systemd',{z:.3,kk:'gear',gk:'systemd'}),
N('p2',.7,2.6,1.1,1.1,.5,'orange','sshd',{z:.3,kk:'gear',gk:'processus'}),
N('zone',3.6,.6,3.8,3.2,.22,'teal','namespaces',{z:.3,lp:'top',pos:'front',kk:'plat',gk:'namespace'}),
N('app',5,1.6,1.2,1.2,.5,'orange','application',{z:.52,kk:'gear',gk:'processus'}),
N('cg',10,.6,1.3,1.3,.9,'violet','cgroup',{kk:'cube',gk:'cgroup'}),
N('sec',10,3.2,1,1,1.2,'red','seccomp',{kk:'shield',gk:'seccomp'}),
N('kern',0,6,8,1.4,.35,'blue','noyau',{kk:'plat',gk:'noyau'})],
steps:[
{k:'pb',t:'Par défaut, tout le monde voit tout',show:['host','p1','p2','app','kern'],hl:['app'],flows:[['app','p1','bad',0],['app','p2','bad',0]],
code:sh('$ ps -e | wc -l\n214\n$ ip -br link\nlo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>\nenp0s31f6        UP             3c:52:82:0a:11:7e <BROADCAST,MULTICAST,UP,LOWER_UP>'),
simple:'Sans précaution, un processus voit tous les autres, toutes les interfaces réseau et toute l’arborescence, et peut consommer toutes les ressources.',
p:'Un processus ordinaire partage tout avec les autres : la liste des processus, le réseau, les montages, le nom de la machine. Les droits l’empêchent de modifier ce qui ne lui appartient pas, mais il voit tout, et rien ne l’empêche de prendre toute la mémoire ou tout le processeur. Pour faire tourner côte à côte des applications qui ne se font pas confiance, le noyau offre trois outils, qu’on combine.',
key:'Isoler, c’est réduire trois choses : ce qu’un processus voit, ce qu’il consomme, et ce qu’il peut demander au noyau.'},
{k:'me',t:'Les namespaces : une vue à part',add:['zone'],hl:['zone'],
code:sh('$ sudo unshare --pid --fork --mount-proc bash\n# ps\n    PID TTY          TIME CMD\n      1 pts/0    00:00:00 bash\n      2 pts/0    00:00:00 ps'),
simple:'Un namespace donne à un processus sa propre version d’une ressource du système : ses propres PID, son propre réseau, ses propres montages.',
p:'Un namespace enveloppe une ressource globale du système. Les processus placés dedans ont l’impression d’en avoir une copie à eux. Dans un namespace de PID, le premier processus porte le numéro 1 et ne voit que ses descendants. Dans un namespace réseau, il n’y a au départ qu’une interface lo, éteinte. Linux propose huit sortes de namespaces, qu’on combine selon le besoin.',
more:['lsns liste les namespaces de la machine ; /proc/PID/ns/ montre ceux d’un processus.']},
{k:'me',t:'Les cgroups : des limites',add:['cg'],hl:['cg'],flows:[['cg','app','ctl']],
code:sh('$ systemctl show nginx -p ControlGroup\nControlGroup=/system.slice/nginx.service\n$ cat /sys/fs/cgroup/system.slice/nginx.service/memory.current\n18874368'),
simple:'Un cgroup regroupe des processus pour compter et limiter ensemble leur mémoire, leur processeur, leurs entrées-sorties et leur nombre.',
p:'Un cgroup (control group) est un groupe de processus auquel le noyau applique des comptes et des limites : mémoire maximale, part du processeur, débit disque, nombre de processus. Les groupes forment une arborescence, visible dans /sys/fs/cgroup. systemd place chaque service et chaque session dans son propre cgroup : c’est ainsi qu’il sait quels processus appartiennent à quel service, et qu’il applique MemoryMax= ou CPUQuota=.',
more:['systemd-cgls affiche l’arborescence des cgroups ; systemd-cgtop la consommation de chacun en temps réel.']},
{k:'co',t:'seccomp : filtrer les appels système',add:['sec'],hl:['sec'],flows:[['app','sec','req',0],['sec','kern','req',1]],
code:tx('[Service]\nSystemCallFilter=@system-service\nSystemCallArchitectures=native','monapp.service (extrait)'),
simple:'seccomp donne à un processus une liste d’appels système autorisés ; les autres sont refusés par le noyau.',
p:'Un processus a besoin de quelques dizaines d’appels système, alors que le noyau en propose plus de 300. Chacun est une porte d’entrée possible pour exploiter une faille du noyau. seccomp permet à un processus de s’imposer un filtre : chaque appel système passe d’abord par ce filtre, qui l’autorise, le refuse avec une erreur, ou tue le processus. Une fois posé, le filtre ne peut plus être retiré, même par le processus lui-même.',
more:['Docker applique par défaut un profil seccomp qui bloque une quarantaine d’appels système sensibles, comme ceux qui chargent un module du noyau.']},
{k:'ca',t:'Tout assembler',hl:['zone','cg','sec'],flows:[['app','sec','req',0],['sec','kern','req',1],['kern','app','res',2]],
code:sh('$ systemd-analyze security monapp.service | tail -1   # extrait\n→ Overall exposure level for monapp.service: 2.1 OK'),
simple:'Un conteneur, ou un service bien protégé, c’est un processus ordinaire avec des namespaces, un cgroup, un filtre seccomp et des capacités réduites.',
p:'Aucun de ces outils ne suffit seul. Un service bien isolé les combine : des namespaces pour ne voir que ce qui le concerne, un cgroup pour borner sa consommation, seccomp pour limiter ce qu’il peut demander au noyau, et des capacités réduites, vues dans la leçon « {@sudo-et-capacites} ». systemd sait tout appliquer en quelques lignes d’unité. Un moteur de conteneurs comme Docker fait la même chose, en ajoutant une image : son propre système de fichiers racine.',
key:'Un conteneur n’est pas une machine virtuelle : il partage le noyau de l’hôte. Son isolation vaut ce que valent ces mécanismes, et ce noyau.'}],
read:[
{s:0,h:'Pourquoi isoler un processus',b:[
'Sur une même machine tournent souvent des programmes qui n’ont rien à voir entre eux : un site web, une base de données, une tâche de sauvegarde, l’outil d’un client. Les permissions et les comptes séparés, vus au début de ce chapitre, empêchent l’un de modifier les fichiers de l’autre. Mais ils laissent trois problèmes entiers :',
{table:[['Problème','Exemple','Outil du noyau'],['Tout est visible','un programme liste tous les processus, avec leurs arguments, et voit toutes les connexions réseau','namespaces'],['Les ressources sont communes','une fuite de mémoire dans un service provoque l’OOM killer pour toute la machine','cgroups'],['Le noyau est exposé en entier','une faille dans un appel système rarement utilisé suffit à prendre le contrôle de la machine','seccomp']]},
'Ces trois mécanismes sont apparus progressivement dans le noyau Linux, à partir de 2002, chacun pour un besoin précis. Ensemble, ils forment la base de tous les conteneurs (Docker, Podman, Kubernetes), des bacs à sable des navigateurs, de Flatpak, et des protections de systemd.',
{note:'Ils ne remplacent pas les droits : ils s’y ajoutent. Un processus isolé reste soumis aux permissions des fichiers, aux capacités et à SELinux ou AppArmor.'}]},
{s:1,h:'Les namespaces',b:[
'Un namespace donne à un groupe de processus sa propre instance d’une ressource globale. Le noyau en propose huit sortes :',
{table:[['Namespace','Ce que le processus a pour lui seul','Effet visible'],['pid','la numérotation des processus','il est le PID 1 et ne voit que ses descendants'],['net','interfaces, adresses, routes, pare-feu, ports','il peut écouter sur le port 80 sans gêner l’hôte'],['mnt','la liste des montages','il a sa propre racine et ses propres montages'],['uts','le nom de la machine','hostname peut différer de celui de l’hôte'],['ipc','la mémoire partagée System V et les files de messages','pas d’accès aux zones des autres'],['user','la correspondance des UID et GID','root à l’intérieur, utilisateur ordinaire à l’extérieur'],['cgroup','la vue de l’arborescence des cgroups','il voit son cgroup comme la racine'],['time','le décalage des horloges monotones','utile pour migrer un conteneur d’une machine à l’autre']]},
'On crée des namespaces avec les appels système clone (en créant un processus) ou unshare (pour le processus courant), et on en rejoint un existant avec setns. Les commandes unshare et nsenter font la même chose depuis le shell.',
{code:sh('$ ls -l /proc/self/ns/ | head -3   # extrait\nlrwxrwxrwx 1 alice alice 0 cgroup -> \'cgroup:[4026531835]\'\nlrwxrwxrwx 1 alice alice 0 ipc -> \'ipc:[4026531839]\'\nlrwxrwxrwx 1 alice alice 0 mnt -> \'mnt:[4026531841]\'\n$ sudo unshare --net bash -c "ip -br link"\nlo               DOWN           00:00:00:00:00:00 <LOOPBACK>')},
'Deux processus dont les liens pointent vers le même numéro partagent le namespace. lsns les recense pour toute la machine.',
{warn:'Le namespace user est le plus puissant et le plus délicat : il permet à un utilisateur ordinaire d’être root à l’intérieur, ce qui ouvre des parties du noyau autrement réservées à root. Plusieurs distributions en limitent l’usage (Ubuntu, avec AppArmor) pour réduire cette surface d’attaque.'},
{note:'chroot, plus ancien, ne fait que changer la racine visible d’un processus. Ce n’est pas une isolation : le processus voit toujours les autres et le réseau, et un processus root peut en sortir. Les conteneurs utilisent un namespace mnt et l’appel pivot_root.'}]},
{s:2,h:'Les cgroups',b:[
'Les cgroups (control groups) organisent les processus en une arborescence de groupes. Pour chaque groupe, le noyau compte la consommation et applique des limites. Un processus appartient à un seul groupe, et ses enfants y naissent avec lui : impossible de s’échapper d’une limite en créant des processus.',
'Les distributions actuelles utilisent la version 2, avec une seule arborescence montée dans /sys/fs/cgroup. Chaque groupe est un dossier, et chaque réglage un fichier :',
{table:[['Fichier','Rôle','Réglage systemd'],['memory.max','mémoire maximale ; au-delà, récupération puis OOM killer dans ce seul groupe','MemoryMax='],['memory.high','seuil à partir duquel le groupe est ralenti et sa mémoire récupérée','MemoryHigh='],['cpu.max','plafond de temps processeur','CPUQuota='],['cpu.weight','part relative du processeur en cas de concurrence','CPUWeight='],['io.max, io.weight','débit disque','IOReadBandwidthMax=, IOWeight='],['pids.max','nombre maximal de processus et de threads','TasksMax='],['cgroup.procs','la liste des processus du groupe','—']]},
{code:sh('$ systemd-cgls --no-pager | head -9   # extrait\nControl group /:\n-.slice\n├─user.slice\n│ └─user-1000.slice\n│   └─session-3.scope\n│     └─2230 -bash\n└─system.slice\n  └─nginx.service\n    ├─812 nginx: master process /usr/sbin/nginx\n$ sudo systemctl set-property nginx.service MemoryMax=512M')},
'systemd s’appuie entièrement sur les cgroups : chaque service est un groupe dans system.slice, chaque session dans user.slice. C’est ce qui lui permet d’arrêter tous les processus d’un service, même ceux qui se sont détachés, et d’afficher leur consommation dans systemctl status.',
{note:'La pression sur les ressources (PSI), décrite dans la leçon « {@surveiller-ressources} », existe aussi pour chaque groupe : memory.pressure, cpu.pressure, io.pressure.'}]},
{s:3,h:'seccomp',b:[
'Un programme n’utilise qu’une petite partie des quelque 300 à 400 appels système du noyau (selon l’architecture). Les autres ne lui servent à rien, mais restent appelables, et chacun peut contenir une faille. seccomp (secure computing) réduit cette surface : le processus installe un filtre, un petit programme BPF, que le noyau exécute à chaque appel système.',
{table:[['Décision du filtre','Effet'],['autoriser','l’appel s’exécute normalement'],['refuser avec une erreur','l’appel échoue, par exemple avec EPERM, et le programme peut continuer'],['tuer','le processus reçoit SIGSYS et s’arrête'],['journaliser','l’appel passe, mais il est noté']]},
'Le filtre est hérité par les enfants et ne peut plus être retiré. Il se pose en général juste avant de lancer le programme à protéger. Dans une unité systemd, SystemCallFilter= suffit, avec des groupes prêts à l’emploi :',
{code:sh('$ systemd-analyze syscall-filter @system-service | head -4\n@system-service\n    # General system service operations\n    @aio\n    @basic-io')},
{table:[['Groupe systemd','Contenu'],['@system-service','ce dont a besoin un service ordinaire'],['@mount','monter et démonter'],['@module','charger des modules du noyau'],['@reboot','redémarrer la machine'],['@privileged','les appels réservés à root']]},
{code:sh('$ grep Seccomp: /proc/self/status\nSeccomp:\t0\n$ docker run --rm alpine grep Seccomp: /proc/self/status\nSeccomp:\t2')},
'La valeur 2 indique qu’un filtre est actif sur le processus : ici, celui que Docker pose sur chaque conteneur. 0 indique qu’il n’y en a aucun, comme pour un shell ordinaire.']},
{s:4,h:'Tout assembler : services isolés et conteneurs',b:[
'Un service bien protégé et un conteneur reposent sur les mêmes briques :',
{table:[['Brique','Ce qu’elle apporte','Dans systemd','Dans un conteneur'],['namespaces','une vue réduite du système','PrivateTmp=, PrivateNetwork=, ProtectSystem=','pid, net, mnt, uts, ipc, souvent user'],['cgroup','des limites de ressources','MemoryMax=, CPUQuota=, TasksMax=','--memory, --cpus'],['seccomp','des appels système filtrés','SystemCallFilter=','profil par défaut du moteur'],['capacités','des privilèges réduits','CapabilityBoundingSet=, NoNewPrivileges=','--cap-drop'],['racine propre','son propre système de fichiers','RootDirectory=, RootImage=','l’image du conteneur']]},
'La différence tient surtout à l’usage. systemd protège un service installé sur la machine, avec les fichiers de la machine. Un conteneur apporte en plus sa propre image, c’est-à-dire tous les fichiers dont l’application a besoin, ce qui permet de la déplacer d’une machine à l’autre sans rien installer.',
'Une machine virtuelle va plus loin : elle a son propre noyau, et c’est le processeur, avec un hyperviseur comme KVM, qui la sépare des autres. Une faille du noyau dans une machine virtuelle ne donne pas accès à l’hôte ; dans un conteneur, si. C’est pourquoi les hébergeurs qui font tourner les applications de clients différents ajoutent souvent une couche de virtualisation légère autour des conteneurs.',
{note:'Le cours Docked reprend ces briques du point de vue des conteneurs, avec les leçons {docked:namespaces|namespaces} et {docked:cgroups|cgroups}, puis la construction d’images et Kubernetes.'}]}],
recap:['Isoler, c’est réduire ce qu’un processus voit (namespaces), ce qu’il consomme (cgroups) et ce qu’il peut demander au noyau (seccomp).','Huit namespaces existent : pid, net, mnt, uts, ipc, user, cgroup, time ; unshare et nsenter les manipulent depuis le shell.','Les cgroups v2 forment une arborescence dans /sys/fs/cgroup ; systemd y place chaque service et y applique MemoryMax=, CPUQuota=, TasksMax=.','seccomp filtre les appels système d’un processus ; le filtre est hérité et ne peut plus être retiré.','Un conteneur est un processus ordinaire qui combine ces briques avec une image ; il partage le noyau de l’hôte, contrairement à une machine virtuelle.']});

PLUS('isolation-des-processus',{
analogy:[0,'Isoler un processus, c’est comme loger quelqu’un dans un appartement plutôt que dans un dortoir. Les namespaces sont les murs : chacun a sa porte, ses numéros, sa vue. Les cgroups sont les compteurs et les disjoncteurs : chacun a sa part d’électricité et d’eau. seccomp est la liste des demandes que le gardien accepte de traiter.'],
cas:{h:'Cloisonner un service maison avec systemd',b:[
'Une petite application interne tourne comme un service systemd, en root, sans aucune protection. On veut la cloisonner sans changer une ligne de son code.',
{steps:['Mesurer l’exposition actuelle : systemd-analyze security monapp.service. Le score est proche de 10, le pire.','Ajouter un complément avec sudo systemctl edit monapp, contenant les directives ci-dessous.','Recharger et redémarrer : sudo systemctl restart monapp.','Vérifier que l’application fonctionne, et lire le journal : journalctl -u monapp -b. Un appel système refusé y apparaît.','Mesurer à nouveau : le score tombe autour de 2.','Ajuster si besoin : par exemple ReadWritePaths=/var/lib/monapp si l’application doit écrire dans un dossier.']},
{code:tx('[Service]\nDynamicUser=yes\nStateDirectory=monapp\nProtectSystem=strict\nProtectHome=yes\nPrivateTmp=yes\nPrivateDevices=yes\nNoNewPrivileges=yes\nCapabilityBoundingSet=\nRestrictNamespaces=yes\nSystemCallFilter=@system-service\nSystemCallArchitectures=native\nMemoryMax=512M\nTasksMax=64','/etc/systemd/system/monapp.service.d/override.conf')},
'DynamicUser= crée un compte temporaire pour le service, StateDirectory= lui donne un dossier où écrire dans /var/lib, ProtectSystem=strict monte tout le reste en lecture seule. Chaque ligne s’appuie sur l’un des mécanismes de cette leçon : namespaces, cgroups, seccomp ou capacités.']},
myths:[['Un conteneur est une petite machine virtuelle.','C’est un processus ordinaire du noyau de l’hôte, avec des namespaces, un cgroup et des filtres.'],['chroot isole un processus.','chroot change seulement la racine visible ; le processus voit toujours les autres et le réseau, et root peut en sortir.'],['Être root dans un conteneur, c’est forcément être root sur la machine.','Avec un namespace user, le root du conteneur correspond à un utilisateur sans privilège de l’hôte ; sans lui, c’est bien root, d’où l’importance des autres protections.']]});

ANIM('isolation-des-processus',1,{t:'Un même processus, deux numéros',h:230,
els:[['r','host',15,20,490,195,'vue de l’hôte'],['r','in',260,60,235,140,'vue dans le namespace'],
['p','h1',95,75,'1  systemd'],['p','h2',95,125,'812  sshd'],['p','h3',95,175,'2201  bash'],
['p','c1',377,110,'4242  bash'],['p','c2',377,160,'4243  ps']],
frames:[
['Sans namespace, tous les processus partagent une même numérotation : chacun peut voir les autres avec ps.',{in:{o:0},c1:{o:0},c2:{o:0}}],
['unshare --pid --fork crée un namespace de PID et y lance un nouveau bash ; --mount-proc lui donne un /proc à jour, que ps lit. Pour l’hôte, ce bash est simplement le processus 4242.',{in:{o:1},c1:{o:1}}],
['Vu de l’intérieur, ce même bash porte le numéro 1 : c’est le premier processus de son namespace, avec le rôle particulier de PID 1.',{c1:{l:'1  bash  (hôte : 4242)',c:'acc'}}],
['Il lance ps, qui reçoit le numéro 2 à l’intérieur et 4243 à l’extérieur. ps ne liste que ces deux processus : le reste de la machine est invisible.',{c2:{o:1,l:'2  ps  (hôte : 4243)',c:'acc'},h1:{c:'dim'},h2:{c:'dim'},h3:{c:'dim'}}],
['L’hôte, lui, voit tout, y compris les processus du namespace sous leurs numéros 4242 et 4243. Un namespace limite ce qu’on voit de l’intérieur, pas de l’extérieur.',{h1:{c:'ok'},h2:{c:'ok'},h3:{c:'ok'},c1:{l:'4242  bash',c:'ok'},c2:{l:'4243  ps',c:'ok'}}]]});

//@@GLOSS
namespace:G('Namespace','Une enveloppe du noyau qui donne à des processus leur propre version d’une ressource : numéros de processus, réseau, montages, nom de machine…',['namespace','namespaces','unshare','nsenter','lsns'],null,'lsns'),
cgroup:G('cgroup','Un groupe de processus dont le noyau compte et limite ensemble la mémoire, le processeur, les entrées-sorties et le nombre.',['cgroup','cgroups','control group','/sys/fs/cgroup'],null,'systemd-cgls'),
seccomp:G('seccomp','Un filtre posé sur un processus, qui autorise ou refuse chacun de ses appels système.',['seccomp','SystemCallFilter'],null,'grep Seccomp /proc/PID/status'),
conteneur:G('Conteneur','Un processus ordinaire isolé par des namespaces, limité par un cgroup et filtré par seccomp, qui tourne avec sa propre image.',['conteneur','conteneurs'])
