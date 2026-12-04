(async () => {
  const { attachTopicDialog } = await import("./components/topic-dialog.js");
  // Tracked terms from the five preserved Monitor capture headers.
  const termsByCapture = {
    monitor: ["banjir BSD", "#BanjirBSD", "BSD City banjir", "drainase BSD", "@sinarmasland", "@bsdcity"],
    "monitor-toll": ["macet tol BSD", "gerbang tol BSD"],
    "monitor-accounts": ["@sinarmasland", "@bsdcity", "@navapark"],
    "monitor-nava": ["harga Nava Park", "Nava Park cicilan"],
    "monitor-launch": ["launching cluster Serpong", "promo rumah Tangerang"],
  };
  const view = document.querySelector("#v-monitor");
  const list = view.querySelector("#issueList");
  const topics = [...list.querySelectorAll(":scope > .issue[data-review]")];
  if (!topics.length) return;
  view.classList.add("workspace-topic-registry");
  for (const file of ["components/monitor-controls.css", "workspace-refinements.css"]) {
    const styles = document.createElement("link");
    styles.rel = "stylesheet";
    styles.href = "./css/" + file;
    document.head.append(styles);
  }

  const create = (tag, text, className) => {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  };

  const unavailableButton = label => {
    const button = create("button", label, "btn btn-sm");
    button.type = "button";
    button.disabled = true;
    return button;
  };

  function termList(label, terms, empty) {
    const group = create("div");
    group.append(create("h3", label));
    if (terms.length) {
      const chips = create("div", "", "topic-captured-chips");
      chips.append(...terms.map(term => create("span", term, "chip static")));
      group.append(chips);
    } else {
      group.append(create("p", empty, "hint"));
    }
    return group;
  }

  const main = view.closest(".main");
  const registry = list.closest(".issues-col");
  const topicFrame = registry.parentElement;
  registry.id = "topic-registry";
  registry.setAttribute("role", "region");

  const toolbar = create("div", "", "monitor-toolbar");
  const nav = create("nav", "", "monitor-section-nav");
  nav.setAttribute("aria-label", "Topic management sections");
  toolbar.append(nav);
  topicFrame.before(toolbar);

  function addSection(section, label) {
    section.classList.add("monitor-section", "management-section");
    section.tabIndex = -1;
    const heading = create("h2", label, "monitor-section-heading");
    heading.id = section.id + "-heading";
    section.setAttribute("aria-labelledby", heading.id);
    section.prepend(heading);
    const destination = create("a", label);
    destination.href = "#" + section.id;
    nav.append(destination);
  }
  const overview = create("section", "", "card management-overview");
  overview.id = "topic-management-overview";
  const organisations = create("section");
  organisations.id = "topic-organisations";
  addSection(overview, "Overview");
  addSection(registry, "Monitored Topics");
  addSection(organisations, "Organisations");
  topicFrame.prepend(overview);
  topicFrame.append(organisations);

  const intro = create("p", "Browse captured monitoring topics, their search keywords and tracked accounts.", "hint");
  const actions = view.querySelector("#issueHead");
  overview.append(intro, actions);
  const add = actions.querySelector("#addIssue");
  add.textContent = "Add New Topic";
  attachTopicDialog(add, topics);

  list.setAttribute("aria-label", "Captured topics");
  const snapshot = view.querySelector("#issueDetail");
  snapshot.tabIndex = -1;
  snapshot.prepend(create("h3", "Selected topic snapshot", "monitor-section-heading"),
    create("p", "Captured Sample Mode figures and actions", "hint"));
  registry.append(snapshot);

  const captureLink = create("a", "Jump to the selected topic snapshot");
  captureLink.href = "#issueDetail";
  list.before(captureLink);

  const directory = create("a", "View workspace Organisations");
  directory.href = "./settings.html#entCard";
  const associations = create("ul", "", "management-associations");
  organisations.append(create("p", "The captured monitoring topics have no linked Organisations.", "hint"), directory, associations);

  for (const button of topics) {
    const topic = button.dataset.review;
    const name = button.querySelector(".nm");
    name.id = "registry-title-" + topic;
    const card = create("article", "", "card topic-registry-card");
    card.setAttribute("aria-labelledby", name.id);
    const terms = termsByCapture[topic] ?? [];
    const social = term => term.startsWith("@") || term.startsWith("#");
    const details = create("div", "", "topic-registry-details");
    const cost = create("div");
    cost.append(create("h3", "Estimated monthly cost"), create("p", "Unavailable for this topic in Sample Mode", "hint"));
    const actions = create("div", "", "topic-registry-actions");
    actions.append(unavailableButton("Edit Topic"), unavailableButton("Delete Topic"));

    const association = create("li", "", "card");
    association.append(create("strong", name.textContent), unavailableButton("Add organisation"));
    associations.append(association);

    details.append(
      termList("Search keywords", terms.filter(term => !term.startsWith("@")), "No search keywords in this capture."),
      termList("Hashtags and accounts", terms.filter(social), "No hashtags or accounts in this capture."),
      cost, actions,
    );
    button.before(card);
    card.append(button, details);
  }

  document.body.classList.add("monitor-review");
  RadarMonitor.createSectionNavigation(main, toolbar, nav);
})();
