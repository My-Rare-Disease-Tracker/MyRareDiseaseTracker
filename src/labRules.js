// Which lab results go on which chart, and how each is converted to the unit the app saves in.
// Shared by the health record connection (Epic MyChart, matched by LOINC code) and the PDF reader (matched by name).
// Pure data and functions with no app state.

// Which lab results go on which chart. Most are matched by LOINC code; the Fabry-specific tests often have
// no standard code, so they are matched by name. Values are converted to the units the app saves in.
export const normUnit = (u) => (u || "").toLowerCase().replace(/\s/g, "").replace(/[µμ]/g, "u");
// Tests for conditions that are not released yet are only matched in the beta (see BETA in conditions.js).
const BETA = typeof __BETA__ !== "undefined" && __BETA__;
export const LAB_MAP = [
  { metric: "lysoGb3", loinc: [], name: /lyso[\s-]?(gb3|gl-?3)|globotriaosylsphingosine/i,
    convert: (v, u) => (["nmol/l", "nm", ""].includes(normUnit(u)) ? v : null) },
  { metric: "gb3", loinc: [], name: /globotriaosylceramide|\b(gb3|gl-?3)\b/i,
    convert: (v, u) => (["ug/ml", "mg/l"].includes(normUnit(u)) ? v : null) },
  { metric: "creatinine", loinc: ["2160-0", "38483-4", "14682-9"],
    convert: (v, u) => { const n = normUnit(u); return n === "mg/dl" ? v : n === "umol/l" ? v / 88.4 : null; } },
  { metric: "uacr", loinc: ["9318-7", "14959-1"],
    convert: (v, u) => { const n = normUnit(u); if (/^(mg\/g|ug\/mg)/.test(n)) return v; if (/^mg\/mmol/.test(n)) return v * 8.84; return null; } },
  { metric: "upcr", loinc: ["2890-2"],
    convert: (v, u) => { const n = normUnit(u); if (/^mg\/g/.test(n)) return v; if (/^(mg\/mg|g\/g)/.test(n)) return v * 1000; if (/^mg\/mmol/.test(n)) return v * 8.84; return null; } },
  { metric: "troponin", loinc: ["89579-7", "67151-1", "6598-7", "10839-9"],
    convert: (v, u) => { const n = normUnit(u); if (n === "ng/l" || n === "pg/ml") return v; if (n === "ng/ml" || n === "ug/l") return v * 1000; return null; } },
  { metric: "vitD", loinc: ["62292-8", "1989-3"],
    convert: (v, u) => { const n = normUnit(u); if (n === "ng/ml" || n === "ug/l") return v; if (n === "nmol/l") return v / 2.496; return null; } },
  { metric: "b12", loinc: ["2132-9"],
    convert: (v, u) => { const n = normUnit(u); if (n === "pg/ml" || n === "ng/l") return v; if (n === "pmol/l") return v / 0.7378; return null; } },
  { metric: "ldl", loinc: ["13457-7", "18262-6", "2089-1"],
    convert: (v, u) => { const n = normUnit(u); if (n === "mg/dl") return v; if (n === "mmol/l") return v * 38.67; return null; } },
  // Tests for the other conditions. Codes checked on loinc.org.
  ...[
    ["phos", ["2777-1", "14879-1"], { "mg/dl": 1, "mmol/l": 1 / 0.3229 }],
    ["alp", ["6768-6"], { "u/l": 1, "iu/l": 1 }],
    ["pth", ["2731-8", "14866-8"], { "pg/ml": 1, "ng/l": 1, "pmol/l": 1 / 0.106 }],
    ["calcium", ["17861-6", "2000-8"], { "mg/dl": 1, "mmol/l": 1 / 0.2495 }],
    ["potassium", ["2823-3"], { "mmol/l": 1, "meq/l": 1 }],
    ["bicarb", ["2028-9", "1963-8"], { "mmol/l": 1, "meq/l": 1 }],
    ["mg", ["19123-9"], { "mg/dl": 1, "mmol/l": 1 / 0.4114 }],
    ["urate", ["3084-1"], { "mg/dl": 1, "umol/l": 1 / 59.48 }],
    ["tg", ["2571-8"], { "mg/dl": 1, "mmol/l": 1 / 0.01129 }],
    ["alt", ["1742-6", "1743-4"], { "u/l": 1, "iu/l": 1 }],
    ["ast", ["1920-8", "30239-8"], { "u/l": 1, "iu/l": 1 }],
    ["tsh", ["3016-3", "11580-8"], { "miu/l": 1, "m[iu]/l": 1, "uiu/ml": 1, "u[iu]/ml": 1 }],
    ["hgb", ["718-7"], { "g/dl": 1, "g/l": 0.1 }],
    ["plt", ["777-3", "26515-7"], { "10*3/ul": 1, "10^3/ul": 1, "k/ul": 1, "10*9/l": 1, "10^9/l": 1, "x10e3/ul": 1 }],
    ["ck", ["2157-6"], { "u/l": 1, "iu/l": 1 }],
    ["uox", ["2701-1", "14862-7"], { "mg/(24.h)": 1, "mg/24h": 1, "mg/d": 1, "umol/(24.h)": 0.09003, "umol/24h": 0.09003, "mmol/(24.h)": 90.03, "mmol/24h": 90.03 }],
    ["pox", ["15085-4", "2699-7"], { "umol/l": 1, "mg/l": 11.107 }],
    ["chito", ["38355-4"], { "nmol/h/ml": 1, "u/l": 60, "nmol/min/ml": 60 }],
    ["kappaFLC", ["36916-5"], { "mg/l": 1, "mg/dl": 10 }],
    ["lambdaFLC", ["33944-0"], { "mg/l": 1, "mg/dl": 10 }],
    ["flcRatio", ["48378-4"], { "": 1, "{ratio}": 1, "ratio": 1, "1": 1 }],
    ["hex4", ["53868-6"], { "mmol/mol{creat}": 1, "mmol/mol": 1 }],
    ["ugag", ["32799-9"], { "mg/mmol{creat}": 1, "mg/mmol": 1, "mg/g{creat}": 1 / 8.84, "mg/g": 1 / 8.84 }],
    ["wbcCystine", ["33872-3"], { "nmol{1/2cys}/mg{protein}": 1, "nmol/mg": 1, "nmol/mg{protein}": 1 }],
    ["freeT4", ["3024-7"], { "ng/dl": 1, "pmol/l": 1 / 12.87 }],
    ["carnitine", ["14286-9"], { "umol/l": 1, "nmol/ml": 1 }],
    ["copper", ["5631-7"], { "ug/dl": 1, "mcg/dl": 1, "umol/l": 1 / 0.1574 }],
    // IgA nephropathy (not released). These codes still need checking on loinc.org.
    ...(BETA ? [
      ["cysC", ["33863-2"], { "mg/l": 1 }],
      ["bun", ["3094-0"], { "mg/dl": 1, "mmol/l": 2.801 }],
      ["alb", ["1751-7"], { "g/dl": 1, "g/l": 0.1 }],
      ["glucose", ["2345-7", "2339-0"], { "mg/dl": 1, "mmol/l": 18.016 }],
      ["bili", ["1975-2"], { "mg/dl": 1, "umol/l": 1 / 17.1 }],
      ["igg", ["2465-3"], { "mg/dl": 1, "g/l": 100 }],
      ["wbc", ["6690-2", "26464-8"], { "10*3/ul": 1, "10^3/ul": 1, "k/ul": 1, "10*9/l": 1, "10^9/l": 1, "x10e3/ul": 1 }],
      ["sodium", ["2951-2"], { "mmol/l": 1, "meq/l": 1 }],
      ["inr", ["6301-6", "34714-6"], { "": 1, "{inr}": 1, "ratio": 1, "1": 1 }],
      ["urbc", ["13945-1", "5808-5"], { "/[hpf]": 1, "/hpf": 1, "{#}/[hpf]": 1 }],
    ] : []),
  ].map(([metric, loinc, units]) => ({
    metric, loinc,
    convert: (v, u) => { const f = units[normUnit(u)]; return f === undefined ? null : v * f; },
  })),
  { metric: "hba1c", loinc: ["4548-4", "17856-6", "59261-8"],
    convert: (v, u) => { const n = normUnit(u); if (n === "%") return v; if (n === "mmol/mol") return v / 10.929 + 2.15; return null; } },
  { metric: "lysoGb1", loinc: ["92750-9"], name: /lyso[\s-]?gb1|glucosylsphingosine|glucopsychosine/i,
    convert: (v, u) => { const n = normUnit(u); if (n === "ng/ml") return v; if (n === "nmol/l") return v * 0.4616; if (n === "nmol/ml") return v * 461.6; return null; } },
];
