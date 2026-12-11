# User guide

## Modes

- **Simulated demo** (UK or US region): nine tracks per region, four
  deliberately spoofed or faulty. Normal tracks carry a simulated MLAT
  confirmation; faulty and ghost tracks do not; a GPS accuracy cluster drops
  NIC and NACp on three aircraft about a minute in. Case buttons jump
  straight to a duplicate ghost, teleport, speed, altitude, callsign or GPS
  cluster example.
- **Live Airspace (OpenSky API)**: real flights in the New York / JFK box
  (lat 40.3 to 41.1, lon -74.5 to -73.3) by default, Southern UK / London
  (lat 50.5 to 52.0, lon -2.0 to 1.0) in the region dropdown. Refreshes every
  20 seconds. On rate limiting, the last snapshot stays up labelled as
  cached with its age.
- **Live feed**: OpenSky traffic for the selected UK or US region box.
- **Your data**: upload or paste your own capture. Parsing happens in the
  tab; nothing is uploaded to a server.

## Working with a flight

Tap a map dot or list row. The detail panel shows risk score and band,
Threat Confidence, Flight Phase Context with the thresholds applied, ICAO
hex validation (format, allocation block, duplicate count, observed types),
Radar/MLAT Cross-Check status with its basis, and the evidence behind every
flag. The timeline drawer steps through recorded reports with the telemetry
change at each step. **Anomalies Only** filters map and list to flagged
flights; the watchlist rings watched aircraft and alerts when a new rule
fires on them; replay steps a selected flight through its reports.

## Uploads and ghost injection

**Upload CSV flight log** and **Upload JSON / NDJSON** accept the formats in
the README. Sample files are in `sample_data/`. **Inject Ghost Plane**
duplicates one uploaded aircraft about 100 NM away with the same ICAO hex and
callsign at the same times, labelled as a test injection everywhere including
the report. Turn it off to rebuild the capture without the ghost.

## Cross-checks

Select a flight, then enter whatever independent evidence you have: MLAT
latitude/longitude, primary radar return (and position if known), flight-plan
match, and notes. MLAT within about 1 NM or radar within about 2 NM confirms
the track and clears a ghost-target flag; MLAT beyond about 5 NM, radar
beyond about 8 NM, or no radar return in covered airspace makes it an
Unverified Ghost Target. The verdict is included in exported reports.

## Exports

- **Export Incident Report (JSON)**: all flagged anomalies, whatever report
  scope is selected, with summary counts, thresholds, hex validation, Threat
  Confidence, flag evidence, alerts, cross-check verdicts and
  ghost-injection status.
- PDF incident report, evidence CSV (one row per flag), and a printable
  summary. Report scope can be all flagged, watchlist only, or selected
  flight where offered.
