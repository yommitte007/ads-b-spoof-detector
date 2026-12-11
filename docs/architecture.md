# Architecture

## Shape of the codebase

One static file, `src/index.html` (3,898 lines, about 283 KiB), holds the
markup, the stylesheet and all JavaScript. There is no build step, no
framework and no dependency to install. The only external calls are the
Google Fonts stylesheet and, in live mode, the OpenSky Network REST API.
Uploaded captures are parsed in the browser tab and never sent anywhere.

Keeping everything in one auditable file is deliberate for a training tool:
any static host can serve it, it works offline for the demo and upload modes,
and a reviewer can read the detection logic end to end without chasing
modules. The trade-off is that the file is large; the script is organised in
labelled sections (helpers, hex validation, threat confidence, Radar/MLAT
status, flight phase, GPS clusters, detectors, map rendering, live feed,
upload parsing, reports, watchlist/replay, incidents library, cross-checks).

## Data flow

1. **Sources.** Simulated UK/US scenarios generated in the browser; OpenSky
   `states/all` for Live Airspace (JFK default box, London preset) and the
   region Live feed; uploaded CSV / JSON / NDJSON / dump1090 / OpenSky
   captures; an optional injected ghost plane for upload testing.
2. **Normalisation.** Every source is converted to one track shape: ICAO hex,
   callsign, type, latitude, longitude, altitude (ft), ground speed (kt),
   heading, vertical rate, squawk, and where available NIC, NACp, SIL,
   position_source and MLAT position.
3. **Context.** Flight Phase Context (Takeoff/Climb, Cruise,
   Approach/Landing) is derived per report and selects the speed and
   altitude-jump thresholds.
4. **Detection.** The eleven checks in `docs/detection-rules.md` run per
   track and across tracks (duplicate hex, GPS clusters). Each flag records
   the rule, the evidence values and the time.
5. **Scoring.** Risk score 0 to 100 (sum of check weights) and Threat
   Confidence Low/Medium/High (identity-weighted). Radar/MLAT Cross-Check
   status is attached to every flight.
6. **Presentation and export.** Canvas map with range rings and cluster
   highlights, aircraft list, alerts feed, detail panel, timeline drawer,
   watchlist and replay; JSON incident report, PDF, evidence CSV and
   printable summary.

## Live feed behaviour

Live Airspace polls OpenSky every 20 seconds for the selected bounding box.
Jump checks compare each aircraft with its previous snapshot, so they arm
from the second refresh. Every successful snapshot is cached in the tab; on
HTTP 429 or a network failure the cached snapshot stays on screen labelled
with its fetch time and age, and the page retries with backoff. Cached data
is never presented as live and simulated data is never substituted.

## Deployment

Publish `src/` to any static host, or open `src/index.html` directly.
Locally: `python3 -m http.server 8000 --directory src`.
