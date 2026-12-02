// Run: node test/valueChecks.test.mjs
import assert from "node:assert/strict";
import { checkValue, valuesOf, eventLogStart } from "../src/valueChecks.js";

const kinds = (f) => f.map((x) => x.kind).sort().join(",");

// Abnormal but possible values are not flagged; impossible ones are.
assert.equal(checkValue("b12", 420, "2024-01-01").length, 0);
assert.equal(checkValue("b12", 3350, "2024-01-01").length, 0);
assert.equal(checkValue("b12", 90, "2024-01-01").length, 0);
assert.equal(checkValue("creatinine", 9.8, "2024-01-01").length, 0);
assert.equal(kinds(checkValue("b12", 33500, "2024-01-01")), "range");
assert.equal(kinds(checkValue("ldl", 2, "2024-01-01")), "range");
// Creatinine typed in µmol/L but saved as mg/dL: the unit is suggested.
const cr = checkValue("creatinine", 110, "2024-01-01", { alts: [{ unit: "µmol/L", f: 88.4 }] });
assert.equal(cr[0].kind, "range");
assert.equal(cr[0].alt.unit, "µmol/L");

// A creatinine change, however big, is possible (it could be acute kidney injury): no jump check.
const others = valuesOf([{ id: "a", date: "2024-01-01", creatinine: 1.26 }], "creatinine");
assert.equal(checkValue("creatinine", 0.9, "2024-02-05", { others }).length, 0);
// Weight: 30% in a week can't happen; over months it can.
assert.equal(kinds(checkValue("weight", 200, "2024-01-05", { others: [{ date: "2024-01-01", value: 140 }] })), "jump");
assert.equal(checkValue("weight", 200, "2024-06-01", { others: [{ date: "2024-01-01", value: 140 }] }).length, 0);

// Height: an adult typing inches as centimeters, and an adult shrinking 3 inches.
const h = checkValue("heightCm", 65, "2024-01-01", { birthDate: "1978-01-01", alts: [{ unit: "in", f: 1 / 2.54 }] });
assert.equal(h[0].kind, "range");
assert.equal(h[0].alt.unit, "in");
assert.equal(kinds(checkValue("heightCm", 160, "2024-01-01", { birthDate: "1978-01-01", others: [{ date: "2020-01-01", value: 167.6 }] })), "jump");
assert.equal(checkValue("heightCm", 163, "2024-01-01", { birthDate: "1978-01-01", others: [{ date: "2020-01-01", value: 165.1 }] }).length, 0);
// A child growing is not a jump.
assert.equal(checkValue("heightCm", 120, "2015-01-01", { birthDate: "2008-01-01", others: [{ date: "2013-01-01", value: 105 }] }).length, 0);

// Tests with no rules, and empty values.
assert.equal(checkValue("pain", 7, "2024-01-01").length, 0);
assert.equal(checkValue("b12", "", "2024-01-01").length, 0);

assert.equal(eventLogStart([{ date: "2025-03-02" }, { date: "2024-11-30" }, { date: "" }]), "2024-11-30");
assert.equal(eventLogStart([]), "");

console.log("valueChecks: all passed");
