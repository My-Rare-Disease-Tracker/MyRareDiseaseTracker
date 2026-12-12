// Journal pictures, kept apart from the record so the journal can hold many more of them.
//
// The record itself lives in the page's small storage (about 5 MB for everyone on the phone, see storage.js). A
// picture used to be kept inside the journal entry, so only a few dozen fit. Now each picture is kept in the page's
// larger storage (IndexedDB), and the entry only holds a short reference to it: "pic:<id>".
//
// - Every picture is locked (AES-GCM) with the same record key as the record (vault.js), so it can't be opened
//   without the person's password. It is stored as the picture's type, a line break, then the picture's bytes.
// - Nothing is sent anywhere. IndexedDB is the page's own storage on this phone.
// - iPhone: iOS can, rarely, clear the page's storage, so the same locked bytes are also kept as a file in the app's
//   private folder (PictureFilesPlugin, see native.js). A picture missing from IndexedDB is put back from that file.
// - Backups still hold every picture: they are put back into the entries, in full, when a backup is exported.
// - Pictures still inside an entry (from before, from a restored backup, or when this storage can't be used) keep
//   working. The app moves them here one by one, and takes one out of the entry only once it reads back the same.

import { lockBytes, unlockBytes } from "./vault.js";
import { PICTURE_FILES, pictureFilePut, pictureFileGet, pictureFileRemove, pictureFileClear } from "./native.js";

// Named like the app's other storage, so the beta (its own "rdt-beta-" names, see build.mjs) never shares it.
export const PICTURE_DB = "fabry-tracker-journal-pictures";
const STORE = "pics";
const REF = /^pic:[A-Za-z0-9_-]{8,40}$/;
const INLINE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export const isPictureRef = (s) => typeof s === "string" && REF.test(s);
export const isInlinePicture = (s) => typeof s === "string" && s.startsWith("data:image/");

const toB64 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(String(s)), (c) => c.charCodeAt(0));

const newId = () => {
  const r = crypto.getRandomValues(new Uint8Array(15));
  return Array.from(r, (b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("");
};

let dbPromise = null;
function openAt(version) {
  return new Promise((resolve, reject) => {
    let req;
    try { req = version ? window.indexedDB.open(PICTURE_DB, version) : window.indexedDB.open(PICTURE_DB); } catch (e) { reject(e); return; }
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("unavailable"));
    req.onblocked = () => reject(new Error("blocked"));
  });
}
function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    let db = await openAt(0);
    // If the storage exists but its picture shelf is missing, add the shelf (one version up). Nothing is removed.
    if (!db.objectStoreNames.contains(STORE)) {
      const next = db.version + 1;
      db.close();
      db = await openAt(next);
      if (!db.objectStoreNames.contains(STORE)) { db.close(); throw new Error("unavailable"); }
    }
    db.onversionchange = () => { db.close(); dbPromise = null; };
    return db;
  })().catch((e) => { dbPromise = null; throw e; });
  return dbPromise;
}

function run(mode, fn) {
  return openDb().then((db) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    let result;
    const r = fn(store);
    if (r) r.onsuccess = () => { result = r.result; };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error || new Error("failed"));
    tx.onabort = () => reject(tx.error || new Error("aborted"));
  }));
}
const dbGet = (id) => run("readonly", (s) => s.get(id));
const dbPut = (id, bytes) => run("readwrite", (s) => s.put(bytes, id));
const dbDelete = (id) => run("readwrite", (s) => s.delete(id));

// Whether this phone (or browser) can keep pictures apart from the record.
let usable = null;
export function picturesAvailable() {
  if (usable) return usable;
  usable = (async () => {
    try {
      if (typeof window === "undefined" || !window.indexedDB) return false;
      await openDb();
      return true;
    } catch (e) {
      return false;
    }
  })();
  return usable;
}

// Pictures already opened while the app is open, by reference. Cleared when the app is locked.
const cache = new Map();
export const clearPictureCache = () => cache.clear();

async function lockPicture(dataUrl) {
  const m = INLINE.exec(dataUrl);
  if (!m) throw new Error("not a picture");
  const head = new TextEncoder().encode(m[1] + "\n");
  const body = fromB64(m[2]);
  const plain = new Uint8Array(head.length + body.length);
  plain.set(head, 0);
  plain.set(body, head.length);
  return lockBytes(plain);
}
async function unlockPicture(locked) {
  const plain = await unlockBytes(locked);
  const nl = plain.indexOf(10);
  const mime = new TextDecoder().decode(plain.subarray(0, nl));
  if (!/^image\/(jpeg|png|webp)$/.test(mime)) throw new Error("not a picture");
  return `data:${mime};base64,${toB64(plain.subarray(nl + 1))}`;
}

async function readLocked(id) {
  let bytes = await dbGet(id).catch(() => undefined);
  if (bytes) return new Uint8Array(bytes);
  if (!PICTURE_FILES) return null;
  // iPhone: put it back from the app's own copy.
  const b64 = await pictureFileGet(id).catch(() => "");
  if (!b64) return null;
  bytes = fromB64(b64);
  await dbPut(id, bytes).catch(() => {});
  return bytes;
}

// Keeps a picture (a data: address) and returns its reference. It is read back and compared before the reference
// is returned, so a reference always points to a picture that was really saved. Throws if it can't be kept.
export async function keepPicture(dataUrl) {
  if (!(await picturesAvailable())) throw new Error("unavailable");
  const id = newId();
  const locked = await lockPicture(dataUrl);
  await dbPut(id, locked);
  if (PICTURE_FILES) {
    try {
      await pictureFilePut(id, toB64(locked));
    } catch (e) {
      await dbDelete(id).catch(() => {});
      throw new Error("not saved");
    }
  }
  const back = await dbGet(id);
  if (!back || (await unlockPicture(new Uint8Array(back))) !== dataUrl) {
    await forgetPictures([`pic:${id}`]);
    throw new Error("not saved");
  }
  const ref = `pic:${id}`;
  cache.set(ref, dataUrl);
  return ref;
}

// The picture for a reference (or the picture itself, for one still inside an entry), or "" if it can't be found.
export async function loadPicture(p) {
  if (isInlinePicture(p)) return p;
  if (!isPictureRef(p)) return "";
  if (cache.has(p)) return cache.get(p);
  try {
    if (!(await picturesAvailable())) return "";
    const locked = await readLocked(p.slice(4));
    if (!locked) return "";
    const url = await unlockPicture(locked);
    cache.set(p, url);
    return url;
  } catch (e) {
    return "";
  }
}

// Deletes kept pictures, when the person deletes them (an entry, a picture in an entry, a person's record).
export async function forgetPictures(refs) {
  for (const p of refs || []) {
    if (!isPictureRef(p)) continue;
    const id = p.slice(4);
    cache.delete(p);
    await dbDelete(id).catch(() => {});
    if (PICTURE_FILES) await pictureFileRemove(id).catch(() => {});
  }
}

// Only when everything on this phone is erased (vault.js eraseEverything).
export async function forgetAllPictures() {
  cache.clear();
  try {
    if (dbPromise) { (await dbPromise).close(); dbPromise = null; }
    window.indexedDB.deleteDatabase(PICTURE_DB);
  } catch (e) { /* nothing kept */ }
  usable = null;
  if (PICTURE_FILES) await pictureFileClear().catch(() => {});
}

// A copy of a record with every kept picture put back into its entry, for a backup. A picture that can't be read
// keeps its reference (it still works if the backup is restored on this phone). Returns { record, missing }.
export async function withPicturesInside(record) {
  const journal = record && Array.isArray(record.journal) ? record.journal : [];
  if (!journal.some((j) => (j.pics || []).some(isPictureRef))) return { record, missing: 0 };
  let missing = 0;
  const out = [];
  for (const j of journal) {
    const pics = [];
    for (const p of j.pics || []) {
      if (!isPictureRef(p)) { pics.push(p); continue; }
      const url = await loadPicture(p);
      if (url) pics.push(url); else { pics.push(p); missing++; }
    }
    out.push({ ...j, pics });
  }
  return { record: { ...record, journal: out }, missing };
}

// The references in a journal (to delete what's no longer used).
export const pictureRefs = (journal) => (journal || []).flatMap((j) => (j.pics || []).filter(isPictureRef));
