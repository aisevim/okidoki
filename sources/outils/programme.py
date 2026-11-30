"""Lit le programme d'une formation construite : chapitres, et pour chaque leçon [id, étapes, minutes, titre]."""
from playwright.async_api import async_playwright
from navigateur import lancer, page_locale


async def lire_lecons(page):
    """Chapitres et leçons (dans l'ordre du cours), avec le texte de chaque leçon."""
    async with async_playwright() as p:
        b = await lancer(p)
        pg = await (await b.new_context(locale='fr-FR')).new_page()
        await pg.goto(page_locale(page, sonde=True)); await pg.wait_for_timeout(1200)
        r = await pg.evaluate('window.__programme()')
        await b.close()
    return r


async def lire_programme(page):
    r = await lire_lecons(page)
    return {'chapters': [{'t': t, 'l': [[l['id'], l['n'], l['min'], l['t']] for l in r['LS'] if l['ch'] == i]} for i, t in enumerate(r['CH'])]}
