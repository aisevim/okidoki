# Docked v2 — journal de vérification

Chaque affirmation du nouveau contenu est vérifiée sur une source officielle avant publication.

## Moteur et design (phase 1)

| Élément | Source | Statut |
|---|---|---|
| Chiffre de contrôle ISO 6346 : lettres valant de 10 à 38 sans les multiples de 11, poids 2^i, somme mod 11, reste 10 → 0 | BIC (structure du numéro) ; Infor, « Determining the Value of the Check Digit » (table complète et exemple ZEP U 003725 → 5). La norme ISO elle-même est payante, non consultée | confirmé : les 26 valeurs et l’exemple retombent juste |

## Chapitre 1, leçon pilote « Pourquoi Kubernetes existe »

| Affirmation | Source | Statut |
|---|---|---|
| Trois époques : déploiement traditionnel, virtualisé, conteneurs | kubernetes.io, Overview (modifiée le 30/05/2026) | confirmé |
| Ère traditionnelle : pas de limite de ressources ; un serveur par application = coûteux et sous-utilisé | idem | confirmé |
| VM : isolation, meilleure utilisation, souplesse, coût ; chaque VM a son système complet | idem | confirmé |
| VM : noyau, pilotes, programmes propres ; surcoût pour isoler une seule application | docs.docker.com, What is a container? | confirmé |
| Conteneurs dans des VM dans le cloud | idem | confirmé |
| Conteneur = processus isolé + fichiers ; noyau de l’hôte partagé | idem | confirmé |
| Quatre qualités : autonome, isolé, indépendant, portable | idem | confirmé |
| Bénéfices organisationnels (déploiement agile, cohérence dev/test/prod, séparation Dev/Ops) | kubernetes.io, Overview | confirmé |
| Nom grec (timonier, pilote), K8s = 8 lettres, ouvert par Google en 2014, plus de 15 ans d’expérience | idem | confirmé |
| Kubernetes n’est pas un simple orchestrateur de workflow : boucles de contrôle indépendantes vers l’état désiré | idem, « What Kubernetes is not » | confirmé |
| Dix fonctions (découverte de services … extensibilité) | idem, « Why you need Kubernetes » | confirmé |
| Ce que Kubernetes ne fait pas (pas de build, pas de services applicatifs intégrés, pas de supervision imposée, pas de gestion des machines) | idem | confirmé |
| Tolérances automatiques not-ready/unreachable à 300 s : les pods restent liés 5 min au nœud | kubernetes.io, Taints and Tolerations | confirmé, ajouté (le texte d’origine laissait croire à une recréation immédiate) |
| Sortie `deployment.apps/boutique created` de `kubectl apply` | aucune page officielle consultée ne montre cette ligne (la doc montre le même format pour `image updated`) | retirée : seule la commande reste |
| Structure du Deployment d’exemple (apiVersion apps/v1, replicas, selector.matchLabels, template) | kubernetes.io, Deployments (exemple nginx-deployment.yaml) | confirmé |
| Étape 3 (carte) : « démarre en une fraction de seconde » | absent des deux sources | corrigé : « le lancer, c’est lancer un processus, pas démarrer un système entier » |
| Moteurs de conteneurs des nœuds : containerd, CRI-O ; un moteur sur chaque nœud | kubernetes.io, Container Runtimes (liste aussi Docker Engine via cri-dockerd et MCR) | confirmé |

# Audit du contenu d’origine (45 leçons)

Bilan : 144 points examinés ; 90 confirmés, 11 précisés, 18 corrigés, 25 non relus (notions de référence stables, signalées comme telles dans les tableaux).

Méthode : chaque fait daté ou chiffré, chaque commande, chaque sortie affichée et chaque valeur par défaut est confronté à une source officielle (documentation du projet, blog officiel, page de manuel, RFC, liste du noyau). Les corrections sont appliquées par `fixes.py` ; le texte anglais d’une phrase corrigée retombe en français jusqu’à la passe de traduction.

## Ch1 Histoire et contexte

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| histoire | Borg adopte les conteneurs Linux au milieu des années 2000 ; Omega | kubernetes.io/blog, 10 Years of Kubernetes | confirmé |
| histoire | Web, Bigtable, Spanner, MapReduce tournent en conteneurs sous Borg | kubernetes.io/blog, Borg: The Predecessor to Kubernetes (2015) | confirmé |
| histoire | « Borg est resté secret jusqu’à avril 2015 » | idem : l’article EuroSys d’avril 2015 décrit Borg en détail, rien n’établit qu’il était secret | corrigé |
| histoire | E-mail de Rohit Seth en 2006 (citation exacte) | 10 Years of Kubernetes | confirmé |
| histoire | « Ce travail a donné les cgroups » | LWN (2006, 2007) : patch repris par Paul Menage, renommé control groups en 2007 ; entrée dans Linux 2.6.24 (janvier 2008) | précisé |
| histoire | PyCon mars 2013, Solomon Hykes, intervention courte | 10 Years of Kubernetes (lightning talk de 5 minutes) | confirmé |
| histoire | Automne 2013, les huit noms de l’équipe, prototype 2013 | idem | confirmé |
| histoire | Premier commit 6 juin 2014 : 250 fichiers, 47 501 lignes Go/bash/markdown | idem | confirmé |
| histoire | Annonce le 10 juin 2014 par Eric Brewer à DockerCon | idem | confirmé |
| histoire | Communauté surtout Google et Red Hat ; v1.0 le 21 juillet 2015 ; don à la CNCF | idem | confirmé |
| histoire | Alloc → pod, Services, labels contre Jobs, une IP par pod | Borg: The Predecessor to Kubernetes | confirmé |
| aujourd’hui | Premier projet accepté et premier diplômé de la CNCF, 6 mars 2018 ; critères | cncf.io, annonce du 6 mars 2018 | confirmé |
| aujourd’hui | « Se déplace d’un fournisseur à l’autre sans réécriture » | affirmation trop large | précisé (éléments propres au fournisseur à adapter) |
| aujourd’hui | 88 474 contributeurs, plus de 8 000 entreprises, deuxième projet open source | 10 Years of Kubernetes | confirmé |
| aujourd’hui | Au départ, seul Docker Engine était pris en charge | kubernetes.io/blog, Dockershim: The Historical Context | confirmé |
| aujourd’hui | Dockershim retiré en 1.24 (mai 2022) ; code des clouds retiré en 1.31, environ 1,5 million de lignes | 10 Years of Kubernetes ; Historical Context | confirmé |
| aujourd’hui | 1 an de support depuis 1.19 (août 2020) ; 3 versions par an depuis avril 2021 | 10 Years of Kubernetes | confirmé |
| aujourd’hui | Ce que Kubernetes n’est pas | kubernetes.io, Overview | confirmé |
| pourquoi | « démarre en une fraction de seconde », « démarrent en un instant » | absent des sources | corrigé |

## Ch2 Les bases

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| processus | Sortie de `ps -eo pid,cmd \| grep java` sans la ligne du grep lui-même | ps(1) : le processus grep apparaît aussi dans la liste | corrigé : `pgrep -a java` (pgrep(1) : -a affiche la ligne de commande complète, pgrep ne se liste jamais lui-même ; format « PID commande » vérifié avec procps-ng 4.0.4) |
| processus | « des centaines ou des milliers de fois par seconde » | aucun chiffre sourcé, dépend de l’ordonnanceur et de la charge | corrigé (sans chiffre) |
| processus | PID 1, souvent systemd ; strace -p ; strace -c | systemd(1), strace(1) | non relu (notion de référence) |
| ip-ports | Ports 0 à 65535 ; 443 HTTPS, 22 SSH, 5432 PostgreSQL | registre IANA des ports | non relu (notion de référence) |
| ip-ports | Ports < 1024 privilégiés | ip(7) : ports privilégiés, CAP_NET_BIND_SERVICE requise | confirmé |
| ip-ports | Poignée de main TCP en trois messages ; QUIC sur UDP ; MTU Ethernet 1500 | RFC 9293, RFC 9000, RFC 894 | non relu (notion de référence) |
| ip-ports | Plages privées 10/8, 172.16/12, 192.168/16 | RFC 1918 | non relu (notion de référence) |
| dns | Types A, AAAA, CNAME, MX, TXT ; TTL en secondes | RFC 1035, RFC 3596 | non relu (notion de référence) |
| dns | 13 noms de serveurs racine, a à m, chacun réparti sur de nombreuses machines | root-servers.org (13 lettres, 2 046 instances) | confirmé |
| dns | CoreDNS, DNS du cluster | kubernetes.io, Using CoreDNS for Service Discovery (implémentation par défaut) | confirmé |
| nat | NAPT / PAT ; redirection de port ; `docker run -p` = DNAT | RFC 3022 ; docs.docker.com, Packet filtering and firewalls | non relu (notion de référence), vérifié au chapitre Réseau des conteneurs |
| nat | netfilter, iptables, nftables ; conntrack | netfilter.org | non relu (notion de référence) |

## Ch3 Fondamentaux

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| conteneur-ou-vm | « démarre entre une fraction de seconde et quelques secondes » | absent des sources | corrigé (lancer un conteneur = lancer un processus) |
| conteneur-ou-vm | Firecracker, micro-VM KVM, AWS Lambda, démarrage en une fraction de seconde | firecracker-microvm.github.io (KVM, Lambda, démarrage < 125 ms) | confirmé |
| conteneur-ou-vm | « Kata Containers, qui lance chaque conteneur dans une micro-VM » | katacontainers.io : machines virtuelles légères, noyau dédié ; un par conteneur non établi | précisé |
| conteneur-ou-vm | Une quarantaine de capabilities ; profil seccomp par défaut, plusieurs dizaines d’appels bloqués dont kexec_load et reboot | docs.docker.com, Seccomp security profiles (environ 44 appels sur plus de 300) ; capabilities(7) | confirmé |
| conteneur-ou-vm | Docker Desktop fait tourner une VM Linux | docs.docker.com, FAQ Docker Desktop (une VM, même sous Linux) | confirmé |
| conteneur-ou-vm | live-restore garde les conteneurs en vie quand dockerd s’arrête | docs.docker.com, Live restore | confirmé (le rôle du shim n’y est pas décrit : non relu) |
| conteneur-ou-vm | `ps -eo pid,cmd \| grep "nginx: master"` sans la ligne du grep | ps(1) | corrigé : `pgrep -af "nginx: master"` |
| conteneur-ou-vm | Repères chroot 1979, jails 2000, Zones 2005, LXC 2008, Docker 2013 | — | non relu (repères historiques) |
| namespaces | Sortie de `unshare --pid --fork --mount-proc bash` puis `ps` : bash PID 1, ps PID 8 | exécuté sur Ubuntu 24.04 (le .bashrc lance quelques processus, d’où le 8 ; avec `bash --norc`, ps a le PID 2) | confirmé |
| namespaces | PID 1 ne reçoit que les signaux pour lesquels il a un gestionnaire ; mort du PID 1 = SIGKILL à tout le namespace ; orphelins rattachés au PID 1 | pid_namespaces(7) | confirmé |
| namespaces | Namespace time apparu avec Linux 5.6, CLOCK_MONOTONIC et CLOCK_BOOTTIME | kernelnewbies, Linux 5.6 ; time_namespaces(7) | confirmé |
| namespaces | Docker n’active pas le user namespace par défaut | docs.docker.com, Isolate containers with a user namespace | confirmé |
| namespaces | hostUsers: false | kubernetes.io, User Namespaces | non relu (notion de référence) |
| cgroups | cgroup v1 en maintenance depuis 1.31, déprécié en 1.35, kubelet refuse de démarrer par défaut (failCgroupV1) | kubernetes.io, About cgroup v2 (v1.35) ; blog du 6 octobre 2026 | confirmé |
| cgroups | memory.max 2147483648 pour -m 2g ; cpu.max « 150000 100000 » pour --cpus 1.5 ; code 137 = 128 + 9 | calcul (2 × 1024³ ; période 100 ms) | confirmé |
| cgroups | cpu.weight de 1 à 10000, 100 par défaut ; cpu.max et période 100 ms ; nr_throttled, throttled_usec ; memory.high sans OOM, memory.max avec ; memory.oom.group ; memory.events | docs.kernel.org, Control Group v2 | confirmé |
| cgroups | Seuil d’éviction par défaut memory.available < 100Mi | kubernetes.io, Node-pressure Eviction | confirmé |
| cgroups | « évince d’abord les pods qui dépassent le plus leurs requests, en général les BestEffort » | idem : classement par dépassement des requests, puis priorité, puis ampleur ; la QoS n’est pas un critère | précisé |
| cgroups | MaxRAMPercentage 25 % par défaut | documentation de la commande java | non relu (notion de référence) |

## Ch4 Images

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| couches | « l’ID d’image affiché par docker images est l’empreinte de la configuration » | docs.docker.com, containerd image store (par défaut sur les nouvelles installations depuis Docker Engine 29) ; moby/moby PR 45948 (ID = empreinte de l’index ou du manifeste) | précisé (vrai pour l’ancien stockage seulement) |
| couches | lowerdir, upperdir, workdir, merged ; copy-up du fichier entier ; whiteout et répertoire opaque ; snapshotter overlayfs avec containerd | docs.docker.com, OverlayFS storage driver | confirmé |
| couches | `.wh.<nom>` et `.wh..wh..opq` dans les archives de couches | OCI image-spec, layer.md | non relu (notion de référence) |
| dockerfile-cache | Clé de RUN = texte de la commande ; invalidation en cascade | docs.docker.com, Build cache invalidation | confirmé |
| dockerfile-cache | « pour COPY, la clé dépend du contenu des fichiers » | idem : empreinte calculée sur les fichiers (la doc parle de métadonnées), mtime exclue | précisé |
| dockerfile-cache | Un ARG invalide le cache | idem (« Build arguments do result in cache invalidation ») | confirmé |
| dockerfile-cache | BuildKit par défaut depuis Docker 23 | docker/cli, deprecated.md v23.0.0 (« now uses BuildKit by default ») ; moby v23.0.0 | confirmé |
| dockerfile-cache | Montages cache et secret ; --cache-to type=registry,mode=max | docs.docker.com, Cache storage backends | non relu (notion de référence) |
| registres | imagePullPolicy par défaut : IfNotPresent, sauf `:latest` ou sans tag (Always), digest (IfNotPresent) | kubernetes.io, Images | confirmé |
| registres | Sorties de `docker push` (« Layer already exists », « Pushed », « digest: … size: … ») et `docker pull` (« Already exists », « Pull complete ») | format de l’ancien stockage d’images ; non revérifié avec le stockage containerd | non relu ; sortie de pull marquée « extrait » |
| registres | Docker Hub limite les pulls anonymes | docs.docker.com, Docker Hub usage (100 pulls par 6 h et par adresse IP) | confirmé |
| registres | OCI 1.1 referrers ; tags immuables | — | non relu (notion de référence) |

## Vérifications exécutées (Docker Engine 29.9.3, containerd image store, iptables 1.8.10)

Un démon Docker a été lancé dans l’environnement de travail, avec une image de test construite localement (aucun accès à Docker Hub, donc pas de test de push ni de pull).

| Leçon | Ce qui est affiché dans le cours | Résultat réel | Statut |
|---|---|---|---|
| publier-port | `iptables -t nat -L DOCKER -n` : colonnes resserrées, `tcp` | colonnes alignées ; avec -n, iptables affiche le protocole en chiffre (`6`) | corrigé (sortie exacte + commentaire 6 = TCP) |
| publier-port | `docker port web` après -P : `80/tcp -> 0.0.0.0:32768` | `80/tcp -> 0.0.0.0:32769` (port libre choisi au hasard) | confirmé (une ligne `[::]` s’ajoute si l’IPv6 est actif) |
| bridge-veth | `-A POSTROUTING -s 172.17.0.0/16 ! -o docker0 -j MASQUERADE` | identique | confirmé |
| bridge-veth | docker0 : 172.17.0.0/16, passerelle 172.17.0.1 | identique | confirmé |
| bridge-veth | `getent hosts api` → `172.18.0.2      api` ; DNS intégré 127.0.0.11 | identique ; resolv.conf : `nameserver 127.0.0.11` | confirmé |
| bridge-veth | Pas de résolution par nom sur le bridge par défaut | `getent hosts web` échoue (code 2) | confirmé |
| cgroups | `docker inspect -f '{{.State.OOMKilled}} {{.State.ExitCode}}'` → `true 137` | identique | confirmé |
| cgroups (exercice) | `-m 256m` → `268435456` | identique | confirmé |
| couches (exercice) | `docker diff` après création de /tmp/test : « une ligne A /tmp/test » | deux lignes : `C /tmp` et `A /tmp/test` | corrigé |
| couches | ID d’image = empreinte de l’index avec le stockage containerd | `docker image inspect` : Id = digest du descripteur `application/vnd.oci.image.index.v1+json` | confirmé (correction du chapitre 4) |
| conteneur-ou-vm | Le conteneur est un processus visible depuis l’hôte (`pgrep -af`), `docker top` | `pgrep -af /usr/bin/web` liste le processus avec son PID hôte | confirmé |

## Ch5 Réseau des conteneurs

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| publier-port | Docker et ufw incompatibles : le trafic publié est détourné dans la table nat avant INPUT | docs.docker.com, Packet filtering and firewalls | confirmé |
| publier-port | Chaîne DOCKER-USER, évaluée avant les règles de Docker | `iptables -S` sur Docker 29 : `-A FORWARD -j DOCKER-USER` avant `DOCKER-FORWARD` | confirmé |
| publier-port | Accès routé direct aux ports non publiés bloqué | `iptables -S` : `-A DOCKER ! -i docker0 -o docker0 -j DROP` | confirmé |
| publier-port | Publication par défaut sur toutes les adresses de l’hôte (0.0.0.0 et [::]), « insecure by default » | docs.docker.com, Port publishing | confirmé |
| publier-port | docker-proxy, userland-proxy: false | docs.docker.com | non relu (notion de référence) |
| bridge-veth | enable_icc ; bip ; --link « legacy » ; pas de résolution par nom sur le bridge par défaut | docs.docker.com, Bridge network driver | confirmé |
| bridge-veth | MTU 1500 sur le bridge par défaut | `docker network inspect bridge` sur Docker 29 : com.docker.network.driver.mtu = 1500 | confirmé |
| bridge-veth | br_netfilter | — | non relu (notion de référence) |

## Ch6 Kubernetes

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| plan-de-controle | Base etcd limitée à 2 Gio par défaut (--quota-backend-bytes) | etcd.io, System limits (2 GiB par défaut, 8 GiB maximum conseillé) | confirmé |
| plan-de-controle | Compactage et défragmentation | etcd.io, Maintenance | confirmé |
| plan-de-controle | Exercice kind : « prêt en une à deux minutes » | durée non sourcée | corrigé |
| reconciliation | Nœud injoignable après 50 s | kube-controller-manager : --node-monitor-grace-period, 50s par défaut | confirmé |
| reconciliation | Bail renouvelé « toutes les 10 secondes environ » | kubernetes.io, Leases et Nodes : le mécanisme est décrit, pas l’intervalle | précisé (chiffre retiré) |
| reconciliation | Tolérance de 300 s puis éviction ; DaemonSet sans limite | Taints and Tolerations ; Nodes (5 minutes entre Unknown et la première éviction) | confirmé |
| reconciliation | « Kubernetes recrée aussitôt les pods manquants » (carte) | contredit par le délai de 5 minutes de l’étape précédente | corrigé |
| pods | Redimensionnement CPU/mémoire sans recréer le pod, stable en 1.35, sous-ressource resize | kubernetes.io/blog, 19 décembre 2025 ; KEP-1287 | confirmé |
| pods | Sidecars natifs stables en 1.33 (init container restartPolicy: Always), démarrent avant et s’arrêtent après, sondes possibles | kubernetes.io, Sidecar Containers ; blog v1.33 | confirmé |
| charges | backoffLimit 6 par défaut | kubernetes.io, Jobs | confirmé |
| scheduler | Sortie de `kubectl describe pod` : événement sur deux lignes sans colonnes | format réel de kubectl describe : tableau Type / Reason / Age / From / Message | corrigé (marqué « extrait ») |
| scheduler | Filtrer, noter, binding | kubernetes.io, Kubernetes Scheduler | confirmé |
| scheduler | Limits seules → requests égales aux limits | kubernetes.io, Resource Management for Pods and Containers | confirmé |
| scheduler | MostAllocated tasse les pods ; LeastAllocated par défaut ; taint control-plane | kubernetes.io, Resource Bin Packing (le défaut n’y est pas écrit) | non relu pour le défaut et le taint |

## Ch7 Exposer

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| services | iptables reste le mode par défaut de kube-proxy | kubernetes.io, Virtual IPs and Service Proxies (1.37 : iptables par défaut, nftables plus tard) | confirmé |
| services | nftables GA depuis la 1.33 | kubernetes.io/blog, Kubernetes v1.33 Octarine | confirmé |
| services | IPVS déprécié depuis la 1.35, « retrait prévu pour la 1.40 » | Virtual IPs and Service Proxies : désactivé par défaut en 1.40, retiré en 1.43 | corrigé |
| services | EndpointSlice : 100 adresses au plus par défaut ; conditions ready, serving, terminating | kubernetes.io, EndpointSlices | confirmé |
| services | Action preStop sleep stable depuis la 1.34 | KEP-3960 (alpha 1.29, beta 1.30, stable 1.34) | confirmé |
| services | trafficDistribution: PreferClose | blog v1.33 (GA) | confirmé |
| services | NodePort 30000–32767 ; LoadBalancer avec NodePort par défaut (allocateLoadBalancerNodePorts) ; ExternalName = CNAME ; délai de grâce 30 s | kubernetes.io, Service ; Pod Lifecycle | confirmé |
| ingress | Ingress NGINX : maintenance jusqu’en mars 2026, puis plus de version, de correctif ni de correctif de sécurité | kubernetes.io/blog, Ingress NGINX Retirement (11 novembre 2025) | confirmé |
| ingress | Gateway API v1.0 le 31 octobre 2023 ; Gateway, GatewayClass, HTTPRoute en v1 | kubernetes.io/blog, Gateway API v1.0: GA Release (31 octobre 2023) | confirmé |
| reseau-pods | resolv.conf d’un pod : domaines de recherche, ndots:5 | kubernetes.io, DNS for Services and Pods (l’exemple de la doc utilise 10.32.0.10 ; 10.96.0.10 est l’adresse par défaut avec kubeadm et kind) | confirmé |

## Ch8 Configurer et stocker

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| config-secrets | `Y2hhbmdlLW1l` décodé donne `change-me` | `echo -n change-me \| base64` | confirmé |
| config-secrets | ConfigMap limitée à 1 Mio ; fichiers montés mis à jour, variables non ; subPath jamais mis à jour ; immutable | kubernetes.io, ConfigMaps | confirmé |
| config-secrets | Secret non chiffré dans etcd par défaut (base64), monté en tmpfs, envoyé aux seuls nœuds concernés | kubernetes.io, Secrets | confirmé |
| stockage | Sortie de `kubectl get pvc,pv` réduite à quatre colonnes | kubectl affiche d’autres colonnes (ACCESS MODES, STORAGECLASS…) et un tableau par type | précisé (marqué « extrait ») |
| stockage | reclaimPolicy Delete par défaut en provisionnement dynamique ; ReadWriteOncePod (stable 1.29) | kubernetes.io, Persistent Volumes | confirmé |
| stockage | WaitForFirstConsumer | kubernetes.io, Storage Classes | non relu (notion de référence) |

## Ch9 Ressources et mise à l’échelle

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| autoscaling | Formule ⌈réplicas × usage / cible⌉ ; 15 s ; tolérance 10 % ; pods sans métrique ou pas prêts comptés à 0 % à la hausse | kubernetes.io, Horizontal Pod Autoscaling | confirmé |
| autoscaling | Hausse : doubler ou +4 pods toutes les 15 s, la plus grande des deux ; baisse : fenêtre de 300 s | idem (comportement par défaut) | confirmé |
| autoscaling | Cluster Autoscaler : nœud retiré sous 50 % de requests pendant 10 minutes | kubernetes/autoscaler, FAQ | confirmé |
| autoscaling | Sortie de `kubectl get hpa` : alignement approximatif, colonne AGE absente | format de kubectl (colonnes alignées, AGE en dernier) | corrigé |
| autoscaling | 3 pods à 90 % → 5 pods ; puis 54 % chacun | calcul (⌈3 × 90 / 60⌉ = 5 ; 3 × 90 / 5 = 54) | confirmé |
| requests-limits | « BestEffort évincés en premier, Guaranteed en dernier » | Node-pressure Eviction : classement par dépassement des requests puis priorité ; la QoS n’est pas le critère | précisé (texte et quiz) |
| requests-limits | Mi = 1 048 576 octets, M = 10⁶ ; 250m = un quart de CPU | kubernetes.io, Resource Management for Pods and Containers | confirmé |
| requests-limits | Classes de QoS ; ResourceQuota impose de déclarer requests/limits | kubernetes.io, Pod QoS, Resource Quotas | non relu (notion de référence) |
| autoscaling-avance | Modes VPA : la liste omettait InPlace, le défaut (Recreate) et la dépréciation d’Auto | kubernetes/autoscaler, VPA quickstart | précisé |
| autoscaling-avance | Champs bootstrapServers, consumerGroup, topic, lagThreshold ; descente à zéro | keda.sh, Apache Kafka scaler | confirmé |

## Ch10 Déployer sans casser

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| sondes | Détection de Kubernetes par Spring Boot via les variables *_SERVICE_HOST et *_SERVICE_PORT | docs.spring.io, Deploying to the Cloud | confirmé |
| cycle-de-vie | server.shutdown=graceful activé par défaut depuis Spring Boot 3.4 | spring-boot v3.4.0-M3 (« Enable graceful shutdown by default ») ; docs.spring.io, Graceful Shutdown | confirmé |
| rolling-update | Sortie `deployment.apps/web image updated` | kubernetes.io, Deployments | confirmé |
| sondes | Valeurs par défaut des sondes (10 s, 1 s, 3, 1) ; codes 200–399 ; startup 30 × 10 = 300 s ; redémarrages 10 s doublés jusqu’à 5 min, remis à zéro après 10 min | kubernetes.io, Configure Probes ; Pod Lifecycle | confirmé |
| rolling-update | maxSurge / maxUnavailable 25 % (arrondi supérieur / inférieur) ; progressDeadlineSeconds 600 ; revisionHistoryLimit 10 ; pas d’annulation automatique | kubernetes.io, Deployments | confirmé |
| cycle-de-vie | Délai de grâce 30 s, preStop compris ; phase Running | kubernetes.io, Pod Lifecycle ; Termination of Pods | confirmé |
| haute-dispo | PDB, drain, cordon | kubernetes.io, Disruptions ; Safely Drain a Node | non relu (notion de référence) |

## Ch11 Exploiter et dépanner

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| diagnostiquer | Événement FailedScheduling affiché sans colonnes | format de kubectl describe (Type, Reason, Age, From, Message) | corrigé (marqué « extrait ») |
| diagnostiquer | `kubectl get pod` sans AGE, RESTARTS « 5 » | kubectl affiche AGE et, depuis la 1.22, l’âge du dernier redémarrage (« 5 (32s ago) ») | corrigé |
| diagnostiquer | Bloc Last State / Reason / Exit Code mal aligné | format de kubectl describe | corrigé (marqué « extrait ») |
| observabilite | Ligne Micrometer avec seulement status et uri, valeur entière | Spring Framework, Observability : clés error, exception, method, outcome, status, uri ; compteurs Prometheus en flottant | corrigé (marqué « extrait ») |
| observabilite | Rotation des logs : 10 Mio, 5 fichiers par conteneur | kubernetes.io, Logging Architecture | confirmé |
| administrer | Trois versions mineures maintenues (1.37, 1.36, 1.35) ; kubelet jamais plus récent que l’API server, jusqu’à trois mineures de retard | kubernetes.io, Version Skew Policy | confirmé |
| administrer | Commande etcdctl snapshot save avec les certificats kubeadm | kubernetes.io, Operating etcd clusters | non relu (notion de référence) |

## Ch12 Sécuriser et Ch13 Aller plus loin

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| chaine-confiance | ValidatingAdmissionPolicy en CEL, sans vérification de signature ; Kyverno verifyImages | kubernetes.io, Validating Admission Policy ; kyverno.io | non relu (notion de référence) |
| pod-securite | Trois niveaux privileged / baseline / restricted ; modes enforce (refus), audit (annotation du journal d’audit), warn (avertissement) ; label pod-security.kubernetes.io/<mode> | kubernetes.io, Pod Security Admission | confirmé |
| rbac | Sorties `yes` / `no` de kubectl auth can-i ; 403 Forbidden | kubernetes.io, RBAC | non relu (notion de référence) |
| service-mesh | Mode ambient d’Istio GA en 1.24 (7 novembre 2024), ztunnel par nœud, waypoints L7 ; PERMISSIVE par défaut, STRICT = mTLS seulement | istio.io, Ambient GA ; Security concepts | confirmé |
| service-mesh | Format SPIFFE des identités ; API networking.istio.io/v1 | istio.io | non relu (notion de référence) |
| operateurs | CloudNativePG : kind Cluster, groupe postgresql.cnpg.io/v1 | cloudnative-pg.io | non relu (notion de référence) |

## Glossaire

| Entrée | Affirmation | Source | Statut |
|---|---|---|---|
| orchestrateur | « Apache Mesos en est un autre » | attic.apache.org : Mesos retiré en août 2025, déplacé dans l’Attic en octobre 2025 | corrigé |
| cncf | « héberge Kubernetes depuis 2015 » | 10 Years of Kubernetes (don annoncé avec la v1.0, juillet 2015) ; annonce CNCF du 6 mars 2018 | précisé |
| createurs, v1, dockershim, borg | dates et noms | 10 Years of Kubernetes ; Borg: The Predecessor to Kubernetes | confirmé |

## Correction trouvée en préparant le chapitre 1

| Leçon | Affirmation | Source | Statut |
|---|---|---|---|
| reseau-pods | « le kubelet appelle le plugin CNI » (texte et quiz) | kubernetes.io, Network Plugins : c’est le moteur de conteneurs qui charge et appelle les plugins CNI ; le kubelet n’en a plus la charge depuis la 1.24 | corrigé |

# Réécriture chapitre par chapitre (méthode PID 1)

Chaque leçon reçoit son cours détaillé (une section par étape, cas concret, idées reçues, animation, résumé) ; chaque affirmation est vérifiée et consignée dans le tableau « Docked — Vérification sourcée », une feuille par chapitre.

## Ch1 Histoire et contexte (3 leçons)

50 affirmations : 44 confirmées, 1 précisée, 5 corrigées. Détail dans la feuille « Ch1 Histoire ».
Corrections propres à la réécriture : « voient le succès de Docker » retiré (non sourcé) ; éditeurs des distributions retirés (non vérifiés) ; runtime de bas niveau « runc ou crun » ; la leçon « Le réseau des pods » disait que le kubelet appelle le plugin CNI (corrigé : c’est le moteur de conteneurs).

## Ch2 Les bases (4 leçons)

53 affirmations : 39 confirmées, 10 précisées, 4 corrigées. Détail dans la feuille « Ch2 Les bases ».
Contre-relecture après rédaction : chaque source de la feuille a été ouverte ; elle a ajouté 3 lignes (plantage d’un thread, « proto dhcp » retiré car absent d’ip-route(8), état D).
Sorties exécutées en direct : head/od et file sur /usr/bin/ls, /proc/$$/status, strace -c, pgrep -a, ip -4 -br addr et ip route (netns), ss -ltn, /proc/sys/net/ipv4/ip_local_port_range, getent hosts dans un réseau Docker, iptables -t nat -S DOCKER après docker run -p 8080:80 (Docker 29.9.3).
Corrections : example.fr (non réservé) remplacé par example.com, réservé par la RFC 2606 ; Linux choisit les ports clients entre 32768 et 60999, pas dans la plage 49152–65535 de la RFC 6335 ; domaines de recherche d’un pod : <namespace>.svc.cluster.local, svc.cluster.local, cluster.local.
Précisions : limite des ports < 1024 réglable (ip_unprivileged_port_start) ; DOCKER-USER n’existe qu’avec le pare-feu iptables de Docker ; mémoire d’un autre processus lisible par un débogueur autorisé ; « Connection refused » = paquet RST ; ordre /etc/hosts puis DNS fixé par nsswitch.conf.

## Ch3 Fondamentaux (3 leçons)

63 affirmations : 45 confirmées, 10 précisées, 8 corrigées. Détail dans la feuille « Ch3 Fondamentaux ». Chaque source citée a été ouverte pendant le travail ; texte relu après rédaction.
Tests réels (Linux 6.18, Docker 29.9.3, runc 1.5.3, hôte en cgroup v1) : docker top et ps, NSpid, parent containerd-shim et absence de runc, lsns, nsenter, ip netns neuf (lo DOWN), mountinfo d’un conteneur, unshare --pid, SIGTERM ignoré puis SIGKILL accepté par un PID 1 sans gestionnaire, kill -9 du PID 1 qui arrête tout le conteneur (code 137), docker exec dans les mêmes namespaces, --init (docker-init), capabilities (14) et seccomp (mode 2), OOM à 256 Mio (OOMKilled true, 137, dmesg), limites -m 256m --cpus 1.5 lues dans les cgroups.
Corrections : sortie nginx non vérifiable remplacée par des sorties réelles ; sortie d’unshare (ps a le PID 2) ; IPC = System V IPC et files POSIX, pas la mémoire partagée POSIX ; retirés car non sourcés : dates historiques, chiffres de démarrage et de taille, EPT/NPT, virtio, KSM, CDS/CRaC, CPU Manager, kubepods, kubectl exec via CRI.
Précisions : PID 1 ignore aussi les signaux de l’hôte sauf SIGKILL et SIGSTOP ; live-restore désactivé par défaut ; Firecracker < 125 ms ; exemple /etc/subuid de la doc Docker (231072:65536) ; user namespaces stables en 1.36 ; ordre d’éviction (dépassement des requests, priorité, ampleur).

## Ch4 Images (3 leçons)

57 affirmations : 39 confirmées, 9 précisées, 9 corrigées. Détail dans la feuille « Ch4 Images ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (Docker 29.9.3 avec stockage containerd, BuildKit via buildx 0.39, registre distribution 2.8.2 installé en local, base busybox importée faute d’accès à Docker Hub) : docker history et RootFS.Layers, image ls --tree (21,2 Mo de contenu malgré un rm de 20 Mo), options OverlayFS d’un conteneur, copy-up de app.conf, whiteout 0,0, docker diff, volume, cache CACHED, ordre naïf (3,2 s rejouées), touch sans effet, ARG qui invalide, montage de cache persistant et absent de l’image, --target, .dockerignore (30,01 Mo → 91 o), secret absent de l’image, # syntax qui exige Docker Hub, push/pull (Layer already exists, Mounted from), journal HTTP du registre, tag déplacé et digest stable, index OCI, latest introuvable.
Corrections : sorties push, pull et history inventées remplacées par des sorties réelles ; « RepoDigests vide avant push » faux avec le stockage containerd ; tag maven:3.9-eclipse-temurin-21 remplacé par 3.10 (le tag maintenu), aussi dans fixes.py ; retirés car non relus : docker system df, go-offline et plugins, jlink, tag@digest, liste de registres et d’outils.

## Ch5 Réseau des conteneurs (2 leçons)

36 affirmations : 28 confirmées, 4 précisées, 4 corrigées. Détail dans la feuille « Ch5 Réseau ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (Docker 29.9.3, iptables, conntrack, ethtool ; un namespace réseau « cli » en 10.99.0.2 joue une autre machine) : --network none, paires veth et peer_ifindex, bridge link et fdb, ping et ARP entre conteneurs, routes du conteneur, MASQUERADE, ip_forward et FORWARD DROP, réseau shop et DNS 127.0.0.11 (ExtServers), alias réseau, isolation entre réseaux, enable_icc=false, DNAT (-S et -L), docker-proxy, curl depuis le client, conntrack -L, règle INPUT contournée, DOCKER-USER sur le port 80, -p 127.0.0.1, accès routé direct refusé, EXPOSE sans publication, -P.
Corrections : sortie iptables -L (prot 6) et règle DNAT réelles ; retirés car non sourcés : br_netfilter obligatoire, userland-proxy false, « seul le premier paquet passe par le NAT », effet d’une table conntrack saturée, noms de plugins CNI.

## Ch6 Kubernetes (6 leçons)

59 affirmations : 43 confirmées, 10 précisées, 6 corrigées. Détail dans la feuille « Ch6 Kubernetes ». Chaque source citée a été ouverte ; texte relu après rédaction.
Cluster de test : k3s v1.37.2+k3s1 (Kubernetes 1.37, la version courante d’après kubernetes.io/releases), un nœud, containerd 2.3.7. L’hôte est en cgroup v1 : kubelet lancé avec fail-cgroupv1=false et containerd avec restrict_oom_score_adj, faute de quoi aucun pod ne démarre ; images de test importées à la main (Docker Hub inaccessible).
Tests réels : get nodes, kube-system, kubectl -v=6, auth can-i, api-versions, watch brut, crictl ps, Lease de nœud renouvelé toutes les 10 s, events, apply/unchanged/dry-run, explain, label, diff, generation/observedGeneration, tolérances 300 s ajoutées, pod supprimé puis remplacé, scale, pod à init + sidecar natif + 2 conteneurs (localhost, volume partagé, image pause), ajout de conteneur refusé, resize en place sans redémarrage, StatefulSet (ordre, PVC, DNS par pod, remplacement, réduction sans perte de PVC), DaemonSet et ses tolérances, Job réussi et Job en BackoffLimitExceeded, CronJob avec timeZone, FailedScheduling (cpu, selector, taint), préemption par PriorityClass.
Corrections : la liste des pods de kube-system dépend de l’installation (k3s n’a ni pod etcd ni pod apiserver) ; retirés car non sourcés : informers, lots 1-2-4, passe périodique, emptyDir mémoire, shareProcessNamespace, plugins du scheduler, taint du plan de contrôle, noms d’opérateurs et d’outils GitOps.

## Ch7 Réseau Kubernetes (4 leçons)

35 affirmations : 26 confirmées, 8 précisées, 1 corrigée. Détail dans la feuille « Ch7 Réseau K8s ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (k3s 1.37.2 : Flannel VXLAN, kube-proxy iptables, CoreDNS, ServiceLB, Traefik avec Ingress et Gateway API v1.6.3) : podCIDR, conflist CNI, cni0 et flannel.1 (port 8472, MTU 1350), Corefile, resolv.conf d’un pod, Service ClusterIP et EndpointSlice, règles KUBE-SVC avec probabilités, 6 appels répartis, pod non prêt (ready=false), remplacement d’un pod, NodePort, headless, LoadBalancer, Ingress par hôte et chemin avec TLS, 404 pour un hôte inconnu, Ingress d’une classe sans contrôleur, Gateway et HTTPRoute (en-tête, 180/20 sur 200 requêtes), allowedRoutes (NotAllowedByListeners), ReferenceGrant (RefNotPermitted puis OK).
Ajouts et précisions : retrait d’Ingress NGINX en mars 2026 ; statut des modes de kube-proxy en 1.37 (ipvs obsolète) ; Gateway API v1.0 du 31 octobre 2023 ; seuls les produits testés (Flannel, Traefik) sont nommés.

## Ch8 Configuration et stockage (2 leçons)

24 affirmations : 18 confirmées, 6 précisées, 0 corrigée. Détail dans la feuille « Ch8 Config et stockage ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (k3s 1.37.2, local-path) : ConfigMap en variable, envFrom, volume (liens ..data), mise à jour du fichier en 86 s, variable et subPath jamais mis à jour, ConfigMap immutable refusant une modification, Secret en base64, montage tmpfs, mot de passe retrouvé en clair dans la base SQLite de k3s (chiffrement désactivé), PVC Pending (WaitForFirstConsumer) puis Bound, données conservées après recréation du pod, PV local lié au nœud, agrandissement refusé, PVC Terminating (pvc-protection), Delete qui efface PV et dossier, Retain qui laisse le PV Released et les données.

## Ch9 Ressources et autoscaling (4 leçons)

27 affirmations : 21 confirmées, 6 précisées, 0 corrigée. Détail dans la feuille « Ch9 Ressources ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (k3s 1.37.2 avec metrics-server, nœud de 2 CPU et 8 Gio, hôte en cgroup v1) : describe node (Allocatable = capacité, requests allouées), kubectl top node et pod, boucle limitée à 250m (cfs_quota_us 25000, shares 102, 815 freinages sur 815 périodes), OOMKilled code 137 avec 3 redémarrages, classes Guaranteed, Burstable et BestEffort et leurs dossiers cgroup, LimitRange (valeurs par défaut injectées, pod refusé au-delà du max), ResourceQuota (Deployment de 12 réplicas limité à 5 pods, exceeded quota), anti-affinité requise (second réplica Pending), HPA 1 → 3 → 6 puis retour à 1 au bout d’environ 300 s, HPA sans request CPU (missing request for cpu).
Non testés, faute d’accès aux registres : VPA et KEDA, présentés d’après leur documentation et signalés comme tels dans le cours.
Corrections et précisions : ordre d’éviction (dépassement des requests, priorité, ampleur) au lieu de « BestEffort en premier » ; « environ 54 % chacun » explicité (3 × 90 % = 270 %, réparti sur 5 pods ; d’abord classé à tort comme chiffre fictif) ; « pas de limit CPU » présenté comme une option ; Cluster Autoscaler et Karpenter raisonnent sur les requests ; modes InPlace et Auto obsolète du VPA ; pas de descente à zéro avec un déclencheur CPU ou mémoire dans KEDA.

## Ch10 Déployer sans casser (5 leçons)

34 affirmations : 29 confirmées, 4 précisées, 1 corrigée. Détail dans la feuille « Ch10 Déployer ». Chaque source citée a été ouverte ; pour Kubernetes et Spring Boot, les sources Markdown et AsciiDoc des sites officiels ont été lues directement sur GitHub. Texte relu après rédaction.
Tests réels (k3s 1.37.2) : readiness exec (sortie et retour dans l’EndpointSlice, RESTARTS 0), liveness (Killing, will be restarted), valeurs par défaut d’une sonde, startup probe (budget de 30 s tenu, budget de 10 s dépassé en boucle, aucune liveness pendant le démarrage), Deployment à 4 réplicas avec maxSurge 1 et maxUnavailable 0 (relevé des ReplicaSets toutes les 0,5 s), readiness sur un mauvais port (0 réplica disponible), image absente (ErrImageNeverPull, ProgressDeadlineExceeded, anciens pods conservés), rollout undo et son avertissement, arrêt de trois pods (sleep en PID 1 : 31,4 s ; trap TERM : 1,3 s ; preStop sleep 5 : 6,3 s), code 137 après SIGKILL, EndpointSlice ready false / serving true / terminating true, PDB minAvailable 2 avec drain (une éviction puis refus, remplaçant Pending), suppression directe non bloquée par le PDB, Kustomize base + overlay (namespace, image, réplicas, ConfigMap fusionné avec suffixe de hash, nouveau nom après modification).
Helm testé ensuite avec le client Helm 4.1.4 fourni dans l’image klipper-helm de k3s : helm create, template, install, upgrade, rollback (révision 3 « Rollback to 1 »), history, historique stocké dans des Secrets sh.helm.release.v1.*. Non testés : Argo CD et Flux ; présentés d’après leur documentation.
Correction : les groupes de sondes Spring Boot sont activés par défaut depuis la 4.0 (en 3.x, seulement sur Kubernetes). Précisions : remise à zéro du délai de relance après 10 minutes et plafond réglable depuis 1.35 (KubeletCrashLoopBackOffMax bêta) ; nouveau numéro de révision et avertissement last-applied après rollout undo ; mesures réelles du PID 1 sans gestionnaire de SIGTERM ; délais d’Argo CD (120 s) et de Flux (5 min).

## Ch11 Exploiter et dépanner (3 leçons)

28 affirmations : 22 confirmées, 5 précisées, 1 corrigée. Détail dans la feuille « Ch11 Exploiter ». Chaque source citée a été ouverte ; texte relu après rédaction.
Environnement : kubectl logs et port-forward échouaient jusque-là parce que k3s passait par le proxy HTTPS de la machine pour joindre le kubelet ; k3s relancé avec NO_PROXY pour l’adresse du nœud et les réseaux du cluster. Seuils d’éviction disque et de nettoyage d’images relâchés (disque de test à 89 % du point de vue du kubelet).
Tests réels : trois pods cassés (Pending « Insufficient memory », ImagePullBackOff avec la séquence Pulling / ErrImagePull / BackOff, sortie en code 1 avec logs --previous et « back-off 1m20s »), PVC non lié (« pod has unbound immediate PersistentVolumeClaims »), codes 143 / 137 / 1 obtenus avec kill -TERM, kill -KILL et exit 1, exec refusé faute de shell, kubectl debug avec --target (ps montre /usr/bin/web en PID 1), port-forward (hello from api), debug node (/host/etc/hostname), fichier de log sous /var/log/pods, page /metrics de prometheus_client et métrique cadvisor du kubelet, trace à deux services avec le SDK OpenTelemetry Python 1.45.2 (traceparent, même trace-id, span parent), sauvegarde puis restauration de la base SQLite de k3s (ConfigMap supprimé puis retrouvé).
Non testés : Prometheus, Loki, Grafana, agents de logs, Velero, etcdctl (k3s à un serveur n’utilise pas etcd) ; présentés d’après leur documentation.
Correction : dernières versions de Kubernetes au 29 novembre 2026 : 1.37.3, 1.36.7 et 1.35.11 (25 novembre). Précisions : STATUS qui alterne entre Error et CrashLoopBackOff ; restauration etcd avec etcdutl ; exposition explicite de /actuator/prometheus ; bibliothèques instrumentées par l’agent Java vérifiées dans sa liste (Spring Web MVC et WebFlux, JDBC, Kafka, client HTTP Java).

## Ch12 Sécuriser (4 leçons)

26 affirmations : 21 confirmées, 5 précisées, 0 corrigée. Détail dans la feuille « Ch12 Sécuriser ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (k3s 1.37.2, contrôleur NetworkPolicy intégré) : Role et RoleBinding pour l’utilisateur alice (can-i yes/no, --list, 403 Forbidden exact), jeton de ServiceAccount monté et décodé (sub, pod, durée d’un an malgré expirationSeconds 3607), automountServiceAccountToken: false (dossier absent), droits nuls du compte default ; réseau ouvert entre namespaces, NetworkPolicy postgres ← api (Connection refused pour les autres), refus par défaut qui casse le DNS (bad address) puis règle DNS + postgres ; pod sans réglage (uid 0, CapEff a80425fb, Seccomp 0), pod durci (uid 1000, lecture seule, capabilities à 0, NoNewPrivs 1, Seccomp 2), runAsNonRoot sans uid (CreateContainerConfigError), Pod Security Admission enforce (refus détaillé), warn (avertissement), essai à blanc sur un namespace existant, Deployment créé mais FailedCreate ; ValidatingAdmissionPolicy limitant les registres (refus, acceptation, autre namespace non concerné, mode Warn).
Non testés : Cosign, Syft, Grype, Trivy et Kyverno. Leur téléchargement (binaires publiés sur GitHub) n’a pas été autorisé sur la machine de test ; ils sont présentés d’après leur documentation, et le cours le signale.
Rectification : l’option --certificate-identity-regexp de l’exemple d’origine avait d’abord été classée comme corrigée ; elle est bien documentée dans la référence de cosign verify, donc confirmée. Précisions : durée réelle des jetons de ServiceAccount ; contrôleur NetworkPolicy de k3s et rôle de chaque plugin ; Fulcio et le stockage OCI 1.1 des signatures ; Kyverno ImageValidatingPolicy (1.20) et policy-controller de Sigstore.

## Ch13 Aller plus loin (2 leçons)

17 affirmations : 13 confirmées, 4 précisées, 0 corrigée. Détail dans la feuille « Ch13 Plus loin ». Chaque source citée a été ouverte ; texte relu après rédaction.
Tests réels (k3s 1.37.2) : CRD bases.docked.example.com (get crd, explain avec la description du champ), objet Base avec valeur par défaut ajoutée par le schéma, refus d’une valeur hors bornes et d’un mauvais type (messages exacts), aucun pod sans contrôleur ; opérateur de démonstration écrit avec Kopf 1.45.2 (cadre cité par la documentation de Kubernetes) : création du StatefulSet, colonne PRÊTES alimentée par le statut, écart 1 → 3 corrigé, StatefulSet supprimé puis recréé, passage à 5 instances, suppression en cascade par ownerReference.
Non testés : Istio, Linkerd, CloudNativePG, Strimzi, cert-manager, Prometheus Operator (images inaccessibles) ; présentés d’après leur documentation (Istio 1.32, CloudNativePG 1.30 lu dans son dépôt).
Précisions : Linkerd utilise son propre proxy en Rust ; redirection par istio-init (capabilities élevées) ou plugin CNI ; subsets définis par DestinationRule ; ambient GA le 7 novembre 2024 (Istio 1.24) ; bascule CloudNativePG après failoverDelay (0 s par défaut).

## Audit des éléments d’origine, chapitres 9 à 13

Après la réécriture des cours, les éléments d’origine des leçons (schémas 3D et leurs textes d’étape, compléments « plus » et « expert », phrases simples, quiz, exercices, glossaire) ont été relus un par un contre les sources déjà vérifiées. 23 points : 6 confirmés, 9 précisés, 8 corrigés. Détail dans la feuille « Audit schémas 9-13 » ; corrections dans fixes.py.
Corrigés : groupes de sondes Spring Boot (par défaut depuis 4.0), dernier correctif 1.37.3 au lieu de 1.37.2, option dépréciée --cpu-percent de kubectl autoscale (vérifié sur kubectl 1.37), règle Kyverno verifyImages dépréciée, durée non sourcée d’ajout d’un nœud, affirmation non sourcée sur une panne d’istiod, superlatif sur Istio, trois liens kubernetes.io déplacés.
Vérifiés en plus : seuils du Cluster Autoscaler (0,5 et 10 min, FAQ), règles de calcul du HPA pour les pods sans métrique (0 % à la hausse, 100 % à la baisse), cache en mémoire de metrics-server, code de retour de kubectl rollout status, détection de Kubernetes par Spring Boot (code source), sortie réelle de kubectl drain --dry-run=client, label istio-injection, modes PERMISSIVE et STRICT, istioctl proxy-status, GAMMA, CRD de CloudNativePG.
Deux classements de la première passe ont été rectifiés (« 54 % » au chapitre 9, --certificate-identity-regexp au chapitre 12).

## Relecture complète : éléments d’origine des chapitres 1 à 8, glossaire, cohérence

Relus un par un : schémas 3D et textes d’étape, compléments, expert, phrases simples, quiz et exercices des 27 leçons des chapitres 1 à 8, les 206 entrées du glossaire, puis les cours réécrits (versions datées, liens croisés {@…}, liens kubernetes.io). 26 points : 8 confirmés, 7 précisés, 11 corrigés. Détail dans la feuille « Audit complet 1-8 ».
Corrigés : image d’exemple nginx:1.27, plus maintenue, remplacée par nginx:1.30 (stable) aux 29 endroits où elle apparaît, mise à jour d’exemple vers 1.31 ; fluent/fluent-bit:3.1 → 5.2 ; « RepoDigests vide avant push », faux avec le stockage containerd ; limite de go-offline contredite par sa documentation ; quatre affirmations réseau non trouvées dans les sources, retirées ou remplacées par une phrase sourcée (br_netfilter, userland-proxy, saturation de conntrack, passe périodique des contrôleurs) ; trafficDistribution PreferClose, obsolète ; tableau des versions du chapitre 1 mis au 25 novembre 2026.
Confirmés par la documentation ou le code source de Kubernetes : lots de création 1, 2, 4… du ReplicaSet, informers de client-go, conteneur pause qui ramasse les zombies, emptyDir en mémoire compté dans la mémoire, pods d’un nœud injoignable, plugins et défaut LeastAllocated du scheduler, scores de 0 à 100, assume, taint du plan de contrôle (kubeadm), nat consulté au premier paquet (iptables(8)), jlink, jdeps, docker system df -v, EndpointSlice de 100 adresses.
Outil : fixes.py calculait une seule fois la zone où appliquer les corrections ; comme les corrections changent la longueur du texte, cette zone se décalait. Elle est maintenant recalculée à chaque correction, et toutes les corrections passent toujours.
Aucun lien {@…} cassé ; liens kubernetes.io vérifiés contre les sources et le fichier de redirections du site.

## Nouvelles leçons (29/11/2026) : compose, blue-green-canari, depanner-reseau, depanner-noeud, versions-api, chiffrement-audit

Motif : comparaison du programme avec les référentiels CNCF CKA, CKAD et CKS 1.37 (PDF lus) : dépannage 30 % du CKA (nœuds, composants, Services et réseau), stratégies blue/green et canari au CKAD, journaux d'audit au CKS. Compose ajouté pour faire le lien entre `docker run` et Kubernetes.

Environnement des essais : k3s v1.37.2+k3s1 (kubectl et serveur), Docker Engine 29.9.3, Compose 5.7.1. Sorties enregistrées dans des fichiers puis recopiées ; colonnes retirées seulement dans les extraits marqués « extrait ».

Bilan : 45 points vérifiés, 43 confirmés, 2 précisés, 0 corrigé (détail dans l'onglet « Nouvelles leçons » de la Sheet).

Points précisés :
- `kubectl port-forward` répond malgré une NetworkPolicy qui bloque l'entrée : fait observé sur k3s, présenté comme tel.
- Symptôme d'une NetworkPolicy : refus observé avec le contrôleur de k3s ; les autres plugins n'ont pas été testés, la phrase est au conditionnel.

Particularités de l'environnement de test :
- Le Service de l'essai écoute sur 8080 : dans le bac à sable, une connexion sortante vers le port 80 d'une ClusterIP sans endpoints reçoit un 403 du proxy du bac à sable, ce qui masquerait le vrai comportement.
- Le chiffrement des Secrets (`--secrets-encryption`) reste activé sur le cluster de test ; les options d'audit ont été retirées après l'essai.
- DiskPressure provoqué avec un seuil d'éviction volontairement trop haut, puis seuil rétabli (Taints: none).
- Les sorties Compose et blue/green ont été relancées après la pause : identifiant de conteneur et durée mis à jour (24c644af86dc, 8,98 s) ; le canari a donné 51 requêtes sur 400 vers v2, contre 42 au premier essai. Les deux résultats sont montrés.
- Les outils non installables dans le bac à sable (cosign, syft, grype) ne sont pas utilisés dans ces leçons.

Sources principales : docs.docker.com (sources docker/docs : Compose application model, Networking, Startup order, Getting started, Production, Compose Bridge ; référence Dockerfile HEALTHCHECK via moby/buildkit), kubernetes.io (sources kubernetes/website : Debug Services, Virtual IPs, DNS for Services and Pods, Network Policies, Nodes, Node Status, Taints and Tolerations, Node-pressure Eviction, Troubleshooting Clusters, crictl, Health checks, kubeadm certs, Force Delete StatefulSet Pods, Deprecation Policy, Deprecated API Migration Guide, CRD versioning, Managing Workloads, Encrypting Data at Rest, KMS provider, Auditing), docs.k3s.io (FAQ, certificate, secrets-encryption), Argo Rollouts, Flagger, curriculum CNCF.

## Leçon « Les nœuds » (29/11/2026)

Motif : le mot « nœud » était utilisé dans tout le cours mais seulement défini en une demi-phrase. Nouvelle leçon placée juste après « Le plan de contrôle » (chapitre Kubernetes, 7 leçons ; Docked passe à 52 leçons). La définition du glossaire est complétée, deux entrées ajoutées (Allocatable, cordon).

Environnement : k3s v1.37.2+k3s1, un seul nœud (vm). Sorties enregistrées dans des fichiers puis recopiées.

Bilan : 17 points vérifiés, 15 confirmés, 2 précisés, 0 corrigé (détail dans l'onglet « Leçon Les nœuds » de la Sheet).

Points précisés :
- `kubeadm join` et l'ajout d'un agent k3s viennent de la documentation ; ils n'ont pas été lancés, faute de seconde machine. La leçon le dit. Ce qui a été testé : un objet Node créé à la main (machine-b), Unknown puis NotReady avec les taints unreachable, puis supprimé.
- L'écart Capacity / Allocatable du disque (2 %) vient du seuil nodefs.available<2 % du cluster de test ; la valeur par défaut est 10 %. La leçon le dit.

Autres essais : labels ajoutés puis retirés (salle=b12, rôle worker), cordon / uncordon avec un Deployment de 2 puis 3 pods, drain en `--dry-run=server` pour ne pas vider l'unique nœud. Les espaces de noms de test des essais précédents (bg, depan, legacy) ont été supprimés avant les captures.

Sources : kubernetes.io (Nodes, Cluster Architecture, Node Status, Well-Known Labels Annotations and Taints, Reserve Compute Resources, Node-pressure Eviction, kubelet reference, Safely Drain a Node, Creating a cluster with kubeadm, Taints and Tolerations), docs.k3s.io (Quick-Start).

## Leçons « Les namespaces Kubernetes » et « Deployment et ReplicaSet » (29/11/2026)

Motif : deux notions utilisées dès le chapitre Kubernetes mais expliquées tard ou par morceaux. « Les namespaces Kubernetes » est placée après « Objets YAML et kubectl », « Deployment et ReplicaSet » après « Pods ». Le chapitre Kubernetes passe à 9 leçons, Docked à 54. Liens ajoutés depuis « Objets YAML et kubectl », « Pods » et « Namespaces et RBAC » ; entrée de glossaire « Révision » ajoutée.

Environnement : k3s v1.37.2+k3s1, un seul nœud ; les espaces de noms et Services de test des essais précédents ont été supprimés avant les captures. Sorties enregistrées dans des fichiers puis recopiées.

Bilan : 20 points vérifiés, 19 confirmés, 1 précisé, 0 corrigé (détail dans l'onglet « Deployment et namespaces » de la Sheet).

Point précisé : les nombres de types de ressources hors namespace (41) et dans un namespace (71) valent pour ce cluster k3s avec ses extensions ; la leçon le dit.

Cas pratique vérifié par un essai dédié : une image changée directement sur le ReplicaSet d'un Deployment ne touche pas les pods en place ; le Deployment, dont le modèle n'a pas changé, crée un nouveau ReplicaSet avec son propre modèle et ramène le ReplicaSet modifié à 0.

Sources : kubernetes.io (Namespaces, Share a Cluster with Namespaces, DNS for Services and Pods, Network Policies, Resource Quotas, Using RBAC Authorization, Deployments, ReplicaSet, Owners and Dependents, Labels and Selectors).
