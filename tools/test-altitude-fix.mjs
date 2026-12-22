// Regression tests for the 22 Dec 2026 altitude-jump fix.
// Extracts the pure helpers from src/index.html so the shipped code is tested,
// not a copy. Run: node tools/test-altitude-fix.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "src", "index.html"), "utf8");

function extractFn(name) {
  const start = html.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} not found in src/index.html`);
  let depth = 0;
  for (let i = html.indexOf("{", start); i < html.length; i++) {
    if (html[i] === "{") depth++;
    else if (html[i] === "}" && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}

const helpers = ["altitudeJumpAllowanceFt", "isStalePositionAge", "shouldFlagAltitudeJump", "openskyAltitudeFt"]
  .map(extractFn).join("\n");
const { altitudeJumpAllowanceFt, isStalePositionAge, shouldFlagAltitudeJump, openskyAltitudeFt } =
  new Function(`${helpers}; return { altitudeJumpAllowanceFt, isStalePositionAge, shouldFlagAltitudeJump, openskyAltitudeFt };`)();

let passed = 0;
function check(name, fn) { fn(); passed++; console.log(`ok - ${name}`); }

// OpenSky state vector: index 7 = barometric altitude (m), 13 = geometric (m)
check("geometric altitude preferred over barometric", () => {
  const s = []; s[7] = 1000; s[13] = 2000;
  assert.equal(openskyAltitudeFt(s), Math.round(2000 * 3.28084));
});
check("barometric used when geometric missing", () => {
  const s = []; s[7] = 1000; s[13] = null;
  assert.equal(openskyAltitudeFt(s), Math.round(1000 * 3.28084));
});
check("both altitudes missing -> null, never 0", () => {
  const s = []; s[7] = null; s[13] = null;
  assert.equal(openskyAltitudeFt(s), null);
});
check("missing current altitude does not flag", () => {
  assert.equal(shouldFlagAltitudeJump(34000, null, 0, 450, 3000, 20), false);
});
check("missing previous altitude does not flag", () => {
  assert.equal(shouldFlagAltitudeJump(null, 34000, 0, 450, 3000, 20), false);
});
check("below 60 kt does not flag (landing-roll artefact)", () => {
  assert.equal(shouldFlagAltitudeJump(100, 33100, 0, 16, 1800, 60), false);
  assert.equal(shouldFlagAltitudeJump(100, 33100, 0, 59, 1800, 60), false);
});
check("genuine large step at cruise still flags", () => {
  assert.equal(shouldFlagAltitudeJump(34000, 28000, 0, 450, 3000, 20), true);
});
check("step explained by vertical rate does not flag", () => {
  // 2,000 ft/min for 60 s explains a 2,000 ft climb; raw step within allowance too
  assert.equal(shouldFlagAltitudeJump(3000, 5000, 2000, 250, 2500, 60), false);
});
check("allowance scales with snapshot interval", () => {
  assert.equal(altitudeJumpAllowanceFt(3000, 0), 3000);
  assert.equal(altitudeJumpAllowanceFt(3000, 20), 3500);
  assert.equal(altitudeJumpAllowanceFt(3000, 60), 4500);
  // 4,000 ft unexplained step: flags at 20 s polling, not at 60 s polling
  assert.equal(shouldFlagAltitudeJump(34000, 30000, 0, 450, 3000, 20), true);
  assert.equal(shouldFlagAltitudeJump(34000, 30000, 0, 450, 3000, 60), false);
});
check("stale position age over 30 s skips comparison", () => {
  assert.equal(isStalePositionAge(31), true);
  assert.equal(isStalePositionAge(30), false);
  assert.equal(isStalePositionAge(null), false);
  // shipped code gates teleport/altitude/heading on this helper
  assert.match(html, /!staleComparison && shouldFlagAltitudeJump\(prev\.alt,ac\.alt/);
  assert.match(html, /!staleComparison && shouldFlagAltitudeJump\(prev\.alt,o\.alt/);
  assert.match(html, /!staleComparison && implied>700/);
  assert.match(html, /!staleComparison && dh>90/);
});
check("missing altitude not read as 0 in upload paths", () => {
  assert.match(html, /alt:alt==null\?null:alt/);
  assert.match(html, /altitude_ft:openskyAltitudeFt\(s\)/);
  assert.doesNotMatch(html, /alt==null\?0:alt/);
});

console.log(`\n${passed} altitude-fix tests passed`);
