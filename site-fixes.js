/* Small, isolated enhancements for content that the original renderer omitted. */
(() => {
  "use strict";
  const app = document.getElementById("app");
  if (!app) return;

  const escapeText = value => String(value ?? "");
  const safeImageURL = value => {
    const raw = String(value ?? "").trim();
    if (!raw) return "";
    try {
      const parsed = new URL(raw, window.location.href);
      return parsed.protocol === "https:" || parsed.origin === window.location.origin ? parsed.href : "";
    } catch (_) { return ""; }
  };
  const currentPage = () => (window.location.hash || "#home").slice(1);
  const newsDate = value => {
    const date = new Date(`${value || ""}T12:00:00`);
    return Number.isNaN(date.getTime()) ? "Date TBC" : date.toLocaleDateString("en-GB", {day:"numeric", month:"short", year:"numeric"});
  };

  function removeHomePartners() {
    if (currentPage() !== "home") return;
    for (const heading of app.querySelectorAll("h2")) {
      if (heading.textContent.trim().toLowerCase() === "our partners") {
        heading.closest("section")?.remove();
      }
    }
  }

  function addAllHomeNews() {
    if (currentPage() !== "home" || !Array.isArray(window.D?.news)) return;
    const heading = [...app.querySelectorAll("h2")].find(node => node.textContent.trim().toLowerCase() === "latest news");
    const grid = heading?.parentElement?.querySelector(".news-grid") || heading?.closest("section")?.querySelector(".news-grid");
    if (!grid) return;

    window.D.news.forEach((item, index) => {
      if (grid.querySelector(`[data-news="${index}"]`)) return;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "card interactive news-card home-news-extra";
      button.dataset.news = String(index);
      button.setAttribute("aria-label", `Read: ${escapeText(item.t)}`);

      const imageWrap = document.createElement("span");
      imageWrap.className = "news-image";
      const imageURL = safeImageURL(item.img);
      if (imageURL) {
        const image = document.createElement("img");
        image.className = "photo";
        image.src = imageURL;
        image.alt = escapeText(item.t || "Masters FC news");
        image.loading = "lazy";
        imageWrap.append(image);
      }
      const copy = document.createElement("span");
      copy.className = "news-copy";
      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = escapeText(item.cat || "News");
      const title = document.createElement("strong");
      title.className = "news-title";
      title.textContent = escapeText(item.t || "Club update");
      const date = document.createElement("span");
      date.className = "muted";
      date.textContent = newsDate(item.d);
      copy.append(badge, title, date);
      button.append(imageWrap, copy);
      button.addEventListener("click", () => openNews(item));
      grid.append(button);
    });
  }

  function openNews(item) {
    const dialog = document.getElementById("dlg");
    if (!dialog) return;
    dialog.replaceChildren();
    const close = document.createElement("button");
    close.type = "button";
    close.className = "button dark";
    close.dataset.close = "";
    close.textContent = "Close";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = escapeText(item.cat || "News");
    const heading = document.createElement("h2");
    heading.id = "dialog-title";
    heading.className = "subheading";
    heading.textContent = escapeText(item.t || "Club update");
    const date = document.createElement("p");
    date.className = "muted";
    date.textContent = newsDate(item.d);
    const body = document.createElement("p");
    body.textContent = escapeText(item.b || "");
    dialog.append(close, badge, heading, date, body);
    if (typeof dialog.showModal === "function") dialog.showModal();
  }

  function showNextMatchArtwork() {
    if (currentPage() !== "home" || !Array.isArray(window.D?.upcoming)) return;
    const match = [...window.D.upcoming].sort((a, b) => String(a.d || "").localeCompare(String(b.d || "")))[0];
    if (!match) return;
    const artwork = safeImageURL(match.artwork || match.artwork_url || match.image || match.image_url || match.photo || match.photo_url);
    if (!artwork) return;

    const badge = [...app.querySelectorAll(".badge")].find(node => node.textContent.trim().toLowerCase() === "next fixture");
    const card = badge?.closest("article.card") || badge?.closest(".card");
    if (!card) return;
    let image = card.querySelector(":scope > .match-artwork");
    if (!image) {
      image = document.createElement("img");
      image.className = "match-artwork";
      image.alt = `Artwork for ${escapeText(match.opp || "the next match")}`;
      image.loading = "eager";
      card.insertBefore(image, card.firstChild);
    }
    if (image.src !== artwork) image.src = artwork;
  }

  function enhance() {
    removeHomePartners();
    addAllHomeNews();
    showNextMatchArtwork();
  }

  enhance();
  const observer = new MutationObserver(enhance);
  observer.observe(app, {childList:true, subtree:true});
  window.addEventListener("hashchange", () => window.setTimeout(enhance, 0));
})();
