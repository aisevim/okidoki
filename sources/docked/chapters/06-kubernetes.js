/* Chapitre 6 · Kubernetes — cours détaillé
   Sources : kubernetes.io (components, controlling access, leases, nodes, kube-controller-manager, controllers,
   API concepts, static pods, server-side apply, objects, labels, annotations, kubeconfig, finalizers, pods, sidecars,
   init containers, pod lifecycle, StatefulSet, DaemonSet, Job, CronJob, scheduler, taints, affinity, topology spread,
   priority) ; etcd.io FAQ ; docs.k3s.io. Tests réels : cluster k3s v1.37.2+k3s1 (un nœud), containerd 2.3.7. */

X('plan-de-controle',{
learn:['Nommer les composants du plan de contrôle et ce que fait chacun','Expliquer pourquoi tout passe par l’API server, et les trois contrôles qu’il applique','Dire ce que contient etcd, et combien de pannes une grappe de 3 ou 5 membres supporte','Suivre un kubectl apply jusqu’au démarrage du conteneur sur un nœud'],
pre:['conteneur-ou-vm'],
refs:[['Kubernetes : Components','https://kubernetes.io/docs/concepts/overview/components/'],['Kubernetes : Controlling Access to the API','https://kubernetes.io/docs/concepts/security/controlling-access/'],['Kubernetes : API concepts (watch, resourceVersion)','https://kubernetes.io/docs/reference/using-api/api-concepts/'],['etcd : FAQ','https://etcd.io/docs/v3.6/faq/'],['Kubernetes : Leases','https://kubernetes.io/docs/concepts/architecture/leases/'],['Kubernetes : Controllers','https://kubernetes.io/docs/concepts/architecture/controller/'],['Kubernetes : Static Pods','https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/'],['Kubernetes : Container Runtime Interface','https://kubernetes.io/docs/concepts/containers/cri/'],['Kubernetes : Server-Side Apply','https://kubernetes.io/docs/reference/using-api/server-side-apply/'],['K3s : datastore','https://docs.k3s.io/datastore']],
read:[
{s:0,h:'Qui décide de quoi ?',b:[
'Des dizaines de machines, des centaines de conteneurs. Il faut quelqu’un pour choisir où chaque conteneur tourne, le relancer quand il tombe, et se souvenir de ce qui doit exister. Dans Kubernetes, ce rôle est tenu par le plan de contrôle (control plane) ; les machines qui font tourner les applications s’appellent les nœuds (nodes), présentés en détail dans la leçon suivante ({@noeuds}).',
{table:[['Composant','Rôle, d’après la documentation'],['kube-apiserver','le serveur qui expose l’API HTTP de Kubernetes'],['etcd','la base clé-valeur, cohérente et hautement disponible, de toutes les données de l’API'],['kube-scheduler','cherche les pods pas encore placés et leur choisit un nœud'],['kube-controller-manager','fait tourner les contrôleurs, qui mettent en œuvre le comportement de l’API'],['cloud-controller-manager (facultatif)','fait le lien avec le fournisseur cloud'],['kubelet (sur chaque nœud)','s’assure que les pods tournent, avec leurs conteneurs'],['kube-proxy (facultatif, sur chaque nœud)','maintient les règles réseau qui font marcher les Services'],['runtime de conteneurs (sur chaque nœud)','fait tourner les conteneurs, par exemple containerd']]},
'Les exemples de ce chapitre ont été lancés sur un vrai cluster k3s 1.37, une distribution légère qui tient sur une machine :',
{code:sh('$ kubectl get nodes -o wide     # extrait\nNAME   STATUS   ROLES           AGE   VERSION        CONTAINER-RUNTIME\nvm     Ready    control-plane   51s   v1.37.2+k3s1   containerd://2.3.7-k3s1')}]},
{s:1,h:'kube-apiserver, la seule porte',b:[
'Tout passe par l’API server : kubectl, les autres composants du plan de contrôle, les kubelets des nœuds. C’est une API HTTP, protégée par TLS, qui écoute par défaut sur le port 6443. kubectl n’est qu’un client HTTP ; avec -v=6, il affiche les requêtes qu’il envoie :',
{code:sh('$ kubectl get pods -v=6 2>&1 | grep Response    # extrait\n"Response" verb="GET" url="https://127.0.0.1:6443/api/v1/namespaces/default/pods?limit=500" status="200 OK" milliseconds=4')},
'Chaque requête passe trois contrôles, dans l’ordre, avant d’être enregistrée :',
{steps:['Authentification : qui parle ? (certificat, jeton…). Sinon, refus avec le code HTTP 401.','Autorisation : a-t-il le droit de faire cette action ? Le plus souvent avec RBAC ({@rbac}). Si tous les modules refusent, code 403.','Contrôle d’admission : des modules peuvent modifier ou refuser la requête ; un seul refus suffit à la rejeter. L’objet est ensuite validé, puis écrit dans la base.']},
{code:sh('$ kubectl auth can-i create pods\nyes\n$ kubectl auth can-i create pods --as alice\nno')},
'L’API est rangée par groupes et versions : /api/v1 pour le cœur (pods, Services…), /apis/apps/v1 pour les Deployments, /apis/batch/v1 pour les Jobs.',
{code:sh('$ kubectl api-versions     # extrait\napps/v1\nbatch/v1\ncoordination.k8s.io/v1\ngateway.networking.k8s.io/v1\nv1')}]},
{s:2,h:'etcd, la mémoire du cluster',b:[
'etcd est une base clé-valeur distribuée qui stocke tous les objets du cluster. Ses membres s’accordent grâce à l’algorithme de consensus Raft : une écriture n’est acquise qu’une fois acceptée par une majorité. Seul l’API server lui parle.',
{table:[['Membres','Majorité nécessaire','Pannes supportées'],['3','2','1'],['5','3','2']]},
'La documentation d’etcd recommande un nombre impair de membres : passer de 3 à 4 n’apporte aucune tolérance de plus.',
{table:[['Point de vigilance','D’après la FAQ d’etcd'],['disque','la latence d’écriture (fsync) fait partie de la disponibilité du leader ; surveiller wal_fsync_duration_seconds, avec un 99e centile sous 10 ms'],['taille','quota de stockage de 2 Go par défaut, réglable ; 8 Go au plus conseillé']]},
{warn:'Perdre etcd sans sauvegarde, c’est perdre l’état du cluster. On la sauvegarde avec etcdctl snapshot save ({@administrer}).'},
{note:'k3s, utilisé pour les exemples, stocke par défaut ses données dans SQLite au lieu d’etcd ; il passe à un etcd intégré pour les clusters à plusieurs serveurs, où SQLite ne peut pas servir.'}]},
{s:3,h:'Le scheduler et les contrôleurs',b:[
'Le scheduler et les contrôleurs ne s’appellent jamais entre eux. Ils observent l’API et y écrivent leurs décisions.',
'Observer, c’est ouvrir un watch : une requête HTTP qui reste ouverte, sur laquelle l’API pousse chaque changement. Chaque objet porte un numéro de version, resourceVersion, qui permet de reprendre un watch interrompu sans rien manquer. Sortie réelle d’un watch sur les pods :',
{code:sh('$ kubectl get --raw "/api/v1/namespaces/default/pods?watch=1&labelSelector=app%3Dweb" | head -c 120\n{"type":"ADDED","object":{"kind":"Pod","apiVersion":"v1","metadata":{"name":"web-687b9b4fc5-648zb",…')},
{table:[['Composant','Ce qu’il observe','Ce qu’il écrit'],['kube-scheduler','les pods sans nœud','le nœud choisi pour chacun ({@scheduler})'],['kube-controller-manager','Deployments, ReplicaSets, nœuds, Jobs…','les objets à créer ou supprimer pour rejoindre l’état voulu ({@reconciliation})']]},
'Les contrôleurs intégrés tournent tous dans le même programme, kube-controller-manager. En haute disponibilité, plusieurs exemplaires du scheduler et du controller-manager tournent, mais un seul agit à la fois : ils élisent un leader grâce à un objet Lease.',
{note:'Si un client met à jour un objet à partir d’un resourceVersion périmé, l’API refuse avec 409 Conflict : c’est la concurrence optimiste. Le client relit et recommence.'}]},
{s:4,h:'Sur chaque nœud',b:[
'Le kubelet, l’agent de chaque nœud, surveille les pods affectés à son nœud et les fait tourner par le runtime de conteneurs (containerd, CRI-O…). Il lui parle par la CRI (Container Runtime Interface), en gRPC. crictl interroge directement le runtime, sans passer par l’API :',
{code:sh('$ sudo k3s crictl ps     # extrait\nCONTAINER       IMAGE           CREATED              STATE     NAME   POD ID\n447a1a9199b4b   5e04471b870f1   About a minute ago   Running   web    e5be05be44251')},
'Le kubelet signale aussi que son nœud est en vie. Chaque nœud a un objet Lease du même nom dans le namespace kube-node-lease ; chaque battement de cœur met à jour son champ renewTime. Mesure réelle : deux lectures à 12 secondes d’écart montrent un renouvellement toutes les 10 secondes environ.',
{code:sh('$ kubectl get lease -n kube-node-lease vm -o jsonpath=\'{.spec.leaseDurationSeconds} {.spec.renewTime}\'\n40 2026-11-29T12:59:46.193069Z\n$ sleep 12; kubectl get lease -n kube-node-lease vm -o jsonpath=\'{.spec.renewTime}\'\n2026-11-29T12:59:56.484915Z')},
{table:[['Installation','Où tourne le plan de contrôle'],['kubeadm','en pods statiques : le kubelet les lance à partir de fichiers locaux (par exemple /etc/kubernetes/manifests) et l’API en montre un reflet en lecture seule'],['k3s','dans un seul processus, k3s server : kubectl get pods -n kube-system ne montre que CoreDNS et les modules ajoutés'],['service managé (cloud)','chez le fournisseur : on ne voit que l’API']]},
{code:sh('$ kubectl get pods -n kube-system     # k3s\nNAME                                      READY   STATUS      RESTARTS   AGE\ncoredns-577d995dff-9kxf2                  1/1     Running     0          3m11s\nhelm-install-gateway-api-crd-nbths        0/1     Completed   0          3m11s\nlocal-path-provisioner-56c6584955-xbtr5   1/1     Running     0          3m11s')}]},
{s:5,h:'kubectl apply, de bout en bout',b:[
'Une commande déclenche toute la chaîne, sans qu’aucune pièce n’appelle directement la suivante :',
{steps:['kubectl envoie le Deployment à l’API server, qui l’authentifie, l’autorise, l’admet et l’écrit dans la base.','Le contrôleur des Deployments voit le nouvel objet et crée un ReplicaSet ; le contrôleur des ReplicaSets crée trois pods, sans nœud.','Le scheduler voit trois pods sans nœud et écrit pour chacun le nœud choisi.','Le kubelet de ce nœud voit des pods qui lui sont affectés, et demande au runtime de lancer les conteneurs.']},
'kubectl get events retrace cette chaîne. Extrait réel, après un passage de 3 à 5 réplicas :',
{code:sh('$ kubectl get events --sort-by=.lastTimestamp     # extrait\nNormal  ScalingReplicaSet  deployment/web            Scaled up replica set web-687b9b4fc5 from 3 to 5\nNormal  SuccessfulCreate   replicaset/web-687b9b4fc5 Created pod: web-687b9b4fc5-fs779\nNormal  Pulled             pod/web-687b9b4fc5-qntkw  Container image "web:1.0" already present on machine…\nNormal  Started            pod/web-687b9b4fc5-fs779  Container started')},
'Personne ne se parle directement : chacun lit et écrit l’état par l’API. Si un composant redémarre, il relit l’état et reprend là où il en était.',
{note:'kubectl apply --server-side laisse l’API fusionner les champs et noter quel outil possède quel champ, dans metadata.managedFields. Si un autre outil possède déjà un champ que l’on veut changer, l’API signale un conflit ({@objets-kubectl}).'}]}],
recap:['Le plan de contrôle regroupe l’API server, etcd, le scheduler et le controller-manager ; chaque nœud a un kubelet, un runtime et, souvent, kube-proxy.','Tout passe par l’API server : authentification (401), autorisation (403), admission, puis écriture.','etcd garde tout l’état ; 3 membres supportent 1 panne, 5 en supportent 2 ; il demande des disques rapides et une sauvegarde.','Scheduler et contrôleurs observent l’API par des watches et y écrivent leurs décisions ; un Lease désigne le leader en haute disponibilité.','Le kubelet fait tourner les pods de son nœud par la CRI et renouvelle son Lease environ toutes les 10 secondes.']});

PLUS('plan-de-controle',{
analogy:[3,'Le cluster fonctionne comme une cuisine de restaurant avec un tableau de commandes. Le serveur (kubectl) épingle une commande au tableau (l’API, qui la note dans le registre, etcd). Le chef de partie (le scheduler) écrit quel poste la prendra ; le cuisinier de ce poste (le kubelet) la voit et la prépare. Personne ne crie d’ordres : tout le monde lit le tableau.'],
cas:{h:'Un pod reste Pending, le scheduler est-il en panne ?',b:[
'Un nouveau déploiement crée des pods qui restent Pending. L’équipe se demande quel composant ne fait pas son travail.',
{steps:['kubectl get pod <nom> -o wide : la colonne NODE est vide. Le pod existe dans l’API, mais aucun nœud ne lui a été affecté.','kubectl describe pod <nom> : la section Events contient un message du scheduler, par exemple FailedScheduling avec la raison (pas assez de CPU, taint non toléré).','Si un message FailedScheduling est là, le scheduler marche : il n’a simplement trouvé aucun nœud qui convienne ({@scheduler}). Sans aucun événement, on regarde la santé du scheduler lui-même.']}]},
myths:[['« kubectl parle directement aux nœuds. »','kubectl ne parle qu’à l’API server ; ce sont les kubelets qui observent l’API.'],
['« Le scheduler démarre les conteneurs. »','Il écrit seulement le nœud choisi ; c’est le kubelet de ce nœud qui démarre les conteneurs.'],
['« Quatre membres etcd, c’est plus sûr que trois. »','Il faut toujours une majorité : avec 4 membres, on ne supporte encore qu’une panne. La documentation recommande un nombre impair.']]});

ANIM('plan-de-controle',5,{t:'Le trajet d’un kubectl apply',h:250,
els:[['b','kc',10,20,100,40,'kubectl'],['b','api',190,20,140,40,'kube-apiserver','ctl'],['b','db',400,20,110,40,'etcd','dat'],['b','cm',150,110,120,40,'contrôleurs'],['b','sc',290,110,120,40,'scheduler'],['b','kl',190,200,140,40,'kubelet du nœud'],['a','a1',110,40,188,40,'req'],['a','a2',330,40,398,40,'req'],['a','a3',210,108,230,62,'ctl'],['a','a4',350,108,300,62,'ctl'],['a','a5',260,198,260,62,'ctl'],['t','cap',260,175,'']],
frames:[
['kubectl envoie le Deployment à l’API server.',{a1:{o:1},a2:{o:0},a3:{o:0},a4:{o:0},a5:{o:0}}],
['L’API vérifie, puis écrit l’objet dans etcd.',{a2:{o:1},db:{c:'ok'}}],
['Les contrôleurs, qui observent l’API, créent un ReplicaSet puis trois pods sans nœud.',{a3:{o:1},cm:{c:'acc'},cap:{l:'watch'}}],
['Le scheduler voit les pods sans nœud et écrit le nœud choisi.',{a4:{o:1},sc:{c:'acc'}}],
['Le kubelet du nœud voit ses pods et demande au runtime de lancer les conteneurs.',{a5:{o:1},kl:{c:'ok'},cap:{l:'personne ne s’appelle directement',c:'ok'}}]]});

X('objets-kubectl',{
learn:['Écrire les quatre champs obligatoires d’un objet Kubernetes','Distinguer labels et annotations, et sélectionner des objets par label','Créer, lire, modifier et supprimer des objets avec kubectl, de façon déclarative','Vérifier sur quel cluster on travaille, et ce qu’un apply va changer'],
pre:['plan-de-controle'],
refs:[['Kubernetes : Objects In Kubernetes','https://kubernetes.io/docs/concepts/overview/working-with-objects/'],['Kubernetes : Recommended Labels','https://kubernetes.io/docs/concepts/overview/working-with-objects/common-labels/'],['Kubernetes : Annotations','https://kubernetes.io/docs/concepts/overview/working-with-objects/annotations/'],['Kubernetes : kubectl','https://kubernetes.io/docs/reference/kubectl/'],['Kubernetes : kubeconfig files','https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/'],['Kubernetes : Server-Side Apply','https://kubernetes.io/docs/reference/using-api/server-side-apply/']],
read:[
{s:0,h:'Tout est un objet',b:[
'Pod, Deployment, Service, Secret : Kubernetes ne connaît que des objets, enregistrés par l’API. La plupart ont deux parties :',
{table:[['Partie','Qui la remplit','Contenu'],['spec','vous, à la création','l’état voulu : ce que l’objet doit être'],['status','Kubernetes et ses composants','l’état constaté']]},
'D’après la documentation, le plan de contrôle gère en permanence l’état réel de chaque objet pour qu’il rejoigne l’état voulu. Créer un objet, c’est donc déclarer une intention ; les contrôleurs s’occupent du reste ({@reconciliation}).']},
{s:1,h:'Les quatre champs obligatoires',b:[
'Un fichier Kubernetes, appelé manifeste, est en général écrit en YAML. Il doit toujours contenir quatre champs :',
{code:ym('apiVersion: apps/v1      # groupe et version de l’API\nkind: Deployment         # le type d’objet\nmetadata:                # son identité\n  name: web\n  labels: {app: web}\nspec:                    # l’état voulu\n  replicas: 3\n  selector: {matchLabels: {app: web}}\n  template:\n    metadata: {labels: {app: web}}\n    spec:\n      containers:\n      - name: web\n        image: web:1.0\n        ports: [{containerPort: 80}]')},
{table:[['Champ','Contenu'],['apiVersion','la version de l’API utilisée : v1 pour le cœur, apps/v1 pour un Deployment'],['kind','le type d’objet'],['metadata','son identité : un name, et en option un namespace ({@namespaces-k8s}) et des labels'],['spec','l’état voulu']]},
'kubectl explain donne la documentation d’un champ, directement dans le terminal :',
{code:sh('$ kubectl explain deployment.spec.replicas\nGROUP:      apps\nKIND:       Deployment\nVERSION:    v1\n\nFIELD: replicas <integer>\n\nDESCRIPTION:\n    Number of desired pods. This is a pointer to distinguish between explicit\n    zero and not specified. Defaults to 1.')},
{warn:'Le YAML repose sur l’indentation : des espaces, jamais de tabulation. Plusieurs objets peuvent tenir dans un même fichier, séparés par une ligne ---.'}]},
{s:2,h:'Labels et annotations',b:[
'Labels et annotations sont des paires clé-valeur dans metadata, avec deux usages différents :',
{table:[['','Labels','Annotations'],['Rôle','sélectionner des objets','attacher des informations qui ne servent pas à sélectionner'],['Exemple','app=web, env=prod','une cause de changement, une configuration pour un outil'],['Taille','courts','peuvent être longs ou structurés (JSON) ; 256 Kio au total par objet']]},
'Les Services, les Deployments et kubectl -l retrouvent les objets par leurs labels :',
{code:sh('$ kubectl label deployment web env=prod\ndeployment.apps/web labeled\n$ kubectl get deploy -l env=prod\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    5/5     5            5           15s')},
{table:[['Label recommandé','Sens'],['app.kubernetes.io/name','le nom de l’application'],['app.kubernetes.io/instance','l’instance de cette application'],['app.kubernetes.io/version','sa version'],['app.kubernetes.io/component','son rôle dans l’architecture (database…)'],['app.kubernetes.io/part-of','l’application plus large dont elle fait partie'],['app.kubernetes.io/managed-by','l’outil qui la gère (Helm…)']]},
{note:'Les préfixes kubernetes.io/ et k8s.io/ sont réservés aux composants de Kubernetes.'}]},
{s:3,h:'Envoyer, lire, supprimer',b:[
'kubectl apply envoie le fichier à l’API, qui crée l’objet ou ne modifie que ce qui a changé. On peut le relancer sans risque : c’est l’approche déclarative. Sorties réelles :',
{code:sh('$ kubectl apply -f web.yaml\ndeployment.apps/web created\n$ kubectl apply -f web.yaml\ndeployment.apps/web unchanged\n$ kubectl get deployments\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    3/3     3            3           1s')},
{table:[['Commande','Effet'],['kubectl apply -f web.yaml','créer ou mettre à jour'],['kubectl get deployments','lister'],['kubectl get deployment web -o yaml','l’objet complet, status compris'],['kubectl describe deployment web','les détails lisibles et les événements'],['kubectl delete -f web.yaml','supprimer'],['--dry-run=server','faire valider par l’API sans rien créer : « deployment.apps/web created (server dry run) »'],['-o wide, -w','des colonnes en plus ; suivre les changements en direct']]},
'kubectl create et kubectl run créent directement, sans fichier : pratique pour essayer, mais rien ne garde la trace de ce qu’on a voulu. Avec un fichier versionné dans Git, l’état voulu est relisible et rejouable.']},
{s:4,h:'kubeconfig : sur quel cluster ?',b:[
'kubectl lit par défaut le fichier ~/.kube/config, le kubeconfig. La variable KUBECONFIG peut en désigner d’autres, fusionnés entre eux.',
{table:[['Élément','Contenu'],['clusters','les adresses des API et leurs certificats'],['users','les identifiants'],['contexts','un contexte associe un cluster, un utilisateur et un namespace par défaut'],['current-context','le contexte utilisé par toutes les commandes ; --context le remplace pour une commande']]},
{code:sh('$ kubectl config get-contexts\nCURRENT   NAME      CLUSTER   AUTHINFO   NAMESPACE\n*         default   default   default\n$ kubectl config current-context\ndefault\n$ kubectl config use-context test')},
{warn:'Vérifiez le contexte avant toute commande destructrice. Un prompt qui affiche le contexte courant évite de supprimer en production ce qu’on voulait supprimer en test.'}]},
{s:5,h:'Regarder avant d’agir',b:[
'kubectl diff montre ce qu’un apply changerait, sans rien changer. Sortie réelle, après avoir passé replicas de 5 à 4 dans le fichier :',
{code:sh('$ kubectl diff -f web.yaml     # extrait\n-  generation: 2\n+  generation: 3\n-  replicas: 5\n+  replicas: 4')},
'Le champ metadata.generation augmenterait : il compte les changements de spec.',
{table:[['Commande','À quoi elle sert'],['kubectl diff -f','voir ce qui va changer'],['kubectl explain <type>.<champ>','lire la documentation d’un champ'],['kubectl get events --sort-by=.lastTimestamp','voir ce qui vient de se passer']]},
'kubectl apply --server-side confie la fusion à l’API, qui note quel outil possède chaque champ dans metadata.managedFields. Si un champ appartient à un autre outil, par exemple replicas modifié par kubectl scale, l’apply échoue avec un conflit ; --force-conflicts reprend la main sur ce champ.']}],
recap:['Un objet a une spec (voulu, écrite par vous) et un status (constaté, rempli par Kubernetes).','Un manifeste contient toujours apiVersion, kind, metadata et spec ; kubectl explain documente chaque champ.','Les labels servent à sélectionner, les annotations à informer les outils.','kubectl apply crée ou met à jour et peut être rejoué ; --dry-run=server fait valider sans créer.','Le contexte du kubeconfig décide du cluster visé ; kubectl diff montre ce qu’un apply va changer.']});

PLUS('objets-kubectl',{
analogy:[0,'Un objet Kubernetes est un bon de commande : tu remplis la partie « ce que je veux » (spec), et le service livraison remplit la partie « ce qui a été livré » (status). Tant que les deux ne correspondent pas, il continue de livrer.'],
cas:{h:'Un apply qui supprime en production',b:[
'Un développeur lance kubectl delete -f web.yaml pour nettoyer son environnement de test. Quelques secondes plus tard, le site de production ne répond plus.',
{steps:['kubectl config current-context : le contexte courant était prod, resté actif depuis une intervention de la veille.','La commande a fait exactement ce qu’elle devait, mais sur le mauvais cluster.','Prévention : afficher le contexte dans le prompt, passer --context explicitement dans les scripts, et restreindre les droits de suppression en production ({@rbac}).']}]},
myths:[['« status s’écrit dans le fichier YAML. »','status est rempli par Kubernetes ; vous écrivez apiVersion, kind, metadata et spec.'],
['« Une annotation sert à sélectionner des pods. »','Seuls les labels servent à sélectionner ; les annotations sont des notes pour les outils.'],
['« kubectl apply recrée l’objet à chaque fois. »','Il ne modifie que ce qui a changé : « unchanged » si rien n’a bougé.']]});

ANIM('objets-kubectl',4,{t:'Un kubeconfig, plusieurs clusters',h:220,
els:[['b','cfg',10,80,150,60,'~/.kube/config','dat'],['b','t',330,20,180,50,'cluster test'],['b','p',330,150,180,50,'cluster prod'],['a','at',160,100,328,45,'dim'],['a','ap',160,120,328,175,'dim'],['t','cap',245,110,'']],
frames:[
['Le kubeconfig décrit deux contextes : test et prod.',{}],
['Le contexte courant est test : toutes les commandes partent vers ce cluster.',{at:{c:'ok'},t:{c:'ok'},cap:{l:'current-context: test'}}],
['kubectl config use-context prod : désormais, les mêmes commandes visent la production.',{at:{c:'dim'},t:{c:'def'},ap:{c:'bad'},p:{c:'bad'},cap:{l:'current-context: prod',c:'bad'}}],
['D’où le réflexe : kubectl config current-context avant toute commande destructrice.',{cfg:{c:'acc'}}]]});

X('reconciliation',{
learn:['Expliquer la différence entre décrire un état voulu et donner des ordres','Décrire la boucle observer, comparer, agir d’un contrôleur','Dire ce qui se passe, et au bout de combien de temps, quand un nœud tombe','Changer l’état voulu, et suivre le contrôleur jusqu’à ce qu’il l’atteigne'],
pre:['objets-kubectl'],
refs:[['Kubernetes : Controllers','https://kubernetes.io/docs/concepts/architecture/controller/'],['Kubernetes : Nodes','https://kubernetes.io/docs/concepts/architecture/nodes/'],['Kubernetes : kube-controller-manager (node-monitor-grace-period)','https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/'],['Kubernetes : Leases','https://kubernetes.io/docs/concepts/architecture/leases/'],['Kubernetes : API concepts (409 Conflict)','https://kubernetes.io/docs/reference/using-api/api-concepts/'],['Kubernetes : Finalizers','https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/']],
read:[
{s:0,h:'Décrire, pas ordonner',b:[
'On ne dit pas à Kubernetes « lance trois pods ». On déclare un état : « il doit exister trois réplicas de web ». À lui de le garantir, maintenant et plus tard.',
{code:ym('apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 3\n  selector:\n    matchLabels: {app: web}\n  template:\n    metadata:\n      labels: {app: web}\n    spec:\n      containers:\n      - name: web\n        image: web:1.0')},
'Un ordre s’exécute une fois. Un état voulu reste valable : si un pod disparaît dans une semaine, Kubernetes en recréera un, sans que personne relance la commande.',
{note:'metadata.generation augmente à chaque changement de la spec ; status.observedGeneration indique la dernière génération prise en compte par le contrôleur. Valeurs réelles : 1 1 après la création, 2 2 après un changement d’échelle. Quand les deux sont égales, le contrôleur a vu le dernier changement.'}]},
{s:1,h:'La boucle',b:[
'La documentation part de l’exemple du thermostat : la température demandée est l’état voulu, celle de la pièce l’état actuel, et le thermostat allume ou éteint le chauffage pour rapprocher l’un de l’autre. Un contrôleur Kubernetes fait la même chose avec les objets du cluster.',
{steps:['Observer : lire l’état réel (combien de pods existent avec ce label ?).','Comparer : le confronter à l’état voulu (spec.replicas).','Agir : demander à l’API de créer ou supprimer des objets pour réduire l’écart. Puis recommencer.']},
'Un contrôleur ne fait pas le travail lui-même. Le contrôleur des Jobs, par exemple, demande à l’API de créer ou supprimer des pods ; d’autres composants agissent ensuite sur ces pods.',
{table:[['Mécanisme','Rôle'],['concurrence optimiste','une mise à jour faite à partir d’un objet périmé est refusée (409 Conflict) ; le contrôleur relit et recommence'],['finalizers','une suppression marque l’objet (deletionTimestamp) mais ne l’efface qu’une fois que chaque contrôleur a retiré son finalizer, après avoir fait son ménage']]}]},
{s:2,h:'Un nœud tombe',b:[
'Le nœud A ne répond plus. Le kubelet ne renouvelle plus son Lease ({@plan-de-controle}). Le contrôleur des nœuds, qui vérifie l’état des nœuds toutes les 5 secondes, attend 50 secondes par défaut (réglage --node-monitor-grace-period) avant de passer le nœud à l’état Unknown.',
'Kubernetes pose alors sur le nœud un taint node.kubernetes.io/unreachable, d’effet NoExecute. Chaque pod reçoit par défaut une tolérance de 300 secondes à ce taint : passé ce délai, ses pods sont évincés. Tolérances réelles, ajoutées automatiquement à un pod qui n’en déclarait aucune :',
{code:tx('[{"effect":"NoExecute","key":"node.kubernetes.io/not-ready","operator":"Exists","tolerationSeconds":300},\n {"effect":"NoExecute","key":"node.kubernetes.io/unreachable","operator":"Exists","tolerationSeconds":300}]','spec.tolerations (JSON)')},
{table:[['Délai','Valeur par défaut'],['vérification des nœuds','toutes les 5 s'],['avant de déclarer le nœud Unknown','50 s'],['entre Unknown et la première éviction','5 min'],['rythme des évictions','0,1 par seconde : au plus un nœud toutes les 10 s']]},
'Un pod peut raccourcir ce délai en déclarant sa propre tolérance, avec un tolerationSeconds plus petit.']},
{s:3,h:'Réconcilier',b:[
'Le contrôleur du ReplicaSet constate qu’il manque des pods et en crée de nouveaux ; le scheduler les place sur les nœuds qui restent.',
'Le même mécanisme joue quand on supprime un pod à la main. Essai réel : on supprime un des trois pods ; trois secondes plus tard, un remplaçant tourne déjà, sous un autre nom.',
{code:sh('$ kubectl delete pod web-687b9b4fc5-2lv2s --wait=false\npod "web-687b9b4fc5-2lv2s" deleted from default namespace\n$ kubectl get pods -l app=web\nNAME                   READY   STATUS    RESTARTS   AGE\nweb-687b9b4fc5-648zb   1/1     Running   0          3s\nweb-687b9b4fc5-ncwkt   1/1     Running   0          13s\nweb-687b9b4fc5-pmhpb   1/1     Running   0          13s')},
'Le pod remplaçant n’est pas le pod d’origine réparé : c’est un nouveau pod, avec un nouveau nom et une nouvelle adresse ({@pods}).']},
{s:4,h:'Changer d’avis',b:[
'Pour changer quelque chose, on modifie l’état voulu ; la même boucle fait le reste. Passage réel de 3 à 5 réplicas :',
{code:sh('$ kubectl scale deployment web --replicas=5\ndeployment.apps/web scaled\n$ kubectl get deployment web\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\nweb    5/5     5            5           15s')},
'kubectl scale modifie spec.replicas. Un HorizontalPodAutoscaler peut le faire à votre place, selon la charge ({@autoscaling}).',
{warn:'Si le fichier du Deployment, versionné dans Git, dit toujours replicas: 3, le prochain kubectl apply ramènera l’objet à 3 réplicas. Une modification faite à la main est écrasée par l’état voulu suivant : on change donc le fichier plutôt que l’objet.'}]},
{s:5,h:'Tout est boucle',b:[
'Deployments, nœuds, Jobs, Services : chaque type d’objet a son contrôleur et sa boucle. Les contrôleurs intégrés tournent dans kube-controller-manager.',
{table:[['Contrôleur','État voulu','Ce qu’il fait'],['Deployment','un modèle de pod et un nombre de réplicas','gère des ReplicaSets, pour les mises à jour ({@rolling-update})'],['ReplicaSet','N pods identiques','crée ou supprime des pods'],['Node','des nœuds sains','surveille les Leases, pose les taints, déclenche les évictions'],['Job','N exécutions réussies','crée des pods jusqu’à atteindre le nombre demandé ({@charges})']]},
'Kubernetes n’exécute pas des ordres : il converge vers un état. Un opérateur applique la même idée à vos propres ressources : un nouveau type d’objet (une CRD) et un contrôleur qui le réconcilie, par exemple pour une base de données ({@operateurs}).']}],
recap:['On décrit un état voulu ; Kubernetes le garantit dans la durée.','Un contrôleur observe, compare et agit, en boucle, en passant par l’API.','Un nœud muet passe Unknown après 50 s ; ses pods sont évincés après 5 min de tolérance.','Le ReplicaSet recrée aussitôt les pods manquants : ce sont de nouveaux pods.','Changer l’état voulu (kubectl scale, ou mieux le fichier) suffit : la même boucle fait le reste.']});

PLUS('reconciliation',{
analogy:[1,'C’est le thermostat de la documentation : tu règles 20 °C, il mesure 18 °C, il chauffe ; il mesure 20 °C, il s’arrête. Tu ne lui dis jamais « chauffe dix minutes », tu lui dis ce que tu veux.'],
cas:{h:'Les réplicas reviennent toujours à 3',b:[
'Pendant un pic de trafic, un opérateur passe un Deployment à 10 réplicas avec kubectl scale. Une heure plus tard, il n’y en a de nouveau que 3.',
{steps:['L’outil de déploiement continu a relancé kubectl apply avec le fichier du dépôt, qui contient replicas: 3.','L’état voulu est redevenu 3 : le contrôleur a supprimé 7 pods, exactement comme prévu.','Correction : modifier le fichier dans le dépôt, ou laisser un HorizontalPodAutoscaler gérer le nombre de réplicas et retirer replicas du fichier ({@autoscaling}).']}]},
myths:[['« Kubernetes répare le pod qui a planté. »','Il en crée un nouveau, avec un autre nom et une autre adresse.'],
['« Un nœud qui tombe déplace ses pods tout de suite. »','Il faut 50 s pour le déclarer Unknown, puis 5 min de tolérance par défaut avant l’éviction.'],
['« kubectl scale, c’est définitif. »','C’est une modification de l’objet ; un prochain apply du fichier la remplace.']]});

ANIM('reconciliation',3,{t:'Observer, comparer, agir',h:230,
els:[['b','des',10,20,150,50,'voulu|replicas: 3','dat'],['b','ctl',190,90,140,50,'contrôleur','ctl'],['b','nA',380,20,130,80,'nœud A','dim'],['b','nB',380,130,130,80,'nœud B','dim'],['p','p1',415,60,'pod 1'],['p','p2',475,60,'pod 2'],['p','p3',445,170,'pod 3'],['p','p4',415,190,'pod 4','ok'],['p','p5',475,190,'pod 5','ok'],['t','cap',260,210,'']],
frames:[
['État voulu : 3 réplicas. Le contrôleur observe 3 pods : rien à faire.',{p4:{o:0},p5:{o:0}}],
['Le nœud A tombe. Au bout de 50 s puis 5 min de tolérance, ses deux pods sont évincés.',{nA:{c:'bad'},p1:{c:'bad'},p2:{c:'bad'},cap:{l:'réel : 1, voulu : 3',c:'bad'}}],
['Le contrôleur compare : il manque 2 pods. Il en demande 2 nouveaux à l’API.',{p1:{o:0},p2:{o:0},ctl:{c:'acc'},cap:{l:'écart : 2',c:'acc'}}],
['Le scheduler les place sur le nœud B ; l’écart est comblé.',{p4:{o:1},p5:{o:1},cap:{l:'réel : 3, voulu : 3',c:'ok'}}]]});

X('pods',{
learn:['Dire ce qu’est un pod et ce que ses conteneurs partagent','Ajouter un sidecar et des init containers, et prévoir leur ordre de démarrage','Lire la phase d’un pod et expliquer pourquoi un pod n’est jamais réparé','Choisir le bon objet pour ne jamais créer de pods à la main'],
pre:['reconciliation'],
refs:[['Kubernetes : Pods','https://kubernetes.io/docs/concepts/workloads/pods/'],['Kubernetes : Sidecar Containers','https://kubernetes.io/docs/concepts/workloads/pods/sidecar-containers/'],['Kubernetes : Init Containers','https://kubernetes.io/docs/concepts/workloads/pods/init-containers/'],['Kubernetes : Pod Lifecycle','https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/'],['Kubernetes : Resize CPU and Memory Resources','https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/'],['Kubernetes 1.35 : In-Place Pod Resize stable','https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/']],
read:[
{s:0,h:'La plus petite unité',b:[
'Kubernetes ne lance pas des conteneurs isolés, mais des pods. Un pod regroupe un ou plusieurs conteneurs qui vivent ensemble : ils tournent sur le même nœud, partagent la même adresse IP et peuvent partager des volumes. Un pod n’est jamais coupé entre deux nœuds.',
{code:sh('$ kubectl get pod duo -o wide     # un pod réel à trois conteneurs\nNAME   READY   STATUS    RESTARTS   AGE   IP           NODE\nduo    3/3     Running   0          2s    10.42.0.28   vm')},
'READY 3/3 : trois conteneurs prêts sur trois. Le pod a une seule adresse, 10.42.0.28, pour tous ses conteneurs.',
{warn:'La spec d’un pod est en grande partie figée après sa création. Essai réel : ajouter un conteneur à un pod qui tourne est refusé avec « pod updates may not add or remove containers ». Depuis Kubernetes 1.35, le CPU et la mémoire peuvent en revanche être changés sans recréer le pod (voir l’étape 6).'}]},
{s:1,h:'Un réseau partagé',b:[
'Les conteneurs d’un pod partagent le même namespace réseau ({@namespaces}) : une seule adresse IP, et ils se parlent par localhost. Essai réel, depuis le conteneur client vers le serveur web du même pod :',
{code:sh('$ kubectl exec duo -c client -- busybox wget -q -O- http://localhost:80/\nhello from duo')},
'Pour garder ces namespaces ouverts même quand un conteneur redémarre, le runtime crée d’abord un conteneur minuscule, le « sandbox » du pod. Sur le cluster de test, crictl montre qu’il utilise l’image pause :',
{code:sh('$ sudo k3s crictl inspectp <id du pod> | grep -o \'rancher/mirrored-pause[^"]*\' | head -1\nrancher/mirrored-pause:3.10.2')},
{table:[['Conséquence','Pourquoi'],['deux conteneurs d’un pod ne peuvent pas écouter sur le même port','ils partagent les mêmes ports'],['chaque pod a une adresse joignable dans tout le cluster','c’est le modèle réseau de Kubernetes, mis en œuvre par le plugin CNI ({@reseau-pods})'],['le nom d’hôte vu dans chaque conteneur est celui du pod','ils partagent aussi le namespace UTS : la page web répond « hello from duo »']]}]},
{s:2,h:'Le sidecar',b:[
'Un sidecar accompagne le conteneur principal pour lui rendre un service : expédier ses journaux, servir de proxy, récupérer des secrets. Depuis Kubernetes 1.33, les sidecars natifs sont stables : ce sont des init containers avec restartPolicy: Always.',
{code:ym('spec:\n  initContainers:\n  - name: log-agent\n    image: base:1.0\n    restartPolicy: Always          # en fait un sidecar\n    command: ["sh", "-c", "sleep 3600"]\n    volumeMounts: [{name: logs, mountPath: /logs}]\n  containers:\n  - name: web\n    image: web:1.0\n    volumeMounts: [{name: logs, mountPath: /logs}]\n  volumes:\n  - name: logs\n    emptyDir: {}')},
{table:[['Règle des sidecars natifs','D’après la documentation'],['démarrage','avant les conteneurs principaux, puis ils restent lancés toute la vie du pod'],['arrêt','après l’arrêt complet des conteneurs principaux, dans l’ordre inverse de leur déclaration'],['sondes','autorisées, contrairement aux init containers classiques']]},
'Le volume emptyDir, vide à la création du pod, est partagé par les conteneurs qui le montent : l’application y écrit, le sidecar y lit.']},
{s:3,h:'Les init containers',b:[
'Les init containers tournent avant les conteneurs principaux, un par un, dans l’ordre, et chacun doit réussir avant que le suivant démarre : attendre une base de données, préparer un fichier, appliquer une migration.',
'Dans le pod d’essai, prepare écrit un fichier dans le volume partagé, puis se termine ; le sidecar log-agent démarre ensuite et le lit :',
{code:sh('$ kubectl exec duo -c log-agent -- cat /logs/start.log\ninit\n$ kubectl get pod duo -o jsonpath=\'{range .status.initContainerStatuses[*]}{.name} {.state}{"\\n"}{end}\'\nprepare {"terminated":{…,"exitCode":0,…}}\nlog-agent {"running":{"startedAt":"2026-11-29T13:05:04Z"}}')},
{table:[['Situation','Comportement'],['un init container échoue','le kubelet le relance selon la restartPolicy du pod ; avec Never, le pod entier est en échec'],['pendant l’initialisation','kubectl get pod affiche Init:N/M (N terminés sur M)'],['outils absents de l’image principale','l’init container a sa propre image : on peut y mettre ces outils']]},
{note:'Un init container peut être rejoué : son code doit pouvoir tourner deux fois sans dégât.'}]},
{s:4,h:'Un pod est jetable',b:[
'D’après la documentation, les pods sont des entités relativement éphémères. Un pod n’est jamais « replanifié » sur un autre nœud : il est remplacé par un nouveau pod, presque identique, avec un autre identifiant (uid). Rien ne garantit que le remplaçant tombe sur le même nœud.',
'Un pod créé seul n’est remplacé par personne. Essai réel : après sa suppression, le pod duo n’existe plus.',
{code:sh('$ kubectl delete pod duo\n$ kubectl get pod duo\nError from server (NotFound): pods "duo" not found')},
{table:[['Phase','Sens'],['Pending','accepté par le cluster, mais pas encore prêt : en attente de nœud ou d’image'],['Running','placé sur un nœud, conteneurs créés, au moins un en cours'],['Succeeded','tous les conteneurs se sont terminés avec succès, sans redémarrage prévu'],['Failed','tous terminés, au moins un en échec'],['Unknown','état impossible à obtenir, en général un nœud injoignable']]},
'La colonne STATUS de kubectl est plus détaillée que la phase : CrashLoopBackOff ou Terminating n’en sont pas, ce sont des états affichés par kubectl.']},
{s:5,h:'On ne crée pas de pods à la main',b:[
'En pratique, on décrit un contrôleur qui crée et remplace les pods à notre place ({@reconciliation}) :',
{table:[['Besoin','Objet'],['une application sans état','Deployment, qui gère un ReplicaSet, qui gère les pods ({@deployment}, leçon suivante)'],['une identité et un disque stables par pod','StatefulSet ({@charges})'],['un pod par nœud','DaemonSet'],['une tâche qui se termine, ou à heure fixe','Job, CronJob'],['une adresse stable devant les pods','Service ({@services})']]},
'Les pods créés par un contrôleur portent une référence vers lui (ownerReferences) : supprimer le Deployment supprime ses ReplicaSets et ses pods. Valeur réelle sur un pod d’un Deployment : ReplicaSet/web-687b9b4fc5.',
'Redimensionner sans recréer : depuis la 1.35, CPU et mémoire se changent par la sous-ressource resize. Essai réel :',
{code:sh('$ kubectl patch pod rz --subresource resize --patch \'{"spec":{"containers":[{"name":"rz","resources":{"requests":{"cpu":"150m"},"limits":{"cpu":"300m"}}}]}}\'\npod/rz patched\n$ kubectl get pod rz -o jsonpath=\'{.status.containerStatuses[0].restartCount}\'\n0')}]}],
recap:['Un pod regroupe des conteneurs qui partagent un nœud, une adresse IP et des volumes.','Ils se parlent par localhost ; un sandbox (image pause) garde les namespaces du pod.','Sidecar natif = init container avec restartPolicy: Always (stable en 1.33) ; les init containers classiques tournent avant, un par un, et doivent réussir.','Un pod n’est jamais réparé ni déplacé : il est remplacé par un nouveau, avec un autre uid.','On passe par un Deployment, un StatefulSet, un DaemonSet ou un Job ; CPU et mémoire se redimensionnent sans recréer le pod depuis la 1.35.']});

PLUS('pods',{
analogy:[1,'Un pod, c’est une colocation : les colocataires (conteneurs) ont chacun leur chambre (leur système de fichiers), mais partagent l’adresse postale, la boîte aux lettres et le salon (le réseau et les volumes). Si le bail se termine, tout le monde déménage ensemble.'],
cas:{h:'Un pod bloqué en Init:0/1',b:[
'Après un déploiement, les pods restent en Init:0/1 pendant de longues minutes.',
{steps:['kubectl describe pod <nom> : l’init container wait-db redémarre en boucle.','kubectl logs <nom> -c wait-db : il attend un nom DNS de base de données qui ne répond pas.','La base a été renommée dans le nouvel environnement : on corrige le nom dans la commande de l’init container. Le pod démarre dès que l’init réussit.']}]},
myths:[['« Un pod, c’est un conteneur. »','Un pod peut contenir plusieurs conteneurs qui partagent réseau et volumes.'],
['« Kubernetes déplace un pod sur un autre nœud. »','Un pod n’est jamais déplacé : un nouveau pod, avec un autre uid, le remplace.'],
['« Pour changer le CPU d’un pod, il faut le recréer. »','Depuis la 1.35, CPU et mémoire se changent en place par la sous-ressource resize.']]});

ANIM('pods',2,{t:'Le démarrage d’un pod',h:230,
els:[['b','pod',10,20,500,190,'pod duo · 10.42.0.28','dim'],['b','sb',30,150,120,40,'sandbox (pause)','dim'],['b','i1',30,60,120,50,'init : prepare'],['b','sd',170,60,120,50,'sidecar : log-agent'],['b','w',310,60,90,50,'web'],['b','c',410,60,90,50,'client'],['t','cap',260,180,'']],
frames:[
['Le runtime crée d’abord le sandbox, qui porte le réseau du pod.',{sb:{c:'ctl'},i1:{o:0},sd:{o:0},w:{o:0},c:{o:0}}],
['L’init container prepare tourne, écrit start.log, puis se termine.',{i1:{o:1,c:'acc'}}],
['Le sidecar démarre et reste lancé.',{i1:{c:'dim'},sd:{o:1,c:'acc'}}],
['Puis les conteneurs principaux. Tous partagent l’adresse 10.42.0.28.',{w:{o:1,c:'ok'},c:{o:1,c:'ok'},cap:{l:'READY 3/3',c:'ok'}}]]});

X('charges',{
learn:['Choisir entre Deployment, StatefulSet, DaemonSet, Job et CronJob selon le besoin','Expliquer ce que garde un pod de StatefulSet quand il est remplacé','Lancer une tâche qui se termine, et régler ses relances','Planifier une tâche avec un CronJob, fuseau horaire et chevauchements compris'],
pre:['pods'],
refs:[['Kubernetes : StatefulSets','https://kubernetes.io/docs/concepts/workloads/controllers/statefulset/'],['Kubernetes : DaemonSet','https://kubernetes.io/docs/concepts/workloads/controllers/daemonset/'],['Kubernetes : Taints and Tolerations (DaemonSet)','https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/'],['Kubernetes : Jobs','https://kubernetes.io/docs/concepts/workloads/controllers/job/'],['Kubernetes : CronJob','https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/']],
read:[
{s:0,h:'Tous les pods ne se ressemblent pas',b:[
'Un Deployment convient aux applications sans état, dont les pods sont interchangeables : n’importe lequel peut répondre, et un remplaçant n’a besoin de rien garder. D’autres besoins existent :',
{table:[['Besoin','Objet'],['pods interchangeables','Deployment'],['une identité et un disque stables par pod (bases de données, Kafka…)','StatefulSet'],['un exemplaire par nœud (agents de journaux, de supervision, plugins réseau)','DaemonSet'],['une tâche qui doit aller au bout, puis s’arrêter','Job'],['la même tâche à heure fixe','CronJob']]},
'Les essais de cette leçon ont été faits sur le cluster k3s de test, qui fournit un stockage local (local-path) pour les volumes des StatefulSets.']},
{s:1,h:'StatefulSet : une identité stable',b:[
'Chaque pod d’un StatefulSet a un nom fixe, formé du nom du StatefulSet et d’un numéro (db-0, db-1, db-2), son propre volume, et un nom DNS stable grâce à un Service headless (sans adresse propre, clusterIP: None) qu’il faut créer soi-même.',
{code:ym('apiVersion: v1\nkind: Service\nmetadata: {name: db}\nspec:\n  clusterIP: None            # headless\n  selector: {app: db}\n  ports: [{port: 80}]\n---\napiVersion: apps/v1\nkind: StatefulSet\nmetadata: {name: db}\nspec:\n  serviceName: db\n  replicas: 3\n  selector: {matchLabels: {app: db}}\n  template:\n    metadata: {labels: {app: db}}\n    spec:\n      containers:\n      - name: db\n        image: web:1.0\n        volumeMounts: [{name: data, mountPath: /data}]\n  volumeClaimTemplates:\n  - metadata: {name: data}\n    spec:\n      accessModes: [ReadWriteOnce]\n      resources: {requests: {storage: 1Gi}}')},
{code:sh('$ kubectl get pods -l app=db     # sortie réelle : créés dans l’ordre\nNAME   READY   STATUS    RESTARTS   AGE\ndb-0   1/1     Running   0          23s\ndb-1   1/1     Running   0          16s\ndb-2   1/1     Running   0          8s\n$ kubectl get pvc\nNAME        STATUS   VOLUME          CAPACITY   ACCESS MODES   STORAGECLASS\ndata-db-0   Bound    pvc-30c2b6d1…   1Gi        RWO            local-path\ndata-db-1   Bound    pvc-d078fd18…   1Gi        RWO            local-path\ndata-db-2   Bound    pvc-f56aea3c…   1Gi        RWO            local-path')},
'Par défaut (podManagementPolicy: OrderedReady), les pods sont créés dans l’ordre 0, 1, 2, chacun devant être prêt avant le suivant, et arrêtés dans l’ordre inverse. Les âges de la sortie le montrent. Parallel les lance tous à la fois.',
{code:sh('$ kubectl exec tools -- busybox nslookup db-0.db.default.svc.cluster.local\nName:	db-0.db.default.svc.cluster.local\nAddress: 10.42.0.31')}]},
{s:2,h:'Remplacé, mais identique',b:[
'Si db-1 disparaît, il est recréé avec le même nom et rattaché au même volume data-db-1. Essai réel :',
{code:sh('# avant suppression : adresse et uid\n10.42.0.33 d10f9b4c-6aef-44a1-8176-46c6e356b092\n$ kubectl delete pod db-1\n# après : même nom, même volume, mais nouvelle adresse et nouvel uid\n10.42.0.37 39a3f892-7639-477c-b44a-ab1c5daa5192 data-db-1')},
'Le nom et le volume sont stables ; l’adresse IP et l’uid, non. C’est pourquoi on joint les pods d’un StatefulSet par leur nom DNS, jamais par leur adresse.',
'Réduire le nombre de réplicas ne supprime pas les volumes : les données restent, prêtes pour un futur db-1. Essai réel, après kubectl scale sts db --replicas=1 :',
{code:sh('$ kubectl get pods -l app=db\nNAME   READY   STATUS    RESTARTS   AGE\ndb-0   1/1     Running   0          48s\n$ kubectl get pvc --no-headers | awk \'{print $1, $2}\'\ndata-db-0 Bound\ndata-db-1 Bound\ndata-db-2 Bound')},
{note:'persistentVolumeClaimRetentionPolicy règle ce comportement : whenDeleted (suppression du StatefulSet) et whenScaled (réduction), chacun Retain par défaut ou Delete. Valeur lue sur le cluster : {"whenDeleted":"Retain","whenScaled":"Retain"}.'}]},
{s:3,h:'DaemonSet : un pod par nœud',b:[
'Un DaemonSet fait tourner une copie d’un pod sur chaque nœud, ou sur les nœuds choisis par un nodeSelector ou une affinité. Quand un nœud rejoint le cluster, il y ajoute un pod ; quand un nœud part, son pod est supprimé.',
{code:sh('$ kubectl get daemonsets\nNAME    DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR   AGE\nagent   1         1         1       1            1           <none>          5s')},
'Le contrôleur des DaemonSets ajoute de lui-même des tolérances, pour que ses pods restent sur les nœuds en difficulté. Liste réelle des clés tolérées :',
{code:tx('node.kubernetes.io/not-ready\nnode.kubernetes.io/unreachable\nnode.kubernetes.io/disk-pressure\nnode.kubernetes.io/memory-pressure\nnode.kubernetes.io/pid-pressure\nnode.kubernetes.io/unschedulable','tolérances d’un pod de DaemonSet')},
'Pour not-ready et unreachable, ces tolérances n’ont pas de tolerationSeconds : contrairement aux autres pods ({@reconciliation}), ceux d’un DaemonSet ne sont jamais évincés pour ces raisons.']},
{s:4,h:'Job : une tâche qui se termine',b:[
'Un Job lance des pods jusqu’à ce qu’un nombre donné d’entre eux réussisse. Valeurs par défaut lues sur un Job créé sans réglage :',
{code:sh('$ kubectl create job hello --image=base:1.0 -- echo bonjour\n$ kubectl wait --for=condition=complete job/hello\njob.batch/hello condition met\n$ kubectl get job hello -o jsonpath=\'backoffLimit={.spec.backoffLimit} completions={.spec.completions} parallelism={.spec.parallelism}\'\nbackoffLimit=6 completions=1 parallelism=1')},
{table:[['Champ','Rôle'],['completions','le nombre de réussites à atteindre'],['parallelism','combien de pods tournent en même temps (1 par défaut ; 0 met le Job en pause)'],['backoffLimit','le nombre de relances avant d’abandonner (6 par défaut) ; les pods en échec sont recréés avec un délai croissant, 10 s, 20 s, 40 s…, plafonné à 10 minutes'],['activeDeadlineSeconds','une durée maximale ; une fois atteinte, le Job échoue (DeadlineExceeded), quel que soit backoffLimit'],['ttlSecondsAfterFinished','supprimer automatiquement le Job terminé après ce délai ; sans ce champ, il reste']]},
'Essai réel : un Job dont la commande échoue toujours, avec backoffLimit: 2. Après trois pods en échec (le premier essai et deux relances), le Job abandonne.',
{code:sh('$ kubectl get job fail\nNAME   STATUS   COMPLETIONS   DURATION   AGE\nfail   Failed   0/1           61s        61s\n$ kubectl get job fail -o jsonpath=\'{.status.conditions[*].reason}\'\nBackoffLimitExceeded BackoffLimitExceeded')}]},
{s:5,h:'CronJob : planifier',b:[
'Un CronJob crée un Job selon un horaire au format cron, en cinq champs : minute, heure, jour du mois, mois, jour de la semaine. 0 2 * * * veut dire tous les jours à 2 h ; @daily et @hourly sont aussi acceptés.',
{code:ym('apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: export-nuit\nspec:\n  schedule: "0 2 * * *"      # tous les jours à 2 h\n  timeZone: Europe/Paris\n  concurrencyPolicy: Forbid\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: OnFailure\n          containers:\n          - name: export\n            image: shop/export:1.2')},
{table:[['Champ','Rôle'],['timeZone','le fuseau de l’horaire (stable depuis la 1.27) ; sans lui, c’est celui de kube-controller-manager'],['concurrencyPolicy','si l’exécution précédente tourne encore : Allow (par défaut) en lance une autre, Forbid saute ce tour, Replace remplace l’ancienne'],['successfulJobsHistoryLimit / failedJobsHistoryLimit','les Jobs gardés après coup : 3 réussis et 1 en échec par défaut']]},
'Essai réel avec un horaire toutes les minutes :',
{code:sh('$ kubectl get cronjob export-nuit\nNAME          SCHEDULE      TIMEZONE       SUSPEND   ACTIVE   LAST SCHEDULE   AGE\nexport-nuit   */1 * * * *   Europe/Paris   False     0        55s             2m11s\n$ kubectl get jobs\nexport-nuit-29932631   Complete   1/1           3s         115s\nexport-nuit-29932632   Complete   1/1           3s         55s')},
{warn:'N’écrivez pas CRON_TZ ou TZ dans le champ schedule : Kubernetes le refuse. Le fuseau se règle avec timeZone.'}]}],
recap:['Sans état : Deployment. Avec identité : StatefulSet. Partout : DaemonSet. Une fois : Job. À heure fixe : CronJob.','Un pod de StatefulSet garde son nom, son volume et son nom DNS, mais pas son adresse ni son uid ; un Service headless est obligatoire.','Réduire un StatefulSet garde ses volumes (Retain par défaut).','Les pods de DaemonSet tolèrent les nœuds en difficulté sans limite de temps.','Un Job relance jusqu’à backoffLimit (6) ; un CronJob le planifie, avec timeZone et concurrencyPolicy.']});

PLUS('charges',{
analogy:[1,'Un Deployment, ce sont des caisses de supermarché : n’importe laquelle fait l’affaire. Un StatefulSet, ce sont des casiers numérotés à la consigne : le casier 1 garde ses affaires, même si on change la serrure. Un DaemonSet, c’est un extincteur par étage. Un Job, c’est une livraison : finie, elle s’arrête.'],
cas:{h:'L’export de nuit lancé deux fois',b:[
'Un export de nuit planifié à 2 h prend parfois plus d’une heure. Certains matins, deux exports écrivent en même temps dans les mêmes fichiers.',
{steps:['Le CronJob tourne toutes les heures pour rattraper les retards, avec concurrencyPolicy par défaut : Allow.','Quand l’export de 2 h dure plus d’une heure, celui de 3 h démarre à côté.','Correction : concurrencyPolicy: Forbid, pour sauter un tour tant que le précédent tourne, et activeDeadlineSeconds pour borner la durée d’un export bloqué.']}]},
myths:[['« Un StatefulSet garde l’adresse IP de ses pods. »','Il garde le nom, le volume et le nom DNS ; l’adresse change à chaque remplacement.'],
['« Réduire un StatefulSet efface les données. »','Les volumes restent par défaut (Retain) ; il faut les supprimer à part.'],
['« Un Job relance à l’infini. »','Il s’arrête après backoffLimit relances (6 par défaut), ou à activeDeadlineSeconds.']]});

ANIM('charges',2,{t:'db-1 remplacé, mais identique',h:230,
els:[['p','s0',80,50,'db-0'],['p','s1',260,50,'db-1'],['p','s2',440,50,'db-2'],['b','v0',30,140,100,44,'data-db-0','dat'],['b','v1',210,140,100,44,'data-db-1','dat'],['b','v2',390,140,100,44,'data-db-2','dat'],['a','l0',80,68,80,138,'dim'],['a','l1',260,68,260,138,'dim'],['a','l2',440,68,440,138,'dim'],['t','cap',260,210,'']],
frames:[
['Chaque pod a son nom et son volume.',{}],
['db-1 est supprimé (10.42.0.33). Son volume reste.',{s1:{c:'bad'},l1:{o:0},cap:{l:'data-db-1 reste Bound',c:'dat'}}],
['Le StatefulSet recrée db-1, même nom, rattaché au même volume.',{s1:{c:'ok',l:'db-1'},l1:{o:1,c:'ok'},cap:{l:'même nom, même volume',c:'ok'}}],
['Seuls l’adresse (10.42.0.37) et l’uid ont changé : on le joint par son nom DNS.',{cap:{l:'db-1.db.default.svc.cluster.local',c:'acc'}}]]});

X('scheduler',{
learn:['Dire ce que fait le scheduler, en deux étapes : filtrer puis noter','Lire un message FailedScheduling et trouver la cause d’un pod Pending','Diriger des pods avec nodeSelector, affinités, taints et tolérances','Répartir des réplicas et protéger les pods importants par la priorité'],
pre:['pods'],
refs:[['Kubernetes : Kubernetes Scheduler','https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/'],['Kubernetes : Assigning Pods to Nodes','https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/'],['Kubernetes : Taints and Tolerations','https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/'],['Kubernetes : Topology Spread Constraints','https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/'],['Kubernetes : Pod Priority and Preemption','https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/']],
read:[
{s:0,h:'Un pod sans nœud',b:[
'Un nouveau pod arrive sans nœud. Il reste Pending tant que le scheduler ne lui a pas trouvé de place. Le scheduler, lui, choisit en deux étapes :',
{steps:['Filtrer : garder les nœuds capables de faire tourner le pod. Si aucun ne convient, le pod reste non planifié jusqu’à ce qu’une place se libère.','Noter : classer les nœuds restants et choisir celui qui a la meilleure note. En cas d’égalité, il en tire un au hasard.']},
{code:sh('$ kubectl get pods --field-selector=status.phase=Pending\nNAME   READY   STATUS    RESTARTS   AGE\nbig    0/1     Pending   0          6s\nsel    0/1     Pending   0          6s')}]},
{s:1,h:'Filtrer',b:[
'Le filtrage écarte les nœuds impossibles. La raison s’affiche dans les événements du pod, avec kubectl describe pod. Trois essais réels sur le nœud de test, qui offre 2 CPU :',
{table:[['Ce que demande le pod','Message FailedScheduling réel'],['une request de 64 CPU','0/1 nodes are available: 1 Insufficient cpu.'],['nodeSelector: disk=ssd, label absent du nœud','0/1 nodes are available: 1 node(s) didn’t match Pod’s node affinity/selector.'],['rien de spécial, mais le nœud porte un taint dedie=batch:NoSchedule','0/1 nodes are available: 1 node(s) had untolerated taint(s).']]},
'Le filtre de ressources compare les requests du pod à ce qui reste à réserver sur le nœud, et non à la consommation réelle ({@requests-limits}). Dès qu’on ajoute le label disk=ssd au nœud et qu’on retire le taint, les deux pods en attente sont placés :',
{code:sh('$ kubectl label node vm disk=ssd\n$ kubectl taint node vm dedie=batch:NoSchedule-\n$ kubectl describe pod sel | grep Scheduled\n  Normal   Scheduled  8s  default-scheduler  Successfully assigned default/sel to vm')}]},
{s:2,h:'Noter',b:[
'Parmi les nœuds restants, des règles de notation donnent des points ; les préférences d’affinité en font partie. Une préférence ne bloque jamais : un pod qui ne trouve pas de nœud préféré est placé ailleurs.',
{table:[['Règle','Obligatoire ou préférence'],['nodeSelector','obligatoire : seulement les nœuds qui ont tous les labels demandés'],['nodeAffinity requiredDuringSchedulingIgnoredDuringExecution','obligatoire, avec une syntaxe plus riche'],['nodeAffinity preferredDuringSchedulingIgnoredDuringExecution','préférence pondérée (weight)'],['podAffinity / podAntiAffinity','placer près ou loin d’autres pods, dans un domaine défini par topologyKey']]},
'IgnoredDuringExecution veut dire que la règle ne joue qu’au placement : si les labels du nœud changent ensuite, le pod continue de tourner.',
{code:ym('affinity:\n  podAntiAffinity:\n    requiredDuringSchedulingIgnoredDuringExecution:\n    - labelSelector:\n        matchLabels: {app: store}\n      topologyKey: kubernetes.io/hostname   # au plus un pod store par nœud')},
{note:'La documentation déconseille l’affinité entre pods dans les clusters de plus de quelques centaines de nœuds : elle coûte cher au scheduler. Les contraintes de répartition (étape 4) sont souvent un meilleur choix.'}]},
{s:3,h:'Taints et tolérances',b:[
'Un taint posé sur un nœud repousse les pods qui ne le tolèrent pas. Une toleration, dans la spec du pod, lui permet de passer outre.',
{table:[['Effet du taint','Comportement'],['NoSchedule','aucun nouveau pod sans tolérance ; ceux qui tournent restent'],['PreferNoSchedule','version souple : le scheduler évite le nœud, sans garantie'],['NoExecute','les pods sans tolérance sont évincés tout de suite ; ceux qui ont un tolerationSeconds partent après ce délai']]},
{code:sh('$ kubectl taint node vm dedie=batch:NoSchedule      # poser\n$ kubectl taint node vm dedie=batch:NoSchedule-     # retirer')},
{code:ym('tolerations:\n- key: dedie\n  operator: Equal\n  value: batch\n  effect: NoSchedule')},
'Un taint réserve un nœud à certains pods, mais n’y attire personne : un pod qui tolère le taint peut aussi aller ailleurs. Pour réserver vraiment des nœuds (GPU, nœuds dédiés), on combine un taint et une affinité vers ces nœuds.']},
{s:4,h:'Répartir les réplicas',b:[
'Trois réplicas sur le même nœud, ce n’est pas de la haute disponibilité : une seule panne les emporte tous. Les contraintes de répartition demandent au scheduler d’équilibrer les pods entre des domaines, définis par un label de nœud (topologyKey) : les nœuds (kubernetes.io/hostname) ou les zones (topology.kubernetes.io/zone).',
{code:ym('topologySpreadConstraints:\n- maxSkew: 1\n  topologyKey: topology.kubernetes.io/zone\n  whenUnsatisfiable: DoNotSchedule\n  labelSelector:\n    matchLabels: {app: web}')},
{table:[['Champ','Sens'],['maxSkew','l’écart maximal permis entre le domaine le plus chargé et le moins chargé'],['whenUnsatisfiable: DoNotSchedule (par défaut)','ne pas placer le pod si la contrainte serait violée : il reste Pending'],['whenUnsatisfiable: ScheduleAnyway','placer quand même, en préférant les domaines qui réduisent l’écart']]},
'Le chapitre Déployer sans casser y ajoute les PodDisruptionBudgets, qui limitent les arrêts volontaires ({@haute-dispo}).']},
{s:5,h:'Priorité et préemption',b:[
'Une PriorityClass donne un nombre à un groupe de pods : plus il est grand, plus le pod est prioritaire. Quand un pod prioritaire ne trouve pas de place, le scheduler cherche un nœud où supprimer des pods moins prioritaires lui en ferait : c’est la préemption.',
{code:ym('apiVersion: scheduling.k8s.io/v1\nkind: PriorityClass\nmetadata: {name: haute}\nvalue: 100000\ndescription: "services critiques"')},
'Essai réel : deux pods batch demandent 800m de CPU chacun et remplissent le nœud. Un pod critique de priorité haute, qui demande aussi 800m, arrive ensuite :',
{code:sh('$ kubectl get pods -l app=batch\nNAME                     READY   STATUS    RESTARTS   AGE\nbatch-77f5cc787c-cbfdc   1/1     Running   0          26s\nbatch-77f5cc787c-md26s   0/1     Pending   0          15s\n$ kubectl get pod critique\nNAME       READY   STATUS    RESTARTS   AGE\ncritique   1/1     Running   0          16s\n$ kubectl get events | grep critique     # extrait\nFailedScheduling  pod/critique  0/1 nodes are available: 1 Insufficient cpu. preemption: found a potential placement for pod on node vm…')},
'Un pod batch a été supprimé pour faire place au pod critique ; son ReplicaSet en a recréé un, qui attend en Pending.',
{table:[['Règle','D’après la documentation'],['sans priorityClassName','priorité 0, sauf PriorityClass avec globalDefault: true'],['preemptionPolicy: Never','le pod passe devant dans la file, mais n’évince personne'],['classes intégrées','system-cluster-critical et system-node-critical, réservées aux composants critiques'],['valeurs','1 milliard au plus pour les classes que l’on crée']]},
{warn:'Dans un cluster partagé, limitez qui peut créer des pods de haute priorité, par exemple avec un ResourceQuota : sinon n’importe qui peut évincer les pods des autres.'}]}],
recap:['Le scheduler filtre les nœuds possibles, puis note les restants et prend le meilleur.','kubectl describe pod donne la raison d’un Pending : Insufficient cpu, selector non respecté, taint non toléré.','nodeSelector et affinités obligatoires filtrent ; les préférences ne font que noter ; IgnoredDuringExecution ne joue qu’au placement.','Un taint repousse les pods sans tolérance ; NoExecute évince ceux qui tournent.','topologySpreadConstraints répartit les réplicas ; une PriorityClass permet la préemption des pods moins prioritaires.']});

PLUS('scheduler',{
analogy:[1,'Le scheduler place les pods comme un placier place des invités : il écarte d’abord les tables pleines ou réservées (filtrer), puis choisit parmi les tables restantes celle qui convient le mieux (noter). Un invité prioritaire peut faire lever quelqu’un de moins prioritaire (préemption).'],
cas:{h:'Des pods Pending après l’ajout de nœuds GPU',b:[
'L’équipe ajoute deux nœuds GPU au cluster. Les pods de l’application web s’y installent, et les pods de calcul, qui ont besoin des GPU, restent Pending.',
{steps:['Rien n’empêchait les pods web d’aller sur les nœuds GPU : ils y ont pris la place.','Poser un taint sur les nœuds GPU : kubectl taint node gpu-1 gpu=true:NoSchedule. Les pods web n’y vont plus.','Ajouter aux pods de calcul une toleration pour ce taint et une affinité vers le label des nœuds GPU : ils y sont attirés, et eux seuls peuvent y aller.']}]},
myths:[['« Le scheduler place selon la consommation réelle. »','Il compare les requests aux capacités réservables des nœuds, pas à la consommation du moment.'],
['« Un taint attire les pods qui le tolèrent. »','Il ne fait que repousser les autres ; pour attirer, il faut une affinité.'],
['« Une affinité préférée garantit le placement. »','Une préférence ne fait que noter ; si aucun nœud préféré n’a de place, le pod va ailleurs.']]});

ANIM('scheduler',1,{t:'Filtrer, puis noter',h:230,
els:[['p','pod',60,110,'pod web','acc'],['b','n1',170,20,150,50,'nœud A|0,5 CPU libre'],['b','n2',170,90,150,50,'nœud B|taint gpu'],['b','n3',170,160,150,50,'nœud C|3 CPU libres'],['b','n4',360,90,150,50,'nœud D|2 CPU libres'],['t','cap',340,210,'']],
frames:[
['Le pod demande 1 CPU. Quatre nœuds candidats.',{}],
['Filtrer : A n’a pas assez de CPU, B porte un taint non toléré.',{n1:{c:'bad'},n2:{c:'bad'},cap:{l:'A : Insufficient cpu · B : untolerated taint',c:'bad'}}],
['Restent C et D. Noter : le scheduler les classe ; ici, C obtient la meilleure note.',{n3:{c:'ok'},n4:{c:'acc'},cap:{l:'note : C > D',c:'acc'}}],
['Le scheduler écrit le nœud C dans le pod ; le kubelet de C le démarre.',{n4:{c:'def'},pod:{c:'ok'},cap:{l:'Scheduled → nœud C',c:'ok'}}]]});
