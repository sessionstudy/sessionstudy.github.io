// Spaced review, like the app's SpacedReviewView: an overview of what's back,
// one round (type or say the missing word, the browser checks it, missed
// cards come back once), and a summary. The round is also used for the
// daily words of a language path.
import * as E from "./engine.js";
import * as D from "./data.js";
import { $, esc, plural, capFirst, haptic, highlight, calm, openPage, sayWord, hearButton, listener, canListen, listenProblemText } from "./ui.js";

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
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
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
export function mountRound(host, cards, { title, isPractice = false, onRecord, onFinish }) {
  const st = {
    queue: [...cards],
    missedOnce: new Set(),
    finished: [],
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
    return isPractice ? "That’s what practice is for." : "It’s back tomorrow.";
  };

  function banner(shown) {
    const verb = st.answeredBy === "say" ? "said" : "typed";
    const map = {
      correct: ["good", ICON.check, `Correct — “${esc(shown.attempt)}”.`],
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
      return `<div class="rr-row"><button class="btn glass" type="button" data-rr="no">${ICON.undo}<span>Not yet</span></button>
        <button class="btn primary" type="button" data-rr="yes">${ICON.check}<span>Got it</span></button></div>`;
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

  function render() {
    const c = card();
    if (!c) return;
    const tint = highlight(st.step);
    const total = st.start + st.missedOnce.size;
    const shown = st.shown;
    host.innerHTML = `<div class="rr">
      <div class="rr-head"><span class="rr-title">${esc(title || (isPractice ? "PRACTICE" : "REVIEW"))}</span><span class="rr-count">${Math.min(st.step + 1, total)} of ${total}</span></div>
      <div class="rr-card ${shown ? "flipped" : ""}" style="--tint:${tint}">
        <div class="rr-inner">
          <div class="rr-face front" ${shown ? 'aria-hidden="true"' : ""}><p class="rr-q">${questionHtml(c)}</p></div>
          <div class="rr-face back" ${shown ? "" : 'aria-hidden="true"'}>
            <p class="rr-a ${hasGap(c.question) ? "" : "long"}">${esc(c.answer)}</p>
            ${hasGap(c.question) ? `<p class="rr-filled">${filled(c)}</p>` : ""}
          </div>
        </div>
      </div>
      <div class="rr-below">
        ${shown ? `${banner(shown)}${c.language ? hearButton(c.answer, c.language) : ""}${actions(shown)}`
          : canCheck() ? pad()
          : `<p class="rr-hint">Answer in your head, then flip the card.</p><button class="btn primary" type="button" data-rr="flip">${ICON.cycle}<span>Show answer</span></button>`}
      </div></div>`;
    const input = host.querySelector("#rr-input");
    if (input) {
      const submit = host.querySelector("[data-rr-form] button");
      input.addEventListener("input", () => (submit.disabled = !input.value.trim()));
      if (matchMedia("(pointer: fine)").matches || st.step > 0) setTimeout(() => input.focus({ preventScroll: true }), 250);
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
      st.timer = setTimeout(() => { if (st.shown === result) next(true); }, 1400);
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
    st.shown = null;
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
export function openReview({ subject = null, autoStart = true, practice = false } = {}) {
  let stage = "overview";
  let round = null;
  let started = false;

  const all = () => D.cards.all().filter((c) => !subject || (c.subject || "").toLowerCase() === subject.toLowerCase());
  const due = () => all().filter((c) => c.due <= D.today()).sort((a, b) => a.due.localeCompare(b.due));

  function start(practice) {
    const list = practice ? all().slice().sort((a, b) => a.due.localeCompare(b.due)).slice(0, 10) : due().slice(0, 20);
    if (!list.length) return;
    stage = "round";
    round = { practice, cards: list };
    page.rerender();
  }

  function overview(body) {
    const cards = all();
    const dueNow = due();
    const next = upcoming(cards)[0];
    const title = !cards.length ? "No cards yet" : !dueNow.length ? "You’re caught up" : dueNow.length === 1 ? "1 card is back" : `${dueNow.length} cards are back`;
    const subtitle = !cards.length ? "The First Two Minutes makes three from a page of notes. You can also write one yourself."
      : dueNow.length || !next ? "About a minute. Type or say the missing word — your browser checks it."
      : `Next review ${reviewDay(next.day)} · ${plural(next.count, "card")}.`;
    const firstIn = dueNow.length ? 0 : next ? Math.max(1, D.daysBetween(D.today(), next.day)) : 1;
    const soonest = cards.slice().sort((a, b) => a.due.localeCompare(b.due))[0];
    const gap = Math.max(1, soonest?.interval || 1);
    const coming = upcoming(cards).slice(0, 4);
    body.innerHTML = `<div class="ap-wrap">
      <div class="ap-head"><p class="caps-mist">${ICON.cycle}<span>Spaced review${subject ? ` · ${esc(subject)}` : ""}</span></p>
        <h2 class="big-title" tabindex="-1">${esc(title)}</h2><p class="muted lead">${esc(subtitle)}</p></div>
      ${!cards.length ? `<div class="rv-empty">${ICON.plus}</div>` : `
        ${dueNow.length ? `<button class="btn primary wide" type="button" data-rv="start">${ICON.play}<span>${dueNow.length === 1 ? "Review 1 card" : `Review ${dueNow.length} cards`}</span></button>` : ""}
        ${memoryCurveCard(firstIn, gap)}
        <article class="acard rv-coming"><p class="caps-mist"><span>Coming back</span></p>
          ${dueNow.length ? `<div class="rv-row">${ICON.calendar}<span>Now</span><em>${plural(dueNow.length, "card")}</em></div>` : ""}
          ${coming.map((e) => `<div class="rv-row">${ICON.calendar}<span>${esc(capFirst(reviewDay(e.day)))}</span><em>${plural(e.count, "card")}</em></div>`).join("")}
          ${!dueNow.length && !coming.length ? '<p class="muted small">Nothing planned yet.</p>' : ""}
        </article>
        <div class="rv-practice"><button class="btn glass wide" type="button" data-rv="practice">${ICON.run}<span>Practise them now</span></button>
          <p class="muted small center">Practice doesn’t move your schedule.</p></div>`}
      <button class="btn link" type="button" data-rv="write">${ICON.plus}<span>Write a card yourself</span></button>
    </div>`;
  }

  function summary(body, finished, practice) {
    const remembered = finished.filter((f) => f.outcome !== "missed").length;
    const firstTry = finished.filter((f) => f.outcome === "firstTry").length;
    const allOk = remembered === finished.length;
    const cards = all();
    const next = upcoming(cards)[0];
    const title = practice ? "Practice done" : allOk ? (finished.length === 1 ? "Remembered" : `All ${finished.length} remembered`) : `${remembered} of ${finished.length} remembered`;
    const subtitle = practice ? `${firstTry} of ${finished.length} on the first try. Your schedule stays the same.`
      : next ? `Next review ${reviewDay(next.day)} · ${plural(next.count, "card")}. Each one you knew waits longer now.`
      : "That’s everything for now.";
    const saved = new Map(D.cards.all().map((c) => [c.id, c]));
    const rows = finished.map(({ card, outcome }) => {
      const due = saved.get(card.id)?.due || card.due;
      const parts = [outcome === "afterMiss" ? "second try" : null, practice ? null : `back ${reviewDay(due)}`].filter(Boolean);
      const sym = outcome === "firstTry" ? "ok" : outcome === "afterMiss" ? "after" : "missed";
      return `<li class="rs-row ${sym}"><i aria-hidden="true">${outcome === "missed" ? "↺" : "✓"}</i><div>
        <p>${hasGap(card.question) ? filled(card) : esc(card.question)}</p>${parts.length ? `<small>${esc(capFirst(parts.join(" · ")))}</small>` : ""}</div></li>`;
    }).join("");
    const soonest = cards.slice().sort((a, b) => a.due.localeCompare(b.due))[0];
    body.innerHTML = `<div class="ap-wrap center-top">
      <div class="rs-icon ${allOk ? "ok" : ""}">${allOk ? ICON.seal : ICON.cycle}</div>
      <h2 class="big-title center" tabindex="-1">${esc(title)}</h2><p class="muted lead center">${esc(subtitle)}</p>
      <ul class="acard rs-list">${rows}</ul>
      ${!practice && soonest ? memoryCurveCard(Math.max(0, D.daysBetween(D.today(), soonest.due)), Math.max(1, soonest.interval || 1)) : ""}
      <button class="btn primary wide" type="button" data-rv="done">${ICON.check}<span>Done</span></button>
      <button class="btn link" type="button" data-rv="overview">See all cards</button>
    </div>`;
    if (allOk) haptic(25);
  }

  const page = openPage({
    title: "Review", className: "rounded",
    back: "Home",
    render(body) {
      if (stage === "overview") overview(body);
      else if (stage === "round") {
        body.innerHTML = '<div class="ap-wrap"><div class="rr-host"></div></div>';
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
    const b = e.target.closest("[data-rv]");
    if (!b) return;
    switch (b.dataset.rv) {
      case "start": start(false); break;
      case "practice": start(true); break;
      case "done": page.close(); break;
      case "overview": stage = "overview"; page.rerender(); break;
      case "write": openCardComposer(subject, () => page.rerender()); break;
    }
  });
  // cards waiting: go straight in, starting is the hard part
  if (practice && all().length) start(true);
  else if (autoStart && !started && due().length) { started = true; start(false); }
  return page;
}

// "Write a card yourself": a question with a gap (or not) and its answer
export function openCardComposer(subject, onSaved) {
  const subjects = D.allSubjects();
  const page = openPage({
    title: "New card",
    back: "Cancel",
    render(body) {
      body.innerHTML = `<form class="ap-wrap composer" data-composer>
        <p class="muted">Write the question with _____ where the answer goes, and Session checks your answer like the others. Without a gap, you flip the card and say if you had it.</p>
        <label class="field"><span>Question</span><textarea id="cc-q" rows="3" required placeholder="The Bastille was stormed in _____."></textarea></label>
        <label class="field"><span>Answer</span><input id="cc-a" required autocomplete="off" placeholder="1789"></label>
        <label class="field"><span>Subject</span><select id="cc-s">${subjects.map((s) => `<option ${s.name === subject ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select></label>
        <button class="btn primary wide" type="submit">${ICON.check}<span>Save card</span></button></form>`;
    },
  });
  page.body.addEventListener("submit", (e) => {
    e.preventDefault();
    const question = $("#cc-q", page.body).value.trim();
    const answer = $("#cc-a", page.body).value.trim();
    if (!question || !answer) return;
    D.cards.add({ id: D.uid(), question, answer, context: question.replace(BLANK, answer), topic: "My cards", subject: $("#cc-s", page.body).value, due: D.today(), interval: 0 });
    page.close();
    onSaved?.();
  });
}
