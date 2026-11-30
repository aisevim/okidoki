const CH=[];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);const m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return '#'+[n>>16,n>>8&255,n&255].map(v=>m(v).toString(16).padStart(2,'0')).join('')};
const N=(id,x,y,w,d,h,c,l,o)=>Object.assign({id,x,y,z:0,w,d,h,c,l,lp:'tag'},o||{});
const sh=t=>({lang:'sh',text:t}),tx=(t,n)=>({lang:'txt',text:t,name:n});
/* PLUS(id,{analogy:[step,text,afterBlock], add:{step:[blocks]}, cas:{h,b}, myths:[[faux,vrai]]}) completes a lesson's detailed course */
const PLUSES=[];const PLUS=(id,o)=>PLUSES.push([id,o]);
/* ANIM(id, step, {t,h,els,frames}, position) adds a step-by-step animation to a section of the detailed course */
const ANIMS=[];const ANIM=(id,n,a,at)=>ANIMS.push([id,n,a,at]);
const LS=[];const L=o=>LS.push(o);

/* ================================================================
   01 · Démarrage
   ================================================================ */

L({id:'du-bouton-au-chargeur',wires:[['cpu','fw'],['fw','ram'],['fw','nv'],['fw','disk'],['disk','esp'],['esp','grub'],['grub','menu'],['sb','esp']],t:'Du bouton au chargeur',sub:'Ce qui se passe entre l’appui sur le bouton et le choix du système.',min:7,lvl:'Débutant',
learn:['Expliquer ce que fait le firmware UEFI à l’allumage','Lire et modifier l’ordre de démarrage avec efibootmgr','Dire où se trouve la partition système EFI et ce qu’elle contient','Expliquer comment Secure Boot vérifie le chargeur'],
refs:[['Linux : boot(7)','https://man7.org/linux/man-pages/man7/boot.7.html'],['UAPI : Boot Loader Specification','https://uapi-group.org/specifications/specs/boot_loader_specification/'],['GNU GRUB : manuel','https://www.gnu.org/software/grub/manual/grub/grub.html'],['UEFI Forum : spécifications','https://uefi.org/specifications']],
read:[
{s:0,h:'Pourquoi une machine éteinte ne sait rien faire',b:[
'Un ordinateur éteint ne garde presque rien en tête. La mémoire vive (RAM), celle où les programmes travaillent, est volatile : elle s’efface dès que le courant est coupé. Le système d’exploitation, lui, est bien rangé sur le disque, mais il y dort sous forme de fichiers.',
'Or le processeur ne sait exécuter que des instructions déjà présentes en mémoire. Et il ne sait pas lire un disque tout seul : lire un disque, c’est déjà un programme, avec ses pilotes. Il faut donc un tout premier programme, rangé ailleurs que sur le disque, et que le processeur trouve sans aide.',
'Ce premier programme, c’est le firmware. Il est enregistré dans une petite puce de mémoire flash soudée sur la carte mère, qui conserve son contenu sans courant. À l’allumage, le processeur est câblé pour aller chercher sa première instruction à une adresse précise, que la carte mère fait pointer vers cette puce.',
{note:'On peut comparer le démarrage à une course de relais : le firmware passe le témoin au chargeur de démarrage, qui le passe au noyau Linux, qui le passe au premier programme du système. Chaque coureur sait seulement trouver le suivant.'},
'Il existe deux familles de firmware. Le BIOS, apparu avec les premiers PC d’IBM en 1981, et UEFI, qui l’a remplacé sur presque toutes les machines vendues aujourd’hui.',
{table:[['','BIOS','UEFI'],['Origine','PC d’IBM, 1981','EFI d’Intel (fin des années 1990), devenu UEFI en 2005'],['Table de partitions','MBR : disques limités à 2 Tio','GPT : disques de très grande taille'],['Ce qu’il lance','le petit programme logé dans le premier secteur du disque (le MBR)','un fichier .efi sur une partition dédiée'],['Démarrage sécurisé','non','oui, avec Secure Boot']]},
'Pour savoir comment ta machine Linux a démarré, il suffit de regarder si le dossier /sys/firmware/efi existe : il n’est créé que lors d’un démarrage UEFI.',
{code:sh('$ [ -d /sys/firmware/efi ] && echo UEFI || echo BIOS\nUEFI')}]},
{s:1,h:'L’autotest de démarrage',b:[
'La première tâche du firmware est de vérifier que la machine est en état de fonctionner : c’est le POST (Power-On Self-Test). Il réveille le processeur, règle et teste la mémoire vive, puis recense ce qui est branché : contrôleurs de disques, ports USB, carte graphique, carte réseau.',
'C’est aussi à ce moment qu’on peut entrer dans les réglages du firmware, en appuyant sur une touche juste après l’allumage. Elle dépend du fabricant : souvent F2, Suppr, F10 ou Échap. On y règle l’ordre de démarrage, l’horloge, Secure Boot ou la virtualisation.',
{note:'Quand le POST détecte une panne grave, il ne peut souvent pas encore afficher de message : il prévient par une série de bips ou par un voyant qui clignote selon un code. La notice de la carte mère donne la signification de chaque code.'},
'Une fois le système démarré, on peut lire depuis Linux quelques informations sur le firmware, que celui-ci publie dans une table standard (SMBIOS).',
{code:sh('$ sudo dmidecode -s bios-vendor\nLENOVO\n$ sudo dmidecode -s bios-version\nN3HET88W (1.88 )')},
{warn:'Mettre à jour le firmware corrige des failles de sécurité et des bugs matériels, mais une coupure de courant pendant la mise à jour peut rendre la carte mère inutilisable. Sur un portable, on branche toujours l’adaptateur secteur avant de commencer.'}]},
{s:2,h:'Les entrées de démarrage',b:[
'Une fois la machine prête, UEFI doit décider quoi démarrer. Il garde pour cela une liste d’entrées de démarrage dans une petite mémoire qui survit à l’extinction, la NVRAM. Chaque entrée porte un numéro (Boot0000, Boot0001…), un nom, et désigne un disque et un fichier précis à lancer.',
'Une variable à part, BootOrder, donne l’ordre dans lequel essayer ces entrées. Le firmware les essaie une à une jusqu’à ce que l’une fonctionne. Sous Linux, la commande efibootmgr les affiche et les modifie.',
{code:sh('$ efibootmgr\nBootCurrent: 0001\nTimeout: 1 seconds\nBootOrder: 0001,0000\nBoot0000* UEFI: USB Flash Drive\nBoot0001* debian')},
{table:[['Ligne','Signification'],['BootCurrent','l’entrée utilisée pour le démarrage en cours'],['BootOrder','l’ordre d’essai des entrées'],['Boot0001*','une entrée ; l’astérisque indique qu’elle est active']]},
'Quelques options utiles : efibootmgr -v affiche le disque et le chemin du fichier de chaque entrée, -o change l’ordre, et -n choisit l’entrée à utiliser uniquement au prochain démarrage, ce qui est pratique pour tester sans rien changer durablement.',
{note:'Si aucune entrée ne fonctionne, UEFI essaie sur chaque disque un chemin de secours standard : \\EFI\\BOOT\\BOOTX64.EFI sur un PC 64 bits. C’est grâce à lui qu’une clé USB d’installation démarre sans entrée enregistrée.'},
{warn:'Supprimer ou désactiver la mauvaise entrée peut empêcher la machine de redémarrer. Avant de modifier ces réglages, garde une clé USB de démarrage sous la main.'}]},
{s:3,h:'La partition système EFI',b:[
'Les fichiers désignés par les entrées de démarrage se trouvent sur une partition à part : la partition système EFI, ou ESP (EFI System Partition). Elle est formatée en FAT32, un format ancien et simple que le firmware sait lire tout seul, sans dépendre du système installé.',
'Elle est petite, de quelques centaines de Mo (Debian 13 recommande 768 Mo), et contient un dossier par système installé. C’est ce qui permet à plusieurs systèmes, par exemple Linux et Windows, de partager le même disque : chacun dépose ses fichiers dans son dossier, et chacun a son entrée de démarrage.',
{tree:'/boot/efi/EFI/\n├── BOOT/\n│   └── BOOTX64.EFI        chemin de secours\n├── debian/\n│   ├── shimx64.efi        premier maillon de Secure Boot\n│   ├── grubx64.efi        le chargeur GRUB\n│   └── grub.cfg           indique où trouver la vraie configuration\n└── Microsoft/\n    └── Boot/bootmgfw.efi  le chargeur de Windows'},
'Une fois Linux démarré, l’ESP est montée dans l’arborescence, généralement sur /boot/efi ou /efi. On peut la repérer avec lsblk : c’est la petite partition de type vfat.',
{code:sh('$ lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT\nNAME          SIZE FSTYPE MOUNTPOINT\nnvme0n1     476.9G\n├─nvme0n1p1   512M vfat   /boot/efi\n└─nvme0n1p2 476.4G ext4   /')},
{note:'Le firmware ne reconnaît pas l’ESP à son nom mais à un identifiant de type inscrit dans la table de partitions GPT. On peut renommer la partition sans conséquence, pas changer son type.'}]},
{s:4,h:'Le chargeur de démarrage',b:[
'Le fichier lancé par le firmware est le chargeur de démarrage (bootloader). Son rôle tient en une phrase : mettre le noyau Linux en mémoire et lui passer la main. Les deux plus répandus sont GRUB, présent sur la plupart des distributions, et systemd-boot, plus simple.',
'Avec GRUB, les étapes sont les suivantes :',
{list:['il lit sa configuration, le fichier grub.cfg ;','il affiche le menu, avec un compte à rebours, et le noyau par défaut en surbrillance ;','il charge en mémoire le noyau (le fichier vmlinuz) et l’initramfs (un petit système de secours, sujet de la leçon suivante) ;','il prépare la ligne de commande du noyau, une série de paramètres comme root= (la partition qui contient le système) ;','il saute au début du noyau : à partir de là, il disparaît.']},
{code:tx('menuentry \'Debian GNU/Linux\' {\n    linux  /vmlinuz-6.12.57+deb13-amd64 root=UUID=3f1c… ro quiet\n    initrd /initrd.img-6.12.57+deb13-amd64\n}','grub.cfg (extrait)')},
'On ne modifie jamais grub.cfg à la main : il est régénéré à chaque mise à jour du noyau. Les réglages se font dans /etc/default/grub, puis on régénère le fichier.',
{code:tx('GRUB_DEFAULT=0\nGRUB_TIMEOUT=5\nGRUB_CMDLINE_LINUX_DEFAULT="quiet"','/etc/default/grub')},
{code:sh('$ sudo update-grub          # Debian, Ubuntu\n$ sudo grub2-mkconfig -o /boot/grub2/grub.cfg   # Fedora, RHEL')},
{note:'Dans le menu de GRUB, la touche e permet de modifier une entrée pour un seul démarrage, par exemple pour ajouter un paramètre au noyau en cas de panne. Rien n’est enregistré : au démarrage suivant, tout redevient comme avant.'},
'systemd-boot fonctionne autrement : il ne lit que l’ESP (et, si elle existe, une partition de démarrage complémentaire dite XBOOTLDR), et ses entrées sont de petits fichiers texte dans /loader/entries/, au format standard de la Boot Loader Specification, ou des images noyau « unifiées » (noyau, initramfs et ligne de commande en un seul fichier) rangées dans /EFI/Linux/. Il détecte aussi tout seul Windows.']},
{s:5,h:'Secure Boot, la chaîne de confiance',b:[
'Un logiciel malveillant qui s’installerait avant le système serait presque invisible : il démarrerait avant l’antivirus et pourrait tout observer. Secure Boot empêche cela. Quand il est activé, le firmware n’exécute un fichier .efi que s’il est signé par une clé qu’il connaît.',
'Les clés présentes dans presque tous les PC sont celles de Microsoft. Pour démarrer Linux sans demander à chaque utilisateur d’installer ses propres clés, les distributions utilisent un intermédiaire, shim :',
{list:['le firmware vérifie shim, signé par Microsoft ;','shim contient le certificat de la distribution et vérifie GRUB, signé par celle-ci ;','GRUB vérifie le noyau, signé lui aussi ;','le noyau vérifie à son tour chaque module qu’il charge.']},
{code:sh('$ mokutil --sb-state\nSecureBoot enabled')},
'Un pilote compilé sur la machine, comme celui d’une carte graphique NVIDIA ou de VirtualBox, n’est pas signé par Debian : avec Secure Boot, le noyau passe en mode « lockdown » et refuse de le charger. La solution est une clé propre à la machine, la MOK (Machine Owner Key). Sur Debian, DKMS la génère et signe les modules avec elle ; il reste à l’enregistrer avec mokutil --import, puis à confirmer au redémarrage dans un écran bleu, le MokManager.',
{warn:'Désactiver Secure Boot fait disparaître l’erreur, mais aussi la protection. Signer ses modules avec une MOK est la solution propre.'}]}],
recap:['À l’allumage, la mémoire est vide : le processeur exécute d’abord le firmware (UEFI ou BIOS), rangé dans une puce de la carte mère.','Le firmware teste le matériel (POST), puis choisit quoi démarrer d’après les entrées de démarrage et leur ordre, gardés en NVRAM.','Les programmes de démarrage sont sur la partition système EFI, en FAT32, avec un dossier par système.','Le chargeur de démarrage (GRUB, systemd-boot) charge le noyau et l’initramfs en mémoire, leur transmet la ligne de commande, puis s’efface.','Avec Secure Boot, chaque maillon vérifie la signature du suivant, du firmware jusqu’aux modules du noyau.'],
nodes:[
N('mb',0,0,6.4,4.6,.3,'slate','carte mère',{lp:'top',pos:'front',kk:'machine',gk:'cartemere'}),
N('cpu',.6,.6,1.5,1.5,.5,'gray','processeur',{z:.3,kk:'cube',gk:'processeur'}),
N('fw',3,.6,1.1,1.1,.6,'violet','firmware UEFI',{z:.3,kk:'cube',gk:'firmware'}),
N('nv',4.7,.6,1,1,.5,'yellow','entrées de démarrage',{z:.3,kk:'doc',gk:'nvram'}),
N('ram',.6,2.8,3.6,1,.45,'teal','mémoire vive',{z:.3,kk:'cube',gk:'ram'}),
N('disk',8.2,.4,1.7,1.7,1.1,'gray','disque',{kk:'disk',gk:'disque'}),
N('esp',8.2,3.2,1.2,1.2,1.2,'yellow','partition EFI',{kk:'doc',gk:'esp'}),
N('grub',11.6,3.6,1.2,1.2,1.2,'blue','GRUB',{kk:'doc:code',gk:'chargeur'}),
N('menu',11.6,.2,1.6,1.2,1.2,'violet','menu de démarrage',{kk:'pc',gk:'chargeur'}),
N('sb',5,3,1,1,1.2,'red','Secure Boot',{z:.3,kk:'shield',gk:'secureboot'})],
steps:[
{k:'pb',t:'Au départ, rien',show:['mb','cpu','ram','fw'],hl:['fw'],
simple:'À l’allumage, la mémoire est vide : le processeur ne sait rien faire, sauf lancer un petit programme gravé sur la carte mère.',
p:'Quand on appuie sur le bouton, la mémoire vive est vide et aucun système n’est chargé. Le processeur ne sait faire qu’une chose : exécuter le code rangé à une adresse fixe, dans une puce de la carte mère. Ce code, c’est le firmware : UEFI sur les machines actuelles, BIOS sur les plus anciennes.',
more:['Le firmware est stocké dans une mémoire flash soudée à la carte mère. Il survit à l’extinction et se met à jour à part du système.','Le BIOS date du début des années 1980. UEFI l’a remplacé progressivement à partir des années 2010 : il gère les grands disques, une interface graphique et le démarrage sécurisé.'],
deep:['Sur x86, le processeur démarre en mode réel 16 bits et exécute sa première instruction à l’adresse physique 0xFFFFFFF0, le « vecteur de reset », que la carte mère fait correspondre à la puce du firmware.','Sur les processeurs récents, du code du fabricant s’exécute même avant le firmware (Intel Boot Guard, AMD PSP) pour vérifier son intégrité.']},
{k:'me',t:'Le firmware prépare la machine',flows:[['fw','cpu','ctl',0],['fw','ram','ctl',0]],
simple:'Le firmware vérifie et réveille les composants : processeur, mémoire, disques, clavier.',
p:'Le firmware commence par l’autotest de démarrage (POST) : il initialise le processeur et la mémoire vive, vérifie qu’elle fonctionne, puis détecte les contrôleurs de disques, l’USB et la carte graphique. C’est pendant cette phase qu’une touche permet d’entrer dans les réglages de la machine.',
more:['Un bip ou un code affiché à ce moment signale souvent une barrette de mémoire mal insérée ou défectueuse.','La mémoire vive doit être « entraînée » (réglage fin des délais de chaque ligne) avant de servir. Le firmware garde le résultat en mémoire flash : après un changement de barrette, il refait cet entraînement, d’où un premier démarrage plus long.'],
deep:['UEFI découpe cette phase en étapes normalisées par la spécification PI : SEC, PEI (initialisation de la mémoire), DXE (chargement des pilotes), puis BDS, qui choisit quoi démarrer.']},
{k:'me',t:'Choisir quoi démarrer',add:['nv'],hl:['nv'],flows:[['fw','nv','data']],
code:sh('$ efibootmgr\nBootCurrent: 0001\nBootOrder: 0001,0000\nBoot0000* UEFI: USB Flash Drive\nBoot0001* debian'),
simple:'Le firmware garde une petite liste de ce qu’il peut démarrer, dans l’ordre de préférence.',
p:'UEFI conserve dans une mémoire non volatile (la NVRAM) une liste d’entrées de démarrage et leur ordre, la variable BootOrder. Chaque entrée désigne un disque et un fichier précis à lancer. Installer un système ajoute une entrée ; le menu de démarrage du firmware permet d’en choisir une autre ponctuellement.',
more:['Sous Linux, efibootmgr lit et modifie ces entrées : changer l’ordre, en ajouter, en supprimer.','Si aucune entrée ne fonctionne, UEFI essaie un chemin de secours standard sur chaque disque : \\EFI\\BOOT\\BOOTX64.EFI sur x86-64. C’est ce qui permet de démarrer une clé USB d’installation.'],
deep:['Les variables EFI sont visibles sous Linux dans /sys/firmware/efi/efivars. Effacer certaines d’entre elles peut empêcher la machine de démarrer, à cause de firmwares défectueux : c’est pourquoi le noyau rend les variables non standard immuables par défaut, pour éviter de les supprimer par accident.']},
{k:'me',t:'La partition système EFI',add:['disk','esp'],hl:['esp'],flows:[['fw','disk','req'],['disk','esp','data']],
code:sh('$ lsblk -o NAME,SIZE,FSTYPE,MOUNTPOINT\nNAME          SIZE FSTYPE MOUNTPOINT\nnvme0n1     476.9G\n├─nvme0n1p1   512M vfat   /boot/efi\n└─nvme0n1p2 476.4G ext4   /'),
simple:'Sur le disque, une petite partition spéciale contient les programmes de démarrage.',
p:'Le fichier désigné par l’entrée de démarrage se trouve sur la partition système EFI (ESP), une petite partition formatée en FAT32. Le firmware sait lire ce format tout seul, sans aide du système. On y trouve un dossier par système installé, avec des programmes au format .efi.',
more:['Une fois Linux démarré, l’ESP est généralement montée sur /boot/efi ou /efi.','Plusieurs systèmes peuvent partager la même ESP : c’est ainsi que cohabitent Linux et Windows sur un même disque.'],
deep:['L’ESP est reconnue grâce à un identifiant de type de partition fixe dans la table GPT (C12A7328-F81F-11D2-BA4B-00A0C93EC93B), pas grâce à son nom.']},
{k:'co',t:'Le chargeur de démarrage',add:['grub','menu'],hl:['grub'],flows:[['esp','grub','data'],['grub','menu','res'],['grub','ram','data']],
code:tx('menuentry \'Debian GNU/Linux\' {\n    linux  /vmlinuz-6.12.57+deb13-amd64 root=UUID=3f1c… ro quiet\n    initrd /initrd.img-6.12.57+deb13-amd64\n}','grub.cfg (extrait)'),
simple:'Le firmware lance le chargeur, qui affiche le menu puis place le noyau Linux en mémoire.',
p:'Le premier programme lancé est le chargeur de démarrage, le plus souvent GRUB ou systemd-boot. Il affiche le menu, lit sa configuration, puis charge en mémoire deux fichiers : le noyau Linux (vmlinuz) et l’initramfs, un petit système de secours. Il transmet au noyau une ligne de paramètres, puis lui passe la main.',
key:'Le chargeur ne fait que charger : une fois le noyau lancé, il disparaît.',
more:['GRUB sait lire de nombreux systèmes de fichiers (ext4, Btrfs, XFS…) : le noyau peut donc rester sur la partition Linux. systemd-boot, plus simple, ne lit que l’ESP.','Le fichier grub.cfg est généré : on modifie /etc/default/grub, puis on lance update-grub (Debian, Ubuntu) ou grub2-mkconfig (Fedora).'],
deep:['Le noyau Linux peut aussi être lancé directement par le firmware, sans chargeur : il contient un « stub EFI » qui en fait un programme .efi. Les images UKI (Unified Kernel Image) rassemblent noyau, initramfs et ligne de commande dans un seul fichier signé.']},
{k:'ca',t:'Secure Boot',add:['sb'],hl:['sb'],flows:[['sb','esp','ctl'],['sb','grub','ctl']],code:null,
simple:'Avec Secure Boot, chaque programme de démarrage doit être signé, sinon il est refusé.',
p:'Quand Secure Boot est activé, le firmware n’exécute que des programmes .efi signés par une clé qu’il connaît. Les distributions passent par shim, un petit programme signé par la clé de Microsoft présente sur presque tous les PC. Shim vérifie ensuite GRUB, signé par la distribution, qui vérifie à son tour le noyau.',
key:'Chaque maillon vérifie la signature du suivant : c’est une chaîne de confiance.',
more:['Le but est d’empêcher un logiciel malveillant de s’installer avant le système, là où un antivirus ne peut plus le voir.','Un module de noyau compilé soi-même (pilote NVIDIA, VirtualBox) doit être signé avec une clé enregistrée par l’utilisateur (MOK), sinon le noyau refuse de le charger.'],
deep:['mokutil --sb-state indique si Secure Boot est actif. Les clés de la machine sont rangées dans les variables PK (clé de la plateforme), KEK, db (autorisées) et dbx (révoquées).']}]});

L({id:'noyau-et-initramfs',wires:[['cmd','kern'],['ird','kern'],['kern','init'],['init','mod'],['mod','disk'],['init','root'],['root','pid1']],t:'Le noyau prend la main',sub:'Du fichier vmlinuz à la vraie partition racine.',min:7,lvl:'Débutant',
learn:['Décrire ce que fait le noyau entre son chargement et le lancement de PID 1','Lire la ligne de commande du noyau dans /proc/cmdline','Expliquer à quoi sert l’initramfs','Expliquer comment le système passe à la vraie racine'],pre:['du-bouton-au-chargeur'],
refs:[['Kernel docs : ramfs, rootfs and initramfs','https://docs.kernel.org/filesystems/ramfs-rootfs-initramfs.html'],['Kernel docs : kernel parameters','https://docs.kernel.org/admin-guide/kernel-parameters.html'],['Linux : bootparam(7)','https://man7.org/linux/man-pages/man7/bootparam.7.html'],['Linux : switch_root(8)','https://man7.org/linux/man-pages/man8/switch_root.8.html']],
read:[
{s:0,h:'Le noyau s’installe en mémoire',b:[
'Le chargeur de démarrage a déposé en mémoire le fichier vmlinuz. Son nom raconte son histoire : « vm » pour la mémoire virtuelle (virtual memory), que les premiers noyaux Unix ne géraient pas tous, et « z » parce qu’il est compressé. Le début du fichier est un petit programme qui décompresse le reste, puis saute dedans.',
'À partir de là, le noyau est seul aux commandes et met en place, dans l’ordre, tout ce dont le système aura besoin :',
{table:[['Ce qu’il prépare','À quoi ça sert'],['La gestion de la mémoire','découper la RAM en pages et la distribuer aux programmes'],['Les interruptions','être prévenu quand un périphérique a quelque chose à signaler'],['Les horloges','mesurer le temps et partager le processeur entre les programmes'],['Les autres cœurs','au démarrage, un seul cœur travaille ; le noyau réveille les autres'],['Les pilotes intégrés','faire fonctionner le matériel dont il a besoin tout de suite']]},
'Chaque étape écrit un message dans le journal du noyau, une zone de mémoire que l’on peut relire une fois le système démarré. Les nombres entre crochets indiquent le temps écoulé depuis le début du démarrage, en secondes.',
{code:sh('$ sudo dmesg | head -3\n[    0.000000] Linux version 6.12.57+deb13-amd64 …\n[    0.000000] Command line: BOOT_IMAGE=/vmlinuz-6.12.57+deb13-amd64 root=UUID=3f1c… ro quiet\n[    0.000000] BIOS-provided physical RAM map:\n$ sudo dmesg | grep "smp: Brought up"\n[    0.214508] smp: Brought up 1 node, 8 CPUs')},
{note:'journalctl -k affiche le même journal, et journalctl -k -b -1 celui du démarrage précédent : très utile quand une machine a planté et redémarré.'}]},
{s:1,h:'La ligne de commande du noyau',b:[
'Le noyau reçoit du chargeur une ligne de paramètres, comme un programme reçoit ses options. Elle permet de changer son comportement sans le recompiler. Elle est visible à tout moment dans /proc/cmdline.',
{table:[['Paramètre','Effet'],['root=UUID=…','la partition qui contient le système'],['ro','monter cette partition d’abord en lecture seule, le temps de la vérifier'],['quiet','n’afficher que les messages importants'],['splash','afficher une image de démarrage à la place du texte (lu par Plymouth, pas par le noyau)'],['systemd.unit=rescue.target','démarrer en mode de secours, avec un minimum de services'],['nomodeset','les pilotes graphiques ne changent pas le mode d’affichage : on garde celui préparé par le firmware, utile en cas d’écran noir'],['init=/bin/bash','lancer un shell à la place du système d’initialisation']]},
'Pour un seul démarrage, on modifie la ligne depuis le menu de GRUB avec la touche e. Pour un changement durable, on l’ajoute à GRUB_CMDLINE_LINUX_DEFAULT dans /etc/default/grub, puis on régénère la configuration avec update-grub.',
{warn:'Certains paramètres désactivent des protections, par exemple mitigations=off, qui retire les parades contre les failles du processeur pour gagner un peu de performance. À n’utiliser qu’en connaissance de cause.'}]},
{s:2,h:'Le problème de la poule et de l’œuf',b:[
'Le noyau doit maintenant monter la partition racine, celle qui contient le système installé. Mais pour lire un disque, il faut un pilote. Et sur les distributions, la plupart des pilotes ne sont pas dans le fichier du noyau : ce sont des modules, des morceaux de noyau chargés à la demande.',
'Pourquoi ce choix ? Un même noyau doit démarrer sur des milliers de machines différentes. Intégrer tous les pilotes le rendrait énorme ; les livrer en modules permet de ne charger que ceux dont la machine a besoin.',
{code:sh('$ lsmod | head -3\nModule                  Size  Used by\nnvme                   61440  3\nnvme_core             217088  4 nvme\n$ ls /lib/modules/$(uname -r)/kernel/   # extrait\narch  crypto  drivers  fs  lib  mm  net  sound  virt')},
'Le problème, c’est que ces modules sont rangés dans /lib/modules… sur la partition racine elle-même. Si le disque est chiffré, ou réparti sur plusieurs disques avec LVM ou RAID, la situation est encore plus délicate : il faut des outils pour le déverrouiller ou l’assembler avant même de pouvoir le lire.',
{note:'modinfo nvme affiche la description d’un module, sa licence et ses paramètres. lsmod liste ceux qui sont chargés, avec le nombre d’utilisateurs de chacun.'}]},
{s:3,h:'L’initramfs, un mini-système en mémoire',b:[
'La solution : le chargeur de démarrage a placé en mémoire, à côté du noyau, une archive appelée initramfs. Le noyau la déballe dans un système de fichiers temporaire, entièrement en RAM, puis lance le programme /init qu’elle contient. C’est un petit système complet, réduit au strict nécessaire pour atteindre le vrai.',
{list:['les modules des contrôleurs de disques et des systèmes de fichiers ;','les outils de déchiffrement (cryptsetup) et d’assemblage (LVM, RAID) ;','un gestionnaire de périphériques (udev) pour détecter le matériel ;','un script ou un programme /init qui orchestre le tout ;','un shell de secours si quelque chose échoue.']},
'L’initramfs n’est pas écrite à la main : un outil la génère à chaque installation de noyau, en y mettant ce que la machine utilise. Il faut la régénérer si l’on change quelque chose qu’elle doit connaître, par exemple la configuration du chiffrement.',
{table:[['Distribution','Outil','Régénérer'],['Debian, Ubuntu','initramfs-tools','sudo update-initramfs -u'],['Fedora, RHEL','dracut','sudo dracut -f'],['Arch Linux','mkinitcpio','sudo mkinitcpio -P']]},
{note:'Le nom initrd (initial RAM disk) désigne l’ancienne version du mécanisme, qui utilisait une image de disque. L’initramfs, apparue avec le noyau 2.6, est une simple archive. Le fichier s’appelle encore souvent initrd.img par habitude.'}]},
{s:4,h:'Trouver et monter la vraie racine',b:[
'Le programme /init suit toujours le même plan : charger les modules utiles, attendre que les disques apparaissent, puis préparer la partition indiquée par root=.',
'Désigner la partition par son UUID, un identifiant unique écrit dans le système de fichiers, plutôt que par un nom comme /dev/sda2, est une précaution importante : l’ordre dans lequel les disques sont détectés peut changer d’un démarrage à l’autre, pas l’UUID.',
{code:sh('$ sudo blkid /dev/nvme0n1p2\n/dev/nvme0n1p2: UUID="3f1c…" TYPE="ext4"')},
'Si le disque est chiffré, c’est à ce moment que la phrase de passe est demandée. Si le système est réparti avec LVM, les volumes sont activés. Puis la partition est montée, en lecture seule à cause du paramètre ro.',
{warn:'Quand la racine reste introuvable, l’initramfs s’arrête sur un shell de secours, avec une invite (initramfs) ou dracut:/#. Les premiers réflexes : cat /proc/cmdline pour vérifier root=, et ls /dev/disk/by-uuid pour voir les UUID réellement présents.'}]},
{s:5,h:'Changer de racine',b:[
'Il reste à passer du mini-système au vrai. C’est le rôle de switch_root (avec dracut et systemd), ou de son équivalent run-init (avec initramfs-tools, sur Debian et Ubuntu). Le tout enchaîne quatre opérations ; avec initramfs-tools, c’est le script /init qui fait la première avant d’appeler run-init :',
{list:['déplacer vers la nouvelle racine les systèmes de fichiers spéciaux déjà montés (/dev, /proc, /sys, /run) ;','supprimer le contenu de l’initramfs, pour rendre la mémoire qu’il occupait ;','faire de la partition du disque la nouvelle racine / ;','exécuter /sbin/init à la place du programme en cours.']},
'Ce dernier point est subtil : switch_root ne crée pas de nouveau processus, il remplace le programme du processus actuel grâce à l’appel système execve. Le processus garde donc son numéro, 1. Le système d’initialisation du vrai système, le plus souvent systemd, devient ainsi le PID 1.',
{code:sh('$ findmnt /   # extrait\nTARGET SOURCE         FSTYPE OPTIONS\n/      /dev/nvme0n1p2 ext4   rw,relatime')},
'Au passage, systemd vérifie le système de fichiers si nécessaire, puis remonte la racine en lecture-écriture (rw) et monte les autres partitions listées dans /etc/fstab.',
{note:'Les conteneurs utilisent une opération proche, pivot_root, pour donner à chaque conteneur sa propre racine. C’est l’un des mécanismes de la leçon « {@isolation-des-processus} ».'}]}],
recap:['vmlinuz est le noyau compressé : il se décompresse, puis initialise la mémoire, les interruptions, les horloges, les cœurs et ses pilotes intégrés.','Le chargeur lui transmet une ligne de paramètres, visible dans /proc/cmdline, dont root= qui désigne la partition du système.','Les pilotes sont souvent des modules rangés sur le disque même que le noyau doit lire : c’est le problème de la poule et de l’œuf.','L’initramfs est un mini-système en mémoire qui charge les modules, déverrouille et assemble les disques, puis monte la racine.','switch_root fait de la partition la nouvelle racine et exécute /sbin/init, qui devient le PID 1.'],
nodes:[
N('ram',0,0,7.4,4.8,.3,'slate','mémoire vive',{lp:'top',pos:'front',kk:'machine',gk:'ram'}),
N('kern',.5,.5,6.4,1.4,.35,'blue','noyau Linux',{z:.3,kk:'plat',gk:'noyau'}),
N('cmd',.6,2.6,1.1,1.1,1.1,'yellow','ligne de commande',{z:.3,kk:'doc',gk:'cmdline'}),
N('ird',2.6,2.5,2.2,1.8,.9,'teal','initramfs',{z:.3,kk:'cube',gk:'initramfs'}),
N('init',5.4,2.7,1.1,1.1,1.1,'orange','/init',{z:.3,kk:'gear',gk:'processus'}),
N('disk',10,.4,1.8,1.8,1.2,'gray','disque',{kk:'disk',gk:'disque'}),
N('mod',10,3.2,1.2,1.2,1.2,'yellow','pilotes',{kk:'doc:code',gk:'module'}),
N('root',14,-.6,1.6,1.6,1.1,'green','racine /',{kk:'cube',gk:'racine'}),
N('pid1',14.6,2.6,1.2,1.2,1.2,'orange','PID 1',{kk:'gear',gk:'pid1'})],
steps:[
{k:'co',t:'Le noyau s’installe',show:['ram','kern'],hl:['kern'],
code:sh('$ uname -r\n6.12.57+deb13-amd64\n$ du -h /boot/vmlinuz-6.12.57+deb13-amd64\n10M\t/boot/vmlinuz-6.12.57+deb13-amd64'),
simple:'Le noyau se décompresse puis met en route le processeur, la mémoire et les pilotes qu’il contient.',
p:'Le fichier vmlinuz est une image compressée du noyau. Une fois lancée, elle se décompresse en mémoire, puis le noyau prend le contrôle : il active la gestion de la mémoire, les interruptions, l’horloge, démarre les autres cœurs du processeur et initialise les pilotes intégrés. Ses messages s’affichent dans le journal du noyau.',
more:['Le « z » de vmlinuz rappelle que l’image est compressée.','Les messages de démarrage du noyau se relisent avec dmesg ou journalctl -k.'],
deep:['Le point d’entrée commun à toutes les architectures est la fonction start_kernel(), dans init/main.c. À la fin de l’initialisation, le noyau crée le processus 1 et le thread kthreadd (PID 2), parent de tous les threads du noyau.']},
{k:'me',t:'Lire la ligne de commande',add:['cmd'],hl:['cmd'],flows:[['cmd','kern','data']],
code:sh('$ cat /proc/cmdline\nBOOT_IMAGE=/vmlinuz-6.12.57+deb13-amd64 root=UUID=3f1c… ro quiet'),
simple:'Le chargeur a transmis quelques réglages au noyau, comme l’emplacement du disque principal.',
p:'Le chargeur transmet au noyau une ligne de paramètres. root= indique la partition qui deviendra la racine du système, ro demande de la monter d’abord en lecture seule, quiet réduit les messages affichés. On la retrouve dans /proc/cmdline.',
more:['On peut modifier ces paramètres pour un seul démarrage depuis le menu de GRUB (touche e), par exemple pour démarrer en mode de secours.','Les paramètres que le noyau ne reconnaît pas sont transmis au premier processus, ce qui permet à systemd de recevoir ses propres options.'],
deep:['init= remplace le programme lancé comme PID 1 : init=/bin/bash donne un shell root sans mot de passe, ce qui explique pourquoi l’accès physique à une machine non chiffrée équivaut à un accès complet.']},
{k:'pb',t:'Le problème de la poule et de l’œuf',add:['disk','mod'],bad:['disk'],flows:[['kern','disk','bad']],code:null,
simple:'Pour lire le disque, le noyau a parfois besoin de pilotes… qui sont rangés sur ce même disque.',
p:'Le noyau doit maintenant monter la partition racine. Mais il lui faut peut-être pour cela des pilotes qu’il ne contient pas : contrôleur de disque, RAID, LVM, chiffrement. Ces pilotes existent sous forme de modules, rangés… sur la partition qu’il cherche justement à lire.',
more:['Les distributions compilent le noyau avec peu de pilotes intégrés et beaucoup de modules, pour qu’un même noyau fonctionne sur des machines très différentes.','Les modules se trouvent dans /lib/modules/<version du noyau>/.'],
deep:['Un noyau compilé sur mesure, avec tous les pilotes nécessaires intégrés, peut se passer d’initramfs : c’est courant dans l’embarqué.']},
{k:'co',t:'L’initramfs, un mini-système en mémoire',add:['ird','init'],rm:['mod'],hl:['ird'],flows:[['ird','kern','data'],['kern','init','ctl']],
code:sh('$ lsinitramfs /boot/initrd.img-6.12.57+deb13-amd64 | head -4\n.\nbin\nconf\nconf/arch.conf'),
simple:'Le chargeur a aussi placé en mémoire un petit système de secours, qui contient juste ce qu’il faut pour atteindre le disque.',
p:'L’initramfs est une archive chargée en mémoire avec le noyau. Le noyau la déballe dans un système de fichiers temporaire en mémoire, puis lance le programme /init qu’elle contient. Ce mini-système embarque les modules et les outils nécessaires pour trouver et ouvrir la vraie partition racine.',
more:['L’initramfs est générée à chaque installation de noyau par dracut (Fedora, RHEL), initramfs-tools (Debian, Ubuntu) ou mkinitcpio (Arch).','C’est elle qui demande la phrase de passe quand le disque est chiffré.'],
deep:['Techniquement, c’est une archive cpio, souvent compressée, éventuellement précédée d’une archive non compressée contenant les mises à jour du microcode du processeur.']},
{k:'me',t:'Trouver et monter la vraie racine',add:['mod'],hl:['init'],flows:[['init','mod','req'],['mod','disk','ctl'],['init','disk','req']],
simple:'Le petit programme charge les pilotes, déverrouille le disque si besoin, puis monte la partition principale.',
p:'/init charge les modules nécessaires, attend que le disque apparaisse, demande la phrase de passe s’il est chiffré, assemble les volumes LVM ou RAID, puis monte la partition indiquée par root=. À ce stade, elle est montée en lecture seule.',
more:['Si la racine reste introuvable, l’initramfs abandonne et ouvre un shell de secours : c’est le fameux prompt (initramfs) ou dracut:/#.','Désigner la racine par son UUID plutôt que par /dev/sda2 évite les surprises quand l’ordre des disques change.']},
{k:'me',t:'Changer de racine',add:['root','pid1'],rm:['mod'],ghost:['ird','init'],hl:['root','pid1'],flows:[['init','root','ctl'],['root','pid1','ctl']],
code:sh('$ findmnt /   # extrait\nTARGET SOURCE         FSTYPE OPTIONS\n/      /dev/nvme0n1p2 ext4   rw,relatime'),
simple:'Le mini-système cède la place au vrai système, puis lance le premier programme : le PID 1.',
p:'Dernière étape : switch_root vide l’initramfs pour libérer la mémoire, fait de la partition du disque la nouvelle racine /, puis exécute à sa place le programme d’initialisation du vrai système, /sbin/init. Comme il remplace /init sans créer de nouveau processus, il garde le numéro 1.',
key:'Le noyau est prêt et la racine est montée : la suite se passe en espace utilisateur, sous la direction du PID 1.',
more:['Sur la plupart des distributions, /sbin/init est un lien vers systemd.','La racine est ensuite remontée en lecture-écriture, après une vérification éventuelle du système de fichiers.'],
deep:['switch_root s’appuie sur l’appel système execve : le programme est remplacé mais le processus, son numéro et ses fichiers ouverts restent les mêmes.']}]});

L({id:'pid1-et-systemd',wires:[['kern','pid1'],['pid1','tgt'],['tgt','s1'],['tgt','s2'],['tgt','s3'],['tgt','gty'],['gty','scr']],t:'PID 1 et la fin du démarrage',sub:'Le premier processus, et comment il lance tout le reste.',min:7,lvl:'Débutant',
learn:['Expliquer pourquoi le PID 1 a un rôle à part','Distinguer une unité d’une cible systemd','Expliquer comment systemd démarre les services en parallèle','Mesurer la durée du démarrage avec systemd-analyze','Décrire ce qui se passe à l’arrêt de la machine'],pre:['noyau-et-initramfs'],
refs:[['systemd : bootup(7)','https://man7.org/linux/man-pages/man7/bootup.7.html'],['systemd : systemd-poweroff.service(8)','https://man7.org/linux/man-pages/man8/systemd-halt.service.8.html'],['systemd : systemd(1)','https://man7.org/linux/man-pages/man1/systemd.1.html'],['systemd : systemd.special(7)','https://man7.org/linux/man-pages/man7/systemd.special.7.html'],['systemd : systemd-analyze(1)','https://man7.org/linux/man-pages/man1/systemd-analyze.1.html']],
read:[
{s:0,h:'Le premier processus',b:[
'Une fois la racine montée, le noyau n’a plus qu’un programme à lancer lui-même : le système d’initialisation. Il reçoit le numéro de processus 1, et c’est lui qui lancera, directement ou non, tous les autres. Sur une machine Linux, chaque processus a un parent, et en remontant la chaîne des parents, on arrive toujours au PID 1.',
{code:sh('$ pstree -p | head -5\nsystemd(1)─┬─NetworkManager(612)─┬─{NetworkManager}(640)\n           │                    └─{NetworkManager}(641)\n           ├─sshd(705)\n           ├─systemd-journal(298)\n           └─systemd(1150)───(sd-pam)(1152)')},
'Ce rôle a été tenu par plusieurs programmes au fil du temps :',
{table:[['Système','Utilisé par','Principe'],['sysvinit','les distributions jusqu’aux années 2010, Devuan','des scripts shell lancés les uns après les autres'],['Upstart','Ubuntu (2006-2015)','des tâches déclenchées par des évènements'],['systemd','Debian, Ubuntu, Fedora, RHEL, Arch…','des unités décrites par leurs dépendances, lancées en parallèle'],['OpenRC','Alpine, Gentoo','des scripts avec dépendances, sans démon central'],['runit','Void Linux','une supervision minimale des services']]},
'systemd, créé en 2010 par Lennart Poettering et Kay Sievers, est aujourd’hui le plus répandu. Il ne se limite pas au démarrage : il surveille les services, gère les journaux (journald), les sessions utilisateur (logind), les tâches planifiées (timers) et une partie du réseau.']},
{s:1,h:'Un rôle à part : orphelins et zombies',b:[
'Quand un processus se termine, il ne disparaît pas tout de suite. Le noyau garde son code de sortie (0 si tout s’est bien passé, une autre valeur sinon) jusqu’à ce que son parent vienne le lire avec l’appel système wait. Entre les deux, le processus est un zombie : il n’utilise plus ni mémoire ni processeur, mais occupe encore une entrée dans la table des processus.',
'Et si le parent meurt avant l’enfant ? L’enfant devient orphelin, et le noyau le rattache au PID 1. Celui-ci a pour mission de lire le code de sortie de tous ses enfants adoptifs quand ils se terminent, pour que les zombies ne s’accumulent pas.',
{code:sh('$ ps -eo pid,ppid,stat,comm | awk \'$3 ~ /Z/\'\n   4180    4170 Z    rapport <defunct>')},
{note:'Dans un conteneur, le PID 1 est souvent l’application elle-même, qui ne sait pas forcément jouer ce rôle. Des zombies peuvent alors s’accumuler. docker run --init ajoute un mini système d’initialisation (tini) qui s’en charge.'},
'Le PID 1 a une autre particularité : il ne doit jamais s’arrêter. S’il se termine ou plante, le noyau n’a plus de point de départ pour le reste du système et s’arrête immédiatement avec le message « Attempted to kill init! » : c’est un kernel panic.']},
{s:2,h:'Unités et cibles',b:[
'systemd ne raisonne pas en scripts mais en unités : de petits fichiers de configuration qui décrivent chacun une chose à gérer. Le suffixe du nom indique le type d’unité.',
{table:[['Type','Décrit','Exemple'],['.service','un programme à lancer et surveiller','ssh.service'],['.socket','une prise réseau ouverte à l’avance','ssh.socket'],['.timer','une exécution planifiée','apt-daily.timer'],['.mount','un point de montage','home.mount'],['.target','un regroupement, un jalon','multi-user.target']]},
'Les unités livrées par les paquets se trouvent dans /usr/lib/systemd/system. Celles de l’administrateur, dans /etc/systemd/system, sont prioritaires : c’est là qu’on fait ses modifications, sans toucher aux fichiers du paquet.',
{code:sh('$ systemctl status ssh\n● ssh.service - OpenBSD Secure Shell server\n     Loaded: loaded (/usr/lib/systemd/system/ssh.service; enabled; preset: enabled)\n     Active: active (running) since Sat 2026-11-28 09:12:04 CET\n$ sudo systemctl edit ssh')},
'systemctl edit ouvre un fichier de surcharge (override.conf) dans lequel on ne met que les lignes à changer. systemd le combine avec l’unité d’origine, ce qui survit aux mises à jour.',
'Une cible regroupe d’autres unités. Au démarrage, systemd vise default.target, qui pointe en général vers multi-user.target (un serveur, sans interface graphique) ou graphical.target (un poste de travail). rescue.target et emergency.target sont des modes de secours, avec de moins en moins de services.',
{code:sh('$ systemctl get-default\ngraphical.target\n$ sudo systemctl set-default multi-user.target')}]},
{s:3,h:'Démarrer en parallèle',b:[
'L’ancien système sysvinit lançait les services un par un, dans un ordre fixe. systemd lance en même temps tout ce qui peut l’être, en s’appuyant sur ce que chaque unité déclare. Deux notions sont à bien distinguer :',
{table:[['Directive','Question à laquelle elle répond','Exemple'],['Wants=','quoi démarrer aussi ?','démarrer aussi le réseau'],['Requires=','quoi démarrer aussi, en étant arrêté avec lui ?','si l’on arrête la base de données, l’application s’arrête aussi'],['After=','attendre qui avant de démarrer ?','attendre que le réseau soit lancé'],['Before=','qui doit attendre ce service ?','le service doit précéder la connexion']]},
{warn:'Wants= sans After= démarre les deux services en même temps, dans n’importe quel ordre. Pour qu’un service attende l’autre, il faut les deux directives.'},
'La section [Install] dit à quelle cible rattacher le service. systemctl enable crée alors un lien dans le dossier de la cible, ce qui le fera démarrer automatiquement ; --now le démarre en plus tout de suite.',
{code:sh('$ sudo systemctl enable --now ssh   # extrait\nCreated symlink \'/etc/systemd/system/multi-user.target.wants/ssh.service\' → \'/usr/lib/systemd/system/ssh.service\'.')},
{note:'Avec l’activation par socket, systemd ouvre lui-même la prise réseau d’un service et ne lance le programme qu’à la première connexion. Les services qui en dépendent peuvent démarrer sans attendre : les demandes patientent dans la prise.'}]},
{s:4,h:'Jusqu’à l’écran de connexion',b:[
'Quand multi-user.target est atteinte, la machine est prête à accueillir des utilisateurs. Sur une console texte, la suite est une petite chaîne de programmes, chacun remplaçant le précédent :',
{list:['getty (agetty) ouvre le terminal et affiche l’invite de connexion ;','login vérifie le mot de passe, via les modules d’authentification PAM ;','login lance le shell indiqué pour cet utilisateur dans /etc/passwd, souvent bash.']},
'Sur un poste de travail, graphical.target ajoute un gestionnaire d’affichage, comme GDM (GNOME) ou SDDM (KDE), qui joue le même rôle avec une interface graphique.',
'Une fois connecté, systemd-logind enregistre ta session, et systemd démarre une instance qui t’est propre (systemd --user). Elle gère tes services personnels, par exemple le son ou la synchronisation de fichiers.',
{code:sh('$ who\nalice    tty2         2026-11-28 09:12\n$ systemctl --user list-units --type=service | head -3')},
{note:'Sur une machine sans écran, les consoles virtuelles restent disponibles : Ctrl+Alt+F2 à F6 ouvrent chacune une invite de connexion, gérée par son propre service getty@ttyN.'}]},
{s:5,h:'Mesurer et diagnostiquer le démarrage',b:[
'systemd chronomètre chaque étape du démarrage. systemd-analyze en donne le bilan, depuis le firmware jusqu’à la fin des services : on retrouve toutes les étapes de ce chapitre.',
{code:sh('$ systemd-analyze\nStartup finished in 4.512s (firmware) + 2.103s (loader) + 1.874s (kernel) + 3.291s (initrd) + 6.020s (userspace) = 17.800s\ngraphical.target reached after 5.981s in userspace.')},
'systemd-analyze blame classe les unités par durée de démarrage. Mais un service long n’est pas forcément coupable : s’il démarre en parallèle, il ne retarde rien. La commande critical-chain montre la chaîne qui a réellement retardé la cible. Le nombre après @ est le moment où l’unité a démarré, celui après + le temps qu’elle a pris.',
{code:sh('$ systemd-analyze critical-chain\ngraphical.target @5.981s\n└─multi-user.target @5.980s\n  └─NetworkManager-wait-online.service @3.770s +2.204s\n    └─NetworkManager.service @3.512s +250ms')},
'Pour comprendre une panne, le journal est l’outil principal. journalctl -b affiche les messages du démarrage en cours, -b -1 ceux du précédent, -p err seulement les erreurs, et -u ssh ceux d’une seule unité.',
{warn:'Désactiver un service parce qu’il apparaît dans blame peut casser autre chose. NetworkManager-wait-online, par exemple, existe pour que les services qui ont besoin du réseau ne démarrent pas trop tôt.'}]},
{s:6,h:'L’arrêt de la machine',b:[
'Éteindre proprement, c’est dérouler le démarrage à l’envers. Les commandes d’arrêt ne font que transmettre une demande à systemd :',
{table:[['Commande','Effet'],['systemctl poweroff','éteindre'],['systemctl reboot','redémarrer'],['systemctl halt','arrêter le système sans couper l’alimentation'],['shutdown +10 "maintenance"','éteindre dans 10 minutes, en prévenant les utilisateurs connectés'],['shutdown -c','annuler un arrêt programmé']]},
'Les anciennes commandes poweroff, reboot et shutdown existent toujours : sur un système avec systemd, ce sont des raccourcis vers systemctl. Voici ce qui se passe ensuite :',
{steps:['systemd vise la cible poweroff.target, qui entraîne shutdown.target. Toutes les unités normales sont en conflit avec cette cible : elles doivent s’arrêter.','Il arrête les unités dans l’ordre inverse de leurs dépendances : une unité démarrée après une autre (After=) est arrêtée avant elle.','Pour chaque service, systemd exécute d’abord la commande ExecStop= s’il en a une, puis envoie SIGTERM aux processus restants. Après TimeoutStopSec (90 secondes par défaut), ceux qui tournent encore reçoivent SIGKILL.','Les systèmes de fichiers sont démontés, ou remontés en lecture seule pour la racine. Les volumes LVM et chiffrés sont fermés.','systemd passe la main à un dernier programme, systemd-shutdown, qui tue les processus restants, vide les écritures en attente (sync) et démonte ce qui peut encore l’être.','Enfin, l’appel système reboot demande au noyau d’éteindre la machine. Le noyau prévient les pilotes, puis demande au firmware (ACPI sur un PC) de couper l’alimentation.']},
'La synchronisation des écritures est l’étape qui protège tes données. Le noyau garde en mémoire des écritures qui n’ont pas encore atteint le disque, dans le cache de pages, expliqué au chapitre Mémoire. Couper le courant avant cette étape, c’est perdre ces écritures.',
{warn:'« A stop job is running for … (1min 30s) » signale un service qui n’a pas réagi à SIGTERM. Attendre est plus sûr que couper le courant. Pour corriger durablement, le journal du démarrage précédent (journalctl -b -1 -u nom) montre ce que faisait ce service à l’arrêt.'},
{note:'Si la machine ne répond plus du tout, les combinaisons « SysRq » du noyau (Alt+SysRq puis S, U, B) synchronisent les disques, remontent tout en lecture seule et redémarrent, sans passer par systemd. Elles doivent être autorisées par le réglage kernel.sysrq.'}]}],
recap:['Le PID 1 est le premier processus de l’espace utilisateur ; tous les autres en descendent. C’est systemd sur la plupart des distributions.','Il adopte les orphelins et lit leur code de sortie pour éviter les zombies ; s’il s’arrête, le noyau s’arrête avec lui.','systemd gère des unités (services, sockets, timers, montages) et vise une cible, default.target.','Wants= et Requires= disent quoi démarrer, After= et Before= dans quel ordre ; systemd lance en parallèle tout ce qui peut l’être.','systemd-analyze mesure le démarrage, et journalctl -b permet d’en lire le journal.','À l’arrêt, systemd arrête les unités dans l’ordre inverse, envoie SIGTERM puis SIGKILL, démonte les systèmes de fichiers, puis l’appel reboot éteint la machine.'],
nodes:[
N('kern',0,0,5.6,1.4,.35,'blue','noyau',{kk:'plat',gk:'noyau'}),
N('pid1',2.2,3.4,1.5,1.5,1.4,'orange','systemd',{kk:'gear',gk:'systemd',s:'PID 1'}),
N('orph',-.6,4.4,1,1,1,'gray','orphelin',{kk:'gear',gk:'processus'}),
N('tgt',6.2,3.8,1.3,1.3,1.3,'yellow','multi-user.target',{kk:'doc',gk:'cible'}),
N('s1',9.6,.4,1.1,1.1,1.1,'teal','journald',{kk:'gear',gk:'service'}),
N('s2',9.6,2.4,1.1,1.1,1.1,'teal','réseau',{kk:'gear',gk:'service'}),
N('s3',9.6,4.4,1.1,1.1,1.1,'teal','sshd',{kk:'gear',gk:'service'}),
N('gty',12.8,1.6,1.1,1.1,1.1,'violet','getty',{kk:'gear',gk:'getty'}),
N('scr',13,4.6,1.6,1.2,1.2,'violet','écran de connexion',{kk:'pc',gk:'getty'}),
N('you',15.8,4.8,1,1,1.3,'orange','toi',{kk:'person',gk:'utilisateur'})],
steps:[
{k:'co',t:'Le premier processus',show:['kern','pid1'],hl:['pid1'],flows:[['kern','pid1','ctl']],
code:sh('$ ps -p 1 -o pid,comm\n    PID COMMAND\n      1 systemd'),
simple:'Le premier programme lancé reçoit le numéro 1 : tous les autres descendent de lui.',
p:'Le premier processus de l’espace utilisateur porte le numéro 1 (PID 1). Tous les autres processus en descendent, directement ou non. Sur la plupart des distributions actuelles, c’est systemd ; d’autres utilisent OpenRC, runit ou sysvinit.',
more:['pstree -p affiche l’arbre des processus, avec systemd à la racine.','Dans un conteneur, le PID 1 est souvent l’application elle-même, ce qui a des conséquences sur la gestion des signaux.'],
deep:['Le PID 0 existe aussi, côté noyau : c’est la tâche « idle » (swapper), qui tourne quand un cœur n’a rien d’autre à faire. Le PID 2, kthreadd, est le parent des threads du noyau.']},
{k:'no',t:'Un rôle à part',add:['orph'],flows:[['orph','pid1','ctl']],code:null,
simple:'Le PID 1 récupère les processus dont le parent a disparu, et il ne doit jamais s’arrêter.',
p:'Quand un processus perd son parent, il est rattaché au PID 1, qui l’« adopte » et récupère son état de fin quand il se termine. Sans cela, les processus terminés resteraient en zombies. Le PID 1 ne doit jamais s’arrêter : s’il disparaît, le noyau s’arrête net avec un « kernel panic ».',
more:['Un zombie est un processus terminé dont le parent n’a pas encore lu le code de sortie. Il n’occupe presque plus rien, mais garde son numéro.','Le PID 1 ignore aussi les signaux pour lesquels il n’a pas prévu de traitement : un simple kill -9 1 ne l’arrête pas.'],
deep:['Un processus peut se déclarer « subreaper » (prctl PR_SET_CHILD_SUBREAPER) pour adopter lui-même les orphelins de sa descendance : systemd l’utilise pour les sessions utilisateur.']},
{k:'co',t:'Unités et cibles',rm:['orph'],add:['tgt'],hl:['tgt'],flows:[['pid1','tgt','req']],
code:sh('$ systemctl get-default\ngraphical.target\n$ systemctl list-units --type=target | head -3'),
simple:'systemd lit des fichiers de configuration qui décrivent chaque chose à démarrer, et vise un objectif final.',
p:'systemd décrit tout ce qu’il gère sous forme d’unités : un service (.service), un point de montage (.mount), une prise réseau (.socket), une tâche planifiée (.timer). Une cible (.target) est un regroupement qui sert de jalon. Au démarrage, systemd vise default.target, en général multi-user.target sur un serveur et graphical.target sur un poste de travail.',
more:['Les unités livrées par les paquets sont dans /usr/lib/systemd/system ; celles de l’administrateur, prioritaires, dans /etc/systemd/system.','systemctl cat sshd affiche le fichier d’une unité, avec ses éventuelles surcharges.'],
deep:['Les cibles remplacent les « niveaux d’exécution » de sysvinit. Jusqu’à systemd 257, celui de Debian 13, runlevel3.target est un alias de multi-user.target et runlevel5.target de graphical.target ; systemd 258 a supprimé ces alias.']},
{k:'me',t:'Démarrer en parallèle',add:['s1','s2','s3'],hl:['s1','s2','s3'],flows:[['tgt','s1','ctl',0],['tgt','s2','ctl',0],['tgt','s3','ctl',1]],
code:tx('[Unit]\nDescription=OpenBSD Secure Shell server\nAfter=network.target\n\n[Service]\nExecStart=/usr/sbin/sshd -D\n\n[Install]\nWantedBy=multi-user.target','ssh.service (simplifié)'),
simple:'Chaque service dit de quoi il a besoin ; systemd lance en même temps tout ce qui peut l’être.',
p:'Chaque unité déclare ses dépendances (Wants=, Requires=) et son ordre (After=, Before=). systemd en déduit un plan et lance simultanément tout ce qui ne dépend de rien d’autre. Ici, journald et le réseau démarrent ensemble ; sshd attend que le réseau soit prêt.',
key:'Dépendance et ordre sont deux choses distinctes : Wants= dit « démarre-le aussi », After= dit « attends qu’il soit lancé ».',
more:['systemctl enable crée le lien qui rattache le service à sa cible (WantedBy=) : il démarrera au prochain démarrage.','systemctl list-dependencies multi-user.target affiche tout ce que la cible entraîne.'],
deep:['Avec l’activation par socket, systemd ouvre lui-même la prise réseau et ne lance le service qu’à la première connexion : les dépendances se résolvent alors sans attente.']},
{k:'me',t:'Jusqu’à l’écran de connexion',add:['gty','scr','you'],hl:['gty'],flows:[['tgt','gty','ctl',0],['gty','scr','res',1],['you','scr','req',2]],code:null,
simple:'En bout de chaîne, un programme affiche l’invite de connexion et attend ton identifiant.',
p:'Quand la cible est atteinte, la machine est prête. Sur une console texte, getty affiche l’invite de connexion, puis passe la main à login, qui vérifie le mot de passe et lance ton shell. Sur un poste graphique, c’est un gestionnaire d’affichage (GDM, SDDM) qui joue ce rôle.',
more:['Les consoles virtuelles s’ouvrent avec Ctrl+Alt+F2 à F6 : chacune a son propre getty.','Après la connexion, systemd démarre aussi une instance dédiée à l’utilisateur (systemd --user), qui gère ses propres services.']},
{k:'ca',t:'Mesurer le démarrage',rm:['you'],hl:['pid1'],
code:sh('$ systemd-analyze\nStartup finished in 4.512s (firmware) + 2.103s (loader) + 1.874s (kernel) + 3.291s (initrd) + 6.020s (userspace) = 17.800s\ngraphical.target reached after 5.981s in userspace.\n$ systemd-analyze blame | head -2\n2.204s NetworkManager-wait-online.service\n  611ms udisks2.service'),
simple:'Une commande donne la durée de chaque étape du démarrage, du firmware jusqu’aux services.',
p:'systemd-analyze reprend tout ce chapitre en chiffres : temps passé dans le firmware, le chargeur, le noyau, l’initramfs, puis l’espace utilisateur. systemd-analyze blame classe les services par durée de démarrage, et critical-chain montre la chaîne de dépendances qui a réellement retardé la cible.',
more:['Un service long dans blame ne ralentit pas forcément le démarrage : s’il démarre en parallèle, il n’est pas sur le chemin critique.','systemd-analyze plot > boot.svg dessine une frise de tout le démarrage.']},
{k:'ca',t:'L’arrêt de la machine',rm:['gty','scr'],add:['you'],hl:['pid1'],set:{pid1:{s:'poweroff.target'}},flows:[['you','pid1','req',0],['pid1','s3','ctl',1],['pid1','s2','ctl',2],['pid1','s1','ctl',3],['pid1','kern','ctl',4]],
code:sh('$ systemctl poweroff\n$ journalctl -b -1 -n 3 -o cat   # extrait : la fin du démarrage précédent\nStopping ssh.service - OpenBSD Secure Shell server...\nStopped ssh.service - OpenBSD Secure Shell server.\nUnmounting home.mount - /home...'),
simple:'À l’extinction, systemd arrête tout dans l’ordre inverse du démarrage, puis demande au noyau de couper l’alimentation.',
p:'systemctl poweroff demande à systemd d’atteindre la cible poweroff.target. Il arrête alors les services dans l’ordre inverse de leurs dépendances : sshd avant le réseau, le réseau avant le journal. Chaque service reçoit SIGTERM, puis SIGKILL s’il ne s’est pas arrêté à temps. systemd démonte ensuite les systèmes de fichiers, vide les écritures en attente, et demande au noyau, par l’appel système reboot, d’éteindre la machine.',
key:'Une coupure de courant saute toutes ces étapes : c’est pour survivre à ce cas que les systèmes de fichiers ont un journal.',
more:['Le message « A stop job is running for … (1min 30s) » vient d’un service qui n’a pas répondu à SIGTERM : systemd attend 90 secondes par défaut avant d’envoyer SIGKILL.']}]});

/* ================================================================
   02 · Noyau et espace utilisateur
   ================================================================ */

L({id:'deux-mondes',wires:[['kern','disk'],['kern','nic'],['kern','ram']],t:'Deux mondes : noyau et utilisateur',sub:'Pourquoi un programme ne touche jamais directement au matériel.',min:6,lvl:'Débutant',
learn:['Expliquer les deux modes du processeur','Citer ce qu’un programme n’a pas le droit de faire seul','Expliquer comment la mémoire du noyau est protégée','Nommer les seules portes entre les deux mondes'],
refs:[['Linux : syscalls(2)','https://man7.org/linux/man-pages/man2/syscalls.2.html'],['Linux : intro(2)','https://man7.org/linux/man-pages/man2/intro.2.html'],['Kernel docs : Page Table Isolation','https://docs.kernel.org/arch/x86/pti.html']],
read:[
{s:0,h:'Le problème du partage',b:[
'Sur ton ordinateur, des dizaines de programmes tournent en même temps : le navigateur, l’éditeur, le gestionnaire de fenêtres, des services en arrière-plan. Ils se partagent le même processeur, la même mémoire, les mêmes disques.',
'Si chacun pouvait commander le matériel directement, ce partage serait impossible à tenir. Deux programmes qui écrivent en même temps au même endroit du disque le corrompraient. Un programme pourrait lire la mémoire d’un autre, et y trouver des mots de passe. Et le moindre bug dans un seul programme pourrait bloquer toute la machine.',
'C’était la situation des systèmes pour micro-ordinateurs des années 1980, comme MS-DOS : aucun programme n’était protégé des autres, et un plantage obligeait souvent à redémarrer. Les systèmes modernes règlent le problème en s’appuyant sur le processeur lui-même.',
{note:'Ce principe n’a rien de spécifique à Linux : Windows, macOS, Android ou iOS reposent sur la même séparation entre le noyau et les programmes.'}]},
{s:1,h:'Deux niveaux de privilège',b:[
'Le processeur possède un réglage interne : son niveau de privilège courant. Selon ce niveau, il accepte ou refuse certaines instructions et certains accès à la mémoire. Linux en utilise deux :',
{table:[['Mode','Qui l’utilise','Ce qui est permis'],['Mode noyau','le noyau Linux et ses modules','tout : toutes les instructions, toute la mémoire, tout le matériel'],['Mode utilisateur','tous les programmes, y compris ceux de root','calculer, lire et écrire dans sa propre mémoire ; pour le reste, demander au noyau']]},
'Les noms changent selon l’architecture du processeur :',
{table:[['Architecture','Mode noyau','Mode utilisateur','Autres niveaux'],['x86 (Intel, AMD)','anneau 0 (ring 0)','anneau 3 (ring 3)','anneaux 1 et 2, inutilisés par Linux'],['ARM 64 bits','EL1','EL0','EL2 pour l’hyperviseur, EL3 pour le micrologiciel sécurisé']]},
'« Espace utilisateur » (userland) désigne tout ce qui tourne en mode utilisateur : les applications, les bibliothèques, les services, et même systemd. « Espace noyau » désigne le noyau et ses modules.',
{warn:'Être root ne fait pas passer un programme en mode noyau. Root a tous les droits que le noyau accorde (lire tous les fichiers, changer la configuration), mais ses programmes passent par les mêmes portes que les autres.'}]},
{s:2,h:'Ce qui est interdit, et ce qui se passe alors',b:[
'En mode utilisateur, certaines instructions du processeur sont réservées. Par exemple : désactiver les interruptions, changer les tables qui organisent la mémoire, mettre le processeur en veille, ou lire et modifier ses registres de configuration.',
'Si un programme tente quand même l’une d’elles, ou accède à une adresse mémoire qui ne lui appartient pas, le processeur refuse et déclenche une exception. Il bascule alors en mode noyau et appelle le noyau, qui décide de la suite. Le plus souvent, il envoie au programme un signal qui le termine :',
{table:[['Ce que le programme a fait','Exception','Signal envoyé'],['accès à une adresse interdite ou inexistante','défaut de page','SIGSEGV (erreur de segmentation)'],['instruction réservée','protection générale','SIGSEGV'],['instruction inconnue','opcode invalide','SIGILL'],['division entière par zéro','erreur de division','SIGFPE']]},
'On peut provoquer une erreur de segmentation volontairement, en demandant à Python de lire l’adresse 0 :',
{code:sh('$ python3 -c "import ctypes; ctypes.string_at(0)"\nSegmentation fault')},
'Seul ce programme est arrêté : les autres continuent comme si de rien n’était. Le message devient « Segmentation fault (core dumped) » quand le noyau enregistre en plus une copie de la mémoire du programme, pour l’analyser ensuite. Sur Debian, ce n’est pas le cas par défaut : il faut installer le paquet systemd-coredump, ou autoriser ces copies avec ulimit -c.',
{note:'Avec systemd-coredump installé, coredumpctl list affiche les plantages récents, et coredumpctl info le détail de l’un d’eux.'}]},
{s:3,h:'Une mémoire cloisonnée',b:[
'Chaque processus a l’impression d’avoir toute la mémoire pour lui, avec des adresses qui commencent à 0. C’est une illusion organisée par le noyau : la mémoire virtuelle. Les adresses qu’un programme utilise sont virtuelles ; un circuit du processeur, la MMU, les traduit à chaque accès en adresses physiques dans la RAM.',
'Pour faire cette traduction, la MMU lit des tables (les tables de pages) que seul le noyau peut modifier. Chaque processus a les siennes. Résultat :',
{list:['deux programmes peuvent utiliser la même adresse virtuelle sans jamais se gêner : elle ne mène pas au même endroit de la RAM ;','un programme ne peut pas atteindre la mémoire d’un autre, puisqu’aucune de ses adresses n’y mène ;','la mémoire du noyau est marquée comme réservée au mode noyau.']},
'On peut voir comment l’espace d’un processus est organisé dans /proc. Chaque ligne est une zone : le code du programme, ses données, les bibliothèques, la pile.',
{code:sh('$ cat /proc/self/maps | head -3\n5581c2a3e000-5581c2a40000 r--p 00000000 103:02 1835   /usr/bin/cat\n5581c2a40000-5581c2a45000 r-xp 00002000 103:02 1835   /usr/bin/cat\n5581c2a45000-5581c2a48000 r--p 00007000 103:02 1835   /usr/bin/cat')},
'Les lettres rwx indiquent si la zone peut être lue, écrite ou exécutée : le code est exécutable mais pas modifiable, ce qui complique la tâche des attaquants. Le chapitre Mémoire reviendra en détail sur les pages, le cache et le swap.',
{note:'Sur x86-64, la moitié basse des adresses virtuelles est réservée aux programmes, la moitié haute au noyau. Depuis la faille Meltdown (2018), le noyau retire en plus presque toute sa mémoire des tables utilisées en mode utilisateur sur les processeurs vulnérables : c’est la KPTI.'}]},
{s:4,h:'Les seules portes entre les deux mondes',b:[
'Le processeur ne passe en mode noyau que dans trois situations, et toujours vers des points d’entrée que le noyau a lui-même choisis au démarrage. Un programme ne peut donc jamais exécuter son propre code en mode noyau.',
{table:[['Porte','Déclenchée par','Quand','Exemple'],['Appel système','le programme, volontairement','au moment où il le demande','lire un fichier, envoyer un paquet'],['Interruption','un périphérique','n’importe quand','une touche pressée, un paquet reçu, l’horloge'],['Exception','le processeur, à cause du programme','pendant une instruction','une adresse interdite, une division par zéro']]},
'L’horloge mérite une mention : elle envoie une interruption à intervalles réguliers. C’est ce qui permet au noyau de reprendre la main, même sur un programme qui calcule sans jamais rien demander, et de donner le processeur à un autre. Sans elle, le partage du temps serait impossible.',
{code:sh('$ head -4 /proc/interrupts\n           CPU0       CPU1\n  0:         45          0   IO-APIC    2-edge      timer\n  1:       1290          0   IO-APIC    1-edge      i8042\n  8:          0          0   IO-APIC    8-edge      rtc0')},
'Ce fichier compte les interruptions reçues par chaque cœur, pour chaque périphérique. i8042 est le contrôleur du clavier : appuie sur quelques touches, relis le fichier, et le compteur aura augmenté.']},
{s:5,h:'Qui tourne où ?',b:[
'Tous les programmes que tu lances tournent en mode utilisateur. Le noyau, lui, ne se contente pas de répondre aux demandes : il a aussi ses propres tâches de fond, appelées threads du noyau. Ils tournent en mode noyau et n’ont pas d’espace utilisateur. ps les affiche entre crochets.',
{code:sh('$ ps -eo pid,comm | grep -E "kthreadd|kswapd|ksoftirqd/0|jbd2"\n      2 kthreadd\n     14 ksoftirqd/0\n     88 kswapd0\n    356 jbd2/nvme0n1p2-8')},
{table:[['Thread','Rôle'],['kthreadd','le parent de tous les threads du noyau'],['ksoftirqd/N','termine le traitement des interruptions sur le cœur N'],['kswapd0','libère de la mémoire quand elle vient à manquer'],['jbd2/…','écrit le journal du système de fichiers ext4'],['kworker/…','exécute des petites tâches différées pour les pilotes']]},
'Les modules du noyau, comme les pilotes, tournent eux aussi en mode noyau, avec tous les droits. C’est pourquoi un bug dans un pilote peut faire planter toute la machine, alors qu’un bug dans un programme n’arrête que ce programme. C’est aussi pourquoi on n’installe que des modules de confiance.']}],
recap:['Le processeur a des niveaux de privilège ; Linux en utilise deux : le mode noyau, où tout est permis, et le mode utilisateur, celui de tous les programmes.','Une instruction réservée ou un accès mémoire interdit déclenche une exception ; le noyau arrête alors le programme fautif, souvent avec SIGSEGV.','Chaque processus a son propre espace d’adresses virtuelles, traduit par la MMU selon des tables que seul le noyau modifie.','On ne passe en mode noyau que par trois portes : appel système, interruption, exception.','Root n’est pas le mode noyau ; les modules du noyau, eux, le sont, d’où leur danger en cas de bug.'],
nodes:[
N('hw',0,0,9,4.4,.3,'slate','matériel',{lp:'top',pos:'front',kk:'machine',gk:'materiel'}),
N('disk',.6,.6,1.4,1.4,1,'gray','disque',{z:.3,kk:'disk',gk:'disque'}),
N('nic',3.6,.6,1.4,1.4,.6,'blue','carte réseau',{z:.3,kk:'switch',gk:'materiel'}),
N('ram',6.4,.6,2,1.4,.45,'teal','mémoire',{z:.3,kk:'cube',gk:'ram'}),
N('kern',.4,2.6,8.2,1.4,.35,'blue','noyau',{z:.3,kk:'plat',gk:'noyau',s:'mode noyau'}),
N('p1',11.8,0,1.2,1.2,1.2,'orange','navigateur',{kk:'gear',gk:'processus'}),
N('p2',11.8,2.8,1.2,1.2,1.2,'orange','éditeur',{kk:'gear',gk:'processus'}),
N('p3',11.8,5.6,1.2,1.2,1.2,'orange','shell',{kk:'gear',gk:'processus'}),
N('wall',10,0,.4,6.6,1.4,'red','frontière',{kk:'wall',gk:'modes'})],
steps:[
{k:'pb',t:'Et si tous les programmes touchaient au matériel ?',show:['hw','disk','nic','ram','p1','p2','p3'],bad:['disk'],flows:[['p1','disk','bad',0],['p2','ram','bad',0]],
simple:'Si chaque programme pilotait lui-même le disque ou la mémoire, un seul bug pourrait tout casser.',
p:'Imaginons que chaque programme commande directement le disque, la carte réseau et la mémoire. Un bug dans le navigateur pourrait écraser les fichiers de l’éditeur, un programme pourrait lire les mots de passe gardés en mémoire par un autre, et deux programmes écrivant en même temps sur le disque le corrompraient.',
more:['Les premiers systèmes pour micro-ordinateurs, comme MS-DOS, fonctionnaient ainsi : un programme planté emportait souvent toute la machine.']},
{k:'co',t:'Deux niveaux de privilège',add:['kern','wall'],hl:['kern'],
simple:'Le processeur a deux modes : un mode tout-puissant réservé au noyau, et un mode restreint pour les programmes.',
p:'Le processeur sait fonctionner à plusieurs niveaux de privilège. Linux en utilise deux. En mode noyau, tout est permis : toutes les instructions, toute la mémoire, tout le matériel. En mode utilisateur, celui des programmes, une partie des instructions et de la mémoire est interdite. Seul le noyau tourne en mode noyau.',
more:['Sur x86, ces niveaux s’appellent des anneaux (rings) : le noyau tourne en ring 0, les programmes en ring 3. Sur ARM, ce sont EL1 et EL0.','« Espace utilisateur » désigne tout ce qui tourne en mode utilisateur : les programmes, les bibliothèques, et même systemd.'],
deep:['Les hyperviseurs ajoutent un niveau encore plus privilégié (EL2 sur ARM, mode VMX root sur x86) pour faire tourner plusieurs noyaux côte à côte.']},
{k:'me',t:'Ce qui est interdit',bad:['p3'],flows:[['p3','nic','bad']],
code:sh('$ ./essai\nSegmentation fault'),
simple:'Si un programme tente une action réservée, le processeur l’arrête et prévient le noyau, qui le sanctionne.',
p:'En mode utilisateur, une instruction réservée (désactiver les interruptions, reconfigurer la mémoire, parler directement à un périphérique) ou un accès à une adresse interdite déclenche une exception. Le processeur bascule alors en mode noyau, et le noyau décide : le plus souvent, il envoie un signal qui termine le programme fautif. Les autres continuent normalement.',
more:['L’« erreur de segmentation » est le cas le plus courant : un accès à une adresse mémoire qui n’appartient pas au programme. Le noyau envoie le signal SIGSEGV.','Une instruction privilégiée exécutée en mode utilisateur donne, elle, une « protection générale » sur x86, que le noyau traduit aussi par SIGSEGV.']},
{k:'me',t:'Une mémoire cloisonnée',add:['ram'],hl:['ram'],flows:[['p1','ram','req',0],['p2','ram','req',0]],code:null,
simple:'Chaque programme croit avoir toute la mémoire pour lui ; le noyau et le processeur l’empêchent de voir celle des autres.',
p:'Chaque processus voit son propre espace d’adresses virtuelles. Une puce du processeur, la MMU, traduit chacune de ses adresses en adresse physique, selon des tables que seul le noyau peut modifier. Deux programmes peuvent utiliser la même adresse sans jamais se gêner, et aucun ne peut atteindre la mémoire d’un autre ni celle du noyau.',
key:'L’isolement des programmes ne repose pas sur leur bonne volonté : c’est le matériel qui l’impose.',
more:['Le chapitre Mémoire détaille la traduction des adresses, les pages et le swap.'],
deep:['Depuis la faille Meltdown (2018), le noyau retire la quasi-totalité de sa propre mémoire des tables utilisées en mode utilisateur : c’est la KPTI (Kernel Page-Table Isolation), activée seulement sur les processeurs vulnérables.']},
{k:'co',t:'Les seules portes',rm:[],hl:['wall'],flows:[['p3','kern','req',0],['kern','disk','ctl',1],['kern','p3','res',2]],
simple:'Pour lire un fichier ou envoyer des données, un programme doit le demander au noyau.',
p:'Il n’existe que trois façons de passer en mode noyau. L’appel système : le programme demande un service au noyau (lire un fichier, envoyer un paquet). L’interruption : un périphérique signale un évènement (une touche, un paquet reçu). L’exception : le programme a fait quelque chose d’anormal. Dans tous les cas, c’est le noyau qui agit, puis rend la main.',
key:'Un programme ne touche jamais le matériel : il demande au noyau.',
more:['La leçon suivante suit un appel système de bout en bout.']},
{k:'re',t:'Qui tourne où ?',hl:['kern','p1','p2','p3'],
code:sh('$ ps -eo user,pid,ppid,cmd | head -3\nUSER   PID  PPID CMD\nroot     1     0 /sbin/init\nroot     2     0 [kthreadd]'),
simple:'Les programmes tournent en mode utilisateur ; le noyau a aussi ses propres tâches internes, en mode noyau.',
p:'Tous les programmes, y compris ceux de root et systemd, tournent en mode utilisateur. Le noyau, lui, a aussi ses propres tâches de fond, les threads du noyau : vidage des écritures sur disque, gestion du réseau, de la mémoire. ps les affiche entre crochets.',
more:['Être root donne des droits étendus vis-à-vis du noyau (lire tous les fichiers, changer la configuration), mais ne fait pas passer un programme en mode noyau.','Un module chargé dans le noyau, lui, tourne en mode noyau : un bug dans un pilote peut donc faire planter toute la machine.']}]});

L({id:'appels-systeme',wires:[['prog','libc'],['libc','tab'],['tab','vfs'],['vfs','disk'],['disk','file']],t:'Les appels système',sub:'Le trajet d’une demande, du programme au noyau et retour.',min:7,lvl:'Intermédiaire',
learn:['Expliquer ce qu’est un appel système','Distinguer une fonction de la bibliothèque C d’un appel système','Suivre un appel système de l’aller au retour','Observer les appels d’un programme avec strace'],pre:['deux-mondes'],
refs:[['Linux : syscall(2)','https://man7.org/linux/man-pages/man2/syscall.2.html'],['Linux : syscalls(2)','https://man7.org/linux/man-pages/man2/syscalls.2.html'],['Linux : errno(3)','https://man7.org/linux/man-pages/man3/errno.3.html'],['Linux : vdso(7)','https://man7.org/linux/man-pages/man7/vdso.7.html'],['strace(1)','https://man7.org/linux/man-pages/man1/strace.1.html']],
read:[
{s:0,h:'Qu’est-ce qu’un appel système ?',b:[
'Un programme en mode utilisateur peut calculer, mais il ne peut presque rien faire d’autre seul : ni ouvrir un fichier, ni afficher du texte, ni lire le clavier, ni créer un autre processus. Pour tout cela, il adresse une demande au noyau : un appel système (system call, ou syscall).',
'Linux en propose plusieurs centaines. Chacun a un nom, un numéro et des paramètres précis. Les plus courants se regroupent en quelques familles :',
{table:[['Famille','Appels système','Rôle'],['Fichiers','openat, read, write, close','ouvrir, lire, écrire, fermer'],['Processus','clone, execve, exit_group, wait4','créer, remplacer, terminer, attendre'],['Mémoire','mmap, brk','obtenir ou rendre de la mémoire'],['Réseau','socket, connect, sendto, recvfrom','communiquer'],['Temps','clock_gettime, nanosleep','lire l’heure, attendre']]},
'La section 2 du manuel décrit chacun d’eux : man 2 openat. La section 3 décrit les fonctions des bibliothèques, comme printf, qui elles-mêmes utilisent des appels système.',
{note:'Les appels système forment le contrat entre le noyau et les programmes. Linus Torvalds en a fait une règle absolue, celle des « régressions » : si le noyau fonctionnait pour toi, il doit continuer à fonctionner. Un programme compilé il y a très longtemps pour Linux est donc censé tourner encore sur un noyau récent.'}]},
{s:1,h:'La bibliothèque C fait l’intermédiaire',b:[
'Dans un programme, on n’écrit presque jamais un appel système directement. On appelle une fonction ordinaire, comme read(), fournie par la bibliothèque C. C’est elle qui prépare l’appel au noyau. Sur la plupart des distributions, il s’agit de glibc ; Alpine Linux utilise musl, plus compacte.',
'ldd montre les bibliothèques chargées par un programme. On y retrouve la bibliothèque C (libc.so.6), le programme qui charge les bibliothèques (ld-linux), et le vDSO, dont il sera question plus loin.',
{code:sh('$ ldd /usr/bin/cat\n\tlinux-vdso.so.1 (0x00007ffd6b1f2000)\n\tlibc.so.6 => /lib/x86_64-linux-gnu/libc.so.6 (0x00007f2c1a400000)\n\t/lib64/ld-linux-x86-64.so.2 (0x00007f2c1a6b5000)')},
'Pour faire l’appel, la bibliothèque place le numéro de l’appel système et ses paramètres dans des registres, les petites cases mémoire internes au processeur, selon une convention fixée pour chaque architecture :',
{table:[['Architecture','Numéro de l’appel','Paramètres','Résultat','Instruction'],['x86-64','rax','rdi, rsi, rdx, r10, r8, r9','rax','syscall'],['ARM 64 bits','x8','x0 à x5','x0','svc #0']]},
{note:'Python, Java ou Node.js passent eux aussi par la bibliothèque C. Go est un cas à part : sous Linux, il effectue lui-même la plupart de ses appels système, ce qui permet de produire des programmes qui ne dépendent d’aucune bibliothèque.'}]},
{s:2,h:'Franchir la frontière',b:[
'L’instruction syscall est la porte. Quand le processeur l’exécute, il passe en mode noyau et saute à une adresse que le noyau lui a indiquée au démarrage. Le programme ne choisit pas où il arrive : il ne peut que frapper à la porte.',
'Côté noyau, le traitement suit toujours le même schéma :',
{list:['sauvegarder les registres du programme, pour pouvoir reprendre exactement où il en était ;','lire le numéro demandé et trouver la fonction correspondante dans la table des appels système ;','vérifier les paramètres : une adresse mémoire passée par le programme doit bien lui appartenir ;','vérifier les droits : le processus a-t-il le droit de lire ce fichier ?','exécuter la demande.']},
'Pour un read sur un fichier, la demande passe par la VFS, la couche commune à tous les systèmes de fichiers, puis par le pilote du système de fichiers (ext4, XFS…). Si les données ont déjà été lues récemment, elles sont dans le cache de pages, en RAM, et le disque n’est même pas sollicité : c’est pourquoi relire un gros fichier est beaucoup plus rapide que la première fois.',
{warn:'Le noyau ne fait jamais confiance aux paramètres reçus. Une partie des failles de sécurité du noyau viennent justement d’une vérification oubliée : un programme malveillant pourrait alors lire ou écrire dans la mémoire du noyau.'}]},
{s:3,h:'Le retour, et les erreurs',b:[
'Une fois la demande traitée, le noyau place le résultat dans un registre, restaure les autres et repasse le processeur en mode utilisateur, juste après l’instruction syscall. Pour le programme, tout se passe comme un simple appel de fonction.',
'Si l’appel a échoué, le noyau renvoie un code d’erreur négatif. La bibliothèque C le range dans la variable errno et renvoie -1 au programme. Chaque code a un nom, que les messages d’erreur traduisent en phrase :',
{table:[['Code','Numéro','Signification'],['ENOENT','2','aucun fichier ou dossier de ce nom'],['EINTR','4','appel interrompu par un signal'],['EBADF','9','mauvais descripteur de fichier'],['EAGAIN','11','ressource temporairement indisponible, réessayer'],['ENOMEM','12','pas assez de mémoire'],['EACCES','13','permission refusée']]},
{code:sh('$ cat absent.txt\ncat: absent.txt: No such file or directory\n$ errno ENOENT\nENOENT 2 No such file or directory')},
{note:'La commande errno fait partie du paquet moreutils. errno -l liste tous les codes. Dans un programme, perror() et strerror() font la même traduction.'}]},
{s:4,h:'Observer avec strace',b:[
'strace affiche, en direct, tous les appels système d’un programme, avec leurs paramètres et leur résultat. C’est l’un des outils de diagnostic les plus utiles sous Linux : on voit ce qu’un programme fait réellement, pas ce qu’il dit faire.',
{code:sh('$ strace -e trace=openat,read,write cat notes.txt\n…\nopenat(AT_FDCWD, "notes.txt", O_RDONLY) = 3\nread(3, "bonjour\\n", 262144)   = 8\nwrite(1, "bonjour\\n", 8)        = 8\nread(3, "", 262144)            = 0')},
'Chaque ligne se lit comme un appel de fonction suivi de son résultat. cat ouvre notes.txt et reçoit le descripteur 3 (0, 1 et 2 sont déjà pris par l’entrée, la sortie et l’erreur standard). Il lit 8 octets, les écrit sur la sortie standard, puis relit : 0 octet, c’est la fin du fichier.',
{table:[['Option','Effet'],['-f','suivre aussi les processus enfants'],['-p PID','s’attacher à un processus déjà lancé'],['-e trace=…','ne montrer que certains appels'],['-c','afficher un bilan : nombre d’appels, erreurs, temps passé'],['-T','afficher la durée de chaque appel'],['-o fichier','écrire la trace dans un fichier']]},
'Un cas d’usage typique : un programme refuse de démarrer sans message clair. strace -f -e trace=openat montre tout de suite quel fichier de configuration il cherche et ne trouve pas (un openat qui renvoie ENOENT).',
{warn:'strace arrête le programme à chaque appel système : il le ralentit énormément. On l’évite sur un serveur en production chargé ; des outils fondés sur eBPF, comme bpftrace, observent avec un coût bien plus faible.'}]},
{s:5,h:'Le prix d’un aller-retour',b:[
'Un appel système est rapide, mais bien plus cher qu’un appel de fonction ordinaire. Il faut changer de mode, sauvegarder et restaurer l’état, vérifier les paramètres. Sur des millions d’appels, la différence se voit.',
'C’est pourquoi les bibliothèques regroupent les petites opérations. Quand un programme C écrit caractère par caractère avec printf, la bibliothèque accumule le texte dans un tampon et ne fait qu’un write quand il est plein, ou à la fin de la ligne si la sortie est un terminal.',
{table:[['Copier 1 Mo de données','Appels système'],['octet par octet (dd bs=1)','environ deux millions : un read et un write par octet'],['par blocs de 1 Mo (dd bs=1M)','quelques-uns']]},
'Certaines demandes très fréquentes évitent même complètement le noyau. Le vDSO est une petite zone de code que le noyau place dans chaque processus ; il permet par exemple de lire l’heure (clock_gettime) sans changer de mode. C’est le linux-vdso.so.1 qu’on a vu dans la sortie de ldd.',
{note:'io_uring, ajouté au noyau 5.1 en 2019, pousse l’idée plus loin : le programme et le noyau partagent deux files en mémoire, une pour les demandes et une pour les réponses. Un serveur peut ainsi lancer des milliers d’entrées-sorties avec très peu d’appels système.'}]}],
recap:['Un appel système est une demande précise d’un programme au noyau ; Linux en propose plusieurs centaines, stables dans le temps.','Le programme appelle une fonction de la bibliothèque C, qui place le numéro et les paramètres dans des registres et exécute l’instruction syscall.','Le noyau vérifie paramètres et droits, exécute la demande (via la VFS pour les fichiers), puis rend la main avec un résultat.','En cas d’échec, la bibliothèque renvoie -1 et range le code d’erreur dans errno, par exemple ENOENT.','strace montre tous les appels d’un programme ; tampons et vDSO réduisent leur nombre, car chaque aller-retour a un coût.'],
nodes:[
N('prog',0,1.6,1.3,1.3,1.3,'orange','cat',{kk:'gear',gk:'processus'}),
N('libc',2.8,1.4,1.7,1.7,.8,'teal','glibc',{kk:'cube',gk:'libc'}),
N('wall',6.2,.2,.4,4.2,1.4,'red','frontière',{kk:'wall',gk:'modes'}),
N('kern',7.4,0,6.6,4.6,.3,'blue','noyau',{lp:'top',pos:'front',kk:'machine',gk:'noyau'}),
N('tab',9.2,.4,1.2,1.2,1.2,'yellow','table des appels',{z:.3,kk:'doc',gk:'appelsys'}),
N('vfs',11.2,2.4,1.3,1.3,1.2,'blue','lecture de fichier',{z:.3,kk:'gear',gk:'vfs'}),
N('disk',16,1.2,1.6,1.6,1.1,'gray','disque',{kk:'disk',gk:'disque'}),
N('file',16,4.2,1.1,1.1,1.1,'yellow','notes.txt',{kk:'doc',gk:'fichier'})],
steps:[
{k:'co',t:'Demander au noyau',show:['prog','kern','disk','file'],hl:['prog'],flows:[['prog','kern','req',0],['kern','disk','ctl',1],['kern','prog','res',2]],
simple:'Un appel système, c’est une demande précise qu’un programme adresse au noyau.',
p:'Pour afficher notes.txt, cat a besoin d’ouvrir le fichier, de le lire, puis d’écrire son contenu à l’écran. Aucune de ces actions n’est permise en mode utilisateur : cat les demande au noyau, par des appels système. Linux en propose plusieurs centaines, chacun identifié par un numéro : openat, read, write, fork, execve, mmap…',
more:['La section 2 du manuel décrit chaque appel système : man 2 read.']},
{k:'me',t:'La bibliothèque C fait l’intermédiaire',add:['libc'],hl:['libc'],flows:[['prog','libc','req']],
simple:'Le programme appelle une fonction ordinaire de la bibliothèque C, qui se charge de parler au noyau.',
p:'Un programme n’émet presque jamais un appel système lui-même. Il appelle une fonction de la bibliothèque C, glibc sur la plupart des distributions, musl sur Alpine. Pour read(), elle range le numéro de l’appel et ses paramètres dans des registres du processeur, puis exécute l’instruction spéciale syscall.',
more:['Les langages comme Python, Java ou Node.js passent eux aussi, au bout du compte, par la bibliothèque C ou par leurs propres appels système.','Go est une exception notable : sous Linux, il effectue la plupart de ses appels système directement, sans glibc.'],
deep:['Sur x86-64, le numéro va dans le registre rax, les six premiers paramètres dans rdi, rsi, rdx, r10, r8 et r9, et le résultat revient dans rax.']},
{k:'me',t:'Franchir la frontière',add:['wall','tab','vfs'],hl:['tab'],flows:[['libc','tab','ctl',0],['tab','vfs','ctl',1],['vfs','disk','req',2]],
stats:[['read (x86-64)','numéro 0'],['write','numéro 1'],['openat','numéro 257']],
simple:'Le processeur passe en mode noyau ; le noyau cherche le numéro dans sa table et lance la bonne fonction.',
p:'L’instruction syscall fait basculer le processeur en mode noyau et saute à un point d’entrée fixé par le noyau. Celui-ci sauvegarde l’état du programme, lit le numéro demandé, cherche la fonction correspondante dans sa table des appels système, vérifie les paramètres et les droits, puis exécute la demande : ici, lire le fichier par la couche qui gère tous les systèmes de fichiers.',
key:'Le noyau ne fait jamais confiance aux paramètres reçus : chaque adresse et chaque droit est vérifié.',
more:['Les numéros dépendent de l’architecture : read vaut 0 sur x86-64 mais 63 sur ARM 64 bits.'],
deep:['Le point d’entrée sur x86-64 s’appelle entry_SYSCALL_64 ; la fonction réellement appelée pour read est ksys_read, qui passe par la couche VFS.']},
{k:'me',t:'Le retour',rm:[],hl:['prog'],stats:null,flows:[['vfs','libc','res',0],['libc','prog','res',1]],
code:sh('$ cat absent.txt\ncat: absent.txt: No such file or directory'),
simple:'Le noyau renvoie un résultat ; en cas d’erreur, la bibliothèque C le traduit en code d’erreur lisible.',
p:'Le noyau place le résultat dans un registre et repasse le processeur en mode utilisateur, juste après l’instruction syscall. Pour read, c’est le nombre d’octets lus. En cas d’échec, le noyau renvoie un code d’erreur négatif : la bibliothèque C le range dans la variable errno et renvoie -1. Le programme affiche alors un message comme « No such file or directory » (aucun fichier ou dossier de ce nom), qui correspond à ENOENT.',
more:['errno -l (paquet moreutils) liste tous les codes d’erreur avec leur nom et leur description.','Un appel peut aussi être interrompu par un signal : il renvoie alors EINTR, et le programme doit généralement le relancer.']},
{k:'ca',t:'Observer avec strace',hl:['prog','tab'],
code:sh('$ strace -e trace=openat,read,write cat notes.txt\n…\nopenat(AT_FDCWD, "notes.txt", O_RDONLY) = 3\nread(3, "bonjour\\n", 262144)   = 8\nwrite(1, "bonjour\\n", 8)        = 8\nread(3, "", 262144)            = 0'),
simple:'strace affiche, en direct, chaque appel système d’un programme avec ses paramètres et son résultat.',
p:'strace intercepte les appels système d’un programme. On y lit toute l’histoire : cat ouvre notes.txt et reçoit le descripteur 3, lit 8 octets, les écrit sur la sortie standard (descripteur 1), puis relit et obtient 0, ce qui signifie « fin du fichier ».',
more:['strace -f suit aussi les processus enfants, strace -p <PID> s’attache à un processus déjà lancé, strace -c donne un bilan chiffré.','C’est un outil de diagnostic précieux : un fichier de configuration introuvable apparaît tout de suite comme un openat qui renvoie ENOENT.'],
deep:['strace s’appuie sur ptrace, qui arrête le programme à chaque appel : il le ralentit fortement. Pour observer une production, on préfère des outils fondés sur eBPF, comme bpftrace.']},
{k:'no',t:'Le prix d’un aller-retour',code:null,flows:[['prog','libc','req',0],['libc','prog','res',1]],hl:['libc'],
simple:'Chaque passage par le noyau coûte un peu de temps : on cherche donc à en faire moins.',
p:'Un appel système est rapide, mais pas gratuit : changement de mode, sauvegarde de l’état, vérifications. C’est pourquoi les bibliothèques regroupent les petites écritures dans un tampon avant d’appeler write. Certaines informations, comme l’heure, sont même fournies sans entrer dans le noyau, grâce au vDSO, une petite zone de code que le noyau place dans chaque processus.',
more:['La commande perf trace ou strace -c permet de repérer un programme qui fait des milliers de petits appels.'],
deep:['io_uring pousse l’idée plus loin : le programme et le noyau partagent des files de demandes et de réponses en mémoire, ce qui permet d’envoyer beaucoup d’entrées-sorties avec très peu d’appels système.']}]});

/* ---------- course plan ---------- */
{const PLAN=[
['Démarrage',['du-bouton-au-chargeur','noyau-et-initramfs','pid1-et-systemd']],
['Noyau et espace utilisateur',['deux-mondes','appels-systeme','pilotes-et-peripheriques']],
['Mémoire',['pages-et-adresses','cache-swap-oom']],
['Processus',['naissance-processus','programmes-et-bibliotheques','etats-et-signaux','ordonnanceur','threads-et-ipc']],
['Le shell',['le-shell','flux-et-tubes']],
['Fichiers',['tout-est-fichier','inodes-et-liens','montages']],
['Stockage',['disques-et-partitions','systemes-de-fichiers']],
['Utilisateurs, droits et isolation',['utilisateurs-et-groupes','permissions','sudo-et-capacites','isolation-des-processus']],
['Réseau',['sockets','pile-reseau','dhcp-et-ipv6','ssh']],
['Services',['gerer-un-service','taches-planifiees','heure-du-systeme']],
['Paquets et distributions',['paquets-et-depots','distributions']],
['Observer et diagnostiquer',['surveiller-ressources','tracer-et-profiler']]
];
 const at={};CH.length=0;PLAN.forEach(([name,ids],c)=>{CH.push(name);ids.forEach((id,i)=>at[id]=[c,i])});
 const miss=LS.filter(l=>!at[l.id]).map(l=>l.id),extra=Object.keys(at).filter(id=>!LS.some(l=>l.id===id));
 if(miss.length||extra.length)console.error('course plan mismatch',miss,extra);
 LS.forEach(l=>{const a=at[l.id]||[99,0];l.ch=a[0];l.ord=a[1];l.refs=l.refs||[]});
 /* the board's wiring stays in place from step to step; the step's own links come on top */
 /* complete the detailed courses */
 for(const [id,o] of PLUSES){const l=LS.find(x=>x.id===id);if(!l||!l.read){console.error('PLUS: unknown lesson',id);continue}
   const sec=n=>l.read.find(r=>r.s===n);
   if(o.analogy){const [n,t,at]=o.analogy;const r=sec(n);r.b.splice(at===undefined?1:at,0,{analogy:t})}
   for(const n in (o.add||{})){const r=sec(+n);if(!r){console.error('PLUS: no section',id,n);continue}r.b.push(...o.add[n])}
   if(o.cas)l.read.push({s:-1,tag:'Cas concret',h:o.cas.h,b:o.cas.b,cls:'rcase'});
   if(o.myths)l.read.push({s:-2,tag:'Idées reçues',h:'Ce qu’on entend souvent',b:[{myths:o.myths}]});}
 for(const [id,n,an,at] of ANIMS){const l=LS.find(x=>x.id===id),r=l&&l.read&&l.read.find(x=>x.s===n);if(!r){console.error('ANIM: no section',id,n);continue}r.b.splice(at===undefined?1:at,0,{anim:an})}
 /* nothing said in the step details may be lost: what the detailed course does not already cover goes to « Pour aller plus loin » */
 const nrm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 for(const l of LS){if(!l.read)continue;const all=nrm(JSON.stringify(l.read));
   l.steps.forEach((st,i)=>{const r=l.read.find(x=>x.s===i);if(!r)return;
     const miss=[...(st.more||[]),...(st.deep||[])].filter(it=>{const tk=[...new Set(nrm(it).match(/[a-z0-9_.\/-]{6,}/g)||[])];return tk.length&&tk.filter(x=>all.includes(x)).length/tk.length<.5});
     if(miss.length)r.b.push({extra:miss})})}
 /* commands for the cheat sheets, taken from the terminal examples */
 for(const l of LS)l.exo=[...new Set(l.steps.flatMap(st=>st.code&&st.code.lang==='sh'?st.code.text.split('\n').filter(x=>x.startsWith('$ ')).map(x=>x.slice(2)):[]))].map(c=>[null,c]);
 for(const l of LS)if(l.wires)for(const st of l.steps)st.links=l.wires.concat(st.links||[]);LS.sort((a,b)=>a.ch-b.ch||a.ord-b.ord)}

/* ---------- glossary : G(title, definition, words, analogy, command) ---------- */
const G=(t,d,w,a,v)=>({t,d,w,a,v});
const GLOSS={
cartemere:G('Carte mère','Le grand circuit imprimé qui relie tous les composants de l’ordinateur : processeur, mémoire, disques, ports.',['carte mère','cartes mères']),
processeur:G('Processeur (CPU)','La puce qui exécute les instructions des programmes, une à une, des milliards de fois par seconde.',['processeur','processeurs','CPU'],null,'lscpu'),
ram:G('Mémoire vive (RAM)','La mémoire de travail de l’ordinateur : rapide, mais effacée à chaque extinction.',['mémoire vive','RAM'],'Le plan de travail : on y pose ce dont on se sert maintenant.','free -h'),
disque:G('Disque','Le stockage durable de la machine (SSD, NVMe, disque dur) : son contenu survit à l’extinction.',['disque','disques','SSD','NVMe'],'Le placard : plus lent que le plan de travail, mais rien ne s’y perd.','lsblk'),
partition:G('Partition','Une portion d’un disque, traitée comme un disque à part, avec son propre système de fichiers.',['partition','partitions'],null,'lsblk'),
materiel:G('Matériel','Les composants physiques de l’ordinateur : processeur, mémoire, disques, cartes réseau.',['matériel','périphérique','périphériques']),
firmware:G('Firmware (UEFI, BIOS)','Le petit logiciel rangé dans une puce de la carte mère, exécuté en premier à l’allumage. Il prépare le matériel et lance le chargeur de démarrage.',['firmware','UEFI','BIOS','POST'],'Le régisseur qui allume la salle avant l’arrivée des acteurs.'),
nvram:G('Entrées de démarrage (NVRAM)','La liste, gardée par UEFI dans une mémoire qui survit à l’extinction, des systèmes qu’il peut démarrer et de leur ordre.',['NVRAM','BootOrder','entrée de démarrage','entrées de démarrage','variables EFI'],null,'efibootmgr'),
esp:G('Partition système EFI (ESP)','Une petite partition FAT32 qui contient les programmes de démarrage .efi. Le firmware sait la lire seul.',['ESP','partition système EFI','partition EFI','/boot/efi']),
chargeur:G('Chargeur de démarrage','Le programme lancé par le firmware qui charge le noyau Linux et l’initramfs en mémoire, puis leur passe la main.',['chargeur de démarrage','chargeur','GRUB','systemd-boot','bootloader','grub.cfg']),
secureboot:G('Secure Boot','Un mécanisme d’UEFI qui n’exécute que des programmes de démarrage signés par une clé connue.',['Secure Boot','shim','MOK'],'Un videur qui vérifie la carte de chaque invité, et chaque invité vérifie le suivant.','mokutil --sb-state'),
noyau:G('Noyau (kernel)','Le cœur du système : seul à piloter le matériel, il partage le processeur et la mémoire entre les programmes et répond à leurs demandes.',['noyau','noyaux','kernel','Linux'],'Le chef de cuisine : lui seul touche aux fourneaux, les autres lui passent commande.','uname -r'),
vmlinuz:G('vmlinuz','Le fichier qui contient le noyau Linux compressé, dans /boot.',['vmlinuz']),
cmdline:G('Ligne de commande du noyau','Les paramètres transmis au noyau par le chargeur, comme root= (la partition racine) ou quiet.',['ligne de commande','ligne de commande du noyau','root=','/proc/cmdline'],null,'cat /proc/cmdline'),
initramfs:G('initramfs','Un petit système de fichiers chargé en mémoire au démarrage, qui contient les pilotes et outils nécessaires pour atteindre la vraie partition racine.',['initramfs','initrd','dracut','initramfs-tools','mkinitcpio'],'Une trousse de secours : juste de quoi ouvrir la porte de la maison.','lsinitramfs /boot/initrd.img-$(uname -r)'),
module:G('Module du noyau','Un morceau de noyau, souvent un pilote, chargé à la demande plutôt qu’intégré au fichier du noyau.',['module','modules','pilote','pilotes'],null,'lsmod'),
racine:G('Racine (/)','Le point de départ de toute l’arborescence des fichiers. La partition racine contient le système installé.',['racine','partition racine','switch_root'],null,'findmnt /'),
processus:G('Processus','Un programme en train de tourner, avec sa mémoire et son numéro (PID).',['processus'],'Le plat en train d’être cuisiné à partir de la recette.','ps aux'),
programme:G('Programme','Un fichier qui contient des instructions. Il ne fait rien tant qu’on ne le lance pas.',['programme','programmes','exécutable']),
pid:G('PID','Le numéro unique d’un processus sur la machine (Process ID).',['PID','PPID'],null,'ps -eo pid,ppid,comm'),
pid1:G('PID 1 (init)','Le premier processus de l’espace utilisateur, ancêtre de tous les autres. Il adopte les orphelins et ne doit jamais s’arrêter.',['PID 1','init','/sbin/init'],null,'ps -p 1'),
systemd:G('systemd','Le système d’initialisation de la plupart des distributions : il démarre et surveille les services et gère les unités.',['systemd','systemctl'],null,'systemctl status'),
unite:G('Unité systemd','Un fichier de configuration qui décrit un élément géré par systemd : service, montage, socket, minuterie…',['unité','unités'],null,'systemctl list-units'),
cible:G('Cible (target)','Une unité systemd qui regroupe d’autres unités et sert de jalon, comme multi-user.target.',['cible','cibles','target','multi-user.target','graphical.target','default.target'],null,'systemctl get-default'),
service:G('Service','Un programme qui tourne en arrière-plan et rend un service : serveur web, SSH, journal…',['service','services','démon','journald'],null,'systemctl status ssh'),
getty:G('getty','Le programme qui affiche l’invite de connexion sur une console texte, puis passe la main à login.',['getty','login','écran de connexion']),
utilisateur:G('Utilisateur','Une personne ou un compte reconnu par le système, avec son identifiant et ses droits.',['utilisateur','utilisateurs'],null,'id'),
zombie:G('Zombie','Un processus terminé dont le parent n’a pas encore lu le code de sortie. Il ne garde que son numéro.',['zombie','zombies']),
orphelin:G('Processus orphelin','Un processus dont le parent s’est terminé avant lui. Il est rattaché au PID 1.',['orphelin','orphelins']),
kernelpanic:G('Kernel panic','L’arrêt d’urgence du noyau face à une erreur dont il ne peut pas se remettre.',['kernel panic']),
modes:G('Mode noyau, mode utilisateur','Les deux niveaux de privilège du processeur utilisés par Linux : tout permis pour le noyau, restreint pour les programmes.',['mode noyau','mode utilisateur','espace utilisateur','niveaux de privilège','ring 0','ring 3']),
mmu:G('MMU','Le circuit du processeur qui traduit les adresses virtuelles des programmes en adresses physiques, selon les tables du noyau.',['MMU']),
memvirtuelle:G('Mémoire virtuelle','Le principe qui donne à chaque processus son propre espace d’adresses, traduit vers la mémoire réelle par le processeur.',['mémoire virtuelle','adresses virtuelles','espace d’adresses']),
exception:G('Exception','Un évènement déclenché par le processeur quand un programme fait quelque chose d’anormal ou d’interdit.',['exception','exceptions','erreur de segmentation','SIGSEGV']),
interruption:G('Interruption','Un signal envoyé par un périphérique au processeur pour prévenir le noyau d’un évènement.',['interruption','interruptions']),
signal:G('Signal','Un message bref envoyé à un processus par le noyau ou un autre processus : arrêter, interrompre, recharger…',['signal','signaux','kill'],null,'kill -l'),
threadnoyau:G('Thread du noyau','Une tâche interne au noyau, qui tourne en mode noyau. ps les affiche entre crochets.',['threads du noyau','thread du noyau','kthreadd']),
root:G('root','Le compte administrateur, qui a tous les droits sur le système.',['root']),
appelsys:G('Appel système','Une demande précise d’un programme au noyau : ouvrir un fichier, lire, écrire, créer un processus…',['appel système','appels système','syscall','table des appels'],'Passer commande au guichet : on ne va pas soi-même dans la réserve.','man 2 syscalls'),
libc:G('Bibliothèque C (libc)','La bibliothèque de base utilisée par presque tous les programmes, qui enveloppe les appels système dans des fonctions ordinaires.',['bibliothèque C','glibc','musl','libc']),
registre:G('Registre','Une toute petite case mémoire à l’intérieur du processeur, la plus rapide de toutes.',['registre','registres']),
errno:G('errno','La variable où la bibliothèque C range le code de la dernière erreur, comme ENOENT (fichier introuvable).',['errno','ENOENT','EINTR']),
strace:G('strace','Un outil qui affiche les appels système d’un programme, avec leurs paramètres et leurs résultats.',['strace','ptrace'],null,'strace -f -p <PID>'),
descripteur:G('Descripteur de fichier','Le petit numéro qu’un processus reçoit en ouvrant un fichier, puis utilise pour le lire ou l’écrire. 0, 1 et 2 sont l’entrée, la sortie et l’erreur standard.',['descripteur','descripteurs','sortie standard'],null,'ls -l /proc/self/fd'),
vfs:G('VFS','La couche du noyau qui présente tous les systèmes de fichiers (ext4, XFS, réseau…) avec les mêmes opérations.',['VFS','lecture de fichier']),
fichier:G('Fichier','Une suite d’octets rangée sous un nom dans l’arborescence.',['fichier','fichiers']),
vdso:G('vDSO','Une petite zone de code que le noyau place dans chaque processus pour répondre à certaines demandes, comme l’heure, sans appel système.',['vDSO']),
ebpf:G('eBPF','Une technique pour exécuter de petits programmes vérifiés à l’intérieur du noyau, utilisée pour observer et filtrer.',['eBPF','bpftrace'])
};
const GMAP={};

/* ---------- term linking ---------- */
const AL=new Map();let TRE;
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function buildTerms(){AL.clear();for(const k in GLOSS)for(const w of GLOSS[k].w)AL.set(w.toLowerCase(),k);
TRE=new RegExp('(?<![\\p{L}\\p{N}_-])('+[...AL.keys()].sort((a,b)=>b.length-a.length).map(w=>reEsc(esc(w))).join('|')+')(?![\\p{L}\\p{N}_])','giu')}buildTerms();
function linkify(text,skip){
  const seen=new Set(skip?[skip]:[]);
  return esc(text).replace(TRE,m=>{const k=AL.get(m.toLowerCase().replace(/&quot;/g,'"'));if(!k||seen.has(k))return m;seen.add(k);return `<button type="button" class="term" data-g="${k}">${m}</button>`});
}
const nodeKey=(les,id)=>{const nn=les.nodes.find(x=>x.id===id);if(nn&&nn.gk!==undefined)return nn.gk;const m=GMAP[les.id];if(m&&m[id])return m[id];const n=les.byId[id];const l=(n&&n.l||'').toLowerCase();if(AL.has(l))return AL.get(l);const mm=(n&&n.l||'').match(TRE);return mm?AL.get(mm[0].toLowerCase()):null};

/* ---------- which shape for which element ---------- */
const BOXY=new Set(['cube','plat','machine','container','server']);
const KMAP={cron:'gear',gestionnairepaquets:'gear',sudo:'gear',comptesysteme:'gear',oom:'gear',processus:'gear',shell:'gear',zombie:'gear',ordonnanceur:'gear',service:'gear',systemd:'gear',pid1:'gear',getty:'gear',disque:'disk',fichier:'doc',cible:'doc',utilisateur:'person',secureboot:'shield'};
const MACH=new Set(['cartemere','materiel','ram']);
for(const les of LS)for(const n of les.nodes){
  const flat=n.h<=.5&&n.w*n.d>=4,key=nodeKey(les,n.id);
  n.gk=key;const k=n.kk||(flat?(MACH.has(key)?'machine':'plat'):(KMAP[key]||'cube'));
  const p=k.split(':');n.kind=p[0];n.kv=p[1];
  if(!BOXY.has(n.kind)&&(n.lp==='top'||n.lp==='side')&&n.l)n.lp='tag';
  if(n.kind==='doc'&&n.h<n.w*.95)n.h=+(n.w*.95).toFixed(2);
  if(n.kind==='person'&&n.h<1.3)n.h=1.3;
  if(n.kind==='gear')n.h=Math.min(n.h,.5);if(n.kind==='disk')n.h=.24;
}
