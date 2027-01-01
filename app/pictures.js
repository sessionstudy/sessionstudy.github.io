// The pictures on handwritten pages. They're too big for the browser's small
// store, so they have a room of their own (IndexedDB), on this device only.
const NAME = "session-pictures", STORE = "pictures";
let opened = null;
const open = () => (opened ||= new Promise((done, fail) => {
  const ask = indexedDB.open(NAME, 1);
  ask.onupgradeneeded = () => ask.result.createObjectStore(STORE);
  ask.onsuccess = () => done(ask.result);
  ask.onerror = () => { opened = null; fail(ask.error); };
}));
const run = async (mode, work) => {
  const store = (await open()).transaction(STORE, mode);
  return new Promise((done, fail) => {
    const ask = work(store.objectStore(STORE));
    store.oncomplete = () => done(ask?.result);
    store.onerror = store.onabort = () => fail(store.error);
  });
};

// ready to draw, by their number
const ready = new Map();
export const pictureOf = (id) => ready.get(id) || null;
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
    const src = canvas.toDataURL("image/jpeg", 0.82), id = crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
    await run("readwrite", (store) => store.put(src, id));
    ready.set(id, await decode(src));
    return { id, w: image.naturalWidth, h: image.naturalHeight };
  } finally { URL.revokeObjectURL(url); }
}
/** Gets these pictures ready to draw; one that's gone is left out. */
export const loadPictures = (ids) => Promise.all([...new Set(ids)].filter((id) => id && !ready.has(id)).map(async (id) => {
  try { const src = await run("readonly", (store) => store.get(id)); if (src) ready.set(id, await decode(src)); } catch { /* not there any more */ }
}));
export function dropPictures(ids) {
  for (const id of ids) { ready.delete(id); run("readwrite", (store) => store.delete(id)).catch(() => {}); }
}

// ---------- for a backup ----------
export async function allPictures() {
  try {
    const [ids, srcs] = [await run("readonly", (store) => store.getAllKeys()), await run("readonly", (store) => store.getAll())];
    return Object.fromEntries(ids.map((id, i) => [id, srcs[i]]));
  } catch { return {}; }
}
/** Only these from now on; none empties the room. */
export async function setPictures(pictures = {}) {
  ready.clear();
  try { await run("readwrite", (store) => { store.clear(); for (const [id, src] of Object.entries(pictures)) if (typeof src === "string" && src.startsWith("data:image/")) store.put(src, id); }); } catch { /* no room for them here */ }
}
