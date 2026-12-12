// Run: node test/photoLabs.test.mjs
// Lab results read from a photo: the phone's text reader (Apple Vision, Google ML Kit) gives pieces of text with where
// they sit, 0 to 1000 across and up the picture (y grows upward). The app turns them into lines (linesOf) and reads
// them like a PDF page (findLabs).
import assert from "node:assert/strict";
import { findLabs, linesOf, ocrLines, linesFromText } from "../src/labText.js";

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

// A table with the dates across the top, each written over three lines ("NOV 19" / "2012" / "14:32"), short test names
// (NA, K, CO2, CREAT), blank boxes, then units and reference ranges in their own columns (Eric's photo, Dec 12, 2026).
const col = (x) => (t, row) => at(t, x - t.length * 5.5, row);
const [c1, c2, c3] = [col(250), col(400), col(545)];
const flowsheet = [
  c1("NOV 19", 0), c2("OCT 29", 0), c3("AUG 29", 0),
  c1("2012", 1), c2("2012", 1), c3("2012", 1), at("REFERENCE", 800, 1),
  at("SERUM", 20, 2), c1("14:32", 2), c2("20:31", 2), c3("13:25", 2), at("UNITS", 690, 2), at("RANGES", 830, 2),
  at("NA", 20, 3), c3("141", 3), at("mmol/L", 680, 3), at("135 – 145", 820, 3),
  at("K", 20, 4), c2("4.1", 4), c3("4.1", 4), at("mmol/L", 680, 4), at("3.5 – 5", 840, 4),
  at("CL", 20, 5), c3("102", 5), at("mmol/L", 680, 5), at("100 – 110", 820, 5),
  at("CO2", 20, 6), c3("27", 6), at("mmol/L", 680, 6), at("20 – 30", 830, 6),
  at("BUN", 20, 7), c3("16", 7), at("mg/dL", 690, 7), at("7 – 25", 840, 7),
  at("CREAT", 20, 8), c3("1.00", 8), at("mg/dL", 690, 8), at(".5 – 1.5", 830, 8),
  at("eGFR", 20, 9), c3("80", 9), at("mL/min", 680, 9),
  at("GLUCOSE", 20, 10), c3("105", 10), at("mg/dL", 690, 10), at("Ref: < - 199", 810, 10),
];
out = readPhotos(flowsheet);
assert.deepEqual(pick(out, "creatinine"), ["2012-08-29 1 mg/dL"]);
// Sodium, BUN and glucose are only read in the beta (IgA nephropathy), so not here.
assert.deepEqual(pick(out, "sodium"), []);
assert.deepEqual(pick(out, "potassium").sort(), ["2012-08-29 4.1 mmol/L", "2012-10-29 4.1 mmol/L"]);
assert.deepEqual(pick(out, "bicarb"), ["2012-08-29 27 mmol/L"]);
assert.ok(!out.found.some((f) => f.date === "2012-11-19"), "nothing in the empty column");
assert.ok(out.found.every((f) => !f.flags.includes("date")), "dates come from the headings, so they are sure");
// The same with each date on one line still works, and so does a date beside each result.
out = readPhotos([c1("11/19/2012", 0), c2("10/29/2012", 0), c3("08/29/2012", 0), at("CREAT", 20, 1), c3("1.00", 1), at("mg/dL", 690, 1)]);
assert.deepEqual(pick(out, "creatinine"), ["2012-08-29 1 mg/dL"]);
out = readPhotos([at("Creatinine 1.00 mg/dL 08/29/2012", 20, 0), at("Potassium 4.1 mmol/L 10/29/2012", 20, 1)]);
assert.deepEqual(pick(out, "creatinine"), ["2012-08-29 1 mg/dL"]);
assert.deepEqual(pick(out, "potassium"), ["2012-10-29 4.1 mmol/L"]);
// A lone "K" or "NA" that isn't a table row label is not a test.
assert.equal(readPhotos([at("Collected: 03/02/2023", 20, 0), at("Vitamin K antagonist taken", 20, 1), at("NA", 20, 2)]).found.length, 0);
console.log("photoLabs: flowsheet tests passed");

// A date beside each result, between the name and the number (a "Date" column).
out = readPhotos([at("Test", 20, 0), at("Date", 300, 0), at("Result", 520, 0),
  at("Creatinine", 20, 1), at("03/02/2023", 300, 1), at("1.18", 520, 1), at("mg/dL", 640, 1),
  at("Creatinine", 20, 2), at("Jun 14, 2023 8:15 AM", 300, 2), at("1.25", 560, 2), at("mg/dL", 640, 2)]);
assert.deepEqual(pick(out, "creatinine"), ["2023-03-02 1.18 mg/dL", "2023-06-14 1.25 mg/dL"]);
// A month run into its day, or a stray dot after the day, as a text reader can give them.
const c = (x) => (t, row) => at(t, x - t.length * 5.5, row);
out = readPhotos([c(250)("NOV19", 0), c(400)("OCT29.", 0), c(545)("AUG 29", 0), c(250)("2012", 1), c(400)("2012", 1), c(545)("2012", 1),
  at("CREAT", 20, 2), c(400)("1.10", 2), c(545)("1.00", 2), at("mg/dL", 690, 2)]);
assert.deepEqual(pick(out, "creatinine").sort(), ["2012-08-29 1 mg/dL", "2012-10-29 1.1 mg/dL"]);
// A heading that can't be read as a date: the number under it is left out, never moved under a neighbor's date.
out = readPhotos([c(250)("NOV 19", 0), c(400)("0CT Z9", 0), c(545)("AUG 29", 0), c(250)("2012", 1), c(400)("2012", 1), c(545)("2012", 1),
  at("CREAT", 20, 2), c(400)("1.10", 2), c(545)("1.00", 2), at("mg/dL", 690, 2)]);
assert.deepEqual(pick(out, "creatinine"), ["2012-08-29 1 mg/dL"]);
assert.equal(out.undated, 1);
console.log("photoLabs: date layouts passed");

// The short names lab tables use (Eric asked, Dec 11, 2026).
const short = (text) => findLabs([{ page: 1, lines: linesOf(text.split("\n").map((t, i) => at(t, 20, i))) }], { latest: "2026-12-01" });
out = short(["Collected: 03/02/2023", "K 4.1 mmol/L 3.5 - 5", "CO2 27 mmol/L", "BICARB 26 mmol/L", "CREAT 1.00 mg/dL", "CR 1.1 mg/dL", "SCr 1.2 mg/dL", "CREA 1.3 mg/dL",
  "CA 9.4 mg/dL 8.5 - 10.5", "MG 2.1 mg/dL", "PHOS 3.5 mg/dL", "PO4 3.6 mg/dL", "ALK PHOS 71 U/L", "AST 22 U/L", "ALT 25 U/L", "HGB 13.2 g/dL", "PLT 245 K/uL",
  "TRIG 150 mg/dL", "LDL 96 mg/dL", "URIC 5.5 mg/dL", "VIT D 31 ng/mL", "B12 460 pg/mL", "PTH 45 pg/mL", "TSH 2.3 uIU/mL", "FT4 1.1 ng/dL", "HGBA1C 5.6 %",
  "CK 120 U/L", "TROP 6 ng/L", "UACR 30 mg/g", "UPCR 150 mg/g"].join("\n"));
const vals = (m) => out.found.filter((f) => f.metric === m).map((f) => f.value);
assert.deepEqual(vals("creatinine"), [1, 1.1, 1.2, 1.3]);
assert.deepEqual(vals("bicarb"), [27, 26]);
assert.deepEqual(vals("phos"), [3.5, 3.6]);
for (const [m, v] of [["potassium", 4.1], ["calcium", 9.4], ["mg", 2.1], ["alp", 71], ["ast", 22], ["alt", 25], ["hgb", 13.2], ["plt", 245], ["tg", 150], ["ldl", 96],
  ["urate", 5.5], ["vitD", 31], ["b12", 460], ["pth", 45], ["tsh", 2.3], ["freeT4", 1.1], ["hba1c", 5.6], ["ck", 120], ["troponin", 6], ["uacr", 30], ["upcr", 150]]) {
  assert.deepEqual(vals(m), [v], `short name for ${m}`);
}
// Look-alikes are not taken: tumor markers "CA 19-9" and "CA 125", creatinine clearance, a line that starts with a unit.
out = short(["Collected: 03/02/2023", "CA 19-9 12 U/mL", "CA 125 35 U/mL", "Cr clearance 88 mL/min", "mg/dL 5 see note"].join("\n"));
assert.deepEqual(out.found, []);
console.log("photoLabs: short names passed");

// ---------- A test among column headings, and one test's results listed under its name ----------
{
  const tbl = (items) => findLabs([{ page: 1, lines: ocrLines(items, { aspect: 0.75 }) }], { latest: "2026-12-11" });
  const list = (o) => o.found.map((f) => `${f.metric} ${f.date} ${f.value}`);
  // "Serum Creatinine" next to an eGFR column: each heading is judged on its own, each number by the heading it is under.
  let o = tbl([at("Date", 40, 0), at("Serum Creatinine", 300, 0), at("eGFR", 620, 0), at("11/02/2026", 40, 1), at("1.2", 350, 1), at("65", 630, 1), at("10/01/2026", 40, 2), at("1.1", 350, 2), at("70", 630, 2)]);
  assert.deepEqual(list(o), ["creatinine 2026-11-02 1.2", "creatinine 2026-10-01 1.1"]);
  // The unit in the heading, or on the line under it.
  o = tbl([at("Date", 40, 0), at("Serum Creatinine", 300, 0), at("eGFR", 620, 0), at("(umol/L)", 320, 1), at("11/02/2026", 40, 2), at("106", 350, 2), at("65", 630, 2)]);
  assert.deepEqual(o.found.map((f) => `${f.metric} ${f.value} ${f.unit} ${f.flags}`), ["creatinine 1.1991 µmol/L "]);
  // A heading over two lines: "Urine" above "Creatinine" is not the blood test. Neither is "Creatinine clearance" or "eGFR Creatinine".
  o = tbl([at("Date", 40, 0), at("Urine", 300, 0), at("Creatinine", 300, 1), at("11/02/2026", 40, 2), at("120", 320, 2)]);
  assert.deepEqual(list(o), []);
  o = tbl([at("Creatinine clearance", 60, 0), at("11/02/2026", 60, 1), at("85", 500, 1)]);
  assert.deepEqual(list(o), []);
  o = tbl([at("Date", 40, 0), at("eGFR Creatinine", 300, 0), at("11/02/2026", 40, 1), at("65", 350, 1)]);
  assert.deepEqual(list(o), []);
  // One test's results under its name, as a patient portal lists them. The list ends at the first line that isn't a
  // dated result, so "3 refills" and a page number further down are not read as creatinine.
  o = tbl([at("Serum Creatinine", 60, 0), at("Nov 2, 2026", 60, 1), at("1.2 mg/dL", 500, 1), at("Oct 1, 2026", 60, 2), at("1.1 mg/dL", 500, 2), at("Sep 3, 2026 3 refills", 60, 3), at("Aug 3, 2026 2", 60, 4)]);
  assert.deepEqual(list(o), ["creatinine 2026-11-02 1.2", "creatinine 2026-10-01 1.1"]);
  // Fabry's markers as columns of a chart.
  o = tbl([at("Date", 40, 0), at("Serum Creatinine", 240, 0), at("eGFR", 480, 0), at("Lyso-GL3", 600, 0), at("GL3", 780, 0),
    at("11/02/2026", 40, 1), at("1.2", 290, 1), at("65", 490, 1), at("5.2", 620, 1), at("7.4", 780, 1)]);
  assert.deepEqual(list(o), ["creatinine 2026-11-02 1.2", "lysoGb3 2026-11-02 5.2", "gb3 2026-11-02 7.4"]);
  // A dated medication list gives no lab results: a dose is not a result.
  o = findLabs([{ page: 1, lines: linesFromText(["Medication list 11/02/2026", "Vitamin D 2000 units daily", "Vitamin B12 1000 mcg daily", "Potassium chloride 20 mEq tablet", "Calcium 600 mg", "Magnesium 250 mg"].join("\n")) }], { latest: "2026-12-11" });
  assert.deepEqual([o.found, o.undated, o.badUnit], [[], 0, 0]);
  // ... while the same names with a lab unit are results, also when the unit is written apart ("mg / dL").
  o = findLabs([{ page: 1, lines: linesFromText(["Collected 11/02/2026", "Vitamin D 32 ng/mL", "Potassium 4.5 mEq/L", "Creatinine 1.2 mg / dL"].join("\n")) }], { latest: "2026-12-11" });
  assert.deepEqual(list(o), ["vitD 2026-11-02 32", "potassium 2026-11-02 4.5", "creatinine 2026-11-02 1.2"]);
  console.log("photoLabs: column headings and lists passed");
}
