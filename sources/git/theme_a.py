# ===================== THÈME A : AIGUILLAGE (gare de triage) =====================
# Les commits sont des wagons, les liens de parenté des voies, les branches des signaux.
# Les compteurs de la scène deviennent un tableau des départs à palettes.
# Exécuté par build.py (exec) : rep, rx, re et s sont ceux de build.py.

# scène « graphe » : style des éléments à plat
G2D_STYLE = 'rail'
G2D_FONT = '"JetBrains Mono",ui-monospace,monospace'

# ---- logo : une voie qui bifurque, l'aiguillage en jaune signal ----
rx(r'<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">.*?</svg>',
   '<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="4" fill="var(--ink)"/>'
   '<path d="M5 25H29M5 25C13 25 15 11 22 10H29" stroke="var(--signal)" stroke-width="3.2" fill="none" stroke-linecap="round"/>'
   '<circle cx="12.5" cy="25" r="2.6" fill="var(--panel)"/></svg>', flags=re.S)

# ---- polices : Barlow Condensed (signalétique), Barlow (lecture), JetBrains Mono (code, palettes) ----
rep('<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">',
    '<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=JetBrains+Mono:wght@400;600;700&display=swap" rel="stylesheet">')
css_end = s.index('</style>')
s = s[:css_end].replace('"Space Grotesk"', '"Barlow Condensed"').replace('Inter,', '"Barlow",') + s[css_end:]
rep('''const measure=(t,px,fam)=>{cv.font=fam==='face'?'600 '+px+'px "Space Grotesk",sans-serif':(fam==='b'?'600 ':'400 ')+px+'px "JetBrains Mono",monospace';return cv.measureText(t).width};''',
    '''const measure=(t,px,fam)=>{cv.font=fam==='face'?'700 '+px+'px "Barlow Condensed",sans-serif':(fam==='b'?'600 ':'500 ')+px+'px "Barlow",sans-serif';return cv.measureText(t).width};''')
rep('h1{font:700 clamp(26px,3.2vw,38px)/1.05 "Barlow Condensed",sans-serif;letter-spacing:-.02em;',
    'h1{font:700 clamp(30px,3.6vw,44px)/1 "Barlow Condensed",sans-serif;letter-spacing:.005em;')
rep('svg text{font-family:"JetBrains Mono",ui-monospace,monospace}', 'svg text{font-family:"Barlow",sans-serif;font-weight:600}') if 'svg text{font-family:"JetBrains Mono",ui-monospace,monospace}' in s else None

# ---- couleurs : béton et ballast le jour, voies sous les lampes au sodium la nuit ----
rx(r':root\{color-scheme:light dark;[^}]*\}',
   ':root{color-scheme:light dark;--bg:light-dark(#eceeea,#0e1318);--panel:light-dark(#ffffff,#151c23);--panel2:light-dark(#f4f5f2,#11171d);'
   '--ink:light-dark(#16191c,#eef1f3);--ink2:light-dark(#555c63,#93a0ab);--line:light-dark(#d3d7d2,#2a343e);--chip:light-dark(#ffffff,#1b232b);'
   '--grid:light-dark(#b9bdb6,#232c35);--hl:light-dark(#16191c,#ffffff);--acc:light-dark(#9c5f00,#ffb020);--acc2:light-dark(#2f6b9a,#5aa6e6);'
   '--signal:#e8b200;--rail:light-dark(#4b5157,#8a949e);--sleeper:light-dark(#8a8174,#3d4650);--ballast:light-dark(#dfe2dd,#141b22);'
   '--req:#e8b200;--res:#2e9a5b;--ctl:#7a63d6;--dat:#3b8fd1;--bad:#d8392c;--codebg:light-dark(#16191c,#070a0d)}')
rep("const COL={", "const COL={slate:'#6b7178',ink:'#2b3036',orange:'#c2512b',teal:'#2a8a7a',blue:'#3576aa',violet:'#7a64c8',green:'#2e8a4f',yellow:'#9c7400',red:'#c0392b',pink:'#b8487a',gray:'#737a80',sand:'#8f7d4f'};const COL_OLD={")
for k, v in {'pb': '#b3261e', 'co': '#2f6b9a', 'me': '#2a6f5f', 'ca': '#6a54b8', 'no': '#8a5a00', 're': '#2b3036'}.items():
    rx(r'\.k-%s\{background:#[0-9a-f]{6}\}' % k, '.k-%s{background:%s}' % (k, v))
# coins nets, comme la tôle et la signalétique
css_end = s.index('</style>')
s = re.sub(r'border-radius:(\d+)px', lambda m: 'border-radius:%dpx' % min(int(m.group(1)), 4) if int(m.group(1)) < 999 else m.group(0), s[:css_end]) + s[css_end:]

# ---- la scène : du ballast, des traverses sous chaque voie ----
rx(r'\.figwrap\{margin-top:14px;[^}]*\}',
   '.figwrap{margin-top:14px;border:2px solid var(--ink);border-radius:4px;overflow:hidden;background-color:var(--ballast);'
   'background-image:radial-gradient(color-mix(in srgb,var(--ink) 16%,transparent) 1px,transparent 1.4px),radial-gradient(color-mix(in srgb,var(--panel) 22%,transparent) 1px,transparent 1.4px);'
   'background-size:9px 9px,13px 13px;background-position:0 0,4px 6px}')

# les liens de parenté sont des voies droites : traverses, deux rails
rep("const qpath=(A,B)=>{const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dist=Math.hypot(B[0]-A[0],B[1]-A[1]);return [A,[mx,my-dist*.16-10],B]};",
    "const qpath=(A,B)=>[A,[(A[0]+B[0])/2,(A[1]+B[1])/2],B];")
rep("""    lh+=`<path class="lk" d="M${A[0].toFixed(1)},${A[1].toFixed(1)} Q${Q[0].toFixed(1)},${Q[1].toFixed(1)} ${B[0].toFixed(1)},${B[1].toFixed(1)}" stroke-width="${(1.6*k).toFixed(2)}"/>`;""",
    """    {const dd=`M${A[0].toFixed(1)},${A[1].toFixed(1)} L${B[0].toFixed(1)},${B[1].toFixed(1)}`;
    railH+=`<path class="lk lk-t" d="${dd}" stroke-width="${(15*k).toFixed(2)}"/><path class="lk lk-r" d="${dd}" stroke-width="${(8*k).toFixed(2)}"/><path class="lk lk-i" d="${dd}" stroke-width="${(4.2*k).toFixed(2)}"/>`;}""")
# les rails passent sous les wagons : un calque à part, dessiné avant les éléments
rep('<g id="gNodes"></g>', '<g id="gRails"></g><g id="gNodes"></g>')
rep("  gL.innerHTML=lh;gF.innerHTML=fh;", "  gL.innerHTML=lh;gF.innerHTML=fh;$('gRails').innerHTML=railH;railH='';")
rep("const NS='http://www.w3.org/2000/svg';", "const NS='http://www.w3.org/2000/svg';let railH='';")

# ---- les éléments ----
rep("function shapeBody(kind,v,g,col){\n  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;\n  switch(kind){",
"""function shapeBody(kind,v,g,col){
  const w=g.w,d=g.d,h=g.h,cx=w/2,cy=d/2,r=Math.min(w,d)/2*.92;
  switch(kind){
  /* un commit est un wagon : châssis sombre, caisse à la couleur de la branche, roues, plaque d'immatriculation */
  case 'commit':{const ch=.16;let s=shadowBox(0,0,w,d)+box(0,.08,0,w,d-.16,ch,'#22272c',false)+box(.05,.1,ch,w-.1,d-.2,h-ch,col);
    for(const x of [.24,w-.24]){const q=P(x,d-.08,.02);s+=`<ellipse cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" rx="${(5.2*k).toFixed(1)}" ry="${(5.2*k).toFixed(1)}" fill="#14171a" stroke="#6b737a" stroke-width="${(1.2*k).toFixed(1)}"/>`}
    const a=P(.22,d-.1,h*.78),b=P(w-.22,d-.1,h*.78),c=P(w-.22,d-.1,h*.46),e=P(.22,d-.1,h*.46);
    s+=`<polygon points="${[a,b,c,e].map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ')}" fill="#1b1f23" opacity=".9"/>`;
    return s;}
  /* une branche est un signal : mât, cible noire, feu à la couleur de la branche */
  case 'ref':{const mx=cx-.07,my=cy-.07;let s=shadowEll(cx,cy,.22)+box(cx-.24,cy-.24,0,.48,.48,.08,'#5b6168',false)+box(mx,my,.08,.14,.14,h*.62,'#6b737a',false)+box(cx-.2,cy-.12,h*.62,.4,.24,h*.42,'#1b1f23',false);
    const q=P(cx-.2,cy+.12,h*.86),q2=P(cx-.2,cy+.12,h*.7);
    s+=`<circle cx="${(q[0]+6*k).toFixed(1)}" cy="${(q[1]-2*k).toFixed(1)}" r="${(4.6*k).toFixed(1)}" fill="${col}" class="led"/><circle cx="${(q2[0]+6*k).toFixed(1)}" cy="${(q2[1]-2*k).toFixed(1)}" r="${(4*k).toFixed(1)}" fill="#3a4148"/>`;
    return s;}""")
# une zone de Git est un quai : dalle de béton bordée d'une bande jaune
rep("if(kind==='machine')s+=machineDeco(g,col);", "if(kind==='machine')s+=machineDeco(g,col);else if(kind==='plat')s+=quai(g);")
rep("function body(g,f,mid){", """function quai(g){const w=g.w,d=g.d,h=g.h,e=.12;
  return poly([[0,d-e,h],[w,d-e,h],[w,d,h],[0,d,h]],'var(--signal)')+poly([[w-e,0,h],[w,0,h],[w,d,h],[w-e,d,h]],'var(--signal)');}
function body(g,f,mid){""")

# ---- les compteurs : un tableau des départs à palettes ----
rep("""  $('stats').innerHTML=(R.stats||[]).map(s=>`<div class="stat"><small>${esc(s[0])}</small><b>${esc(s[1])}</b></div>`).join('');""",
    """  $('stats').innerHTML=(R.stats||[]).length?`<div class="board"><span class="bt">${esc(tr('Départs'))}</span>${R.stats.map(s=>`<div class="stat"><small>${esc(s[0])}</small><b>${[...String(s[1])].map((c,j)=>`<i style="animation-delay:${j*45}ms">${c===' '?'&nbsp;':esc(c)}</i>`).join('')}</b></div>`).join('')}</div>`:'';""")
rep('const UI_EN={', 'const UI_EN={"Départs": "Departures", ')
rep('.langsel{position:relative}', """.board{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;padding:8px 12px;background:#14181c;border:1px solid #000;border-radius:3px;box-shadow:0 2px 0 rgba(0,0,0,.25)}
.board .bt{font:700 12px "Barlow Condensed",sans-serif;letter-spacing:.14em;color:#8b96a1;text-transform:uppercase}
.board .stat{flex-direction:row;align-items:center;gap:8px;padding:0;border:0;background:none}
.board .stat small{font:600 12.5px "Barlow Condensed",sans-serif;letter-spacing:.06em;color:#c9d1d8;text-transform:uppercase}
.board .stat b{display:flex;gap:2px}
.board .stat b i{display:inline-grid;place-items:center;min-width:15px;height:24px;padding:0 1px;background:linear-gradient(#262b31 50%,#1d2126 50%);border-radius:2px;
  font:700 14px "JetBrains Mono",monospace;font-style:normal;color:#ffb020;box-shadow:inset 0 -1px 0 #000;animation:flap .32s ease-out both}
@keyframes flap{from{transform:rotateX(90deg)}to{transform:none}}
.lk{animation:none;stroke-dasharray:none;stroke-opacity:1;stroke-linecap:butt}
.lk-t{stroke:var(--sleeper);stroke-dasharray:3 6}
.lk-r{stroke:var(--rail)}
.lk-i{stroke:var(--ballast)}
.ll{fill:#14181c;stroke:#000}.lt{fill:#ffb020;font-family:"JetBrains Mono",monospace}
.top{box-shadow:0 1px 0 var(--line);border-bottom:3px solid var(--ink)}
body,button,input{font-variant-ligatures:no-common-ligatures no-contextual}
@media(prefers-reduced-motion:reduce){.board .stat b i{animation:none}}
.langsel{position:relative}""")


def apres_moteur():
    """Le cours détaillé (partie commune) suit le thème : titres en Barlow Condensed, lecture en Barlow."""
    global s
    # les rails partent du pied des wagons
    rep("const anchor=g=>g.kind==='term'?", "const anchor=g=>g.kind==='commit'?P(g.x+g.w/2,g.y+g.d/2,g.z+.08):g.kind==='term'?")
    css_end = s.index('</style>')
    c = s[:css_end]
    c = c.replace('"Martian Mono",monospace;font-stretch:87.5%', '"Barlow Condensed",sans-serif').replace('"Martian Mono",monospace', '"Barlow Condensed",sans-serif')
    c = c.replace('"Atkinson Hyperlegible Next",sans-serif', '"Barlow",sans-serif').replace('"Atkinson Hyperlegible Next",system-ui,sans-serif', '"Barlow",system-ui,sans-serif')
    c = c.replace('/* VOICE', '''/* THÈME A — AIGUILLAGE
   IDÉE l'historique est une gare de triage : chaque commit est un wagon, chaque branche une voie avec son signal
   SCÈNE ballast et traverses ; les liens de parenté sont des rails ; les compteurs, un tableau des départs à palettes
   COULEUR béton et noir de signalisation, jaune signal ; la nuit, ambre des lampes au sodium
   POLICES Barlow Condensed (signalétique) + Barlow (lecture) + JetBrains Mono (code, palettes)
   VOICE''', 1)
    s = c + s[css_end:]
