# RADAR Monitoring Analytics — UI Proposal

[Open Monitoring Analytics](monitor-dashboard.html) or choose **Monitor UI Review** beside **Monitor** in the static demo navigation. All records, headlines, accounts and figures shown in this dashboard are synthetic. Platform names identify sample categories. The page runs locally in the browser and makes no provider requests.

## What the prototype demonstrates

- Five sample issues with date, platform or publisher, and topic filters. The same selection feeds the charts, tables and **Export sample CSV**.
- A KPI summary, sentiment distribution, and comparisons by platform and publisher. Daily content and simulated impressions can be viewed alongside a sentiment trend and a daily values table.
- An engagement breakdown, a topic table and a keyword cloud whose word sizes reflect content counts. The high-impact panel opens details for fictional posts and articles.
- RADAR’s existing navigation and theme, with keyboard access to key controls, light and dark modes, and layouts for desktop, tablet and mobile.
- Five same-page Monitor tabs. Overview shows historical sample status and source coverage, Sentiment shows score and distribution, Performance shows trends and engagement, Keywords provides a paginated topic table, and Content opens a details drawer. All tabs share the current issue and filters.

## Sample metric definitions

The fixture covers 16–29 November 2026. Content counts include unlabelled records. Each record has one primary topic. Sentiment shares use labelled records, and the sample score is `100 × (positive − negative) ÷ (positive + neutral + negative)`. When no labels are available the score is unavailable.

Impressions are simulated, non-unique views on social posts. Sample engagement adds likes, comments, shares and saves. A dash indicates an unavailable sample measurement. Zero indicates a measured zero within the simulation. A prior-period comparison appears when the fixture contains a comparable window. The CSV contains filtered sample rows and is generated in the browser.

## Proposed design for review

The proposed Monitor opens on **Overview**, with four summary cards that open **Sentiment**, **Performance**, **Keywords**, and **Content**. The sentiment mix and daily content previews use the same filtered records as the full tabs. Overview also shows captured sample indicators and labels collection, scheduling and live refresh as unavailable. Content details retain the active tab and filters and return keyboard focus to the selected item.

**Reports** remains the destination for generated briefs. Generating a point-in-time report from a Monitor selection is a separate proposal. Keep tracked terms in issue configuration and use analysis topics as filters.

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

From the repository root, create a temporary loopback preview under the project-site path used by the demo.

```sh
preview=$(mktemp -d)
site="$preview/radar_scheduler_prototipe"
mkdir "$site"
cp ./*.html .nojekyll "$site"/
cp -R assets css data js "$site"/
python3 -m http.server 8770 --bind 127.0.0.1 --directory "$preview"
```

Open [the local dashboard](http://127.0.0.1:8770/radar_scheduler_prototipe/monitor-dashboard.html). Use the direct dashboard link for this proposal review.
