// Spaced review, like the app's SpacedReviewView: the pile that's waiting with
// one button to start, the week ahead, each subject's pile and every card; one
// round (type or say the missing word, the browser checks it, missed cards
// come back once), and a summary. The round is also used for the words of a
// language path, and for words by ear.
import * as E from "./engine.js";
import * as D from "./data.js";
import { reviewDeck, strength, timeFor, STRENGTHS, STRENGTH_COLOR, ROUND_LIMIT } from "./deck.js";
import { subjectStyle, subjectSymbol } from "./look.js";
import { esc, plural, capFirst, haptic, highlight, calm, openPage, askFirst, sayWord, hearButton, listener, canListen, listenProblemText, SPEAKER } from "./ui.js";

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4 4 9-9.5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12"/></svg>',
  cycle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  keyboard: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M7 14h10"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="7" y="7" width="10" height="10" rx="2"/></svg>',
  calendar: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  bubble: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v9a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4V17A2.5 2.5 0 0 1 4 14.5z"/></svg>',
  stack: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="3.5" y="9" width="17" height="11.5" rx="2.5"/><path d="M5.5 6h13M7.5 3h9"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  gap: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2.5" stroke-dasharray="3.4 2.8"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M9.5 6V4.5h5V6M6 6.5l1 13.5h10l1-13.5M10 10.5v6M14 10.5v6"/></svg>',
  run: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="14.5" cy="4.5" r="2"/><path d="M9 21l3-6 3 3v4M7 11l3-3 4 1 2 3h3M12 15l-2-3"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h4l2-6 4 12 3-9 2 3h5"/></svg>',
};

const BLANK = "_____";
const hasGap = (q) => q.includes(BLANK);
const filled = (card) => esc(card.question).replace(BLANK, `<b class="rr-fill">${esc(card.answer)}</b>`);
const questionHtml = (card) => esc(card.question).replace(BLANK, '<span class="rr-blank" aria-label="blank">?</span>');

// "today", "tomorrow", "on Sunday" or "in 12 days"
export function reviewDay(day) {
  const d = D.daysBetween(D.today(), day);
  if (d <= 0) return "today";
  if (d === 1) return "tomorrow";
  if (d < 7) return `on ${D.weekdayLong(day)}`;
  return `in ${d} days`;
}

// cards still to come, per day: [{day, count}]
export function upcoming(cards) {
  const map = new Map();
  for (const c of cards.filter((c) => c.due > D.today())) map.set(c.due, (map.get(c.due) || 0) + 1);
  return [...map.entries()].map(([day, count]) => ({ day, count })).sort((a, b) => a.day.localeCompare(b.day));
}

// ======================================================================
// One round
// ======================================================================
// mountRound(host, cards, { title, isPractice, onRecord(card, outcome), onFinish(finished) })
// `intro(subtitle)`: the cards of the first two minutes, laid out like RecallScene in the app
// `byEar`: the card only says the word; `showsDates: false` where the answers move just some cards
export function mountRound(host, cards, { title, isPractice = false, intro = null, byEar = false, showsDates = true, onRecord, onFinish }) {
  const st = {
    queue: [...cards],
    missedOnce: new Set(),
    finished: [],
    answers: [],       // how every answer so far went, for the bar at the top
    shown: null,       // {kind: correct|incorrect|unreadable|revealed|selfCheck, attempt}
    answeredBy: "type",
    step: 0,
    start: cards.length,
    timer: null,
    hearing: "",
    problem: "",
    listening: false,
  };
  const mode = () => {
    const saved = D.store.get("session.answerMode", "type");
    return saved === "say" && canListen() ? "say" : "type";
  };
  const card = () => st.queue[0];
  const canCheck = () => card() && E.canCheck(card());

  const comesBack = () => {
    if (!st.missedOnce.has(card().id)) return "It comes back in a moment.";
    if (intro) return "It’s saved for tomorrow’s review.";
    return isPractice ? "That’s what practice is for." : "It’s back tomorrow.";
  };

  // " Back in 4 days."
  const datesOn = showsDates && !isPractice && !intro;
  const backAfter = (outcome) => reviewDay(D.nextDue(card(), outcome));
  const nextTime = () => (datesOn ? ` Back ${backAfter(st.missedOnce.has(card().id) ? "afterMiss" : "firstTry")}.` : "");

  // the subject a card is from, or the language its word is in
  function chip(c) {
    const course = c.language ? D.courseById(c.language) : null;
    if (!course && !c.subject) return "";
    const style = subjectStyle(course ? "Languages" : c.subject);
    return `<span class="rr-chip" style="--c:${style.color}">${course ? ICON.bubble : subjectSymbol(c.subject)}<span>${esc(course?.name || c.subject)}</span></span>`;
  }

  function banner(shown) {
    const verb = st.answeredBy === "say" ? "said" : "typed";
    const map = {
      correct: ["good", ICON.check, `Correct — ${intro ? `you ${verb} ` : ""}“${esc(shown.attempt)}”.${esc(nextTime())}`],
      incorrect: ["miss", ICON.undo, `Not quite — you ${verb} “${esc(shown.attempt)}”. ${comesBack()}`],
      unreadable: ["miss", ICON.undo, `I couldn’t hear that one. ${comesBack()}`],
      revealed: ["miss", ICON.undo, `Here it is. ${comesBack()}`],
      selfCheck: ["ask", ICON.wave, "Did you have it?"],
    };
    const [kind, icon, text] = map[shown.kind];
    return `<div class="rr-banner ${kind}" role="status">${icon}<span>${text}</span></div>`;
  }

  function actions(shown) {
    if (shown.kind === "selfCheck") {
      // each button says when the card is back
      const missed = st.missedOnce.has(card().id);
      const small = (text) => (intro ? "" : `<small>${esc(text)}</small>`);
      return `<div class="rr-row ${intro ? "" : "tall"}"><button class="btn glass" type="button" data-rr="no"><span class="rr-two"><span>${ICON.undo}Not yet</span>${small(!missed ? "in a moment" : isPractice ? "keep at it" : "tomorrow")}</span></button>
        <button class="btn primary" type="button" data-rr="yes"><span class="rr-two"><span>${ICON.check}Got it</span>${small(isPractice ? "well done" : backAfter(missed ? "afterMiss" : "firstTry"))}</span></button></div>`;
    }
    const misheard = st.answeredBy === "say" && (shown.kind === "unreadable" || shown.kind === "incorrect");
    return `<button class="btn primary" type="button" data-rr="next">${ICON.arrow}<span>Next</span></button>
      ${misheard ? '<button class="btn link" type="button" data-rr="count">I said it right — count it</button>' : ""}`;
  }

  function pad() {
    const m = mode();
    const switcher = canListen()
      ? `<div class="rr-modes" role="group" aria-label="How to answer">
          <button type="button" class="${m === "type" ? "on" : ""}" data-rr-mode="type" aria-pressed="${m === "type"}">${ICON.keyboard}<span>Type</span></button>
          <button type="button" class="${m === "say" ? "on" : ""}" data-rr-mode="say" aria-pressed="${m === "say"}">${ICON.mic}<span>Say</span></button></div>`
      : "";
    if (m === "say") {
      const status = st.problem ? listenProblemText(st.problem)
        : st.listening ? (st.hearing ? `I hear: “${esc(st.hearing)}”` : "Listening… say the missing word.")
        : "Tap the microphone and say the word.";
      return `${switcher}<div class="rr-say">
        <button class="rr-mic ${st.listening ? "on" : ""}" type="button" data-rr="mic" aria-label="${st.listening ? "Stop listening" : "Say the answer"}">${st.listening ? ICON.stop : ICON.mic}</button>
        <p class="rr-status">${status}</p></div>
        <button class="btn link" type="button" data-rr="reveal">Show me the answer</button>`;
    }
    return `${switcher}<form class="rr-type" data-rr-form>
        <input id="rr-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Missing word" aria-label="The missing word from the card">
        <button class="btn primary" type="submit" disabled>${ICON.check}<span>Check</span></button></form>
      <button class="btn link" type="button" data-rr="reveal">Show me the answer</button>`;
  }

  // what the first two minutes say above the card
  function subtitle() {
    if (!st.shown && st.lastMissed) return "No problem — you’ll see that one again.";
    if (!canCheck()) return "Answer in your head, then flip the card. Be honest; it’s just for you.";
    return mode() === "say" ? "Say the missing word. Your browser listens and checks it."
      : "Type the missing word. Your browser checks it — nothing leaves it.";
  }
  const context = (c) => (c.context && c.context !== c.answer ? esc(c.context).replace(esc(c.answer), `<b class="rr-fill">${esc(c.answer)}</b>`) : "");

  function render() {
    const c = card();
    if (!c) return;
    const tint = highlight(intro ? c.id : st.step);
    const total = st.start + st.missedOnce.size;
    const shown = st.shown;
    intro?.(subtitle());
    const count = `${Math.min(st.step + 1, total)} of ${total}`;
    host.innerHTML = `<div class="rr ${intro ? "intro" : ""}">
      ${intro ? `<p class="rr-count">${count}</p>` : `<div class="rr-top"><div class="rr-head"><span class="rr-title">${esc(title || (isPractice ? "PRACTICE" : "REVIEW"))}</span><span class="rr-count">${count}</span></div>
        <div class="rr-prog ${total > 14 ? "many" : ""}" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < st.answers.length ? (st.answers[i] ? "ok" : "no") : i === st.answers.length ? "here" : ""}"></i>`).join("")}</div></div>`}
      <div class="rr-card ${shown ? "flipped" : ""} ${canCheck() ? "" : "tall"}" style="--tint:${tint}">
        <div class="rr-inner">
          <div class="rr-face front" ${shown ? 'aria-hidden="true"' : ""}>${intro ? `<p class="rr-idea">Idea ${c.id + 1}</p>` : chip(c)}${byEar
            ? `<button class="rr-hear" type="button" data-hear="${esc(c.answer)}" data-hear-lang="${esc(c.language || "en")}" aria-label="Hear the word again" ${shown ? "disabled" : ""}>${SPEAKER}</button><p class="rr-q">Hear it, then write it.</p>`
            : `<p class="rr-q">${questionHtml(c)}</p>`}</div>
          <div class="rr-face back" ${shown ? "" : 'aria-hidden="true"'}>
            ${intro ? "" : chip(c)}<p class="rr-a ${hasGap(c.question) ? "" : "long"}">${esc(c.answer)}</p>
            ${intro ? `<p class="rr-filled">${context(c)}</p>` : hasGap(c.question) ? `<p class="rr-filled">${filled(c)}</p>` : ""}
          </div>
        </div>
      </div>
      <div class="rr-below">
        ${shown ? `${banner(shown)}${c.language ? hearButton(c.answer, c.language) : ""}${actions(shown)}`
          : canCheck() ? pad()
          : `${intro ? "" : '<p class="rr-hint">Say the answer in your head, then turn the card over.</p>'}<button class="btn primary" type="button" data-rr="flip">${ICON.cycle}<span>Show answer</span></button>`}
      </div></div>`;
    const input = host.querySelector("#rr-input");
    if (input) {
      const submit = host.querySelector("[data-rr-form] button");
      input.addEventListener("input", () => (submit.disabled = !input.value.trim()));
      if (matchMedia("(pointer: fine)").matches || st.step > 0) setTimeout(() => input.focus({ preventScroll: true }), 250);
    }
    // a word by ear says itself, once for each card
    if (byEar && !shown && st.said !== st.step) {
      st.said = st.step;
      setTimeout(() => { if (card() === c && !st.shown && host.isConnected) sayWord(c.answer, c.language); }, 450);
    }
  }

  function reveal(result) {
    clearTimeout(st.timer);
    st.shown = result;
    render();
    const c = card();
    // a word card says the word, so you hear how it sounds
    if (c.language) sayWord(c.answer, c.language);
    if (result.kind === "correct") {
      haptic(18);
      st.timer = setTimeout(() => { if (st.shown === result) next(true); }, intro ? 1600 : 1400);
    } else if (result.kind !== "selfCheck") haptic(8);
  }

  function next(remembered) {
    clearTimeout(st.timer);
    listener.cancel();
    const c = card();
    if (!c) return;
    const rest = st.queue.slice(1);
    if (remembered) finish(c, st.missedOnce.has(c.id) ? "afterMiss" : "firstTry");
    else if (!st.missedOnce.has(c.id)) { st.missedOnce.add(c.id); rest.push(c); } // one more try at the end
    else finish(c, "missed");
    st.queue = rest;
    st.answers.push(remembered);
    st.shown = null;
    st.lastMissed = !remembered;
    st.answeredBy = "type";
    st.hearing = "";
    st.problem = "";
    st.listening = false;
    st.step += 1;
    if (!rest.length) { onFinish(st.finished); return; }
    render();
  }

  function finish(c, outcome) {
    st.finished.push({ card: c, outcome });
    if (!isPractice) onRecord?.(c, outcome);
  }

  function check(text) {
    const typed = text.trim();
    if (!typed) return;
    st.answeredBy = "type";
    reveal({ kind: E.isCorrect(typed, card().answer) ? "correct" : "incorrect", attempt: typed });
  }

  function startListening() {
    st.problem = "";
    st.hearing = "";
    listener.start(card().language || "en", {
      onState: (on) => { st.listening = on; if (!st.shown) render(); },
      onUpdate: (t) => { st.hearing = t; const s = host.querySelector(".rr-status"); if (s) s.textContent = t ? `I hear: “${t}”` : "Listening… say the missing word."; },
      onProblem: (kind) => { st.problem = kind; st.listening = false; if (!st.shown) render(); },
      onResult: (guesses) => {
        st.answeredBy = "say";
        if (!guesses.length) { reveal({ kind: "unreadable" }); return; }
        const right = guesses.find((g) => E.isCorrect(g, card().answer));
        reveal(right ? { kind: "correct", attempt: right } : { kind: "incorrect", attempt: guesses[0] });
      },
    });
  }

  host.onclick = (e) => {
    const m = e.target.closest("[data-rr-mode]");
    if (m) {
      listener.cancel();
      D.store.set("session.answerMode", m.dataset.rrMode);
      st.listening = false; st.problem = "";
      render();
      return;
    }
    const b = e.target.closest("[data-rr]");
    // a card without a gap turns over with a tap on it too
    if (!b && !st.shown && !canCheck() && e.target.closest(".rr-card")) { reveal({ kind: "selfCheck" }); return; }
    if (!b) return;
    switch (b.dataset.rr) {
      case "reveal": listener.cancel(); st.answeredBy = mode(); reveal({ kind: "revealed" }); break;
      case "flip": reveal({ kind: "selfCheck" }); break;
      case "yes": next(true); break;
      case "no": next(false); break;
      case "next": next(st.shown?.kind === "correct"); break;
      case "count": next(true); break;
      case "mic": st.listening ? listener.stop() : startListening(); break;
    }
  };
  host.onsubmit = (e) => {
    if (!e.target.matches("[data-rr-form]")) return;
    e.preventDefault();
    const input = host.querySelector("#rr-input");
    input.blur();
    check(input.value);
  };

  render();
  return { stop: () => { clearTimeout(st.timer); listener.cancel(); } };
}

// ======================================================================
// The forgetting curve card ("Why they come back")
// ======================================================================
export function curveSvg(first, gap) {
  const W = 320, H = 150, L = 6, R = 314, T = 10, B = 124;
  const x = (d) => L + (d / E.CURVE_SPAN) * (R - L);
  const y = (m) => T + (1 - m) * (B - T);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)} ${y(p.memory).toFixed(1)}`).join(" ");
  const withR = E.curveWithReviews(first, gap);
  const without = E.curveWithoutReviews(first, gap);
  const dots = withR.filter((p) => p.review).map((p) => `<circle class="dot" cx="${x(p.day).toFixed(1)}" cy="${y(1)}" r="3.5"/>`).join("");
  return `<svg class="mc-svg ${calm() ? "" : "draw"}" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">
    <line class="axis" x1="${L}" x2="${R}" y1="${B}" y2="${B}"/>
    <path class="without" d="${path(without)}"/><path class="with" pathLength="1" d="${path(withR)}"/>${dots}
    <text x="${L}" y="${H - 6}">today</text><text x="${x(7)}" y="${H - 6}" text-anchor="middle">1 week</text><text x="${R}" y="${H - 6}" text-anchor="end">2 weeks</text></svg>`;
}

export function memoryCurveCard(first, gap) {
  const reviews = E.curveWithReviews(first, gap).filter((p) => p.review).length;
  const left = E.leftWithoutReviews(first, gap);
  return `<article class="acard mc-card" aria-label="Why cards come back. With ${reviews} short reviews in the next two weeks, the memory stays strong. Without any review, about ${left} percent is left after two weeks.">
    <p class="caps-mist">${ICON.wave}<span>Why they come back</span></p>
    <p class="mc-text">Each review lands just before a memory fades — and every one makes it fade slower.</p>
    ${curveSvg(first, gap)}
    <div class="mc-legend"><span><i class="solid"></i>${plural(reviews, "short review")}</span><span><i class="dashed"></i>No review: ${left}% left</span></div>
    <p class="mc-note">A simple model of the forgetting curve, not a measurement of you.</p></article>`;
}

// ======================================================================
// The Review screen
// ======================================================================
const cardCount = (n) => plural(n, "card");

/** the pile that's waiting, the first question on top; with nothing waiting, an empty table with a tick on it */
function pile(due) {
  if (!due.length) return `<div class="rv-clear" aria-hidden="true">${ICON.seal}</div>`;
  const first = due[0];
  const style = subjectStyle(first.language ? "Languages" : first.subject);
  const name = first.language ? D.courseById(first.language)?.name : first.subject;
  return `<button class="rv-pile" type="button" data-rv="start" aria-label="First card: ${esc(first.question.replace(BLANK, "blank"))}. Starts the review">
    ${due[2] ? '<i class="b2"></i>' : ""}${due[1] ? '<i class="b1"></i>' : ""}
    <span class="rv-first">${name ? `<span class="rr-chip" style="--c:${style.color}">${first.language ? ICON.bubble : subjectSymbol(first.subject)}<span>${esc(name)}</span></span>` : ""}
      <span class="rv-q">${questionHtml(first)}</span></span></button>`;
}

/** seven days, a column each: how many cards come back on which day */
function weekCard(week) {
  const most = Math.max(1, ...week.map((d) => d.count));
  const spoken = week.filter((d) => d.count).map((d) => `${reviewDay(d.day)} ${cardCount(d.count)}`).join(", ");
  return `<article class="acard rv-week" role="img" aria-label="Coming back this week: ${esc(spoken || "nothing")}"><p class="rv-caps">Coming back this week</p>
    <div class="rv-days">${week.map((d) => `<span class="${d.isToday ? "today" : ""} ${d.count ? "" : "none"}"><b>${d.count}</b><i style="height:${d.count ? Math.max(14, Math.round((58 * d.count) / most)) : 6}px"></i><small>${d.isToday ? "Now" : D.weekdayShort(d.day)}</small></span>`).join("")}</div></article>`;
}

function subjectPiles(deck) {
  return `<article class="acard rv-subs"><p class="rv-caps">By subject</p>${deck.subjects.map((x) => {
    const style = subjectStyle(x.name);
    return `<button class="rv-sub" type="button" data-rv-subject="${esc(x.name)}" style="--c:${style.color}" aria-label="${esc(x.name || "No subject")}, ${x.strong} of ${x.total} strong. ${x.due ? `${x.due} back. Starts with these cards` : "Practises these cards. Your schedule stays the same"}">
      <span class="rv-ico">${subjectSymbol(x.name)}</span>
      <span class="rv-stext"><b>${esc(x.name || "No subject")}</b><span><span class="rv-bar"><i style="width:${(x.strong / Math.max(1, x.total)) * 100}%"></i></span><em>${x.strong} of ${x.total} strong</em></span></span>
      <span class="rv-tag ${x.due ? "due" : ""}">${x.due ? `${x.due} back` : "Practise"}</span></button>`;
  }).join("")}</article>`;
}

/** @param startsNow the student already said "start": straight to the first card */
export function openReview({ subject = null, startsNow = false } = {}) {
  let stage = "overview";
  let round = null;
  const deck = () => reviewDeck(D.cards.all(), subject);

  function start(cards, practice) {
    if (!cards.length) return;
    haptic();
    stage = "round";
    round = { practice, cards: cards.slice(0, ROUND_LIMIT) };
    page.rerender();
  }

  function overview(body) {
    const d = deck();
    const due = d.due;
    const next = upcoming(d.cards)[0];
    const title = !d.cards.length ? "No cards yet" : !due.length ? "You’re caught up" : due.length === 1 ? "1 card is back" : `${due.length} cards are back`;
    const subtitle = !d.cards.length ? "The First Two Minutes makes three from a page of notes. You can also write one yourself."
      : due.length > ROUND_LIMIT ? `The first ${ROUND_LIMIT} now, the rest after. ${timeFor(ROUND_LIMIT)}.`
      : due.length || !next ? `${timeFor(due.length)}. Your browser checks what you write.`
      : `Next review ${reviewDay(next.day)} · ${cardCount(next.count)}.`;
    const soonest = d.cards.slice().sort((a, b) => a.due.localeCompare(b.due))[0];
    const head = `<div class="rv-head"><h2 class="big-title" tabindex="-1">${esc(title)}</h2><p class="muted lead">${esc(subtitle)}</p></div>`;
    if (!d.cards.length) {
      body.innerHTML = `<div class="ap-wrap rv-wrap">${head}<div class="rv-empty">${ICON.stack}</div>
        <button class="btn primary wide" type="button" data-rv="write">${ICON.plus}<span>Write a card</span></button></div>`;
      return;
    }
    body.innerHTML = `<div class="ap-wrap wide rv-wrap"><div class="cols"><div class="cl">
        <div style="order:1">${head}</div>
        <div style="order:2">${pile(due)}</div>
        <div style="order:3" class="rv-go">${due.length
          ? `<button class="btn primary wide" type="button" data-rv="start" aria-label="Start with ${cardCount(Math.min(due.length, ROUND_LIMIT))}">${ICON.play}<span>Start</span></button>`
          : `<button class="btn glass wide" type="button" data-rv="practice">${ICON.run}<span>Practise ${cardCount(d.practice().length)}</span></button><p class="muted small center">Practice doesn’t move your schedule.</p>`}</div>
        <div style="order:7">${memoryCurveCard(due.length ? 0 : D.daysBetween(D.today(), soonest.due), Math.max(1, soonest.interval || 1))}</div>
      </div><div class="cr">
        <div style="order:4">${weekCard(d.week)}</div>
        ${subject ? "" : `<div style="order:5">${subjectPiles(d)}</div>`}
        <button style="order:6" class="acard rv-all" type="button" data-rv="all" aria-label="All cards, ${cardCount(d.cards.length)}, ${d.strongCount} strong. Look through your cards, change or delete them">
          <span class="rv-ico">${ICON.stack}</span><span><b>All cards</b><small>${cardCount(d.cards.length)} · ${d.strongCount} strong</small></span>${ICON.chev}</button>
      </div></div></div>`;
  }

  function summary(body, finished, practice) {
    const remembered = finished.filter((f) => f.outcome !== "missed").length;
    const firstTry = finished.filter((f) => f.outcome === "firstTry").length;
    const allOk = remembered === finished.length;
    const next = upcoming(deck().cards)[0];
    const title = practice ? "Practice done" : allOk ? (finished.length === 1 ? "Remembered" : `All ${finished.length} remembered`) : `${remembered} of ${finished.length} remembered`;
    const subtitle = practice ? "Your schedule stays the same."
      : next ? `Next review ${reviewDay(next.day)} · ${cardCount(next.count)}. Each one you knew waits longer now.`
      : "That’s everything for now.";
    const saved = new Map(D.cards.all().map((c) => [c.id, c]));
    const rows = finished.map(({ card, outcome }) => {
      const parts = [outcome === "afterMiss" ? "second try" : null, practice ? null : `back ${reviewDay(saved.get(card.id)?.due || card.due)}`].filter(Boolean);
      const sym = outcome === "firstTry" ? "ok" : outcome === "afterMiss" ? "after" : "missed";
      return `<li class="rs-row ${sym}"><i aria-hidden="true">${outcome === "missed" ? "↺" : "✓"}</i><div>
        <p>${hasGap(card.question) ? filled(card) : esc(card.question)}</p>${parts.length ? `<small>${esc(capFirst(parts.join(" · ")))}</small>` : ""}</div></li>`;
    }).join("");
    const share = finished.length ? remembered / finished.length : 0;
    const around = 2 * Math.PI * 67.5;
    const tile = (n, label, color) => `<span class="rs-tile" style="--c:${n ? color : "rgba(255,255,255,0.35)"}"><b>${n}</b><small>${label}</small></span>`;
    body.innerHTML = `<div class="ap-wrap wide rv-wrap"><div class="cols"><div class="cl">
        <div style="order:1" class="rs-top">
          <div class="rs-ring ${allOk ? "ok" : ""}" aria-hidden="true"><svg viewBox="0 0 148 148"><circle class="t" cx="74" cy="74" r="67.5"/><circle class="v" cx="74" cy="74" r="67.5" style="--from:${around.toFixed(1)};stroke-dasharray:${around.toFixed(1)};stroke-dashoffset:${(around * (1 - share)).toFixed(1)}"/></svg><p><b>${remembered}/${finished.length}</b><small>remembered</small></p></div>
          <h2 class="big-title center" tabindex="-1">${esc(title)}</h2><p class="muted lead center">${esc(subtitle)}</p>
          <div class="rs-tiles">${tile(firstTry, "first try", "var(--mint)")}${tile(remembered - firstTry, "second try", "var(--amber)")}${tile(finished.length - remembered, practice ? "not yet" : "back tomorrow", "var(--sys-orange)")}</div></div>
        <div style="order:3" class="rs-btns"><button class="btn primary wide" type="button" data-rv="done">${ICON.check}<span>Done</span></button>
          <button class="btn link" type="button" data-rv="overview">Back to Review</button></div>
      </div><div class="cr"><ul style="order:2" class="acard rs-list">${rows}</ul></div></div></div>`;
    if (allOk) haptic(25);
  }

  const page = openPage({
    title: subject ? `Review · ${subject}` : "Review", className: "rounded rv-page",
    back: "Home",
    action: { label: "New card", icon: ICON.plus, run: () => openCardComposer(subject, () => page.rerender()) },
    render(body, api) {
      api.page.classList.toggle("in-round", stage !== "overview");
      if (stage === "overview") overview(body);
      else if (stage === "round") {
        body.innerHTML = '<div class="ap-wrap wide rv-wrap"><div class="rr-host"></div></div>';
        mountRound(body.querySelector(".rr-host"), round.cards, {
          isPractice: round.practice,
          onRecord: (card, outcome) => D.recordReview(card.id, outcome),
          onFinish: (finished) => {
            if (!round.practice) {
              const right = finished.filter((f) => f.outcome === "firstTry").length;
              D.reviews.add({ day: D.today(), right, total: finished.length });
            }
            stage = { finished, practice: round.practice };
            page.rerender();
          },
        });
      } else summary(body, stage.finished, stage.practice);
      body.scrollTop = 0;
    },
  });
  page.page.addEventListener("page-refresh", () => { if (stage === "overview") page.rerender(); });
  page.body.addEventListener("click", (e) => {
    const s = e.target.closest("[data-rv-subject]");
    if (s) {
      const due = deck().dueIn(s.dataset.rvSubject);
      start(due.length ? due : deck().practice(s.dataset.rvSubject), !due.length);
      return;
    }
    const b = e.target.closest("[data-rv]");
    if (!b) return;
    switch (b.dataset.rv) {
      case "start": start(deck().due, false); break;
      case "practice": start(deck().practice(), true); break;
      case "all": haptic(); openCardLibrary(subject); break;
      case "done": page.close(); break;
      case "overview": stage = "overview"; page.rerender(); break;
      case "write": openCardComposer(subject, () => page.rerender()); break;
    }
  });
  if (startsNow) start(deck().due, false);
  return page;
}

// ======================================================================
// All cards (CardLibraryView): search them, see how well each has settled and
// when it's back, tap one to put it right or take it out
// ======================================================================
export function openCardLibrary(subject = null) {
  let search = "";
  let only = null;
  const cards = () => reviewDeck(D.cards.all(), subject).cards;
  const matches = (c) => { const t = E.normalized(search); return !t || E.normalized(`${c.question} ${c.answer}`).includes(t); };

  function tile(c) {
    const s = strength(c);
    return `<button class="cl-tile" type="button" data-card="${esc(c.id)}" style="--c:${STRENGTH_COLOR[s]}">
      ${hasGap(c.question) ? `<span class="cl-line">${filled(c)}</span>` : `<b class="cl-line">${esc(c.question)}</b><span class="cl-ans">${esc(c.answer)}</span>`}
      <span class="cl-state"><i></i><b>${s}</b><span>· ${c.due <= D.today() ? "back now" : `back ${esc(reviewDay(c.due))}`}</span></span></button>`;
  }
  function results() {
    const all = cards();
    const shown = all.filter((c) => (!only || strength(c) === only) && matches(c));
    const names = [...new Set([...D.allSubjects().map((x) => x.name), ...shown.map((c) => c.subject || "")])];
    const shelves = names.map((name) => [name, shown.filter((c) => (c.subject || "").toLowerCase() === name.toLowerCase()).sort((a, b) => a.due.localeCompare(b.due))]).filter(([, l]) => l.length);
    if (!shelves.length) {
      const [title, text] = search.trim() ? [`No Results for “${search.trim()}”`, "Check the spelling or try a new search."]
        : [all.length ? "None here yet" : "No cards yet", only === "Strong" ? "A card is strong once you’ve remembered it on several different days." : "Tap + to write one."];
      return `<div class="cl-none">${search.trim() ? ICON.search : ICON.stack}<b>${esc(title)}</b><p>${esc(text)}</p></div>`;
    }
    return shelves.map(([name, list]) => `<section class="cl-shelf"><h3 style="color:${subjectStyle(name).color}">${subjectSymbol(name)}<span>${esc(name || "No subject")} · ${list.length}</span></h3><div class="cl-grid">${list.map(tile).join("")}</div></section>`).join("");
  }
  const chips = () => [null, ...STRENGTHS].map((s) => `<button type="button" class="${only === s ? "on" : ""}" data-only="${s || ""}" aria-pressed="${only === s}" style="--c:${s ? STRENGTH_COLOR[s] : "#fff"}">${s ? "<i></i>" : ""}<span>${s || "All"}</span><em>${cards().filter((c) => !s || strength(c) === s).length}</em></button>`).join("");

  const page = openPage({
    title: "All cards", className: "rounded cl-page", back: "Review",
    action: { label: "New card", icon: ICON.plus, run: () => openCardComposer(subject, () => page.rerender()) },
    render(body) {
      body.innerHTML = `<div class="ap-wrap cl-wrap"><label class="ios-search">${ICON.search}<input type="search" id="cl-q" value="${esc(search)}" placeholder="Search your cards" autocomplete="off" enterkeyhint="search"></label>
        <div class="cl-chips" role="group" aria-label="Which cards">${chips()}</div><div class="cl-results">${results()}</div></div>`;
    },
  });
  const redraw = () => { page.body.querySelector(".cl-chips").innerHTML = chips(); page.body.querySelector(".cl-results").innerHTML = results(); };
  page.body.addEventListener("input", (e) => { if (e.target.id === "cl-q") { search = e.target.value; redraw(); } });
  page.body.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-only]");
    if (chip) { haptic(); only = chip.dataset.only || null; redraw(); return; }
    const t = e.target.closest("[data-card]");
    if (t) { haptic(); openCardComposer(null, redraw, D.cards.all().find((c) => c.id === t.dataset.card)); }
  });
  return page;
}

// ======================================================================
// Writing or changing a card (FlashcardComposer). A gap in the question means
// Session can check the answer; without one the card is turned over.
// ======================================================================
export function openCardComposer(subject, onSaved, card = null) {
  const st = { s: card ? card.subject || "" : subject || D.allSubjects()[0].name, q: card?.question || "", a: card?.answer || "" };
  const names = D.allSubjects().map((x) => x.name);
  if (st.s && !names.includes(st.s)) names.push(st.s);
  const ready = () => Boolean(st.q.trim() && st.a.trim());

  function save(api) {
    if (!ready()) return;
    const question = st.q.trim(), answer = st.a.trim();
    const change = { question, answer, subject: st.s, context: question.replace(BLANK, answer) };
    if (card) {
      // the schedule stays, unless the answer is a different one: then there's something new to remember
      const isNew = E.normalized(card.answer) !== E.normalized(answer);
      D.cards.update(card.id, { ...change, ...(isNew ? { interval: 0, reviewCount: 0, due: D.today(), lastReviewed: undefined, heardAt: undefined } : {}) });
    } else D.cards.add({ id: D.uid(), topic: "My cards", due: D.today(), interval: 0, ...change });
    haptic(15);
    api.close();
    onSaved?.();
  }

  const page = openPage({
    title: card ? "Edit Card" : "New Memory Card", back: "Cancel", sheet: true, large: true, a11y: false,
    action: { label: "Save", run: save },
    render(body) {
      const gap = hasGap(st.q);
      body.innerHTML = `<form class="ap-wrap form" onsubmit="return false">
        <div class="fg"><label class="fg-row"><span>Subject</span><select data-k="s">${names.map((n) => `<option ${n === st.s ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label></div>
        <p class="fg-h">Question</p>
        <div class="fg"><textarea class="fg-input" data-k="q" rows="1" placeholder="What do you want to remember?" aria-label="Question">${esc(st.q)}</textarea>
          <button class="fg-act" type="button" data-cc="gap" ${gap ? "hidden" : ""}>${ICON.gap}<span>Add a gap</span></button></div>
        <p class="fg-foot" data-foot></p>
        <p class="fg-h">Answer</p>
        <div class="fg"><textarea class="fg-input" data-k="a" rows="1" aria-label="Answer">${esc(st.a)}</textarea></div>
        ${card ? `<div class="fg fg-last"><button class="fg-act danger" type="button" data-cc="delete">${ICON.trash}<span>Delete card</span></button></div>` : ""}</form>`;
      hints(body);
    },
  });
  function hints(body = page.body) {
    const gap = hasGap(st.q);
    body.querySelector('[data-cc="gap"]').hidden = gap;
    body.querySelector("[data-foot]").textContent = gap ? "The answer goes in the gap. SESSION checks what you write." : "With a gap, SESSION checks your answer. Without one, you turn the card over.";
    body.querySelector('[data-k="a"]').placeholder = gap ? "The missing word" : "Write the answer in your own words";
  }
  page.setActionEnabled(ready());
  page.body.addEventListener("input", (e) => {
    if (!e.target.dataset.k) return;
    st[e.target.dataset.k] = e.target.value;
    page.setActionEnabled(ready());
    hints();
  });
  page.body.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-cc]");
    if (!b) return;
    haptic();
    if (b.dataset.cc === "gap") {
      const field = page.body.querySelector('[data-k="q"]');
      st.q = `${st.q.trim()}${st.q.trim() ? " " : ""}${BLANK}`;
      field.value = st.q;
      field.focus();
      hints();
      page.setActionEnabled(ready());
    } else if (await askFirst("Delete this card?", "It won’t come back in your reviews.")) {
      D.cards.remove(card.id);
      page.close();
      onSaved?.();
    }
  });
  if (!card) setTimeout(() => page.body.querySelector("textarea")?.focus({ preventScroll: true }), 350);
  return page;
}
