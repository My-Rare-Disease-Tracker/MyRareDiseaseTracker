// Importing medicines: from a photo or PDF of a medication list, from Apple Health's Medications, and from a health
// record (Epic MyChart). Pure functions with no app state, so they can be tested on their own
// (see test/medImport.test.mjs).
//
// Import only ever ADDS medicines. Nothing here changes, stops or removes a medicine already in the record. A medicine
// that looks like one already in the list is flagged ("Already in your list") and left unticked, so the patient
// decides. Start dates are never guessed from a photo, a PDF or Apple Health: the patient adds them. A health record
// suggests a start date (its first order of that medicine), which the patient checks before it is saved.
//
// A found medicine is a "candidate":
//   { key, name, dose, freq, from: "photo" | "pdf" | "health" | "epic", srcName,
//     med, customName, generic,            which of the app's medicines it is (see matchMed)
//     start, doses: [{ date, dose, freq }]  health record only: suggested start and dose changes
//     existing: { id, name } | null }       a medicine already in the list that it looks like

import { perDayFromText } from "./dose.js";
import { namesLabOnly, labNameAt, foldText } from "./labText.js";

// ---------- Names ----------
// Names the app knows, for each of its own medicines. A brand is written "brand=generic". A name with no "=" is
// offered exactly as it is written on the page: one entry can hold several different medicines (tramadol and
// oxycodone, tacrolimus and cyclosporine, "magnesium" and "magnesium oxide"), and no word is ever added to a name.
// A class of medicines (like ACE inhibitors) gets its examples from the app (see buildMedIndex), with these brands.
export const MED_ALIASES = {
  migalastat: ["migalastat", "galafold=migalastat"],
  agala: ["agalsidase alfa", "replagal=agalsidase alfa"],
  agalb: ["agalsidase beta", "fabrazyme=agalsidase beta"],
  pegun: ["pegunigalsidase alfa", "elfabrio=pegunigalsidase alfa"],
  gabapentin: ["gabapentin", "neurontin=gabapentin", "gralise=gabapentin"],
  pregabalin: ["pregabalin", "lyrica=pregabalin"],
  carbamazepine: ["carbamazepine", "tegretol=carbamazepine", "carbatrol=carbamazepine", "epitol=carbamazepine"],
  amitriptyline: ["amitriptyline", "elavil=amitriptyline"],
  opioid: ["oxycodone", "hydrocodone", "morphine", "tramadol", "codeine", "hydromorphone", "fentanyl", "tapentadol",
    "methadone", "percocet", "norco", "vicodin", "oxycontin=oxycodone", "ultram=tramadol", "dilaudid=hydromorphone",
    "nucynta=tapentadol"],
  linaclotide: ["linaclotide", "linzess=linaclotide"],
  furosemide: ["furosemide", "lasix=furosemide"],
  agalEnzyme: ["beano"],
  cysteamineIR: ["cystagon"],
  cysteamineDR: ["procysbi"],
  cysteamineEye: ["cystaran", "cystadrops"],
  potassiumSupp: ["potassium chloride", "klor con=potassium chloride", "k dur=potassium chloride", "klor-con=potassium chloride"],
  bicarbSupp: ["sodium bicarbonate", "bicitra"],
  phosSupp: ["k phos", "phospha", "neutra phos", "potassium phosphate", "sodium phosphate"],
  growthHormone: ["somatropin", "genotropin=somatropin", "norditropin=somatropin", "humatrope=somatropin",
    "omnitrope=somatropin", "saizen=somatropin", "nutropin=somatropin"],
  levothyroxine: ["levothyroxine", "synthroid=levothyroxine", "levoxyl=levothyroxine", "unithroid=levothyroxine",
    "euthyrox=levothyroxine", "tirosint=levothyroxine"],
  levocarnitine: ["levocarnitine", "carnitor=levocarnitine"],
  burosumab: ["burosumab", "crysvita=burosumab"],
  activeVitD: ["calcitriol", "rocaltrol=calcitriol", "alfacalcidol", "one alpha=alfacalcidol", "paricalcitol",
    "zemplar=paricalcitol", "doxercalciferol", "hectorol=doxercalciferol"],
  cinacalcet: ["cinacalcet", "sensipar=cinacalcet"],
  setmelanotide: ["setmelanotide", "imcivree=setmelanotide"],
  metformin: ["metformin", "glucophage=metformin", "glumetza=metformin", "fortamet=metformin"],
  glp1: ["semaglutide", "ozempic=semaglutide", "wegovy=semaglutide", "rybelsus=semaglutide", "tirzepatide",
    "mounjaro=tirzepatide", "zepbound=tirzepatide", "liraglutide", "victoza=liraglutide", "saxenda=liraglutide", "dulaglutide",
    "trulicity=dulaglutide", "exenatide", "byetta=exenatide", "bydureon=exenatide"],
  insulin: ["insulin", "lantus", "humalog", "novolog", "basaglar", "tresiba", "levemir", "toujeo", "humulin", "novolin",
    "semglee", "admelog", "fiasp", "lyumjev"],
  sulfonylurea: ["gliclazide", "glipizide", "glucotrol=glipizide", "glimepiride", "amaryl=glimepiride", "glyburide",
    "diabeta=glyburide", "glynase=glyburide"],
  magnesiumSupp: ["magnesium oxide", "mag ox=magnesium oxide", "magnesium chloride", "slow mag=magnesium chloride", "magnesium"],
  allopurinol: ["allopurinol", "zyloprim=allopurinol", "febuxostat", "uloric=febuxostat"],
  lumasiran: ["lumasiran", "oxlumo=lumasiran"],
  nedosiran: ["nedosiran", "rivfloza=nedosiran"],
  pyridoxine: ["pyridoxine", "vitamin b6"],
  citrate: ["potassium citrate", "urocit k=potassium citrate", "sodium citrate"],
  fibrate: ["fenofibrate", "tricor=fenofibrate", "trilipix", "gemfibrozil", "lopid=gemfibrozil"],
  heartFailure: ["sacubitril", "entresto"],
  imiglucerase: ["imiglucerase", "cerezyme=imiglucerase"],
  velaglucerase: ["velaglucerase", "vpriv=velaglucerase"],
  taliglucerase: ["taliglucerase", "elelyso=taliglucerase"],
  eliglustat: ["eliglustat", "cerdelga=eliglustat"],
  miglustatGD: ["zavesca"],
  bisphosphonate: ["alendronate", "fosamax=alendronate", "risedronate", "actonel=risedronate", "atelvia=risedronate",
    "ibandronate", "boniva=ibandronate", "zoledronic acid", "reclast=zoledronic acid", "zometa=zoledronic acid"],
  vitD3: ["cholecalciferol", "vitamin d3"],
  vitD2: ["ergocalciferol", "vitamin d2", "drisdol=ergocalciferol"],
  calcifediol: ["calcifediol", "rayaldee=calcifediol"],
  calciumVitD: ["calcium with vitamin d", "calcium vitamin d", "os cal", "caltrate"],
  alglucosidase: ["alglucosidase", "lumizyme=alglucosidase", "myozyme=alglucosidase"],
  avalglucosidase: ["avalglucosidase", "nexviazyme=avalglucosidase", "nexviadyme=avalglucosidase"],
  cipaglucosidase: ["cipaglucosidase", "pombiliti=cipaglucosidase", "opfolda=cipaglucosidase"],
  laronidase: ["laronidase", "aldurazyme=laronidase"],
  idursulfase: ["idursulfase", "elaprase=idursulfase"],
  tividenofusp: ["tividenofusp", "avlayah=tividenofusp"],
  elosulfase: ["elosulfase", "vimizim=elosulfase"],
  galsulfase: ["galsulfase", "naglazyme=galsulfase"],
  vestronidase: ["vestronidase", "mepsevii=vestronidase"],
  sparsentan: ["sparsentan", "filspari=sparsentan"],
  atrasentan: ["atrasentan", "vanrafia=atrasentan"],
  tarpeyo: ["tarpeyo"],
  iptacopan: ["iptacopan", "fabhalta=iptacopan"],
  ravulizumab: ["ravulizumab", "ultomiris=ravulizumab"],
  sibeprenlimab: ["sibeprenlimab", "voyxact=sibeprenlimab"],
  atacicept: ["atacicept", "trutakna=atacicept"],
  mycophenolate: ["mycophenolate", "cellcept=mycophenolate", "myfortic=mycophenolate"],
  hcq: ["hydroxychloroquine", "plaquenil=hydroxychloroquine"],
  fishOil: ["fish oil", "omega 3", "lovaza", "icosapent", "vascepa=icosapent"],
  inebilizumab: ["inebilizumab", "uplizna=inebilizumab"],
  tolvaptan: ["tolvaptan", "jynarque=tolvaptan", "jinarc=tolvaptan", "samsca=tolvaptan"],
  pegcetacoplan: ["pegcetacoplan", "empaveli=pegcetacoplan"],
  eculizumab: ["eculizumab", "soliris=eculizumab"],
  tiopronin: ["tiopronin", "thiola=tiopronin"],
  penicillamine: ["penicillamine", "cuprimine=penicillamine", "depen=penicillamine"],
  indomethacin: ["indomethacin", "indocin=indomethacin"],
  fludrocortisone: ["fludrocortisone", "florinef=fludrocortisone"],
  eltrombopag: ["eltrombopag", "promacta=eltrombopag", "revolade=eltrombopag"],
  rituximab: ["rituximab", "rituxan=rituximab", "truxima=rituximab", "ruxience=rituximab", "riabni=rituximab"],
  azathioprine: ["azathioprine", "imuran=azathioprine"],
  cni: ["tacrolimus", "prograf=tacrolimus", "envarsus=tacrolimus", "astagraf=tacrolimus", "cyclosporine", "ciclosporin",
    "neoral=cyclosporine", "sandimmune=cyclosporine", "gengraf=cyclosporine"],
  epo: ["epoetin", "epogen=epoetin", "procrit=epoetin", "retacrit=epoetin", "darbepoetin", "aranesp=darbepoetin", "mircera"],
  calciumSupp: ["calcium carbonate", "tums=calcium carbonate", "calcium citrate", "citracal=calcium citrate"],
};
// Brand names for the examples in a class's "Which one?" list (the example itself is matched as written).
export const CLASS_BRANDS = {
  lisinopril: ["zestril", "prinivil", "qbrelis"], enalapril: ["vasotec"], ramipril: ["altace"], benazepril: ["lotensin"],
  captopril: ["capoten"], perindopril: ["aceon", "coversyl"], quinapril: ["accupril"], fosinopril: ["monopril"],
  losartan: ["cozaar"], valsartan: ["diovan"], irbesartan: ["avapro"], olmesartan: ["benicar"], telmisartan: ["micardis"],
  candesartan: ["atacand"], azilsartan: ["edarbi"],
  amlodipine: ["norvasc", "katerzia"], nifedipine: ["procardia", "adalat"], diltiazem: ["cardizem", "tiazac"],
  verapamil: ["calan", "verelan"], felodipine: ["plendil"], nicardipine: ["cardene"], isradipine: ["dynacirc"],
  metoprolol: ["lopressor", "toprol"], carvedilol: ["coreg"], atenolol: ["tenormin"], bisoprolol: ["zebeta"],
  labetalol: ["trandate"], nebivolol: ["bystolic"], propranolol: ["inderal"], nadolol: ["corgard"],
  doxazosin: ["cardura"], prazosin: ["minipress"], terazosin: ["hytrin"],
  hydrochlorothiazide: ["hctz", "microzide"], chlorthalidone: ["thalitone"], indapamide: ["lozol"], metolazone: ["zaroxolyn"],
  furosemide: ["lasix"], torsemide: ["demadex", "soaanz"], bumetanide: ["bumex"], amiloride: ["midamor"], triamterene: ["dyrenium", "maxzide", "dyazide"],
  spironolactone: ["aldactone", "carospir"], eplerenone: ["inspra"], finerenone: ["kerendia"],
  clonidine: ["catapres"], guanfacine: ["tenex", "intuniv"], methyldopa: ["aldomet"],
  hydralazine: ["apresoline"], minoxidil: ["loniten"],
  prednisone: ["deltasone", "rayos"], prednisolone: ["orapred", "millipred"], methylprednisolone: ["medrol", "solu medrol"],
  dexamethasone: ["decadron"], hydrocortisone: ["cortef"],
};
// Corticosteroids, for the "Corticosteroid" class (which has no "Which one?" list of its own).
const STEROIDS = ["prednisone", "prednisolone", "methylprednisolone", "dexamethasone", "hydrocortisone", "deflazacort"];

// Other common medicines: recognized as medicines (so a line naming one is read even without a dose), and saved as
// "Other medicine" under their generic name. brand -> generic, or generic alone.
const COMMON = [
  "aspirin", "acetaminophen", "tylenol=acetaminophen", "paracetamol", "ibuprofen", "advil=ibuprofen", "motrin=ibuprofen", "naproxen",
  "aleve=naproxen", "celecoxib", "celebrex=celecoxib", "meloxicam", "diclofenac", "omeprazole", "prilosec=omeprazole", "pantoprazole",
  "protonix=pantoprazole", "esomeprazole", "nexium=esomeprazole", "lansoprazole", "prevacid=lansoprazole", "famotidine",
  "pepcid=famotidine", "ondansetron", "zofran=ondansetron", "metoclopramide", "reglan=metoclopramide", "loperamide",
  "imodium=loperamide", "docusate", "colace=docusate", "senna", "sennosides", "bisacodyl", "polyethylene glycol",
  "miralax=polyethylene glycol", "sertraline", "zoloft=sertraline", "escitalopram", "lexapro=escitalopram", "citalopram",
  "celexa=citalopram", "fluoxetine", "prozac=fluoxetine", "paroxetine", "paxil=paroxetine", "bupropion", "wellbutrin=bupropion",
  "venlafaxine", "effexor=venlafaxine", "duloxetine", "cymbalta=duloxetine", "trazodone", "mirtazapine", "remeron=mirtazapine",
  "nortriptyline", "alprazolam", "xanax=alprazolam", "lorazepam", "ativan=lorazepam", "clonazepam", "klonopin=clonazepam",
  "diazepam", "valium=diazepam", "zolpidem", "ambien=zolpidem", "melatonin", "quetiapine", "seroquel=quetiapine", "aripiprazole",
  "abilify=aripiprazole", "lamotrigine", "lamictal=lamotrigine", "levetiracetam", "keppra=levetiracetam", "topiramate",
  "topamax=topiramate", "valproate", "divalproex", "depakote=divalproex", "phenytoin", "dilantin=phenytoin", "oxcarbazepine",
  "sumatriptan", "imitrex=sumatriptan", "rizatriptan", "cetirizine", "zyrtec=cetirizine", "loratadine", "claritin=loratadine",
  "fexofenadine", "allegra=fexofenadine", "diphenhydramine", "benadryl=diphenhydramine", "hydroxyzine", "montelukast",
  "singulair=montelukast", "albuterol", "proair=albuterol", "ventolin=albuterol", "fluticasone", "flonase=fluticasone",
  "budesonide", "tiotropium", "spiriva=tiotropium", "warfarin", "coumadin=warfarin", "apixaban", "eliquis=apixaban",
  "rivaroxaban", "xarelto=rivaroxaban", "dabigatran", "pradaxa=dabigatran", "clopidogrel", "plavix=clopidogrel", "ticagrelor",
  "brilinta=ticagrelor", "ezetimibe", "zetia=ezetimibe", "isosorbide", "nitroglycerin", "digoxin", "amiodarone", "sotalol",
  "ranolazine", "sodium chloride", "ferrous sulfate", "ferrous gluconate", "iron", "folic acid", "vitamin b12", "cyanocobalamin",
  "multivitamin", "vitamin c", "vitamin e", "thiamine", "zinc", "sevelamer", "renvela=sevelamer", "renagel=sevelamer",
  "lanthanum", "fosrenol=lanthanum", "calcium acetate", "phoslo=calcium acetate", "ferric citrate", "auryxia=ferric citrate",
  "patiromer", "veltassa=patiromer", "sodium zirconium cyclosilicate", "lokelma=sodium zirconium cyclosilicate",
  "sodium polystyrene sulfonate", "kayexalate=sodium polystyrene sulfonate", "tamsulosin", "flomax=tamsulosin", "finasteride",
  "proscar=finasteride", "oxybutynin", "sildenafil", "tadalafil", "estradiol", "progesterone", "testosterone", "methotrexate",
  "colchicine", "meclizine", "prochlorperazine", "cyclobenzaprine", "flexeril=cyclobenzaprine", "baclofen", "tizanidine",
  "methocarbamol", "lidocaine", "valacyclovir", "valtrex=valacyclovir", "acyclovir", "sulfamethoxazole", "bactrim=sulfamethoxazole",
  "trimethoprim", "amoxicillin", "augmentin=amoxicillin", "azithromycin", "ciprofloxacin", "doxycycline", "nitrofurantoin",
  "cephalexin", "keflex=cephalexin", "fluconazole", "pioglitazone", "actos=pioglitazone", "sitagliptin", "januvia=sitagliptin",
  "linagliptin", "tradjenta=linagliptin", "saxagliptin", "acarbose", "losartan potassium", "potassium bicarbonate",
  "midodrine", "propylthiouracil", "methimazole", "tapazole=methimazole", "liothyronine", "cytomel=liothyronine",
  "desmopressin", "ddavp=desmopressin", "erythropoietin", "heparin", "enoxaparin", "lovenox=enoxaparin", "belimumab",
  "benlysta=belimumab", "cyclophosphamide", "voclosporin", "lupkynis=voclosporin", "avacopan", "tavneos=avacopan",
  "sirolimus", "everolimus", "belatacept", "nulojix=belatacept", "valganciclovir", "valcyte=valganciclovir",
  "dapsone", "atovaquone", "pentamidine", "ursodiol", "lactulose", "rifaximin", "modafinil", "methylphenidate",
  "amphetamine", "adderall=amphetamine", "donepezil", "memantine", "carbidopa", "levodopa", "ropinirole", "pramipexole",
];

const titleCase = (s) => String(s).replace(/(^|[\s/-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
// Lower case, no accents, punctuation as spaces. "Klor-Con" and "klor con" read the same.
export const normName = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[^a-z0-9]+/g, " ").trim();

// The list of names to look for, longest first so "potassium citrate" wins over "potassium".
// meds: the app's medicines ({ id, examples, className, trial, group }). offered: the medicine ids this person's
// condition lists under Treatments (a medicine the condition doesn't list is saved as "Other medicine").
// known: the app's own list of statins and SGLT2 inhibitors ({ cls, generic, names }).
export function buildMedIndex(meds, offered, known = []) {
  const ok = new Set(offered || []);
  const byId = new Set((meds || []).map((m) => m.id));
  const out = [];
  const add = (name, entry) => { const n = normName(name); if (n.length >= 3) out.push({ n, re: new RegExp(`(^| )${n}( |$)`), ...entry }); };
  // A class's examples (lisinopril for ACE inhibitors) and their brands.
  (meds || []).forEach((m) => (m.examples || []).forEach((ex) => {
    const generic = ex;
    const g = ex.toLowerCase();
    const med = ok.has(m.id) ? m.id : "custom";
    add(g, { med, customName: generic, generic });
    (CLASS_BRANDS[g] || []).forEach((b) => add(b, { med, customName: `${generic} (${titleCase(b)})`, generic }));
  }));
  // Corticosteroids.
  STEROIDS.forEach((s) => {
    const med = ok.has("steroid") && byId.has("steroid") ? "steroid" : "custom";
    const generic = titleCase(s);
    add(s, { med, customName: generic, generic });
    (CLASS_BRANDS[s] || []).forEach((b) => add(b, { med, customName: `${generic} (${titleCase(b)})`, generic }));
  });
  // Statins and SGLT2 inhibitors (the app sorts these into their class by name).
  known.forEach((d) => d.names.forEach((n) => {
    const brand = n === d.generic.toLowerCase() ? "" : titleCase(n);
    add(n, { med: ok.has(d.cls) ? d.cls : "custom", customName: brand ? `${d.generic} (${brand})` : d.generic, generic: d.generic }); // eslint-disable-line
  }));
  // The app's own medicines.
  Object.entries(MED_ALIASES).forEach(([id, names]) => {
    if (!byId.has(id)) return;
    names.forEach((entry) => {
      const [n, g] = entry.split("=");
      const generic = titleCase(g || n);
      add(n, { med: ok.has(id) ? id : "custom", customName: g ? `${generic} (${titleCase(n)})` : generic, generic, specific: true });
    });
  });
  // Other common medicines.
  COMMON.forEach((c) => {
    const [n, g] = c.split("=");
    const generic = titleCase(g || n);
    add(n, { med: "custom", customName: g ? `${generic} (${titleCase(n)})` : generic, generic });
  });
  // A name listed twice (furosemide is both "Furosemide (Lasix)" and a diuretic example): a medicine this condition
  // offers wins, then the app's own named medicine, then the first.
  const rank = (e) => (e.med !== "custom" ? 2 : 0) + (e.specific ? 1 : 0);
  const best = new Map();
  out.forEach((e) => { const b = best.get(e.n); if (!b || rank(e) > rank(b)) best.set(e.n, e); });
  return [...best.values()].sort((a, b) => b.n.length - a.n.length);
}

// The first medicine named in a piece of text, or null.
export function findMed(text, index) {
  const t = normName(text);
  if (!t) return null;
  let found = null;
  for (const e of index) {
    const m = e.re.exec(t);
    if (m && (!found || m.index < found.at)) found = { ...e, at: m.index };
  }
  if (!found) return null;
  const { re, at, ...rest } = found; // eslint-disable-line no-unused-vars
  return rest;
}

// ---------- Dose and how often ----------
// "10 mg", "2.5mg", "0.25 mcg", "1,000 units", "40 mEq", "5 mg/5 mL". Lab units (mg/dL, mmol/L) are not doses.
const STRENGTH = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(mg|mcg|µg|μg|ug|g|grams?|units?|iu|meq|ml|%)(?:\s*\/\s*(\d+(?:\.\d+)?)?\s*(ml|actuation|spray|puff|hr|h|dose))?(?![a-z0-9/])/i;
const UNIT_NAMES = { "µg": "mcg", "μg": "mcg", ug: "mcg", gram: "g", grams: "g", unit: "units", iu: "units", meq: "mEq" };
export function strengthOf(text) {
  // A number straight after a colon is part of a time ("13:25 units" in a lab table's heading), not a strength.
  const str = String(text || "");
  const re = new RegExp(STRENGTH.source, "gi");
  let m;
  while ((m = re.exec(str)) && /[\d:]/.test(str[m.index - 1] || "")) { /* look further along */ }
  if (!m) return null;
  const unit = UNIT_NAMES[m[2].toLowerCase()] || m[2].toLowerCase();
  const per = m[4] ? `/${m[3] || ""}${m[3] ? " " : ""}${m[4].toLowerCase() === "ml" ? "mL" : m[4].toLowerCase()}` : "";
  return { text: `${m[1].replace(/,/g, "")} ${unit === "meq" ? "mEq" : unit === "ml" ? "mL" : unit}${per}`, index: m.index, length: m[0].length };
}

// How often, as one of the app's choices (src/dose.js), or "" when the text doesn't say.
export function freqFromText(text) {
  const t = ` ${String(text || "").toLowerCase().replace(/\./g, "")} `;
  if (/as needed|\bprn\b|if needed|when needed/.test(t)) return "prn";
  if (/every other day|\bqod\b|alternate days/.test(t)) return "qod";
  if (/every (2|two) weeks|biweekly|\bq2 ?w(k|ks)?\b|every 14 days/.test(t)) return "q2w";
  if (/every (4|four) weeks|once a month|monthly|every month|every 28 days|every 30 days/.test(t)) return "q4w";
  if (/once (a|per|every) week|weekly|every week|\bqw(k)?\b|every 7 days/.test(t)) return "qw";
  const n = perDayFromText(t);
  return ({ 1: "qd", 2: "bid", 3: "tid", 4: "qid", 5: "q5", 6: "q6" })[n] || "";
}

// ---------- Reading a medication list (photo or PDF) ----------
// Words that start lines which are not medicines (headings, the patient's details, allergies, lab results).
const NOT_A_MED = /^(allerg|patient|serum|plasma|specimen|component|analyte|name|dob|date of birth|birth|mrn|address|phone|tel|fax|page|printed|provider|prescriber|pharmacy|refills?|qty|quantity|dispense|sig|instructions?|diagnos|problem|lab|results?|value|level|normal|abnormal|range|units?|flag|status|test|collected|received|reported|final|reference|ref|vital|blood pressure|bp|pulse|weight|height|temp|signature|signed|reviewed|ordered|start date|end date|last|next|visit|appointment|follow|note|comment|discontinued|stopped|stop taking)\b/i;
// A lab's own notes under a result ("Results less than 0.12 ug/mL are below the quantitation limit", "Reference
// Interval: 1.37 - 4.04 ug/mL"): never a medicine, wherever the words stand on the line.
const LAB_NOTE = /\b(?:reference (?:interval|range)|normal range|results? (?:less|greater|below|above)|(?:less|greater) than|quantitation|limit of detection|detection limit|interval)\b/i;
const FORM_WORDS = /\b(tablets?|tabs?|capsules?|caps?|oral|by mouth|po|solution|suspension|injection|injectable|inject|pen|vial|syringe|cream|ointment|patch|drops?|spray|inhaler|er|xr|xl|sr|dr|ec|cr|la|extended release|delayed release|chewable|liquid|powder|packet|subcutaneous|subq|sc|iv|im|topical|ophthalmic|nasal|take|takes|taking|use|apply|give)\b/gi;

// Medicine names that are lab tests too.
const LAB_ALSO = /^(?:magnesium|potassium|calcium|sodium|zinc|iron|copper|insulin|testosterone|estradiol|progesterone|thiamine|folic acid|folate|carnitine|levocarnitine|pyridoxine|vitamin [a-z]\d{0,2}|vitamin b ?\d{1,2})$/;
const HOW_TAKEN = /\b(?:tablets?|tabs?|capsules?|caps?|by mouth|po|daily|nightly|bedtime|twice|times|every|weekly|monthly|as needed|prn|take|inject\w*|infusion|supplements?|gummy|gummies|chewable|liquid|powder|drops?|cream|gel|patch|pen|vial|units?)\b/i;

// A medicine read from one line (plus the line after it, which often says how to take it), or null.
// text: the line; next: the following lines (to find a dose or "how often" written under the name).
export function medFromLine(text, index, next = []) {
  const line = String(text || "").replace(/^[\s•·▪●○◦■□☐☑✓✔*\-–—>]+|^\(?\d{1,2}[.)]\s+/g, "").trim();
  if (line.length < 3 || line.length > 220 || NOT_A_MED.test(line) || LAB_NOTE.test(line)) return null;
  // A lab result ("Creatinine 1.2 mg/dL") is not a medicine.
  if (/\b(mg|g|mmol|umol|µmol|meq|ng|pg|mcg|u|iu)\s*\/\s*(dl|l|24 ?h|day|min|g creat|mmol)\b/i.test(line)) return null;
  const known = findMed(line, index);
  // A line that names a lab test ("GL3, Plasma 7.4 ug/mL", "Lyso-GL3 5 ng/mL") is a result, however its number reads.
  // "Lisinopril 10 mg, check creatinine in 2 weeks" stays a medicine: its name comes first.
  const labAt = labNameAt(line);
  if (labAt >= 0 && (!known || foldText(line).replace(/\s+/g, " ").trim().indexOf(known.n.split(" ")[0]) >= labAt)) return null;
  const s = strengthOf(line);
  let name = "";
  if (known) {
    name = known.customName;
  } else if (s && s.index > 0) {
    // A name we don't know, written before its strength: "Tiopronin 100 mg tablet". An amount per mL in micrograms
    // or smaller ("4.04 mcg/mL", "0.30 ng/mL") is how a lab writes a result, not how an unknown medicine is labeled.
    if (/ (?:mcg|ng|pg)\/mL$/.test(s.text)) return null;
    const before = line.slice(0, s.index).replace(FORM_WORDS, " ").replace(/[^A-Za-z\s/-]/g, " ").replace(/\s+/g, " ").trim();
    const words = before.split(" ").filter(Boolean);
    if (!words.length || words.length > 4 || !words.some((w) => w.length >= 4)) return null;
    name = titleCase(before.toLowerCase());
  } else {
    return null;
  }
  // The dose and how often can be on this line or the next one (when the next line isn't another medicine).
  let dose = s ? s.text : "";
  let freq = freqFromText(line);
  for (const nx of next.slice(0, 2)) {
    const l = String(nx || "");
    if (!l.trim() || findMed(l, index) || namesLabOnly(l) || (strengthOf(l) && /^[A-Za-z]{4,}/.test(l.trim()) && !/^(take|use|inject|apply|give|inhale|place|dissolve)/i.test(l.trim()))) break;
    if (!dose) { const s2 = strengthOf(l); if (s2) dose = s2.text; }
    if (!freq) freq = freqFromText(l);
  }
  // A name that is also a lab test ("Magnesium", "Iron", "Insulin", "Vitamin B12") is only a medicine when the page
  // says how much or how it is taken. On a lab report it stands alone or with a result ("Magnesium 2.1").
  if (known && LAB_ALSO.test(known.n) && !dose && !freq && !HOW_TAKEN.test(line)) return null;
  // "Take 2 tablets" of a "10 mg" tablet is 20 mg.
  const count = /\btake (\d(?:\.5)?|one|two|three|half|1\/2) (tablets?|capsules?|tabs?|caps?)\b/i.exec([line, ...next.slice(0, 1)].join(" "));
  if (dose && count) {
    const k = { one: 1, two: 2, three: 3, half: 0.5, "1/2": 0.5 }[count[1].toLowerCase()] ?? Number(count[1]);
    const m = /^(\d+(?:\.\d+)?) (mg|mcg|g|units|mEq)$/.exec(dose);
    if (m && k && k !== 1) dose = `${Math.round(Number(m[1]) * k * 1000) / 1000} ${m[2]}`;
  }
  return { name, dose, freq, ...(known ? { med: known.med, customName: known.customName, generic: known.generic } : { med: "custom", customName: name, generic: name }) };
}

// A line of a lab report ("Vitamin B12 460 pg/mL 232 - 1245"): a number with a unit labs use, or a reference range at
// the end. Such a line names a test, not a medicine, unless it also carries a medicine strength ("81 mg").
const LAB_UNIT = /\d\s*(mg\/dl|g\/dl|ng\/ml|ng\/dl|pg\/ml|[uµμ]g\/dl|[uµμ]g\/l|mcg\/dl|mmol\/l|[uµμ]mol\/l|nmol\/l|pmol\/l|meq\/l|m?iu\/l|[uµμ]iu\/ml|u\/l|ml\/min|mg\/g|g\/g|mg\/l|g\/l|fl|k\/[uµμ]l|\/[uµμ]l|x10|%)(?![a-z])/i;
const LAB_RANGE = /\d\s*[-–]\s*\d+(\.\d+)?\s*$/;
const MED_WORDS = /cream|ointment|gel|solution|lotion|drops|spray|foam|patch|shampoo|apply|daily|twice|times|every|bedtime|needed|tablet|capsule/i;
export const looksLikeLabLine = (line) => {
  const t = String(line || "");
  if (!LAB_UNIT.test(t) && !LAB_RANGE.test(t)) return false;
  const st = strengthOf(t);
  // A percentage is a strength only on a line that reads like a medicine ("hydrocortisone 1 % cream"), not "A1c 5.6 %".
  return !st || (/%$/.test(st.text) && !MED_WORDS.test(t));
};

// Every medicine on the pages of a medication list. lines: the text of each line, in reading order.
// opts.skipLabLines: for a file that may be a lab report (Import data reads every PDF for both), lines that are lab
// results are passed over, so "Vitamin B12" or "Iron" on a lab report isn't offered as a medicine.
export function medsFromLines(lines, index, opts = {}) {
  const out = [];
  const list = (lines || []).map((l) => String(l || ""));
  list.forEach((l, i) => {
    if (opts.skipLabLines && looksLikeLabLine(l)) return;
    const m = medFromLine(l, index, list.slice(i + 1, i + 3));
    if (m) out.push(m);
  });
  return dedupe(out);
}

// The same medicine read twice (printed on two pages, or in two files) is kept once: the copy with the most detail.
export function dedupe(cands) {
  const kept = [];
  cands.forEach((c) => {
    const k = drugKey(c);
    const twin = kept.find((x) => drugKey(x) === k && (!x.dose || !c.dose || x.dose === c.dose));
    if (!twin) { kept.push(c); return; }
    if (!twin.dose && c.dose) twin.dose = c.dose;
    if (!twin.freq && c.freq) twin.freq = c.freq;
  });
  return kept;
}

// ---------- Apple Health (Medications, iOS 26 and later) ----------
// list: [{ name, nickname, archived }] from the Health app. Archived medicines (ones the person has stopped) are left out.
export function medsFromHealth(list, index) {
  const out = [];
  (list || []).forEach((h) => {
    if (!h || h.archived) return;
    const text = String(h.name || h.nickname || "");
    if (!text.trim()) return;
    const known = findMed(text, index) || (h.nickname ? findMed(h.nickname, index) : null);
    const s = strengthOf(text);
    const plain = titleCase(text.replace(STRENGTH, " ").replace(FORM_WORDS, " ").replace(/[^A-Za-z\s/-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase());
    const name = known ? known.customName : plain || text;
    out.push({ name, dose: s ? s.text : "", freq: "", ...(known ? { med: known.med, customName: known.customName, generic: known.generic } : { med: "custom", customName: name, generic: name }) });
  });
  return dedupe(out);
}

// ---------- Health record (FHIR R4 MedicationRequest, from Epic MyChart) ----------
const ACTIVE = new Set(["active", "on-hold"]);
const SKIP = new Set(["entered-in-error", "draft", "cancelled"]);
const fhirName = (req, medsById) => {
  const cc = req.medicationCodeableConcept;
  if (cc) return cc.text || ((cc.coding || []).find((c) => c.display) || {}).display || "";
  const ref = req.medicationReference || {};
  const m = medsById && ref.reference ? medsById[String(ref.reference).replace(/^.*Medication\//, "")] : null;
  const mc = m && m.code;
  return ref.display || (mc && (mc.text || ((mc.coding || []).find((c) => c.display) || {}).display)) || "";
};
const PER_DAY = { 1: "qd", 2: "bid", 3: "tid", 4: "qid", 5: "q5", 6: "q6" };
function fhirFreq(di) {
  if (!di) return "";
  if (di.asNeededBoolean || di.asNeededCodeableConcept) return "prn";
  const r = (di.timing && di.timing.repeat) || {};
  if (r.frequency && r.period && r.periodUnit) {
    const days = { h: 1 / 24, d: 1, wk: 7, mo: 30 }[r.periodUnit];
    if (days) {
      const perDay = r.frequency / (r.period * days);
      if (PER_DAY[Math.round(perDay)] && Math.abs(perDay - Math.round(perDay)) < 0.01) return PER_DAY[Math.round(perDay)];
      const every = (r.period * days) / r.frequency;
      if (Math.abs(every - 2) < 0.01) return "qod";
      if (Math.abs(every - 7) < 0.01) return "qw";
      if (Math.abs(every - 14) < 0.01) return "q2w";
      if (every >= 28 && every <= 31) return "q4w";
    }
  }
  return freqFromText([di.timing && di.timing.code && di.timing.code.text, di.text, di.patientInstruction].filter(Boolean).join(" "));
}
function fhirDose(di, name) {
  const dr = di && (di.doseAndRate || [])[0];
  const q = dr && (dr.doseQuantity || (dr.doseRange && dr.doseRange.low));
  const strength = strengthOf(name);
  if (q && typeof q.value === "number" && isFinite(q.value)) {
    const unit = String(q.unit || q.code || "").toLowerCase();
    const s = strengthOf(`${q.value} ${unit}`);
    if (s) return s.text;
    // "1 tablet" of "lisinopril 10 MG tablet" is 10 mg.
    if (/tab|cap|each|ea|pill|\{|^$/.test(unit) && strength) {
      const m = /^(\d+(?:\.\d+)?) (\S+)(.*)$/.exec(strength.text);
      if (m) return `${Math.round(Number(m[1]) * q.value * 1000) / 1000} ${m[2]}${m[3]}`;
    }
  }
  const t = di && (di.text || di.patientInstruction);
  const st = t ? strengthOf(t) : null;
  return st ? st.text : strength ? strength.text : "";
}
const dateOf = (req) => {
  const d = String(req.authoredOn || (req.dispenseRequest && req.dispenseRequest.validityPeriod && req.dispenseRequest.validityPeriod.start) || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
};

// requests: MedicationRequest resources; medications: Medication resources they point to (when the name isn't in the
// request itself). Returns one candidate per medicine that is active now, with:
//   start  the date of its first order in the record (a suggestion the patient checks),
//   dose / freq  the first order's dose, and doses  each later order with a different dose (a dose change, dated).
export function medsFromFhir(requests, medications, index) {
  const medsById = {};
  (medications || []).forEach((m) => { if (m && m.resourceType === "Medication" && m.id) medsById[m.id] = m; });
  const groups = new Map();
  (requests || []).forEach((r) => {
    if (!r || r.resourceType !== "MedicationRequest" || SKIP.has(r.status)) return;
    if (r.intent && !["order", "original-order", "reflex-order", "filler-order", "instance-order", "plan"].includes(r.intent)) return;
    const raw = fhirName(r, medsById);
    if (!raw.trim()) return;
    const known = findMed(raw, index);
    const di = (r.dosageInstruction || [])[0];
    const plain = titleCase(raw.replace(STRENGTH, " ").replace(FORM_WORDS, " ").replace(/[^A-Za-z\s/-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase());
    const c = { name: known ? known.customName : plain || raw, dose: fhirDose(di, raw), freq: fhirFreq(di), date: dateOf(r), active: ACTIVE.has(r.status), fhirId: r.id || "",
      ...(known ? { med: known.med, customName: known.customName, generic: known.generic } : { med: "custom", customName: plain || raw, generic: plain || raw }) };
    const k = drugKey(c);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(c);
  });
  const out = [];
  groups.forEach((orders) => {
    if (!orders.some((o) => o.active)) return; // stopped or finished: not imported
    orders.sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
    const first = orders[0];
    const doses = [];
    let was = `${first.dose}|${first.freq}`;
    orders.slice(1).forEach((o) => {
      const now = `${o.dose}|${o.freq}`;
      if (!o.date || now === was || (!o.dose && !o.freq)) return;
      // A refill of the same medicine at the same dose isn't a change; an order with a new dose is, on its date.
      if (doses.length && doses[doses.length - 1].date === o.date) doses[doses.length - 1] = { date: o.date, dose: o.dose, freq: o.freq };
      else doses.push({ date: o.date, dose: o.dose, freq: o.freq });
      was = now;
    });
    const { date, active, fhirId, ...rest } = first; // eslint-disable-line no-unused-vars
    out.push({ ...rest, start: date, doses, fhirIds: orders.map((o) => o.fhirId).filter(Boolean) });
  });
  return out;
}

// ---------- Already in the list ----------
// One key per medicine, so brand and generic, upper and lower case, and the strength in the name all compare equal.
export function drugKey(c) {
  const g = normName(c.generic || c.customName || c.name);
  return g.replace(/\b\d+(\.\d+)?\b/g, " ").replace(FORM_WORDS, " ").replace(/\b(mg|mcg|g|units?|meq|ml)\b/g, " ").replace(/\s+/g, " ").trim();
}

// First words shared by different medicines ("potassium chloride", "potassium citrate"): not enough on their own.
const GENERAL_WORDS = new Set(["potassium", "sodium", "calcium", "magnesium", "vitamin", "insulin", "ferrous", "ferric", "omega", "fish"]);
// existing: the record's medicines, each as { id, med, customName, name, stop } (name: how the app shows it).
// Returns the one this candidate looks like, or null. The same medicine id counts (for a medicine that isn't a class
// or "Other"), and so does the same drug name.
export function findExisting(cand, existing, index, classIds = new Set()) {
  const k = drugKey(cand);
  const first = k.split(" ")[0];
  const firstOk = first.length >= 5 && !GENERAL_WORDS.has(first);
  for (const e of existing || []) {
    if (cand.med && cand.med !== "custom" && e.med === cand.med && (!classIds.has(cand.med) || !String(e.customName || "").trim())) return e;
    const names = [e.customName, e.name].filter(Boolean);
    for (const n of names) {
      const known = findMed(n, index);
      const ek = known ? drugKey(known) : drugKey({ name: n });
      if (ek && k && (ek === k || (firstOk && ek.split(" ")[0] === first))) return e;
    }
  }
  return null;
}
