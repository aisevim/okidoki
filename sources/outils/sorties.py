"""Compare les sorties de commandes montrées dans une formation aux essais réels.

  python3 sources/outils/sorties.py <id>

Chaque ligne de sortie d'un bloc sh(…) des leçons (content.js et chapters/*.js) doit exister,
à l'identique, dans un fichier sources/<id>/essais/*.txt. Les lignes « $ commande » et la marque
« # extrait » ne sont pas comparées. Code de sortie 1 s'il manque une ligne.
Sans dossier essais/, rien n'est comparé (formations plus anciennes).
"""
import re, sys
from navigateur import RACINE


def blocs(texte):
    for m in re.finditer(r"sh\(`(.*?)`\)", texte, re.S):
        # un gabarit JS interprète les barres obliques inverses : on compare le texte affiché
        yield re.sub(r'\\(.)', r'\1', m.group(1))
    for m in re.finditer(r"sh\('((?:[^'\\]|\\.)*)'\)", texte):
        yield m.group(1).encode().decode('unicode_escape').encode('latin-1').decode('utf-8')


def comparer(cid):
    src = RACINE / cid
    ess = src / 'essais'
    if not ess.is_dir():
        return None, []
    vues = set()
    for f in ess.glob('*.txt'):
        vues.update(l.rstrip() for l in f.read_text().splitlines())
    fichiers = [src / 'content.js'] + sorted((src / 'chapters').glob('*.js'))
    absentes, n = [], 0
    for f in fichiers:
        if not f.exists():
            continue
        for b in blocs(f.read_text()):
            for l in b.splitlines():
                if l.startswith('$ ') or l.strip() == '# extrait':
                    continue
                n += 1
                if l.rstrip() not in vues:
                    absentes.append(f'{f.name} : {l!r}')
    return n, absentes


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    n, absentes = comparer(sys.argv[1])
    if n is None:
        print('pas de dossier essais/ : rien à comparer')
        sys.exit(0)
    print(f'{n} lignes de sortie comparées · {len(absentes)} absentes des essais')
    for a in absentes[:40]:
        print('  ', a)
    sys.exit(1 if absentes else 0)
