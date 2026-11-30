/* Chapitre 5 · Réseau des conteneurs — cours détaillé de bridge-veth et publier-port
   Sources : man7.org veth(4) ; docs.docker.com (network overview, bridge driver, port publishing, packet filtering and
   firewalls, Dockerfile EXPOSE, Compose networking) ; netfilter iptables-extensions ; docs.kernel.org nf_conntrack-sysctl ;
   kubernetes.io network plugins. Tests réels : Docker 29.9.3, iptables, iproute2, conntrack, ethtool, un client simulé
   dans un namespace réseau séparé (10.99.0.2) qui joue le rôle d’une autre machine. */

X('bridge-veth',{
learn:['Expliquer pourquoi un conteneur neuf ne peut parler à personne','Décrire le rôle d’une paire veth et du bridge docker0, et les retrouver avec ip et bridge','Suivre un paquet d’un conteneur à l’autre, puis vers Internet grâce au NAT','Créer un réseau Docker où les conteneurs se trouvent par leur nom'],
pre:['namespaces','ip-ports','nat-pare-feu'],
refs:[['Linux : veth(4)','https://man7.org/linux/man-pages/man4/veth.4.html'],['Docker : networking overview','https://docs.docker.com/engine/network/'],['Docker : bridge network driver','https://docs.docker.com/engine/network/drivers/bridge/'],['Docker : packet filtering and firewalls','https://docs.docker.com/engine/network/packet-filtering-firewalls/'],['netfilter : iptables-extensions (MASQUERADE, SNAT)','https://ipset.netfilter.org/iptables-extensions.man.html'],['Noyau Linux : nf_conntrack sysctl','https://docs.kernel.org/networking/nf_conntrack-sysctl.html'],['Kubernetes : Network Plugins','https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/']],
read:[
{s:0,h:'Isolé, et coupé du monde',b:[
'Un conteneur reçoit son propre namespace réseau ({@namespaces}). Tout neuf, ce namespace ne contient qu’une interface : lo, la boucle locale. Le conteneur ne peut parler à personne, pas même à la machine hôte.',
'Docker permet de garder cet état avec --network none. Liste réelle des interfaces vues depuis un tel conteneur :',
{code:sh('$ docker run --rm --network none base:1.0 sh -c \'cat /proc/net/dev | tail -n +3 | cut -d: -f1\'\n    lo')},
'Pour relier le conteneur au reste du monde, Docker a besoin de trois pièces, que la suite de la leçon détaille :',
{table:[['Pièce','Rôle'],['une paire veth','un câble virtuel entre le conteneur et l’hôte'],['un bridge (docker0)','un commutateur virtuel qui relie tous ces câbles'],['une règle NAT','pour sortir vers Internet avec l’adresse de l’hôte']]}]},
{s:1,h:'La paire veth',b:[
'Une interface veth (virtual Ethernet) existe toujours par paire : ce qui entre par un bout ressort par l’autre, comme sur un câble. On place un bout dans le namespace du conteneur, où il s’appelle eth0, et l’autre reste sur l’hôte, sous un nom en vethXXXXXXX.',
{code:sh('# côté conteneur\n$ sudo nsenter -t <PID> -n ip -br link\nlo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>\neth0@if95        UP             fa:c0:51:f8:9b:49 <BROADCAST,MULTICAST,UP,LOWER_UP>\n# côté hôte\n$ ip -br link | grep veth\nveth8d030cf@if2  UP             86:97:d8:62:c6:8e <BROADCAST,MULTICAST,UP,LOWER_UP>')},
'Le suffixe @if95 donne le numéro de l’interface à l’autre bout du câble. ethtool le donne aussi, sous le nom peer_ifindex :',
{code:sh('$ sudo nsenter -t <PID> -n ethtool -S eth0 | head -2\nNIC statistics:\n     peer_ifindex: 95\n$ bridge link | grep ^95\n95: veth8d030cf@ifb0: … master docker0 state forwarding …')},
{note:'On crée une paire à la main avec ip link add <nom1> type veth peer name <nom2>, puis on en déplace un bout dans un namespace avec ip link set <nom> netns <namespace>.'}]},
{s:2,h:'Le bridge docker0',b:[
'Tous les bouts côté hôte sont branchés sur docker0, un bridge : l’équivalent logiciel d’un commutateur (switch). Comme un switch physique, il apprend quelle adresse MAC se trouve derrière chacun de ses ports, puis envoie chaque trame au bon port.',
{code:sh('$ ip -4 -br addr show docker0\ndocker0          UP             172.17.0.1/16\n$ bridge link\n95: veth8d030cf@ifb0: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 master docker0 state forwarding priority 32 cost 2\n96: vethad4a9c3@ifb0: <BROADCAST,MULTICAST,UP,LOWER_UP,M-DOWN> mtu 1500 master docker0 state forwarding priority 32 cost 2\n$ bridge fdb show br docker0 | grep -v permanent\nfa:c0:51:f8:9b:49 dev veth8d030cf master docker0\nfe:96:52:30:ca:55 dev vethad4a9c3 master docker0')},
{table:[['Élément','Sens'],['172.17.0.0/16','le réseau du bridge par défaut ; chaque conteneur y reçoit une adresse'],['172.17.0.1','l’adresse de docker0 lui-même : la passerelle des conteneurs'],['master docker0','ce bout de veth est branché sur le bridge'],['bridge fdb','les adresses MAC apprises : fa:c0:51:f8:9b:49 est l’eth0 du conteneur web, derrière veth8d030cf']]},
{code:sh('$ docker network inspect bridge --format \'{{json .IPAM.Config}}\'\n[{"Subnet":"172.17.0.0/16","Gateway":"172.17.0.1"}]')},
'Les réglages du bridge par défaut, comme son adresse (option bip), se changent dans le fichier de configuration du service Docker, daemon.json. Sur la machine de test, les interfaces ont un MTU de 1500 octets, la taille maximale d’un paquet Ethernet ({@ip-ports}).']},
{s:3,h:'web parle à api',b:[
'Dans le conteneur, la table de routage dit que le réseau 172.17.0.0/16 est joignable directement par eth0, et que tout le reste passe par la passerelle 172.17.0.1 :',
{code:sh('$ sudo nsenter -t <PID> -n ip route\ndefault via 172.17.0.1 dev eth0\n172.17.0.0/16 dev eth0 proto kernel scope link src 172.17.0.2')},
'Pour joindre api (172.17.0.3), web trouve d’abord son adresse MAC par ARP, une question diffusée sur le bridge, puis envoie le paquet. Il sort par la veth de web, traverse docker0 et ressort par la veth d’api. Tout se passe dans le noyau de l’hôte, sans toucher au réseau physique. Essai réel :',
{code:sh('$ docker run --rm base:1.0 sh -c \'busybox ping -c 1 172.17.0.3; busybox arp -n\'\n64 bytes from 172.17.0.3: seq=0 ttl=64 time=0.115 ms\n? (172.17.0.3) at fe:96:52:30:ca:55 [ether]  on eth0')},
'La réponse ARP donne fe:96:52:30:ca:55 : c’est bien l’adresse apprise par le bridge derrière la veth d’api.',
{warn:'Sur le bridge par défaut, les conteneurs ne se trouvent pas par leur nom, seulement par leur adresse IP. L’ancienne option --link, qui le permettait, est présentée comme obsolète par la documentation : on crée plutôt un réseau (étape 6).'},
'Un réseau peut aussi interdire aux conteneurs de se parler entre eux avec l’option com.docker.network.bridge.enable_icc=false (vrai par défaut). Essai réel : sur un tel réseau, une requête d’un conteneur vers un autre expire.']},
{s:4,h:'Sortir vers Internet',b:[
'Pour sortir, le conteneur envoie ses paquets à sa passerelle 172.17.0.1, donc à l’hôte. L’hôte doit alors faire du routage : Docker active net.ipv4.ip_forward au démarrage.',
'Reste un problème : 172.17.0.2 est une adresse privée, qui ne circule pas hors de la machine. Docker ajoute donc une règle de NAT ({@nat-pare-feu}) qui remplace l’adresse source du conteneur par celle de l’interface de sortie de l’hôte. Règle réelle :',
{code:sh('$ sudo iptables -t nat -S POSTROUTING\n-A POSTROUTING -s 172.17.0.0/16 ! -o docker0 -j MASQUERADE\n$ sysctl net.ipv4.ip_forward\nnet.ipv4.ip_forward = 1')},
{table:[['Morceau de la règle','Sens'],['-s 172.17.0.0/16','les paquets qui viennent des conteneurs du bridge'],['! -o docker0','qui ne restent pas sur le bridge, donc qui sortent de la machine'],['-j MASQUERADE','remplacer l’adresse source par celle de l’interface de sortie ; SNAT ferait la même chose avec une adresse fixe']]},
'Le suivi des connexions du noyau (conntrack) mémorise chaque connexion traduite, pour remettre l’adresse du conteneur sur les réponses. Cette table a une taille maximale, réglée par nf_conntrack_max.',
{note:'En activant le routage, Docker règle aussi la politique de la chaîne FORWARD sur DROP : la machine ne fait pas office de routeur pour autre chose que les conteneurs. On le voit avec iptables -S FORWARD, qui commence par -P FORWARD DROP.'}]},
{s:5,h:'Réseaux personnalisés et DNS',b:[
'docker network create crée un nouveau bridge, avec son propre sous-réseau. Sur un tel réseau, les conteneurs se trouvent par leur nom grâce au DNS intégré de Docker, à l’adresse 127.0.0.11 dans chaque conteneur ({@dns-bases}). Essai réel :',
{code:sh('$ docker network create shop\n$ docker network inspect shop --format \'{{json .IPAM.Config}}\'\n[{"Subnet":"172.18.0.0/16","Gateway":"172.18.0.1"}]\n$ docker run -d --network shop --name api2 web:1.0\n$ docker run -d --network shop --name w2 web:1.0\n$ docker exec w2 getent hosts api2\n172.18.0.2      api2')},
'Le fichier /etc/resolv.conf du conteneur, écrit par Docker, pointe vers ce DNS intégré ; les noms qu’il ne connaît pas sont transmis aux serveurs DNS de l’hôte :',
{code:tx('nameserver 127.0.0.11\noptions timeout:2 attempts:3 ndots:0\n# ExtServers: [host(8.8.8.8) host(8.8.4.4)]','/etc/resolv.conf du conteneur (extrait)')},
{table:[['Essai réel','Résultat'],['getent hosts api depuis un conteneur du bridge par défaut','aucune réponse : pas de DNS par nom sur ce réseau'],['deux conteneurs lancés avec --network-alias front','getent hosts front renvoie les deux adresses'],['un conteneur de shop vers un conteneur du bridge par défaut','injoignable : deux réseaux sont isolés l’un de l’autre']]},
'Un conteneur peut être branché sur plusieurs réseaux à la fois. Docker propose d’autres pilotes que bridge :',
{table:[['Pilote','Effet'],['host','pas d’isolation réseau : le conteneur utilise le réseau de l’hôte'],['none','isolement complet'],['macvlan','le conteneur apparaît comme un appareil du réseau physique'],['ipvlan','raccorde les conteneurs à des VLAN externes'],['overlay','relie plusieurs démons Docker (mode Swarm)']]},
{note:'Kubernetes n’utilise pas docker0. Un plugin CNI met en œuvre son modèle de réseau, où chaque pod a sa propre adresse, y compris d’un nœud à l’autre ({@reseau-pods}).'}]}],
recap:['Un namespace réseau neuf n’a que lo ; --network none garde cet état.','Une paire veth relie le conteneur (eth0) à l’hôte (vethXXXX) ; peer_ifindex donne l’autre bout.','Le bridge docker0 (172.17.0.1/16) relie les veth comme un switch et sert de passerelle.','Pour sortir, l’hôte route (ip_forward) et MASQUERADE remplace l’adresse du conteneur par la sienne.','Sur un réseau créé avec docker network create, le DNS 127.0.0.11 résout les noms ; le bridge par défaut ne le fait pas.']});

PLUS('bridge-veth',{
analogy:[2,'Chaque conteneur est un bureau fermé. La paire veth est le câble qui sort du mur, le bridge est le switch dans le placard technique qui relie tous les câbles, et le NAT est la box de l’immeuble qui fait sortir tout le monde sur Internet avec la même adresse.'],
cas:{h:'« Could not resolve host: api »',b:[
'Une équipe lance deux conteneurs, web et api, avec docker run sans option réseau. web appelle http://api:8080 et obtient une erreur de résolution, alors que ping 172.17.0.3 fonctionne.',
{steps:['Les deux conteneurs sont sur le bridge par défaut, qui ne fournit pas de DNS par nom : seule l’adresse IP marche.','Créer un réseau : docker network create shop.','Relancer les deux conteneurs avec --network shop, ou les brancher à chaud avec docker network connect shop web.','Vérifier : docker exec web getent hosts api renvoie une adresse en 172.18.']}]},
myths:[['« Les conteneurs du bridge par défaut se trouvent par leur nom. »','Le DNS par nom n’existe que sur les réseaux créés avec docker network create.'],
['« Deux conteneurs qui se parlent passent par le réseau physique. »','Le trafic passe par les veth et le bridge, dans le noyau de l’hôte, sans sortir de la machine.'],
['« Un conteneur a une adresse publique. »','Il a une adresse privée sur le bridge ; il sort avec l’adresse de l’hôte grâce à MASQUERADE.']]});

ANIM('bridge-veth',3,{t:'De web à api, puis vers Internet',h:240,
els:[['b','w',20,20,130,50,'web|172.17.0.2'],['b','a',20,160,130,50,'api|172.17.0.3'],['b','br',220,90,130,50,'docker0|172.17.0.1','ctl'],['b','eth',400,90,110,50,'eth0 hôte|192.168.1.20','dim'],['a','v1',150,45,218,105,'dim'],['a','v2',150,185,218,125,'dim'],['a','o',350,115,398,115,'dim'],['t','cap',260,228,'']],
frames:[
['web veut joindre api : même réseau 172.17.0.0/16, donc envoi direct.',{}],
['La trame sort par la veth de web et arrive sur le bridge docker0.',{v1:{c:'req'},w:{c:'acc'}}],
['Le bridge sait que la MAC d’api est derrière l’autre veth : il l’y envoie.',{v2:{c:'req'},a:{c:'ok'},cap:{l:'bridge fdb : MAC → port'}}],
['Vers Internet : web envoie à sa passerelle 172.17.0.1, l’hôte route vers sa carte réseau.',{v2:{c:'dim'},a:{c:'def'},o:{c:'req'},eth:{c:'acc'}}],
['MASQUERADE remplace la source 172.17.0.2 par 192.168.1.20 ; conntrack mémorise la traduction pour les réponses.',{eth:{c:'ok'},cap:{l:'source : 192.168.1.20',c:'ok'}}]]});

X('publier-port',{
learn:['Dire pourquoi un service dans un conteneur est injoignable depuis une autre machine sans publication','Expliquer ce que crée -p 8080:80 : une règle DNAT, et un docker-proxy','Suivre une requête à l’aller et sa réponse au retour, grâce à conntrack','Publier sans s’exposer : 127.0.0.1, DOCKER-USER, et ce que fait vraiment EXPOSE'],
pre:['bridge-veth'],
refs:[['Docker : port publishing and mapping','https://docs.docker.com/engine/network/port-publishing/'],['Docker : packet filtering and firewalls','https://docs.docker.com/engine/network/packet-filtering-firewalls/'],['Docker with iptables : DOCKER-USER','https://docs.docker.com/engine/network/firewall-iptables/'],['netfilter : iptables-extensions (DNAT)','https://ipset.netfilter.org/iptables-extensions.man.html'],['conntrack-tools','https://conntrack-tools.netfilter.org/manual.html'],['Dockerfile : EXPOSE','https://docs.docker.com/reference/dockerfile/'],['Docker Compose : networking','https://docs.docker.com/compose/how-tos/networking/']],
read:[
{s:0,h:'Le conteneur écoute dans son coin',b:[
'Le serveur web du conteneur écoute sur le port 80 de son propre namespace réseau, donc sur son adresse 172.17.0.2 :',
{code:sh('$ sudo nsenter -t <PID> -n ss -ltn\nState  Recv-Q Send-Q Local Address:Port Peer Address:PortProcess\nLISTEN 0      4096         0.0.0.0:80        0.0.0.0:*')},
'Depuis l’hôte, on peut joindre 172.17.0.2:80 directement, puisque l’hôte est branché sur le bridge. Depuis une autre machine, non : par défaut, les machines distantes ne peuvent pas atteindre directement les adresses des conteneurs d’un bridge Linux, seulement les ports publiés sur l’hôte. Essai réel avec un client placé sur une autre machine simulée, à qui l’on a même ajouté une route vers 172.17.0.0/16 :',
{code:sh('$ curl -m 3 http://172.17.0.2:80/      # depuis l’hôte\nhello from 0e89771d17be\n$ curl -m 3 http://172.17.0.3:80/      # depuis le client distant\n(aucune réponse : délai dépassé)')},
{warn:'Une application qui écoute sur 127.0.0.1 à l’intérieur du conteneur n’écoute que sur la boucle locale du conteneur : elle reste injoignable, même avec un port publié. Il faut qu’elle écoute sur 0.0.0.0 ({@ip-ports}).'}]},
{s:1,h:'-p 8080:80',b:[
'Publier un port demande à l’hôte de renvoyer vers le conteneur ce qui arrive sur un de ses ports. -p 8080:80 se lit « port 8080 de l’hôte vers port 80 du conteneur ». Docker ajoute pour cela une règle de traduction de destination (DNAT) :',
{code:sh('$ docker run -d -p 8080:80 --name web web:1.0\n$ sudo iptables -t nat -L DOCKER -n\nChain DOCKER (2 references)\ntarget     prot opt source               destination\nDNAT       6    --  0.0.0.0/0            0.0.0.0/0            tcp dpt:8080 to:172.17.0.2:80\n$ docker port web\n80/tcp -> 0.0.0.0:8080')},
'Docker lance aussi un petit processus, docker-proxy, qui écoute réellement sur le port publié :',
{code:sh('$ pgrep -a docker-proxy\n6566 /usr/bin/docker-proxy -proto tcp -host-ip 0.0.0.0 -host-port 8080 -container-ip 172.17.0.2 -container-port 80 -use-listen-fd')},
'Il sert aux cas que les règles NAT ne couvrent pas. Les règles de Docker excluent les adresses 127.0.0.0/8 : une connexion de l’hôte vers localhost:8080 arrive donc à docker-proxy, qui la relaie au conteneur. Essai réel : curl localhost:8080 répond bien.']},
{s:2,h:'L’aller',b:[
'Une requête arrive d’une autre machine sur le port 8080 de l’hôte. Le noyau la fait passer par la table nat avant toute décision de routage :',
{code:sh('$ sudo iptables -t nat -S\n-A PREROUTING -m addrtype --dst-type LOCAL -j DOCKER\n-A OUTPUT ! -d 127.0.0.0/8 -m addrtype --dst-type LOCAL -j DOCKER\n-A DOCKER ! -i docker0 -p tcp -m tcp --dport 8080 -j DNAT --to-destination 172.17.0.2:80')},
{steps:['PREROUTING : le paquet vise une adresse de l’hôte (--dst-type LOCAL), il est envoyé dans la chaîne DOCKER.','DOCKER : il arrive d’ailleurs que docker0 et vise le port 8080 ; sa destination est réécrite en 172.17.0.2:80.','Routage : la nouvelle destination est sur le bridge ; le paquet passe par la chaîne FORWARD, puis par docker0 jusqu’au conteneur.']},
'Une connexion lancée depuis l’hôte lui-même vers son adresse (pas vers 127.0.0.1) passe par la chaîne OUTPUT au lieu de PREROUTING : ce sont les deux seules chaînes où DNAT est permis.',
{code:sh('$ ip netns exec cli curl -s http://10.99.0.1:8080/    # le client distant simulé\nhello from 0e89771d17be')}]},
{s:3,h:'Le retour',b:[
'Le conteneur répond au client. Sa réponse part de 172.17.0.2:80 ; si elle arrivait telle quelle, le client, qui a parlé à l’hôte sur le port 8080, ne la reconnaîtrait pas.',
'Le suivi des connexions du noyau (conntrack) a noté la connexion et sa traduction. Il applique la traduction inverse à la réponse : le client la reçoit comme venant de l’hôte, port 8080. conntrack -L montre les deux sens d’une connexion :',
{code:sh('$ sudo conntrack -L -p tcp --dport 8080\ntcp      6 119 TIME_WAIT src=10.99.0.2 dst=10.99.0.1 sport=43650 dport=8080 src=172.17.0.2 dst=10.99.0.2 sport=80 dport=43650 [ASSURED] …')},
{table:[['Partie de la ligne','Sens'],['src=10.99.0.2 dst=10.99.0.1 … dport=8080','l’aller, tel que le client l’a envoyé'],['src=172.17.0.2 … sport=80 dport=43650','le retour attendu, depuis le conteneur'],['TIME_WAIT, 119','l’état TCP et les secondes restantes avant l’oubli de l’entrée (120 s par défaut pour TIME_WAIT)']]}]},
{s:4,h:'0.0.0.0 et le pare-feu',b:[
'Sans adresse précisée, Docker publie le port sur toutes les adresses de l’hôte : la documentation le dit sans détour, publier des ports n’est pas sûr par défaut. Le port est joignable par toute machine qui atteint l’hôte.',
'Et le pare-feu de l’hôte ne le protège pas toujours. Les outils comme ufw posent leurs règles dans la chaîne INPUT ; or le trafic détourné vers un conteneur passe par FORWARD. Essai réel : une règle INPUT qui bloque le port 8080 n’empêche rien.',
{code:sh('$ sudo iptables -I INPUT -p tcp --dport 8080 -j DROP\n$ ip netns exec cli curl -s http://10.99.0.1:8080/\nhello from 0e89771d17be        # toujours joignable')},
'Deux parades, vérifiées en direct :',
{table:[['Parade','Effet'],['-p 127.0.0.1:8081:80','seul l’hôte peut joindre le port : curl 127.0.0.1:8081 répond sur l’hôte, le client distant n’obtient rien'],['une règle dans DOCKER-USER','évaluée avant les règles de Docker ; la destination y est déjà réécrite, donc on filtre le port 80 du conteneur, pas le 8080']]},
{code:sh('$ sudo iptables -I DOCKER-USER -s 10.99.0.0/24 -p tcp --dport 80 -j DROP\n$ ip netns exec cli curl -s -m 3 http://10.99.0.1:8080/\n(bloqué)')},
{note:'DOCKER-USER n’existe que quand Docker utilise iptables, son réglage par défaut ; avec son mode nftables, il faut une autre méthode ({@nat-pare-feu}).'}]},
{s:5,h:'EXPOSE ne publie rien',b:[
'Dans un Dockerfile, EXPOSE ne publie pas le port : il sert de documentation entre ceux qui construisent l’image et ceux qui la lancent. Essai réel avec une image qui contient EXPOSE 80 :',
{code:sh('$ docker image inspect webexp:1.0 --format \'{{json .Config.ExposedPorts}}\'\n{"80/tcp":{}}\n$ docker run -d --name noexp webexp:1.0\n$ docker port noexp\n(rien : aucun port publié)\n$ docker run -d --name rnd -P webexp:1.0\n$ docker port rnd\n80/tcp -> 0.0.0.0:32768')},
{table:[['Option','Effet'],['-p 8080:80','publie le port 80 du conteneur sur le 8080 de l’hôte'],['-p 127.0.0.1:8080:80','idem, pour l’hôte seulement'],['-P','publie tous les ports déclarés par EXPOSE, sur des ports hauts choisis par Docker']]},
'Avec Docker Compose, ports: publie sur l’hôte. Entre les services d’un même projet, aucune publication n’est nécessaire : Compose crée un réseau commun où chaque service se joint par son nom, sur le port du conteneur.',
{note:'Dans Kubernetes, on ne publie pas de port sur la machine : on passe par un Service, qui donne une adresse stable devant les pods ({@services}).'}]}],
recap:['Un conteneur écoute sur son adresse privée ; une machine distante ne peut pas l’atteindre directement.','-p 8080:80 ajoute une règle DNAT (hôte:8080 → conteneur:80) et lance docker-proxy pour les connexions locales.','À l’aller, PREROUTING puis la chaîne DOCKER réécrivent la destination ; au retour, conntrack applique la traduction inverse.','Un port publié est ouvert à tous par défaut et contourne les règles INPUT d’ufw : publier sur 127.0.0.1 ou filtrer dans DOCKER-USER.','EXPOSE documente sans publier ; -P publie les ports exposés sur des ports hauts.']});

PLUS('publier-port',{
analogy:[1,'Publier un port, c’est demander au standard de l’immeuble (l’hôte) : « tout appel sur la ligne 8080, transfère-le au poste 80 du bureau 172.17.0.2 ». Le standard note chaque appel transféré (conntrack) pour faire suivre les réponses.'],
cas:{h:'Une base de test visible depuis Internet',b:[
'Sur un serveur protégé par ufw, qui n’autorise que SSH, une équipe lance docker run -p 5432:5432 postgres pour des tests. Le lendemain, le port 5432 répond depuis l’extérieur.',
{steps:['docker port montre 5432/tcp -> 0.0.0.0:5432 : publié sur toutes les adresses.','La règle DNAT détourne le trafic avant la chaîne INPUT où ufw travaille : ufw ne voit rien.','Si seule la machine a besoin de la base : -p 127.0.0.1:5432:5432.','Si d’autres conteneurs en ont besoin : un réseau Docker commun, sans publication du tout.','Pour filtrer malgré tout un port publié : une règle dans DOCKER-USER, sur le port du conteneur.']}]},
myths:[['« EXPOSE ouvre le port. »','EXPOSE documente ; seuls -p ou -P publient.'],
['« ufw protège les ports publiés par Docker. »','Le trafic publié est détourné dans la table nat et passe par FORWARD, pas par INPUT où ufw pose ses règles.'],
['« Pour filtrer -p 8080:80, on filtre le port 8080 dans DOCKER-USER. »','Dans DOCKER-USER, la destination est déjà réécrite : il faut filtrer le port 80 du conteneur.']]});

ANIM('publier-port',2,{t:'Une requête vers -p 8080:80',h:230,
els:[['b','cl',10,90,110,50,'client|10.99.0.2'],['b','h',170,30,180,170,'hôte 10.99.0.1','dim'],['b','nat',190,70,140,36,'nat : DNAT','ctl'],['b','ct',190,130,140,36,'conntrack','dim'],['b','c',400,90,110,50,'conteneur|172.17.0.2:80'],['a','a1',120,105,188,88,'req'],['a','a2',330,88,398,105,'req'],['a','r1',398,125,332,148,'res'],['a','r2',188,148,122,125,'res'],['t','cap',260,218,'']],
frames:[
['Le client envoie une requête à 10.99.0.1, port 8080.',{a1:{o:1},a2:{o:0},r1:{o:0},r2:{o:0}}],
['PREROUTING puis DOCKER : la destination devient 172.17.0.2:80. conntrack note la traduction.',{nat:{c:'acc'},ct:{c:'acc'},cap:{l:'10.99.0.1:8080 → 172.17.0.2:80',c:'acc'}}],
['Le paquet passe par FORWARD et le bridge jusqu’au conteneur.',{a2:{o:1},c:{c:'ok'}}],
['Le conteneur répond depuis 172.17.0.2:80.',{r1:{o:1}}],
['conntrack remet 10.99.0.1:8080 comme source : le client croit parler à l’hôte.',{r2:{o:1},cl:{c:'ok'},cap:{l:'source vue : 10.99.0.1:8080',c:'ok'}}]]});
