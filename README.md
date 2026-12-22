# Zakat calculator

A mobile web calculator for shares, funds, REITs, sukuk, cash, gold and debts. Plain HTML, CSS and JavaScript with no build step.

## Run it

Serve the folder with any static server, for example `npx serve .`, or open `index.html`.

## Deploy

On Netlify, import this repository, leave the build command empty and set the publish directory to `.`.

## Files

| File | What it does |
|---|---|
| `engine.js` | The zakat rules and Hijri dates. No screen code, so the app can reuse it |
| `data.js` | Sample portfolio, metal prices, exchange rates and default settings |
| `app.js`, `app.css` | Screens and styling |
| `statement.js` | PDF statement and calendar reminder |
| `jspdf.umd.min.js` | jsPDF 2.5.1, MIT licence |
| `brand/`, `mascot/` | Images, icon and the Archivo font (SIL Open Font License) |

## Test

`node tests/engine.test.mjs` checks three worked examples and a set of edge cases.

## Before launch

- [ ] Sharia board approves the 70% default for missing data, the deduction of company liabilities, and the gold nisab
- [ ] Replace the fixed prices in `data.js` (22 December 2026) with a live feed
- [ ] Replace the sample portfolio with real holdings and screening data
- [ ] Remove the `robots` noindex line in `index.html`
