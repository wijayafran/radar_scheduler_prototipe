// Load only the approved static captures, retaining their cards and sample controls.
const capturePages = ["monitor", "monitor-toll", "monitor-accounts", "monitor-nava", "monitor-launch"];
const countFormat = new Intl.NumberFormat("en-GB");
const formatCount = value => value === null ? "—" : countFormat.format(value);

function createLayoutSections(detail, capture) {
  const [header, metrics, third, sources, bottom, ...unexpected] = detail.children;
  const [posts, operations, ...extraCards] = bottom?.children ?? [];
  const full = capture === "monitor";
  if (!header?.matches(".ihead") || !metrics?.matches(".kpis") || unexpected.length || extraCards.length
      || (full
        ? !third?.matches(".g2") || !sources?.matches(".card") || !bottom?.matches(".g2e") || !posts || !operations
        : !third?.matches(".card") || sources || bottom)) {
    throw new Error("Unexpected Monitor capture layout");
  }

  const nav = document.createElement("nav");
  nav.className = "monitor-section-nav";
  nav.setAttribute("aria-label", "Monitor sections");
  const groups = [
    ["overview", "Topic Overview", [header, ...(full ? [] : [third])]],
    ["metrics", "Metrics", [metrics]],
    ["trends", "Trends", full ? [third] : []],
    ["sources", "Sources & Posts", full ? [sources, posts] : []],
    ["operations", "Operations", full ? [operations] : []],
  ];
  const filtered = {};
  const sections = groups.map(([key, label, cards]) => {
    const link = document.createElement("a");
    link.href = "#legacy-" + key;
    link.textContent = label;
    nav.append(link);

    const section = document.createElement("section");
    section.id = "legacy-" + key;
    section.className = "legacy-panel monitor-section";
    section.tabIndex = -1;
    const heading = document.createElement("h2");
    heading.id = "legacy-heading-" + key;
    heading.className = "monitor-section-heading";
    heading.textContent = label;
    section.setAttribute("aria-labelledby", heading.id);
    filtered[key] = document.createElement("div");
    filtered[key].className = "card legacy-filtered";
    section.append(heading, filtered[key]);

    if (cards.length) {
      const reference = document.createElement("div");
      reference.className = "legacy-capture";
      const note = document.createElement("p");
      note.className = "legacy-note legacy-capture-label";
      note.textContent = "Original sample snapshot · fixed values";
      reference.append(note, ...cards);
      for (const table of reference.querySelectorAll(".scroll-x")) {
        table.tabIndex = 0;
        table.setAttribute("role", "region");
        table.setAttribute("aria-label", table.closest(".card").querySelector("h2").textContent);
      }
      section.append(reference);
    }
    return section;
  });
  detail.replaceChildren(...sections);
  return { nav, filtered };
}

function formatSampleScore(score) {
  return score === null ? "—" : (score > 0 ? "+" : "") + score.toFixed(1);
}

function sampleFacts(pairs) {
  const list = document.createElement("dl");
  list.className = "legacy-facts";
  for (const [name, value, metric] of pairs) {
    const item = document.createElement("div");
    const term = document.createElement("dt");
    const description = document.createElement("dd");
    term.textContent = name;
    description.textContent = value;
    if (metric) description.dataset.metric = metric;
    item.append(term, description);
    list.append(item);
  }
  return list;
}

function sampleText(text, className = "legacy-note") {
  const paragraph = document.createElement("p");
  paragraph.className = className;
  paragraph.textContent = text;
  return paragraph;
}

function renderFilteredLayout(panels, scope) {
  const { issue, rows, totals, daily } = RadarMonitor.select(scope);
  const sourceCounts = new Map();
  for (const row of rows) sourceCounts.set(row.source, (sourceCounts.get(row.source) ?? 0) + 1);
  const empty = "No sample content matches these filters.";
  const overview = rows.length
    ? formatCount(rows.length) + " matching items across " + formatCount(sourceCounts.size) + " platforms and publishers."
    : empty;
  panels.overview.replaceChildren(sampleText("Filtered sample · " + issue.name, "legacy-filter-title"), sampleText(overview));
  panels.metrics.replaceChildren(sampleText("Filtered sample metrics", "legacy-filter-title"), sampleFacts([
    ["Content", formatCount(totals.total), "total"],
    ["Impressions", formatCount(totals.impressions), "impressions"],
    ["Engagement", formatCount(totals.engagement), "engagement"],
    ["Net sentiment", formatSampleScore(totals.score), "score"],
  ]));
  if (!rows.length) panels.metrics.append(sampleText(empty));

  const dailyValues = document.createElement("details");
  const dailySummary = document.createElement("summary");
  dailySummary.textContent = "Daily sample values";
  const dailyList = sampleFacts(daily.map(day => [
    RadarMonitor.dateLabel(day.date),
    formatCount(day.total) + " items · " + formatCount(day.impressions) + " impressions",
  ]));
  dailyValues.append(dailySummary, dailyList);
  panels.trends.replaceChildren(sampleText("Filtered daily content and impressions", "legacy-filter-title"), rows.length ? dailyValues : sampleText(empty));

  panels.sources.replaceChildren(sampleText("Filtered sample sources and content", "legacy-filter-title"));
  if (rows.length) {
    const groups = [...sourceCounts].sort((a, b) => b[1] - a[1]);
    panels.sources.append(sampleFacts(groups.map(([name, count]) => [RadarMonitor.sourceName(name), formatCount(count)])));
    const context = RadarMonitor.scopeLabels(scope).join(" · ");
    const recent = [...rows].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    panels.sources.append(sampleText("Recent matching items", "legacy-filter-title"));
    for (const row of recent) {
      const disclosure = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = row.title;
      disclosure.append(summary, sampleText(context), sampleText([
        RadarMonitor.sourceName(row.source), RadarMonitor.dateLabel(row.date), row.topic, row.sentiment,
      ].join(" · ")));
      panels.sources.append(disclosure);
    }
  } else {
    panels.sources.append(sampleText(empty));
  }
  panels.operations.replaceChildren(
    sampleText("Sample collection unavailable", "legacy-filter-title"),
    sampleText("Collectors, alert rules and batch status are captured examples. Live collection and notification delivery are unavailable."),
  );
}

async function loadMonitorLayout() {
  const search = new URLSearchParams(location.search);
  const requested = search.get("issue");
  const capture = capturePages.includes(requested) ? requested : capturePages[0];
  const captureUrl = "./" + capture + ".html";
  document.querySelector("#layout-fallback").href = captureUrl;

  const response = await fetch(captureUrl, { redirect: "error" });
  if (!response.ok) throw new Error("Monitor capture is unavailable");
  const captured = new DOMParser().parseFromString(await response.text(), "text/html");
  const app = captured.querySelector(".app");
  const main = app?.querySelector(".main");
  const detail = app?.querySelector("#issueDetail");
  const issueList = app?.querySelector("#issueList");
  if (!main || !detail || !issueList) throw new Error("Monitor capture is missing its issue sections");

  const { nav, filtered } = createLayoutSections(detail, capture);
  const toolbar = document.createElement("div");
  const filterHost = document.createElement("div");
  toolbar.className = "monitor-toolbar";
  filterHost.className = "monitor-filter-host";
  toolbar.append(filterHost, nav);
  detail.closest(".mon").before(toolbar);
  main.id = "monitor-main";
  main.tabIndex = -1;
  main.querySelector("#vTitle").textContent = "Topic & Keyword Analysis";
  main.querySelector("#vCrumb").textContent = search.get("view") === "alerts"
    ? "Alert & Notification · captured operations" : "Monitored topics · Sample Mode";
  if (search.get("view") === "alerts") {
    main.querySelector("#vTitle").textContent = "Alert & Notification";
    WorkspaceSettings.showAlert(filtered.operations);
  }
  main.querySelector("#issueHead .label").textContent = issueList.querySelectorAll("[data-review]").length + " captured topics";
  main.querySelector("#addIssue").textContent = "Register topic";
  const batchHeadline = detail.querySelector(".batch .bt b");
  if (batchHeadline) batchHeadline.textContent = "Captured status · " + batchHeadline.textContent;

  const issues = window.RadarMonitorSample?.issues ?? [];
  const issue = issues.find(item => item.original === capture + ".html");
  let scope = issue && RadarMonitor.available ? RadarMonitor.initialScope(issue.id, search) : null;

  function openCapture(target, next = scope) {
    const params = new URLSearchParams({ issue: target });
    if (next) {
      params.set("from", next.start);
      params.set("to", next.end);
      for (const keyword of next.keywords) params.append("keyword", keyword);
      for (const source of next.sources) params.append("source", source);
    }
    location.href = "./monitor-tabbed.html?" + params;
  }

  let navigation;
  issueList.addEventListener("click", event => {
    const target = event.target.closest("[data-review]")?.dataset.review;
    if (!capturePages.includes(target)) return;
    event.stopPropagation();
    if (target !== capture) openCapture(target, scope && { ...scope, keywords: [] });
    else navigation.goTo("legacy-overview");
  });

  const loading = document.querySelector("#layout-loading");
  app.hidden = true;
  loading.after(app);
  try {
    const presentation = document.createElement("script");
    presentation.src = "./js/presentation.js";
    await new Promise((resolve, reject) => {
      presentation.addEventListener("load", resolve, { once: true });
      presentation.addEventListener("error", reject, { once: true });
      document.head.append(presentation);
    });
    attachCollectorReview(app);
    const { attachTopicDialog } = await import("./components/topic-dialog.js");
    attachTopicDialog(main.querySelector("#addIssue"), [...issueList.querySelectorAll(".issue[data-review]")]);

    let filters;
    if (scope) {
      filters = RadarMonitor.createFilters(filterHost, scope, next => {
        if (next.issue !== issue.id) {
          const nextIssue = issues.find(item => item.id === next.issue);
          openCapture(nextIssue.original.replace(/\.html$/, ""), next);
          return false;
        }
        scope = next;
        renderFilteredLayout(filtered, scope);
      });
      renderFilteredLayout(filtered, scope);
    } else {
      filterHost.append(sampleText("Sample filters could not load. The captured topic is available below."));
      for (const panel of Object.values(filtered)) panel.hidden = true;
    }
    loading.hidden = true;
    app.hidden = false;
    navigation = RadarMonitor.createSectionNavigation(main, toolbar, nav, { beforeNavigate: filters?.closeCompact });
    loading.remove();
  } catch (error) {
    loading.hidden = false;
    app.remove();
    throw error;
  }
}

loadMonitorLayout().catch(() => {
  const status = document.querySelector("#layout-status");
  if (status) status.textContent = "The layout review could not load. Open the original Monitor capture below.";
});
