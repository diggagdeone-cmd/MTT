(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const PAGE_SIZE = 8;
  let records = [];
  let page = 1;
  let busy = false;
  let installed = false;
  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const status = (message, error = false) => { const el = $("#workspace-status"); if (el) { el.textContent = message; el.classList.toggle("error", error); } };
  const defaults = () => `<option>2026/27</option><option>2025/26</option><option>2024/25</option><option>2023/24</option>`;
  const pageControls = () => {
    const count = Math.ceil(records.length / PAGE_SIZE);
    if (count < 2) return "";
    return `<nav class="cms-pagination" aria-label="Match list pages"><button class="button secondary small" type="button" data-match-page="${page - 1}" ${page <= 1 ? "disabled" : ""}>Previous</button><span>Page ${page} of ${count} · ${records.length} matches</span><button class="button secondary small" type="button" data-match-page="${page + 1}" ${page >= count ? "disabled" : ""}>Next</button></nav>`;
  };
  function formMarkup() {
    return `<section id="matches-panel" class="panel content-panel" hidden><div class="section-heading"><div><p class="eyebrow">League, cup and friendly games</p><h2>Fixtures &amp; results</h2></div><button class="button" id="add-match" type="button">＋ Add match</button></div><p class="muted">Add games for any competition. Mark a game as upcoming or completed. Optional artwork is shown with the next upcoming match on the home page.</p><form id="match-form" class="editor" hidden><h3 id="match-form-title">Add a match</h3><input type="hidden" name="id"><div class="form-grid"><div><label>Season</label><input name="season" maxlength="20" value="2026/27" placeholder="2026/27" required></div><div><label>Competition</label><input name="competition" maxlength="100" placeholder="FDH Bank Premiership, cup name, or Friendly" required></div></div><div class="form-grid"><div><label>Opponent</label><input name="opponent" maxlength="120" required></div><div><label>Home or away</label><select name="home_away"><option value="H">Home</option><option value="A">Away</option></select></div></div><div class="form-grid"><div><label>Date</label><input name="match_date" type="date" required></div><div><label>Kick-off time</label><input name="kick_off" type="time"></div></div><div class="form-grid"><div><label>Venue</label><input name="venue" maxlength="120" placeholder="Optional"></div><div><label>Status</label><select name="status"><option value="upcoming">Upcoming fixture</option><option value="completed">Completed result</option></select></div></div><div class="form-grid score-fields"><div><label>Masters FC goals</label><input name="masters_goals" type="number" min="0" max="99"></div><div><label>Opponent goals</label><input name="opponent_goals" type="number" min="0" max="99"></div></div><label>Next-match artwork URL <span class="optional">(optional, public HTTPS image URL)</span></label><input name="artwork_url" type="url" placeholder="https://…"><label>Or upload match artwork (max 5 MB)</label><input name="artwork_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><p id="match-artwork-preview" class="muted"></p><div class="actions"><button class="button" type="submit">Save match</button><button class="button secondary" type="button" id="cancel-match">Cancel</button></div></form><div id="matches-list" class="item-list"></div><div id="matches-pages"></div></section>`;
  }
  function matchSummary(item) {
    const match = item.status === "completed" ? `${item.masters_goals}–${item.opponent_goals}` : "Upcoming";
    return `<article class="item match-admin-item">${item.artwork_url ? `<img class="gallery-admin-thumb" src="${escape(item.artwork_url)}" alt="">` : ""}<div class="item-copy"><span class="pill ${item.status === "completed" ? "published" : "draft"}">${escape(item.status)}</span><h3>${escape(item.opponent)}${item.shirt_number ? ` · #${escape(item.shirt_number)}` : ""}</h3><p>${escape(item.season)} · ${escape(item.competition)} · ${escape(item.match_date)} · ${item.home_away === "H" ? "Home" : "Away"}${item.kick_off ? ` · ${escape(item.kick_off)}` : ""}</p><p>${match}${item.venue ? ` · ${escape(item.venue)}` : ""}</p></div><div class="item-actions"><button class="button small secondary" data-edit-match="${escape(item.id)}" type="button">Edit</button><button class="button small danger" data-delete-match="${escape(item.id)}" type="button">Delete</button></div></article>`;
  }
  async function load() {
    if (!client) return;
    status("Loading matches…");
    const { data, error } = await client.from("matches").select("id,season,competition,opponent,home_away,match_date,kick_off,venue,status,masters_goals,opponent_goals,artwork_url,created_at").order("match_date", { ascending: false });
    if (error) { $("#matches-list").innerHTML = `<p class="empty">Run <code>supabase/matches.sql</code> in Supabase SQL Editor to enable fixtures management. ${escape(error.message)}</p>`; return; }
    records = data || [];
    page = Math.min(page, Math.max(1, Math.ceil(records.length / PAGE_SIZE)));
    render(); status("Matches loaded.");
  }
  function render() {
    const start = (page - 1) * PAGE_SIZE;
    $("#matches-list").innerHTML = records.length ? records.slice(start, start + PAGE_SIZE).map(matchSummary).join("") : '<p class="empty">No matches yet. Add the confirmed league fixtures, cup games, or friendlies here.</p>';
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
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `matches/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const { error } = await client.storage.from("site-gallery").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
    busy = false;
    if (error) { status(`Artwork upload failed: ${error.message}. Check that supabase/gallery.sql is installed.`, true); return ""; }
    status("Artwork uploaded. Save the match to apply it.");
    return client.storage.from("site-gallery").getPublicUrl(path).data.publicUrl;
  }
  function install() {
    if (installed || !$("#workspace") || !$("#gallery-panel")) return;
    installed = true;
    const panel = document.createElement("button"); panel.className = "tab"; panel.type = "button"; panel.dataset.panel = "matches-panel"; panel.setAttribute("aria-selected", "false"); panel.textContent = "Matches";
    $(".tabs").append(panel);
    $("#workspace").insertBefore(document.createRange().createContextualFragment(formMarkup()), $(".help-note"));
    document.querySelectorAll(".tabs .tab").forEach(tab => tab.addEventListener("click", () => {
      document.querySelectorAll(".tabs .tab").forEach(entry => { entry.classList.toggle("active", entry === tab); entry.setAttribute("aria-selected", String(entry === tab)); });
      document.querySelectorAll("#workspace .content-panel").forEach(section => { section.hidden = section.id !== tab.dataset.panel; });
      if (tab.dataset.panel === "matches-panel") load();
    }));
    $("#add-match").addEventListener("click", () => { reset(); const form = $("#match-form"); form.hidden = false; form.scrollIntoView({ behavior: "smooth", block: "start" }); });
    $("#cancel-match").addEventListener("click", reset);
    $("#match-form").elements.artwork_file.addEventListener("change", async event => {
      const url = await upload(event.target.files?.[0]);
      if (url) { $("#match-form").elements.artwork_url.value = url; $("#match-artwork-preview").innerHTML = `<img class="gallery-form-preview" src="${escape(url)}" alt="Selected match artwork">`; }
      event.target.value = "";
    });
    $("#match-form").elements.status.addEventListener("change", event => { document.querySelectorAll(".score-fields input").forEach(input => { input.required = event.target.value === "completed"; }); });
    $("#match-form").addEventListener("submit", async event => {
      event.preventDefault(); if (busy) { status("Wait for artwork upload to finish.", true); return; }
      const form = event.currentTarget;
      const statusValue = form.elements.status.value;
      const gf = form.elements.masters_goals.value, ga = form.elements.opponent_goals.value;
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
