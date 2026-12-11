# Sample data

All files in this folder are synthetic. They were generated from the sample
capture built into `src/index.html` (the same tracks the app offers as its
clean and spoofed sample captures), so callsigns, ICAO addresses and positions
are illustrative and do not describe real flights.

| File | Contents | Expected detector result |
| --- | --- | --- |
| `clean_capture.csv` | 32 rows, 4 aircraft, 8 reports each at 10 second intervals | No flags |
| `spoofed_capture.csv` | 40 rows: the clean traffic plus a duplicate-ICAO ghost near Paris, a teleporting track, a 940 kt track, and a 3-aircraft GPS accuracy cluster (NIC 3, NACp 4, SIL 1) from the sixth report | Duplicate ICAO, position jump, impossible ground speed, GPS accuracy cluster |
| `dump1090_aircraft.json` | One dump1090 / readsb / tar1090 style `aircraft.json` snapshot | Loads as a single snapshot; jump checks need repeated reports |
| `opensky_states.json` | One OpenSky Network `states` response in the documented array format | Loads as a single snapshot |

Upload any of these with the **Upload CSV flight log** or
**Upload JSON / NDJSON** buttons, or paste the contents into the paste box.
Turn on **Inject Ghost Plane** with the clean capture to add a labelled
duplicate-ICAO ghost about 100 NM away and watch the duplicate check fire.
