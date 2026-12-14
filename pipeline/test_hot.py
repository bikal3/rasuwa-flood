"""Checks that the site's "as of" date is the data's date, not the download's.

    python pipeline/test_hot.py

stage4_hot.py carries the HOT export's Last-Modified across as the cached file's
mtime and publishes the newest of them in summary.json. Nothing else in the
pipeline reads that date, so if the round trip is wrong the site states a
confident wrong vintage and every other check still passes -- which is worse
than stating no date at all.
"""

import tempfile
from pathlib import Path

import numpy as np

import config as cfg
import stage4_hot as s4


def test_vintage_is_the_newest_source_date():
    # Two layers, two dates: the survey is as new as its newest layer.
    with tempfile.TemporaryDirectory() as d:
        cfg.HOT = Path(d)
        for name, header in (("first_fill", "Sun, 31 Aug 2026 13:43:14 GMT"),
                             ("remapped", "Fri, 02 Oct 2026 10:03:45 GMT")):
            p = cfg.HOT / f"{name}.geojson"
            p.write_text("{}")
            s4._stamp(p, header)
        assert s4.hot_vintage() == "2026-10-02", s4.hot_vintage()


def test_missing_header_leaves_the_file_alone():
    # S3 sends Last-Modified on every object, but a mirror or proxy need not,
    # and a crash there would cost the layer rather than just its date.
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "x.geojson"
        p.write_text("{}")
        before = p.stat().st_mtime
        s4._stamp(p, None)
        assert p.stat().st_mtime == before


def test_side_valleys_are_the_background():
    # Rows 0-1 main river, rows 2-3 side valleys, row 4 off the corridor.
    corridor = np.ones((5, 10), bool)
    corridor[4] = False
    main = np.zeros((5, 10), bool)
    main[:2] = True
    observed = np.zeros((5, 10), bool)
    observed[0] = True
    change = np.zeros((5, 10), bool)
    change[0, :8] = True                # 8 of 20 main cells, all observed
    change[2, :2] = True                # 2 of 20 side cells
    change[4] = True                    # must not count anywhere

    # The survey never looked at the last five columns.
    seen = np.ones((5, 10), bool)
    seen[:, 5:] = False
    observed &= seen

    m = s4.main_river_scores(observed, change, corridor, main, seen, pixel_area=1e6)
    assert m["detected_km2"] == 8 and m["side_valley_detected_km2"] == 2, m
    assert m["surveyed_detected_km2"] == 5 and m["upstream_detected_km2"] == 3, m
    # 5 observed of the 7 corridor detections it could see, not of all 10.
    assert m["all_rivers_inside_observed_pct"] == 71.4, m
    assert m["change_rate_pct"] == 40.0 and m["side_valley_change_rate_pct"] == 10.0, m
    assert m["net_of_side_valleys_km2"] == 6.0, m      # (0.4 - 0.1) * 20 cells


def test_the_slider_byte_means_what_the_mask_means():
    # The page tests `byte <= h`; the pipeline tests `hand <= h`. Same answer or
    # the page contradicts the published figures at 50 m.
    hand = np.array([0.0, 0.2, 50.0, 50.1, 150.0, 150.1, np.nan])
    b = s4.encode_height(hand)
    assert b.tolist() == [0, 1, 50, 51, 150, 255, 255], b
    for h in range(s4.TEST_MAX_M + 1):
        assert ((b <= h) == (hand <= h)).all(), h


if __name__ == "__main__":
    for name, fn in sorted(globals().items()):
        if name.startswith("test_"):
            fn()
            print(f"  ok  {name}")
    print("\nOK - the published vintage and the main-river scores check out")
