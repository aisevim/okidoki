# ================= corrections of the original content, after checking each claim against official sources =================
# Each fix replaces a string inside the lesson data only (not in the English translation table: the English
# version of a corrected sentence falls back to French until the translation pass). Log: VERIFICATION.md
_a = s.index('const CH=['); _b = s.index('/* ---------- content translation ---------- */')
def fix(old, new):
    global s
    _a = s.index('const CH=['); _b = s.index('/* ---------- content translation ---------- */')
    reg = s[_a:_b]
    c = reg.count(old)
    assert c == 1, ('fix', old[:70], c)
    s = s[:_a] + reg.replace(old, new) + s[_b:]

# ---- ch1 ----
fix("Il est léger, démarre en une fraction de seconde et tourne à l’identique sur un portable, en test et en production.",
    "Il est léger : le lancer, c’est lancer un processus, pas démarrer un système entier. Et il se comporte de la même façon sur un portable, en test et en production.")
fix("ils partagent le cœur de la machine et démarrent en un instant.", "ils partagent le cœur de la machine : en lancer un, c’est lancer un programme.")
fix("Borg est resté secret jusqu’à la publication d’un article scientifique en avril 2015.",
    "Google en a publié une description détaillée en avril 2015, dans un article présenté à la conférence scientifique EuroSys.")
fix("Ce travail a donné les cgroups du noyau Linux, l’une des deux briques des conteneurs avec les namespaces.",
    "Repris par Paul Menage, lui aussi chez Google, ce travail a été renommé « control groups » en 2007 et est entré dans le noyau Linux 2.6.24 en janvier 2008 : ce sont les cgroups, l’une des deux briques des conteneurs avec les namespaces.")
fix("se déplace d’un fournisseur à l’autre sans réécriture.",
    "se déplace d’un fournisseur à l’autre en grande partie sans réécriture : seuls les éléments propres au fournisseur (stockage, répartiteurs de charge, droits d’accès) sont à adapter.")
# ---- ch2 ----
fix("$ ps -eo pid,cmd | grep java\\n   4242 java -jar api.jar\\n   5120 java -jar batch.jar", "$ pgrep -a java\\n4242 java -jar api.jar\\n5120 java -jar batch.jar")
fix("Le noyau bascule d’un processus à l’autre des centaines ou des milliers de fois par seconde : c’est l’ordonnancement.",
    "Le noyau passe sans cesse d’un processus à l’autre, si vite qu’ils semblent tourner en même temps : c’est l’ordonnancement.")
# ---- ch3 ----
fix("Un conteneur démarre en général entre une fraction de seconde et quelques secondes : c’est le démarrage de l’application elle-même qui coûte.",
    "Démarrer un conteneur, c’est lancer un processus : ce qui prend du temps, c’est le démarrage de l’application elle-même.")
fix("gVisor ou Kata Containers, qui lance chaque conteneur dans une micro-VM.",
    "gVisor, qui intercepte les appels système avec son propre noyau écrit en espace utilisateur, ou Kata Containers, qui fait tourner les conteneurs dans des machines virtuelles légères, avec leur propre noyau.")
fix('ps -eo pid,cmd | grep "nginx: master"\\n  48213 nginx: master process nginx -g daemon off;', 'pgrep -af "nginx: master"\\n48213 nginx: master process nginx -g daemon off;')
fix("un ps ordinaire montre le nginx du conteneur", "un pgrep ordinaire montre le nginx du conteneur")
fix("le kubelet évince d’abord les pods qui dépassent le plus leurs requests, en général les BestEffort en premier.",
    "le kubelet évince d’abord les pods qui consomment plus que leurs requests, selon leur priorité puis l’ampleur du dépassement ; les BestEffort, sans requests, sont donc souvent parmi les premiers.")
# ---- ch4 ----
fix("Le fichier de configuration de l’image a lui aussi une empreinte : c’est l’ID d’image affiché par docker images.",
    "Le fichier de configuration de l’image a lui aussi une empreinte. Avec l’ancien stockage d’images de Docker, c’est l’ID affiché par docker images ; avec le stockage containerd, par défaut sur les nouvelles installations depuis Docker Engine 29, l’ID affiché est l’empreinte du manifeste ou de l’index.")
fix("Chaque couche est mise en cache, indexée par l’instruction et, pour COPY, par le contenu des fichiers copiés.",
    "Chaque couche est mise en cache, indexée par l’instruction et, pour COPY, par une empreinte calculée sur les fichiers copiés.")
fix("Pour COPY et ADD, la clé dépend du contenu des fichiers ; la date de modification n’est pas prise en compte.",
    "Pour COPY et ADD, la clé est une empreinte calculée sur les fichiers copiés ; leur date de modification (mtime) n’en fait pas partie.")
fix("docker pull registry.example.com/shop/api:1.4.0\\n5f70", "docker pull registry.example.com/shop/api:1.4.0   # extrait\\n5f70")
# ---- ch5 ----
# exact listing from Docker Engine 29.9.3 with iptables 1.8.10: aligned columns, and -n prints the protocol as its number (6 = TCP)
fix("$ sudo iptables -t nat -L DOCKER -n\\nChain DOCKER (2 references)\\ntarget  prot opt source     destination\\nDNAT    tcp  --  0.0.0.0/0  0.0.0.0/0   tcp dpt:8080 to:172.17.0.2:80",
    "# -n : adresses et protocoles en chiffres (6 = TCP)\\n$ sudo iptables -t nat -L DOCKER -n\\nChain DOCKER (2 references)\\ntarget     prot opt source               destination\\nDNAT       6    --  0.0.0.0/0            0.0.0.0/0            tcp dpt:8080 to:172.17.0.2:80")
fix("'Une ligne A /tmp/test (ajout)'", "'Deux lignes : C /tmp (dossier modifié) puis A /tmp/test (fichier ajouté)'")
# ---- ch6 ----
fix("Chaque kubelet renouvelle un bail (objet Lease) toutes les 10 secondes environ ; sans nouvelles pendant 50 s, le nœud passe à l’état Unknown.",
    "Chaque kubelet renouvelle régulièrement un bail (objet Lease) ; sans nouvelles pendant 50 s (--node-monitor-grace-period), le nœud passe à l’état Unknown.")
fix("Kubernetes recrée aussitôt les pods manquants ailleurs.", "Une fois les pods du nœud tombé évincés, Kubernetes en recrée ailleurs.")
fix("Un cluster prêt en une à deux minutes", "Un cluster d’un seul nœud, prêt à l’emploi")
fix("$ kubectl describe pod api-6f9c\\nEvents:\\n  Warning  FailedScheduling  default-scheduler\\n  0/3 nodes are available: 3 Insufficient cpu. …",
    "$ kubectl describe pod api-6f9c   # extrait\\nEvents:\\n  Type     Reason            Age   From               Message\\n  ----     ------            ----  ----               -------\\n  Warning  FailedScheduling  12s   default-scheduler  0/3 nodes are available: 3 Insufficient cpu. …")
# ---- ch7 ----
fix("IPVS est déprécié depuis la 1.35 et son retrait est prévu pour la 1.40.",
    "IPVS est déprécié depuis la 1.35 : il sera désactivé par défaut à partir de la 1.40 et retiré complètement en 1.43.")
# ---- ch8 ----
fix("$ kubectl get pvc,pv\\nNAME", "$ kubectl get pvc,pv   # extrait : premières colonnes\\nNAME")
# ---- ch9 ----
# kubectl aligns columns with 3 spaces after the widest value, and always ends with AGE
fix("$ kubectl get hpa api\\nNAME   REFERENCE        TARGETS       MINPODS   MAXPODS   REPLICAS\\napi    Deployment/api   cpu: 54%/60%  3         10        5",
    "$ kubectl get hpa api\\nNAME   REFERENCE        TARGETS        MINPODS   MAXPODS   REPLICAS   AGE\\napi    Deployment/api   cpu: 54%/60%   3         10        5          12m")
fix("Quand un nœud manque de mémoire, les BestEffort sont évincés en premier, les Guaranteed en dernier.",
    "Quand un nœud manque de mémoire, le kubelet évince d’abord les pods qui consomment plus que leurs requests, selon leur priorité : en pratique, les BestEffort, sans requests, partent souvent en premier, et les Guaranteed en dernier.")
fix("Rien n’est réservé pour elle.", "Sans requests, tout ce qu’elle consomme dépasse ce qu’elle a réservé : elle est en tête du classement d’éviction, à priorité égale.")
# ---- ch11 ----
fix("$ kubectl describe pod api-7c9d\\nEvents:\\n  Warning  FailedScheduling  0/3 nodes are available: 3 Insufficient memory.",
    "$ kubectl describe pod api-7c9d   # extrait\\nEvents:\\n  Type     Reason            Age   From               Message\\n  ----     ------            ----  ----               -------\\n  Warning  FailedScheduling  8s    default-scheduler  0/3 nodes are available: 3 Insufficient memory. …")
fix("$ kubectl get pod api-7c9d\\nNAME       READY   STATUS             RESTARTS\\napi-7c9d   0/1     CrashLoopBackOff   5\\n",
    "$ kubectl get pod api-7c9d\\nNAME       READY   STATUS             RESTARTS      AGE\\napi-7c9d   0/1     CrashLoopBackOff   5 (32s ago)   4m\\n")
fix("$ kubectl describe pod api-7c9d\\n    Last State:  Terminated\\n      Reason:    OOMKilled\\n      Exit Code: 137",
    "$ kubectl describe pod api-7c9d   # extrait\\n    Last State:     Terminated\\n      Reason:       OOMKilled\\n      Exit Code:    137")
fix('http_server_requests_seconds_count{status="200",uri="/orders"} 15342',
    'http_server_requests_seconds_count{error="none",exception="none",method="GET",outcome="SUCCESS",status="200",uri="/orders"} 15342.0')
fix("$ curl http://api:8080/actuator/prometheus\\n", "$ curl http://api:8080/actuator/prometheus   # extrait\\n")
# ---- glossary ----
fix("Docker Swarm, Apache Mesos et HashiCorp Nomad en sont d’autres.",
    "Docker Swarm et HashiCorp Nomad en sont d’autres ; Apache Mesos en était un, jusqu’à son retrait par la fondation Apache en août 2025.")
fix("qui héberge Kubernetes depuis 2015", "qui héberge Kubernetes, donné par Google à sa création en 2015")
# ---- ch9 (VPA) ----
fix("InPlaceOrRecreate (redimensionner sans redémarrer quand le cluster le permet).",
    "InPlaceOrRecreate (redimensionner sur place, et recréer si c’est impossible) ou InPlace (redimensionner sur place seulement, sans jamais évincer). Sans réglage, c’est Recreate ; l’ancien mode Auto est déprécié.")
# ---- ch7 : who calls the CNI plugin (found while preparing ch1) ----
fix("Quand un pod est créé, le kubelet appelle le plugin,", "Quand un pod est créé, le kubelet demande au moteur de conteneurs (containerd, CRI-O) de préparer le pod ; c’est ce moteur qui appelle le plugin,")
fix("Le plugin CNI, appelé par le kubelet", "Le plugin CNI, appelé par le moteur de conteneurs")
fix("Le kubelet délègue la configuration réseau du pod au plugin CNI.", "Le kubelet demande au moteur de conteneurs de créer le pod ; le moteur appelle le plugin CNI. Depuis la 1.24, le kubelet ne gère plus le CNI lui-même.")
# ---- ch2 (réécriture) : noms d’exemple réservés (RFC 2606 : example.com, .net, .org), pas example.fr ----
def fix_all(old, new, n):
    global s
    _a = s.index('const CH=['); _b = s.index('/* ---------- content translation ---------- */')
    reg = s[_a:_b]; c = reg.count(old)
    assert c == n, ('fix_all', old, c)
    s = s[:_a] + reg.replace(old, new) + s[_b:]
fix_all("example.fr", "example.com", 8)
fix("'serveurs .fr'", "'serveurs .com'")
fix("qui gère .fr ; les serveurs de .fr indiquent", "qui gère .com ; les serveurs de .com indiquent")

# Ch4 : tag Maven maintenu (Docker Hub, novembre 2026)
fix_all("maven:3.9-eclipse-temurin-21", "maven:3.10-eclipse-temurin-21", 3)

# ================= chapitres 9 à 13 : schémas, compléments, quiz et exercices d'origine (audit du 29/11/2026) =================
# ---- ch9 ----
fix("Pour le CPU, une request réaliste et souvent pas de limit, pour éviter le throttling.",
    "Pour le CPU, une request réaliste ; la limit est un choix à faire : elle freine le conteneur même quand le nœud a du processeur libre.")
fix("La charge se répartit : environ 54 % chacun.",
    "Si la charge totale ne change pas, les 270 % consommés (3 pods × 90 % de leur request) se répartissent sur 5 pods : environ 54 % chacun.")
fix("$ kubectl get hpa api\\nNAME", "$ kubectl get hpa api   # exemple pour ce scénario ; essai réel dans le cours\\nNAME")
fix("Un nœud neuf met souvent une à quelques minutes à devenir prêt",
    "Un nœud neuf met du temps à devenir prêt (création de la machine, démarrage, téléchargement des images)")
fix("--cpu-percent=60 --min=3 --max=10", "--cpu=60% --min=3 --max=10")
fix("et il a besoin de metrics-server", "et il a besoin d’une source de métriques comme metrics-server")
# ---- ch10 ----
fix("enabled: true   # automatique sur Kubernetes", "enabled: true   # par défaut depuis Spring Boot 4.0 (en 3.x : seulement sur Kubernetes)")
fix("Ces groupes s’activent automatiquement quand l’appli détecte qu’elle tourne sur Kubernetes.",
    "Depuis Spring Boot 4.0, ces groupes sont activés par défaut ; en 3.x, ils ne s’activaient que si l’appli détectait qu’elle tournait sur Kubernetes.")
fix("La liste des pods qui seraient évincés",
    "node/… cordoned (dry run), puis une ligne evicting pod … (dry run) par pod. drain refuse les pods sans contrôleur ou avec un emptyDir, sauf avec --force ou --delete-emptydir-data")
# ---- ch11 ----
fix("actuator/prometheus   # extrait\\n", "actuator/prometheus   # exemple de format (Micrometer), non mesuré\\n")
fix("1.37.2 (13 octobre 2026)", "1.37.3 (25 novembre 2026)")
fix("upgrade apply v1.37.2", "upgrade apply v1.37.3")
# ---- ch12 ----
fix("(règle verifyImages)", "(ImageValidatingPolicy ; l’ancienne règle verifyImages des ClusterPolicy est dépréciée) ou le policy-controller de Sigstore")
fix("Kyverno a une règle verifyImages.", "Kyverno le fait avec ses ImageValidatingPolicy.")
fix("Le nom du CNI (kindnet, calico, cilium…)", "Le nom du CNI (calico, cilium…), sauf s’il est intégré au binaire, comme Flannel et le contrôleur NetworkPolicy dans k3s")
fix("Par défaut, sans RBAC, un utilisateur peut…", "Sans aucune règle RBAC qui le concerne, un utilisateur peut…")
# ---- ch13 ----
fix("s’il tombe, le trafic continue avec la dernière configuration reçue.", "il envoie la configuration aux proxys de façon asynchrone.")
# ---- glossaire (chapitres 9 à 13) ----
fix("Le service mesh le plus répandu ; istiod est son plan de contrôle.", "Un service mesh open source : istiod est son plan de contrôle, Envoy son proxy.")
fix("un appel HTTP, une connexion TCP ou une commande.", "un appel HTTP, une connexion TCP, une commande ou un appel gRPC.")
fix("https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/", "https://kubernetes.io/docs/concepts/workloads/autoscaling/horizontal-pod-autoscale/")

# ================= relecture complète, chapitres 1 à 8 (29/11/2026) =================
# images d’exemple : nginx 1.27 n’est plus maintenu (stable 1.30, mainline 1.31 : nginx.org et docker-library) ; Fluent Bit 5.2
fix_all("nginx:1.27", "nginx:1.30", 29)
fix("nginx=nginx:1.28", "nginx=nginx:1.31")
fix("fluent/fluent-bit:3.1", "fluent/fluent-bit:5.2")
# ---- ch3 ----
fix("beaucoup d’équipes fixent une request CPU sans limite pour éviter le throttling.",
    "certaines équipes fixent une request CPU sans limite, pour éviter le throttling : c’est un choix, pas une règle.")
# ---- ch4 ----
fix("Une image jamais poussée n’a pas de digest de dépôt : le champ RepoDigests de docker inspect est vide.",
    "Avec l’ancien stockage d’images de Docker, une image jamais poussée n’a pas de RepoDigests ; avec le stockage containerd, par défaut depuis Docker Engine 29, ce champ contient déjà l’empreinte de l’index local.")
fix("$ docker push registry.example.com/shop/api:1.4.0\\n5f70", "$ docker push registry.example.com/shop/api:1.4.0   # exemple ; sortie réelle dans le cours\\n5f70")
fix("$ docker pull registry.example.com/shop/api:1.4.0   # extrait\\n5f70", "$ docker pull registry.example.com/shop/api:1.4.0   # exemple ; sortie réelle dans le cours\\n5f70")
fix("dependency:go-offline ne récupère pas toujours tous les plugins du build : certains peuvent encore être téléchargés à l’étape suivante.",
    "dependency:go-offline résout les dépendances du projet, ses plugins et leurs dépendances.")
fix("Renovate ou Dependabot peuvent épingler les digests et proposer une mise à jour quand une nouvelle version sort.",
    "Renovate peut épingler les images par digest et proposer une mise à jour quand l’image change ; Dependabot met à jour les tags des images.")
# ---- ch5 ----
fix("Pour que les règles iptables s’appliquent au trafic qui traverse un bridge, le module br_netfilter doit être chargé.",
    "Les règles de pare-feu créées par Docker sont nécessaires aux réseaux bridge : sa documentation demande de ne pas les modifier.")
fix("La table conntrack a une taille maximale (nf_conntrack_max) : sur un hôte très sollicité, la saturer fait perdre des paquets.",
    "La table conntrack a une taille maximale, fixée par nf_conntrack_max.")
fix("Avec userland-proxy: false, Docker se passe de docker-proxy et ajoute des règles NAT pour couvrir aussi localhost.",
    "Pour publier un port, Docker crée des règles de pare-feu de traduction d’adresses (NAT), de ports (PAT) et de masquage.")
# ---- ch6 ----
fix("Les contrôleurs réagissent aux événements du watch et refont aussi périodiquement une passe complète.", "Les contrôleurs réagissent aux événements du watch.")
fix("'etcd, kube-apiserver, scheduler, controller-manager, coredns, kube-proxy'",
    "'Avec kubeadm ou kind : etcd, kube-apiserver, scheduler, controller-manager, coredns, kube-proxy. k3s regroupe le plan de contrôle dans un seul processus : on n’y voit que coredns, traefik…'")
fix("'kube-proxy et le plugin réseau'", "'Selon l’installation : kube-proxy, le plugin réseau, des agents (k3s n’a pas de pod kube-proxy)'")
fix("--replicas=5\\n$ kubectl get deployment web\\nNAME   READY", "--replicas=5\\n$ kubectl get deployment web   # exemple\\nNAME   READY")
# ---- ch7 ----
fix("trafficDistribution: PreferClose envoie", "trafficDistribution: PreferSameZone (l’ancien nom PreferClose est obsolète) envoie")
# ---- glossaire ----
fix("et en retirent quand elles sont vides.", "et en retirent quand elles sont vides ou sous-utilisées (moins de 50 % de requests par défaut pour le Cluster Autoscaler).")

# leçon Les nœuds : définition du glossaire plus complète
fix("noeud:G('Nœud','Une machine, physique ou virtuelle, d’un cluster Kubernetes, sur laquelle tournent des pods.'", "noeud:G('Nœud','Une machine, physique ou virtuelle, d’un cluster Kubernetes. Son kubelet y fait tourner les pods avec le runtime de conteneurs ; le plan de contrôle la représente par un objet Node.'")
