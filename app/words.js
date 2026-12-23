// Learn words, like the app's LanguagesView: Spanish, English (for Hungarian
// speakers), German or French, a little every day. Three new words, the ones
// that are back, and a level that only grows with words that stayed.
import * as D from "./data.js";
import { a11yButton } from "./a11y.js";
import { WORDS_PER_LEVEL, courseWords, newWordCard, planLine } from "./courses.js";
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
};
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
  const line = started
    ? `Level ${p.level} · ${p.knownCount === 0 ? `${p.learningCount} learning` : `${p.knownCount} known`}${streak > 1 ? ` · ${streak} days in a row` : ""}`
    : "Three new words a day. Spanish, English, German or French.";
  return { course, p, plan, streak, doneToday, started, line, planText: planLine(plan) };
}

function statsPanel(p, streak) {
  return `<article class="acard lw-stats lum" aria-label="Level ${p.level}. ${p.knownCount} known, ${p.learningCount} learning. ${WORDS_PER_LEVEL - p.towardNext} more for level ${p.level + 1}.">
    <div class="lw-level"><b>Level ${p.level}</b>${streak > 0 ? `<span class="lw-streak">${ICON.flame}${streak === 1 ? "1 day" : `${streak} days in a row`}</span>` : ""}</div>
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
      const units = course.units.map((unit, i) => {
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
      }).join("");
      body.innerHTML = `<div class="ap-wrap">
        <div class="ap-head"><p class="caps-coral">${ICON.bubble}<span>Learn words</span></p>
          <h2 class="big-title" tabindex="-1" lang="${course.id}">${esc(course.greeting)}</h2>
          <p class="muted lead">Three new words a day, and the ones that are back. Hear them, say them, and watch the words you know add up.</p></div>
        <div class="lw-picker" role="group" aria-label="Language">${D.COURSES.map((c) => `
          <button type="button" class="${c.id === course.id ? "on" : ""}" data-course="${c.id}" aria-pressed="${c.id === course.id}">
            <b>${esc(c.name)}</b><small>${esc(c.note || c.greeting)}</small></button>`).join("")}</div>
        ${statsPanel(p, streak)}
        <div class="lw-today">
          <button class="btn primary wide" type="button" data-words="start" ${plan.isEmpty ? "disabled" : ""}>
            ${plan.isEmpty ? `${ICON.check}<span>All caught up</span>` : doneToday ? `${ICON.plus}<span>${plan.newWords.length} more words</span>` : `${ICON.play}<span>Today’s words</span>`}</button>
          <p class="muted small center">${esc(doneToday && !plan.isEmpty ? "Today’s words are done. More is a bonus." : planLine(plan))}</p></div>
        <p class="caps-dim">Your path</p>
        <div class="lw-units">${units}</div>
        <article class="acard lw-own lum">
          <h3>${ICON.camera}<span>Your own words</span></h3>
          <p class="muted">${p.ownWordCount === 0
            ? "Words from class count too. Paste or scan a word list in “Can’t get started?”, or write one in Notes like “el perro – the dog”."
            : `${p.ownWordCount} of your words come from your own lists. They come back with the rest.`}</p>
          <button class="pill-btn" type="button" data-words="write">${ICON.pencil}<span>Write a word list</span></button></article>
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
        ${more.newWords.length ? '<button class="btn link" type="button" data-dw="more">Feeling good? 3 more words</button>' : ""}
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
