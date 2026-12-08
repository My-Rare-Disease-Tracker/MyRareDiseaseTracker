// My Rare Disease Tracker: the conditions the app can track.
//
// Each profile tracks one condition. A condition decides which charts appear (and in what groups),
// which treatments are offered, what the quick log shows, the Learn tab (about, trials, research,
// support organizations), the family testing notes, the sample data and the page color.
//
// To add a condition: add any new lab tests to METRICS_EXTRA, any new medicines to MEDS_EXTRA, then add an
// entry to CONDITIONS. Values are always saved in U.S. units; `eu` says how to show them in Europe.
// Clinical content here is a draft for review by the clinical team.

// Conditions that are not released yet (released: false) are only in the beta: the test copy on the web and TestFlight
// builds made with BETA=1. In the app people download, BETA is false and everything inside "BETA ? [...] : []" is left
// out when the app is built, so nothing about an unreleased condition is in it. To release a condition, move its
// pieces out of the BETA lists and delete its "released: false" line.
export const BETA = typeof __BETA__ !== "undefined" && __BETA__;
// An SGLT2 inhibitor being taken adds "Urinary tract infection (UTI)" to the quick log, for every condition.
// Beta only for now: change this one line to "true" to turn it on in the released app.
export const SGLT2_ADDS_UTI = BETA;

// Page colors. Every condition has its own color; cystinosis uses its green ribbon and MPS its purple.
// Blue is the first setup page. Each color was checked for readable text in light and dark mode.
export const PALETTES = {
  // The app's own colors, from the My Rare Disease Tracker logo: a blue-to-teal ribbon on near-black.
  blue: { label: "Blue",
    light: { accent: "#1552C9", "accent-soft": "#E7EEFB", hero: "#03060C", "hero-text": "#A9D7EC", "hero-sub": "#86AFC6" },
    dark: { accent: "#46C8E6", "accent-soft": "#0E2A3A", hero: "#03060C", "hero-text": "#A9D7EC", "hero-sub": "#86AFC6" } },
  teal: { label: "Teal",
    light: { accent: "#0F6E78", "accent-soft": "#E7F0F2", hero: "#0B4F57", "hero-text": "#BBCED0", "hero-sub": "#A2BCBF" },
    dark: { accent: "#6FA8AE", "accent-soft": "#143A43", hero: "#083B41", "hero-text": "#BBCED0", "hero-sub": "#A2BCBF" } },
  green: { label: "Green",
    light: { accent: "#1E7A3C", "accent-soft": "#E8F2EC", hero: "#14532A", "hero-text": "#BDCFC3", "hero-sub": "#A6BEAE" },
    dark: { accent: "#74AD86", "accent-soft": "#183D31", hero: "#0F3E20", "hero-text": "#BDCFC3", "hero-sub": "#A6BEAE" } },
  olive: { label: "Olive",
    light: { accent: "#56660E", "accent-soft": "#EEF0E7", hero: "#3B470A", "hero-text": "#C8CBBA", "hero-sub": "#B5B9A2" },
    dark: { accent: "#9DA673", "accent-soft": "#293723", hero: "#2C3508", "hero-text": "#C8CBBA", "hero-sub": "#B5B9A2" } },
  amber: { label: "Amber",
    light: { accent: "#8F5A00", "accent-soft": "#F4EEE6", hero: "#5E3B00", "hero-text": "#D2C8B8", "hero-sub": "#C2B59E" },
    dark: { accent: "#BC9C66", "accent-soft": "#3A341F", hero: "#462C00", "hero-text": "#D2C8B8", "hero-sub": "#C2B59E" } },
  orange: { label: "Orange",
    light: { accent: "#B5410B", "accent-soft": "#F8ECE7", hero: "#7A2C08", "hero-text": "#DAC4BA", "hero-sub": "#CCAFA1" },
    dark: { accent: "#D49171", "accent-soft": "#462C22", hero: "#5C2106", "hero-text": "#DAC4BA", "hero-sub": "#CCAFA1" } },
  brown: { label: "Brown",
    light: { accent: "#7B4A2A", "accent-soft": "#F2EDEA", hero: "#52301A", "hero-text": "#CFC5BF", "hero-sub": "#BDB0A8" },
    dark: { accent: "#B59A88", "accent-soft": "#342F2B", hero: "#3E2414", "hero-text": "#CFC5BF", "hero-sub": "#BDB0A8" } },
  red: { label: "Red",
    light: { accent: "#B42318", "accent-soft": "#F8E9E8", hero: "#7A1A12", "hero-text": "#DABFBD", "hero-sub": "#CCA8A5" },
    dark: { accent: "#D88D87", "accent-soft": "#452326", hero: "#5C140E", "hero-text": "#DABFBD", "hero-sub": "#CCA8A5" } },
  magenta: { label: "Magenta",
    light: { accent: "#A3195B", "accent-soft": "#F6E8EF", hero: "#6E0F3D", "hero-text": "#D6BCC9", "hero-sub": "#C8A4B5" },
    dark: { accent: "#D18CAD", "accent-soft": "#40203A", hero: "#520B2E", "hero-text": "#D6BCC9", "hero-sub": "#C8A4B5" } },
  purple: { label: "Purple",
    light: { accent: "#6B3FA0", "accent-soft": "#F0ECF6", hero: "#4A2470", "hero-text": "#CCC2D7", "hero-sub": "#BAACC9" },
    dark: { accent: "#AF97CC", "accent-soft": "#302B4F", hero: "#381B54", "hero-text": "#CCC2D7", "hero-sub": "#BAACC9" } },
  indigo: { label: "Indigo",
    light: { accent: "#3949AB", "accent-soft": "#EBEDF7", hero: "#26317A", "hero-text": "#C2C5DA", "hero-sub": "#ADB1CC" },
    dark: { accent: "#949DD2", "accent-soft": "#202E52", hero: "#1C255C", "hero-text": "#C2C5DA", "hero-sub": "#ADB1CC" } },
  ocean: { label: "Ocean blue",
    light: { accent: "#036A9E", "accent-soft": "#E6F0F5", hero: "#0B4A6B", "hero-text": "#BBCCD6", "hero-sub": "#A2BAC7" },
    dark: { accent: "#6DA9C7", "accent-soft": "#10384E", hero: "#083850", "hero-text": "#BBCCD6", "hero-sub": "#A2BAC7" } },
  slate: { label: "Slate",
    light: { accent: "#4A5568", "accent-soft": "#EDEEF0", hero: "#2F3746", "hero-text": "#C5C7CB", "hero-sub": "#B0B3B9" },
    dark: { accent: "#9AA0AA", "accent-soft": "#26323E", hero: "#232935", "hero-text": "#C5C7CB", "hero-sub": "#B0B3B9" } },
};

// Premedications taken before an enzyme infusion. Each is a box to tick when an infusion reaction is logged, and a
// medicine in Treatments (group "premeds") that is marked on the infusion reaction graph. The ids are shared.
export const PREMEDS = [
  { id: "apap", name: "Acetaminophen (Tylenol)", short: "Tylenol", color: "#1D5FA8" },
  { id: "benadryl", name: "Diphenhydramine (Benadryl)", short: "Benadryl", color: "#B0457A" },
  { id: "pepcid", name: "Famotidine (Pepcid)", short: "Pepcid", color: "#1F7A5A" },
  { id: "claritin", name: "Loratadine (Claritin)", short: "Claritin", color: "#9A6200" },
  { id: "allegra", name: "Fexofenadine (Allegra)", short: "Allegra", color: "#6B4FA0" },
  { id: "cromolyn", name: "Cromolyn", short: "Cromolyn", color: "#0F6E78" },
  { id: "solumedrol", name: "Methylprednisolone (Solu-Medrol)", short: "Solu-Medrol", color: "#B5651D" },
];
const PREMED_IDS = PREMEDS.map((x) => x.id);
// Vitamin D supplements, for every condition with a vitamin D graph.
const VITAMIN_D_MEDS = ["vitD3", "vitD2", "calcifediol", "calciumVitD"];
// How many hours a day in a wheelchair, in the quick log: one tap from 0 to 24. One value a day, so a new tap
// replaces what was logged earlier that day.
const WHEELCHAIR_SCORE = { id: "wheelchair", name: "wheelchair use", prompt: "How much did you use a wheelchair today, from 0 to 24 hours?",
  rgb: "107,79,160", min: 0, max: 24, hours: true, daily: true };

// Lab tests and measurements added for the new conditions. Fabry's own tests are defined in App.jsx.
// dp: decimals shown in U.S. units. eu: { unit, f (multiply), a (add, optional), dp, ref }.
export const METRICS_EXTRA = [
  { id: "wbcCystine", label: "White cell cystine", short: "WBC cystine", unit: "nmol ½-cystine/mg protein", dp: 2, ref: { value: 1, label: "1.0 (mixed white cell assay)" } },
  { id: "phos", label: "Phosphate (phosphorus)", short: "Phosphate", unit: "mg/dL", dp: 1, eu: { unit: "mmol/L", f: 0.3229, dp: 2 } },
  { id: "alp", label: "Alkaline phosphatase", short: "ALP", unit: "U/L", dp: 0 },
  { id: "pth", label: "Parathyroid hormone (PTH)", short: "PTH", unit: "pg/mL", dp: 0, eu: { unit: "pmol/L", f: 0.106, dp: 1 } },
  { id: "calcium", label: "Calcium", short: "Calcium", unit: "mg/dL", dp: 1, eu: { unit: "mmol/L", f: 0.2495, dp: 2 } },
  { id: "potassium", label: "Potassium", short: "Potassium", unit: "mmol/L", dp: 1 },
  { id: "bicarb", label: "Bicarbonate (CO2)", short: "Bicarbonate", unit: "mmol/L", dp: 0 },
  { id: "mg", label: "Magnesium", short: "Magnesium", unit: "mg/dL", dp: 1, eu: { unit: "mmol/L", f: 0.4114, dp: 2 } },
  { id: "urate", label: "Uric acid", short: "Uric acid", unit: "mg/dL", dp: 1, eu: { unit: "µmol/L", f: 59.48, dp: 0 } },
  { id: "hba1c", label: "Hemoglobin A1c", short: "A1c", unit: "%", dp: 1, ref: { value: 7, label: "7%" },
    eu: { unit: "mmol/mol", f: 10.929, a: -23.497, dp: 0, ref: { value: 53, label: "53 mmol/mol" } } },
  { id: "tg", label: "Triglycerides", short: "Triglycerides", unit: "mg/dL", dp: 0, eu: { unit: "mmol/L", f: 0.01129, dp: 1 } },
  { id: "alt", label: "ALT (liver enzyme)", short: "ALT", unit: "U/L", dp: 0 },
  { id: "ast", label: "AST (liver and muscle enzyme)", short: "AST", unit: "U/L", dp: 0 },
  { id: "tsh", label: "TSH (thyroid)", short: "TSH", unit: "mIU/L", dp: 2 },
  { id: "freeT4", label: "Free T4 (thyroid)", short: "Free T4", unit: "ng/dL", dp: 2, eu: { unit: "pmol/L", f: 12.87, dp: 1 } },
  { id: "freeT3", label: "Free T3 (thyroid)", short: "Free T3", unit: "pg/mL", dp: 1, eu: { unit: "pmol/L", f: 1.536, dp: 1 } },
  { id: "ggt", label: "GGT (liver enzyme)", short: "GGT", unit: "U/L", dp: 0 },
  { id: "lvedd", label: "LV end-diastolic diameter (LVEDD)", short: "LVEDD", unit: "mm", dp: 0 },
  { id: "carnitine", label: "Carnitine (free)", short: "Carnitine", unit: "µmol/L", dp: 0 },
  { id: "copper", label: "Copper", short: "Copper", unit: "µg/dL", dp: 0, eu: { unit: "µmol/L", f: 0.1574, dp: 1 } },
  { id: "hgb", label: "Hemoglobin", short: "Hemoglobin", unit: "g/dL", dp: 1, eu: { unit: "g/L", f: 10, dp: 0 } },
  { id: "plt", label: "Platelets", short: "Platelets", unit: "×10³/µL", dp: 0, ref: { value: 150, label: "150" }, eu: { unit: "×10⁹/L", f: 1, dp: 0, ref: { value: 150, label: "150" } } },
  { id: "ck", label: "Creatine kinase (CK)", short: "CK", unit: "U/L", dp: 0 },
  { id: "uox", label: "Urine oxalate (24-hour)", short: "Urine oxalate", unit: "mg/24 h", dp: 0, ref: { value: 45, label: "45 mg/day" },
    eu: { unit: "mmol/24 h", f: 0.0111, dp: 2, ref: { value: 0.5, label: "0.5 mmol/day" } } },
  { id: "pox", label: "Plasma oxalate", short: "Plasma oxalate", unit: "µmol/L", dp: 1 },
  { id: "chito", label: "Chitotriosidase", short: "Chitotriosidase", unit: "nmol/h/mL", dp: 0 },
  { id: "lysoGb1", label: "Lyso-Gb1 (glucosylsphingosine)", short: "Lyso-Gb1", unit: "ng/mL", dp: 1 },
  { id: "hex4", label: "Urine Hex4 (glucose tetrasaccharide)", short: "Hex4", unit: "mmol/mol creatinine", dp: 1 },
  { id: "ugag", label: "Urine glycosaminoglycans (GAGs)", short: "Urine GAGs", unit: "mg/mmol creatinine", dp: 1 },
  { id: "trap", label: "TRAP (tartrate-resistant acid phosphatase)", short: "TRAP", unit: "U/L", dp: 1 },
  { id: "ace", label: "ACE (angiotensin-converting enzyme)", short: "ACE", unit: "U/L", dp: 0 },
  { id: "ccl18", label: "CCL18 (PARC)", short: "CCL18", unit: "ng/mL", dp: 0 },
  // Serum free light chains, checked in Gaucher disease to watch for a monoclonal gammopathy. Saved in mg/L, the
  // unit most labs report; mg/dL can be typed too. No reference lines: normal ranges differ by lab method and
  // shift with kidney function, so the lab report's own range is the one to use.
  { id: "kappaFLC", label: "Kappa free light chains", short: "Kappa FLC", unit: "mg/L", dp: 1 },
  { id: "lambdaFLC", label: "Lambda free light chains", short: "Lambda FLC", unit: "mg/L", dp: 1 },
  { id: "flcRatio", label: "Kappa/lambda free light chain ratio", short: "Kappa/lambda ratio", unit: "", dp: 2 },
  // DEXA scores can be below zero. Adults past menopause or over 50 usually use the T-score; children and younger adults the Z-score.
  { id: "dexaT", label: "Bone density (DEXA), lowest T-score", short: "DEXA T-score", unit: "", dp: 1, min: -8, ref: { value: -2.5, label: "−2.5 (osteoporosis)" } },
  { id: "dexaZ", label: "Bone density (DEXA), lowest Z-score", short: "DEXA Z-score", unit: "", dp: 1, min: -8, ref: { value: -2, label: "−2.0 (low for age)" } },
  { id: "pt", label: "Prothrombin time (PT)", short: "PT", unit: "seconds", dp: 1 },
  { id: "ptt", label: "Partial thromboplastin time (PTT)", short: "PTT", unit: "seconds", dp: 1 },
  { id: "inr", label: "INR", short: "INR", unit: "", dp: 2 },
  { id: "spleenMN", label: "Spleen volume (times normal)", short: "Spleen", unit: "× normal", dp: 1 },
  { id: "liverMN", label: "Liver volume (times normal)", short: "Liver", unit: "× normal", dp: 2 },
  { id: "fvc", label: "Breathing capacity, sitting (FVC)", short: "FVC", unit: "% predicted", dp: 0 },
  { id: "fvcSupine", label: "Breathing capacity, lying down (FVC)", short: "FVC lying", unit: "% predicted", dp: 0 },
  { id: "sixMWT", label: "6-minute walk distance", short: "6-min walk", unit: "m", dp: 0 },
  { id: "stairs10", label: "Time to climb 10 stairs", short: "10-stair climb", unit: "seconds", dp: 1 },
  { id: "chairRise", label: "Difficulty rising from a chair (0–10)", short: "Rising from a chair", unit: "/10", dp: 1 },
  { id: "lvef", label: "Heart pumping strength (ejection fraction)", short: "LVEF", unit: "%", dp: 0, ref: { value: 50, label: "50%" } },
  { id: "weight", label: "Weight", short: "Weight", unit: "lb", dp: 1, eu: { unit: "kg", f: 0.45359237, dp: 1 } },
  { id: "hunger", label: "Hunger (0–10)", short: "Hunger", unit: "/10", dp: 1 },
  { id: "t1", label: "Cardiac MRI T1 mapping (native T1)", short: "T1", unit: "ms", dp: 0 },
  // Yes/no results are saved as 1 (yes) or 0 (no).
  { id: "lge", label: "Late gadolinium enhancement (cardiac MRI)", short: "LGE", unit: "", dp: 0, kind: "yesno", noun: "scan", seen: "Seen on" },
  // Titers are saved as the number after "1/" (1/100 is saved as 100) and charted on a log scale.
  { id: "ada", label: "Anti-drug antibody (ADA) titer", short: "ADA titer", unit: "", dp: 0, kind: "titer" },
  { id: "rhgaa", label: "Anti-rhGAA antibody titer", short: "Anti-rhGAA titer", unit: "", dp: 0, kind: "titer" },
  { id: "fev1", label: "FEV1 (air breathed out in 1 second)", short: "FEV1", unit: "% predicted", dp: 0 },
  { id: "sob", label: "Shortness of breath (1–10)", short: "Shortness of breath", unit: "/10", dp: 1 },
  { id: "abdPain", label: "Abdominal pain (1–10)", short: "Abdominal pain", unit: "/10", dp: 1 },
  { id: "anxiety", label: "Anxiety (1–10)", short: "Anxiety", unit: "/10", dp: 1,
    note: "Your anxiety ratings stay on this phone and are never sent to us or anyone else. They're left out of any copy you share with family. If your anxiety is severe or doesn't get better, please talk with your doctor or a mental health professional. If you are in crisis, call your local emergency number. In the U.S., you can call or text 988." },
  { id: "uvol", label: "Urine volume (24-hour)", short: "Urine volume", unit: "mL/day", dp: 0 },
  { id: "uCitrate", label: "Urine citrate (24-hour)", short: "Urine citrate", unit: "mg/day", dp: 0, eu: { unit: "mmol/day", f: 0.005205, dp: 2 } },
  { id: "uCalcium", label: "Urine calcium (24-hour)", short: "Urine calcium", unit: "mg/day", dp: 0, eu: { unit: "mmol/day", f: 0.02495, dp: 2 } },
  { id: "ssCaOx", label: "Calcium oxalate supersaturation (SS CaOx)", short: "SS CaOx", unit: "", dp: 2 },
  { id: "qol", label: "Quality of life (0–10)", short: "Quality of life", unit: "/10", dp: 1 },
  { id: "mobility", label: "Mobility limitations (0–10)", short: "Mobility limitations", unit: "/10", dp: 1 },
  { id: "stiffness", label: "Joint stiffness (0–10)", short: "Joint stiffness", unit: "/10", dp: 1 },
  // Hours spent in a wheelchair in one day, from 0 to 24. Logged with one tap in the quick log.
  { id: "wheelchair", label: "Wheelchair use", short: "Wheelchair use", unit: "hours a day", dp: 0, max: 24 },
  // A vaccination: which vaccine, and free-text notes (for example the brand, or where it was given).
  { id: "vaccine", label: "Vaccination", short: "Vaccination", unit: "", dp: 0, kind: "choice",
    options: [
      { value: "flu", label: "Flu (influenza)" },
      { value: "pneumo", label: "Pneumococcal (pneumonia)" },
      { value: "covid", label: "COVID-19" },
      { value: "rsv", label: "RSV" },
      { value: "pertussis", label: "Pertussis (whooping cough, Tdap)" },
      ...(BETA ? [{ value: "menACWY", label: "Meningococcal ACWY (MenACWY)" }, { value: "menB", label: "Meningococcal B (MenB)" }] : []),
    ] },
  { id: "vaccineNotes", label: "Vaccination notes", short: "Vaccination notes", unit: "", dp: 0, kind: "text",
    placeholder: "For example: the brand, which dose it was, or where you got it" },
  // Kidney stone procedures: which one, which side, and free-text notes (for example, stone-free or stone analysis).
  { id: "stoneProc", label: "Kidney stone procedure", short: "Stone procedure", unit: "", dp: 0, kind: "choice",
    options: [
      { value: "pcnl", label: "PCNL (percutaneous nephrolithotomy)" },
      { value: "urs", label: "Ureteroscopy with laser (URS)" },
      { value: "swl", label: "Shock wave lithotripsy (SWL, ESWL)" },
      { value: "stent", label: "Ureteral stent placed or removed" },
      { value: "nephrostomy", label: "Nephrostomy tube" },
      { value: "surgery", label: "Open or laparoscopic surgery" },
      { value: "other", label: "Other procedure" },
    ] },
  { id: "stoneSide", label: "Which kidney", short: "Side", unit: "", dp: 0, kind: "choice",
    options: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }, { value: "both", label: "Both sides" }] },
  { id: "stoneNotes", label: "Procedure notes", short: "Procedure notes", unit: "", dp: 0, kind: "text" },
  // An eye doctor (ophthalmology) visit: whether it happened, and the recommendations written down as free text.
  { id: "eyeVisit", label: "Eye visit", short: "Eye appointment", unit: "", dp: 0, kind: "yesno", noun: "visit", seen: "Yes on" },
  { id: "eyeNotes", label: "Recommendations from the eye visit", short: "Eye visit notes", unit: "", dp: 0, kind: "text" },
  { id: "nab", label: "Neutralizing antibodies", short: "Neutralizing antibodies", unit: "", dp: 0, kind: "yesno", noun: "test", seen: "Positive on" },
  // A reaction to an enzyme infusion: how bad it was (1 to 10), the premedications taken before the infusion (saved as
  // their ids joined with commas, like "apap,benadryl"), and how long the infusion ran, in minutes.
  { id: "infRxn", label: "Infusion-related reaction (1–10)", short: "Infusion reaction", unit: "/10", dp: 0 },
  { id: "infPremeds", label: "Premedications before the infusion", short: "Premedications", unit: "", dp: 0, kind: "multi",
    options: PREMEDS.map((x) => ({ value: x.id, label: x.name })) },
  { id: "infMin", label: "Infusion time", short: "Infusion time", unit: "min", dp: 0 },
  // High-frequency hearing (pure-tone audiogram) thresholds in dB HL, for each ear.
  ...["L", "R"].flatMap((ear) => [4000, 8000].map((hz) => ({
    id: `hl${ear}${hz}`, label: `${ear === "L" ? "Left" : "Right"} ear, ${hz} Hz`, short: `${ear === "L" ? "Left" : "Right"} ${hz} Hz`,
    unit: "dB HL", dp: 0, hearing: { ear, hz },
  }))),
  // Normal range marked with two lines: 90 to 130 mmHg for the top number, 60 to 100 beats a minute at rest.
  { id: "sbp", label: "Blood pressure, top number (systolic)", short: "Systolic BP", unit: "mmHg", dp: 0, ref: [{ value: 130, label: "130" }, { value: 90, label: "90" }] },
  { id: "hr", label: "Heart rate (pulse)", short: "Heart rate", unit: "beats/min", dp: 0, ref: [{ value: 100, label: "100" }, { value: 60, label: "60" }] },
  { id: "dbp", label: "Blood pressure, bottom number (diastolic)", short: "Diastolic BP", unit: "mmHg", dp: 0, ref: { value: 80, label: "80" } },
  // IgA nephropathy (not released).
  ...(BETA ? [
    { id: "cysC", label: "Cystatin C", short: "Cystatin C", unit: "mg/L", dp: 2 },
    { id: "bun", label: "Blood urea nitrogen (BUN)", short: "BUN", unit: "mg/dL", dp: 0, eu: { unit: "mmol/L", f: 0.357, dp: 1 } },
    { id: "urbc", label: "Urine red blood cells", short: "Urine RBC", unit: "/hpf", dp: 0 },
    { id: "ublood", label: "Urine dipstick blood (0 to 3+)", short: "Dipstick blood", unit: "", dp: 0, max: 3 },
    { id: "alb", label: "Albumin (blood)", short: "Albumin", unit: "g/dL", dp: 1, eu: { unit: "g/L", f: 10, dp: 0 } },
    { id: "glucose", label: "Glucose (blood sugar)", short: "Glucose", unit: "mg/dL", dp: 0, eu: { unit: "mmol/L", f: 0.0555, dp: 1 } },
    { id: "bili", label: "Bilirubin (total)", short: "Bilirubin", unit: "mg/dL", dp: 1, eu: { unit: "µmol/L", f: 17.1, dp: 0 } },
    { id: "igg", label: "Immunoglobulin G (IgG)", short: "IgG", unit: "mg/dL", dp: 0, eu: { unit: "g/L", f: 0.01, dp: 2 } },
    { id: "wbc", label: "White blood cells (WBC)", short: "WBC", unit: "×10³/µL", dp: 1, eu: { unit: "×10⁹/L", f: 1, dp: 1 } },
    { id: "sodium", label: "Sodium", short: "Sodium", unit: "mmol/L", dp: 0 },
    // Whether a vaccination was a live vaccine: asked while someone takes a medicine with liveVaccine set.
    { id: "vaccineLive", label: "Was it a live vaccine?", short: "Live vaccine", unit: "", dp: 0, kind: "yesno", noun: "vaccination", seen: "Yes on" },
  ] : []),
];

// Events logged with one tap from the quick log (like Fabry's stomach episodes).
export const EVENT_TYPES = [
  { id: "diarrhea", label: "Diarrhea", color: "#B5651D" },
  { id: "constipation", label: "Constipation", color: "#4A6FA5" },
  { id: "stone", label: "Kidney stone", color: "#8A4B3C" },
  { id: "er", label: "ER visit", full: "Emergency room visit", color: "#B3261E" },
  { id: "seizure", label: "Seizure", full: "Seizure", color: "#6B3FA0" },
  { id: "hosp", label: "Hospitalization", full: "Hospitalization", color: "#1D5FA8" },
  { id: "dental", label: "Dental abscess", color: "#9A6200" },
  { id: "fracture", label: "Fracture", color: "#6B4FA0" },
  { id: "boneCrisis", label: "Bone crisis", color: "#B3261E" },
  { id: "fall", label: "Fall", color: "#9A6200" },
  { id: "hypo", label: "Low blood sugar", color: "#1D5FA8" },
  { id: "gout", label: "Gout flare", color: "#8A2D5C" },
  { id: "edemaMild", label: "Mild", full: "Mild swelling", color: "#3A78AE" },
  { id: "edemaModerate", label: "Moderate", full: "Moderate swelling", color: "#24578A" },
  { id: "edemaSevere", label: "Severe", full: "Severe swelling", color: "#13325A" },
  { id: "palpitations", label: "Palpitations", full: "Palpitations", color: "#A4243B" },
  { id: "migraine", label: "Migraine", full: "Migraine", color: "#6B3FA0" },
  { id: "headacheYes", label: "Yes", full: "Morning headache", color: "#8A2D5C" },
  { id: "headacheNo", label: "No", full: "No morning headache", color: "#4A6FA5" },
  { id: "photoYes", label: "Yes", full: "Light sensitivity (photophobia)", color: "#B26A00" },
  { id: "photoNo", label: "No", full: "No light sensitivity", color: "#4A6FA5" },
  { id: "toothPain", label: "Tooth pain", full: "Tooth pain", color: "#8A2D5C" },
  { id: "gumBleed", label: "Bleeding gums", full: "Bleeding gums", color: "#B3261E" },
  // IgA nephropathy and medicine-linked items (not released).
  ...(BETA ? [
    { id: "hematuria", label: "Visible blood in urine", full: "Visible blood in urine", color: "#B3261E" },
    { id: "hematuriaInf", label: "After an infection", full: "Visible blood in urine after a cold, sore throat or infection", color: "#6B3FA0" },
    { id: "foamy", label: "Foamy urine", full: "Foamy urine", color: "#9A6200" },
    { id: "swelling", label: "Swelling", full: "Swelling (legs or face)", color: "#24578A" },
    { id: "flankPain", label: "Flank or back pain", full: "Flank or back pain", color: "#8A4B3C" },
    { id: "headache", label: "Headache", full: "Headache", color: "#6B3FA0" },
    { id: "dizzy", label: "Dizzy or lightheaded", full: "Dizzy or lightheaded", color: "#0F6E78" },
    { id: "infection", label: "Infection", full: "Infection without fever", color: "#1D5FA8" },
    { id: "infectionFever", label: "With fever", full: "Infection with fever", color: "#B3261E" },
    { id: "uti", label: "UTI", full: "Urinary tract infection (UTI)", color: "#8A2D5C" },
    { id: "infusionGiven", label: "Infusion given", full: "Infusion given", color: "#1D5FA8" },
    { id: "injectionGiven", label: "Injection given", full: "Injection given", color: "#1F7A5A" },
  ] : []),
];
// One-tap quick log items a medicine adds while it is being taken, for any condition (see SGLT2_ADDS_UTI).
export const MED_EVENT_GROUPS = SGLT2_ADDS_UTI ? [
  { id: "uti", title: "Urinary tract infection (UTI)", chartTitle: "Urinary tract infections", types: ["uti"], whenMeds: ["sglt2"] },
] : [];

// Medicine groups added for the new conditions. `charts` are the graphs a medicine in the group is marked on.
// `specific` groups are the condition's own therapies (never reclassified by name).
export const MED_GROUPS_EXTRA = [
  // Blood pressure medicines, offered for every condition (see BP_MEDS). ACE inhibitors and ARBs (in App.jsx) are in
  // this group too, and are also marked on the kidney graphs.
  { id: "bp", label: "Blood pressure medicines", charts: ["sbp", "dbp"] },
  { id: "giMeds", label: "Stomach and bowel", charts: ["events"] },
  { id: "edemaMeds", label: "Swelling and edema", charts: ["edema"] },
  { id: "cyst", label: "Cystinosis therapies", specific: true, charts: ["wbcCystine", "egfr", "heightCm", "weight"] },
  { id: "cystEye", label: "Eye drops", specific: true, charts: ["photophobia"] },
  { id: "fanconi", label: "Salts and minerals", charts: ["potassium", "bicarb", "phos"] },
  { id: "growth", label: "Growth", charts: ["heightCm"] },
  { id: "thyroid", label: "Thyroid", charts: ["tsh", "freeT4", "freeT3"] },
  { id: "carnitineSupp", label: "Carnitine", charts: ["carnitine"] },
  { id: "copperSupp", label: "Copper", charts: ["copper"] },
  { id: "xlh", label: "XLH therapies", specific: true, charts: ["phos", "alp", "pth", "heightCm", "symptoms", "events"] },
  { id: "minerals", label: "Phosphate and vitamin D", charts: ["phos", "pth", "calcium", "alp"] },
  { id: "parathyroid", label: "Parathyroid", charts: ["pth", "calcium"] },
  { id: "alport", label: "Alport therapies", specific: true, charts: ["egfr", "uacr", "upcr"] },
  { id: "bbs", label: "BBS therapies", specific: true, charts: ["weight", "hunger"] },
  { id: "diabetes", label: "Blood sugar and weight", charts: ["hba1c", "weight", "bmi", "events"] },
  { id: "hnf1b", label: "HNF1B therapies", specific: true, charts: ["egfr", "hba1c", "mg"] },
  { id: "magnesium", label: "Magnesium", charts: ["mg"] },
  { id: "urateLowering", label: "Uric acid and gout", charts: ["urate", "events"] },
  { id: "ph", label: "Hyperoxaluria therapies", specific: true, charts: ["uox", "pox", "ssCaOx", "egfr", "events", "stoneProcs", "qol"] },
  { id: "stoneCare", label: "Stone prevention", charts: ["uox", "uCitrate", "ssCaOx", "events", "stoneProcs"] },
  { id: "adtkd", label: "ADTKD therapies", specific: true, charts: ["egfr", "urate"] },
  { id: "alstrom", label: "Alström therapies", specific: true, charts: ["weight", "bmi", "hba1c", "tg", "lvef"] },
  { id: "lipids2", label: "Triglycerides", charts: ["tg"] },
  { id: "heart", label: "Heart", charts: ["lvef", "lvedd", "lvmi"] },
  { id: "gaucher", label: "Gaucher therapies", specific: true, charts: ["lysoGb1", "chito", "trap", "ace", "ccl18", "hgb", "plt", "pt", "ptt", "inr", "spleenMN", "liverMN", "alt", "ast", "dexaT", "dexaZ", "symptoms", "events", "qol", "mobility", "wheelchair"] },
  { id: "bone", label: "Bone health", charts: ["events", "dexaT", "dexaZ"] },
  // The forms of vitamin D that raise the 25-hydroxy vitamin D level on a blood test.
  { id: "vitaminD", label: "Vitamin D", charts: ["vitD"] },
  { id: "pompe", label: "Pompe therapies", specific: true, charts: ["hex4", "ck", "alt", "ast", "rhgaa", "fvc", "fvcSupine", "fev1", "ivs", "lvmi", "sixMWT", "stairs10", "chairRise", "wheelchair", "qol", "symptoms", "events"] },
  { id: "breathing", label: "Breathing support", charts: ["fvc", "fvcSupine", "fev1", "sob", "headache"] },
  { id: "mps", label: "MPS therapies", specific: true, charts: ["ugag", "lvef", "fvc", "fev1", "sixMWT", "stiffness", "heightCm", "liverMN", "spleenMN", "symptoms"] },
  { id: "replacement", label: "Dialysis and transplant", charts: ["egfr"] },
  { id: "premeds", label: "Premedications", charts: ["infRxn"] },
  // IgA nephropathy (not released). Each of these medicines lists its own charts (see MEDS_EXTRA).
  ...(BETA ? [
    { id: "igan", label: "IgA nephropathy therapies", specific: true, charts: [] },
    { id: "iganOther", label: "Supporting medicines", charts: [] },
  ] : []),
];

// Medicines added for the new conditions (Fabry's are in App.jsx). `infusion` marks enzyme therapies given by infusion.
export const MEDS_EXTRA = [
  // Blood pressure medicines by class, for every condition. `examples` are offered in a "Which one?" list once the
  // class is chosen; the one picked is saved as the treatment's name (customName), like a statin's. They are marked
  // on the Blood pressure graph (and any other graph in `charts` that the condition has).
  { id: "ccb", group: "bp", name: "Calcium channel blocker (e.g. amlodipine, nifedipine, diltiazem)", short: "CCB", className: "Calcium channel blocker", color: "#AD1457",
    examples: ["Amlodipine", "Nifedipine", "Diltiazem", "Verapamil", "Felodipine", "Nicardipine", "Isradipine"] },
  { id: "betaBlocker", group: "bp", name: "Beta blocker (e.g. metoprolol, carvedilol, atenolol)", short: "Beta blocker", className: "Beta blocker", color: "#1D5FA8",
    examples: ["Metoprolol", "Carvedilol", "Atenolol", "Bisoprolol", "Labetalol", "Nebivolol", "Propranolol", "Nadolol"] },
  { id: "alphaBlocker", group: "bp", name: "Alpha-1 blocker (e.g. doxazosin, prazosin, terazosin)", short: "Alpha-1 blocker", className: "Alpha-1 blocker", color: "#827717",
    examples: ["Doxazosin", "Prazosin", "Terazosin"] },
  // These two were IgA nephropathy medicines first, and keep their ids, names and the blood tests they are marked on.
  { id: "diuretic", group: "bp", name: "Diuretic (furosemide, torsemide, chlorthalidone, hydrochlorothiazide)", short: "Diuretic", className: "Diuretic", color: "#455A64", charts: ["sbp", "dbp", "sodium", "potassium"], opens: ["sodium", "potassium"],
    examples: ["Hydrochlorothiazide", "Chlorthalidone", "Indapamide", "Metolazone", "Furosemide", "Torsemide", "Bumetanide", "Amiloride", "Triamterene"] },
  { id: "mra", group: "bp", name: "Mineralocorticoid blocker (spironolactone, eplerenone, finerenone)", short: "MRA", className: "Mineralocorticoid blocker", color: "#283593", charts: ["sbp", "dbp", "potassium"], opens: ["potassium"],
    examples: ["Spironolactone", "Eplerenone", "Finerenone"] },
  { id: "alpha2", group: "bp", name: "Central alpha-2 agonist (e.g. clonidine, guanfacine, methyldopa)", short: "Alpha-2 agonist", className: "Central alpha-2 agonist", color: "#5D4037",
    examples: ["Clonidine", "Guanfacine", "Methyldopa"] },
  { id: "vasodilator", group: "bp", name: "Vasodilator (e.g. hydralazine, minoxidil)", short: "Vasodilator", className: "Vasodilator", color: "#00796B",
    examples: ["Hydralazine", "Minoxidil"] },
  // Fabry: stomach and bowel
  { id: "linaclotide", group: "giMeds", name: "Linaclotide (Linzess)", short: "Linzess", color: "#00796B" },
  // Fabry: swelling and edema
  { id: "furosemide", group: "edemaMeds", name: "Furosemide (Lasix)", short: "Lasix", color: "#1D5FA8" },
  { id: "compression", group: "edemaMeds", name: "Compression therapy", short: "Compression", color: "#5D6D7E" },
  { id: "agalEnzyme", group: "giMeds", name: "Alpha-galactosidase nutritional enzyme (e.g. Beano or other over-the-counter enzyme)", short: "Beano", color: "#7A5C2E" },
  // Cystinosis
  { id: "cysteamineIR", group: "cyst", name: "Cysteamine, every 6 hours (Cystagon)", short: "Cystagon", color: "#1E7A3C" },
  { id: "cysteamineDR", group: "cyst", name: "Cysteamine, delayed release (Procysbi)", short: "Procysbi", color: "#0F6E78" },
  { id: "cysteamineEye", group: "cystEye", name: "Cysteamine eye drops (Cystaran, Cystadrops)", short: "Eye drops", color: "#5D6D7E" },
  { id: "cystTrial", group: "cyst", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "potassiumSupp", group: "fanconi", name: "Potassium (citrate or chloride)", short: "Potassium", color: "#9A6200" },
  { id: "bicarbSupp", group: "fanconi", name: "Bicarbonate or citrate (sodium bicarbonate, Bicitra)", short: "Bicarbonate", color: "#6B4FA0" },
  { id: "phosSupp", group: "fanconi", name: "Phosphate supplement", short: "Phosphate", color: "#1D5FA8" },
  { id: "growthHormone", group: "growth", name: "Growth hormone (somatropin)", short: "Growth hormone", color: "#138D75" },
  { id: "levothyroxine", group: "thyroid", name: "Levothyroxine (Synthroid)", short: "Levothyroxine", color: "#A04000" },
  { id: "levocarnitine", group: "carnitineSupp", name: "Levocarnitine (Carnitor)", short: "Levocarnitine", color: "#6B4FA0" },
  { id: "copperTabs", group: "copperSupp", name: "Copper tablets", short: "Copper", color: "#B5651D" },
  // XLH
  { id: "burosumab", group: "xlh", name: "Burosumab (Crysvita)", short: "Crysvita", color: "#C0392B" },
  { id: "xlhTrial", group: "xlh", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "oralPhos", group: "minerals", name: "Oral phosphate", short: "Phosphate", color: "#1D5FA8" },
  { id: "activeVitD", group: "minerals", name: "Calcitriol or alfacalcidol (active vitamin D)", short: "Calcitriol", color: "#9A6200" },
  { id: "cinacalcet", group: "parathyroid", name: "Cinacalcet (Sensipar)", short: "Cinacalcet", color: "#6C3483" },
  // Alport
  { id: "alportTrial", group: "alport", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  // BBS
  { id: "setmelanotide", group: "bbs", name: "Setmelanotide (Imcivree)", short: "Imcivree", color: "#C0392B" },
  { id: "bbsTrial", group: "bbs", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "metformin", group: "diabetes", name: "Metformin", short: "Metformin", color: "#1F7A5A" },
  { id: "glp1", group: "diabetes", name: "GLP-1 medicine (semaglutide, tirzepatide, liraglutide)", short: "GLP-1", color: "#1D5FA8" },
  { id: "insulin", group: "diabetes", name: "Insulin", short: "Insulin", color: "#B0457A" },
  { id: "sulfonylurea", group: "diabetes", name: "Sulfonylurea (gliclazide, glipizide, glimepiride)", short: "Sulfonylurea", color: "#9A6200" },
  // HNF1B
  { id: "hnf1bTrial", group: "hnf1b", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "magnesiumSupp", group: "magnesium", name: "Magnesium supplement", short: "Magnesium", color: "#138D75" },
  { id: "allopurinol", group: "urateLowering", name: "Allopurinol or febuxostat", short: "Allopurinol", color: "#A04000" },
  // Primary hyperoxaluria
  { id: "lumasiran", group: "ph", name: "Lumasiran (Oxlumo), PH1", short: "Oxlumo", color: "#C0392B" },
  { id: "nedosiran", group: "ph", name: "Nedosiran (Rivfloza), PH1", short: "Rivfloza", color: "#1D5FA8" },
  { id: "pyridoxine", group: "ph", name: "Pyridoxine (vitamin B6), PH1", short: "Vitamin B6", color: "#9A6200" },
  { id: "phTrial", group: "ph", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "citrate", group: "stoneCare", name: "Potassium or sodium citrate", short: "Citrate", color: "#1F7A5A" },
  // ADTKD
  { id: "adtkdTrial", group: "adtkd", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  // Alström
  { id: "alstromTrial", group: "alstrom", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "fibrate", group: "lipids2", name: "Fibrate (fenofibrate)", short: "Fibrate", color: "#7A5C2E" },
  { id: "heartFailure", group: "heart", name: "Heart failure medicine (e.g. carvedilol, sacubitril/valsartan)", short: "Heart medicine", color: "#B3261E" },
  // Gaucher
  { id: "imiglucerase", group: "gaucher", name: "Imiglucerase (Cerezyme)", short: "Cerezyme", color: "#1D5FA8", infusion: true },
  { id: "velaglucerase", group: "gaucher", name: "Velaglucerase alfa (VPRIV)", short: "VPRIV", color: "#C0392B", infusion: true },
  { id: "taliglucerase", group: "gaucher", name: "Taliglucerase alfa (Elelyso)", short: "Elelyso", color: "#B0457A", infusion: true },
  { id: "eliglustat", group: "gaucher", name: "Eliglustat (Cerdelga)", short: "Cerdelga", color: "#1F7A5A" },
  { id: "miglustatGD", group: "gaucher", name: "Miglustat (Zavesca)", short: "Zavesca", color: "#9A6200" },
  { id: "gaucherTrial", group: "gaucher", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "bisphosphonate", group: "bone", name: "Bisphosphonate (alendronate, zoledronic acid)", short: "Bisphosphonate", color: "#5D4037" },
  // Vitamin D supplements: the forms that raise the 25-hydroxy vitamin D level. (Calcitriol and the other active
  // forms are not here: they don't raise that level.)
  { id: "vitD3", group: "vitaminD", name: "Vitamin D3 (cholecalciferol)", short: "Vitamin D3", color: "#9A6200" },
  { id: "vitD2", group: "vitaminD", name: "Vitamin D2 (ergocalciferol)", short: "Vitamin D2", color: "#6B4FA0" },
  { id: "calcifediol", group: "vitaminD", name: "Calcifediol (Rayaldee)", short: "Calcifediol", color: "#1F7A5A" },
  { id: "calciumVitD", group: "vitaminD", name: "Calcium with vitamin D", short: "Calcium with vitamin D", color: "#455A64" },
  // Pompe
  { id: "alglucosidase", group: "pompe", name: "Alglucosidase alfa (Lumizyme, Myozyme)", short: "Lumizyme", color: "#1D5FA8", infusion: true },
  { id: "avalglucosidase", group: "pompe", name: "Avalglucosidase alfa (Nexviazyme, Nexviadyme)", short: "Nexviazyme", color: "#C0392B", infusion: true },
  { id: "cipaglucosidase", group: "pompe", name: "Cipaglucosidase alfa with miglustat (Pombiliti with Opfolda)", short: "Pombiliti", color: "#1F7A5A", infusion: true },
  { id: "pompeTrial", group: "pompe", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  { id: "niv", group: "breathing", name: "Breathing support (BiPAP or ventilator)", short: "Breathing support", color: "#5D6D7E" },
  // MPS
  { id: "laronidase", group: "mps", name: "Laronidase (Aldurazyme), MPS I", short: "Aldurazyme", color: "#1D5FA8" },
  { id: "idursulfase", group: "mps", name: "Idursulfase (Elaprase), MPS II", short: "Elaprase", color: "#C0392B" },
  { id: "tividenofusp", group: "mps", name: "Tividenofusp alfa (Avlayah), MPS II", short: "Avlayah", color: "#B0457A" },
  { id: "ux111", group: "mps", name: "UX111 gene therapy (Fayuvi), MPS IIIA", short: "Fayuvi", color: "#138D75" },
  { id: "elosulfase", group: "mps", name: "Elosulfase alfa (Vimizim), MPS IVA", short: "Vimizim", color: "#1F7A5A" },
  { id: "galsulfase", group: "mps", name: "Galsulfase (Naglazyme), MPS VI", short: "Naglazyme", color: "#9A6200" },
  { id: "vestronidase", group: "mps", name: "Vestronidase alfa (Mepsevii), MPS VII", short: "Mepsevii", color: "#6B4FA0" },
  { id: "hsct", group: "mps", name: "Stem cell transplant (HSCT)", short: "Stem cell transplant", color: "#2E86C1" },
  { id: "mpsTrial", group: "mps", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD" },
  // Shared: kidney replacement
  { id: "dialysis", group: "replacement", name: "Dialysis", short: "Dialysis", color: "#5D6D7E" },
  { id: "kidneyTx", group: "replacement", name: "Kidney transplant", short: "Kidney transplant", color: "#1F7A5A" },
  { id: "liverKidneyTx", group: "replacement", name: "Liver and kidney transplant", short: "Liver-kidney transplant", color: "#0F6E78" },
  // Not a medicine and never offered under Treatments: the mark for the day a pacemaker or ICD was placed (heart rate chart).
  { id: "cardiacDevice", group: "device", name: "Pacemaker or ICD", short: "Pacemaker/ICD", color: "#7D3C98" },
  // IgA nephropathy (not released). charts: the graphs the medicine's start, dose changes and stop are marked on.
  // opens: graphs and lists that only show while one of these medicines is being taken (see medLinked in CONDITIONS).
  ...(BETA ? [
    { id: "sparsentan", group: "igan", name: "Sparsentan (Filspari)", short: "Filspari", color: "#C0392B", charts: ["ast", "alt", "inr", "bili"], opens: ["ast", "alt", "inr", "bili"] },
    { id: "atrasentan", group: "igan", name: "Atrasentan (Vanrafia)", short: "Vanrafia", color: "#1D5FA8", charts: ["ast", "alt", "inr", "bili"], opens: ["ast", "alt", "inr", "bili"] },
    { id: "tarpeyo", group: "igan", name: "Budesonide, targeted-release (Tarpeyo)", short: "Tarpeyo", color: "#9A6200", charts: ["glucose", "hba1c"], opens: [] },
    { id: "iptacopan", group: "igan", name: "Iptacopan (Fabhalta)", short: "Fabhalta", color: "#6B4FA0", charts: ["ldl"], opens: ["vaccines"] },
    { id: "ravulizumab", group: "igan", name: "Ravulizumab (Ultomiris)", short: "Ultomiris", color: "#B0457A", charts: ["infusions"], opens: ["infusions", "vaccines"] },
    { id: "sibeprenlimab", group: "igan", name: "Sibeprenlimab (Voyxact)", short: "Voyxact", color: "#1F7A5A", charts: ["igg", "injections"], opens: ["igg", "injections", "vaccines"], liveVaccine: true },
    { id: "atacicept", group: "igan", name: "Atacicept (Trutakna)", short: "Trutakna", color: "#0F6E78", charts: ["igg", "injections"], opens: ["igg", "injections", "vaccines"], liveVaccine: true },
    { id: "iganTrial", group: "igan", trial: true, name: "Clinical trial drug", short: "Trial drug", color: "#8E44AD", charts: [], opens: [] },
    { id: "steroid", group: "iganOther", name: "Corticosteroid (prednisone, methylprednisolone)", short: "Steroid", className: "Corticosteroid", color: "#B5651D", charts: ["glucose", "hba1c", "sbp", "dbp", "weight"], opens: [] },
    { id: "mycophenolate", group: "iganOther", name: "Mycophenolate (CellCept, Myfortic)", short: "Mycophenolate", color: "#A04000", charts: ["wbc", "plt", "ast", "alt", "medDiarrhea"], opens: ["wbc", "plt", "ast", "alt", "medDiarrhea"] },
    { id: "hcq", group: "iganOther", name: "Hydroxychloroquine (Plaquenil)", short: "Plaquenil", color: "#5D4037", charts: [], opens: ["eyeVisits"] },
    { id: "fishOil", group: "iganOther", name: "Fish oil (omega-3)", short: "Fish oil", color: "#00796B", charts: [], opens: [] },
  ] : []),
  // Shared: premedications before an enzyme infusion (Fabry, Gaucher, Pompe)
  ...PREMEDS.map((x) => ({ id: x.id, group: "premeds", name: x.name, short: x.short, color: x.color })),
];

// The nine sample visit dates, shared by every condition's sample data.
export const SAMPLE_DATES = ["2019-03-10", "2019-11-02", "2020-06-15", "2021-04-20", "2021-12-08", "2022-09-14", "2023-06-01", "2024-05-22", "2025-06-10"];

const bp = { id: "bp", label: "Blood pressure", charts: ["sbp", "dbp"] };
const feel = (label = "How you feel") => ({ id: "feel", label, charts: ["symptoms"] });
const kidneyCore = ["acei", "arb", "sglt2"];

export const CONDITIONS = [
  {
    id: "fabry",
    name: "Fabry disease",
    short: "Fabry",
    // Asks "Do you have a pacemaker or ICD?" at the top of the Heart charts.
    cardiacDevice: true,
    palette: "teal",
    gene: "GLA",
    typeLabel: "Phenotype",
    types: ["Classic", "Late-onset"],
    inheritance: () => "xl",
    about: [
      "Fabry disease is an inherited condition in which the enzyme alpha-galactosidase A doesn't work well or doesn't work at all, so a fatty substance called Gb3 (globotriaosylceramide) builds up in cells.",
      "It can affect the kidneys, heart, nerves, gut, skin, ears and brain. Symptoms and severity vary a lot, even within one family.",
      {
        heading: "Types of Fabry disease",
        intro: "There are many ways to classify Fabry disease. Two of the most common types are:",
        items: [
          { term: "Classic.", text: "The enzyme works very little or not at all. Signs often start in childhood or the teen years, such as burning pain in the hands and feet, trouble sweating, small dark red skin spots (angiokeratomas) and stomach problems. Over time it can affect the kidneys, heart and brain." },
          { term: "Late-onset (also called non-classic).", text: "Some enzyme activity remains. Signs usually start in adulthood and may mainly affect one organ, most often the heart or the kidneys." },
        ],
        outro: "Doctors may also describe Fabry by the specific GLA variant, or by which organs are affected. Women and girls with Fabry can have anything from no symptoms to the full classic form.",
      },
      "Treatments include enzyme replacement therapy and, for some GLA variants, migalastat. Regular checks of kidney function, urine protein and the heart help guide care.",
    ],
    categories: [
      { id: "fabry", label: "Fabry specific", charts: ["gb3", "lysoGb3", "ada", "nab"] },
      { id: "infusions", label: "Infusions", charts: ["infRxn"] },
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr", "upcr"] },
      { id: "heart", label: "Heart", charts: ["lvmi", "ivs", "troponin", "t1", "lge", "palpitations"] },
      { id: "neuro", label: "Neurologic", charts: ["symptoms"] },
      { id: "migraine", label: "Migraines", charts: ["migraine"] },
      { id: "gi", label: "Gastrointestinal", charts: ["events"] },
      { id: "edema", label: "Swelling (edema)", charts: ["edema"] },
      { id: "vitamins", label: "Vitamins", charts: ["vitD", "b12"] },
      { id: "lipids", label: "Lipids", charts: ["ldl"] },
    ],
    labels: { pain: "Neuropathic pain (1–10)" },
    // Each group gets quick-log buttons and its own monthly chart. A daily group keeps one entry per day.
    eventGroups: [
      { id: "events", title: "Stomach episode", chartTitle: "Stomach episodes", types: ["diarrhea", "constipation"] },
      { id: "edema", title: "Swelling (edema) today", chartTitle: "Swelling (edema) days", types: ["edemaMild", "edemaModerate", "edemaSevere"], daily: true },
      { id: "palpitations", title: "Palpitations today", chartTitle: "Days with palpitations", types: ["palpitations"], daily: true },
      { id: "migraine", title: "Migraine today", chartTitle: "Days with a migraine", types: ["migraine"], daily: true },
    ],
    meds: ["migalastat", "agala", "agalb", "pegun", "trial", ...kidneyCore, "statin", "gabapentin", "pregabalin", "carbamazepine", "amitriptyline", "opioid", "linaclotide", "agalEnzyme", "furosemide", ...VITAMIN_D_MEDS, "compression", ...PREMED_IDS, "custom"],
    // For someone on infusions, the quick log asks about a reaction to an enzyme infusion (how bad, premedications,
    // how long it ran). Profile asks whether they're on infusions.
    infusionLog: true,
    trials: "Fabry disease",
    pubmed: '"fabry disease"[tiab]',
    topics: [
      { id: "treatment", label: "Treatments", q: '(therapy[tiab] OR treatment[tiab] OR "enzyme replacement"[tiab] OR migalastat[tiab] OR agalsidase[tiab] OR pegunigalsidase[tiab] OR "gene therapy"[tiab] OR "substrate reduction"[tiab] OR trial[tiab])' },
      { id: "kidney", label: "Kidney", q: "(kidney[tiab] OR renal[tiab] OR nephropathy[tiab] OR albuminuria[tiab] OR proteinuria[tiab] OR GFR[tiab])" },
      { id: "heart", label: "Heart", q: '(cardiac[tiab] OR heart[tiab] OR cardiomyopathy[tiab] OR "left ventricular"[tiab] OR arrhythmia[tiab])' },
      { id: "nerves", label: "Pain and nerves", q: '(pain[tiab] OR neuropath*[tiab] OR "small fiber"[tiab] OR "quality of life"[tiab])' },
    ],
    orgs: [
      {
        name: "National Fabry Disease Foundation", regions: ["us"], color: "#1D5FA8",
        about: "U.S. nonprofit offering education, help finding Fabry specialists, family programs and an annual family conference.",
        links: [
          { label: "Facebook community", href: "https://www.facebook.com/FabryDisease/" },
          { label: "Website", href: "https://www.fabrydisease.org/" },
          { label: "Call 1-800-651-9131", href: "tel:+18006519131" },
          { label: "Email", href: "mailto:info@fabrydisease.org" },
        ],
      },
      {
        name: "Fabry Support & Information Group (FSIG)", regions: ["us"], color: "#1F7A5A",
        about: "Patient-founded nonprofit offering information, advocacy, education and support for patients and families.",
        links: [{ label: "Website", href: "https://www.fabry.org" }],
      },
      {
        name: "Fabry International Network (FIN)", regions: ["us", "eu"], color: "#6B4FA0",
        about: "A network of Fabry patient organisations in 57 countries, based in Belgium. It can help you find the patient group in your country.",
        links: [
          { label: "Website", href: "https://www.fabrynetwork.org/" },
          { label: "Facebook community", href: "https://www.facebook.com/fabryinternationalnetwork/" },
        ],
      },
    ],
    // Fabry's sample data is the original SAMPLE in App.jsx.
  },
  {
    id: "cystinosis",
    name: "Cystinosis",
    short: "cystinosis",
    palette: "green",
    gene: "CTNS",
    typeLabel: "Type",
    types: ["Nephropathic (infantile)", "Juvenile", "Ocular (adult)"],
    inheritance: () => "ar",
    about: [
      "Cystinosis is an inherited condition in which the amino acid cystine builds up inside cells, because the protein that carries it out (cystinosin, from the CTNS gene) doesn't work.",
      "In the nephropathic form, the kidneys lose salts and minerals (Fanconi syndrome) from infancy, and cystine crystals form in the eyes. Over time it can affect growth, the thyroid, muscles and other organs.",
      "Cysteamine lowers cystine in cells and is usually monitored with the white cell cystine level. Targets depend on the lab's method, so check yours with your care team. Cysteamine eye drops treat the crystals in the eyes.",
    ],
    categories: [
      { id: "cyst", label: "Cystinosis specific", charts: ["wbcCystine"] },
      { id: "kidney", label: "Kidney", charts: ["egfr", "upcr"] },
      { id: "fanconi", label: "Salts and minerals", charts: ["potassium", "bicarb", "phos"] },
      { id: "growth", label: "Growth", charts: ["heightCm", "weight"] },
      { id: "thyroid", label: "Thyroid", charts: ["tsh", "freeT4"] },
      { id: "nutrients", label: "Carnitine and copper", charts: ["carnitine", "copper"] },
      { id: "liver", label: "Liver", charts: ["alt", "ast", "ggt", "alp"] },
      { id: "vision", label: "Vision", charts: ["eyeVisits", "photophobia"] },
      { id: "mouth", label: "Mouth and teeth", charts: ["mouth"] },
      feel(),
    ],
    eventGroups: [
      { id: "photophobia", title: "Light sensitivity (photophobia) today", chartTitle: "Photophobia", types: ["photoYes", "photoNo"], daily: true },
      // Each can be logged once a day; tapping again doesn't add a second one.
      { id: "mouth", title: "Mouth and teeth today", chartTitle: "Tooth pain and bleeding gums", types: ["toothPain", "gumBleed"], perTypeDaily: true },
    ],
    meds: ["cysteamineIR", "cysteamineDR", "cysteamineEye", "cystTrial", "potassiumSupp", "bicarbSupp", "phosSupp", "growthHormone", "levothyroxine", "levocarnitine", "copperTabs", ...kidneyCore, "dialysis", "kidneyTx", "custom"],
    trials: "Cystinosis",
    pubmed: "cystinosis[tiab]",
    topics: [
      { id: "treatment", label: "Treatments", q: '(cysteamine[tiab] OR treatment[tiab] OR therapy[tiab] OR "gene therapy"[tiab] OR trial[tiab])' },
      { id: "kidney", label: "Kidney", q: '(kidney[tiab] OR renal[tiab] OR Fanconi[tiab] OR transplant*[tiab])' },
      { id: "eyes", label: "Eyes", q: "(corneal[tiab] OR eye[tiab] OR ocular[tiab])" },
    ],
    orgs: [
      { name: "Cystinosis Research Network", regions: ["us"], color: "#1E7A3C",
        about: "U.S. nonprofit offering patient education, support groups, research participation and scholarships.",
        links: [{ label: "Website", href: "https://cystinosis.org" }] },
      { name: "Cystinosis Research Foundation", regions: ["us"], color: "#1D5FA8",
        about: "Funds research toward better treatments and a cure, and connects families.",
        links: [{ label: "Website", href: "https://www.cystinosisresearch.org" }] },
      { name: "Cystinosis Network Europe", regions: ["eu", "us"], color: "#6B4FA0",
        about: "Brings European cystinosis patient groups together, with family support, conferences and links to clinics and research.",
        links: [{ label: "Website", href: "https://cystinosis-europe.eu" }] },
    ],
    sample: {
      profile: { mutation: "57-kb deletion, both copies", phenotype: "Nephropathic (infantile)", birthDate: "2012-03-01", sex: "Female" },
      series: {
        wbcCystine: [3.4, 2.1, 1.6, 1.2, 0.9, 0.8, 0.7, 0.8, 0.6],
        creatinine: [0.45, 0.48, 0.5, 0.52, 0.55, 0.58, 0.6, 0.63, 0.66],
        heightCm: [118, 122, 126, 131, 135, 140, 145, 150, 154],
        weight: [46, 50, 55, 61, 66, 73, 80, 88, 94],
        upcr: [1200, 1150, 1100, 1050, 1000, 980, 950, 900, 880],
        potassium: [3.0, 3.3, 3.5, 3.6, 3.7, 3.8, 3.7, 3.9, 3.8],
        bicarb: [17, 19, 21, 22, 22, 23, 23, 24, 23],
        phos: [2.7, 3.1, 3.5, 3.8, 3.9, 4.0, 3.9, 4.1, 4.0],
        tsh: [2.1, null, 2.6, null, 3.4, null, 6.8, null, 2.9],
        freeT4: [1.2, null, 1.1, null, 1.0, null, 0.8, null, 1.1],
        carnitine: [18, 21, 34, 38, 41, 40, 42, 39, 41],
        copper: [88, null, 82, null, 66, null, 61, 74, 86],
        alt: [28, 31, 26, 24, 27, 25, 23, 26, 24],
        ast: [34, 36, 31, 30, 32, 29, 28, 30, 29],
        ggt: [22, 24, 21, 20, 23, 21, 19, 22, 20],
        alp: [310, 295, 320, 340, 330, 315, 290, 260, 230],
        eyeVisit: [1, null, 1, null, 1, null, 1, null, 1],
        eyeNotes: ["Corneal crystals both eyes. Start cysteamine eye drops 6 times a day.", null,
          "Crystals a little less dense. Keep drops 6 times a day; sunglasses and a hat outdoors.", null,
          "Some light sensitivity. Switch to Cystadrops 4 times a day.", null,
          "Stable. Continue Cystadrops 4 times a day. Recheck in 6 months.", null,
          "Fewer crystals. Continue drops; artificial tears as needed for dryness."],
      },
      events: [["photoYes", 300], ["photoYes", 285], ["photoNo", 250], ["photoYes", 200], ["photoNo", 160], ["photoNo", 120],
        ["photoYes", 70], ["photoNo", 40], ["photoNo", 12], ["toothPain", 210], ["gumBleed", 150], ["gumBleed", 60], ["toothPain", 20]],
      meds: [
        { med: "cysteamineIR", start: "2013-06-01", stop: "2020-09-01", startDose: "150 mg every 6 hours", doses: [{ date: "2017-01-10", dose: "300 mg every 6 hours" }] },
        { med: "cysteamineDR", start: "2020-09-01", startDose: "450 mg every 12 hours", doses: [{ date: "2022-10-01", dose: "600 mg every 12 hours" }] },
        { med: "potassiumSupp", start: "2013-06-01", startDose: "Potassium citrate 10 mEq three times daily" },
        { med: "phosSupp", start: "2013-06-01", startDose: "250 mg four times daily" },
        { med: "growthHormone", start: "2020-01-15", startDose: "1.2 mg daily" },
        { med: "levothyroxine", start: "2024-07-01", startDose: "25 mcg daily" },
        { med: "levocarnitine", start: "2019-12-01", startDose: "250 mg three times daily" },
        { med: "copperTabs", start: "2024-01-15", startDose: "2 mg daily" },
        { med: "cysteamineEye", start: "2019-03-01", startDose: "Cystaran 6 times a day", doses: [{ date: "2022-06-01", dose: "Cystadrops 4 times a day" }] },
      ],
    },
  },
  {
    id: "xlh",
    name: "X-linked hypophosphatemia (XLH)",
    short: "XLH",
    palette: "amber",
    gene: "PHEX",
    typeLabel: "",
    types: [],
    inheritance: () => "xl",
    about: [
      "XLH is an inherited condition in which a change in the PHEX gene raises the hormone FGF23, so the kidneys lose phosphate and blood phosphate stays low.",
      "Low phosphate softens bones. In children it causes rickets, bowed legs and slow growth; in adults it can cause bone and joint pain, stiffness, small fractures, dental abscesses and hearing changes.",
      "Treatment is burosumab, an antibody that blocks FGF23, or oral phosphate with active vitamin D. Phosphate, alkaline phosphatase and PTH help guide treatment.",
    ],
    categories: [
      { id: "bone", label: "Bone and minerals", charts: ["phos", "alp", "pth", "calcium"] },
      { id: "vitamins", label: "Vitamin D", charts: ["vitD"] },
      { id: "growth", label: "Growth", charts: ["heightCm"] },
      { id: "kidney", label: "Kidney", charts: ["egfr"] },
      feel("Pain and how you feel"),
      { id: "events", label: "Fractures and dental abscesses", charts: ["events"] },
    ],
    labels: { pain: "Bone or joint pain (1–10)" },
    events: { title: "Something happened", chartTitle: "Fractures and dental abscesses", types: ["fracture", "dental"] },
    meds: ["burosumab", "xlhTrial", "oralPhos", "activeVitD", ...VITAMIN_D_MEDS, "cinacalcet", "growthHormone", "custom"],
    trials: "X-linked hypophosphatemia",
    pubmed: '("X-linked hypophosphatemia"[tiab] OR "X-linked hypophosphataemia"[tiab] OR XLH[tiab])',
    topics: [
      { id: "treatment", label: "Treatments", q: "(burosumab[tiab] OR phosphate[tiab] OR calcitriol[tiab] OR treatment[tiab] OR trial[tiab])" },
      { id: "children", label: "Children", q: "(child*[tiab] OR rickets[tiab] OR growth[tiab])" },
      { id: "adults", label: "Adults", q: "(adult*[tiab] OR enthesopathy[tiab] OR osteomalacia[tiab] OR pain[tiab])" },
    ],
    orgs: [
      { name: "XLH Network", regions: ["us", "eu"], color: "#1D5FA8",
        about: "Patient organization for people with XLH worldwide, with education, community and advocacy.",
        links: [{ label: "Website", href: "https://xlhnetwork.org" }] },
      { name: "International XLH Alliance", regions: ["eu", "us"], color: "#1F7A5A",
        about: "International alliance of XLH patient groups, with resources on childhood, adult and dental XLH.",
        links: [{ label: "Website", href: "https://xlhalliance.org" }] },
    ],
    sample: {
      profile: { mutation: "c.1645C>T (p.Arg549*)", phenotype: "", birthDate: "2013-05-20", sex: "Male" },
      series: {
        phos: [2.2, 2.4, 2.3, 3.4, 3.6, 3.5, 3.7, 3.5, 3.6],
        alp: [610, 590, 600, 470, 390, 340, 320, 300, 290],
        pth: [62, 70, 74, 55, 48, 45, 44, 46, 43],
        calcium: [9.4, 9.5, 9.4, 9.6, 9.5, 9.6, 9.5, 9.6, 9.5],
        vitD: [24, null, 28, null, 33, null, 35, null, 34],
        heightCm: [112, 116, 120, 125, 129, 134, 139, 145, 150],
        creatinine: [0.38, 0.4, 0.42, 0.44, 0.46, 0.5, 0.53, 0.57, 0.6],
        pain: [6, 6, 5, 4, 3, 3, 2, 2, 2],
        fatigue: [5, 5, 5, 4, 3, 3, 3, 2, 2],
      },
      meds: [
        { med: "oralPhos", start: "2016-02-01", stop: "2021-02-01", startDose: "250 mg four times daily" },
        { med: "activeVitD", start: "2016-02-01", stop: "2021-02-01", startDose: "Calcitriol 0.25 mcg twice daily" },
        { med: "burosumab", start: "2021-02-01", startDose: "0.8 mg/kg every 2 weeks", doses: [{ date: "2022-06-01", dose: "1.0 mg/kg every 2 weeks" }] },
      ],
      events: [["fracture", 300], ["dental", 160], ["dental", 40]],
    },
  },
  {
    id: "alport",
    name: "Alport syndrome",
    short: "Alport",
    palette: "indigo",
    gene: "",
    geneHint: "COL4A5, COL4A3 or COL4A4",
    typeLabel: "Type",
    types: ["X-linked (COL4A5)", "Autosomal recessive", "Autosomal dominant"],
    inheritance: (type) => (/X-linked/.test(type) ? "xl" : /recessive/.test(type) ? "ar" : /dominant/.test(type) ? "ad" : "mixed"),
    // The inheritance card asks which form first, since the pattern depends on it.
    askTypeForInheritance: true,
    geneByMode: { xl: "COL4A5 gene", ar: "COL4A3 or COL4A4 gene, both copies", ad: "COL4A3 or COL4A4 gene, one copy" },
    // People with one COL4A3 or COL4A4 variant are not symptom-free.
    carrier: {
      label: "Carrier (one copy, often blood in the urine)",
      parents: "Parents are usually both carriers. People with one copy often have blood in the urine and need regular kidney checks.",
      info: "People with one copy often have blood in the urine, and some develop protein in the urine or kidney disease, so they need regular kidney checks.",
    },
    about: [
      "Alport syndrome is an inherited condition of type IV collagen, a building block of the kidney's filters, the inner ear and the eye. It's caused by changes in COL4A5, COL4A3 or COL4A4.",
      "It usually starts with blood in the urine, then protein in the urine, and kidney function can decline over time. Hearing loss and eye changes are common, especially in males with the X-linked form and in anyone with the autosomal recessive form.",
      "There are three forms, depending on which gene is changed and how many copies are affected. Your genetic test report says which one you have.",
      "X-linked Alport syndrome is caused by a change in COL4A5, on the X chromosome. Males have one X, so they are usually more severely affected: kidney function often declines by early to mid adulthood, and hearing loss and eye changes are common. Females have a second, working copy, so their disease ranges from blood in the urine only to kidney failure later in life, and they still need regular checks.",
      "Autosomal recessive Alport syndrome is caused by changes in both copies of COL4A3 or both copies of COL4A4, one inherited from each parent. Males and females are affected equally, usually as severely as males with the X-linked form, with kidney function declining in childhood or young adulthood and hearing loss common.",
      "Autosomal dominant Alport syndrome is caused by a change in one copy of COL4A3 or COL4A4. It is usually milder and slower: blood in the urine, sometimes protein in the urine, and in some people kidney function that declines later in adulthood. Hearing and eye changes are less common. It runs from parent to child, and each child has a 1 in 2 chance of inheriting it.",
      "There's no Alport-specific medicine yet. Starting an ACE inhibitor or ARB early slows kidney damage, and blood pressure and urine protein are watched closely.",
    ],
    categories: [
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr", "upcr"] },
      { id: "hearing", label: "Hearing (audiology)", charts: ["pta", "hearingL", "hearingR"] },
      bp,
      { id: "lipids", label: "Lipids", charts: ["ldl"] },
    ],
    meds: [...kidneyCore, "alportTrial", "statin", "dialysis", "kidneyTx", "custom"],
    trials: "Alport Syndrome",
    pubmed: '"alport syndrome"[tiab]',
    topics: [
      { id: "treatment", label: "Treatments", q: "(treatment[tiab] OR therapy[tiab] OR trial[tiab] OR inhibitor*[tiab])" },
      { id: "kidney", label: "Kidney", q: "(proteinuria[tiab] OR albuminuria[tiab] OR kidney[tiab] OR renal[tiab])" },
      { id: "hearing", label: "Hearing and eyes", q: "(hearing[tiab] OR ocular[tiab] OR eye[tiab] OR lenticonus[tiab])" },
    ],
    orgs: [
      { name: "Alport Syndrome Foundation", regions: ["us"], color: "#1D5FA8",
        about: "U.S. nonprofit with education, a patient registry, clinical trial information, support groups and mental health resources.",
        links: [{ label: "Website", href: "https://www.alportsyndrome.org" }] },
      { name: "Alport UK", regions: ["eu", "us"], color: "#1F7A5A",
        about: "Patient-led charity offering information, research updates and practical support.",
        links: [{ label: "Website", href: "https://www.alportuk.org" }] },
    ],
    sample: {
      profile: { mutation: "COL4A5 c.2215G>A (p.Gly739Arg)", phenotype: "X-linked (COL4A5)", birthDate: "1998-08-14", sex: "Male" },
      series: {
        creatinine: [0.95, 0.98, 1.02, 1.05, 1.1, 1.14, 1.16, 1.18, 1.19],
        uacr: [420, 460, 390, 310, 280, 240, 190, 175, 160],
        upcr: [700, 760, 640, 520, 470, 410, 330, 300, 290],
        sbp: [138, 136, 132, 128, 126, 124, 122, 121, 120],
        dbp: [88, 86, 84, 80, 80, 78, 76, 76, 75],
        ldl: [128, 131, 126, 120, 112, 98, 92, 88, 86],
        // High-frequency hearing tests every other visit, slowly rising (worse) over time.
        hlL4000: [20, null, 25, null, 30, null, 40, null, 45],
        hlL8000: [25, null, 30, null, 40, null, 45, null, 55],
        hlR4000: [15, null, 20, null, 30, null, 35, null, 40],
        hlR8000: [20, null, 30, null, 35, null, 45, null, 50],
      },
      meds: [
        { med: "acei", start: "2019-05-01", startDose: "Ramipril 2.5 mg daily", doses: [{ date: "2020-08-01", dose: "5 mg daily" }] },
        { med: "sglt2", start: "2022-06-01", customName: "Dapagliflozin", startDose: "10 mg daily" },
        { med: "statin", start: "2022-01-15", customName: "Atorvastatin", startDose: "10 mg daily" },
      ],
    },
  },
  {
    id: "bbs",
    name: "Bardet-Biedl syndrome (BBS)",
    short: "BBS",
    palette: "magenta",
    gene: "",
    geneHint: "for example BBS1 or BBS10",
    typeLabel: "",
    types: [],
    inheritance: () => "ar",
    about: [
      "Bardet-Biedl syndrome is an inherited ciliopathy: the tiny antenna-like cilia on cells don't work properly. More than 20 genes can cause it.",
      "Common features include vision loss from retinal dystrophy, extra fingers or toes, early-onset obesity with strong hunger, kidney problems, learning differences and diabetes.",
      "Setmelanotide can reduce hunger and weight in BBS. Weight, blood sugar, blood pressure and kidney function are checked regularly.",
    ],
    categories: [
      { id: "weight", label: "Weight and hunger", charts: ["weight", "hunger"] },
      { id: "sugar", label: "Blood sugar", charts: ["hba1c"] },
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr"] },
      bp,
      { id: "lipids", label: "Lipids", charts: ["ldl", "tg"] },
      feel(),
    ],
    meds: ["setmelanotide", "bbsTrial", "metformin", "glp1", "insulin", ...kidneyCore, "statin", "dialysis", "kidneyTx", "custom"],
    trials: "Bardet-Biedl Syndrome",
    pubmed: '("bardet-biedl"[tiab] OR "bardet biedl"[tiab])',
    topics: [
      { id: "treatment", label: "Treatments", q: "(setmelanotide[tiab] OR treatment[tiab] OR therapy[tiab] OR trial[tiab])" },
      { id: "weight", label: "Weight and hunger", q: "(obesity[tiab] OR hyperphagia[tiab] OR weight[tiab])" },
      { id: "kidney", label: "Kidney", q: "(kidney[tiab] OR renal[tiab])" },
    ],
    orgs: [
      { name: "Bardet Biedl Syndrome Foundation", regions: ["us"], color: "#1D5FA8",
        about: "U.S. family support community sharing BBS information and promoting research.",
        links: [{ label: "Website", href: "https://www.bardetbiedl.org" }] },
      { name: "BBS UK", regions: ["eu", "us"], color: "#1F7A5A",
        about: "UK charity for BBS with specialist clinics, an advice service, counselling and community.",
        links: [{ label: "Website", href: "https://www.bbsuk.org.uk" }] },
    ],
    sample: {
      profile: { mutation: "BBS1 c.1169T>G (p.Met390Arg), both copies", phenotype: "", birthDate: "2005-11-02", sex: "Female" },
      series: {
        weight: [212, 220, 226, 229, 222, 210, 199, 192, 188],
        hunger: [9, 9, 8, 8, 6, 5, 4, 4, 3],
        heightCm: [155, 158, 160, 162, 163, 164, 164, 164, 164],
        hba1c: [6.1, 6.3, 6.4, 6.6, 6.3, 6.0, 5.8, 5.7, 5.7],
        creatinine: [0.7, 0.72, 0.74, 0.75, 0.76, 0.78, 0.79, 0.8, 0.8],
        uacr: [45, 52, 58, 61, 48, 40, 35, 33, 30],
        sbp: [134, 136, 138, 135, 130, 126, 124, 122, 121],
        dbp: [84, 85, 86, 84, 80, 78, 77, 76, 76],
        tg: [210, 225, 240, 230, 200, 180, 165, 160, 150],
        ldl: [118, 121, 124, 120, 112, 108, 104, 102, 100],
      },
      meds: [
        { med: "metformin", start: "2020-03-01", startDose: "500 mg twice daily", doses: [{ date: "2021-01-10", dose: "1000 mg twice daily" }] },
        { med: "setmelanotide", start: "2021-10-01", startDose: "2 mg daily", doses: [{ date: "2022-01-01", dose: "3 mg daily" }] },
        { med: "acei", start: "2021-06-01", startDose: "Lisinopril 5 mg daily" },
      ],
    },
  },
  {
    id: "hnf1b",
    name: "HNF1B-related disease (MODY5, 17q12)",
    short: "HNF1B",
    palette: "olive",
    gene: "HNF1B",
    typeLabel: "Type",
    types: ["HNF1B gene variant", "17q12 deletion"],
    inheritance: () => "ad",
    // About half of cases start new in the person, more often with the 17q12 deletion.
    newCases: "In about half of people it starts new, with neither parent affected, especially with the 17q12 deletion. Testing parents is still worthwhile.",
    about: [
      "HNF1B-related disease comes from a change in the HNF1B gene or a small missing piece of chromosome 17 (17q12 deletion). It's also called MODY5 or renal cysts and diabetes syndrome.",
      "It can cause kidney cysts or underdeveloped kidneys, diabetes that often starts in young adults, low magnesium, high uric acid and gout, raised liver enzymes and changes in the pancreas and genital tract.",
      "There's no HNF1B-specific medicine. Diabetes often needs insulin, and kidney function, magnesium and uric acid are checked regularly.",
    ],
    categories: [
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr", "upcr"] },
      { id: "sugar", label: "Blood sugar", charts: ["hba1c", "events"] },
      { id: "gut", label: "Stomach and bowel", charts: ["abdPain", "gi"] },
      { id: "feel", label: "How you feel", charts: ["anxiety"] },
      { id: "minerals", label: "Minerals and uric acid", charts: ["mg", "urate", "potassium"] },
      { id: "liver", label: "Liver", charts: ["alt"] },
      bp,
      { id: "lipids", label: "Lipids", charts: ["ldl", "tg"] },
    ],
    // Extra 1-to-10 scores in the quick log.
    scores: [
      { id: "abdPain", name: "abdominal pain", prompt: "Abdominal pain today, from 1 (none) to 10 (worst)", rgb: "143,90,0" },
      { id: "anxiety", name: "anxiety", prompt: "Anxiety today, from 1 (calm) to 10 (worst)", rgb: "107,63,160",
        note: "Your anxiety ratings stay on this phone and are never sent to us or anyone else. They're left out of any copy you share with family. If your anxiety is severe or doesn't get better, please talk with your doctor or a mental health professional. If you are in crisis, call your local emergency number. In the U.S., you can call or text 988." },
    ],
    eventGroups: [
      { id: "events", title: "Something happened", chartTitle: "Low blood sugars and gout flares", types: ["hypo", "gout"] },
      { id: "gi", title: "Stomach episode", chartTitle: "Stomach episodes", types: ["diarrhea", "constipation"] },
    ],
    // Filled in once, from a scan report. Shown on Trends after the Kidney section.
    oneTime: {
      id: "abdImaging",
      after: "kidney",
      title: "Abdominal imaging findings",
      intro: "Fill this in once from an ultrasound, CT or MRI report. You can change it if a later scan shows something different.",
      fields: [
        { id: "kidneys", label: "Number of kidneys", options: [["2", "2"], ["1", "1"], ["0", "None"]] },
        { id: "cysts", label: "Kidney cysts", options: [["present", "Present"], ["absent", "Absent"]] },
        { id: "uterus", label: "Bicornuate uterus", femaleOnly: true, options: [["yes", "Yes"], ["no", "No"]] },
        { id: "pancreas", label: "Malformed pancreas", options: [["yes", "Yes"], ["no", "No"]] },
      ],
    },
    meds: ["insulin", "metformin", "glp1", "sulfonylurea", "magnesiumSupp", "allopurinol", "hnf1bTrial", ...kidneyCore, "statin", "dialysis", "kidneyTx", "custom"],
    trials: "HNF1B",
    pubmed: '(HNF1B[tiab] OR "HNF-1beta"[tiab] OR "17q12 deletion"[tiab] OR MODY5[tiab])',
    topics: [
      { id: "kidney", label: "Kidney", q: "(kidney[tiab] OR renal[tiab] OR cyst*[tiab])" },
      { id: "diabetes", label: "Diabetes", q: "(diabetes[tiab] OR MODY[tiab] OR glucose[tiab])" },
    ],
    orgs: [
      { name: "UK Kidney Association: HNF1B patient information", regions: ["eu", "us"], color: "#1D5FA8",
        about: "Patient information from the UK's rare kidney disease registry (RaDaR), with open patient meetings and a link to an HNF1B support group.",
        links: [{ label: "Website", href: "https://ukkidney.org/rare-renal/patient/hepatic-nuclear-factor-1b-mutation" }] },
    ],
    sample: {
      profile: { mutation: "17q12 deletion", phenotype: "17q12 deletion", birthDate: "1990-02-11", sex: "Female" },
      series: {
        creatinine: [1.2, 1.24, 1.27, 1.3, 1.33, 1.36, 1.38, 1.41, 1.43],
        uacr: [22, 25, 24, 28, 26, 25, 27, 26, 25],
        hba1c: [7.9, 8.3, 7.4, 7.0, 6.9, 7.1, 6.8, 6.9, 6.7],
        mg: [1.4, 1.3, 1.5, 1.7, 1.8, 1.8, 1.7, 1.9, 1.8],
        urate: [8.4, 8.8, 8.9, 7.2, 6.4, 6.1, 5.8, 5.9, 5.7],
        potassium: [4.1, 4.2, 4.0, 4.3, 4.2, 4.4, 4.3, 4.4, 4.5],
        alt: [58, 62, 55, 49, 51, 47, 44, 46, 42],
        ldl: [124, 128, 121, 118, 112, 104, 99, 96, 94],
        tg: [240, 255, 230, 210, 190, 182, 176, 170, 165],
        sbp: [128, 130, 127, 125, 126, 124, 123, 122, 122],
        dbp: [80, 81, 79, 78, 78, 77, 76, 76, 75],
      },
      meds: [
        { med: "insulin", start: "2019-12-01", startDose: "Insulin glargine 12 units nightly", doses: [{ date: "2021-03-01", dose: "16 units nightly" }] },
        { med: "magnesiumSupp", start: "2020-08-01", startDose: "Magnesium oxide 400 mg twice daily" },
        { med: "allopurinol", start: "2021-01-15", startDose: "Allopurinol 100 mg daily", doses: [{ date: "2021-06-01", dose: "200 mg daily" }] },
        { med: "statin", start: "2022-03-01", customName: "Atorvastatin", startDose: "10 mg daily" },
      ],
      events: [["gout", 300], ["gout", 200], ["hypo", 120], ["hypo", 45]],
    },
  },
  {
    id: "ph",
    name: "Primary hyperoxaluria",
    short: "primary hyperoxaluria",
    palette: "brown",
    gene: "",
    geneHint: "AGXT, GRHPR or HOGA1",
    typeLabel: "Type",
    types: ["Type 1 (AGXT)", "Type 2 (GRHPR)", "Type 3 (HOGA1)"],
    inheritance: () => "ar",
    about: [
      "Primary hyperoxaluria is a group of inherited liver enzyme conditions in which the body makes too much oxalate. Type 1 (AGXT) is the most common and usually the most severe.",
      "Extra oxalate passes through the kidneys and forms calcium oxalate stones and deposits (nephrocalcinosis). This can damage the kidneys, and when kidney function falls, oxalate can build up in the body.",
      "For type 1, lumasiran and nedosiran lower oxalate production, and some people respond to vitamin B6. Drinking plenty of fluid and citrate help protect the kidneys in all types.",
    ],
    categories: [
      { id: "oxalate", label: "Oxalate", charts: ["uox", "pox", "uvol"] },
      { id: "urine", label: "Urine stone risk", charts: ["uCitrate", "uCalcium", "ssCaOx"] },
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr", "upcr"] },
      { id: "blood", label: "Blood count", charts: ["hgb"] },
      { id: "stones", label: "Kidney stones and procedures", charts: ["events", "stoneProcs"] },
      { id: "erVisits", label: "Emergency room visits", charts: ["er"] },
      { id: "qolSec", label: "Quality of life", charts: ["qol"] },
      feel(),
    ],
    // Extra scores in the quick log. Quality of life runs from 0 to 10, and higher is better.
    scores: [{ id: "qol", name: "quality of life", prompt: "Quality of life today, from 0 (worst) to 10 (best)", rgb: "31,122,90", min: 0 }],
    eventGroups: [
      { id: "events", title: "Kidney stone", chartTitle: "Kidney stones", types: ["stone"] },
      { id: "er", title: "Emergency room visit", chartTitle: "Emergency room visits", types: ["er"], daily: true },
    ],
    // A quick-log question: had a urologic procedure today? If yes, which one.
    quickProcedure: true,
    meds: ["lumasiran", "nedosiran", "pyridoxine", "phTrial", "citrate", "dialysis", "kidneyTx", "liverKidneyTx", "custom"],
    trials: "Primary Hyperoxaluria",
    pubmed: '"primary hyperoxaluria"[tiab]',
    topics: [
      { id: "treatment", label: "Treatments", q: "(lumasiran[tiab] OR nedosiran[tiab] OR RNAi[tiab] OR pyridoxine[tiab] OR treatment[tiab] OR trial[tiab])" },
      { id: "kidney", label: "Kidney and stones", q: "(kidney[tiab] OR renal[tiab] OR stone*[tiab] OR nephrocalcinosis[tiab] OR transplant*[tiab])" },
    ],
    orgs: [
      { name: "Oxalosis & Hyperoxaluria Foundation (OHF)", regions: ["us", "eu"], color: "#1D5FA8",
        about: "Helps with diagnosis, finding expert care centers and research, with patient support around the world.",
        links: [{ label: "Website", href: "https://www.ohf.org" }] },
    ],
    sample: {
      profile: { mutation: "AGXT c.508G>A (p.Gly170Arg), both copies", phenotype: "Type 1 (AGXT)", birthDate: "2014-09-30", sex: "Male" },
      series: {
        uox: [118, 124, 121, 64, 52, 48, 44, 46, 43],
        pox: [9.8, 10.4, 10.1, 6.2, 5.1, 4.8, 4.5, 4.6, 4.4],
        creatinine: [0.62, 0.66, 0.7, 0.68, 0.67, 0.68, 0.69, 0.7, 0.72],
        heightCm: [104, 109, 114, 120, 125, 130, 135, 141, 146],
        uacr: [35, 38, 41, 30, 26, 24, 22, 23, 21],
        uvol: [1350, 1420, 1500, 1680, 1820, 1900, 2050, 2150, 2200],
        stoneProc: ["urs", null, "pcnl", null, null, "swl", null, null, null],
        stoneSide: ["left", null, "right", null, null, "left", null, null, null],
        stoneNotes: ["Stone removed. Stent for 1 week. Stone analysis: calcium oxalate monohydrate.", null,
          "1.8 cm stone removed. Nephrostomy tube for 2 days. Stone-free on follow-up CT.", null, null,
          "Two small stones broken up. Passed fragments over 2 weeks.", null, null, null],
      },
      meds: [
        { med: "pyridoxine", start: "2018-11-01", startDose: "5 mg/kg daily" },
        { med: "citrate", start: "2018-11-01", startDose: "Potassium citrate 15 mEq twice daily" },
        { med: "lumasiran", start: "2021-01-15", startDose: "3 mg/kg monthly x3, then every 3 months" },
      ],
      events: [["stone", 330], ["stone", 250], ["stone", 150], ["stone", 60]],
    },
  },
  {
    id: "adtkd",
    name: "Autosomal dominant tubulointerstitial kidney disease (ADTKD)",
    short: "ADTKD",
    palette: "red",
    gene: "",
    geneHint: "MUC1, UMOD, REN or another gene",
    typeLabel: "Type",
    types: ["ADTKD-MUC1", "ADTKD-UMOD", "ADTKD-REN", "Other or not known"],
    inheritance: () => "ad",
    about: [
      "ADTKD is a group of inherited kidney conditions in which the kidney's tubules and the tissue around them are slowly damaged. The most common causes are changes in MUC1 and UMOD.",
      "Urine tests are often near normal, with little blood or protein, and kidney function slowly declines over many years. People with ADTKD-UMOD often have high uric acid and gout.",
      "There's no ADTKD-specific medicine yet. Care focuses on kidney health, blood pressure, uric acid and planning for dialysis or transplant when needed.",
    ],
    categories: [
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr", "upcr"] },
      { id: "electrolytes", label: "Electrolytes", charts: ["potassium", "bicarb"] },
      bp,
      { id: "urate", label: "Uric acid and gout", charts: ["urate", "events"] },
    ],
    labels: { potassium: "Serum potassium", bicarb: "Serum bicarbonate (CO2)" },
    events: { title: "Gout flare", chartTitle: "Gout flares", types: ["gout"] },
    meds: [...kidneyCore, "allopurinol", "adtkdTrial", "dialysis", "kidneyTx", "custom"],
    trials: "Autosomal Dominant Tubulointerstitial Kidney Disease",
    pubmed: '("tubulointerstitial kidney disease"[tiab] OR ADTKD[tiab] OR "medullary cystic kidney disease"[tiab])',
    topics: [
      { id: "genes", label: "MUC1 and UMOD", q: "(MUC1[tiab] OR UMOD[tiab] OR uromodulin[tiab] OR mucin[tiab])" },
      { id: "treatment", label: "Treatments", q: "(treatment[tiab] OR therapy[tiab] OR trial[tiab] OR transplant*[tiab])" },
    ],
    orgs: [
      { name: "Wake Forest Rare Inherited Kidney Disease Team", regions: ["us"], color: "#1D5FA8",
        about: "Runs the U.S. ADTKD registry and research studies. Families anywhere in the U.S. can take part, with labs drawn locally.",
        links: [{ label: "Email kidney@wakehealth.edu", href: "mailto:kidney@wakehealth.edu" }] },
      { name: "UK Kidney Association: ADTKD patient information", regions: ["eu", "us"], color: "#1F7A5A",
        about: "Patient information from the UK's rare kidney disease registry (RaDaR).",
        links: [{ label: "Website", href: "https://www.ukkidney.org/rare-renal/patient/autosomal-dominant-tubulointerstitial-kidney-disease-0" }] },
    ],
    sample: {
      profile: { mutation: "MUC1 cytosine insertion (VNTR)", phenotype: "ADTKD-MUC1", birthDate: "1975-06-21", sex: "Female" },
      series: {
        creatinine: [1.35, 1.4, 1.46, 1.52, 1.58, 1.66, 1.73, 1.8, 1.88],
        uacr: [12, 14, 13, 15, 16, 15, 17, 18, 18],
        sbp: [132, 134, 130, 128, 129, 127, 126, 128, 126],
        dbp: [82, 83, 81, 80, 80, 79, 78, 79, 78],
        urate: [7.1, 7.3, 7.4, 7.2, 6.4, 6.2, 6.0, 6.1, 5.9],
      },
      meds: [
        { med: "acei", start: "2019-06-01", startDose: "Lisinopril 10 mg daily" },
        { med: "allopurinol", start: "2021-09-01", startDose: "Allopurinol 100 mg daily" },
      ],
      events: [["gout", 280], ["gout", 90]],
    },
  },
  {
    id: "alstrom",
    name: "Alström syndrome",
    short: "Alström",
    palette: "orange",
    gene: "ALMS1",
    typeLabel: "",
    types: [],
    inheritance: () => "ar",
    about: [
      "Alström syndrome is a rare inherited ciliopathy caused by changes in the ALMS1 gene.",
      "Features often include vision loss from infancy, hearing loss, heart muscle weakness (cardiomyopathy), early obesity, insulin resistance and type 2 diabetes, high triglycerides, and liver and kidney disease over time.",
      "There's no Alström-specific medicine yet. Care is shared across specialists, with regular heart, hearing, breathing, thyroid, blood sugar, liver and kidney checks.",
    ],
    categories: [
      { id: "heart", label: "Heart", charts: ["lvef", "lvedd", "lvmi"] },
      { id: "sugar", label: "Blood sugar and weight", charts: ["hba1c", "weight", "heightCm", "bmi"] },
      { id: "lipids", label: "Lipids", charts: ["tg", "ldl"] },
      { id: "liver", label: "Liver", charts: ["alt", "ast", "ggt"] },
      { id: "kidney", label: "Kidney", charts: ["egfr", "uacr"] },
      { id: "hearing", label: "Hearing (audiology)", charts: ["pta", "hearingL", "hearingR"] },
      { id: "breathing", label: "Breathing", charts: ["fvc", "fev1"] },
      { id: "thyroid", label: "Thyroid", charts: ["tsh", "freeT4", "freeT3"] },
      feel(),
    ],
    meds: ["metformin", "glp1", "insulin", "alstromTrial", "heartFailure", ...kidneyCore, "statin", "fibrate", "levothyroxine", "dialysis", "kidneyTx", "custom"],
    trials: "Alstrom Syndrome",
    pubmed: "(alstrom[tiab] OR alström[tiab])",
    topics: [
      { id: "heart", label: "Heart", q: "(cardiomyopathy[tiab] OR heart[tiab] OR cardiac[tiab])" },
      { id: "metabolic", label: "Metabolism", q: "(diabetes[tiab] OR insulin[tiab] OR obesity[tiab] OR triglyceride*[tiab])" },
    ],
    orgs: [
      { name: "Alström Syndrome International", regions: ["us"], color: "#1D5FA8",
        about: "Resource lists, a family handbook and connections with other families.",
        links: [{ label: "Website", href: "https://www.alstrom.org" }] },
      { name: "Alström Syndrome UK", regions: ["eu", "us"], color: "#1F7A5A",
        about: "Patient-led charity giving personalised support and access to specialist clinics.",
        links: [{ label: "Website", href: "https://www.alstrom.org.uk" }] },
    ],
    sample: {
      profile: { mutation: "c.10775delC, both copies", phenotype: "", birthDate: "2003-04-08", sex: "Male" },
      series: {
        lvef: [44, 46, 48, 50, 52, 53, 55, 54, 55],
        heightCm: [170, 173, 175, 176, 177, 177, 177, 177, 177],
        hba1c: [7.6, 7.9, 8.1, 7.3, 6.9, 6.8, 6.6, 6.7, 6.5],
        weight: [214, 220, 223, 218, 210, 204, 199, 197, 195],
        tg: [420, 460, 480, 360, 300, 260, 240, 230, 220],
        ldl: [112, 115, 118, 108, 98, 92, 88, 86, 84],
        alt: [72, 78, 81, 66, 58, 52, 49, 47, 45],
        ast: [58, 62, 66, 55, 48, 44, 41, 40, 38],
        ggt: [96, 104, 110, 88, 74, 66, 60, 57, 54],
        lvedd: [60, null, 58, null, 56, null, 55, null, 54],
        lvmi: [118, null, 112, null, 106, null, 102, null, 100],
        hlL4000: [45, null, 50, null, 55, null, 55, null, 60],
        hlL8000: [55, null, 60, null, 65, null, 70, null, 70],
        hlR4000: [40, null, 45, null, 50, null, 55, null, 55],
        hlR8000: [50, null, 55, null, 60, null, 65, null, 70],
        fvc: [82, null, 80, null, 79, null, 78, null, 78],
        fev1: [80, null, 78, null, 76, null, 76, null, 75],
        tsh: [5.8, 6.2, 6.6, 4.1, 3.2, 2.8, 2.6, 2.5, 2.4],
        freeT4: [0.92, 0.88, 0.86, 1.05, 1.12, 1.15, 1.16, 1.14, 1.15],
        freeT3: [2.6, 2.5, 2.5, 2.9, 3.0, 3.1, 3.1, 3.0, 3.1],
        creatinine: [0.88, 0.9, 0.92, 0.94, 0.96, 0.98, 1.0, 1.02, 1.04],
        uacr: [40, 44, 49, 42, 36, 33, 30, 31, 29],
      },
      meds: [
        { med: "metformin", start: "2018-05-01", startDose: "500 mg twice daily", doses: [{ date: "2019-08-01", dose: "1000 mg twice daily" }] },
        { med: "glp1", start: "2020-12-01", startDose: "Semaglutide 0.25 mg weekly", doses: [{ date: "2021-04-01", dose: "1 mg weekly" }] },
        { med: "heartFailure", start: "2019-02-01", startDose: "Carvedilol 3.125 mg twice daily", doses: [{ date: "2020-01-01", dose: "6.25 mg twice daily" }] },
        { med: "fibrate", start: "2021-01-15", startDose: "Fenofibrate 145 mg daily" },
        { med: "levothyroxine", start: "2021-03-01", startDose: "Levothyroxine 50 mcg daily" },
      ],
    },
  },
  {
    id: "gaucher",
    name: "Gaucher disease",
    short: "Gaucher",
    palette: "slate",
    gene: "GBA1",
    typeLabel: "Type",
    types: ["Type 1", "Type 2", "Type 3"],
    inheritance: () => "ar",
    carrier: {
      label: "Carrier (one copy, no Gaucher symptoms)",
      info: "People with one copy don't have Gaucher disease, but they have a somewhat higher risk of Parkinson's disease.",
    },
    about: [
      "Gaucher disease is an inherited condition in which the enzyme glucocerebrosidase (from the GBA1 gene) doesn't work well, so a fatty substance builds up in cells called macrophages.",
      "Type 1 is the most common and mainly affects the spleen, liver, blood counts and bones, with fatigue and bone pain. Types 2 and 3 also affect the brain.",
      "Treatment is enzyme replacement therapy or substrate reduction therapy. Blood counts, clotting tests, organ size, bone density (DEXA) and markers like lyso-Gb1, chitotriosidase, CCL18, ACE and TRAP help track how well it's working.",
    ],
    categories: [
      { id: "gaucher", label: "Gaucher specific", charts: ["lysoGb1", "chito", "trap", "ace", "ccl18"] },
      { id: "infusions", label: "Infusions", charts: ["infRxn"] },
      { id: "blood", label: "Hematology", charts: ["hgb", "plt", "pt", "ptt", "inr"] },
      { id: "flc", label: "Free light chains", charts: ["kappaFLC", "lambdaFLC", "flcRatio"] },
      { id: "organs", label: "Liver and spleen", charts: ["spleenMN", "liverMN", "alt", "ast"] },
      { id: "bones", label: "Bones and how you feel", charts: ["dexaT", "dexaZ", "symptoms", "events"] },
      { id: "vitamins", label: "Vitamin D", charts: ["vitD"] },
      { id: "daily", label: "Quality of life and mobility", charts: ["qol", "mobility", "wheelchair"] },
      { id: "breathing", label: "Breathing", charts: ["sob"] },
      { id: "seizures", label: "Seizures", charts: ["seizure"] },
    ],
    labels: { pain: "Bone pain (0–10)" },
    // The quick log's pain question is about bone pain here, from 0 (none).
    painScore: { name: "bone pain", prompt: "Bone pain right now, from 0 (none) to 10 (worst)", min: 0 },
    // Extra scores in the quick log.
    scores: [
      { id: "sob", name: "shortness of breath", prompt: "Shortness of breath today, from 1 (none) to 10 (worst)", rgb: "29,95,168" },
      { id: "qol", name: "quality of life", prompt: "Quality of life today, from 0 (worst) to 10 (best)", rgb: "31,122,90", min: 0 },
      { id: "mobility", name: "mobility limitations", prompt: "Mobility limitations today, from 0 (none) to 10 (can't get around)", rgb: "143,90,0", min: 0 },
      WHEELCHAIR_SCORE,
    ],
    eventGroups: [
      { id: "events", title: "Bone crisis", chartTitle: "Bone crises", types: ["boneCrisis"] },
      { id: "seizure", title: "Seizure", chartTitle: "Seizures", types: ["seizure"] },
    ],
    meds: ["imiglucerase", "velaglucerase", "taliglucerase", "eliglustat", "miglustatGD", "gaucherTrial", "bisphosphonate", ...VITAMIN_D_MEDS, ...PREMED_IDS, "custom"],
    infusionLog: true,
    trials: "Gaucher Disease",
    pubmed: '"gaucher disease"[tiab]',
    topics: [
      { id: "treatment", label: "Treatments", q: '(imiglucerase[tiab] OR velaglucerase[tiab] OR taliglucerase[tiab] OR eliglustat[tiab] OR venglustat[tiab] OR "enzyme replacement"[tiab] OR "substrate reduction"[tiab] OR trial[tiab])' },
      { id: "bone", label: "Bones", q: "(bone[tiab] OR skeletal[tiab] OR osteonecrosis[tiab])" },
      { id: "parkinson", label: "Brain and Parkinson's", q: "(parkinson*[tiab] OR neurolog*[tiab] OR \"type 3\"[tiab])" },
    ],
    orgs: [
      { name: "National Gaucher Foundation", regions: ["us"], color: "#1D5FA8",
        about: "U.S. nonprofit offering financial help, education and patient services.",
        links: [{ label: "Website", href: "https://www.gaucherdisease.org" }] },
      { name: "International Gaucher Alliance", regions: ["eu", "us"], color: "#6B4FA0",
        about: "Global alliance of Gaucher patient groups advocating for access to treatment and care.",
        links: [{ label: "Website", href: "https://www.gaucheralliance.org" }] },
      { name: "Gauchers Association", regions: ["eu"], color: "#1F7A5A",
        about: "UK charity offering patient and family support, research funding and clinician education.",
        links: [{ label: "Website", href: "https://www.gaucher.org.uk" }] },
    ],
    sample: {
      // Now on a capsule (eliglustat), so not on infusions.
      profile: { mutation: "N370S (c.1226A>G), both copies", phenotype: "Type 1", birthDate: "1985-01-17", sex: "Female", infusions: "no" },
      series: {
        lysoGb1: [312, 298, 210, 150, 112, 86, 70, 61, 55],
        chito: [8400, 8100, 5600, 3900, 2800, 2100, 1700, 1500, 1350],
        trap: [12.5, 12.1, 9.4, 7.6, 6.5, 5.8, 5.4, 5.1, 4.9],
        ace: [182, 176, 141, 112, 93, 81, 73, 68, 64],
        ccl18: [1120, 1060, 770, 545, 420, 335, 285, 255, 232],
        pt: [13.9, 14.0, 13.3, 12.9, 12.7, 12.5, 12.4, 12.3, 12.3],
        ptt: [36.5, 37.1, 34.8, 33.2, 32.4, 31.6, 31.2, 30.8, 30.6],
        inr: [1.22, 1.24, 1.15, 1.09, 1.06, 1.03, 1.02, 1.01, 1.0],
        dexaT: [-1.9, null, -1.8, null, -1.6, null, -1.5, null, -1.4],
        dexaZ: [-1.7, null, -1.6, null, -1.4, null, -1.3, null, -1.2],
        hgb: [10.2, 10.0, 11.1, 11.8, 12.3, 12.6, 12.8, 12.9, 13.0],
        plt: [72, 68, 88, 104, 118, 126, 131, 136, 140],
        kappaFLC: [31.2, null, 27.5, null, 24.1, null, 21.6, null, 19.8],
        lambdaFLC: [27.4, null, 25.1, null, 22.8, null, 20.9, null, 19.5],
        flcRatio: [1.14, null, 1.1, null, 1.06, null, 1.03, null, 1.02],
        spleenMN: [11.5, null, 8.9, null, 6.2, null, 4.8, null, 4.1],
        liverMN: [1.6, null, 1.4, null, 1.25, null, 1.15, null, 1.1],
        pain: [6, 7, 5, 4, 4, 3, 3, 2, 2],
        fatigue: [8, 8, 6, 5, 5, 4, 4, 3, 3],
      },
      meds: [
        { med: "imiglucerase", start: "2020-01-15", stop: "2023-01-15", startDose: "60 units/kg every 2 weeks", doses: [{ date: "2021-09-01", dose: "45 units/kg every 2 weeks" }] },
        { med: "eliglustat", start: "2023-01-15", startDose: "84 mg twice daily" },
      ],
      events: [["boneCrisis", 310], ["boneCrisis", 140]],
    },
  },
  {
    id: "pompe",
    name: "Pompe disease",
    short: "Pompe",
    palette: "ocean",
    gene: "GAA",
    typeLabel: "Type",
    types: ["Infantile-onset", "Late-onset"],
    inheritance: () => "ar",
    about: [
      "Pompe disease is an inherited condition in which the enzyme acid alpha-glucosidase (from the GAA gene) doesn't work well, so glycogen builds up in muscle cells.",
      "Infantile-onset Pompe affects the heart and muscles in the first months of life. Late-onset Pompe causes slowly worsening weakness of the hip, trunk and breathing muscles, sometimes with fatigue and muscle pain.",
      "Enzyme replacement therapy is the main treatment. Breathing tests (sitting and lying down), walking tests, CK and urine Hex4 help track it.",
    ],
    categories: [
      { id: "pompe", label: "Pompe specific", charts: ["hex4", "ck", "ast", "alt", "rhgaa"] },
      { id: "infusions", label: "Infusions", charts: ["infRxn"] },
      { id: "breathing", label: "Breathing", charts: ["fvc", "fvcSupine", "fev1", "sob", "headache"] },
      { id: "heart", label: "Heart (cardiac)", charts: ["ivs", "lvmi"] },
      { id: "walking", label: "Walking and falls", charts: ["sixMWT", "stairs10", "chairRise", "wheelchair", "events"] },
      { id: "vitamins", label: "Vitamin D", charts: ["vitD"] },
      { id: "qolSec", label: "Quality of life", charts: ["qol"] },
      { id: "hospital", label: "Hospital stays", charts: ["hosp"] },
      { id: "vaccines", label: "Vaccinations", charts: ["vaccines"] },
      feel(),
    ],
    // Extra scores in the quick log, besides pain and fatigue.
    scores: [
      { id: "sob", name: "shortness of breath", prompt: "Shortness of breath today, from 1 (none) to 10 (worst)", rgb: "29,95,168" },
      { id: "qol", name: "quality of life", prompt: "Quality of life today, from 0 (worst) to 10 (best)", rgb: "31,122,90", min: 0 },
      { id: "chairRise", name: "difficulty rising from a chair", prompt: "Difficulty rising from a chair today, from 0 (none) to 10 (can't get up)", rgb: "143,90,0", min: 0 },
      WHEELCHAIR_SCORE,
    ],
    eventGroups: [
      { id: "events", title: "Fall", chartTitle: "Falls", types: ["fall"] },
      { id: "headache", title: "Morning headache today", chartTitle: "Morning headaches", types: ["headacheYes", "headacheNo"], daily: true },
      // Tapping asks what the stay was for before it's saved.
      { id: "hosp", title: "Hospitalization", chartTitle: "Hospitalizations", types: ["hosp"], askNote: "What was the hospitalization for?" },
    ],
    labels: { alt: "ALT (liver and muscle enzyme)" },
    meds: ["alglucosidase", "avalglucosidase", "cipaglucosidase", "pompeTrial", "niv", ...VITAMIN_D_MEDS, ...PREMED_IDS, "custom"],
    infusionLog: true,
    trials: "Pompe Disease",
    pubmed: '("pompe disease"[tiab] OR "acid maltase deficiency"[tiab] OR "glycogen storage disease type II"[tiab])',
    topics: [
      { id: "treatment", label: "Treatments", q: '(alglucosidase[tiab] OR avalglucosidase[tiab] OR cipaglucosidase[tiab] OR "enzyme replacement"[tiab] OR "gene therapy"[tiab] OR trial[tiab])' },
      { id: "late", label: "Late-onset", q: '("late-onset"[tiab] OR LOPD[tiab] OR adult*[tiab])' },
      { id: "breathing", label: "Breathing", q: "(respiratory[tiab] OR ventilat*[tiab] OR FVC[tiab] OR diaphragm*[tiab])" },
    ],
    orgs: [
      { name: "Acid Maltase Deficiency Association (AMDA)", regions: ["us"], color: "#1D5FA8",
        about: "U.S. association funding research, with webinars, registries and emergency medical information.",
        links: [{ label: "Website", href: "https://amda-pompe.org" }] },
      { name: "International Pompe Association", regions: ["eu", "us"], color: "#6B4FA0",
        about: "Federation of more than 50 Pompe patient groups worldwide.",
        links: [{ label: "Website", href: "https://www.worldpompe.org" }] },
      { name: "United Pompe Foundation", regions: ["us"], color: "#1F7A5A",
        about: "Financial help with medical and related costs.",
        links: [{ label: "Website", href: "https://unitedpompe.com" }] },
    ],
    sample: {
      profile: { mutation: "GAA c.-32-13T>G and c.525delT", phenotype: "Late-onset", birthDate: "1975-10-03", sex: "Male" },
      series: {
        hex4: [9.8, 10.4, 6.1, 4.9, 4.4, 4.1, 3.8, 3.9, 3.7],
        ck: [980, 1040, 720, 610, 580, 560, 540, 550, 530],
        ast: [88, 92, 70, 62, 60, 58, 56, 57, 55],
        alt: [104, 110, 82, 74, 70, 68, 66, 66, 64],
        fvc: [74, 72, 73, 73, 72, 72, 71, 72, 71],
        fvcSupine: [61, 58, 60, 60, 59, 59, 58, 59, 58],
        sixMWT: [412, 398, 430, 441, 447, 450, 448, 452, 450],
        fev1: [70, 68, 69, 69, 68, 68, 67, 68, 67],
        sob: [6, 6, 5, 5, 5, 4, 3, 3, 3],
        rhgaa: [null, 800, 1600, 3200, 1600, 1600, 800, 800, 400],
        ivs: [10, null, 10, null, 11, null, 10, null, 10],
        lvmi: [86, null, 88, null, 90, null, 87, null, 86],
        fatigue: [7, 7, 6, 5, 5, 5, 4, 4, 4],
        pain: [4, 4, 3, 3, 3, 3, 2, 2, 2],
      },
      meds: [
        { med: "alglucosidase", start: "2019-12-01", stop: "2022-03-01", startDose: "20 mg/kg every 2 weeks" },
        { med: "avalglucosidase", start: "2022-03-01", startDose: "20 mg/kg every 2 weeks" },
        { med: "niv", start: "2023-09-01", startDose: "BiPAP at night" },
      ],
      // Reactions after the switch to Nexviazyme: date, score, premedications, minutes the infusion ran.
      infusions: [["2022-03-15", 6, "apap,benadryl", 240], ["2022-03-29", 5, "apap,benadryl", 300],
        ["2022-04-12", 3, "apap,benadryl,pepcid", 360], ["2022-05-10", 1, "apap,benadryl,pepcid", 360]],
      events: [["fall", 330], ["fall", 200], ["fall", 75],
        ["headacheYes", 340], ["headacheYes", 310], ["headacheYes", 290], ["headacheNo", 270], ["headacheYes", 240],
        ["headacheNo", 180], ["headacheNo", 120], ["headacheYes", 95], ["headacheNo", 60], ["headacheNo", 30], ["headacheNo", 8]],
    },
  },
  {
    id: "mps",
    name: "Mucopolysaccharidosis (MPS)",
    short: "MPS",
    palette: "purple",
    gene: "",
    geneHint: "for example IDUA, IDS or GALNS",
    typeLabel: "Type",
    types: ["MPS I (Hurler, Hurler-Scheie, Scheie)", "MPS II (Hunter)", "MPS IIIA (Sanfilippo A)", "MPS IIIB (Sanfilippo B)", "MPS IIIC or IIID (Sanfilippo C or D)", "MPS IVA (Morquio A)", "MPS VI (Maroteaux-Lamy)", "MPS VII (Sly)"],
    inheritance: (type) => (/MPS II \(/.test(type) ? "xlr" : type ? "ar" : "mixed"),
    about: [
      "The mucopolysaccharidoses are inherited conditions in which one of the enzymes that break down glycosaminoglycans (GAGs) is missing, so GAGs build up throughout the body. Each type is caused by a different enzyme and gene.",
      "Depending on the type, MPS can affect the joints and bones, growth, heart valves, breathing and airway, hearing, vision, liver and spleen, and in some types learning and behavior.",
      "Treatments depend on the type and include enzyme replacement therapy, stem cell transplant for some children with MPS I, and newer brain-targeted and gene therapies.",
    ],
    categories: [
      { id: "mps", label: "MPS specific", charts: ["ugag"] },
      { id: "heart", label: "Heart (cardiac)", charts: ["lvef"] },
      { id: "breathing", label: "Breathing", charts: ["fvc", "fvcSupine", "fev1", "sob"] },
      { id: "walking", label: "Walking, joints and falls", charts: ["sixMWT", "stiffness", "events"] },
      { id: "hearing", label: "Hearing (audiology)", charts: ["pta", "hearingL", "hearingR"] },
      { id: "growth", label: "Growth", charts: ["heightCm", "weight"] },
      { id: "organs", label: "Liver and spleen", charts: ["liverMN", "spleenMN"] },
      { id: "seizures", label: "Seizures", charts: ["seizure"] },
      feel(),
    ],
    // Extra scores in the quick log, besides pain and fatigue.
    scores: [
      { id: "stiffness", name: "joint stiffness", prompt: "Joint stiffness today, from 0 (none) to 10 (worst)", rgb: "107,63,160", min: 0 },
      { id: "sob", name: "shortness of breath", prompt: "Shortness of breath today, from 1 (none) to 10 (worst)", rgb: "29,95,168" },
    ],
    eventGroups: [
      { id: "events", title: "Fall", chartTitle: "Falls", types: ["fall"] },
      { id: "seizure", title: "Seizure", chartTitle: "Seizures", types: ["seizure"] },
    ],
    meds: ["laronidase", "idursulfase", "tividenofusp", "ux111", "elosulfase", "galsulfase", "vestronidase", "hsct", "mpsTrial", "custom"],
    trials: "Mucopolysaccharidoses",
    pubmed: "(mucopolysaccharidosis[tiab] OR mucopolysaccharidoses[tiab])",
    topics: [
      { id: "treatment", label: "Treatments", q: '("enzyme replacement"[tiab] OR "gene therapy"[tiab] OR transplant*[tiab] OR laronidase[tiab] OR idursulfase[tiab] OR elosulfase[tiab] OR galsulfase[tiab] OR trial[tiab])' },
      { id: "brain", label: "Brain and development", q: "(neurocognitive[tiab] OR cognitive[tiab] OR brain[tiab] OR Sanfilippo[tiab])" },
      { id: "bones", label: "Bones and joints", q: "(skeletal[tiab] OR bone[tiab] OR joint*[tiab] OR orthopedic[tiab])" },
    ],
    orgs: [
      { name: "National MPS Society", regions: ["us"], color: "#6B3FA0",
        about: "U.S. society offering support, research funding and advocacy for families affected by MPS and ML.",
        links: [{ label: "Website", href: "https://mpssociety.org" }] },
      { name: "MPS Society (UK)", regions: ["eu", "us"], color: "#1D5FA8",
        about: "UK charity giving professional support to people with MPS and related conditions and their families.",
        links: [{ label: "Website", href: "https://www.mpssociety.org.uk" }] },
    ],
    sample: {
      profile: { mutation: "IDUA c.266G>A (p.Arg89Gln) and c.1205G>A (p.Trp402*)", phenotype: "MPS I (Hurler, Hurler-Scheie, Scheie)", birthDate: "2012-07-07", sex: "Female" },
      series: {
        ugag: [38, 41, 22, 15, 12, 11, 10, 10, 9],
        sixMWT: [310, 305, 330, 352, 368, 380, 392, 398, 405],
        fvc: [68, 67, 70, 72, 73, 74, 74, 75, 75],
        heightCm: [112, 115, 119, 123, 126, 130, 134, 137, 140],
        weight: [44, 47, 50, 54, 58, 62, 67, 71, 75],
        liverMN: [1.8, null, 1.5, null, 1.3, null, 1.2, null, 1.15],
        spleenMN: [2.6, null, 2.0, null, 1.7, null, 1.5, null, 1.4],
        pain: [5, 5, 4, 4, 3, 3, 3, 2, 2],
        fatigue: [6, 6, 5, 5, 4, 4, 4, 3, 3],
      },
      meds: [{ med: "laronidase", start: "2020-01-10", startDose: "0.58 mg/kg weekly" }],
    },
  },
  // ---------- Not released: beta only (see BETA at the top of this file) ----------
  ...(BETA ? [{
    id: "igan",
    name: "IgA nephropathy",
    short: "IgAN",
    // Not released: only in the beta, where it is listed with a "Not released" label.
    released: false,
    // Not a genetic condition: no gene variant questions and no inheritance section.
    genetic: false,
    palette: "blue",
    gene: "",
    typeLabel: "Type",
    types: ["Primary", "Secondary"],
    inheritance: () => "none",
    // The treatment list names more examples for this condition.
    medNames: {
      acei: "ACE inhibitor (lisinopril, enalapril, ramipril)",
      arb: "Angiotensin receptor blocker (losartan, irbesartan, valsartan, telmisartan, olmesartan)",
    },
    // One-time facts kept in the profile (all optional), under "Biopsy and diagnosis".
    profileFields: {
      title: "Biopsy and diagnosis",
      fields: [
        { id: "biopsyDate", label: "Kidney biopsy date", kind: "date" },
        { id: "mest", label: "Oxford MEST-C score (from the biopsy report)", kind: "scores",
          parts: [{ id: "mestM", label: "M", max: 1 }, { id: "mestE", label: "E", max: 1 }, { id: "mestS", label: "S", max: 1 },
            { id: "mestT", label: "T", max: 2 }, { id: "mestC", label: "C", max: 2 }] },
        { id: "hsp", label: "History of IgA vasculitis (HSP)", kind: "yesno" },
        { id: "dxDate", label: "Date of diagnosis", kind: "date" },
        { id: "dxAge", label: "Or age at diagnosis", kind: "age" },
        { id: "dialysis", label: "On dialysis", kind: "yesno", then: { id: "dialysisDate", label: "Dialysis start date", kind: "date" } },
      ],
    },
    about: [
      "IgA nephropathy (also called Berger's disease) is a kidney disease. IgA is an antibody that normally helps fight infections. In IgA nephropathy, an abnormal form of IgA builds up in the kidney's tiny filters (glomeruli). This causes inflammation and can slowly damage the kidneys. It is one of the most common causes of kidney inflammation worldwide.",
      {
        heading: "Types of IgA disease",
        items: [
          { term: "Primary IgA nephropathy.", text: "The disease starts on its own, without another illness causing it. This is the most common type." },
          { term: "Secondary IgA nephropathy.", text: "IgA builds up in the kidneys because of another condition, such as liver disease, inflammatory bowel disease, celiac disease, some infections (like HIV or hepatitis), or other autoimmune diseases. Treating the other condition is part of care." },
          { term: "IgA vasculitis (also called Henoch-Schönlein purpura or HSP).", text: "IgA affects small blood vessels throughout the body. It can cause a raised purple rash (often on the legs), joint pain, and stomach pain. It is more common in children. Some people with IgA vasculitis also have kidney involvement." },
          { term: "How it behaves over time.", text: "Some people have mild, stable disease for many years. Others have progressive disease, where kidney function slowly declines and can lead to kidney failure. Protein in the urine, blood pressure, kidney function, and biopsy findings help your doctor estimate your risk." },
        ],
        outro: "This app focuses on IgA disease that involves the kidneys: primary or secondary IgA nephropathy, and IgA vasculitis with kidney involvement. It is not designed for IgA vasculitis that only affects the skin, joints, or gut.",
      },
      {
        heading: "Common signs",
        items: [
          { term: "", text: "Blood in the urine, sometimes visible (tea- or cola-colored), often right after a cold or sore throat" },
          { term: "", text: "Blood or protein in the urine found on a routine test" },
          { term: "", text: "Foamy urine" },
          { term: "", text: "Swelling in the legs or face" },
          { term: "", text: "High blood pressure" },
        ],
        outro: "Many people have no symptoms at all.",
      },
      {
        heading: "How it is diagnosed",
        intro: "A kidney biopsy is the only way to confirm IgA nephropathy. The biopsy report may include an \"Oxford MEST-C score,\" which describes the changes seen and helps estimate risk.",
      },
      {
        heading: "What doctors watch",
        items: [
          { term: "Protein in the urine (UPCR or UACR).", text: "One of the most important numbers. Lowering it is a main goal of treatment." },
          { term: "Kidney function (creatinine and eGFR).", text: "How well the kidneys filter, and how fast it is changing over time." },
          { term: "Blood pressure.", text: "Keeping it controlled protects the kidneys." },
          { term: "Blood in the urine.", text: "A sign of ongoing inflammation." },
        ],
      },
      {
        heading: "Treatment overview",
        intro: "Treatment usually works in two ways:",
        items: [
          { term: "Protecting the kidneys.", text: "Blood pressure control and medicines that lower protein in the urine (ACE inhibitors or ARBs, SGLT2 inhibitors, sparsentan, atrasentan)." },
          { term: "Treating the immune cause.", text: "Medicines that reduce harmful IgA or calm the immune and complement systems (targeted-release budesonide, iptacopan, ravulizumab, sibeprenlimab, atacicept, and in some cases steroids or mycophenolate)." },
        ],
        outro: "Your kidney doctor will choose a plan based on your risk, your test results and your other health conditions. Lifestyle steps (not smoking, limiting salt, staying active and keeping a healthy weight) also help.",
      },
      {
        heading: "Learn more",
        links: [{ label: "KDIGO 2025 Clinical Practice Guideline for the Management of IgA Nephropathy and IgA Vasculitis",
          href: "https://kdigo.org/guidelines/iga-nephropathy/", note: "Written for doctors; may be technical" }],
      },
    ],
    categories: [
      { id: "kidney", label: "Kidney", charts: ["egfr", "creatinine", "cysC", "upcr", "uacr", "urbc", "ublood", "hematuria", "bun"] },
      bp,
      { id: "labs", label: "Other labs", charts: ["alb", "hgb", "urate", "ldl", "hba1c", "glucose"] },
      // Shown once the latest eGFR is below 30. If eGFR rises again, results already saved stay, folded up.
      { id: "mbd", label: "Bone and mineral labs", charts: ["calcium", "phos", "pth", "vitD"], egfrBelow: 30 },
      { id: "daily", label: "Symptoms and infections", charts: ["iganSx", "infection"] },
      // Each of these shows only while a medicine that opens it is being taken (see `opens` in MEDS_EXTRA and
      // `whenMeds` below). After the medicine is stopped, saved results stay, folded up and named with the medicine.
      { id: "medLinked", label: "Linked to your medicines", medLinked: true,
        charts: ["ast", "alt", "inr", "bili", "igg", "wbc", "plt", "potassium", "sodium", "vaccines", "eyeVisits", "uti", "medDiarrhea", "infusions", "injections"] },
    ],
    vitalsExtra: ["heightCm"],
    // toggle: a yes/no asked before saving; "yes" saves the second type. askNote: a note typed before saving.
    eventGroups: [
      { id: "hematuria", title: "Visible blood in urine today", chartTitle: "Days with visible blood in urine", types: ["hematuria", "hematuriaInf"], daily: true,
        toggle: "After a cold, sore throat or infection?" },
      { id: "iganSx", title: "Symptoms today", chartTitle: "Symptom days", types: ["foamy", "swelling", "flankPain", "headache", "dizzy"], perTypeDaily: true },
      { id: "infection", title: "Infection", chartTitle: "Infections", types: ["infection", "infectionFever"],
        toggle: "Did you have a fever?", askNote: "What kind of infection? (optional)" },
      { id: "uti", title: "Urinary tract infection (UTI)", chartTitle: "Urinary tract infections", types: ["uti"], whenMeds: ["sglt2"] },
      { id: "medDiarrhea", title: "Diarrhea today", chartTitle: "Days with diarrhea", types: ["diarrhea"], daily: true, whenMeds: ["mycophenolate"] },
      { id: "infusions", title: "Infusion today", chartTitle: "Infusions", types: ["infusionGiven"], daily: true, whenMeds: ["ravulizumab"] },
      { id: "injections", title: "Injection today", chartTitle: "Injections", types: ["injectionGiven"], daily: true, whenMeds: ["sibeprenlimab", "atacicept"] },
    ],
    // A quick log button that opens the Add page at the blood pressure boxes.
    quickBP: true,
    meds: [...kidneyCore, "sparsentan", "atrasentan", "tarpeyo", "iptacopan", "ravulizumab", "sibeprenlimab", "atacicept", "iganTrial",
      "steroid", "mycophenolate", "hcq", "mra", "diuretic", "statin", "fishOil", "custom"],
    trials: "IgA Nephropathy",
    pubmed: '("iga nephropathy"[tiab] OR "iga vasculitis"[tiab])',
    topics: [
      { id: "treatment", label: "Treatments", q: "(treatment[tiab] OR therapy[tiab] OR trial[tiab] OR inhibitor*[tiab])" },
      { id: "kidney", label: "Kidney", q: "(proteinuria[tiab] OR hematuria[tiab] OR GFR[tiab] OR \"kidney failure\"[tiab])" },
    ],
    orgs: [],
    sample: {
      profile: { mutation: "", phenotype: "Primary", birthDate: "1988-02-20", sex: "Female",
        extra: { biopsyDate: "2019-02-12", mestM: "1", mestE: "0", mestS: "1", mestT: "0", mestC: "0", hsp: "no", dxDate: "2019-02-20", dialysis: "no" } },
      series: {
        creatinine: [1.05, 1.1, 1.12, 1.2, 1.24, 1.22, 1.2, 1.21, 1.19],
        upcr: [1900, 1750, 1500, 1300, 1150, 800, 520, 410, 360],
        uacr: [1300, 1200, 1020, 880, 760, 520, 330, 260, 220],
        urbc: [25, 30, 18, 15, 12, 8, 6, 5, 4],
        bun: [18, 19, 20, 22, 23, 22, 21, 21, 20],
        alb: [3.6, 3.7, 3.8, 3.9, 4.0, 4.1, 4.2, 4.2, 4.3],
        hgb: [12.8, 12.6, 12.7, 12.5, 12.4, 12.6, 12.8, 12.9, 13.0],
        ldl: [132, 128, 124, 118, 110, 96, 90, 88, 85],
        sbp: [142, 138, 134, 130, 128, 124, 122, 120, 119],
        dbp: [90, 88, 86, 82, 80, 78, 76, 76, 75],
        weight: [148, 149, 150, 151, 150, 149, 148, 148, 147],
        alt: [null, null, null, null, null, 22, 24, 21, 23],
        ast: [null, null, null, null, null, 20, 22, 19, 21],
      },
      meds: [
        { med: "arb", start: "2019-03-15", startDose: "Losartan 50 mg daily", doses: [{ date: "2019-12-01", dose: "100 mg daily" }], stop: "2022-08-20" },
        { med: "sglt2", start: "2021-06-01", customName: "Dapagliflozin", startDose: "10 mg daily" },
        { med: "sparsentan", start: "2022-09-01", startDose: "200 mg daily", doses: [{ date: "2022-09-20", dose: "400 mg daily" }] },
        { med: "statin", start: "2022-01-15", customName: "Atorvastatin", startDose: "10 mg daily" },
      ],
      events: [["hematuriaInf", 320], ["hematuria", 250], ["foamy", 200], ["foamy", 150], ["headache", 120], ["infection", 100], ["swelling", 60], ["foamy", 30], ["hematuriaInf", 14]],
    },
  }] : []),
];

// Every tracker starts with a Vitals section: blood pressure (top and bottom numbers), heart rate and weight. These
// charts move here from any other section that had them, so each chart appears only once. The top (systolic) and
// bottom (diastolic) numbers are entered as two fields under Add, and drawn together on one Blood pressure graph on
// Trends (the "sbp" chart; the bottom number's line can be hidden under "Graph options").
const VITALS = ["sbp", "dbp", "hr", "weight"];
for (const c of CONDITIONS) {
  // vitalsExtra: more charts for this condition's Vitals section (like height).
  const vitals = [...VITALS, ...(c.vitalsExtra || [])];
  c.categories = [
    { id: "vitals", label: "Vitals", charts: vitals },
    ...c.categories.map((cat) => ({
      ...cat,
      label: cat.label === "Weight and hunger" ? "Hunger" : cat.label === "Blood sugar and weight" && cat.id === "sugar" ? "Blood sugar and BMI" : cat.label,
      charts: cat.charts.filter((k) => !vitals.includes(k)),
    })).filter((cat) => cat.charts.length),
  ];
}

// Every condition offers the blood pressure medicine classes under Treatments, just before "Other medicine".
export const BP_MEDS = ["acei", "arb", "ccb", "betaBlocker", "alphaBlocker", "diuretic", "mra", "alpha2", "vasodilator"];
for (const c of CONDITIONS) {
  const add = BP_MEDS.filter((id) => !c.meds.includes(id));
  const at = c.meds.indexOf("custom");
  c.meds = at < 0 ? [...c.meds, ...add] : [...c.meds.slice(0, at), ...add, ...c.meds.slice(at)];
}

export const CONDITION_IDS = CONDITIONS.map((c) => c.id);
export const DEFAULT_CONDITION = "fabry";

// Sample relatives for the family testing list, by inheritance pattern.
export const SAMPLE_FAMILIES = {
  xl: [
    { id: "f1", name: "Linda", relation: "mother", sex: "Female", status: "positive", tested: "2019-08-20", notes: "Followed by her own specialist" },
    { id: "f2", name: "Karen", relation: "sister", sex: "Female", status: "untested", tested: "", notes: "" },
    { id: "f3", name: "Mark", relation: "brother", sex: "Male", status: "negative", tested: "2019-09-12", notes: "" },
    { id: "f4", name: "Emma", relation: "daughter", sex: "Female", status: "positive", tested: "2020-02-03", notes: "" },
    { id: "f5", name: "Sam", relation: "son", sex: "Male", status: "unknown", tested: "", notes: "" },
  ],
  xlr: [
    { id: "f1", name: "Linda", relation: "mother", sex: "Female", status: "carrier", tested: "2019-08-20", notes: "" },
    { id: "f2", name: "Karen", relation: "sister", sex: "Female", status: "untested", tested: "", notes: "" },
    { id: "f3", name: "Mark", relation: "brother", sex: "Male", status: "negative", tested: "2019-09-12", notes: "" },
    { id: "f4", name: "Uncle Jim", relation: "uncle", sex: "Male", status: "unknown", tested: "", notes: "Mother's brother" },
  ],
  ar: [
    { id: "f1", name: "Linda", relation: "mother", sex: "Female", status: "carrier", tested: "2019-08-20", notes: "" },
    { id: "f2", name: "Tom", relation: "father", sex: "Male", status: "carrier", tested: "2019-08-20", notes: "" },
    { id: "f3", name: "Karen", relation: "sister", sex: "Female", status: "untested", tested: "", notes: "" },
    { id: "f4", name: "Mark", relation: "brother", sex: "Male", status: "negative", tested: "2019-09-12", notes: "" },
  ],
  ad: [
    { id: "f1", name: "Tom", relation: "father", sex: "Male", status: "positive", tested: "2019-08-20", notes: "On dialysis since 2015" },
    { id: "f2", name: "Linda", relation: "mother", sex: "Female", status: "negative", tested: "2019-08-20", notes: "" },
    { id: "f3", name: "Karen", relation: "sister", sex: "Female", status: "untested", tested: "", notes: "" },
    { id: "f4", name: "Emma", relation: "daughter", sex: "Female", status: "unknown", tested: "", notes: "" },
  ],
};
