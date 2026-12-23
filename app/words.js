// Learn words, like the app's LanguagesView: Spanish, English (for Hungarian
// speakers), German or French, a little every day. A level check first, so
// the path starts at A1, A2 or B1; then a few new words a day (more at a
// higher level), the ones that are back, and a level that only grows with
// words that stayed.
import * as D from "./data.js";
import { a11yButton } from "./a11y.js";
import { WORDS_PER_LEVEL, STAGES, stageLabel, unitsIn, placementQuestions, passesStage, newWordsPerDay, QUESTIONS_PER_STAGE, courseWords, newWordCard, planLine } from "./courses.js";
import { esc, haptic, highlight, openPage, sayWord, hearButton, SPEAKER } from "./ui.js";
import { mountRound } from "./review.js";
import { openBuddy } from "./buddy.js";

export const UNIT_ICONS = {
  people: '<svg viewBox="0 0 24 24"><circle class="f" cx="9" cy="8" r="3.5"/><path class="f" d="M2.5 19c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6z"/><circle class="f" cx="16.5" cy="8.5" r="2.8"/><path class="f" d="M16.5 13c3 0 5 2 5 5.5h-4.6c0-2-.7-3.9-2.2-5.3.6-.1 1.2-.2 1.8-.2z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path class="f" d="M12 3 2.5 11h2.5v9h5v-6h4v6h5v-9h2.5z"/></svg>',
  food: '<svg viewBox="0 0 24 24"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/></svg>',
  school: '<svg viewBox="0 0 24 24"><path class="f" d="M8 5a4 4 0 0 1 8 0h1.5A2.5 2.5 0 0 1 20 7.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5v-11A2.5 2.5 0 0 1 6.5 5zm2 0h4a2 2 0 0 0-4 0z"/><path class="cut" d="M8 12h8v4H8z"/></svg>',
  town: '<svg viewBox="0 0 24 24"><path class="f" d="M3 21V9l6-3v15zM10 21V3l11 4v14z"/><path class="cut" d="M13 9h1.5M16.5 9H18M13 12.5h1.5M16.5 12.5H18M13 16h1.5M16.5 16H18M5 12h2M5 15.5h2"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  walk: '<svg viewBox="0 0 24 24"><circle class="f" cx="13" cy="4" r="2"/><path d="M9 21l2.5-6 2.5 2.5V21M7.5 11.5 10 8l4 1 2 3.5h2.5M11.5 15 10 11"/></svg>',
  palette: '<svg viewBox="0 0 24 24"><path class="f" d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><g class="cut"><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/></g></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect class="f" x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  smile: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="9.5"/><path class="cut" d="M8 14.5c1 1.5 2.4 2.3 4 2.3s3-.8 4-2.3M9 9.5v.5M15 9.5v.5"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle class="f" cx="10" cy="9" r="4"/><path d="M10 2.5v1.5M3.5 9H2M4.9 3.9l1 1M15.1 3.9l-1 1"/><path class="f" d="M8 21a4 4 0 0 1 0-8 5 5 0 0 1 9.6-1.2A3.8 3.8 0 0 1 18 21z"/></svg>',
  plane: '<svg viewBox="0 0 24 24"><path class="f" d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5v5.5l-2.5 1.5v1.5L12 20l4.5 1.5V20L14 18.5V13z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path class="f" d="M12 20.5s-8.5-5.2-8.5-11A4.8 4.8 0 0 1 12 6.6a4.8 4.8 0 0 1 8.5 2.9c0 5.8-8.5 11-8.5 11z"/></svg>',
  music: '<svg viewBox="0 0 24 24"><path class="f" d="M9 17.5V5.5l11-2.5v12"/><circle class="f" cx="6.5" cy="17.5" r="3"/><circle class="f" cx="17.5" cy="15" r="3"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path class="f" d="M8 12V5a1.5 1.5 0 0 1 3 0v6V3.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v8.5c0 4.5-2.7 7.5-6.5 7.5-2.5 0-4-1-5.5-3L2.8 14a1.5 1.5 0 0 1 2.4-1.8L8 15z"/></svg>',
  bubbles: '<svg viewBox="0 0 24 24"><path class="f" d="M3 5.5A2.5 2.5 0 0 1 5.5 3h8A2.5 2.5 0 0 1 16 5.5v5a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3V13A2.5 2.5 0 0 1 3 10.5z"/><path d="M18 7.5h.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H18V19l-3-2.5h-3"/></svg>',
  case: '<svg viewBox="0 0 24 24"><rect class="f" x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path class="cut" d="M2.5 12.5h19"/></svg>',
  paper: '<svg viewBox="0 0 24 24"><path class="f" d="M4 4.5h13v14A2.5 2.5 0 0 0 19.5 21h-13A2.5 2.5 0 0 1 4 18.5z"/><path d="M17 8.5h3v10a2.5 2.5 0 0 1-2.5 2.5"/><path class="cut" d="M7 8h7M7 11.5h7M7 15h4"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  person: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="9.5"/><circle class="cut" cx="12" cy="9.5" r="3"/><path class="cut" d="M6.5 18c1.2-2.2 3.2-3.5 5.5-3.5s4.3 1.3 5.5 3.5"/></svg>',
  bulb: '<svg viewBox="0 0 24 24"><path class="f" d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.5.4.8 1 .8 1.7v.5h6V16c0-.7.3-1.3.8-1.7A6.5 6.5 0 0 0 12 2.5z"/><path d="M9.5 19.5h5M10.5 22h3"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><rect class="f" x="3.5" y="12" width="4.5" height="8.5" rx="1.2"/><rect class="f" x="9.75" y="7.5" width="4.5" height="13" rx="1.2"/><rect class="f" x="16" y="3.5" width="4.5" height="17" rx="1.2"/></svg>',
};

const SPELLED = ["Zero", "One", "Two", "Three", "Four", "Five", "Six"];
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
const ICON = {
  bubble: '<svg viewBox="0 0 24 24"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V17A2.5 2.5 0 0 1 4 14.5v-9Z"/><path class="cut" d="m8.8 14 3.2-8 3.2 8M10 11.2h4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4 4 9-9.5"/></svg>',
  checkCircle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.5 3 3 6-6.5"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.2-4.2 2.5-5.5.3 1.6 1 2.6 2 3C11 7.5 11.5 4.5 12 2z"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><circle cx="12" cy="12" r="3"/></svg>',
  pencil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
  talk: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h8A2.5 2.5 0 0 1 16 6.5v5a2.5 2.5 0 0 1-2.5 2.5H8l-3.5 3V14A2.5 2.5 0 0 1 3 11.5z"/><path d="M18 8.5h.5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H18V20l-3-2.5h-3"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
};

// ---------- the numbers Home and the path share ----------
export function homeLanguage() {
  const course = D.learningLanguage();
  const p = D.progressFor(course);
  const plan = p.todaysPlan();
  const streak = D.languageStreak();
  const doneToday = plan.isEmpty || (D.studiedWordsToday() && !plan.reviews.length);
  const started = p.cards.length > 0;
  const needsLevel = D.needsLevelCheck(course);
  const line = needsLevel ? "Check your level first: a short check before the first words."
    : started
    ? `Level ${p.level} · ${p.stage.code} · ${p.knownCount === 0 ? `${p.learningCount} learning` : `${p.knownCount} known`}${streak > 1 ? ` · ${streak} days in a row` : ""}`
    : `${SPELLED[p.newPerDay]} new words a day at your level.`;
  return { course, p, plan, streak, doneToday, started, needsLevel, line, planText: planLine(plan) };
}

function statsPanel(p, streak) {
  return `<article class="acard lw-stats lum" aria-label="Level ${p.level}. ${p.knownCount} known, ${p.learningCount} learning. ${WORDS_PER_LEVEL - p.towardNext} more for level ${p.level + 1}.">
    <div class="lw-level"><b>Level ${p.level}</b><span class="lw-stage" aria-label="Stage ${esc(stageLabel(p.stage))}">${p.stage.code}</span>${streak > 0 ? `<span class="lw-streak">${ICON.flame}${streak === 1 ? "1 day" : `${streak} days in a row`}</span>` : ""}</div>
    <span class="lw-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${WORDS_PER_LEVEL}" aria-valuenow="${p.towardNext}"><i style="width:${(p.towardNext / WORDS_PER_LEVEL) * 100}%"></i></span>
    <div class="lw-nums"><span><b class="mint">${p.knownCount}</b> known</span><span><b class="amber">${p.learningCount}</b> learning</span>
      <em>${WORDS_PER_LEVEL - p.towardNext} more for level ${p.level + 1}</em></div></article>`;
}

// ======================================================================
// The path
// ======================================================================
export function openLanguages() {
  const page = openPage({
    title: "Learn words", className: "rounded",
    back: "Home",
    render(body) {
      const course = D.learningLanguage();
      const p = D.progressFor(course);
      const plan = p.todaysPlan();
      const streak = D.languageStreak();
      const doneToday = D.studiedWordsToday() && !plan.reviews.length;
      const needsLevel = D.needsLevelCheck(course);
      const unitRow = (unit, i) => {
        const open = p.isOpen(i), currentUnit = p.currentUnitIndex === i, done = p.isDone(unit);
        const known = p.knownIn(unit), started = p.startedIn(unit);
        const tone = done ? "done" : currentUnit ? "current" : open ? "open" : "locked";
        const sub = done ? `All ${unit.words.length} known`
          : !open ? `Opens after ${course.units[i - 1]?.title || "the unit before"}`
          : currentUnit ? (started === 0 ? "Next up" : `Next up · ${started} of ${unit.words.length} met`)
          : `${known} of ${unit.words.length} known`;
        return `<button class="lw-unit ${tone}" type="button" data-unit="${i}" ${open ? "" : "disabled"} aria-label="${i + 1}. ${esc(unit.title)}. ${esc(sub)}">
          <span class="lw-uico">${open ? UNIT_ICONS[unit.icon] : UNIT_ICONS.lock}</span>
          <span class="lw-utext"><b>${i + 1}. ${esc(unit.title)}</b><small>${esc(sub)}</small>
            ${open ? `<span class="lw-ubar"><i style="width:${(known / unit.words.length) * 100}%"></i></span>` : ""}</span>
          ${done ? `<span class="lw-udone">${ICON.checkCircle}</span>` : open ? ICON.chev : ""}</button>`;
      };
      // the path in its three stages
      const units = STAGES.map((stage) => {
        const words = unitsIn(course, stage.id).flatMap((u) => u.words);
        const known = words.filter((w) => p.state(w) === "known").length;
        const here = p.stage.id === stage.id && p.currentUnitIndex !== null;
        return `<div class="lw-stagehead" role="heading" aria-level="3"><span class="lw-scode ${here ? "here" : ""}">${stage.code}</span><b>${stage.name}</b>
            <em class="${known === words.length ? "all" : ""}">${known === words.length ? "All known" : `${known} of ${words.length} known`}</em></div>`
          + course.units.map((unit, i) => (unit.stage === stage.id ? unitRow(unit, i) : "")).join("");
      }).join("");
      body.innerHTML = `<div class="ap-wrap">
        <div class="ap-head"><p class="caps-coral">${ICON.bubble}<span>Learn words</span></p>
          <h2 class="big-title" tabindex="-1" lang="${course.id}">${esc(course.greeting)}</h2>
          <p class="muted lead">${SPELLED[p.newPerDay]} new words a day at your level, and the ones that are back. Hear them, say them, and watch the words you know add up.</p></div>
        <div class="lw-picker" role="group" aria-label="Language">${D.COURSES.map((c) => `
          <button type="button" class="${c.id === course.id ? "on" : ""}" data-course="${c.id}" aria-pressed="${c.id === course.id}">
            <b>${esc(c.name)}</b><small>${esc(c.note || c.greeting)}</small></button>`).join("")}</div>
        ${needsLevel ? `<article class="acard lum lw-gate">
          <div class="lw-gate-top"><span class="lw-gate-ico" aria-hidden="true">${UNIT_ICONS.chart}</span><span class="lw-gate-time">${CLOCK}<span>About 2 min</span></span></div>
          <p class="lw-gate-caps">First step</p>
          <h3 class="lw-gate-title">Check your level first</h3>
          <p class="lw-gate-text">Before your first ${esc(course.name)} words: a short check, so your path starts at your level and the words you know don’t come up as new.</p>
          <div class="lw-gate-stages" role="img" aria-label="Your path starts at A1, A2 or B1">${STAGES.map((s) => `<span><b>${s.code}</b><small>${esc(s.name)}</small></span>`).join("")}</div>
          <button class="btn primary wide" type="button" data-words="level" aria-label="Check my level. Opens the ${esc(course.name)} level check">${ICON.play}<span>Check my level</span></button>
          <p class="lw-gate-foot">Every language starts with its own check.</p></article>
        <p class="lw-locked">${UNIT_ICONS.lock}<span>Your path opens after the check</span></p>
        <div class="lw-units lw-behind" aria-hidden="true" inert>${units}</div>` : `
        ${statsPanel(p, streak)}
        <div class="lw-today">
          <button class="btn primary wide" type="button" data-words="start" ${plan.isEmpty ? "disabled" : ""}>
            ${plan.isEmpty ? `${ICON.check}<span>All caught up</span>` : doneToday ? `${ICON.plus}<span>${plan.newWords.length} more words</span>` : `${ICON.play}<span>Today’s words</span>`}</button>
          <p class="muted small center">${esc(doneToday && !plan.isEmpty ? "Today’s words are done. More is a bonus." : planLine(plan))}</p></div>
        <div class="lw-pathhead"><p class="caps-dim">Your path</p><button class="lw-recheck" type="button" data-words="level">${UNIT_ICONS.chart}<span>Check my level</span></button></div>
        <div class="lw-units">${units}</div>
        <article class="acard lw-own lum">
          <h3>${ICON.camera}<span>Your own words</span></h3>
          <p class="muted">${p.ownWordCount === 0
            ? "Words from class count too. Paste or scan a word list in “Can’t get started?”, or write one in Notes like “el perro – the dog”."
            : `${p.ownWordCount} of your words come from your own lists. They come back with the rest.`}</p>
          <button class="pill-btn" type="button" data-words="write">${ICON.pencil}<span>Write a word list</span></button></article>`}
        <p class="lw-info">${ICON.info}<span>A word counts as known once you’ve remembered it on different days. Missed words come back sooner. Everything stays in this browser.</span></p>
      </div>`;
    },
  });
  page.page.addEventListener("page-refresh", () => page.rerender());
  page.body.addEventListener("click", (e) => {
    const c = e.target.closest("[data-course]");
    if (c) { haptic(); D.setLearningLanguage(c.dataset.course); page.rerender(); return; }
    const u = e.target.closest("[data-unit]");
    if (u) { openUnit(Number(u.dataset.unit)); return; }
    const w = e.target.closest("[data-words]");
    if (!w) return;
    if (w.dataset.words === "start") { haptic(); openDailyWords(); }
    if (w.dataset.words === "level") { haptic(); openPlacement(); }
    if (w.dataset.words === "write") openWordListNote();
  });
  return page;
}

// the eight words of a unit and how each one is going
function openUnit(index) {
  const course = D.learningLanguage();
  const unit = course.units[index];
  openPage({
    title: unit.title, className: "rounded",
    back: "Learn words",
    render(body) {
      const p = D.progressFor(course);
      body.innerHTML = `<div class="ap-wrap"><ul class="lw-words">${unit.words.map((w) => {
        const s = p.state(w);
        const label = { new: "New", learning: "Learning", known: "Known" }[s];
        return `<li><div><b lang="${course.id}">${esc(w.term)}</b><small lang="${course.meaningLanguage}">${esc(w.meaning)}</small></div>
          <em class="st-${s}">${label}</em>
          <button class="hear-round" type="button" data-hear="${esc(w.term)}" data-hear-lang="${course.id}" aria-label="Hear “${esc(w.term)}”">${SPEAKER}</button></li>`;
      }).join("")}</ul></div>`;
    },
  });
}

// "Write a word list": a note to fill in, then The First Two Minutes makes word cards
let wordListHandler = null;
export function onWriteWordList(fn) { wordListHandler = fn; }
function openWordListNote() {
  const course = D.learningLanguage();
  const sample = courseWords(course).slice(-3).map((w) => `${w.term} – ${w.meaning}`).join("\n");
  wordListHandler?.(course, sample);
}

// ======================================================================
// Today's words: meet the new ones, then answer every word of today
// ======================================================================
export function openDailyWords() {
  const course = D.learningLanguage();
  let stage = null;          // {meet: i} | "round" | {done: finished} | "caughtUp"
  let plan = null;
  let newIds = new Set();
  let roundCards = [];
  let talked = false;

  const progress = () => D.progressFor(course);
  const unitTitle = () => { const i = progress().currentUnitIndex; return i === null ? course.name : course.units[i].title; };

  function begin() {
    plan = progress().todaysPlan();
    newIds = new Set();
    if (plan.newWords.length) stage = { meet: 0 };
    else if (plan.reviews.length) startRound();
    else stage = "caughtUp";
  }

  // the new words become cards now, so the round can move them along
  function startRound() {
    const fresh = plan.newWords.map((w) => ({ id: D.uid(), ...newWordCard(course, w, D.today()) }));
    newIds = new Set(fresh.map((c) => c.id));
    if (fresh.length) D.cards.save([...D.cards.all(), ...fresh]);
    // the older words first, so the new ones aren't asked straight after meeting them
    roundCards = [...plan.reviews, ...fresh];
    stage = "round";
  }

  const head = (title) => `<div class="dw-head"><span class="dw-caps">${esc(title)}</span><span class="cover-btns">${a11yButton("glass")}<button class="pill-btn" type="button" data-dw="close">Close</button></span></div>`;

  function meet(body, i) {
    const word = plan.newWords[i];
    const last = i === plan.newWords.length - 1;
    body.innerHTML = `<div class="dw">${head(`${course.name} · ${unitTitle()}`.toUpperCase())}
      <div class="dw-meet" style="--tint:${highlight(i)}">
        <p class="dw-count">New word ${i + 1} of ${plan.newWords.length}</p>
        <div class="dw-word"><b lang="${course.id}">${esc(word.term)}</b><span lang="${course.meaningLanguage}">${esc(word.meaning)}</span></div>
        ${hearButton(word.term, course.id)}
        <p class="dw-say">Say it out loud twice.</p>
      </div>
      <div class="dw-actions"><button class="btn primary wide" type="button" data-dw="${last ? "try" : "next"}">${ICON.arrow}<span>${last ? "Now try them" : "Next word"}</span></button></div></div>`;
    // hear it straight away
    setTimeout(() => { if (stage?.meet === i) sayWord(word.term, course.id); }, 350);
  }

  function done(body, finished) {
    const p = progress();
    const newCount = finished.filter((f) => newIds.has(f.card.id)).length;
    const reviewed = finished.length - newCount;
    const firstTry = finished.filter((f) => f.outcome === "firstTry").length;
    const more = p.todaysPlan();
    const title = newCount === 0 ? (reviewed === 1 ? "1 word reviewed." : `${reviewed} words reviewed.`)
      : reviewed === 0 ? (newCount === 1 ? "1 new word." : `${newCount} new words.`)
      : `${newCount} new, ${reviewed} reviewed.`;
    body.innerHTML = `<div class="dw">${head(`${course.name} · ${unitTitle()}`.toUpperCase())}
      <div class="ap-wrap dw-done">
        <h2 class="big-title" tabindex="-1">${esc(title)}</h2>
        <p class="muted lead">${firstTry === finished.length
          ? "All right the first time. They come back tomorrow, then a little later each time."
          : `${firstTry} of ${finished.length} right the first time. The ones you missed come back tomorrow.`}</p>
        ${statsPanel(p, D.languageStreak())}
        ${newIds.size ? `<button class="btn glass wide" type="button" data-dw="talk">${ICON.talk}<span>${talked ? "Make another sentence" : "Make a sentence with them"}</span></button>` : ""}
        <button class="btn primary wide" type="button" data-dw="close">${ICON.check}<span>Done</span></button>
        ${more.newWords.length ? `<button class="btn link" type="button" data-dw="more">Feeling good? ${more.newWords.length} more words</button>` : ""}
      </div></div>`;
    haptic(25);
  }

  function caughtUp(body) {
    body.innerHTML = `<div class="dw">${head(course.name.toUpperCase())}
      <div class="dw-caught"><span class="dw-seal">${ICON.seal}</span><h2 class="big-title">All caught up.</h2>
        <p class="muted lead center">Your words come back on the day you’d start to forget them.</p></div>
      <div class="dw-actions"><button class="btn primary wide" type="button" data-dw="close">${ICON.check}<span>Done</span></button></div></div>`;
  }

  begin();
  const page = openPage({
    title: "Today’s words",
    cover: true,
    className: "words-cover rounded",
    render(body) {
      if (stage?.meet !== undefined) meet(body, stage.meet);
      else if (stage === "round") {
        body.innerHTML = `<div class="dw">${head(`${course.name} · ${unitTitle()}`.toUpperCase())}<div class="ap-wrap"><div class="rr-host"></div></div></div>`;
        mountRound(body.querySelector(".rr-host"), roundCards, {
          title: "TODAY’S WORDS",
          onRecord: (card, outcome) => D.recordReview(card.id, outcome),
          onFinish: (finished) => {
            D.addLanguageDay();
            const right = finished.filter((f) => f.outcome === "firstTry").length;
            D.reviews.add({ day: D.today(), right, total: finished.length });
            stage = { done: finished };
            page.rerender();
          },
        });
      } else if (stage?.done) done(body, stage.done);
      else caughtUp(body);
      body.scrollTop = 0;
    },
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-dw]");
    if (!b) return;
    switch (b.dataset.dw) {
      case "close": page.close(); break;
      case "next": stage = { meet: stage.meet + 1 }; page.rerender(); break;
      case "try": startRound(); page.rerender(); break;
      case "more": begin(); page.rerender(); break;
      case "talk": {
        const fresh = D.cards.all().filter((c) => newIds.has(c.id));
        openBuddy({
          ideas: fresh.slice(0, 3).map((c, i) => ({ id: i, sentence: `${c.answer} – ${c.question.replace(" = _____", "")}`, lineIndices: [] })),
          pageLines: [],
          language: course.id,
          onFinish: (review) => { D.bringBackTomorrow(review.map((i) => fresh[i]?.id).filter(Boolean)); talked = true; page.rerender(); },
        });
        break;
      }
    }
  });
  return page;
}

// ======================================================================
// Find your level (PlacementTestView in the app): a few words from each
// stage, easiest first. The first stage that isn't passed is where the path
// starts; the stages before it count as known.
// ======================================================================
/** Home's play button: the level check first, if the language hasn't started. */
export function startLanguage() {
  if (D.needsLevelCheck()) openPlacement();
  else openDailyWords();
}

export function openPlacement() {
  const course = D.learningLanguage();
  const MAX = STAGES.length * QUESTIONS_PER_STAGE;
  const st = { phase: "intro", stage: 0, questions: [], index: 0, right: 0, asked: 0, picked: undefined, showing: false, placed: 0 };
  const detail = (stage) => { const u = unitsIn(course, stage); return u.length ? `${u[0].title} to ${u[u.length - 1].title.toLowerCase()}` : ""; };
  const head = `<div class="dw-head"><span class="dw-caps">LEVEL CHECK · ${esc(course.name.toUpperCase())}</span><span class="cover-btns">${a11yButton("glass")}<button class="pill-btn" type="button" data-pt="close">Close</button></span></div>`;
  const stageRow = (s, state) => `<div class="pt-stage ${state}"><span class="pt-code">${s.code}</span>
    <span class="pt-stext"><b>${s.name}</b><small>${esc(detail(s.id))}</small></span>
    ${state === "passed" ? ICON.checkCircle : state === "here" ? "<em>Start here</em>" : ""}</div>`;

  function begin(stage) {
    st.stage = stage; st.questions = placementQuestions(course, stage); st.index = 0; st.right = 0; st.phase = "asking";
  }
  function intro(body) {
    body.innerHTML = `<div class="dw">${head}<div class="ap-wrap pt">
      <span class="pt-badge" aria-hidden="true">${UNIT_ICONS.chart}</span>
      <h2 class="big-title" tabindex="-1">Find your level in ${esc(course.name)}</h2>
      <p class="muted lead">A few words, easy ones first. Pick what each one means, or tap “I don’t know yet”: a guess only puts you too high. About two minutes.</p>
      <div class="pt-stages">${STAGES.map((s) => stageRow(s, "waiting")).join("")}</div>
      <p class="muted">Your path then starts at your level, and the words you know already don’t come up as new.</p>
      <button class="btn coral wide" type="button" data-pt="start">${ICON.play}<span>Start the check</span></button>
      <button class="btn link" type="button" data-pt="beginner">I’m new to ${esc(course.name)}: start at A1</button>
    </div></div>`;
  }
  function asking(body) {
    const q = st.questions[st.index];
    const tint = highlight(st.asked);
    body.innerHTML = `<div class="dw">${head}<div class="ap-wrap pt">
      <div class="pt-progress" role="progressbar" aria-label="Question ${st.asked + 1}" aria-valuemin="0" aria-valuemax="${MAX}" aria-valuenow="${st.asked}"><i style="width:${(st.asked / MAX) * 100}%"></i></div>
      <p class="pt-caption">${STAGES[st.stage].code} words · what does it mean?</p>
      <div class="dw-word pt-word" style="--tint:${tint}"><b lang="${course.id}">${esc(q.word.term)}</b>${hearButton(q.word.term, course.id)}</div>
      <div class="pt-options">${q.options.map((o) => {
        const right = o === q.word.meaning, mine = o === st.picked;
        const cls = st.showing ? (right ? "right" : mine ? "wrong" : "") : "";
        return `<button class="pt-option ${cls}" type="button" data-pt-answer="${esc(o)}" lang="${course.meaningLanguage}" ${st.showing ? "disabled" : ""}>
          <span>${esc(o)}</span>${cls === "right" ? ICON.checkCircle : ""}</button>`;
      }).join("")}</div>
      <button class="btn link" type="button" data-pt="unknown" ${st.showing ? "disabled" : ""}>I don’t know yet</button>
    </div></div>`;
    if (!st.showing) setTimeout(() => { if (st.phase === "asking" && st.questions[st.index] === q && !st.showing) sayWord(q.word.term, course.id); }, 300);
  }
  function result(body) {
    const placed = st.placed;
    const start = Math.min(placed, STAGES.length - 1);
    const firstUnit = unitsIn(course, start)[0]?.title || "";
    const known = course.units.filter((u) => u.stage < placed).flatMap((u) => u.words).length;
    const perDay = newWordsPerDay(placed);
    const title = placed >= STAGES.length ? "Beyond B1" : stageLabel(STAGES[placed]);
    const text = placed === 0
      ? `Your path starts at the beginning, with ${perDay} new words a day. Every word you meet comes back until it stays.`
      : placed >= STAGES.length
        ? `You know every word on the path: all ${known}. They come back now and then to stay fresh, and your own word lists bring ${perDay} new words a day.`
        : `You know the ${known} words before ${STAGES[placed].code} already, so they won’t come up as new. Your path starts at ${firstUnit}, with ${perDay} new words a day.`;
    body.innerHTML = `<div class="dw">${head}<div class="ap-wrap pt">
      <p class="caps-dim">Your level</p>
      <h2 class="big-title" tabindex="-1">${esc(title)}</h2>
      <p class="muted lead">${esc(text)}</p>
      <div class="pt-stages">${STAGES.map((s) => stageRow(s, s.id < placed ? "passed" : s.id === placed ? "here" : "waiting")).join("")}</div>
      <button class="btn coral wide" type="button" data-pt="finish">${ICON.arrow}<span>Start learning</span></button>
    </div></div>`;
    const announcer = document.getElementById("announcer");
    if (announcer) announcer.textContent = `Your level: ${title}`;
  }

  /** saves the level, and the words before it count as known */
  function finish(placed) {
    D.setPlacement(course.id, placed);
    const p = D.progressFor(course);
    const words = course.units.filter((u) => u.stage < placed).flatMap((u) => u.words).filter((w) => !p.cardFor(w));
    if (words.length) {
      // they come back now and then, a few a day from next week on
      D.cards.save([...D.cards.all(), ...words.map((w, i) => ({ id: D.uid(), ...newWordCard(course, w, D.dayString(7 + Math.floor(i / 4)), { interval: 8 }) }))]);
    }
    page.close();
  }

  const page = openPage({
    title: "Find your level",
    cover: true,
    className: "words-cover rounded",
    render(body) {
      if (st.phase === "intro") intro(body);
      else if (st.phase === "asking") asking(body);
      else result(body);
      body.scrollTop = 0;
      body.querySelector(".big-title")?.focus?.();
    },
  });
  page.body.addEventListener("click", (e) => {
    const answer = e.target.closest("[data-pt-answer]");
    const act = e.target.closest("[data-pt]")?.dataset.pt;
    if (answer || act === "unknown") {
      if (st.showing) return;
      const q = st.questions[st.index];
      st.picked = answer ? answer.dataset.ptAnswer : null;
      st.showing = true;
      const right = st.picked === q.word.meaning;
      if (right) { st.right += 1; haptic(20); } else haptic(8);
      page.rerender();
      setTimeout(() => {
        st.asked += 1; st.picked = undefined; st.showing = false;
        if (st.index + 1 < st.questions.length) st.index += 1;
        else if (passesStage(st.right) && st.stage + 1 < STAGES.length) begin(st.stage + 1);
        else { st.placed = passesStage(st.right) ? STAGES.length : st.stage; st.phase = "result"; }
        page.rerender();
      }, right ? 550 : 1100);
      return;
    }
    if (act === "close") page.close();
    if (act === "start") { haptic(); begin(0); page.rerender(); }
    if (act === "beginner") { haptic(); finish(0); }
    if (act === "finish") { haptic(20); finish(st.placed); }
  });
  return page;
}
