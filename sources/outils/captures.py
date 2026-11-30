"""Captures d'écran d'une formation, pour relire le rendu.

  python3 sources/outils/captures.py docked                  # la première leçon de chaque chapitre
  python3 sources/outils/captures.py docked noeuds pods      # des leçons précises

Pour chaque leçon : la scène à chaque étape (thème clair), la dernière étape en thème sombre et sur mobile.
Les images vont dans sources/<id>/captures/ (dossier ignoré par git).
"""
import asyncio, sys, json
from playwright.async_api import async_playwright
from navigateur import lancer, page_locale, RACINE


async def capturer(cid, lecons):
    page = RACINE / cid / 'index.html'
    out = RACINE / cid / 'captures'; out.mkdir(exist_ok=True)
    errs = []
    async with async_playwright() as p:
        b = await lancer(p)
        for cs, vw in [('light', 1440), ('dark', 1440), ('light', 390)]:
            pg = await (await b.new_context(locale='fr-FR', viewport={'width': vw, 'height': 900}, color_scheme=cs)).new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(page_locale(page)); await pg.wait_for_timeout(800)
            if not lecons:   # la première leçon de chaque chapitre, d'après le programme de l'accueil
                prog = json.loads((RACINE / 'accueil' / 'programme.json').read_text()).get(cid, {'chapters': []})
                lecons = [c['l'][0][0] for c in prog['chapters'] if c['l']]
            for les in lecons:
                await pg.goto(page_locale(page) + '#' + les); await pg.wait_for_timeout(900)
                n = await pg.evaluate("()=>document.querySelectorAll('.dot').length")
                for st in range(n):
                    if st:
                        await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(60)
                    if cs == 'light' and vw > 400:
                        await pg.wait_for_timeout(1800); await pg.screenshot(path=str(out / f'{les}-{st + 1}.png'))
                if cs == 'dark' or vw < 400:
                    await pg.wait_for_timeout(1800); await pg.screenshot(path=str(out / f'{les}-{cs if vw > 400 else "mobile"}.png'), full_page=vw < 400)
        await b.close()
    print('captures dans', out)
    print('erreurs JavaScript', errs[:5] or 'aucune')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    asyncio.run(capturer(sys.argv[1], sys.argv[2:]))
