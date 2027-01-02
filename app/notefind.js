// Find in this note: what's typed, on sticky notes, on the pages of a file and
// written by hand. Like NoteFinder in the app. Plus what circled writing says.
import { esc, haptic, isPad, openPage } from "./ui.js";
import * as I from "./ink.js";
import { wordsOf } from "./pictures.js";
import { readWriting } from "./ocr.js";
import { openTranslation, TRANSLATE } from "./translate.js";

export const FIND = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.6"/><path d="m15.4 15.4 5.1 5.1"/></svg>';
const LINES = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 10h11M4 14h16M4 18h9"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.6"/><path d="M3.5 8.5h17M7 12h10M7 15.5h6"/></svg>';
const FILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 3H7.3A2.3 2.3 0 0 0 5 5.3v13.4A2.3 2.3 0 0 0 7.3 21h9.4a2.3 2.3 0 0 0 2.3-2.3V8.5zM13.5 3v5.5H19M8.5 13h7M8.5 16.5h7"/></svg>';
const NIB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 7.4 20.5M12 3.2l4.6 17.3M9 14.6c1.9 1.3 4.1 1.3 6 0"/><path class="f" d="M12 2.6 10.6 8h2.8z"/></svg>';
const COPY = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="12" height="12" rx="2.6"/><path d="M15.5 5.6v-.1a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h.1"/></svg>';
const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
const INSERT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5h17M3.5 19h17M11 12h9.5M3.5 8.8 7 12l-3.5 3.2"/></svg>';

/** Big and small letters, and marks over them, don't matter: "fuggveny" finds "Függvény". [from, to], or null. */
export function match(word, line, start = 0) {
  let plain = "";
  const at = [];
  for (let i = start; i < line.length;) {
    const sign = String.fromCodePoint(line.codePointAt(i));
    for (const c of sign.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()) { plain += c; for (let k = 0; k < c.length; k++) at.push(i); }
    i += sign.length;
  }
  at.push(line.length);
  const wanted = word.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase(), n = wanted ? plain.indexOf(wanted) : -1;
  return n < 0 ? null : [at[n], at[n + wanted.length]];
}
/** Every line with the word in it: { kind, line, name, icon, area, range }. `words` has the text of each page of a file, by its picture. */
export function find(query, body, ink, handwriting = [], words = new Map()) {
  const word = query.trim(), found = [];
  if (!word) return found;
  let start = 0;
  for (const line of body.split("\n")) {
    const range = match(word, line);
    if (range) found.push({ kind: "typed", name: "In your text", icon: LINES, line: line.trim(), range: range.map((n) => n + start) });
    start += line.length + 1;
  }
  for (const line of handwriting) if (match(word, line.text)) found.push({ kind: "handwriting", name: "Your handwriting", icon: NIB, line: line.text, area: line });
  for (const i of ink?.items || []) if (i.kind === "sticky" && match(word, i.text)) found.push({ kind: "sticky", name: "Sticky note", icon: NOTE, line: i.text.trim(), area: i });
  for (const i of I.filePages(ink?.items).sort((a, b) => a.y - b.y)) {
    for (const line of (words.get(i.picture) || "").split("\n")) if (match(word, line)) found.push({ kind: "file", name: `Page ${I.sheetAt(ink.paper, i.y + i.h / 2) + 1}`, icon: FILE, line: line.trim(), area: i });
  }
  return found;
}
/** The part of a long line that has the word in it. */
export function excerpt(line, word, most = 110) {
  const range = line.length > most && match(word, line);
  if (!range) return line;
  const from = Math.max(0, Math.min(range[0] - Math.floor(most / 3), line.length - most));
  return `${from > 0 ? "…" : ""}${line.slice(from, from + most)}${from + most < line.length ? "…" : ""}`;
}
function marked(line, word) {
  let html = "", from = 0;
  for (let range; (range = match(word, line, from)) && range[1] > range[0];) { html += `${esc(line.slice(from, range[0]))}<mark>${esc(line.slice(...range))}</mark>`; from = range[1]; }
  return html + esc(line.slice(from));
}

// ---------- reading handwriting ----------
const read = new WeakMap();    // once for the same strokes
/** The lines of handwriting and where they are on the page. `onPart`: how much of the reader has arrived, the first time. */
export async function linesOf(strokes, onPart) {
  if (read.has(strokes)) return read.get(strokes);
  const written = strokes.filter((s) => s.k !== "highlighter").map((s) => ({ s, box: I.shapeOf(s) })).sort((a, b) => a.box.y0 - b.box.y0);
  // parts that stand apart are read apart; a full page isn't one big picture
  const parts = [];
  for (const { s, box } of written) {
    const last = parts.at(-1);
    if (last && box.y0 - last.y1 < 70 && box.y1 - last.y0 < 1100) { last.strokes.push(s); last.x0 = Math.min(last.x0, box.x0); last.x1 = Math.max(last.x1, box.x1); last.y1 = Math.max(last.y1, box.y1); }
    else parts.push({ strokes: [s], x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y1 });
  }
  const lines = [];
  for (const part of parts) {
    const area = { x: part.x0 - 24, y: part.y0 - 24, w: part.x1 - part.x0 + 48, h: part.y1 - part.y0 + 48 }, scale = Math.min(2, 2400 / Math.max(area.w, area.h));
    for (const line of await readWriting(I.wordsPicture(part.strokes, area, scale), { onPart })) {
      lines.push({ text: line.text, x: area.x + line.x / scale, y: area.y + line.y / scale, w: line.w / scale, h: line.h / scale });
    }
  }
  read.set(strokes, lines);
  return lines;
}
const arriving = (el, rest) => (part) => { el.textContent = part < 1 ? `Getting ready… ${Math.round(part * 100)}%` : rest; };

// ---------- the sheets ----------
/** `onOpen` gets what was tapped, once the sheet is on its way out. */
export function openFinder({ body, ink, onOpen }) {
  let query = "", handwriting = [], words = new Map(), found = [], reading = !!ink?.strokes.length, failed = false;
  const page = openPage({
    title: "Find in this note", className: "rounded nf-page", back: null, sheet: true, a11y: false,
    action: { label: "Done", run: (p) => p.close() },
    render(host) {
      host.innerHTML = `<div class="ap-wrap nf"><label class="nf-field">${FIND}<input type="search" placeholder="A word or a few letters" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Find in this note"></label>
        <p class="nf-wait" role="status" ${reading ? "" : "hidden"}><i class="cs-spin" aria-hidden="true"></i><span>Reading your handwriting…</span></p><div class="nf-out" aria-live="polite"></div></div>`;
    },
  });
  const field = page.body.querySelector("input"), out = page.body.querySelector(".nf-out"), wait = page.body.querySelector(".nf-wait");
  const alive = () => page.page.isConnected;
  // writing by hand is opened on iPad; an iPhone shows it here
  const canOpen = (f) => !f.area || isPad();
  function draw() {
    const word = query.trim();
    found = find(word, body, ink, handwriting, words);
    const hint = (text) => `<p class="nf-hint">${esc(text)}</p>`;
    out.innerHTML = !word ? hint("Your text, sticky notes, file pages and handwriting, all at once.")
      : !found.length ? (reading ? "" : hint(`“${word}” isn’t in this note.`))
      : `<p class="nf-count">${found.length === 1 ? "1 place" : `${found.length} places`}</p>${found.slice(0, 60).map((f, n) => `<${canOpen(f) ? 'button type="button"' : "div"} class="nf-row" data-find="${n}" aria-label="${esc(`${f.name}: ${f.line}`)}"><small>${f.icon}<span>${f.name}</span></small>${f.kind === "handwriting" ? `<i class="nf-crop" style="background:${I.pageColor(ink.paper)}"></i>` : `<span>${marked(excerpt(f.line, word), word)}</span>`}</${canOpen(f) ? "button" : "div"}>`).join("")}`;
    // the line as it was written, on its own paper
    out.querySelectorAll(".nf-crop").forEach(async (spot) => {
      const { area } = found[spot.parentElement.dataset.find];
      area.image ||= I.pieceOfPage(ink, { x: area.x - 10, y: area.y - 8, w: area.w + 20, h: area.h + 16 });
      const src = await area.image;
      if (spot.isConnected) spot.innerHTML = `<img src="${src}" alt="">`;
    });
    if (word && failed) out.insertAdjacentHTML("beforeend", hint("Your handwriting couldn’t be read this time."));
  }
  field.addEventListener("input", (e) => { e.stopPropagation(); query = field.value; draw(); });
  field.addEventListener("keydown", (e) => { if (e.key === "Enter") field.blur(); });
  out.addEventListener("click", (e) => {
    const row = e.target.closest("button[data-find]");
    if (!row) return;
    haptic();
    const it = found[row.dataset.find];
    page.close();
    onOpen(it);
  });
  draw();
  setTimeout(() => alive() && field.focus(), 380);
  Promise.all(I.filePages(ink?.items).map(async (i) => words.set(i.picture, await wordsOf(i.picture)))).then(() => alive() && draw());
  if (reading) {
    linesOf(ink.strokes, arriving(wait.querySelector("span"), "Reading your handwriting…")).then((lines) => { handwriting = lines; }, () => { failed = true; })
      .then(() => { reading = false; wait.hidden = true; if (alive()) draw(); });
  }
  return page;
}

/** What the circled writing says. It can be put right before it's used. */
export function openInkText({ strokes, onAdd }) {
  const boxes = strokes.map(I.shapeOf), x = Math.min(...boxes.map((b) => b.x0)) - 12, y = Math.min(...boxes.map((b) => b.y0)) - 12;
  const area = { x, y, w: Math.max(...boxes.map((b) => b.x1)) + 12 - x, h: Math.max(...boxes.map((b) => b.y1)) + 12 - y };
  const page = openPage({
    title: "What it says", className: "rounded it-page", back: null, sheet: true, detents: true, a11y: false,
    action: { label: "Done", run: (p) => p.close() },
    render(body) {
      body.innerHTML = `<div class="ap-wrap it"><div class="it-pic" role="img" aria-label="The writing you circled"></div>
        <div class="it-box"><textarea rows="3" aria-label="What it says" placeholder="No words found. You can type them here." disabled></textarea><p class="nf-wait" role="status"><i class="cs-spin" aria-hidden="true"></i><span></span></p></div>
        <div class="it-two"><button type="button" data-it="copy">${COPY}<span>Copy</span></button><button type="button" data-it="translate">${TRANSLATE}<span>Translate</span></button></div>
        <button class="btn primary wide" type="button" data-it="add">${INSERT}<span>Add to the note</span></button></div>`;
      body.querySelector(".it-pic").append(I.wordsPicture(strokes, area, 2));
    },
  });
  const field = page.body.querySelector("textarea"), wait = page.body.querySelector(".nf-wait"), copy = page.body.querySelector('[data-it="copy"]');
  const words = () => field.value.trim();
  const ready = () => { page.body.querySelectorAll("[data-it]").forEach((b) => (b.disabled = !words())); copy.innerHTML = `${COPY}<span>Copy</span>`; };
  ready();
  field.addEventListener("input", (e) => { e.stopPropagation(); ready(); });
  page.body.addEventListener("click", async (e) => {
    const act = e.target.closest("[data-it]")?.dataset.it;
    if (!act) return;
    haptic();
    if (act === "copy") { try { await navigator.clipboard.writeText(words()); copy.innerHTML = `${TICK}<span>Copied</span>`; } catch { /* not allowed */ } }
    if (act === "translate") openTranslation(words());
    if (act === "add") { page.close(); onAdd(words()); }
  });
  linesOf([...strokes], arriving(wait.querySelector("span"), "")).then((lines) => { field.value = lines.map((l) => l.text).join("\n"); }, () => {})
    .then(() => { wait.remove(); field.disabled = false; field.dispatchEvent(new Event("input", { bubbles: true })); });
  return page;
}

/** A line of its own, after the one the cursor is in, or in its place when that's empty. */
export function adding(line, text, cursor) {
  const at = Math.min(Math.max(0, cursor), text.length), start = at ? text.lastIndexOf("\n", at - 1) + 1 : 0, next = text.indexOf("\n", at), end = next < 0 ? text.length : next;
  const isEmpty = !text.slice(start, end).trim(), before = text.slice(0, isEmpty ? start : end) + (isEmpty ? "" : "\n") + line;
  return { text: before + text.slice(end), cursor: before.length };
}
/** The word the cursor is in or right after. */
export function wordAt(text, cursor) {
  const isPart = (sign) => /[\p{L}\p{N}'’-]/u.test(sign || "");
  let from = cursor, to = cursor;
  while (from > 0 && isPart(text[from - 1])) from--;
  while (to < text.length && isPart(text[to])) to++;
  return text.slice(from, to).replace(/^['’-]+|['’-]+$/g, "");
}
