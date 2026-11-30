/* ================================================================
   Compléments du cours détaillé : chapitres 1 et 2
   ================================================================ */

PLUS('du-bouton-au-chargeur',{
cas:{h:'La machine ne démarre plus après l’installation de Windows',b:[
'Situation classique : Linux était installé, puis Windows a été ajouté sur le même disque. Au redémarrage, Windows démarre directement, sans menu GRUB. Linux n’a pas disparu : c’est l’ordre de démarrage qui a changé.',
{steps:['Démarrer sur une clé USB Linux (mode « live »), sans rien installer.','Ouvrir un terminal et lister les entrées UEFI avec sudo efibootmgr : l’entrée debian (ou ubuntu, fedora) est toujours là, mais placée après Windows Boot Manager dans BootOrder.','Remettre Linux en premier : sudo efibootmgr -o 0001,0000 (avec les numéros affichés chez toi).','Redémarrer sans la clé : le menu GRUB revient, et propose les deux systèmes.']},
{code:sh('$ sudo efibootmgr\nBootCurrent: 0003\nBootOrder: 0000,0001,0003\nBoot0000* Windows Boot Manager\nBoot0001* debian\nBoot0003* UEFI: USB Flash Drive\n$ sudo efibootmgr -o 0001,0000')},
'Si l’entrée a complètement disparu, il faut la recréer en réinstallant GRUB depuis la clé, après avoir monté la partition du système (chroot). La documentation de ta distribution décrit cette procédure de réparation.',
{note:'Certains firmwares rétablissent d’eux-mêmes Windows en premier. On peut alors régler l’ordre directement dans les réglages UEFI, ou choisir le système au démarrage avec la touche du menu de démarrage (souvent F12).'}]},
myths:[['« Le BIOS » est le menu de réglages de mon PC.','Sur une machine récente, ce menu appartient au firmware UEFI. Le mot BIOS est resté par habitude.'],['Secure Boot empêche d’installer Linux.','Les grandes distributions démarrent avec Secure Boot activé, grâce à shim signé par Microsoft.'],['GRUB fait partie de Linux.','GRUB est un programme indépendant, qui sait aussi démarrer d’autres systèmes. Linux peut démarrer sans lui.'],['Il faut formater le disque pour réparer un démarrage cassé.','Presque toujours, réparer l’entrée UEFI ou réinstaller le chargeur suffit, sans toucher aux données.']]});

PLUS('noyau-et-initramfs',{
analogy:[3,'L’initramfs, c’est la trousse à outils qu’on emporte pour ouvrir une maison fermée : juste assez pour déverrouiller la porte. Une fois à l’intérieur, on range la trousse et on utilise les outils de la maison.'],
cas:{h:'Après une mise à jour, la machine s’arrête sur (initramfs)',b:[
'Au démarrage, au lieu de l’écran de connexion, une invite (initramfs) apparaît, avec un message comme « ALERT! UUID=3f1c… does not exist ». Le noyau et l’initramfs fonctionnent ; c’est la recherche de la racine qui a échoué.',
{steps:['Lire le message : il indique ce qui était attendu (ici, une partition avec cet UUID).','Vérifier ce que le noyau a reçu : cat /proc/cmdline, et regarder la valeur de root=.','Lister les partitions vraiment présentes : ls -l /dev/disk/by-uuid.','Si l’UUID a changé (disque remplacé, partition recréée), redémarrer, appuyer sur e dans GRUB, corriger root= pour ce démarrage, puis, une fois le système lancé, mettre à jour /etc/fstab et régénérer la configuration avec update-grub.','Si un pilote manquait dans l’initramfs (nouveau contrôleur de disque), démarrer sur l’ancien noyau depuis le menu de GRUB, puis régénérer l’initramfs avec sudo update-initramfs -u -k all.']},
{note:'Garder au moins un ancien noyau installé, comme le font par défaut les distributions, permet presque toujours de redémarrer pour réparer.'}]},
myths:[['vmlinuz est un virus ou un fichier inutile dans /boot.','C’est le noyau lui-même. Le supprimer rend la machine impossible à démarrer.'],['L’initramfs contient tout le système.','Elle ne contient que le nécessaire pour trouver et ouvrir la racine, puis elle est vidée de la mémoire.'],['Un noyau sans initramfs ne peut pas démarrer.','Si tous les pilotes nécessaires sont intégrés au noyau et le disque non chiffré, l’initramfs est facultative.']]});

PLUS('pid1-et-systemd',{
analogy:[0,'Le PID 1 est comme le chef de gare d’une gare où tous les trains partent. Il donne les départs, surveille les arrivées, et s’occupe des voyageurs perdus. Si le chef de gare quitte son poste, toute la gare s’arrête.'],
cas:{h:'Un service ne démarre plus au boot',b:[
'Après un redémarrage, ton site web ne répond plus. Voici la démarche, en partant de ce que systemd sait déjà.',
{steps:['Repérer ce qui a échoué : systemctl --failed.','Lire l’état et les dernières lignes du journal de l’unité : systemctl status nginx.','Lire le journal complet de ce démarrage pour cette unité : journalctl -b -u nginx.','Vérifier qu’il est bien activé au démarrage : systemctl is-enabled nginx.','Corriger, puis relancer : sudo systemctl restart nginx, et vérifier avec systemctl is-active nginx.']},
{code:sh('$ systemctl --failed\n  UNIT          LOAD   ACTIVE SUB    DESCRIPTION\n● nginx.service loaded failed failed A high performance web server\n$ journalctl -b -u nginx | tail -2\nnginx[702]: nginx: [emerg] open() "/etc/nginx/sites-enabled/blog" failed (2: No such file or directory)\nsystemd[1]: nginx.service: Failed with result \'exit-code\'.')},
'Ici, le journal pointe directement la cause : un lien vers une configuration supprimée. C’est l’erreur ENOENT, « fichier introuvable », que détaille la leçon « {@appels-systeme} ».']},
myths:[['systemd est juste un programme de démarrage.','Il gère aussi les services en continu, les journaux, les sessions, les timers et une partie du réseau.'],['kill -9 1 permet de redémarrer.','Le noyau protège le PID 1 : ce signal est ignoré. On redémarre avec systemctl reboot.'],['Un service activé est un service démarré.','enable programme le démarrage au prochain boot ; start démarre maintenant. Les deux sont indépendants.']]});

PLUS('deux-mondes',{
analogy:[1,'Pense à un hôpital : les visiteurs (les programmes) circulent librement dans les couloirs, mais seuls les soignants (le noyau) entrent au bloc opératoire et touchent au matériel. Un visiteur qui veut quelque chose s’adresse à l’accueil.'],
cas:{h:'Un programme plante, la machine continue',b:[
'Un programme C contient un bug : il lit à travers un pointeur nul. Voici ce qui se passe, étape par étape, avec ce que tu sais maintenant.',
{steps:['Le programme exécute une instruction qui lit l’adresse 0.','La MMU ne trouve aucune page à cette adresse dans les tables du processus : elle déclenche une exception (défaut de page).','Le processeur passe en mode noyau et appelle le gestionnaire de défaut de page du noyau.','Le noyau constate que l’adresse n’appartient à aucune zone du processus : il lui envoie SIGSEGV.','Le programme n’a pas prévu de traitement : il est arrêté, et une copie de sa mémoire est éventuellement enregistrée.','Le shell parent récupère le code de sortie 139 (128 + 11) et affiche « Segmentation fault » (erreur de segmentation).']},
{code:sh('$ ./essai; echo $?   # avec systemd-coredump installé\nSegmentation fault (core dumped)\n139\n$ coredumpctl list | tail -1\nSat 2026-11-28 11:05:32 CET 4180 1000 1000 SIGSEGV present /home/alice/essai 18.2K')},
'Tous les autres processus ont continué sans rien remarquer : c’est exactement ce que la séparation des deux mondes garantit.']},
myths:[['root tourne en mode noyau.','root est un utilisateur ; ses programmes tournent en mode utilisateur, comme les autres, mais le noyau leur accorde plus de droits.'],['Un plantage d’application peut corrompre la mémoire des autres.','La mémoire de chaque processus est isolée par la MMU ; seul un bug du noyau ou d’un pilote peut atteindre les autres.'],['Les pilotes sont des programmes comme les autres.','Les pilotes chargés comme modules tournent en mode noyau, avec tous les droits.']]});

PLUS('appels-systeme',{
analogy:[0,'Un appel système ressemble à un guichet de banque : on ne va pas soi-même dans la salle des coffres. On remplit un formulaire précis (le numéro et les paramètres), le guichetier vérifie l’identité et les droits, va chercher ce qu’il faut, et rend une réponse ou un refus motivé.'],
cas:{h:'« Le programme dit que le fichier n’existe pas, pourtant il est là »',b:[
'Une application refuse de démarrer avec « configuration introuvable », alors que le fichier existe bel et bien dans /etc/app/. strace va montrer ce qu’elle cherche réellement.',
{code:sh('$ strace -f -e trace=openat ./app 2>&1 | grep -v ENOENT -c\n42\n$ strace -f -e trace=openat ./app 2>&1 | grep ENOENT | grep conf\nopenat(AT_FDCWD, "/etc/app/app.conf", O_RDONLY) = -1 ENOENT (No such file or directory)\n$ ls /etc/app/\napp.config')},
{steps:['Lancer le programme sous strace en ne gardant que les ouvertures de fichiers.','Filtrer les échecs (ENOENT) et repérer celui qui concerne la configuration.','Comparer le chemin demandé avec le fichier réel : ici, app.conf contre app.config.','Renommer le fichier ou corriger l’option de l’application.']},
'Sans strace, on aurait pu chercher longtemps : le message de l’application ne donnait pas le chemin. L’appel système, lui, ne ment pas.']},
myths:[['Un appel système est une fonction comme une autre.','Il change le mode du processeur et passe par le noyau ; il coûte bien plus cher qu’un appel de fonction.'],['strace ne sert qu’aux développeurs.','C’est un outil d’administration courant, pour comprendre pourquoi un programme échoue ou bloque.'],['errno indique toujours la dernière erreur.','errno n’a de sens que juste après un appel qui a échoué ; un appel réussi peut laisser une ancienne valeur.']]});

PLUS('naissance-processus',{
analogy:[1,'fork, c’est la photocopieuse : on obtient un double exact du document, avec un seul tampon différent, « copie ». exec, c’est effacer le double et réécrire autre chose dessus, en gardant la même chemise et la même étiquette (le PID).'],
add:{
0:['Chaque processus possède aussi un groupe et une session : un groupe réunit les processus d’une même commande (par exemple les deux côtés d’un tube), une session regroupe tout ce qui a été lancé depuis un terminal. Ces notions servent au terminal pour savoir à qui envoyer Ctrl+C.',
{table:[['Fichier de /proc/PID/','Contenu'],['status','nom, état, PID, PPID, mémoire, nombre de threads'],['cmdline','la ligne de commande complète'],['environ','les variables d’environnement'],['cwd','un lien vers le dossier courant'],['exe','un lien vers le fichier exécutable'],['fd/','un lien par fichier ouvert']]}],
2:['Un exemple complet en C montre les trois appels ensemble, tels que les utilise le shell :',
{code:tx('pid_t pid = fork();\nif (pid == 0) {                 /* dans l’enfant */\n    execlp("ls", "ls", "-l", NULL);\n    perror("exec");             /* atteint seulement si exec échoue */\n    _exit(127);\n}\nint statut;\nwaitpid(pid, &statut, 0);       /* dans le parent */\nprintf("code de sortie : %d\\n", WEXITSTATUS(statut));','lancer.c (extrait)')},
'Le code 127, renvoyé quand exec échoue, est le même que celui du shell quand une commande est introuvable.'],
3:[{table:[['Code','Signification habituelle'],['0','succès'],['1','erreur générale'],['2','mauvaise utilisation (option invalide) ou problème grave'],['126','commande trouvée mais non exécutable'],['127','commande introuvable'],['128 + n','arrêté par le signal n (130 = Ctrl+C, 137 = SIGKILL)']]}]},
cas:{h:'Suivre la naissance de tous les processus d’une commande',b:[
'Combien de processus une simple commande crée-t-elle ? strace -f le montre, en suivant clone, execve et wait.',
{code:sh('$ strace -f -e trace=clone,clone3,execve,wait4 bash -c "ls | wc -l" 2>&1 | grep -v "^+++"\nexecve("/usr/bin/bash", ["bash", "-c", "ls | wc -l"], …) = 0\nclone(…) = 5121\nclone(…) = 5122\n[pid  5121] execve("/usr/bin/ls", ["ls"], …) = 0\n[pid  5122] execve("/usr/bin/wc", ["wc", "-l"], …) = 0\nwait4(-1, …) = 5121\nwait4(-1, …) = 5122')},
'On lit toute la séquence : bash crée deux enfants (un par côté du tube), chacun remplace son programme par ls ou wc, puis bash attend les deux. C’est exactement le schéma de cette leçon, appliqué deux fois.']},
myths:[['Lancer un programme crée un processus de zéro.','Sous Linux, tout nouveau processus est d’abord une copie d’un processus existant (fork), qui change ensuite de programme (exec).'],['fork copie toute la mémoire.','Grâce à la copie sur écriture, seules les pages modifiées sont réellement copiées.'],['Un code de sortie non nul signifie toujours une erreur grave.','Chaque programme définit ses codes : grep renvoie 1 quand il ne trouve rien, ce qui n’est pas une erreur.']]});

PLUS('etats-et-signaux',{
analogy:[2,'Un signal, c’est une tape sur l’épaule : bref, sans détail, il dit seulement « arrête », « pause » ou « relis tes consignes ». La personne peut réagir à sa façon, sauf à deux tapes impossibles à ignorer : SIGKILL et SIGSTOP.'],
add:{
0:['Pour voir les processus d’une machine et leur état, quelques commandes suffisent :',
{table:[['Commande','Ce qu’elle montre'],['ps aux','tous les processus, avec utilisateur, processeur, mémoire, état'],['ps -eo pid,ppid,stat,comm','des colonnes choisies'],['pstree -p','l’arbre des processus avec leurs PID'],['pgrep -a nom','les processus dont le nom correspond'],['top, htop','la même chose en temps réel']]}],
2:['Un programme choisit sa réaction à un signal avec l’appel système sigaction : ignorer, appliquer l’action par défaut, ou exécuter une fonction à lui (un gestionnaire). Les serveurs utilisent par exemple SIGHUP pour relire leur configuration sans s’arrêter.',
{code:sh('$ sudo kill -HUP $(pgrep -o nginx)     # nginx relit sa configuration\n$ sudo systemctl reload nginx          # la même chose, via systemd')}],
3:['Envoyer un signal suppose d’en avoir le droit : un utilisateur ne peut signaler que ses propres processus ; root peut les signaler tous.']},
cas:{h:'Un programme ne répond plus',b:[
'Un script de traitement ne rend pas la main et le terminal semble figé. Voici l’ordre à suivre, du plus doux au plus brutal.',
{steps:['Essayer Ctrl+C (SIGINT) dans son terminal.','Depuis un autre terminal, trouver son PID : pgrep -a traitement.','Regarder son état : ps -o pid,stat,wchan:20,cmd -p PID. S’il est en D, il attend une entrée-sortie : le problème est probablement le disque ou un partage réseau.','S’il est en R ou S, envoyer SIGTERM : kill PID, puis attendre quelques secondes.','S’il est toujours là, et seulement alors : kill -9 PID.']},
{code:sh('$ ps -o pid,stat,wchan:20,cmd -p 6120\n    PID STAT WCHAN                CMD\n   6120 D    io_schedule          python3 traitement.py')},
'La colonne WCHAN indique la fonction du noyau où le processus attend : ici, io_schedule, une attente d’entrée-sortie sur un disque. Inutile d’insister avec kill : il faut regarder pourquoi le disque ne répond plus (journalctl -k, smartctl).',
{note:'Certaines attentes du noyau acceptent tout de même SIGKILL : leur nom contient souvent « killable », comme les attentes des partages NFS récents. Dans ce cas, le processus est en état D mais kill -9 le termine.'}]},
myths:[['kill sert seulement à tuer.','kill envoie n’importe quel signal : suspendre, reprendre, recharger une configuration…'],['kill -9 est la façon normale d’arrêter un programme.','C’est le dernier recours : SIGTERM laisse le programme terminer proprement.'],['Un zombie consomme des ressources et doit être tué.','Il ne consomme presque rien et ne peut pas être tué : c’est son parent qui doit lire son code de sortie.']]});

PLUS('ordonnanceur',{
analogy:[1,'L’ordonnanceur est comme un animateur de réunion avec un seul micro : chacun parle à son tour, quelques instants, et l’animateur reprend le micro dès que le temps est écoulé ou que l’orateur s’interrompt pour réfléchir. Avec plusieurs cœurs, il y a plusieurs micros.'],
add:{
1:['Le noyau peut interrompre un processus même au milieu d’un calcul : c’est le multitâche préemptif. Les premiers systèmes grand public utilisaient un multitâche coopératif, où chaque programme devait rendre la main de lui-même ; un seul programme mal écrit bloquait tout.'],
2:['Sur une machine à plusieurs cœurs, chaque cœur a sa propre file de processus prêts. L’ordonnanceur rééquilibre régulièrement ces files, tout en essayant de garder un processus sur le même cœur, dont les caches contiennent encore ses données.',
{code:sh('$ taskset -cp 4120\npid 4120\'s current affinity list: 0-7\n$ taskset -c 2,3 ./calcul     # limiter un programme aux cœurs 2 et 3')}],
3:[{table:[['Politique','Pour qui','Réglage'],['SCHED_OTHER (normale)','presque tous les processus','nice, renice'],['SCHED_BATCH','calculs longs, non interactifs','chrt -b'],['SCHED_IDLE','tâches à faire seulement si rien d’autre','chrt -i'],['SCHED_FIFO, SCHED_RR','temps réel : audio, contrôle industriel','chrt -f, chrt -r (root)']]}]},
cas:{h:'Une compilation rend le poste inutilisable',b:[
'Pendant une grosse compilation (make -j16), la souris saccade et l’éditeur répond mal. La compilation occupe tous les cœurs, et l’ordonnanceur partage équitablement entre elle et le reste.',
{steps:['Constater la charge : uptime affiche une charge proche de 16 sur 8 cœurs.','Rendre la compilation plus gentille : renice -n 15 -p $(pgrep -d" " cc1).','Pour la prochaine fois, la lancer directement avec nice : nice -n 15 make -j16.','Ou limiter le parallélisme au nombre de cœurs : make -j$(nproc).']},
'Avec nice 15, la compilation reçoit beaucoup moins de temps processeur dès qu’un programme interactif en demande, mais garde tout le processeur quand le poste est inoccupé : elle ne prend presque pas plus de temps au total.']},
myths:[['Une charge de 4 est élevée.','Tout dépend du nombre de cœurs : sur 16 cœurs, c’est faible ; sur 2, les processus font la queue.'],['nice ralentit toujours un programme.','nice ne change rien quand le processeur est libre ; il ne joue qu’en cas de concurrence.'],['Un processeur à 100 % est un problème.','Si les tâches utiles avancent et que personne n’attend, c’est un processeur bien employé.']]});

PLUS('pages-et-adresses',{
analogy:[1,'La mémoire virtuelle fonctionne comme les numéros de chambre d’un hôtel donnés à chaque groupe : le groupe A et le groupe B ont tous les deux une « chambre 12 », mais la réception (la MMU, avec les tables du noyau) les envoie dans des chambres réelles différentes.'],
add:{
0:['Les tailles s’expriment souvent en unités binaires : 1 Kio = 1 024 octets, 1 Mio = 1 024 Kio, 1 Gio = 1 024 Mio. Les outils Linux les notent souvent K, M, G, ou Ki, Mi, Gi.'],
3:['Une conséquence pratique : l’espace d’adresses d’un processus 64 bits est immense (128 Tio sur x86-64), si bien que VSZ peut afficher des valeurs énormes pour des programmes comme un navigateur ou une machine virtuelle Java, sans que cela pose le moindre problème.',
{code:sh('$ grep -E "VmSize|VmRSS|RssAnon|RssFile" /proc/$(pgrep -o firefox)/status\nVmSize:\t 3987612 kB\nVmRSS:\t  412308 kB\nRssAnon:\t  288020 kB\nRssFile:\t  118936 kB')},
'RssAnon est la mémoire propre du programme (ses données), RssFile celle qui vient de fichiers projetés (code, bibliothèques), qui peut être relue depuis le disque si le noyau a besoin de la libérer.']},
cas:{h:'Pourquoi top et free ne donnent pas le même total',b:[
'Tu additionnes la colonne RES de tous les processus de top et tu trouves bien plus que la mémoire utilisée annoncée par free. Rien n’est faux : les pages partagées sont comptées dans chaque processus qui les utilise.',
{steps:['libc, présente dans presque tous les processus, est comptée dans le RES de chacun, alors qu’elle n’occupe qu’une fois la mémoire physique.','Les pages partagées après un fork (copie sur écriture) sont aussi comptées chez le parent et chez l’enfant.','Pour une mesure plus juste par processus, on utilise le PSS (Proportional Set Size), qui divise chaque page partagée entre ses utilisateurs.']},
{code:sh('$ sudo grep -E "^(Rss|Pss):" /proc/$(pgrep -o postgres)/smaps_rollup\nRss:              148220 kB\nPss:               61873 kB')},
'smem, un petit outil, affiche le PSS de tous les processus et donne un total cohérent avec free.']},
myths:[['VSZ montre la mémoire utilisée par un programme.','VSZ montre ce qu’il a réservé ; c’est RSS (ou mieux, PSS) qui montre ce qu’il occupe.'],['Un défaut de page est une erreur.','C’est un mécanisme normal, utilisé en permanence pour fournir la mémoire à la demande.'],['Deux programmes à la même adresse partagent la même mémoire.','Chaque adresse virtuelle est traduite avec les tables de son propre processus.']]});

PLUS('cache-swap-oom',{
analogy:[1,'Le cache de pages ressemble à une table de travail : on y laisse les dossiers récemment consultés pour les reprendre vite. Quand il faut de la place pour un nouveau dossier, on range d’abord ceux qu’on n’a pas touchés depuis longtemps.'],
add:{
1:['On peut vider le cache pour un test de performance, jamais pour « libérer de la mémoire » : le noyau le fait déjà, au meilleur moment.',
{code:sh('$ sync; echo 3 | sudo tee /proc/sys/vm/drop_caches    # uniquement pour un test')}],
3:['Le noyau peut aussi compresser les pages en mémoire plutôt que de les écrire sur le disque : c’est zram (un disque compressé en RAM utilisé comme swap) ou zswap (un cache compressé devant le swap sur disque). Fedora utilise zram par défaut.',
{table:[['Situation','Réglage habituel'],['serveur de base de données','swappiness bas (1 à 10) : garder les données en mémoire'],['poste de travail','valeur par défaut (60), ou zram'],['petite machine (Raspberry Pi)','zram pour gagner de la mémoire']]}],
4:['Depuis l’arrivée des cgroups, la mémoire peut être limitée par groupe de processus. Quand un groupe atteint sa limite, c’est l’OOM killer de ce seul groupe qui intervient, sans toucher au reste de la machine.']},
cas:{h:'Un service disparaît la nuit, sans message',b:[
'Chaque matin, l’application de facturation n’est plus là. Son journal s’arrête net, sans erreur. C’est la signature typique de l’OOM killer, qui envoie SIGKILL.',
{steps:['Chercher la trace dans le journal du noyau : journalctl -k | grep -i "out of memory".','Repérer la victime et sa consommation (anon-rss dans le message).','Vérifier ce qui tournait à ce moment : souvent une sauvegarde ou un traitement de nuit qui lit beaucoup.','Choisir : limiter la mémoire du traitement de nuit (MemoryMax= dans son service, voir « {@gerer-un-service} »), ajouter de la mémoire ou du swap, ou protéger l’application avec OOMScoreAdjust=-500.']},
{code:sh('$ journalctl -k --since yesterday | grep -i "killed process"   # extrait\nNov 28 03:12:41 srv kernel: Out of memory: Killed process 2810 (java) total-vm:8123452kB, anon-rss:6210384kB, file-rss:0kB, shmem-rss:0kB, UID:998 pgtables:13020kB oom_score_adj:0')},
'Le service était la plus grosse consommatrice de mémoire, donc la première candidate, même si c’est le traitement de nuit qui a provoqué la pénurie.']},
myths:[['Linux mange toute ma mémoire.','Il l’utilise comme cache, et la rend dès qu’un programme en a besoin : regarde la colonne available.'],['Il faut vider le cache régulièrement.','C’est contre-productif : le cache accélère le système et se vide tout seul.'],['Le swap est inutile avec beaucoup de RAM.','Un peu de swap permet d’y ranger des pages inutilisées et de garder plus de cache ; il sert aussi à l’hibernation.']]});
