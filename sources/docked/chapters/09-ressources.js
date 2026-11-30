/* Chapitre 9 · Ressources et autoscaling — cours détaillé de requests-limits, placement, autoscaling, autoscaling-avance
   Sources : kubernetes.io (Resource Management, Pod QoS, Node-pressure Eviction, LimitRange, ResourceQuota, Reserve
   Compute Resources, scheduling pages, HPA, Node Autoscaling) ; metrics-server ; VPA (README, quickstart, known
   limitations) ; keda.sh. Tests réels : k3s v1.37.2 avec metrics-server (2 CPU, 8 Gio). */

X('requests-limits',{
learn:['Écrire les requests et limits d’un conteneur, en millicœurs et en mébioctets','Dire ce que garantit une request et ce que provoque le dépassement d’une limit','Prévoir la classe de QoS d’un pod et ce qu’elle change en cas de manque de mémoire','Encadrer un namespace avec une LimitRange et une ResourceQuota'],
pre:['cgroups','pods'],
refs:[['Kubernetes : Resource Management for Pods and Containers','https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/'],['Kubernetes : Pod Quality of Service Classes','https://kubernetes.io/docs/concepts/workloads/pods/pod-qos/'],['Kubernetes : Node-pressure Eviction','https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/'],['Kubernetes : Reserve Compute Resources','https://kubernetes.io/docs/tasks/administer-cluster/reserve-compute-resources/'],['Kubernetes : Limit Ranges','https://kubernetes.io/docs/concepts/policy/limit-range/'],['Kubernetes : Resource Quotas','https://kubernetes.io/docs/concepts/policy/resource-quotas/'],['metrics-server','https://github.com/kubernetes-sigs/metrics-server']],
read:[
{s:0,h:'Deux chiffres par conteneur',b:[
'Chaque conteneur peut déclarer des requests, ce qu’il réserve, et des limits, son plafond.',
{code:ym('resources:\n  requests: {cpu: 100m, memory: 32Mi}\n  limits:   {cpu: 250m, memory: 64Mi}')},
{table:[['Unité','Sens'],['1 ou 1000m','un cœur de processeur ; 250m est un quart de cœur'],['Mi, Gi','mébioctets, gibioctets : 1Mi = 1 048 576 octets'],['M, G','mégaoctets, gigaoctets en puissances de 10 : 1M = 1 000 000 octets']]},
'Ces deux chiffres sont traduits en réglages de cgroups sur le nœud ({@cgroups}). Valeurs réelles pour le conteneur ci-dessus, sur l’hôte de test en cgroup v1 :',
{code:sh('cpu.cfs_quota_us=25000     # limit 250m : 25 ms par période\ncpu.cfs_period_us=100000   # période de 100 ms\ncpu.shares=102             # request 100m : la part relative (cpu.weight en cgroup v2)')}]},
{s:1,h:'Requests : réserver',b:[
'Le scheduler additionne les requests des pods d’un nœud et ne dépasse jamais ce que le nœud peut allouer, quelle que soit la consommation réelle ({@scheduler}).',
{code:sh('$ kubectl describe node vm     # extrait\nAllocatable:\n  cpu:                2\n  memory:             8216208Ki\nAllocated resources:\n  Resource           Requests    Limits\n  cpu                200m (10%)  0 (0%)\n  memory             140Mi (1%)  170Mi (2%)')},
'Allocatable est la capacité moins les réserves du système et de Kubernetes (system-reserved, kube-reserved) et le seuil d’éviction. Sur le nœud de test, sans réserve configurée, Allocatable égale la capacité.',
'Quand le processeur est disputé, la request CPU sert aussi de pondération : un conteneur qui a demandé deux fois plus obtient une part deux fois plus grande.',
{code:sh('$ kubectl top node\nNAME   CPU(cores)   CPU(%)   MEMORY(bytes)   MEMORY(%)\nvm     153m         7%       1917Mi          23%')},
{note:'kubectl top lit metrics-server, qui collecte l’usage auprès des kubelets toutes les 15 secondes. Le projet précise qu’il est fait pour l’autoscaling, pas pour la supervision.'}]},
{s:2,h:'Limits : plafonner',b:[
'Les limits s’appliquent comme vu au chapitre Fondamentaux, mais pilotées par Kubernetes. Deux essais réels :',
{table:[['Dépassement','Effet','Essai réel'],['limit CPU','le conteneur est freiné (throttling), pas tué','une boucle infinie limitée à 250m consomme exactement 250m ; cpu.stat compte 815 freinages sur 815 périodes'],['limit mémoire','le conteneur est tué (OOMKilled, code 137) puis relancé','un programme qui alloue sans fin, limité à 64Mi : OOMKilled, 3 redémarrages en 75 s']]},
{code:sh('$ kubectl top pod burn\nNAME   CPU(cores)   MEMORY(bytes)\nburn   250m         0Mi\n$ kubectl get pod oom\nNAME   READY   STATUS      RESTARTS      AGE\noom    0/1     OOMKilled   3 (55s ago)   75s\n$ kubectl describe pod oom | grep -A2 "Last State"\n    Last State:     Terminated\n      Reason:       OOMKilled\n      Exit Code:    137')},
'Après plusieurs échecs, le kubelet espace les relances et le pod passe en CrashLoopBackOff ({@cgroups}).']},
{s:3,h:'Trois classes de QoS',b:[
'Kubernetes classe chaque pod d’après ce qu’il déclare. Classes réelles des trois pods d’essai :',
{code:sh('$ kubectl get pods burn oom be -o custom-columns=NAME:.metadata.name,QOS:.status.qosClass\nNAME   QOS\nburn   Burstable     # requests < limits\noom    Guaranteed    # requests = limits pour CPU et mémoire\nbe     BestEffort    # rien de déclaré')},
{table:[['Classe','Condition'],['Guaranteed','chaque conteneur a une request et une limit de CPU et de mémoire, égales'],['Burstable','pas Guaranteed, mais au moins une request ou une limit'],['BestEffort','aucune request ni limit']]},
'Sur le nœud, les cgroups sont rangés par classe : kubepods/burstable, kubepods/besteffort, et les pods Guaranteed directement sous kubepods (vérifié dans /sys/fs/cgroup).',
'Quand un nœud manque de mémoire, le kubelet évince d’abord les pods dont la consommation dépasse leurs requests, selon leur priorité puis l’ampleur du dépassement ({@cgroups}). Un BestEffort, sans request, dépasse toujours : il fait partie des premiers visés.']},
{s:4,h:'Garde-fous par namespace',b:[
'Deux objets encadrent ce que les équipes déclarent dans un namespace. Essai réel dans le namespace equipe-a :',
{code:ym('apiVersion: v1\nkind: LimitRange\nmetadata: {name: defauts, namespace: equipe-a}\nspec:\n  limits:\n  - type: Container\n    defaultRequest: {cpu: 100m, memory: 128Mi}\n    default: {cpu: 500m, memory: 256Mi}\n    max: {cpu: "1", memory: 1Gi}\n---\napiVersion: v1\nkind: ResourceQuota\nmetadata: {name: quota, namespace: equipe-a}\nspec:\n  hard: {requests.cpu: "1", requests.memory: 1Gi, limits.memory: 2Gi, pods: "5"}')},
{table:[['Essai','Résultat réel'],['un pod sans resources','reçoit les valeurs par défaut : requests 100m/128Mi, limits 500m/256Mi'],['un pod avec limits.cpu: 2','refusé : maximum cpu usage per Container is 1, but limit is 2'],['un Deployment de 12 réplicas','le Deployment est créé, mais seulement 4 pods en plus du premier : exceeded quota … pods=5']]},
{code:sh('$ kubectl -n equipe-a describe quota quota     # extrait\nResource         Used    Hard\nlimits.memory    1280Mi  2Gi\npods             5       5\nrequests.cpu     500m    1\nrequests.memory  640Mi   1Gi')},
'Une LimitRange agit à l’admission : elle ne change rien aux pods déjà créés. Une ResourceQuota sur le CPU ou la mémoire impose à chaque nouveau pod de déclarer ces ressources ; une LimitRange qui fixe des valeurs par défaut évite les refus.']},
{s:5,h:'Bien dimensionner',b:[
'Des requests trop hautes gaspillent le cluster ; trop basses, elles entassent les pods sur des nœuds qui finissent par manquer. On part donc de la consommation observée, pas d’une estimation.',
{table:[['Ressource','Approche courante','Pourquoi'],['mémoire','request proche de l’usage réel, limit égale ou un peu au-dessus','la mémoire ne se reprend pas : un dépassement tue le conteneur'],['CPU','request réaliste ; limit à réfléchir','une limit freine même quand le nœud a du processeur libre ; sans limit, la request suffit à garantir une part']]},
{steps:['Observer : kubectl top pod pour un instantané, une supervision (Prometheus…) pour les pics sur plusieurs jours ({@observabilite}).','Fixer les requests d’après l’usage habituel, en gardant une marge pour les pics.','Surveiller les OOMKilled et les freinages (cpu.stat, ou les métriques de throttling de la supervision).','Pour automatiser, le Vertical Pod Autoscaler recommande des requests à partir de l’historique ({@autoscaling-avance}).']}]}],
recap:['requests = réservation, limits = plafond ; CPU en millicœurs (250m), mémoire en Mi/Gi.','Le scheduler additionne les requests sans dépasser Allocatable ; la request CPU pondère le partage du processeur.','limit CPU dépassée : freinage (vérifié 250m, 815 freinages) ; limit mémoire dépassée : OOMKilled, code 137.','Guaranteed, Burstable, BestEffort ; en manque de mémoire, les pods qui dépassent leurs requests partent les premiers.','LimitRange (défauts et bornes par conteneur) et ResourceQuota (totaux du namespace) s’appliquent à l’admission.']});

PLUS('requests-limits',{
analogy:[1,'La request, c’est une place réservée au restaurant : la table t’attend, même si tu arrives en retard. La limit, c’est ce que la cuisine accepte de te servir au maximum. Trop de réservations et la salle est pleine de tables vides ; pas assez et tu risques de manger debout.'],
cas:{h:'Des pods évincés chaque nuit',b:[
'Chaque nuit, pendant les traitements par lots, des pods de l’API sont évincés avec la raison « The node was low on resource: memory ».',
{steps:['kubectl get pod -o custom-columns=NAME:.metadata.name,QOS:.status.qosClass : les pods de l’API sont BestEffort, sans aucune request.','Le kubelet évince en priorité les pods qui dépassent leurs requests ; sans request, ils dépassent toujours.','On donne aux pods de l’API des requests mémoire réalistes, et on pose une LimitRange avec des valeurs par défaut dans le namespace, pour qu’aucun pod ne reste BestEffort par oubli.']}]},
myths:[['« Le scheduler place selon la consommation réelle. »','Il additionne les requests ; un nœud peut être « plein » en étant presque inactif.'],
['« Dépasser sa limit CPU fait planter le conteneur. »','Il est freiné ; seule la mémoire provoque un arrêt.'],
['« Sans requests, un pod est plus libre. »','Il devient BestEffort et parmi les premiers évincés quand la mémoire manque.']]});

ANIM('requests-limits',2,{t:'Dépasser ses limits',h:220,
els:[['b','c',20,30,220,150,'burn|request 100m · limit 250m','dim'],['b','cb',40,110,180,34,'250m','acc'],['b','m',280,30,220,150,'oom|limit 64Mi','dim'],['b','mb',300,110,180,34,'64Mi','acc'],['t','ct',130,195,''],['t','mt',390,195,'']],
frames:[
['Deux conteneurs dépassent ce qu’on leur a donné.',{cb:{o:0},mb:{o:0}}],
['burn voudrait tout le CPU : il est plafonné à 250m et freiné le reste du temps.',{cb:{o:1,c:'res'},ct:{l:'throttling : 815 / 815',c:'res'}}],
['oom alloue sans fin : à 64Mi, il est tué.',{mb:{o:1,c:'bad'},m:{c:'bad'},mt:{l:'OOMKilled · 137',c:'bad'}}],
['burn continue de tourner, oom est relancé en boucle.',{c:{c:'ok'},mt:{l:'RESTARTS 3, CrashLoopBackOff',c:'bad'}}]]});

X('placement',{
learn:['Réserver des nœuds à certains pods avec un taint et une affinité','Empêcher deux réplicas de tomber sur le même nœud','Répartir des réplicas entre zones pour survivre à la perte d’une zone','Protéger les pods importants par la priorité, sans abus'],
pre:['scheduler','requests-limits'],
refs:[['Kubernetes : Taints and Tolerations','https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/'],['Kubernetes : Assigning Pods to Nodes','https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/'],['Kubernetes : Topology Spread Constraints','https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/'],['Kubernetes : Pod Priority and Preemption','https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/']],
read:[
{s:0,h:'Guider le scheduler',b:[
'Par défaut, le scheduler place les pods là où il y a de la place ({@scheduler}). Les besoins de production demandent souvent plus :',
{table:[['Besoin','Outil'],['réserver des nœuds (GPU, nœuds dédiés)','taint sur le nœud + toleration et affinité dans le pod'],['aller sur des nœuds d’un certain type','nodeSelector ou nodeAffinity'],['ne pas mettre deux réplicas au même endroit','podAntiAffinity'],['équilibrer entre zones ou nœuds','topologySpreadConstraints'],['passer devant les autres','PriorityClass']]},
'Toutes ces règles partent des labels des nœuds. Les labels standard kubernetes.io/hostname et topology.kubernetes.io/zone désignent le nœud et sa zone.']},
{s:1,h:'Réserver des nœuds',b:[
'Un taint repousse les pods qui ne le tolèrent pas ; mais il n’attire personne. Pour réserver vraiment des nœuds GPU aux pods de calcul, on combine les deux :',
{code:sh('$ kubectl taint node gpu-1 gpu=true:NoSchedule\n$ kubectl label node gpu-1 accelerator=gpu')},
{code:ym('# dans les pods de calcul\ntolerations:\n- {key: gpu, operator: Equal, value: "true", effect: NoSchedule}\naffinity:\n  nodeAffinity:\n    requiredDuringSchedulingIgnoredDuringExecution:\n      nodeSelectorTerms:\n      - matchExpressions:\n        - {key: accelerator, operator: In, values: [gpu]}')},
{table:[['Pièce','Effet'],['taint gpu=true:NoSchedule','les autres pods ne s’y placent plus'],['toleration','les pods de calcul ont le droit d’y aller'],['affinité requise vers accelerator=gpu','les pods de calcul doivent y aller']]},
'Sans le taint, les pods ordinaires prendraient la place sur les nœuds GPU ; sans l’affinité, les pods de calcul pourraient partir ailleurs.']},
{s:2,h:'Choisir des nœuds',b:[
'nodeSelector est la forme la plus simple : le pod ne va que sur les nœuds qui portent tous les labels demandés. nodeAffinity offre une syntaxe plus riche, avec des obligations et des préférences.',
{code:ym('affinity:\n  nodeAffinity:\n    requiredDuringSchedulingIgnoredDuringExecution:\n      nodeSelectorTerms:\n      - matchExpressions:\n        - {key: topology.kubernetes.io/zone, operator: In, values: [eu-west-3a, eu-west-3b]}\n    preferredDuringSchedulingIgnoredDuringExecution:\n    - weight: 1\n      preference:\n        matchExpressions:\n        - {key: disktype, operator: In, values: [ssd]}')},
'required est une obligation : sans nœud qui convient, le pod reste Pending. preferred n’ajoute que des points : sans nœud préféré disponible, le pod va ailleurs.',
{note:'IgnoredDuringExecution : si les labels d’un nœud changent après le placement, les pods déjà là continuent de tourner.'}]},
{s:3,h:'Anti-affinité : pas tout au même endroit',b:[
'L’anti-affinité de pods interdit, ou déconseille, de placer deux pods portant un même label dans un même domaine. Avec topologyKey: kubernetes.io/hostname, le domaine est le nœud : au plus un réplica par nœud.',
{code:ym('affinity:\n  podAntiAffinity:\n    requiredDuringSchedulingIgnoredDuringExecution:\n    - labelSelector: {matchLabels: {app: store}}\n      topologyKey: kubernetes.io/hostname')},
'Essai réel : deux réplicas sur un cluster d’un seul nœud. Le second ne peut pas être placé :',
{code:sh('$ kubectl get pods -l app=store\nNAME                     READY   STATUS    RESTARTS   AGE\nstore-68666864cc-8zv2p   0/1     Pending   0          9s\nstore-68666864cc-l87nd   1/1     Running   0          9s\n$ kubectl describe pod store-68666864cc-8zv2p | grep FailedScheduling\n0/1 nodes are available: 1 node(s) didn\'t match pod anti-affinity rules.')},
{warn:'Une anti-affinité requise bloque dès qu’il y a plus de réplicas que de nœuds. La version preferred, ou une contrainte de répartition en ScheduleAnyway, répartit sans bloquer. La documentation déconseille aussi l’affinité entre pods au-delà de quelques centaines de nœuds, car elle coûte cher au scheduler.'}]},
{s:4,h:'Répartir entre les zones',b:[
'Un cloud découpe une région en zones, des centres de données séparés. topologySpreadConstraints répartit les réplicas entre ces zones avec un écart maximal entre la plus chargée et la moins chargée (maxSkew).',
{code:ym('topologySpreadConstraints:\n- maxSkew: 1\n  topologyKey: topology.kubernetes.io/zone\n  whenUnsatisfiable: DoNotSchedule\n  labelSelector: {matchLabels: {app: web}}\n- maxSkew: 1\n  topologyKey: kubernetes.io/hostname\n  whenUnsatisfiable: ScheduleAnyway\n  labelSelector: {matchLabels: {app: web}}')},
'Avec 6 réplicas sur 3 zones, on obtient 2-2-2. Si une zone tombe, les 4 réplicas restants continuent de servir, à condition d’avoir assez de capacité pour absorber la charge. La seconde contrainte, souple, étale en plus les pods entre les nœuds de chaque zone.',
{note:'DoNotSchedule, la valeur par défaut, laisse un pod Pending plutôt que de déséquilibrer ; ScheduleAnyway le place quand même, au mieux.'}]},
{s:5,h:'Priorités et préemption',b:[
'Une PriorityClass donne un rang aux pods. Quand un pod prioritaire ne trouve pas de place, le scheduler peut évincer des pods moins prioritaires pour la lui faire : c’est ce que montre l’essai de la leçon Scheduler, où un pod critique a pris la place d’un pod batch ({@scheduler}).',
{table:[['Règle','Conseil'],['donner une PriorityClass aux services critiques','ils passent devant les traitements par lots quand le cluster est plein'],['preemptionPolicy: Never pour les lots urgents','ils passent devant dans la file sans évincer personne'],['limiter qui crée des pods prioritaires','avec un ResourceQuota par classe de priorité, sinon chacun se déclare critique'],['ne pas utiliser les classes system-*','elles sont réservées aux composants de Kubernetes']]},
{warn:'La préemption respecte les PodDisruptionBudgets seulement au mieux, sans garantie ({@haute-dispo}).'}]}],
recap:['On guide le scheduler par labels de nœuds : kubernetes.io/hostname, topology.kubernetes.io/zone…','Réserver des nœuds : un taint pour repousser les autres, une toleration et une affinité pour attirer les bons pods.','required oblige (sinon Pending), preferred ne fait que noter ; IgnoredDuringExecution ne joue qu’au placement.','podAntiAffinity par hostname : un réplica par nœud (vérifié : le second reste Pending sur un seul nœud).','topologySpreadConstraints répartit entre zones ; une PriorityClass permet la préemption, à encadrer par quota.']});

PLUS('placement',{
analogy:[3,'Répartir ses réplicas, c’est ne pas mettre tous ses œufs dans le même panier : un panier par nœud (anti-affinité), et des paniers dans plusieurs pièces de la maison (zones), pour qu’un seul accident n’emporte pas tout.'],
cas:{h:'Un nœud redémarre, le service s’arrête',b:[
'Pendant une maintenance, un seul nœud redémarre. Le service web, qui a pourtant 3 réplicas, est indisponible plusieurs minutes.',
{steps:['kubectl get pods -l app=web -o wide : les trois réplicas étaient sur le même nœud.','Rien ne l’interdisait : le scheduler les avait placés là où il restait de la place.','On ajoute une contrainte de répartition par kubernetes.io/hostname (et par zone si le cluster en a), et un PodDisruptionBudget pour que la maintenance n’arrête pas tous les réplicas à la fois ({@haute-dispo}).']}]},
myths:[['« Un taint réserve un nœud. »','Il repousse les autres pods ; il faut aussi une affinité pour attirer ceux à qui on le réserve.'],
['« Plus de réplicas, c’est plus de disponibilité. »','Seulement s’ils sont répartis : trois réplicas sur un nœud tombent ensemble.'],
['« L’anti-affinité requise est toujours plus sûre. »','Elle bloque dès qu’il y a plus de réplicas que de nœuds ; la version souple répartit sans bloquer.']]});

ANIM('placement',4,{t:'Répartir entre trois zones',h:220,
els:[['b','za',10,30,160,150,'zone a','dim'],['b','zb',180,30,160,150,'zone b','dim'],['b','zc',350,30,160,150,'zone c','dim'],['p','p1',60,90,'web'],['p','p2',120,140,'web'],['p','p3',230,90,'web'],['p','p4',290,140,'web'],['p','p5',400,90,'web'],['p','p6',460,140,'web'],['t','cap',260,205,'']],
frames:[
['6 réplicas, maxSkew 1 par zone : le scheduler les répartit 2-2-2.',{cap:{l:'2 · 2 · 2'}}],
['La zone b tombe.',{zb:{c:'bad'},p3:{c:'bad'},p4:{c:'bad'},cap:{l:'zone b perdue',c:'bad'}}],
['Les 4 réplicas des zones a et c continuent de servir.',{p3:{o:0},p4:{o:0},p1:{c:'ok'},p2:{c:'ok'},p5:{c:'ok'},p6:{c:'ok'},cap:{l:'4 réplicas en service',c:'ok'}}],
['Les remplaçants sont placés dans a et c, en restant équilibrés.',{p3:{o:1,c:'acc'},p4:{o:1,c:'acc'},cap:{l:'3 · 0 · 3',c:'acc'}}]]});

X('autoscaling',{
learn:['Dire d’où vient la mesure qu’utilise le HorizontalPodAutoscaler','Calculer le nombre de réplicas que le HPA va demander','Expliquer pourquoi des pods ajoutés peuvent rester Pending, et ce que fait un autoscaler de nœuds','Prévoir le délai avant que le HPA ne retire des pods'],
pre:['requests-limits'],
refs:[['Kubernetes : Horizontal Pod Autoscaling','https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/'],['metrics-server','https://github.com/kubernetes-sigs/metrics-server'],['Kubernetes : Node Autoscaling','https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/']],
read:[
{s:0,h:'La charge monte',b:[
'Le trafic double. Les pods consomment bien plus de CPU que ce qu’ils ont demandé dans leurs requests ; les temps de réponse grimpent. Ajouter des pods à la main suppose que quelqu’un regarde, et pense à les retirer ensuite.',
'Le HorizontalPodAutoscaler (HPA) automatise ce réglage : il ajuste le nombre de réplicas d’un Deployment ou d’un StatefulSet selon une mesure.',
{code:ym('apiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nmetadata: {name: calc}\nspec:\n  scaleTargetRef: {apiVersion: apps/v1, kind: Deployment, name: calc}\n  minReplicas: 1\n  maxReplicas: 6\n  metrics:\n  - type: Resource\n    resource:\n      name: cpu\n      target: {type: Utilization, averageUtilization: 50}')}]},
{s:1,h:'Mesurer',b:[
'Pour le CPU et la mémoire, le HPA lit l’API de métriques metrics.k8s.io, en général fournie par metrics-server. Celui-ci collecte l’usage des conteneurs auprès des kubelets toutes les 15 secondes.',
'L’utilisation est calculée en pourcentage de la request de chaque conteneur, puis moyennée sur les pods. Sans request CPU, le HPA ne peut pas calculer d’utilisation.',
{code:sh('$ kubectl get hpa calc\nNAME   REFERENCE         TARGETS          MINPODS   MAXPODS   REPLICAS   AGE\ncalc   Deployment/calc   cpu: 150%/50%    1         6         1          30s')},
'150 % : le pod d’essai, limité à 150m, consomme ses 150m alors qu’il n’en a demandé que 100m.']},
{s:2,h:'Calculer',b:[
'La règle du HPA est simple :',
{code:tx('réplicas voulus = ⌈ réplicas actuels × valeur actuelle / valeur cible ⌉','formule de la documentation')},
'Essai réel : 1 × 150 / 50 = 3, puis, l’usage restant à 150 %, 3 × 150 / 50 = 9, plafonné à maxReplicas : 6.',
{code:sh('$ kubectl describe hpa calc | grep SuccessfulRescale\nNormal  SuccessfulRescale  2m1s  horizontal-pod-autoscaler  New size: 3; reason: cpu resource utilization (percentage of request) above target\nNormal  SuccessfulRescale  106s  horizontal-pod-autoscaler  New size: 6; reason: cpu resource utilization (percentage of request) above target')},
{table:[['Réglage par défaut','Valeur'],['fréquence de calcul','toutes les 15 s'],['tolérance','pas de changement si le rapport reste à moins de 10 % de 1'],['montée','sans délai ; à chaque période de 15 s, jusqu’à +100 % des réplicas ou +4 pods, le plus grand des deux']]}]},
{s:3,h:'Plus de place',b:[
'Le HPA demande plus de réplicas, mais les nœuds n’ont plus assez de CPU à réserver : les nouveaux pods restent Pending, avec un message FailedScheduling « Insufficient cpu » ({@scheduler}).',
'Le HPA ne crée pas de machines : il ne fait que changer un nombre de réplicas. C’est le rôle d’un autoscaler de nœuds.']},
{s:4,h:'Ajouter un nœud',b:[
'Deux autoscalers de nœuds sont portés par le projet Kubernetes (SIG Autoscaling) : Cluster Autoscaler et Karpenter. Quand des pods ne peuvent pas être placés, ils ajoutent des nœuds, en général des machines virtuelles chez le fournisseur cloud ; quand des nœuds sont sous-utilisés, ils les retirent (consolidation).',
{table:[['','Cluster Autoscaler','Karpenter'],['Ajout de nœuds','dans des groupes de nœuds configurés à l’avance','crée les nœuds adaptés à partir de NodePools'],['Cycle de vie','—','renouvelle aussi les nœuds après une durée donnée, les met à jour']]},
{warn:'Ces autoscalers raisonnent sur les requests des pods, pas sur la consommation réelle. Des requests mal réglées faussent donc aussi l’ajout et le retrait de nœuds ({@requests-limits}).'}]},
{s:5,h:'Redescendre doucement',b:[
'À la baisse, le HPA temporise : il retient la recommandation la plus haute des 5 dernières minutes (fenêtre de stabilisation de 300 s par défaut) avant de retirer des pods, pour éviter les va-et-vient. Mesure réelle, après l’arrêt de la charge :',
{code:sh('t=40s   cur/desired=6 6   cpu: 0%/50%\n…\nt=284s  cur/desired=6 6   cpu: 0%/50%\nt=304s  cur/desired=6 1   cpu: 0%/50%\nt=325s  cur/desired=1 1   cpu: 0%/50%\n$ kubectl describe hpa calc | grep SuccessfulRescale | tail -1\nNormal  SuccessfulRescale  34s  horizontal-pod-autoscaler  New size: 1; reason: All metrics below target')},
'L’usage tombe à 0 % en 40 secondes, mais les 6 réplicas restent jusqu’à 5 minutes environ.',
{code:ym('behavior:\n  scaleDown:\n    stabilizationWindowSeconds: 600   # attendre 10 min avant de réduire\n    policies:\n    - {type: Pods, value: 1, periodSeconds: 60}   # au plus 1 pod par minute')},
{note:'Ne fixez pas spec.replicas dans le fichier du Deployment géré par un HPA : chaque apply le remettrait à cette valeur ({@reconciliation}).'}]}],
recap:['Le HPA ajuste le nombre de réplicas selon une mesure ; pour le CPU, metrics-server la fournit toutes les 15 s.','L’utilisation est un pourcentage de la request : sans request, pas d’autoscaling sur le CPU.','Réplicas voulus = ⌈réplicas × actuel / cible⌉, borné par minReplicas et maxReplicas (vérifié : 1 → 3 → 6).','Pas de place : les pods restent Pending ; Cluster Autoscaler ou Karpenter ajoutent des nœuds, d’après les requests.','La descente attend 5 minutes par défaut (vérifié : environ 300 s) ; behavior règle montée et descente.']});

PLUS('autoscaling',{
analogy:[2,'Le HPA, c’est le chef de rayon qui ouvre des caisses quand la file s’allonge : une caisse ouverte pour chaque tranche de clients en trop. Il attend un moment avant de les refermer, au cas où la foule revienne. Mais s’il n’y a plus de caisses dans le magasin, il faut agrandir le magasin : c’est l’autoscaler de nœuds.'],
cas:{h:'Un HPA bloqué sur <unknown>',b:[
'Un HPA vient d’être créé ; sa colonne TARGETS affiche cpu: <unknown>/50% et il ne bouge jamais.',
{steps:['kubectl top pod : si la commande échoue, metrics-server n’est pas installé ou pas prêt.','kubectl describe hpa : la condition ScalingActive est False, avec le message réel « failed to get cpu utilization: missing request for cpu in container … ».','Le Deployment ne déclarait pas de requests : l’utilisation, qui se calcule en pourcentage de la request, est impossible. On ajoute resources.requests.cpu, et le HPA affiche une valeur au cycle suivant.']}]},
myths:[['« Le HPA ajoute des machines. »','Il change un nombre de réplicas ; ce sont Cluster Autoscaler ou Karpenter qui ajoutent des nœuds.'],
['« Le HPA réduit dès que la charge baisse. »','Il attend la fin d’une fenêtre de 5 minutes par défaut.'],
['« 50 % de CPU, c’est la moitié d’un cœur. »','C’est 50 % de la request de chaque conteneur.']]});

ANIM('autoscaling',2,{t:'1 pod, puis 3, puis 6',h:220,
els:[['b','m',10,80,150,60,'usage moyen|150 % de la request','acc'],['p','r1',230,60,'pod'],['p','r2',290,60,'pod'],['p','r3',350,60,'pod'],['p','r4',230,150,'pod'],['p','r5',290,150,'pod'],['p','r6',350,150,'pod'],['t','cap',370,205,'']],
frames:[
['Un pod à 150 % de sa request, pour une cible de 50 %.',{r2:{o:0},r3:{o:0},r4:{o:0},r5:{o:0},r6:{o:0}}],
['1 × 150 / 50 = 3 réplicas.',{r2:{o:1,c:'acc'},r3:{o:1,c:'acc'},cap:{l:'New size: 3',c:'acc'}}],
['Toujours 150 % : 3 × 150 / 50 = 9, plafonné à maxReplicas 6.',{r4:{o:1,c:'acc'},r5:{o:1,c:'acc'},r6:{o:1,c:'acc'},cap:{l:'New size: 6 (max)',c:'acc'}}],
['La charge s’arrête : 5 minutes plus tard, retour à 1 réplica.',{r2:{o:0},r3:{o:0},r4:{o:0},r5:{o:0},r6:{o:0},m:{l:'usage moyen|0 %',c:'ok'},cap:{l:'New size: 1 après ~300 s',c:'ok'}}]]});

X('autoscaling-avance',{
learn:['Dire pourquoi le HPA ne corrige pas des requests mal réglées','Choisir le mode de mise à jour du Vertical Pod Autoscaler','Expliquer pourquoi le CPU n’est pas toujours le bon signal, et ce qu’apporte KEDA','Associer chaque autoscaler à la question qu’il résout'],
pre:['autoscaling'],
refs:[['VPA : README','https://github.com/kubernetes/autoscaler/blob/master/vertical-pod-autoscaler/README.md'],['VPA : quickstart (updateMode)','https://github.com/kubernetes/autoscaler/blob/master/vertical-pod-autoscaler/docs/quickstart.md'],['VPA : limites connues','https://github.com/kubernetes/autoscaler/blob/master/vertical-pod-autoscaler/docs/known-limitations.md'],['KEDA : concepts','https://keda.sh/docs/latest/concepts/'],['KEDA : scaler Kafka','https://keda.sh/docs/latest/scalers/apache-kafka/'],['Kubernetes : Node Autoscaling','https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/'],['Kubernetes 1.35 : redimensionnement en place','https://kubernetes.io/blog/2025/12/19/kubernetes-v1-35-in-place-pod-resize-ga/']],
read:[
{s:0,h:'Des requests mal réglées',b:[
'Les requests sont souvent fixées au jugé. Trop hautes, elles bloquent de la place que personne n’utilise ; trop basses, elles provoquent freinages, OOMKilled et évictions ({@requests-limits}).',
'Le HPA ne corrige pas ce problème : il ajoute des pods de la même taille, et calcule son utilisation à partir de ces mêmes requests. Une request deux fois trop basse fait croire au HPA que les pods sont deux fois plus chargés qu’ils ne le sont.']},
{s:1,h:'VPA : ajuster la taille',b:[
'Le Vertical Pod Autoscaler (VPA) observe la consommation réelle et recommande des requests. Il n’est pas inclus dans Kubernetes : il s’installe à part, depuis le projet kubernetes/autoscaler. Il a trois composants :',
{table:[['Composant','Rôle'],['recommender','calcule les recommandations à partir de l’historique de consommation'],['updater','applique les recommandations aux pods existants, selon le mode choisi'],['admission controller','ajuste les requests des pods au moment de leur création']]},
{code:ym('apiVersion: autoscaling.k8s.io/v1\nkind: VerticalPodAutoscaler\nmetadata: {name: api}\nspec:\n  targetRef: {apiVersion: apps/v1, kind: Deployment, name: api}\n  updatePolicy:\n    updateMode: "Off"     # recommander seulement')},
{note:'Le VPA n’est pas installé sur le cluster de test ; cette leçon s’appuie sur sa documentation.'}]},
{s:2,h:'Appliquer la recommandation',b:[
'updateMode décide de ce que fait le VPA de ses recommandations :',
{table:[['Mode','Effet'],['Off','calculer et afficher les recommandations, sans rien changer'],['Initial','appliquer seulement à la création des pods, jamais ensuite'],['Recreate (par défaut)','appliquer à la création, et évincer les pods existants quand l’écart est grand, en respectant leur PodDisruptionBudget'],['InPlaceOrRecreate','redimensionner les pods en place, et les recréer seulement si c’est impossible'],['InPlace','redimensionner en place uniquement, sans jamais évincer'],['Auto','obsolète, équivalent à Recreate']]},
'Les modes en place s’appuient sur le redimensionnement sans redémarrage, stable depuis Kubernetes 1.35 ({@pods}).',
{warn:'D’après ses limites connues, le VPA ne doit pas être combiné avec un HPA sur la même ressource (CPU ou mémoire). On peut les associer sur des mesures différentes, par exemple le VPA sur la mémoire et le HPA sur le CPU. Commencer en mode Off permet de lire les recommandations avant de les appliquer.'}]},
{s:3,h:'Le CPU n’est pas toujours le bon signal',b:[
'Un consommateur Kafka peut accumuler un énorme retard, des milliers de messages en attente, tout en consommant peu de CPU : il attend une base de données, ou il est simplement en nombre insuffisant. Le HPA, qui regarde le CPU, ne voit rien.',
'Le bon signal est alors la file elle-même : son retard, sa longueur, le nombre de requêtes en attente.']},
{s:4,h:'KEDA : réagir aux événements',b:[
'KEDA lit des sources externes et pilote le nombre de pods. Pour aller de 1 à N pods, il crée et gère lui-même un HPA, alimenté par ses mesures ; pour passer de 0 à 1 et de 1 à 0, il agit directement.',
{table:[['Source (scaler)','Exemple de signal'],['Kafka','le retard d’un groupe de consommateurs'],['RabbitMQ, SQS','la longueur d’une file'],['Prometheus','le résultat d’une requête'],['Cron','un horaire']]},
{code:ym('apiVersion: keda.sh/v1alpha1\nkind: ScaledObject\nmetadata: {name: consumer}\nspec:\n  scaleTargetRef: {name: consumer}     # un Deployment\n  minReplicaCount: 0\n  maxReplicaCount: 20\n  triggers:\n  - type: kafka\n    metadata:\n      bootstrapServers: kafka:9092\n      consumerGroup: orders\n      topic: orders\n      lagThreshold: "100"')},
{warn:'La descente à zéro ne marche pas avec un déclencheur CPU ou mémoire : sans pod qui tourne, il n’y a plus de mesure pour remonter. Il faut une source externe, comme une file.'},
{note:'KEDA n’est pas installé sur le cluster de test ; cette étape s’appuie sur sa documentation.'}]},
{s:5,h:'Quel outil pour quoi',b:[
{table:[['Question','Outil'],['ajouter des pods quand le CPU ou la mémoire monte','HPA ({@autoscaling})'],['donner aux pods la bonne taille','VPA'],['ajouter des pods selon une file ou un événement, jusqu’à zéro','KEDA'],['ajouter ou retirer des machines','Cluster Autoscaler ou Karpenter']]},
'Ils se complètent. La documentation de Kubernetes recommande d’ailleurs d’associer l’autoscaling des nœuds à l’autoscaling horizontal et vertical des pods : les autoscalers de nœuds ne regardent que les requests, et ce sont le HPA et le VPA qui les relient à la charge réelle.']}],
recap:['Le HPA ajoute des pods de même taille : il ne corrige pas des requests fausses, et s’y fie pour calculer l’utilisation.','Le VPA (installé à part) recommande et applique des requests : recommender, updater, admission controller.','updateMode : Off, Initial, Recreate (défaut), InPlaceOrRecreate, InPlace ; pas de VPA et de HPA sur la même ressource.','KEDA pilote les réplicas selon des sources externes (Kafka, files, Prometheus, cron), par un HPA qu’il gère, et jusqu’à zéro.','HPA : plus de pods. VPA : des pods mieux taillés. KEDA : selon les événements. Cluster Autoscaler ou Karpenter : plus de machines.']});

PLUS('autoscaling-avance',{
analogy:[1,'Le HPA ajoute des déménageurs ; le VPA leur donne des camions à la bonne taille. KEDA regarde la pile de cartons qui attend, plutôt que la sueur des déménageurs.'],
cas:{h:'Un retard Kafka qui ne fait pas réagir le HPA',b:[
'Le retard du consommateur orders dépasse 200 000 messages après une campagne commerciale. Le HPA sur le CPU reste à 2 réplicas : le CPU des pods est à 30 %.',
{steps:['Les pods passent leur temps à attendre la base de données : le CPU ne reflète pas la charge.','On remplace le HPA par un ScaledObject KEDA sur le retard du groupe de consommateurs, avec un seuil par pod (lagThreshold).','Inutile de dépasser le nombre de partitions du topic : les consommateurs en plus resteraient inactifs. Le scaler Kafka de KEDA le fait par défaut, sauf si allowIdleConsumers est activé.']}]},
myths:[['« Le VPA est inclus dans Kubernetes. »','Il s’installe à part, depuis le projet kubernetes/autoscaler.'],
['« On peut combiner VPA et HPA sur le CPU. »','Les limites connues du VPA le déconseillent sur la même ressource.'],
['« KEDA descend à zéro avec n’importe quel déclencheur. »','Pas avec le CPU ou la mémoire : sans pod, plus de mesure pour remonter.']]});

ANIM('autoscaling-avance',4,{t:'KEDA suit la file, pas le CPU',h:220,
els:[['b','q',10,80,160,60,'topic orders|retard : 0','dat'],['b','k',210,80,120,60,'KEDA','ctl'],['p','c1',400,60,'consumer'],['p','c2',400,110,'consumer'],['p','c3',400,160,'consumer'],['t','cap',260,205,'']],
frames:[
['Aucun message en attente : KEDA garde 0 pod.',{c1:{o:0},c2:{o:0},c3:{o:0},cap:{l:'0 réplica'}}],
['Le retard monte à 250 messages, seuil 100 par pod.',{q:{l:'topic orders|retard : 250',c:'bad'},k:{c:'acc'}}],
['KEDA lance un premier pod (0 → 1), puis son HPA monte à 3.',{c1:{o:1,c:'ok'},c2:{o:1,c:'ok'},c3:{o:1,c:'ok'},cap:{l:'3 réplicas',c:'ok'}}],
['Le retard est résorbé : retour à 0 après un délai réglable.',{q:{l:'topic orders|retard : 0',c:'ok'},c1:{o:0},c2:{o:0},c3:{o:0},cap:{l:'0 réplica'}}]]});
