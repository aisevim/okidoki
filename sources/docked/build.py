"""Build Docked v2: the original Docked page (base.html) plus the patterns of PID 1
(detailed course per step, cases, myths, step-by-step animations, recap, objectives,
prerequisites, day/night switch) and a design of its own. New content lives in
chapters/*.js: X(id,{read,recap,pre,learn}), PLUS(...), ANIM(...), then //@@GLOSS entries."""
import re, pathlib
ROOT = pathlib.Path(__file__).parent
s = (ROOT / 'base.html').read_text()

def rep(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (a[:70], c)
    s = s.replace(a, b)

def rx(p, b, n=1, flags=0):
    global s
    s, c = re.subn(p, b, s, flags=flags)
    assert c == n, (p[:70], c)

# ---- step panel: no "Documentation officielle" list, the lesson already has "Sources officielles" ----
rep("function docLinks(les,st){\n  if(!les.refs.length)return '';", "function docLinks(les,st){\n  return '';")
# ---- okidoki: button back to the home page of all courses ----
rep('<button class="searchbtn" id="glossBtn"', (ROOT / 'homebtn.html').read_text() + '<button class="searchbtn" id="glossBtn"')
rep('const UI_EN={', 'const UI_EN={"Accueil": "Home", "Toutes les formations (okidoki)": "All courses (okidoki)", ')
rep('</style>', '.homebtn{text-decoration:none}.homebtn:hover{color:var(--ink)}\n</style>')

# ---- new lessons (lessons-new.js): scenes before the lesson ordering, quiz and exercises before they are attached ----
_new = (ROOT / 'lessons-new.js').read_text().split('//@@QUIZ') if (ROOT / 'lessons-new.js').exists() else ['', '']
rep('/* order: insert each new lesson after / before its neighbour */', _new[0] + '\n/* order: insert each new lesson after / before its neighbour */')
rep('const n=les.byId[id];const l=', 'const n=nn;const l=')
rep('for(const les of LS){les.quiz=QUIZ[les.id]||[];les.exo=EXO[les.id]||[]}', _new[1] + '\nfor(const les of LS){les.quiz=QUIZ[les.id]||[];les.exo=EXO[les.id]||[]}')
rep("['Kubernetes',['plan-de-controle','objets-kubectl','reconciliation','pods',", "['Kubernetes',['plan-de-controle','noeuds','objets-kubectl','namespaces-k8s','reconciliation','pods','deployment',")
rep("['Réseau des conteneurs',['bridge-veth','publier-port']]", "['Réseau des conteneurs',['bridge-veth','publier-port','compose']]")
rep("['Déployer sans casser',['sondes','rolling-update',", "['Déployer sans casser',['sondes','rolling-update','blue-green-canari',")
rep("['Exploiter et dépanner',['diagnostiquer','observabilite','administrer']]", "['Exploiter et dépanner',['diagnostiquer','depanner-reseau','depanner-noeud','observabilite','versions-api','administrer']]")
rep("['Sécuriser',['rbac','network-policy','pod-securite','chaine-confiance']]", "['Sécuriser',['rbac','network-policy','pod-securite','chiffrement-audit','chaine-confiance']]")

# ---- new content: lesson additions, cases, animations, glossary ----
_les, _glo = [], []
for f in sorted((ROOT / 'chapters').glob('*.js')):
    part = f.read_text().split('//@@GLOSS')
    _les.append(part[0]); _glo.append(part[1] if len(part) > 1 else '')
FRAME = r"""
/* ---------- Docked v2: additions to the lessons ---------- */
/* X(id,{read,recap,pre,learn}) adds the detailed course and the rest to an existing lesson */
const XT=[];const X=(id,o)=>XT.push([id,o]);
/* PLUS(id,{analogy:[step,text,afterBlock], add:{step:[blocks]}, cas:{h,b}, myths:[[faux,vrai]]}) completes a detailed course */
const PLUSES=[];const PLUS=(id,o)=>PLUSES.push([id,o]);
/* ANIM(id, step, {t,h,els,frames}, position) adds a step-by-step animation to a section of the detailed course */
const ANIMS=[];const ANIM=(id,n,a,at)=>ANIMS.push([id,n,a,at]);
""" + '\n'.join(_les) + r"""
Object.assign(GLOSS,{""" + ','.join(g.strip().rstrip(',') for g in _glo if g.strip()) + r"""});
{for(const [id,o] of XT){const l=LS.find(x=>x.id===id);if(!l){console.error('X: unknown lesson',id);continue}
   if(o.learn&&o.learn.length!==l.learn.length)console.error('X: learn count',id);Object.assign(l,o)}
 for(const [id,o] of PLUSES){const l=LS.find(x=>x.id===id);if(!l||!l.read){console.error('PLUS: unknown lesson',id);continue}
   const sec=n=>l.read.find(r=>r.s===n);
   if(o.analogy){const [n,t,at]=o.analogy;const r=sec(n);r.b.splice(at===undefined?1:at,0,{analogy:t})}
   for(const n in (o.add||{})){const r=sec(+n);if(!r){console.error('PLUS: no section',id,n);continue}r.b.push(...o.add[n])}
   if(o.cas)l.read.push({s:-1,tag:'Cas concret',h:o.cas.h,b:o.cas.b,cls:'rcase'});
   if(o.myths)l.read.push({s:-2,tag:'Idées reçues',h:'Ce qu’on entend souvent',b:[{myths:o.myths}]});}
 for(const [id,n,an,at] of ANIMS){const l=LS.find(x=>x.id===id),r=l&&l.read&&l.read.find(x=>x.s===n);if(!r){console.error('ANIM: no section',id,n);continue}r.b.splice(at===undefined?1:at,0,{anim:an})}
 /* nothing said in the step details may be lost: what the detailed course does not already cover goes to « Pour aller plus loin » */
 const nrm=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 for(const l of LS){if(!l.read)continue;const all=nrm(JSON.stringify(l.read));
   l.steps.forEach((st,i)=>{const r=l.read.find(x=>x.s===i);if(!r)return;
     const miss=[...(st.more||[]),...(st.deep||[])].filter(it=>{const tk=[...new Set(nrm(it).match(/[a-z0-9_.\/-]{6,}/g)||[])];return tk.length&&tk.filter(x=>all.includes(x)).length/tk.length<.5});
     if(miss.length)r.b.push({extra:miss})})}}
"""
rep('/* ---------- content translation ---------- */', FRAME + '\n/* ---------- content translation ---------- */')


# ================= patterns from PID 1 =================
# ================= the course in detail, below the board =================
rep("""      <section class="panel card refs" id="refs"></section>
    </aside>""","""      <section class="panel card refs" id="refs"></section>
    </aside>
    <article class="panel lecture" id="lecture" hidden></article>""")
rep("  $('stepMore').innerHTML=","""  renderRead(les);
  document.querySelectorAll('.rsec').forEach(e=>e.classList.toggle('now',+e.dataset.s===si));
  readTo(si);
  const rs=(les.read||[]).find(r=>r.s===si);
  if(rs)$('stepBody').insertAdjacentHTML('beforeend',`<button type="button" class="readmore" data-s="${si}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2v9M3 7.5 7 11.5l4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>${tr('Lire le cours détaillé de cette étape')}</button>`);
  $('stepMore').innerHTML=""")
rep("function go(i,instant){","""let RS=new Set();
function linkOnce(text){return esc(text).replace(TRE,m=>{const k=AL.get(m.toLowerCase().replace(/&quot;/g,'"'));if(!k||RS.has(k))return m;RS.add(k);return `<button type="button" class="term" data-g="${k}">${m}</button>`})}
/* cross-references: lessons {@id}, chapters, next/previous lesson, the PID 1 course */
const XCH=Object.fromEntries(CH.map(c=>[c,c]));const XRE=new RegExp('(chapitres? )('+[...CH].sort((x,y)=>y.length-x.length).map(c=>c.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')).join('|')+')','g');
let CUR=null;
function rich(text){
  const toks=[];const put=h=>{toks.push(h);return '\u0001'+(toks.length-1)+'\u0002'};
  const L=id=>LS.find(l=>l.id===id);
  let t=String(text).replace(/\{@([a-z0-9-]+)\}/g,(m,id)=>{const l=L(id);return l?put(`<a class="xref" href="#${id}">${esc(l.t)}</a>`):m});
  t=t.replace(XRE,(m,a,b)=>{const c=CH.indexOf(XCH[b]);const l=LS.find(x=>x.ch===c);return l?a+put(`<a class="xref" href="#${l.id}">${esc(b)}</a>`):m});
  if(CUR){const i=LS.indexOf(CUR);
    t=t.replace(/la leçon suivante/g,m=>LS[i+1]?put(`<a class="xref" href="#${LS[i+1].id}">${m}</a>`):m).replace(/la leçon précédente/g,m=>LS[i-1]?put(`<a class="xref" href="#${LS[i-1].id}">${m}</a>`):m)}
  const P1=/\.github\.io$|^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'../pid1/':'https://claude.ai/artifact/SNhLZgXLUjJiJWZsUdneqx';
  t=t.replace(/\{pid1:([a-z0-9-]+)\|([^}]+)\}/g,(m,id,x)=>put(`<a class="xref ext" href="${P1}#${id}" target="_blank" rel="noopener">${esc(x)}</a>`));
  t=t.replace(/(le )?cours PID 1/g,m=>put(`<a class="xref ext" href="${P1}" target="_blank" rel="noopener">${esc(m)}</a>`));
  return nbsp(linkOnce(t)).replace(/\u0001(\d+)\u0002/g,(m,n)=>toks[+n]);
}
function readBlock(b){
  if(typeof b==='string')return `<p>${rich(b)}</p>`;
  if(b.h4)return `<h4>${esc(b.h4)}</h4>`;
  if(b.analogy)return `<aside class="rbox ranalog"><b>${tr('Pour se représenter')}</b><p>${rich(b.analogy)}</p></aside>`;
  if(b.extra)return `<aside class="rplus"><b>${tr('Pour aller plus loin')}</b><ul>${b.extra.map(x=>`<li>${rich(x)}</li>`).join('')}</ul></aside>`;
  if(b.myths)return `<div class="rtable rmyth"><table><thead><tr><th>${tr('On entend souvent')}</th><th>${tr('En réalité')}</th></tr></thead><tbody>${b.myths.map(([f,v])=>`<tr><td>${rich(f)}</td><td>${rich(v)}</td></tr>`).join('')}</tbody></table></div>`;
  if(b.steps)return `<ol class="rsteps">${b.steps.map(x=>`<li>${rich(x)}</li>`).join('')}</ol>`;
  if(b.code)return `<figure class="rcode"><figcaption>${esc(b.code.name||{sh:'Terminal',txt:tr('Fichier')}[b.code.lang]||'')}</figcaption><pre>${hlCode(b.code)}</pre></figure>`;
  if(b.tree)return `<figure class="rcode"><figcaption>${tr('Arborescence')}</figcaption><pre>${esc(b.tree)}</pre></figure>`;
  if(b.note)return `<aside class="rbox"><b>${tr('À savoir')}</b><p>${rich(b.note)}</p></aside>`;
  if(b.warn)return `<aside class="rbox rwarn"><b>${tr('Attention')}</b><p>${rich(b.warn)}</p></aside>`;
  if(b.list)return `<ul>${b.list.map(x=>`<li>${rich(x)}</li>`).join('')}</ul>`;
  if(b.table)return `<div class="rtable"><table><thead><tr>${b.table[0].map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map(r=>`<tr>${r.map((c,j)=>j?`<td>${rich(c)}</td>`:`<th scope="row">${esc(c)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return '';
}
function renderRead(les){
  const el=$('lecture');if(el.dataset.les===les.id)return;el.dataset.les=les.id;
  if(!les.read){el.hidden=true;el.innerHTML='';return}
  RS=new Set();CUR=les;const words=JSON.stringify(les.read).split(/\\s+/).length,min=Math.max(2,Math.round(words/200));
  el.hidden=false;
  el.innerHTML=`<header class="rh"><h2>${tr('Le cours en détail')}</h2><p>${tf('{n} min de lecture · une section par étape de l’animation',{n:min})}</p></header><div class="rbody" id="rbody">`+
    les.read.map(r=>r.s<0?`<section class="rsec rfree ${r.cls||''}"><h3><span class="rtag">${esc(r.tag||'')}</span>${esc(r.h)}</h3>${r.b.map(readBlock).join('')}</section>`:`<section class="rsec" id="read-${r.s}" data-s="${r.s}"><h3><button type="button" class="rnum" data-s="${r.s}" title="${esc(tr('Voir cette étape sur le schéma'))}">${r.s+1}</button>${esc(r.h)}</h3>${r.b.map(readBlock).join('')}</section>`).join('')+
    (les.recap?`<section class="rsum"><h3>${tr('En résumé')}</h3><ul>${les.recap.map(x=>`<li>${rich(x)}</li>`).join('')}</ul></section>`:'')+'<div class="rtail"></div></div>';
  el.dataset.fresh='1';
}
/* bring the section of the current step to the top of the detailed course */
function readTo(s){
  const box=$('rbody'),sec=$('read-'+s);if(!box||!sec)return;
  const fresh=$('lecture').dataset.fresh==='1';$('lecture').dataset.fresh='';
  box.scrollTo({top:sec.offsetTop-4,behavior:(reduced||fresh)?'auto':'smooth'});
}
document.addEventListener('click',e=>{
  const m=e.target.closest('.readmore');if(m){$('lecture').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});readTo(+m.dataset.s);return}
  const n=e.target.closest('.rnum');if(n){go(+n.dataset.s);$('figwrap').scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'})}
});
function go(i,instant){""")
rep('.langsel{position:relative}', """.side{grid-row:1 / span 2;grid-column:2}
.lecture{grid-column:1;grid-row:2;display:flex;flex-direction:column;height:calc(100vh - 92px);min-height:420px;padding:26px 0 0;scroll-margin-top:76px}
.lecture .rh{padding:0 clamp(18px,4vw,52px) 14px;margin-bottom:0}
.rbody{position:relative;flex:1;overflow-y:auto;padding:0 clamp(18px,4vw,52px) 0 calc(clamp(18px,4vw,52px) + 18px);overscroll-behavior:contain}
.rtail{height:60vh}
.lecture[hidden]{display:none}
.rh{border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:8px}
.rh h2{font:700 22px/1.2 "Martian Mono",monospace;font-stretch:87.5%;letter-spacing:-.02em;margin:0 0 4px}
.rh p{margin:0;color:var(--ink2);font-size:14px}
.rsec{max-width:74ch;padding:22px 0 6px 18px;margin-left:-18px;border-left:3px solid transparent;scroll-margin-top:80px;transition:border-color .3s}
.rsec.now{border-left-color:var(--acc)}
.rsec h3{display:flex;align-items:center;gap:12px;font:700 19px/1.3 "Atkinson Hyperlegible Next",sans-serif;margin:0 0 10px}
.rnum{flex:none;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;border:2px solid var(--line);background:var(--panel);font:600 13px "Martian Mono",monospace;color:var(--ink2);cursor:pointer}
.rnum:hover{border-color:var(--acc);color:var(--acc)}
.rsec.now .rnum{background:var(--acc);border-color:var(--acc);color:#fff}
.rsec p,.rsec li{font-size:16.5px;line-height:1.75}
.rsec p{margin:0 0 14px}
.rsec ul{margin:0 0 14px;padding-left:22px;display:grid;gap:4px}
.rcode{margin:4px 0 16px;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.rcode figcaption{font:600 12px "Martian Mono",monospace;font-stretch:87.5%;color:var(--ink2);padding:6px 12px;background:var(--panel2);border-bottom:1px solid var(--line)}
.rcode pre{max-height:none;border-radius:0}
.rbox{margin:4px 0 16px;padding:12px 14px;border-radius:4px;border-left:3px solid var(--acc2);background:color-mix(in srgb,var(--acc2) 9%,transparent)}
.rbox b{display:block;font-size:13.5px;margin-bottom:2px}
.rbox p{margin:0;font-size:15.5px;line-height:1.65}
.rwarn{border-left-color:var(--dat);background:color-mix(in srgb,var(--dat) 12%,transparent)}
.rtable{overflow-x:auto;margin:4px 0 16px}
.rtable table{border-collapse:collapse;font-size:14.5px;line-height:1.45;min-width:100%}
.rtable th,.rtable td{text-align:left;vertical-align:top;padding:8px 10px;border-bottom:1px solid var(--line)}
.rtable thead th{font-weight:700;border-bottom:2px solid var(--ink2)}
.rtable tbody th{font-weight:600;white-space:nowrap}
.rsum{max-width:74ch;margin-top:22px;padding:18px 20px;border:1px solid var(--line);border-top:3px solid var(--acc);border-radius:4px;background:var(--panel2)}
.rsum h3{font:700 17px "Atkinson Hyperlegible Next",sans-serif;margin:0 0 8px}
.rsum ul{margin:0;padding-left:20px;display:grid;gap:6px;font-size:15.5px;line-height:1.6}
.xref{color:var(--acc);font-weight:600;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.xref.ext::after{content:" ↗";font-size:.85em}
.rsec h4{font:700 16px/1.35 "Atkinson Hyperlegible Next",sans-serif;margin:18px 0 8px}
.ranalog{border-left-color:var(--ctl);background:color-mix(in srgb,var(--ctl) 10%,transparent)}
.rplus{margin:6px 0 16px;padding:12px 14px 12px 16px;border:1px dashed var(--line);border-radius:4px}
.rplus b{display:block;font-size:13.5px;margin-bottom:4px;color:var(--ink2)}
.rplus ul{margin:0;padding-left:18px;display:grid;gap:4px}
.rplus li{font-size:15px;line-height:1.6}
.rsteps{margin:0 0 16px;padding-left:24px;display:grid;gap:6px}
.rsteps li{font-size:16px;line-height:1.7;padding-left:4px}
.rsteps li::marker{font:700 14px "Martian Mono",monospace;color:var(--acc)}
.rmyth td:first-child{color:var(--ink2);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--bad) 60%,transparent)}
.rfree{border-left:3px solid transparent}
.rfree h3{flex-wrap:wrap}
.rtag{display:inline-block;padding:3px 9px;border-radius:4px;background:var(--panel2);border:1px solid var(--line);font:600 12px "Martian Mono",monospace;font-stretch:87.5%;color:var(--ink2)}
.rcase{margin-top:10px;padding:6px 18px 10px;border:1px solid var(--line);border-left:3px solid var(--acc2);border-radius:4px;background:color-mix(in srgb,var(--acc2) 4%,transparent)}
.readmore{display:inline-flex;align-items:center;gap:7px;margin:2px 0 14px;padding:7px 12px;border:1px solid color-mix(in srgb,var(--acc) 45%,var(--line));border-radius:4px;background:color-mix(in srgb,var(--acc) 7%,var(--panel));color:var(--ink);font:600 13.5px "Atkinson Hyperlegible Next",sans-serif;cursor:pointer}
.readmore:hover{border-color:var(--acc)}
.readmore svg{color:var(--acc)}
@media(max-width:1050px){.side,.lecture{grid-column:auto;grid-row:auto}}
.langsel{position:relative}""")
rep('"Thème": "Theme",','"Thème": "Theme", "Le cours en détail": "The course in detail", "Pour se représenter": "Picture it", "Pour aller plus loin": "Going further", "On entend souvent": "Common belief", "En réalité": "In reality", "{n} min de lecture · une section par étape de l’animation": "{n} min read · one section per step of the animation", "Lire le cours détaillé de cette étape": "Read this step in detail", "Voir cette étape sur le schéma": "Show this step on the diagram", "À savoir": "Good to know", "Arborescence": "Folder tree", "En résumé": "In summary",')


# ================= one place for depth =================
# A lesson that has its detailed course keeps a short step card: the "more" and "expert" layers
# are folded into the course ("Pour aller plus loin"). Lessons not yet rewritten keep the old layers
# and the level switch, until every chapter has its detailed course.
rx(r"  \$\('stepMore'\)\.innerHTML=\(level>=1&&st\.more", "  $('stepMore').innerHTML=les.read?'':(level>=1&&st.more")
rep("  [...document.querySelectorAll('.lvl button')].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.l===level)));\n",
    "  [...document.querySelectorAll('.lvl button')].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.l===level)));\n  document.querySelector('.lvl').hidden=!!les.read;\n")
# the link to the detailed course comes right after the explanation, before the documentation links
rep("""  if(rs)$('stepBody').insertAdjacentHTML('beforeend',`<button""","""  if(rs)($('stepBody').querySelector('.doclk')||$('stepBody').lastChild).insertAdjacentHTML($('stepBody').querySelector('.doclk')?'beforebegin':'afterend',`<button""")
# phones and tablets: no scroll frame inside the page, the course simply follows in the page
rep("""function readTo(s){
  const box=$('rbody'),sec=$('read-'+s);if(!box||!sec)return;""","""const framed=()=>matchMedia('(min-width:1051px)').matches;
function readTo(s){
  const box=$('rbody'),sec=$('read-'+s);if(!box||!sec||!framed())return;""")
rep("const m=e.target.closest('.readmore');if(m){$('lecture').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});readTo(+m.dataset.s);return}",
    "const m=e.target.closest('.readmore');if(m){if(framed()){$('lecture').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});readTo(+m.dataset.s)}else{const t=$('read-'+m.dataset.s);if(t)t.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'})}return}")
rep("@media(max-width:1050px){.side,.lecture{grid-column:auto;grid-row:auto}}",
    "@media(max-width:1050px){.side,.lecture{grid-column:auto;grid-row:auto}.lecture{display:block;height:auto;min-height:0;padding:26px 0 30px}.rbody{overflow:visible;padding:0 clamp(18px,4vw,52px) 0 calc(clamp(18px,4vw,52px) + 18px)}.rtail{display:none}}")

# re-measure the labels once the web fonts are there

# ---------- step-by-step animations inside the detailed course ----------
rep("function readBlock(b){", r"""/* step-by-step animations: elements drawn once, then frames that change some of their properties
   b box [x,y,w,h,label,colour] · p pill [cx,cy,label,colour] · t text [x,y,label,colour,align] · a arrow [x,y,x2,y2,colour] · r frame [x,y,w,h,label] */
const AN=[];let anTimer=null;
const ANT={b:['x','y','w','h','l','c'],p:['x','y','l','c'],t:['x','y','l','c','al'],a:['x','y','x2','y2','c'],r:['x','y','w','h','l','c']};
const anInit=e=>{const o={k:e[0],o:1};ANT[e[0]].forEach((p,i)=>o[p]=e[i+2]);return o};
const nbsp=h=>h.replace(/ ([:;?!»])/g,'\u00a0$1').replace(/« /g,'«\u00a0');
const anCap=t=>nbsp(esc(t).replace(/`([^`]+)`/g,'<code>$1</code>'));
function animHTML(a){const n=AN.push(a)-1,W=a.w||520,H=a.h||230;
  const mk=['def','acc','ok','bad','req','res','ctl','dat','dim'].map(c=>`<marker id="an${n}m${c}" class="am-${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker>`).join('');
  const els=a.els.map(e=>{const id=`an${n}-${e[1]}`;return e[0]==='a'?`<line class="ae aa" id="${id}"/>`:`<g class="ae" id="${id}">${e[0]==='t'?'':'<rect/>'}<text/></g>`}).join('');
  return `<figure class="ranim" data-a="${n}" data-k="0"><figcaption class="anh"><span>${tr('Pas à pas')}</span>${esc(a.t)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(a.t)}"><defs>${mk}</defs>${els}</svg><div class="ancap" aria-hidden="true">${a.frames.map(f=>`<span>${anCap(f[0])}</span>`).join('')}</div><p class="ansr" aria-live="polite"></p><div class="anctl"><button type="button" data-an="prev" aria-label="${esc(tr('Étape précédente'))}">‹</button><button type="button" data-an="play" class="anplay">${tr('Lecture')}</button><button type="button" data-an="next" aria-label="${esc(tr('Étape suivante'))}">›</button><span class="andots" aria-hidden="true">${a.frames.map(()=>'<i></i>').join('')}</span></div></figure>`}
function anShow(fig,k,say){const n=+fig.dataset.a,a=AN[n];if(!a)return;k=Math.max(0,Math.min(a.frames.length-1,k));fig.dataset.k=k;
  const st={};for(const e of a.els)st[e[1]]=anInit(e);
  for(let i=0;i<=k;i++){const f=a.frames[i][1]||{};for(const id in f)if(st[id])Object.assign(st[id],f[id])}
  for(const id in st){const s=st[id],g=document.getElementById(`an${n}-${id}`);if(!g)continue;const c=s.c||'def';
    g.style.opacity=s.o;
    if(s.k==='a'){g.setAttribute('class',`ae aa c-${c}`);g.setAttribute('x1',s.x);g.setAttribute('y1',s.y);g.setAttribute('x2',s.x2);g.setAttribute('y2',s.y2);g.setAttribute('marker-end',`url(#an${n}m${c})`);continue}
    const r=g.querySelector('rect'),t=g.querySelector('text'),lines=String(s.l??'').split('|');
    if(s.k==='t'){g.setAttribute('class',`ae at c-${c}${s.al?' tl':''}`);g.style.transform=`translate(${s.x}px,${s.y}px)`;t.textContent=s.l??'';continue}
    let w=s.w,h=s.h,x=s.x,y=s.y;if(s.k==='p'){w=Math.max(30,String(s.l).length*7.2+22);h=26;x-=w/2;y-=13}
    g.setAttribute('class',`ae ${s.k==='r'?'ar':'ab'}${s.k==='p'?' ap':''} c-${c}`);
    g.style.transform=`translate(${x}px,${y}px)`;r.setAttribute('rx',s.k==='p'?13:s.k==='r'?9:6);r.setAttribute('width',Math.max(0,w));r.setAttribute('height',h);r.style.width=Math.max(0,w)+'px';
    if(s.k==='r'){t.setAttribute('x',10);t.setAttribute('y',17);t.textContent=s.l||'';continue}
    t.innerHTML=lines.map((ln,i)=>`<tspan x="${w/2}" dy="${i?17:0}">${esc(ln)}</tspan>`).join('');t.setAttribute('y',h/2+5-(lines.length-1)*8.5)}
  fig.querySelectorAll('.ancap span').forEach((x,i)=>x.classList.toggle('on',i===k));if(say)fig.querySelector('.ansr').textContent=a.frames[k][0].replace(/`/g,'');
  fig.querySelectorAll('.andots i').forEach((d,i)=>d.classList.toggle('on',i===k));
  fig.querySelector('[data-an=prev]').disabled=k===0;fig.querySelector('[data-an=next]').disabled=k===a.frames.length-1;
  if(!fig.classList.contains('playing'))fig.querySelector('.anplay').textContent=tr(k===a.frames.length-1?'Rejouer':'Lecture')}
function anStop(){clearTimeout(anTimer);anTimer=null;document.querySelectorAll('.ranim.playing').forEach(f=>{f.classList.remove('playing');anShow(f,+f.dataset.k)})}
function anTick(fig){const a=AN[+fig.dataset.a],k=+fig.dataset.k;if(!a||!fig.isConnected||k>=a.frames.length-1){anStop();return}
  anShow(fig,k+1,true);const words=a.frames[k+1][0].split(/\s+/).length;anTimer=setTimeout(()=>anTick(fig),Math.max(2600,words*280))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-an]');if(!b)return;const fig=b.closest('.ranim'),k=+fig.dataset.k,a=AN[+fig.dataset.a];if(!a)return;
  if(b.dataset.an==='play'){const was=fig.classList.contains('playing');anStop();if(was)return;
    fig.classList.add('playing');b.textContent=tr('Pause');
    if(k>=a.frames.length-1){anShow(fig,0,true);const words=a.frames[0][0].split(/\s+/).length;anTimer=setTimeout(()=>anTick(fig),Math.max(2600,words*280))}else anTick(fig);return}
  anStop();anShow(fig,k+(b.dataset.an==='next'?1:-1),true)});
function readBlock(b){
  if(b.anim)return animHTML(b.anim);""")
rep("RS=new Set();CUR=les;const words=JSON.stringify(les.read)", "RS=new Set();CUR=les;AN.length=0;anStop();const words=JSON.stringify(les.read,(k,v)=>k==='anim'?undefined:v)")
rep("  el.dataset.fresh='1';\n}", "  el.dataset.fresh='1';\n  el.querySelectorAll('.ranim').forEach(f=>anShow(f,0));\n}")
rep('"Thème": "Theme",', '"Thème": "Theme", "Pas à pas": "Step by step", "Lecture": "Play", "Pause": "Pause", "Rejouer": "Replay", "Étape précédente": "Previous step", "Étape suivante": "Next step",')
rep('.langsel{position:relative}', """.ranim{margin:8px 0 26px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);overflow:hidden}
.anh{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;padding:11px 16px;border-bottom:1px solid var(--line);font-weight:700;font-size:15.5px;line-height:1.35}
.anh span{font:600 11.5px "Martian Mono",monospace;color:var(--acc);border:1px solid currentColor;border-radius:4px;padding:1px 6px}
.ranim svg{display:block;width:100%;height:auto;background:var(--panel);border-bottom:1px solid var(--line)}
.ae{transition:transform .6s cubic-bezier(.4,0,.2,1),opacity .45s}
.ab rect{fill:var(--panel2);stroke:var(--ink2);stroke-width:1.5;transition:width .6s cubic-bezier(.4,0,.2,1),fill .4s,stroke .4s}
.ab text,.at text{font:600 14px "Atkinson Hyperlegible Next",system-ui,sans-serif;fill:var(--ink);text-anchor:middle}
.ap text{font-size:13px}
.at.tl text{text-anchor:start}
.at.c-dim text{fill:var(--ink2);font-weight:500;font-size:13px}
.ar rect{fill:none;stroke:var(--ink2);stroke-dasharray:5 4;stroke-width:1.2;opacity:.7}
.ar text{font:600 11.5px "Martian Mono",monospace;fill:var(--ink2)}
.aa{stroke:var(--ink2);stroke-width:2;transition:opacity .45s}
.ranim marker path{fill:var(--ink2)}
.c-acc rect{stroke:var(--acc);fill:color-mix(in srgb,var(--acc) 16%,var(--panel))}.aa.c-acc{stroke:var(--acc)}.ranim .am-acc path{fill:var(--acc)}.at.c-acc text{fill:var(--acc)}
.c-ok rect{stroke:var(--acc2);fill:color-mix(in srgb,var(--acc2) 16%,var(--panel))}.aa.c-ok{stroke:var(--acc2)}.ranim .am-ok path{fill:var(--acc2)}.at.c-ok text{fill:var(--acc2)}
.c-bad rect{stroke:var(--bad);fill:color-mix(in srgb,var(--bad) 14%,var(--panel))}.aa.c-bad{stroke:var(--bad)}.ranim .am-bad path{fill:var(--bad)}.at.c-bad text{fill:var(--bad)}
.c-req rect{stroke:var(--req);fill:color-mix(in srgb,var(--req) 16%,var(--panel))}.aa.c-req{stroke:var(--req)}.ranim .am-req path{fill:var(--req)}
.c-res rect{stroke:var(--res);fill:color-mix(in srgb,var(--res) 16%,var(--panel))}.aa.c-res{stroke:var(--res)}.ranim .am-res path{fill:var(--res)}
.c-ctl rect{stroke:var(--ctl);fill:color-mix(in srgb,var(--ctl) 16%,var(--panel))}.aa.c-ctl{stroke:var(--ctl)}.ranim .am-ctl path{fill:var(--ctl)}
.c-dat rect{stroke:var(--dat);fill:color-mix(in srgb,var(--dat) 18%,var(--panel))}.aa.c-dat{stroke:var(--dat)}.ranim .am-dat path{fill:var(--dat)}
.ab.c-dim rect{stroke:var(--line);fill:var(--panel2)}.ab.c-dim text{fill:var(--ink2);font-weight:500}.aa.c-dim{stroke:var(--line)}.ranim .am-dim path{fill:var(--line)}
.ancap{display:grid;padding:13px 16px 4px;font-size:15.5px;line-height:1.6}
.ancap span{grid-area:1/1;visibility:hidden}.ancap span.on{visibility:visible}
.ansr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ranim{position:relative}
.anctl{display:flex;align-items:center;gap:8px;padding:6px 16px 14px}
.anctl button{height:36px;min-width:40px;padding:0 12px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);font-family:inherit;font-weight:600;font-size:15px;cursor:pointer}
.anctl button:hover:not(:disabled){border-color:var(--ink2)}
.anctl button:disabled{opacity:.4;cursor:default}
.anctl .anplay{min-width:96px;background:var(--acc);border-color:var(--acc);color:light-dark(#fff,#0a1713)}
.andots{display:flex;gap:5px;margin-left:auto}
.andots i{width:7px;height:7px;border-radius:50%;background:var(--line);transition:background .3s}
.andots i.on{background:var(--acc)}
@media(prefers-reduced-motion:reduce){.ae,.ab rect,.aa{transition:none}}
@media(max-width:600px){.ranim{margin-left:calc(-1 * (clamp(18px,4vw,52px) + 18px));margin-right:calc(-1 * clamp(18px,4vw,52px));border-radius:0;border-left:0;border-right:0}.anh,.ancap,.anctl{padding-left:clamp(18px,4vw,52px);padding-right:clamp(18px,4vw,52px)}}
.langsel{position:relative}""")


# theme button: a plain day/night switch. The engine cycled auto -> light -> dark, so one
# click in two changed nothing on screen (auto already looked light, or dark). Now each click
# flips what is displayed; until the first click the page follows the system setting.
THEME_JS = r"""/* ---------- theme ---------- */
(()=>{
  const btn=$('themeBtn'),root=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)');
  const ICON={
    light:'<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 1.5v2M9 14.5v2M1.5 9h2M14.5 9h2M3.7 3.7l1.4 1.4M12.9 12.9l1.4 1.4M3.7 14.3l1.4-1.4M12.9 5.1l1.4-1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    dark:'<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><path d="M14.8 11.2A6.4 6.4 0 0 1 6.8 3.2a6.4 6.4 0 1 0 8 8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'};
  let theme=null;try{const t=localStorage.getItem('docked-theme');if(t==='light'||t==='dark')theme=t}catch(e){}
  const shown=()=>theme||(mq.matches?'dark':'light');
  const apply=()=>{
    if(theme)root.dataset.theme=theme;else delete root.dataset.theme;
    const next=shown()==='dark'?'light':'dark';
    const label=tr(next==='dark'?'Passer en thème sombre':'Passer en thème clair');
    btn.innerHTML=ICON[next];btn.title=label;btn.setAttribute('aria-label',label);
  };
  btn.addEventListener('click',()=>{theme=shown()==='dark'?'light':'dark';try{localStorage.setItem('docked-theme',theme)}catch(e){}apply()});
  mq.addEventListener('change',()=>{if(!theme)apply()});
  apply();
})();

/* ---------- state ---------- */"""
rx(r"/\* ---------- theme ---------- \*/.*?/\* ---------- state ---------- \*/", lambda m: THEME_JS, flags=re.S)
rep('"Thème": "Theme"', '"Thème": "Theme", "Passer en thème sombre": "Switch to dark theme", "Passer en thème clair": "Switch to light theme"')

# objectives worded as abilities, and prerequisites (les.pre) under the lesson pills
rep('<h3>Vous allez apprendre</h3>', '<h3>À la fin de cette leçon, tu sauras</h3>')
rep('"Vous allez apprendre": "You will learn"', '"Vous allez apprendre": "You will learn", "À la fin de cette leçon, tu sauras": "By the end of this lesson, you will be able to", "Avant cette leçon": "Before this lesson", "lue": "read"')
rep('<div class="pills" id="pills"></div>', '<div class="pills" id="pills"></div><p class="prereq" id="prereq" hidden></p>')
rep('.pills{display:flex;gap:6px;flex-wrap:wrap}', '.pills{display:flex;gap:6px;flex-wrap:wrap}.prereq{margin:10px 0 0;font-size:13.5px;color:var(--ink2)}.prereq small{color:var(--acc2);font-weight:600}')
rep("  $('pills').innerHTML=[les.min+' min',les.lvl,tf('{n} étapes',{n})].map(t=>`<span class=\"pill\">${esc(t)}</span>`).join('');",
    "  $('pills').innerHTML=[les.min+' min',les.lvl,tf('{n} étapes',{n})].map(t=>`<span class=\"pill\">${esc(t)}</span>`).join('');\n"
    "  {const pr=(les.pre||[]).map(id=>LS.findIndex(x=>x.id===id)).filter(j=>j>=0);$('prereq').hidden=!pr.length;"
    "$('prereq').innerHTML=pr.length?tr('Avant cette leçon')+(LANG==='fr'?' : ':': ')+pr.map(j=>`<a class=\"xref\" href=\"#${LS[j].id}\">${esc(LS[j].t)}</a>${lessonDone(j)?` <small>✓ ${tr('lue')}</small>`:''}`).join(', '):'';}")

exec((ROOT / 'fixes.py').read_text())

exec((ROOT / 'design_patch.py').read_text())

out = ROOT / 'index.html'
out.write_text(s)
print('built', len(s))
