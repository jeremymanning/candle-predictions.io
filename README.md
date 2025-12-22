# candle-predictions.io

Manning Family Hanukkah Candle Burn Prediction Game

## What Is This?

Each year during Hanukkah, family members predict the order in which candles will burn out across our 5 menorahs. This site visualizes predictions vs. actual results with animations, statistics, and leaderboards.

## Project Structure

```
├── index.html          # Main page (Jekyll template)
├── _config.yml         # Jekyll configuration
├── _data/
│   └── predictions.yml # Prediction data (generated from CSV)
├── data/
│   └── predictions_2025.csv  # Source data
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

## Menorahs

| Name | Emoji |
|------|-------|
| Bird | 🐦 |
| Glass | 🔮 |
| Homemade | 🏠 |
| Tree | 🌲 |
| Duck | 🦆 |

## Development

**Local development with Jekyll:**
```bash
bundle install
bundle exec jekyll serve
```

**Or just open index.html directly** (without CSV auto-loading).

## Deployment

Automatically deployed to GitHub Pages via GitHub Actions when pushing to `main`.
