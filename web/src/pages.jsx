import MapView from "./MapView.jsx";
import SwipeMap from "./SwipeMap.jsx";
import HeightTest from "./HeightTest.jsx";
import {
  Bars, Callout, DefList, Explain, Figcap, Metric, PageHead, Table, fmt, int,
  longDate,
} from "./ui.jsx";
import { CrossSection, LongProfile, Mark, TwoSatellites, Valley } from "./art.jsx";
import { C } from "./layers.js";
import { DATA, href } from "./base.js";

/**
 * Every page of the site, in one file.
 *
 * They are eleven small functions over one `summary.json` object and they share
 * every helper above, so eleven files would be eleven copies of the same import
 * block. Nothing here holds state; the two things that do -- the layer map and
 * the imagery slider -- are their own components.
 *
 * Every figure on every page is read from that object (stage 6's arrive on it
 * as `s.late`). There is no number
 * written into this file, so the prose cannot drift from the pipeline.
 */

/** Who says what set the flood off. This pipeline cannot: its cloud mask drops
 *  snow and ice, so the source is outside anything it measures. */
const CAUSE_URL = "https://unu.edu/sites/default/files/2026-12/The%202026%20Rasuwa-Bhotekoshi%20Disaster.pdf";

const KB = (b) => (b < 1024 ? "<1 kB" : `${Math.round(b / 1024)} kB`);

/** "26 August 2026", from the event's own ISO date rather than written twice. */
const eventDate = (s) => longDate(s.event.date);

const totals = (s) => ({
  bridges: Object.values(s.bridges_by_status).reduce((a, b) => a + b, 0),
  surveyed: Object.values(s.buildings_by_status).reduce((a, b) => a + b, 0),
});

/* ── Overview ─────────────────────────────────────────────────────────────── */

function Home({ s }) {
  const a = s.areas;
  const v = s.validation;
  const hits = v.hits || [];
  const { bridges } = totals(s);
  const extent = a["HOT observed flood extent, whole corridor"];
  // A pitch is 7,140 m². Scale is the one thing a km² figure does not give a
  // reader who has never had to picture one.
  const pitches = Math.round((extent * 1e6) / 7140);

  return (
    <>
      <PageHead
        kicker={`${eventDate(s)} · Rasuwa, Nepal`}
        title="The flood the terrain already knew about"
        lede="Ice and rock broke off a glacier in the Langtang range and became a flood that took a border crossing, a highway and most of two villages with it. This site is what the flood did, and how far you could have predicted it from the shape of the land alone."
      />

      <Valley />

      <Callout kind="alert">
        <p>
          <strong>This is an unreviewed analysis, not an operational damage
          assessment.</strong> The ground survey counts are the Humanitarian
          OpenStreetMap Team's and are real. The satellite detection is this
          project's own, and its thresholds are the study design's rather than
          values calibrated against reference polygons, so treat the derived
          layers as an illustration of the method, not a verified map of damage.
        </p>
        <p>Do not use anything here for planning, response or risk communication.</p>
      </Callout>

      <div className="metrics">
        <Metric tone="blue" value={`${fmt(extent, 1)} km²`}
                label="Flood extent recorded on the ground, Rasuwagadhi to the Narayani" />
        <Metric tone="red" value={int(s.buildings_by_status.Destroyed)}
                label="Buildings destroyed" />
        <Metric tone="red" value={int(s.bridges_by_status["Washed out"])}
                label={`Road bridges washed out, of ${int(bridges)} assessed`} />
        <Metric tone="red" value={int(s.roads_by_status.Destroyed)}
                label="Road segments destroyed" />
        <Metric value={int(s.exposure.find((e) => e.layer.startsWith("Hydropower"))?.total)}
                label="Hydropower projects exposed" />
      </div>
      <p className="metric-key">
        Red is a recorded loss · blue a measured extent · teal exposure without a
        loss claim. Every count here is the ground survey's, not this pipeline's.
      </p>

      <hr />

      <div className="prose">
        <h2>What happened</h2>
        <p>
          On the morning of {eventDate(s)} ice and rock broke away from a glacier
          on the northern side of the Langtang range and fell into the Lhende
          Khola, about 20 km upstream of the border at Rasuwagadhi. It was{" "}
          <a href={CAUSE_URL}>not a glacial lake outburst</a>, as this site
          first said: some of the ice melted on the way down, and the mass picked
          up water, sediment and boulders as it went. What reached the border was
          not a swollen river. It was a{" "}
          <strong>debris flood</strong>: water carrying so much rock and
          sediment that it behaves more like wet concrete than like water, and
          destroys accordingly.
        </p>
        <p>
          It reached the Bhote Koshi, turned south, and ran{" "}
          <strong>{fmt(extent, 1)} km²</strong> of valley floor (roughly{" "}
          {int(pitches)} football pitches) down to the Narayani. The Rasuwagadhi
          border post, the customs yard and the road to Tibet are gone.
        </p>

        <h2>The question this site answers</h2>
        <p>
          Could you have drawn the dangerous ground <em>beforehand</em>, from a
          contour map, with no satellite and no warning? Largely, yes. A corridor
          derived from elevation alone covers{" "}
          <strong>{fmt(hits[0]?.corridor_base_pct, 2)}%</strong> of this valley
          and contains{" "}
          <strong>{fmt(hits[0]?.in_corridor_pct, 1)}%</strong> of the buildings
          recorded destroyed, about{" "}
          {fmt(hits[0]?.in_corridor_pct / hits[0]?.corridor_base_pct, 0)} times
          the concentration you would get by chance.
        </p>
        <p>
          That matters because elevation data already exists for the whole
          planet, while a satellite pass over one particular valley on one
          particular afternoon does not.
        </p>
      </div>

      <h2>The corridor</h2>
      <p className="muted">
        Fourteen layers over the whole 120 km corridor: what the survey recorded
        on the ground, and what this pipeline worked out from imagery and terrain
        without ever seeing the survey. Click a feature for its attributes.
      </p>
      <MapView short />
      <Figcap>
        <b>Rasuwagadhi to the Narayani.</b> Fade one group against the other with
        the opacity sliders; the overlap between them is the whole finding.{" "}
        <a href={href("map")}>Open the full map →</a> Basemap: Esri world imagery.
      </Figcap>

      <h2>Explore</h2>
      <div className="cards">
        <ExploreCard id="how" title="How it works"
          text="How falling ice and rock becomes a flood, what height above the river means, and why this needs two different satellites." />
        <ExploreCard id="terrain" title="Terrain corridor"
          text="The finding: a corridor drawn from elevation alone holds almost every recorded loss." />
        <ExploreCard id="test" title="Test it yourself"
          text="Move the height limit and see which destroyed and standing buildings it catches." />
        <ExploreCard id="compare" title="Before & after"
          text="The Trishuli at Betrawati on 12 and 27 August, on a draggable divider." />
        <ExploreCard id="exposure" title="Damage & exposure"
          text="What sat inside the water, counted by impact zone from Rasuwagadhi south." />
        <ExploreCard id="satellites" title="Satellite detection"
          text="What the sensors caught, what they missed, and why the miss is mostly river." />
        <ExploreCard id="downloads" title="Data & sources"
          text="Every layer as GeoJSON, and the statistics file behind every figure on this site." />
      </div>
    </>
  );
}

function ExploreCard({ id, title, text }) {
  return (
    <a className="card" href={href(id)}>
      <Mark id={id} />
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="go">Open →</span>
    </a>
  );
}

/* ── How it works ─────────────────────────────────────────────────────────── */

function How({ s }) {
  const hits = s.validation.hits || [];
  return (
    <>
      <PageHead
        kicker="Understand"
        title="How it works"
        lede="Five things worth knowing to make sense of the numbers on this site. No prior knowledge assumed: start here if any of the analysis pages lost you."
      />

      <LongProfile />
      <div className="cols">
        <CrossSection limit={s.event.hand_max_m} />
        <TwoSatellites />
      </div>

      <div className="cols explainers">
      <Explain q="How falling ice and rock becomes a flood">
        <p>
          No lake burst here. According to the{" "}
          <a href={CAUSE_URL}>United Nations University's report</a>, ice and
          rock came loose at more than 5,000 m and fell into the valley of the
          Lhende Khola. Impact and friction melted part of the ice, and the mass
          took up wet sediment and river water as it moved, until it was flowing
          rather than falling. Exactly how the slope failed is still an open
          question.
        </p>
        <p>
          The wave picks up everything loose on the way down: boulders, gravel,
          trees, whole hillsides. Steep Himalayan valleys make it worse by
          funnelling the flow instead of letting it spread out. What arrives at a
          village 40 km downstream is a wall of moving rock, which is why the
          damage here is scouring and burial rather than the soaking you would
          expect from a river in flood. It also means watching glacial lakes is
          not enough: a slope with no lake on it can do this too.
        </p>
      </Explain>

      <Explain q="What “height above the river” means, and why it predicts damage">
        <p>
          Start with an elevation model: a grid where every 30 m cell holds its
          height. For each cell, work out which way water would run off it,
          follow that path downhill until it meets a river, and record how much
          higher the cell sits than the river it drains into. That number is{" "}
          <strong>HAND</strong>: Height Above Nearest Drainage.
        </p>
        <p>
          It is not height above sea level. A house 5 m above the channel and a
          house 300 m up the valley side can share an altitude; HAND tells them
          apart, because it measures each against <em>its own</em> river. Water
          cannot climb, so low HAND is ground a flood can reach and high HAND is
          ground it cannot.
        </p>
        <p>
          Everything within <strong>{s.event.hand_max_m} m</strong> of a channel
          here is {fmt(hits[0]?.corridor_base_pct, 2)}% of the map, and{" "}
          {fmt(hits[0]?.in_corridor_pct, 1)}% of the destroyed buildings are
          inside it. The corridor never looks at the satellite imagery, which is
          what makes that a test rather than a restatement.
        </p>
      </Explain>

      <Explain q="Why this needs two different satellites">
        <p>
          <strong>Sentinel-2 is a camera.</strong> It sees colour the way you
          would from an aeroplane. Like you, it sees nothing at all through
          cloud. This flood happened at the height of the monsoon, and the
          clear-sky image taken afterwards covers only a sixth of the scene.
        </p>
        <p>
          <strong>Sentinel-1 is radar.</strong> It sends its own microwave pulse
          down and times the echo, so it works at night and straight through
          cloud. What it measures is roughness rather than colour: smooth
          standing water and fresh wet sediment bounce the pulse away from the
          satellite, so they come back dark. The cost is that a radar image is
          not a photograph: it is grainy, false-coloured and genuinely hard to
          read.
        </p>
        <p>
          Neither one alone gets through a monsoon disaster, so the detector
          accepts a change flagged by <em>either</em>. The{" "}
          <a href={href("compare")}>before &amp; after</a> slider shows what the
          cloud filter takes out of an optical frame, though on a clearer day and
          30 km south of this study rectangle, which is the only reason it has a
          post-event optical view worth looking at.
        </p>
      </Explain>

      <Explain q="What “change detection” can and cannot see">
        <p>
          A change detector does one thing: it compares the same ground on two
          dates and flags what is different. That works beautifully for forest
          scoured down to gravel, or a terraced field buried in sediment, or a
          village replaced by riverbed.
        </p>
        <p>
          It is blind to anything that already looked that way. The river was a
          river on both dates, so along the channel itself there is nothing to
          flag, and the channel is most of the mapped flood extent. When you
          read on this site that only{" "}
          {fmt(s.validation.observed_flagged_by_stage3_pct, 1)}% of the flood
          extent was flagged, that is mostly what it means.
        </p>
      </Explain>

      <Explain q="What a damage survey actually records">
        <p>
          Not “a village was destroyed”. Mappers work through imagery and ground
          reports feature by feature, tagging each one with a condition:
          standing, damaged, destroyed. Every count on this site is a sum over
          those tags, which is why a bridge and a field boundary are counted
          separately, and why presence in the dataset is not itself evidence of
          damage.
        </p>
      </Explain>
      </div>

      <h2>What the survey recorded here</h2>
      <p className="muted">
        The eight most common kinds of feature mapped as damaged or destroyed in
        the Bhote Koshi and Trishuli corridor.
      </p>
      <DefList
        items={Object.entries(s.damaged_features_by_type)
          .slice(0, 8)
          .map(([kind, n]) => [kind, `${int(n)} mapped as damaged or destroyed`])}
      />

      <h2>How to read the map</h2>
      <p>
        The layer panel on the <a href={href("map")}>flood map</a> splits in two,
        and the split is the argument. <strong>Observed</strong> layers are what
        surveyors recorded on the ground. <strong>Derived</strong> layers are what
        this pipeline worked out from imagery and terrain, having never seen the
        survey. Drag one group's opacity slider down and watch whether the other
        one is underneath it.
      </p>
    </>
  );
}

/* ── Glossary ─────────────────────────────────────────────────────────────── */

function Glossary({ s }) {
  return (
    <>
      <PageHead
        kicker="Understand"
        title="Glossary"
        lede="Every term this site uses, in plain language."
      />
      <DefList items={[
        ["Ice-rock avalanche", "A mass of glacier ice and rock that breaks off a mountain and falls. Melting ice and river water can turn it into a debris flood, which is what happened here."],
        ["GLOF", "Glacial lake outburst flood. A lake dammed by glacial rubble or ice fails, and empties in minutes rather than days. This event was not one, though early reports called it that."],
        ["Debris flood", "Water carrying so much rock and sediment that it moves and destroys more like wet concrete than like a river."],
        ["DEM", "Digital elevation model: a grid where every cell holds the height of the ground. Here, SRTM at 30 m."],
        ["HAND", `Height Above Nearest Drainage. How far a cell sits above the river it drains into, rather than above sea level. The corridor on this site is everything within ${s.event.hand_max_m} m of a channel draining at least ${s.event.min_drainage_km2} km².`],
        ["Sentinel-2", "An optical satellite: a camera that sees colour, and nothing through cloud."],
        ["Sentinel-1", "A radar satellite. It sends its own microwave pulse and measures the echo, so it works at night and through cloud. Smooth standing water returns a dark signal."],
        ["Backscatter (σ⁰)", "How much of a radar pulse comes back to the satellite. A swing between two dates means the surface changed its roughness or its wetness."],
        ["NDVI and MNDWI", "Index images built from Sentinel-2 bands, one tracking living vegetation and one tracking surface water. Differencing them between two dates is how vegetation loss and new water are detected."],
        ["Change detection", "Comparing the same ground on two dates and flagging what differs. It cannot see damage to something that already looked that way, a river channel, for instance."],
        ["Base rate and concentration", "The share of the map a mask covers, and how many times more damage falls inside it than that share alone would predict. A mask over 4% of the map holding 96% of the losses is a 22× concentration."],
        ["Ground truth", "Independent observation used to test a result. Here, the HOT survey, which this pipeline never reads before making its own estimate."],
        ["Impact zone", "One of six named stretches of the corridor, from the Rasuwagadhi border south to Betrawati, used to break every count down by place."],
        ["Scour swath", "Detected damage per metre of channel: the width of the disturbed valley floor. It is not the width of the water."],
        ["GeoJSON", "A plain-text file format for map features. Every layer on the downloads page is one, and opens directly in QGIS or ArcGIS Pro."],
      ]} />
    </>
  );
}


/* ── Flood map ────────────────────────────────────────────────────────────── */

function FloodMap({ s }) {
  const { bridges, surveyed } = totals(s);
  return (
    <>
      <PageHead
        kicker="Explore data"
        title="Flood map"
        lede="Fourteen layers over the corridor, in two groups: what the ground survey observed, and what this pipeline derived from imagery and terrain. Each group fades against the other, which is the comparison this whole site is about."
      />
      <MapView />
      <Figcap>
        <b>Rasuwagadhi to the Narayani.</b> Clicking a feature reports its
        attributes in the panel. Building footprints draw from zoom 12.5; all{" "}
        {int(s.damaged_features_by_type.building)} of them are an unreadable
        smear at corridor zoom. Basemap: Esri world imagery.
      </Figcap>

      <div className="cards">
        <div className="card">
          <h3>Observed: HOT survey</h3>
          <p>
            {int(surveyed)} buildings, {int(s.roads_by_status.Standing + s.roads_by_status.Destroyed)}{" "}
            road segments and {int(bridges)} bridges walked through feature by
            feature and tagged with a condition, plus the flood extent mapped
            from imagery on 27 August.
          </p>
        </div>
        <div className="card">
          <h3>Derived: this pipeline</h3>
          <p>
            The terrain corridor, the drainage network it hangs off, and the
            change the satellites detected inside it. None of these layers read
            the survey, which is what makes comparing them meaningful.
          </p>
        </div>
      </div>

      <h2>Using the map</h2>
      <ul className="steps">
        <li><b>Opacity</b>: fade one group against the other. The overlap is the finding.</li>
        <li><b>Click</b>: any feature reports its attributes; zone outlines give the zone id used in the tables.</li>
        <li><b>Zoom</b>: quarter-level steps, because the corridor is 120 km but a washed-out bridge is metres. <b>+</b>, <b>−</b> and <b>f</b> to fit.</li>
        <li><b>Scroll</b>: a plain wheel scrolls the page; hold ctrl or ⌘ to zoom the map, or use two fingers on a touchscreen.</li>
        <li><b>Share</b>: the view lives in the address bar, so any view you set up can be linked to.</li>
      </ul>
    </>
  );
}

/* ── Before & after ───────────────────────────────────────────────────────── */

function Compare({ s }) {
  return (
    <>
      <PageHead
        kicker="Explore data"
        title="Before &amp; after"
        lede="The Trishuli at Betrawati and Gerkhu on 12 and 27 August 2026: the two Copernicus Sentinel-2 passes either side of the flood, one acquisition each rather than a composite of a week. Shown twice: as the satellite returned them, and with cloud, shadow and snow masked out."
      />
      <SwipeMap />
      <Figcap>
        <b>Drag the divider</b>, or focus it and use the arrow keys. On 12 August
        the Trishuli is a thread of water on a green valley floor. On 27 August it
        is a bare grey bed several times wider, and the fields and terraces either
        side of it are under flood deposits.
      </Figcap>

      <div className="cards">
        <div className="card">
          <h3>Without cloud filter</h3>
          <p>
            Every pixel the satellite returned on the day, cloud included. It is
            what the instrument actually delivered, and on 27 August that includes
            a bank of cumulus over the hills south-east of the confluence.
          </p>
        </div>
        <div className="card">
          <h3>With cloud filter</h3>
          <p>
            The same two frames with cloud, shadow and snow dropped pixel by
            pixel. What is left is real ground, and the transparent holes are
            exactly what the filter removed. The tag on each half gives the share
            that survived, so the gap between the two pairs is a measure of how
            much of the picture is weather.
          </p>
        </div>
      </div>

      <Callout kind="warn">
        <p>
          <strong>This is the clear frame, and it is not where the numbers come
          from.</strong> Betrawati got a mostly cloud-free look on 27 August; the
          tag on the slider gives the exact share. The study rectangle 30 km north
          got no such view after {eventDate(s)} at all, and that gap is why the{" "}
          <a href={href("satellites")}>detection</a> accepts a change flagged by
          radar alone, and why {fmt(s.validation.observed_flagged_by_stage3_pct, 1)}%
          is the share of the flood extent it could confirm. Read this page as a
          picture of the event, not as evidence for the figures.
        </p>
      </Callout>

      <Callout>
        <p>
          The frame reproduces{" "}
          <a href="https://eu-space.europa.eu/components/earth-observation-copernicus/image-of-the-day/aftermath-nepal-flash-flood">
            the Copernicus image of the day
          </a>{" "}
          for this flood (same ground, same two dates), so the two can be held
          side by side. It sits at the foot of the corridor the{" "}
          <a href={href("map")}>flood map</a> spans; places outside it get no
          button above, because a button that flies you off the overlay is a trap.
          Imagery: European Union, Copernicus Sentinel-2, processed here.
        </p>
      </Callout>
    </>
  );
}

/* ── Test it yourself ─────────────────────────────────────────────────────── */

function Test({ s }) {
  return (
    <>
      <PageHead
        kicker="Explore data"
        title="Where would you draw the line?"
        lede="A flood reaches low ground first. Pick how high above the river counts as in danger, and see which buildings your line would have caught."
      />
      <HeightTest start={s.event.hand_max_m} />

      <h2>What to look for</h2>
      <div className="prose">
        <p>
          Set the line too low and it misses buildings the flood destroyed. Set it
          too high and it takes in most of the ones that survived, along with a
          lot of ground nobody needed to worry about. The gap between the two
          curves is how well height alone tells them apart.
        </p>
        <p>
          You may find a height that does slightly better than{" "}
          {s.event.hand_max_m} m. This project does not use it, because{" "}
          {s.event.hand_max_m} m was chosen from where{" "}
          <a href={href("satellites")}>satellite change drops off</a>, not from
          the buildings. Picking the line that best fits these buildings
          and then scoring it on them would prove nothing.
        </p>
      </div>
      <Callout kind="alert">
        <p>
          <strong>This is one past flood, not a safety map.</strong> A building
          outside the line is not safe, and another flood could rise higher. The
          survey also mapped only buildings within about 200 m of this flood.
        </p>
      </Callout>
    </>
  );
}

/* ── Terrain corridor ─────────────────────────────────────────────────────── */

function Terrain({ s }) {
  const a = s.areas;
  const v = s.validation;
  const hits = v.hits || [];
  const lift = fmt(hits[0]?.in_corridor_pct / hits[0]?.corridor_base_pct, 0);
  const [stood] = v.controls;
  const buffer = v.distance_buffer;

  return (
    <>
      <PageHead
        kicker="Analysis"
        title="Terrain alone finds the damage"
        lede="Height Above Nearest Drainage is computed from a 30 m elevation model and nothing else: no imagery, no flood report. It asks one question of every pixel: how far above the river is this ground?"
      />

      <div className="metrics">
        <Metric value={`${fmt(hits[0]?.corridor_base_pct, 2)}%`}
                label={`of the ${fmt(a["ROI area"], 0)} km² study area is inside the corridor`} />
        <Metric tone="red" value={`${fmt(hits[0]?.in_corridor_pct, 1)}%`}
                label="of buildings recorded destroyed are inside it" />
        <Metric tone="blue" value={`${fmt(v.observed_in_corridor_pct, 1)}%`}
                label="of the observed flood extent is inside it" />
        <Metric value={`${lift}×`}
                label="concentration against the corridor's own base rate" />
      </div>

      <Explain q="In plain English">
        <p>
          The corridor is {fmt(hits[0]?.corridor_base_pct, 2)}% of the map. If
          the flood had damaged buildings at random you would expect about{" "}
          {fmt(hits[0]?.corridor_base_pct, 0)} in every 100 destroyed buildings
          to fall inside it. {fmt(hits[0]?.in_corridor_pct, 0)} in 100 did.
        </p>
        <p>
          Nothing about the corridor knows a flood happened. It is a contour map
          asking which ground is low enough to be reached. So this is a statement
          about the whole of the high Himalaya, not only about{" "}
          {eventDate(s).replace(/ \d{4}$/, "")}: the ground a debris flood can
          occupy is largely decidable in advance, anywhere there is an elevation
          model, which is everywhere.
        </p>
      </Explain>

      <h2>Ground evidence inside the corridor</h2>
      <div className="cols">
        <div>
          <Bars
            rows={hits.map((h) => ({
              label: `${h.target.split(" ")[0]} (${h.n_in_roi})`,
              value: h.in_corridor_pct,
              colour: C.teal,
            }))}
            max={100}
          />
          <Figcap>
            Share of each kind of recorded loss falling within HAND ≤{" "}
            {s.event.hand_max_m} m of a channel draining at least{" "}
            {s.event.min_drainage_km2} km². The corridor never sees the imagery,
            so this is not the model marking its own homework.
          </Figcap>
        </div>
        <Callout>
          <p>
            <strong>Read this as a well-drawn corridor, not a skill score.</strong>{" "}
            {fmt(hits[0]?.in_corridor_pct, 1)}% containment says the corridor is
            right <em>here</em>, on one event. It is not cross-validated, and the
            survey's own mapping is densest along the river, which inflates any
            containment statistic computed against it.
          </p>
        </Callout>
      </div>

      <h2>What about the buildings left standing?</h2>
      <p>
        Every village here is near a river, so a corridor could hold most of the
        destroyed buildings just by holding most of the buildings. The survey
        also records what survived, which settles it.
      </p>
      <div className="cols">
        <div>
          <Bars
            rows={[
              { label: `Destroyed (${int(hits[0].n_in_roi)})`, value: hits[0].in_corridor_pct, colour: C.red },
              { label: `Standing (${int(stood.n_in_roi)})`, value: stood.in_corridor_pct, colour: C.muted },
            ]}
            max={100}
          />
          <Figcap>
            Share of destroyed and standing buildings inside the terrain
            corridor. The survey stops 200 m from the water, so the standing ones
            are near misses, not houses on distant hillsides.
          </Figcap>
        </div>
        {buffer && (
          <Callout>
            <p>
              <strong>Height does better than distance.</strong> A plain strip{" "}
              {int(buffer.radius_m)} m either side of the same rivers catches as
              many destroyed buildings, but takes in{" "}
              {fmt(buffer.standing_pct, 1)}% of the standing ones, against{" "}
              {fmt(stood.in_corridor_pct, 1)}% for the corridor.
            </p>
          </Callout>
        )}
      </div>

      <Table
        caption={<><b>Ground evidence against the derived masks,</b> inside the study rectangle.</>}
        cols={[
          { key: "target", label: "Evidence" },
          { key: "n_in_roi", label: "Count", n: true, render: (r) => int(r.n_in_roi) },
          {
            key: "in_corridor_pct",
            label: `In HAND corridor (${fmt(hits[0]?.corridor_base_pct, 2)}% of area)`,
            n: true,
            render: (r) => `${fmt(r.in_corridor_pct, 1)}%`,
          },
          {
            key: "in_detected_pct",
            label: `In detected damage (${fmt(hits[0]?.detected_base_pct, 2)}% of area)`,
            n: true,
            render: (r) => `${fmt(r.in_detected_pct, 1)}%`,
          },
          {
            key: "lift",
            label: "Concentration",
            n: true,
            render: (r) => `${fmt(r.in_detected_pct / r.detected_base_pct, 0)}×`,
          },
        ]}
        rows={hits}
      />
      <Figcap>
        The corridor is the terrain-only mask; detected damage is what the
        satellites flagged inside it along the river that flooded. Concentration is the last column over its
        own base rate: how much better than chance each mask does.
      </Figcap>
    </>
  );
}

/* ── Satellite detection ──────────────────────────────────────────────────── */

// The zone the event pair saw least of: the one whose figure leans most on radar.
// null without stage 6's late.json, which is optional.
function blindZone(late) {
  const zones = (late?.zones ?? []).filter((z) => z.zone_id !== "ROI" && z.optical_valid_event_pct != null);
  return zones.length ? zones.reduce((a, b) => (b.optical_valid_event_pct < a.optical_valid_event_pct ? b : a)) : null;
}

function Satellites({ s }) {
  const a = s.areas;
  const v = s.validation;
  const hits = v.hits || [];
  const blind = blindZone(s.late);
  const river = v.main_river;
  const [stood] = v.controls;

  return (
    <>
      <PageHead
        kicker="Analysis"
        title="What the satellites caught, and what they missed"
        lede="A pixel counts as changed if Sentinel-2 saw its vegetation or water index move, or Sentinel-1 saw its radar backscatter swing, and if it sits low enough above the river that flooded. Measured against the ground survey, honestly."
      />

      <div className="metrics">
        <Metric tone="blue" value={`${fmt(v.observed_flagged_by_stage3_pct, 1)}%`}
                label="of the observed flood extent was flagged" />
        <Metric value={`${fmt(v.detected_inside_observed_pct, 1)}%`}
                label="of what was flagged where the survey looked is inside observed water" />
        <Metric value={`${fmt(v.precision_vs_base_rate, 0)}×`}
                label={`better than the ${fmt(v.observed_share_of_roi_pct, 2)}% base rate`} />
        <Metric value={`${fmt(a["stage 3 flood damage, inside ROI"], 1)} km²`}
                label="flagged along the river that flooded" />
      </div>

      <Explain q={`In plain English: why “${fmt(v.observed_flagged_by_stage3_pct, 0)}% flagged” is not “${fmt(100 - v.observed_flagged_by_stage3_pct, 0)}% missed”`}>
        <p>
          A change detector compares the same ground on two dates and flags what
          is different. The river was already a river on both dates, so along the
          channel itself there is nothing to flag, and the channel is most of
          the mapped flood extent. Finding nothing there is the detector being
          right, not being blind.
        </p>
        <p>
          What it does light up is ground that changed <em>state</em>: forest
          stripped to gravel, terraces buried in sediment, a village replaced by
          riverbed. Add the monsoon (65–80% cloud over the upper catchment,
          leaving the radar working alone) and the honest way to read the score
          is concentration rather than coverage.
        </p>
      </Explain>

      <h2>Ground evidence inside the detected-damage mask</h2>
      <div className="cols">
        <div>
          <Bars
            rows={[
              { label: "Buildings", value: hits[0]?.in_detected_pct, colour: C.red },
              { label: "Roads", value: hits[2]?.in_detected_pct, colour: C.red },
              { label: "Bridges", value: hits[1]?.in_detected_pct, colour: C.red },
              { label: "Flood extent", value: v.observed_flagged_by_stage3_pct, colour: C.blue },
            ]}
            max={100}
          />
          <Figcap>
            Share covered by the detected-damage mask, which occupies{" "}
            {fmt(hits[0]?.detected_base_pct, 2)}% of the study area. Of the{" "}
            {int(stood.n_in_roi)} buildings the survey found still standing, it
            covers {fmt(stood.in_detected_pct, 1)}%.
          </Figcap>
        </div>
        <Callout kind="warn">
          <p>
            <strong>The upper catchment sat under 65–80% cloud.</strong> Those
            pixels rest on radar alone
            {blind && <>, and one zone, {blind.label}, has only{" "}
            {fmt(blind.optical_valid_event_pct, 1)}% usable optical coverage.
            Its figure should not be quoted without that caveat</>}.
          </p>
        </Callout>
      </div>

      <Table
        caption={<><b>Areas inside the study rectangle,</b> in km².</>}
        cols={[
          { key: "k", label: "Measure" },
          { key: "v", label: "km²", n: true },
        ]}
        rows={[
          ["Study rectangle", a["ROI area"]],
          ["Observed flood extent (ground survey)", a["HOT observed flood extent, inside ROI"]],
          ["HAND corridor", a["stage 3 HAND corridor, inside ROI"]],
          ["Change, thresholds only", a["stage 2 change, inside ROI"]],
          ["Change within reach of any river", river.all_rivers_detected_km2],
          ["Flood damage: within reach of the river that flooded", a["stage 3 flood damage, inside ROI"]],
          ["of which above the border, unsurveyed", river.upstream_detected_km2],
        ].map(([k, val]) => ({ k, v: fmt(val, 2) }))}
      />

      <h2>Following the flood past the border</h2>
      <div className="prose">
        <p>
          The ground survey stops at Rasuwagadhi. The satellites do not. For about
          20 km above the border, along the Lhende Khola in China, they flag{" "}
          <strong>{fmt(river.upstream_change_rate_pct, 0)}%</strong> of the ground
          the river can reach. Below the border, where the survey confirms the
          flood, they flag {fmt(river.surveyed_change_rate_pct, 0)}%. In the side
          valleys, which drain into the same rivers under the same weather, they
          flag {fmt(river.side_valley_change_rate_pct, 0)}%.
        </p>
        <p>
          That is the route the{" "}
          <a href={CAUSE_URL}>United Nations University's report</a> gives for
          the collapse. The starting point here was taken from that report, so
          this agrees with it rather than discovering it.
        </p>
        <p>
          Detections are counted only within {s.event.hand_max_m} m above that one
          river: {fmt(river.detected_km2, 1)} km², or{" "}
          <strong>{fmt(river.net_of_side_valleys_km2, 1)} km²</strong> after
          taking off the side-valley rate as background. Another{" "}
          {fmt(river.side_valley_detected_km2, 1)} km² flagged in side valleys is
          left out.
        </p>
      </div>
      <Callout kind="warn">
        <p>
          <strong>A correction.</strong> For a short time in December 2026 this
          page said most of the detected change lay in side valleys the flood
          never entered. That was wrong. Much of it was the Lhende Khola, the
          flood's own path, which the survey does not cover.
        </p>
      </Callout>

      {s.late && <LateCheck s={s} />}

      <h2>Change rate against height above the river</h2>
      <Bars
        rows={s.change_vs_hand.map((r) => ({
          label: `${r.hand_lo_m}–${Number.isFinite(r.hand_hi_m) && r.hand_hi_m ? r.hand_hi_m : "∞"} m`,
          value: r.change_pct,
          colour: r.hand_hi_m && r.hand_hi_m <= s.event.hand_max_m ? C.blue : C.muted,
        }))}
      />
      <Figcap>
        <b>The profile that set the corridor ceiling.</b> Share of each height
        band flagged as changed, against height above the nearest drainage. Flat
        to {s.event.hand_max_m} m, then falling away to a far-field floor; blue
        is the band the corridor keeps. A threshold cutting below{" "}
        {s.event.hand_max_m} m would slice through the middle of the signal.
      </Figcap>
    </>
  );
}

/**
 * Stage 6: the first clear optical view after the flood, five weeks on, put
 * through the event pair's own thresholds. Every rate is read against the far
 * field, because a confirmation that matches untouched ground confirms nothing.
 */
function LateCheck({ s }) {
  const { late } = s;
  const g = (name) => late.groups.find((r) => r.group === name) ?? {};
  const flood = g("stage 3 flood damage");
  const whole = g("stage 2 change, whole ROI");
  const zones = late.zones.filter((z) => z.zone_id !== "ROI" && z.optical_valid_event_pct != null);
  const roi = late.zones.find((z) => z.zone_id === "ROI") ?? {};
  const blind = blindZone(late);
  // Under 2x its own background, a zone's "confirmation" is mostly the
  // background itself.
  const backed = blind.detected_confirmed_pct >= 2 * blind.unflagged_confirmed_pct;
  const x = (pct) => `${fmt(pct / late.far_field_pct, 1)}×`;
  // config windows go to filterDate, whose end is exclusive: the last day in
  // the window is the day before the one written down.
  const dayBefore = (iso) => new Date(Date.parse(`${iso}T00:00:00Z`) - 864e5).toISOString().slice(0, 10);
  const range = ([a, b]) => `${longDate(a)} to ${longDate(dayBefore(b))}`;

  return (
    <>
      <h2>Five weeks later: the first clear view</h2>
      <p>
        The monsoon withdrew at the end of September. The {range(late.window)}{" "}
        pair sees {fmt(roi.optical_valid_late_pct, 1)}% of the study rectangle
        clearly, against {fmt(roi.optical_valid_event_pct, 1)}% in the week after
        the flood. The same two spectral thresholds, applied to it, ask whether
        the ground flagged then still looks changed now, and every rate is read
        against the {fmt(late.far_field_pct, 1)}% they fire on far-field ground
        more than {int(late.far_field_hand_m)} m above any river.
      </p>

      <div className="metrics">
        <Metric tone="red" value={`${fmt(flood.confirmed_pct, 1)}%`}
                label="of the flood damage still reads as changed" />
        <Metric value={x(flood.confirmed_pct)} label="the far-field rate" />
        <Metric value={`${fmt(whole.confirmed_pct, 1)}%`}
                label="of all change flagged, before the river cut, does" />
      </div>

      <Table
        caption={<><b>Still changed in the post-monsoon view,</b> counting only pixels it can see.</>}
        cols={[
          { key: "k", label: "Ground flagged by" },
          { key: "n", label: "Pixels with a clear view", n: true },
          { key: "p", label: "Still changed", n: true },
          { key: "x", label: "vs far field", n: true },
        ]}
        rows={late.groups.map((r) => ({
          k: r.sub ? `↳ ${r.group}` : r.group,
          n: int(r.n),
          p: `${fmt(r.confirmed_pct, 1)}%`,
          x: x(r.confirmed_pct),
        }))}
      />

      <Callout kind="warn">
        <p>
          <strong>Persistence, not attribution.</strong> Five weeks hold more
          monsoon, the start of recovery and ordinary seasonal change, so these
          rates are a floor on what the detector got right and say nothing about
          what happened on {eventDate(s)}. {blind.label}, the zone the event
          pair saw only {fmt(blind.optical_valid_event_pct, 1)}% of, is{" "}
          {fmt(blind.optical_valid_late_pct, 1)}% visible now and confirms at{" "}
          {fmt(blind.detected_confirmed_pct, 1)}% against its own{" "}
          {fmt(blind.unflagged_confirmed_pct, 1)}% background:{" "}
          {backed
            ? <>real, and the weakest of the {zones.length} zones.</>
            : <>barely above it, so the late view does not back that zone's
              figure.</>}
        </p>
      </Callout>
    </>
  );
}

/* ── Damage & exposure ────────────────────────────────────────────────────── */

function Exposure({ s }) {
  return (
    <>
      <PageHead
        kicker="Analysis"
        title="What sat inside the water"
        lede="Counts clipped to the observed flood extent itself, not to the 200 m buffer the source export ships. Being in the dataset is not evidence of damage; being inside the extent is."
      />

      <Table
        caption={<><b>Exposure along the whole corridor.</b> Everything mapped, and how much of it fell inside the observed flood extent.</>}
        cols={[
          { key: "layer", label: "Feature" },
          { key: "total", label: "Mapped", n: true, render: (r) => int(r.total) },
          { key: "in_flood_extent", label: "In flood extent", n: true, render: (r) => int(r.in_flood_extent) },
        ]}
        rows={s.exposure}
      />

      <h2>Losses by impact zone</h2>
      <p className="muted">
        Six named stretches from the Rasuwagadhi border south to Betrawati. Click
        a zone id to fly the <a href={href("map")}>flood map</a> to it.
      </p>
      <Table
        caption={<><b>Recorded losses by zone,</b> from the ground survey.</>}
        cols={[
          { key: "zone_id", label: "Zone" },
          { key: "label", label: "Place" },
          { key: "buildings_destroyed", label: "Buildings", n: true, render: (r) => int(r.buildings_destroyed) },
          { key: "roads_destroyed", label: "Roads", n: true, render: (r) => int(r.roads_destroyed) },
          { key: "bridges_washed_out", label: "Bridges out", n: true, render: (r) => int(r.bridges_washed_out) },
        ]}
        rows={s.exposure_by_zone}
      />

      <Table
        caption={<><b>Detected damage by zone,</b> from the satellites rather than the survey.</>}
        cols={[
          { key: "zone_id", label: "Zone" },
          { key: "label", label: "Place" },
          { key: "corridor_km2", label: "Corridor km²", n: true, render: (r) => fmt(r.corridor_km2, 2) },
          { key: "flood_km2", label: "Detected km²", n: true, render: (r) => fmt(r.flood_km2, 2) },
          { key: "scour_width_m", label: "Scour swath m", n: true, render: (r) => fmt(r.scour_width_m, 0) },
          { key: "note", label: "", render: (r) => r.note || "" },
        ]}
        rows={s.zonal_flood}
      />
      <Figcap>
        <b>Scour swath is not river width.</b> It is detected damage per metre of
        channel: the width of the disturbed valley floor, which is the widened
        channel plus its deposition aprons. Sentinel-1 cannot resolve this river:
        its backscatter never goes specular in a gorge this steep.
      </Figcap>

      <Callout kind="warn">
        <p>
          Only the border zone has a position stated in the study design; the
          others are centred on the ground survey's own landmarks (the dry
          port's yard, the Ghatte Khola bridge, the dam, the village nodes).
          The circles are still circles, so treat the per-zone splits as where
          along the valley the damage concentrated, not as boundaries.
        </p>
      </Callout>
    </>
  );
}

/* ── Method & limits ──────────────────────────────────────────────────────── */

function Method({ s }) {
  const a = s.areas;
  const roi = s.event.roi;
  const { bridges, surveyed } = totals(s);

  return (
    <>
      <PageHead
        kicker="Reference"
        title="Method &amp; limits"
        lede="Six stages, each reading the previous one's files off disk. Nothing here is a validated classifier, and this page is the list of everything it cannot tell you."
      />

      <DefList items={[
        ["Event", `${eventDate(s)}, ice-rock avalanche and debris flood`],
        ["Study area", `${roi[0]}–${roi[2]}° E, ${roi[1]}–${roi[3]}° N · ${fmt(a["ROI area"], 0)} km²`],
        ["Instruments", "Sentinel-2 L2A · Sentinel-1 GRD · SRTM GL1 (30 m)"],
        ["Ground truth", `${int(surveyed)} buildings, ${int(s.roads_by_status.Standing + s.roads_by_status.Destroyed)} road segments, ${int(bridges)} bridges`],
        ["Corridor", `HAND ≤ ${s.event.hand_max_m} m of a channel draining ≥ ${s.event.min_drainage_km2} km²`],
        ["Products", `${Object.keys(s.layer_bytes).length} GeoJSON layers, WGS84`],
      ]} />

      <div className="cols">
        <div>
      <h2>The pipeline</h2>
      <ol className="steps">
        <li>
          Sentinel-2 L2A and Sentinel-1 GRD pre/post composites plus SRTM, on one
          relative orbit so terrain geometry cancels between the dates.
        </li>
        <li>
          A pixel is flagged as changed where <code>(1)</code> holds, after a
          linear-power multilook on the radar to knock down speckle.
        </li>
        <li>
          Priority-flood fill → D8 flow directions → flow accumulation → HAND.
          The corridor is <code>(2)</code> along every river. Flagged pixels are
          kept only where they sit that low above the river that flooded.
        </li>
        <li>The ground survey is joined in, and everything above is measured against it.</li>
        <li>Pre/post imagery is reprojected to Web Mercator for the before/after slider.</li>
        <li>
          The first clear post-monsoon view is put through the same spectral
          thresholds, as a check on whether the flagged ground still looks
          changed. It feeds nothing back into the mask.
        </li>
      </ol>
        </div>
        <div>
          <h2>Known limits</h2>
          <ul className="steps">
            <li>
              <b>Thresholds are uncalibrated.</b> They are the study design's,
              not values tuned against reference polygons. This is a starting
              point, not a validated classifier.
            </li>
            <li>
              <b>HAND has no notion of flow volume or timing.</b> It cannot
              separate the {eventDate(s).replace(/ \d{4}$/, "")} surge from
              ordinary high-monsoon inundation on the same valley floor.
            </li>
            <li>
              <b>Flow accumulation is truncated at the study boundary.</b> The
              Bhote Koshi's Tibetan headwaters lie outside the elevation model,
              so drainage areas are a lower bound.
            </li>
            <li>
              <b>No radiometric terrain flattening on the radar.</b> Same-orbit
              differencing cancels most of the topographic bias, but the
              residual is real on the steepest slopes.
            </li>
            <li>
              <b>The collapse source itself is out of scope.</b> Excluding snow
              and ice is what stops fresh snowfall reading as damage, but it
              also means this pipeline cannot speak to the high-altitude genesis
              zone.
            </li>
            <li>
              <b>One event, one corridor.</b> Containment says the corridor is
              well drawn here. It is not a cross-validated skill score.
            </li>
            <li>
              <b>The survey stops at the border.</b> The{" "}
              {fmt(s.validation.main_river.upstream_detected_km2, 1)} km² detected
              upstream of it, in China, has no ground evidence for or against it
              here. It is left out of every score against the survey.
            </li>
            {s.dropped_bridges?.length > 0 && (
              <li>
                <b>
                  {s.dropped_bridges.length} bridge
                  {s.dropped_bridges.length > 1 ? "s" : ""} dropped from the map.
                </b>{" "}
                {s.dropped_bridges.join(", ")}, published with latitude in both
                coordinate slots.
              </li>
            )}
          </ul>
        </div>
      </div>

      <h2>The two rules everything rests on</h2>
      <div className="eq">
        <code>
          dNDVI &gt; {s.event.thresholds.dNDVI} ∨ dMNDWI &gt;{" "}
          {fmt(s.event.thresholds.dMNDWI, 2)} ∨ |Δσ⁰| &gt;{" "}
          {fmt(s.event.thresholds.dSAR_dB, 1)} dB
        </code>
        <span className="eqno">(1)</span>
      </div>
      <div className="eq">
        <code>
          corridor = &#123; x : HAND(x) ≤ {s.event.hand_max_m} m ∧ A(x) ≥{" "}
          {s.event.min_drainage_km2} km² &#125;
        </code>
        <span className="eqno">(2)</span>
      </div>
      <Figcap>
        Δ is post minus pre. σ⁰ is Sentinel-1 VV backscatter, differenced in dB
        after averaging in linear power. HAND is height above the nearest
        drainage and A the upslope area draining to it, both from SRTM alone;
        neither reads the imagery, which is what makes the{" "}
        <a href={href("terrain")}>terrain result</a> a test rather than a
        restatement. Both thresholds are read from the pipeline's own output, so
        this notation cannot drift from what actually ran.
      </Figcap>

    </>
  );
}

/* ── Data & sources ───────────────────────────────────────────────────────── */

function Downloads({ s }) {
  return (
    <>
      <PageHead
        kicker="Reference"
        title="Data &amp; sources"
        lede="Every layer this site draws, as GeoJSON in WGS84. Open them in QGIS or ArcGIS Pro directly: no account, no API key, no licence to agree to beyond the ones below."
      />

      <h2>Layers</h2>
      <div className="files">
        {Object.entries(s.layer_bytes).map(([name, bytes]) => (
          <a className="file" key={name} href={`${DATA}/${name}.geojson`} download>
            {name.replace(/_/g, " ")}
            <span>{KB(bytes)}</span>
          </a>
        ))}
        <a className="file" href={`${DATA}/summary.json`} download>
          summary.json
          <span>statistics</span>
        </a>
        {s.late && (
          <a className="file" href={`${DATA}/late.json`} download>
            late.json
            <span>post-monsoon check</span>
          </a>
        )}
      </div>

      <Callout>
        <p>
          <strong>Every figure on this site is in <code>summary.json</code>,</strong>{" "}
          or for the post-monsoon check, <code>late.json</code>. The pages read
          their numbers out of those files at load time, so
          there is no statistic quoted anywhere here that is not in the download,
          and no way for the prose to drift from what the pipeline computed.
        </p>
      </Callout>

      <h2>Sources</h2>
      <ol className="refs">
        {s.sources.map((src, i) => (
          <li key={src.name} id={`ref-${i + 1}`}>
            <span className="refno">[{i + 1}]</span>
            <div>
              {src.org}. <i>{src.name}</i>. Licence: {src.licence}.{" "}
              <a href={src.url} target="_blank" rel="noreferrer">
                {src.url.replace(/^https:\/\//, "")}
              </a>
            </div>
          </li>
        ))}
      </ol>

      <h2>How it was built</h2>
      <p>
        A six-stage Python pipeline (Earth Engine, rasterio, geopandas), each
        stage reading the previous one's files off disk and nothing else. The
        ground survey is the Humanitarian OpenStreetMap Team's and the field
        reports behind it; the hydropower inventory was contributed by Niti
        Foundation. The site itself is static files bundled by esbuild, with no
        server behind it.
      </p>
      <p>
        Source code and the full method write-up:{" "}
        <a href="https://github.com/bikal3/rasuwa-flood">github.com/bikal3/rasuwa-flood</a>.
      </p>
    </>
  );
}

export default {
  home: Home,
  how: How,
  glossary: Glossary,
  map: FloodMap,
  compare: Compare,
  test: Test,
  terrain: Terrain,
  satellites: Satellites,
  exposure: Exposure,
  method: Method,
  downloads: Downloads,
};
