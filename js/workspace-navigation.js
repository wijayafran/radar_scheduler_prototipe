(() => {
  const route = location.pathname.split("/").at(-1);
  const search = new URLSearchParams(location.search);
  const alertView = route === "monitor-tabbed.html" && search.get("view") === "alerts";
  const usdSettings = route === "settings-usd.html" || (route === "news-settings.html" && search.get("currency") === "usd");
  const items = {
    dashboard: { label: "Dashboard", href: "dashboard.html" },
    research: { label: "Live Research", href: "research.html" },
    analysis: { label: "Topic & Keyword Analysis", href: "monitor-tabbed.html" },
    management: { label: "Topic & Keyword Management", href: "monitor.html" },
    reports: { label: "Generate Report", href: "reports.html" },
    settings: { label: "API & NLP Config", href: usdSettings ? "settings-usd.html" : "settings.html" },
    news: { label: "News & Articles", href: usdSettings ? "news-settings.html?currency=usd" : "news-settings.html" },
    alerts: { label: "Alerts & Notifications", href: "alerts.html" },
    users: { label: "User Management", href: "users.html" },
    profile: { label: "User Profile", href: "profile.html" },
    costs: { label: "Run & Cost", href: "costs.html" },
  };
  const active = {
    "dashboard.html": "dashboard", "monitor-dashboard.html": "analysis", "monitor-tabbed.html": alertView ? "alerts" : "analysis",
    "reports.html": "reports", "news-settings.html": "news", "alerts.html": "alerts", "users.html": "users", "profile.html": "profile",
  }[route] ?? [
    ["research", /^research(?:-|\.html)/], ["management", /^monitor(?:-|\.html)/],
    ["settings", /^settings(?:-|\.html)/], ["costs", /^costs(?:-|\.html)/],
  ].find(([, pattern]) => pattern.test(route))?.[0];

  const iconPaths = {
    dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    monitoring: "M2 12h5l3-7 4 14 3-7h5",
    research: "M16.5 16.5 21 21 M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Z",
    analysis: "M4 4v16h16 M9 15v-3 M14 15V7 M19 15v-5",
    management: "M4 6h16 M4 12h16 M4 18h16 M8 4v4 M16 10v4 M10 16v4",
    reports: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6",
    "settings-group": "m10 3 4 0 1 3 3 1 3 2v4l-3 2-1 3-3 3h-4l-2-3-3-1-2-3v-4l3-2 1-3z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
    settings: "M6 6h12v12H6z M10 10h4v4h-4z M9 3v3 M15 3v3 M9 18v3 M15 18v3 M3 9h3 M3 15h3 M18 9h3 M18 15h3",
    news: "M3 5h15v14H5a2 2 0 0 1-2-2V5Z M18 9h3v8a2 2 0 0 1-2 2 M6 8h8 M6 12h3v4H6z M12 12h3 M12 16h3",
    alerts: "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5z M10 21h4",
    users: "M14 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z M4 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2 M17 5a3 3 0 0 1 0 6 M22 20v-2a5 5 0 0 0-3-4",
    profile: "M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2",
    costs: "M19 7c0 2-3 3-7 3S5 9 5 7s3-3 7-3 7 1 7 3Z M5 7v10c0 2 3 3 7 3s7-1 7-3V7 M5 12c0 2 3 3 7 3s7-1 7-3",
  };

  function addLabel(control, key, label) {
    const ns = "http://www.w3.org/2000/svg";
    const icon = document.createElementNS(ns, "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    icon.classList.add("radar-nav-icon");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", iconPaths[key]);
    icon.append(path);
    const text = document.createElement("span");
    text.textContent = label;
    control.append(icon, text);
  }

  function makeLink(key) {
    const link = document.createElement("a");
    link.href = "./" + items[key].href;
    link.dataset.workspaceRoute = key;
    if (key === "analysis") link.dataset.monitorReview = "";
    if (active === key) link.setAttribute("aria-current", "page");
    addLabel(link, key, items[key].label);
    return link;
  }

  function reveal(container, item) {
    if (!container.clientWidth) return;
    const strip = container.getBoundingClientRect();
    const target = item.getBoundingClientRect();
    const inset = 8;
    if (target.left < strip.left + inset) container.scrollLeft += target.left - strip.left - inset;
    else if (target.right > strip.right - inset) container.scrollLeft += target.right - strip.right + inset;
  }

  const menus = document.querySelectorAll(".app .rail .nav, .app .top .mobile-nav");
  if (!menus.length) return;
  const sheet = document.createElement("link");
  sheet.rel = "stylesheet";
  sheet.href = "./css/workspace-navigation.css";
  document.head.append(sheet);

  const settingsPages = ["settings", "news", "alerts", "users", "profile"];
  if (!alertView && settingsPages.includes(active)) {
    const navigation = document.createElement("nav");
    navigation.className = "settings-page-nav";
    navigation.setAttribute("aria-label", "Settings pages");
    navigation.append(...settingsPages.map(makeLink));
    document.querySelector(".app .top").append(navigation);
    const selected = navigation.querySelector('[aria-current="page"]');
    sheet.addEventListener("load", () => reveal(navigation, selected), { once: true });
  }

  const disclosures = new Map();
  let activeGroup;

  function setExpanded(id, expanded) {
    for (const { button, submenu } of disclosures.get(id)) {
      button.setAttribute("aria-expanded", String(expanded));
      submenu.hidden = !expanded;
    }
  }

  for (const menu of menus) {
    const mobile = menu.classList.contains("mobile-nav");
    const originalLinks = [...menu.querySelectorAll("a")];
    const priorFocus = originalLinks.indexOf(document.activeElement);
    const railProfile = menu.closest(".rail")?.querySelector(".rail-foot");
    if (railProfile?.matches("a[href='./profile.html']")) railProfile.removeAttribute("aria-current");

    function group(id, label, members) {
      const node = document.createElement("div");
      node.className = "radar-nav-group";
      node.setAttribute("role", "group");
      node.setAttribute("aria-label", label);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "radar-nav-heading";
      addLabel(button, id === "settings" ? "settings-group" : id, label);
      const submenu = document.createElement("div");
      submenu.id = "radar-" + (mobile ? "mobile-" : "desktop-") + id;
      submenu.className = "radar-nav-submenu";
      button.setAttribute("aria-controls", submenu.id);
      node.append(button, submenu);
      submenu.append(...members.map(key => makeLink(key)));
      const containsCurrent = Boolean(submenu.querySelector('[aria-current="page"]'));
      if (containsCurrent) {
        activeGroup = id;
        node.classList.add("radar-nav-group-current");
      }
      const copies = disclosures.get(id) ?? [];
      copies.push({ button, submenu });
      disclosures.set(id, copies);
      setExpanded(id, containsCurrent);
      button.addEventListener("click", () => {
        const expanded = submenu.hidden;
        setExpanded(id, expanded);
        if (mobile) reveal(menu, expanded ? submenu.querySelector("a") : button);
      });
      return node;
    }

    menu.classList.add("radar-navigation");
    menu.setAttribute("aria-label", "Main navigation");
    menu.replaceChildren(
      makeLink("dashboard"),
      group("monitoring", "Monitoring", ["research", "analysis", "management", "reports"]),
      group("settings", "Settings Platform", settingsPages),
      makeLink("costs"),
    );
    const links = [...menu.querySelectorAll("a")];
    const selected = menu.querySelector("a[aria-current='page']");
    if (priorFocus >= 0) {
      const destination = originalLinks[priorFocus].href;
      const target = links.find(link => link.href === destination) || selected || links[0];
      const toggle = target.closest("[hidden].radar-nav-submenu")?.previousElementSibling;
      (toggle || target).focus({ preventScroll: true });
    }
    if (mobile && selected) {
      if (sheet.sheet) reveal(menu, selected);
      else sheet.addEventListener("load", () => reveal(menu, selected), { once: true });
    }
  }
  window.addEventListener("pageshow", event => {
    if (event.persisted && activeGroup) setExpanded(activeGroup, true);
  });
})();
