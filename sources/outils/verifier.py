"""Contrôle automatique d'une formation construite.

  python3 sources/outils/verifier.py docked

Pour chaque leçon : une section de cours par étape, un cas ou des idées reçues, des sources, un récap,
le lien « Lire le cours détaillé » à chaque étape, une fiche de glossaire pour chaque élément du schéma.
La page est aussi ouverte en anglais pour repérer les erreurs JavaScript.
Sorties : si sources/<id>/essais/ existe, chaque sortie montrée doit venir d'un essai (voir sorties.py).
Couverture (sources/<id>/COUVERTURE.md, voir couverture.py) : chaque notion de la documentation
officielle est rattachée à une leçon existante ou écartée avec une raison.
Règles du moteur commun (voir regles.py) : quiz, essais déclarés et versionnés, mouvement réduit, contrastes.
Code de sortie 1 s'il y a un problème.
"""
import asyncio, sys, pathlib
from playwright.async_api import async_playwright
from navigateur import lancer, page_locale, RACINE
from programme import lire_lecons
import couverture
import sorties
import regles


async def verifier(cid):
    page = RACINE / cid / 'index.html'
    bad, errs = [], []
    async with async_playwright() as p:
        b = await lancer(p)
        for loc in ['en-US', 'fr-FR']:
            pg = await (await b.new_context(locale=loc, viewport={'width': 1440, 'height': 900})).new_page()
            pg.on('pageerror', lambda e: errs.append(loc + ' ' + str(e)))
            pg.on('console', lambda m: errs.append(loc + ' ' + m.text) if m.type == 'error' else None)
            await pg.goto(page_locale(page)); await pg.wait_for_timeout(800)
        print(await pg.evaluate("()=>[document.getElementById('courseCount').textContent,[...document.querySelectorAll('.chh span')].map(s=>s.textContent).join(' | ')]"))
        ids = await pg.evaluate("()=>[...document.querySelectorAll('.lbtn')].map(b=>b.dataset.j)")
        for j in ids:
            await pg.evaluate(f"()=>document.querySelector('.lbtn[data-j=\"{j}\"]').click()"); await pg.wait_for_timeout(120)
            n = await pg.evaluate("()=>document.querySelectorAll('.dot').length")
            r = await pg.evaluate("()=>[document.getElementById('title').textContent,document.querySelectorAll('.rsec:not(.rfree)').length,document.querySelectorAll('.rfree').length,document.querySelectorAll('#refs li').length,document.querySelectorAll('.rsum li').length]")
            if r[1] != n or r[2] < 1 or r[3] < 1 or r[4] < 3:
                bad.append(('structure', r[0], {'étapes': n, 'sections': r[1], 'cas+idées reçues': r[2], 'sources': r[3], 'récap': r[4]}))
            for st in range(n):
                if st:
                    await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(40)
                if not await pg.evaluate("()=>!!document.querySelector('.readmore')"):
                    bad.append(('lien vers le cours', r[0], st + 1))
                nodes = await pg.evaluate("()=>[...document.querySelectorAll('#scene .n')].filter(n=>n.style.opacity!=='0').map(n=>n.dataset.id)")
                for nid in nodes:
                    await pg.evaluate(f"()=>document.querySelector('#scene .n[data-id=\"{nid}\"]').dispatchEvent(new MouseEvent('click',{{bubbles:true}}))")
                    t = await pg.evaluate("()=>document.getElementById('ficheBody').innerText")
                    if 'Pas encore de fiche' in t:
                        bad.append(('fiche de glossaire manquante', r[0], nid))
                await pg.keyboard.press('Escape')
        commun = await pg.evaluate("()=>!!document.getElementById('calmeBtn')")
        pbr, avr = [], []
        if commun:
            pbr, avr = await regles.controler(b, page_locale(page), (await lire_lecons(page))['LS'], cid)
        await b.close()
    print('leçons', len(ids), '· problèmes', len(bad))
    for x in bad[:30]:
        print(' ', x)
    print('erreurs JavaScript', errs[:5] or 'aucune')

    lecons = (await lire_lecons(page))['LS']
    pbc, avc, bilan = couverture.controler(RACINE / cid / 'COUVERTURE.md', lecons)
    print('couverture :', bilan, '· problèmes', len(pbc), '· avertissements', len(avc))
    for x in pbc[:30]:
        print('  problème :', x)
    for x in avc[:30]:
        print('  avertissement :', x)
    n, absentes = sorties.comparer(cid)
    if n is not None:
        print(f'sorties : {n} lignes comparées aux essais · {len(absentes)} absentes')
        for x in absentes[:20]:
            print('  problème :', x)
    if commun:
        print(f'règles (quiz, essais, mouvement réduit, contrastes) : problèmes {len(pbr)} · avertissements {len(avr)}')
        for x in pbr[:30]:
            print('  problème :', x)
        for x in avr[:30]:
            print('  avertissement :', x)
    return not bad and not errs and not pbc and not absentes and not pbr


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    sys.exit(0 if asyncio.run(verifier(sys.argv[1])) else 1)
