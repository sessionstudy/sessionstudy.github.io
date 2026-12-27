// Session on the web: The First Two Minutes, step by step.
//   hook → read → step → focus → recall → proof
// Same flow and wording as the app. Nothing leaves the browser.

import * as E from "./engine.js";
import * as D from "./data.js";
import { findTest, testBadge, dayName, daysAway, planLine, reviewDays } from "./testdate.js";
import { openBuddy, guessTermLanguage } from "./buddy.js";
import { mountRound } from "./review.js";
import { openReadToMe, startingNotes } from "./notes.js";
import { choosePage, readPage, showProblem } from "./pagetext.js";
import { documentLines } from "./wordlist.js";
import { applyA11y } from "./a11y.js";
import { highlight, SF, STARS } from "./ui.js";
import { drawPaper, drawGraph, feelPage, fitPaper, highlightIdea, rowsOf } from "./paper.js";

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 120) : ms));
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const FOCUS_SECONDS = 120;
const STAGES = ["read", "step", "focus", "recall", "proof"];

const store = D.store;

// ---------- switching between this experience and the tabs ----------
let exitHandler = () => {};
let coachOpener = () => {}; // opens a note in the Study Coach and explains it
export function setCoachOpener(fn) { coachOpener = fn; }
export function setExitHandler(fn) { exitHandler = fn; }
function exitToTabs(tab = "home") {
  state.run++;
  clearFocusTimers();
  state.focusStart = null;
  $("#message").hidden = true;
  speech.stop();
  state.round?.stop();
  D.settings.setOnboarded();
  exitHandler(tab);
}
export function enterExperience() {
  document.body.dataset.mode = "experience";
  $("#experience").hidden = false;
  $("#tabs").hidden = true;
}

// ---------- state ----------
const state = {
  scene: "hook",
  source: E.SAMPLE.transcript,  // the notes as they were given
  lines: E.SAMPLE.transcript,   // and as rows on the page
  language: "en",
  result: null,
  run: 0,               // bumps to cancel an animation that's still going
  focusStart: null,
  focusSeconds: 0,
  parked: 0,
  round: null,          // the cards being answered
  remembered: new Set(),
  requeued: new Set(),
  saved: false,
  test: null,           // a test written on the page
  plansForTest: true,
};

// ---------- scenes ----------
const sceneNames = {
  hook: "The First Two Minutes", read: "Reading your notes", step: "Your first step",
  focus: "Two-minute focus", recall: "Recall", proof: "You started",
};

// the app's moods: restless before starting, cool while reading, deep calm in focus, a warm dawn at the end
const MOODS = { hook: "restless", read: "reading", step: "clarity", focus: "calm", recall: "recall", proof: "dawn" };

// a few quiet stars, placed like the app's StarField
(function stars() {
  const mood = document.querySelector(".mood");
  if (mood && !mood.querySelector(".stars")) mood.insertAdjacentHTML("beforeend", STARS);
})();

function show(scene) {
  speech.stop();
  state.scene = scene;
  document.body.dataset.mood = MOODS[scene] || "reading";
  for (const s of $$(".scene")) s.hidden = s.dataset.scene !== scene;
  document.body.classList.toggle("focusing", scene === "focus");
  // the app's top bar: the step dots, and Skip or Close
  $("#skip-close").textContent = D.settings.onboarded() ? "Close" : "Skip";
  $("#skip-close").hidden = scene === "proof";
  if (scene === "hook") openedAt = Date.now() - 47 * 60000;
  const stage = scene === "hook" ? -1 : STAGES.indexOf(scene);
  $("#dots").hidden = stage < 0 && scene !== "hook";
  $$("#dots li").forEach((li, i) => { li.className = i < stage + 1 ? "done" : i === stage + 1 ? "now" : ""; });
  $("#announcer").textContent = sceneNames[scene] || "";
  window.scrollTo(0, 0);
  const heading = $(`.scene[data-scene="${scene}"] .title`);
  if (heading) requestAnimationFrame(() => heading.focus({ preventScroll: true }));
  requestAnimationFrame(shadeActions);
}
// The main button only gets a dark ground while the scene goes on under it
function shadeActions() {
  if (document.body.dataset.mode !== "experience") return;
  const bar = $(".scene:not([hidden]) .actions");
  const left = document.documentElement.scrollHeight - innerHeight - scrollY;
  document.body.classList.toggle("actions-over", !!bar && left > 1 && bar.getBoundingClientRect().bottom >= innerHeight - 1);
}
addEventListener("scroll", shadeActions, { passive: true });
addEventListener("resize", shadeActions);

// ---------- the page ----------
const isSample = () => state.source === E.SAMPLE.transcript;
// the rows on the page: a long line of your notes takes more than one
const rowsFor = (lines) => (lines === E.SAMPLE.transcript || E.SAMPLE_WORDS.some((list) => list.lines === lines)
  ? lines : lines.flatMap((line, i) => (i === 0 ? [line.trim()] : rowsOf(line))).filter(Boolean));
function useLines(lines) {
  state.source = lines;
  state.lines = rowsFor(lines);
  state.language = E.dominantLanguage(lines.join(" "));
}
const renderPaper = (paper) => drawPaper(paper, state.lines, E.topic(state.lines) !== "your notes");
// the room under the top bar, like the scene's size in the app
const room = () => innerHeight - $("#app").offsetTop - (parseFloat(getComputedStyle($("#read-more")).getPropertyValue("--foot")) || 0);
const wide = () => innerWidth >= 700;
// an iPad held sideways: a scene stands in two halves, like in the app
const sideways = () => innerWidth >= 1000;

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
function renderHook() {
  const paper = $("#hook-paper");
  renderPaper(paper);
  // the page and the bubbles around it scale as one piece
  const scale = Math.max(0.6, Math.min(wide() ? 1.65 : 1, (room() - (sideways() ? 60 : 328)) / 360));
  $("#hook-stage").style.setProperty("--s", scale);
  fitPaper($("#hook-wrap"), paper, 300 * scale, innerWidth);
}
$("#start").addEventListener("click", () => startExperience(state.source));

// the red clock on the page: how long it has been open, like the app's
let openedAt = Date.now() - 47 * 60000;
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
  const from = state.scene === "hook" && !calm ? $("#hook-wrap").getBoundingClientRect() : null;
  show("read");
  const paper = $("#read-paper");
  renderPaper(paper);
  paper.className = "paper scanning";
  setRead("Reading your page", "Read right here in your browser. Nothing is uploaded.");
  fitPage(false);
  travel(from);
  $("#read-more").hidden = true;
  $("#feel-switch").hidden = true;
  $("#read-status").hidden = false;
  setStatus("Reading every line");
  state.test = null;
  state.plansForTest = true;
  $("#read-test").innerHTML = "";

  // the thinking is instant; the pace is for people to follow along
  const result = E.distill(state.lines);
  const graph = E.sentenceGraph(state.lines);
  const lineEls = $$(".line", paper);
  lineEls.forEach((el, i) => setTimeout(() => run === state.run && el.classList.add("seen"), calm ? 0 : 2800 * ((i * 58 + 98) / paper.dataset.height)));

  await wait(3100);
  if (run !== state.run) return;
  paper.className = "paper thinking";
  drawGraph(paper, graph);
  setStatus("Connecting related lines");
  setRead("Finding what matters", "Every sentence is scored by how much it connects to the rest — and how much it actually says.");

  await wait(2600);
  if (run !== state.run) return;
  state.result = result;
  paper.className = "paper settled";
  setStatus("Highlighting what matters");
  const lineCount = state.lines.filter((l) => l.trim()).length;
  if (result.vocabulary) {
    setRead(`${result.wordCount} words.\n${result.ideas.length} to start with.`, `Look-alike words are easy. These ${result.ideas.length} need practice — picked right in your browser.`);
  } else {
    setRead(`${lineCount} lines.\n${result.ideas.length} ideas that matter.`, "Picked by on-device language analysis, right in your browser. Everything else can wait.");
  }

  for (const [i, idea] of result.ideas.entries()) {
    await wait(i === 0 ? 250 : 650);
    if (run !== state.run) return;
    highlightIdea(paper, idea, i);
  }
  await wait(500);
  if (run !== state.run) return;
  // SESSION noticed the test written on the page
  state.test = findTest(state.source);
  if (state.test) $("#read-test").innerHTML = testBadge(state.test);
  $("#read-status").hidden = true;
  $("#read-ideas-list").innerHTML = ideaRows(result.ideas);
  $("#read-more").hidden = false;
  drawFeelSwitch();
  $("#feel-switch").hidden = false;
  fitPage(true);
  glowOnce();
}

const setStatus = (text) => { $("#read-status span").textContent = text; };
/** A numbered idea in its highlighter colour (IdeaRow in the app). */
const ideaRows = (ideas) => ideas.map((idea, i) => `<li style="--c:${highlight(i)}"><b aria-hidden="true">${i + 1}</b><span>${wordSpans(idea.sentence)}</span></li>`).join("");

// The same page moves over from the opening scene, instead of being replaced
function travel(from) {
  if (!from) return;
  const wrap = $("#read-wrap"), to = wrap.getBoundingClientRect();
  $("#experience").classList.add("travelling");
  const x = from.left + from.width / 2 - (to.left + to.width / 2), y = from.top + from.height / 2 - (to.top + to.height / 2);
  wrap.animate([{ transform: `translate(${x}px, ${y}px) scale(${$("#hook-wrap").offsetWidth / to.width}) rotate(-4deg)` }, { transform: "none" }],
    { duration: 750, easing: "cubic-bezier(0.3, 1.15, 0.45, 1)" })
    .finished.catch(() => {}).then(() => $("#experience").classList.remove("travelling"));
}

// Large while it's being read; smaller once it's done, so the ideas have room
// under it; bigger again while it's being felt: large lines are easier to find
// with a finger.
const feels = () => document.body.dataset.feel === "on";
function fitPage(ready) {
  const wrap = $("#read-wrap"), paper = $("#read-paper");
  // held sideways the page has the left half for itself, all the time
  if (sideways()) return fitPaper(wrap, paper, room() * 0.84, Math.min(1080, wrap.parentElement.clientWidth - 48) - 526);
  const width = wrap.parentElement.clientWidth - 48;
  const height = !ready ? room() * 0.62 : feels() ? room() * (wide() ? 0.6 : 0.56) : wide() ? room() * 0.46 : Math.min(300, room() * 0.275);
  fitPaper(wrap, paper, height, width);
  if (!ready || feels()) return;
  // on a small phone the page gives way, so the button stays in view
  const used = $("#to-step").getBoundingClientRect().bottom - $("#read-title").closest(".scene").getBoundingClientRect().top + (innerHeight - $("#app").offsetTop > room() ? -10 : 12);
  const target = parseFloat(wrap.style.height), extra = used - (wrap.offsetHeight - target) - room();
  if (extra > 0) fitPaper(wrap, paper, Math.max(170, target - extra), width);
}
addEventListener("resize", () => {
  if (document.body.dataset.mode !== "experience") return;
  if (state.scene === "hook") renderHook();
  if (state.scene === "read") fitPage(!$("#read-more").hidden);
});

// Feel the page, on the bottom edge of the page, so it's easy to notice
function drawFeelSwitch() {
  const button = $("#feel-switch");
  button.setAttribute("aria-checked", String(feels()));
  button.classList.toggle("on", feels());
  $("span", button).textContent = feels() ? "Feel the page is on" : "Can’t see it well? Feel the page";
}
$("#feel-switch").addEventListener("click", () => {
  store.set("session.pref.feel", !feels());
  applyA11y();
  if (feels()) $("#announcer").textContent = "Feel the page is on. Touch the page and move your finger to hear each line.";
});
// it can also be turned on in the accessibility sheet, with the page open
new MutationObserver(() => {
  if (state.scene !== "read" || $("#read-more").hidden) return;
  drawFeelSwitch();
  fitPage(true);
}).observe(document.body, { attributes: true, attributeFilter: ["data-feel"] });
// the first time: a soft glow, so it isn't missed
function glowOnce() {
  if (store.get("session.feelHintShown", false) || feels() || calm) return;
  store.set("session.feelHintShown", true);
  $("#feel-switch").classList.add("glow");
}

function setRead(title, subtitle) {
  $("#read-title").textContent = title;
  $("#read-sub").textContent = subtitle;
}

// once the page is read, it can be explored by touch (if that's turned on)
feelPage($("#read-paper"), {
  isOn: () => feels() && !$("#read-more").hidden,
  say: (text) => speech.read([text]),
});

$("#read-page").addEventListener("click", () => openReadToMe(null, state.source));
$("#to-step").addEventListener("click", startStep);

// ---------- 2 · step ----------
async function startStep() {
  const run = ++state.run;
  const r = state.result;
  show("step");
  $("#step-title").textContent = r.firstStep;
  // the first time, the intro ends here: SESSION opens, and the two minutes
  // wait for whenever they're wanted (the orb on Home)
  const first = !D.settings.onboarded();
  $("#explore").hidden = !first;
  $("#to-focus").classList.toggle("primary", !first);
  $("#to-focus").classList.toggle("link", first);
  $("#to-focus-label").textContent = first ? "Or try the two minutes now" : "Start my two minutes";
  $("#step-note").textContent = first ? "The glowing orb on Home plays this again any time." : "One slow breath first.";

  // the page counts down to one small step: 11, 3, 1
  const lineCount = state.lines.filter((l) => l.trim()).length;
  const funnel = $("#funnel"), scene = $('.scene[data-scene="step"]');
  funnel.setAttribute("role", "img");
  funnel.setAttribute("aria-label", `${lineCount} lines became ${r.ideas.length} ideas, and ${r.ideas.length} ideas became one small step.`);
  scene.classList.remove("landed");
  const steps = [[lineCount, "lines on the page"], [r.ideas.length, "ideas that matter"], [1, "small step"]];
  for (const [i, [value, label]] of (calm ? steps.slice(2) : steps).entries()) {
    funnel.innerHTML = `<b aria-hidden="true">${value}</b><span aria-hidden="true">${label}</span>`;
    if (i < steps.length - 1 && !calm) await wait(i ? 900 : 1150);
    if (run !== state.run) return;
  }
  scene.classList.add("landed");
}

$("#explore").addEventListener("click", () => {
  D.store.set("session.tourPending", true);
  exitToTabs("home");
});

$("#to-focus").addEventListener("click", startFocus);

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

  $("#focus-step").textContent = state.result.firstStep;
  $("#focus-ideas").innerHTML = ideaRows(state.result.ideas);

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
  $("#ring-fill").style.setProperty("--p", (left / FOCUS_SECONDS).toFixed(4));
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
  startRecall();
}

$("#skip-breath").addEventListener("click", startRunning);
$("#park").addEventListener("click", park);
$("#done-focus").addEventListener("click", finishFocus);
$("#read-ideas").addEventListener("click", (e) => {
  const items = $$("#focus-ideas li");
  toggleRead(e.currentTarget, items.map((li) => $("span", li).textContent.trim()),
    (i) => items.forEach((li, k) => li.classList.toggle("speaking", k === i)),
    (i, at) => {
      const words = $$(".word", items[i]);
      $$(".word.now").forEach((w) => w.classList.remove("now"));
      const word = words.filter((w) => Number(w.dataset.at) <= at).pop();
      word?.classList.add("now");
    });
});

// ---------- 4 · recall ----------
function startRecall() {
  const r = state.result;
  show("recall");
  state.remembered = new Set();
  state.requeued = new Set();
  state.results = new Map();
  const language = r.vocabulary ? guessTermLanguage(r.prompts.map((p) => p.answer)) : null;
  state.round = mountRound($("#recall-round"), r.prompts.map((p) => (language ? { ...p, language } : { ...p })), {
    intro: (subtitle) => { $("#recall-sub").textContent = subtitle; },
    onFinish: (finished) => {
      for (const { card, outcome } of finished) {
        state.results.set(card.id, outcome === "firstTry");
        if (outcome !== "missed") state.remembered.add(card.id);
        if (outcome !== "firstTry") state.requeued.add(card.id);
      }
      state.round = null;
      showProof();
    },
  });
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
  $("#proof-parked span").textContent = state.parked === 1 ? "You parked a distraction instead of following it." : `You parked ${state.parked} distractions instead of following them.`;

  drawPlan();
  burst();

  const save = $("#save");
  save.disabled = false;
  $("span", save).textContent = D.settings.onboarded() ? "Save my cards" : "Save my cards & open SESSION";
  $("#talk-through span").textContent = "Talk it through · 1 min";
  // the sample page leads to your own notes, your own page starts again
  $("#own-next").hidden = !isSample();
  $("#again").hidden = isSample();
}

const PLAN_ICON = {
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11V7a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3H12"/><path class="f" d="M3.5 7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2h-17z"/><path class="f" d="M7 11.4h2v1.8H7zM11 11.4h2v1.8h-2zM7 15h2v1.8H7z"/><circle class="f" cx="18" cy="17.6" r="5"/><path class="cut" d="M18 15v2.800l1.800 1"/></svg>'.replace("2.800", "2.8").replace("1.800", "1.8"),
  test: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11V7a3 3 0 0 0-3-3h-11a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3H12"/><path class="f" d="M3.5 7a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v2h-17z"/><path class="f" d="M7 11.4h2v1.8H7zM11 11.4h2v1.8h-2zM7 15h2v1.8H7z"/><circle class="f" cx="18" cy="17.6" r="5"/><path class="cut" d="M18 15v3M18 20v.02"/></svg>',
};

// Where the two minutes lead: the cards come back just in time, and with a
// test on the page the reviews are planned to finish the day before
function drawPlan() {
  const total = state.result.prompts.length;
  const allKnown = state.requeued.size === 0;
  const first = allKnown ? 2 : 1;
  const test = state.plansForTest ? state.test : null;
  $("#pf-icon").innerHTML = test ? PLAN_ICON.test : PLAN_ICON.clock;
  $("#curve-text").textContent = test ? planLine(test, first)
    : allKnown ? "You knew them all, so your cards come back in two days — just before you’d forget them."
    : state.requeued.size === total ? "Your cards come back tomorrow — just before you’d forget them."
    : "The ones you missed come back tomorrow, the rest in two days — just before you’d forget them.";
  $("#curve-left").textContent = `Without a review you’d keep about ${E.leftWithoutReviews(first, first)}% after two weeks. A simple model, not a measurement.`;
  const button = $("#proof-test");
  button.hidden = !state.test;
  if (state.test) button.textContent = test ? `Not studying for this ${state.test.kind}? Plan without it` : `Plan for the ${state.test.kind} on ${dayName(state.test)}`;
  drawCurve(first, test);
}
$("#proof-test").addEventListener("click", () => { state.plansForTest = !state.plansForTest; drawPlan(); });

function drawCurve(first, test) {
  const svg = $("#curve");
  // the app's chart: 58 points of curve over 18 of labels, as wide as the card
  const W = Math.round(svg.getBoundingClientRect().width) || 282, H = 76, B = 58;
  const x = (d) => (d / E.CURVE_SPAN) * W;
  const y = (m) => B * (1 - m / 1.05);
  const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.day).toFixed(1)} ${y(p.memory).toFixed(1)}`).join(" ");
  const withR = test ? E.curveAt(reviewDays(test, first)) : E.curveWithReviews(first, first);
  const line = path(withR);
  const dots = withR.filter((p) => p.review).map((p) => `<circle class="dot" cx="${x(p.day).toFixed(1)}" cy="${y(1).toFixed(1)}" r="3.4"/>`).join("");
  const at = test ? daysAway(test) : 99;
  const marker = at <= E.CURVE_SPAN ? `<line class="test" x1="${x(at)}" x2="${x(at)}" y1="0" y2="${B}"/><text class="test" x="${Math.min(W - 11, Math.max(11, x(at)))}" y="-5" text-anchor="middle">Test</text>` : "";
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.classList.toggle("marked", at <= E.CURVE_SPAN);
  svg.innerHTML = `<defs><linearGradient id="curvefill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59ce3" stop-opacity="0.35"/><stop offset="1" stop-color="#b59ce3" stop-opacity="0"/></linearGradient></defs>
    ${[0, 7, 14].map((d) => `<line class="axis" x1="${x(d)}" x2="${x(d)}" y1="0" y2="${B}"/>`).join("")}
    <g class="curve-in"><path class="without" d="${path(E.curveWithoutReviews(first, first))}"/>
    <path class="area" d="${line} L${x(withR.at(-1).day).toFixed(1)} ${B} L0 ${B}Z"/>
    <path class="with" d="${line}"/>${dots}${marker}</g>
    <text x="4.3" y="72.5">Today</text>
    <text x="${x(7) + 4.3}" y="72.5">1 week</text>
    <text x="${W - 4.3}" y="72.5" text-anchor="end">2 weeks</text>`;
}

// A single star igniting, with sparks around it
const SPARKS = Array.from({ length: 28 }, (_, i) => ({ angle: i * 2.399963, speed: 55 + ((i * 37) % 50), size: 2 + (i % 4), color: ["107, 237, 179", "255, 209, 89", "255, 143, 204"][i % 3] }));
function burst() {
  const box = $(".burst"), canvas = $("#sparks"), g = canvas.getContext("2d");
  const still = calm || document.body.classList.contains("calm");
  box.classList.remove("go");
  void box.offsetWidth;
  if (!still) box.classList.add("go");
  const began = performance.now();
  const frame = () => {
    if (state.scene !== "proof") return;
    const t = still ? 2 : (performance.now() - began) / 1000;
    const progress = Math.min(1, t / 1.6), eased = 1 - (1 - progress) ** 3;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 220, 130);
    for (const s of SPARKS) {
      const far = s.speed * eased;
      const alpha = Math.max(1 - progress, progress >= 1 ? 0.25 + 0.2 * Math.sin(t * 3 + s.angle) : 0);
      g.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
      g.beginPath();
      g.arc(110 + Math.cos(s.angle) * far, 65 + Math.sin(s.angle) * far, s.size / 2, 0, 7);
      g.fill();
    }
    if (!still) requestAnimationFrame(frame);
  };
  frame();
}

// Saves the cards, the page and the session (once)
function saveWork() {
  if (state.saved) return state.savedNote;
  state.saved = true;
  const r = state.result;
  const subject = r.vocabulary ? "Languages" : isSample() ? "Physics" : D.suggestSubject(`${r.topic}\n${state.source.join("\n")}`) || D.SUBJECTS[0].name;
  const language = r.vocabulary ? guessTermLanguage(r.prompts.map((p) => p.answer)) : null;
  const prompts = r.vocabulary ? r.prompts.map((p) => ({ ...p, language })) : r.prompts;
  const test = state.plansForTest ? state.test : null;
  state.added = D.addCards(prompts, r.topic, state.remembered, state.requeued, subject, test?.date);
  // the test joins the schedule, so it shows on Home among the deadlines
  if (test) {
    const title = `${r.topic[0].toUpperCase()}${r.topic.slice(1)} ${test.kind}`;
    if (!D.tests.all().some((t) => t.title === title && t.date === test.date)) {
      D.tests.add({ id: D.uid(), title, type: test.kind === "quiz" ? "quiz" : "exam", subject, date: test.date, time: "08:00", details: `Found on your notes: “${test.phrase}”. Your cards finish the day before.` });
    }
  }
  state.savedNote = D.addToLibrary(r.topic === "your notes" ? "My notes" : r.topic, state.source, subject, true);
  D.logSession({
    seconds: state.focusSeconds, kind: "two-minutes", task: `${r.topic[0].toUpperCase()}${r.topic.slice(1)}`, subject,
    explain: r.ideas.map((i) => i.sentence).join("\n"), nextStep: `Review ${r.prompts.length} cards tomorrow`, parked: state.parked,
  });
  return state.savedNote;
}

// then opens the rest of SESSION, like the app
$("#save").addEventListener("click", () => { saveWork(); exitToTabs("home"); });

// explaining it out loud is what makes it stick
$("#talk-through").addEventListener("click", () => {
  const r = state.result;
  openBuddy({
    ideas: r.ideas,
    pageLines: state.source,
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
$("#coach-go").insertAdjacentHTML("afterbegin", SF.sparkles);
$("#coach-go").addEventListener("click", () => {
  const note = saveWork();
  exitToTabs("coach");
  if (note) coachOpener(note.id);
});

// ---------- feedback (opens a chat with @sessionstudyapp on Instagram, nothing is sent by itself) ----------
// one listener for the whole page, so links drawn later (in the tabs) work too
document.addEventListener("click", (e) => {
  if (!e.target.closest("[data-feedback]")) return;
  e.preventDefault();
  location.href = "https://ig.me/m/sessionstudyapp";
});

// ---------- own notes ----------
const TOO_LITTLE = "That photo didn’t have enough readable text. Try a sharper, well-lit page of notes.";
const tidy = (lines) => (lines || []).map((l) => l.replace(/\t/g, " – ").trim()).filter(Boolean);

// the photo itself lies on the page while it's being read
function showPhoto(photo) {
  const run = ++state.run, paper = $("#read-paper"), url = URL.createObjectURL(photo);
  const from = calm ? null : $("#hook-wrap").getBoundingClientRect();
  enterExperience();
  show("read");
  drawPaper(paper, [], false);
  paper.insertAdjacentHTML("afterbegin", `<img class="paper-photo" src="${url}" alt="Your photo">`);
  paper.className = "paper scanning waiting";
  setRead("Reading your page", "Read right here in your browser. Nothing is uploaded.");
  $("#read-more").hidden = true;
  $("#feel-switch").hidden = true;
  $("#read-status").hidden = false;
  $("#read-test").innerHTML = "";
  setStatus("Reading every line");
  fitPage(false);
  travel(from);
  const still = () => run === state.run;
  return {
    still, onStep: (text) => { if (still()) setStatus(text || "Reading every line"); }, onRead: () => URL.revokeObjectURL(url),
    // closed without any text: back to the opening scene
    onClosed: () => { if (still()) startIntro(); },
  };
}

// a scan, a photo, a PDF, one of your notes, or a word list to try
function openNotes() {
  showProblem($("#hook-error"), "");
  choosePage({
    title: "Where are your notes?", fileLabel: "Open a PDF or image", accept: "application/pdf,.pdf,image/*",
    onPhoto: (photo) => readPage({
      ...showPhoto(photo), photo, titles: ["Your photo", "Scan a page"], what: "page", placeholder: "The text of the page", button: "Find what matters",
      check: (lines) => (tidy(lines).length < 3 ? TOO_LITTLE : ""),
      onText: (lines) => startExperience(tidy(lines)),
    }),
    onFile: async (file) => {
      // only the first page: the experience is about one page, not a whole book
      const lines = tidy(await documentLines(file, { pages: 1 }).catch(() => null));
      if (lines.length >= 3) { startExperience(lines); return; }
      startIntro();
      showProblem($("#hook-error"), "That file couldn’t be read. Try a PDF or a photo of one page.");
    },
    more: [
      ...startingNotes().map((n) => ({ title: `My note: ${n.noteTitle}`, run: () => startExperience(n.page) })),
      ...E.SAMPLE_WORDS.map((list) => ({ title: list.menuTitle, run: () => startExperience(list.lines) })),
    ],
  });
}
$$("[data-open-notes]").forEach((b) => b.addEventListener("click", openNotes));

// Runs The First Two Minutes on any lines (your notes, a saved page)
export function startExperience(lines) {
  useLines(lines);
  enterExperience();
  startReading();
}

// ---------- navigation ----------
// the opening scene again, with the page that was just used
function restart() {
  state.run++;
  clearFocusTimers();
  state.focusStart = null;
  $("#message").hidden = true;
  showProblem($("#hook-error"), "");
  enterExperience();
  show("hook");
  renderHook();
  countMinutes();
}

// the very first look: the 47-minute page
export function startIntro() {
  useLines(E.SAMPLE.transcript);
  restart();
}

$("#again").addEventListener("click", restart);

// ---------- Home Screen tip (iPhone and iPad in Safari) ----------
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const standalone = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
if (isIOS && !standalone && !store.get("session.tipHidden", false)) $("#install-tip").hidden = false;
$("#install-close").addEventListener("click", () => {
  $("#install-tip").hidden = true;
  store.set("session.tipHidden", true);
});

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
