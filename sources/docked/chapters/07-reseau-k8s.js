/* Chapitre 7 · Réseau Kubernetes — cours détaillé de reseau-pods, services, ingress, gateway-api
   Sources : kubernetes.io (Services, Load Balancing and Networking ; Service ; Virtual IPs and Service Proxies ;
   EndpointSlices ; DNS for Services and Pods ; Ingress ; blog Ingress NGINX retirement ; blog Gateway API v1.0) ;
   docs.k3s.io (Flannel) ; flannel backends ; gateway-api.sigs.k8s.io (overview, ReferenceGrant, traffic splitting).
   Tests réels : k3s v1.37.2 (Flannel VXLAN, kube-proxy en mode iptables, CoreDNS, ServiceLB, Traefik 3 avec
   Gateway API v1.6.3). */

X('reseau-pods',{
learn:['Énoncer les règles du modèle réseau de Kubernetes','Expliquer ce que fait un plugin CNI à la création d’un pod','Décrire les deux façons de relier les pods de nœuds différents','Dire comment un pod résout le nom d’un Service grâce à CoreDNS'],
pre:['bridge-veth','pods'],
refs:[['Kubernetes : Services, Load Balancing and Networking','https://kubernetes.io/docs/concepts/services-networking/'],['K3s : Flannel','https://docs.k3s.io/networking/basic-network-options'],['Flannel : backends','https://github.com/flannel-io/flannel/blob/master/Documentation/backends.md'],['Kubernetes : DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/'],['Kubernetes : Network Plugins','https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/']],
read:[
{s:0,h:'Une adresse par pod, sans traduction',b:[
'Kubernetes impose un modèle réseau simple, décrit ainsi par sa documentation :',
{table:[['Règle','Conséquence'],['chaque pod reçoit sa propre adresse IP, unique dans le cluster','pas de partage de ports entre pods, contrairement aux conteneurs de Docker publiés sur l’hôte ({@publier-port})'],['les conteneurs d’un pod partagent son namespace réseau','ils se parlent par localhost ({@pods})'],['tous les pods peuvent joindre tous les autres, sur le même nœud ou non, directement, sans proxy ni traduction d’adresse (NAT)','un pod voit l’adresse réelle de son interlocuteur']]},
'Sur le cluster de test, chaque nœud reçoit une plage d’adresses pour ses pods, et chaque pod une adresse de cette plage :',
{code:sh('$ kubectl get node vm -o jsonpath=\'{.spec.podCIDR}\'\n10.42.0.0/24\n$ kubectl get pods -o wide     # extrait\nNAME                      READY   STATUS    IP           NODE\nbackend-675f47bb8c-7plc5  1/1     Running   10.42.0.55   vm\nbackend-675f47bb8c-hggn7  1/1     Running   10.42.0.56   vm')},
{note:'Ces règles disent quoi obtenir, pas comment : la mise en œuvre est confiée à un plugin réseau, étape suivante.'}]},
{s:1,h:'Un plugin CNI fait le travail',b:[
'Kubernetes ne construit pas lui-même le réseau des pods. Sous Linux, la plupart des runtimes passent par la CNI (Container Network Interface) : d’où le nom de « plugins CNI » pour ces implémentations. Quand un pod est créé, le runtime appelle le plugin, qui crée l’interface du pod, lui attribue une adresse de la plage du nœud et installe les routes.',
'k3s utilise Flannel. Sa configuration CNI réelle, sur le nœud de test :',
{code:tx('{\n  "name":"cbr0",\n  "cniVersion":"1.0.0",\n  "plugins":[\n    { "type":"flannel", "delegate":{ "hairpinMode":true, "forceAddress":true, "isDefaultGateway":true } },\n    { "type":"portmap", "capabilities":{ "portMappings":true } },\n    { "type":"bandwidth", "capabilities":{ "bandwidth":true } }\n  ]\n}','/var/lib/rancher/k3s/agent/etc/cni/net.d/10-flannel.conflist')},
'Le résultat ressemble au réseau de Docker ({@bridge-veth}) : chaque pod a une paire veth branchée sur un bridge du nœud, ici cni0, qui sert de passerelle.',
{code:sh('$ ip -br addr | grep -E "cni0|flannel"\nflannel.1        UNKNOWN        10.42.0.0/32\ncni0             UP             10.42.0.1/24\n$ ip route | grep cni0\n10.42.0.0/24 dev cni0 proto kernel scope link src 10.42.0.1')}]},
{s:2,h:'Vers un autre nœud',b:[
'Sur un même nœud, le bridge suffit. Entre deux nœuds, les adresses de pods (10.42.x.x) ne sont pas connues du réseau physique. Deux méthodes existent :',
{table:[['Méthode','Principe','Chez Flannel'],['overlay (encapsulation)','le paquet du pod est emballé dans un paquet adressé au nœud de destination, qui le déballe','backend vxlan, par défaut dans k3s'],['routage direct','chaque nœud sait par quel nœud passer pour joindre la plage de pods d’un autre ; les paquets voyagent tels quels','backend host-gw, qui exige que les nœuds soient sur le même réseau local (niveau 2)']]},
'L’interface flannel.1 du nœud de test est un tunnel VXLAN. Sur Linux, Flannel utilise le port UDP 8472 du noyau :',
{code:sh('$ ip -d link show flannel.1 | grep -o "vxlan id .* dstport [0-9]*"\nvxlan id 1 … local 192.0.2.2 dev eth0 srcport 0 0 dstport 8472\n$ cat /run/flannel/subnet.env\nFLANNEL_NETWORK=10.42.0.0/16\nFLANNEL_SUBNET=10.42.0.1/24\nFLANNEL_MTU=1350\nFLANNEL_IPMASQ=true')},
{warn:'L’encapsulation ajoute des en-têtes : le MTU des pods est réduit (1350 ici, au lieu de 1500). Et le pare-feu entre les nœuds doit laisser passer le port du tunnel, sinon les pods de nœuds différents ne se joignent pas.'}]},
{s:3,h:'Le DNS du cluster',b:[
'CoreDNS tourne dans le cluster, derrière un Service dont l’adresse est inscrite dans le /etc/resolv.conf de chaque pod :',
{code:sh('$ kubectl -n kube-system get svc kube-dns\nNAME       TYPE        CLUSTER-IP   EXTERNAL-IP   PORT(S)\nkube-dns   ClusterIP   10.43.0.10   <none>        53/UDP,53/TCP,9153/TCP\n$ kubectl exec tools -- cat /etc/resolv.conf\nsearch default.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.43.0.10\noptions ndots:5')},
'CoreDNS répond aux noms du cluster (bloc kubernetes cluster.local) et transmet tous les autres aux résolveurs du nœud (forward . /etc/resolv.conf). Extrait réel de sa configuration :',
{code:tx('.:53 {\n    kubernetes cluster.local in-addr.arpa ip6.arpa {\n      pods insecure\n      fallthrough in-addr.arpa ip6.arpa\n    }\n    cache 30\n    forward . /etc/resolv.conf\n}','Corefile (extrait)')},
{table:[['Nom demandé depuis le namespace default','Résolution'],['backend','complété par la recherche : backend.default.svc.cluster.local'],['backend.autre-ns','le Service backend du namespace autre-ns'],['example.com','transmis aux résolveurs extérieurs']]},
'Avec ndots:5, un nom qui contient moins de cinq points est d’abord essayé avec chaque domaine de recherche : example.com déclenche plusieurs requêtes avant la bonne. Écrire le nom complet avec un point final (example.com.) évite ces essais.']},
{s:4,h:'Ce qui vient ensuite',b:[
'Les adresses de pods changent à chaque remplacement ({@pods}) : on ne s’en sert presque jamais directement.',
{table:[['Besoin','Réponse','Leçon'],['une adresse stable devant des pods','Service','{@services}'],['exposer du HTTP vers l’extérieur','Ingress ou Gateway API','{@ingress}, {@gateway-api}'],['filtrer le trafic entre pods','NetworkPolicy','{@network-policy}']]},
{warn:'Par défaut, le réseau des pods est ouvert : tout pod peut joindre tout autre pod, dans tous les namespaces. Une NetworkPolicy n’a d’effet que si le plugin réseau la met en œuvre ; sinon l’API l’accepte et rien ne change.'}]}],
recap:['Chaque pod a sa propre adresse ; tous les pods se joignent directement, sans NAT.','Un plugin CNI crée l’interface du pod, lui donne une adresse de la plage du nœud et pose les routes.','Entre nœuds : encapsulation (VXLAN, port 8472 chez Flannel) ou routage direct (host-gw, même réseau local).','CoreDNS, derrière le Service kube-dns, résout les noms du cluster et transmet le reste ; ndots:5 multiplie les essais pour les noms courts.','Les adresses de pods changent : on passe par un Service ; le réseau est ouvert tant qu’aucune NetworkPolicy ne le filtre.']});

PLUS('reseau-pods',{
analogy:[2,'L’overlay, c’est glisser une lettre déjà adressée (au pod) dans une seconde enveloppe adressée au bâtiment voisin (le nœud). Le gardien d’en face ouvre la grande enveloppe et remet la lettre. Le routage direct, c’est quand tous les facteurs connaissent déjà le chemin de chaque bâtiment.'],
cas:{h:'Les pods d’un même nœud se parlent, pas ceux de nœuds différents',b:[
'Après l’ajout de nœuds dans un nouveau sous-réseau, les appels entre pods échouent dès qu’ils traversent deux nœuds ; sur un même nœud, tout marche.',
{steps:['Le plugin est Flannel en mode vxlan : le trafic entre nœuds part en UDP vers le port 8472.','Le groupe de sécurité des nouveaux nœuds n’autorise pas ce port : les paquets encapsulés sont jetés.','On ouvre le port UDP 8472 entre tous les nœuds ; on vérifie aussi que le MTU des pods tient compte de l’encapsulation.']}]},
myths:[['« Les pods passent par du NAT pour se parler. »','Le modèle de Kubernetes l’interdit : les pods se joignent directement, avec leurs vraies adresses.'],
['« Kubernetes fournit le réseau des pods. »','Il en fixe les règles ; un plugin CNI les met en œuvre.'],
['« Le réseau des pods est fermé par défaut. »','Tout est ouvert tant qu’aucune NetworkPolicy, appliquée par le plugin, ne filtre.']]});

ANIM('reseau-pods',2,{t:'D’un nœud à l’autre, en VXLAN',h:230,
els:[['b','n1',10,20,230,160,'nœud A · 192.0.2.2','dim'],['b','n2',280,20,230,160,'nœud B · 192.0.2.3','dim'],['p','pa',80,80,'pod 10.42.0.55','acc'],['p','pb',420,80,'pod 10.42.1.7'],['b','t1',60,130,140,34,'flannel.1','ctl'],['b','t2',330,130,140,34,'flannel.1','ctl'],['a','w',200,147,328,147,'dim'],['t','cap',260,205,'']],
frames:[
['Le pod 10.42.0.55 (nœud A) envoie un paquet au pod 10.42.1.7 (nœud B).',{w:{o:0}}],
['La route du nœud A envoie la plage 10.42.1.0/24 dans le tunnel flannel.1.',{t1:{c:'acc'},cap:{l:'route 10.42.1.0/24 → flannel.1'}}],
['Le paquet est emballé en UDP, port 8472, adressé au nœud B (192.0.2.3).',{w:{o:1,c:'req'},cap:{l:'VXLAN : 192.0.2.2 → 192.0.2.3:8472',c:'req'}}],
['Le nœud B déballe et remet le paquet d’origine au pod. Pour les deux pods, aucune traduction.',{t2:{c:'ok'},pb:{c:'ok'},cap:{l:'10.42.0.55 → 10.42.1.7, adresses intactes',c:'ok'}}]]});

X('services',{
learn:['Expliquer pourquoi on ne vise jamais l’adresse d’un pod, et ce qu’apporte un Service','Lire les EndpointSlices d’un Service et dire qui reçoit le trafic','Suivre un paquet envoyé à l’adresse d’un Service jusqu’à un pod','Choisir le type de Service : ClusterIP, NodePort, LoadBalancer, headless, ExternalName'],
pre:['reseau-pods'],
refs:[['Kubernetes : Service','https://kubernetes.io/docs/concepts/services-networking/service/'],['Kubernetes : EndpointSlices','https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/'],['Kubernetes : Virtual IPs and Service Proxies','https://kubernetes.io/docs/reference/networking/virtual-ips/'],['Kubernetes : DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/']],
read:[
{s:0,h:'Des adresses qui changent',b:[
'Le front doit appeler le backend. Mais les pods vont et viennent, et chaque remplaçant a une nouvelle adresse ({@pods}). Écrire l’adresse d’un pod dans une configuration, c’est casser au premier redémarrage. Et avec trois réplicas, laquelle choisir ?',
'Le Service répond aux deux problèmes : une adresse et un nom stables, devant un groupe de pods qui peut changer.']},
{s:1,h:'Une adresse stable',b:[
'Un Service de type ClusterIP, le type par défaut, reçoit une adresse virtuelle stable, joignable seulement depuis le cluster, et un nom DNS.',
{code:ym('apiVersion: v1\nkind: Service\nmetadata: {name: backend}\nspec:\n  selector: {app: backend}\n  ports: [{port: 80, targetPort: 80}]')},
{code:sh('$ kubectl get svc backend\nNAME      TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE\nbackend   ClusterIP   10.43.193.188   <none>        80/TCP    2s\n$ kubectl exec tools -- busybox nslookup backend.default.svc.cluster.local 10.43.0.10\nName:	backend.default.svc.cluster.local\nAddress: 10.43.193.188')},
{table:[['Champ','Rôle'],['selector','les labels des pods visés'],['port','le port du Service'],['targetPort','le port du conteneur, s’il diffère']]},
'Depuis le même namespace, le nom court backend suffit ; depuis un autre, backend.default ({@reseau-pods}).']},
{s:2,h:'Choisir par labels',b:[
'Le contrôleur du Service cherche en continu les pods qui correspondent à son sélecteur et tient à jour des EndpointSlices : la liste de leurs adresses, avec leur état.',
{code:sh('$ kubectl get endpointslices -l kubernetes.io/service-name=backend\nNAME            ADDRESSTYPE   PORTS   ENDPOINTS                          AGE\nbackend-4m2gq   IPv4          80      10.42.0.56,10.42.0.55,10.42.0.57   2s')},
'Seuls les pods prêts reçoivent le trafic. Essai réel : on ajoute un pod avec le bon label, mais dont la sonde de disponibilité échoue ({@sondes}). Il figure dans la liste, marqué non prêt :',
{code:sh('$ kubectl get endpointslices -l kubernetes.io/service-name=backend -o jsonpath=\'{range .items[*].endpoints[*]}{.addresses[0]} ready={.conditions.ready}{"\\n"}{end}\'\n10.42.0.55 ready=true\n10.42.0.57 ready=true\n10.42.0.59 ready=true\n10.42.0.60 ready=false')},
{table:[['Condition','Sens'],['ready','prêt et pas en cours d’arrêt'],['serving','prêt, même en cours d’arrêt'],['terminating','en cours d’arrêt']]},
{note:'Une EndpointSlice contient au plus 100 adresses par défaut ; un gros Service en a plusieurs. Elles remplacent l’ancienne API Endpoints, désormais obsolète.'}]},
{s:3,h:'Le chemin du paquet',b:[
'Aucun programme ne relaie le trafic du Service. Sur chaque nœud, kube-proxy écrit des règles de pare-feu qui réécrivent l’adresse du Service en celle d’un pod. En mode iptables, le mode par défaut de Kubernetes 1.37, règles réelles :',
{code:sh('$ sudo iptables -t nat -S KUBE-SERVICES | grep backend\n-A KUBE-SERVICES -d 10.43.193.188/32 -p tcp --dport 80 -j KUBE-SVC-NU7AD2CJVNXKF2GF\n$ sudo iptables -t nat -S KUBE-SVC-NU7AD2CJVNXKF2GF | grep statistic\n-A KUBE-SVC-… "default/backend -> 10.42.0.55:80" -m statistic --mode random --probability 0.33333333349 -j KUBE-SEP-M6HH…\n-A KUBE-SVC-… "default/backend -> 10.42.0.56:80" -m statistic --mode random --probability 0.50000000000 -j KUBE-SEP-DTX5…\n$ sudo iptables -t nat -S KUBE-SEP-DTX5TH5ETQVGRIOA | grep DNAT\n-A KUBE-SEP-DTX5… -p tcp -j DNAT --to-destination 10.42.0.56:80')},
'Avec trois pods, la première règle en choisit un avec une chance sur trois ; sinon la deuxième, une chance sur deux parmi les deux restants ; sinon le troisième. Chaque pod a ainsi un tiers des nouvelles connexions. Six appels réels :',
{code:sh('$ for i in 1 2 3 4 5 6; do kubectl exec tools -- busybox wget -q -O- http://backend/; done\nhello from backend-675f47bb8c-7plc5\nhello from backend-675f47bb8c-7plc5\nhello from backend-675f47bb8c-hggn7\nhello from backend-675f47bb8c-t54q6\nhello from backend-675f47bb8c-7plc5\nhello from backend-675f47bb8c-7plc5')},
{table:[['Mode de kube-proxy (Linux)','Statut en 1.37'],['iptables','le mode par défaut ; une future version passera à nftables'],['nftables','son successeur ; demande un noyau 5.13 ou plus'],['ipvs','obsolète depuis la 1.35, désactivé par défaut à partir de la 1.40, supprimé en 1.43']]},
{note:'Le choix se fait par connexion, pas par requête : une connexion HTTP gardée ouverte (keep-alive) reste sur le même pod.'}]},
{s:4,h:'Un pod remplacé',b:[
'Un pod du backend est supprimé. Son remplaçant arrive avec une nouvelle adresse ; l’EndpointSlice est mise à jour, kube-proxy réécrit ses règles. Le front, lui, appelle toujours backend. Essai réel, six secondes après la suppression du pod 10.42.0.56 :',
{code:sh('$ kubectl get endpointslices -l kubernetes.io/service-name=backend\nNAME            ADDRESSTYPE   PORTS   ENDPOINTS                          AGE\nbackend-4m2gq   IPv4          80      10.42.0.55,10.42.0.57,10.42.0.59   24s')},
'10.42.0.56 a disparu de la liste, 10.42.0.59 l’a remplacé. Rien n’a changé pour les clients du Service.']},
{s:5,h:'Les types de Service',b:[
{table:[['Type','Effet','Essai réel'],['ClusterIP (défaut)','adresse virtuelle interne au cluster','10.43.193.188'],['NodePort','en plus, le même port ouvert sur chaque nœud, pris par défaut entre 30000 et 32767','80:31384/TCP ; curl <nœud>:31384 répond'],['LoadBalancer','en plus, un répartiteur externe, fourni par le cloud ou un composant du cluster','EXTERNAL-IP 192.0.2.2 grâce à ServiceLB, le répartiteur intégré de k3s'],['headless (clusterIP: None)','pas d’adresse virtuelle : le DNS renvoie directement les adresses des pods','nslookup backend-hl renvoie 10.42.0.55, .57 et .59'],['ExternalName','un alias DNS (CNAME) vers un nom extérieur, sans relais','—']]},
{code:sh('$ kubectl get svc backend-np backend-lb\nNAME         TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)\nbackend-np   NodePort       10.43.137.93   <none>        80:31384/TCP\nbackend-lb   LoadBalancer   10.43.89.204   192.0.2.2     8088:30221/TCP')},
'Kubernetes ne fournit pas lui-même de répartiteur externe : sans fournisseur cloud ni composant dédié, un Service LoadBalancer reste avec EXTERNAL-IP <pending>.',
{table:[['Réglage','Valeur par défaut lue sur le cluster','Rôle'],['sessionAffinity','None','ClientIP envoie un même client vers le même pod'],['externalTrafficPolicy','Cluster','Local n’envoie qu’aux pods du nœud qui reçoit le trafic'],['internalTrafficPolicy','Cluster','même idée pour le trafic interne']]},
'Pour exposer du HTTP vers l’extérieur, on préfère un seul point d’entrée qui route vers plusieurs Services : Ingress ou Gateway API ({@ingress}).']}],
recap:['Un Service donne une adresse virtuelle et un nom DNS stables devant des pods choisis par labels.','Les EndpointSlices listent les adresses des pods avec leur état ; seuls les pods prêts reçoivent le trafic.','kube-proxy (iptables par défaut en 1.37) réécrit l’adresse du Service vers un pod tiré au hasard, connexion par connexion.','Un pod remplacé est retiré et son successeur ajouté automatiquement ; les clients ne voient rien.','ClusterIP interne, NodePort sur chaque nœud (30000–32767), LoadBalancer avec un répartiteur externe, headless pour joindre les pods eux-mêmes.']});

PLUS('services',{
analogy:[1,'Un Service, c’est le numéro unique d’un service client : tu appelles toujours le même numéro, et le standard transfère à un conseiller disponible. Les conseillers changent, partent en pause ou arrivent ; le numéro, lui, ne change jamais.'],
cas:{h:'Un Service qui ne répond pas',b:[
'Le front obtient « connection refused » ou un délai dépassé en appelant backend, alors que les pods tournent.',
{steps:['kubectl get endpointslices -l kubernetes.io/service-name=backend : la liste est vide.','Comparer le selector du Service et les labels des pods : le Service cherche app: backend, les pods portent app: back-end.','Corriger le label (ou le sélecteur) : la liste se remplit aussitôt. Si les adresses sont présentes mais ready=false, regarder plutôt la sonde de disponibilité ({@sondes}).','Si la liste est bonne, vérifier targetPort : il doit être le port où le conteneur écoute vraiment.']}]},
myths:[['« Un Service est un proxy qui relaie les requêtes. »','Avec kube-proxy, ce sont des règles du noyau qui réécrivent l’adresse ; aucun programme ne relaie le trafic.'],
['« Le Service répartit chaque requête HTTP. »','Il répartit des connexions ; une connexion maintenue ouverte reste sur le même pod.'],
['« Un pod non prêt reçoit quand même le trafic. »','Il reste dans l’EndpointSlice avec ready=false et ne reçoit pas de nouvelles connexions.']]});

ANIM('services',3,{t:'Un appel vers backend',h:230,
els:[['p','cl',50,110,'front','acc'],['b','svc',150,85,140,50,'backend|10.43.193.188','ctl'],['p','p1',420,40,'10.42.0.55'],['p','p2',420,110,'10.42.0.56'],['p','p3',420,180,'10.42.0.57'],['a','a1',80,110,148,110,'req'],['a','a2',290,110,398,110,'dim'],['t','cap',220,210,'']],
frames:[
['Le front appelle backend : le DNS donne 10.43.193.188, l’adresse du Service.',{a2:{o:0}}],
['Aucun programme n’écoute sur cette adresse : les règles de kube-proxy interceptent le paquet sur le nœud.',{svc:{c:'acc'},cap:{l:'KUBE-SERVICES → KUBE-SVC-…'}}],
['Une règle tire un pod au hasard parmi les trois prêts, et réécrit la destination (DNAT).',{a2:{o:1,c:'req'},p2:{c:'ok'},cap:{l:'DNAT → 10.42.0.56:80',c:'ok'}}],
['La réponse revient au front avec l’adresse du Service comme source : pour lui, il a parlé à backend.',{cl:{c:'ok'},cap:{l:'retour traduit par conntrack',c:'ok'}}]]});

X('ingress',{
learn:['Dire pourquoi un LoadBalancer par service ne passe pas à l’échelle','Expliquer le rôle d’un contrôleur Ingress et d’une IngressClass','Écrire une règle Ingress par hôte et par chemin, avec TLS','Savoir qu’Ingress est figé, et ce que devient Ingress NGINX'],
pre:['services'],
refs:[['Kubernetes : Ingress','https://kubernetes.io/docs/concepts/services-networking/ingress/'],['Kubernetes : Ingress Controllers','https://kubernetes.io/docs/concepts/services-networking/ingress-controllers/'],['Kubernetes : Ingress NGINX Retirement','https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/'],['Kubernetes : déclaration du Steering Committee (janvier 2026)','https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/'],['cert-manager','https://cert-manager.io/docs/'],['Kubernetes : Service (LoadBalancer)','https://kubernetes.io/docs/concepts/services-networking/service/']],
read:[
{s:0,h:'Un LoadBalancer par service',b:[
'Exposer chaque service avec son propre Service de type LoadBalancer, c’est un répartiteur et souvent une adresse publique par service, avec leur coût. Et chaque répartiteur a ses propres réglages : pas de règle commune pour le TLS, les noms d’hôte ou les chemins.',
'Pour du HTTP, on préfère un seul point d’entrée qui lit chaque requête et l’envoie au bon Service.']},
{s:1,h:'Un seul point d’entrée',b:[
'Un contrôleur Ingress tourne dans le cluster, souvent derrière un unique Service LoadBalancer. Il lit les objets Ingress et route le trafic HTTP et HTTPS vers les Services. Sur le cluster de test, c’est Traefik, installé par k3s :',
{code:sh('$ kubectl get ingressclass\nNAME                CONTROLLER                      PARAMETERS   AGE\ntraefik (default)   traefik.io/ingress-controller   <none>       65s')},
'Un Ingress choisit son contrôleur par ingressClassName, qui désigne une IngressClass. Une IngressClass marquée par défaut (annotation ingressclass.kubernetes.io/is-default-class) est appliquée aux Ingress qui n’en précisent pas.']},
{s:2,h:'Router par hôte et par chemin',b:[
'shop.example.com/ va au front, shop.example.com/api à l’API. Le contrôleur lit l’en-tête Host et le chemin de chaque requête, puis l’envoie au Service correspondant.',
{code:ym('apiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata: {name: shop}\nspec:\n  ingressClassName: traefik\n  tls:\n  - hosts: [shop.example.com]\n    secretName: shop-tls\n  rules:\n  - host: shop.example.com\n    http:\n      paths:\n      - path: /api\n        pathType: Prefix\n        backend: {service: {name: api, port: {number: 80}}}\n      - path: /\n        pathType: Prefix\n        backend: {service: {name: front, port: {number: 80}}}')},
{code:sh('$ curl --resolve shop.example.com:443:192.0.2.2 --cacert tls.crt https://shop.example.com/\nhello from front-6f594d4c9f-fz5n5\n$ curl --resolve shop.example.com:443:192.0.2.2 --cacert tls.crt https://shop.example.com/api/orders\nhello from api-576db468f8-8xpx4\n$ curl -k -o /dev/null -w "%{http_code}" --resolve autre.example.com:443:192.0.2.2 https://autre.example.com/\n404')},
{table:[['pathType','Correspondance'],['Exact','le chemin exact, en respectant la casse'],['Prefix','par segments séparés par / : /api correspond à /api/orders, mais pas à /apiv2'],['ImplementationSpecific','selon le contrôleur']]},
'Quand plusieurs chemins correspondent, le plus long l’emporte : /api/orders va à l’API, même si / correspond aussi.']},
{s:3,h:'TLS en bordure',b:[
'Le certificat et sa clé sont rangés dans un Secret de type TLS (champs tls.crt et tls.key). Le contrôleur présente ce certificat aux clients : le chiffrement s’arrête là, puis le trafic continue en HTTP en clair jusqu’aux pods.',
{code:sh('$ kubectl create secret tls shop-tls --cert=tls.crt --key=tls.key\n$ echo | openssl s_client -connect 192.0.2.2:443 -servername shop.example.com 2>/dev/null | grep -E "^subject|^issuer"\nsubject=CN = shop.example.com\nissuer=CN = shop.example.com')},
{table:[['Règle','D’après la documentation'],['port','l’Ingress ne gère TLS que sur le port 443'],['hôtes','les hôtes de la section tls doivent figurer explicitement dans les règles ; TLS ne s’applique pas à la règle par défaut'],['au-delà du contrôleur','le trafic vers les Services et les pods est en clair']]},
'Ici, le certificat est autosigné pour l’essai. En production, un outil comme cert-manager peut obtenir et renouveler les certificats automatiquement, par exemple auprès de Let’s Encrypt.']},
{s:4,h:'Une ressource ne fait rien seule',b:[
'Un objet Ingress n’est qu’une déclaration. D’après la documentation, il faut un contrôleur Ingress : créer la ressource seule n’a aucun effet. Essai réel avec une classe qu’aucun contrôleur ne gère :',
{code:sh('$ kubectl get ingress orphelin\nNAME       CLASS   HOSTS                  ADDRESS   PORTS   AGE\norphelin   nginx   orphelin.example.com             80      5s\n$ curl -o /dev/null -w "%{http_code}" --resolve orphelin.example.com:80:192.0.2.2 http://orphelin.example.com/\n404')},
'L’API a accepté l’objet, mais la colonne ADDRESS reste vide : aucun contrôleur ne l’a pris en charge, et Traefik répond 404 pour ce nom qu’il ne connaît pas.',
{warn:'Ingress NGINX, longtemps le contrôleur le plus répandu, a été retiré par le projet Kubernetes : la maintenance s’est arrêtée en mars 2026, sans plus aucune version ni correctif de sécurité. Les installations existantes continuent de fonctionner, mais rester dessus expose aux failles futures. Le projet recommande de migrer vers Gateway API ou un autre contrôleur Ingress ; aucun n’est un remplaçant direct.'}]},
{s:5,h:'Et ensuite : Gateway API',b:[
'L’API Ingress est figée : elle reste disponible et n’est pas menacée de suppression, mais ne reçoit plus de nouvelles fonctions. Le projet Kubernetes recommande Gateway API à la place ({@gateway-api}).',
{table:[['','Ingress','Gateway API'],['Routage','hôte et chemin','hôte, chemin, en-têtes, méthode, poids'],['Fonctions avancées','par annotations propres à chaque contrôleur','dans l’API, portables'],['Rôles','un seul objet','GatewayClass et Gateway pour la plateforme, routes pour les équipes'],['Statut','figée','active ; v1.0 stable depuis octobre 2023']]}]}],
recap:['Un LoadBalancer par service coûte cher et disperse les règles ; un contrôleur Ingress sert de point d’entrée unique.','Un Ingress choisit son contrôleur par ingressClassName ; une IngressClass peut être marquée par défaut.','Les règles routent par hôte et par chemin (Exact, Prefix) ; le chemin le plus long gagne.','TLS s’arrête au contrôleur, avec un Secret tls.crt/tls.key ; la suite est en clair.','Sans contrôleur, un Ingress ne fait rien ; Ingress est figé, Ingress NGINX retiré en mars 2026 : on se tourne vers Gateway API.']});

PLUS('ingress',{
analogy:[1,'Le contrôleur Ingress, c’est l’accueil d’un immeuble de bureaux : tout le monde entre par la même porte, et l’hôtesse lit sur ta convocation (Host, chemin) à quel étage tu dois aller. Sans hôtesse, le panneau d’affichage (l’objet Ingress) ne guide personne.'],
cas:{h:'Un Ingress créé, mais 404 partout',b:[
'Une équipe applique un Ingress copié d’un autre projet. kubectl get ingress montre l’objet, mais toutes les requêtes reçoivent 404.',
{steps:['kubectl get ingress : la colonne ADDRESS est vide.','Le fichier indique ingressClassName: nginx, alors que le cluster n’a que la classe traefik (kubectl get ingressclass).','Corriger ingressClassName (ou le retirer pour prendre la classe par défaut) : l’adresse apparaît et le routage fonctionne.','Si le projet d’origine utilisait Ingress NGINX, prévoir aussi la migration de ses annotations, qui ne sont pas portables.']}]},
myths:[['« Créer un Ingress suffit à exposer un service. »','Il faut un contrôleur Ingress qui gère sa classe ; sinon rien ne se passe.'],
['« Le trafic reste chiffré jusqu’au pod. »','TLS s’arrête au contrôleur ; la suite est en clair, sauf configuration en plus.'],
['« Ingress va disparaître. »','L’API est figée mais reste disponible ; c’est le contrôleur Ingress NGINX qui a été retiré.']]});

ANIM('ingress',2,{t:'Un seul point d’entrée, deux services',h:230,
els:[['p','u',40,110,'client','acc'],['b','ic',140,85,140,50,'Traefik|192.0.2.2:443','ctl'],['b','f',360,30,140,50,'Service front'],['b','a',360,150,140,50,'Service api'],['a','x',70,110,138,110,'req'],['a','y1',280,100,358,55,'dim'],['a','y2',280,120,358,175,'dim'],['t','cap',220,215,'']],
frames:[
['Le client ouvre https://shop.example.com/ : il arrive sur le contrôleur, qui présente le certificat.',{y1:{o:0},y2:{o:0},cap:{l:'TLS terminé ici'}}],
['Host shop.example.com, chemin / : la règle envoie au Service front.',{y1:{o:1,c:'req'},f:{c:'ok'},cap:{l:'/ → front',c:'ok'}}],
['Chemin /api/orders : la règle /api, plus longue, l’emporte. Direction le Service api.',{y1:{c:'dim'},f:{c:'def'},y2:{o:1,c:'req'},a:{c:'ok'},cap:{l:'/api → api',c:'ok'}}],
['Un autre nom d’hôte ne correspond à aucune règle : 404.',{y2:{c:'dim'},a:{c:'def'},cap:{l:'autre.example.com → 404',c:'bad'}}]]});

X('gateway-api',{
learn:['Dire ce que Gateway API apporte par rapport à Ingress','Répartir les objets entre l’équipe plateforme (GatewayClass, Gateway) et les équipes (HTTPRoute)','Router par en-tête et partager le trafic par poids pour un canari','Autoriser une route ou une référence d’un autre namespace, et lire les conditions d’état'],
pre:['ingress'],
refs:[['Gateway API : présentation','https://gateway-api.sigs.k8s.io/docs'],['Gateway API : ReferenceGrant','https://gateway-api.sigs.k8s.io/api-types/referencegrant/'],['Gateway API : traffic splitting','https://gateway-api.sigs.k8s.io/guides/traffic-splitting/'],['Kubernetes : Gateway API v1.0 GA (octobre 2023)','https://kubernetes.io/blog/2023/10/31/gateway-api-ga/'],['Kubernetes : Ingress (API figée)','https://kubernetes.io/docs/concepts/services-networking/ingress/']],
read:[
{s:0,h:'Les limites d’Ingress',b:[
'Ingress ne décrit que l’hôte et le chemin. Le reste (en-têtes, poids, réécritures, autres protocoles) passe par des annotations propres à chaque contrôleur : un Ingress écrit pour l’un ne marche pas avec l’autre. Et un même objet mélange ce qui relève de la plateforme (ports, certificats) et ce qui relève des équipes (routes).',
'Gateway API corrige les deux points. La documentation la décrit comme une spécification portable, mise en œuvre par de nombreux produits, qui intègre directement le routage par en-tête et le partage par poids. Gateway, GatewayClass et HTTPRoute sont stables (v1) depuis la version 1.0 d’octobre 2023. Le cluster de test fournit la version 1.6.3 de ses CRD, canal standard.']},
{s:1,h:'GatewayClass et Gateway',b:[
'Les objets se répartissent selon les rôles :',
{table:[['Objet','Qui l’écrit','Ce qu’il décrit'],['GatewayClass','le fournisseur de l’infrastructure','le type de contrôleur qui gère le trafic'],['Gateway','l’équipe plateforme','un point d’entrée : ports, protocoles, noms d’hôte, certificats, et qui a le droit de s’y attacher'],['HTTPRoute (et GRPCRoute…)','les équipes applicatives','les règles de routage vers leurs Services']]},
{code:sh('$ kubectl get gatewayclass\nNAME      CONTROLLER                      ACCEPTED   AGE\ntraefik   traefik.io/gateway-controller   True       68s')},
{code:ym('apiVersion: gateway.networking.k8s.io/v1\nkind: Gateway\nmetadata: {name: shop-gw, namespace: infra}\nspec:\n  gatewayClassName: traefik\n  listeners:\n  - name: web\n    port: 8000\n    protocol: HTTP\n    hostname: "*.example.com"\n    allowedRoutes:\n      namespaces:\n        from: Selector\n        selector: {matchLabels: {shared-gateway: "true"}}')},
{code:sh('$ kubectl get gateway -n infra shop-gw\nNAME      CLASS     ADDRESS     PROGRAMMED   AGE\nshop-gw   traefik   192.0.2.2   True         10s')},
{note:'Le port 8000 est celui où écoute Traefik dans son pod ; son Service le publie sur le port 80 (port nommé web). allowedRoutes n’accepte ici que les routes des namespaces qui portent le label shared-gateway=true.'}]},
{s:2,h:'Les routes, côté applications',b:[
'Une équipe écrit une HTTPRoute dans son namespace. parentRefs l’attache à la Gateway ; ses règles choisissent un Service selon le nom d’hôte, le chemin, les en-têtes ou la méthode HTTP.',
{code:ym('apiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata: {name: api, namespace: default}\nspec:\n  parentRefs: [{name: shop-gw, namespace: infra}]\n  hostnames: [api.example.com]\n  rules:\n  - matches: [{headers: [{name: x-version, value: v2}]}]\n    backendRefs: [{name: api-v2, port: 80}]\n  - backendRefs:\n    - {name: api, port: 80, weight: 90}\n    - {name: api-v2, port: 80, weight: 10}')},
'L’état de la route dit si elle a été acceptée et si ses références sont résolues :',
{code:sh('$ kubectl get httproute api -o jsonpath=\'{range .status.parents[0].conditions[*]}{.type}={.status} ({.reason}){"\\n"}{end}\'\nAccepted=True (Accepted)\nResolvedRefs=True (ResolvedRefs)\n$ curl -H "x-version: v2" --resolve api.example.com:80:192.0.2.2 http://api.example.com/\nhello from api-v2-656c5c675-9wdfw')}]},
{s:3,h:'Partager le trafic',b:[
'La seconde règle de la route répartit le trafic entre deux Services avec des poids : 90 pour api, 10 pour api-v2. Les poids sont relatifs : chaque Service reçoit sa part du total (un poids omis vaut 1). Essai réel, 200 requêtes :',
{code:sh('$ for i in $(seq 200); do curl -s --resolve api.example.com:80:192.0.2.2 http://api.example.com/; done | … | uniq -c\n    180 hello from api\n     20 hello from api-v2')},
'C’est un déploiement canari, sans annotation propre à un produit : on augmente le poids de la nouvelle version par étapes, et on peut tout renvoyer vers l’ancienne en changeant deux nombres.',
{note:'La règle sur l’en-tête x-version passe avant le partage par poids, car elle est plus précise : les testeurs atteignent toujours la v2, même quand elle ne reçoit que 10 % du trafic normal.'}]},
{s:4,h:'Entre namespaces',b:[
'Deux contrôles protègent les frontières entre namespaces.',
{table:[['Direction','Contrôle','Essai réel'],['une route veut s’attacher à une Gateway d’un autre namespace','la Gateway choisit qui peut s’y attacher (allowedRoutes)','route du namespace equipe-b, sans le label : Accepted=False (NotAllowedByListeners)'],['une route veut envoyer vers un Service d’un autre namespace','le namespace du Service doit l’autoriser par un ReferenceGrant','sans ReferenceGrant : ResolvedRefs=False (RefNotPermitted) et erreur 500 ; avec : la requête aboutit']]},
{code:ym('apiVersion: gateway.networking.k8s.io/v1beta1\nkind: ReferenceGrant\nmetadata: {name: from-default, namespace: legacy}   # dans le namespace visé\nspec:\n  from: [{group: gateway.networking.k8s.io, kind: HTTPRoute, namespace: default}]\n  to: [{group: "", kind: Service}]')},
'Le ReferenceGrant vit dans le namespace de l’objet visé : c’est son propriétaire qui donne l’accès, pas celui qui le demande. Sans lui, une référence vers un autre namespace est invalide.',
{code:sh('# après création du ReferenceGrant\nAccepted=True (Accepted)\nResolvedRefs=True (ResolvedRefs)\n$ curl --resolve old.example.com:80:192.0.2.2 http://old.example.com/\nhello from old-86768d5f4f-npzj6')}]}],
recap:['Gateway API remplace les annotations non portables d’Ingress par une API riche et commune ; v1 depuis octobre 2023.','GatewayClass (type de contrôleur), Gateway (point d’entrée, gérée par la plateforme), HTTPRoute (règles des équipes).','Une route route par hôte, chemin, en-tête ou méthode ; ses conditions Accepted et ResolvedRefs disent si elle marche.','Les poids partagent le trafic (90/10 vérifié : 180 et 20 sur 200) ; une règle plus précise passe avant.','allowedRoutes protège la Gateway ; ReferenceGrant, créé dans le namespace visé, autorise les références d’un autre namespace.']});

PLUS('gateway-api',{
analogy:[1,'La Gateway, c’est le quai de la gare, construit et entretenu par la compagnie (la plateforme). Les HTTPRoute sont les panneaux de destination que chaque ligne (chaque équipe) accroche au quai, à condition que la compagnie l’y autorise.'],
cas:{h:'Une HTTPRoute ignorée',b:[
'Une équipe crée une HTTPRoute vers la Gateway partagée. Rien ne répond sur son nom d’hôte.',
{steps:['kubectl get httproute <nom> -o yaml : dans status.parents, Accepted=False avec la raison NotAllowedByListeners.','La Gateway n’accepte que les routes des namespaces qui portent le label shared-gateway=true, et le namespace de l’équipe ne l’a pas.','L’équipe plateforme ajoute le label au namespace : la route passe à Accepted=True. Si elle vise un Service d’un autre namespace, il faut aussi un ReferenceGrant côté Service.']}]},
myths:[['« Gateway API, c’est un produit. »','C’est une API standard, mise en œuvre par de nombreux contrôleurs.'],
['« Un poids de 10 veut dire 10 requêtes. »','Les poids sont relatifs : 90 et 10 donnent environ 90 % et 10 % du trafic.'],
['« Une route peut viser n’importe quel Service du cluster. »','Vers un autre namespace, il faut un ReferenceGrant créé par le propriétaire de ce namespace.']]});

ANIM('gateway-api',3,{t:'Un canari à 90/10',h:230,
els:[['b','gw',20,85,150,50,'Gateway shop-gw','ctl'],['b','r',200,85,120,50,'HTTPRoute api','acc'],['b','v1',370,30,140,50,'api (v1)','ok'],['b','v2',370,150,140,50,'api-v2','dim'],['a','a1',320,100,368,55,'req'],['a','a2',320,120,368,175,'dim'],['t','c1',440,95,''],['t','c2',440,215,'']],
frames:[
['Toutes les requêtes vers api.example.com passent par la Gateway, puis par la route.',{a1:{o:0},a2:{o:0}}],
['Poids 90 / 10 : environ 9 requêtes sur 10 vont vers api, 1 vers api-v2.',{a1:{o:1},a2:{o:1,c:'req'},v2:{c:'acc'},c1:{l:'180 / 200'},c2:{l:'20 / 200'}}],
['Avec l’en-tête x-version: v2, la règle plus précise envoie toujours vers api-v2.',{a1:{c:'dim'},v2:{c:'ok'},c2:{l:'x-version: v2 → toujours'}}],
['Si la v2 se comporte bien, on monte son poids ; sinon on le remet à 0 : deux nombres à changer.',{a1:{c:'req'}}]]});
