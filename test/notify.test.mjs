// Run: node test/notify.test.mjs
import assert from "node:assert/strict";
import { cleanNotify, nudgeDue, nudgeTimes, freqDays } from "../src/notify.js";
const DAY = 864e5, now = 1.8e12;
assert.deepEqual(cleanNotify(null), { nudge: "month", trials: "week", pubs: "month" });
assert.deepEqual(cleanNotify({ nudge: "off", trials: "6months", pubs: "daily" }), { nudge: "off", trials: "6months", pubs: "month" });
assert.equal(freqDays("3months"), 90);
// Not due before 30 days without logging, whatever the frequency.
assert.equal(nudgeDue("week", { lastLog: now - 29 * DAY }, now), false);
assert.equal(nudgeDue("week", { lastLog: now - 30 * DAY }, now), true);
assert.equal(nudgeDue("off", { lastLog: now - 300 * DAY }, now), false);
// After one was shown, the next waits for the chosen gap.
assert.equal(nudgeDue("month", { lastLog: now - 50 * DAY, lastShown: now - 20 * DAY }, now), false);
assert.equal(nudgeDue("week", { lastLog: now - 50 * DAY, lastShown: now - 20 * DAY }, now), true);
// Phone notifications: first at 30 days after the last log, then one per gap.
const t = nudgeTimes("week", { lastLog: now - DAY }, now);
assert.equal(t.length, 4);
assert.equal(t[0], now + 29 * DAY);
assert.equal(t[1] - t[0], 7 * DAY);
assert.ok(nudgeTimes("6months", { lastLog: now - 400 * DAY, lastShown: now - DAY }, now)[0] > now);
assert.deepEqual(nudgeTimes("off", { lastLog: now }, now), []);
console.log("notify: all passed");
