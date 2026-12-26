// The planner, like the app's PlannerHubView, StudyTaskComposer and
// WeekPlanView: every task in one place, with filters, search, a week
// that can be rebuilt when days slip, and an archive for finished work.
import * as D from "./data.js";
import { esc, plural, haptic, openPage, closeAllPages, glassDialog, inColumn, weekColumns, addTile, SF } from "./ui.js";
import { subjectStyle, subjectSymbol, eventType, pickRow } from "./look.js";

const KINDS = { homework: "Homework", study: "Study task", revision: "Revision" };
const PRIORITIES = { low: "Low", normal: "Normal", high: "High" };
const FILTERS = ["All", "Overdue", "Today", "Upcoming", "Done", "Archive"];

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  circle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>',
  done: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="m7.5 12.5 3 3 6-6.5"/></svg>',
  archive: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect class="f" x="3" y="4" width="18" height="5" rx="1.5"/><path class="f" d="M4.5 10.5h15V18a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 18z"/><path class="cut" d="M10 13.5h4"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M4.2 4.1v15.8c0 1.6 1.7 2.6 3.1 1.8l13.6-7.9c1.4-.8 1.4-2.8 0-3.6L7.3 2.3c-1.4-.8-3.1.2-3.1 1.8Z"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="5.5" cy="12" r="1.8"/><circle class="f" cx="12" cy="12" r="1.8"/><circle class="f" cx="18.5" cy="12" r="1.8"/></svg>',
  cycle: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M7.5 11a4.6 4.6 0 0 1 8.2-2M16.5 13a4.6 4.6 0 0 1-8.2 2M15.7 6.5V9h-2.5M8.3 17.5V15h2.5"/></svg>',
  wand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path style="stroke-width:2.6" d="m11.2 11.6 9.6 9.6"/><path style="stroke-width:1.500" d="m8.300 8.700 1.200 1.200"/><path class="f" d="M8.900 1.600 9.700 4.100 12.200 4.900 9.700 5.700 8.900 8.200 8.100 5.700 5.600 4.900 8.100 4.100ZM16.900 3.400l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7ZM4.700 10.700l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7Z"/></svg>',
  box: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M4.5 9v9A2.5 2.5 0 0 0 7 20.5h10a2.5 2.5 0 0 0 2.5-2.5V9M10 13h4"/></svg>',
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>',
  checklist: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="5.4" cy="7" r="4"/><path class="cut" style="stroke-width:1.5" d="m3.7 7.2 1.2 1.2 2.2-2.7"/><circle cx="5.4" cy="17.4" r="3.2" style="stroke-width:1.6"/><path style="stroke-width:1.9" d="M12.8 7h9M12.8 17.4h9"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21.500V4.600c3-1.700 5.600-1.400 8.300-.3s5 1.300 7.700.2v10.200c-2.700 1.100-5 .9-7.700-.2S7 13 4 14.700"/></svg>',
  flagFill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21.500V4.600"/><path class="f" d="M3.200 4.200c3.200-1.900 6.200-1.600 9.100-.4 2.700 1.100 5 1.300 8.500 0v11.400c-3.500 1.300-5.800 1.100-8.500 0-2.900-1.200-5.900-1.500-9.100.4Z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M12 3 2 20.5h20z"/><path class="cut" d="M12 9.5v5M12 17.3v.01"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/></svg>',
};
const priorityIcon = { low: ICON.flag, normal: ICON.flagFill, high: ICON.warn };
// the two pickers of the task form, with the symbols they have in the app
const KIND_PICKS = {
  homework: { label: KINDS.homework, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.300 4.600H6.600A2.300 2.300 0 0 0 4.300 6.900v12a2.300 2.300 0 0 0 2.300 2.300h9.300a2.300 2.300 0 0 0 2.300-2.300v-3.600M14.200 4.600h1.700M8 10.300h5.800M8 13.700h3.600M8 17.100h1.400"/><path class="f" d="M9.200 6.300V4.200c0-.6.4-1 1-1h.3a1.700 1.700 0 0 1 3 0h.3c.6 0 1 .4 1 1v2.100Z"/><path class="f" d="m19.900 7.400 1.900 1.900-7.300 7.300-2.700.9.900-2.800Z"/></svg>' },
  study: { label: KINDS.study, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" fill-rule="evenodd" d="M6.800 1.900h11.300c1 0 1.700.7 1.700 1.700v12.900c0 .5-.2.8-.5 1.100-.5.700-.5 1.900 0 2.500.3.300.5.600.5 1 0 .600-.4 1-1 1H7.300a3.300 3.300 0 0 1-3.300-3.300V4.700a2.800 2.800 0 0 1 2.800-2.800ZM7.400 17.500a1.200 1.200 0 0 0 0 2.500h9.700a5 5 0 0 1 0-2.500ZM7.900 4.100c-.4 0-.7.3-.7.700v9.900c0 .400.300.700.700.700s.700-.300.700-.700V4.800c0-.400-.300-.700-.700-.700Z"/></svg>' },
  revision: { label: KINDS.revision, icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8.200a7.400 7.400 0 0 1 13.300 3.200M18 15.800a7.400 7.400 0 0 1-13.300-3.200"/><path class="f" d="M16.300 11h6l-3 4ZM1.700 13h6l-3-4Z"/></svg>' },
};
const PRIORITY_PICKS = Object.fromEntries(Object.entries(PRIORITIES).map(([k, label]) => [k, { label, icon: priorityIcon[k] }]));

// ---------- the task model (the web keeps due as a day, and a time) ----------
const isOpen = (t) => !t.done && !t.archivedAt;
const timeOf = (t) => t.time || "18:00";
const stamp = (t) => `${t.due}T${timeOf(t)}`;
const nowStamp = () => `${D.today()}T${D.minutesToClock(D.nowMinutes())}`;
export const taskKind = (t) => KINDS[t.kind || "study"];
function whenLabel(t) {
  const d = D.toDate(t.due).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${d} at ${timeOf(t)}`;
}
// 30 minutes from now, as a day and a time
function soon() {
  const m = D.nowMinutes() + 30;
  return m >= 24 * 60 ? { due: D.dayString(1), time: D.minutesToClock(m - 24 * 60) } : { due: D.today(), time: D.minutesToClock(m) };
}

let hooks = { focus: () => {}, warmUp: () => {} };
export function setPlannerHooks(h) { hooks = { ...hooks, ...h }; }
export function focusOn(task) { hooks.warmUp(task); }
export function focusNow(task, minutes) { closeAllPages(); hooks.focus(task, minutes); }

/** What changes when a task is open again (markIncomplete in the app). */
export const reopened = (t) => ({ done: false, completedAt: null, archivedAt: null, progress: Math.min(t.progress || 0, 99) });

export function toggleTask(id) {
  const t = D.tasks.all().find((x) => x.id === id);
  if (!t || t.archivedAt) return;
  const done = !t.done;
  D.tasks.update(id, done ? { done, completedAt: D.today(), progress: 100 } : reopened(t));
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
    const q = query.trim();
    return base.filter((t) => !q || D.matches(t.title, q))
      .sort((a, b) => (a.done !== b.done ? (a.done ? 1 : -1) : stamp(a).localeCompare(stamp(b))));
  }

  function row(t) {
    const late = isOpen(t) && t.due < today();
    const icon = t.archivedAt ? ICON.archive : t.done ? ICON.done : ICON.circle;
    const tone = t.archivedAt ? "archived" : t.done ? "done" : late ? "late" : "";
    const pr = t.priority || "normal";
    const meta = [t.subject || null, taskKind(t), `${t.minutes || 25} min`].filter(Boolean);
    return `<div class="pl-row ${tone}">
      <button class="pl-check" type="button" data-pl-toggle="${t.id}" ${t.archivedAt ? "disabled" : ""} aria-label="${t.archivedAt ? "Archived task" : t.done ? "Mark incomplete" : "Mark complete"}">${icon}</button>
      <div class="pl-text"><b>${esc(t.title)}</b>
        <small><span>${meta.map((x) => `<span>${esc(x)}</span>`).join("<i>·</i>")}</span><i class="apart">·</i><span>${esc(t.archivedAt ? "Archived" : whenLabel(t))}</span></small>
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
    // the minutes of the open tasks, day by day, from today on
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = D.dayString(i);
      return { count: all().filter((t) => isOpen(t) && t.due === day).reduce((sum, t) => sum + (t.minutes || 25), 0), isToday: i === 0, label: D.weekdayShort(day), spoken: i === 0 ? "today" : i === 1 ? "tomorrow" : `on ${D.weekdayLong(day)}` };
    });
    const emptyTitle = query ? "No matching tasks" : `No ${current.toLowerCase()} tasks`;
    const emptyDetail = current === "Overdue" ? "You are caught up. New tasks will stay visible here if a day slips." : "Create one small, concrete action that you can actually finish.";
    const [emptyLabel, emptyIcon] = query ? ["Clear search", ICON.x] : current !== "All" ? ["View all tasks", ICON.list] : ["Add a useful next step", ICON.plus];
    body.innerHTML = `<div class="ap-wrap pl" data-cols="level">
      <label class="ios-search">${ICON.search}<input type="search" placeholder="Search tasks" value="${esc(query)}" data-pl-search aria-label="Search tasks" autocomplete="off" enterkeyhint="search"></label>
      <div class="pl-head"><div><p class="caps-mist"><span>Your study command center</span></p>
        <h2 class="big-title sm">Know what matters next</h2>
        <p class="muted">Edit, recover, complete, or start any task without losing track of yesterday.</p></div>
        <button class="pl-add" type="button" data-pl="add" aria-label="Add study task">${ICON.plus}</button></div>
      <div class="acard pl-sum" data-col="l"><div><b class="${late.length ? "n-orange" : "n-green"}">${late.length}</b><span>Overdue</span></div><i></i>
        <div><b class="n-lav">${tday.length}</b><span>Today</span></div><i></i>
        <div><b class="n-mist">${tday.reduce((s, t) => s + (t.minutes || 25), 0)}m</b><span>Planned</span></div></div>
      ${inColumn("l", planWeekRow())}
      ${late.length ? `<div class="pl-card recover" data-col="l"><div class="pl-card-top">${ICON.cycle}<div><b>Your plan can bend</b>
          <small>${late.length} task${late.length === 1 ? " was" : "s were"} missed. Rebuild the week instead of carrying the guilt.</small></div></div>
        <button type="button" data-pl="recover">${ICON.wand}<span>Rebuild my week</span></button></div>` : ""}
      ${ready.length ? `<div class="pl-card archive" data-col="l"><div class="pl-card-top">${ICON.archive}<div><b>Completed work is ready to archive</b>
          <small>${ready.length} finished task${ready.length === 1 ? " has" : "s have"} been visible for two weeks. Archive them to keep today clear — you can restore everything later.</small></div></div>
        <button type="button" data-pl="archive-all">${ICON.box}<span>Review completed work</span></button></div>` : ""}
      ${message ? `<p class="pl-msg" data-col="l">${ICON.seal}<span>${esc(message)}</span></p>` : ""}
      ${inColumn("l", weekColumns("Minutes planned this week", week, { spoken: week.filter((d) => d.count).map((d) => `${d.spoken} ${d.count} minutes`).join(", "), more: "pl-wide" })).replace(" data-col", " data-grows data-col")}
      <div class="pl-filters" data-col="r" role="tablist">${FILTERS.map((f) => `<button type="button" role="tab" aria-selected="${f === current}" class="${f === current ? "on" : ""}" data-pl-filter="${f}">${f}</button>`).join("")}</div>
      ${list.length ? `<div class="pl-list" data-col="r">${list.map(row).join("")}</div>${query ? "" : inColumn("r", addTile({ icon: ICON.plus, title: "Add a useful next step", detail: "Create one small, concrete action that you can actually finish.", attrs: 'data-pl="add" data-grows' }))}`
        : `<div class="acard pl-empty" data-col="r" data-grows>${current === "Done" ? ICON.done : ICON.checklist}<b>${esc(emptyTitle)}</b><p class="muted small">${esc(emptyDetail)}</p>
            <button class="btn link" type="button" data-pl="empty">${emptyIcon}<span>${esc(emptyLabel)}</span></button></div>`}
    </div>`;
  }

  const page = openPage({ title: "Planner Hub", back, render });
  page.page.addEventListener("page-refresh", () => page.rerender());

  function rerender(keepFocus = false) {
    const typing = document.activeElement?.matches("[data-pl-search]");
    page.rerender();
    if (keepFocus && typing) { const s = page.body.querySelector("[data-pl-search]"); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }

  page.body.addEventListener("input", (e) => { if (e.target.matches("[data-pl-search]")) { query = e.target.value; rerender(true); } });
  page.body.addEventListener("click", async (e) => {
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
      D.tasks.update(task.id, { due, time, ...reopened(task) });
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
        if (await glassDialog({ title: "Rebuild your upcoming plan?", message: "SESSION will spread unfinished work across the next available days using your daily goal. You can still edit every task afterwards.", buttons: [`Replan ${plural(n, "overdue task")}`] }) < 0) return;
        message = rebuildWeek();
        current = "All";
        haptic(20);
        rerender();
        break;
      }
      case "archive-all": {
        const ready = archiveReady();
        if (await glassDialog({ title: "Archive completed work?", message: "Nothing is deleted. You can restore archived work any time from the Archive filter.", buttons: [`Archive ${plural(ready.length, "completed task")}`, "Keep visible"] }) !== 0) return;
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
    Object.assign(t, { due, time }, reopened(t));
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
    back: "Cancel", sheet: true, large: true, a11y: false,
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
        <div class="fg">${pickRow("Type", 'data-f="kind"', KIND_PICKS, st.kind)}
          ${pickRow("Priority", 'data-f="priority"', PRIORITY_PICKS, st.priority)}</div>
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
  // a stepper's button rests at the end of its range
  const ends = () => page.body.querySelectorAll("[data-step]").forEach((b) => {
    const [min, max] = steppers[b.dataset.step];
    b.disabled = Number(b.dataset.dir) < 0 ? st[b.dataset.step] <= min : st[b.dataset.step] >= max;
  });
  ends();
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
    ends();
    haptic(6);
  });
}

// ======================================================================
// Plan my week (WeekPlanView and WeekPlanner in the app): the tests coming
// up, the homework that's due, the cards that come back and the words,
// spread over the next seven days, so nothing piles up the night before.
// ======================================================================
const WEEK = 7, HORIZON = 14, LONG_DAY = 6, CARDS_MIN = 10, WORDS_MIN = 5;
const MINUTE_CHOICES = [30, 45, 60, 90];
const five = (m) => Math.max(5, Math.round(m / 5) * 5);

function testType(title) {
  const t = String(title).toLowerCase();
  if (/exam|midterm|final|vizsga|érettségi/.test(t)) return "exam";
  if (/present|előadás/.test(t)) return "presentation";
  if (/oral|felelet/.test(t)) return "oral";
  return "quiz";
}
const TYPE_LABEL = { exam: "Exam", presentation: "Presentation", oral: "Oral check", quiz: "Quiz" };

function stepsFor(type) {
  if (type === "exam") return [
    { kind: "learn", before: 6, min: 30, title: "learn the first half" },
    { kind: "learn", before: 4, min: 30, title: "learn the second half" },
    { kind: "practice", before: 2, min: 30, title: "practice without notes" },
    { kind: "final", before: 1, min: 25, title: "final review" }];
  if (type === "presentation") return [
    { kind: "learn", before: 4, min: 30, title: "put it together" },
    { kind: "practice", before: 2, min: 20, title: "say it out loud" },
    { kind: "final", before: 1, min: 15, title: "one last run-through" }];
  if (type === "oral") return [
    { kind: "learn", before: 3, min: 25, title: "learn the material" },
    { kind: "practice", before: 1, min: 20, title: "say the answers out loud" }];
  return [
    { kind: "learn", before: 3, min: 25, title: "learn the material" },
    { kind: "practice", before: 2, min: 20, title: "practice without notes" },
    { kind: "final", before: 1, min: 15, title: "final review" }];
}

function stepReason(kind, gap, type) {
  const when = gap === 1 ? "The day before" : `${gap} days before`;
  if (kind === "learn") return `${when}: go through it once and make cards`;
  if (kind === "practice") return type === "oral" || type === "presentation"
    ? `${when}: saying it out loud shows what’s missing`
    : `${when}: answering without notes shows what’s missing`;
  return `${when}: only what you missed, then rest`;
}

const ORDER = { planned: 0, final: 1, practice: 2, learn: 3, head: 4, cards: 5, words: 6 };

/** The plan itself: the same rules as the app's WeekPlanner. */
export function weekPlan({ start = D.today(), minutes = 60, dayOff = -1, tests = [], tasks = [], hasCards = false, language = null, timetable = [] } = {}) {
  const days = Array.from({ length: WEEK }, (_, i) => {
    const day = D.dayString(i, D.toDate(start));
    const weekday = D.toDate(day).getDay();
    const isDayOff = weekday === dayOff;
    const classes = timetable.filter((c) => Number(c.day) === weekday).length;
    const budget = isDayOff ? 0 : classes >= LONG_DAY ? five(Math.floor(minutes * 2 / 3)) : minutes;
    return { index: i, day, isDayOff, classes, budget, lighter: classes >= LONG_DAY && !isDayOff, tests: [], blocks: [] };
  });
  const used = (d) => d.blocks.reduce((s, b) => s + b.minutes, 0);
  const free = (d) => Math.max(0, d.budget - used(d));
  const indexOf = (day) => D.daysBetween(start, day);

  // 1. what's already planned stays where it is
  const open = tasks.filter((t) => !t.done && !t.archived);
  const plannedOn = new Set();
  for (const t of open) {
    const i = Math.max(0, indexOf(t.due));
    if (i >= WEEK) continue;
    const left = Math.max(5, five((t.minutes || 25) * (100 - (t.progress || 0)) / 100));
    days[i].blocks.push({ id: `planned-${t.id}`, day: i, title: t.title, subject: t.subject || "", minutes: left, kind: "planned",
      reason: t.due < start ? "From an earlier day: catch up first" : "Already in your plan" });
    if (indexOf(t.due) >= 0) plannedOn.add(`${indexOf(t.due)}|${t.title}`);
  }
  const openTitles = new Set(open.map((t) => t.title));
  // a task that day already covers it ("Today’s Spanish words", "Review cards")
  const covers = (words, i) => open.some((t) => indexOf(t.due) === i && words.every((w) => t.title.toLowerCase().includes(w.toLowerCase())));

  // 2. a little every day
  for (const d of days) {
    if (d.isDayOff) continue;
    if (hasCards && !plannedOn.has(`${d.index}|Review your cards`) && !covers(["card"], d.index)) d.blocks.push({ id: `cards-${d.index}`, day: d.index, title: "Review your cards", subject: "", minutes: CARDS_MIN, kind: "cards", reason: "The ones that are back today, a few minutes a day" });
    if (language && !plannedOn.has(`${d.index}|${language} words`) && !covers([language, "word"], d.index)) d.blocks.push({ id: `words-${d.index}`, day: d.index, title: `${language} words`, subject: "", minutes: WORDS_MIN, kind: "words", reason: "A few new words, and the ones that are back" });
  }

  // the study day closest to `wanted`, in order after `after`, before the test
  function bestDay(wanted, after, limit, need, later) {
    const first = Math.max(0, after + 1), last = Math.min(limit - 1, WEEK - 1);
    if (first > last) return null;
    const target = Math.min(Math.max(wanted, first), last);
    const order = [target];
    for (let k = 1; k <= WEEK; k++) {
      const e = target - k, l = target + k;
      if (later) { if (l <= last) order.push(l); if (e >= first) order.push(e); }
      else { if (e >= first) order.push(e); if (l <= last) order.push(l); }
    }
    const roomy = order.find((i) => !days[i].isDayOff && free(days[i]) >= Math.min(need, 15));
    return roomy ?? order.find((i) => !days[i].isDayOff) ?? null;
  }
  const fit = (m, d) => (free(d) >= m ? m : Math.max(10, five(free(d))));

  // 3. every test gets a few sessions, spread out before it, in order
  const upcoming = tests
    .filter((t) => t.date >= start && indexOf(t.date) < HORIZON && !t.result)
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const t of upcoming) {
    const testDay = indexOf(t.date);
    const type = t.type || testType(t.title);
    if (testDay < WEEK) days[testDay].tests.push({ title: t.title, label: TYPE_LABEL[type] });
    let lastDay = -1;
    for (const step of stepsFor(type)) {
      const wanted = testDay - step.before;
      const title = `${t.title} · ${step.title}`;
      if (openTitles.has(title)) { lastDay = Math.max(lastDay, wanted); continue; }
      const i = bestDay(wanted, lastDay, testDay, step.min, step.kind === "final");
      if (i === null) continue;
      lastDay = i;
      days[i].blocks.push({ id: `${step.kind}-${t.id}-${step.title}`, day: i, title, subject: t.subject || "", minutes: fit(step.min, days[i]), kind: step.kind, reason: stepReason(step.kind, testDay - i, type) });
    }
  }

  // 4. a big piece of homework is started a couple of days early
  for (const t of open) {
    const left = (t.minutes || 25) * (100 - (t.progress || 0)) / 100;
    const due = indexOf(t.due);
    if (left < 45 || due < 2 || due >= WEEK || t.title.startsWith("Start: ")) continue;
    const title = `Start: ${t.title}`;
    if (openTitles.has(title)) continue;
    const half = five(left / 2);
    const i = bestDay(due - 2, -1, due, half, false);
    if (i === null) continue;
    days[i].blocks.push({ id: `head-${t.id}`, day: i, title, subject: t.subject || "", minutes: fit(half, days[i]), kind: "head", reason: `Due ${D.weekdayLong(days[due].day)}: half now, so the rest is easy` });
  }

  for (const d of days) d.blocks.sort((a, b) => ORDER[a.kind] - ORDER[b.kind]);
  return days;
}

const KIND_ICON = {
  learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M11.3 6.2v13.3c-1.500-1-3.200-1.500-5-1.500-1.200 0-2.300.2-3.500.6-.5.2-1-.2-1-.7V6.700c0-.5.3-1 .8-1.200 1-.5 2.300-.7 3.700-.7 1.900 0 3.700.5 5 1.400ZM12.700 6.200v13.300c1.500-1 3.200-1.500 5-1.500 1.200 0 2.300.2 3.500.6.5.2 1-.2 1-.7V6.700c0-.5-.3-1-.8-1.200-1-.5-2.300-.7-3.700-.7-1.900 0-3.700.5-5 1.400Z"/></svg>',
  practice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v3H9zM7 5.5H5.5v15h13v-15H17M8.5 12l2 2 4-4.5M8.5 17h7"/></svg>',
  final: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="m12 2 2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 22l-2.4-1.8-3 .2-.9-2.9-2.5-1.7 1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/><path class="cut" d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  head: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21.500V3.500M5 4.500h14.500l-2.500 4.500 2.500 4.500H5"/><path class="f" d="M5 4.500h4v3H5zM9 7.500h4v3H9zM13 4.500h4v3h-4zM5 10.500h4v3H5zM13 10.500h4.500v3H13z"/></svg>',
  planned: ICON.checklist,
  cards: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="6.8" width="15.4" height="13" rx="2.6" transform="rotate(4 14.7 13.3)"/><path d="M4.5 16.4 1.9 8.3a2.3 2.3 0 0 1 1.5-2.9l9.8-3a2.3 2.3 0 0 1 2.7 1.2"/></svg>',
  words: SF.bubbleA,
};
const CAL_CLOCK = '<svg viewBox="0 0 24 24"><path class="f" fill-rule="evenodd" d="M5.4 2.8h11.2A3.4 3.4 0 0 1 20 6.2v5.1a6 6 0 0 0-1.8-.3V9.4a.7.7 0 0 0-.7-.7h-13a.7.7 0 0 0-.7.7v7.3c0 .8.7 1.5 1.5 1.5h6.9a6 6 0 0 0 .5 1.8H5.4A3.4 3.4 0 0 1 2 16.6V6.2a3.4 3.4 0 0 1 3.4-3.4Z"/><path style="stroke-width:1.7" d="M9.3 11.6h.01M12.2 11.6h.01M6.4 14.2h.01M9.3 14.2h.01"/><circle class="f" cx="18.3" cy="17.2" r="4.7"/><path class="cut" style="stroke-width:1.4" d="M18.3 14.7v2.7h-1.9"/></svg>';
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const weekdayName = (w) => D.weekdayLong(D.dayString((w - D.toDate(D.today()).getDay() + 7) % 7));
const PLUS_CIRCLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="f" cx="12" cy="12" r="10"/><path class="cut" d="M12 7.5v9M7.500 12h9"/></svg>';
const UPDOWN = '<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M1.500 6 5 2.500 8.500 6M1.500 10 5 13.500 8.500 10"/></svg>';
const MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M9.600 3.200a.9.9 0 0 1 1.200 1.100 8.300 8.300 0 0 0 10 10.700.9.9 0 0 1 1 1.300A10.300 10.300 0 1 1 9.600 3.200Z"/><path class="f" d="m17.200 3 .8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z"/></svg>';
const COLUMNS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M10.900 2.300a2.300 2.300 0 0 1 2.200 0l8 4.200c.9.500.6 1.900-.5 1.900H3.400c-1.100 0-1.400-1.400-.5-1.900Z"/><path class="f" d="M4.500 10h2.600v7H4.500zM8.900 10h2.300v7H8.900zM12.800 10h2.300v7h-2.300zM16.900 10h2.600v7h-2.600zM3.600 18.600h16.800a1 1 0 0 1 1 .8l.3 1.300a.9.9 0 0 1-.9 1.100H3.200a.9.9 0 0 1-.9-1.100l.3-1.300a1 1 0 0 1 1-.8z"/></svg>';

export function openWeekPlan({ onCreate } = {}) {
  const goal = D.settings.goal();
  const saved = D.store.get("session.weekPlan.minutes", 0);
  const st = {
    minutes: MINUTE_CHOICES.includes(saved) ? saved : goal >= 120 ? 60 : 45,
    dayOff: D.store.get("session.weekPlan.dayOff", -1),
    off: new Set(),
  };
  const build = () => {
    const course = D.languageDays().length ? D.learningLanguage() : null;
    return weekPlan({
      minutes: st.minutes, dayOff: st.dayOff,
      tests: D.tests.all(), tasks: D.tasks.all(), hasCards: D.cards.all().length > 0,
      language: course ? course.name : null, timetable: D.timetable.all(),
    });
  };
  const upcomingTests = () => D.tests.all()
    .filter((t) => t.date >= D.today() && D.daysBetween(D.today(), t.date) < HORIZON && !t.result)
    .sort((a, b) => a.date.localeCompare(b.date));
  const countdown = (day) => { const n = D.daysBetween(D.today(), day); return n < 1 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`; };
  const dayTitle = (d) => (d.index === 0 ? "Today" : d.index === 1 ? "Tomorrow" : D.weekdayLong(d.day));
  const shortDate = (day) => D.toDate(day).toLocaleDateString("en-US", { day: "numeric", month: "short" });
  const longDate = (day) => D.toDate(day).toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "short" });

  let body;
  const draw = () => {
    const days = build();
    const fresh = days.flatMap((d) => d.blocks).filter((b) => b.kind !== "planned");
    const adding = fresh.filter((b) => !st.off.has(b.id));
    const studyDays = days.filter((d) => !d.isDayOff);
    const avg = studyDays.length ? Math.floor(studyDays.reduce((s, d) => s + d.blocks.filter((b) => !st.off.has(b.id)).reduce((x, b) => x + b.minutes, 0), 0) / studyDays.length) : 0;
    const testCount = days.reduce((s, d) => s + d.tests.length, 0);
    const tests = upcomingTests();
    const scrollTop = body.scrollTop;
    body.innerHTML = `<div class="ap-wrap wp">
      <header class="wp-hero">
        <span class="wp-badge" aria-hidden="true">${CAL_CLOCK}</span>
        <div><h1 class="wp-title" tabindex="-1">Your next 7 days, planned</h1>
          <p class="wp-sub">SESSION spreads your tests, homework and reviews over the week, a little each day, so nothing piles up the night before.</p></div>
        <div class="wp-stats">
          <div><b class="o">${testCount}</b><span>${testCount === 1 ? "test this week" : "tests this week"}</span></div>
          <div><b class="l">${adding.length}</b><span>${adding.length === 1 ? "new session" : "new sessions"}</span></div>
          <div><b class="b">${avg}</b><span>min a day</span></div>
        </div>
      </header>

      <section><h2 class="wp-caps">Coming up</h2>
      <div class="wp-group">
        ${tests.length ? tests.map((t) => { const type = eventType(t); return `<div class="wp-test" style="--c:${type.color}"><span class="wp-ti">${type.icon}</span>
          <span class="wp-tt"><b>${esc(t.title)}</b><small>${type.label} · ${longDate(t.date)}</small></span><em>${countdown(t.date)}</em></div>`; }).join("")
          : `<p class="wp-empty">No tests in the next two weeks. Add one, and the plan fills in around it.</p>`}
        <button class="wp-add" type="button" data-wp="add-test">${PLUS_CIRCLE}<span>Add a test or deadline</span></button>
      </div></section>

      <section><h2 class="wp-caps">Your time</h2>
      <div class="wp-group wp-time">
        <p class="wp-label">Study time on a school day</p>
        <div class="px-seg" role="radiogroup" aria-label="Study time on a school day">
          ${MINUTE_CHOICES.map((m) => `<button type="button" role="radio" aria-checked="${m === st.minutes}" data-wp-min="${m}">${m} min</button>`).join("")}
        </div>
        <p class="wp-note">A day with ${LONG_DAY} or more classes gets less.</p>
        <label class="wp-off"><span>Day off</span><span class="wp-now" aria-hidden="true">${st.dayOff === -1 ? "None" : weekdayName(st.dayOff)}${UPDOWN}</span><select data-wp="dayoff" aria-label="Day off">
          <option value="-1" ${st.dayOff === -1 ? "selected" : ""}>No day off</option>
          ${WEEKDAYS.map((w) => `<option value="${w}" ${st.dayOff === w ? "selected" : ""}>${weekdayName(w)}</option>`).join("")}
        </select></label>
      </div></section>

      <section><h2 class="wp-caps">Your week</h2>
      ${days.map((d) => {
        const usedNow = d.blocks.filter((b) => !st.off.has(b.id)).reduce((s, b) => s + b.minutes, 0);
        const full = !d.isDayOff && usedNow > d.budget;
        const share = d.budget ? Math.min(1, usedNow / d.budget) : 1;
        return `<article class="wp-day ${d.isDayOff ? "off" : ""}">
          <div class="wp-dh"><b>${dayTitle(d)}</b><span>${shortDate(d.day)}</span>
            ${d.isDayOff ? `<em class="moon">${MOON}Day off</em>` : `<em class="${full ? "full" : ""}">${usedNow} of ${d.budget} min</em>`}</div>
          ${d.isDayOff ? "" : `<div class="wp-bar"><i class="${full ? "full" : ""}" style="width:${usedNow ? Math.max(4, share * 100) : 0}%"></i></div>`}
          ${d.lighter ? `<p class="wp-light">${COLUMNS}${d.classes} classes: a lighter day</p>` : ""}
          ${d.tests.map((t) => `<p class="wp-flag">${ICON.flagFill}<span>${esc(t.title)} · ${t.label}</span></p>`).join("")}
          ${d.blocks.map((b) => {
            const on = !st.off.has(b.id);
            const planned = b.kind === "planned";
            return `<button class="wp-block ${on ? "" : "out"} k-${b.kind}" type="button" ${planned ? "disabled" : `data-wp-block="${esc(b.id)}"`}
              aria-label="${esc(b.title)}, ${b.minutes} minutes. ${planned ? "Already planned" : on ? "Will be added" : "Left out"}">
              <span class="wp-icon">${KIND_ICON[b.kind]}</span>
              <span class="wp-bt"><b>${esc(b.title)}</b><small>${esc(b.reason)}</small></span>
              <span class="wp-bm"><em>${b.minutes} min</em>${planned ? `<small>Planned</small>` : on ? ICON.done : ICON.circle}</span>
            </button>`;
          }).join("")}
          ${d.isDayOff ? `<p class="wp-free">Nothing planned. Rest counts too.</p>` : !d.blocks.length ? `<p class="wp-free">Nothing due yet: ${d.budget} minutes free.</p>` : ""}
        </article>`;
      }).join("")}</section>

      <div class="wp-bottom">
        <button class="btn wide wp-go" type="button" data-wp="add" ${adding.length ? "" : "disabled"}>${adding.length ? `Add ${adding.length} ${adding.length === 1 ? "session" : "sessions"} to my week` : "Nothing new to add"}</button>
        <p>Each day’s sessions show up in Today’s Plan. Change or delete any of them later.</p>
      </div>
    </div>`;
    body.scrollTop = scrollTop;
    body._adding = adding;
  };

  const page = openPage({ title: "Plan my week", back: "Cancel", sheet: true, className: "rounded", render(b) { body = b; draw(); } });

  page.body.addEventListener("change", (e) => {
    if (e.target.dataset.wp === "dayoff") { st.dayOff = Number(e.target.value); D.store.set("session.weekPlan.dayOff", st.dayOff); haptic(6); draw(); }
  });
  page.body.addEventListener("click", (e) => {
    const block = e.target.closest("[data-wp-block]");
    if (block) {
      const id = block.dataset.wpBlock;
      if (st.off.has(id)) st.off.delete(id); else st.off.add(id);
      haptic(8);
      draw();
      return;
    }
    const min = e.target.closest("[data-wp-min]")?.dataset.wpMin;
    if (min) { st.minutes = Number(min); D.store.set("session.weekPlan.minutes", st.minutes); haptic(6); draw(); return; }
    const act = e.target.closest("[data-wp]")?.dataset.wp;
    // the same form as in Schedule, set to five days from now
    if (act === "add-test") { haptic(6); import("./pages.js").then((m) => m.openEventForm({ day: D.dayString(5), onSaved: () => { haptic(20); draw(); } })); }
    if (act === "add") {
      const adding = body._adding || [];
      if (!adding.length) return;
      for (const b of adding) {
        D.tasks.add({ id: D.uid(), title: b.title, subject: b.subject, due: D.dayString(b.day), time: "17:00", done: false,
          minutes: b.minutes, kind: b.kind === "learn" || b.kind === "head" ? "study" : "revision", priority: b.kind === "final" ? "high" : "normal", progress: 0, notes: b.reason });
      }
      haptic(20);
      page.close();
      onCreate?.(adding.length);
    }
  });
  return page;
}

/** The way into Plan my week from the planner and Schedule (PlanMyWeekRow). */
export const planWeekRow = (detail = "Your tests, homework and reviews, spread over the next 7 days.") =>
  `<button class="wp-row" type="button" data-plan-week>
    <span class="wp-row-ico" aria-hidden="true">${CAL_CLOCK}</span>
    <span class="wp-row-text"><b>Plan my week</b><small>${esc(detail)}</small></span>
    <svg class="wp-row-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>
  </button>`;

/** the old name, from before Plan my week */
export const openPlanBuilder = openWeekPlan;

export { subjectStyle, subjectSymbol };
