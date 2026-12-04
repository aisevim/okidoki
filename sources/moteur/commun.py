"""Ajouts communs au moteur, exécutés par le build.py de chaque formation (après le thème).

Contient : code en ligne dans le texte, scènes interchangeables (moteur/scenes/*.js, contrat dans SCENES.md),
terminal à essayer (moteur/modules/terminal.js), et les fonctions pédagogiques et d'accessibilité communes.
Les variables rep, rx, re, s, ROOT viennent du build.py appelant ; G2D_STYLE et G2D_FONT du thème (valeurs par défaut sinon).
"""
G2D_STYLE = globals().get('G2D_STYLE', 'rail')
G2D_FONT = globals().get('G2D_FONT', '"JetBrains Mono",ui-monospace,monospace')
STORE_ID = globals().get('ID', 'okidoki')
# `commande` dans un texte : affichée comme du code
rep("let t=String(text).replace(/\\{@([a-z0-9-]+)\\}/g,", "let t=String(text).replace(/`([^`]+)`/g,(m,x)=>put('<code>'+esc(x)+'</code>')).replace(/\\{@([a-z0-9-]+)\\}/g,")
rep('</style>', 'code,pre,kbd{font-variant-ligatures:none}\n</style>')
rep("""  const seen=new Set(skip?[skip]:[]);
  return esc(text).replace(TRE,m=>{const k=AL.get(m.toLowerCase().replace(/&quot;/g,'"'));if(!k||seen.has(k))return m;seen.add(k);return `<button type="button" class="term" data-g="${k}">${m}</button>`});""",
"""  const seen=new Set(skip?[skip]:[]);
  return String(text).split('`').map((p,i)=>i%2?`<code>${esc(p)}</code>`:esc(p).replace(TRE,m=>{const k=AL.get(m.toLowerCase().replace(/&quot;/g,'"'));if(!k||seen.has(k))return m;seen.add(k);return `<button type="button" class="term" data-g="${k}">${m}</button>`})).join('');""")
if 'apres_moteur' in globals():
    apres_moteur()
# ================= SCÈNES (contrat : moteur/SCENES.md) =================
# une leçon choisit sa scène avec scene:'nom' ; sans scene, la scène isométrique d'origine
MOTEUR_DIR = ROOT.parent / 'moteur'
rep("const U=40,C=0.8660254;\nconst P=(x,y,z)=>[(x-y)*C*U,(x+y)*0.5*U-z*U];",
    "const U=40,C=0.8660254;\nconst SCENES={};let SCENE=null;const G2D_STYLE=" + repr(G2D_STYLE) + ";\n"
    "const P=(x,y,z)=>SCENE?SCENE.P(x,y,z):[(x-y)*C*U,(x+y)*0.5*U-z*U];")
rep("function body(g,f,mid){\n", "function body(g,f,mid){\n  if(SCENE)return SCENE.body(g,f);\n")
rep("function chip(g,f){\n", "function chip(g,f){\n  if(SCENE)return SCENE.chip(g,f);\n")
rep("function build(){\n",
    "function build(){\n  SCENE=SCENES[LS[cur].scene]||null;svg.dataset.scene=LS[cur].scene||'iso';\n"
    "  if(SCENE&&SCENE.linksUnder)gN.parentNode.insertBefore(gL,gN);else gN.after(gL);\n")

# le module de scène est ajouté juste après la définition de P (il a besoin de SCENES, U, COL, esc)
i = s.index("const P=(x,y,z)=>SCENE?")
j = s.index("\n", i)
s = s[:j+1] + (MOTEUR_DIR / 'scenes' / 'graphe.js').read_text() + s[j+1:]
rx(r"const anchor=g=>", lambda m: "const anchor=g=>SCENE?SCENE.anchor(g):")
# ================= TERMINAL À ESSAYER (rejoue les essais) =================
rep('<section class="panel code" id="codeCard"><div class="ch"><span id="codeLang">Terminal</span><button id="copyBtn">Copier</button></div><pre id="codePre"></pre></section>',
    '<section class="panel code" id="codeCard"><div class="ch"><span id="codeLang">Terminal</span><span class="chb"><button id="termBtn" hidden>Essayer</button><button id="copyBtn">Copier</button></span></div><pre id="codePre"></pre>'
    '<form class="tryterm" id="termForm"><span class="tp">$</span><input id="termIn" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Commande"></form><p class="thint" id="termHint" aria-live="polite"></p></section>')
rep("  else $('codeCard').style.display='none';\n  const m=les.learn.length;",
    "  else $('codeCard').style.display='none';\n  if(typeof termReset==='function')termReset();\n  const m=les.learn.length;")
rep('requestAnimationFrame(loop);', (MOTEUR_DIR / 'modules' / 'terminal.js').read_text().replace('const TERM=', 'var TERM=') + '\nrequestAnimationFrame(loop);')
rep('const UI_EN={', 'const UI_EN={"Essayer": "Try it", "Voir le code": "Show the code", "Étape terminée": "Step done", "Tape la commande de l’étape, ou Tab pour la compléter.": "Type the step’s command, or Tab to complete it.", '
    '"Toutes les commandes de l’étape sont passées. Flèche droite pour continuer.": "All the step’s commands have run. Right arrow to go on.", "Cette commande vient à l’étape {n}.": "This command comes at step {n}.", '
    '"Ce terminal rejoue les sorties d’un essai réel : il ne lance pas Git. Tape la commande proposée (Tab pour la compléter).": "This terminal replays the output of a real run: it does not run Git. Type the suggested command (Tab to complete it).", ')
rep('</style>', """.chb{display:flex;gap:6px}
.tryterm{display:none;align-items:center;gap:8px;padding:9px 14px;background:var(--codebg);border-top:1px solid rgba(255,255,255,.08)}
#codeCard.try .tryterm{display:flex}.tryterm:focus-within{box-shadow:inset 0 0 0 2px var(--acc)}
.tryterm input{flex:1;min-width:0;height:28px;background:transparent;border:0;color:#e8eef0;font:13px ui-monospace,"JetBrains Mono",monospace;outline:none}
.tryterm input::placeholder{color:rgba(232,238,240,.4)}
.tp{color:var(--acc);font-weight:700}.tc{color:rgba(232,238,240,.55)}
.thint{margin:0;padding:0 14px 10px;background:var(--codebg);color:#f2c46d;font-size:12.5px}.thint:empty,#codeCard:not(.try) .thint{display:none}
.g2z{fill:color-mix(in srgb,var(--c) 10%,color-mix(in srgb,var(--panel) 55%,transparent));stroke:color-mix(in srgb,var(--c) 60%,transparent);stroke-width:1.5}
.g2edge{fill:var(--signal,#e8b200)}.g2rim{fill:none;stroke:color-mix(in srgb,var(--c) 45%,transparent);stroke-dasharray:4 4}
.g2zt{font-size:15px;font-weight:700;fill:var(--ink)}
.g2doc{fill:var(--panel);stroke:var(--c);stroke-width:2}.g2fold{fill:none;stroke:var(--c);stroke-width:1.5}
.g2dt{font-size:13.5px;font-weight:700;fill:var(--ink)}.g2ds{font-size:12.5px;fill:var(--ink2)}
.g2st{fill:var(--panel);stroke:var(--c);stroke-width:7}
.g2h{font:700 13px """ + G2D_FONT + """;fill:var(--ink)}.g2m{font-size:11.5px;fill:var(--ink2)}
.g2card{fill:#fbfbf8;stroke:#b9bfb7}.g2card~.g2h,.g2card~.g2m{fill:#141a17}.g2rule{stroke:#c4261d;stroke-width:1}
.g2sig{fill:#14181c}.g2rt{font:700 12.5px """ + G2D_FONT + """;fill:#ffb020}
.g2tab{fill:#e2cf96;stroke:var(--c);stroke-width:2.5}.g2tab~.g2rt{fill:#141a17}
.g2hl{filter:drop-shadow(0 0 5px var(--acc)) drop-shadow(0 0 1px var(--acc))}.g2ghost{opacity:.35}
.g2bad .g2st,.g2bad .g2doc{stroke:var(--bad)}
.g2life{stroke:var(--ink2);stroke-width:1.5;stroke-dasharray:5 5}.g2act{fill:var(--panel);stroke:var(--c);stroke-width:2.5}.g2at{font-size:14px;font-weight:700;fill:var(--ink)}
.g2msg{stroke:var(--c);stroke-width:2.5}.g2ml{font-size:13px;font-weight:700;fill:var(--ink)}.g2ms{font:12px """+G2D_FONT+""";fill:var(--ink2)}
.g2tok{fill:color-mix(in srgb,var(--c) 14%,var(--panel));stroke:var(--c);stroke-width:2}.g2tt{font:700 15px """+G2D_FONT+""";fill:var(--ink)}
.g2etat{fill:var(--panel);stroke:var(--c);stroke-width:2.5}.g2et{font-size:14px;font-weight:700;fill:var(--ink)}
.g2bad .g2act,.g2bad .g2tok,.g2bad .g2etat{stroke:var(--bad)}
</style>""")

# ================= PÉDAGOGIE ET ACCESSIBILITÉ (moteur/modules/peda.js) =================
rep("const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;",
    "let reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const STORE_ID=" + repr(STORE_ID) + ";")
rep('<button class="themebtn" id="themeBtn" type="button"></button>',
    '<button class="themebtn" id="themeBtn" type="button"></button><button class="themebtn calmebtn" id="calmeBtn" type="button" aria-pressed="false" aria-label="Réduire les animations" title="Réduire les animations">'
    '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 9c2-4 4-4 6 0s4 4 6 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M3 14h12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg></button>')
rep('<div class="stats" id="stats"></div>', '<div class="stats" id="stats"></div><p class="simplb" id="simplB" hidden></p><p class="sr-only" id="sceneSum" aria-live="polite"></p>')
rep('<pre id="codePre"></pre>', '<p class="cmeta" id="codeMeta"></p><pre id="codePre"></pre>')
rep("  $('stepMore').innerHTML='';\n", "  pedaStep(les,st,R,n);\n")
rep("$('pills').innerHTML=[les.min+' min',les.lvl,tf('{n} étapes',{n})].map(t=>`<span class=\"pill\">${esc(t)}</span>`).join('');",
    "$('pills').innerHTML=[les.min+' min',les.lvl,tf('{n} étapes',{n})].map(t=>`<span class=\"pill\">${esc(t)}</span>`).join('')+(les.essai?`<span class=\"pill essai\" title=\"${esc(tf('Sorties issues d’un essai réel du {d}',{d:dateFr(les.essai.date)}))}\">${esc(tf('Testé avec {o}',{o:les.essai.outil}))}</span>`:'');")
rep("'<div class=\"rtail\"></div></div>'", "quizHtml(les.quiz,'quiz',tr('Teste-toi'))+'<div class=\"rtail\"></div></div>'")
rep("if(b.code)return `<figure class=\"rcode\"><figcaption>${esc(b.code.name||{sh:'Terminal',txt:tr('Fichier')}[b.code.lang]||'')}</figcaption>",
    "if(b.code)return `<figure class=\"rcode\"><figcaption>${esc(b.code.name||{sh:'Terminal',txt:tr('Fichier')}[b.code.lang]||'')}${essaiTxt(LS[cur],b.code)}</figcaption>")
rep('<i></i>${esc(t)}</li>', '<i></i>${plainCode(t)}</li>')
rep('requestAnimationFrame(loop);', (MOTEUR_DIR / 'modules' / 'peda.js').read_text() + '\nrequestAnimationFrame(loop);')
rep('const UI_EN={', 'const UI_EN={"Non testé : tiré de la documentation": "Not tested: taken from the documentation", "Sortie réelle · {o} · essai du {d}": "Real output · {o} · run on {d}", '
    '"Testé avec {o}": "Tested with {o}", "Sorties issues d’un essai réel du {d}": "Outputs from a real run on {d}", "Juste.": "Right.", "Pas tout à fait.": "Not quite.", '
    '"Avant de continuer": "Before you go on", "Teste-toi": "Test yourself", "Simplification": "Simplification", "Sur le schéma": "On the diagram", "en erreur": "failing", '
    '"mis en avant": "highlighted", "Étape {i} : {t}.": "Step {i}: {t}.", "Réduire les animations": "Reduce animations", "Animations réduites": "Animations reduced", ')
rep('</style>', """.qz{margin-top:14px;padding:14px 16px;border:1px solid var(--line);border-radius:10px;background:var(--panel2)}
.qz h3{margin:0 0 8px;font-size:15px}.qz ol{margin:0;padding-left:20px;display:grid;gap:12px}
.qp{margin:0 0 6px}.qc{display:flex;flex-wrap:wrap;gap:6px}
.qb{font:inherit;font-size:14px;text-align:left;padding:7px 11px;border-radius:8px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);cursor:pointer;min-height:36px}
.qb:hover:not(:disabled){border-color:var(--acc)}.qb:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.qb.ok{border-color:#2e7d4f;background:color-mix(in srgb,#2e7d4f 14%,var(--panel))}.qb.ok::before{content:'✓ '}
.qb.ko{border-color:#c0392b;background:color-mix(in srgb,#c0392b 12%,var(--panel))}.qb.ko::before{content:'✕ '}
.qe{margin:6px 0 0;font-size:14px;color:var(--ink2)}
.cmeta{margin:0;padding:6px 14px;font-size:12px;background:var(--codebg);color:#9fb0b8;border-bottom:1px solid rgba(255,255,255,.08)}.cmeta:empty{display:none}
.cm{display:inline-block}.cm.warn{color:#f2c46d}.rcode figcaption .cm{margin-left:10px;font-weight:400;opacity:.8}.rcode figcaption .cm.warn{opacity:1;color:#b7791f}
.pill.essai{border-style:dashed}
.simplb{position:absolute;right:10px;bottom:52px;z-index:3;max-width:min(360px,60%);margin:0;padding:7px 10px;font-size:12.5px;line-height:1.4;background:var(--panel);color:var(--ink);border:1px dashed var(--ink2);border-radius:6px}
.simplb b{margin-right:4px}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.calmebtn[aria-pressed=true]{color:var(--acc);box-shadow:inset 0 0 0 2px var(--acc)}
@media (prefers-reduced-motion: reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}}
html.calme *,html.calme *::before,html.calme *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
</style>""")

# ================= UNE ANIMATION PAR ÉTAPE, PAS DE BOUCLE =================
# Les flux de la scène passent une fois quand l'étape s'affiche ; « Rejouer » (R) les relance.
# Les effets décoratifs qui tournaient sans fin (voyant qui clignote, halo qui pulse, pointillés qui défilent)
# s'arrêtent après l'entrée de l'étape : seul ce qui change bouge.
rep("const cyc=fo.n*seg+900,t0=(clock%cyc)-fo.slot*seg;", "const cyc=fo.n*seg+900,t0=Math.min(clock,cyc)-fo.slot*seg;")
rep("const n=hops.length,cyc=n*seg+900,t=clock%cyc,", "const n=hops.length,cyc=n*seg+900,t=Math.min(clock,cyc-1),")
rep('</style>', """.led{animation:none}
.lk,.fl{animation-iteration-count:2,1}
.hlo{animation-iteration-count:2}
</style>""")

