(() => {
  const title = document.querySelector("#vTitle");
  const crumb = document.querySelector("#vCrumb");
  const research = document.querySelector("#v-research");
  const monitor = document.querySelector("#v-monitor");
  if (research) {
    title.textContent = "Live Research";
    crumb.textContent = "Plan a sample search and review saved research";
    const steps = ["Define search keywords", "Choose sources", "Set depth and budget"];
    research.querySelectorAll(".composer .step-h h2").forEach((heading, index) => {
      if (steps[index]) heading.textContent = steps[index];
    });
  } else if (monitor) {
    title.textContent = "Topic & Keyword Management";
    crumb.textContent = "Captured topics and search keywords · Sample Mode";
    const listLabel = monitor.querySelector("#issueHead .label");
    listLabel.textContent = monitor.querySelectorAll("#issueList [data-review]").length + " captured topics";
    const controls = document.createElement("script");
    controls.src = "./js/components/monitor-controls.js";
    controls.addEventListener("load", () => {
      const registry = document.createElement("script");
      registry.src = "./js/workspace-topic-management.js";
      document.head.append(registry);
    }, { once: true });
    document.head.append(controls);
  } else if (document.querySelector("#v-settings")) {
    title.textContent = "Settings Platform";
    crumb.textContent = "";
  } else if (document.querySelector("#v-users")) {
    title.textContent = "Users Management";
  } else if (document.querySelector("#v-costs")) {
    title.textContent = "Run & Cost";
    crumb.textContent = "Sample spend history by run, source and collector";
  }
  document.title = title.textContent + " · RADAR";
})();
