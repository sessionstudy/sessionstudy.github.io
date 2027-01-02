// Handwriting: the paper, the pencil case and how a stroke is drawn, like
// NotePaper.swift in the app (there PencilKit draws the ink). A page is kept as
// strokes, not as a picture, so it stays sharp and every stroke can be erased,
// moved or undone.
import * as D from "./data.js";
import { dropPictures, forgetPage, loadPictures, pictureOf, smallOf } from "./pictures.js";

// ---------- the paper ----------
export const SHADES = ["black", "white", "cream"];
export const RULINGS = ["lined", "grid", "dotted", "blank", "vocabulary", "cornell", "music"];
export const SIZES = [0.6, 1.6], STRENGTHS = [0.4, 2];
// size and strength: how far apart the lines are and how strong they show, 1 is as they come;
// width: the page's width when its columns were printed, so they stay by the writing;
// sheets: one page under another instead of a page that goes on and on
export const defaultPaper = () => ({ shade: "black", ruling: "lined", size: 1, strength: 1, sheets: false });
export const isDark = (paper) => paper.shade === "black";
const PAPERS = {
  black: { page: "#0b0a13", gap: "#29243d", ink: "255, 255, 255", line: 0.14, dots: 0.3 },
  white: { page: "#ffffff", gap: "#dedee8", ink: "107, 143, 199", line: 0.36, dots: 0.62 },
  cream: { page: "#fcf4dd", gap: "#d9ccad", ink: "140, 117, 82", line: 0.3, dots: 0.58 },
};
const SPACING = { lined: 44, vocabulary: 44, cornell: 44, blank: 44, grid: 28, dotted: 28, music: 12 };
export const pageColor = (paper) => PAPERS[paper.shade].page;
export const paperSpacing = (paper) => Math.round(SPACING[paper.ruling] * (paper.size ?? 1));
/** Words and their meaning, or cues and notes, next to each other. */
export const hasColumns = (paper) => paper.ruling === "vocabulary" || paper.ruling === "cornell";
const MARGIN = 52, DOT = 2.4;
const markColor = (paper, kind) => {
  if (kind === "gap") return PAPERS[paper.shade].gap;
  const { ink, line, dots } = PAPERS[paper.shade];
  const [color, alpha] = kind === "margin" ? ["255, 55, 95", 0.35] : [ink, kind === "dots" ? dots : line];
  return `rgba(${color}, ${Math.min(1, alpha * (paper.strength ?? 1))})`;
};

// ---------- one page under another ----------
/** Between two pages. */
export const GAP = 20;
/** A page is as tall as a sheet of A4 is for its width. */
export const sheetHeight = (paper) => Math.round((paper.width || 820) * 1.414);
/** From the top of a page to the top of the next one. */
export const pitch = (paper) => sheetHeight(paper) + GAP;
/** Which page this is on, from 0. */
export const sheetAt = (paper, y) => Math.max(0, Math.floor(y / pitch(paper)));
export const sheetArea = (paper, n) => ({ x: 0, y: n * pitch(paper), w: paper.width || 820, h: sheetHeight(paper) });

/** What's printed inside `area`: [kind, x, y, w, h]. `hair` is how thick a line is; a small sample leaves out the margin. */
export function marks(paper, area, look = {}) {
  if (!paper.sheets || look.sample) return printed(paper, area, look);
  // every page starts its lines at its own top; the gaps cover what sticks out of it
  const all = [], gaps = [], high = sheetHeight(paper), bottom = area.y + area.h;
  for (let n = sheetAt(paper, area.y); n <= sheetAt(paper, bottom); n++) {
    const top = n * pitch(paper);
    const part = (from, h) => { const y = Math.max(area.y, from), end = Math.min(bottom, from + h); return end > y ? { x: area.x, y, w: area.w, h: end - y } : null; };
    const page = part(top, high), gap = part(top + high, GAP);
    if (page) all.push(...printed(paper, { ...page, y: page.y - top }, look).map(([kind, x, y, w, h]) => [kind, x, y + top, w, h]));
    if (gap) gaps.push(["gap", gap.x, gap.y, gap.w, gap.h]);
  }
  return [...all, ...gaps];
}
function printed(paper, area, { hair = 1, sample = false } = {}) {
  if (paper.ruling === "blank") return [];
  const step = paperSpacing(paper), right = area.x + area.w, bottom = area.y + area.h;
  const places = (from, to, by) => { const out = []; for (let k = Math.ceil(from / by); k <= Math.floor(to / by); k++) out.push(k * by); return out; };
  const across = (y, kind = "line", thick = 1) => [kind, area.x, y - hair * thick, area.w, hair * thick];
  const down = (x, kind = "line", from = area.y, to = bottom) => { const top = Math.max(area.y, from); return [kind, x, top, hair, Math.max(0, Math.min(bottom, to) - top)]; };
  const rows = () => places(area.y, bottom + hair, step).map((y) => across(y));
  const wide = paper.width ?? right;
  if (paper.ruling === "lined") return [...rows(), ...(sample ? [] : [down(MARGIN, "margin")])];
  if (paper.ruling === "grid") return [...rows(), ...places(area.x, right + hair, step).map((x) => down(x - hair))];
  if (paper.ruling === "dotted") { const dot = DOT * hair; return places(area.y, bottom + dot + 1, step).map((y) => ["dots", area.x, y - dot - hair, area.w, dot]); }
  if (paper.ruling === "vocabulary") return [...rows(), down(Math.round(wide / 2), "margin")];
  // five lines, then room for the notes above and below
  if (paper.ruling === "music") return places(area.y - step * 7, bottom, step * 10).flatMap((top) => [3, 4, 5, 6, 7].map((k) => across(top + step * k))).filter(([, , y, , h]) => y + h > area.y && y < bottom);
  // cornell, sheet after sheet: a title, cues beside the notes, and a summary
  const one = paper.sheets && !sample;
  const sheet = one ? Math.floor(sheetHeight(paper) / step) * step : Math.max(12, Math.round((wide * 1.3) / step)) * step, out = rows();
  for (let n = one ? 0 : Math.floor(area.y / sheet); n <= (one ? 0 : Math.floor(bottom / sheet)); n++) {
    const top = n * sheet, title = top + step * 2, summary = top + sheet - step * 5;
    out.push(across(title, "margin"), across(summary, "margin"), ...(one ? [] : [across(top + sheet, "margin", 2)]), down(Math.round(wide * 0.28), "margin", title, summary));
  }
  return out.filter(([, , y, , h]) => y + h > area.y && y < bottom && h > 0);
}

/** The paper inside `area` (page points). */
export function drawPaperOn(g, paper, area, look) {
  g.fillStyle = pageColor(paper);
  g.fillRect(area.x, area.y, area.w, area.h);
  const all = marks(paper, area, look), hair = look?.hair ?? 1, step = paperSpacing(paper);
  for (const kind of ["line", "dots", "margin", "gap"]) {
    g.fillStyle = markColor(paper, kind);
    if (kind === "dots") g.beginPath();
    for (const [what, x, y, w, h] of all) {
      if (what !== kind) continue;
      if (kind !== "dots") { g.fillRect(x, y, w, h); continue; }
      for (let at = Math.ceil(area.x / step) * step; at < area.x + area.w + h + 1; at += step) { const cx = at - h / 2 - hair, r = h / 2; g.moveTo(cx + r, y + r); g.arc(cx, y + r, r, 0, Math.PI * 2); }
    }
    if (kind === "dots") g.fill();
  }
}

/** A small piece of this paper to choose it by. */
export function samplePaper(g, paper, w, h) {
  const scale = paper.ruling === "music" ? 0.42 : 13 / SPACING[paper.ruling];
  g.save();
  g.scale(scale, scale);
  drawPaperOn(g, { ...paper, size: 1, width: w / scale }, { x: 0, y: 0, w: w / scale, h: h / scale }, { hair: 0.8 / scale, sample: true });
  g.restore();
}

// ---------- the pencil case ----------
// Twelve colours, as they are on light paper and their pair on black paper
// (the pairs PencilKit makes in the app).
export const COLORS = [
  ["Black", "#000000", "#ffffff"], ["Gray", "#8a8a93", "#6c6c75"], ["Brown", "#8b5a2b", "#d4a374"], ["Red", "#e0312b", "#d4251f"],
  ["Orange", "#f5821f", "#e06d0a"], ["Yellow", "#f9cc0b", "#f4c706"], ["Lime", "#7dc93c", "#77c336"], ["Green", "#1e9b52", "#64e198"],
  ["Sky blue", "#2fb4e9", "#169bd0"], ["Blue", "#1d5fd1", "#2e70e2"], ["Purple", "#7b3fc4", "#773bc0"], ["Pink", "#eb4c9c", "#b31464"],
];
// a colour of one's own is kept as its red, green and blue, after all the others
const OWN = 1 << 24;
const hex = (rgb) => `#${rgb.toString(16).padStart(6, "0")}`;
/** The same colour with its lightness mirrored: how PencilKit makes a pair. */
export function pairOf(rgb) {
  const [r, g, b] = [rgb >> 16, (rgb >> 8) & 255, rgb & 255], flip = 255 - Math.max(r, g, b) - Math.min(r, g, b);
  return ((r + flip) << 16) | ((g + flip) << 8) | (b + flip);
}
/** The number of a colour that looks like this on this paper. */
export const mixedColor = (color, paper) => { const rgb = parseInt(color.slice(1), 16); return OWN | (isDark(paper) ? pairOf(rgb) : rgb); };
export const colorName = (index) => (index >= OWN ? "Your colour" : (COLORS[index] || COLORS[0])[0]);
export const shownColor = (index, paper) => {
  if (index >= OWN) return hex(isDark(paper) ? pairOf(index - OWN) : index - OWN);
  return (COLORS[index] || COLORS[0])[isDark(paper) ? 2 : 1];
};

export const TOOLS = ["pen", "pencil", "highlighter", "eraser", "lasso"];
export const WIDTHS = { pen: [1, 16], pencil: [2.5, 16], highlighter: [8, 48], eraser: [17, 80] };
// the special pens: what a pen or a pencil can be, besides itself ("" is the plain one)
export const TIPS = { pen: ["", "fineliner", "fountain", "watercolour"], pencil: ["", "crayon"] };
export const TIP_NAMES = { fineliner: "Fineliner", fountain: "Fountain", watercolour: "Watercolour", crayon: "Crayon" };
// a brush and a crayon are never as thin as a pen
const TIP_WIDTH = { fineliner: (w) => w, fountain: (w) => w * 1.5, watercolour: (w) => 8 + w * 2.5, crayon: (w) => 6 + w * 2 };
/** What the tool in hand draws with: { k, t, c, w, o }. */
export const lookOf = (tool, { color, width, opacity, tip }) => ({ k: tool, c: color, w: tip ? TIP_WIDTH[tip](width) : width, o: opacity, ...(tip ? { t: tip } : {}) });
export const writes = (tool) => tool === "pen" || tool === "pencil" || tool === "highlighter";
const freshKit = () => ({
  tool: "pen",
  pen: { color: 0, width: 3, opacity: 1 },
  pencil: { color: 9, width: 4, opacity: 1 },
  highlighter: { color: 5, width: 22, opacity: 0.4 },
  eraser: { width: 24, precise: true },
  own: [],          // colours that were mixed, the last one first
  favourites: [],   // pens the way they're liked best: { tool, color, width, opacity }
});
/** The tool in hand, just as it writes now. */
export const inHand = (kit) => ({ tool: kit.tool, ...kit[kit.tool] });
export const samePen = (a, b) => a.tool === b.tool && a.color === b.color && a.width === b.width && a.opacity === b.opacity && (a.tip || "") === (b.tip || "");
export const keepColor = (kit, color) => { kit.own = [color, ...kit.own.filter((c) => c !== color)].slice(0, 6); };
/** Eight fit in a row; the oldest makes room. */
export function toggleFavourite(kit) {
  const pen = inHand(kit), without = kit.favourites.filter((f) => !samePen(f, pen));
  kit.favourites = without.length < kit.favourites.length ? without : [...without, pen].slice(-8);
}
export function loadKit() {
  const kit = { ...freshKit(), ...D.store.get("session.inkKit", {}) };
  if (!writes(kit.tool)) kit.tool = "pen";   // writing starts with something that writes
  return kit;
}
export const saveKit = (kit) => D.store.set("session.inkKit", kit);
export const lastPaper = () => ({ ...defaultPaper(), ...D.store.get("session.notePaper", {}) });
export const savePaper = ({ width, ...paper }) => D.store.set("session.notePaper", paper);

// ---------- kept with the note ----------
// { paper, q, strokes: [{ k, t, c, w, o, a, p }], items, image }: p is the stroke's points,
// packed into a short text so a full page takes little of the browser's room.
// q is how finely a point is cut up; pages from before have none (4).
const CUTS = 16;
const keyOf = (id) => `session.ink.${id}`;
const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export function pack(points) {
  let out = "";
  const put = (value) => {
    let n = value < 0 ? -value * 2 - 1 : value * 2;
    do { out += DIGITS[(n & 31) | (n > 31 ? 32 : 0)]; n >>>= 5; } while (n);
  };
  let before = [0, 0, 0];
  for (const { x, y, f } of points) {
    const now = [Math.round(x * CUTS), Math.round(y * CUTS), Math.round(f * 16)];
    now.forEach((v, i) => put(v - before[i]));
    before = now;
  }
  return out;
}
export function unpack(text, cuts = 4) {
  const values = [];
  let n = 0, shift = 0;
  for (const char of text) {
    const digit = DIGITS.indexOf(char);
    n |= (digit & 31) << shift;
    if (digit & 32) shift += 5; else { values.push(n & 1 ? -((n + 1) >> 1) : n >> 1); n = 0; shift = 0; }
  }
  const points = [];
  let [x, y, f] = [0, 0, 0];
  for (let i = 0; i + 2 < values.length; i += 3) { x += values[i]; y += values[i + 1]; f += values[i + 2]; points.push({ x: x / cuts, y: y / cuts, f: f / 16 }); }
  return points;
}

/** The note's handwriting, or null. Pages from before the pencil case are a picture. */
export function loadInk(note) {
  if (!note) return null;
  const saved = D.store.get(keyOf(note.id), null);
  if (saved) return { paper: { ...defaultPaper(), ...saved.paper }, image: saved.image || null, items: saved.items || [], strokes: (saved.strokes || []).map(({ p, ...stroke }) => ({ ...stroke, points: unpack(p, saved.q) })) };
  return note.drawing ? { paper: defaultPaper(), image: { src: note.drawing }, items: [], strokes: [] } : null;
}
/** False when the browser has no room left for it. */
export function saveInk(id, ink) {
  try {
    if (!hasWriting(ink)) { localStorage.removeItem(keyOf(id)); return true; }
    const strokes = ink.strokes.map(({ k, t, c, w, o, a, points }) => ({ k, t, c, w, o, a, p: pack(points) }));
    localStorage.setItem(keyOf(id), JSON.stringify({ paper: ink.paper, q: CUTS, strokes, ...(ink.items?.length ? { items: ink.items } : {}), ...(ink.image ? { image: ink.image } : {}) }));
    return true;
  } catch { return false; }
}
export function removeInk(id) {
  const pictures = (D.store.get(keyOf(id), null)?.items || []).map((i) => i.picture).filter(Boolean);
  if (pictures.length) dropPictures(pictures);
  D.store.remove(keyOf(id));
}
export const hasWriting = (ink) => !!ink && (ink.strokes.length > 0 || !!ink.image || ink.items?.length > 0);
export const picturesOf = (ink) => (ink?.items || []).map((i) => i.picture).filter(Boolean);
/** What's typed on the sticky notes. */
export const typedOn = (ink) => (ink?.items || []).filter((i) => i.kind === "sticky").map((i) => i.text.trim()).filter(Boolean);
export const isHandwritten = (note) => !!(note?.ink || note?.drawing);

// ---------- what lies on the page ----------
// A picture or a sticky note, over the paper and under the ink:
// { id, kind, x, y, w, h, text, shade, picture }
export const STICKY = ["Yellow", "Pink", "Blue", "Green"];
// pale on light paper, deep on black paper, where the ink is white
const STICKY_COLORS = [["#ffe58a", "#80641a"], ["#ffc4da", "#83375c"], ["#bbddff", "#28578a"], ["#c9edbb", "#30694a"]];
export const stickyColor = (shade, paper) => STICKY_COLORS[shade]?.[isDark(paper) ? 1 : 0] || STICKY_COLORS[0][0];
export const stickyInk = (paper) => (isDark(paper) ? "#ffffff" : "#292438");

// words to rows that fit; a word wider than the note is cut
export function rowsOf(g, text, room) {
  const rows = [];
  for (const line of text.split("\n")) {
    let row = "";
    for (let word of line.split(" ")) {
      const next = row ? `${row} ${word}` : word;
      if (g.measureText(next).width <= room) { row = next; continue; }
      if (row) rows.push(row);
      while (g.measureText(word).width > room && word.length > 1) {
        let n = word.length - 1;
        while (n > 1 && g.measureText(word.slice(0, n)).width > room) n -= 1;
        rows.push(word.slice(0, n));
        word = word.slice(n);
      }
      row = word;
    }
    rows.push(row);
  }
  return rows;
}

export function drawItem(g, item, paper) {
  const { x, y, w, h, kind, text, shade, picture } = item;
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, kind === "sticky" ? w * 0.05 : kind === "page" ? 0 : Math.min(12, w * 0.03));
  if (kind !== "sticky") {
    const image = pictureOf(picture) || smallOf(picture);
    g.clip();
    if (image) g.drawImage(image, x, y, w, h);
    else if (kind === "page") { g.fillStyle = "#fff"; g.fill(); }
    else { g.fillStyle = PAPERS[paper.shade].gap; g.fill(); }
    g.restore();
    return;
  }
  const { a: zoom } = g.getTransform();
  g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = w * 0.05 * zoom; g.shadowOffsetY = w * 0.012 * zoom;
  g.fillStyle = stickyColor(shade, paper);
  g.fill();
  g.shadowColor = "transparent";
  // big letters while there are few; more words make them smaller
  if (text) {
    const room = { w: w * 0.82, h: h - w * 0.17 };
    g.fillStyle = stickyInk(paper);
    g.textBaseline = "top";
    let size = w * 0.115, rows;
    while (true) {
      g.font = `600 ${size}px ui-rounded, "SF Pro Rounded", -apple-system, system-ui, sans-serif`;
      rows = rowsOf(g, text, room.w);
      if (rows.length * size * 1.2 <= room.h || size < w * 0.05) break;
      size *= 0.93;
    }
    rows.slice(0, Math.max(1, Math.floor(room.h / (size * 1.2)))).forEach((row, i) => g.fillText(row, x + w * 0.09, y + w * 0.085 + size * (i * 1.2 + 0.1)));
  }
  g.restore();
}

const midOf = (stroke) => { const s = shapeOf(stroke); return (s.y0 + s.y1) / 2; };
const moved = (ink, far) => ({
  ...ink,
  strokes: ink.strokes.map((s) => { const d = far(midOf(s)); return d ? { ...s, points: s.points.map((p) => ({ ...p, y: p.y + d })) } : s; }),
  items: ink.items.map((i) => { const d = far(i.y + i.h / 2); return d ? { ...i, y: i.y + d } : i; }),
});
/** An empty page here: this one and the ones after it move down. */
export const insertSheet = (ink, n) => moved(ink, (y) => (sheetAt(ink.paper, y) >= n ? pitch(ink.paper) : 0));
/** The page goes with what's on it, and the ones after it move up. */
export const removeSheet = (ink, n) => moved({
  ...ink,
  strokes: ink.strokes.filter((s) => sheetAt(ink.paper, midOf(s)) !== n),
  items: ink.items.filter((i) => sheetAt(ink.paper, i.y + i.h / 2) !== n),
}, (y) => (sheetAt(ink.paper, y) > n ? -pitch(ink.paper) : 0));

/** The pages of a file, each on a page of its own after this one, or on it when it's empty. `first` says where they start. */
export function insertPages(ink, pages, n) {
  const used = ink.strokes.some((s) => sheetAt(ink.paper, midOf(s)) === n) || ink.items.some((i) => sheetAt(ink.paper, i.y + i.h / 2) === n);
  const first = used ? n + 1 : n;
  let next = ink;
  for (let i = used ? 0 : 1; i < pages.length; i++) next = insertSheet(next, first);
  const laid = pages.map(({ picture, w, h }, i) => {
    const room = sheetArea(ink.paper, first + i), fit = Math.min(room.w / w, room.h / h), wide = Math.round(w * fit);
    // a slide lies at the top: there's room for notes under it
    return { id: picture, kind: "page", x: Math.round((room.w - wide) / 2), y: room.y, w: wide, h: Math.round(h * fit), picture };
  });
  return { ...next, items: [...laid, ...next.items], first };
}
/** A new page to write on, one sheet for every page of a file. */
export const inkOfPages = (pages) => { const { first, ...ink } = insertPages({ paper: { ...defaultPaper(), shade: "white", ruling: "blank", sheets: true, width: 820 }, strokes: [], items: [], image: null }, pages, 0); return ink; };
export const filePages = (items) => (items || []).filter((i) => i.kind === "page");

// ---------- following the pen ----------
// How far a point is evened out, in screen points: the least, the most, and how
// much the two may differ for the most to be used (a corner or a small loop
// keeps to the least). Safari before iPadOS 26.2 rounds the pen's place to
// whole points, which takes more evening out.
const FINE = [0.6, 2, 0.2], ROUNDED = [1.8, 4.5, 0.55];

/**
 * The line of a pen on the page. Every point is evened out with what came just
 * before AND just after it, so the line never trails behind the pen and corners
 * stay where they were drawn. Only its last few points still settle; the line
 * always ends right at the tip.
 */
export function follow({ zoom = 1, rounded = false } = {}) {
  const [least, most, close] = (rounded ? ROUNDED : FINE).map((v) => v / zoom);
  const raw = [];        // { x, y, f, s }: s is how far along the line
  const line = [];       // evened out for good
  const recent = [];     // the pen's last places, also where it stood still
  let next = 0, felt = false;

  // The first and the last place, freed of the rounding: where the line by them
  // points to, if that's no further than rounding can take a point.
  let first = null, tip = null;
  const freed = (i, way) => {
    const p = raw[i];
    if (!rounded) return p;
    let n = 0, s = 0, ss = 0, x = 0, y = 0, sx = 0, sy = 0;
    for (let j = i; raw[j] && Math.abs(raw[j].s - p.s) <= least * 3; j += way) {
      const q = raw[j], d = q.s - p.s;
      n++; s += d; ss += d * d; x += q.x; y += q.y; sx += d * q.x; sy += d * q.y;
    }
    const det = n * ss - s * s;
    if (n < 4 || det < 1e-6) return p;
    const at = { ...p, x: (ss * x - s * sx) / det, y: (ss * y - s * sy) / det };
    return Math.max(Math.abs(at.x - p.x), Math.abs(at.y - p.y)) * zoom <= 0.6 ? at : p;
  };
  // past an end the line goes on as its own mirror image, turned around that end
  const get = (j) => {
    const n = raw.length - 1;
    if (j > 0 && j < n) return raw[j];
    const end = j > 0 ? tip : first;
    if (j === 0 || j === n) return end;
    const m = raw[j < 0 ? -j : 2 * n - j];
    return m && { x: 2 * end.x - m.x, y: 2 * end.y - m.y, f: m.f, s: 2 * end.s - m.s };
  };
  const mean = (i, spread) => {
    const p = get(i), far = spread * 3;
    let all = 0, x = 0, y = 0, whole = 0, f = 0;
    for (const way of [-1, 1]) {
      for (let j = way < 0 ? i : i + 1; ; j += way) {
        const q = get(j);
        if (!q || Math.abs(q.s - p.s) > far) break;
        // a slow pen leaves many points in one place: each counts by its length of line
        const length = (get(j + 1) || q).s - (get(j - 1) || q).s;
        const u = (q.s - p.s) / spread, bell = length * Math.exp((-u * u) / 2);
        const w = bell * (3 - u * u);      // this shape doesn't flatten curves
        all += w; x += w * q.x; y += w * q.y;
        whole += bell; f += bell * q.f;
      }
    }
    return all > 1e-9 ? { x: x / all, y: y / all, f: f / whole } : p;
  };
  const at = (i) => {
    if (raw.length < 3) return get(i);
    const a = mean(i, least), b = mean(i, most);
    const t = Math.max(0, Math.min(1, 2 - (2 * Math.hypot(a.x - b.x, a.y - b.y)) / close));
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, f: b.f };
  };
  const put = (list, p) => { const last = list.at(-1); if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= 0.5 / zoom) list.push(p); };

  return {
    line,
    /** `f` is null when the pen didn't say how hard it presses (as it touches down and lifts). */
    add({ x, y, f }) {
      recent.push({ x, y });
      if (recent.length > 9) recent.shift();
      if (f !== null && !felt) { felt = true; for (const p of [...raw, first, tip]) if (p) p.f = f; }
      const last = raw.at(-1);
      const press = f ?? last?.f ?? 1;
      const gone = last ? Math.hypot(x - last.x, y - last.y) : 0;
      // a pen that stands still can press harder, but lifting it takes no ink away
      if (last && gone < 0.02 / zoom) { last.f = tip.f = Math.max(last.f, press); return; }
      raw.push({ x, y, f: press, s: last ? last.s + gone : 0 });
      tip = freed(raw.length - 1, -1);
      if (!line.length) first = freed(0, 1);
      for (const end = raw.at(-1).s - most * 3; next < raw.length - 1 && raw[next].s < end; next++) put(line, at(next));
    },
    /** What still settles, up to the pen's tip. */
    tail() {
      const list = line.length ? [line.at(-1)] : [];
      for (let i = next; i < raw.length; i++) put(list, at(i));
      if (line.length) list.shift();
      const last = list.at(-1) || line.at(-1);
      if (last && (last.x !== tip.x || last.y !== tip.y)) list.push({ x: tip.x, y: tip.y, f: tip.f });
      // a tap leaves a full dot, however light it was
      const dot = 1 - (tip.s * zoom) / 3;
      return dot > 0 ? list.map((p) => ({ ...p, f: Math.max(p.f, dot) })) : list;
    },
    /** Where the pen is about to be, for browsers that don't say: it goes on turning as it did. */
    ahead(steps = 2) {
      const [c, , , , b, , , , a] = recent;
      if (!a) return [];
      const v = [(a.x - b.x) / 4, (a.y - b.y) / 4], u = [(b.x - c.x) / 4, (b.y - c.y) / 4];
      // a slow pen isn't ahead of its line, and rounding hides which way it goes
      if (Math.hypot(...v) * zoom < (rounded ? 0.4 : 0.05)) return [];
      const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) / 4;
      // a sharp turn is a corner: there's no telling where it goes from there
      if (Math.abs(turn) > 0.25) return [];
      const out = [];
      let { x, y } = a, way = turn * 2.5;
      for (let i = 0; i < steps; i++) {
        x += v[0] * Math.cos(way) - v[1] * Math.sin(way); y += v[0] * Math.sin(way) + v[1] * Math.cos(way);
        way += turn;
        out.push({ x, y, f: raw.at(-1).f });
      }
      return out;
    },
  };
}

// ---------- the shape of a stroke ----------
/** The way the curve goes at a point, by the parts of the line around it (a long part pulls less than a short one). */
function headings(points) {
  const n = points.length, out = new Array(n);
  const d = [];
  for (let i = 1; i < n; i++) d.push(Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y) || 1e-6);
  const way = (i, key) => (points[i + 1][key] - points[i][key]) / d[i];
  for (let i = 1; i < n - 1; i++) {
    const a = d[i] / (d[i - 1] + d[i]);
    out[i] = [way(i - 1, "x") * a + way(i, "x") * (1 - a), way(i - 1, "y") * a + way(i, "y") * (1 - a)];
  }
  if (n < 3) { out[0] = out[n - 1] = n > 1 ? [way(0, "x"), way(0, "y")] : [1, 0]; return { d, m: out }; }
  out[0] = [1.5 * way(0, "x") - out[1][0] / 2, 1.5 * way(0, "y") - out[1][1] / 2];
  out[n - 1] = [1.5 * way(n - 2, "x") - out[n - 2][0] / 2, 1.5 * way(n - 2, "y") - out[n - 2][1] / 2];
  return { d, m: out };
}
const between = (p, q, m, k, length, t) => {
  const t2 = t * t, t3 = t2 * t;
  const a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * length, c = 3 * t2 - 2 * t3, d = (t3 - t2) * length;
  return { x: a * p.x + b * m[0] + c * q.x + d * k[0], y: a * p.y + b * m[1] + c * q.y + d * k[1], f: p.f + (q.f - p.f) * t };
};

/** Fewer points for the same line: the curve through them stays within `slack` of all the others. */
export function simplify(points, slack = 0.1) {
  const n = points.length;
  if (n < 3) return points;
  const far = [0];
  for (let i = 1; i < n; i++) far.push(far[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  const keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  for (let round = 0, more = true; more && round < 40; round++) {
    more = false;
    const at = [];
    for (let i = 0; i < n; i++) if (keep[i]) at.push(i);
    const { d, m } = headings(at.map((i) => points[i]));
    for (let k = 0; k < at.length - 1; k++) {
      const [from, to] = [at[k], at[k + 1]], length = far[to] - far[from] || 1;
      let worst = slack, which = -1;
      for (let i = from + 1; i < to; i++) {
        const h = between(points[from], points[to], m[k], m[k + 1], d[k], (far[i] - far[from]) / length), p = points[i];
        // a change in pressure counts too
        const off = Math.max(Math.hypot(p.x - h.x, p.y - h.y), Math.abs(p.f - h.f) * 1.2);
        if (off > worst) { worst = off; which = i; }
      }
      if (which > 0) { keep[which] = 1; more = true; }
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** A highlight along a line of words that only trembles a little becomes straight, and level if it nearly was. */
export function straighten(points, width) {
  const a = points[0], b = points.at(-1), dx = b.x - a.x;
  if (Math.abs(dx) <= Math.max(40, width * 2)) return points;
  const slope = (b.y - a.y) / dx;
  if (Math.abs(slope) >= 0.35 || points.some((p) => Math.abs(p.y - a.y - slope * (p.x - a.x)) >= width * 0.4)) return points;
  const middle = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  return points.map((p) => ({ ...p, y: Math.abs(slope) < 0.06 ? middle : a.y + slope * (p.x - a.x) }));
}

/** The curve through the points from `from` to `to`: a point every `step` or so, more where it bends. */
export function curveOf(points, step = 2, from = 0, to = points.length - 1) {
  if (points.length < 3) return points.slice(from, to + 1);
  const { d, m } = headings(points);
  const out = [points[from]];
  for (let i = from; i < to; i++) {
    const p = points[i], q = points[i + 1], length = d[i];
    const cx = (q.x - p.x) / length, cy = (q.y - p.y) / length;
    const bend = (Math.hypot(m[i][0] - cx, m[i][1] - cy) + Math.hypot(m[i + 1][0] - cx, m[i + 1][1] - cy)) * length;
    const parts = Math.max(1, Math.min(60, Math.ceil(Math.max(length / step, Math.sqrt(bend / 0.3)))));
    for (let k = 1; k < parts; k++) out.push(between(p, q, m[i], m[i + 1], length, k / parts));
    out.push(q);
  }
  return out;
}

// The highlighter's flat tip stands upright: a line of words is covered in its
// full height, a line down the page is narrow.
const NIB = 0.36;
// A fountain pen's nib is thin along the way the pen leans (`a`) and broad across it, and
// it swells on the way down. Measured from PencilKit's own strokes.
const nib = (nx, ny, a = 0) => Math.hypot((1.21 - 0.83 * nx) * (nx * Math.cos(a) + ny * Math.sin(a)), (0.31 - 0.22 * nx) * (ny * Math.cos(a) - nx * Math.sin(a)));
function reach(stroke, f, nx, ny) {
  const half = stroke.w / 2;
  if (stroke.k === "highlighter") return half * (NIB * Math.abs(nx) + Math.abs(ny));
  if (stroke.t === "fineliner") return half;
  if (stroke.t === "fountain") return half * Math.min(1.25, 0.55 + 0.45 * f) * nib(nx, ny, stroke.a);
  if (stroke.t === "watercolour") return half * 0.84 * f;
  if (stroke.t) return half * (0.88 + 0.22 * f);
  return half * f;
}

/** The stroke's outline, filled in one go so its opacity is even. */
function outline(stroke, curve) {
  const path = new Path2D();
  const flat = stroke.k === "highlighter";
  const TAU = Math.PI * 2;
  if (curve.length < 2 || Math.hypot(curve.at(-1).x - curve[0].x, curve.at(-1).y - curve[0].y) + curve.length < 3) {
    const { x, y, f } = curve[0];
    if (flat) path.rect(x - (stroke.w * NIB) / 2, y - stroke.w / 2, stroke.w * NIB, stroke.w);
    else path.arc(x, y, stroke.t === "fountain" ? stroke.w * 0.3 : reach(stroke, f, 0, 1), 0, TAU, true);
    return path;
  }
  const left = [], right = [];
  let dx = 1, dy = 0, before = null;
  for (let i = 0; i < curve.length; i++) {
    const a = curve[Math.max(0, i - 1)], b = curve[Math.min(curve.length - 1, i + 1)], p = curve[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length > 0.001) { dx = (b.x - a.x) / length; dy = (b.y - a.y) / length; }
    const r = reach(stroke, p.f, -dy, dx);
    left.push([p.x - dy * r, p.y + dx * r]);
    right.push([p.x + dy * r, p.y - dx * r]);
    // round off the outside of a sharp turn
    if (before && !flat && stroke.t !== "fountain" && before[0] * dx + before[1] * dy < 0.6) { path.moveTo(p.x + r, p.y); path.arc(p.x, p.y, r, 0, TAU, true); }
    before = [dx, dy];
  }
  left.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  right.reverse().forEach(([x, y]) => path.lineTo(x, y));
  path.closePath();
  if (!flat && stroke.t !== "fountain") for (const p of [curve[0], curve.at(-1)]) { const r = reach(stroke, p.f, 0, 1); path.moveTo(p.x + r, p.y); path.arc(p.x, p.y, r, 0, TAU, true); }
  return path;
}

// a wash of watercolour isn't filled, it's dabbed along its line
const wayOf = (stroke, curve) => (stroke.t === "watercolour" ? curve : outline(stroke, curve));

/** A piece of a stroke that's still being written: what to fill, and the box it's in. */
export function pieceOf(stroke, points, from = 0, to = points.length - 1) {
  const curve = curveOf(points, 2, from, to);
  return { path: wayOf(stroke, curve), ...boxAround(stroke, curve) };
}
function boxAround(stroke, curve) {
  let [x0, y0, x1, y1, most] = [Infinity, Infinity, -Infinity, -Infinity, 1];
  for (const p of curve) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); most = Math.max(most, p.f); }
  const r = (stroke.w / 2) * (stroke.k === "highlighter" ? 1 : stroke.t === "fountain" ? 2.6 : most * 1.1);
  return { x0: x0 - r, y0: y0 - r, x1: x1 + r, y1: y1 + r };
}

const shapes = new WeakMap();
/** The stroke's curve, outline and box, worked out once. */
export function shapeOf(stroke) {
  let shape = shapes.get(stroke);
  if (!shape) {
    const curve = curveOf(stroke.points);
    shape = { curve, path: wayOf(stroke, curve), ...boxAround(stroke, curve) };
    shapes.set(stroke, shape);
  }
  return shape;
}

// ---------- the ink ----------
// a pencil's grain: the colour with a scatter of thin spots in it
const grains = new Map();
function grain(g, color) {
  if (!grains.has(color)) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const t = tile.getContext("2d");
    t.fillStyle = color;
    t.fillRect(0, 0, 128, 128);
    const pixels = t.getImageData(0, 0, 128, 128);
    let seed = 7;
    for (let i = 3; i < pixels.data.length; i += 4) { seed = (seed * 16807) % 2147483647; pixels.data[i] = 90 + ((seed / 2147483647) ** 0.7) * 165; }
    t.putImageData(pixels, 0, 0);
    grains.set(color, tile);
  }
  const pattern = g.createPattern(grains.get(color), "repeat");
  pattern.setTransform?.(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return pattern;
}

// a crayon's wax: it catches on the paper's grain and leaves the hollows bare
const waxes = new Map();
function wax(g, color) {
  if (!waxes.has(color)) {
    const size = 192, tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const t = tile.getContext("2d");
    t.fillStyle = color;
    t.fillRect(0, 0, size, size);
    const pixels = t.getImageData(0, 0, size, size);
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // soft hills in three sizes that meet at the tile's edges
    const hills = [6, 16, 48].map((n) => ({ n, at: Array.from({ length: n * n }, random) }));
    const soft = (v) => v * v * (3 - 2 * v);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let high = 0;
      hills.forEach(({ n, at }, i) => {
        const u = (x / size) * n, v = (y / size) * n, a = Math.floor(u), b = Math.floor(v), p = soft(u - a), q = soft(v - b);
        const pick = (i_, j) => at[((j % n) * n) + (i_ % n)];
        high += [0.22, 0.3, 0.48][i] * ((pick(a, b) * (1 - p) + pick(a + 1, b) * p) * (1 - q) + (pick(a, b + 1) * (1 - p) + pick(a + 1, b + 1) * p) * q);
      });
      pixels.data[(y * size + x) * 4 + 3] = 255 * Math.max(0.06, Math.min(1, (high - 0.36) * 7));
    }
    t.putImageData(pixels, 0, 0);
    waxes.set(color, tile);
  }
  const pattern = g.createPattern(waxes.get(color), "repeat");
  pattern.setTransform?.(new DOMMatrix([0.5, 0, 0, 0.5, 0, 0]));
  return pattern;
}

// A wet brush: soft dabs close together. They add up, so it's darker where the
// line crosses itself, and a quick stroke is wider and paler than a slow one.
const dabs = new Map();
function dab(color) {
  if (!dabs.has(color)) {
    const size = 96, tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const t = tile.getContext("2d"), soft = t.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    // a little more colour gathers near the edge
    for (const [at, a] of [[0, 0.7], [0.6, 0.85], [0.84, 1], [1, 0]]) soft.addColorStop(at, `rgba(0,0,0,${a})`);
    t.fillStyle = soft;
    t.fillRect(0, 0, size, size);
    t.globalCompositeOperation = "source-in";
    t.fillStyle = color;
    t.fillRect(0, 0, size, size);
    dabs.set(color, tile);
  }
  return dabs.get(color);
}
function wash(g, stroke, color, curve) {
  const tile = dab(color);
  let due = 0;
  for (let i = 0; i < curve.length; i++) {
    const p = curve[i], q = curve[i + 1] || p, length = Math.hypot(q.x - p.x, q.y - p.y);
    for (; due < length || (!length && i === 0 && curve.length < 2 && !due); ) {
      const k = length ? due / length : 0, f = p.f + (q.f - p.f) * k, r = (stroke.w / 2) * 0.92 * f;
      g.globalAlpha = stroke.o * 0.125 * Math.exp(-1.75 * (f - 1)) * (length ? 1 : 4);
      g.drawImage(tile, p.x + (q.x - p.x) * k - r, p.y + (q.y - p.y) * k - r, r * 2, r * 2);
      due += r / 4;
    }
    due -= length;
  }
}

export function drawStroke(g, stroke, paper, path = shapeOf(stroke).path) {
  const color = shownColor(stroke.c, paper);
  g.save();
  if (stroke.t === "watercolour") {
    wash(g, stroke, color, path);
    g.restore();
    return;
  }
  if (stroke.t === "crayon") {
    g.globalAlpha = stroke.o;
    g.fillStyle = wax(g, color);
    g.fill(path, "nonzero");
    g.restore();
    return;
  }
  g.globalAlpha = stroke.o * (stroke.k === "pencil" ? 0.85 : 1);
  // like real highlighter ink: the words under it stay dark on light paper
  if (stroke.k === "highlighter" && !isDark(paper)) g.globalCompositeOperation = "multiply";
  g.fillStyle = stroke.k === "pencil" ? grain(g, color) : color;
  g.fill(path, "nonzero");
  g.restore();
}

/** A picture from before, in ink that shows on this paper. Resolves with {canvas, x, y, w, h}. */
export async function pictureInk(image, paper) {
  if (!image) return null;
  const img = new Image();
  img.src = image.src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
  const g = canvas.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = shownColor(0, paper);
  g.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(2, devicePixelRatio || 1);
  return { canvas, x: image.x ?? 16, y: image.y ?? 16, w: image.w ?? canvas.width / scale, h: image.h ?? canvas.height / scale };
}

function boxOf(strokes, picture, items = []) {
  const boxes = [...strokes.map(shapeOf), ...items.map((i) => ({ x0: i.x, y0: i.y, x1: i.x + i.w, y1: i.y + i.h }))];
  if (picture) boxes.push({ x0: picture.x, y0: picture.y, x1: picture.x + picture.w, y1: picture.y + picture.h });
  return boxes.reduce((all, b) => ({ x0: Math.min(all.x0, b.x0), y0: Math.min(all.y0, b.y0), x1: Math.max(all.x1, b.x1), y1: Math.max(all.y1, b.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
}

function drawArea(ink, picture, area, { scale = 2, paper = ink.paper, sheet = true, strokes = ink.strokes, items = ink.items || [] } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.w * scale); canvas.height = Math.round(area.h * scale);
  const g = canvas.getContext("2d");
  g.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  if (sheet) drawPaperOn(g, paper, area);
  if (picture) g.drawImage(picture.canvas, picture.x, picture.y, picture.w, picture.h);
  const seen = (x0, y0, x1, y1) => x1 >= area.x && x0 <= area.x + area.w && y1 >= area.y && y0 <= area.y + area.h;
  for (const i of items) if (seen(i.x, i.y, i.x + i.w, i.y + i.h)) drawItem(g, i, paper);
  for (const stroke of strokes) { const s = shapeOf(stroke); if (seen(s.x0, s.y0, s.x1, s.y1)) drawStroke(g, stroke, paper, s.path); }
  return canvas;
}

/** Draws a part of the page once its pictures are there; the pages of a file don't stay in the memory. */
async function drawReady(ink, picture, area, look) {
  const ids = (ink.items || []).filter((i) => i.picture && i.y <= area.y + area.h && i.y + i.h >= area.y).map((i) => i.picture);
  await loadPictures(ids);
  const canvas = drawArea(ink, picture, area, look);
  ids.forEach(forgetPage);
  return canvas;
}

/** Only the words, in black on white, for reading them. */
export function wordsPicture(strokes, area, scale = 2) {
  const paper = { ...defaultPaper(), shade: "white", ruling: "blank" };
  return drawArea({ paper, items: [] }, null, area, { scale, strokes: strokes.filter((s) => s.k !== "highlighter").map((s) => ({ ...s, c: 0, o: 1 })) });
}
/** A part of the page as it is, small: a line that was found. */
export const pieceOfPage = async (ink, area, scale = 2) => (await drawReady(ink, await pictureInk(ink.image, ink.paper), area, { scale })).toDataURL("image/png");

/** One of the separate pages, small. */
export const sheetThumb = (ink, picture, n, width) => drawArea(ink, picture, sheetArea(ink.paper, n), { scale: width / (ink.paper.width || 820) });

/** The top of the page on its own paper, for the note's card. */
export async function inkPreview(ink) {
  const picture = await pictureInk(ink.image, ink.paper);
  const box = boxOf(ink.strokes, picture, ink.items);
  const w = Math.max(240, box.x1 - box.x0 + 40);
  const h = Math.min(Math.max(90, box.y1 - box.y0 + 40), w * 0.8);
  return (await drawReady(ink, picture, { x: box.x0 - 20, y: box.y0 - 20, w, h })).toDataURL("image/png");
}

/** The part of the page that fills a card in the notes list, from where the writing starts. */
export async function inkCover(ink, shape = 1.12, width = 520) {
  const picture = await pictureInk(ink.image, ink.paper);
  const box = boxOf(ink.strokes, picture, ink.items);
  if (!Number.isFinite(box.x0)) return "";
  const w = Math.max(420, box.x1 - box.x0 + 44);
  return (await drawReady(ink, picture, { x: Math.max(0, box.x0 - 22), y: Math.max(0, box.y0 - 22), w, h: w / shape }, { scale: Math.min(2, width / w) })).toDataURL("image/png");
}

/** The whole page as a picture file. */
export async function inkFile(ink) {
  await loadPictures(picturesOf(ink));
  const picture = await pictureInk(ink.image, ink.paper);
  const box = boxOf(ink.strokes, picture, ink.items);
  const area = { x: box.x0 - 24, y: box.y0 - 24, w: box.x1 - box.x0 + 48, h: box.y1 - box.y0 + 48 };
  // a canvas has a largest size; a very long page gets a little less sharp
  const scale = Math.min(2, 8000 / area.h, Math.sqrt(16e6 / (area.w * area.h)));
  const canvas = drawArea(ink, picture, area, { scale });
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

/** For a PDF, in dark ink on white: every page as it is, or a long page in parts cut between the lines of writing. */
export async function inkParts(ink, width, height) {
  const paper = ink.paper.sheets ? { ...ink.paper, shade: "white" } : { shade: "white", ruling: "blank" };
  const picture = await pictureInk(ink.image, paper);
  const items = ink.items || [];
  if (ink.paper.sheets) {
    const used = new Set([...ink.strokes.map(midOf), ...items.map((i) => i.y + i.h / 2), ...(picture ? [picture.y] : [])].map((y) => sheetAt(paper, y)));
    return [...used].sort((a, b) => a - b).map((n) => ({ page: true, image: () => drawReady(ink, picture, sheetArea(paper, n), { paper }) }));
  }
  await loadPictures(picturesOf(ink));
  const box = boxOf(ink.strokes, picture, items);
  const x = box.x0 - 8, w = box.x1 - box.x0 + 16;
  const fit = Math.min(1, width / w);
  const parts = [];
  const all = [...(picture ? [{ y0: picture.y, y1: picture.y + picture.h }] : []), ...items.map((i) => ({ y0: i.y, y1: i.y + i.h })), ...ink.strokes.map(shapeOf)];
  for (const { y0, y1 } of all.sort((a, b) => a.y0 - b.y0)) {
    const last = parts.at(-1);
    if (!last || (y0 > last.y1 && Math.max(last.y1, y1) - last.y0 > (height / fit) * 0.6)) parts.push({ y0, y1 });
    else last.y1 = Math.max(last.y1, y1);
  }
  return parts.map((part) => {
    const area = { x, y: part.y0 - 8, w, h: part.y1 - part.y0 + 16 };
    const scale = Math.min(2, 8000 / area.h);
    // the strokes in the order they were written, so the highlighter lies as it did
    return { image: drawArea(ink, picture, area, { scale, paper, sheet: false }), width: w * fit, height: area.h * fit };
  });
}
