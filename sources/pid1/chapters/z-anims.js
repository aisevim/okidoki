/* ================================================================
   Animations pas à pas du cours détaillé
   Éléments : ['b',id,x,y,w,h,texte,couleur] boîte · ['p',id,cx,cy,texte,couleur] pastille
              ['t',id,x,y,texte,couleur,alignement] texte · ['a',id,x1,y1,x2,y2,couleur] flèche
              ['r',id,x,y,w,h,titre] cadre
   Chaque étape : [légende, {id:{propriétés modifiées}}] ; les changements s’accumulent.
   ================================================================ */

/* ---------- fork et la copie sur écriture ---------- */
ANIM('naissance-processus',4,{t:'fork et la copie sur écriture',h:250,
els:[['r','rp',20,20,140,215,'parent'],['r','rm',190,20,140,215,'mémoire physique'],['r','rc',360,20,140,215,'enfant'],
['a','ap1',145,65,213,65],['a','ap2',145,110,213,110],['a','ap3',145,155,213,155],
['a','ac1',375,65,307,65],['a','ac2',375,110,307,110],['a','ac3',375,155,307,155],
['b','p1',35,50,110,30,'page 1'],['b','p2',35,95,110,30,'page 2'],['b','p3',35,140,110,30,'page 3'],
['b','f1',215,50,90,30,'cadre A'],['b','f2',215,95,90,30,'cadre B'],['b','f3',215,140,90,30,'cadre C'],['b','f4',215,185,90,30,'cadre D','acc'],
['b','c1',375,50,110,30,'page 1'],['b','c2',375,95,110,30,'page 2'],['b','c3',375,140,110,30,'page 3']],
frames:[
['Avant fork : le parent utilise trois pages de mémoire, rangées dans trois cadres de la mémoire physique.',{rc:{o:0},c1:{o:0},c2:{o:0},c3:{o:0},ac1:{o:0},ac2:{o:0},ac3:{o:0},f4:{o:0}}],
['fork crée l’enfant. Le noyau ne copie que les tables de pages : les deux processus pointent vers les mêmes cadres, que le noyau marque en lecture seule.',{rc:{o:1},c1:{o:1},c2:{o:1},c3:{o:1},ac1:{o:1},ac2:{o:1},ac3:{o:1},f1:{c:'ctl'},f2:{c:'ctl'},f3:{c:'ctl'}}],
['L’enfant écrit dans sa page 2. Le cadre B est en lecture seule : le processeur déclenche un défaut de page, et le noyau prend la main.',{c2:{c:'bad'},f2:{c:'bad'},ac2:{c:'bad'}}],
['Le noyau copie le cadre B dans un cadre libre, D, et y fait pointer la page 2 de l’enfant, cette fois en écriture.',{f4:{o:1},ac2:{y2:200,c:'acc'},c2:{c:'acc'},f2:{c:'ctl'}}],
['L’écriture reprend, dans le cadre D. Le parent garde le cadre B intact. Seule la page modifiée a été copiée ; A et C restent partagés.',{c2:{c:'def'},ac2:{c:'def'},f4:{c:'ok'}}]]});

/* ---------- traduction d’adresse et défaut de page ---------- */
ANIM('pages-et-adresses',1,{t:'Une même adresse, deux processus',h:240,
els:[['a','a1',170,58,198,58],['a','a2',330,58,368,86],['a','b1',170,168,198,168],['a','b2',330,168,368,136],
['b','va',20,40,150,36,'A : adresse 0x4000'],['b','vb',20,150,150,36,'B : adresse 0x4000'],
['b','ta',200,40,130,36,'table de A'],['b','tb',200,150,130,36,'table de B'],
['b','m1',370,20,130,32,'cadre 812','dim'],['b','m2',370,70,130,32,'cadre 1047'],['b','m3',370,120,130,32,'cadre 233'],['b','m4',370,170,130,32,'cadre libre','dim'],
['t','mmu',265,224,'la MMU fait ce trajet à chaque accès','dim']],
frames:[
['Deux processus utilisent la même adresse virtuelle, 0x4000. Pour chacun d’eux, ce n’est qu’un numéro dans son propre espace d’adresses.',{ta:{o:0},tb:{o:0},a1:{o:0},a2:{o:0},b1:{o:0},b2:{o:0},mmu:{o:0}}],
['Quand A lit cette adresse, la MMU consulte la table de pages de A : la page virtuelle 0x4000 correspond au cadre physique 1047.',{ta:{o:1},a1:{o:1},a2:{o:1,c:'acc'},va:{c:'acc'},m2:{c:'acc'},mmu:{o:1}}],
['Pour B, la MMU consulte une autre table : la même adresse mène au cadre 233. Aucun des deux ne peut atteindre la mémoire de l’autre.',{tb:{o:1},b1:{o:1},b2:{o:1,c:'ok'},vb:{c:'ok'},m3:{c:'ok'}}],
['B lit maintenant l’adresse 0x9000, qu’il a réservée mais jamais utilisée. Sa table n’associe aucun cadre à cette page : c’est un défaut de page.',{vb:{l:'B : adresse 0x9000',c:'bad'},tb:{c:'bad'},b1:{c:'bad'},b2:{o:0},m3:{c:'def'}}],
['Le noyau prend un cadre libre, le remplit de zéros et l’inscrit dans la table de B. L’instruction reprend comme si de rien n’était.',{m4:{l:'cadre 590',c:'ok'},b2:{o:1,y2:186,c:'ok'},b1:{c:'def'},vb:{c:'ok'},tb:{c:'def'}}]]});

/* ---------- l’ordonnanceur ---------- */
ANIM('ordonnanceur',1,{t:'Un cœur, trois processus',h:250,
els:[['r','q',20,30,250,90,'file des processus prêts'],['r','cpu',330,30,170,90,'cœur 0'],['r','io',20,150,250,80,'en attente du disque'],
['p','A',70,85,'A'],['p','B',145,85,'B'],['p','C',220,85,'C']],
frames:[
['Trois processus sont prêts à calculer, mais il n’y a qu’un cœur. Ils attendent leur tour dans la file.',{}],
['L’ordonnanceur donne le cœur à A pour une courte tranche de temps, de l’ordre de quelques millisecondes.',{A:{x:415,y:80,c:'acc'},B:{x:70},C:{x:145}}],
['La tranche de A est écoulée : une interruption du minuteur rend la main au noyau, qui remet A dans la file et donne le cœur à B.',{A:{x:145,y:85,c:'def'},B:{x:415,y:80,c:'acc'},C:{x:70}}],
['B demande à lire le disque. Il ne peut rien faire en attendant : il s’endort (état D) et libère le cœur, que l’ordonnanceur donne à C.',{B:{x:145,y:195,c:'dim'},C:{x:415,y:80,c:'acc'},A:{x:70}}],
['Le disque a répondu : une interruption réveille B, qui retourne dans la file des prêts. Il n’a consommé aucun temps processeur pendant son attente.',{B:{x:145,y:85,c:'def'}}]]});

/* ---------- le tube ---------- */
ANIM('flux-et-tubes',2,{t:'Ce qui se passe dans a | b',h:210,
els:[['r','buf',150,55,220,90,'tube (tampon du noyau)'],['a','wa',110,100,148,100],['a','rb',372,100,408,100],
['b','pa',20,75,90,50,'a'],['b','pb',410,75,90,50,'b'],
['b','d1',45,86,40,28,'1','dat'],['b','d2',45,86,40,28,'2','dat'],['b','d3',45,86,40,28,'3','dat'],['b','d4',45,86,40,28,'4','dat'],['b','d5',45,86,40,28,'5','dat'],
['t','sa',65,160,'','dim'],['t','sb',455,160,'','dim']],
frames:[
['Le shell a créé le tube puis lancé a et b en même temps. b veut lire, mais le tube est vide : il s’endort en attendant des données.',{d1:{o:0},d2:{o:0},d3:{o:0},d4:{o:0},d5:{o:0},sb:{l:'endormi'}}],
['a écrit ses premières données : elles entrent dans le tampon du tube, et le noyau réveille b.',{d1:{o:1,x:170},d2:{o:1,x:220},sb:{l:''}}],
['b lit les données dans leur ordre d’arrivée : la première entrée dans le tube est la première sortie.',{d1:{x:440,o:0},d2:{x:170}}],
['a écrit plus vite que b ne lit, et le tube se remplit (64 Kio par défaut sous Linux). Quand il est plein, l’écriture de a bloque : a s’endort jusqu’à ce que b fasse de la place.',{d3:{o:1,x:220},d4:{o:1,x:270},d5:{o:1,x:320},pa:{c:'bad'},sa:{l:'bloqué',c:'bad'}}],
['a se termine et ferme son côté du tube. b lit ce qui reste, puis reçoit une fin de fichier : il sait qu’il n’y aura plus rien et se termine à son tour.',{pa:{c:'def',o:.35},sa:{l:'terminé',c:'dim'},pb:{o:.35},d2:{x:440,o:0},d3:{x:440,o:0},d4:{x:440,o:0},d5:{x:440,o:0},sb:{l:'fin de fichier'}}],
['Cas inverse : si b s’arrête le premier (comme head après dix lignes), la prochaine écriture de a dans le tube provoque le signal SIGPIPE, qui arrête a.',{pa:{o:1,c:'bad'},pb:{o:.35},sb:{l:'terminé'},sa:{l:'SIGPIPE',c:'bad'},d1:{x:170,o:1,c:'bad'},wa:{c:'bad'}}]]});

/* ---------- la poignée de main TCP ---------- */
ANIM('sockets',2,{t:'Ouvrir une connexion TCP',h:240,
els:[['b','cli',20,30,120,40,'client'],['b','srv',350,30,150,40,'serveur, port 443'],
['t','sc',80,90,'connect()','dim'],['t','ss',425,90,'à l’écoute','dim'],
['a','syn',140,105,378,120,'req'],['t','tsyn',260,105,'SYN'],
['a','sa',380,145,142,160,'res'],['t','tsa',260,145,'SYN-ACK'],
['a','ack',140,185,378,200,'req'],['t','tack',260,185,'ACK'],
['b','fw',300,94,86,32,'pare-feu','bad']],
frames:[
['Le serveur a appelé listen : son noyau accepte les connexions sur le port 443. Le programme client appelle connect.',{syn:{o:0},tsyn:{o:0},sa:{o:0},tsa:{o:0},ack:{o:0},tack:{o:0},fw:{o:0}}],
['Le noyau du client envoie un segment SYN : « je voudrais ouvrir une connexion ».',{syn:{o:1},tsyn:{o:1},sc:{l:'SYN envoyé'}}],
['Le noyau du serveur répond SYN-ACK : « d’accord, et j’ouvre aussi de mon côté ».',{sa:{o:1},tsa:{o:1},ss:{l:'SYN reçu'}}],
['Le client confirme par ACK. La connexion est établie des deux côtés : connect se termine, et accept pourra la remettre au programme serveur.',{ack:{o:1},tack:{o:1},sc:{l:'établie',c:'ok'},ss:{l:'établie',c:'ok'}}],
['Si rien n’écoute sur ce port, le noyau du serveur répond RST au premier SYN : connect échoue aussitôt avec « Connection refused ».',{sa:{c:'bad'},tsa:{l:'RST',c:'bad'},ack:{o:0},tack:{o:0},sc:{l:'refusée',c:'bad'},ss:{l:'rien n’écoute',c:'bad'}}],
['Si un pare-feu jette les paquets sans répondre, rien ne revient. Le client renvoie son SYN plusieurs fois, en espaçant les essais, puis abandonne : « Connection timed out ».',{sa:{o:0},tsa:{o:0},fw:{o:1},syn:{x2:296,y2:112,c:'bad'},tsyn:{x:215,y:100,l:'SYN… SYN… SYN…',c:'bad'},sc:{l:'délai dépassé',c:'bad'},ss:{l:'rien reçu',c:'dim'}}]]});

/* ---------- la journalisation ---------- */
ANIM('systemes-de-fichiers',2,{t:'Créer un fichier avec un journal',h:250,
els:[['t','mem',20,34,'en mémoire','dim','start'],['r','rj',15,80,235,120,'journal (sur le disque)'],['r','rf',270,80,235,120,'emplacement définitif'],
['p','u1',170,30,'inode'],['p','u2',280,30,'carte des blocs'],['p','u3',400,30,'dossier'],
['p','cm',132,170,'validation (commit)','ok'],
['p','f1',60,130,'inode','ok'],['p','f2',135,130,'carte','ok'],['p','f3',207,130,'dossier','ok'],
['t','cut',388,230,'coupure de courant','bad']],
frames:[
['Créer un fichier modifie plusieurs structures : un inode, la carte des blocs libres, une entrée de dossier. Une coupure entre deux écritures laisserait un mélange incohérent.',{cm:{o:0},f1:{o:0},f2:{o:0},f3:{o:0},cut:{o:0}}],
['D’abord, ext4 écrit ces modifications dans le journal, une zone réservée du disque.',{u1:{x:60,y:130},u2:{x:135,y:130,l:'carte'},u3:{x:207,y:130}}],
['Il écrit ensuite un bloc de validation (commit). À partir de là, l’opération est considérée comme acquise.',{cm:{o:1}}],
['Ensuite seulement, il recopie les modifications à leur emplacement définitif. Ici, une coupure de courant survient au milieu : l’inode et la carte sont à jour, pas le dossier.',{f1:{o:1,x:315},f2:{o:1,x:390},cut:{o:1}}],
['Au redémarrage, ext4 relit le journal : l’opération validée y est complète, il la rejoue. Le système de fichiers est cohérent en quelques secondes, sans vérification complète du disque.',{f3:{o:1,x:462},cut:{o:0}}],
['Si la coupure était survenue avant la validation, ext4 aurait ignoré cette opération incomplète : le fichier n’existerait pas, mais rien ne serait incohérent.',{cm:{o:0},f1:{o:0,x:60},f2:{o:0,x:135},f3:{o:0,x:207},u1:{c:'dim'},u2:{c:'dim'},u3:{c:'dim'}}]]});

/* ---------- liens et suppression ---------- */
ANIM('inodes-et-liens',4,{t:'Quand un fichier disparaît-il vraiment ?',h:230,
els:[['a','a1',170,57,228,80],['a','a2',170,117,228,100],['a','a3',350,90,398,90],['a','pa',290,172,290,124,'ctl'],
['b','n1',20,40,150,34,'rapport.txt'],['b','n2',20,100,150,34,'archive/rapport.txt'],
['b','ino',230,60,120,60,'inode 1234|liens : 2'],['b','blk',400,60,100,60,'blocs|de données'],
['b','proc',215,174,150,34,'processus 812','ctl']],
frames:[
['Deux noms pointent vers le même inode : son compteur de liens vaut 2. Le processus 812 a aussi ce fichier ouvert.',{}],
['rm rapport.txt retire un nom du dossier. Le compteur passe à 1 : les données restent accessibles par l’autre nom.',{n1:{c:'bad',o:.3},a1:{o:0},ino:{l:'inode 1234|liens : 1'}}],
['rm sur le dernier nom : le compteur tombe à 0. Plus aucun nom, mais le processus a encore le fichier ouvert : le noyau garde l’inode et les blocs, et df compte toujours cet espace.',{n2:{c:'bad',o:.3},a2:{o:0},ino:{l:'inode 1234|liens : 0',c:'acc'},blk:{c:'acc'}}],
['Le processus ferme le fichier, ou se termine. Plus de nom, plus d’ouverture : l’inode et les blocs sont libérés.',{proc:{o:.3},pa:{o:0},a3:{o:0},ino:{c:'dim',o:.3},blk:{c:'dim',o:.3}}]]});

/* ---------- trouver une commande ---------- */
ANIM('le-shell',2,{t:'Comment bash trouve htop',h:240,
els:[['b','cmd',20,12,180,32,'commande : htop','acc'],
['r','r1',10,60,500,70,'dans le shell'],['b','al',25,84,140,34,'alias'],['b','fn',190,84,140,34,'fonction'],['b','pr',355,84,140,34,'primitive'],
['r','r2',10,145,500,80,'dossiers du PATH, dans l’ordre'],['b','d1',25,175,140,34,'/usr/local/bin'],['b','d2',190,175,140,34,'/usr/bin'],['b','d3',355,175,140,34,'/bin']],
frames:[
['Tu tapes htop. Avant de lancer quoi que ce soit, bash doit trouver ce que désigne ce mot.',{}],
['Il cherche d’abord un alias de ce nom, puis une fonction du shell : il n’y en a pas.',{al:{c:'bad',l:'alias : non'},fn:{c:'bad',l:'fonction : non'}}],
['Il vérifie ensuite si c’est une primitive, comme cd ou echo : htop n’en est pas une.',{pr:{c:'bad',l:'primitive : non'}}],
['Il parcourt alors les dossiers du PATH, de gauche à droite. /usr/local/bin ne contient pas de fichier htop.',{d1:{c:'bad'}}],
['Dans /usr/bin, il trouve htop, un fichier exécutable : la recherche s’arrête là. bash retient cet emplacement pour la prochaine fois.',{d2:{c:'ok',l:'/usr/bin/htop'},cmd:{c:'ok'}}],
['/bin n’est jamais consulté. Si aucun dossier ne contenait htop, bash afficherait « command not found » et renverrait le code 127.',{d3:{c:'dim'}}]]});

/* ---------- la décision du noyau sur les droits ---------- */
ANIM('permissions',1,{t:'alice peut-elle écrire dans rapport.txt ?',h:230,
els:[['b','req',20,15,200,36,'alice veut écrire','acc'],['b','file',240,15,260,36,'rw- r-- ---   bob   compta'],
['b','ow',20,85,150,50,'propriétaire ?|bob'],['b','gr',185,85,150,50,'groupe ?|compta'],['b','ot',350,85,150,50,'les autres|---'],
['b','res',130,165,260,40,'','bad']],
frames:[
['alice, membre du groupe compta, veut écrire dans rapport.txt. Le fichier appartient à bob et au groupe compta, avec les droits rw- r-- ---.',{res:{o:0}}],
['Le noyau compare d’abord l’UID d’alice à celui du propriétaire : ce n’est pas bob. La première catégorie ne s’applique pas.',{ow:{c:'bad',l:'propriétaire ?|bob : non'}}],
['Il compare ensuite les groupes d’alice au groupe du fichier : alice est dans compta. C’est cette catégorie, et elle seule, qui va décider.',{gr:{c:'acc',l:'groupe ?|compta : oui'},ot:{c:'dim',l:'les autres|non consultés'}}],
['Le groupe a r-- : la lecture est permise, pas l’écriture. Le noyau refuse avec l’erreur EACCES (« Permission denied »).',{res:{o:1,l:'écriture refusée : EACCES'}}],
['Pour root, ces vérifications sont contournées : il dispose de la capacité CAP_DAC_OVERRIDE, qui passe outre les droits de lecture et d’écriture.',{req:{l:'root veut écrire'},ow:{c:'dim',l:'propriétaire ?|—'},gr:{c:'dim',l:'groupe ?|—'},res:{c:'ok',l:'autorisé : CAP_DAC_OVERRIDE'}}]]});

/* ---------- récupérer de la mémoire ---------- */
ANIM('cache-swap-oom',2,{t:'Quand la mémoire vient à manquer',h:240,
els:[['r','ram',15,40,490,85,'mémoire vive'],['b','pg',20,65,160,40,'programmes','acc'],['b','ca',180,65,220,40,'cache','res'],['b','fr',400,65,100,40,'libre','dim'],
['r','swp',15,150,250,70,'swap (sur le disque)'],['b','sw',25,175,0,32,'','ctl'],['b','kl',300,170,200,40,'OOM killer : SIGKILL','bad']],
frames:[
['La mémoire se partage entre les programmes, le cache des fichiers et un peu de mémoire libre. Un cache bien rempli est normal : c’est de la mémoire qui sert.',{sw:{o:0},kl:{o:0}}],
['Un programme demande beaucoup de mémoire. Le noyau lui donne d’abord la mémoire libre.',{pg:{w:260},ca:{x:280},fr:{x:500,w:0,o:0}}],
['Plus de mémoire libre : le noyau en récupère, surtout dans le cache, en commençant par les pages les moins récemment utilisées. Elles pourront être relues sur le disque si besoin.',{pg:{w:360},ca:{x:380,w:120}}],
['Le noyau écrit aussi dans le swap des pages de programmes peu utilisées, pour libérer leurs cadres. Le réglage swappiness oriente le choix entre vider le cache et écrire dans le swap.',{pg:{w:420},ca:{x:440,w:60},sw:{o:1,w:150,l:'pages peu utilisées'}}],
['La demande continue alors que le swap est plein, ou absent : le noyau ne peut plus rien récupérer. L’OOM killer choisit un processus et le tue avec SIGKILL.',{pg:{c:'bad'},sw:{w:230,l:'swap plein'},kl:{o:1}}],
['La mémoire du processus tué est libérée d’un coup, et la machine repart. Le journal du noyau garde la trace de ce choix.',{pg:{w:200,c:'acc'},ca:{x:220,w:80},fr:{x:300,w:200,o:1},sw:{w:120,l:'pages en swap'},kl:{o:.35}}]]});

/* ---------- zombies et orphelins ---------- */
ANIM('pid1-et-systemd',1,{t:'Zombies et orphelins',h:220,
els:[['a','l1',240,51,150,93],['a','l2',200,113,318,113],['a','l3',300,51,385,93,'acc'],
['b','p1',190,15,140,36,'PID 1 (systemd)'],['b','par',50,95,150,36,'parent 400'],['b','ch',320,95,150,36,'enfant 401'],
['t','tc',395,160,'','dim']],
frames:[
['Le processus 400 a lancé un enfant, le 401. Chaque processus connaît son parent (son PPID).',{l3:{o:0}}],
['L’enfant se termine. Sa mémoire est libérée, mais son entrée reste dans la table des processus avec son code de sortie : c’est un zombie (état Z).',{ch:{l:'401 (zombie)',c:'dim'},tc:{l:'attend que son parent lise son code'}}],
['Le parent appelle wait : il lit le code de sortie, et le noyau efface enfin l’entrée. Un zombie dure tant que son parent ne fait pas ce travail.',{ch:{o:0},l2:{o:0},tc:{l:''}}],
['Autre cas : cette fois, c’est le parent 400 qui se termine avant son enfant.',{ch:{o:1,l:'enfant 401',c:'def'},l2:{o:1},par:{c:'bad',l:'parent 400 terminé'}}],
['L’enfant devient orphelin. Le noyau le rattache à PID 1 (ou à un processus déclaré « subreaper », comme l’instance systemd de l’utilisateur).',{par:{o:0},l1:{o:0},l2:{o:0},l3:{o:1},ch:{c:'acc'}}],
['Quand cet enfant se termine à son tour, PID 1 appelle wait pour lui. C’est l’une des tâches du premier processus : empêcher les zombies orphelins de s’accumuler.',{ch:{l:'401 terminé',c:'dim',o:.35},l3:{o:.35},p1:{c:'ok'}}]]});

/* ---------- rattraper une tâche manquée ---------- */
ANIM('taches-planifiees',2,{t:'La nuit où le portable était éteint',h:240,
els:[['a','line',40,120,492,120,'dim'],['b','off',40,96,293,24,'machine éteinte','dim'],
['t','h0',40,142,'0 h','dim'],['t','h1',132,142,'2 h 30','dim'],['t','h2',333,142,'8 h','dim'],['t','h3',480,142,'12 h','dim'],
['p','ev',132,70,'sauvegarde prévue','acc'],['a','evl',132,84,132,94,'acc'],
['t','lc',10,186,'cron','def','start'],['t','lt',10,226,'timer','def','start'],
['p','pc',132,180,'perdue','bad'],['p','last',170,220,'dernière : hier, 2 h 30','dim'],['p','pt',345,220,'lancée à 8 h','ok']],
frames:[
['Une sauvegarde est prévue chaque nuit à 2 h 30. Cette nuit, le portable est resté éteint jusqu’à 8 h.',{pc:{o:0},last:{o:0},pt:{o:0}}],
['Avec cron : à 2 h 30, cron ne tourne pas, puisque la machine est éteinte. Au démarrage, il ne regarde que les échéances à venir : la sauvegarde de cette nuit est perdue.',{pc:{o:1}}],
['Avec un timer et Persistent=true : systemd a noté sur le disque la date de la dernière exécution.',{last:{o:1}}],
['Au démarrage, à 8 h, il compare : une échéance est passée depuis. Il lance la sauvegarde immédiatement, et l’historique l’enregistre dans le journal.',{pt:{o:1},last:{o:.4}}]]});
