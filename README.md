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

The 2026/27 Masters FC fixture list is in `fixtures-2026-27.js`. It is loaded by `index.html` after `data.js`, and provides the fallback upcoming fixtures for the home page and Match Centre. The current dates and kick-off times were transcribed from the Flashscore screenshot supplied by the site owner; check SULOM or the club for changes before matchday.

To update the static list, edit `fixtures-2026-27.js` and keep dates in `YYYY-MM-DD` format. `ha` is `H` for home and `A` for away. The venue can be `TBC` until confirmed.

### Optional Google Sheets sync

The site includes a Google Sheets CSV synchronizer in `app.js`. To connect it:

1. Copy `fixtures-template.csv` into a Google Sheet (or create a sheet with the same column headers).
2. Use **File → Share → Publish to web**, select the sheet containing the match data, choose **Comma-separated values (.csv)**, and publish it.
3. Copy the published CSV URL.
4. In `data.js`, set `sheetUrl` to that URL, for example:

   ```js
   sheetUrl: "https://docs.google.com/spreadsheets/d/e/EXAMPLE/pub?output=csv",
   ```

5. Save and deploy the site. The browser fetches the published CSV on page load; when valid match rows are returned, they replace the static results and upcoming fixture lists.

The expected headers are `date`, `opponent`, `home_away`, `venue`, `competition`, `time`, `masters_goals`, and `opponent_goals`. Leave the two goal columns blank for upcoming fixtures. Enter both goals for a completed match. Dates may be `YYYY-MM-DD` or `DD/MM/YYYY`; use `H` or `A` in `home_away`.

**Privacy note:** Publishing a Google Sheet makes its published data publicly accessible. Do not put private information in it. The site does not currently have a connected spreadsheet URL by default; add your published CSV URL to `D.sheetUrl` to turn on live syncing. If syncing fails, the static data remains available and a warning is written to the browser console.

## Edit other content

Edit `data.js` for club information, results, squad, sponsors, news, statistics, and image filenames. Keep media files in the repository root unless you update their paths in the data. Replace the provisional contact details, venue, squad details, and unverified claims with information confirmed by the club.

Photo slots let a visitor preview an image from their own device. The preview is temporary: it is not uploaded, saved, or visible to other visitors.

## Functional limits

This is a static website, not a database-backed application. It has no admin login, persistent content management, or working contact-form backend. Google Sheets syncing is read-only from the published CSV and requires a public published URL.

## Security and accessibility notes

- Dynamic content is HTML-escaped before rendering; image and link addresses are restricted to HTTPS or same-origin relative URLs.
- External news links use `rel="noopener noreferrer"`.
- Temporary image previews are limited to image MIME types up to 5 MB and are never uploaded.
- The site includes semantic landmarks, keyboard-visible focus, a skip link, accessible navigation and tabs, reduced-motion support, and dialog-based news details.
- Configure the hosting provider to serve HTTPS and suitable security headers such as Content-Security-Policy and X-Content-Type-Options.

## Main files

- `index.html` — document shell and script loading order
- `styles.css` — responsive visual system
- `app.js` — rendering, navigation, interactions, and optional Sheets CSV sync
- `data.js` — editable club content and optional `sheetUrl`
- `fixtures-2026-27.js` — 2026/27 fallback fixture list
- `fixtures-template.csv` — headers/sample rows for Google Sheets
- `crest.js` — club crest rendering
- `stats.js` — retained, disabled stats-trial placeholder

## Verification

There is no build system or automated test suite. Manually check navigation, Match Centre tabs, fixture display, news dialogs, squad search, responsive layouts, and photo previews after changes. To test Google Sheets syncing, serve the site over HTTP, configure a published CSV URL, and check the browser console for fetch errors.
