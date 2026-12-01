(() => {
  const moods = ["positive", "neutral", "negative"];
  const reactions = ["likes", "comments", "shares", "saves"];
  const number = new Intl.NumberFormat("en-GB");
  const shortNumber = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
  const format = value => value === null ? "—" : number.format(value);
  const share = (count, total) => total ? count / total * 100 : 0;
  const percent = (count, total) => total ? share(count, total).toFixed(1) + "%" : "—";
  const signed = value => value === null ? "—" : (value > 0 ? "+" : "") + value.toFixed(1);
  const capital = word => word[0].toUpperCase() + word.slice(1);
  const sourceName = name => name === "X" ? "X / Twitter" : name;
  const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const fullFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const asDate = value => new Date(value + "T00:00:00Z");
  const dayLabel = value => dayFormat.format(asDate(value));
  const dateLabel = value => fullFormat.format(asDate(value));
  const escape = value => String(value).replace(/[&<>"']/g, glyph => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[glyph]);
  const $ = id => document.getElementById("monitor-" + id);
  const sample = window.RadarMonitorSample;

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

  const defaultState = { period: "7", platform: "", topic: "", trend: "impressions", overlay: false, impact: "social" };
  const state = { ...defaultState };
  let recovery = () => location.reload();
  let exportRows = [];
  let trendDays = [];

  $("theme").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    $("theme").setAttribute("aria-pressed", String(dark));
    $("theme").textContent = dark ? "Light mode" : "Dark mode";
    drawTrend();
  });
  $("state-action").addEventListener("click", () => recovery());

  function displayState(title, copy, action, onAction) {
    $("state").hidden = false;
    $("results").hidden = true;
    $("export").disabled = true;
    $("state-title").textContent = title;
    $("state-copy").textContent = copy;
    $("state-action").hidden = !action;
    $("state-action").textContent = action ?? "";
    recovery = onAction;
    $("announcement").textContent = title + ". " + copy;
  }

  function reset() {
    Object.assign(state, defaultState, { start: sample.days.at(-7), end: sample.days.at(-1) });
    syncControls();
    render();
  }

  function resetFromState() {
    reset();
    $("period").focus();
  }

  function syncControls() {
    for (const name of ["issue", "period", "platform", "topic", "start", "end"]) $(name).value = state[name];
    $("overlay").checked = state.overlay;
    $("custom").hidden = state.period !== "custom";
  }

  function currentIssue() {
    return sample.issues.find(issue => issue.id === state.issue);
  }

  function setTopicOptions() {
    $("topic").replaceChildren(new Option("All topics", ""), ...currentIssue().topics.map(topic => new Option(topic, topic)));
  }

  function laneForPlatform() {
    if (state.platform.startsWith("lane:")) return state.platform.slice(5);
    return (["social", "news"].find(lane => sample.sources[lane].includes(state.platform))) ?? "all";
  }

  function matchingRows() {
    const lane = laneForPlatform();
    return sample.records.filter(row =>
      row.issue === state.issue
      && (!state.topic || row.topic === state.topic)
      && (lane === "all" || row.lane === lane)
      && (!state.platform || state.platform.startsWith("lane:") || row.source === state.platform));
  }

  function render() {
    const issue = currentIssue();
    $("original").href = "./" + issue.original;
    $("context").hidden = false;
    const invalid = !sample.days.includes(state.start) || !sample.days.includes(state.end) || state.start > state.end;
    for (const id of ["start", "end"]) $(id).setAttribute("aria-invalid", String(invalid));
    $("date-help").textContent = invalid ? "Choose dates in the sample window, 16–29 Nov 2026, with the start before or on the end." : "";
    if (invalid) {
      $("window").textContent = issue.name;
      displayState("Choose a valid date range", $("date-help").textContent, "Reset filters", resetFromState);
      return;
    }

    const candidates = matchingRows();
    const days = sample.days.filter(date => date >= state.start && date <= state.end);
    const span = state.start === state.end ? dateLabel(state.start) : dayLabel(state.start) + " – " + dateLabel(state.end);
    $("window").textContent = issue.name + " · " + span + (state.topic ? " · " + state.topic : "");
    const rows = candidates.filter(row => days.includes(row.date));
    if (!rows.length) {
      const hasIssueRows = sample.records.some(row => row.issue === state.issue);
      displayState("No sample content", hasIssueRows
        ? "Change the date, platform, or topic to see available sample content."
        : "This tracked issue has no content in the sample dataset.",
      hasIssueRows ? "Reset filters" : "Choose an issue", hasIssueRows ? resetFromState : () => $("issue").focus());
      return;
    }

    const previousStart = sample.days.indexOf(state.start) - days.length;
    const previousDays = previousStart >= 0 ? sample.days.slice(previousStart, previousStart + days.length) : [];
    const previous = previousDays.length ? summarize(candidates.filter(row => previousDays.includes(row.date))) : null;
    const totals = summarize(rows);
    exportRows = rows;
    $("export").disabled = false;
    $("state").hidden = true;
    $("results").hidden = false;

    renderKpis(totals, previous);
    renderDistribution(totals);
    renderPlatforms(rows);
    renderTrend(days.map(date => ({ date, ...summarize(rows.filter(row => row.date === date)) })));
    renderEngagement(totals);
    renderTopics(rows);
    renderImpact(rows);
    $("announcement").textContent = format(rows.length) + " sample records for " + issue.name + ".";
  }

  function comparison(current, previous, key) {
    if (!previous) return "No earlier sample window";
    if (current[key] === null || previous[key] === null || (key !== "score" && previous[key] === 0)) {
      return "No comparable sample value";
    }
    const change = current[key] - previous[key];
    return (key === "score" ? signed(change) + " pts" : signed(change / previous[key] * 100) + "%") + " vs prior period";
  }

  function renderKpis(totals, previous) {
    const metrics = [
      ["total", "Total Content", "Social posts and media articles"],
      ["impressions", "Total Impressions", "Simulated views on social posts"],
      ["engagement", "Total Engagement", "Likes, comments, shares and saves"],
      ["score", "Net Sentiment Score", "(Positive − negative) ÷ labelled × 100"],
    ];
    $("kpis").innerHTML = metrics.map(([key, label, detail]) => `
      <div class="md-kpi" data-metric="${key}">
        <dt>${label}</dt>
        <dd><strong>${key === "score" ? signed(totals.score) : format(totals[key])}</strong>
          <span class="md-compare">${comparison(totals, previous, key)}</span>
          <small>${detail}</small>
        </dd>
      </div>`).join("");
  }

  function legend(keys) {
    return `<ul class="md-legend">${keys.map(key => `<li><i class="md-dot md-${key}"></i>${capital(key)}</li>`).join("")}</ul>`;
  }

  function composition(counts, keys, total) {
    return keys.map(key => `<i class="md-${key}" style="--share:${share(counts[key], total)}%"></i>`).join("");
  }

  function ratio(stats) {
    return moods.map(key => `<span>${capital(key)} ${percent(stats.counts[key], stats.labelled)}</span>`).join("");
  }

  function renderDistribution(totals) {
    $("sentiment-summary").textContent = format(totals.labelled) + " of " + format(totals.total) + " records have a sentiment label.";
    const { counts, labelled } = totals;
    const positive = share(counts.positive, labelled);
    const neutralEnd = positive + share(counts.neutral, labelled);
    $("distribution").innerHTML = `
      <div class="md-distribution">
        <div class="md-ring" aria-hidden="true" style="--positive-end:${positive}%;--neutral-end:${neutralEnd}%;--ring-end:${labelled ? 100 : 0}%">
          <div><strong>${format(labelled)}</strong><span>Labelled</span></div>
        </div>
        <dl class="md-breakdown-list">${moods.map(key => `
          <div><dt><i class="md-dot md-${key}"></i>${capital(key)}</dt>
          <dd>${format(counts[key])}<strong>${percent(counts[key], labelled)}</strong></dd></div>`).join("")}</dl>
      </div>
      <p class="md-count">${format(counts.unlabelled)} unlabelled · excluded from shares and score</p>`;
  }

  function platformRows(rows, names) {
    return `<ul class="md-platform-list">${names.map(source => {
      const stats = summarize(rows.filter(row => row.source === source));
      return `<li class="md-platform-row">
        <div class="md-platform-label"><strong>${sourceName(source)}</strong>${source === "YouTube" ? "<small>Sample coverage</small>" : ""}</div>
        <div class="md-platform-value">
          <div class="md-stack" aria-hidden="true">${composition(stats.counts, moods, stats.labelled)}</div>
          <div class="md-platform-ratio">${stats.labelled ? ratio(stats) : stats.total ? "No labelled content" : "No sample content"}</div>
        </div>
        <span class="md-platform-count" aria-label="${format(stats.total)} content">${format(stats.total)}</span>
      </li>`;
    }).join("")}</ul>`;
  }

  function renderPlatforms(rows) {
    $("comparisons").innerHTML = legend(moods) + platformRows(rows, sample.sources.social);
    $("publishers").innerHTML = platformRows(rows, sample.sources.news);
    if (laneForPlatform() === "news") $("publisher-details").open = true;
  }

  function renderTrend(days) {
    trendDays = days;
    const impressions = state.trend === "impressions";
    const hasMetric = days.some(day => day[state.trend] !== null);
    $("trend-summary").textContent = impressions ? "Daily simulated views on social posts." : "Daily social posts and media articles.";
    $("chart-empty").hidden = hasMetric;
    $("chart").hidden = !hasMetric;
    $("trend-legend").innerHTML = `<span><i class="md-line-key"></i>${impressions ? "Sample impressions" : "Content volume"}</span>`
      + (state.overlay ? '<span><i class="md-line-key md-score-key"></i>Net sentiment · right axis</span>' : "");
    $("daily-table").innerHTML = `<table class="md-table">
      <thead><tr><th scope="col">Date</th><th scope="col">Content</th><th scope="col">Impressions</th><th scope="col">Net sentiment</th></tr></thead>
      <tbody>${days.map(day => `<tr><th scope="row">${dayLabel(day.date)}</th><td>${format(day.total)}</td>
        <td>${format(day.impressions)}</td><td>${signed(day.score)}</td></tr>`).join("")}</tbody></table>`;
    syncButtons("trend");
    drawTrend();
  }

  function drawTrend() {
    const canvas = $("chart");
    if (!trendDays.length || canvas.hidden || !canvas.clientWidth) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const styles = getComputedStyle(canvas);
    const color = name => styles.getPropertyValue(name).trim();
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);

    const left = 36, right = width - (state.overlay ? 32 : 10), top = 13, bottom = height - 29;
    const chartHeight = bottom - top;
    const maximum = Math.max(4, ...trendDays.map(day => day[state.trend] ?? 0));
    const stepSize = 10 ** Math.floor(Math.log10(maximum / 4));
    const step = Math.ceil(maximum / 4 / stepSize) * stepSize;
    const x = index => trendDays.length === 1 ? (left + right) / 2 : left + (right - left) * index / (trendDays.length - 1);

    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = color("--muted");
    ctx.strokeStyle = color("--line");
    for (let line = 0; line <= 4; line++) {
      const y = bottom - chartHeight * line / 4;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
      ctx.textAlign = "right";
      ctx.fillText(shortNumber.format(step * line), left - 6, y + 4);
      if (state.overlay) {
        ctx.textAlign = "left";
        ctx.fillText(String(-100 + line * 50), right + 5, y + 4);
      }
    }

    const ticks = Math.min(trendDays.length, width < 380 ? 4 : 7);
    for (let tick = 0; tick < ticks; tick++) {
      const index = ticks === 1 ? 0 : Math.round(tick * (trendDays.length - 1) / (ticks - 1));
      ctx.textAlign = ticks === 1 ? "center" : tick === 0 ? "left" : tick === ticks - 1 ? "right" : "center";
      ctx.fillText(dayLabel(trendDays[index].date), x(index), bottom + 18);
    }

    function plot(key, toY, lineColor, dashed) {
      const runs = [[]];
      trendDays.forEach((day, index) => {
        if (day[key] === null) {
          if (runs.at(-1).length) runs.push([]);
        } else {
          runs.at(-1).push([x(index), toY(day[key])]);
        }
      });
      ctx.lineJoin = "round";
      ctx.lineWidth = 2;
      ctx.strokeStyle = lineColor;
      for (const points of runs.filter(run => run.length)) {
        if (!dashed && points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(points[0][0], bottom);
          points.forEach(([px, py]) => ctx.lineTo(px, py));
          ctx.lineTo(points.at(-1)[0], bottom);
          ctx.closePath();
          ctx.fillStyle = color("--accent-bg");
          ctx.fill();
        }
        ctx.setLineDash(dashed ? [4, 4] : []);
        ctx.beginPath();
        points.forEach(([px, py]) => ctx.lineTo(px, py));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = lineColor;
        points.forEach(([px, py]) => {
          ctx.beginPath();
          ctx.arc(px, py, 2.5, 0, 2 * Math.PI);
          ctx.fill();
        });
      }
    }
    plot(state.trend, value => bottom - value * chartHeight / (step * 4), color("--accent"), false);
    if (state.overlay) plot("score", value => bottom - (value + 100) * chartHeight / 200, color("--md-negative"), true);
  }

  function renderEngagement(totals) {
    const { breakdown, engagement, measured } = totals;
    $("engagement-summary").textContent = measured ? "Simulated interactions on " + format(measured) + " social posts." : "No sample interactions for this selection.";
    $("engagement").innerHTML = `
      <div class="md-engage-total"><strong>${format(engagement)}</strong><span>total interactions</span></div>
      <div class="md-engage-chart" aria-hidden="true">${reactions.map(key => `
        <div><i class="md-${key}" style="--share:${share(breakdown[key], Math.max(...Object.values(breakdown)))}%"></i><span>${capital(key)}</span></div>`).join("")}</div>
      <dl class="md-breakdown-list md-engage-list">${reactions.map(key => `
        <div><dt><i class="md-dot md-${key}"></i>${capital(key)}</dt>
          <dd>${measured ? format(breakdown[key]) : "—"}<strong>${percent(breakdown[key], engagement)}</strong></dd></div>`).join("")}</dl>`;
  }

  function majority(stats) {
    return moods.find(key => stats.counts[key] > stats.labelled / 2) ?? (stats.labelled ? "mixed" : "unlabelled");
  }

  function renderTopics(rows) {
    const groups = currentIssue().topics
      .map(topic => ({ topic, ...summarize(rows.filter(row => row.topic === topic)) }))
      .filter(group => group.total > 0)
      .sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic));
    $("cloud").innerHTML = `<div class="md-cloud">${groups.map(group => {
      const mood = majority(group);
      const meaning = moods.includes(mood) ? "majority " + mood : mood;
      const weight = Math.sqrt(group.total / groups[0].total);
      return `<button type="button" class="md-word md-word-${mood}" data-topic="${escape(group.topic)}"
        aria-pressed="${group.topic === state.topic}" aria-label="${escape(group.topic)}, ${format(group.total)} mentions, ${meaning}"
        title="${format(group.total)} mentions · ${meaning}" style="--word-weight:${weight}">${escape(group.topic)}</button>`;
    }).join("")}</div>
    <ul class="md-legend md-cloud-legend">${[...moods, "mixed", "unlabelled"].map(key =>
      `<li><i class="md-dot md-${key}"></i>${moods.includes(key) ? "Majority " + key : capital(key)}</li>`).join("")}</ul>`;
    $("topic-table").innerHTML = `<table class="md-table md-topic-table">
      <thead><tr><th scope="col">Topic / keyword</th><th scope="col">Content</th><th scope="col">Impressions</th>
        <th scope="col">Engagement</th><th scope="col">Sentiment ratio</th></tr></thead>
      <tbody>${groups.map(group => `<tr>
        <th scope="row"><button type="button" class="md-link" data-topic="${escape(group.topic)}" aria-pressed="${group.topic === state.topic}">${escape(group.topic)}</button></th>
        <td data-col="Content">${format(group.total)}</td>
        <td data-col="Impressions">${format(group.impressions)}</td>
        <td data-col="Engagement">${format(group.engagement)}</td>
        <td data-col="Sentiment ratio"><div class="md-stack" aria-hidden="true">${composition(group.counts, moods, group.labelled)}</div>
          <div class="md-topic-ratio">${group.labelled ? ratio(group) : "Unlabelled"}</div></td></tr>`).join("")}</tbody>
    </table>`;
  }

  function renderImpact(rows) {
    const lane = laneForPlatform();
    const news = state.impact === "news";
    const key = news ? "tone" : "engagement";
    const seen = new Set();
    const ranked = rows.filter(row => row.lane === state.impact && row[key] !== null)
      .sort((a, b) => (news ? a[key] - b[key] : b[key] - a[key]) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
      .filter(row => {
        const identity = row.source + "::" + row.title;
        if (seen.has(identity)) return false;
        seen.add(identity);
        return true;
      }).slice(0, 5);

    $("ranking").textContent = news ? "Fictional articles ranked by most negative sample tone." : "Fictional posts ranked by sample interactions.";
    syncButtons("impact", lane);
    $("impact").innerHTML = ranked.length ? `<ul class="md-impact-list">${ranked.map(row => `
      <li>
        <div class="md-post-meta"><span class="md-source-tag">${escape(sourceName(row.source))}</span>
          <strong>${escape(row.account)}</strong><time datetime="${row.date}">${dayLabel(row.date)}</time>
          <span class="md-tone md-tone-${row.sentiment}">${capital(row.sentiment)}</span></div>
        <p class="md-excerpt">${escape(row.title)}.</p>
        ${news ? "" : `<ul class="md-post-reactions" aria-label="Sample interactions">${reactions.map(type =>
          `<li>${capital(type)} <strong>${format(row.interactions[type])}</strong></li>`).join("")}</ul>`}
        <div class="md-post-foot"><span>${news ? "Sample tone " + signed(row.tone) : format(row.engagement) + " interactions"}</span>
          <details><summary>Sample details</summary><dl class="md-post-details">
            <div><dt>Sample record</dt><dd>${escape(row.id)}</dd></div>
            <div><dt>Topic</dt><dd>${escape(row.topic)}</dd></div>
            <div><dt>Date</dt><dd>${dateLabel(row.date)}</dd></div>
            ${news ? "" : `<div><dt>Impressions</dt><dd>${format(row.impressions)}</dd></div>
              ${reactions.map(type => `<div><dt>${capital(type)}</dt><dd>${format(row.interactions[type])}</dd></div>`).join("")}`}
          </dl></details></div>
      </li>`).join("")}</ul>` : '<p class="md-inline-state">No rankable sample content for these filters.</p>';
  }

  function syncButtons(kind, lane = "all") {
    document.querySelectorAll(`[data-${kind}]`).forEach(button => {
      const value = button.dataset[kind];
      button.setAttribute("aria-pressed", String(value === state[kind]));
      button.disabled = kind === "impact" && lane !== "all" && lane !== value;
    });
  }

  function exportSample() {
    const header = ["sample_id", "issue", "date", "platform_or_publisher", "sample_account", "topic", "sentiment",
      "excerpt", "sample_impressions", ...reactions, "sample_engagement"];
    const values = exportRows.map(row => [row.id, row.issue, row.date, sourceName(row.source), row.account, row.topic,
      row.sentiment, row.title, row.impressions, ...reactions.map(key => row.interactions?.[key]), row.engagement]);
    const cell = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
    const csv = [header, ...values].map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `radar-sample-${state.issue}-${state.start}-to-${state.end}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("announcement").textContent = "Sample CSV prepared with " + format(exportRows.length) + " filtered records.";
  }

  if (!sample?.issues?.length || !sample.days?.length || !Array.isArray(sample.records)) {
    displayState("Sample data could not load", "Reload this page from the static preview to try again.", "Reload", () => location.reload());
    return;
  }

  state.issue = sample.issues[0].id;
  $("issue").replaceChildren(...sample.issues.map(issue => new Option(issue.name, issue.id)));
  $("platform").replaceChildren(new Option("All sources", ""));
  for (const [lane, label] of [["social", "Social media"], ["news", "Media publishers"]]) {
    const group = document.createElement("optgroup");
    group.label = label;
    group.append(new Option("All " + label.toLowerCase(), "lane:" + lane));
    for (const source of sample.sources[lane]) {
      group.append(new Option(sourceName(source) + (source === "YouTube" ? " (sample)" : ""), source));
    }
    $("platform").append(group);
  }
  setTopicOptions();
  for (const name of ["start", "end"]) {
    $(name).min = sample.days[0];
    $(name).max = sample.days.at(-1);
  }

  $("filters").addEventListener("change", event => {
    const name = event.target.id.replace("monitor-", "");
    state[name] = event.target.value;
    if (name === "issue") {
      state.topic = "";
      setTopicOptions();
    }
    if (name === "period" && state.period !== "custom") {
      state.start = sample.days.at(-Number(state.period));
      state.end = sample.days.at(-1);
    }
    if (name === "platform") {
      const lane = laneForPlatform();
      if (lane !== "all") state.impact = lane;
    }
    if (!["start", "end"].includes(name)) syncControls();
    render();
  });
  $("filters").addEventListener("submit", event => event.preventDefault());
  $("filters").addEventListener("reset", event => { event.preventDefault(); reset(); });
  $("export").addEventListener("click", exportSample);
  $("overlay").addEventListener("change", () => {
    state.overlay = $("overlay").checked;
    renderTrend(trendDays);
  });
  $("results").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.topic) {
      state.topic = state.topic === button.dataset.topic ? "" : button.dataset.topic;
      syncControls();
      render();
      $("topic").focus({ preventScroll: true });
      return;
    }
    if (button.dataset.trend) {
      state.trend = button.dataset.trend;
      renderTrend(trendDays);
    }
    if (button.dataset.impact) {
      state.impact = button.dataset.impact;
      renderImpact(exportRows);
    }
  });
  new ResizeObserver(drawTrend).observe($("chart").parentElement);
  $("filters").hidden = false;
  reset();
})();
