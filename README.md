# Pierre — plateforme de comparaison de l'investissement immobilier français

Site interactif et bilingue (FR / EN) qui compare les investissements immobiliers en France à partir de **données publiques uniquement**.

**Ce que fait le site**
- Graphique interactif du marché depuis 2000 : indice Notaires-Insee, OAT 10 ans, Livret A, crédit habitat (périodes, base 100, séries à afficher).
- Compare 20 grandes villes sur une carte 3D : prix DVF, loyers ANIL et rendement brut.
- Propose un simulateur d'investissement locatif : rendement brut et net, cash-flow, TRI de l'apport, Monte Carlo sur 2 000 scénarios.
- Compare la pierre aux actions (CAC 40 GR) et au Livret A sur 2009-2025 : rendement annuel composé, volatilité, ratio de Sharpe, pire année.
- Compare l'immobilier résidentiel détenu en direct aux SIIC (équivalent français des REIT) via trois indices sectoriels équipondérés (logistique, bureaux, commerces), avec le CAC 40 GR en option.
- Présente la performance énergétique : parc par étiquette DPE, calendrier d'interdiction de louer, valeur verte.

## Structure
```
docs/        le site (publié par GitHub Pages) : index.html, style.css, app.js, data.json
models/      pierre_models.py (rendements, crédit, TRI, Monte Carlo, Sharpe) et build_data.py
data_raw/    extraits bruts des sources publiques, avec leur origine en tête de fichier
```

## Reproduire les données
```bash
pip install -r requirements.txt
python models/pierre_models.py   # tests de cohérence
python models/build_data.py      # régénère docs/data.json
```

## Mettre en ligne avec GitHub Pages
1. Créez un dépôt public sur GitHub, par exemple `pierre-immo`, et envoyez-y tout le dossier.
2. Dans **Settings → Pages**, choisissez **Deploy from a branch**, la branche `main` et le dossier `/docs`.
3. Le site est en ligne à `https://<votre-identifiant>.github.io/pierre-immo/` au bout d'une à deux minutes.

## Sources
- DVF, statistiques mensuelles (Etalab).
- Carte des loyers 2025 : « Estimations ANIL, à partir des données du Groupe SeLoger et de leboncoin ».
- Indice Notaires-Insee des prix des logements anciens (Insee, idbank 010567059).
- OAT 10 ans : OCDE, via FRED.
- Banque de France : taux des crédits à l'habitat.
- Livret A : historique des taux réglementés.
- CAC 40 GR (Euronext).
- ASPIM-IEIF : indicateurs de performance des SCPI.
- SDES / ONRE : parc de logements par étiquette DPE.
- Notaires de France : valeur verte des logements.
- Yahoo Finance : rendements annuels dérivés (cours de fin d'année ajustés des dividendes) de 7 foncières cotées, regroupées en 3 indices sectoriels (logistique, bureaux, commerces). Les séries de cours ne sont pas redistribuées.

Le détail et les liens figurent dans la section « Méthode » du site.

## Limites
- Les loyers sont des loyers d'annonce, charges comprises.
- Pour Paris, Lyon et Marseille, le loyer est une moyenne des arrondissements pondérée par le nombre d'annonces.
- Le prix est une moyenne des médianes mensuelles DVF, pondérée par le nombre de ventes, sur juillet 2025 – juin 2026.
- La volatilité de l'immobilier est sous-estimée, car l'indice est lissé.
- Les SIIC sont des cours de bourse ; l'indice résidentiel repose sur des transactions, ce qui le rend plus lisse.
- Le rendement locatif net utilisé dans la comparaison est une hypothèse, affichée sur le site.

**Contenu informatif : ceci n'est pas un conseil en investissement.**

---
*English: an interactive, bilingual platform comparing French real-estate investments (direct residential, listed SIICs, equities, savings), built from public data (DVF, ANIL, Notaires-Insee, Banque de France). Python models in `models/`, static site in `docs/`, deployable on GitHub Pages.*
