// The Learning Lab from the app (LearningLab.swift): Teach Back Studio and
// Exam Rescue, with the same checks, copy and results. Everything is saved
// in this browser, like the rest of SESSION.
import * as D from "./data.js";
import { esc, haptic, openPage } from "./ui.js";
import { toast } from "./tabs.js";

const subjectOptions = (selected) => D.allSubjects()
  .map((s) => `<option ${s.name === selected ? "selected" : ""}>${esc(s.name)}</option>`).join("");

// ======================================================================
// Teach Back Studio: explain a topic without notes, and the structure of the
// explanation is checked (TeachBackStudioView)
// ======================================================================
const ATTEMPTS = "session.teachBacks";

function checksFor(text) {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean).length;
  const any = (list) => list.some((p) => lower.includes(p));
  return [
    { title: "Clear foundation", prompt: "Explain the core idea in at least 35 words, using your own language.", passed: words >= 35 },
    { title: "Why it works", prompt: "Add a because, therefore, cause, or consequence.", passed: any(["because", "therefore", "so that", "causes", "leads to", "as a result"]) },
    { title: "Concrete example", prompt: "Use an example, case, image, or worked step.", passed: any(["for example", "for instance", "such as", "imagine", "e.g.", "example:"]) },
    { title: "Meaningful connection", prompt: "Compare it with another idea or explain what it connects to.", passed: any(["similar", "different", "unlike", "connect", "related", "compared", "whereas"]) },
  ];
}

export function openTeachBack(subject = D.allSubjects()[0]?.name || "") {
  const s = { subject, topic: "", text: "", checked: false, card: true, task: true, saved: "" };
  const ring = (score, color) => {
    const c = 2 * Math.PI * 26;
    return `<svg class="tb-ring" viewBox="0 0 62 62" aria-hidden="true"><circle cx="31" cy="31" r="26" class="track"/><circle cx="31" cy="31" r="26" class="fill" style="stroke:${color};stroke-dasharray:${c};stroke-dashoffset:${c * (1 - score / 100)}"/></svg>`;
  };

  function result() {
    if (!s.checked) return "";
    const checks = checksFor(s.text.trim());
    const score = checks.filter((c) => c.passed).length * 25;
    const color = score >= 75 ? "#30d158" : "#ff9f0a";
    return `<article class="acard lab-card tb-result">
      <div class="tb-head"><div><p class="tab-caps small" style="--tc:${color}">Understanding signal</p>
        <h3>${score === 100 ? "Ready to retrieve" : score >= 75 ? "Almost solid" : "Useful gaps found"}</h3></div>
        <div class="tb-score">${ring(score, color)}<b>${score}%</b></div></div>
      ${checks.map((c) => `<div class="tb-check ${c.passed ? "ok" : ""}"><span aria-hidden="true">${c.passed ? "✓" : "+"}</span>
        <div><b>${c.title}</b><small>${c.passed ? "Present in your explanation." : c.prompt}</small></div></div>`).join("")}
      <label class="tog"><span>Create a memory card</span><input type="checkbox" role="switch" data-tb="card" ${s.card ? "checked" : ""}><i></i></label>
      <label class="tog"><span>Schedule weak points for tomorrow</span><input type="checkbox" role="switch" data-tb="task" ${s.task ? "checked" : ""}><i></i></label>
      <button class="lab-save" type="button" data-tb-save ${s.saved ? "disabled" : ""}>Save to my learning system</button>
      ${s.saved ? `<p class="lab-done">✓ ${esc(s.saved)}</p><button class="lab-again" type="button" data-tb-reset>Start another teach-back</button>` : ""}
    </article>`;
  }

  function recent() {
    const items = D.store.get(ATTEMPTS, []).slice(-3).reverse();
    if (!items.length) return "";
    return `<article class="acard lab-card"><p class="tab-caps small" style="--tc:rgba(255,255,255,.55)">Recent teach-backs</p>
      ${items.map((a) => `<div class="tb-recent"><div><b>${esc(a.topic)}</b><small>${D.niceDate(a.day)}</small></div>
        <em style="color:${a.score >= 75 ? "#30d158" : "#ff9f0a"}">${a.score}%</em></div>`).join("")}</article>`;
  }

  const page = openPage({
    title: "Teach Back", back: "Back", className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap lab-page">
        <header class="lab-head"><p class="tab-caps" style="--tc:#ccd1fa">Teach back studio</p>
          <h2 class="big-title" tabindex="-1">If you can teach it, you know it</h2>
          <p class="lab-lead">Explain a topic without notes. SESSION checks the structure of your explanation and turns weak spots into tomorrow's practice.</p></header>
        <article class="acard lab-card">
          <label class="lab-field"><span>Subject</span><select data-tb="subject">${subjectOptions(s.subject)}</select></label>
          <input class="lab-input" data-tb="topic" placeholder="Topic, e.g. Newton’s first law" value="${esc(s.topic)}" autocapitalize="sentences">
          <p class="lab-label">Teach it to a curious 12-year-old</p>
          <textarea class="lab-text" data-tb="text" rows="7" placeholder="Start with the big idea. Then explain why it works, give an example, and connect it to something familiar.">${esc(s.text)}</textarea>
          <button class="lab-primary" type="button" data-tb-check ${s.topic.trim() && s.text.trim() ? "" : "disabled"}>Check my explanation</button>
        </article>
        <div class="tb-result-host">${result()}</div>
        ${recent()}
      </div>`;
    },
  });

  const redrawResult = () => { page.body.querySelector(".tb-result-host").innerHTML = result(); };
  page.body.addEventListener("input", (e) => {
    const k = e.target.dataset.tb;
    if (k === "topic") s.topic = e.target.value;
    if (k === "text") { s.text = e.target.value; if (s.checked && !s.saved) redrawResult(); }
    const btn = page.body.querySelector("[data-tb-check]");
    if (btn) btn.disabled = !(s.topic.trim() && s.text.trim());
  });
  page.body.addEventListener("change", (e) => {
    const k = e.target.dataset.tb;
    if (k === "subject") s.subject = e.target.value;
    if (k === "card") s.card = e.target.checked;
    if (k === "task") s.task = e.target.checked;
  });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tbCheck !== undefined) { s.checked = true; haptic(); redrawResult(); page.body.querySelector(".tb-result")?.scrollIntoView({ behavior: "smooth", block: "start" }); }
    if (b.dataset.tbSave !== undefined) save();
    if (b.dataset.tbReset !== undefined) {
      Object.assign(s, { topic: "", text: "", checked: false, card: true, task: true, saved: "" });
      page.rerender();
      page.body.querySelector("[data-tb=topic]")?.focus();
    }
  });

  function save() {
    const topic = s.topic.trim();
    const text = s.text.trim();
    if (!topic || !text || s.saved) return;
    const checks = checksFor(text);
    const score = checks.filter((c) => c.passed).length * 25;
    const missing = checks.filter((c) => !c.passed).map((c) => c.prompt);
    const gaps = missing.length ? missing.map((m) => `• ${m}`).join("\n") : "No structural gaps detected.";
    const note = D.addToLibrary(`Teach Back: ${topic}`, [`TEACH BACK: ${topic}`, `Score: ${score}%`, "My explanation:", ...text.split("\n"), "Next improvements:", ...gaps.split("\n")], s.subject);
    D.library.update(note.id, { file: true });
    D.store.set(ATTEMPTS, [...D.store.get(ATTEMPTS, []), { topic, score, day: D.today(), subject: s.subject, missing }].slice(-20));
    if (s.card) D.cards.add({ id: D.uid(), question: `Teach ${topic} without notes.`, answer: text, context: text, topic, subject: s.subject, due: D.today(), interval: 0 });
    const task = s.task && missing.length;
    if (task) D.tasks.add({ id: D.uid(), title: `Strengthen teach-back: ${topic}`, subject: s.subject, due: D.dayString(1), time: "18:00", done: false, minutes: 15 });
    s.saved = `Saved as a note${s.card ? ", memory card" : ""}${task ? ", and follow-up task" : ""}.`;
    haptic(30);
    redrawResult();
  }
  return page;
}

// ======================================================================
// Exam Rescue: an exam that is close, turned into a short sequence of
// useful study blocks before it (ExamRescueView)
// ======================================================================
const PHASES = ["Build the foundation", "Active recall", "Practice under pressure", "Repair mistakes", "Teach it simply", "Mixed review", "Calm final recap"];
const TASK_PHASES = ["Foundation", "Active recall", "Practice", "Mistake repair", "Teach it", "Mixed review", "Final recap"];

export function openExamRescue() {
  const tomorrow = new Date(Date.now() + 86400000);
  const local = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const s = { title: "", subject: D.allSubjects()[0]?.name || "", when: local(tomorrow), topics: "" };

  const examDate = () => new Date(s.when);
  const daysLeft = () => {
    const a = new Date(); a.setHours(0, 0, 0, 0);
    const b = examDate(); b.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((b - a) / 86400000));
  };
  const topicList = () => s.topics.split(/[,\n]/).map((t) => t.trim()).filter(Boolean);
  const blockCount = () => { const want = Math.min(Math.max(topicList().length, 3), 6); return daysLeft() <= 1 ? Math.min(want, 5) : want; };
  const blockMinutes = () => (daysLeft() <= 1 ? 25 : 30);
  function blockDate(i) {
    const now = new Date();
    if (daysLeft() <= 1) {
      const proposed = new Date(now.getTime() + (i + 1) * 45 * 60000);
      const latest = new Date(examDate().getTime() - 30 * 60000);
      return latest > now ? (proposed < latest ? proposed : latest) : new Date(now.getTime() + 5 * 60000);
    }
    const d = new Date(now);
    d.setDate(d.getDate() + Math.floor(i / 2));
    d.setHours(i % 2 === 0 ? 16 : 18, 0, 0, 0);
    return d;
  }
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const hm = (d) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  function dateLabel(i) {
    const d = blockDate(i);
    const k = dayKey(d);
    const day = k === D.today() ? "Today" : k === D.dayString(1) ? "Tomorrow" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `${day} · ${hm(d)}`;
  }
  const sequence = () => `<div class="er-head"><b>⚡ Your urgent rescue sequence</b><em>${daysLeft() <= 1 ? "NEXT 24H" : `${daysLeft()} DAYS`}</em></div>
    ${Array.from({ length: blockCount() }, (_, i) => `<div class="er-block"><span>${i + 1}</span><div><b>${PHASES[i % PHASES.length]}</b><small>${dateLabel(i)}</small></div></div>`).join("")}`;
  const ready = () => s.title.trim() && s.topics.trim();

  const page = openPage({
    title: "Exam Rescue", back: "Back", className: "rounded",
    render(body) {
      body.innerHTML = `<div class="ap-wrap lab-page">
        <header class="lab-head"><p class="tab-caps" style="--tc:#ff9f0a">Exam rescue</p>
          <h2 class="big-title" tabindex="-1">Make the time you have count</h2>
          <p class="lab-lead">Built for an exam that is close. SESSION turns the next few hours into a short sequence of useful actions.</p></header>
        <article class="acard lab-card">
          <input class="lab-input" data-er="title" placeholder="Exam name" value="${esc(s.title)}">
          <label class="lab-field"><span>Subject</span><select data-er="subject">${subjectOptions(s.subject)}</select></label>
          <label class="lab-field"><span>Exam date</span><input type="datetime-local" data-er="when" value="${s.when}" min="${local(new Date())}"></label>
        </article>
        <article class="acard lab-card">
          <h3 class="lab-h3">What must you cover?</h3>
          <p class="lab-sub">Add the most important topics separated by commas. SESSION will prioritize them into urgent study blocks.</p>
          <textarea class="lab-text" data-er="topics" rows="4">${esc(s.topics)}</textarea>
        </article>
        <article class="acard lab-card er-seq">${sequence()}</article>
        <button class="er-go" type="button" data-er-go ${ready() ? "" : "disabled"}>⚡ Create my Rescue Plan</button>
      </div>`;
    },
  });

  const refresh = () => {
    page.body.querySelector(".er-seq").innerHTML = sequence();
    page.body.querySelector("[data-er-go]").disabled = !ready();
  };
  page.body.addEventListener("input", (e) => {
    const k = e.target.dataset.er;
    if (!k) return;
    s[k] = e.target.value;
    refresh();
  });
  page.body.addEventListener("click", (e) => {
    if (!e.target.closest("[data-er-go]") || !ready()) return;
    const title = s.title.trim();
    const topics = topicList();
    const tasks = Array.from({ length: blockCount() }, (_, i) => {
      const d = blockDate(i);
      return { id: D.uid(), title: `${title} · ${TASK_PHASES[i % TASK_PHASES.length]}: ${topics[i % topics.length]}`, subject: s.subject, due: dayKey(d), time: hm(d), done: false, minutes: blockMinutes(), priority: "high" };
    });
    tasks.forEach((t) => D.tasks.add(t));
    const when = examDate().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const note = D.addToLibrary(`Exam Rescue: ${title}`, [`EXAM RESCUE: ${title}`, `Exam: ${when}`, "PRIORITY TOPICS", ...topics.map((t, i) => `${i + 1}. ${t}`), "RESCUE SEQUENCE", ...tasks.map((t, i) => `Block ${i + 1}: ${t.title}`)], s.subject);
    D.library.update(note.id, { file: true });
    haptic(30);
    toast(`Your ${tasks.length}-block rescue sequence is ready. It is scheduled before the exam and saved with your ${s.subject} materials.`);
    page.close();
  });
  return page;
}
