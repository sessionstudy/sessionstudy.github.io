// Notes, like the app's NotesView: write it once, study it right away.
// While you write, the page shows what matters (the three key ideas, or for a
// word list the three words that need practice); one tap turns the note into
// The First Two Minutes. Plus "Read to me".
import * as E from "./engine.js";
import * as D from "./data.js";
import { cardColumns, esc, haptic, highlight, isPad, isWide, openPage, closeAllPages, popMenu, glassAlert, glassDialog, sayWord, stopVoice, voiceLanguage, SPEAKER, SF } from "./ui.js";
import { findTest, testBadge } from "./testdate.js";
import { makePdf, shareFile } from "./pdf.js";
import { choosePage, readPage, showProblem } from "./pagetext.js";
import { documentLines } from "./wordlist.js";
import { subjectStyle, subjectSymbol } from "./look.js";
import { guessTermLanguage } from "./buddy.js";
import { startExperience } from "./app.js";
import { ROWS_PER_PAGE, rowsOf } from "./paper.js";
import { hasWriting, inkCover, inkFile, inkOfPages, inkParts, inkPreview, isHandwritten, loadInk, pageColor, removeInk, saveInk, typedOn } from "./ink.js";
import { openInkPage } from "./inkpage.js";
import { CALCULATOR, openCalculator } from "./calculator.js";
import { MIC, voicePlayer, voiceRecorder, voicesCard } from "./voice.js";
import { adding, FIND, openFinder, wordAt } from "./notefind.js";
import { openTranslation, TRANSLATE } from "./translate.js";
import { cannotShow, keepPart, openPages, PART, partName, whichPart } from "./filepages.js";
import { dropFile, dropPictures, dropVoices, fileOf } from "./pictures.js";

const MIN_LINES = 3;
/** What a page of handwriting is called until it gets a title */
const UNTITLED = "Handwritten note";
/** and one that's only spoken */
const SPOKEN = "Voice note";
const LANGUAGE_NAMES = { es: "Spanish", en: "English", de: "German", fr: "French", hu: "Hungarian" };
const linesOf = (text) => String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
// lists, like in Notes: a box or a dot at the start of a line
const UNCHECKED = "☐ ", CHECKED = "☑ ", BULLET = "• ";
const MARKS = [UNCHECKED, CHECKED, BULLET];
const plain = (line) => line.replace(/^(☐|☑|•)\s*/, "");

const ICON = {
  // SF Symbols' waveform: a note that's only spoken
  wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5v3M8 7.5v9M12 4v16M16 7.5v9M20 10.5v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="5.5" y="5.5" width="13" height="13" rx="2.6"/></svg>',
  all: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="4.5" y="7.4" width="15" height="14.6" rx="3"/><path style="stroke-width:1.5" d="M6.8 5.1h10.4M8.2 2.6h7.6"/></svg>',
  pinFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M9 3h6l-1 6 3.5 3.5V14H13v6.5l-1 1.5-1-1.5V14H6.5v-1.5L10 9z"/></svg>',
  find: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.6"/><path d="m15.4 15.4 5.1 5.1"/></svg>',
  calendar: SF.calendar,
  // SF Symbols' square.and.pencil, the app's New note
  compose: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.5 4.5H6.8a2.3 2.3 0 0 0-2.3 2.3v10.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3v-4.7"/><path d="M17.7 3.7a1.9 1.9 0 0 1 2.7 2.7l-7.9 7.9-3.5.8.8-3.5z"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" fill-rule="evenodd" d="M5.7 3.6h12.6a3 3 0 0 1 3 3v10.8a3 3 0 0 1-3 3H5.7a3 3 0 0 1-3-3V6.6a3 3 0 0 1 3-3zM5.6 8.4a.7.7 0 0 0-.7.7v8.3a.8.8 0 0 0 .8.8h12.6a.8.8 0 0 0 .8-.8V9.1a.7.7 0 0 0-.7-.7zM7.9 10.9h8.3a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5zm0 3.6h5.4a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5z"/></svg>',
  words: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V17A2.5 2.5 0 0 1 4 14.5v-9Z"/><path class="cut" d="m8.8 14 3.2-8 3.2 8M10 11.2h4"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path class="cut" d="M9 11.5h6v4.5H9zM10.2 11.5V10a1.8 1.8 0 0 1 3.6 0v1.5"/></svg>',
  atom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="6" cy="12" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="18" cy="12" r="1.8"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="f" x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
  again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 6v12L4 12zM20 6v12l-8-6z"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 6v12l8-6zM4 6v12l8-6z"/></svg>',
  hare: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17c2-4 6-6 10-6l3-5 1 5c1.5.5 2.5 1.8 2.5 3.5S19 18 17 18H7"/><circle class="f" cx="17.5" cy="13" r=".9"/></svg>',
  tortoise: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15c0-3.5 3-6 7-6s7 2.5 7 6zM17 13h2.5a1.5 1.5 0 0 1 0 3H17M6 15v3M14 15v3"/></svg>',
  textSize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19 8 6l5 13M4.8 14.5h6.4M14 19l3.5-9 3.5 9M15.2 16h4.6"/></svg>',
  // pencil.tip, on its own and in its circle
  nib: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 7.4 20.5M12 3.2l4.6 17.3M9 14.6c1.9 1.3 4.1 1.3 6 0"/><path class="f" d="M12 2.6 10.6 8h2.8z"/></svg>',
  nibCircle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="ring" cx="12" cy="12" r="9.5"/><path class="cut" d="M12 5.6 8.8 18.4M12 5.6l3.2 12.8M9.7 14.4c1.4 1 3.2 1 4.6 0"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 9H7.3A1.8 1.8 0 0 0 5.5 10.8v7.9a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-7.9A1.8 1.8 0 0 0 16.7 9h-1.2M12 14.5V3.2M8.7 6.3 12 3l3.3 3.3"/></svg>',
  books: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="3" y="4" width="4.6" height="16" rx="1.2"/><rect class="f" x="8.6" y="6" width="4.6" height="14" rx="1.2"/><path class="f" d="m14.6 6.1 3-.8a1 1 0 0 1 1.2.7l3.2 12a1 1 0 0 1-.7 1.2l-2.9.8a1 1 0 0 1-1.2-.7L13.9 7.3a1 1 0 0 1 .7-1.2z"/></svg>',
  tray: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 13.5 6 5.5h12l2.5 8v4a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5zM3.5 13.5h5l1.2 2.2h4.6l1.2-2.2h5"/></svg>',
  textScan: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8 9h8M8 12h8M8 15h5"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6"/></svg>',
  done: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="m8 12.3 2.7 2.7L16 9.6"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="5.5" cy="7" r="3.2"/><path class="cut" d="m4.2 7.1 1 1 1.7-2"/><circle cx="5.5" cy="17" r="2.6"/><path d="M12 7h9M12 17h9"/></svg>',
  bullets: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h12M9 12h12M9 17.5h12"/><g class="f"><circle cx="4.3" cy="6.5" r="1.3"/><circle cx="4.3" cy="12" r="1.3"/><circle cx="4.3" cy="17.5" r="1.3"/></g></svg>',
  sparkles: SF.sparkles,
  bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 5.5a5.3 5.3 0 0 0-3.2 9.5c.5.4.8 1 .8 1.6v.4h4.8v-.4c0-.6.3-1.2.8-1.6A5.3 5.3 0 0 0 12 5.5zM9.8 18.2h4.4v1.3a1.5 1.5 0 0 1-1.5 1.5h-1.4a1.5 1.5 0 0 1-1.5-1.5z"/><path d="M12 1.5v1.5M3.5 5.2l1.3.9M20.5 5.2l-1.3.9M2 11.5h1.7M22 11.5h-1.7"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5M17.5 7a7 7 0 0 1 0 10M20 4.5a10.5 10.5 0 0 1 0 15"/></svg>',
};

// ---------- a note's parts ----------
// The web keeps each note as one page of text (its first line is the title);
// the editor shows the title and the body apart, like the app.
function split(note) {
  const lines = linesOf(note.text);
  const title = (note.title || "").trim();
  // the first line is the title line ("Forces and motion (test Friday!!)" for "Forces and motion")
  if (lines.length && title && lines[0].toLowerCase().startsWith(title.toLowerCase())) return { title: lines[0], body: lines.slice(1) };
  return { title, body: lines };
}
// what there is to learn from: the lines, and what's on the sticky notes of its handwritten page
const studied = (note) => { const { title, body } = split(note); return { title, body: [...body, ...linesOf(note.stickies)] }; };
const pageTitle = (title) => title.trim() || "My notes";

// What matters so far: nothing yet, three ideas, or a word list
export function insightOf(title, rawLines) {
  const bodyLines = rawLines.map(plain).filter(Boolean);
  if (bodyLines.length < MIN_LINES) return { kind: "short" };
  const page = [pageTitle(title), ...bodyLines];
  const pairs = E.vocabularyPairs(page);
  if (pairs) {
    const r = E.distill(page);
    const language = guessTermLanguage(pairs.map((p) => p.term));
    return { kind: "words", count: pairs.length, language, practise: r.prompts.map((p) => p.answer) };
  }
  const ideas = E.distill(page).ideas.map((i) => i.sentence);
  return ideas.length ? { kind: "ideas", ideas } : { kind: "short" };
}
const summaryOf = (insight) => insight.kind === "words"
  ? `${insight.count} ${LANGUAGE_NAMES[insight.language] ? `${LANGUAGE_NAMES[insight.language]} ` : ""}words`
  : insight.kind === "ideas" ? (insight.ideas.length === 1 ? "1 key idea" : `${insight.ideas.length} key ideas`) : null;

// a long note is cut into pages of twelve rows: one page at a time
function pagesOf(title, rawLines) {
  const chunks = [];
  let used = ROWS_PER_PAGE;
  for (const line of rawLines.map(plain).filter(Boolean)) {
    const rows = rowsOf(line).length;
    if (used + rows > ROWS_PER_PAGE) { chunks.push([]); used = 0; }
    chunks.at(-1).push(line);
    used += rows;
  }
  // a last page too short to work with joins the one before
  if (chunks.length > 1 && chunks.at(-1).length < MIN_LINES) chunks.at(-2).push(...chunks.pop());
  return chunks.map((lines, i) => [chunks.length > 1 ? `${pageTitle(title)} (page ${i + 1} of ${chunks.length})` : pageTitle(title), ...lines]);
}

// The next two minutes, worked out from the latest note with enough in it:
// its first page and first small step (TwoMinuteStart in the app)
export function nextTwoMinutes() {
  const [note] = startingNotes(1);
  return note ? { ...note, step: E.distill(note.page).firstStep } : null;
}

// the latest notes with enough in them, each as its first page
export function startingNotes(limit = 2) {
  const stamp = (n) => n.updatedAt || `${n.updated || n.created || ""}T00:00:00`;
  return D.library.all().slice().sort((a, b) => stamp(b).localeCompare(stamp(a)))
    .map(studied).filter(({ body }) => body.length >= MIN_LINES).slice(0, limit)
    .map(({ title, body }) => ({ noteTitle: title || body[0] || "Your note", page: pagesOf(title, body)[0] }));
}

// any note with enough in it is two minutes away from a first step
function firstPageOf(note) {
  const { title, body } = studied(note);
  return body.length >= MIN_LINES ? pagesOf(title, body)[0] : null;
}

// A material's file, as it's kept: its text, and the handwriting as a picture.
export async function saveNoteFile(note) {
  const { title, body } = split(note);
  const name = (plain(title || body[0] || "Note").replace(/[\\/:*?"<>|]/g, "").slice(0, 60) || "Note");
  const files = [new File([[title, "", ...body].join("\n")], `${name}.txt`, { type: "text/plain" })];
  const ink = loadInk(note);
  if (ink) {
    const blob = await inkFile(ink);
    files.push(new File([blob], `${name} (handwriting).png`, { type: "image/png" }));
  }
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files, title: name }); return; } catch (error) { if (error.name === "AbortError") return; }
  }
  for (const file of files) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.append(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
  }
}

// The note as a PDF, laid out like NotePDF in the app: the title, the lines, the handwriting in dark ink
async function shareNotePdf(note, bodyText) {
  const { title, body } = split(note);
  const heading = plain(title || body[0] || "Note");
  const ink = loadInk(note);
  const lines = (bodyText ?? body.join("\n")).split("\n");
  // pages of handwriting with nothing typed need no cover in front of them
  const blocks = ink?.paper.sheets && !lines.some((line) => line.trim()) ? []
    : [{ text: heading, size: 24, weight: 700, gap: 14 }, ...lines.map((line) => ({ text: line, size: 14, color: "#555", gap: 4 }))];
  if (ink) blocks.push(...(await inkParts(ink, 595 - 96, 842 - 96)).map((part) => ({ ...part, before: 12 })));
  const name = heading.replace(/[\\/:*?"<>|%]/g, "").slice(0, 60) || "Note";
  const day = D.toDate(note.updated || D.today()).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  await shareFile(await makePdf({ name, footer: `SESSION · ${day}`, blocks }));
}
// Return after a list line carries the list on; Return on an empty item ends it
function continueList(area, e) {
  const { value, selectionStart: at, selectionEnd } = area;
  if (at !== selectionEnd) return;
  const lineStart = value.lastIndexOf("\n", at - 1) + 1;
  const line = value.slice(lineStart, at);
  const mark = MARKS.find((m) => line.startsWith(m));
  if (!mark) return;
  e.preventDefault();
  if (line === mark) {
    area.setRangeText("", lineStart, at, "end");
  } else {
    const next = mark === CHECKED ? UNCHECKED : mark;
    area.setRangeText(`\n${next}`, at, at, "end");
  }
  area.dispatchEvent(new Event("input", { bubbles: true }));
}

// the list buttons: the cursor's line starts with the mark, or loses it
function setMark(area, mark) {
  const { value, selectionStart: at } = area;
  const lineStart = value.lastIndexOf("\n", at - 1) + 1;
  const current = MARKS.find((m) => value.startsWith(m, lineStart));
  const same = current === mark || (current === CHECKED && mark === UNCHECKED);
  area.setRangeText(same ? "" : mark, lineStart, lineStart + (current?.length || 0), "end");
  const cursor = Math.max(lineStart, at - (current?.length || 0)) + (same ? 0 : mark.length);
  area.focus();
  area.setSelectionRange(cursor, cursor);
  area.dispatchEvent(new Event("input", { bubbles: true }));
}

// a tap on a box ticks it (or unticks it)
function tickBox(area) {
  const { value, selectionStart: at, selectionEnd } = area;
  if (at !== selectionEnd) return false;
  const lineStart = value.lastIndexOf("\n", at - 1) + 1;
  if (at - lineStart > 1) return false;
  const now = value.startsWith(UNCHECKED, lineStart) ? CHECKED : value.startsWith(CHECKED, lineStart) ? UNCHECKED : null;
  if (!now) return false;
  area.setRangeText(now, lineStart, lineStart + now.length, "preserve");
  const lineEnd = value.indexOf("\n", lineStart);
  const end = lineEnd === -1 ? area.value.length : lineEnd;
  area.setSelectionRange(end, end);
  area.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

// "9 hours ago", "yesterday", "last week": the words of the app's .relative(presentation: .named)
const AGO = typeof Intl !== "undefined" && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat("en", { numeric: "auto" }) : null;
function relative(note) {
  const day = note.updated || note.created || D.today();
  if (!AGO) return D.niceDate(day);
  const days = D.daysBetween(day, D.today());
  if (note.updatedAt && days <= 1) {
    const seconds = Math.max(0, (Date.now() - Date.parse(note.updatedAt)) / 1000);
    if (seconds < 1) return "now";
    if (seconds < 60) return AGO.format(-Math.floor(seconds), "second");
    if (seconds < 3600) return AGO.format(-Math.floor(seconds / 60), "minute");
    if (seconds < 86400) return AGO.format(-Math.floor(seconds / 3600), "hour");
  }
  if (days < 7) return AGO.format(-Math.max(0, days), "day");
  if (days < 30) return AGO.format(-Math.floor(days / 7), "week");
  if (days < 365) return AGO.format(-Math.floor(days / 30.4), "month");
  return AGO.format(-Math.floor(days / 365), "year");
}

// ======================================================================
// The notes list
// ======================================================================
const EXAMPLES = [
  { key: "physics", title: "Physics notes", icon: ICON.atom, color: "#7ab8e6", noteTitle: E.SAMPLE.transcript[0].replace(/\s*\(.*\)\s*$/, ""), lines: E.SAMPLE.transcript.slice(1), subject: "Physics" },
  { key: "spanish", title: "Spanish words", icon: ICON.words, color: "#fa7366", noteTitle: "Spanish words", subject: "Languages",
    lines: ["el perro – the dog", "la familia – the family", "la ventana – the window", "el animal – the animal", "el queso – the cheese", "el hotel – the hotel", "la playa – the beach", "el chocolate – the chocolate", "la luna – the moon", "el color – the color", "Tip: el words are masculine, la words feminine"] },
];

// A note looks like the page it is (NoteSheet in the app): its own handwriting
// on its own paper, or the words typed in it, with what matters marked.
const covers = new Map();
const coverKey = (n) => `${n.id} ${n.updatedAt || n.updated || ""}`;
function sheetHtml(n) {
  if (isHandwritten(n)) {
    const ink = loadInk(n), cover = covers.get(coverKey(n));
    return `<span class="nt-sheet" aria-hidden="true" style="background:${ink ? pageColor(ink.paper) : "#0b0a13"}"${cover ? "" : ` data-cover="${n.id}"`}>${cover ? `<img src="${cover}" alt="">` : ""}</span>`;
  }
  const { title, body } = split(n);
  const lines = body.map((line) => line.trim()).filter(Boolean).slice(0, 12);
  if (!lines.length) return `<span class="nt-sheet words none" aria-hidden="true">${n.voices?.length ? ICON.wave : ICON.note}</span>`;
  const words = / words$/.test(n.summary || "");
  const found = !words && isWide() ? insightOf(title, body) : null;
  const ideas = found?.kind === "ideas" ? found.ideas : [];
  const styled = (line) => {
    const dash = words ? line.search(/ [–-] /) : -1;
    if (dash > 0) return `<b>${esc(line.slice(0, dash))}</b>${esc(line.slice(dash))}`;
    return ideas.some((idea) => idea.includes(plain(line)) || line.includes(idea)) ? `<mark>${esc(line)}</mark>` : esc(line);
  };
  return `<span class="nt-sheet words" aria-hidden="true"><span>${lines.map((line) => `<i>${styled(line)}</i>`).join("")}</span></span>`;
}
// the list comes in first, then the pages in it
async function drawCovers(host) {
  for (const sheet of host.querySelectorAll("[data-cover]")) {
    const n = D.library.all().find((x) => x.id === sheet.dataset.cover), ink = n && loadInk(n);
    sheet.removeAttribute("data-cover");
    const cover = ink ? await inkCover(ink).catch(() => "") : "";
    if (!cover) continue;
    covers.set(coverKey(n), cover);
    sheet.innerHTML = `<img src="${cover}" alt="">`;
  }
}

/** `notebook` is a subject's name: only its notes; null is every note. A material (a file) isn't a note. */
export function openNotesPage(notebook = null) {
  let query = "";
  const allNotes = () => D.library.all().filter((n) => !n.file);
  const stamp = (n) => n.updatedAt || `${n.updated || n.created || ""}T00:00:00`;
  const groupOf = (n) => {
    if (n.pinned) return "Pinned";
    const d = D.daysBetween(n.updated || n.created || D.today(), D.today());
    return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? "Previous 7 Days" : "Earlier";
  };
  // on a wide screen every card says when it's from: only the pinned ones stand apart
  const groups = () => (isWide() ? ["Pinned", "Recent"] : ["Pinned", "Today", "Yesterday", "Previous 7 Days", "Earlier"]);

  function rowHtml(n) {
    const { title, body: lines } = split(n);
    const preview = plain(title ? lines[0] || "" : lines[1] || "");
    const style = n.subject ? subjectStyle(n.subject) : null;
    return `<div class="nt-row lum">
      <button class="nt-open" type="button" data-nt-open="${n.id}">
        ${sheetHtml(n)}
        <span class="nt-text"><b>${n.pinned ? `<i class="nt-pin" role="img" aria-label="Pinned">${ICON.pinFill}</i>` : ""}${esc(plain(title || lines[0] || "New note"))}${isHandwritten(n) ? ` <i class="nt-hand" role="img" aria-label="Written by hand">${ICON.nib}</i>` : ""}</b>${preview ? `<small>${esc(preview)}</small>` : ""}
          <em>${n.subject ? `<span class="nt-book" style="--c:${style.color}">${subjectSymbol(n.subject)}${esc(n.subject)}</span>` : ""}<span class="nt-when">${esc(relative(n))}</span>${n.summary ? `<span class="nt-sum">&nbsp;· ${esc(n.summary)}</span>` : ""}</em></span>${firstPageOf(n) ? "" : ICON.chev}</button>
      ${firstPageOf(n) ? `<button class="nt-two" type="button" data-nt-two="${n.id}" aria-label="Two minutes with ${esc(title || "this note")}. Opens The First Two Minutes with this note">${ICON.play}<span>2 min</span></button>` : ""}
      <div class="nt-menu" role="menu" aria-label="${esc(title || "This note")}" hidden>
        <button type="button" data-nt-pin="${n.id}">${ICON.pinFill}<span>${n.pinned ? "Unpin" : "Pin"}</span></button>
        <button type="button" data-nt-read="${n.id}">${ICON.speaker}<span>Read to me</span></button>
        <button type="button" class="danger" data-nt-del="${n.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg><span>Delete</span></button></div>
    </div>`;
  }

  // the notes in the chosen notebook that match the search, grouped like Notes
  function listHtml() {
    const q = query.trim();
    const notes = allNotes().sort((a, b) => stamp(b).localeCompare(stamp(a)))
      .filter((n) => !notebook || n.subject === notebook)
      .filter((n) => !q || D.matches(`${n.title} ${D.noteWords(n)}`, q));
    if (!notes.length) return q ? `<p class="muted center nt-none">No notes with “${esc(query)}”.</p>` : emptyHtml();
    const names = groups();
    return names.map((g) => {
      const members = notes.filter((n) => (names.length === 2 && !n.pinned ? "Recent" : groupOf(n)) === g);
      const only = names.length === 2 && members.length === notes.length;
      return members.length ? `<section class="nt-sec"><p ${only ? "hidden" : ""} class="nt-group ${g === "Pinned" ? "pinned" : ""}">${g === "Pinned" ? ICON.pinFill : ICON.calendar}<span>${g}</span></p>${members.map(rowHtml).join("")}</section>` : "";
    }).join("");
  }

  function shelfHtml() {
    const all = allNotes();
    const books = D.allSubjects().map((s) => ({ name: s.name, count: all.filter((n) => n.subject === s.name).length })).filter((b) => b.count);
    if (!books.length) return "";
    const chip = (name, count, label) => `<button class="nt-chip ${notebook === name ? "on" : ""}" type="button" data-nt-book="${esc(name || "")}" style="--c:${name ? subjectStyle(name).color : "#b59cf0"}" aria-pressed="${notebook === name}">${name ? subjectSymbol(name) : ICON.all}<span>${esc(label)}</span><em>${count}</em></button>`;
    return `<div class="nt-shelf" role="group" aria-label="Notebooks">${chip(null, all.length, "All notes")}${books.map((b) => chip(b.name, b.count, b.name)).join("")}</div>`;
  }

  const newNote = () => { haptic(); openNoteEditor(null, notebook ? { title: "", body: "", subject: notebook } : null); };
  // a page with no notes yet: every way to start one
  function emptyHtml() {
    const way = (attributes, icon, color, title, text) => `<button class="nt-way" type="button" ${attributes} style="--c:${color}"><i>${icon}</i><span><b>${esc(title)}</b><small>${esc(text)}</small></span></button>`;
    return `<article class="acard lum nt-empty" style="--acc:#ff9f0a">
      <span class="nt-empty-ico">${ICON.note}</span>
      <h3>${notebook ? `Your first ${esc(notebook)} note` : "Your first note"}</h3>
      <p>Give it a title and it’s easy to find again: by its title, its subject, or any word in it.</p>
      <div class="nt-ways">
        ${isPad() ? way('data-nt="draw"', ICON.nibCircle, "#b59ce3", "Write by hand", "With Apple Pencil, or your finger.") : ""}
        ${way('data-nt="snap"', ICON.textScan, "#5ac8fa", "Snap a page", "SESSION reads the text from it.")}
        ${EXAMPLES.map((x) => way(`data-nt-ex="${x.key}"`, x.icon, x.color, x.title, x.key === "spanish" ? "An example word list." : "An example, to see what happens.")).join("")}
      </div></article>`;
  }
  const page = openPage({
    title: "Notes", className: "rounded", large: true,
    back: "Home",
    action: { label: "New note", icon: ICON.compose, run: newNote },
    render(body) {
      body.innerHTML = `<div class="ap-wrap nt-page" data-cols>
        <h2 class="nt-title" data-col="l" tabindex="-1">Notes</h2>
        <label class="ios-search nt-search" data-col="r">${ICON.find}<input type="search" placeholder="Search your notes" value="${esc(query)}" aria-label="Search your notes" autocomplete="off" enterkeyhint="search"></label>
        <p class="muted lead" data-col="l">${isPad() ? "Type, dictate, snap a page or write by hand." : "Type, dictate or snap a page."} While you write, SESSION shows what matters, and one tap turns a note into your first two minutes.</p>
        <button class="btn primary wide" data-col="l" type="button" data-nt="new">${ICON.compose}<span>New note</span></button>
        <div class="nt-shelf-host" data-col="l">${shelfHtml()}</div>
        <div class="nt-list" data-col="r">${listHtml()}</div>
      </div>
      <div class="nt-help-wrap">
        <div class="nt-help-menu" role="menu" aria-label="Try an example" hidden>
          <p class="nt-help-h">Try an example</p>
          ${EXAMPLES.map((x) => `<button type="button" role="menuitem" data-nt-ex="${x.key}">${x.icon}<span>${esc(x.title)}</span></button>`).join("")}
          <p class="nt-help-foot">${ICON.lock}<span>Notes stay in this browser.</span></p>
        </div>
        <button class="nt-help" type="button" data-nt-help aria-label="Try an example note" aria-expanded="false" aria-haspopup="menu"><span aria-hidden="true">?</span></button>
      </div>`;
      body.querySelector(".nt-search input").addEventListener("input", (e) => find(e.target.value));
      drawCovers(body);
    },
  });
  function find(text) {
    query = text;
    page.body.querySelector(".nt-list").innerHTML = listHtml();
    drawCovers(page.body);
  }
  const redraw = () => {
    page.body.querySelector(".nt-shelf-host").innerHTML = shelfHtml();
    page.body.querySelector(".nt-list").innerHTML = listHtml();
    drawCovers(page.body);
  };
  // turned sideways the rows become cards, and back
  let wide = isWide();
  const turned = () => { if (!page.page.isConnected) { removeEventListener("resize", turned); return; } if (wide !== isWide()) { wide = isWide(); redraw(); } };
  addEventListener("resize", turned);
  page.page.addEventListener("page-refresh", () => page.rerender());
  // the header a list is at turns to glass with the bar above it
  page.body.addEventListener("scroll", () => {
    const pin = page.body.querySelector(".nt-search")?.getBoundingClientRect().bottom;
    for (const head of page.body.querySelectorAll(".nt-group")) head.classList.toggle("stuck", page.body.scrollTop > 34 && head.getBoundingClientRect().top <= pin + 12);
  }, { passive: true });

  // a long press (or a right click) on a note opens Pin, Read to me and
  // Delete, like the app's context menu
  let press = null;
  const showMenu = (row) => {
    page.body.querySelectorAll(".nt-menu").forEach((m) => (m.hidden = true));
    const menu = row.querySelector(".nt-menu");
    if (menu) { menu.hidden = false; haptic(20); menu.querySelector("button")?.focus({ preventScroll: true }); }
  };
  const stopPress = () => { if (press) clearTimeout(press.timer); };
  page.body.addEventListener("pointerdown", (e) => {
    const row = e.target.closest(".nt-row");
    press = null;
    if (!row || e.target.closest(".nt-menu, .nt-two")) return;
    const p = { x: e.clientX, y: e.clientY, fired: false };
    p.timer = setTimeout(() => { p.fired = true; showMenu(row); }, 480);
    press = p;
  });
  page.body.addEventListener("pointermove", (e) => { if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8) stopPress(); });
  page.body.addEventListener("pointerup", stopPress);
  page.body.addEventListener("pointercancel", stopPress);
  page.body.addEventListener("contextmenu", (e) => {
    const row = e.target.closest(".nt-row");
    if (!row) return;
    e.preventDefault();
    stopPress();
    showMenu(row);
  });
  // the tap that ends a long press doesn't open the note
  page.body.addEventListener("click", (e) => {
    if (press?.fired) { e.stopPropagation(); e.preventDefault(); }
    press = null;
  }, true);

  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    const help = page.body.querySelector(".nt-help-menu");
    const showHelp = (on) => { help.hidden = !on; page.body.querySelector("[data-nt-help]").setAttribute("aria-expanded", String(on)); };
    if (!t) { page.body.querySelectorAll(".nt-menu").forEach((m) => (m.hidden = true)); showHelp(false); return; }
    const d = t.dataset;
    // the ? in the corner: two ready-made notes pop up, to see what happens without writing one first
    if (d.ntHelp !== undefined) { haptic(); showHelp(help.hidden); return; }
    showHelp(false);
    if (d.nt === "new") { newNote(); return; }
    if (d.nt) { haptic(); openNoteEditor(null, { title: "", body: "", subject: notebook || "", begin: d.nt }); return; }
    if (d.ntBook !== undefined) { haptic(); notebook = d.ntBook || null; redraw(); return; }
    if (d.ntPin) {
      const n = D.library.all().find((x) => x.id === d.ntPin);
      if (n) { D.library.update(n.id, { pinned: !n.pinned }); haptic(); redraw(); }
      return;
    }
    if (d.ntOpen) { openNoteEditor(d.ntOpen); return; }
    if (d.ntTwo) {
      const note = D.library.all().find((n) => n.id === d.ntTwo);
      const first = note && firstPageOf(note);
      if (first) { haptic(); closeAllPages(); startExperience(first); }
      return;
    }
    if (d.ntRead) {
      const n = D.library.all().find((x) => x.id === d.ntRead);
      if (n) { const { title, body } = studied(n); openReadToMe(title || null, body); }
      return;
    }
    if (d.ntDel) {
      removeNote(d.ntDel);
      redraw();
      return;
    }
    if (d.ntEx) {
      const x = EXAMPLES.find((ex) => ex.key === d.ntEx);
      // opened before: the same note again, not a copy
      const text = [x.noteTitle, ...x.lines].join("\n");
      const existing = D.library.all().find((n) => n.text === text);
      openNoteEditor(existing ? existing.id : null, existing ? null : { title: x.noteTitle, body: x.lines.join("\n"), subject: x.subject });
    }
  });
  return page;
}

// ======================================================================
// Writing a note
// ======================================================================
/** A note and everything that's kept with it. */
export function removeNote(id) {
  const note = D.library.all().find((n) => n.id === id);
  D.library.remove(id);
  removeInk(id);
  dropFile(id);
  dropVoices((note?.voices || []).map((v) => v.id));
}
/** The pages of a file that was uploaded, to write on: the note for them, or a new one. `onBusy` says when it's at work. */
export async function writeOnFile(material, onBusy = () => {}) {
  onBusy(true);
  try {
    const title = (material.title || "").trim() || "File";
    const pages = await openPages({ name: title, file: await fileOf(material.id), text: split(material).body.join("\n") });
    if (!pages) { cannotShow(); return; }
    onBusy(false);
    const part = await whichPart(pages.count);
    if (part < 0) return;
    let note = D.library.all().find((n) => n.fileOf === material.id && (n.filePart || 0) === part);
    if (!note) {
      onBusy(true);
      const kept = await keepPart(pages, part), name = pages.count > PART ? `${title}, ${partName(part, pages.count).toLowerCase()}` : title;
      note = { id: D.uid(), title: name, text: name, subject: material.subject || null, created: D.today(), updated: D.today(), updatedAt: new Date().toISOString(), ink: true, fileOf: material.id, filePart: part };
      if (!saveInk(note.id, inkOfPages(kept))) { dropPictures(kept.map((k) => k.picture)); throw new Error("full"); }
      D.library.add(note);
    }
    openNoteEditor(note.id, { begin: "draw" });
  } catch {
    glassAlert({ title: "There’s no room left in this browser", message: "These pages couldn’t be opened to write on. Delete a note you no longer need, then try again." });
  } finally { onBusy(false); }
}
/** "3 days ago · 3 key ideas" under a note on its subject's page */
export const noteLine = (note) => [relative(note), note.summary].filter(Boolean).join(" · ");
export function openNoteEditor(noteId, template = null) {
  let note = noteId ? D.library.all().find((n) => n.id === noteId) : null;
  const start = note ? split(note) : { title: template?.title || "", body: linesOf(template?.body) };
  if ([UNTITLED, SPOKEN].includes(start.title)) start.title = "";
  let subject = note ? note.subject || "" : template?.subject || "";
  let ink = loadInk(note);
  let inkImage = "";   // the handwriting as it shows on its card
  let saveTimer = null;
  let insightTimer = null;
  let lastInsight = null;
  let suggested = D.suggestSubject([start.title, ...start.body].join(" "));

  const read = (body) => ({ title: body.querySelector("#ne-title").value, lines: linesOf(body.querySelector("#ne-body").value) });

  // the lines, and what's on the sticky notes of the handwritten page
  const withStickies = (lines) => [...lines, ...linesOf(note?.stickies)];

  let savedText = note ? [start.title, ...start.body].filter(Boolean).join("\n") : "";
  function save(body) {
    const { title, lines } = read(body);
    if (!title.trim() && !lines.length) return;
    const text = [title.trim(), ...lines].filter(Boolean).join("\n");
    if (text === savedText) return; // nothing changed: the note keeps its place
    savedText = text;
    const insight = insightOf(title, withStickies(lines));
    const fields = { title: title.trim() || plain(lines[0] || "") || "New note", text, updated: D.today(), updatedAt: new Date().toISOString(), summary: summaryOf(insight) };
    if (note) note = D.library.update(note.id, fields);
    else note = D.library.add({ id: D.uid(), subject: subject || null, created: D.today(), ...fields });
  }

  function insightPanel(insight) {
    if (insight.kind === "short") return `<article class="acard ni ni-short lum"><p class="ni-h">${ICON.sparkles}<span>What matters</span></p>
      <p class="muted">Keep writing. After three lines, SESSION shows what matters here. It all happens on this device.</p></article>`;
    if (insight.kind === "ideas") return `<article class="acard ni ni-ideas lum"><p class="ni-h">${ICON.bulb}<span>What matters so far</span></p>
      ${insight.ideas.map((idea, i) => `<p class="ni-idea"><span style="background:${highlight(i)}">${i + 1}</span>${esc(idea)}</p>`).join("")}</article>`;
    const name = LANGUAGE_NAMES[insight.language];
    return `<article class="acard ni ni-words lum"><p class="ni-h">${ICON.words}<span>${name ? `Word list · ${name}` : "Word list"}</span></p>
      <p class="muted">${insight.count} words. These need practice first:</p>
      <div class="ni-chips">${insight.practise.map((w, i) => `<button type="button" data-hear="${esc(w)}" data-hear-lang="${insight.language}" style="background:${highlight(i)}">${SPEAKER}<span>${esc(w)}</span></button>`).join("")}</div></article>`;
  }

  // a test on the page: its cards are planned to finish before it
  const testNotice = (test) => (test ? `<div class="ne-test">${testBadge(test)}<span>Cards from this note finish the day before.</span></div>` : "");

  // which subject the note is saved to; "Save to Math" first when it looks like Math
  function notebookPill() {
    const style = subject ? subjectStyle(subject) : null;
    const guess = subject ? "" : suggested;
    return `${guess ? `<button class="ne-book guess" type="button" data-ne="guess" style="--c:${subjectStyle(guess).color}">${subjectSymbol(guess)}<span>Save to ${esc(guess)}</span></button>` : ""}<button class="ne-book ${guess ? "icon" : ""}" type="button" data-ne="book" style="--c:${style?.color || "#fff"}" aria-haspopup="menu" aria-label="Subject: ${esc(subject || "None")}">${style ? subjectSymbol(subject) : ICON.books}${guess ? "" : `<span>${esc(subject || "Save to a subject")}</span>`}</button>`;
  }

  // writing by hand is for iPad; a page that has some already shows it everywhere
  const handCard = () => (ink
    ? `<${isPad() ? 'button type="button" data-ne="draw" aria-label="Your handwriting. Opens a page to write on with Apple Pencil or your finger"' : 'div role="img" aria-label="Your handwriting"'} class="ne-hand has">${inkImage ? `<img src="${inkImage}" alt="">` : ""}<span class="ne-hand-row">${ICON.nib}<span>Kept with this note.</span>${isPad() ? "<b>Edit</b>" : ""}</span></${isPad() ? "button" : "div"}>`
    : isPad() ? `<button class="ne-hand" type="button" data-ne="draw"><i>${ICON.nibCircle}</i><span><b>Write by hand</b><small>With Apple Pencil, or your finger.</small></span>${ICON.chev}</button>` : "");
  async function showInk(body) {
    const spot = body.querySelector(".ne-hand-spot");
    inkImage = ink ? await inkPreview(ink).catch(() => "") : "";
    spot.innerHTML = handCard();
    // nothing typed: the handwriting is what the page shows first
    const host = body.querySelector(".ne"), leads = !!ink && !body.querySelector("#ne-body").value.trim();
    if (leads === host.classList.contains("ink-leads")) return;
    host.classList.toggle("ink-leads", leads);
    spot.dataset.col = leads ? "l" : "r";
    for (const part of host.querySelectorAll(".ne-box, .ne-tools, .ne-voices")) part.dataset.col = leads ? "r" : "l";
    const box = host.querySelector(".ne-box");
    if (host.querySelector(".card-cols")) [box.dataset.at, spot.dataset.at] = [spot.dataset.at, box.dataset.at];
    else if (leads) box.before(spot);
    else box.after(spot);
    cardColumns(host);
  }
  function keepInk(next, body, title) {
    ink = hasWriting(next) ? next : null;
    // the title above the page is the note's title
    const field = body.querySelector("#ne-title");
    if (title && title !== field.value.trim()) { field.value = title; follow(body); }
    save(body);
    const stickies = typedOn(next).join("\n") || undefined;
    const now = { ink: !!ink, drawing: undefined, stickies, updated: D.today(), updatedAt: new Date().toISOString() };
    const before = note && { ink: note.ink, drawing: note.drawing, stickies: note.stickies };
    if (note) note = D.library.update(note.id, now);
    else if (ink) note = D.library.add({ id: D.uid(), title: UNTITLED, text: UNTITLED, subject: subject || null, created: D.today(), ...now });
    if (!note) return;
    enable(true);
    if (saveInk(note.id, next)) { if (stickies !== before?.stickies) follow(body); return; }
    // what the note had before stays with it
    if (before) note = D.library.update(note.id, before);
    glassAlert({ title: "There’s no room left in this browser", message: "This page couldn’t be saved. Delete a note you no longer need, then tap Done again." });
  }

  function startHint(title, lines, insight) {
    if (lines.length < MIN_LINES) return "Three lines or more, and it’s ready.";
    if (pagesOf(title, lines).length > 1) return "A long note: you’ll pick the page to start with.";
    if (insight.kind === "words") return "The three hardest words first. Hear them, say them back.";
    return "Your note becomes one small step, two minutes, three cards.";
  }

  function follow(body) {
    clearTimeout(insightTimer);
    insightTimer = setTimeout(() => {
      const { title, lines: typed } = read(body), lines = withStickies(typed);
      const guess = D.suggestSubject([title, ...lines].join(" "));
      if (guess !== suggested) { suggested = guess; if (!subject) body.querySelector(".ne-subject").innerHTML = notebookPill(); }
      const insight = insightOf(title, lines);
      const test = findTest([title, ...lines]);
      const key = JSON.stringify([insight, test]);
      if (key !== lastInsight) {
        lastInsight = key;
        body.querySelector(".ni-host").innerHTML = insightPanel(insight);
        body.querySelector(".ne-test-host").innerHTML = testNotice(test);
      }
      body.querySelector("#ne-start").disabled = lines.length < MIN_LINES;
      body.querySelector(".ne-hint").textContent = startHint(title, lines, insight);
      body.querySelector("[data-ne='read']").hidden = !lines.length;
      save(body);
    }, 450);
  }

  const page = openPage({
    title: "Note", className: "rounded note-page",
    back: "Notes",
    action: { label: "Save or share as PDF", icon: ICON.share, run(p) {
      document.activeElement?.blur();
      save(p.body);
      if (note) shareNotePdf(note, p.body.querySelector("#ne-body").value.trimEnd());
    } },
    render(body) {
      const insight = insightOf(start.title, withStickies(start.body));
      const test = findTest([start.title, ...withStickies(start.body)]);
      lastInsight = JSON.stringify([insight, test]);
      const leads = !!ink && !start.body.length, [own, other] = leads ? ["r", "l"] : ["l", "r"];
      const box = `<div class="ne-box" data-col="${own}"><textarea id="ne-body" rows="10" placeholder="One idea per line.&#10;For a word list: el perro – the dog&#10;Lists and checklists: the buttons above the keyboard" aria-label="Note">${esc(start.body.join("\n"))}</textarea></div>`;
      const hand = `<div class="ne-hand-spot" data-col="${other}">${handCard()}</div>`;
      body.innerHTML = `<div class="ap-wrap ne ${leads ? "ink-leads" : ""}" data-cols>
        <label class="ne-name"><span>Title</span><input id="ne-title" class="ne-title" type="text" placeholder="What is it about?" value="${esc(start.title)}" enterkeyhint="next" autocomplete="off" aria-label="Title"></label>
        <div class="ne-subject">${notebookPill()}</div>
        ${(leads ? [hand, box] : [box, hand]).join("")}
        <div class="ne-voices" data-col="${own}" hidden></div>
        <div class="ne-tools" data-col="${own}">
          <div class="ne-caps"><button class="pill-btn" type="button" data-ne="snap">${ICON.textScan}<span>Snap a page</span></button>
            <button class="pill-btn ice" type="button" data-ne="read" ${start.body.length ? "" : "hidden"}>${ICON.speaker}<span>Read to me</span></button>
            <button class="pill-btn" type="button" data-ne="voice">${MIC}<span>Voice note</span></button>
            <button class="pill-btn" type="button" data-ne="calc">${CALCULATOR}<span>Calculator</span></button></div>
          <p class="ne-line">${ICON.mic}<span>Or tap the mic on the keyboard to dictate</span></p>
          <p class="ne-line ne-saved" ${note ? "" : "hidden"}>${ICON.done}<span>Saved in this browser as you write. Share or save it as a PDF with the button at the top.</span></p>
          <p class="ow-problem" role="alert" hidden></p>
        </div>
        <div class="ne-test-host" data-col="r">${testNotice(test)}</div>
        <div class="ni-host" data-col="r">${insightPanel(insight)}</div>
        <div class="ne-start" data-col="r"><button class="btn primary wide" id="ne-start" type="button" ${start.body.length >= MIN_LINES ? "" : "disabled"}>${ICON.play}<span>Start my first two minutes</span></button>
          <p class="muted small center ne-hint">${esc(startHint(start.title, start.body, insight))}</p></div>
      </div>`;
      const area = body.querySelector("#ne-body");
      const grow = () => { area.style.height = "auto"; area.style.height = `${Math.max(body.querySelector(".ink-leads") ? 150 : 230, area.scrollHeight + 4)}px`; };
      requestAnimationFrame(grow);
      body.addEventListener("input", (e) => {
        grow(); follow(body);
        body.querySelector(".ne-saved").hidden = false;
        enable(true);
      });
      area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) continueList(area, e); });
      area.addEventListener("click", () => { if (tickBox(area)) haptic(); });
      body.querySelector("#ne-title").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); area.focus(); } });
      // straight to writing: the title can wait
      if (!start.title && !start.body.length && !template?.begin) setTimeout(() => area.focus(), 400);
    },
  });
  page.page.querySelector(".ap-right").insertAdjacentHTML("afterbegin", `<button class="ap-action icon" type="button" data-ne="find" aria-label="Find in this note">${FIND}</button>`);
  const enable = (on) => { page.setActionEnabled(on); page.page.querySelector('[data-ne="find"]').disabled = !on; };
  enable(!!note || !!start.body.length);

  // what's said: recorded here, or while the handwritten page lies over it
  const recorder = voiceRecorder((voice) => keepVoices([...(note?.voices || []), voice])), player = voicePlayer();
  function keepVoices(voices) {
    const now = { voices: voices.length ? voices : undefined, updated: D.today(), updatedAt: new Date().toISOString() };
    if (note) note = D.library.update(note.id, now);
    else note = D.library.add({ id: D.uid(), title: SPOKEN, text: SPOKEN, subject: subject || null, created: D.today(), ...now });
    enable(true);
    // recorded until the note was closed: the list under it hears of it
    if (!page.page.isConnected || page.page.classList.contains("out")) document.querySelectorAll(".app-page").forEach((p) => p.dispatchEvent(new Event("page-refresh")));
  }
  const spoken = voicesCard({ host: page.body.querySelector(".ne-voices"), voices: () => note?.voices || [], recorder, player, onDelete: (voice) => keepVoices(note.voices.filter((v) => v.id !== voice.id)) });
  recorder.listen((what) => {
    if (what === "tick") return;
    const pill = page.body.querySelector('[data-ne="voice"]');
    pill.classList.toggle("rec", recorder.isRecording);
    pill.innerHTML = `${recorder.isRecording ? ICON.stop : MIC}<span>${recorder.isRecording ? "Stop recording" : "Voice note"}</span>`;
    cardColumns(page.body.querySelector(".ne"));
    if (!document.querySelector(".ink-page")) showProblem(page.body.querySelector(".ow-problem"), recorder.problem);
  });
  // the microphone stops when the app goes away: what was said is kept
  const away = () => { if (document.hidden) recorder.stop(); };
  document.addEventListener("visibilitychange", away);

  let calculator = null;
  // a line of its own in the typed part of the note
  function addLine(line) {
    const area = page.body.querySelector("#ne-body"), next = adding(line, area.value, cursor ?? area.value.length);
    area.value = next.text;
    cursor = next.cursor;
    area.setSelectionRange(cursor, cursor);
    area.dispatchEvent(new Event("input", { bubbles: true }));
    haptic(20);
  }
  // where the cursor was when something else was tapped; before that, the end
  let cursor = null;
  page.body.querySelector("#ne-body").addEventListener("blur", (e) => { cursor = e.target.selectionStart; });
  function openInk(showing = null) {
    document.activeElement?.blur();
    player.stop();
    const title = read(page.body).title.trim();
    openInkPage({ title, ink, showing, recorder, onText: addLine, onPause: (next, name) => keepInk(next, page.body, name), onDone: (next, name) => { keepInk(next, page.body, name); showInk(page.body); } });
  }
  function goTo(found) {
    if (found.kind !== "typed") { if (isPad()) setTimeout(() => openInk(found.area), 320); return; }
    const area = page.body.querySelector("#ne-body"), box = page.body;
    area.focus({ preventScroll: true });
    area.setSelectionRange(...found.range);
    // as high as the lines above it: the same text in a box of the same width says so
    const ruler = document.createElement("div"), look = getComputedStyle(area);
    ruler.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${area.clientWidth}px;padding:${look.padding};font:${look.font}`;
    ruler.textContent = area.value.slice(0, found.range[0]);
    document.body.append(ruler);
    const at = area.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop + ruler.offsetHeight;
    ruler.remove();
    box.scrollTo({ top: Math.max(0, at - box.clientHeight * 0.35), behavior: document.body.classList.contains("calm") ? "auto" : "smooth" });
  }
  if (ink) showInk(page.body);
  // chosen on the empty Notes page: straight to the page to write on, or to the camera
  if (template?.begin) setTimeout(() => page.body.querySelector(`[data-ne="${template.begin}"]`)?.click(), 420);
  const stopFollowing = keyboardBar(page);
  page.onClose = () => { clearTimeout(insightTimer); stopFollowing(); document.removeEventListener("visibilitychange", away); recorder.stop(); player.stop(); spoken.close(); save(page.body); };
  page.page.addEventListener("click", async (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const area = page.body.querySelector("#ne-body");
    if (t.dataset.mark) { haptic(); setMark(area, t.dataset.mark === "check" ? UNCHECKED : BULLET); return; }
    const action = t.dataset.ne;
    if (action === "hide") { document.activeElement?.blur(); return; }
    if (action === "guess") { putIn(suggested); return; }
    if (action === "book") {
      popMenu(t, [{ label: "No subject", icon: ICON.tray, on: () => putIn("") },
        ...D.allSubjects().map((x) => ({ label: x.name, icon: subjectSymbol(x.name), on: () => putIn(x.name) }))], { align: "left" });
      return;
    }
    if (action === "draw") { openInk(); return; }
    if (action === "find") {
      document.activeElement?.blur();
      save(page.body);
      openFinder({ body: area.value, ink, onOpen: goTo });
      return;
    }
    if (action === "translate") {
      // the words that are selected, else the one the cursor is in
      const words = area.value.slice(area.selectionStart, area.selectionEnd).trim() || wordAt(area.value, area.selectionStart);
      haptic();
      if (words) { area.blur(); openTranslation(words); }
      return;
    }
    if (action === "voice") {
      haptic();
      if (recorder.isRecording) { recorder.stop(); return; }
      document.activeElement?.blur();
      player.stop();
      recorder.start();
      return;
    }
    if (action === "calc") {
      haptic();
      if (calculator) { calculator.close(); return; }
      calculator = openCalculator({ host: page.page, onAdd: addLine, onClose: () => { calculator = null; } });
      return;
    }
    if (action === "snap") {
      const problem = page.body.querySelector(".ow-problem");
      showProblem(problem, "");
      const nothing = "No writing found on that page. Try a sharper photo.";
      const label = t.querySelector("span");
      const waiting = () => {
        const onStep = (text) => { label.textContent = text || "Reading the page…"; };
        onStep("");
        t.disabled = true;
        return { onStep, onRead: () => { label.textContent = "Snap a page"; t.disabled = false; }, still: () => t.isConnected };
      };
      choosePage({
        title: "Add the text from a page", fileLabel: "Open a PDF or image", accept: ".pdf,image/*",
        onPhoto: (photo) => readPage({
          ...waiting(), photo, titles: ["Text from a photo", "Scan a page"], what: "page", placeholder: "The text from the page", button: "Add to the note",
          check: () => "", onText: addPage,
        }),
        onFile: async (file) => {
          const { onRead } = waiting();
          let lines = [];
          try { lines = linesOf((await documentLines(file)).join("\n").replace(/\t+/g, " ")); } catch { /* not a file it knows */ }
          onRead();
          if (lines.length) addPage(lines); else showProblem(problem, nothing);
        },
      });
      return;
    }
    if (action === "read") {
      const { title, lines } = read(page.body);
      save(page.body);
      openReadToMe(title || null, withStickies(lines));
      return;
    }
    if (t.id === "ne-start") {
      const { title, lines: typed } = read(page.body), lines = withStickies(typed);
      save(page.body);
      const pages = pagesOf(title, lines);
      const pick = pages.length < 2 ? 0 : await glassDialog({
        title: "Which page first?", message: "One page at a time. Starting is easier that way.",
        buttons: pages.map((p, i) => `Page ${i + 1}: ${p[1] || ""}`),
      });
      if (pages[pick]) { closeAllPages(); startExperience(pages[pick]); }
    }
  });

  function putIn(name) {
    haptic();
    subject = name;
    if (note) note = D.library.update(note.id, { subject: subject || null });
    page.body.querySelector(".ne-subject").innerHTML = notebookPill();
  }

  // the text of a page joins the note
  function addPage(raw) {
    const lines = linesOf(raw.join("\n"));
    if (!lines.length) return;
    const title = page.body.querySelector("#ne-title"), area = page.body.querySelector("#ne-body");
    // an empty note takes the page's title as its own
    if (!title.value.trim() && !area.value.trim() && lines.length > MIN_LINES && E.topic(lines) !== "your notes") title.value = lines.shift();
    area.value = [area.value.trim(), lines.join("\n")].filter(Boolean).join("\n");
    area.dispatchEvent(new Event("input", { bubbles: true }));
    haptic(20);
  }
  return page;
}

// The buttons above the keyboard, while the note is being written
function keyboardBar(page) {
  const bar = document.createElement("div");
  bar.className = "ne-keys";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Writing");
  bar.innerHTML = `<div><button type="button" data-mark="check" aria-label="Checklist">${ICON.checklist}</button>
      <button type="button" data-mark="bullet" aria-label="Bulleted list">${ICON.bullets}</button>
      ${isPad() ? `<button type="button" data-ne="draw" aria-label="Write by hand">${ICON.nibCircle}</button>` : ""}
      <button type="button" data-ne="translate" aria-label="Translate the word">${TRANSLATE}</button></div>
    <button type="button" data-ne="hide">Done</button>`;
  page.page.append(bar);
  // a tap on the bar doesn't take the cursor out of the note
  bar.addEventListener("mousedown", (e) => e.preventDefault());
  const view = window.visualViewport;
  const place = () => {
    const covered = view ? Math.max(0, innerHeight - view.offsetTop - view.height) : 0;
    bar.style.setProperty("--kb", `${covered}px`);
    bar.classList.toggle("over-keys", covered > 120);
  };
  view?.addEventListener("resize", place);
  view?.addEventListener("scroll", place);
  const show = () => {
    const field = document.activeElement?.id;
    const on = field === "ne-body" || field === "ne-title";
    page.page.classList.toggle("writing", on);
    bar.querySelectorAll('[data-mark], [data-ne="translate"]').forEach((b) => (b.disabled = field !== "ne-body"));
    if (on) place();
  };
  page.page.addEventListener("focusin", show);
  page.page.addEventListener("focusout", () => setTimeout(show, 0));
  return () => { view?.removeEventListener("resize", place); view?.removeEventListener("scroll", place); };
}

// ======================================================================
// Read to me: the note, line by line, the line being read lit up
// ======================================================================
/** Read to me for one saved note. */
export function readNote(id) {
  const n = D.library.all().find((x) => x.id === id);
  if (n) { const { title, body } = studied(n); openReadToMe(title || null, body); }
}

export function openReadToMe(title, lines) {
  const pieces = [];
  if (title) pieces.push({ text: title, lang: "en", line: -1 });
  // a word list is read word, then meaning, each in its own language
  const pairs = E.vocabularyPairs([title || "My notes", ...lines]);
  const termLang = pairs ? guessTermLanguage(pairs.map((p) => p.term)) : null;
  const noteLang = E.dominantLanguage(lines.join(" "));
  lines.forEach((line, i) => {
    const pair = pairs?.find((p) => p.line === i + 1);
    if (pair) { pieces.push({ text: pair.term, lang: termLang, line: i }); pieces.push({ text: pair.meaning, lang: noteLang === "hu" ? "hu" : "en", line: i }); }
    else pieces.push({ text: line, lang: noteLang, line: i });
  });
  const languages = [...new Set(pieces.map((p) => LANGUAGE_NAMES[p.lang] || "English"))];
  const st = { at: -1, state: "idle", slower: D.store.get("session.readSlower", false), easy: D.store.get("session.easyReading", false), token: 0 };

  function playFrom(index) {
    const token = ++st.token;
    stopVoice();
    if (index >= pieces.length) { st.state = "finished"; st.at = -1; draw(); return; }
    st.at = index;
    st.state = "playing";
    draw();
    const piece = pieces[index];
    sayWord(piece.text, piece.lang, { rate: st.slower ? 0.72 : 0.95, onEnd: () => { if (token === st.token && st.state === "playing") playFrom(index + 1); } });
  }

  function toggle() {
    if (st.state === "playing") { st.token++; stopVoice(); st.state = "paused"; draw(); }
    else if (st.state === "paused") playFrom(Math.max(0, st.at));
    else playFrom(0);
  }

  function skip(by) {
    const line = pieces[Math.max(0, st.at)]?.line ?? -1;
    let index;
    if (by > 0) { index = pieces.findIndex((p) => p.line > line); if (index === -1) index = pieces.length; }
    else { index = pieces.findIndex((p) => p.line === line - 1); if (index === -1) index = 0; }
    if (st.state === "playing") playFrom(index);
    else { st.at = Math.min(index, pieces.length - 1); draw(); }
  }

  let body = null;
  function draw() {
    if (!body) return;
    const current = pieces[st.at];
    const done = st.at < 0 ? 0 : st.at + 1;
    body.innerHTML = `<div class="rt ${st.easy ? "easy" : ""}">
      <header class="rt-head"><button class="round-glass" type="button" data-rt="close" aria-label="Close">${ICON.close}</button>
        <div><p class="rt-title"><span class="${st.state === "playing" ? "live" : ""}">${ICON.speaker}</span>Read to me</p><small>${esc(languages.join(", then "))}</small></div>
        <button class="round-glass ${st.easy ? "on" : ""}" type="button" data-rt="easy" aria-label="Easy reading" aria-pressed="${st.easy}">${ICON.textSize}</button></header>
      <div class="rt-text">
        ${title ? `<p class="rt-line rt-h ${current?.line === -1 ? "now" : ""}">${esc(title)}</p>` : ""}
        ${lines.map((l, i) => `<p class="rt-line ${current?.line === i ? "now" : current && current.line > i ? "read" : ""}" data-rt-line="${i}">${esc(l)}</p>`).join("")}
      </div>
      <div class="rt-controls">
        <span class="rt-bar"><i style="width:${(done / Math.max(pieces.length, 1)) * 100}%"></i></span>
        <div class="rt-buttons">
          <button class="round-glass" type="button" data-rt="back" aria-label="Back one line" ${st.state === "idle" ? "disabled" : ""}>${ICON.back}</button>
          <button class="rt-play" type="button" data-rt="play" aria-label="${st.state === "playing" ? "Pause" : st.state === "finished" ? "Read again" : "Play"}">${st.state === "playing" ? ICON.pause : st.state === "finished" ? ICON.again : ICON.play}</button>
          <button class="round-glass" type="button" data-rt="next" aria-label="Next line" ${st.state === "idle" ? "disabled" : ""}>${ICON.fwd}</button>
          <button class="round-glass ${st.slower ? "on" : ""}" type="button" data-rt="speed" aria-label="Slower" aria-pressed="${st.slower}">${st.slower ? ICON.tortoise : ICON.hare}</button>
        </div></div></div>`;
    body.querySelector(".rt-line.now")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  const page = openPage({ title: "Read to me", cover: true, className: "read-cover rounded", render(b) { body = b; draw(); } });
  page.onClose = () => { st.token++; stopVoice(); };
  page.body.addEventListener("click", (e) => {
    const line = e.target.closest("[data-rt-line]");
    if (line) { const i = pieces.findIndex((p) => p.line === Number(line.dataset.rtLine)); if (i >= 0) playFrom(i); return; }
    const b = e.target.closest("[data-rt]");
    if (!b) return;
    switch (b.dataset.rt) {
      case "close": page.close(); break;
      case "play": haptic(); toggle(); break;
      case "back": skip(-1); break;
      case "next": skip(1); break;
      case "speed": st.slower = !st.slower; D.store.set("session.readSlower", st.slower); if (st.state === "playing") playFrom(st.at); else draw(); break;
      case "easy": st.easy = !st.easy; D.store.set("session.easyReading", st.easy); draw(); break;
    }
  });
  // start reading straight away, like the app
  setTimeout(() => { if (st.state === "idle") playFrom(0); }, 350);
  return page;
}

export const speechLanguage = voiceLanguage;
