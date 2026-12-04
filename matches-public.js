(() => {
  "use strict";
  const app = document.querySelector("#app");
  const nav = document.querySelector("#nav");
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const PER_PAGE = 10;
  let databaseMatches = [];
  let loaded = false;
  let season = "";
  let competition = "";
  let page = 1;
  let route = "";
  let inRender = false;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const currentMatches = () => databaseMatches.length ? databaseMatches.map(row => ({ ...row, d: row.match_date, opp: row.opponent, ha: row.home_away, v: row.venue || "TBC", t: row.kick_off || "Time TBC", c: row.competition, gf: row.masters_goals, ga: row.opponent_goals })) : [...(window.D?.results || []).map(row => ({ ...row, season: "2026/27", status: "completed", match_date: row.d, opponent: row.opp, home_away: row.ha, competition: row.c || "FDH Bank Premiership", venue: row.v || "TBC", masters_goals: row.gf, opponent_goals: row.ga })), ...(window.D?.upcoming || []).map(row => ({ ...row, season: "2026/27", status: "upcoming", match_date: row.d, opponent: row.opp, home_away: row.ha, competition: row.c || "FDH Bank Premiership", venue: row.v || "TBC", kick_off: row.t }))];
  const formatDate = value => { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
  const nextMatch = () => currentMatches().filter(item => item.status === "upcoming" && item.match_date >= new Date().toISOString().slice(0, 10)).sort((a,b) => a.match_date.localeCompare(b.match_date))[0];
  function ensureNav() {
    if (!nav || nav.querySelector('a[href="#gallery"]')) return;
    const link = document.createElement("a"); link.href = "#gallery"; link.textContent = "Gallery";
    nav.insertBefore(link, nav.querySelector('a[href="#partners"]') || null);
  }
  function injectNextArtwork() {
    if ((location.hash || "#home") !== "#home") return;
    const item = nextMatch();
    if (!item?.artwork_url) return;
    const hero = app.querySelector(".hero");
    if (!hero || app.querySelector("[data-live-match-art]") || !hero.nextElementSibling) return;
    const section = document.createElement("section"); section.dataset.liveMatchArt = "true";
    section.innerHTML = `<div class="container live-match-art"><div><span class="badge">Next match</span><h2>${esc(item.home_away === "H" ? "Masters FC" : item.opponent)} vs ${esc(item.home_away === "H" ? item.opponent : "Masters FC")}</h2><p>${esc(formatDate(item.match_date))} · ${esc(item.competition)}</p><p>${esc(item.venue || "Venue TBC")}${item.kick_off ? ` · ${esc(item.kick_off)}` : ""}</p></div><img src="${esc(item.artwork_url)}" alt="Matchday artwork for Masters FC vs ${esc(item.opponent)}" loading="lazy"></div></section>`;
    hero.after(section);
  }
  function pageMarkup(matches) {
    const seasons = [...new Set(matches.map(item => item.season).filter(Boolean))].sort((a,b) => b.localeCompare(a));
    const selectedSeason = seasons.includes(season) ? season : (season = seasons[0] || "");
    const seasonMatches = matches.filter(item => !selectedSeason || item.season === selectedSeason);
    const competitions = [...new Set(seasonMatches.map(item => item.competition).filter(Boolean))].sort();
    if (!competitions.includes(competition)) competition = "";
    const filtered = seasonMatches.filter(item => !competition || item.competition === competition).sort((a,b) => b.match_date.localeCompare(a.match_date));
    const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE)); page = Math.min(Math.max(1, page), totalPages);
    const visible = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const selects = `<div class="match-filters"><label>Season <select id="public-season">${seasons.map(value => `<option value="${esc(value)}" ${value === selectedSeason ? "selected" : ""}>${esc(value)}</option>`).join("")}</select></label><label>Competition <select id="public-competition"><option value="">All competitions</option>${competitions.map(value => `<option value="${esc(value)}" ${value === competition ? "selected" : ""}>${esc(value)}</option>`).join("")}</select></label></div>`;
    const rows = visible.map(item => {
      const home = item.home_away === "H";
      const first = home ? "Masters FC" : item.opponent, second = home ? item.opponent : "Masters FC";
      const score = item.status === "completed" ? (home ? `${item.masters_goals} – ${item.opponent_goals}` : `${item.opponent_goals} – ${item.masters_goals}`) : "vs";
      return `<article class="match-row public-match-row">${item.artwork_url && item.status === "upcoming" ? `<img class="match-row-art" src="${esc(item.artwork_url)}" alt="" loading="lazy">` : ""}<div><strong>${esc(formatDate(item.match_date))}</strong><div class="muted">${esc(item.kick_off || (item.status === "completed" ? "FT" : "Time TBC"))}</div></div><div><div class="match-teams"><strong>${esc(first)}</strong><span class="match-score">${esc(score)}</span><strong>${esc(second)}</strong></div><div class="muted">${esc(item.competition)} · ${esc(item.venue || "Venue TBC")}</div></div><span class="pill ${item.status === "completed" ? "published" : "draft"}">${item.status === "completed" ? "Result" : "Fixture"}</span></article>`;
    }).join("");
    const controls = totalPages > 1 ? `<nav class="public-pagination" aria-label="Match pages"><button class="button dark" data-match-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>Previous</button><span>Page ${page} of ${totalPages} · ${filtered.length} matches</span><button class="button dark" data-match-page="${page + 1}" ${page >= totalPages ? "disabled" : ""}>Next</button></nav>` : `<p class="muted">${filtered.length} match${filtered.length === 1 ? "" : "es"}</p>`;
    return `<div class="toolbar"><div class="container"><h1>Match Centre</h1><p>Fixtures and results by season and competition.</p></div></div><section><div class="container reveal">${selects}<div class="match-list">${rows || '<p class="empty-state">No matches in this season and competition yet.</p>'}</div><div class="public-pagination-wrap">${controls}</div></div></section>`;
  }
  function render() {
    if (!app || (location.hash || "#home") !== "#fixtures" || !loaded || inRender) return;
    inRender = true;
    app.innerHTML = pageMarkup(currentMatches());
    app.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
    inRender = false;
  }
  async function load() {
    if (!client) { loaded = true; render(); return; }
    const { data, error } = await client.from("matches").select("id,season,competition,opponent,home_away,match_date,kick_off,venue,status,masters_goals,opponent_goals,artwork_url").order("match_date", { ascending: false });
    if (error) console.warn("Match schedule unavailable; using bundled fixtures and results.", error);
    else databaseMatches = data || [];
    loaded = true; render(); injectNextArtwork();
  }
  document.addEventListener("change", event => {
    if (event.target.id === "public-season") { season = event.target.value; competition = ""; page = 1; render(); }
    if (event.target.id === "public-competition") { competition = event.target.value; page = 1; render(); }
  });
  document.addEventListener("click", event => { const button = event.target.closest("[data-match-page]"); if (button && !button.disabled) { page = Number(button.dataset.matchPage); render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  window.addEventListener("hashchange", () => { const next = (location.hash || "#home").slice(1); if (next !== route) { route = next; page = 1; } ensureNav(); setTimeout(() => { render(); injectNextArtwork(); }, 0); });
  new MutationObserver(() => { if ((location.hash || "#home") === "#home") injectNextArtwork(); }).observe(app, { childList: true });
  ensureNav(); load();
})();
