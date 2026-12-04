"""Règles pédagogiques et d'accessibilité contrôlées par verifier.py (moteur commun seulement).

- Rappel : chaque leçon a un quiz d'au moins 3 questions (les.quiz).
- Essais : une leçon qui montre des sorties de commandes déclare son essai (les.essai = {outil, date, script}),
  le fichier sources/<id>/essais/<script>.txt existe et contient la version de l'outil déclarée.
- Mouvement réduit : avec prefers-reduced-motion, aucune animation CSS ne tourne encore après le chargement.
- Contrastes (WCAG 1.4.3 et 1.4.11), en clair et en sombre : texte 4,5:1 (problème),
  couleurs des éléments de scène 3:1 sur le fond de la scène, ou sur --fond-elements si le thème le définit
  (par exemple des fiches claires posées sur un fond sombre) (avertissement).
"""
import re
from navigateur import RACINE

CONTRASTE_JS = r"""(cols)=>{
const rgb=v=>{const e=document.createElement('i');e.style.color=v;document.body.appendChild(e);const c=getComputedStyle(e).color;e.remove();
  const m=c.match(/[\d.]+/g).map(Number);return m.slice(0,3)};
const bgOf=el=>{while(el){const c=getComputedStyle(el).backgroundColor;const m=c.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>0.5))return m.slice(0,3).map(Number);el=el.parentElement}return [255,255,255]};
const L=c=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
const R=(a,b)=>{const x=L(a),y=L(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const out={texte:[],graphique:[]};
const panel=bgOf(document.querySelector('.panel')),page=bgOf(document.body),stage=bgOf(document.getElementById('fig'));
for(const [nom,v,bg,bn] of [['--ink sur la page','var(--ink)',page,'page'],['--ink sur un panneau','var(--ink)',panel,'panneau'],['--ink2 sur un panneau','var(--ink2)',panel,'panneau'],['--acc sur un panneau','var(--acc)',panel,'panneau']])
  out.texte.push([nom,+R(rgb(v),bg).toFixed(2)]);
for(const el of document.querySelectorAll('.kind')){out.texte.push(['étiquette « '+el.textContent+' »',+R(rgb(getComputedStyle(el).color),bgOf(el)).toFixed(2)])}
const fe=getComputedStyle(document.documentElement).getPropertyValue('--fond-elements').trim(),ref=fe?rgb(fe):stage;
for(const [c,v] of cols){out.graphique.push([c+' '+v,+R(rgb(v),ref).toFixed(2)])}
return out}"""


async def controler(b, page_uri, lecons, cid):
    """Renvoie (problèmes, avertissements). b : navigateur Playwright déjà lancé."""
    pb, av = [], []
    # quiz et essais
    for l in lecons:
        if l['nq'] < 3:
            pb.append(f"{l['id']} : quiz de {l['nq']} question(s), il en faut au moins 3 (pratique de récupération)")
        if l['nsh']:
            e = l['essai']
            if not e or not e.get('outil') or not e.get('date') or not e.get('script'):
                pb.append(f"{l['id']} : {l['nsh']} étape(s) avec des sorties, mais pas d'essai déclaré (essai:{{outil,date,script}})")
                continue
            f = RACINE / cid / 'essais' / (e['script'] + '.txt')
            if not f.exists():
                pb.append(f"{l['id']} : fichier d'essai absent : essais/{e['script']}.txt")
                continue
            v = re.search(r'\d+\.\d+(\.\d+)?', e['outil'])
            if not v or v.group(0) not in f.read_text():
                pb.append(f"{l['id']} : la version déclarée ({e['outil']}) n'apparaît pas dans essais/{e['script']}.txt")
    # mouvement réduit
    ctx = await b.new_context(reduced_motion='reduce', viewport={'width': 1440, 'height': 900})
    pg = await ctx.new_page()
    await pg.goto(page_uri); await pg.wait_for_timeout(900)
    n = await pg.evaluate("()=>document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||a.constructor.name)")
    if n:
        pb.append(f"mouvement réduit demandé, mais {len(n)} animation(s) tournent encore : {', '.join(map(str, n[:5]))}")
    await ctx.close()
    # contrastes, en clair et en sombre
    cols = sorted({tuple(c) for l in lecons for c in l['cols'] if c and c[0]})
    for mode in ('light', 'dark'):
        ctx = await b.new_context(color_scheme=mode, viewport={'width': 1440, 'height': 900})
        pg = await ctx.new_page()
        await pg.goto(page_uri); await pg.wait_for_timeout(700)
        r = await pg.evaluate(CONTRASTE_JS, [list(c) for c in cols])
        for nom, v in r['texte']:
            if v < 4.5:
                pb.append(f"contraste {mode} : {nom} = {v}:1 (il faut 4,5:1)")
        for nom, v in r['graphique']:
            if v < 3:
                av.append(f"contraste {mode} : couleur de scène {nom} = {v}:1 sur le fond de la scène (3:1 conseillé)")
        await ctx.close()
    return pb, av
