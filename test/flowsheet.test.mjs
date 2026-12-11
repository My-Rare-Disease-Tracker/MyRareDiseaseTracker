// Run: node test/flowsheet.test.mjs
import assert from "node:assert/strict";
import { flowsheetGrid, parseCsv, readDate, readNumber, readFlowsheet, decodeText } from "../src/flowsheet.js";

// ----- writing -----
const rows = [{ key: "creatinine", name: "Creatinine", unit: "mg/dL" }, { key: "uacr", name: "UACR", unit: "mg/g" }, { key: "ldl", name: "LDL", unit: "mg/dL" }];
const g = flowsheetGrid(rows, [
  { row: "uacr", date: "2024-03-01", value: 150 },
  { row: "creatinine", date: "2024-01-05", value: 1.2 },
  { row: "creatinine", date: "2024-03-01", value: 1.3 },
  { row: "creatinine", date: "2024-03-01", value: 1.35 },
]);
assert.deepEqual(g.dates, ["2024-01-05", "2024-03-01", "2024-03-01"], "two results on one day get two columns");
assert.deepEqual(g.lines, [["Creatinine", "mg/dL", 1.2, 1.3, 1.35], ["UACR", "mg/g", "", 150, ""]], "tests with no result are left out");

// ----- pieces -----
assert.deepEqual(parseCsv('a,"b,1",c\r\n"x ""y""",2,\n').rows, [["a", "b,1", "c"], ['x "y"', "2", ""]]);
assert.equal(parseCsv("a;b;c\n1,2;3;4").delim, ";");
assert.equal(readDate("2024-03-05"), "2024-03-05");
assert.equal(readDate("3/5/2024"), "2024-03-05");
assert.equal(readDate("3/5/2024", true), "2024-05-03");
assert.equal(readDate("25/3/2024"), "2024-03-25");
assert.equal(readDate("05.03.2024"), "2024-03-05");
assert.equal(readDate("3/5/24"), "2024-03-05");
assert.equal(readDate("5-Mar-24"), "2024-03-05");
assert.equal(readDate("Mar 5, 2024"), "2024-03-05");
assert.equal(readDate("2024-03-05 00:00:00"), "2024-03-05");
assert.equal(readDate("2024-02-30"), "");
assert.equal(readDate("YYYY-MM-DD"), "");
assert.equal(readNumber("1.25"), 1.25);
assert.equal(readNumber("1,25"), 1.25);
assert.equal(readNumber("1,234"), 1234);
assert.equal(readNumber("1,234", true), 1.234);
assert.equal(readNumber("1.234,5"), 1234.5);
assert.equal(readNumber("-3"), -3);
assert.ok(Number.isNaN(readNumber("<0.5")));
assert.ok(Number.isNaN(readNumber("n/a")));

// ----- reading -----
const tests = [
  { id: "creatinine", names: ["Creatinine", "Kreatinin"], kind: "", units: [{ unit: "mg/dL", f: 1, a: 0 }, { unit: "µmol/L", f: 88.4, a: 0 }] },
  { id: "uacr", names: ["Albumin-to-creatinine ratio (UACR)", "UACR"], kind: "", units: [{ unit: "mg/g", f: 1 }] },
  { id: "abs", names: ["Antibodies"], kind: "titer" },
  { id: "hosp", names: ["In hospital"], kind: "yesno", yes: ["Yes", "Ja"], no: ["No", "Nein"] },
];
const opts = { tests, skip: ["eGFR (calculated by the app)"], other: ["Hemoglobin"], latest: "2026-12-11" };
const file = [
  "My Rare Disease Tracker results,,Exported 2026-12-11",
  "Test,Unit,2024-01-05,3/1/2024,2024-03-01,2030-01-01,YYYY-MM-DD",
  "Creatinine,mg/dL,1.2,1.3,1.35,9,7",
  "eGFR (calculated by the app),mL/min/1.73m²,70,65,62,,",
  "  albumin-to-creatinine ratio (uacr) ,mg/g,,150,<5,,",
  "Antibodies,titer,1/100,200,,,",
  "In hospital,Yes or No,yes,no,maybe,,",
  "Hemoglobin,g/dL,13,,,,",
  "Mystery test,,4,,,,",
  "",
  ",Treatment started,Lisinopril,2024-01-05,10 mg,",
].join("\r\n");
const r = readFlowsheet(file, opts);
assert.ok(r.ok);
assert.equal(r.dates, 4);
assert.deepEqual(r.found.filter((f) => f.metric === "creatinine").map((f) => [f.date, f.value]), [["2024-01-05", 1.2], ["2024-03-01", 1.3], ["2024-03-01", 1.35]]);
assert.deepEqual(r.found.filter((f) => f.metric === "uacr").map((f) => [f.date, f.value]), [["2024-03-01", 150]]);
assert.deepEqual(r.found.filter((f) => f.metric === "abs").map((f) => f.value), [100, 200]);
assert.deepEqual(r.found.filter((f) => f.metric === "hosp").map((f) => f.value), [1, 0]);
assert.equal(r.badCells, 2, "<5 and maybe");
assert.equal(r.future, 1);
assert.equal(r.badDates, 1);
assert.deepEqual(r.unknown, ["Mystery test"]);
assert.deepEqual(r.notCharted, ["Hemoglobin"]);
assert.ok(r.found.every((f) => !f.flags.length));

// Another unit in the Unit box is converted; an unknown unit is assumed and flagged; semicolons and decimal commas.
const eu = readFlowsheet("Test;Einheit;05.01.2024;13.02.2024\nKreatinin;µmol/L;106,1;88,4\nUACR;mg/mmol;17;", { ...opts, dayFirst: true });
assert.deepEqual(eu.found.map((f) => [f.metric, f.date, f.value, f.flags.join()]), [["creatinine", "2024-01-05", 1.2002, ""], ["creatinine", "2024-02-13", 1, ""], ["uacr", "2024-01-05", 17, "unit"]]);
// Day first is settled by the file itself when one date can only be read one way.
assert.equal(readFlowsheet("Test,Unit,3/4/2024,25/4/2024\nCreatinine,mg/dL,1,1.1", opts).found[0].date, "2024-04-03");
assert.equal(readFlowsheet("Test,Unit,3/4/2024\nCreatinine,mg/dL,1", opts).found[0].date, "2024-03-04");
// No Unit column at all.
assert.deepEqual(readFlowsheet("Test,2024-01-05\nCreatinine,1.2", opts).found.map((f) => f.value), [1.2]);
// The blank template as downloaded, and files that aren't a flowsheet.
assert.equal(readFlowsheet("Template\nTest,Unit,YYYY-MM-DD,YYYY-MM-DD\nCreatinine,mg/dL,,", opts).reason, "nodates");
assert.equal(readFlowsheet("Date,Type,Item,Value\n,Profile,Sex,F", opts).reason, "notflowsheet");
assert.equal(readFlowsheet("", opts).reason, "notflowsheet");

// Encodings a spreadsheet program may save in.
assert.equal(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, 0x61, 0xc2, 0xb5]).buffer), "aµ");
assert.equal(decodeText(new Uint8Array([0x61, 0xb5]).buffer), "aµ");
assert.equal(decodeText(new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0xb5, 0x00]).buffer), "aµ");

console.log("flowsheet tests passed");
