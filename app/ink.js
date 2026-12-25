// Handwriting: the paper, the pencil case and how a stroke is drawn, like
// NotePaper.swift in the app (there PencilKit draws the ink). A page is kept as
// strokes, not as a picture, so it stays sharp and every stroke can be erased,
// moved or undone.
import * as D from "./data.js";

// ---------- the paper ----------
export const SHADES = ["black", "white", "cream"];
export const RULINGS = ["lined", "grid", "dotted", "blank"];
export const defaultPaper = () => ({ shade: "black", ruling: "lined" });
export const isDark = (paper) => paper.shade === "black";
const PAPERS = {
  black: { page: "#0b0a13", line: "rgba(255, 255, 255, 0.14)", dot: "rgba(255, 255, 255, 0.3)" },
  white: { page: "#ffffff", line: "rgba(107, 143, 199, 0.36)", dot: "rgba(107, 143, 199, 0.62)" },
  cream: { page: "#fcf4dd", line: "rgba(140, 117, 82, 0.3)", dot: "rgba(140, 117, 82, 0.58)" },
};
export const pageColor = (paper) => PAPERS[paper.shade].page;
export const paperSpacing = (paper) => (paper.ruling === "lined" ? 44 : 28);
const MARGIN = 52;

/** The lines, squares or dots inside `area` (page points); `side` packs them closer for a small sample. */
export function drawPaperOn(g, paper, area, { side = paperSpacing(paper), margin = true } = {}) {
  const { page, line, dot } = PAPERS[paper.shade];
  g.fillStyle = page;
  g.fillRect(area.x, area.y, area.w, area.h);
  if (paper.ruling === "blank") return;
  const right = area.x + area.w, bottom = area.y + area.h;
  const firstX = Math.ceil(area.x / side) * side, firstY = Math.ceil(area.y / side) * side;
  if (paper.ruling === "dotted") {
    g.fillStyle = dot;
    g.beginPath();
    for (let y = firstY; y <= bottom; y += side) for (let x = firstX; x <= right; x += side) { g.moveTo(x - 1, y - 2.2); g.arc(x - 2.2, y - 2.2, 1.2, 0, Math.PI * 2); }
    g.fill();
    return;
  }
  g.fillStyle = line;
  for (let y = firstY; y <= bottom; y += side) g.fillRect(area.x, y - 1, area.w, 1);
  if (paper.ruling === "grid") for (let x = firstX; x <= right; x += side) g.fillRect(x - 1, area.y, 1, area.h);
  else if (margin) { g.fillStyle = "rgba(255, 55, 95, 0.35)"; g.fillRect(MARGIN, area.y, 1, area.h); }
}

// ---------- the pencil case ----------
// Twelve colours, as they are on light paper and their pair on black paper
// (the pairs PencilKit makes in the app).
export const COLORS = [
  ["Black", "#000000", "#ffffff"], ["Gray", "#8a8a93", "#6c6c75"], ["Brown", "#8b5a2b", "#d4a374"], ["Red", "#e0312b", "#d4251f"],
  ["Orange", "#f5821f", "#e06d0a"], ["Yellow", "#f9cc0b", "#f4c706"], ["Lime", "#7dc93c", "#77c336"], ["Green", "#1e9b52", "#64e198"],
  ["Sky blue", "#2fb4e9", "#169bd0"], ["Blue", "#1d5fd1", "#2e70e2"], ["Purple", "#7b3fc4", "#773bc0"], ["Pink", "#eb4c9c", "#b31464"],
];
export const shownColor = (index, paper) => (COLORS[index] || COLORS[0])[isDark(paper) ? 2 : 1];

export const TOOLS = ["pen", "pencil", "highlighter", "eraser", "lasso"];
export const WIDTHS = { pen: [1, 16], pencil: [2.5, 16], highlighter: [8, 48], eraser: [17, 80] };
export const writes = (tool) => tool === "pen" || tool === "pencil" || tool === "highlighter";
const freshKit = () => ({
  tool: "pen",
  pen: { color: 0, width: 3, opacity: 1 },
  pencil: { color: 9, width: 4, opacity: 1 },
  highlighter: { color: 5, width: 22, opacity: 0.4 },
  eraser: { width: 24, precise: true },
});
export function loadKit() {
  const kit = { ...freshKit(), ...D.store.get("session.inkKit", {}) };
  if (!writes(kit.tool)) kit.tool = "pen";   // writing starts with something that writes
  return kit;
}
export const saveKit = (kit) => D.store.set("session.inkKit", kit);
export const lastPaper = () => ({ ...defaultPaper(), ...D.store.get("session.notePaper", {}) });
export const savePaper = (paper) => D.store.set("session.notePaper", paper);

// ---------- kept with the note ----------
// { paper, strokes: [{ k, c, w, o, p }], image }: p is the stroke's points,
// packed into a short text so a full page takes little of the browser's room.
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
    const now = [Math.round(x * 4), Math.round(y * 4), Math.round(f * 16)];
    now.forEach((v, i) => put(v - before[i]));
    before = now;
  }
  return out;
}
export function unpack(text) {
  const values = [];
  let n = 0, shift = 0;
  for (const char of text) {
    const digit = DIGITS.indexOf(char);
    n |= (digit & 31) << shift;
    if (digit & 32) shift += 5; else { values.push(n & 1 ? -((n + 1) >> 1) : n >> 1); n = 0; shift = 0; }
  }
  const points = [];
  let [x, y, f] = [0, 0, 0];
  for (let i = 0; i + 2 < values.length; i += 3) { x += values[i]; y += values[i + 1]; f += values[i + 2]; points.push({ x: x / 4, y: y / 4, f: f / 16 }); }
  return points;
}

/** The note's handwriting, or null. Pages from before the pencil case are a picture. */
export function loadInk(note) {
  if (!note) return null;
  const saved = D.store.get(keyOf(note.id), null);
  if (saved) return { paper: { ...defaultPaper(), ...saved.paper }, image: saved.image || null, strokes: (saved.strokes || []).map(({ p, ...stroke }) => ({ ...stroke, points: unpack(p) })) };
  return note.drawing ? { paper: defaultPaper(), image: { src: note.drawing }, strokes: [] } : null;
}
/** False when the browser has no room left for it. */
export function saveInk(id, ink) {
  try {
    if (!hasWriting(ink)) { localStorage.removeItem(keyOf(id)); return true; }
    const strokes = ink.strokes.map(({ k, c, w, o, points }) => ({ k, c, w, o, p: pack(points) }));
    localStorage.setItem(keyOf(id), JSON.stringify({ paper: ink.paper, strokes, ...(ink.image ? { image: ink.image } : {}) }));
    return true;
  } catch { return false; }
}
export const removeInk = (id) => D.store.remove(keyOf(id));
export const hasWriting = (ink) => !!ink && (ink.strokes.length > 0 || !!ink.image);
export const isHandwritten = (note) => !!(note?.ink || note?.drawing);

// ---------- the shape of a stroke ----------
/** Fewer points for the same line: what's closer to it than `slack` goes. */
export function simplify(points, slack = 0.25) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const spans = [[0, points.length - 1]];
  while (spans.length) {
    const [from, to] = spans.pop();
    const a = points[from], b = points[to];
    const dx = b.x - a.x, dy = b.y - a.y, length = Math.hypot(dx, dy);
    let far = slack, at = -1;
    for (let i = from + 1; i < to; i++) {
      const p = points[i];
      const off = length ? Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / length : Math.hypot(p.x - a.x, p.y - a.y);
      // a change in pressure counts too
      const d = Math.max(off, Math.abs(p.f - (a.f + (b.f - a.f) * ((i - from) / (to - from)))) * 1.5);
      if (d > far) { far = d; at = i; }
    }
    if (at > 0) { keep[at] = 1; spans.push([from, at], [at, to]); }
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

/** The curve through the points (Catmull–Rom), a point every `step` or so. */
export function curveOf(points, step = 2) {
  if (points.length < 3) return points;
  const out = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i], p2 = points[i + 1], p0 = points[i - 1] || p1, p3 = points[i + 2] || p2;
    const length = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const parts = Math.max(1, Math.min(60, Math.ceil(length / step)));
    // the neighbours' pull is limited to this part's length, so uneven points don't make loops
    const pull = (a, b) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1; const k = Math.min(1, (length * 2) / d) * 0.5; return [(b.x - a.x) * k, (b.y - a.y) * k]; };
    const [m1x, m1y] = pull(p0, p2), [m2x, m2y] = pull(p1, p3);
    for (let n = 1; n <= parts; n++) {
      const t = n / parts, t2 = t * t, t3 = t2 * t;
      const a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = 3 * t2 - 2 * t3, d = t3 - t2;
      out.push({ x: a * p1.x + b * m1x + c * p2.x + d * m2x, y: a * p1.y + b * m1y + c * p2.y + d * m2y, f: p1.f + (p2.f - p1.f) * t });
    }
  }
  return out;
}

// The highlighter's flat tip stands upright: a line of words is covered in its
// full height, a line down the page is narrow.
const NIB = 0.36;
const reach = (stroke, f, nx, ny) => (stroke.k === "highlighter" ? (stroke.w / 2) * (NIB * Math.abs(nx) + Math.abs(ny)) : (stroke.w / 2) * f);

/** The stroke's outline, filled in one go so its opacity is even. */
function outline(stroke, curve) {
  const path = new Path2D();
  const flat = stroke.k === "highlighter";
  const TAU = Math.PI * 2;
  if (curve.length < 2 || Math.hypot(curve.at(-1).x - curve[0].x, curve.at(-1).y - curve[0].y) + curve.length < 3) {
    const { x, y, f } = curve[0];
    if (flat) path.rect(x - (stroke.w * NIB) / 2, y - stroke.w / 2, stroke.w * NIB, stroke.w);
    else path.arc(x, y, reach(stroke, f, 0, 1), 0, TAU, true);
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
    if (before && !flat && before[0] * dx + before[1] * dy < 0.6) { path.moveTo(p.x + r, p.y); path.arc(p.x, p.y, r, 0, TAU, true); }
    before = [dx, dy];
  }
  left.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  right.reverse().forEach(([x, y]) => path.lineTo(x, y));
  path.closePath();
  if (!flat) for (const p of [curve[0], curve.at(-1)]) { const r = reach(stroke, p.f, 0, 1); path.moveTo(p.x + r, p.y); path.arc(p.x, p.y, r, 0, TAU, true); }
  return path;
}

const shapes = new WeakMap();
/** The stroke's curve, outline and box, worked out once. */
export function shapeOf(stroke) {
  let shape = shapes.get(stroke);
  if (!shape) {
    const curve = curveOf(stroke.points);
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of curve) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
    const r = stroke.w * (stroke.k === "highlighter" ? 0.5 : 1);
    shape = { curve, path: outline(stroke, curve), x0: x0 - r, y0: y0 - r, x1: x1 + r, y1: y1 + r };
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

export function drawStroke(g, stroke, paper, path = shapeOf(stroke).path) {
  const color = shownColor(stroke.c, paper);
  g.save();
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

function boxOf(strokes, picture) {
  const boxes = strokes.map(shapeOf);
  if (picture) boxes.push({ x0: picture.x, y0: picture.y, x1: picture.x + picture.w, y1: picture.y + picture.h });
  return boxes.reduce((all, b) => ({ x0: Math.min(all.x0, b.x0), y0: Math.min(all.y0, b.y0), x1: Math.max(all.x1, b.x1), y1: Math.max(all.y1, b.y1) }),
    { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity });
}

function drawArea(ink, picture, area, { scale = 2, paper = ink.paper, sheet = true, strokes = ink.strokes } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(area.w * scale); canvas.height = Math.round(area.h * scale);
  const g = canvas.getContext("2d");
  g.setTransform(scale, 0, 0, scale, -area.x * scale, -area.y * scale);
  if (sheet) drawPaperOn(g, paper, area);
  if (picture) g.drawImage(picture.canvas, picture.x, picture.y, picture.w, picture.h);
  for (const stroke of strokes) drawStroke(g, stroke, paper);
  return canvas;
}

/** The top of the page on its own paper, for the note's card. */
export async function inkPreview(ink) {
  const picture = await pictureInk(ink.image, ink.paper);
  const box = boxOf(ink.strokes, picture);
  const w = Math.max(240, box.x1 - box.x0 + 40);
  const h = Math.min(Math.max(90, box.y1 - box.y0 + 40), w * 0.8);
  return drawArea(ink, picture, { x: box.x0 - 20, y: box.y0 - 20, w, h }).toDataURL("image/png");
}

/** The whole page as a picture file. */
export async function inkFile(ink) {
  const picture = await pictureInk(ink.image, ink.paper);
  const box = boxOf(ink.strokes, picture);
  const area = { x: box.x0 - 24, y: box.y0 - 24, w: box.x1 - box.x0 + 48, h: box.y1 - box.y0 + 48 };
  // a canvas has a largest size; a very long page gets a little less sharp
  const scale = Math.min(2, 8000 / area.h, Math.sqrt(16e6 / (area.w * area.h)));
  const canvas = drawArea(ink, picture, area, { scale });
  return new Promise((done) => canvas.toBlob(done, "image/png"));
}

/** For a printed page: dark ink on nothing, in parts cut between the lines of writing. */
export async function inkParts(ink, width, height) {
  const paper = { shade: "white", ruling: "blank" };
  const picture = await pictureInk(ink.image, paper);
  const box = boxOf(ink.strokes, picture);
  const x = box.x0 - 8, w = box.x1 - box.x0 + 16;
  const fit = Math.min(1, width / w);
  const parts = picture ? [{ y0: picture.y, y1: picture.y + picture.h, picture, strokes: [] }] : [];
  for (const stroke of [...ink.strokes].sort((a, b) => shapeOf(a).y0 - shapeOf(b).y0)) {
    const { y0, y1 } = shapeOf(stroke);
    const last = parts.at(-1);
    if (!last || (y0 > last.y1 && Math.max(last.y1, y1) - last.y0 > (height / fit) * 0.6)) parts.push({ y0, y1, picture: null, strokes: [stroke] });
    else { last.strokes.push(stroke); last.y1 = Math.max(last.y1, y1); last.y0 = Math.min(last.y0, y0); }
  }
  return parts.map((part) => {
    const area = { x, y: part.y0 - 8, w, h: part.y1 - part.y0 + 16 };
    const scale = Math.min(2, 8000 / area.h);
    // the strokes in the order they were written, so the highlighter lies as it did
    const strokes = ink.strokes.filter((s) => part.strokes.includes(s));
    return { image: drawArea(ink, part.picture, area, { scale, paper, sheet: false, strokes }), width: w * fit, height: area.h * fit };
  });
}
