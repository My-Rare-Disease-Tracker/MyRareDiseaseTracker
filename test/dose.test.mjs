// Run with: node test/dose.test.mjs
import assert from "node:assert/strict";
import { dayDose, perDayFromText, cleanFreq } from "../src/dose.js";

const day = (dose, freq) => dayDose(dose, freq).text;

// A dose with "how often" chosen: the total for the day.
assert.equal(day("100 mg", "bid"), "200 mg/day");
assert.equal(day("100 mg", "tid"), "300 mg/day");
assert.equal(day("100mg", "qd"), "100 mg/day");
assert.equal(day("2.5 mg", "bid"), "5 mg/day");
assert.equal(day("0,25 mcg", "qid"), "1 mcg/day");
assert.equal(day("Hydralazine 100 mg", "tid"), "Hydralazine 300 mg/day");
// The choice wins over words typed in the dose.
assert.equal(day("10 mg daily", "bid"), "20 mg/day");

// Doses typed before the choice existed.
assert.equal(day("10 mg daily", ""), "10 mg/day");
assert.equal(day("Ramipril 2.5 mg daily", ""), "Ramipril 2.5 mg/day");
assert.equal(day("3.125 mg twice daily", ""), "6.25 mg/day");
assert.equal(day("6.25 mg twice daily", undefined), "12.5 mg/day");
assert.equal(day("500 mg every 6 hours", ""), "2000 mg/day");
assert.equal(day("100 mg TID", ""), "300 mg/day");
assert.equal(day("400 mg b.i.d.", ""), "800 mg/day");

// No daily total: left as typed.
assert.deepEqual(dayDose("1 mg/kg every 2 weeks", ""), { text: "1 mg/kg every 2 weeks", freq: "" });
assert.deepEqual(dayDose("1 mg/kg", "q2w"), { text: "1 mg/kg", freq: "every 2 weeks" });
assert.deepEqual(dayDose("50 mg", "prn"), { text: "50 mg", freq: "as needed" });
assert.deepEqual(dayDose("10 mg", ""), { text: "10 mg", freq: "" });
assert.deepEqual(dayDose("", "bid"), { text: "", freq: "twice a day" });
assert.deepEqual(dayDose("2 tablets", "bid"), { text: "2 tablets", freq: "twice a day" });
// More than one amount, or another number: unclear, so left as typed.
assert.equal(day("100 mg in the morning and 50 mg at night", ""), "100 mg in the morning and 50 mg at night");
assert.equal(day("2 tablets of 5 mg daily", ""), "2 tablets of 5 mg daily");
assert.equal(day("70 mg once a week", ""), "70 mg once a week");
assert.equal(day("10 mg every other day", ""), "10 mg every other day");

assert.equal(perDayFromText("at bedtime"), 1);
assert.equal(perDayFromText("every 5 hours"), null);
assert.equal(perDayFromText("weekly"), 0);
assert.equal(cleanFreq("bid"), "bid");
assert.equal(cleanFreq("nonsense"), "");
assert.equal(cleanFreq(undefined), "");

console.log("dose tests passed");
