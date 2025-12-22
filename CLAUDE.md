# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A single-page web application for the Manning Family Hanukkah candle burn prediction game. Family members (Aiden, Dada, Mama) predict the order in which candles will burn out across 5 menorahs (Bird, Glass, Homemade, Tree, Duck), then compare predictions against observed results.

## Architecture

**Static site** - No build tools, frameworks, or dependencies. Everything is in `index.html`:
- Self-contained HTML/CSS/JS
- Data embedded directly in JavaScript (`DATA` object at line 169)
- CSV in `data/predictions_2025.csv` serves as source-of-truth backup

**Key Data Structure:**
```javascript
DATA = {
  MenorahName: {
    PersonName: [S, 1, 2, 3, 4, 5, 6, 7, 8],  // 9 candle positions
    Observed: [...]  // actual burn order
  }
}
```
Values represent burn order (lower = burned out earlier). Position 0 = Shamash, positions 1-8 = regular candles.

## Development

**Local testing:** Open `index.html` directly in a browser - no server required.

**Deployment:** Likely GitHub Pages from the `main` branch (based on `.io` domain naming).

## Key Functions (index.html)

| Function | Purpose |
|----------|---------|
| `spearman(x, y)` | Calculates Spearman rank correlation between two arrays |
| `exactMatches(a, b)` | Counts positions where predictions match observations |
| `startBurn()` / `quickBurn()` | Animated candle burning visualization |
| `render*()` functions | Generate HTML for each tab (Data, Scores, Stats, Fun Facts) |

## Modifying Predictions

To update for a new year or add observations:
1. Edit the `DATA` object in `index.html` (starting ~line 169)
2. Update the corresponding `data/predictions_*.csv` file
3. Ensure arrays have exactly 9 values per menorah/person combo
