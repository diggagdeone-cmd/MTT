(() => {
  "use strict";
  const app = document.querySelector("#app"), nav = document.querySelector("#nav");
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const PER_PAGE = 10;
  let dbMatches = [], loaded = false, season = "", competition = "", page = 1, route = "", inRender = false;
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const allMatches = () => dbMatches.length ? dbMatches.map(row => ({ ...row, d: row.match_date, opp: row.opponent, ha: row.home_away, v: row.venue || "TBC", t: row.kick_off || "Time TBC", c: row.competition, gf: row.masters_goals, ga: row.opponent_goals })) : [...(window.D?.results || []).map(row => ({ ...row, season: "2026/27", status: "completed", match_date: row.d, opponent: row.opp, home_away: row.ha, competition: row.c || "FDH Bank Premiership", venue: row.v || "TBC", masters_goals: row.gf, opponent_goals: row.ga })), ...(window.D?.upcoming || []).map(row => ({ ...row, season: "2026/27", status: "upcoming", match_date: row.d, opponent: row.opp, home_away: row.ha, competition: row.c || "FDH Bank Premiership", venue: row.v || "TBC", kick_off: row.t }))];
  const fmtDate = value => { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); };
  const nextMatch = () => allMatches().filter(item => item.status === "upcoming" && item.match_date >= new Date().toISOString().slice(0, 10)).sort((a,b) => a.match_date.localeCompare(b.match_date))[0];
  function ensureNav() { if (!nav || nav.querySelector('a[href="#gallery"]')) return; const link = document.createElement("a"); link.href = "#gallery"; link.textContent = "Gallery"; nav.insertBefore(link, nav.querySelector('a[href="#partners"]') || null); }
  function updateHomeNextMatch() {
    if ((location.hash || "#home") !== "#home") return;
    const item = nextMatch();
    const badge = [...app.querySelectorAll(".badge")].find(el => el.textContent.trim().toLowerCase() === "next fixture" || el.textContent.trim().toLowerCase() === "next match");
    const card = badge?.closest("article");
    if (!card) return;
    card.innerHTML = item ? `<span class="badge">Next match</span><div class="match-teams"><strong>${esc(item.home_away === "H" ? "Masters FC" : item.opponent)}</strong><span>vs</span><strong>${esc(item.home_away === "H" ? item.opponent : "Masters FC")}</strong></div><p>${esc(fmtDate(item.match_date))} · ${esc(item.competition)}</p><p class="muted">${esc(item.venue || "Venue TBC")}${item.kick_off ? ` · ${esc(item.kick_off)}` : ""}</p>${item.artwork_url ? `<img class="home-next-art" src="${esc(item.artwork_url)}" alt="Matchday artwork for Masters FC vs ${esc(item.opponent)}" loading="lazy">` : ""}<a class="button dark" href="#fixtures">All fixtures &amp; results</a>` : `<span class="badge">Next match</span><p>Fixture to be confirmed.</p><a class="button dark" href="#fixtures">All fixtures &amp; results</a>`;
  }
  function render() {
    if (!app || (location.hash || "#home") !== "#fixtures" || !loaded || inRender) return;
    inRender = true;
    const matches = allMatches(), seasons = [...new Set(matches.map(item => item.season).filter(Boolean))].sort((a,b) => b.localeCompare(a));
    if (!seasons.includes(season)) season = seasons[0] || "";
    const seasonRows = matches.filter(item => !season || item.season === season), comps = [...new Set(seasonRows.map(item => item.competition).filter(Boolean))].sort();
    if (!comps.includes(competition)) competition = "";
    const filtered = seasonRows.filter(item => !competition || item.competition === competition).sort((a,b) => b.match_date.localeCompare(a.match_date));
    const total = Math.max(1, Math.ceil(filtered.length / PER_PAGE)); page = Math.min(Math.max(1, page), total);
    const rows = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE).map(item => {
      const home = item.home_away === "H", first = home ? "Masters FC" : item.opponent, second = home ? item.opponent : "Masters FC";
      const score = item.status === "completed" ? (home ? `${item.masters_goals} – ${item.opponent_goals}` : `${item.opponent_goals} – ${item.masters_goals}`) : "vs";
      return `<article class="match-row public-match-row">${item.artwork_url && item.status === "upcoming" ? `<img class="match-row-art" src="${esc(item.artwork_url)}" alt="" loading="lazy">` : ""}<div><strong>${esc(fmtDate(item.match_date))}</strong><div class="muted">${esc(item.kick_off || (item.status === "completed" ? "FT" : "Time TBC"))}</div></div><div><div class="match-teams"><strong>${esc(first)}</strong><span class="match-score">${esc(score)}</span><strong>${esc(second)}</strong></div><div class="muted">${esc(item.competition)} · ${esc(item.venue || "Venue TBC")}</div></div><span class="pill ${item.status === "completed" ? "published" : "draft"}">${item.status === "completed" ? "Result" : "Fixture"}</span></article>`;
    }).join("");
    const pager = total > 1 ? `<nav class="public-pagination" aria-label="Match pages"><button class="button dark" data-match-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>Previous</button><span>Page ${page} of ${total} · ${filtered.length} matches</span><button class="button dark" data-match-page="${page + 1}" ${page >= total ? "disabled" : ""}>Next</button></nav>` : `<p class="muted">${filtered.length} matches</p>`;
    app.innerHTML = `<div class="toolbar"><div class="container"><h1>Match Centre</h1><p>Fixtures and results by season and competition.</p></div></div><section><div class="container reveal"><div class="match-filters"><label>Season <select id="public-season">${seasons.map(value => `<option value="${esc(value)}" ${value === season ? "selected" : ""}>${esc(value)}</option>`).join("")}</select></label><label>Competition <select id="public-competition"><option value="">All competitions</option>${comps.map(value => `<option value="${esc(value)}" ${value === competition ? "selected" : ""}>${esc(value)}</option>`).join("")}</select></label></div><div class="match-list">${rows || '<p class="empty-state">No matches in this season and competition yet.</p>'}</div><div class="public-pagination-wrap">${pager}</div></div></section>`;
    app.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
    inRender = false;
  }
  async function load() {
    if (client) {
      const { data, error } = await client.from("matches").select("id,season,competition,opponent,home_away,match_date,kick_off,venue,status,masters_goals,opponent_goals,artwork_url").order("match_date", { ascending: false });
      if (error) console.warn("Supabase matches unavailable; showing bundled matches as a temporary fallback.", error); else dbMatches = data || [];
    }
    loaded = true; render(); updateHomeNextMatch();
  }
  document.addEventListener("change", event => { if (event.target.id === "public-season") { season = event.target.value; competition = ""; page = 1; render(); } else if (event.target.id === "public-competition") { competition = event.target.value; page = 1; render(); } });
  document.addEventListener("click", event => { const button = event.target.closest("[data-match-page]"); if (button && !button.disabled) { page = Number(button.dataset.matchPage); render(); window.scrollTo({ top: 0, behavior: "smooth" }); } });
  window.addEventListener("hashchange", () => { const next = (location.hash || "#home").slice(1); if (next !== route) { route = next; page = 1; } ensureNav(); setTimeout(() => { render(); updateHomeNextMatch(); }, 0); });
  new MutationObserver(() => { if ((location.hash || "#home") === "#home") updateHomeNextMatch(); }).observe(app, { childList: true });
  ensureNav(); load();
})();
