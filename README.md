# Israeli media ties map

Open `index.html` or `interactive.html` for the self-contained interactive map. The two entry points embed identical data, portraits and logos. `data/map.json` is the reviewed snapshot. `data/netdata.json` preserves the original input. [Sources, coverage and remaining gaps](audit.html) documents the audit.

## Historical windows

The outlet and political controls initially look back eight and four years respectively from the dataset’s `asOf` date. Select **All history** for either category to include undated records in that category. Each relationship’s `periods` array contains sourced activity intervals or dated observations. Each item has `from`, `to`, `src` and `label`. Dates preserve day, month or year precision. A year-only or month-only end must establish overlap at its earliest possible date. A single-day filing records what the filing establishes on that day. Gaps between observations stay open.

Actor records use `servicePeriods` for political office and `placementPeriods` for the documented affiliation. Selected political windows determine core eligibility and camp placement. A media role can remain visible under **Show unassigned** when political evidence falls outside the chosen period. A lightly tinted outer band with a dotted edge marks placements based solely on association with a political figure. The layout skips empty rings and camps. The URL reflects the filter settings.

The full-screen canvas supports drag, pinch, wheel zoom and keyboard access through the node finder. The default view hides the unassigned camp and every incident tie. The toggle counts the extra direct outlet ties available at the selected dates. After applying both time windows and the camp toggle, the map follows the remaining sourced relationships from outlets. A person outside the political core must have a qualifying outlet credit, a qualifying role through a visible media organization, or a documented role as the named intermediary on such a contributor’s political path. Political placements describe documented relationships. A named personal intermediary can establish an indirect connection when both steps have evidence. It does not imply agreement or party membership. The positive outlet relationships cover work, publishing, ownership and funding. Jobs, ownership and political service may be historical.

Line color follows the documented political placement of the source actor in the selected period. Work-only links and sources without political placement use gray. An outlet with an audience measure has a neutral gray fill and matching rim segments for visible, documented equity owners. A grant or publishing role alone cannot establish an ownership rim. The edge’s reviewed `strokeClass` sets its width, opacity, pattern and layout attraction. A dated period can override the edge class when its source supports a narrower role. The map uses the broadest documented scope among qualifying periods. Documented capital or institutional ties with unspecified rights use a medium solid stroke. Spouses or partners, siblings and parent–child ties use a prominent solid family line. The outer camp ring describes the evidence for political placement. Stroke weight describes the documented remit, not a measured editorial effect or a confidence score.

Each outlet is pulled toward its visible connections, with greater attraction for broader documented roles. Circle radius scales linearly within the outlet’s audience comparison group. The tooltip links to its measurement. A standalone logo marks missing comparable audience data. Camp members stay in their rings during dragging. Reset layout restores the initial arrangement.

Select an outlet to highlight a sourced path, or open **Trace a connection** from a person or party. Each step links to its evidence. The timeline compares qualifying activity periods, preserving gaps and the precision of the original dates. Kan 11 television and Kan Reshet Bet radio have separate service records and audience measures. The governance section of the source audit identifies appointment and dismissal powers at Kan and Channels 12, 13 and 14.

The optional **Show work-only links** control includes pairs explicitly credited on the same program. Those edges follow the outlet time window. The default still shows each person’s qualifying outlet role. A co-host credit has no weight in political camp placement. [Secondary relationships and supporting sources](audit.html#secondary) lists the public records for the latest coverage pass.

## Coverage and sources

Open [coverage.html](coverage.html) to search the six research questions by outlet. The [coverage dataset](data/coverage.json) includes the external outlet register, reverse search of political records, membership evidence, second review and research queue. Public party enrollment, party staff and internal party office have separate labels.

The messaging investigation identifies channel publishers, discussion groups, campaign organizers and buyers of paid placements. The relationship type `procurement` identifies a purchase. The dated record names the buyer and supplier where the source identifies them. Audience observations distinguish broadcast subscribers, discussion-group members, reported network subscriptions and the number of groups in a directory. [WhatsApp and Telegram findings](coverage.html#messaging-networks)

The roster cross-check records which outlet sources were searchable, the date of each accepted role and the limits of matching people by name. [Roster results and source ledger](coverage.html#roster-matches)

## Original CSV map

Open `static.html` for the original CSV visualization. It is a static app built with HTML, SVG, CSS and JavaScript. The app loads its four CSVs on each visit and fetches no external resources to draw the map. Citation links open on selection.

## Run locally

From this directory run `python3 -m http.server 3000 --bind 127.0.0.1`, then visit `http://127.0.0.1:3000/static.html`. To update the dataset, replace the four UTF-8 CSVs under `data/` and reload. **Open CSVs** also accepts the four originals with their prefixed and suffixed filenames and loads them in browser memory.

## CSV columns

| File | Columns |
| --- | --- |
| `people.csv` | `slug` is the stable actor key. `name` is the display name. `kind` identifies people and parties. `group` gives the affiliation recorded by the dataset. `camp` is R (Right), C (Centre), L (Left), F (Foreign) or N (Political NGOs). `role_summary` records the relevant role. `bio_url` cites the biography or actor background. Optional `ring` (1–4) and `short_name` override the generated ring and display label. |
| `outlets.csv` | `outlet_key` is the stable outlet key. `outlet_name` and `medium` identify the outlet and its format. `camp_on_map` is retained in the CSV for reference. Outlets are placed by shared ties. `metric_medium` gives the medium for `audience_value`. `metric_label` gives the unit, period and context. Blank values appear hollow. `is_estimate` flags estimates. `similarweb_news_rank` supplies supplementary web rank. `metric_source_url` cites the measurement, and `outlet_wiki_url` cites outlet background. |
| `ties.csv` | `tie_id` identifies the record. `person_slug` and `outlet_key` resolve the line endpoints. `person_name`, `person_group`, `camp` and `outlet_name` duplicate endpoint metadata for reference. `tie_type_code` is the short category code and `tie_type` is its descriptive label. `tie_wording` records the claim. `is_allegation` marks reported claims. `source_url` and `source_note` identify the citation and its scope. Future actor-to-actor ties can use `from_id` and `to_id`, with optional `from_type` and `to_type` set to `actor` or `outlet`. |
| `sources.csv` | `source_name` labels the citation. `url` links to it. `kind` identifies its purpose and `used_for` describes its use. Optional `source_id` supports links from a row's `source_id` or `source_ids` field. |

Stable endpoint keys should be unique across the two node tables. The application accepts common header aliases listed in `data.js`. It matches row citations to the source catalog by URL or ID. Direct URLs are shown even when they have no corresponding catalog entry.

## How the map works

- The CSV supplies camp assignments. Since this version of the people file lacks a ring column, the app estimates it from `kind` and `role_summary`: parties and documented political actions in the core, moves between media and politics in ring 2, owners and appointees in ring 3, and remaining actors in ring 4. An explicit `ring` takes priority. The compact NGO and Foreign circles use a single band.
- Outlet layout uses a deterministic simulation. Repulsion spreads the outlets, springs draw outlets with shared actor IDs together, and a short-range force separates bubbles. Dotted lines show shared actor IDs.
- Outlet area grows with the audience value relative to the largest value in its metric medium, with a minimum visible radius. The map draws five hollow bubbles from the current CSV. Estimates and web rank are labeled when supplied.
- The line legend supports filtering. Select a node or line to open its citations and evidence. The source catalog lists the audience and tie references in the source CSV, including TGI/Kantar, ICE, bizportal, SimilarWeb and the Wikipedia pages used by the dataset.
- This CSV snapshot contains 50 actors, 18 outlets and 57 ties. The Political NGOs circle is empty because there are no NGO actors in the people CSV. The tie CSV contains court, role, regulatory, ownership and reported entries. Party and NGO membership categories are supported when supplied.
