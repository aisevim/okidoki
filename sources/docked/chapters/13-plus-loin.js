/* Chapitre 13 · Aller plus loin — cours détaillé de service-mesh, operateurs
   Sources : Istio 1.32 (architecture, ambient, VirtualService, application requirements, annonce 1.24) ; Linkerd
   (architecture) ; kubernetes.io (Operator pattern, CRD) ; CloudNativePG 1.30 (dépôt GitHub) ; Strimzi ;
   cert-manager ; Prometheus Operator ; Kopf 1.45.2.
   Tests réels : k3s v1.37.2 (CRD et opérateur de démonstration écrit avec Kopf). Aucun service mesh installable. */

X('service-mesh',{
learn:['Dire quel problème résout un service mesh','Distinguer plan de données et plan de contrôle d’un mesh','Expliquer comment le mesh chiffre et authentifie les appels','Peser le coût d’un mesh, et ce que change le mode ambient'],
pre:['services','observabilite'],
refs:[['Istio : Architecture','https://istio.io/latest/docs/ops/deployment/architecture/'],['Istio : Ambient mode overview','https://istio.io/latest/docs/ambient/overview/'],['Istio : annonce de la 1.24 (ambient GA)','https://istio.io/latest/news/releases/1.24.x/announcing-1.24/'],['Istio : VirtualService','https://istio.io/latest/docs/reference/config/networking/virtual-service/'],['Istio : DestinationRule','https://istio.io/latest/docs/reference/config/networking/destination-rule/'],['Istio : Application Requirements','https://istio.io/latest/docs/ops/deployment/application-requirements/'],['Linkerd : Architecture','https://linkerd.io/2-edge/reference/architecture/']],
read:[
{s:0,h:'Le même code partout',b:[
'checkout appelle payment. Pour que cet appel soit fiable et sûr, il faut : un délai maximal, des nouvelles tentatives, le chiffrement, l’authentification de l’appelant, des métriques et des traces ({@observabilite}).',
'Sans mesh, chaque service recode tout cela, dans chaque langage et chaque bibliothèque HTTP, avec des réglages qui divergent. Un service mesh sort cette plomberie du code et la confie à l’infrastructure.',
{note:'Aucun service mesh n’a pu être installé sur le cluster de test (images inaccessibles) : cette leçon s’appuie sur la documentation d’Istio 1.32 et de Linkerd.'}]},
{s:1,h:'Un proxy à côté de chaque appli',b:[
'En mode sidecar, le mesh ajoute dans chaque pod un conteneur proxy. Des règles iptables, posées par un conteneur d’initialisation (istio-init) ou par un plugin CNI, redirigent vers lui le trafic du pod : l’application continue d’appeler payment:8080 sans rien savoir du proxy.',
{table:[['Mesh','Proxy'],['Istio','Envoy, un proxy généraliste'],['Linkerd','linkerd2-proxy, un micro-proxy écrit en Rust, conçu seulement pour ce rôle']]},
'Le conteneur sidecar est un conteneur comme un autre dans le pod ({@pods}) : il partage le réseau du pod, et donc localhost avec l’application.']},
{s:2,h:'Plan de données, plan de contrôle',b:[
'Comme Kubernetes lui-même, un mesh a deux parties ({@plan-de-controle}) :',
{table:[['Partie','Istio','Rôle'],['plan de données','les proxys Envoy','font passer le trafic, appliquent les règles, mesurent'],['plan de contrôle','istiod','découvre les services, traduit les règles de haut niveau en configuration Envoy et la pousse aux proxys, gère les certificats']]},
'Changer une règle de routage ne redémarre aucun pod : istiod pousse la nouvelle configuration aux proxys concernés.']},
{s:3,h:'mTLS sans y penser',b:[
'istiod sert aussi d’autorité de certification : il délivre à chaque charge de travail un certificat de courte durée, lié à son identité (le ServiceAccount de son pod, {@rbac}).',
'Les deux proxys d’un appel se présentent mutuellement leurs certificats : c’est le TLS mutuel (mTLS). Le trafic entre pods est chiffré, et chaque côté sait qui lui parle.',
{table:[['Sans mesh','Avec mTLS du mesh'],['trafic entre pods en clair','chiffré entre les proxys'],['règles réseau par IP ou labels (NetworkPolicy)','règles par identité de service : « payment n’accepte que checkout »'],['certificats à gérer dans chaque application','émis et renouvelés automatiquement']]},
'Linkerd fait de même avec son service d’identité, qui signe les certificats des proxys à leur démarrage.']},
{s:4,h:'Piloter le trafic',b:[
'Les règles de routage s’écrivent en objets Kubernetes. Avec Istio, une VirtualService répartit le trafic par poids entre des versions, ajoute des délais et des nouvelles tentatives :',
{code:ym('apiVersion: networking.istio.io/v1\nkind: VirtualService\nmetadata: {name: payment}\nspec:\n  hosts: [payment]\n  http:\n  - timeout: 5s\n    retries: {attempts: 3, perTryTimeout: 2s}\n    route:\n    - destination: {host: payment, subset: v1}\n      weight: 90\n    - destination: {host: payment, subset: v2}\n      weight: 10')},
'Les sous-ensembles v1 et v2 sont définis dans une DestinationRule, d’après les labels des pods. Ce 90/10 est un déploiement canari, sans toucher au code ni au Deployment. La Gateway API fait aussi des répartitions par poids pour le trafic entrant ({@gateway-api}).']},
{s:5,h:'Le prix à payer',b:[
{table:[['Coût','Pourquoi'],['latence et ressources','chaque appel traverse deux proxys de plus ; chaque pod porte un conteneur de plus'],['exploitation','un système de plus à installer, mettre à jour et dépanner'],['droits','le conteneur istio-init a besoin de capabilities élevées pour poser ses règles iptables, sauf avec le plugin CNI d’Istio ({@pod-securite})']]},
'Le mode ambient d’Istio, généralement disponible depuis Istio 1.24 (7 novembre 2024), se passe de sidecars :',
{table:[['Composant','Où','Rôle'],['ztunnel','un par nœud','mTLS, authentification, autorisation et télémétrie de niveau 4'],['waypoint (Envoy)','optionnel, par namespace','fonctions de niveau 7 : routage HTTP, nouvelles tentatives…']]},
'On ne paie alors le niveau 7 que là où on en a besoin. Avant d’adopter un mesh, vérifiez que le besoin (mTLS partout, routage fin, télémétrie uniforme) justifie cette couche.']}],
recap:['Un mesh sort délais, nouvelles tentatives, mTLS, métriques et traces du code des services.','Sidecar : un proxy par pod (Envoy pour Istio, linkerd2-proxy pour Linkerd), trafic redirigé par iptables.','Plan de données = les proxys ; plan de contrôle = istiod, qui pousse la configuration et les certificats.','mTLS automatique : chaque charge de travail a un certificat court lié à son identité.','Coût : latence, ressources, exploitation ; mode ambient (GA en 1.24) : ztunnel par nœud, waypoints au besoin.']});

PLUS('service-mesh',{
analogy:[1,'Le sidecar, c’est un assistant posté à côté de chaque bureau, qui ouvre et ferme tout le courrier : il le met sous enveloppe scellée, vérifie l’expéditeur et note l’heure. L’employé, lui, continue d’écrire ses lettres comme avant.'],
cas:{h:'Le trafic d’un service n’apparaît pas dans le mesh',b:[
'Après l’installation d’Istio, un service n’a aucune métrique, et ses appels ne sont pas chiffrés.',
{steps:['kubectl get pod -o jsonpath sur ses conteneurs : pas de conteneur istio-proxy.','Le namespace n’a pas le label d’injection, et les pods existants ont été créés avant l’installation.','On pose le label d’injection sur le namespace, puis kubectl rollout restart : les nouveaux pods reçoivent leur sidecar ({@rolling-update}).']}]},
myths:[['« Un mesh remplace les NetworkPolicies. »','Il ajoute des règles par identité ; les NetworkPolicies restent utiles au niveau du réseau.'],
['« Il faut modifier le code pour utiliser un mesh. »','Le trafic est redirigé vers le proxy ; l’application n’en sait rien.'],
['« Un mesh impose un sidecar par pod. »','Le mode ambient d’Istio s’en passe : un ztunnel par nœud.']]});

ANIM('service-mesh',3,{t:'mTLS entre deux proxys',h:220,
els:[['b','ca',190,10,140,50,'istiod (CA)','ctl'],['b','pa',10,110,200,80,'pod checkout|app + proxy','acc'],['b','pb',310,110,200,80,'pod payment|app + proxy','acc'],['a','c1',230,60,110,110],['a','c2',290,60,410,110],['a','x',210,150,310,150],['t','m',260,205,'']],
frames:[
['Deux services, chacun avec son proxy.',{c1:{o:0},c2:{o:0},x:{o:0}}],
['istiod remet à chaque proxy un certificat court, lié à son identité.',{c1:{o:1,c:'ctl'},c2:{o:1,c:'ctl'},m:{l:'certificats'}}],
['Les proxys se présentent leurs certificats : TLS mutuel.',{x:{o:1,c:'ok'},m:{l:'mTLS',c:'ok'}}],
['Les applications, elles, parlent en clair à leur proxy, sur localhost.',{pa:{l:'pod checkout|app → proxy (localhost)'},pb:{l:'pod payment|proxy → app (localhost)'}}]]});

X('operateurs',{
learn:['Ajouter un type d’objet à l’API avec une CustomResourceDefinition','Valider les objets de ce type avec un schéma','Expliquer ce qu’un opérateur réconcilie, sur un exemple qui tourne','Évaluer un opérateur avant de l’adopter'],
pre:['reconciliation','charges'],
refs:[['Kubernetes : Operator pattern','https://kubernetes.io/docs/concepts/extend-kubernetes/operator/'],['Kubernetes : Custom Resources','https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/'],['Kubernetes : Extend the API with CRDs','https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/'],['Kopf','https://github.com/nolar/kopf'],['CloudNativePG : Automated failover','https://github.com/cloudnative-pg/cloudnative-pg/blob/main/docs/src/failover.md'],['Strimzi','https://strimzi.io/'],['cert-manager','https://cert-manager.io/docs/'],['Prometheus Operator','https://prometheus-operator.dev/']],
read:[
{s:0,h:'Ajouter un type d’objet',b:[
'Une CustomResourceDefinition (CRD) ajoute un nouveau type d’objet à l’API Kubernetes, avec son schéma. Essai réel : un type Base, pour « une base de données de N instances ».',
{code:ym('apiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nmetadata: {name: bases.docked.example.com}\nspec:\n  group: docked.example.com\n  scope: Namespaced\n  names: {plural: bases, singular: base, kind: Base, shortNames: [bdd]}\n  versions:\n  - name: v1\n    served: true\n    storage: true\n    subresources: {status: {}}\n    schema:\n      openAPIV3Schema:\n        type: object\n        properties:\n          spec:\n            type: object\n            required: [instances]\n            properties:\n              instances: {type: integer, minimum: 1, maximum: 5, description: "Nombre d’instances de la base"}\n              version: {type: string, default: "16"}')},
{code:sh('$ kubectl get crd bases.docked.example.com\nNAME                       SCOPE        VERSIONS      CREATED AT\nbases.docked.example.com   Namespaced   v1(storage)   2026-11-29T15:23:58Z\n$ kubectl explain base.spec\nKIND:       Base\nVERSION:    v1\nFIELDS:\n  instances  <integer> -required-\n    Nombre d’instances de la base\n  version    <string>')},
'Le nouveau type se manipule avec kubectl, comme un Pod ou un Service ({@objets-kubectl}).']},
{s:1,h:'Décrire ce qu’on veut',b:[
{code:ym('apiVersion: docked.example.com/v1\nkind: Base\nmetadata: {name: shop}\nspec:\n  instances: 3')},
{code:sh('$ kubectl apply -f shop.yaml\nbase.docked.example.com/shop created\n$ kubectl get base shop -o jsonpath=\'{.spec}\'\n{"instances":3,"version":"16"}          # valeur par défaut ajoutée par le schéma\n\n$ … instances: 9\nThe Base "trop" is invalid: spec.instances: Invalid value: 9: spec.instances in body should be less than or equal to 5\n$ … instances: "trois"\nThe Base "texte" is invalid: spec.instances: Invalid value: "string": spec.instances in body must be of type integer: "string"\n\n$ kubectl get statefulset\nNo resources found in default namespace.')},
'L’API valide l’objet et l’enregistre, mais rien d’autre ne se passe : aucun pod. Une CRD n’est qu’une fiche ; il faut un contrôleur qui sache la réaliser.']},
{s:2,h:'L’opérateur réconcilie',b:[
'Un opérateur est un contrôleur spécialisé : une extension qui utilise des ressources personnalisées pour gérer une application, en suivant la boucle de réconciliation de Kubernetes ({@reconciliation}). Il encode le savoir-faire d’un administrateur.',
'Opérateur de démonstration écrit avec Kopf, un des cadres cités par la documentation de Kubernetes, en 30 lignes de Python : pour chaque Base, il veut un StatefulSet de spec.instances pods ({@charges}).',
{code:tx('@kopf.on.create("docked.example.com", "v1", "bases")\n@kopf.on.update("docked.example.com", "v1", "bases")\n@kopf.timer("docked.example.com", "v1", "bases", interval=5)\ndef reconcilier(spec, name, namespace, body, patch, **_):\n    voulu = statefulset(name, spec["instances"])\n    kopf.adopt(voulu, owner=body)       # le StatefulSet appartient à la Base\n    reel = lire_statefulset(name)        # None s’il n’existe pas\n    if reel is None:        créer(voulu)\n    elif reel.spec.replicas != spec["instances"]:\n        corriger_replicas(spec["instances"])\n    patch.status["pretes"] = reel.status.ready_replicas','operateur.py (extrait simplifié)')},
{code:sh('$ kubectl get bases\nNAME   INSTANCES   PRÊTES\nshop   3           3\n$ kubectl get pods -l base=shop\nbase-shop-0   1/1   Running\nbase-shop-1   1/1   Running\nbase-shop-2   1/1   Running')}]},
{s:3,h:'Quand quelque chose dévie',b:[
'Essais réels : on dérange ce que l’opérateur gère, et on regarde son journal.',
{code:sh('$ kubectl scale sts base-shop --replicas=1        # quelqu’un réduit à la main\n[default/shop] écart : 1 instances au lieu de 3, corrigé\n$ kubectl delete sts base-shop                    # quelqu’un supprime tout\n[default/shop] StatefulSet base-shop absent : créé avec 3 instances\n$ kubectl delete base shop                        # on supprime la Base\n$ kubectl get sts,pods -l base=shop\nNo resources found in default namespace.')},
'La dernière ligne vient de kopf.adopt : le StatefulSet porte une ownerReference vers la Base (Base/shop), et le ramasse-miettes de Kubernetes le supprime avec elle.',
'Un vrai opérateur de base de données fait la même chose, avec bien plus de savoir-faire. CloudNativePG, par exemple, passe en mode bascule quand la primaire est en erreur plus longtemps que spec.failoverDelay (0 s par défaut) — disque en panne, pod supprimé… — et promeut une réplique, sans intervention humaine.']},
{s:4,h:'Le quotidien',b:[
'On ne pilote plus des pods, mais l’objet de haut niveau : on modifie la fiche, l’opérateur exécute.',
{code:sh('$ kubectl patch base shop --type=merge -p \'{"spec":{"instances":5}}\'\n[default/shop] écart : 3 instances au lieu de 5, corrigé\n$ kubectl get bases\nshop   5     …')},
{table:[['Opérateur','Ce qu’il gère'],['CloudNativePG','des clusters PostgreSQL : réplication, bascule automatique, sauvegardes'],['Strimzi','Apache Kafka sur Kubernetes'],['cert-manager','l’émission et le renouvellement des certificats TLS (Let’s Encrypt, PKI interne)'],['Prometheus Operator','Prometheus, Alertmanager et leurs cibles, décrits par des ressources personnalisées']]},
'La documentation de Kubernetes cite d’autres cadres pour écrire un opérateur : kubebuilder et Operator Framework (Go), Java Operator SDK, kube-rs (Rust), KubeOps (.NET), Kopf (Python).']},
{s:5,h:'Avant d’en adopter un',b:[
'Un opérateur a souvent des droits étendus (créer des pods, lire des Secrets) et devient une pièce critique : s’il s’arrête, plus rien ne corrige les écarts ; s’il a un bogue, il le reproduit partout.',
{table:[['Question','Pourquoi'],['le projet est-il actif et maintenu ?','il devra suivre les versions de Kubernetes ({@administrer})'],['quelles permissions demande-t-il ?','un ClusterRole très large est un risque ({@rbac})'],['comment le mettre à jour, lui et ses CRD ?','les CRD ont leurs propres versions ; une mise à jour peut demander une migration'],['que se passe-t-il s’il est arrêté ?','les ressources déjà créées continuent de tourner, mais plus rien ne les répare'],['ses sauvegardes ont-elles été restaurées ?','comme toute sauvegarde ({@administrer})']]}]}],
recap:['Une CRD ajoute un type d’objet à l’API, avec un schéma (vérifié : défauts, bornes, types).','Seule, elle ne fait rien : l’objet est enregistré, aucun pod n’est créé.','Un opérateur est un contrôleur qui réconcilie ces objets (vérifié avec Kopf : création, écart corrigé, recréation).','Les ownerReferences font disparaître ce que l’opérateur a créé quand on supprime l’objet.','CloudNativePG, Strimzi, cert-manager, Prometheus Operator : à choisir sur la maturité, les droits et la mise à jour.']});

PLUS('operateurs',{
analogy:[2,'La CRD, c’est un nouveau formulaire dans l’administration : « demande de base de données ». L’opérateur, c’est le service qui traite ces formulaires, et qui repasse régulièrement vérifier que ce qui a été livré correspond toujours à la demande.'],
cas:{h:'Des Bases créées, mais aucun pod',b:[
'Une équipe applique ses objets Base sans erreur, mais aucun pod n’apparaît, et la colonne PRÊTES reste vide.',
{steps:['kubectl get crd : la CRD est bien là ; l’API accepte donc les objets.','kubectl get pods -n operateurs : le pod de l’opérateur est en CrashLoopBackOff. kubectl logs --previous : 403 Forbidden sur statefulsets.','Son ClusterRole avait été réduit trop fort : on lui rend le droit de créer des StatefulSets, et il rattrape tout son retard au démarrage.']}]},
myths:[['« Installer une CRD installe la fonctionnalité. »','Elle ajoute un type d’objet ; sans contrôleur, rien ne se passe (vérifié).'],
['« Un opérateur agit une fois, à la création. »','Il réconcilie en continu : il corrige un écart ou recrée ce qui a été supprimé (vérifié).'],
['« Si l’opérateur s’arrête, la base s’arrête. »','Les ressources déjà créées continuent ; seule la réparation automatique s’arrête.']]});

ANIM('operateurs',3,{t:'L’opérateur corrige l’écart',h:220,
els:[['b','cr',10,80,150,60,'Base shop|instances: 3','dat'],['b','op',220,80,120,60,'opérateur','ctl'],['p','p0',420,40,'base-0'],['p','p1',420,110,'base-1'],['p','p2',420,180,'base-2'],['t','m',260,190,'']],
frames:[
['La Base demande 3 instances ; elles tournent.',{p0:{c:'ok'},p1:{c:'ok'},p2:{c:'ok'}}],
['Quelqu’un réduit le StatefulSet à 1.',{p1:{o:0},p2:{o:0},m:{l:'kubectl scale --replicas=1',c:'bad'}}],
['À sa vérification suivante, l’opérateur voit l’écart.',{op:{c:'acc'},m:{l:'écart : 1 instances au lieu de 3',c:'acc'}}],
['Il remet 3 instances.',{p1:{o:1,c:'ok'},p2:{o:1,c:'ok'},m:{l:'corrigé',c:'ok'}}]]});
