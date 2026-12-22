# Detection rules

Eleven checks run on every track, in every mode (simulated, live, uploaded).
Each flag names the rule and shows the values that fired it. Risk points sum
towards the 0 to 100 risk score: 55+ High risk, 25 to 54 Watch, below 25
Normal. Threat Confidence (Low below 15, Medium 15 to 39, High 40+) weighs
identity evidence most: duplicate 45, teleport 40, invalid hex 40, speed 30,
type mismatch 25, ghost target 25, callsign 20, altitude jump 20, GPS cluster
15, heading 10, squawk 5.

| Check | Weight | Detail |
| --- | --- | --- |
| Duplicate ICAO address | 45 | Same 24-bit address from two places at once, further apart than one aircraft could cover. Classic ghost or cloned transponder. |
| ICAO 24-bit hex validation | 30 | Exactly six hex digits, not 000000 or FFFFFF, no non-ICAO `~` marker. Allocation block reported (UK 400000-43FFFF, US A00000-AFFFFF, France, Germany, Netherlands). |
| Aircraft type mismatch | 25 | Same hex reporting two types, type disagreeing with the known registry entry, or a light/helicopter type at airliner speed or altitude. |
| Position jump (teleport) | 40 | Consecutive reports imply a speed no airliner can fly; the position moved further than the reported speed allows. |
| Impossible ground speed | 35 | Phase-aware: above 380 kt Approach/Landing, 480 kt Takeoff/Climb, 650 kt Cruise. Phase limits cut false positives in terminal airspace such as JFK. |
| Altitude jump | 30 | Phase-aware step with no matching vertical rate: 1,800 ft Approach/Landing, 2,500 ft Takeoff/Climb, 3,000 ft Cruise, plus 1,500 ft per minute of snapshot interval. Missing altitude (both geometric and barometric null) is stored as missing, never 0 ft, and does not flag; neither do ground speeds below 60 kt. Teleport, altitude-jump and heading comparisons are skipped when either report's position age exceeds 30 s. Measured 22 Dec 2026 on 2,298 real OpenSky reports: this removed all 5 altitude-jump artefacts (0.22% to 0). |
| Callsign / identity mismatch | 25 | Callsign disagrees with the operator registered to the ICAO address, or changes mid-flight. Registry known in the demo. |
| Impossible heading change | 15 | Heading swings more than 90 degrees between updates at cruise speed. |
| Radar / MLAT cross-check | 20 | Every flight is labelled Confirmed or Unverified Ghost Target. The scored flag fires only when an unconfirmed track also has anomaly evidence, so a clean ADS-B-only OpenSky feed is not all red. Confirmation sources: OpenSky position_source (1 ASTERIX, 2 MLAT, 3 FLARM), MLAT/radar fields in an upload, simulated MLAT on normal demo tracks, or manual evidence (MLAT within 1 NM or radar within 2 NM confirms; MLAT beyond 5 NM or radar beyond 8 NM contradicts). |
| GPS accuracy cluster | 15 | 3+ aircraft within about 90 NM simultaneously at NIC below 5, NACp below 7 or SIL below 2. Points to jamming or spoofing in that area. Needs integrity fields, so simulated/uploaded data only. |
| Emergency squawk | 10 | 7500 hijack, 7600 radio failure, 7700 general emergency. Not proof of spoofing; always verify. |

## Flight Phase Context

Derived from altitude, vertical rate and ground speed: descending at
400 ft/min or more through 7,000 ft, or low and descending, is
Approach/Landing; climbing at 500 ft/min or more below 20,000 ft, or low and
climbing, is Takeoff/Climb; everything else is Cruise. The phase, its basis
and the thresholds applied are shown in the flight detail and recorded in
reports.

## Honest limits

A plausible ghost flying a realistic profile can pass every physics check.
That is why the Radar/MLAT Cross-Check and manual MLAT, primary radar,
flight-plan and voice verification exist: the score says how anomalous the
ADS-B track looks, the cross-check verdict says whether independent evidence
supports it, contradicts it, or has not been checked yet. Thresholds are
illustrative training values, not an operational standard.
