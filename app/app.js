// Session on the web: The First Two Minutes, step by step.
//   hook → read → step → focus → recall → proof
// Same flow and wording as the app. Nothing leaves the browser.

import * as E from "./engine.js";
import * as D from "./data.js";
import { openBuddy, guessTermLanguage } from "./buddy.js";
import { openReview } from "./review.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 120) : ms));
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const FOCUS_SECONDS = 120;
const STAGES = ["read", "step", "focus", "recall", "proof"];

const store = D.store;
const dayString = D.dayString;
const today = D.today;

// ---------- switching between this experience and the tabs ----------
let exitHandler = () => {};
export function setExitHandler(fn) { exitHandler = fn; }
function exitToTabs(tab = "home") {
  state.run++;
  clearFocusTimers();
  state.focusStart = null;
  $("#message").hidden = true;
  speech.stop();
  D.settings.setOnboarded();
  exitHandler(tab);
}
export function enterExperience() {
  document.body.dataset.mode = "experience";
  $("#experience").hidden = false;
  $("#tabs").hidden = true;
  const onboarded = D.settings.onboarded();
  $("#restart").setAttribute("aria-label", onboarded ? "Close" : "Start again");
  $("#restart").innerHTML = onboarded
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>';
}

// ---------- state ----------
const state = {
  scene: "hook",
  lines: E.SAMPLE.transcript,
  language: "en",
  result: null,
  run: 0,               // bumps to cancel an animation that's still going
  focusStart: null,
  focusSeconds: 0,
  parked: 0,
  mode: "learn",        // "learn" or "review"
  queue: [],
  remembered: new Set(),
  requeued: new Set(),
  shown: 0,
  total: 0,
  reviewCards: [],
  saved: false,
};

// ---------- scenes ----------
const sceneNames = {
  hook: "The First Two Minutes", read: "Reading your notes", step: "Your first step",
  focus: "Two-minute focus", recall: "Recall", proof: "You started", reviewed: "Review done",
};

// the app's moods: restless before starting, cool while reading, deep calm in focus, a warm dawn at the end
const MOODS = { hook: "restless", read: "reading", step: "clarity", focus: "calm", recall: "recall", proof: "dawn", reviewed: "dawn" };

// a few quiet stars, placed like the app's StarField
(function stars() {
  const mood = document.querySelector(".mood");
  if (!mood || mood.querySelector(".stars")) return;
  const dots = Array.from({ length: 34 }, (_, i) => {
    const x = ((i * 0.618034) % 1) * 100;
    const y = ((i * 37) % 100);
    const r = (1 + (i % 3) * 0.6) / 2;
    return `<circle cx="${x.toFixed(2)}%" cy="${y}%" r="${r}" fill="#fff" fill-opacity="${(0.18 + (i % 5) * 0.08).toFixed(2)}"/>`;
  }).join("");
  mood.insertAdjacentHTML("beforeend", `<svg class="stars" aria-hidden="true">${dots}</svg>`);
})();

function show(scene) {
  speech.stop();
  state.scene = scene;
  document.body.dataset.mood = MOODS[scene] || "reading";
  for (const s of $$(".scene")) s.hidden = s.dataset.scene !== scene;
  document.body.classList.toggle("focusing", scene === "focus");
  // the app's top bar: the step dots, and Skip or Close
  $("#restart").hidden = true;
  $("#brand").hidden = true;
  $("#cards-btn").hidden = true;
  $("#skip-close").textContent = D.settings.onboarded() ? "Close" : "Skip";
  $("#skip-close").hidden = scene === "proof" || scene === "reviewed";
  if (scene === "hook") openedAt = Date.now();
  const stage = scene === "hook" ? -1 : STAGES.indexOf(scene);
  $("#dots").hidden = (stage < 0 && scene !== "hook") || state.mode === "review";
  $$("#dots li").forEach((li, i) => { li.className = i < stage + 1 ? "done" : i === stage + 1 ? "now" : ""; });
  $("#announcer").textContent = sceneNames[scene] || "";
  window.scrollTo(0, 0);
  const heading = $(`.scene[data-scene="${scene}"] .title`);
  if (heading) requestAnimationFrame(() => heading.focus({ preventScroll: true }));
}

// ---------- the paper page ----------
function renderPaper(el, lines) {
  $$(".line", el).forEach((l) => l.remove());
  const hasTitle = E.topic(lines) !== "your notes";
  lines.forEach((text, i) => {
    if (!text.trim()) return;
    const p = document.createElement("p");
    p.className = "line" + (i === 0 && hasTitle ? " line-title" : "");
    p.dataset.line = i;
    p.innerHTML = i === 0 && hasTitle ? esc(text).replace(/(\([^)]*\))/, '<span class="reminder">$1</span>') : esc(text);
    el.append(p);
  });
}

function highlightIdea(paper, idea, number) {
  idea.lineIndices.forEach((lineIndex, k) => {
    const line = $(`.line[data-line="${lineIndex}"]`, paper);
    if (!line) return;
    line.classList.add("hl");
    if (k === 0) {
      const badge = document.createElement("b");
      badge.className = "badge";
      badge.textContent = number;
      line.prepend(badge);
    }
  });
}

// ---------- read aloud (the browser's own voices) ----------
export const speech = {
  ok: "speechSynthesis" in window,
  token: 0,
  voice(lang) {
    const voices = speechSynthesis.getVoices();
    const prefix = lang === "hu" ? "hu" : "en";
    return voices.find((v) => v.lang.toLowerCase().startsWith(prefix) && v.localService && /samantha|daniel|karen|moira/i.test(v.name))
      || voices.find((v) => v.lang.toLowerCase().startsWith(prefix) && v.localService)
      || voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) || null;
  },
  // reads items one by one; onItem(i) and onWord(i, charIndex) drive the highlight
  read(items, { onItem, onWord, onEnd } = {}) {
    if (!this.ok) return;
    this.stop();
    const token = ++this.token;
    const lang = state.language;
    items.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang === "hu" ? "hu-HU" : "en-US";
      const v = this.voice(lang);
      if (v) u.voice = v;
      u.rate = 0.95;
      u.onstart = () => token === this.token && onItem?.(i);
      u.onboundary = (e) => token === this.token && e.name !== "sentence" && onWord?.(i, e.charIndex);
      if (i === items.length - 1) u.onend = () => token === this.token && onEnd?.();
      speechSynthesis.speak(u);
    });
  },
  stop() {
    if (!this.ok) return;
    this.token++;
    speechSynthesis.cancel();
    $$(".speaking").forEach((el) => el.classList.remove("speaking"));
    $$(".word.now").forEach((el) => el.classList.remove("now"));
    $$("[data-speech]").forEach((b) => b.classList.remove("is-on"));
  },
};
if (!speech.ok) $$("[data-speech]").forEach((b) => (b.hidden = true));
if (speech.ok) speechSynthesis.getVoices(); // Safari loads voices lazily

export function wordSpans(text) {
  let html = "";
  for (const m of text.matchAll(/\S+|\s+/g)) {
    html += /\s/.test(m[0]) ? m[0] : `<span class="word" data-at="${m.index}">${esc(m[0])}</span>`;
  }
  return html;
}

export function toggleRead(button, items, onItem, onWord) {
  if (button.classList.contains("is-on")) { speech.stop(); return; }
  button.classList.add("is-on");
  button.querySelector("span").dataset.label ??= button.querySelector("span").textContent;
  button.querySelector("span").textContent = "Stop reading";
  speech.read(items, {
    onItem, onWord,
    onEnd: () => speech.stop(),
  });
  const restore = () => { if (!button.classList.contains("is-on")) button.querySelector("span").textContent = button.querySelector("span").dataset.label; };
  const watch = setInterval(() => { if (!button.classList.contains("is-on")) { restore(); clearInterval(watch); } }, 200);
}

// ---------- 0 · hook ----------
// first time: the sample page tells the story; after that, your own notes come first
const isReturning = () => store.get("session.log", []).length > 0;

function renderHook() {
  renderPaper($("#hook-paper"), E.SAMPLE.transcript);
  const due = dueCards();
  const chip = $("#review-chip");
  chip.hidden = due.length === 0;
  chip.textContent = `↻ ${due.length} card${due.length === 1 ? "" : "s"} to review today`;
  // like the app: no extra chips on the first screen, just the page and two choices
  chip.hidden = true;
  $("#cards-btn").hidden = true;
}

export function useSample() {
  startExperience(E.SAMPLE.transcript);
}

$("#start").addEventListener("click", () => useSample());
$("#start-alt").addEventListener("click", () => openNotes());

// the red clock on the page: how long it has been open, like the app's
let openedAt = Date.now();
setInterval(() => {
  if (state.scene !== "hook" || document.hidden) return;
  const s = Math.floor((Date.now() - openedAt) / 1000);
  const t = $("#open-timer b");
  if (t) t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}, 1000);
// Skip on the first visit, Close after that; not on the last step
$("#skip-close").addEventListener("click", () => exitToTabs("home"));

async function countMinutes() {
  const el = $("#minutes");
  if (calm) return;
  for (let n = 38; n <= 47; n++) { el.textContent = n; await wait(90); }
}

// ---------- 1 · read ----------
async function startReading() {
  const run = ++state.run;
  state.mode = "learn";
  show("read");
  const paper = $("#read-paper");
  renderPaper(paper, state.lines);
  paper.className = "paper scanning";
  $("#to-step").disabled = true;
  setRead("Reading your page", "Read right here in your browser. Nothing is uploaded.");

  // the thinking is instant; the pace is for people to follow along
  const result = E.distill(state.lines);
  const importance = E.lineImportance(state.lines);
  const lineEls = $$(".line", paper);
  lineEls.forEach((el, i) => setTimeout(() => run === state.run && el.classList.add("seen"), calm ? 0 : 150 + (i * 2300) / lineEls.length));

  await wait(2800);
  if (run !== state.run) return;
  paper.className = "paper thinking";
  lineEls.forEach((el) => el.style.setProperty("--imp", (importance[el.dataset.line] ?? 0).toFixed(2)));
  setRead("Finding what matters", "Every sentence is scored by how much it connects to the rest, and how much it actually says.");

  await wait(2600);
  if (run !== state.run) return;
  state.result = result;
  paper.className = "paper settled";
  const lineCount = state.lines.filter((l) => l.trim()).length;
  if (result.vocabulary) {
    setRead(`${result.wordCount} words.\n${result.ideas.length} to start with.`, `Look-alike words are easy. These ${result.ideas.length} need practice, picked right in your browser.`);
  } else {
    setRead(`${lineCount} lines.\n${result.ideas.length} ideas that matter.`, "Picked by on-device language analysis, right in your browser. Everything else can wait.");
  }

  for (const [i, idea] of result.ideas.entries()) {
    await wait(i === 0 ? 250 : 650);
    if (run !== state.run) return;
    highlightIdea(paper, idea, i + 1);
  }
  await wait(500);
  if (run !== state.run) return;
  $("#to-step").disabled = false;
}

function setRead(title, subtitle) {
  $("#read-title").textContent = title;
  $("#read-sub").textContent = subtitle;
}

// Feel the page: touch the page to hear the line under your finger; key ideas pulse
let feltLine = null;
function feelAt(x, y) {
  if (document.body.dataset.feel !== "on") return;
  const line = document.elementFromPoint(x, y)?.closest(".paper .line");
  if (!line || line === feltLine) return;
  feltLine = line;
  $$(".paper .line.felt").forEach((l) => l.classList.remove("felt"));
  line.classList.add("felt");
  speech.read([line.textContent.replace(/^\d/, "").trim()]);
}
for (const paper of $$(".paper")) {
  paper.addEventListener("pointerdown", (e) => feelAt(e.clientX, e.clientY));
  paper.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse" || e.buttons) feelAt(e.clientX, e.clientY); });
  paper.addEventListener("pointerup", () => (feltLine = null));
  paper.addEventListener("touchmove", (e) => { if (document.body.dataset.feel === "on") { e.preventDefault(); feelAt(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
}

$("#read-page").addEventListener("click", (e) => {
  const lines = $$("#read-paper .line");
  toggleRead(e.currentTarget, lines.map((l) => l.textContent.replace(/^\d/, "").trim()), (i) => {
    lines.forEach((l, k) => l.classList.toggle("speaking", k === i));
  });
});

// ---------- 2 · step ----------
function startStep() {
  const r = state.result;
  show("step");
  $("#f-lines").textContent = state.lines.filter((l) => l.trim()).length;
  $("#f-ideas").textContent = r.ideas.length;
  $("#step-title").textContent = r.firstStep;
  $("#step-ideas").innerHTML = r.ideas.map((i) => `<li>${esc(i.sentence)}</li>`).join("");
  $("#smaller").hidden = r.ideas.length < 2;
  state.smaller = false;
  // the first time, the intro ends here: Session opens, and the two minutes
  // wait for whenever they're wanted (the orb on Home)
  const first = !D.settings.onboarded();
  $("#explore").hidden = !first;
  $("#explore-note").hidden = !first;
  $("#to-focus").classList.toggle("primary", !first);
  $("#to-focus").classList.toggle("link", first);
  $("#to-focus-label").textContent = first ? "Or try the two minutes now" : "Start my two minutes";
  if (first) $("#smaller").hidden = true;
}

$("#explore").addEventListener("click", () => {
  D.store.set("session.tourPending", true);
  exitToTabs("home");
});

$("#smaller").addEventListener("click", () => {
  state.smaller = true;
  $("#step-title").textContent = state.result.smallerStep;
  $("#step-ideas").innerHTML = `<li>${esc(state.result.ideas[0].sentence)}</li>`;
  $("#smaller").hidden = true;
});

// ---------- 3 · focus ----------
const focus = { timers: [], interval: null };
function clearFocusTimers() {
  focus.timers.forEach(clearTimeout);
  focus.timers = [];
  clearInterval(focus.interval);
}

async function startFocus() {
  const run = ++state.run;
  clearFocusTimers();
  state.focusStart = null;
  state.parked = 0;
  show("focus");
  $("#breath").hidden = false;
  $("#running").hidden = true;
  $("#message").hidden = true;
  $("#parked-note").hidden = true;

  const orb = $(".breath-orb");
  const title = $("#focus-title");
  orb.classList.remove("in");
  title.textContent = "Breathe in…";
  await wait(60);
  orb.classList.add("in");
  await wait(4000);
  if (run !== state.run || state.focusStart) return;
  title.textContent = "…and let it go.";
  orb.classList.remove("in");
  await wait(4000);
  if (run !== state.run || state.focusStart) return;
  startRunning();
}

function startRunning() {
  if (state.focusStart) return;
  const run = state.run;
  state.focusStart = Date.now();
  $("#breath").hidden = true;
  $("#running").hidden = false;

  const ideas = state.smaller ? state.result.ideas.slice(0, 1) : state.result.ideas;
  $("#focus-step").textContent = state.smaller ? state.result.smallerStep : state.result.firstStep;
  $("#focus-ideas").innerHTML = ideas.map((i) => `<li><span>${wordSpans(i.sentence)}</span></li>`).join("");
  $("#done-focus").textContent = ideas.length === 1 ? "✓ Done, I’ve read it" : "✓ Done, I’ve read them";

  tick();
  focus.interval = setInterval(tick, 250);
  // a message arrives a few seconds in: the moment most study sessions end
  focus.timers.push(setTimeout(() => {
    if (run !== state.run) return;
    $("#message").hidden = false;
    focus.timers.push(setTimeout(() => run === state.run && park(), 5000));
  }, 6000));
}

function tick() {
  const elapsed = (Date.now() - state.focusStart) / 1000;
  const left = Math.max(0, FOCUS_SECONDS - elapsed);
  const shown = Math.ceil(left);
  $("#ring-time").textContent = `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, "0")}`;
  $("#ring-fill").style.strokeDashoffset = String(326.73 * (1 - left / FOCUS_SECONDS));
  if (left <= 0) finishFocus();
}

function park() {
  const msg = $("#message");
  if (msg.hidden || msg.classList.contains("parking")) return;
  msg.classList.add("parking");
  state.parked += 1;
  setTimeout(() => { msg.hidden = true; msg.classList.remove("parking"); $("#parked-note").hidden = false; }, calm ? 0 : 550);
}

function finishFocus() {
  if (!state.focusStart) return;
  state.focusSeconds = Math.min(FOCUS_SECONDS, Math.round((Date.now() - state.focusStart) / 1000));
  clearFocusTimers();
  state.focusStart = null;
  $("#message").hidden = true;
  startRecall(state.result.prompts.map((p) => ({ ...p })), "learn");
}

$("#skip-breath").addEventListener("click", startRunning);
$("#park").addEventListener("click", park);
$("#done-focus").addEventListener("click", finishFocus);
$("#read-ideas").addEventListener("click", (e) => {
  const items = $$("#focus-ideas li");
  toggleRead(e.currentTarget, items.map((li) => li.textContent.trim()),
    (i) => items.forEach((li, k) => li.classList.toggle("speaking", k === i)),
    (i, at) => {
      const words = $$(".word", items[i]);
      $$(".word.now").forEach((w) => w.classList.remove("now"));
      const word = words.filter((w) => Number(w.dataset.at) <= at).pop();
      word?.classList.add("now");
    });
});

// ---------- 4 · recall (and review) ----------
function startRecall(prompts, mode) {
  state.mode = mode;
  state.queue = prompts;
  state.remembered = new Set();
  state.requeued = new Set();
  state.shown = 0;
  state.results = new Map();
  show("recall");
  $("#recall-title").textContent = mode === "review" ? "Quick review." : "Now, without looking.";
  renderCard();
}

function renderCard(subtitle) {
  const prompt = state.queue[0];
  const checkable = E.canCheck(prompt);
  const total = state.mode === "review" ? state.reviewCards.length + state.requeued.size : state.result.prompts.length + state.requeued.size;
  $("#recall-count").textContent = `${state.shown + 1} of ${total}`;
  $("#recall-sub").textContent = subtitle
    ?? (checkable ? "Type the missing word. Your browser checks it, nothing leaves it." : "Answer in your head, then flip the card. Be honest; it’s just for you.");
  $("#card").classList.remove("flipped");
  $("#card-label").textContent = state.mode === "review" ? (prompt.topic || "Review") : `${state.result?.vocabulary ? "Word" : "Idea"} ${prompt.id + 1}`;
  $("#card-q").innerHTML = esc(prompt.question).replace("_____", '<span class="blank">_____</span>');
  $("#card-a").textContent = prompt.answer;
  $("#card-ctx").textContent = prompt.context !== prompt.answer ? prompt.context : "";
  $("#card-ctx").hidden = prompt.context === prompt.answer;
  const form = $("#answer-form");
  form.hidden = !checkable;
  $("#answer").value = "";
  setFeedback("", "");
  setActions(checkable
    ? [{ label: "Show me the answer", cls: "link", on: reveal }]
    : [{ label: "Show answer", cls: "primary", on: reveal }]);
  // a brand-new word is shown first: you can't recall what you've never seen
  if (prompt.isNew && state.mode === "review") {
    form.hidden = true;
    $("#card").classList.add("flipped");
    $("#card-label").textContent = "New word";
    $("#recall-sub").textContent = "A new word. Say it out loud twice: the word, then what it means.";
    setFeedback("", "");
    setActions([{ label: "Got it →", cls: "primary", on: () => answer(true) }]);
  }
  if (checkable && matchMedia("(pointer: fine)").matches) setTimeout(() => $("#answer").focus({ preventScroll: true }), 300);
}

function setFeedback(text, kind) {
  const f = $("#feedback");
  f.textContent = text;
  f.className = "feedback " + kind;
}

function setActions(buttons) {
  const box = $("#recall-actions");
  box.innerHTML = "";
  const row = buttons.length === 2 && buttons.every((b) => b.half);
  const holder = row ? Object.assign(document.createElement("div"), { className: "row" }) : box;
  for (const b of buttons) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = `btn ${b.cls}`;
    el.textContent = b.label;
    el.addEventListener("click", b.on);
    holder.append(el);
  }
  if (row) box.append(holder);
}

const comesBack = () => (state.requeued.has(state.queue[0].id) ? "It’s saved for tomorrow’s review." : "It comes back in a moment.");

$("#answer-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = $("#answer").value.trim();
  if (!typed) return;
  const prompt = state.queue[0];
  $("#answer").blur();
  $("#answer-form").hidden = true;
  $("#card").classList.add("flipped");
  if (E.isCorrect(typed, prompt.answer)) {
    setFeedback(`✓ Correct. You typed “${typed}”.`, "good");
    if (D.store.get("session.pref.haptics", true)) navigator.vibrate?.(18);
    setActions([{ label: "Next →", cls: "primary", on: () => answer(true) }]);
  } else {
    setFeedback(`Not quite. You typed “${typed}”. ${comesBack()}`, "miss");
    setActions([
      { label: "Next →", cls: "primary", on: () => answer(false) },
      { label: "I typed it right, count it", cls: "link", on: () => answer(true) },
    ]);
  }
});

function reveal() {
  $("#answer-form").hidden = true;
  $("#card").classList.add("flipped");
  setFeedback("Did you have it?", "ask");
  setActions([
    { label: "↺ Not yet", cls: "soft", half: true, on: () => answer(false) },
    { label: "✓ Got it", cls: "good", half: true, on: () => answer(true) },
  ]);
}

function answer(remembered) {
  const prompt = state.queue.shift();
  const firstTry = !state.results.has(prompt.id);
  if (firstTry) state.results.set(prompt.id, remembered);
  if (remembered) state.remembered.add(prompt.id);
  else if (!state.requeued.has(prompt.id)) {
    // one more try at the end of the round: retrieving right after a miss is what makes it stick
    state.requeued.add(prompt.id);
    state.queue.push(prompt);
  }
  state.shown += 1;
  if (!state.queue.length) {
    state.mode === "review" ? finishReview() : showProof();
    return;
  }
  renderCard(!remembered ? "No problem, you’ll see that one again." : undefined);
}

// ---------- 5 · proof ----------
function showProof() {
  const r = state.result;
  show("proof");
  state.saved = false;
  const total = r.prompts.length;
  const firstTryRight = r.prompts.filter((p) => state.results.get(p.id) === true).length;
  const s = state.focusSeconds;
  $("#s-focused").textContent = s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  $("#s-ideas").textContent = r.ideas.length;
  $("#s-remembered").textContent = `${firstTryRight}/${total}`;
  $("#proof-parked").hidden = state.parked === 0;

  const allKnown = state.requeued.size === 0;
  const first = allKnown ? 2 : 1;
  const left = E.leftWithoutReviews(first, first);
  const reviews = E.curveWithReviews(first, first).filter((p) => p.review).length;
  $("#curve-text").textContent = allKnown
    ? "You knew them all, so your cards come back in two days, just before you’d forget them."
    : state.requeued.size === total
      ? "Your cards come back tomorrow, just before you’d forget them."
      : "The ones you missed come back tomorrow, the rest in two days, just before you’d forget them.";
  $("#l-reviews").textContent = `${reviews} short reviews`;
  $("#l-without").textContent = `No review: ${left}% left`;
  drawCurve(first);

  const save = $("#save");
  save.disabled = false;
  save.dataset.saved = "";
  save.textContent = D.settings.onboarded() ? "Save my cards" : "Save my cards & open Session";
  $("#talk-through span").textContent = "Talk it through · 1 min";
  $(".saved-note")?.remove();
}

function drawCurve(first) {
  const svg = $("#curve");
  const W = 320, H = 150, L = 6, R = 314, T = 10, B = 124;
  const x = (d) => L + (d / E.CURVE_SPAN) * (R - L);
  const y = (m) => T + (1 - m) * (B - T);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)} ${y(p.memory).toFixed(1)}`).join(" ");
  const withR = E.curveWithReviews(first, first);
  const without = E.curveWithoutReviews(first, first);
  const dots = withR.filter((p) => p.review).map((p) => `<circle class="dot" cx="${x(p.day).toFixed(1)}" cy="${y(1)}" r="3.5"/>`).join("");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.innerHTML = `
    <line class="axis" x1="${L}" x2="${R}" y1="${B}" y2="${B}"/>
    <path class="without" d="${path(without)}"/>
    <path class="with" d="${path(withR)}"/>
    ${dots}
    <text x="${L}" y="${H - 6}">today</text>
    <text x="${x(7)}" y="${H - 6}" text-anchor="middle">1 week</text>
    <text x="${R}" y="${H - 6}" text-anchor="end">2 weeks</text>`;
}

// Saves the cards, the page and the session (once)
function saveWork() {
  if (state.saved) return state.savedNote;
  state.saved = true;
  const subject = D.guessSubject(state.lines.join("\n"));
  const r = state.result;
  const language = r.vocabulary ? guessTermLanguage(r.prompts.map((p) => p.answer)) : null;
  const prompts = r.vocabulary ? r.prompts.map((p) => ({ ...p, language })) : r.prompts;
  state.added = D.addCards(prompts, r.topic, state.remembered, state.requeued, subject);
  state.savedNote = D.addToLibrary(r.topic === "your notes" ? "My notes" : r.topic, state.lines, subject);
  D.logSession({
    seconds: state.focusSeconds, kind: "two-minutes", task: r.topic, subject,
    explain: r.ideas.map((i) => i.sentence).join("\n"), parked: state.parked,
  });
  return state.savedNote;
}

// then opens the rest of Session
$("#save").addEventListener("click", () => {
  if ($("#save").dataset.saved === "yes") { exitToTabs("home"); return; }
  saveWork();
  const save = $("#save");
  save.dataset.saved = "yes";
  save.textContent = "Open Session →";
  $(".saved-note")?.remove();
  const note = document.createElement("p");
  note.className = "saved-note";
  note.textContent = state.added
    ? `✓ ${state.added} card${state.added === 1 ? "" : "s"} saved. They come back just before you’d forget them.`
    : "✓ Saved. These cards were already in your deck.";
  save.after(note);
});

// explaining it out loud is what makes it stick
$("#talk-through").addEventListener("click", () => {
  const r = state.result;
  openBuddy({
    ideas: r.ideas,
    pageLines: state.lines,
    language: r.vocabulary ? guessTermLanguage(r.prompts.map((p) => p.answer)) : null,
    onFinish: (review) => {
      // what wasn't explained yet comes back tomorrow
      if (!state.saved) review.forEach((id) => { state.requeued.add(id); state.remembered.delete(id); });
      else {
        const questions = new Set(r.prompts.filter((p) => review.includes(p.id)).map((p) => p.question.toLowerCase()));
        D.bringBackTomorrow(D.cards.all().filter((c) => questions.has(c.question.toLowerCase())).map((c) => c.id));
      }
      $("#talk-through span").textContent = "Talk it through again";
    },
  });
});

// the two minutes are only the start: the coach picks up this page
$("#coach-go").addEventListener("click", () => {
  const note = saveWork();
  if (note) D.store.set("session.coachMaterial", note.id);
  exitToTabs("coach");
});

// ---------- review ----------
function dueCards() {
  return store.get("session.cards", []).filter((c) => c.due <= today());
}

export function startReview(cards = dueCards()) {
  if (!cards.length) return;
  enterExperience();
  state.reviewCards = cards;
  startRecall(cards.map((c, i) => ({ ...c, cardId: c.id, id: i })), "review");
}

function finishReview() {
  const cards = store.get("session.cards", []);
  let next = Infinity;
  state.reviewCards.forEach((c, i) => {
    const card = cards.find((k) => k.id === c.id);
    if (!card) return;
    const right = state.results.get(i) === true;
    // each review lands just before the memory fades, and every one makes it fade slower;
    // a word seen for the first time just now comes back tomorrow
    card.interval = card.isNew ? 1 : right ? Math.max(2, (card.interval || 1) * 2) : 1;
    card.isNew = false;
    card.due = dayString(card.interval);
    next = Math.min(next, card.interval);
  });
  store.set("session.cards", cards);
  show("reviewed");
  const right = [...state.results.values()].filter(Boolean).length;
  D.reviews.add({ day: today(), right, total: state.reviewCards.length });
  $("#reviewed-sub").textContent = `${right} of ${state.reviewCards.length} on the first try. ` +
    (next === 1 ? "The ones you missed come back tomorrow." : `Your next review is in ${next} days.`);
}

$("#review-chip").addEventListener("click", () => openReview());
$("#reviewed-home").addEventListener("click", goHome);

// ---------- my cards ----------
const cardsSheet = $("#cards-sheet");

function dueLabel(due) {
  const days = Math.round((new Date(due + "T12:00:00") - new Date(today() + "T12:00:00")) / 86400000);
  if (days <= 0) return '<b class="due-now">due today</b>';
  if (days === 1) return "back <b>tomorrow</b>";
  return `back in <b>${days} days</b>`;
}

function renderCardList() {
  const cards = store.get("session.cards", []);
  const due = cards.filter((c) => c.due <= today()).length;
  $("#cards-summary").textContent = cards.length
    ? `${cards.length} card${cards.length === 1 ? "" : "s"} saved on this device${due ? `, ${due} due today` : ""}. Each one comes back just before you’d forget it.`
    : "No cards yet. Finish a session and save your cards to see them here.";
  $("#card-list").innerHTML = cards.length
    ? cards
        .slice()
        .sort((a, b) => a.due.localeCompare(b.due))
        .map((c) => `<li><span class="q">${esc(c.question).replace("_____", "<u>&nbsp;" + esc(c.answer) + "&nbsp;</u>")}</span>
            <button type="button" data-delete="${esc(c.id)}" aria-label="Delete this card">✕</button>
            <span class="meta">${esc(c.topic || "Notes")} · ${dueLabel(c.due)}</span></li>`)
        .join("")
    : "";
  $("#practice-all").hidden = cards.length === 0;
}

$("#cards-btn").addEventListener("click", () => { renderCardList(); cardsSheet.hidden = false; });
$("#cards-close").addEventListener("click", () => (cardsSheet.hidden = true));
cardsSheet.addEventListener("click", (e) => {
  if (e.target === cardsSheet) cardsSheet.hidden = true;
  const id = e.target.closest("[data-delete]")?.dataset.delete;
  if (id && confirm("Delete this card? It won’t come back for review.")) {
    store.set("session.cards", store.get("session.cards", []).filter((c) => c.id !== id));
    renderCardList();
    renderHook();
  }
});
$("#practice-all").addEventListener("click", () => {
  cardsSheet.hidden = true;
  openReview({ practice: true });
});

// ---------- feedback (opens a chat with @sessionstudyapp on Instagram, nothing is sent by itself) ----------
// one listener for the whole page, so links drawn later (in the tabs) work too
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-feedback]")) return;
  e.preventDefault();
  location.href = "https://ig.me/m/sessionstudyapp";
});

// ---------- own notes ----------
const sheet = $("#notes-sheet");
export function openNotes() {
  $("#notes-input").value = store.get("session.notes", "");
  $("#notes-error").textContent = "";
  sheet.hidden = false;
  if (matchMedia("(pointer: fine)").matches) $("#notes-input").focus();
}
function closeNotes() { sheet.hidden = true; }

$$("[data-open-notes]").forEach((b) => b.addEventListener("click", openNotes));
$("#notes-cancel").addEventListener("click", closeNotes);
// keep the draft, so nothing typed is lost if the app is closed
$("#notes-input").addEventListener("input", (e) => store.set("session.notes", e.target.value.slice(0, 6000)));
sheet.addEventListener("click", (e) => { if (e.target === sheet) closeNotes(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !sheet.hidden) closeNotes(); });

$("#notes-go").addEventListener("click", () => {
  const text = $("#notes-input").value.slice(0, 6000);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (E.sentenceUnits(lines).length < 3) {
    $("#notes-error").textContent = "I need a bit more to work with: at least three sentences of four words or more.";
    return;
  }
  store.set("session.notes", text);
  closeNotes();
  startExperience(lines);
});

$("#notes-sample").addEventListener("click", () => {
  closeNotes();
  useSample();
});

// Runs The First Two Minutes on any lines (your notes, a saved page)
export function startExperience(lines) {
  state.lines = lines;
  state.language = E.dominantLanguage(lines.join(" "));
  enterExperience();
  startReading();
}

// ---------- navigation ----------
function goHome() {
  state.run++;
  clearFocusTimers();
  state.focusStart = null;
  state.mode = "learn";
  $("#message").hidden = true;
  if (D.settings.onboarded()) { exitToTabs("home"); return; }
  show("hook");
  renderHook();
}

// the very first look: the 47-minute page
export function startIntro() {
  state.lines = E.SAMPLE.transcript;
  state.language = "en";
  enterExperience();
  show("hook");
  renderHook();
  countMinutes();
}

$("#skip-intro").addEventListener("click", () => exitToTabs("home"));

$("#to-step").addEventListener("click", startStep);
$("#to-focus").addEventListener("click", startFocus);
$("#restart").addEventListener("click", goHome);
$("#again").addEventListener("click", () => {
  state.lines = E.SAMPLE.transcript;
  state.language = "en";
  if (D.settings.onboarded()) { state.run++; startExperience(E.SAMPLE.transcript); return; }
  goHome();
});

// ---------- Home Screen tip (iPhone and iPad in Safari) ----------
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
if (isIOS && !standalone && !store.get("session.tipHidden", false)) $("#install-tip").hidden = false;
$("#install-close").addEventListener("click", () => {
  $("#install-tip").hidden = true;
  store.set("session.tipHidden", true);
});
if (standalone) $("#brand").setAttribute("href", "https://sessionstudy.github.io/");

// ---------- no zooming: Session works like an app, not a page ----------
for (const type of ["gesturestart", "gesturechange", "gestureend"]) {
  document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
}
// two fingers on the page (a pinch) never zoom it
document.addEventListener("touchmove", (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

// ---------- offline ----------
if ("serviceWorker" in navigator && location.protocol === "https:") {
  // a new version takes over: load it once, so you see it straight away
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      // look for an update whenever Session comes back to the front
      document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") reg.update().catch(() => {}); });
    })
    .catch(() => {});
}

export function openCardsSheet() { renderCardList(); cardsSheet.hidden = false; }
export { dueCards };
