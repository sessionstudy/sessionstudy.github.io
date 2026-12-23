// The rest of Session: Home, Focus, Schedule, Coach and Progress, like the app's tab bar.

import * as E from "./engine.js";
import * as D from "./data.js";
import { canInstall, openGate, pasteWork } from "./install.js";
import { onPagesClosed, openPage, closeAllPages, pagesOpen, haptic, listener, canListen } from "./ui.js";
import { a11yButton } from "./a11y.js";
import { openAssessment, pendingCheckIn } from "./assess.js";
import { openReview } from "./review.js";
import { openLanguages, openDailyWords, startLanguage, homeLanguage, onWriteWordList } from "./words.js";
import { openBuddy, guessTermLanguage } from "./buddy.js";
import { openNotesPage, openNoteEditor, nextTwoMinutes, openReadToMe } from "./notes.js";
import { openTeachBack, openExamRescue } from "./lab.js";
import { subjectStyle, subjectSymbol } from "./look.js";
import { openPlanner, openWeekPlan, planWeekRow, setPlannerHooks } from "./planner.js";
import { subjectsCardHtml, handleSubjectTap, openSubjectWorkspace, savePracticeExam } from "./subjects.js";
import { openWeekRecap, weekRecap, recapLine, miniBars, pendingWeekStory, markWeekStorySeen } from "./recap.js";
import { autopilotCardHtml, handleAutopilotTap } from "./autopilot.js";
import { esc, speech, toggleRead, startExperience, openNotes, useSample, openCardsSheet, startIntro, standalone } from "./app.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const plural = (n, word, many) => `${n} ${n === 1 ? word : many || `${word}s`}`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;
const linesOf = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const MOODS = ["😣", "😕", "😐", "🙂", "😄"];
// "12" → "Room 12", but "Lab 2" and "Gym" stay as they are
const room = (r) => (/^\d/.test(r) ? `Room ${r}` : r);

let current = "home";

// ---------- switching tabs ----------
export function showTabs(tab = current) {
  document.body.dataset.mode = "tabs";
  $("#experience").hidden = true;
  $("#tabs").hidden = false;
  select(tab);
  // straight after the intro: everything Session does, at a glance
  if (D.store.get("session.tourPending", false)) {
    D.store.remove("session.tourPending");
    setTimeout(openTour, 700);
  }
}

function select(tab, { keepChat = false } = {}) {
  // every time the Coach opens, it opens on a new conversation; the last one is kept in History
  if (tab === "coach" && current !== "coach" && !keepChat) freshCoachChat();
  current = tab;
  speech.stop();
  for (const v of $$(".tab-view")) v.hidden = v.dataset.tab !== tab;
  for (const b of $$(".tabbar button")) b.setAttribute("aria-current", b.dataset.tabGo === tab ? "page" : "false");
  render(tab);
  window.scrollTo(0, 0);
}

function render(tab = current) {
  ({ home: renderHome, focus: renderFocus, schedule: renderSchedule, coach: renderCoach, progress: renderProgress })[tab]();
}

export function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.hidden = false;
  t.classList.remove("show");
  void t.offsetWidth;
  t.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 2600);
}

// ---------- sheets ----------
function openSheet(id) { $(id).hidden = false; }
function closeSheets() { $$(".sheet-backdrop").forEach((s) => (s.hidden = true)); }
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-close-sheet]")) closeSheets();
  if (e.target.classList?.contains("sheet-backdrop") && ["item-sheet", "menu-sheet", "paste-sheet"].includes(e.target.id)) closeSheets();
});

function menu(title, actions) {
  $("#menu-title").textContent = title;
  const box = $("#menu-actions");
  box.innerHTML = "";
  for (const a of actions) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `btn ${a.danger ? "danger" : "glass"}`;
    b.textContent = a.label;
    b.addEventListener("click", () => { closeSheets(); a.on(); });
    box.append(b);
  }
  openSheet("#menu-sheet");
}

// ======================================================================
// HOME
// ======================================================================
function taskRow(t) {
  const late = !t.done && t.due < D.today();
  return `<li class="item ${t.done ? "done" : ""}">
    <button class="check" type="button" data-toggle-task="${t.id}" aria-label="${t.done ? "Mark as not done" : "Mark as done"}: ${esc(t.title)}"></button>
    <div class="item-text"><b>${esc(t.title)}</b><small>${esc(t.subject || "No subject")}${t.minutes ? ` · ${t.minutes} min` : ""} · <span class="${late ? "late" : ""}">${late ? "was due " : "due "}${D.relativeDay(t.due)}</span></small></div>
    <button class="more" type="button" data-task-menu="${t.id}" aria-label="More for ${esc(t.title)}">•••</button>
  </li>`;
}

function testRow(t) {
  const days = D.daysBetween(D.today(), t.date);
  return `<li class="item test">
    <span class="test-ico" aria-hidden="true">📝</span>
    <div class="item-text"><b>${esc(t.title)}</b><small>${esc(t.subject || "")}${t.subject ? " · " : ""}${D.niceDate(t.date)}${t.time ? ` · ${t.time}` : ""}${t.room ? ` · ${esc(room(t.room))}` : ""}${t.result ? ` · ${{ good: "😊", okay: "😐", hard: "😣" }[t.result]}` : ""}</small></div>
    <span class="countdown">${days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`}</span>
    <button class="more" type="button" data-test-menu="${t.id}" aria-label="More for ${esc(t.title)}">•••</button>
  </li>`;
}

function ring(value, total, size = 64) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, total ? value / total : 0);
  return `<svg class="mini-ring" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true">
    <circle cx="32" cy="32" r="${r}" class="track"/><circle cx="32" cy="32" r="${r}" class="fill" style="stroke-dasharray:${c};stroke-dashoffset:${c * (1 - p)}"/></svg>`;
}

// SF-Symbol-like icons, drawn with strokes
const I = {
  search: '<svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  tray: '<svg viewBox="0 0 24 24"><path d="M3 13l2.5-7h13L21 13v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Z"/><path d="M3 13h5l1 2h6l1-2h5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path class="f" d="M8.5 5.8v12.4c0 .8.9 1.3 1.6.9l10-6.2c.7-.4.7-1.4 0-1.8l-10-6.2c-.7-.4-1.6.1-1.6.9Z"/></svg>',
  cardsClock: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="15" height="13" rx="2.5"/><path d="M3 9.5h15M7.5 13h.01M10.5 13h.01M13.5 13h.01"/><circle cx="18" cy="17.5" r="3.6" class="f-bg"/><path d="M18 15.8v1.9l1.2.8"/></svg>',
  stack: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="18" height="11" rx="3" class="f"/><path d="M5.5 6h13M8 3h8"/></svg>',
  talk: '<svg viewBox="0 0 24 24"><path class="f" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h9A2.5 2.5 0 0 1 17 6.5v5a2.5 2.5 0 0 1-2.5 2.5H9l-4 3v-3h0A2.5 2.5 0 0 1 3 11.5v-5Z"/><path d="M19 9h.5A1.5 1.5 0 0 1 21 10.5v5a1.5 1.5 0 0 1-1.5 1.5H19v2.5L15.5 17H12"/></svg>',
  timer: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 13 9.5 9.5M12 3v2"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24"><path class="f" d="M11 4l1.6 5.4L18 11l-5.4 1.6L11 18l-1.6-5.4L4 11l5.4-1.6L11 4Z"/><path class="f" d="M18 2.5l.6 1.9 1.9.6-1.9.6-.6 1.9-.6-1.9-1.9-.6 1.9-.6.6-1.9Z"/></svg>',
  notes: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M7.5 10h9M7.5 14h6"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path class="f" d="M3 6.5 8.5 4v14L3 20.5v-14ZM9.8 4l4.4 2.5v14L9.8 18V4ZM15.5 6.5 21 4v14l-5.5 2.5v-14Z"/></svg>',
  checklist: '<svg viewBox="0 0 24 24"><circle cx="5" cy="7" r="2.6"/><path d="M3.9 7l.8.8 1.5-1.6"/><circle cx="5" cy="17" r="2.6"/><path d="M10 7h11M10 17h11"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  plusCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="f"/><path class="cut" d="M12 8v8M8 12h8"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" class="f"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path class="f" d="M13.5 2.5 5 13.5h6l-1 8 8.5-11h-6l1-8Z"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17M8 3v3.5M16 3v3.5M8 13h.01M12 13h.01M16 13h.01M8 16.5h.01M12 16.5h.01"/></svg>',
  calPlus: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="14" height="13" rx="3"/><path d="M3.5 9.5h14M7.5 3v3.5M13.5 3v3.5M19 15v6M16 18h6"/></svg>',
  cap: '<svg viewBox="0 0 24 24"><path class="f" d="M12 4 2 9l10 5 8-4v6h1.5V9L12 4Z"/><path d="M6 11.5v4c0 1.5 2.7 3 6 3s6-1.5 6-3v-4"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2" class="f"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="M3.5 17.5 9 12l4 3.5 7.5-8"/><path d="M15.5 7.5h5v5"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  books: '<svg viewBox="0 0 24 24"><path class="f" d="M3 4h4v16H3zM8.5 6h4v14h-4zM14 5.2l3.6-1 3.9 14.6-3.6 1z"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path class="f" d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path class="f" d="M7 11V5.5a1.5 1.5 0 0 1 3 0V10V4a1.5 1.5 0 0 1 3 0v6V5a1.5 1.5 0 0 1 3 0v6.5-3a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-1a7 7 0 0 1-6-3.4L3.3 14a1.6 1.6 0 0 1 2.6-1.8L7 13.5V11Z"/></svg>',
  access: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="7.3" r="1.4" class="f"/><path d="M7.5 10h9M12 10v4l-2.5 4M12 14l2.5 4"/></svg>',
  question: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m6.5 12.5 3.5 3.5 7.5-8"/></svg>',
  checkCircle: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.3 3 3 6-6.6"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path class="f" d="M9 3.5a3.5 3.5 0 0 0-3.4 4.3A3.6 3.6 0 0 0 4 14.5a3.5 3.5 0 0 0 4 5.3V21h3V4.3A3.5 3.5 0 0 0 9 3.5Zm6 0a3.5 3.5 0 0 1 3.4 4.3 3.6 3.6 0 0 1 1.6 6.7 3.5 3.5 0 0 1-4 5.3V21h-3V4.3a3.5 3.5 0 0 1 2-.8Z"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="f"/><path class="cut" d="M12 7v6M12 16.5h.01"/></svg>',
  langA: '<svg viewBox="0 0 24 24"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V17A2.5 2.5 0 0 1 4 14.5v-9Z"/><path class="cut" d="m8.8 14 3.2-8 3.2 8M10 11.2h4"/></svg>',
  playCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="f"/><path class="cut-f" d="M10 8.2v7.6l6-3.8-6-3.8Z"/></svg>',
  docPlus: '<svg viewBox="0 0 24 24"><path d="M14 3H8a2.5 2.5 0 0 0-2.5 2.5V11M14 3l5 5M14 3v5h5v10.5A2.5 2.5 0 0 1 16.5 21H12"/><circle cx="7" cy="17.5" r="4" class="f"/><path class="cut" d="M7 15.5v4M5 17.5h4"/></svg>',
  spark4: '<svg viewBox="0 0 24 24"><path class="f" d="M12 2c.6 4.7 2.9 7.4 8 8-5.1.6-7.4 3.3-8 8-.6-4.7-2.9-7.4-8-8 5.1-.6 7.4-3.3 8-8Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
};

const SUBJECT_ICONS = {
  Math: '<span class="fx">ƒ(x)</span>',
  Physics: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.6" class="f"/></svg>',
  History: '<svg viewBox="0 0 24 24"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5c-3.5-.5-6.5 0-8.5 1.5Zm0 0v13"/></svg>',
  Biology: '<svg viewBox="0 0 24 24"><path d="M5 19C4 11 9 5 20 4.5 20 14 14 20 5 19Zm0 0c3-4 6-6.5 10-8.5"/></svg>',
  Literature: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12 8h4M12 11.5h4"/></svg>',
  Geography: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="f"/><path class="cut" d="M7 6.5c2 1 2.5 2.5 1.5 4S6 13 7.5 15.5M14 3.5c-1 2 0 3.5 2 4s3 2.5 2.5 4.5M13 20.5c.5-2 2-3 3.5-3"/></svg>',
  Chemistry: '<svg viewBox="0 0 24 24"><path d="M6 3v14a3 3 0 0 0 6 0V3M5 3h8M14 3v14a3 3 0 0 0 6 0V3M13 3h8"/><path class="f" d="M6 11h6v6a3 3 0 0 1-6 0v-6ZM14 13h6v4a3 3 0 0 1-6 0v-4Z"/></svg>',
  "Computer Science": '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  Languages: '<svg viewBox="0 0 24 24"><path class="f" d="M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 3.5V14A2.5 2.5 0 0 1 3 11.5v-6Z"/><path d="M19 8h.5A1.5 1.5 0 0 1 21 9.5v6a1.5 1.5 0 0 1-1.5 1.5H19v2.5L15.5 17H12"/></svg>',
};
const subjectIcon = (name) => (name ? subjectSymbol(name) : `<span class="fx">?</span>`);
const subjectColor = (name) => subjectStyle(name).color;

// the classes still to come: later today first, then the coming school days
function upcomingClasses(days = 7) {
  const all = D.timetable.all();
  const now = D.nowMinutes();
  const out = [];
  for (let offset = 0; offset <= days; offset++) {
    const date = D.dayString(offset);
    const wd = D.isoWeekday(date);
    all.filter((c) => c.day === wd && (offset > 0 || c.end > now)).sort((a, b) => a.start - b.start).forEach((c, i, list) => {
      let when;
      if (offset === 0) {
        const left = c.start - now;
        when = left <= 0 ? "On now" : left < 60 ? `Starts in ${left} minute${left === 1 ? "" : "s"}` : `Today at ${D.minutesToClock(c.start)}`;
      } else when = `${offset === 1 ? "Tomorrow" : D.weekdayLong(date)} at ${D.minutesToClock(c.start)}`;
      out.push({ ...c, date, offset, when, first: i === 0 && offset > 0 });
    });
  }
  return out;
}

// SwiftUI's relative style: "54 min, 12 sec", "2 hr, 54 min", "2 days, 3 hr"
function relative(when) {
  const s = Math.max(0, Math.round((when - Date.now()) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (d) return `${d} day${d === 1 ? "" : "s"}${h ? `, ${h} hr` : ""}`;
  if (h) return `${h} hr${m ? `, ${m} min` : ""}`;
  return `${m} min, ${sec} sec`;
}
setInterval(() => { for (const el of document.querySelectorAll("[data-until]")) el.textContent = relative(Number(el.dataset.until)); }, 1000);

function countdown(date, time = "08:00") {
  const target = new Date(`${date}T${time || "08:00"}:00`);
  const ms = target - new Date();
  if (ms <= 0) return "now";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days === 0) return `${hours} hr`;
  return `${days} day${days === 1 ? "" : "s"}, ${hours} hr`;
}

const TASK_KINDS = { homework: "Homework", test: "Test prep", reading: "Reading", project: "Project", study: "Study task" };
function planTaskRow(t, { play = true } = {}) {
  const kind = TASK_KINDS[t.kind] || "Study task";
  // the app's line under a task: "Study task · Normal · 15 min · 0%"
  const priority = { low: "Low", high: "High" }[t.priority] || "Normal";
  const line = [kind, priority, `${t.minutes || 25} min`, `${t.progress ?? (t.done ? 100 : 0)}%`].join(" · ");
  return `<li class="tp-row ${t.done ? "done" : ""}">
    <button class="tp-check" type="button" data-toggle-task="${t.id}" aria-label="${t.done ? "Mark as not done" : "Mark as done"}: ${esc(t.title)}">${t.done ? I.check : ""}</button>
    <span class="tp-text"><b>${esc(t.title)}</b><small>${esc(line)}</small></span>
    ${play ? `<button class="tp-play" type="button" data-focus-task="${t.id}" aria-label="Start focus for ${esc(t.title)}">${I.play}</button>` : ""}
    <button class="tp-more" type="button" data-task-menu="${t.id}" aria-label="More options for ${esc(t.title)}">•••</button></li>`;
}

function renderHome() {
  const el = $("#view-home");
  const dateCaps = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
  const due = D.dueCards();
  const total = D.cards.all().length;
  const notesCount = D.library.all().length;
  const lang = homeLanguage();
  const goalPct = Math.min(1, D.minutesOn(D.today()) / Math.max(D.settings.goal(), 1));
  const allTasks = D.tasks.all();
  const todayTasks = allTasks.filter((t) => t.due === D.today()).sort((a, b) => (a.done === b.done ? 0 : a.done ? 1 : -1));
  const doneToday = todayTasks.filter((t) => t.done).length;
  const shownTasks = todayTasks.slice(0, 2);
  const overdue = allTasks.filter((t) => !t.done && t.due < D.today());
  const nowMs = Date.now();
  const at = (date, time) => new Date(`${date}T${time || "23:59"}:00`).getTime();
  const radar = [
    ...D.tests.all().filter((t) => t.status !== "completed").map((t) => ({ kind: "test", ...t, when: at(t.date, t.time || "08:00") })),
    ...allTasks.filter((t) => !t.done).map((t) => ({ kind: "task", ...t, when: at(t.due, t.time) })),
  ].filter((r) => r.when >= nowMs).sort((a, b) => a.when - b.when).slice(0, 3);
  const checkIn = pendingCheckIn();

  // the word on the Languages widget: the next new one, else the next one back, else the path's first
  const review0 = lang.plan.reviews[0];
  const word = lang.plan.newWords[0]
    || (review0 ? { term: review0.answer, meaning: review0.question.replace(/ = _____$/, "") } : null)
    || lang.course.units[0]?.words[0] || { term: lang.course.greeting || "", meaning: "" };
  const reviewLine = due.length ? `${due.length} back today` : total ? "All caught up" : "No cards yet";
  const next = nextTwoMinutes();
  const notesLine = notesCount ? plural(notesCount, "note") : "Write one";

  // Laid out like the Home Screen: first the way to start, then widgets,
  // each one a door to a part of SESSION (HomeView in the app)
  el.innerHTML = `
    <header class="home-head hx">
      <div class="hx-row"><p class="date-caps">${dateCaps}</p><p class="flow ${goalPct >= 1 ? "secured" : ""}">${I.spark4}${goalPct >= 1 ? "FLOW SECURED" : "FLOW ONLINE"}</p></div>
      <div class="hx-row mid">
        <div class="hx-id"><h1 class="logo" tabindex="-1">SESSION</h1><p class="tagline">Learn in Flow.</p></div>
        <div class="hh-btns">
          <button class="round-btn dark orb-head" type="button" data-act="intro" aria-label="The First Two Minutes. Plays the two-minute start again"><span class="mini-orb" aria-hidden="true"></span></button>
          ${a11yButton()}
          <button class="round-btn dark" type="button" data-act="search" aria-label="Search everything you studied">${I.search}</button>
          <button class="round-btn dark" type="button" data-act="settings" aria-label="Settings">${I.gear}</button>
        </div>
      </div>
    </header>

    ${canInstall ? `
    <button class="acard get-app" type="button" data-act="get-app">
      <img src="icons/icon-192.png" alt="" width="44" height="44">
      <span><b>Put Session on your Home Screen</b><small>Then it opens like an app and keeps your work safe.</small></span>${I.chev}
    </button>` : ""}

    <button class="acard lum hw hw-tour" type="button" data-act="tour">
      <span class="hw-tico">${I.map}</span><span class="hw-ttext"><b>See everything SESSION can do</b><small>A one-minute tour</small></span>${I.chev}
    </button>

    ${next ? `<button class="acard lum hw hw-next2" type="button" data-act="two-next" aria-label="Your next two minutes, from ${esc(next.noteTitle)}: ${esc(next.step)}. Opens The First Two Minutes with this note">
      <span class="hw-row"><span class="hw-label" style="--hc:var(--lav)">${I.spark4}<span>Your next two minutes</span></span><span class="hw-pill">${I.timer}<span>2 min</span></span></span>
      <span class="n2-mid"><span class="orb" aria-hidden="true"></span><span class="n2-text"><b>${esc(next.step)}</b><small>From ${esc(next.noteTitle)}</small></span><span class="n2-play" aria-hidden="true">${I.play}</span></span>
    </button>` : ""}

    ${checkIn ? `
    <button class="acard checkin-row lum hw" style="--acc:#ff9f0a" type="button" data-assess="${checkIn.id}" aria-label="Quick check-in. How did ${esc(checkIn.title)} go?">
      <span class="ci-ico" aria-hidden="true">${I.check}</span>
      <span class="ci-text"><small class="ci-caps">Quick check-in</small><b>How did ${esc(checkIn.title)} go?</b><small>Reflect, skip, or move it if the date changed.</small></span>
      ${I.chev}
    </button>` : ""}

    <div class="hw-grid">
      <article class="acard lum hw hw-lang" style="--acc:#fa7366">
        <button class="hw-lang-open" type="button" data-act="languages" aria-label="Languages, ${esc(lang.course.name)}. ${lang.started ? `Level ${lang.p.level}, ${lang.p.knownCount} words known` : "Not started yet"}. Next word: ${esc(word.term)}${word.meaning ? `, ${esc(word.meaning)}` : ""}. Opens your language path">
          <span class="hw-label" style="--hc:var(--coral)">${I.langA}<span>Languages</span></span>
          <b class="hw-title">${esc(lang.course.name)}</b>
          <span class="wordpair" aria-hidden="true"><span class="wc back">${esc(word.meaning || "…")}</span><span class="wc front">${esc(word.term)}</span></span>
          <span class="hw-lang-foot">${lang.needsLevel
            ? `<small class="hw-lang-gate">${I.lock}<span>Check your level first</span></small>`
            : lang.started
            ? `<small>Level ${lang.p.level} · ${lang.p.stage.code} · ${lang.p.knownCount} known</small><span class="lang-bar"><i style="width:${Math.round((lang.p.towardNext / 8) * 100)}%"></i></span>`
            : `<small>${["Zero", "One", "Two", "Three", "Four", "Five"][lang.p.newPerDay] || lang.p.newPerDay} new words a day</small>`}</span>
        </button>
        <button class="play-btn hw-play ${lang.doneToday ? "done" : "coral"}" type="button" data-act="language" ${!lang.needsLevel && lang.plan.isEmpty ? "disabled" : ""}
          aria-label="${lang.needsLevel ? "Check your level first. A short check before you start" : `${lang.plan.isEmpty ? "All caught up" : lang.doneToday ? "Done for today. Learn more words" : "Start today’s words"}. ${esc(lang.planText)}`}">${lang.doneToday ? I.check : I.play}</button>
      </article>
      <button class="acard lum hw hw-small" style="--acc:#7ab8e6;--k:#7ab8e6" type="button" data-act="review" aria-label="Review. ${due.length ? `${due.length} cards are back` : total ? "No cards are back" : "No cards yet"}">
        <span class="hw-sico">${I.stack}</span>${due.length ? `<em class="hw-badge">${due.length}</em>` : ""}
        <span class="hw-stext"><b>Review</b><small>${reviewLine}</small></span>
      </button>
      <button class="acard lum hw hw-small" style="--acc:#ff9f0a;--k:#ff9f0a" type="button" data-act="notes" aria-label="Notes. ${notesLine}">
        <span class="hw-sico">${I.notes}</span>
        <span class="hw-stext"><b>Notes</b><small>${notesLine}</small></span>
      </button>
    </div>

    ${subjectsCardHtml()}

    <article class="acard lum hw hw-medium tp-card" style="--acc:#b59cf0">
      <div class="tp-head">
        <button class="tp-headlink" type="button" data-act="${overdue.length ? "planner-overdue" : "planner"}" aria-label="Today’s Plan. ${todayTasks.length ? `${doneToday} of ${todayTasks.length} done` : "Nothing planned"}. Opens all your tasks">
          <span class="hw-label" style="--hc:var(--lav)">${I.checklist}<span>Today’s Plan</span></span>
          <span class="hw-title">${todayTasks.length ? `${doneToday} of ${todayTasks.length} done` : "Nothing planned"}${I.chev}</span>
          ${overdue.length ? `<small class="tp-overdue">${overdue.length} to replan</small>` : ""}
        </button>
        <div class="tp-tools">${todayTasks.length ? planRing(doneToday, todayTasks.length) : ""}
          <button class="tp-add" type="button" data-act="plan-menu" aria-label="Add study task">${I.plus}</button></div>
      </div>
      ${!todayTasks.length ? `<p class="muted small">Plan the whole week at once, or add one task.</p>
        <div class="tp-empty-btns"><button class="btn purple" type="button" data-plan-week>${I.plusCircle}<span>Plan my week</span></button>
          <button class="round-btn glassy tp-one" type="button" data-act="add-item" aria-label="Add one task">${I.plus}</button></div>`
        : doneToday === todayTasks.length ? `<p class="tp-alldone">${I.check}<span>All done for today</span></p>`
        : `<ul class="tw-list">${shownTasks.map(widgetTaskRow).join("")}</ul>`}
    </article>

    <div class="hw-halves">
      <button class="acard lum hw hw-square dr-sq" style="--acc:#ff375f" type="button" data-tab-go="schedule" aria-label="Deadline Radar. ${radar.length ? radar.map((r) => esc(r.title)).join(", ") : "All clear"}. Opens Schedule">
        <span class="hw-label" style="--hc:#ff375f">${I.target}<span>Deadline Radar</span></span>
        ${radar.length ? radar.map((r) => `<span class="drs-item" style="--k:${r.kind === "test" ? "#ffd60a" : "#ccd1fa"}"><b>${esc(r.title)}</b><small data-until="${r.when}">${relative(r.when)}</small></span>`).join("")
          : `<span class="drs-clear">${I.check}<b>All clear</b><small>Nothing due soon</small></span>`}
      </button>
      ${autopilotCardHtml()}
    </div>`;
}

// a task on the Today's Plan widget: check it, or start focus on it
function widgetTaskRow(t) {
  return `<li class="tw-row ${t.done ? "done" : ""}">
    <button class="tp-check" type="button" data-toggle-task="${t.id}" aria-label="${t.done ? "Mark as not done" : "Mark as done"}: ${esc(t.title)}">${t.done ? I.check : ""}</button>
    <span class="tw-text"><b>${esc(t.title)}</b><small>${esc([`${t.minutes || 25} min`, t.subject].filter(Boolean).join(" · "))}</small></span>
    <button class="tp-play" type="button" data-focus-task="${t.id}" aria-label="Start focus for ${esc(t.title)}">${I.play}</button></li>`;
}

// how much of today is done, as a ring (PlanRing in the app)
function planRing(done, total) {
  const C = 2 * Math.PI * 16;
  const f = total ? done / total : 0;
  return `<svg class="tp-ring ${f >= 1 ? "full" : ""}" viewBox="0 0 40 40" aria-hidden="true"><circle class="tr-bg" cx="20" cy="20" r="16"/><circle class="tr-fg" cx="20" cy="20" r="16" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - f)}"/></svg>`;
}

function classRow(c, pill, live, note) {
  return `<div class="class-row ${live ? "live" : ""}" style="--c:${subjectColor(c.subject)}">
    <span class="cr-ico">${subjectIcon(c.subject)}</span>
    <span class="cr-text"><span class="cr-top"><em class="day-pill">${pill}</em>${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)}</span>
      <b>${esc(c.subject)}</b><small>${note ? `${note} · ` : ""}${c.room ? esc(room(c.room)) : ""}</small></span></div>`;
}

// ======================================================================
// FOCUS
// ======================================================================
const LENGTHS = [2, 10, 25, 45];
let reflect = null;      // the session that just ended, waiting for its reflection
let focusTimer = null;

const active = () => D.store.get("session.focusActive", null);
const setActive = (v) => (v ? D.store.set("session.focusActive", v) : D.store.remove("session.focusActive"));

function elapsed(a) {
  const pausedNow = a.pausedAt ? Date.now() - a.pausedAt : 0;
  return (Date.now() - a.start - (a.paused || 0) - pausedNow) / 1000;
}

// more icons for Focus, Schedule and Coach
Object.assign(I, {
  updown: '<svg viewBox="0 0 24 24"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 1-7.7 5.8M12 4V1.5M12 4 9 6.5"/><path class="f" d="M12 9.5v3l2 1.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M10.3 3.6a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.4 1l.9-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.9a1.8 1.8 0 0 0 1 2.4l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.4l.4.9a1.8 1.8 0 0 1-2.4 2.4l-.9-.4a1.8 1.8 0 0 0-2.4 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.4-1l-.9.4a1.8 1.8 0 0 1-2.4-2.4l.4-.9a1.8 1.8 0 0 0-1-2.4l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.4l-.4-.9a1.8 1.8 0 0 1 2.4-2.4l.9.4a1.8 1.8 0 0 0 2.4-1z"/><circle cx="12" cy="12" r="3"/></svg>',
  sliders: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2" class="f"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" class="f"/></svg>',
  chevLeft: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  chevRight: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M8 10.5H6.5A2.5 2.5 0 0 0 4 13v5.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V13a2.5 2.5 0 0 0-2.5-2.5H16"/></svg>',
  ttStack: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="6" rx="2" class="f"/><rect x="3.5" y="13" width="17" height="6" rx="2" class="f"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5" class="f"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>',
  compose: '<svg viewBox="0 0 24 24"><path d="M11 4.5H7a2.5 2.5 0 0 0-2.5 2.5v10A2.5 2.5 0 0 0 7 19.5h10a2.5 2.5 0 0 0 2.5-2.5v-4"/><path d="M17.5 3.5a2 2 0 0 1 3 3L12 15l-4 1 1-4 8.5-8.5Z"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7M12 8v4.5l3 2"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.7" class="f"/><circle cx="12" cy="12" r="1.7" class="f"/><circle cx="18.5" cy="12" r="1.7" class="f"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path class="f" d="M12 2.5 4 5.5v6c0 5 3.4 8.8 8 10 4.6-1.2 8-5 8-10v-6l-8-3Z"/><path class="cut" d="m8.5 12 2.5 2.5 4.5-5"/></svg>',
  photo: '<svg viewBox="0 0 24 24"><rect x="6" y="3.5" width="15" height="12" rx="2.5"/><path d="M3 7.5v10A2.5 2.5 0 0 0 5.5 20H17M8.5 13l3-3.5 2.5 2.5 2-2 3 3"/></svg>',
  clip: '<svg viewBox="0 0 24 24"><path d="m20 11.5-8 8a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.2a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/></svg>',
  qmark: '<svg viewBox="0 0 24 24"><path class="f" d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v9a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V18A2.5 2.5 0 0 1 4 15.5v-9Z"/><path class="cut" d="M10 9a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5M12 15h.01"/></svg>',
  listIcon: '<svg viewBox="0 0 24 24"><path d="M9 6.5h11M9 12h11M9 17.5h7"/><circle cx="4.5" cy="6.5" r="1.2" class="f"/><circle cx="4.5" cy="12" r="1.2" class="f"/><circle cx="4.5" cy="17.5" r="1.2" class="f"/></svg>',
  bulb: '<svg viewBox="0 0 24 24"><path class="f" d="M12 2.5a7 7 0 0 0-4 12.7V17h8v-1.8a7 7 0 0 0-4-12.7Z"/><path d="M9 20h6M10 22.5h4"/></svg>',
  summary: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 10h12M4 14h16M4 18h9"/></svg>',
  terms: '<svg viewBox="0 0 24 24"><path d="M6 3h11.5A1.5 1.5 0 0 1 19 4.5V21H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H19"/><path d="m9 13 2.5-7 2.5 7M10 11h3"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" class="f"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  stopSq: '<svg viewBox="0 0 24 24"><rect class="f" x="7" y="7" width="10" height="10" rx="2.5"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="12" rx="2.5"/><path d="M6 9h.01M9 9h.01M12 9h.01M15 9h.01M18 9h.01M7 13h10M10 20l2 1.5 2-1.5"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/></svg>',
});

// ======================================================================
// FOCUS, like the app: one task, a slider, a big ring, Begin
// ======================================================================
const FO_SCOPE = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>';
function ringSvg(progress, id = "f-ring") {
  const C = 2 * Math.PI * 100;
  return `<span class="dial-glow" aria-hidden="true"></span>
    <svg class="dial-dash" viewBox="0 0 264 264" aria-hidden="true"><defs><linearGradient id="dashGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="rgba(204,209,250,.24)"/><stop offset=".35" stop-color="rgba(181,156,227,.2)"/><stop offset=".7" stop-color="rgba(143,103,199,.18)"/><stop offset="1" stop-color="rgba(91,89,168,.18)"/></linearGradient></defs>
      <circle cx="132" cy="132" r="131.5"/></svg>
    <span class="dial-track" aria-hidden="true"></span>
    <span class="dial-ring blur" id="${id}-b" style="--p:${progress}" aria-hidden="true"></span>
    <span class="dial-ring-wrap" aria-hidden="true"><span class="dial-ring" id="${id}-c" style="--p:${progress}"></span></span>
    <span class="dial-hair" aria-hidden="true"></span>
    <svg class="dial-compat" viewBox="0 0 240 240" aria-hidden="true"><circle id="${id}" cx="120" cy="120" r="100" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - progress)}"/></svg>`;
}

function renderFocus() {
  const el = $("#view-focus");
  const a = active();
  if (a) return renderRunning(el, a);
  if (reflect) return renderReflect(el);

  const length = Math.min(90, Math.max(5, D.store.get("session.focusLength", 25)));
  // like the app: with no task linked, the most important open one is (high
  // priority first, then the one due soonest)
  const linkedNow = D.tasks.all().find((x) => x.id === D.store.get("session.focusTaskId", null) && !x.done);
  if (!linkedNow) {
    const rank = { high: 3, normal: 2, low: 1 };
    const first = D.tasks.all().filter((x) => !x.done)
      .sort((a, b) => (rank[b.priority || "normal"] - rank[a.priority || "normal"]) || `${a.due} ${a.time || "23:59"}`.localeCompare(`${b.due} ${b.time || "23:59"}`))[0];
    if (first) { D.store.set("session.focusTask", first.title); D.store.set("session.focusTaskId", first.id); }
  }
  const task = D.store.get("session.focusTask", "");
  const linked = D.tasks.all().find((t) => t.id === D.store.get("session.focusTaskId", null));
  // the icon takes the linked task's priority colour, like the app
  const foTone = !task ? "mist" : linked?.priority === "high" ? "high" : linked?.priority === "low" ? "low" : "normal";
  const todayLogs = D.log.all().filter((e) => e.day === D.today());
  const todayMin = Math.round(todayLogs.reduce((s, e) => s + (e.seconds || 0), 0) / 60);
  el.innerHTML = `
    <header class="tab-head with-a11y focus-tab-head">
      ${a11yButton()}
      <p class="tab-caps" style="--tc:#b59cf0">Focus · Ready</p>
      <h1 class="big-title" tabindex="-1">Let’s make starting easier</h1>
      <p class="muted lead">Open only the first page or problem. You do not need to finish everything now.</p>
    </header>

    <article class="acard focus-setup">
      <button class="focus-on" type="button" data-act="pick-focus-task">
        <span class="fo-ico ${foTone}">${task ? I.checklist : FO_SCOPE}</span>
        <span class="fo-text"><small>Focus on</small><b>${esc(task || "Choose one clear task")}</b></span>
        <span class="updown">${I.updown}</span>
      </button>
      <div class="len-head"><span class="caps-gray">Focus length</span><b class="lav-num" id="len-label">${length} min</b></div>
      <input class="slider" id="focus-len" type="range" min="5" max="90" step="5" value="${length}" style="--p:${((length - 5) / 85) * 100}%" aria-label="Focus length in minutes">
      <div class="len-foot"><span>5 min</span><span>Slide to personalize</span><span>90 min</span></div>
    </article>

    <div class="big-ring">
      ${ringSvg(1, "setup-ring")}
      <div class="br-text"><b id="setup-time">${length}:00</b><small id="setup-sub">${setupSub(length)}</small></div>
    </div>

    <div class="begin-row">
      <button class="btn purple begin" type="button" data-act="focus-start">${I.play}<span id="begin-label">Begin</span></button>
      <button class="round-btn big-round" type="button" data-act="focus-reset" aria-label="Reset the focus timer">${I.reset}</button>
    </div>

    <article class="acard metrics3">
      <div><b class="lav2">${todayLogs.length}</b><span>Sessions</span></div><i></i>
      <div><b class="lav2">${todayMin}</b><span>Minutes</span></div><i></i>
      <div><b class="mist">${length}m</b><span>Mode</span></div>
    </article>`;
}

// FocusReadyChecklistView: an optional warm-up before a task's focus. Any tip
// can be ticked; nothing is required, and the timer can start straight away.
const WARM_UP_TIPS = [
  ["Silence interruptions", "Turn on Focus mode and place your phone face down.", '<svg viewBox="0 0 24 24"><path d="M6 9.5a6 6 0 0 1 10.6-3.9M18 10v3.5l1.5 2.5H8M4 4l16 16"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>'],
  ["Prepare one small space", "Clear only enough room for the material you need now.", '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="11" rx="2.5"/><path d="M8 20h8M12 16v4"/></svg>'],
  ["Make comfort effortless", "Keep water nearby and adjust your chair before starting.", '<svg viewBox="0 0 24 24"><path class="f" d="M12 3.5s-6 6.4-6 10.5a6 6 0 0 0 12 0c0-4.1-6-10.5-6-10.5Z"/></svg>'],
  ["Name the first tiny action", "Open the page, question, or file you will begin with.", '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/></svg>'],
];
function openFocusWarmUp(task) {
  const ticked = new Set();
  const minutes = Math.min(90, Math.max(5, task.minutes || 25));
  const start = () => {
    D.store.set("session.focusTask", task.title);
    D.store.set("session.focusTaskId", task.id);
    D.store.set("session.focusLength", minutes);
    closeAllPages();
    select("focus");
  };
  const page = openPage({
    title: "Focus Warm-Up", back: "Home", className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap fw-page">
        <header class="fw-head"><p class="tab-caps" style="--tc:#ccd1fa">Optional focus warm-up</p>
          <h2 class="big-title" tabindex="-1">Switch your mind into study mode</h2>
          <p class="fw-lead">Try any tip that helps. Nothing here is required, and you can skip straight to the timer.</p></header>
        <div class="fw-task lum">${I.target}<b>Your one task: ${esc(task.title)}</b></div>
        <div class="fw-tips">${WARM_UP_TIPS.map(([title, text, icon], i) => `<button class="fw-tip ${ticked.has(i) ? "on" : ""}" type="button" data-fw="${i}" aria-pressed="${ticked.has(i)}">
          <span class="fw-check" aria-hidden="true">${ticked.has(i) ? I.check : ""}</span><span class="fw-ico" aria-hidden="true">${icon}</span>
          <span class="fw-text"><b>${title}</b><small>${text}</small></span></button>`).join("")}</div>
        ${ticked.size ? `<button class="fw-ready" type="button" data-fw-go>${I.play}<span>I am ready to focus</span></button>` : ""}
        <button class="fw-skip" type="button" data-fw-go><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M5 6.5v11l8-5.5zM13 6.5v11l8-5.5z"/></svg><span>Skip warm-up</span></button>
        <p class="fw-foot">Your chosen timer starts on the next screen.</p></div>`;
    },
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.fw !== undefined) {
      const i = Number(b.dataset.fw);
      if (ticked.has(i)) ticked.delete(i); else ticked.add(i);
      haptic();
      const y = page.body.scrollTop;
      page.rerender();
      page.body.scrollTop = y;
    } else if (b.dataset.fwGo !== undefined) start();
  });
}

// a plain timer: Begin runs the whole length (FocusView in the app)
const setupSub = (length) => `Your next ${length} minutes`;
const totalOf = (a) => a.minutes * 60;

function renderRunning(el, a) {
  el.innerHTML = `
    <header class="focus-head">
      <div><p class="caps-lav spark">${I.spark4}<span>${a.pausedAt ? "Paused" : "Deep focus"}</span></p>
        <h1 class="big-title run-title" tabindex="-1">${esc(a.task || "Focus without a linked task")}</h1></div>
      <span class="fh-right"><span class="ready-pill ${a.pausedAt ? "" : "live"}">${a.pausedAt ? "PAUSED" : "FOCUSING"}</span>${a11yButton()}</span>
    </header>
    <div class="big-ring running" role="timer" aria-label="Time remaining">
      ${ringSvg(1)}
      <div class="br-text"><b id="f-time">${clock(totalOf(a))}</b><small>of your ${a.minutes} minutes</small></div>
    </div>
    <div class="two-btns">
      <button class="soft-btn" type="button" data-act="focus-pause">${a.pausedAt ? I.play : I.pause}<span>${a.pausedAt ? "Resume" : "Pause"}</span></button>
      <button class="soft-btn" type="button" data-act="focus-park">${I.tray}<span>Park a thought</span></button>
    </div>
    <form class="park-form" id="park-form" hidden>
      <input class="text-in" id="park-input" maxlength="80" placeholder="What popped into your head?" enterkeyhint="done">
      <button class="btn primary small" type="submit">Park it</button>
    </form>
    ${a.parked.length ? `<ul class="parked-list">${a.parked.map((p) => `<li>📥 ${esc(p)}</li>`).join("")}</ul><p class="hint">Parked for later. It’ll be waiting.</p>` : ""}
    <div class="begin-row">
      <button class="btn purple begin" type="button" data-act="focus-finish">${I.check}<span>Finish early & reflect</span></button>
      <button class="round-btn big-round" type="button" data-act="focus-reset" aria-label="Reset the focus timer">${I.reset}</button>
    </div>
    <p class="hint">Finishing early still counts. ↺ starts the timer over.</p>`;
  tickFocus();
}

function openFocusPicker() {
  const open = D.tasks.all().filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due));
  openList("Focus on", `
    ${open.length ? `<ul class="items">${open.map((t) => `<li class="item pick-row"><span class="subj-ico small" style="--c:${subjectColor(t.subject)}">${subjectIcon(t.subject)}</span>
      <div class="item-text"><b>${esc(t.title)}</b><small>${esc(t.subject || "No subject")} · due ${D.relativeDay(t.due)}</small></div>
      <button class="chip" type="button" data-focus-task="${t.id}">Choose</button></li>`).join("")}</ul>` : `<p class="muted">No open tasks. Write what you’ll do below.</p>`}
    <form class="win-form" id="focus-own" autocomplete="off">
      <input class="text-in" id="focus-own-input" maxlength="80" placeholder="Something else: read page 43" enterkeyhint="done">
      <button class="btn primary small" type="submit">Use</button>
    </form>
    <button class="link-row" type="button" data-focus-task="none"><span>Focus without a linked task</span></button>`);
}


function tickFocus() {
  const a = active();
  if (!a) return;
  const total = totalOf(a);
  const left = total - elapsed(a);
  if (left <= 0) { endFocus(true); return; }
  const t = $("#f-time");
  if (t) {
    t.textContent = clock(Math.ceil(left));
    const ring = $("#f-ring");
    const C = 2 * Math.PI * Number(ring.getAttribute("r"));
    ring.style.strokeDashoffset = String(C * (1 - left / total));
    for (const r of [$("#f-ring-c"), $("#f-ring-b")]) r?.style.setProperty("--p", String(left / total));
  }
}

function startFocusTimer() {
  clearInterval(focusTimer);
  focusTimer = setInterval(tickFocus, 500);
}

function endFocus(timeUp) {
  const a = active();
  if (!a) return;
  clearInterval(focusTimer);
  const seconds = Math.min(a.minutes * 60, Math.round(elapsed(a)));
  setActive(null);
  reflect = { ...a, seconds };
  if (timeUp) toast("Session complete. Nice work!");
  if (current === "focus" && !$("#tabs").hidden) render("focus");
}

function renderReflect(el) {
  const r = reflect;
  el.innerHTML = `
    <header class="tab-head with-a11y">${a11yButton()}<p class="caps">Session complete</p><h1 class="tab-title" tabindex="-1">Turn focus into memory</h1>
      <p class="subtitle">You focused for ${clock(r.seconds)}${r.task ? ` on “${esc(r.task)}”` : ""}. A 30-second exit ticket turns effort into a useful memory.</p></header>
    <section class="panel glass">
      <label class="caps" for="r-explain">What can you explain now?</label>
      <textarea class="text-in" id="r-explain" rows="3" placeholder="In your own words, one or two sentences."></textarea>
      <label class="caps" for="r-next">Smallest useful step for tomorrow</label>
      <input class="text-in" id="r-next" maxlength="80" placeholder="Read page 43, just the first part">
      <p class="caps">How do you feel now?</p>
      <div class="moods" role="radiogroup" aria-label="How do you feel now?">
        ${MOODS.map((m, i) => `<label><input type="radio" name="mood" value="${i + 1}" ${i === 3 ? "checked" : ""}><span>${m}</span></label>`).join("")}
      </div>
      ${r.taskId ? `<label class="toggle"><input type="checkbox" id="r-done" checked><span>I finished the linked task</span></label>` : ""}
      <label class="toggle"><input type="checkbox" id="r-card" checked><span>Add to Memory Cards</span></label>
    </section>
    ${r.parked.length ? `<section class="panel glass"><p class="caps">Your parked thoughts</p><ul class="parked-list">${r.parked.map((p) => `<li>📥 ${esc(p)}</li>`).join("")}</ul><p class="hint left">They waited, as promised. Deal with them now.</p></section>` : ""}
    <div class="stack">
      <button class="btn primary" type="button" data-act="reflect-save">Save & finish</button>
      <button class="btn link quiet" type="button" data-act="reflect-skip">Finish without notes</button>
    </div>`;
}

function saveReflection(withNotes) {
  const r = reflect;
  const explain = withNotes ? $("#r-explain").value.trim() : "";
  const next = withNotes ? $("#r-next").value.trim() : "";
  const mood = withNotes ? Number($('input[name="mood"]:checked')?.value || 0) : 0;
  D.logSession({ seconds: r.seconds, kind: "focus", task: r.task, explain, nextStep: next, mood, parked: r.parked.length });
  if (withNotes && r.taskId && $("#r-done")?.checked) D.tasks.update(r.taskId, { done: true });
  if (withNotes && next) D.tasks.add({ id: D.uid(), title: next, subject: "", due: D.dayString(1), done: false });
  if (withNotes && explain && $("#r-card")?.checked) {
    D.cards.add({
      id: D.uid(), question: `What can you explain about “${r.task || "today’s focus"}”?`, answer: explain,
      context: explain, topic: r.task || "Focus", due: D.dayString(1), interval: 1,
    });
  }
  reflect = null;
  toast(withNotes ? "Saved. SESSION will bring it back for active recall." : "Saved.");
  render("focus");
}

// 30-second reset: in 4, out 4, nothing else to solve
let resetTimer = null;
function openReset() {
  const box = $("#reset");
  box.hidden = false;
  let left = 30;
  let breathingIn = true;
  const orb = $("#reset-orb");
  const step = () => {
    $("#reset-title").textContent = breathingIn ? "Breathe in…" : "…and let it go.";
    orb.classList.toggle("in", breathingIn);
  };
  step();
  clearInterval(resetTimer);
  resetTimer = setInterval(() => {
    left -= 1;
    $("#reset-count").textContent = left;
    if (left % 4 === 0) { breathingIn = !breathingIn; step(); }
    if (left <= 0) { clearInterval(resetTimer); $("#reset-title").textContent = "Ready."; $("#reset-close").textContent = "Back to focus"; }
  }, 1000);
  $("#reset-count").textContent = left;
  $("#reset-close").textContent = "I’m ready";
}
$("#reset-close").addEventListener("click", () => { clearInterval(resetTimer); $("#reset").hidden = true; });

// ======================================================================
// SCHEDULE
// ======================================================================
let selectedDay = D.today();

let calMonth = D.today().slice(0, 7);

function renderSchedule() {
  const el = $("#view-schedule");
  const tt = D.timetable.all();
  const [y, m] = calMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1, 12);
  const daysIn = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const monthName = first.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const tasks = D.tasks.all();
  const tests = D.tests.all();
  const busy = new Set([...tests.map((t) => t.date), ...tasks.filter((t) => !t.done).map((t) => t.due)]);
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span class="cal-empty"></span>');
  for (let d = 1; d <= daysIn; d++) {
    const date = `${calMonth}-${String(d).padStart(2, "0")}`;
    const isToday = date === D.today();
    const isSel = date === selectedDay;
    cells.push(`<button type="button" class="cal-day ${isToday ? "today" : ""} ${isSel && !isToday ? "sel" : ""}" data-day="${date}" aria-label="${D.niceDate(date)}${busy.has(date) ? ", something planned" : ""}" aria-pressed="${isSel}">
      ${d}</button>`);
  }
  const goal = D.settings.goal();
  const studied = D.minutesOn(selectedDay);
  const dayClasses = tt.filter((c) => c.day === D.isoWeekday(selectedDay)).sort((a, b) => a.start - b.start);
  const dayTests = tests.filter((t) => t.date === selectedDay);
  const dayTasks = tasks.filter((t) => t.due === selectedDay || (selectedDay === D.today() && !t.done && t.due < D.today()));
  const now = D.nowMinutes();
  const isToday = selectedDay === D.today();
  const dayLabel = isToday ? "Today" : cap(D.relativeDay(selectedDay).replace(/^on /, ""));

  el.innerHTML = `
    <header class="tab-head with-a11y">
      ${a11yButton()}
      <p class="tab-caps" style="--tc:#7ab8e6">Schedule</p>
      <h1 class="big-title" tabindex="-1">Your days and deadlines</h1>
      <p class="muted lead">Tests, tasks and classes, one day at a time.</p>
    </header>

    <article class="acard cal">
      <div class="cal-head">
        <button class="cal-month" type="button" data-act="cal-today">${monthName}${I.chevRight}</button>
        <div class="cal-navs">
          <button class="cal-nav" type="button" data-cal="-1" aria-label="Previous month">${I.chevLeft}</button>
          <button class="cal-nav" type="button" data-cal="1" aria-label="Next month">${I.chevRight}</button>
        </div>
      </div>
      <div class="cal-grid">
        ${["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].map((d) => `<span class="cal-dow">${d}</span>`).join("")}
        ${cells.join("")}
      </div>
    </article>

    ${(() => {
      // a ring, the minutes, and the goal (DaySummaryView in the app)
      const share = goal ? Math.min(1, studied / goal) : 0;
      const r = 25, c = 2 * Math.PI * r;
      const line = share >= 1 ? "Goal reached. Anything more is a bonus." : studied === 0 ? (isToday ? "Two minutes is a start." : "No focus that day.") : "of focus, toward your daily goal";
      return `<article class="acard today-ring" aria-label="${esc(dayLabel)}: ${studied} of ${goal} minutes. ${line}">
        <svg class="tr-ring" viewBox="0 0 58 58" aria-hidden="true"><circle cx="29" cy="29" r="${r}" class="trk"/>
          <circle cx="29" cy="29" r="${r}" class="arc ${share >= 1 ? "done" : ""}" stroke-dasharray="${(c * Math.max(share, 0.001)).toFixed(1)} ${c.toFixed(1)}"/></svg>
        <b class="tr-pct" aria-hidden="true">${Math.round(share * 100)}%</b>
        <div class="tr-text" aria-hidden="true"><small>${esc(dayLabel.toUpperCase())}</small><strong>${studied} of ${goal} minutes</strong><span>${line}</span></div>
      </article>`;
    })()}

    ${upcomingTestsCard(tests)}
    ${planWeekRow(tests.some((t) => t.date >= D.today())
      ? "A few short sessions before each test, spread over the next 7 days."
      : "Your homework and reviews, spread over the next 7 days.")}

    <article class="acard sched-card">
      <div class="card-head sched-headrow"><div><p class="tab-caps small" style="--tc:#ccd1fa">Planned</p><h2 class="sched-day">${esc(dayLabel)}</h2></div>
        <div class="sched-btns">
          <button class="add-pill" type="button" data-act="add-event" aria-label="Add a test or event">${I.plus}<span>Test</span></button>
          <button class="add-pill" type="button" data-act="add-item" aria-label="Add a task">${I.checklist}<span>Task</span></button>
        </div></div>
      ${dayTests.length ? `<ul class="items">${dayTests.map(testRow).join("")}</ul>` : ""}
      ${dayTasks.length ? `<ul class="tp-list">${dayTasks.map((x) => planTaskRow(x, { play: false })).join("")}</ul>` : ""}
      ${!dayTests.length && !dayTasks.length ? `<p class="muted big-empty">Nothing planned for this day yet.</p>` : ""}
    </article>

    ${classesCard(tt, dayClasses, isToday, now, dayLabel)}`;
}

// StudyCalendarEvent.EventType: a test saved without one is an exam, unless its title says quiz
const QUIZ_ICON = '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.4v.6M12 16.6h.01"/></svg>';
function eventType(t) {
  const type = t.type || (/quiz/i.test(t.title || "") ? "quiz" : "exam");
  return type === "quiz" ? { label: "Quiz", icon: QUIZ_ICON, color: "#ffd60a" } : { label: "Exam", icon: I.cap, color: "#ff9f0a" };
}

// Between Today and the day's Schedule: the next tests and quizzes, soonest first
// (UpcomingAssessmentsCard in the app). A tap opens what you can do with one.
function upcomingTestsCard(tests) {
  const next = tests.filter((t) => t.date >= D.today())
    .sort((a, b) => `${a.date} ${a.time || ""}`.localeCompare(`${b.date} ${b.time || ""}`)).slice(0, 4);
  if (!next.length) return "";
  // "COMING UP": each test with how soon it is (UpcomingAssessmentsCard)
  return `<article class="acard upc-card calm">
    <p class="tab-caps small" style="--tc:#ff9f0a">Coming up</p>
    ${next.map((t) => {
      const days = D.daysBetween(D.today(), t.date);
      const when = days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
      const tone = days <= 1 ? "soon" : days <= 3 ? "near" : "later";
      // the event's type, as in the app: an exam's cap (orange), a quiz's question mark (yellow)
      const type = eventType(t);
      const at = D.toDate(t.date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      return `<button class="upc-row" type="button" data-assess="${t.id}" aria-label="${esc(t.title)}, ${D.niceDate(t.date)}, ${when}. Opens the topic and room, to reschedule it or say how it went">
      <span class="upc-ico" aria-hidden="true" style="--ec:${type.color}">${type.icon}</span>
      <span class="upc-text"><b>${esc(t.title)}</b><small>${type.label} · ${at}${t.time ? ` at ${t.time}` : ""}</small></span>
      <em class="upc-when ${tone}">${when}</em></button>`;
    }).join("")}
  </article>`;
}

// Under the day's plans: that day's classes from the timetable, what's on right
// now, and arrows (or a swipe) to page through the days. The timetable itself is
// set up once in Settings › Customize.
function classesCard(tt, dayClasses, isToday, now, dayLabel) {
  const head = `<div class="card-head cls-head">
      <div><small class="caps-mist">Classes</small><h2 class="ch"><span>${dayLabel}</span></h2></div>
      <div class="cls-nav">
        ${isToday ? "" : `<button class="text-btn" type="button" data-act="cal-today">Today</button>`}
        <button class="cls-page" type="button" data-cls="-1" aria-label="Previous day">${I.chevLeft}</button>
        <button class="cls-page" type="button" data-cls="1" aria-label="Next day">${I.chevRight}</button>
      </div>
    </div>`;
  if (!tt.length) {
    return `<article class="acard cls-card" id="cls-card">${head}
      <p class="muted">No timetable yet. Set it up once in Settings (the gear on Home), and your classes show up here every day.</p>
      <button class="text-btn" type="button" data-act="timetable">${I.calPlus}<span>Set up timetable</span></button></article>`;
  }
  if (!dayClasses.length) {
    const weekend = D.isoWeekday(selectedDay) > 5;
    const name = D.toDate(selectedDay).toLocaleDateString("en-US", { weekday: "long" });
    return `<article class="acard cls-card" id="cls-card">${head}
      <p class="muted">${weekend ? `No school on ${name}.` : "No classes on this day."}</p></article>`;
  }
  const next = isToday ? dayClasses.find((c) => c.start > now) : null;
  const lessons = lessonNumbers(tt);
  const rows = dayClasses.map((c) => {
    const live = isToday && c.start <= now && now < c.end;
    const past = isToday && c.end <= now;
    const wait = c.start - now;
    const timing = live ? `${c.end - now} min left` : past ? "Done" : c === next && wait < 60 ? `Starts in ${wait} min` : "";
    const detail = [timing, c.room ? room(c.room) : ""].filter(Boolean).join(" · ");
    const pill = live ? `<span class="now-pill">NOW</span>` : c === next ? `<span class="next-pill">NEXT</span>` : "";
    // like the app's classRow: lesson number, the subject's tile, name and detail, the time on the right
    return `<li class="cls-row ${live ? "live" : ""} ${past ? "past" : ""}" style="--c:${subjectColor(c.subject)}">
        <span class="cls-no">${lessonBadge(lessons.get(c.id))}</span>
        <span class="cls-ico">${subjectIcon(c.subject)}</span>
        <span class="cls-text"><b>${esc(c.subject)} ${pill}</b>${detail ? `<small>${esc(detail)}</small>` : ""}</span>
        <span class="cls-time">${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)}</span>
      </li>`;
  }).join("");
  const over = isToday && now >= dayClasses[dayClasses.length - 1].end;
  return `<article class="acard cls-card" id="cls-card">${head}
    <ul class="cls-list">${rows}</ul>
    ${over ? `<p class="cls-note">${I.checkCircle}<span>Classes are over for today.</span></p>` : ""}
    ${isToday ? warmUpButton(tt, now) : ""}</article>`;
}

// Today only, like the app's WarmUpButton: the next class (within a week)
// whose subject has notes, two minutes before it
function warmUpButton(tt, now) {
  for (let offset = 0; offset <= 7; offset++) {
    const day = D.dayString(offset);
    const classes = tt.filter((c) => c.day === D.isoWeekday(day) && (offset > 0 || c.start > now)).sort((a, b) => a.start - b.start);
    const c = classes.find((x) => D.notesFor(x.subject));
    if (!c) continue;
    const left = c.start - now;
    const start = D.minutesToClock(c.start);
    const when = offset === 0 ? (left < 60 ? `Starts in ${left} minute${left === 1 ? "" : "s"}` : `Today at ${start}`)
      : offset === 1 ? `Tomorrow at ${start}` : `${D.toDate(day).toLocaleDateString("en-US", { weekday: "long" })} at ${start}`;
    return `<button class="wu-btn" type="button" data-warmup="${esc(c.subject)}" data-when="${esc(when)}" data-date="${day}" style="--c:${subjectColor(c.subject)}">
      <span class="wu-ico">${I.bolt}</span>
      <span class="wu-text"><b>Warm up for ${esc(c.subject)} · 2 min</b><small>${esc(when)} · from your notes</small></span>${I.chev}</button>`;
  }
  return "";
}

// Which lesson of the day a class is, the way a school counts them ("3." is the
// third), from the week's start times: a slot that is free all week still counts.
// A class before 7:30 is lesson 0. (Same as TimetablePeriods in the app.)
function lessonNumbers(tt) {
  const starts = [...new Set(tt.map((c) => c.start))].sort((a, b) => a - b);
  if (!starts.length) return new Map();
  const gaps = starts.slice(1).map((s, i) => s - starts[i]).filter((g) => g >= 35 && g <= 75).sort((a, b) => a - b);
  const step = gaps.length ? gaps[Math.floor(gaps.length / 2)] : 55;
  const firstNumber = starts[0] <= 450 ? 0 : 1;
  return new Map(tt.map((c) => [c.id, firstNumber + Math.round((c.start - starts[0]) / step)]));
}
const lessonBadge = (n) => (n === undefined ? "" : `<span class="lesson-no" aria-label="Lesson ${n}">${n}.</span>`);

function pageDay(days) {
  selectedDay = D.dayString(days, D.toDate(selectedDay));
  calMonth = selectedDay.slice(0, 7);
  renderSchedule();
}

// swipe the Classes card left or right to go to the next or previous day
{
  const view = $("#view-schedule");
  let sx = 0, sy = 0, onCard = false;
  view.addEventListener("touchstart", (e) => {
    onCard = !!e.target.closest("#cls-card");
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  view.addEventListener("touchend", (e) => {
    if (!onCard) return;
    onCard = false;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pageDay(dx < 0 ? 1 : -1);
  }, { passive: true });
}

// Everything set up once, behind the gear on Home (SettingsView in the app).
// in Settings: the sample week, to load once and take out again (SampleWeekSettingsRow in the app)
function sampleWeekRow() {
  const on = D.sampleLoaded();
  return `<div class="set-row sw-set">
    <span class="tile ice">${I.tray}</span>
    <span class="sw-set-text"><b>Sample week</b><small>${on ? "Made-up notes, cards and plans are in. Your own work stays when they go." : "Made-up notes, cards and plans, so you can try everything."}</small></span>
    <button class="glass-cap" type="button" data-act="${on ? "sample-clear" : "sample-week"}" aria-label="${on ? "Remove the sample week" : "Load the sample week"}">${on ? "Remove" : "Load"}</button></div>`;
}

function openSettings() {
  const page = openPage({
    title: "Settings",
    back: "Home",
    render(body) {
      body.innerHTML = `<div class="settings-page">
        <header class="pg-head"><p class="caps">Settings</p><h1 class="big-title">Make SESSION yours</h1>
          <p class="muted">Set these up once. The rest of the app follows them.</p></header>
        ${customizeCard()}
        <article class="acard">
          <h2 class="ch tiled" style="--tile:#8e8e93">${I.gear}<span>General</span></h2>
          <button class="set-row" type="button" data-act="reminders"><span class="tile orange">${I.bell}</span><b>Reminders</b>${I.chev}</button>
          <button class="set-row" type="button" data-act="privacy"><span class="tile green">${I.hand}</span><b>Privacy & data</b>${I.chev}</button>
          ${sampleWeekRow()}
        </article>
        <article class="acard">
          <h2 class="ch tiled" style="--tile:#30c8be">${I.access}<span>Accessibility</span></h2>
          <p class="muted small">The same switches are behind the teal accessibility button on every screen.</p>
          <label class="tog"><span>Easy reading</span><input type="checkbox" role="switch" data-easy ${D.store.get("session.easyEverywhere", false) ? "checked" : ""}><i></i></label>
          <label class="tog"><span>Calm motion</span><input type="checkbox" role="switch" data-pref="calm" ${prefs.get("calm", false) ? "checked" : ""}><i></i></label>
          <label class="tog"><span>Haptic feedback</span><input type="checkbox" role="switch" data-pref="haptics" ${prefs.get("haptics", true) ? "checked" : ""}><i></i></label>
          <label class="tog"><span>Feel the page</span><input type="checkbox" role="switch" data-pref="feel" ${prefs.get("feel", false) ? "checked" : ""}><i></i></label>
          <p class="muted small">Touch a page of notes to hear the line under your finger. Key ideas pulse. Works with VoiceOver.</p>
          <hr>
          <button class="link-row" type="button" data-act="intro">${I.question}<span>Show the getting started guide again</span></button>
        </article></div>`;
    },
  });
  // loading or removing the sample week: the row shows what's in now
  page.body.addEventListener("click", (e) => { if (e.target.closest('[data-act^="sample-"]')) setTimeout(() => page.rerender(), 0); });
}
// Plan my week, from Today's Plan, the planner or Schedule
function planWeek() {
  openWeekPlan({ onCreate: (n) => { toast(`${n} ${n === 1 ? "session" : "sessions"} added. Each day’s are in Today’s Plan.`); render(); } });
}
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-plan-week]")) return;
  e.preventDefault();
  planWeek();
});

// "Try it on a page" in the accessibility sheet: Feel the page lives on the
// page of The First Two Minutes
document.addEventListener("a11y-try-feel", () => {
  closeAllPages();
  closeList();
  startIntro();
});

// taps and switches on the Settings page work like the ones in the tabs
document.addEventListener("click", (e) => {
  const t = e.target.closest(".settings-page button");
  if (!t) return;
  // the guide lives on Home: leave Settings first
  if (t.dataset.act === "intro") closeAllPages();
  handleTap(t, e);
});
document.addEventListener("change", (e) => {
  if (e.target.closest?.(".settings-page") && e.target.dataset?.easy !== undefined) {
    D.store.set("session.easyEverywhere", e.target.checked);
    applyPrefs();
    return;
  }
  const key = e.target.closest?.(".settings-page") && e.target.dataset?.pref;
  if (!key) return;
  prefs.set(key, e.target.checked);
  applyPrefs();
  if (key === "feel" && e.target.checked) toast("Feel the page is on. Open any page of notes and touch a line.");
});

// Things set up once. Schedule then only shows them day by day.
function customizeCard() {
  const tt = D.timetable.all();
  const todayCount = tt.filter((c) => c.day === D.isoWeekday(D.today())).length;
  return `<article class="acard">
      <h2 class="ch tiled" style="--tile:#5e5ce6">${I.sliders}<span>Customize</span></h2>
      <p class="muted small">Set up your school week once. Schedule then shows each day's classes and what's on now.</p>
      <button class="tt-card tt-inner" type="button" data-act="week-timetable">
        <span class="tt-ico">${I.ttStack}</span>
        <span class="rl-text"><small class="caps-lav">Weekly timetable</small>
          <b>${tt.length ? (todayCount ? `${plural(todayCount, "class", "classes")} today` : "No classes today") : "Build your school week"}</b>
          <small>${tt.length ? "Subject colours and rooms stay easy to scan." : "Add class times and rooms once, then see every day at a glance."}</small></span>
        ${I.chev}
      </button>
    </article>`;
}

function openWeekTimetable() {
  const tt = D.timetable.all();
  const lessons = lessonNumbers(tt);
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  openList("Weekly timetable", tt.length ? `
    ${names.map((n, i) => {
      const day = tt.filter((c) => c.day === i + 1).sort((a, b) => a.start - b.start);
      return `<h3 class="ls-h">${n}${i + 1 === D.isoWeekday(D.today()) ? ' <span class="today-tag">Today</span>' : ""}</h3>
        ${day.length ? `<ul class="classes">${day.map((c) => `<li class="lessons" style="--c:${subjectColor(c.subject)}">
          ${lessonBadge(lessons.get(c.id))}
          <span class="time">${D.minutesToClock(c.start)}<small>${D.minutesToClock(c.end)}</small></span>
          <span class="subj"><b>${esc(c.subject)}</b>${c.room ? `<small>${esc(room(c.room))}</small>` : ""}</span></li>`).join("")}</ul>` : `<p class="muted small">No classes.</p>`}`;
    }).join("")}
    <button class="btn purple" type="button" data-act="timetable">${I.calPlus}<span>Edit timetable</span></button>`
    : `<p class="muted">Add your classes once, and Session shows the next one on Home with a two-minute warm-up.</p>
    <button class="btn purple" type="button" data-act="timetable">${I.calPlus}<span>Add your weekly timetable</span></button>`);
}


function openAddItem(kind = "task") {
  $("#item-form").reset();
  $(`#item-form input[name="kind"][value="${kind}"]`).checked = true;
  $("#item-date").value = selectedDay >= D.today() ? selectedDay : D.today();
  fillSubjects();
  openSheet("#item-sheet");
  if (matchMedia("(pointer: fine)").matches) $("#item-name").focus();
}

// subject suggestions: the app's subjects plus any she has used
function fillSubjects() {
  const used = [...D.tasks.all(), ...D.tests.all(), ...D.timetable.all(), ...D.library.all()].map((t) => t.subject).filter(Boolean);
  const names = [...new Set([...D.SUBJECTS.map((s) => s.name), ...used])];
  const html = names.map((s) => `<option value="${esc(s)}">`).join("");
  $("#subjects").innerHTML = html;
  $("#subject-list").innerHTML = html;
}

// ---------- timetable editor ----------
let ttDay = Math.min(5, D.isoWeekday(D.today()));
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri"];

function renderTimetableSheet() {
  $("#tt-days").innerHTML = DAY_NAMES.map((n, i) => `<label><input type="radio" name="ttday" value="${i + 1}" ${ttDay === i + 1 ? "checked" : ""}><span>${n}</span></label>`).join("");
  const classes = D.timetable.all().filter((c) => c.day === ttDay).sort((a, b) => a.start - b.start);
  $("#tt-list").innerHTML = classes.length
    ? classes.map((c) => `<li class="item"><span class="note-ico" aria-hidden="true">${D.subjectInfo(c.subject).emoji}</span>
        <div class="item-text"><b>${esc(c.subject)}</b><small>${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)}${c.room ? ` · ${esc(room(c.room))}` : ""}</small></div>
        <button class="more" type="button" data-del-class="${c.id}" aria-label="Delete ${esc(c.subject)}">✕</button></li>`).join("")
    : `<li class="empty">No classes on ${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][ttDay - 1]} yet.</li>`;
  const last = classes[classes.length - 1];
  if (last) {
    $("#tt-start").value = D.minutesToClock(last.end + 10);
    $("#tt-end").value = D.minutesToClock(last.end + 55);
  }
  $("#tt-clear").hidden = !D.timetable.all().length;
}

function openTimetable() {
  fillSubjects();
  renderTimetableSheet();
  openSheet("#tt-sheet");
}

$("#tt-sheet").addEventListener("change", (e) => {
  if (e.target.name === "ttday") { ttDay = Number(e.target.value); renderTimetableSheet(); }
});
$("#tt-sheet").addEventListener("click", (e) => {
  if (e.target === $("#tt-sheet")) { closeSheets(); render(); return; }
  if (e.target.closest("[data-close-sheet]")) { render(); return; }
  const del = e.target.closest("[data-del-class]")?.dataset.delClass;
  if (del) { D.timetable.remove(del); renderTimetableSheet(); }
});
$("#tt-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const start = D.clockToMinutes($("#tt-start").value);
  const end = D.clockToMinutes($("#tt-end").value);
  const subject = $("#tt-subject").value.trim();
  if (!subject || end <= start) { toast("Check the times: a class has to end after it starts."); return; }
  D.timetable.add({ id: D.uid(), day: ttDay, start, end, subject, room: $("#tt-room").value.trim() });
  $("#tt-subject").value = "";
  $("#tt-room").value = "";
  renderTimetableSheet();
  toast(`${subject} added to ${["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][ttDay - 1]}.`);
});
$("#tt-sample").addEventListener("click", () => {
  if (D.timetable.all().length && !confirm("Replace your timetable with the sample one (Year 10)?")) return;
  D.timetable.save(D.sampleTimetable());
  renderTimetableSheet();
  toast("Sample timetable loaded.");
});
$("#tt-clear").addEventListener("click", () => {
  if (!confirm("Delete every class in your timetable?")) return;
  D.timetable.save([]);
  renderTimetableSheet();
});

// ---------- two-minute warm-up before a class or test ----------
// try first, then read: two quick questions, then the three ideas from your notes
let warm = null;
function openWarmup(subject, when, date) {
  const note = D.notesFor(subject);
  if (!note) { openNotes(); return; }
  const lines = linesOf(note.text);
  const d = E.distill(lines);
  const questions = d.prompts.filter(E.canCheck).slice(0, 2);
  warm = { subject, date, questions, answered: 0 };
  $("#wu-title").textContent = `Warm up for ${subject}`;
  $("#wu-when").textContent = when || "";
  $("#wu-questions").innerHTML = questions.length ? `
    <p class="wu-step"><span>1</span>What do you remember?</p>
    <p class="hint left">Try first, then read. Trying to remember makes the reading stick.</p>
    ${questions.map((q, i) => `<form class="wu-q" data-q="${i}" autocomplete="off">
      <p class="quiz-q">${esc(q.question).replace("_____", '<span class="blank">_____</span>')}</p>
      <div class="quiz-form"><input class="text-in" placeholder="Missing word" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <button class="btn primary small" type="submit">Check</button></div><p class="wu-result"></p></form>`).join("")}
    <button class="link-btn" type="button" id="wu-show">I don’t remember, show me</button>` : "";
  $("#wu-ideas").innerHTML = `
    <p class="wu-step"><span>${questions.length ? 2 : 1}</span>The ${d.vocabulary ? "words" : "three ideas"} from your notes</p>
    <p class="hint left">From <i>${esc(note.title)}</i></p>
    <ol class="ideas">${d.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("")}</ol>`;
  $("#wu-ideas").hidden = questions.length > 0;
  $("#warmup").hidden = false;
  $("#warmup").scrollTop = 0;
}

$("#warmup").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.target.closest(".wu-q");
  if (!form || form.dataset.done) return;
  const q = warm.questions[Number(form.dataset.q)];
  const typed = form.querySelector("input").value.trim();
  const ok = typed && E.isCorrect(typed, q.answer);
  form.dataset.done = "1";
  form.querySelector("input").disabled = true;
  form.querySelector("button").disabled = true;
  const r = form.querySelector(".wu-result");
  r.textContent = ok ? `✓ Right: ${q.answer}` : `It’s ${q.answer}`;
  r.className = `wu-result ${ok ? "good" : "miss"}`;
  warm.answered += 1;
  if (warm.answered >= warm.questions.length) $("#wu-ideas").hidden = false;
});
$("#warmup").addEventListener("click", (e) => {
  if (e.target.closest("#wu-show")) {
    $$(".wu-q", $("#warmup")).forEach((f, i) => {
      if (f.dataset.done) return;
      f.dataset.done = "1";
      f.querySelector("input").disabled = true;
      f.querySelector("button").disabled = true;
      const r = f.querySelector(".wu-result");
      r.textContent = `It’s ${warm.questions[i].answer}`;
      r.className = "wu-result miss";
    });
    $("#wu-ideas").hidden = false;
    $("#wu-ideas").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }
  if (e.target.closest("#wu-close")) $("#warmup").hidden = true;
  if (e.target.closest("#wu-ready")) {
    D.markWarmedUp(warm.subject, warm.date);
    D.logSession({ seconds: 120, kind: "two-minutes", task: `Warm-up: ${warm.subject}`, subject: warm.subject });
    $("#warmup").hidden = true;
    toast(`Ready for ${warm.subject}. You walk in already thinking about it.`);
    render();
  }
});

// ---------- backup: so nothing she made is lost ----------
async function saveBackup() {
  const backup = D.makeBackup();
  const name = `Session-backup-${D.today()}.json`;
  const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
  D.store.set("session.lastBackup", backup.saved);
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Session backup" });
      toast("Backup ready. Keep it in Files or iCloud Drive.");
      render();
      return;
    }
  } catch (err) {
    if (err?.name === "AbortError") return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast("Backup saved to your downloads.");
  render();
}

$("#restore-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text());
    const when = backup.saved ? new Date(backup.saved).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "an earlier day";
    if (!confirm(`Replace everything on this device with the backup from ${when}?`)) return;
    D.restoreBackup(backup);
    location.reload();
  } catch {
    toast("That file isn’t a Session backup.");
  }
});

$("#item-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const kind = $('#item-form input[name="kind"]:checked').value;
  const title = $("#item-name").value.trim();
  const subject = $("#item-subject").value.trim();
  const date = $("#item-date").value || D.today();
  if (!title) return;
  if (kind === "test") D.tests.add({ id: D.uid(), title, subject, date });
  else D.tasks.add({ id: D.uid(), title, subject, due: date, done: false });
  closeSheets();
  toast(kind === "test" ? "Test added. Warm-ups will show up on Home." : "Added to your schedule.");
  render();
});

// ======================================================================
// COACH
// ======================================================================
const coach = {
  get material() { return D.store.get("session.coachMaterial", null); },
  set material(v) { D.store.set("session.coachMaterial", v); },
  get messages() { return D.store.get("session.coachChat", []); },
  set messages(v) { D.store.set("session.coachChat", v.slice(-30)); },
  quiz: null,
  pendingTool: null,
  chatId: null,  // the History entry this chat came from, so it's updated, not copied
};

function freshCoachChat() {
  if (!coach.messages.length && !coach.quiz) return;
  archiveChat();
  coach.messages = [];
  coach.quiz = null;
  coach.chatId = null;
}

function materialLines() {
  const m = coach.material;
  if (!m) return null;
  const note = D.library.all().find((n) => n.id === m);
  return note ? { title: note.title, subject: note.subject, lines: linesOf(note.text) } : null;
}


function renderCoach() {
  const el = $("#view-coach");
  const mat = materialLines();
  const msgs = coach.messages;
  const started = msgs.length > 0 || !!coach.quiz;
  // "Knows your 5 notes, 3 tasks and 2 tests." (contextLine in the app)
  const counts = [[D.library.all().length, "note"], [D.tasks.all().filter((t) => !t.done).length, "task"], [D.tests.all().filter((t) => t.date >= D.today()).length, "test"]]
    .filter(([n]) => n > 0).map(([n, w]) => `${n} ${w}${n === 1 ? "" : "s"}`);
  const knows = counts.length ? `Knows your ${counts.length > 1 ? `${counts.slice(0, -1).join(", ")} and ${counts[counts.length - 1]}` : counts[0]}. ` : "";
  const tile = (attr, icon, title, sub, color) => `<button class="cs-tile" type="button" ${attr} style="--tc:${color}"><span class="cs-ico">${icon}</span><span class="cs-tt"><b>${title}</b><small>${sub}</small></span></button>`;
  // a living hello, by the time of day
  const hour = new Date().getHours();
  const greeting = hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  // the one most useful thing to do now (pick in the app): a test that's close, cards that are back, the latest notes
  const nextTest = D.tests.all().filter((t) => t.date >= D.today() && D.daysBetween(D.today(), t.date) <= 14).sort((a, b) => a.date.localeCompare(b.date))[0];
  const due = D.dueCards().length;
  const latest = D.library.all().filter((n) => (n.text || "").trim()).slice(-1)[0];
  const whenOf = (day) => { const n = D.daysBetween(D.today(), day); return n <= 0 ? "today" : n === 1 ? "tomorrow" : n < 7 ? `on ${D.weekdayLong(day)}` : `on ${D.niceDate(day)}`; };
  const pick = nextTest ? { kind: "test", color: "#ff9f0a", icon: I.calendar, title: `${nextTest.title} is ${whenOf(nextTest.date)}`, detail: "A few short sessions before it, so nothing piles up.", button: "Plan for it" }
    : due ? { kind: "cards", color: "#ff6fa0", icon: I.talk, title: `${due} ${due === 1 ? "card is" : "cards are"} back today`, detail: "Explain them out loud: the quickest way to make them stay.", button: "Talk it through" }
    : latest && !mat ? { kind: "note", color: "#7ab8e6", icon: I.books, title: `Pick up “${latest.title}”`, detail: "The ideas that matter in it, explained simply.", button: "Explain it", id: latest.id }
    : null;
  el.innerHTML = `
    <header class="coach-head">
      <span class="coach-orb" aria-hidden="true">${I.sparkles}</span>
      <div><h1 class="coach-title" tabindex="-1">Study Coach</h1><p class="on-dev">${I.lock}<span>On device</span></p></div>
      <div class="coach-btns">
        ${a11yButton("coach")}
        <button class="round-btn glassy" type="button" data-act="coach-new" aria-label="New conversation">${I.compose}</button>
        <button class="round-btn glassy" type="button" data-act="coach-history" aria-label="Coach history">${I.history}</button>
        <button class="round-btn glassy" type="button" data-act="coach-more" aria-label="More">${I.dots}</button>
      </div>
    </header>

    ${started ? "" : `<section class="coach-start">
      <div class="cs-hero">
        <span class="cs-orb" aria-hidden="true"><i></i></span>
        <h2 class="cs-title">${greeting}</h2>
        <p class="cs-ask">What shall we work on?</p>
        <p class="cs-context">${I.lock}<span>${knows}Nothing leaves this device.</span></p>
      </div>
      ${pick ? `<article class="cs-pick" style="--pc:${pick.color}">
        <p class="cs-pick-caps">${I.spark4}<span>Picked for you</span></p>
        <div class="cs-pick-row"><span class="cs-pick-ico">${pick.icon}</span>
          <span><b>${esc(pick.title)}</b><small>${esc(pick.detail)}</small></span></div>
        <button class="cs-pick-btn" type="button" data-act="coach-pick" data-pick-kind="${pick.kind}" ${pick.id ? `data-pick-id="${pick.id}"` : ""}><span>${esc(pick.button)}</span>${I.chevRight}</button>
      </article>` : ""}
      <button class="cs-notes ${mat ? "on" : ""}" type="button" data-act="coach-notes" aria-label="${mat ? `Your notes: ${esc(mat.title)}. Change` : "Choose your notes, a photo or a file"}">
        <span class="cs-nico">${mat ? I.books : I.docPlus}</span>
        <span class="cs-ntext"><small>Your notes</small><b>${mat ? esc(mat.title) : "Choose notes, a photo or a file"}</b></span>
        <em>${mat ? "Change" : "Choose"}</em></button>
      <div class="cs-grid">
        ${tile('data-tool="quiz"', I.qmark, "Quiz me", "One question at a time", "#ff9f0a")}
        ${tile('data-tool="explain"', I.bulb, "Explain", "The ideas that matter, simply", "#ffd60a")}
        ${tile('data-tool="outline"', I.listIcon, "Outline", "Main points and examples", "#7ab8e6")}
        ${tile('data-act="talk"', I.talk, "Talk it through", "Explain it out loud", "#ff6fa0")}
      </div>
      <button class="cs-more" type="button" data-act="coach-tools">${I.dots}<span>More ways to study</span></button>
    </section>`}

    <div class="chat" id="chat" aria-live="polite">
      ${msgs.map(messageHtml).join("")}
      ${coach.quiz ? quizHtml() : ""}
    </div>

    ${started ? `<div class="coach-chips" role="group" aria-label="Study tools">
      <button class="cchip ${mat ? "on" : ""}" type="button" data-act="coach-notes">${mat ? I.books : I.clip}<span>${mat ? esc(mat.title) : "Choose notes"}</span></button>
      <button class="cchip" type="button" data-tool="quiz">${I.qmark}<span>Quiz me</span></button>
      <button class="cchip" type="button" data-tool="explain">${I.bulb}<span>Explain</span></button>
      <button class="cchip" type="button" data-tool="outline">${I.listIcon}<span>Outline</span></button>
      <button class="cchip" type="button" data-act="coach-tools">${I.dots}<span>More</span></button>
    </div>` : ""}

    <form class="ask2" id="ask-form" autocomplete="off">
      <label class="sr-only" for="ask-input">Ask about your notes</label>
      <input id="ask-input" maxlength="200" placeholder="${started ? "Ask about your notes…" : "Or ask anything…"}" enterkeyhint="send">
      <button class="round-btn glassy ask-mic ${askDictation.on ? "live" : ""}" type="button" data-act="ask-mic" aria-label="${askDictation.on ? "Stop listening" : "Say it instead of typing"}">${askDictation.on ? I.stopSq : I.mic}</button>
      <button class="round-btn glassy send2" type="submit" aria-label="Send">${I.up}</button>
    </form>`;
  if (msgs.length || coach.quiz) $("#chat").lastElementChild?.scrollIntoView({ block: "nearest" });
}

function messageHtml(m, i) {
  if (m.role === "me") return `<div class="bubble-me">${esc(m.text)}</div>`;
  return `<div class="bubble-coach ${m.fresh ? "fresh" : ""}" data-msg="${i}">${m.html}
    <button class="read-btn" type="button" data-read-msg="${i}" ${speech.ok ? "" : "hidden"}><span>🔊 Read it to me</span></button></div>`;
}

// The microphone next to the Coach's field, like dictation in a chat app:
// what's said is written into the field, to check and send. Where the browser
// can't recognise speech (an iPhone home-screen app), the keyboard opens and
// its own microphone does it.
const askDictation = { on: false };
function toggleAskDictation() {
  const input = $("#ask-input");
  if (!input) return;
  if (askDictation.on) { listener.stop(); return; }
  if (!canListen() || sessionStorage.getItem("session.speechUnavailable") === "1") {
    input.focus();
    toast("Tap the microphone on your keyboard and say it.");
    return;
  }
  haptic();
  const base = input.value.trim();
  const show = (text) => { const field = $("#ask-input"); if (field) field.value = [base, text].filter(Boolean).join(" "); };
  const mark = (on) => {
    askDictation.on = on;
    const b = $(".ask-mic");
    if (!b) return;
    b.classList.toggle("live", on);
    b.innerHTML = on ? I.stopSq : I.mic;
    b.setAttribute("aria-label", on ? "Stop listening" : "Say it instead of typing");
  };
  listener.start("en", {
    onState: mark,
    onUpdate: show,
    onResult: (guesses) => { if (guesses[0]) show(guesses[0]); },
    onProblem: (kind) => {
      mark(false);
      if (kind === "unheard") { toast("I didn’t hear anything. Tap the microphone and try again."); return; }
      sessionStorage.setItem("session.speechUnavailable", "1");
      $("#ask-input")?.focus();
      toast("Speaking doesn’t work in this browser. Tap the microphone on your keyboard and say it.");
    },
  });
}

function say(me, html) {
  const msgs = coach.messages.map((m) => ({ ...m, fresh: false }));
  if (me) msgs.push({ role: "me", text: me });
  if (html) msgs.push({ role: "coach", html, fresh: true });
  coach.messages = msgs;
  renderCoach();
}

function ideasFor(lines, count) {
  if (E.vocabularyPairs(lines)) return E.distill(lines, count);
  const units = E.sentenceUnits(lines).length;
  return E.distill(lines, Math.min(count, Math.max(1, units)));
}

function pickNotesThen(tool) {
  coach.pendingTool = tool;
  const notes = D.library.all().slice().reverse();
  openList("Choose notes", `
    ${notes.length ? `<ul class="items">${notes.map((n) => `<li class="item pick-row"><span class="subj-ico small" style="--c:${subjectColor(n.subject)}">${subjectIcon(n.subject)}</span>
      <div class="item-text"><b>${esc(n.title)}</b><small>${n.subject ? esc(n.subject) + " · " : ""}${plural(linesOf(n.text).length, "line")}</small></div>
      <button class="chip" type="button" data-pick-note="${n.id}">Use</button></li>`).join("")}</ul>` : `<p class="muted">No notes yet.</p>`}
    <div class="two-btns"><button class="soft-btn" type="button" data-act="coach-photo">${I.photo}<span>Scan a page</span></button>
      <button class="soft-btn" type="button" data-act="coach-file">${I.clip}<span>Open a text file</span></button></div>`);
}

function runTool(tool) {
  if (tool === "talk") { talkItThrough(); return; }
  const mat = materialLines();
  if (!mat) { pickNotesThen(tool); return; }
  coach.quiz = null;
  const { title, lines } = mat;
  const units = E.sentenceUnits(lines).length;
  const words = E.vocabularyPairs(lines);
  const label = { quiz: "Quiz me", outline: "Outline", explain: "Explain", summary: "Summary", terms: "Key terms", exam: "Practice exam", cards: "Flashcards", plan: "Make a plan" }[tool];
  if (!words && units < 2) { say(label, `<p>These notes are a bit short for that. Add a few full sentences and try again.</p>`); return; }

  // a word list: practise the words that don't look like their meaning
  if (words && ["summary", "outline", "explain", "terms"].includes(tool)) {
    const d = E.distill(lines, 3);
    say(label, `<p><b>${esc(title)}</b> is a list of ${words.length} words. Look-alike ones are easy, so start with these ${d.ideas.length}:</p>
      <ol>${d.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("")}</ol>
      <p class="muted">Say each one out loud twice: the word, then what it means. Then try <b>Quiz me</b>.</p>`);
    return;
  }

  if (tool === "summary") {
    const d = ideasFor(lines, units > 9 ? 5 : 3);
    say(label, `<p>The ${d.ideas.length} ideas that matter most in <b>${esc(title)}</b>:</p>
      <ol>${d.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("")}</ol>
      <p class="muted">Everything else on the page supports these. Picked by how much each sentence connects to the rest, and how much it actually says.</p>`);
  }
  if (tool === "outline") {
    const d = ideasFor(lines, units > 9 ? 4 : 3);
    const near = E.strongestNeighbours(lines, d.ideas);
    const ideaLines = new Set(d.ideas.flatMap((i) => i.lineIndices));
    const nextOnPage = (idea) => {
      const after = Math.max(...idea.lineIndices) + 1;
      const i = lines.findIndex((l, k) => k >= after && !ideaLines.has(k) && l.split(/\s+/).length >= 4);
      return i >= 0 ? lines[i] : null;
    };
    say(label, `<p>An outline of <b>${esc(title)}</b>: the main points, each with an example from your page.</p>
      ${d.ideas.map((idea, n) => {
        const example = near[idea.id] || nextOnPage(idea);
        return `<div class="explain"><b>${n + 1}. ${esc(idea.sentence)}</b><p>${example ? `Example: “${esc(example)}”` : "Try giving your own example, out loud."}</p></div>`;
      }).join("")}`);
  }
  if (tool === "explain") {
    const d = ideasFor(lines, 3);
    const units2 = E.sentenceUnits(lines);
    const { weights } = E.textRank(units2);
    const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
    say(label, `<p>The ideas that matter in <b>${esc(title)}</b>, and why:</p>
      ${d.ideas.map((idea, n) => {
        const u = units2.findIndex((x) => same(x.lineIndices, idea.lineIndices));
        const links = u >= 0 ? weights[u].filter((w) => w > 0).length : 0;
        const term = d.prompts[n] && E.canCheck(d.prompts[n]) ? d.prompts[n].answer : null;
        return `<div class="explain"><b>${n + 1}. ${term ? `${esc(term)}: ` : ""}${esc(idea.sentence)}</b>
          <p>${links ? `It connects to ${plural(links, "other line")} on your page, so the rest makes more sense once this one clicks.` : "It carries a fact the rest of the page doesn’t repeat."}</p></div>`;
      }).join("")}
      <p class="muted">Cover the page and explain each one in one sentence. If you get stuck, that’s the one to reread.</p>`);
  }
  if (tool === "terms") {
    const prompts = ideasFor(lines, 8).prompts.filter(E.canCheck);
    say(label, prompts.length ? `<p>Key terms in <b>${esc(title)}</b>:</p>
      <ul class="terms-list">${prompts.map((p) => `<li><b>${esc(p.answer)}</b><span>${esc(p.context)}</span></li>`).join("")}</ul>`
      : "<p>I couldn’t find clear key terms here. Try notes with more facts in them.</p>");
  }
  if (tool === "quiz" || tool === "exam") {
    const prompts = ideasFor(lines, tool === "exam" ? 8 : 5).prompts.filter(E.canCheck);
    if (!prompts.length) { say(label, "<p>I couldn’t find good gaps to quiz you on here. Try notes with more facts in them.</p>"); return; }
    coach.quiz = { prompts, at: 0, right: 0, missed: [], title, lastResult: "", exam: tool === "exam" };
    if (tool === "exam") {
      const note = D.library.all().find((n) => n.id === coach.material);
      savePracticeExam({ subject: note?.subject || "", title: `Practice exam: ${title}`, source: title, questions: prompts });
    }
    say(label, tool === "exam"
      ? `<p>A practice exam on <b>${esc(title)}</b>: ${plural(prompts.length, "question")}, no hints. You get a score at the end.</p>`
      : `<p>One question at a time from <b>${esc(title)}</b>. Type the missing word. Small typos are fine.</p>`);
    setTimeout(() => $("#quiz-input")?.focus({ preventScroll: true }), 50);
  }
  if (tool === "cards") {
    const prompts = ideasFor(lines, 5).prompts.filter(E.canCheck);
    say(label, prompts.length
      ? `<p>${plural(prompts.length, "flashcard")} from <b>${esc(title)}</b>:</p>
        <ul class="card-preview">${prompts.map((p) => `<li>${esc(p.question).replace("_____", `<u>&nbsp;${esc(p.answer)}&nbsp;</u>`)}</li>`).join("")}</ul>
        <button class="btn primary small" type="button" data-save-cards='${esc(JSON.stringify(prompts.map((p) => ({ id: p.id, question: p.question, answer: p.answer, context: p.context }))))}' data-topic="${esc(title)}">Save ${plural(prompts.length, "card")}</button>`
      : "<p>I couldn’t make good cards from these notes. Try notes with more facts in them.</p>");
  }
  if (tool === "plan") {
    const d = ideasFor(lines, 3);
    const test = D.tests.all().filter((t) => t.date > D.today()).sort((a, b) => a.date.localeCompare(b.date))[0];
    const span = test ? Math.max(1, Math.min(6, D.daysBetween(D.today(), test.date) - 1)) : 3;
    const steps = [
      { day: 0, title: `First two minutes: ${title}` },
      { day: Math.min(1, span), title: `Explain idea 1${d.ideas.length > 1 ? " and 2" : ""} of ${title} out loud` },
      { day: Math.min(2, span), title: `Quiz me: ${title}` },
      { day: span, title: `Review your ${title} cards` },
    ].filter((s, i, all) => i === 0 || s.day !== all[i - 1].day || s.title !== all[i - 1].title);
    coach.pendingPlan = steps.map((s) => ({ ...s, due: D.dayString(s.day) }));
    say(label, `<p>${test ? `Your next test is <b>${esc(test.title)}</b> ${D.relativeDay(test.date)}. ` : ""}Here’s a plan in small steps, none longer than a few minutes:</p>
      <ol>${coach.pendingPlan.map((s) => `<li><b>${cap(D.relativeDay(s.due))}:</b> ${esc(s.title)}</li>`).join("")}</ol>
      <button class="btn primary small" type="button" data-act="plan-add">Add to Schedule</button>`);
  }
}

// the suggested questions use what Session knows about your week
function answerSuggestion(q) {
  const due = D.dueCards();
  const tests = D.tests.all().filter((t) => t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date));
  const tasks = D.tasks.all().filter((t) => !t.done).sort((a, b) => a.due.localeCompare(b.due));
  if (/study next/i.test(q)) {
    const steps = [];
    if (due.length) steps.push(`<li><b>Review ${plural(due.length, "card")}</b> first, about ${Math.max(1, Math.round(due.length * 0.3))} min. They’re about to fade.</li>`);
    const cls = upcomingClasses().find((c) => D.notesFor(c.subject) && !D.warmedUp(c.subject, c.date));
    if (cls) steps.push(`<li><b>Warm up for ${esc(cls.subject)}</b> (${esc(/^(Today|Tomorrow|Starts|On now)/.test(cls.when) ? cls.when.charAt(0).toLowerCase() + cls.when.slice(1) : cls.when)}): two minutes with your notes.</li>`);
    if (tests[0]) steps.push(`<li><b>${esc(tests[0].title)}</b> is ${D.relativeDay(tests[0].date)}. One small step on it today beats a long night later.</li>`);
    if (!steps.length && tasks[0]) steps.push(`<li><b>${esc(tasks[0].title)}</b>, due ${D.relativeDay(tasks[0].due)}.</li>`);
    return steps.length ? `<p>Here’s what I’d do, in this order:</p><ol>${steps.join("")}</ol>
      ${due.length ? `<button class="btn primary small" type="button" data-act="review">Review now</button>` : ""}`
      : "<p>Nothing is due. Pick any notes and try <b>Quiz me</b>, or take the day off. You’ve earned it.</p>";
  }
  if (/deadline/i.test(q)) {
    const items = [...tests.map((t) => ({ ...t, kind: "test" })), ...tasks.filter((t) => t.due >= D.today()).map((t) => ({ ...t, date: t.due, kind: "task" }))]
      .sort((a, b) => a.date.localeCompare(b.date));
    const late = tasks.filter((t) => t.due < D.today());
    if (!items.length && !late.length) return "<p>No deadlines coming up. Add tests and tasks in Schedule and I’ll keep an eye on them.</p>";
    return `${late.length ? `<p><b>${plural(late.length, "task")} slipped past ${late.length === 1 ? "its" : "their"} date.</b> Move ${late.length === 1 ? "it" : "them"} to today on Home, so nothing gets lost.</p>` : ""}
      ${items[0] ? `<p>The one that needs attention: <b>${esc(items[0].title)}</b>, ${countdown(items[0].date, items[0].time)} away.</p>
      <p class="muted">Two minutes on it today is enough to start. Try <b>Make a plan</b> with your notes for it.</p>` : ""}`;
  }
  const w = weekStats();
  return `<p>This week you focused for <b>${w.minutes} minutes</b> across ${plural(w.sessions, "session")}${w.parked ? `, and parked ${plural(w.parked, "distraction")} instead of following them` : ""}.</p>
    <p class="muted">Open <b>Your week</b> on Home to see it as a story.</p>`;
}

function openCoachHistory() {
  const history = D.store.get("session.coachHistory", []);
  openList("Coach History", history.length ? `<ul class="items">${history.slice().reverse().map((h) => `<li class="item">
      <span class="note-ico">💬</span><div class="item-text"><b>${esc(h.title)}</b><small>${new Date(h.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${plural(h.messages.length, "message")}</small></div>
      <button class="chip" type="button" data-open-chat="${h.id}">Open</button></li>`).join("")}</ul>
      <p class="muted small">Your Study Coach conversations are saved privately on this device.</p>`
    : `<p class="muted">No earlier conversations yet. Tap the pencil to start a new one; this one is kept here.</p>`);
}

function archiveChat() {
  const msgs = coach.messages;
  if (!msgs.length) return;
  const first = msgs.find((m) => m.role === "me");
  const history = D.store.get("session.coachHistory", []);
  const entry = { at: new Date().toISOString(), title: materialLines()?.title || first?.text || "Conversation", messages: msgs.map((m) => ({ ...m, fresh: false })) };
  // a chat reopened from History goes back to its place, with what was added
  const was = coach.chatId ? history.findIndex((h) => h.id === coach.chatId) : -1;
  if (was >= 0) history.splice(was, 1);
  history.push({ id: coach.chatId || D.uid(), ...entry });
  D.store.set("session.coachHistory", history.slice(-12));
}

// a text file becomes notes (PDFs and Word files need the app; paste their text instead)
$("#coach-file").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  if (!/\.(txt|md|text)$/i.test(file.name) && !file.type.startsWith("text/")) {
    toast("Open a plain text file (.txt). For a PDF, copy its text and paste it.");
    return;
  }
  const lines = linesOf((await file.text()).slice(0, 8000));
  if (lines.length < 2) { toast("That file is too short to work with."); return; }
  const title = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
  const note = D.addToLibrary(title, lines);
  D.library.update(note.id, { file: true });  // counts as a file in Coach, like the app's materials
  coach.material = note.id;
  toast(`“${title}” added to your notes.`);
  render("coach");
  if (coach.pendingTool) { const t = coach.pendingTool; coach.pendingTool = null; runTool(t); }
});

// a small, honest coach for typed questions: friendly small talk, then a search of your notes
function answerQuestion(text) {
  const q = text.toLowerCase().trim();
  if (/^(hi|hello|hey|szia|sziasztok|helló|hello there|yo)\b/.test(q)) return "<p>Hi! 👋 Ready when you are. Pick a tool above, or ask me something about your notes.</p>";
  if (/(thank|thanks|köszi|köszönöm)/.test(q)) return "<p>You’re welcome! Two more minutes tomorrow and it sticks.</p>";
  if (/how are you|hogy vagy/.test(q)) return "<p>I’m good, thanks for asking! More importantly: how’s your studying going? One small step is enough.</p>";
  if (/(can'?t|cannot) (start|focus)|procrastinat|nincs kedvem/.test(q)) {
    return "<p>That’s normal. It just looks too big. Open <b>The First Two Minutes</b> on Home: one page, three ideas, one tiny step.</p>";
  }
  if (/study next|what should i (study|do)|deadline|my week|this week/.test(q)) return answerSuggestion(text);
  const mat = materialLines();
  if (!mat) return "<p>Pick some notes first, then ask me anything about them.</p>";
  const found = E.bestSentences(mat.lines, text, 2);
  if (!found.length) return `<p>I couldn’t find that in <b>${esc(mat.title)}</b>. Try other words, or pick different notes.</p>`;
  return `<p>From your notes on <b>${esc(mat.title)}</b>:</p>${found.map((s) => `<blockquote>${esc(s)}</blockquote>`).join("")}
    <p class="muted">That’s what your page says. I only use your notes, so check your book if something’s missing.</p>`;
}

function quizHtml() {
  const z = coach.quiz;
  if (z.at >= z.prompts.length) {
    const pct = Math.round((z.right / z.prompts.length) * 100);
    return `<div class="bubble-coach fresh quiz-end">${z.lastResult}<p>${z.exam ? `<b>${pct}%</b> on your practice exam: ` : ""}<b>${z.right} of ${z.prompts.length}</b> right${z.right === z.prompts.length ? ". All of them!" : "."}</p>
      ${z.missed.length ? `<button class="btn primary small" type="button" data-act="quiz-save">Save the ${plural(z.missed.length, "missed one")} as cards</button>` : ""}
      <button class="link-btn" type="button" data-act="quiz-close">Done</button></div>`;
  }
  const p = z.prompts[z.at];
  return `<div class="bubble-coach quiz fresh">
    ${z.lastResult}
    <p class="caps">Question ${z.at + 1} of ${z.prompts.length}</p>
    <p class="quiz-q">${esc(p.question).replace("_____", '<span class="blank">_____</span>')}</p>
    <form class="quiz-form" id="quiz-form" autocomplete="off">
      <input class="text-in" id="quiz-input" placeholder="Missing word" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <button class="btn primary small" type="submit">Check</button>
    </form>
    <button class="link-btn" type="button" data-act="quiz-skip">I don’t remember, show me</button>
    <button class="link-btn quiet" type="button" data-act="quiz-close">Stop quiz</button>
  </div>`;
}

function quizAnswer(typed) {
  const z = coach.quiz;
  const p = z.prompts[z.at];
  const ok = typed !== null && E.isCorrect(typed, p.answer);
  if (ok) z.right += 1;
  else z.missed.push(p);
  z.lastResult = ok
    ? `<p class="good">✓ Correct: <b>${esc(p.answer)}</b>.</p>`
    : `<p class="miss">${typed ? `Not quite. You typed “${esc(typed)}”.` : "Here it is."} The answer is <b>${esc(p.answer)}</b>.</p>`;
  z.at += 1;
  renderCoach();
  setTimeout(() => $("#quiz-input")?.focus({ preventScroll: true }), 50);
}

// ======================================================================
// PROGRESS
// ======================================================================
function weekStats() {
  const days = D.weekDays();
  const entries = D.log.all();
  const perDay = days.map((d) => Math.round(entries.filter((e) => e.day === d).reduce((s, e) => s + (e.seconds || 0), 0) / 60));
  const weekEntries = entries.filter((e) => days.includes(e.day));
  const revs = D.reviews.all().filter((r) => days.includes(r.day));
  const right = revs.reduce((s, r) => s + r.right, 0);
  const total = revs.reduce((s, r) => s + r.total, 0);
  return {
    days, perDay,
    minutes: perDay.reduce((a, b) => a + b, 0),
    sessions: weekEntries.length,
    activeDays: days.filter((d) => entries.some((e) => e.day === d)).length,
    parked: weekEntries.reduce((s, e) => s + (e.parked || 0), 0),
    accuracy: total ? Math.round((right / total) * 100) : null,
  };
}

// ---------- settings that change how the page behaves ----------
const prefs = {
  get: (k, d) => D.store.get(`session.pref.${k}`, d),
  set: (k, v) => D.store.set(`session.pref.${k}`, v),
};
export function applyPrefs() {
  document.body.classList.toggle("easy", !!D.store.get("session.easyEverywhere", false));
  document.body.classList.toggle("calm", !!prefs.get("calm", false));
  document.body.dataset.feel = prefs.get("feel", false) ? "on" : "off";
  document.body.classList.toggle("a11y-on", document.body.classList.contains("easy") || document.body.classList.contains("calm") || document.body.dataset.feel === "on");
}

function sundayWeek() {
  const now = new Date();
  return Array.from({ length: 7 }, (_, i) => D.dayString(i - now.getDay()));
}

function trendSvg(days, hours) {
  const W = 340, H = 190, L = 4, R = 300, T = 10, B = 160;
  const top = Math.max(0.04, ...hours) * 1.15;
  const step = top / 4;
  const x = (i) => L + 18 + (i * (R - L - 36)) / 6;
  const y = (h) => B - (h / top) * (B - T);
  const pts = hours.map((h, i) => `${x(i).toFixed(1)},${y(h).toFixed(1)}`);
  const ticks = [0, 1, 2, 3, 4].map((k) => {
    const v = step * k;
    return `<line class="grid" x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}"/><text class="yl" x="${R + 8}" y="${y(v) + 4}">${v >= 1 ? v.toFixed(1) : v === 0 ? "0" : v.toFixed(2)}</text>`;
  }).join("");
  return `<svg class="trend" viewBox="0 0 ${W} ${H}" role="img" aria-label="Focused hours: ${days.map((d, i) => `${D.weekdayShort(d)} ${hours[i].toFixed(1)}`).join(", ")}">
    ${ticks}
    ${days.map((d, i) => `<line class="vgrid" x1="${x(i)}" x2="${x(i)}" y1="${T}" y2="${B + 18}"/><text class="xl" x="${x(i)}" y="${H - 4}" text-anchor="middle">${D.weekdayShort(d)}</text>`).join("")}
    <path class="area" d="M${x(0)},${B} L${pts.join(" L")} L${x(6)},${B} Z"/>
    <polyline class="line" points="${pts.join(" ")}"/>
  </svg>`;
}

const journalTime = (e) => {
  const when = e.at ? new Date(e.at) : D.toDate(e.day);
  const date = when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return e.at ? `${date} at ${when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}` : date;
};

function renderProgress() {
  const el = $("#view-progress");
  const goal = D.settings.goal();
  const minsToday = D.minutesOn(D.today());
  const logs = D.log.all();
  const todayTasks = D.tasks.all().filter((t) => t.due === D.today());
  // like the app: the overview, Weekly Review and Trend count the focus you did
  // (the app's counters and DailyProgress), not the sample week's made-up log
  const own = logs.filter((e) => !e.sample);
  const ownMinutes = Math.round(own.reduce((s, e) => s + (e.seconds || 0), 0) / 60);
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => D.dayString(-n));  // the last seven days, ending today
  const perDay = days.map((d) => own.filter((e) => e.day === d).reduce((s, e) => s + (e.seconds || 0), 0) / 60);
  const maxDay = Math.max(...perDay, 1);
  // the journal reads the whole log, last seven days (StudyJournalCard)
  const weekLogs = logs.filter((e) => e.day > D.dayString(-7));
  const weekMin = Math.round(weekLogs.reduce((s, e) => s + (e.seconds || 0), 0) / 60);
  const calmer = weekLogs.filter((e) => (e.stressAfter ?? 0) < (e.stressBefore ?? 0)).length;
  const recent = logs.slice().sort((a, b) => (b.at || b.day).localeCompare(a.at || a.day)).slice(0, 3);
  const fmt = (m) => (m % 60 === 0 ? `${m / 60}h` : m > 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
  // last week's story, waiting to be watched once
  const story = pendingWeekStory();

  el.innerHTML = `
    <header class="tab-head with-a11y">
      ${a11yButton()}
      <p class="tab-caps" style="--tc:#30d158">Progress</p>
      <h1 class="big-title" tabindex="-1">See what is actually helping</h1>
      <p class="muted lead">Your focus, your week and what changed, in one place.</p>
    </header>

    <article class="acard metrics3">
      <div><b class="lav2">${ownMinutes}m</b><span>Focused</span></div><i></i>
      <div><b class="lav2">${own.length}</b><span>Sessions</span></div><i></i>
      <div><b class="c-green">${todayTasks.filter((t) => t.done).length}/${todayTasks.length}</b><span>Tasks today</span></div>
    </article>

    ${story ? `<button class="acard week-card lum hw" type="button" data-act="story" aria-label="Your week, new. ${esc(recapLine(story.recap))}. Plays your week as a short story, once">
      <span class="wk-bars">${miniBars(story.recap)}</span>
      <span class="rl-text"><b>Your week<em class="wk-new">NEW</em></b><small>${esc(recapLine(story.recap))}</small></span>
      <span class="wk-play">${I.playCircle}</span>
    </button>` : ""}

    <article class="acard">
      <h2 class="ch tiled" style="--tile:#ff9f0a">${I.target}<span>Daily goal</span></h2>
      <p class="muted">Choose a realistic amount of focused study time for today.</p>
      <div class="goal-row"><b>${goal} minutes (${fmt(goal)})</b>
        <div class="stepper2" role="group" aria-label="Daily goal">
          <button type="button" data-goal="-15" aria-label="Lower the daily goal">−</button><i></i><button type="button" data-goal="15" aria-label="Raise the daily goal">+</button>
        </div></div>
    </article>

    <article class="acard journal-card">
      <div class="card-head"><div><h2 class="ch tiled" style="--tile:#8f67c7">${I.book}<span>Study journal</span></h2>
        <p class="muted">A real record of what you studied, learned, and chose next.</p></div><span class="books">${I.books}</span></div>
      <div class="metrics3 inner">
        <div><b class="mist">${weekMin}m</b><span>This week</span></div><i></i>
        <div><b class="lav2">${weekLogs.length}</b><span>Sessions</span></div><i></i>
        <div><b class="c-green">${calmer}</b><span>Felt calmer</span></div>
      </div>
      ${recent.length ? `<ul class="journal2">${recent.map((e) => `
        <li><span class="check-g">${I.check}</span>
          <span class="j-text"><b>${esc(e.task || e.nextStep || "Focus session")}</b><small>${Math.max(1, Math.round((e.seconds || 0) / 60))} min · ${journalTime(e)}</small></span>
          <span class="brain">${I.brain}</span></li>`).join("")}</ul>`
        : `<button class="btn purple" type="button" data-act="go-focus">${I.play}<span>Complete a focus session</span></button>`}
      <button class="soft-btn wide" type="button" data-act="journal">${I.book}<span>Open full journal</span></button>
    </article>

    <article class="acard">
      <h2 class="ch tiled" style="--tile:#30d158">${I.calendar}<span>Weekly review</span></h2>
      <p class="muted">See where your focused time actually went and choose one adjustment for tomorrow.</p>
      <ul class="wr">${days.map((d, i) => `<li class="${d === D.today() ? "today" : ""}"><span>${D.weekdayShort(d)}</span>
        <i><b style="width:${perDay[i] ? Math.max(4, (perDay[i] / maxDay) * 100) : 0}%"></b></i><em>${(perDay[i] / 60).toFixed(1)}h</em></li>`).join("")}</ul>
    </article>

    <article class="acard">
      <h2 class="ch tiled" style="--tile:#7ab8e6">${I.trend}<span>Your weekly trend</span></h2>
      ${trendSvg(days, perDay.map((m) => m / 60))}
    </article>`;
}

// ---------- one sheet for lists: notes, search, subjects, journal, settings ----------
function openList(title, body, onReady) {
  $("#ls-title").textContent = title;
  $("#ls-body").innerHTML = body;
  $("#list-sheet").hidden = false;
  $("#ls-body").scrollTop = 0;
  onReady?.();
}
const closeList = () => ($("#list-sheet").hidden = true);

function noteRows(notes) {
  return notes.length ? `<ul class="items">${notes.map((n) => `
    <li class="item note-row" style="--c:${subjectColor(n.subject)}">
      <span class="subj-ico small">${subjectIcon(n.subject)}</span>
      <div class="item-text"><b>${esc(n.title)}</b><small>${n.subject ? esc(n.subject) + " · " : ""}${plural(linesOf(n.text).length, "line")} · ${D.relativeDay(n.created)}</small></div>
      <button class="chip" type="button" data-note-two="${n.id}">2 min</button>
      <button class="chip" type="button" data-note-coach="${n.id}">Coach</button>
      <button class="more" type="button" data-del-note="${n.id}" aria-label="Delete ${esc(n.title)}">${I.trash}</button>
    </li>`).join("")}</ul>` : `<p class="muted">No notes yet. Add a page, or scan one with your camera.</p>`;
}

function openNotesList() {
  const notes = D.library.all().slice().reverse();
  openList("Notes", `<button class="btn purple" type="button" data-act="add-notes">${I.plusCircle}<span>New note</span></button>${noteRows(notes)}`);
}

function openSubject(name) {
  const n = D.subjectCounts(name);
  const notes = D.library.all().filter((x) => (x.subject || "").toLowerCase() === name.toLowerCase()).reverse();
  const tasks = D.tasks.all().filter((t) => (t.subject || "").toLowerCase() === name.toLowerCase() && !t.done);
  const due = D.cards.all().filter((c) => (c.subject || "").toLowerCase() === name.toLowerCase() && c.due <= D.today());
  openList(name, `
    <div class="metrics3 inner"><div><b class="lav2">${n.materials}</b><span>Notes</span></div><i></i><div><b class="lav2">${n.reviews}</b><span>Cards</span></div><i></i><div><b class="c-green">${n.tasks}</b><span>Open tasks</span></div></div>
    ${due.length ? `<button class="btn purple" type="button" data-review-subject="${esc(name)}">${I.stack}<span>Review ${plural(due.length, "card")} now</span></button>` : ""}
    <h3 class="ls-h">Notes</h3>${noteRows(notes)}
    <button class="soft-btn wide" type="button" data-add-material="${esc(name)}">${I.docPlus}<span>Add notes for ${esc(name)}</span></button>
    ${tasks.length ? `<h3 class="ls-h">Tasks</h3><ul class="items">${tasks.map(taskRow).join("")}</ul>` : ""}`);
}

function openSearch() {
  openList("Find anything you studied", `
    <label class="search-field">${I.search}<input id="search-input" type="search" placeholder="A topic, subject, task or note" autocomplete="off" enterkeyhint="search"></label>
    <div id="search-results"><p class="muted">Try searching for “Napoleon”, “triangle” or “Physics”.</p></div>`,
    () => { if (matchMedia("(pointer: fine)").matches) $("#search-input").focus(); });
}

function runSearch(q) {
  const query = q.trim().toLowerCase();
  const box = $("#search-results");
  if (query.length < 2) { box.innerHTML = `<p class="muted">Try searching for “Napoleon”, “triangle” or “Physics”.</p>`; return; }
  const has = (t) => String(t || "").toLowerCase().includes(query);
  const notes = D.library.all().filter((n) => has(n.title) || has(n.text) || has(n.subject));
  const cards = D.cards.all().filter((c) => has(c.question) || has(c.answer) || has(c.topic));
  const tasks = D.tasks.all().filter((t) => has(t.title) || has(t.subject));
  const tests = D.tests.all().filter((t) => has(t.title) || has(t.subject));
  const line = (n) => {
    const hit = linesOf(n.text).find((l) => l.toLowerCase().includes(query));
    return hit ? `<small class="hit">“${esc(hit.length > 90 ? hit.slice(0, 90) + "…" : hit)}”</small>` : "";
  };
  if (!notes.length && !cards.length && !tasks.length && !tests.length) {
    box.innerHTML = `<p class="muted">No result for “${esc(q.trim())}”. Try a shorter topic, subject name, or task.</p>`;
    return;
  }
  box.innerHTML = `
    ${notes.length ? `<h3 class="ls-h">Notes</h3><ul class="items">${notes.map((n) => `<li class="item"><span class="subj-ico small" style="--c:${subjectColor(n.subject)}">${subjectIcon(n.subject)}</span>
      <div class="item-text"><b>${esc(n.title)}</b>${line(n)}</div><button class="chip" type="button" data-note-coach="${n.id}">Open</button></li>`).join("")}</ul>` : ""}
    ${cards.length ? `<h3 class="ls-h">Cards</h3><ul class="items">${cards.slice(0, 8).map((c) => `<li class="item"><span class="note-ico">🗂</span>
      <div class="item-text"><b>${esc(c.question).replace("_____", `<u>${esc(c.answer)}</u>`)}</b><small>${esc(c.topic || "")} · back ${D.relativeDay(c.due)}</small></div></li>`).join("")}</ul>` : ""}
    ${tests.length ? `<h3 class="ls-h">Tests</h3><ul class="items">${tests.map(testRow).join("")}</ul>` : ""}
    ${tasks.length ? `<h3 class="ls-h">Tasks</h3><ul class="items">${tasks.map(taskRow).join("")}</ul>` : ""}`;
}

// FeatureTourView: everything SESSION does on one screen, each part one tap
// away, in the same order and words as the app. Two stops need the iPhone
// (Siri, a timetable from a photo); they say so instead of opening.
const TOUR_ICONS = {
  speaker: '<svg viewBox="0 0 24 24"><path class="f" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  test: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17M12 12.5v3M12 17.6h.01"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path class="f" d="M4 13h4v7H4zM10 8h4v12h-4zM16 4h4v16h-4z"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 7v10M21 12h0"/></svg>',
  cards: '<svg viewBox="0 0 24 24"><rect x="3" y="8" width="14" height="12" rx="2.5" class="f"/><path d="M7 5h11a3 3 0 0 1 3 3v8"/></svg>',
  table: '<svg viewBox="0 0 24 24"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15M15 4.5v15"/></svg>',
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2" class="f"/><path class="f" d="M3.5 19c0-3.3 2.5-5.5 5.5-5.5s5.5 2.2 5.5 5.5z"/><path d="M16.5 8.5c1.6.8 2.6 2.4 2.6 4.2M19 6c2.3 1.4 3.6 4 3.3 6.7"/></svg>',
  rescue: '<svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="13" rx="3" class="f"/><path class="cut" d="M12 10.5v6M9 13.5h6"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><path class="f" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path class="cut" d="M9 11.5h6v4.5H9zM10.2 11.5V10a1.8 1.8 0 0 1 3.6 0v1.5"/></svg>',
};
function openTour() {
  const feelOn = prefs.get("feel", false);
  const stop = (icon, color, title, text, action) => `<article class="tour-stop" style="--c:${color}">
      <span class="ts-ico" aria-hidden="true">${icon}</span>
      <div><b>${title}</b><p>${text}</p>${action}</div></article>`;
  const go = (attr, label) => `<button class="ts-btn" type="button" ${attr}>${label}</button>`;
  const iphone = `<em class="ts-only">In the iPhone app</em>`;
  const pillar = (attr, icon, color, title, caption) => `<button class="tp-pillar" type="button" ${attr} style="--c:${color}"><span class="tp-ico">${icon}</span><b>${title}</b><small>${caption}</small></button>`;
  const section = (t) => `<p class="tour-sec">${t}</p>`;
  const page = openPage({
    title: "Everything SESSION does", back: null, sheet: true, className: "rounded tour-page",
    action: { label: "Done", run: (api) => api.close() }, actionLast: true,
    render(body) {
      body.innerHTML = `<div class="ap-wrap tour-wrap">
        <header class="lab-head"><p class="tab-caps" style="--tc:#ccd1fa">SESSION at a glance</p>
          <h2 class="big-title" tabindex="-1">Everything SESSION does</h2>
          <p class="lab-lead">One tap opens each part. Each takes a minute to try, and sample material is ready, so you don’t need your own notes yet.</p>
          ${D.sampleLoaded()
            ? `<p class="tour-sample">${I.checkCircle}<span>Sample week loaded. Remove it any time in Settings.</span></p>`
            : `<button class="btn primary wide" type="button" data-tour-sample>Fill SESSION with a sample week first</button>`}</header>
        <div class="tour-pillars">
          ${pillar('data-tour-tab="focus"', I.timer, "#ccd1fa", "Focus", "One task, one calm timer")}
          ${pillar('data-tour-tab="coach"', I.sparkles, "#b59cf0", "Study Coach", "Ask, outline, quiz, talk it through")}
          ${pillar('data-tour-tab="schedule"', I.calendar, "#7ab8e6", "Schedule", "Tests, classes, your week planned")}
          ${pillar('data-tour-open="notes"', I.notes, "#ff9f0a", "Notes", "Key ideas while you write")}
          ${pillar('data-tour-open="languages"', I.langA, "#fa7366", "Languages", "Spanish, English, German or French")}
          ${pillar('data-tour-tab="progress"', TOUR_ICONS.chart, "#30d158", "Progress", "Your week, as a story")}
        </div>
        ${section("For every student")}
        <article class="acard lum tour-access" style="--acc:#40c8e0">
          <b class="ta-title">${I.access}<span>Accessibility is part of every screen</span></b>
          <p class="muted small">SESSION is made for students who read slowly, can’t see the page well, or can’t sit still for long.</p>
          <ul class="ta-list">
            <li>🔊 Every page can be read out loud, word by word</li>
            <li>👆 Touch a line to hear it: Feel the page</li>
            <li>✍️ Answer by writing, typing or saying it</li>
            <li>🔠 Text grows with your device’s text size</li>
            <li>♿️ Every button has a VoiceOver label</li>
            <li>🐢 Calm motion when movement is too much</li>
          </ul>
          <button class="soft-btn" type="button" data-tour-open="settings">${I.gear}<span>Accessibility settings</span></button>
        </article>
        ${stop(TOUR_ICONS.speaker, "#7ab8e6", "Read to me", "For slow or tired readers: your notes, a photographed page or a coach answer, read out loud while each word lights up. Word lists are read in their own language, then the meaning. Easy reading makes the letters bigger.", go("data-tour-do=read", "Listen to a page"))}
        ${stop(I.hand, "#30c8be", "Feel the page", "For students who can’t see the page well: touch your notes and hear the line under your finger. Key ideas pulse. Off until you turn it on.", go("data-tour-do=feel", feelOn ? "On — try it" : "Turn on and try"))}
        ${section("Start here")}
        ${stop(TOUR_ICONS.test, "#ff9f0a", "Ready by the test", "Write “test Friday” on your page and SESSION notices. Your cards come back so the last review is the day before, and the test joins your deadlines.", go("data-tour-do=intro", "Try it"))}
        ${stop(I.notes, "#ff9f0a", "Notes that find what matters", "Type, dictate or snap the board. While you write, SESSION shows the key ideas, or spots a word list and its language. One tap turns the note into your first two minutes.", go('data-tour-open="notes"', "Open Notes"))}
        ${section("Every day")}
        ${stop(I.langA, "#fa7366", "Learn words", "A path in Spanish, English (for Hungarian speakers), German or French: a two-minute level check first, so the path starts at A1, A2 or B1. Then a few new words a day, said in their own language and checked when you write or say them. Your level grows only with words that stayed. Your own word lists count too.", go('data-tour-open="languages"', "Start learning"))}
        ${stop(I.talk, "#b59cf0", "Talk it through", "Explain your cards out loud. Your study buddy asks, nudges instead of telling, and says what you’ve got. Apple Intelligence where your device has it.", go("data-tour-do=talk", "Try it"))}
        ${stop(TOUR_ICONS.chart, "#7ab8e6", "Your week, as a story", "Every Sunday evening it waits on Progress: how often you started, how two minutes grew, how it felt, what stayed and which test is next. It plays by itself, and you can share it as a picture. Load the sample week first to see a full one.", go("data-tour-do=week", "Play my week"))}
        ${stop(TOUR_ICONS.wave, "#5e5ce6", "Ask Siri when you’re stuck", "Say “I can’t get started with SESSION” and the first two minutes open. It’s in Spotlight, Shortcuts and Control Center too.", iphone)}
        ${section("More in SESSION")}
        ${stop(TOUR_ICONS.cards, "#7ab8e6", "Cards that come back", "They return just before you’d forget them. Write or type the missing word and it’s checked on this device — missed ones come back tomorrow.", go("data-tour-do=review", "Open"))}
        ${stop(TOUR_ICONS.table, "#30c8be", "Timetable from a photo", "Snap your timetable once. SESSION shows what’s on now and what’s next.", iphone)}
        ${stop(I.bolt, "#ffd60a", "Warm up before class", "Two minutes before Physics: two questions, then the three ideas from your own Physics notes. Shows up with today’s classes on Schedule once your timetable is in.", go('data-tour-tab="schedule"', "See it on Schedule"))}
        ${stop(TOUR_ICONS.people, "#ff9f0a", "Teach it back", "Explain a topic as if to a 12-year-old. SESSION shows what your explanation is missing.", go("data-tour-do=teach", "Try it"))}
        ${stop(TOUR_ICONS.rescue, "#ff6b60", "Exam Rescue", "A test tomorrow? Turn the hours you have left into a realistic plan.", go("data-tour-do=rescue", "Try it"))}
        ${stop(I.calendar, "#8e8cd8", "Deadlines and exams", "Add a test once. SESSION counts down to it and asks how it went afterwards.", go('data-tour-tab="schedule"', "Open"))}
        <p class="tour-foot">${TOUR_ICONS.lock}<span>Everything runs on this device. No account, no internet needed.</span></p>
      </div>`;
    },
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (d.tourSample !== undefined) { D.loadSampleWeek(); haptic(30); page.rerender(); render(); return; }
    if (d.tourTab) { closeAllPages(); select(d.tourTab); return; }
    if (d.tourOpen) {
      closeAllPages();
      ({ notes: openNotesPage, languages: openLanguages, settings: openSettings })[d.tourOpen]?.();
      return;
    }
    switch (d.tourDo) {
      case "read": {
        const note = D.library.all().filter((n) => linesOf(n.text || "").length >= 3).slice(-1)[0];
        if (note) { const lines = linesOf(note.text); openReadToMe(note.title || null, lines); }
        break;
      }
      case "feel": prefs.set("feel", true); applyPrefs(); closeAllPages(); startIntro(); break;
      case "intro": closeAllPages(); startIntro(); break;
      case "talk": closeAllPages(); select("coach"); talkItThrough(); break;
      case "week": closeAllPages(); select("progress"); $("#view-progress [data-act='story']")?.click(); break;
      case "review": closeAllPages(); openReview(); break;
      case "teach": openTeachBack(); break;
      case "rescue": openExamRescue(); break;
    }
  });
}

function openJournal() {
  const logs = D.log.all().slice().reverse();
  const winList = D.wins.all().slice().reverse();
  openList("Study Journal", `
    <p class="caps-lav">Your victory vault</p>
    <form class="win-form" id="win-form" autocomplete="off">
      <input class="text-in" id="win-input" maxlength="100" placeholder="Something you’re proud of, big or small" enterkeyhint="done">
      <button class="btn primary small" type="submit">Save this win</button>
    </form>
    ${winList.length ? `<ul class="items">${winList.map((v) => `<li class="item"><span class="note-ico">🏆</span><div class="item-text"><b>${esc(v.text)}</b><small>${D.relativeDay(v.day)}</small></div>
      <button class="more" type="button" data-del-win="${v.id}" aria-label="Delete this win">${I.trash}</button></li>`).join("")}</ul>` : `<p class="muted small">Keep the evidence. On a hard day, this list is proof you can do it.</p>`}
    <p class="caps-lav">Your learning trail</p>
    ${logs.length ? `<ul class="journal">${logs.map((j) => `<li><small>${journalTime(j)} · ${esc(j.task || "Focus")} · ${Math.max(1, Math.round((j.seconds || 0) / 60))} min${j.mood ? " · " + MOODS[j.mood - 1] : ""}</small>
      ${j.explain ? `<p><b>What became clearer:</b> ${esc(j.explain).replace(/\n/g, " · ")}</p>` : ""}${j.nextStep ? `<p><b>Next:</b> ${esc(j.nextStep)}</p>` : ""}</li>`).join("")}</ul>` : `<p class="muted">After a focus session, write one line about what became clearer. It shows up here.</p>`}`);
}

// PrivacyCenterView: what's kept on this device, how to take it with you,
// and how to delete it. Only what a browser needs on top: restoring a
// backup and bringing work over from Safari.
function openPrivacy() {
  const counts = [
    [D.tasks.all().length, "Tasks", "#b59cf0"],
    [D.library.all().filter((n) => n.file).length, "Materials", "#7ab8e6"],
    [D.cards.all().length, "Cards", "#30d158"],
    [D.log.all().length, "Journal", "#ff9f0a"],
  ];
  const last = D.store.get("session.lastBackup", null);
  openPage({
    title: "Privacy Center", back: "Settings",
    render(body) {
      body.innerHTML = `<div class="ap-wrap settings-page pc-page">
        <header class="pc-head"><p class="tab-caps" style="--tc:#30d158">${I.hand}<span>Your data, your device</span></p>
          <h2 class="big-title" tabindex="-1">Privacy Center</h2>
          <p class="pc-lead">SESSION keeps your study space local. Your materials and study history are never sent to a SESSION server.</p></header>
        <article class="acard pc-card">
          <div class="pc-row"><span class="tile green">${I.lock}</span><div><b>Stored on this device</b>
            <p>Your notes, plans, study materials, flashcards, journal entries, and reflections stay in this browser’s storage. Coaching stays on-device.</p></div></div>
          <div class="pc-counts">${counts.map(([n, label, c]) => `<div><b style="color:${c}">${n}</b><small>${label}</small></div>`).join("<i></i>")}</div>
        </article>
        <article class="acard pc-card">
          <h3 class="pc-title"><span class="tile green">${I.share}</span>Export your study data</h3>
          <p class="pc-text">Create a readable data file with everything in SESSION, to keep or to move to another device.</p>
          <button class="pc-export" type="button" data-act="backup">${I.docPlus}<span>Export all study data</span>${I.chevRight}</button>
          <p class="pc-small">${last ? `Last export: ${new Date(last).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "No export yet."} <button class="pc-link" type="button" data-act="restore">Restore from a file</button></p>
          ${standalone ? `<button class="pc-link" type="button" data-act="paste-work">Bring my work from Safari</button>` : ""}
        </article>
        <article class="acard pc-card">
          <h3 class="pc-title"><span class="tile red">${I.trash}</span>Delete all study data</h3>
          <p class="pc-text">This permanently removes your name, notes, plans, calendar, flashcards, words, uploaded materials, coach chats, journal, progress, and reflections from SESSION on this device. Files you exported stay under your control.</p>
          <button class="pc-delete" type="button" data-act="reset-all">${I.trash}<span>Delete all study data</span></button>
        </article>
        <p class="pc-small center"><a href="#" data-feedback>Send feedback</a></p>
      </div>`;
    },
  });
}

// NotificationSettingsView in the app. A web page can't ring at the right
// time without a server, so here it says so, under the same header.
function openReminders() {
  openPage({
    title: "Notifications", back: "Settings",
    render(body) {
      body.innerHTML = `<div class="ap-wrap settings-page pc-page">
        <header class="pc-head"><p class="tab-caps" style="--tc:#ff9f0a">${I.bell}<span>Stay on track</span></p>
          <h2 class="big-title" tabindex="-1">Reminders that respect your time</h2>
          <p class="pc-lead">Choose the few prompts that genuinely help. SESSION uses local notifications only — no account or server is involved.</p></header>
        <article class="acard pc-card">
          <div class="pc-row"><span class="tile orange">${I.bell}</span><div><b>Reminders need the iPhone app</b>
            <p>A web page can’t ring at the right time without a server, and SESSION doesn’t use one, so nothing leaves your device.</p></div></div>
          <p class="pc-text">Instead, Home always shows what’s due: cards to review, your next class and the next test. Two minutes a day is enough.</p>
        </article></div>`;
    },
  });
}

function openAddSubject() {
  openList("Add a subject", `
    <form class="win-form" id="subject-form" autocomplete="off">
      <input class="text-in" id="subject-input" maxlength="30" placeholder="Music, Art, German…" enterkeyhint="done">
      <button class="btn primary small" type="submit">Add</button>
    </form>
    <p class="muted small">It shows up in Subjects, and you can pick it for notes, tasks and classes.</p>`,
    () => { if (matchMedia("(pointer: fine)").matches) $("#subject-input").focus(); });
}

$("#list-sheet").addEventListener("click", (e) => {
  if (e.target === $("#list-sheet") || e.target.closest("#ls-close")) { closeList(); return; }
  const t = e.target.closest("button, a");
  if (!t) return;
  const d = t.dataset;
  if (d.tourTab) { closeList(); select(d.tourTab); return; }
  if (d.tourOpen) {
    closeList();
    ({ notes: openNotesPage, languages: openLanguages, settings: openSettings })[d.tourOpen]?.();
    return;
  }
  // anything that leaves the sheet closes it first
  if (d.noteTwo || d.noteCoach || d.pickNote || d.focusTask || d.openChat || d.reviewSubject || d.addMaterial
    || ["add-notes", "cards-sheet", "sample-week", "sample-clear", "timetable", "coach-photo", "coach-file"].includes(d.act)) closeList();
  if (d.delNote) {
    if (!confirm("Delete this note? Its cards stay.")) return;
    D.library.remove(d.delNote);
    t.closest("li").remove();
    render();
    return;
  }
  if (d.reviewSubject) {
    closeList();
    openReview({ subject: d.reviewSubject });
    return;
  }
  handleTap(t, e);
});
$("#list-sheet").addEventListener("input", (e) => { if (e.target.id === "search-input") runSearch(e.target.value); });
$("#list-sheet").addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "focus-own") {
    const text = $("#focus-own-input").value.trim();
    if (!text) return;
    D.store.set("session.focusTask", text);
    D.store.remove("session.focusTaskId");
    closeList();
    select("focus");
    return;
  }
  if (e.target.id === "subject-form") {
    const added = D.addSubject($("#subject-input").value);
    closeList();
    toast(added ? `${added.name} added to Subjects.` : "That subject is already there.");
    render();
  }
  if (e.target.id === "win-form") {
    const text = $("#win-input").value.trim();
    if (!text) return;
    D.wins.add({ id: D.uid(), text, day: D.today() });
    toast("Saved to your victory vault 🏆");
    openJournal();
  }
});

// "My week in Session": a short story you tap through
function openStory() {
  const w = weekStats();
  const best = w.perDay.indexOf(Math.max(...w.perDay));
  const nextTest = D.tests.all().filter((t) => t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  const pages = [
    { big: "Your week", text: w.sessions ? `You showed up on ${plural(w.activeDays, "day")}.` : "A quiet week so far. That’s okay. Every week starts with two minutes." },
    { big: `${w.minutes} min`, text: `of focus across ${plural(w.sessions, "session")}. Two minutes at a time.` },
    w.minutes ? { big: D.weekdayLong(w.days[best]), text: `was your strongest day: ${w.perDay[best]} minutes.` } : null,
    w.parked ? { big: `${w.parked}`, text: `${w.parked === 1 ? "distraction" : "distractions"} parked instead of followed. That’s the skill.` } : null,
    w.accuracy !== null ? { big: `${w.accuracy}%`, text: "of your cards remembered on the first try." } : null,
    { big: "Next", text: nextTest ? `${nextTest.title} ${D.relativeDay(nextTest.date)}. Your cards are ready, one small step at a time.` : "One small step tomorrow. That’s all it takes." },
  ].filter(Boolean);
  let at = 0;
  const box = $("#story");
  const show = () => {
    $("#story-bars").innerHTML = pages.map((_, i) => `<i class="${i < at ? "done" : i === at ? "now" : ""}"></i>`).join("");
    $("#story-page").innerHTML = `<p class="story-big">${esc(pages[at].big)}</p><p class="story-text">${esc(pages[at].text)}</p>`;
  };
  box.hidden = false;
  show();
  box.onclick = (e) => {
    if (e.target.closest("#story-close")) { box.hidden = true; return; }
    const back = e.clientX < window.innerWidth * 0.3;
    at = back ? Math.max(0, at - 1) : at + 1;
    if (at >= pages.length) { box.hidden = true; return; }
    show();
  };
}

// ======================================================================
// one listener for every tap in the tabs
// ======================================================================
$("#tabs").addEventListener("click", (e) => {
  const t = e.target.closest("button, a");
  if (t) handleTap(t, e);
});

function handleTap(t) {
  const d = t.dataset;
  if (handleSubjectTap(t)) return;
  if (handleAutopilotTap(t)) return;
  if (d.subject) { closeList(); openSubjectWorkspace(d.subject); return; }
  if (d.cal) {
    const [y, m] = calMonth.split("-").map(Number);
    const next = new Date(y, m - 1 + Number(d.cal), 1, 12);
    calMonth = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
    renderSchedule();
    return;
  }
  if (d.ask) { say(d.ask, answerSuggestion(d.ask)); return; }
  // a task's play button on Home's Today's Plan opens the optional warm-up first, like the app
  if (d.focusTask && d.focusTask !== "none" && t.closest("#view-home")) {
    const task = D.tasks.all().find((x) => x.id === d.focusTask);
    if (task) { openFocusWarmUp(task); return; }
  }
  if (d.focusTask) {
    if (d.focusTask === "none") { D.store.set("session.focusTask", ""); D.store.remove("session.focusTaskId"); }
    else {
      const t = D.tasks.all().find((x) => x.id === d.focusTask);
      D.store.set("session.focusTask", t.title);
      D.store.set("session.focusTaskId", t.id);
    }
    select("focus");
    return;
  }
  if (d.openChat) {
    archiveChat();
    const h = D.store.get("session.coachHistory", []).find((x) => x.id === d.openChat);
    if (h) { coach.messages = h.messages; coach.chatId = h.id; }
    coach.quiz = null;
    select("coach", { keepChat: true });
    return;
  }
  if (d.addMaterial) { openPaste(d.addMaterial); return; }

  // a tab in the bar: like iOS, back to that tab's own screen, whatever was open on top
  if (d.tabGo) { if (t.closest(".tabbar") && pagesOpen()) closeAllPages(); select(d.tabGo); return; }
  if (d.toggleTask) {
    const task = D.tasks.all().find((x) => x.id === d.toggleTask);
    D.tasks.update(d.toggleTask, { done: !task.done });
    if (!task.done) toast("Done. One less thing.");
    render();
    return;
  }
  if (d.taskMenu) {
    const task = D.tasks.all().find((x) => x.id === d.taskMenu);
    menu(task.title, [
      { label: "▶ Focus on this", on: () => { D.store.set("session.focusTask", task.title); D.store.set("session.focusTaskId", task.id); select("focus"); } },
      { label: "Move to tomorrow", on: () => { D.tasks.update(task.id, { due: D.dayString(1) }); render(); } },
      { label: "Delete", danger: true, on: () => { D.tasks.remove(task.id); render(); } },
    ]);
    return;
  }
  if (d.testMenu) {
    const test = D.tests.all().find((x) => x.id === d.testMenu);
    menu(test.title, [
      { label: "⚡ Two-minute warm-up", on: () => warmUp(test.subject || test.title) },
      { label: "Delete", danger: true, on: () => { D.tests.remove(test.id); render(); } },
    ]);
    return;
  }
  if (d.assess) { openAssessment(d.assess, { onChange: () => render() }); return; }
  if (d.cls) { pageDay(Number(d.cls)); return; }
  if (d.day) { selectedDay = d.day; renderSchedule(); return; }
  if (d.pickTask) {
    const task = D.tasks.all().find((x) => x.id === d.pickTask);
    $("#focus-task").value = task.title;
    D.store.set("session.focusTask", task.title);
    D.store.set("session.focusTaskId", task.id);
    return;
  }
  if (d.noteTwo) { const n = D.library.all().find((x) => x.id === d.noteTwo); startExperience(linesOf(n.text)); return; }
  if (d.noteCoach || d.pickNote) {
    coach.material = d.noteCoach || d.pickNote;
    coach.quiz = null;
    select("coach");
    if (coach.pendingTool) { const tool = coach.pendingTool; coach.pendingTool = null; runTool(tool); }
    return;
  }
  if (d.tool) { coach.quiz = null; runTool(d.tool); return; }
  if (d.readMsg !== undefined) {
    const bubble = t.closest(".bubble-coach");
    const parts = [...bubble.querySelectorAll("p, li, blockquote, b")].filter((n) => !n.closest("button") && !n.querySelector("p, li")).map((n) => n.textContent.trim()).filter(Boolean);
    toggleRead(t, [...new Set(parts)]);
    return;
  }
  if (d.saveCards) {
    const prompts = JSON.parse(d.saveCards);
    const n = D.addCards(prompts, d.topic);
    t.disabled = true;
    t.textContent = n ? `✓ ${plural(n, "card")} saved` : "✓ Already saved";
    toast(n ? "Saved. They come back tomorrow." : "These cards were already in your deck.");
    return;
  }
  if (d.delWin) { D.wins.remove(d.delWin); render(); return; }
  if (d.warmup) { openWarmup(d.warmup, d.when, d.date); return; }
  if (d.testResult) {
    const [id, result] = d.testResult.split("|");
    const test = D.tests.update(id, { result });
    toast(result === "hard" ? `Noted. Make cards from your ${test.subject || ""} notes in Coach, so it’s easier next time.`
      : result === "good" ? "Nice! That’s what the small steps were for." : "Okay is fine. Small steps keep adding up.");
    render();
    return;
  }
  if (d.goal) {
    D.settings.setGoal(Math.min(180, Math.max(5, D.settings.goal() + Number(d.goal))));
    render();
    return;
  }

  switch (d.act) {
    case "two-notes": openNotes(); break;
    case "two-sample": useSample(); break;
    case "review": openReview(); break;
    case "warmup": warmUp(d.subject); break;
    case "add-item": openAddItem(); break;
    case "add-notes": openPaste(); break;
    case "sample-week": D.loadSampleWeek(); toast("Sample week loaded. Try every tab!"); render(); break;
    case "sample-clear": D.clearSampleWeek(); toast("Sample week removed."); render(); break;
    case "intro": startIntro(); break;
    case "two-next": { const n = nextTwoMinutes(); if (n) startExperience(n.page); else startIntro(); break; }
    case "cards-sheet": openCardsSheet(); break;
    case "timetable": openTimetable(); break;
    case "backup": saveBackup(); break;
    case "restore": $("#restore-file").click(); break;
    case "story": {
      // the story that's waiting, watched once; or else the last seven days
      const waiting = pendingWeekStory();
      openWeekRecap({ end: waiting?.end, onStart: () => startIntro(), onClose: () => { if (waiting) { markWeekStorySeen(waiting); render(); } } });
      break;
    }
    case "planner": openPlanner(); break;
    case "planner-overdue": openPlanner({ filter: "Overdue" }); break;
    case "reset-all":
      if (confirm("Delete all your notes, cards, plans and progress on this device? This can’t be undone.")) {
        D.resetEverything();
        location.reload();
      }
      break;
    case "focus-start": {
      const task = D.store.get("session.focusTask", "");
      const minutes = Number($("#focus-len")?.value || D.store.get("session.focusLength", 25));
      const taskId = task ? D.store.get("session.focusTaskId", null) : null;
      D.store.set("session.focusLength", minutes);
      setActive({ task, taskId, minutes, start: Date.now(), paused: 0, pausedAt: null, parked: [] });
      startFocusTimer();
      render("focus");
      break;
    }
    case "focus-pause": {
      const a = active();
      if (a.pausedAt) { a.paused += Date.now() - a.pausedAt; a.pausedAt = null; } else a.pausedAt = Date.now();
      setActive(a);
      render("focus");
      break;
    }
    case "focus-park": $("#park-form").hidden = false; $("#park-input").focus(); break;
    case "focus-finish": endFocus(false); break;
    case "focus-reset": {
      // like the app: the timer goes back to the start and nothing is logged
      if (active()) {
        clearInterval(focusTimer);
        setActive(null);
        toast("Timer reset. Press Begin when you're ready.");
      } else {
        D.store.set("session.focusLength", 25);
        toast("Timer reset to 25 minutes.");
      }
      render("focus");
      break;
    }
    case "reflect-save": saveReflection(true); break;
    case "reflect-skip": saveReflection(false); break;
    case "reset": openReset(); break;
    case "coach-change": coach.material = null; coach.quiz = null; render("coach"); break;
    case "coach-clear": coach.messages = []; coach.quiz = null; coach.chatId = null; render("coach"); break;
    case "quiz-skip": quizAnswer(null); break;
    case "quiz-close": coach.quiz = null; render("coach"); break;
    case "quiz-save": {
      const z = coach.quiz;
      const n = D.addCards(z.missed, z.title);
      coach.quiz = null;
      say(null, `<p>✓ Saved ${plural(n, "card")}. They come back tomorrow, just before you’d forget them.</p>`);
      break;
    }
    case "plan-add": {
      for (const s of coach.pendingPlan || []) D.tasks.add({ id: D.uid(), title: s.title, subject: "", due: s.due, done: false });
      t.disabled = true;
      t.textContent = "✓ Added to Schedule";
      toast("Plan added to your schedule.");
      break;
    }
    case "search": openSearch(); break;
    case "get-app": closeList(); openGate(); break;
    case "paste-work": closeList(); pasteWork(); break;
    case "pick-focus-task": openFocusPicker(); break;
    case "week-timetable": openWeekTimetable(); break;
    case "cal-today": calMonth = D.today().slice(0, 7); selectedDay = D.today(); renderSchedule(); break;
    case "add-event": openAddItem("test"); break;
    case "coach-new": archiveChat(); coach.messages = []; coach.quiz = null; coach.chatId = null; render("coach"); toast("New conversation. The last one is in History."); break;
    case "coach-history": openCoachHistory(); break;
    case "coach-more":
      menu("Study Coach", [
        { label: "Choose notes", on: () => pickNotesThen(null) },
        { label: "Clear this conversation", on: () => { coach.messages = []; coach.quiz = null; coach.chatId = null; render("coach"); } },
        { label: "How the coach works", on: () => say(null, `<p><b>Everything happens on this device.</b> The web Study Coach uses on-device language analysis: it ranks the sentences on your page, finds key terms and makes questions. There’s no AI model and nothing is uploaded. In the iPhone app, Apple Intelligence adds written answers on top.</p>`) },
      ]);
      break;
    case "coach-notes": pickNotesThen(null); break;
    case "coach-photo": openPaste(); break;
    case "coach-file": $("#coach-file").click(); break;
    case "kbd": $("#ask-input")?.focus(); break;
    case "ask-mic": toggleAskDictation(); break;
    case "notes": openNotesPage(); break;
    case "talk": talkItThrough(); break;
    case "coach-pick": {
      const kind = t.dataset.pickKind;
      if (kind === "test") planWeek();
      else if (kind === "cards") talkAboutCards();
      else if (kind === "note") { coach.material = t.dataset.pickId; coach.quiz = null; runTool("explain"); }
      break;
    }
    case "coach-tools":
      menu("More ways to study", [
        { label: "Summary", on: () => { coach.quiz = null; runTool("summary"); } },
        { label: "Key terms", on: () => { coach.quiz = null; runTool("terms"); } },
        { label: "Practice exam", on: () => { coach.quiz = null; runTool("exam"); } },
        { label: "Flashcards", on: () => { coach.quiz = null; runTool("cards"); } },
        { label: "Talk it through", on: () => talkItThrough() },
      ]);
      break;
    case "go-focus": select("focus"); break;
    case "go-coach": select("coach"); break;
    case "language": startLanguage(); break;
    case "languages": openLanguages(); break;
    case "tour": openTour(); break;
    case "plan-menu":
      menu("Today’s Plan", [
        { label: "Plan my week", on: () => planWeek() },
        { label: "Add a task", on: () => openAddItem() },
      ]);
      break;
    case "plan-multi": planWeek(); break;
    case "replan": {
      const late = D.tasks.all().filter((x) => !x.done && x.due < D.today());
      late.forEach((x) => D.tasks.update(x.id, { due: D.today() }));
      toast(`${plural(late.length, "task")} moved to today. Nothing gets lost.`);
      render();
      break;
    }
    case "add-subject": openAddSubject(); break;
    case "journal": openJournal(); break;
    case "privacy": openPrivacy(); break;
    case "settings": openSettings(); break;
    case "reminders": openReminders(); break;
  }
}

$("#tabs").addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "ask-form") {
    // sending while listening: what's in the field goes, nothing comes in after it
    if (askDictation.on) { listener.cancel(); askDictation.on = false; }
    const text = $("#ask-input").value.trim();
    if (!text) return;
    say(text, answerQuestion(text));
    $("#ask-input")?.focus({ preventScroll: true });
  }
  if (e.target.id === "quiz-form") quizAnswer($("#quiz-input").value.trim() || null);
  if (e.target.id === "park-form") {
    const text = $("#park-input").value.trim();
    if (!text) return;
    const a = active();
    a.parked.push(text);
    setActive(a);
    render("focus");
  }
  if (e.target.id === "win-form") {
    const text = $("#win-input").value.trim();
    if (!text) return;
    D.wins.add({ id: D.uid(), text, day: D.today() });
    toast("Saved to your victory vault 🏆");
    render("progress");
  }
});

$("#tabs").addEventListener("change", (e) => {
  const key = e.target.dataset?.pref;
  if (!key) return;
  prefs.set(key, e.target.checked);
  applyPrefs();
  if (key === "feel" && e.target.checked) toast("Feel the page is on. Open any page of notes and touch a line.");
});

$("#tabs").addEventListener("input", (e) => {
  if (e.target.id === "focus-len") {
    const v = Number(e.target.value);
    D.store.set("session.focusLength", v);
    e.target.style.setProperty("--p", `${((v - 5) / 85) * 100}%`);
    $("#len-label").textContent = `${v} min`;
    $("#setup-time").textContent = `${v}:00`;
    $("#setup-sub").textContent = setupSub(v);
    const mode = $("#view-focus .metrics3 .mist");
    if (mode) mode.textContent = `${v}m`;
    return;
  }
  if (e.target.id === "focus-task") { D.store.set("session.focusTask", e.target.value); D.store.remove("session.focusTaskId"); }
});

// ---------- warm-up before a test: your notes for that subject, or add some ----------
function warmUp(subject) {
  const s = (subject || "").toLowerCase();
  const note = D.library.all().slice().reverse().find((n) => n.title.toLowerCase().includes(s) || n.text.toLowerCase().includes(s))
    || D.library.all().slice().reverse().find((n) => s.includes("physics") && /force|newton/i.test(n.text));
  if (note) startExperience(linesOf(note.text));
  else openNotes();
}

// ---------- add notes to the library (for the Coach and Home) ----------
function openPaste(subject = "") {
  fillSubjects();
  $("#paste-name").value = "";
  $("#paste-subject").value = subject;
  $("#paste-input").value = "";
  $("#paste-error").textContent = "";
  openSheet("#paste-sheet");
}
$("#paste-save").addEventListener("click", () => {
  const lines = linesOf($("#paste-input").value.slice(0, 6000));
  if (E.sentenceUnits(lines).length < 2) {
    $("#paste-error").textContent = "Add a few full sentences, so there’s something to work with.";
    return;
  }
  const title = $("#paste-name").value.trim() || (E.topic(lines) !== "your notes" ? E.topic(lines) : "My notes");
  const note = D.addToLibrary(title, lines, $("#paste-subject").value.trim());
  coach.material = note.id;
  closeSheets();
  toast("Saved to your notes.");
  select(current === "home" ? "home" : "coach");
});

// keep a running focus going across reloads and tabs
if (active()) startFocusTimer();
document.addEventListener("visibilitychange", () => { if (!document.hidden && active()) tickFocus(); });

export { render as renderTab };

// ---------- Talk it through (CoachTalk in the app) ----------
// About the notes open in the Coach, or else the cards that are back; with
// neither, the notes are chosen first. It never jumps anywhere else, and it
// starts with ideas that weren't talked about lately, so every talk is new.
const TALK_RECENT = "session.talkRecent";
const recentTalk = () => D.store.get(TALK_RECENT, []);
const preferringNew = (items, sentence) => {
  const seen = new Set(recentTalk());
  return [...items.filter((x) => !seen.has(sentence(x))), ...items.filter((x) => seen.has(sentence(x)))];
};

// up to three cards: the ones that are back first, one language at a time
function cardTalk() {
  const ordered = preferringNew(D.cards.all().slice().sort((a, b) => a.due.localeCompare(b.due)), ideaSentence);
  if (!ordered.length) return null;
  const lang = ordered[0].language || null;
  const chosen = ordered.filter((c) => (c.language || null) === lang).slice(0, E.IDEA_COUNT);
  return { ideas: chosen.map((c, i) => ({ id: i, sentence: ideaSentence(c), lineIndices: [] })), pageLines: [], language: lang, cardIds: chosen.map((c) => c.id) };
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
    ideas: talk.ideas,
    pageLines: talk.pageLines,
    language: talk.language,
    onFinish: (review) => { D.bringBackTomorrow(review.map((i) => talk.cardIds[i]).filter(Boolean)); render(); },
  });
}

function talkItThrough() {
  const mat = materialLines();
  if (mat) {
    const talk = noteTalk(mat.lines);
    if (talk) startTalk(talk);
    else say("Talk it through", "<p>These notes are a bit short to talk through. Add a few full sentences and try again.</p>");
    return;
  }
  const cards = cardTalk();
  if (cards) startTalk(cards);
  else pickNotesThen("talk"); // nothing to talk about yet: choose the notes first
}

// "Cards are back today": those cards, even with notes open
function talkAboutCards() {
  const cards = cardTalk();
  if (cards) startTalk(cards); else talkItThrough();
}

// a card as an idea to talk about: "el perro – the dog", or the sentence with its gap filled in
function ideaSentence(card) {
  if (/ = _____$/.test(card.question)) return `${card.answer} – ${card.question.replace(/ = _____$/, "")}`;
  if (card.question.includes("_____")) return card.question.replace("_____", card.answer);
  return `${card.question} — ${card.answer}`;
}

// whatever opened over the tabs, the tab shows the new numbers when it closes
onPagesClosed(() => render());

// "Write a word list" on the language path: a note with an example to start from
onWriteWordList((course, sample) => {
  openNoteEditor(null, { title: `${course.name} words`, body: `${sample}\n`, subject: "Languages" });
});

// a task from the planner or a subject: straight to Focus, with that task
setPlannerHooks({
  focus(task) {
    D.store.set("session.focusTask", task.title);
    D.store.set("session.focusTaskId", task.id);
    showTabs("focus");
  },
});
