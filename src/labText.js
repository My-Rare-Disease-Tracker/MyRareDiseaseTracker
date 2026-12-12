// Finds lab results in the text of a lab report (a PDF read on the phone; see pdfText.js).
// Pure functions with no app state, so they can be tested on their own (see test/labText.test.mjs).
//
// A lab report is read line by line. A line counts as a result when it names a test the app charts and has a number
// right after the name ("Creatinine  1.18  mg/dL  0.60 - 1.30"). The date comes from the line itself, or from the
// nearest "Collected" date on the page. Two kinds of table are also read: dates across the top with one test per row,
// and tests across the top with one date per row.
//
// Nothing found here is saved. Every result goes to the review page first, with a note when the unit or the date had
// to be guessed or the number looks unusual, because a report can always be laid out in a way this doesn't expect.

import { LAB_MAP } from "./labRules.js";

// Lower case, no accents, and one plain form for letters a PDF can write in several ways (µ, ligatures, ²).
export const foldText = (s) => String(s || "").normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/[µμ]/g, "u").replace(/[‐‑‒–—−]/g, "-").replace(/[×✕]/g, "x");

// ---------- The tests, by the names lab reports use ----------
// re: the test's name. not: words in the name that mean it's a different test. need: words that must be there too.
// units: the unit the app saves in, then the other common one. typ: the usual span of values, in the saved unit; a
// number outside it is still shown, flagged for the patient to check. more: extra units, value × factor = saved unit.
// The order matters: a longer name ("albumin/creatinine ratio") is looked for before a shorter one inside it.
// The short names lab tables use are here too (CREAT, CR, BUN, CO2, PHOS, ALK PHOS, HGB, PLT, TRIG...). One or two
// letters that could be anything ("K", "NA", "CA", "MG", "CR") only count as the first thing on a line with a number after.
// "K 4.1" at the start of a line, also written "Serum K 4.1", "Plasma K+ 4.1", "S-K 4.1".
const PRE = "^(?:(?:serum|plasma|blood|[spb])[\\s.,:-]+)?";
const short = (abbr, rest, tail = "(?=\\s+[<>]?\\d)") => new RegExp(`${PRE}${abbr}${tail}|${rest.source}`);
const TESTS = [
  { metric: "uacr", re: /(?:micro)?albumin\w*\s*(?:[/:-]|\bto\b|-to-)\s*cre?a?t?\w*(?:\s*ratio)?|(?:micro)?albumin\w*[\s,]+creat\w*[\s,]+ratio|\bu?acr\b|\bm?(?:icro)?alb\.?\s*[/:]\s*cr\w*(?:\s*ratio)?/, units: ["mg/g", "mg/mmol"], typ: [0.3, 25000] },
  { metric: "upcr", re: /prot(?:ein)?\w*\.?\s*(?:[/:-]|\bto\b|-to-)\s*cr\w*(?:\s*ratio)?|prot(?:ein)?\w*[\s,]+creat\w*[\s,]+ratio|\bupcr\b|\burine pcr\b|\bu?pr\s*\/\s*cr\b|\bp\s*\/\s*c ratio\b/, units: ["mg/g", "mg/mmol"], typ: [10, 40000], more: { "g/g": 1000, "mg/mg": 1000 } },
  // Fabry's two markers go by many names: Lyso-Gb3, Lyso-GL3, lyso-GL-3, "Lyso GL 3", globotriaosylsphingosine; Gb3,
  // GL3, GL-3, globotriaosylceramide, ceramide trihexoside (CTH). A text reader can also see the L of GL3 as an I or a 1.
  { metric: "lysoGb3", re: /[li1]ys[o0][\s-]*[g6c]\s?[bli1](?:-\s?3|3|\s3(?![.,]?\d))|lyso[\s-]*globotriaosyl\w*|globotriaosylsphingosine|lyso[\s-]*(?:cth|ceramide trihexoside)/, units: ["nmol/l"], typ: [0.1, 400],
    more: { "ng/ml": 1 / 0.786, "ug/l": 1 / 0.786, "pmol/ml": 1 } },
  { metric: "gb3", re: /globotriaosylceramide|ceramide trihexosides?|trihexosylceramide|\b(?:gb|gl)(?:-?3|\s3(?![.,]?\d))\b|\bcth\b/, not: /[li1]ys[o0]|urin|orina|harn|(?:^|[\sa-z0-9])-g[bl]-?3/, units: ["ug/ml"], typ: [0.1, 60] },
  { metric: "lysoGb1", re: /lyso[\s-]*g[bli1](?:-?1|\s1(?![.,]?\d))|glucosylsphingosine|glucopsychosine|\bglcsph\b/, units: ["ng/ml"], typ: [0.1, 2000] },
  { metric: "hba1c", re: /h(?:ae|a|e)moglobin\w*\s*a1c|\bhb\s*a1c\b|\bhgb\s*a1c\b|\bhba1c\b|\ba1c\b|glycated h(?:ae|a|e)moglobin|glyco(?:sylated )?h(?:ae|a|e)moglobin|(?:glycated|glycosylated) h[bg]b?\b|h(?:ae|a|e)moglobin\w* glic\w+/, not: /estimated|average|\beag\b/, units: ["%", "mmol/mol"], typ: [3, 18] },
  { metric: "flcRatio", re: /kappa\s*[/:-]?\s*lambda(?:[^0-9]{0,24}ratio)?|\bk\s*\/\s*l\s+ratio\b|\bflc\s+ratio\b/, units: [""], typ: [0.01, 500] },
  { metric: "kappaFLC", re: /kappa/, need: /free|light|flc/, not: /ratio|lambda/, units: ["mg/l"], typ: [0.5, 5000] },
  { metric: "lambdaFLC", re: /lambda/, need: /free|light|flc/, not: /ratio|kappa/, units: ["mg/l"], typ: [0.5, 5000] },
  { metric: "alp", re: /alkaline phosphatase|\balk\.?\s*phos\w*|\balk\.?\s*p'?tase\b|\balp\b|\balkp\b|fosfatasa alcalina|phosphatase alcaline|alkalische phosphatase|fosfatasi alcalina|fosfatase alcalina/, not: /bone|isoenzyme|specific/, units: ["u/l"], typ: [10, 3000] },
  { metric: "ck", re: /creatin(?:e|ine) (?:phospho)?kinase|\bck\b|\bcpk\b|kreatinkinase|creatina quinasa|creatinchinasi/, not: /\bmb\b|isoenzyme|index/, units: ["u/l"], typ: [5, 100000] },
  { metric: "creatinine", re: short("cr", /\bcreatinine?\b|\bcreat\b|\bcrea?\b|\bscr\b|\bkrea\b|\bkreatinin\b|\bcreatinina\b|\bkreatiniini\b|\bkreatinina?\b|肌酐|クレアチニン/),
    not: /urin|clearance|ratio|creat\w*\s*\/|\/\s*creat|random|24|kinase|gfr|\bbun\b|albumin|protein|spot|cystatin|per day|orina|harn|aclaramiento/, units: ["mg/dl", "umol/l"], typ: [0.15, 20] },
  { metric: "troponin", re: /troponin\w*|\btrop\b|\bhs-?tn[ti]\b|\bc?tn[ti]\b/, units: ["ng/l"], typ: [0.5, 50000] },
  { metric: "vitD", re: /vitamin\w?\s*d\b|\bvit\.?\s*d\b|\b25[\s-]?oh[\s-]?d\b|\b25\s*\(\s*oh\s*\)\s*-?\s*(?:vit\w*\.?\s*)?d\b|25[\s-]*(?:oh|hydroxy)\w*(?:[\s-]*vitamin\w?)?[\s-]*d\b|calcidiol/, not: /1\s*[,.]\s*25|dihydroxy|calcitriol|\bd2\b|\bd3\b|binding/, units: ["ng/ml", "nmol/l"], typ: [3, 160] },
  { metric: "b12", re: /vitamin\w?\s*b[\s-]?12|\bb[\s-]?12\b|cobalamin\w*/, not: /binding|ratio|holo|active/, units: ["pg/ml", "pmol/l"], typ: [50, 6000] },
  { metric: "ldl", re: /\bldl\b|\bldl-?c\b|low[\s-]density lipoprotein/, not: /vldl|ratio|ldl\s*\/|\/\s*ldl|particle|pattern|size|small|oxidi[sz]ed|\bp\b/, units: ["mg/dl", "mmol/l"], typ: [10, 500] },
  { metric: "phos", re: /phosphate\b|phosphorus\b|phosphorous\b|\bphos\b|\bpo4\b|\bfosforo\b|\bfosfato\b|\bphosphat\b|\bphosphore\b/, not: /alkalin|\balk\b|phosphatase|urin|lipid|kinase|tubular|\btrp\b|\btmp\b|dehydrogenase|glucose|pyridoxal/, units: ["mg/dl", "mmol/l"], typ: [0.8, 12] },
  { metric: "pth", re: /parathyroid hormone|\bi?pth\b|parathyrin|parathormon\w*|paratohormona|paratormona/, not: /related|pthrp/, units: ["pg/ml", "pmol/l"], typ: [1, 3000] },
  { metric: "calcium", re: short("ca\\+{0,2}", /\bcalcium\b|\bcalcio\b|\bkalzium\b|\bkalsium\b/, "(?=\\s+[<>]?\\d+(?:[.,]\\d+)?(?:\\s|$))"), not: /urin|ioni[sz]ed|oxalate|24|corrected|adjusted|score|free|creat|phos|x\s*phos|orina|harn/, units: ["mg/dl", "mmol/l"], typ: [4, 16] },
  { metric: "potassium", re: short("k\\+?", /\bpotassium\b|\bkalium\b|\bpotasio\b|\bpotassio\b/), not: /urin|orina|harn|24/, units: ["mmol/l"], typ: [1.5, 9] },
  { metric: "bicarb", re: /bicarbonate?\b|\bbicarb\b|\bco2\b|\bc02\b|carbon dioxide|\bhco3\b|\btco2\b|bicarbonato/, not: /pco2|partial|urin|\bp\s*co2/, units: ["mmol/l"], typ: [5, 45] },
  { metric: "mg", re: short("mg\\+{0,2}", /\bmagnesium\b|\bmag\b|\bmagnesio\b/), not: /urin|\brbc\b|orina|harn|24/, units: ["mg/dl", "mmol/l"], typ: [0.5, 5] },
  { metric: "urate", re: /uric acid|\buric\b|\burate\b|acido urico|harnsaure|acide urique/, not: /urin|orina|24/, units: ["mg/dl", "umol/l"], typ: [0.5, 20] },
  { metric: "tg", re: /triglycerid\w*|\btrigs?\b|triglicerid\w*|triacylglycerol\w*/, units: ["mg/dl", "mmol/l"], typ: [15, 6000] },
  { metric: "alt", re: /\balt\b|\bsgpt\b|\balat\b|alanine\s*(?:amino)?transferase|alanine (?:amino)?trans\w*/, units: ["u/l"], typ: [2, 5000] },
  { metric: "ast", re: /\bast\b|\bsgot\b|\basat\b|aspartate\s*(?:amino)?transferase|aspartate (?:amino)?trans\w*/, units: ["u/l"], typ: [2, 5000] },
  { metric: "tsh", re: /\btsh\b|thyroid[\s-]stimulating hormone|thyrotropin/, not: /receptor|antibod|\btrab\b/, units: ["miu/l"], typ: [0.005, 150] },
  { metric: "freeT4", re: /free\s*t-?4\b|\bft4\b|\bt-?4,?\s*\(?free|free thyroxine|thyroxine,?\s*free|t4 libre|freies t4/, not: /index/, units: ["ng/dl", "pmol/l"], typ: [0.1, 8] },
  { metric: "hgb", re: /h(?:ae|a|e)moglobin\w*|\bhgb\b|\bhb\b/, not: /a1c|glyc|glic|\bmch|mean|corpuscular|urin|free|plasma|fetal|electrophoresis|\ba2\b|variant|reticul|\bhb\s*[a-z]\b|orina/, units: ["g/dl", "g/l"], typ: [3, 22] },
  { metric: "plt", re: /platelets?\b|\bplts?\b|thrombo[cz]yt\w*|plaquetas|plaquettes|piastrine/, not: /mean|volume|\bmpv\b|distribution|\bpdw\b|large|antibod|function|aggregat|immature|crit\b/, units: ["10*3/ul"], typ: [5, 1500] },
  { metric: "uox", re: /oxalate|oxalic acid|oxalato|oxalat\b/, need: /urin|24|orina|harn|\/d\b|per day/, not: /plasma|serum|supersat|calcium oxalate|crystal|ss\s*caox/, units: ["mg/24h", "mmol/24h"], typ: [1, 400] },
  { metric: "pox", re: /oxalate|oxalic acid|oxalato|oxalat\b/, need: /plasma|serum/, not: /urin|24|orina/, units: ["umol/l"], typ: [0.2, 250], more: { "mg/l": 11.107 } },
  { metric: "chito", re: /chitotriosidase|quitotriosidasa|\bchit1\b|\bchito\b/, units: ["nmol/h/ml"], typ: [1, 50000] },
  { metric: "hex4", re: /\bhex[\s-]?4\b|(?:glucose|hexose) tetrasaccharide|\bglc[\s-]?4\b/, units: ["mmol/mol"], typ: [0.1, 200] },
  { metric: "ugag", re: /glycosaminoglycans?|\bu?gags?\b|mucopolysaccharides?/, not: /dermatan|heparan|keratan|chondroitin|fraction|electrophoresis/, units: ["mg/mmol"], typ: [0.1, 500], more: { "mg/g": 1 / 8.84 } },
  { metric: "wbcCystine", re: /cystine/, need: /wbc|leu[ck]ocyte|white|granulocyte|half|hemi|intracell/, not: /urin/, units: ["nmol/mg"], typ: [0.01, 30], more: { nmol: 1 } },
  { metric: "carnitine", re: /carnitine|carnitina/, need: /free|libre|frei/, not: /total|acyl|ester|ratio/, units: ["umol/l"], typ: [1, 200] },
  { metric: "copper", re: short("cu", /\bcopper\b|\bkupfer\b|\bcobre\b|\bcuivre\b|\brame\b/), not: /urin|24|free|cerulo|orina/, units: ["ug/dl", "umol/l"], typ: [10, 400] },
  // Tests with no rule in labRules.js (they are not read from a health record yet): every unit each comes in is
  // listed here, value × factor = the unit the app saves in.
  { metric: "freeT3", re: /free\s*t-?3\b|\bft3\b|\bt-?3,?\s*\(?free|free triiodothyronine|triiodothyronine,?\s*\(?free|t3 libre|freies t3/, not: /index|reverse|uptake|total/,
    units: ["pg/ml", "pmol/l"], typ: [0.5, 30], more: { "pg/ml": 1, "ng/l": 1, "pmol/l": 1 / 1.536, "pg/dl": 0.01, "ng/dl": 10 } },
  { metric: "ggt", re: /\bggtp?\b|\bgamma[\s-]?gt\b|\bg-gt\b|gamma[\s-]?glutamyl\s*(?:trans\w+)?/, units: ["u/l"], typ: [2, 5000], more: { "u/l": 1, "iu/l": 1 } },
  { metric: "trap", re: /tartrate[\s-]resistant acid phosphatase|\btrap(?:[\s-]?5b)?\b|\btracp(?:[\s-]?5b)?\b/, units: ["u/l"], typ: [0.3, 100], more: { "u/l": 1, "iu/l": 1 } },
  { metric: "ace", re: short("ace", /angiotensin[\s-]converting enzyme|\bace,?\s+(?:serum|level|activity)\b/, "\\b(?=[\\s:,(]*(?:(?:serum|plasma|blood|level|activity)\\b[\\s:,)]*)*[<>]?\\d)"), not: /inhibitor|ace-?i\b/,
    units: ["u/l"], typ: [1, 500], more: { "u/l": 1, "iu/l": 1, "nmol/ml/min": 1 } },
  { metric: "ccl18", re: /\bccl[\s-]?18\b|\bparc\b|pulmonary and activation[\s-]regulated chemokine/, units: ["ng/ml"], typ: [5, 10000], more: { "ng/ml": 1, "ug/l": 1 } },
  // "PT" alone can also mean physical therapy: the short name only counts with seconds written after the number.
  { metric: "ptt", re: /(?:activated )?partial thromboplastin(?: time)?|\ba?ptt\b/, not: /ratio|control|mixing|heparin/, units: ["seconds"], typ: [15, 250], more: { seconds: 1, second: 1, secs: 1, sec: 1, s: 1 } },
  { metric: "pt", re: short("pt", /prothrombin time|\bpro[\s-]?time\b/, "\\b(?=[\\s:,(]*(?:(?:plasma|patient|result)\\b[\\s:,)]*)*[<>]?\\d+(?:[.,]\\d+)?\\s*(?:[hl]\\s+)?(?:s|secs?|seconds?)\\b)"), not: /partial|ratio|\binr\b|control|percent|activity|mixing/,
    units: ["seconds"], typ: [7, 150], more: { seconds: 1, second: 1, secs: 1, sec: 1, s: 1 } },
  { metric: "c3", re: short("c3", /complement(?: component)?,? c?3\b|\bc3,? complement\b|\bc3c\b/, "\\b(?=[\\s:,(]*(?:(?:serum|plasma|level|complement)\\b[\\s:,)]*)*[<>]?\\d)"), not: /c3a|c3d|nephritic|convertase|glomerul/,
    units: ["mg/dl", "g/l"], typ: [5, 400], more: { "mg/dl": 1, "g/l": 100, "mg/l": 0.1 } },
  { metric: "c4", re: short("c4", /complement(?: component)?,? c?4\b|\bc4,? complement\b|\bc4c\b/, "\\b(?=[\\s:,(]*(?:(?:serum|plasma|level|complement)\\b[\\s:,)]*)*[<>]?\\d)"), not: /c4a|c4d|binding/,
    units: ["mg/dl", "g/l"], typ: [1, 150], more: { "mg/dl": 1, "g/l": 100, "mg/l": 0.1 } },
  { metric: "igg4", re: /\bigg[\s-]?4\b|immunoglobulin g(?:,? subclass)?[\s-]?4\b|\bigg,? subclass 4\b/, not: /antibod|anti-|\bab\b|titer/, units: ["mg/dl", "g/l"], typ: [0.1, 6000], more: { "mg/dl": 1, "g/l": 100, "mg/l": 0.1 } },
  // "LD" alone is LDH on some reports: only with U/L after the number.
  { metric: "ldh", re: short("ld", /\bldh\b|lactate dehydrogenase|lactic (?:acid )?dehydrogenase|lactatdehydrogenase|\bld,?\s+total\b/, "\\b(?=[\\s:,(]*[<>]?\\d+(?:[.,]\\d+)?\\s*(?:[hl]\\s+)?i?u\\/l\\b)"), not: /isoenzyme|fraction|ldh[\s-]?[1-5]\b/, units: ["u/l"], typ: [20, 30000], more: { "u/l": 1, "iu/l": 1 } },
  { metric: "hapto", re: /haptoglobin\w*|\bhapto\b/, not: /phenotype|genotype/, units: ["mg/dl", "g/l"], typ: [0, 1000], more: { "mg/dl": 1, "g/l": 100, "mg/l": 0.1 } },
  { metric: "tkv", re: /total kidney volume|\btkv\b|kidney volume,? total/, not: /height|\bht\b|httkv|adjusted|per m/, units: ["ml", "l"], typ: [50, 20000], more: { ml: 1, cc: 1, cm3: 1, "cm^3": 1, l: 1000 } },
  { metric: "uCystine", re: /cystine/, need: /urin|24|orina|harn|\/d\b|per day/, not: /wbc|leu[ck]ocyte|white|granulocyte|half|hemi|intracell|supersat|crystal|capacity/,
    units: ["mg/24h"], typ: [0, 6000], more: { "mg/24h": 1, "umol/24h": 0.2403, "mmol/24h": 240.3 } },
  { metric: "uCitrate", re: /citrate|citric acid|citrato|citrat\b/, need: /urin|24|orina|harn|\/d\b|per day/, not: /potassium|sodium|calcium|magnesium|\bk\b|supersat|ratio|creat/,
    units: ["mg/24h", "mmol/24h"], typ: [5, 3000], more: { "mg/24h": 1, "mmol/24h": 1 / 0.005205, "umol/24h": 0.001 / 0.005205 } },
  { metric: "uCalcium", re: /\bcalcium\b|\bcalcio\b|\bkalzium\b/, need: /urin|24|orina|harn|\/d\b|per day/, not: /oxalate|phosphate|supersat|ratio|creat|\bss\b|serum|plasma|ioni[sz]ed/,
    units: ["mg/24h", "mmol/24h"], typ: [5, 1500], more: { "mg/24h": 1, "mmol/24h": 1 / 0.02495 } },
  { metric: "uvol", re: /urine volume|volume,? urine|urinary volume|urine output|total volume|\bvolume\b/, need: /urin|24|orina|harn/, not: /kidney|spleen|liver|mean|corpuscular|\bmcv\b|\bmpv\b|platelet|blood volume/,
    units: ["ml/24h", "l/24h"], typ: [100, 20000], more: { "ml/24h": 1, ml: 1, "l/24h": 1000, l: 1000 } },
  { metric: "uOsm", re: /osmolality|osmolarity|\bosm\b|\bosmo\b|osmolalidad|osmolalitat/, need: /urin|orina|harn|\bur\b|\bu\b/, not: /serum|plasma|blood|gap|calculated/,
    units: ["mosm/kg"], typ: [20, 1500], more: { "mosm/kg": 1, "mosmol/kg": 1, "mmol/kg": 1, "mosm/kgh2o": 1, "mosm/l": 1, "mosmol/l": 1 } },
  { metric: "uPh", re: /\bph\b/, need: /urin|orina|harn|\bur\b|\bua\b/, not: /blood|arterial|venous|serum|gas/, units: [""], typ: [4, 9.5], more: { "": 1 } },
  { metric: "ssCaOx", re: /\bss\s*ca\s*ox\b|(?:calcium oxalate|caox)\s*(?:super)?saturation|supersaturation,?\s*(?:of\s*)?(?:calcium oxalate|caox)|\bss calcium oxalate\b/, units: [""], typ: [0, 50], more: { "": 1, dg: 1 } },
  // IgA nephropathy (not released): only read in the beta.
  ...(typeof __BETA__ !== "undefined" && __BETA__ ? [
    { metric: "cysC", re: /cystatin(?:\s*c)?\b|\bcys[\s-]?c\b/, not: /gfr|clearance/, units: ["mg/l"], typ: [0.2, 12] },
    { metric: "bun", re: /\bbun\b|blood urea nitrogen|urea nitrogen|blood urea/, not: /urin|ratio|creat|orina|24/, units: ["mg/dl", "mmol/l"], typ: [2, 300] },
    { metric: "alb", re: /\balbumin\b|\balb\b|\balbumina\b|\balbumine\b/, not: /creat|ratio|urin|micro|globulin|orina|harn|pre-?albumin|24/, units: ["g/dl", "g/l"], typ: [0.8, 6.5] },
    { metric: "glucose", re: /\bglucose\b|\bgluc?\b|\bglucosa\b|\bglukose\b|blood sugar|\bfbs\b|\bfbg\b/, not: /urin|tolerance|tetrasaccharide|estimated|average|\bcsf\b|orina|harn|phosphate/, units: ["mg/dl", "mmol/l"], typ: [20, 1500] },
    { metric: "bili", re: /bilirubin\w*|\bt\.?\s?bili?\b|\btbili?\b|\bbili\b/, not: /direct|indirect|conjugated|urin|neonat|orina/, units: ["mg/dl", "umol/l"], typ: [0.1, 50] },
    { metric: "igg", re: /\bigg\b|immunoglobulin g\b/, not: /subclass|igg\s*[1-4]|antibod|index|\bcsf\b|anti|\bab\b|titer/, units: ["mg/dl", "g/l"], typ: [50, 6000] },
    { metric: "wbc", re: /\bwbc\b|white blood cells?\b|white (?:cell )?count|leu[ck]ocytes?\b/, not: /urin|cystine|esterase|orina|harn|hpf|\bua\b/, units: ["10*3/ul"], typ: [0.3, 150] },
    { metric: "sodium", re: short("na\\+?", /\bsodium\b|\bnatrium\b|\bsodio\b/), not: /urin|orina|harn|24|bicarbonate|fraction/, units: ["mmol/l"], typ: [100, 180] },
    { metric: "inr", re: /\binr\b/, units: [""], typ: [0.5, 15] },
  ] : []),
];
const RULES = Object.fromEntries(LAB_MAP.map((r) => [r.metric, r]));
export const TEXT_METRICS = TESTS.map((t) => t.metric);

// ---------- Lab names that are never medicines ----------
// The medicine reader (medImport.js) asks this about every line of a photo or PDF: a line that names a lab test is a
// lab result even when its number reads like a dose ("GL3 7.4 ug/mL", "Total kidney volume 1200 mL"), so it is never
// offered as a medicine. It covers every lab the app charts for any condition (test/labNames.test.mjs checks that).
// Names that are also a medicine or a supplement (potassium, calcium, magnesium, sodium, phosphate, bicarbonate,
// vitamin D, B12, carnitine, copper, glucose, albumin, IgG) only count with a word that makes them a lab: "serum",
// "plasma", "blood", "urine", "level", "total", "ionized", "24-hour".
const SHARED = "potassium|calcium|magnesium|sodium|phosph(?:ate|orus)|bicarbonate|chloride|vitamin\\w? d|vitamin\\w? b[\\s-]?12|b[\\s-]?12|carnitine|copper|glucose|albumin|iron|zinc|citrate|oxalate|cystine|immunoglobulin g|igg";
const SPECIMEN = "serum|plasma|blood|urine|urinary|random|spot|fasting|total|ioni[sz]ed|free|24[\\s-]?h(?:ou)?rs?";
const LAB_NAMES = [
  // Fabry, Gaucher, Pompe, MPS and the other storage diseases.
  /lyso[\s-]*g[bli1][\s-]?[13]|\b(?:gb|gl)[\s-]?[13]\b|globotriaosyl\w*|ceramide trihexosid\w*|glucosylsphingosine|glucopsychosine|sphingosine/,
  /chitotriosidase|quitotriosidasa|\bhex4\b|\bglc4\b|tetrasaccharide|glycosaminoglycans?|\bu?gags?\b|mucopolysaccharides?|\bccl18\b|\bparc\b/,
  /tartrate[\s-]resistant|\btrap\b|acid phosphatase|angiotensin[\s-]converting enzyme(?!\s+inhibitor)/,
  /\btit(?:er|re)s?\b|anti[\s-]?drug antibod\w*|\bada\b(?=.*\d)|anti[\s-]?rh\s?gaa|neutrali[sz]ing antibod\w*/,
  // Kidney and urine.
  /creatinine|\bcreat\b|\bcrea\b|\bscr\b|^s?cr(?=\s+[<>]?\d)|kreatinin\w*|creatinina|\be?gfr\b|glomerular filtration|cystatin|\bcys\s?c\b/,
  /\bu?acr\b|\bupcr\b|(?:micro)?albumin\w*\s*(?:[/:-]|\bto\b|-to-)\s*creat\w*|prot(?:ein)?\w*\s*(?:[/:-]|\bto\b|-to-)\s*creat\w*|microalbumin\w*|\bp\s*\/\s*c ratio\b/,
  /\bbun\b|(?:blood )?urea nitrogen|blood urea|uric acid|\burate\b|\bco2\b|\bc02\b|\bhco3\b|\btco2\b|carbon dioxide|osmolality|supersaturation|\bss\s*caox\b/,
  /\burin\w*\s+(?:ph|volume|output|osm\w*|rbc|red blood|dipstick|protein|blood)\b|\b(?:volume|output|ph|osm\w*)\b[^0-9]*\burin\w*|\b24[\s-]?h(?:(?:ou)?rs?)?\s+urin\w*|\burin\w*,?\s+24[\s-]?h|red blood cells?|\brbc\b|\/\s*hpf\b|dipstick|kidney volume|\btkv\b/,
  // Blood counts, chemistry, liver, heart, thyroid, bone.
  /h(?:ae|a|e)moglobin\w*|\bhgb\b|\bhb\s*a1c\b|\ba1c\b|platelets?\b|\bplt\b|white blood cells?|\bwbc\b|white cell|leu[ck]ocytes?/,
  /alkaline phosphatase|\balk\.?\s*phos\w*|\balp\b|\balkp\b|\balt\b|\bsgpt\b|\bast\b|\bsgot\b|aminotransferase|\bggt\b|gamma[\s-]?glutamyl\w*|bilirubin\w*|\bt\.?\s?bili\b/,
  /creatine (?:phospho)?kinase|\bck\b|\bcpk\b|\bldh\b|lactate dehydrogenase|haptoglobin|complement c?[34]\b|\bigg4\b|immunoglobulin g4/,
  /troponin\w*|\btrop\b|\bhs-?tn[ti]\b|\bldl\b|triglycerid\w*(?!.*\boil\b)|\btrigs?\b|cholesterol/,
  /\btsh\b|thyroid[\s-]stimulating|free\s*t[34]\b|\bft[34]\b|free thyroxine|\bpth\b(?!.*\binject)|parathyroid hormone(?!.*\b(?:inject|natpara))|parathormon\w*/,
  /kappa|lambda|light chains?|\bflc\b|prothrombin|thromboplastin|\bptt\b|\baptt\b|\binr\b/,
  // Two or three letters that only count at the start of a line with a number after ("ACE 45", "Serum C3 110", "PT, Plasma 12.1").
  new RegExp(`${PRE}(?:ace(?!\\s*-?\\s*i(?:nhibitor)?\\b)|c[34]|pt)\\b(?=[\\s:,(]*(?:(?:serum|plasma|blood|level|total)\\b[\\s:,)]*)?[<>]?\\d)`),
  /\b[tz][\s-]?scores?\b|\bdexa\b|bone density|ejection fraction|\blvef\b|\blvmi\b|\blvedd\b|\bfvc\b|\bfev1\b/,
  // Names shared with medicines, with a word that makes them a lab ("Serum potassium", "Calcium, urine", "Copper level").
  new RegExp(`\\b(?:${SPECIMEN})\\s+(?:${SHARED})\\b|\\b(?:${SHARED})\\b[\\s,;:(-]*(?:\\(?(?:${SPECIMEN}|level|wbc|leu[ck]ocyte\\w*|white\\b))`),
  /25[\s-]*(?:oh|hydroxy)\w*|calcidiol|cobalamin\w*(?=.*\b(?:serum|level)\b)|ceruloplasmin|acylcarnitine|half[\s-]?cystine|hemicystine/,
];
// Where in the (folded) text the first lab name starts, or -1.
export const labNameAt = (text) => {
  const t = foldText(text).replace(/\s+/g, " ").trim();
  let at = -1;
  LAB_NAMES.forEach((re) => { const m = re.exec(t); if (m && (at < 0 || m.index < at)) at = m.index; });
  return at;
};
export const namesLabOnly = (text) => labNameAt(text) >= 0;

// ---------- Units ----------
// The many ways a report writes the same unit, brought to the form the conversion rules know.
function cleanUnit(u) {
  let n = foldText(u).replace(/\s/g, "").replace(/^[([{]+|[)\]},;.:]+$/g, "");
  n = n.replace(/^mcg/, "ug").replace(/\/mcl$/, "/ul").replace(/mcmol|micromol/, "umol").replace(/^mcu/, "u");
  n = n.replace(/^(?:x|\*)?10(?:\^|e|\*\*|\*)?\(?(\d)\)?\//, "10^$1/").replace(/^x10e(\d)\//, "10^$1/");
  n = n.replace(/^(?:thou(?:sand)?|k)\/ul$/, "k/ul");
  n = n.replace(/\/(?:24h(?:r|rs|ours?)?|24hrs?|day|d|die|24std|tag|jour|dia)$/, "/24h");
  n = n.replace(/^(?:iu|ui|u\.i\.)\/l$/, "iu/l").replace(/^(?:miu|mui|uiu\/ml|mu)\/?l?$/, (m) => (m.startsWith("uiu") ? "uiu/ml" : "miu/l"));
  return n;
}
// Converts a value in a written unit to the saved unit. null when the unit isn't one this test can come in.
function toSaved(test, value, unit) {
  const n = cleanUnit(unit).replace(/(?:creat\w*|crea?|cr|prot\w*)$/, (m, i, all) => (/\/\w+$/.test(all.slice(0, i)) ? "" : m));
  const rule = RULES[test.metric];
  for (const cand of [n, cleanUnit(unit)]) {
    if (test.more && test.more[cand] !== undefined) return value * test.more[cand];
    const v = rule ? rule.convert(value, cand) : null;
    if (v !== null && v !== undefined && isFinite(v)) return v;
  }
  return null;
}
const looksLikeUnit = (t) => /[a-z%]/i.test(t) && (/[/%^*]/.test(t) || /^(?:mg|ug|ng|pg|mmol|umol|nmol|pmol|miu|iu|u|g|meq|sec|seconds?)$/i.test(foldText(t)));
const inTyp = (test, v) => v >= test.typ[0] && v <= test.typ[1];

// ---------- Dates ----------
const MONTHS = {};
[
  "january enero janvier januar gennaio janeiro jan ene janv gen",
  "february febrero fevrier februar febbraio fevereiro feb fev fevr febr",
  "march marzo mars marz marco mar mrz",
  "april abril avril aprile apr abr avr",
  "may mayo mai maggio maio mag",
  "june junio juin juni giugno junho jun giu",
  "july julio juillet juli luglio julho jul juil lug",
  "august agosto aout aug ago",
  "september septiembre setiembre septembre settembre setembro sep sept set",
  "october octubre octobre oktober ottobre outubro oct okt ott out",
  "november noviembre novembre novembro nov",
  "december diciembre decembre dezember dicembre dezembro desember dec dic dez des",
].forEach((names, i) => names.split(" ").forEach((n) => { MONTHS[n] = i + 1; }));
const MONTH_WORD = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");

const pad = (n) => String(n).padStart(2, "0");
function makeDate(y, m, d, latest) {
  y = Number(y); m = Number(m); d = Number(d);
  if (y < 100) y += y <= (Number(latest.slice(2, 4)) + 1) ? 2000 : 1900;
  if (!(y >= 1950 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return "";
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCMonth() !== m - 1) return "";
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  return iso > latest ? "" : iso;
}
// What the words just before a date say it is.
const LABELS = [
  ["skip", /birth|\bdob\b|d\.o\.b|born|nacimiento|naissance|geburt|nascita|nascimento|printed|print date|generated|\bpage\b|expires|downloaded|\bage\b|出生|生年月日/g],
  ["collected", /collect\w*|drawn|draw date|specimen|sample|taken|obtained|date of service|service date|observation|fecha de (?:toma|extraccion|recogida|muestra)|prelev\w*|entnahme|abnahme|prelievo|coleta|colheita|odber|provetatt|naytteenotto|採取|采集|採檢|采样/g],
  ["resulted", /result\w*|report\w*|received|final\w*|verified|released|informe|befund|referto|laudo|報告|报告|ordered/g],
];
function labelBefore(text, at) {
  const before = text.slice(Math.max(0, at - 42), at);
  let best = { kind: "", pos: -1 };
  LABELS.forEach(([kind, re]) => {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(before))) if (m.index > best.pos) best = { kind, pos: m.index };
  });
  return best.kind;
}
// Every date in a line of (folded) text: [{ date, at, end, label }]. Numbers like 03/02/2023 are read month first in
// the United States and day first elsewhere, unless one part can only be a day.
export function findDates(text, { region = "us", latest = new Date().toISOString().slice(0, 10) } = {}) {
  const out = [];
  const taken = [];
  const add = (m, iso) => {
    if (!iso) return;
    const at = m.index, end = m.index + m[0].length;
    if (taken.some(([a, b]) => at < b && end > a)) return;
    taken.push([at, end]);
    out.push({ date: iso, at, end, label: labelBefore(text, at) });
  };
  const each = (re, fn) => { let m; re.lastIndex = 0; while ((m = re.exec(text))) fn(m); };
  each(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/g, (m) => add(m, makeDate(m[1], m[2], m[3], latest)));
  each(/(?:^|[^\d.])((\d{4})[-/.](\d{1,2})[-/.](\d{1,2}))(?![\d.]*\d)/g, (m) => add({ index: m.index + m[0].indexOf(m[1]), 0: m[1] }, makeDate(m[2], m[3], m[4], latest)));
  each(new RegExp(`(?:^|[^a-z0-9])((\\d{1,2})(?:st|nd|rd|th|\\.|er|o)?[\\s.-]+(?:de\\s+|of\\s+)?(${MONTH_WORD})\\.?,?[\\s.-]+(?:de\\s+|del\\s+)?(\\d{4}))(?!\\d)`, "g"),
    (m) => add({ index: m.index + m[0].indexOf(m[1]), 0: m[1] }, makeDate(m[4], MONTHS[m[3]], m[2], latest)));
  each(new RegExp(`(?:^|[^a-z0-9])((${MONTH_WORD})\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?[.,]?\\s+(\\d{4}))(?!\\d)`, "g"),
    (m) => add({ index: m.index + m[0].indexOf(m[1]), 0: m[1] }, makeDate(m[4], MONTHS[m[2]], m[3], latest)));
  each(/(?:^|[^\d./-])((\d{1,2})([/.-])(\d{1,2})\3(\d{4}|\d{2}))(?![\d/-]|\.\d)/g, (m) => {
    const a = Number(m[2]), b = Number(m[4]);
    const dayFirst = m[3] === "." || a > 12 || (b <= 12 && region !== "us");
    add({ index: m.index + m[0].indexOf(m[1]), 0: m[1] }, dayFirst ? makeDate(m[5], b, a, latest) : makeDate(m[5], a, b, latest));
  });
  return out.sort((x, y) => x.at - y.at);
}

// ---------- Lines ----------
// Text pieces from one PDF page ([{ x, y, w, h, text }], y growing upward) become lines of words, each word keeping
// where it sits across the page so table columns can be told apart.
export function linesOf(items) {
  const rows = [];
  [...items].filter((it) => it && String(it.text || "").trim()).sort((a, b) => b.y - a.y || a.x - b.x).forEach((it) => {
    const tol = Math.max(2, (it.h || 10) * 0.45);
    const row = rows.find((r) => Math.abs(r.y - it.y) <= tol);
    if (row) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  });
  return rows.map((r) => {
    const words = [];
    r.items.sort((a, b) => a.x - b.x).forEach((it) => {
      const str = String(it.text);
      const per = (it.w || str.length * 5) / Math.max(1, str.length);
      const gapOk = (it.h || 10) * 0.25;
      let m;
      const re = /\S+/g;
      while ((m = re.exec(str))) {
        const x = it.x + m.index * per, x2 = x + m[0].length * per;
        const last = words[words.length - 1];
        // A word a PDF drew in two pieces, with no real gap between them, is put back together.
        if (last && m.index === 0 && !/\s$/.test(last.tail || "") && x - last.x2 < gapOk && x - last.x2 > -gapOk * 4) {
          last.t += m[0]; last.x2 = x2;
        } else words.push({ t: m[0], x, x2 });
        words[words.length - 1].tail = str.slice(m.index + m[0].length);
      }
    });
    return makeLine(words);
  }).filter((l) => l.words.length);
}
// For tests and plain text: each line of text, with a word's column standing in for where it sits on a page.
export const linesFromText = (text) => String(text).split(/\r?\n/).map((raw) => {
  const words = [];
  const re = /\S+/g;
  let m;
  while ((m = re.exec(raw))) words.push({ t: m[0], x: m.index * 6, x2: (m.index + m[0].length) * 6 });
  return makeLine(words);
}).filter((l) => l.words.length);

// ---------- Lines from a photo ----------
// What a phone's text reader (Apple Vision, Google ML Kit) saw in a picture becomes lines of words, like linesOf does
// for a PDF page. items: [{ text, x, y, w, h, words: [{ text, x, y, w, h }] }], 0 to 1000 across and up the picture.
// A photo differs from a PDF in three ways, all handled here:
//  - It is rarely straight. A page tilted by one degree already puts the two ends of a table row at different heights,
//    so the tilt is measured first (the slant at which the text falls into the sharpest rows) and taken out.
//  - The reader gives a box for each word where it can (`words`). Without them a piece of text that spans several
//    table columns has only one box, and where each word sits has to be estimated; such a line is marked `approx`,
//    and findLabs doesn't trust it to say which column a number is under.
//  - Boxes vary in height from word to word, so rows are told apart by the middle of each box, not its bottom edge.
// aspect: the picture's width divided by its height, when known; with it the tilt is also taken out of where each
// word sits across the page (a tilted table's lower rows are shifted sideways from its headings).
export function ocrLines(items, { aspect = 0 } = {}) {
  const num = (v) => (isFinite(Number(v)) ? Number(v) : 0);
  const box = (it) => ({ text: String(it.text).trim(), x: num(it.x), y: num(it.y), w: Math.max(0, num(it.w)), h: num(it.h) > 0 ? num(it.h) : 10 });
  const pieces = [];
  (items || []).forEach((raw) => {
    if (!raw || typeof raw.text !== "string" || !raw.text.trim()) return;
    const line = box(raw);
    const count = line.text.split(/\s+/).length;
    const words = (Array.isArray(raw.words) ? raw.words : []).filter((w) => w && typeof w.text === "string" && w.text.trim()).map(box);
    // The reader's own word boxes are used when there is one for each word and they are different boxes.
    const own = words.length === count && words.every((w) => w.w > 0 && !/\s/.test(w.text))
      && (count === 1 || new Set(words.map((w) => Math.round(w.x * 10))).size === count);
    if (own) words.forEach((w) => pieces.push({ ...w, exact: true }));
    else pieces.push({ ...line, count, exact: count === 1 });
  });
  if (!pieces.length) return [];
  // How wide a letter is for its height, from the single words. A longer piece that is no wider than its letters need
  // has no hidden gaps in it, so its words can be placed by counting letters.
  const ratios = pieces.filter((p) => p.exact && p.text.length >= 2 && p.w > 0).map((p) => p.w / (p.text.length * p.h)).sort((a, b) => a - b);
  const ratio = ratios.length >= 3 ? ratios[ratios.length >> 1] : 0;
  pieces.forEach((p) => { if (!p.exact && ratio && p.w <= ratio * p.text.length * p.h * 1.35) p.exact = true; });

  const cx = (p) => p.x + p.w / 2, cy = (p) => p.y + p.h / 2;
  const heights = pieces.map((p) => p.h).sort((a, b) => a - b);
  const mh = heights[heights.length >> 1];
  // The tilt: the slant (rise per 1000 across) at which the middles of the boxes pile up into the sharpest rows.
  let slant = 0;
  if (pieces.length >= 4) {
    const bin = Math.max(1, mh * 0.4);
    const sharp = (k) => {
      let total = 0;
      for (const shift of [0, 0.5]) {
        const counts = new Map();
        pieces.forEach((p) => { const b = Math.floor((cy(p) - k * (cx(p) - 500)) / bin + shift); counts.set(b, (counts.get(b) || 0) + 1); });
        counts.forEach((c) => { total += c * c; });
      }
      return total * (1 - Math.abs(k) * 0.15);
    };
    let best = sharp(0);
    for (let step = 1; step <= 150; step++) {
      for (const k of [step * 0.003, -step * 0.003]) { const v = sharp(k); if (v > best * 1.0001) { best = v; slant = k; } }
    }
  }
  if (slant && aspect > 0) {
    const side = slant / (aspect * aspect);
    pieces.forEach((p) => { p.x += side * (cy(p) - 500); });
  }
  const rows = [];
  pieces.map((p) => ({ p, y: cy(p) - slant * (cx(p) - 500) })).sort((a, b) => b.y - a.y || a.p.x - b.p.x).forEach(({ p, y }) => {
    const tol = Math.max(2, Math.min(p.h, mh * 1.5) * 0.45);
    // Two pieces that sit one above the other (a heading written over two lines) are never the same row.
    const clear = (r) => r.items.every((q) => Math.min(q.x + q.w, p.x + p.w) - Math.max(q.x, p.x) <= Math.min(q.w, p.w) * 0.2);
    const row = rows.find((r) => Math.abs(r.y - y) <= tol && clear(r));
    if (row) { row.y = (row.y * row.items.length + y) / (row.items.length + 1); row.items.push(p); } else rows.push({ y, items: [p] });
  });
  return rows.sort((a, b) => b.y - a.y).map((r) => {
    const words = [];
    r.items.sort((a, b) => a.x - b.x).forEach((p) => {
      const per = (p.w || p.text.length * 5) / Math.max(1, p.text.length);
      const re = /\S+/g;
      let m;
      while ((m = re.exec(p.text))) words.push({ t: m[0], x: p.x + m.index * per, x2: p.x + (m.index + m[0].length) * per });
    });
    const line = makeLine(words);
    if (r.items.some((p) => !p.exact)) line.approx = true;
    return line;
  }).filter((l) => l.words.length);
}

// "1.18mg/dL" written with no space is two words: the number and its unit.
const unglue = (words) => words.flatMap((w) => {
  const m = /^([<>≤≥]?\d+(?:[.,]\d+)?)((?:[a-zµμ]+\/[\w/µμ.]+)|%)$/i.exec(w.t);
  if (!m) return [w];
  const cut = w.x + (w.x2 - w.x) * (m[1].length / w.t.length);
  return [{ t: m[1], x: w.x, x2: cut }, { t: m[2], x: cut, x2: w.x2 }];
});
// A result printed inside a drawn box reads as "|__4.27__|" or "L_4.27_]": the lines of the box are taken off the
// number, and words that are only box lines are dropped. A footnote mark printed small after a name ("plasma01",
// the lab's code on LabCorp reports) is taken off the word.
// A "less than" sign as a reader may give it ("‹0.30", "＜0.30"), a box line stuck to it ("L<0.30", "—<0.30"), a
// missing leading zero ("<.30") and a letter O for a zero ("<0.3O") are put right. This is done only for a number that
// carries the sign, where there is no doubt that a number is meant.
const signed = (t) => {
  let v = t.replace(/^[‹〈⟨˂﹤＜«](?=$|[\d.Oo])/, "<").replace(/^[›〉⟩˃﹥＞»](?=$|[\d.Oo])/, ">");
  v = v.replace(/^[lLiI|[\]_—–-]+(?=[<>][\d.Oo])/, "");
  if (/^[<>][\dOo]*[.,]?[\dOo]+[.,;]?$/.test(v) && /\d/.test(v)) v = v.replace(/[Oo]/g, "0").replace(/^([<>])([.,])/, "$10$2");
  return v;
};
const unbox = (words) => {
  const out = words.flatMap((w) => {
    const t = signed(w.t);
    if (t !== w.t) w = { ...w, t };
    if (/^(?:l?_+[|\]]?|[|_[\]])$/i.test(w.t)) return [];
    const m = /^(?:l?_+|[|[\]]+_*)?([<>≤≥]?\d+(?:[.,]\d+)?)(?:_+[|[\]]*|[|[\]]+)?$/i.exec(w.t);
    if (m && m[1] !== w.t) return [{ ...w, t: m[1] }];
    const f = /^([a-z]{4,}[,;]?)0[1-9]$/i.exec(w.t);
    return f ? [{ ...w, t: f[1] }] : [w];
  });
  // "< 0.30" read as two words is one number.
  for (let k = out.length - 2; k >= 0; k--) {
    if (/^[<>≤≥]$/.test(out[k].t) && /^(?:\d|[.,]\d)/.test(out[k + 1].t)) out.splice(k, 2, { ...out[k], t: signed(out[k].t + out[k + 1].t), x2: out[k + 1].x2 });
  }
  return out;
};
function makeLine(list) {
  const words = unbox(unglue(list));
  let text = "";
  const at = [];
  words.forEach((w, i) => { if (i) text += " "; at.push(text.length); text += w.t; });
  return { words, at, raw: text, text: foldText(text) };
}
// foldText can change a string's length (ligatures), so word positions are found again in the folded text.
function foldedLine(line) {
  if (line.fat) return line;
  let text = "";
  line.fat = line.words.map((w, i) => { if (i) text += " "; const a = text.length; text += foldText(w.t); return a; });
  line.text = text;
  line.fw = line.words.map((w) => foldText(w.t));
  return line;
}
// A line of column headings, split where the gap between two words is wider than a space: [{ x1, x2, text }].
function headingCells(line) {
  const widths = line.words.map((w) => (w.x2 - w.x) / Math.max(1, w.t.length)).filter((v) => v > 0).sort((a, b) => a - b);
  const cw = widths.length ? widths[widths.length >> 1] : 0;
  const cells = [];
  line.words.forEach((w, k) => {
    const last = cells[cells.length - 1];
    if (last && cw && w.x - last.x2 <= cw * 1.9) { last.x2 = w.x2; last.text += ` ${line.fw[k]}`; } else cells.push({ x1: w.x, x2: w.x2, text: line.fw[k] });
  });
  return cells;
}
const wordAt = (line, pos) => { let k = 0; for (let i = 0; i < line.fat.length; i++) if (line.fat[i] <= pos) k = i; return k; };
const center = (w) => (w.x + w.x2) / 2;

// ---------- Numbers ----------
// "1.18", "1,18", "1,200", "1.18H", "<0.5". Returns { value, censored } or null.
function readNumber(tok, region) {
  const m = /^([<>≤≥]?)=?(\d{1,7}(?:[.,]\d{1,4})*)(?:\*|\(?[hl]\)?|high|low)?[.,;]?$/i.exec(tok);
  if (!m) return null;
  let s = m[2];
  const commas = (s.match(/,/g) || []).length, dots = (s.match(/\./g) || []).length;
  if (commas && dots) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (commas > 1 || dots > 1) s = s.replace(/[.,]/g, "");
  else if (commas) s = region === "us" && /,\d{3}$/.test(s) ? s.replace(",", "") : s.replace(",", ".");
  const value = Number(s);
  return isFinite(value) ? { value, censored: Boolean(m[1]), sign: m[1], raw: s } : null;
}
const isRangeTok = (t) => /^[<>≤≥]?\d+(?:[.,]\d+)?[-–]\d+(?:[.,]\d+)?$/.test(t);
const DOSE_WORD = /^(?:mg|mcg|ug|g|gm|grams?|units?|iu|meq|ml|tab(?:let)?s?|cap(?:sule)?s?|puffs?|drops?|sprays?|packets?)[,;.]?$/;
const FOOTNOTE = /^[0o][1-9il]$/i;
const FLAG_TOK = /^(?:\(?[hl]\)?|\*+|high|low|abnormal|normal|a|c|critical|!+|↑|↓)$/i;
// Words allowed between a test's name and its number ("Creatinine, Serum: 1.18").
const BETWEEN = /^(?:serum|plasma|blood|whole|total|count|ct|complement|component|24|24h|24hr|24-hour|24-hr|h|hr|hrs|hours?|timed|collection|excretion|output|wbc|leu[ck]ocytes?|white|cells?|light|lt|chains?|flc|quant|urine|urinary|urin|orina|random|spot|ur|u|level|result|value|fasting|cholesterol|chol|c|mass|activity|concentration|conc|test|assay|quant\w*|direct|calc\w*|high|sensitiv\w*|hs|intact|free|s|p|b|se|pl|t|i|25|oh|25-oh|hydroxy|25-hydroxy|iii?|gen|5th|generation|suero|sangre|plasmatic[oa]|serique|im|in|l|\W+)$/;

// The test a line names, if any: { test, s, e } (where the name sits in the folded text).
function testsOn(line) {
  const text = line.text;
  const found = [];
  const taken = [];
  TESTS.forEach((test) => {
    const re = new RegExp(test.re.source, "g");
    let m;
    while ((m = re.exec(text))) {
      if (!m[0]) { re.lastIndex++; continue; }
      const s = m.index, e = s + m[0].length;
      // The same words can be two tests ("oxalate" in urine or in plasma, "cystine" in white cells or in urine):
      // the later one is kept as an alternative, and the words around the name decide (see pick).
      const first = found.find((f) => s < f.e && e > f.s);
      if (first) { if (!first.alts.some((a) => a.test === test)) first.alts.push({ test, s, e }); continue; }
      if (taken.some(([a, b]) => s < b && e > a)) continue;
      taken.push([s, e]);
      found.push({ test, s, e, alts: [] });
    }
  });
  return found.sort((a, b) => a.s - b.s);
}
// The test a name stands for, given the words around it: the first of the name's tests whose "not" and "need" agree.
// Returns { test, s, e } (the alternative's own place in the text), or null.
const pick = (hit, region) => [hit, ...(hit.alts || [])].find((a) => fits(a.test, region)) || null;
// "24" in "24 hr urine" or "24-hour" belongs to a test's name; it is not a result.
const isHours = (line, i) => /^24-?(?:h|hr|hrs|hours?)[,;:]?$/.test(line.fw[i]) || (line.fw[i] === "24" && /^(?:h|hr|hrs|hours?|std|heures?|horas?)\b/.test(line.fw[i + 1] || ""));
// The name region a test's "not" and "need" words are checked in: the line up to its first number after the name.
function nameRegion(line, hit, nextStart) {
  const from = wordAt(line, hit.e - 1) + 1;
  let end = nextStart === undefined ? line.text.length : nextStart;
  for (let i = from; i < line.words.length; i++) {
    if (line.fat[i] >= end) break;
    if (/^[<>≤≥]?\d/.test(line.fw[i]) && !/^\d+[a-z]/.test(line.fw[i]) && !isHours(line, i)) { end = line.fat[i]; break; }
  }
  // Words before the name count too ("Urine creatinine"), back to the previous test or the start of the line.
  return line.text.slice(hit.from || 0, end);
}
const fits = (test, region) => !(test.not && new RegExp(test.not.source).test(region)) && (!test.need || new RegExp(test.need.source).test(region));

// The unit written after a value (skipping flags and the normal range), or in brackets by the name.
function unitNear(line, test, fromWord, regionText) {
  for (let i = fromWord, seen = 0; i < line.words.length && seen < 6; i++, seen++) {
    const t = line.words[i].t;
    if (FLAG_TOK.test(t) || isRangeTok(t) || /^[-–]$/.test(t) || readNumber(t, "us")) continue;
    const two = i + 1 < line.words.length ? t + line.words[i + 1].t : "";
    const three = i + 2 < line.words.length ? two + line.words[i + 2].t : "";
    if (toSaved(test, 1, t) !== null) return { unit: t };
    if (two && toSaved(test, 1, two) !== null) return { unit: two };
    if (three && /^\/$|\/$/.test(line.words[i + 1].t) && toSaved(test, 1, three) !== null) return { unit: three };
    if (looksLikeUnit(t)) return { unit: t, unknown: true };
  }
  const inBrackets = /[([]\s*([^()[\]]{1,24})\s*[)\]]/.exec(regionText);
  if (inBrackets && toSaved(test, 1, inBrackets[1]) !== null) return { unit: inBrackets[1].trim() };
  return null;
}
// A value with no unit written: the usual unit where the patient lives, unless only the other one gives a sensible number.
function guessUnit(test, value, region) {
  const order = region === "us" ? test.units : [...test.units].reverse();
  const sensible = order.find((u) => { const v = toSaved(test, value, u); return v !== null && inTyp(test, v); });
  return sensible === undefined ? order[0] : sensible;
}

// ---------- Reading a page ----------
const RANK = { collected: 3, resulted: 2, "": 1 };
// How a unit is written on the review page, however the report spelled it.
const SHOW_UNIT = { "mg/dl": "mg/dL", "umol/l": "µmol/L", "mmol/l": "mmol/L", "g/dl": "g/dL", "g/l": "g/L", "ng/ml": "ng/mL", "pg/ml": "pg/mL",
  "nmol/l": "nmol/L", "pmol/l": "pmol/L", "ug/ml": "µg/mL", "ug/dl": "µg/dL", "ng/l": "ng/L", "ng/dl": "ng/dL", "mg/l": "mg/L", "u/l": "U/L", "iu/l": "IU/L",
  "miu/l": "mIU/L", "uiu/ml": "µIU/mL", "10^3/ul": "×10³/µL", "10^9/l": "×10⁹/L", "k/ul": "K/µL", "mg/24h": "mg/24 h", "mmol/24h": "mmol/24 h",
  "nmol/h/ml": "nmol/h/mL" };

// Column headings over several lines: words that overlap across the page are one column. Returns the columns whose
// heading reads as a date ([{ x, date }]), left to right.
function stackedDates(block, opts) {
  const words = block.flatMap((l, r) => l.words.map((w) => ({ ...w, r })));
  const group = words.map((_, k) => k);
  const top = (k) => (group[k] === k ? k : (group[k] = top(group[k])));
  // "Above one another" means overlapping by more than a sliver (a photo's boxes aren't exact).
  const share = (a, b) => Math.min(a.x2, b.x2) - Math.max(a.x, b.x) > Math.min(a.x2 - a.x, b.x2 - b.x) * 0.15;
  words.forEach((a, j) => words.forEach((b, k) => { if (k > j && a.r !== b.r && share(a, b)) group[top(k)] = top(j); }));
  const cols = {};
  words.forEach((w, k) => { (cols[top(k)] = cols[top(k)] || []).push(w); });
  const out = [];
  Object.values(cols).forEach((list) => {
    if (!list.some((w) => w.r === 0) || new Set(list.map((w) => w.r)).size < 2) return;
    // The words a column takes from one line must be next to each other there ("NOV 19"), or two columns have run together.
    const apart = block.some((l, r) => { const at = l.words.map((w, k) => (list.some((x) => x.r === r && x.x === w.x && x.t === w.t) ? k : -1)).filter((k) => k >= 0); return at.length > 1 && at[at.length - 1] - at[0] !== at.length - 1; });
    if (apart) return;
    const text = foldText([...list].sort((a, b) => a.r - b.r || a.x - b.x).map((w) => w.t).join(" "));
    const d = findDates(text, opts);
    if (d.length !== 1 || d[0].label) return;
    // A month name left over next to the date means two columns have run together ("OCT 29 AUG 29 2012"): not trusted.
    if (new RegExp(`(?:^|[^a-z])(?:${MONTH_WORD})(?![a-z])`).test(text.slice(0, d[0].at) + " " + text.slice(d[0].end))) return;
    const x1 = Math.min(...list.map((w) => w.x)), x2 = Math.max(...list.map((w) => w.x2));
    out.push({ date: d[0].date, x: (x1 + x2) / 2, x1, x2 });
  });
  return out.sort((a, b) => a.x - b.x);
}

// pages: [{ page, lines }] (lines from linesOf or linesFromText). allowed: the tests this person's condition charts
// (a Set of ids, or null for all). Returns { found: [{ metric, date, value, unit, page, text, flags }], undated, badUnit,
// noDate }. noDate: results read in full except for their date (the same shape with date ""), so the patient can be
// asked for it; `undated` also counts numbers that couldn't be placed at all.
// flags: "unit" (assumed), "date" (not clearly stated), "unusual" (outside the usual span of values), "below" and
// "above" (the report says "<0.30" or ">150": not a measured number. A "<" result has the value 0, a ">" result has
// the limit as its value; `limit` is how it was printed).
export function findLabs(pages, { allowed = null, region = "us", latest } = {}) {
  const opts = { region, latest: latest || new Date().toISOString().slice(0, 10) };
  const found = [];
  const noDate = [];
  let undated = 0, badUnit = 0;
  let carry = ""; // the last clear date on an earlier page
  (pages || []).forEach((pg) => {
    const lines = (pg.lines || []).map(foldedLine);
    const dates = lines.map((l) => findDates(l.text, opts));
    // A report with a "Previous Result and Date" column beside the current result (LabCorp): a number with a date
    // right after it is the earlier result and its own date. That date must never be given to the current result.
    let prevHead = false;
    lines.forEach((l, i) => {
      // (A reader can split a heading's words, so the heading is looked for with the spaces taken out.)
      if (/previousresult|resultanddate|currentresultandflag/.test(l.text.replace(/\s+/g, ""))) { prevHead = true; return; }
      if (!prevHead) return;
      dates[i].forEach((d) => {
        const k = wordAt(l, d.at);
        const n = k > 0 ? readNumber(l.words[k - 1].t, region) : null;
        if (n && !isRangeTok(l.words[k - 1].t)) { d.prev = { k: k - 1, n }; d.label = "skip"; }
      });
    });
    // The unit of a result printed without one, when the lab's own notes under the result give it ("Results less
    // than 0.30 ng/mL are below the quantitation limit", "Reference Interval: 1.37 - 4.04 ug/mL").
    const unitInNotes = (i, test) => {
      const seen = new Set();
      for (let j = i + 1; j < Math.min(lines.length, i + 16); j++) {
        const l = lines[j];
        if (testsOn(l).some((h) => { const t = pick(h, nameRegion(l, h)); return t && t.test.metric !== test.metric; })) break;
        if (/current result|^test\b.*\bresult/.test(l.text)) break;
        if (!/reference|interval|range|normal|limit|less than|below|greater than|above/.test(l.text)) continue;
        l.words.forEach((w, k) => {
          if (k && readNumber(l.words[k - 1].t.replace(/^[(]/, ""), region) || (k && isRangeTok(l.words[k - 1].t))) {
            const u = w.t.replace(/[).,;]+$/, "");
            const fixed = test.metric === "gb3" && cleanUnit(u) === "pg/ml" ? "ug/mL" : u;
            if (looksLikeUnit(fixed) && toSaved(test, 1, fixed) !== null) seen.add(cleanUnit(fixed));
          }
        });
      }
      return seen.size === 1 ? { unit: [...seen][0], fromNotes: true } : null;
    };
    // The date a result on line i belongs to, when its own line has none.
    const dateFor = (i) => {
      const usable = (k) => dates[k].filter((d) => d.label !== "skip");
      for (const rank of [3, 2]) {
        for (let k = i; k >= 0; k--) { const d = usable(k).find((x) => RANK[x.label] === rank); if (d) return { date: d.date, sure: true }; }
        if (rank === 3) for (let k = i + 1; k < lines.length; k++) { const d = usable(k).find((x) => RANK[x.label] === 3); if (d) return { date: d.date, sure: true }; }
      }
      for (let k = i; k >= 0; k--) if (usable(k).length) return { date: usable(k)[0].date, sure: false };
      for (let k = i + 1; k < lines.length; k++) if (usable(k).length) return { date: usable(k)[0].date, sure: false };
      return carry ? { date: carry, sure: false } : null;
    };
    const push = (test, n, unitInfo, when, line, extraFlags = []) => {
      const value = typeof n === "number" ? n : n.value;
      if (allowed && !allowed.has(test.metric)) return;
      if (!when) undated++;
      let unit, guessed = false;
      if (unitInfo && unitInfo.fromNotes) guessed = true;
      // Plasma Gb3 is never measured in pg/mL: a text reader has seen the µ of µg/mL as a p. Flagged for the patient to check.
      if (unitInfo && test.metric === "gb3" && cleanUnit(unitInfo.unit) === "pg/ml") { unitInfo = { unit: "ug/ml" }; guessed = true; }
      if (unitInfo && unitInfo.unknown) { badUnit++; return; }
      if (unitInfo) unit = unitInfo.unit;
      else { unit = guessUnit(test, value, region); guessed = test.units[0] !== ""; }
      const saved = toSaved(test, value, unit);
      if (saved === null) { badUnit++; return; }
      const flags = [...extraFlags];
      if (guessed) flags.push("unit");
      if (when && !when.sure) flags.push("date");
      const sign = typeof n === "number" ? "" : n.sign || "";
      if (sign) flags.push(/[<≤]/.test(sign) ? "below" : "above");
      else if (!inTyp(test, saved)) flags.push("unusual");
      const shown = SHOW_UNIT[cleanUnit(unit)] || unit;
      // A result printed as "<0.30" was too low to measure: it counts as 0 (the owner's rule). `limit` keeps what was printed.
      const below = /[<≤]/.test(sign);
      const out = { metric: test.metric, date: when ? when.date : "", value: below ? 0 : Math.round(saved * 1e4) / 1e4, unit: shown,
        page: pg.page, text: line.raw.slice(0, 140), flags };
      if (sign) out.limit = `${below ? "<" : ">"}${n.raw} ${shown}`.trim();
      (when ? found : noDate).push(out);
    };

    let dateCols = null; // dates across the top: [{ x, date }]
    let testCols = null; // tests across the top: [{ x, test, unit }]
    let skipTo = -1; // the lines of a column heading already read
    const namesTest = (l) => testsOn(l).some((h) => pick(h, nameRegion(l, h)));
    lines.forEach((line, i) => {
      if (i < skipTo) return;
      // Dates across the top written over two or three lines ("NOV 19" / "2012" / "14:32"): words that sit above one
      // another are joined into one heading per column, and each column's heading is read for a date.
      for (const n of [3, 2]) {
        const block = lines.slice(i, i + n);
        // No line of it may hold a whole date of its own (a line of dates is read below, the usual way).
        if (block.length < n || block.some((l, k) => dates[i + k].length) || block.some(namesTest)) continue;
        const cols = stackedDates(block, opts);
        if (cols.length >= 2) { dateCols = cols; dateCols.approx = block.some((l) => l.approx); testCols = null; skipTo = i + n; return; }
      }
      const hits = testsOn(line);
      // Two names before one number are one name ("Cystine, WBC 0.4", "Leukocyte cystine 0.4"): each is judged with
      // the other's words. On a line of headings (no numbers) each name is judged by the words up to the next name.
      const isNum = (j) => /^[<>≤≥]?\d/.test(line.fw[j]) && !/^\d+[a-z]/.test(line.fw[j]) && !isHours(line, j);
      const numIn = (a, b) => line.words.some((w, j) => line.fat[j] >= a && line.fat[j] < b && isNum(j));
      hits.forEach((h, k) => {
        const lineEnd = line.text.length;
        h.from = !k ? 0 : numIn(hits[k - 1].e, h.s) || !numIn(h.e, lineEnd) ? hits[k - 1].e : hits[k - 1].from;
        const next = k + 1 < hits.length ? hits[k + 1].s : undefined;
        h.region = nameRegion(line, h, next !== undefined && !numIn(h.e, next) && numIn(next, lineEnd) ? undefined : next);
      });
      const named = hits.filter((h) => { const t = pick(h, h.region); if (t) { h.test = t.test; h.s = Math.min(h.s, t.s); h.e = Math.max(h.e, t.e); } return Boolean(t); });
      const own = dates[i].filter((d) => d.label !== "skip");
      // Numbers on the line, leaving out the parts of a date and the "25" of "25 OH vitamin D".
      const numberWords = line.words.map((w, k) => ({ k, w, n: readNumber(w.t, region) })).filter((x) => x.n && !isRangeTok(x.w.t)
        && !dates[i].some((d) => line.fat[x.k] >= d.at && line.fat[x.k] < d.end)
        && !/^(?:oh|hydroxy)/.test(line.fw[x.k + 1] || "") && !isHours(line, x.k))
        .filter((x, _, all) => {
          // "0.60 - 1.30" written as three words is the normal range, not two results.
          const dash = (k) => /^(?:-|to)$/.test(line.fw[k] || "");
          const num = (k) => all.some((y) => y.k === k && !/^0[1-9]$/.test(y.w.t));
          return !(dash(x.k + 1) && num(x.k + 2)) && !(dash(x.k - 1) && num(x.k - 2));
        })
        // A footnote mark after the name ("GL-3, plasma 01 4.27") is not a result (no result is printed "01"),
        // and the earlier result in a "Previous Result and Date" column is read on its own (see prevOf).
        .filter((x) => !/^0[1-9]$/.test(x.w.t) && !dates[i].some((d) => d.prev && d.prev.k === x.k))
        // In a results table the footnote mark can also be read as "0", "1" or "0l": not the result when a number
        // with a decimal point or a "<" follows it.
        .filter((x, _, all) => !(prevHead && /^(?:[01]|0[il])$/i.test(x.w.t) && all.some((y) => y.k > x.k && /[<>≤≥.,]/.test(y.w.t.replace(/[.,;]$/, "")))));

      // A row of dates with no test on it starts a table with dates across the top.
      if (!named.length && own.length >= 2 && new Set(own.map((d) => d.date)).size >= 2 && own.every((d) => !d.label)) {
        dateCols = own.map((d) => { const x1 = line.words[wordAt(line, d.at)].x, x2 = line.words[wordAt(line, d.end - 1)].x2; return { date: d.date, x: (x1 + x2) / 2, x1, x2 }; });
        dateCols.approx = Boolean(line.approx);
        testCols = null;
        return;
      }
      // Column headings with a test among them ("Date | Serum Creatinine | eGFR"), over rows that each start with a
      // date. The headings are told apart by the gaps between them, so each test is judged by its own heading only,
      // and a number counts for the heading it sits under. One test alone on a line, over such rows, heads a list of
      // that test's results ("Creatinine" / "11/02/2026 1.2" / "10/01/2026 1.1").
      if (hits.length && !numberWords.length && !own.length) {
        // A heading can run over two lines ("Urine" above "Creatinine", "(mg/dL)" under it): the words right above
        // and below a heading are read with it.
        const plainLine = (j) => j >= 0 && j < lines.length && !dates[j].length && !lines[j].words.some((w) => readNumber(w.t, region));
        const near = (j, c) => (plainLine(j) ? lines[j].words.map((w, k) => ({ w, t: lines[j].fw[k] }))
          .filter(({ w }) => Math.min(w.x2, c.x2) - Math.max(w.x, c.x1) > Math.min(w.x2 - w.x, c.x2 - c.x1) * 0.3).map(({ t }) => t).join(" ") : "");
        const cells = headingCells(line).map((c) => {
          const whole = `${near(i - 1, c)} ${c.text} ${near(i + 1, c)}`.trim();
          const fit = testsOn({ text: c.text }).map((h) => pick(h, whole)).filter(Boolean);
          const u = /[([]\s*([^()[\]]{1,24})\s*[)\]]/.exec(whole);
          const test = fit.length === 1 ? fit[0].test : null;
          return { x: (c.x1 + c.x2) / 2, x1: c.x1, x2: c.x2, test, unit: test && u && toSaved(test, 1, u[1]) !== null ? { unit: u[1].trim() } : null };
        });
        const withTest = cells.filter((c) => c.test).length;
        const rowAhead = [i + 1, i + 2].some((j) => {
          if (j >= lines.length || (j === i + 2 && (dates[i + 1].length || namesTest(lines[i + 1])))) return false;
          const d = dates[j].filter((x) => x.label !== "skip");
          return d.length === 1 && d[0].at <= 14 && !namesTest(lines[j])
            && lines[j].words.some((w, k) => readNumber(w.t, region) && !isRangeTok(w.t) && !dates[j].some((x) => lines[j].fat[k] >= x.at && lines[j].fat[k] < x.end));
        });
        if (withTest && (cells.length > 1 || named.length < 2) && (withTest >= 2 || rowAhead)) {
          testCols = cells;
          testCols.single = cells.length === 1;
          testCols.approx = Boolean(line.approx);
          dateCols = null;
          return;
        }
      }
      // A row of test names with no numbers starts a table with tests across the top.
      if (new Set(named.map((h) => h.test.metric)).size >= 2 && !numberWords.length) {
        testCols = named.map((h) => {
          const w1 = line.words[wordAt(line, h.s)], w2 = line.words[wordAt(line, h.e - 1)];
          const u = /^\s*[([]\s*([^()[\]]{1,24})\s*[)\]]/.exec(line.text.slice(h.e));
          return { test: h.test, x: (w1.x + w2.x2) / 2, unit: u && toSaved(h.test, 1, u[1]) !== null ? { unit: u[1].trim() } : null };
        });
        testCols.approx = Boolean(line.approx);
        dateCols = null;
        return;
      }
      const spacing = (cols) => Math.min(...cols.slice(1).map((c, k) => Math.abs(c.x - cols[k].x)));
      // The column a word is under: the nearest one, when the word also sits under that column's own heading (within
      // half the heading's width). Going by the gap between columns alone would put a number under the wrong date
      // when a heading in between couldn't be read.
      const nearest = (cols, x, w) => {
        const c = cols.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
        if (Math.abs(c.x - x) > spacing(cols) * 0.45) return null;
        if (w && c.x1 !== undefined) { const m = (c.x2 - c.x1) * 0.5; if (w.x2 < c.x1 - m || w.x > c.x2 + m) return null; }
        return c;
      };

      // One date per row, under a row of test names.
      if (testCols && !named.length && own.length === 1 && own[0].at <= 14 && numberWords.length) {
        // In a photo read without word positions, which column a number is under can't be told: nothing is taken.
        if (testCols.single) {
          // A list of one test's results: the row's only number is the result, with its unit after it if written.
          // Nothing else may be on the row but the date (and time), the number, its unit, a flag and the normal range.
          const col = testCols[0];
          const extra = line.words.some((w, k) => {
            if (dates[i].some((d) => line.fat[k] >= d.at && line.fat[k] < d.end)) return false;
            const t = line.fw[k].replace(/[,;]+$/, "");
            return !(readNumber(w.t, region) || isRangeTok(w.t) || FLAG_TOK.test(w.t) || /^(?:-|–|to|at|\d{1,2}:\d{2}(?::\d{2})?(?:am|pm)?|am|pm|[([]?(?:ref\.?|reference|range|normal):?)$/.test(t)
              || looksLikeUnit(w.t.replace(/^[([]|[)\]]$/g, "")) || toSaved(col.test, 1, w.t) !== null);
          });
          if (numberWords.length === 1 && !extra) {
            push(col.test, numberWords[0].n, unitNear(line, col.test, numberWords[0].k + 1, "") || col.unit, { date: own[0].date, sure: true }, line);
          } else testCols = null;
          return;
        }
        if (testCols.approx || line.approx) { undated += numberWords.length; return; }
        numberWords.forEach(({ w, n }) => {
          // The nearest heading, test or not, so a number under "eGFR" is never taken for the test beside it.
          const col = nearest(testCols, center(w));
          if (col && col.test) push(col.test, n, col.unit, { date: own[0].date, sure: true }, line);
        });
        return;
      }
      // A list of one test's results ends at the first line that isn't a dated result.
      if (testCols && testCols.single) testCols = null;
      // A new "Collected" line means the table above has ended.
      if (own.some((d) => d.label === "collected")) { dateCols = null; testCols = null; }
      if (!named.length) return;
      // The earlier result and its date, from a "Previous Result and Date" column.
      if (named.length === 1) dates[i].filter((d) => d.prev).forEach((d) => {
        const h = named[0];
        push(h.test, d.prev.n, unitNear(line, h.test, d.prev.k + 1, h.region) || unitInNotes(i, h.test), { date: d.date, sure: true }, line);
      });
      // The test's name on a line of its own, with its result on one of the next lines, the way phone apps and patient
      // portals show results ("Creatinine" / "Normal range: 0.60 - 1.30 mg/dL" / "1.18 mg/dL"). Only taken when the
      // number has a unit that belongs to the test, so a stray number is never read as a result.
      if (named.length === 1 && !numberWords.length && !dateCols && !testCols) {
        const h = named[0];
        for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
          const nx = lines[j];
          if (testsOn(nx).some((x) => pick(x, nameRegion(nx, x)))) break;
          let k = 0;
          // Words that may stand before the number: "Your value:", the specimen, a footnote mark, a line of a drawn box.
          const lead = (q) => /^(?:your|value|result|results|serum|plasma|blood|l|\W*)$/.test(nx.fw[q].replace(/[^a-z0-9]+$/, "")) || FOOTNOTE.test(nx.fw[q]) || /^0[1-9]$/.test(nx.fw[q]);
          while (k < nx.words.length && k < 4 && lead(k)) k++;
          const n = k < nx.words.length ? readNumber(nx.words[k].t, region) : null;
          if (!n) continue;
          const after = nx.fw[k + 1] || "";
          // "<1.30 mg/dL" under a name is more often the normal range than the result, except in a results table.
          if ((n.censored && !prevHead) || /^(?:-|to)$/.test(after) || isRangeTok(nx.words[k].t)) continue;
          const u = nx.words[k + 1] ? nx.words[k + 1].t : "";
          let unit = (u && toSaved(h.test, 1, u) !== null && !readNumber(u, region)) ? { unit: u } : null;
          // Under a "Current Result" heading, a line that is only the number is the result of the name above it.
          const alone = prevHead && nx.words.every((w, q) => q <= k || FLAG_TOK.test(w.t) || !/[a-z0-9]/i.test(w.t));
          if (!unit && alone) unit = unitInNotes(j, h.test) || { unit: guessUnit(h.test, n.value, region), fromNotes: true };
          if (unit || (h.test.units[0] === "" && !u)) {
            const ownNx = dates[j].filter((d) => d.label !== "skip");
            push(h.test, n, unit, ownNx.length === 1 ? { date: ownNx[0].date, sure: true } : dateFor(j), nx);
          }
          break;
        }
        return;
      }
      named.forEach((h, k) => {
        const first = wordAt(line, h.e - 1) + 1;
        const stop = k + 1 < named.length ? named[k + 1].s : line.text.length;
        const after = numberWords.filter((x) => x.k >= first && line.fat[x.k] < stop);
        if (!after.length) return;
        // One test per row, under a row of dates.
        if (dateCols && (dateCols.approx || line.approx)) { undated++; return; }
        if (dateCols) {
          const placed = after.map((x) => ({ ...x, col: nearest(dateCols, center(x.w), x.w) })).filter((x) => x.col);
          // Numbers to the right of the last date column (a reference range, "< 5") don't count against it.
          const edge = dateCols[dateCols.length - 1].x + (dateCols.length > 1 ? spacing(dateCols) * 0.45 : 0);
          const inTable = after.filter((x) => center(x.w) <= edge).length;
          if (placed.length >= 2 || (placed.length === 1 && (inTable === 1 || dateCols[0].x1 !== undefined))) {
            // A number in the table that isn't under a heading that could be read is left out, not given a guessed date.
            undated += Math.max(0, inTable - placed.length);
            const unitInfo = unitNear(line, h.test, line.words.length, h.region) || (() => {
              const u = line.words.slice(first).find((w) => toSaved(h.test, 1, w.t) !== null && !readNumber(w.t, region));
              return u ? { unit: u.t } : null;
            })();
            placed.forEach((x) => push(h.test, x.n, unitInfo, { date: x.col.date, sure: true }, line));
            return;
          }
        }
        // An ordinary result line: the number must come right after the name.
        const val = after[0];
        // The result's own date may stand between the name and the number ("Creatinine 03/02/2023 1.18 mg/dL").
        const inDate = (j) => own.some((d) => line.fat[j] >= d.at && line.fat[j] < d.end) || /^(?:\d{1,2}:\d{2}(?::\d{2})?(?:am|pm)?|am|pm)$/.test(line.fw[j]);
        for (let j = first; j < val.k; j++) if (!inDate(j) && !BETWEEN.test(line.fw[j].replace(/[^a-z0-9]+$/, "")) && !BETWEEN.test(foldText(line.words[j].t.replace(/[^A-Za-z0-9]+$/, ""))) && !FOOTNOTE.test(line.fw[j]) && !(prevHead && /^(?:[01]|0[il]|[-–—|_]+)$/i.test(line.words[j].t)) && !/^[([].*[)\]]$/.test(line.fw[j]) && toSaved(h.test, 1, line.words[j].t) === null) return;
        let between = 0;
        for (let j = first; j < val.k; j++) if (!inDate(j)) between++;
        if (between > 5) return;
        // A number with a dose after it ("Vitamin D 2000 units daily", "Potassium chloride 20 mEq tablet") is a line of
        // a medication list, not a result, unless that is a unit the test really comes in.
        const unitInfo = unitNear(line, h.test, val.k + 1, h.region);
        if (DOSE_WORD.test(line.fw[val.k + 1] || "") && (!unitInfo || unitInfo.unknown)) return;
        const when = own.length === 1 ? { date: own[0].date, sure: true } : dateFor(i);
        push(h.test, val.n, unitInfo || unitInNotes(i, h.test), when, line);
      });
    });
    const clear = dates.flat().filter((d) => d.label === "collected");
    if (clear.length) carry = clear[clear.length - 1].date;
  });
  return { found, undated, badUnit, noDate };
}
