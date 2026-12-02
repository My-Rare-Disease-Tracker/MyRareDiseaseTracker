// Reads the text of a PDF on the phone itself. Nothing is uploaded: the file is opened in the app's own memory with
// pdf.js (Mozilla's PDF reader, Apache 2.0 license, kept in src/vendor/pdfjs), which is built into the app.
//
// Only pages that carry real text can be read here. A page that is a picture of paper (a scan or a fax) has no text
// to read; such pages are counted and reported, never guessed at.
//
// pdf.js is large, so it is only started the first time a PDF is chosen.

import { linesOf } from "./labText.js";

let loading = null;
function loadPdfJs() {
  if (!loading) {
    loading = Promise.all([import("./vendor/pdfjs/pdf.min.mjs"), import("./vendor/pdfjs/pdf.worker.min.mjs")]).then(([lib, worker]) => {
      // The reader normally runs in a separate worker file. The app is one file, so it runs in the page instead.
      globalThis.pdfjsWorker = worker;
      return lib;
    });
    loading.catch(() => { loading = null; });
  }
  return loading;
}

// A short fingerprint of a file's contents, so the app can say "you already imported this file".
export async function fileFingerprint(buffer) {
  const hash = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hash).slice(0, 12)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

const pause = () => new Promise((r) => setTimeout(r, 0));
// A page with fewer letters and digits than this is treated as a picture of paper.
const MIN_TEXT = 25;

// buffer: the file's bytes. onPage(done, total) is called as pages finish; stop() returning true ends early.
// Resolves to { pages: [{ page, lines }], total, scanned } (scanned: pages with no text to read).
// Rejects with an error whose `locked` is true when the PDF needs a password.
export async function readPdf(buffer, { onPage = () => {}, stop = () => false } = {}) {
  const pdfjs = await loadPdfJs();
  let doc;
  const task = pdfjs.getDocument({
    data: new Uint8Array(buffer), isEvalSupported: false, useSystemFonts: false, disableFontFace: true,
    useWorkerFetch: false, stopAtErrors: false, verbosity: 0,
  });
  try {
    doc = await task.promise;
  } catch (e) {
    throw Object.assign(new Error("unreadable"), { locked: Boolean(e && e.name === "PasswordException") });
  }
  const pages = [];
  let scanned = 0;
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      if (stop()) break;
      let items = [];
      try {
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        items = content.items.filter((it) => typeof it.str === "string" && it.str.trim()).map((it) => ({
          text: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: it.height || Math.abs(it.transform[3]) || 10,
        }));
        page.cleanup();
      } catch (e) {
        items = []; // a damaged page is skipped; the rest of the file is still read
      }
      const letters = items.reduce((a, it) => a + it.text.replace(/[^\p{L}\p{N}]/gu, "").length, 0);
      if (letters < MIN_TEXT) scanned++;
      else pages.push({ page: n, lines: linesOf(items) });
      onPage(n, doc.numPages);
      await pause(); // lets the screen show progress, and the Cancel button work, between pages
    }
    return { pages, total: doc.numPages, scanned };
  } finally {
    try { await task.destroy(); } catch (e) { /* already closed */ }
  }
}
