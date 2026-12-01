/* Render a slice of a client-side list without replacing the pager controls. */
function createPagination(container, { pageSize, render }) {
  const previous = container.querySelector('[data-page="previous"]');
  const next = container.querySelector('[data-page="next"]');
  const status = container.querySelector("[data-page-status]");
  let items = [];
  let page = 0;

  function update() {
    const start = page * pageSize;
    const count = Math.min(start + pageSize, items.length);
    render(items.slice(start, count));
    container.hidden = items.length <= pageSize;
    previous.disabled = page === 0;
    next.disabled = count >= items.length;
    status.textContent = items.length ? (start + 1) + "–" + count + " of " + items.length : "";
  }

  for (const [button, direction, alternate] of [[previous, -1, next], [next, 1, previous]]) {
    button.addEventListener("click", () => {
      page += direction;
      update();
      if (button.disabled) alternate.focus({ preventScroll: true });
    });
  }

  return {
    setItems(nextItems) {
      items = nextItems;
      page = 0;
      update();
    },
  };
}
