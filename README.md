# ADS-B Spoofing and Anomaly Detector

**Live demo:** https://muse.ai/s/ads-b-spoofing-and-anomaly-detector-bxh6xdzwlxvgs9/35E3fP77ilvNQzHOsYaIQF7-yNEUzH_QMJatSAolCfo

A defensive, browser-based detector for spoofed and anomalous ADS-B tracks,
designed for UK and US airspace. It runs entirely in one static HTML file:
no build step, no server, no account, and uploaded captures never leave the
browser tab.

ADS-B is unauthenticated. Any transmitter can broadcast a false identity or
position, and a receiver cannot tell from the message alone. This tool applies
eleven explainable checks to every track, shows the evidence behind each flag,
and prompts for independent verification (MLAT, primary radar, flight plan,
voice) before a track is trusted or condemned.

> **Safety:** this is a training and awareness tool. It is not connected to any
> operational air traffic system, its thresholds are illustrative training
> values, and it must not be used for separation or security decisions.

## Features

- **Four data modes**
  - Simulated demo for the UK and the US, with deliberately spoofed tracks
    (duplicate-ICAO ghost, teleport, impossible speed, altitude step,
    callsign change, GPS accuracy cluster).
  - **Live Airspace (OpenSky API)**: real-time flights from the OpenSky
    Network, defaulting to the New York / JFK terminal bounding box
    (lat 40.3 to 41.1, lon -74.5 to -73.3), with the Southern UK / London
    preset (lat 50.5 to 52.0, lon -2.0 to 1.0) in the region dropdown.
    Refreshes every 20 seconds; if OpenSky rate-limits (HTTP 429) the last
    successful snapshot stays on screen, clearly labelled as cached with its
    age. Simulated data is never substituted for live data.
  - Live feed for the selected UK or US region box.
  - Your data: upload or paste CSV, JSON, NDJSON, dump1090 / readsb /
    tar1090 `aircraft.json`, or OpenSky `states` captures.
- **Eleven detection checks** (table below), each flag naming the rule and
  the values that fired it.
- **ICAO 24-bit hex validation**: format, reserved addresses (000000,
  FFFFFF), non-ICAO `~` addresses, duplicate hex IDs, aircraft type
  mismatches for the same hex, and allocation block (UK, US, France,
  Germany, Netherlands).
- **Threat Confidence Score** per flight: Low, Medium or High, separate from
  the 0 to 100 risk score. Strong identity evidence (duplicate hex, teleport,
  invalid hex) pushes confidence high; a single weak signal stays low.
- **Flight Phase Context**: Takeoff/Climb, Cruise, or Approach/Landing,
  derived from altitude, vertical rate and ground speed. Speed and
  altitude-jump thresholds adapt to the phase to cut false positives in
  terminal airspace.
- **Radar/MLAT Cross-Check** on every flight. A flight broadcasting ADS-B
  with no radar or MLAT confirmation is labelled an **Unverified Ghost
  Target**; it becomes a scored flag, alert and map ring only when the track
  also has anomaly evidence, because ADS-B-only is the normal state of the
  OpenSky REST feed. Manual MLAT, primary radar and flight-plan evidence can
  be entered per flight and updates the status immediately.
- **GPS accuracy clusters**: three or more aircraft within about 90 NM
  simultaneously reporting NIC below 5, NACp below 7 or SIL below 2 are
  highlighted on the map and flagged. OpenSky state vectors do not publish
  NIC/NACp, so this runs on simulated and uploaded data.
- **Inject Ghost Plane** toggle for uploaded logs: duplicates one aircraft
  about 100 NM away with the same ICAO hex and callsign, labelled as a test
  injection in the list, detail panel and report.
- **Anomalies Only** map and list filter, watchlist, incident replay, and a
  clickable flight timeline drawer with step-by-step telemetry changes.
- **Known-incidents library**: from the 2012 ADS-B ghost research to Black
  Sea spoofing and the Finnair Tartu case, with source links and what the
  detector would and would not flag.
- **Exports**: Export Incident Report (JSON) downloads all flagged anomalies
  with summary counts, hex validation, Threat Confidence, flag evidence,
  alerts and ghost-injection status. PDF and evidence CSV exports are also
  available, plus a printable report.

## Architecture

The whole application is one self-contained file, `src/index.html`
(3,898 lines, about 283 KiB): markup, styles and JavaScript together, with no
dependencies beyond web fonts and, in live mode, the OpenSky Network API.
That keeps deployment to "copy one file to any static host" and makes the
code easy to audit end to end.

```
  DATA SOURCES                     DETECTION ENGINE (in browser)        OUTPUT
  ------------                     -----------------------------        ------

  Simulated demo (UK / US)  --+
                               |
  OpenSky Network REST API  ---+-->  Normalise tracks
  (Live Airspace / Live feed)  |     (icao, callsign, lat/lon,
                               |      alt, gs, heading, vs,
  Uploaded capture           --+      squawk, type, NIC/NACp/SIL,
  CSV / JSON / NDJSON /             position_source)
  dump1090 / OpenSky states    |
                               +-->  Flight Phase Context
  Inject Ghost Plane         --+     (Takeoff/Climb | Cruise |
  (test duplicate)                   Approach/Landing)
                                     |
                                     v
                               11 checks, phase-aware thresholds
                               identity: duplicate hex, hex format,
                                 type mismatch, callsign mismatch
                               physics: teleport, speed, altitude
                                 jump, heading swing
                               corroboration: Radar/MLAT cross-
                                 check, GPS accuracy cluster
                               attention: emergency squawk
                                     |
                                     v
                               Risk score 0-100 + Threat
                               Confidence (Low/Medium/High)
                                     |
              +----------------------+-----------------------+
              v                      v                       v
        Map + aircraft list    Alerts feed + timeline   Incident report
        Anomalies Only,        step-by-step telemetry,  JSON / PDF / CSV,
        watchlist, replay      evidence per flag        printable summary
```

Manual cross-check evidence (MLAT position, primary radar return, flight
plan) entered in the UI feeds back into the Radar/MLAT Cross-Check status and
the exported report. Nothing is sent to a server: uploads are parsed in the
tab, and the only network calls are the OpenSky fetch in live mode and the
font stylesheet.

## Installation

No build step and no dependencies to install.

**Option 1, open the file:** unzip the archive and open `src/index.html` in
any modern browser. The simulated demo and upload modes work offline
(fonts fall back to system fonts). Live modes need an internet connection
for the OpenSky API.

**Option 2, serve it locally** (recommended, matches how it is hosted):

```bash
cd ads-b-spoof-detector
python3 -m http.server 8000 --directory src
# then open http://localhost:8000
```

Any static host works the same way: publish the contents of `src/` as-is
(for example Render, GitHub Pages, Netlify, or an internal web server).

**Optional, run the benchmark** (Node.js 18 or later, no packages):

```bash
node tools/benchmark.mjs
```

## Usage

1. Start in the simulated demo. Four of the nine tracks in each region are
   deliberately spoofed or faulty; watch the alerts feed name each rule as
   it fires, then tap a track for its evidence, phase, hex validation,
   Threat Confidence and Radar/MLAT status.
2. Switch to **Live Airspace (OpenSky API)** for real New York / JFK traffic,
   or pick Southern UK / London in the region dropdown. Position, altitude
   and heading jumps are judged against the previous snapshot, so those
   flags appear from the second refresh (about 20 seconds in).
3. Upload your own capture with **Upload CSV flight log** or
   **Upload JSON / NDJSON**, or try the files in `sample_data/`. Turn on
   **Inject Ghost Plane** to prove duplicate detection on your own format.
4. Use **Anomalies Only** to filter the map and list, add aircraft or
   airports to the watchlist, and replay a selected flight step by step.
5. Enter MLAT, radar or flight-plan evidence for a flagged flight, then use
   **Export Incident Report (JSON)** to download every flagged anomaly with
   its evidence for sharing or record keeping.

## Detection rules

Risk points add towards the 0 to 100 risk score (55+ High risk, 25 to 54
Watch, below 25 Normal). Threat Confidence weighs the same flags differently:
identity evidence counts most (duplicate 45, teleport 40, invalid hex 40),
weak signals least (emergency squawk 5); 40+ is High, 15 to 39 Medium,
below 15 Low.

| # | Check | Fires when | Risk points |
| --- | --- | --- | --- |
| 1 | Duplicate ICAO address | Same 24-bit address reporting from two places at once, further apart than one aircraft could cover | 45 |
| 2 | ICAO 24-bit hex validation | Not exactly six hex digits, reserved 000000/FFFFFF, or a non-ICAO `~` address | 30 |
| 3 | Aircraft type mismatch for ICAO hex | Same hex reporting two types, a type that disagrees with the known registry entry, or a light type at airliner speed/altitude | 25 |
| 4 | Position jump (teleport) | Consecutive reports imply a speed no airliner can fly | 40 |
| 5 | Impossible ground speed (phase-aware) | Above 380 kt Approach/Landing, 480 kt Takeoff/Climb, 650 kt Cruise | 35 |
| 6 | Altitude jump (phase-aware) | Step above 1,800 ft Approach/Landing, 2,500 ft Takeoff/Climb, 3,000 ft Cruise, unexplained by vertical rate | 30 |
| 7 | Callsign / identity mismatch | Callsign disagrees with the operator registered to the ICAO address, or changes mid-flight | 25 |
| 8 | Impossible heading change | Heading swings more than 90 degrees between updates at cruise speed | 15 |
| 9 | Radar / MLAT cross-check (Unverified Ghost Target) | ADS-B with no MLAT, ASTERIX radar, primary radar or other independent confirmation, plus anomaly evidence | 20 |
| 10 | GPS accuracy cluster | 3+ aircraft within about 90 NM with NIC below 5, NACp below 7 or SIL below 2 at the same time | 15 |
| 11 | Emergency squawk | 7500, 7600 or 7700. Not proof of spoofing, always worth verification | 10 |

See `docs/detection-rules.md` for the full rule descriptions and limits.

## Benchmark results

Measured 11 December 2026 with `node tools/benchmark.mjs` (Node v24.22.1,
linux/x64). The script replicates the core threshold logic headlessly, runs it
over the sample captures, then times full detection over 200,000 rows. Two
consecutive runs:

| Test | Result |
| --- | --- |
| `sample_data/clean_capture.csv` (32 rows) | No flags fired |
| `sample_data/spoofed_capture.csv` (40 rows) | Duplicate ICAO, GPS accuracy cluster, impossible ground speed, position jump |
| Detection throughput, 200,000 rows | 416 ms and 450 ms, about 480,000 and 445,000 rows/sec |
| `src/index.html` payload | 282.8 KiB, 3,898 lines |
| JavaScript parse time | 5.1 ms and 7.5 ms |

These are core-check micro-benchmarks on one machine, not end-to-end browser
rendering figures. The practical limit in live use is the OpenSky refresh
interval (20 seconds) and map rendering, not detection: even a busy terminal
snapshot is a few hundred tracks, which the engine scores in well under a
millisecond of arithmetic. Re-run `node tools/benchmark.mjs` on your own
hardware for local figures.

## Compliance mapping

The detector is aligned with three US aviation security references. The
mapping below shows how each detection rule relates to each reference. It is
an alignment aid for training and reporting, **not** a certification,
airworthiness approval, or determination of regulatory compliance for any
aircraft. Full notes are in `docs/compliance-mapping.md`.

- **FAA 14 CFR § 91.225** (with § 91.227 performance requirements): the FAA
  ADS-B Out rule for specified US airspace, including Class A, B and C
  airspace and the 30 NM Mode C veil around listed airports. The JFK default
  bounding box sits in that environment, so most real tracks there should be
  broadcasting valid ADS-B Out. The detector treats a missing, duplicated or
  physically impossible ADS-B identity there as worth verifying.
- **RTCA DO-326A**, Airworthiness Security Process Specification: identify
  security threats, assess risk, and assure mitigations through the life
  cycle. The tool follows those principles at tool level: explainable rules
  instead of a black box, evidence recorded for every flag, independent
  cross-checks before a track is trusted or condemned, and stated limits.
- **CISA STIX 2.1**: the structured threat intelligence format for sharing
  indicators, observed data and relationships in machine-readable form. The
  JSON incident report follows that sharing model (named source, generation
  time, flagged tracks as observed data, each rule as an indicator with
  evidence). It is not a certified STIX bundle; a receiving team should map
  it into its own STIX 2.1 pipeline and apply its own handling rules.

| Detection rule | FAA 14 CFR § 91.225 | RTCA DO-326A | CISA STIX 2.1 |
| --- | --- | --- | --- |
| Duplicate ICAO address | One airframe, one assigned 24-bit address; a duplicate in § 91.225 airspace is an identity worth verifying | Threat identification: cloned identity; evidence recorded per flag | Indicator: duplicate observed-data objects sharing one identity |
| ICAO 24-bit hex validation | Broadcast address must be the assigned ICAO address; invalid or reserved values cannot be compliant ADS-B Out | Input validation and security requirement traceability | Indicator pattern on the identity field |
| Aircraft type mismatch | Identity and equipage should match the registered aircraft | Consistency checking across data sources | Relationship between observed data and known asset identity |
| Position jump (teleport) | Reported position must be the aircraft's actual position to meet § 91.227 performance | Plausibility monitoring of an unauthenticated data link | Observed data with anomalous kinematics, flagged as indicator |
| Impossible ground speed (phase-aware) | Velocity element of ADS-B Out must reflect actual velocity | Risk assessment tuned to flight phase to limit false alarms | Indicator with phase context recorded |
| Altitude jump (phase-aware) | Altitude element must reflect actual altitude | Plausibility monitoring, phase-aware thresholds | Indicator with phase context recorded |
| Callsign / identity mismatch | Flight identification broadcast should match the operating flight | Identity assurance and misconfiguration detection | Relationship mismatch between identity claims |
| Impossible heading change | Track/velocity data must be physically consistent | Plausibility monitoring of the data link | Indicator on observed kinematics |
| Radar / MLAT cross-check (Unverified Ghost Target) | ADS-B Out supplements, and does not replace, independent surveillance verification | Defence in depth: independent corroboration before trust | Corroboration status shared alongside observed data |
| GPS accuracy cluster | GNSS integrity underpins ADS-B position quality (§ 91.227 NIC/NACp) | Environmental threat detection: jamming/spoofing awareness | Grouped indicator: clustered integrity degradation |
| Emergency squawk | 7500/7600/7700 handling sits alongside ADS-B procedures | Incident response trigger, verified by voice | High-priority observed event for sharing |
| Threat Confidence + incident report | Supports reporting a suspected non-compliant or false broadcast to the FAA/ARTCC (UK: NATS/CAA) | Risk scoring, evidence retention, life-cycle review | Machine-readable report modelled for STIX 2.1 ingestion |

## Project structure

```
ads-b-spoof-detector/
  README.md                  this file
  LICENSE                    MIT
  src/
    index.html               the entire application (markup, CSS, JS)
    icon.webp                app icon
  docs/
    architecture.md          design, data flow, deployment
    detection-rules.md       the eleven checks in detail
    compliance-mapping.md    FAA / RTCA / CISA alignment notes
    user-guide.md            modes, uploads, exports, cross-checks
  sample_data/
    clean_capture.csv        synthetic clean capture, no flags expected
    spoofed_capture.csv      synthetic spoofed capture, four flags expected
    dump1090_aircraft.json   dump1090-style snapshot
    opensky_states.json      OpenSky states-format snapshot
    README.md                what each sample contains
  tools/
    benchmark.mjs            headless core-check benchmark (Node, no deps)
```

## Upload formats

- **CSV**: header row plus one row per report. Recognised names include
  `icao` / `hex` / `icao24`, `callsign` / `flight`, `lat`, `lon`,
  `altitude_ft` / `alt_baro`, `ground_speed_kt` / `gs` / `speed`,
  `heading` / `track`, `vertical_rate` / `baro_rate`, `squawk`,
  `timestamp` / `time` / `epoch`, plus `type`, `nic`, `nac_p`, `sil`,
  `rssi`, `mlat`, `mlat_lat`, `mlat_lon` and `position_source`
  (0 ADS-B, 1 ASTERIX, 2 MLAT, 3 FLARM). Altitude in feet, speed in knots.
- **JSON / NDJSON**: dump1090 `aircraft.json` shape, repeated snapshots, a
  plain array, OpenSky `states` arrays, or one JSON object per line.

A log with many rows per aircraft works better than a single snapshot,
because jumps are judged over time.

## Limits

- ADS-B is unauthenticated. A plausible ghost can pass physics checks, which
  is why MLAT, primary radar, flight-plan and voice verification matter.
- Apart from the OpenSky `position_source` field and integrity/MLAT fields in
  an uploaded capture, the tool does not itself receive MLAT timing, primary
  radar plots or flight plans. Those come from your receiver network, ANSP or
  operator systems, entered in the cross-check section. A production system
  would fuse them automatically before acting on any flag.
- OpenSky live data is delayed, receiver-dependent and normally ADS-B only
  through the REST API. Cached snapshots are labelled with their age and are
  never presented as live. GPS cluster detection needs NIC/NACp/SIL, which
  OpenSky does not publish, so it cannot run on the live feed alone.
- Callsign-to-registry checking applies where the registry is known (the
  simulated demo); live and uploaded tracks are judged on identity format,
  duplication, type consistency and physics.
- Thresholds are illustrative training values, simplified from published
  ADS-B anomaly detection practice. They are not an FAA, CAA, NATS, RTCA or
  CISA operational standard.
- Escalation differs by region: in the UK a high-risk track would be verified
  with NATS radar and reported through the CAA; in the US with FAA radar /
  ADS-B Service Performance monitoring and the relevant ARTCC. The detector
  output (score, rule, evidence values) is written to be usable in either
  report.

## Licence

MIT. See `LICENSE`. Live traffic data comes from the
[OpenSky Network](https://opensky-network.org) under its own terms; the
known-incidents library links to its sources from within the app.
