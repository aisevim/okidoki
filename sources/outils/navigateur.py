"""Lancement d'un navigateur sans fenêtre pour les contrôles et les captures (Playwright).

Installation, une fois :  pip3 install playwright  puis  python3 -m playwright install chromium
Variables facultatives :
  OKIDOKI_CHROME  chemin d'un Chrome ou Chromium déjà installé, à utiliser à la place de celui de Playwright
  OKIDOKI_FONTS   fichier CSS de polices locales, injecté à la place des polices Google (machine sans Internet)
"""
import os, re, pathlib, tempfile

RACINE = pathlib.Path(__file__).resolve().parents[1]   # sources/
SITE = RACINE.parent                                     # le dossier publié (okidoki/)


async def lancer(p):
    exe = os.environ.get('OKIDOKI_CHROME')
    opts = {'args': ['--no-sandbox']}
    if exe:
        opts['executable_path'] = exe
    return await p.chromium.launch(**opts)


REPERE = '/* ---------- resolve cumulative state ---------- */'
SONDE = ("window.__programme=()=>({CH,LS:LS.map(l=>({id:l.id,ch:l.ch,n:l.steps.length,min:l.min,t:l.t,"
         "texte:JSON.stringify([l.t,l.sub,l.learn,l.steps.map(s=>[s.t,s.simple,s.p,s.more,s.deep]),l.read,l.recap]),"
         "essai:l.essai||null,nq:(l.quiz||[]).length,"
         "nsh:l.steps.filter(s=>s.code&&s.code.lang==='sh'&&!/^#\\s*non testé/i.test(s.code.text||'')).length,"
         "cols:[...new Set(l.nodes.map(n=>n.c))].map(c=>[c,(typeof COL!=='undefined'&&COL[c])||c])}))});\n")


def page_locale(chemin, sonde=False):
    """Adresse file:// de la page.
    OKIDOKI_FONTS : une copie dont les polices sont locales.
    sonde=True : une copie qui expose window.__programme() (chapitres, leçons et leur texte)."""
    chemin = pathlib.Path(chemin).resolve()
    css = os.environ.get('OKIDOKI_FONTS')
    if not css and not sonde:
        return chemin.as_uri()
    h = chemin.read_text()
    if css:
        h = re.sub(r'<link href="https://fonts.googleapis.com[^>]*>', '<style>' + pathlib.Path(css).read_text() + '</style>', h)
    if sonde:
        assert h.count(REPERE) == 1, 'repère du moteur introuvable dans ' + str(chemin)
        h = h.replace(REPERE, SONDE + REPERE)
    tmp = pathlib.Path(tempfile.gettempdir()) / ('okidoki-' + chemin.parent.name + ('-sonde' if sonde else '') + '.html')
    tmp.write_text(h)
    return tmp.as_uri()
