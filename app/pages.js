// The pages that open over the tabs and mirror the app's own: Search, Study
// Journal, Memory Cards, the debrief after a focus, setting up one session,
// My Timetable and its class form, and adding something to the Schedule.
import * as D from "./data.js";
import { openCardComposer } from "./review.js";
import { openPage, popMenu, glassAlert, askFirst, haptic, esc, plural, highlight } from "./ui.js";
import { subjectStyle, subjectSymbol, EVENT_TYPES, eventType } from "./look.js";
import * as E from "./engine.js";
import { makeQuiz } from "./coachkit.js";
import { openNoteEditor } from "./notes.js";
import { openAssessment } from "./assess.js";

const same = (a, b) => (a || "").toLowerCase() === (b || "").toLowerCase();
const linesOf = (text) => String(text || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
export const roomLabel = (r) => (/^\d/.test(r) ? `Room ${r}` : r);

// Date.formatted(date: .abbreviated, time: .shortened): "Dec 21, 2026 at 17:00"
export const shortDate = (day) => (day instanceof Date ? day : D.toDate(day)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
export const stamp = (when) => `${shortDate(when)} at ${when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
const logDate = (e) => (e.at ? new Date(e.at) : D.toDate(e.day));
const minutesOf = (e) => Math.max(1, Math.round((e.seconds || 0) / 60));

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  searchSpark: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path class="f" d="m10.5 7 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/>'),
  search: svg('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>'),
  clear: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="m8.8 8.8 6.4 6.4M15.2 8.8l-6.4 6.4"/>'),
  task: svg('<path d="m3.5 6.5 1.5 1.5L8 5M3.5 13l1.5 1.5L8 11.5M3.5 19.5 5 21l3-3M11 6.5h9.5M11 13h9.5M11 19.5h9.5"/>'),
  note: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 12.5h8M8 16h5"/>'),
  doc: svg('<path class="f" d="M6 2.5h7.5L19 8v11.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2Z"/><path class="cut" d="M8 12.5h7M8 16h7M8 9h3"/>'),
  cards: svg('<rect x="3" y="8.5" width="14.5" height="11" rx="2.5"/><path d="M6.5 5h12A2.5 2.5 0 0 1 21 7.5v8.5"/>'),
  cal: svg('<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  calClock: svg('<path d="M20.5 11V8a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3H11M3.5 10h17M8 3v4M16 3v4"/><circle class="f" cx="17.5" cy="17" r="4.8"/><path class="cut" d="M17.5 14.6V17l1.6 1.2"/>'),
  journal: svg('<path class="f" d="M6 3h11.5A1.5 1.5 0 0 1 19 4.5V17H7a2 2 0 0 0 0 4h12v-1.5H7.2a.5.5 0 0 1 0-1H19V21H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2Z"/>'),
  chev: svg('<path d="m9 5 7 7-7 7"/>'),
  seal: svg('<path class="f" d="m12 1.8 2.6 2 3.3-.2.9 3.2 2.8 1.8-1.2 3.1 1.2 3.1-2.8 1.8-.9 3.2-3.3-.2-2.6 2-2.6-2-3.3.2-.9-3.2-2.8-1.8 1.2-3.1-1.2-3.1 2.8-1.8.9-3.2 3.3.2z"/><path class="cut" d="m8 11.9 2.8 2.8 5.3-5.6"/>'),
  dots: svg('<circle cx="5.5" cy="12" r="1.7" class="f"/><circle cx="12" cy="12" r="1.7" class="f"/><circle cx="18.5" cy="12" r="1.7" class="f"/>'),
  arrow: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M7.5 12h8.5M12.5 8.2l3.8 3.8-3.8 3.8"/>'),
  heart: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path class="f" d="M9.5 12.5S6.8 10.7 6.8 9a1.5 1.5 0 0 1 2.7-.9A1.5 1.5 0 0 1 12.2 9c0 1.7-2.7 3.5-2.7 3.5z"/><path d="M14.5 8.5h3M14.5 11.5h3M7 16h10.5"/>'),
  tray: svg('<path d="M4 13.5 6.5 5h11L20 13.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13.5h4.5l1.2 2.3h4.6l1.2-2.3H20M8 8.5h8M7.5 11h9"/>'),
  trash: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  plusCircle: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M12 7.5v9M7.5 12h9"/>'),
  eye: svg('<path class="f" d="M12 5C6.5 5 2.8 9.3 1.8 12c1 2.7 4.7 7 10.2 7s9.2-4.3 10.2-7C21.2 9.3 17.5 5 12 5Z"/><circle class="cut" cx="12" cy="12" r="3.2"/>'),
  brain: svg('<path class="f" d="M9.5 3A3 3 0 0 0 6.6 5.3A3.4 3.4 0 0 0 4 8.6a3.5 3.5 0 0 0-.8 5.1A3.5 3.5 0 0 0 6 18.5 3 3 0 0 0 11.5 19.5V4.5A2 2 0 0 0 9.5 3Zm5 0a2 2 0 0 0-2 1.5v15A3 3 0 0 0 18 18.5a3.5 3.5 0 0 0 2.8-4.8A3.5 3.5 0 0 0 20 8.6a3.4 3.4 0 0 0-2.6-3.3A3 3 0 0 0 14.5 3Z"/>'),
  bulb: svg('<path class="f" d="M12 5.5a5.5 5.5 0 0 0-3.2 10V18h6.4v-2.5a5.5 5.5 0 0 0-3.2-10Z"/><path d="M10 20.5h4M12 1.5v1.3M4.8 4.5l1 1M19.2 4.5l-1 1M2 11h1.5M20.5 11H22"/>'),
  ecg: svg('<path d="M2 12h4l2-6 4 12 3-9 2 3h5"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.7h.01"/>'),
  play: svg('<path class="f" d="M7 4.5v15l12-7.5z"/>'),
  wind: svg('<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15.5a2.8 2.8 0 1 1-2.8 2.8M3 17h7.5a2.3 2.3 0 1 1-2.3 2.3"/>'),
  later: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M7.5 12h8.5M12.5 8.2l3.8 3.8-3.8 3.8"/>'),
  boltHeart: svg('<path class="f" d="M12 21S3 15.3 3 8.8A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 9 2.4C21 15.3 12 21 12 21Z"/><path class="cut" d="m13 7.5-3.5 5h5L11 17.5"/>'),
  heartCircle: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut fillcut" d="M12 17s-4.6-2.9-4.6-6.2A2.5 2.5 0 0 1 12 9.6a2.5 2.5 0 0 1 4.6 1.2C16.6 14.1 12 17 12 17Z"/>'),
  checkCircle: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="m7.7 12.3 3 3 5.7-6.2"/>'),
  circle: svg('<circle cx="12" cy="12" r="9"/>'),
  scan: svg('<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 7.5h5l3 3v6H8z"/>'),
  calPlus: svg('<path d="M20.5 11V8a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3H11M3.5 10h17M8 3v4M16 3v4M17.5 13.5v7M14 17h7"/>'),
  sliders: svg('<path d="M3.5 6.5h9M17 6.5h3.5M3.5 12h3M11 12h9.5M3.5 17.5h9M17 17.5h3.5"/><circle cx="14.7" cy="6.5" r="2.2"/><circle cx="8.7" cy="12" r="2.2"/><circle cx="14.7" cy="17.5" r="2.2"/>'),
  undo: svg('<path d="M5 12a7.5 7.5 0 1 0 2.3-5.4"/><path d="M8 2.5 7 7l4.5 1"/>'),
  pencil: svg('<path d="M15.5 4.5a2.1 2.1 0 0 1 3 3L8.5 17.5 4.5 19l1.5-4z"/>'),
  alert: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M12 7v6M12 16.5h.01"/>'),
  check: svg('<path d="m5.5 12.5 4 4 9-9.5"/>'),
  back: svg('<circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M9.8 7.3 7 10l2.8 2.7M7.3 10h6.2a2.7 2.7 0 0 1 0 5.4H11"/>'),
  table: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M9.5 9.5v10"/>'),
};

// what the tabs do for these pages (set in tabs.js, so nothing loops)
let hooks = { focus() {}, setup() {}, startFocus() {}, day() {}, materials() {}, refresh() {} };
export const setPageHooks = (h) => { hooks = { ...hooks, ...h }; };

const pageHead = (caps, title, text, icon = "", color = "#ccd1fa") => `<header class="px-head"><p class="px-caps" style="color:${color}">${icon}<span>${caps}</span></p>
  <h2 class="px-title" tabindex="-1">${title}</h2><p class="px-lead">${text}</p></header>`;
const toggleRow = (id, title, sub, on, cls = "") => `<label class="px-tog ${cls}"><span><b>${title}</b>${sub ? `<small>${sub}</small>` : ""}</span><input type="checkbox" role="switch" data-tog="${id}" ${on ? "checked" : ""}><i></i></label>`;
const subjectSelect = (attr, chosen, none) => `<select ${attr}>${none ? `<option value="">${none}</option>` : ""}${D.allSubjects().map((s) => `<option ${same(s.name, chosen) ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>`;

const isDone = (t) => t.status === "completed" || !!t.result;

// ======================================================================
// Search (UniversalSearchView)
// ======================================================================
const KINDS = {
  task: ["Tasks", ICON.task, "#ccd1fa"],
  note: ["Notes", ICON.note, "#ffd60a"],
  material: ["Materials", ICON.doc, "#0a84ff"],
  card: ["Memory Cards", ICON.cards, "#b59ce3"],
  event: ["Calendar", ICON.cal, "#ff9f0a"],
  journal: ["Study Journal", ICON.journal, "#30d158"],
};
function searchItems(q) {
  const study = (s) => s || "General study";
  const taskState = (t) => (t.done ? "Completed" : `${t.due} ${t.time || "23:59"}` < `${D.today()} ${D.minutesToClock(D.nowMinutes())}` ? "Overdue" : `Due ${shortDate(t.due)}`);
  return [
    ...D.tasks.all().map((t) => ({ kind: "task", id: t.id, title: t.title, detail: `${study(t.subject)} · ${t.minutes || 25} min · ${taskState(t)}`, text: `${t.title} ${study(t.subject)} ${taskState(t)} ${t.notes || ""}` })),
    ...D.library.all().filter((n) => !n.file).map((n) => {
      const lines = linesOf(n.text);
      return { kind: "note", id: n.id, title: n.title || lines[0] || "New note", detail: lines.find((l) => l.toLowerCase().includes(q)) || lines[0] || study(n.subject), text: `${n.title}\n${study(n.subject)}\n${n.text}` };
    }),
    ...D.library.all().filter((n) => n.file).map((n) => ({ kind: "material", id: n.id, subject: n.subject, title: n.title, detail: `${study(n.subject)} · added ${shortDate(n.created || D.today())}`, text: `${n.title} ${study(n.subject)}` })),
    ...D.cards.all().map((c) => ({ kind: "card", id: c.id, subject: c.subject, title: c.question, detail: `${study(c.subject)} · answer: ${c.answer}`, text: `${c.question} ${c.answer} ${study(c.subject)}` })),
    ...D.tests.all().map((t) => ({ kind: "event", id: t.id, day: t.date, title: t.title, detail: `${eventType(t).label} · ${shortDate(t.date)} at ${t.time || "08:00"}`, text: `${t.title} ${eventType(t).label}` })),
    ...D.log.all().slice().reverse().map((e) => ({ kind: "journal", id: e.id, title: e.task || "Focus session", detail: e.explain || e.nextStep || `${study(e.subject)} · ${minutesOf(e)} focused minutes`, text: `${e.task} ${e.explain || ""} ${e.nextStep || ""} ${study(e.subject)}` })),
  ];
}

export function openSearch() {
  let query = "";
  let found = [];
  const page = openPage({
    title: "Search", back: "Home", className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap px-page">
        ${pageHead("SEARCH SESSION", "Find anything you studied", "Search notes, tasks, files, memory cards, calendar events and completed focus sessions — all on device.", ICON.searchSpark)}
        <label class="sx-field">${ICON.search}<input id="sx-q" type="search" placeholder="Try a topic, file or exam…" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Search">
          <button type="button" data-sx-clear aria-label="Clear search" hidden>${ICON.clear}</button></label>
        <div id="sx-out" class="px-list"></div></div>`;
      draw(body);
    },
  });
  function draw(body = page.body) {
    const out = body.querySelector("#sx-out");
    const q = query.trim();
    if (!q) {
      const metric = (n, label, icon, color) => `<div class="sx-metric" style="--c:${color}">${icon}<span><b>${n}</b><small>${label}</small></span></div>`;
      out.innerHTML = `<article class="acard px-card"><h3 class="px-h3">Everything in SESSION</h3>
        <div class="sx-grid">${metric(D.tasks.all().length, "Tasks", ICON.task, "#ccd1fa")}${metric(D.library.all().length, "Notes &amp; files", ICON.doc, "#0a84ff")}
          ${metric(D.cards.all().length, "Cards", ICON.cards, "#b59ce3")}${metric(D.tests.all().length + D.log.all().length, "Events &amp; sessions", ICON.calClock, "#30d158")}</div>
        <p class="sx-try">Try searching</p>
        <div class="sx-chips">${["exam", "overdue", ...D.allSubjects().slice(0, 3).map((s) => s.name)].map((t) => `<button type="button" data-sx-try="${esc(t)}">${esc(t)}</button>`).join("")}</div></article>`;
      return;
    }
    const low = q.toLowerCase();
    found = searchItems(low).filter((i) => i.text.toLowerCase().includes(low)).slice(0, 80);
    out.innerHTML = found.length
      ? `<div class="sx-count"><b>${plural(found.length, "result")}</b><small>LOCAL &amp; PRIVATE</small></div>
        ${found.map((i, n) => `<button class="sx-row" type="button" data-sx="${n}" style="--c:${KINDS[i.kind][2]}"><span class="sx-ico">${KINDS[i.kind][1]}</span>
          <span class="sx-text"><b>${esc(i.title)}</b><small>${esc(i.detail)}</small></span>
          <span class="sx-kind"><em>${KINDS[i.kind][0].toUpperCase()}</em>${ICON.chev}</span></button>`).join("")}`
      : `<article class="acard px-empty">${ICON.search}<b>No result for “${esc(q)}”</b><p>Try a shorter topic, subject name, task, or filename.</p></article>`;
  }
  const input = () => page.body.querySelector("#sx-q");
  const set = (text) => { query = text; page.body.querySelector("[data-sx-clear]").hidden = !text; draw(); };
  page.body.addEventListener("input", (e) => { if (e.target.id === "sx-q") set(e.target.value); });
  page.body.addEventListener("keydown", (e) => { if (e.target.id === "sx-q" && e.key === "Enter") e.target.blur(); });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.sxClear !== undefined) { input().value = ""; set(""); input().focus(); return; }
    if (b.dataset.sxTry) { input().value = b.dataset.sxTry; set(b.dataset.sxTry); return; }
    if (b.dataset.sx === undefined) return;
    const item = found[Number(b.dataset.sx)];
    if (item.kind === "task") hooks.focus(D.tasks.all().find((t) => t.id === item.id));
    if (item.kind === "note") openNoteEditor(item.id);
    if (item.kind === "material") hooks.materials(item.subject || D.allSubjects()[0].name, item.title);
    if (item.kind === "card") openCards(item.subject || D.allSubjects()[0].name, item.id);
    if (item.kind === "event") hooks.day(item.day);
    if (item.kind === "journal") openJournal();
  });
  page.page.addEventListener("page-refresh", () => draw());
  input().focus({ preventScroll: true });
  return page;
}

// ======================================================================
// Study Journal (StudyJournalView)
// ======================================================================
export function openJournal() {
  let query = "";
  const entry = (e) => {
    const before = e.stressBefore || 3, after = e.stressAfter || before;
    const mode = e.mode || (e.kind === "two-minutes" ? "First Two Minutes" : "Deep focus");
    return `<article class="acard px-card jr-entry"><div class="jr-top"><span class="jr-seal">${ICON.seal}</span>
        <span class="jr-text"><b>${esc(e.task || "Focus session")}</b><small>${[e.subject && esc(e.subject), `${minutesOf(e)} min`].filter(Boolean).join(" ")} · ${stamp(logDate(e))}</small></span>
        <button class="jr-more" type="button" data-jr="${e.id}" aria-label="Options for ${esc(e.task || "this session")}">${ICON.dots}</button></div>
      ${e.explain ? `<div class="jr-clear"><small>WHAT BECAME CLEARER</small><p>${esc(e.explain).replace(/\n/g, "<br>")}</p></div>` : ""}
      ${e.nextStep ? `<p class="jr-next">${ICON.arrow}<span>${esc(e.nextStep)}</span></p>` : ""}
      <p class="jr-foot"><span>${ICON.heart}${before} → ${after}</span><span>${ICON.tray}${e.parked || 0}</span><span>${mode}</span></p></article>`;
  };
  const page = openPage({
    title: "Study Journal", back: "Progress", className: "rounded jr-page",
    render(body) {
      body.innerHTML = `<div class="ap-wrap px-page"><label class="ios-search">${ICON.search}<input type="search" id="jr-q" placeholder="Search sessions and insights" autocomplete="off" enterkeyhint="search"></label>
        ${pageHead("YOUR LEARNING TRAIL", "Proof that you are moving", "Every entry connects focused time with an insight and a useful next step.")}
        <div class="px-list" id="jr-out"></div></div>`;
      draw(body);
    },
  });
  function draw(body = page.body) {
    const q = query.trim().toLowerCase();
    const logs = D.log.all().filter((e) => !q || [e.task, e.explain, e.nextStep].some((t) => String(t || "").toLowerCase().includes(q))).sort((a, b) => logDate(b) - logDate(a));
    body.querySelector("#jr-out").innerHTML = logs.length ? logs.map(entry).join("")
      : `<article class="acard px-empty lav">${ICON.journal}<b>${q ? "No matching entries" : "Your journal starts after Focus"}</b><p>${q ? "Try a different task or idea." : "Complete a timer and use Lock It In to save what became clearer."}</p></article>`;
  }
  page.body.addEventListener("input", (e) => { if (e.target.id === "jr-q") { query = e.target.value; draw(); } });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-jr]");
    if (b) popMenu(b, [{ label: "Delete entry", icon: ICON.trash, danger: true, on: () => { D.log.remove(b.dataset.jr); draw(); hooks.refresh(); } }], { width: 220 });
  });
  return page;
}

// ======================================================================
// Memory Cards (FlashcardsView and FlashcardComposer)
// ======================================================================
const QUALITY = [
  ["again", "Again", "Now", "#ff453a", () => 0],
  ["hard", "Hard", "1 day", "#ff9f0a", (d) => Math.max(1, d || 1)],
  ["good", "Good", "2× interval", "#0a84ff", (d) => Math.max(1, d ? d * 2 : 1)],
  ["easy", "Easy", "3× interval", "#30d158", (d) => Math.max(3, d ? d * 3 : 3)],
];
export function openCards(subject, cardId = null) {
  const { color } = subjectStyle(subject);
  const all = () => D.cards.all().filter((c) => same(c.subject, subject)).sort((a, b) => a.due.localeCompare(b.due));
  let at = Math.max(0, all().findIndex((c) => c.id === cardId));
  let answer = false;
  const page = openPage({
    title: "Memory Cards", back: subject, className: "rounded",
    render(body) {
      const cards = all();
      at = Math.min(at, Math.max(0, cards.length - 1));
      const card = cards[at];
      const text = card && (answer ? card.answer : card.question.replace("_____", "________"));
      body.innerHTML = `<div class="ap-wrap px-page fc-page" style="--c:${color}">
        <header class="px-bighead"><div><h2 tabindex="-1">Memory Cards</h2><p>${esc(subject)}</p></div>
          <button class="px-round" type="button" data-fc="add" aria-label="Add a memory card">${ICON.plus}</button></header>
        ${card ? `<article class="acard px-card fc-card"><p class="px-caps center" style="color:#ccd1fa">${answer ? "ANSWER" : "QUESTION"}</p>
            <div class="fc-face" aria-live="polite">${esc(text)}</div>
            ${answer ? `<div class="fc-ask"><p>How well did you remember it?</p><div class="fc-quality">${QUALITY.map(([k, title, gap, c]) => `<button type="button" data-q="${k}" style="--c:${c}"><b>${title}</b><small>${gap}</small></button>`).join("")}</div></div>`
              : `<button class="px-btn pill" type="button" data-fc="show">${ICON.eye}<span>Show answer</span></button>`}</article>
          <p class="fc-at">Card ${at + 1} of ${cards.length}</p>`
          : `<article class="acard px-empty mist">${ICON.cards}<b>Build your first memory card</b><p>Turn your notes into quick questions and practise active recall.</p></article>`}
        <button class="px-link" type="button" data-fc="add">${ICON.plusCircle}<span>Add a memory card</span></button></div>`;
    },
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.fc === "add") openCardComposer(subject, () => { at = all().length - 1; answer = false; page.rerender(); });
    if (b.dataset.fc === "show") { answer = true; haptic(); page.rerender(); }
    if (b.dataset.q) {
      const card = all()[at];
      const days = QUALITY.find(([k]) => k === b.dataset.q)[4](card.interval || 0);
      D.cards.update(card.id, { interval: days, due: D.dayString(days), lastReviewed: D.today(), reviewCount: (card.reviewCount || 0) + 1, isNew: undefined });
      answer = false;
      haptic();
      page.rerender();
      hooks.refresh();
    }
  });
  return page;
}

// ======================================================================
// Session complete (FocusDebriefView): "Lock it in" after every focus
// ======================================================================
export function openDebrief({ task, subject = "", minutes, stressBefore = 3, linked = false, fullTime = false, onFinish }) {
  const title = task || "today’s focus";
  const st = { subject: subject || "", learning: "", question: `What is the key idea from ${title}?`, next: "", after: stressBefore, card: Boolean(subject), done: linked && fullTime };
  const canSave = () => !st.card || (st.subject && st.learning.trim() && st.question.trim());
  let finishing = false;
  const page = openPage({
    title: "Session complete", back: null, sheet: true, stays: true, className: "rounded db-page",
    render(body) {
      body.innerHTML = `<div class="ap-wrap px-page">
        ${pageHead("LOCK IT IN", "Turn focus into memory", `You completed ${plural(minutes, "focused minute")} on “${esc(title)}”. A 30-second debrief makes the session useful tomorrow too.`, ICON.brain)}
        <article class="acard px-card"><h3 class="px-h">${ICON.bulb}<span>What can you explain now?</span></h3>
          <textarea class="px-input tall" data-k="learning" rows="3" placeholder="Write the idea in your own words…" aria-label="What can you explain now?">${esc(st.learning)}</textarea></article>
        <article class="acard px-card">${toggleRow("card", "Add to Memory Cards", "SESSION will schedule it for active recall.", st.card)}
          <div class="px-more" data-more="card" ${st.card ? "" : "hidden"}><label class="px-pick">${subjectSelect('data-k="subject" aria-label="Subject"', st.subject, "Choose a subject")}${svg('<path d="m8 9.5 4-4 4 4M8 14.5l4 4 4-4"/>')}</label>
            <textarea class="px-input" data-k="question" rows="2" placeholder="Recall question" aria-label="Recall question">${esc(st.question)}</textarea>
            <p class="px-hint" data-hint ${st.subject ? "hidden" : ""}>${ICON.info}<span>Choose a subject so the card has a home.</span></p></div></article>
        <article class="acard px-card"><h3 class="px-h">${ICON.ecg}<span>How do you feel now?</span></h3>
          <p class="db-stress"><span>Before: ${stressBefore}/5</span><b data-after></b></p>
          <div class="px-seg" role="radiogroup" aria-label="Stress after">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" data-after-n="${n}">${n}</button>`).join("")}</div>
          <hr>${linked ? `${toggleRow("done", "I finished the linked task", fullTime ? "The full focus timer finished." : "Leave this off if the task still needs work.", st.done, "green small")}<hr>` : ""}
          <p class="px-sub">Smallest useful step for tomorrow</p>
          <textarea class="px-input" data-k="next" rows="2" placeholder="Optional — SESSION will add it to tomorrow’s plan" aria-label="Smallest useful step for tomorrow">${esc(st.next)}</textarea></article>
        <button class="px-btn pill" type="button" data-db="save">${ICON.seal}<span>Save &amp; finish</span></button>
        <button class="px-plain" type="button" data-db="skip">Finish without notes</button></div>`;
      sync(body);
    },
  });
  function sync(body = page.body) {
    body.querySelector('[data-more="card"]').hidden = !st.card;
    body.querySelector("[data-hint]").hidden = Boolean(st.subject);
    body.querySelector('[data-db="save"]').disabled = !canSave();
    const after = body.querySelector("[data-after]");
    after.textContent = `After: ${st.after}/5`;
    after.classList.toggle("lower", st.after < stressBefore);
    body.querySelectorAll("[data-after-n]").forEach((b) => b.setAttribute("aria-checked", String(Number(b.dataset.afterN) === st.after)));
  }
  const field = (e) => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; sync(); } };
  page.body.addEventListener("input", field);
  page.body.addEventListener("change", (e) => {
    field(e);
    if (e.target.dataset.tog) { st[e.target.dataset.tog] = e.target.checked; haptic(); sync(); }
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || finishing) return;
    if (b.dataset.afterN) { st.after = Number(b.dataset.afterN); haptic(6); sync(); return; }
    if (!b.dataset.db) return;
    finishing = true;
    const notes = b.dataset.db === "save";
    const lines = onFinish({
      subject: st.subject, stressAfter: st.after, done: linked && st.done,
      learning: notes ? st.learning.trim() : "", next: notes ? st.next.trim() : "",
      question: notes && st.card ? st.question.trim() : "",
    });
    haptic(20);
    page.close();
    glassAlert({ title: "Saved & ready", message: lines.join("\n"), buttons: [{ label: "Done" }] });
  });
  return page;
}

// ======================================================================
// Set up one session (SimpleFocusSetupView) and its 30-second breath
// ======================================================================
const CHALLENGES = [
  ["procrastination", "I keep putting it off", ICON.later],
  ["motivation", "I have no motivation", ICON.boltHeart],
  ["examStress", "I feel exam stress", ICON.heartCircle],
];
export function openFocusSetup() {
  const st = { challenge: "procrastination", minutes: 10, task: "" };
  const page = openPage({
    title: "", back: "Progress", className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap px-page">
        ${pageHead("SET UP ONE SESSION", "Keep it small and specific", "Choose what is getting in the way, one task, and a realistic amount of time.")}
        <div class="fs-list">${CHALLENGES.map(([k, label, icon]) => `<button class="fs-row ${st.challenge === k ? "on" : ""}" type="button" role="radio" aria-checked="${st.challenge === k}" data-ch="${k}">${icon}<b>${label}</b><span>${st.challenge === k ? ICON.checkCircle : ICON.circle}</span></button>`).join("")}</div>
        <div class="fs-block"><h3 class="px-h">One task</h3><textarea class="px-input" id="fs-task" rows="1" placeholder="Example: Solve the first three problems" aria-label="One task">${esc(st.task)}</textarea></div>
        <div class="fs-block"><h3 class="px-h">Time</h3><div class="fs-times">${[5, 10, 25, 45].map((m) => `<button type="button" class="${st.minutes === m ? "on" : ""}" data-min="${m}">${m}m</button>`).join("")}</div></div>
        ${st.challenge === "examStress" ? `<button class="fs-breath" type="button" data-fs="breath">${ICON.wind}<span>Take a 30-second breath first</span></button>` : ""}
        <button class="px-btn" type="button" data-fs="start">${ICON.play}<span>Start focus</span></button></div>`;
    },
  });
  page.body.addEventListener("input", (e) => { if (e.target.id === "fs-task") st.task = e.target.value; });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.ch) { st.challenge = b.dataset.ch; if (st.challenge === "examStress") st.minutes = 5; haptic(); page.rerender(); }
    if (b.dataset.min) { st.minutes = Number(b.dataset.min); haptic(); page.rerender(); }
    if (b.dataset.fs === "breath") openBreath();
    if (b.dataset.fs === "start") hooks.startFocus({ task: st.task.trim(), challenge: st.challenge, minutes: st.minutes, stressBefore: st.challenge === "examStress" ? 4 : 3 });
  });
  return page;
}

// BreathingExerciseView: twice in for four seconds, hold for two, out for four
function openBreath() {
  const STEPS = [["Breathe in", "Expand with the circle — 4 seconds", 4, true], ["Hold", "You are safe — 2 seconds", 2, true], ["Breathe out", "Release your shoulders — 4 seconds", 4, false]];
  let timer = null;
  const page = openPage({
    cover: true, className: "rounded br-page",
    render(body) {
      body.innerHTML = `<div class="br-wrap"><div class="br-top"><button class="br-close" type="button" data-br="close" aria-label="Close">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button><span>RESET BREATH</span></div>
        <div class="br-space"><div class="br-orb" data-orb aria-hidden="true"><i></i><em></em><b>${ICON.wind}</b></div></div>
        <div class="br-say" aria-live="polite"><h2 data-word>Tap Begin</h2><p data-detail>A 30-second reset for your body and mind.</p></div>
        <button class="px-btn pill" type="button" data-br="begin">Begin the 30-second reset</button></div>`;
    },
  });
  const say = (word, detail, open) => {
    page.body.querySelector("[data-word]").textContent = word;
    page.body.querySelector("[data-detail]").textContent = detail;
    page.body.querySelector("[data-orb]").classList.toggle("in", open);
  };
  const step = (i) => {
    if (i >= STEPS.length * 2) { say("You’re ready", "Choose one small task. Starting is enough.", false); haptic(20); return; }
    const [word, detail, seconds, open] = STEPS[i % STEPS.length];
    say(word, detail, open);
    timer = setTimeout(() => step(i + 1), seconds * 1000);
  };
  page.onClose = () => clearTimeout(timer);
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-br]");
    if (b?.dataset.br === "close") page.close();
    if (b?.dataset.br !== "begin") return;
    b.outerHTML = '<p class="br-follow">Follow the circle. There is nothing else to solve right now.</p>';
    step(0);
  });
}

// ======================================================================
// Two minutes before class (ClassWarmUpView): try first, then read
// ======================================================================
export function openClassWarmUp({ subject, when, date, room = "" }) {
  const { color } = subjectStyle(subject);
  const note = D.notesFor(subject);
  const lines = linesOf(note?.text);
  const ideas = E.distill(lines, 3).ideas;
  const quiz = ideas.length ? makeQuiz({ id: note.id, title: note.title, subject, text: lines.join("\n") }, new Set(), 2) : null;
  const questions = (quiz?.questions || []).filter((q) => q.isGap).slice(0, 2);
  const st = { typed: questions.map(() => ""), right: questions.map(() => null), skipped: false };
  const page = openPage({
    title: "", back: "Close", sheet: true, className: "rounded",
    render(body) {
      const showIdeas = !questions.length || st.skipped || st.right.every((r) => r !== null);
      body.innerHTML = `<div class="ap-wrap px-page cw-page" style="--c:${color}">
        <header class="cw-head"><span class="cw-ico">${subjectSymbol(subject)}</span><div><p>WARM-UP · 2 MIN</p><h2 tabindex="-1">${esc(subject)}</h2><small>${esc(when)}${room ? ` · ${esc(roomLabel(room))}` : ""}</small></div></header>
        ${!ideas.length ? `<p class="px-lead">These notes are too short to warm up with. Add a longer page for ${esc(subject)} and try again.</p>` : `
        ${questions.length ? `<section class="cw-sec"><h3>1 · What do you remember?</h3><p>Try first, then read. Trying to remember makes the reading stick.</p>
          ${questions.map((q, i) => `<div class="cw-box"><b>${esc(q.prompt)}</b><form data-cw-form="${i}"><input data-cw="${i}" value="${esc(st.typed[i])}" placeholder="Missing word" aria-label="Missing word" autocapitalize="none" autocomplete="off" autocorrect="off" enterkeyhint="done" ${st.right[i] !== null ? "disabled" : ""}>
            <button type="submit" ${st.right[i] !== null || !st.typed[i].trim() ? "disabled" : ""}>Check</button></form>
            ${st.right[i] === null ? "" : `<p class="cw-result ${st.right[i] ? "yes" : "no"}">${st.right[i] ? ICON.checkCircle : ICON.back}<span>${st.right[i] ? "Right —" : "It’s"} ${esc(q.answer)}</span></p>`}</div>`).join("")}</section>` : ""}
        ${showIdeas ? `<section class="cw-sec"><h3>${questions.length ? 2 : 1} · The three ideas from your notes</h3>
          ${ideas.map((idea, i) => `<div class="cw-box cw-idea"><i style="background:${highlight(i)}" aria-hidden="true">${i + 1}</i><span>${esc(idea.sentence)}</span></div>`).join("")}
          <small>From <em>${esc(note.title)}</em></small></section>
          <button class="px-btn" type="button" data-cw-go>${ICON.check}<span>Ready for class</span></button>`
          : `<button class="px-plain" type="button" data-cw-skip>I don’t remember — show me</button>`}`}</div>`;
    },
  });
  page.body.addEventListener("input", (e) => {
    const i = e.target.dataset.cw;
    if (i === undefined) return;
    st.typed[i] = e.target.value;
    e.target.form.querySelector("button").disabled = !e.target.value.trim();
  });
  page.body.addEventListener("submit", (e) => {
    e.preventDefault();
    const i = Number(e.target.dataset.cwForm);
    if (st.right[i] !== null || !st.typed[i].trim()) return;
    st.right[i] = E.isCorrect(st.typed[i].trim(), questions[i].answer);
    haptic(st.right[i] ? 20 : 8);
    page.rerender();
  });
  page.body.addEventListener("click", (e) => {
    if (e.target.closest("[data-cw-skip]")) { st.skipped = true; page.rerender(); }
    if (e.target.closest("[data-cw-go]")) { D.markWarmedUp(subject, date); haptic(20); page.close(); hooks.refresh(); }
  });
  return page;
}

// ======================================================================
// Notes for the Coach from a page or a photo: Scan Text reads it here
// ======================================================================
export function openAddNotes(onSaved) {
  const st = { title: "", subject: "", text: "" };
  const page = openPage({
    title: "Add Notes", back: "Cancel", sheet: true, large: true, a11y: false,
    action: {
      label: "Save",
      run(api) {
        const lines = linesOf(st.text.slice(0, 40000));
        if (!lines.length) return;
        const topic = E.topic(lines);
        const title = st.title.trim() || (topic !== "your notes" ? topic : "My notes");
        const note = D.addToLibrary(title, lines, st.subject || D.guessSubject(st.text) || "");
        haptic(15);
        api.close();
        onSaved?.(note);
      },
    },
    render(body) {
      body.innerHTML = `<form class="ap-wrap form" onsubmit="return false"><p class="fg-h">Notes</p>
        <div class="fg"><textarea class="fg-input" data-k="text" rows="9" placeholder="One idea per line works best" aria-label="Your notes"></textarea>
          <p class="fg-note">Tap the box, then Scan Text to read a page with your camera. Pasting works too.</p></div>
        <p class="fg-h">Details</p>
        <div class="fg"><input class="fg-input" data-k="title" placeholder="Title (optional)" aria-label="Title" autocomplete="off">
          <label class="fg-row"><span>Subject</span>${subjectSelect('data-k="subject"', "", "Choose for me")}</label></div></form>`;
    },
  });
  page.setActionEnabled(false);
  const on = (e) => { if (e.target.dataset.k) { st[e.target.dataset.k] = e.target.value; page.setActionEnabled(Boolean(st.text.trim())); } };
  page.body.addEventListener("input", on);
  page.body.addEventListener("change", on);
  return page;
}

// ======================================================================
// My Timetable (TimetableView and TimetableEntryComposer)
// ======================================================================
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
export const isMono = () => D.store.get("session.timetableMono", false);

function lessonNumbers(tt) {
  const m = new Map();
  for (let d = 1; d <= 5; d++) tt.filter((c) => c.day === d).sort((a, b) => a.start - b.start).forEach((c, i) => m.set(c.id, i + 1));
  return m;
}
export function openTimetable({ back = "Settings", numbers = lessonNumbers } = {}) {
  let day = D.isoWeekday(D.today());
  if (day > 5) day = 1;
  const page = openPage({
    title: "My Timetable", back, className: "rounded",
    render(body) {
      const tt = D.timetable.all();
      const rows = tt.filter((c) => c.day === day).sort((a, b) => a.start - b.start);
      const lesson = numbers(tt);
      const tests = D.tests.all().filter((t) => eventType(t).test && !isDone(t) && t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date));
      const row = (c) => {
        const accent = isMono() ? "#b59ce3" : subjectStyle(c.subject).color;
        const next = tests.find((t) => same(t.subject, c.subject));
        return `<div class="mt-row" style="--c:${accent}">${lesson.get(c.id) !== undefined ? `<span class="mt-no">${lesson.get(c.id)}.</span>` : ""}<i class="mt-bar"></i><span class="mt-ico">${subjectSymbol(c.subject)}</span>
          <span class="mt-text"><b><span>${esc(c.subject)}</span>${next ? `<button type="button" data-mt-test="${next.id}" aria-label="Upcoming ${eventType(next).label}: ${esc(next.title)}">${ICON.alert}</button>` : ""}</b>
            <small>${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)}${c.room ? ` · ${esc(roomLabel(c.room))}` : ""}</small>${next ? `<em>Next: ${esc(next.title)} · ${shortDate(next.date)}</em>` : ""}</span>
          <button class="mt-more" type="button" data-mt-more="${c.id}" aria-label="Options for ${esc(c.subject)}">${ICON.dots}</button></div>`;
      };
      body.innerHTML = `<div class="ap-wrap px-page">
        <div class="mt-head">${pageHead("YOUR SCHOOL WEEK", "Know where you need to be", "Classes, rooms and upcoming assessments in one calm, reusable schedule.")}
          <button class="px-tile" type="button" data-mt="import" aria-label="Import a timetable">${ICON.scan}</button>
          <button class="px-tile grad" type="button" data-mt="add" aria-label="Add class">${ICON.plus}</button></div>
        <div class="mt-days" role="tablist">${DAYS.map((n, i) => `<button type="button" role="tab" aria-selected="${day === i + 1}" aria-label="${n}" class="${day === i + 1 ? "on" : ""}" data-mt-day="${i + 1}"><b>${n.slice(0, 3).toUpperCase()}</b><small>${tt.filter((c) => c.day === i + 1).length}</small></button>`).join("")}</div>
        ${rows.length ? `<div class="mt-rows">${rows.map(row).join("")}</div>`
          : `<article class="acard px-empty lav">${ICON.calPlus}<b>No classes on ${DAYS[day - 1]}</b><p>Add a class once and SESSION will keep its time, subject colour and room ready each week.</p>
            <button class="px-btn" type="button" data-mt="add">${ICON.plusCircle}<span>Add first class</span></button>
            ${tt.length ? "" : `<button class="px-btn soft" type="button" data-mt="import">${ICON.scan}<span>Scan or import your timetable</span></button>`}</article>`}
        <article class="acard px-card"><h3 class="px-h">${ICON.sliders}<span>Timetable settings</span></h3>
          ${toggleRow("mono", "Use a monochrome schedule", "", isMono(), "plain")}
          <p class="px-note">Monochrome keeps the same icons and labels while reducing subject colour.</p><hr>
          <button class="px-danger" type="button" data-mt="reset">${ICON.undo}<span>Reset for a new school year</span></button></article></div>`;
    },
  });
  const changed = () => { page.rerender(); hooks.refresh(); };
  const compose = (item = null) => openClassForm(item, day, (saved) => { day = saved.day; haptic(15); changed(); });
  page.body.addEventListener("change", (e) => { if (e.target.dataset.tog === "mono") { D.store.set("session.timetableMono", e.target.checked); haptic(); changed(); } });
  page.body.addEventListener("click", async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.mtDay) { day = Number(d.mtDay); page.rerender(); }
    if (d.mtTest) openAssessment(d.mtTest, { onChange: changed });
    if (d.mtMore) popMenu(b, [
      { label: "Edit class", icon: ICON.pencil, on: () => compose(D.timetable.all().find((c) => c.id === d.mtMore)) },
      { label: "Delete class", icon: ICON.trash, danger: true, on: () => { D.timetable.remove(d.mtMore); haptic(); changed(); } },
    ], { width: 220 });
    if (d.mt === "add") compose();
    // reading a photo needs the iPhone's Vision; the browser can fill in the sample
    if (d.mt === "import") popMenu(b, [{ label: "Try a sample timetable", icon: ICON.table, on: async () => {
      if (D.timetable.all().length && !(await askFirst("Replace your timetable?", "The sample week takes the place of the classes you have now.", "Replace"))) return;
      D.timetable.save(D.sampleTimetable());
      haptic(15);
      changed();
    } }], { width: 268 });
    if (d.mt === "reset" && await askFirst("Reset your timetable?", "This removes class blocks only. Your tasks, assessments and study materials stay safe.", "Reset timetable")) { D.timetable.save([]); haptic(); changed(); }
  });
  page.page.addEventListener("page-refresh", () => page.rerender());
  return page;
}

function openClassForm(item, day, onSaved) {
  const st = { day: item?.day || day, subject: item?.subject || D.allSubjects()[0].name, room: item?.room || "", start: D.minutesToClock(item?.start ?? 480), end: D.minutesToClock(item?.end ?? 525) };
  const page = openPage({
    title: item ? "Edit Class" : "Add Class", back: "Cancel", sheet: true, large: true, a11y: false,
    action: {
      label: "Save",
      run(api) {
        const start = D.clockToMinutes(st.start);
        const entry = { id: item?.id || D.uid(), day: Number(st.day), subject: st.subject, room: st.room.trim(), start, end: Math.max(D.clockToMinutes(st.end), start + 5) };
        if (item) D.timetable.update(item.id, entry); else D.timetable.add(entry);
        api.close();
        onSaved(entry);
      },
    },
    render(body) {
      body.innerHTML = `<form class="ap-wrap form" onsubmit="return false"><p class="fg-h">Class</p>
        <div class="fg"><label class="fg-row"><span>Day</span><select data-k="day">${DAYS.map((n, i) => `<option value="${i + 1}" ${Number(st.day) === i + 1 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="fg-row"><span>Subject</span>${subjectSelect('data-k="subject"', st.subject)}</label>
          <input class="fg-input" data-k="room" placeholder="Room (optional)" value="${esc(st.room)}" aria-label="Room" autocomplete="off"></div>
        <p class="fg-h">Bell time</p>
        <div class="fg"><label class="fg-row"><span>Starts</span><input type="time" data-k="start" value="${st.start}"></label><label class="fg-row"><span>Ends</span><input type="time" data-k="end" value="${st.end}"></label></div>
        <div class="fg alone"><p class="fg-note" data-note></p></div></form>`;
      note(body);
    },
  });
  function note(body) { body.querySelector("[data-note]").textContent = `This class repeats every ${DAYS[Number(st.day) - 1]}. Add each period once; you can reset the timetable at the start of a new school year.`; }
  const on = (e) => { if (e.target.dataset.k) { st[e.target.dataset.k] = e.target.value; note(page.body); } };
  page.body.addEventListener("input", on);
  page.body.addEventListener("change", on);
  return page;
}

// ======================================================================
// Add to Schedule (the calendar's event composer)
// ======================================================================
export function openEventForm({ day = D.today(), onSaved } = {}) {
  const st = { title: "", type: "exam", subject: "", room: "", details: "", date: day, time: "08:00" };
  const page = openPage({
    title: "Add to Schedule", back: "Cancel", sheet: true, large: true, a11y: false,
    action: {
      label: "Save",
      run(api) {
        if (!st.title.trim()) return;
        D.tests.add({ id: D.uid(), title: st.title.trim(), type: st.type, subject: st.subject, room: st.room.trim(), details: st.details.trim(), date: st.date || day, time: st.time || "08:00" });
        haptic(15);
        api.close();
        onSaved?.(st.date || day);
      },
    },
    render(body) {
      const test = EVENT_TYPES[st.type].test;
      body.innerHTML = `<form class="ap-wrap form" onsubmit="return false"><p class="fg-h">What is happening?</p>
        <div class="fg"><input class="fg-input" data-k="title" placeholder="Example: Math exam" value="${esc(st.title)}" aria-label="Title" autocomplete="off">
          <label class="fg-row"><span>Type</span><select data-k="type">${Object.entries(EVENT_TYPES).map(([k, v]) => `<option value="${k}" ${k === st.type ? "selected" : ""}>${v.label}</option>`).join("")}</select></label>
          <label class="fg-row"><span>Subject</span>${subjectSelect('data-k="subject"', st.subject, "No subject")}</label></div>
        <p class="fg-h">Details</p>
        <div class="fg"><input class="fg-input" data-k="room" placeholder="Room (optional)" value="${esc(st.room)}" aria-label="Room" autocomplete="off">
          <textarea class="fg-input" data-k="details" rows="2" placeholder="${test ? "Topic, format, or what to prepare" : "Optional details"}" aria-label="Details">${esc(st.details)}</textarea></div>
        <p class="fg-h">When?</p>
        <div class="fg"><label class="fg-row"><span>${test ? "Expected finish time" : "Date and time"}</span><span class="fg-dt"><input type="date" data-k="date" value="${st.date}" aria-label="Date"><input type="time" data-k="time" value="${st.time}" aria-label="Time"></span></label>
          ${test ? '<p class="fg-note">SESSION will ask how it went as soon as this time passes.</p>' : ""}</div></form>`;
    },
  });
  page.setActionEnabled(false);
  page.body.addEventListener("input", (e) => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; page.setActionEnabled(Boolean(st.title.trim())); } });
  page.body.addEventListener("change", (e) => { const k = e.target.dataset.k; if (k) { st[k] = e.target.value; if (k === "type") page.rerender(); } });
  setTimeout(() => page.body.querySelector('[data-k="title"]')?.focus({ preventScroll: true }), 350);
  return page;
}
