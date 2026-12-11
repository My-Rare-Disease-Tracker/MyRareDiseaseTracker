// Run: node test/photoLabs.test.mjs
// Lab results read from a photo: the phone's text reader (Apple Vision, Google ML Kit) gives pieces of text with where
// they sit, 0 to 1000 across and up the picture (y grows upward). The app turns them into lines (linesOf) and reads
// them like a PDF page (findLabs).
import assert from "node:assert/strict";
import { findLabs, linesOf } from "../src/labText.js";

// One piece of text: text, left edge (0-1000), line number from the top. Each column of a printed table is its own piece.
const at = (text, x, row, rowH = 22) => ({ text, x, y: 1000 - (row + 1) * rowH, w: text.length * 11, h: 16 });
const readPhotos = (...photos) => findLabs(photos.map((items, i) => ({ page: i + 1, lines: linesOf(items) })), { latest: "2026-12-01" });
const pick = (out, metric) => out.found.filter((f) => f.metric === metric).map((f) => `${f.date} ${f.value} ${f.unit}`);

// A photo of a printed lab report: the name, value, unit and range read as separate pieces, slightly out of line.
const report = [
  at("ACME LABORATORY", 40, 0),
  at("Patient: DOE, JANE", 40, 1), at("DOB: 01/02/1975", 560, 1),
  at("Collected: 03/02/2023 08:15", 40, 2),
  at("Creatinine, Serum", 40, 4), { ...at("1.18", 470, 4), y: 1000 - 5 * 22 + 3 }, at("mg/dL", 600, 4), at("0.60 - 1.30", 760, 4),
  at("Potassium", 40, 5), at("4.6", 470, 5), at("mmol/L", 600, 5), at("3.5 - 5.1", 760, 5),
  at("Hemoglobin A1c", 40, 6), at("5.6", 470, 6), at("%", 600, 6), at("4.0 - 5.6", 760, 6),
];
let out = readPhotos(report);
assert.deepEqual(pick(out, "creatinine"), ["2023-03-02 1.18 mg/dL"]);
assert.deepEqual(pick(out, "hba1c"), ["2023-03-02 5.6 %"]);
assert.ok(!out.found.some((f) => f.date === "1975-01-02"), "the birth date is never a result date");

// A screenshot of results in a patient portal app: the test's name on its own line, the result under it.
const portal = [
  at("Creatinine", 60, 2),
  at("Normal range: 0.60 - 1.30 mg/dL", 60, 3),
  at("1.18 mg/dL", 60, 4),
  at("Collected on Mar 2, 2023 8:15 AM", 60, 7),
];
out = readPhotos(portal);
assert.deepEqual(pick(out, "creatinine"), ["2023-03-02 1.18 mg/dL"], "name above, value below");
const portal2 = [at("Creatinine", 60, 2), at("Value", 60, 3), at("1.18", 60, 4), at("mg/dL", 140, 4), at("Collected: 03/02/2023", 60, 6)];
assert.deepEqual(pick(readPhotos(portal2), "creatinine"), ["2023-03-02 1.18 mg/dL"], "\"Value\" before the number");
// A number with no unit under a name is not taken: it could be anything.
assert.deepEqual(pick(readPhotos([at("Creatinine", 60, 2), at("12", 60, 3), at("Collected: 03/02/2023", 60, 6)]), "creatinine"), []);
// A number in another test's unit is not taken either.
assert.deepEqual(pick(readPhotos([at("Creatinine", 60, 2), at("4.6 mmol/L", 60, 3), at("Collected: 03/02/2023", 60, 6)]), "creatinine"), []);

// Two photos of one report: the date on the first counts for the second.
const page2 = [at("Albumin/Creatinine Ratio, Urine", 40, 1), at("412", 520, 1), at("mg/g", 640, 1), at("<30", 780, 1)];
out = readPhotos(report, page2);
assert.deepEqual(pick(out, "uacr"), ["2023-03-02 412 mg/g"]);
assert.equal(out.found.find((f) => f.metric === "uacr").page, 2);

// No date anywhere: nothing is offered (the patient is asked to take the photo with the date on it).
out = readPhotos([at("Creatinine", 40, 1), at("1.18", 470, 1), at("mg/dL", 600, 1)]);
assert.equal(out.found.length, 0);
assert.equal(out.undated, 1);

// A medication list photo gives no lab results.
out = readPhotos([at("Lisinopril 10 mg tablet", 40, 1), at("Take 1 tablet by mouth daily", 40, 2), at("Printed 03/02/2023", 40, 4)]);
assert.equal(out.found.length, 0);

console.log("photoLabs: all tests passed");
