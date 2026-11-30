/* Chapitre 10 · Déployer sans casser — cours détaillé de sondes, rolling-update, cycle-de-vie, haute-dispo, livraison
   Sources : kubernetes.io (sources Markdown du site, branche main : Probes, Pod API reference, Deployments, Pod Lifecycle,
   Pod Termination, feature gates, Disruptions, Configure PDB, Safely Drain a Node, Kustomize) ; Spring Boot 4.2 (docs
   et notes de version 3.4 et 4.0) ; Helm 4.3 ; Argo CD ; Flux ; Sealed Secrets ; SOPS ; External Secrets.
   Tests réels : k3s v1.37.2, un nœud ; Helm 4.1.4 (image klipper-helm de k3s) ; Argo CD et Flux non installables (registres bloqués). */

X('sondes',{
learn:['Dire ce que fait Kubernetes quand une readiness, une liveness ou une startup probe échoue','Régler une sonde : période, délai d’expiration, seuil d’échecs','Donner à une application lente le temps de démarrer','Ne pas mettre une base de données dans une liveness probe'],
pre:['pods','services'],
refs:[['Kubernetes : Liveness, Readiness and Startup Probes','https://kubernetes.io/docs/concepts/workloads/pods/probes/'],['Kubernetes : Configure Liveness, Readiness and Startup Probes','https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/'],['Kubernetes : Pod API, objet Probe','https://kubernetes.io/docs/reference/kubernetes-api/core/pod-v1/'],['Spring Boot : Kubernetes Probes','https://docs.spring.io/spring-boot/reference/actuator/endpoints.html#actuator.endpoints.kubernetes-probes'],['Spring Boot 4.0 : guide de migration','https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide']],
read:[
{s:0,h:'Démarré ne veut pas dire prêt',b:[
'Sans sonde, Kubernetes considère un conteneur prêt dès que son processus tourne. Une application Spring qui charge encore son contexte reçoit alors des requêtes auxquelles elle ne sait pas répondre.',
'Une sonde (probe) est un test que le kubelet lance régulièrement sur le conteneur. Il en existe trois, qui répondent à trois questions différentes :',
{table:[['Sonde','Question','Si elle échoue'],['readinessProbe','puis-je recevoir du trafic ?','le pod est retiré des Services, sans redémarrage'],['livenessProbe','suis-je encore en vie ?','le kubelet redémarre le conteneur'],['startupProbe','ai-je fini de démarrer ?','tant qu’elle n’a pas réussi, les deux autres ne tournent pas ; après trop d’échecs, redémarrage']]},
{table:[['Méthode','Réussite'],['httpGet','un code HTTP entre 200 et 399'],['tcpSocket','la connexion TCP s’ouvre'],['exec','la commande se termine avec le code 0'],['grpc','le service de santé gRPC répond SERVING']]}]},
{s:1,h:'readinessProbe : retirer du trafic',b:[
'Essai réel : un pod dont la sonde lit un fichier /tmp/ready, derrière un Service.',
{code:ym('readinessProbe:\n  exec: {command: [cat, /tmp/ready]}\n  periodSeconds: 2\n  failureThreshold: 1')},
{code:sh('$ kubectl get pod ready\nNAME    READY   STATUS    RESTARTS   AGE\nready   0/1     Running   0          12s\n$ kubectl get endpointslice -l kubernetes.io/service-name=probe …\n10.42.0.109 ready=false\n$ kubectl describe pod ready | grep Unhealthy\nReadiness probe failed: cat: can\'t open \'/tmp/ready\': No such file or directory\n\n$ kubectl exec ready -- touch /tmp/ready     # le fichier apparaît\n10.42.0.109 ready=true                        # READY 1/1\n$ kubectl exec ready -- rm /tmp/ready        # il disparaît\nready   0/1     Running   0          29s     # RESTARTS reste à 0')},
'Le pod entre et sort du Service au rythme de la sonde, sans jamais redémarrer. C’est le bon outil pour un pod temporairement incapable de servir : démarrage, surcharge, dépendance indisponible ({@services}).']},
{s:2,h:'livenessProbe : redémarrer',b:[
'Une application peut tourner sans plus rien faire, bloquée par exemple par un interblocage (deadlock). La liveness probe détecte ce cas ; après failureThreshold échecs consécutifs, le kubelet tue le conteneur et le relance.',
{code:sh('$ kubectl exec live -- rm /tmp/ok      # la sonde lit ce fichier\n$ kubectl get pod live\nNAME   READY   STATUS    RESTARTS      AGE\nlive   1/1     Running   1 (12s ago)   37s\n$ kubectl describe pod live | grep -E "Unhealthy|Killing"\nWarning  Unhealthy  Liveness probe failed: cat: can\'t open \'/tmp/ok\': No such file or directory\nNormal   Killing    Container c failed liveness probe, will be restarted')},
{table:[['Réglage','Valeur par défaut','Sens'],['initialDelaySeconds','0','attente avant la première sonde'],['periodSeconds','10','intervalle entre deux sondes'],['timeoutSeconds','1','délai de réponse au-delà duquel la sonde échoue'],['failureThreshold','3','échecs consécutifs avant d’agir'],['successThreshold','1','réussites pour être de nouveau bon ; doit valoir 1 pour liveness et startup']]},
'Avec les valeurs par défaut, un conteneur bloqué est redémarré au bout d’environ 30 secondes (3 × 10 s).']},
{s:3,h:'startupProbe : le temps de démarrer',b:[
'Une application qui met 2 minutes à démarrer serait tuée par sa liveness probe avant d’avoir fini. Allonger initialDelaySeconds retarderait aussi la détection des blocages pour toute la vie du pod.',
'La startup probe règle ce problème : tant qu’elle n’a pas réussi, liveness et readiness ne tournent pas. Le budget de démarrage vaut failureThreshold × periodSeconds.',
{code:ym('startupProbe:\n  httpGet: {path: /actuator/health/liveness, port: 8080}\n  periodSeconds: 10\n  failureThreshold: 30      # jusqu’à 30 × 10 s = 5 minutes pour démarrer')},
'Essai réel : deux pods qui mettent 20 s à créer /tmp/started. Le premier a un budget de 30 s (15 × 2 s) et une liveness très stricte ; le second un budget de 10 s (5 × 2 s).',
{code:sh('t=16s   slow      0/1   Running   0\n        tooslow   0/1   Running   1 (6s ago)\nt=26s   slow      1/1   Running   0            # démarré, jamais redémarré\n        tooslow   0/1   Running   2 (6s ago)   # tué avant d’avoir fini, en boucle\n$ kubectl describe pod tooslow | grep Killing\nContainer c failed startup probe, will be restarted')},
'Pendant ses 20 premières secondes, slow n’a subi aucune liveness probe : zéro échec enregistré.']},
{s:4,h:'Pas de dépendance dans la liveness',b:[
'Si la liveness probe vérifie la base de données, une panne de la base fait échouer la sonde de tous les pods en même temps. Le kubelet les redémarre tous, en boucle, sans rien réparer : la base est toujours en panne, et l’application a perdu ses caches et ses connexions.',
{table:[['Vérifier','Dans la readiness','Dans la liveness'],['le processus répond','oui','oui'],['une dépendance (base, API, cache)','possible : le pod sort du Service','non : redémarrer n’y change rien']]},
{warn:'La documentation de Spring Boot le dit ainsi : la liveness ne doit pas dépendre de systèmes externes, sinon une panne de la base peut faire redémarrer toutes les instances et provoquer des pannes en cascade.'},
'Même en readiness, une dépendance partagée a un revers : si la base tombe, tous les pods sortent du Service et les clients reçoivent des erreurs de connexion au lieu d’un message d’erreur de l’application. Beaucoup d’équipes ne testent en readiness que ce qui est propre au pod.']},
{s:5,h:'Avec Spring Boot',b:[
'Spring Boot Actuator expose deux groupes de santé faits pour ces sondes : /actuator/health/liveness et /actuator/health/readiness.',
{table:[['Version de Spring Boot','Activation des groupes'],['3.x','automatique seulement si l’application détecte qu’elle tourne sur Kubernetes'],['4.0 et suivantes','activés par défaut partout ; management.endpoint.health.probes.enabled: false les désactive']]},
{code:ym('# conteneur\nstartupProbe:\n  httpGet: {path: /actuator/health/liveness, port: 8080}\n  periodSeconds: 10\n  failureThreshold: 30\nlivenessProbe:\n  httpGet: {path: /actuator/health/liveness, port: 8080}\nreadinessProbe:\n  httpGet: {path: /actuator/health/readiness, port: 8080}')},
'Le groupe liveness reflète l’état interne de l’application (LivenessState) ; le groupe readiness passe à « prêt » quand l’application a fini de démarrer, et revient à « refuse le trafic » pendant l’arrêt ({@cycle-de-vie}).']}],
recap:['readiness : retirer du trafic sans redémarrer ; liveness : redémarrer ; startup : protéger le démarrage.','Vérifié : un pod sort du Service et y revient au rythme de sa readiness, RESTARTS reste à 0.','Défauts : période 10 s, délai 1 s, 3 échecs ; budget de démarrage = failureThreshold × periodSeconds.','Jamais de dépendance externe dans une liveness : une panne de la base redémarrerait tous les pods.','Spring Boot : /actuator/health/liveness et /readiness, activés par défaut depuis la 4.0.']});

PLUS('sondes',{
analogy:[4,'La readiness, c’est le panneau « fermé » sur la porte d’un guichet : on ne reçoit plus personne, mais on reste là. La liveness, c’est appeler les secours. Appeler les secours parce que le fournisseur n’a pas livré ne fait pas venir la livraison.'],
cas:{h:'Tous les pods redémarrent pendant une panne de la base',b:[
'Pendant une coupure de PostgreSQL de 2 minutes, les 6 pods de l’API redémarrent plusieurs fois. Une fois la base revenue, l’API met encore 3 minutes à se rétablir.',
{steps:['kubectl describe pod : « Liveness probe failed: HTTP probe failed with statuscode: 503 » sur tous les pods à la même minute.','La sonde pointe vers /actuator/health, qui inclut l’indicateur de la base : la panne de la base fait échouer la liveness.','On pointe la liveness vers /actuator/health/liveness, qui ne dépend pas de la base. À la panne suivante, les pods restent en vie et répondent dès le retour de la base.']}]},
myths:[['« Une readiness qui échoue redémarre le pod. »','Elle le retire seulement des Services ; vérifié, RESTARTS reste à 0.'],
['« initialDelaySeconds suffit pour un démarrage lent. »','Il retarde aussi la détection des blocages ; la startup probe ne joue qu’au démarrage.'],
['« Plus la liveness vérifie de choses, plus elle protège. »','Une dépendance en panne ferait redémarrer tous les pods sans rien réparer.']]});

ANIM('sondes',1,{t:'Dedans, dehors, sans redémarrer',h:220,
els:[['b','svc',20,80,120,60,'Service probe','net'],['p','p',330,110,'ready'],['a','ar',140,110,300,110],['t','st',330,190,''],['t','f',330,40,'']],
frames:[
['Pas de fichier /tmp/ready : la sonde échoue, le pod est hors du Service.',{ar:{o:0},p:{c:'bad'},st:{l:'READY 0/1',c:'bad'},f:{l:'cat /tmp/ready : échec'}}],
['touch /tmp/ready : la sonde réussit, le pod reçoit du trafic.',{ar:{o:1,c:'ok'},p:{c:'ok'},st:{l:'READY 1/1',c:'ok'},f:{l:'cat /tmp/ready : OK'}}],
['rm /tmp/ready : il ressort du Service.',{ar:{o:0},p:{c:'bad'},st:{l:'READY 0/1',c:'bad'},f:{l:'cat /tmp/ready : échec'}}],
['Pendant tout ce temps, aucun redémarrage.',{st:{l:'RESTARTS 0',c:'acc'}}]]});

X('rolling-update',{
learn:['Expliquer le rôle des ReplicaSets dans un Deployment','Régler maxSurge et maxUnavailable','Suivre une mise à jour et voir quand elle est bloquée','Revenir à la version précédente'],
pre:['charges','sondes'],
refs:[['Kubernetes : Deployments','https://kubernetes.io/docs/concepts/workloads/controllers/deployment/'],['Kubernetes : kubectl rollout','https://kubernetes.io/docs/reference/kubectl/generated/kubectl_rollout/']],
read:[
{s:0,h:'Point de départ',b:[
'Un Deployment ne gère pas directement ses pods : il passe par un ReplicaSet, qui maintient un nombre de pods identiques ({@charges}). Pendant une mise à jour, il y a deux ReplicaSets, l’ancien et le nouveau.',
{code:ym('spec:\n  replicas: 4\n  strategy:\n    type: RollingUpdate\n    rollingUpdate:\n      maxSurge: 1          # au plus 1 pod en plus des 4\n      maxUnavailable: 0    # jamais moins de 4 pods disponibles')},
{table:[['Réglage','Valeur par défaut','Arrondi'],['maxSurge','25 %','vers le haut'],['maxUnavailable','25 %','vers le bas']]},
'Avec 4 réplicas et les défauts, cela donne au plus 5 pods et au moins 3 disponibles. Les deux ne peuvent pas valoir 0 en même temps : la mise à jour ne pourrait pas avancer.']},
{s:1,h:'Nouvelle image',b:[
'Une mise à jour démarre seulement quand le modèle de pod (spec.template) change : image, variables, labels du modèle… Changer replicas ne crée pas de nouvelle version.',
{code:sh('$ kubectl set image deployment/web web=web:2.0\ndeployment.apps/web image updated')},
'Le Deployment crée un second ReplicaSet pour le nouveau modèle, à 0 réplica pour commencer.']},
{s:2,h:'Un de plus',b:[
'Suivi réel des deux ReplicaSets pendant la mise à jour (image, réplicas voulus, réplicas prêts) :',
{code:tx('web:1.0  4  4\nweb:1.0  4  4   web:2.0  1  –     # maxSurge : un 5e pod démarre\nweb:1.0  3  3   web:2.0  2  1     # il est prêt : un v1 part, un v2 démarre\nweb:1.0  2  2   web:2.0  3  2\nweb:1.0  1  1   web:2.0  4  3\nweb:1.0  0  –   web:2.0  4  4     # terminé','relevé toutes les 0,5 s')},
'Le nouveau pod v2 compte seulement quand sa readiness probe réussit ({@sondes}). Sans readiness probe, le kubelet considère le résultat comme réussi : le pod est compté dès que son conteneur démarre, même si l’application n’est pas prête.']},
{s:3,h:'Un de moins',b:[
'À chaque pod v2 prêt, un pod v1 est arrêté et un nouveau v2 démarre. Avec maxUnavailable: 0, il y a toujours au moins 4 pods prêts.',
{code:sh('$ kubectl rollout status deployment/web\nWaiting for deployment "web" rollout to finish: 1 out of 4 new replicas have been updated...\nWaiting for deployment "web" rollout to finish: 2 out of 4 new replicas have been updated...\nWaiting for deployment "web" rollout to finish: 3 out of 4 new replicas have been updated...\nWaiting for deployment "web" rollout to finish: 1 old replicas are pending termination...\ndeployment "web" successfully rolled out')},
'Si la nouvelle version ne devient jamais prête, la mise à jour s’arrête d’elle-même. Essai réel avec une image qui n’existe pas : les 4 pods v1 continuent de servir.',
{code:sh('$ kubectl set image deployment/web web=web:9.9\n$ kubectl get pods -l app=web\nweb-6cf6b5bb47-2lcxl   1/1   Running            # 4 pods v1, toujours là\n…\nweb-b6d777db5-glfr7    0/1   ErrImageNeverPull\n$ kubectl rollout status deployment/web\nerror: deployment "web" exceeded its progress deadline\n$ kubectl get deploy web -o jsonpath=\'{.status.conditions}\'    # résumé\nAvailable=True    MinimumReplicasAvailable\nProgressing=False ProgressDeadlineExceeded')},
{note:'progressDeadlineSeconds vaut 600 s par défaut (réduit à 20 s pour l’essai). Le Deployment signale le blocage mais ne revient pas en arrière tout seul : c’est à vous, ou à votre outil de déploiement, de décider.'}]},
{s:4,h:'Jusqu’au bout',b:[
'Une fois tous les pods v2 prêts, l’ancien ReplicaSet reste en place à 0 réplica : il sert au retour arrière. Le Deployment garde 10 anciens ReplicaSets par défaut (revisionHistoryLimit).',
{code:sh('$ kubectl get rs -l app=web -o custom-columns=NAME:…,DESIRED:…,READY:…,IMAGE:…\nNAME             DESIRED   READY    IMAGE\nweb-69864b56c6   0         <none>   web:1.0     # gardé pour le retour arrière\nweb-6cf6b5bb47   4         4        web:2.0')},
{table:[['Stratégie','Effet','Quand'],['RollingUpdate (défaut)','remplacement progressif, ancienne et nouvelle version tournent ensemble un moment','cas général ; l’application doit supporter deux versions en même temps'],['Recreate','tous les anciens pods sont arrêtés avant de créer les nouveaux : coupure','deux versions ne peuvent pas cohabiter (schéma de base incompatible, volume en écriture exclusive)']]}]},
{s:5,h:'Retour arrière',b:[
'kubectl rollout undo remet le modèle de la révision précédente : l’ancien ReplicaSet remonte et le nouveau descend, avec le même mécanisme.',
{code:sh('$ kubectl rollout undo deployment/web\ndeployment.apps/web rolled back\n$ kubectl rollout status deployment/web\ndeployment "web" successfully rolled out\n$ kubectl get deploy web -o jsonpath=\'{.spec.template.spec.containers[0].image}\'\nweb:2.0')},
'La révision restaurée prend un nouveau numéro : dans l’essai, la révision 3 (web:2.0) est devenue la révision 5.',
{warn:'Lors de l’essai, kubectl rollout undo a averti que l’annotation last-applied-configuration n’était pas mise à jour : un kubectl apply suivant du fichier contenant web:9.9 relancerait la version cassée. Le retour arrière durable consiste à corriger le fichier source, ou le dépôt Git ({@livraison}).'},
{table:[['Commande','Rôle'],['kubectl rollout history deployment/web','lister les révisions'],['kubectl rollout undo deployment/web --to-revision=2','revenir à une révision précise'],['kubectl rollout pause / resume deployment/web','regrouper plusieurs changements en une seule mise à jour'],['kubectl rollout restart deployment/web','recréer tous les pods, par exemple pour relire un Secret']]}]}],
recap:['Un Deployment met à jour en faisant monter un nouveau ReplicaSet et descendre l’ancien.','Seul un changement de spec.template crée une révision ; maxSurge et maxUnavailable valent 25 % par défaut.','Vérifié : avec maxSurge 1 et maxUnavailable 0, toujours 4 pods prêts ; un v1 part seulement quand un v2 est prêt.','Image cassée : la mise à jour s’arrête, les anciens pods servent, ProgressDeadlineExceeded après 600 s par défaut.','rollout undo restaure une révision (10 gardées) ; corrigez aussi la source, sinon le prochain apply recasse tout.']});

PLUS('rolling-update',{
analogy:[3,'C’est changer les pneus d’une voiture une roue à la fois, sur un cric : la voiture ne touche jamais le sol. maxSurge, c’est la roue de secours qu’on monte avant d’enlever l’ancienne.'],
cas:{h:'Une mise à jour qui coupe le service',b:[
'À chaque déploiement, des erreurs 502 apparaissent pendant une trentaine de secondes, alors que la stratégie est RollingUpdate.',
{steps:['kubectl get deploy -o yaml : aucune readinessProbe. Chaque pod v2 est compté prêt dès que la JVM démarre, et un v1 est arrêté tout de suite.','Pendant ce temps, les pods v2 reçoivent des requêtes alors que Spring n’a pas fini de démarrer.','On ajoute une readinessProbe sur /actuator/health/readiness, maxUnavailable: 0, et un arrêt propre des anciens pods ({@cycle-de-vie}).']}]},
myths:[['« kubectl scale crée une nouvelle révision. »','Seul un changement du modèle de pod en crée une.'],
['« Une mise à jour ratée revient en arrière toute seule. »','Elle s’arrête et le signale (ProgressDeadlineExceeded) ; le retour arrière est à déclencher.'],
['« rollout undo suffit. »','Le fichier ou le dépôt Git contient toujours la version cassée : le prochain apply la redéploie.']]});

ANIM('rolling-update',2,{t:'Un de plus, un de moins',h:220,
els:[['b','r1',10,30,160,60,'ReplicaSet v1','dim'],['b','r2',10,130,160,60,'ReplicaSet v2','acc'],['p','a1',230,60,'v1'],['p','a2',290,60,'v1'],['p','a3',350,60,'v1'],['p','a4',410,60,'v1'],['p','b1',230,160,'v2'],['p','b2',290,160,'v2'],['p','b3',350,160,'v2'],['p','b4',410,160,'v2'],['t','cap',480,110,'']],
frames:[
['4 pods v1 prêts.',{b1:{o:0},b2:{o:0},b3:{o:0},b4:{o:0},cap:{l:'4 / 0'}}],
['maxSurge 1 : un pod v2 démarre, 5 pods en tout.',{b1:{o:1,c:'res'},cap:{l:'4 / 1 démarre'}}],
['Il est prêt : un v1 s’arrête, un autre v2 démarre.',{b1:{c:'ok'},a1:{o:0},b2:{o:1,c:'res'},cap:{l:'3 / 1 prêt'}}],
['Et ainsi de suite, jamais moins de 4 pods prêts.',{a2:{o:0},a3:{o:0},a4:{o:0},b2:{c:'ok'},b3:{o:1,c:'ok'},b4:{o:1,c:'ok'},r1:{l:'ReplicaSet v1|0 réplica, gardé'},cap:{l:'0 / 4',c:'ok'}}]]});

X('cycle-de-vie',{
learn:['Lire la phase d’un pod et l’état de ses conteneurs','Prévoir ce que fait le kubelet quand un conteneur s’arrête','Décrire la séquence d’arrêt d’un pod, de SIGTERM à SIGKILL','Arrêter une application sans perdre de requêtes'],
pre:['pods','namespaces'],
refs:[['Kubernetes : Pod Lifecycle','https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/'],['Kubernetes : Pod Termination','https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/'],['Kubernetes : Container Lifecycle Hooks','https://kubernetes.io/docs/concepts/containers/container-lifecycle-hooks/'],['Kubernetes : feature gate PodLifecycleSleepAction','https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/'],['Spring Boot : Graceful Shutdown','https://docs.spring.io/spring-boot/reference/web/graceful-shutdown.html'],['Spring Boot : Kubernetes Container Lifecycle','https://docs.spring.io/spring-boot/how-to/deployment/cloud.html#howto.deployment.cloud.kubernetes.container-lifecycle'],['Spring Boot 3.4 : notes de version','https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.4-Release-Notes']],
read:[
{s:0,h:'Les phases d’un pod',b:[
'La phase est un résumé de la vie du pod, dans status.phase :',
{table:[['Phase','Sens'],['Pending','accepté par le cluster, mais au moins un conteneur n’a pas démarré : en attente de placement ou de téléchargement d’image'],['Running','placé sur un nœud, tous les conteneurs créés, au moins un tourne ou redémarre'],['Succeeded','tous les conteneurs se sont terminés avec succès et ne seront pas relancés'],['Failed','tous les conteneurs sont terminés, au moins un en échec'],['Unknown','l’état ne peut pas être obtenu, en général faute de nouvelles du nœud']]},
'Chaque conteneur a en plus son propre état : Waiting (avec une raison comme ImagePullBackOff ou CrashLoopBackOff), Running ou Terminated (avec un code de sortie).',
{note:'La colonne STATUS de kubectl get pods n’est pas la phase : elle affiche la raison la plus parlante, par exemple CrashLoopBackOff ou Terminating, qui ne sont pas des phases.'}]},
{s:1,h:'Redémarrer ou pas',b:[
'restartPolicy, au niveau du pod, dit au kubelet quoi faire quand un conteneur s’arrête :',
{table:[['Valeur','Effet','Usage'],['Always (défaut)','toujours relancer','imposé pour un Deployment'],['OnFailure','relancer seulement si le code de sortie n’est pas 0','Job'],['Never','ne jamais relancer','Job, pod de test']]},
'Les relances successives sont espacées : 10 s, 20 s, 40 s…, plafonnées à 300 s (5 minutes). Après 10 minutes de fonctionnement sans problème, le délai repart de 10 s. Pendant ces attentes, le conteneur est affiché CrashLoopBackOff ({@cgroups}).',
{note:'Depuis Kubernetes 1.35, la fonction KubeletCrashLoopBackOffMax (bêta, active par défaut) permet de baisser ce plafond nœud par nœud, avec maxContainerRestartPeriod dans la configuration du kubelet. Une autre fonction, ReduceDefaultCrashLoopBackOffDecay, encore alpha et désactivée, ferait partir les relances de 1 s avec un plafond de 60 s.'}]},
{s:2,h:'Un arrêt brutal coupe des requêtes',b:[
'Un pod s’arrête souvent : nouvelle version, réduction du nombre de réplicas, nœud vidé pour maintenance. S’il est tué net, les requêtes en cours échouent et les connexions sont coupées.',
'Kubernetes prévoit donc un arrêt en douceur ; mais l’application doit y participer. Trois pods d’essai, supprimés en même temps :',
{table:[['Pod','Comportement','Durée de kubectl delete'],['sourd : sleep en PID 1','aucun gestionnaire de SIGTERM, le signal est ignoré','31,4 s : il attend le délai de 30 s, puis SIGKILL'],['poli : script avec trap TERM','sort dès qu’il reçoit SIGTERM','1,3 s'],['prestop : preStop sleep 5 s','attend 5 s, puis reçoit SIGTERM et sort','6,3 s']]},
'Le premier cas est celui du PID 1 vu avec les namespaces : un processus PID 1 qui ne gère pas SIGTERM ne meurt pas ({@namespaces}). Tué par SIGKILL, il sort avec le code 137 (vérifié avec un délai réduit à 3 s).']},
{s:3,h:'La séquence d’arrêt',b:[
'Quand un pod est supprimé, il passe en Terminating, et deux choses démarrent en même temps :',
{steps:['Sur le nœud, le kubelet exécute le hook preStop s’il existe, puis envoie SIGTERM au processus principal (PID 1) de chaque conteneur.','Dans le plan de contrôle, le pod est marqué « en cours d’arrêt » dans les EndpointSlices ; les kube-proxy de chaque nœud le retirent alors de leurs règles.','À la fin du délai de grâce (terminationGracePeriodSeconds, 30 s par défaut, preStop compris), les processus restants reçoivent SIGKILL. Si preStop tourne encore à ce moment, il obtient un sursis unique de 2 secondes.']},
{code:ym('spec:\n  terminationGracePeriodSeconds: 30   # défaut\n  containers:\n  - name: api\n    lifecycle:\n      preStop:\n        sleep: {seconds: 5}')},
'État réel de l’EndpointSlice deux secondes après le kubectl delete du pod prestop :',
{code:sh('10.42.0.128 {"ready":false,"serving":true,"terminating":true}')},
'ready passe à false pour que les Services n’y envoient plus de nouvelles connexions ; serving indique que le pod répond encore, ce qui sert aux répartiteurs qui veulent vider les connexions en douceur.',
{note:'L’action preStop de type sleep est exécutée par le kubelet, pas dans le conteneur : pas besoin d’un binaire sleep dans l’image. Elle est stable depuis Kubernetes 1.34.'}]},
{s:4,h:'Gérer SIGTERM',b:[
'L’application doit capter SIGTERM : ne plus accepter de nouvelles requêtes, finir celles en cours, fermer ses connexions, puis s’arrêter.',
{code:ym('# application.yaml (Spring Boot)\nspring:\n  lifecycle:\n    timeout-per-shutdown-phase: 20s   # 30 s par défaut')},
'Avec Spring Boot, l’arrêt en douceur du serveur web (Tomcat, Jetty, Reactor Netty) est activé par défaut depuis la 3.4 : à SIGTERM, il refuse les nouvelles requêtes et laisse finir celles en cours, dans la limite du délai configuré. server.shutdown: immediate rétablit l’ancien comportement.',
{warn:'Un script shell en PID 1 ne transmet pas SIGTERM à l’application qu’il a lancée : terminez le script par exec java …, pour que Java devienne le PID 1, ou utilisez un petit init comme tini.'},
'Le délai de l’application doit tenir dans celui du pod : preStop + arrêt de l’application < terminationGracePeriodSeconds. Par exemple 5 s + 20 s < 30 s.']},
{s:5,h:'Le petit délai preStop',b:[
'Le retrait du pod des règles réseau et SIGTERM partent en même temps, mais le premier met un peu de temps à atteindre tous les nœuds. Une application qui s’arrête instantanément peut donc encore recevoir quelques connexions, refusées.',
'Un preStop de quelques secondes absorbe ce décalage : pendant qu’il attend, le pod continue de servir normalement, le temps que plus personne ne lui envoie de requêtes. La documentation de Spring Boot recommande cette pratique pour Kubernetes.',
{table:[['Étape','Pendant le preStop','Après SIGTERM'],['nouvelles connexions','de moins en moins, puis aucune','refusées par l’application'],['requêtes en cours','traitées normalement','terminées, dans le délai de l’application'],['fin','—','l’application sort ; sinon SIGKILL à 30 s']]},
'La durée dépend du cluster : quelques secondes suffisent en général ; Spring Boot donne 10 s en exemple.']}],
recap:['Phases : Pending, Running, Succeeded, Failed, Unknown ; STATUS de kubectl affiche une raison, pas la phase.','restartPolicy Always, OnFailure ou Never ; relances espacées de 10 s à 300 s (CrashLoopBackOff).','Arrêt : preStop puis SIGTERM, en même temps que le retrait des EndpointSlices ; SIGKILL après 30 s par défaut.','Vérifié : sleep en PID 1 ignore SIGTERM et attend 31 s ; un trap sort en 1 s ; preStop sleep 5 s, en 6 s.','L’application gère SIGTERM (Spring Boot le fait par défaut depuis la 3.4) ; preStop de quelques secondes ; total < délai de grâce.']});

PLUS('cycle-de-vie',{
analogy:[3,'C’est la fermeture d’un magasin : on retourne le panneau « fermé » (retrait des endpoints), on laisse finir les clients déjà à la caisse (SIGTERM et arrêt en douceur), et au bout de 30 minutes le vigile éteint la lumière (SIGKILL), qu’il reste du monde ou non.'],
cas:{h:'Chaque déploiement prend 30 secondes de trop par pod',b:[
'Les mises à jour d’un service durent plus de 2 minutes pour 4 pods, et chaque ancien pod reste Terminating environ 30 secondes.',
{steps:['kubectl describe pod pendant l’arrêt : le conteneur finit en code 137, donc tué par SIGKILL au bout du délai de grâce.','Le Dockerfile lance un script start.sh qui démarre java sans exec : le script est PID 1 et n’a pas de gestionnaire de SIGTERM ; Java ne reçoit jamais le signal.','On remplace la dernière ligne par exec java -jar app.jar : Java devient PID 1, reçoit SIGTERM et s’arrête proprement en quelques secondes.']}]},
myths:[['« Kubernetes envoie SIGKILL pour arrêter un pod. »','Il envoie d’abord SIGTERM, et SIGKILL seulement au bout du délai de grâce.'],
['« Le pod est retiré du Service avant de recevoir SIGTERM. »','Les deux partent en même temps ; d’où le preStop de quelques secondes.'],
['« Le délai de grâce s’ajoute au preStop. »','Il l’inclut : preStop et arrêt de l’application doivent tenir ensemble dans les 30 s.']]});

ANIM('cycle-de-vie',3,{t:'De Terminating à SIGKILL',h:220,
els:[['b','es',10,30,150,60,'EndpointSlice|ready true','net'],['b','kl',10,130,150,60,'kubelet','ctl'],['p','p',330,110,'api'],['t','t1',330,40,''],['t','t2',330,190,'']],
frames:[
['kubectl delete : le pod passe en Terminating.',{p:{c:'res'},t1:{l:'Terminating'}}],
['En même temps : ready passe à false, et preStop attend 5 s.',{es:{l:'EndpointSlice|ready false · serving true',c:'res'},kl:{c:'acc'},t2:{l:'preStop : sleep 5'}}],
['Puis SIGTERM : l’application finit ses requêtes et sort.',{t2:{l:'SIGTERM',c:'acc'}}],
['Sinon, à 30 s : SIGKILL, code 137.',{p:{c:'bad'},t2:{l:'SIGKILL à 30 s · 137',c:'bad'}}]]});

X('haute-dispo',{
learn:['Dire pourquoi plusieurs réplicas ne suffisent pas toujours','Écrire un PodDisruptionBudget avec minAvailable ou maxUnavailable','Vider un nœud pour une maintenance sans couper le service','Savoir ce qu’un PDB ne protège pas'],
pre:['placement','cycle-de-vie'],
refs:[['Kubernetes : Disruptions','https://kubernetes.io/docs/concepts/workloads/pods/disruptions/'],['Kubernetes : Specifying a Disruption Budget','https://kubernetes.io/docs/tasks/run-application/configure-pdb/'],['Kubernetes : Safely Drain a Node','https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/']],
read:[
{s:0,h:'Tout au même endroit',b:[
'Trois réplicas ne protègent de rien s’ils tournent sur le même nœud : une panne ou une maintenance de ce nœud coupe tout le service.',
'Kubernetes distingue deux sortes d’interruptions :',
{table:[['Interruption','Exemples'],['involontaire','panne matérielle, noyau en panique, nœud qui disparaît, éviction par manque de ressources'],['volontaire','vider un nœud pour le mettre à jour, réduire le cluster, supprimer un pod ou un Deployment']]}]},
{s:1,h:'Répartir les réplicas',b:[
'Contre les interruptions involontaires, une seule protection : avoir assez de réplicas, répartis sur plusieurs nœuds, voire plusieurs zones, avec topologySpreadConstraints ou l’anti-affinité ({@placement}).',
'Une panne n’emporte alors qu’une partie de la capacité. Il faut que les réplicas restants puissent absorber la charge : trois réplicas utilisés chacun à 90 % ne survivent pas à la perte de l’un d’eux.']},
{s:2,h:'PodDisruptionBudget',b:[
'Un PodDisruptionBudget (PDB) limite le nombre de pods d’une application qui peuvent être arrêtés en même temps par une interruption volontaire passant par l’API d’éviction.',
{code:ym('apiVersion: policy/v1\nkind: PodDisruptionBudget\nmetadata: {name: api}\nspec:\n  minAvailable: 2           # ou maxUnavailable: 1\n  selector: {matchLabels: {app: api}}')},
{code:sh('$ kubectl get pdb api\nNAME   MIN AVAILABLE   MAX UNAVAILABLE   ALLOWED DISRUPTIONS   AGE\napi    2               N/A               1                     6s')},
'ALLOWED DISRUPTIONS dit combien de pods peuvent être évincés maintenant : 3 pods prêts − 2 minimum = 1.',
{note:'La documentation recommande maxUnavailable, qui s’adapte tout seul quand le nombre de réplicas change, et unhealthyPodEvictionPolicy: AlwaysAllow, pour qu’un pod déjà en panne ne bloque pas un drain.'}]},
{s:3,h:'Vider un nœud',b:[
'kubectl drain marque le nœud comme non planifiable (cordon), puis évince ses pods en respectant les PDB. Essai réel sur le cluster d’un seul nœud, limité aux pods de l’application :',
{code:sh('$ kubectl drain vm --pod-selector=app=api --timeout=25s\nnode/vm cordoned\nevicting pod default/api-…\npod/api-… evicted\nerror when evicting pods/"api-…" -n "default" (will retry after 5s): Cannot evict pod as it would violate the pod\'s disruption budget.\n…\n$ kubectl get pods -l app=api\n2 × 1/1 Running\n1 × 0/1 Pending      # remplaçant : 1 node(s) were unschedulable\n$ kubectl get pdb api\napi   2     N/A   0     32s')},
'Le premier pod est évincé ; son remplaçant ne trouve pas de nœud libre. Il ne reste que 2 pods prêts, le minimum : drain refuse d’en évincer d’autres et réessaie toutes les 5 secondes. Avec un autre nœud disponible, le remplaçant y démarrerait, et drain continuerait.',
{code:sh('$ kubectl cordon noeud-1        # plus de nouveaux pods\n$ kubectl drain noeud-1 --ignore-daemonsets --delete-emptydir-data\n# … maintenance …\n$ kubectl uncordon noeud-1')},
'--ignore-daemonsets est presque toujours nécessaire : les pods de DaemonSet seraient recréés aussitôt sur le nœud. --delete-emptydir-data accepte de perdre les volumes emptyDir.']},
{s:4,h:'Ce qu’un PDB ne couvre pas',b:[
{table:[['Situation','Le PDB protège-t-il ?'],['kubectl drain, autoscaler de nœuds, mise à jour des nœuds','oui, ils passent par l’API d’éviction'],['panne d’un nœud','non : seuls le nombre et la répartition des réplicas protègent'],['kubectl delete pod ou suppression du Deployment','non (vérifié : les 3 pods supprimés d’un coup, malgré minAvailable: 2)'],['mise à jour d’un Deployment ou d’un StatefulSet','non : elle suit son propre maxUnavailable ({@rolling-update})'],['préemption par un pod prioritaire','au mieux, sans garantie ({@placement})']]},
{warn:'Un PDB avec minAvailable égal au nombre de réplicas (ou maxUnavailable: 0) n’autorise aucune éviction : drain reste bloqué indéfiniment. Prévoyez au moins une éviction possible.'}]}],
recap:['Interruptions involontaires (pannes) : seuls des réplicas nombreux et répartis protègent.','Un PDB (minAvailable ou maxUnavailable) borne les évictions volontaires ; ALLOWED DISRUPTIONS dit combien sont possibles.','Vérifié : drain évince un pod, puis refuse le suivant tant que le minimum n’est pas rétabli.','drain = cordon + évictions ; --ignore-daemonsets ; uncordon après la maintenance.','Un PDB ne couvre ni les pannes, ni kubectl delete, ni les mises à jour de Deployment.']});

PLUS('haute-dispo',{
analogy:[2,'Le PDB, c’est la règle « jamais moins de deux caissiers en caisse » pendant les pauses. Elle organise les pauses, mais n’empêche pas un caissier de tomber malade.'],
cas:{h:'Une mise à jour des nœuds bloquée depuis une heure',b:[
'La mise à jour automatique des nœuds du cluster ne progresse plus : un nœud reste « en cours de vidage ».',
{steps:['kubectl get pdb -A : un PDB affiche ALLOWED DISRUPTIONS 0.','Il porte minAvailable: 1 sur un Deployment à 1 seul réplica : aucune éviction n’est jamais autorisée.','On passe le Deployment à 2 réplicas répartis sur deux nœuds, et le PDB en maxUnavailable: 1. Le vidage reprend.']}]},
myths:[['« Un PDB protège contre les pannes. »','Il ne limite que les interruptions volontaires qui passent par l’API d’éviction.'],
['« Un PDB empêche de supprimer des pods. »','kubectl delete passe outre ; vérifié.'],
['« minAvailable égal au nombre de réplicas, c’est le plus sûr. »','Aucune éviction possible : les maintenances restent bloquées.']]});

ANIM('haute-dispo',3,{t:'Drain et PodDisruptionBudget',h:220,
els:[['b','pdb',10,80,150,60,'PDB|minAvailable 2','ctl'],['p','p1',250,60,'api-1'],['p','p2',330,60,'api-2'],['p','p3',410,60,'api-3'],['p','p4',250,160,'api-4'],['t','cap',330,205,'']],
frames:[
['3 pods prêts, 1 éviction autorisée.',{p4:{o:0},cap:{l:'ALLOWED DISRUPTIONS 1'}}],
['drain évince api-1 ; son remplaçant attend un nœud.',{p1:{o:0},p4:{o:1,c:'res'},cap:{l:'2 prêts · 1 Pending'}}],
['Plus d’éviction possible : drain attend.',{p2:{c:'bad'},pdb:{c:'bad'},cap:{l:'violate the pod\'s disruption budget',c:'bad'}}],
['Le remplaçant devient prêt ailleurs : drain continue.',{p2:{c:''},pdb:{c:'ctl'},p4:{c:'ok'},cap:{l:'3 prêts · éviction suivante',c:'ok'}}]]});

X('livraison',{
learn:['Dire pourquoi recopier des YAML par environnement ne tient pas','Installer, mettre à jour et revenir en arrière avec Helm','Écrire une base et une surcouche Kustomize','Expliquer GitOps et la gestion des secrets qui va avec'],
pre:['reconciliation','config-secrets'],
refs:[['Helm : Using Helm','https://helm.sh/docs/intro/using_helm/'],['Helm : helm template','https://helm.sh/docs/helm/helm_template/'],['Helm : storage backends','https://helm.sh/docs/topics/advanced/'],['Kubernetes : Kustomize','https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/'],['Argo CD : Automated Sync Policy','https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/'],['Flux : Core Concepts','https://fluxcd.io/flux/concepts/'],['Sealed Secrets','https://github.com/bitnami-labs/sealed-secrets'],['SOPS','https://getsops.io/'],['External Secrets Operator','https://external-secrets.io/latest/']],
read:[
{s:0,h:'Beaucoup de YAML, plusieurs environnements',b:[
'Une application réelle, c’est un Deployment, un Service, un Ingress, des ConfigMaps… multipliés par dev, recette et production, avec de petites différences : nombre de réplicas, version d’image, niveau de logs, nom d’hôte.',
'Recopier ces fichiers par environnement devient vite ingérable : une correction faite en dev est oubliée en production. Deux outils fabriquent les YAML à partir d’une source unique, et une méthode, GitOps, les livre.',
{table:[['Outil','Principe','Statut ici'],['Helm','des modèles avec des variables','testé (Helm 4.1.4, le client fourni avec k3s)'],['Kustomize','des YAML ordinaires et des surcouches','testé, intégré à kubectl'],['Argo CD, Flux','un agent qui applique le dépôt Git en continu','documentation (non installables sur le cluster de test)']]}]},
{s:1,h:'Helm : des modèles paramétrés',b:[
'Un chart Helm est un paquet de modèles YAML, avec un fichier values.yaml de valeurs par défaut. Installer un chart crée une release, qui a un historique de révisions.',
{code:sh('$ helm install shop ./chart -f values-prod.yaml    # crée la release shop\n$ helm upgrade shop ./chart -f values-prod.yaml    # nouvelle révision\n$ helm history shop                                 # liste les révisions\n$ helm rollback shop 1                              # revient à la révision 1\n$ helm uninstall shop')},
'-f (ou --values) peut être répété ; le fichier le plus à droite l’emporte. Chaque install, upgrade ou rollback incrémente le numéro de révision. Essai réel avec le chart d’exemple de helm create :',
{code:sh('$ helm install shop ./demo\nSTATUS: deployed\n$ helm upgrade shop ./demo --set replicaCount=2\nRelease "shop" has been upgraded. Happy Helming!\n$ helm rollback shop 1\nRollback was a success! Happy Helming!\n$ helm history shop\nREVISION  STATUS      CHART       DESCRIPTION\n1         superseded  demo-0.1.0  Install complete\n2         superseded  demo-0.1.0  Upgrade complete\n3         deployed    demo-0.1.0  Rollback to 1\n$ kubectl get secret -l owner=helm\nsh.helm.release.v1.shop.v1   helm.sh/release.v1\nsh.helm.release.v1.shop.v2   helm.sh/release.v1\nsh.helm.release.v1.shop.v3   helm.sh/release.v1')},
'Le rollback vers la 1 a créé la révision 3. Helm garde l’historique d’une release dans des Secrets, dans le namespace de la release : c’est ce qui lui permet de revenir en arrière sans le dépôt d’origine.',
{note:'helm template affiche le YAML produit sur votre poste, sans cluster : utile pour relire ce qui sera appliqué (vérifié : ServiceAccount, Service, Deployment avec image web:1.0). La documentation de référence est celle de Helm 4.3.'}]},
{s:2,h:'Kustomize : des surcouches',b:[
'Kustomize part de YAML ordinaires (une base) et leur applique des modifications par environnement (des overlays). Il est intégré à kubectl depuis la version 1.14. Essai réel :',
{code:ym('# base/kustomization.yaml\nresources: [deployment.yaml]\nconfigMapGenerator:\n- name: shop-config\n  literals: [LOG_LEVEL=debug]\n---\n# overlays/prod/kustomization.yaml\nresources: [../../base]\nnamespace: prod\nimages:\n- {name: web, newTag: "2.0"}\nreplicas:\n- {name: shop, count: 3}\nconfigMapGenerator:\n- name: shop-config\n  behavior: merge\n  literals: [LOG_LEVEL=warn]')},
{code:sh('$ kubectl kustomize overlays/prod     # extrait du YAML produit\nkind: ConfigMap\n  name: shop-config-dfk4bdbtkk\n  namespace: prod\ndata: {LOG_LEVEL: warn}\nkind: Deployment\n  replicas: 3\n  image: web:2.0\n  configMapRef: {name: shop-config-dfk4bdbtkk}\n$ kubectl apply -k overlays/prod\nconfigmap/shop-config-dfk4bdbtkk created\ndeployment.apps/shop created')},
'Le nom du ConfigMap généré porte un suffixe calculé sur son contenu. Changer LOG_LEVEL produit un autre nom, donc un modèle de pod différent, donc une mise à jour progressive : c’est la solution au problème des variables d’environnement jamais mises à jour ({@config-secrets}).',
{code:sh('$ kubectl apply -k overlays/prod      # après LOG_LEVEL=error\nconfigmap/shop-config-68d5cgcdf4 created\ndeployment.apps/shop configured')},
{note:'L’ancien ConfigMap reste en place : kubectl apply ne supprime pas ce qui a disparu des fichiers. Les outils GitOps savent le faire (prune).'}]},
{s:3,h:'GitOps : Git fait foi',b:[
'Avec GitOps, un agent installé dans le cluster (Argo CD ou Flux) lit en continu un dépôt Git et applique ce qu’il contient. C’est la boucle de réconciliation de Kubernetes, appliquée au dépôt ({@reconciliation}).',
{table:[['Action','Avec GitOps'],['déployer','fusionner une merge request qui change la version'],['revenir en arrière','annuler le commit (git revert)'],['savoir ce qui tourne','lire le dépôt et son historique'],['donner les droits','l’agent applique ; les personnes n’ont plus besoin d’un accès en écriture au cluster']]},
'Argo CD vérifie le dépôt toutes les 120 secondes par défaut (avec un décalage aléatoire de jusqu’à 60 s) ; Flux réconcilie toutes les 5 minutes par défaut. Un webhook du dépôt permet de réagir plus vite.']},
{s:4,h:'Dérive et secrets',b:[
'Une modification faite à la main dans le cluster est une dérive : le cluster ne correspond plus au dépôt.',
{table:[['Outil','Réglage','Effet'],['Argo CD','syncPolicy.automated.selfHeal: true','réapplique le dépôt quand le cluster s’en écarte'],['Argo CD','prune: true (désactivé par défaut)','supprime ce qui a disparu du dépôt'],['Flux','comportement par défaut','les changements faits avec kubectl sont annulés à la réconciliation suivante']]},
'Reste un problème : les Secrets. En base64, ils ne sont pas chiffrés ({@config-secrets}), et ne doivent jamais être poussés en clair dans Git.',
{table:[['Outil','Principe'],['Sealed Secrets','chiffre un Secret en SealedSecret, que seul le contrôleur du cluster sait déchiffrer : il peut aller dans Git'],['SOPS','chiffre les valeurs d’un fichier YAML ou JSON en laissant les clés lisibles, avec age, PGP ou un KMS'],['External Secrets Operator','ne met rien dans Git : il lit un coffre externe (Vault, AWS Secrets Manager…) et crée les Secrets']]}]}],
recap:['Une source unique, plusieurs environnements : Helm (modèles) ou Kustomize (surcouches).','Helm : install, upgrade, history, rollback ; chaque opération crée une révision ; helm template pour relire.','Kustomize (kubectl -k) : base + overlays ; vérifié, un ConfigMap généré change de nom et relance les pods.','GitOps : Argo CD ou Flux appliquent le dépôt en continu ; déployer = fusionner, revenir = git revert.','Dérive corrigée (selfHeal, Flux) ; secrets jamais en clair : Sealed Secrets, SOPS ou External Secrets.']});

PLUS('livraison',{
analogy:[3,'GitOps, c’est la partition d’un orchestre : on ne demande pas aux musiciens de changer une note en pleine représentation, on corrige la partition, et tout le monde la suit. Qui joue autre chose est vite remis dans le rang.'],
cas:{h:'Un correctif annulé tout seul',b:[
'Pendant un incident, un opérateur passe à la main le Deployment orders à 10 réplicas. Trois minutes plus tard, il est revenu à 3, et l’incident reprend.',
{steps:['Le Deployment est géré par Argo CD avec selfHeal: true : le changement manuel est vu comme une dérive et annulé.','Le dépôt Git dit 3 réplicas : c’est lui qui fait foi.','On fait le changement dans Git (ou on suspend la synchronisation automatique le temps de l’incident), et on ajoute un HPA pour ne plus avoir à le faire à la main ({@autoscaling}).']}]},
myths:[['« Helm et Kustomize déploient. »','Ils fabriquent le YAML ; kubectl, Helm lui-même ou un outil GitOps l’appliquent.'],
['« Un Secret en base64 dans Git, c’est caché. »','base64 n’est pas un chiffrement ; il faut Sealed Secrets, SOPS ou un coffre externe.'],
['« GitOps empêche les modifications manuelles. »','Il les détecte, et les annule si on le lui demande (selfHeal).']]});

ANIM('livraison',2,{t:'Un ConfigMap qui change de nom',h:220,
els:[['b','ov',10,80,150,60,'overlays/prod|LOG_LEVEL=warn','dat'],['b','cm',230,30,200,50,'shop-config-dfk4bdbtkk','dat'],['b','dep',230,140,200,50,'Deployment shop','ctl'],['a','a1',160,110,230,55],['a','a2',330,80,330,140],['t','cap',460,110,'']],
frames:[
['kubectl apply -k : Kustomize génère un ConfigMap au nom suffixé.',{cap:{l:''}}],
['Le Deployment pointe vers ce nom exact.',{dep:{c:'acc'}}],
['LOG_LEVEL=error : nouveau contenu, nouveau suffixe.',{ov:{l:'overlays/prod|LOG_LEVEL=error',c:'acc'},cm:{l:'shop-config-68d5cgcdf4',c:'acc'}}],
['Le modèle de pod change : mise à jour progressive.',{dep:{l:'Deployment shop|configured',c:'ok'},cap:{l:'rolling update',c:'ok'}}]]});
