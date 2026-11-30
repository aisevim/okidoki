/* Leçons « Les namespaces Kubernetes » (après « Objets YAML et kubectl ») et « Deployment et ReplicaSet »
   (après « Pods »), ajoutées le 29/11/2026.
   Sources : kubernetes.io (sources Markdown : Namespaces, Namespaces administration, DNS for Services and Pods,
   Network Policies, Resource Quotas, RBAC ; Deployments, ReplicaSet).
   Tests réels : k3s v1.37.2, un seul nœud. */

X('namespaces-k8s',{
learn:['Dire à quoi sert un namespace Kubernetes, et ce qu’il ne fait pas','Connaître les quatre namespaces de départ','Choisir le namespace d’une commande ou d’un contexte','Joindre un Service d’un autre namespace','Distinguer objets rangés dans un namespace et objets du cluster entier'],
pre:['objets-kubectl'],
refs:[['Kubernetes : Namespaces','https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/'],['Kubernetes : Share a Cluster with Namespaces','https://kubernetes.io/docs/tasks/administer-cluster/namespaces/'],['Kubernetes : DNS for Services and Pods','https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/'],['Kubernetes : Network Policies','https://kubernetes.io/docs/concepts/services-networking/network-policies/'],['Kubernetes : Resource Quotas','https://kubernetes.io/docs/concepts/policy/resource-quotas/'],['Kubernetes : Using RBAC Authorization','https://kubernetes.io/docs/reference/access-authn-authz/rbac/']],
read:[
{s:0,h:'Un seul cluster, plusieurs équipes',b:[
'Un cluster est souvent partagé : plusieurs équipes, plusieurs projets, parfois plusieurs environnements (test, recette). Tous créent des objets dans la même API ({@objets-kubectl}). Sans rangement, deux équipes qui appellent leur application web se gêneraient, et il serait difficile de donner des droits ou des limites à l’une sans toucher l’autre.',
'Kubernetes range donc les objets dans des namespaces (espaces de noms).',
{note:'Rien à voir avec les namespaces du noyau Linux vus au chapitre Fondamentaux ({@namespaces}), qui cloisonnent un processus. Un namespace Kubernetes est un rangement logique d’objets dans l’API ; il ne crée aucune cloison dans le noyau.'}]},
{s:1,h:'Un espace pour les noms',b:[
'D’après la documentation, un namespace isole des groupes d’objets dans un même cluster :',
{table:[['Règle','Conséquence'],['les noms sont uniques dans un namespace, pas dans tout le cluster','deux équipes peuvent avoir chacune un Deployment web'],['un objet n’appartient qu’à un seul namespace','pas d’objet partagé entre deux namespaces'],['les namespaces ne s’imbriquent pas','pas de namespace dans un namespace']]},
'Essai réel : deux namespaces, et dans chacun un Deployment ({@deployment}) nommé web.',
{code:sh('$ kubectl create namespace equipe-a\nnamespace/equipe-a created\n$ kubectl create namespace equipe-b\nnamespace/equipe-b created\n$ kubectl -n equipe-a create deployment web --image=web:1.0\n$ kubectl -n equipe-b create deployment web --image=web:1.0\n$ kubectl get deployments --all-namespaces     # extrait\nNAMESPACE     NAME                     READY   UP-TO-DATE   AVAILABLE   AGE\nequipe-a      web                      1/1     1            1           5s\nequipe-b      web                      1/1     1            1           4s\nkube-system   coredns                  1/1     1            1           8h')},
'La documentation précise aussi quand s’en servir : pour beaucoup d’utilisateurs répartis en équipes ou projets. Pour deux versions d’un même logiciel, il suffit de labels ({@objets-kubectl}) dans le même namespace.']},
{s:2,h:'Les namespaces de départ',b:[
'Un cluster neuf en contient déjà quatre :',
{code:sh('$ kubectl get namespaces\nNAME              STATUS   AGE\ndefault           Active   8h\nkube-node-lease   Active   8h\nkube-public       Active   8h\nkube-system       Active   8h')},
{table:[['Namespace','Rôle'],['default','celui qu’on utilise sans rien préciser ; il permet de commencer tout de suite'],['kube-system','les objets créés par Kubernetes lui-même (ici CoreDNS, metrics-server)'],['kube-node-lease','les Leases des nœuds, leurs signaux de vie ({@noeuds})'],['kube-public','lisible par tous, même sans être authentifié ; réservé à l’usage du cluster']]},
'Le plan de contrôle ajoute à chaque namespace un label kubernetes.io/metadata.name, égal à son nom, que l’on ne peut pas modifier :',
{code:sh('$ kubectl get ns equipe-a --show-labels\nNAME       STATUS   AGE   LABELS\nequipe-a   Active   6s    kubernetes.io/metadata.name=equipe-a')},
{warn:'La documentation déconseille de créer des namespaces commençant par kube-, réservé au système, et d’utiliser default en production : on crée plutôt ses propres namespaces.'}]},
{s:3,h:'Choisir son namespace',b:[
'Chaque commande kubectl vise un namespace. Sans précision, c’est celui du contexte courant, et à défaut default ({@objets-kubectl}, partie kubeconfig).',
{table:[['Besoin','Commande'],['une commande dans un namespace','kubectl get pods -n equipe-a'],['tous les namespaces','kubectl get pods --all-namespaces (ou -A)'],['changer le namespace par défaut du contexte','kubectl config set-context --current --namespace=equipe-b'],['ranger un objet décrit en YAML','champ metadata.namespace']]},
{code:sh('$ kubectl get pods                     # namespace default\nNo resources found in default namespace.\n$ kubectl get pods -n equipe-a\nNAME                   READY   STATUS    RESTARTS   AGE\nweb-7dd887db9b-7wd7z   1/1     Running   0          4s\n$ kubectl config set-context --current --namespace=equipe-b\nContext "default" modified.\n$ kubectl config view --minify | grep namespace:\n    namespace: equipe-b\n$ kubectl get pods                     # désormais equipe-b\nNAME                   READY   STATUS    RESTARTS   AGE\nweb-7dd887db9b-mtbnk   1/1     Running   0          4s')},
{note:'Un « No resources found » vient souvent du mauvais namespace, pas d’un objet manquant : ajoutez -A pour chercher partout.'}]},
{s:4,h:'D’un namespace à l’autre',b:[
'Le DNS du cluster ({@dns-bases}) donne à chaque Service un nom de la forme <service>.<namespace>.svc.cluster.local. Un pod complète les noms courts avec son propre namespace, grâce aux lignes search de son /etc/resolv.conf :',
{code:sh('$ kubectl -n equipe-a exec client -- cat /etc/resolv.conf\nsearch equipe-a.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.43.0.10\noptions ndots:5\n$ kubectl -n equipe-a exec client -- busybox wget -q -O- http://web:8080\nhello from web-7dd887db9b-7wd7z\n$ kubectl -n equipe-a exec client -- busybox wget -q -O- http://web.equipe-b:8080\nhello from web-7dd887db9b-mtbnk\n$ kubectl -n equipe-a exec client -- busybox wget -q -O- http://web.equipe-b.svc.cluster.local:8080\nhello from web-7dd887db9b-mtbnk')},
'web seul donne le pod de equipe-a (7wd7z) ; web.equipe-b, celui de equipe-b (mtbnk). C’est l’intérêt cité par la documentation : la même configuration (« appeler web ») marche dans chaque namespace.',
{warn:'Le second appel a fonctionné : un namespace ne coupe pas le réseau. Par défaut, un pod accepte toutes les connexions entrantes ; pour cloisonner, il faut des NetworkPolicies ({@network-policy}).'}]},
{s:5,h:'Ce qui n’est pas rangé',b:[
'La plupart des objets sont rangés dans un namespace : Pods, Services, Deployments, Secrets… Mais pas tous. Les nœuds, les PersistentVolumes et les namespaces eux-mêmes appartiennent au cluster entier :',
{code:sh('$ kubectl api-resources --namespaced=false     # extrait\nNAME                SHORTNAMES   APIVERSION   NAMESPACED   KIND\nnamespaces          ns           v1           false        Namespace\nnodes               no           v1           false        Node\npersistentvolumes   pv           v1           false        PersistentVolume\n$ kubectl api-resources --namespaced=false --no-headers | wc -l\n41\n$ kubectl api-resources --namespaced=true --no-headers | wc -l\n71')},
'Ces nombres valent pour ce cluster k3s, avec ses extensions ; ils varient d’un cluster à l’autre.',
{table:[['Ce qui s’applique par namespace','Leçon'],['droits RBAC : un Role vaut dans un seul namespace','{@rbac}'],['quotas de ressources (ResourceQuota, LimitRange)','{@requests-limits}'],['NetworkPolicies','{@network-policy}']]},
'Supprimer un namespace supprime tout ce qu’il contient. La suppression est asynchrone : le namespace reste un moment Terminating.',
{code:sh('$ kubectl delete namespace equipe-b\nnamespace "equipe-b" deleted\n$ kubectl get ns equipe-b\nNAME       STATUS        AGE\nequipe-b   Terminating   7s\n$ kubectl get ns equipe-b     # 25 secondes plus tard\nError from server (NotFound): namespaces "equipe-b" not found')},
{warn:'Un delete namespace dans le mauvais contexte efface une équipe entière : vérifiez le contexte et le nom avant ({@objets-kubectl}).'}]}],
recap:['Un namespace range des objets dans un cluster partagé ; les noms sont uniques par namespace (vérifié : web dans equipe-a et equipe-b).','Quatre namespaces de départ : default, kube-system, kube-node-lease, kube-public ; éviter kube- et default en production.','-n pour une commande, -A pour tous, set-context pour changer celui du contexte.','DNS : web pour le même namespace, web.equipe-b pour un autre ; aucune coupure réseau sans NetworkPolicy (vérifié).','Nodes, PersistentVolumes et Namespaces ne sont dans aucun namespace ; supprimer un namespace supprime tout son contenu.']});

PLUS('namespaces-k8s',{
analogy:[1,'Un cluster est un immeuble de bureaux, les namespaces sont les étages. Deux étages peuvent avoir chacun leur salle « Réunion » sans confusion, chaque étage a ses badges et son budget. Mais les couloirs restent ouverts entre étages tant qu’on n’a pas installé de portes (les NetworkPolicies).'],
cas:{h:'« Mon pod a disparu »',b:[
'Une développeuse lance kubectl get pods et obtient « No resources found », alors que son application répond toujours.',
{steps:['Le message précise « in default namespace » : la commande a regardé le mauvais endroit.','kubectl get pods -A montre le pod, dans le namespace equipe-a.','Elle fixe ce namespace dans son contexte : kubectl config set-context --current --namespace=equipe-a.']}]},
myths:[['« Un namespace isole les applications les unes des autres. »','Il range les noms, les droits et les quotas ; le réseau reste ouvert sans NetworkPolicy (vérifié).'],
['« C’est la même chose que les namespaces Linux. »','Même mot, autre chose : ici un rangement d’objets dans l’API, là une cloison du noyau.'],
['« Tous les objets sont dans un namespace. »','Nodes, PersistentVolumes et Namespaces appartiennent au cluster entier.']]});

ANIM('namespaces-k8s',4,{t:'Le même nom, deux namespaces',h:230,
els:[['b','a',20,30,220,110,'equipe-a|client · web','acc'],['b','b',300,30,220,110,'equipe-b|web','dim'],['t','m',270,200,'']],
frames:[
['Le client de equipe-a appelle « web ».',{m:{l:'http://web:8080'}}],
['Le nom court est complété avec son propre namespace : web.equipe-a.',{a:{c:'ok'},m:{l:'hello from web-…-7wd7z',c:'ok'}}],
['Il appelle maintenant « web.equipe-b ».',{a:{c:'acc'},m:{l:'http://web.equipe-b:8080'}}],
['La réponse vient de l’autre namespace : rien ne bloque sans NetworkPolicy.',{b:{c:'ok'},m:{l:'hello from web-…-mtbnk',c:'ok'}}]]});

X('deployment',{
learn:['Expliquer pourquoi on ne crée pas de pods seuls','Lire les trois parties d’un Deployment : réplicas, sélecteur, modèle','Dire ce que fait le ReplicaSet et comment il retrouve ses pods','Faire la différence entre changer le nombre et changer le modèle','Savoir ce qu’il ne faut pas modifier'],
pre:['pods','reconciliation'],
refs:[['Kubernetes : Deployments','https://kubernetes.io/docs/concepts/workloads/controllers/deployment/'],['Kubernetes : ReplicaSet','https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/'],['Kubernetes : Owners and Dependents','https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/'],['Kubernetes : Labels and Selectors','https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/']],
read:[
{s:0,h:'Un pod seul ne revient pas',b:[
'Un pod est jetable ({@pods}) : s’il est supprimé, si son nœud tombe ou s’il est évincé, il ne revient pas tout seul. Essai réel avec un pod créé à la main :',
{code:sh('$ kubectl -n demo run seul --image=web:1.0\npod/seul created\n$ kubectl -n demo delete pod seul\npod "seul" deleted from demo namespace\n$ kubectl -n demo get pods\nNo resources found in demo namespace.')},
'Personne ne l’a recréé. Pour qu’une application reste disponible, on ne décrit pas un pod, mais un nombre de pods et leur modèle ; un contrôleur ({@reconciliation}) s’occupe d’atteindre ce nombre et de le garder. Pour une application sans état, c’est le rôle du Deployment.']},
{s:1,h:'Le Deployment décrit l’état voulu',b:[
'Un Deployment se lit en trois parties :',
{code:ym('apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\n  namespace: demo\nspec:\n  replicas: 3              # combien de pods\n  selector:\n    matchLabels:\n      app: web             # quels pods sont à moi\n  template:                # le modèle de chaque pod\n    metadata:\n      labels:\n        app: web           # doit correspondre au selector\n    spec:\n      containers:\n      - name: web\n        image: web:1.0\n        imagePullPolicy: Never\n        ports:\n        - containerPort: 80','web-deploy.yaml')},
{table:[['Champ','Rôle'],['spec.replicas','le nombre de pods voulus'],['spec.selector','les labels qui désignent les pods de ce Deployment ({@objets-kubectl})'],['spec.template','le modèle de pod : ses labels, ses conteneurs, comme dans un pod ({@pods})']]},
{code:sh('$ kubectl apply -f web-deploy.yaml\ndeployment.apps/web created\n$ kubectl -n demo rollout status deploy web\ndeployment "web" successfully rolled out')},
{note:'En apps/v1, le sélecteur et les labels du modèle ne se déduisent pas l’un de l’autre : il faut écrire les deux, et le modèle doit porter les labels demandés par le sélecteur.'}]},
{s:2,h:'Le ReplicaSet tient le nombre',b:[
'Le Deployment ne crée pas lui-même les pods : il crée un ReplicaSet, dont le rôle, selon la documentation, est de maintenir un ensemble stable de pods identiques. C’est lui qui crée et supprime les pods pour atteindre le nombre demandé.',
{code:sh('$ kubectl -n demo get deploy,rs,pods --show-labels\nNAME                  READY   UP-TO-DATE   AVAILABLE   AGE   LABELS\ndeployment.apps/web   3/3     3            3           2s    <none>\n\nNAME                             DESIRED   CURRENT   READY   AGE   LABELS\nreplicaset.apps/web-687b9b4fc5   3         3         3       2s    app=web,pod-template-hash=687b9b4fc5\n\nNAME                       READY   STATUS    RESTARTS   AGE   LABELS\npod/web-687b9b4fc5-9hcld   1/1     Running   0          2s    app=web,pod-template-hash=687b9b4fc5\npod/web-687b9b4fc5-d9tss   1/1     Running   0          2s    app=web,pod-template-hash=687b9b4fc5\npod/web-687b9b4fc5-xp7js   1/1     Running   0          2s    app=web,pod-template-hash=687b9b4fc5')},
{table:[['Élément','D’où il vient'],['web-687b9b4fc5','le nom du Deployment plus un hash du modèle de pod'],['pod-template-hash=687b9b4fc5','label ajouté par le contrôleur des Deployments au ReplicaSet, à son sélecteur et à ses pods, pour que deux ReplicaSets d’un même Deployment ne se mélangent pas'],['web-687b9b4fc5-9hcld','le nom du ReplicaSet plus un suffixe aléatoire']]},
'Chaque objet note son propriétaire dans metadata.ownerReferences :',
{code:sh('$ kubectl -n demo get pod/web-687b9b4fc5-9hcld -o jsonpath=\'{.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name}\'\nReplicaSet/web-687b9b4fc5\n$ kubectl -n demo get replicaset.apps/web-687b9b4fc5 -o jsonpath=\'{.metadata.ownerReferences[0].kind}/{.metadata.ownerReferences[0].name}\'\nDeployment/web')},
'Et cette fois, un pod supprimé revient :',
{code:sh('$ kubectl -n demo delete pod web-687b9b4fc5-9hcld\n$ kubectl -n demo get pods     # 3 secondes plus tard\nNAME                   READY   STATUS    RESTARTS   AGE\nweb-687b9b4fc5-4zmc5   1/1     Running   0          4s\nweb-687b9b4fc5-d9tss   1/1     Running   0          6s\nweb-687b9b4fc5-xp7js   1/1     Running   0          6s')}]},
{s:3,h:'Changer le nombre',b:[
'Pour suivre la charge, on change seulement replicas, à la main ou avec un autoscaler ({@autoscaling}) :',
{code:sh('$ kubectl -n demo scale deploy web --replicas=5\ndeployment.apps/web scaled\n$ kubectl -n demo get rs\nNAME             DESIRED   CURRENT   READY   AGE\nweb-687b9b4fc5   5         5         5       7s\n$ kubectl -n demo rollout history deploy web\nREVISION  CHANGE-CAUSE\n1         <none>')},
'Même ReplicaSet, deux pods de plus, toujours une seule révision. La documentation l’explique : changer le nombre de réplicas ne déclenche pas de mise à jour, ce qui permet de faire grandir l’application à la main ou automatiquement en même temps.']},
{s:4,h:'Changer le modèle',b:[
'Changer quoi que ce soit dans spec.template, par exemple l’image, déclenche une mise à jour (rollout) : le Deployment crée un nouveau ReplicaSet pour le nouveau modèle, le fait monter, et fait descendre l’ancien.',
{code:sh('$ kubectl -n demo set image deploy/web web=web:2.0\ndeployment.apps/web image updated\n$ kubectl -n demo rollout status deploy web\nWaiting for deployment "web" rollout to finish: 3 out of 5 new replicas have been updated...\n…\ndeployment "web" successfully rolled out\n$ kubectl -n demo get rs\nNAME             DESIRED   CURRENT   READY   AGE\nweb-5f6bbb5dd    5         5         5       2s\nweb-687b9b4fc5   0         0         0       9s\n$ kubectl -n demo rollout history deploy web\nREVISION  CHANGE-CAUSE\n1         <none>\n2         <none>')},
{table:[['Action','Nouveau ReplicaSet ?','Nouvelle révision ?'],['scale (replicas)','non','non'],['set image, labels ou autre champ du template','oui','oui']]},
'L’ancien ReplicaSet reste, à zéro pod : il sert à revenir en arrière (kubectl rollout undo). Par défaut, un Deployment garde 10 anciens ReplicaSets (spec.revisionHistoryLimit). Par défaut aussi, la mise à jour est progressive (stratégie RollingUpdate) : son rythme, ses réglages et le retour arrière sont détaillés dans la leçon Rolling update ({@rolling-update}).']},
{s:5,h:'Ce qu’on ne touche pas',b:[
{table:[['À éviter','Pourquoi, d’après la documentation'],['modifier ou supprimer à la main les ReplicaSets d’un Deployment','ils appartiennent au Deployment, qui les gère'],['changer le label pod-template-hash','il empêche les ReplicaSets d’un même Deployment de se chevaucher'],['changer le sélecteur','il est figé après la création en apps/v1 ; il faut supprimer et recréer le Deployment']]},
'Essai réel sur le sélecteur :',
{code:sh('$ kubectl -n demo patch deploy web --type=merge -p \'{"spec":{"selector":{"matchLabels":{"app":"autre"}}}}\'\nThe Deployment "web" is invalid:\n* spec.template.metadata.labels: Invalid value: {"app":"web"}: `selector` does not match template `labels`\n* spec.selector: Invalid value: {"matchLabels":{"app":"autre"}}: field is immutable')},
'Le Deployment convient aux applications sans état, dont les pods sont interchangeables. Pour des pods qui ont besoin d’une identité ou de leur propre disque, d’un pod par nœud ou d’une tâche qui se termine, voyez la leçon suivante ({@charges}).']}],
recap:['Un pod seul n’est recréé par personne (vérifié) ; on décrit plutôt un Deployment.','Un Deployment = replicas (combien), selector (lesquels), template (le modèle).','Le Deployment crée un ReplicaSet qui maintient le nombre ; un pod supprimé est remplacé (vérifié).','scale ne change que le nombre ; changer le template crée un nouveau ReplicaSet et une révision (vérifié : 1 puis 2 révisions).','Ne pas gérer les ReplicaSets à la main ; le sélecteur est figé (vérifié : field is immutable).']});

PLUS('deployment',{
analogy:[2,'Le Deployment est le chef d’équipe qui tient le planning : « il faut 3 caissiers ». Le ReplicaSet est le responsable de service qui vérifie toute la journée qu’il y a bien 3 personnes en caisse, et en appelle une autre dès qu’une part. Pour changer d’uniforme, le chef forme une nouvelle équipe et la met en place pendant que l’ancienne s’en va.'],
cas:{h:'Une modification qui ne s’applique pas',b:[
'Un développeur change l’image directement sur le ReplicaSet de son application (kubectl set image rs/…), pour aller plus vite. Les pods restent sur l’ancienne image.',
{steps:['Essai réel : juste après la modification, les 2 pods tournent toujours en web:1.0. Un ReplicaSet n’applique son modèle qu’aux pods qu’il crée.','Le Deployment, dont le modèle dit toujours web:1.0, ne reconnaît plus ce ReplicaSet modifié : il en crée un nouveau (web-686dff57c4) avec son propre modèle et ramène celui modifié à 0. Un pod supprimé revient donc en web:1.0.','C’est le Deployment qu’il fallait modifier : kubectl set image deploy/web, ou le fichier YAML puis kubectl apply.']}]},
myths:[['« Le Deployment fait tourner les pods. »','Il crée un ReplicaSet ; c’est le ReplicaSet qui crée les pods et tient leur nombre.'],
['« Chaque changement crée une nouvelle version. »','Seul un changement du modèle de pod en crée une ; scale non (vérifié).'],
['« Un ancien ReplicaSet à 0 pod ne sert à rien. »','Il permet le retour arrière ; 10 sont gardés par défaut.']]});

ANIM('deployment',2,{t:'Un pod supprimé, aussitôt remplacé',h:230,
els:[['b','rs',20,80,180,70,'ReplicaSet|voulu : 3','acc'],['p','a',290,60,'pod 9hcld','ok'],['p','b',380,60,'pod d9tss','ok'],['p','c',470,60,'pod xp7js','ok'],['p','d',290,160,'pod 4zmc5','dim'],['t','m',330,215,'']],
frames:[
['Le ReplicaSet compte 3 pods, comme demandé.',{d:{o:0},m:{l:'3 / 3'}}],
['On supprime un pod.',{a:{o:0},m:{l:'2 / 3',c:'bad'}}],
['Le ReplicaSet voit l’écart et crée un remplaçant.',{d:{o:1,c:'res'},m:{l:'création de 4zmc5'}}],
['Le compte est rétabli.',{d:{c:'ok'},m:{l:'3 / 3',c:'ok'}}]]});

//@@GLOSS
revision:G('Révision','Une version enregistrée du modèle de pod d’un Deployment. Une nouvelle révision n’est créée que si le modèle (spec.template) change ; kubectl rollout history les liste.',['révision','révisions'])
