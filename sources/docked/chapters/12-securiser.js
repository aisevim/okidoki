/* Chapitre 12 · Sécuriser — cours détaillé de rbac, network-policy, pod-securite, chaine-confiance
   Sources : kubernetes.io (sources Markdown du site : Authenticating, RBAC, Service Accounts, kube-apiserver flags,
   Network Policies, Pod Security Standards, Pod Security Admission, Seccomp, Validating Admission Policy) ; K3s
   (Network Policy Controller) ; Sigstore (overview, signing, verifying) ; Kyverno 1.20 ; Syft ; Trivy.
   Tests réels : k3s v1.37.2 (contrôleur NetworkPolicy intégré de k3s). Cosign, Syft et Kyverno non testés. */

X('rbac',{
learn:['Dire comment Kubernetes reconnaît une personne ou un programme','Écrire un Role et un RoleBinding','Vérifier des droits avec kubectl auth can-i','Appliquer le moindre privilège aux comptes de service'],
pre:['objets-kubectl','plan-de-controle'],
refs:[['Kubernetes : Using RBAC Authorization','https://kubernetes.io/docs/reference/access-authn-authz/rbac/'],['Kubernetes : Authenticating','https://kubernetes.io/docs/reference/access-authn-authz/authentication/'],['Kubernetes : Managing Service Accounts','https://kubernetes.io/docs/reference/access-authn-authz/service-accounts-admin/'],['Kubernetes : Configure Service Accounts for Pods','https://kubernetes.io/docs/tasks/configure-pod-container/configure-service-account/'],['Kubernetes : kube-apiserver','https://kubernetes.io/docs/reference/command-line-tools-reference/kube-apiserver/']],
read:[
{s:0,h:'Des espaces séparés',b:[
'Un namespace Kubernetes range les objets par équipe, projet ou environnement ({@namespaces-k8s}). Un nom doit seulement être unique dans son namespace, et les droits comme les quotas s’appliquent namespace par namespace ({@requests-limits}).',
{code:sh('$ kubectl get namespaces\n$ kubectl get pods -n equipe-a')},
{warn:'Un namespace n’isole pas le réseau : sans NetworkPolicy, les pods de deux namespaces se parlent librement (vérifié dans la leçon {@network-policy}).'},
{note:'Ces namespaces Kubernetes ne sont pas les namespaces du noyau Linux vus au chapitre Fondamentaux : ce sont de simples dossiers logiques dans l’API.'}]},
{s:1,h:'Qui parle à l’API ?',b:[
'Chaque requête vers l’API est d’abord authentifiée (qui es-tu ?), puis autorisée (as-tu le droit ?). Deux sortes de comptes :',
{table:[['Compte','Géré par','Exemples'],['utilisateur (personne)','l’extérieur : Kubernetes ne stocke aucun objet « utilisateur »','certificat client, annuaire d’entreprise via OIDC'],['ServiceAccount (programme)','Kubernetes, un objet par namespace','le compte default de chaque namespace, un compte dédié à une application']]},
'Un pod reçoit par défaut le jeton du ServiceAccount default de son namespace, monté sous forme de fichier. Essai réel :',
{code:sh('$ kubectl -n equipe-a exec sa1 -- ls /var/run/secrets/kubernetes.io/serviceaccount/\nca.crt\nnamespace\ntoken\n# contenu du jeton (JWT), décodé\nsub:   system:serviceaccount:equipe-a:default\npod:   sa1\ndurée: 31536000 s')},
'Le pod demande un jeton d’une heure (expirationSeconds: 3607) ; l’API server le porte à un an, car l’option --service-account-extend-token-expiration est activée par défaut, pour la transition depuis les anciens jetons. Le jeton reste lié au pod : il est invalidé quand le pod est supprimé.']},
{s:2,h:'Role : ce qui est permis',b:[
'Un Role liste des permissions : des verbes sur des ressources, dans un namespace.',
{code:ym('apiVersion: rbac.authorization.k8s.io/v1\nkind: Role\nmetadata:\n  name: lecture-pods\n  namespace: equipe-a\nrules:\n- apiGroups: [""]            # "" = le groupe de base (pods, services, secrets…)\n  resources: [pods, pods/log]\n  verbs: [get, list, watch]')},
{table:[['Verbe','Requête'],['get, list, watch','lire un objet, une liste, suivre les changements'],['create, update, patch','créer, remplacer, modifier'],['delete, deletecollection','supprimer un objet, une collection']]},
'Tout est interdit par défaut. Les permissions RBAC ne font qu’ajouter : il n’existe pas de règle de refus.']},
{s:3,h:'RoleBinding : à qui',b:[
'Un RoleBinding attribue un Role à des utilisateurs, des groupes ou des ServiceAccounts, dans un namespace.',
{code:ym('apiVersion: rbac.authorization.k8s.io/v1\nkind: RoleBinding\nmetadata:\n  name: alice-lecture\n  namespace: equipe-a\nsubjects:\n- {kind: User, name: alice, apiGroup: rbac.authorization.k8s.io}\nroleRef: {kind: Role, name: lecture-pods, apiGroup: rbac.authorization.k8s.io}')},
{table:[['Objet','Portée'],['Role + RoleBinding','un namespace'],['ClusterRole + ClusterRoleBinding','tout le cluster, et les ressources sans namespace (nœuds, PersistentVolumes…)'],['ClusterRole + RoleBinding','un rôle défini une fois, accordé dans un seul namespace']]}]},
{s:4,h:'Accès refusé',b:[
'kubectl auth can-i interroge l’API sans rien exécuter ; --as permet de se mettre à la place d’un autre compte (si on en a le droit). Essai réel :',
{code:sh('$ kubectl auth can-i list pods -n equipe-a --as alice\nyes\n$ kubectl auth can-i list pods -n equipe-b --as alice\nno\n$ kubectl auth can-i delete pods -n equipe-a --as alice\nno\n$ kubectl auth can-i get secrets -n equipe-a --as alice\nno\n$ kubectl get pods -n equipe-b --as alice\nError from server (Forbidden): pods is forbidden: User "alice" cannot list resource "pods" in API group "" in the namespace "equipe-b"')},
{code:sh('$ kubectl auth can-i --list -n equipe-a --as alice     # extrait\nResources   Verbs\npods/log    [get list watch]\npods        [get list watch]')},
'Le compte default d’un namespace n’a, de lui-même, aucun droit sur les pods : kubectl auth can-i list pods -n equipe-a --as system:serviceaccount:equipe-a:default répond no.']},
{s:5,h:'Moindre privilège',b:[
{table:[['Règle','Pourquoi'],['éviter cluster-admin et les ClusterRoleBindings larges','un compte compromis aurait tous les droits'],['un ServiceAccount par application qui parle à l’API','ses droits restent limités à ce dont elle a besoin'],['automountServiceAccountToken: false pour les autres','pas de jeton à voler dans le pod (vérifié : le dossier serviceaccount n’existe plus)'],['surveiller les droits sur secrets, pods/exec, et la création de pods','lire un Secret, ouvrir un shell ou lancer un pod qui monte un Secret donnent accès aux mots de passe']]},
{code:ym('apiVersion: v1\nkind: ServiceAccount\nmetadata: {name: api, namespace: equipe-a}\nautomountServiceAccountToken: false     # ou dans spec du pod')}]}],
recap:['Namespace : un espace logique où s’appliquent droits et quotas ; il n’isole pas le réseau.','Utilisateurs gérés à l’extérieur (certificat, OIDC) ; ServiceAccounts gérés par Kubernetes, jeton monté dans les pods.','Role : des verbes sur des ressources ; RoleBinding : à qui ; Cluster* : tout le cluster ; jamais de règle de refus.','Vérifié : alice lit les pods d’equipe-a, et reçoit 403 Forbidden dans equipe-b.','Moindre privilège : pas de cluster-admin, un ServiceAccount par application, pas de jeton monté si inutile.']});

PLUS('rbac',{
analogy:[3,'Le Role, c’est la liste des pièces qu’ouvre un badge ; le RoleBinding, c’est le badge remis à quelqu’un ; le namespace, c’est le bâtiment. Il n’y a pas de badge « interdit » : une porte non listée reste fermée.'],
cas:{h:'Une CI qui peut tout faire',b:[
'L’outil de CI déploie avec un ServiceAccount lié à cluster-admin, « pour que ça marche ». Un jeton de CI fuit dans les logs d’un job.',
{steps:['kubectl auth can-i --list --as system:serviceaccount:ci:deployer : tous les verbes, sur toutes les ressources, partout.','Le jeton permet donc de lire tous les Secrets du cluster.','On remplace par un Role par namespace cible (deployments, services, configmaps), on supprime le ClusterRoleBinding, et on renouvelle tous les Secrets exposés.']}]},
myths:[['« Kubernetes a une base d’utilisateurs. »','Les personnes sont authentifiées de l’extérieur ; seuls les ServiceAccounts sont des objets.'],
['« On peut écrire une règle RBAC pour interdire. »','RBAC ne fait qu’ajouter des droits ; ce qui n’est pas accordé est refusé.'],
['« Un namespace isole les pods. »','Il sépare les droits et les noms, pas le réseau.']]});

ANIM('rbac',4,{t:'can-i, namespace par namespace',h:220,
els:[['b','al',10,90,110,50,'alice','acc'],['b','na',220,20,280,80,'equipe-a|Role lecture-pods','ok'],['b','nb',220,130,280,80,'equipe-b|aucun RoleBinding','dim'],['a','a1',120,110,220,60],['a','a2',120,120,220,170],['t','r',360,110,'']],
frames:[
['alice veut lister des pods.',{a1:{o:0},a2:{o:0}}],
['Dans equipe-a, le RoleBinding lui accorde lecture-pods : yes.',{a1:{o:1,c:'ok'},na:{c:'ok'}}],
['Dans equipe-b, rien ne lui est accordé : 403 Forbidden.',{a2:{o:1,c:'bad'},nb:{c:'bad'}}],
['delete pods dans equipe-a ? Pas dans le Role : no.',{na:{l:'equipe-a|delete : no',c:'bad'}}]]});

X('network-policy',{
learn:['Constater que le réseau d’un cluster est ouvert par défaut','Écrire une NetworkPolicy qui autorise un seul client','Mettre en place un refus par défaut sans casser le DNS','Vérifier que le plugin réseau applique bien les règles'],
pre:['reseau-pods','services'],
refs:[['Kubernetes : Network Policies','https://kubernetes.io/docs/concepts/services-networking/network-policies/'],['K3s : Network Policy Controller','https://docs.k3s.io/networking/networking-services'],['Flannel','https://github.com/flannel-io/flannel'],['Calico : network policy','https://docs.tigera.io/calico/latest/network-policy/'],['Cilium : network policy','https://docs.cilium.io/en/stable/security/policy/']],
read:[
{s:0,h:'Tout le monde parle à tout le monde',b:[
'Par défaut, un pod n’est isolé ni en entrée ni en sortie : toutes les connexions sont permises, quel que soit le namespace ({@reseau-pods}). Essai réel : un faux postgres (un serveur web qui répond « hello from postgres ») dans le namespace shop, et trois clients.',
{code:sh('$ … api    (shop)    → wget http://postgres.shop.svc.cluster.local\nhello from postgres\n$ … autre  (shop)    → wget …\nhello from postgres\n$ … intrus (default) → wget …\nhello from postgres')},
'N’importe quel pod du cluster, y compris un pod compromis d’une autre équipe, peut joindre la base.']},
{s:1,h:'Le principe',b:[
'Une NetworkPolicy sélectionne des pods par leurs labels, et décrit le trafic autorisé pour eux :',
{table:[['Champ','Sens'],['podSelector','les pods visés par la politique ; {} = tous les pods du namespace'],['policyTypes','Ingress (entrée), Egress (sortie), ou les deux'],['ingress.from / egress.to','qui a le droit : podSelector, namespaceSelector, ipBlock'],['ports','sur quels ports et protocoles']]},
'Dès qu’une politique vise un pod dans un sens, ce pod devient isolé dans ce sens : seul ce qu’autorise au moins une politique passe. Les politiques s’additionnent ; aucune ne peut en annuler une autre.']},
{s:2,h:'Autoriser api vers postgres',b:[
{code:ym('apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: postgres-depuis-api, namespace: shop}\nspec:\n  podSelector: {matchLabels: {app: postgres}}\n  policyTypes: [Ingress]\n  ingress:\n  - from:\n    - podSelector: {matchLabels: {app: api}}     # du même namespace\n    ports:\n    - {port: 80, protocol: TCP}')},
{code:sh('$ … api    → hello from postgres\n$ … autre  → wget: can\'t connect to remote host (10.43.3.78): Connection refused\n$ … intrus → wget: can\'t connect to remote host (10.43.3.78): Connection refused')},
'Sur ce cluster, le contrôleur de k3s rejette la connexion (Connection refused) ; d’autres plugins la laissent sans réponse jusqu’à expiration du délai. Dans les deux cas, le trafic ne passe pas.',
{note:'Un podSelector seul dans from ne vise que le namespace de la politique. Pour autoriser un autre namespace, on ajoute un namespaceSelector, par exemple sur le label kubernetes.io/metadata.name que Kubernetes pose sur chaque namespace.'}]},
{s:3,h:'Refus par défaut',b:[
'Bonne pratique : tout refuser dans le namespace, puis ouvrir seulement le nécessaire.',
{code:ym('apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: tout-refuser, namespace: shop}\nspec:\n  podSelector: {}\n  policyTypes: [Ingress, Egress]')},
{code:sh('$ … api → wget http://postgres.shop.svc.cluster.local\nwget: bad address \'postgres.shop.svc.cluster.local\'     # le DNS ne répond plus')},
'Bloquer la sortie bloque aussi les requêtes vers CoreDNS : plus aucun nom ne se résout ({@dns-bases}). Il faut autoriser explicitement le DNS :',
{code:ym('apiVersion: networking.k8s.io/v1\nkind: NetworkPolicy\nmetadata: {name: dns-et-postgres, namespace: shop}\nspec:\n  podSelector: {matchLabels: {app: api}}\n  policyTypes: [Egress]\n  egress:\n  - to:\n    - namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: kube-system}}\n      podSelector: {matchLabels: {k8s-app: kube-dns}}\n    ports: [{port: 53, protocol: UDP}, {port: 53, protocol: TCP}]\n  - to:\n    - podSelector: {matchLabels: {app: postgres}}\n    ports: [{port: 80, protocol: TCP}]')},
{code:sh('$ … api → wget http://postgres.shop.svc.cluster.local\nhello from postgres')},
'Les trois politiques s’ajoutent : tout est refusé, sauf api → DNS, api → postgres en sortie, et api → postgres en entrée.']},
{s:4,h:'Il faut un plugin compatible',b:[
'Les NetworkPolicies sont appliquées par le plugin réseau, pas par l’API. La documentation est claire : créer une NetworkPolicy sans contrôleur qui l’applique n’a aucun effet. L’API l’accepte quand même, sans erreur.',
{table:[['Plugin','NetworkPolicy'],['k3s (cluster de test)','oui : un contrôleur intégré, fondé sur kube-router, en plus de Flannel'],['Flannel','pas par lui-même : il faut lui adjoindre un contrôleur (option de son chart Helm, ou Calico par exemple)'],['Calico','oui, plus ses propres NetworkPolicy et GlobalNetworkPolicy'],['Cilium','oui, plus CiliumNetworkPolicy, avec des règles de niveau 7 (HTTP, DNS)']]},
{warn:'Testez toujours une politique après l’avoir écrite, comme ci-dessus, avec un pod autorisé et un pod qui ne l’est pas. Une politique acceptée n’est pas forcément appliquée.'}]}],
recap:['Par défaut, tout pod peut joindre tout pod, même d’un autre namespace (vérifié).','Une NetworkPolicy isole les pods qu’elle vise, dans les sens de policyTypes ; les politiques s’additionnent.','Vérifié : seul app=api atteint postgres, les autres reçoivent Connection refused.','Refus par défaut : penser au DNS en sortie (vérifié : bad address, puis réparé).','Appliquées par le plugin réseau : sans lui, aucune erreur et aucun effet ; toujours tester.']});

PLUS('network-policy',{
analogy:[1,'Une NetworkPolicy, c’est la liste des invités à l’entrée d’une salle : dès qu’il y a une liste, ceux qui n’y sont pas restent dehors. Plusieurs listes se cumulent, aucune n’en raye une autre.'],
cas:{h:'Plus rien ne marche après un refus par défaut',b:[
'Après avoir posé une politique tout-refuser dans le namespace, toutes les applications affichent des erreurs « unknown host ».',
{steps:['La politique bloque aussi l’Egress : les requêtes DNS vers CoreDNS ne partent plus.','kubectl exec … nslookup échoue, alors qu’un appel direct par IP vers un service autorisé fonctionne.','On ajoute une politique qui autorise l’Egress UDP et TCP 53 vers les pods k8s-app=kube-dns de kube-system, puis les flux applicatifs un par un.']}]},
myths:[['« Une NetworkPolicy acceptée est appliquée. »','Seulement si le plugin réseau le fait ; sinon elle est ignorée en silence.'],
['« Les namespaces isolent le réseau. »','Sans politique, un pod de default joint un pod de shop (vérifié).'],
['« On peut écrire une règle qui interdit un seul pod. »','Les politiques autorisent ; l’interdiction vient de l’isolement des pods visés.']]});

ANIM('network-policy',2,{t:'Seul api passe',h:220,
els:[['p','db',420,110,'postgres'],['p','api',80,40,'api'],['p','au',80,110,'autre'],['p','in',80,180,'intrus'],['a','a1',100,40,400,110],['a','a2',100,110,400,110],['a','a3',100,180,400,110],['t','r',260,205,'']],
frames:[
['Sans politique : les trois clients joignent postgres.',{a1:{c:'ok'},a2:{c:'ok'},a3:{c:'ok'}}],
['La politique vise postgres : il devient isolé en entrée.',{db:{c:'acc'},a1:{o:0},a2:{o:0},a3:{o:0}}],
['Seuls les pods app=api sont autorisés, sur le port 80.',{a1:{o:1,c:'ok'},api:{c:'ok'}}],
['autre et intrus : Connection refused.',{a2:{o:1,c:'bad'},a3:{o:1,c:'bad'},au:{c:'bad'},in:{c:'bad'},r:{l:'Connection refused',c:'bad'}}]]});

X('pod-securite',{
learn:['Lire et écrire un securityContext durci','Vérifier dans le conteneur ce que ces réglages changent','Choisir entre les niveaux privileged, baseline et restricted','Appliquer un niveau à un namespace avec Pod Security Admission'],
pre:['cgroups','conteneur-ou-vm'],
refs:[['Kubernetes : Pod Security Standards','https://kubernetes.io/docs/concepts/security/pod-security-standards/'],['Kubernetes : Pod Security Admission','https://kubernetes.io/docs/concepts/security/pod-security-admission/'],['Kubernetes : Restrict a Container’s Syscalls with seccomp','https://kubernetes.io/docs/tutorials/security/seccomp/'],['Kubernetes : Configure a Security Context','https://kubernetes.io/docs/tasks/configure-pod-container/security-context/']],
read:[
{s:0,h:'Un conteneur trop puissant',b:[
'Un conteneur partage le noyau de son nœud ({@conteneur-ou-vm}). S’il tourne en root, en mode privilégié ou avec un accès aux dossiers de l’hôte, une faille dans l’application devient un tremplin vers le nœud entier.',
'État réel d’un pod lancé sans aucun réglage :',
{code:sh('$ kubectl exec intrus -- sh -c \'id; grep -E "^CapEff|Seccomp:" /proc/1/status\'\nuid=0 gid=0 groups=0        # root\nCapEff:  00000000a80425fb   # les capabilities par défaut du runtime\nSeccomp: 0                  # aucun filtre d’appels système')},
'Sans réglage, Kubernetes n’applique pas de profil seccomp : le défaut est Unconfined, sauf si le kubelet est configuré avec seccompDefault (stable depuis 1.27).']},
{s:1,h:'securityContext',b:[
{code:ym('spec:\n  securityContext:                 # pour tout le pod\n    runAsNonRoot: true\n    runAsUser: 1000\n    seccompProfile: {type: RuntimeDefault}\n  containers:\n  - name: c\n    securityContext:               # pour ce conteneur\n      allowPrivilegeEscalation: false\n      readOnlyRootFilesystem: true\n      capabilities: {drop: [ALL]}')},
'Le même conteneur, avec ces réglages (essai réel) :',
{code:sh('$ kubectl -n secu exec durci -- sh -c \'id; touch /x; grep -E "^Cap(Eff|Bnd)|NoNewPrivs|Seccomp:" /proc/1/status\'\nuid=1000 gid=0 groups=0\ntouch: /x: Read-only file system\nCapEff:     0000000000000000\nCapBnd:     0000000000000000\nNoNewPrivs: 1\nSeccomp:    2')},
{table:[['Réglage','Effet vérifié'],['runAsUser: 1000, runAsNonRoot','uid=1000 ; sans runAsUser, une image qui tourne en root est refusée au démarrage'],['readOnlyRootFilesystem','écriture impossible hors des volumes'],['capabilities drop ALL','CapEff et CapBnd à 0'],['allowPrivilegeEscalation: false','NoNewPrivs à 1 : pas de gain de droits par un programme setuid'],['seccompProfile RuntimeDefault','Seccomp 2 : filtre du runtime actif']]},
{code:sh('$ kubectl -n secu describe pod nonroot-sans-uid\nError: container has runAsNonRoot and image will run as root')}]},
{s:2,h:'Trois niveaux',b:[
'Les Pod Security Standards définissent trois niveaux :',
{table:[['Niveau','Définition'],['privileged','aucune restriction ; permet les escalades de privilèges connues'],['baseline','restreint au minimum : bloque les escalades connues (privileged, hostPath, hostNetwork…) et accepte un pod sans réglage'],['restricted','durci selon les bonnes pratiques : non-root, pas d’escalade, capabilities retirées, seccomp']]},
'baseline convient à la plupart des applications sans effort ; restricted demande d’adapter les images (utilisateur non root, écriture seulement dans des volumes).']},
{s:3,h:'Pod Security Admission',b:[
'Le contrôleur d’admission intégré (stable depuis 1.25) applique ces niveaux par namespace, au moyen de labels. Trois modes :',
{table:[['Mode','Effet en cas de violation'],['enforce','le pod est refusé'],['audit','une annotation est ajoutée au journal d’audit, le pod est accepté'],['warn','un avertissement est renvoyé à l’utilisateur, le pod est accepté']]},
{code:sh('$ kubectl label namespace secu pod-security.kubernetes.io/enforce=restricted\n$ kubectl -n secu run root --image=base:1.0 -- sleep 3600\nError from server (Forbidden): pods "root" is forbidden: violates PodSecurity "restricted:latest": allowPrivilegeEscalation != false (…), unrestricted capabilities (…), runAsNonRoot != true (…), seccompProfile (…)\n\n$ kubectl label namespace equipe-b pod-security.kubernetes.io/warn=baseline\n$ kubectl -n equipe-b run priv --image=base:1.0 --privileged -- sleep 3600\nWarning: would violate PodSecurity "baseline:latest": privileged (container "priv" must not set securityContext.privileged=true)\npod/priv created')},
'Avant d’activer enforce, un essai à blanc côté serveur liste les pods existants qui ne passeraient pas :',
{code:sh('$ kubectl label --dry-run=server --overwrite ns equipe-a pod-security.kubernetes.io/enforce=restricted\nWarning: existing pods in namespace "equipe-a" violate the new PodSecurity enforce level "restricted:latest"\nWarning: sa1 (and 1 other pod): allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile')},
'Les pods déjà créés ne sont pas arrêtés : le contrôle se fait à la création. enforce ne s’applique qu’aux pods, pas aux Deployments ; warn et audit s’appliquent aussi aux Deployments. Essai réel dans le namespace restricted :',
{code:sh('$ kubectl -n secu create deployment rootdep --image=base:1.0 -- sleep 3600\nWarning: would violate PodSecurity "restricted:latest": allowPrivilegeEscalation != false (…)\ndeployment.apps/rootdep created\n$ kubectl -n secu get deploy rootdep\nrootdep   0/1   0     0     6s\n$ kubectl -n secu describe rs -l app=rootdep\n  ReplicaFailure   True    FailedCreate')}]},
{s:4,h:'Les autres couches',b:[
{table:[['Couche','Outil','Leçon'],['droits sur l’API','RBAC','{@rbac}'],['réseau','NetworkPolicy','{@network-policy}'],['images','scan, SBOM, signature, admission','{@chaine-confiance}'],['règles plus fines','ValidatingAdmissionPolicy, Kyverno, Gatekeeper','{@chaine-confiance}'],['Secrets','chiffrement d’etcd, coffre externe','{@config-secrets}'],['cluster','journal d’audit, mises à jour régulières','{@administrer}']]},
'Aucune couche ne suffit seule : chacune réduit ce qu’un attaquant peut faire après avoir franchi la précédente.']}],
recap:['Sans réglage : root, capabilities par défaut, seccomp Unconfined (vérifié).','securityContext : non-root, pas d’escalade, lecture seule, capabilities retirées, seccomp RuntimeDefault (effets vérifiés dans /proc).','Trois niveaux : privileged, baseline, restricted.','Pod Security Admission, par labels de namespace : enforce refuse, audit note, warn avertit (vérifié).','Essai à blanc avant enforce ; et des couches en plus : RBAC, NetworkPolicy, images, Secrets, audit.']});

PLUS('pod-securite',{
analogy:[1,'Le securityContext, c’est donner à un intérimaire un badge qui n’ouvre que son bureau, sans clé du local technique. S’il se fait voler son badge, le voleur n’ira pas loin.'],
cas:{h:'Un namespace passé en restricted, et plus aucun déploiement',b:[
'Après le label enforce=restricted sur le namespace d’une équipe, ses mises à jour ne créent plus aucun pod ; les anciens pods tournent toujours.',
{steps:['kubectl get deploy : READY reste à l’ancienne valeur. kubectl describe rs du nouveau ReplicaSet : FailedCreate, violates PodSecurity "restricted:latest".','Les images tournent en root et écrivent dans /app/tmp.','On passe le namespace en enforce=baseline et warn=restricted, le temps d’adapter les images (USER non root, volume emptyDir pour /app/tmp), puis on remet enforce=restricted.']}]},
myths:[['« Un conteneur, c’est isolé comme une VM. »','Il partage le noyau du nœud ; un conteneur en root et privilégié est dangereux.'],
['« Kubernetes applique seccomp par défaut. »','Le défaut est Unconfined (vérifié), sauf avec seccompDefault sur le kubelet.'],
['« enforce arrête les pods non conformes. »','Il refuse les nouveaux pods ; les pods existants continuent de tourner.']]});

ANIM('pod-securite',3,{t:'enforce, audit, warn',h:220,
els:[['p','pod',60,110,'pod root'],['b','adm',190,80,150,60,'Pod Security|restricted','ctl'],['b','api',400,80,110,60,'créé ?','dim'],['a','a1',80,110,190,110],['a','a2',340,110,400,110],['t','m',260,190,'']],
frames:[
['Un pod sans réglage de sécurité arrive dans un namespace restricted.',{a2:{o:0}}],
['enforce : refusé, avec la liste des réglages manquants.',{adm:{c:'bad'},api:{l:'Forbidden',c:'bad'},m:{l:'violates PodSecurity "restricted:latest"',c:'bad'}}],
['warn : accepté, avec un avertissement.',{adm:{c:'res'},a2:{o:1,c:'res'},api:{l:'créé + Warning',c:'res'},m:{l:'Warning: would violate PodSecurity',c:'res'}}],
['audit : accepté, noté dans le journal d’audit.',{api:{l:'créé',c:'ok'},m:{l:'annotation d’audit',c:'acc'}}]]});

X('chaine-confiance',{
learn:['Dire pourquoi un tag ne garantit pas l’origine d’une image','Expliquer la signature sans clé de Sigstore','Utiliser un SBOM pour savoir si une faille vous concerne','Refuser des pods à l’admission avec une ValidatingAdmissionPolicy'],
pre:['registres','pod-securite'],
refs:[['Sigstore : Overview','https://docs.sigstore.dev/about/overview/'],['Sigstore : Signing containers','https://docs.sigstore.dev/cosign/signing/signing_with_containers/'],['Sigstore : Verifying','https://docs.sigstore.dev/cosign/verifying/verify/'],['Syft','https://github.com/anchore/syft'],['Trivy','https://github.com/aquasecurity/trivy'],['Kubernetes : Validating Admission Policy','https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/'],['Kyverno : ImageValidatingPolicy','https://kyverno.io/docs/policy-types/image-validating-policy/'],['Sigstore : policy-controller','https://docs.sigstore.dev/policy-controller/overview/'],['Grype','https://github.com/anchore/grype']],
read:[
{s:0,h:'D’où vient cette image ?',b:[
'Un tag peut être déplacé vers une autre image ({@registres}) ; un registre peut être compromis ; un développeur peut lancer une image trouvée sur Internet. Sans contrôle, le cluster exécute ce qu’on lui donne.',
'Trois questions, trois outils :',
{table:[['Question','Réponse'],['cette image vient-elle bien de notre CI ?','une signature, vérifiable'],['que contient-elle, et une faille la concerne-t-elle ?','un SBOM et un scan'],['comment refuser les autres ?','un contrôle d’admission dans le cluster']]},
{note:'Cosign, Syft, Trivy et Kyverno n’ont pas été testés : leur téléchargement depuis cette machine de test n’a pas été autorisé. Les commandes viennent de leur documentation. La ValidatingAdmissionPolicy, intégrée à Kubernetes, est testée à l’étape 4.'}]},
{s:1,h:'Signer l’image',b:[
'Sigstore est un ensemble d’outils pour signer sans gérer de clé à long terme :',
{table:[['Composant','Rôle'],['Cosign','le client qui signe et vérifie les images'],['Fulcio','l’autorité de certification : contre une identité OpenID Connect (le compte de la CI), elle délivre un certificat de courte durée lié à une clé jetable'],['Rekor','le journal de transparence : un registre public, en ajout seul, de chaque signature']]},
{code:sh('# dans la CI, après le push : signer par digest\n$ cosign sign registry.example.com/shop/api@sha256:9b2e…41c7\n\n# vérifier : qui a signé, et quel fournisseur d’identité l’a attesté\n$ cosign verify registry.example.com/shop/api@sha256:9b2e…41c7 \\\n    --certificate-identity=… \\\n    --certificate-oidc-issuer=https://token.actions.githubusercontent.com')},
'La signature est attachée à l’image dans le registre (spécification OCI 1.1 des referrers). Elle porte sur le digest, pas sur le tag : déplacer le tag vers une autre image ne la rend pas « signée ».']},
{s:2,h:'Décrire le contenu : le SBOM',b:[
'Un SBOM (Software Bill of Materials) est l’inventaire de tous les composants d’une image et de leurs versions, aux formats SPDX ou CycloneDX. Quand une faille est publiée, on sait aussitôt quelles images contiennent la bibliothèque touchée, sans les reconstruire.',
{code:sh('$ syft registry.example.com/shop/api:1.4.0 -o spdx-json > sbom.json   # inventaire\n$ grype sbom:sbom.json                                                  # comparer aux failles connues\n$ trivy image registry.example.com/shop/api:1.4.0                      # tout-en-un')},
{table:[['Outil','Rôle'],['Syft','produit le SBOM d’une image ou d’un dossier (SPDX, CycloneDX…)'],['Grype','compare un SBOM ou une image aux bases de failles'],['Trivy','analyse images, dossiers, dépôts et clusters : failles, mauvaises configurations, secrets, SBOM']]}]},
{s:3,h:'Vérifier à l’entrée du cluster',b:[
'Un contrôle d’admission examine chaque objet avant qu’il soit enregistré. La ValidatingAdmissionPolicy, stable depuis Kubernetes 1.30, écrit ces règles en CEL, sans composant à installer. Essai réel : n’accepter dans le namespace shop que des images de registry.example.com.',
{code:ym('apiVersion: admissionregistration.k8s.io/v1\nkind: ValidatingAdmissionPolicy\nmetadata: {name: registre-autorise}\nspec:\n  failurePolicy: Fail\n  matchConstraints:\n    resourceRules:\n    - apiGroups: [""]\n      apiVersions: [v1]\n      operations: [CREATE, UPDATE]\n      resources: [pods]\n  validations:\n  - expression: "object.spec.containers.all(c, c.image.startsWith(\'registry.example.com/\'))"\n    message: "Seules les images de registry.example.com sont autorisées"\n---\napiVersion: admissionregistration.k8s.io/v1\nkind: ValidatingAdmissionPolicyBinding\nmetadata: {name: registre-autorise}\nspec:\n  policyName: registre-autorise\n  validationActions: [Deny]\n  matchResources:\n    namespaceSelector: {matchLabels: {kubernetes.io/metadata.name: shop}}')},
'La politique dit quoi vérifier ; le binding dit où, et quoi faire en cas d’échec (Deny, Warn ou Audit).',
{warn:'La ValidatingAdmissionPolicy ne sait pas vérifier une signature : elle ne lit que l’objet envoyé. Pour exiger une signature Cosign valide, il faut un outil comme Kyverno (ImageValidatingPolicy, stable dans Kyverno 1.20) ou le policy-controller de Sigstore, un contrôleur d’admission qui vérifie les signatures et attestations Cosign.'}]},
{s:4,h:'Image refusée',b:[
{code:sh('$ kubectl -n shop run test --image=web:1.0\nThe pods "test" is invalid: : ValidatingAdmissionPolicy \'registre-autorise\' with binding \'registre-autorise\' denied request: Seules les images de registry.example.com sont autorisées\n\n$ kubectl -n shop run test2 --image=registry.example.com/shop/api:1.4.0 --dry-run=server\npod/test2 created (server dry run)\n$ kubectl run hors-shop --image=web:1.0 --dry-run=server      # autre namespace\npod/hors-shop created (server dry run)')},
'Le pod refusé n’est jamais enregistré, donc jamais lancé. Pour déployer une telle règle sans risque, on commence par validationActions: [Warn] :',
{code:sh('$ kubectl -n shop run test3 --image=web:1.0 --dry-run=server\nWarning: Validation failed for ValidatingAdmissionPolicy \'registre-autorise\' with binding \'registre-autorise\': Seules les images de registry.example.com sont autorisées\npod/test3 created (server dry run)')},
{note:'Cette règle ne regarde que spec.containers : une règle complète vérifie aussi initContainers et ephemeralContainers.'}]}],
recap:['Un tag ne prouve rien : on signe le digest, on décrit le contenu, on contrôle à l’entrée.','Sigstore : Cosign signe avec une identité OIDC, Fulcio délivre un certificat court, Rekor journalise.','SBOM (SPDX, CycloneDX) avec Syft ; failles avec Grype ou Trivy.','ValidatingAdmissionPolicy (CEL, stable 1.30) : vérifié, image hors registre refusée, Warn pour roder.','Vérifier une signature à l’admission demande Kyverno ou le vérificateur de Sigstore.']});

PLUS('chaine-confiance',{
analogy:[1,'La signature, c’est le sceau de cire sur une lettre : il prouve qui l’a fermée et qu’elle n’a pas été ouverte. Le SBOM, c’est la liste des ingrédients sur l’emballage ; le contrôle d’admission, le vigile qui refuse les colis sans sceau.'],
cas:{h:'Une faille publiée un vendredi soir',b:[
'Une faille critique est annoncée dans une bibliothèque de journalisation Java. La question : quelles images en production sont touchées ?',
{steps:['Sans SBOM, il faudrait télécharger et fouiller chaque image.','Avec un SBOM par image, produit par la CI et stocké avec l’image, une recherche sur le nom de la bibliothèque donne la liste en quelques minutes.','On reconstruit les images concernées, et on ajoute une règle d’admission qui refuse les versions vulnérables le temps de la migration.']}]},
myths:[['« Une image de notre registre est forcément la nôtre. »','Un tag peut être déplacé ; seule une signature sur le digest le prouve.'],
['« La ValidatingAdmissionPolicy vérifie les signatures. »','Elle ne lit que l’objet ; il faut Kyverno ou le vérificateur de Sigstore.'],
['« Un scan à la construction suffit. »','Les failles sont publiées après ; un SBOM permet de rechercher plus tard sans reconstruire.']]});

ANIM('chaine-confiance',3,{t:'Admission : registre autorisé',h:220,
els:[['b','u',10,30,170,50,'web:1.0','bad'],['b','g',10,140,170,50,'registry.example.com/…','ok'],['b','vap',240,80,150,60,'ValidatingAdmissionPolicy','ctl'],['b','api',450,80,60,60,'etcd','dat'],['a','a1',180,55,240,100],['a','a2',180,165,240,120],['a','a3',390,110,450,110],['t','m',300,200,'']],
frames:[
['Deux pods arrivent dans le namespace shop.',{a3:{o:0}}],
['La règle CEL lit l’image de chaque conteneur.',{vap:{c:'acc'}}],
['web:1.0 : refusé, jamais enregistré.',{a1:{c:'bad'},u:{c:'bad'},m:{l:'denied request',c:'bad'}}],
['registry.example.com/… : accepté.',{a3:{o:1,c:'ok'},m:{l:'pod created',c:'ok'}}]]});
