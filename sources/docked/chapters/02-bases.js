/* Chapitre 2 · Les bases — cours détaillé des quatre leçons
   Sources : man7.org (elf(5), execve(2), fork(2), proc_sys_kernel(5), sched(7), syscalls(2), strace(1), ip(7), ss(8),
   resolv.conf(5), getent(1)) ; docs.kernel.org (EEVDF) ; RFC 791, 768, 894, 1035, 1918, 2606, 3022, 3849, 4787, 5382,
   5737, 6335, 6890, 7766, 9114, 9293 ; NRO (épuisement IPv4) ; root-servers.org ; systemd-resolved ; kubeadm init ;
   wiki.nftables.org ; netfilter.org. Sorties exécutées sur Ubuntu 24.04 (iproute2 6.1, procps-ng 4.0.4, strace) et Docker 29. */

X('processus-noyau',{
learn:['Distinguer un programme (un fichier) d’un processus (ce fichier en train de tourner)','Lire le PID et le PID du parent d’un processus','Expliquer comment le noyau partage le processeur et la mémoire entre les processus','Dire ce qu’est un appel système, et l’observer avec strace'],
pre:[],
refs:[['Linux : elf(5)','https://man7.org/linux/man-pages/man5/elf.5.html'],['Linux : fork(2)','https://man7.org/linux/man-pages/man2/fork.2.html'],['Linux : execve(2)','https://man7.org/linux/man-pages/man2/execve.2.html'],['Linux : proc_sys_kernel(5), pid_max','https://man7.org/linux/man-pages/man5/proc_sys_kernel.5.html'],['Linux : sched(7)','https://man7.org/linux/man-pages/man7/sched.7.html'],['Linux : syscalls(2)','https://man7.org/linux/man-pages/man2/syscalls.2.html'],['Linux : strace(1)','https://man7.org/linux/man-pages/man1/strace.1.html'],['Linux : proc_pid_status(5)','https://man7.org/linux/man-pages/man5/proc_pid_status.5.html'],['Linux : pthreads(7)','https://man7.org/linux/man-pages/man7/pthreads.7.html'],['Linux : signal(7)','https://man7.org/linux/man-pages/man7/signal.7.html'],['Linux : ptrace(2)','https://man7.org/linux/man-pages/man2/ptrace.2.html']],
read:[
{s:0,h:'Un programme est un fichier',b:[
'Un programme est un fichier rangé sur le disque. Il contient des instructions pour le processeur, la puce qui exécute les calculs. Tant que personne ne le lance, il ne fait rien : c’est une recette dans un livre.',
'Sous Linux, un programme compilé (traduit à l’avance en instructions machine, comme ls ou java) est un fichier au format ELF. Ses quatre premiers octets le signalent : l’octet 0x7f, puis les lettres E, L, F.',
{code:sh('$ which java          # où se trouve le programme java ?\n/usr/bin/java\n$ head -c 4 /usr/bin/ls | od -c\n0000000 177   E   L   F\n0000004')},
'od affiche les octets un par un ; 177 est l’écriture en octal (base 8) de 0x7f. Un script (Python, shell) n’est pas au format ELF : c’est un fichier texte, lu par un interpréteur (python3, bash), qui est lui-même un programme compilé.',
{table:[['Ce qu’on lance','Ce qui tourne vraiment'],['/usr/bin/ls','le programme ls lui-même (ELF)'],['python3 script.py','le programme python3, qui lit script.py'],['java -jar api.jar','le programme java (la JVM), qui lit api.jar']]}]},
{s:1,h:'Un processus est un programme qui tourne',b:[
'Lancer un programme crée un processus : le noyau charge les instructions en mémoire, réserve de la place pour les données, et donne au processus un numéro unique, le PID (Process ID). Tant que le processus tourne, son PID ne change pas.',
'Sous Linux, un lancement se fait en deux temps, avec deux appels au noyau :',
{steps:['fork : le processus qui lance (par exemple le shell, bash) se duplique. La copie, appelée processus enfant, reçoit un nouveau PID ; sa mémoire est séparée de celle du parent.','execve : l’enfant remplace son programme par le nouveau (java, par exemple). D’après la documentation, il n’y a pas de nouveau processus à cette étape : le PID reste le même.']},
'Chaque processus a donc un parent, celui qui l’a créé, dont le numéro s’appelle le PPID. Le tout premier processus, lancé par le noyau au démarrage, porte le PID 1 ; sur la plupart des distributions, c’est systemd. Le dossier /proc/<PID> donne l’état de chaque processus :',
{code:sh('$ grep -E "^(Name|State|Pid|PPid|Threads)" /proc/$$/status   # $$ = le PID du shell\nName:\tbash\nState:\tS (sleeping)\nPid:\t565\nPPid:\t115\nThreads:\t1')},
{note:'Les PID ne sont pas infinis : le noyau les numérote jusqu’à une limite, pid_max (32768 par défaut, jusqu’à environ 4 millions sur un système 64 bits), puis recommence avec les numéros libérés.'}]},
{s:2,h:'Un programme, plusieurs processus',b:[
'On peut lancer plusieurs fois le même programme. Chaque lancement est un processus distinct, avec son propre PID et sa propre mémoire : si l’un plante, les autres continuent.',
{code:sh('$ pgrep -a java       # -a : affiche aussi la ligne de commande\n4242 java -jar api.jar\n5120 java -jar batch.jar')},
'À l’inverse, un seul processus peut faire plusieurs choses à la fois grâce à des fils d’exécution (threads). Ils partagent la mémoire du processus et son PID. Une JVM, par exemple, est un seul processus qui fait travailler de nombreux threads : la ligne Threads de /proc/<PID>/status en donne le nombre.',
{table:[['','Processus','Thread'],['Mémoire','la sienne, séparée des autres','partagée avec les autres threads du processus'],['Numéro','un PID','un identifiant de thread, dans le même processus'],['Si l’un plante','les autres processus continuent','une erreur fatale (accès mémoire invalide, signal SIGSEGV) arrête tout le processus, donc tous ses threads']]}]},
{s:3,h:'Le noyau, chef d’orchestre',b:[
'Le noyau est le programme central du système : il démarre en premier, parle au matériel, et organise tous les autres. Il a deux grandes tâches envers les processus.',
{table:[['Tâche','Ce que fait le noyau'],['Partager le processeur','l’ordonnanceur choisit quel processus tourne à chaque instant, et passe sans cesse de l’un à l’autre, si vite qu’ils semblent tourner en même temps'],['Partager la mémoire','chaque processus a sa mémoire virtuelle : il croit disposer d’un grand espace pour lui seul, que le noyau fait correspondre à la vraie mémoire. Un processus ne peut pas lire la mémoire d’un autre, sauf autorisation explicite (un débogueur, par exemple)']]},
'Pour les processus ordinaires, la politique d’ordonnancement s’appelle SCHED_OTHER. Le noyau a longtemps utilisé l’ordonnanceur CFS (Completely Fair Scheduler), depuis Linux 2.6.23 ; il est passé à un nouvel algorithme, EEVDF, à partir de Linux 6.6. Dans tous les cas, on peut influencer la part d’un processus par sa priorité « nice », de −20 (le plus prioritaire) à +19 (le moins prioritaire).',
{code:sh('$ nice -n 10 ./batch.sh    # lancer un traitement en lui laissant moins de priorité')},
'Ce partage est la base des conteneurs : limiter un conteneur, c’est demander au noyau de plafonner la part de processeur et de mémoire d’un groupe de processus ({@cgroups}).']},
{s:4,h:'Les appels système',b:[
'Un processus ne touche jamais directement au disque, au réseau ou aux autres processus. Il le demande au noyau par un appel système : ouvrir un fichier (openat), lire (read), écrire (write), créer un processus (fork, clone), envoyer des données sur le réseau. La documentation de Linux le définit comme l’interface fondamentale entre une application et le noyau.',
'En pratique, les programmes passent par une bibliothèque, le plus souvent la glibc, qui fournit des fonctions faciles à appeler et fait l’appel système à leur place. Le noyau vérifie les droits, agit, et renvoie le résultat ou un code d’erreur.',
'strace montre les appels système d’un programme. Avec -c, il les compte et affiche un tableau à la fin :',
{code:sh('$ strace -c ls / > /dev/null   # extrait\n% time     seconds  usecs/call     calls    errors syscall\n------ ----------- ----------- --------- --------- ----------------\n  0.00    0.000000           0         5           read\n  0.00    0.000000           0         1           write\n  0.00    0.000000           0         8           close\n  0.00    0.000000           0        17           mmap')},
{table:[['Option de strace','Effet'],['-c','compte le temps, les appels et les erreurs de chaque appel système, et affiche un résumé'],['-p <PID>','s’attache à un processus qui tourne déjà ; Ctrl-C le détache sans l’arrêter'],['-f','suit aussi les processus enfants']]},
{warn:'Un processus suivi par strace tourne plus lentement. À éviter sur une application de production chargée, sauf le temps d’un diagnostic.'},
'Les conteneurs reposent entièrement sur ce noyau : un conteneur est un processus ordinaire, auquel le noyau applique des règles d’isolement en plus. C’est pourquoi un conteneur Linux a besoin d’un noyau Linux ({@namespaces}, {@cgroups}).']}],
recap:['Un programme est un fichier ; un processus est ce programme en train de tourner, avec un PID.','fork crée un enfant avec un nouveau PID ; execve change son programme sans changer de PID ; le PID 1 est le premier processus.','Plusieurs lancements donnent plusieurs processus séparés ; un processus peut avoir plusieurs threads qui partagent sa mémoire.','Le noyau partage le processeur (ordonnanceur) et la mémoire (mémoire virtuelle) entre les processus.','Tout accès au matériel passe par des appels système, visibles avec strace ; les conteneurs sont des processus isolés par le noyau.']});

PLUS('processus-noyau',{
analogy:[3,'Le noyau est un chef de cuisine : chaque commis (processus) a son poste et ses ingrédients (sa mémoire), mais c’est le chef qui décide qui utilise le fourneau (le processeur) et à quel moment. Un commis qui veut le stock de la réserve (le disque) doit le demander au chef : c’est l’appel système.'],
cas:{h:'Un service Java qui ne répond plus',b:[
'L’API ne répond plus, mais son processus est toujours là. Trois commandes pour comprendre sans rien redémarrer :',
{steps:['pgrep -a java : trouver le PID du bon processus (ici 4242).','grep -E "^(State|Threads)" /proc/4242/status : son état (R pour « en cours d’exécution », S pour « endormi », D pour « en attente du disque », sans pouvoir être interrompu) et son nombre de threads.','sudo strace -p 4242 -f : voir les appels système en direct. Des appels qui attendent tous sur le même descripteur réseau orientent vers une dépendance lente (base de données, autre service).']},
'Ctrl-C arrête strace sans arrêter l’API.']},
myths:[['« Un conteneur, c’est un mini-système avec son propre noyau. »','Un conteneur est un processus de l’hôte. Il utilise le noyau de la machine, comme tous les autres processus.'],
['« Quand on lance un programme, son PID change à chaque étape. »','execve garde le PID : seul fork en crée un nouveau.'],
['« Un programme multithread, ce sont plusieurs processus. »','Les threads partagent la mémoire et le PID d’un seul processus.']]});

ANIM('processus-noyau',1,{t:'Lancer java depuis le shell : fork puis execve',h:210,
els:[['b','sh',20,40,150,52,'bash|PID 3100'],['b','ch',300,40,180,52,'bash (copie)|PID 3121','dim'],['a','f',170,66,298,66,'req'],['t','fl',234,52,''],['t','cap',260,150,'']],
frames:[
['Le shell bash (PID 3100) reçoit la commande java -jar api.jar.',{ch:{o:0},f:{o:0}}],
['fork : bash se duplique. La copie est un nouveau processus, avec un nouveau PID, 3121, et sa propre mémoire.',{ch:{o:1,c:'acc'},f:{o:1},fl:{l:'fork'}}],
['execve : la copie remplace son programme par java. Pas de nouveau processus : le PID reste 3121.',{ch:{l:'java -jar api.jar|PID 3121',c:'ok'},fl:{l:'fork'},cap:{l:'même PID, autre programme',c:'ok'}}],
['Le shell attend la fin de son enfant, ou rend la main tout de suite si la commande finit par &.',{sh:{c:'dim'}}]]});

X('ip-ports',{
learn:['Lire une adresse IPv4 avec son masque (192.168.1.20/24)','Dire à quoi sert un port, et lister les ports en écoute avec ss','Suivre un paquet de proche en proche, grâce à la table de routage','Choisir entre TCP et UDP, et reconnaître une adresse privée'],
pre:['processus-noyau'],
refs:[['RFC 791 : IPv4','https://www.rfc-editor.org/rfc/rfc791'],['RFC 5737 : adresses IPv4 de documentation','https://www.rfc-editor.org/rfc/rfc5737'],['RFC 3849 : préfixe IPv6 de documentation','https://www.rfc-editor.org/rfc/rfc3849'],['NRO : épuisement des adresses IPv4 (2011)','https://www.nro.net/ipv4-free-pool-depleted/'],['RFC 6335 : plages de ports','https://www.rfc-editor.org/rfc/rfc6335'],['Linux : ip(7)','https://man7.org/linux/man-pages/man7/ip.7.html'],['Linux : ss(8)','https://man7.org/linux/man-pages/man8/ss.8.html'],['Linux : capabilities(7)','https://man7.org/linux/man-pages/man7/capabilities.7.html'],['Linux : ip-sysctl (plages de ports)','https://docs.kernel.org/networking/ip-sysctl.html'],['RFC 894 : IP sur Ethernet','https://www.rfc-editor.org/rfc/rfc894'],['RFC 9293 : TCP','https://www.rfc-editor.org/rfc/rfc9293'],['RFC 768 : UDP','https://www.rfc-editor.org/rfc/rfc768'],['RFC 9114 : HTTP/3','https://www.rfc-editor.org/rfc/rfc9114'],['RFC 9000 : QUIC','https://www.rfc-editor.org/rfc/rfc9000'],['RFC 1918 : adresses privées','https://www.rfc-editor.org/rfc/rfc1918'],['RFC 6890 : adresses à usage spécial','https://www.rfc-editor.org/rfc/rfc6890']],
read:[
{s:0,h:'Une adresse par machine',b:[
'Sur un réseau, chaque machine reçoit une adresse IP. Tout paquet envoyé porte deux adresses, celle de départ (source) et celle d’arrivée (destination), comme une lettre porte l’adresse de l’expéditeur et du destinataire.',
'Une adresse IPv4 tient sur 32 bits ; on l’écrit en quatre nombres de 0 à 255 séparés par des points, comme 192.168.1.20. Le « /24 » qui suit souvent l’adresse est le masque : les 24 premiers bits désignent le réseau, le reste la machine dans ce réseau. 192.168.1.20/24 appartient donc au réseau 192.168.1.0/24, qui va de 192.168.1.0 à 192.168.1.255.',
{code:sh('$ ip -4 -br addr        # -4 : IPv4 seulement, -br : une ligne par interface\nlo               UNKNOWN        127.0.0.1/8\nenp3s0           UP             192.168.1.20/24')},
{table:[['Colonne','Sens'],['lo, enp3s0','le nom de l’interface réseau (lo est l’interface interne, enp3s0 une carte réseau)'],['UP, UNKNOWN','son état ; lo affiche en général UNKNOWN, car l’interface ne signale pas d’état'],['127.0.0.1/8','l’adresse de boucle locale : la machine elle-même, jamais routée sur un réseau']]},
'Les adresses IPv4 sont presque épuisées : l’IANA, qui les distribue, a fait ses dernières attributions le 3 février 2011. IPv6, qui tient sur 128 bits et s’écrit en hexadécimal (2001:db8::1), offre assez d’adresses pour toutes les machines.',
{note:'Les adresses de ce cours qui commencent par 203.0.113., 198.51.100. ou 192.0.2., et le préfixe IPv6 2001:db8::, sont réservés à la documentation : ils ne désignent aucune vraie machine.'}]},
{s:1,h:'Un port par service',b:[
'Une même machine fait tourner plusieurs services : un site web, un accès SSH, une base de données. L’adresse IP désigne la machine ; le port, un numéro de 0 à 65535, désigne le programme qui doit recevoir le paquet. Quand un programme « écoute » sur un port, le noyau lui remet tout ce qui arrive sur ce port.',
{table:[['Port','Service habituel'],['22','SSH, l’administration à distance'],['80 / 443','HTTP / HTTPS, le web'],['5432','PostgreSQL'],['53','DNS']]},
{table:[['Plage','Nom','Usage'],['0 à 1023','ports système (well-known)','services standard, attribués par l’IANA'],['1024 à 49151','ports utilisateur (registered)','attribués par l’IANA à des logiciels'],['49152 à 65535','ports dynamiques','jamais attribués, prévus pour le côté client d’une connexion']]},
'Linux ne suit pas exactement cette plage : pour le côté client, il choisit par défaut un port entre 32768 et 60999 (réglage net.ipv4.ip_local_port_range).',
'Sous Linux, écouter sur un port inférieur à 1024 demande par défaut un droit particulier (la capacité CAP_NET_BIND_SERVICE, que root possède) ; le réglage net.ipv4.ip_unprivileged_port_start permet de déplacer cette limite. ss liste les ports en écoute :',
{code:sh('$ ss -ltn     # -l : en écoute, -t : TCP, -n : numéros sans traduction en noms\nState  Recv-Q Send-Q Local Address:Port Peer Address:PortProcess\nLISTEN 0      128          0.0.0.0:22        0.0.0.0:*\nLISTEN 0      128          0.0.0.0:443       0.0.0.0:*\nLISTEN 0      128          0.0.0.0:5432      0.0.0.0:*')},
'0.0.0.0 veut dire « sur toutes les adresses de la machine ». Un programme qui écoute sur 127.0.0.1 n’est joignable que depuis la machine elle-même : c’est une cause fréquente de « ça marche en local mais pas depuis l’extérieur ». sudo ss -ltnp ajoute le processus qui écoute sur chaque port.']},
{s:2,h:'Le voyage d’un paquet',b:[
'Les données voyagent découpées en paquets. Sur un réseau Ethernet, un paquet IP fait au plus 1500 octets ; un fichier plus gros est envoyé en de nombreux paquets.',
'Chaque machine a une table de routage, qui dit par où envoyer un paquet selon sa destination :',
{code:sh('$ ip route\ndefault via 192.168.1.1 dev enp3s0\n192.168.1.0/24 dev enp3s0 proto kernel scope link src 192.168.1.20')},
{table:[['Ligne','Sens'],['192.168.1.0/24 dev enp3s0','les machines du réseau local sont joignables directement par la carte enp3s0'],['default via 192.168.1.1','pour tout le reste, envoyer à 192.168.1.1, la passerelle (en général la box ou le routeur)']]},
'La passerelle fait de même avec sa propre table, et ainsi de suite : chaque routeur fait avancer le paquet d’un saut vers sa destination. À l’arrivée, le noyau du serveur regarde le port de destination et remet le paquet au programme qui écoute dessus. traceroute (ou mtr) affiche les routeurs traversés.',
{note:'La ligne default peut porter d’autres mots, comme metric suivi d’un nombre : quand plusieurs routes conviennent, la valeur la plus basse est préférée.'}]},
{s:3,h:'TCP et UDP',b:[
'Au-dessus d’IP, deux protocoles de transport se partagent l’essentiel du trafic. Ils portent les numéros de port, et ne rendent pas le même service.',
{table:[['','TCP','UDP'],['Connexion','ouverte avant d’envoyer, par une poignée de main en trois messages (SYN, SYN-ACK, ACK)','aucune : on envoie directement'],['Garanties','tout arrive, dans l’ordre ; ce qui est perdu est renvoyé','ni l’arrivée, ni l’ordre, ni l’absence de doublons'],['Coût','plus lent à démarrer, plus de messages','minimal'],['Exemples','web (HTTP/1.1, HTTP/2), SSH, bases de données','DNS, vidéo et voix en direct, HTTP/3']]},
'HTTP/3, la version récente du web, s’appuie sur QUIC, un protocole qui fonctionne au-dessus d’UDP et assure lui-même la fiabilité dont il a besoin. Le DNS utilise UDP pour les petites questions, et TCP quand la réponse est trop grande ; tout logiciel DNS doit savoir faire les deux.',
'Quand une connexion TCP échoue, le message d’erreur dit souvent pourquoi : « Connection refused » veut dire que la machine a répondu par un refus (un paquet RST), car rien n’écoute sur ce port ; un délai dépassé (« timed out ») veut dire qu’aucune réponse n’est arrivée, souvent à cause d’un pare-feu ({@nat-pare-feu}).']},
{s:4,h:'Adresses privées et publiques',b:[
'La RFC 1918 réserve trois plages aux réseaux internes. Ces adresses ne circulent pas sur Internet : chaque entreprise, chaque maison peut les réutiliser.',
{table:[['Plage','Écriture CIDR','Nombre d’adresses'],['10.0.0.0 à 10.255.255.255','10.0.0.0/8','environ 16,7 millions'],['172.16.0.0 à 172.31.255.255','172.16.0.0/12','environ 1 million'],['192.168.0.0 à 192.168.255.255','192.168.0.0/16','65 536']]},
'Ton PC a probablement une adresse en 192.168. Docker et Kubernetes puisent aussi dans ces plages : le réseau par défaut de Docker est 172.17.0.0/16, et kubeadm donne par défaut aux Services la plage 10.96.0.0/12.',
'Pour sortir sur Internet, une machine en adresse privée passe par un appareil qui la remplace par une adresse publique : c’est le NAT, sujet de la leçon {@nat-pare-feu}.']}],
recap:['Une adresse IPv4 fait 32 bits ; le masque (/24) sépare la partie réseau de la partie machine ; IPv6 fait 128 bits.','Le port (0 à 65535) désigne le programme ; ss -ltn liste les ports en écoute ; sous 1024, il faut un droit particulier.','La table de routage envoie chaque paquet au bon voisin ; default via désigne la passerelle.','TCP établit une connexion et garantit l’arrivée dans l’ordre ; UDP envoie sans garantie ; HTTP/3 passe par QUIC sur UDP.','10/8, 172.16/12 et 192.168/16 sont privées et ne circulent pas sur Internet.']});

PLUS('ip-ports',{
analogy:[1,'L’adresse IP est l’adresse de l’immeuble ; le port, le numéro de l’appartement. Le facteur (le réseau) apporte la lettre à l’immeuble ; le gardien (le noyau) la monte au bon appartement, s’il est habité.'],
cas:{h:'« Ça marche sur le serveur, pas depuis mon PC »',b:[
'Une API répond quand on l’appelle depuis le serveur lui-même (curl localhost:8080), mais pas depuis le poste d’un collègue.',
{steps:['Sur le serveur, ss -ltn | grep 8080. Si l’adresse locale est 127.0.0.1:8080, l’API n’écoute que la boucle locale : il faut la configurer pour écouter sur 0.0.0.0.','Si elle écoute bien sur 0.0.0.0:8080, tester depuis le PC. « Connection refused » : on atteint une machine où rien n’écoute sur ce port (mauvaise adresse ou mauvais port). Délai dépassé : un pare-feu bloque probablement le passage.','Vérifier enfin la route : ip route sur le PC, et traceroute vers le serveur.']}]},
myths:[['« 0.0.0.0 est une adresse comme une autre. »','En écoute, elle veut dire « toutes les adresses de cette machine ». On ne peut pas l’utiliser pour joindre une machine.'],
['« UDP, c’est du TCP en moins bien. »','UDP évite l’ouverture de connexion et l’attente des renvois : c’est un choix délibéré pour le DNS, la voix ou la vidéo, et la base de HTTP/3.'],
['« Une adresse en 192.168 est visible depuis Internet. »','Les plages de la RFC 1918 ne sont pas routées sur Internet ; il faut passer par du NAT.']]});

ANIM('ip-ports',3,{t:'Ouvrir une connexion TCP',h:230,
els:[['b','c',20,20,120,190,'client|51000'],['b','s',380,20,120,190,'serveur|443'],['a','a1',142,50,378,70,'req'],['a','a2',378,100,142,120,'res'],['a','a3',142,150,378,170,'req'],['t','l1',260,52,''],['t','l2',260,102,''],['t','l3',260,152,'']],
frames:[
['Le client veut joindre le port 443 du serveur. Son propre port, 51000, a été choisi par le système parmi les ports libres.',{a1:{o:0},a2:{o:0},a3:{o:0}}],
['1. SYN : « je voudrais ouvrir une connexion », avec le numéro de départ de ses données.',{a1:{o:1},l1:{l:'SYN'}}],
['2. SYN-ACK : le serveur accepte, accuse réception et donne son propre numéro de départ.',{a2:{o:1},l2:{l:'SYN-ACK'}}],
['3. ACK : le client confirme. La connexion est ouverte : les données peuvent circuler, et tout ce qui se perd sera renvoyé.',{a3:{o:1},l3:{l:'ACK'},c:{c:'ok'},s:{c:'ok'}}],
['Si rien n’écoutait sur le port 443, le serveur aurait répondu par un refus (Connection refused) au lieu du SYN-ACK.',{}]]});

X('dns-bases',{
learn:['Expliquer pourquoi on utilise des noms, et reconnaître les types d’enregistrements courants','Trouver quel résolveur une machine utilise, et ce que consulte un programme pour résoudre un nom','Suivre la résolution d’un nom depuis les serveurs racine','Expliquer le cache et le TTL, et pourquoi un changement DNS met du temps à se propager'],
pre:['ip-ports'],
refs:[['RFC 1035 : DNS','https://www.rfc-editor.org/rfc/rfc1035'],['RFC 7766 : DNS sur TCP','https://www.rfc-editor.org/rfc/rfc7766'],['RFC 2606 : noms réservés aux exemples','https://www.rfc-editor.org/rfc/rfc2606'],['Linux : resolv.conf(5)','https://man7.org/linux/man-pages/man5/resolv.conf.5.html'],['Linux : getent(1)','https://man7.org/linux/man-pages/man1/getent.1.html'],['systemd-resolved','https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html'],['Serveurs racine','https://root-servers.org/'],['Kubernetes : DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/'],['Docker : réseau bridge','https://docs.docker.com/engine/network/drivers/bridge/']],
read:[
{s:0,h:'Des noms plutôt que des numéros',b:[
'Personne ne retient 203.0.113.10. On tape shop.example.com, et le DNS (Domain Name System), l’annuaire d’Internet, traduit ce nom en adresse IP. Le nom a aussi un avantage pratique : si le site change de machine, on change l’adresse dans l’annuaire, et les utilisateurs gardent le même nom.',
'Un nom se lit de droite à gauche, du plus général au plus précis : com est le domaine de premier niveau, example.com le domaine de l’entreprise, shop.example.com une machine ou un service de ce domaine. L’annuaire stocke des enregistrements de plusieurs types :',
{table:[['Type','Ce qu’il donne','Exemple'],['A','une adresse IPv4','shop.example.com → 203.0.113.10'],['AAAA','une adresse IPv6','shop.example.com → 2001:db8::10'],['CNAME','un alias vers un autre nom','www.example.com → shop.example.com'],['MX','le serveur de courrier du domaine','example.com → mail.example.com'],['TXT','un texte libre','souvent des preuves de propriété ou des règles anti-spam']]},
{note:'example.com, example.net, example.org et le domaine .example sont réservés aux exemples par la RFC 2606 : on peut les utiliser dans une documentation sans viser un vrai site.'}]},
{s:1,h:'Demander au résolveur',b:[
'Un programme qui veut une adresse ne parcourt pas l’annuaire lui-même. Il passe par la bibliothèque du système, qui consulte en général d’abord le fichier /etc/hosts (des correspondances écrites à la main), puis pose la question à un résolveur DNS : celui de la box, de l’entreprise, ou un résolveur public. L’ordre est fixé dans /etc/nsswitch.conf, à la ligne hosts.',
'Les résolveurs à interroger sont listés dans /etc/resolv.conf, dans l’ordre, trois au plus :',
{code:sh('$ cat /etc/resolv.conf   # exemple\nnameserver 192.168.1.1\nsearch example.com')},
{table:[['Directive','Sens'],['nameserver','un résolveur à interroger (trois au plus, dans l’ordre)'],['search','les domaines à ajouter à un nom court : api devient api.example.com'],['options','des réglages : ndots (1 par défaut), timeout (5 s par défaut), attempts (2 par défaut)']]},
'Sur beaucoup de distributions récentes, ce fichier contient nameserver 127.0.0.53 : c’est systemd-resolved, un résolveur local qui fait le relais vers les vrais résolveurs et garde les réponses en cache.',
{warn:'dig interroge directement le serveur DNS, sans passer par /etc/hosts. getent hosts, lui, suit le même chemin que les programmes. Si les deux ne donnent pas la même réponse, c’est souvent une ligne de /etc/hosts.'}]},
{s:2,h:'Descendre l’annuaire',b:[
'Le résolveur ne connaît pas toutes les réponses. Quand il ne l’a pas en cache, il descend l’annuaire depuis le sommet, en trois questions :',
{steps:['Aux serveurs racine : « qui gère .com ? » Ils répondent par la liste des serveurs de .com.','Aux serveurs de .com : « qui gère example.com ? » Ils répondent par les serveurs DNS de l’entreprise.','Aux serveurs d’example.com : « quelle est l’adresse de shop.example.com ? » Eux font autorité : ils donnent la réponse.']},
'Il existe 13 noms de serveurs racine, de a.root-servers.net à m.root-servers.net, chacun réparti sur de nombreuses machines dans le monde : le site officiel des serveurs racine en recense plus de 2 000.',
'Le DNS circule sur le port 53, en UDP pour les questions courantes, et en TCP quand une réponse est trop grande pour UDP. Tout logiciel DNS doit savoir faire les deux : un pare-feu qui bloque TCP sur le port 53 casse donc certaines résolutions.']},
{s:3,h:'Répondre et garder en mémoire',b:[
'Le résolveur renvoie l’adresse au programme, qui peut enfin se connecter. Chaque réponse porte une durée de vie, le TTL (Time To Live), fixée par le domaine et exprimée en secondes : pendant ce temps, le résolveur garde la réponse en cache et répond tout de suite aux demandes suivantes.',
{table:[['TTL','Effet'],['0','la réponse ne doit pas être gardée en cache'],['300','gardée 5 minutes'],['3600','gardée une heure'],['86400','gardée une journée']]},
'C’est pour cela qu’un changement d’adresse DNS met du temps à être vu partout : chaque résolveur garde l’ancienne réponse jusqu’à la fin de son TTL. Avant une migration, on baisse le TTL quelques jours à l’avance, pour que le changement soit pris en compte vite le jour J.',
{code:sh('$ dig +short shop.example.com    # +short : seulement la réponse\n203.0.113.10')}]},
{s:4,h:'Le DNS chez Docker et Kubernetes',b:[
'Les conteneurs utilisent le même principe à l’intérieur, avec leur propre annuaire.',
{table:[['Où','Qui répond','Ce qu’on peut écrire'],['Réseau Docker créé avec docker network create','le DNS intégré de Docker, à l’adresse 127.0.0.11 dans chaque conteneur','le nom d’un conteneur du même réseau : api'],['Réseau Docker par défaut (bridge)','aucun DNS pour les noms de conteneurs','seulement des adresses IP'],['Cluster Kubernetes','CoreDNS, le DNS du cluster','le nom d’un Service : backend, ou backend.default.svc.cluster.local']]},
'Dans un pod, /etc/resolv.conf pointe vers le Service de CoreDNS et contient des domaines de recherche (<namespace>.svc.cluster.local, svc.cluster.local, cluster.local) avec ndots:5. C’est ce qui permet d’écrire simplement backend : le nom court est complété automatiquement ({@reseau-pods}).',
{code:sh('# dans un conteneur relié au réseau Docker « shop » (Docker 29)\n$ getent hosts api\n172.18.0.2      api')}]}],
recap:['Le DNS traduit un nom en adresse ; A pour IPv4, AAAA pour IPv6, CNAME pour un alias.','/etc/hosts puis les résolveurs de /etc/resolv.conf ; dig interroge le DNS directement, getent suit le chemin des programmes.','Racine, puis domaine de premier niveau, puis serveurs du domaine, qui font autorité.','Le TTL, en secondes, fixe la durée du cache : on le baisse avant une migration.','Docker (127.0.0.11) et Kubernetes (CoreDNS) ont leur DNS interne pour les noms de conteneurs et de Services.']});

PLUS('dns-bases',{
analogy:[2,'C’est comme chercher le bureau de quelqu’un dans une grande administration : l’accueil du ministère t’envoie au bon bâtiment, l’accueil du bâtiment au bon étage, et l’étage te donne le numéro du bureau. La fois suivante, tu t’en souviens : c’est le cache.'],
cas:{h:'Migrer un site sans coupure visible',b:[
'Une équipe déplace shop.example.com de 203.0.113.10 vers 203.0.113.50. Le TTL actuel est d’une journée (86400).',
{steps:['Deux jours avant : baisser le TTL à 300 secondes. Il faut attendre la fin de l’ancien TTL (un jour) pour que tous les caches aient la nouvelle durée.','Le jour J : faire tourner le site sur les deux machines, puis changer l’enregistrement A vers 203.0.113.50.','En 5 minutes au plus, les résolveurs qui respectent le TTL donnent la nouvelle adresse. Garder l’ancienne machine en service un peu plus longtemps pour les retardataires.','Une fois la migration terminée, remonter le TTL.']}]},
myths:[['« Un changement DNS se propage en 24 à 48 heures. »','Il n’y a pas de propagation : chaque résolveur garde l’ancienne réponse jusqu’à la fin de son TTL. Avec un TTL court, le changement est vu en quelques minutes.'],
['« Le DNS, c’est uniquement de l’UDP. »','Le DNS utilise aussi TCP, notamment pour les grandes réponses ; tout logiciel DNS doit le gérer.'],
['« Si dig répond, l’application aussi. »','dig ignore /etc/hosts et les réglages de nsswitch.conf ; getent hosts reproduit ce que voient les programmes.']]});

ANIM('dns-bases',2,{t:'Trouver l’adresse de shop.example.com',h:240,
els:[['b','pc',10,95,90,46,'PC'],['b','res',140,95,110,46,'résolveur'],['b','root',330,10,180,46,'serveurs racine','dim'],['b','tld',330,95,180,46,'serveurs .com','dim'],['b','auth',330,180,180,46,'DNS d’example.com','dim'],
['a','q',100,118,138,118,'req'],['a','r1',250,105,328,40,'req'],['a','r2',250,118,328,118,'req'],['a','r3',250,131,328,196,'req'],['t','ans',190,210,'']],
frames:[
['Le PC demande au résolveur l’adresse de shop.example.com.',{r1:{o:0},r2:{o:0},r3:{o:0}}],
['Le résolveur n’a pas la réponse en cache. Il demande aux serveurs racine, qui l’envoient vers les serveurs de .com.',{r1:{o:1},root:{c:'acc'}}],
['Les serveurs de .com l’envoient vers les serveurs DNS d’example.com.',{r2:{o:1},tld:{c:'acc'}}],
['Les serveurs d’example.com font autorité : ils répondent 203.0.113.10, avec un TTL.',{r3:{o:1},auth:{c:'ok'},ans:{l:'203.0.113.10',c:'ok'}}],
['Le résolveur renvoie l’adresse au PC et la garde en cache pendant le TTL : la question suivante n’ira pas plus loin.',{res:{c:'ok'},pc:{c:'ok'}}]]});

X('nat-pare-feu',{
learn:['Expliquer pourquoi tant de machines partagent une seule adresse publique','Décrire la traduction d’adresse et de port à l’aller et au retour','Écrire ce que fait une redirection de port, et la relier à docker run -p','Distinguer NAT et pare-feu, et lister les règles d’une machine Linux'],
pre:['ip-ports'],
refs:[['NRO : épuisement des adresses IPv4 (2011)','https://www.nro.net/ipv4-free-pool-depleted/'],['RFC 1918 : adresses privées','https://www.rfc-editor.org/rfc/rfc1918'],['RFC 3022 : NAT et NAPT','https://www.rfc-editor.org/rfc/rfc3022'],['RFC 4787 : NAT et UDP','https://www.rfc-editor.org/rfc/rfc4787'],['RFC 5382 : NAT et TCP','https://www.rfc-editor.org/rfc/rfc5382'],['nftables','https://wiki.nftables.org/wiki-nftables/index.php/What_is_nftables%3F'],['netfilter : suivi des connexions','https://www.netfilter.org/documentation/HOWTO/netfilter-hacking-HOWTO-3.html'],['Docker : Packet filtering and firewalls','https://docs.docker.com/engine/network/packet-filtering-firewalls/'],['Docker with iptables : DOCKER-USER','https://docs.docker.com/engine/network/firewall-iptables/']],
read:[
{s:0,h:'Une seule adresse publique',b:[
'Les adresses IPv4 publiques, celles qui circulent sur Internet, sont rares : le stock central de l’IANA, qui les distribue aux registres régionaux, est épuisé depuis le 3 février 2011. Chez toi, une seule est attribuée à la box. Le PC, le téléphone et la télévision reçoivent des adresses privées (192.168.1.x), qui ne circulent pas sur Internet ({@ip-ports}).',
'Pour qu’ils puissent quand même aller sur Internet, la box traduit les adresses au passage : c’est le NAT (Network Address Translation). Les entreprises et les clouds font la même chose à plus grande échelle.',
{note:'IPv6 offre assez d’adresses pour que chaque appareil ait la sienne, sans traduction. Mais IPv4 reste très répandu, et le NAT avec lui.'}]},
{s:1,h:'Le NAT à la sortie',b:[
'Quand le PC (192.168.1.10) contacte un site, son paquet part avec l’adresse source 192.168.1.10. Au passage, la box remplace cette adresse privée par son adresse publique, et note la correspondance dans une table.',
'Plusieurs appareils peuvent parler au même site en même temps. Pour les distinguer au retour, la box change aussi le port source : c’est la variante la plus courante, appelée NAPT (traduction d’adresse et de port), ou PAT.',
{table:[['Côté maison (avant)','Côté Internet (après)','Destination'],['192.168.1.10 : 51000','198.51.100.7 : 40001','203.0.113.10 : 443'],['192.168.1.11 : 51000','198.51.100.7 : 40002','203.0.113.10 : 443']]},
'Les deux appareils ont choisi le même port 51000 ; la box leur attribue deux ports différents de son côté, 40001 et 40002. C’est grâce à ces ports qu’elle saura à qui rendre chaque réponse.']},
{s:2,h:'Le retour',b:[
'La réponse du site arrive à l’adresse publique de la box, sur le port 40001. La box consulte sa table, trouve 192.168.1.10 : 51000, remet l’adresse et le port d’origine, et transmet le paquet au PC. Pour le PC comme pour le site, tout se passe comme s’ils se parlaient directement.',
'Une entrée de la table n’est pas éternelle : elle expire quand la connexion reste silencieuse trop longtemps. Les règles recommandées pour les équipements NAT fixent des minimums :',
{table:[['Trafic','Durée minimale sans activité avant d’oublier','Source'],['UDP','2 minutes (5 minutes ou plus recommandées)','RFC 4787'],['TCP, connexion établie','2 heures et 4 minutes','RFC 5382']]},
'C’est pourquoi une connexion inactive pendant longtemps peut être coupée par un équipement réseau intermédiaire, et pourquoi certains logiciels envoient régulièrement de petits messages pour la garder ouverte (keep-alive).']},
{s:3,h:'Entrer depuis l’extérieur',b:[
'Le NAT fonctionne pour les connexions qui partent de la maison. Dans l’autre sens, la box ne sait pas à quel appareil transmettre un paquet qui arrive sans avoir été demandé : elle le rejette.',
'Pour être joignable depuis Internet, il faut une règle explicite, la redirection de port : « ce qui arrive sur le port 8080 de la box va vers 192.168.1.10, port 80 ». Sur une box, on la trouve sous le nom de redirection de port ou port forwarding.',
'C’est exactement ce que fait docker run -p 8080:80 : Docker écrit une règle de traduction de destination (DNAT) dans le noyau, qui envoie le port 8080 de l’hôte vers le port 80 du conteneur ({@publier-port}).',
{code:sh('# règle écrite par Docker 29 pour docker run -p 8080:80\n$ sudo iptables -t nat -S DOCKER   # extrait\n-A DOCKER ! -i docker0 -p tcp -m tcp --dport 8080 -j DNAT --to-destination 172.17.0.2:80')}]},
{s:4,h:'Le pare-feu',b:[
'Un pare-feu décide quels paquets ont le droit de passer, selon leur adresse, leur port et leur sens. Le NAT change les adresses ; le pare-feu décide de ce qui passe. Les deux sont souvent dans le même appareil, mais ce sont deux fonctions différentes.',
'Sous Linux, les deux sont faits dans le noyau par netfilter. On l’a longtemps piloté avec iptables ; nftables, disponible depuis Linux 3.13, est son remplaçant moderne, maintenu par le même projet.',
{table:[['Commande','Ce qu’elle montre'],['sudo nft list ruleset','toutes les tables et règles nftables actives'],['sudo iptables -L -n','les règles de filtrage au format iptables (-n : adresses en chiffres)'],['sudo iptables -t nat -S','les règles de traduction (NAT), sous la forme de commandes']]},
'Un pare-feu moderne est « à états » : grâce au suivi des connexions du noyau (conntrack), il laisse passer automatiquement les réponses aux connexions qui sont parties de l’intérieur, sans règle pour chaque réponse. Le NAT utilise ce même suivi pour retrouver ses correspondances.',
{warn:'Docker et Kubernetes écrivent leurs propres règles dans netfilter. Un outil de pare-feu qui ne connaît pas ces règles (ufw, par exemple) peut donner une fausse impression de protection : un port publié par Docker est détourné avant que les règles d’ufw ne s’appliquent.'}]}],
recap:['Faute d’adresses IPv4, la plupart des appareils ont une adresse privée et partagent une adresse publique.','À la sortie, la box remplace l’adresse et le port source et note la correspondance (NAPT) ; au retour, elle les remet.','Une correspondance expire après une période sans trafic (au moins 2 min en UDP, 2 h 4 min en TCP établi).','Pour être joint depuis l’extérieur, il faut une redirection de port ; docker run -p écrit une règle DNAT.','Le pare-feu filtre ; netfilter fait NAT et filtrage dans le noyau Linux, piloté par iptables ou nftables.']});

PLUS('nat-pare-feu',{
analogy:[1,'La box est le standard d’une entreprise : à l’extérieur, tout le monde ne connaît qu’un numéro, celui du standard. Quand un employé appelle dehors, le standard note quel poste a appelé ; quand la réponse revient, il la transfère au bon poste. Un appel extérieur qui ne demande personne ne passe que si une règle dit à qui le transférer.'],
cas:{h:'Un port publié avec Docker, visible malgré ufw',b:[
'Sur un serveur protégé par ufw, qui n’autorise que le port 22, l’équipe lance une base de données de test avec docker run -p 5432:5432. Le lendemain, le port 5432 répond depuis Internet.',
{steps:['Docker a écrit une règle DNAT dans la table nat : le trafic vers le port 5432 est détourné vers le conteneur avant d’atteindre les règles d’entrée qu’ufw gère.','Correction immédiate : publier seulement sur la boucle locale, docker run -p 127.0.0.1:5432:5432, si la base ne sert qu’à la machine.','Pour filtrer malgré tout le trafic vers les conteneurs, ajouter les règles dans la chaîne DOCKER-USER, prévue par Docker à cet effet quand il utilise iptables (le cas par défaut ; avec le mode nftables de Docker, cette chaîne n’existe pas).']},
'Le chapitre Réseau des conteneurs détaille ces règles ({@publier-port}).']},
myths:[['« Le NAT, c’est un pare-feu. »','Le NAT bloque de fait les connexions entrantes non prévues, mais son rôle est de traduire les adresses. Le filtrage est l’affaire du pare-feu.'],
['« Avec IPv6, plus besoin de pare-feu. »','IPv6 rend souvent le NAT inutile, mais chaque appareil devient joignable directement : le pare-feu reste indispensable.'],
['« ufw protège aussi les ports publiés par Docker. »','Docker détourne ces ports dans la table nat avant les règles d’ufw ; il faut publier sur 127.0.0.1 ou filtrer dans DOCKER-USER.']]});

ANIM('nat-pare-feu',1,{t:'Un paquet traverse la box',h:230,
els:[['b','pc',10,90,120,52,'PC|192.168.1.10'],['b','box',200,90,120,52,'box|198.51.100.7','dim'],['b','srv',390,90,120,52,'site|203.0.113.10','dim'],['a','a1',130,116,198,116,'req'],['a','a2',320,116,388,116,'req'],['a','b1',388,132,322,132,'res'],['a','b2',198,132,132,132,'res'],['t','hd',260,40,''],['t','tb',260,190,'']],
frames:[
['Le PC envoie un paquet vers le site, port 443. Source : son adresse privée et un port choisi par le système.',{a1:{o:1},a2:{o:0},b1:{o:0},b2:{o:0},hd:{l:'source 192.168.1.10:51000'}}],
['La box remplace la source par son adresse publique et un port à elle, et note la correspondance.',{box:{c:'acc'},a2:{o:1},hd:{l:'source 198.51.100.7:40001'},tb:{l:'table : 40001 → 192.168.1.10:51000',c:'acc'}}],
['La réponse revient vers 198.51.100.7, port 40001.',{srv:{c:'ok'},b1:{o:1},hd:{l:'destination 198.51.100.7:40001'}}],
['La box consulte sa table, remet l’adresse et le port d’origine, et transmet au PC.',{b2:{o:1},pc:{c:'ok'},hd:{l:'destination 192.168.1.10:51000',c:'ok'}}]]});
