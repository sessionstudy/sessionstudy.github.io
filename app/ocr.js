// Reads the words in a photo of a page, on this device, like Vision does in
// the app. A browser has no reader of its own, so Session brings one along:
// Tesseract (Apache 2.0), in ./ocr, with Hungarian and English. It's about
// 10 MB, so it only comes with the first photo, and then it stays.

const PARTS = { "tesseract.esm.min.js": 63220, "worker.min.js": 111307, "tesseract-core-simd-lstm.wasm.js": 3899472, "hun.traineddata.gz": 2854466, "eng.traineddata.gz": 2952873 };
const WHOLE = Object.values(PARTS).reduce((a, b) => a + b);
const KEPT = "session-ocr-1";  // sw.js keeps it under the same name
const at = (name) => new URL(`./ocr/${name}`, import.meta.url).href;
const LONG_SIDE = 2400, STALLED = 45_000, IDLE = 60_000;

// ---------- bringing the reader ----------
let reader = null, rest = 0, onStage = null;

// the parts that aren't here yet; `onPart` gets how much of them has arrived, 0 to 1
async function fetchParts(onPart) {
  const cache = await caches.open(KEPT).catch(() => null);
  if (!cache) return;  // a private window keeps nothing: the reader fetches what it needs
  const names = Object.keys(PARTS);
  const here = await Promise.all(names.map((n) => cache.match(at(n))));
  const missing = names.filter((_, i) => !here[i]);
  if (!missing.length) return;
  let got = names.filter((n) => !missing.includes(n)).reduce((sum, n) => sum + PARTS[n], 0);
  onPart(got / WHOLE);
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
        onPart(Math.min(1, got / WHOLE));
      }
      await cache.put(at(name), new Response(new Blob(chunks), { headers: { "Content-Type": response.headers.get("Content-Type") || "application/octet-stream" } }));
    } finally { clearTimeout(timer); }
  }));
}

async function openReader(onPart) {
  clearTimeout(rest);
  if (reader) return reader;
  await fetchParts(onPart);
  const { default: tesseract } = await import("./ocr/tesseract.esm.min.js");
  // every part from this site, so nothing is ever asked from anywhere else
  reader = await tesseract.createWorker(["hun", "eng"], 1, {
    workerPath: at("worker.min.js"), corePath: at("tesseract-core-simd-lstm.wasm.js"), langPath: new URL("./ocr", import.meta.url).href,
    workerBlobURL: false, cacheMethod: "none", gzip: true, logger: (m) => onStage?.(m), errorHandler() {},
  });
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
// the edge of the paper, or a row's number, isn't one of the words
function withoutEdges(cells) {
  const stray = (cell, rest) => !LETTER.test(cell) || (/^.[.)]?$|^\d{1,3}[.)]?$/u.test(cell) && (rest.length > 1 || / [–—=:-] /.test(rest[0] || "")));
  while (cells.length > 1 && stray(cells[0], cells.slice(1))) cells.shift();
  while (cells.length > 1 && stray(cells.at(-1), cells.slice(0, -1))) cells.pop();
  return cells;
}
/** The lines that were really read; `columns` keeps a tab where there's a wide gap, for word lists. */
export function linesFrom(blocks, columns = false) {
  const lines = [];
  let sure = 0, weight = 0;
  for (const block of blocks || []) for (const paragraph of block.paragraphs) for (const line of paragraph.lines) {
    // a doubtful word still belongs in its sentence; doubtful specks don't
    const words = line.words.filter((w) => w.text.trim() && (w.confidence >= 30 || /\p{L}{3}/u.test(w.text)));
    const letters = words.filter((w) => LETTER.test(w.text));
    if (!letters.length) continue;
    const size = letters.reduce((n, w) => n + w.text.length, 0);
    const score = letters.reduce((n, w) => n + w.confidence * w.text.length, 0) / size;
    if (score < 45 || (size < 3 && score < 80)) continue;  // a stain, or the edge of the desk
    sure += score * size;
    weight += size;
    const tall = line.bbox.y1 - line.bbox.y0;
    let text = "", end = null;
    for (const w of words) {
      if (end !== null) text += columns && w.bbox.x0 - end > tall * 0.9 ? "\t" : " ";
      text += w.text;
      end = w.bbox.x1;
    }
    lines.push(columns ? withoutEdges(text.split("\t")).join("\t") : text);
  }
  // a round bullet looks like a letter to it
  const dots = lines.filter((l) => /^e \p{L}/u.test(l)).length;
  return {
    lines: lines.map((l) => l.replace(dots > 1 ? /^(?:[•·*°»«¢©®+]|e) (?=\p{L})/u : /^[•·*°»«¢©®] (?=\p{L})/u, "• ")),
    sure: weight ? sure / weight : 0,
  };
}

let queue = Promise.resolve();
/** The text of a photo: `{lines, sure}`, `sure` from 0 to 100. `onPart` hears how much of the reader has arrived, the first time. One photo at a time. */
export function readPhoto(photo, { columns = false, onPart = () => {} } = {}) {
  const job = queue.then(async () => {
    const page = await pageOf(photo);
    try {
      const worker = await openReader(onPart);
      onPart(1);
      await worker.setParameters({ tessedit_pageseg_mode: columns ? "6" : "3" });
      const { data } = await worker.recognize(page, { rotateAuto: true }, { text: false, blocks: true });
      rest = setTimeout(closeReader, IDLE);
      return linesFrom(data.blocks, columns);
    } catch (e) { closeReader(); throw e; } finally { page.width = page.height = 0; }
  });
  queue = job.catch(() => {});
  return job;
}
