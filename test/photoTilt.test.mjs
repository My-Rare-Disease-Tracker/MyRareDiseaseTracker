// Run: node test/photoTilt.test.mjs
// A real photo is never straight. These fixtures are a lab table (dates across the top, each written over three
// lines) read by a real text reader from simulated handheld photos: tilted either way, with the far edge narrower, and
// with the reader giving whole rows as one piece of text. The table says: creatinine 1.00 and CO2 27 on Aug 29, 2012,
// potassium 4.1 on Oct 29 and on Aug 29, nothing on Nov 19.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findLabs, ocrLines } from "../src/labText.js";
import { buildMedIndex, medsFromLines } from "../src/medImport.js";

const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/lab-table-${name}.json`, import.meta.url), "utf8"));
const read = (f, { words = true, aspect = true } = {}) => {
  const items = words ? f.items : f.items.map(({ words: _w, ...it }) => it);
  const lines = ocrLines(items, aspect ? { aspect: f.w / f.h } : {});
  return findLabs([{ page: 1, lines }], { latest: "2026-12-01" }).found.map((x) => `${x.metric} ${x.value} ${x.date}`);
};
const RIGHT = new Set(["creatinine 1 2012-08-29", "bicarb 27 2012-08-29", "potassium 4.1 2012-08-29", "potassium 4.1 2012-10-29"]);
const DATES = /2012-(08|10)-29$/;

for (const name of ["straight", "tilt2", "tiltback4", "rows-tilt3", "rows-tiltback"]) {
  const f = load(name);
  // With the reader's own word boxes: creatinine is found, on the right date, and nothing gets a date it doesn't have.
  const got = read(f);
  assert.ok(got.includes("creatinine 1 2012-08-29"), `${name}: creatinine 1.00 on Aug 29, 2012 (got ${got.join("; ") || "nothing"})`);
  got.forEach((x) => assert.ok(RIGHT.has(x), `${name}: unexpected result ${x}`));
  // Without knowing the picture's shape the tilt is still taken out of the rows.
  read(f, { aspect: false }).forEach((x) => assert.ok(DATES.test(x), `${name}, no aspect: wrong date in ${x}`));
  // Without word boxes (an older reader): whatever is found must still be right. Finding nothing is allowed.
  read(f, { words: false }).forEach((x) => assert.ok(RIGHT.has(x), `${name}, lines only: unexpected result ${x}`));
}
// When the reader gives each row as one piece of text and no word boxes, the columns can't be told apart: nothing is
// taken (the person is asked for another photo) rather than a number being put under the wrong date.
assert.deepEqual(read(load("rows-tilt3"), { words: false }), []);

// The lines are put back in reading order, top to bottom, with each row in one line.
const lines = ocrLines(load("tilt2").items, { aspect: load("tilt2").w / load("tilt2").h }).map((l) => l.raw);
assert.ok(lines.some((l) => /^CREAT 1\.00 mg\/dL/.test(l)), "the creatinine row is one line");
assert.ok(lines.findIndex((l) => /^NOV 19/.test(l)) < lines.findIndex((l) => /^CREAT/.test(l)));

// More photos through the real reader. A Fabry report (Lyso-GL3 and GL3 in plasma, serum creatinine; collected
// Nov 2, 2026), a chart with "Serum Creatinine" among its column headings, one test's results listed under its name,
// and a medication list. Lab results are read as lab results, and none of them is offered as a medicine.
const idx = buildMedIndex([{ id: "migalastat" }, { id: "acei", examples: ["Lisinopril"] }, { id: "custom" }], ["migalastat", "acei", "custom"], []);
const both = (name) => {
  const f = JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
  const rows = ocrLines(f.items, { aspect: f.w / f.h });
  const out = findLabs([{ page: 1, lines: rows }], { latest: "2026-12-11" });
  return { labs: out.found.map((x) => `${x.metric} ${x.value} ${x.date}`), undated: out.undated, meds: medsFromLines(rows.map((l) => l.raw), idx, { skipLabLines: true }).map((m) => `${m.name} ${m.dose}`) };
};
let got = both("fabry-report-tiltback");
assert.deepEqual(got.labs, ["lysoGb3 6.6158 2026-11-02", "gb3 7.4 2026-11-02", "creatinine 1.18 2026-11-02"]);
assert.deepEqual(got.meds, [], "GL3 7.4 ug/mL is a lab result, not a medicine");
for (const name of ["creatinine-chart-tilt2", "creatinine-chart-rows-tiltback"]) {
  got = both(name);
  for (const want of ["creatinine 1.18 2026-11-02", "creatinine 1.1 2026-08-14", "creatinine 1.05 2026-05-03", "lysoGb3 5.2 2026-11-02", "gb3 7.4 2026-11-02", "gb3 7.8 2026-05-03"]) {
    assert.ok(got.labs.includes(want), `${name}: ${want} (got ${got.labs.join("; ")})`);
  }
  assert.equal(got.labs.length, 9, `${name}: the eGFR column is not read as anything else`);
  assert.deepEqual(got.meds, []);
}
got = both("creatinine-list-tilt2");
assert.deepEqual(got.labs, ["creatinine 1.18 2026-11-02", "creatinine 1.1 2026-08-14", "creatinine 1.05 2026-05-03"]);
assert.deepEqual(got.meds, []);
// No date in the picture: nothing is offered as a result or as a medicine, and the two results are counted as undated.
got = both("fabry-nodate-tilt2");
assert.deepEqual([got.labs, got.meds, got.undated], [[], [], 2]);
// A medication list stays a medication list: its doses are not read as lab results.
got = both("med-list-tilt2");
assert.deepEqual(got.labs, []);
assert.deepEqual(got.meds, ["Lisinopril 10 mg", "Vitamin D 2000 units", "Potassium Chloride 20 mEq", "Migalastat (Galafold) 123 mg"]);
// The other charted labs (24-hour urine tests, complement, clotting times, kidney volume), as real reader output of tilted photos.
got = both("stone-report-tilt2");
assert.deepEqual(got.labs.map((x) => x.replace(" 2026-11-02", "")), ["uvol 2450", "uCitrate 512", "uCalcium 188", "uox 45", "uCystine 310", "uPh 6.5", "uOsm 480", "ssCaOx 8.2"]);
assert.deepEqual(got.meds, [], "a 24-hour urine report holds no medicines");
got = both("complement-report-tiltback");
assert.deepEqual(got.labs.map((x) => x.replace(" 2026-11-02", "")), ["c3 72", "c4 18", "igg4 140", "ldh 410", "hapto 12", "ggt 44", "freeT3 3.1", "pt 11.8", "ptt 31", "tkv 1850"]);
assert.deepEqual(got.meds, []);
got = both("complement-chart-tilt2");
for (const want of ["c3 72 2026-11-02", "c3 95 2026-05-03", "c4 20 2026-08-14", "ldh 250 2026-05-03", "hapto 12 2026-11-02", "uCitrate 480 2026-08-14"]) assert.ok(got.labs.includes(want), `${want} (got ${got.labs.join("; ")})`);
assert.equal(got.labs.length, 15);
assert.deepEqual(got.meds, []);
// "ACE inhibitor", potassium citrate, calcium carbonate and physical therapy ("PT") are not lab results.
got = both("kidney-med-list-tilt2");
assert.deepEqual(got.labs, []);
assert.equal(got.meds.length, 4, got.meds.join("; "));

// Odd input doesn't throw.
assert.deepEqual(ocrLines(null), []);
assert.deepEqual(ocrLines([{ text: "  " }, null, { x: 1 }]), []);
assert.equal(ocrLines([{ text: "Creatinine 1.2 mg/dL", x: 10, y: 10, w: 300, h: 20, words: "bad" }]).length, 1);

console.log("photoTilt: all tests passed");
