// Days in a row: on Home, on Progress, with the words and on a page of its
// own (StudyStreak and StreakView in the app). Any study counts: a focus
// session, a card or your words. Nothing here ever warns or counts down.
import * as D from "./data.js";
import { esc, calm, haptic, openPage, SF } from "./ui.js";
import { openReview } from "./review.js";
import { openLanguages } from "./words.js";
import { openFocusSetup } from "./pages.js";

const KINDS = {
  focus: { title: "Focus", color: "#b59ce3", task: "Focus on one task", open: () => openFocusSetup(), icon: SF.timer },
  cards: { title: "Cards", color: "#6bedb3", task: "Review a few cards", open: () => openReview(), icon: SF.cards },
  words: { title: "Words", color: "#fa7366", task: "Practise your words", open: () => openLanguages(), icon: SF.bubbleA },
};
const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const GOALS = [3, 7, 14, 30, 50, 75, 100, 150, 200, 250, 300, 365];
const weekday = (day) => D.toDate(day).getDay();
const next = (day, n = 1) => D.dayString(n, D.toDate(day));

/** "1 day", "6 days in a row" */
export const streakPhrase = (n) => (n === 1 ? "1 day" : `${n} days in a row`);
const nextGoal = (n) => GOALS.find((g) => g > n) || (Math.floor(n / 100) + 1) * 100;

/** Everything saved in this browser, as days. */
export function studyStreak() {
  const kinds = D.studyDays();
  const all = new Set([...kinds.focus, ...kinds.cards, ...kinds.words]);
  const now = D.today(), off = D.dayOff();
  const days = (kind) => (kind ? kinds[kind] : all);
  const s = {
    now, off, days,
    current: (kind) => D.countStreak(days(kind), now, off),
    longest: (kind) => D.longestStreak(days(kind), off),
    isDoneToday: (kind) => days(kind).has(now),
    inMonth: (day, kind) => [...days(kind)].filter((d) => d.slice(0, 7) === day.slice(0, 7)).length,
    kindsOn: (day) => Object.keys(KINDS).filter((k) => kinds[k].has(day)),
    state(day, kind) {
      if (days(kind).has(day)) return "done";
      if (day === now) return "open";
      if (day > now) return "future";
      return weekday(day) === off ? "rest" : "missed";
    },
    // studied, or a day off between two days that were: the line runs through it
    isHeld(day, kind) {
      const state = s.state(day, kind);
      return state === "done" || (state === "rest" && s.state(next(day, -1), kind) === "done" && s.state(next(day), kind) === "done");
    },
    title(kind) {
      const n = s.current(kind);
      return n > 0 ? streakPhrase(n) : days(kind).size ? "Ready when you are" : "Start with today";
    },
    // one calm line under the number: never a warning
    note(kind) {
      const n = s.current(kind);
      if (s.isDoneToday(kind)) return "Today is done. See you tomorrow.";
      if (n > 0) return ({ focus: "A focus session today makes it", cards: "One review today makes it", words: "Today’s words make it" }[kind] || "Any study today makes it") + ` ${n + 1}.`;
      const best = s.longest(kind);
      return best > 1 ? `Your longest was ${best} days. A new one starts with one small step.` : "One small step a day is enough.";
    },
  };
  return s;
}

// ---------- the flame ----------
// every ring has its own: one inside a hidden tab would leave the others unpainted
let rings = 0;
const gradient = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9230"/><stop offset="1" stop-color="#fa7366"/></linearGradient>`;
const flame = (lit) => (lit ? SF.flame : SF.flameOpen);
/** A flame in a ring that fills towards the next goal; it's lit once today is done. */
function ring(n, lit, size = 54) {
  const around = Math.PI * 100;
  const share = n / nextGoal(n);
  const id = `sk-ring-${rings++}`;
  return `<span class="sk-ring ${lit ? "lit" : ""}" style="--s:${size}px" aria-hidden="true"><svg viewBox="0 0 100 100"><defs>${gradient(id)}</defs><circle class="t" cx="50" cy="50" r="50"/>${n ? `<circle class="v" cx="50" cy="50" r="50" stroke="url(#${id})" style="--from:${around.toFixed(1)};stroke-dasharray:${around.toFixed(1)};stroke-dashoffset:${(around * (1 - share)).toFixed(1)}"/>` : ""}</svg>${flame(lit)}</span>`;
}

// ---------- the last seven days ----------
const nameOf = (day, options) => D.toDate(day).toLocaleDateString("en-GB", options);
const listOf = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0]);
const line = (before, after) => `<span class="sk-line"><i class="${before ? "on" : ""}"></i><i class="${after ? "on" : ""}"></i></span>`;

export function streakWeek(s, kind) {
  const days = Array.from({ length: 7 }, (_, i) => next(s.now, i - 6));
  const held = days.map((d) => s.isHeld(d, kind));
  const done = days.filter((d) => s.state(d, kind) === "done").map(D.weekdayLong);
  return `<span class="sk-week" role="img" aria-label="The last seven days. ${done.length ? `Studied on ${listOf(done)}` : "None studied yet"}">${days.map((day, i) => {
    const state = s.state(day, kind);
    return `<span class="sk-d" style="--i:${i}"><small>${LETTERS[weekday(day)]}</small><span class="sk-cell">${line(i > 0 && held[i] && held[i - 1], i < 6 && held[i] && held[i + 1])}<b class="sk-dot ${state}">${state === "done" ? SF.check : state === "rest" ? SF.moon : ""}</b></span></span>`;
  }).join("")}</span>`;
}

/** The flame, the number and one calm line. */
const summary = (s, kind) => `<span class="sk-sum">${ring(s.current(kind), s.isDoneToday(kind))}<span class="sk-text"><b>${s.title(kind)}</b><small>${esc(s.note(kind))}</small></span></span>`;

// ---------- where it shows ----------
const CHEVRON = '<svg class="sk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m8.500 4.500 7.500 7.500-7.500 7.500"/></svg>';

/** Home's header: how many days, one tap from all of them. */
export function streakPill(s) {
  const n = s.current();
  return `<button class="sk-pill" type="button" data-streak="" aria-label="Study streak, ${streakPhrase(n)}. Shows every day you studied">${flame(s.isDoneToday())}<span>${n === 1 ? "1 day" : `${n} days`}</span></button>`;
}

/** Progress: the streak and the last seven days, on one card. */
export function streakCard(s = studyStreak()) {
  return `<button class="acard sk-card" type="button" data-streak="" aria-label="Study streak: ${s.title()}. ${esc(s.note())} Shows every day you studied">${summary(s)}${streakWeek(s)}${CHEVRON}</button>`;
}

/** The end of a round: today is on the line now. */
export function streakMoment(s = studyStreak()) {
  return `<div class="acard sk-moment">${summary(s)}${streakWeek(s)}</div>`;
}

/** With the words: the days in a row, and the week they're from. */
export function wordStreak(opens, s = studyStreak()) {
  const done = s.isDoneToday("words");
  const inside = `<span class="sk-words-h">${flame(done)}<b>${s.title("words")}</b><small>${done ? "Done today" : "Open today"}</small>${opens ? CHEVRON : ""}</span>${streakWeek(s, "words")}`;
  return opens ? `<button class="sk-words" type="button" data-streak="words" aria-label="${s.title("words")}. ${done ? "Done today" : "Open today"}. Shows every day you practised">${inside}</button>` : `<div class="sk-words">${inside}</div>`;
}

/** Any button with data-streak opens the page, wherever it stands. */
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-streak]");
  if (b) { haptic(); openStreak({ kind: b.dataset.streak || null }); }
});

// ---------- every day ----------
export function openStreak({ kind = null, back = "Back" } = {}) {
  let month = D.today().slice(0, 7);
  const first = (m) => `${m}-01`;
  const other = (m, step) => { const d = D.toDate(first(m)); d.setMonth(d.getMonth() + step); return D.dayString(0, d).slice(0, 7); };

  function monthCard(s) {
    const start = first(month);
    const count = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
    const empty = (weekday(start) + 6) % 7;
    const places = [...Array(empty).fill(null), ...Array.from({ length: count }, (_, i) => next(start, i))];
    while (places.length % 7) places.push(null);
    const earliest = [...s.days()].sort()[0]?.slice(0, 7) || s.now.slice(0, 7);
    const spoken = (day) => ({ done: s.kindsOn(day).map((k) => KINDS[k].title).join(", "), open: "Today, nothing yet", rest: "Day off", missed: "Nothing", future: "Still to come" }[s.state(day, kind)]);
    const cell = (day, i) => {
      if (!day) return "<span></span>";
      const at = i % 7, state = s.state(day, kind), held = s.isHeld(day, kind);
      const joins = (other) => Boolean(held && other && s.isHeld(other, kind));
      return `<span class="sk-m" role="img" aria-label="${nameOf(day, { weekday: "long", day: "numeric", month: "long" })}: ${spoken(day)}"><span class="sk-cell">${line(at > 0 && joins(places[i - 1]), at < 6 && joins(places[i + 1]))}<b class="sk-dot ${state}">${Number(day.slice(8))}</b></span><span class="sk-kinds">${kind ? "" : s.kindsOn(day).map((k) => `<i style="background:${KINDS[k].color}"></i>`).join("")}</span></span>`;
    };
    const arrow = (step, on, label) => `<button type="button" data-month="${step}" ${on ? "" : "disabled"} aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${step < 0 ? "M15.500 4.500 8 12l7.500 7.500" : "m8.500 4.500 7.500 7.500-7.500 7.500"}"/></svg></button>`;
    return `<div class="sk-mhead"><h3>${nameOf(start, { month: "long", year: "numeric" })}</h3>${arrow(-1, month > earliest, "Previous month")}${arrow(1, month < s.now.slice(0, 7), "Next month")}</div>
      <div class="sk-names" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"].map((l) => `<span>${l}</span>`).join("")}</div>
      <div class="sk-month">${places.map(cell).join("")}</div>
      ${kind ? "" : `<div class="sk-legend" aria-hidden="true">${Object.values(KINDS).map((k) => `<span><i style="background:${k.color}"></i>${k.title}</span>`).join("")}</div>`}`;
  }

  const page = openPage({
    title: "Streak", className: "rounded sk-page", back,
    render(body) {
      const s = studyStreak();
      const n = s.current(kind);
      const off = s.off >= 0 && s.off <= 6 ? `One is enough. ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][s.off]} is your day off, so it won’t break your streak.` : "One is enough. A day off in Plan my week won’t break your streak.";
      const metric = (value, label, color) => `<div><b style="color:${color}">${value}</b><span>${label}</span></div>`;
      body.innerHTML = `<div class="ap-wrap sk-wrap" data-cols="level">
        <header class="sk-head"><p class="tab-caps" style="--tc:#ff9230">${SF.flame}<span>Streak</span></p>
          <h2 class="big-title" tabindex="-1">The days you showed up</h2>
          <p class="muted lead">One small study step a day. Any of them counts.</p>
          <div class="cl-chips" role="group" aria-label="What to show">${[null, ...Object.keys(KINDS)].map((k) => `<button type="button" class="${kind === k ? "on" : ""}" data-kind="${k || ""}" aria-pressed="${kind === k}" style="--c:${k ? KINDS[k].color : "#fff"}">${k ? "<i></i>" : ""}<span>${k ? KINDS[k].title : "All"}</span></button>`).join("")}</div></header>
        <article class="acard lum sk-hero" data-col="l" style="--acc:#ff9230;--lr:26px">
          <div class="sk-big">${ring(n, s.isDoneToday(kind), 104)}<div><strong class="${n ? "" : "none"}">${n}</strong><b>${n === 1 ? "day" : "days in a row"}</b><small>${esc(s.note(kind))}</small></div></div>
          <div class="metrics3 inner">${metric(s.longest(kind), "Longest", "#ff9230")}<i></i>${metric(s.inMonth(s.now, kind), "This month", "#ccd1fa")}<i></i>${metric(nextGoal(n), "Next goal", "#b59ce3")}</div></article>
        <article class="acard sk-cal" data-col="r" data-grows>${monthCard(s)}</article>
        <article class="acard sk-today" data-col="l" data-grows>
          <h2 class="ch tiled" style="--tile:#ff9230">${SF.seal}<span>Today</span></h2>
          ${Object.entries(KINDS).map(([k, item]) => `<button class="sk-row" type="button" data-go="${k}" style="--c:${item.color}" aria-label="${item.task}. ${s.isDoneToday(k) ? "Done today" : "Not yet today"}"><span class="sk-ico">${item.icon}</span><b>${item.task}</b>${s.isDoneToday(k) ? `<span class="sk-ok">${SF.checkFill}</span>` : CHEVRON}</button>`).join("")}
          <p class="sk-off">${SF.moon}<span>${off}</span></p></article>
      </div>`;
    },
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("kind" in b.dataset) { haptic(); kind = b.dataset.kind || null; page.rerender(); page.page.classList.add("still"); }
    else if (b.dataset.go) { haptic(); KINDS[b.dataset.go].open(); }
    else if (b.dataset.month) {
      haptic();
      month = other(month, Number(b.dataset.month));
      const card = page.body.querySelector(".sk-cal");
      card.innerHTML = monthCard(studyStreak());
      if (!calm()) card.querySelector(".sk-month").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    }
  });
  return page;
}
