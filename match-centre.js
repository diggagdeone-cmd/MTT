/* Present Match Centre fixtures and results as paginated tables (8 rows per page). */
(() => {
  "use strict";
  const PAGE_SIZE = 8;
  const root = document.getElementById("app");
  if (!root) return;

  function rowData(row, isResult) {
    const date = row.children[0]?.querySelector("strong")?.textContent?.trim() || "Date TBC";
    const time = row.children[0]?.querySelector(".muted")?.textContent?.trim() || (isResult ? "FT" : "Time TBC");
    const teams = row.querySelector(".match-teams");
    let teamText = teams?.textContent?.replace(/\s+/g, " ").trim() || row.textContent.replace(/\s+/g, " ").trim();
    const result = row.querySelector(".result")?.textContent?.trim() || row.querySelector(".match-score")?.textContent?.trim() || "";
    if (result && !teamText.includes(result)) teamText = `${teamText} ${result}`.trim();
    return {date, teams:teamText, time};
  }

  function enhancePanel(panel, isResult) {
    if (panel.dataset.matchTableReady === "true") return;
    const sourceRows = [...panel.querySelectorAll(".match-row")];
    if (!sourceRows.length) return;
    const records = sourceRows.map(row => rowData(row, isResult));
    const table = document.createElement("table");
    table.className = "match-table";
    table.setAttribute("aria-label", isResult ? "Match results" : "Upcoming fixtures");
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    ["Date", "Teams", isResult ? "Result" : "Time"].forEach(label => {
      const th = document.createElement("th");
      th.scope = "col";
      th.textContent = label;
      headerRow.append(th);
    });
    head.append(headerRow);
    const body = document.createElement("tbody");
    table.append(head, body);

    const wrapper = document.createElement("div");
    wrapper.className = "match-table-wrap";
    wrapper.append(table);
    const pagination = document.createElement("nav");
    pagination.className = "match-pagination";
    pagination.setAttribute("aria-label", isResult ? "Results pages" : "Fixture pages");
    const previous = document.createElement("button");
    previous.type = "button";
    previous.textContent = "Previous";
    const status = document.createElement("span");
    status.dataset.pageStatus = "";
    status.setAttribute("aria-live", "polite");
    const next = document.createElement("button");
    next.type = "button";
    next.textContent = "Next";
    pagination.append(previous, status, next);

    let page = 0;
    const pages = Math.ceil(records.length / PAGE_SIZE);
    function drawPage() {
      const start = page * PAGE_SIZE;
      body.replaceChildren(...records.slice(start, start + PAGE_SIZE).map(record => {
        const tr = document.createElement("tr");
        [record.date, record.teams, record.time].forEach(value => {
          const td = document.createElement("td");
          td.textContent = value;
          tr.append(td);
        });
        return tr;
      }));
      previous.disabled = page === 0;
      next.disabled = page >= pages - 1;
      status.textContent = `Page ${page + 1} of ${pages}`;
    }
    previous.addEventListener("click", () => { if (page > 0) { page--; drawPage(); } });
    next.addEventListener("click", () => { if (page < pages - 1) { page++; drawPage(); } });
    drawPage();
    panel.replaceChildren(wrapper, ...(pages > 1 ? [pagination] : []));
    panel.dataset.matchTableReady = "true";
  }

  function enhance() {
    const fixtures = root.querySelector("#panel-fixtures");
    const results = root.querySelector("#panel-results");
    if (fixtures) enhancePanel(fixtures, false);
    if (results) enhancePanel(results, true);
  }

  enhance();
  const observer = new MutationObserver(enhance);
  observer.observe(root, {childList:true, subtree:true});
})();
