/* Chapitre 8 · Configuration et stockage — cours détaillé de config-secrets et stockage
   Sources : kubernetes.io (ConfigMaps, Secrets, Encrypting Confidential Data at Rest, Persistent Volumes, Storage Classes) ;
   external-secrets.io ; secrets-store-csi-driver.sigs.k8s.io ; sealed-secrets ; getsops.io.
   Tests réels : k3s v1.37.2, stockage local-path (rancher.io/local-path), base de données SQLite de k3s. */

X('config-secrets',{
learn:['Dire pourquoi la configuration et les mots de passe ne vont pas dans l’image','Passer une ConfigMap à un pod en variables d’environnement ou en fichiers, et prévoir ce qui se met à jour','Expliquer ce qu’un Secret protège vraiment, et ce qu’il ne protège pas','Choisir une façon de gérer les secrets hors du cluster et dans Git'],
pre:['pods'],
refs:[['Kubernetes : ConfigMaps','https://kubernetes.io/docs/concepts/configuration/configmap/'],['Kubernetes : Secrets','https://kubernetes.io/docs/concepts/configuration/secret/'],['Kubernetes : Encrypting Confidential Data at Rest','https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/'],['External Secrets Operator','https://external-secrets.io/latest/'],['Secrets Store CSI Driver','https://secrets-store-csi-driver.sigs.k8s.io/'],['Sealed Secrets','https://github.com/bitnami-labs/sealed-secrets'],['SOPS','https://getsops.io/docs/']],
read:[
{s:0,h:'La configuration dans l’image ?',b:[
'Mettre l’adresse de la base de données ou un mot de passe dans l’image oblige à reconstruire l’image pour chaque environnement (test, recette, production). Et l’image n’est pas un coffre : quiconque peut la télécharger lit ce qu’elle contient, couche par couche ({@couches}).',
'Kubernetes sépare donc deux choses : l’image, identique partout, et la configuration, fournie au démarrage du pod.',
{table:[['Objet','Pour quoi'],['ConfigMap','la configuration non sensible : niveaux de journal, adresses, fichiers de configuration'],['Secret','les données sensibles : mots de passe, jetons, certificats']]}]},
{s:1,h:'ConfigMap',b:[
'Une ConfigMap stocke des paires clé-valeur, ou des fichiers entiers, jusqu’à 1 Mio. Elle n’offre ni secret ni chiffrement : elle n’est faite que pour des données non confidentielles.',
{code:sh('$ kubectl create configmap app-config \\\n    --from-literal=LOG_LEVEL=info \\\n    --from-literal=application.yaml=$\'server:\\n  port: 8080\'')},
'Le pod peut recevoir une clé comme variable d’environnement :',
{code:ym('env:\n- name: LOG_LEVEL\n  valueFrom:\n    configMapKeyRef: {name: app-config, key: LOG_LEVEL}')},
{code:sh('$ kubectl exec cfg -- sh -c \'echo "env=$LOG_LEVEL"\'\nenv=info')},
'envFrom importe d’un coup toutes les clés d’une ConfigMap comme variables.']},
{s:2,h:'Monter en fichiers',b:[
'Montée comme un volume, chaque clé de la ConfigMap devient un fichier du dossier de montage :',
{code:ym('volumeMounts:\n- {name: config, mountPath: /etc/config}\nvolumes:\n- name: config\n  configMap: {name: app-config}')},
{code:sh('$ kubectl exec cfg -- ls /etc/config\nLOG_LEVEL\napplication.yaml\n$ kubectl exec cfg -- cat /etc/config/application.yaml\nserver:\n  port: 8080')},
'Les fichiers sont en fait des liens vers un dossier daté, ..data : le kubelet prépare une nouvelle version à côté, puis bascule le lien d’un coup, pour que l’application ne lise jamais un fichier à moitié écrit.',
'Ce qui se passe quand la ConfigMap change, vérifié en direct :',
{table:[['Façon de consommer','Mise à jour','Essai réel'],['volume','automatique, avec un délai : la période de synchronisation du kubelet plus le délai de son cache','86 s pour voir debug dans /etc/config/LOG_LEVEL'],['variable d’environnement','jamais : il faut redémarrer le pod','env=info, même après le changement'],['volume avec subPath','jamais','port: 8080 resté dans /etc/single.yaml, alors que le volume affichait 9090']]},
{warn:'Même mis à jour, un fichier ne sert à rien si l’application ne le relit pas. Beaucoup d’applications ne lisent leur configuration qu’au démarrage : on redémarre alors les pods (kubectl rollout restart deployment <nom>).'}]},
{s:3,h:'Secret',b:[
'Un Secret a la même forme qu’une ConfigMap. Ses valeurs sont encodées en base64 : la documentation précise que cela masque les données sans apporter aucune confidentialité.',
{code:sh('$ kubectl create secret generic db-pass --from-literal=password=\'S3cret!\'\n$ kubectl get secret db-pass -o jsonpath=\'{.type} {.data.password}\'\nOpaque UzNjcmV0IQ==\n$ kubectl get secret db-pass -o jsonpath=\'{.data.password}\' | base64 -d\nS3cret!')},
'Ce que Kubernetes fait de plus pour un Secret :',
{table:[['Précaution','Vérifié'],['envoyé seulement aux nœuds dont un pod en a besoin','documentation'],['monté en mémoire (tmpfs), jamais écrit sur le disque du nœud','oui : /etc/secret est un tmpfs, alors que /etc/config est sur ext4'],['visible seulement par les pods qui le demandent','documentation']]},
{code:sh('$ kubectl exec sec -- cat /proc/mounts | grep /etc/secret\ntmpfs /etc/secret tmpfs ro,relatime,size=8216208k,noswap 0 0')},
{warn:'Par défaut, les Secrets sont stockés en clair dans la base du cluster. Essai réel : le mot de passe S3cret! se lit tel quel dans le fichier SQLite de k3s, dont le chiffrement est désactivé (« Encryption Status: Disabled »). Et toute personne qui peut créer un pod dans un namespace peut lire tous les Secrets de ce namespace, en les montant dans son pod.'},
{table:[['Mesure recommandée','Comment'],['chiffrer au repos','un fichier EncryptionConfiguration passé à l’API server ; le fournisseur par défaut, identity, ne chiffre rien ; kms v2, stable depuis la 1.29, est l’option la plus solide'],['restreindre l’accès','RBAC au plus juste : lire des Secrets et créer des pods sont des droits sensibles ({@rbac})'],['limiter les conteneurs','ne monter le Secret que dans les conteneurs qui en ont besoin']]}]},
{s:4,h:'Coffre externe',b:[
'Les secrets vivent souvent dans un coffre externe : HashiCorp Vault, AWS Secrets Manager, Azure Key Vault… Deux outils les amènent jusqu’aux pods.',
{table:[['Outil','Ce qu’il fait'],['External Secrets Operator','lit le coffre et recopie les valeurs dans des Secrets Kubernetes, qu’il garde synchronisés (objets ExternalSecret, SecretStore, ClusterSecretStore)'],['Secrets Store CSI Driver','monte les secrets du coffre directement en fichiers dans le pod, par un volume CSI (objet SecretProviderClass) ; la copie vers un Secret est encore en alpha']]},
'Avec le pilote CSI sans copie, le secret ne passe pas par la base du cluster. Avec External Secrets Operator, il y passe, sous la forme d’un Secret ordinaire : les mesures de l’étape précédente restent utiles.']},
{s:5,h:'Bonnes pratiques',b:[
{table:[['Pratique','Pourquoi'],['ne jamais versionner un Secret en clair dans Git','un dépôt se copie et garde l’historique'],['chiffrer avant de versionner : Sealed Secrets ou SOPS','un SealedSecret peut être stocké, d’après le projet, même dans un dépôt public, car seul le contrôleur du cluster cible sait le déchiffrer ; SOPS chiffre des fichiers YAML, JSON, ENV… avec un KMS cloud, age ou PGP'],['immutable: true sur les ConfigMaps et Secrets qui ne doivent pas changer','protège des modifications accidentelles et soulage l’API server, qui n’a plus à surveiller l’objet'],['chiffrement au repos et RBAC','voir l’étape 4']]},
{code:sh('$ kubectl patch configmap fige -p \'{"data":{"a":"2"}}\'     # ConfigMap créée avec immutable: true\nThe ConfigMap "fige" is invalid: data: Forbidden: field is immutable when `immutable` is set')},
'immutable ne se retire pas : pour changer le contenu, on supprime et recrée l’objet, puis on recrée les pods qui l’utilisent. Un Secret est limité à 1 Mio, comme une ConfigMap.']}],
recap:['L’image reste identique partout ; la configuration arrive au démarrage, par une ConfigMap (non sensible) ou un Secret.','Une ConfigMap se lit en variables (jamais mises à jour) ou en fichiers (mis à jour avec un délai, sauf en subPath).','Un Secret n’est que du base64 ; il est monté en tmpfs et envoyé aux seuls nœuds concernés, mais stocké en clair par défaut.','On chiffre au repos (EncryptionConfiguration, kms v2), on restreint par RBAC, ou on passe par un coffre (External Secrets, pilote CSI).','Dans Git, jamais de Secret en clair : Sealed Secrets ou SOPS ; immutable: true pour ce qui ne doit pas bouger.']});

PLUS('config-secrets',{
analogy:[3,'Un Secret Kubernetes, c’est une enveloppe fermée, pas un coffre-fort : elle évite les regards distraits, mais quiconque a le droit de la prendre peut l’ouvrir. Le chiffrement au repos et RBAC, c’est mettre l’enveloppe dans un coffre et contrôler qui a la clé.'],
cas:{h:'Le mot de passe a changé, l’application non',b:[
'L’équipe met à jour le Secret du mot de passe de la base. Une heure plus tard, l’application utilise toujours l’ancien.',
{steps:['Le Deployment passe le mot de passe en variable d’environnement (secretKeyRef) : une variable n’est jamais mise à jour dans un pod qui tourne.','Correction immédiate : kubectl rollout restart deployment api, pour recréer les pods avec la nouvelle valeur.','Pour la suite : monter le Secret en fichier et faire relire le fichier par l’application, ou garder les variables et redémarrer à chaque changement, de façon automatisée.']}]},
myths:[['« Un Secret est chiffré. »','Il est seulement encodé en base64 et, par défaut, stocké en clair dans la base du cluster.'],
['« Modifier une ConfigMap met à jour l’application. »','Les fichiers montés suivent après un délai ; les variables d’environnement et les subPath, jamais ; et l’application doit relire.'],
['« Seuls les administrateurs voient les Secrets. »','Quiconque peut créer un pod dans le namespace peut les monter et les lire.']]});

ANIM('config-secrets',2,{t:'Une ConfigMap change',h:230,
els:[['b','cm',10,90,150,50,'ConfigMap|LOG_LEVEL=debug','dat'],['b','env',260,20,250,44,'variable : info','dim'],['b','vol',260,90,250,44,'fichier /etc/config : info'],['b','sub',260,160,250,44,'subPath : info','dim'],['t','cap',260,218,'']],
frames:[
['On passe LOG_LEVEL de info à debug dans la ConfigMap.',{cm:{c:'acc'}}],
['La variable d’environnement ne bouge pas : elle a été fixée au démarrage du conteneur.',{env:{c:'bad'},cap:{l:'jamais mise à jour',c:'bad'}}],
['Le fichier du volume se met à jour après un délai : 86 s dans l’essai.',{vol:{l:'fichier /etc/config : debug',c:'ok'},cap:{l:'après 86 s',c:'ok'}}],
['Le fichier monté en subPath, lui, reste à l’ancienne valeur.',{sub:{c:'bad'},cap:{l:'subPath : jamais',c:'bad'}}]]});

X('stockage',{
learn:['Dire pourquoi une base de données ne peut pas garder ses données dans le conteneur','Demander du stockage avec un PersistentVolumeClaim et le monter dans un pod','Expliquer le provisionnement dynamique par une StorageClass, et le mode WaitForFirstConsumer','Choisir le mode d’accès et la politique de récupération d’un volume'],
pre:['couches','pods'],
refs:[['Kubernetes : Persistent Volumes','https://kubernetes.io/docs/concepts/storage/persistent-volumes/'],['Kubernetes : Storage Classes','https://kubernetes.io/docs/concepts/storage/storage-classes/'],['Kubernetes : Volumes','https://kubernetes.io/docs/concepts/storage/volumes/']],
read:[
{s:0,h:'Les données disparaissent avec le pod',b:[
'La couche inscriptible d’un conteneur disparaît avec lui ({@couches}). Un volume emptyDir vit un peu plus longtemps, mais disparaît avec le pod. Une base de données a besoin d’un stockage qui survive aux redémarrages, aux remplacements de pods et aux changements de nœud.',
{table:[['Stockage','Durée de vie'],['couche du conteneur','celle du conteneur'],['emptyDir','celle du pod'],['PersistentVolume','indépendante des pods']]}]},
{s:1,h:'PersistentVolumeClaim',b:[
'L’application ne choisit pas un disque précis. Elle crée une demande, un PersistentVolumeClaim (PVC) : une taille, un mode d’accès, et éventuellement une classe de stockage. La documentation le compare à un ticket de vestiaire : il donne droit au volume qui lui est lié.',
{code:ym('apiVersion: v1\nkind: PersistentVolumeClaim\nmetadata: {name: data}\nspec:\n  accessModes: [ReadWriteOnce]\n  resources: {requests: {storage: 2Gi}}')},
{code:ym('# dans le pod\nvolumeMounts:\n- {name: data, mountPath: /data}\nvolumes:\n- name: data\n  persistentVolumeClaim: {claimName: data}')},
{table:[['Mode d’accès','Sens'],['ReadWriteOnce (RWO)','lecture-écriture par un seul nœud ; plusieurs pods de ce nœud peuvent l’utiliser'],['ReadOnlyMany (ROX)','lecture seule par plusieurs nœuds'],['ReadWriteMany (RWX)','lecture-écriture par plusieurs nœuds'],['ReadWriteOncePod (RWOP)','lecture-écriture par un seul pod dans tout le cluster (volumes CSI)']]},
{note:'Un mode d’accès décrit ce que le volume accepte au montage ; il n’empêche pas d’écrire une fois monté.'}]},
{s:2,h:'PersistentVolume',b:[
'Le PersistentVolume (PV) représente un vrai espace de stockage : disque cloud, partage NFS, baie de stockage, ou simple dossier d’un nœud. Kubernetes lie le PVC à un PV qui convient. La liaison est exclusive : un PV ne sert qu’un PVC à la fois.',
{code:sh('$ kubectl get pvc data\nNAME   STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS\ndata   Bound    pvc-4cf91f27-68cd-4497-a4c0-5c1b9b5025a2   2Gi        RWO            local-path')},
{table:[['Phase d’un PV','Sens'],['Available','libre'],['Bound','lié à un PVC'],['Released','son PVC a été supprimé, mais le stockage n’a pas encore été récupéré'],['Failed','la récupération automatique a échoué']]},
'Essai réel : des données écrites dans /data survivent à la suppression puis à la recréation du pod.',
{code:sh('$ kubectl exec db -- sh -c \'echo commande-42 > /data/orders.txt\'\n$ kubectl delete pod db && kubectl apply -f pvpod.yaml\n$ kubectl exec db -- cat /data/orders.txt\ncommande-42')}]},
{s:3,h:'Provisionnement dynamique',b:[
'Sans StorageClass, un administrateur doit créer les PV à l’avance. Avec une StorageClass, son provisionneur crée le stockage à la demande, puis le PV correspondant. Une classe peut être marquée par défaut (annotation storageclass.kubernetes.io/is-default-class) : elle sert aux PVC qui n’en précisent pas.',
{code:sh('$ kubectl get storageclass\nNAME                   PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION\nlocal-path (default)   rancher.io/local-path   Delete          WaitForFirstConsumer   false')},
{table:[['volumeBindingMode','Effet'],['Immediate (par défaut)','le volume est créé et lié dès la création du PVC ; avec un stockage lié à une zone ou un nœud, le pod peut se retrouver impossible à placer'],['WaitForFirstConsumer','la liaison attend qu’un pod utilise le PVC, pour créer le volume là où le pod peut tourner']]},
'C’est le cas de local-path. Essai réel : le PVC reste Pending tant qu’aucun pod ne l’utilise.',
{code:sh('$ kubectl get pvc data\nNAME   STATUS    VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS\ndata   Pending                                      local-path\n$ kubectl describe pvc data | grep WaitForFirstConsumer\nNormal  WaitForFirstConsumer  persistentvolume-controller  waiting for first consumer to be created before binding')},
'La plupart des stockages sont branchés par un pilote CSI (Container Storage Interface), fourni par l’éditeur du stockage ou du cloud.']},
{s:4,h:'Le pod change de nœud',b:[
'Tout dépend du type de stockage.',
{table:[['Stockage','Si le pod est recréé sur un autre nœud'],['disque réseau ou cloud','le disque est détaché de l’ancien nœud et rattaché au nouveau, avec ses données ; en RWO, sur un seul nœud à la fois'],['stockage local à un nœud (local-path)','le volume ne peut pas suivre : le PV est attaché à un nœud, et le pod doit retourner sur ce nœud']]},
'Le PV créé par local-path le dit lui-même : il pointe vers un dossier du nœud vm et porte une affinité vers ce nœud.',
{code:sh('$ kubectl get pv pvc-4cf91f27… -o jsonpath=\'{.spec.persistentVolumeReclaimPolicy} {.spec.claimRef.name} {.spec.hostPath.path} node={.spec.nodeAffinity…values}\'\nDelete data /var/lib/rancher/k3s/storage/pvc-4cf91f27…_default_data node=["vm"]')},
'Agrandir un volume demande une classe avec allowVolumeExpansion: true ; on modifie alors la taille demandée dans le PVC. On ne peut jamais réduire. Essai réel avec local-path, qui ne le permet pas :',
{code:sh('$ kubectl patch pvc data -p \'{"spec":{"resources":{"requests":{"storage":"5Gi"}}}}\'\nError from server (Forbidden): … only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize')}]},
{s:5,h:'Garder ou effacer',b:[
'La politique de récupération (reclaimPolicy) décide du sort du stockage quand le PVC est supprimé. Les volumes créés dynamiquement prennent celle de leur classe, Delete par défaut.',
{table:[['Politique','Effet','Essai réel'],['Delete','supprime le PV et le stockage','le PV et le dossier ont disparu après la suppression du PVC'],['Retain','garde le PV (Released) et les données ; un administrateur doit les nettoyer à la main avant réutilisation','PV passé en Released, dossier toujours présent']]},
{code:sh('$ kubectl patch pv <pv> -p \'{"spec":{"persistentVolumeReclaimPolicy":"Retain"}}\'\n$ kubectl delete pvc data\n$ kubectl get pv <pv>\npvc-37cff5b5…   2Gi   RWO   Retain   Released   default/data   local-path')},
{warn:'Un PVC encore utilisé par un pod n’est pas supprimé tout de suite : il reste Terminating, retenu par le finalizer kubernetes.io/pvc-protection, jusqu’à ce que plus aucun pod ne l’utilise. Essai réel : il a disparu, avec son volume, dès la suppression du pod.'},
{note:'Pour les données importantes, on passe les volumes en Retain, ou on choisit une classe en Retain, et on sauvegarde : une politique de récupération ne remplace pas une sauvegarde.'}]}],
recap:['Couche du conteneur et emptyDir disparaissent ; un PersistentVolume vit indépendamment des pods.','Le pod monte un PVC (taille, mode d’accès, classe), lié de façon exclusive à un PV.','Une StorageClass crée les volumes à la demande ; WaitForFirstConsumer attend le pod pour les créer au bon endroit.','Un disque réseau suit le pod d’un nœud à l’autre ; un stockage local, non ; agrandir demande allowVolumeExpansion.','reclaimPolicy : Delete efface, Retain garde (Released) ; un PVC utilisé reste Terminating jusqu’à la fin de son usage.']});

PLUS('stockage',{
analogy:[1,'Le PVC est un ticket de vestiaire : tu demandes « un casier de 2 Go », sans choisir lequel. Le PV est le casier réel. La StorageClass, c’est le vestiaire qui installe un casier neuf quand on présente un ticket.'],
cas:{h:'Une base qui reste Pending après un déménagement',b:[
'Après l’ajout de nouveaux nœuds et la mise hors service d’un ancien, le pod d’une base de données reste Pending.',
{steps:['kubectl describe pod : le scheduler signale un conflit d’affinité avec le volume.','Le PV vient d’un stockage local : il est attaché à l’ancien nœud, que le pod ne peut plus rejoindre.','Le stockage local ne déménage pas : il faut restaurer les données depuis une sauvegarde sur un nouveau volume, ou utiliser une classe de stockage réseau, qui suit le pod.']}]},
myths:[['« ReadWriteOnce veut dire un seul pod. »','C’est un seul nœud ; plusieurs pods de ce nœud peuvent l’utiliser. Un seul pod, c’est ReadWriteOncePod.'],
['« Supprimer le PVC garde les données. »','Avec Delete, la valeur par défaut des volumes dynamiques, le stockage est effacé.'],
['« Un volume persistant suit toujours le pod. »','Un stockage local reste sur son nœud ; seuls les stockages réseau se déplacent.']]});

ANIM('stockage',3,{t:'Du PVC au disque',h:230,
els:[['b','pvc',10,90,130,50,'PVC data|2Gi RWO','acc'],['b','sc',190,20,150,50,'StorageClass|local-path','ctl'],['b','pv',190,160,150,50,'PV pvc-4cf9…','dat'],['p','pod',420,115,'pod db'],['a','a1',140,105,188,55,'dim'],['a','a2',265,70,265,158,'dim'],['a','a3',140,125,188,180,'dim'],['t','cap',260,218,'']],
frames:[
['Le PVC est créé. La classe est en WaitForFirstConsumer : il reste Pending.',{pod:{o:0},pv:{o:0},cap:{l:'Pending',c:'res'}}],
['Un pod utilise le PVC : le scheduler le place, la classe sait maintenant où créer le volume.',{pod:{o:1},a1:{c:'req'},sc:{c:'acc'}}],
['Le provisionneur crée le stockage sur ce nœud, puis le PV.',{a2:{c:'req'},pv:{o:1}}],
['Le PVC est lié au PV (Bound) ; le pod monte /data.',{a3:{c:'ok'},pvc:{c:'ok'},pod:{c:'ok'},cap:{l:'Bound',c:'ok'}}]]});
