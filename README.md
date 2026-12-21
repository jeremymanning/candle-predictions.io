# candle-predictions.io

Manning Family Hanukkah Candle Burn Prediction Game

## What Is This?

Each year during Hanukkah, family members predict the order in which candles will burn out across our menorahs. This site visualizes predictions vs. actual results with animations, statistics, and leaderboards.

## Project Structure

```
├── index.html          # Results page (Jekyll template)
├── predict.html        # Prediction entry tool
├── game.html           # Candle prediction game
├── _config.yml         # Jekyll configuration
├── _data/
│   └── predictions/    # One JSON file per year (2025.json, 2026.json, ...)
├── data/               # CSV copy of each year's data
└── .github/
    └── workflows/
        └── jekyll.yml  # GitHub Actions build workflow
```

## Data Format

The CSV contains predictions for each menorah and person:
- **Columns**: `menorah, person, S, 1, 2, 3, 4, 5, 6, 7, 8`
- **S** = Shamash (helper candle), **1-8** = regular candles
- **Values** = burn order (lower number = burned out earlier)
- **person** = `Aiden`, `Dada`, `Mama`, or `Observed` (actual results)

## Scoring

People are ranked by their average Spearman correlation with the observed burn order across menorahs. Exact matches break ties.

## Adding a Year

1. Enter predictions and actual results on the Make Predictions page, then export JSON and CSV.
2. Save them as `_data/predictions/YEAR.json` and `data/predictions_YEAR.csv`.
3. Push to `main`. The new year becomes the default; older years stay available from the year buttons (or `?year=2025`).

## Development

**Local development with Jekyll:**
```bash
bundle install
bundle exec jekyll serve
```

`index.html` needs the Jekyll build to fill in its data, so opening it directly from disk will not work.

## Deployment

Automatically deployed to https://jeremymanning.github.io/candle-predictions.io/ via GitHub Actions when pushing to `main`.
