"""Stage 7 -- the valley as a pen-and-ink drawing, for the site's front page.

    python pipeline/stage7_drawing.py

Reads   data/raster/dem.tif                    (stage 1)
Writes  web/public/data/valley.webp            the ink, on white; the page multiplies it
        web/public/data/skyline.webp           its top strip, for every other page
        web/public/data/drawing.json           the flood's path and the place names
                                               in the drawing's own coordinates,
                                               and two real profiles

The picture is an illustration, but nothing in it is made up. The viewer stands
in the air south of Betrawati looking north, every pen stroke runs down the slope
of the elevation model, and the strokes get heavier where the ground faces away
from a light in the north-west. Heights are stretched by RELIEF, and the page says so.

The projection is parallel, not perspective, on purpose: a point's screen column
is its easting and nothing else, so whether a hill hides what is behind it is one
running maximum up each column rather than a renderer.

The path is stage 3's own walk downstream from MAIN_RIVER_HEAD, on a coarser grid
and past the southern edge of the study rectangle. It is a line to look at. No
figure on the site is read from it.
"""

import json

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import rasterio
from matplotlib.collections import LineCollection
from PIL import Image
from rasterio.enums import Resampling
from rasterio.warp import transform as warp
from scipy.ndimage import gaussian_filter, map_coordinates

import config as cfg
from stage3_corridor import accumulate, d8, fill_pits, pad

CELL = 40.0                    # m; half the DEM's detail is finer than a pen
WEST, EAST = 317_000, 367_500  # drawn frame, UTM 45N
SOUTH, NORTH = 3_092_500, 3_144_000
TILT = 0.40                    # screen metres per metre of northing
RELIEF = 1.40                  # screen metres per metre of height
WIDTH = 2200                   # px
INK = "#18283f"
ICE = "#7fa6bd"
SNOWLINE = 5000                # m; above this the ink turns to the blue of ice

# Label, lon, lat. The zones are config's; the peak is a landmark for the reader.
PEAK = ("Langtang Lirung", 85.5167, 28.2561)
NAMED = {"Z1": "Rasuwagadhi", "Z2a": "Timure", "Z4": "Syabrubesi", "Z5": "Betrawati"}


def load():
    with rasterio.open(cfg.RASTER / "dem.tif") as src:
        k = CELL / src.res[0]
        shape = (int(src.height / k), int(src.width / k))
        z = src.read(1, out_shape=shape, resampling=Resampling.average).astype(float)
        return z, src.bounds.left, src.bounds.top


def river_path(z, head):
    """Cells from the collapse to the edge of the DEM, in order. -> (rows, cols)"""
    e = pad(np.where(z >= cfg.DEM_MIN_M, z, np.nan), np.nan)
    valid = np.isfinite(e)
    filled = fill_pits(e, valid)
    recv, order = d8(filled, valid)
    drainage = accumulate(recv, order, valid) * CELL * CELL / 1e6
    r0, c0 = int(head[0]) + 1, int(head[1]) + 1
    n = int(600 / CELL)
    near = drainage[r0 - n:r0 + n + 1, c0 - n:c0 + n + 1]
    dr, dc = np.unravel_index(near.argmax(), near.shape)
    i = (r0 - n + dr) * e.shape[1] + c0 - n + dc
    out = []
    while recv[i] != i:
        out.append(i)
        i = recv[i]
    r, c = np.divmod(np.array(out), e.shape[1])
    return r - 1, c - 1


def horizon_visible(height):
    """True where nothing nearer the viewer (a later row) stands higher on screen.

    `height` is screen height, rows north to south. Ties are visible.
    """
    nearer = np.maximum.accumulate(height[::-1], axis=0)[::-1]
    return height >= nearer


def strokes(z, rng):
    """Hachures: short lines run downhill from jittered seeds. -> (N, K, 2) row/col, shade"""
    gy, gx = np.gradient(z, CELL)
    slope = np.hypot(gx, gy)
    # Lambert shading off a light in the north-west, 40 degrees up.
    lx, ly, lz = -0.62, -0.45, 0.64
    lit = (-gx * lx - gy * ly + lz) / np.sqrt(1 + slope ** 2)
    dark = np.clip((0.86 - lit) / 0.95, 0, 1) * np.clip(slope / 0.25, 0, 1)

    step = 1.75
    rr, cc = np.mgrid[2:z.shape[0] - 2:step, 2:z.shape[1] - 2:step]
    r = rr.ravel() + rng.uniform(-.8, .8, rr.size)
    c = cc.ravel() + rng.uniform(-.8, .8, rr.size)
    d = map_coordinates(dark, [r, c], order=1)
    keep = rng.random(r.size) < 0.05 + 0.80 * d ** 1.2
    r, c, d = r[keep], c[keep], d[keep]

    line = [(r, c)]
    for _ in range(5):
        vr = map_coordinates(gy, [r, c], order=1)
        vc = map_coordinates(gx, [r, c], order=1)
        n = np.hypot(vr, vc) + 1e-6
        reach = 0.55 + 0.75 * d
        r, c = r - vr / n * reach, c - vc / n * reach
        line.append((r, c))
    return np.stack([np.stack(p, -1) for p in line], 1), d


def main():
    raw, left, top = load()
    lonlat = lambda lon, lat: [v[0] for v in warp("EPSG:4326", cfg.CRS, [lon], [lat])]
    cell = lambda x, y: ((top - y) / CELL - .5, (x - left) / CELL - .5)

    pr, pc = river_path(raw, cell(*lonlat(*cfg.MAIN_RIVER_HEAD)))

    r0, r1 = int((top - NORTH) / CELL), int((top - SOUTH) / CELL)
    c0, c1 = int((WEST - left) / CELL), int((EAST - left) / CELL)
    z = gaussian_filter(raw, 1.1)[r0:r1, c0:c1]
    rows, cols = z.shape
    lift = lambda r, h: (rows - r) * CELL * TILT + h * RELIEF     # screen height, m
    up = lift(np.arange(rows)[:, None], z)
    seen = horizon_visible(up)

    lo, hi = np.percentile(up[-1], 1), up.max() + 900
    w_m, h_m = cols * CELL, hi - lo
    px = WIDTH / w_m
    H = int(round(h_m * px))

    rng = np.random.default_rng(26)
    seg, dark = strokes(z, rng)
    R, C = seg[..., 0], seg[..., 1]
    zz = map_coordinates(z, [R, C], order=1, mode="nearest")
    vis = map_coordinates(seen.astype(float), [R, C], order=1).min(1) > .45
    X, Y = C * CELL, lift(R, zz) - lo

    # The drawing gives out toward its edges the way an engraver's does, rather
    # than stopping at a rule: strokes thin away over the outer few kilometres.
    edge = np.minimum.reduce([C[:, 0] / 90, (cols - C[:, 0]) / 90, (rows - R[:, 0]) / 170])
    fade = np.clip(edge + rng.uniform(-.25, .1, len(edge)), 0, 1)
    ok = vis & (fade > .12)
    snow = zz[:, 0] > SNOWLINE

    fig = plt.figure(figsize=(WIDTH / 200, H / 200), dpi=200)
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set(xlim=(0, w_m), ylim=(0, h_m))
    ax.axis("off")
    for sel, colour in ((ok & snow, ICE), (ok & ~snow, INK)):
        ax.add_collection(LineCollection(
            np.stack([X[sel], Y[sel]], -1), colors=colour, capstyle="round",
            linewidths=(.17 + .40 * dark[sel] ** 1.4) * fade[sel], alpha=.92))

    # Ridgelines: a visible cell with hidden ground straight behind it is an edge
    # against the next hill back. That line is what makes it read as a drawing.
    ridge = seen[1:] & ~seen[:-1]
    rr, cc = np.nonzero(ridge)
    rr += 1
    y = up[rr, cc] - lo
    drop = np.zeros(len(rr))
    for k in range(1, 26):
        back = np.maximum(rr - k, 0)
        drop += ~seen[back, cc]
    near = {}
    for a, b, h, d in zip(rr, cc, y, drop):
        near.setdefault(b, []).append((h, d, a))
    lines, widths = [], []
    for b in range(cols - 1):
        for h, d, a in near.get(b, []):
            best = min(near.get(b + 1, []), key=lambda q: abs(q[0] - h), default=None)
            if best and abs(best[0] - h) < 260:
                f = np.clip(min(b / 90, (cols - b) / 90, (rows - a) / 170), 0, 1)
                lines.append([(b * CELL, h), ((b + 1) * CELL, best[0])])
                widths.append((.22 + .05 * min(d, 18)) * f)
    ax.add_collection(LineCollection(lines, colors=INK, linewidths=widths, capstyle="round"))
    sky = up.max(0) - lo
    f = np.clip(np.minimum(np.arange(cols), cols - np.arange(cols)) / 90, 0, 1)
    pts = np.stack([np.arange(cols) * CELL, sky], -1)
    ax.add_collection(LineCollection(np.stack([pts[:-1], pts[1:]], 1), colors=INK,
                                     linewidths=1.0 * f[1:], capstyle="round"))

    fig.canvas.draw()
    rgba = np.asarray(fig.canvas.buffer_rgba()).copy()
    plt.close(fig)
    # On white, not transparent: an alpha channel this busy triples the file. The
    # page multiplies it onto its paper, which leaves the ink and drops the white.
    dest = cfg.ROOT / "web" / "public" / "data"
    ink = Image.fromarray(rgba[..., :3])
    ink.save(dest / "valley.webp", quality=38, method=6)
    # The skyline alone, for the sidebar and the banner on every other page, so a
    # reader who lands on one of those does not fetch the whole valley for it.
    ink.crop((0, 40, WIDTH, 600)).resize((WIDTH * 3 // 4, 420)).save(
        dest / "skyline.webp", quality=36, method=6)

    # -- what the page draws on top, in the same pixels ---------------------------
    def at(r, c, h):
        return [round(c * CELL * px, 1), round((h_m - (lift(r, h) - lo)) * px, 1)]

    smooth = gaussian_filter(raw, 1.1)
    k = (pr >= r0) & (pr < r1 - 20) & (pc >= c0) & (pc < c1)
    fr, fc = pr[k] - r0, pc[k] - c0
    fz = np.minimum.accumulate(smooth[pr[k], pc[k]])
    fr_, fc_ = gaussian_filter(fr.astype(float), 2.5), gaussian_filter(fc.astype(float), 2.5)
    idx = np.unique(np.r_[0:len(fr):4, len(fr) - 1])
    path = [at(fr_[i], fc_[i], fz[i]) for i in idx]

    ends = {NAMED[z_[0]]: z_[2:4] for z_ in cfg.ZONES if z_[0] in NAMED}
    river_cells = np.stack([fr_, fc_], -1)
    labels = []
    for name, (lon, lat) in ends.items():
        r, c = cell(*lonlat(lon, lat))
        i = int(np.hypot(*(river_cells - [r - r0, c - c0]).T).argmin())
        x, y = at(fr_[i], fc_[i], fz[i])
        labels.append({"name": name, "x": x, "y": y, "at": round(i / len(fr), 3)})
    r, c = (int(v) for v in cell(*lonlat(*PEAK[1:])))
    n = 25
    box = smooth[r - n:r + n, c - n:c + n]
    a_, b_ = np.unravel_index(box.argmax(), box.shape)
    x, y = at(r - n + a_ - r0, c - n + b_ - c0, box.max())
    peak = {"name": PEAK[0], "x": x, "y": y}

    # -- two real profiles, for the page that explains the method -----------------
    step = np.hypot(np.diff(pr), np.diff(pc)) * CELL
    km = np.r_[0, np.cumsum(step)] / 1000
    bed = np.minimum.accumulate(raw[pr, pc])
    last = int(np.hypot(*(river_cells - [cell(*lonlat(*ends["Betrawati"]))[0] - r0,
                                         cell(*lonlat(*ends["Betrawati"]))[1] - c0]).T).argmin())
    s = np.unique(np.linspace(0, last, 90).astype(int))
    long = {"km": km[s].round(2).tolist(), "m": bed[s].round().tolist(),
            "places": [{"name": l["name"], "km": round(float(km[int(l["at"] * len(fr))]), 1)}
                       for l in labels]}

    # Straight across the valley at Timure, west to east.
    x0, y0 = lonlat(*ends["Timure"])
    r, c = cell(x0, y0)
    i = int(np.hypot(pr - r, pc - c).argmin())
    span = np.arange(-1500, 1501, 50)
    ground = map_coordinates(raw, [np.full(span.size, pr[i]), pc[i] + span / CELL], order=1)
    cross = {"place": "Timure", "x": span.tolist(), "m": ground.round().tolist()}

    (dest / "drawing.json").write_text(json.dumps({
        "w": WIDTH, "h": H, "relief": round(RELIEF / (1 - TILT ** 2) ** .5, 1), "path": path,
        "labels": labels, "peak": peak, "long": long, "cross": cross,
    }, separators=(",", ":")))
    print(f"  {int(ok.sum()):,} strokes, {len(lines):,} ridge segments, {WIDTH}x{H}")
    print(f"  valley.webp {(dest / 'valley.webp').stat().st_size / 1024:.0f} kB, "
          f"path {len(path)} points, {km[last]:.0f} km to Betrawati")


def demo():
    """A hill hides the valley behind it and not the one in front."""
    h = np.array([[5.], [1.], [4.], [0.]])            # north to south
    assert horizon_visible(h).ravel().tolist() == [True, False, True, True]


if __name__ == "__main__":
    demo()
    main()
