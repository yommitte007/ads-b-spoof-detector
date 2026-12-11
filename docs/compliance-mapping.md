# Compliance mapping

How the detector aligns with FAA 14 CFR § 91.225, RTCA DO-326A and CISA
STIX 2.1. This is an alignment aid for training and reporting. It is not a
certification, an airworthiness approval, or a determination that any
aircraft is or is not compliant. The same material appears in the app's
About / Docs modal and in the README mapping table.

## FAA 14 CFR § 91.225, ADS-B Out equipment and use

§ 91.225 requires ADS-B Out in specified US airspace, including Class A,
Class B and Class C airspace and the 30 NM Mode C veil around listed
airports, with equipment meeting the applicable TSO and § 91.227 performance
requirements (1090ES above 18,000 ft and for international operations, plus
978 MHz UAT below 18,000 ft). The default Live Airspace box, New York / JFK
terminal airspace (lat 40.3 to 41.1, lon -74.5 to -73.3), sits inside that
environment, so most real tracks there should be broadcasting valid ADS-B
Out with an assigned 24-bit ICAO address, correct flight identification, and
position, velocity and altitude elements that reflect the actual aircraft,
with GNSS integrity (NIC/NACp) supporting the position quality.

Detector alignment: duplicate, invalid or type-mismatched ICAO identities,
callsign mismatches, and physically impossible position, speed, altitude or
heading values are exactly the broadcasts that cannot be a compliant,
correctly configured ADS-B Out installation, so they are flagged for
verification. An ADS-B-only track is not by itself a violation or proof of
spoofing, and the tool does not determine regulatory compliance.

## RTCA DO-326A, Airworthiness Security Process Specification

DO-326A sets out how aviation systems identify security threats, assess risk
and assure that mitigations work through the system life cycle. The tool
follows those principles at tool level:

- Threat identification: eleven named checks covering identity cloning,
  false kinematics, GNSS integrity degradation and uncorroborated tracks.
- Risk assessment: a transparent 0 to 100 risk score and a Low/Medium/High
  Threat Confidence Score, with the weights published in
  `docs/detection-rules.md` rather than hidden in a black box.
- Mitigation assurance: evidence recorded for every flag, phase-aware
  thresholds to control false positives, and independent cross-checks (MLAT,
  primary radar, flight plan, voice) required before a track is trusted or
  condemned.
- Life cycle: known-incidents library, replay, watchlist and exportable
  reports so findings can be reviewed and lessons fed back into thresholds.

It is not an airworthiness approval and does not replace an operator or ANSP
security process.

## CISA STIX 2.1, threat intelligence sharing

STIX 2.1 is the structured format promoted by CISA and the wider CTI
community for sharing indicators, observed data and relationships in
machine-readable form. The JSON incident report follows that model: a named
source, generation time, data mode and region, flagged tracks as observed
data, each detector rule as an indicator with its evidence values, plus
Radar/MLAT Cross-Check status, Flight Phase Context, GPS cluster membership,
hex validation, Threat Confidence, timeline reports and any manual
cross-check notes.

It is a detector incident report, not a certified STIX bundle. A receiving
team should map it into its own STIX 2.1 pipeline (for example observed-data
and indicator objects with relationships between them) and apply its own
handling and classification rules before sharing.

## Escalation

UK: verify with NATS radar, report through the CAA. US: verify with FAA
radar / ADS-B Service Performance monitoring and the relevant ARTCC. The
report records score, rule and evidence values so it is usable in either.
