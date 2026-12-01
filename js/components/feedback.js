/* Update a message panel, its optional recovery action, and its live region. */
function createFeedback({ panel, heading, description, button, status }) {
  let recover;
  button.addEventListener("click", () => recover?.());

  return {
    show({ title, detail, action, onAction }) {
      heading.textContent = title;
      description.textContent = detail;
      button.textContent = action ?? "";
      button.hidden = !action;
      recover = onAction;
      panel.hidden = false;
      status.textContent = title + ". " + detail;
    },
    clear(message) {
      panel.hidden = true;
      recover = undefined;
      status.textContent = message;
    },
  };
}
