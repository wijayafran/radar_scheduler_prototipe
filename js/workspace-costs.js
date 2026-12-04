(() => {
  const view = document.querySelector("#v-costs");
  const main = view.closest(".main");
  const [summary, trend, platform, controls, news, allowance, sources, history] = view.children;
  const [spendChart, budgetPolicy] = trend?.children ?? [];
  if (!summary?.matches(".ckpis") || !trend?.matches(".g2") || !platform?.matches("#platBudget")
      || !controls?.matches("#costControls") || !news?.matches("#newsLine") || !allowance?.matches("#freeAllow")
      || !sources?.querySelector("table") || !history?.querySelector("table")
      || !spendChart?.querySelector(".chart") || !budgetPolicy?.querySelector("#editPolicy")) return;

  const groups = [
    ["overview", "Overview", [summary, spendChart]],
    ["history", "Runs & Batches", [history]],
    ["breakdown", "Cost Breakdown", [sources]],
    ["budget", "Budget & Limits", [budgetPolicy, platform, controls, news, allowance]],
  ];
  const toolbar = document.createElement("div");
  toolbar.className = "monitor-toolbar";
  const scope = document.createElement("p");
  scope.className = "costs-scope";
  scope.textContent = "Sample Mode · captured costs";
  const nav = document.createElement("nav");
  nav.className = "monitor-section-nav";
  nav.setAttribute("aria-label", "Run & Cost sections");
  toolbar.append(scope, nav);

  const sections = groups.map(([key, label, nodes]) => {
    const section = document.createElement("section");
    section.id = "costs-" + key;
    section.className = "costs-section monitor-section";
    section.tabIndex = -1;
    const heading = document.createElement("h2");
    heading.id = section.id + "-heading";
    heading.className = "monitor-section-heading";
    heading.textContent = label;
    section.setAttribute("aria-labelledby", heading.id);
    section.append(heading, ...nodes);
    for (const table of section.querySelectorAll(".scroll-x")) {
      table.tabIndex = 0;
      table.setAttribute("role", "region");
      table.setAttribute("aria-label", table.closest(".card").querySelector("h2").textContent);
    }

    const link = document.createElement("a");
    link.href = "#" + section.id;
    link.textContent = label;
    nav.append(link);
    return section;
  });

  const shortcuts = document.createElement("nav");
  shortcuts.className = "costs-shortcuts";
  shortcuts.setAttribute("aria-label", "Run & Cost shortcuts");
  const links = document.createElement("ul");
  const descriptions = {
    history: "Review collector executions and batches.",
    breakdown: "See spending by source.",
    budget: "Review caps, policies and auto-throttle.",
  };
  for (const [key, label] of groups.slice(1)) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "#costs-" + key;
    const title = document.createElement("strong");
    const description = document.createElement("span");
    title.id = "costs-shortcut-" + key;
    description.id = title.id + "-description";
    title.textContent = label;
    description.textContent = descriptions[key];
    link.setAttribute("aria-labelledby", title.id);
    link.setAttribute("aria-describedby", description.id);
    link.append(title, description);
    item.append(link);
    links.append(item);
  }
  shortcuts.append(links);
  sections[0].firstElementChild.after(shortcuts);

  document.body.classList.add("monitor-review", "workspace-costs");
  trend.remove();
  view.prepend(toolbar, ...sections);
  const navigation = RadarMonitor.createSectionNavigation(main, toolbar, nav);
  shortcuts.addEventListener("click", event => {
    const link = event.target.closest("a");
    if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    navigation.goTo(link.hash.slice(1));
  });
})();
