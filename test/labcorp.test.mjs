// A LabCorp report of Fabry markers (Eric's photo, Dec 12, 2026): "GL-3, plasma" and "Lyso-GL-3, plasma" with a small
// footnote mark after the name, the result in a drawn box under "Current Result and Flag", an empty or filled
// "Previous Result and Date" column, the lab's notes under each result, and no collection date on the second page.
// Run: node test/labcorp.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findLabs, linesFromText, ocrLines } from "../src/labText.js";
import { buildMedIndex, medsFromLines } from "../src/medImport.js";

const idx = buildMedIndex([], [], []);
const show = (x) => `${x.metric} ${x.value} ${x.date || "no date"}${x.limit ? ` (${x.limit})` : ""} [${x.flags}]`;
const read = (lines) => {
  const out = findLabs([{ page: 1, lines }], { latest: "2026-12-11" });
  return { found: out.found.map(show), noDate: out.noDate.map(show), undated: out.undated, meds: medsFromLines(lines.map((l) => l.raw), idx, { skipLabLines: true }).map((m) => `${m.name} ${m.dose}`) };
};
const text = (t) => read(linesFromText(t));
const photo = (name) => { const f = JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8")); return read(ocrLines(f.items, { aspect: f.w / f.h })); };

const NOTES_G = `Total GL-3 (globotriaosylceramides), a potential biomarker
in Fabry disease, is extracted from plasma, separated by
liquid chromatography, and quantitated by tandem mass
spectrometry.
Results less than 0.12 ug/mL are below the quantitation
limit.
Reference Interval: 1.37 - 4.04 ug/mL
This reference interval was determined using plasma from
non-disease adults (26 female and 94 male).
This test was developed and its performance characteristics
determined by LabCorp. It has not been cleared or approved`;
const NOTES_L = `Lyso-GL-3 (globotriaosylsphingosine), a potential biomarker
in Fabry disease, is extracted from plasma, separated by
liquid chromatography, and quantitated by tandem mass
spectrometry.
Results less than 0.30 ng/mL are below the quantitation
limit.
The reference interval (< 0.30 ng/mL) was determined using
plasma from 120 non-disease adults (26 female and 94 male).`;
const HEAD = "Test Current Result and Flag Previous Result and Date";
const page = (g, l) => `3, plasma\n${HEAD}\n${g}\n${NOTES_G}\nLyso-GL-3, plasma\n${HEAD}\n${l}\n${NOTES_L}\nPage 2 of 2`;
const BOTH = ["gb3 4.27 no date [unit]", "lysoGb3 0 no date (<0.30 ng/mL) [unit,below]"];

// The page as photographed: both results are read, with the unit taken from the lab's notes (µg/mL and ng/mL) and
// marked for checking. There is no date, so they are handed back as "noDate" for the patient to date. None of the
// numbers in the notes (0.12, 1.37, 4.04, 26, 94, 120) is a result, and nothing is a medicine.
let got = text(page("GL-3, plasma 01 4.27", "Lyso-GL-3, plasma 01 <0.30"));
assert.deepEqual([got.found, got.noDate, got.meds], [[], BOTH, []]);
// The ways a reader writes the small footnote mark and the box around the result.
for (const [g, l] of [["GL-3, plasma01 |___4.27______|", "Lyso-GL-3, plasma01 L___<0.30______]"], ['GL-3, plasma" | 4,27,', "Lyso-GL-3, plasma® <0.30"],
  ["GL-3, plasma™ 4.27", "Lyso-GL-3, plasma” [ <0.30 ]"], ["GL-3, plasma 01\n4.27", "Lyso-GL-3, plasma 01\n<0.30"]]) {
  got = text(page(g, l));
  assert.deepEqual([got.found, got.noDate, got.meds], [[], BOTH, []], `${g} / ${l}`);
}
// A footnote mark alone is never the result.
got = text(page("GL-3, plasma 01", "Lyso-GL-3, plasma 01"));
assert.deepEqual([got.found, got.noDate], [[], []]);

// "Previous Result and Date": the earlier result keeps its own date, and that date is never given to the current one.
got = text(page("GL-3, plasma 01 4.27 5.10 05/03/2026", "Lyso-GL-3, plasma 01 <0.30 0.45 05/03/2026"));
assert.deepEqual(got.found, ["gb3 5.1 2026-05-03 [unit]", "lysoGb3 0.5725 2026-05-03 [unit]"]);
assert.deepEqual(got.noDate, BOTH);
// With the collection date on the page and the Units column in the picture.
got = text(`Date Collected: 11/02/2026\n${page("GL-3, plasma 01 4.27 High 5.10 05/03/2026 ug/mL 1.37-4.04", "Lyso-GL-3, plasma 01 <0.30 <0.30 05/03/2026 ng/mL")}`);
assert.deepEqual(got.found, ["gb3 5.1 2026-05-03 []", "gb3 4.27 2026-11-02 []", "lysoGb3 0 2026-05-03 (<0.30 ng/mL) [below]", "lysoGb3 0 2026-11-02 (<0.30 ng/mL) [below]"]);
assert.deepEqual(got.noDate, []);
// Only an earlier result on the row (the current one isn't a number): it is not taken for the current result.
got = text(`Date Collected: 11/02/2026\n${page("GL-3, plasma 01 4.27", "Lyso-GL-3, plasma 01 0.45 05/03/2026")}`);
assert.deepEqual(got.found, ["gb3 4.27 2026-11-02 [unit]", "lysoGb3 0.5725 2026-05-03 [unit]"]);
// A reader that split the heading's words still finds the column.
got = text(page("GL-3, plasma 01 4.27 5.10 05/03/2026", "Lyso-GL-3, plasma 01 <0.30").replace(HEAD, "Test Cu rrent Result and Flag Prev ious Result and Date"));
assert.deepEqual(got.found, ["gb3 5.1 2026-05-03 [unit]"]);

// "-GL-3" or "o-GL-3" is what is left of "Lyso-GL-3" when the start of the name wasn't read: never plasma Gb3.
for (const l of ["-GL-3, plasma 01 <0.30", "o-GL-3, plasma 01 0.45", "so-GL-3, plasma 0.45"]) assert.deepEqual(text(`Collected 11/02/2026\n${l}`).found.filter((x) => x.startsWith("gb3")), [], l);

// Below and above the lab's limit, on any report: the limit is offered, marked so the patient decides.
got = text("Collected 11/02/2026\nCreatinine <0.20 mg/dL\nLyso-Gb3 >150 ng/mL\nLDL 88 mg/dL <100");
assert.deepEqual(got.found, ["creatinine 0 2026-11-02 (<0.20 mg/dL) [below]", "lysoGb3 190.8397 2026-11-02 (>150 ng/mL) [above]", "ldl 88 2026-11-02 []"]);
// A normal range under a name is still not a result.
assert.deepEqual(text("Collected 11/02/2026\nCreatinine\n<1.30 mg/dL\n1.18 mg/dL").found, ["creatinine 1.18 2026-11-02 []"]);
// The unit from notes is only taken from the lab's notes, never from another test's row.
got = text("Collected 11/02/2026\nLyso-Gb3 5.2\nGlucose 95 mg/dL\nReference range: 70 - 99 mg/dL");
assert.deepEqual(got.found.filter((x) => x.startsWith("lyso")), ["lysoGb3 5.2 2026-11-02 [unit]"]);

// The lab's notes are never medicines.
for (const l of ["Results less than 0.12 ug/mL are below the quantitation", "& Reference Interval: 1.37 - 4.64 ug/mL", "Refere nce Interval: 1.37 - 4.04 ug/mL", "The reference interval (< 0.30 ng/mL) was determined using", "Results Less Than 6.12 mcg/mL"]) {
  assert.deepEqual(medsFromLines([l], idx, { skipLabLines: true }), [], l);
}
// Medicines with a strength per mL that the app knows, or in milligrams, are still read.
assert.equal(medsFromLines(["Tiopronin 100 mg tablet daily", "Morphine 10 mg/5 mL solution"], idx, {}).length, 2);

// Real reader output (Tesseract) of simulated tilted photos of the same layout.
got = photo("labcorp-page2-tilt2");
assert.deepEqual([got.found, got.noDate, got.meds], [[], BOTH, []]);
got = photo("labcorp-previous-tiltback");
assert.deepEqual([got.found, got.noDate, got.meds], [["gb3 5.1 2026-05-03 [unit]", "lysoGb3 0.5725 2026-05-03 [unit]"], BOTH, []]);
got = photo("labcorp-full-tilt2");
assert.deepEqual(got.found, ["gb3 5.1 2026-05-03 []", "gb3 4.27 2026-11-02 []", "lysoGb3 0.5725 2026-05-03 []", "lysoGb3 0 2026-11-02 (<0.30 ng/mL) [below]"]);
assert.deepEqual([got.noDate, got.meds], [[], []]);
// Eric's own photo (of a computer screen), read by Tesseract after smoothing the screen's pattern. Tesseract can't
// read the lower half through the pattern; what it does read gives the GL-3 result and no medicine.
got = photo("labcorp-screen-photo");
assert.deepEqual([got.found, got.noDate, got.meds], [[], ["gb3 4.27 no date [unit]"], []]);

// The "<0.30" row as a phone's text reader may hand it over: the sign as its own word or as a look-alike character,
// lines of the drawn box stuck to the number, the footnote mark read as "0", "1" or "0l", the number on the line
// below, and small misreadings of the name. Each one must give GL-3 4.27 and Lyso-GL-3 as 0 (printed "<...").
{
  const HEAD = "Test Current Result and Flag Previous Result and Date";
  const LYSO_NOTES = `Lyso-GL-3 (globotriaosylsphingosine), a potential biomarker
in Fabry disease, is extracted from plasma, separated by
Results less than 0.30 ng/mL are below the quantitation
limit.
The reference interval (< 0.30 ng/mL) was determined using
plasma from 120 non-disease adults (26 female and 94 male).`;
  const rows = ["Lyso-GL-3, plasma 01 <0.30", "Lyso-GL-3, plasma 01 < 0.30", "Lyso-GL-3, plasma 01 ‹0.30", "Lyso-GL-3, plasma 01 ＜0.30", "Lyso-GL-3, plasma 01 ≤0.30",
    "Lyso-GL-3, plasma 01 〈0.30", "Lyso-GL-3, plasma 01 «0.30", "Lyso-GL-3, plasma 01 L<0.30", "Lyso-GL-3, plasma 01 L <0.30 ]", "Lyso-GL-3, plasma 01 |<0.30|",
    "Lyso-GL-3, plasma 01 <0.30_", "Lyso-GL-3, plasma 01 <0,30", "Lyso-GL-3, plasma 01 <.30", "Lyso-GL-3, plasma 01 <0.3O", "Lyso-GL-3, plasma 01 <O.30",
    "Lyso-GL-3, plasma 01 <0.30.", "Lyso-GL-3, plasma 01 - <0.30", "Lyso-GL-3, plasma 01 —<0.30", "Lyso-GL-3, plasma 01\n<0.30", "Lyso-GL-3, plasma 01\n< 0.30",
    "Lyso-GL-3, plasma 01\nL <0.30 ]", "Lyso-GL-3, plasma 01\n‹0.30", "<0.30\nLyso-GL-3, plasma 01", "Lyso-GL-3, plasma\n01\n<0.30", "Lyso-GL-3,\nplasma 01 <0.30",
    "Lyso-GL-3, plasma01 <0.30", "Lyso-GL-3,plasma01 <0.30", "Lyso-GL-3, plasma⁰¹ <0.30", "Lyso-GL-3, plasma 0 <0.30", "Lyso-GL-3, plasma 1 <0.30",
    "Lyso-GL-3, plasma 01 02 <0.30", "Lyso-GL-3, plasma o1 <0.30", "Lyso-GL-3, plasma 0l <0.30", "Lyso-GL-3, plasma 0 1 <0.30", "Iyso-GL-3, plasma 01 <0.30",
    "Lys0-GL-3, plasma 01 <0.30", "Lyso-GL3, plasma 01 <0.30", "Lyso-GL-3 , plasma 01 <0.30", "Lyso- GL-3, plasma 01 <0.30", "Lyso -GL-3, plasma 01 <0.30",
    "Lyso-G L-3, plasma 01 <0.30", "Lyso-GL- 3, plasma 01 <0.30", "Lyso-GI-3, plasma 01 <0.30", "Lyso-Gl-3, plasma 01 <0.30", "Lyso-6L-3, plasma 01 <0.30",
    "LysoGL-3, plasma 01 <0.30", "Lyso-GL-3. plasma 01 <0.30", "Lyso-CL-3, plasma 01 <0.30"];
  for (const row of rows) {
    const out = findLabs([{ page: 1, lines: linesFromText(`GL-3, plasma\n${HEAD}\nGL-3, plasma 01 4.27\nLyso-GL-3, plasma\n${HEAD}\n${row}\n${LYSO_NOTES}`) }], { latest: "2026-12-11" });
    const brief = out.noDate.map((x) => `${x.metric} ${x.value} ${x.flags.includes("below") ? "below" : ""}`.trim());
    assert.deepEqual([out.found.length, brief], [0, ["gb3 4.27", "lysoGb3 0 below"]], row);
    assert.match(out.noDate[1].limit, /^<0?[.,]?3/, row);
  }
}

console.log("labcorp: all tests passed");
