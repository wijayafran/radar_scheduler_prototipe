/* Build a small text summary, optionally with a native button action. */
function createSummaryCard({ label, value, detail, onActivate }) {
  const card = document.createElement(onActivate ? "button" : "div");
  card.className = "ui-summary-card";
  if (onActivate) {
    card.type = "button";
    card.addEventListener("click", onActivate);
  }
  const fields = [
    ["span", "ui-summary-label", label],
    ["strong", "ui-summary-value", value],
    ["span", "ui-summary-detail", detail],
  ];
  for (const [tag, className, text] of fields) {
    const field = document.createElement(tag);
    field.className = className;
    field.textContent = text;
    card.append(field);
  }
  return card;
}
