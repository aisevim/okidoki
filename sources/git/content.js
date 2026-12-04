const CH=[];
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);const m=v=>Math.max(0,Math.min(255,Math.round(f<0?v*(1+f):v+(255-v)*f)));return '#'+[n>>16,n>>8&255,n&255].map(v=>m(v).toString(16).padStart(2,'0')).join('')};
const N=(id,x,y,w,d,h,c,l,o)=>Object.assign({id,x,y,z:0,w,d,h,c,l,lp:'tag'},o||{});
const sh=t=>({lang:'sh',text:t}),tx=(t,n)=>({lang:'txt',text:t,name:n});
/* PLUS(id,{analogy:[step,text,afterBlock], add:{step:[blocks]}, cas:{h,b}, myths:[[faux,vrai]]}) completes a lesson's detailed course */
const PLUSES=[];const PLUS=(id,o)=>PLUSES.push([id,o]);
/* ANIM(id, step, {t,h,els,frames}, position) adds a step-by-step animation to a section of the detailed course */
const ANIMS=[];const ANIM=(id,n,a,at)=>ANIMS.push([id,n,a,at]);
const LS=[];const L=o=>LS.push(o);

/* ================================================================
   Formation Git — leçons d’essai (thèmes A et C)
   Sorties : essais réels avec Git 2.43.0, configuration isolée, dates fixées
   (scripts et sorties : VERIFICATION.md)
   ================================================================ */

L({id:'trois-zones',t:'Les trois zones de Git',sub:'Copie de travail, index et dépôt : où vit chaque version d’un fichier.',min:8,lvl:'Débutant',
essai:{outil:'Git 2.43.0',date:'2026-12-01',script:'trois-zones'},
learn:['Nommer les trois zones : copie de travail, index et dépôt','Faire passer un fichier d’une zone à l’autre avec `git add` et `git commit`','Lire `git status` et son format court','Comparer les zones avec `git diff` et `git diff --staged`','Retirer un fichier de l’index et annuler une modification avec `git restore`'],
refs:[['Pro Git, 1.3 : Rudiments de Git','https://git-scm.com/book/fr/v2/D%c3%a9marrage-rapide-Rudiments-de-Git'],
['Pro Git, 2.2 : Enregistrer des modifications dans le dépôt','https://git-scm.com/book/fr/v2/Les-bases-de-Git-Enregistrer-des-modifications-dans-le-d%c3%a9p%c3%b4t'],
['git-add','https://git-scm.com/docs/git-add'],['git-status','https://git-scm.com/docs/git-status'],['git-diff','https://git-scm.com/docs/git-diff'],
['git-restore','https://git-scm.com/docs/git-restore'],['Glossaire de Git (gitglossary)','https://git-scm.com/docs/gitglossary']],
read:[
{s:0,h:'Où va une modification ?',b:[
'Git ne garde pas chaque frappe au clavier. Une version n’entre dans l’historique que lorsque tu le demandes, et en deux temps : tu choisis ce que tu veux enregistrer, puis tu l’enregistres.',
'Entre ces deux moments, un même fichier peut exister en plusieurs versions, à trois endroits. Pro Git les appelle le répertoire de travail, la zone d’index et le répertoire Git ; on dit aussi copie de travail, index et dépôt.',
{table:[['Zone','Ce qu’elle contient','Où elle est'],['copie de travail','les fichiers que tu vois et que tu modifies','le dossier du projet'],['index','le contenu du prochain commit, en préparation','un fichier : `.git/index`'],['dépôt','tous les commits enregistrés','le dossier `.git`']]},
'Pour commencer, `git init` crée le dépôt : un dossier caché `.git` dans le dossier du projet. L’option `-b main` donne son nom à la première branche.',
{code:sh(`$ git init -b main
Initialized empty Git repository in /tmp/git-trois-zones/.git/`)},
{note:'Les sorties de commandes de cette formation sont montrées telles que Git les affiche en anglais. Selon la langue de ton système, Git peut les afficher traduites : Pro Git en français montre par exemple « Sur la branche master ».'}]},
{s:1,h:'La copie de travail',b:[
'La copie de travail, ce sont les fichiers du projet, tels qu’ils sont sur ton disque. D’après le glossaire de Git, elle contient normalement le contenu du dernier commit, plus les modifications que tu as faites et pas encore enregistrées.',
'Un fichier que tu viens de créer est non suivi : Git le voit, mais il ne l’enregistrera pas tant que tu ne le lui demandes pas. Cela évite d’enregistrer par accident des fichiers produits par un programme.',
{code:sh(`$ echo "Bonjour" > accueil.txt
$ git status
On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
	accueil.txt

nothing added to commit but untracked files present (use "git add" to track)`)},
'`git status` range les fichiers en trois familles : ce qui sera enregistré au prochain commit, ce qui est modifié mais pas encore choisi, et ce qui n’est pas suivi.']},
{s:2,h:'Indexer : git add',b:[
'L’index, aussi appelé zone de préparation (staging area en anglais), est ce qui sert à préparer le contenu du prochain commit. Pro Git précise que c’est un simple fichier, en général rangé dans le dossier `.git`.',
'`git add` copie dans l’index le contenu du fichier tel qu’il est au moment où tu lances la commande. La même commande sert aussi à faire suivre un fichier nouveau.',
{code:sh(`$ git add accueil.txt
$ git status
On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
	new file:   accueil.txt`)},
'Tu peux lancer `git add` plusieurs fois avant de valider, sur plusieurs fichiers : l’index se remplit petit à petit.',
{note:'Avant le tout premier commit, `git status` propose `git rm --cached` pour retirer un fichier de l’index. Une fois qu’il existe un commit, il propose `git restore --staged` (dernière étape).'}]},
{s:3,h:'Valider : git commit',b:[
'`git commit` enregistre le contenu de l’index dans le dépôt. Le glossaire le définit ainsi : créer un commit qui représente l’état actuel de l’index, et faire avancer HEAD (la branche courante) jusqu’à ce commit.',
{code:sh(`$ git commit -m "Ajoute l’accueil"
[main (root-commit) e0b428c] Ajoute l’accueil
 1 file changed, 1 insertion(+)
 create mode 100644 accueil.txt`)},
{table:[['Morceau de la sortie','Sens'],['main','la branche sur laquelle le commit est enregistré'],['root-commit','le premier commit du dépôt, sans parent'],['e0b428c','le début de l’empreinte du commit, qui l’identifie'],['1 file changed, 1 insertion(+)','le résumé des changements']]},
'L’empreinte est calculée à partir du contenu : Pro Git explique qu’il est impossible de modifier le contenu d’un fichier ou d’un répertoire enregistré sans que Git s’en aperçoive. Seul ce qui est dans l’index est enregistré ; le reste demeure modifié sur le disque.']},
{s:4,h:'Trois versions du même fichier',b:[
'`git add` indexe le fichier tel qu’il est à ce moment-là. Si tu le modifies ensuite, l’index garde l’ancienne version : le fichier apparaît alors à la fois dans « à valider » et dans « non indexé ».',
{code:sh(`$ echo "Bonjour à tous" > accueil.txt
$ git add accueil.txt
$ echo "Bonjour à toutes et à tous" > accueil.txt
$ git status -s
MM accueil.txt`)},
'Le format court (`-s`) donne deux lettres par fichier. D’après la documentation de `git status`, la lettre de gauche décrit l’index et celle de droite la copie de travail.',
{table:[['Code','Index','Copie de travail'],['??','—','fichier non suivi'],['A','fichier ajouté','pas d’autre changement'],[' M','pas de changement','modifié depuis l’index'],['M','modifié','pas d’autre changement'],['MM','modifié','encore modifié depuis']]},
'Ici, trois versions existent : « Bonjour » dans le dernier commit, « Bonjour à tous » dans l’index, « Bonjour à toutes et à tous » dans la copie de travail. Pour enregistrer la dernière, il faut relancer `git add`.']},
{s:5,h:'Comparer les zones : git diff',b:[
'`git diff` compare deux zones. Sans option, il compare la copie de travail à l’index : il montre ce que tu pourrais encore indexer.',
{code:sh(`$ git diff
diff --git a/accueil.txt b/accueil.txt
index 841b1a7..a846765 100644
--- a/accueil.txt
+++ b/accueil.txt
@@ -1 +1 @@
-Bonjour à tous
+Bonjour à toutes et à tous`)},
'Avec `--staged` (synonyme de `--cached`), il compare l’index au dernier commit : c’est exactement ce que le prochain `git commit` enregistrera.',
{code:sh(`$ git diff --staged
diff --git a/accueil.txt b/accueil.txt
index 632e4fe..841b1a7 100644
--- a/accueil.txt
+++ b/accueil.txt
@@ -1 +1 @@
-Bonjour
+Bonjour à tous`)},
{table:[['Commande','Compare','Montre'],['git diff','copie de travail ↔ index','ce qui n’est pas encore indexé'],['git diff --staged','index ↔ dernier commit','ce que `git commit` enregistrera'],['git diff HEAD','copie de travail ↔ dernier commit','ce que `git commit -a` enregistrerait']]},
{note:'`git diff` seul ne montre donc pas tous les changements depuis le dernier commit : seulement ceux qui ne sont pas encore indexés.'}]},
{s:6,h:'Revenir en arrière : git restore',b:[
'`git restore` remet un fichier dans un état précédent. D’après sa documentation, sans option il restaure la copie de travail à partir de l’index ; avec `--staged`, il restaure l’index à partir du dernier commit.',
{code:sh(`$ git commit -m "Salue tout le monde"
[main 31d37e7] Salue tout le monde
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git status -s
 M accueil.txt
$ git restore accueil.txt
$ git status -s`)},
{warn:'`git restore` sans option écrase le fichier de la copie de travail. Ici, « Bonjour à toutes et à tous » n’avait jamais été indexé ni validé : cette version est perdue, et Git ne peut pas la retrouver.'},
'Pour retirer un fichier de l’index sans toucher à la copie de travail, on utilise `--staged` :',
{code:sh(`$ echo "Merci" > merci.txt
$ git add merci.txt
$ git restore --staged merci.txt
$ git status -s
?? merci.txt`)},
'Enfin, `git commit -a` indexe automatiquement tous les fichiers déjà suivis avant de valider. Il n’ajoute pas les fichiers non suivis : merci.txt est resté en dehors.',
{code:sh(`$ echo "Bonjour à tous !" > accueil.txt
$ git commit -a -m "Ponctue"
[main 3881856] Ponctue
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git status -s
?? merci.txt`)}]}],
quiz:[
{q:'Tu modifies accueil.txt après un `git add`, sans relancer `git add`. Que contient le prochain commit ?',c:['La dernière version du fichier','La version du moment du `git add`','Rien : le fichier est ignoré'],r:1,e:'`git add` copie le fichier tel qu’il est quand tu lances la commande. La retouche reste dans la copie de travail : `git status -s` affiche MM.'},
{q:'Quelle commande montre ce que le prochain `git commit` va enregistrer ?',c:['`git diff`','`git diff --staged`','`git log`'],r:1,e:'`git diff --staged` compare l’index au dernier commit. `git diff` seul compare la copie de travail à l’index.'},
{q:'Que fait `git restore accueil.txt`, sans option ?',c:['Il retire le fichier de l’index','Il remplace le fichier de la copie de travail par la version de l’index','Il annule le dernier commit'],r:1,e:'Sans option, `git restore` restaure la copie de travail à partir de l’index. Une modification jamais indexée est alors perdue (essai réel).'},
{q:'Dans `git status -s`, que veut dire ?? devant un fichier ?',c:['Le fichier est en conflit','Le fichier n’est pas suivi','Le fichier a été supprimé'],r:1,e:'?? marque un fichier non suivi : Git le voit, mais il n’a jamais été indexé.'}],
recap:['Un fichier vit dans trois zones : la copie de travail (ce que tu modifies), l’index (le prochain commit en préparation) et le dépôt (les commits enregistrés).','`git add` copie le fichier tel qu’il est à cet instant dans l’index ; `git commit` enregistre l’index dans le dépôt.','Dans `git status -s`, la lettre de gauche décrit l’index et celle de droite la copie de travail (MM : indexé, puis encore modifié).','`git diff` montre ce qui n’est pas indexé ; `git diff --staged` montre ce que le prochain commit enregistrera.','`git restore --staged` retire de l’index ; `git restore` sans option écrase la copie de travail, et une version jamais indexée est alors perdue (vérifié).'],
scene:'graphe',
nodes:[
N('you',-2.4,2.2,1.4,1.6,1.3,'orange','toi',{kk:'person',gk:'utilisateur'}),
N('wt',0,0,4.6,6,.15,'slate','copie de travail',{kk:'plat',gk:'copie-de-travail'}),
N('idx',5.2,0,4.6,6,.15,'yellow','index',{kk:'plat',gk:'index'}),
N('repo',10.4,0,4.6,6,.15,'blue','dépôt (.git)',{kk:'plat',gk:'depot'}),
N('f',.3,1.2,4,1.3,1.2,'teal','accueil.txt',{kk:'doc',s:'Bonjour',gk:'fichier'}),
N('m',.3,3.4,4,1.3,1,'gray','merci.txt',{kk:'doc',s:'non suivi',gk:'non-suivi'}),
N('fi',5.5,1.2,4,1.3,1.2,'yellow','accueil.txt',{kk:'doc',s:'Bonjour',gk:'index'}),
N('c1',12.1,3.8,1.2,1.2,.6,'blue','e0b428c',{kk:'commit',gk:'commit'}),
N('c2',12.1,1.2,1.2,1.2,.6,'blue','31d37e7',{kk:'commit',gk:'commit'})],
wires:[['c2','c1','']],
steps:[
{k:'pb',t:'Où va une modification ?',show:['you','wt','idx','repo','f'],hl:['f'],flows:[['you','f','req']],
simple:'Tu modifies un fichier. Tant que tu ne l’as pas enregistré dans Git, il n’existe que sur ton disque.',
p:'Une version entre dans l’historique en deux temps : tu choisis ce que tu veux enregistrer, puis tu l’enregistres. Entre les deux, un fichier peut exister en plusieurs versions, à trois endroits différents.',
code:sh(`$ git init -b main
Initialized empty Git repository in /tmp/git-trois-zones/.git/`)},
{k:'co',t:'La copie de travail',hl:['wt','f'],set:{f:{s:'non suivi'}},
simple:'La copie de travail, ce sont les fichiers que tu vois et que tu modifies.',
p:'Un fichier nouveau y est non suivi : Git le voit, mais ne l’enregistrera pas tant que tu ne le lui demandes pas. `git status` le range dans « Untracked files ».',
code:sh(`$ echo "Bonjour" > accueil.txt
$ git status
# extrait
Untracked files:
	accueil.txt`)},
{k:'me',t:'Indexer : git add',simpl:'L’index est dessiné comme une zone qui contient le fichier. En réalité, c’est un fichier (.git/index) qui liste les fichiers suivis ; leur contenu est rangé comme objet dans le dépôt (glossaire de Git).',add:['fi'],hl:['idx','fi'],set:{f:{s:'Bonjour'}},flows:[['f','fi','data']],
simple:'`git add` pose une copie du fichier, tel qu’il est maintenant, dans l’index : c’est le brouillon du prochain commit.',
p:'L’index, ou zone de préparation, est un fichier du dossier `.git` qui contient ce qui fera partie du prochain commit. Tu peux y ajouter plusieurs fichiers, en plusieurs fois.',
code:sh(`$ git add accueil.txt
$ git status
# extrait
Changes to be committed:
	new file:   accueil.txt`)},
{k:'me',t:'Valider : git commit',rappel:{q:'Après `git commit`, l’index est-il vidé ?',c:['Oui, il repart de zéro','Non : il contient toujours ce qui vient d’être validé'],r:1,e:'L’index reste identique au commit qu’on vient de créer : `git status -s` n’affiche plus rien pour accueil.txt, puisque copie de travail, index et dernier commit sont pareils.'},add:['c1'],hl:['c1'],flows:[['fi','c1','data']],stats:[['dernier commit','e0b428c'],['branche','main']],
simple:'`git commit` enregistre le contenu de l’index dans le dépôt : un instantané avec ton nom, la date et un message.',
p:'Le commit reçoit une empreinte calculée à partir de son contenu (e0b428c en version courte). Seul ce qui est dans l’index est enregistré.',
code:sh(`$ git commit -m "Ajoute l’accueil"
[main (root-commit) e0b428c] Ajoute l’accueil
 1 file changed, 1 insertion(+)
 create mode 100644 accueil.txt`)},
{k:'me',t:'Trois versions du même fichier',hl:['f','fi'],set:{f:{s:'Bonjour à toutes et à tous'},fi:{s:'Bonjour à tous'}},flows:[['f','fi','data']],
simple:'Si tu modifies encore un fichier après `git add`, l’index garde l’ancienne version : le fichier existe alors en trois versions.',
p:'Dans `git status -s`, la lettre de gauche décrit l’index et celle de droite la copie de travail. MM veut dire : modifié dans l’index, puis encore modifié. Pour enregistrer la dernière version, il faut relancer `git add`.',
code:sh(`$ echo "Bonjour à tous" > accueil.txt
$ git add accueil.txt
$ echo "Bonjour à toutes et à tous" > accueil.txt
$ git status -s
MM accueil.txt`)},
{k:'me',t:'Comparer les zones : git diff',hl:['f','fi','c1'],flows:[['f','fi','ctl'],['fi','c1','ctl']],links:[['f','fi','git diff'],['fi','c1','git diff --staged']],
simple:'`git diff` montre ce qui n’est pas encore indexé ; `git diff --staged` montre ce que le prochain commit enregistrera.',
p:'`git diff` compare la copie de travail à l’index. `git diff --staged` compare l’index au dernier commit. `git diff HEAD` compare la copie de travail au dernier commit.',
code:sh(`$ git diff --staged
# extrait
-Bonjour
+Bonjour à tous
$ git diff
# extrait
-Bonjour à tous
+Bonjour à toutes et à tous`)},
{k:'ca',t:'Revenir en arrière : git restore',add:['c2','m'],hl:['f','m'],bad:['f'],set:{f:{s:'Bonjour à tous'},fi:{s:'Bonjour à tous'}},flows:[['fi','f','bad'],['c2','fi','res']],stats:[['dernier commit','31d37e7'],['branche','main']],
simple:'`git restore --staged` retire un fichier de l’index. `git restore` sans option écrase ta modification dans la copie de travail.',
p:'Ici, « Bonjour à toutes et à tous » n’avait jamais été indexé ni validé : `git restore` l’a remplacé par la version de l’index, et cette version est perdue. merci.txt, retiré de l’index avec `--staged`, est redevenu non suivi.',
code:sh(`$ git restore accueil.txt
$ git add merci.txt
$ git restore --staged merci.txt
$ git status -s
?? merci.txt`)}]});

PLUS('trois-zones',{
analogy:[2,'Pense à un colis que tu prépares. Les objets sur ta table sont la copie de travail. Ceux que tu poses dans le carton sont l’index : tu peux en ajouter, en retirer, en remplacer. Fermer et étiqueter le carton, c’est le commit : son contenu ne bouge plus.'],
cas:{h:'« J’ai fait git commit, mais ma dernière modification n’y est pas »',b:[
'Tu as modifié un fichier, lancé `git add`, retouché le fichier, puis lancé `git commit`. Le commit contient la version d’avant la retouche.',
{steps:['Regarder `git status -s` : le fichier apparaît encore avec un M dans la colonne de droite, il reste donc une modification non indexée.','Comparer avec `git diff` : la retouche apparaît, c’est elle qui manque au commit.','Lancer `git add` sur le fichier, puis un nouveau commit (ou corriger le précédent, ce que verra une prochaine leçon).']},
'La cause : `git add` copie le fichier tel qu’il est au moment où tu lances la commande. La documentation de `git add` le précise : pour inclure les changements suivants, il faut relancer `git add`.']},
myths:[['« `git add` enregistre le fichier dans l’historique. »','Il le copie seulement dans l’index. Rien n’est dans l’historique avant `git commit`.'],
['« `git diff` montre tout ce qui a changé depuis le dernier commit. »','Il ne montre que ce qui n’est pas indexé. Pour ce qui est indexé : `git diff --staged` ; pour tout : `git diff HEAD`.'],
['« `git commit -a` enregistre tous les fichiers du dossier. »','Il indexe seulement les fichiers déjà suivis. Un fichier nouveau, comme merci.txt ici, reste en dehors (vérifié).']]});

ANIM('trois-zones',4,{t:'Un fichier, trois versions',h:210,
els:[['b','w',20,50,170,90,'copie de travail|Bonjour','dim'],['b','i',215,50,170,90,'index|—','dim'],['b','d',410,50,170,90,'dernier commit|Bonjour','acc'],['t','m',300,175,'']],
frames:[
['Après le premier commit, les trois zones contiennent la même version : « Bonjour ».',{w:{l:'copie de travail|Bonjour'},i:{l:'index|Bonjour'},m:{l:'git status -s : rien'}}],
['Tu écris « Bonjour à tous » : seule la copie de travail change.',{w:{l:'copie de travail|Bonjour à tous',c:'acc'},m:{l:'git status -s :  M'}}],
['git add copie cette version dans l’index.',{i:{l:'index|Bonjour à tous',c:'acc'},m:{l:'git status -s : M'}}],
['Tu retouches le fichier : la copie de travail s’éloigne à nouveau de l’index.',{w:{l:'copie de travail|… toutes et à tous',c:'warn'},m:{l:'git status -s : MM',c:'warn'}}]]});

L({id:'fusionner',t:'Fusionner deux branches',sub:'Avance rapide, fusion à trois sources et commit de fusion.',min:9,lvl:'Débutant',
essai:{outil:'Git 2.43.0',date:'2026-12-01',script:'fusionner'},pre:['trois-zones'],
learn:['Reconnaître une avance rapide et une vraie fusion','Expliquer la fusion à trois sources et l’ancêtre commun','Lire un commit de fusion et ses deux parents','Choisir entre `--ff-only` et `--no-ff`','Comprendre pourquoi Git refuse une fusion quand des modifications locales sont en jeu'],
refs:[['Pro Git, 3.2 : Branches et fusions, les bases','https://git-scm.com/book/fr/v2/Les-branches-avec-Git-Branches-et-fusions%c2%a0:-les-bases'],
['git-merge','https://git-scm.com/docs/git-merge'],['git-merge-base','https://git-scm.com/docs/git-merge-base'],
['Glossaire de Git (gitglossary)','https://git-scm.com/docs/gitglossary']],
read:[
{s:0,h:'Réunir deux lignes de travail',b:[
'Une branche est une ligne de développement. Pour corriger un détail sans déranger la branche principale, on crée une branche, on y fait des commits, puis on les ramène dans main : c’est la fusion (merge).',
'Le glossaire définit la fusion comme le fait d’apporter le contenu d’une autre branche dans la branche courante. Git repère les changements faits depuis que les branches se sont séparées, puis les applique ensemble.',
{code:sh(`$ git switch -c correctif
Switched to a new branch 'correctif'
$ echo "Bonjour à tous" > accueil.txt
$ git commit -qam "Salue tout le monde"
$ git switch main
Switched to branch 'main'`)},
'Ici, main pointe encore sur le premier commit, e0b428c, et correctif a un commit de plus. `git merge` se lance toujours depuis la branche qui reçoit : on se place sur main, puis on fusionne correctif.']},
{s:1,h:'L’avance rapide',b:[
'Quand la branche courante n’a pas bougé depuis la création de l’autre, il n’y a rien à réunir : le commit à fusionner descend directement du commit courant. Git se contente alors d’avancer l’étiquette main. C’est l’avance rapide (fast-forward).',
{code:sh(`$ git merge correctif
Updating e0b428c..7380b8d
Fast-forward
 accueil.txt | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git log --oneline --graph --all
* 7380b8d Salue tout le monde
* e0b428c Ajoute l’accueil`)},
'Aucun nouveau commit n’est créé : l’historique reste une ligne droite. La branche correctif pointe au même endroit que main ; on peut la supprimer.',
{code:sh(`$ git branch -d correctif
Deleted branch correctif (was 7380b8d).`)},
{note:'`git branch -d` ne supprime que l’étiquette. Le commit 7380b8d reste dans l’historique de main.'}]},
{s:2,h:'Quand l’historique a divergé',b:[
'Cette fois, une branche lisezmoi reçoit un commit, et main en reçoit un autre de son côté. Aucune des deux ne descend de l’autre : l’historique a divergé.',
{code:sh(`$ git log --oneline --graph --all
* 8f8394e Ajoute les remerciements
| * 0eb5381 Ajoute le lisez-moi
|/  
* 7380b8d Salue tout le monde
* e0b428c Ajoute l’accueil`)},
'Le point où elles se sont séparées s’appelle l’ancêtre commun. `git merge-base` le trouve : d’après sa documentation, c’est le meilleur ancêtre commun des deux commits, celui qui sert de base à une fusion à trois sources.',
{code:sh(`$ git merge-base main lisezmoi
7380b8d89116563bf14d5b51216aeb6c05fb2d65`)}]},
{s:3,h:'La fusion à trois sources',b:[
'Pro Git décrit la méthode : Git prend trois instantanés, les deux bouts de branche et leur plus proche ancêtre commun. Il en déduit ce que chaque branche a changé, crée un nouvel instantané qui réunit les deux, puis un commit de fusion qui pointe dessus.',
{code:sh(`$ git merge lisezmoi -m "Fusionne lisezmoi"
Merge made by the 'ort' strategy.
 LISEZMOI.md | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 LISEZMOI.md
$ git log --oneline --graph --all
*   168cf35 Fusionne lisezmoi
|\\  
| * 0eb5381 Ajoute le lisez-moi
* | 8f8394e Ajoute les remerciements
|/  
* 7380b8d Salue tout le monde
* e0b428c Ajoute l’accueil`)},
'« ort » est le nom de la méthode de fusion utilisée par défaut quand on fusionne une seule branche, d’après la documentation de `git merge`. Pro Git, plus ancien, montre recursive : c’était la méthode précédente, qu’ort remplace.',
{steps:['Base : 7380b8d (l’ancêtre commun).','Côté main : merci.txt a été ajouté.','Côté lisezmoi : LISEZMOI.md a été ajouté.','Résultat : un instantané qui contient les deux fichiers, enregistré dans le commit 168cf35.']}]},
{s:4,h:'Un commit à deux parents',b:[
'Un commit ordinaire a un parent : le commit d’avant. Un commit de fusion en a deux, les bouts des branches fusionnées. `git cat-file -p` affiche le contenu d’un objet de Git, mis en forme selon son type :',
{code:sh(`$ git cat-file -p HEAD
tree a72407ec248667ecdbe5d4b4457d93b0e8b4824e
parent 8f8394e05e3854a1e42d2f3520d4ca8964cbb731
parent 0eb53816f6a570266eae3e6bc065074051896314
author Ada <ada@exemple.fr> 1796114400 +0100
committer Ada <ada@exemple.fr> 1796114400 +0100

Fusionne lisezmoi`)},
{table:[['Ligne','Sens'],['tree','l’instantané des fichiers après la fusion'],['parent 8f8394e…','le bout de main avant la fusion'],['parent 0eb5381…','le bout de lisezmoi'],['author, committer','qui a écrit le commit, qui l’a enregistré, et quand']]},
'Relancer la fusion ne fait plus rien : tous les commits de lisezmoi sont déjà des ancêtres de main.',
{code:sh(`$ git merge lisezmoi
Already up to date.`)}]},
{s:5,h:'Choisir : --ff-only et --no-ff',b:[
'Par défaut (`--ff`), Git fait une avance rapide quand c’est possible, et un commit de fusion sinon. Deux options changent ce choix :',
{table:[['Option','Avance rapide possible','Historique divergé'],['--ff (défaut)','avance rapide','commit de fusion'],['--no-ff','commit de fusion quand même','commit de fusion'],['--ff-only','avance rapide','refus, code d’erreur']]},
'`--ff-only` refuse une fusion qui demanderait un commit de fusion :',
{code:sh(`$ git merge --ff-only lisezmoi
hint: Diverging branches can't be fast-forwarded, you need to either:
hint: 
hint: 	git merge --no-ff
hint: 
hint: or:
hint: 
hint: 	git rebase
hint: 
hint: Disable this message with "git config advice.diverging false"
fatal: Not possible to fast-forward, aborting.`)},
'`--no-ff` crée un commit de fusion même quand une avance rapide suffirait. L’historique garde alors la trace que ces commits venaient d’une branche :',
{code:sh(`$ git merge --no-ff doc -m "Fusionne doc"
Merge made by the 'ort' strategy.
 aide.txt | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 aide.txt
$ git log --oneline --graph
# extrait
*   43f0527 Fusionne doc
|\\  
| * ff9f851 Ajoute l’aide
|/  
*   168cf35 Fusionne lisezmoi`)},
{note:'Le réglage `merge.ff` fixe le comportement par défaut : false équivaut à `--no-ff`, only à `--ff-only`.'}]},
{s:6,h:'Une fusion refusée',b:[
'La documentation de `git merge` conseille de valider son propre travail avant de fusionner. Si des modifications non validées touchent un fichier que la fusion doit changer, `git merge` s’arrête sans rien faire :',
{code:sh(`$ echo "Bonjour, chers amis" > accueil.txt
$ git merge titre
error: Your local changes to the following files would be overwritten by merge:
	accueil.txt
Please commit your changes or stash them before you merge.
Aborting
Updating 43f0527..499bfc8`)},
'Rien n’a changé : main est toujours sur 43f0527 et la modification locale est intacte. Il faut d’abord valider cette modification, la mettre de côté (`git stash`), ou l’abandonner. Ici, on l’abandonne, puis on relance :',
{code:sh(`$ git restore accueil.txt
$ git merge titre
Updating 43f0527..499bfc8
Fast-forward
 accueil.txt | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git log --oneline -1 ORIG_HEAD
43f0527 Fusionne doc`)},
'Avant chaque fusion, Git note dans `ORIG_HEAD` où se trouvait la branche : c’est un repère pour revenir en arrière si la fusion ne convient pas.',
{warn:'Si les deux branches ont modifié différemment la même partie d’un fichier, Git ne peut pas choisir : il s’arrête avec un conflit, sans créer le commit de fusion. `git merge --abort` revient à l’état d’avant. Les conflits ont leur propre leçon.'}]}],
quiz:[
{q:'main n’a pas bougé depuis la création de correctif. Que fait `git merge correctif` ?',c:['Il crée un commit de fusion','Il avance l’étiquette main jusqu’au dernier commit de correctif','Il refuse de fusionner'],r:1,e:'C’est l’avance rapide : aucun nouveau commit (sortie réelle : Fast-forward).'},
{q:'Combien de parents a le commit créé par une fusion à trois sources ?',c:['Un','Deux','Trois'],r:1,e:'Deux : les bouts des deux branches. L’ancêtre commun sert au calcul, mais n’est pas un parent (`git cat-file -p HEAD` montre deux lignes parent).'},
{q:'Que fait `git merge --ff-only` quand l’historique a divergé ?',c:['Il crée quand même un commit de fusion','Il refuse et s’arrête avec une erreur','Il déplace les commits de l’autre branche'],r:1,e:'Il refuse : « fatal: Not possible to fast-forward, aborting. » (essai réel).'},
{q:'Tu as modifié accueil.txt sans le valider, et la fusion doit changer ce fichier. Que fait `git merge` ?',c:['Il écrase ta modification','Il refuse de commencer, sans rien changer','Il mélange ta modification au résultat'],r:1,e:'Git s’arrête avec « Your local changes … would be overwritten by merge » et ne change rien.'}],
recap:['Fusionner, c’est apporter le travail d’une autre branche dans la branche courante : on se place sur la branche qui reçoit, puis `git merge`.','Si la branche courante n’a pas bougé, Git fait une avance rapide : il avance l’étiquette, sans nouveau commit (vérifié).','Si l’historique a divergé, Git fait une fusion à trois sources à partir de l’ancêtre commun (`git merge-base`) et crée un commit de fusion à deux parents (vérifié).','`--ff-only` refuse toute fusion qui demanderait un commit de fusion ; `--no-ff` en crée un même quand une avance rapide suffirait (vérifié).','`git merge` refuse de démarrer si des modifications locales touchent un fichier à fusionner : valide, mets de côté ou abandonne-les d’abord (vérifié).'],
scene:'graphe',
nodes:[
N('c1',0,2.6,1.2,1.2,.7,'blue','e0b428c',{kk:'commit',s:'Ajoute l’accueil',gk:'commit'}),
N('c2',3.4,2.6,1.2,1.2,.7,'orange','7380b8d',{kk:'commit',s:'Salue tout le monde',gk:'commit'}),
N('c3',6.8,2.6,1.2,1.2,.7,'blue','8f8394e',{kk:'commit',s:'Ajoute les remerciements',gk:'commit'}),
N('c4',6.8,.1,1.2,1.2,.7,'violet','0eb5381',{kk:'commit',s:'Ajoute le lisez-moi',gk:'commit'}),
N('mg',10.2,2.6,1.2,1.2,.7,'yellow','168cf35',{kk:'commit',s:'Fusionne lisezmoi',gk:'commit-de-fusion'}),
N('rm',-.6,5,2.4,.7,.9,'blue','main',{kk:'ref',gk:'branche'}),
N('rc',2.8,1.3,2.4,.7,.9,'orange','correctif',{kk:'ref',pd:'down',gk:'branche'}),
N('rl',6.2,-1.3,2.4,.7,.9,'violet','lisezmoi',{kk:'ref',pd:'down',gk:'branche'}),
N('wt',12.6,-.6,3.4,1.3,1.2,'teal','accueil.txt',{kk:'doc',s:'modifié',gk:'copie-de-travail'})],
wires:[['c2','c1',''],['c3','c2',''],['c4','c2',''],['mg','c3',''],['mg','c4','']],
steps:[
{k:'pb',t:'Réunir deux lignes de travail',show:['c1','c2','rm','rc'],hl:['c2','rc'],stats:[['main','e0b428c'],['correctif','7380b8d']],
simple:'Tu as corrigé un détail sur une branche à part. Il faut maintenant ramener ce travail dans la branche principale.',
p:'main est restée sur e0b428c ; la branche correctif a un commit de plus. Fusionner, c’est apporter le travail d’une autre branche dans la branche courante : on se place sur main, puis on lance `git merge correctif`.',
code:sh(`$ git switch main
Switched to branch 'main'
$ git merge correctif`)},
{k:'co',t:'L’avance rapide',rm:['rc'],hl:['rm','c2'],set:{rm:{x:2.8}},stats:[['main','7380b8d'],['nouveau commit','aucun']],
simple:'main n’avait pas bougé : Git avance simplement l’étiquette main jusqu’au commit de correctif.',
p:'C’est l’avance rapide (fast-forward) : le commit à fusionner descend directement du commit courant, donc il n’y a rien à réunir et aucun nouveau commit n’est créé. On peut ensuite supprimer l’étiquette correctif.',
code:sh(`$ git merge correctif
Updating e0b428c..7380b8d
Fast-forward
 accueil.txt | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)
$ git branch -d correctif
Deleted branch correctif (was 7380b8d).`)},
{k:'me',t:'Quand l’historique a divergé',rappel:{q:'Pourquoi l’avance rapide est-elle impossible ici ?',c:['Parce que lisezmoi a plusieurs commits','Parce que main et lisezmoi ont chacune avancé depuis leur ancêtre commun','Parce que main est protégée'],r:1,e:'Aucune des deux branches ne descend de l’autre : il faut une fusion à trois sources.'},add:['c3','c4','rl'],hl:['c2'],set:{rm:{x:6.2}},stats:[['ancêtre commun','7380b8d']],
simple:'main et lisezmoi ont chacune avancé de leur côté : leur histoire s’est séparée au commit 7380b8d.',
p:'Aucune des deux branches ne descend de l’autre, l’avance rapide est impossible. `git merge-base` trouve le point de séparation, l’ancêtre commun : c’est la base de la fusion à trois sources.',
code:sh(`$ git merge-base main lisezmoi
7380b8d89116563bf14d5b51216aeb6c05fb2d65`)},
{k:'me',t:'La fusion à trois sources',add:['mg'],hl:['mg'],set:{rm:{x:9.6}},flows:[['c2','mg','data'],['c3','mg','data'],['c4','mg','data']],stats:[['main','168cf35'],['sources','3']],
simple:'Git compare les deux versions avec leur point de départ commun, puis crée un commit qui réunit les deux.',
p:'Trois instantanés servent : l’ancêtre commun et les deux bouts de branche. Git en déduit ce que chaque côté a changé et enregistre le résultat dans un commit de fusion. ort est la méthode utilisée par défaut.',
code:sh(`$ git merge lisezmoi -m "Fusionne lisezmoi"
Merge made by the 'ort' strategy.
 LISEZMOI.md | 1 +
 1 file changed, 1 insertion(+)
 create mode 100644 LISEZMOI.md`)},
{k:'no',t:'Un commit à deux parents',hl:['mg','c3','c4'],
simple:'Un commit ordinaire a un parent. Un commit de fusion en a deux : les bouts des deux branches.',
p:'`git cat-file -p HEAD` affiche le contenu du commit : un tree (l’instantané) et deux lignes parent. Relancer `git merge lisezmoi` ne fait plus rien : tout lisezmoi est déjà dans l’histoire de main.',
code:sh(`$ git cat-file -p HEAD
# extrait
tree a72407ec248667ecdbe5d4b4457d93b0e8b4824e
parent 8f8394e05e3854a1e42d2f3520d4ca8964cbb731
parent 0eb53816f6a570266eae3e6bc065074051896314
$ git merge lisezmoi
Already up to date.`)},
{k:'me',t:'Choisir : --ff-only et --no-ff',hl:['rm'],
simple:'`--ff-only` accepte seulement l’avance rapide ; `--no-ff` crée toujours un commit de fusion.',
p:'Par défaut, Git fait une avance rapide quand c’est possible, et un commit de fusion sinon. `--ff-only` refuse une fusion qui demanderait un commit de fusion. `--no-ff` en crée un même quand une avance rapide suffirait, pour garder la trace de la branche.',
code:sh(`$ git merge --ff-only lisezmoi
# extrait
fatal: Not possible to fast-forward, aborting.
$ git merge --no-ff doc -m "Fusionne doc"
Merge made by the 'ort' strategy.`)},
{k:'ca',t:'Une fusion refusée',add:['wt'],hl:['wt'],bad:['wt'],flows:[['wt','rm','bad']],
simple:'Si tu as modifié un fichier que la fusion doit changer, Git refuse de commencer pour ne pas écraser ton travail.',
p:'`git merge` s’arrête sans rien changer. Valide ta modification, mets-la de côté avec `git stash`, ou abandonne-la, puis relance. Avant chaque fusion, Git note dans `ORIG_HEAD` où était la branche.',
code:sh(`$ git merge titre
error: Your local changes to the following files would be overwritten by merge:
	accueil.txt
Please commit your changes or stash them before you merge.
Aborting`)}]});

PLUS('fusionner',{
analogy:[3,'Deux personnes partent d’une même recette. L’une ajoute du sel, l’autre du poivre. Pour réunir leurs versions, il faut la recette de départ : en la comparant aux deux, on voit qui a ajouté quoi, et la version commune contient le sel et le poivre. C’est le rôle de l’ancêtre commun.'],
cas:{h:'« git merge me dit Already up to date, mais je ne vois pas mes changements »',b:[
'Tu lances `git merge` depuis la mauvaise branche, ou la branche que tu crois fusionner ne contient pas les commits attendus.',
{steps:['Vérifier la branche courante avec `git status` (première ligne : On branch …). `git merge` apporte l’autre branche dans celle-ci.','Afficher les deux branches avec `git log --oneline --graph --all` pour voir où pointe chacune.','Se placer sur la branche qui doit recevoir le travail (`git switch main`), puis relancer `git merge` avec le nom de l’autre branche.']},
'« Already up to date » veut dire que tous les commits de la branche nommée sont déjà dans la branche courante (documentation de `git merge`) : il n’y a rien à apporter.']},
myths:[['« Une fusion crée toujours un commit. »','Pas en avance rapide : Git avance seulement l’étiquette de la branche (vérifié, Fast-forward sans nouveau commit).'],
['« Après `git branch -d`, les commits de la branche sont perdus. »','`git branch -d` supprime l’étiquette. Les commits déjà fusionnés restent dans l’historique de main.'],
['« Git fusionne en comparant seulement les deux versions finales. »','Il compare chacune à leur ancêtre commun : c’est la fusion à trois sources.']]});

ANIM('fusionner',1,{t:'Avance rapide ou fusion ?',h:220,
els:[['b','a',20,80,110,60,'e0b428c','ok'],['b','b',180,80,110,60,'7380b8d','dim'],['b','c',340,20,110,60,'8f8394e','dim'],['b','d',340,140,110,60,'0eb5381','dim'],['b','e',490,80,90,60,'fusion','dim'],['a','ab',130,110,180,110,'req'],['t','m',300,212,'']],
frames:[
['main est sur e0b428c. La branche correctif a un commit de plus, 7380b8d.',{ab:{o:0},c:{o:0},d:{o:0},e:{o:0},m:{l:'main → e0b428c'}}],
['7380b8d descend directement de e0b428c : Git avance l’étiquette main. Pas de nouveau commit.',{ab:{o:1},b:{c:'ok'},m:{l:'Fast-forward : main → 7380b8d',c:'ok'}}],
['Plus tard, main et lisezmoi avancent chacune de leur côté : l’avance rapide n’est plus possible.',{c:{o:1,c:'acc'},d:{o:1,c:'acc'},m:{l:'historique divergé',c:'warn'}}],
['Git crée un commit de fusion avec deux parents : 8f8394e et 0eb5381.',{e:{o:1,c:'ok'},m:{l:'commit de fusion 168cf35',c:'ok'}}]]});

{const PLAN=[
/* [nom du chapitre, [identifiants des leçons dans l’ordre]] : l’ordre suit les dépendances */
['Premiers pas',['trois-zones']],
['Branches',['fusionner']]
];
 const at={};CH.length=0;PLAN.forEach(([name,ids],c)=>{CH.push(name);ids.forEach((id,i)=>at[id]=[c,i])});
 const miss=LS.filter(l=>!at[l.id]).map(l=>l.id),extra=Object.keys(at).filter(id=>!LS.some(l=>l.id===id));
 if(miss.length||extra.length)console.error('course plan mismatch',miss,extra);
 LS.forEach(l=>{const a=at[l.id]||[99,0];l.ch=a[0];l.ord=a[1];l.refs=l.refs||[]});
 /* the board's wiring stays in place from step to step; the step's own links come on top */
 /* complete the detailed courses */
 for(const [id,o] of PLUSES){const l=LS.find(x=>x.id===id);if(!l||!l.read){console.error('PLUS: unknown lesson',id);continue}
   const sec=n=>l.read.find(r=>r.s===n);
   if(o.analogy){const [n,t,at]=o.analogy;const r=sec(n);r.b.splice(at===undefined?1:at,0,{analogy:t})}
   for(const n in (o.add||{})){const r=sec(+n);if(!r){console.error('PLUS: no section',id,n);continue}r.b.push(...o.add[n])}
   if(o.cas)l.read.push({s:-1,tag:'Cas concret',h:o.cas.h,b:o.cas.b,cls:'rcase'});
   if(o.myths)l.read.push({s:-2,tag:'Idées reçues',h:'Ce qu’on entend souvent',b:[{myths:o.myths}]});}
 for(const [id,n,an,at] of ANIMS){const l=LS.find(x=>x.id===id),r=l&&l.read&&l.read.find(x=>x.s===n);if(!r){console.error('ANIM: no section',id,n);continue}r.b.splice(at===undefined?1:at,0,{anim:an})}
 /* nothing said in the step details may be lost: what the detailed course does not already cover goes to « Pour aller plus loin » */
 const nrm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 for(const l of LS){if(!l.read)continue;const all=nrm(JSON.stringify(l.read));
   l.steps.forEach((st,i)=>{const r=l.read.find(x=>x.s===i);if(!r)return;
     const miss=[...(st.more||[]),...(st.deep||[])].filter(it=>{const tk=[...new Set(nrm(it).match(/[a-z0-9_.\/-]{6,}/g)||[])];return tk.length&&tk.filter(x=>all.includes(x)).length/tk.length<.5});
     if(miss.length)r.b.push({extra:miss})})}
 /* commands for the cheat sheets, taken from the terminal examples */
 for(const l of LS)l.exo=[...new Set(l.steps.flatMap(st=>st.code&&st.code.lang==='sh'?st.code.text.split('\n').filter(x=>x.startsWith('$ ')).map(x=>x.slice(2)):[]))].map(c=>[null,c]);
 for(const l of LS)if(l.wires)for(const st of l.steps)st.links=l.wires.concat(st.links||[]);LS.sort((a,b)=>a.ch-b.ch||a.ord-b.ord)}


/* ---------- glossary : G(title, definition, words, analogy, command) ---------- */
const G=(t,d,w,a,v)=>({t,d,w,a,v});
const GLOSS={
utilisateur:G('Toi','La personne qui travaille dans le dépôt : tu modifies les fichiers et tu lances les commandes Git.',['toi']),
'copie-de-travail':G('Copie de travail','Les fichiers du projet tels qu’ils sont sur ton disque : le contenu du dernier commit, plus les modifications pas encore enregistrées (glossaire de Git : working tree). Pro Git l’appelle aussi répertoire de travail.',['copie de travail','répertoire de travail','working tree'],'Les objets posés sur ta table, que tu peux encore changer.','git status'),
index:G('Index','La zone où l’on prépare le prochain commit : un fichier du dossier .git qui contient la version de chaque fichier à enregistrer. On dit aussi zone de préparation ou zone d’index (staging area).',['index','zone d’index','zone de préparation','staging area','indexer','indexé','indexée'],'Le carton que tu remplis avant de le fermer.','git add fichier'),
depot:G('Dépôt','L’ensemble des commits et des références d’un projet, rangé dans le dossier caché .git. Pro Git l’appelle aussi répertoire Git.',['dépôt','dépôts','répertoire Git','.git'],null,'git init'),
fichier:G('Fichier suivi','Un fichier que Git connaît, parce qu’il fait partie du dernier commit ou de l’index. Il peut être inchangé, modifié ou indexé.',['fichier suivi','fichiers suivis','suivi']),
'non-suivi':G('Fichier non suivi','Un fichier de la copie de travail que Git ne connaît pas encore : absent du dernier commit et de l’index. git status le range dans « Untracked files » et le marque ?? en format court.',['non suivi','non suivis','untracked'],null,'git add fichier'),
commit:G('Commit','Un point de l’historique : l’instantané des fichiers, le ou les commits parents, l’auteur, la date et un message. Il est identifié par son empreinte. Comme verbe : enregistrer l’état de l’index dans le dépôt.',['commit','commits','valider','validé','validation'],'Un carton fermé et étiqueté.','git commit -m "message"'),
empreinte:G('Empreinte','L’identifiant d’un objet de Git, calculé à partir de son contenu : 40 caractères hexadécimaux en SHA-1. On en montre souvent les 7 premiers (e0b428c).',['empreinte','empreintes','SHA-1','hash']),
branche:G('Branche','Une ligne de développement. Son nom est une étiquette qui pointe sur son dernier commit et qui avance à chaque nouveau commit.',['branche','branches'],null,'git switch -c nom'),
head:G('HEAD','La branche courante : celle qui avance quand tu fais un commit, et dont la copie de travail est issue.',['HEAD']),
fusion:G('Fusion','Apporter le travail d’une autre branche dans la branche courante (merge). Selon l’historique, c’est une avance rapide ou une fusion à trois sources.',['fusion','fusionner','fusionne','merge'],null,'git merge branche'),
'avance-rapide':G('Avance rapide','Fusion où la branche courante n’a pas bougé depuis que l’autre en est partie : Git avance seulement l’étiquette, sans créer de commit (fast-forward).',['avance rapide','fast-forward']),
'ancetre-commun':G('Ancêtre commun','Le dernier commit que deux branches partagent, là où leur histoire s’est séparée. C’est la base d’une fusion à trois sources.',['ancêtre commun','merge base'],null,'git merge-base a b'),
'commit-de-fusion':G('Commit de fusion','Le commit créé par une fusion à trois sources. Il a deux parents : les bouts des deux branches fusionnées.',['commit de fusion','merge commit'],null,'git cat-file -p HEAD')
};
const GMAP={};

/* ---------- term linking ---------- */
const AL=new Map();let TRE;
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function buildTerms(){AL.clear();for(const k in GLOSS)for(const w of GLOSS[k].w)AL.set(w.toLowerCase(),k);
TRE=new RegExp('(?<![\\p{L}\\p{N}_-])('+[...AL.keys()].sort((a,b)=>b.length-a.length).map(w=>reEsc(esc(w))).join('|')+')(?![\\p{L}\\p{N}_])','giu')}buildTerms();
function linkify(text,skip){
  const seen=new Set(skip?[skip]:[]);
  return esc(text).replace(TRE,m=>{const k=AL.get(m.toLowerCase().replace(/&quot;/g,'"'));if(!k||seen.has(k))return m;seen.add(k);return `<button type="button" class="term" data-g="${k}">${m}</button>`});
}
const nodeKey=(les,id)=>{const nn=les.nodes.find(x=>x.id===id);if(nn&&nn.gk!==undefined)return nn.gk;const m=GMAP[les.id];if(m&&m[id])return m[id];const n=les.byId[id];const l=(n&&n.l||'').toLowerCase();if(AL.has(l))return AL.get(l);const mm=(n&&n.l||'').match(TRE);return mm?AL.get(mm[0].toLowerCase()):null};

/* ---------- which shape for which element ---------- */
const BOXY=new Set(['cube','plat','machine','container','server']);
const KMAP={cron:'gear',gestionnairepaquets:'gear',sudo:'gear',comptesysteme:'gear',oom:'gear',processus:'gear',shell:'gear',zombie:'gear',ordonnanceur:'gear',service:'gear',systemd:'gear',pid1:'gear',getty:'gear',disque:'disk',fichier:'doc',cible:'doc',utilisateur:'person',secureboot:'shield'};
const MACH=new Set(['cartemere','materiel','ram']);
for(const les of LS)for(const n of les.nodes){
  const flat=n.h<=.5&&n.w*n.d>=4,key=nodeKey(les,n.id);
  n.gk=key;const k=n.kk||(flat?(MACH.has(key)?'machine':'plat'):(KMAP[key]||'cube'));
  const p=k.split(':');n.kind=p[0];n.kv=p[1];
  if(!BOXY.has(n.kind)&&(n.lp==='top'||n.lp==='side')&&n.l)n.lp='tag';
  if(n.kind==='doc'&&n.h<n.w*.95)n.h=+(n.w*.95).toFixed(2);
  if(n.kind==='person'&&n.h<1.3)n.h=1.3;
  if(n.kind==='gear')n.h=Math.min(n.h,.5);if(n.kind==='disk')n.h=.24;
}
