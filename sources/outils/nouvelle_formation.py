"""Crée une nouvelle formation à partir du modèle et l'ajoute à l'accueil okidoki.

  python3 sources/outils/nouvelle_formation.py <id> "<Nom>" "<Accroche>" ["<Accroche en anglais>"]

  exemple : python3 sources/outils/nouvelle_formation.py reseau "Paquet" "Les réseaux, du câble au navigateur"

<id> : minuscules, chiffres et tirets (il sert de dossier du site et de clé de progression).
Le script :
  1. copie sources/modele/ dans sources/<id>/ et y écrit le nom, l'accroche et la clé de stockage ;
  2. ajoute la formation à sources/accueil/formations.json (couleurs et logo par défaut, à changer) ;
  3. construit la formation et l'accueil (outils/construire.py <id>).
Ensuite, en suivant METHODE.md : remplir sources/<id>/COUVERTURE.md à partir de la documentation
officielle, en tirer le plan, écrire les leçons, puis remplacer le thème (blocs « THÈME — à remplacer »).
"""
import json, re, shutil, sys
from navigateur import RACINE

LOGO = ('<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="5" width="30" height="30" rx="7" fill="#fff" opacity=".16"/>'
        '<path d="M13 14h14M13 20h14M13 26h9" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>')


def main(a):
    if len(a) not in (3, 4):
        sys.exit(__doc__)
    cid, nom, accroche = a[0], a[1], a[2]
    accroche_en = a[3] if len(a) == 4 else accroche
    if not re.fullmatch(r'[a-z][a-z0-9-]{1,30}', cid) or cid in ('modele', 'moteur', 'accueil', 'outils'):
        sys.exit(f'identifiant refusé : {cid} (minuscules, chiffres, tirets ; pas un nom réservé)')
    dest = RACINE / cid
    if dest.exists():
        sys.exit(f'sources/{cid} existe déjà')
    f = json.loads((RACINE / 'accueil' / 'formations.json').read_text())
    if any(x['id'] == cid for x in f['formations']):
        sys.exit(f'{cid} est déjà dans accueil/formations.json')
    for c in '\'"\\':
        if c in nom + accroche + accroche_en:
            sys.exit('le nom et l’accroche ne doivent pas contenir de guillemets droits ni de barre oblique inverse (utiliser ’ et « »)')

    shutil.copytree(RACINE / 'modele', dest)
    b = (dest / 'build.py').read_text()
    for k, v in {'__ID__': cid, '__NOM__': nom, '__ACCROCHE__': accroche, '__ACCROCHE_EN__': accroche_en,
                 '__PREMIERE__': 'lire-cette-formation'}.items():
        b = b.replace(k, v)
    (dest / 'build.py').write_text(b)
    c = (dest / 'COUVERTURE.md').read_text().replace('__NOM__', nom)
    (dest / 'COUVERTURE.md').write_text(c)

    f['formations'].append({'id': cid, 'nom': nom, 'accroche': accroche, 'theme': 'À définir', 'niveau': 'Débutant',
                            'apercu': '', 'couleur': '#5b6ee1', 'fond': '#1b2040', 'logo': LOGO})
    (RACINE / 'accueil' / 'formations.json').write_text(json.dumps(f, ensure_ascii=False, indent=1))
    print(f'créée : sources/{cid}/ et ajoutée à l’accueil')

    import construire
    construire.construire(cid)
    construire.construire_accueil()
    print(f'''
Suite :
  0. remplir sources/{cid}/COUVERTURE.md depuis le sommaire de la documentation officielle (notions → leçons) ;
  1. écrire les leçons dans sources/{cid}/content.js (exemple à remplacer) et sources/{cid}/chapters/ ;
     si la première leçon change, mettre son identifiant dans PREMIERE (sources/{cid}/build.py) ;
  2. remplacer les blocs « THÈME — à remplacer » de sources/{cid}/build.py ;
  3. changer couleur, fond, logo et thème de la formation dans sources/accueil/formations.json ;
  4. python3 sources/outils/construire.py {cid}   puis   python3 sources/outils/verifier.py {cid}''')


if __name__ == '__main__':
    main(sys.argv[1:])
