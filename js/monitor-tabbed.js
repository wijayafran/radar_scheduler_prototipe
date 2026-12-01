// Load only the approved static captures. The body and its original controls
// stay intact while their layout containers become shared tab panels.
const capturePages = ["monitor", "monitor-toll", "monitor-accounts", "monitor-nava", "monitor-launch"];

function createLayoutTabs(detail, issue) {
  const [header, metrics, third, sources, bottom, ...unexpected] = detail.children;
  const [posts, operations, ...extraCards] = bottom?.children ?? [];
  if (!header?.matches(".ihead") || !metrics?.matches(".kpis") || unexpected.length || extraCards.length
      || (issue === "monitor"
        ? !third?.matches(".g2") || !sources?.matches(".card") || !bottom?.matches(".g2e") || !posts || !operations
        : !third?.matches(".card") || sources || bottom)) {
    throw new Error("Unexpected Monitor capture layout");
  }

  const groups = [
    ["overview", "Issue Overview", [header, ...(issue === "monitor" ? [] : [third])]],
    ["metrics", "Metrics", [metrics]],
  ];
  if (issue === "monitor") {
    for (const card of [sources, posts]) {
      const tableRegion = card.querySelector(".scroll-x");
      if (!tableRegion) continue;
      tableRegion.tabIndex = 0;
      tableRegion.setAttribute("role", "region");
      tableRegion.setAttribute("aria-label", card.querySelector("h2").textContent);
    }
    groups.push(
      ["trends", "Trends", [third]],
      ["sources", "Sources & Posts", [sources, posts]],
      ["operations", "Operations", [operations]],
    );
  }

  const tabs = document.createElement("div");
  tabs.className = "ui-tabs legacy-tabs";
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Monitor layout sections");

  const panels = groups.map(([key, label, cards]) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.id = "legacy-tab-" + key;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "legacy-" + key);
    tab.textContent = label;
    tabs.append(tab);

    const panel = document.createElement("section");
    panel.id = "legacy-" + key;
    panel.className = "legacy-panel";
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    panel.append(...cards);
    return panel;
  });
  detail.replaceChildren(tabs, ...panels);
  return tabs;
}

async function loadMonitorLayout() {
  const requested = new URLSearchParams(location.search).get("issue");
  const issue = capturePages.includes(requested) ? requested : capturePages[0];
  const captureUrl = "./" + issue + ".html";
  document.querySelector("#layout-fallback").href = captureUrl;

  const response = await fetch(captureUrl, { redirect: "error" });
  if (!response.ok) throw new Error("Monitor capture is unavailable");
  const captured = new DOMParser().parseFromString(await response.text(), "text/html");
  const app = captured.querySelector(".app");
  const detail = app?.querySelector("#issueDetail");
  const issueList = app?.querySelector("#issueList");
  if (!detail || !issueList) throw new Error("Monitor capture is missing its issue sections");

  const tabs = createLayoutTabs(detail, issue);
  issueList.addEventListener("click", event => {
    const target = event.target.closest("[data-review]")?.dataset.review;
    if (!capturePages.includes(target)) return;
    event.stopPropagation();
    location.href = "./monitor-tabbed.html?issue=" + target;
  });

  const loading = document.querySelector("#layout-loading");
  app.hidden = true;
  loading.after(app);
  try {
    // The shared captured-page script needs the assembled DOM at startup.
    const presentation = document.createElement("script");
    presentation.src = "./js/presentation.js";
    await new Promise((resolve, reject) => {
      presentation.addEventListener("load", resolve, { once: true });
      presentation.addEventListener("error", reject, { once: true });
      document.head.append(presentation);
    });
    createTabs(tabs);
    attachCollectorReview(app);
    loading.remove();
    app.hidden = false;
  } catch (error) {
    app.remove();
    throw error;
  }
}

loadMonitorLayout().catch(() => {
  document.querySelector("#layout-status").textContent = "The layout review could not load. Open the original Monitor capture below.";
});
