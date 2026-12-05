(() => {
  "use strict";
  const $ = selector => document.querySelector(selector);
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  let records = [], importRows = [], busy = false, installed = false, formMode = "fixture";
  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const status = (message, error = false) => { const el = $("#workspace-status"); if (el) { el.textContent = message; el.classList.toggle("error", error); } };
  const normalize = value => String(value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  const fmtDate = value => { const date = new Date(`${value}T12:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  // Malawi uses CAT (UTC+02:00) year-round. Matches with no kickoff unlock after the date ends.
  const resultUnlocked = item => Date.now() >= new Date(`${item.match_date}T${item.kick_off || "23:59:59"}+02:00`).getTime();
  function formMarkup() {
    return `<section id="matches-panel" class="panel content-panel" hidden>
      <div class="section-heading"><div><p class="eyebrow">Season schedule</p><h2>Fixtures &amp; Results</h2></div><button class="button" id="add-match" type="button">＋ Add fixture</button></div>
      <p class="muted">The table below is the complete schedule. Fixtures are listed in date order. Result entry unlocks automatically after the scheduled kickoff (or after matchday if no kickoff time is set).</p>
      <details class="match-import"><summary>Import a full fixture list from CSV</summary><div class="match-import-content"><p>Required columns: <code>date, opponent, home_away</code>. Optional: <code>season, competition, time, venue</code>. Use H/A for home_away. Imports add rows; they never overwrite existing fixtures.</p><p><button class="button secondary small" id="download-match-template" type="button">Download CSV template</button></p><label for="matches-csv">Fixture CSV file</label><input id="matches-csv" type="file" accept=".csv,text/csv"><div id="matches-import-preview" class="muted" aria-live="polite">Select a CSV to preview it.</div><button class="button" id="import-matches" type="button" disabled>Import fixtures</button></div></details>
      <form id="match-form" class="editor" hidden><h3 id="match-form-title">Add a fixture</h3><input type="hidden" name="id"><input type="hidden" name="status" value="upcoming">
        <div class="form-grid"><div><label>Season</label><input name="season" maxlength="20" value="2026/27" required></div><div><label>Competition</label><input name="competition" maxlength="100" placeholder="FDH Bank Premiership" required></div></div>
        <div class="form-grid"><div><label>Opponent</label><input name="opponent" maxlength="120" required></div><div><label>Home or away</label><select name="home_away"><option value="H">Home</option><option value="A">Away</option></select></div></div>
        <div class="form-grid"><div><label>Match date</label><input name="match_date" type="date" required></div><div><label>Kick-off time (Malawi time)</label><input name="kick_off" type="time"></div></div>
        <div class="form-grid"><div><label>Venue</label><input name="venue" maxlength="120" placeholder="Optional"></div><div class="score-fields"><label>Masters FC – opponent score</label><div class="score-inputs"><input name="masters_goals" type="number" min="0" max="99" aria-label="Masters FC goals"><span>–</span><input name="opponent_goals" type="number" min="0" max="99" aria-label="Opponent goals"></div><small id="result-unlock-note" class="muted"></small></div></div>
        <label>Next-match artwork URL <span class="optional">(optional; HTTPS)</span></label><input name="artwork_url" type="url" placeholder="https://…"><label>Or upload match artwork (max 5 MB)</label><input name="artwork_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif"><p id="match-artwork-preview" class="muted"></p>
        <div class="actions"><button class="button" type="submit">Save match</button><button class="button secondary" type="button" id="cancel-match">Cancel</button></div></form>
      <div class="matches-table-wrap"><table class="matches-table"><thead><tr><th>Date / time</th><th>Competition / season</th><th>Match</th><th>Result</th><th>Manage</th></tr></thead><tbody id="matches-list"><tr><td colspan="5">Loading fixtures…</td></tr></tbody></table></div>
    </section>`;
  }
  function parseCSV(raw) {
    const rows = []; let row = [], cell = "", quoted = false;
    for (let i = 0; i < raw.length; i++) { const ch = raw[i];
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
  function isoDate(value) {
    let match = String(value || "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (match) return `${match[1]}-${match[2].padStart(2,"0")}-${match[3].padStart(2,"0")}`;
    match = String(value || "").trim().match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
    return match ? `${match[3]}-${match[2].padStart(2,"0")}-${match[1].padStart(2,"0")}` : "";
  }
  function parseImport(raw) {
    const rows = parseCSV(raw); if (rows.length < 2) throw new Error("CSV needs a header and at least one match.");
    const headers = rows[0].map(normalize), idx = name => headers.indexOf(name);
    const dateCol = ["date","match_date","fixture_date"].find(name => idx(name) >= 0), oppCol = ["opponent","opposition","opponent_team"].find(name => idx(name) >= 0), sideCol = ["home_away","homeaway"].find(name => idx(name) >= 0);
    if (!dateCol || !oppCol || !sideCol) throw new Error("Required headers: date, opponent, home_away. Use the downloadable template.");
    const get = (cells, names) => { for (const name of names) { const i = idx(name); if (i >= 0 && cells[i]?.trim()) return cells[i].trim(); } return ""; };
    const parsed = [], errors = [];
    rows.slice(1).forEach((cells, i) => { const date = isoDate(get(cells,[dateCol])), opponent = get(cells,[oppCol]), side = get(cells,[sideCol]).toLowerCase();
      if (!date || !opponent || !["h","home","a","away"].includes(side)) { errors.push(`Row ${i+2}: invalid date, opponent, or home_away.`); return; }
      parsed.push({ season:get(cells,["season"]) || "2026/27", competition:get(cells,["competition","league","tournament"]) || "FDH Bank Premiership", opponent, home_away:["a","away"].includes(side)?"A":"H", match_date:date, kick_off:get(cells,["time","kick_off","kickoff"]) || null, venue:get(cells,["venue","stadium","ground"]) || null, status:"upcoming", masters_goals:null, opponent_goals:null, artwork_url:null });
    });
    if (!parsed.length) throw new Error(errors[0] || "No valid fixture rows.");
    return { parsed, errors };
  }
  const recordKey = item => [item.season,item.competition,item.match_date,item.opponent.toLowerCase(),item.home_away].join("|");
  function renderRows() {
    const list = $("#matches-list");
    if (!records.length) { list.innerHTML = '<tr><td colspan="5">No fixtures yet. Add one or import the season schedule from CSV.</td></tr>'; return; }
    list.innerHTML = [...records].sort((a,b) => a.match_date.localeCompare(b.match_date) || String(a.kick_off||"").localeCompare(String(b.kick_off||""))).map(item => {
      const unlocked = resultUnlocked(item), completed = item.status === "completed", result = completed ? `${item.masters_goals} – ${item.opponent_goals}` : "—";
      const actionLabel = completed ? "Edit result" : unlocked ? "Enter result" : "Edit fixture";
      const resultHint = !completed && !unlocked ? `<small class="result-wait">${item.kick_off ? `Result entry after ${escape(item.kick_off)} CAT` : "Result entry after matchday"}</small>` : "";
      return `<tr><td><strong>${escape(fmtDate(item.match_date))}</strong><small>${escape(item.kick_off || "Time TBC")}</small></td><td>${escape(item.competition)}<small>${escape(item.season)}</small></td><td><strong>${item.home_away === "H" ? "Masters FC" : escape(item.opponent)} vs ${item.home_away === "H" ? escape(item.opponent) : "Masters FC"}</strong><small>${item.home_away === "H" ? "Home" : "Away"}${item.venue ? ` · ${escape(item.venue)}` : ""}</small></td><td><span class="match-result ${completed ? "is-complete" : ""}">${result}</span>${resultHint}</td><td><div class="match-actions"><button class="button secondary small" data-edit-match="${escape(item.id)}" type="button">${actionLabel}</button>${item.artwork_url ? `<a class="small-link" href="${escape(item.artwork_url)}" target="_blank" rel="noopener">Artwork</a>` : ""}</div></td></tr>`;
    }).join("");
  }
  async function load() {
    if (!client) { $("#matches-list").innerHTML = '<tr><td colspan="5">Supabase is not configured.</td></tr>'; return; }
    status("Loading full match schedule…");
    const { data, error } = await client.from("matches").select("id,season,competition,opponent,home_away,match_date,kick_off,venue,status,masters_goals,opponent_goals,artwork_url,created_at").order("match_date", { ascending:true }).order("kick_off", { ascending:true }).limit(2000);
    if (error) { $("#matches-list").innerHTML = `<tr><td colspan="5">Could not load matches: ${escape(error.message)}</td></tr>`; status("Could not load matches.", true); return; }
    records = data || []; renderRows(); status(`${records.length} fixture${records.length===1?"":"s"} loaded.`); showImportPreview();
  }
  function reset() { const form = $("#match-form"); form.reset(); form.hidden = true; form.elements.id.value = ""; form.elements.status.value = "upcoming"; form.elements.season.value = "2026/27"; $("#match-artwork-preview").textContent = ""; $("#match-form-title").textContent = "Add a fixture"; $("#result-unlock-note").textContent = "Result entry unlocks after the scheduled match time."; }
  function edit(id) {
    const item = records.find(match => match.id === id); if (!item) return;
    const form = $("#match-form"), unlocked = resultUnlocked(item), resultMode = item.status === "completed" || unlocked;
    form.hidden = false; formMode = resultMode ? "result" : "fixture";
    for (const key of ["id","season","competition","opponent","home_away","match_date","kick_off","venue","masters_goals","opponent_goals","artwork_url"]) form.elements[key].value = item[key] ?? "";
    form.elements.status.value = resultMode ? "completed" : "upcoming";
    $("#match-form-title").textContent = resultMode ? `${item.status === "completed" ? "Edit" : "Enter"} result · ${item.opponent}` : `Edit fixture · ${item.opponent}`;
    $("#result-unlock-note").textContent = resultMode ? "Result entry is unlocked. Enter the final score." : "Score fields unlock after scheduled kickoff; update fixture details or postpone it here.";
    for (const field of [form.elements.masters_goals,form.elements.opponent_goals]) { field.disabled = !resultMode; field.required = resultMode; }
    $("#match-artwork-preview").innerHTML = item.artwork_url ? `<img class="gallery-form-preview" src="${escape(item.artwork_url)}" alt="Current match artwork">` : "";
    form.scrollIntoView({ behavior:"smooth", block:"start" });
  }
  async function upload(file) {
    if (!file) return "";
    if (!file.type.startsWith("image/") || file.size > 5*1024*1024) { status("Choose an image smaller than 5 MB.",true); return ""; }
    busy = true; status("Uploading match artwork…");
    try { const ext=(file.name.split(".").pop()||"jpg").toLowerCase().replace(/[^a-z0-9]/g,"")||"jpg", path=`matches/${Date.now()}-${crypto.randomUUID()}.${ext}`;
      const {error}=await client.storage.from("site-gallery").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});
      if(error){status(`Artwork upload failed: ${error.message}. Check supabase/gallery.sql.`,true);return "";}
      status("Artwork uploaded. Save the match to apply it."); return client.storage.from("site-gallery").getPublicUrl(path).data.publicUrl;
    } finally { busy=false; }
  }
  function showImportPreview(errors=[]) {
    const preview=$("#matches-import-preview"), button=$("#import-matches"); if (!preview || !button) return;
    if (!importRows.length) { if (!errors.length) preview.textContent="Select a CSV to preview it."; button.disabled=true; return; }
    const duplicates=importRows.filter(row=>records.some(existing=>recordKey(existing)===recordKey(row))).length;
    preview.innerHTML=`<p><strong>${importRows.length} valid fixtures.</strong> ${duplicates} exact duplicates will be skipped. ${importRows.length-duplicates} new rows will be added; existing records are never overwritten.</p><p>${importRows.slice(0,5).map(row=>`${escape(row.match_date)} · ${escape(row.opponent)} · ${row.home_away}`).join("; ")}${importRows.length>5?"; …":""}</p>${errors.length?`<p class="import-warnings">Skipped ${errors.length} invalid row(s): ${errors.slice(0,5).map(escape).join(" ")}</p>`:""}`;
    button.disabled=duplicates===importRows.length;
  }
  async function importCSV() {
    if (!client || busy || !importRows.length) return;
    const candidates=importRows.filter(row=>!records.some(existing=>recordKey(existing)===recordKey(row)));
    if (!candidates.length) { status("All CSV fixtures already exist."); return; }
    const existingDates=new Set(records.map(item=>`${item.season}|${item.match_date}`)), clashes=candidates.filter(item=>existingDates.has(`${item.season}|${item.match_date}`)).length;
    if (clashes&&!confirm(`${clashes} fixture(s) have the same season/date as existing records. Import will not overwrite or postpone them. Continue?`)) return;
    if (!confirm(`Add ${candidates.length} fixtures to Supabase?`)) return;
    busy=true; $("#import-matches").disabled=true; status(`Importing ${candidates.length} fixtures…`); let added=0;
    try { for(let start=0;start<candidates.length;start+=100){ const {data,error}=await client.from("matches").insert(candidates.slice(start,start+100)).select("id"); if(error) throw error; added+=data?.length||0; }
      importRows=[]; $("#matches-csv").value=""; status(`Imported ${added} fixtures.`); await load(); $("#matches-import-preview").textContent=`Imported ${added} fixtures. Review the date-ordered schedule.`;
    } catch(error) { status(`Import stopped after ${added} fixture(s): ${error.message}. Review the schedule before retrying.`,true); await load(); }
    finally { busy=false; $("#import-matches").disabled=!importRows.length; }
  }
  function downloadTemplate() {
    const csv="date,opponent,home_away,season,competition,time,venue\n2026-12-05,Example United,A,2026/27,FDH Bank Premiership,15:00,Stadium TBC\n";
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})), link=document.createElement("a"); link.href=url; link.download="masters-fc-fixtures-template.csv"; link.click(); URL.revokeObjectURL(url);
  }
  function install() {
    if(installed||!("#workspace")||!$("#gallery-panel")) return;
    installed=true; const tab=document.createElement("button"); tab.className="tab"; tab.type="button"; tab.dataset.panel="matches-panel"; tab.setAttribute("aria-selected","false"); tab.textContent="Matches"; $(".tabs").append(tab);
    $("#workspace").insertBefore(document.createRange().createContextualFragment(formMarkup()),$(".help-note"));
    document.querySelectorAll(".tabs .tab").forEach(button=>button.addEventListener("click",()=>{ document.querySelectorAll(".tabs .tab").forEach(entry=>{entry.classList.toggle("active",entry===button);entry.setAttribute("aria-selected",String(entry===button));}); document.querySelectorAll("#workspace .content-panel").forEach(section=>{section.hidden=section.id!==button.dataset.panel;}); if(button.dataset.panel==="matches-panel") load(); }));
    $("#add-match").addEventListener("click",()=>{reset();$("#match-form").hidden=false;formMode="fixture";$("#match-form").scrollIntoView({behavior:"smooth",block:"start"});}); $("#cancel-match").addEventListener("click",reset);
    $("#matches-csv").addEventListener("change",async event=>{ importRows=[]; const file=event.target.files?.[0]; if(!file)return; if(file.size>2*1024*1024){$("#matches-import-preview").textContent="CSV must be smaller than 2 MB.";return;} try{const parsed=parseImport(await file.text());importRows=parsed.parsed;showImportPreview(parsed.errors);}catch(error){$("#matches-import-preview").textContent=error.message;} });
    $("#download-match-template").addEventListener("click",downloadTemplate); $("#import-matches").addEventListener("click",importCSV);
    $("#match-form").elements.artwork_file.addEventListener("change",async event=>{const url=await upload(event.target.files?.[0]);if(url){$("#match-form").elements.artwork_url.value=url;$("#match-artwork-preview").innerHTML=`<img class="gallery-form-preview" src="${escape(url)}" alt="Selected match artwork">`;}event.target.value="";});
    $("#match-form").addEventListener("submit",async event=>{event.preventDefault();if(busy){status("Wait for artwork upload to finish.",true);return;} const form=event.currentTarget, statusValue=form.elements.status.value, gf=form.elements.masters_goals.value, ga=form.elements.opponent_goals.value;
      if(statusValue==="completed"&&!resultUnlocked({match_date:form.elements.match_date.value,kick_off:form.elements.kick_off.value})){status("Results can only be saved after scheduled kickoff (or after matchday when no time is listed).",true);return;}
      if(statusValue==="completed"&&(gf===""||ga==="")){status("Enter both final scores.",true);return;} const artwork=form.elements.artwork_url.value.trim(); if(artwork&&!/^https:\/\//i.test(artwork)){status("Artwork URLs must use HTTPS.",true);return;}
      const row={season:form.elements.season.value.trim(),competition:form.elements.competition.value.trim(),opponent:form.elements.opponent.value.trim(),home_away:form.elements.home_away.value,match_date:form.elements.match_date.value,kick_off:form.elements.kick_off.value||null,venue:form.elements.venue.value.trim()||null,status:statusValue,masters_goals:statusValue==="completed"?Number(gf):null,opponent_goals:statusValue==="completed"?Number(ga):null,artwork_url:artwork||null}; if(form.elements.id.value)row.id=form.elements.id.value;
      const {error}=await client.from("matches").upsert(row); if(error){status(`Could not save match: ${error.message}`,true);return;} reset();status("Match saved.");await load();
    });
    $("#matches-list").addEventListener("click",event=>{const button=event.target.closest("[data-edit-match]");if(button)edit(button.dataset.editMatch);});
    new MutationObserver(()=>{if(!installed)install();}).observe($("#workspace"),{childList:true});
  }
  const timer=setInterval(()=>{if($("#workspace")&&$("#gallery-panel")){clearInterval(timer);install();}},60);
})();
