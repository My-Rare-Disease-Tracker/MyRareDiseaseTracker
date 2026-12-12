// Run: node test/labNames.test.mjs
// A lab result is never offered as a medicine. The medicine reader (medImport.js) is run over a line for every lab the
// app charts, for every condition (the beta's list, which has them all), written the ways lab reports write them.
import assert from "node:assert/strict";

globalThis.__BETA__ = true; // the labs of conditions that are not released yet are checked too
const { METRICS_EXTRA } = await import("../src/conditions.js");
const { buildMedIndex, medsFromLines } = await import("../src/medImport.js");
const { namesLabOnly, findLabs, linesFromText, TEXT_METRICS } = await import("../src/labText.js");

// The labs on the app's own first list (App.jsx METRICS), then every condition's extra ones.
const BASE = [
  { id: "gb3", label: "Plasma Gb3 (GL-3)", short: "Gb3", unit: "µg/mL" },
  { id: "lysoGb3", label: "Lyso-Gb3 (lyso-GL-3)", short: "Lyso-Gb3", unit: "nmol/L" },
  { id: "creatinine", label: "Creatinine", short: "Creatinine", unit: "mg/dL" },
  { id: "uacr", label: "Albumin-to-creatinine ratio (UACR)", short: "UACR", unit: "mg/g" },
  { id: "upcr", label: "Protein-to-creatinine ratio (UPCR)", short: "UPCR", unit: "mg/g" },
  { id: "troponin", label: "Troponin (high-sensitivity)", short: "Troponin", unit: "ng/L" },
  { id: "vitD", label: "Vitamin D (25-hydroxy)", short: "Vitamin D", unit: "ng/mL" },
  { id: "b12", label: "Vitamin B12", short: "B12", unit: "pg/mL" },
  { id: "ldl", label: "LDL cholesterol", short: "LDL", unit: "mg/dL" },
];
// Things the app charts that are not lab tests (scores, scans, questions): no lab report line to mistake.
const NOT_LABS = new Set(["lvedd", "spleenMN", "liverMN", "fvcSupine", "sixMWT", "stairs10", "chairRise", "weight", "hunger", "t1", "lge", "sob", "abdPain",
  "anxiety", "qol", "mobility", "stiffness", "wheelchair", "infRxn", "infMin", "lvef", "fvc", "fev1", "hlL4000", "hlL8000", "hlR4000", "hlR8000", "sbp", "hr", "dbp", "heightCm"]);
const labs = [...BASE, ...METRICS_EXTRA].filter((m) => !m.kind || m.kind === "titer").filter((m) => !NOT_LABS.has(m.id));
assert.ok(labs.length >= 70, `every lab of every condition is checked (${labs.length})`);

const idx = buildMedIndex([{ id: "acei", examples: ["Lisinopril"] }, { id: "custom" }], ["acei", "custom"], []);
const meds = (line) => medsFromLines([line], idx, { skipLabLines: true }).map((m) => `${m.name} ${m.dose}`);
const fails = [];
const noMed = (line) => { const m = meds(line); if (m.length) fails.push(`"${line}" was offered as a medicine: ${m.join(", ")}`); };
const check = (ok, msg) => { if (!ok) fails.push(msg); };

// 1. Every lab, written with its own name and unit, the usual ways a report writes it.
const plain = (s) => s.replace(/\s*\([^)]*\)/g, "").trim();
labs.forEach((m) => {
  const unit = m.unit || "";
  const units = [unit, m.eu && m.eu.unit].filter((u) => u !== undefined && u !== null);
  [m.label, m.short, plain(m.label)].forEach((name) => units.forEach((u) => {
    [`${name} 7.4 ${u}`, `${name}: 7.4 ${u} (0.0 - 9.9)`, `${name}, Serum 7.4 ${u} H`, `Serum ${name} 7.4 ${u}`, `Plasma ${name} 7.4 ${u}`, `${name.toUpperCase()} 7.4 ${u} 3.0-9.0`].forEach(noMed);
  }));
});

// 2. A lab whose name is not also a medicine stays a lab even when its number reads like a dose (a text reader can
// see "µg/mL" as "ug/mL", lose the "/dL", or split the unit off).
const SHARED = new Set(["phos", "calcium", "potassium", "bicarb", "mg", "vitD", "b12", "carnitine", "copper", "alb", "glucose", "igg", "sodium",
  "uox", "pox", "wbcCystine", "uCitrate", "uCalcium", "uCystine"]);
const DOSE_LIKE = ["7.4 ug/mL", "7.4 mcg/mL", "5 mg", "12 units", "250 mL", "2 g", "40 mEq", "0.5 mcg", "5 %"];
labs.filter((m) => !SHARED.has(m.id)).forEach((m) => {
  [m.label, m.short, plain(m.label)].forEach((name) => {
    check(namesLabOnly(`${name} 7.4`), `"${name}" (${m.id}) is not known as a lab name`);
    DOSE_LIKE.forEach((d) => { noMed(`${name} ${d}`); noMed(`${name}, Plasma ${d}`); noMed(`Serum ${name} ${d}`); });
  });
});
// The shared names are labs when a word says so, and medicines when the line reads like one.
["Serum potassium 4.5 mEq", "Potassium, Serum 4.5", "Plasma oxalate 12 mcg", "Calcium, urine 250 mg", "Urine citrate 640 mg", "Total calcium 9.4 mg",
  "Ionized calcium 4.8 mg", "Copper level 95 mcg", "Free carnitine 32 mcg", "Vitamin D, 25-hydroxy 32 units", "Fasting glucose 92 mg", "Serum albumin 4 g",
  "Blood glucose 110 mg", "Cystine, WBC 0.4 units", "Serum sodium 140 mEq", "Serum magnesium 2.1 mg", "Serum phosphorus 3.5 mg", "Vitamin B12 level 460 mcg"].forEach(noMed);
[["Potassium chloride 20 mEq tablet daily", "Potassium Chloride 20 mEq"], ["Vitamin D 2000 units daily", "Vitamin D 2000 units"], ["Calcium carbonate 500 mg twice daily", "Calcium Carbonate 500 mg"],
  ["Magnesium oxide 400 mg", "Magnesium Oxide 400 mg"], ["Sodium bicarbonate 650 mg tablet", "Sodium Bicarbonate 650 mg"], ["Lisinopril 10 mg daily", "Lisinopril 10 mg"],
  ["Cyanocobalamin 1000 mcg injection monthly", "Cyanocobalamin 1000 mcg"], ["Levocarnitine 330 mg tablet", "Levocarnitine 330 mg"], ["Escitalopram oxalate 10 mg", "Escitalopram 10 mg"], ["Lisinopril 10 mg daily, check creatinine in 2 weeks", "Lisinopril 10 mg"],
  ["Potassium citrate 10 mEq", "Potassium Citrate 10 mEq"], ["Ferrous sulfate 325 mg", "Ferrous Sulfate 325 mg"]].forEach(([line, want]) => {
  check(meds(line).join() === want, `"${line}" should still be read as a medicine (got ${JSON.stringify(meds(line))})`);
});

// 3. Fabry's two markers, by every name and spelling, with a unit a text reader may have mangled: never medicines.
const FABRY = ["Lyso-GL3", "Lyso GL3", "LysoGL3", "Lyso-GL-3", "Lyso GL-3", "Lyso-Gb3", "LysoGb3", "Lyso-Gb-3", "LYSO-GL3", "Lyso-GI3", "Lyso-G13", "Globotriaosylsphingosine",
  "Globotriaosylsphingosine (Lyso-GL3)", "Lyso-globotriaosylceramide", "Lyso-ceramide trihexoside", "GL3", "GL-3", "Gb3", "Gb-3", "GB3", "Globotriaosylceramide",
  "Globotriaosylceramide (GL3)", "Ceramide trihexoside", "Plasma GL-3", "Plasma Lyso-GL3", "GL3, Plasma", "Lyso-GL3, Plasma", "Urine GL-3", "GL-3 result", "Lyso-GL3 result:"];
FABRY.forEach((name) => [...DOSE_LIKE, "7.4 ng/mL", "7.4 µg/mL", "7.4 pg/mL", "85 nmol/L", "7.4"].forEach((d) => noMed(`${name} ${d}`)));
// ... and they are read as lab results.
const lab = (text) => findLabs([{ page: 1, lines: linesFromText(text) }], { latest: "2026-12-11" });
const got = (text) => lab(text).found.map((f) => `${f.metric} ${f.date} ${f.value}`);
["Lyso-GL3", "Lyso GL3", "LysoGL3", "Lyso-GL-3", "Lyso-Gb3", "Lyso-GI3", "Globotriaosylsphingosine (Lyso-GL3)", "Plasma Lyso-GL3", "Lyso-GL3, Plasma", "Serum Lyso-Gb3", "Lyso-GL3 result:"].forEach((name) => {
  check(got(`Collected: 11/02/2026\n${name} 5.5 nmol/L`).join() === "lysoGb3 2026-11-02 5.5", `${name} should be read as Lyso-Gb3`);
});
["GL3", "GL-3", "Gb3", "GB3", "Globotriaosylceramide (GL3)", "Ceramide trihexoside", "Plasma GL-3", "GL3, Plasma", "Plasma Gb3"].forEach((name) => {
  for (const u of ["ug/mL", "µg/mL", "mcg/mL", "mg/L"]) check(got(`Collected: 11/02/2026\n${name} 7.4 ${u}`).join() === "gb3 2026-11-02 7.4", `${name} ${u} should be read as Gb3`);
});
// "µg/mL" seen as "pg/mL": taken as µg/mL and flagged for the patient to check.
let out = lab("Collected: 11/02/2026\nGL3, Plasma 7.4 pg/mL");
assert.equal(out.found.length, 1);
assert.ok(out.found[0].flags.includes("unit"));
// Lyso-GL3 in ng/mL is converted to the app's nmol/L; urine GL-3 is not the plasma chart's test.
assert.deepEqual(got("Collected: 11/02/2026\nLyso-GL3 5.2 ng/mL"), ["lysoGb3 2026-11-02 6.6158"]);
assert.deepEqual(got("Collected: 11/02/2026\nUrine GL-3 120 ug/mL"), []);
// No date in the picture: nothing is offered, and it is counted so the app can say why.
out = lab("Lyso-GL3 5.2 ng/mL\nGL3 7.4 ug/mL");
assert.equal(out.found.length, 0);
assert.equal(out.undated, 2);

// 4. Every test the reader knows is read with "Serum" or "Plasma" in front of its name, and by its short names.
const READ = {
  creatinine: ["Serum Creatinine 1.2 mg/dL", "Plasma creatinine 1.2 mg/dL", "Creatinine, Serum 1.2 mg/dL", "S-Creatinine 1.2 mg/dL", "Serum Cr 1.2 mg/dL", "S Cr 1.2", "SCr 1.2", "CREAT 1.2", "Creatinin 1.2 mg/dL", "Krea 1.2 mg/dL", "Blood creatinine 1.2 mg/dL"],
  potassium: ["Serum Potassium 4.5 mmol/L", "Plasma potassium 4.5", "Serum K 4.5", "K+ 4.5 mEq/L", "Plasma K+ 4.5", "S-K 4.5"],
  calcium: ["Serum Calcium 9.4 mg/dL", "Plasma calcium 9.4", "Serum Ca 9.4", "Ca++ 9.4 mg/dL"],
  mg: ["Serum Magnesium 2.1 mg/dL", "Serum Mg 2.1", "Plasma Mg++ 2.1 mg/dL"],
  phos: ["Serum Phosphorus 3.5 mg/dL", "Plasma phosphate 3.5", "Phosphorous 3.5 mg/dL", "PO4 3.5", "Inorganic phosphorus 3.5 mg/dL"],
  bicarb: ["Serum Bicarbonate 24 mmol/L", "Plasma CO2 24", "Total CO2 24 mEq/L", "HCO3 24", "Carbon dioxide, total 24"],
  pth: ["Serum PTH 45 pg/mL", "PTH, intact 45 pg/mL", "iPTH 45", "Intact PTH 45 pg/mL", "Parathyrin intact 45 pg/mL", "Plasma parathyroid hormone 45"],
  alp: ["Serum Alkaline Phosphatase 80 U/L", "Alk Phos 80", "ALP 80 U/L", "ALKP 80", "Alk Ptase 80 U/L"],
  ck: ["Serum CK 150 U/L", "Plasma creatine kinase 150", "CPK 150 U/L", "Creatinine kinase 150 U/L", "CK, total 150", "Total CK 150 U/L"],
  ldl: ["Serum LDL 100 mg/dL", "LDL-C 100", "LDL Cholesterol 100 mg/dL", "LDL Chol Calc 100", "Low density lipoprotein 100 mg/dL"],
  tg: ["Serum Triglycerides 150 mg/dL", "Plasma triglyceride 150", "TRIG 150", "Trigs 150 mg/dL"],
  urate: ["Serum Uric Acid 6.1 mg/dL", "Plasma urate 6.1", "URIC 6.1"],
  alt: ["Serum ALT 22 U/L", "ALT (SGPT) 22", "SGPT 22 U/L", "Alanine aminotransferase 22", "Alanine transaminase 22 U/L"],
  ast: ["Serum AST 22 U/L", "AST (SGOT) 22", "SGOT 22 U/L", "Aspartate aminotransferase 22", "Aspartate transaminase 22 U/L"],
  tsh: ["Serum TSH 2.1 mIU/L", "Plasma TSH 2.1", "Thyroid stimulating hormone 2.1 uIU/mL", "Thyrotropin 2.1"],
  freeT4: ["Serum Free T4 1.2 ng/dL", "FT4 1.2", "T4, Free 1.2 ng/dL", "Free T-4 1.2", "Free thyroxine 1.2 ng/dL", "T4 (free) 1.2"],
  hgb: ["Blood Hemoglobin 13.5 g/dL", "Hgb 13.5", "HGB 13.5 g/dL", "Hb 13.5", "Haemoglobin 13.5 g/dL"],
  plt: ["Platelets 250 K/uL", "PLT 250", "Platelet count 250 10*3/uL", "PLTS 250"],
  hba1c: ["Hemoglobin A1c 5.6 %", "HbA1c 5.6 %", "Hgb A1c 5.6", "A1C 5.6 %", "Glycated hemoglobin 5.6 %", "Glycohemoglobin 5.6", "Glycosylated Hgb 5.6 %"],
  vitD: ["Serum Vitamin D 32 ng/mL", "Vitamin D, 25-Hydroxy 32 ng/mL", "25-OH Vitamin D 32", "25(OH)D 32 ng/mL", "Vit D 25-OH 32", "25-Hydroxyvitamin D 32 ng/mL", "Calcidiol 32"],
  b12: ["Serum Vitamin B12 460 pg/mL", "Plasma B12 460", "Vit B12 460 pg/mL", "Cobalamin 460 pg/mL", "B-12 460"],
  troponin: ["Serum Troponin I 12 ng/L", "hs-TnT 12 ng/L", "High sensitivity troponin T 12", "Troponin T, 5th gen 12 ng/L", "TROP 12", "hsTnI 12 ng/L"],
  uacr: ["Albumin/Creatinine Ratio 45 mg/g", "Microalbumin/Creat Ratio 45", "UACR 45 mg/g", "ACR 45", "Alb/Creat 45 mg/g", "Microalb/Cr ratio 45", "Albumin-to-creatinine ratio 45 mg/g", "Urine albumin creatinine ratio 45"],
  upcr: ["Protein/Creatinine Ratio 300 mg/g", "Prot/Creat 300", "UPCR 300 mg/g", "Protein-to-creatinine ratio 300", "P/C ratio 300 mg/g", "Prot/Cr ratio 300", "Urine PCR 300 mg/g"],
  lysoGb1: ["Lyso-Gb1 45 ng/mL", "Lyso-GL1 45 ng/mL", "Plasma Lyso-GL-1 45 ng/mL", "Glucosylsphingosine 45 ng/mL", "LysoGb1 45", "Glucopsychosine 45 ng/mL"],
  chito: ["Chitotriosidase 450 nmol/h/mL", "Plasma chitotriosidase 450", "Chitotriosidase activity 450 nmol/h/mL", "CHIT1 450"],
  hex4: ["Urine Hex4 12 mmol/mol", "Glc4 12 mmol/mol creat", "Glucose tetrasaccharide 12", "Hexose tetrasaccharide 12 mmol/mol", "Hex-4 12"],
  ugag: ["Urine GAGs 12 mg/mmol", "Glycosaminoglycans 12 mg/mmol creat", "uGAG 12", "Mucopolysaccharides 12 mg/mmol", "Total GAG 12"],
  copper: ["Serum Copper 95 ug/dL", "Plasma copper 95", "Copper, Serum 95 mcg/dL", "Cu 95"],
  kappaFLC: ["Kappa free light chains 22 mg/L", "Free Kappa Lt Chains 22", "Kappa FLC 22 mg/L", "Serum kappa light chain, free 22"],
  lambdaFLC: ["Lambda free light chains 18 mg/L", "Lambda FLC 18", "Serum lambda light chain, free 18 mg/L"],
  flcRatio: ["Kappa/Lambda ratio 1.2", "K/L ratio 1.2", "Kappa/lambda free light chain ratio 1.2", "FLC ratio 1.2"],
  cysC: ["Serum Cystatin C 1.1 mg/L", "Cys C 1.1", "CysC 1.1 mg/L", "Cys-C 1.1"],
  bun: ["BUN 18 mg/dL", "Blood urea nitrogen 18", "Urea nitrogen 18 mg/dL", "Serum BUN 18"],
  alb: ["Serum Albumin 4.1 g/dL", "Plasma albumin 4.1", "ALB 4.1 g/dL"],
  glucose: ["Serum Glucose 92 mg/dL", "Plasma glucose 92", "Glucose, fasting 92 mg/dL", "GLU 92", "Blood sugar 92", "FBS 92 mg/dL"],
  bili: ["Serum Bilirubin 0.8 mg/dL", "Total bilirubin 0.8", "T Bili 0.8 mg/dL", "TBIL 0.8", "Bilirubin, total 0.8 mg/dL"],
  igg: ["Serum IgG 1100 mg/dL", "Immunoglobulin G 1100", "IgG, Serum 1100 mg/dL"],
  wbc: ["WBC 6.2 K/uL", "White blood cell count 6.2", "White count 6.2 10*3/uL", "Leukocytes 6.2"],
  sodium: ["Serum Sodium 140 mmol/L", "Plasma sodium 140", "Serum Na 140", "Na+ 140 mEq/L"],
  inr: ["INR 1.1", "PT/INR 1.1"],
  // The labs added after Eric asked for every charted lab to be read from photos (Dec 11, 2026).
  freeT3: ["Free T3 3.1 pg/mL", "Serum Free T3 3.1 pg/mL", "FT3 3.1", "T3, Free 3.1 pg/mL", "Free triiodothyronine 4.8 pmol/L", "Triiodothyronine, Free 310 pg/dL", "Free T-3 3.1 pg/mL"],
  ggt: ["GGT 35 U/L", "Serum GGT 35 U/L", "Gamma GT 35", "Gamma-glutamyl transferase 35 U/L", "GGTP 35 IU/L", "Gamma glutamyl transpeptidase 35 U/L"],
  trap: ["TRAP 5.2 U/L", "Tartrate-resistant acid phosphatase 5.2 U/L", "TRAP 5b 5.2 U/L", "TRACP-5b 5.2 U/L", "Plasma TRAP 5.2"],
  ace: ["ACE 45 U/L", "Angiotensin converting enzyme 45 U/L", "Angiotensin-converting enzyme, serum 45", "ACE, Serum 45 U/L", "Serum ACE 45 U/L", "ACE level 45"],
  ccl18: ["CCL18 850 ng/mL", "CCL18 (PARC) 850 ng/mL", "PARC 850", "Plasma CCL-18 850 ng/mL"],
  pt: ["Prothrombin time 12.1 seconds", "PT 12.1 sec", "Protime 12.1 sec", "PT: 12.1 seconds", "Prothrombin Time (PT) 12.1 sec"],
  ptt: ["PTT 31 seconds", "aPTT 31 sec", "Partial thromboplastin time 31 sec", "Activated partial thromboplastin time 31 seconds", "APTT 31"],
  c3: ["C3 110 mg/dL", "Complement C3 110 mg/dL", "C3 Complement 110", "Serum C3 110 mg/dL", "Complement component 3 1.1 g/L", "C3, Serum 110 mg/dL"],
  c4: ["C4 22 mg/dL", "Complement C4 22 mg/dL", "C4 Complement 22", "Serum C4 22 mg/dL", "Complement component 4 0.22 g/L"],
  igg4: ["IgG4 85 mg/dL", "Immunoglobulin G4 85 mg/dL", "IgG subclass 4 85 mg/dL", "Serum IgG4 0.85 g/L", "IgG-4 85"],
  ldh: ["LDH 210 U/L", "Lactate dehydrogenase 210 U/L", "Serum LDH 210", "Lactic dehydrogenase 210 IU/L", "LD, total 210 U/L", "LD 210 U/L"],
  hapto: ["Haptoglobin 95 mg/dL", "Serum haptoglobin 95", "Haptoglobin 0.95 g/L", "HAPTO 95 mg/dL"],
  tkv: ["Total kidney volume 1250 mL", "TKV 1250 mL", "TKV: 1250 cc", "Total kidney volume 1250 cm3"],
  uCystine: ["Urine cystine 420 mg/24h", "Cystine, urine 24 hr 420 mg/24 h", "Cystine, 24h urine 420 mg/day", "24 hour urine cystine 1750 umol/24h"],
  uCitrate: ["Urine citrate 640 mg/day", "Citrate, urine 24 hr 640 mg/24h", "Citrate, 24h urine 3.3 mmol/24h", "24 hour urine citrate 640 mg/d"],
  uCalcium: ["Urine calcium 250 mg/day", "Calcium, urine 24 hr 250 mg/24h", "Calcium, 24h urine 6.2 mmol/24h", "24 hour urine calcium 250 mg/d"],
  uvol: ["Urine volume 2500 mL/day", "24 hr urine volume 2.5 L/day", "Volume, 24h urine 2500 mL", "Total volume, urine 2500 mL/24h"],
  uOsm: ["Urine osmolality 650 mOsm/kg", "Osmolality, urine 650 mOsm/kg", "Urine Osm 650"],
  uPh: ["Urine pH 6.5", "pH, urine 6.5", "pH (urine) 6.5"],
  ssCaOx: ["SS CaOx 8.2", "Calcium oxalate supersaturation 8.2", "Supersaturation CaOx 8.2", "SS Calcium Oxalate 8.2"],
  uox: ["Urine oxalate 45 mg/day", "Oxalate, 24 hr urine 45 mg/24h", "Oxalate, urine 24h 45 mg/24h", "24 hour urine oxalate 0.5 mmol/24h", "Oxalic acid, urine 45 mg/d"],
  pox: ["Plasma oxalate 12 umol/L", "Oxalate, plasma 12 umol/L", "Serum oxalate 12 µmol/L"],
  wbcCystine: ["Cystine, WBC 0.4 nmol/mg", "WBC cystine 0.4 nmol half-cystine/mg protein", "Leukocyte cystine 0.4 nmol/mg", "White cell cystine 0.4 nmol/mg", "Cystine (leukocytes) 0.4 nmol/mg"],
  carnitine: ["Free carnitine 32 umol/L", "Carnitine, free 32 umol/L", "Carnitine free (C0) 32 nmol/mL"],
};
for (const [metric, lines] of Object.entries(READ)) {
  assert.ok(TEXT_METRICS.includes(metric), metric);
  lines.forEach((l) => {
    const f = lab(`Collected: 11/02/2026\n${l}`).found;
    check(f.length === 1 && f[0].metric === metric, `"${l}" should be read as ${metric} (got ${JSON.stringify(f.map((x) => `${x.metric} ${x.value}`))})`);
    noMed(l);
  });
}
// The specimen in front still tells urine from blood.
["Urine creatinine 120 mg/dL", "Creatinine, urine 120 mg/dL", "Urine potassium 40 mmol/L", "Urine calcium 12 mg/dL", "Creatinine clearance 85", "BUN/Creatinine ratio 15"].forEach((l) => {
  const f = lab(`Collected: 11/02/2026\n${l}`).found.filter((x) => ["creatinine", "potassium", "calcium"].includes(x.metric));
  check(!f.length, `"${l}" is not the blood test`);
  noMed(l);
});

// Look-alikes of the new tests are not taken, and physical therapy is not a clotting time.
["PT 3 times a week", "PT 12 visits", "PT/INR clinic", "ACE inhibitor 10 mg", "Total T3 110 ng/dL", "Reverse T3 15 ng/dL", "Serum osmolality 290 mOsm/kg", "pH 7.40", "Serum calcium 9.4 mg/dL",
  "Height-adjusted TKV 650 mL/m", "Potassium citrate 10 mEq", "Mean platelet volume 9.8 fL", "C3 glomerulopathy", "IgG4 antibody 1:40", "Citrate supersaturation 2"].forEach((l) => {
  const f = lab(`Collected: 11/02/2026\n${l}`).found.filter((x) => ["pt", "ptt", "ace", "freeT3", "uOsm", "uPh", "uCalcium", "tkv", "uCitrate", "uvol", "c3", "igg4"].includes(x.metric));
  check(!f.length, `"${l}" should not be read as ${f.map((x) => x.metric)}`);
});
// Values are converted to the unit the app saves in.
const val = (l) => lab(`Collected: 11/02/2026\n${l}`).found.map((x) => `${x.metric} ${x.value}`).join();
[["Free T3 4.8 pmol/L", "freeT3 3.125"], ["Free T3 310 pg/dL", "freeT3 3.1"], ["C3 1.1 g/L", "c3 110"], ["Haptoglobin 0.95 g/L", "hapto 95"], ["IgG4 0.85 g/L", "igg4 85"],
  ["Total kidney volume 1.25", "tkv 1250"], ["Urine volume 2.5", "uvol 2500"], ["24 hr urine volume 2.5 L/day", "uvol 2500"], ["Urine citrate 3.3 mmol/24h", "uCitrate 634.0058"], ["Urine calcium 6.2 mmol/24h", "uCalcium 248.497"],
  ["Urine cystine 1750 umol/24h", "uCystine 420.525"]].forEach(([l, want]) => check(val(l) === want, `"${l}" should give ${want} (got ${val(l)})`));
assert.deepEqual(fails, [], `${fails.length} problems:\n${fails.join("\n")}`);
console.log("labNames tests passed");
