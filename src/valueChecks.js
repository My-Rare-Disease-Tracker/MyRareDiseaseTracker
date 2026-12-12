// Range alerts: checks a result before it is saved (typed in, or found by an import) and again when it is exported.
// Pure data and functions with no app state, so they can be tested on their own (see test/valueChecks.test.mjs).
//
// Two checks, both meant to catch values that can't be right (a typing, reading or unit mistake). Neither one says
// a result is normal or abnormal: the spans are kept wide on purpose, well past what a sick person's result can be,
// so a real but very abnormal result is not flagged.
//   range  the value is outside what is physically plausible for this test.
//   jump   an adult's height, or a weight within a week, changed more than a body can.
// A flagged value can still be saved: the person checks it against their report and decides.

// The plausible span for each test, in the unit the app saves in (see METRICS in App.jsx). Tests whose result is often
// reported as too low to measure ("<0.30") start at 0, because such a result is saved as 0.
export const USUAL = {
  gb3: [0, 50],
  lysoGb3: [0, 600],
  creatinine: [0.3, 18],
  heightCm: [45, 230],
  weight: [3, 800],
  uacr: [0, 15000],
  upcr: [0, 20000],
  lvmi: [30, 300],
  ivs: [4, 25],
  troponin: [0, 2000],
  vitD: [2, 200],
  b12: [50, 8000],
  ldl: [10, 600],
  sbp: [60, 260],
  dbp: [25, 160],
  hr: [25, 220],
  hba1c: [3.5, 18],
  potassium: [2, 9],
  bicarb: [5, 50],
  calcium: [4, 18],
  phos: [0.5, 15],
  mg: [0.5, 8],
  urate: [0.5, 20],
  hgb: [3, 23],
  plt: [2, 2000],
  tg: [15, 8000],
  alt: [2, 15000],
  ast: [2, 20000],
  tsh: [0, 300],
  cysC: [0.2, 12],
  bun: [2, 300],
  urbc: [0, 1000],
  ublood: [0, 3],
  alb: [0.8, 6.5],
  glucose: [20, 1500],
  bili: [0, 50],
  igg: [50, 6000],
  wbc: [0.3, 150],
  sodium: [100, 180],
  inr: [0.5, 15],
  c3: [1, 500],
  c4: [0.5, 200],
  igg4: [0, 6000],
  ldh: [20, 30000],
  hapto: [0, 1000],
  tkv: [50, 20000],
  uCystine: [0, 6000],
  uPh: [4, 9.5],
  uOsm: [20, 1500],
};

// Tighter spans for adults (from age 18), where a child's value can't be right.
export const USUAL_ADULT = { heightCm: [120, 230], weight: [60, 800] };

// Changes a body can't make. ratio: the larger value divided by the smaller one, within days of each other.
// cm: an absolute change in height between two adult measurements.
export const JUMPS = {
  weight: { ratio: 1.3, days: 7 },
  heightCm: { cm: 5, adultFrom: 20 },
};

const DAY = 864e5;
const t = (d) => Date.parse(`${d}T00:00:00Z`);
const num = (v) => (v === "" || v === null || v === undefined ? NaN : Number(v));

// metric: the test's id. value: in the saved unit. date: "YYYY-MM-DD".
// others: [{ date, value, id }] other results of the same test (the record, plus other results being added).
// birthDate: for the height check, which only applies to adults.
// alts: [{ unit, f }] other units for this test (saved × f = that unit), to suggest the one a number may have been in.
// Returns a list of flags: { kind: "range", lo, hi, alt } or { kind: "jump", other: { date, value } }.
export function checkValue(metric, value, date, { others = [], birthDate = "", alts = [] } = {}) {
  const v = num(value);
  if (!isFinite(v)) return [];
  const flags = [];
  const grown = birthDate && date && (t(date) - t(birthDate)) / (365.25 * DAY) >= 18;
  const span = (grown && USUAL_ADULT[metric]) || USUAL[metric];
  if (span && (v < span[0] || v > span[1])) {
    // A number that fits the usual span when read as another unit was probably in that unit.
    const alt = alts.find((o) => o && o.f && o.f !== 1 && v / o.f >= span[0] && v / o.f <= span[1]);
    flags.push({ kind: "range", lo: span[0], hi: span[1], alt: alt ? { unit: alt.unit, value: v / alt.f } : null });
  }
  const rule = JUMPS[metric];
  if (rule && date) {
    const when = t(date);
    const list = (others || []).filter((o) => o && o.date && isFinite(num(o.value)) && num(o.value) > 0);
    if (rule.cm) {
      const adult = (d) => birthDate && (t(d) - t(birthDate)) / (365.25 * DAY) >= rule.adultFrom;
      if (adult(date)) {
        const near = list.filter((o) => adult(o.date)).sort((a, b) => Math.abs(t(a.date) - when) - Math.abs(t(b.date) - when))[0];
        if (near && Math.abs(num(near.value) - v) >= rule.cm) flags.push({ kind: "jump", other: { date: near.date, value: num(near.value) } });
      }
    } else if (v > 0) {
      const near = list.filter((o) => Math.abs(t(o.date) - when) <= rule.days * DAY)
        .filter((o) => Math.max(v, num(o.value)) / Math.min(v, num(o.value)) >= rule.ratio)
        .sort((a, b) => Math.abs(t(a.date) - when) - Math.abs(t(b.date) - when))[0];
      if (near) flags.push({ kind: "jump", other: { date: near.date, value: num(near.value) } });
    }
  }
  return flags;
}

// Every saved value of one test in a record's entries, as [{ id, date, value }].
export function valuesOf(entries, metric) {
  return (entries || []).filter((e) => e && e.date && isFinite(num(e[metric])))
    .map((e) => ({ id: e.id, date: e.date, value: num(e[metric]) }));
}

// When the symptom and event log was started: the date of its earliest event. "" when nothing has been logged.
export function eventLogStart(events) {
  const dates = (events || []).map((e) => e && e.date).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d || "")).sort();
  return dates[0] || "";
}
