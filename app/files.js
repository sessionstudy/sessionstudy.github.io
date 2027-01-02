// Files the Coach works from, several at once: a Word page, the slides and a
// photo of the board. They're read one by one here, on this device, and
// answered from together (CoachFiles in the app).
import * as E from "./engine.js";
import * as D from "./data.js";
import { documentLines, csvColumns } from "./wordlist.js";
import { MAX_BYTES, OFFICE_TYPES, decoded, officeText, joinedLines, unwrapped } from "./office.js";
import { readPage } from "./pagetext.js";

/** how much of one file is read, and how much of all of them the tools look at */
export const FILE_ROOM = 40000;
export const READING_ROOM = 24000;

const REASON = {
  pdf: "This PDF could not be opened.",
  kind: "SESSION reads PDF, Word, PowerPoint, Excel and text files, and photos.",
  needsPDF: "Save it as a PDF first, then choose it again.",
  // the app reads a scan by itself; a browser needs the photo
  scan: "Its pages are pictures. Take photos of them and add those.",
  empty: "No readable text was found. Try a clearer image or paste the important section.",
  large: "This file is too large for a quick on-device session. Choose a file under 30 MB or paste the relevant section.",
};
// what only its own app can open
const CLOSED = new Set(["pages", "numbers", "key", "doc", "ppt", "xls"]);
const typeOf = (name) => (/\.([^.]+)$/.exec(name)?.[1] || "").toLowerCase();
const isPhoto = (file) => file.type.startsWith("image/") || ["jpg", "jpeg", "png", "heic", "heif", "tif", "tiff", "gif", "webp"].includes(typeOf(file.name));

// a film or a sound file has signs in it that no text has
export function looksLikeText(text) {
  const start = [...text.slice(0, 4000)];
  const odd = start.filter((c) => (c < " " && !"\t\n\f\r".includes(c)) || c === "\ufffd").length;
  return start.length > 0 && odd * 100 <= start.length;
}

/** `{text, shortened}` of a file; throws an error that says why it can't be read. */
export async function fileText(file, limit = FILE_ROOM) {
  const type = typeOf(file.name);
  const fail = (why) => { throw new Error(REASON[why]); };
  if (CLOSED.has(type)) fail("needsPDF");
  if (file.size > MAX_BYTES) fail("large");
  let text;
  if (type === "pdf" || type === "rtf") {
    const lines = await documentLines(file, { pages: 60 }).catch(() => null);
    if (!lines) fail(type === "pdf" ? "pdf" : "kind");
    text = lines.join("\n");
    if (type === "pdf") text = unwrapped(text);
    if (type === "pdf" && !text.trim()) fail("scan");
  } else {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (OFFICE_TYPES.has(type)) {
      text = await officeText(bytes, type, limit + 1).catch(() => null);
      if (text === null) fail("kind");
    } else {
      text = decoded(bytes);
      if (bytes.length && !looksLikeText(text)) fail("kind");
      if (type === "csv") text = joinedLines(text.split(/\r\n|\r|\n/).map(csvColumns));
      if (type === "tsv") text = joinedLines(text.split(/\r\n|\r|\n/));
    }
  }
  text = text.replaceAll("\0", "").trim();
  const clean = text.slice(0, limit).trim();
  if (clean.length < 20) fail("empty");
  return { text: clean, shortened: text.length > limit };
}

const titleOf = (name) => name.replace(/\.[^.\s]+$/, "").replace(/[-_]+/g, " ").trim() || name;

// what's written on top of the page, else the day it was added
function photoName(text) {
  const title = E.topic(text.split("\n"));
  return title !== "your notes" && title.length <= 40 ? title : `Photo notes ${new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
}
// the words on a photo; null when there were none, or it was closed
function photoText(photo, place, button, waiting) {
  return new Promise((done) => {
    readPage({
      ...waiting, photo, titles: [place || "Text from a photo", "Scan a page"], what: "page", placeholder: "The text from the page", button,
      check: (lines) => (lines.join("\n").trim().length < 20 ? "That’s very short. Copy the whole page." : ""),
      onText: (lines) => done(lines.map((l) => l.trim()).filter(Boolean).join("\n")),
      onClosed: () => setTimeout(() => done(null), 0),
    });
  });
}

/** Reads what was picked, one after the other. `{docs, problems, shortened}` */
export async function readFiles(files, { onStep = () => {}, onArriving, still, button = "Add to the Coach" } = {}) {
  const docs = [], problems = [], shortened = [];
  const photos = files.filter(isPhoto);
  for (const [i, file] of files.entries()) {
    onStep(i + 1, files.length);
    try {
      if (isPhoto(file)) {
        const text = await photoText(file, photos.length > 1 ? `Photo ${photos.indexOf(file) + 1} of ${photos.length}` : "", button, { onStep: onArriving, still });
        if (text) docs.push({ id: D.uid(), title: photoName(text), type: "jpg", text: text.slice(0, FILE_ROOM), subject: "", stored: false, source: file });
        continue;
      }
      const read = await fileText(file);
      const doc = { id: D.uid(), title: titleOf(file.name), type: typeOf(file.name), text: read.text, subject: "", stored: false, ...(typeOf(file.name) === "pdf" ? { source: file } : {}) };
      docs.push(doc);
      if (read.shortened) shortened.push(doc.title);
    } catch (e) { problems.push({ name: file.name, reason: Object.values(REASON).includes(e.message) ? e.message : REASON.kind }); }
  }
  return { docs, problems, shortened };
}

/** What to say when something didn't fit or couldn't be read; "" when all went well. */
export function uploadMessage(problems, shortened) {
  const parts = [];
  if (problems.length === 1) parts.push(`“${problems[0].name}” couldn’t be read. ${problems[0].reason}`);
  else if (problems.length) parts.push(`These couldn’t be read:\n${problems.map((p) => `• ${p.name}: ${p.reason}`).join("\n")}`);
  if (shortened.length) parts.push(`${shortened.map((n) => `“${n}”`).join(", ")} ${shortened.length === 1 ? "is" : "are"} very long, so I read the first part.`);
  return parts.join("\n\n");
}

/** New uploads join the open ones; the same file again takes its older copy's place. */
export function addingFiles(fresh, open) {
  const result = open.slice();
  for (const f of fresh) {
    const i = result.findIndex((o) => o.id === f.id || (!o.stored && o.title === f.title && o.type === f.type));
    if (i < 0) result.push(f); else result[i] = f;
  }
  return result;
}

/** Several files that read like one: a short file keeps all of its text and the long ones share the rest of the room. */
export function combining(files) {
  if (files.length < 2) return files[0] || null;
  let room = READING_ROOM;
  const share = new Map();
  files.slice().sort((a, b) => a.text.length - b.text.length).forEach((f, i) => {
    share.set(f.id, Math.min(f.text.length, Math.floor(room / (files.length - i))));
    room -= share.get(f.id);
  });
  const title = `${files[0].title} and ${files.length - 1} more`;
  // the names stand on top as the title; each file's own title is a label, not a sentence to learn
  const texts = files.map((f) => {
    const lines = f.text.slice(0, share.get(f.id)).split(/\r?\n/);
    return (E.topic(lines) === "your notes" ? lines : lines.slice(1)).join("\n");
  });
  return { id: files[0].id, subject: files.find((f) => f.subject)?.subject || "", title, text: [title.slice(0, 60), ...texts].join("\n\n"), stored: files.every((f) => f.stored), parts: files };
}
/** every file on its own, for finding which one an answer is in */
export const filesOf = (doc) => (doc.parts?.length ? doc.parts : [doc]);
