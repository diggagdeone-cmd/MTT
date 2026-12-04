(() => {
  "use strict";
  const app = document.querySelector("#app");
  if (!app) return;

  function removeHomePartnersSection() {
    if ((location.hash || "#home") !== "#home") return;
    app.querySelectorAll("h2").forEach(heading => {
      if (heading.textContent.trim().toLowerCase() === "our partners") {
        heading.closest("section")?.remove();
      }
    });
  }

  new MutationObserver(removeHomePartnersSection).observe(app, { childList: true, subtree: true });
  removeHomePartnersSection();
  window.addEventListener("hashchange", removeHomePartnersSection);
})();
