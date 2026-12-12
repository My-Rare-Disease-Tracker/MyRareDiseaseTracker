// The phone apps (iPhone and Android) run this same page inside the app itself.
// This file tells the rest of the code when that is so, and keeps the record safe there.
//
// iPhone (Capacitor): the page's own storage can, rarely, be cleared by iOS when the phone runs low on space.
// So every save is also copied into the app's permanent storage (Capacitor Preferences), and if the page's
// storage ever comes back empty, the record is put back from that copy. Nothing leaves the phone.
//
// Android: the app's page storage is kept in the app's own private folder and isn't cleared by the system,
// so no copy is needed there.

export const IOS_APP = location.protocol === "capacitor:";
export const ANDROID_APP = location.hostname === "appassets.androidplatform.net";
export const NATIVE_APP = IOS_APP || ANDROID_APP;

const cap = () => (typeof window !== "undefined" ? window.Capacitor : null);
const prefs = (method, options = {}) => {
  const c = cap();
  if (!c || typeof c.nativePromise !== "function") return Promise.reject(new Error("no bridge"));
  return c.nativePromise("Preferences", method, options);
};

// Every save on iPhone also records when it was made (a "stamp", in milliseconds), both in the page's storage and in
// the permanent copy. iOS writes the page's storage to disk a moment after a save, so if the app is closed (or iOS
// stops it) right after a change, the page can come back holding the older value while the permanent copy has the
// newer one. The stamps say which copy is newer, so the newer one is always kept.
const STAMP = "__rdt_t__:";
const isStamp = (key) => String(key).startsWith(STAMP);

function mirrorLocalStorage() {
  let ls;
  try { ls = window.localStorage; } catch (e) { return; }
  if (!ls || !window.Storage) return;
  const proto = window.Storage.prototype;
  const set = proto.setItem, remove = proto.removeItem, clear = proto.clear;
  proto.setItem = function (key, value) {
    set.call(this, key, value);
    if (this === ls && !isStamp(key)) {
      const t = String(Date.now());
      try { set.call(ls, STAMP + key, t); } catch (e) { /* storage full: the value itself was still saved */ }
      // The value first, then its stamp, so a stamp never points to a value the permanent copy doesn't have.
      prefs("set", { key: String(key), value: String(value) }).then(() => prefs("set", { key: STAMP + key, value: t })).catch(() => {});
    }
  };
  proto.removeItem = function (key) {
    remove.call(this, key);
    if (this === ls && !isStamp(key)) {
      remove.call(ls, STAMP + key);
      prefs("remove", { key: String(key) }).then(() => prefs("remove", { key: STAMP + key })).catch(() => {});
    }
  };
  proto.clear = function () {
    clear.call(this);
    if (this === ls) prefs("clear").catch(() => {});
  };
}

// Brings the two copies together when the app opens:
// - keys the permanent copy has but the page lost are put back (then the page reloads once, so it reads them);
// - keys where the permanent copy is newer than the page's (by their stamps) are put back the same way;
// - keys the page has but the permanent copy lacks or holds an older value of (for example, saved by an earlier
//   version) are copied over.
async function reconcile() {
  let ls;
  try { ls = window.localStorage; } catch (e) { return; }
  if (!ls) return;
  const { keys = [] } = await prefs("keys");
  const inPrefs = new Set(keys);
  const stampOf = async (key) => {
    if (!inPrefs.has(STAMP + key)) return 0;
    const { value } = await prefs("get", { key: STAMP + key });
    return Number(value) || 0;
  };
  const prefStamps = {};
  let restored = 0;
  for (const key of keys) {
    if (isStamp(key)) continue;
    const pageValue = ls.getItem(key);
    const pt = (prefStamps[key] = await stampOf(key));
    const lt = Number(ls.getItem(STAMP + key)) || 0;
    if (pageValue !== null && !(pt > lt)) continue;
    const { value } = await prefs("get", { key });
    if (value === null || value === undefined || value === pageValue) continue;
    window.Storage.prototype.setItem.call(ls, key, value);
    if (pt) { try { window.Storage.prototype.setItem.call(ls, STAMP + key, String(pt)); } catch (e) { /* full */ } }
    restored++;
  }
  // Then refresh the permanent copy from the page (in the background), so the two never drift apart. A key whose
  // permanent copy is newer was just put back above, so the page's value is the same.
  (async () => {
    for (const key of Object.keys(ls)) {
      if (isStamp(key)) continue;
      const value = ls.getItem(key);
      if (value === null) continue;
      const lt = Number(ls.getItem(STAMP + key)) || 0;
      if ((prefStamps[key] || 0) > lt) continue;
      await prefs("set", { key, value }).catch(() => {});
      if (lt) await prefs("set", { key: STAMP + key, value: String(lt) }).catch(() => {});
    }
  })();
  const flag = "__rdt_restored__";
  if (restored > 0 && !sessionStorage.getItem(flag)) {
    sessionStorage.setItem(flag, "1");
    location.reload();
  }
}

// Resolves once the iPhone app has put back anything iOS cleared from the page's storage. The app waits for this
// before it reads or saves anything, so it can never start from (or save over) a missing record.
export const nativeReady = IOS_APP && cap()
  ? (mirrorLocalStorage(), Promise.race([reconcile().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]))
  : Promise.resolve();

// Saves an export (backup or spreadsheet) from inside a phone app. Returns true if it was handled here.
export async function saveFileInApp(text, filename, mime) {
  if (ANDROID_APP && window.AndroidExport && typeof window.AndroidExport.saveText === "function") {
    window.AndroidExport.saveText(text, filename, mime);
    return true;
  }
  if (IOS_APP && typeof File !== "undefined" && navigator.canShare) {
    const file = new File([text], filename, { type: mime });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: filename });
      } catch (e) {
        // closed by the patient; the copy box still works
      }
      return true;
    }
  }
  return false;
}

// Saves a backup file from inside a phone app, somewhere it is still there after the app is deleted (Eric, Dec 12, 2026:
// no list of apps to choose from, straight to a place for files, with a name the person can set).
// - iPhone: FileExportPlugin.saveAs (SceneDelegate.swift) opens the iPhone's own "save to Files" screen with the file
//   ready under its name. The person chooses the place (iCloud Drive, On My iPhone, a folder of their own) and taps
//   Save. The app can't make a folder outside its own storage, and its own storage is deleted with the app.
// - Android: Exporter.saveBackup (MainActivity) writes it to Downloads > MyRDT Backups, making the folder if needed.
// Returns "saved", "cancelled" (the person closed the save screen), or "" when it couldn't be done this way (the
// caller then saves the older way).
export const BACKUP_FOLDER = "MyRDT Backups";
export async function saveBackupFile(text, filename) {
  if (ANDROID_APP) {
    if (!(window.AndroidExport && typeof window.AndroidExport.saveBackup === "function")) return "";
    try { return window.AndroidExport.saveBackup(text, filename, BACKUP_FOLDER) === "saved" ? "saved" : ""; } catch (e) { return ""; }
  }
  if (IOS_APP) {
    try { await prefsLike("FileExport", "saveAs", { name: filename, text }); return "saved"; }
    catch (e) { return e && e.message === "cancelled" ? "cancelled" : ""; }
  }
  return "";
}

// ---------- Face ID / fingerprint inside the phone apps ----------
// Inside the apps the page can't use passkeys, so the phone's own secure storage is used instead:
// - iPhone: the Keychain, with an item that only opens after Face ID or Touch ID (BiometricVault, in SceneDelegate.swift).
// - Android: an Android Keystore key that only works after a strong fingerprint or face check (BioBridge, in MainActivity).
// What is kept there is a random secret that locks a copy of the record key. It never leaves the phone.
let bioSeq = 0;
const bioWaiting = new Map();
if (ANDROID_APP && typeof window !== "undefined") {
  // MainActivity calls this when the fingerprint prompt finishes.
  window.__rdtNativeBio = (id, ok, value, code) => {
    const p = bioWaiting.get(id);
    if (!p) return;
    bioWaiting.delete(id);
    if (ok) p.resolve(value || "");
    else p.reject(new Error(code || "failed"));
  };
}
const androidBio = () => (ANDROID_APP && window.AndroidBio ? window.AndroidBio : null);
function androidCall(method, ...args) {
  const b = androidBio();
  if (!b || typeof b[method] !== "function") return Promise.reject(new Error("unavailable"));
  const id = ++bioSeq;
  return new Promise((resolve, reject) => {
    bioWaiting.set(id, { resolve, reject });
    try { b[method](id, ...args); } catch (e) { bioWaiting.delete(id); reject(new Error("failed")); }
  });
}
const iosCall = (method, options) => prefsLike("BiometricVault", method, options);
function prefsLike(plugin, method, options) {
  const c = cap();
  if (!c || typeof c.nativePromise !== "function") return Promise.reject(new Error("unavailable"));
  return c.nativePromise(plugin, method, options).catch((e) => {
    const code = (e && (e.code || e.message)) || "failed";
    throw new Error(/cancel/i.test(code) ? "cancelled" : /changed|invalid/i.test(code) ? "changed" : String(code));
  });
}

// Why Face ID / Touch ID can't be used right now (iPhone): "denied" (turned off for this app in iPhone Settings),
// "notEnrolled", "noPasscode", "lockout", "none" (no Face ID on this phone), or "" when it can be used.
let bioReason = "";
let bioDevice = "";
export const nativeBioReason = () => bioReason;
export const nativeBioDevice = () => bioDevice; // "faceID" or "touchID" even when it can't be used right now
// Which kind of check this phone app offers: "faceID", "touchID", "biometric", or "" when none is set up.
export async function nativeBioType() {
  try {
    if (IOS_APP) {
      const r = await iosCall("available");
      bioReason = (r && !r.available && r.reason) || (r && r.available ? "" : "none");
      bioDevice = (r && r.type) || "";
      return r && r.available ? r.type || "faceID" : "";
    }
    const b = androidBio();
    if (b && typeof b.available === "function") return b.available() === "yes" ? "biometric" : "";
  } catch (e) { /* none */ }
  return "";
}
// Saves the secret behind Face ID / fingerprint. Android asks for a fingerprint here; iPhone doesn't need to.
export async function nativeBioSave(key, value, prompt) {
  if (IOS_APP) { await iosCall("save", { key, value }); return; }
  await androidCall("save", key, value, prompt || "");
}
// Asks for Face ID / fingerprint and returns the secret.
export async function nativeBioLoad(key, prompt) {
  if (IOS_APP) { const r = await iosCall("load", { key, prompt: prompt || "" }); return (r && r.value) || ""; }
  return androidCall("load", key, prompt || "");
}
export async function nativeBioRemove(key) {
  try {
    if (IOS_APP) await iosCall("remove", { key });
    else await androidCall("remove", key);
  } catch (e) { /* already gone */ }
}

// ---------- Apple Health (iPhone app only, read only) ----------
// HealthDataPlugin in SceneDelegate.swift. Used only when the patient taps "Connect Apple Health".
export async function healthAvailable() {
  if (!IOS_APP) return false;
  try { const r = await prefsLike("HealthData", "available", {}); return Boolean(r && r.available); } catch (e) { return false; }
}
export const healthConnect = () => prefsLike("HealthData", "connect", {});
// Returns { sbp, dbp, hr, weightKg, heightCm }: lists of { date: "YYYY-MM-DD", value } (one average per day).
export const healthRead = (days = 730) => prefsLike("HealthData", "read", { days });
// Health Records: lab results and vital signs a hospital has sent to the iPhone's Health app (where Apple offers it).
// Asked for on its own, only when the patient taps "Connect Health Records".
export async function healthRecordsAvailable() {
  if (!IOS_APP) return false;
  try { const r = await prefsLike("HealthData", "recordsAvailable", {}); return Boolean(r && r.available); } catch (e) { return false; }
}
export const healthRecordsConnect = () => prefsLike("HealthData", "recordsConnect", {});
// Returns { labs, vitals }: lists of { json (the record as the hospital wrote it, FHIR), source (the hospital's name) }.
export const healthRecordsRead = () => prefsLike("HealthData", "recordsRead", {});

// Medications in Apple Health (iOS 26 and later): the patient picks which medicines to share on Apple's own sheet.
export async function healthMedsAvailable() {
  if (!IOS_APP) return false;
  try { const r = await prefsLike("HealthData", "medsAvailable", {}); return Boolean(r && r.available); } catch (e) { return false; }
}
export const healthMedsConnect = () => prefsLike("HealthData", "medsConnect", {});
// Returns [{ name, nickname, archived }].
export const healthMedsRead = () => prefsLike("HealthData", "medsRead", {}).then((r) => (Array.isArray(r && r.meds) ? r.meds : []));

// ---------- Reading the words in a photo (both phone apps) ----------
// iPhone: TextReaderPlugin (Apple's Vision) in SceneDelegate.swift. Android: TextBridge (Google's ML Kit, with the model
// inside the app) in MainActivity. Both read the picture on the phone; it is never uploaded or saved.
// Resolves with [{ text, x, y, w, h }]: each piece of text and where it sits (0 to 1000, y up from the bottom).
const textWaiting = new Map();
let textSeq = 0;
if (ANDROID_APP && typeof window !== "undefined") {
  window.__rdtTextRead = (id, json, err) => {
    const p = textWaiting.get(id);
    if (!p) return;
    textWaiting.delete(id);
    if (err) { p.reject(new Error(err)); return; }
    try { const items = JSON.parse(json || "[]"); p.resolve(Array.isArray(items) ? items : []); } catch (e) { p.reject(new Error("failed")); }
  };
}
export const textReaderAvailable = () => IOS_APP || Boolean(ANDROID_APP && typeof window !== "undefined" && window.AndroidText);
export function readTextInImage(base64) {
  if (IOS_APP) return prefsLike("TextReader", "read", { data: base64 }).then((r) => (Array.isArray(r && r.items) ? r.items : []));
  const b = ANDROID_APP && window.AndroidText;
  if (!b) return Promise.reject(new Error("unavailable"));
  const id = ++textSeq;
  return new Promise((resolve, reject) => {
    textWaiting.set(id, { resolve, reject });
    try { b.read(id, base64); } catch (e) { textWaiting.delete(id); reject(new Error("unavailable")); }
  });
}

// ---------- Apple Watch (iPhone app only) ----------
// WatchSyncPlugin in SceneDelegate.swift. The phone tells the watch which Quick Log buttons to show (the current
// disease, in the patient's language). The watch sends back what was logged, straight from the watch to this iPhone
// over Apple's WatchConnectivity link: never through a server. Entries wait in the app's own storage on the phone
// until the record is unlocked; then they are added (taps) or shown to the patient to check (spoken entries).
// Returns { paired, installed } or null outside the iPhone app.
export async function watchStatus() {
  if (!IOS_APP) return null;
  try { const r = await prefsLike("WatchSync", "status", {}); return r || null; } catch (e) { return null; }
}
export async function watchSetup(config) {
  if (!IOS_APP) return;
  try { await prefsLike("WatchSync", "setup", { config: JSON.stringify(config) }); } catch (e) { /* no watch */ }
}
// Entries waiting from the watch: a list of { id, person, date, kind, ... }.
export async function watchPending() {
  if (!IOS_APP) return [];
  try {
    const r = await prefsLike("WatchSync", "pending", {});
    const items = JSON.parse((r && r.items) || "[]");
    return Array.isArray(items) ? items.filter((x) => x && typeof x === "object") : [];
  } catch (e) { return []; }
}
// Forgets entries once they're in the record (or the patient chose not to keep them).
export async function watchClear(ids) {
  if (!IOS_APP || !ids.length) return;
  try { await prefsLike("WatchSync", "clear", { ids: JSON.stringify(ids) }); } catch (e) { /* try again next time */ }
}

// ---------- Patient portal (Epic MyChart) inside the apps ----------
// The website signs in by visiting the portal and coming back to its own address. An app can't do that, so:
// - the portal's sign-in page opens in the phone's secure sign-in sheet (iPhone) or browser (Android), and sends the
//   patient back to PORTAL_REDIRECT, which only this app can receive;
// - requests to the health system (the sign-in token and the lab results) are made by the app itself, because health
//   systems don't accept requests from inside an app's page.
// On iPhone the health system sends the patient to the website's /epic/ page (also registered with Epic), which
// hands the one-time code straight to the app at com.myrarediseasetracker.app://oauth/epic. Going directly to the
// app's own address left MyChart stuck after "Allow" on iPhone.
export const PORTAL_REDIRECT = location.protocol === "capacitor:"
  ? "https://myrarediseasetracker.com/epic/" : "com.myrarediseasetracker.app://oauth/epic";
const PORTAL_SCHEME = "com.myrarediseasetracker.app";
let portalWaiting = null;
const httpWaiting = new Map();
let httpSeq = 0;
if (ANDROID_APP && typeof window !== "undefined") {
  window.__rdtPortalBack = (url) => { const p = portalWaiting; portalWaiting = null; if (p) p.resolve(url); };
  window.__rdtNativeHttp = (id, status, text, err) => {
    const p = httpWaiting.get(id);
    if (!p) return;
    httpWaiting.delete(id);
    if (err) p.reject(new Error(err)); else p.resolve({ status, text });
  };
}
const cancelled = () => Object.assign(new Error("cancelled"), { cancelled: true });

// Opens the portal's sign-in page and resolves with the address it sends the patient back to.
export function nativePortalSignIn(url) {
  if (IOS_APP) {
    return prefsLike("PortalSignIn", "start", { url, scheme: PORTAL_SCHEME })
      .then((r) => (r && r.url) || Promise.reject(new Error("failed")))
      .catch((e) => Promise.reject(e.message === "cancelled" ? cancelled() : e));
  }
  const b = ANDROID_APP && window.AndroidPortal;
  if (!b) return Promise.reject(new Error("unavailable"));
  if (portalWaiting) portalWaiting.reject(cancelled());
  return new Promise((resolve, reject) => {
    portalWaiting = { resolve, reject };
    // If the patient comes back to the app without finishing (back button), stop waiting.
    let left = false;
    const onVis = () => {
      if (document.hidden) { left = true; return; }
      if (!left) return;
      setTimeout(() => {
        if (portalWaiting && portalWaiting.resolve === resolve) { portalWaiting = null; reject(cancelled()); }
      }, 2500);
      document.removeEventListener("visibilitychange", onVis);
    };
    document.addEventListener("visibilitychange", onVis);
    b.open(url);
  });
}

// A request to the health system, made by the app. Resolves with { status, text }.
export function nativeHttp(url, { method = "GET", headers = {}, body = "" } = {}) {
  if (IOS_APP) {
    return prefsLike("NativeHttp", "request", { url, method, headers, body })
      .then((r) => ({ status: Number(r && r.status) || 0, text: (r && r.text) || "" }));
  }
  const b = ANDROID_APP && window.AndroidPortal;
  if (!b) return Promise.reject(new Error("unavailable"));
  const id = ++httpSeq;
  return new Promise((resolve, reject) => {
    httpWaiting.set(id, { resolve, reject });
    try { b.request(id, url, method, JSON.stringify(headers), body); } catch (e) { httpWaiting.delete(id); reject(new Error("unavailable")); }
  });
}

// Saves a binary file (like a PDF) made in the app: Downloads on Android, the share sheet on iPhone.
// Returns false outside the apps (the website downloads it instead), or when an older Android app can't.
export async function saveBinaryInApp(bytes, filename, mime) {
  if (ANDROID_APP && window.AndroidExport && typeof window.AndroidExport.saveBase64 === "function") {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    window.AndroidExport.saveBase64(btoa(bin), filename, mime);
    return true;
  }
  if (IOS_APP && typeof File !== "undefined" && navigator.canShare) {
    const file = new File([bytes], filename, { type: mime });
    if (navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: filename }); } catch (e) { /* closed */ }
      return true;
    }
  }
  return false;
}

// Saves a file made in the app (the charts PDF, the spreadsheet) and opens it straight away, with a Share button.
// - iPhone: FileExportPlugin (SceneDelegate.swift) saves it in Files (On My iPhone > My RDT) and opens Apple's preview,
//   which shows a PDF as pages and a CSV spreadsheet as a table.
// - Android: Exporter.saveAndOpenBase64 (MainActivity) saves it in Downloads and opens it in an app on the phone that
//   shows that kind of file (or, when there is none, the list of apps it can be sent to).
// Returns "opened", "saved" (saved but couldn't be opened), "failed", or "" when this app version can't do it
// (the caller then falls back to saveBinaryInApp).
const toBase64 = (bytes) => {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
export async function savePdfAndOpen(bytes, filename, mime = "application/pdf") {
  if (ANDROID_APP && window.AndroidExport && typeof window.AndroidExport.saveAndOpenBase64 === "function") {
    try { return String(window.AndroidExport.saveAndOpenBase64(toBase64(bytes), filename, mime) || "failed"); }
    catch (e) { return "failed"; }
  }
  if (IOS_APP) {
    // If this didn't work (for example, an older iPhone build without FileExport), the share sheet is used instead.
    try { await prefsLike("FileExport", "save", { name: filename, data: toBase64(bytes), open: true }); return "opened"; }
    catch (e) { return ""; }
  }
  return "";
}
// Opens a PDF saved by savePdfAndOpen again. Returns true if it opened.
export async function openSavedPdf(filename) {
  try {
    if (ANDROID_APP && window.AndroidExport && typeof window.AndroidExport.openLast === "function") {
      return window.AndroidExport.openLast() === "opened";
    }
    if (IOS_APP) { await prefsLike("FileExport", "open", { name: filename }); return true; }
  } catch (e) { /* gone */ }
  return false;
}

// ---------- Automatic lab updates from the health system (iPhone app only) ----------
// PortalKeyPlugin in SceneDelegate.swift keeps an RSA key pair in the iPhone's Keychain, one per connection. The
// private key never leaves the phone; the app only asks the phone to sign short requests with it.
export const portalKeyPublic = (tag) => prefsLike("PortalKey", "publicKey", { tag });
export const portalKeySign = (tag, data) => prefsLike("PortalKey", "sign", { tag, data }).then((r) => (r && r.signature) || "");
export async function portalKeyRemove(tag) {
  if (!IOS_APP || !tag) return;
  try { await prefsLike("PortalKey", "remove", { tag }); } catch (e) { /* already gone */ }
}

// "Delete my account": every connection key, for every person on the phone.
export async function portalKeyRemoveAll() {
  if (!IOS_APP) return;
  try { await prefsLike("PortalKey", "removeAll", {}); } catch (e) { /* none kept */ }
}

// "Delete my account" (iPhone): the permanent copy of the app's storage is emptied too, and the app waits until it
// is done. Otherwise the next start would put the deleted record back from that copy (see reconcile above).
export async function wipePermanentCopy() {
  if (!IOS_APP) return;
  try {
    const { keys = [] } = await prefs("keys");
    for (const key of keys) {
      const k = isStamp(key) ? key.slice(STAMP.length) : key;
      if (k.startsWith("fabry-tracker-") || k.startsWith("rdt-")) await prefs("remove", { key }).catch(() => {});
    }
  } catch (e) { /* no permanent copy */ }
}

// "Rate the app" (iPhone): Apple's own rating box. Resolves false when iOS couldn't be asked.
export const storeReviewRequest = () => prefsLike("Review", "request", {}).then((r) => Boolean(r && r.asked)).catch(() => false);

// ----- Phone notifications for the "How are you doing?" nudge (iPhone app) -----
// The nudge is a local notification: the iPhone itself shows it at the time the app asked for. Nothing is sent
// to or from a server. status and request resolve { granted, asked }.
export const NUDGE_NATIVE = IOS_APP;
export const nudgeStatus = () => prefsLike("Nudge", "status", {}).catch(() => ({ granted: false, asked: false }));
export const nudgeRequest = () => prefsLike("Nudge", "request", {}).catch(() => ({ granted: false, asked: true }));
// times: when to show it (milliseconds). Replaces any nudges already waiting; an empty list just clears them.
export const nudgeSchedule = (title, body, times) => prefsLike("Nudge", "schedule", { title, body, times: JSON.stringify(times) }).catch(() => {});

// ---------- Journal pictures: the iPhone's extra copy ----------
// Journal pictures are kept in the page's larger storage (IndexedDB, see pictures.js), locked with the record key.
// On iPhone that storage can, rarely, be cleared by iOS (like the page's other storage, see the top of this file), so
// PictureFilesPlugin (SceneDelegate.swift) also keeps each locked picture as a file in the app's own private folder.
// The file holds the same locked bytes: it can't be opened without the person's password. Nothing leaves the phone.
// Android keeps the page's storage in the app's private folder and doesn't clear it, so no copy is needed there.
export const PICTURE_FILES = IOS_APP;
export const pictureFilePut = (id, base64) => prefsLike("PictureFiles", "put", { id, data: base64 });
export const pictureFileGet = (id) => prefsLike("PictureFiles", "get", { id }).then((r) => (r && r.data) || "");
export const pictureFileRemove = (id) => prefsLike("PictureFiles", "remove", { id });
export const pictureFileClear = () => prefsLike("PictureFiles", "clear", {});
