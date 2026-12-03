// Notifications: the "How are you doing?" nudge, clinical trial alerts and new publication alerts.
// How often each one may appear is chosen in Settings and kept on this phone (no health information in it).
// Pure functions with no app state, so they can be tested on their own (see test/notify.test.mjs).

export const NOTIFY_KEY = "fabry-tracker-notify"; // { nudge, trials, pubs }: "off" or one of FREQS
export const NUDGE_STATE_KEY = "fabry-tracker-nudge"; // { lastLog, lastShown, asked } in milliseconds
export const FREQS = [
  { id: "week", days: 7, label: "Once a week at most" },
  { id: "month", days: 30, label: "Once a month at most" },
  { id: "3months", days: 90, label: "Once every 3 months at most" },
  { id: "6months", days: 180, label: "Once every 6 months at most" },
];
export const NOTIFY_DEFAULTS = { nudge: "month", trials: "week", pubs: "month" };
// The nudge waits for this many days without anything logged.
export const NUDGE_AFTER_DAYS = 30;
const DAY = 864e5;

export const freqDays = (id) => (FREQS.find((f) => f.id === id) || {}).days || null;

export function cleanNotify(raw) {
  const out = { ...NOTIFY_DEFAULTS };
  if (raw && typeof raw === "object") {
    for (const k of Object.keys(NOTIFY_DEFAULTS)) if (raw[k] === "off" || freqDays(raw[k])) out[k] = raw[k];
  }
  return out;
}

// Is it time to show the nudge? Nothing logged for 30 days, and no nudge shown within the chosen gap.
export function nudgeDue(freq, state, now = Date.now()) {
  const gap = freqDays(freq);
  if (!gap || !state || !state.lastLog) return false;
  if (now - state.lastLog < NUDGE_AFTER_DAYS * DAY) return false;
  return !state.lastShown || now - state.lastShown >= gap * DAY;
}

// When the phone should show the nudge next, and the few after it, if nothing is logged in between.
export function nudgeTimes(freq, state, now = Date.now(), count = 4) {
  const gap = freqDays(freq);
  if (!gap || !state || !state.lastLog) return [];
  let first = state.lastLog + NUDGE_AFTER_DAYS * DAY;
  if (state.lastShown) first = Math.max(first, state.lastShown + gap * DAY);
  // Never in the past: a nudge that is already due is shown in the app instead.
  while (first <= now + 60000) first += gap * DAY;
  return Array.from({ length: count }, (_, i) => first + i * gap * DAY);
}
