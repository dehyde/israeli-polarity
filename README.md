# Israeli media ties map

Open `index.html` or `interactive.html` for the interactive map. Both contain the same snapshot of `data/map.json` with embedded portraits, outlet logos and Israeli party logos. The initial view places Left, Center and Right from left to right. Left is blue, Center is teal and Right is orange. A person’s detail panel explains the political tie with a source and, where applicable, a second source for the party or organization’s context. Gray marks people whose cited records establish a media role but leave their political camp unassigned. The panel also shows a larger portrait and its credit. Joint nodes show both people. Each outlet’s detail panel links to its logo source. Drag a shaded camp to move its rings and members. Drag the white background to pan. Reset layout restores the initial positions.

Political groups appear as roots in separate circles beside the Right, Center and Left political camps. Each group’s card explains its placement and links to the evidence. Moving a camp carries its adjacent group circle. Outlet links require a sourced direct role, ownership or funding, a publishing organization, or a formal party-paper relationship. Government actions, litigation alone, and unconfirmed funding claims are excluded. Political and group affiliations remain visible so readers can trace a path through a named person. Each visible direct tie pulls its outlet toward the person or organization at the other end, with equal weight per tie. Outlets with shared contributors also attract one another. Repulsion keeps logos apart and outside the camp rings. Within each ring, the layout exchanges angular positions and rotates the ring to shorten actor-to-outlet connections. Inter-camp lines use perimeter waypoints to route around intervening circles. Outlet circle radius grows linearly with the numeric audience value divided by the largest value for that metric medium. The interactive snapshot carries the primary value, medium and source from the outlets CSV in each measured outlet’s `audience` field. A null audience draws a floating logo only. Secondary metrics and web ranks are label context. Foreign actors appear alongside their documented political connections. The original input is preserved in `data/netdata.json`.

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
