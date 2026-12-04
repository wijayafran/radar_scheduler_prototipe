(() => {
  const { moods, reactions, sourceName, dateLabel } = RadarMonitor;
  const number = new Intl.NumberFormat("en-GB");
  const shortNumber = new Intl.NumberFormat("en-GB", { notation: "compact", maximumFractionDigits: 1 });
  const format = value => value === null ? "—" : number.format(value);
  const share = (count, total) => total ? count / total * 100 : 0;
  const percent = (count, total) => total ? share(count, total).toFixed(1) + "%" : "—";
  const signed = value => value === null ? "—" : (value > 0 ? "+" : "") + value.toFixed(1);
  const capital = word => word[0].toUpperCase() + word.slice(1);
  const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const asDate = value => new Date(value + "T00:00:00Z");
  const dayLabel = value => dayFormat.format(asDate(value));
  const escape = value => String(value).replace(/[&<>"']/g, glyph => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[glyph]);
  const $ = id => document.getElementById("monitor-" + id);
  const sample = window.RadarMonitorSample;
  // Historical sample indicators and tracked terms from the five As-Is captures.
  const operations = {
    "bsd-flood": { status: "Watch", tone: "watch", virality: 46, stage: "Decaying", terms: ["banjir BSD", "#BanjirBSD", "BSD City banjir", "drainase BSD"] },
    "bsd-toll": { status: "Escalate", tone: "negative", virality: 72, stage: "Accelerating", terms: ["macet tol BSD", "gerbang tol BSD"] },
    "brand-accounts": { status: "Calm", tone: "positive", virality: 22, stage: "Emerging", terms: [] },
    "nava-price": { status: "Calm", tone: "positive", virality: 18, stage: "Emerging", terms: ["harga Nava Park", "Nava Park cicilan"] },
    "competitor-launch": { status: "Calm", tone: "positive", virality: 31, stage: "Peaking", terms: ["launching cluster Serpong", "promo rumah Tangerang"] },
  };

  const defaultDisplay = { trend: "impressions", overlay: false, impact: "social" };
  const state = { ...defaultDisplay };
  const feedback = createFeedback({
    panel: $("state"), heading: $("state-title"), description: $("state-copy"),
    button: $("state-action"), status: $("announcement"),
  });
  const topicPages = createPagination($("topic-pages"), { pageSize: 5, render: renderTopicRows });
  let exportRows = [];
  let trendDays = [];
  let dailyPreview = null;
  let detailTrigger = null;

  $("theme").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    $("theme").setAttribute("aria-pressed", String(dark));
    $("theme").textContent = dark ? "Light mode" : "Dark mode";
    drawTrend();
    drawDailyPreview();
  });
  $("detail-close").addEventListener("click", () => $("detail").close());
  $("detail").addEventListener("close", () => {
    if (detailTrigger?.isConnected) detailTrigger.focus({ preventScroll: true });
    else if (detailTrigger) $("panel-content").focus({ preventScroll: true });
    detailTrigger = null;
  });

  function currentIssue() {
    return sample.issues.find(issue => issue.id === state.issue);
  }

  function laneForPlatform() {
    const lanes = Object.entries(sample.sources)
      .filter(([lane, sources]) => sources.some(source => state.sources.some(choice => RadarMonitor.matchesSource({ lane, source }, choice))))
      .map(([lane]) => lane);
    return lanes.length === 1 ? lanes[0] : "all";
  }

  function renderOverview(issue, rows) {
    const captured = operations[issue.id];
    $("overview-name").textContent = issue.name;
    $("overview-status").textContent = captured ? "Captured status · " + captured.status : "Sample status unavailable";
    $("overview-status").className = "md-tone" + (captured ? " md-tone-" + captured.tone : "");
    $("overview-virality").textContent = captured ? captured.virality + " / 100" : "Unavailable";
    $("overview-stage").textContent = captured?.stage ?? "Unavailable";
    $("overview-terms").innerHTML = captured?.terms.length
      ? `<ul class="md-overview-terms">${captured.terms.map(term => `<li>${escape(term)}</li>`).join("")}</ul>`
      : `<p class="md-count-text">${captured ? "This monitored topic tracks accounts in the capture." : "Tracked terms are unavailable."}</p>`;

    if (!rows.length) {
      $("coverage").innerHTML = '<p class="md-inline-state">No sources in this sample selection.</p>';
      return;
    }
    const lanes = [
      ["social", "Social platforms", sample.sources.social],
      ["news", "Media publishers", sample.sources.news],
    ];
    $("coverage").innerHTML = `<dl class="md-coverage-list">${lanes.map(([lane, label, order]) => {
      const sources = new Set(rows.filter(row => row.lane === lane).map(row => row.source));
      const names = order.filter(source => sources.has(source)).map(sourceName);
      return `<div><dt>${label} <strong>${sources.size}</strong></dt><dd>${names.length ? escape(names.join(", ")) : "None in this selection"}</dd></div>`;
    }).join("")}</dl>`;
  }

  function overviewCard(section, label, value, detail) {
    const card = createSummaryCard({
      label, value, detail,
      onActivate: () => navigation.goTo("monitor-panel-" + section),
    });
    card.dataset.summary = section;
    return card;
  }

  function overviewContentCard(ranked) {
    const lead = ranked[0];
    const detail = !lead ? "No ranked items in this selection" : "Ranked · " + sourceName(lead.source) + " · " +
      (state.impact === "news" ? "sample tone " + signed(lead.tone) : format(lead.engagement) + " sample interactions");
    return overviewCard("content", "Content", format(ranked.length), detail);
  }

  function renderExecutive(totals, topics, ranked, daily) {
    const topTopic = topics[0];
    $("overview-cards").replaceChildren(
      overviewCard("sentiment", "Sentiment", signed(totals?.score ?? null),
        totals?.labelled ? "Net sentiment · " + format(totals.labelled) + " labelled" : "Net sentiment unavailable"),
      overviewCard("performance", "Performance", format(totals?.total ?? null), "Sample content items"),
      overviewCard("keywords", "Keywords", format(topics.length),
        topTopic ? "Top: " + topTopic.topic + " · " + format(topTopic.total) + " items" : "No topics in this selection"),
      overviewContentCard(ranked),
    );

    $("preview-sentiment").innerHTML = totals?.labelled ? `
      <div class="md-stack md-preview-stack" aria-hidden="true">${composition(totals.counts, moods, totals.labelled)}</div>
      <div class="md-preview-ratio">${ratio(totals)}</div>` : '<p class="md-inline-state">No labelled sample content.</p>';

    renderDailyPreview(totals, daily);
  }

  function renderDailyPreview(totals, daily) {
    const summary = $("daily-preview-summary");
    const empty = $("daily-preview-empty");
    const data = $("daily-preview-data");
    dailyPreview = null;
    summary.innerHTML = `<div><dt>Total content</dt><dd>${format(totals?.total ?? null)}</dd></div>`;
    data.hidden = !totals?.total;
    empty.hidden = !data.hidden;
    if (data.hidden) {
      empty.textContent = totals ? "No sample content trend for this selection." : "Choose a valid date range to see daily sample content.";
      return;
    }

    const peak = Math.max(...daily.map(day => day.total));
    const peakDays = daily.filter(day => day.total === peak);
    dailyPreview = { daily, peak };
    const tie = peakDays.length > 1 ? " · " + format(peakDays.length) + " days tied" : "";
    summary.insertAdjacentHTML("beforeend", `<div><dt>Peak day</dt><dd>${dayLabel(peakDays[0].date)} · ${format(peak)} items${tie}</dd></div>`);

    $("daily-preview-points").innerHTML = daily.map(day => `
      <span class="md-daily-point"><span class="md-daily-tooltip">${dayLabel(day.date)} · ${format(day.total)} items</span></span>`).join("");
    $("daily-preview-axis").innerHTML = `<span>${dayLabel(daily[0].date)}</span>
      ${daily.length > 1 ? `<span>${dayLabel(daily.at(-1).date)}</span>` : ""}`;
    $("daily-preview-values").innerHTML = daily.map(day => `
      <div><dt><time datetime="${day.date}">${dayLabel(day.date)}</time></dt><dd>${format(day.total)}</dd></div>`).join("");
    drawDailyPreview();
  }

  function drawDailyPreview() {
    const canvas = $("daily-preview-chart");
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!dailyPreview || !width || !height) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { daily, peak } = dailyPreview;
    const scale = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    const styles = getComputedStyle(canvas);
    const accent = styles.getPropertyValue("--accent").trim();
    const bottom = height - 3;
    const points = daily.map((day, i) => [
      (i + .5) * width / daily.length,
      bottom - day.total / peak * (bottom - 6),
    ]);

    ctx.beginPath();
    ctx.moveTo(points[0][0], bottom);
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(points.at(-1)[0], bottom);
    ctx.closePath();
    ctx.fillStyle = styles.getPropertyValue("--accent-bg").trim();
    ctx.fill();

    ctx.beginPath();
    points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.fillStyle = accent;
    points.forEach(([x, y], i) => {
      ctx.beginPath();
      ctx.arc(x, y, daily[i].total === peak ? 3.1 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function render() {
    const { issue, rows, totals, daily, previous } = RadarMonitor.select(state);
    $("original").href = "./" + issue.original;
    const lane = laneForPlatform();
    if (lane !== "all") state.impact = lane;
    const topics = topicGroups(rows);
    const ranked = rankImpact(rows);
    exportRows = rows;
    $("export").disabled = !rows.length;
    renderOverview(issue, rows);
    renderKpis(totals, previous);
    renderSentimentScore(totals, previous);
    renderDistribution(totals);
    renderPlatforms(rows);
    renderTrend(daily);
    renderEngagement(totals);
    renderTopics(topics);
    renderImpact(ranked);
    renderExecutive(totals, topics, ranked, daily);
    if (rows.length) {
      feedback.clear(format(rows.length) + " sample records for " + issue.name + ".");
    } else {
      const hasIssueRows = sample.records.some(row => row.issue === issue.id);
      feedback.show({
        title: "No sample content",
        detail: hasIssueRows ? "Change the dates, platforms, or keywords to see available sample content."
          : "This monitored topic has no content in the sample dataset.",
        action: hasIssueRows ? "Reset filters" : "Choose a topic",
        onAction: hasIssueRows ? () => {
          filters.reset();
          filters.focusDates();
        } : filters.focusIssue,
      });
    }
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
    ];
    $("kpis").innerHTML = metrics.map(([key, label, detail]) => `
      <div class="md-kpi" data-metric="${key}">
        <dt>${label}</dt>
        <dd><strong>${format(totals[key])}</strong>
          <span class="md-compare">${comparison(totals, previous, key)}</span>
          <small>${detail}</small>
        </dd>
      </div>`).join("");
  }

  function renderSentimentScore(totals, previous) {
    $("score-summary").innerHTML = `<dl class="md-score" data-metric="score">
      <dt>Net Sentiment Score</dt><dd><strong>${signed(totals.score)}</strong>
      <span class="md-compare">${comparison(totals, previous, "score")}</span></dd></dl>
      <p>(Positive − negative) ÷ labelled × 100</p>`;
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
      const stats = RadarMonitor.summarize(rows.filter(row => row.source === source));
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

  function topicGroups(rows) {
    return currentIssue().topics
      .map(topic => ({ topic, ...RadarMonitor.summarize(rows.filter(row => row.topic === topic)) }))
      .filter(group => group.total > 0)
      .sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic));
  }

  function renderTopics(groups) {
    $("cloud").innerHTML = groups.length ? `<div class="md-cloud">${groups.map(group => {
      const mood = majority(group);
      const meaning = moods.includes(mood) ? "majority " + mood : mood;
      const weight = Math.sqrt(group.total / groups[0].total);
      return `<button type="button" class="md-word md-word-${mood}" data-topic="${escape(group.topic)}"
        aria-pressed="${state.keywords.includes(group.topic)}" aria-label="${escape(group.topic)}, ${format(group.total)} mentions, ${meaning}"
        title="${format(group.total)} mentions · ${meaning}" style="--word-weight:${weight}">${escape(group.topic)}</button>`;
    }).join("")}</div>
    <ul class="md-legend md-cloud-legend">${[...moods, "mixed", "unlabelled"].map(key =>
      `<li><i class="md-dot md-${key}"></i>${moods.includes(key) ? "Majority " + key : capital(key)}</li>`).join("")}</ul>` : '<p class="md-inline-state">No keywords in this sample selection.</p>';
    topicPages.setItems(groups);
  }

  function renderTopicRows(groups) {
    $("topic-table").innerHTML = groups.length ? `<table class="md-table md-topic-table">
      <thead><tr><th scope="col">Discovered topic</th><th scope="col">Content</th><th scope="col">Impressions</th>
        <th scope="col">Engagement</th><th scope="col">Sentiment ratio</th></tr></thead>
      <tbody>${groups.map(group => `<tr>
        <th scope="row"><button type="button" class="md-link" data-topic="${escape(group.topic)}" aria-pressed="${state.keywords.includes(group.topic)}">${escape(group.topic)}</button></th>
        <td data-col="Content">${format(group.total)}</td>
        <td data-col="Impressions">${format(group.impressions)}</td>
        <td data-col="Engagement">${format(group.engagement)}</td>
        <td data-col="Sentiment ratio"><div class="md-stack" aria-hidden="true">${composition(group.counts, moods, group.labelled)}</div>
          <div class="md-topic-ratio">${group.labelled ? ratio(group) : "Unlabelled"}</div></td></tr>`).join("")}</tbody>
    </table>` : '<p class="md-inline-state">No topics in this sample selection.</p>';
  }

  function rankImpact(rows) {
    const news = state.impact === "news";
    const key = news ? "tone" : "engagement";
    const seen = new Set();
    return rows.filter(row => row.lane === state.impact && row[key] !== null)
      .sort((a, b) => (news ? a[key] - b[key] : b[key] - a[key]) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
      .filter(row => {
        const identity = row.source + "::" + row.title;
        if (seen.has(identity)) return false;
        seen.add(identity);
        return true;
      }).slice(0, 5);
  }

  function renderImpact(ranked) {
    const lane = laneForPlatform();
    const news = state.impact === "news";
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
          <button class="md-link" type="button" data-content-id="${escape(row.id)}" aria-haspopup="dialog">Sample details</button></div>
      </li>`).join("")}</ul>` : '<p class="md-inline-state">No rankable sample content for these filters.</p>';
  }

  function openContentDetails(button) {
    const row = exportRows.find(item => item.id === button.dataset.contentId);
    const drawer = $("detail");
    if (!row || drawer.open) return;
    const facts = [
      ["Source", sourceName(row.source)], ["Account", row.account], ["Date", dateLabel(row.date)],
      ["Sentiment", capital(row.sentiment)], ["Discovered topic", row.topic], ["Sample record", row.id],
    ];
    if (row.interactions) {
      facts.push(["Sample impressions", format(row.impressions)], ...reactions.map(type =>
        [capital(type), format(row.interactions[type])]));
    } else {
      facts.push(["Sample tone", signed(row.tone)]);
    }
    $("detail-body").innerHTML = `<p class="md-detail-scope">${escape(RadarMonitor.scopeLabels(state).join(" · "))}</p>
      <p class="md-detail-excerpt">${escape(row.title)}.</p>
      <dl class="md-post-details">${facts.map(([label, value]) =>
        `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>`;
    detailTrigger = button;
    drawer.showModal();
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

  if (!RadarMonitor.available) {
    feedback.show({
      title: "Sample data could not load", detail: "Reload this page from the static preview to try again.",
      action: "Reload", onAction: () => location.reload(),
    });
    return;
  }

  Object.assign(state, RadarMonitor.initialScope(sample.issues[0].id));
  const exportButton = $("export");
  const filters = RadarMonitor.createFilters($("filter-host"), state, next => {
    Object.assign(state, next);
    render();
  }, exportButton);
  exportButton.addEventListener("click", exportSample);
  $("overlay").addEventListener("change", () => {
    state.overlay = $("overlay").checked;
    renderTrend(trendDays);
  });
  $("results").addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.topic) {
      const topic = button.dataset.topic;
      const owner = button.closest(".md-panel");
      filters.toggleKeyword(topic);
      const replacement = [...owner.querySelectorAll("button[data-topic]")].find(item => item.dataset.topic === topic);
      (replacement || $("panel-keywords")).focus({ preventScroll: true });
      return;
    }
    if (button.dataset.trend) {
      state.trend = button.dataset.trend;
      renderTrend(trendDays);
    }
    if (button.dataset.impact) {
      state.impact = button.dataset.impact;
      const ranked = rankImpact(exportRows);
      renderImpact(ranked);
      $("overview-cards").querySelector('[data-summary="content"]').replaceWith(overviewContentCard(ranked));
    }
    if (button.dataset.contentId) openContentDetails(button);
  });
  new ResizeObserver(drawTrend).observe($("chart").parentElement);
  new ResizeObserver(drawDailyPreview).observe($("daily-preview-plot"));
  $("controls").hidden = false;
  $("results").hidden = false;
  render();
  const navigation = RadarMonitor.createSectionNavigation($("main"), $("controls"), $("sections"), { beforeNavigate: filters.closeCompact });
  $("view-performance").addEventListener("click", () => navigation.goTo("monitor-panel-performance"));
  const topicTableLink = document.querySelector('a[href="#monitor-topics-title"]');
  topicTableLink.addEventListener("click", event => {
    event.preventDefault();
    navigation.goTo("monitor-topics-title");
  });
})();
