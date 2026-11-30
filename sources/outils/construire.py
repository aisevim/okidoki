"""Construit une formation (ou toutes), la publie dans le site et met à jour l'accueil okidoki.

  python3 sources/outils/construire.py docked        # une formation
  python3 sources/outils/construire.py tout          # toutes les formations de accueil/formations.json
  python3 sources/outils/construire.py accueil       # seulement l'accueil

Étapes pour une formation <id> :
  1. lance sources/<id>/build.py, qui écrit sources/<id>/index.html ;
  2. copie cette page dans le site : <id>/index.html ;
  3. lit son programme (chapitres, leçons, étapes, durées) dans la page, avec Playwright,
     et l'enregistre dans sources/accueil/programme.json ;
  4. régénère l'accueil index.html à partir de accueil/template.html, formations.json et programme.json.
"""
import json, shutil, subprocess, sys, asyncio
from navigateur import RACINE, SITE

ACC = RACINE / 'accueil'


def formations():
    return json.loads((ACC / 'formations.json').read_text())


def construire_accueil():
    f = formations()
    prog = json.loads((ACC / 'programme.json').read_text())
    t = (ACC / 'template.html').read_text()
    page = t.replace('__FORMATIONS__', json.dumps(f, ensure_ascii=False, separators=(',', ':'))) \
            .replace('__MANIFEST__', json.dumps(prog, ensure_ascii=False, separators=(',', ':')))
    (SITE / 'index.html').write_text(page)
    absents = [x['id'] for x in f['formations'] if x['id'] not in prog]
    print('accueil :', len(f['formations']) - len(absents), 'formation(s)', ('· sans programme : ' + ', '.join(absents)) if absents else '')


def construire(cid):
    src = RACINE / cid
    if not (src / 'build.py').exists():
        sys.exit(f'formation inconnue : {cid} (pas de sources/{cid}/build.py)')
    subprocess.run([sys.executable, 'build.py'], cwd=src, check=True)
    (SITE / cid).mkdir(exist_ok=True)
    shutil.copyfile(src / 'index.html', SITE / cid / 'index.html')
    from programme import lire_programme  # Playwright n'est nécessaire que pour construire une formation
    prog = json.loads((ACC / 'programme.json').read_text())
    prog[cid] = asyncio.run(lire_programme(src / 'index.html'))
    (ACC / 'programme.json').write_text(json.dumps(prog, ensure_ascii=False))
    n = sum(len(c['l']) for c in prog[cid]['chapters'])
    print(f'{cid} : {len(prog[cid]["chapters"])} chapitres, {n} leçons → {cid}/index.html')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    quoi = sys.argv[1]
    if quoi == 'tout':
        for x in formations()['formations']:
            construire(x['id'])
    elif quoi != 'accueil':
        construire(quoi)
    construire_accueil()
