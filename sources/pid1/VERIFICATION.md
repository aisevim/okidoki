# Vérification du contenu (2026-11-28)
## Ch1 Démarrage — fait
- analogie relais en double supprimée ; systemd-boot + XBOOTLDR ; run-init (initramfs-tools) ; nom de noyau Debian 13 « 6.12.57+deb13-amd64 » (vérifié packages.debian.org) ; pivot_root → leçon isolation ; ls /lib/modules marqué extrait
## Ch2 Noyau — fait
- doublon « ne pas casser l’espace utilisateur » retiré ; sorties lspci/udevadm marquées extrait ; « la plupart des plantages » adouci
## Ch3 Mémoire — fait
- free -h incohérent (used+free+cache > total) corrigé ; dirty_background_ratio vs dirty_ratio précisé (docs.kernel.org vm) ; sorties OOM marquées extrait ; renvoi Docked → leçon isolation ; résumé aligné sur swappiness
## Ch4 Processus — fait
- exec : signaux remis par défaut, setuid ; vmstat : sortie complète (colonnes swap/io manquantes) ; busctl tree : arborescence complète ; état D : wchan nfs_wait_bit_killable contredisait « kill inutile » → io_schedule + note sur les attentes killable
## Ch5 Le shell — fait
- exemples /var/log/auth.log remplacés (Debian 12+ n’installe plus rsyslog : notes de version bookworm) ; journalctl -u nginx (nginx n’écrit pas dans le journal) → access.log ; pip --user (bloqué par PEP 668 sur Debian 12+) → pipx
## Ch6 Fichiers — fait
- lsblk -f marqué extrait ; date de création (crtime) précisée
## Ch7 Stockage — fait
- tailles incohérentes (lsblk 476,9G vs 976 773 168 secteurs = 465,8 Gio ; PFree/VFree LVM) corrigées ; « Fedora » → Fedora Server (Workstation = Btrfs) ; fstrim.timer adouci
## Ch8 Droits et isolation — fait
- date /etc/shadow (20420 ≠ 28/11/2026 → 20785) ; sudo -l (sortie complète « sur portable ») ; renvoi Docked → leçon isolation
## Ch9 Réseau — fait
- sorties ss -ltnp et resolvectl marquées extrait ; reste conforme (adresses fe80 recalculées depuis les MAC, formats nft/ip/nc vérifiés)
## Ch10 Services — fait
- exemple journalctl nginx (nginx écrit ses avertissements dans /var/log/nginx/error.log, pas dans le journal) → service générique ; list-timers : jours de semaine faux (29/11/2026 = dimanche) et colonne ACTIVATES ; CPUQuota=50% (sans espace) ; calendar marqué extrait ; tous les couples jour/date vérifiés
## Ch11 Paquets — fait
- sortie apt install (libssl3t64 déjà présent sur tout système ; présentation différente avec apt 3) ; needrestart marqué extrait ; commandes dnf5 system-upgrade vérifiées (doc dnf5)
## Ch12 Observer — fait
- top : used + free + buff/cache dépassait total → used 3915,7 ; durée du connect() alignée sur ~131 s (tcp_syn_retries=6, cohérent avec le cas concret) ; perf : copy_user_enhanced_fast_string a été remplacé par rep_movs_alternative en 2023 (Linux 6.4), toujours présent dans le 6.12 de Debian ; libz.so.1.3.1 (nom réel sur Debian 13) ; mythe eBPF nuancé (la garantie repose sur le vérificateur)
- colonnes mpstat, sar, vmstat recalculées (sommes = 100 %) ; PSI 4.20, CAP_BPF/CAP_PERFMON, sar toutes les 10 min, ionice idle + BFQ : conformes
## Animations (18) — revues texte et rendu, image par image
- isolation : unshare --pid seul ne suffit pas (il faut --fork, et --mount-proc pour que ps soit juste) → légende corrigée
- zombies : « gestionnaire de session » → « instance systemd de l’utilisateur » (subreaper réel)
- OOM : swappiness « oriente » le choix cache/swap (il ne fixe pas une part)
- autres : chiffres recalculés (heure −4 min / 60 s, tube 64 Kio, bail DHCP T1 à 50 %, code 127, EACCES), aucun chevauchement, thème clair et sombre sans erreur
## Vérification sourcée — Ch1 Démarrage (55 affirmations, tableau Sheets « PID 1 — Vérification sourcée »)
- 41 confirmées, 6 précisées, 8 corrigées : MBR 446 o, efivarfs immuable (non standard seulement), nomodeset, alias runlevel (supprimés dans systemd 258), Requires=, sortie « Created symlink » (apostrophes, v257), ligne Loaded (preset), ExecStop puis SIGTERM
## Vérification sourcée — Ch2 Noyau (30 affirmations, onglet « Ch2 Noyau »)
- 22 confirmées, 3 précisées, 5 corrigées : « (core dumped) » seulement avec systemd-coredump / ulimit -c ; tampon de cat 256 Kio (coreutils 9.7) ; citation Torvalds reformulée (règle des régressions) ; chiffre « fraction de microseconde » retiré ; chargement des modules par systemd-udevd (MODALIAS), pas par le noyau
## Vérification sourcée — Ch3 Mémoire (24 affirmations, onglet « Ch3 Mémoire »)
- 17 confirmées, 4 précisées, 3 corrigées : free « used » = total − available ; ligne OOM complète (shmem-rss, UID, pgtables) ; earlyoom ne lit pas la PSI. Précisions : MGLRU, fallocate/dd, chiffres non sourcés retirés
## Vérification sourcée — Ch4 Processus (26 affirmations, onglet « Ch4 Processus »)
- 15 confirmées, 7 précisées, 4 corrigées : sortie file (BuildID), ls -l libz (lien de 13 octets, taille inventée retirée), idée reçue ptrace/Yama reformulée ; précisions fcntl/flock, état t, CAP_SYS_NICE/RLIMIT_NICE, transition EEVDF, durées non sourcées retirées
## Vérification sourcée — Ch5 Shell (14 affirmations, onglet « Ch5 Shell »)
- 12 confirmées, 2 précisées, 0 corrigée : table de hachage de bash avant le PATH ; sorties de /proc/*/fd marquées extrait. Découpage awk du format combined de nginx vérifié.
## Vérification sourcée — Ch6 Fichiers (12 affirmations, onglet « Ch6 Fichiers »)
- 9 confirmées, 3 précisées : /tmp en tmpfs par défaut depuis Debian 13 ; liens d'un dossier « sur ext4 » ; sorties findmnt marquées extrait (y compris celle du chapitre Démarrage)
## Vérification sourcée — Ch7 Stockage (12 affirmations, onglet « Ch7 Stockage »)
- 7 confirmées, 3 précisées, 2 corrigées : disque sda/sdb harmonisé, extents ajoutés à la sortie de lvextend ; XFS « réduction très limitée », Btrfs par défaut seulement sur Fedora poste de travail
## Vérification sourcée — Ch8 Droits et isolation (12 affirmations, onglet « Ch8 Droits »)
- 6 confirmées, 6 corrigées : umask 0002 des utilisateurs sur Debian 13 (pam_umask usergroups) ; ping sans capacité sur Debian 13 (ping_group_range) ; openSUSE Tumbleweed passé à SELinux (2025) ; drapeaux de ip -br link ; taille de passwd retirée

## Vérification sourcée — Ch9 Réseau (31 affirmations, onglet « Ch9 Réseau »)
- 19 confirmées, 4 précisées, 8 corrigées. Corrections : SO_REUSEPORT (une socket par adresse et port, même UID) ; ss passe par netlink, netstat par /proc/net/tcp ; `ip addr` (extrait, noprefixroute) ; `ip route` (src et metric NetworkManager) ; `ip route get` (ligne cache) ; dig (serveurs de resolv.conf, sans /etc/hosts) ; journal NetworkManager (grep sur l'interface, raison et managed-type ; « request timed out » n'existe pas → ip-config -> failed) ; `nmcli device status` (état traduit en français, colonnes) ; `ip -6 route` (pref medium) ; adresses temporaires et box nuancées.

## Vérification sourcée — Ch10 Services (31 affirmations, onglet « Ch10 Services »)
- 20 confirmées, 5 précisées, 6 corrigées. Corrections : `systemctl list-timers` (systemd écrit les jours en anglais, même en français) ; message bash (espaces de la traduction française) ; `ls -l /etc/localtime` (taille 32) ; `chronyc sources` (serveurs individuels, pas le nom du pool) ; /proc/uptime compte la veille ; correction transversale : en français, `ls -l` écrit « 28 nov.  09:12 » (jour avant le mois, mois aligné), corrigé dans les 11 sorties du cours. Précisions : extraits marqués (`systemctl --failed`, `status`, `list-timers`, curl), ligne « Will run service as unit » de systemd-run, changement d'heure (cron le compense déjà).

## Vérification sourcée — Ch11 Paquets (18 affirmations, onglet « Ch11 Paquets »)
- 11 confirmées, 1 précisée, 6 corrigées. Corrections : `dpkg-deb -I` (extrait, en-tête de l'archive avant les champs) ; sortie d'`apt install` au format d'apt 3.0 (Debian 13) ; `apt-cache depends nginx` (les 7 dépendances réelles) ; `needrestart` (pas de traduction française) ; Ubuntu LTS jusqu'à 15 ans avec Ubuntu Pro et Legacy ; Fedora : `dnf offline reboot` avec DNF 5. Précision : /etc/os-release marqué « # extrait ».

## Vérification sourcée — Ch12 Observer (20 affirmations, onglet « Ch12 Observer »)
- 12 confirmées, 2 précisées, 6 corrigées. Corrections : `vmstat` (en-tête français, colonne gu de procps 4.0.4) ; `uptime` (virgules décimales) ; `free -h` en français (utilisé, libre, partagé, tamp/cache, disponible, « Échange: »), aussi au chapitre Mémoire avec les textes ; `strace -f` (« [pid  3121] », texte de l'erreur) ; délai d'un connect() sans réponse : environ 127 s (tcp_syn_retries = 6) ; `perf top` (points décimaux). Précisions : `grep some /proc/pressure/io`, `iotop` marqué « # extrait ».

## Bilan de la vérification sourcée (12 chapitres)
- 285 affirmations vérifiées : 191 confirmées, 40 précisées, 54 corrigées. Détail par chapitre dans le classeur « PID 1 — Vérification sourcée ».

## Choix d'affichage : sorties en anglais (28/11/2026)
- À la demande d'Apdil, les sorties que la vérification avait passées en français sont affichées en anglais : dates de `ls -l` (« Nov 28 09:12 », 12 sorties), `free -h` (used, free, shared, buff/cache, available, avec les textes du chapitre Mémoire), `uptime` (points décimaux), en-tête de `vmstat`, `nmcli device status` et nom de connexion « Wired connection 1 », message de bash, `apt install` et `apt list` d'apt 3.0.
- Bilan mis à jour : 285 affirmations, 193 confirmées, 41 précisées, 51 corrigées.
- Suite (28/11/2026) : toutes les autres sorties passent aussi en anglais. Concerné : `top`, `df` (6 sorties, colonnes réalignées selon les largeurs minimales de GNU df), `du`, `date`, `timedatectl`, `stat`, `fdisk`, `chage`, `e2fsck`, `visudo -c`, `sudo`, `type`, `jobs`, les messages d'erreur (« No such file or directory », « Permission denied », « Segmentation fault »), les dates du journal, et les virgules décimales (free, LVM, lsblk, iostat, mpstat, sar, strace -c, time). Les textes qui citent ces messages donnent l'anglais, avec la traduction entre parenthèses. Restent en français, volontairement : les messages des applications de l'exemple et les textes saisis par l'utilisateur.

## Nouvelle leçon : « Se connecter à distance : SSH » (29/11/2026, onglet « SSH (nouvelle leçon) »)
- Chapitre Réseau, 4e leçon (35 leçons au total). Fichier `chapters/16-ssh.js` : 5 étapes, cours détaillé, récapitulatif, cas concret (clé d'hôte changée), idées reçues, animation de l'authentification par clé, 7 entrées de glossaire (l'alias `sshd` est retiré de l'entrée « Service »).
- 23 affirmations vérifiées sur les sources d'OpenSSH 10.0p1 (tag V_10_0_P1 : sshconnect.c, sshconnect2.c, ssh-keygen.c, ssh-add.c, auth.c, misc.c, sshd.c, contrib/ssh-copy-id, pages de manuel), les notes de version OpenSSH (9.0, 9.5, 9.8, 10.0), le paquet Debian 1:10.0p1-7+deb13u4 (ssh.service, README.Debian, correctifs debian-config, mention-ssh-keygen-on-keychange, user-group-modes) et la RFC 4252. Toutes les sorties sont reconstituées à partir des chaînes du code source.

## Objectifs et prérequis (29/11/2026)
- Les objectifs des 35 leçons sont reformulés en capacités vérifiables (« À la fin de cette leçon, tu sauras : … »), avec le même nombre d'éléments qu'avant. Chaque commande citée dans un objectif a été vérifiée dans le texte de la leçon.
- Chaque leçon a un champ `pre` (0 à 3 leçons antérieures), affiché sous les étiquettes : « Avant cette leçon : … », avec « ✓ lue » pour les leçons terminées. Seules des leçons placées avant dans le cours sont citées.
