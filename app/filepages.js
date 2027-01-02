// The pages of a file, ready to write on (FilePages in the app): a PDF and a
// photo as they look, anything else as its words on clean paper.
import { glassAlert, glassDialog } from "./ui.js";
import { linesOn, openPdf, Name, Ref, Word } from "./wordlist.js";
import { rowsOf } from "./ink.js";
import { fileText } from "./files.js";
import { keepPage } from "./pictures.js";

/** how many pages are written on at once; a longer file is taken in parts */
export const PART = 20;
export const SHEET = { w: 820, h: Math.round(820 * 1.414) };   // one page of the notebook
const SHARP = 2;

const bytesOf = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));

// ---------- one page of a PDF, as a file of its own ----------
// Safari shows the first page of a PDF as a picture, drawn by the same part of
// the system as in the app. So every page becomes a first page.
function written(value, ref) {
  if (value instanceof Ref) return ref(value.id);
  if (value instanceof Name) return `/${value.name.replace(/[^!-~]|[()<>[\]{}/%#]/g, (c) => `#${c.charCodeAt(0).toString(16).padStart(2, "0")}`)}`;
  if (value instanceof Word) return value.word;
  if (typeof value === "string") return `<${[...value].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("")}>`;
  if (Array.isArray(value)) return `[${value.map((v) => written(v, ref)).join(" ")}]`;
  if (value && typeof value === "object") return `<<${Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => `${written(new Name(k), ref)} ${written(v, ref)}`).join(" ")}>>`;
  return value === undefined || value === null ? "null" : String(value);
}
export function singlePage({ bytes, objects, get }, { node, from }) {
  const numbers = new Map(), queue = [], parts = [], places = [];
  let size = 0;
  const push = (x) => { const part = typeof x === "string" ? bytesOf(x) : x; parts.push(part); size += part.length; };
  const ref = (id) => {
    if (!objects.has(id)) return "null";
    if (!numbers.has(id)) { numbers.set(id, numbers.size + 4); queue.push(id); }
    return `${numbers.get(id)} 0 R`;
  };
  const object = (n, text) => { places[n] = size; push(`${n} 0 obj\n${text}`); };
  push("%PDF-1.7\n");
  object(1, "<</Type/Catalog/Pages 2 0 R>>\nendobj\n");
  object(2, "<</Type/Pages/Count 1/Kids[3 0 R]>>\nendobj\n");
  object(3, `${written({ Type: new Name("Page"), MediaBox: [0, 0, 612, 792], ...from, Contents: node.Contents, Group: node.Group }, ref).replace(/>>$/, "/Parent 2 0 R>>")}\nendobj\n`);
  // everything the page uses comes along, and nothing else
  while (queue.length) {
    const id = queue.shift(), { value, stream } = objects.get(id);
    if (stream === null || stream === undefined) { object(numbers.get(id), `${written(value, ref)}\nendobj\n`); continue; }
    let end = stream + (Number(get(value.Length)) || 0);
    const said = String.fromCharCode(...bytes.subarray(end, end + 20));
    if (!/^[\s\0]*endstream/.test(said)) end = endOf(bytes, stream);
    const raw = bytes.subarray(stream, end);
    object(numbers.get(id), `${written({ ...value, Length: raw.length }, ref)}\nstream\n`);
    push(raw);
    push("\nendstream\nendobj\n");
  }
  const at = size;
  push(`xref\n0 ${places.length}\n0000000000 65535 f \n${places.slice(1).map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<</Size ${places.length}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
  return new Blob(parts, { type: "application/pdf" });
}
function endOf(bytes, from) {
  const word = bytesOf("endstream");
  for (let i = from; i < bytes.length; i++) if (word.every((b, n) => bytes[i + n] === b)) return i;
  return bytes.length;
}

async function shown(blob) {
  const url = URL.createObjectURL(blob);
  try { const image = new Image(); image.src = url; await image.decode(); return image; } finally { setTimeout(() => URL.revokeObjectURL(url), 30_000); }
}
const sheet = (w, h) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * SHARP); canvas.height = Math.round(h * SHARP);
  const g = canvas.getContext("2d");
  g.scale(SHARP, SHARP);
  g.fillStyle = "#fff";
  g.fillRect(0, 0, w, h);
  return { canvas, g };
};
/** A picture as wide as the page, or as tall when it's narrower. */
function pictured(image, text = "") {
  const k = Math.min(SHEET.w / image.naturalWidth, SHEET.h / image.naturalHeight);
  const w = Math.round(image.naturalWidth * k), h = Math.round(image.naturalHeight * k);
  const { canvas, g } = sheet(w, h);
  g.drawImage(image, 0, 0, w, h);
  return { canvas, w, h, text };
}

/** The words of a file on as many pages as they need. */
const SIDE = 76, SIZE = 18, STEP = 29;
function typed(text, title) {
  const { g } = sheet(1, 1);
  const plain = `400 ${SIZE}px -apple-system, system-ui, sans-serif`, head = `700 ${SIZE + 8}px -apple-system, system-ui, sans-serif`;
  g.font = plain;
  const rows = text.split(/\r?\n/).flatMap((line) => (line.trim() ? rowsOf(g, line.trim(), SHEET.w - SIDE * 2) : [""]));
  const pages = [];
  while (rows.length || !pages.length) {
    const first = !pages.length && title;
    const room = Math.floor((SHEET.h - SIDE * 2 - (first ? 52 : 0)) / STEP);
    const mine = rows.splice(0, room);
    while (rows[0] === "") rows.shift();
    pages.push({ title: first ? title : "", rows: mine });
  }
  return pages.map(({ title: name, rows: mine }) => () => {
    const { canvas, g: c } = sheet(SHEET.w, SHEET.h);
    c.textBaseline = "top";
    c.fillStyle = "#111";
    let y = SIDE;
    if (name) { c.font = head; c.fillText(rowsOf(c, name, SHEET.w - SIDE * 2)[0], SIDE, y); y += 52; }
    c.font = plain;
    for (const row of mine) { c.fillText(row, SIDE, y); y += STEP; }
    return { canvas, w: SHEET.w, h: SHEET.h, text: [name, ...mine].filter(Boolean).join("\n") };
  });
}

/** Opens a file to write on: how many pages it has, and a page when it's asked for.
    `source` is { name, file } or { name, text } when only its words were kept. */
export async function openPages({ name, file, text = "" }) {
  const title = name.replace(/\.[^.\s]+$/, "");
  const type = (/\.([^.]+)$/.exec(file?.name || "")?.[1] || "").toLowerCase();
  if (file && (type === "pdf" || file.type === "application/pdf")) {
    const pdf = await openPdf(new Uint8Array(await file.arrayBuffer())).catch(() => null);
    // is it a browser that shows a PDF as a picture?
    const works = pdf && await shown(singlePage(pdf, pdf.pages[0])).then((i) => i.naturalWidth > 0, () => false);
    if (works) {
      return { count: pdf.pages.length, async page(n) {
        const words = await linesOn(pdf, [pdf.pages[n]]).catch(() => []);
        return pictured(await shown(singlePage(pdf, pdf.pages[n])), words.join("\n").replace(/\t+/g, " "));
      } };
    }
    if (pdf && !text) text = (await linesOn(pdf, pdf.pages).catch(() => [])).join("\n").replace(/\t+/g, " ");
  } else if (file && (file.type.startsWith("image/") || /^(jpe?g|png|heic|heif|gif|webp|tiff?)$/.test(type))) {
    const image = await shown(file);
    return { count: 1, page: async () => pictured(image, text) };
  }
  if (file && !text.trim()) text = await fileText(file).then((read) => read.text, () => "");
  if (!text.trim()) return null;
  const pages = typed(text, title);
  return { count: pages.length, page: async (n) => pages[n]() };
}

/** "Pages 21–40", for a file that's taken in parts. */
export const partName = (part, count) => `Pages ${part * PART + 1}–${Math.min(count, (part + 1) * PART)}`;
/** Which part of a long file: a number from 0, or -1 when it's closed. */
export const whichPart = async (count) => (count <= PART ? 0 : glassDialog({
  title: "Which pages?", message: "A long file is easier to write on in parts.",
  buttons: Array.from({ length: Math.ceil(count / PART) }, (_, part) => partName(part, count)),
}));
export const cannotShow = () => glassAlert({ title: "This file can’t be shown as pages", message: "Save it as a PDF first, then add it again." });
/** The pages of one part, each kept as a picture right away: all of them at once wouldn't fit in the memory. */
export async function keepPart(pages, part) {
  const kept = [];
  for (let n = part * PART; n < Math.min(pages.count, (part + 1) * PART); n++) {
    const { canvas, w, h, text } = await pages.page(n);
    kept.push({ picture: await keepPage(canvas, text), w, h });
    canvas.width = canvas.height = 0;
  }
  return kept;
}
