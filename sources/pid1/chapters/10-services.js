/* ================================================================
   10 · Services
   ================================================================ */

L({id:'gerer-un-service',t:'Gérer un service',sub:'Démarrer, surveiller et écrire ses propres services avec systemd.',min:7,lvl:'Intermédiaire',
learn:['Démarrer, arrêter et activer un service avec systemctl','Lire les journaux d’un service avec journalctl','Écrire une unité pour sa propre application','Faire redémarrer automatiquement un service qui plante'],pre:['pid1-et-systemd'],
refs:[['systemd : systemctl(1)','https://man7.org/linux/man-pages/man1/systemctl.1.html'],['systemd : systemd.service(5)','https://man7.org/linux/man-pages/man5/systemd.service.5.html'],['systemd : journalctl(1)','https://man7.org/linux/man-pages/man1/journalctl.1.html'],['systemd : systemd.exec(5)','https://man7.org/linux/man-pages/man5/systemd.exec.5.html']],
wires:[['you','ctl'],['ctl','pid1'],['pid1','app'],['app','jrn'],['unit','pid1']],
nodes:[
N('you',0,0,1,1,1.3,'orange','toi',{kk:'person',gk:'utilisateur'}),
N('ctl',2.8,0,1.6,1.2,1.2,'violet','systemctl',{kk:'term',gk:'systemctl'}),
N('pid1',6.2,0,1.5,1.5,.5,'orange','systemd',{gk:'systemd',s:'PID 1'}),
N('app',9.6,0,1.3,1.3,.5,'teal','monapp',{gk:'service'}),
N('jrn',9.6,3.2,1.1,1.1,1.1,'yellow','journal',{kk:'doc:log',gk:'journald'}),
N('unit',6.2,3.4,1.1,1.1,1.1,'yellow','monapp.service',{kk:'doc',gk:'unite'})],
steps:[
{k:'co',t:'systemctl, la télécommande',show:['you','ctl','pid1','app'],hl:['ctl'],flows:[['you','ctl','req',0],['ctl','pid1','ctl',1],['pid1','app','ctl',2]],
code:sh('$ sudo systemctl restart nginx\n$ systemctl is-active nginx\nactive\n$ systemctl --failed   # extrait\n  UNIT           LOAD   ACTIVE SUB    DESCRIPTION\n● backup.service loaded failed failed Sauvegarde nocturne'),
simple:'systemctl envoie des ordres à systemd : démarrer, arrêter, redémarrer, activer au démarrage.',
p:'systemctl ne démarre rien lui-même : il transmet la demande à systemd (le PID 1), qui lance ou arrête le service, suit ses processus et retient son état. start et stop agissent tout de suite ; enable et disable décident du démarrage automatique ; restart arrête puis relance ; reload demande au service de relire sa configuration sans s’arrêter, s’il le permet.',
more:['systemctl --failed liste les unités en échec : c’est la première chose à regarder sur un serveur après un redémarrage.']},
{k:'me',t:'Lire les journaux',add:['jrn'],hl:['jrn'],flows:[['app','jrn','data']],
code:sh('$ journalctl -u monapp --since "1 hour ago" -p warning\nNov 28 11:02:14 web1 monapp[812]: connexion à la base perdue, nouvel essai dans 5 s\n$ journalctl -u monapp -f'),
simple:'Tout ce qu’un service écrit sur sa sortie est recueilli par journald et se relit avec journalctl.',
p:'systemd branche la sortie standard et la sortie d’erreur de chaque service sur journald, qui les range dans un journal indexé, avec la date, le nom de la machine, l’unité et le PID. journalctl -u filtre par unité, --since par date, -p par gravité, et -f suit le journal en direct, comme tail -f.',
more:['systemctl status affiche aussi les dernières lignes du journal du service, sous son état.']},
{k:'me',t:'Écrire sa propre unité',add:['unit'],hl:['unit'],flows:[['unit','pid1','data']],
code:tx('[Unit]\nDescription=Mon application\nAfter=network-online.target\nWants=network-online.target\n\n[Service]\nUser=monapp\nExecStart=/opt/monapp/bin/monapp --port 8080\nRestart=on-failure\nRestartSec=5\n\n[Install]\nWantedBy=multi-user.target','/etc/systemd/system/monapp.service'),
simple:'Pour faire tourner ton propre programme comme un service, il suffit d’un petit fichier de description.',
p:'Une unité de service tient en quelques lignes. ExecStart donne la commande à lancer, User le compte sous lequel la faire tourner, Restart=on-failure demande de la relancer si elle plante, avec 5 secondes d’attente. WantedBy=multi-user.target permet de l’activer au démarrage. Après avoir créé ou modifié le fichier, systemctl daemon-reload le fait relire par systemd.',
key:'Le programme reste au premier plan : c’est systemd qui le gère, pas besoin de le « démoniser ».',
more:['Type=simple (par défaut) suppose que le service est prêt dès son lancement ; Type=notify attend que le programme le signale lui-même.']},
{k:'ca',t:'Redémarrer automatiquement',set:{app:{s:'relancé'}},bad:['app'],flows:[['app','pid1','bad',0],['pid1','app','ctl',1]],
code:sh('$ sudo systemctl daemon-reload\n$ sudo systemctl enable --now monapp\n$ systemctl status monapp   # extrait\n● monapp.service - Mon application\n     Active: active (running) since Sat 2026-11-28 11:20:03 CET; 2s ago\n   Main PID: 9120 (monapp)'),
simple:'Si le programme s’arrête par erreur, systemd le relance tout seul, et note tout dans le journal.',
p:'systemd surveille le processus principal. S’il se termine en échec, Restart=on-failure le fait relancer après RestartSec. Pour éviter une boucle infinie, systemd arrête d’essayer s’il y a trop de redémarrages rapprochés (5 en 10 secondes par défaut) : le service passe alors en échec. Chaque redémarrage est noté dans le journal.',
more:['systemctl reset-failed remet à zéro le compteur d’échecs d’une unité.']}],
read:[
{s:0,h:'Les commandes de systemctl',b:[
{table:[['Commande','Effet'],['start / stop','démarrer / arrêter maintenant'],['restart','arrêter puis redémarrer'],['reload','relire la configuration sans arrêt (si le service le prévoit)'],['enable / disable','activer / désactiver le démarrage automatique'],['enable --now','activer et démarrer en une commande'],['status','état, processus, dernières lignes du journal'],['is-active, is-enabled','répondre par oui ou non, pratique dans les scripts'],['mask','empêcher totalement le démarrage, même manuel'],['list-units --type=service','tous les services chargés']]},
{note:'Activer (enable) et démarrer (start) sont indépendants. Un service peut être démarré mais pas activé : il ne reviendra pas après un redémarrage de la machine. C’est une source classique de surprise.'}]},
{s:1,h:'Le journal',b:[
'journald collecte les messages de tous les services, du noyau et des programmes qui utilisent syslog. Il les stocke sous forme binaire indexée, ce qui permet des recherches rapides.',
{table:[['Option de journalctl','Effet'],['-u nom','une unité'],['-b, -b -1','le démarrage actuel, le précédent'],['--since, --until','une période : "2026-11-28 10:00", "1 hour ago", today'],['-p err','une gravité minimale : emerg, alert, crit, err, warning, notice, info, debug'],['-f','suivre en direct'],['-o json','sortie structurée, pour un traitement automatique'],['--disk-usage, --vacuum-size=500M','voir et limiter la place occupée']]},
{warn:'Sur certaines distributions, le journal n’est conservé qu’en mémoire et disparaît au redémarrage. Créer le dossier /var/log/journal (ou régler Storage=persistent) le rend permanent.'}]},
{s:2,h:'Écrire une unité',b:[
'Une unité de service se compose de trois sections : [Unit] pour la description et les dépendances, [Service] pour la façon de lancer le programme, [Install] pour l’activation.',
{table:[['Directive','Rôle'],['ExecStart=','la commande à lancer, avec son chemin complet'],['User=, Group=','le compte sous lequel tourner'],['WorkingDirectory=','le dossier courant du service'],['Environment=, EnvironmentFile=','les variables d’environnement'],['Restart=','quand relancer : no, on-failure, always'],['Type=','comment savoir que le service est prêt : simple, exec, notify, forking'],['After=, Wants=','les dépendances, vues au chapitre Démarrage']]},
{code:sh('$ sudo useradd --system --no-create-home --shell /usr/sbin/nologin monapp\n$ sudo systemctl daemon-reload\n$ sudo systemctl enable --now monapp')},
'Ajouter quelques protections coûte peu : NoNewPrivileges=yes, ProtectSystem=strict, PrivateTmp=yes réduisent ce qu’un programme compromis pourrait faire, comme on l’a vu avec systemd-analyze security dans « {@sudo-et-capacites} ».']},
{s:3,h:'Redémarrage automatique et limites',b:[
{table:[['Restart=','Relance si…'],['no (défaut)','jamais'],['on-failure','code de sortie non nul, signal, délai dépassé'],['on-abnormal','signal ou délai dépassé, mais pas un code d’erreur'],['always','toujours, même après un arrêt normal']]},
'La limite de redémarrages se règle avec StartLimitIntervalSec= et StartLimitBurst= dans la section [Unit]. Quand elle est atteinte, le service reste en échec jusqu’à une intervention.',
{note:'systemd peut aussi limiter les ressources d’un service, grâce aux cgroups : MemoryMax=512M, CPUQuota=50%, TasksMax=100. systemd-cgtop montre la consommation de chaque service en temps réel.'}]}],
recap:['systemctl transmet les ordres à systemd : start, stop, restart, reload, enable, disable.','Démarrer et activer au démarrage sont deux choses distinctes ; enable --now fait les deux.','journalctl -u, -b, -p et -f lisent le journal d’un service, d’un démarrage, d’une gravité, en direct.','Une unité de service tient en quelques lignes : ExecStart, User, Restart, WantedBy ; daemon-reload après chaque modification.','Restart=on-failure relance un service en échec, dans la limite de quelques tentatives rapprochées.']});

L({id:'taches-planifiees',t:'Tâches planifiées',sub:'Lancer un programme à heure fixe : cron et les timers systemd.',min:6,lvl:'Débutant',
learn:['Écrire une ligne de crontab','Créer un timer systemd','Rattraper une exécution manquée pendant que la machine était éteinte','Choisir entre cron et un timer'],pre:['gerer-un-service'],
refs:[['Linux : crontab(5)','https://man7.org/linux/man-pages/man5/crontab.5.html'],['systemd : systemd.timer(5)','https://man7.org/linux/man-pages/man5/systemd.timer.5.html'],['systemd : systemd.time(7)','https://man7.org/linux/man-pages/man7/systemd.time.7.html'],['Debian : cron','https://wiki.debian.org/cron']],
wires:[['clk','cron'],['clk','tmr'],['tmr','svc'],['cron','job']],
nodes:[
N('clk',0,1.4,1.3,1.3,1,'violet','horloge',{kk:'clock',gk:'horloge'}),
N('cron',3.4,0,1.2,1.2,.5,'gray','cron',{gk:'cron'}),
N('job',6.8,0,1.1,1.1,1.1,'yellow','crontab',{kk:'doc',gk:'cron'}),
N('tmr',3.4,3,1.1,1.1,1.1,'blue','sauvegarde.timer',{kk:'doc',gk:'timer'}),
N('svc',6.8,3,1.2,1.2,.5,'teal','sauvegarde.service',{gk:'service'})],
steps:[
{k:'co',t:'cron, le classique',show:['clk','cron','job'],hl:['job'],flows:[['clk','cron','ctl',0],['cron','job','req',1]],
code:tx('# min heure jour mois jour-semaine  commande\n30   2     *    *    *             /usr/local/bin/sauvegarde.sh\n*/15 *     *    *    1-5           /usr/local/bin/verifier.sh','crontab -e'),
simple:'cron lance des commandes à des moments décrits par cinq champs : minute, heure, jour, mois, jour de la semaine.',
p:'cron est un service qui se réveille chaque minute et lance les commandes dont l’horaire correspond. Chaque ligne d’une crontab commence par cinq champs : minute, heure, jour du mois, mois, jour de la semaine. * signifie « tous », */15 « toutes les 15 », 1-5 « du lundi au vendredi ». La première ligne lance la sauvegarde chaque nuit à 2 h 30.',
more:['crontab -e modifie ta crontab personnelle, crontab -l l’affiche. Les tâches système sont dans /etc/crontab et /etc/cron.d/.']},
{k:'co',t:'Les timers de systemd',add:['tmr','svc'],hl:['tmr'],flows:[['clk','tmr','ctl',0],['tmr','svc','ctl',1]],
code:tx('[Unit]\nDescription=Sauvegarde nocturne\n\n[Timer]\nOnCalendar=*-*-* 02:30:00\nPersistent=true\nRandomizedDelaySec=10min\n\n[Install]\nWantedBy=timers.target','/etc/systemd/system/sauvegarde.timer'),
simple:'Un timer systemd déclenche un service à l’heure voulue, avec tous les avantages d’un service : journal, limites, dépendances.',
p:'systemd propose ses propres tâches planifiées : un fichier .timer décrit le moment, et déclenche le .service du même nom. OnCalendar utilise une syntaxe lisible (daily, Mon *-*-* 09:00, *-*-* 02:30:00). Le service lancé profite de tout ce que systemd sait faire : journal, compte dédié, limites de ressources, protections.',
more:['systemd-analyze calendar "Mon *-*-* 09:00" vérifie une expression et affiche la prochaine échéance.']},
{k:'me',t:'Rattraper une exécution manquée',hl:['tmr'],code:sh('$ systemctl list-timers sauvegarde.timer   # extrait\nNEXT                        LEFT LAST                        PASSED UNIT             ACTIVATES\nSun 2026-11-29 02:34:11 CET 15h  Sat 2026-11-28 02:31:40 CET 9h ago sauvegarde.timer sauvegarde.service'),
simple:'Si la machine était éteinte à l’heure prévue, un timer avec Persistent=true lance la tâche au démarrage suivant.',
p:'cron a un défaut : si la machine est éteinte à 2 h 30, la sauvegarde n’a pas lieu. Avec Persistent=true, systemd note la dernière exécution et lance la tâche manquée dès le démarrage suivant. RandomizedDelaySec ajoute un délai aléatoire, pour que des centaines de machines ne lancent pas toutes leur sauvegarde à la même seconde. list-timers montre la prochaine et la dernière exécution de chaque timer.',
more:['anacron offre le même rattrapage pour les tâches cron quotidiennes, hebdomadaires et mensuelles.']},
{k:'re',t:'Choisir entre cron et les timers',hl:['cron','tmr'],code:null,
stats:[['cron','simple, universel'],['timers','journal, rattrapage, limites']],
simple:'cron reste simple et partout présent ; les timers sont plus puissants et mieux intégrés au reste de systemd.',
p:'cron est simple, connu de tous, et présent sur presque tous les systèmes Unix. Les timers demandent deux fichiers au lieu d’une ligne, mais apportent le journal intégré (journalctl -u sauvegarde), le rattrapage, la possibilité de lancer la tâche à la main (systemctl start sauvegarde), et les protections des services. Pour une tâche importante sur un serveur, les timers sont en général le meilleur choix.',
more:['De nombreuses tâches de maintenance des distributions sont déjà des timers : systemctl list-timers --all en montre une dizaine sur une installation fraîche.']}],
read:[
{s:0,h:'La syntaxe de cron',b:[
{table:[['Champ','Valeurs','Exemple'],['minute','0 à 59','30'],['heure','0 à 23','2'],['jour du mois','1 à 31','*'],['mois','1 à 12','*'],['jour de la semaine','0 à 7 (0 et 7 = dimanche)','1-5']]},
{table:[['Expression','Signification'],['0 * * * *','au début de chaque heure'],['*/10 * * * *','toutes les 10 minutes'],['0 8 * * 1','le lundi à 8 h'],['0 0 1 * *','le 1er de chaque mois à minuit'],['@reboot','une fois, au démarrage']]},
{warn:'cron lance les commandes avec un environnement très réduit : PATH minimal, pas de variables de ton shell. Utiliser des chemins complets dans les commandes évite le classique « ça marche à la main mais pas dans cron ».'}]},
{s:1,h:'Les timers systemd',b:[
'Un timer est une unité .timer qui déclenche une unité .service du même nom (sauvegarde.timer lance sauvegarde.service). Le service est un service ordinaire, souvent de Type=oneshot : il exécute sa commande puis se termine.',
{table:[['Directive','Exemple','Signification'],['OnCalendar=','daily, weekly, Mon..Fri 08:00','à des dates précises'],['OnBootSec=','15min','un délai après le démarrage'],['OnUnitActiveSec=','1h','un délai après la dernière exécution'],['Persistent=','true','rattraper les exécutions manquées'],['RandomizedDelaySec=','10min','ajouter un délai aléatoire']]},
{code:sh('$ sudo systemctl enable --now sauvegarde.timer\n$ systemd-analyze calendar "Mon..Fri *-*-* 08:00"   # extrait\n  Original form: Mon..Fri *-*-* 08:00\nNormalized form: Mon..Fri *-*-* 08:00:00\n    Next elapse: Mon 2026-11-30 08:00:00 CET')},
{note:'C’est le timer qu’on active (enable), pas le service : c’est lui qui doit démarrer avec la machine.'}]},
{s:2,h:'Rattrapage et dispersion',b:[
'Un portable éteint la nuit ne fait jamais ses tâches de 2 h du matin avec cron. Persistent=true règle le problème : systemd enregistre la date de dernière exécution sur le disque, et au démarrage, lance immédiatement toute tâche dont l’échéance est passée.',
'Sur un parc de serveurs, la dispersion compte autant : si mille machines lancent la même tâche lourde à 02:30:00 pile, elles saturent ensemble le serveur de sauvegarde ou le dépôt de paquets. RandomizedDelaySec étale les départs.']},
{s:3,h:'Que choisir ?',b:[
{table:[['','cron','timers systemd'],['Mise en place','une ligne','deux fichiers'],['Journal','à organiser soi-même','journalctl -u, automatique'],['Tâche manquée','perdue (sauf anacron)','rattrapée avec Persistent='],['Lancer à la main','copier la commande','systemctl start'],['Limites, protections','non','oui, comme tout service'],['Portabilité','tous les Unix','systèmes avec systemd']]},
'Les deux coexistent sans problème. cron reste pratique pour une tâche personnelle rapide ; les timers s’imposent pour les tâches importantes d’un serveur, qu’on veut surveiller et dont on veut l’historique.']}],
recap:['cron lance des commandes selon cinq champs : minute, heure, jour, mois, jour de la semaine.','Un timer systemd déclenche le service du même nom selon OnCalendar, OnBootSec…','Persistent=true rattrape une exécution manquée, RandomizedDelaySec étale les départs.','systemctl list-timers affiche prochaines et dernières exécutions.','cron est simple et universel ; les timers apportent journal, rattrapage et protections.']});
//@@GLOSS
systemctl:G('systemctl','La commande qui pilote systemd : démarrer, arrêter, activer des services, voir leur état.',['systemctl'],null,'systemctl status'),
journald:G('journald, journalctl','Le service qui collecte les journaux du système, et la commande qui permet de les lire.',['journald','journalctl','journaux'],null,'journalctl -u nom -f'),
cron:G('cron','Le service classique qui lance des commandes selon un horaire décrit dans une crontab.',['cron','crontab','anacron'],null,'crontab -l'),
timer:G('Timer systemd','Une unité systemd qui déclenche un service à une date ou après un délai.',['timer','timers','OnCalendar'],null,'systemctl list-timers'),
horloge:G('Horloge','La source de temps du système, qui déclenche aussi les interruptions régulières du noyau.',['horloge'])
