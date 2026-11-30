/* ================================================================
   Compléments et animations des leçons ajoutées
   ================================================================ */

PLUS('pilotes-et-peripheriques',{
analogy:[0,'Un pilote est un interprète. Le noyau ne parle qu’une langue, « envoie ce paquet », « lis ce bloc », et chaque pilote la traduit dans la langue propre à un appareil. Changer d’appareil, c’est changer d’interprète, pas de langue.'],
cas:{h:'La carte Wi-Fi n’apparaît pas',b:[
'Après l’installation, aucun réseau Wi-Fi n’est proposé. La carte est-elle reconnue, son pilote est-il chargé, lui manque-t-il quelque chose ? On remonte du matériel jusqu’à l’interface.',
{steps:['Lister les interfaces réseau : ip -br link. Aucune interface wl… n’apparaît.','Chercher la carte sur le bus : lspci -k | grep -A3 -i network. Elle est bien là, avec le module iwlwifi indiqué, mais sans ligne « Kernel driver in use ».','Lire ce qu’en dit le noyau : journalctl -k | grep -i iwlwifi. Le micrologiciel n’a pas été trouvé.','Installer le paquet de micrologiciels : sur Debian, sudo apt install firmware-iwlwifi (composant non-free-firmware, présenté dans la leçon « {@paquets-et-depots} ») ; ailleurs, linux-firmware.','Recharger le pilote : sudo modprobe -r iwlwifi, puis sudo modprobe iwlwifi.','Vérifier : ip -br link montre maintenant wlp2s0.']},
{code:sh('$ journalctl -k | grep -i iwlwifi | tail -2\niwlwifi 0000:02:00.0: Direct firmware load for iwlwifi-cc-a0-77.ucode failed with error -2\niwlwifi 0000:02:00.0: no suitable firmware found!')},
'L’erreur -2 est ENOENT, « fichier introuvable », la même que dans la leçon sur les appels système : le pilote a cherché son micrologiciel dans /lib/firmware et ne l’a pas trouvé.']},
myths:[['Sous Linux, il faut installer ses pilotes comme sous Windows.','La plupart sont livrés avec le noyau et se chargent seuls ; seuls quelques micrologiciels et pilotes propriétaires s’installent à part.'],['Un pilote est un programme qu’on voit dans ps.','C’est du code du noyau, chargé comme module : lsmod le montre, pas ps.'],['/dev contient les périphériques eux-mêmes.','Ce sont des fichiers spéciaux : les lire ou les écrire, c’est s’adresser au pilote.']]});

PLUS('threads-et-ipc',{
analogy:[0,'Les threads d’un processus sont comme plusieurs cuisiniers dans une même cuisine : ils partagent le plan de travail et les ingrédients, ce qui va vite, mais deux d’entre eux peuvent attraper le même bol. Deux processus, ce sont deux cuisines séparées, qui se passent les plats par un passe-plat.'],
cas:{h:'Un service occupe 400 % du processeur',b:[
'top montre un service Java à 400 %. Est-ce normal, parce qu’il travaille sur quatre cœurs, ou un thread tourne-t-il en boucle ? La vue par thread répond.',
{steps:['Repérer le processus : top, puis noter son PID (ici 2310).','Afficher ses threads : top -H -p 2310. Un seul thread, worker-3, est à 100 % depuis longtemps ; les autres sont presque inactifs.','Noter le TID de ce thread (2313) et le convertir en hexadécimal : printf "%x\\n" 2313 donne 909.','Pour Java, jstack 2310 affiche la pile de chaque thread : celui qui porte nid=0x909 est le coupable, et sa pile montre la fonction qui boucle.','Pour un programme natif, sudo perf top -t 2313 montre les fonctions où ce thread passe son temps.']},
{code:sh('$ top -H -b -n1 -p 2310 | tail -n +7 | head -4   # extrait\n    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n   2313 app       20   0 4182340 812004  21300 R  99.7   2.5  41:12.08 worker-3\n   2311 app       20   0 4182340 812004  21300 S   1.3   2.5   0:52.17 worker-1\n   2312 app       20   0 4182340 812004  21300 S   0.7   2.5   0:48.90 worker-2')},
'Quatre threads à 100 % chacun auraient signifié un service très occupé, ce qui peut être normal. Un seul thread à 100 % pendant des heures signale presque toujours une boucle infinie.']},
myths:[['Un thread est un petit processus.','Pour le noyau, c’est une tâche comme une autre, qui partage la mémoire de son processus au lieu d’en recevoir une copie.'],['Plus de threads, c’est toujours plus rapide.','Au-delà du nombre de cœurs, les threads se partagent le processeur, et les verrous les font attendre.'],['Un programme ordinaire voit la mémoire des autres programmes.','Chacun a sa mémoire. Seuls les outils de débogage (gdb, strace) y accèdent, par ptrace : sur un processus du même utilisateur, et si le réglage Yama (ptrace_scope) le permet.']]});

PLUS('heure-du-systeme',{
analogy:[1,'Le noyau compte le temps comme un chronomètre lancé le 1er janvier 1970 : il ne connaît que des secondes. Le fuseau horaire est une table de conversion qu’on consulte au moment de lire l’heure, comme on convertit des euros en dollars au moment de payer.'],
cas:{h:'Une machine virtuelle a trois minutes de retard',b:[
'Les connexions à l’annuaire de l’entreprise échouent depuis une machine virtuelle, avec une erreur d’horloge. Son heure est en retard de trois minutes et continue de dériver.',
{steps:['Vérifier l’état : timedatectl affiche « System clock synchronized: no », alors que « NTP service: active ».','Regarder les serveurs : chronyc sources. Tous sont marqués ^? et la colonne Reach vaut 0 : aucune réponse.','Chercher pourquoi : le pare-feu de l’entreprise bloque le port UDP 123 vers Internet, et impose des serveurs de temps internes.','Déclarer ces serveurs dans la configuration de chrony (/etc/chrony/chrony.conf sur Debian, /etc/chrony.conf sur Fedora) : server ntp1.intranet.exemple.fr iburst.','Redémarrer le service (chrony sur Debian, chronyd sur Fedora), puis corriger l’écart tout de suite : sudo chronyc makestep.','Contrôler : chronyc tracking et timedatectl.']},
{code:sh('$ chronyc sources   # extrait\nMS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n^? 192.0.2.10                    0    7     0     -     +0ns[   +0ns] +/-    0ns\n$ sudo chronyc makestep\n200 OK')},
'makestep fait sauter l’horloge en une fois, ce qu’on évite d’habitude ; c’est justifié ici, puisque l’écart bloque déjà les connexions.']},
myths:[['Linux garde l’heure locale.','Il compte en UTC ; l’heure locale n’est qu’un calcul fait à l’affichage.'],['Au changement d’heure, l’horloge du système avance ou recule.','Elle continue en UTC ; seul le résultat de la conversion change.'],['Une fois réglée, l’heure reste juste.','Le quartz dérive de quelques secondes par jour : sans NTP, l’écart grandit.']]});

/* ---------- animation : interrogation, DMA et interruption ---------- */
ANIM('pilotes-et-peripheriques',3,{t:'Recevoir un paquet sans gaspiller le processeur',h:250,
els:[['a','poll',170,46,348,46,'req'],['a','pollr',348,64,172,64,'dim'],['a','irq',348,58,172,58,'ctl'],['a','dma',425,82,348,158,'dat'],
['b','cpu',20,30,150,50,'processeur'],['b','nic',350,30,150,50,'carte réseau'],['b','ram',175,160,170,56,'mémoire'],
['t','cs',95,105,'','dim'],['p','pkt',425,108,'paquet','dat']],
frames:[
['Un paquet va arriver sur la carte réseau. Comment le processeur saura-t-il qu’il est là ?',{poll:{o:0},pollr:{o:0},irq:{o:0},dma:{o:0},pkt:{o:0}}],
['Première idée, l’interrogation : le processeur demande sans cesse à la carte si quelque chose est arrivé. La plupart du temps, la réponse est non, et ce temps est perdu.',{poll:{o:1},pollr:{o:1},cpu:{c:'bad'},cs:{l:'occupé à demander',c:'bad'}}],
['Avec les interruptions, le processeur fait autre chose pendant ce temps. Le paquet arrive sur la carte.',{poll:{o:0},pollr:{o:0},cpu:{c:'def'},cs:{l:'travaille ailleurs',c:'ok'},pkt:{o:1}}],
['La carte copie elle-même le paquet dans la mémoire, à l’endroit que le pilote lui a indiqué : c’est le DMA. Le processeur n’y participe pas.',{dma:{o:1},pkt:{x:260,y:188,o:0},ram:{l:'mémoire : paquet reçu',c:'dat'}}],
['Une fois la copie terminée, la carte envoie une interruption. Le processeur suspend sa tâche, passe en mode noyau et exécute le gestionnaire du pilote.',{dma:{o:0},irq:{o:1},cpu:{c:'acc',l:'processeur : pilote'},cs:{l:'interrompu',c:'acc'}}],
['Le pilote note l’arrivée du paquet et rend la main ; le reste du traitement viendra un peu plus tard. Le processeur reprend ce qu’il faisait.',{irq:{o:0},cpu:{c:'def',l:'processeur'},cs:{l:'travaille ailleurs',c:'ok'}}]]});

/* ---------- animation : la situation de concurrence ---------- */
ANIM('threads-et-ipc',1,{t:'Deux threads, un compteur',h:230,
els:[['a','a1',250,148,90,62,'res'],['a','a2',270,148,430,62,'res'],
['b','t1',20,20,140,40,'thread 1'],['b','t2',360,20,140,40,'thread 2'],['b','lk',215,23,90,34,'verrou','acc'],['b','mem',175,150,170,50,'compteur : 41','dat'],
['t','r1',20,92,'','dim','start'],['t','r2',462,92,'','dim']],
frames:[
['Deux threads du même processus veulent chacun ajouter 1 au même compteur, qui vaut 41.',{a1:{o:0},a2:{o:0},lk:{o:0}}],
['Thread 1 lit la valeur : 41. Avant qu’il ait écrit son résultat, thread 2 lit aussi : 41.',{a1:{o:1},a2:{o:1},r1:{l:'a lu 41'},r2:{l:'a lu 41'}}],
['Chacun calcule 41 + 1 = 42, de son côté.',{a1:{o:0},a2:{o:0},r1:{l:'calcule 42'},r2:{l:'calcule 42'}}],
['Thread 1 écrit 42, puis thread 2 écrit 42 par-dessus. Deux additions ont eu lieu, mais le compteur n’a augmenté que d’une : une modification est perdue.',{a1:{o:1,x:90,y:62,x2:250,y2:148,c:'req'},a2:{o:1,x:430,y:62,x2:270,y2:148,c:'req'},mem:{l:'compteur : 42',c:'bad'},r1:{l:'écrit 42'},r2:{l:'écrit 42'}}],
['Recommençons avec un verrou. Thread 1 le prend, lit 41 et écrit 42. Pendant ce temps, thread 2 attend son tour.',{a2:{o:0},a1:{c:'req'},lk:{o:1,l:'verrou : 1'},t1:{c:'acc'},t2:{c:'dim'},mem:{l:'compteur : 42',c:'dat'},r1:{l:'lit 41, écrit 42'},r2:{l:'attend'}}],
['Thread 1 rend le verrou. Thread 2 le prend, lit 42 et écrit 43. Chaque addition est comptée.',{a1:{o:0},a2:{o:1},lk:{l:'verrou : 2'},t1:{c:'def'},t2:{c:'acc'},mem:{l:'compteur : 43',c:'ok'},r1:{l:''},r2:{l:'lit 42, écrit 43'}}]]});

/* ---------- animation : horloge réelle et horloge monotone ---------- */
ANIM('heure-du-systeme',3,{t:'Mesurer une durée pendant que l’heure change',h:210,
els:[['t','tr',130,22,'CLOCK_REALTIME','dim'],['t','tm',390,22,'CLOCK_MONOTONIC','dim'],
['b','real',20,32,220,50,'heure : 10:00:00'],['b','mono',280,32,220,50,'monotone : 5 000 s'],
['t','ev',260,118,'','bad'],
['b','rr',20,140,220,50,'durée mesurée : ?'],['b','rm',280,140,220,50,'durée mesurée : ?']],
frames:[
['Un programme veut mesurer la durée d’une sauvegarde. Au départ, il note la valeur des deux horloges.',{rr:{o:0},rm:{o:0}}],
['Trente secondes plus tard, chrony démarre et constate que l’horloge avance de cinq minutes. Au démarrage, il corrige d’un coup : l’heure recule de cinq minutes.',{real:{l:'heure : 09:55:30',c:'bad'},mono:{l:'monotone : 5 030 s'},ev:{l:'correction NTP : − 5 min'}}],
['Trente secondes après, la sauvegarde se termine. L’heure affiche 09:56:00 ; l’horloge monotone, elle, a simplement avancé de 60 secondes.',{real:{l:'heure : 09:56:00',c:'def'},mono:{l:'monotone : 5 060 s'},ev:{l:''}}],
['Avec l’heure, la durée calculée vaut − 4 minutes : absurde. Avec l’horloge monotone, elle vaut 60 secondes, la vraie valeur.',{rr:{o:1,l:'durée : − 4 min',c:'bad'},rm:{o:1,l:'durée : 60 s',c:'ok'}}]]});
