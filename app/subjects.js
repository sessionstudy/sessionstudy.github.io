// Subjects, like the app's SubjectsCard, SubjectWorkspaceView and
// SubjectEditorView: every subject with its colour and icon, one workspace per
// subject (best next action, quick actions, materials, current work, practice
// tests), and an editor for the icon and colour.
import * as D from "./data.js";
import { esc, plural, haptic, openPage } from "./ui.js";
import { SELECTABLE, symbolSvg, subjectStyle, setSubjectStyle, suggestIcon, isBuiltIn } from "./look.js";
import { openReview, openCardComposer } from "./review.js";
import { openTaskComposer, openPlanner, toggleTask, focusOn, taskKind } from "./planner.js";
import { openNoteEditor } from "./notes.js";

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  docPlus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21H11"/><path d="M14 3l5 5h-5z"/><path d="M17 14v7M13.5 17.5h7"/></svg>',
  palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><g class="cut"><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="14.5" cy="7" r="1.2"/></g></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 12l1.5 1.5 2.5-3M3.5 17.5l1.5 1.5 2.5-3"/></svg>',
  cards: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="7" width="13" height="14" rx="2.5" transform="rotate(-8 9.5 14)"/><rect x="8" y="3" width="13" height="14" rx="2.5"/></svg>',
  checked: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 6.5h9M11 12h9M11 17.5h9"/><rect x="3" y="4.5" width="4.5" height="4.5" rx="1"/><rect x="3" y="10" width="4.5" height="4.5" rx="1"/><rect x="3" y="15.5" width="4.5" height="4.5" rx="1"/></svg>',
  timer: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13V9M9.5 2.5h5"/></svg>',
  folder: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M3 6.5A2.5 2.5 0 0 1 5.5 4h4l2 2.5h7A2.5 2.5 0 0 1 21 9v8.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/></svg>',
  sparkles: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M10 3l1.6 5.4L17 10l-5.4 1.6L10 17l-1.6-5.4L3 10l5.4-1.6z"/><path class="f" d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/></svg>',
  scope: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/></svg>',
  plusCircle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M12 7.5v9M7.5 12h9"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>',
  circle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>',
  doc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V8z"/><path d="M14 3v5h5M8.5 13h7M8.5 16.5h5"/></svg>',
  exam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3H7.5A2.5 2.5 0 0 0 5 5.5v13A2.5 2.5 0 0 0 7.5 21H11"/><path d="M14 3l5 5h-5z"/><circle cx="16" cy="16" r="3.5"/><path d="m18.5 18.5 2.5 2.5"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v7A2.5 2.5 0 0 0 6.5 16H8"/></svg>',
};

const same = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
export const practiceExams = (subject) => D.store.get("session.exams", []).filter((x) => !subject || same(x.subject, subject)).sort((a, b) => (b.created || "").localeCompare(a.created || ""));

function counts(name) {
  return {
    tasks: D.tasks.all().filter((t) => same(t.subject, name) && !t.done && !t.archivedAt).length,
    due: D.cards.all().filter((c) => same(c.subject, name) && c.due <= D.today()).length,
    exams: practiceExams(name).length,
    files: D.library.all().filter((n) => same(n.subject, name)).length,
  };
}

// ---------- the Subjects card on Home ----------
export function subjectsCardHtml() {
  const subjects = D.allSubjects();
  const open = D.store.get("session.homeSubjectsOpen", false);
  const toDo = subjects.reduce((sum, s) => { const n = counts(s.name); return sum + n.tasks + n.due; }, 0);
  const line = `${subjects.length} subject${subjects.length === 1 ? "" : "s"}${toDo ? ` · ${toDo} to do` : ""}`;
  // closed, the widget shows the subjects at a glance; the arrow opens the list (SubjectsCard in the app)
  return `<article class="acard lum hw sj-card ${open ? "open" : ""}" style="--acc:#ccd1fa">
    <button class="sj-head" type="button" data-sj="toggle" aria-expanded="${open}" aria-label="Subjects. ${line}">
      <span class="sj-headtext"><b class="sj-title">Subjects</b><small>${line}</small>
        <span class="sj-strip" aria-hidden="true">${subjects.slice(0, 8).map((s) => {
          const { color, icon } = subjectStyle(s.name);
          return `<i style="--c:${color}">${symbolSvg(icon)}</i>`;
        }).join("")}${subjects.length > 8 ? `<i class="more">+${subjects.length - 8}</i>` : ""}</span></span>
      <span class="sj-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></span>
    </button>
    <div class="sj-body"><div class="sj-inner">
    <div class="sj-list">${subjects.map((s) => {
      const { color, icon } = subjectStyle(s.name);
      const n = counts(s.name);
      const active = n.tasks + n.due;
      const files = D.library.all().filter((x) => same(x.subject, s.name)).slice(-2).reverse().map((x) => x.title);
      const line = active ? `${n.tasks} tasks · ${n.due} reviews · ${n.exams} tests · ${n.files} files`
        : n.exams ? `${n.exams} saved practice test${n.exams === 1 ? "" : "s"} · ${n.files} files`
        : files.length ? files.join(" · ") : "Ready for your first material";
      return `<div class="sj-row" style="--c:${color}">
        <i class="sj-bar"></i>
        <button class="sj-open" type="button" data-sj-open="${esc(s.name)}">
          <span class="sj-ico">${symbolSvg(icon)}</span>
          <span class="sj-text"><b>${esc(s.name)}${active ? `<em>${active}</em>` : ""}</b><small class="${active || n.exams || files.length ? "" : "dim"}">${esc(line)}</small></span>${ICON.chev}</button>
        <button class="sj-up" type="button" data-sj-up="${esc(s.name)}" aria-label="Upload to ${esc(s.name)}">${ICON.docPlus}</button>
        <button class="sj-pal" type="button" data-sj-edit="${esc(s.name)}" aria-label="Customize ${esc(s.name)} icon and color">${ICON.palette}</button>
      </div>`;
    }).join("")}</div>
    <button class="sj-add" type="button" data-sj="add" aria-label="Add a custom subject">${ICON.plus}<span>Add a subject</span></button>
    </div></div></article>`;
}

// taps on the Subjects card (Home hands them here)
export function handleSubjectTap(t) {
  const d = t.dataset;
  if (d.sj === "toggle") {
    const card = t.closest(".sj-card");
    const open = !card.classList.contains("open");
    card.classList.toggle("open", open);
    t.setAttribute("aria-expanded", String(open));
    D.store.set("session.homeSubjectsOpen", open);
    return true;
  }
  if (d.sj === "add") { openSubjectEditor(null); return true; }
  if (d.sjOpen) { openSubjectWorkspace(d.sjOpen); return true; }
  if (d.sjUp) { addMaterial(d.sjUp); return true; }
  if (d.sjEdit) { openSubjectEditor(d.sjEdit); return true; }
  return false;
}

// "Upload" on the web: a note for this subject (type, paste or Scan Text)
const addMaterial = (name) => openNoteEditor(null, { title: "", body: "", subject: name });

// ======================================================================
// One subject's workspace
// ======================================================================
export function openSubjectWorkspace(name) {
  const page = openPage({
    title: name,
    back: "Home",
    render(body) {
      const { color, icon } = subjectStyle(name);
      const tasks = D.tasks.all().filter((t) => same(t.subject, name) && !t.done && !t.archivedAt).sort((a, b) => `${a.due}T${a.time || "18:00"}`.localeCompare(`${b.due}T${b.time || "18:00"}`));
      const due = D.cards.all().filter((c) => same(c.subject, name) && c.due <= D.today());
      const materials = D.library.all().filter((n) => same(n.subject, name)).slice().reverse();
      const exams = practiceExams(name);
      const focused = Math.round(D.log.all().filter((e) => same(e.subject, name)).reduce((s, e) => s + (e.seconds || 0), 0) / 60);
      const next = tasks[0];
      const when = (t) => `${D.toDate(t.due).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} at ${t.time || "18:00"}`;

      const best = due.length
        ? `<article class="acard sw-best"><p class="caps-mist">${ICON.sparkles}<span>Best next action</span></p>
            <h3>Strengthen what you already learned</h3>
            <p class="muted">${due.length} ${esc(name)} memory card${due.length === 1 ? " is" : "s are"} ready for active recall.</p>
            <button class="btn grad wide" type="button" data-sw="review">${ICON.play}<span>Start review</span></button></article>`
        : next
          ? `<article class="acard sw-best"><p class="caps-mist">${ICON.scope}<span>Best next action</span></p>
              <h3>${esc(next.title)}</h3><p class="muted">${next.minutes || 25} minutes · due ${esc(when(next))}</p>
              <button class="btn grad wide" type="button" data-sw-focus="${next.id}">${ICON.timer}<span>Focus on this</span></button></article>`
          : `<article class="acard sw-best"><p class="caps-mist">${ICON.plusCircle}<span>Ready for a new step</span></p>
              <h3>Nothing is waiting in ${esc(name)}</h3><p class="muted">Add one small, specific task so Session can guide your next focus block.</p>
              <button class="btn grad wide" type="button" data-sw="task">${ICON.plus}<span>Add a next step</span></button></article>`;

      body.innerHTML = `<div class="ap-wrap sw" style="--c:${color}">
        <div class="sw-head"><span class="wsp-ico">${symbolSvg(icon)}</span>
          <div><p class="caps-mist"><span>Subject workspace</span></p><h2>${esc(name)}</h2><p class="muted small">Tasks, recall and materials in one place</p></div></div>
        <div class="sw-grid">
          <div class="sw-metric">${ICON.checklist}<b>${tasks.length}</b><span>Open tasks</span></div>
          <div class="sw-metric m-lav">${ICON.cards}<b>${due.length}</b><span>Reviews due</span></div>
          <div class="sw-metric m-mist">${ICON.checked}<b>${exams.length}</b><span>Practice tests</span></div>
          <div class="sw-metric m-green">${ICON.timer}<b>${focused}m</b><span>Focused</span></div></div>
        <article class="acard sw-mat"><div class="sw-h"><h3>Materials${materials.length ? `<em>${materials.length}</em>` : ""}</h3>
            <button class="sw-link" type="button" data-sw="upload">${ICON.docPlus}<span>Upload</span></button></div>
          ${materials.length ? materials.slice(0, 4).map((m) => `<button class="sw-file" type="button" data-sw-note="${m.id}">${ICON.doc}<span><b>${esc(m.title)}</b><small>${esc(D.niceDate(m.updated || m.created || D.today()))}${m.summary ? ` · ${esc(m.summary)}` : ""}</small></span>${ICON.chev}</button>`).join("")
            + (materials.length > 4 ? `<button class="sw-link" type="button" data-sw="materials">See all ${materials.length}</button>` : "")
            : `<p class="muted">Nothing here yet. Upload notes or scan a page for ${esc(name)} and they’ll stay here, ready for the Coach and your warm-ups.</p>`}</article>
        ${best}
        <h3 class="sw-sec">Quick actions</h3>
        <div class="sw-actions">
          <button type="button" data-sw="task">${ICON.checklist}<span>Add task</span></button>
          <button type="button" data-sw="card" class="a-lav">${ICON.cards}<span>New card</span></button>
          <button type="button" data-sw="upload" class="a-mist">${ICON.docPlus}<span>Upload</span></button>
          <button type="button" data-sw="materials">${ICON.folder}<span>All materials</span></button>
          <button type="button" data-sw="exams" class="a-mist">${ICON.checked}<span>Practice tests</span></button></div>
        ${tasks.length ? `<article class="acard sw-work"><div class="sw-h"><h3>Current work</h3><button class="sw-link" type="button" data-sw="planner">Open planner</button></div>
          ${tasks.slice(0, 4).map((t) => `<div class="sw-task"><button class="sw-tick" type="button" data-sw-toggle="${t.id}" aria-label="Mark complete">${ICON.circle}</button>
            <span><b>${esc(t.title)}</b><small>${t.minutes || 25} min · ${esc(when(t))}</small></span>
            <button class="sw-play" type="button" data-sw-focus="${t.id}" aria-label="Focus on ${esc(t.title)}">${ICON.play}</button></div>`).join("")}</article>` : ""}
        ${exams.length ? `<article class="acard sw-work"><div class="sw-h"><div><h3>Practice tests</h3><p class="muted small">Created by Study Coach from your materials</p></div>
            <button class="sw-link" type="button" data-sw="exams">See all</button></div>
          ${exams.slice(0, 2).map((x) => `<button class="sw-file" type="button" data-sw-exam="${x.id}">${ICON.exam}<span><b>${esc(x.title)}</b><small>${esc(new Date(x.created).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }))}</small></span>${ICON.chev}</button>`).join("")}</article>` : ""}
      </div>`;
    },
  });
  page.page.addEventListener("page-refresh", () => page.rerender());
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    const d = t.dataset;
    if (d.swFocus) { const task = D.tasks.all().find((x) => x.id === d.swFocus); if (task) focusOn(task); return; }
    if (d.swToggle) { toggleTask(d.swToggle); page.rerender(); return; }
    if (d.swNote) { openNoteEditor(d.swNote); return; }
    if (d.swExam) { openSavedExam(d.swExam); return; }
    switch (d.sw) {
      case "review": openReview({ subject: name }); break;
      case "task": openTaskComposer({ subject: name, onSave: () => page.rerender() }); break;
      case "card": openCardComposer(name, () => page.rerender()); break;
      case "upload": addMaterial(name); break;
      case "materials": openMaterials(name); break;
      case "exams": openExamLibrary(name); break;
      case "planner": openPlanner({ back: name }); break;
    }
  });
  return page;
}

function openMaterials(name) {
  const page = openPage({
    title: "Materials",
    back: name,
    render(body) {
      const materials = D.library.all().filter((n) => same(n.subject, name)).slice().reverse();
      body.innerHTML = `<div class="ap-wrap sw" style="--c:${subjectStyle(name).color}">
        <button class="btn grad wide" type="button" data-mt="upload">${ICON.docPlus}<span>Upload to ${esc(name)}</span></button>
        ${materials.length ? `<article class="acard sw-work">${materials.map((m) => `<div class="sw-filerow"><button class="sw-file" type="button" data-mt-open="${m.id}">${ICON.doc}<span><b>${esc(m.title)}</b><small>${esc(D.niceDate(m.updated || m.created || D.today()))}${m.summary ? ` · ${esc(m.summary)}` : ""}</small></span></button>
          <button class="sw-del" type="button" data-mt-del="${m.id}" aria-label="Delete ${esc(m.title)}">${ICON.trash}</button></div>`).join("")}</article>`
          : `<p class="muted center">No materials for ${esc(name)} yet.</p>`}</div>`;
    },
  });
  page.page.addEventListener("page-refresh", () => page.rerender());
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.mt === "upload") addMaterial(name);
    if (t.dataset.mtOpen) openNoteEditor(t.dataset.mtOpen);
    if (t.dataset.mtDel && confirm("Delete this material? Its cards stay.")) { D.library.remove(t.dataset.mtDel); page.rerender(); }
  });
}

function openExamLibrary(name) {
  const { color, icon } = subjectStyle(name);
  const page = openPage({
    title: "Practice Tests",
    back: name,
    render(body) {
      const exams = practiceExams(name);
      body.innerHTML = `<div class="ap-wrap sw" style="--c:${color}">
        <div class="ap-head"><p class="caps-mist">${ICON.checked}<span>Practice library</span></p><h2 class="big-title sm">${esc(name)} Practice Tests</h2>
          <p class="muted">Every practice test created by Study Coach is saved here automatically.</p></div>
        ${exams.length ? exams.map((x) => `<div class="sw-filerow card"><button class="sw-file" type="button" data-ex-open="${x.id}">${ICON.exam}<span><b>${esc(x.title)}</b><small>${esc(new Date(x.created).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }))}</small></span></button>
            <button class="sw-del" type="button" data-ex-del="${x.id}" aria-label="Delete test">${ICON.trash}</button></div>`).join("")
          : `<article class="acard sw-empty"><span class="wsp-ico">${symbolSvg(icon)}</span><b>No practice tests yet</b>
              <p class="muted small">Open Study Coach, choose a ${esc(name)} material, and ask for a practice exam.</p></article>`}</div>`;
    },
  });
  page.page.addEventListener("page-refresh", () => page.rerender());
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.exOpen) openSavedExam(t.dataset.exOpen);
    if (t.dataset.exDel && confirm("Delete this practice test?")) {
      D.store.set("session.exams", D.store.get("session.exams", []).filter((x) => x.id !== t.dataset.exDel));
      page.rerender();
    }
  });
}

function openSavedExam(id) {
  const exam = D.store.get("session.exams", []).find((x) => x.id === id);
  if (!exam) return;
  const { color, icon } = subjectStyle(exam.subject);
  const page = openPage({
    title: "Practice Test",
    back: "Back",
    action: { label: "Copy", run: async (api) => { try { await navigator.clipboard.writeText(exam.content); api.page.querySelector("[data-page-action]").textContent = "Copied"; haptic(15); } catch { /* not allowed */ } } },
    render(body) {
      body.innerHTML = `<div class="ap-wrap sw" style="--c:${color}">
        <div class="ap-head"><p class="caps-subject">${symbolSvg(icon)}<span>${esc((exam.subject || "General").toUpperCase())}</span></p>
          <h2 class="big-title sm">${esc(exam.title)}</h2>
          <p class="muted small">Created ${esc(new Date(exam.created).toLocaleString("en-US", { month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }))}</p>
          ${exam.source ? `<p class="muted small">📎 ${esc(exam.source)}</p>` : ""}</div>
        <article class="acard sw-exam">${esc(exam.content).replace(/\n/g, "<br>")}</article></div>`;
    },
  });
  return page;
}

// the Coach saves every practice exam, like the app does
export function savePracticeExam({ subject, title, source, questions, score }) {
  const content = questions.map((q, i) => `${i + 1}. ${q.question.replace("_____", "________")}\n   Answer: ${q.answer}`).join("\n\n")
    + (score ? `\n\nYour score: ${score}` : "");
  const exam = { id: D.uid(), subject: subject || "", title, source: source || "", content, created: new Date().toISOString() };
  D.store.set("session.exams", [exam, ...D.store.get("session.exams", [])].slice(0, 60));
  return exam;
}

// ======================================================================
// Add or customize a subject
// ======================================================================
const SWATCHES = ["#0a84ff", "#bf5af2", "#ff9f0a", "#30d158", "#ff375f", "#1fc29e", "#f2b829", "#5775ff", "#fa7366", "#b59ce3", "#64d2ff", "#ffd60a"];

export function openSubjectEditor(name) {
  const builtIn = name ? isBuiltIn(name) : false;
  const start = name ? subjectStyle(name) : { color: "#b59ce3", icon: "books.vertical.fill" };
  const st = { name: name || "", color: start.color, icon: start.icon, generated: false };
  const taken = (n) => D.allSubjects().some((s) => same(s.name, n) && !same(s.name, name));

  const page = openPage({
    title: name ? "Customize Subject" : "Add Subject",
    back: "Cancel",
    action: {
      label: "Save",
      run(api) {
        const clean = st.name.trim();
        if (!clean || taken(clean)) return;
        let final = name || clean;
        if (!name) { const added = D.addSubject(clean); if (!added) return; final = added.name; }
        else if (!builtIn && clean !== name) final = renameSubject(name, clean);
        setSubjectStyle(final, { color: st.color, icon: st.icon });
        haptic(20);
        api.close();
      },
    },
    render(body) {
      body.innerHTML = `<div class="ap-wrap se" style="--c:${st.color}">
        <div class="se-top"><span class="se-ico">${symbolSvg(st.icon)}</span>
          <div><b>${esc(st.name.trim() || "New Subject")}</b><small>${st.generated ? "Icon suggested by Session" : "Create a recognizable study space"}</small></div></div>
        <div class="se-sec"><b>Subject name</b>
          <input class="fg-input" data-se-name placeholder="For example: Spanish" value="${esc(st.name)}" ${builtIn ? "disabled" : ""} autocapitalize="words">
          ${builtIn ? '<small class="muted">Built-in subject names stay fixed, but you can customize their icon and color.</small>'
            : taken(st.name.trim()) ? '<small class="se-err">A subject with this name already exists.</small>' : ""}</div>
        <button class="btn grad wide se-gen" type="button" data-se="gen" ${st.name.trim() ? "" : "disabled"}>${ICON.sparkles}<span>Suggest an icon</span></button>
        <div class="se-sec"><b>Icon color</b>
          <div class="se-colors">${SWATCHES.map((c) => `<button type="button" data-se-color="${c}" style="--sw:${c}" class="${c.toLowerCase() === st.color.toLowerCase() ? "on" : ""}" aria-label="Color ${c}"></button>`).join("")}
            <label class="se-custom" aria-label="Choose a color"><input type="color" data-se-pick value="${st.color}"></label></div></div>
        <div class="se-sec"><b>Icon alternatives</b>
          <div class="se-icons">${SELECTABLE.map((s) => `<button type="button" data-se-icon="${s}" class="${s === st.icon ? "on" : ""}" aria-label="Choose ${s} icon">${symbolSvg(s)}</button>`).join("")}</div></div>
      </div>`;
    },
  });
  const refresh = () => {
    const y = page.body.scrollTop;
    page.rerender();
    page.body.scrollTop = y;
    page.setActionEnabled(Boolean(st.name.trim()) && !taken(st.name.trim()));
  };
  page.setActionEnabled(Boolean(st.name.trim()));
  page.body.addEventListener("input", (e) => {
    if (e.target.matches("[data-se-name]")) {
      st.name = e.target.value;
      page.body.querySelector(".se-top b").textContent = st.name.trim() || "New Subject";
      page.body.querySelector(".se-gen").disabled = !st.name.trim();
      page.setActionEnabled(Boolean(st.name.trim()) && !taken(st.name.trim()));
    }
    if (e.target.matches("[data-se-pick]")) { st.color = e.target.value; page.body.querySelector(".se").style.setProperty("--c", st.color); }
  });
  page.body.addEventListener("change", (e) => { if (e.target.matches("[data-se-pick]")) refresh(); });
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.se === "gen") { st.icon = suggestIcon(st.name.trim()); st.generated = true; haptic(15); refresh(); }
    if (t.dataset.seColor) { st.color = t.dataset.seColor; haptic(); refresh(); }
    if (t.dataset.seIcon) { st.icon = t.dataset.seIcon; st.generated = false; haptic(); refresh(); }
  });
  if (!name) setTimeout(() => page.body.querySelector("[data-se-name]")?.focus(), 400);
}

// a custom subject's new name, everywhere it's used
function renameSubject(from, to) {
  const list = D.store.get("session.subjects", []).map((s) => (same(s.name, from) ? { ...s, name: to } : s));
  D.store.set("session.subjects", list);
  for (const c of [D.tasks, D.tests, D.cards, D.library, D.timetable, D.log]) {
    c.save(c.all().map((x) => (same(x.subject, from) ? { ...x, subject: to } : x)));
  }
  return to;
}

export { plural, taskKind };
