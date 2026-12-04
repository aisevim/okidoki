"""Construit la formation à partir du moteur commun (sources/moteur/moteur.html) et de content.js.

Ce fichier a été créé par outils/nouvelle_formation.py. Il a trois parties :
  1. IDENTITÉ : nom, accroche, première leçon, clé de stockage. Remplie à la création.
  2. THÈME : police, couleurs, scène, logo, mouvements. Hérité de PID 1 (circuit imprimé) :
     à remplacer par un thème propre au sujet (voir METHODE.md, « Thème »).
     Chaque bloc à adapter est marqué « THÈME — à remplacer ».
  3. MOTEUR : réglages communs à toutes les formations. Ne pas toucher sans raison ;
     les ajouts partagés par toutes les formations récentes sont dans moteur/commun.py.
  Variables de thème facultatives pour la scène « graphe » : G2D_STYLE ('rail' ou 'fiche'), G2D_FONT.
"""
# ================= IDENTITÉ =================
ID = '__ID__'                    # identifiant : dossier du site, clé localStorage
NOM = '__NOM__'
ACCROCHE = '__ACCROCHE__'
ACCROCHE_EN = '__ACCROCHE_EN__'
PREMIERE = '__PREMIERE__'        # identifiant de la première leçon
import re, pathlib

ROOT = pathlib.Path(__file__).parent
base = (ROOT.parent / 'moteur' / 'moteur.html').read_text()
content = (ROOT / 'content.js').read_text()
# later chapters live in chapters/NN.js: lessons, then "//@@GLOSS", then glossary entries
_les, _glo = [], []
for f in sorted((ROOT / 'chapters').glob('*.js')):
    part = f.read_text().split('//@@GLOSS')
    _les.append(part[0]); _glo.append(part[1] if len(part) > 1 else '')
content = content.replace('/* ---------- course plan ---------- */', '\n'.join(_les) + '\n/* ---------- course plan ---------- */', 1)
content = content.replace("};\nconst GMAP={};", "};\nObject.assign(GLOSS,{" + ','.join(g.strip().rstrip(',') for g in _glo if g.strip()) + "});\nconst GMAP={};", 1)
L = base.split('\n')

# ---- swap the content region (from "const CH=" to the end of the shape mapping) ----
start = next(i for i, l in enumerate(L) if l.startswith('const CH=['))
end = next(i for i, l in enumerate(L) if l.startswith('/* ---------- content translation ---------- */'))
s = '\n'.join(L[:start]) + '\n' + content + '\n' + '\n'.join(L[end:])


def rep(a, b, n=1):
    global s
    c = s.count(a)
    assert c == n, (a[:70], c)
    s = s.replace(a, b)


def rx(p, b, n=1, flags=0):
    global s
    s, c = re.subn(p, b, s, flags=flags)
    assert c == n, (p[:70], c)


# ---- engine adjustments ----
rx(r"/\* ---------- move settings saved under the old name ---------- \*/\n[^\n]*\n", '')
rx(r'const I18N=\{"en":\{.*?\}\};', 'const I18N={en:{}};', flags=re.S)
rx(r"const REF_EN=[^\n]*\n[^\n]*REF_EN[^\n]*\n", '')
s = s.replace('docked-', ID + '-')
# légende du schéma : [forme, variante, couleur, ce qu'elle représente dans CE sujet]
rep("const LEGEND=[", "const LEGEND=[['person','','orange','Personne'],['cube','','teal','Composant'],['doc','','yellow','Fichier, document'],['plat','','slate','Plateau, couche'],['globe','','green','Source externe']];const LEGEND_OLD=[")
s += ''  # end marker

# ---- identity ----
# ---- step panel: no "Documentation officielle" list, the lesson already has "Sources officielles" ----
rep("function docLinks(les,st){\n  if(!les.refs.length)return '';", "function docLinks(les,st){\n  return '';")
# ---- okidoki: button back to the home page of all courses ----
rep('<button class="searchbtn" id="glossBtn"', (ROOT / 'homebtn.html').read_text() + '<button class="searchbtn" id="glossBtn"')
rep('const UI_EN={', 'const UI_EN={"Accueil": "Home", "Toutes les formations (okidoki)": "All courses (okidoki)", ')
rep('</style>', '.homebtn{text-decoration:none}.homebtn:hover{color:var(--ink)}\n</style>')
rep('<title>Docked</title>', '<title>' + NOM + '</title>')
rep('<a class="logo" href="#processus-noyau" aria-label="Docked, accueil">', '<a class="logo" href="#' + PREMIERE + '" aria-label="' + NOM + ', accueil">')
rep('<div><b>Docked</b><span>Conteneurs et Kubernetes, pas à pas</span></div>', '<div><b>' + NOM + '</b><span>' + ACCROCHE + '</span></div>')
rep('"Docked, accueil": "Docked, home", "Conteneurs et Kubernetes, pas à pas": "Containers and Kubernetes, step by step",',
    '"' + NOM + ', accueil": "' + NOM + ', home", "' + ACCROCHE + '": "' + ACCROCHE_EN + '",')
# ===== THÈME — à remplacer : le logo (SVG 34×34, couleur var(--acc)) =====
# logo: an integrated circuit seen from above
rx(r'<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">.*?</svg>',
   '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><g stroke="var(--acc)" stroke-width="2" stroke-linecap="round"><path d="M12 3v4M17 3v4M22 3v4M12 27v4M17 27v4M22 27v4M3 12h4M3 17h4M3 22h4M27 12h4M27 17h4M27 22h4"/></g><rect x="7" y="7" width="20" height="20" rx="2.5" fill="var(--ink)"/><circle cx="11.5" cy="11.5" r="1.6" fill="var(--bg)"/><text x="17" y="21.2" text-anchor="middle" font-family="Martian Mono,monospace" font-size="10" font-weight="700" fill="var(--bg)">1</text></svg>',
   flags=re.S)

# ===== THÈME — à remplacer : les polices (titres, lecture) =====
# ---- type ----
rep('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@400;500;600;700&family=Martian+Mono:wdth,wght@75..112.5,400..700&display=swap" rel="stylesheet">')
css_end = s.index('</style>')
css, rest = s[:css_end], s[css_end:]
css = css.replace('"Space Grotesk"', '"Martian Mono"').replace('"JetBrains Mono"', '"Martian Mono"').replace('Inter,', '"Atkinson Hyperlegible Next",')
s = css + rest
rep('''const measure=(t,px,fam)=>{cv.font=fam==='face'?'600 '+px+'px "Space Grotesk",sans-serif':(fam==='b'?'600 ':'400 ')+px+'px "JetBrains Mono",monospace';return cv.measureText(t).width};''',
    '''const measure=(t,px,fam)=>{cv.font=fam==='face'?'600 '+px+'px "Martian Mono",monospace':(fam==='b'?'700 ':'600 ')+px+'px "Atkinson Hyperlegible Next",sans-serif';return cv.measureText(t).width};''')

# ===== THÈME — à remplacer : couleurs, formes et décor de la scène =====
# ---- colour, shape and the circuit-board stage ----
rx(r':root\{color-scheme:light dark;[^}]*\}',
   ':root{color-scheme:light dark;--bg:light-dark(#e6ebe6,#0a1713);--panel:light-dark(#fbfcfa,#10211b);--panel2:light-dark(#f0f3ef,#0d1c17);--ink:light-dark(#0f1f19,#e4ede7);--ink2:light-dark(#4d6157,#93a99e);--line:light-dark(#cfd9d1,#1e352c);--chip:light-dark(#fbfcfa,#132a22);--grid:light-dark(#d3dbd4,#1a3229);--hl:light-dark(#0f1f19,#ffffff);--acc:light-dark(#a95d1c,#d08a3c);--acc2:#2f9c86;--req:#e09a43;--res:#47bfd3;--ctl:#a58cf2;--dat:#e3cc5a;--bad:#ef5b4c;--codebg:light-dark(#0f2a21,#071410);--board:#0d3226}')
rep("const COL={", "const COL={slate:'#3f5a52',ink:'#233832',orange:'#c9742c',teal:'#2b9a86',blue:'#3577c9',violet:'#7861d0',green:'#3e9551',yellow:'#dcae3c',red:'#d24638',pink:'#c24f86',gray:'#84958d',sand:'#c3ae84'};const COL_OLD={")
for k, v in {'pb': '#c2412f', 'co': '#2f6cc0', 'me': '#23806f', 'ca': '#6c55c9', 'no': '#9a6b12', 're': '#2c3e37'}.items():
    rx(r'\.k-%s\{background:#[0-9a-f]{6}\}' % k, '.k-%s{background:%s}' % (k, v))
TRACE = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E"
         "%3Cg fill='none' stroke='%23d08a3c' stroke-opacity='.17' stroke-width='2' stroke-linejoin='round'%3E"
         "%3Cpath d='M0 46h62l22 22h58l22-22h56'/%3E%3Cpath d='M38 220v-52l26-26v-38'/%3E%3Cpath d='M146 0v34l34 34v58l40 40'/%3E"
         "%3Cpath d='M0 170h44l26-26h34'/%3E%3Cpath d='M180 220v-30l-24-24h-38'/%3E%3C/g%3E"
         "%3Cg fill='%23d08a3c' fill-opacity='.26'%3E%3Ccircle cx='62' cy='46' r='3.5'/%3E%3Ccircle cx='64' cy='104' r='3.5'/%3E"
         "%3Ccircle cx='180' cy='126' r='3.5'/%3E%3Ccircle cx='104' cy='144' r='3.5'/%3E%3Ccircle cx='118' cy='166' r='3.5'/%3E%3C/g%3E%3C/svg%3E")
rx(r'\.figwrap\{margin-top:14px;[^}]*\}',
   '.figwrap{margin-top:14px;color-scheme:dark;color:var(--ink);border:1px solid #1d4a3a;border-radius:6px;overflow:hidden;background-color:var(--board);'
   'background-image:url("%s"),linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);'
   'background-size:220px 220px,22px 22px,22px 22px;box-shadow:inset 0 0 0 4px rgba(0,0,0,.18)}' % TRACE)
# corners: from soft and rounded to the crisp corners of a chip package
css_end = s.index('</style>')
css, rest = s[:css_end], s[css_end:]
def corner(m):
    v = int(m.group(1))
    return 'border-radius:%dpx' % (v if v <= 3 else (4 if v <= 9 else 6) if v < 999 else 6)
css = re.sub(r'border-radius:(\d+)px', corner, css)
s = css + rest
rep('h1{font:700 clamp(26px,3.2vw,38px)/1.05 "Martian Mono",sans-serif;letter-spacing:-.02em;',
    'h1{font:700 clamp(24px,2.8vw,34px)/1.1 "Martian Mono",monospace;font-stretch:87.5%;letter-spacing:-.035em;')
rep('pre{margin:0;padding:14px;overflow-x:auto;background:var(--codebg);color:#d9e4e2;font:13px/1.6 "Martian Mono",ui-monospace,monospace;max-height:340px}',
    'pre{margin:0;padding:14px;overflow-x:auto;background:var(--codebg);color:#d6e6dc;font:12.5px/1.65 "Martian Mono",ui-monospace,monospace;font-stretch:87.5%;max-height:340px}')
rep('svg text{font-family:"Martian Mono",ui-monospace,monospace}', 'svg text{font-family:"Atkinson Hyperlegible Next",sans-serif;font-weight:600}')
rep('code{font-family:"Martian Mono",ui-monospace,monospace;font-size:.88em;', 'code{font-family:"Martian Mono",ui-monospace,monospace;font-stretch:87.5%;font-size:.84em;')

rep('@media(max-width:430px){.logo div{display:none}}','@media(max-width:430px){.logo div{display:none}}\n@media(max-width:560px){.figbtns button{padding:0 9px;font-size:12.5px;height:32px}}')

# ===== THÈME — à remplacer : traitement propre au décor (ici, le circuit imprimé) =====
# ================= deeper circuit-board treatment =================
# 1. links become routed copper traces (straight, then 45°, then straight), with vias at both ends;
#    signals travel along the very same route
rep("""  const qpath=(A,B)=>{const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dist=Math.hypot(B[0]-A[0],B[1]-A[1]);return [A,[mx,my-dist*.16-10],B]};""",
"""  const qpath=(A,B)=>traceRoute(A,B);const dOf=pts=>'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' L');
  const lkNow=new Set();""")
rep("""    const [A,Q,B]=qpath(anchor(geo(i,l[0])),anchor(geo(i,l[1])));
    lh+=`<path class="lk" d="M${A[0].toFixed(1)},${A[1].toFixed(1)} Q${Q[0].toFixed(1)},${Q[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}" stroke-width="${(1.6*k).toFixed(2)}"/>`;
    if(l[2]){const mx=.25*A[0]+.5*Q[0]+.25*B[0],my=.25*A[1]+.5*Q[1]+.25*B[1],fs=11.5*k,W=measure(l[2],11.5,'r')*k+12*k,H=19*k;
      lh+=`<rect class="ll" x="${(mx-W/2).toFixed(1)}" y="${(my-H/2).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(5*k).toFixed(1)}" stroke-width="${k}"/>""",
"""    const pts=qpath(anchor(geo(i,l[0])),anchor(geo(i,l[1]))),key=l[0]+'>'+l[1];lkNow.add(key);
    lh+=`<path class="lk${!instant&&!lkPrev.has(key)?' new':''}" pathLength="1" d="${dOf(pts)}" stroke-width="${(2.2*k).toFixed(2)}"/>`;
    if(l[2]){const [mx,my]=polyAt(pts,.5),fs=11.5*k,W=measure(l[2],11.5,'r')*k+12*k,H=19*k;
      lh+=`<rect class="ll" x="${(mx-W/2).toFixed(1)}" y="${(my-H/2).toFixed(1)}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(2*k).toFixed(1)}" stroke-width="${k}"/>""")
rep("""  /* flows */
  flows=[];let fh='';""","""  lkPrev=lkNow;
  /* flows */
  flows=[];let fh='';""")
rep("""    const [A,Q,B]=qpath(anchor(geo(i,f[0])),anchor(geo(i,f[1]))),col=FLOW[f[2]||'req'][1];
    fh+=`<path class="fl" d="M${A[0].toFixed(1)},${A[1].toFixed(1)} Q${Q[0].toFixed(1)},${Q[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}" style="stroke:${col}" stroke-width="${(2.4*k).toFixed(2)}"/>`;
    flows.push({A,Q,B,""","""    const pts=qpath(anchor(geo(i,f[0])),anchor(geo(i,f[1]))),A=pts[0],B=pts[pts.length-1],col=FLOW[f[2]||'req'][1];
    fh+=`<path class="fl" d="${dOf(pts)}" style="stroke:${col}" stroke-width="${(2.4*k).toFixed(2)}"/>`;
    flows.push({pts,A,B,""")
rep("""const d=7*k,t=.8,u=1-t,x=u*u*fo.A[0]+2*u*t*fo.Q[0]+t*t*fo.B[0],y=u*u*fo.A[1]+2*u*t*fo.Q[1]+t*t*fo.B[1];""",
    """const d=7*k,[x,y]=polyAt(fo.pts,.8);""")
rep("""      const u=1-t,x=u*u*fo.A[0]+2*u*t*fo.Q[0]+t*t*fo.B[0],y=u*u*fo.A[1]+2*u*t*fo.Q[1]+t*t*fo.B[1];""",
    """      const [x,y]=polyAt(fo.pts,t);""")
rep("function build(){\n  gN.innerHTML='';","""/* a trace leaves straight, turns 45°, and lands straight, like on a printed circuit */
function traceRoute(A,B){
  const dx=B[0]-A[0],dy=B[1]-A[1],ax=Math.abs(dx),ay=Math.abs(dy),sx=Math.sign(dx)||1,sy=Math.sign(dy)||1;
  if(ax<2||ay<2)return [A,B];
  if(ax>=ay){const h=(ax-ay)/2;return [A,[A[0]+h*sx,A[1]],[B[0]-h*sx,B[1]],B]}
  const v=(ay-ax)/2;return [A,[A[0],A[1]+v*sy],[B[0],B[1]-v*sy],B];
}
function polyAt(pts,t){
  let tot=0;const seg=[];for(let j=1;j<pts.length;j++){const l=Math.hypot(pts[j][0]-pts[j-1][0],pts[j][1]-pts[j-1][1]);seg.push(l);tot+=l}
  let d=Math.max(0,Math.min(1,t))*tot;for(let j=0;j<seg.length;j++){if(d<=seg[j]||j===seg.length-1){const f=seg[j]?Math.min(1,d/seg[j]):0;return [pts[j][0]+(pts[j+1][0]-pts[j][0])*f,pts[j][1]+(pts[j+1][1]-pts[j][1])*f]}d-=seg[j]}
  return pts[pts.length-1];
}
let lkPrev=new Set();
function build(){
  lkPrev=new Set();
  gN.innerHTML='';""")
rep('<defs><pattern id="hatch"','<defs><marker id="via" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" markerUnits="strokeWidth"><circle cx="5" cy="5" r="3.6" fill="#0a2a1f" stroke="#e0a457" stroke-width="2.4"/></marker><pattern id="hatch"')

# 2. labels in white silkscreen, square-cornered; the coloured dot stays as the pin-1 mark
rep("""<rect class="chipr" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(H/2).toFixed(1)}" stroke="${col}" stroke-width="${(1.3*k).toFixed(2)}"/>""",
    """<rect class="chipr${f.bad?' bad':''}" width="${W.toFixed(1)}" height="${H.toFixed(1)}" rx="${(2.5*k).toFixed(1)}" stroke-width="${(1.1*k).toFixed(2)}"/>""")

# 3. the board itself: mounting holes in the corners and a silkscreen reference
rep('<div class="fig" id="fig">','<div class="fig" id="fig"><div class="silk" aria-hidden="true"><i class="mh"></i><i class="mh"></i><i class="mh"></i><i class="mh"></i><span id="silkRef"></span></div>')
rep("  $('title').textContent=les.t;","  $('silkRef').textContent='"+ID.upper()+"  REV A  L'+(les.ch+1)+'.'+pos;$('title').textContent=les.t;")

# 4. css for all of the above, plus pads for progress markers
rep('.langsel{position:relative}', """.lk{fill:none;stroke:#c98a3d;stroke-opacity:.95;stroke-linejoin:round;stroke-linecap:round;stroke-dasharray:none;animation:none;marker-start:url(#via);marker-end:url(#via)}
.lk.new{stroke-dasharray:1;animation:routeIn .8s cubic-bezier(.4,0,.2,1) both}
@keyframes routeIn{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.fl{stroke-linejoin:round}
.chipr{fill:rgba(8,34,25,.9);stroke:rgba(232,241,235,.72)}
.chipr.bad{stroke:#ef5b4c}
.ll{fill:rgba(8,34,25,.92);stroke:rgba(232,241,235,.5)}
.lt{fill:#e8f1eb}
.silk{position:absolute;inset:0;pointer-events:none;z-index:1}
.silk .mh{position:absolute;width:14px;height:14px;border-radius:50%;background:radial-gradient(circle,#07160f 0 3.6px,#c98a3d 4.2px 6px,rgba(232,241,235,.55) 6.6px 7px,transparent 7.4px)}
.silk .mh:nth-child(1){top:7px;left:7px}.silk .mh:nth-child(2){top:7px;right:7px}.silk .mh:nth-child(3){bottom:7px;left:7px}.silk .mh:nth-child(4){bottom:7px;right:7px}
.silk span{position:absolute;top:9px;right:30px;font:600 10.5px "Martian Mono",monospace;font-stretch:87.5%;letter-spacing:.06em;color:rgba(232,241,235,.62);white-space:pre}
.stats{left:28px;top:28px;right:28px}
.figbar{left:26px;right:26px;bottom:12px}
.dot{position:relative}
.dot b{position:relative;z-index:1}
.dot+.dot::before{content:"";position:absolute;top:18px;right:50%;width:100%;height:2px;background:var(--line)}
.dot.seen::before,.dot[aria-current=true]::before{background:var(--acc)}
.dot.seen b{border:3px solid var(--acc);color:var(--acc);background:var(--panel)}
.dot[aria-current=true] b{background:var(--acc);border-color:var(--acc);color:#fff;box-shadow:0 0 0 4px color-mix(in srgb,var(--acc) 22%,transparent)}
.lbtn .st.done{border-color:var(--acc);background:radial-gradient(circle,var(--panel) 0 2.5px,var(--acc) 3px)}
.top{box-shadow:0 1px 0 var(--line),0 3px 0 color-mix(in srgb,var(--acc) 30%,transparent)}
.langsel{position:relative}""")
rep('@media(prefers-reduced-motion:reduce){.themebtn svg{animation:none}}','@media(prefers-reduced-motion:reduce){.themebtn svg,.lk.new{animation:none}}')


# ===== THÈME — à remplacer : mouvements propres au thème =====
# ================= motion of its own =================
# components snap up into their socket instead of dropping from above, a little faster and with a small overshoot
rep("dy=(vis?0:-34)+(f.hl&&!f.ghost?-5:0);","dy=(vis?0:18)+(f.hl&&!f.ghost?-5:0);")
rep("Math.min(ni++*80,480)","Math.min(ni++*55,440)")
rep("clock=-(Math.min((nNew-1)*80,480)+520)","clock=-(Math.min((nNew-1)*55,440)+460)")
rep(".n,.t{transition:transform .6s cubic-bezier(.3,.7,.2,1),opacity .45s}",".n,.t{transition:transform .5s cubic-bezier(.2,1.45,.4,1),opacity .28s}")
# a signal is a glowing pulse with a bright core, not a comet with a tail
rep("""g.innerHTML=[3,4.5,6.5].map((r,j)=>`<circle r="${(r*k).toFixed(1)}" style="fill:${fo.col}" fill-opacity="${[.3,.55,1][j]}" stroke="var(--panel)" stroke-width="${j===2?1.5*k:0}"/>`).join('')""",
    """g.innerHTML=[[10,fo.col,.22],[4.6,fo.col,1],[1.9,'#fff',.95]].map(([r,c,o])=>`<circle r="${(r*k).toFixed(1)}" style="fill:${c}" fill-opacity="${o}"/>`).join('')""")
rep("[-.14,-.07,0].forEach((o,j)=>{","[0,0,0].forEach((o,j)=>{")
rep("    const u=(t0/seg-1)/.45,rg=cs[3],xk=cs[4];","    if(!reduced)cs[0].setAttribute('r',((10+3.5*Math.sin(clock/80))*k).toFixed(1));\n    const u=(t0/seg-1)/.45,rg=cs[3],xk=cs[4];")
# arrival: a dotted electric ripple instead of a plain ring
rep('.fl{stroke-linejoin:round}','.fl{stroke-linejoin:round}\n.ring{stroke-dasharray:2 3.5;stroke-linecap:round}')


# ===== THÈME — à remplacer : apparence des éléments du schéma =====
# ================= components instead of boxes =================
rep("function shapeBody(kind,v,g,col){\n  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;\n  switch(kind){",
"""/* pins along the two visible sides of a package */
function pins(w,d,ph,len){
  let s='';const pin='#a7b2ad',n=Math.max(2,Math.floor((w-.3)/.2)),m=Math.max(2,Math.floor((d-.3)/.2));
  for(let i=0;i<n;i++){const x=.2+(w-.4)*(i+.5)/n-.035;s+=box(x,d-.04,0,.07,len,.07,pin,false)}
  for(let i=0;i<m;i++){const y=.2+(d-.4)*(i+.5)/m-.035;s+=box(w-.04,y,0,len,.07,.07,pin,false)}
  return s;
}
function shapeBody(kind,v,g,col){
  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;
  switch(kind){
  /* a running program is a chip: dark package, legs on its sides, a coloured marking and a blinking activity light */
  case 'gear':{const ph=h,top=[[.24,.24,ph],[w-.24,.24,ph],[w-.24,d-.24,ph],[.24,d-.24,ph]];
    let s=shadowBox(0,0,w,d)+box(.1,.1,0,w-.2,d-.2,ph,'#1e2725')+pins(w-.1,d-.1,ph,.13)+poly(top,col);
    const q=P(.42,.42,ph);s+=`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${(3.2*k).toFixed(1)}" fill="#fff" class="led"/>`;
    s+=`<g transform="${mTop(0,0,ph)}">${gearSvg(w*U/2,d*U/2,Math.min(w,d)*U*.27,col,true)}</g>`;
    return s;}
  /* a disk is an M.2 SSD: a small green board with memory chips and gold contacts */
  case 'disk':{const by=d*.18,bd=d*.64,bh=.09;let s=shadowBox(0,by,w,bd)+box(0,by,0,w,bd,bh,'#1f5e45');
    s+=box(w*.1,by+bd*.18,bh,w*.32,bd*.64,.14,'#1e2725')+box(w*.48,by+bd*.18,bh,w*.32,bd*.64,.14,'#1e2725');
    s+=poly([[w*.12,by+bd*.22,bh+.14],[w*.4,by+bd*.22,bh+.14],[w*.4,by+bd*.5,bh+.14],[w*.12,by+bd*.5,bh+.14]],col);
    s+=`<g transform="${mTop(w*.86,by,bh)}" fill="#e0a457">`;for(let i=0;i<6;i++)s+=`<rect x="1" y="${(3+i*(bd*U-6)/6).toFixed(1)}" width="${(w*.12*U).toFixed(1)}" height="${((bd*U-6)/6*.6).toFixed(1)}"/>`;
    return s+'</g>';}
  /* a boundary is a metal shielding can, perforated, not a brick wall */
  case 'wall':{let s=shadowBox(0,0,w,d)+box(0,0,0,w,d,h,col);const hole=`fill="${shade(col,-.55)}"`;
    const perf=(len,m)=>{let t=`<g transform="${m}" ${hole}>`;for(let y=7;y<h*U-4;y+=8)for(let x=(Math.round(y/8)%2?9:5);x<len-3;x+=8)t+=`<circle cx="${x}" cy="${y}" r="1.6"/>`;return t+'</g>'};
    return s+perf(w*U,mLeft(0,d,h))+perf(d*U,mRight(w,0,h))+`<polyline points="${[[0,d,h],[w,d,h],[w,0,h]].map(p=>pp(p[0],p[1],p[2])).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1.2"/>`;}""")
# boxes get component details: a module has an inset marking and legs, the kernel slab carries a die and solder balls
rep("if(kind==='machine')s+=machineDeco(g,col);","if(kind==='machine')s+=machineDeco(g,col);else if(kind==='cube')s+=compDeco(g,col);else if(kind==='plat')s+=dieDeco(g,col);")
rep("function machineDeco(g,col){","""function compDeco(g,col){
  const w=g.w,d=g.d,h=g.h;let s=`<g transform="${mTop(0,0,h)}"><rect x="${(w*U*.16).toFixed(1)}" y="${(d*U*.16).toFixed(1)}" width="${(w*U*.68).toFixed(1)}" height="${(d*U*.68).toFixed(1)}" fill="${shade(col,-.22)}" stroke="#fff" stroke-opacity=".25"/><circle cx="${(w*U*.26).toFixed(1)}" cy="${(d*U*.26).toFixed(1)}" r="2.2" fill="#fff" fill-opacity=".55"/></g>`;
  const n=Math.max(2,Math.floor(w/.32));s+=`<g transform="${mLeft(0,d,h)}" fill="#c4ccc8">`;for(let i=0;i<n;i++)s+=`<rect x="${((i+.5)*w*U/n-2).toFixed(1)}" y="${(h*U-5).toFixed(1)}" width="4" height="5"/>`;
  s+='</g>';const m=Math.max(2,Math.floor(d/.32));s+=`<g transform="${mRight(w,0,h)}" fill="#a9b3ae">`;for(let i=0;i<m;i++)s+=`<rect x="${((i+.5)*d*U/m-2).toFixed(1)}" y="${(h*U-5).toFixed(1)}" width="4" height="5"/>`;
  return s+'</g>';
}
function dieDeco(g,col){
  const w=g.w,d=g.d,h=g.h,W=w*U,D=d*U;let s=`<g transform="${mTop(0,0,h)}"><rect x="${(W*.06).toFixed(1)}" y="${(D*.18).toFixed(1)}" width="${(W*.88).toFixed(1)}" height="${(D*.64).toFixed(1)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-dasharray="3 3"/>`;
  for(let x=W*.1;x<W*.92;x+=10)s+=`<circle cx="${x.toFixed(1)}" cy="${(D*.1).toFixed(1)}" r="1.5" fill="#e0a457" fill-opacity=".8"/><circle cx="${x.toFixed(1)}" cy="${(D*.9).toFixed(1)}" r="1.5" fill="#e0a457" fill-opacity=".8"/>`;
  return s+'</g>';
}
function machineDeco(g,col){""")


# ================= MOTEUR (commun) : le cours détaillé sous la scène =================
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
/* cross-references: lessons {@id}, chapters, next/previous lesson, the Docked course */
/* chapitres cités dans le texte (« chapitre Nom ») : alias éventuels vers le nom exact */
const XCH={};
let CUR=null;
function rich(text){
  const toks=[];const put=h=>{toks.push(h);return '\u0001'+(toks.length-1)+'\u0002'};
  const L=id=>LS.find(l=>l.id===id);
  let t=String(text).replace(/\{@([a-z0-9-]+)\}/g,(m,id)=>{const l=L(id);return l?put(`<a class="xref" href="#${id}">${esc(l.t)}</a>`):m});
  const CHN=[...CH,...Object.keys(XCH)].sort((x,y)=>y.length-x.length).map(x=>x.replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&'));
  if(CHN.length)t=t.replace(new RegExp('(chapitres? )('+CHN.join('|')+')','g'),(m,a,b)=>{const c=CH.indexOf(XCH[b]||b);const l=LS.find(x=>x.ch===c);return l?a+put(`<a class="xref" href="#${l.id}">${esc(b)}</a>`):m});
  if(CUR){const i=LS.indexOf(CUR);
    t=t.replace(/la leçon suivante/g,m=>LS[i+1]?put(`<a class="xref" href="#${LS[i+1].id}">${m}</a>`):m).replace(/la leçon précédente/g,m=>LS[i-1]?put(`<a class="xref" href="#${LS[i-1].id}">${m}</a>`):m)}
  const DK=/\.github\.io$|^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'../docked/':'https://claude.ai/artifact/H889NKhREsKbeQ9amk3oRU';
  t=t.replace(/(le )?cours Docked/g,m=>put(`<a class="xref ext" href="${DK}" target="_blank" rel="noopener">${esc(m)}</a>`));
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


# ================= one place for depth: the step card stays short, the detailed course goes deep =================
rep("""<span><kbd>D</kbd> détail</span>""","")
rep("""        <div class="lvl" role="group" aria-label="Niveau de détail"><span>Niveau de détail</span><div><button data-l="0">Essentiel</button><button data-l="1">Détaillé</button><button data-l="2">Expert</button></div></div>
""","")
rep("document.querySelector('.lvl').onclick=","false&&(")
rx(r"false&&\(e=>\{const b=e\.target\.closest\('button'\);if\(!b\)return;level=\+b\.dataset\.l;[^\n]*ui\(\)\};", "")
rep("  else if(e.key==='d'||e.key==='D'){level=(level+1)%3;try{localStorage.setItem('"+ID+"-level',String(level))}catch(err){}ui()}\n","")
rep("  [...document.querySelectorAll('.lvl button')].forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.l===level)));\n","")
rx(r"  \$\('stepMore'\)\.innerHTML=\(level>=1&&st\.more[^\n]*\n", "  $('stepMore').innerHTML='';\n")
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
rep('requestAnimationFrame(loop);', "requestAnimationFrame(loop);\ndocument.fonts&&document.fonts.ready.then(()=>{try{render(si,true)}catch(e){}});")

# ===== THÈME — à remplacer : notes de design (voix, idée, image, couleur, police, mise en page) =====
# design notes at the top of the stylesheet
rx(r'/\* VOICE.*?\*/',
   '''/* VOICE plain, patient explanations of what the machine does, for people who have never looked inside
   IDEA the course is laid out on a circuit board: every lesson is a board you watch come alive
   PICTURE one isometric scene per lesson on solder-mask green with copper traces, signals pulsing along links
   COLOUR solder mask green stage, copper accent, cool green-grey interface in both themes
   TYPE Martian Mono for titles and code + Atkinson Hyperlegible Next for reading
   LAYOUT course drawer | board with stepper | step card, code and goals; stacks on phones */''', flags=re.S)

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

# ---------- the terminal gets its own shape, distinct from a computer screen ----------
rep("  case 'phone':{", r"""  case 'term':{const pw=w*.92,x0=(w-pw)/2,y0=d/2-.06,fh=.06,W=pw*U,H=(h-fh)*U,tb=Math.max(5,H*.15),fs=Math.max(5.5,H*.13),st=(H-tb-5)/4;
    let s=shadowBox(w/2-.45,y0-.2,.9,.52)+box(w/2-.42,y0-.18,0,.84,.48,fh,'#26323a')+box(x0,y0,fh,pw,.12,h-fh,'#16221d');
    s+=`<g transform="${mLeft(x0,y0+.12,h)}"><rect x="1" y="1" width="${(W-2).toFixed(1)}" height="${(H-2).toFixed(1)}" rx="2.5" fill="#0b1a15" stroke="${col}" stroke-width="1.2"/><rect x="1" y="1" width="${(W-2).toFixed(1)}" height="${tb.toFixed(1)}" rx="2.5" fill="${col}"/>`;
    for(let i=0;i<3;i++)s+=`<circle cx="${(5+i*4.2).toFixed(1)}" cy="${(1+tb/2).toFixed(1)}" r="1.3" fill="#fff" fill-opacity=".75"/>`;
    const row=i=>(tb+3+st*(i+.8)).toFixed(1),bar=(x,y,ww)=>`<rect x="${x.toFixed(1)}" y="${(y-fs*.55).toFixed(1)}" width="${ww.toFixed(1)}" height="${Math.max(1.6,fs*.32).toFixed(1)}" rx=".8" fill="#9fb5b1" fill-opacity=".6"/>`;
    const dollar=y=>`<text x="4" y="${y}" font-size="${fs.toFixed(1)}" font-weight="700" fill="#7ee2b8" font-family="Martian Mono,monospace">$</text>`;
    s+=dollar(row(0))+bar(4+fs*.9,+row(0),(W-12-fs)*.7)+bar(4,+row(1),(W-10)*.85)+bar(4,+row(2),(W-10)*.5);
    s+=dollar(row(3))+`<rect x="${(4+fs*.9).toFixed(1)}" y="${(+row(3)-fs*.8).toFixed(1)}" width="${(fs*.55).toFixed(1)}" height="${(fs*.9).toFixed(1)}" fill="#7ee2b8">${anim('<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;.5;.5;1" dur="1.1s" repeatCount="indefinite"/>')}</rect>`;
    return s+'</g>';}
  case 'phone':{""")

# traces reach a terminal at its foot, in front of the window, rather than across its screen
rep("const anchor=g=>P(g.x+g.w/2,g.y+g.d/2,g.z+g.h);","const anchor=g=>g.kind==='term'?P(g.x+g.w/2,g.y+g.d/2+.2,g.z+.06):P(g.x+g.w/2,g.y+g.d/2,g.z+g.h);")

# links to a precise lesson of the Docked course: {docked:lesson-id|text}
rep("  t=t.replace(/(le )?cours Docked/g,", "  t=t.replace(/\\{docked:([a-z0-9-]+)\\|([^}]+)\\}/g,(m,id,x)=>put(`<a class=\"xref ext\" href=\"${DK}#${id}\" target=\"_blank\" rel=\"noopener\">${esc(x)}</a>`));\n  t=t.replace(/(le )?cours Docked/g,")

# theme button: a plain day/night switch. The engine cycled auto -> light -> dark, so one
# click in two changed nothing on screen (auto already looked light, or dark). Now each click
# flips what is displayed; until the first click the page follows the system setting.
THEME_JS = r"""/* ---------- theme ---------- */
(()=>{
  const btn=$('themeBtn'),root=document.documentElement,mq=matchMedia('(prefers-color-scheme: dark)');
  const ICON={
    light:'<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9 1.5v2M9 14.5v2M1.5 9h2M14.5 9h2M3.7 3.7l1.4 1.4M12.9 12.9l1.4 1.4M3.7 14.3l1.4-1.4M12.9 5.1l1.4-1.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
    dark:'<svg width="17" height="17" viewBox="0 0 18 18" aria-hidden="true"><path d="M14.8 11.2A6.4 6.4 0 0 1 6.8 3.2a6.4 6.4 0 1 0 8 8Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'};
  let theme=null;try{const t=localStorage.getItem('"+ID+"-theme');if(t==='light'||t==='dark')theme=t}catch(e){}
  const shown=()=>theme||(mq.matches?'dark':'light');
  const apply=()=>{
    if(theme)root.dataset.theme=theme;else delete root.dataset.theme;
    const next=shown()==='dark'?'light':'dark';
    const label=tr(next==='dark'?'Passer en thème sombre':'Passer en thème clair');
    btn.innerHTML=ICON[next];btn.title=label;btn.setAttribute('aria-label',label);
  };
  btn.addEventListener('click',()=>{theme=shown()==='dark'?'light':'dark';try{localStorage.setItem('"+ID+"-theme',theme)}catch(e){}apply()});
  mq.addEventListener('change',()=>{if(!theme)apply()});
  apply();
})();

/* ---------- state ---------- */""".replace('"+ID+"', ID)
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

out = ROOT / 'index.html'
# ajouts communs : code en ligne, scènes (iso, graphe, séquence, anatomie, états), terminal à essayer,
# quiz et questions de rappel, bandeau d'essai, simplifications, mouvement réduit, résumé de scène (moteur/commun.py)
exec((ROOT.parent / 'moteur' / 'commun.py').read_text())
out.write_text(s)
print('built', len(s))
