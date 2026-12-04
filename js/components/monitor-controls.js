// Calendar-day strings are ISO YYYY-MM-DD. Compare them without a local time conversion.
const RadarMonitor = (() => {
  const moods = ["positive", "neutral", "negative"];
  const reactions = ["likes", "comments", "shares", "saves"];
  const calendar = new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
  const asDate = day => new Date(day + "T00:00:00Z");
  const dateLabel = day => calendar.format(asDate(day));
  const dateRangeLabel = (start, end) => calendar.formatRange(asDate(start), asDate(end));
  const sourceName = source => ({
    X: "X / Twitter", "lane:social": "All social media", "lane:news": "All media publishers",
  })[source] ?? source;
  const matchesSource = (row, source) => source === row.source || source === "lane:" + row.lane;
  const sample = window.RadarMonitorSample;
  const available = Boolean(sample?.issues?.length && sample.days?.length && Array.isArray(sample.records));
  const issueFor = id => sample.issues.find(issue => issue.id === id);
  const dateIsValid = ({ start, end }) => sample.days.includes(start) && sample.days.includes(end) && start <= end;
  const rangeFor = scope => sample.days.filter(day => day >= scope.start && day <= scope.end);
  const defaultScope = issue => ({ issue, start: sample.days.at(-7), end: sample.days.at(-1), sources: [], keywords: [] });
  const sourceOptions = available ? Object.entries(sample.sources).map(([lane, values]) => ({
    label: lane === "social" ? "Social platforms" : "Media publishers",
    values: ["lane:" + lane, ...values],
  })) : [];
  const sources = new Set(sourceOptions.flatMap(group => group.values));

  function initialScope(issue, search) {
    const defaults = defaultScope(issue);
    if (!search) return defaults;
    const start = search.get("from");
    const end = search.get("to");
    return {
      ...defaults,
      ...(dateIsValid({ start, end }) ? { start, end } : {}),
      sources: [...new Set(search.getAll("source").filter(source => sources.has(source)))],
      keywords: [...new Set(search.getAll("keyword").filter(keyword => issueFor(issue).topics.includes(keyword)))],
    };
  }

  function summarize(rows) {
    const counts = { positive: 0, neutral: 0, negative: 0, unlabelled: 0 };
    const breakdown = { likes: 0, comments: 0, shares: 0, saves: 0 };
    let impressions = null;
    let measured = 0;
    for (const row of rows) {
      counts[row.sentiment]++;
      if (row.impressions !== null) impressions = (impressions ?? 0) + row.impressions;
      if (row.interactions) {
        measured++;
        for (const key of reactions) breakdown[key] += row.interactions[key];
      }
    }
    const labelled = rows.length - counts.unlabelled;
    return {
      total: rows.length, counts, breakdown, labelled, impressions, measured,
      engagement: measured ? Object.values(breakdown).reduce((sum, count) => sum + count, 0) : null,
      score: labelled ? (counts.positive - counts.negative) / labelled * 100 : null,
    };
  }

  function select(scope) {
    const issue = issueFor(scope.issue);
    const days = rangeFor(scope);
    const candidates = sample.records.filter(row => row.issue === issue.id
      && (!scope.sources.length || scope.sources.some(source => matchesSource(row, source)))
      && (!scope.keywords.length || scope.keywords.includes(row.topic)));
    const rows = candidates.filter(row => row.date >= scope.start && row.date <= scope.end);
    const previousStart = sample.days.indexOf(scope.start) - days.length;
    const previousDays = previousStart >= 0 ? sample.days.slice(previousStart, previousStart + days.length) : [];
    return {
      issue, rows, totals: summarize(rows),
      daily: days.map(date => ({ date, ...summarize(rows.filter(row => row.date === date)) })),
      previous: previousDays.length ? summarize(candidates.filter(row => previousDays.includes(row.date))) : null,
    };
  }

  function scopeLabels(scope) {
    return [
      issueFor(scope.issue).name,
      dateRangeLabel(scope.start, scope.end),
      scope.sources.length ? scope.sources.map(sourceName).join(", ") : "All sources",
      scope.keywords.length ? scope.keywords.join(", ") : "All keywords",
    ];
  }

  function buildChoice(root, label, emptyLabel, displayName = value => value) {
    root.innerHTML = `
      <span class="monitor-field-label" id="label-${root.id}">${label}</span>
      <button type="button" class="monitor-choice-button" id="trigger-${root.id}" popovertarget="choices-${root.id}"
        aria-labelledby="label-${root.id} trigger-${root.id}"></button>
      <div class="monitor-choices" id="choices-${root.id}" popover aria-labelledby="label-${root.id}" role="group">
        <div class="monitor-choice-head"><strong>${label}</strong><button class="btn btn-sm" type="button">Clear selection</button></div>
        <div class="monitor-choice-list"></div>
      </div>`;
    const trigger = root.querySelector(".monitor-choice-button");
    const popover = root.querySelector(".monitor-choices");
    const clear = root.querySelector(".monitor-choice-head button");
    const list = root.querySelector(".monitor-choice-list");
    const checkboxes = () => [...list.querySelectorAll("input")];
    const selected = () => checkboxes().filter(input => input.checked).map(input => input.value);
    function refresh() {
      const values = selected();
      trigger.textContent = values.length ? values.map(displayName).join(", ") : emptyLabel;
      trigger.title = trigger.textContent;
      clear.disabled = !values.length;
    }
    function position() {
      const rect = trigger.getBoundingClientRect();
      const width = popover.offsetWidth;
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const useBelow = below >= Math.min(240, popover.scrollHeight) || below >= above;
      popover.style.setProperty("--choices-height", Math.max(below, above, 110) + "px");
      popover.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + "px";
      popover.style.top = useBelow ? rect.bottom + 4 + "px" : "auto";
      popover.style.bottom = useBelow ? "auto" : window.innerHeight - rect.top + 4 + "px";
    }
    list.addEventListener("change", refresh);
    clear.addEventListener("click", () => {
      checkboxes().forEach(input => { input.checked = false; });
      refresh();
      checkboxes()[0]?.focus({ preventScroll: true });
    });
    popover.addEventListener("toggle", event => {
      if (event.newState === "open") {
        position();
        document.addEventListener("scroll", position, true);
        window.addEventListener("resize", position);
      } else {
        document.removeEventListener("scroll", position, true);
        window.removeEventListener("resize", position);
      }
    });
    return {
      trigger,
      selected,
      close() { if (popover.matches(":popover-open")) popover.hidePopover(); },
      setOptions(groups) {
        list.replaceChildren();
        for (const { label: groupLabel, values } of groups) {
          const field = document.createElement("fieldset");
          if (groupLabel) {
            const legend = document.createElement("legend");
            legend.textContent = groupLabel;
            field.append(legend);
          } else {
            field.setAttribute("aria-label", label);
          }
          for (const value of values) {
            const option = document.createElement("label");
            const input = document.createElement("input");
            input.type = "checkbox";
            input.value = value;
            option.append(input, displayName(value));
            field.append(option);
          }
          list.append(field);
        }
        trigger.disabled = checkboxes().length === 0;
        refresh();
      },
      setSelected(values) {
        checkboxes().forEach(input => { input.checked = values.includes(input.value); });
        refresh();
      },
    };
  }

  function createFilters(host, scope, onApply, extraAction) {
    host.innerHTML = `
      <button class="btn monitor-filter-toggle" type="button" aria-expanded="false" aria-controls="monitor-filters">Filters</button>
      <form class="monitor-filters" id="monitor-filters" aria-label="Topic analysis filters" novalidate>
        <label class="monitor-field"><span>Monitored topic</span><select id="monitor-issue"></select></label>
        <label class="monitor-field"><span>From date</span><input id="monitor-start" type="date" required aria-describedby="monitor-date-note monitor-date-error"></label>
        <label class="monitor-field"><span>To date</span><input id="monitor-end" type="date" required aria-describedby="monitor-date-note monitor-date-error"></label>
        <div class="monitor-field" id="monitor-platform"></div>
        <div class="monitor-field" id="monitor-topic"></div>
        <div class="monitor-filter-foot">
          <div class="monitor-filter-actions">
            <button class="btn btn-primary" type="submit">Apply filters</button>
            <button class="btn" type="reset">Reset filters</button>
          </div>
          <div class="monitor-date-context">
            <p id="monitor-date-note">Sample dates · ${dateRangeLabel(sample.days[0], sample.days.at(-1))} · UTC</p>
            <button class="monitor-date-preset" type="button">All sample dates</button>
            <p id="monitor-draft-note" role="status"></p>
          </div>
        </div>
        <p id="monitor-date-error" role="alert"></p>
      </form>
      <div class="monitor-applied" role="status" aria-atomic="true">
        <p class="monitor-applied-primary"></p>
        <p class="monitor-applied-values">
          <span class="monitor-applied-full"></span>
          <span class="monitor-applied-compact" aria-hidden="true"></span>
        </p>
      </div>`;
    const find = selector => host.querySelector(selector);
    const form = find("form");
    const toggle = find(".monitor-filter-toggle");
    const issue = find("#monitor-issue");
    const start = find("#monitor-start");
    const end = find("#monitor-end");
    const error = find("#monitor-date-error");
    const draftNote = find("#monitor-draft-note");
    const platforms = buildChoice(find("#monitor-platform"), "Platforms & publishers", "All sources", sourceName);
    const keywords = buildChoice(find("#monitor-topic"), "Keywords", "All keywords");
    const compact = matchMedia("(max-width: 760px), (max-height: 620px)");
    let applied = scope;

    issue.replaceChildren(...sample.issues.map(item => new Option(item.name, item.id)));
    platforms.setOptions(sourceOptions);
    for (const input of [start, end]) {
      input.min = sample.days[0];
      input.max = sample.days.at(-1);
    }
    if (extraAction) find(".monitor-filter-actions").append(extraAction);

    function setOpen(open) {
      form.hidden = compact.matches && !open;
      toggle.setAttribute("aria-expanded", String(!form.hidden));
      if (form.hidden) {
        platforms.close();
        keywords.close();
      }
    }
    function showError(message = "") {
      error.textContent = message;
      for (const input of [start, end]) {
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      }
    }
    function setKeywords(values = []) {
      const options = issueFor(issue.value).topics;
      keywords.setOptions(options.length ? [{ values: options }] : []);
      keywords.setSelected(values);
      if (!options.length) keywords.trigger.textContent = "No sample keywords";
    }
    function readDraft() {
      return { issue: issue.value, start: start.value, end: end.value, sources: platforms.selected(), keywords: keywords.selected() };
    }
    function markDraft() {
      const next = readDraft();
      const sameChoices = (actual, expected) => actual.length === expected.length && actual.every(item => expected.includes(item));
      const dirty = next.issue !== applied.issue || next.start !== applied.start || next.end !== applied.end
        || !sameChoices(next.sources, applied.sources) || !sameChoices(next.keywords, applied.keywords);
      draftNote.textContent = dirty ? "Unapplied changes" : "";
    }
    function showScope() {
      const [name, range, sourceLabels, keywordLabels] = scopeLabels(applied);
      find(".monitor-applied-primary").textContent = "Sample scope · " + name + " · " + range;
      const values = find(".monitor-applied-values");
      const full = sourceLabels + " · " + keywordLabels;
      find(".monitor-applied-full").textContent = full;
      const sources = applied.sources.length;
      const keywords = applied.keywords.length;
      const compactSources = sources ? sources + (sources === 1 ? " source selection" : " source selections") : "All sources";
      const compactKeywords = keywords ? keywords + (keywords === 1 ? " keyword" : " keywords") : "All keywords";
      find(".monitor-applied-compact").textContent = compactSources + " · " + compactKeywords;
      values.title = full;
    }
    function updateDraft() {
      issue.value = applied.issue;
      start.value = applied.start;
      end.value = applied.end;
      platforms.setSelected(applied.sources);
      setKeywords(applied.keywords);
      showError();
      markDraft();
    }
    function commit(next) {
      if (onApply(next) === false) return;
      applied = next;
      showScope();
      markDraft();
    }
    function reset() {
      commit(defaultScope(applied.issue));
      updateDraft();
    }

    toggle.addEventListener("click", () => setOpen(form.hidden));
    compact.addEventListener("change", () => setOpen(false));
    form.addEventListener("keydown", event => {
      if (event.key !== "Escape" || event.defaultPrevented || host.querySelector(":popover-open") || !compact.matches) return;
      event.preventDefault();
      setOpen(false);
      toggle.focus({ preventScroll: true });
    });
    issue.addEventListener("change", () => setKeywords(issue.value === applied.issue ? applied.keywords : []));
    for (const input of [start, end]) input.addEventListener("input", () => showError());
    form.addEventListener("change", markDraft);
    form.addEventListener("input", markDraft);
    form.addEventListener("click", event => {
      if (event.target.closest(".monitor-choice-head button")) markDraft();
    });
    find(".monitor-date-preset").addEventListener("click", () => {
      start.value = start.min;
      end.value = end.max;
      showError();
      markDraft();
    });

    form.addEventListener("submit", event => {
      event.preventDefault();
      const next = readDraft();
      if (!dateIsValid(next)) {
        showError(next.start && next.end && next.start > next.end
          ? "From date must be on or before To date."
          : "Enter both dates within the sample window.");
        (start.validity.valid && next.start <= next.end ? end : start).focus();
        return;
      }
      showError();
      commit(next);
      if (compact.matches) {
        setOpen(false);
        toggle.focus({ preventScroll: true });
      }
    });
    form.addEventListener("reset", event => { event.preventDefault(); reset(); });
    setOpen(false);
    updateDraft();
    showScope();
    return {
      reset,
      closeCompact() { if (compact.matches) setOpen(false); },
      focusIssue() {
        setOpen(true);
        issue.focus({ preventScroll: true });
      },
      focusDates() {
        setOpen(true);
        start.focus({ preventScroll: true });
      },
      toggleKeyword(keyword) {
        // A chart drill-down applies only the chosen keyword change to the current scope.
        const draft = new Set(keywords.selected());
        const values = new Set(applied.keywords);
        if (values.delete(keyword)) draft.delete(keyword);
        else {
          values.add(keyword);
          draft.add(keyword);
        }
        commit({ ...applied, keywords: [...values] });
        if (issue.value === applied.issue) keywords.setSelected([...draft]);
        markDraft();
      },
    };
  }

  function createSectionNavigation(scroller, toolbar, nav, { beforeNavigate } = {}) {
    const links = [...nav.querySelectorAll("a[href^='#']")];
    const sections = links.map(link => document.getElementById(link.hash.slice(1)));
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let active;
    let frame;

    function updateActive() {
      const line = scroller.getBoundingClientRect().top + toolbar.offsetHeight + 16;
      let index = 0;
      for (const [position, section] of sections.entries()) {
        if (section.getBoundingClientRect().top <= line) index = position;
      }
      const link = links[index];
      if (active === link) return;
      active?.removeAttribute("aria-current");
      link.setAttribute("aria-current", "location");
      active = link;
      const item = link.getBoundingClientRect();
      const strip = nav.getBoundingClientRect();
      if (item.left < strip.left) nav.scrollLeft += item.left - strip.left - 6;
      if (item.right > strip.right) nav.scrollLeft += item.right - strip.right + 6;
    }

    function schedule() {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = null; updateActive(); });
    }

    function updateSize() {
      scroller.style.setProperty("--monitor-toolbar-height", toolbar.offsetHeight + "px");
      scroller.style.setProperty("--monitor-viewport-height", scroller.clientHeight + "px");
      schedule();
    }

    function goTo(id, { focus = true, smooth = true, updateHash = true } = {}) {
      const target = document.getElementById(id);
      if (!target || !scroller.contains(target)) return;
      beforeNavigate?.();
      updateSize();
      if (focus) target.focus({ preventScroll: true });
      scroller.scrollTo({
        top: scroller.scrollTop + target.getBoundingClientRect().top - scroller.getBoundingClientRect().top - toolbar.offsetHeight - 12,
        behavior: smooth && !reducedMotion.matches ? "smooth" : "instant",
      });
      if (updateHash) history.replaceState(null, "", "#" + id);
      schedule();
    }

    nav.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      goTo(link.hash.slice(1));
    });
    scroller.addEventListener("scroll", schedule, { passive: true });
    const observer = new ResizeObserver(updateSize);
    observer.observe(toolbar);
    observer.observe(scroller);
    for (const section of sections) observer.observe(section);
    sections.at(-1).classList.add("monitor-last-section");
    updateSize();
    if (location.hash) goTo(location.hash.slice(1), { focus: false, smooth: false, updateHash: false });
    window.addEventListener("hashchange", () => goTo(location.hash.slice(1), { focus: false, smooth: false, updateHash: false }));
    return { goTo };
  }

  return { available, moods, reactions, dateLabel, sourceName, matchesSource, initialScope, scopeLabels, summarize, select, createFilters, createSectionNavigation };
})();
