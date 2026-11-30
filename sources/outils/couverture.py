"""Contrôle de couverture : chaque notion de la documentation officielle est expliquée par une leçon,
ou écartée avec une raison.

Le fichier sources/<id>/COUVERTURE.md se remplit AVANT d'écrire les leçons, à partir du sommaire
de la documentation officielle. Il contient une ligne « Sommaire officiel : <adresse> » et un tableau :

  | Notion | Source officielle | Leçon | Mots repérés |
  |---|---|---|---|
  | Pod | https://kubernetes.io/docs/concepts/workloads/pods/ | pods | pod, pods |
  | Nœuds Windows | https://kubernetes.io/docs/concepts/windows/ | hors sujet : formation centrée sur Linux | |

  Leçon : l'identifiant de la leçon qui explique la notion (plusieurs séparés par des virgules,
          la première est celle qui l'explique), ou « hors sujet : <raison> ».
  Mots repérés (facultatif) : mots qui désignent la notion dans le texte, séparés par des virgules ;
          par défaut, le nom de la notion. Un mot avec une majuscule (« Service ») est cherché tel quel,
          pour ne pas le confondre avec le mot courant ; un mot en minuscules, sans tenir compte de la casse.

Problèmes (bloquants) : fichier absent, sommaire officiel manquant, notion sans source ou sans leçon,
leçon inconnue, « hors sujet » sans raison.
Avertissements : notion nommée dans une leçon placée avant celle qui l'explique ; leçon rattachée
à aucune notion.
"""
import re

TETE = ['notion', 'source officielle', 'leçon']


def lire(fichier):
    """(sommaires, lignes, problèmes) ; une ligne = (numéro, notion, source, leçon, mots)."""
    if not fichier.exists():
        return [], [], ['COUVERTURE.md absent : liste les notions de la documentation officielle et la leçon qui explique chacune']
    texte = fichier.read_text()
    pb = []
    m = re.search(r'^Sommaire officiel\s*:\s*(.+)$', texte, re.M)
    sommaires = re.findall(r'https?://\S+', m.group(1)) if m else []
    if not sommaires:
        pb.append('« Sommaire officiel : <adresse> » manquant ou à remplir')
    lignes, entete = [], None
    for num, l in enumerate(texte.splitlines(), 1):
        if not l.strip().startswith('|'):
            continue
        cases = [c.strip() for c in l.strip().strip('|').split('|')]
        if entete is None:
            entete = [c.lower() for c in cases]
            if entete[:3] != TETE:
                pb.append(f'ligne {num} : en-tête attendu « | Notion | Source officielle | Leçon | Mots repérés | »')
            continue
        if set(''.join(cases)) <= set('-: '):
            continue
        cases += [''] * (4 - len(cases))
        lignes.append((num, cases[0], cases[1], cases[2], cases[3]))
    if entete is None:
        pb.append('aucun tableau de notions')
    elif not lignes:
        pb.append('le tableau ne contient aucune notion')
    return sommaires, lignes, pb


def controler(fichier, lecons):
    """lecons : liste, dans l'ordre du cours, de dicts {id, t, texte}. Renvoie (problèmes, avertissements, bilan)."""
    sommaires, lignes, pb = lire(fichier)
    av = []
    rang = {l['id']: i for i, l in enumerate(lecons)}
    couvertes, hors = set(), 0
    for num, notion, source, lecon, mots in lignes:
        ici = f'ligne {num} « {notion or "?"} »'
        if not notion:
            pb.append(f'ligne {num} : notion sans nom')
        if not re.match(r'https?://\S+$', source):
            pb.append(f'{ici} : source officielle manquante ou invalide')
        if not lecon:
            pb.append(f'{ici} : rattachée à aucune leçon (indiquer la leçon ou « hors sujet : raison »)')
            continue
        if lecon.lower().startswith('hors sujet'):
            hors += 1
            if not lecon.split(':', 1)[1:] or not lecon.split(':', 1)[1].strip():
                pb.append(f'{ici} : « hors sujet » sans raison')
            continue
        ids = [x.strip() for x in lecon.split(',') if x.strip()]
        inconnues = [x for x in ids if x not in rang]
        if inconnues:
            pb.append(f'{ici} : leçon inconnue {", ".join(inconnues)}')
            continue
        couvertes.update(ids)
        # la notion est-elle nommée avant la leçon qui l'explique ?
        premiere = rang[ids[0]]
        termes = [x.strip() for x in (mots or notion).split(',') if x.strip()]
        # un mot avec une majuscule (« Service ») est cherché tel quel ; un mot en minuscules, sans tenir compte de la casse
        motifs = [re.compile(r'(?<![\w-])' + re.escape(x) + r'(?![\w-])', 0 if x != x.lower() else re.I) for x in termes]
        avant = [l['id'] for l in lecons[:premiere] if any(m.search(l['texte']) for m in motifs)]
        if avant:
            av.append(f'« {notion} » est nommée avant sa leçon {ids[0]}, dans : {", ".join(avant[:4])}'
                      + (f' (+{len(avant) - 4})' if len(avant) > 4 else ''))
    seules = [l['id'] for l in lecons if l['id'] not in couvertes]
    if seules:
        av.append('leçons rattachées à aucune notion : ' + ', '.join(seules))
    bilan = f'{len(lignes)} notions · {len(lignes) - hors} expliquées · {hors} hors sujet · sommaire : {" ".join(sommaires) or "?"}'
    return pb, av, bilan
