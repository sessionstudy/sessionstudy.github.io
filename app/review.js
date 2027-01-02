// Spaced review, like the app's SpacedReviewView: the pile that's waiting with
// one button to start, the week ahead, each subject's pile and every card; one
// round (turn the card over, or write the answer and the browser checks it;
// missed cards come back once), and a summary. The round is also used for the words of a
// language path, and for words by ear.
import * as E from "./engine.js";
import * as D from "./data.js";
import { reviewDeck, strength, timeFor, STRENGTHS, STRENGTH_COLOR, ROUND_LIMIT } from "./deck.js";
import { subjectStyle, subjectSymbol, subjectRow } from "./look.js";
import { streakMoment } from "./streak.js";
import { checkWhole, goesOn, verdict } from "./cardmaker.js";
import { esc, plural, capFirst, haptic, highlight, calm, openPage, askFirst, sayWord, hearButton, listener, canListen, listenProblemText, SPEAKER, weekColumns, SF } from "./ui.js";

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>',
  check: SF.check,
  arrow: SF.arrow,
  okFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.800 12.300 2.900 2.900 5.500-6.200"/></svg>',
  okRing: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m7.800 12.300 2.900 2.900 5.500-6.200"/></svg>',
  backFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M9.800 6.800 7 9.600l2.800 2.800M7.400 9.600h5.800a3.300 3.300 0 0 1 0 6.600h-2.400"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 4.5 11.5 9 16M5 11.5h9.5a5 5 0 0 1 0 10H12"/></svg>',
  cycle: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  keyboard: SF.keyboard,
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="7" y="7" width="10" height="10" rx="2"/></svg>',
  calendar: SF.calendar,
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  bubble: SF.bubbleA,
  stack: SF.stack,
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  write: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.200L16.200 4.600a2 2 0 0 1 2.800 0l.4.4a2 2 0 0 1 0 2.800L8.200 19 4 20ZM14.500 6.300l3.200 3.200"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
  gap: '<svg viewBox="0 0 28 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="butt"><path d="M2.4 7.6V6a3 3 0 0 1 3-3h1.8M20.8 3h1.8a3 3 0 0 1 3 3v1.6M25.6 16.4V18a3 3 0 0 1-3 3h-1.8M7.2 21H5.4a3 3 0 0 1-3-3v-1.6M10 3h3.2M15.2 3h3.2M10 21h3.2M15.2 21h3.2M2.4 10.4v3.2M25.6 10.4v3.2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><g style="stroke-width:1.8"><path d="M3.6 6.3h16.8M9 6V4.6c0-.9.6-1.5 1.5-1.5h3c.9 0 1.5.6 1.5 1.5V6M5.5 6.5l.8 12.6a2 2 0 0 0 2 1.9h7.4a2 2 0 0 0 2-1.9l.8-12.6"/><path style="stroke-width:1.5" d="m9.2 9.8.3 7.6M12 9.8v7.6M14.8 9.8l-.3 7.6"/></g></svg>',
  run: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="14.5" cy="4.5" r="2"/><path d="M9 21l3-6 3 3v4M7 11l3-3 4 1 2 3h3M12 15l-2-3"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  wave: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h4l2-6 4 12 3-9 2 3h5"/></svg>',
};

const BLANK = "_____";
/** "flip" turns the cards over, like paper ones; "write" checks an answer */
export const flipsCards = () => D.store.get("session.cardStyle", "flip") === "flip";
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
    shown: null,       // {kind: correct|incorrect|unreadable|revealed|selfCheck|written, attempt, found}
    draft: "",         // the whole answer while it's being written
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
  // a card that asks for more than a word: the whole answer can be written
  const canWrite = () => canFlip() && !canCheck();
  // the words of a language are always written: that's how they're learned
  const canFlip = () => Boolean(card()) && !intro && !byEar && !card().language;
  const flips = () => canFlip() && flipsCards();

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
      correct: ["good", ICON.okFill, `Correct — ${intro ? `you ${verb} ` : ""}“${esc(shown.attempt)}”.${esc(nextTime())}`],
      incorrect: ["miss", SF.undoFill, `Not quite — you ${verb} “${esc(shown.attempt)}”. ${comesBack()}`],
      unreadable: ["miss", SF.questionFill, `I couldn’t hear that one. ${comesBack()}`],
      revealed: ["miss", SF.undoFill, `Here it is. ${comesBack()}`],
      selfCheck: ["ask", SF.brain, "Did you have it?"],
      written: shown.found?.isGood ? ["good", ICON.okFill, verdict(shown.found)] : ["miss", SF.undoFill, shown.found && verdict(shown.found)],
    };
    const [kind, icon, text] = map[shown.kind];
    return `<div class="rr-banner ${kind}" role="status">${icon}<span>${text}</span></div>`;
  }

  function actions(shown) {
    if (shown.kind === "selfCheck" || shown.kind === "written") {
      // each button says when the card is back; what was written only suggests one
      const [no, yes] = shown.found && !shown.found.isGood ? ["primary", "glass"] : ["glass", "primary"];
      const missed = st.missedOnce.has(card().id);
      const small = (text) => (intro ? "" : `<small>${esc(text)}</small>`);
      return `<div class="rr-row ${intro ? "" : "tall"}"><button class="btn ${no}" type="button" data-rr="no"><span class="rr-two"><span>${ICON.undo}Not yet</span>${small(!missed ? "in a moment" : isPractice ? "keep at it" : "tomorrow")}</span></button>
        <button class="btn ${yes}" type="button" data-rr="yes"><span class="rr-two"><span>${ICON.check}Got it</span>${small(isPractice ? "well done" : backAfter(missed ? "afterMiss" : "firstTry"))}</span></button></div>`;
    }
    const misheard = st.answeredBy === "say" && (shown.kind === "unreadable" || shown.kind === "incorrect");
    return `<button class="btn primary" type="button" data-rr="next">${ICON.arrow}<span>Next</span></button>
      ${misheard ? '<button class="btn link" type="button" data-rr="count">I said it right — count it</button>' : ""}`;
  }

  /** Turn the card, or answer it: a word is typed or said, a whole answer is written. */
  function switcher() {
    const all = [...(canFlip() ? [["flip", ICON.cycle, "Flip"]] : []), ...(canCheck() ? [["type", ICON.keyboard, "Type"], ...(canListen() ? [["say", ICON.mic, "Say"]] : [])] : [["type", ICON.write, "Write"]])];
    if (all.length < 2) return "";
    const now = flips() ? "flip" : canCheck() ? mode() : "type";
    return `<div class="rr-modes" role="group" aria-label="How to answer">${all.map(([id, icon, name]) => `<button type="button" class="${id === now ? "on" : ""}" data-rr-mode="${id}" aria-pressed="${id === now}">${icon}<span>${name}</span></button>`).join("")}</div>`;
  }
  const flipper = () => `${switcher()}<button class="btn primary" type="button" data-rr="flip">${ICON.cycle}<span>Show answer</span></button>`;

  function pad() {
    const m = mode();
    if (m === "say") {
      const status = st.problem ? listenProblemText(st.problem)
        : st.listening ? (st.hearing ? `I hear: “${esc(st.hearing)}”` : "Listening… say the missing word.")
        : "Tap the microphone and say the word.";
      return `${switcher()}<div class="rr-say">
        <button class="rr-mic ${st.listening ? "on" : ""}" type="button" data-rr="mic" aria-label="${st.listening ? "Stop listening" : "Say the answer"}">${st.listening ? ICON.stop : ICON.mic}</button>
        <p class="rr-status">${status}</p></div>
        <button class="btn link" type="button" data-rr="reveal">Show me the answer</button>`;
    }
    return `${switcher()}<form class="rr-type" data-rr-form>
        <input id="rr-input" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Missing word" aria-label="The missing word from the card">
        <button class="btn primary" type="submit" disabled>${ICON.check}<span>Check</span></button></form>
      <button class="btn link" type="button" data-rr="reveal">Show me the answer</button>`;
  }

  // one button: it turns the card, and checks what was written if there's something
  const writeButton = () => (st.draft.trim() ? `${ICON.check}<span>Check</span>` : `${ICON.cycle}<span>Show answer</span>`);
  const writer = () => `${switcher()}<form class="rr-write" data-rr-form>
      <textarea id="rr-whole" rows="4" maxlength="1200" placeholder="Write the whole answer" aria-label="Your answer">${esc(st.draft)}</textarea>
      <button class="btn primary" type="submit">${writeButton()}</button></form>
    <p class="rr-hint">Or say it in your head, then turn the card.</p>`;
  // the answer with the student's words in color, and the missing ones underlined
  const answerHtml = (c, shown) => (shown?.found ? shown.found.parts.map((p) => (p.state ? `<span class="rr-${p.state}">${esc(p.text)}</span>` : esc(p.text))).join("") : esc(c.answer));

  // what the first two minutes say above the card
  function subtitle() {
    if (!st.shown && st.lastMissed) return "No problem — you’ll see that one again.";
    if (!canCheck()) return "Answer in your head, then flip the card. Be honest; it’s just for you.";
    return mode() === "say" ? "Say the missing word. Your browser listens and checks it."
      : st.tight ? "Type the missing word." : "Type the missing word. Your browser checks it — nothing leaves it.";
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
    // a new card grows in, and one that was there a moment ago turns over
    const fresh = st.drawn !== st.step;
    const turning = !fresh && shown && !!host.querySelector(".rr-card:not(.flipped)");
    st.drawn = st.step;
    const flip = flips();
    host.innerHTML = `<div class="rr ${intro ? "intro" : ""} ${flip ? "flips" : ""}">
      ${intro ? `<p class="rr-count">${count}</p>` : `<div class="rr-top"><div class="rr-head"><span class="rr-title">${esc(title || (isPractice ? "PRACTICE" : "REVIEW"))}</span><span class="rr-count">${count}</span></div>
        <div class="rr-prog ${total > 14 ? "many" : ""}" aria-hidden="true">${Array.from({ length: total }, (_, i) => `<i class="${i < st.answers.length ? (st.answers[i] ? "ok" : "no") : i === st.answers.length ? "here" : ""}"></i>`).join("")}</div></div>`}
      <div class="rr-card ${shown && !turning ? "flipped" : ""} ${fresh ? "fresh" : ""} ${canCheck() || canWrite() ? "" : "tall"} ${c.language ? "word" : ""}" style="--tint:${tint}" ${flip ? "data-noswipe" : ""}>
        <div class="rr-inner">
          <div class="rr-face front" ${shown ? 'aria-hidden="true"' : ""}>${intro ? `<p class="rr-idea">Idea ${c.id + 1}</p>` : chip(c)}${byEar
            ? `<button class="rr-hear" type="button" data-hear="${esc(c.answer)}" data-hear-lang="${esc(c.language || "en")}" aria-label="Hear the word again" ${shown ? "disabled" : ""}>${SPEAKER}</button><p class="rr-q">Hear it, then write it.</p>`
            : `<p class="rr-q">${questionHtml(c)}</p>`}</div>
          <div class="rr-face back" ${shown ? "" : 'aria-hidden="true"'}>
            ${intro ? "" : chip(c)}${goesOn(c.question) ? `<p class="rr-filled">${esc(c.question)}</p>` : ""}<p class="rr-a ${hasGap(c.question) ? "" : "long"} ${c.answer.length > 150 ? "text" : ""} ${shown?.found ? "marked" : ""}">${answerHtml(c, shown)}</p>${shown?.found ? `<p class="rr-mine"><small>You wrote</small>${esc(shown.attempt)}</p>` : ""}
            ${intro ? `<p class="rr-filled">${context(c)}</p>` : hasGap(c.question) ? `<p class="rr-filled">${filled(c)}</p>` : ""}
          </div>
        </div>${flip ? '<span class="rr-sorts yes" aria-hidden="true">Got it</span><span class="rr-sorts no" aria-hidden="true">Not yet</span>' : ""}
      </div>
      <div class="rr-below">
        ${shown && flip ? `${actions(shown)}<p class="rr-hint">Or swipe the card: right if you had it, left if not.</p>`
          : shown ? `${banner(shown)}${c.language ? hearButton(c.answer, c.language) : ""}${actions(shown)}`
          : flip ? flipper()
          : canCheck() ? pad()
          : canWrite() ? writer()
          : `${intro ? "" : '<p class="rr-hint">Say the answer in your head, then turn the card over.</p>'}<button class="btn primary" type="button" data-rr="flip">${ICON.cycle}<span>Show answer</span></button>`}
      </div></div>`;
    if (turning) {
      const cardEl = host.querySelector(".rr-card");
      cardEl.getBoundingClientRect(); // drawn face up first, so there is something to turn
      cardEl.classList.add("flipped");
    }
    if (flip) swipes(host.querySelector(".rr-card"));
    const input = host.querySelector("#rr-input");
    if (input) {
      const submit = host.querySelector("[data-rr-form] button");
      input.addEventListener("input", () => (submit.disabled = !input.value.trim()));
      if (matchMedia("(pointer: fine)").matches || st.step > 0) setTimeout(() => input.focus({ preventScroll: true }), 250);
    }
    const whole = host.querySelector("#rr-whole");
    if (whole) {
      const submit = host.querySelector("[data-rr-form] button");
      whole.addEventListener("input", () => {
        const had = Boolean(st.draft.trim());
        st.draft = whole.value;
        if (had !== Boolean(st.draft.trim())) submit.innerHTML = writeButton();
      });
      if (matchMedia("(pointer: fine)").matches) setTimeout(() => whole.focus({ preventScroll: true }), 250);
    }
    // a word by ear says itself, once for each card
    if (byEar && !shown && st.said !== st.step) {
      st.said = st.step;
      setTimeout(() => { if (card() === c && !st.shown && host.isConnected) sayWord(c.answer, c.language); }, 450);
    }
  }

  /** The card follows the finger: turned over it goes right (had it) or left (not yet), before that a swipe turns it. */
  function swipes(el) {
    let drag = null;
    const place = (x) => {
      el.style.transform = x ? `translateX(${x.toFixed(1)}px) rotate(${(x / 24).toFixed(2)}deg)` : "";
      const share = st.shown ? Math.min(1, Math.abs(x) / 110) : 0;
      el.style.setProperty("--yes", x > 0 ? share.toFixed(3) : 0);
      el.style.setProperty("--no", x < 0 ? share.toFixed(3) : 0);
    };
    el.addEventListener("pointerdown", (e) => { if (e.isPrimary && !e.button && !el.classList.contains("goes")) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: 0, v: 0, t: e.timeStamp, on: false }; });
    el.addEventListener("pointermove", (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.on = true;
        el.classList.remove("fresh");
        el.classList.add("held");
        try { el.setPointerCapture(e.pointerId); } catch { /* fine */ }
      }
      drag.v = 0.6 * ((dx - drag.at) / Math.max(1, e.timeStamp - drag.t)) + 0.4 * drag.v;
      drag.t = e.timeStamp;
      drag.at = dx;
      place(st.shown ? dx : dx * 0.3);
    });
    const end = (e) => {
      if (drag?.id !== e.pointerId) return;
      const { on, at, v } = drag;
      drag = null;
      if (!on) return;
      el.classList.remove("held");
      // the click that comes after a swipe isn't a tap
      st.swipedAt = Date.now();
      const far = at + v * 160;
      if (e.type === "pointerup" && !st.shown && Math.abs(at) > 40) { place(0); haptic(8); reveal({ kind: "selfCheck" }); return; }
      if (e.type !== "pointerup" || !st.shown || Math.abs(far) < 110 || far * at < 0) { place(0); return; }
      haptic(at > 0 ? 18 : 8);
      const step = st.step;
      el.classList.add("goes");
      place(Math.sign(at) * (innerWidth * 0.75 + el.offsetWidth / 2));
      setTimeout(() => { if (st.step === step && host.isConnected) next(at > 0); }, calm() ? 0 : 200);
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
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
    } else if (result.kind !== "selfCheck") haptic(result.found?.isGood ? 18 : 8);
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
    st.draft = "";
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

  function checkWritten() {
    const attempt = st.draft.trim();
    reveal(attempt ? { kind: "written", attempt, found: checkWhole(attempt, card().answer) } : { kind: "selfCheck" });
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
      const chosen = m.dataset.rrMode;
      if (canFlip()) D.store.set("session.cardStyle", chosen === "flip" ? "flip" : "write");
      if (chosen !== "flip" && canCheck()) D.store.set("session.answerMode", chosen);
      st.listening = false; st.problem = "";
      render();
      return;
    }
    const b = e.target.closest("[data-rr]");
    const tapped = !b && e.target.closest(".rr-card");
    if (tapped && flips()) {
      if (Date.now() - (st.swipedAt || 0) < 350) return;
      // and once more to read the question again
      if (st.shown) tapped.classList.toggle("flipped"); else reveal({ kind: "selfCheck" });
      return;
    }
    // a card without a gap turns over with a tap on it too
    if (!b && !st.shown && !canCheck() && e.target.closest(".rr-card")) { if (canWrite()) checkWritten(); else reveal({ kind: "selfCheck" }); return; }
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
    if (canWrite()) { host.querySelector("#rr-whole").blur(); checkWritten(); return; }
    const input = host.querySelector("#rr-input");
    input.blur();
    check(input.value);
  };

  // sideways on an iPad the keyboard would hide the question: the card makes room for it
  const view = window.visualViewport;
  const place = () => {
    if (!host.isConnected) { view.removeEventListener("resize", place); return; }
    const covered = Math.max(0, innerHeight - view.height);
    const up = covered > 120 && view.scale < 1.05;
    host.style.setProperty("--kb", up ? `${Math.round(covered)}px` : "0px");
    // on a phone the card gets smaller, so "Check" stays above the keyboard
    if (intro && st.tight !== (up && innerWidth < 700)) {
      st.tight = up && innerWidth < 700;
      const scene = host.closest(".scene");
      scene?.classList.toggle("typing", st.tight);
      scene?.style.setProperty("--kb", up ? `${Math.round(covered)}px` : "0px");
      intro(subtitle());
      if (st.tight) scrollTo(0, 0);
    }
  };
  render();
  if (view) { view.addEventListener("resize", place); place(); }
  return { stop: () => { clearTimeout(st.timer); listener.cancel(); host.closest(".scene")?.classList.remove("typing"); view?.removeEventListener("resize", place); } };
}

// ======================================================================
// The forgetting curve card ("Why they come back")
// ======================================================================
export function curveSvg(first, gap) {
  // the app's chart: 0 to 100 % up the side, two weeks along the bottom
  const x = (d) => ((d / E.CURVE_SPAN) * 100).toFixed(2);
  const y = (m) => (((1.05 - m) / 1.05) * 100).toFixed(2);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.day)} ${y(p.memory)}`).join(" ");
  const withR = E.curveWithReviews(first, gap);
  const line = path(withR);
  const lines = [0, 0.5, 1].map((m) => `M0 ${y(m)}H100`).join("") + [0, 7, 14].map((d) => `M${x(d)} 0V100`).join("");
  return `<div class="mc-chart ${calm() ? "" : "curve-in"}" aria-hidden="true">
    <div class="mc-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="mcfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59ce3" stop-opacity="0.35"/><stop offset="1" stop-color="#b59ce3" stop-opacity="0"/></linearGradient></defs>
      <path class="grid" d="${lines}"/><path class="area" d="${line} L${x(withR.at(-1).day)} 100 L0 100 Z"/><path class="without" d="${path(E.curveWithoutReviews(first, gap))}"/><path class="with" d="${line}"/></svg>
      ${withR.filter((p) => p.review).map((p) => `<i style="left:${x(p.day)}%;top:${y(p.memory)}%"></i>`).join("")}</div>
    <span class="mc-y">${[1, 0.5, 0].map((m) => `<small style="top:${y(m)}%">${m * 100}%</small>`).join("")}</span>
    <span class="mc-x"><small>Today</small><small>1 week</small><small>2 weeks</small></span></div>`;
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
const weekCard = (week) => weekColumns("Coming back this week", week.map((d) => ({ ...d, label: D.weekdayShort(d.day) })),
  { spoken: week.filter((d) => d.count).map((d) => `${reviewDay(d.day)} ${cardCount(d.count)}`).join(", ") });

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
/** How a card went, as the summary draws it: "firstTry", "afterMiss" or "missed". */
export const outcomeIcon = (outcome) => (outcome === "missed" ? ICON.backFill : outcome === "firstTry" ? ICON.okFill : ICON.okRing);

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
      : due.length || !next ? `${timeFor(due.length)}. ${flipsCards() ? "Answer in your head, then turn the card." : "Your browser checks what you write."}`
      : `Next review ${reviewDay(next.day)} · ${cardCount(next.count)}.`;
    const soonest = d.cards.slice().sort((a, b) => a.due.localeCompare(b.due))[0];
    const head = `<div class="rv-head"><p class="rv-name">Review${subject ? ` · ${esc(subject)}` : ""}</p><h2 class="big-title" tabindex="-1">${esc(title)}</h2><p class="muted lead">${esc(subtitle)}</p></div>`;
    if (!d.cards.length) {
      body.innerHTML = `<div class="ap-wrap wide rv-wrap">${head}<div class="acard px-empty fills rv-none"><div class="rv-empty">${ICON.stack}</div>
        <button class="btn primary wide" type="button" data-rv="write">${ICON.plus}<span>Write a card</span></button></div></div>`;
      return;
    }
    const curve = `<div style="order:7">${memoryCurveCard(due.length ? 0 : D.daysBetween(D.today(), soonest.due), Math.max(1, soonest.interval || 1))}</div>`;
    body.innerHTML = `<div class="ap-wrap wide rv-wrap"><div class="cols"><div class="cl">
        <div style="order:1">${head}</div>
        <div style="order:2" class="${subject ? "rv-grow" : ""}">${pile(due)}</div>
        <div style="order:3" class="rv-go">${due.length
          ? `<button class="btn primary wide" type="button" data-rv="start" aria-label="Start with ${cardCount(Math.min(due.length, ROUND_LIMIT))}">${ICON.play}<span>Start</span></button>`
          : `<button class="btn glass wide" type="button" data-rv="practice">${ICON.run}<span>Practise ${cardCount(d.practice().length)}</span></button><p class="muted small center">Practice doesn’t move your schedule.</p>`}</div>
        ${subject ? "" : curve}
      </div><div class="cr">
        <div style="order:4" class="${subject ? "" : "rv-grow"}">${weekCard(d.week)}</div>
        ${subject ? curve : `<div style="order:5" class="rv-grow">${subjectPiles(d)}</div>`}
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
      return `<li class="rs-row ${sym}">${outcomeIcon(outcome)}<div>
        <p>${hasGap(card.question) ? filled(card) : esc(card.question)}</p>${parts.length ? `<small>${esc(capFirst(parts.join(" · ")))}</small>` : ""}</div></li>`;
    }).join("");
    const share = finished.length ? remembered / finished.length : 0;
    const around = 2 * Math.PI * 74;
    const tile = (n, label, color) => `<span class="rs-tile" style="--c:${n ? color : "rgba(255,255,255,0.35)"}"><b>${n}</b><small>${label}</small></span>`;
    body.innerHTML = `<div class="ap-wrap wide rv-wrap rs-wrap"><div class="cols"><div class="cl">
        <div style="order:1" class="rs-top">
          <div class="rs-ring ${allOk ? "ok" : ""}" aria-hidden="true"><svg viewBox="0 0 148 148"><circle class="t" cx="74" cy="74" r="74"/><circle class="v" cx="74" cy="74" r="74" style="--from:${around.toFixed(1)};stroke-dasharray:${around.toFixed(1)};stroke-dashoffset:${(around * (1 - share)).toFixed(1)}"/></svg><p><b>${remembered}/${finished.length}</b><small>remembered</small></p></div>
          <h2 class="big-title center" tabindex="-1">${esc(title)}</h2><p class="muted lead center">${esc(subtitle)}</p>
          <div class="rs-tiles">${tile(firstTry, "first try", "var(--mint)")}${tile(remembered - firstTry, "second try", "var(--amber)")}${tile(finished.length - remembered, practice ? "not yet" : "back tomorrow", "#ffb85c")}</div></div>
        ${practice ? "" : `<div style="order:1" class="rs-streak">${streakMoment()}</div>`}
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
        <h2 class="wide-title" tabindex="-1">All cards</h2>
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
        <div class="fg">${subjectRow('data-k="s"', st.s, { names })}</div>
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
    body.querySelector("[data-foot]").textContent = gap ? "The answer goes in the gap." : "The question is on the front, the answer on the back.";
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
