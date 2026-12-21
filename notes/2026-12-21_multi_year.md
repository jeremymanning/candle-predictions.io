# 2026-12-21: multi-year results page

- Site was already on GitHub Pages (Actions workflow); index.html was hardcoded to 2025.
- Data is now one file per year: `_data/predictions/YEAR.json` (predict.html export format). Replaced `_data/predictions.yml`.
- Added 2026 (Leafy, Shiny). Results: Aiden 3, Mama 3, Dada 2 exact matches; Aiden best average rho (0.700).
- Ties are shown as co-champions. No tiebreaker is applied.
- Corrected the "random guessing expects ~5 matches" fact: the expected number is 1.
- To test: build with the `ghcr.io/actions/jekyll-build-pages` container and serve `_site` under `/candle-predictions.io/`.
