# RADAR Monitoring Analytics — UI Proposal

Choose **Monitor UI Review** for the analytical dashboard or **Monitor Layout Review** for the captured Sample Mode layout. Both review routes run locally, use synthetic records for filtered results, and keep all sections available within one scrollable dashboard. [Monitor UI Review](monitor-dashboard.html) · [Monitor Layout Review](monitor-tabbed.html)

## What the prototype demonstrates

- Five sample issues with explicit From and To dates, multiple platforms or publishers, and multiple issue keywords. **Apply filters** updates the shared scope. **Reset filters** keeps the applied issue and restores the last seven sample days with all sources and keywords.
- A KPI summary, sentiment distribution, and comparisons by platform and publisher. Daily content and simulated impressions can be viewed alongside a sentiment trend and a daily values table.
- An engagement breakdown, a topic table and a keyword cloud whose word sizes reflect content counts. The high-impact panel opens details for fictional posts and articles.
- RADAR’s existing navigation and theme, with keyboard access to key controls, light and dark modes, and layouts for desktop, tablet and mobile.
- Overview shows captured issue status and scoped source coverage. Sentiment shows score and distribution. Performance shows trends and engagement. Keywords provides a paginated topic table. Content opens a details drawer. Section links scroll within the dashboard and update as it is scrolled. On narrow screens, **Filters** expands the form.

## Sample metric definitions

The fixture covers 16–29 November 2026. From and To are inclusive ISO calendar dates interpreted as UTC day labels. A record must belong to the applied issue and date range and match any selected source and any selected keyword. Clearing a multi-select includes every available value for that dimension. Each record has one primary topic, which supplies the issue-scoped sample keyword. Content counts include unlabelled records. Sentiment shares use labelled records, and the sample score is `100 × (positive − negative) ÷ (positive + neutral + negative)`. When no labels are available the score is unavailable.

Impressions are simulated, non-unique views on social posts. Sample engagement adds likes, comments, shares and saves. A dash indicates an unavailable sample measurement. Zero indicates a measured zero within the simulation. A prior-period comparison appears when the fixture contains a comparable window. The CSV contains filtered sample rows and is generated in the browser.

## Proposed design for review

The UI Review's Overview cards link to **Sentiment**, **Performance**, **Keywords**, and **Content**. The sentiment mix and daily content previews share the same filtered rows as the full sections and sample CSV. Content details display the applied scope and return focus to the triggering item.

Layout Review retains **Issue Overview**, **Metrics**, **Trends**, **Sources & Posts**, and **Operations** in the captured layout. Filtered summaries use the same fixture as UI Review. Original cards are labeled as fixed sample snapshots. Collect now and Add collector retain their local demonstrations. All collection is unavailable in the static review.

**Reports** remains the destination for generated briefs. Generating a point-in-time report from a Monitor selection is a separate proposal. Tracked terms remain part of the issue configuration. The keyword filter uses the issue's sample analysis topics.

| Area | Proposed review focus |
|---|---|
| Monitor | Test whether users can identify issue status, interpret sample coverage, and inspect supporting content without losing their place. |
| Live Research | Compact the setup and provide optional help while keeping spending limits visible. |
| Runs & Costs | Make run history easier to find and distinguish current activity from settled spend. |
| Reports | Keep the existing brief workflow and clarify artifact status, language and download. |
| Users / Access | Explore roster search and feedback on individual access changes. |
| Settings | Group related controls and clarify draft, save and effective values. |

These are design proposals. Live metrics, data freshness, collection, access rules and generated Monitor snapshots depend on approved data and product decisions.

## Local preview

From the workspace root, start a loopback-only static server.

```sh
python3 -m http.server 8770 --bind 127.0.0.1 --directory radar-static-demo
```

Open the review routes below. Layout Review loads its issue capture over HTTP.

- [Monitor UI Review](http://127.0.0.1:8770/monitor-dashboard.html)
- [Monitor Layout Review](http://127.0.0.1:8770/monitor-tabbed.html)
