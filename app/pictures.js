// What's too big for the browser's small store has a room of its own
// (IndexedDB), on this device only: the pictures on handwritten pages, the
// pages of files with the words on them, the files themselves and voice notes.
const NAME = "session-pictures";
let opened = null;
const open = () => (opened ||= new Promise((done, fail) => {
  const ask = indexedDB.open(NAME, 2);
  ask.onupgradeneeded = () => { for (const store of ["pictures", "words", "files", "voices"]) if (!ask.result.objectStoreNames.contains(store)) ask.result.createObjectStore(store); };
  ask.onsuccess = () => {
    // another tab brings a newer one: this one makes way
    ask.result.onversionchange = () => { ask.result.close(); opened = null; };
    done(ask.result);
  };
  ask.onerror = () => { opened = null; fail(ask.error); };
}));
const run = async (name, mode, work) => {
  const store = (await open()).transaction(name, mode);
  return new Promise((done, fail) => {
    const ask = work(store.objectStore(name));
    store.oncomplete = () => done(ask?.result);
    store.onerror = store.onabort = () => fail(store.error);
  });
};
const newId = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;

// ready to draw, by their number
const ready = new Map();
export const pictureOf = (id) => ready.get(id) || null;
// The pages of files are many and big, so only the ones near the screen are
// ready. The rest have a small picture, for the row of pages and while they come.
const small = new Map();
const isPage = (id) => id.startsWith("page-");
export const smallOf = (id) => small.get(id) || null;
export const forgetPage = (id) => { if (isPage(id)) ready.delete(id); };
function prepared(id, image) {
  ready.set(id, image);
  if (!isPage(id) || small.has(id)) return;
  const canvas = document.createElement("canvas");
  canvas.width = 168; canvas.height = Math.round((168 * image.naturalHeight) / image.naturalWidth);
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  small.set(id, canvas);
}
const decode = async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; };

/** Sharp enough to zoom in on, small enough to keep many. Resolves with { id, w, h }. */
export async function keepPicture(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = await decode(url);
    const fit = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * fit); canvas.height = Math.round(image.naturalHeight * fit);
    const g = canvas.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.drawImage(image, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL("image/jpeg", 0.82), id = newId();
    await run("pictures", "readwrite", (store) => store.put(src, id));
    ready.set(id, await decode(src));
    return { id, w: image.naturalWidth, h: image.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}
/** The page of a file, with the words on it. Resolves with its number. */
export async function keepPage(canvas, text = "") {
  const id = `page-${newId()}`;
  await run("pictures", "readwrite", (store) => store.put(canvas.toDataURL("image/jpeg", 0.8), id));
  if (text.trim()) await run("words", "readwrite", (store) => store.put(text, id));
  return id;
}
export const wordsOf = (id) => run("words", "readonly", (store) => store.get(id)).then((text) => text || "", () => "");

/** Gets these pictures ready to draw; one that's gone is left out. */
export const loadPictures = (ids) => Promise.all([...new Set(ids)].filter((id) => id && !ready.has(id)).map(async (id) => {
  try { const src = await run("pictures", "readonly", (store) => store.get(id)); if (src) prepared(id, await decode(src)); } catch { /* not there any more */ }
}));
export function dropPictures(ids) {
  for (const id of ids) {
    ready.delete(id); small.delete(id);
    run("pictures", "readwrite", (store) => store.delete(id)).catch(() => {});
    if (isPage(id)) run("words", "readwrite", (store) => store.delete(id)).catch(() => {});
  }
}

// ---------- the files that were uploaded ----------
/** The file itself, so its pages can be written on. Without room for it its words are still there. */
export const keepFile = async (id, file) => run("files", "readwrite", (store) => store.put({ name: file.name, type: file.type, file }, id)).catch(() => {});
export const fileOf = (id) => run("files", "readonly", (store) => store.get(id)).then((kept) => (kept ? new File([kept.file], kept.name, { type: kept.type }) : null), () => null);
export const dropFile = (id) => run("files", "readwrite", (store) => store.delete(id)).catch(() => {});

// ---------- voice notes ----------
export const keepVoice = (id, blob) => run("voices", "readwrite", (store) => store.put(blob, id));
export const voiceOf = (id) => run("voices", "readonly", (store) => store.get(id)).catch(() => null);
export const dropVoices = (ids) => { for (const id of ids) run("voices", "readwrite", (store) => store.delete(id)).catch(() => {}); };

// ---------- for a backup ----------
const all = async (name) => {
  try {
    const [ids, kept] = [await run(name, "readonly", (store) => store.getAllKeys()), await run(name, "readonly", (store) => store.getAll())];
    return ids.map((id, i) => [id, kept[i]]);
  } catch { return []; }
};
const asText = (blob) => new Promise((done, fail) => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.onerror = () => fail(reader.error); reader.readAsDataURL(blob); });
/** The files that were uploaded stay out of it: their words are in the library. */
export async function allPictures() {
  const voices = [];
  for (const [id, blob] of await all("voices")) voices.push([id, await asText(blob)]);
  return { pictures: Object.fromEntries(await all("pictures")), words: Object.fromEntries(await all("words")), voices: Object.fromEntries(voices) };
}
/** Only these from now on; none empties the room. */
export async function setPictures({ pictures = {}, words = {}, voices = {} } = {}) {
  ready.clear(); small.clear();
  const entries = (kept, kind) => Object.entries(kept || {}).filter(([, v]) => typeof v === "string" && v.startsWith(kind));
  const spoken = [];
  for (const [id, text] of entries(voices, "data:audio/")) spoken.push([id, await (await fetch(text)).blob()]);
  for (const [name, list] of [["pictures", entries(pictures, "data:image/")], ["words", entries(words, "")], ["voices", spoken], ["files", []]]) {
    try { await run(name, "readwrite", (store) => { store.clear(); for (const [id, value] of list) store.put(value, id); }); } catch { /* no room for them here */ }
  }
}
