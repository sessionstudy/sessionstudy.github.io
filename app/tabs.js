// The rest of Session: Home, Focus, Schedule, Coach and Progress, like the app's tab bar.

import * as E from "./engine.js";
import * as D from "./data.js";
import { esc, speech, toggleRead, startExperience, startReview, openNotes, useSample, openCardsSheet, startIntro, standalone } from "./app.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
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
}

function select(tab) {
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

function renderHome() {
  const el = $("#view-home");
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const due = D.dueCards();
  const open = D.tasks.all().filter((t) => !t.done && t.due <= D.today()).sort((a, b) => a.due.localeCompare(b.due));
  const nextTest = D.tests.all().filter((t) => t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date))[0];
  const mins = D.minutesOn(D.today());
  const goal = D.settings.goal();
  const lib = D.library.all().slice().reverse().slice(0, 5);
  const isEmpty = !D.log.all().length && !D.tasks.all().length && D.library.all().length === 0;
  const cls = D.nextClass();
  const clsNotes = cls ? D.notesFor(cls.subject) : null;
  const askHow = D.tests.all().filter((t) => !t.result && t.date < D.today() && D.daysBetween(t.date, D.today()) <= 7);

  el.innerHTML = `
    <header class="tab-head">
      <p class="caps">${D.niceDate(D.today())}</p>
      <h1 class="tab-title" tabindex="-1">${greet}</h1>
    </header>

    ${D.sampleLoaded() ? `<div class="sample-banner"><span>🧪 <b>Sample week</b> · made-up notes, cards and plans to try everything</span>
      <button class="link-btn" type="button" data-act="sample-clear">Remove</button></div>` : ""}


    <article class="hero-card">
      <p class="caps">The First Two Minutes</p>
      <h2>Can’t get started?</h2>
      <p>Turn a page of notes into one two-minute step.</p>
      <div class="row">
        <button class="btn primary small" type="button" data-act="two-notes">Use my notes</button>
        <button class="btn glass small" type="button" data-act="two-sample">Sample page</button>
      </div>
    </article>

    ${cls ? `
    <article class="card-row glass class-card">
      <span class="big-ico" style="background:${D.subjectInfo(cls.subject).color}33" aria-hidden="true">${D.subjectInfo(cls.subject).emoji}</span>
      <div><b>${esc(cls.subject)}${cls.room ? ` · ${esc(room(cls.room))}` : ""}</b><small>${/ at \d/.test(cls.when) ? `${cls.when}–${D.minutesToClock(cls.end)}` : `${cls.when} · ${D.minutesToClock(cls.start)}–${D.minutesToClock(cls.end)}`}</small></div>
      ${clsNotes ? (D.warmedUp(cls.subject, cls.date) ? `<span class="done-pill">✓ Warmed up</span>`
        : `<button class="btn glass small" type="button" data-warmup="${esc(cls.subject)}" data-when="${esc(cls.when)}" data-date="${cls.date}">Warm up · 2 min</button>`) : ""}
    </article>` : ""}

    ${askHow.map((t) => `
    <article class="panel glass">
      <p class="caps">How did it go?</p>
      <b class="ask-title">${esc(t.title)} · ${D.relativeDay(t.date)}</b>
      <div class="how-row">
        <button type="button" data-test-result="${t.id}|good">😊 Went well</button>
        <button type="button" data-test-result="${t.id}|okay">😐 Okay</button>
        <button type="button" data-test-result="${t.id}|hard">😣 Hard</button>
      </div>
    </article>`).join("")}

    ${due.length ? `
    <article class="card-row glass">
      <span class="big-ico green-ico" aria-hidden="true">↻</span>
      <div><b>${plural(due.length, "card")} to review</b><small>Just before you’d forget them. About ${Math.max(1, Math.round(due.length * 0.3))} min.</small></div>
      <button class="btn primary small" type="button" data-act="review">Review</button>
    </article>` : ""}

    ${nextTest ? `
    <article class="card-row glass">
      <span class="big-ico" aria-hidden="true">📝</span>
      <div><b>${esc(nextTest.title)} ${D.relativeDay(nextTest.date)}</b><small>${D.niceDate(nextTest.date)}. A two-minute warm-up keeps it from piling up.</small></div>
      ${D.notesFor(nextTest.subject) ? `<button class="btn glass small" type="button" data-warmup="${esc(nextTest.subject)}" data-when="${esc(cap(nextTest.title))} ${D.relativeDay(nextTest.date)}" data-date="${nextTest.date}">Warm up</button>`
        : `<button class="btn glass small" type="button" data-act="warmup" data-subject="${esc(nextTest.subject || nextTest.title)}">Warm up</button>`}
    </article>` : ""}

    <section class="block">
      <div class="block-head"><h3>Today</h3><button class="link-btn" type="button" data-tab-go="schedule">Schedule ›</button></div>
      ${open.length ? `<ul class="items">${open.map(taskRow).join("")}</ul>`
        : `<p class="empty">Nothing planned for today. <button class="link-btn" type="button" data-act="add-item">Add a task</button></p>`}
    </section>

    <article class="goal-card glass">
      ${ring(mins, goal)}
      <div><b>${mins} of ${goal} min today</b><small>${mins >= goal ? "Daily goal done. Anything more is a bonus." : "Two minutes at a time counts."}</small></div>
      <button class="btn glass small" type="button" data-tab-go="focus">Focus</button>
    </article>

    ${lib.length ? `
    <section class="block">
      <div class="block-head"><h3>Your notes</h3><button class="link-btn" type="button" data-act="add-notes">+ Add</button></div>
      <ul class="items">${lib.map((n) => `
        <li class="item">
          <span class="note-ico" aria-hidden="true">${n.subject ? D.subjectInfo(n.subject).emoji : "📄"}</span>
          <div class="item-text"><b>${esc(n.title)}</b><small>${n.subject ? esc(n.subject) + " · " : ""}${plural(linesOf(n.text).length, "line")} · added ${D.relativeDay(n.created)}</small></div>
          <button class="chip" type="button" data-note-two="${n.id}">2 min</button>
          <button class="chip" type="button" data-note-coach="${n.id}">Coach</button>
        </li>`).join("")}
      </ul>
    </section>` : ""}

    ${isEmpty || !D.sampleLoaded() ? `
    <article class="sample-card">
      <div><b>${isEmpty ? "Try it with a sample week" : "Want to see more?"}</b><small>Made-up notes, cards and plans, so you can try everything.</small></div>
      <button class="btn glass small" type="button" data-act="sample-week">Load</button>
    </article>` : ""}

    <p class="footer-links">
      <a href="#" data-feedback>Send feedback</a><span>·</span>
      <button type="button" data-act="intro">Replay the introduction</button><span>·</span>
      <a href="https://sessionstudy.github.io/">Made by Balázs Nagy</a>
    </p>`;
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

function renderFocus() {
  const el = $("#view-focus");
  const a = active();
  if (a) return renderRunning(el, a);
  if (reflect) return renderReflect(el);

  const length = D.store.get("session.focusLength", 25);
  const draft = D.store.get("session.focusTask", "");
  const open = D.tasks.all().filter((t) => !t.done && t.due <= D.dayString(1)).slice(0, 5);
  const recent = D.log.all().slice(-3).reverse();
  el.innerHTML = `
    <header class="tab-head"><p class="caps">Focus</p><h1 class="tab-title" tabindex="-1">One task. Nothing else.</h1></header>
    <section class="panel glass">
      <label class="caps" for="focus-task">Your one-task promise</label>
      <input class="text-in" id="focus-task" maxlength="80" placeholder="What will you work on?" value="${esc(draft)}" enterkeyhint="go">
      ${open.length ? `<div class="chips">${open.map((t) => `<button class="chip" type="button" data-pick-task="${t.id}">${esc(t.title)}</button>`).join("")}</div>` : ""}
    </section>
    <section class="panel glass">
      <p class="caps">Focus length</p>
      <div class="segmented" role="radiogroup" aria-label="Focus length">
        ${LENGTHS.map((m) => `<label><input type="radio" name="flen" value="${m}" ${m === length ? "checked" : ""}><span>${m} min</span></label>`).join("")}
      </div>
    </section>
    <div class="stack">
      <button class="btn primary" type="button" data-act="focus-start">▶ Start focus</button>
      <button class="btn glass" type="button" data-act="reset">Begin the 30-second reset</button>
    </div>
    ${recent.length ? `<section class="block"><div class="block-head"><h3>Recent sessions</h3></div><ul class="items">${recent.map((s) => `
      <li class="item"><span class="note-ico" aria-hidden="true">${s.kind === "two-minutes" ? "⚡" : "⏱"}</span>
      <div class="item-text"><b>${esc(s.task || "Focus")}</b><small>${clock(s.seconds)} · ${D.relativeDay(s.day)}${s.mood ? " · " + MOODS[s.mood - 1] : ""}</small></div></li>`).join("")}</ul></section>` : ""}`;
}

function renderRunning(el, a) {
  el.innerHTML = `
    <div class="focus-run">
      <p class="caps">${a.pausedAt ? "Paused" : "Deep focus"}</p>
      <div class="ring big" role="timer" aria-label="Time remaining">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="52"/><circle class="fill" id="f-ring" cx="60" cy="60" r="52"/></svg>
        <span id="f-time">${clock(a.minutes * 60)}</span>
      </div>
      <h2 class="focus-task">${esc(a.task || "Focus without a linked task")}</h2>
      <div class="row">
        <button class="btn glass" type="button" data-act="focus-pause">${a.pausedAt ? "▶ Resume" : "❚❚ Pause"}</button>
        <button class="btn glass" type="button" data-act="focus-park">Park a thought</button>
      </div>
      <form class="park-form" id="park-form" hidden>
        <input class="text-in" id="park-input" maxlength="80" placeholder="What popped into your head?" enterkeyhint="done">
        <button class="btn primary small" type="submit">Park it</button>
      </form>
      ${a.parked.length ? `<ul class="parked-list">${a.parked.map((p) => `<li>📥 ${esc(p)}</li>`).join("")}</ul><p class="hint">Parked for later. It’ll be waiting.</p>` : ""}
      <button class="btn primary" type="button" data-act="focus-finish">Finish early & reflect</button>
    </div>`;
  tickFocus();
}

function tickFocus() {
  const a = active();
  if (!a) return;
  const left = a.minutes * 60 - elapsed(a);
  if (left <= 0) { endFocus(true); return; }
  const t = $("#f-time");
  if (t) {
    t.textContent = clock(Math.ceil(left));
    $("#f-ring").style.strokeDashoffset = String(326.73 * (1 - left / (a.minutes * 60)));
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
    <header class="tab-head"><p class="caps">Session complete</p><h1 class="tab-title" tabindex="-1">Turn focus into memory</h1>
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

function renderSchedule() {
  const el = $("#view-schedule");
  const days = Array.from({ length: 14 }, (_, i) => D.dayString(i - 1));
  const tasks = D.tasks.all();
  const tests = D.tests.all();
  const has = (d) => tasks.some((t) => t.due === d && !t.done) || tests.some((t) => t.date === d);
  const dayTasks = tasks.filter((t) => t.due === selectedDay || (selectedDay === D.today() && !t.done && t.due < D.today()));
  const dayTests = tests.filter((t) => t.date === selectedDay);
  const upcoming = tests.filter((t) => t.date >= D.today()).sort((a, b) => a.date.localeCompare(b.date));
  const weekday = D.isoWeekday(selectedDay);
  const classes = D.timetable.all().filter((c) => c.day === weekday).sort((a, b) => a.start - b.start);
  const now = D.nowMinutes();
  const isToday = selectedDay === D.today();

  el.innerHTML = `
    <header class="tab-head"><p class="caps">Schedule & Deadlines</p><h1 class="tab-title" tabindex="-1">${cap(D.relativeDay(selectedDay).replace(/^on /, ""))}</h1>
      <p class="subtitle">${D.niceDate(selectedDay)}</p></header>
    <div class="week-strip" role="tablist" aria-label="Days">
      ${days.map((d) => `<button type="button" role="tab" aria-selected="${d === selectedDay}" class="${d === selectedDay ? "on" : ""} ${d === D.today() ? "today" : ""}" data-day="${d}">
        <span>${D.weekdayShort(d)}</span><b>${D.toDate(d).getDate()}</b><i class="${has(d) ? "dot" : ""}"></i></button>`).join("")}
    </div>
    ${classes.length ? `<section class="block">
      <div class="block-head"><h3>Classes</h3><button class="link-btn" type="button" data-act="timetable">Edit timetable</button></div>
      <ul class="classes">${classes.map((c) => {
        const live = isToday && c.start <= now && now < c.end;
        const past = isToday && c.end <= now;
        const info = D.subjectInfo(c.subject);
        return `<li class="${live ? "live" : ""} ${past ? "past" : ""}" style="--c:${info.color}">
          <span class="time">${D.minutesToClock(c.start)}<small>${D.minutesToClock(c.end)}</small></span>
          <span class="subj"><b>${info.emoji} ${esc(c.subject)}</b>${c.room ? `<small>${esc(room(c.room))}</small>` : ""}</span>
          ${live ? `<span class="now-pill">Now</span>` : D.notesFor(c.subject) && !past ? `<button class="chip" type="button" data-warmup="${esc(c.subject)}" data-when="${isToday ? "Today" : cap(D.relativeDay(selectedDay).replace(/^on /, ""))} at ${D.minutesToClock(c.start)}" data-date="${selectedDay}">Warm up</button>` : ""}
        </li>`;
      }).join("")}</ul></section>` : ""}
    ${dayTests.length || dayTasks.length ? `<section class="block"><div class="block-head"><h3>To do</h3></div><ul class="items">${dayTests.map(testRow).join("")}${dayTasks.map(taskRow).join("")}</ul></section>`
      : `<p class="empty center">${classes.length ? "No homework or tests for this day." : "Nothing planned for this day yet."}</p>`}
    <div class="row">
      <button class="btn primary" type="button" data-act="add-item">+ Add</button>
      <button class="btn glass" type="button" data-act="timetable">🗓 Timetable</button>
    </div>
    ${upcoming.length ? `<section class="block"><div class="block-head"><h3>Upcoming assessments</h3></div><ul class="items">${upcoming.map(testRow).join("")}</ul>
      <p class="hint left">Before a test, two-minute warm-ups beat one long night. Try first, then read.</p></section>` : ""}`;
  $(".week-strip .on")?.scrollIntoView({ inline: "center", block: "nearest" });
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
};

function materialLines() {
  const m = coach.material;
  if (!m) return null;
  const note = D.library.all().find((n) => n.id === m);
  return note ? { title: note.title, lines: linesOf(note.text) } : null;
}

function renderCoach() {
  const el = $("#view-coach");
  const mat = materialLines();
  const lib = D.library.all().slice().reverse();
  const msgs = coach.messages;
  el.innerHTML = `
    <header class="tab-head"><p class="caps">Study Coach <span class="on-device">● On device</span></p>
      <h1 class="tab-title" tabindex="-1">Work with your notes</h1></header>
    <section class="panel glass material">
      ${mat ? `<div class="mat-row"><span class="note-ico" aria-hidden="true">📄</span><div class="item-text"><b>${esc(mat.title)}</b><small>${plural(mat.lines.length, "line")}</small></div>
        <button class="link-btn" type="button" data-act="coach-change">Change</button></div>`
        : `<p class="caps">Choose notes to work with</p>
        <div class="chips">${lib.map((n) => `<button class="chip" type="button" data-pick-note="${n.id}">📄 ${esc(n.title)}</button>`).join("")}
        <button class="chip add" type="button" data-act="add-notes">+ Add notes</button></div>`}
    </section>
    ${mat ? `<div class="tools" role="group" aria-label="What should the coach do?">
      <button class="tool" type="button" data-tool="summary">📝 Summarize</button>
      <button class="tool" type="button" data-tool="explain">💡 Explain</button>
      <button class="tool" type="button" data-tool="quiz">❓ Quiz me</button>
      <button class="tool" type="button" data-tool="cards">🗂 Make cards</button>
      <button class="tool" type="button" data-tool="plan">📅 Plan</button>
    </div>` : ""}
    <div class="chat" id="chat" aria-live="polite">
      ${msgs.length ? msgs.map(messageHtml).join("") : `<div class="bubble-coach intro">
        <p>Hi! I’m your Study Coach. Pick some notes and I’ll summarize them, explain the key ideas with examples from your page, quiz you, or make a plan.</p>
        <p class="muted">I run entirely in your browser with on-device language analysis. There’s no AI model here and nothing is uploaded, so I only ever use what’s in your notes.</p></div>`}
      ${coach.quiz ? quizHtml() : ""}
    </div>
    <form class="ask" id="ask-form" autocomplete="off">
      <label class="sr-only" for="ask-input">Ask about your notes</label>
      <input id="ask-input" maxlength="200" placeholder="${mat ? "Ask about your notes…" : "Say hi, or pick notes first"}" enterkeyhint="send">
      <button class="send" type="submit" aria-label="Send">↑</button>
    </form>
    ${msgs.length ? `<button class="link-btn center-btn" type="button" data-act="coach-clear">Clear conversation</button>` : ""}`;
  const chat = $("#chat");
  chat.lastElementChild?.scrollIntoView({ block: "nearest" });
}

function messageHtml(m, i) {
  if (m.role === "me") return `<div class="bubble-me">${esc(m.text)}</div>`;
  return `<div class="bubble-coach ${m.fresh ? "fresh" : ""}" data-msg="${i}">${m.html}
    <button class="read-btn" type="button" data-read-msg="${i}" ${speech.ok ? "" : "hidden"}><span>🔊 Read it to me</span></button></div>`;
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

function runTool(tool) {
  const mat = materialLines();
  if (!mat) return;
  const { title, lines } = mat;
  const units = E.sentenceUnits(lines).length;
  const words = E.vocabularyPairs(lines);
  if (!words && units < 2) { say(null, `<p>These notes are a bit short for that. Add a few full sentences and try again.</p>`); return; }

  // a word list: practise the words that don't look like their meaning
  if (words && (tool === "summary" || tool === "explain")) {
    const d = E.distill(lines, 3);
    say(tool === "summary" ? "Summarize this" : "Explain the key ideas", `<p><b>${esc(title)}</b> is a list of ${words.length} words. Look-alike ones are easy, so start with these ${d.ideas.length}:</p>
      <ol>${d.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("")}</ol>
      <p class="muted">Say each one out loud twice: the word, then what it means. Then try <b>Quiz me</b>.</p>`);
    return;
  }

  if (tool === "summary") {
    const d = ideasFor(lines, units > 9 ? 5 : 3);
    say("Summarize this", `<p>The ${d.ideas.length} ideas that matter most in <b>${esc(title)}</b>:</p>
      <ol>${d.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("")}</ol>
      <p class="muted">Everything else on the page supports these. Picked by how much each sentence connects to the rest, and how much it actually says.</p>`);
  }
  if (tool === "explain") {
    const d = ideasFor(lines, 3);
    const near = E.strongestNeighbours(lines, d.ideas);
    const ideaLines = new Set(d.ideas.flatMap((i) => i.lineIndices));
    // no sentence shares words with it: show what comes right after it on the page
    const nextOnPage = (idea) => {
      const after = Math.max(...idea.lineIndices) + 1;
      const i = lines.findIndex((l, k) => k >= after && !ideaLines.has(k) && l.split(/\s+/).length >= 4);
      return i >= 0 ? lines[i] : null;
    };
    say("Explain the key ideas", `<p>Here’s how the key ideas in <b>${esc(title)}</b> fit together:</p>
      ${d.ideas.map((idea, n) => {
        const example = near[idea.id];
        const next = example ? null : nextOnPage(idea);
        const text = example ? `Example from your notes: “${esc(example)}”`
          : next ? `Right after it on your page: “${esc(next)}”` : "This one stands on its own. Try saying it in your own words, out loud.";
        return `<div class="explain"><b>${n + 1}. ${esc(idea.sentence)}</b><p>${text}</p></div>`;
      }).join("")}
      <p class="muted">Try them yourself first: cover the page and explain each one in a sentence.</p>`);
  }
  if (tool === "quiz") {
    const prompts = ideasFor(lines, 5).prompts.filter(E.canCheck);
    if (!prompts.length) { say("Quiz me", "<p>I couldn’t find good gaps to quiz you on here. Try notes with more facts in them.</p>"); return; }
    coach.quiz = { prompts, at: 0, right: 0, missed: [], title, lastResult: "" };
    say("Quiz me", `<p>${plural(prompts.length, "question")} from <b>${esc(title)}</b>. Type the missing word. Small typos are fine.</p>`);
    setTimeout(() => $("#quiz-input")?.focus({ preventScroll: true }), 50);
  }
  if (tool === "cards") {
    const prompts = ideasFor(lines, 5).prompts.filter(E.canCheck);
    const html = prompts.length
      ? `<p>${plural(prompts.length, "card")} from <b>${esc(title)}</b>:</p>
        <ul class="card-preview">${prompts.map((p) => `<li>${esc(p.question).replace("_____", `<u>&nbsp;${esc(p.answer)}&nbsp;</u>`)}</li>`).join("")}</ul>
        <button class="btn primary small" type="button" data-save-cards='${esc(JSON.stringify(prompts.map((p) => ({ id: p.id, question: p.question, answer: p.answer, context: p.context }))))}' data-topic="${esc(title)}">Save ${plural(prompts.length, "card")}</button>`
      : "<p>I couldn’t make good cards from these notes. Try notes with more facts in them.</p>";
    say("Make cards", html);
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
    say("Make a plan", `<p>${test ? `Your next test is <b>${esc(test.title)}</b> ${D.relativeDay(test.date)}. ` : ""}Here’s a plan in small steps, none longer than a few minutes:</p>
      <ol>${coach.pendingPlan.map((s) => `<li><b>${cap(D.relativeDay(s.due))}:</b> ${esc(s.title)}</li>`).join("")}</ol>
      <button class="btn primary small" type="button" data-act="plan-add">Add to Schedule</button>`);
  }
}

// a small, honest coach for typed questions: friendly small talk, then a search of your notes
function answerQuestion(text) {
  const q = text.toLowerCase().trim();
  if (/^(hi|hello|hey|szia|sziasztok|helló|hello there|yo)\b/.test(q)) return "<p>Hi! 👋 Ready when you are. Pick a tool above, or ask me something about your notes.</p>";
  if (/(thank|thanks|köszi|köszönöm)/.test(q)) return "<p>You’re welcome! Two more minutes tomorrow and it sticks.</p>";
  if (/how are you|hogy vagy/.test(q)) return "<p>I’m good, thanks for asking! More importantly: how’s your studying going? One small step is enough.</p>";
  if (/(can'?t|cannot) (start|focus)|procrastinat|nincs kedvem/.test(q)) {
    return "<p>That’s normal. It just looks too big. Open <b>The First Two Minutes</b> on Home: one page, three ideas, one tiny step.</p>";
  }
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
    return `<div class="bubble-coach fresh quiz-end"><p><b>${z.right} of ${z.prompts.length}</b> right${z.right === z.prompts.length ? ". All of them!" : "."}</p>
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

function renderProgress() {
  const el = $("#view-progress");
  const goal = D.settings.goal();
  const mins = D.minutesOn(D.today());
  const w = weekStats();
  const max = Math.max(goal, ...w.perDay, 1);
  const allRevs = D.reviews.all();
  const accAll = allRevs.reduce((s, r) => s + r.total, 0) ? Math.round((allRevs.reduce((s, r) => s + r.right, 0) / allRevs.reduce((s, r) => s + r.total, 0)) * 100) : null;
  const journal = D.log.all().filter((e) => e.explain || e.nextStep).slice(-8).reverse();
  const winList = D.wins.all().slice().reverse();

  el.innerHTML = `
    <header class="tab-head"><p class="caps">Progress</p><h1 class="tab-title" tabindex="-1">Proof that you are moving</h1></header>

    <article class="goal-card glass big">
      ${ring(mins, goal, 84)}
      <div><b>${mins} of ${goal} min</b><small>Daily goal · ${mins >= goal ? "done today 🎉" : "two minutes at a time"}</small>
        <div class="stepper" role="group" aria-label="Daily goal">
          <button type="button" data-goal="-5" aria-label="Lower the daily goal">−</button><span>${goal} min</span><button type="button" data-goal="5" aria-label="Raise the daily goal">+</button>
        </div></div>
    </article>

    <section class="panel glass">
      <p class="caps">Your weekly trend</p>
      <div class="bars" role="img" aria-label="Focus minutes this week: ${w.days.map((d, i) => `${D.weekdayShort(d)} ${w.perDay[i]}`).join(", ")}">
        ${w.days.map((d, i) => `<div class="bar ${d === D.today() ? "today" : ""}"><span class="v">${w.perDay[i] || ""}</span>
          <i style="height:${Math.max(3, (w.perDay[i] / max) * 100)}%"></i><span class="d">${D.weekdayShort(d).slice(0, 2)}</span></div>`).join("")}
      </div>
      <p class="hint left">${w.minutes} min this week across ${plural(w.sessions, "session")}.</p>
    </section>

    <div class="stats4">
      <div><b>${D.streak()}</b><span>day streak</span></div>
      <div><b>${D.log.all().length}</b><span>sessions</span></div>
      <div><b>${D.cards.all().length}</b><span>memory cards</span></div>
      <div><b>${accAll === null ? "–" : accAll + "%"}</b><span>remembered</span></div>
    </div>

    <button class="btn primary" type="button" data-act="story">▶ My week in Session</button>

    <section class="panel glass">
      <p class="caps">Your victory vault</p>
      <form class="win-form" id="win-form" autocomplete="off">
        <input class="text-in" id="win-input" maxlength="100" placeholder="Something you’re proud of, big or small" enterkeyhint="done">
        <button class="btn primary small" type="submit">Save this win</button>
      </form>
      ${winList.length ? `<ul class="items">${winList.map((v) => `<li class="item"><span class="note-ico" aria-hidden="true">🏆</span>
        <div class="item-text"><b>${esc(v.text)}</b><small>${D.relativeDay(v.day)}</small></div>
        <button class="more" type="button" data-del-win="${v.id}" aria-label="Delete this win">✕</button></li>`).join("")}</ul>`
        : `<p class="hint left">Keep the evidence. On a hard day, this list is proof you can do it.</p>`}
    </section>

    <section class="panel glass">
      <p class="caps">Study journal</p>
      ${journal.length ? `<ul class="journal">${journal.map((j) => `<li><small>${D.niceDate(j.day)} · ${esc(j.task || "Focus")}${j.mood ? " · " + MOODS[j.mood - 1] : ""}</small>
        ${j.explain ? `<p><b>What became clearer:</b> ${esc(j.explain).replace(/\n/g, " · ")}</p>` : ""}
        ${j.nextStep ? `<p><b>Next:</b> ${esc(j.nextStep)}</p>` : ""}</li>`).join("")}</ul>`
        : `<p class="hint left">After a focus session, write one line about what became clearer. It shows up here.</p>`}
    </section>

    <section class="panel glass">
      <p class="caps">Your data</p>
      <p class="hint left">Everything you make is saved on this device automatically, and stays when you close the app.
        ${standalone ? "" : "Tip: add Session to your Home Screen and use it from there. Safari keeps a separate copy."}
        A backup lets you move it to another device, or keep it extra safe.</p>
      <div class="row">
        <button class="btn glass small" type="button" data-act="backup">⬆︎ Back up</button>
        <button class="btn glass small" type="button" data-act="restore">⬇︎ Restore</button>
      </div>
      <p class="tiny">${D.store.get("session.lastBackup", null) ? `Last backup: ${new Date(D.store.get("session.lastBackup")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}` : "No backup yet."}</p>
    </section>

    <section class="block settings">
      <button class="btn link" type="button" data-act="intro">Replay the introduction</button>
      ${D.sampleLoaded() ? `<button class="btn link" type="button" data-act="sample-clear">Remove the sample week</button>` : `<button class="btn link" type="button" data-act="sample-week">Load a sample week</button>`}
      <button class="btn link" type="button" data-act="cards-sheet">Manage my cards</button>
      <a class="btn link" href="#" data-feedback>Send feedback</a>
      <button class="btn link danger-text" type="button" data-act="reset-all">Delete all my data</button>
      <p class="tiny center">Everything stays in this browser on this device. Nothing is uploaded.</p>
    </section>`;
}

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
  if (!t) return;
  const d = t.dataset;

  if (d.tabGo) { select(d.tabGo); return; }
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
  if (d.day) { selectedDay = d.day; renderSchedule(); return; }
  if (d.pickTask) {
    const task = D.tasks.all().find((x) => x.id === d.pickTask);
    $("#focus-task").value = task.title;
    D.store.set("session.focusTask", task.title);
    D.store.set("session.focusTaskId", task.id);
    return;
  }
  if (d.noteTwo) { const n = D.library.all().find((x) => x.id === d.noteTwo); startExperience(linesOf(n.text)); return; }
  if (d.noteCoach || d.pickNote) { coach.material = d.noteCoach || d.pickNote; coach.quiz = null; select("coach"); return; }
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
    case "review": startReview(); break;
    case "warmup": warmUp(d.subject); break;
    case "add-item": openAddItem(); break;
    case "add-notes": openPaste(); break;
    case "sample-week": D.loadSampleWeek(); toast("Sample week loaded. Try every tab!"); render(); break;
    case "sample-clear": D.clearSampleWeek(); toast("Sample week removed."); render(); break;
    case "intro": startIntro(); break;
    case "cards-sheet": openCardsSheet(); break;
    case "timetable": openTimetable(); break;
    case "backup": saveBackup(); break;
    case "restore": $("#restore-file").click(); break;
    case "story": openStory(); break;
    case "reset-all":
      if (confirm("Delete all your notes, cards, plans and progress on this device? This can’t be undone.")) {
        D.resetEverything();
        location.reload();
      }
      break;
    case "focus-start": {
      const task = $("#focus-task").value.trim();
      const minutes = Number($('input[name="flen"]:checked')?.value || 25);
      const taskId = D.store.get("session.focusTask", "") === task ? D.store.get("session.focusTaskId", null) : null;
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
    case "reflect-save": saveReflection(true); break;
    case "reflect-skip": saveReflection(false); break;
    case "reset": openReset(); break;
    case "coach-change": coach.material = null; coach.quiz = null; render("coach"); break;
    case "coach-clear": coach.messages = []; coach.quiz = null; render("coach"); break;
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
  }
});

$("#tabs").addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "ask-form") {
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

$("#tabs").addEventListener("input", (e) => {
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
function openPaste() {
  fillSubjects();
  $("#paste-name").value = "";
  $("#paste-subject").value = "";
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
