(() => {
  "use strict";
  const $ = (selector, root = document) => document.querySelector(selector, root);
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const PAGE_SIZE = 8;
  let records = [];
  let page = 1;
  let busy = false;
  let installed = false;
  let importRows = [];
  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const status = (message, error = false) => { const el = $("#workspace-status"); if (el) { el.textContent = message; el.classList.toggle("error", error); } };
  const normalize = value => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const pageControls = () => {
    const count = Math.ceil(records.length / PAGE_SIZE);
    if (count < 2) return "";
    return `<nav class="cms-pagination" aria-label="Match list pages"><button class="button secondary small" type="button" data-match-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>Previous</button><span>Page ${page} of ${count} · ${records.length} matches</span><button class="button secondary small" type="button" data-match-page="${page + 1}" ${page >= count ? "disabled" : ""}>Next</button></nav>`;
  };
  function formMarkup() {
    return `<section id="matches-panel" class="panel content-panel" hidden><div class="section-heading"><div><p class="eyebrow">League, cup and friendly games</p><h2>Fixtures &amp; results</h2></div><button class="button" id="add-match" type="button">＋ Add match</button></div><p class="muted">Add games for any competition. The nearest upcoming game is featured on the homepage. Import a full fixture list from CSV.</p><details class="match-import"><summary>Import fixtures from CSV</summary><div class="match-import-content"><p>Choose a CSV exported from your fixture sheet. Required columns: <code>date, opponent, home_away</code>. Optional: <code>season, competition, time, venue</code>. Use <code>H</code> or <code>A</code> for home_away. Imported matches are added to Supabase; existing records are not overwritten.</p><p><button class="button secondary small" id="download-match-template" type="button">Download CSV template</button></p><label for="matches-csv">Fixture CSV file</label><input id="matches-csv" type="file" accept=".csv,text/csv"><div id="matches-import-preview" class="muted" aria-live="polite"></div><button class="button" id="import-matches" type="button" disabled>Import fixtures</button></div></details><form id="match-form" class="editor" hidden><h3 id="match-form-title">Add a match</h3><input type="hidden" name="id"><div class="form-grid"><div><label>Season</label><input name="season" maxlength="20" value="2026/27" placeholder="2026/27" required></div><div><label>Competition</label><input name="competition" maxlength="100" placeholder="FDH Bank Premiership, cup name, or Friendly" required></div></div><div class="form-grid"><div><label>Opponent</label><input name="opponent" maxlength="120" required></div><div><label>Home or away</label><select name="home_away"><option value="H">Home</option><option value="A">Away</option></select></div></div><div class="form-grid"><div><label>Date</label><input name="match_date" type="date" required></div><div><label>Kick-off time</label><input name="kick_off" type="time"></div></div><div class="form-grid"><div><label>Venue</label><input name="venue" maxlength="120" placeholder="Optional"></div><div><label>Status</label><select name="status"><option value="upcoming">Upcoming fixture</option><option value="completed">Completed result</option></select></div></div><div class="form-grid score-fields"><div><label>Masters FC goals</label><input name="masters_goals" type="number" min="0" max="99"></div><div><label>Opponent goals</label><input name="opponent_goals" type="number" min="0" max="99"></div></div><label>Next-match artwork URL <span class="optional">(optional, public HTTPS image URL)</span></label><input name="artwork_url" type="url" placeholder="https://…"><label>Or upload match artwork (max 5 MB)</label><input name="artwork_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><p id="match-artwork-preview" class="muted"></p><div class="actions"><button class="button" type="submit">Save match</button><button class="button secondary" type="button" id="cancel-match">Cancel</button></div></form><div id="matches-list" class="item-list"></div><div id="matches-pages"></div></section>`;
  }
  function parseCSV(raw) {
    const rows = []; let row = [], cell = "", quoted = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (quoted) { if (ch === '"' && raw[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === ",") { row.push(cell.trim()); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && raw[i + 1] === "\n") i++; row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = ""; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); }
    if (quoted) throw new Error("CSV has an unclosed quoted field.");
    return rows;
  }
  function toISODate(value) {
    const v = String(value || "").trim();
    let match = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) return `${match[1]}-${match[2].padStart(2,"0")}-${match[3].padStart(2,"0")}`;
    match = v.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
    if (match) return `${match[3]}-${match[2].padStart(2,"0")}-${match[1].padStart(2,"0")}`;
    return "";
  }
  function parseImport(raw) {
    const rows = parseCSV(raw);
    if (rows.length < 2) throw new Error("CSV needs a header row and at least one match.");
    const headers = rows[0].map(normalize), index = name => headers.indexOf(name);
    const dateCol = ["date","match_date","fixture_date"].find(name => index(name) >= 0);
    const oppCol = ["opponent","opposition","opponent_team"].find(name => index(name) >= 0);
    const homeAwayCol = ["home_away","homeaway","venue_type"].find(name => index(name) >= 0);
    if (!dateCol || !oppCol || !homeAwayCol) throw new Error("Required headers are date, opponent, and home_away. Download the template for the expected format.");
    const get = (cells, names) => { for (const name of names) { const i = index(name); if (i >= 0 && cells[i]?.trim()) return cells[i].trim(); } return ""; };
    const parsed = [], errors = [];
    rows.slice(1).forEach((cells, i) => {
      const line = i + 2, date = toISODate(get(cells,[dateCol])), opponent = get(cells,[oppCol]);
      const side = get(cells,[homeAwayCol]).toLowerCase();
      if (!date || !opponent || !["h","home","a","away"].includes(side)) { errors.push(`Row ${line}: check date, opponent, and home_away (H or A).`); return; }
      const season = get(cells,["season"]) || $("#match-form")?.elements.season.value || "2026/27";
      const competition = get(cells,["competition","league","tournament"]) || $("#match-form")?.elements.competition.value.trim() || "FDH Bank Premiership";
      const timeRaw = get(cells,["time","kick_off","kickoff"]);
      const statusRaw = get(cells,["status"]).toLowerCase();
      parsed.push({ season, competition, opponent, home_away: ["a","away"].includes(side) ? "A" : "H", match_date: date, kick_off: timeRaw || null, venue: get(cells,["venue","stadium","ground"]) || null, status: statusRaw === "completed" ? "completed" : "upcoming", masters_goals: null, opponent_goals: null, artwork_url: null, _line: line });
    });
    if (!parsed.length) throw new Error(errors[0] || "No valid match rows found.");
    return { parsed, errors };
  }
  function recordKey(item) { return [item.season,item.competition,item.match_date,item.opponent.toLowerCase(),item.home_away].join("|"); }
  function dateKey(item) { return [item.season,item.match_date].join("|"); }
  function showPreview() {
    const preview = $("#matches-import-preview"), button = $("#import-matches");
    if (!importRows.length) { preview.textContent = "Select a valid CSV to preview rows before import."; button.disabled = true; return; }
    const duplicates = importRows.filter(row => records.some(existing => recordKey(existing) === recordKey(row))).length;
    const dates = new Set(records.map(dateKey));
    const clashes = importRows.filter(row => dates.has(dateKey(row)) && !records.some(existing => recordKey(existing) === recordKey(row))).length;
    preview.innerHTML = `<p><strong>${importRows.length}</strong> valid CSV rows. ${duplicates} already exist and will be skipped. ${clashes ? `<strong>${clashes} date clash${clashes === 1 ? "" : "es"}</strong> with existing matches need review.` : "No date clashes with current records."}</p><p>Preview: ${importRows.slice(0,5).map(row => `${escape(row.match_date)} · ${escape(row.opponent)} (${row.home_away})`).join("; ")}${importRows.length > 5 ? "; …" : ""}</p>`;
    button.disabled = false;
  }
  function summary(item) {
    const result = item.status === "completed" ? `${item.masters_goals}–${item.opponent_goals}` : "Upcoming";
    return `<article class="item match-admin-item">${item.artwork_url ? `<img class="gallery-admin-thumb" src="${escape(item.artwork_url)}" alt="">` : ""}<div class="item-copy"><span class="pill ${item.status === "completed" ? "published" : "draft"}">${escape(item.status)}</span><h3>${escape(item.opponent)}</h3><p>${escape(item.season)} · ${escape(item.competition)} · ${escape(item.match_date)} · ${item.home_away === "H" ? "Home" : "Away"}${item.kick_off ? ` · ${escape(item.kick_off)}` : ""}</p><p>${result}${item.venue ? ` · ${escape(item.venue)}` : ""}</p></div><div class="item-actions"><button class="button small secondary" data-edit-match="${escape(item.id)}" type="button">Edit</button><button class="button small danger" data-delete-match="${escape(item.id)}" type="button">Delete</button></div></article>`;
  }
  async function load() {
    if (!client) return;
    status("Loading matches…");
    const { data, error } = await client.from("matches").select("id,season,competition,opponent,home_away,match_date,kick_off,venue,status,masters_goals,opponent_goals,artwork_url,created_at").order("match_date", { ascending: false });
    if (error) { $("#matches-list").innerHTML = `<p class="empty">Could not load matches. ${escape(error.message)}</p>`; return; }
    records = data || []; page = Math.min(page, Math.max(1, Math.ceil(records.length / PAGE_SIZE))); render(); status("Matches loaded."); showPreview();
  }
  function render() {
    const start = (page - 1) * PAGE_SIZE;
    $("#matches-list").innerHTML = records.length ? records.slice(start, start + PAGE_SIZE).map(summary).join("") : '<p class="empty">No matches yet. Add confirmed league fixtures, cup games, or friendlies, or import a CSV.</p>';
    $("#matches-pages").innerHTML = pageControls();
  }
  function reset() { const form = $("#match-form"); form.reset(); form.hidden = true; form.elements.id.value = ""; form.elements.season.value = "2026/27"; $("#match-artwork-preview").textContent = ""; $("#match-form-title").textContent = "Add a match"; }
  function edit(id) {
    const item = records.find(match => match.id === id); if (!item) return;
    const form = $("#match-form"); form.hidden = false;
    for (const key of ["id","season","competition","opponent","home_away","match_date","kick_off","venue","status","masters_goals","opponent_goals","artwork_url"]) form.elements[key].value = item[key] ?? "";
    $("#match-form-title").textContent = "Edit match";
    $("#match-artwork-preview").innerHTML = item.artwork_url ? `<img class="gallery-form-preview" src="${escape(item.artwork_url)}" alt="Current match artwork">` : "";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function upload(file) {
    if (!file) return "";
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { status("Choose an image smaller than 5 MB.", true); return ""; }
    busy = true; status("Uploading match artwork…");
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `matches/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const { error } = await client.storage.from("site-gallery").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
      if (error) { status(`Artwork upload failed: ${error.message}. Check that supabase/gallery.sql is installed.`, true); return ""; }
      status("Artwork uploaded. Save the match to apply it.");
      return client.storage.from("site-gallery").getPublicUrl(path).data.publicUrl;
    } finally { busy = false; }
  }
  async function importCSV() {
    if (!client || busy || !importRows.length) return;
    const duplicates = importRows.filter(row => records.some(existing => recordKey(existing) === recordKey(row)));
    const candidates = importRows.filter(row => !records.some(existing => recordKey(existing) === recordKey(row)));
    if (!candidates.length) { status("All imported matches already exist; nothing was added."); return; }
    const byDate = new Map();
    records.forEach(item => { const key = dateKey(item); byDate.set(key, (byDate.get(key) || 0) + 1); });
    const clashes = candidates.filter(row => byDate.has(dateKey(row)));
    if (clashes.length && !confirm(`${clashes.length} imported match(es) share a date with an existing match in the same season. Importing will NOT overwrite or postpone the existing matches. Continue and review those dates in the list?`)) return;
    if (!confirm(`Import ${candidates.length} new fixture(s) to Supabase? ${duplicates.length} exact duplicate(s) will be skipped.`)) return;
    busy = true; $("#import-matches").disabled = true; status(`Importing ${candidates.length} matches…`);
    let added = 0;
    try {
      for (let start = 0; start < candidates.length; start += 100) {
        const batch = candidates.slice(start, start + 100).map(({_line,...row}) => row);
        const { data, error } = await client.from("matches").insert(batch).select("id");
        if (error) throw error;
        added += data?.length || batch.length;
      }
      importRows = []; $("#matches-csv").value = ""; $("#matches-import-preview").textContent = `Imported ${added} matches. ${duplicates.length} duplicates skipped. Check any date clashes and edit/postpone the affected fixture if required.`;
      status(`Imported ${added} matches to Supabase.`); await load();
    } catch (error) { status(`Import stopped after ${added} match(es): ${error.message}. Review the list before retrying to avoid duplicate rows.`, true); await load(); }
    finally { busy = false; $("#import-matches").disabled = !importRows.length; }
  }
  function downloadTemplate() {
    const csv = "date,opponent,home_away,season,competition,time,venue\n2026-12-05,Example United,A,2026/27,FDH Bank Premiership,15:00,Stadium TBC\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "masters-fc-fixtures-template.csv"; link.click(); URL.revokeObjectURL(url);
  }
  function install() {
    if (installed || !$("#workspace") || !$("#gallery-panel")) return;
    installed = true;
    const tab = document.createElement("button"); tab.className = "tab"; tab.type = "button"; tab.dataset.panel = "matches-panel"; tab.setAttribute("aria-selected", "false"); tab.textContent = "Matches";
    $(".tabs").append(tab);
    $("#workspace").insertBefore(document.createRange().createContextualFragment(formMarkup()), $(".help-note"));
    document.querySelectorAll(".tabs .tab").forEach(button => button.addEventListener("click", () => {
      document.querySelectorAll(".tabs .tab").forEach(entry => { entry.classList.toggle("active", entry === button); entry.setAttribute("aria-selected", String(entry === button)); });
      document.querySelectorAll("#workspace .content-panel").forEach(section => { section.hidden = section.id !== button.dataset.panel; });
      if (button.dataset.panel === "matches-panel") load();
    }));
    $("#add-match").addEventListener("click", () => { reset(); const form = $("#match-form"); form.hidden = false; form.scrollIntoView({ behavior: "smooth", block: "start" }); });
    $("#cancel-match").addEventListener("click", reset);
    $("#matches-csv").addEventListener("change", async event => {
      importRows = []; $("#matches-import-preview").textContent = "Reading CSV…"; $("#import-matches").disabled = true;
      const file = event.target.files?.[0]; if (!file) return;
      if (file.size > 2 * 1024 * 1024) { $("#matches-import-preview").textContent = "CSV must be smaller than 2 MB."; return; }
      try { const result = parseImport(await file.text()); importRows = result.parsed; showPreview(); if (result.errors.length) $("#matches-import-preview").insertAdjacentHTML("beforeend", `<p class="import-warnings">Skipped ${result.errors.length} invalid row(s): ${result.errors.slice(0,5).map(escape).join(" ")}</p>`); }
      catch (error) { $("#matches-import-preview").textContent = error.message; }
    });
    $("#download-match-template").addEventListener("click", downloadTemplate);
    $("#import-matches").addEventListener("click", importCSV);
    $("#match-form").elements.artwork_file.addEventListener("change", async event => {
      const url = await upload(event.target.files?.[0]);
      if (url) { $("#match-form").elements.artwork_url.value = url; $("#match-artwork-preview").innerHTML = `<img class="gallery-form-preview" src="${escape(url)}" alt="Selected match artwork">`; }
      event.target.value = "";
    });
    $("#match-form").elements.status.addEventListener("change", event => { document.querySelectorAll(".score-fields input").forEach(input => { input.required = event.target.value === "completed"; }); });
    $("#match-form").addEventListener("submit", async event => {
      event.preventDefault(); if (busy) { status("Wait for artwork upload to finish.", true); return; }
      const form = event.currentTarget, statusValue = form.elements.status.value, gf = form.elements.masters_goals.value, ga = form.elements.opponent_goals.value;
      if (statusValue === "completed" && (gf === "" || ga === "")) { status("Enter both scores for a completed result.", true); return; }
      const artwork = form.elements.artwork_url.value.trim();
      if (artwork && !/^https:\/\//i.test(artwork)) { status("Artwork URLs must use HTTPS.", true); return; }
      const row = { season: form.elements.season.value.trim(), competition: form.elements.competition.value.trim(), opponent: form.elements.opponent.value.trim(), home_away: form.elements.home_away.value, match_date: form.elements.match_date.value, kick_off: form.elements.kick_off.value || null, venue: form.elements.venue.value.trim() || null, status: statusValue, masters_goals: statusValue === "completed" ? Number(gf) : null, opponent_goals: statusValue === "completed" ? Number(ga) : null, artwork_url: artwork || null };
      if (form.elements.id.value) row.id = form.elements.id.value;
      const { error } = await client.from("matches").upsert(row);
      if (error) { status(`Could not save match: ${error.message}`, true); return; }
      reset(); status("Match saved."); await load();
    });
    $("#matches-list").addEventListener("click", async event => {
      const editButton = event.target.closest("[data-edit-match]"), deleteButton = event.target.closest("[data-delete-match]");
      if (editButton) edit(editButton.dataset.editMatch);
      if (deleteButton && confirm("Delete this match? This cannot be undone.")) {
        const { error } = await client.from("matches").delete().eq("id", deleteButton.dataset.deleteMatch);
        if (error) status(`Could not delete match: ${error.message}`, true); else { status("Match deleted."); await load(); }
      }
    });
    $("#matches-pages").addEventListener("click", event => { const button = event.target.closest("[data-match-page]"); if (button && !button.disabled) { page = Number(button.dataset.matchPage); render(); } });
    new MutationObserver(() => { if (!installed) install(); }).observe($("#workspace"), { childList: true });
  }
  const timer = setInterval(() => { if ($("#workspace") && $("#gallery-panel")) { clearInterval(timer); install(); } }, 60);
})();
