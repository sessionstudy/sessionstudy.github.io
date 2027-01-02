// Reads the words in a photo of a page, on this device, like Vision does in
// the app. A browser has no reader of its own, so Session brings one along:
// Tesseract (Apache 2.0), in ./ocr, with Hungarian and English. It's about
// 10 MB, so it only comes with the first photo, and then it stays. Spanish,
// German and French come with the first word list in that language.

const PARTS = { "tesseract.esm.min.js": 63220, "worker.min.js": 111307, "tesseract-core-simd-lstm.wasm.js": 3899472 };
const LETTERS = { hun: 2854466, eng: 2952873, spa: 2100190, deu: 1333102, fra: 707406 };
const LEARNT = { es: "spa", de: "deu", fr: "fra", en: "eng" };
const partsFor = (languages) => ({ ...PARTS, ...Object.fromEntries(languages.map((l) => [`${l}.traineddata.gz`, LETTERS[l]])) });
const KEPT = "session-ocr-1";  // sw.js keeps it under the same name
const at = (name) => new URL(`./ocr/${name}`, import.meta.url).href;
const LONG_SIDE = 2400, STALLED = 45_000, IDLE = 60_000;

// ---------- bringing the reader ----------
let reader = null, knows = "", rest = 0;  // `knows`: the languages it reads with now

// the parts that aren't here yet; `onPart` gets how much of them has arrived, 0 to 1
async function fetchParts(languages, onPart) {
  const cache = await caches.open(KEPT).catch(() => null);
  if (!cache) return;  // a private window keeps nothing: the reader fetches what it needs
  const parts = partsFor(languages), names = Object.keys(parts), whole = names.reduce((sum, n) => sum + parts[n], 0);
  const here = await Promise.all(names.map((n) => cache.match(at(n))));
  const missing = names.filter((_, i) => !here[i]);
  if (!missing.length) return;
  let got = names.filter((n) => !missing.includes(n)).reduce((sum, n) => sum + parts[n], 0);
  onPart(got / whole);
  await Promise.all(missing.map(async (name) => {
    const stop = new AbortController();
    let timer = setTimeout(() => stop.abort(), STALLED);
    try {
      const response = await fetch(at(name), { signal: stop.signal });
      if (!response.ok) throw new Error(`${name} ${response.status}`);
      const chunks = [], stream = response.body.getReader();
      for (;;) {
        const { done, value } = await stream.read();
        if (done) break;
        clearTimeout(timer);
        timer = setTimeout(() => stop.abort(), STALLED);
        chunks.push(value);
        got += value.length;
        onPart(Math.min(1, got / whole));
      }
      await cache.put(at(name), new Response(new Blob(chunks), { headers: { "Content-Type": response.headers.get("Content-Type") || "application/octet-stream" } }));
    } finally { clearTimeout(timer); }
  }));
}

async function openReader(languages, onPart) {
  clearTimeout(rest);
  if (reader && knows === languages.join()) return reader;
  await fetchParts(languages, onPart);
  if (reader) {
    await reader.reinitialize(languages, 1);
    knows = languages.join();
    return reader;
  }
  const { default: tesseract } = await import("./ocr/tesseract.esm.min.js");
  // every part from this site, so nothing is ever asked from anywhere else
  reader = await tesseract.createWorker(languages, 1, {
    workerPath: at("worker.min.js"), corePath: at("tesseract-core-simd-lstm.wasm.js"), langPath: new URL("./ocr", import.meta.url).href,
    workerBlobURL: false, cacheMethod: "none", gzip: true, errorHandler() {},
  });
  knows = languages.join();
  return reader;
}
// it takes a lot of memory, so it goes when no other photo follows
function closeReader() { clearTimeout(rest); reader?.terminate(); reader = null; }

// ---------- the photo ----------
async function picture(photo) {
  const url = URL.createObjectURL(photo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}

/** The page as dark letters on even white: a shadow across it, or a lamp, would hide words. */
function evenLight({ data }, w, h) {
  const grey = new Uint8ClampedArray(w * h);
  let sum = 0;
  for (let i = 0, p = 0; i < grey.length; i++, p += 4) sum += grey[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  if (sum / grey.length < 105) for (let i = 0; i < grey.length; i++) grey[i] = 255 - grey[i];  // light letters on a dark screen
  // how bright the paper is, tile by tile: brighter than nine tenths of what's there
  const tile = 48, cols = Math.ceil(w / tile), rows = Math.ceil(h / tile), paper = new Float32Array(cols * rows);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const counts = new Uint16Array(256);
    let n = 0;
    for (let y = r * tile; y < Math.min(h, (r + 1) * tile); y += 2) for (let x = c * tile; x < Math.min(w, (c + 1) * tile); x += 2) { counts[grey[y * w + x]]++; n++; }
    let level = 255;
    for (let left = n * 0.1; level > 0 && (left -= counts[level]) > 0;) level--;
    paper[r * cols + c] = Math.max(level, 40);
  }
  for (let y = 0, i = 0; y < h; y++) {
    const fy = Math.min(rows - 1, Math.max(0, y / tile - 0.5)), r = Math.floor(fy), dy = fy - r, below = Math.min(rows - 1, r + 1);
    for (let x = 0; x < w; x++, i++) {
      const fx = Math.min(cols - 1, Math.max(0, x / tile - 0.5)), c = Math.floor(fx), dx = fx - c, next = Math.min(cols - 1, c + 1);
      const light = (paper[r * cols + c] * (1 - dx) + paper[r * cols + next] * dx) * (1 - dy) + (paper[below * cols + c] * (1 - dx) + paper[below * cols + next] * dx) * dy;
      data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = grey[i] * 250 / light;
      data[i * 4 + 3] = 255;
    }
  }
}

async function pageOf(photo) {
  const img = await picture(photo);
  const scale = Math.min(2, LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "#fff";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  const pixels = g.getImageData(0, 0, canvas.width, canvas.height);
  evenLight(pixels, canvas.width, canvas.height);
  g.putImageData(pixels, 0, 0);
  return canvas;
}

// ---------- its lines ----------
const LETTER = /[\p{L}\p{N}]/u;
const surely = (words) => {
  const size = words.reduce((n, w) => n + w.text.length, 0);
  return size ? words.reduce((n, w) => n + w.confidence * w.text.length, 0) / size : 0;
};
/** The rows that were really read: `{words, middle, tall, score, size}`. */
function rowsFrom(blocks) {
  const rows = [];
  for (const block of blocks || []) for (const paragraph of block.paragraphs) for (const { words: all, bbox } of paragraph.lines) {
    // a doubtful word still belongs in its sentence; doubtful specks don't
    const words = all.filter((w) => w.text.trim() && (w.confidence >= 30 || /\p{L}{3}/u.test(w.text)));
    const letters = words.filter((w) => LETTER.test(w.text));
    const size = letters.reduce((n, w) => n + w.text.length, 0), score = surely(letters);
    if (!size || score < 45 || (size < 3 && score < 80)) continue;  // a stain, or the edge of the desk
    rows.push({ words, middle: (bbox.y0 + bbox.y1) / 2, tall: bbox.y1 - bbox.y0, score, size });
  }
  return rows;
}
const sureOf = (rows) => { const size = rows.reduce((n, r) => n + r.size, 0); return size ? rows.reduce((n, r) => n + r.score * r.size, 0) / size : 0; };

/** A page of notes, line by line. */
export function linesFrom(blocks) {
  const rows = rowsFrom(blocks), lines = rows.map((r) => r.words.map((w) => w.text).join(" "));
  // a round bullet looks like a letter to it
  const dots = lines.filter((l) => /^e \p{L}/u.test(l)).length;
  return { lines: lines.map((l) => l.replace(dots > 1 ? /^(?:[•·*°»«¢©®+]|e) (?=\p{L})/u : /^[•·*°»«¢©®] (?=\p{L})/u, "• ")), sure: sureOf(rows) };
}

// ---------- a word list ----------
/** A row's cells: a new one starts after a wide gap, or a dash between two words. */
function cellsOf({ words, tall }) {
  const cells = [[]];
  let end = null;
  for (const w of words) {
    const dash = /^[-–—=:]+$/.test(w.text);
    if (dash || (end !== null && w.bbox.x0 - end > tall * 0.9)) cells.push([]);
    if (!dash) cells.at(-1).push(w);
    end = w.bbox.x1;
  }
  const found = cells.filter((c) => c.length).map((c) => ({ text: c.map((w) => w.text).join(" ").replace(/^[{}|\\~_]+|[{}|\\~_]+$/g, ""), score: surely(c), size: c.reduce((n, w) => n + w.text.length, 0) }));
  // the edge of the paper, or the row's number, isn't one of the words
  const stray = ({ text }) => !LETTER.test(text) || (found.length > 2 && /^(?:.|\d{1,3})[.)]?$/u.test(text));
  while (found.length > 1 && stray(found[0])) found.shift();
  while (found.length > 1 && stray(found.at(-1))) found.pop();
  return found;
}
/** The list was read twice: in the language being learnt, and in Hungarian, which reads English too. Each is good at its own column. */
export function wordsFrom(learnt, meant) {
  const readings = [learnt, meant].map((blocks) => rowsFrom(blocks).map((r) => ({ ...r, cells: cellsOf(r) })));
  const rows = readings[0].map((a) => {
    const b = readings[1].find((r) => Math.abs(r.middle - a.middle) < Math.max(r.tall, a.tall) / 2);
    return b?.cells.length === a.cells.length ? [a, b] : [b && b.score > a.score ? b : a];
  });
  // words on the left and meanings on the right, or the other way round: whichever was read more surely
  let left = 0;
  for (const [a, b] of rows) if (b && a.cells.length > 1) for (const [i, cell] of a.cells.entries()) {
    const more = (cell.score - b.cells[i].score) * cell.size;
    left += i ? -more : more;
  }
  const lines = rows.map(([a, b]) => a.cells.map((cell, i) => (b && (left >= 0) === (i > 0) ? b.cells[i] : cell).text).join("\t"));
  return { lines, sure: sureOf(rows.map(([a]) => a)) };
}

// ---------- handwriting ----------
/** The lines of a picture of handwriting, black on white, and where they are on it: [{ text, x, y, w, h }]. */
export function readWriting(canvas, { onPart = () => {} } = {}) {
  const job = queue.then(async () => {
    try {
      const worker = await openReader(["hun", "eng"], onPart);
      onPart(1);
      await worker.setParameters({ tessedit_pageseg_mode: "6" });
      const { blocks } = (await worker.recognize(canvas, {}, { text: false, blocks: true })).data;
      return (blocks || []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).map(({ words, bbox }) => {
        // handwriting is never read surely: only what's hardly a letter goes
        const kept = words.filter((w) => LETTER.test(w.text) && (w.confidence >= 20 || /\p{L}{3}/u.test(w.text)));
        return { text: kept.map((w) => w.text).join(" "), x: bbox.x0, y: bbox.y0, w: bbox.x1 - bbox.x0, h: bbox.y1 - bbox.y0 };
      }).filter((l) => l.text);
    } catch (e) { closeReader(); throw e; } finally { rest = setTimeout(closeReader, IDLE); }
  });
  queue = job.catch(() => {});
  return job;
}

// ---------- reading ----------
let queue = Promise.resolve();
/** The text of a photo: `{lines, sure}`, `sure` from 0 to 100. `language` is the one being learnt, for a word list: its rows come as
 *  "el perro⇥the dog". `onPart` hears how much of the reader has arrived, the first time. One photo at a time. */
export function readPhoto(photo, { language = "", onPart = () => {} } = {}) {
  const job = queue.then(async () => {
    const page = await pageOf(photo);
    const read = async (languages, layout) => {
      const worker = await openReader(languages, onPart);
      onPart(1);
      await worker.setParameters({ tessedit_pageseg_mode: layout });
      return (await worker.recognize(page, { rotateAuto: true }, { text: false, blocks: true })).data.blocks;
    };
    try {
      const learnt = LEARNT[language];
      if (!learnt) return linesFrom(await read(["hun", "eng"], "3"));
      return wordsFrom(await read([learnt], "6"), await read(["hun"], "6"));
    } catch (e) { closeReader(); throw e; } finally {
      page.width = page.height = 0;
      rest = setTimeout(closeReader, IDLE);
    }
  });
  queue = job.catch(() => {});
  return job;
}
