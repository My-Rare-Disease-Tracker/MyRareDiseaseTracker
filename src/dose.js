// How often a medicine is taken, and the total dose for a day.
// Pure functions with no app state, so they can be tested on their own (see test/dose.test.mjs).
//
// A treatment's dose is the text the person typed ("100 mg") plus, since 3.30, an optional "how often" choice saved
// next to it (startFreq on the treatment, freq on each dose change). On the graphs a dose is shown as the total for the
// whole day ("300 mg/day"), so a change in how often a medicine is taken shows as a change in dose.

// perDay: how many times a day. The others (every other day, weekly, as needed) have no daily total.
export const FREQS = [
  { id: "qd", label: "Once a day", perDay: 1 },
  { id: "bid", label: "Twice a day", perDay: 2 },
  { id: "tid", label: "3 times a day", perDay: 3 },
  { id: "qid", label: "4 times a day", perDay: 4 },
  { id: "q5", label: "5 times a day", perDay: 5 },
  { id: "q6", label: "6 times a day", perDay: 6 },
  { id: "qod", label: "Every other day" },
  { id: "qw", label: "Once a week" },
  { id: "q2w", label: "Every 2 weeks" },
  { id: "q4w", label: "Once a month" },
  { id: "prn", label: "As needed" },
];
export const freqById = (id) => FREQS.find((f) => f.id === id) || null;
export const cleanFreq = (id) => (freqById(id) ? id : "");

// "How often" written inside the dose itself, for doses typed before the choice existed ("10 mg twice daily").
// Returns times a day, 0 when the text says it isn't taken every day, or null when it doesn't say.
export function perDayFromText(text) {
  const t = ` ${String(text || "").toLowerCase().replace(/\./g, "")} `;
  if (/week|month|every other|alternate|as needed|\bprn\b|\bqod\b|every \d+ (days|weeks)|infusion/.test(t)) return 0;
  const hours = /every (\d+) ?(hours|hrs|hr|h)\b|\bq ?(\d+) ?h\b/.exec(t);
  if (hours) { const h = Number(hours[1] || hours[3]); return h > 0 && 24 % h === 0 ? 24 / h : null; }
  if (/\b(four|4) times|\b4 ?x\b|\bqid\b/.test(t)) return 4;
  if (/\b(three|3) times|\b3 ?x\b|\btid\b/.test(t)) return 3;
  if (/twice|\b(two|2) times|\b2 ?x\b|\bbid\b/.test(t)) return 2;
  if (/daily|once|a day|per day|every day|each day|nightly|bedtime|every (morning|evening|night)|\bqd\b|\bqhs\b|\bqam\b|\bqpm\b/.test(t)) return 1;
  return null;
}

// The one amount in a dose ("100 mg", "2.5 mg", "0.25 mcg"), or null when there is none or more than one.
const AMOUNT = /(\d+(?:[.,]\d+)?)\s*(mg\/kg|mcg\/kg|mg|mcg|µg|μg|ug|g|iu|units?|ml)(?![a-z])/gi;
const FREQ_WORDS = /\b(once|twice|daily|nightly|(a|per|every|each) day|at bedtime|every (morning|evening|night)|every \d+ ?(hours|hrs|hr|h)|(one|two|three|four|\d+) times( (a|per) day| daily)?|\d ?x( daily| a day)?|q\d+ ?h|qd|bid|tid|qid|qhs|qam|qpm)\b/gi;
function oneAmount(text) {
  const all = [...String(text || "").matchAll(AMOUNT)];
  if (all.length !== 1) return null;
  const m = all[0];
  // Any other number (as in "2 tablets of 5 mg") makes the total unclear.
  const rest = text.slice(0, m.index) + text.slice(m.index + m[0].length);
  if (/\d/.test(rest.replace(FREQ_WORDS, " "))) return null;
  return { value: Number(m[1].replace(",", ".")), unit: m[2], before: text.slice(0, m.index), after: text.slice(m.index + m[0].length) };
}
const tidy = (n) => String(Math.round(n * 1000) / 1000);

// The dose for a graph. Returns { text, perDay: true } with the total for the day ("300 mg/day"), or, when there is
// no daily total to give, { text: the dose as typed, freq: the "how often" label to show after it (or "") }.
export function dayDose(dose, freqId) {
  const text = String(dose || "").trim();
  const f = freqById(freqId);
  const times = f ? (f.perDay || 0) : perDayFromText(text);
  const a = times ? oneAmount(text) : null;
  if (a) {
    // Words around the amount that say how often are dropped; anything else (like a medicine's name) is kept.
    const words = (s) => s.replace(/\b([a-z])\.([a-z])\.(?:([a-z])\.?)?/gi, "$1$2$3").replace(FREQ_WORDS, " ").replace(/[\s,;]+/g, " ").trim();
    const before = words(a.before);
    const after = words(a.after);
    return { text: `${before ? `${before} ` : ""}${tidy(a.value * times)} ${a.unit}/day${after ? ` ${after}` : ""}`, perDay: true };
  }
  return { text, freq: f ? f.label.toLowerCase() : "" };
}
