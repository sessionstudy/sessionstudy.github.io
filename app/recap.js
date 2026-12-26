// "Your week", like the app's WeekRecap and WeekRecapView: the last seven
// days told as a short story. Each page has a picture, a big number or phrase
// and one sentence; pages move on by themselves, a tap moves on sooner.
import * as D from "./data.js";
import { COURSES, courseById, languageProgress } from "./courses.js";
import { esc, calm, haptic, openPage, SF as SYM } from "./ui.js";

const FTM = "two-minutes";
const LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const COLORS = {
  started: ["#8f67c7", "#7ab8e6"], grew: ["#7ab8e6", "#b59ce3"], days: ["#5c94ff", "#8f67c7"],
  calmer: ["#4dccb3", "#7ab8e6"], remembered: ["#fa7366", "#8f67c7"], next: ["#ff9230", "#fa7366"], summary: ["#8f67c7", "#7ab8e6"],
};
const PAGE_SECONDS = 5.5;
const SF = {
  play: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="10"/><path class="cut-f" d="M10 8v8l6-4z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M12 7v5.5l3.5 2"/></svg>',
  calendar: SYM.calendar,
  stack: SYM.stack,
  bubble: SYM.bubbleA,
  note: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M5.7 3.6h12.6a3 3 0 0 1 3 3v10.8a3 3 0 0 1-3 3H5.7a3 3 0 0 1-3-3V6.6a3 3 0 0 1 3-3zM5.6 8.4a.7.7 0 0 0-.7.7v8.3a.8.8 0 0 0 .8.8h12.6a.8.8 0 0 0 .8-.8V9.1a.7.7 0 0 0-.7-.7zM7.9 10.9h8.3a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5zm0 3.6h5.4a.75.75 0 0 1 0 1.5H7.9a.75.75 0 0 1 0-1.5z"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path class="f" d="M20 4c-9 0-15 4-15 11 0 1.5.4 2.8 1 4 1-3.5 3.5-6.5 7.5-8.5-3.3 2.5-5.6 5.5-6.6 9.3 1 .4 2.1.7 3.1.7C17 20.5 20 14 20 4z"/></svg>',
  bolt: SYM.bolt,
  flame: '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M10.8 2.2c.2-.7.9-.9 1.5-.5 4.4 3.2 7.4 7.6 7.4 12.3 0 5-3.2 8.3-7.7 8.3-4.4 0-7.7-3-7.7-7.5 0-2.7 1.2-5 2.9-6.6.5-.4 1.2-.2 1.3.4.2.8.6 1.5 1.2 2 1.3-2.4 1.7-5.3 1.1-8.4ZM12.2 12.2c.2-.4.6-.4.9-.1 1.7 1.4 2.6 2.9 2.6 4.4 0 2-1.5 3.4-3.6 3.4s-3.7-1.3-3.7-3.3c0-1 .4-1.8 1-2.5.3-.3.8-.2.9.2.1.4.3.7.6.9.7-.8 1.2-1.8 1.3-3Z"/></svg>',
  tray: '<svg viewBox="0 0 24 24"><path d="M3 13l2.5-7h13L21 13v5.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 18.5z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7"/></svg>',
};

// ---------- working it out ----------
// the seven days ending with `end` (a "YYYY-MM-DD" day; today if not given)
export function weekRecap({ end = D.today() } = {}) {
  const today = end;
  const start = D.dayString(-6, D.toDate(end));
  const inWeek = (day) => Boolean(day) && day >= start && day <= today;
  const logs = D.log.all().filter((e) => inWeek(e.day));
  const mins = D.minutesOf;

  const days = Array.from({ length: 7 }, (_, i) => {
    const day = D.dayString(i - 6, D.toDate(end));
    const date = D.toDate(day);
    return { day, letter: LETTERS[date.getDay()], name: date.toLocaleDateString("en-US", { weekday: "long" }), minutes: logs.filter((e) => e.day === day).reduce((s, e) => s + mins(e), 0) };
  });

  const bySubject = new Map();
  for (const e of logs) if (e.subject) bySubject.set(e.subject, (bySubject.get(e.subject) || 0) + mins(e));
  const topSubject = [...bySubject.entries()].map(([name, minutes]) => ({ name, minutes }))
    .sort((a, b) => (a.minutes !== b.minutes ? b.minutes - a.minutes : a.name.localeCompare(b.name)))[0] || null;

  // The First Two Minutes doesn't ask how it felt, so only focus sessions count
  const rated = logs.filter((e) => e.kind !== FTM && e.stressBefore && e.stressAfter);
  let calmer = null;
  if (rated.length >= 2) {
    const before = rated.reduce((s, e) => s + e.stressBefore, 0) / rated.length;
    const after = rated.reduce((s, e) => s + e.stressAfter, 0) / rated.length;
    if (after < before - 0.2) calmer = { before, after };
  }

  const cards = D.cards.all();
  const reviewedCards = cards.filter((c) => !c.language && inWeek(c.lastReviewed)).length;

  // the language being learned, or the one with the most words
  let course = courseById(D.store.get("session.learningLanguage", "es"));
  if (course && !languageProgress(course, cards, today).cards.length) course = null;
  if (!course) {
    let most = 0;
    for (const c of COURSES) { const n = languageProgress(c, cards, today).cards.length; if (n > most) { most = n; course = c; } }
  }
  let words = null;
  if (course) {
    const p = languageProgress(course, cards, today);
    const practised = p.cards.filter((c) => inWeek(c.lastReviewed)).length;
    if (p.knownCount + practised > 0) words = { language: course.name, known: p.knownCount, practised, streak: D.languageStreak() };
  }

  const notesWritten = D.library.all().filter((n) => inWeek(n.updated || n.created)).length;
  const limit = D.dayString(14, D.toDate(end));
  const test = D.tests.all().filter((t) => t.date >= today && t.date <= limit).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))[0];
  const nextTest = test ? { title: test.title, date: test.date, readyCards: cards.filter((c) => c.testDate === test.date).length } : null;

  const r = {
    days, starts: logs.length, firstTwo: logs.filter((e) => e.kind === FTM).length,
    minutes: logs.reduce((s, e) => s + mins(e), 0), topSubject, calm: calmer,
    parked: logs.reduce((s, e) => s + (e.parked || 0), 0), reviewedCards, words, notesWritten, nextTest,
  };
  r.studiedDays = days.filter((d) => d.minutes > 0).length;
  r.bestDay = days.filter((d) => d.minutes > 0).reduce((best, d) => (best && best.minutes >= d.minutes ? best : d), null);
  r.average = r.starts ? Math.round(r.minutes / r.starts) : 0;
  r.isEmpty = r.starts === 0 && r.reviewedCards === 0 && !(words?.practised) && r.notesWritten === 0;
  r.pages = [
    r.starts > 0 && "started",
    r.starts > 0 && r.minutes > r.starts * 2 && "grew",
    r.studiedDays >= 2 && "days",
    (r.calm || r.parked > 0) && "calmer",
    (r.reviewedCards > 0 || words) && "remembered",
    nextTest && "next",
    "summary",
  ].filter(Boolean);
  return r;
}

// Every Sunday at 6 pm the week waits on Progress as a story, to be watched
// once; then it steps aside until next Sunday (WeeklyStory in the app, which
// also sends a notification; the web can't without a server)
const SEEN = "session.weeklyStorySeen";
function lastSundayEvening(now) {
  const d = new Date(now);
  d.setHours(18, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  if (d > now) d.setDate(d.getDate() - 7);
  return d;
}
export function pendingWeekStory(now = new Date()) {
  const seen = D.store.get(SEEN, null);
  if (D.sampleLoaded()) {
    // the sample's made-up week would otherwise come back every Sunday
    if (seen === "sample") return null;
    const recap = weekRecap();
    return recap.isEmpty ? null : { id: "sample", end: D.today(), recap };
  }
  const id = D.dayString(0, lastSundayEvening(now));
  if (seen === id) return null;
  const recap = weekRecap({ end: id });
  return recap.isEmpty ? null : { id, end: id, recap };
}
export const markWeekStorySeen = (story) => D.store.set(SEEN, story.id);

export const recapLine = (r) => (r.starts > 0 ? `${r.starts} start${r.starts === 1 ? "" : "s"} · two minutes became ${r.minutes}` : "What you learned this week, as a story");

// seven thin bars: the shape of the week at a glance (the Home card)
export function miniBars(r) {
  const most = Math.max(1, ...r.days.map((d) => d.minutes));
  return `<span class="mini-bars" aria-hidden="true">${r.days.map((d) => `<i class="${d.minutes ? "on" : ""}" style="height:${Math.max(3, (28 * d.minutes) / most)}px"></i>`).join("")}</span>`;
}

function dayPhrase(day) {
  const n = D.daysBetween(D.today(), day);
  if (n <= 0) return "today";
  if (n === 1) return "tomorrow";
  const date = D.toDate(day);
  if (n <= 6) return date.toLocaleDateString("en-US", { weekday: "long" });
  return date.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

const one = (v) => v.toFixed(1);

// ---------- the pages ----------
function pageData(r, page) {
  const w = r.words;
  switch (page) {
    case "started": return {
      kicker: "THIS WEEK", big: { n: r.starts }, caption: r.starts === 1 ? "time you started" : "times you started",
      detail: "Starting is the hard part, and you did it." + (r.firstTwo > 0 ? ` ${r.firstTwo === r.starts ? "All" : r.firstTwo} of them began with The First Two Minutes.` : ""),
      visual: `<div class="wr-dots" style="--cols:${Math.max(1, Math.min(r.starts, 21, innerWidth < 768 ? 6 : 7))}">${Array.from({ length: Math.min(r.starts, 21) }, (_, i) => `<i class="${i < r.firstTwo ? "two" : ""}" style="--d:${0.15 + i * 0.07}s">${i < r.firstTwo ? "2′" : '<svg viewBox="0 0 24 24"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>'}</i>`).join("")}</div>`,
    };
    case "grew": return {
      kicker: "YOUR STARTS BECAME", big: { n: r.minutes }, caption: "minutes of real studying",
      detail: `Once you began, you stayed about ${r.average} each time. Starting was the hard part.`,
      visual: rings(),
    };
    case "days": {
      const most = Math.max(1, ...r.days.map((d) => d.minutes));
      return {
        kicker: "YOUR DAYS", big: { t: `${r.studiedDays} of 7 days` }, caption: "you sat down to study",
        detail: (r.bestDay ? `${r.bestDay.name} was your longest: ${r.bestDay.minutes} minutes.` : "") + (r.topSubject ? ` Most of it went to ${r.topSubject.name}: ${r.topSubject.minutes} minutes.` : ""),
        visual: `<div class="wr-bars">${r.days.map((d, i) => `<span class="${d === r.bestDay ? "best" : d.minutes ? "on" : ""}" style="--h:${Math.max(8, (170 * d.minutes) / most)}px;--d:${0.1 + i * 0.07}s"><em>${d.minutes || ""}</em><i></i><b>${d.letter}</b></span>`).join("")}</div>`,
      };
    }
    case "calmer": {
      const parkedLine = r.parked > 0 ? `You parked ${r.parked} thought${r.parked === 1 ? "" : "s"} for later instead of chasing ${r.parked === 1 ? "it" : "them"}.` : "";
      if (r.calm) {
        const x = (v) => `${((v - 1) / 4) * 100}%`;
        return {
          kicker: "HOW IT FELT", big: { t: "Calmer after" }, caption: "than when you started",
          detail: `On average your stress went from ${one(r.calm.before)} to ${one(r.calm.after)} out of 5. ${parkedLine}`,
          visual: `<div class="wr-meter"><div class="wr-track"><span class="mk before" style="left:${x(r.calm.before)}"><em>before</em><i></i></span>
            <span class="mk after" style="--from:${x(r.calm.before)};--to:${x(r.calm.after)}"><em>after</em><i></i></span></div>
            <div class="wr-ends"><span>${SF.leaf}Calm</span><span>${SF.bolt}Tense</span></div></div>`,
        };
      }
      return {
        kicker: "HOW IT FELT", big: { n: r.parked }, caption: r.parked === 1 ? "thought parked, not chased" : "thoughts parked, not chased",
        detail: "When something pulled you away, you wrote it down and kept going. It was all still there afterwards.",
        visual: `<div class="wr-parked">${Array.from({ length: Math.min(r.parked, 6) }, (_, i) => `<i style="--d:${0.15 + i * 0.1}s"><svg viewBox="0 0 24 24"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4V16A2.5 2.5 0 0 1 4 13.5z"/></svg></i>`).join("")}<b class="wr-tray">${SF.tray}</b></div>`,
      };
    }
    case "remembered": {
      const wordLine = w ? `${w.known} ${w.language} word${w.known === 1 ? "" : "s"} known${w.streak > 1 ? `, ${w.streak} days in a row.` : "."}` : "";
      const visual = `<div class="wr-fan">${[0, 1, 2].map((i) => `<i class="c${i}">${i === 2 ? SF.check : ""}</i>`).join("")}${w && w.streak > 1 ? `<b class="wr-flame">${SF.flame}${w.streak} days</b>` : ""}</div>`;
      return r.reviewedCards > 0
        ? { kicker: "WHAT STAYED", big: { n: r.reviewedCards }, caption: r.reviewedCards === 1 ? "card came back, right on time" : "cards came back, right on time", detail: `Just before you'd forget, so it sticks. ${wordLine}`, visual }
        : { kicker: "WHAT STAYED", big: { n: w?.known || 0 }, caption: `${w?.language || ""} words you know`, detail: `Known means remembered on different days, not just seen once.${(w?.streak || 0) > 1 ? ` ${w.streak} days in a row.` : ""}`, visual };
    }
    case "next": {
      const t = r.nextTest;
      const when = dayPhrase(t.date);
      const date = D.toDate(t.date);
      return {
        kicker: "COMING UP", big: { t: t.title }, caption: when.charAt(0).toUpperCase() + when.slice(1),
        detail: t.readyCards > 0 ? `${t.readyCards} card${t.readyCards === 1 ? " is" : "s are"} planned so the last review is the day before. You'll walk in ready.`
          : "Snap the page you need for it, and SESSION plans the reviews so you're ready the day before.",
        visual: `<div class="wr-cal"><b>${date.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}</b><strong>${date.getDate()}</strong><span>${date.toLocaleDateString("en-US", { weekday: "long" })}</span></div>`,
      };
    }
    default: {
      if (r.isEmpty) return {
        kicker: "YOUR WEEK IN SESSION", big: { t: "It starts with two minutes" }, caption: "Nothing here yet this week.",
        detail: "Start your first two minutes, or load the sample week from the tour, and this fills itself in.", visual: rings(),
      };
      const tiles = [
        r.starts > 0 && [SF.play, r.starts, r.starts === 1 ? "start" : "starts"],
        r.minutes > 0 && [SF.clock, r.minutes, "minutes"],
        r.studiedDays > 0 && [SF.calendar, r.studiedDays, r.studiedDays === 1 ? "day" : "days"],
        r.reviewedCards > 0 && [SF.stack, r.reviewedCards, "cards back"],
        w && w.known > 0 && [SF.bubble, w.known, `${w.language} words`],
        r.notesWritten > 0 && [SF.note, r.notesWritten, r.notesWritten === 1 ? "note" : "notes"],
      ].filter(Boolean);
      return {
        kicker: "YOUR WEEK IN SESSION", big: { t: r.starts > 0 ? "Two minutes at a time" : "Small steps count" }, caption: "Next week starts the same way.",
        detail: "Everything here stayed in this browser.",
        visual: `<div class="wr-tiles">${tiles.map(([icon, value, label], i) => `<span style="--d:${0.1 + i * 0.07}s"><i>${icon}</i><b data-count="${value}">${value}</b><small>${esc(label)}</small></span>`).join("")}</div>`,
      };
    }
  }
}

const rings = () => `<div class="wr-rings">${[0, 1, 2, 3].map((i) => `<i style="--s:${70 + i * 52}px;--d:${0.15 + i * 0.14}s" class="${i === 3 ? "outer" : ""}"></i>`).join("")}<b>2<small>min</small></b></div>`;

// ======================================================================
// The story
// ======================================================================
export function openWeekRecap({ onStart, end, onClose } = {}) {
  const r = weekRecap({ end });
  const pages = r.pages;
  let index = 0;
  let elapsed = 0;
  let paused = false;
  let timer = null;
  let body = null;
  const isLast = () => index >= pages.length - 1;

  function draw(back = false) {
    const page = pages[index];
    const p = pageData(r, page);
    const [c1, c2] = COLORS[page];
    const big = p.big.n !== undefined ? `<p class="wr-big num" data-count="${p.big.n}">${calm() ? p.big.n : 0}</p>` : `<p class="wr-big">${esc(p.big.t)}</p>`;
    body.innerHTML = `<div class="wkr" style="--c1:${c1};--c2:${c2}">
      <div class="wr-bg" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <header class="wr-top"><div class="wr-progress" role="img" aria-label="Page ${index + 1} of ${pages.length}">${pages.map((_, i) => `<span><i style="width:${i < index ? 100 : i > index ? 0 : isLast() ? 100 : 0}%"></i></span>`).join("")}</div>
        ${!isLast() ? `<button class="round-glass" type="button" data-wr="pause" aria-label="${paused ? "Play" : "Pause"}">${paused ? '<svg viewBox="0 0 24 24"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>' : '<svg viewBox="0 0 24 24"><rect class="f" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="f" x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>'}</button>` : ""}
        <button class="round-glass" type="button" data-wr="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="wr-page ${back ? "back" : ""}" data-wr-tap>
        <div class="wr-in">
          <div class="wr-visual" aria-hidden="true">${p.visual}</div>
          <p class="wr-kicker r1"><i style="background:${c1}"></i>${esc(p.kicker)}</p>
          <div class="r2">${big}</div>
          <p class="wr-caption r3">${esc(p.caption)}</p>
          <p class="wr-detail r4">${esc(p.detail)}</p></div></div>
      <footer class="wr-bottom">${isLast()
        ? (r.isEmpty ? `<button class="btn primary wide" type="button" data-wr="start"><svg viewBox="0 0 24 24"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg><span>Start my first two minutes</span></button>`
          : `${navigator.share || navigator.clipboard ? '<button class="btn glass" type="button" data-wr="share"><svg viewBox="0 0 24 24"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v6.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V12"/></svg><span>Share</span></button>' : ""}
             <button class="btn primary wr-done" type="button" data-wr="close">Done</button>`)
        : `${index > 0 ? '<button class="round-glass big" type="button" data-wr="back" aria-label="Previous page"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button>' : '<span class="wr-hint">Tap to go on</span>'}
           <button class="round-glass big tint" type="button" data-wr="next" aria-label="Next page"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button>`}</footer></div>`;
    // numbers count up, like the app's numeric text
    const box = body.querySelector(".wkr");
    void box.offsetWidth;
    box.classList.add("shown");
    if (!calm()) body.querySelectorAll("[data-count]").forEach((el) => countUp(el, Number(el.dataset.count)));
    play();
  }

  function countUp(el, to) {
    const startAt = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - startAt - 150) / 900);
      el.textContent = Math.round(to * (t <= 0 ? 0 : 1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function play() {
    clearInterval(timer);
    elapsed = 0;
    if (isLast()) return;
    const bar = body.querySelectorAll(".wr-progress i")[index];
    timer = setInterval(() => {
      if (paused || document.hidden) return;
      elapsed += 0.05;
      bar.style.width = `${Math.min(100, (elapsed / PAGE_SECONDS) * 100)}%`;
      if (elapsed >= PAGE_SECONDS) next();
    }, 50);
  }

  function next() { if (isLast()) return; index += 1; haptic(6); draw(); }
  function back() { if (index === 0) { elapsed = 0; return; } index -= 1; haptic(6); draw(true); }

  const page = openPage({ title: "Your week", cover: true, className: "recap-cover rounded", render(b) { body = b; draw(); } });
  page.onClose = () => { clearInterval(timer); onClose?.(); };
  page.body.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-wr]");
    if (b) {
      switch (b.dataset.wr) {
        case "close": page.close(); break;
        case "pause":
          paused = !paused;
          b.setAttribute("aria-label", paused ? "Play" : "Pause");
          b.innerHTML = paused ? '<svg viewBox="0 0 24 24"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>' : '<svg viewBox="0 0 24 24"><rect class="f" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="f" x="13.5" y="5" width="4" height="14" rx="1.2"/></svg>';
          break;
        case "next": next(); break;
        case "back": back(); break;
        case "start": page.close(); onStart?.(); break;
        case "share": {
          const text = `My week in SESSION: ${r.starts} starts. Two minutes became ${r.minutes}. Two minutes at a time.`;
          try { if (navigator.share) await navigator.share({ title: "My week in SESSION", text }); else { await navigator.clipboard.writeText(text); b.querySelector("span").textContent = "Copied"; } } catch { /* cancelled */ }
          break;
        }
      }
      return;
    }
    // the left third goes back, the rest moves on, like any story
    if (e.target.closest("[data-wr-tap]")) (e.clientX < window.innerWidth * 0.3 ? back : next)();
  });
  return page;
}
