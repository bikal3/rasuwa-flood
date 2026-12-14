"""Single source of truth for every stage. Edit here, not in the scripts.

Stage 1 (stage1_export.py) writes data/  -> open in ArcGIS Pro.
Stage 2 (stage2_analysis.py) reads data/ -> writes data/derived, data/tables, maps/.
Stage 3 (stage3_corridor.py) adds the terrain stack and the flood corridor.
Stage 4 (stage4_hot.py)      adds the HOT survey and writes web/public/data/.
Stage 5 (stage5_overlays.py) writes the before/after slider's imagery.
Stage 6 (stage6_late.py)     checks stage 2's mask against the post-monsoon view.

Paths below resolve against the repo root, one level above this file, so the
stages write to data/ and maps/ whichever directory you run them from.
"""

import math
import os
from pathlib import Path

# --- Earth Engine -----------------------------------------------------------
# `earthengine authenticate` once, then set your Cloud project id here or in the
# EE_PROJECT env var.
EE_PROJECT = os.environ.get("EE_PROJECT", "bshresthaclark")

# --- Paths ------------------------------------------------------------------
# This file lives in pipeline/; every output path below is relative to the repo
# root, one level up, so the stages write to data/ and maps/ next to web/.
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
RASTER = DATA / "raster"        # stage 1 output: raw imagery, ArcGIS-Pro ready
VECTOR = DATA / "vector"        # stage 1 output: AOI + zones
DERIVED = DATA / "derived"      # stage 2 output: indices, change rasters, damage polys
TABLES = DATA / "tables"        # stage 2 output: zonal statistics
MAPS = ROOT / "maps"            # stage 2 output: figures

# --- Study area -------------------------------------------------------------
# Proposal section 5. minx, miny, maxx, maxy in EPSG:4326.
# Widen the south edge to ~27.90 if you want Zone 5 (Betrawati) covered.
ROI = [85.25, 28.05, 85.55, 28.35]

# Export in a metric CRS so area/length stats are real metres in both ArcGIS Pro
# and Python. UTM 45N covers 84E-90E.
CRS = "EPSG:32645"

# Pixel size in metres. 10 is the Sentinel native grid and costs ~4x the bytes
# (~640 MB vs ~160 MB for the full stack).
SCALE = 20

# How far past ROI to export the DEM, in kilometres each side.
#
# Flow accumulation counts the cells upstream of each cell, and there are none
# outside the raster: on an ROI-sized DEM the Bhote Koshi enters the north edge
# carrying zero, and has to re-earn MIN_DRAINAGE_KM2 from local hillslopes
# before it is classed as a river at all. That leaves the first few kilometres
# below the border with no channel, no HAND and therefore no corridor -- which
# is Z1 Rasuwagadhi, the zone the whole study is about.
#
# The pad only has to be long enough for the trunk river to pass the threshold
# before it reaches ROI. In this gorge 12 km does that several times over.
#
# It does NOT recover the true catchment: the Poiqu's headwaters are ~100 km
# into Tibet, so drainage_km2 stays a lower bound everywhere. What it fixes is
# the classification -- whether a cell is channel -- and HAND, which only needs
# the channel to exist, not its exact upstream area.
#
# Worth it on the real DEM: with the pad the channel network runs 259 km and the
# corridor covers 4.51% of the ROI; without it, 224 km and 4.35%, and the
# missing stretch is the top few kilometres. test_corridor.py holds the same
# claim on a synthetic valley.
#
# Costs area: 12 km each side turns a 29x33 km ROI into 53x57 km, ~3x the DEM
# cells, and flow routing is linear in cells. At SCALE=20 the single band is
# ~31 MB, inside Earth Engine's ~48 MB per-request cap. At SCALE=10 it is not:
# drop this to 0 for that, or export the DEM on its own at 20 m.
DEM_PAD_KM = 12.0

# --- Event windows ----------------------------------------------------------
EVENT = "2026-08-26"
S2_PRE = ("2026-08-01", "2026-08-25")
S2_POST = ("2026-08-26", "2026-09-01")
S1_PRE = ("2026-08-08", "2026-08-25")
S1_POST = ("2026-08-26", "2026-09-01")

# --- Late post-monsoon window (stages 1 and 6) ------------------------------
# A second post-event look, weeks later, for the one question the event-window
# pair cannot answer. The monsoon left only 15.2% of the ROI with a valid
# optical pre/post pair, so wherever stage 2 fired on SAR alone there is no
# optical opinion at all -- Z2b Ghattekhola has 23.0% usable optical pixels and
# its figure rests mostly on the radar.
#
# The monsoon withdraws from central Nepal at the end of September, and it
# shows. Fraction of the ROI with a valid pre/late pair, measured at 60 m:
#
#   pre/post  2026-08-26..09-01   15.2%   <- what stage 2 ran on
#   pre/late  2026-09-28..10-07   68.7%
#   pre/late  2026-09-20..10-07   71.1%   -- 8 more days of mixing, 2.4 points
#
# The tighter window wins: four scenes, two of them near-cloudless (28 September
# at 1.6% scene cloud, 1 October at 6.9%), against a 4.5x gain in coverage.
#
# What it can and cannot say. It confirms *persistent* change -- scour, deposit,
# channel widening, buildings gone -- which is exactly what is in doubt where
# only the radar spoke. It cannot attribute that change to 26 August: five more
# weeks of monsoon, the start of post-flood recovery and ordinary vegetation
# phenology are all inside the gap. So stage 6 tests stage 2's detections and
# never replaces them, and nothing upstream of stage 6 reads this window.
S2_LATE = ("2026-09-28", "2026-10-07")

S2_BANDS = ["B2", "B3", "B4", "B8", "B11", "B12"]
# True colour only, for the before/after slider. Stage 1 exports these bands and
# stage 5 reads them back, so they live here rather than being written out twice
# and drifting.
S2_RGB = ["B4", "B3", "B2"]
S1_BANDS = ["VV", "VH"]

# --- Before/after slider (stages 1 and 5) -----------------------------------
# The slider is a picture, not the analysis, and it no longer shares the
# analysis frame. It reproduces the Copernicus image of the day for this event
# -- the Trishuli at Betrawati and Gerkhu, at the foot of the corridor, south of
# ROI -- so that the site's headline before/after is the same ground on the same
# two dates as the published one, and can be checked against it.
# https://eu-space.europa.eu/components/earth-observation-copernicus/image-of-the-day/aftermath-nepal-flash-flood
#
# Separate constants rather than a wider ROI on purpose: re-framing the picture
# must not quietly re-run the numbers. Nothing downstream of stage 1 reads these
# except stage 5.
SLIDE_ROI = [85.13, 27.92, 85.24, 28.02]
# One acquisition each, not a median of a window. A composite is the right input
# for differencing indices and the wrong thing to show someone: it is an image of
# no particular moment, and the flood was a moment.
SLIDE_PRE = "2026-08-12"
SLIDE_POST = "2026-08-27"
# The Sentinel-2 native grid. SCALE trades resolution for bytes across a 30 km
# ROI; this frame is 11 km across, so 10 m costs a few hundred KB and the
# channel is legible at the zoom people actually stop at.
SLIDE_SCALE = 10

# Sentinel-2 scene classification values kept as valid ground: 4=vegetation,
# 5=bare soil, 6=water. These are the classes where differencing a reflectance
# index between two dates is physically interpretable.
#
# Deliberately excluded, after the first run put false positives all over the
# shaded slopes:
#   2  dark / topographic shadow -- reflectance is low and noisy in these
#      gorges, so NDVI is unstable between dates and the difference blows up
#   7  unclassified -- in practice mostly thin cloud edges here
#   11 snow / ice -- fresh snowfall between the two composites is a huge index
#      change that has nothing to do with the flood
#
# Worth it on the real pair: with 2, 7 and 11 kept in, the scene-wide dNDVI
# offset debias() has to remove is +0.099 -- a fifth of the catchment clearing a
# 0.25 threshold on nothing. With them out it is +0.007.
#
# Excluding 11 means the high-altitude collapse source (proposal section 2) is
# outside what this mask can speak to; that zone needs a snow/ice-aware analysis,
# which this pipeline does not attempt.
SCL_KEEP = [4, 5, 6]
# Scene-level filter only; per-pixel SCL masking does the real work. Kept loose
# because the whole post-event window is 78-83% cloud -- a tighter scene filter
# throws away the only two post scenes there are.
S2_MAX_CLOUD = 90

NODATA = -9999.0

# --- Change-detection thresholds (proposal sections 3.2 and 5) --------------
T_DNDVI = 0.25      # vegetation loss / debris burial
T_DMNDWI = 0.30     # new standing or turbid water
T_DSAR_DB = 3.0     # |post - pre| sigma0 in dB, AFTER despeckling
# Boxcar multilook window for the SAR pair. Sentinel-1 GRD is single-look: with
# one scene per window there is no temporal averaging, so an unfiltered dB
# difference carries ~2 dB of pure speckle and a 3 dB threshold fires on noise
# across ~13% of the scene. 5x5 gives ENL ~25 and drops that to ~0.4 dB.
# Raise for cleaner masks, lower to keep fine detail on narrow channels.
SPECKLE_WIN = 5
MIN_POLY_PIXELS = 5  # drop specks when vectorising the damage mask

# --- Impact zones (proposal section 4) --------------------------------------
# (id, label, lon, lat, radius_m). Z1 is the proposal's own coordinate. The
# rest are placed from HOT's OSM layers (data/hot/), checked against the
# 12 August Sentinel-2 pass:
#   Z2a  the dry port's yard and the densest building cluster on the terrace
#   Z2b  HOT's washed-out "Ghatte Khola" bridge and the settlement beside it.
#        Not OSM's Ghatte Khola waterway, which meets the river at Timure: the
#        proposal puts Ghattekhola downstream of Timure, and the bridge agrees.
#   Z3   OSM's "Rasuwagadhi Hydropower Dam", the headworks that flooded, not
#        HOT's plant point 2 km south
#   Z4   OSM's Shyaphru Bensi place node, at the Bhote Koshi-Trishuli confluence
#   Z5   OSM's Betrawati place node
# The earlier placeholders sat up to 1.4 km off the river, on the hillside.
ZONES = [
    ("Z1", "Rasuwagadhi / Gyirong border", 85.3780, 28.2780, 2000),
    ("Z2a", "Timure dry port", 85.3675, 28.2555, 1800),
    ("Z2b", "Ghattekhola", 85.3618, 28.2267, 1500),
    ("Z3", "Rasuwagadhi HPP 111 MW", 85.3771, 28.2736, 1500),
    ("Z4", "Syabrubesi", 85.3427, 28.1646, 2000),
    ("Z5", "Betrawati", 85.1860, 27.9731, 2500),
]

# --- Palette (validated diverging/sequential/status set) --------------------
INK = "#0b0b0b"
INK_2 = "#52514e"
MUTED = "#898781"
GRID = "#e1e0d9"
SURFACE = "#fcfcfb"
SERIES_1 = "#2a78d6"
DIVERGING = ("#2a78d6", "#f0efec", "#d03b3b")  # cool <- neutral -> warm
CRITICAL = "#d03b3b"


def dem_roi():
    """ROI grown by DEM_PAD_KM on every side, EPSG:4326. See DEM_PAD_KM above.

    All four sides, not just the north: which edges have flow coming across them
    is a property of the terrain, not something worth hand-listing, and the
    Trishuli arrives from the east.
    """
    minx, miny, maxx, maxy = ROI
    dlat = DEM_PAD_KM / 111.32
    dlon = DEM_PAD_KM / (111.32 * math.cos(math.radians((miny + maxy) / 2)))
    return [minx - dlon, miny - dlat, maxx + dlon, maxy + dlat]


def ensure_dirs():
    for d in (RASTER, VECTOR, DERIVED, TABLES, MAPS):
        d.mkdir(parents=True, exist_ok=True)


def gtiff_profile(ref, count, dtype, nodata):
    """Clean GeoTIFF profile from a reference profile. Built from scratch rather
    than copied: inheriting a striped source's block sizes breaks a tiled write.
    """
    return dict(
        driver="GTiff", height=ref["height"], width=ref["width"],
        crs=ref["crs"], transform=ref["transform"],
        count=count, dtype=dtype, nodata=nodata,
        compress="deflate", tiled=True, blockxsize=256, blockysize=256,
    )


# --- Flood corridor (stage 3) ----------------------------------------------
# Stage 2 thresholds fire anywhere in the ROI. A debris flood is confined to the
# valley floor, so stage 3 keeps only the change that is hydrologically part of
# the river corridor. Two knobs define that corridor:
#
# Upstream area a cell must drain before it counts as a river rather than a
# hillslope rill. Lower = denser network = wider corridor. The DEM is exported
# past the ROI (DEM_PAD_KM) so the trunk river crosses this threshold before it
# reaches the study area rather than a few km inside it.
MIN_DRAINAGE_KM2 = 8.0
# Height Above Nearest Drainage ceiling, metres. The proposal puts the surge at
# +7 to +9 m; the rest of the budget is channel-bank relief, superelevation of a
# fast flow through bends, and SRTM's vertical error on a 30 m posting resampled
# to 20 m in terrain that is anything but flat.
#
# 50, not the 30 the surge figure alone would argue for, because the run says so:
# data/tables/change_vs_hand.csv puts the stage 2 change rate at a flat 9.2-9.6%
# from 0 m to 50 m and then falling away (7.1% by 100 m, 2.0% beyond 500 m). The
# affected plateau ends at ~50 m, so a 30 m cut was slicing through the middle of
# the signal. Re-read that table after changing the ROI or the thresholds.
HAND_MAX_M = 50.0
# Where the flood entered the drainage, (lon, lat). Stage 3 walks downstream from
# here to find the river that flooded, as opposed to every side valley that also
# drains 8 km2, and counts flood damage only within HAND_MAX_M of it.
#
# From UNU-INWEH's December 2026 brief (doi 10.53328/INB26KAU001): ice and rock
# fell from the north side of the Langtang range into the Lhende Khola about 20 km
# upstream of Rasuwagadhi. This is the point 20 km up the channel, on the tributary
# that climbs south to the Langtang range; the main stem at 20 km heads away from
# it. The change mask shows the same route, and was on screen when this was
# picked, so change along that reach agrees with the brief but is not a blind test
# of it. Nothing here comes from the survey.
#
# It was the border crossing at first, which was wrong and not harmlessly so: it
# filed 1.1 km2 of the flood's own path under "side valleys", because the survey
# stops at the border and so could not object.
MAIN_RIVER_HEAD = (85.4995, 28.3085)
# The survey's area of interest ends here, just past the border crossing. North
# of it no detection can be confirmed or denied, so none is scored against it.
SURVEY_NORTH = (85.378, 28.2825)
# SRTM voids and the reprojection collar come back as 0 m. Nothing in Rasuwa is
# at sea level, so anything below this is not ground.
DEM_MIN_M = 1.0


# --- HOT / HDX response data (stage 4) --------------------------------------
# https://data.humdata.org/dataset/hot_flood_npl -- OpenStreetMap + Overture
# vector layers for the observed flood extent, published by the Humanitarian
# OpenStreetMap Team under ODC-ODbL. Cached in data/hot/ and re-downloadable, so
# it is gitignored like the imagery.
HDX_DATASET = "hot_flood_npl"
HOT_BASE = "https://production-raw-data-api.s3.amazonaws.com/ISO3"
HOT = DATA / "hot"
# Only the layers the site actually draws. Everything else in the dataset is
# either a duplicate format or an Overture twin of an OSM layer -- the dataset
# notes say to prefer OSM for damage work, because Overture follows its own
# release cycle and misses mapping done during the response.
#
# Two prefixes, because HOT moved the OSM exports. From 20 October 2026 they
# are re-exported under NPL_FLOOD/; the copies under NPL/ still answer but
# froze at 2 October, so a refresh against them changes nothing, silently. The
# three hand-curated layers (extent, bridges, hydropower) were never moved.
# HDX's resource list is the authority if a path stops resolving:
# https://data.humdata.org/api/3/action/package_show?id=hot_flood_npl
HOT_LAYERS = {
    "flood_extent": "NPL/combined/hot_flood_npl_flood_extent.geojson",
    "aoi": "NPL_FLOOD/combined/hot_flood_npl_aoi.geojson",
    "bridge_damage": "NPL/combined/hot_flood_npl_bridge_damage.geojson",
    "hydropowers": "NPL/combined/hot_flood_npl_exposed_hydropowers.geojson",
    "destroyed_features": "NPL_FLOOD/destroyed_features/hot_flood_npl_destroyed_features_osm.geojson",
    "health_facilities": "NPL_FLOOD/health_facilities/hot_flood_npl_health_facilities_osm.geojson",
    "education_facilities": "NPL_FLOOD/education_facilities/hot_flood_npl_education_facilities_osm.geojson",
    "populated_places": "NPL_FLOOD/populated_places/hot_flood_npl_populated_places_osm.geojson",
    "waterways": "NPL_FLOOD/waterways/hot_flood_npl_waterways_osm.geojson",
    "buildings": "NPL_FLOOD/buildings/hot_flood_npl_buildings_osm_gpkg.zip",
    "roads": "NPL_FLOOD/roads/hot_flood_npl_roads_osm_gpkg.zip",
}

# --- Static site (stage 5) --------------------------------------------------
WEB = ROOT / "web"              # React source, built with esbuild
SITE_DATA = WEB / "public" / "data"   # GeoJSON + summary.json the app fetches
# The built site goes to site/, but web/build.mjs owns that path, not this file.
