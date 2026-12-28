import { useEffect, useState } from "react";
import { Mark } from "./art.jsx";
import { ROUTES } from "./routes.mjs";
import { DATA, href } from "./base.js";
import { longDate } from "./ui.jsx";
import PAGES from "./pages.jsx";

/**
 * The app shell: masthead, page, contents, foot.
 *
 * Every page needs summary.json, so the fetch, the loading state and the error
 * state live here once rather than nine times. late.json rides along as
 * `s.late`: it is stage 6's, which is optional, so a build without it loses one
 * section rather than every page. The page components are pure functions of
 * that object.
 *
 * Navigation is ordinary links to real files. There is no router: build.mjs
 * writes an index.html per route, so the browser's own navigation handles back,
 * forward, middle-click, refresh and deep links without a line of code.
 */
export default function Shell({ page }) {
  const [s, setS] = useState(null);
  const [err, setErr] = useState(null);
  // Which group's menu is down. On a phone one button opens the lot instead.
  const [open, setOpen] = useState(null);

  useEffect(() => {
    const get = (f) =>
      fetch(`${DATA}/${f}`).then((r) => {
        if (!r.ok) throw new Error(`${f} ${r.status}`);
        return r.json();
      });
    Promise.all([get("summary.json"), get("late.json").catch(() => null)])
      .then(([summary, late]) => setS({ ...summary, late }))
      .catch((e) => setErr(String(e)));
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => !e.target.closest?.(".masthead") && setOpen(null);
    const esc = (e) => e.key === "Escape" && setOpen(null);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const i = Math.max(0, ROUTES.findIndex((r) => r.id === page));
  const route = ROUTES[i];
  const Page = PAGES[route.id];

  return (
    <>
      <div className="masthead">
        <a className="brand" href={href("home")}>
          <Mark id="home" />
          <b>Rasuwa Flood 2026</b>
        </a>
        <button className="menu-toggle" aria-expanded={open === "all"}
                onClick={() => setOpen(open === "all" ? null : "all")}>
          {open === "all" ? "Close" : "Menu"}
        </button>
        <nav aria-label="Pages" data-open={open === "all"}>
          <NavItem r={ROUTES[0]} here={route} />
          {GROUPS.map((g) => (
            <div className="navgroup" key={g} data-open={open === g} data-here={route.group === g}>
              <button aria-expanded={open === g || open === "all"} onClick={() => setOpen(open === g ? null : g)}>
                {g}
              </button>
              <div className="navlist">
                {ROUTES.filter((r) => r.group === g).map((r) => <NavItem key={r.id} r={r} here={route} />)}
              </div>
            </div>
          ))}
        </nav>
      </div>

      <main id="main">
        {err ? (
          <>
            <h1 className="page-title">Data not loaded</h1>
            <p className="lede">
              {err}. Run <code>python pipeline/stage4_hot.py</code>, then{" "}
              <code>node web/build.mjs</code>.
            </p>
          </>
        ) : !s ? (
          <p className="lede">Loading…</p>
        ) : (
          <>
            <Page s={s} />
            <Pager prev={ROUTES[i - 1]} next={ROUTES[i + 1]} />
            <SiteFoot s={s} />
          </>
        )}
      </main>
    </>
  );
}

const GROUPS = [...new Set(ROUTES.map((r) => r.group).filter(Boolean))];

function NavItem({ r, here }) {
  return (
    <a className="nav-item" href={href(r.id)} aria-current={r.id === here.id ? "page" : undefined}>
      {r.label}
    </a>
  );
}

/** Read the site straight through, as well as looking things up in it. */
function Pager({ prev, next }) {
  if (!prev && !next) return null;
  return (
    <nav className="pager" aria-label="Previous and next page">
      {prev && (
        <a href={href(prev.id)}>
          <small>Previous</small>
          <b>{prev.label}</b>
        </a>
      )}
      {next && (
        <a className="next" href={href(next.id)}>
          <small>Next</small>
          <b>{next.label}</b>
        </a>
      )}
    </nav>
  );
}

function SiteFoot({ s }) {
  return (
    <footer>
      {/* The menu keeps its groups folded, so every page also ends on the whole
          contents, unfolded. */}
      <nav className="contents" aria-label="Contents">
        {GROUPS.map((g) => (
          <div key={g}>
            <h2>{g}</h2>
            {ROUTES.filter((r) => r.group === g).map((r) => (
              <a key={r.id} href={href(r.id)}><Mark id={r.id} />{r.label}</a>
            ))}
          </div>
        ))}
      </nav>
      <p>
        <strong>Unreviewed analysis, not an operational damage assessment.</strong>{" "}
        Presence in a source export is not evidence of damage; only the{" "}
        <code>status</code> field is. Detection thresholds are the study design's
        rather than values calibrated against reference polygons.
      </p>
      <p>
        Ground survey: {s.sources[0].org} ({s.sources[0].licence}). Imagery:{" "}
        {s.sources[1].org} ({s.sources[1].licence}). Hydropower inventory
        contributed by Niti Foundation. Basemap tiles © Esri and ©
        OpenStreetMap contributors. Full citations on the{" "}
        <a href={href("downloads")}>Data &amp; sources</a> page.
        {/* Guarded: this footer renders on every page, so a summary.json held
            in a browser cache from before the field existed would throw here
            and blank the whole site rather than merely lose a date. */}
        {s.vintage && (
          <>
            {" "}
            Ground-survey export of {longDate(s.vintage.hot_survey)}; figures
            computed {longDate(s.vintage.generated)}. Mapping continues for
            months after a response opens, so every count here is a floor.
          </>
        )}{" "}
        Source code: <a href="https://github.com/bikal3/rasuwa-flood">github.com/bikal3/rasuwa-flood</a>.
      </p>
    </footer>
  );
}
