/* Read-only sync for separately published fixture and result sheets. */
(() => {
  "use strict";
  const CACHE_KEY = "mastersfc-sheets-v2";
  const aliases = {
    date: ["date", "match_date", "fixture_date", "matchday"],
    opponent: ["opponent", "opposition", "opponent_team", "team", "opponent_name"],
    home: ["home_team", "home", "hometeam"],
    away: ["away_team", "away", "awayteam"],
    venue: ["venue", "stadium", "ground"],
    competition: ["competition", "league", "tournament"],
    time: ["time", "kick_off", "kickoff", "kick_off_time"],
    gf: ["masters_goals", "masters_fc_goals", "goals_for", "goals_scored", "gf", "home_goals"],
    ga: ["opponent_goals", "goals_against", "ga", "away_goals"],
    score: ["score", "result", "full_time_score", "full_time", "ft", "scoreline"],
    match: ["match", "fixture", "teams"],
    artwork: ["artwork", "artwork_url", "image", "image_url", "photo", "photo_url"]
  };
  const normalize = value => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  function parseCSV(raw) {
    const rows = []; let row = [], cell = "", quoted = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (quoted) {
        if (ch === '"' && raw[i + 1] === '"') { cell += '"'; i++; }
        else if (ch === '"') quoted = false;
        else cell += ch;
      } else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && raw[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(value => value.trim()));
  }
  function normalizeDate(value) {
    const s = String(value || "").trim();
    let m = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
    if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})/);
    if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    const month = s.match(/^(\d{1,2})[- ]([A-Za-z]{3,})[- ,]+(\d{4})/);
    if (month) {
      const parsed = new Date(`${month[2]} ${month[1]}, ${month[3]} 12:00:00`);
      if (!Number.isNaN(parsed.getTime())) return `${parsed.getFullYear()}-${String(parsed.getMonth()+1).padStart(2,"0")}-${String(parsed.getDate()).padStart(2,"0")}`;
    }
    return "";
  }
  function findHeader(rows) {
    for (let i = 0; i < Math.min(rows.length, 12); i++) {
      const h = rows[i].map(normalize);
      const hasDate = aliases.date.some(a => h.includes(a));
      const hasMatchInfo = aliases.opponent.some(a => h.includes(a)) || aliases.home.some(a => h.includes(a)) || aliases.match.some(a => h.includes(a));
      if (hasDate && hasMatchInfo) return i;
    }
    return -1;
  }
  function parseSheet(raw) {
    const rows = parseCSV(raw);
    const headerIndex = findHeader(rows);
    if (headerIndex < 0) throw new Error("Could not find header row with a date and opponent/team column");
    const headers = rows[headerIndex].map(normalize);
    const get = (row, type) => {
      for (const name of aliases[type]) {
        const index = headers.indexOf(name);
        if (index >= 0 && String(row[index] || "").trim()) return String(row[index]).trim();
      }
      return "";
    };
    const club = String(D.club?.name || "Masters FC").toLowerCase();
    return rows.slice(headerIndex + 1).map(row => {
      const d = normalizeDate(get(row, "date"));
      const home = get(row, "home"), away = get(row, "away");
      let opp = get(row, "opponent");
      let ha = /^a(?:way)?$/i.test(row[headers.indexOf("home_away")] || "") ? "A" : "H";
      if (home && away) {
        const homeIsClub = home.toLowerCase().includes(club), awayIsClub = away.toLowerCase().includes(club);
        if (homeIsClub) { opp = away; ha = "H"; }
        else if (awayIsClub) { opp = home; ha = "A"; }
        else if (!opp) { opp = away; ha = "H"; }
      }
      if (!opp) {
        const match = get(row, "match").match(/^(.+?)\s+(?:vs?\.?|v)\s+(.+)$/i);
        if (match) {
          if (match[1].toLowerCase().includes(club)) { opp = match[2].trim(); ha = "H"; }
          else if (match[2].toLowerCase().includes(club)) { opp = match[1].trim(); ha = "A"; }
          else opp = match[2].trim();
        }
      }
      const scoreRaw = get(row, "score");
      let gfRaw = get(row, "gf"), gaRaw = get(row, "ga");
      let gf = gfRaw === "" ? null : Number(gfRaw), ga = gaRaw === "" ? null : Number(gaRaw);
      const pair = scoreRaw.match(/(?:^|\D)(\d+)\s*[-–:]\s*(\d+)(?:\D|$)/);
      if ((gf === null || ga === null || !Number.isFinite(gf) || !Number.isFinite(ga)) && pair) {
        const a = Number(pair[1]), b = Number(pair[2]);
        [gf, ga] = ha === "H" ? [a, b] : [b, a];
      }
      if (headers.includes("home_score") && headers.includes("away_score")) {
        const hs = Number(row[headers.indexOf("home_score")]), as = Number(row[headers.indexOf("away_score")]);
        if (Number.isFinite(hs) && Number.isFinite(as)) [gf, ga] = ha === "H" ? [hs, as] : [as, hs];
      }
      return {
        d, opp, ha, gf, ga,
        v: get(row, "venue") || "TBC",
        c: get(row, "competition") || "FDH Bank Premiership",
        t: get(row, "time") || "TBC",
        artwork: get(row, "artwork")
      };
    }).filter(match => match.d && match.opp);
  }
  async function fetchSheet(url) {
    const response = await fetch(url, {cache:"no-store"});
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return parseSheet(await response.text());
  }
  function applyCached() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
      if (!cached) return;
      if (Array.isArray(cached.fixtures) && cached.fixtures.length) D.upcoming = cached.fixtures;
      if (Array.isArray(cached.results) && cached.results.length) D.results = cached.results;
    } catch (error) { console.warn("Could not read cached match data.", error); }
  }
  applyCached();
  async function sync() {
    const fetched = await Promise.allSettled([fetchSheet(D.fixtureSheetUrl), fetchSheet(D.resultSheetUrl)]);
    let changed = false;
    const fixtures = fetched[0], results = fetched[1];
    if (fixtures.status === "fulfilled" && fixtures.value.length) {
      D.upcoming = fixtures.value.filter(m => m.gf === null || m.ga === null).map(({d,opp,ha,v,t,c,artwork}) => ({d,opp,ha,v,t,c,artwork}));
      changed = true;
    } else if (fixtures.status === "rejected") console.warn("Fixture Sheet sync failed; retaining saved/cached fixtures.", fixtures.reason);
    if (results.status === "fulfilled" && results.value.length) {
      const completed = results.value.filter(m => Number.isFinite(m.gf) && Number.isFinite(m.ga)).map(({d,opp,ha,v,c,gf,ga}) => ({d,opp,ha,v,c,gf,ga}));
      if (completed.length) { D.results = completed; changed = true; }
    } else if (results.status === "rejected") console.warn("Results Sheet sync failed; retaining saved/cached results.", results.reason);
    if (!changed) return;
    const snapshot = JSON.stringify({fixtures:D.upcoming,results:D.results});
    let previous = "";
    try { previous = localStorage.getItem(CACHE_KEY) || ""; localStorage.setItem(CACHE_KEY, snapshot); }
    catch (error) { console.warn("Could not cache Google Sheets match data.", error); }
    if (previous && previous !== snapshot) window.location.reload();
    else if (!previous) window.location.reload();
    else window.dispatchEvent(new Event("hashchange"));
  }
  sync().catch(error => console.warn("Google Sheets sync failed; saved data remains visible.", error));
})();
