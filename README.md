# okidoki

Page d'accueil commune des formations interactives, publiée avec GitHub Pages :

- **PID 1** : Linux, de l'allumage au shell ;
- **Docked** : conteneurs et Kubernetes, pas à pas.

Chaque formation est un site complet en un seul fichier HTML, avec son propre design. L'accueil les présente, propose un parcours (PID 1 puis Docked) et affiche la progression enregistrée dans le navigateur.

## Contenu du dossier

```
okidoki/
├── index.html         accueil okidoki
├── pid1/index.html    formation PID 1
├── docked/index.html  formation Docked
├── .nojekyll          fichier vide : désactive la construction Jekyll, les fichiers sont publiés tels quels
├── LICENSE            Apache 2.0
└── README.md
```

Tous les liens entre les pages sont relatifs (`pid1/`, `docked/`, `../`) : le site fonctionne aussi bien à la racine d'un domaine que dans un sous-dossier.

## Publier sur GitHub Pages

1. Créer un dépôt public sur GitHub et y pousser le contenu de ce dossier, sur la branche `main`.
2. Dans le dépôt : **Settings** → **Pages**.
3. Sous « Build and deployment », choisir **Source : Deploy from a branch**.
4. Choisir la branche `main` et le dossier `/ (root)`, puis **Save**.

Adresse du site selon le nom du dépôt :

| Nom du dépôt | Adresse |
| --- | --- |
| `okidoki` | `https://aisevim.github.io/okidoki/` |
| `aisevim.github.io` | `https://aisevim.github.io/` |

Sources : [Creating a GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) (Jekyll et `.nojekyll`), [Configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) et [What is GitHub Pages?](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).

## Tester en local

Les liens relatifs vers un dossier (`pid1/`) demandent un serveur web : un double-clic sur `index.html` ne suffit pas pour naviguer entre les formations.

```sh
cd okidoki
python3 -m http.server 8000
# puis ouvrir http://localhost:8000/
```

## Mettre à jour une formation

Remplacer `pid1/index.html` ou `docked/index.html` par la nouvelle version, puis pousser. Si le nombre de leçons change, l'accueil doit aussi être régénéré : il contient le programme de chaque formation (chapitres, leçons, durées) pour afficher la progression.

## Licence

Apache 2.0, voir [LICENSE](LICENSE).
