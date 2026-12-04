(() => {
  "use strict";
  const NEWS_PER_PAGE = 6;
  const PHOTOS_PER_PAGE = 12;
  const app = document.querySelector("#app");
  const nav = document.querySelector("#nav");
  const config = window.SUPABASE_CONFIG;
  const client = config && window.supabase?.createClient ? window.supabase.createClient(config.url, config.key) : null;
  let gallery = [];
  let galleryLoaded = false;
  let newsPage = 1;
  let photoPage = 1;
  let route = "";

  const escape = value => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const pageControls = (current, total, kind) => {
    const count = Math.ceil(total / (kind === "news" ? NEWS_PER_PAGE : PHOTOS_PER_PAGE));
    if (count < 2) return "";
    return `<nav class="public-pagination" aria-label="${kind === "news" ? "News" : "Gallery"} pages"><button class="button dark" data-public-page="${kind}" data-page="${current - 1}" ${current <= 1 ? "disabled" : ""}>Previous</button><span>Page ${current} of ${count}</span><button class="button dark" data-public-page="${kind}" data-page="${current + 1}" ${current >= count ? "disabled" : ""}>Next</button></nav>`;
  };

  function ensureGalleryLink() {
    if (!nav || nav.querySelector('a[href="#gallery"]')) return;
    const link = document.createElement("a");
    link.href = "#gallery"; link.textContent = "Gallery";
    const partners = nav.querySelector('a[href="#partners"]');
    nav.insertBefore(link, partners || null);
  }

  function paginateNews() {
    const grid = app.querySelector(".news-grid");
    if (!grid) return;
    const cards = [...grid.children];
    const totalPages = Math.max(1, Math.ceil(cards.length / NEWS_PER_PAGE));
    newsPage = Math.min(Math.max(1, newsPage), totalPages);
    cards.forEach((card, index) => { card.hidden = index < (newsPage - 1) * NEWS_PER_PAGE || index >= newsPage * NEWS_PER_PAGE; });
    let controls = grid.nextElementSibling;
    if (!controls?.classList.contains("public-pagination")) {
      controls = document.createElement("div");
      grid.after(controls);
    }
    controls.className = "public-pagination-wrap";
    controls.innerHTML = pageControls(newsPage, cards.length, "news");
  }

  function currentGallery() {
    if (gallery.length) return gallery;
    return typeof GALLERY !== "undefined" ? GALLERY.map(item => ({ image_url: item.f, caption: item.a })) : [];
  }

  function renderGallery() {
    if ((location.hash || "#home") !== "#gallery") return;
    ensureGalleryLink();
    const items = currentGallery();
    const totalPages = Math.max(1, Math.ceil(items.length / PHOTOS_PER_PAGE));
    photoPage = Math.min(Math.max(1, photoPage), totalPages);
    const visible = items.slice((photoPage - 1) * PHOTOS_PER_PAGE, photoPage * PHOTOS_PER_PAGE);
    app.innerHTML = `<div class="toolbar"><div class="container"><h1>Gallery</h1><p>Matchday, training and club moments.</p></div></div><section><div class="container reveal"><div class="gallery public-gallery">${visible.map(item => `<figure><img src="${escape(item.image_url)}" alt="${escape(item.caption)}" loading="lazy"><figcaption>${escape(item.caption)}</figcaption></figure>`).join("") || '<p class="empty-state">No gallery photos have been published yet.</p>'}</div>${pageControls(photoPage, items.length, "gallery")}</div></section>`;
    app.querySelectorAll(".reveal").forEach(el => el.classList.add("visible"));
  }

  async function loadGallery() {
    if (!client) { galleryLoaded = true; return; }
    const { data, error } = await client.from("gallery").select("id,image_url,caption").eq("published", true).order("created_at", { ascending: false });
    if (!error && data?.length) gallery = data;
    else if (error) console.warn("Live gallery unavailable; showing the saved site gallery.", error);
    galleryLoaded = true;
    if ((location.hash || "#home") === "#gallery") renderGallery();
  }

  function update() {
    const currentRoute = (location.hash || "#home").slice(1);
    if (route !== currentRoute) {
      route = currentRoute;
      newsPage = 1; photoPage = 1;
    }
    ensureGalleryLink();
    if (currentRoute === "gallery") {
      if (galleryLoaded) renderGallery();
      return;
    }
    if (currentRoute === "news") setTimeout(paginateNews, 0);
  }

  document.addEventListener("click", event => {
    const button = event.target.closest("[data-public-page]");
    if (!button || button.disabled) return;
    const page = Number(button.dataset.page);
    if (button.dataset.publicPage === "news") { newsPage = page; paginateNews(); }
    else { photoPage = page; renderGallery(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  });
  window.addEventListener("hashchange", update);
  new MutationObserver(ensureGalleryLink).observe(nav, { childList: true });
  update();
  loadGallery();
})();
