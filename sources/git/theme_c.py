# ===================== THÈME C : REGISTRE (archives) =====================
# Les commits sont des fiches cartonnées tamponnées, rangées derrière l'intercalaire de leur branche.
# Les liens de parenté sont des renvois tracés à l'encre ; les compteurs, des coups de tampon.
# Exécuté par build.py (exec) : rep, rx, re et s sont ceux de build.py.

# scène « graphe » : style des éléments à plat
G2D_STYLE = 'fiche'
G2D_FONT = '"Courier Prime",ui-monospace,monospace'

# ---- logo : une fiche et son onglet ----
rx(r'<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">.*?</svg>',
   '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect x="3" y="9" width="28" height="21" rx="2" fill="var(--ink)"/>'
   '<rect x="6" y="4" width="11" height="7" rx="1.5" fill="var(--acc)"/><path d="M8 17h18M8 22h18M8 27h11" stroke="var(--panel)" stroke-width="1.6" opacity=".55"/>'
   '<rect x="18" y="13" width="11" height="7" rx="1" fill="none" stroke="var(--stamp)" stroke-width="1.6" transform="rotate(-9 23.5 16.5)"/></svg>', flags=re.S)

# ---- polices : Courier Prime (machine à écrire), Libre Franklin (lecture), IBM Plex Mono (code) ----
rep('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=Libre+Franklin:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap" rel="stylesheet">')
css_end = s.index('</style>')
s = s[:css_end].replace('"Space Grotesk"', '"Courier Prime"').replace('Inter,', '"Libre Franklin",').replace('"JetBrains Mono"', '"IBM Plex Mono"') + s[css_end:]
rep('''const measure=(t,px,fam)=>{cv.font=fam==='face'?'600 '+px+'px "Space Grotesk",sans-serif':(fam==='b'?'600 ':'400 ')+px+'px "JetBrains Mono",monospace';return cv.measureText(t).width};''',
    '''const measure=(t,px,fam)=>{cv.font=fam==='face'?'700 '+px+'px "Courier Prime",monospace':(fam==='b'?'600 ':'500 ')+px+'px "Libre Franklin",sans-serif';return cv.measureText(t).width};''')
rep('svg text{font-family:"IBM Plex Mono",ui-monospace,monospace}', 'svg text{font-family:"Libre Franklin",sans-serif;font-weight:600}')
rep('h1{font:700 clamp(26px,3.2vw,38px)/1.05 "Courier Prime",sans-serif;letter-spacing:-.02em;',
    'h1{font:700 clamp(28px,3.3vw,40px)/1.08 "Courier Prime",monospace;letter-spacing:-.01em;')

# ---- couleurs : armoire d'archives vert acier, fiches blanches, encre bleue et tampon rouge ----
rx(r':root\{color-scheme:light dark;[^}]*\}',
   ':root{color-scheme:light dark;--bg:light-dark(#e9ecea,#121815);--panel:light-dark(#fbfbf8,#18201c);--panel2:light-dark(#f2f4f1,#141b18);'
   '--ink:light-dark(#141a17,#e9ede9);--ink2:light-dark(#55605a,#9aa59f);--line:light-dark(#c9d0cb,#2e3a34);--chip:light-dark(#fbfbf8,#1e2722);'
   '--grid:light-dark(#4d5d53,#222c27);--hl:light-dark(#141a17,#ffffff);--acc:light-dark(#1f45b5,#8ba6ff);--acc2:light-dark(#c4261d,#ff6f63);'
   '--stamp:light-dark(#c4261d,#ff6f63);--inkline:light-dark(#1f45b5,#8ba6ff);--cabinet:light-dark(#55665c,#1a221e);--card:#fbfbf8;--fond-elements:#fbfbf8;--manila:#e2cf96;'
   '--req:#1f45b5;--res:#2f7d4f;--ctl:#6b3fa0;--dat:#b8860b;--bad:#c4261d;--codebg:light-dark(#141a17,#0a0e0c)}')
rep("const COL={", "const COL={slate:'#6b7a71',ink:'#2b3530',orange:'#c4261d',teal:'#2f7d6d',blue:'#2346b8',violet:'#6b3fa0',green:'#2f7d4f',yellow:'#9c7400',red:'#c4261d',pink:'#a8457a',gray:'#6f776f',sand:'#8f7d4f'};const COL_OLD={")
for k, v in {'pb': '#c4261d', 'co': '#2346b8', 'me': '#2f6b5a', 'ca': '#6b3fa0', 'no': '#8a6a10', 're': '#2b3530'}.items():
    rx(r'\.k-%s\{background:#[0-9a-f]{6}\}' % k, '.k-%s{background:%s}' % (k, v))
css_end = s.index('</style>')
s = re.sub(r'border-radius:(\d+)px', lambda m: 'border-radius:%dpx' % min(int(m.group(1)), 3) if int(m.group(1)) < 999 else m.group(0), s[:css_end]) + s[css_end:]

# ---- la scène : le fond d'un tiroir en tôle vert acier ----
rx(r'\.figwrap\{margin-top:14px;[^}]*\}',
   '.figwrap{margin-top:14px;border:1px solid var(--line);border-radius:3px;overflow:hidden;background-color:var(--cabinet);'
   'background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.035) 0 1px,transparent 1px 7px),linear-gradient(rgba(0,0,0,.12),transparent 40%);'
   'box-shadow:inset 0 0 0 6px rgba(0,0,0,.14)}')

# les liens de parenté sont des renvois tracés à l'encre, en droite ligne
rep("const qpath=(A,B)=>{const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dist=Math.hypot(B[0]-A[0],B[1]-A[1]);return [A,[mx,my-dist*.16-10],B]};",
    "const qpath=(A,B)=>[A,[(A[0]+B[0])/2,(A[1]+B[1])/2],B];")

# ---- les éléments ----
rep("function shapeBody(kind,v,g,col){\n  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;\n  switch(kind){",
"""function shapeBody(kind,v,g,col){
  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;
  switch(kind){
  /* un commit est une fiche posée à plat : filet rouge, lignes bleues, onglet à la couleur de la branche, tampon */
  case 'commit':{const t=.07,W=w*U,D=d*U;let s=shadowBox(0,0,w,d)+box(.08,0,t,.5,.06,.2,col,false)+box(0,0,0,w,d,t,'#fbfbf8',false);
    let f=`<line x1="0" y1="${(D*.26).toFixed(1)}" x2="${W.toFixed(1)}" y2="${(D*.26).toFixed(1)}" stroke="#c4261d" stroke-width="1.2"/>`;
    for(let i=1;i<4;i++)f+=`<line x1="${(W*.05).toFixed(1)}" y1="${(D*(.26+i*.18)).toFixed(1)}" x2="${(W*.95).toFixed(1)}" y2="${(D*(.26+i*.18)).toFixed(1)}" stroke="#9db6d8" stroke-width=".9"/>`;
    f+=`<g transform="rotate(-8 ${(W*.72).toFixed(1)} ${(D*.55).toFixed(1)})"><rect x="${(W*.52).toFixed(1)}" y="${(D*.38).toFixed(1)}" width="${(W*.4).toFixed(1)}" height="${(D*.34).toFixed(1)}" rx="3" fill="none" stroke="${col}" stroke-width="2.2" opacity=".85"/></g>`;
    return s+`<g transform="${mTop(0,0,t)}">${f}</g>`;}
  /* une branche est un intercalaire : carton bulle debout, onglet à sa couleur */
  case 'ref':{const t=.08,hh=h*.7;let s=shadowBox(cx-.5,cy-.05,1,.1)+box(cx-.5,cy-.04,0,1,t,hh,'#e2cf96',false)+box(cx-.18,cy-.04,hh,.5,t,.26,col,false);
    return s;}""")
# une zone de Git est une corbeille de classement : rebord plus sombre
rep("if(kind==='machine')s+=machineDeco(g,col);", "if(kind==='machine')s+=machineDeco(g,col);else if(kind==='plat')s+=corbeille(g,col);")
rep("function body(g,f,mid){", """function corbeille(g,col){const w=g.w,d=g.d,h=g.h,e=.14,c=shade(col,-.3);
  return poly([[0,0,h],[w,0,h],[w,e,h],[0,e,h]],c)+poly([[0,0,h],[e,0,h],[e,d,h],[0,d,h]],c)+poly([[0,d-e,h],[w,d-e,h],[w,d,h],[0,d,h]],c)+poly([[w-e,0,h],[w,0,h],[w,d,h],[w-e,d,h]],c);}
function body(g,f,mid){""")

# ---- les compteurs : des coups de tampon ----
rep("""  $('stats').innerHTML=(R.stats||[]).map(s=>`<div class="stat"><small>${esc(s[0])}</small><b>${esc(s[1])}</b></div>`).join('');""",
    """  $('stats').innerHTML=(R.stats||[]).map((s,j)=>`<div class="stat" style="--r:${j%2?2:-3}deg"><small>${esc(s[0])}</small><b>${esc(s[1])}</b></div>`).join('');""")
rep('.langsel{position:relative}', """.stats .stat{background:color-mix(in srgb,var(--card) 92%,transparent);border:2.5px solid var(--stamp);border-radius:4px;color:var(--stamp);transform:rotate(var(--r));
  box-shadow:0 1px 0 rgba(0,0,0,.2);animation:stamp .35s cubic-bezier(.2,1.6,.4,1) both}
.stats .stat small{font:700 11px "Courier Prime",monospace;letter-spacing:.08em;text-transform:uppercase;color:#c4261d}
.stats .stat b{font:700 15px "Courier Prime",monospace;color:#c4261d}
@keyframes stamp{from{transform:rotate(var(--r)) scale(1.5);opacity:0}to{transform:rotate(var(--r)) scale(1);opacity:1}}
@media(prefers-reduced-motion:reduce){.stats .stat{animation:none}}
.lk{animation:none;stroke:var(--inkline);stroke-opacity:.9;stroke-dasharray:7 5;stroke-linecap:round}
.ll{fill:var(--card);stroke:var(--inkline)}.lt{fill:#1f45b5;font-family:"Courier Prime",monospace;font-weight:700}
.chipr{fill:var(--card)}.tb{fill:#141a17}.ts{fill:#55605a}
.top{border-bottom:4px double var(--ink)}
.langsel{position:relative}""")


def apres_moteur():
    """Le cours détaillé (partie commune) suit le thème : titres en Courier Prime, lecture en Libre Franklin."""
    global s
    rep("const anchor=g=>g.kind==='term'?", "const anchor=g=>g.kind==='commit'?P(g.x+g.w/2,g.y+g.d/2,g.z+.07):g.kind==='term'?")
    css_end = s.index('</style>')
    c = s[:css_end]
    c = c.replace('"Martian Mono",monospace;font-stretch:87.5%', '"Courier Prime",monospace').replace('"Martian Mono",monospace', '"Courier Prime",monospace')
    c = c.replace('"Atkinson Hyperlegible Next",sans-serif', '"Libre Franklin",sans-serif').replace('"Atkinson Hyperlegible Next",system-ui,sans-serif', '"Libre Franklin",system-ui,sans-serif')
    c = c.replace('/* VOICE', '''/* THÈME C — REGISTRE
   IDÉE l'historique est un registre d'archives : chaque commit est une fiche tamponnée, rangée derrière l'intercalaire de sa branche
   SCÈNE le fond d'un tiroir vert acier ; les liens de parenté sont des renvois à l'encre ; les compteurs, des coups de tampon
   COULEUR vert acier, fiches blanches, encre bleue, tampon rouge, carton bulle pour les intercalaires
   POLICES Courier Prime (titres, étiquettes) + Libre Franklin (lecture) + IBM Plex Mono (code)
   VOICE''', 1)
    s = c + s[css_end:]
