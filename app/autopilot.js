// Study Autopilot, like the app's StudyAutopilot.swift: one material and one
// exam become a topic map, daily tasks with a reason for their order, recall
// cards, a practice exam and the exam on the calendar. Exam readiness grows
// only from finished plan tasks and reviewed cards.
import * as E from "./engine.js";
import * as D from "./data.js";
import { esc, plural, haptic, openPage } from "./ui.js";
import { subjectStyle, symbolSvg } from "./look.js";
import { focusOn } from "./planner.js";
import { openCards } from "./pages.js";
import { openNoteEditor } from "./notes.js";

const KEY = "session.autopilot";
const SAMPLE_LESSON = [
  "Newton's first law says an object stays still or keeps moving at the same speed unless a force acts on it. Newton's second law links force, mass and acceleration: force equals mass times acceleration, or F = ma. Newton's third law says every action has an equal and opposite reaction.",
  "",
  "Inertia is an object's resistance to changes in its motion, which is why seatbelts matter when a car brakes suddenly. A heavier object needs a bigger force to reach the same acceleration. Force is measured in newtons.",
  "",
  "A rocket pushes gas downwards, and the gas pushes the rocket upwards. Friction is a force that acts against motion and slows sliding objects down.",
].join("\n");

const REASONS = [
  "Start with the first foundation before adding detail.",
  "Connect the next idea while the foundation is fresh.",
  "Retrieve a related idea to expose any gap early.",
  "Strengthen the link between the main concepts.",
  "Move from recognition to explanation in your own words.",
  "Finish with retrieval so the exam is not the first test.",
];
const reason = (i) => REASONS[Math.min(i, REASONS.length - 1)];

const ICON = {
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="5" cy="18" r="2.4"/><circle class="f" cx="12" cy="5.5" r="2.4"/><circle class="f" cx="19" cy="18" r="2.4"/><path d="M6.3 16 10.8 7.6M13.2 7.6 17.7 16M7.4 18h9.2"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M10 3l1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6z"/><path class="f" d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8.5 7H17v8.5"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5M9 13.5h6M9 17h4"/></svg>',
  docPlus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21H11"/><path d="M14 3l5 5h-5z"/><path d="M17 14v7M13.5 17.5h7"/></svg>',
  docCheck: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M7.5 3H14l5 5v10.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 18.5v-13A2.5 2.5 0 0 1 7.5 3z"/><path class="cut" d="m8.5 14 2.5 2.5 4.5-5"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M20 4c-9 0-15 4-15 11 0 1.5.4 2.8 1 4 1-3.5 3.5-6.5 7.5-8.5-3.3 2.5-5.6 5.5-6.6 9.3 1 .4 2.1.7 3.1.7C17 20.5 20 14 20 4z"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path class="cut" d="M9 11.5h6v4.5H9zM10.2 11.5V10a1.8 1.8 0 0 1 3.6 0v1.5"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 12l1.5 1.5 2.5-3M3.5 17.5l1.5 1.5 2.5-3"/></svg>',
  stack: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="3" y="9" width="18" height="12" rx="2.5"/><path d="M5 6h14M7.5 3h9"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.5 3 3 6-6.5"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M12 11v6M12 7.5v.01"/></svg>',
  updown: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg>',
};

// ---------- the engine ----------
export const plans = () => D.store.get(KEY, []);
const savePlans = (list) => D.store.set(KEY, list);
export function currentPlan() {
  return plans().filter((p) => p.examDate >= D.today()).sort((a, b) => `${a.examDate}${a.examTime}`.localeCompare(`${b.examDate}${b.examTime}`))[0] || null;
}

// "First law: ..." → "First law", otherwise the key word, otherwise the first words
function topicTitle(point, keyWord, index) {
  const colon = point.indexOf(":");
  if (colon > 0) { const prefix = point.slice(0, colon).trim(); if (prefix.length >= 3 && prefix.length <= 52) return prefix; }
  // without the app's word tagger: the sentence's subject makes the best title ("Newton's first law says…" → "Newton's first law")
  const subject = point.match(/^(.{3,40}?)\s+(?:says|say|is|are|was|were|means|links|states|describes|shows|explains|acts|needs|has|have|pushes|causes|makes|keeps|began|became|happens|took)\b/i);
  if (subject) {
    const s = subject[1].replace(/^(?:the|a|an)\s+/i, "").trim();
    if (s.length >= 3 && s.split(/\s+/).length <= 5) return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const weak = new Set(["third", "second", "first", "links", "means", "every", "other", "these", "those", "which", "where", "while"]);
  if (keyWord && keyWord.length >= 4 && !/(ed|ing|er)$/.test(keyWord) && !weak.has(keyWord.toLowerCase())) return keyWord.charAt(0).toUpperCase() + keyWord.slice(1);
  const title = point.split(/\s+/).filter(Boolean).slice(0, 6).join(" ").replace(/^[\p{P}]+|[\p{P}]+$/gu, "");
  return title || `Key topic ${index + 1}`;
}

/** A bullet or a heading's sign isn't part of the sentence. */
export const withoutBullet = (line) => {
  const bare = line.trim().replace(/^(?:#+|[-•*–·▪◦‣→✓])\s+/, "");
  return bare === line.trim() ? line : bare.slice(0, 1).toUpperCase() + bare.slice(1);
};

export function topicsFrom(text, sourceTitle, limit = 6) {
  const count = Math.min(Math.max(limit, 3), 8);
  const lines = String(text).slice(0, 15000).split(/\r?\n/).map(withoutBullet);
  const d = E.distill(lines, count);
  const topics = d.ideas.map((idea, i) => {
    const prompt = d.prompts[i];
    const gap = prompt && prompt.question.includes("_____");
    const title = topicTitle(idea.sentence, gap ? prompt.answer : null, idea.id);
    return {
      title,
      keyPoint: idea.sentence.slice(0, 230),
      recallQuestion: gap ? `Fill the gap: ${prompt.question}` : `Explain ${title.toLowerCase()} in your own words.`,
      answer: gap ? prompt.answer : idea.sentence.slice(0, 230),
      whyNext: reason(idea.id),
    };
  });
  // too little text to find real ideas: general study prompts
  const name = (sourceTitle || "").replace(/-/g, " ").trim() || "this material";
  const fallbacks = [
    `Identify the central idea in ${name} and explain it in your own words`,
    `Connect one important idea from ${name} to a concrete example`,
    `Compare two related ideas from ${name} without looking at the source`,
  ];
  while (topics.length < 3) {
    const point = fallbacks[topics.length];
    const title = topicTitle(point, null, topics.length);
    topics.push({ title, keyPoint: point, recallQuestion: `Explain ${title.toLowerCase()} without looking at your notes.`, answer: point, whyNext: reason(topics.length) });
  }
  return topics;
}

// spread the topics from today up to the exam
function dueDays(count, examDate) {
  const total = Math.max(1, D.daysBetween(D.today(), examDate > D.today() ? examDate : D.today()));
  return Array.from({ length: count }, (_, i) => D.dayString(Math.min(total - 1, Math.floor((i * total) / Math.max(count, 1)))));
}

export function readiness(plan) {
  const tasks = D.tasks.all().filter((t) => plan.taskIds.includes(t.id));
  const cards = D.cards.all().filter((c) => plan.cardIds.includes(c.id));
  const doneRatio = tasks.length ? tasks.filter((t) => t.done).length / tasks.length : 0;
  const reviewedRatio = cards.length ? cards.filter((c) => (c.reviewCount || 0) > 0).length / cards.length : 0;
  return Math.min(100, Math.round(doneRatio * 60 + reviewedRatio * 40));
}

export function nextTask(plan) {
  return D.tasks.all().filter((t) => plan.taskIds.includes(t.id) && !t.done && !t.archivedAt)
    .sort((a, b) => `${a.due}T${a.time || "18:00"}`.localeCompare(`${b.due}T${b.time || "18:00"}`))[0] || null;
}

function reasonFor(task, plan) {
  const i = plan.taskIds.indexOf(task.id);
  return i >= 0 && i < plan.topics.length ? plan.topics[i].whyNext : "A final retrieval test reveals what still needs attention before the exam.";
}

function countdown(plan) {
  const days = Math.max(0, D.daysBetween(D.today(), plan.examDate));
  if (days === 0) return `Exam is today · ${plan.examTime}`;
  if (days === 1) return `Tomorrow · ${plan.examTime}`;
  return `${days} days remaining`;
}

function buildPlan({ subject, note, examTitle, examDate, examTime, minutes }) {
  const id = D.uid();
  const topics = topicsFrom(note.text, note.title);
  const days = dueDays(topics.length, examDate);
  const priority = D.daysBetween(D.today(), examDate) <= 3 ? "high" : "normal";
  const topicTasks = topics.map((t, i) => ({
    id: D.uid(), title: `Learn: ${t.title}`, subject, minutes, due: days[i], time: "18:00", done: false, kind: "study", priority, progress: 0,
    notes: `Why this is next: ${t.whyNext} Source: ${note.title}.`, autopilot: id,
  }));
  const dayBefore = D.dayString(-1, D.toDate(examDate));
  const practice = {
    id: D.uid(), title: `Practice exam: ${examTitle}`, subject, minutes, due: dayBefore > D.today() ? dayBefore : D.today(), time: "18:00",
    done: false, kind: "revision", priority: "high", progress: 0, notes: "Why this is next: Retrieval before the exam reveals the final gaps.", autopilot: id,
  };
  const tasks = [...topicTasks, practice];
  D.tasks.save([...D.tasks.all(), ...tasks]);

  const cards = topics.map((t, i) => ({
    id: D.uid(), question: t.recallQuestion.replace(/^Fill the gap: /, ""), answer: t.answer, context: t.keyPoint,
    topic: examTitle, subject, due: D.dayString(Math.min(i, 2)), interval: 0, testDate: examDate, autopilot: id,
  }));
  D.cards.save([...D.cards.all(), ...cards]);

  // the exam on the calendar (the same one if it's already there)
  let event = D.tests.all().find((e) => (e.subject || "") === subject && e.title.toLowerCase() === examTitle.toLowerCase() && e.date === examDate);
  if (!event) {
    event = { id: D.uid(), title: examTitle, subject, date: examDate, time: examTime, room: "", details: `Prepared by Study Autopilot from ${note.title}.` };
    D.tests.add(event);
  }

  const plan = { id, subject, sourceId: note.id, sourceName: note.title, examTitle, examDate, examTime, minutesPerDay: minutes, topics, taskIds: tasks.map((t) => t.id), cardIds: cards.map((c) => c.id), eventId: event.id, created: new Date().toISOString() };
  savePlans([...plans(), plan]);

  // the printable guide, kept with the subject's materials
  const guide = [
    `STUDY AUTOPILOT: ${examTitle}`, `Source: ${note.title}`, `Exam: ${D.niceDate(examDate)} ${examTime}`, `Daily focus: ${minutes} minutes`, "",
    "TOPIC MAP", ...topics.flatMap((t, i) => [`${i + 1}. ${t.title}`, `   ${t.keyPoint}`]), "",
    "METHOD", "Complete the next task, retrieve the idea without notes, then review the matching card. Exam Readiness is based on this evidence.",
  ].join("\n");
  D.library.add({ id: D.uid(), title: `Autopilot: ${examTitle}`, subject, text: guide, created: D.today(), updated: D.today(), updatedAt: new Date().toISOString(), summary: plural(topics.length, "topic") });
  return plan;
}

function tenMinutes(task) {
  D.store.set("session.focusLength", 10);
  focusOn(task);
}

// ======================================================================
// The Autopilot screen
// ======================================================================
export function openAutopilot({ planId = null } = {}) {
  const all = plans();
  let plan = (planId && all.find((p) => p.id === planId)) || currentPlan();
  let building = !plan;
  const form = { subject: "Biology", noteId: null, examTitle: "", examDate: D.dayString(7), examTime: "09:00", minutes: 20, notice: "" };
  if (!D.allSubjects().some((s) => s.name === form.subject)) form.subject = D.allSubjects()[0].name;

  const materials = () => D.library.all().filter((n) => (n.subject || "").toLowerCase() === form.subject.toLowerCase()).slice().reverse();
  const canBuild = () => Boolean(materials().find((n) => n.id === form.noteId)) && form.examTitle.trim();

  const section = (n, title) => `<div class="apl-sec"><span>${n}</span><h3>${esc(title)}</h3></div>`;

  function builder() {
    const mats = materials();
    const chosen = mats.find((n) => n.id === form.noteId);
    return `
      <article class="acard apl-card">
        ${section(1, "Choose real material")}
        <label class="apl-select"><span class="apl-subj">${symbolSvg(subjectStyle(form.subject).icon)}</span>
          <select data-ap="subject" aria-label="Subject">${D.allSubjects().map((s) => `<option ${s.name === form.subject ? "selected" : ""}>${esc(s.name)}</option>`).join("")}</select>${ICON.updown}</label>
        ${mats.length ? `<label class="apl-select ${chosen ? "ok" : ""}">${chosen ? ICON.docCheck : ICON.docPlus}
            <select data-ap="note" aria-label="Material"><option value="">Select a material</option>${mats.map((n) => `<option value="${n.id}" ${n.id === form.noteId ? "selected" : ""}>${esc(n.title)}</option>`).join("")}</select>${ICON.updown}</label>`
          : `<p class="muted small">No material is stored for ${esc(form.subject)} yet.</p>`}
        <div class="apl-two"><button type="button" data-ap="add">${ICON.docPlus}<span>Add notes</span></button>
          <button type="button" class="green" data-ap="sample">${ICON.leaf}<span>Use sample</span></button></div>
        <p class="apl-safe">${ICON.lock}<span>Notes, pasted text and scanned pages are understood in this browser.</span></p>
      </article>
      <article class="acard apl-card">
        ${section(2, "Set the finish line")}
        <input class="apl-input" data-ap="title" placeholder="Exam name" value="${esc(form.examTitle)}" aria-label="Exam name">
        <label class="apl-row"><span>Exam date</span><span class="fg-dt"><input type="date" data-ap="date" min="${D.today()}" value="${form.examDate}"><input type="time" data-ap="time" value="${form.examTime}"></span></label>
        <div class="apl-row"><span data-ap-out>${form.minutes} focused minutes per day</span>
          <span class="stepper"><button type="button" data-ap-step="-1" aria-label="Less">−</button><i></i><button type="button" data-ap-step="1" aria-label="More">+</button></span></div>
      </article>
      <article class="acard apl-card">
        <h3 class="apl-h">${ICON.seal}<span>What SESSION will create</span></h3>
        <p class="apl-promise">${ICON.map}<span>A source-grounded topic map</span></p>
        <p class="apl-promise">${ICON.checklist}<span>Daily tasks with a reason for their order</span></p>
        <p class="apl-promise">${ICON.stack}<span>Adaptive recall cards and an exam event</span></p>
      </article>
      ${form.notice ? `<p class="apl-notice">${ICON.info}<span>${esc(form.notice)}</span></p>` : ""}
      <button class="apl-build" type="button" data-ap="build" ${canBuild() ? "" : "disabled"}>${ICON.sparkles}<span>Build my Autopilot plan</span></button>`;
  }

  function result(p) {
    const r = readiness(p);
    const next = nextTask(p);
    const good = r >= 70;
    const cards = D.cards.all();
    const C = 2 * Math.PI * 38;
    return `
      <article class="lum apl-ready" style="--acc:${good ? "#30d158" : "#8f67c7"};--lr:25px">
        <div class="apl-ready-top">
          <span class="apl-ring"><svg viewBox="0 0 86 86" aria-hidden="true"><defs><linearGradient id="apg" x1="0" x2="1"><stop offset="0" stop-color="#684896"/><stop offset=".5" stop-color="#8f67c7"/><stop offset="1" stop-color="#4d3071"/></linearGradient></defs>
            <circle cx="43" cy="43" r="38" class="bg"/><circle cx="43" cy="43" r="38" class="fg" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - r / 100)}"/></svg><b>${r}%</b></span>
          <div><p class="apl-caps">Exam readiness</p><h3>${esc(p.examTitle)}</h3><p class="muted small">${esc(countdown(p))}</p></div></div>
        <span class="apl-bar ${good ? "good" : ""}"><i style="width:${r}%"></i></span>
        <p class="apl-fine">Readiness grows from completed plan tasks and reviewed recall cards — never from time spent inside the app.</p>
      </article>
      ${next ? `<article class="acard apl-card">
          <p class="apl-caps c-orange-t">Why this is next</p><h3 class="apl-next">${esc(next.title)}</h3>
          <p class="muted">${esc(reasonFor(next, p))}</p>
          <button class="apl-grad" type="button" data-ap-ten="${next.id}">${ICON.bolt}<span>I only have 10 minutes</span></button></article>`
        : `<article class="acard apl-card apl-done">${ICON.check}<b>Every planned task is complete. Review due cards before the exam.</b></article>`}
      <article class="acard apl-card">
        <h3 class="apl-h big">${ICON.map}<span>Topic Map</span></h3>
        ${p.topics.map((t, i) => {
          const reviewed = (cards.find((c) => c.id === p.cardIds[i])?.reviewCount || 0) > 0;
          return `<div class="apl-topic"><span class="n">${i + 1}</span><div><b>${esc(t.title)}</b><small>${esc(t.keyPoint)}</small></div>${reviewed ? `<span class="ok">${ICON.check}</span>` : ""}</div>`;
        }).join("")}
      </article>
      <div class="apl-two"><button type="button" data-ap="review">${ICON.stack}<span>Review cards</span></button>
        <button type="button" data-ap="new">${ICON.plus}<span>New plan</span></button></div>`;
  }

  const page = openPage({
    title: "Autopilot",
    back: "Home",
    render(body) {
      body.innerHTML = `<div class="ap-wrap autop">
        <div class="ap-head"><p class="caps-mist">${ICON.map}<span>Study Autopilot</span></p>
          <h2 class="big-title sm rounded-t">${plan && !building ? "Your study system is connected" : "One file. One exam. A complete plan."}</h2>
          <p class="muted">SESSION reads material in this browser, finds the key ideas, and connects them to Tasks, Cards, Calendar, and Focus.</p></div>
        ${plan && !building ? result(plan) : builder()}
      </div>`;
    },
  });
  page.page.addEventListener("page-refresh", () => {
    // a note written for the plan is picked straight away
    if (building && !form.noteId) form.noteId = materials()[0]?.id || null;
    page.rerender();
  });

  const refreshBuild = () => { const b = page.body.querySelector('[data-ap="build"]'); if (b) b.disabled = !canBuild(); };
  page.body.addEventListener("input", (e) => {
    const k = e.target.dataset.ap;
    if (k === "title") { form.examTitle = e.target.value; refreshBuild(); }
    if (k === "date") form.examDate = e.target.value || form.examDate;
    if (k === "time") form.examTime = e.target.value || form.examTime;
  });
  page.body.addEventListener("change", (e) => {
    const k = e.target.dataset.ap;
    if (k === "subject") { form.subject = e.target.value; form.noteId = null; page.rerender(); }
    if (k === "note") { form.noteId = e.target.value || null; if (!form.examTitle && form.noteId) form.examTitle = `${form.subject} Exam`; page.rerender(); }
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.apStep) {
      form.minutes = Math.min(120, Math.max(10, form.minutes + 10 * Number(b.dataset.apStep)));
      page.body.querySelector("[data-ap-out]").textContent = `${form.minutes} focused minutes per day`;
      haptic(6);
      return;
    }
    if (b.dataset.apTen) { const t = D.tasks.all().find((x) => x.id === b.dataset.apTen); if (t) tenMinutes(t); return; }
    switch (b.dataset.ap) {
      case "add": openNoteEditor(null, { title: "", body: "", subject: form.subject }); break;
      case "sample": {
        form.subject = D.allSubjects().find((s) => s.name === "Physics")?.name || form.subject;
        form.examTitle = "Forces and Motion Exam";
        let note = D.library.all().find((n) => n.title === "Included Physics Lesson");
        if (!note) note = D.library.add({ id: D.uid(), title: "Included Physics Lesson", subject: form.subject, text: `Included Physics Lesson\n${SAMPLE_LESSON}`, created: D.today(), updated: D.today(), updatedAt: new Date().toISOString() });
        form.noteId = note.id;
        haptic(15);
        page.rerender();
        break;
      }
      case "build": {
        const note = materials().find((n) => n.id === form.noteId);
        if (!note || !form.examTitle.trim()) return;
        const big = note.text.length > 15000;
        plan = buildPlan({ subject: form.subject, note, examTitle: form.examTitle.trim(), examDate: form.examDate, examTime: form.examTime, minutes: form.minutes });
        form.notice = big ? "SESSION used the first readable section of this large file." : "";
        building = false;
        haptic(25);
        page.rerender();
        page.body.scrollTop = 0;
        break;
      }
      case "review": openCards(plan.subject); break;
      case "new":
        building = true; form.noteId = null; form.examTitle = ""; form.examDate = D.dayString(7); form.notice = "";
        page.rerender();
        break;
    }
  });
  return page;
}

// ======================================================================
// On Home (the app's StudyAutopilotHomeCard)
// ======================================================================
// on Home: a small square widget, how ready you are and what's next (StudyAutopilotHomeCard)
export function autopilotCardHtml() {
  const plan = currentPlan();
  if (!plan) {
    return `<button class="acard lum hw hw-square apl-sq" style="--acc:#ccd1fa" type="button" data-autopilot="open" aria-label="Study Autopilot. Turn one file into a topic map, daily tasks, recall cards and an exam, in this browser. Builds a plan from a file">
      <span class="hw-label" style="--hc:#ccd1fa">${ICON.map}<span>Study Autopilot</span></span>
      <span class="apl-sq-ico">${ICON.doc}</span>
      <span class="apl-sq-text"><b>Turn one file into a study plan</b><small class="mist">Build from a file</small></span></button>`;
  }
  const r = readiness(plan);
  const next = nextTask(plan);
  const C = 2 * Math.PI * 24;
  const line = next ? `Next: ${next.title}` : "Plan complete";
  return `<button class="acard lum hw hw-square apl-sq" style="--acc:#ccd1fa" type="button" data-autopilot="open" aria-label="Study Autopilot, ${esc(plan.examTitle)}. ${r} percent ready. ${esc(line)}. Opens the plan">
    <span class="hw-label" style="--hc:#ccd1fa">${ICON.map}<span>Study Autopilot</span></span>
    <span class="apl-ring ${r >= 70 ? "good" : ""}"><svg viewBox="0 0 54 54" aria-hidden="true"><circle class="ar-bg" cx="27" cy="27" r="24"/><circle class="ar-fg" cx="27" cy="27" r="24" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - r / 100)}"/></svg><b>${r}%</b></span>
    <span class="apl-sq-text"><b>${esc(plan.examTitle)}</b><small>${esc(line)}</small></span></button>`;
}

export function handleAutopilotTap(t) {
  if (t.dataset.autopilot === "open") { openAutopilot({ planId: currentPlan()?.id }); return true; }
  if (t.dataset.autopilotTen) { const task = D.tasks.all().find((x) => x.id === t.dataset.autopilotTen); if (task) tenMinutes(task); return true; }
  return false;
}
