// The planner, like the app's PlannerHubView, StudyTaskComposer and
// StudyPlanBuilder: every task in one place, with filters, search, a week
// that can be rebuilt when days slip, and an archive for finished work.
import * as D from "./data.js";
import { esc, plural, haptic, openPage, closeAllPages } from "./ui.js";
import { subjectStyle, subjectSymbol } from "./look.js";

const KINDS = { homework: "Homework", study: "Study task", revision: "Revision" };
const PRIORITIES = { low: "Low", normal: "Normal", high: "High" };
const FILTERS = ["All", "Overdue", "Today", "Upcoming", "Done", "Archive"];

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  circle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>',
  done: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.5 3 3 6-6.5"/></svg>',
  archive: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="3" y="4" width="18" height="5" rx="1.5"/><path class="f" d="M4.5 10.5h15V18a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18z"/><path class="cut" d="M10 13.5h4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M8 5.5v13l10.5-6.5z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="5.5" cy="12" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="18.5" cy="12" r="1.8"/></svg>',
  cycle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M7.5 11a4.6 4.6 0 0 1 8.2-2M16.5 13a4.6 4.6 0 0 1-8.2 2M15.7 6.5V9h-2.5M8.3 17.5V15h2.5"/></svg>',
  wand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 11-11M14 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM19 11l.6-1.4L21 9l-1.4-.6L19 7l-.6 1.4L17 9l1.4.6z"/></svg>',
  box: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M4.5 9v9A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9M10 13h4"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 6.5h10M10 12h10M10 17.5h10"/><path d="m3.5 6.5 1.5 1.5 2.5-3M3.5 12l1.5 1.5 2.5-3M3.5 17.5l1.5 1.5 2.5-3"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  flagFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4"/><path class="f" d="M5 4h11l-2 4 2 4H5z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 3 2 20.5h20z"/><path class="cut" d="M12 9.5v5M12 17.3v.01"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>',
};
const priorityIcon = { low: ICON.flag, normal: ICON.flagFill, high: ICON.warn };

// ---------- the task model (the web keeps due as a day, and a time) ----------
const isOpen = (t) => !t.done && !t.archivedAt;
const timeOf = (t) => t.time || "18:00";
const stamp = (t) => `${t.due}T${timeOf(t)}`;
const nowStamp = () => `${D.today()}T${D.minutesToClock(D.nowMinutes())}`;
export const taskKind = (t) => KINDS[t.kind || "study"];
function whenLabel(t) {
  const d = D.toDate(t.due).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${d}, ${timeOf(t)}`;
}
// 30 minutes from now, as a day and a time
function soon() {
  const m = D.nowMinutes() + 30;
  return m >= 24 * 60 ? { due: D.dayString(1), time: D.minutesToClock(m - 24 * 60) } : { due: D.today(), time: D.minutesToClock(m) };
}

let hooks = { focus: () => {} };
export function setPlannerHooks(h) { hooks = { ...hooks, ...h }; }
export function focusOn(task) { closeAllPages(); hooks.focus(task); }

export function toggleTask(id) {
  const t = D.tasks.all().find((x) => x.id === id);
  if (!t || t.archivedAt) return;
  const done = !t.done;
  D.tasks.update(id, { done, completedAt: done ? D.today() : null, progress: done ? 100 : Math.min(t.progress || 0, 90) });
  haptic();
}

// ======================================================================
// The Planner Hub
// ======================================================================
export function openPlanner({ filter = "All", back = "Home" } = {}) {
  let current = filter;
  let query = "";
  let message = "";

  const all = () => D.tasks.all();
  const today = () => D.today();
  const overdue = () => all().filter((t) => isOpen(t) && t.due < today()).sort((a, b) => stamp(a).localeCompare(stamp(b)));
  const todays = () => all().filter((t) => isOpen(t) && t.due === today());
  const archiveReady = () => all().filter((t) => t.done && !t.archivedAt && (t.completedAt || t.due) <= D.dayString(-14));

  function visible() {
    const base = {
      All: all().filter((t) => !t.archivedAt),
      Overdue: overdue(),
      Today: todays(),
      Upcoming: all().filter((t) => isOpen(t) && t.due > today()),
      Done: all().filter((t) => t.done && !t.archivedAt),
      Archive: all().filter((t) => t.archivedAt),
    }[current];
    const q = query.trim().toLowerCase();
    return base.filter((t) => !q || t.title.toLowerCase().includes(q))
      .sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : stamp(a).localeCompare(stamp(b))));
  }

  function row(t) {
    const late = isOpen(t) && t.due < today();
    const icon = t.archivedAt ? ICON.archive : t.done ? ICON.done : ICON.circle;
    const tone = t.archivedAt ? "archived" : t.done ? "done" : late ? "late" : "";
    const pr = t.priority || "normal";
    const meta = [t.subject || null, taskKind(t), `${t.minutes || 25} min`, t.archivedAt ? "Archived" : whenLabel(t)].filter(Boolean);
    return `<div class="pl-row ${tone}">
      <button class="pl-check" type="button" data-pl-toggle="${t.id}" ${t.archivedAt ? "disabled" : ""} aria-label="${t.archivedAt ? "Archived task" : t.done ? "Mark incomplete" : "Mark complete"}">${icon}</button>
      <div class="pl-text"><b>${esc(t.title)}</b>
        <small>${meta.map(esc).join(" · ")}</small>
        ${isOpen(t) ? `<span class="pl-prio ${pr}">${priorityIcon[pr]}${PRIORITIES[pr]}<em>${t.progress || 0}%</em><i><u style="width:${t.progress || 0}%"></u></i></span>` : ""}</div>
      ${isOpen(t) ? `<button class="pl-play" type="button" data-pl-focus="${t.id}" aria-label="Start focus for ${esc(t.title)}">${ICON.play}</button>` : ""}
      <button class="pl-more" type="button" data-pl-more="${t.id}" aria-label="More options for ${esc(t.title)}">${ICON.more}</button>
      <div class="pl-menu" hidden>${t.archivedAt
        ? `<button type="button" data-pl-restore="${t.id}">Restore to completed</button>`
        : `<button type="button" data-pl-edit="${t.id}">Edit</button>
           <button type="button" data-pl-move="${t.id}" data-days="0">Move to today</button>
           <button type="button" data-pl-move="${t.id}" data-days="1">Move to tomorrow</button>
           <button type="button" data-pl-move="${t.id}" data-days="7">Move to next week</button>
           ${t.done ? `<button type="button" data-pl-archive="${t.id}">Archive completed task</button>` : ""}`}
        <button type="button" class="danger" data-pl-del="${t.id}">Delete</button></div>
    </div>`;
  }

  function render(body) {
    const late = overdue();
    const tday = todays();
    const ready = archiveReady();
    const list = visible();
    const emptyTitle = query ? "No matching tasks" : `No ${current.toLowerCase()} tasks`;
    const emptyDetail = current === "Overdue" ? "You are caught up. New tasks will stay visible here if a day slips." : "Create one small, concrete action that you can actually finish.";
    const [emptyLabel, emptyIcon] = query ? ["Clear search", ICON.x] : current !== "All" ? ["View all tasks", ICON.list] : ["Add a useful next step", ICON.plus];
    body.innerHTML = `<div class="ap-wrap pl">
      <div class="pl-head"><div><p class="caps-mist"><span>Your study command center</span></p>
        <h2 class="big-title sm">Know what matters next</h2>
        <p class="muted">Edit, recover, complete, or start any task without losing track of yesterday.</p></div>
        <button class="pl-add" type="button" data-pl="add" aria-label="Add study task">${ICON.plus}</button></div>
      <label class="pl-search">${ICON.search}<input type="search" placeholder="Search tasks" value="${esc(query)}" data-pl-search aria-label="Search tasks"></label>
      <div class="acard pl-sum"><div><b class="${late.length ? "n-orange" : "n-green"}">${late.length}</b><span>Overdue</span></div><i></i>
        <div><b class="n-lav">${tday.length}</b><span>Today</span></div><i></i>
        <div><b class="n-mist">${tday.reduce((s, t) => s + (t.minutes || 25), 0)}m</b><span>Planned</span></div></div>
      ${late.length ? `<div class="pl-card recover"><div class="pl-card-top">${ICON.cycle}<div><b>Your plan can bend</b>
          <small>${late.length} task${late.length === 1 ? " was" : "s were"} missed. Rebuild the week instead of carrying the guilt.</small></div></div>
        <button type="button" data-pl="recover">${ICON.wand}<span>Rebuild my week</span></button></div>` : ""}
      ${ready.length ? `<div class="pl-card archive"><div class="pl-card-top">${ICON.archive}<div><b>Completed work is ready to archive</b>
          <small>${ready.length} finished task${ready.length === 1 ? " has" : "s have"} been visible for two weeks. Archive them to keep today clear — you can restore everything later.</small></div></div>
        <button type="button" data-pl="archive-all">${ICON.box}<span>Review completed work</span></button></div>` : ""}
      ${message ? `<p class="pl-msg">${ICON.seal}<span>${esc(message)}</span></p>` : ""}
      <div class="pl-filters" role="tablist">${FILTERS.map((f) => `<button type="button" role="tab" aria-selected="${f === current}" class="${f === current ? "on" : ""}" data-pl-filter="${f}">${f}</button>`).join("")}</div>
      ${list.length ? `<div class="pl-list">${list.map(row).join("")}</div>`
        : `<div class="acard pl-empty">${current === "Done" ? ICON.done : ICON.checklist}<b>${esc(emptyTitle)}</b><p class="muted small">${esc(emptyDetail)}</p>
            <button class="btn link" type="button" data-pl="empty">${emptyIcon}<span>${esc(emptyLabel)}</span></button></div>`}
    </div>`;
  }

  const page = openPage({ title: "Planner Hub", back, render });
  page.page.addEventListener("page-refresh", () => page.rerender());

  function rerender(keepFocus = false) {
    page.rerender();
    if (keepFocus) { const s = page.body.querySelector("[data-pl-search]"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  page.body.addEventListener("input", (e) => { if (e.target.matches("[data-pl-search]")) { query = e.target.value; rerender(true); } });
  page.body.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) { page.body.querySelectorAll(".pl-menu").forEach((m) => (m.hidden = true)); return; }
    const d = t.dataset;
    if (d.plFilter) { current = d.plFilter; message = ""; rerender(); return; }
    if (d.plToggle) { toggleTask(d.plToggle); rerender(); return; }
    if (d.plFocus) { const task = all().find((x) => x.id === d.plFocus); if (task) focusOn(task); return; }
    if (d.plMore) {
      const menu = t.parentElement.querySelector(".pl-menu");
      const open = menu.hidden;
      page.body.querySelectorAll(".pl-menu").forEach((m) => (m.hidden = true));
      menu.hidden = !open;
      return;
    }
    if (d.plEdit) { openTaskComposer({ task: all().find((x) => x.id === d.plEdit), onSave: () => rerender() }); return; }
    if (d.plMove) {
      const task = all().find((x) => x.id === d.plMove);
      let due = D.dayString(Number(t.dataset.days));
      let time = timeOf(task);
      if (`${due}T${time}` <= nowStamp()) ({ due, time } = soon());
      D.tasks.update(task.id, { due, time, done: false, completedAt: null });
      message = `Moved “${task.title}” to ${whenLabel({ due, time })}.`;
      haptic();
      rerender();
      return;
    }
    if (d.plArchive) { D.tasks.update(d.plArchive, { archivedAt: D.today() }); current = "Archive"; haptic(15); rerender(); return; }
    if (d.plRestore) { D.tasks.update(d.plRestore, { archivedAt: null }); current = "Done"; haptic(); rerender(); return; }
    if (d.plDel) { D.tasks.remove(d.plDel); rerender(); return; }
    switch (d.pl) {
      case "add": openTaskComposer({ onSave: () => rerender() }); break;
      case "recover": {
        const n = overdue().length;
        if (!confirm(`Rebuild your upcoming plan?\n\nSession will spread unfinished work across the next available days using your daily goal. You can still edit every task afterwards.\n\nReplan ${plural(n, "overdue task")}?`)) return;
        message = rebuildWeek();
        current = "All";
        haptic(20);
        rerender();
        break;
      }
      case "archive-all": {
        const ready = archiveReady();
        if (!confirm(`Archive completed work?\n\nNothing is deleted. You can restore archived work any time from the Archive filter.\n\nArchive ${plural(ready.length, "completed task")}?`)) return;
        ready.forEach((x) => D.tasks.update(x.id, { archivedAt: D.today() }));
        message = "Completed work was archived. You can restore it any time from Archive.";
        current = "Archive";
        rerender();
        break;
      }
      case "empty":
        if (query) { query = ""; rerender(); }
        else if (current !== "All") { current = "All"; rerender(); }
        else openTaskComposer({ onSave: () => rerender() });
        break;
    }
  });
  return page;
}

// Spreads missed work over the next days, as much as the daily goal allows
export function rebuildWeek() {
  const capacity = Math.max(D.settings.goal(), 15);
  const days = Array.from({ length: 30 }, (_, i) => D.dayString(i));
  const planned = new Map();
  const tasks = D.tasks.all();
  for (const t of tasks) if (isOpen(t) && t.due >= D.today()) planned.set(t.due, (planned.get(t.due) || 0) + (t.minutes || 25));
  const late = tasks.filter((t) => isOpen(t) && t.due < D.today()).sort((a, b) => stamp(a).localeCompare(stamp(b)));
  let overloaded = 0;
  for (const t of late) {
    const m = t.minutes || 25;
    const day = days.find((d) => (planned.get(d) || 0) + m <= capacity) || days.reduce((a, b) => ((planned.get(a) || 0) <= (planned.get(b) || 0) ? a : b));
    if ((planned.get(day) || 0) + m > capacity) overloaded += 1;
    let due = day, time = "18:00";
    if (`${due}T${time}` <= nowStamp()) ({ due, time } = soon());
    planned.set(day, (planned.get(day) || 0) + m);
    t.due = due; t.time = time; t.done = false; t.completedAt = null;
  }
  D.tasks.save(tasks);
  return overloaded === 0
    ? `Your plan was rebuilt: ${plural(late.length, "task")} now fit your daily goal.`
    : `Your plan was spread as evenly as possible. ${plural(overloaded, "large task")} may still exceed one day’s goal.`;
}

// ======================================================================
// New / edit a study task
// ======================================================================
const subjectOptions = (chosen) => `<option value="" ${!chosen ? "selected" : ""}>General study</option>` +
  D.allSubjects().map((s) => `<option ${s.name === chosen ? "selected" : ""}>${esc(s.name)}</option>`).join("");

export function openTaskComposer({ task = null, subject = "", day = null, onSave } = {}) {
  const st = {
    title: task?.title || "",
    subject: task ? task.subject || "" : subject,
    kind: task?.kind || "study",
    priority: task?.priority || "normal",
    minutes: task?.minutes || 25,
    due: task?.due || day || D.today(),
    time: task ? timeOf(task) : D.minutesToClock(Math.min(23 * 60 + 55, D.nowMinutes() + 60) - ((D.nowMinutes() + 60) % 5)),
    progress: task?.progress || 0,
    notes: task?.notes || "",
  };
  const page = openPage({
    title: task ? "Edit Study Task" : "New Study Task",
    back: "Cancel",
    action: {
      label: task ? "Save" : "Add",
      run(api) {
        const title = st.title.trim();
        if (!title) return;
        const done = st.progress >= 100;
        const fields = { title, subject: st.subject, kind: st.kind, priority: st.priority, minutes: st.minutes, due: st.due, time: st.time, progress: st.progress, notes: st.notes.trim(), done, completedAt: done ? task?.completedAt || D.today() : null };
        if (task) D.tasks.update(task.id, fields);
        else D.tasks.add({ id: D.uid(), ...fields });
        haptic(15);
        api.close();
        onSave?.();
      },
    },
    render(body) {
      body.innerHTML = `<form class="ap-wrap form" data-tc onsubmit="return false">
        <p class="fg-h">What will you do?</p>
        <div class="fg"><input class="fg-input" data-f="title" placeholder="Example: Review chapter 2" value="${esc(st.title)}" aria-label="Task">
          <label class="fg-row"><span>Subject</span><select data-f="subject">${subjectOptions(st.subject)}</select></label></div>
        <p class="fg-h">Type and importance</p>
        <div class="fg"><label class="fg-row"><span>Type</span><select data-f="kind">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}" ${k === st.kind ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          <label class="fg-row"><span>Priority</span><select data-f="priority">${Object.entries(PRIORITIES).map(([k, v]) => `<option value="${k}" ${k === st.priority ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>
        <p class="fg-h">Plan</p>
        <div class="fg"><div class="fg-row"><span data-out="minutes">${st.minutes} minutes</span>${stepper("minutes")}</div>
          <label class="fg-row"><span>Date</span><span class="fg-dt"><input type="date" data-f="due" value="${st.due}"><input type="time" data-f="time" value="${st.time}"></span></label></div>
        <p class="fg-h">Progress</p>
        <div class="fg"><div class="fg-row"><span data-out="progress">${st.progress}% complete</span>${stepper("progress")}</div>
          <p class="fg-note">Use progress to keep a larger homework or revision task honest and visible.</p></div>
        <p class="fg-h">Details</p>
        <div class="fg"><textarea class="fg-input" data-f="notes" rows="2" placeholder="Optional notes, pages, or next action">${esc(st.notes)}</textarea></div>
      </form>`;
    },
  });
  page.setActionEnabled(Boolean(st.title.trim()));
  bindForm(page, st, { minutes: [5, 180, 5, (v) => `${v} minutes`], progress: [0, 100, 10, (v) => `${v}% complete`] }, () => page.setActionEnabled(Boolean(st.title.trim())));
  if (!task) setTimeout(() => page.body.querySelector('[data-f="title"]')?.focus(), 400);
  return page;
}

const stepper = (key) => `<span class="stepper"><button type="button" data-step="${key}" data-dir="-1" aria-label="Less">−</button><i></i><button type="button" data-step="${key}" data-dir="1" aria-label="More">+</button></span>`;

function bindForm(page, st, steppers, onChange) {
  page.body.addEventListener("input", (e) => {
    const f = e.target.dataset.f;
    if (f) { st[f] = e.target.value; onChange?.(); }
  });
  page.body.addEventListener("change", (e) => { const f = e.target.dataset.f; if (f) { st[f] = e.target.value; onChange?.(); } });
  page.body.addEventListener("click", (e) => {
    const b = e.target.closest("[data-step]");
    if (!b) return;
    const key = b.dataset.step;
    const [min, max, step, label] = steppers[key];
    st[key] = Math.min(max, Math.max(min, Number(st[key]) + step * Number(b.dataset.dir)));
    page.body.querySelector(`[data-out="${key}"]`).textContent = label(st[key]);
    haptic(6);
  });
}

// ======================================================================
// Build a multi-day plan
// ======================================================================
export function openPlanBuilder({ onCreate } = {}) {
  const st = { topic: "", subject: "", days: 7, minutes: Math.min(Math.max(Math.round(D.settings.goal() / 2 / 15) * 15, 15), 240), start: D.today() };
  const page = openPage({
    title: "Build Study Plan",
    back: "Cancel",
    action: {
      label: "Create",
      run(api) {
        const topic = st.topic.trim();
        if (!topic) return;
        for (let i = 0; i < st.days; i++) {
          D.tasks.add({ id: D.uid(), title: `${topic} · Day ${i + 1}`, subject: st.subject, minutes: st.minutes, due: D.dayString(i, D.toDate(st.start)), time: "18:00", done: false, kind: "study", priority: "normal", progress: 0 });
        }
        haptic(20);
        api.close();
        onCreate?.(st.days);
      },
    },
    render(body) {
      body.innerHTML = `<form class="ap-wrap form" onsubmit="return false">
        <p class="fg-h">What are you preparing for?</p>
        <div class="fg"><input class="fg-input" data-f="topic" placeholder="Example: Biology midterm" aria-label="What are you preparing for?">
          <label class="fg-row"><span>Subject</span><select data-f="subject">${subjectOptions("")}</select></label></div>
        <p class="fg-h">Plan length</p>
        <div class="fg"><div class="fg-row"><span data-out="days">${st.days} days</span>${stepper("days")}</div>
          <div class="fg-row"><span data-out="minutes">${st.minutes} minutes per day</span>${stepper("minutes")}</div>
          <label class="fg-row"><span>Start date</span><input type="date" data-f="start" value="${st.start}"></label></div>
        <div class="fg"><p class="fg-note">Session will create one focused task per day. You can edit, complete or delete every task afterwards.</p></div>
      </form>`;
    },
  });
  page.setActionEnabled(false);
  bindForm(page, st, { days: [2, 21, 1, (v) => `${v} days`], minutes: [15, 240, 15, (v) => `${v} minutes per day`] }, () => page.setActionEnabled(Boolean(st.topic.trim())));
  setTimeout(() => page.body.querySelector('[data-f="topic"]')?.focus(), 400);
  return page;
}

export { subjectStyle, subjectSymbol };
