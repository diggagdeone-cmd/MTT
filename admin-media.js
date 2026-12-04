(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  const PAGE_SIZE = 8;
  let galleryItems = [];
  let newsPage = 1;
  let galleryPage = 1;
  let uploading = false;

  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const setStatus = (message, isError = false) => {
    const el = $("#workspace-status");
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("error", isError);
  };
  const pages = (total, current, action) => {
    const count = Math.ceil(total / PAGE_SIZE);
    if (count < 2) return "";
    return `<nav class="cms-pagination" aria-label="List pages"><button class="button secondary small" type="button" data-page-action="${action}" data-page="${current - 1}" ${current <= 1 ? "disabled" : ""}>Previous</button><span>Page ${current} of ${count} · ${total} items</span><button class="button secondary small" type="button" data-page-action="${action}" data-page="${current + 1}" ${current >= count ? "disabled" : ""}>Next</button></nav>`;
  };

  function paginateList(list, page, action) {
    if (!list) return;
    const items = [...list.querySelectorAll(":scope > .item")];
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    page = Math.min(Math.max(1, page), totalPages);
    items.forEach((item, index) => { item.hidden = index < (page - 1) * PAGE_SIZE || index >= page * PAGE_SIZE; });
    let nav = list.nextElementSibling;
    if (!nav?.classList.contains("cms-pagination")) {
      nav = document.createElement("div");
      nav.className = "cms-pagination-wrap";
      list.after(nav);
    }
    nav.innerHTML = pages(items.length, page, action);
  }

  async function loadGallery() {
    if (!client) return;
    const { data, error } = await client.from("gallery").select("id,image_url,caption,published,created_at").order("created_at", { ascending: false });
    if (error) {
      galleryItems = [];
      $("#gallery-list").innerHTML = `<p class="empty">Could not load gallery. Run <code>supabase/gallery.sql</code> in the project's SQL Editor first. Details: ${escape(error.message)}</p>`;
      return;
    }
    galleryItems = data || [];
    renderGallery();
  }

  function renderGallery() {
    const list = $("#gallery-list");
    if (!list) return;
    if (!galleryItems.length) {
      list.innerHTML = '<p class="empty">No gallery photos yet. Choose “Add photo” to publish the first one.</p>';
      paginateList(list, 1, "gallery");
      return;
    }
    list.innerHTML = galleryItems.map(item => `<article class="item gallery-admin-item"><img class="gallery-admin-thumb" src="${escape(item.image_url)}" alt=""><div class="item-copy"><span class="pill ${item.published ? "published" : "draft"}">${item.published ? "Published" : "Draft"}</span><h3>${escape(item.caption)}</h3></div><div class="item-actions"><button class="button small secondary" type="button" data-edit-gallery="${escape(item.id)}">Edit</button><button class="button small danger" type="button" data-delete-gallery="${escape(item.id)}">Delete</button></div></article>`).join("");
    paginateList(list, galleryPage, "gallery");
  }

  function uploadField(form, inputId, label) {
    const urlInput = $(inputId);
    if (!urlInput || !urlInput.parentElement || urlInput.dataset.uploadAdded) return;
    urlInput.dataset.uploadAdded = "true";
    const wrapper = document.createElement("div");
    wrapper.className = "upload-field";
    const file = document.createElement("input");
    file.type = "file"; file.accept = "image/*"; file.setAttribute("aria-label", label); file.dataset.cmsUpload = "true";
    const note = document.createElement("small"); note.className = "muted"; note.textContent = "Or choose a photo from your device (max 5 MB).";
    urlInput.insertAdjacentElement("afterend", wrapper);
    wrapper.append(file, note);
    file.addEventListener("change", async () => {
      const image = file.files?.[0];
      if (!image) return;
      const url = await uploadImage(image);
      if (url) urlInput.value = url;
      file.value = "";
    });
  }

  async function uploadImage(file) {
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setStatus("Choose an image smaller than 5 MB.", true); return "";
    }
    if (!client) { setStatus("Supabase is not configured.", true); return ""; }
    uploading = true;
    setStatus("Uploading photo…");
    const extension = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
    const { error } = await client.storage.from("site-gallery").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
    uploading = false;
    if (error) {
      setStatus(`Photo upload failed: ${error.message}. Run supabase/gallery.sql and try again.`, true); return "";
    }
    const { data } = client.storage.from("site-gallery").getPublicUrl(path);
    setStatus("Photo uploaded. Save the form to publish it.");
    return data.publicUrl;
  }

  function resetGalleryForm() {
    const form = $("#gallery-form");
    form.reset(); form.elements.id.value = ""; form.hidden = true;
    $("#gallery-form-title").textContent = "Add a gallery photo";
    $("#gallery-image-preview").textContent = "";
  }
  function editGallery(id) {
    const item = galleryItems.find(photo => photo.id === id);
    if (!item) return;
    const form = $("#gallery-form");
    form.hidden = false;
    form.elements.id.value = item.id;
    form.elements.caption.value = item.caption;
    form.elements.image_url.value = item.image_url;
    form.elements.published.checked = item.published;
    $("#gallery-form-title").textContent = "Edit gallery photo";
    $("#gallery-image-preview").innerHTML = `<img class="gallery-form-preview" src="${escape(item.image_url)}" alt="Current photo preview">`;
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function install() {
    const workspace = $("#workspace");
    if (!workspace || workspace.dataset.mediaEnhancements === "true") return;
    workspace.dataset.mediaEnhancements = "true";
    uploadField($("#news-form"), "#news-image", "Upload a news photo");
    uploadField($("#player-form"), "#player-photo", "Upload a player photo");

    const newsList = $("#news-list");
    if (newsList) new MutationObserver(() => { newsPage = Math.min(newsPage, Math.max(1, Math.ceil(newsList.querySelectorAll(":scope > .item").length / PAGE_SIZE))); paginateList(newsList, newsPage, "news"); }).observe(newsList, { childList: true });

    const tabs = document.querySelectorAll(".tabs .tab");
    tabs.forEach(tab => tab.addEventListener("click", () => {
      const galleryActive = tab.dataset.panel === "gallery-panel";
      $("#gallery-panel").hidden = !galleryActive;
      if (galleryActive) loadGallery();
    }));
    document.querySelectorAll("[data-cancel]").forEach(button => {
      if (button.dataset.cancel === "gallery") button.addEventListener("click", resetGalleryForm);
    });
    $("#new-gallery").addEventListener("click", () => {
      resetGalleryForm();
      const form = $("#gallery-form"); form.hidden = false;
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    $("#gallery-image-file").addEventListener("change", async event => {
      const file = event.target.files?.[0];
      if (!file) return;
      const url = await uploadImage(file);
      if (url) {
        $("#gallery-image-url").value = url;
        $("#gallery-image-preview").innerHTML = `<img class="gallery-form-preview" src="${escape(url)}" alt="Selected photo preview">`;
      }
      event.target.value = "";
    });
    $("#gallery-form").addEventListener("submit", async event => {
      event.preventDefault();
      if (uploading) { setStatus("Please wait for the photo upload to finish.", true); return; }
      const form = event.currentTarget;
      const image = form.elements.image_url.value.trim();
      if (!/^https:\/\//i.test(image)) { setStatus("Add a photo by uploading it or entering a public HTTPS image URL.", true); return; }
      const record = { caption: form.elements.caption.value.trim(), image_url: image, published: form.elements.published.checked };
      if (form.elements.id.value) record.id = form.elements.id.value;
      const { error } = await client.from("gallery").upsert(record);
      if (error) { setStatus(`Could not save gallery photo: ${error.message}`, true); return; }
      resetGalleryForm(); setStatus("Gallery photo saved."); await loadGallery();
    });
    $("#gallery-list").addEventListener("click", async event => {
      const edit = event.target.closest("[data-edit-gallery]");
      const remove = event.target.closest("[data-delete-gallery]");
      if (edit) editGallery(edit.dataset.editGallery);
      if (remove && confirm("Delete this gallery photo? This cannot be undone.")) {
        const { error } = await client.from("gallery").delete().eq("id", remove.dataset.deleteGallery);
        if (error) setStatus(`Could not delete photo: ${error.message}`, true);
        else { setStatus("Gallery photo deleted."); await loadGallery(); }
      }
    });
    document.addEventListener("click", event => {
      const button = event.target.closest("[data-page-action]");
      if (!button || button.disabled) return;
      const page = Number(button.dataset.page);
      if (button.dataset.pageAction === "news") {
        newsPage = page; paginateList(newsList, newsPage, "news");
      } else {
        galleryPage = page; paginateList($("#gallery-list"), galleryPage, "gallery");
      }
    });
    new MutationObserver(() => {
      uploadField($("#news-form"), "#news-image", "Upload a news photo");
      uploadField($("#player-form"), "#player-photo", "Upload a player photo");
    }).observe(workspace, { childList: true, subtree: true });
    paginateList(newsList, newsPage, "news");
    loadGallery();
  }

  const readyTimer = setInterval(() => {
    if ($("#workspace") && $("#gallery-panel")) { clearInterval(readyTimer); install(); }
  }, 50);
})();
