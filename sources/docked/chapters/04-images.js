/* Chapitre 4 · Images — cours détaillé de couches, dockerfile-cache, registres
   Sources : docs.docker.com (storage drivers, containerd image store, storage, diff, commit, build cache invalidation,
   cache optimize, BuildKit, multi-stage, secrets, best practices, image push/tag, login, Hub pull limits, release notes 23.0) ;
   docs.kernel.org (overlayfs) ; OCI image-spec (layer, config, image-index) et distribution-spec ; kubernetes.io (images,
   resources) ; Docker Hub (maven, eclipse-temurin) ; distroless. Tests réels : Docker 29.9.3 (stockage containerd),
   BuildKit via buildx 0.39, registre distribution 2.8.2 local, image de base busybox importée. */

X('couches',{
learn:['Décrire une image comme une pile de couches en lecture seule, et la lire avec docker history','Expliquer ce que le conteneur ajoute au-dessus de l’image, et ce que fait OverlayFS','Prévoir ce qui se passe quand un conteneur modifie ou supprime un fichier de l’image','Choisir où ranger les données qui doivent survivre au conteneur'],
pre:['namespaces'],
refs:[['Docker : storage drivers (couches et copy-on-write)','https://docs.docker.com/engine/storage/drivers/'],['Docker : containerd image store','https://docs.docker.com/engine/storage/containerd/'],['Noyau Linux : OverlayFS','https://docs.kernel.org/filesystems/overlayfs.html'],['OCI : couches d’image','https://github.com/opencontainers/image-spec/blob/main/layer.md'],['OCI : configuration d’image','https://github.com/opencontainers/image-spec/blob/main/config.md'],['Docker : stockage (volumes, bind mounts, tmpfs)','https://docs.docker.com/engine/storage/'],['Docker : docker diff','https://docs.docker.com/reference/cli/docker/container/diff/'],['Docker : docker commit','https://docs.docker.com/reference/cli/docker/container/commit/'],['Docker : best practices','https://docs.docker.com/build/building/best-practices/'],['Kubernetes : stockage éphémère local','https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/']],
read:[
{s:0,h:'Une pile de couches',b:[
'Une image n’est pas un bloc unique. C’est une pile de couches en lecture seule : chaque couche contient les changements de fichiers faits par une instruction de construction (ajouts, modifications, suppressions). Empilées, elles donnent l’arborescence complète que verra le conteneur.',
'docker history montre ces couches ; dans la sortie, la plus récente est en haut. Sortie réelle pour une petite image construite sur une base busybox :',
{code:sh('$ docker history couches:1.0\nIMAGE          CREATED          CREATED BY                                      SIZE\n212b6b82d78b   1 second ago     CMD ["sleep" "3600"]                            0B\n<missing>      1 second ago     RUN /bin/sh -c rm /app/data.bin # buildkit      8.19kB\n<missing>      1 second ago     COPY data.bin /app/data.bin # buildkit          20MB\n<missing>      2 seconds ago    RUN /bin/sh -c mkdir -p /app && echo "worker…   24.6kB\n<missing>      26 seconds ago                                                   2.14MB')},
{table:[['Ligne','Ce qu’elle dit'],['CMD … 0B','une instruction qui ne change que la configuration de l’image, sans fichier'],['COPY … 20MB','la couche qui ajoute le fichier de 20 Mo'],['RUN rm … 8.19kB','la suppression : elle ne libère rien, elle ajoute une petite couche (voir étape 5)'],['<missing>','ces lignes n’ont pas d’ID à elles : seule la ligne du haut porte l’ID de l’image']]},
'Une image se compose de trois sortes d’objets, chacun désigné par son empreinte sha256 :',
{table:[['Objet','Contenu'],['les couches','des archives tar, compressées (gzip ou zstd) pour le transport'],['la configuration','les variables, la commande, l’utilisateur, et la liste des empreintes des couches décompressées (diff_ids)'],['le manifeste','la liste de la configuration et des couches compressées, avec leurs empreintes']]},
{code:sh('$ docker image inspect couches:1.0 --format \'{{json .RootFS.Layers}}\'\n["sha256:dd9f92b0…","sha256:f1affeb4…","sha256:be0c62a8…","sha256:2883111b…"]')},
{note:'Depuis Docker Engine 29, une installation neuve range les images dans le stockage de containerd, avec ses « snapshotters », au lieu des anciens pilotes de stockage. Les notions de couches restent les mêmes. Sur ce stockage, l’ID affiché par docker images est l’empreinte de l’index de l’image, comme le montre la sortie réelle de docker image inspect (RepoDigests).'}]},
{s:1,h:'Des couches partagées',b:[
'Deux images construites sur la même base partagent les couches de cette base : elles ne sont stockées qu’une fois sur la machine. Les conteneurs lancés depuis une même image partagent aussi toutes ses couches en lecture seule.',
'Le partage joue aussi au transport : un envoi (push) ou un téléchargement (pull) ne transfère que les couches absentes de l’autre côté ({@registres}). Sortie réelle d’un docker pull alors que la base est déjà sur la machine :',
{code:sh('$ docker pull localhost:5000/shop/api:1.4.0\n1.4.0: Pulling from shop/api\n9a584a9ec54e: Already exists\n44136fa355b3: Already exists\nde78ccbf2835: Download complete\n06f2e75e212e: Pull complete')},
'Le partage s’arrête à la première couche différente : deux images qui divergent dès la deuxième couche ne partagent que la première. Utiliser la même image de base pour tous ses services maximise donc le partage.']},
{s:2,h:'Le conteneur ajoute sa couche',b:[
'Au lancement, le runtime pose au-dessus de l’image une couche fine et inscriptible, propre à ce conteneur. Sous Linux, c’est en général le système de fichiers OverlayFS qui fusionne le tout en une seule arborescence :',
{table:[['Répertoire OverlayFS','Rôle'],['lowerdir','les couches de l’image, en lecture seule, séparées par « : » ; la plus à gauche est en haut de la pile'],['upperdir','la couche inscriptible du conteneur'],['workdir','un dossier de travail interne, sur le même système de fichiers que upperdir'],['merged','la vue fusionnée : c’est ce que le conteneur voit comme /']]},
'Lecture réelle des options de montage de la racine d’un conteneur Docker 29 (stockage containerd) :',
{code:sh('$ awk \'$5=="/"\' /proc/<PID>/mountinfo | tr \',\' \'\\n\' | grep dir   # extrait, chemins raccourcis\nlowerdir=…/snapshots/67/fs:…/snapshots/66/fs:…/snapshots/65/fs:…/snapshots/64/fs:…/snapshots/50/fs\nupperdir=…/snapshots/68/fs\nworkdir=…/snapshots/68/work')},
'Lire un fichier ne coûte rien de plus : il est servi directement depuis la couche qui le contient. Dix conteneurs de la même image, c’est une seule image sur disque et dix couches fines.',
{note:'Dans Kubernetes, ce que les conteneurs écrivent dans leur couche inscriptible compte dans le stockage éphémère du nœud. On peut le demander et le limiter par conteneur, avec requests.ephemeral-storage et limits.ephemeral-storage.'}]},
{s:3,h:'Copy-on-write',b:[
'Quand le conteneur modifie un fichier qui vient de l’image, le fichier est d’abord copié de sa couche d’origine vers la couche inscriptible, puis modifié là : c’est la copie à l’écriture (copy-on-write, ou copy-up). L’image, elle, ne bouge pas.',
'Essai réel : le conteneur modifie /app/app.conf, venu de l’image.',
{code:sh('$ docker exec cw sh -c \'echo "workers 4" > /app/app.conf\'\n$ cat <upperdir>/app/app.conf         # la copie, dans la couche du conteneur\nworkers 4\n$ docker run --rm couches:1.0 cat /app/app.conf   # l’image est intacte\nworkers 1')},
'La copie porte sur le fichier entier, même pour changer un octet. Changer seulement ses droits (chmod) déclenche aussi une copie, sauf si OverlayFS est monté avec l’option metacopy, qui ne copie d’abord que les métadonnées.',
{warn:'Modifier souvent de gros fichiers dans la couche du conteneur coûte cher. Les bases de données et les journaux volumineux vont dans un volume, qui ne passe pas par OverlayFS (étape 6).'}]},
{s:4,h:'Supprimer, c’est masquer',b:[
'Les couches du dessous sont en lecture seule : on ne peut pas y effacer un fichier. Supprimer un fichier venu de l’image pose donc une marque dans la couche du dessus, un « whiteout », qui le cache de la vue fusionnée.',
'Dans la couche d’un conteneur, OverlayFS représente ce whiteout par un fichier spécial de type caractère, de numéro 0, 0 :',
{code:sh('$ docker exec cw rm /bin/wc\n$ ls -l <upperdir>/bin/wc\nc--------- 2 root root 0, 0 Nov 29 10:39 <upperdir>/bin/wc')},
'Dans l’archive d’une couche d’image, le format OCI note une suppression par un fichier nommé .wh.<nom>, et un dossier entièrement masqué par .wh..wh..opq.',
{warn:'Même logique à la construction : un RUN rm dans une instruction suivante ne réduit pas la taille de l’image. Dans l’essai de l’étape 1, l’image fait toujours 21,2 Mo de contenu malgré la suppression du fichier de 20 Mo. Il faut supprimer dans la même instruction RUN que celle qui a créé les fichiers.'},
{code:df('RUN apt-get update && apt-get install -y curl \\\n    && rm -rf /var/lib/apt/lists/*')},
'Cette forme, recommandée par Docker, télécharge les index de paquets, installe et efface les index dans une seule couche : ils n’y figurent jamais.']},
{s:5,h:'Une couche éphémère',b:[
'docker rm supprime la couche inscriptible avec tout ce qu’elle contient. L’image reste, mais ce que le conteneur a écrit disparaît. docker diff montre ce que le conteneur a changé par rapport à son image :',
{code:sh('$ docker diff cw\nC /tmp\nA /tmp/test\nC /app\nC /app/app.conf\nC /bin\nD /bin/wc')},
{table:[['Lettre','Sens'],['A','fichier ou dossier ajouté'],['C','fichier ou dossier modifié'],['D','fichier ou dossier supprimé']]},
'Les données qui doivent survivre vont en dehors de la pile de couches :',
{table:[['Type de montage','Où vivent les données'],['volume','dans un espace géré par Docker ; il survit aux conteneurs qui l’utilisent'],['bind mount','dans un dossier de l’hôte, monté tel quel'],['tmpfs','en mémoire seulement, jamais écrites sur disque ; perdues à l’arrêt du conteneur']]},
{code:sh('$ docker volume create web-data\n$ docker run --rm -v web-data:/data base:1.0 sh -c \'echo hello > /data/f\'\n$ docker run --rm -v web-data:/data base:1.0 cat /data/f   # un autre conteneur\nhello')},
'docker commit crée une image à partir des changements d’un conteneur (sans le contenu des volumes). Pratique pour enquêter, mais une image faite ainsi n’a pas de recette : pour produire des images, on écrit un Dockerfile ({@dockerfile-cache}). Dans Kubernetes, les données durables passent par des volumes persistants ({@stockage}).']}],
recap:['Une image est une pile de couches en lecture seule, chacune issue d’une instruction ; docker history les liste.','Les couches communes sont stockées et transférées une seule fois.','Le conteneur ajoute une couche inscriptible ; OverlayFS fusionne lowerdir et upperdir en une seule arborescence.','Modifier un fichier de l’image le copie en entier dans la couche du conteneur ; le supprimer pose un whiteout, sans libérer de place.','La couche du conteneur disparaît avec lui : les données durables vont dans un volume.']});

PLUS('couches',{
analogy:[2,'Les couches sont des calques transparents posés sur une table lumineuse : on voit l’image complète à travers la pile. Le conteneur ajoute une feuille vierge sur le dessus. Pour « modifier » un dessin du dessous, il le recopie sur sa feuille ; pour l’« effacer », il colle une gommette opaque par-dessus. Les calques du dessous ne changent jamais.'],
cas:{h:'Une image qui ne maigrit pas',b:[
'Une équipe ajoute RUN rm -rf /tmp/build à la fin de son Dockerfile pour retirer 800 Mo de fichiers de compilation. L’image garde la même taille.',
{steps:['docker history montre la couche qui a créé les 800 Mo, puis une couche de quelques kilo-octets pour le rm : la suppression ne fait que masquer.','Première correction : compiler et nettoyer dans la même instruction RUN.','Meilleure correction : un build multi-stage, où la compilation se fait dans une étape jetée à la fin, et où l’image finale ne reçoit que le résultat ({@dockerfile-cache}).']}]},
myths:[['« Un RUN rm à la fin allège l’image. »','Il ajoute une couche de whiteouts ; les fichiers restent dans la couche qui les a créés.'],
['« Le conteneur modifie l’image quand il écrit. »','Il écrit dans sa propre couche ; l’image reste intacte et sert aux autres conteneurs.'],
['« Les données d’un conteneur sont conservées tant que l’image existe. »','Elles vivent dans la couche du conteneur, supprimée par docker rm ; il faut un volume pour les garder.']]});

ANIM('couches',3,{t:'Lire, modifier, supprimer',h:240,
els:[['b','l1',30,170,460,34,'couche de base','dim'],['b','l2',30,128,460,34,'couche app : app.conf, wc','dim'],['b','up',30,70,460,44,'couche du conteneur (upperdir)','acc'],['b','v',30,14,460,40,'vue fusionnée : ce que voit le conteneur','ok'],['t','cap',260,228,'']],
frames:[
['L’image : deux couches en lecture seule. Le conteneur ajoute sa couche, vide au départ.',{up:{l:'couche du conteneur (vide)'}}],
['Lire app.conf : le fichier est servi depuis sa couche d’origine, sans copie.',{l2:{c:'ok'},cap:{l:'lecture : aucune copie'}}],
['Modifier app.conf : il est d’abord copié en entier dans la couche du conteneur, puis modifié.',{l2:{c:'dim'},up:{l:'app.conf (copie modifiée)'},cap:{l:'copy-up',c:'acc'}}],
['Supprimer wc : un whiteout dans la couche du conteneur le cache. Le fichier reste dans la couche app.',{up:{l:'app.conf · whiteout de wc'},l2:{c:'res'},cap:{l:'whiteout : masqué, pas effacé',c:'res'}}],
['docker rm : la couche du conteneur disparaît. L’image est intacte pour le prochain conteneur.',{up:{o:0},cap:{l:'couche jetée',c:'bad'}}]]});

X('dockerfile-cache',{
learn:['Dire quelles instructions d’un Dockerfile créent une couche, et comment BuildKit les met en cache','Prévoir quelles étapes seront rejouées après une modification','Ordonner un Dockerfile pour garder les dépendances en cache, et utiliser un montage de cache','Construire une image finale légère avec un build multi-stage, un .dockerignore et des secrets de build'],
pre:['couches'],
refs:[['Docker : cache invalidation','https://docs.docker.com/build/cache/invalidation/'],['Docker : optimize cache usage','https://docs.docker.com/build/cache/optimize/'],['Docker : BuildKit','https://docs.docker.com/build/buildkit/'],['Docker CLI 23.0 : BuildKit par défaut','https://github.com/docker/cli/blob/v23.0.0/docs/deprecated.md'],['Docker : multi-stage builds','https://docs.docker.com/build/building/multi-stage/'],['Docker : build secrets','https://docs.docker.com/build/building/secrets/'],['Docker : best practices','https://docs.docker.com/build/building/best-practices/'],['Docker Hub : maven','https://hub.docker.com/_/maven'],['Docker Hub : eclipse-temurin','https://github.com/docker-library/docs/blob/master/eclipse-temurin/README.md'],['distroless','https://github.com/GoogleContainerTools/distroless']],
read:[
{s:0,h:'Une instruction, une couche',b:[
'Un Dockerfile est la recette d’une image : une instruction par ligne, exécutées dans l’ordre. Les instructions qui touchent aux fichiers (RUN, COPY, ADD) produisent chacune une couche ; les autres (ENV, CMD, EXPOSE…) ne changent que la configuration, d’où le 0B dans docker history ({@couches}).',
{code:df('FROM maven:3.10-eclipse-temurin-21\nWORKDIR /app\nCOPY . .\nRUN mvn -q package -DskipTests')},
{table:[['Instruction','Rôle'],['FROM','l’image de départ'],['WORKDIR','le dossier courant des instructions suivantes'],['COPY','copier des fichiers du contexte de build dans l’image'],['RUN','exécuter une commande pendant la construction']]},
'Le moteur de construction s’appelle BuildKit. Sous Linux, il est utilisé par défaut depuis Docker 23.0. Il construit en parallèle les étapes indépendantes et saute celles dont le résultat n’est pas utilisé.',
'Chaque couche est mise en cache. Pour RUN, la clé de cache est le texte de la commande : tant que la ligne ne change pas, la commande n’est pas rejouée. Essai réel : une instruction RUN date > /built-at, reconstruite plus tard, garde la date du premier build.',
{warn:'Conséquence : RUN apt-get update n’est jamais rejoué tant que sa ligne ne change pas, même si les dépôts ont reçu des mises à jour de sécurité. docker build --no-cache force une reconstruction complète.'}]},
{s:1,h:'Une ligne de code change…',b:[
'Quand une couche est invalidée, toutes celles qui suivent sont reconstruites, même si leurs instructions n’ont pas changé. L’ordre des instructions décide donc de ce qui est rejoué.',
'Essai réel avec l’ordre naïf, COPY . . puis une étape lente qui simule le téléchargement des dépendances (3 secondes). On modifie seulement le code :',
{code:sh('$ docker build --progress=plain -t bad:2 .     # extrait\n#7 [3/4] COPY . .\n#7 DONE 0.0s\n#8 [4/4] RUN sleep 3 && cp deps.txt deps.resolved\n#8 DONE 3.2s')},
'COPY . . a vu un fichier différent : sa couche est invalidée, et l’étape des dépendances est rejouée alors que la liste des dépendances n’a pas bougé. Avec un vrai projet Maven, c’est le retéléchargement de toutes les bibliothèques à chaque modification.',
{table:[['Ce qui invalide une couche','Vérifié en direct'],['une instruction modifiée','oui'],['pour COPY et ADD, un fichier copié modifié','oui'],['une valeur d’ARG différente, à sa première utilisation','oui : --build-arg VERSION=2 rejoue le RUN qui l’utilise'],['la seule date de modification d’un fichier (touch)','non : elle n’est pas prise en compte']]}]},
{s:2,h:'Copier d’abord ce qui change peu',b:[
'La parade : copier d’abord les fichiers qui décrivent les dépendances, les installer, et seulement ensuite copier le code. La liste des dépendances change rarement, le code tout le temps.',
{code:df('FROM maven:3.10-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY pom.xml .\nRUN mvn -q dependency:go-offline\nCOPY src ./src\nRUN mvn -q package -DskipTests')},
{table:[['Écosystème','D’abord','Puis'],['Maven','COPY pom.xml puis RUN mvn dependency:go-offline','COPY src'],['npm','COPY package.json package-lock.json puis RUN npm ci','COPY du reste du projet'],['pip','COPY requirements.txt puis RUN pip install -r requirements.txt','COPY du code']]},
{note:'Les tags maven:3.10-eclipse-temurin-21 et eclipse-temurin:21-jre figurent dans les listes officielles de Docker Hub. L’ancien tag 3.9-eclipse-temurin-21 de maven existe encore, mais n’est plus dans la liste des tags maintenus.'}]},
{s:3,h:'Le cache rejoue',b:[
'Même modification de code, avec le bon ordre. Sortie réelle :',
{code:sh('$ docker build --progress=plain -t demo:2 .    # extrait\n#6 [build 2/6] WORKDIR /app\n#6 CACHED\n#7 [build 3/6] COPY deps.txt .\n#7 CACHED\n#8 [build 4/6] RUN sleep 3 && cp deps.txt deps.resolved\n#8 CACHED\n#9 [build 5/6] COPY src ./src\n#10 [build 6/6] RUN cat src/Main.txt deps.resolved > app.bin')},
'Les dépendances viennent du cache (CACHED) ; seules les deux dernières étapes sont rejouées.',
'BuildKit sait aussi garder un dossier d’un build à l’autre, avec un montage de cache. Pour Maven, on y place le dépôt local /root/.m2 :',
{code:df('RUN --mount=type=cache,target=/root/.m2 mvn -q package -DskipTests')},
{code:sh('# essai réel : trois builds successifs qui ajoutent un fichier dans le cache\nbuild 1 : fichiers trouvés dans le cache = 0\nbuild 2 : fichiers trouvés dans le cache = 1\nbuild 3 : fichiers trouvés dans le cache = 2\n$ docker run --rm cm:3 ls /root/.m2\nls: /root/.m2: No such file or directory')},
'Le cache persiste entre les builds, et il ne finit pas dans l’image. En intégration continue, où chaque build peut partir d’une machine vide, on exporte et réimporte le cache de couches avec --cache-to et --cache-from, par exemple dans un registre avec mode=max, qui garde aussi les étapes intermédiaires.']},
{s:4,h:'Multi-stage : construire puis jeter',b:[
'Un Dockerfile peut contenir plusieurs FROM : ce sont des étapes. L’étape de build contient Maven, le JDK et les sources ; l’image finale repart d’un simple JRE et ne récupère que le .jar, avec COPY --from. Tout le reste est laissé derrière.',
{code:df('FROM maven:3.10-eclipse-temurin-21 AS build\nWORKDIR /app\nCOPY pom.xml .\nRUN mvn -q dependency:go-offline\nCOPY src ./src\nRUN mvn -q package -DskipTests\n\nFROM eclipse-temurin:21-jre\nCOPY --from=build /app/target/app.jar /app.jar\nUSER 10001\nENTRYPOINT ["java", "-jar", "/app.jar"]')},
{table:[['Ce que ça apporte','Pourquoi'],['une image plus petite','ni Maven, ni JDK complet, ni sources'],['moins de vulnérabilités à suivre','moins de logiciels installés'],['un utilisateur non root','USER : Docker recommande de ne pas tourner en root quand le service n’en a pas besoin']]},
'docker build --target build s’arrête à l’étape nommée build, pratique pour lancer les tests en intégration continue. Avec BuildKit, seules les étapes dont la cible dépend sont construites.',
{code:sh('$ docker build --target build -t demo:build .\n$ docker run --rm demo:build ls /app\napp.bin\ndeps.resolved\ndeps.txt\nsrc')},
'On peut aller plus loin avec des images minimales. Les images « distroless » ne contiennent que l’application et ce dont elle a besoin pour tourner, sans gestionnaire de paquets ni shell ; leurs variantes :debug ajoutent un shell busybox. On les débogue avec un conteneur éphémère ({@namespaces}).']},
{s:5,h:'Le .dockerignore et les secrets',b:[
'Avant la première instruction, docker build envoie tout le dossier au moteur : c’est le contexte de build. Sans filtre, des dossiers lourds ou sensibles partent avec. Essai réel avec un fichier de journal de 30 Mo, un dossier .git et un fichier de jeton .npmrc :',
{code:sh('# sans .dockerignore\n#5 transferring context: 30.01MB 0.4s done\n# avec .dockerignore\n#4 transferring context: 91B 0.0s done')},
{code:tx('target/\n.git/\n.idea/\n*.log\n.env\n.npmrc','.dockerignore')},
'La syntaxe ressemble à celle d’un .gitignore. Un contexte filtré accélère chaque build et évite qu’un fichier inutile, en changeant, n’invalide le cache d’un COPY.',
{warn:'Ne copiez jamais un secret dans une image : il reste dans sa couche même si une instruction suivante le supprime ({@couches}). Les arguments de build et les variables d’environnement restent eux aussi dans l’image finale.'},
'Pour utiliser un secret pendant le build, BuildKit le monte le temps d’une seule instruction RUN, par défaut dans /run/secrets/<id> :',
{code:sh('$ docker build --secret id=npmrc,src=.npmrc -t app .\n# dans le Dockerfile :\nRUN --mount=type=secret,id=npmrc wc -c < /run/secrets/npmrc > /secret-size\n# vérifié : l’image finale ne contient pas /run/secrets\n$ docker run --rm app ls /run/secrets\nls: /run/secrets: No such file or directory')},
{table:[['Instruction','Quand l’utiliser'],['COPY','copier des fichiers locaux ou d’une autre étape : le cas courant'],['ADD','télécharger une URL HTTPS ou un dépôt Git (avec vérification d’empreinte possible), ou décompresser une archive tar']]},
{note:'La ligne # syntax=docker/dockerfile:1 en tête du Dockerfile demande une version précise de la syntaxe. BuildKit télécharge alors cette syntaxe depuis Docker Hub : sur une machine sans accès à Docker Hub, le build échoue dès cette ligne (constaté en direct).'}]}],
recap:['RUN, COPY et ADD créent une couche ; chaque couche est en cache, et pour RUN la clé est le texte de la commande.','Une couche invalidée invalide toutes les suivantes ; un fichier copié modifié ou un ARG changé invalide, une simple date de modification non.','On copie d’abord la liste des dépendances, puis le code ; un montage de cache garde /root/.m2 entre les builds sans l’ajouter à l’image.','Un build multi-stage ne garde que le résultat dans une image finale légère, avec un utilisateur non root.','Le .dockerignore filtre le contexte ; un secret passe par --secret et RUN --mount=type=secret, jamais par COPY.']});

PLUS('dockerfile-cache',{
analogy:[1,'Le cache de build fonctionne comme une recette de cuisine notée étape par étape : si tu changes le sel à l’étape 3, tout ce qui vient après doit être refait, même la cuisson que tu n’as pas modifiée. On met donc en premier ce qui ne change presque jamais.'],
cas:{h:'Un build de CI qui prend 9 minutes',b:[
'Chaque build d’une API Spring Boot prend 9 minutes en intégration continue, dont 7 à télécharger les dépendances Maven.',
{steps:['docker build --progress=plain montre que l’étape mvn package n’est jamais CACHED : le Dockerfile commence par COPY . ., donc chaque commit invalide tout.','Réordonner : COPY pom.xml, RUN mvn dependency:go-offline, puis COPY src.','Les machines de CI démarrant vides, exporter le cache dans le registre : --cache-to type=registry,mode=max et --cache-from.','Ajouter un .dockerignore (target/, .git/) pour que le contexte reste petit et stable.']}]},
myths:[['« Docker refait apt-get update à chaque build. »','La clé de cache d’un RUN est le texte de la commande : la ligne est réutilisée telle quelle tant qu’elle ne change pas.'],
['« Toucher un fichier suffit à casser le cache. »','La date de modification n’est pas prise en compte ; seul un changement des fichiers copiés invalide la couche.'],
['« Un secret passé en ARG disparaît après le build. »','Les arguments de build et les variables d’environnement restent dans l’image ; il faut --secret et RUN --mount=type=secret.']]});

ANIM('dockerfile-cache',3,{t:'Ce que rejoue un build',h:240,
els:[['b','s1',30,12,460,32,'FROM maven:3.10-eclipse-temurin-21'],['b','s2',30,52,460,32,'COPY pom.xml .'],['b','s3',30,92,460,32,'RUN mvn dependency:go-offline'],['b','s4',30,132,460,32,'COPY src ./src'],['b','s5',30,172,460,32,'RUN mvn package'],['t','cap',260,224,'']],
frames:[
['Premier build : toutes les étapes s’exécutent et sont mises en cache.',{s1:{c:'acc'},s2:{c:'acc'},s3:{c:'acc'},s4:{c:'acc'},s5:{c:'acc'}}],
['Le code change. FROM, COPY pom.xml et les dépendances sont identiques : CACHED.',{s1:{c:'ok'},s2:{c:'ok'},s3:{c:'ok'},s4:{c:'def'},s5:{c:'def'},cap:{l:'CACHED',c:'ok'}}],
['COPY src voit des fichiers différents : sa couche est invalidée…',{s4:{c:'bad'},cap:{l:'invalidée',c:'bad'}}],
['… et toutes les suivantes avec elle : seul mvn package est rejoué.',{s5:{c:'bad'},cap:{l:'rejoué : 2 étapes sur 5',c:'bad'}}],
['Avec COPY . . en tête, la même modification aurait rejoué le téléchargement des dépendances.',{s2:{l:'COPY . .',c:'bad'},s3:{c:'bad'},cap:{l:'ordre naïf : tout est rejoué',c:'bad'}}]]});

X('registres',{
learn:['Lire un nom d’image complet : registre, dépôt et tag','Décrire ce qu’envoient docker push et docker pull, couche par couche','Distinguer un tag, qui peut bouger, d’un digest, qui désigne toujours le même contenu','Épingler une image en production, et régler imagePullPolicy dans Kubernetes'],
pre:['dockerfile-cache'],
refs:[['Docker : docker image tag','https://docs.docker.com/reference/cli/docker/image/tag/'],['Docker : docker image push','https://docs.docker.com/reference/cli/docker/image/push/'],['OCI : Distribution Specification','https://github.com/opencontainers/distribution-spec/blob/main/spec.md'],['OCI : image index','https://github.com/opencontainers/image-spec/blob/main/image-index.md'],['Docker : docker login','https://docs.docker.com/reference/cli/docker/login/'],['Kubernetes : Images','https://kubernetes.io/docs/concepts/containers/images/'],['Docker Hub : limites de téléchargement','https://docs.docker.com/docker-hub/usage/pulls/'],['Docker : best practices (épingler par digest)','https://docs.docker.com/build/building/best-practices/']],
read:[
{s:0,h:'Construire en local',b:[
'Une image qu’on vient de construire n’existe que dans le stockage local de la machine qui l’a fabriquée. Pour la faire tourner ailleurs, il faut la déposer dans un registre, un service qui stocke et distribue des images.',
'Son nom complet dit où la déposer :',
{code:sh('$ docker build -t registry.example.com/shop/api:1.4.0 .')},
{table:[['Partie','Exemple','Si on l’omet'],['registre (hôte et port)','registry.example.com','Docker Hub, docker.io'],['espace de noms et dépôt','shop/api','pour Docker Hub, l’espace library (les images officielles)'],['tag','1.4.0','latest']]},
'Ainsi, nginx:1.27 se lit docker.io/library/nginx:1.27. docker tag ne copie rien : il ajoute un nom qui désigne la même image, avec le même ID.',
{code:sh('$ docker tag couches:1.0 copie:1.0\n$ docker images --format \'{{.Repository}}:{{.Tag}} {{.ID}}\'\ncopie:1.0 212b6b82d78b\ncouches:1.0 212b6b82d78b')}]},
{s:1,h:'Pousser',b:[
'docker push envoie au registre les couches qu’il n’a pas encore, puis le manifeste qui les liste. Sorties réelles vers un registre local, pour deux versions qui partagent la même base :',
{code:sh('$ docker push localhost:5000/shop/api:1.3.0\n4727fceb17ba: Pushed\n9a584a9ec54e: Pushed\nff70ed7b8134: Pushed\n44136fa355b3: Pushed\n1.3.0: digest: sha256:3d4401ce…485e size: 855\n\n$ docker push localhost:5000/shop/api:1.4.0\n9a584a9ec54e: Layer already exists\n06f2e75e212e: Pushed\nde78ccbf2835: Pushed\n44136fa355b3: Already exists\n1.4.0: digest: sha256:b30852ac…1489 size: 855')},
'La couche de base (9a584a9ec54e) n’est pas renvoyée. Si elle existe dans un autre dépôt du même registre, le client demande au registre de la « monter » sans la renvoyer :',
{code:sh('$ docker push localhost:5000/shop/web:1.0\n9a584a9ec54e: Mounted from shop/api')},
'Le protocole est standardisé par l’OCI (Distribution Specification). Le journal du registre de test montre les étapes :',
{steps:['HEAD /v2/<dépôt>/blobs/<empreinte> : le registre a-t-il déjà cette couche ? 200 si oui, 404 sinon.','POST puis PUT /v2/<dépôt>/blobs/uploads/… : envoi d’une couche manquante.','PUT /v2/<dépôt>/manifests/<tag> : dépôt du manifeste, qui crée ou déplace le tag.']},
{warn:'docker login enregistre les identifiants. Sans gestionnaire d’identifiants configuré, ils sont écrits dans ~/.docker/config.json, simplement encodés en base64 : la documentation le juge moins sûr qu’un credential store.'}]},
{s:2,h:'Tag ou digest',b:[
'Un tag est une étiquette qu’on peut déplacer. Un digest est l’empreinte sha256 d’un manifeste : il désigne toujours exactement le même contenu. Essai réel : on reconstruit et on repousse 1.4.0 avec un autre contenu.',
{code:sh('$ docker push localhost:5000/shop/api:1.4.0\n1.4.0: digest: sha256:95028513…43aa size: 855    # le tag désigne une autre image\n$ docker run --rm localhost:5000/shop/api@sha256:b30852ac…1489\nv1.4                                              # l’ancien digest donne toujours l’ancien contenu')},
'Le digest renvoyé par docker push est ici celui d’un index d’image : un manifeste de plus haut niveau qui pointe vers un manifeste par plateforme (architecture et système). Lu directement dans le registre :',
{code:tx('{\n  "schemaVersion": 2,\n  "mediaType": "application/vnd.oci.image.index.v1+json",\n  "manifests": [\n    {\n      "mediaType": "application/vnd.oci.image.manifest.v1+json",\n      "digest": "sha256:a5116804…",\n      "platform": { "architecture": "amd64", "os": "linux" }\n    },\n    …','Index (JSON)')},
'Le manifeste de la plateforme liste à son tour la configuration et les couches compressées (tar+gzip) avec leurs empreintes ({@couches}).',
{note:'La version 1.1 des spécifications OCI permet de rattacher d’autres objets à une image, comme des signatures ou une liste des composants (SBOM) ; l’API « referrers » les retrouve à partir du digest ({@chaine-confiance}).'}]},
{s:3,h:'Tirer ailleurs',b:[
'Sur le serveur, docker pull récupère l’index, choisit le manifeste qui correspond à la plateforme de la machine, puis seulement les couches absentes. La base, déjà présente, est réutilisée :',
{code:sh('$ docker pull localhost:5000/shop/api:1.4.0\n1.4.0: Pulling from shop/api\n9a584a9ec54e: Already exists\n44136fa355b3: Already exists\nde78ccbf2835: Download complete\n06f2e75e212e: Pull complete\nDigest: sha256:b30852ac…1489\nStatus: Downloaded newer image for localhost:5000/shop/api:1.4.0')},
'Dans Kubernetes, le champ imagePullPolicy décide quand le nœud télécharge l’image :',
{table:[['Valeur','Comportement'],['Always','le kubelet vérifie le registre à chaque démarrage de conteneur'],['IfNotPresent','il télécharge seulement si l’image manque sur le nœud'],['Never','il ne télécharge jamais']]},
{table:[['Si imagePullPolicy est omis et que l’image est…','Valeur choisie'],['désignée par un digest','IfNotPresent'],['taguée :latest','Always'],['sans tag','Always'],['taguée autrement que :latest','IfNotPresent']]},
'La valeur est fixée à la création de l’objet et ne change pas si l’on modifie le tag ensuite. Pour un registre privé, le pod référence un Secret d’identifiants avec imagePullSecrets, dans le même namespace.',
{note:'Docker Hub limite les téléchargements anonymes à 100 par période de 6 heures, par adresse IPv4 ou sous-réseau IPv6 /64 (200 pour un compte personnel authentifié). Un miroir ou un cache de registre évite les échecs en intégration continue.'}]},
{s:4,h:'latest n’est pas « la dernière »',b:[
'latest est seulement le tag utilisé quand on n’en précise pas. Il ne suit rien automatiquement : il n’existe que si quelqu’un a poussé une image avec ce tag. Essai réel sur le registre de test, où seules 1.3.0 et 1.4.0 ont été poussées :',
{code:sh('$ docker pull localhost:5000/shop/api\nUsing default tag: latest\nError response from daemon: … localhost:5000/shop/api:latest: not found')},
'Et quand latest existe, il change de sens à chaque push qui l’utilise. Avec latest et imagePullPolicy: Always (la valeur par défaut pour ce tag), deux pods démarrés à quelques minutes d’écart peuvent tourner avec deux images différentes.',
{code:ym('# à éviter\nimage: registry.example.com/shop/api:latest\n# mieux : une version fixe, ou un digest\nimage: registry.example.com/shop/api@sha256:b30852ac…1489')},
{warn:'Épingler par digest garantit que l’image ne change pas, même si l’éditeur déplace le tag. En contrepartie, on ne reçoit plus automatiquement ses correctifs : Docker conseille de faire proposer les mises à jour de digest par un outil comme Dependabot, sous forme de demandes de fusion à relire.'}]},
{s:5,h:'Le registre, point de passage',b:[
'Le registre découple ceux qui construisent les images de ceux qui les font tourner : l’intégration continue y pousse, les serveurs et les clusters y tirent, et personne n’a besoin d’accéder à la machine de build.',
{steps:['La CI construit l’image et la pousse avec un tag de version.','Le registre stocke les couches une seule fois, quel que soit le nombre de tags et de dépôts qui les utilisent.','Le déploiement référence l’image par son tag ou, mieux, par son digest.','Chaque nœud ne télécharge que les couches qu’il n’a pas encore.']},
'C’est aussi au registre qu’on rattache les contrôles de la chaîne logicielle : analyse des vulnérabilités, signatures, et règles d’admission qui refusent dans le cluster les images non signées ou venues d’un registre non autorisé ({@chaine-confiance}).']}],
recap:['Un nom d’image se lit registre/dépôt:tag ; sans registre, c’est Docker Hub, et sans tag, latest.','docker push et docker pull n’échangent que les couches manquantes ; le protocole OCI vérifie chaque couche par HEAD avant de l’envoyer.','Un tag peut être déplacé ; un digest désigne toujours le même contenu, souvent un index qui pointe vers un manifeste par plateforme.','imagePullPolicy vaut Always pour :latest ou sans tag, IfNotPresent sinon ou avec un digest.','latest n’est que le tag par défaut ; en production, on épingle une version, idéalement par digest.']});

PLUS('registres',{
analogy:[2,'Le tag est l’étiquette collée sur un carton dans un entrepôt : on peut la décoller et la coller sur un autre carton. Le digest est le numéro de série gravé dans le carton lui-même : il ne désigne jamais rien d’autre.'],
cas:{h:'Deux pods, deux versions, un seul tag',b:[
'Après un incident, l’équipe constate que deux pods du même Deployment ne se comportent pas pareil, alors que tous deux utilisent shop/api:latest.',
{steps:['kubectl get pods -o jsonpath=\'{.items[*].status.containerStatuses[*].imageID}\' montre deux digests différents : un nouveau latest a été poussé entre les deux démarrages.','Avec :latest, imagePullPolicy valait Always par défaut : le second pod a téléchargé la nouvelle image.','Correction : déployer un tag de version immuable, ou le digest, et faire proposer les mises à jour par un outil comme Dependabot.']}]},
myths:[['« latest, c’est la version la plus récente. »','C’est le tag par défaut ; il n’existe que si quelqu’un l’a poussé, et désigne ce qui a été poussé en dernier sous ce nom.'],
['« docker push renvoie toute l’image à chaque fois. »','Il demande au registre quelles couches il a déjà (HEAD) et n’envoie que les autres.'],
['« Un tag de version ne peut pas changer. »','Un tag est une étiquette : un nouveau push le déplace. Seul le digest garantit le contenu.']]});

ANIM('registres',1,{t:'Pousser la version 1.4.0',h:220,
els:[['b','loc',20,30,200,170,'machine de build','dim'],['b','lb',40,150,160,30,'base 9a58…','dim'],['b','la',40,110,160,30,'app 1.4.0','acc'],['b','reg',300,30,200,170,'registre','dim'],['b','rb',320,150,160,30,'base 9a58…','dim'],['b','ra',320,110,160,30,'app 1.4.0','acc'],['b','rm',320,60,160,34,'manifeste 1.4.0','req'],['a','q',220,165,318,165,'ctl'],['a','u',220,125,318,125,'req'],['t','cap',260,214,'']],
frames:[
['Le registre a déjà la couche de base, envoyée avec la 1.3.0.',{ra:{o:0},rm:{o:0},q:{o:0},u:{o:0}}],
['HEAD sur la base : le registre répond 200, il l’a déjà. Elle n’est pas renvoyée.',{q:{o:1},rb:{c:'ok'},cap:{l:'Layer already exists',c:'ok'}}],
['HEAD sur la couche app : 404. Le client l’envoie (POST puis PUT).',{u:{o:1},ra:{o:1},cap:{l:'Pushed',c:'acc'}}],
['Enfin, PUT du manifeste : le tag 1.4.0 désigne désormais cette liste de couches.',{rm:{o:1},cap:{l:'1.4.0: digest: sha256:b308…',c:'req'}}]]});
