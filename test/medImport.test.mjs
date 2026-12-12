// Run: node test/medImport.test.mjs
import assert from "node:assert/strict";
import { buildMedIndex, findMed, medsFromLines, medFromLine, medsFromHealth, medsFromFhir, findExisting, freqFromText, strengthOf, drugKey, looksLikeLabLine } from "../src/medImport.js";

// A small stand-in for the app's medicine list.
const MEDS = [
  { id: "migalastat" }, { id: "acei", examples: ["Lisinopril", "Enalapril"] }, { id: "arb", examples: ["Losartan"] },
  { id: "ccb", examples: ["Amlodipine"] }, { id: "diuretic", examples: ["Furosemide", "Hydrochlorothiazide"] },
  { id: "furosemide" }, { id: "levothyroxine" }, { id: "steroid" }, { id: "statin" }, { id: "sglt2" }, { id: "custom" },
];
const KNOWN = [{ cls: "statin", generic: "Atorvastatin", names: ["atorvastatin", "lipitor"] }, { cls: "sglt2", generic: "Dapagliflozin", names: ["dapagliflozin", "farxiga"] }];
const offered = ["migalastat", "acei", "arb", "ccb", "diuretic", "furosemide", "statin", "sglt2", "custom"];
const idx = buildMedIndex(MEDS, offered, KNOWN);

// Names: brand and generic, and the condition's own list.
assert.equal(findMed("Zestril 10 mg tablet", idx).med, "acei");
assert.equal(findMed("Zestril 10 mg tablet", idx).customName, "Lisinopril (Zestril)");
assert.equal(findMed("GALAFOLD 123 MG capsule", idx).med, "migalastat");
assert.equal(findMed("Lasix 40 mg", idx).med, "furosemide", "the condition's own furosemide wins over the diuretic example");
assert.equal(findMed("Lipitor 20mg", idx).med, "statin");
assert.equal(findMed("levothyroxine 50 mcg", idx).med, "custom", "not offered by this condition: Other medicine");
assert.equal(findMed("levothyroxine 50 mcg", idx).customName, "Levothyroxine");
assert.equal(findMed("Omeprazole 20 mg", idx).med, "custom");
assert.equal(findMed("prednisone 5 mg", idx).med, "custom", "steroid not offered here");
assert.equal(findMed("Patient name: John", idx), null);

// Dose and how often.
assert.equal(strengthOf("lisinopril 10 MG tablet").text, "10 mg");
assert.equal(strengthOf("Vitamin D3 1,000 units").text, "1000 units");
assert.equal(strengthOf("Creatinine 1.2 mg/dL"), null);
assert.equal(freqFromText("Take 1 tablet by mouth twice daily"), "bid");
assert.equal(freqFromText("1 tab PO daily"), "qd");
assert.equal(freqFromText("every 8 hours"), "tid");
assert.equal(freqFromText("every 6 hours as needed for pain"), "prn");
assert.equal(freqFromText("once weekly"), "qw");
assert.equal(freqFromText("every 2 weeks"), "q2w");
assert.equal(freqFromText("at bedtime"), "qd");
assert.equal(freqFromText("10 mg"), "");

// A medication list as printed by a clinic.
const page = [
  "Current Medications",
  "Allergies: penicillin",
  "1. Lisinopril 10 mg tablet",
  "Take 1 tablet by mouth daily",
  "2. Galafold 123 mg capsule - take 1 capsule every other day",
  "• Tiopronin 100 mg tablet, take 2 tablets three times daily",
  "Atorvastatin 40 mg tablet nightly",
  "Creatinine 1.3 mg/dL",
  "Blood pressure 130/80",
  "Omeprazole",
  "Lisinopril 10 mg tablet",
];
const found = medsFromLines(page, idx);
assert.deepEqual(found.map((f) => [f.name, f.dose, f.freq, f.med]), [
  ["Lisinopril", "10 mg", "qd", "acei"],
  ["Migalastat (Galafold)", "123 mg", "qod", "migalastat"],
  ["Tiopronin", "200 mg", "tid", "custom"],
  ["Atorvastatin", "40 mg", "qd", "statin"],
  ["Omeprazole", "", "", "custom"],
]);
assert.equal(medFromLine("Date of birth 01/02/1970", idx), null);
assert.equal(medFromLine("Hemoglobin 13.2 g/dL", idx), null);

// Apple Health.
const health = medsFromHealth([
  { name: "Lisinopril 20 mg Oral Tablet" }, { name: "Amlodipine 5 mg", archived: true }, { name: "Mystery Drug 7 mg Tablet" },
], idx);
assert.deepEqual(health.map((h) => [h.name, h.dose, h.med]), [["Lisinopril", "20 mg", "acei"], ["Mystery Drug", "7 mg", "custom"]]);

// Health record: active medicines only, first order as the suggested start, later doses as dose changes.
const req = (id, name, date, status, value, unit, freq, period = 1) => ({ resourceType: "MedicationRequest", id, status, intent: "order", authoredOn: date,
  medicationReference: { display: name }, dosageInstruction: [{ text: "", doseAndRate: [{ doseQuantity: { value, unit } }], timing: { repeat: { frequency: freq, period, periodUnit: "d" } } }] });
const fhir = medsFromFhir([
  req("a", "lisinopril 10 MG tablet", "2020-03-01", "stopped", 1, "tablet", 1),
  req("b", "lisinopril 20 MG tablet", "2021-06-15", "stopped", 1, "tablet", 1),
  req("c", "lisinopril 20 MG tablet", "2022-06-15", "active", 1, "tablet", 1),
  req("d", "lisinopril 20 MG tablet", "2023-01-10", "active", 1, "tablet", 2),
  req("e", "amoxicillin 500 MG capsule", "2023-02-01", "completed", 1, "capsule", 3),
  { resourceType: "MedicationRequest", id: "f", status: "active", intent: "order", authoredOn: "2024-05-05", medicationReference: { reference: "Medication/m1" },
    dosageInstruction: [{ text: "Take 10 mg by mouth daily", timing: { code: { text: "Daily" } } }] },
  { resourceType: "MedicationRequest", id: "g", status: "entered-in-error", medicationCodeableConcept: { text: "Losartan 50 mg" } },
], [{ resourceType: "Medication", id: "m1", code: { text: "dapagliflozin 10 MG tablet" } }], idx);
assert.equal(fhir.length, 2);
assert.deepEqual([fhir[0].name, fhir[0].med, fhir[0].start, fhir[0].dose, fhir[0].freq], ["Lisinopril", "acei", "2020-03-01", "10 mg", "qd"]);
assert.deepEqual(fhir[0].doses, [{ date: "2021-06-15", dose: "20 mg", freq: "qd" }, { date: "2023-01-10", dose: "20 mg", freq: "bid" }]);
assert.deepEqual([fhir[1].name, fhir[1].med, fhir[1].dose, fhir[1].freq, fhir[1].start], ["Dapagliflozin", "sglt2", "10 mg", "qd", "2024-05-05"]);

// Already in the list: by medicine, by brand or generic name, by an unnamed class entry. Never by a near name.
const existing = [
  { id: "x1", med: "acei", customName: "Lisinopril", name: "ACE inhibitor: Lisinopril" },
  { id: "x2", med: "custom", customName: "Prilosec 20mg", name: "Prilosec 20mg" },
  { id: "x3", med: "migalastat", customName: "", name: "Migalastat (Galafold)" },
  { id: "x4", med: "custom", customName: "Potassium chloride", name: "Potassium chloride" },
  { id: "x5", med: "ccb", customName: "", name: "Calcium channel blocker" },
];
const classes = new Set(["acei", "arb", "ccb", "diuretic", "steroid", "statin", "sglt2"]);
const ex = (text) => { const m = medFromLine(text, idx) || { name: text, med: "custom", customName: text, generic: text }; return (findExisting(m, existing, idx, classes) || {}).id || null; };
assert.equal(ex("Zestril 20 mg"), "x1");
assert.equal(ex("Omeprazole 20 mg"), "x2");
assert.equal(ex("Galafold 123 mg"), "x3");
assert.equal(ex("Amlodipine 5 mg"), "x5", "a class entry with no drug name still counts");
assert.equal(ex("Enalapril 5 mg"), null, "another ACE inhibitor is a different medicine");
assert.equal(ex("Potassium citrate 10 mEq"), null);
assert.equal(ex("Losartan 50 mg"), null);
assert.equal(drugKey({ generic: "Lisinopril" }), "lisinopril");
// A lab report read for medicines too (Import data reads every PDF for both): test names are not medicines.
{
  const report = ["Vitamin B12                  460         pg/mL      232 - 1245", "Iron                         80          ug/dL      27 - 159",
    "Folate (Folic Acid), Serum   12.0        ng/mL", "Magnesium 2.0 mg/dL 1.6 - 2.3", "Hemoglobin A1c 5.6 %", "Aspirin 81 mg daily"];
  assert.equal(looksLikeLabLine(report[0]), true);
  assert.equal(looksLikeLabLine("Lisinopril 20 mg tablet - Take 1 tablet by mouth daily"), false);
  assert.equal(looksLikeLabLine("Vitamin D3 2000 units daily"), false);
  assert.equal(looksLikeLabLine("Potassium chloride 20 mEq daily"), false);
  assert.deepEqual(medsFromLines(report, idx, { skipLabLines: true }).map((m) => m.name), ["Aspirin"]);
  // A name that is also a lab test is a medicine only when the page says how much or how it is taken.
  const full = buildMedIndex([{ id: "magnesiumSupp" }, { id: "opioid" }, { id: "cni" }, { id: "allopurinol" }, { id: "insulin" }, { id: "custom" }],
    ["magnesiumSupp", "opioid", "cni", "allopurinol", "insulin", "custom"], []);
  const names = (lines) => medsFromLines(lines, full, { skipLabLines: true }).map((m) => `${m.name}${m.dose ? ` ${m.dose}` : ""}`);
  assert.deepEqual(names(["Sodium 140", "Potassium 4.1", "Chloride 102", "CO2 24", "Calcium 9.4", "Magnesium 2.1", "Phosphorus 3.4", "Magnesium", "Calcium Magnesium Phosphorus",
    "Magnesium 2.1 1.9 2.0", "Insulin 12.4", "Iron 85", "Zinc 78", "Vitamin B12 460", "Testosterone 412"]), []);
  // No word is added to a name: "Magnesium" stays "Magnesium", and each medicine keeps the name written on the page.
  // ("Mag-Ox 400 mg" is the same medicine as the line above it, so it is listed once.)
  assert.deepEqual(names(["Magnesium 400 mg daily", "Magnesium oxide 400 mg", "Mag-Ox 400 mg", "Tramadol 50 mg", "Cyclosporine 100 mg twice daily", "Prograf 1 mg",
    "Febuxostat 40 mg", "Insulin 10 units", "Lantus 20 units at bedtime", "Zinc 50 mg daily"]),
  ["Magnesium 400 mg", "Magnesium Oxide 400 mg", "Tramadol 50 mg", "Cyclosporine 100 mg", "Tacrolimus (Prograf) 1 mg",
    "Febuxostat 40 mg", "Insulin 10 units", "Lantus 20 units", "Zinc 50 mg"]);
}

console.log("medImport tests passed");
