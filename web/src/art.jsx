import { useEffect, useState } from "react";
import { DATA } from "./base.js";
import { int } from "./ui.jsx";

/**
 * Everything drawn rather than set in type.
 *
 * Three kinds of picture, and the page always says which it is looking at:
 * the valley and the two profiles are the elevation model, written by
 * pipeline/stage7_drawing.py; the satellites are a schematic; the marks are
 * only marks, one per page, and stand where the site used to use emoji.
 *
 * Ochre is the flood wherever it is drawn. It is not one of the map's data
 * colours (red a loss, blue a measured extent, teal neither), because a traced
 * route is none of those.
 */

/** drawing.json, or null while it loads and if it never does: every picture
 *  here illustrates something the text already says, so a page can lose one. */
function useDrawing() {
  const [d, setD] = useState(null);
  useEffect(() => {
    let gone = false;
    fetch(`${DATA}/drawing.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((x) => !gone && setD(x))
      .catch(() => {});
    return () => { gone = true; };
  }, []);
  return d;
}

const line = (pts) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join("");

/* ── The valley ───────────────────────────────────────────────────────────── */

export function Valley() {
  const d = useDrawing();
  const pct = (v, of) => `${(100 * v) / of}%`;
  return (
    <figure className="valley">
      <div className="valley-sheet">
        <img src={`${DATA}/valley.webp`} width="2200" height="1304" fetchpriority="high"
             alt="Pen-and-ink view north up the Bhote Koshi valley, ridge behind ridge, with the flood's route running from below Langtang Lirung past Rasuwagadhi, Timure and Syabrubesi to Betrawati." />
        {d && (
          <>
            <svg viewBox={`0 0 ${d.w} ${d.h}`} aria-hidden="true">
              <path className="route-case" pathLength="1" d={line(d.path)} />
              <path className="route" pathLength="1" d={line(d.path)} />
            </svg>
            <Pin x={pct(d.path[0][0], d.w)} y={pct(d.path[0][1], d.h)} at={0} kind="start">
              Ice and rock fall in here
            </Pin>
            {d.labels.map((l) => (
              <Pin key={l.name} x={pct(l.x, d.w)} y={pct(l.y, d.h)} at={l.at} kind={l.name.toLowerCase()}>
                {l.name}
              </Pin>
            ))}
            <Pin x={pct(d.peak.x, d.w)} y={pct(d.peak.y, d.h)} at={0} kind="peak">{d.peak.name}</Pin>
          </>
        )}
      </div>
      <figcaption className="figcap">
        <b>The valley, looking north.</b> Every pen stroke runs down a slope in
        the 30 m elevation model{d && <>, with heights drawn about {d.relief} times true</>}.
        The ochre line is the river the flood followed, traced downhill through
        the same model.
      </figcaption>
    </figure>
  );
}

function Pin({ x, y, at, kind, children }) {
  return (
    <span className={`pin pin-${kind}`} style={{ left: x, top: y, "--at": at }} aria-hidden="true">
      <span>{children}</span>
    </span>
  );
}

/* ── The river from the side ──────────────────────────────────────────────── */

export function LongProfile() {
  const d = useDrawing();
  if (!d) return null;
  const { km, m, places } = d.long;
  const W = 1000, H = 330, L = 86, R = 24, T = 34, B = 46;
  const end = km[km.length - 1];
  const floor = Math.floor(m[m.length - 1] / 500) * 500;
  const top = Math.ceil(m[0] / 500) * 500;
  const x = (k) => L + (k / end) * (W - L - R);
  const y = (h) => T + ((top - h) / (top - floor)) * (H - T - B);
  const pts = km.map((k, i) => [+x(k).toFixed(1), +y(m[i]).toFixed(1)]);
  const height = (k) => m[km.reduce((b, v, i) => (Math.abs(v - k) < Math.abs(km[b] - k) ? i : b), 0)];
  const ticks = [];
  for (let h = floor; h <= top; h += 1000) ticks.push(h);
  return (
    <figure className="plate is-long">
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
           aria-label={`The river bed falls from ${int(m[0])} m where the collapse entered it to ${int(m[m.length - 1])} m at Betrawati, ${Math.round(end)} km downstream.`}>
        <Hatch id="hatch-long" />
        {ticks.map((h) => (
          <g key={h}>
            <line className="rule" x1={L} x2={W - R} y1={y(h)} y2={y(h)} />
            <text x={L - 9} y={y(h) + 5} textAnchor="end">{int(h)} m</text>
          </g>
        ))}
        <path d={`${line(pts)}V${H - B}H${L}Z`} fill="url(#hatch-long)" />
        <path className="flood" d={line(pts)} />
        {places.map((p, i) => {
          // Rasuwagadhi and Timure are 3 km apart, so names step up in turn.
          const py = y(height(p.km)), up = i % 2 ? 26 : 58;
          return (
            <g key={p.name}>
              <line className="lead" x1={x(p.km)} x2={x(p.km)} y1={py - 6} y2={py - up} />
              <circle cx={x(p.km)} cy={py} r="4.5" />
              <text className="hand" x={x(p.km) + (i === places.length - 1 ? -4 : 6)} y={py - up + 2}
                    textAnchor={i === places.length - 1 ? "end" : "start"}>{p.name}</text>
            </g>
          );
        })}
        <text x={L} y={H - 14}>Collapse meets the river</text>
        <text x={W - R} y={H - 14} textAnchor="end">{Math.round(end)} km downstream</text>
      </svg>
      <figcaption className="figcap">
        <b>The way down.</b> The river bed from where the collapse entered the
        Lhende Khola to Betrawati, read from the elevation model: a drop of about{" "}
        {int(Math.round((m[0] - m[m.length - 1]) / 100) * 100)} m. Height is
        stretched against distance.
      </figcaption>
    </figure>
  );
}

/* ── The valley from the end ──────────────────────────────────────────────── */

export function CrossSection({ limit }) {
  const d = useDrawing();
  if (!d) return null;
  const { x: xs, m, place } = d.cross;
  const low = m.indexOf(Math.min(...m));
  const keep = xs.map((_, i) => i).filter((i) => Math.abs(xs[i] - xs[low]) <= 700);
  // One scale for both axes: this one is the valley's true shape.
  const k = 0.42, W = 600, H = 330, base = H - 34;
  const X = (v) => +(W / 2 + (v - xs[low]) * k).toFixed(1);
  const Y = (h) => +(base - (h - m[low]) * k).toFixed(1);
  const ground = keep.map((i) => [X(xs[i]), Y(m[i])]);
  const level = Y(m[low] + limit);
  const [x0, x1] = [ground[0][0], ground[ground.length - 1][0]];
  return (
    <figure className="plate">
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
           aria-label={`Cross-section of the valley at ${place}. Only a narrow strip at the bottom lies within ${limit} m above the river.`}>
        <Hatch id="hatch-cross" />
        <clipPath id="air"><path d={`${line(ground)}V0H${x0}Z`} /></clipPath>
        <rect className="reach" clipPath="url(#air)" x={x0} width={x1 - x0} y={level} height={base - level + 2} />
        <path d={`${line(ground)}V${H}H${x0}Z`} fill="url(#hatch-cross)" />
        <path className="land" d={line(ground)} />
        <line className="lead" x1={W / 2 - 150} x2={W / 2 + 128} y1={level} y2={level} strokeDasharray="5 4" />
        <text className="hand" x={W / 2 + 6} y={level - 62} textAnchor="middle">{limit} m above the river</text>
        <line className="lead" x1={W / 2 + 6} x2={W / 2 + 6} y1={level - 54} y2={level - 4} />
        <text x={W / 2} y={H - 9} textAnchor="middle" className="on-hatch">river</text>
      </svg>
      <figcaption className="figcap">
        <b>Height above the river.</b> The real valley at {place}, west to east,
        with height and width at the same scale. Ochre is everything within{" "}
        {limit} m above the river: the ground this site calls the corridor.
      </figcaption>
    </figure>
  );
}

/* ── Two satellites ───────────────────────────────────────────────────────── */

export function TwoSatellites() {
  const cloud = "M96 176c-26 0-34-30-8-36 2-26 38-32 50-12 14-20 48-16 54 8 20-14 46-2 44 18 14-8 34 0 34 14h54c-2-16 18-26 32-16 2-24 38-32 52-12 14-18 46-14 52 8 22-6 38 8 34 28Z";
  return (
    <figure className="plate">
      <svg viewBox="0 0 600 330" role="img"
           aria-label="Diagram: the camera satellite's view stops at the cloud, the radar satellite's pulse goes through it to the ground and back.">
        <Hatch id="hatch-sat" />
        <path d="M0 282q90-26 170-6t150 4 130-14 150 10v54H0Z" fill="url(#hatch-sat)" />
        <path className="land" d="M0 282q90-26 170-6t150 4 130-14 150 10" />
        <path className="sight" d="M150 66 112 132M150 66l38 62" />
        <path className="pulse" d="M424 70 398 262M440 70l22 190M410 118q18 10 36 0M405 158q24 12 47 0M400 198q29 14 57 0M396 236q34 16 68 0" />
        <path className="cloud" d={cloud} />
        <Craft x={150} y={46} />
        <Craft x={432} y={46} />
        <text className="hand" x="150" y="20" textAnchor="middle">Sentinel-2, a camera</text>
        <text className="hand" x="432" y="20" textAnchor="middle">Sentinel-1, a radar</text>
        <text x="150" y="222" textAnchor="middle">sees only the cloud</text>
        <text x="592" y="222" textAnchor="end">reaches the ground</text>
      </svg>
      <figcaption className="figcap">
        <b>Why two satellites.</b> A schematic, not to scale. The flood came in
        the monsoon, so for much of the valley the radar was the only one that
        saw anything.
      </figcaption>
    </figure>
  );
}

function Craft({ x, y }) {
  return (
    <g className="craft" transform={`translate(${x} ${y})`}>
      <path d="M-12-10h24v20h-24ZM-12 0h-8M12 0h8M-54-8h34V8h-34ZM20-8h34V8H20Z" />
      <path className="thin" d="M-43-8V8M-31-8V8M31-8V8M43-8V8" />
    </g>
  );
}

/** Pen hatching for ground. One per figure, so an id is never defined twice. */
function Hatch({ id }) {
  return (
    <defs>
      <pattern id={id} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
        <line className="hatch" x1="0" x2="0" y1="0" y2="7" />
      </pattern>
    </defs>
  );
}

/* ── One mark per page ────────────────────────────────────────────────────── */

/** n short strokes from (x, y), each shifted by (sx, sy), lengths a little
 *  uneven, because a row of identical ones reads as a texture and not a hand. */
const hatch = (x, y, dx, dy, n, sx, sy) =>
  Array.from({ length: n }, (_, i) => {
    const f = [1, .72, .9, .6, .82][i % 5];
    return `M${(x + i * sx).toFixed(1)} ${(y + i * sy).toFixed(1)}l${(dx * f).toFixed(1)} ${(dy * f).toFixed(1)}`;
  }).join("");

// `o` is the ochre wash, laid down first; `d` the outline; `h` the hatching.
const MARKS = {
  home: {
    o: "M56 50c-10 8 14 12 2 20-8 6-22 8-26 16h34c2-8 16-12 14-20-2-9-16-8-12-16Z",
    d: "M4 86 34 32l10 14L66 10l24 38 8-10 18 48M56 50c-10 8 14 12 2 20-8 6-22 8-26 16M68 50c-4 8 10 7 12 16 2 8-12 12-14 20",
    h: hatch(68, 18, 6, 22, 6, 4, 5) + hatch(36, 40, 5, 16, 4, 3, 5) + hatch(100, 46, 5, 18, 4, 3.4, 8),
  },
  map: {
    o: "M58 20c-8 14 12 20 4 32-6 10-14 10-14 22l10 3c0-10 10-12 14-22 5-14-10-18-4-32Z",
    d: "M10 20 42 10 78 22l32-10v60L78 82 42 70 10 80ZM42 10v60M78 22v60M58 20c-8 14 12 20 4 32-6 10-14 10-14 22M68 23c-6 14 9 18 4 32-4 10-14 12-14 22M94 32a6 6 0 1 1 .1 0ZM94 32v14",
    h: hatch(16, 30, 10, -3, 5, 0, 8) + hatch(84, 58, 12, -4, 3, 0, 7),
  },
  compare: {
    o: "M66 12c22 10 2 22 14 34 10 12 24 18 20 34H68V12Z",
    d: "M8 12h104v68H8ZM60 6v80M30 12c8 12-8 20 0 34 6 12 14 20 10 34M35 12c8 12-8 20 0 34 6 12 14 20 10 34M66 12c22 10 2 22 14 34 10 12 24 18 20 34M54 46l-5-4v8ZM66 46l5-4v8Z",
    h: hatch(13, 22, 9, 5, 6, 0, 9) + hatch(96, 18, 10, 5, 4, 1, 8),
  },
  test: {
    o: "M4 62c14-8 24 6 38 0h36c14 6 24-8 38 0v24H4Z",
    d: "M48 6h24v80H48ZM48 16h12M48 26h8M48 36h12M48 46h8M48 56h12M4 62c14-8 24 6 44 0M72 62c20 6 30-8 44 0M78 62l12-7v14Z",
    h: hatch(8, 72, 14, 0, 2, 4, 7) + hatch(94, 74, 14, 0, 2, -4, 7),
  },
  terrain: {
    o: "M42 60h34l-8 14H50Z",
    d: "M6 14c14 2 20 30 36 46l8 14h18l8-14c16-10 20-42 38-46M42 60h34M6 14v72h108V14",
    h: hatch(12, 30, 0, 26, 5, 7, 7) + hatch(82, 60, 0, 22, 5, 7, -9),
  },
  satellites: {
    o: "M22 86c20-14 54-14 76 0Z",
    d: "M50 18h20v18H50ZM50 27h-7M70 27h7M12 19h31v16H12ZM77 19h31v16H77ZM22 86c20-14 54-14 76 0M52 46q8 5 16 0M47 56q13 7 26 0M42 66q18 8 36 0",
    h: "M22 19v16M33 19v16M87 19v16M98 19v16" + hatch(54, 21, 0, 12, 4, 4, 0),
  },
  exposure: {
    o: "M4 60c12-10 22 4 36-4s24 8 38 0 24 2 38-4v34H4Z",
    d: "M34 57V36h40v22M28 38 54 14l26 24M48 57V44h12v13M4 60c12-10 22 4 36-4s24 8 38 0 24 2 38-4M8 74q14-8 28 0t28 0 28 0 20 0M92 56l6-26 8 22",
    h: hatch(54, 18, 14, 14, 5, -4.6, 4.6) + hatch(66, 40, 0, 14, 3, 3, 0),
  },
  how: {
    o: "M58 44c8 6 4 14 16 20s26 8 40 22H70c-4-12-18-22-20-36Z",
    d: "M4 86 44 10l12 16 8-6 24 40M50 50c2 14 16 24 20 36M58 44c8 6 4 14 16 20s26 8 40 22M46 34l7-3 5 6-5 6-7-3ZM62 34l5-2 3 5-5 3ZM56 52l4-2 3 4-4 3Z",
    h: hatch(40, 22, -4, 20, 6, -5, 9) + hatch(66, 26, 4, 12, 4, 5, 8),
  },
  glossary: {
    o: "M60 24c12-10 30-10 48-6v52c-18-4-36-4-48 6Z",
    d: "M60 24c-12-10-30-10-48-6v52c18-4 36-4 48 6 12-10 30-10 48-6V18c-18-4-36-4-48 6ZM60 24v52",
    h: hatch(20, 29, 30, 4, 5, 0, 8) + hatch(69, 33, 30, -4, 5, 0, 8),
  },
  method: {
    o: "M10 74h100v10H10Z",
    d: "M10 74h100v10H10ZM60 8a5 5 0 1 1-.1 0ZM57 18 34 70M63 18l23 52M46 44q14 8 28 0",
    h: hatch(18, 74, 0, 7, 12, 8, 0) + hatch(60, 20, -8, 18, 1, 0, 0),
  },
  downloads: {
    o: "M22 44h76v12H22Z",
    d: "M14 22h92v62H14ZM14 43h92M14 63h92M52 32h16M52 53h16M52 74h16M22 22l6-12h64l6 12",
    h: hatch(34, 13, -3, 7, 9, 6.4, 0) + hatch(20, 80, 8, -10, 3, 7, 0),
  },
};

export function Mark({ id }) {
  const m = MARKS[id];
  return (
    <svg className="mark" viewBox="0 0 120 92" aria-hidden="true">
      <path className="wash" d={m.o} />
      <path d={m.d} />
      <path className="thin" d={m.h} />
    </svg>
  );
}
