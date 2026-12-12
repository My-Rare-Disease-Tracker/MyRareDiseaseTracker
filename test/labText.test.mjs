// Run: node test/labText.test.mjs
import assert from "node:assert/strict";
import { findLabs, findDates, linesFromText, foldText } from "../src/labText.js";

const read = (text, opts = {}) => findLabs([{ page: 1, lines: linesFromText(text) }], { latest: "2026-12-01", ...opts });
const pick = (out, metric) => out.found.filter((f) => f.metric === metric);

// ----- Dates -----
const d = (t, region = "us") => findDates(foldText(t), { region, latest: "2026-12-01" }).map((x) => `${x.date}${x.label ? ":" + x.label : ""}`);
assert.deepEqual(d("Collected: 03/02/2023 08:15"), ["2023-03-02:collected"]);
assert.deepEqual(d("Collected: 03/02/2023", "eu"), ["2023-02-03:collected"], "day first outside the United States");
assert.deepEqual(d("Entnahme 12.01.2022"), ["2022-01-12:collected"]);
assert.deepEqual(d("13/02/2023"), ["2023-02-13"], "a part over 12 can only be the day");
assert.deepEqual(d("Date Collected: June 14, 2023 9:02 AM"), ["2023-06-14:collected"]);
assert.deepEqual(d("Reported 2 March 2024"), ["2024-03-02:resulted"]);
assert.deepEqual(d("Fecha de toma: 5 de marzo de 2024"), ["2024-03-05:collected"]);
assert.deepEqual(d("2024-03-02T08:15"), ["2024-03-02"]);
assert.deepEqual(d("採取日 2024年3月2日"), ["2024-03-02:collected"]);
assert.deepEqual(d("DOB: 01/02/1975"), ["1975-01-02:skip"]);
assert.deepEqual(d("Collected 02/30/2023"), [], "not a real date");
assert.deepEqual(d("Collected 03/02/2031"), [], "a date in the future is not a result date");
assert.deepEqual(d("Range 0.60-1.30 and 3.5-5.2"), [], "ranges are not dates");

// ----- An ordinary report -----
const report = read(`
ACME LAB   Patient: DOE, JANE   DOB: 01/02/1975
Collected: 03/02/2023 08:15   Received: 03/02/2023 11:40   Reported: 03/03/2023
Creatinine, Serum            1.18        mg/dL      0.60 - 1.30
eGFR (CKD-EPI creatinine)    62          mL/min     >59
BUN/Creatinine Ratio         15                     9 - 23
Creatinine, Urine            98.2        mg/dL
Urine Creatinine             101         mg/dL
Creatinine Clearance         88          mL/min
Albumin/Creatinine Ratio, Urine  145  H  mg/g creat  0 - 29
Protein/Creat Ratio          0.31        g/g
Hemoglobin                   13.2        g/dL       11.1 - 15.9
Hemoglobin A1c               5.6         %
Mean Corpuscular Hemoglobin  29.1        pg
LDL Chol Calc (NIH)          132  H      mg/dL      0 - 99
VLDL Cholesterol             22          mg/dL
Vitamin D, 25-Hydroxy        24.5  L     ng/mL      30.0 - 100.0
Vitamin D 1,25-Dihydroxy     48          pg/mL
Lyso-Gb3                     4.7  H      ng/mL      <1.0
Troponin T, High Sensitivity <6          ng/L
TSH                          2.31        uIU/mL     0.45 - 4.50
Platelets                    245         x10E3/uL   150 - 450
Alkaline Phosphatase         71          IU/L
Phosphorus                   3.1         mg/dL
Potassium                    4.4mmol/L
Note: Creatinine is a waste product. 2 types of test exist.
Printed: 11/30/2026 Page 1 of 2
`);
assert.equal(pick(report, "creatinine").length, 1, "only the blood creatinine, not urine, clearance, ratio or eGFR");
assert.equal(pick(report, "creatinine")[0].value, 1.18);
assert.equal(pick(report, "creatinine")[0].date, "2023-03-02", "the collection date, not the birth, report or print date");
assert.deepEqual(pick(report, "creatinine")[0].flags, []);
assert.equal(pick(report, "uacr")[0].value, 145);
assert.equal(pick(report, "upcr")[0].value, 310, "g/g is converted to mg/g");
assert.equal(pick(report, "hgb").length, 1);
assert.equal(pick(report, "hgb")[0].value, 13.2);
assert.equal(pick(report, "hba1c")[0].value, 5.6);
assert.equal(pick(report, "ldl").length, 1);
assert.equal(pick(report, "ldl")[0].value, 132);
assert.equal(pick(report, "vitD").length, 1, "25-hydroxy only");
assert.equal(pick(report, "vitD")[0].value, 24.5);
assert.equal(pick(report, "lysoGb3")[0].value, 5.9796, "ng/mL is converted to nmol/L");
// A result below the lab's limit ("<6") was too low to measure: it counts as 0, marked "below", with what was printed kept.
assert.deepEqual(pick(report, "troponin").map((x) => [x.value, x.limit, x.flags.includes("below")]), [[0, "<6 ng/L", true]]);
assert.equal(pick(report, "tsh")[0].value, 2.31);
assert.equal(pick(report, "plt")[0].value, 245);
assert.equal(pick(report, "alp")[0].value, 71);
assert.equal(pick(report, "phos").length, 1, "phosphorus, not alkaline phosphatase");
assert.equal(pick(report, "potassium")[0].value, 4.4, "a unit written against the number");

// Only the tests this condition charts are offered.
assert.deepEqual([...new Set(read("Collected 01/05/2024\nCreatinine 1.1 mg/dL\nPotassium 4.0 mmol/L", { allowed: new Set(["creatinine"]) }).found.map((f) => f.metric))], ["creatinine"]);

// ----- Units -----
const si = read("Collected: 12.01.2022\nKreatinin 98 umol/L\nKalium 4,2 mmol/L\nHämoglobin 131 g/L\nCalcium 2,31 mmol/L", { region: "eu" });
assert.equal(pick(si, "creatinine")[0].value, 1.1086);
assert.equal(pick(si, "potassium")[0].value, 4.2, "a decimal comma");
assert.equal(pick(si, "hgb")[0].value, 13.1);
assert.equal(pick(si, "calcium")[0].value, 9.2585);
const noUnit = read("Specimen collected 04/05/2024\nCreatinine 104\nCreatinine 1.2\nPotassium 44");
assert.deepEqual(pick(noUnit, "creatinine").map((f) => [f.value, f.unit, f.flags.join()]), [[1.1765, "µmol/L", "unit"], [1.2, "mg/dL", "unit"]],
  "with no unit written, the one that gives a sensible number is assumed, and flagged");
assert.deepEqual(pick(noUnit, "potassium")[0].flags, ["unit", "unusual"]);
const badUnit = read("Collected 04/05/2024\nCreatinine 1.2 furlongs/L");
assert.equal(badUnit.found.length, 0);
assert.equal(badUnit.badUnit, 1);

// ----- Dates around results -----
assert.equal(read("Creatinine 1.2 mg/dL").undated, 1, "a result with no date anywhere is not offered");
assert.deepEqual(read("Jane Doe 03/02/2023\nCreatinine 1.2 mg/dL").found[0].flags, ["date"], "a date with no label is used, and flagged");
assert.equal(read("03/02/2023 Creatinine 1.2 mg/dL\n04/02/2023 Creatinine 1.3 mg/dL").found.map((f) => f.date).join(), "2023-03-02,2023-04-02", "a date on the result's own line");
const twoPanels = read("Collected: 01/05/2024\nCreatinine 1.1 mg/dL\nCollected: 02/06/2024\nCreatinine 1.2 mg/dL");
assert.deepEqual(twoPanels.found.map((f) => f.date), ["2024-01-05", "2024-02-06"]);
// A second page with no date of its own uses the last collection date, flagged.
const pages = findLabs([{ page: 1, lines: linesFromText("Collected: 01/05/2024\nPotassium 4.1 mmol/L") }, { page: 2, lines: linesFromText("Creatinine 1.1 mg/dL") }], { latest: "2026-12-01" });
assert.deepEqual(pages.found.map((f) => [f.metric, f.date, f.page, f.flags.join()]), [["potassium", "2024-01-05", 1, ""], ["creatinine", "2024-01-05", 2, "date"]]);

// ----- Tables -----
const across = read(`
Cumulative Results    Date of Birth: 01/02/1975
                     01/10/2022    07/15/2022    01/20/2023    07/11/2023
Creatinine (mg/dL)     1.05          1.10          1.15          1.21
Potassium (mmol/L)     4.1           4.3                         4.6
UACR (mg/g)            88            120           139           151
`);
assert.deepEqual(pick(across, "creatinine").map((f) => [f.date, f.value]), [["2022-01-10", 1.05], ["2022-07-15", 1.1], ["2023-01-20", 1.15], ["2023-07-11", 1.21]]);
assert.deepEqual(pick(across, "potassium").map((f) => f.date), ["2022-01-10", "2022-07-15", "2023-07-11"], "an empty cell keeps the other values under their own dates");
assert.equal(pick(across, "uacr").length, 4);
const down = read(`
              Kreatinin (umol/L)   Kalium (mmol/L)   Calcium (mmol/L)
12.01.2022        98                 4,2               2,31
03.06.2022        104                4,5               2,28
`, { region: "eu" });
assert.deepEqual(pick(down, "creatinine").map((f) => [f.date, f.value]), [["2022-01-12", 1.1086], ["2022-06-03", 1.1765]]);
assert.deepEqual(pick(down, "calcium").map((f) => f.value), [9.2585, 9.1383]);

console.log("labText: all tests passed");
