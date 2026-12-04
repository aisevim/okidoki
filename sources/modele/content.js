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
   Modèle : une leçon complète, à garder comme exemple ou à remplacer.
   Format d'une leçon : L({id, t, sub, min, lvl, learn, refs, read, recap, nodes, steps})
     steps : {k:'pb'|'co'|'me'|'ca'|'no'|'re', t, show|add|rm, hl, ghost, bad, flows:[[de,vers,'req'|'res'|'ctl'|'data'|'bad']],
              links:[[a,b,'libellé']], stats:[[nom,valeur]], code:sh('…'), simple:'En clair', p:'paragraphe', more:[…], deep:[…]}
     read  : une section {s:numéro d'étape, h:titre, b:[texte | {table} | {code} | {note} | {warn} | {steps} | {list}]} par étape
     nodes : N(id, x, y, largeur, profondeur, hauteur, couleur, libellé, {kk:forme, gk:clé du glossaire, z, lp, pos})
   Les leçons suivantes vont dans chapters/NN-nom.js (leçons, puis //@@GLOSS, puis entrées du glossaire).
   ================================================================ */

L({id:'lire-cette-formation',t:'Lire cette formation',sub:'Comment une leçon est organisée, et comment s’en servir.',min:5,lvl:'Débutant',
learn:['Suivre une leçon étape par étape','Ouvrir la fiche d’un élément du schéma','Passer du schéma au cours détaillé','Retrouver les sources d’une affirmation'],
refs:[['okidoki : méthode des formations interactives','https://claude.ai/artifact/QHPUUU9Bnry1kASvWWAS3Y']],
read:[
{s:0,h:'Une leçon, deux lectures',b:[
'Chaque leçon se lit de deux façons. En haut, une scène animée avance étape par étape : elle montre ce qui se passe. En dessous, le cours détaillé reprend chaque étape avec plus de précision : il explique pourquoi.',
{table:[['Lecture','Pour quoi faire'],['la scène, étape par étape','voir le mécanisme d’un coup d’œil'],['le cours détaillé','comprendre et retrouver les commandes, les exemples, les limites']]}]},
{s:1,h:'Les étapes',b:[
'Chaque étape porte un type : Problème, Concept, Mécanisme, Cas pratique, À noter ou Récap. Elle commence par une phrase « En clair », sans vocabulaire technique, puis un paragraphe plus précis.',
{steps:['Lire la phrase « En clair ».','Regarder ce qui change dans la scène.','Lire le paragraphe, puis passer à l’étape suivante avec la flèche droite.']}]},
{s:2,h:'Le glossaire',b:[
'Chaque élément du schéma et chaque mot souligné ouvre une fiche du glossaire : une définition courte, et parfois une analogie ou une commande. La touche G ouvre le glossaire complet.',
{note:'Une fiche manquante est signalée par le contrôle automatique de la formation : chaque élément du schéma doit en avoir une.'}]},
{s:3,h:'Les sources',b:[
'Chaque affirmation vient d’une documentation officielle, et chaque sortie de commande d’un essai réel. Les liens sont en bas de chaque leçon, dans « Sources officielles ».',
{warn:'Quand un point n’a pas pu être testé, le texte le dit. Un exemple qui n’a pas été lancé est présenté comme tel.'}]}],
quiz:[
{q:'À quoi sert la phrase « En clair » d’une étape ?',c:['À donner la commande exacte','À dire l’idée sans vocabulaire technique','À citer la source officielle'],r:1,e:'« En clair » résume l’étape sans jargon ; le paragraphe précise ensuite.'},
{q:'Comment ouvrir la fiche d’un élément du schéma ?',c:['En le touchant','Avec la touche R','En lisant le récap'],r:0,e:'Chaque élément du schéma ouvre sa fiche de glossaire ; R rejoue l’animation.'},
{q:'D’où viennent les sorties de commandes montrées ?',c:['D’un exemple écrit à la main','D’un essai réel, scripté et daté','D’une simulation dans la page'],r:1,e:'Chaque sortie vient d’un essai réel ; le bandeau du terminal donne l’outil, sa version et la date.'}],
recap:['Une leçon se lit deux fois : la scène pour voir, le cours détaillé pour comprendre.','Chaque étape commence par une phrase « En clair ».','Chaque élément du schéma ouvre une fiche du glossaire.','Chaque affirmation renvoie à une source officielle ou à un essai réel.'],
nodes:[
N('lecteur',0,1.4,1.2,1.2,1.3,'orange','toi',{kk:'person',gk:'lecteur'}),
N('scene',2.6,0,4.4,3.6,.3,'slate','la scène',{lp:'top',pos:'front',kk:'plat',gk:'scene'}),
N('etape',3,.6,1.2,1.2,1,'teal','étape',{z:.3,kk:'doc',gk:'etape'}),
N('fiche',5.2,.6,1.2,1.2,1,'violet','fiche',{z:.3,kk:'doc',gk:'glossaire'}),
N('cours',8.2,.2,1.4,1.4,1.2,'blue','cours détaillé',{kk:'doc',gk:'cours'}),
N('source',8.2,2.6,1.3,1.3,1.1,'green','source officielle',{kk:'globe',gk:'source'})],
steps:[
{k:'co',t:'Une leçon, deux lectures',show:['lecteur','scene','cours'],hl:['scene','cours'],flows:[['lecteur','scene','req'],['lecteur','cours','req']],
simple:'En haut, une scène animée pour voir ; en dessous, un cours détaillé pour comprendre.',
p:'La scène avance étape par étape et montre le mécanisme. Le cours détaillé, sous la scène, reprend chaque étape avec ses explications, ses commandes et ses limites.'},
{k:'me',t:'Les étapes',add:['etape'],hl:['etape'],flows:[['etape','scene','ctl']],
simple:'Chaque étape change une chose dans la scène et l’explique en une phrase simple.',
p:'Chaque étape a un type (Problème, Concept, Mécanisme, Cas pratique, À noter, Récap) et une phrase « En clair ». Les flèches du clavier passent d’une étape à l’autre ; R rejoue l’animation.'},
{k:'me',t:'Le glossaire',add:['fiche'],hl:['fiche'],flows:[['lecteur','fiche','req']],
simple:'Touche un élément du schéma : sa fiche s’ouvre.',
p:'Chaque élément du schéma et chaque mot souligné ouvre une fiche du glossaire, avec une définition courte. La touche G ouvre le glossaire complet.'},
{k:'no',t:'Les sources',add:['source'],hl:['source'],flows:[['cours','source','data']],
simple:'Chaque affirmation vient d’une documentation officielle ou d’un essai réel.',
p:'Les liens vers la documentation sont en bas de la leçon, dans « Sources officielles ». Ce qui n’a pas pu être testé est signalé dans le texte.'}]});

PLUS('lire-cette-formation',{
analogy:[0,'Une leçon ressemble à un musée avec un audioguide : la vitrine montre l’objet (la scène), l’audioguide raconte son histoire (le cours détaillé), et le cartel donne la référence (la source).'],
cas:{h:'« Je ne comprends pas ce mot »',b:[
'Un lecteur bloque sur un terme technique au milieu d’une étape.',
{steps:['Le mot est souligné : un clic ouvre sa fiche.','Si le mot désigne un élément du schéma, toucher l’élément ouvre la même fiche.','Le glossaire complet (touche G) permet de chercher les autres termes.']}]},
myths:[['« Il faut tout lire d’un coup. »','Une leçon dure quelques minutes ; la progression est gardée dans le navigateur.'],
['« La scène suffit. »','Elle montre le mécanisme ; le cours détaillé donne les commandes, les limites et les sources.']]});

ANIM('lire-cette-formation',1,{t:'Une étape, trois temps',h:200,
els:[['b','e',20,60,160,60,'En clair|une phrase','acc'],['b','s',220,60,160,60,'La scène|ce qui change','dim'],['b','c',420,60,160,60,'Le paragraphe|le détail','dim'],['t','m',300,170,'']],
frames:[
['On lit d’abord la phrase « En clair ».',{m:{l:'1. comprendre l’idée'}}],
['On regarde ce qui change dans la scène.',{s:{c:'acc'},m:{l:'2. voir le mécanisme'}}],
['On lit le paragraphe pour le détail.',{c:{c:'acc'},m:{l:'3. préciser'}}],
['Puis on passe à l’étape suivante.',{e:{c:'ok'},s:{c:'ok'},c:{c:'ok'},m:{l:'→ étape suivante',c:'ok'}}]]});

/* ---------- course plan ---------- */
{const PLAN=[
/* [nom du chapitre, [identifiants des leçons dans l’ordre]] : l’ordre suit les dépendances */
['Prise en main',['lire-cette-formation']]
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
lecteur:G('Lecteur','La personne qui suit la formation : toi.',['lecteur','lectrice']),
scene:G('Scène','Le schéma animé en haut de chaque leçon, qui change à chaque étape.',['scène','schéma animé']),
etape:G('Étape','Un moment de la leçon : un changement dans la scène, une phrase « En clair » et un paragraphe.',['étape','étapes']),
glossaire:G('Glossaire','La liste des termes de la formation, chacun avec sa fiche.',['glossaire','fiche','fiches']),
cours:G('Cours détaillé','La partie sous la scène qui reprend chaque étape en détail.',['cours détaillé']),
source:G('Source officielle','Une page de documentation officielle qui justifie une affirmation de la leçon.',['source officielle','sources officielles'])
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
