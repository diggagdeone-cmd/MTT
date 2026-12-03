(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const loginPanel = $("#login-panel"), workspace = $("#workspace");
  let newsItems = [], players = [];

  function status(message, isError = false, target = "#workspace-status") {
    const element = $(target);
    element.textContent = message;
    element.classList.toggle("error", isError);
  }
  function adminUser(user) { return user?.app_metadata?.role === "admin"; }
  function showWorkspace(user) {
    loginPanel.hidden = true;
    workspace.hidden = false;
    $("#signed-in-as").textContent = user.email || "Signed in";
    loadContent();
  }
  function showLogin() { workspace.hidden = true; loginPanel.hidden = false; }

  async function loadContent() {
    status("Loading news and squad…");
    const [newsResult, squadResult] = await Promise.all([
      client.from("news").select("id,published_at,category,title,body,image_url,published").order("published_at", { ascending: false }),
      client.from("squad").select("id,full_name,shirt_number,position,photo_url,active").order("shirt_number", { ascending: true, nullsFirst: false })
    ]);
    if (newsResult.error || squadResult.error) {
      status(`Could not load content: ${(newsResult.error || squadResult.error).message}`, true);
      return;
    }
    newsItems = newsResult.data || [];
    players = squadResult.data || [];
    renderNews(); renderPlayers(); status("Your changes are saved in Supabase.");
  }
  function renderNews() {
    const list = $("#news-list");
    if (!newsItems.length) { list.innerHTML = '<p class="empty">No stories yet. Choose “Add news” to publish the first one.</p>'; return; }
    list.innerHTML = newsItems.map(item => `<article class="item"><div class="item-copy"><span class="pill ${item.published ? "published" : "draft"}">${item.published ? "Published" : "Draft"}</span><h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.category)} · ${escapeHTML(item.published_at)}</p></div><div class="item-actions"><button class="button small secondary" type="button" data-edit-news="${item.id}">Edit</button><button class="button small danger" type="button" data-delete-news="${item.id}">Delete</button></div></article>`).join("");
  }
  function renderPlayers() {
    const list = $("#player-list");
    if (!players.length) { list.innerHTML = '<p class="empty">No players yet. Choose “Add player” to build the squad list.</p>'; return; }
    list.innerHTML = players.map(player => `<article class="item"><div class="item-copy"><span class="pill ${player.active ? "published" : "draft"}">${player.active ? "On website" : "Inactive"}</span><h3>${escapeHTML(player.full_name)}</h3><p>${player.shirt_number ? `#${escapeHTML(player.shirt_number)} · ` : ""}${escapeHTML(player.position)}</p></div><div class="item-actions"><button class="button small secondary" type="button" data-edit-player="${player.id}">Edit</button><button class="button small danger" type="button" data-delete-player="${player.id}">Delete</button></div></article>`).join("");
  }
  function resetForm(type) {
    const form = type === "news" ? $("#news-form") : $("#player-form");
    form.reset(); form.elements.id.value = ""; form.hidden = true;
    if (type === "news") { form.elements.published.checked = true; $("#news-form-title").textContent = "Add a news story"; }
    else { form.elements.active.checked = true; $("#player-form-title").textContent = "Add a player"; }
  }
  function editNews(id) {
    const item = newsItems.find(entry => entry.id === id); if (!item) return;
    const form = $("#news-form"); form.hidden = false;
    form.elements.id.value = item.id; form.elements.title.value = item.title; form.elements.published_at.value = item.published_at;
    form.elements.category.value = item.category; form.elements.body.value = item.body; form.elements.image_url.value = item.image_url || "";
    form.elements.published.checked = item.published; $("#news-form-title").textContent = "Edit news story"; form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function editPlayer(id) {
    const player = players.find(entry => entry.id === id); if (!player) return;
    const form = $("#player-form"); form.hidden = false;
    form.elements.id.value = player.id; form.elements.full_name.value = player.full_name; form.elements.shirt_number.value = player.shirt_number ?? "";
    form.elements.position.value = player.position; form.elements.photo_url.value = player.photo_url || "";
    form.elements.active.checked = player.active; $("#player-form-title").textContent = "Edit player"; form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function validImageUrl(value) { return !value || /^https:\/\//i.test(value); }

  $("#login-form").addEventListener("submit", async event => {
    event.preventDefault();
    if (!client) { status("Supabase is not configured. Check supabase-config.js.", true, "#login-status"); return; }
    const form = new FormData(event.currentTarget);
    status("Signing in…", false, "#login-status");
    const { data, error } = await client.auth.signInWithPassword({ email: form.get("email"), password: form.get("password") });
    if (error) { status(error.message, true, "#login-status"); return; }
    if (!adminUser(data.user)) {
      await client.auth.signOut(); status("This account is not authorized as a content admin. Contact the site owner.", true, "#login-status"); return;
    }
    event.currentTarget.reset(); showWorkspace(data.user);
  });
  $("#sign-out").addEventListener("click", async () => { await client.auth.signOut(); showLogin(); status("You have signed out.", false, "#login-status"); });
  $("#new-news").addEventListener("click", () => { resetForm("news"); $("#news-form").hidden = false; $("#news-form").scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("#new-player").addEventListener("click", () => { resetForm("player"); $("#player-form").hidden = false; $("#player-form").scrollIntoView({ behavior: "smooth", block: "start" }); });
  document.querySelectorAll("[data-cancel]").forEach(button => button.addEventListener("click", () => resetForm(button.dataset.cancel)));
  document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(tab => { tab.classList.toggle("active", tab === button); tab.setAttribute("aria-selected", String(tab === button)); });
    $("#news-panel").hidden = button.dataset.panel !== "news-panel"; $("#squad-panel").hidden = button.dataset.panel !== "squad-panel";
  }));
  $("#news-form").addEventListener("submit", async event => {
    event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form);
    const image = String(fields.get("image_url") || "").trim();
    if (!validImageUrl(image)) { status("Photo links must use HTTPS.", true); return; }
    const record = { title: String(fields.get("title")).trim(), published_at: fields.get("published_at"), category: String(fields.get("category")).trim(), body: String(fields.get("body")).trim(), image_url: image || null, published: fields.get("published") === "on" };
    if (fields.get("id")) record.id = fields.get("id");
    const { error } = await client.from("news").upsert(record).select();
    if (error) { status(`Could not save story: ${error.message}`, true); return; }
    resetForm("news"); status("News story saved."); await loadContent();
  });
  $("#player-form").addEventListener("submit", async event => {
    event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form);
    const image = String(fields.get("photo_url") || "").trim();
    if (!validImageUrl(image)) { status("Photo links must use HTTPS.", true); return; }
    const number = fields.get("shirt_number");
    const record = { full_name: String(fields.get("full_name")).trim(), shirt_number: number ? Number(number) : null, position: String(fields.get("position")).trim(), photo_url: image || null, active: fields.get("active") === "on" };
    if (fields.get("id")) record.id = fields.get("id");
    const { error } = await client.from("squad").upsert(record).select();
    if (error) { status(`Could not save player: ${error.message}`, true); return; }
    resetForm("player"); status("Player saved."); await loadContent();
  });
  $("#news-list").addEventListener("click", async event => {
    const edit = event.target.closest("[data-edit-news]"), remove = event.target.closest("[data-delete-news]");
    if (edit) editNews(edit.dataset.editNews);
    if (remove && confirm("Delete this news story? This cannot be undone.")) {
      const { error } = await client.from("news").delete().eq("id", remove.dataset.deleteNews);
      if (error) status(`Could not delete story: ${error.message}`, true); else { status("News story deleted."); await loadContent(); }
    }
  });
  $("#player-list").addEventListener("click", async event => {
    const edit = event.target.closest("[data-edit-player]"), remove = event.target.closest("[data-delete-player]");
    if (edit) editPlayer(edit.dataset.editPlayer);
    if (remove && confirm("Delete this player from the squad? This cannot be undone.")) {
      const { error } = await client.from("squad").delete().eq("id", remove.dataset.deletePlayer);
      if (error) status(`Could not delete player: ${error.message}`, true); else { status("Player deleted."); await loadContent(); }
    }
  });
  if (!client) { status("Supabase is not configured. Check supabase-config.js.", true, "#login-status"); }
  else client.auth.getSession().then(({ data, error }) => {
    if (error || !data.session) return;
    if (adminUser(data.session.user)) showWorkspace(data.session.user);
    else { client.auth.signOut(); status("This account is not authorized as a content admin.", true, "#login-status"); }
  });
})();
