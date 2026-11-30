/* Leçons ajoutées après la relecture du programme : compose, blue-green-canari, depanner-reseau, depanner-noeud,
   versions-api, chiffrement-audit. Scènes dans lessons-new.js.
   Sources : docs.docker.com (sources du dépôt docker/docs : Compose) ; kubernetes.io (sources Markdown : Debug Services,
   Virtual IPs, Nodes, Node Status, Pod Termination, Debug Cluster, crictl, Health checks, kubeadm certs, Deprecation
   Policy, Deprecated API Migration Guide, Managing Workloads, Encrypting Data at Rest, Auditing) ; K3s (FAQ, certificate,
   secrets-encryption) ; Argo Rollouts et Flagger (README) ; référentiels CNCF CKA/CKAD/CKS 1.37.
   Tests réels : k3s v1.37.2 ; Docker Engine 29.9.3 et Compose 5.7.1. */

X('compose',{
learn:['Écrire un fichier compose.yaml avec plusieurs services','Faire communiquer les services par leur nom','Attendre qu’un service soit prêt avant de lancer le suivant','Savoir où s’arrête Compose et où commence Kubernetes'],
pre:['publier-port','bridge-veth'],
refs:[['Docker : Compose application model','https://docs.docker.com/compose/intro/compose-application-model/'],['Docker : Networking in Compose','https://docs.docker.com/compose/how-tos/networking/'],['Docker : Control startup order','https://docs.docker.com/compose/how-tos/startup-order/'],['Docker : Compose, prise en main','https://docs.docker.com/compose/gettingstarted/'],['Docker : Use Compose in production','https://docs.docker.com/compose/how-tos/production/'],['Docker : Compose Bridge','https://docs.docker.com/compose/bridge/'],['Docker : Dockerfile reference (HEALTHCHECK)','https://docs.docker.com/reference/dockerfile/#healthcheck']],
read:[
{s:0,h:'Trop de commandes',b:[
'Une application réelle compte souvent plusieurs conteneurs : une API, une base de données, un cache. À la main, il faut tout enchaîner dans le bon ordre, et le refaire à chaque fois :',
{code:sh('$ docker network create shop\n$ docker volume create dbdata\n$ docker run -d --name db --network shop -v dbdata:/data base:1.0 …\n$ docker run -d --name api --network shop -p 8080:80 -e DB_URL=http://db:5432 web:1.0')},
'Docker Compose décrit tout cela une fois pour toutes dans un fichier.']},
{s:1,h:'Un fichier pour tout',b:[
'Le fichier s’appelle compose.yaml (nom recommandé ; compose.yml, docker-compose.yaml et docker-compose.yml sont aussi lus). Chaque entrée de services décrit un conteneur à lancer. Fichier réel de l’essai :',
{code:ym('services:\n  db:\n    image: base:1.0\n    command: ["sh", "-c", "sleep 5; echo pret > /data/etat; busybox httpd -f -p 5432 -h /data"]\n    volumes: [dbdata:/data]\n    healthcheck:\n      test: ["CMD", "cat", "/data/etat"]\n      interval: 2s\n      retries: 10\n  api:\n    image: web:1.0\n    depends_on:\n      db: {condition: service_healthy}\n    ports: ["8080:80"]\n    environment:\n      DB_URL: http://db:5432\nvolumes:\n  dbdata:','compose.yaml')},
{table:[['Clé','Équivalent docker run'],['image','l’image à lancer'],['command','la commande, à la place de celle de l’image'],['ports','-p hôte:conteneur ({@publier-port})'],['environment','-e VARIABLE=valeur'],['volumes','-v volume:chemin']]},
'Le dossier qui contient le fichier donne son nom au projet (ici shop) ; ce nom préfixe tout ce que Compose crée.']},
{s:2,h:'Se parler par leur nom',b:[
'Compose crée un réseau <projet>_default et y branche tous les services ({@bridge-veth}). Sur ce réseau, chaque conteneur est joignable par le nom de son service, grâce au DNS intégré de Docker. Essai réel :',
{code:sh('$ docker compose up -d\n$ docker compose exec db busybox nslookup api 127.0.0.11\nName:	api\nAddress: 172.20.0.3\n$ docker compose exec db busybox wget -q -O- http://api:80\nhello from 24c644af86dc\n$ curl localhost:8080          # depuis l’hôte, par le port publié\nhello from 24c644af86dc\n$ docker network ls | grep shop\nshop_default')},
'Dans le code de l’API, l’adresse de la base est donc simplement db : la variable DB_URL vaut http://db:5432.']},
{s:3,h:'Attendre que la base soit prête',b:[
'Par défaut, depends_on attend seulement que le conteneur dont on dépend soit lancé, pas qu’il soit prêt à répondre. Une base qui met quelques secondes à démarrer fait alors échouer l’API.',
{table:[['Condition','L’API démarre quand'],['service_started (défaut)','le conteneur db est lancé'],['service_healthy','le healthcheck de db réussit'],['service_completed_successfully','db s’est terminé avec succès (une migration, par exemple)']]},
'Essai réel : db met 5 secondes à écrire son fichier d’état ; Compose attend son healthcheck avant de lancer api.',
{code:sh('$ time docker compose up -d\n Container shop-db-1 Started\n Container shop-db-1 Waiting\n Container shop-db-1 Healthy\n Container shop-api-1 Starting\n Container shop-api-1 Started\nreal	0m8.982s\n$ docker compose ps\nSERVICE   STATE     STATUS                   PORTS\napi       running   Up Less than a second    0.0.0.0:8080->80/tcp\ndb        running   Up 7 seconds (healthy)')},
{note:'Le healthcheck de Compose ressemble à une readinessProbe de Kubernetes ({@sondes}) : une commande répétée, réussie quand elle sort avec le code 0.'}]},
{s:4,h:'Garder les données',b:[
'Un volume nommé, déclaré sous volumes:, garde les données quand les conteneurs sont recréés. Compose le nomme <projet>_<volume> (ici shop_dbdata).',
{table:[['Commande','Effet'],['docker compose up -d','crée et lance ce qui manque, en arrière-plan'],['docker compose ps','l’état de chaque service'],['docker compose logs <service>','les logs d’un service'],['docker compose exec <service> <commande>','une commande dans un conteneur qui tourne'],['docker compose down','supprime conteneurs et réseau, garde les volumes'],['docker compose down -v','supprime aussi les volumes nommés : les données sont perdues']]},
{code:sh('$ docker compose down -v\n Volume shop_dbdata Removed\n Network shop_default Removed\n$ docker volume ls | grep -c shop\n0')},
{warn:'down -v efface définitivement les données des volumes nommés. La documentation de Docker le dit : à utiliser en connaissance de cause.'}]},
{s:5,h:'Compose ou Kubernetes ?',b:[
'Compose gère des conteneurs sur une seule machine Docker. Sa documentation parle de déploiements en production « sur un seul hôte ». Il ne répartit pas les conteneurs entre plusieurs machines, et ne les relance pas ailleurs si la machine tombe.',
'Autre limite visible lors de l’essai : un port publié fixe ne peut servir qu’une fois sur la machine.',
{code:sh('$ docker compose up -d --scale api=2\nError response from daemon: … Bind for 0.0.0.0:8080 failed: port is already allocated')},
'Pour lancer plusieurs copies, il faut un port d’hôte attribué automatiquement (ports: ["80"]) ; Kubernetes règle ce problème avec un Service devant les pods ({@services}).',
{table:[['Besoin','Outil'],['lancer une application sur son poste, en CI, sur une machine','Compose'],['plusieurs machines, remplacement automatique, mise à jour progressive','Kubernetes ({@plan-de-controle})']]},
{note:'Compose Bridge, un outil de Docker, convertit un fichier Compose en manifestes Kubernetes et en surcouche Kustomize ({@livraison}) : un point de départ, à relire.'}]}],
recap:['compose.yaml décrit les services ; docker compose up les crée, down les supprime.','Les services se joignent par leur nom sur le réseau <projet>_default (vérifié : api et db).','depends_on attend le lancement ; condition: service_healthy attend le healthcheck (vérifié : environ 9 s).','Volumes nommés pour les données ; down -v les supprime (vérifié).','Compose : une seule machine. Plusieurs machines et remplacement automatique : Kubernetes.']});

PLUS('compose',{
analogy:[1,'Le fichier Compose, c’est la liste de courses d’un repas : tous les ingrédients et les quantités sur une seule feuille. Plus besoin de se souvenir de chaque course, on suit la liste.'],
cas:{h:'L’API démarre avant la base et plante',b:[
'Après docker compose up, l’API sort en erreur : « connection refused » vers la base. Relancée à la main une minute plus tard, elle fonctionne.',
{steps:['docker compose logs api : l’erreur apparaît dans la première seconde.','depends_on: [db] est bien là, mais il attend seulement que le conteneur db soit lancé, pas que PostgreSQL accepte les connexions.','On ajoute un healthcheck à db (pg_isready, par exemple) et condition: service_healthy à l’API.']}]},
myths:[['« depends_on attend que la base soit prête. »','Seulement qu’elle soit lancée ; il faut un healthcheck et service_healthy.'],
['« docker compose down efface les données. »','Il garde les volumes nommés ; c’est down -v qui les supprime.'],
['« Compose et Kubernetes font la même chose. »','Compose gère une seule machine ; Kubernetes un cluster, avec remplacement automatique.']]});

ANIM('compose',3,{t:'Attendre le healthcheck',h:220,
els:[['b','db',20,70,180,70,'db|démarre…','dat'],['b','api',320,70,180,70,'api|en attente','dim'],['a','w',200,105,320,105],['t','m',260,190,'']],
frames:[
['docker compose up : db est lancé en premier.',{w:{o:0}}],
['Son healthcheck échoue tant que la base n’est pas prête : api attend.',{db:{l:'db|healthcheck : échec',c:'res'},m:{l:'Waiting'}}],
['Le healthcheck réussit : db est healthy.',{db:{l:'db|healthy',c:'ok'},m:{l:'Healthy',c:'ok'}}],
['api démarre, et joint db par son nom.',{api:{l:'api|running',c:'ok'},w:{o:1,c:'ok'},m:{l:'http://db:5432',c:'ok'}}]]});

X('blue-green-canari',{
learn:['Basculer tout le trafic d’une version à l’autre avec le sélecteur d’un Service','Revenir en arrière en une commande','Envoyer une petite part du trafic à une nouvelle version','Choisir entre rolling update, blue/green et canari'],
pre:['rolling-update','services'],
refs:[['Kubernetes : Managing Workloads (canary deployments)','https://kubernetes.io/docs/concepts/workloads/management/'],['Kubernetes : Virtual IPs and Service Proxies','https://kubernetes.io/docs/reference/networking/virtual-ips/'],['Argo Rollouts : stratégie BlueGreen','https://argoproj.github.io/argo-rollouts/features/bluegreen/'],['Argo Rollouts','https://github.com/argoproj/argo-rollouts'],['Flagger','https://github.com/fluxcd/flagger'],['CNCF : référentiel CKAD 1.37','https://github.com/cncf/curriculum']],
read:[
{s:0,h:'Deux versions mélangées',b:[
'Le rolling update remplace les pods un à un ({@rolling-update}). Pendant la mise à jour, ancienne et nouvelle version servent en même temps, et un retour arrière refait tout le chemin en sens inverse.',
'Deux techniques, au programme de la certification CKAD, n’utilisent que des objets de base (Deployments, labels, Service) :',
{table:[['Technique','Principe'],['blue/green','la nouvelle version tourne à côté, complète ; on bascule tout le trafic d’un coup'],['canari','la nouvelle version reçoit une petite part du trafic, à côté de l’ancienne']]},
'Point de départ réel : un Deployment shop-blue (3 pods v1), un Service shop sur le port 8080.']},
{s:1,h:'Blue/green : préparer',b:[
'On déploie la nouvelle version dans un second Deployment, avec un label qui distingue les versions. Le Service, lui, ne sélectionne que la version en service.',
{code:ym('# shop-blue : 3 pods, labels {app: shop, version: blue}, image web:1.0\n# shop-green : 3 pods, labels {app: shop, version: green}, image web:2.0\napiVersion: v1\nkind: Service\nmetadata: {name: shop, namespace: bg}\nspec:\n  selector: {app: shop, version: blue}\n  ports: [{port: 8080, targetPort: 80}]')},
'green tourne et peut être testée directement (port-forward vers un de ses pods, ou un second Service de test), sans recevoir de trafic de production.',
{code:sh('$ … 20 requêtes vers http://shop:8080\n     20 blue')}]},
{s:2,h:'Basculer, revenir',b:[
'Changer le sélecteur du Service fait passer tout le trafic d’un coup :',
{code:sh('$ kubectl -n bg patch svc shop -p \'{"spec":{"selector":{"app":"shop","version":"green"}}}\'\n$ … 20 requêtes\n     20 green\n$ kubectl -n bg patch svc shop -p \'{"spec":{"selector":{"app":"shop","version":"blue"}}}\'   # retour\n$ … 10 requêtes\n     10 blue')},
'Le retour arrière est immédiat, car blue tourne encore. En contrepartie, les deux versions tournent en entier pendant la bascule : deux fois plus de pods.',
{warn:'La documentation d’Argo Rollouts le rappelle : après un changement de sélecteur, les nœuds mettent un peu de temps à mettre à jour leurs règles, et du trafic peut encore aller vers les anciens pods. On garde donc blue en place un moment après la bascule.'}]},
{s:3,h:'Canari',b:[
'La documentation de Kubernetes décrit le canari ainsi : les deux Deployments partagent un label commun (app: shop) que le Service sélectionne, et un autre label les distingue. Le nombre de réplicas règle la part de trafic.',
{code:sh('$ kubectl -n bg patch svc shop --type=json -p \'[{"op":"remove","path":"/spec/selector/version"}]\'\n$ kubectl -n bg scale deploy shop-blue --replicas=9\n$ kubectl -n bg scale deploy shop-green --replicas=1\n$ kubectl -n bg get svc shop -o jsonpath=\'{.spec.selector}\'\n{"app":"shop"}\n$ … 400 requêtes\n    349 blue\n     51 green')},
'51 sur 400, soit 12,75 %, pour 1 pod sur 10 ; un premier essai identique avait donné 42 (10,5 %). kube-proxy choisit un pod au hasard pour chaque nouvelle connexion : la répartition suit le nombre de pods, à peu près.',
{table:[['Limite','Conséquence'],['la part dépend du nombre de pods','1 % demande 99 pods v1 pour 1 pod v2'],['le choix se fait par connexion','un client qui garde sa connexion ouverte reste sur le même pod']]}]},
{s:4,h:'Choisir',b:[
{table:[['Technique','Quand','Coût'],['rolling update ({@rolling-update})','cas général','deux versions mélangées pendant la mise à jour'],['blue/green','basculer d’un coup, revenir instantanément','deux versions complètes en même temps'],['canari','tester sur une petite part du trafic réel','part grossière, liée au nombre de pods']]},
'Pour des poids précis (par exemple 1 %) indépendants du nombre de pods, on passe par la Gateway API ({@gateway-api}) ou un service mesh ({@service-mesh}). Pour automatiser la promotion ou le retour arrière selon des mesures, des outils existent : Argo Rollouts (blue/green, canari, analyse) et Flagger (canari, tests A/B, blue/green).']}],
recap:['Blue/green : deux Deployments, un Service qui n’en sélectionne qu’un ; on change le sélecteur.','Vérifié : 20/20 vers blue, puis 20/20 vers green, puis retour à blue en une commande.','Canari : un label commun sélectionné par le Service, la part de trafic réglée par le nombre de pods.','Vérifié : 9 pods v1 et 1 pod v2, 42 puis 51 requêtes sur 400 vers v2 (10,5 % et 12,75 %).','Poids précis : Gateway API ou mesh ; automatisation : Argo Rollouts, Flagger.']});

PLUS('blue-green-canari',{
analogy:[2,'Le blue/green, c’est un aiguillage de chemin de fer : les deux voies sont posées, on bascule le levier, et on peut le remettre. Le canari, c’est faire goûter un nouveau plat à une table sur dix avant de le mettre à la carte.'],
cas:{h:'Une bascule qui coupe des utilisateurs',b:[
'Juste après la bascule de blue vers green, quelques utilisateurs reçoivent des erreurs pendant quelques secondes.',
{steps:['Le Deployment blue a été réduit à 0 dans la même commande que le changement de sélecteur.','Des nœuds avaient encore les anciennes règles et envoyaient du trafic aux pods blue, déjà arrêtés.','On garde blue en place quelques minutes après la bascule, puis on le réduit à 0 ; le retour arrière reste possible pendant ce temps.']}]},
myths:[['« Un canari, c’est forcément un service mesh. »','La documentation de Kubernetes le fait avec deux Deployments et un Service (vérifié).'],
['« Avec 1 pod sur 10, exactement 10 % du trafic passe. »','Environ : le choix est aléatoire par connexion (42 puis 51 sur 400 dans deux essais).'],
['« Le blue/green coûte rien. »','Les deux versions tournent en entier pendant la bascule.']]});

ANIM('blue-green-canari',2,{t:'Changer le sélecteur',h:220,
els:[['b','svc',10,80,150,60,'Service shop|version: blue','net'],['b','b',260,20,240,70,'shop-blue|3 pods v1','acc'],['b','g',260,130,240,70,'shop-green|3 pods v2','dim'],['a','ab',160,110,260,55],['a','ag',160,110,260,165],['t','m',260,212,'']],
frames:[
['Le Service sélectionne version: blue.',{ag:{o:0},m:{l:'20 / 20 vers blue'}}],
['green tourne à côté, sans trafic.',{g:{c:'res'}}],
['kubectl patch : version: green.',{svc:{l:'Service shop|version: green',c:'acc'},ab:{o:0},ag:{o:1,c:'ok'},g:{c:'ok'},b:{c:'dim'},m:{l:'20 / 20 vers green',c:'ok'}}],
['Problème ? On remet version: blue.',{svc:{l:'Service shop|version: blue'},ab:{o:1,c:'ok'},ag:{o:0},b:{c:'ok'},g:{c:'dim'},m:{l:'10 / 10 vers blue',c:'ok'}}]]});

X('depanner-reseau',{
learn:['Suivre une requête du client jusqu’au pod, maillon par maillon','Reconnaître un Service sans endpoints et un mauvais targetPort','Vérifier la résolution DNS d’un nom de Service','Savoir si une NetworkPolicy ou kube-proxy est en cause'],
pre:['services','diagnostiquer'],
refs:[['Kubernetes : Debug Services','https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/'],['Kubernetes : Virtual IPs and Service Proxies','https://kubernetes.io/docs/reference/networking/virtual-ips/'],['Kubernetes : DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/'],['Kubernetes : Network Policies','https://kubernetes.io/docs/concepts/services-networking/network-policies/'],['CNCF : référentiel CKA 1.37','https://github.com/cncf/curriculum']],
read:[
{s:0,h:'Une chaîne de maillons',b:[
'Le dépannage compte pour 30 % de la certification CKA, réseau et Services compris. Un pod Running et prêt ({@diagnostiquer}) peut rester injoignable : la panne est alors sur le chemin.',
{steps:['Le nom : le client résout backend en adresse, auprès de CoreDNS ({@dns-bases}).','Le Service : kube-proxy, sur le nœud du client, redirige l’adresse du Service vers un pod ({@services}).','Les endpoints : la liste des pods du Service, dans ses EndpointSlices.','Le pod : l’application doit écouter sur le bon port, et aucune NetworkPolicy ne doit bloquer.']},
'Le guide officiel « Debug Services » suit cet ordre : le Service existe-t-il, le nom se résout-il, le Service a-t-il des endpoints, les pods répondent-ils, kube-proxy fonctionne-t-il. Mise en place réelle : un Deployment backend (2 pods), un Service backend sur le port 8080, un pod client, dans le namespace depan.']},
{s:1,h:'Un Service sans endpoints',b:[
{code:sh('$ kubectl exec client -- wget -q -T 3 -O- http://backend:8080\nwget: can\'t connect to remote host (10.43.110.40): Connection refused\n$ kubectl get endpointslice -l kubernetes.io/service-name=backend\nNAME            ADDRESSTYPE   PORTS     ENDPOINTS   AGE\nbackend-mvsp5   IPv4          <unset>   <unset>     4s\n$ kubectl describe svc backend\nSelector:   app=back-end\n$ kubectl get pods --show-labels\nbackend-75d4b9657c-gv8vz   1/1   Running   …   app=backend,pod-template-hash=75d4b9657c')},
'Le sélecteur du Service (app=back-end) ne correspond aux labels d’aucun pod (app=backend) : aucun endpoint. Sur ce cluster, kube-proxy en mode iptables pose alors une règle de rejet, d’où Connection refused :',
{code:sh('$ iptables-save | grep "depan/backend"\n-A KUBE-SERVICES -d 10.43.110.40/32 -p tcp -m comment --comment "depan/backend has no endpoints" -m tcp --dport 8080 -j REJECT --reject-with icmp-port-unreachable')},
{code:sh('$ kubectl patch svc backend -p \'{"spec":{"selector":{"app":"backend"}}}\'\n$ kubectl get endpointslice -l kubernetes.io/service-name=backend\nbackend-mvsp5   IPv4   80   10.42.0.252,10.42.0.251   7s\n$ kubectl exec client -- wget -q -O- http://backend:8080\nhello from backend-75d4b9657c-gv8vz')},
{note:'Des endpoints présents mais non prêts indiquent plutôt une readinessProbe qui échoue ({@sondes}).'}]},
{s:2,h:'Un mauvais targetPort',b:[
'Le Service a des endpoints, mais pointe vers un port où l’application n’écoute pas (targetPort: 8081, alors que le conteneur écoute sur 80) :',
{code:sh('$ kubectl get endpointslice -l kubernetes.io/service-name=backend\nbackend-mvsp5   IPv4   8081   10.42.0.252,10.42.0.251   11s\n$ kubectl exec client -- wget -q -T 3 -O- http://backend:8080\nwget: can\'t connect to remote host (10.43.110.40): Connection refused\n$ kubectl exec client -- wget -q -T 3 -O- http://10.42.0.251:8081     # le pod, en direct\nwget: can\'t connect to remote host (10.42.0.251): Connection refused\n$ kubectl exec client -- wget -q -O- http://10.42.0.251:80\nhello from backend-75d4b9657c-gv8vz')},
{table:[['Champ du Service','Rôle'],['port','le port du Service, celui qu’appellent les clients (8080)'],['targetPort','le port du conteneur, où l’application écoute (80)']]},
'Appeler un pod directement par son IP, sur le port du targetPort, sépare les deux suspects : si le pod ne répond pas non plus, le port est faux ; s’il répond, le problème est entre le client et le pod.']},
{s:3,h:'Le nom',b:[
'Un pod résout les noms avec CoreDNS, et ajoute lui-même les suffixes de recherche de son namespace. Depuis un pod du namespace default :',
{code:sh('$ kubectl exec client2 -- cat /etc/resolv.conf\nsearch default.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.43.0.10\noptions ndots:5\n$ kubectl exec client2 -- wget -q -T 3 -O- http://backend:8080\nwget: can\'t connect to remote host (10.43.193.188): Connection refused\n$ kubectl exec client2 -- wget -q -O- http://backend.depan:8080\nhello from backend-75d4b9657c-gv8vz\n$ kubectl exec client2 -- wget -q -T 3 -O- http://nexistepas:8080\nwget: bad address \'nexistepas:8080\'')},
'Piège réel de l’essai : le nom court backend a été complété en backend.default.svc.cluster.local, un autre Service du même nom resté dans default (adresse 10.43.193.188), et non le Service de depan (10.43.110.40). Depuis un autre namespace, on écrit toujours le namespace.',
{table:[['Symptôme','Piste'],['bad address','le nom n’existe pas, ou le namespace manque'],['une adresse inattendue','un autre Service du même nom, dans le namespace du client'],['rien ne se résout','CoreDNS : kubectl -n kube-system get endpointslice -l kubernetes.io/service-name=kube-dns']]}]},
{s:4,h:'Une NetworkPolicy',b:[
'Si nom, Service et endpoints sont bons, une NetworkPolicy peut bloquer le trafic ({@network-policy}). Le guide « Debug Services » invite à vérifier les politiques d’entrée qui visent les pods.',
{code:sh('$ kubectl -n depan get networkpolicy\nNAME            POD-SELECTOR   AGE\nrefus-entrant   <none>         4s\n$ kubectl exec client2 -- wget -q -T 3 -O- http://backend.depan:8080\nwget: can\'t connect to remote host (10.43.110.40): Connection refused\n$ kubectl -n depan port-forward svc/backend 18181:8080 &\n$ curl localhost:18181\nhello from backend-75d4b9657c-gv8vz')},
'POD-SELECTOR vide : la politique vise tous les pods du namespace. Sur ce cluster k3s, la connexion est refusée ; selon le plugin réseau, le symptôme peut aussi être une absence de réponse.',
{warn:'kubectl port-forward a répondu malgré la politique : il passe par l’API et le kubelet jusqu’au pod, sans emprunter le chemin du Service. Il prouve que l’application marche, pas que le réseau laisse passer.'}]},
{s:5,h:'Au niveau du nœud',b:[
'Dernier maillon : kube-proxy, qui traduit chaque Service en règles sur chaque nœud. Le guide officiel propose de vérifier qu’il tourne et de lire ses règles. En mode iptables :',
{code:sh('$ iptables-save -t nat | grep "depan/backend"\n-A KUBE-SEP-DNWPCUQ3BMZJ5B2S -s 10.42.0.251/32 -m comment --comment "depan/backend" -j KUBE-MARK-MASQ\n-A KUBE-SEP-DNWPCUQ3BMZJ5B2S -p tcp -m comment --comment "depan/backend" -m tcp -j DNAT --to-destination 10.42.0.251:80\n-A KUBE-SEP-ZKHFGDDWKNZT3JRR -p tcp -m comment --comment "depan/backend" -m tcp -j DNAT --to-destination 10.42.0.252:80')},
'Une règle DNAT par pod : la traduction vers les deux pods est en place. Aucune règle pour un Service qui existe pourtant indique un kube-proxy arrêté ou en erreur : on lit alors ses logs (dans k3s, kube-proxy fait partie du processus k3s).',
{table:[['Étape','Commande'],['nom','nslookup <service>.<namespace> depuis un pod'],['Service et endpoints','kubectl get svc,endpointslice'],['pod','wget vers IP-du-pod:targetPort'],['politique','kubectl get networkpolicy'],['nœud','iptables-save | grep <namespace>/<service>']]}]}],
recap:['On suit le chemin dans l’ordre : nom, Service, endpoints, pod, politiques, kube-proxy.','EndpointSlice vide : sélecteur et labels ne correspondent pas (vérifié : app=back-end au lieu de app=backend).','Endpoints présents mais refus : comparer targetPort et port du conteneur, en appelant le pod directement.','Nom court = namespace du client ; ailleurs, <service>.<namespace> (vérifié : un homonyme dans default).','NetworkPolicy : kubectl get networkpolicy ; port-forward passe outre ; iptables-save montre les règles de kube-proxy.']});

PLUS('depanner-reseau',{
analogy:[0,'C’est suivre une lettre qui n’arrive pas : la bonne adresse sur l’enveloppe (le nom), le bon bureau de poste (le Service), le bon facteur (les endpoints), la bonne boîte aux lettres (le port). On vérifie chaque étape au lieu de tout soupçonner.'],
cas:{h:'Une API qui ne joint plus la base après un renommage',b:[
'Après une refonte des labels, l’API reçoit « Connection refused » vers postgres. Les pods de la base sont Running et prêts.',
{steps:['kubectl get endpointslice -l kubernetes.io/service-name=postgres : <unset>.','kubectl describe svc postgres : Selector app=postgres ; les pods portent désormais app.kubernetes.io/name=postgres.','On met à jour le sélecteur du Service, et on vérifie que l’EndpointSlice liste les pods avant de relancer l’API.']}]},
myths:[['« Connection refused veut dire que l’application est tombée. »','Un Service sans endpoint donne le même message (vérifié).'],
['« Si port-forward marche, le réseau est bon. »','Il contourne Service et politiques (vérifié avec une politique qui bloquait).'],
['« Un nom court trouve le Service où qu’il soit. »','Il est complété avec le namespace du client.']]});

ANIM('depanner-reseau',1,{t:'Sélecteur et labels',h:220,
els:[['b','svc',10,80,170,60,'Service backend|app=back-end','net'],['b','es',230,80,120,60,'EndpointSlice|vide','dat'],['b','p',400,80,110,60,'pods|app=backend','acc'],['a','a1',180,110,230,110],['a','a2',350,110,400,110],['t','m',260,190,'']],
frames:[
['Le Service cherche les pods app=back-end.',{a2:{o:0}}],
['Aucun pod ne porte ce label : EndpointSlice vide.',{es:{c:'bad'},m:{l:'Connection refused',c:'bad'}}],
['On corrige : app=backend.',{svc:{l:'Service backend|app=backend',c:'acc'}}],
['Les deux pods apparaissent : la requête passe.',{es:{l:'EndpointSlice|10.42.0.251, 10.42.0.252',c:'ok'},a2:{o:1,c:'ok'},m:{l:'hello from backend-…',c:'ok'}}]]});

X('depanner-noeud',{
learn:['Lire les conditions d’un nœud et comprendre NotReady et Unknown','Savoir ce que deviennent les pods d’un nœud perdu','Interroger le kubelet, le runtime et l’API server sur leur santé','Vérifier la date d’expiration des certificats'],
pre:['plan-de-controle','diagnostiquer'],
refs:[['Kubernetes : Nodes','https://kubernetes.io/docs/concepts/architecture/nodes/'],['Kubernetes : Node Status','https://kubernetes.io/docs/reference/node/node-status/'],['Kubernetes : Taints and Tolerations (taints par condition)','https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/'],['Kubernetes : Node-pressure Eviction','https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/'],['Kubernetes : Troubleshooting Clusters','https://kubernetes.io/docs/tasks/debug/debug-cluster/'],['Kubernetes : Debugging nodes with crictl','https://kubernetes.io/docs/tasks/debug/debug-cluster/crictl/'],['Kubernetes : API server health endpoints','https://kubernetes.io/docs/reference/using-api/health-checks/'],['Kubernetes : Certificate Management with kubeadm','https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/'],['K3s : certificate','https://docs.k3s.io/cli/certificate'],['K3s : FAQ (logs)','https://docs.k3s.io/faq']],
read:[
{s:0,h:'Le nœud donne des nouvelles',b:[
'Chaque nœud a un objet Lease dans le namespace kube-node-lease. Le kubelet le renouvelle toutes les 10 secondes par défaut, et met à jour l’état du nœud. Sans nouvelles pendant le délai de grâce du contrôleur des nœuds (node-monitor-grace-period, 50 s par défaut), la condition Ready passe à Unknown.',
{code:sh('$ kubectl get lease -n kube-node-lease vm -o jsonpath=\'{.spec.holderIdentity} {.spec.renewTime} {.spec.leaseDurationSeconds}\'\nvm 2026-11-29T19:11:26.082158Z 40\n$ kubectl describe node vm     # extrait\nConditions:\n  Type             Status  Reason                       Message\n  MemoryPressure   False   KubeletHasSufficientMemory   kubelet has sufficient memory available\n  DiskPressure     False   KubeletHasNoDiskPressure     kubelet has no disk pressure\n  PIDPressure      False   KubeletHasSufficientPID      kubelet has sufficient PID available\n  Ready            True    KubeletReady                 kubelet is posting ready status')},
{table:[['Ready','Sens'],['True','le nœud est sain et accepte des pods'],['False','le kubelet répond, mais le nœud n’est pas sain'],['Unknown','le plan de contrôle n’a plus de nouvelles du kubelet']]}]},
{s:1,h:'Un nœud qui ne répond plus',b:[
'Essai réel : on crée un objet Node sans aucun kubelet derrière, ce qui simule une machine éteinte ou isolée.',
{code:sh('$ kubectl get nodes\nnoeud-fantome   Unknown    <none>   1s\n… 70 s plus tard\nnoeud-fantome   NotReady   <none>   71s\n$ kubectl describe node noeud-fantome\nTaints:   node.kubernetes.io/unreachable:NoExecute\n          node.kubernetes.io/unreachable:NoSchedule\n  Ready   Unknown   NodeStatusNeverUpdated   Kubelet never posted node status.')},
'Le taint NoSchedule empêche d’y placer de nouveaux pods ; le taint NoExecute fait partir les pods qui ne le tolèrent pas. Par défaut, Kubernetes ajoute aux pods une toleration de 300 s pour ce taint ; on l’a réduite à 20 s pour l’essai :',
{code:sh('$ kubectl get pod perdu        # pod placé sur noeud-fantome\nperdu   0/1   Terminating\n$ kubectl get events --field-selector involvedObject.name=perdu\nNormal   TaintManagerEviction   pod/perdu   Marking for deletion Pod default/perdu\n$ kubectl delete node noeud-fantome\n… 40 s plus tard\nError from server (NotFound): pods "perdu" not found')},
'Le pod reste Terminating : aucun kubelet ne peut confirmer son arrêt. Il disparaît quand le nœud revient ou est supprimé ; le ramasse-miettes des pods supprime alors les pods liés à un nœud qui n’existe plus. Pour un StatefulSet, ne forcez pas la suppression tant que la machine n’est pas réellement arrêtée ({@haute-dispo}).']},
{s:2,h:'Un nœud sous pression',b:[
'Quand une ressource manque, le kubelet passe la condition correspondante à True, et un taint écarte les nouveaux pods : node.kubernetes.io/memory-pressure, disk-pressure ou pid-pressure. Essai réel, avec un seuil d’éviction disque volontairement trop haut :',
{code:sh('$ kubectl describe node vm\nTaints:   node.kubernetes.io/disk-pressure:NoSchedule\n  DiskPressure   True   KubeletHasDiskPressure   kubelet has disk pressure\n$ kubectl get events -A | grep Evicted\nbg   Warning   Evicted   pod/shop-blue-cdcb6b7d4-4krx2   The node had condition: [DiskPressure].\n$ kubectl -n depan describe pod backend-75d4b9657c-fggbd\n0/1 nodes are available: 1 node(s) had untolerated taint(s).')},
'Les pods en place sont évincés selon l’ordre vu dans la leçon Ressources ({@requests-limits}), les nouveaux restent Pending. Le nœud reste pourtant Ready : il fonctionne, mais manque de place.',
{table:[['Condition à True','Pistes'],['DiskPressure','images inutilisées, logs, volumes emptyDir'],['MemoryPressure','requests trop basses, fuite mémoire ({@requests-limits})'],['PIDPressure','un programme qui crée des processus sans fin']]}]},
{s:3,h:'Le kubelet et le runtime',b:[
'Si un nœud est NotReady, on se connecte sur la machine. La documentation donne les journaux à lire ; avec k3s, kubelet et plan de contrôle tournent dans le processus k3s.',
{table:[['Installation','Journal du kubelet'],['kubeadm (systemd)','journalctl -u kubelet'],['k3s (systemd)','journalctl -u k3s'],['k3s (OpenRC)','/var/log/k3s.log']]},
'crictl interroge directement le moteur de conteneurs par l’interface CRI, sans passer par l’API Kubernetes ({@plan-de-controle}) : utile quand l’API ne répond pas.',
{code:sh('$ crictl pods                  # k3s : k3s crictl pods\nPOD ID          CREATED          STATE   NAME      NAMESPACE\n055e6c0ebf30d   24 seconds ago   Ready   client2   default\n$ crictl ps\nCONTAINER       IMAGE           STATE     NAME      POD ID\nc64d42fa110ba   0b96f470f4b8e   Running   client2   055e6c0ebf30d\n$ crictl logs <conteneur>\n$ curl http://127.0.0.1:10248/healthz      # santé du kubelet, sur le nœud\nok')}]},
{s:4,h:'Le plan de contrôle',b:[
'L’API server expose ses propres vérifications : /livez (vivant) et /readyz (prêt à servir). ?verbose détaille chaque vérification.',
{code:sh('$ kubectl get --raw \'/readyz?verbose\'     # extrait\n[+]autoregister-completion ok\n[+]poststarthook/apiservice-openapi-controller ok\n[+]shutdown ok\nreadyz check passed\n$ kubectl get --raw /livez\nok')},
{table:[['Installation','Où sont les composants'],['kubeadm','pods statiques décrits dans /etc/kubernetes/manifests, visibles dans kube-system ({@plan-de-controle})'],['k3s','dans le processus k3s : pas de pod kube-apiserver']]},
{note:'kubectl get componentstatuses fonctionne encore, mais renvoie « Warning: v1 ComponentStatus is deprecated in v1.19+ » : préférez /readyz et /livez ({@versions-api}).'}]},
{s:5,h:'Les certificats',b:[
'Les composants se parlent en TLS avec des certificats qui expirent. Un certificat expiré du plan de contrôle coupe la communication : kubectl, puis les nœuds, ne peuvent plus joindre l’API.',
{table:[['Installation','Durée','Renouvellement'],['kubeadm','1 an pour les certificats clients','à chaque mise à jour du plan de contrôle, ou kubeadm certs renew'],['k3s','365 jours','au démarrage de k3s, s’ils expirent dans moins de 120 jours']]},
{code:sh('$ kubeadm certs check-expiration        # kubeadm\n$ k3s certificate check --output table  # k3s (extrait)\nFILENAME               SUBJECT                 USAGES       EXPIRES                  RESIDUAL TIME   STATUS\nclient-scheduler.crt   system:kube-scheduler   ClientAuth   Nov 29, 2027 11:56 UTC   1 year          OK\n$ openssl x509 -in /var/lib/rancher/k3s/server/tls/serving-kube-apiserver.crt -noout -enddate\nnotAfter=Nov 29 11:56:03 2027 GMT')},
'Un cluster mis à jour régulièrement ({@administrer}) renouvelle donc ses certificats au passage ; un cluster oublié pendant un an tombe en panne d’un coup.']}],
recap:['Le kubelet renouvelle son Lease toutes les 10 s ; sans nouvelles pendant 50 s, Ready passe à Unknown.','Nœud perdu : taints unreachable, pods évincés mais Terminating jusqu’au retour ou à la suppression du nœud (vérifié).','Pression disque, mémoire ou PID : condition True, taint NoSchedule, évictions (vérifié avec DiskPressure).','Sur la machine : journal du kubelet (ou de k3s), crictl ; pour l’API : /readyz?verbose et /livez.','Certificats : 1 an avec kubeadm ; k3s renouvelle au démarrage à moins de 120 jours de l’expiration.']});

PLUS('depanner-noeud',{
analogy:[0,'Le Lease, c’est le pointage quotidien d’un salarié en déplacement : tant qu’il pointe, tout va bien ; s’il ne pointe plus, on ne sait pas s’il est malade ou sans réseau, alors on confie ses dossiers à d’autres.'],
cas:{h:'Plus rien ne marche un matin, un an après l’installation',b:[
'Un cluster kubeadm installé il y a un an, jamais mis à jour : kubectl renvoie une erreur de certificat, et les nœuds passent NotReady.',
{steps:['Sur un nœud du plan de contrôle : kubeadm certs check-expiration montre des certificats expirés.','Ils duraient un an, et seule une mise à jour du plan de contrôle les aurait renouvelés.','On renouvelle avec kubeadm certs renew all, on redémarre les composants du plan de contrôle, puis on planifie des mises à jour régulières ({@administrer}).']}]},
myths:[['« Un nœud NotReady est mort. »','Unknown veut seulement dire sans nouvelles ; ce peut être le réseau entre le nœud et l’API.'],
['« Les pods d’un nœud perdu sont relancés ailleurs aussitôt. »','Ils ont une toleration de 300 s par défaut, puis restent Terminating jusqu’au retour du nœud.'],
['« DiskPressure rend le nœud NotReady. »','Le nœud reste Ready ; il refuse seulement les nouveaux pods (vérifié).']]});

ANIM('depanner-noeud',1,{t:'Sans nouvelles du kubelet',h:220,
els:[['b','cp',10,80,160,60,'contrôleur des nœuds','ctl'],['b','n',260,40,240,70,'noeud-fantome|Ready ?','dim'],['p','p',380,170,'perdu'],['t','m',260,205,'']],
frames:[
['Le nœud est enregistré, mais aucun kubelet ne pointe.',{m:{l:'Lease jamais renouvelé'}}],
['Ready passe à Unknown : taints unreachable.',{n:{l:'noeud-fantome|Unknown · unreachable',c:'bad'}}],
['Après la toleration du pod, il est marqué pour suppression.',{p:{c:'res'},m:{l:'Terminating',c:'res'}}],
['Il ne disparaît qu’une fois le nœud supprimé.',{n:{o:0},p:{o:0},m:{l:'pods "perdu" not found',c:'ok'}}]]});

X('versions-api',{
learn:['Lire le groupe et la version d’une API','Distinguer alpha, beta et stable, et leur durée de vie','Repérer les avertissements de dépréciation','Trouver ce qui utilise une API dépréciée avant une mise à jour'],
pre:['objets-kubectl','administrer'],
refs:[['Kubernetes : Deprecation Policy','https://kubernetes.io/docs/reference/using-api/deprecation-policy/'],['Kubernetes : Deprecated API Migration Guide','https://kubernetes.io/docs/reference/using-api/deprecation-guide/'],['Kubernetes : API Overview (groupes et versions)','https://kubernetes.io/docs/reference/using-api/'],['Kubernetes : Versions in CustomResourceDefinitions','https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definition-versioning/'],['CNCF : référentiel CKAD 1.37','https://github.com/cncf/curriculum']],
read:[
{s:0,h:'Groupe et version',b:[
'La ligne apiVersion d’un fichier dit à quel groupe d’API appartient le type, et dans quelle version ({@objets-kubectl}).',
{table:[['apiVersion','Groupe','Version'],['v1','le groupe de base (pods, services, secrets…), sans nom','v1'],['apps/v1','apps','v1'],['networking.k8s.io/v1','networking.k8s.io','v1']]},
{code:sh('$ kubectl api-resources --api-group=apps\nNAME                  SHORTNAMES   APIVERSION   NAMESPACED   KIND\ncontrollerrevisions                apps/v1      true         ControllerRevision\ndaemonsets            ds           apps/v1      true         DaemonSet\ndeployments           deploy       apps/v1      true         Deployment\nreplicasets           rs           apps/v1      true         ReplicaSet\nstatefulsets          sts          apps/v1      true         StatefulSet\n$ kubectl api-versions     # extrait\nadmissionregistration.k8s.io/v1 apiextensions.k8s.io/v1 apps/v1 autoscaling/v1 autoscaling/v2 batch/v1 …')},
'kubectl explain deployment affiche aussi le groupe (apps), le type et la version préférée (v1).']},
{s:1,h:'Alpha, beta, stable',b:[
'La politique de dépréciation de Kubernetes fixe la durée de vie d’une version d’API selon son niveau de stabilité :',
{table:[['Niveau','Exemple de nom','Durée de vie'],['alpha','v1alpha1','peut être retirée dans n’importe quelle version, sans préavis'],['beta','v1beta1','servie encore au moins 9 mois ou 3 versions mineures après sa dépréciation, le plus long des deux'],['stable (GA)','v1','peut être dépréciée, mais pas retirée au sein d’une version majeure de Kubernetes']]},
'Cette durée pour les beta couvre l’écart de versions autorisé entre composants ({@administrer}). En pratique : un fichier qui n’utilise que des versions v1 tient d’une version mineure à l’autre.']},
{s:2,h:'L’avertissement',b:[
'Quand une requête utilise une API dépréciée, l’API server renvoie un avertissement, que kubectl affiche. Deux essais réels sur Kubernetes 1.37 :',
{code:sh('$ kubectl get endpoints -n depan\nWarning: v1 Endpoints is deprecated in v1.33+; use discovery.k8s.io/v1 EndpointSlice\nNAME      ENDPOINTS                   AGE\nbackend   10.42.0.2:80,10.42.0.4:80   7m22s\n$ kubectl get componentstatuses\nWarning: v1 ComponentStatus is deprecated in v1.19+')},
'Une ressource personnalisée peut faire de même : une version marquée deprecated: true, avec un deprecationWarning, renvoie ce message à chaque utilisation ({@operateurs}).',
{code:sh('$ kubectl apply -f ticket-v1beta1.yaml\nWarning: docked.example.com/v1beta1 Ticket est obsolète ; utilisez docked.example.com/v1\nticket.docked.example.com/t1 created')}]},
{s:3,h:'Une API retirée',b:[
'Une fois retirée, une version n’est plus servie : le cluster ne reconnaît plus le type. Le guide de migration liste chaque retrait ; par exemple, Ingress en extensions/v1beta1 et networking.k8s.io/v1beta1 n’est plus servi depuis la 1.22.',
{code:sh('$ cat old.yaml\napiVersion: extensions/v1beta1\nkind: Ingress\n…\n$ kubectl apply -f old.yaml\nerror: resource mapping not found for name: "vieux" namespace: "" from "old.yaml": no matches for kind "Ingress" in version "extensions/v1beta1"\nensure CRDs are installed first')},
'Le même effet avec une ressource personnalisée, quand l’ancienne version passe à served: false :',
{code:sh('$ kubectl get tickets.v1beta1.docked.example.com\nError from server (NotFound): Unable to list "docked.example.com/v1beta1, Resource=tickets": the server could not find the requested resource\n$ kubectl get tickets.v1.docked.example.com\nNAME   AGE\nt1     4s')},
{note:'Le guide de migration ne liste aucun retrait d’API intégrée après la 1.32 (flowcontrol.apiserver.k8s.io/v1beta3). Consultez-le avant chaque mise à jour : de nouveaux retraits peuvent y être annoncés.'}]},
{s:4,h:'Trouver les utilisateurs',b:[
'Avant une mise à jour, il faut savoir ce qui appelle encore une API dépréciée : fichiers, charts Helm, opérateurs, scripts. Le serveur compte ces appels dans une métrique :',
{code:sh('$ kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis\napiserver_requested_deprecated_apis{group="",removed_release="",resource="endpoints",subresource="",version="v1"} 1')},
{table:[['Champ','Sens'],['group, version, resource','l’API dépréciée appelée'],['removed_release','la version où elle sera retirée ; vide si aucun retrait n’est prévu']]},
{steps:['Lire le guide de migration pour la version cible.','Chercher les apiVersion concernées dans les dépôts (fichiers, charts, valeurs Helm).','Vérifier la métrique sur le cluster : elle voit aussi ce qui n’est pas dans Git.','Migrer, puis mettre à jour le cluster ({@administrer}).']},
'Le guide cite aussi l’extension kubectl convert, qui réécrit un fichier vers une version plus récente d’une API.']},
{s:5,h:'Une seule version stockée',b:[
'Un type d’objet peut être servi dans plusieurs versions, mais chaque objet est stocké dans une seule, la version de stockage. Le serveur convertit à la lecture. Essai réel avec une ressource personnalisée à deux versions (v1beta1 servie et dépréciée, v1 servie et stockée) :',
{code:sh('$ kubectl apply -f ticket-v1beta1.yaml      # créé en v1beta1\n$ kubectl get tickets.v1.docked.example.com t1 -o jsonpath=\'{.apiVersion} {.spec}\'\ndocked.example.com/v1 {"titre":"panne"}\n$ kubectl get crd tickets.docked.example.com -o jsonpath=\'{.status.storedVersions}\'\n["v1"]')},
'L’objet créé en v1beta1 se relit en v1, et la ressource ne note que v1 comme version stockée. Si d’anciens objets restaient stockés dans une version à retirer, il faudrait les réécrire d’abord, comme pour le rechiffrement des Secrets ({@chiffrement-audit}).']}],
recap:['apiVersion = groupe/version ; v1 seul = groupe de base ; kubectl api-resources et api-versions pour lister.','alpha : retrait sans préavis ; beta : 9 mois ou 3 versions après dépréciation ; GA : pas de retrait dans la version majeure.','Une API dépréciée renvoie un Warning (vérifié : v1 Endpoints, depuis 1.33).','Une API retirée est refusée : no matches for kind (vérifié : Ingress extensions/v1beta1, retiré en 1.22).','Avant une mise à jour : guide de migration et métrique apiserver_requested_deprecated_apis.']});

PLUS('versions-api',{
analogy:[1,'Les versions d’API, ce sont les prises électriques d’un bâtiment en rénovation : les nouvelles sont posées à côté des anciennes, on prévient longtemps à l’avance avant de couper les anciennes, et un appareil resté branché dessus s’arrête le jour de la coupure.'],
cas:{h:'Un déploiement qui échoue juste après la mise à jour du cluster',b:[
'Après la mise à jour du cluster, la CI échoue sur un chart : « no matches for kind ».',
{steps:['Le chart utilisait une version beta d’une API, dépréciée plusieurs versions plus tôt.','Les avertissements apparaissaient dans les logs de la CI depuis des mois, sans que personne ne les lise.','On migre le chart vers la version stable, et on ajoute à la procédure de mise à jour la lecture du guide de migration et de la métrique apiserver_requested_deprecated_apis.']}]},
myths:[['« Une API beta peut disparaître à la version suivante. »','Elle reste au moins 9 mois ou 3 versions après sa dépréciation.'],
['« Si kubectl apply marche, mes fichiers sont à jour. »','Une API dépréciée marche encore : regardez les Warning.'],
['« Un objet est stocké en double, dans chaque version. »','Il est stocké dans une seule version et converti à la lecture.']]});

ANIM('versions-api',3,{t:'De dépréciée à retirée',h:220,
els:[['b','f',10,80,170,60,'old.yaml|extensions/v1beta1','dat'],['b','api',260,80,150,60,'API server|1.21','net'],['t','m',260,190,'']],
frames:[
['Le fichier utilise une version beta d’Ingress.',{}],
['Tant qu’elle est servie, elle marche, avec un avertissement.',{api:{c:'res'},m:{l:'Warning: … is deprecated',c:'res'}}],
['Le cluster passe en 1.22 : la version n’est plus servie.',{api:{l:'API server|1.22',c:'acc'}}],
['Le fichier est refusé.',{f:{c:'bad'},m:{l:'no matches for kind "Ingress" in version "extensions/v1beta1"',c:'bad'}}]]});

X('chiffrement-audit',{
learn:['Constater qu’un Secret est stocké en clair par défaut','Activer le chiffrement au repos et vérifier qu’il fonctionne','Rechiffrer les Secrets existants','Écrire une politique d’audit et lire le journal'],
pre:['config-secrets','rbac'],
refs:[['Kubernetes : Encrypting Confidential Data at Rest','https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/'],['Kubernetes : KMS provider for data encryption','https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/'],['Kubernetes : Auditing','https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/'],['K3s : Secrets Encryption','https://docs.k3s.io/security/secrets-encryption'],['CNCF : référentiel CKS 1.37','https://github.com/cncf/curriculum']],
read:[
{s:0,h:'En clair dans la base',b:[
'Un Secret n’est qu’encodé en base64 ({@config-secrets}). Sans configuration, l’API server l’écrit tel quel dans son stockage (etcd, ou la base SQLite de k3s) : quiconque lit la base ou une sauvegarde lit les mots de passe. La documentation le dit : le fournisseur par défaut, identity, n’apporte aucune confidentialité.',
'Essai réel, chiffrement désactivé : un Secret avant2 est créé, puis on lit directement la base SQLite de k3s (table kine).',
{code:sh('$ k3s secrets-encrypt status\nEncryption Status: Disabled\n$ kubectl create secret generic avant2 --from-literal=motdepasse=EN-CLAIR-789\n# lecture directe de la base\navant2: début=b\'k8s\\x00\\n\\x0c\\n\\x02v1\\x12\\x06Secret…\'  mot de passe lisible=True')},
'Les droits RBAC sur les Secrets ({@rbac}) ne protègent que l’accès par l’API, pas la base elle-même.']},
{s:1,h:'Le chiffrement au repos',b:[
'Une EncryptionConfiguration, passée à l’API server (option --encryption-provider-config), dit quelles ressources chiffrer et avec quels fournisseurs :',
{code:ym('apiVersion: apiserver.config.k8s.io/v1\nkind: EncryptionConfiguration\nresources:\n- resources: [secrets]\n  providers:\n  - secretbox:\n      keys:\n      - {name: cle1, secret: <32 octets aléatoires, en base64>}\n  - identity: {}     # pour relire ce qui a été écrit en clair')},
'Le premier fournisseur de la liste chiffre ce qui est écrit ; tous servent à relire. identity en premier veut dire : pas de chiffrement.',
{table:[['Fournisseur','Avis de la documentation'],['identity','aucun chiffrement'],['aescbc','déconseillé (vulnérable aux attaques par oracle de remplissage), clé sur le plan de contrôle'],['aesgcm','déconseillé sauf avec une rotation automatique des clés'],['secretbox','solide, clé sur le plan de contrôle'],['kms v2','le plus solide : clé gérée par un service externe (KMS), stable depuis 1.29']]},
{warn:'Avec aescbc, aesgcm ou secretbox, la clé est dans un fichier sur le plan de contrôle : quiconque y accède peut déchiffrer. Avec kms, la documentation précise que les clés sont gardées hors du cluster (module matériel ou service de chiffrement du fournisseur cloud).'}]},
{s:2,h:'Vérifier dans la base',b:[
'k3s génère lui-même la configuration avec --secrets-encryption, et la gère avec k3s secrets-encrypt. Par défaut, il utilise aescbc ; --secrets-encryption-provider=secretbox choisit secretbox (versions d’avril 2025 et après).',
{code:sh('$ k3s secrets-encrypt status\nEncryption Status: Enabled\nActive  Key Type  Name\n *      AES-CBC   aescbckey\n# /var/lib/rancher/k3s/server/cred/encryption-config.json (droits -rw------- root)\nressources : [\'secrets\']   fournisseurs : [\'aescbc\', \'identity\']\n$ kubectl create secret generic apres --from-literal=motdepasse=APRES-chiffrement-456\n# lecture directe de la base\napres: début=b\'k8s:enc:aescbc:v1:aescbckey:…\'  mot de passe lisible=False\n$ kubectl get secret apres -o jsonpath=\'{.data.motdepasse}\' | base64 -d\nAPRES-chiffrement-456')},
'La base ne contient plus que des octets chiffrés, précédés du nom du fournisseur et de la clé ; l’API, elle, rend toujours le Secret en clair aux comptes autorisés. Le chiffrement protège la base et ses sauvegardes, pas l’accès par l’API.']},
{s:3,h:'Rechiffrer l’existant',b:[
'Le chiffrement ne s’applique qu’aux écritures. Essai réel : avant2, écrit quand le chiffrement était désactivé, est resté en clair après l’activation, jusqu’à ce qu’on le réécrive.',
{code:sh('$ k3s secrets-encrypt enable   # puis redémarrage de k3s\nEncryption Status: Enabled\navant2: début=b\'k8s\\x00\\n\\x0c\\n\\x02v1…\'          mot de passe lisible=True\n$ kubectl get secrets --all-namespaces -o json | kubectl replace -f -\nsecret/… replaced\navant2: début=b\'k8s:enc:aescbc:v1:aescbckey:…\'   mot de passe lisible=False\n$ kubectl get secret avant2 -o jsonpath=\'{.data.motdepasse}\' | base64 -d\nEN-CLAIR-789')},
'C’est la commande donnée par la documentation : elle relit chaque Secret et le réécrit à l’identique, donc chiffré. À faire en administrateur, après l’activation du chiffrement et après chaque changement de clé.',
{note:'Gardez identity en dernier fournisseur tant que des Secrets en clair peuvent exister : sans lui, l’API ne saurait plus les relire.'}]},
{s:4,h:'Une politique d’audit',b:[
'Le journal d’audit enregistre les requêtes faites à l’API : qui, quoi, quand, avec quel résultat. Une politique, passée à l’API server (--audit-policy-file, avec --audit-log-path pour le fichier), dit quoi noter.',
{code:ym('apiVersion: audit.k8s.io/v1\nkind: Policy\nomitStages: [RequestReceived]\nrules:\n- level: Metadata          # qui, quoi, quand, sans le contenu\n  resources: [{group: "", resources: [secrets]}]\n- level: RequestResponse   # avec la requête et la réponse\n  verbs: [delete]\n  resources: [{group: apps, resources: [deployments]}]\n- level: None              # le reste n’est pas noté','audit-policy.yaml')},
{table:[['Niveau','Contenu noté'],['None','rien'],['Metadata','utilisateur, heure, ressource, verbe, sans le contenu'],['Request','les métadonnées et le corps de la requête'],['RequestResponse','les métadonnées, la requête et la réponse']]},
'Chaque requête est comparée aux règles dans l’ordre ; la première qui correspond fixe son niveau. Une requête passe par des étapes (RequestReceived, ResponseStarted, ResponseComplete, Panic) ; omitStages évite d’en noter certaines.',
{warn:'Ne mettez pas les Secrets au niveau Request ou RequestResponse : leur contenu se retrouverait en clair dans le journal.'}]},
{s:5,h:'Lire le journal',b:[
'Chaque ligne du journal est un événement JSON. Essai réel sur k3s, après une lecture du Secret avant, la même lecture faite en tant qu’alice (qui n’en a pas le droit, {@rbac}), et la suppression d’un Deployment jetable :',
{code:tx('Metadata        get    secrets/avant      user=system:admin                    code=200 décision=allow\nMetadata        get    secrets/avant      user=system:admin (en tant que alice) code=403 décision=forbid\nRequestResponse delete deployments/jetable user=system:admin                   code=200 décision=allow','résumé de /var/log/docked-audit.log')},
'Pour les Secrets, le journal dit qui les a lus ou s’est vu refuser l’accès, sans en contenir la valeur ; pour la suppression du Deployment, il contient aussi la requête et la réponse.',
{table:[['Question','Champ de l’événement'],['qui ?','user, et impersonatedUser si --as a servi'],['quoi ?','verb, objectRef (ressource, namespace, nom)'],['résultat ?','responseStatus.code, annotation authorization.k8s.io/decision']]},
'Un journal d’audit resté sur la machine disparaît avec elle et n’est lu par personne : envoyez-le vers votre outil de logs ({@observabilite}).']}],
recap:['Par défaut, les Secrets sont stockés en clair (vérifié dans la base de k3s).','EncryptionConfiguration : le premier fournisseur chiffre ; kms v2 recommandé, aescbc déconseillé par la documentation.','k3s --secrets-encryption : nouveaux Secrets préfixés k8s:enc:aescbc:v1: dans la base (vérifié).','Les anciens restent en clair jusqu’à kubectl get secrets -A -o json | kubectl replace -f - (vérifié).','Audit : règles dans l’ordre, niveaux None à RequestResponse ; Metadata pour les Secrets (vérifié : 403 d’alice tracé).']});

PLUS('chiffrement-audit',{
analogy:[1,'Le chiffrement au repos, c’est mettre les documents dans un coffre plutôt que dans un tiroir : un cambrioleur qui emporte le meuble n’a rien de lisible. Le journal d’audit, c’est le registre des visiteurs à l’accueil.'],
cas:{h:'Une sauvegarde de la base copiée sur un partage',b:[
'Une sauvegarde d’etcd a été copiée par erreur sur un partage réseau accessible à de nombreuses personnes.',
{steps:['Sans chiffrement au repos, tous les Secrets du cluster y sont lisibles : il faut les considérer comme exposés et les renouveler.','On active le chiffrement (kms v2 si un gestionnaire de clés est disponible), on rechiffre tous les Secrets, puis on renouvelle les mots de passe et jetons.','Le journal d’audit, centralisé, permet ensuite de vérifier qui a lu quels Secrets pendant la période.']}]},
myths:[['« base64, c’est déjà chiffré. »','C’est un simple encodage, réversible par tous.'],
['« Activer le chiffrement protège aussi les anciens Secrets. »','Seulement après leur réécriture (vérifié).'],
['« Avec le chiffrement, kubectl get secret ne montre plus rien. »','L’API déchiffre pour les comptes autorisés : c’est le stockage qui est protégé.']]});

ANIM('chiffrement-audit',3,{t:'Rechiffrer l’existant',h:220,
els:[['b','api',10,80,160,60,'API server|chiffrement activé','net'],['b','a',280,30,230,60,'avant2|en clair','bad'],['b','n',280,130,230,60,'apres|k8s:enc:aescbc:v1:','ok'],['t','m',260,212,'']],
frames:[
['Le chiffrement est activé : les nouvelles écritures sont chiffrées.',{}],
['Mais un Secret écrit avant reste en clair dans la base.',{a:{c:'bad'},m:{l:'mot de passe lisible = True',c:'bad'}}],
['kubectl replace réécrit chaque Secret à l’identique.',{api:{c:'acc'},m:{l:'get secrets -A -o json | kubectl replace -f -',c:'acc'}}],
['Il est désormais chiffré, comme les autres.',{a:{l:'avant2|k8s:enc:aescbc:v1:',c:'ok'},m:{l:'mot de passe lisible = False',c:'ok'}}]]});

//@@GLOSS
compose:G('Docker Compose','Un outil qui lance plusieurs conteneurs décrits dans un seul fichier, compose.yaml, sur une machine Docker.',['Docker Compose','Compose','compose.yaml']),
healthcheck:G('Healthcheck','Une commande répétée par Docker pour savoir si un conteneur est prêt ; réussie quand elle sort avec le code 0.',['healthcheck']),
bluegreen:G('Blue/green','Une technique de mise en production : la nouvelle version tourne à côté de l’ancienne, et on bascule tout le trafic d’un coup.',['blue/green']),
lease:G('Lease du nœud','Un objet du namespace kube-node-lease que le kubelet renouvelle toutes les 10 secondes pour signaler que le nœud est vivant.',['Lease','Leases']),
crictl:G('crictl','Un outil en ligne de commande qui interroge le moteur de conteneurs d’un nœud par l’interface CRI, sans passer par l’API Kubernetes.',['crictl']),
deprecation:G('Dépréciation d’API','L’annonce qu’une version d’API sera retirée ; elle reste servie un temps, avec un avertissement à chaque utilisation.',['dépréciée','dépréciées','dépréciation','dépréciations']),
chiffrementrepos:G('Chiffrement au repos','Le chiffrement des données avant leur écriture dans le stockage du cluster (etcd), réglé par une EncryptionConfiguration.',['chiffrement au repos','EncryptionConfiguration'])
