// The Study Coach's screen (AIView in the app): the hello, the notes it works
// with, the chat, the quiz in the chat, what to tap next, and the history.
// What it says is in coachkit.js.
import * as E from "./engine.js";
import * as D from "./data.js";
import * as K from "./coachkit.js";
import { openAutopilot } from "./autopilot.js";
import { makePdf, shareFile } from "./pdf.js";
import { readFiles, uploadMessage, addingFiles, combining } from "./files.js";
import { pickFiles } from "./pagetext.js";
import { $, esc, plural, haptic, calm, openPage, popMenu, glassAlert, glassDialog, askFirst, swipeToDelete, listener, canListen, cardColumns, inColumn, breakLines, SF } from "./ui.js";
import { subjectRow } from "./look.js";
import { a11yButton } from "./a11y.js";
import { openBuddy, guessTermLanguage } from "./buddy.js";
import { openReadToMe } from "./notes.js";
import { openReview } from "./review.js";

const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICON = {
  plan: '<svg viewBox="0 0 24 24" aria-hidden="true"><g style="stroke-width:2.3"><circle cx="4.6" cy="6.2" r="2.7"/><circle cx="19.4" cy="6.2" r="2.7"/><circle cx="12" cy="18.6" r="2.7"/></g><path style="stroke-width:1.9;stroke-dasharray:0 2.55" d="M9 6.2h7M6.9 10l3.4 5.6M17.1 10l-3.4 5.6"/></svg>',
  sparkles: SF.sparkles,
  lock: svg('<rect class="f" x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  compose: svg('<path d="M12 4.5H7A2.5 2.5 0 0 0 4.5 7v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-5"/><path d="M10 14l.6-2.8L18.4 3.4a1.5 1.5 0 0 1 2.2 2.2L12.8 13.4 10 14Z"/>'),
  history: svg('<path d="M4.5 12a7.8 7.8 0 1 1 2.3 5.5M4.5 12l-2-2.3M4.5 12l2.4-2.1M12 7.8V12l2.8 1.8"/>'),
  dots: svg('<circle class="f" cx="5.5" cy="12" r="1.9"/><circle class="f" cx="12" cy="12" r="1.9"/><circle class="f" cx="18.5" cy="12" r="1.9"/>'),
  updown: svg('<path d="m8 9 4-4 4 4M8 15l4 4 4-4"/>'),
  dotsCircle: svg('<circle cx="12" cy="12" r="9"/><circle class="f" cx="8" cy="12" r="1.2"/><circle class="f" cx="12" cy="12" r="1.2"/><circle class="f" cx="16" cy="12" r="1.2"/>'),
  docPlus: svg('<path d="M10.2 21.2H17a2.7 2.7 0 0 0 2.7-2.7V9.3L13 2.5H9.4A2.7 2.7 0 0 0 6.7 5.2v7.3M13 2.7v4.5c0 1.2.9 2.1 2.1 2.1h4.4"/><circle class="f" cx="6.4" cy="18" r="4.7"/><path class="cut" style="stroke-width:1.5" d="M6.4 15.6v4.8M4 18h4.8"/>'),
  doc: svg('<path class="f" d="M7.5 3H14v5.5h5V18.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-13A2.5 2.5 0 0 1 7.5 3Z"/><path class="f" d="M15.3 3.3 18.7 7h-3.4V3.3Z"/><path class="cut" d="M8.5 12.5h7M8.5 16h7"/>'),
  quiz: svg('<path class="f" d="M6 3.3h12a3.2 3.2 0 0 1 3.2 3.2v7.3A3.2 3.2 0 0 1 18 17h-6.2l-4 3.7c-.6.5-1.3.2-1.3-.6V17H6a3.2 3.2 0 0 1-3.2-3.2V6.5A3.2 3.2 0 0 1 6 3.3Z"/><path class="cut" d="M10 8.1a2.1 2.1 0 1 1 3.2 1.8c-.7.5-1.2.8-1.2 1.6M12 14h.01"/>'),
  bulb: svg('<path class="f" d="M12 2a6.3 6.3 0 0 0-6.3 6.4c0 3.5 2.8 5 3.1 7.4.1.7.5 1 1.1 1h4.2c.6 0 1-.3 1.1-1 .3-2.4 3.1-3.9 3.1-7.4A6.3 6.3 0 0 0 12 2Z"/><path style="stroke-width:1.5" d="M9.7 18.5h4.6"/><path class="f" d="M9.4 20h5.2c-.3 1.2-1.3 2-2.6 2s-2.3-.8-2.6-2Z"/>'),
  outline: svg('<path d="M7 6h10.5M9 12h11M11 18h11"/><circle class="f" cx="3.2" cy="6" r="1.5"/><circle class="f" cx="5.2" cy="12" r="1.5"/><circle class="f" cx="7.2" cy="18" r="1.5"/>'),
  talk: SF.talk,
  wand: svg('<path d="M4 20 14.5 9.5"/><path class="f" d="m14 7.2 2.8 2.8 1.6-1.6a2 2 0 0 0-2.8-2.8L14 7.2Z"/><path d="M8 4v3M6.5 5.5h3M19.5 14v3M18 15.5h3M11 3h.01M20.5 10h.01"/>'),
  speaker: SF.speaker,
  save: svg('<path d="M8 9.5H6.5A2.5 2.5 0 0 0 4 12v6.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V12a2.5 2.5 0 0 0-2.5-2.5H16M12 3v11.5M8.5 11.5 12 15l3.5-3.5"/>'),
  check: svg('<path d="m5.5 12.5 4 4 9-9.5"/>'),
  calClock: svg('<rect x="2.8" y="4.2" width="16" height="14.6" rx="3"/><path class="f" d="M2.8 9V7.2a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3V9Z"/><path style="stroke-width:1.7" d="M9.3 11.8h.01M12.3 11.8h.01M15.3 11.8h.01M6.3 14.9h.01M9.3 14.9h.01M12.3 14.9h.01"/><circle class="f" cx="18" cy="17" r="6" style="fill:var(--tile, #221e2c)"/><circle class="f" cx="18" cy="17" r="4.8"/><path style="stroke:var(--tile, #221e2c);stroke-width:1.5" d="M18 14.3V17h-2"/>'),
  next: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M7.5 12h9M12.8 8.3l3.7 3.7-3.7 3.7"/>'),
  cards: svg('<rect x="7" y="6.8" width="15.4" height="13" rx="2.6" transform="rotate(4 14.7 13.3)"/><path d="M4.5 16.4 1.9 8.3a2.3 2.3 0 0 1 1.5-2.9l9.8-3a2.3 2.3 0 0 1 2.7 1.2"/>'),
  text: svg('<path d="M4 6h16M4 10.5h11M4 15h16M4 19.5h9"/>'),
  book: svg('<rect class="f" x="5" y="3" width="14" height="18" rx="2.5"/><path class="cut" d="M9 13l3-6.5 3 6.5M10 11h4M8.5 17h7"/>'),
  checklist: svg('<circle class="f" cx="5.4" cy="7" r="4"/><path class="cut" style="stroke-width:1.5" d="m3.7 7.2 1.2 1.2 2.2-2.7"/><circle cx="5.4" cy="17.4" r="3.2" style="stroke-width:1.6"/><path style="stroke-width:1.9" d="M12.8 7h9M12.8 17.4h9"/>'),
  stack: SF.stack,
  wave: svg('<path d="M2 12h4l2-6 4 12 3-9 2 3h5"/>'),
  scope: svg('<circle cx="12" cy="12" r="7.5"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>'),
  skip: svg('<path class="f" d="M3.5 6v12l8.5-6zM12 6v12l8.5-6z"/>'),
  stop: svg('<rect class="f" x="6.5" y="6.5" width="11" height="11" rx="2"/>'),
  mic: svg('<rect class="f" x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6"/>'),
  up: svg('<path d="M12 19V5m-6 6 6-6 6 6"/>'),
  close: svg('<path d="m7 7 10 10M17 7 7 17"/>'),
  x: svg('<circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m8.5 8.5 7 7M15.5 8.5l-7 7"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  folder: svg('<path d="M3.5 7A2.5 2.5 0 0 1 6 4.5h3.2c.6 0 1.2.2 1.6.7l1 1.1c.4.4.9.7 1.5.7H18A2.5 2.5 0 0 1 20.5 9.5V17a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7ZM3.5 10.5h17"/>'),
  photos: svg('<path d="M6.5 5.5A2.5 2.5 0 0 1 9 3.5h9A2.5 2.5 0 0 1 20.5 6v7a2.5 2.5 0 0 1-2 2.45"/><rect x="3" y="8" width="14.5" height="12.5" rx="2.5"/><path d="m3.5 17.5 4-3.8 3.3 3 2.2-2 4 3.6"/><circle class="f" cx="13" cy="11.7" r="1.2"/>'),
  note: svg('<path class="f" fill-rule="evenodd" d="M5.7 3.6h12.6a3 3 0 0 1 3 3v10.8a3 3 0 0 1-3 3H5.7a3 3 0 0 1-3-3V6.6a3 3 0 0 1 3-3zM5.6 8.4a.7.7 0 0 0-.7.7v8.3a.8.8 0 0 0 .8.8h12.6a.8.8 0 0 0 .8-.8V9.1a.7.7 0 0 0-.7-.7zM7.9 10.9h8.3a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5zm0 3.6h5.4a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5z"/>'),
  photo: svg('<rect class="f" x="3" y="5" width="18" height="14" rx="3"/><path class="cut" d="m5 17 4.3-4.5 3.2 3 2.3-2 4.2 3.5"/>'),
  slides: svg('<rect class="f" x="3" y="4" width="13" height="10" rx="2.2"/><path d="M19 8.5a2 2 0 0 1 2 2V18a2.2 2.2 0 0 1-2.2 2.2H9.5a2 2 0 0 1-2-2"/>'),
  table: SF.table,
  files: svg('<rect class="f" x="4" y="9" width="16" height="11.5" rx="2.6"/><path d="M6 6.2h12M8 3.3h8"/>'),
  minus: svg('<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>'),
  arrow: svg('<path style="stroke-width:2.3" d="M4.9 12h14.2m-5.7-5.6 5.7 5.6-5.7 5.6"/>'),
  cpu: svg('<rect x="6" y="6" width="12" height="12" rx="2.5"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/><path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3"/>'),
  pdf: svg('<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 13h7M8.5 16.5h7"/><rect class="f" x="8.5" y="6.5" width="4" height="3.5" rx=".6"/>'),
  refresh: svg('<path d="M19 12a7 7 0 1 1-2-4.9M17.5 3v4.3h-4.3"/>'),
  trash: svg('<path style="stroke-width:1.8" d="M3.6 6.3h16.8M9 6V4.6c0-.9.6-1.5 1.5-1.5h3c.9 0 1.5.6 1.5 1.5V6M5.5 6.5l.8 12.6a2 2 0 0 0 2 1.9h7.4a2 2 0 0 0 2-1.9l.8-12.6"/><path style="stroke-width:1.5" d="m9.2 9.8.3 7.6M12 9.8v7.6M14.8 9.8l-.3 7.6"/>'),
  bubbles: svg('<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h9A2.5 2.5 0 0 1 17 6.5v5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3A2.5 2.5 0 0 1 3 11.5v-5Z"/><path d="M20 9.5c.6.4 1 1.2 1 2v4.5a2.3 2.3 0 0 1-1.5 2.2V21l-3-2.7H12"/>'),
};
// what kind of file it is, seen at a glance
function fileIcon(doc) {
  if (doc.parts) return ICON.files;
  if (["pptx", "pptm", "ppsx", "odp"].includes(doc.type)) return ICON.slides;
  if (["xlsx", "xlsm", "ods", "csv", "tsv"].includes(doc.type)) return ICON.table;
  return doc.type === "jpg" ? ICON.photo : ICON.doc;
}
const TOOL_ICON = { outline: ICON.outline, summary: ICON.text, quiz: ICON.quiz, flashcards: ICON.stack, keyTerms: ICON.book, practiceExam: ICON.checklist, examPlan: ICON.calClock, explain: ICON.bulb, weakSpots: ICON.wave, prioritize: ICON.scope };
const MORE = ["summary", "keyTerms", "practiceExam", "flashcards", "examPlan", "weakSpots", "prioritize"];

const GREETING = "Hi! I’m your Study Coach. Pick your notes, then ask me anything about them. I can make an outline, explain the key ideas, or quiz you one question at a time.";
const LABEL = "Built-in coach · on this device";

let hooks = { show() {}, toast() {}, refresh() {}, planWeek() {} };
export const setCoachHooks = (h) => { hooks = { ...hooks, ...h }; };

const fresh = () => ({ id: null, messages: [{ id: "hello", me: false, text: GREETING }], files: [], notes: null, reading: null, quiz: null, lastSource: null, asked: new Set(), thinking: false, step: 0, newest: null, saved: null });
const c = { ...fresh(), subject: "", pending: null, talksAfter: false, uploads: 0, labels: new Set(), draft: "", timer: null, listening: false };
const started = () => c.messages.some((m) => m.me);
const subject = () => c.subject || D.allSubjects()[0].name;

// ---------- history ----------
const HISTORY = "session.coachHistory";
// earlier versions kept the answers as HTML: their words are enough
function textOf(m) {
  if (m.text !== undefined) return m.text;
  const box = document.createElement("div");
  box.innerHTML = String(m.html || "").replace(/<(\/p|\/li|\/div|br)[^>]*>/g, "\n");
  return box.textContent.replace(/🔊 Read it to me/g, "").replace(/\n{2,}/g, "\n").trim();
}
const history = () => D.store.get(HISTORY, [])
  .map((h) => ({ ...h, messages: h.messages.map((m) => ({ id: m.id || D.uid(), me: m.me ?? m.role === "me", text: textOf(m) })) }))
  .sort((a, b) => b.at.localeCompare(a.at));

function persist() {
  const first = c.messages.find((m) => m.me);
  if (!first) return;
  const title = first.text.trim().slice(0, 52) || "Study conversation";
  c.id ||= D.uid();
  const entry = { id: c.id, title, at: new Date().toISOString(), messages: c.messages.slice(-80), subject: c.subject, files: c.files.map((f) => (f.stored ? { id: f.id, title: f.title, stored: true } : f)) };
  keepHistory([entry, ...history().filter((h) => h.id !== c.id)]);
}
// The files stay with their conversation. A saved one is only named; the text of an
// upload is kept for the latest few, so the browser's room is never used up.
const TEXTS_KEPT = 5;
function keepHistory(all) {
  const onlySaved = (h) => ({ ...h, files: (h.files || []).filter((f) => f.stored) });
  const list = all.slice(0, 20).map((h, i) => (i < TEXTS_KEPT ? h : onlySaved(h)));
  try { localStorage.setItem(HISTORY, JSON.stringify(list)); } catch { D.store.set(HISTORY, list.map(onlySaved)); }
}
/** What a conversation worked from, without the notes that were deleted since */
const filesIn = (h) => (h.files || []).map((f) => (f.stored ? K.documents().find((d) => d.id === f.id) : f)).filter(Boolean);
/** The conversation from a moment ago, when it had notes open: easy to go back to. */
const BACK_FOR = 3 * 3600e3;
function justNow() {
  const h = history()[0];
  if (!h || h.id === c.id || Date.now() - new Date(h.at) > BACK_FOR) return null;
  const files = filesIn(h);
  return files.length ? { h, files } : null;
}
/** Uploads from the last conversations that weren't saved to the notes */
const recentUploads = () => {
  // the same file given twice is one file
  const same = (f) => `${f.title}\n${f.text}`, seen = new Set(c.files.map(same));
  return history().flatMap((h) => (h.files || []).filter((f) => !f.stored)).filter((f) => !seen.has(same(f)) && seen.add(same(f))).slice(0, 3);
};
function openConversation(h) {
  cancelReply();
  persist();
  Object.assign(c, fresh(), { id: h.id, messages: h.messages, draft: "", pending: null, talksAfter: false, uploads: c.uploads + 1 });
  setFiles(filesIn(h));
  if (h.subject && !c.notes?.subject) c.subject = h.subject;
  renderCoach({ scroll: true });
}
function deleteConversation(id) {
  keepHistory(history().filter((h) => h.id !== id));
  if (c.id === id) { cancelReply(); Object.assign(c, fresh(), { draft: "", uploads: c.uploads + 1 }); renderCoach(); window.scrollTo(0, 0); }
  haptic(20);
}
const meansDelete = () => askFirst("Delete this conversation?", "The cards and notes you made from it stay.");
// a chat left open by the version before this one goes to the history too
(function keepOldChat() {
  const old = D.store.get("session.coachChat", []);
  if (old.length) {
    const messages = old.map((m) => ({ id: D.uid(), me: m.role === "me", text: textOf(m) }));
    const mine = messages.find((m) => m.me);
    if (mine) D.store.set(HISTORY, [{ id: D.uid(), title: mine.text.slice(0, 52), at: new Date().toISOString(), messages }, ...history()].slice(0, 20));
  }
  D.store.remove("session.coachChat");
})();

function cancelReply() { clearTimeout(c.timer); c.timer = null; c.thinking = false; }
function newConversation() {
  cancelReply();
  persist();
  // files that are still being read belong to the old conversation
  Object.assign(c, fresh(), { draft: "", pending: null, talksAfter: false, uploads: c.uploads + 1 });
}
// every time the Coach opens, it opens on a new conversation; the last one is kept in History
export function freshCoach() { if (started() || c.quiz) newConversation(); }

// ---------- drawing ----------
const view = () => $("#view-coach");
// the header covers what slides under it, and only then
addEventListener("scroll", () => document.querySelector("#view-coach .coach-head")?.classList.toggle("over", scrollY > 8), { passive: true });

const tile = (attr, icon, title, detail, color) => `<button class="cs-tile" type="button" ${attr} style="--tc:${color}"><span class="cs-ico">${icon}</span><span class="cs-tt"><b>${title}</b><small>${detail}</small></span></button>`;

// the one most useful thing to do now: what was open a moment ago, a test that's close, cards that are back, or the latest notes
function pick() {
  const last = !c.notes && justNow();
  if (last) {
    const one = last.files.length === 1;
    return { kind: "back", color: "#b59ce3", icon: ICON.history, title: `Carry on with ${one ? `“${last.files[0].title}”` : `your ${last.files.length} files`}`, detail: `Your last conversation, with its file${one ? "" : "s"} still open.`, button: "Carry on" };
  }
  const test = K.upcomingTests().find((t) => D.daysBetween(D.today(), t.date) <= 14);
  if (test) return { kind: "test", color: "#ff9230", icon: ICON.calClock, title: `${test.title} is ${K.whenIs(test.date)}`, detail: "A few short sessions before it, so nothing piles up.", button: "Plan for it" };
  const due = K.dueCount();
  if (due) return { kind: "cards", color: "#ff375f", icon: ICON.cards, title: `${due} ${due === 1 ? "card is" : "cards are"} back today`, detail: "Explain them out loud: the quickest way to make them stay.", button: "Talk it through" };
  const latest = K.documents()[0];
  if (latest && !c.notes) return { kind: "note", color: "#7ab8e6", icon: ICON.doc, title: `Pick up “${latest.title}”`, detail: "The ideas that matter in it, explained simply.", button: "Explain it" };
  return null;
}

// "Knows your 5 notes, 3 tasks and 2 tests."
function contextLine() {
  const parts = [[K.documents().length, "note"], [K.openTasks().length, "task"], [K.upcomingTests().length, "test"]].filter(([n]) => n).map(([n, w]) => plural(n, w));
  const known = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0];
  return `${known ? `Knows your ${known}. ` : ""}Nothing leaves this device.`;
}

const SPIN = '<span class="cs-spin" aria-hidden="true"></span>';
function notesTitle() {
  if (c.reading) return c.reading.arriving || c.reading.total === 1 ? "Reading it on this device…" : `Reading ${c.reading.n} of ${c.reading.total} on this device…`;
  if (c.files.length > 1) return `${c.files.length} files, read together`;
  return c.notes ? c.notes.title : "Choose notes, photos or files";
}
const fileChips = () => `<div class="cs-files" role="list">${c.files.map((f) => `<span class="cs-file" role="listitem">${fileIcon(f)}<span>${esc(f.title)}</span><button type="button" data-coach-remove="${f.id}" aria-label="Remove ${esc(f.title)}">${ICON.close}</button></span>`).join("")}</div>`;
function notesCard() {
  const n = c.notes;
  return `<div class="cs-notes ${n ? "on" : ""}">
    <button class="cs-nbtn" type="button" data-coach="notes" ${c.reading ? "disabled" : ""} aria-label="${n ? `Your notes: ${esc(notesTitle())}` : "Choose your notes"}">
      <span class="cs-nico">${c.reading ? SPIN : n ? fileIcon(n) : ICON.docPlus}</span>
      <span class="cs-ntext"><small>Your notes</small><b>${esc(notesTitle())}</b></span>
      <em>${n ? "Change" : "Choose"}</em></button>
    ${c.files.length > 1 ? fileChips() : ""}
    ${n ? `<div class="cs-nrow"><label class="cs-subject"><span class="sr-only">Subject</span><select data-coach-subject>${D.allSubjects().map((s) => `<option ${s.name === subject() ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>${ICON.updown}</label>
      ${n.stored ? "" : '<button class="cs-keep" type="button" data-coach="keep">Save to Notes</button>'}
      <button class="cs-drop" type="button" data-coach="drop" aria-label="Stop using these notes">${ICON.x}</button></div>` : ""}</div>`;
}

function start() {
  const hour = new Date().getHours();
  const hello = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const name = String(D.store.get("session.name", "") || "").trim().split(/\s+/)[0];
  const p = pick();
  return `<section class="coach-start" data-cols="level">
    <div class="cs-hero" data-col="l" data-grows><span class="cs-orb" aria-hidden="true"><i></i></span>
      <h2 class="cs-title">${hello}${name ? `, ${esc(name)}` : ""}</h2><p class="cs-ask">What shall we work on?</p>
      <p class="cs-context">${ICON.lock}<span>${contextLine()}</span></p></div>
    ${p ? `<article class="cs-pick lum" data-col="l" style="--pc:${p.color}"><p class="cs-pick-caps">${ICON.sparkles}<span>Picked for you</span></p>
      <div class="cs-pick-row"><span class="cs-pick-ico">${p.icon}</span><span><b>${esc(p.title)}</b><small>${p.detail}</small></span></div>
      <button class="cs-pick-btn" type="button" data-coach="pick" data-kind="${p.kind}">${ICON.arrow}<span>${p.button}</span></button></article>` : ""}
    ${inColumn("l", notesCard())}
    <div class="cs-grid" data-col="r" data-grows>
      ${tile('data-coach-tool="quiz"', ICON.quiz, "Quiz me", "One question at a time", "#ff9230")}
      ${tile('data-coach-tool="explain"', ICON.bulb, "Explain", "The ideas that matter, simply", "#ffd600")}
      ${tile('data-coach-tool="outline"', ICON.outline, "Outline", "Main points and examples", "#7ab8e6")}
      ${tile('data-coach="talk"', ICON.talk, "Talk it through", "Explain it out loud", "#ff375f")}</div>
    <button class="cs-more" data-col="r" type="button" data-coach="tools">${ICON.dotsCircle}<span>More ways to study</span></button></section>`;
}

const AVATAR = `<span class="cv-face" aria-hidden="true">${ICON.sparkles}</span>`;
function bubble(m) {
  if (m.me) return `<div class="cv-row me"><div class="cv-bubble">${K.inline(m.text)}</div></div>`;
  return `<div class="cv-row"><div class="cv-line">${AVATAR}<div class="cv-bubble ${m.id === c.newest && !calm() ? "fresh" : ""}">${K.answerHtml(m.text)}</div></div>
    ${c.labels.has(m.id) ? `<p class="cv-label">${ICON.cpu}<span>${LABEL}</span></p>` : ""}</div>`;
}
const STEPS = ["Reading your notes", "Finding what matters", "Writing your answer"];
const thinking = () => `<div class="cv-row"><div class="cv-line">${AVATAR.replace("cv-face", "cv-face works")}<div class="cv-bubble cv-think" role="status"><span class="cv-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>${STEPS[0]}…</span></div></div></div>`;

// after the latest answer: quick next steps, so nothing has to be typed
function followUps() {
  if (!started() || c.thinking || c.quiz || c.messages[c.messages.length - 1].me) return "";
  const chip = (attr, icon, label, off = "") => `<button class="cf-chip" type="button" ${attr} ${off}>${icon}<span>${label}</span></button>`;
  const last = c.messages[c.messages.length - 1];
  const asked = c.messages.filter((m) => m.me).pop();
  const inner = K.smallTalk(asked.text)
    ? K.suggestions(c.notes).map((s) => chip(`data-coach-tool="${s.tool}" data-straight`, ICON[s.icon], s.title)).join("")
    : K.offersReview(last.text)
    ? chip('data-coach="review"', ICON.stack, "Review them now")
      + (last.text.includes("_____") ? chip('data-coach-say="Make the cards ask for the whole answer, not just one word."', ICON.text, "Whole answers") : "")
      + chip('data-coach-say="Quiz me on this."', ICON.quiz, "Quiz me")
    : chip('data-coach-say="Make it simpler."', ICON.wand, "Simpler")
      + chip('data-coach-say="Give me one concrete example."', ICON.bulb, "An example")
      + chip('data-coach-say="Quiz me on this."', ICON.quiz, "Quiz me")
      + chip('data-coach="read"', ICON.speaker, "Read it to me")
      + (c.saved === last.id ? chip('data-coach="save"', ICON.check, "Saved to Notes", "disabled") : chip('data-coach="save"', ICON.save, "Save to Notes"));
  return `<div class="cf-row" role="group" aria-label="What next">${inner}</div>`;
}

function actionBar() {
  // on the start page as soon as a file is there: what it is, and what can be done with it
  if (!started() && !c.reading && !c.notes) return "";
  const chip = (attr, icon, label, on = "") => `<button class="cchip ${on}" type="button" ${attr}>${icon}<span>${label}</span></button>`;
  return `<div class="coach-chips" role="group" aria-label="Study tools">
    ${c.reading ? `<span class="cchip on" role="status">${SPIN}<span>${c.reading.arriving ? c.reading.arriving : c.reading.total === 1 ? "Reading…" : `Reading ${c.reading.n} of ${c.reading.total}…`}</span></span>`
      : c.files.length > 1 ? chip('data-coach="files" aria-haspopup="menu"', ICON.files, `${c.files.length} files`, "on")
      : chip('data-coach="notes"', c.notes ? fileIcon(c.notes) : ICON.docPlus, c.notes ? esc(c.notes.title) : "Choose notes", c.notes ? "on" : "")}
    ${c.quiz ? chip('data-coach="skip"', ICON.skip, "Skip") + chip('data-coach="stop-quiz"', ICON.stop, "Stop quiz")
      : c.reading && !started() ? ""
      : chip('data-coach-tool="quiz"', ICON.quiz, "Quiz me") + chip('data-coach-tool="flashcards"', ICON.stack, "Flashcards") + chip('data-coach-tool="explain"', ICON.bulb, "Explain") + chip('data-coach-tool="outline"', ICON.outline, "Outline") + chip('data-coach="tools"', ICON.dots, "More")}</div>`;
}

export function renderCoach({ scroll = false } = {}) {
  const el = view();
  const field = $("#ask-input");
  const typing = field && document.activeElement === field;
  const on = started();
  const canSend = c.draft.trim() || c.thinking;
  const sideways = [".coach-chips", ".cf-row"].map((s) => el.querySelector(s)?.scrollLeft || 0);
  el.innerHTML = `
    <header class="coach-head${scrollY > 8 ? " over" : ""}">
      <span class="coach-orb" aria-hidden="true">${ICON.sparkles}</span>
      <div><h1 class="coach-title" tabindex="-1">Study Coach</h1><p class="on-dev">${ICON.lock}<span>On device</span></p></div>
      <div class="coach-btns">${a11yButton("coach")}
        <button class="round-btn glassy" type="button" data-coach="new" aria-label="New conversation" ${on || c.quiz ? "" : "disabled"}>${ICON.compose}</button>
        <button class="round-btn glassy" type="button" data-coach="history" aria-label="Conversation history">${ICON.history}</button>
        <button class="round-btn glassy" type="button" data-coach="more" aria-label="More">${ICON.dots}</button></div>
    </header>
    ${on ? `<div class="cv" id="chat" aria-live="polite">${c.messages.map(bubble).join("")}${c.thinking ? thinking() : ""}${followUps()}</div>` : start()}
    <div class="cv-foot">${actionBar()}
      <form class="ask2" id="ask-form" autocomplete="off">
        <button class="round-btn glassy ask-add" type="button" data-coach="add" ${c.thinking || c.reading ? "disabled" : ""} aria-haspopup="menu" aria-label="Add files, photos or notes">${ICON.plus}</button>
        <label class="sr-only" for="ask-input">Ask your Study Coach</label>
        <textarea id="ask-input" rows="1" maxlength="1200" enterkeyhint="send" placeholder="${c.quiz ? "Your answer…" : on || c.notes ? "Ask anything…" : "Or ask anything…"}">${esc(c.draft)}</textarea>
        <button class="round-btn glassy ask-mic ${c.listening ? "live" : ""}" type="button" data-coach="mic" ${c.thinking ? "disabled" : ""} aria-label="${c.listening ? "Stop listening" : "Say it instead of typing"}">${c.listening ? ICON.stop : ICON.mic}</button>
        <button class="round-btn glassy send2 ${canSend ? "ready" : ""}" type="submit" ${canSend ? "" : "disabled"} aria-label="${c.thinking ? "Stop the answer" : "Send message"}">${c.thinking ? ICON.stop : ICON.up}</button>
      </form></div>`;
  [".coach-chips", ".cf-row"].forEach((s, i) => { const row = el.querySelector(s); if (row) row.scrollLeft = sideways[i]; });
  el.querySelectorAll("[data-cols]").forEach(cardColumns);
  breakLines(el.querySelectorAll(".cv .ca-p, .cv .ca-li span, .cv .ca-n span"));
  breakLines(el.querySelectorAll(".cv-row.me .cv-bubble"), { hug: true });
  c.newest = null;
  grow();
  if (typing) { const f = $("#ask-input"); f.focus({ preventScroll: true }); f.setSelectionRange(f.value.length, f.value.length); }
  if (scroll) toEnd();
}
const toEnd = () => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: calm() ? "auto" : "smooth" });
function grow() {
  const f = $("#ask-input");
  if (!f) return;
  f.style.height = "auto";
  if (f.value && f.scrollHeight) f.style.height = `${Math.min(f.scrollHeight, 128)}px`;
}

// ---------- the chat ----------
function add(me, text, labelled = false) {
  const m = { id: D.uid(), me, text };
  c.messages.push(m);
  if (labelled) c.labels.add(m.id);
  if (!me) c.newest = m.id;
  return m;
}
const done = () => { persist(); renderCoach({ scroll: true }); };

function send(text, tool = null) {
  if (c.listening) { listener.cancel(); c.listening = false; }
  const prompt = text.trim();
  if (!prompt || c.thinking) return;
  if (c.quiz && !tool) { answerQuiz(prompt); return; }
  if (tool === "quiz" || (!tool && (K.resolvedTool([...c.messages, { me: true, text: prompt }]) === "quiz" || (c.lastSource && K.isAgain(prompt))))) { startQuiz(prompt); return; }
  if (!tool && K.wantsWeekPlan(prompt)) { c.draft = ""; add(true, prompt); add(false, K.WEEK_PLAN_OPENS); done(); hooks.planWeek(); return; }
  c.draft = "";
  c.quiz = tool ? null : c.quiz;
  add(true, prompt);
  if (!c.notes) {
    // something made of a page needs one: the one the words mean, or else it asks
    const { wanted, page } = K.pageFor(c.messages, tool);
    if (wanted && !page) {
      add(false, "Which notes should I use? Pick them and I’ll start.");
      done();
      c.talksAfter = false;
      chooseNotes(wanted);
      return;
    }
    // cards are made of one page, and the next question is about it too
    if (wanted === "flashcards") setFiles([page]);
  }
  c.thinking = true;
  done();
  // the answer is found at once; a moment of the dots shows that it's on its way
  c.timer = setTimeout(() => {
    const answer = K.coachReply(c.messages, { attachment: c.notes, tool, subject: subject() });
    c.thinking = false;
    add(false, answer, true);
    haptic(20);
    done();
  }, calm() ? 150 : 650);
}

// ---------- the quiz, in the chat ----------
function startQuiz(prompt) {
  c.draft = "";
  add(true, prompt);
  const source = c.notes || (K.isAgain(prompt) ? c.lastSource : null) || K.relevantDocuments(prompt)[0] || c.lastSource;
  if (!source) {
    add(false, "Which notes should I quiz you on? Pick them and we’ll start.");
    done();
    c.talksAfter = false;
    chooseNotes("quiz");
    return;
  }
  const quiz = K.makeQuiz(source, source.id === c.lastSource?.id ? c.asked : new Set(), 5, K.quizTopic(prompt));
  if (!quiz) { add(false, "These notes are too short for a quiz. Add a longer page and try again."); done(); return; }
  if (source.id !== c.lastSource?.id) c.asked = new Set();
  c.quiz = quiz;
  c.lastSource = source;
  quiz.questions.forEach((q) => c.asked.add(q.prompt));
  add(false, K.quizOpening(quiz));
  haptic();
  done();
}
function answerQuiz(attempt) {
  c.draft = "";
  add(true, attempt);
  const answer = K.quizReply(c.quiz, attempt);
  if (K.quizDone(c.quiz)) { K.saveMissed(c.quiz, subject()); c.quiz = null; haptic(30); } else haptic();
  add(false, answer);
  done();
}
function stopQuiz() {
  if (!c.quiz) return;
  K.saveMissed(c.quiz, subject());
  c.quiz = null;
  add(false, "Quiz stopped. Say **again** whenever you want another round.");
  done();
}

// ---------- the notes it works with ----------
// everything it works from is set here, so the list and the combined text never differ
function setFiles(files) {
  c.files = files;
  c.notes = combining(files);
  if (c.notes?.subject) c.subject = c.notes.subject;
}
function openNotes(files) {
  setFiles(files);
  if (files.length) haptic();
  persist();
}
const removeFile = (id) => { openNotes(c.files.filter((f) => f.id !== id)); renderCoach(); };
const forgetPending = () => { c.pending = null; c.talksAfter = false; };
function runPending() {
  const tool = c.pending;
  c.pending = null;
  if (c.talksAfter) { c.talksAfter = false; renderCoach(); talkItThrough(); } else if (tool) runTool(tool); else renderCoach();
}
// "Which notes?": the newest ones, a photo, a file or the sample page
async function chooseNotes(tool = null) {
  c.pending = tool;
  const docs = K.documents();
  const { title, transcript } = E.SAMPLE;
  const options = [...recentUploads(), ...docs].slice(0, 6).map((d) => ({ label: d.title, run: () => { openNotes([d]); runPending(); } }));
  options.push({ label: "Choose photos", run: () => pickFiles("image/*", (files) => upload(files, false)) }, { label: "Open files", run: () => pickFiles("", (files) => upload(files, false)) });
  if (!docs.some((d) => d.title.startsWith(title))) options.push({ label: `Sample notes: ${title}`, run: () => { openNotes([{ id: "sample", subject: "Physics", title, text: transcript.join("\n"), stored: false }]); runPending(); } });
  const i = await glassDialog({ title: "Which notes?", className: "from-add", buttons: options.map((o) => o.label) });
  if (i >= 0) options[i].run(); else forgetPending();
}
// Reads the files one after the other, then opens all of them together. One
// that can't be read doesn't hold up the others.
async function upload(picked, adding) {
  if (!picked.length || c.reading) { forgetPending(); return; }
  // "Which notes?" changes what's open, but files picked one after the other stay together
  const open = adding ? c.files : c.files.filter((f) => !f.stored);
  const round = ++c.uploads;
  const { docs, problems, shortened } = await readFiles(picked, {
    still: () => round === c.uploads,
    onStep(n, total) { if (round === c.uploads) { c.reading = { n, total }; renderCoach(); } },
    // the first photo brings the reader along: every tenth of the way is shown
    onArriving(text) {
      const next = text.replace(/\d(?=%)/, "0");
      if (round === c.uploads && c.reading && next !== (c.reading.arriving || "")) { c.reading.arriving = next; renderCoach(); }
    },
  });
  if (round !== c.uploads) return;
  c.reading = null;
  if (docs.length) {
    openNotes(addingFiles(docs, open));
    // what the words of the files say, so cards and exams land in the right subject
    if (!c.notes.subject) c.subject = D.guessSubject(docs.map((d) => `${d.title}\n${d.text.slice(0, 6000)}`).join("\n")) || c.subject;
    haptic(20);
    runPending();
  } else { forgetPending(); renderCoach(); }
  const message = uploadMessage(problems, shortened);
  if (message) say(message);
}
// the + next to the field: files, photos and notes, all of them together
function addMenu(anchor) {
  const notes = [...recentUploads(), ...K.documents().filter((d) => !c.files.some((f) => f.id === d.id))].slice(0, 12);
  forgetPending();
  popMenu(anchor, [
    { label: "Files", icon: ICON.folder, on: () => pickFiles("", (files) => upload(files, true)) },
    { label: "Photos", icon: ICON.photos, on: () => pickFiles("image/*", (files) => upload(files, true)) },
    ...(notes.length ? [{ label: "Your notes", icon: ICON.note, on: () => popMenu(anchor, notes.map((d) => ({ label: d.title, icon: ICON.doc, on: () => { openNotes(addingFiles([d], c.files)); renderCoach(); } })), { width: 280, align: "left" }) }] : []),
  ], { width: 220, align: "left" });
}
// the open files, to take out one by one
const filesMenu = (anchor) => popMenu(anchor, [
  { head: "Tap one to take it out" },
  ...c.files.map((f) => ({ label: f.title, icon: ICON.minus, on: () => removeFile(f.id) })),
  { line: true },
  { label: "Choose other notes", icon: ICON.docPlus, on: () => { forgetPending(); chooseNotes(); } },
], { width: 280, align: "left" });
export function openNoteInCoach(id, tool = null) {
  const doc = K.documents().find((d) => d.id === id);
  newConversation();
  if (doc) openNotes([doc]);
  hooks.show();
  if (doc && tool) runTool(tool);
}

function runTool(tool) {
  if (c.thinking) return;
  if (K.TOOLS[tool].needsNotes && !c.notes) { c.talksAfter = false; chooseNotes(tool); return; }
  send(K.TOOLS[tool].prompt, tool);
}

function keepNotes() {
  if (!c.notes || c.notes.stored) return;
  const to = subject();
  // each file becomes a note of its own
  openNotes(c.files.map((f) => {
    if (f.stored) return f;
    const note = D.addToLibrary(f.title, f.text.split(/\r?\n/), to);
    D.library.update(note.id, { file: true, subject: to });
    return { ...f, id: note.id, subject: to, stored: true };
  }));
  haptic(20);
  renderCoach();
  say(`Saved to ${to} and added to Coach knowledge.`);
}
const say = (message) => glassAlert({ title: "Study Coach", message });

// ---------- the latest answer: listen, keep, export ----------
const lastAnswer = () => c.messages.filter((m) => !m.me).pop();
function readAnswer() {
  const lines = [];
  for (const line of K.plainAnswer(lastAnswer().text).split("\n").map((l) => l.trim())) {
    if (["answers", "answer key", "marking guide"].includes(line.toLowerCase())) break; // they stay hidden
    if (line) lines.push(line.replace(/^• /, ""));
  }
  openReadToMe("", lines);
}
function saveAnswer() {
  const m = lastAnswer();
  const question = c.messages.filter((x) => x.me).pop()?.text || "Study Coach";
  D.library.add({ id: D.uid(), title: K.SAVED_ANSWER + question.trim().slice(0, 48), subject: "", text: K.plainAnswer(m.text), created: D.today() });
  c.saved = m.id;
  haptic(20);
  renderCoach();
}
function saveToSubject() {
  if (!started()) { say("Ask your Study Coach for a reply first."); return; }
  const text = lastAnswer().text;
  let to = D.allSubjects()[0].name;
  const page = openPage({
    title: "Save Coach Note", back: "Cancel", sheet: true, large: true, a11y: false,
    action: { label: "Save", run(api) {
      D.library.add({ id: D.uid(), title: "Study Coach Note", subject: to, text: K.plainAnswer(text), created: D.today(), file: true });
      api.close();
      say(`Saved to ${to}.`);
    } },
    render(body) {
      body.innerHTML = `<div class="ap-wrap form"><h3 class="fg-h">Save this reply</h3><div class="fg"><p class="fg-reply">${esc(K.plainAnswer(text))}</p></div>
        <h3 class="fg-h">Subject</h3><div class="fg">${subjectRow("data-to", to)}</div></div>`;
    },
  });
  page.body.addEventListener("change", (e) => { if (e.target.matches("[data-to]")) to = e.target.value; });
}

// The answer as a PDF, made here
async function exportAnswer() {
  const text = K.plainAnswer(lastAnswer().text);
  await shareFile(await makePdf({ name: "Study-Coach-Note", width: 612, height: 792, margin: 40, blocks: text.split("\n").map((line) => ({ text: line, size: 14, line: 17 })) }));
}

// ---------- history ----------
// how the last answer starts, in one run of plain words
const preview = (h) => K.plainAnswer((h.messages[h.messages.length - 1]?.text || "").slice(0, 400)).replace(/\*/g, "").split("\n").map((l) => l.trim()).join(" ");
function openHistory() {
  const page = openPage({
    title: "Coach History", back: null, sheet: true, className: "plain-sheet lead-title", actionLast: true,
    action: { label: "Done", run: (api) => api.close() },
    render(body) {
      const items = history();
      body.innerHTML = items.length
        ? `<div class="ch-list">${items.map((h) => `<div class="ch-row" data-row="${h.id}"><button class="ch-open" type="button" data-open="${h.id}">
            <b><span>${esc(h.title)}</span>${h.id === c.id ? "<em>OPEN</em>" : ""}</b>
            <small>${esc(preview(h))}</small>
            <i>${new Date(h.at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${new Date(h.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</i></button>
            <button class="ch-del" type="button" data-del="${h.id}" aria-label="Delete “${esc(h.title)}”">${ICON.trash}</button></div>`).join("")}</div>`
        : `<div class="ch-none">${ICON.bubbles}<b>No conversations yet</b><p>Your Study Coach conversations will be saved privately on this device.</p></div>`;
    },
  });
  const remove = (id) => { deleteConversation(id); page.rerender(); };
  swipeToDelete(page.body, ".ch-row", (row) => remove(row.dataset.row));
  page.body.addEventListener("click", async (e) => {
    const { del, open } = e.target.closest("[data-del], [data-open]")?.dataset || {};
    if (del) { if (await meansDelete()) remove(del); return; }
    const h = open && history().find((x) => x.id === open);
    if (!h) return;
    page.close();
    openConversation(h);
  });
}

// ---------- talk it through (CoachTalk in the app) ----------
// About the notes open here, or else the cards that are back; with neither, the
// notes are chosen first. It starts with ideas that weren't talked about lately.
const TALK_RECENT = "session.talkRecent";
const recentTalk = () => D.store.get(TALK_RECENT, []);
const preferringNew = (items, sentence) => {
  const seen = new Set(recentTalk());
  return [...items.filter((x) => !seen.has(sentence(x))), ...items.filter((x) => seen.has(sentence(x)))];
};
// a card as an idea to talk about: "el perro – the dog", or the sentence with its gap filled in
function ideaSentence(card) {
  if (/ = _____$/.test(card.question)) return `${card.answer} – ${card.question.replace(/ = _____$/, "")}`;
  if (card.question.includes("_____")) return card.question.replace("_____", card.answer);
  return `${card.question} — ${card.answer}`;
}
// up to three cards: the ones that are back first, one language at a time
function cardTalk() {
  const ordered = preferringNew(D.cards.all().slice().sort((a, b) => a.due.localeCompare(b.due)), ideaSentence);
  if (!ordered.length) return null;
  const language = ordered[0].language || null;
  const chosen = ordered.filter((x) => (x.language || null) === language).slice(0, E.IDEA_COUNT);
  return { ideas: chosen.map((x, i) => ({ id: i, sentence: ideaSentence(x), lineIndices: [] })), pageLines: [], language, cardIds: chosen.map((x) => x.id) };
}
// a page of notes: its strongest ideas, the ones not talked about lately first
function noteTalk(lines) {
  if (!lines.length) return null;
  const d = E.distill(lines, E.IDEA_COUNT * 3);
  const picked = preferringNew(d.ideas, (i) => i.sentence).slice(0, E.IDEA_COUNT);
  if (!picked.length) return null;
  const language = E.vocabularyPairs(lines) ? guessTermLanguage(d.prompts.map((x) => x.answer)) : null;
  return { ideas: picked.map((i, n) => ({ ...i, id: n })), pageLines: lines, language, cardIds: [] };
}
function startTalk(talk) {
  haptic();
  const said = talk.ideas.map((i) => i.sentence);
  D.store.set(TALK_RECENT, [...said, ...recentTalk().filter((x) => !said.includes(x))].slice(0, 30));
  openBuddy({
    ideas: talk.ideas, pageLines: talk.pageLines, language: talk.language,
    onFinish: (review) => { D.bringBackTomorrow(review.map((i) => talk.cardIds[i]).filter(Boolean)); hooks.refresh(); },
  });
}
export function talkItThrough() {
  if (c.notes) {
    const talk = noteTalk(c.notes.text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
    if (talk) { startTalk(talk); return; }
    add(true, "Talk it through");
    add(false, "These notes are a bit short to talk through. Add a few full sentences and try again.");
    done();
    return;
  }
  const cards = cardTalk();
  if (cards) startTalk(cards);
  else { c.talksAfter = true; chooseNotes(); }
}
function talkAboutCards() {
  const cards = cardTalk();
  if (cards) startTalk(cards); else talkItThrough();
}

// ---------- the microphone next to the field ----------
// What's said is written into the field, to check and send. Where the browser
// can't recognise speech, the keyboard opens and its own microphone does it.
function toggleMic() {
  if (c.listening) { listener.stop(); return; }
  if (!canListen() || sessionStorage.getItem("session.speechUnavailable") === "1") {
    $("#ask-input")?.focus();
    hooks.toast("Tap the microphone on your keyboard and say it.");
    return;
  }
  haptic();
  const base = c.draft.trim();
  const show = (text) => { c.draft = [base, text].filter(Boolean).join(" "); const f = $("#ask-input"); if (f) { f.value = c.draft; typed(); } };
  const mark = (on) => {
    c.listening = on;
    const b = $(".ask-mic");
    if (!b) return;
    b.classList.toggle("live", on);
    b.innerHTML = on ? ICON.stop : ICON.mic;
    b.setAttribute("aria-label", on ? "Stop listening" : "Say it instead of typing");
  };
  listener.start("en", {
    onState: mark,
    onUpdate: show,
    onResult: (guesses) => { if (guesses[0]) show(guesses[0]); },
    onProblem: (kind) => {
      mark(false);
      if (kind === "unheard") { hooks.toast("I didn’t hear anything. Tap the microphone and try again."); return; }
      sessionStorage.setItem("session.speechUnavailable", "1");
      $("#ask-input")?.focus();
      hooks.toast("Speaking doesn’t work in this browser. Tap the microphone on your keyboard and say it.");
    },
  });
}
function typed() {
  grow();
  const b = $(".send2");
  const ready = Boolean(c.draft.trim());
  if (b && !c.thinking) { b.classList.toggle("ready", ready); b.disabled = !ready; }
}

// ---------- one listener for every tap ----------
const toolMenu = (anchor, withTalk) => popMenu(anchor, [
  // the row over the field has its own Flashcards button
  ...MORE.filter((t) => t !== "flashcards" || !(started() || c.notes)).map((t) => ({ label: K.TOOLS[t].title, icon: TOOL_ICON[t], on: () => runTool(t) })),
  ...(withTalk ? [{ label: "Talk it through", icon: ICON.talk, on: talkItThrough }] : []),
  { line: true }, { label: "Study plan from a file", icon: ICON.plan, on: () => openAutopilot() },
], { width: 276, align: withTalk ? "right" : "center" });

const TAPS = {
  new() { newConversation(); haptic(); renderCoach(); window.scrollTo(0, 0); },
  history: openHistory,
  more: (t) => popMenu(t, [
    { label: "Save last answer to my notes", icon: ICON.save, on: saveToSubject },
    { label: "Export last answer as PDF", icon: ICON.pdf, on: exportAnswer },
    { label: "Refresh my study library", icon: ICON.refresh, on: () => { haptic(); renderCoach(); } },
    ...(started() ? [{ line: true }, { label: "Delete this conversation", icon: ICON.trash, danger: true, on: async () => { if (await meansDelete()) deleteConversation(c.id); } }] : []),
  ]),
  notes() { haptic(); c.talksAfter = false; chooseNotes(); },
  add: addMenu,
  files: filesMenu,
  drop() { openNotes([]); renderCoach(); },
  keep: keepNotes,
  tools: (t) => toolMenu(t, started()),
  talk: talkItThrough,
  pick(t) {
    haptic();
    if (t.dataset.kind === "back") { const last = justNow(); if (last) openConversation(last.h); }
    else if (t.dataset.kind === "test") hooks.planWeek();
    else if (t.dataset.kind === "cards") talkAboutCards();
    else { const latest = K.documents()[0]; if (latest) { openNotes([latest]); runTool("explain"); } }
  },
  skip() { answerQuiz("skip"); },
  "stop-quiz": stopQuiz,
  review() { haptic(); openReview({ subject: c.notes?.subject || subject(), startsNow: true }); },
  read() { haptic(); readAnswer(); },
  save: saveAnswer,
  mic: toggleMic,
};
view().addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  const d = t.dataset;
  if (d.answers) {
    const box = t.parentElement;
    const open = t.getAttribute("aria-expanded") !== "true";
    t.setAttribute("aria-expanded", open);
    t.querySelector("span").textContent = `${open ? "Hide" : "Show"} ${d.answers}`;
    box.querySelector(".ca-hidden").hidden = !open;
    box.querySelector(".ca-try").hidden = open;
    return;
  }
  // after "hello" a tool runs with whatever it knows, without asking for notes first
  if (d.coachTool) { haptic(); if (d.straight !== undefined) send(K.TOOLS[d.coachTool].prompt, d.coachTool); else runTool(d.coachTool); return; }
  if (d.coachSay) { haptic(); send(d.coachSay); return; }
  if (d.coachRemove) { haptic(); removeFile(d.coachRemove); return; }
  if (d.coach) TAPS[d.coach]?.(t);
});
view().addEventListener("submit", (e) => {
  if (e.target.id !== "ask-form") return;
  e.preventDefault();
  if (c.thinking) { cancelReply(); haptic(); renderCoach(); return; }
  send(c.draft);
});
view().addEventListener("input", (e) => { if (e.target.id === "ask-input") { c.draft = e.target.value; typed(); } });
view().addEventListener("change", (e) => { if (e.target.matches("[data-coach-subject]")) c.subject = e.target.value; });
view().addEventListener("keydown", (e) => {
  if (e.target.id === "ask-input" && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!c.thinking) send(c.draft); }
});
