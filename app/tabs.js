// The rest of Session: Home, Focus, Schedule, Coach and Progress, like the app's tab bar.

import * as E from "./engine.js";
import * as D from "./data.js";
import { canInstall, openGate, pasteWork } from "./install.js";
import { onPagesClosed, openPage, closeAllPages, pagesOpen, haptic, calm, popMenu, askFirst, cardColumns, inColumn, isWide, SF } from "./ui.js";
import { a11yButton } from "./a11y.js";
import { openAssessment, pendingCheckIn, testToAskAbout } from "./assess.js";
import { openReview } from "./review.js";
import { openLanguages, openDailyWords, startLanguage, homeLanguage, onWriteWordList } from "./words.js";
import { openNotesPage, openNoteEditor, nextTwoMinutes, openReadToMe } from "./notes.js";
import { openTeachBack, openExamRescue } from "./lab.js";
import { subjectStyle, subjectSymbol, eventType } from "./look.js";
import { openPlanner, openWeekPlan, openTaskComposer, planWeekRow, setPlannerHooks, toggleTask, reopened } from "./planner.js";
import { subjectsCardHtml, handleSubjectTap, openMaterials } from "./subjects.js";
import { openSearch, openJournal, openTimetable, openEventForm, openDebrief, openFocusSetup, openClassWarmUp, setPageHooks, isMono, stamp, lessonNumbers } from "./pages.js";
import { renderCoach, freshCoach, talkItThrough, setCoachHooks, openNoteInCoach } from "./coach.js";
import { openWeekRecap, weekRecap, recapLine, miniBars, pendingWeekStory, markWeekStorySeen } from "./recap.js";
import { autopilotCardHtml, handleAutopilotTap } from "./autopilot.js";
import { studyStreak, streakPill, streakCard, streakPhrase } from "./streak.js";
import { esc, speech, startExperience, startIntro, standalone, setCoachOpener } from "./app.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const plural = (n, word, many) => `${n} ${n === 1 ? word : many || `${word}s`}`;
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const linesOf = (text) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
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
  } else setTimeout(askAboutTest, 500);
}

function select(tab) {
  // every time the Coach opens, it opens on a new conversation; the last one is kept in History
  if (tab === "coach" && current !== "coach") freshCoach();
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

// Session's own notification, drawn like iOS draws the app's: it drops in at
// the top, a tap opens what it's about, a swipe up or a few seconds puts it away.
function banner(title, text, open) {
  $(".note-banner")?.remove();
  const el = document.createElement("button");
  el.type = "button";
  el.className = "note-banner";
  el.innerHTML = `<img src="icons/icon-192.png" alt=""><span role="status"><b>${esc(title)}</b><small>${esc(text)}</small></span><time>now</time>`;
  let from = null;
  const away = () => { el.classList.add("away"); setTimeout(() => el.remove(), calm() ? 0 : 320); };
  el.addEventListener("pointerdown", (e) => { from = e.clientY; });
  el.addEventListener("pointermove", (e) => { if (from !== null && from - e.clientY > 18) { from = null; away(); } });
  el.addEventListener("click", () => { if (el.classList.contains("away")) return; away(); open(); });
  document.body.append(el);
  setTimeout(() => { if (el.isConnected) away(); }, 7000);
}

// ======================================================================
// HOME
// ======================================================================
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
  play: '<svg viewBox="0 0 24 24"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>',
  cardsClock: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="15" height="13" rx="2.5"/><path d="M3 9.5h15M7.5 13h.01M10.5 13h.01M13.5 13h.01"/><circle cx="18" cy="17.5" r="3.6" class="f-bg"/><path d="M18 15.8v1.9l1.2.8"/></svg>',
  stack: SF.stack,
  talk: SF.talk,
  timer: '<svg viewBox="0 0 24 24"><path d="M12 6.4V2.8a9.2 9.2 0 1 1-6.7 2.9"/><path class="f" d="M7.7 8.2c.2-.3.5-.3.8-.1l4.5 2.7a1.7 1.7 0 1 1-2.3 2.3L7.8 8.9c-.2-.3-.3-.5-.1-.7Z"/></svg>',
  sparkles: SF.sparkles,
  notes: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M5.7 3.6h12.6a3 3 0 0 1 3 3v10.8a3 3 0 0 1-3 3H5.7a3 3 0 0 1-3-3V6.6a3 3 0 0 1 3-3zM5.6 8.4a.7.7 0 0 0-.7.7v8.3a.8.8 0 0 0 .8.8h12.6a.8.8 0 0 0 .8-.8V9.1a.7.7 0 0 0-.7-.7zM7.9 10.9h8.3a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5zm0 3.6h5.4a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5z"/></svg>',
  map: '<svg viewBox="0 0 24 24"><path class="f" d="M3 6.5 8.5 4v14L3 20.5v-14ZM9.8 4l4.4 2.5v14L9.8 18V4ZM15.5 6.5 21 4v14l-5.5 2.5v-14Z"/></svg>',
  checklist: '<svg viewBox="0 0 24 24"><circle class="f" cx="5.4" cy="7" r="4"/><path class="cut" style="stroke-width:1.5" d="m3.7 7.2 1.2 1.2 2.2-2.7"/><circle cx="5.4" cy="17.4" r="3.2" style="stroke-width:1.6"/><path style="stroke-width:1.9" d="M12.8 7h9M12.8 17.4h9"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  plusCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" class="f"/><path class="cut" d="M12 8v8M8 12h8"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4" class="f"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>',
  bolt: SF.bolt,
  calendar: SF.calendar,
  calPlus: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="14" height="13" rx="3"/><path d="M3.5 9.5h14M7.5 3v3.5M13.5 3v3.5M19 15v6M16 18h6"/></svg>',
  cap: '<svg viewBox="0 0 24 24"><path class="f" d="M12 4 2 9l10 5 8-4v6h1.5V9L12 4Z"/><path d="M6 11.5v4c0 1.5 2.7 3 6 3s6-1.5 6-3v-4"/></svg>',
  waves: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="1.9"/><path d="M8.4 15.6a5 5 0 0 1 0-7.2M15.6 8.4a5 5 0 0 1 0 7.2M5.4 18.6a9.3 9.3 0 0 1 0-13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2"/></svg>',
  bubbleCheck: '<svg viewBox="0 0 24 24"><path class="f" d="M5.5 3.5h13A2.5 2.5 0 0 1 21 6v9a2.5 2.5 0 0 1-2.5 2.5H12l-4.6 3.7c-.4.3-.9 0-.9-.4v-3.3h-1A2.5 2.5 0 0 1 3 15V6a2.5 2.5 0 0 1 2.5-2.5Z"/><path class="cut" d="m8.6 10.7 2.4 2.4 4.6-5"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5.5"/><circle cx="12" cy="12" r="2" class="f"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="M3.5 17.5 9 12l4 3.5 7.5-8"/><path d="M15.5 7.5h5v5"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>',
  books: '<svg viewBox="0 0 24 24"><path class="f" d="M3.2 5.6h2a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1ZM14 3h2.2a1 1 0 0 1 1 1v15.600a1 1 0 0 1-1 1H14a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM18.600 5.500l1.500-.15a1 1 0 0 1 1.100.9l1.300 13a1 1 0 0 1-.9 1.100l-1.500.15a1 1 0 0 1-1.100-.9l-1.300-13a1 1 0 0 1 .9-1.100Z"/><path class="f" fill-rule="evenodd" d="M8.100 8.400h3.100a1 1 0 0 1 1 1v10.200a1 1 0 0 1-1 1H8.100a1 1 0 0 1-1-1V9.400a1 1 0 0 1 1-1Zm.5 1.900v1.100h2.100v-1.100Zm0 7.300v1.100h2.100v-1.100Z"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path class="f" d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6Z"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>',
  // SF Symbols' bell.badge.fill and tray.full.fill, the two rows in Settings
  bellBadge: '<svg viewBox="0 0 24 24"><path class="f" d="M13.7 3.2A4.9 4.9 0 0 0 17.8 9.9c.3 3 1 4.3 2.3 5.7.9 1 .4 2.2-.9 2.2H4.8c-1.3 0-1.8-1.2-.9-2.2 1.5-1.7 2.1-3.2 2.3-6.6.2-3.1 1.8-5.2 4.1-5.9a2 2 0 0 1 3.4.1Z"/><circle class="f" cx="18" cy="5.6" r="3.5"/><path class="f" d="M9.2 19.3h5.6a2.8 2.8 0 0 1-5.6 0Z"/></svg>',
  trayFull: '<svg viewBox="0 0 24 24"><path class="f" d="M1.8 13.2h5.7c.4 0 .7.3.8.7a3.8 3.8 0 0 0 7.4 0c.1-.4.4-.7.8-.7h5.7v4.2a2.6 2.6 0 0 1-2.6 2.6H4.4a2.6 2.6 0 0 1-2.6-2.6Z"/><path style="stroke-width:1.7" d="M2.7 12.2l2.6-5.9a2.4 2.4 0 0 1 2.2-1.5h9a2.4 2.4 0 0 1 2.2 1.5l2.6 5.9M7.4 10.2h9.2M8.3 7.6h7.4"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path style="stroke-width:2.7" d="M7.2 12V5.6M10.7 11V3.4M14.2 11V4M17.6 12V6.4"/><path class="f" d="M5.85 11h13.1v2.2l1.3-2.1c.6-1 1.7-1.2 2.4-.8.7.5.8 1.4.4 2.3l-2.7 5.6c-1.5 3.1-3.9 4.6-7.3 4.6-4.5 0-7.2-2.9-7.2-7.3z"/></svg>',
  shareFill: '<svg viewBox="0 0 24 24"><path class="f" d="M10.8 9.2H7A3.5 3.5 0 0 0 3.5 12.7v6A3.5 3.5 0 0 0 7 22.2h10a3.5 3.5 0 0 0 3.5-3.5v-6A3.5 3.5 0 0 0 17 9.2h-3.8v5.2a1.2 1.2 0 0 1-2.4 0z"/><path style="stroke-width:2.2" d="M12 14.3V2.6M8.2 6.2 12 2.4l3.8 3.8"/></svg>',
  trashFill: '<svg viewBox="0 0 24 24"><path style="stroke-width:2.2" d="M3.4 6.1h17.2M8.8 5.8V4.4c0-.9.7-1.6 1.6-1.6h3.2c.9 0 1.6.7 1.6 1.6v1.4"/><path class="f" d="M4.8 7.6h14.4l-.9 12a2.7 2.7 0 0 1-2.7 2.5H8.4a2.7 2.7 0 0 1-2.7-2.5z"/><path class="cut" style="stroke-width:1.5" d="m9 10.5.3 8M12 10.5v8M15 10.5l-.3 8"/></svg>',
  lockShield: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="m12 .8 8.6 3.3c.5.2.8.6.8 1.1v7c0 5.3-3.7 8.7-9.4 11.1C6.3 20.9 2.6 17.5 2.6 12.2v-7c0-.5.3-.9.8-1.1Zm-3.2 9.8c-.8.1-1.2.5-1.2 1.3v4.2c0 .9.5 1.4 1.4 1.4h6c.9 0 1.4-.5 1.4-1.4v-4.2c0-.8-.4-1.2-1.2-1.3V8.8a3.2 3.2 0 0 0-6.4 0Zm1.5 0V8.9a1.7 1.7 0 0 1 3.4 0v1.7z"/></svg>',
  docUp: '<svg viewBox="0 0 24 24"><path class="f" d="M7.2 1.5h5.3v6.2a2.3 2.3 0 0 0 2.3 2.3H20.5v9.3a3.2 3.2 0 0 1-3.2 3.2H7.2A3.2 3.2 0 0 1 4 19.3V4.7a3.2 3.2 0 0 1 3.2-3.2ZM14.3 2l5.9 6.2h-5a.9.9 0 0 1-.9-.9z"/><path class="cut" style="stroke-width:1.9" d="M12.2 19.3v-6M9.5 15.7l2.7-2.7 2.7 2.7"/></svg>',
  upRight: '<svg viewBox="0 0 24 24"><path d="M6.5 17.5 17.5 6.5M8.5 6.5h9v9"/></svg>',
  access: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="7.3" r="1.4" class="f"/><path d="M7.5 10h9M12 10v4l-2.5 4M12 14l2.5 4"/></svg>',
  question: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m6.5 12.5 3.5 3.5 7.5-8"/></svg>',
  checkCircle: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.3 3 3 6-6.6"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><path class="f" d="M13 1.500c5 0 8.800 3.700 8.800 8.500 0 2.700-1 4.700-2.300 6.300v4.200c0 1.200-2.300 2-5 2s-4.800-.8-4.800-2v-1.700H7.600c-1.500 0-2.300-.8-2.300-2.200v-2.300H4.200c-.8 0-1.100-.6-.8-1.300l1.500-3.300C5 5 8.300 1.500 13 1.500Z"/><path class="f" style="fill:#26222c" d="M12.600 4.200c1-.5 2-.3 2.700.2 1.300-.3 2.500.3 2.900 1.300 1.200.5 1.700 1.700 1.400 2.800.5 1.200-.1 2.500-1.300 2.900-.3 1-1.300 1.600-2.400 1.400l-1.300-1.500-1.500.5c-.9.700-2.200.500-2.800-.4-1.300 0-2.200-1-2-2.200-.7-1.100-.2-2.400.9-2.800.3-1.200 1.500-1.900 2.700-1.600Z"/><path style="stroke-width:1.300" d="M11.200 6.600c.900-.3 1.800.1 2 .9M15.500 5.700c-.9.7-.9 1.800 0 2.400.8.500.8 1.500 0 2M10.300 9.700c.800.4 1.700.1 2.100-.6M17.800 7.700c-.5.300-.6.900-.3 1.400"/></svg>',
  bookPages: '<svg viewBox="0 0 24 24"><path class="f" d="M17.200 5.600h.9a2 2 0 0 1 2 2v11.900a2 2 0 0 1-2 2H9.800a2 2 0 0 1-1.500-.7l7.300-.6a2 2 0 0 0 1.800-2.200Z"/><path class="f" d="m5.700 4.800 8.200-1.600a2 2 0 0 1 2.300 1.600l.1 12.300a2 2 0 0 1-1.700 2L6.400 20.300a2 2 0 0 1-2.300-1.900L4.100 6.800a2 2 0 0 1 1.600-2Z"/><path style="stroke:var(--tile);stroke-width:1.300" d="m7 8.700 6.200-1M7 11.500l6.200-1M7 14.300l6.200-1M7 17l3.500-.6"/></svg>',
  calClock: '<svg viewBox="0 0 24 24"><rect x="2.800" y="4.200" width="16" height="14.600" rx="3"/><path class="f" d="M2.800 9V7.200a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3V9Z"/><path style="stroke-width:1.700" d="M9.300 11.800h.01M12.300 11.800h.01M15.300 11.800h.01M6.300 14.900h.01M9.300 14.900h.01M12.300 14.900h.01"/><circle class="f" cx="18" cy="17" r="6" style="fill:var(--tile)"/><circle class="f" cx="18" cy="17" r="4.800"/><path style="stroke:var(--tile);stroke-width:1.500" d="M18 14.300V17h-2"/></svg>',
  chartLine: '<svg viewBox="0 0 24 24"><path d="M3.300 3.800v15.400h16.900"/><path style="stroke-width:1.700" d="m3.600 12.800 4.900-4 4.700 3.900 6.700-4.300"/><path class="f" d="M10.300 8.800a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM15 12.700a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0ZM21.700 8.400a1.800 1.800 0 1 1-3.600 0 1.800 1.800 0 0 1 3.600 0Z"/></svg>',
  alert: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="f"/><path class="cut" d="M12 7v6M12 16.5h.01"/></svg>',
  langA: SF.bubbleA,
  playCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="f"/><path class="cut-f" d="M10 8.2v7.6l6-3.8-6-3.8Z"/></svg>',
  docPlus: '<svg viewBox="0 0 24 24"><path d="M10.2 21.2H17a2.7 2.7 0 0 0 2.7-2.7V9.3L13 2.5H9.4A2.7 2.7 0 0 0 6.7 5.2v7.3M13 2.7v4.5c0 1.2.9 2.1 2.1 2.1h4.4"/><circle class="f" cx="6.4" cy="18" r="4.7"/><path class="cut" style="stroke-width:1.5" d="M6.4 15.6v4.8M4 18h4.8"/></svg>',
  spark4: '<svg viewBox="4 2 16 16"><path class="f" d="M12 2c.6 4.7 2.9 7.4 8 8-5.1.6-7.4 3.3-8 8-.6-4.7-2.9-7.4-8-8 5.1-.6 7.4-3.3 8-8Z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><g style="stroke-width:1.8"><path d="M3.6 6.3h16.8M9 6V4.6c0-.9.6-1.5 1.5-1.5h3c.9 0 1.5.6 1.5 1.5V6M5.5 6.5l.8 12.6a2 2 0 0 0 2 1.9h7.4a2 2 0 0 0 2-1.9l.8-12.6"/><path style="stroke-width:1.5" d="m9.2 9.8.3 7.6M12 9.8v7.6M14.8 9.8l-.3 7.6"/></g></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 21.5V3.5M5 4.5h14.5l-2.5 4.5 2.5 4.5H5"/><path class="f" d="M5 4.5h4v3H5zM9 7.5h4v3H9zM13 4.5h4v3h-4zM5 10.5h4v3H5zM13 10.5h4.5v3H13z"/></svg>',
  flagFill: '<svg viewBox="0 0 24 24"><path d="M5.5 21.5V4"/><path class="f" d="M5.5 4c4-2 8 2 13 0v9.5c-5 2-9-2-13 0z"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M10.8 2.2c.2-.7.9-.9 1.5-.5 4.4 3.2 7.4 7.6 7.4 12.3 0 5-3.2 8.3-7.7 8.3-4.4 0-7.7-3-7.7-7.5 0-2.7 1.2-5 2.9-6.6.5-.4 1.2-.2 1.3.4.2.8.6 1.5 1.2 2 1.3-2.4 1.7-5.3 1.1-8.4ZM12.2 12.2c.2-.4.6-.4.9-.1 1.7 1.4 2.6 2.9 2.6 4.4 0 2-1.5 3.4-3.6 3.4s-3.7-1.3-3.7-3.3c0-1 .4-1.8 1-2.5.3-.3.8-.2.9.2.1.4.3.7.6.9.7-.8 1.2-1.8 1.3-3Z"/></svg>',
  clockFill: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M12 6.8V12l3.2 2"/></svg>',
  circle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>',
  dashCircle: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" stroke-dasharray="3.4 3.660"/></svg>',
  checkCircleFill: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="m7.8 12.3 2.9 2.9 5.6-6.1"/></svg>',
  arrowCircle: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M7.5 12h9M12.8 8.3l3.7 3.7-3.7 3.7"/></svg>',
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
function renderHome() {
  const el = $("#view-home");
  const dateCaps = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" }).toUpperCase();
  const due = D.dueCards();
  const total = D.cards.all().length;
  const notesCount = D.library.all().filter((n) => !n.file).length;
  const lang = homeLanguage();
  const streak = studyStreak();
  const goalPct = Math.min(1, D.minutesOn(D.today()) / Math.max(D.settings.goal(), 1));
  const allTasks = D.tasks.all();
  const todayTasks = allTasks.filter((t) => t.due === D.today() && !t.archivedAt)
    .sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : (a.time || "18:00").localeCompare(b.time || "18:00")));
  const doneToday = todayTasks.filter((t) => t.done).length;
  const shownTasks = todayTasks.slice(0, 2);
  const overdue = allTasks.filter((t) => !t.done && !t.archivedAt && t.due < D.today());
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
      <div class="hx-row"><p class="date-caps">${dateCaps}</p>${streak.current() > 0 ? streakPill(streak) : `<p class="flow ${goalPct >= 1 ? "secured" : ""}">${I.spark4}${goalPct >= 1 ? "FLOW SECURED" : "FLOW ONLINE"}</p>`}</div>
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

    <button class="acard lum hw hw-tour" data-col="r" type="button" data-act="tour">
      <span class="hw-tico">${I.map}</span><span class="hw-ttext"><b>See everything SESSION can do</b><small>A one-minute tour</small></span>${I.chev}
    </button>

    ${next ? `<button class="acard lum hw hw-next2" data-col="l" type="button" data-act="two-next" aria-label="Your next two minutes, from ${esc(next.noteTitle)}: ${esc(next.step)}. Opens The First Two Minutes with this note">
      <span class="hw-row"><span class="hw-label" style="--hc:var(--lav)">${I.spark4}<span>Your next two minutes</span></span><span class="hw-pill">${I.timer}<span>2 min</span></span></span>
      <span class="n2-mid"><span class="orb" aria-hidden="true"></span><span class="n2-text"><b>${esc(next.step)}</b><small>From ${esc(next.noteTitle)}</small></span><span class="n2-play" aria-hidden="true">${I.play}</span></span>
    </button>` : ""}

    ${checkIn ? `
    <button class="acard checkin-row lum hw" data-col="r" style="--acc:#ff9230" type="button" data-assess="${checkIn.id}" aria-label="Quick check-in. How did ${esc(checkIn.title)} go?">
      <span class="ci-ico" aria-hidden="true">${I.bubbleCheck}</span>
      <span class="ci-text"><small class="ci-caps">Quick check-in</small><b>How did ${esc(checkIn.title)} go?</b><small>Reflect, skip, or move it if the date changed.</small></span>
      ${I.chev}
    </button>` : ""}

    <div class="hw-grid" data-col="l">
      <article class="acard lum hw hw-lang" style="--acc:#fa7366">
        <button class="hw-lang-open" type="button" data-act="languages" aria-label="Languages, ${esc(lang.course.name)}. ${lang.streak > 0 ? `${streakPhrase(lang.streak)}. ` : ""}${lang.started ? `Level ${lang.p.level}, ${lang.p.knownCount} words known` : "Not started yet"}. Next word: ${esc(word.term)}${word.meaning ? `, ${esc(word.meaning)}` : ""}. Opens your language path">
          <span class="hw-label" style="--hc:var(--coral)">${I.langA}<span>Languages</span>${lang.streak > 0 ? `<span class="hw-flame">${D.studiedWordsToday() ? SF.flame : SF.flameOpen}${lang.streak}</span>` : ""}</span>
          <b class="hw-title">${esc(lang.course.name)}</b>
          <span class="wordpair" aria-hidden="true"><span class="wc back">${esc(word.meaning || "…")}</span><span class="wc front">${esc(word.term)}</span></span>
          <span class="hw-lang-foot">${lang.needsLevel
            ? `<small class="hw-lang-gate">${I.lock}<span>Check your level first</span></small>`
            : lang.started
            ? `<small>Level ${lang.p.level} · ${lang.p.knownCount} known</small><span class="lang-bar"><i style="width:${Math.round((lang.p.towardNext / 8) * 100)}%"></i></span>`
            : `<small>${["Zero", "One", "Two", "Three", "Four", "Five"][lang.p.newPerDay] || lang.p.newPerDay} new words a day</small>`}</span>
        </button>
        <button class="play-btn hw-play ${lang.doneToday ? "done" : "coral"}" type="button" data-act="language" ${!lang.needsLevel && lang.plan.isEmpty ? "disabled" : ""}
          aria-label="${lang.needsLevel ? "Check your level first. A short check before you start" : `${lang.plan.isEmpty ? "All caught up" : lang.doneToday ? "Done for today. Learn more words" : "Start today’s words"}. ${esc(lang.planText)}`}">${lang.doneToday ? I.check : I.play}</button>
      </article>
      <button class="acard lum hw hw-small" style="--acc:#7ab8e6;--k:#7ab8e6" type="button" data-act="review" aria-label="Review. ${due.length ? `${due.length} cards are back` : total ? "No cards are back" : "No cards yet"}">
        <span class="hw-sico">${I.stack}</span>${due.length ? `<em class="hw-badge">${due.length}</em>` : ""}
        <span class="hw-stext"><b>Review</b><small>${reviewLine}</small></span>
      </button>
      <button class="acard lum hw hw-small" style="--acc:#ff9230;--k:#ff9230" type="button" data-act="notes" aria-label="Notes. ${notesLine}">
        <span class="hw-sico">${I.notes}</span>
        <span class="hw-stext"><b>Notes</b><small>${notesLine}</small></span>
      </button>
    </div>

    ${inColumn("b", subjectsCardHtml())}

    <article class="acard lum hw hw-medium tp-card" data-col="r" style="--acc:#b59cf0">
      <div class="tp-head">
        <button class="tp-headlink" type="button" data-act="${overdue.length ? "planner-overdue" : "planner"}" aria-label="Today’s Plan. ${todayTasks.length ? `${doneToday} of ${todayTasks.length} done` : "Nothing planned"}. Opens all your tasks">
          <span class="hw-label" style="--hc:var(--lav)">${I.checklist}<span>Today’s Plan</span></span>
          <span class="hw-title">${todayTasks.length ? `${doneToday} of ${todayTasks.length} done` : "Nothing planned"}${I.chev}${overdue.length ? `<small class="tp-overdue">${overdue.length} to replan</small>` : ""}</span>
        </button>
        <div class="tp-tools">${todayTasks.length ? planRing(doneToday, todayTasks.length) : ""}
          <button class="tp-add" type="button" data-act="plan-menu" aria-label="Add study task">${I.plus}</button></div>
      </div>
      ${!todayTasks.length ? `<p class="muted small">Plan the whole week at once, or add one task.</p>
        <div class="tp-empty-btns"><button class="btn purple" type="button" data-plan-week>${I.calClock}<span>Plan my week</span></button>
          <button class="round-btn glassy tp-one" type="button" data-act="add-item" aria-label="Add one task">${I.plus}</button></div>`
        : doneToday === todayTasks.length ? `<p class="tp-alldone">${I.check}<span>All done for today</span></p><ul class="tw-list"></ul>`
        : `<ul class="tw-list">${shownTasks.map((t) => widgetTaskRow(t)).join("")}</ul>`}
    </article>

    <div class="hw-halves" data-col="r">
      <button class="acard lum hw hw-square dr-sq ${radar.length === 2 ? "two" : ""}" style="--acc:#ff375f" type="button" data-tab-go="schedule" aria-label="Deadline Radar. ${radar.length ? radar.map((r) => esc(r.title)).join(", ") : "All clear"}. Opens Schedule">
        <span class="hw-label" style="--hc:#ff375f">${I.waves}<span>Deadline Radar</span></span>
        ${radar.length === 1 ? soloDeadline(radar[0]) : radar.length ? radar.map((r) => `<span class="drs-item" style="--k:${r.kind === "test" ? eventType(r).color : "#ccd1fa"}"><b>${esc(r.title)}</b><small data-until="${r.when}">${relative(r.when)}</small></span>`).join("")
          : `<span class="drs-clear">${I.check}<b>All clear</b><small>Nothing due soon</small></span>`}
      </button>
      ${autopilotCardHtml()}
    </div>`;
  cardColumns(el);
  el.querySelectorAll(".wc, .sj-text b").forEach(fitWord);
  fillPlan(el, todayTasks);
}

// The plan shows as many rows as it has room for: today's tasks, then the ones
// of the days after (TodayPlanCard in the app). Held sideways an iPad has more.
function fillPlan(el, todayTasks) {
  const list = $(".tw-list", el);
  if (!list) return;
  const card = list.closest(".tp-card");
  const today = D.today();
  const later = D.tasks.all().filter((t) => !t.done && !t.archivedAt && t.due > today && t.due <= D.dayString(7))
    .sort((a, b) => `${a.due} ${a.time || "18:00"}`.localeCompare(`${b.due} ${b.time || "18:00"}`));
  // what was left behind, the latest first: next to today's tasks, so it isn't only a number
  const behind = D.tasks.all().filter((t) => !t.done && !t.archivedAt && t.due < today)
    .sort((a, b) => `${b.due} ${b.time || "18:00"}`.localeCompare(`${a.due} ${a.time || "18:00"}`));
  const more = [...(list.children.length ? todayTasks.slice(2) : []), ...behind, ...later];
  const most = list.children.length ? 5 : 4;  // once today is done: only what comes next
  while (list.children.length < most && more.length) {
    const before = card.offsetHeight;
    list.insertAdjacentHTML("beforeend", widgetTaskRow(more.shift(), today));
    const room = card.getBoundingClientRect().bottom - parseFloat(getComputedStyle(card).paddingBottom) - list.getBoundingClientRect().bottom;
    if (card.offsetHeight > before || room < -1) { list.lastElementChild.remove(); break; }
  }
  if (!list.children.length) list.remove();
}

// One thing ahead has the whole Deadline Radar: how long until then, large, and what it is.
function soloDeadline(r) {
  const day = r.kind === "test" ? r.date : r.due;
  const days = D.daysBetween(D.today(), day);
  const on = D.toDate(day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  return `<span class="drs-solo" style="--k:${r.kind === "test" ? eventType(r).color : "#ccd1fa"}">
    <span class="drs-count ${days > 1 ? "" : "word"}"><b>${days <= 0 ? "Today" : days === 1 ? "Tomorrow" : days}</b>${days > 1 ? "<i>days</i>" : ""}</span>
    <strong>${esc(r.title)}</strong><small>${on}${r.time ? ` at ${r.time}` : ""}</small></span>`;
}

// a long word gets smaller letters rather than losing its end
// (minimumScaleFactor in the app)
function fitWord(card) {
  const full = parseFloat(getComputedStyle(card).fontSize);
  for (let size = full; card.scrollWidth > card.clientWidth && size > full * 0.6; ) card.style.fontSize = `${size -= full * 0.04}px`;
}

// a task on the Today's Plan widget: check it, or start focus on it
function widgetTaskRow(t, today = "") {
  const behind = today && t.due < today;
  const day = !today || t.due === today ? "" : t.due === D.dayString(1) ? "Tomorrow" : t.due === D.dayString(-1) ? "Yesterday"
    : D.toDate(t.due).toLocaleDateString("en-US", t.due < D.dayString(-6) ? { month: "short", day: "numeric" } : { weekday: "long" });
  return `<li class="tw-row ${t.done ? "done" : ""} ${behind ? "behind" : ""}">
    <button class="tp-check" type="button" data-toggle-task="${t.id}" aria-label="${t.done ? "Mark as not done" : "Mark as done"}: ${esc(t.title)}">${t.done ? I.check : ""}</button>
    <span class="tw-text"><b>${esc(t.title)}</b><small>${esc([day, `${t.minutes || 25} min`, t.subject].filter(Boolean).join(" · "))}</small></span>
    <button class="tp-play" type="button" data-focus-task="${t.id}" aria-label="Start focus for ${esc(t.title)}">${I.play}</button></li>`;
}

// a moment of joy over the plan when a task is ticked (TaskCelebrationToast in the app)
function niceWork(title) {
  const card = $("#view-home .tp-card");
  if (!card) return;
  const el = document.createElement("div");
  el.className = "tp-nice";
  el.setAttribute("role", "status");
  el.innerHTML = `${SF.seal}<span><b>Nice work!</b><small>${esc(title)}</small></span>`;
  card.append(el);
  setTimeout(() => el.classList.add("away"), 1500);
  setTimeout(() => el.remove(), 1800);
}

// how much of today is done, as a ring (PlanRing in the app)
function planRing(done, total) {
  const C = 2 * Math.PI * 20;
  const f = total ? done / total : 0;
  return `<svg class="tp-ring ${f >= 1 ? "full" : ""}" viewBox="0 0 40 40" aria-hidden="true"><circle class="tr-bg" cx="20" cy="20" r="20"/><circle class="tr-fg" cx="20" cy="20" r="20" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - f)}"/></svg>`;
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
let focusTimer = null;

const active = () => D.store.get("session.focusActive", null);
const setActive = (v) => (v ? D.store.set("session.focusActive", v) : D.store.remove("session.focusActive"));
// Opened again with nothing running, Focus starts like the app does: 25 minutes and the most important task.
if (!active()) for (const key of ["focusLength", "focusTask", "focusTaskId", "focusOwn", "focusChallenge"]) D.store.remove(`session.${key}`);

function elapsed(a) {
  const pausedNow = a.pausedAt ? Date.now() - a.pausedAt : 0;
  return (Date.now() - a.start - (a.paused || 0) - pausedNow) / 1000;
}

// more icons for Focus, Schedule and Coach
Object.assign(I, {
  updown: '<svg viewBox="0 0 24 24"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M5.3 8.2A8 8 0 1 1 4 12.6"/><path d="M4.6 3.3v5.200h5.200"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M10.3 3.6a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.4 1l.9-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.9a1.8 1.8 0 0 0 1 2.4l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.4l.4.9a1.8 1.8 0 0 1-2.4 2.4l-.9-.4a1.8 1.8 0 0 0-2.4 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.4-1l-.9.4a1.8 1.8 0 0 1-2.4-2.4l.4-.9a1.8 1.8 0 0 0-1-2.4l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.4l-.4-.9a1.8 1.8 0 0 1 2.4-2.4l.9.4a1.8 1.8 0 0 0 2.4-1zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg>',
  sliders: '<svg viewBox="0 0 24 24"><path d="M2.6 5.6h11M18.6 5.6h2.8M2.6 12h2.8M10.4 12h11M2.6 18.4h11M18.6 18.4h2.8"/><circle cx="16.1" cy="5.6" r="2.5"/><circle cx="7.9" cy="12" r="2.5"/><circle cx="16.1" cy="18.4" r="2.5"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6.5" y="5" width="4" height="14" rx="1.2" class="f"/><rect x="13.5" y="5" width="4" height="14" rx="1.2" class="f"/></svg>',
  chevLeft: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  chevRight: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8"/><path d="M8 10.5H6.5A2.5 2.5 0 0 0 4 13v5.5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V13a2.5 2.5 0 0 0-2.5-2.5H16"/></svg>',
  ttStack: '<svg viewBox="0 0 24 24"><rect x="1.8" y="2.8" width="20.4" height="8.4" rx="1.6" class="f"/><rect x="1.8" y="12.8" width="20.4" height="8.4" rx="1.6" class="f"/></svg>',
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

// what's in the way, chosen when a session is set up (ResetChallenge in the app)
const CHALLENGE = {
  procrastination: ["Let’s make starting easier", "Open only the first page or problem. You do not need to finish everything now."],
  motivation: ["Let’s find your momentum", "Choose one task that would make today feel meaningful."],
  examStress: ["Let’s make space to breathe", "Breathe slowly. Then focus on the next answerable question, not the whole exam."],
};
const challenge = () => CHALLENGE[D.store.get("session.focusChallenge", "")] || CHALLENGE.procrastination;
let unlinked = false; // "Focus without a linked task" was chosen, so none is picked for you
const clock2 = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

// what can be focused on: high priority first, then the one due soonest
const TASK_RANK = { high: 3, normal: 2, low: 1 };
const openFocusTasks = () => D.tasks.all().filter((t) => !t.done && !t.archivedAt)
  .sort((x, y) => (TASK_RANK[y.priority || "normal"] - TASK_RANK[x.priority || "normal"]) || `${x.due} ${x.time || "18:00"}`.localeCompare(`${y.due} ${y.time || "18:00"}`));

// one screen for every state, like the app: getting ready, running and paused
function renderFocus() {
  const el = $("#view-focus");
  const a = active();
  // the time ran out while something else was open: its debrief waited for you here
  if (a && !a.pausedAt && totalOf(a) - elapsed(a) <= 0) { endFocus(true); return; }
  const running = Boolean(a && !a.pausedAt);
  const length = a ? a.minutes : Math.min(90, Math.max(5, D.store.get("session.focusLength", 25)));
  // like the app: with no task linked, the most important open one is (high
  // priority first, then the one due soonest)
  const linkedNow = D.tasks.all().find((x) => x.id === D.store.get("session.focusTaskId", null) && !x.done);
  if (!a && !linkedNow && !unlinked && !D.store.get("session.focusOwn", false)) {
    const first = openFocusTasks()[0];
    D.store.set("session.focusTask", first?.title || "");
    if (first) D.store.set("session.focusTaskId", first.id); else D.store.remove("session.focusTaskId");
  }
  const task = a ? a.task : linkedNow?.title || D.store.get("session.focusTask", "");
  const linked = D.tasks.all().find((t) => t.id === (a ? a.taskId : D.store.get("session.focusTaskId", null)));
  // the icon takes the linked task's priority colour, like the app
  const foTone = !task ? "mist" : linked?.priority === "high" ? "high" : linked?.priority === "low" ? "low" : "normal";
  const total = D.focusTotals();
  const left = a ? Math.max(0, totalOf(a) - elapsed(a)) : length * 60;
  // what else is waiting, where an iPad has room for it: one tap picks it
  const waiting = openFocusTasks().filter((x) => x.id !== linked?.id).slice(0, 4);
  const [title, next] = challenge();
  el.innerHTML = `
    <header class="tab-head with-a11y focus-tab-head">
      ${a11yButton()}
      <p class="tab-caps" style="--tc:${running ? "#30d158" : "#b59cf0"}">${running ? "Focus · In flow" : "Focus · Ready"}</p>
      <h1 class="big-title" tabindex="-1">${title}</h1>
      <p class="muted lead">${next}</p>
    </header>

    <article class="acard focus-setup ${a ? "locked" : ""}" data-col="r" data-grows>
      <button class="focus-on" type="button" data-act="pick-focus-task" ${a ? "disabled" : ""}>
        <span class="fo-ico ${foTone}">${task ? I.checklist : FO_SCOPE}</span>
        <span class="fo-text"><small>Focus on</small><b>${esc(task || "Choose one clear task")}</b></span>
        <span class="updown">${I.updown}</span>
      </button>
      ${waiting.length ? `<div class="fo-next"><p class="caps-gray">Or one of these</p>${waiting.map((t) =>
        `<button type="button" data-focus-pick="${t.id}" ${a ? "disabled" : ""}><i class="${t.priority || "normal"}"></i><b>${esc(t.title)}</b><small>${t.minutes || 25} min</small></button>`).join("")}</div>` : ""}
      <div class="len-head"><span class="caps-gray">Focus length</span><b class="lav-num" id="len-label">${length} min</b></div>
      <input class="slider" id="focus-len" type="range" min="5" max="90" step="5" value="${length}" ${a ? "disabled" : ""} style="--p:${((length - 5) / 85) * 100}%" aria-label="Focus length in minutes">
      <div class="len-foot"><span>5 min</span><span>${a ? "Reset to change" : "Slide to personalize"}</span><span>90 min</span></div>
    </article>

    <div class="acard lum fo-panel ${running ? "live" : ""}" data-col="l">
    <div class="big-ring ${running ? "running" : ""}" role="timer" aria-label="Time remaining">
      ${ringSvg(a ? left / totalOf(a) : 1)}
      <div class="br-text"><b id="f-time">${clock2(Math.ceil(left))}</b><small id="setup-sub">${running ? "Stay with the moment" : setupSub(length)}</small></div>
    </div>

    <div class="begin-row">
      <button class="btn purple begin" type="button" data-act="${a ? "focus-pause" : "focus-start"}">${running ? I.pause : I.play}<span id="begin-label">${running ? "Pause" : a ? "Resume" : "Begin"}</span></button>
      <button class="round-btn big-round" type="button" data-act="focus-reset" aria-label="Reset the focus timer">${I.reset}</button>
    </div>
    ${a ? `<button class="finish-early" type="button" data-act="focus-finish">${I.flag}<span>Finish early &amp; reflect</span></button>` : ""}
    </div>

    <article class="acard metrics3 focus-stats" data-col="r">
      <div><i class="fs-ico" style="color:#ff9230">${I.flame}</i><b>${total.sessions}</b><span>Sessions</span></div><i></i>
      <div><i class="fs-ico" style="color:#ccd1fa">${I.clockFill}</i><b>${total.minutes}</b><span>Minutes</span></div><i></i>
      <div><i class="fs-ico" style="color:#b59ce3">${I.bolt}</i><b id="focus-mode">${length}m</b><span>Mode</span></div>
    </article>`;
  cardColumns(el);
  sizeDial();
  if (a) tickFocus();
}

// On an iPad the dial is as large as the screen allows with its buttons under
// it, and upright also what else is waiting above it. On an iPhone it makes room
// instead, so Begin is always in sight above the tabs (dialScale in FocusView.swift).
function sizeDial() {
  const { paddingTop, paddingBottom } = getComputedStyle($("#tabs"));
  const room = innerHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) + 32;
  const el = $("#view-focus");
  const tall = !isWide() && innerWidth >= 768 && room > 860;
  const waiting = el.querySelectorAll(".fo-next button").length;
  const left = isWide() ? room - 332 : room - 370 - 184 - (waiting ? 27 + waiting * 54 : 0);
  el.classList.toggle("tall", tall);
  let dial = Math.min(1.7, Math.max(1, left / 270));
  if (!isWide() && !tall) {
    el.style.setProperty("--dial", 1); // measured at its full size
    const ring = $(".big-ring", el), bar = $(".tabbar")?.getBoundingClientRect().top;
    const above = ring.getBoundingClientRect().top - $("#tabs").getBoundingClientRect().top;
    dial = innerWidth < 768 && bar ? Math.min(1, Math.max(0.74, (bar - above - 22 - 58 - 10) / 270)) : 1;
  }
  el.style.setProperty("--dial", dial.toFixed(3));
}
addEventListener("resize", () => { if (current === "focus") sizeDial(); });

// FocusReadyChecklistView: an optional warm-up before a task's focus. Any tip
// can be ticked; nothing is required, and the timer can start straight away.
const SCOPE = '<svg viewBox="0 0 26 26"><circle cx="13" cy="13" r="7"/><path d="M13 3.8v4.4M13 17.8v4.4M3.8 13h4.4M17.8 13h4.4"/></svg>';
const WARM_UP_TIPS = [
  ["Silence interruptions", "Turn on Focus mode and place your phone face down.", '<svg viewBox="0 0 26 26"><path class="f" d="M13 4.3c-.9 0-1.6.6-1.7 1.4-2.3.8-3.6 2.7-3.8 5.3-.2 3-.7 4.2-1.9 5.6-.9 1-.4 2 .8 2h13.2c1.2 0 1.7-1 .8-2-1.2-1.4-1.7-2.6-1.9-5.6-.2-2.6-1.5-4.5-3.8-5.3-.1-.8-.8-1.4-1.7-1.4ZM10.5 19.7h5a2.5 2.5 0 0 1-5 0Z"/><path class="cut" d="M5.2 5.7 21 21.3"/><path d="M5.2 5.7 21 21.3"/></svg>'],
  ["Prepare one small space", "Clear only enough room for the material you need now.", '<svg viewBox="0 0 26 26"><g transform="translate(-29.3 -.3) scale(.19)"><rect class="f" x="170" y="20" width="88" height="75" rx="15"/><path class="hand" d="M204 44 216 84c-7-6-13-6-17-2-3 4 0 8 3 12l14 18c7 8 18 10 32 9 20-1 32-14 30-32l-3-15c-1-7-9-9-13-5-2-8-11-10-16-5-3-7-11-8-15-3l-6-20c-3-11-22-8-19 3Z"/></g></svg>'],
  ["Make comfort effortless", "Keep water nearby and adjust your chair before starting.", '<svg viewBox="0 0 26 26"><path class="f" d="M13 4.2c-.5 0-.8.3-1.1.7-2.3 3.3-4.7 6.7-4.7 10.1a5.8 5.8 0 0 0 11.6 0c0-3.4-2.4-6.8-4.7-10.1-.3-.4-.6-.7-1.1-.7Z"/></svg>'],
  ["Name the first tiny action", "Open the page, question, or file you will begin with.", SCOPE],
];
function openFocusWarmUp(task) {
  const ticked = new Set();
  const minutes = Math.min(90, Math.max(5, task.minutes || 25));
  const start = () => {
    closeAllPages();
    linkTask(task, minutes);
    select("focus");
  };
  const page = openPage({
    title: "Focus Warm-Up", back: "Home", className: "rounded readable",
    render(body) {
      body.innerHTML = `<div class="ap-wrap fw-page">
        <header class="fw-head"><p class="tab-caps" style="--tc:#ccd1fa">Optional focus warm-up</p>
          <h2 class="big-title" tabindex="-1">Switch your mind into study mode</h2>
          <p class="fw-lead">Try any tip that helps. Nothing here is required, and you can skip straight to the timer.</p></header>
        <div class="fw-task lum" style="--acc:${{ high: "#ff9230", low: "rgba(255,255,255,0.55)" }[task.priority] || "#b59ce3"}">${SCOPE}<b>Your one task: ${esc(task.title)}</b></div>
        <div class="fw-tips">${WARM_UP_TIPS.map(([title, text, icon], i) => `<button class="fw-tip ${ticked.has(i) ? "on" : ""}" type="button" data-fw="${i}" aria-pressed="${ticked.has(i)}">
          <span class="fw-check" aria-hidden="true">${ticked.has(i) ? I.check : ""}</span><span class="fw-ico" aria-hidden="true">${icon}</span>
          <span class="fw-text"><b>${title}</b><small>${text}</small></span></button>`).join("")}</div>
        ${ticked.size ? `<button class="btn primary wide" type="button" data-fw-go>${I.play}<span>I am ready to focus</span></button>` : ""}
        <button class="btn glass wide" type="button" data-fw-go><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4.6 6.3c0-1 .9-1.5 1.800-1l9.200 5.700V6c0-.5.3-.8.8-.8h2.200c.5 0 .8.3.8.8v12c0 .5-.3.8-.8.8h-2.200c-.5 0-.8-.3-.8-.8v-5l-9.200 5.700c-.9.5-1.800 0-1.800-1Z"/></svg><span>Skip warm-up</span></button>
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


function openFocusPicker(anchor) {
  const now = D.store.get("session.focusTask", "") ? D.store.get("session.focusTaskId", null) : null;
  popMenu(anchor, [
    { label: "Focus without a linked task", icon: I.dashCircle, checked: false, on: () => { unlinked = true; D.store.remove("session.focusOwn"); D.store.set("session.focusTask", ""); D.store.remove("session.focusTaskId"); render("focus"); } },
    ...openFocusTasks().slice(0, 10).map((t) => ({ label: t.title, icon: t.id === now ? I.checkCircleFill : I.circle, checked: t.id === now, on: () => linkTask(t) })),
  ], { width: 250, align: "center" });
}
function linkTask(t, minutes = null) {
  if (active()) return; // the one that's going stays
  unlinked = false;
  D.store.remove("session.focusOwn");
  D.store.set("session.focusTask", t.title);
  D.store.set("session.focusTaskId", t.id);
  // the length follows the task, like the app
  const length = minutes || t.minutes;
  if (length) D.store.set("session.focusLength", Math.min(90, Math.max(5, length)));
  render("focus");
}


function tickFocus() {
  const a = active();
  if (!a) return;
  const total = totalOf(a);
  const left = total - elapsed(a);
  if (left <= 0) {
    if (current === "focus" && !$("#tabs").hidden && !pagesOpen()) { endFocus(true); return; }
    // somewhere else in Session: a notification, like the app's, and the debrief waits on Focus
    if (!a.told) {
      setActive({ ...a, told: true });
      haptic(30);
      banner("Focus complete", a.task ? `You finished your focus block for ${a.task}. Return to SESSION to reflect.` : "Your focus session is complete. Return to SESSION to reflect.", () => goTo("focus"));
    }
    return;
  }
  const t = $("#f-time");
  if (t) {
    t.textContent = clock2(Math.ceil(left));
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

// The session is saved the moment it ends; the debrief then adds what became
// clearer, a card and tomorrow's step (completeFocusSession in the app)
function endFocus(timeUp) {
  const a = active();
  if (!a) return;
  clearInterval(focusTimer);
  const minutes = timeUp ? a.minutes : Math.max(1, Math.min(a.minutes, Math.ceil(elapsed(a) / 60)));
  setActive(null);
  const linked = D.tasks.all().find((t) => t.id === a.taskId);
  const task = a.task || linked?.title || "Focus session";
  const before = a.stressBefore || 3;
  const entry = D.logSession({ seconds: minutes * 60, kind: "focus", mode: challenge()[0], task, subject: linked?.subject || "", explain: "", nextStep: "", stressBefore: before, stressAfter: before });
  haptic(30);
  if (current === "focus" && !$("#tabs").hidden) render("focus");
  openDebrief({
    task, minutes, subject: linked?.subject || "", stressBefore: before, linked: Boolean(linked), fullTime: timeUp,
    onFinish(r) {
      const subject = r.subject || linked?.subject || "";
      const lines = ["Saved to Study Journal"];
      D.log.update(entry.id, { subject, explain: r.learning, nextStep: r.next, stressAfter: r.stressAfter });
      if (r.question && r.learning && subject) {
        D.cards.add({ id: D.uid(), question: r.question, answer: r.learning, context: r.learning, topic: task, subject, due: D.today(), interval: 0 });
        lines.push("Memory card ready for review");
      }
      if (r.next) {
        D.tasks.add({ id: D.uid(), title: r.next, subject, kind: "study", priority: "normal", due: D.dayString(1), time: "18:00", minutes: Math.max(10, Math.min(60, minutes)), progress: 0, done: false });
        lines.push("Tomorrow’s task added");
      }
      if (r.done) {
        D.tasks.update(linked.id, { done: true, progress: 100, completedAt: D.today() });
        lines.push("Linked task completed");
      }
      const days = studyStreak().current();
      if (days > 1) lines.push(streakPhrase(days));
      D.store.remove("session.focusChallenge");
      D.store.remove("session.focusOwn");
      render();
      return lines;
    },
  });
}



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
  const goal = D.settings.goalOn(selectedDay);
  const studied = D.minutesOn(selectedDay);
  const dayClasses = tt.filter((c) => c.day === D.isoWeekday(selectedDay)).sort((a, b) => a.start - b.start);
  const dayTests = tests.filter((t) => t.date === selectedDay).sort((a, b) => (a.time || "08:00").localeCompare(b.time || "08:00"));
  const dayTasks = tasks.filter((t) => t.due === selectedDay && !t.archivedAt).sort((a, b) => (a.time || "18:00").localeCompare(b.time || "18:00"));
  const now = D.nowMinutes();
  const isToday = selectedDay === D.today();
  // the day's cards name the date; the classes say Tomorrow and Yesterday too (dayTitle in the app)
  const dayLabel = isToday ? "Today" : D.toDate(selectedDay).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const classesLabel = selectedDay === D.dayString(1) ? "Tomorrow" : selectedDay === D.dayString(-1) ? "Yesterday" : dayLabel;

  el.innerHTML = `
    <header class="tab-head with-a11y">
      ${a11yButton()}
      <p class="tab-caps" style="--tc:#7ab8e6">Schedule</p>
      <h1 class="big-title" tabindex="-1">Your days and deadlines</h1>
      <p class="muted lead">Tests, tasks and classes, one day at a time.</p>
    </header>

    <article class="acard cal" data-col="l">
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
      const r = 29, c = 2 * Math.PI * r;
      const line = share >= 1 ? "Goal reached. Anything more is a bonus." : studied === 0 ? (isToday ? "Two minutes is a start." : "No focus that day.") : "of focus, toward your daily goal";
      return `<article class="acard today-ring" data-col="r" aria-label="${esc(dayLabel)}: ${studied} of ${goal} minutes. ${line}">
        <svg class="tr-ring" viewBox="0 0 58 58" aria-hidden="true"><defs><linearGradient id="tr-ring" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="58" y2="0"><stop stop-color="#684896"/><stop offset=".5" stop-color="#8f67c7"/><stop offset="1" stop-color="#4d3071"/></linearGradient></defs><circle cx="29" cy="29" r="${r}" class="trk"/>
          <circle cx="29" cy="29" r="${r}" class="arc ${share >= 1 ? "done" : ""}" stroke-dasharray="${(c * Math.max(share, 0.001)).toFixed(1)} ${c.toFixed(1)}"/></svg>
        <b class="tr-pct" aria-hidden="true">${Math.round(share * 100)}%</b>
        <div class="tr-text" aria-hidden="true"><small>${esc(dayLabel.toUpperCase())}</small><strong>${studied} of ${goal} minutes</strong><span>${line}</span></div>
      </article>`;
    })()}

    ${inColumn("l", upcomingTestsCard(tests))}
    ${inColumn("l", planWeekRow(tests.some((t) => t.date >= D.today())
      ? "A few short sessions before each test, spread over the next 7 days."
      : "Your homework and reviews, spread over the next 7 days."))}

    <article class="acard sched-card" data-col="r">
      <div class="card-head sched-headrow"><div><p class="tab-caps small" style="--tc:#ccd1fa">Planned</p><h2 class="sched-day">${esc(dayLabel)}</h2></div>
        <div class="sched-btns">
          <button class="add-pill" type="button" data-act="add-event" aria-label="Add a test or event">${I.plus}<span>Test</span></button>
          <button class="add-pill" type="button" data-act="add-item" aria-label="Add a task">${I.checklist}<span>Task</span></button>
        </div></div>
      ${dayTests.map(eventRow).join("")}
      ${dayTasks.map(dayTaskRow).join("")}
      ${!dayTests.length && !dayTasks.length ? `<p class="muted big-empty">Nothing planned for this day yet.</p>` : ""}
    </article>

    ${inColumn("r", classesCard(tt, dayClasses, isToday, now, classesLabel))}`;
  cardColumns(el);
}

// one test or event of the day: a tap opens its details (eventRow in the app)
function eventRow(t) {
  const type = eventType(t);
  const done = t.status === "completed" || t.result;
  const detail = [type.label, t.time || "08:00", t.subject, t.room && room(t.room), done && "Completed"].filter(Boolean).join(" · ");
  return `<button class="ev-row" type="button" data-assess="${t.id}" aria-label="${esc(t.title)}, ${esc(detail)}. Opens details, reflection, and rescheduling options">
    <span class="ev-ico" style="--ec:${type.color}">${type.icon}</span><span class="ev-text"><b>${esc(t.title)}</b><small>${esc(detail)}</small></span>
    ${done ? `<i class="ev-mark done">${I.checkCircleFill}</i>` : type.test ? `<i class="ev-mark">${I.flagFill}</i>` : ""}${I.chev}</button>`;
}
function dayTaskRow(t) {
  const line = [TASK_KINDS[t.kind] || "Study task", { low: "Low", high: "High" }[t.priority] || "Normal", `${t.minutes || 25} min`, `${t.progress ?? (t.done ? 100 : 0)}%`].join(" · ");
  return `<div class="dt-row ${t.done ? "done" : ""}"><button class="dt-check" type="button" data-toggle-task="${t.id}" aria-label="${t.done ? "Mark as not done" : "Mark as done"}: ${esc(t.title)}">${t.done ? I.checkCircleFill : I.circle}</button>
    <span class="ev-text"><b>${esc(t.title)}</b><small>${esc(line)}</small></span>
    <button class="dt-more" type="button" data-day-task="${t.id}" aria-label="More options for ${esc(t.title)}">${I.dots}</button></div>`;
}
function dayTaskMenu(anchor, id) {
  const task = D.tasks.all().find((x) => x.id === id);
  popMenu(anchor, [
    { label: "Edit task", icon: I.compose, on: () => openTaskComposer({ task, onSave: () => { selectedDay = D.tasks.all().find((x) => x.id === id)?.due || selectedDay; calMonth = selectedDay.slice(0, 7); render(); } }) },
    { label: "Move to tomorrow", icon: I.calPlus, on: () => { selectedDay = D.dayString(1, D.toDate(task.due)); calMonth = selectedDay.slice(0, 7); D.tasks.update(id, { due: selectedDay, ...reopened(task) }); render(); } },
    { label: "Delete", icon: I.trash, danger: true, on: () => { D.tasks.remove(id); render(); } },
  ], { width: 240 });
}

// Between Today and the day's Schedule: the next tests and quizzes, soonest first
// (UpcomingAssessmentsCard in the app). A tap opens what you can do with one.
function upcomingTestsCard(tests) {
  const next = tests.filter((t) => t.date >= D.today() && eventType(t).test && t.status !== "completed" && !t.result)
    .sort((a, b) => `${a.date} ${a.time || ""}`.localeCompare(`${b.date} ${b.time || ""}`)).slice(0, 4);
  if (!next.length) return "";
  // "COMING UP": each test with how soon it is (UpcomingAssessmentsCard)
  return `<article class="acard upc-card calm" data-grows>
    <p class="tab-caps small" style="--tc:#ff9230">Coming up</p>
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
      <em class="upc-when ${tone} ${days > 1 ? "short" : ""}">${when}</em>${days > 1 ? `<span class="upc-days" style="--tn:${days <= 3 ? "#ffd600" : "#b59ce3"}" aria-hidden="true"><b>${days}</b>days</span>` : ""}</button>`;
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
      <p class="cls-note">${I.calPlus}<span>No timetable yet. Set it up once in Settings (the gear on Home), and your classes show up here every day.</span></p>
      <button class="text-btn" type="button" data-act="timetable">${I.calPlus}<span>Set up timetable</span></button></article>`;
  }
  if (!dayClasses.length) {
    const weekend = D.isoWeekday(selectedDay) > 5;
    const name = D.toDate(selectedDay).toLocaleDateString("en-US", { weekday: "long" });
    return `<article class="acard cls-card" id="cls-card">${head}
      <p class="cls-note day-off">${I.sun}<span>${weekend ? `No school on ${name}.` : "No classes on this day."}</span></p></article>`;
  }
  const next = isToday ? dayClasses.find((c) => c.start > now) : null;
  const lessons = lessonNumbers(tt);
  const rows = dayClasses.map((c) => {
    const live = isToday && c.start <= now && now < c.end;
    const past = isToday && c.end <= now;
    const wait = c.start - now;
    const timing = live ? `${plural(c.end - now, "minute")} left` : past ? "Done" : c === next && wait < 60 ? `Starts in ${plural(wait, "minute")}` : "";
    const time = `${D.minutesToClock(c.start)}–${D.minutesToClock(c.end)}`;
    const detail = [timing, c.room ? room(c.room) : ""].filter(Boolean).join(" · ");
    const pill = live ? `<span class="now-pill">NOW</span>` : c === next ? `<span class="next-pill">NEXT</span>` : "";
    // like the app's classRow: lesson number, the subject's tile, name and detail, the time on the right
    return `<li class="cls-row ${live ? "live" : ""} ${past ? "past" : ""}" style="--c:${isMono() ? "#b59ce3" : subjectColor(c.subject)}">
        <span class="cls-no">${lessonBadge(lessons.get(c.id))}</span>
        <span class="cls-ico">${subjectIcon(c.subject)}</span>
        <span class="cls-text"><b><span>${esc(c.subject)}</span>${pill}</b><span class="cls-time under">${time}</span>${detail ? `<small>${esc(detail)}</small>` : ""}</span>
        <span class="cls-time">${time}</span>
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
    const done = D.warmedUp(c.id, day);
    return `<button class="wu-btn ${done ? "done" : ""}" type="button" data-lesson="${esc(c.id)}" data-room="${esc(c.room || "")}" data-warmup="${esc(c.subject)}" data-when="${esc(when)}" data-date="${day}" style="--c:${subjectColor(c.subject)}">
      <span class="wu-ico">${done ? I.checkCircleFill : I.bolt}</span>
      <span class="wu-text"><b>${done ? `Warmed up for ${esc(c.subject)}` : `Warm up for ${esc(c.subject)} · 2 min`}</b><small>${esc(when)} · from your notes</small></span>${I.chev}</button>`;
  }
  return "";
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
    <span class="tile ice">${I.trayFull}</span>
    <span class="sw-set-text"><b>Sample week</b><small>${on ? "Made-up notes, cards and plans are in. Your own work stays when they go." : "Made-up notes, cards and plans, so you can try everything."}</small></span>
    <button class="glass-cap" type="button" data-act="${on ? "sample-clear" : "sample-week"}" aria-label="${on ? "Remove the sample week" : "Load the sample week"}">${on ? "Remove" : "Load"}</button></div>`;
}

function openSettings() {
  const page = openPage({
    title: "Settings",
    back: "Home",
    render(body) {
      body.innerHTML = `<div class="settings-page" data-cols="level">
        <header class="pg-head"><p class="caps">Settings</p><h1 class="big-title">Make SESSION yours</h1>
          <p class="muted">Set these up once. The rest of the app follows them.</p></header>
        ${customizeCard()}
        <article class="acard" data-col="l">
          <h2 class="ch tiled" style="--tile:#8e8e93">${I.gear}<span>General</span></h2>
          <button class="set-row" type="button" data-act="reminders"><span class="tile orange">${I.bellBadge}</span><b>Reminders</b>${I.chev}</button>
          <button class="set-row" type="button" data-act="privacy"><span class="tile green">${I.hand}</span><b>Privacy & data</b>${I.chev}</button>
          ${sampleWeekRow()}
        </article>
        <article class="acard" data-col="r">
          <h2 class="ch tiled" style="--tile:#00d2e0">${I.access}<span>Accessibility</span></h2>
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
      <h2 class="ch tiled" style="--tile:#6d7cff">${I.sliders}<span>Customize</span></h2>
      <p class="muted sub">Set up your school week once. Schedule then shows each day's classes and what's on now.</p>
      <button class="tt-card tt-inner" type="button" data-act="week-timetable">
        <span class="tt-ico">${I.ttStack}</span>
        <span class="rl-text"><small class="caps-lav">Weekly timetable</small>
          <b>${tt.length ? (todayCount ? `${plural(todayCount, "class", "classes")} today` : "No classes left today") : "Build your school week"}</b>
          <small>${tt.length ? (isMono() ? "Monochrome schedule is on" : "Subject colours and rooms stay easy to scan.") : "Add class times and optional rooms once, then see every day at a glance."}</small></span>
        ${I.chev}
      </button>
    </article>`;
}



const newTask = () => openTaskComposer({ day: current === "schedule" ? selectedDay : null, onSave: () => render() });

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
    if (!(await askFirst("Restore this backup?", `It replaces everything on this device with the backup from ${when}.`, "Restore"))) return;
    D.restoreBackup(backup);
    location.reload();
  } catch {
    toast("That file isn’t a Session backup.");
  }
});

// ======================================================================
// PROGRESS
// ======================================================================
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

// The week in minutes while every day is under an hour, in hours after that
// (WeekHours in the app), on a scale where one minute never looks like a mountain.
function weekHours(perDay) {
  const inMinutes = Math.max(...perDay) < 60;
  const values = perDay.map((m) => (inMinutes ? Math.round(m) : m / 60));
  const top = (inMinutes ? [10, 20, 30, 60] : [2, 4, 6, 8, 12, 16, 24]).find((s) => s >= Math.max(...values)) || 24;
  return {
    values, top,
    label: (i) => (inMinutes ? `${values[i]}m` : `${values[i].toFixed(1)}h`),
    axis: (v) => `${Number.isInteger(v) ? v : v.toFixed(1)}${inMinutes ? "m" : "h"}`,
  };
}
// the chart fills whatever height its card is given; the words keep their size
function trendChart(days, week) {
  const points = week.values.map((v, i) => `${((i + 0.5) * 100 / 7).toFixed(2)},${(100 - Math.min(1, v / week.top) * 100).toFixed(2)}`);
  return `<div class="trend" role="img" aria-label="Focused time: ${days.map((d, i) => `${D.weekdayShort(d)} ${week.label(i)}`).join(", ")}">
    <div class="tr-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path class="area" d="M${points[0].split(",")[0]},100 L${points.join(" L")} L${points[6].split(",")[0]},100 Z"/>
      <polyline class="line" vector-effect="non-scaling-stroke" points="${points.join(" ")}"/></svg></div>
    <div class="tr-y" aria-hidden="true">${[week.top, week.top / 2, 0].map((v) => `<span>${week.axis(v)}</span>`).join("")}</div>
    <div class="tr-x" aria-hidden="true">${days.map((d) => `<span>${D.weekdayShort(d)}</span>`).join("")}</div></div>`;
}

function renderProgress() {
  const el = $("#view-progress");
  const goal = D.settings.goal();
  const logs = D.log.all();
  const todayTasks = D.tasks.all().filter((t) => t.due === D.today());
  // like the app: the overview counts what you did yourself, the weekly review
  // and the trend every day's minutes, with the sample week's while it's in
  const total = D.focusTotals();
  const days = [6, 5, 4, 3, 2, 1, 0].map((n) => D.dayString(-n));  // the last seven days, ending today
  const perDay = days.map(D.minutesOn);
  const week = weekHours(perDay);
  // the journal reads the whole log, last seven days (StudyJournalCard)
  const weekLogs = logs.filter((e) => e.day > D.dayString(-7));
  const weekMin = D.sumMinutes(weekLogs);
  const calmer = weekLogs.filter((e) => (e.stressAfter ?? 0) < (e.stressBefore ?? 0)).length;
  const recent = logs.slice().sort((a, b) => (b.at || b.day).localeCompare(a.at || a.day)).slice(0, 2);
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
      <div><b class="mist">${total.minutes}m</b><span>Focused</span></div><i></i>
      <div><b class="lav2">${total.sessions}</b><span>Sessions</span></div><i></i>
      <div><b class="c-green">${todayTasks.filter((t) => t.done).length}/${todayTasks.length}</b><span>Tasks today</span></div>
    </article>

    ${streakCard()}

    ${story ? `<button class="acard week-card lum hw" data-col="l" type="button" data-act="story" aria-label="Your week, new. ${esc(recapLine(story.recap))}. Plays your week as a short story, once">
      <span class="wk-bars">${miniBars(story.recap)}</span>
      <span class="rl-text"><b>Your week<em class="wk-new">NEW</em></b><small>${esc(recapLine(story.recap))}</small></span>
      <span class="wk-play">${I.playCircle}</span>
    </button>` : ""}

    <article class="acard" data-col="l">
      <h2 class="ch tiled" style="--tile:#ff9230">${I.target}<span>Daily goal</span></h2>
      <p class="muted">Choose a realistic amount of focused study time for today.</p>
      <div class="goal-row"><b>${goal} minutes (${fmt(goal)})</b>
        <div class="stepper2" role="group" aria-label="Daily goal">
          <button type="button" data-goal="-15" aria-label="Lower the daily goal" ${goal <= 15 ? "disabled" : ""}>−</button><i></i><button type="button" data-goal="15" aria-label="Raise the daily goal" ${goal >= 600 ? "disabled" : ""}>+</button>
        </div></div>
    </article>

    <article class="acard journal-card" data-col="r">
      <div class="card-head"><div><h2 class="ch tiled" style="--tile:#8f67c7">${I.bookPages}<span>Study journal</span></h2>
        <p class="muted">${logs.length ? "A real record of what you studied, learned, and chose next." : "Your completed focus sessions will build a useful history here."}</p></div><span class="books">${I.books}</span></div>
      ${logs.length ? `<div class="metrics3 inner">
        <div><b class="mist">${weekMin}m</b><span>This week</span></div><i></i>
        <div><b class="lav2">${weekLogs.length}</b><span>Sessions</span></div><i></i>
        <div><b class="c-green">${calmer}</b><span>Felt calmer</span></div>
      </div>
      <ul class="journal2">${recent.map((e) => `
        <li><span class="check-g">${I.checkCircleFill}</span>
          <span class="j-text"><b>${esc(e.task || e.nextStep || "Focus session")}</b><small>${D.minutesOf(e)} min · ${stamp(e.at ? new Date(e.at) : D.toDate(e.day))}</small></span>
          ${e.explain ? `<span class="brain">${I.brain}</span>` : ""}</li>`).join("")}</ul>
      <button class="jc-btn" type="button" data-act="journal">${I.arrowCircle}<span>Open full journal</span></button>`
        : `<button class="jc-btn" type="button" data-act="focus-setup">${I.play}<span>Complete a focus session</span></button>`}
    </article>

    <article class="acard fills" data-col="l">
      <h2 class="ch tiled" style="--tile:#30d158">${I.calClock}<span>Weekly review</span></h2>
      <p class="muted">See where your focused time actually went and choose one adjustment for tomorrow.</p>
      <ul class="wr">${days.map((d, i) => `<li><span>${D.weekdayShort(d)}</span>
        <i><b style="width:${Math.min(1, week.values[i] / week.top) * 100}%"></b></i><em>${week.label(i)}</em></li>`).join("")}</ul>
    </article>

    <article class="acard fills" data-col="r">
      <h2 class="ch tiled" style="--tile:#7ab8e6">${I.chartLine}<span>Your weekly trend</span></h2>
      ${trendChart(days, week)}
    </article>`;
  cardColumns(el);
}

// FeatureTourView: everything SESSION does on one screen, each part one tap
// away, in the same order and words as the app. Two stops need the iPhone
// (Siri, widgets, a timetable from a photo); they say so instead of opening.
const TOUR_ICONS = {
  point: SF.hand, write: SF.scribble, size: SF.textSize, tortoise: SF.tortoise, speaker: SF.speaker, test: SF.calendarAlert,
  chart: SF.chart, wave: SF.wave, cards: SF.stack, table: SF.table, people: SF.person, rescue: SF.rescue, lock: I.lockShield, grid: SF.grid,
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
          ${pillar('data-tour-open="notes"', I.notes, "#ff9230", "Notes", "Key ideas while you write")}
          ${pillar('data-tour-open="languages"', I.langA, "#fa7366", "Languages", "Spanish, English, German or French")}
          ${pillar('data-tour-tab="progress"', TOUR_ICONS.chart, "#30d158", "Progress", "Your week, as a story")}
        </div>
        ${section("For every student")}
        <article class="acard lum tour-access" style="--acc:#00d2e0">
          <b class="ta-title">${I.access}<span>Accessibility is part of every screen</span></b>
          <p class="muted small">SESSION is made for students who read slowly, can’t see the page well, or can’t sit still for long.</p>
          <ul class="ta-list">
            <li>${TOUR_ICONS.speaker}Every page can be read out loud, word by word</li>
            <li>${TOUR_ICONS.point}Touch a line to hear it: Feel the page</li>
            <li>${TOUR_ICONS.write}Answer by writing, typing or saying it</li>
            <li>${TOUR_ICONS.size}Text grows with your device’s text size</li>
            <li>${I.access}Every button has a VoiceOver label</li>
            <li>${TOUR_ICONS.tortoise}Calm motion when movement is too much</li>
          </ul>
          <button class="soft-btn" type="button" data-tour-open="settings">${I.gear}<span>Accessibility settings</span></button>
        </article>
        ${stop(TOUR_ICONS.speaker, "#7ab8e6", "Read to me", "For slow or tired readers: your notes, a photographed page or a coach answer, read out loud while each word lights up. Word lists are read in their own language, then the meaning. Easy reading makes the letters bigger.", go("data-tour-do=read", "Listen to a page"))}
        ${stop(TOUR_ICONS.point, "#00d2e0", "Feel the page", "For students who can’t see the page well: touch your notes and hear the line under your finger. Key ideas pulse. Off until you turn it on.", go("data-tour-do=feel", feelOn ? "On — try it" : "Turn on and try"))}
        ${section("Start here")}
        ${stop(TOUR_ICONS.test, "#ff9230", "Ready by the test", "Write “test Friday” on your page and SESSION notices. Your cards come back so the last review is the day before, and the test joins your deadlines.", go("data-tour-do=intro", "Try it"))}
        ${stop(I.notes, "#ff9230", "Notes that find what matters", "Type, dictate or snap the board. While you write, SESSION shows the key ideas, or spots a word list and its language. One tap turns the note into your first two minutes.", go('data-tour-open="notes"', "Open Notes"))}
        ${section("Every day")}
        ${stop(I.langA, "#fa7366", "Learn words", "A path in Spanish, English (for Hungarian speakers), German or French: a two-minute level check first, so the path starts at your level, from A1 to C1. Then a few new words a day, said in their own language and checked when you write or say them. Your level grows only with words that stayed. Your own word lists count too.", go('data-tour-open="languages"', "Start learning"))}
        ${stop(I.talk, "#b59cf0", "Talk it through", "Explain your cards out loud. Your study buddy asks, nudges instead of telling, and says what you’ve got. Apple Intelligence where your device has it.", go("data-tour-do=talk", "Try it"))}
        ${stop(TOUR_ICONS.chart, "#7ab8e6", "Your week, as a story", "Every Sunday evening it waits on Progress: how often you started, how two minutes grew, how it felt, what stayed and which test is next. It plays by itself, and you can share it as a picture. Load the sample week first to see a full one.", go("data-tour-do=week", "Play my week"))}
        ${stop(TOUR_ICONS.wave, "#6d7cff", "Ask Siri when you’re stuck", "Say “I can’t get started with SESSION” and the first two minutes open. It’s in Spotlight, Shortcuts and Control Center too.", iphone)}
        ${stop(TOUR_ICONS.grid, "#b59ce3", "On your Home Screen", "Your next step and your streak as widgets, on the Home Screen and the Lock Screen. One tap and you’ve begun.", iphone)}
        ${section("More in SESSION")}
        ${stop(TOUR_ICONS.cards, "#7ab8e6", "Cards that come back", "They return just before you’d forget them. Write or type the missing word and it’s checked on this device — missed ones come back tomorrow.", go("data-tour-do=review", "Open"))}
        ${stop(TOUR_ICONS.table, "#00d2e0", "Timetable from a photo", "Snap your timetable once. SESSION shows what’s on now and what’s next.", iphone)}
        ${stop(I.bolt, "#ffd600", "Warm up before class", "Two minutes before Physics: two questions, then the three ideas from your own Physics notes. Shows up with today’s classes on Schedule once your timetable is in.", go('data-tour-tab="schedule"', "See it on Schedule"))}
        ${stop(TOUR_ICONS.people, "#ff9230", "Teach it back", "Explain a topic as if to a 12-year-old. SESSION shows what your explanation is missing.", go("data-tour-do=teach", "Try it"))}
        ${stop(TOUR_ICONS.rescue, "rgba(255, 66, 69, 0.86)", "Exam Rescue", "A test tomorrow? Turn the hours you have left into a realistic plan.", go("data-tour-do=rescue", "Try it"))}
        ${stop(I.calendar, "#5b59a8", "Deadlines and exams", "Add a test once. SESSION counts down to it and asks how it went afterwards.", go('data-tour-tab="schedule"', "Open"))}
        <p class="tour-foot">${TOUR_ICONS.lock}<span>Everything runs on this device. No account, no internet needed.</span></p>
      </div>`;
    },
  });
  page.body.addEventListener("click", (e) => {
    // the whole card is one button, as in the app
    const b = e.target.closest("button") || e.target.closest(".tour-stop")?.querySelector("button");
    if (!b) return;
    const d = b.dataset;
    if (d.tourSample !== undefined) { D.loadSampleWeek(); haptic(30); page.rerender(); render(); return; }
    if (d.tourTab) { closeAllPages(); select(d.tourTab); return; }
    if (d.tourOpen) {
      closeAllPages();
      ({ notes: () => openNotesPage(), languages: openLanguages, settings: openSettings })[d.tourOpen]?.();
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


// PrivacyCenterView: what's kept on this device, how to take it with you,
// and how to delete it. Only what a browser needs on top: restoring a
// backup and bringing work over from Safari.
function openPrivacy() {
  const counts = [
    [D.tasks.all().length, "Tasks", "#ccd1fa"],
    [D.library.all().filter((n) => n.file).length, "Materials", "#b59ce3"],
    [D.cards.all().length, "Cards", "#30d158"],
    [D.log.all().length, "Journal", "#ff9230"],
  ];
  const last = D.store.get("session.lastBackup", null);
  // what a button covers, line by line, where there's room for it
  const points = (c, rows) => `<ul class="pc-points" style="--c:${c}">${rows.map(([icon, text]) => `<li>${icon}<span>${text}</span></li>`).join("")}</ul>`;
  openPage({
    title: "Privacy Center", back: "Settings",
    render(body) {
      body.innerHTML = `<div class="ap-wrap settings-page pc-page" data-cols="level">
        <header class="pc-head"><p class="tab-caps" style="--tc:#30d158">${I.hand}<span>Your data, your device</span></p>
          <h2 class="big-title" tabindex="-1">Privacy Center</h2>
          <p class="pc-lead">SESSION keeps your study space local. Your materials and study history are never sent to a SESSION server.</p></header>
        <article class="acard pc-card">
          <div class="pc-row"><span class="tile green">${I.lockShield}</span><div><b>Stored on this device</b>
            <p>Your notes, plans, study materials, flashcards, journal entries, and reflections stay in this browser’s storage. Coaching stays on-device.</p></div></div>
          <div class="pc-counts">${counts.map(([n, label, c]) => `<div><b style="color:${c}">${n}</b><small>${label}</small></div>`).join("<i></i>")}</div>
        </article>
        <article class="acard pc-card foot-btn" data-col="l">
          <h3 class="pc-title"><span style="--c:#30d158">${I.shareFill}</span>Export your study data</h3>
          <p class="pc-text">Create a readable data file with everything in SESSION, to keep or to move to another device.</p>
          ${points("#30d158", [[I.notes, "Notes, handwriting and Coach chats"], [I.checklist, "Tasks, tests and your timetable"], [SF.stack, "Memory cards and your own words"], [SF.chart, "Journal, progress and reflections"], [SF.folder, "Your uploaded materials"]])}
          <button class="pc-export" type="button" data-act="backup">${I.docUp}<span>Export all study data</span>${I.upRight}</button>
          <p class="pc-small">${last ? `Last export: ${new Date(last).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "No export yet."} <button class="pc-link" type="button" data-act="restore">Restore from a file</button></p>
          ${standalone ? `<button class="pc-link" type="button" data-act="paste-work">Bring my work from Safari</button>` : ""}
        </article>
        <article class="acard pc-card foot-btn" data-col="r">
          <h3 class="pc-title"><span style="--c:#ff4245">${I.trashFill}</span>Delete all study data</h3>
          <p class="pc-text">This permanently removes your name, notes, plans, calendar, flashcards, words, uploaded materials, coach chats, journal, progress, and reflections from SESSION on this device. Files you exported stay under your control.</p>
          ${points("#ff4245", [[SF.questionFill, "SESSION asks once more before anything goes"], [SF.undoFill, "After that it can’t be undone"], [I.shareFill, "Export first if you want a copy"]])}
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
  const due = D.dueCards().length;
  const cls = D.nextClass();
  const test = D.tests.all().filter((t) => !t.result && t.status !== "completed" && t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  const sunday = new Date();
  sunday.setDate(sunday.getDate() + ((7 - sunday.getDay()) % 7));
  sunday.setHours(18, 0, 0, 0);
  if (sunday <= new Date()) sunday.setDate(sunday.getDate() + 7);
  const short = (date, opts = {}) => date.toLocaleDateString("en-US", { month: "short", day: "numeric", ...opts });
  const cards = [
    ["l", SF.stack, "#30d158", "Cards to review", "Home and Review always show what’s back today. Two minutes a day is enough.", "Due now", due ? `${due} card${due === 1 ? "" : "s"}` : "Nothing"],
    ["r", SF.calendar, "#0091ff", "Your next class", "Schedule shows the class that’s on now and the one that’s next.", "Next", cls ? `${esc(cls.subject)} · ${cls.when}` : "No classes yet"],
    ["l", eventType(test).icon, "#ff9230", "The next test", "SESSION counts down to it, and asks how it went afterwards.", "Next", test ? `${esc(test.title)} · ${short(D.toDate(test.date), { weekday: "short" })}` : "No tests yet"],
    ["r", '<svg viewBox="0 0 24 24"><path class="f" d="M7 4.6c0-1.3 1.4-2 2.5-1.4l11 6.5c1.1.7 1.1 2.2 0 2.9l-11 6.5c-1.1.7-2.5-.1-2.5-1.4Z" transform="translate(-1 .8)"/></svg>', "#7ab8e6", "Your week, on Sunday", "From 6 pm on Sunday your week waits on Progress as a short story. Watch it once. The numbers stay in Progress.", "Next one", `${short(sunday)} at 18:00`],
  ];
  openPage({
    title: "Notifications", back: "Settings",
    render(body) {
      body.innerHTML = `<div class="ap-wrap settings-page pc-page rem-page" data-cols="rows">
        <header class="pc-head"><p class="tab-caps" style="--tc:#ff9230">${I.bellBadge}<span>Stay on track</span></p>
          <h2 class="big-title" tabindex="-1">Reminders that respect your time</h2>
          <p class="pc-lead">Choose the few prompts that genuinely help. SESSION uses local notifications only — no account or server is involved.</p></header>
        <article class="acard pc-card">
          <div class="pc-row"><span class="tile orange">${I.bell}</span><div><b>Reminders need the iPhone app</b>
            <p>A web page can’t ring at the right time without a server, and SESSION doesn’t use one, so nothing leaves your device.</p></div></div>
        </article>
        ${cards.map(([col, icon, c, title, text, label, value]) => `<article class="acard pc-card rem-card" data-col="${col}"><h3 class="pc-title"><span style="--c:${c}">${icon}</span>${title}</h3><p class="pc-text">${text}</p><p class="rem-fact"><span>${label}</span><b>${value}</b></p></article>`).join("")}</div>`;
    },
  });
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
  if (d.cal) {
    const [y, m] = calMonth.split("-").map(Number);
    const next = new Date(y, m - 1 + Number(d.cal), 1, 12);
    calMonth = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
    renderSchedule();
    return;
  }
  // a task's play button on Home's Today's Plan opens the optional warm-up first, like the app
  if (d.focusTask) {
    const task = D.tasks.all().find((x) => x.id === d.focusTask);
    if (task) openFocusWarmUp(task);
    return;
  }
  // a tab in the bar: like iOS, back to that tab's own screen, whatever was open on top
  if (d.tabGo) { if (t.closest(".tabbar") && pagesOpen()) closeAllPages(); select(d.tabGo); return; }
  if (d.toggleTask) {
    toggleTask(d.toggleTask);
    render();
    const task = D.tasks.all().find((x) => x.id === d.toggleTask);
    if (current === "home" && task?.done) niceWork(task.title);
    return;
  }
  if (d.focusPick) {
    const task = D.tasks.all().find((x) => x.id === d.focusPick);
    if (task) { haptic(); linkTask(task); }
    return;
  }
  if (d.dayTask) { dayTaskMenu(t, d.dayTask); return; }
  if (d.assess) { openAssessment(d.assess, { onChange: () => render(), closesWhenDone: t.classList.contains("checkin-row") }); return; }
  if (d.cls) { pageDay(Number(d.cls)); return; }
  if (d.day) { selectedDay = d.day; renderSchedule(); return; }
  if (d.warmup) { openClassWarmUp({ lesson: d.lesson, subject: d.warmup, when: d.when, date: d.date, room: d.room }); return; }
  if (d.goal) {
    D.settings.setGoal(Math.min(600, Math.max(15, D.settings.goal() + Number(d.goal))));
    render();
    return;
  }

  switch (d.act) {
    case "review": openReview(); break;
    case "add-item": newTask(); break;
    case "sample-week": D.loadSampleWeek(); haptic(15); render(); break;
    case "sample-clear": D.clearSampleWeek(); haptic(15); render(); break;
    case "intro": startIntro(); break;
    case "two-next": { const n = nextTwoMinutes(); if (n) startExperience(n.page); else startIntro(); break; }
    case "timetable":
    case "week-timetable": openTimetable({ back: current === "schedule" && !pagesOpen() ? "Schedule" : "Settings" }); break;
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
    case "reset-all": eraseEverything(); break;
    case "focus-start": {
      const task = D.store.get("session.focusTask", "");
      // the length it was set to: the slider can only show steps of five
      const minutes = D.store.get("session.focusLength", 25);
      const taskId = task ? D.store.get("session.focusTaskId", null) : null;
      D.store.set("session.focusLength", minutes);
      setActive({ task: D.tasks.all().find((x) => x.id === taskId)?.title || task, taskId, minutes, start: Date.now(), paused: 0, pausedAt: null, stressBefore: D.store.get("session.stressBefore", 3) });
      haptic(20);
      startFocusTimer();
      render("focus");
      break;
    }
    case "focus-pause": {
      const a = active();
      if (a.pausedAt) { a.paused += Date.now() - a.pausedAt; a.pausedAt = null; } else a.pausedAt = Date.now();
      setActive(a);
      haptic();
      render("focus");
      break;
    }
    case "focus-finish": endFocus(false); break;
    case "focus-reset":
      // like the app: the timer goes back to the start of the same length and nothing is logged
      clearInterval(focusTimer);
      setActive(null);
      haptic();
      render("focus");
      break;
    case "search": openSearch(); break;
    case "get-app": openGate(); break;
    case "paste-work": pasteWork(); break;
    case "pick-focus-task": openFocusPicker(t); break;
    case "cal-today": calMonth = D.today().slice(0, 7); selectedDay = D.today(); renderSchedule(); break;
    case "add-event": openEventForm({ day: selectedDay, onSaved: showDay }); break;
    case "notes": openNotesPage(); break;
    case "language": startLanguage(); break;
    case "languages": openLanguages(); break;
    case "tour": openTour(); break;
    case "plan-menu":
      popMenu(t, [
        { label: "Plan my week", icon: I.sparkles, on: planWeek },
        { label: "Add a task", icon: I.plus, on: newTask },
      ], { width: 220 });
      break;
    case "focus-setup": openFocusSetup(); break;
    case "journal": openJournal(); break;
    case "privacy": openPrivacy(); break;
    case "settings": openSettings(); break;
    case "reminders": openReminders(); break;
  }
}
async function eraseEverything() {
  if (!(await askFirst("Delete everything?", "This removes all your notes, cards, plans and progress on this device. It can’t be undone.", "Delete everything"))) return;
  D.resetEverything();
  location.reload();
}
function showDay(day) {
  selectedDay = day;
  calMonth = day.slice(0, 7);
  render();
}

$("#tabs").addEventListener("change", (e) => {
  const key = e.target.dataset?.pref;
  if (!key) return;
  prefs.set(key, e.target.checked);
  applyPrefs();
});

$("#tabs").addEventListener("input", (e) => {
  if (e.target.id !== "focus-len") return;
  const v = Number(e.target.value);
  D.store.set("session.focusLength", v);
  e.target.style.setProperty("--p", `${((v - 5) / 85) * 100}%`);
  $("#len-label").textContent = `${v} min`;
  $("#f-time").textContent = clock2(v * 60);
  $("#setup-sub").textContent = setupSub(v);
  $("#focus-mode").textContent = `${v}m`;
});

// keep a running focus going across reloads and tabs
if (active()) startFocusTimer();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (active()) tickFocus();
  askAboutTest();
});

// A test that has just been: SESSION asks how it went, by itself and only once
// (presentPendingAssessmentIfNeeded in the app). When it's answered, the next one.
function askAboutTest() {
  if (document.hidden || pagesOpen() || $("#tabs").hidden) return;
  const test = testToAskAbout();
  if (!test) return;
  haptic();
  openAssessment(test.id, { onChange: () => render(), closesWhenDone: true });
}

export { render as renderTab };

// ---------- what the pages and the Coach ask the tabs to do ----------
const goTo = (tab) => { closeAllPages(); if (current !== tab || $("#tabs").hidden) showTabs(tab); };
setPageHooks({
  focus: openFocusWarmUp,
  // one session set up from the journal: Focus is ready with it, Begin starts it
  startFocus({ task, minutes, stressBefore, challenge: why }) {
    if (!active()) {
      if (task) { unlinked = false; D.store.set("session.focusTask", task); D.store.set("session.focusOwn", true); D.store.remove("session.focusTaskId"); }
      D.store.set("session.focusChallenge", why);
      D.store.set("session.focusLength", minutes);
      D.store.set("session.stressBefore", stressBefore);
    }
    goTo("focus");
    render("focus");
  },
  day(day) { goTo("schedule"); showDay(day); window.scrollTo(0, 0); },
  materials: openMaterials,
  refresh: () => render(),
});
setCoachHooks({
  show: () => goTo("coach"),
  toast,
  refresh: () => render(),
  planWeek,
});
setCoachOpener((id) => openNoteInCoach(id, "explain"));

// whatever opened over the tabs, the tab shows the new numbers when it closes
onPagesClosed(() => { render(); setTimeout(askAboutTest, 500); });

// "Write a word list" on the language path: a note with an example to start from
onWriteWordList((course, sample) => {
  openNoteEditor(null, { title: `${course.name} words`, body: `${sample}\n`, subject: "Languages" });
});

setPlannerHooks({
  // a task's play button in the planner or a subject: the optional warm-up first
  warmUp: openFocusWarmUp,
  // Autopilot's ten minutes: straight to Focus, with that task
  focus(task, minutes) {
    linkTask(task, minutes);
    showTabs("focus");
  },
});
