(() => {
  const get = id => document.getElementById("dashboard-" + id);
  const number = new Intl.NumberFormat("en-GB");
  const format = value => value === null ? "Unavailable" : number.format(value);
  const label = key => key[0].toUpperCase() + key.slice(1);
  const theme = get("theme");
  theme.addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    theme.textContent = dark ? "Light mode" : "Dark mode";
    theme.setAttribute("aria-pressed", String(dark));
  });
  if (!RadarMonitor.available) {
    get("status").textContent = "Sample data could not load. The monitoring routes are still available.";
    return;
  }

  const { records, issues, days } = window.RadarMonitorSample;
  const { summarize, dateLabel, sourceName, moods, reactions } = RadarMonitor;
  const totals = summarize(records);
  const names = new Map(issues.map(issue => [issue.id, issue.name]));
  const groupedCount = keyFor => {
    const counts = new Map();
    for (const row of records) {
      const key = keyFor(row);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  };
  const topicCounts = groupedCount(row => row.issue);
  const dayCounts = groupedCount(row => row.date);
  const sorted = entries => [...entries].sort((a, b) => b[1] - a[1]);
  const unavailable = "Unavailable";
  const score = totals.score === null ? unavailable : (totals.score > 0 ? "+" : "") + totals.score.toFixed(1);

  function facts(id, pairs) {
    get(id).replaceChildren(...pairs.map(([name, value, help]) => {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const valueNode = document.createElement("dd");
      term.textContent = name;
      valueNode.textContent = value;
      row.append(term, valueNode);
      if (help) {
        const note = document.createElement("dd");
        note.className = "dashboard-note";
        note.textContent = help;
        row.append(note);
      }
      return row;
    }));
  }

  get("status").textContent = dateLabel(days[0]) + " – " + dateLabel(days.at(-1)) + " (UTC) · "
    + topicCounts.size + " of " + issues.length + " monitored topics have sample content";
  facts("kpis", [
    ["Total content", format(totals.total), "Social posts and media articles"],
    ["Impressions", format(totals.impressions), "Simulated views on social posts"],
    ["Net sentiment", score, "Positive minus negative share of labelled content"],
    ["Engagement", format(totals.engagement), "Likes, comments, shares and saves"],
  ]);
  get("labelled").textContent = format(totals.labelled) + " labelled · " + format(totals.counts.unlabelled) + " unlabelled";
  get("sentiment").replaceChildren(...moods.map(mood => {
    const segment = document.createElement("span");
    segment.className = "dashboard-" + mood;
    segment.style.flexBasis = (totals.labelled ? totals.counts[mood] * 100 / totals.labelled : 0) + "%";
    return segment;
  }));
  facts("sentiment-values", moods.map(mood => [
    label(mood), format(totals.counts[mood]) + (totals.labelled ? " · " + (totals.counts[mood] * 100 / totals.labelled).toFixed(1) + "%" : ""),
  ]));

  const peak = Math.max(1, ...dayCounts.values());
  const trend = get("trend");
  trend.className = "dashboard-trend";
  trend.style.setProperty("--dashboard-days", days.length);
  trend.setAttribute("aria-hidden", "true");
  for (const date of days) {
    const bar = document.createElement("span");
    const count = dayCounts.get(date) ?? 0;
    bar.style.height = (count * 100 / peak) + "%";
    bar.title = dateLabel(date) + " · " + format(count);
    trend.append(bar);
  }
  const axis = document.createElement("div");
  axis.className = "dashboard-axis";
  axis.textContent = dateLabel(days[0]) + " – " + dateLabel(days.at(-1));
  trend.after(axis);
  facts("daily", days.map(date => [dateLabel(date), format(dayCounts.get(date) ?? 0)]));
  facts("sources", sorted(groupedCount(row => row.source)).map(([name, count]) => [sourceName(name), format(count)]));
  get("engagement-note").textContent = format(totals.measured) + " social posts with sample interaction values";
  facts("engagement", reactions.map(key => [label(key), format(totals.measured ? totals.breakdown[key] : null)]));
  facts("topics", issues.slice().sort((a, b) => (topicCounts.get(b.id) ?? 0) - (topicCounts.get(a.id) ?? 0))
    .map(issue => [issue.name, topicCounts.has(issue.id) ? format(topicCounts.get(issue.id)) : "No sample content"]));
  const classificationCounts = issues.flatMap(issue => issue.topics.map(topic => [
    [topic, issue.name], records.filter(row => row.issue === issue.id && row.topic === topic).length,
  ]));
  facts("keywords", sorted(classificationCounts).filter(([, count]) => count).slice(0, 5)
    .map(([[topic, issue], count]) => [topic + " · " + issue, format(count)]));

  const examples = records.filter(row => row.engagement !== null)
    .sort((a, b) => b.engagement - a.engagement || b.date.localeCompare(a.date)).slice(0, 3);
  get("content").replaceChildren(...examples.map(row => {
    const entry = document.createElement("li");
    const meta = document.createElement("p");
    const source = document.createElement("strong");
    const headline = document.createElement("p");
    const detail = document.createElement("p");
    meta.className = detail.className = "dashboard-note";
    source.textContent = sourceName(row.source);
    meta.append(source, " · " + dateLabel(row.date));
    headline.textContent = row.title;
    detail.textContent = names.get(row.issue) + " · " + label(row.sentiment) + " · " + format(row.engagement) + " sample interactions";
    entry.append(meta, headline, detail);
    return entry;
  }));
  get("results").hidden = false;
  get("toolbar").hidden = false;
  RadarMonitor.createSectionNavigation(get("main"), get("toolbar"), get("sections"));
})();
