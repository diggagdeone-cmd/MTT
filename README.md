# Masters FC website

A responsive static website for Masters FC, built with plain HTML, CSS, and JavaScript. It can be hosted on GitHub Pages or another static host without a build step.

## Run locally

1. Clone or download this repository.
2. Open `index.html` in a browser, or serve the project directory with a local server:

   ```bash
   python -m http.server 8000
   ```

3. Visit `http://localhost:8000`.

## Fixtures and results

The 2026/27 fallback fixture list is in `fixtures-2026-27.js`. The Match Centre presents fixtures and results in tables, eight rows per page, with date, teams, and kick-off time or result. The public website has a read-only Google Sheets sync configured in `sheets-config.js` and `sheets-sync.js`.

To update fixture data in the sheet, use the existing date, opponent/home/away, time, and score columns. The sheet URL is public when published. Do not put private information in it.

## Edit other content

Edit `data.js` for club information, results, squad, sponsors, news, statistics, and image filenames. Keep media files in the repository root unless you update their paths in the data. Gallery images use a consistent landscape crop sized for a moderate card layout.

## Admin and season controls

This repository is a static website. It currently does not contain an admin page, persistent content-management backend, or season-end/start controls. The published Google Sheets feeds are read-only from the website. Adding secure Admin workflows for ending a season, archiving it, and then starting a new season requires a separately implemented authenticated backend and persistent storage; a client-side-only button would not safely save or protect season data.

## Security and accessibility notes

- Dynamic content is HTML-escaped before rendering; image and link addresses are restricted to HTTPS or same-origin relative URLs.
- External news links use `rel="noopener noreferrer"`.
- The site includes semantic landmarks, keyboard-visible focus, a skip link, accessible navigation and tabs, reduced-motion support, and dialog-based news details.
- Configure the hosting provider to serve HTTPS and suitable security headers such as Content-Security-Policy and X-Content-Type-Options.

## Main files

- `index.html` — document shell and script loading order
- `styles.css` and `match-centre.css` — responsive visual system and match tables
- `app.js` — rendering, navigation, interactions, and optional Sheets CSV sync
- `match-centre.js` — eight-row fixture/result table pagination
- `site-fixes.js` and `site-fixes.css` — requested page ordering, typography, and presentation adjustments
- `data.js` — editable club content
- `fixtures-2026-27.js` — 2026/27 fallback fixture list
- `fixtures-template.csv` — example match data sheet headers

## Verification

There is no build system or automated test suite. Manually check navigation, Match Centre tabs and table pagination, news dialogs, squad search, responsive layouts, and photo previews after changes.
