// Run: node test/importPlan.test.mjs
import assert from "node:assert/strict";
import { planImport, groupForSaving, nearlyEqual } from "../src/importPlan.js";

const dp = (m) => ({ creatinine: 2, uacr: 1, weight: 1 }[m] ?? 2);
const opts = { dp, oncePerDay: new Set(["weight"]), metricIds: new Set(["creatinine", "uacr", "weight"]) };
let n = 0;
const c = (metric, date, value, from, extra = {}) => ({ key: `k${++n}`, metric, date, value, from, srcName: from === "pdf" ? "labs.pdf" : from === "epic" ? "UAB" : "Apple Health", flags: [], ...extra });

assert.ok(nearlyEqual(1.2, 1.18, 2), "rounded by hand");
assert.ok(!nearlyEqual(1.2, 1.3, 2));
assert.ok(nearlyEqual(145, 148, 1));
assert.ok(!nearlyEqual(145, 155, 1));

// The record: one typed visit with two values, one result imported from the health record earlier.
const entries = [
  { id: "t1", date: "2023-03-03", creatinine: 1.2, uacr: 150 },
  { id: "e1", date: "2023-06-14", creatinine: 1.24, fhirId: "obs-9", source: "record" },
  { id: "w1", date: "2024-01-01", weight: 180 },
];

// Already in the record: the same health record id, the same value on the same date, a vital sign on a day that has one.
let p = planImport([
  c("creatinine", "2023-06-14", 1.24, "epic", { fhirId: "obs-9" }),
  c("creatinine", "2023-06-14", 1.24, "pdf"),
  c("uacr", "2023-03-03", 150, "pdf"),
  c("weight", "2024-01-01", 181.5, "health"),
], entries, opts);
assert.deepEqual([p.add.length, p.probable.length, p.inRecord, p.repeats], [0, 0, 4, 0]);

// A typed result and the lab's own value a day apart, rounded differently: the patient is asked.
p = planImport([c("creatinine", "2023-03-02", 1.18, "epic", { fhirId: "obs-1" })], entries, opts);
assert.equal(p.add.length, 0);
assert.equal(p.probable.length, 1);
assert.deepEqual([p.probable[0].existing.entryId, p.probable[0].existing.value, p.probable[0].existing.typed], ["t1", 1.2, true]);

// Not the same result: too far apart in time, or in value.
p = planImport([c("creatinine", "2023-03-10", 1.18, "epic", { fhirId: "a" }), c("creatinine", "2023-03-03", 1.45, "epic", { fhirId: "b" })], entries, opts);
assert.deepEqual([p.add.length, p.probable.length], [2, 0]);

// Two real results from the health record on following days stay two results (nothing to ask).
p = planImport([c("creatinine", "2023-06-15", 1.25, "epic", { fhirId: "obs-10" })], entries, opts);
assert.deepEqual([p.add.length, p.probable.length, p.inRecord], [1, 0, 0]);
// The same result read from a document when the health record's copy is already saved: left out, nothing to ask.
p = planImport([c("creatinine", "2023-06-15", 1.24, "pdf")], entries, opts);
assert.deepEqual([p.add.length, p.probable.length, p.inRecord], [0, 0, 1]);

// The same result found in two documents and in the health record: one is kept, the health record's.
p = planImport([
  c("creatinine", "2022-01-10", 1.05, "pdf"),
  c("creatinine", "2022-01-10", 1.05, "pdf", { srcName: "other.pdf" }),
  c("creatinine", "2022-01-10", 1.05, "epic", { fhirId: "obs-2" }),
  c("creatinine", "2022-01-11", 1.1, "pdf"),
  c("creatinine", "2022-01-11", 1.06, "pdf"),
], [], opts);
assert.deepEqual(p.add.map((x) => [x.from, x.date, x.value]), [["epic", "2022-01-10", 1.05], ["pdf", "2022-01-11", 1.1]]);
assert.equal(p.repeats, 3, "the document copies, including one dated a day later and rounded");
// Two different results on the same day from the same source are both kept.
p = planImport([c("creatinine", "2022-01-10", 1.05, "epic", { fhirId: "x" }), c("creatinine", "2022-01-10", 1.4, "epic", { fhirId: "y" })], [], opts);
assert.equal(p.add.length, 2);
// Bad candidates are dropped.
p = planImport([c("creatinine", "not a date", 1, "pdf"), c("creatinine", "2022-01-10", NaN, "pdf"), null], [], opts);
assert.equal(p.add.length, 0);

// Saving: one entry per document page and date; health record results each keep their own entry and id.
let id = 0;
const saved = groupForSaving([
  c("creatinine", "2022-01-10", 1.05, "pdf", { page: 3 }),
  c("uacr", "2022-01-10", 88, "pdf", { page: 3 }),
  c("creatinine", "2022-01-10", 1.4, "pdf", { page: 3 }),
  c("creatinine", "2022-02-01", 1.1, "epic", { fhirId: "obs-5" }),
  c("weight", "2022-02-01", 180, "health"),
], () => `id${++id}`);
assert.deepEqual(saved, [
  { id: "id1", date: "2022-01-10", creatinine: 1.05, uacr: 88, from: "pdf", src: "labs.pdf p.3" },
  { id: "id2", date: "2022-01-10", creatinine: 1.4, from: "pdf", src: "labs.pdf p.3" },
  { id: "id3", date: "2022-02-01", creatinine: 1.1, fhirId: "obs-5", from: "epic", source: "record", src: "UAB" },
  { id: "id4", date: "2022-02-01", weight: 180, from: "health", source: "record", src: "Apple Health" },
]);

console.log("importPlan: all tests passed");

// A spreadsheet: the caller's own "same result" test settles what rounding to the shown unit would otherwise leave open.
{
  const rec = [{ id: "v1", date: "2024-02-02", creatinine: 1.29 }];
  const cand = [{ key: "s1", metric: "creatinine", date: "2024-02-02", value: 1.2896, from: "csv", srcName: "a.csv", flags: [] },
    { key: "s2", metric: "creatinine", date: "2024-02-02", value: 1.4, from: "csv", srcName: "a.csv", flags: [] }];
  const p = planImport(cand, rec, { ...opts, same: (c, x) => Math.round(c.value * 88.4) === Math.round(x.value * 88.4) });
  assert.equal(p.inRecord, 1);
  assert.deepEqual(p.add.map((c) => c.key), ["s2"]);
  const saved = groupForSaving(p.add, () => "id1");
  assert.equal(saved[0].from, "csv");
  assert.equal(saved[0].source, undefined, "a spreadsheet is not a health record");
  assert.equal(saved[0].src, "a.csv");
}
console.log("importPlan: spreadsheet tests passed");
