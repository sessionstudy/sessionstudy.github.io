// "Talk it through", like the app's StudyBuddyView: a short spoken
// conversation about the ideas just learned. The buddy asks about each idea,
// listens to the answer in the student's own words, nudges once instead of
// telling, then says what was understood. This is the app's offline engine
// (OfflineBuddy), so it runs in the browser and nothing leaves it.
import * as E from "./engine.js";
import { a11yButton } from "./a11y.js";
import { esc, calm, haptic, openPage, STARS, sayQueued, stopVoice, listener, canListen, listenProblemText, breakLines } from "./ui.js";

// ---------- the offline engine ----------
const SEPARATORS = [" – ", " — ", " - ", " = ", " → ", " -> ", ": ", "\t"];
const isShort = (t) => { const w = t.split(/\s+/).filter(Boolean); return w.length >= 1 && w.length <= 4 && t.length <= 32 && !t.includes("="); };
function pairIn(line) {
  for (const sep of SEPARATORS) {
    const at = line.indexOf(sep);
    if (at < 0) continue;
    const term = line.slice(0, at).trim();
    const meaning = line.slice(at + sep.length).trim().replace(/^[.,;\s]+|[.,;\s]+$/g, "");
    if (isShort(term) && isShort(meaning)) return { term, meaning };
  }
  return null;
}
const core = (text) => E.withoutArticle(E.normalized(text));

function sampleQuestion(idea) {
  const t = idea.sentence.toLowerCase();
  if (t.includes("inertia")) return {
    question: "A ball on the floor stays still until you kick it. Why doesn't it start rolling on its own?",
    hint: "What would have to happen to the ball first?",
    keyTerms: [["inertia", "keeps", "stays", "still", "rest"], ["force", "push", "pushes", "kick", "kicks", "nothing", "unless"]],
  };
  if (t.includes("mass times acceleration") || t.includes("force equals")) return {
    question: "Why does a heavier object need a bigger push to speed up just as much?",
    hint: "Think of the second law: force, mass and … what?",
    keyTerms: [["mass", "heavier", "heavy", "weight", "weighs"], ["force", "push", "pushes", "harder"], ["acceleration", "accelerate", "speed up", "speeds up", "faster"]],
  };
  if (t.includes("opposite reaction") || t.includes("every action")) return {
    question: "A rocket pushes gas down. Why does that make the rocket go up?",
    hint: "If you push on something, what does it do back to you?",
    keyTerms: [["reaction", "pushes back", "push back", "opposite", "pushes up", "pushes it up"], ["equal", "same", "as hard", "just as"]],
  };
  return null;
}

function vocabularyQuestion(idea, language) {
  if (!language) return null;
  const pair = pairIn(idea.sentence);
  if (!pair) return null;
  return {
    question: `Make a short sentence with “${pair.term}” (${pair.meaning}). Say it or type it.`,
    hint: `Any short sentence with “${pair.term}” counts — even a very simple one.`,
    keyTerms: [[core(pair.term)]],
    answerLanguage: language,
  };
}

const STOP = new Set(["about", "after", "again", "always", "because", "before", "being", "could", "every", "first", "their", "there", "these", "thing", "things", "those", "through", "until", "where", "which", "while", "would", "second", "third"]);
function keyWords(sentence) {
  const seen = new Set();
  return E.normalized(sentence).split(" ").filter((w) => w.length >= 5 && !STOP.has(w) && !seen.has(w) && seen.add(w)).sort((a, b) => b.length - a.length);
}

function generalQuestion(idea, pageLines) {
  const terms = keyWords(idea.sentence).slice(0, 3).map((w) => [w]);
  const last = idea.lineIndices?.length ? Math.max(...idea.lineIndices) + 1 : null;
  const example = last !== null && last < pageLines.length ? pageLines[last] : null;
  return {
    question: `Explain this to me like I'm a friend who missed class: “${idea.sentence}”`,
    hint: example ? `Your notes say: “${example}”. How does that fit?` : `Try starting with the word “${terms[0]?.[0] || "because"}”.`,
    keyTerms: terms,
  };
}

export function questionsFor(ideas, pageLines, language) {
  return ideas.map((idea) => ({
    id: idea.id,
    idea: idea.sentence,
    answerLanguage: null,
    ...(sampleQuestion(idea) || vocabularyQuestion(idea, language) || generalQuestion(idea, pageLines)),
  }));
}

const covered = (answer, groups) => groups.map((g) => g.some((term) => E.isCorrect(answer, term)));

function verdictFor(answer, groups) {
  if (!groups.length) return "notYet";
  const hits = covered(answer, groups).filter(Boolean).length;
  if (!hits) return "notYet";
  // one right word is a start, but not an explanation yet
  if (E.normalized(answer).split(" ").length < 3) return "partly";
  return hits / Math.min(groups.length, 3) >= 0.66 ? "gotIt" : "partly";
}

export function replyTo(answer, q, attempt) {
  const verdict = verdictFor(answer, q.keyTerms);
  const hits = covered(answer, q.keyTerms);
  const found = q.keyTerms.find((_, i) => hits[i])?.[0];
  if (verdict === "gotIt") return { verdict, text: `Yes — ${found ? `you used “${found}” just right.` : "that's the idea."}`, again: false };
  if (verdict === "partly" && attempt === 1) return { verdict, text: `${found ? `You're on the right track with “${found}”.` : "You're on the right track."} ${q.hint}`, again: true };
  if (verdict === "notYet" && attempt === 1) return { verdict, text: `Not quite yet. ${q.hint}`, again: true };
  // second try: say the idea plainly, no more questions
  return { verdict, text: `Here's the idea: ${q.idea} We'll come back to it tomorrow.`, again: false };
}

// a word list's language, from its articles and letters ("el perro" → es)
export function guessTermLanguage(terms) {
  const text = ` ${terms.join(" ").toLowerCase()} `;
  const score = {
    es: (text.match(/\s(el|los|las|una?)\s|ñ|¿|¡/g) || []).length + (text.match(/\sla\s/g) || []).length * 0.5,
    de: (text.match(/\s(der|die|das|ein|eine)\s|ß|ä|ö|ü/g) || []).length,
    fr: (text.match(/\s(le|les|une|des)\s|\sl[’']|ç|œ|è|ê/g) || []).length + (text.match(/\sla\s/g) || []).length * 0.5,
    en: (text.match(/\s(the|to)\s/g) || []).length,
  };
  const [best, n] = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
  return n > 0 ? best : "es";
}

// ======================================================================
// The conversation
// ======================================================================
// openBuddy({ ideas: [{id, sentence, lineIndices}], pageLines, language, onFinish(idsToReview) })
export function openBuddy({ ideas, pageLines = [], language = null, onFinish }) {
  const s = {
    phase: "preparing",          // preparing | waiting | thinking | finished
    turns: [],
    questions: [],
    index: 0,
    results: new Map(),          // idea id → gotIt | partly | notYet
    attempt: 1,
    firstAnswer: "",
    speaking: 0,
    listening: false,
    base: "",                    // what was in the field when the microphone started
    heard: "",
    problem: "",
  };
  const current = () => s.questions[s.index] || null;
  const understood = () => s.questions.filter((q) => s.results.get(q.id) === "gotIt");
  const toReview = () => s.questions.filter((q) => s.results.has(q.id) && s.results.get(q.id) !== "gotIt");
  const listenLang = () => current()?.answerLanguage || language || "en";

  const summary = () => {
    if (!s.questions.length) return "There was nothing to talk through this time.";
    if (!toReview().length) return `You explained all ${s.questions.length} ideas in your own words. That’s real understanding.`;
    if (!understood().length) return "That was a start, and starting was the hard part. These ideas come back tomorrow.";
    return `You explained ${understood().length} of ${s.questions.length} in your own words. The rest come back tomorrow.`;
  };

  function say(text) {
    s.turns.push({ who: "buddy", text });
    s.speaking += 1;
    sayQueued(text, "en", {
      onEnd: () => { s.speaking = Math.max(0, s.speaking - 1); orb(); },
    });
    orb();
  }

  function ask(q) { say(q.question); s.phase = "waiting"; }

  function next() {
    s.index += 1;
    s.attempt = 1;
    s.firstAnswer = "";
    if (current()) ask(current());
    else finish();
  }

  function finish() {
    s.phase = "finished";
    say(summary());
    haptic(25);
  }

  function answer(text) {
    const clean = text.trim();
    const q = current();
    if (!clean || s.phase !== "waiting" || !q) return;
    stopVoice();
    s.speaking = 0;
    s.turns.push({ who: "student", text: clean });
    s.phase = "thinking";
    draw();
    // after a nudge both answers count together, like in a real conversation
    const checked = s.attempt === 2 && s.firstAnswer ? `${s.firstAnswer}. ${clean}` : clean;
    if (s.attempt === 1) s.firstAnswer = clean;
    setTimeout(() => {
      const reply = replyTo(checked, q, s.attempt);
      say(reply.text);
      if (reply.again) { s.attempt = 2; s.phase = "waiting"; }
      else { s.results.set(q.id, reply.verdict); next(); }
      draw();
    }, calm() ? 150 : 650);
  }

  function skip() {
    const q = current();
    if (s.phase !== "waiting" || !q) return;
    stopVoice();
    s.speaking = 0;
    s.results.set(q.id, "notYet");
    say("No problem — that one comes back tomorrow.");
    next();
    draw();
  }

  // ---------- drawing ----------
  let body = null;
  const dots = () => s.questions.map((q) => {
    const r = s.results.get(q.id);
    const cls = r === "gotIt" ? "ok" : r ? "miss" : q === current() ? "now" : "";
    return `<i class="${cls}"></i>`;
  }).join("");

  const bubble = (t) => `<div class="bd-turn ${t.who}"><p>${esc(t.text)}</p></div>`;

  // speech recognition that failed here once (an iPhone home-screen app,
  // for example) isn't tried again: the keyboard's own microphone is used
  const NO_SPEECH = "session.speechUnavailable";
  const speechWorks = () => canListen() && !(sessionStorage.getItem(NO_SPEECH) === "1");
  const MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" class="f"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
  const TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.6 12.4 3 3 5.8-6.2"/></svg>';
  const AGAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M10 7.4 7.4 10l2.6 2.6M7.8 10h5.4a3.2 3.2 0 0 1 0 6.4h-1.8"/></svg>';
  const STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="7" y="7" width="10" height="10" rx="2.5"/></svg>';

  function statusText() {
    if (s.listening) return s.heard ? "" : "Listening… say it in your own words, then send.";
    if (s.problem === "keyboard") return "Tap the microphone on your keyboard and say it, then send.";
    if (s.problem === "unheard") return "I didn’t hear anything. Tap the microphone and try again.";
    if (s.problem) return listenProblemText(s.problem);
    return "";
  }

  // like a chat app: write the answer, or tap the microphone in the field and
  // say it; what's heard lands in the field, to check and send
  function bottom() {
    if (s.phase === "finished") return `<button class="btn primary wide" type="button" data-bd="close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4 4 9-9.5"/></svg><span>Done</span></button>`;
    const can = s.phase === "waiting";
    const note = statusText();
    return `<form class="bd-type" data-bd-form>
        <div class="bd-field"><textarea id="bd-input" rows="1" placeholder="${s.listening ? "Listening…" : "Your answer, in your own words"}" aria-label="Your answer" enterkeyhint="send"></textarea>
          <button class="bd-mic ${s.listening ? "live" : ""}" type="button" data-bd="mic" aria-label="${s.listening ? "Stop listening" : "Say your answer"}" ${can ? "" : "disabled"}>${s.listening ? STOP : MIC}</button></div>
        <button class="bd-send" type="submit" aria-label="Send answer" ${can ? "" : "disabled"}><svg viewBox="0 0 24 24"><circle class="f" cx="12" cy="12" r="11"/><path class="cut" d="M12 17V7.5M7.5 11.5 12 7l4.5 4.5"/></svg></button></form>
      ${note ? `<p class="bd-status">${esc(note)}</p>` : ""}
      <div class="bd-row"><span></span><button class="btn link" type="button" data-bd="skip" ${can ? "" : "disabled"}>Skip this one</button></div>`;
  }

  function draw() {
    if (!body) return;
    const keepTyped = body.querySelector("#bd-input")?.value || "";
    const thinking = s.phase === "thinking" || s.phase === "preparing";
    body.innerHTML = `<div class="bd">
      <header class="bd-head"><div><p class="caps-mist">Talk it through</p><h2>Your study buddy</h2>
        <p class="bd-engine"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="3"/><rect x="8.5" y="8.5" width="7" height="7" rx="1"/><path d="M8.2 1.8v2.7M12 1.8v2.7M15.8 1.8v2.7M8.2 19.5v2.7M12 19.5v2.7M15.8 19.5v2.7M1.8 8.2h2.7M1.8 12h2.7M1.8 15.8h2.7M19.5 8.2h2.7M19.5 12h2.7M19.5 15.8h2.7"/></svg>Runs in your browser · nothing leaves it</p></div>
        <span class="cover-btns">${a11yButton("glass")}<button class="pill-btn" type="button" data-bd="close">${s.phase === "finished" ? "Done" : "Close"}</button></span></header>
      <div class="bd-orb ${s.listening ? "listening" : ""} ${s.speaking ? "talking" : ""}" aria-hidden="true"><i></i></div>
      <div class="bd-dots" role="img" aria-label="Question ${Math.min(s.index + 1, s.questions.length)} of ${s.questions.length}">${dots()}</div>
      <div class="bd-chat" aria-live="polite">
        ${s.turns.map(bubble).join("")}
        ${thinking ? `<div class="bd-think"><span>${s.phase === "preparing" ? "Reading your page…" : "Thinking about your answer…"}</span></div>` : ""}
        ${s.phase === "finished" && s.results.size ? `<div class="acard bd-sum">
          ${understood().length ? `<p class="caps-green">You explained</p>${understood().map((q) => `<p class="bd-li ok">${TICK}<span>${esc(q.idea)}</span></p>`).join("")}` : ""}
          ${toReview().length ? `<p class="caps-orange">Worth another look · back tomorrow</p>${toReview().map((q) => `<p class="bd-li miss">${AGAIN}<span>${esc(q.idea)}</span></p>`).join("")}` : ""}</div>` : ""}
      </div>
      <div class="bd-bottom">${bottom()}</div></div>`;
    const chat = body.querySelector(".bd-chat");
    breakLines(chat.querySelectorAll(".bd-turn p"), { hug: true });
    chat.scrollTop = chat.scrollHeight;
    const input = body.querySelector("#bd-input");
    if (input) {
      input.value = keepTyped;
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); body.querySelector("[data-bd-form]").requestSubmit(); } });
      input.addEventListener("input", () => { if (s.problem === "unheard") s.problem = ""; });
    }
  }

  function orb() {
    const o = body?.querySelector(".bd-orb");
    if (o) { o.classList.toggle("talking", s.speaking > 0); o.classList.toggle("listening", s.listening); }
  }

  function toggleListening() {
    const input = body.querySelector("#bd-input");
    if (s.listening) { listener.stop(); return; }
    stopVoice();
    s.speaking = 0;
    s.heard = "";
    // no speech recognition here: the keyboard opens, with its own microphone
    if (!speechWorks()) {
      s.problem = "keyboard";
      input?.focus();
      const note = body.querySelector(".bd-status");
      if (note) note.textContent = statusText(); else draw();
      body.querySelector("#bd-input")?.focus();
      return;
    }
    s.problem = "";
    s.base = (input?.value || "").trim();
    const show = (text) => { const field = body.querySelector("#bd-input"); if (field) field.value = [s.base, text].filter(Boolean).join(" "); };
    listener.start(listenLang(), {
      onState: (on) => { s.listening = on; draw(); },
      onUpdate: (t) => { s.heard = t; show(t); const st = body.querySelector(".bd-status"); if (st && t) st.textContent = ""; },
      onProblem: (kind) => {
        s.listening = false;
        if (kind === "unheard") { s.problem = "unheard"; draw(); return; }
        // it won't work in this browser: from now on the keyboard's microphone
        sessionStorage.setItem(NO_SPEECH, "1");
        s.problem = "keyboard";
        draw();
      },
      onResult: (guesses) => { if (guesses[0]) { s.heard = guesses[0]; show(guesses[0]); } else { s.problem = "unheard"; draw(); } },
    });
  }

  const page = openPage({
    title: "Talk it through",
    cover: true,
    className: "buddy-cover rounded",
    render(b) { body = b; draw(); },
  });
  // the deep calm of focus behind the conversation, with a few stars
  page.page.querySelector(".light-field")?.remove();
  page.page.insertAdjacentHTML("afterbegin", `<div class="night-field" aria-hidden="true">${STARS}</div>`);
  page.onClose = () => onFinish?.(toReview().map((q) => q.id));
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-bd]");
    if (!b) return;
    switch (b.dataset.bd) {
      case "close": page.close(); break;
      case "mic": toggleListening(); break;
      case "skip": skip(); break;
    }
  });
  page.body.addEventListener("submit", (e) => {
    if (!e.target.matches("[data-bd-form]")) return;
    e.preventDefault();
    // sending while still listening: what's in the field goes
    if (s.listening) { listener.cancel(); s.listening = false; }
    const input = body.querySelector("#bd-input");
    const text = input.value;
    input.value = "";
    s.problem = "";
    answer(text);
  });

  // start: the questions, then the first one
  draw();
  setTimeout(() => {
    s.questions = questionsFor(ideas, pageLines, language);
    if (!s.questions.length) { finish(); draw(); return; }
    say(`Let’s talk it through. ${s.questions.length} quick questions — answer in your own words.`);
    ask(s.questions[0]);
    draw();
  }, calm() ? 100 : 500);
  return page;
}
