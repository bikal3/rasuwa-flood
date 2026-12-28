# Rasuwa transboundary flood

Multi-sensor change detection and a terrain-derived flood corridor for the
26 August 2026 Bhote Koshi and Trishuli flood, tested against the Humanitarian
OpenStreetMap Team's ground survey and published as a public information site at
**[rasuwaflood.bikal3.com.np](https://rasuwaflood.bikal3.com.np)**.

[![The Trishuli at Betrawati on 12 and 27 August 2026 side by side: a narrow
river threading a green valley floor, and the same ground with a bare grey bed
several times wider, the fields either side of it buried under flood
deposits.](web/public/share.jpg)](https://rasuwaflood.bikal3.com.np/compare/)

The Trishuli at Betrawati, at the foot of the corridor and 30 km south of the
study rectangle, on the two Sentinel-2 passes either side of the flood, one
acquisition each, not a composite. `stage5_overlays.py` draws this from the same
two scenes it writes the site's slider from, so the picture and [the draggable
version](https://rasuwaflood.bikal3.com.np/compare/) cannot disagree. It is a
picture of the event, not evidence for the figures below: those come from the
study rectangle, which had no clear optical view from 26 August until the
monsoon withdrew five weeks later. Stage 6 is what that later view found.

Comments in the code cite the project proposal by section ("proposal §3.2") for
the thresholds, indices and impact zones. It is not in the tree; it is in git
history: `git show 3f629c2:Rasuwa_Nepal_China_Flood_Project_Proposal.md`.

## What it found

Stage 2 flags **29.5 km²** of change in 1,966 polygons across the 1,006 km²
study rectangle. Confining it to ground within 50 m above the river that flooded
leaves **2.8 km²**, from 20 km up the Lhende Khola in China down through
Rasuwagadhi and Syabrubesi. Taking off the rate the same thresholds fire in side
valleys that did not flood leaves **2.4 km²** (see [the controls](#the-controls)).

The corridor comes from a 30 m elevation model and nothing else: no imagery. It
covers 4.51% of the study area, and the ground survey lands inside it. The survey is HOT's
response export for this event
([`hot_flood_npl`](https://data.humdata.org/dataset/hot_flood_npl), ODC-ODbL),
mapped from drone, Landsat, PlanetScope and Sentinel imagery plus volunteer
field reports, independently of anything here. Figures are from the 20 October 2026 export:

| Ground evidence (n in ROI) | In HAND corridor | In detected damage (0.28% of area) |
| :-- | --: | --: |
| Destroyed buildings (800) | **96.2%** | 54.0% (193× base rate) |
| Bridges washed out (13) | **100%** | 38.5% (138×) |
| Roads destroyed (191) | **93.2%** | 42.9% (153×) |
| HOT observed flood extent | **90.8%** | 29.0% |

Only 29.0% of the observed extent is flagged because most of it is river channel
that was already water on 25 August, where a *change* detector correctly finds
nothing. Read concentration instead: where the survey looked, 91.2% of
detections land inside observed water against a 0.74% base rate, **123×**.

### The controls

Every village here is near a river, so the table above needs the other half: the
buildings the survey found still standing, all within 200 m of the flood.

| Buildings (n in ROI) | In HAND corridor | In detected damage |
| :-- | --: | --: |
| Destroyed (800) | **96.2%** | **54.0%** |
| Standing (379) | 12.9% | 1.6% |

A plain distance buffer round the same channels, widened to 152 m so it holds
the same 96.2% of destroyed buildings, takes in 23.0% of the standing ones.
Height above the river separates them better than distance from it.

The corridor follows every channel, and most did not flood. Detections are kept
only along the one that did, walked downstream from where the collapse entered the
Lhende Khola. The survey stops at the border, so the 20 km above it are a test the
survey cannot make:

| Valley floor (HAND ≤ 50 m) | Flagged as changed | Of that, still changed five weeks later |
| :-- | --: | --: |
| River that flooded, surveyed | 30.2% | 84.8% |
| River that flooded, upstream of the survey | 27.9% | 83.5% |
| Side valleys | 3.9% | 10.0% |

The upstream reach behaves like the surveyed flood and nothing like the side
valleys. Its starting point comes from the UNU brief below, and the change mask was
in view when the tributary was picked, so this agrees with that account rather than
discovering it.

The flood began as an ice-rock avalanche, not a glacial lake outburst
([UNU-INWEH, December 2026](https://unu.edu/sites/default/files/2026-12/The%202026%20Rasuwa-Bhotekoshi%20Disaster.pdf)).
Nothing here measures the source: the cloud mask drops snow and ice.

### The post-monsoon check

Stage 2 ran on a pre/post pair with **14.7%** usable optical coverage, so most of
its mask is radar evidence with no optical opinion either way. The monsoon
withdrew at the end of September and took that excuse away: the 28 September –
6 October pair covers **66.9%** of the study rectangle. Stage 6 puts the same
two spectral thresholds on it and asks whether the flagged ground still looks
changed, against the rate the same thresholds fire on ground nobody flagged:

| Ground flagged by | Still changed five weeks later | vs the 4.6% far field |
| :-- | --: | --: |
| Stage 3 flood damage | **84.4%** | 18.3× |
| of that, the part radar alone had flagged | **59.3%** | 12.9× |
| Side-valley change, not counted | 10.0% | 2.2× |
| Stage 2 change, whole rectangle | 19.6% | 4.3× |
| Nothing (HAND ≤ 50 m) | 6.7% | 1.5× |

The radar was not inventing the corridor: where it spoke alone, the first clear
optical view agrees 13 times more often than chance. And the terrain
prior is doing the work claimed for it: confining the mask to the
river that flooded takes the share that survives an independent look from 19.6% to
84.4%.

This is persistence, not attribution. The gap holds five more weeks of monsoon,
the start of recovery and ordinary phenology, so these rates are a floor on the
true positives and say nothing about what happened on 26 August. Z2b
Ghattekhola, the zone whose figure leans most on radar, goes from 23.0% optical
coverage to 97.9% and confirms at only 7.3% against its own 5.9% background:
barely above chance, so the late view does not back that zone's figure.
`stage6_late.py` says why in full.

Every figure here is recomputed by the pipeline into
`web/public/data/summary.json`, `late.json` or `data/tables/`, which is what the site reads
and what the downloads page serves. None of them is transcribed by hand.

## Quickstart

```bash
pip install earthengine-api rasterio geopandas matplotlib pandas scipy requests pillow
earthengine authenticate                     # once
export EE_PROJECT=your-gcloud-project-id

python pipeline/stage1_export.py             # ~160 MB out of Earth Engine
python pipeline/stage2_analysis.py
python pipeline/stage3_corridor.py
python pipeline/stage4_hot.py --refresh      # drop --refresh to reuse data/hot/
python pipeline/stage5_overlays.py
python pipeline/stage6_late.py               # the post-monsoon check, optional
python pipeline/stage7_drawing.py            # the front page's drawing, needs stage 1 only

cd web && npm install
node build.mjs                               # -> ../site/
node build.mjs --serve                       # watched, http://localhost:5173
```

Study area, dates, pixel size, thresholds and impact zones all live in
`pipeline/config.py`. Every stage reads it; nothing else needs editing. Run the
stages from anywhere; `config.py` resolves paths against the repo root, not its
own directory.

## Stages

| Stage | Script | Produces |
| :-- | :-- | :-- |
| 1 | `pipeline/stage1_export.py` | Sentinel-1/2 and SRTM rasters, AOI and zone vectors |
| 2 | `pipeline/stage2_analysis.py` | change rasters, damage polygons, zonal stats, plates |
| 3 | `pipeline/stage3_corridor.py` | terrain + HAND, the flood corridor, damage along the river that flooded |
| 4 | `pipeline/stage4_hot.py` | HOT ground survey, validation scores, the site's data |
| 5 | `pipeline/stage5_overlays.py` | the before/after slider's images, and the share card |
| 6 | `pipeline/stage6_late.py` | the post-monsoon optical check on stage 2's mask, and the site's `late.json` |
| 7 | `pipeline/stage7_drawing.py` | the pen drawing of the valley and the two profiles, all from the DEM |
| | `web/` | the eleven-page static site |

Each stage reads the previous one's files off disk and nothing else. No stage
calls another, so stage 1's output stands on its own in ArcGIS Pro or QGIS (it
is plain GeoTIFF and Shapefile, already projected and metric, with bands named
`B8` rather than `Band_4`), and any stage can be re-run alone.

```
pipeline/       the Python stages and their checks; everything tunable is config.py
web/            React source; routes.mjs is the page table, build.mjs writes one HTML per page
data/           stage outputs (gitignored except tables/*.csv)
maps/           matplotlib plates, committed (stage 6 adds 10 and 11)
site/           built site, gitignored -- rebuild with: cd web && node build.mjs
.node-version   pins Node 20 for the Cloudflare Pages build
```

**Where the reasoning lives.** Every script opens with a docstring listing its
exact outputs and saying why it does what it does, and every threshold in
`config.py` carries its justification beside the value. This README does not
repeat them. The ones worth reading before citing a number:

| Question | Where |
| :-- | :-- |
| Why both SAR dates come from one relative orbit | `stage1_export.py` → `shared_orbit()` |
| Why a cached file keeps its old manifest row | `stage1_export.py` → `read_manifest()` |
| Why the SAR is multilooked in linear power | `stage2_analysis.py` → `despeckle()` |
| Why each difference image is re-centred on zero | `stage2_analysis.py` → `debias()` |
| Why damage is spectral **OR** radar, never AND | `stage2_analysis.py` → `damage_mask()` |
| Which cloud classes are dropped, and what that costs | `config.py` → `SCL_KEEP` |
| Why the DEM is exported 12 km wider than the ROI | `config.py` → `DEM_PAD_KM` |
| Why `HAND_MAX_M` is 50 and not the surge's 30 | `config.py` → `HAND_MAX_M` |
| Where the flooded river starts, and why not at the border | `config.py` → `MAIN_RIVER_HEAD` |
| Why the depression fill is kept rather than filtered out | `stage3_corridor.py` → `corridor_from_dem()` |
| Why `scour_width_m` is a swath, not a channel width | `stage3_corridor.py` → `zonal_flood()` |
| Why point evidence beats area overlap for validation | `stage4_hot.py` → `hit_rate()` |
| Why the HOT cache has to be refreshed rather than kept | `stage4_hot.py` → `fetch()` |
| Why the slider frames Betrawati, not the study area | `stage5_overlays.py` |
| Why the late window is 28 Sep – 6 Oct and not wider | `config.py` → `S2_LATE` |
| Why a confirmation rate is a floor, not a true-positive rate | `stage6_late.py` |
| Why a cloudy pixel abstains instead of counting against | `stage6_late.py` → `rate()` |
| Why one fixed tone curve renders all four frames | `stage5_overlays.py` → `tone()` |

`data/tables/change_vs_hand.csv` is the one output to read before trusting the
corridor: the stage 2 change rate holds at ~9% from the river up to 50 m above
it and falls away to 2.0% beyond 500 m. If the detections were noise that
profile would be flat.

## The site

Eleven static pages in four groups, so a general reader and a specialist take
different routes through the same material:

| Group | Pages |
| :-- | :-- |
| | Overview |
| Understand | How it works · Glossary |
| Explore data | Flood map · Before & after · Test it yourself |
| Analysis | Terrain corridor · Satellite detection · Damage & exposure |
| Reference | Method & limits · Data & sources |

**Multi-page, and no router.** `web/src/routes.mjs` is the one table of pages
and `build.mjs` writes a real directory per entry, so the browser's own
navigation does the work and no host needs a rewrite rule. `build.mjs`'s own
docstring says how, and `web/src/MapView.jsx` and `gestures.js` say why the two
interactive maps behave as they do.

**A drawn atlas.** The front page is a pen drawing of the valley, and it is the
elevation model: `stage7_drawing.py` runs each stroke down a real slope and
`web/src/art.jsx` lays the flood's traced route over it. The other drawings live
in `art.jsx` too, and each caption says whether it is measured or a schematic.
Ochre is the flood wherever it is drawn; red, blue and teal keep the meanings the
map gives them.

Every figure on every page is read from `summary.json` at load time, so the prose
cannot drift from what the pipeline computed. `stage4_hot.py` writes
`web/public/data/`, which is committed for the reason `maps/` is: regenerating it
needs the stage 1–3 rasters, which need Earth Engine credentials.

## Deploy

Cloudflare Pages. Connect the repo once; every push to `main` rebuilds it.

| Setting | Value |
| :-- | :-- |
| Production branch | `main` |
| Root directory | `/` |
| Build command | `cd web && npm ci && npm run pages` |
| Output directory | `site` |
| Node version | `.node-version` pins it to 20 |

`npm run pages` is `node build.mjs && node smoke.mjs`, so a site that fails the
check never deploys. GitHub Pages would want this repository public or a paid
plan; Cloudflare Pages serves a private one free, and the DNS for `bikal3.com.np`
is already there.

## Check it

```bash
python pipeline/test_analysis.py             # stage 2, on synthetic rasters
python pipeline/test_corridor.py             # stage 3, on a valley solved on paper
python pipeline/test_overlays.py             # stage 5's tone curve
python pipeline/test_hot.py                  # stage 4's published data vintage
python pipeline/test_late.py                 # stage 6, on a scene solved on paper
cd web && node build.mjs && node smoke.mjs   # all 11 pages, in jsdom
cd web && node swipe-check.mjs               # the slider and the bars, in real Chrome
```

No pytest, no fixtures, no test framework. Each file's docstring says what it
proves and why it is written the way it is; `swipe-check.mjs` in particular
exists because jsdom has no layout, so a `clip-path` that resolves to nothing on
screen passes there.
