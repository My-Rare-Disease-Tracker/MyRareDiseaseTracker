// Decides what happens to results found by an import (a PDF, a health record, Apple Health) before any are saved.
// Pure functions with no app state, so they can be tested on their own (see test/importPlan.test.mjs).
//
// Each result found is a "candidate": { key, metric, date, value, from: "epic" | "health" | "pdf" | "photo" | "csv", srcName, page,
// fhirId, flags }. Values are already in the unit the app saves in.
//
// planImport sorts the candidates into:
//   add       new results, ready to add
//   probable  likely the same result as one typed in by hand, or as one from another kind of source, a day or two
//             apart or rounded differently: the patient chooses which to keep
//   inRecord  how many were left out because the record already has them
//   repeats   how many were left out because the import found the same result more than once

const DAY = 864e5;
const days = (a, b) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / DAY);
const roundTo = (v, dp) => { const k = 10 ** dp; return Math.round(Number(v) * k) / k; };
// The lab's own record first, then Apple Health, then what was read from a document.
const RANK = { epic: 3, health: 2, pdf: 1, photo: 1 };
// The same number, allowing for rounding ("1.2" typed for a reported "1.18").
export const nearlyEqual = (a, b, dp = 2) => {
  const diff = Math.abs(Number(a) - Number(b));
  return diff <= 10 ** -dp * 0.51 || diff <= Math.max(Math.abs(a), Math.abs(b)) * 0.03;
};

// entries: the record's results ([{ id, date, <metric>: value, fhirId, source, from }]).
// dp(metric): decimal places the app shows for that test. oncePerDay: tests kept as one value a day (vital signs).
// same(candidate, existing): an extra test for "the record already has this", used for spreadsheets, whose numbers
// were rounded to the unit shown when they were written out.
export function planImport(candidates, entries, { dp = () => 2, oncePerDay = new Set(), metricIds = null, same = null } = {}) {
  const fhirIds = new Set((entries || []).map((e) => e.fhirId).filter(Boolean));
  let inRecord = 0, repeats = 0;

  // 1. The same result found twice in this import (a report printed in two documents, or in a document and in the
  // health record): the best source is kept.
  const kept = [];
  (candidates || []).filter(Boolean).sort((a, b) => (RANK[b.from] || 0) - (RANK[a.from] || 0)).forEach((c) => {
    if (!c || !isFinite(c.value) || !/^\d{4}-\d{2}-\d{2}$/.test(c.date)) return;
    if (c.fhirId && fhirIds.has(c.fhirId)) { inRecord++; return; }
    const d = dp(c.metric);
    const twin = kept.find((k) => k.metric === c.metric && (
      (c.fhirId && k.fhirId === c.fhirId)
      || (k.date === c.date && (oncePerDay.has(c.metric) || roundTo(k.value, d) === roundTo(c.value, d)))
      || (k.from !== c.from && Math.abs(days(k.date, c.date)) <= 1 && nearlyEqual(k.value, c.value, d))));
    if (twin) { repeats++; return; }
    kept.push(c);
  });

  // 2. Against what the record already holds.
  const have = {};
  (entries || []).forEach((e) => {
    Object.keys(e).forEach((k) => {
      if (metricIds ? !metricIds.has(k) : ["id", "date", "fhirId", "source", "from", "src", "sample"].includes(k)) return;
      const v = Number(e[k]);
      if (e[k] === "" || e[k] === null || !isFinite(v)) return;
      (have[k] = have[k] || []).push({ entryId: e.id, date: e.date, value: v, typed: !e.fhirId && !e.from && e.source !== "record", from: e.from || (e.source === "record" ? "epic" : "") });
    });
  });
  const add = [], probable = [];
  kept.forEach((c) => {
    const d = dp(c.metric);
    const list = have[c.metric] || [];
    if (list.some((x) => x.date === c.date && (oncePerDay.has(c.metric) || roundTo(x.value, d) === roundTo(c.value, d) || Boolean(same && same(c, x))))) { inRecord++; return; }
    const close = list.filter((x) => (x.typed || x.from !== c.from) && Math.abs(days(x.date, c.date)) <= 2 && nearlyEqual(x.value, c.value, d))
      .sort((x, y) => Math.abs(days(x.date, c.date)) - Math.abs(days(y.date, c.date)))[0];
    // One already in the record from a better source than this one: nothing to ask, the record's copy stays.
    if (close && !close.typed && (RANK[close.from] || 0) >= (RANK[c.from] || 0)) { inRecord++; return; }
    if (close) probable.push({ cand: c, existing: close });
    else add.push(c);
  });
  const byDate = (a, b) => a.date.localeCompare(b.date);
  return { add: add.sort(byDate), probable: probable.sort((a, b) => byDate(a.cand, b.cand)), inRecord, repeats };
}

// Turns the chosen candidates into the record's entries. Results from one document or from Apple Health on the same
// date share one entry (one line in "Past results"); a result from a health record keeps its own entry and id.
export function groupForSaving(cands, uid) {
  const out = [];
  const open = {};
  cands.forEach((c) => {
    const tag = { from: c.from };
    // A PDF, a photo and a spreadsheet the person filled in are not a health record.
    if (c.from !== "pdf" && c.from !== "csv" && c.from !== "photo") tag.source = "record";
    if (c.srcName) tag.src = String((c.from === "pdf" || c.from === "photo") && c.page ? `${c.srcName} p.${c.page}` : c.srcName).slice(0, 120);
    if (c.fhirId) { out.push({ id: uid(), date: c.date, [c.metric]: c.value, fhirId: c.fhirId, ...tag }); return; }
    const key = `${c.date}|${c.from}|${c.srcName || ""}|${c.page || ""}`;
    const e = open[key];
    if (e && e[c.metric] === undefined) { e[c.metric] = c.value; return; }
    const fresh = { id: uid(), date: c.date, [c.metric]: c.value, ...tag };
    if (!e) open[key] = fresh;
    out.push(fresh);
  });
  return out;
}
