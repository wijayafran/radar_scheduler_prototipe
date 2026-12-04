export function attachTopicDialog(add, topics) {
  add.type = "button";
  add.setAttribute("aria-haspopup", "dialog");
  add.setAttribute("aria-controls", "topic-create-dialog");

  const dialog = document.createElement("dialog");
  dialog.className = "topic-create-dialog";
  dialog.id = "topic-create-dialog";
  dialog.lang = "en";
  dialog.setAttribute("aria-labelledby", "topic-create-title");
  dialog.setAttribute("aria-describedby", "topic-create-note");
  dialog.innerHTML = `
    <div class="topic-create-header">
      <h2 id="topic-create-title">Register New Monitoring Topic</h2>
      <button class="btn topic-create-close" type="button" aria-label="Close" data-close-topic>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true">
          <path d="m6 6 12 12M18 6 6 18"></path>
        </svg>
      </button>
    </div>
    <form class="topic-create-form">
      <div class="topic-create-fields">
        <label>Topic Name
          <input class="input" type="text" placeholder="e.g. #RamadanCampaign2027" autocomplete="off" autofocus>
        </label>
        <div class="topic-create-pair">
          <label>Priority Status <select class="input" id="topic-create-priority"></select></label>
          <label>Collector Interval <select class="input" id="topic-create-interval"></select></label>
        </div>
        <label>Keywords / Hashtags (comma-separated)
          <textarea class="input" rows="2" placeholder="promotional campaign, free shipping, #Sale2027"></textarea>
        </label>
        <label>Target Accounts
          <input class="input" type="text" placeholder="@brand_official, @kompetitor_id" autocomplete="off">
        </label>
      </div>
      <div class="topic-create-footer">
        <p class="hint" id="topic-create-note">Sample Mode · Saving topics is unavailable.</p>
        <div class="topic-create-actions">
          <button class="btn" type="button" data-close-topic>Cancel</button>
          <button class="btn btn-primary" type="button" disabled>Save Topic</button>
        </div>
      </div>
    </form>`;

  const priorities = topics.map(button => button.querySelector(".pill").textContent.trim());
  const intervals = topics.map(button => button.querySelector(".trk").textContent.trim().split(" · ").at(-1)
    .replace(/^every (\d+) (h|min)$/i, (_, count, unit) => {
      const name = unit === "h" ? "hour" : "minute";
      return "Every " + count + " " + name + (count === "1" ? "" : "s");
    }));
  for (const [id, choices, initial] of [
    ["topic-create-priority", priorities, "Watch"],
    ["topic-create-interval", intervals, "Every 1 hour"],
  ]) {
    const select = dialog.querySelector("#" + id);
    select.append(...[...new Set(choices)].map(value => new Option(value, value, value === initial, value === initial)));
  }
  const form = dialog.querySelector("form");
  form.addEventListener("submit", event => event.preventDefault());
  add.addEventListener("click", () => dialog.showModal());
  dialog.querySelectorAll("[data-close-topic]").forEach(button => button.addEventListener("click", () => dialog.close()));
  dialog.addEventListener("close", () => {
    form.reset();
    add.focus({ preventScroll: true });
  });
  dialog.addEventListener("keydown", event => {
    if (event.key !== "Tab") return;
    const focusable = dialog.querySelectorAll("button:not(:disabled), input, select, textarea");
    const boundary = event.shiftKey ? focusable[0] : focusable[focusable.length - 1];
    if (document.activeElement !== boundary) return;
    event.preventDefault();
    (event.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus();
  });
  document.body.append(dialog);
}
