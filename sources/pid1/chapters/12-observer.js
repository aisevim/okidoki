/* ================================================================
   12 · Observer et diagnostiquer
   ================================================================ */

L({id:'surveiller-ressources',t:'Surveiller les ressources',sub:'Processeur, mémoire, disque : lire l’état d’une machine en quelques commandes.',min:8,lvl:'Intermédiaire',
learn:['Lire la sortie de top','Détailler où passe le temps processeur','Repérer un disque saturé avec iostat','Lire la pression sur les ressources (PSI)'],pre:['ordonnanceur','cache-swap-oom'],
refs:[['Linux : top(1)','https://man7.org/linux/man-pages/man1/top.1.html'],['Linux : vmstat(8)','https://man7.org/linux/man-pages/man8/vmstat.8.html'],['Kernel docs : PSI - Pressure Stall Information','https://docs.kernel.org/accounting/psi.html'],['Brendan Gregg : The USE Method','https://www.brendangregg.com/usemethod.html']],
wires:[['cpu','top'],['ram','top'],['disk','top'],['top','you']],
nodes:[
N('cpu',0,0,1.6,1.6,.4,'gray','processeur',{kk:'cube',gk:'processeur'}),
N('ram',0,2.6,2.2,1.2,.4,'teal','mémoire',{kk:'cube',gk:'ram'}),
N('disk',0,5,1.6,1.6,.3,'gray','disque',{kk:'disk',gk:'disque'}),
N('top',4.6,2.4,1.6,1.2,1.2,'violet','top',{kk:'term',gk:'top'}),
N('psi',4.6,5.6,1.1,1.1,1.1,'yellow','/proc/pressure',{kk:'doc',gk:'psi'}),
N('you',8.4,2.6,1,1,1.3,'orange','toi',{kk:'person',gk:'utilisateur'})],
steps:[
{k:'co',t:'top, le tableau de bord',show:['cpu','ram','disk','top','you'],hl:['top'],flows:[['cpu','top','data',0],['ram','top','data',0],['top','you','res',1]],
code:sh('$ top\ntop - 11:42:07 up 3 days,  2:15,  2 users,  load average: 1.12, 0.87, 0.64\nTasks: 312 total,   2 running, 310 sleeping,   0 stopped,   0 zombie\n%Cpu(s): 12.3 us,  4.1 sy,  0.0 ni, 82.9 id,  0.5 wa,  0.0 hi,  0.2 si,  0.0 st\nMiB Mem :  15876.2 total,   1903.4 free,   3915.7 used,  10057.1 buff/cache\nMiB Swap:   4096.0 total,   4096.0 free,      0.0 used.  11677.5 avail Mem'),
simple:'top résume en temps réel la charge, l’usage du processeur et de la mémoire, et liste les processus les plus gourmands.',
p:'top rassemble presque tout ce qu’on a vu dans ce cours : la charge moyenne, le nombre de processus et leurs états, le temps processeur découpé par usage, la mémoire (avec le cache et la mémoire disponible) et le swap. En dessous, la liste des processus est triée par usage du processeur. htop en est une version plus lisible et interactive.',
more:['Dans top, M trie par mémoire, P par processeur, 1 détaille chaque cœur, et k envoie un signal à un processus.']},
{k:'me',t:'Où passe le temps processeur',hl:['cpu'],code:sh('$ vmstat 2 3   # extrait\nprocs -----------memory---------- ---swap-- -----io---- -system-- -------cpu-------\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st gu\n 1  0      0 1948312 120340 10187012    0    0     4    38 2140 4310 12  4 83  1  0  0'),
simple:'Le temps processeur se découpe en catégories : programmes, noyau, attente du disque, inactivité.',
p:'Les colonnes us, sy, id, wa disent à quoi les cœurs passent leur temps. us : exécuter les programmes. sy : exécuter le noyau pour eux (appels système, interruptions). id : ne rien faire. wa : ne rien faire, mais avec des entrées-sorties en attente. st : temps volé par l’hyperviseur, sur une machine virtuelle. Un sy très élevé ou un wa élevé orientent l’enquête dans des directions différentes.',
more:['Un wa élevé ne prouve pas que le disque est saturé ; il dit seulement que le processeur attend souvent le disque. iostat le confirmera.']},
{k:'me',t:'Les disques avec iostat',hl:['disk'],flows:[['disk','top','data']],
code:sh('$ iostat -xz 2 1      # extrait, colonnes choisies\nDevice   r/s   w/s  rkB/s  wkB/s r_await w_await aqu-sz %util\nnvme0n1 12.0 210.5  480.0 9820.4    0.21    1.84   0.39  18.6'),
simple:'iostat montre, disque par disque, le nombre d’opérations, le débit et le temps d’attente.',
p:'iostat (paquet sysstat) détaille chaque disque : lectures et écritures par seconde, débit, temps moyen de réponse (r_await, w_await, en millisecondes), longueur de la file d’attente (aqu-sz) et part du temps où le disque était occupé (%util). Des temps d’attente qui grimpent signalent un disque saturé ou défaillant.',
more:['iotop montre quels processus font le plus d’entrées-sorties.'],
deep:['Sur un SSD NVMe, qui traite de nombreuses demandes en parallèle, %util proche de 100 % ne signifie pas forcément saturation : r_await et aqu-sz sont plus parlants.']},
{k:'co',t:'La pression : qui attend quoi ?',add:['psi'],hl:['psi'],flows:[['psi','you','data']],
code:sh('$ cat /proc/pressure/memory\nsome avg10=0.00 avg60=0.12 avg300=0.05 total=48211033\nfull avg10=0.00 avg60=0.03 avg300=0.01 total=10984210\n$ grep some /proc/pressure/io\nsome avg10=4.21 avg60=2.87 avg300=1.90 total=912330210'),
simple:'Les fichiers de /proc/pressure disent quel pourcentage du temps des tâches ont été retardées faute de processeur, de mémoire ou de disque.',
p:'Depuis le noyau 4.20, /proc/pressure (PSI) mesure directement la gêne : la part du temps pendant laquelle au moins une tâche (some), ou toutes les tâches (full), étaient bloquées en attendant le processeur, la mémoire ou les entrées-sorties. C’est souvent plus clair que la charge moyenne : ici, des tâches ont attendu le disque environ 4 % du temps ces dix dernières secondes.',
key:'Utilisation, saturation, erreurs : pour chaque ressource, ces trois questions guident l’enquête.',
more:['systemd-oomd et les orchestrateurs de conteneurs s’appuient sur PSI pour agir avant que la machine ne s’effondre.']}],
read:[
{s:0,h:'top et htop',b:[
'top est installé partout. Son en-tête condense l’état de la machine, et chaque ligne de la liste décrit un processus :',
{table:[['Colonne','Signification'],['PID, USER','le processus et son propriétaire'],['PR, NI','priorité et valeur nice'],['VIRT, RES, SHR','mémoire réservée, occupée, partagée (VSZ, RSS)'],['S','l’état : R, S, D, T, Z'],['%CPU, %MEM','part du processeur (par cœur : 200 % = deux cœurs) et de la mémoire'],['TIME+','temps processeur total consommé']]},
{table:[['Touche','Effet'],['P / M','trier par processeur / mémoire'],['1','afficher chaque cœur'],['c','afficher la ligne de commande complète'],['k','envoyer un signal'],['q','quitter']]},
'htop ajoute des barres colorées par cœur, la souris, l’arbre des processus (F5) et la recherche. btop va encore plus loin, avec des graphiques.']},
{s:1,h:'Le temps processeur',b:[
{table:[['Catégorie','top','Signification','Si élevé'],['user','us','code des programmes','un programme calcule beaucoup : regarder lequel'],['system','sy','code du noyau','beaucoup d’appels système ou d’interruptions'],['nice','ni','programmes de nice positif','normal pour des tâches de fond'],['idle','id','inactivité','il reste de la marge'],['iowait','wa','inactif, en attente de disque','regarder les disques'],['irq / softirq','hi / si','traitement des interruptions','souvent le réseau sous forte charge'],['steal','st','pris par l’hyperviseur','machine virtuelle à l’étroit sur son hôte']]},
{code:sh('$ mpstat -P ALL 2 1   # extrait : cœurs 2 et 3, colonnes %usr … %idle\n  2   45.10   0.00  3.20   0.00   0.00   0.10   0.00   0.00   0.00  51.60\n  3   98.50   0.00  1.50   0.00   0.00   0.00   0.00   0.00   0.00   0.00')},
'mpstat (paquet sysstat) détaille chaque cœur : ici, le cœur 3 est saturé par un programme alors que les autres sont libres, signe d’un programme qui n’utilise qu’un seul cœur.']},
{s:2,h:'Les disques',b:[
{table:[['Colonne d’iostat -x','Signification'],['r/s, w/s','lectures et écritures par seconde'],['rkB/s, wkB/s','débit en Kio par seconde'],['r_await, w_await','temps moyen de réponse en millisecondes, attente comprise'],['aqu-sz','nombre moyen de demandes en file'],['%util','part du temps où le disque avait au moins une demande en cours']]},
'Ordres de grandeur pour r_await : moins de 1 ms sur un SSD NVMe peu chargé, quelques millisecondes sur un disque dur. Des dizaines ou des centaines de millisecondes indiquent un problème.',
{code:sh('$ sudo iotop -oP   # extrait\nTotal DISK READ:  0.00 B/s | Total DISK WRITE:  9.6 M/s\n    PID  PRIO  USER   DISK READ  DISK WRITE  COMMAND\n   2402 be/4   root    0.00 B/s    9.2 M/s  rsync -a /home /mnt/sauvegarde')},
{note:'Le journal du noyau (journalctl -k) signale les erreurs matérielles de disque. smartctl -a /dev/nvme0n1 (paquet smartmontools) lit l’état de santé que le disque mesure lui-même.'}]},
{s:3,h:'La méthode USE et PSI',b:[
'Face à une machine lente, une méthode évite de chercher au hasard. La méthode USE, proposée par Brendan Gregg, consiste à vérifier pour chaque ressource trois choses :',
{table:[['Ressource','Utilisation','Saturation','Erreurs'],['processeur','top : us + sy','charge > nombre de cœurs, PSI cpu','rare'],['mémoire','free : used','swap actif, PSI memory, défauts majeurs','OOM dans journalctl -k'],['disque','iostat : %util','iostat : aqu-sz, await, PSI io','journalctl -k, smartctl'],['réseau','ip -s link : débit','paquets perdus, retransmissions TCP','ip -s link : errors']]},
'PSI répond directement à la question de la saturation. Les trois valeurs avg10, avg60 et avg300 sont des pourcentages moyens sur 10 secondes, 1 minute et 5 minutes. « some » compte le temps où au moins une tâche attendait, « full » celui où toutes les tâches attendaient à la fois, ce qui signifie qu’aucun travail utile n’avançait.',
{note:'PSI existe aussi par cgroup (fichiers cpu.pressure, memory.pressure, io.pressure dans /sys/fs/cgroup) : on peut ainsi mesurer la gêne subie par un seul service ou un seul conteneur.'}]}],
recap:['top (ou htop) résume charge, états, temps processeur, mémoire et processus les plus gourmands.','Le temps processeur se découpe en us, sy, ni, id, wa, hi, si, st ; chaque catégorie oriente l’enquête.','iostat -x donne, par disque, opérations, débit, temps de réponse et file d’attente ; iotop dit qui écrit.','/proc/pressure mesure la part du temps où des tâches attendaient le processeur, la mémoire ou le disque.','Méthode USE : pour chaque ressource, vérifier l’utilisation, la saturation et les erreurs.']});

L({id:'tracer-et-profiler',t:'Tracer et profiler',sub:'Voir à l’intérieur d’un programme qui tourne, sans le modifier.',min:7,lvl:'Avancé',
learn:['Tracer les appels système d’un programme avec strace','Trouver où part le temps processeur avec perf','Expliquer ce que permettent eBPF et bpftrace','Suivre une démarche de diagnostic, du symptôme à la cause'],pre:['appels-systeme','surveiller-ressources'],
refs:[['perf wiki','https://perfwiki.github.io/main/'],['bpftrace','https://bpftrace.org/'],['Kernel docs : BPF Documentation','https://docs.kernel.org/bpf/index.html'],['Brendan Gregg : Linux Performance','https://www.brendangregg.com/linuxperf.html']],
wires:[['app','kern'],['kern','perf'],['bpf','kern']],
nodes:[
N('app',0,0,1.3,1.3,.5,'orange','api',{gk:'processus'}),
N('kern',3.4,0,4.4,3.6,.3,'blue','noyau',{lp:'top',pos:'front',kk:'machine',gk:'noyau'}),
N('probe',4,.5,1,1,.5,'yellow','sonde',{z:.3,kk:'cube',gk:'ebpf'}),
N('perf',9.8,0,1.6,1.2,1.2,'violet','perf',{kk:'term',gk:'perf'}),
N('bpf',9.8,3.2,1.1,1.1,1.1,'teal','script bpftrace',{kk:'doc:code',gk:'ebpf'})],
steps:[
{k:'co',t:'strace : ce que le programme demande',show:['app','kern'],hl:['app'],flows:[['app','kern','req',0],['kern','app','res',1]],
code:sh('$ sudo strace -f -p 3120 -e trace=openat,connect -T\n[pid  3121] connect(14, {sa_family=AF_INET, sin_port=htons(5432), sin_addr=inet_addr("10.0.0.7")}, 16) = -1 ETIMEDOUT (Connection timed out) <127.016482>'),
simple:'strace montre chaque appel système d’un programme, avec sa durée : idéal pour voir sur quoi il bloque.',
p:'Premier outil, déjà rencontré : strace. Attaché à un programme bloqué, il montre immédiatement ce qu’il attend. Ici, avec -T qui affiche la durée de chaque appel, on voit une connexion à une base de données (port 5432) qui a mis environ 127 secondes à échouer. Le problème est sur le réseau ou la base, pas dans l’application.',
more:['strace est idéal pour comprendre un blocage ou une erreur, mais il ralentit fortement le programme observé.']},
{k:'me',t:'perf : où part le temps processeur',add:['perf'],hl:['perf'],flows:[['kern','perf','data']],
code:sh('$ sudo perf top -p 3120   # extrait\nOverhead  Shared Object      Symbol\n  38.21%  libz.so.1.3.1      [.] deflate_slow\n  12.07%  api                [.] json_encode\n   6.44%  [kernel]           [k] rep_movs_alternative'),
simple:'perf interroge le processeur des milliers de fois par seconde pour savoir quelle fonction tourne, et en déduit où part le temps.',
p:'Quand un programme consomme beaucoup de processeur, il faut savoir dans quelle fonction. perf échantillonne : des milliers de fois par seconde, il note la fonction en cours d’exécution, dans le programme, ses bibliothèques ou le noyau. Le résultat est un classement : ici, 38 % du temps est passé à compresser des données dans la bibliothèque zlib. Le surcoût est faible, ce qui permet de l’utiliser en production.',
more:['perf record puis perf report enregistrent un profil pour l’analyser ensuite ; les flame graphs en font une représentation visuelle très lisible.']},
{k:'co',t:'eBPF : des sondes dans le noyau',add:['probe','bpf'],hl:['probe'],flows:[['bpf','kern','ctl',0],['probe','bpf','data',1]],
code:sh('$ sudo bpftrace -e \'tracepoint:syscalls:sys_enter_openat { printf("%s %s\\n", comm, str(args.filename)); }\'\nAttaching 1 probe...\nsshd /etc/ssh/sshd_config\napi /etc/api/config.yaml'),
simple:'eBPF permet de glisser de petits programmes vérifiés dans le noyau pour observer n’importe quel évènement, sans rien modifier.',
p:'eBPF permet de charger dans le noyau de petits programmes, vérifiés avant exécution (le vérificateur, ou verifier) pour qu’ils ne puissent ni planter ni bloquer le système. On les accroche à des évènements : un appel système, une fonction du noyau, l’arrivée d’un paquet. bpftrace offre un langage court pour écrire ces sondes : ici, afficher chaque fichier ouvert sur la machine, avec le nom du programme.',
key:'Avec eBPF, on observe toute la machine en production, à faible coût et sans redémarrer quoi que ce soit.',
more:['Les outils bcc (opensnoop, execsnoop, biolatency…) sont des sondes eBPF prêtes à l’emploi. eBPF sert aussi au réseau (Cilium) et à la sécurité.']},
{k:'re',t:'Une démarche de diagnostic',hl:['app','perf','bpf'],code:null,flows:[],
simple:'Partir du symptôme, vérifier les ressources, puis zoomer sur le processus en cause avec l’outil adapté.',
p:'Ce dernier chapitre met en œuvre tout le cours. Face à un problème : lire le journal (journalctl), regarder l’état global (top, free, df, PSI), appliquer la méthode USE à chaque ressource, puis zoomer sur le processus en cause. strace s’il bloque ou échoue, perf s’il consomme du processeur, eBPF pour observer ce qu’aucun outil classique ne montre. Chaque outil s’appuie sur ce que tu as appris : processus, appels système, mémoire, fichiers, réseau.',
more:['La page « Linux Performance » de Brendan Gregg cartographie, couche par couche, l’outil à utiliser pour chaque partie du système.']}],
read:[
{s:0,h:'strace, pour les blocages et les erreurs',b:[
'strace, présenté au chapitre sur les appels système, reste l’outil le plus direct pour comprendre ce qu’un programme essaie de faire. Les options les plus utiles en diagnostic :',
{table:[['Option','Usage'],['-p PID','s’attacher à un processus en cours'],['-f','suivre tous les threads et processus enfants'],['-T','durée de chaque appel'],['-tt','horodatage précis de chaque ligne'],['-e trace=network','seulement les appels réseau (ou file, process, memory)'],['-c','bilan : nombre et temps total par appel']]},
{code:sh('$ sudo strace -c -p 3120\n^C\n% time     seconds  usecs/call     calls    errors syscall\n------ ----------- ----------- --------- --------- ----------------\n 71.40    0.412001        4120       100           futex\n 20.12    0.116100          58      2001           read')},
{warn:'strace ralentit fortement le programme, parfois de plusieurs fois. Sur un service de production très sollicité, on préfère perf ou les outils eBPF.'}]},
{s:1,h:'perf, pour le temps processeur',b:[
'perf utilise les compteurs matériels du processeur et les mécanismes d’échantillonnage du noyau. Il fait partie du code source du noyau et s’installe en général avec le paquet linux-perf ou perf.',
{table:[['Commande','Effet'],['perf top','les fonctions les plus coûteuses, en direct, sur toute la machine'],['perf record -g -p PID','enregistrer un profil avec les piles d’appels'],['perf report','analyser l’enregistrement'],['perf stat commande','compter cycles, instructions, défauts de cache'],['perf trace','une alternative plus légère à strace']]},
'Pour que les noms de fonctions s’affichent, le programme doit fournir ses symboles. Les langages interprétés ou compilés à la volée (Java, Node.js, Python) demandent souvent une option pour que perf les reconnaisse.',
{note:'Les flame graphs, inventés par Brendan Gregg, représentent un profil sous forme de barres empilées : la largeur de chaque fonction est proportionnelle à son temps. Ils permettent de repérer d’un coup d’œil la fonction qui domine.'}]},
{s:2,h:'eBPF et bpftrace',b:[
'eBPF est une machine virtuelle intégrée au noyau. Un programme eBPF est vérifié avant d’être chargé : pas de boucle infinie, pas d’accès mémoire hors limites. Il peut ensuite être accroché à de nombreux points :',
{table:[['Type de sonde','Exemple'],['tracepoint','tracepoint:syscalls:sys_enter_openat, un point prévu dans le noyau'],['kprobe','l’entrée de n’importe quelle fonction du noyau'],['uprobe','l’entrée d’une fonction d’un programme ou d’une bibliothèque'],['profile','un échantillonnage à intervalle régulier'],['réseau (XDP, tc)','chaque paquet reçu ou émis']]},
{code:sh('$ sudo bpftrace -e \'tracepoint:syscalls:sys_enter_execve { printf("%s -> %s\\n", comm, str(args.filename)); }\'\nbash -> /usr/bin/ls\ncron -> /bin/sh')},
'Cette sonde affiche chaque programme lancé sur la machine, avec son parent : on retrouve fork et exec, vus au chapitre Processus. Les outils bcc fournissent des dizaines de sondes prêtes : execsnoop, opensnoop, tcpconnect, biolatency…',
{note:'eBPF demande des droits élevés (root ou la capacité CAP_BPF, avec CAP_PERFMON pour la traçabilité).'}]},
{s:3,h:'Une démarche',b:[
'Les outils ne servent que si on les utilise dans le bon ordre. Une démarche qui fonctionne dans la plupart des cas :',
{list:['préciser le symptôme : lenteur, erreur, plantage, depuis quand ;','lire les journaux : journalctl -p warning -b, journalctl -k ;','vérifier les ressources globales : uptime, top, free -h, df -h, PSI ;','appliquer la méthode USE à chaque ressource pour trouver le goulot ;','identifier le processus concerné ;','zoomer : strace s’il bloque, perf s’il calcule, eBPF pour le reste ;','corriger, puis vérifier que le symptôme a disparu.']},
'Ce cours a commencé par l’appui sur le bouton d’alimentation. Tu sais maintenant suivre une machine Linux depuis son démarrage jusqu’à ses processus, sa mémoire, ses fichiers, son réseau et ses services, et l’observer quand quelque chose ne va pas.']}],
recap:['strace montre les appels système d’un programme et leur durée : idéal pour les blocages et les erreurs.','perf échantillonne le processeur et classe les fonctions qui consomment le plus de temps, à faible coût.','eBPF charge dans le noyau de petites sondes vérifiées ; bpftrace et bcc permettent d’observer presque tout.','Démarche : symptôme, journaux, ressources globales, méthode USE, processus, puis outil de zoom.','Chaque outil s’appuie sur les notions du cours : processus, appels système, mémoire, fichiers, réseau.']});
//@@GLOSS
top:G('top, htop','Des outils qui affichent en temps réel la charge, le processeur, la mémoire et les processus les plus gourmands.',['top','htop'],null,'top'),
iostat:G('iostat','Un outil qui détaille l’activité de chaque disque : opérations, débit, temps de réponse.',['iostat','iotop','vmstat']),
psi:G('PSI','Les mesures de pression du noyau (/proc/pressure) : la part du temps où des tâches attendaient le processeur, la mémoire ou le disque.',['PSI','/proc/pressure']),
use:G('Méthode USE','Une méthode de diagnostic : pour chaque ressource, vérifier l’utilisation, la saturation et les erreurs.',['méthode USE']),
perf:G('perf','L’outil de profilage du noyau Linux : il échantillonne le processeur pour savoir où part le temps.',['perf','flame graphs'],null,'sudo perf top')
