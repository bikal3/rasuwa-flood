import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { BASEMAPS } from "./layers.js";
import tameGestures from "./gestures.js";
import { DATA } from "./base.js";
import { Figcap, Metric, Table, fmt, int } from "./ui.jsx";

/**
 * "Test it yourself": move the height limit and see what it catches.
 *
 * Two files from stage 4. height_test.json has every surveyed building with its
 * height above the nearest river; height.png is that height for the ground, one
 * byte a pixel, which this thresholds in a canvas. Both are rounded up, so
 * `value <= h` here is the pipeline's own `hand <= h`, and the page opens on
 * the published figures rather than near them.
 */

// The map's red for a loss, and the site's teal a touch more saturated: the
// brand step reads grey beside red at dot size.
const LOST = "#d03b3b";
const STOOD = "#0b846f";
const GROUND = [90, 170, 255, 120];

/** One decimal, ties to even, as Python's round() does it. 770 of 800 is exactly
 *  96.25%, which the pipeline publishes as 96.2 and toLocaleString as 96.3. */
const round1 = (v) => {
  const t = v * 10, f = Math.floor(t);
  return (t - f === 0.5 ? f + (f % 2) : Math.round(t)) / 10;
};
const share = (rows, h) => round1((100 * rows.filter((b) => b[2] <= h).length) / rows.length);

export default function HeightTest({ start }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  const [h, setH] = useState(start);

  useEffect(() => {
    let gone = false;
    fetch(`${DATA}/height_test.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
      .then((x) => !gone && setD(x))
      .catch(() => !gone && setErr(true));
    return () => { gone = true; };
  }, []);

  const curve = useMemo(() => {
    if (!d) return null;
    const lost = d.buildings.filter((b) => b[3]);
    const stood = d.buildings.filter((b) => !b[3]);
    return {
      n: [lost.length, stood.length],
      at: Array.from({ length: d.max_m + 1 }, (_, m) => [share(lost, m), share(stood, m)]),
    };
  }, [d]);

  if (err) return <p className="lede">The building data did not load. Reload the page to try again.</p>;
  if (!d) return <p className="lede">Loading…</p>;

  const [lost, stood] = curve.at[h];
  const next = Math.min(h + 25, d.max_m);
  return (
    <>
      <div className="hctl">
        <label htmlFor="height">Count as flood ground everything up to</label>
        <output htmlFor="height">{h} m</output>
        <span>above the nearest river</span>
        <input id="height" type="range" min="0" max={d.max_m} step="1" value={h}
               aria-valuetext={`${h} metres: ${fmt(lost, 0)}% of destroyed and ${fmt(stood, 0)}% of standing buildings inside`}
               onChange={(e) => setH(Number(e.target.value))} />
        <button type="button" onClick={() => setH(start)} disabled={h === start}>
          Back to {start} m
        </button>
      </div>

      <div className="metrics">
        <Metric tone="red" value={`${fmt(lost, 1)}%`}
                label={`of ${int(curve.n[0])} destroyed buildings inside`} />
        <Metric value={`${fmt(stood, 1)}%`}
                label={`of ${int(curve.n[1])} standing buildings inside`} />
        <Metric tone="blue" value={`${fmt(d.area_pct[h], 1)}%`}
                label="of the study area marked as flood ground" />
      </div>

      <div className="cols">
        <div>
          <GroundMap d={d} h={h} />
          <Figcap>
            <b>Shaded ground is inside your limit.</b> Red is destroyed, green is
            standing. A filled dot is inside, a ring is outside. The ideal line
            fills every red dot and no green one.
          </Figcap>
        </div>
        <div>
          <Curve at={curve.at} h={h} start={start} onPick={setH} />
          <Figcap>
            <b>What each height would catch.</b> Drag on the chart or use the
            slider.{" "}
            {next > h && <>Going from {h} m to {next} m would add{" "}
            {fmt(curve.at[next][0] - lost, 1)} points of destroyed buildings and{" "}
            {fmt(curve.at[next][1] - stood, 1)} of standing ones.</>}
          </Figcap>
        </div>
      </div>

      <details className="plain">
        <summary>The same numbers as a table</summary>
        <div className="body">
          <Table
            cols={[
              { key: "m", label: "Up to", render: (r) => `${r.m} m` },
              { key: "a", label: "Destroyed inside", n: true },
              { key: "b", label: "Standing inside", n: true },
              { key: "c", label: "Study area", n: true },
            ]}
            rows={[5, 10, 20, 30, 40, 50, 75, 100, 150].filter((m) => m <= d.max_m).map((m) => ({
              m,
              a: `${fmt(curve.at[m][0], 1)}%`,
              b: `${fmt(curve.at[m][1], 1)}%`,
              c: `${fmt(d.area_pct[m], 1)}%`,
            }))}
          />
        </div>
      </details>
    </>
  );
}

/* ── The map ──────────────────────────────────────────────────────────────── */

function GroundMap({ d, h }) {
  const host = useRef(null);
  const draw = useRef(() => {});
  const height = useRef(h);
  height.current = h;

  useEffect(() => {
    const m = L.map(host.current, {
      zoomSnap: 0.25, zoomDelta: 0.5, wheelPxPerZoomLevel: 140, maxZoom: 17,
      preferCanvas: true,
    }).fitBounds(d.bounds);
    const bm = BASEMAPS[0];
    L.tileLayer(bm.url, { attribution: bm.attribution, maxZoom: 17 }).addTo(m);
    L.control.scale({ imperial: false }).addTo(m);
    const free = tameGestures(m);

    // Standing first, so a destroyed building is never hidden under one.
    const dots = [...d.buildings].sort((a, b) => a[3] - b[3]).map((b) => {
      const colour = b[3] ? LOST : STOOD;
      return [b[2], L.circleMarker([b[1], b[0]], {
        radius: 4, weight: 1.5, color: colour, fillColor: colour,
        fillOpacity: 0, interactive: false,
      }).addTo(m)];
    });

    // L.svgOverlay takes any element, and a canvas is one: it is placed, scaled
    // and animated with the map like an image, and stays ours to redraw.
    const canvas = document.createElement("canvas");
    let ground = null;
    const img = new Image();
    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height);
      ground = { ctx, px, byte: Uint8Array.from({ length: px.data.length / 4 }, (_, i) => px.data[i * 4]) };
      L.svgOverlay(canvas, d.bounds, { className: "hground" }).addTo(m);
      draw.current(height.current);
    };
    img.src = `${DATA}/height.png`;

    draw.current = (limit) => {
      for (const [at, dot] of dots) {
        const fillOpacity = at <= limit ? 0.9 : 0;
        if (dot.options.fillOpacity !== fillOpacity) dot.setStyle({ fillOpacity });
      }
      if (!ground) return;
      const { ctx, px, byte } = ground;
      const [r, g, b, a] = GROUND;
      for (let i = 0, j = 0; i < byte.length; i++, j += 4) {
        px.data[j] = r; px.data[j + 1] = g; px.data[j + 2] = b;
        px.data[j + 3] = byte[i] <= limit ? a : 0;
      }
      ctx.putImageData(px, 0, 0);
    };
    draw.current(height.current);

    return () => {
      img.onload = null;
      draw.current = () => {};
      free();
      m.remove();
    };
  }, [d]);

  useEffect(() => draw.current(h), [h]);

  return (
    <div className="hmap">
      <div className="mapfill" ref={host}
           aria-label="Map of destroyed and standing buildings, with the ground inside the height limit shaded" />
    </div>
  );
}

/* ── The chart ────────────────────────────────────────────────────────────── */

const W = 460, H = 330, PAD = { l: 42, r: 12, t: 30, b: 42 };

function Curve({ at, h, start, onPick }) {
  const max = at.length - 1;
  const x = (m) => PAD.l + (m / max) * (W - PAD.l - PAD.r);
  const y = (p) => H - PAD.b - (p / 100) * (H - PAD.t - PAD.b);
  const line = (k) => at.map((v, m) => `${m ? "L" : "M"}${x(m).toFixed(1)},${y(v[k]).toFixed(1)}`).join("");
  const pick = (e) => {
    if (e.type === "pointermove" && !e.buttons) return;
    const box = e.currentTarget.getBoundingClientRect();
    const m = (((e.clientX - box.left) / box.width) * W - PAD.l) / (W - PAD.l - PAD.r);
    onPick(Math.round(Math.min(1, Math.max(0, m)) * max));
  };
  return (
    <div className="hcurve">
      <p className="hkey">
        <span><i style={{ background: LOST }} />Destroyed</span>
        <span><i style={{ background: STOOD }} />Standing</span>
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" onPointerDown={pick} onPointerMove={pick}
           aria-label="Share of destroyed and of standing buildings inside the limit, by height. The same numbers are in the table below.">
        {[0, 25, 50, 75, 100].map((p) => (
          <g key={p}>
            <line className="grid" x1={PAD.l} x2={W - PAD.r} y1={y(p)} y2={y(p)} />
            <text x={PAD.l - 7} y={y(p) + 4} textAnchor="end">{p}%</text>
          </g>
        ))}
        {[0, 50, 100, max].map((m) => (
          <text key={m} x={x(m)} y={H - PAD.b + 18} textAnchor={m === max ? "end" : "middle"}>{m} m</text>
        ))}
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 6} textAnchor="middle">height above the nearest river</text>
        <line className="used" x1={x(start)} x2={x(start)} y1={PAD.t} y2={H - PAD.b} />
        <path d={line(0)} stroke={LOST} />
        <path d={line(1)} stroke={STOOD} />
        <line className="now" x1={x(h)} x2={x(h)} y1={PAD.t - 6} y2={H - PAD.b} />
        <text className="now" x={Math.min(Math.max(x(h), PAD.l + 14), W - PAD.r - 18)} y={PAD.t - 12} textAnchor="middle">{h} m</text>
        <circle cx={x(h)} cy={y(at[h][0])} r="5" fill={LOST} />
        <circle cx={x(h)} cy={y(at[h][1])} r="5" fill={STOOD} />
      </svg>
    </div>
  );
}
