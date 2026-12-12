// Run: node test/photoTilt.test.mjs
// A real photo is never straight. These fixtures are a lab table (dates across the top, each written over three
// lines) read by a real text reader from simulated handheld photos: tilted either way, with the far edge narrower, and
// with the reader giving whole rows as one piece of text. The table says: creatinine 1.00 and CO2 27 on Aug 29, 2012,
// potassium 4.1 on Oct 29 and on Aug 29, nothing on Nov 19.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findLabs, ocrLines } from "../src/labText.js";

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

// Odd input doesn't throw.
assert.deepEqual(ocrLines(null), []);
assert.deepEqual(ocrLines([{ text: "  " }, null, { x: 1 }]), []);
assert.equal(ocrLines([{ text: "Creatinine 1.2 mg/dL", x: 10, y: 10, w: 300, h: 20, words: "bad" }]).length, 1);

console.log("photoTilt: all tests passed");
