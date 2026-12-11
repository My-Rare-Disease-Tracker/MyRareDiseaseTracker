// The "flowsheet" spreadsheet: one row for each test, one column for each date, the results in the boxes, the way a
// health record shows results over time. The same layout is used for the spreadsheet export, for the blank template
// a person can fill in, and for reading a filled-in file back (Import data > Import from CSV template).
// Pure functions with no app state, so they can be tested on their own (see test/flowsheet.test.mjs).

// ---------- Writing ----------
// items: [{ row, date, value }] where row is a key of `rows`. rows: [{ key, name, unit }] in the order to show.
// Returns { dates: [date for each column], lines: [[name, unit, ...values]] }. Two results for the same test on the
// same date get two columns with that date, so no number is ever dropped or joined to another.
export function flowsheetGrid(rows, items) {
  const byDate = {};
  items.forEach((it) => {
    const d = (byDate[it.date] = byDate[it.date] || {});
    (d[it.row] = d[it.row] || []).push(it.value);
  });
  const dates = [];
  const at = {}; // date -> index of its first column
  Object.keys(byDate).sort().forEach((date) => {
    at[date] = dates.length;
    const n = Math.max(...Object.values(byDate[date]).map((v) => v.length));
    for (let i = 0; i < n; i++) dates.push(date);
  });
  const lines = rows.filter((r) => items.some((it) => it.row === r.key)).map((r) => {
    const cells = dates.map(() => "");
    Object.keys(byDate).forEach((date) => ((byDate[date][r.key]) || []).forEach((v, i) => { cells[at[date] + i] = v; }));
    return [r.name, r.unit, ...cells];
  });
  return { dates, lines };
}

// ---------- Reading ----------
// Text of a file, whatever a spreadsheet program saved it as: UTF-8 (with or without a mark), UTF-16, or the older
// Windows encoding Excel uses for "CSV (Comma delimited)".
export function decodeText(buf) {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(b.subarray(2));
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(b.subarray(2));
  try { return new TextDecoder("utf-8", { fatal: true }).decode(b).replace(/^﻿/, ""); } catch (e) { /* not UTF-8 */ }
  try { return new TextDecoder("windows-1252").decode(b); } catch (e) { return new TextDecoder("utf-8").decode(b); }
}

// Splits spreadsheet text into rows of boxes. The separator is a comma, a semicolon (Excel in much of Europe) or a tab,
// whichever the first lines use most. Quoted boxes can hold separators, line breaks and doubled quotes.
export function parseCsv(text) {
  const s = String(text || "").replace(/^﻿/, "");
  const head = s.slice(0, 4000);
  const count = (ch) => { let n = 0, q = false; for (const c of head) { if (c === '"') q = !q; else if (c === ch && !q) n++; } return n; };
  const delim = [",", ";", "\t"].sort((a, b) => count(b) - count(a))[0];
  const rows = [];
  let row = [], cell = "", q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c;
    } else if (c === '"' && cell === "") q = true;
    else if (c === delim) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += c;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return { rows: rows.map((r) => r.map((x) => x.trim())), delim };
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const pad = (n) => String(n).padStart(2, "0");
const real = (y, m, d) => {
  if (!(y >= 1900 && y <= 2200 && m >= 1 && m <= 12 && d >= 1 && d <= 31)) return "";
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? `${y}-${pad(m)}-${pad(d)}` : "";
};
const fullYear = (y, text) => (text.length <= 2 ? (y <= (new Date().getFullYear() % 100) + 1 ? 2000 + y : 1900 + y) : y);
// What a date box says, in parts. { ymd } when it can only be read one way; { a, b, y } when the day and the month
// could be either way round (3/4/2024); null when it isn't a date. A leading apostrophe and a time are ignored.
function dateParts(raw) {
  const s = String(raw || "").trim().replace(/^'/, "").replace(/[T ]\d{1,2}:\d{2}(:\d{2})?(\.\d+)?\s*(am|pm|z)?$/i, "").trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) return { ymd: real(+m[1], +m[2], +m[3]) };
  m = s.match(/^(\d{1,2})([-/.])(\d{1,2})\2(\d{2}|\d{4})$/);
  if (m) {
    const a = +m[1], b = +m[3], y = fullYear(+m[4], m[4]);
    if (m[2] === "." || a > 12) return { ymd: real(y, b, a), dayFirst: true };
    if (b > 12) return { ymd: real(y, a, b), dayFirst: false };
    return { a, b, y };
  }
  m = s.match(/^(\d{1,2})[-\s.]+([A-Za-z]{3,9})\.?[-\s,.]+(\d{2}|\d{4})$/);
  if (m && MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) >= 0) return { ymd: real(fullYear(+m[3], m[3]), MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1]) };
  m = s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m && MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) >= 0) return { ymd: real(+m[3], MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2]) };
  return null;
}
// One date, as YYYY-MM-DD, or "" when it can't be read. dayFirst says how to read 3/4/2024.
export function readDate(raw, dayFirst = false) {
  const p = dateParts(raw);
  if (!p) return "";
  if (p.ymd !== undefined) return p.ymd;
  return dayFirst ? real(p.y, p.b, p.a) : real(p.y, p.a, p.b);
}

// A number as typed in a spreadsheet: "1.2", "1,2" (decimal comma), "1,234.5" or "1 234,5". NaN when it isn't one.
export function readNumber(raw, commaDecimal = false) {
  let s = String(raw ?? "").trim().replace(/^'/, "").replace(/[\s  ]/g, "").replace(/−/g, "-");
  if (!s) return NaN;
  if (s.includes(",") && s.includes(".")) s = s.lastIndexOf(",") > s.lastIndexOf(".") ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  else if (s.includes(",")) s = !commaDecimal && /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// Names and units are compared without capitals, spaces or punctuation, so small changes made by a spreadsheet
// program (or by hand) still match.
export const normName = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
export const normUnit = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[μµ]/g, "u").replace(/\s+/g, "");

// Reads a filled-in flowsheet.
// tests: [{ id, names: [every name the row may carry], kind: "" | "titer" | "yesno", yes: [words], no: [words],
//   units: [{ unit, f, a }] the units this test can be typed in, the one the template shows first;
//   saved = (typed - a) / f }].
// skip: names of rows the app writes but never reads back (calculated values). other: names of tests the app knows
// but this person's condition doesn't chart. dayFirst: how to read 3/4/2024 when nothing in the file settles it.
// latest: today's date; later dates are refused.
// Returns { ok, reason, found: [{ metric, date, value, unit, flags }], unknown: [row names], notCharted: [row names],
//   badDates: number of columns with results but no readable date, future: columns dated after today,
//   badCells: boxes that couldn't be read, dates: number of dated columns }.
export function readFlowsheet(text, { tests = [], skip = [], other = [], dayFirst = false, latest = "9999-12-31" } = {}) {
  const { rows, delim } = parseCsv(text);
  const out = { ok: false, reason: "", found: [], unknown: [], notCharted: [], badDates: 0, future: 0, badCells: 0, dates: 0 };
  const byName = new Map();
  tests.forEach((t) => t.names.forEach((n) => { const k = normName(n); if (k && !byName.has(k)) byName.set(k, t); }));
  const skipSet = new Set(skip.map(normName));
  const otherSet = new Set(other.map(normName));
  // The row of dates: the first row with a date in any box after the first. A row that names a test comes after it,
  // so a file whose dates were never filled in is told apart from one that isn't a flowsheet at all.
  let headAt = -1, sawTest = false;
  for (let i = 0; i < rows.length && headAt < 0; i++) {
    if (rows[i].slice(1).some((c) => dateParts(c))) headAt = i;
    else if (byName.has(normName(rows[i][0]))) { sawTest = true; break; }
  }
  if (headAt < 0) { out.reason = sawTest || rows.some((r) => byName.has(normName(r[0]))) ? "nodates" : "notflowsheet"; return out; }
  const head = rows[headAt];
  // Day or month first: settled by any date in the row that can only be read one way.
  const hints = head.slice(1).map(dateParts).filter((p) => p && p.dayFirst !== undefined);
  const df = hints.length ? hints.filter((p) => p.dayFirst).length >= hints.length / 2 : dayFirst;
  const cols = head.map((c, i) => (i === 0 ? "" : readDate(c, df)));
  const unitCol = cols[1] ? -1 : 1;
  const commaDecimal = delim === ";" || dayFirst;
  const used = new Set(); // columns that hold at least one result
  const seenUnknown = new Set();
  for (let i = headAt + 1; i < rows.length; i++) {
    const r = rows[i];
    const key = normName(r[0]);
    if (!key) continue; // rows with nothing in the first box are notes (treatments, events, profile)
    const first = unitCol === 1 ? 2 : 1;
    const filled = r.map((c, j) => (j >= first && c !== "" ? j : -1)).filter((j) => j >= 0);
    if (!filled.length || skipSet.has(key)) continue;
    const t = byName.get(key);
    if (!t) {
      const list = otherSet.has(key) ? out.notCharted : out.unknown;
      if (!seenUnknown.has(key)) { seenUnknown.add(key); list.push(r[0]); }
      continue;
    }
    const typedUnit = unitCol === 1 ? normUnit(r[1]) : "";
    const u = t.units && t.units.length ? (t.units.find((x) => normUnit(x.unit) === typedUnit) || null) : null;
    const assumed = t.units && t.units.length && !u ? t.units[0] : null;
    const conv = u || assumed;
    filled.forEach((j) => {
      used.add(j);
      const date = cols[j];
      if (!date || date > latest) return;
      const cell = r[j];
      let v;
      if (t.kind === "yesno") {
        const w = normName(cell);
        v = (t.yes || []).map(normName).includes(w) || w === "1" ? 1 : (t.no || []).map(normName).includes(w) || w === "0" ? 0 : NaN;
      } else if (t.kind === "titer") {
        const m = cell.replace(/\s+/g, "").match(/^(?:1[/:])?(\d+(?:[.,]\d+)?)$/);
        v = m ? readNumber(m[1], commaDecimal) : NaN;
        if (!(v >= 1)) v = NaN;
      } else {
        v = readNumber(cell, commaDecimal);
        if (isFinite(v) && conv) v = Math.round(((v - (conv.a || 0)) / conv.f) * 1e4) / 1e4;
      }
      if (!isFinite(v)) { out.badCells++; return; }
      out.found.push({ metric: t.id, date, value: v, unit: assumed ? assumed.unit : "", flags: assumed && typedUnit ? ["unit"] : [] });
    });
  }
  used.forEach((j) => { if (!cols[j]) out.badDates++; else if (cols[j] > latest) out.future++; });
  out.dates = cols.filter(Boolean).length;
  out.ok = true;
  return out;
}
