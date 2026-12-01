/* Connect a horizontal tablist to its panels by aria-controls. */
function createTabs(list, onChange = () => {}) {
  const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  const panels = tabs.map(tab => list.ownerDocument.getElementById(tab.getAttribute("aria-controls")));

  function activate(tab, focus = false) {
    const index = tabs.indexOf(tab);
    if (index === -1) return;
    tabs.forEach((button, i) => {
      const selected = i === index;
      button.setAttribute("aria-selected", String(selected));
      button.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) {
      tab.focus({ preventScroll: true });
      tab.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    onChange(panels[index]);
  }

  list.addEventListener("click", event => activate(event.target.closest('[role="tab"]')));
  list.addEventListener("keydown", event => {
    const index = tabs.indexOf(event.target);
    if (index === -1) return;
    const destinations = {
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    activate(tabs[destinations[event.key]], true);
  });

  activate(tabs.find(tab => tab.getAttribute("aria-selected") === "true") ?? tabs[0]);
  return { select: activate };
}
