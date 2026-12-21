# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A single-page web application for the Manning Family Hanukkah candle burn prediction game. Family members (Aiden, Dada, Mama) predict the order in which candles will burn out across that year's menorahs, then compare predictions against observed results.

## Architecture

**Jekyll site** deployed to GitHub Pages by `.github/workflows/jekyll.yml` on every push to `main`: https://jeremymanning.github.io/candle-predictions.io/

- `index.html`: results page, with a year picker (`?year=2025`; newest year is the default)
- `predict.html`: entry tool; exports the JSON/CSV files used as data
- `game.html` + `js/game.js`: candle prediction game
- `js/stats.js`: shared scoring and export functions
- `_data/predictions/YEAR.json`: data for each year, in the format exported by `predict.html`
- `data/predictions_YEAR.csv`: CSV copy of the same data

Each person (and `Observed`) has 9 values per menorah, in the order `[S, 1, 2, 3, 4, 5, 6, 7, 8]`. Values are burn order across all menorahs (lower = burned out earlier). The number of menorahs varies by year, so never hardcode it.

## Development

`index.html` is a Liquid template and needs a Jekyll build; it does not work when opened from disk.

## Key Functions (index.html)

| Function | Purpose |
|----------|---------|
| `spearman(x, y)` | Calculates Spearman rank correlation between two arrays |
| `exactMatches(a, b)` | Counts positions where predictions match observations |
| `standings(people, data, menorahs)` | Ranks people by average correlation, with exact matches as the tiebreaker (in `js/stats.js`) |
| `loadYear(year)` | Switches the page to a year's data and re-renders everything |
| `startBurn()` / `quickBurn()` | Animated candle burning visualization |
| `render*()` functions | Generate HTML for each tab (Data, Scores, Stats, Fun Facts) |

## Adding a Year

Add `_data/predictions/YEAR.json` and `data/predictions_YEAR.csv`. No code changes are needed.
