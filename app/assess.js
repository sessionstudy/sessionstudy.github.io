// Assessment Details, like AssessmentDetailView in the app: what the test is,
// and after it happens: reflect, skip the reflection, move the date, or delete.
import * as D from "./data.js";
import { openPage, glassDialog } from "./ui.js";
import { eventType } from "./look.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kindOf = (t) => eventType(t).label;
const isDone = (t) => t.status === "completed" || !!t.result;
const longDate = (t) => {
  const d = new Date(`${t.date}T${t.time || "08:00"}:00`);
  return `${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${t.time || "08:00"}`;
};

const ICON = {
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5 10 17l9-10"/></svg>',
  bubble: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="m8.5 10.5 2.2 2.2 4.8-4.7"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4.5h10a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/></svg>',
  door: '<svg viewBox="0 0 24 24"><path d="M6 21V4h12v17M4 21h16"/><circle cx="14.5" cy="12.5" r="1"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  seal: '<svg viewBox="0 0 24 24"><path d="m12 2.5 2.4 1.8 3-.1.9 2.8 2.4 1.8-.9 2.8.9 2.8-2.4 1.8-.9 2.8-3-.1L12 21.5l-2.4-1.8-3 .1-.9-2.8-2.4-1.8.9-2.8-.9-2.8 2.4-1.8.9-2.8 3 .1z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
};

/** Opens the details for one test. `onChange` runs after anything is saved. */
export function openAssessment(id, { onChange = () => {} } = {}) {
  let movingDate = false;
  const first = D.tests.all().find((x) => x.id === id);
  openPage({
    title: !first || eventType(first).test ? "Assessment Details" : "Schedule Details",
    back: null, sheet: true, actionLast: true, className: "rounded",
    action: { label: "Done", run: (page) => page.close() },
    render(body, page) {
      const t = D.tests.all().find((x) => x.id === id);
      if (!t) { page.close(); return; }
      const done = isDone(t);
      const r = t.reflection;
      body.innerHTML = `<div class="assess-page">
        <article class="acard as-head lum" style="--acc:${eventType(t).color};--ec:${eventType(t).color}">
          <span class="as-ico">${eventType(t).icon}</span>
          <div><p class="as-kind">${kindOf(t).toUpperCase()}</p><h2>${esc(t.title)}</h2><small class="${done ? "ok" : ""}">${done ? "Completed" : t.status === "postponed" ? "Rescheduled" : "Scheduled"}</small></div>
          ${done || !eventType(t).test ? "" : '<span class="as-alert">!</span>'}
        </article>
        <article class="acard as-info">
          <p>${ICON.cal}<span>${esc(longDate(t))}</span></p>
          ${t.subject ? `<p>${ICON.book}<span>${esc(t.subject)}</span></p>` : ""}
          ${t.room ? `<p>${ICON.door}<span>${/^\d/.test(t.room) ? `Room ${esc(t.room)}` : esc(t.room)}</span></p>` : ""}
          ${t.details ? `<div class="as-prep"><b>What to prepare</b><span>${esc(t.details)}</span></div>` : ""}
        </article>
        ${done ? `
        <article class="acard as-done">
          <h3>${ICON.seal}<span>Assessment completed</span></h3>
          ${r ? `<div class="as-metrics"><div><b>${r.prepared}/5</b><small>Prepared</small></div><div><b>${r.matched}/5</b><small>Matched</small></div><div><b>${r.feeling}/5</b><small>Feeling</small></div></div>
            ${r.note ? `<p class="muted">${esc(r.note)}</p>` : ""}`
          : `<p class="muted">You chose not to save a reflection. The assessment stays in your history without extra detail.</p>`}
        </article>` : !eventType(t).test ? "" : `
        <article class="acard as-after">
          <h3>After it happens</h3>
          <p class="muted small">Save a quick reflection, skip it if you do not want to revisit the result, or move the assessment if the date changed.</p>
          <button class="btn purple" type="button" data-as="reflect">${ICON.bubble}<span>Mark happened &amp; reflect</span></button>
          <button class="as-link" type="button" data-as="skip">${ICON.check}<span>Mark happened without reflection</span></button>
          <button class="as-link as-row ${movingDate ? "open" : ""}" type="button" data-as="move" aria-expanded="${movingDate}"><span>The date changed</span>${ICON.chev}</button>
          ${movingDate ? `<div class="as-move"><div class="as-when"><span>New date</span><span class="fg-dt"><input type="date" id="as-date" aria-label="New date" value="${D.dayString(1, D.toDate(t.date))}"><input type="time" id="as-time" aria-label="New time" value="${t.time || "08:00"}"></span></div><button class="as-link strong" type="button" data-as="save-date">Save new date</button></div>` : ""}
        </article>`}
        <button class="as-delete" type="button" data-as="delete">${ICON.trash}<span>Delete from schedule</span></button>
      </div>`;
      body.onclick = async (e) => {
        const act = e.target.closest("[data-as]")?.dataset.as;
        if (!act) return;
        if (act === "reflect") openReflection(t, () => { page.rerender(); onChange(); });
        if (act === "skip") { D.tests.update(t.id, { status: "completed", reflection: null }); page.rerender(); onChange(); }
        if (act === "move") { movingDate = !movingDate; page.rerender(); }
        if (act === "save-date") {
          const day = body.querySelector("#as-date").value;
          const time = body.querySelector("#as-time").value || t.time || "08:00";
          if (day) { D.tests.update(t.id, { date: day, time, status: "postponed", rescheduledFrom: `${t.date}T${t.time || "08:00"}` }); movingDate = false; page.rerender(); onChange(); }
        }
        if (act === "delete" && await glassDialog({ title: "Delete this schedule item?", buttons: [{ label: "Delete", danger: true }] }) === 0) { D.tests.remove(t.id); onChange(); page.close(); }
      };
    },
  });
}

// AssessmentReflectionComposer: three 1–5 ratings and one useful note
function openReflection(t, saved) {
  const values = { prepared: 3, matched: 3, feeling: 3 };
  openPage({
    title: `After ${kindOf(t)}`,
    back: "Cancel", sheet: true, large: true,
    action: {
      label: "Save",
      run(page) {
        const note = page.body.querySelector("#as-note").value.trim();
        D.tests.update(t.id, { status: "completed", reflection: { ...values, note } });
        page.close();
        saved();
      },
    },
    render(body) {
      const rating = (key, title) => `<p class="fg-h">${title}</p><div class="fg as-seg">
        <div class="px-seg" role="radiogroup" aria-label="${title}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="${values[key] === n}" data-rate="${key}|${n}">${n}</button>`).join("")}</div></div>`;
      body.innerHTML = `<div class="ap-wrap form">
        <div class="fg alone"><p class="fg-note as-why">A short reflection helps SESSION show what preparation actually works for you. You can skip this at any time.</p></div>
        ${rating("prepared", "How prepared did you feel?")}
        ${rating("matched", "How closely did it match what you studied?")}
        ${rating("feeling", "How do you feel about it now?")}
        <p class="fg-h">One useful note</p>
        <div class="fg"><textarea class="fg-input" id="as-note" rows="2" placeholder="What would you repeat or change next time?" aria-label="One useful note"></textarea></div>
      </div>`;
      body.onclick = (e) => {
        const b = e.target.closest("[data-rate]");
        if (!b) return;
        const [key, n] = b.dataset.rate.split("|");
        values[key] = Number(n);
        b.parentElement.querySelectorAll("button").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      };
    },
  });
}

/** The test to ask about on Home: the latest one that happened in the last 14 days. */
export function pendingCheckIn() {
  const today = D.today();
  const earliest = D.dayString(-14);
  return D.tests.all()
    .filter((t) => !isDone(t) && t.date <= today && t.date >= earliest && !(t.date === today && (t.time || "08:00") > new Date().toTimeString().slice(0, 5)))
    .sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}
