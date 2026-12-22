// Core-check benchmark for the ADS-B Spoof Detector.
// Replicates the threshold logic of src/index.html (CHECKS table) in Node so
// detection throughput can be measured headlessly. Run: node tools/benchmark.mjs
import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const R_NM = 3440.065;
const rad = d => d * Math.PI / 180;
function nmBetween(aLat, aLon, bLat, bLon) {
  const dLat = rad(bLat - aLat), dLon = rad(bLon - aLon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R_NM * Math.asin(Math.sqrt(h));
}
function validHex(icao) {
  return /^[0-9A-Fa-f]{6}$/.test(icao) && !/^(000000|FFFFFF)$/i.test(icao);
}
function phase(alt, vs, gs) {
  if (alt == null) return vs > 300 ? "Takeoff/Climb" : "Cruise";
  if (alt < 10000 && vs < -300) return "Approach/Landing";
  if (alt < 10000 && vs > 300) return "Takeoff/Climb";
  if (alt < 3000) return gs > 180 ? "Takeoff/Climb" : "Approach/Landing";
  return "Cruise";
}
const SPEED_LIMIT = { "Approach/Landing": 380, "Takeoff/Climb": 480, "Cruise": 650 };
const ALT_LIMIT = { "Approach/Landing": 1800, "Takeoff/Climb": 2500, "Cruise": 3000 };

function parseCsv(text) {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  const cols = head.split(",");
  return lines.map(l => {
    const v = l.split(","), o = {};
    cols.forEach((c, i) => o[c] = v[i]);
    o.lat = +o.lat; o.lon = +o.lon; o.altitude_ft = o.altitude_ft === '' || o.altitude_ft == null ? null : +o.altitude_ft;
    o.ground_speed_kt = +o.ground_speed_kt; o.heading = +o.heading;
    o.vertical_rate = +o.vertical_rate; o.nic = +o.nic; o.nac_p = +o.nac_p; o.sil = +o.sil;
    o.t = Date.parse(o.timestamp) / 1000;
    return o;
  });
}

function detect(rows) {
  const flags = new Set();
  const byHexTime = new Map(), prev = new Map(), degraded = new Set();
  for (const r of rows) {
    if (!validHex(r.icao)) flags.add("hexformat");
    const key = r.icao + "@" + r.t;
    const seen = byHexTime.get(key);
    if (seen && nmBetween(seen.lat, seen.lon, r.lat, r.lon) > 5) flags.add("duplicate");
    if (!seen) byHexTime.set(key, r);
    const ph = phase(r.altitude_ft, r.vertical_rate, r.ground_speed_kt);
    if (r.ground_speed_kt > SPEED_LIMIT[ph]) flags.add("speed");
    if (["7500", "7600", "7700"].includes(r.squawk)) flags.add("squawk");
    if (r.nic < 5 || r.nac_p < 7 || r.sil < 2) degraded.add(r.icao + r.callsign + r.lat.toFixed(1));
    const p = prev.get(r.icao + r.callsign + Math.round(r.lat));
    if (p && r.t > p.t) {
      const dist = nmBetween(p.lat, p.lon, r.lat, r.lon);
      const impliedKt = dist / ((r.t - p.t) / 3600);
      if (impliedKt > 900) flags.add("teleport");
      const allowance = ALT_LIMIT[ph] + 1500 * ((r.t - p.t) / 60);
      const dAlt = r.altitude_ft == null || p.altitude_ft == null ? null : r.altitude_ft - p.altitude_ft;
      const expected = (p.vertical_rate / 60) * (r.t - p.t);
      if (dAlt != null && r.ground_speed_kt >= 60 && Math.abs(dAlt) > allowance && Math.abs(dAlt - expected) > allowance) flags.add("altjump");
      let dh = Math.abs(r.heading - p.heading) % 360; if (dh > 180) dh = 360 - dh;
      if (dh > 90 && r.ground_speed_kt > 300) flags.add("heading");
    }
    prev.set(r.icao + r.callsign + Math.round(r.lat), r);
  }
  if (degraded.size >= 3) flags.add("gpscluster");
  return [...flags].sort();
}

for (const name of ["clean_capture.csv", "spoofed_capture.csv"]) {
  const rows = parseCsv(readFileSync(join(root, "sample_data", name), "utf8"));
  console.log(`${name}: ${rows.length} rows, flags fired: ${detect(rows).join(", ") || "none"}`);
}

// Throughput: repeat the spoofed capture to ~200k rows, time full detection.
const base = parseCsv(readFileSync(join(root, "sample_data", "spoofed_capture.csv"), "utf8"));
const big = [];
while (big.length < 200000) for (const r of base) big.push({ ...r, t: r.t + big.length });
let t0 = performance.now();
detect(big);
const detectMs = performance.now() - t0;
console.log(`throughput: ${big.length} rows in ${detectMs.toFixed(1)} ms = ${Math.round(big.length / (detectMs / 1000)).toLocaleString()} rows/sec`);

// App payload: size + JS parse time of the single-file app.
const html = readFileSync(join(root, "src", "index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
t0 = performance.now();
new Script(js);
console.log(`src/index.html: ${(html.length / 1024).toFixed(1)} KiB, ${html.split("\n").length} lines, JS parse ${(performance.now() - t0).toFixed(1)} ms`);
console.log(`node ${process.version}, ${process.platform}/${process.arch}`);
