// Notes, like the app's NotesView: write it once, study it right away.
// While you write, the page shows what matters (the three key ideas, or for a
// word list the three words that need practice); one tap turns the note into
// The First Two Minutes. Plus "Read to me".
import * as E from "./engine.js";
import * as D from "./data.js";
import { esc, haptic, highlight, openPage, closeAllPages, sayWord, stopVoice, voiceLanguage, SPEAKER } from "./ui.js";
import { subjectStyle, subjectSymbol } from "./look.js";
import { guessTermLanguage } from "./buddy.js";
import { startExperience } from "./app.js";

const MIN_LINES = 3;
const LINES_PER_PAGE = 12;
const LANGUAGE_NAMES = { es: "Spanish", en: "English", de: "German", fr: "French", hu: "Hungarian" };
const linesOf = (text) => String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
// lists, like in Notes: a box or a dot at the start of a line
const UNCHECKED = "☐ ", CHECKED = "☑ ", BULLET = "• ";
const MARKS = [UNCHECKED, CHECKED, BULLET];
const plain = (line) => line.replace(/^(☐|☑|•)\s*/, "");

const ICON = {
  pinFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M9 3h6l-1 6 3.5 3.5V14H13v6.5l-1 1.5-1-1.5V14H6.5v-1.5L10 9z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17"/><path class="f" d="M7 12.5h2v2H7zM11 12.5h2v2h-2zM15 12.5h2v2h-2zM7 16h2v2H7zM11 16h2v2h-2z"/></svg>',
  // SF Symbols' square.and.pencil, the app's New note
  compose: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.5 4.5H6.8a2.3 2.3 0 0 0-2.3 2.3v10.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3v-4.7"/><path d="M17.7 3.7a1.9 1.9 0 0 1 2.7 2.7l-7.9 7.9-3.5.8.8-3.5z"/></svg>',
  note: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/></svg>',
  words: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V17A2.5 2.5 0 0 1 4 14.5v-9Z"/><path class="cut" d="m8.8 14 3.2-8 3.2 8M10 11.2h4"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path class="cut" d="M9 11.5h6v4.5H9zM10.2 11.5V10a1.8 1.8 0 0 1 3.6 0v1.5"/></svg>',
  atom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="6" cy="12" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="18" cy="12" r="1.8"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="f" x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>',
  again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 6v12L4 12zM20 6v12l-8-6z"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 6v12l8-6zM4 6v12l8-6z"/></svg>',
  hare: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17c2-4 6-6 10-6l3-5 1 5c1.5.5 2.5 1.8 2.5 3.5S19 18 17 18H7"/><circle class="f" cx="17.5" cy="13" r=".9"/></svg>',
  tortoise: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 15c0-3.5 3-6 7-6s7 2.5 7 6zM17 13h2.5a1.5 1.5 0 0 1 0 3H17M6 15v3M14 15v3"/></svg>',
  textSize: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19 8 6l5 13M4.8 14.5h6.4M14 19l3.5-9 3.5 9M15.2 16h4.6"/></svg>',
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

// a long note is cut into pages of twelve lines: one page at a time
function pagesOf(title, rawLines) {
  const bodyLines = rawLines.map(plain).filter(Boolean);
  const pages = [];
  for (let i = 0; i < bodyLines.length; i += LINES_PER_PAGE) pages.push([pageTitle(title), ...bodyLines.slice(i, i + LINES_PER_PAGE)]);
  return pages;
}

// The next two minutes, worked out from the latest note with enough in it:
// its first page and first small step (TwoMinuteStart in the app)
export function nextTwoMinutes() {
  const stamp = (n) => n.updatedAt || `${n.updated || n.created || ""}T00:00:00`;
  const note = D.library.all().slice().sort((a, b) => stamp(b).localeCompare(stamp(a)))
    .find((n) => split(n).body.length >= MIN_LINES);
  if (!note) return null;
  const { title, body } = split(note);
  const page = pagesOf(title, body)[0];
  return { noteTitle: title || body[0] || "Your note", step: E.distill(page).firstStep, page };
}

// any note with enough in it is two minutes away from a first step
function firstPageOf(note) {
  const { title, body } = split(note);
  return body.length >= MIN_LINES ? pagesOf(title, body)[0] : null;
}

// A note as a file to keep: Save to Files on iPhone and iPad (the share sheet
// where it's there), a download elsewhere. Handwriting goes as a picture.
export async function saveNoteFile(note) {
  const { title, body } = split(note);
  const name = (plain(title || body[0] || "Note").replace(/[\\/:*?"<>|]/g, "").slice(0, 60) || "Note");
  const files = [new File([[title, "", ...body].join("\n")], `${name}.txt`, { type: "text/plain" })];
  if (note.drawing) {
    const blob = await (await fetch(note.drawing)).blob();
    files.push(new File([blob], `${name} (handwriting).png`, { type: "image/png" }));
  }
  if (navigator.canShare?.({ files })) {
    try { await navigator.share({ files, title: name }); return; } catch { /* cancelled: nothing to do */ return; }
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

// Writing by hand: a lined page, Apple Pencil or a finger; it's kept as a picture
function openSketch(existing, done) {
  let strokes = 0;
  let box = null;          // where there's writing, in page points
  let ratio = 1;
  const grow = (x, y, pad = 6) => {
    box = box ? { x0: Math.min(box.x0, x - pad), y0: Math.min(box.y0, y - pad), x1: Math.max(box.x1, x + pad), y1: Math.max(box.y1, y + pad) }
      : { x0: x - pad, y0: y - pad, x1: x + pad, y1: y + pad };
  };
  // only the part with writing on it is kept, so it shows up big in the note
  const picture = (canvas) => {
    if (!box) return null;
    const pad = 16;
    const x0 = Math.max(0, box.x0 - pad), y0 = Math.max(0, box.y0 - pad);
    const w = Math.min(canvas.width / ratio, box.x1 + pad) - x0, h = Math.min(canvas.height / ratio, box.y1 + pad) - y0;
    const out = document.createElement("canvas");
    out.width = Math.round(w * ratio); out.height = Math.round(h * ratio);
    out.getContext("2d").drawImage(canvas, x0 * ratio, y0 * ratio, w * ratio, h * ratio, 0, 0, out.width, out.height);
    return out.toDataURL("image/png");
  };
  const page = openPage({
    title: "Write by hand", className: "rounded sketch-page",
    back: "Cancel",
    action: { label: "Done", run(p) { done(picture(p.body.querySelector("canvas"))); p.close(); } },
    render(body) {
      body.innerHTML = `<div class="sk-wrap"><canvas class="sk-canvas" aria-label="Page to write on with Apple Pencil or your finger"></canvas>
        <button class="pill-btn sk-clear" type="button">Clear</button></div>`;
      const canvas = body.querySelector("canvas");
      ratio = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.min(body.clientWidth || window.innerWidth, 900);
      const height = Math.max(window.innerHeight * 1.4, 900);
      canvas.width = width * ratio; canvas.height = height * ratio;
      canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
      const ctx = canvas.getContext("2d");
      ctx.scale(ratio, ratio);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#ffffff";
      // what was written before goes back at the top of the page, its own size
      if (existing) {
        const img = new Image();
        img.onload = () => {
          const w = Math.min(width, img.width / ratio), h = img.height / ratio * (w / (img.width / ratio));
          ctx.drawImage(img, 16, 16, w, h);
          grow(16, 16, 0); grow(16 + w, 16 + h, 0);
        };
        img.src = existing;
      }
      let last = null;
      const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, p: e.pressure || 0.5 }; };
      canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); last = point(e); });
      canvas.addEventListener("pointermove", (e) => {
        if (!last) return;
        const now = point(e);
        ctx.lineWidth = 1.5 + now.p * 3;
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(now.x, now.y); ctx.stroke();
        grow(now.x, now.y);
        last = now; strokes += 1;
      });
      const end = () => (last = null);
      canvas.addEventListener("pointerup", end);
      canvas.addEventListener("pointercancel", end);
      // a pen or a finger on the page writes instead of scrolling
      canvas.style.touchAction = "none";
      body.querySelector(".sk-clear").addEventListener("click", () => { ctx.clearRect(0, 0, width, height); strokes = 0; box = null; existing = null; });
    },
  });
  return page;
}

function relative(note) {
  const day = note.updated || note.created || D.today();
  const d = D.daysBetween(day, D.today());
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? `${d} days ago` : D.niceDate(day);
}

// ======================================================================
// The notes list
// ======================================================================
const EXAMPLES = [
  { key: "physics", title: "Physics notes", icon: ICON.atom, color: "#7ab8e6", noteTitle: E.SAMPLE.transcript[0].replace(/\s*\(.*\)\s*$/, ""), lines: E.SAMPLE.transcript.slice(1), subject: "Physics" },
  { key: "spanish", title: "Spanish words", icon: ICON.words, color: "#fa7366", noteTitle: "Spanish words", subject: "Languages",
    lines: ["el perro – the dog", "la familia – the family", "la ventana – the window", "el animal – the animal", "el queso – the cheese", "el hotel – the hotel", "la playa – the beach", "el chocolate – the chocolate", "la luna – the moon", "el color – the color", "Tip: el words are masculine, la words feminine"] },
];

export function openNotesPage() {
  let query = "";
  let notebook = null;   // a subject's name; null is every note
  const stamp = (n) => n.updatedAt || `${n.updated || n.created || ""}T00:00:00`;
  const groupOf = (n) => {
    if (n.pinned) return "Pinned";
    const d = D.daysBetween(n.updated || n.created || D.today(), D.today());
    return d <= 0 ? "Today" : d === 1 ? "Yesterday" : d < 7 ? "Previous 7 Days" : "Earlier";
  };
  const GROUPS = ["Pinned", "Today", "Yesterday", "Previous 7 Days", "Earlier"];

  function rowHtml(n) {
    const { title, body: lines } = split(n);
    const words = / words$/.test(n.summary || "") || n.subject === "Languages";
    const preview = plain(title ? lines[0] || "" : lines[1] || "");
    const style = n.subject ? subjectStyle(n.subject) : null;
    return `<div class="nt-row lum">
      <button class="nt-open" type="button" data-nt-open="${n.id}">
        <span class="nt-ico ${words ? "words" : ""}">${words ? ICON.words : ICON.note}</span>
        <span class="nt-text"><b>${n.pinned ? '<i class="nt-pin" aria-label="Pinned">📌</i>' : ""}${esc(plain(title || lines[0] || "New note"))}${n.drawing ? ' <i class="nt-hand" aria-label="Written by hand">✎</i>' : ""}</b>${preview ? `<small>${esc(preview)}</small>` : ""}
          <em>${n.subject ? `<span class="nt-book" style="--c:${style.color}">${subjectSymbol(n.subject)}${esc(n.subject)}</span>` : ""}${esc([relative(n), n.summary].filter(Boolean).join(" · "))}</em></span>${firstPageOf(n) ? "" : ICON.chev}</button>
      ${firstPageOf(n) ? `<button class="nt-two" type="button" data-nt-two="${n.id}" aria-label="Two minutes with ${esc(title || "this note")}. Opens The First Two Minutes with this note">${ICON.play}<span>2 min</span></button>` : ""}
      <div class="nt-menu" role="menu" aria-label="${esc(title || "This note")}" hidden>
        <button type="button" data-nt-pin="${n.id}"><span aria-hidden="true">📌</span><span>${n.pinned ? "Unpin" : "Pin"}</span></button>
        <button type="button" data-nt-read="${n.id}">${ICON.speaker}<span>Read to me</span></button>
        <button type="button" class="danger" data-nt-del="${n.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg><span>Delete</span></button></div>
    </div>`;
  }

  // the notes in the chosen notebook that match the search, grouped like Notes
  function listHtml() {
    const q = query.trim().toLowerCase();
    const notes = D.library.all().slice().sort((a, b) => stamp(b).localeCompare(stamp(a)))
      .filter((n) => !notebook || n.subject === notebook)
      .filter((n) => !q || `${n.title} ${n.text}`.toLowerCase().includes(q));
    if (!notes.length) return q ? `<p class="muted center nt-none">No notes with “${esc(query)}”.</p>` : "";
    return GROUPS.map((g) => {
      const members = notes.filter((n) => groupOf(n) === g);
      return members.length ? `<p class="nt-group ${g === "Pinned" ? "pinned" : ""}">${g === "Pinned" ? ICON.pinFill : ICON.calendar}<span>${g}</span></p>${members.map(rowHtml).join("")}` : "";
    }).join("");
  }

  function shelfHtml() {
    const all = D.library.all();
    const books = D.allSubjects().map((s) => ({ name: s.name, count: all.filter((n) => n.subject === s.name).length })).filter((b) => b.count);
    if (!books.length) return "";
    const chip = (name, count, label) => `<button class="nt-chip ${notebook === name ? "on" : ""}" type="button" data-nt-book="${esc(name || "")}" style="--c:${name ? subjectStyle(name).color : "#b59cf0"}" aria-pressed="${notebook === name}">${esc(label)}<em>${count}</em></button>`;
    return `<div class="nt-shelf" role="group" aria-label="Notebooks">${chip(null, all.length, "All notes")}${books.map((b) => chip(b.name, b.count, b.name)).join("")}</div>`;
  }

  const newNote = () => { haptic(); openNoteEditor(null, notebook ? { title: "", body: "", subject: notebook } : null); };
  const page = openPage({
    title: "Notes", className: "rounded", large: true,
    back: "Home",
    action: { label: "New note", icon: ICON.compose, run: newNote },
    render(body) {
      body.innerHTML = `<div class="ap-wrap nt-page">
        <p class="muted lead">Type, dictate, snap a page or write by hand. While you write, SESSION shows what matters, and one tap turns a note into your first two minutes.</p>
        <button class="btn primary wide" type="button" data-nt="new">${ICON.compose}<span>New note</span></button>
        <input class="text-in nt-search" type="search" placeholder="Search your notes" value="${esc(query)}" aria-label="Search your notes" enterkeyhint="search">
        <div class="nt-shelf-host">${shelfHtml()}</div>
        <div class="nt-list">${listHtml()}</div>
      </div>
      <div class="nt-help-wrap">
        <div class="nt-help-menu" role="menu" aria-label="Try an example" hidden>
          <p class="nt-help-h">Try an example</p>
          ${EXAMPLES.map((x) => `<button type="button" role="menuitem" data-nt-ex="${x.key}">${x.icon}<span>${esc(x.title)}</span></button>`).join("")}
          <p class="nt-help-foot">${ICON.lock}<span>Notes stay in this browser.</span></p>
        </div>
        <button class="nt-help" type="button" data-nt-help aria-label="Try an example note" aria-expanded="false" aria-haspopup="menu"><span aria-hidden="true">?</span></button>
      </div>`;
      body.querySelector(".nt-search").addEventListener("input", (e) => {
        query = e.target.value;
        body.querySelector(".nt-list").innerHTML = listHtml();
      });
    },
  });
  const redraw = () => {
    page.body.querySelector(".nt-shelf-host").innerHTML = shelfHtml();
    page.body.querySelector(".nt-list").innerHTML = listHtml();
  };
  page.page.addEventListener("page-refresh", () => page.rerender());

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
      if (n) { const { title, body } = split(n); openReadToMe(title || null, body); }
      return;
    }
    if (d.ntDel) {
      if (!confirm("Delete this note? Its cards stay.")) return;
      D.library.remove(d.ntDel);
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
export function openNoteEditor(noteId, template = null) {
  let note = noteId ? D.library.all().find((n) => n.id === noteId) : null;
  const start = note ? split(note) : { title: template?.title || "", body: linesOf(template?.body) };
  let subject = note ? note.subject || "" : template?.subject || "";
  let drawing = note?.drawing || null;
  let saveTimer = null;
  let insightTimer = null;
  let lastInsight = null;

  const read = (body) => ({ title: body.querySelector("#ne-title").value, lines: linesOf(body.querySelector("#ne-body").value) });

  let savedText = note ? [start.title, ...start.body].filter(Boolean).join("\n") : "";
  function save(body) {
    const { title, lines } = read(body);
    if (!title.trim() && !lines.length) return;
    const text = [title.trim(), ...lines].filter(Boolean).join("\n");
    if (text === savedText) return; // nothing changed: the note keeps its place
    savedText = text;
    const insight = insightOf(title, lines);
    const fields = { title: title.trim() || plain(lines[0] || "") || "New note", text, updated: D.today(), updatedAt: new Date().toISOString(), summary: summaryOf(insight) };
    if (note) note = D.library.update(note.id, fields);
    else note = D.library.add({ id: D.uid(), subject: subject || D.guessSubject(text), created: D.today(), drawing, ...fields });
  }

  function insightPanel(insight) {
    if (insight.kind === "short") return `<article class="acard ni ni-short lum"><p class="ni-h">✦ What matters</p>
      <p class="muted">Keep writing. After three lines, Session shows what matters here. It all happens in this browser.</p></article>`;
    if (insight.kind === "ideas") return `<article class="acard ni ni-ideas lum"><p class="ni-h">💡 What matters so far</p>
      ${insight.ideas.map((idea, i) => `<p class="ni-idea"><span style="background:${highlight(i)}">${i + 1}</span>${esc(idea)}</p>`).join("")}</article>`;
    const name = LANGUAGE_NAMES[insight.language];
    return `<article class="acard ni ni-words lum"><p class="ni-h">${name ? `Word list · ${name}` : "Word list"}</p>
      <p class="muted">${insight.count} words. These need practice first:</p>
      <div class="ni-chips">${insight.practise.map((w, i) => `<button type="button" data-hear="${esc(w)}" data-hear-lang="${insight.language}" style="background:${highlight(i)}">${SPEAKER}<span>${esc(w)}</span></button>`).join("")}</div></article>`;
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
      const { title, lines } = read(body);
      const insight = insightOf(title, lines);
      const key = JSON.stringify(insight);
      if (key !== lastInsight) { lastInsight = key; body.querySelector(".ni-host").innerHTML = insightPanel(insight); }
      body.querySelector("#ne-start").disabled = lines.length < MIN_LINES;
      body.querySelector(".ne-hint").textContent = startHint(title, lines, insight);
      body.querySelector("[data-ne='read']").hidden = !lines.length;
      save(body);
    }, 450);
  }

  const page = openPage({
    title: "Note", className: "rounded",
    back: "Notes",
    render(body) {
      const insight = insightOf(start.title, start.body);
      lastInsight = JSON.stringify(insight);
      body.innerHTML = `<div class="ap-wrap ne">
        <input id="ne-title" class="ne-title" type="text" placeholder="Title" value="${esc(start.title)}" enterkeyhint="next" aria-label="Title">
        <label class="ne-book"><span>Notebook</span><select id="ne-subject" aria-label="Notebook">
          <option value="">No notebook</option>${D.allSubjects().map((x) => `<option ${x.name === subject ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>
        <div class="ne-bar" role="toolbar" aria-label="Lists">
          <button type="button" data-mark="check" aria-label="Checklist">☐ Checklist</button>
          <button type="button" data-mark="bullet" aria-label="Bulleted list">• List</button>
          <button type="button" data-ne="draw" aria-label="Write by hand">✎ Write by hand</button>
          <button type="button" data-ne="save" aria-label="Save as a file">⤓ Save</button>
        </div>
        <div class="ne-box"><textarea id="ne-body" rows="10" placeholder="One idea per line.&#10;For a word list: el perro – the dog&#10;Lists and checklists: the buttons above" aria-label="Note">${esc(start.body.join("\n"))}</textarea></div>
        <button class="ne-hand ${drawing ? "has" : ""}" type="button" data-ne="draw" aria-label="${drawing ? "Your handwriting. Opens it to write more" : "Write by hand with Apple Pencil or your finger"}">
          ${drawing ? `<img src="${drawing}" alt="">` : `<b>✎ Write by hand</b><small>With Apple Pencil on iPad, or your finger.</small>`}</button>
        <p class="ne-saved" ${note ? "" : "hidden"}>✓ Saved in this browser as you write. Save it as a file with ⤓ Save.</p>
        <div class="ne-tools">
          <button class="pill-btn" type="button" data-ne="read" ${start.body.length ? "" : "hidden"}>${ICON.speaker}<span>Read to me</span></button>
          <p class="ne-tip">🎙 Tap the mic on the keyboard to dictate. On iPhone or iPad, touch and hold in the note and choose <b>Scan Text</b> to add a page from the camera.</p>
        </div>
        <div class="ni-host">${insightPanel(insight)}</div>
        <button class="btn primary wide" id="ne-start" type="button" ${start.body.length >= MIN_LINES ? "" : "disabled"}>${ICON.play}<span>Start my first two minutes</span></button>
        <p class="muted small center ne-hint">${esc(startHint(start.title, start.body, insight))}</p>
      </div>`;
      const area = body.querySelector("#ne-body");
      const grow = () => { area.style.height = "auto"; area.style.height = `${Math.max(230, area.scrollHeight + 4)}px`; };
      requestAnimationFrame(grow);
      body.addEventListener("input", (e) => {
        if (e.target.id === "ne-subject") return;
        grow(); follow(body);
        body.querySelector(".ne-saved").hidden = false;
      });
      area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) continueList(area, e); });
      area.addEventListener("click", () => { if (tickBox(area)) haptic(); });
      body.querySelector("#ne-subject").addEventListener("change", (e) => {
        subject = e.target.value;
        if (note) note = D.library.update(note.id, { subject: subject || null });
      });
      body.querySelector("#ne-title").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); area.focus(); } });
      // straight to writing: the title can wait
      if (!start.title && !start.body.length) setTimeout(() => area.focus(), 400);
    },
  });
  page.onClose = () => { clearTimeout(insightTimer); save(page.body); };
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.mark) {
      const area = page.body.querySelector("#ne-body");
      setMark(area, t.dataset.mark === "check" ? UNCHECKED : BULLET);
      return;
    }
    if (t.dataset.ne === "draw") {
      openSketch(drawing, (picture) => {
        drawing = picture;
        if (!note && picture) save(page.body);
        if (!note && picture) note = D.library.add({ id: D.uid(), title: "Handwritten note", text: "Handwritten note", subject: subject || null, created: D.today(), updated: D.today(), updatedAt: new Date().toISOString(), drawing: picture });
        else if (note) note = D.library.update(note.id, { drawing: picture, updated: D.today(), updatedAt: new Date().toISOString() });
        const hand = page.body.querySelector(".ne-hand");
        hand.classList.toggle("has", !!picture);
        hand.innerHTML = picture ? `<img src="${picture}" alt="">` : `<b>✎ Write by hand</b><small>With Apple Pencil on iPad, or your finger.</small>`;
      });
      return;
    }
    if (t.dataset.ne === "save") {
      save(page.body);
      if (note) saveNoteFile(note);
      return;
    }
    if (t.dataset.ne === "read") {
      const { title, lines } = read(page.body);
      save(page.body);
      openReadToMe(title || null, lines);
    }
    if (t.id === "ne-start") {
      const { title, lines } = read(page.body);
      save(page.body);
      const pages = pagesOf(title, lines);
      if (pages.length === 1) { closeAllPages(); startExperience(pages[0]); }
      else if (pages.length > 1) choosePage(pages);
    }
    if (t.dataset.nePage) {
      const pages = pagesOf(read(page.body).title, read(page.body).lines);
      closeAllPages();
      startExperience(pages[Number(t.dataset.nePage)]);
    }
  });

  function choosePage(pages) {
    const host = page.body.querySelector(".ne-hint");
    host.innerHTML = `<span class="ne-pages"><b>Which page first?</b> One page at a time. Starting is easier that way.
      ${pages.map((p, i) => `<button class="pill-btn" type="button" data-ne-page="${i}">Page ${i + 1}: ${esc(p[1] || "")}</button>`).join("")}</span>`;
  }
  return page;
}

// ======================================================================
// Read to me: the note, line by line, the line being read lit up
// ======================================================================
/** Read to me for one saved note. */
export function readNote(id) {
  const n = D.library.all().find((x) => x.id === id);
  if (n) { const { title, body } = split(n); openReadToMe(title || null, body); }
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
