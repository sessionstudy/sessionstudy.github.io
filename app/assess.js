// Assessment Details, like AssessmentDetailView in the app: what the test is,
// and after it happens: reflect, skip the reflection, move the date, or delete.
import * as D from "./data.js";
import { openPage, glassDialog } from "./ui.js";
import { eventType, subjectStyle, symbolSvg } from "./look.js";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const kindOf = (t) => eventType(t).label;
const isDone = (t) => t.status === "completed" || !!t.result;
const longDate = (t) => {
  const d = new Date(`${t.date}T${t.time || "08:00"}:00`);
  return `${d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} at ${t.time || "08:00"}`;
};

const ICON = {
  check: '<svg viewBox="0 0 24 24"><g style="stroke-width:1.7"><circle cx="12" cy="12" r="10"/><path d="m8.2 12.6 2.7 3.2 4.9-7.6"/></g></svg>',
  bubble: '<svg viewBox="0 0 24 24"><path class="f" d="M5.5 3.2h13A2.8 2.8 0 0 1 21.3 6v9a2.8 2.8 0 0 1-2.8 2.8h-5.6l-4.7 3.8c-.4.3-.9 0-.9-.4v-3.4H5.5A2.8 2.8 0 0 1 2.7 15V6a2.8 2.8 0 0 1 2.8-2.8Z"/><path class="cut" d="m8.6 10.9 2.5 2.9 4.4-6.6"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="2.6" y="3.4" width="18.8" height="17.2" rx="3.2" style="stroke-width:1.6"/><path class="f" d="M2 6.6a3.8 3.8 0 0 1 3.8-3.8h12.4A3.8 3.8 0 0 1 22 6.6v1.3H2z"/><path style="stroke-width:2;stroke-dasharray:0 3.3" d="M10.4 11.2h7.2M7 14.4h10.6M7 17.4h7.2"/></svg>',
  door: '<svg viewBox="0 0 24 24"><path style="stroke-width:1.7" d="M5.2 21.2V4.4a1.6 1.6 0 0 1 1.6-1.6h10.4a1.6 1.6 0 0 1 1.6 1.6v16.8"/><path class="f" d="m7.2 5.6 5 1.2c.5.1.8.5.8 1v12.4c0 .5-.3.8-.8.9l-5 1.2z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><g style="stroke-width:1.8"><path d="M3.6 6.3h16.8M9 6V4.6c0-.9.6-1.5 1.5-1.5h3c.9 0 1.5.6 1.5 1.5V6M5.5 6.5l.8 12.6a2 2 0 0 0 2 1.9h7.4a2 2 0 0 0 2-1.9l.8-12.6"/><path style="stroke-width:1.5" d="m9.2 9.8.3 7.6M12 9.8v7.6M14.8 9.8l-.3 7.6"/></g></svg>',
  seal: '<svg viewBox="0 0 24 24"><path d="m12 2.5 2.4 1.8 3-.1.9 2.8 2.4 1.8-.9 2.8.9 2.8-2.4 1.8-.9 2.8-3-.1L12 21.5l-2.4-1.8-3 .1-.9-2.8-2.4-1.8.9-2.8-.9-2.8 2.4-1.8.9-2.8 3 .1z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
};

/** Opens the details for one test. `onChange` runs after anything is saved. */
// closesWhenDone: it was asked about, so once it's answered the page goes away.
export function openAssessment(id, { onChange = () => {}, closesWhenDone = false } = {}) {
  let movingDate = false;
  const first = D.tests.all().find((x) => x.id === id);
  return openPage({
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
          ${t.subject ? `<p>${symbolSvg(subjectStyle(t.subject).icon)}<span>${esc(t.subject)}</span></p>` : ""}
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
          <p class="muted">Save a quick reflection, skip it if you do not want to revisit the result, or move the assessment if the date changed.</p>
          <button class="as-main" type="button" data-as="reflect">${ICON.bubble}<span>Mark happened &amp; reflect</span></button>
          <button class="as-link" type="button" data-as="skip">${ICON.check}<span>Mark happened without reflection</span></button>
          <button class="as-link as-row ${movingDate ? "open" : ""}" type="button" data-as="move" aria-expanded="${movingDate}"><span>The date changed</span>${ICON.chev}</button>
          ${movingDate ? `<div class="as-move"><div class="as-when"><span>New date</span><span class="fg-dt"><input type="date" id="as-date" aria-label="New date" value="${D.dayString(1, D.toDate(t.date))}"><input type="time" id="as-time" aria-label="New time" value="${t.time || "08:00"}"></span></div><button class="as-link strong" type="button" data-as="save-date">Save new date</button></div>` : ""}
        </article>`}
        <button class="as-delete" type="button" data-as="delete">${ICON.trash}<span>Delete from schedule</span></button>
      </div>`;
      body.onclick = async (e) => {
        const act = e.target.closest("[data-as]")?.dataset.as;
        if (!act) return;
        const answered = () => { if (closesWhenDone) page.close(); else page.rerender(); onChange(); };
        if (act === "reflect") openReflection(t, answered);
        if (act === "skip") { D.tests.update(t.id, { status: "completed", reflection: null }); answered(); }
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
    back: "Cancel", sheet: true, large: true, actionLast: true,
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

/** The tests to ask about: those that happened in the last 14 days, the latest first. */
function waiting() {
  const at = (t) => `${t.date} ${t.time || "08:00"}`;
  const clock = new Date().toTimeString().slice(0, 5);
  const now = `${D.today()} ${clock}`, earliest = `${D.dayString(-14)} ${clock}`;
  return D.tests.all().filter((t) => eventType(t).test && !isDone(t) && at(t) <= now && at(t) >= earliest)
    .sort((a, b) => at(b).localeCompare(at(a)));
}
/** The one Home asks about. */
export const pendingCheckIn = () => waiting()[0] || null;

const ASKED = "session.testsAsked";
/** The one that opens by itself (AssessmentPrompt in the app): each test once, so
    closing the question is an answer too; one moved to another time is asked about again.
    The sample week's made-up tests don't: Home's quick check-in still offers them. */
export function testToAskAbout() {
  const asked = D.store.get(ASKED, []);
  const key = (x) => `${x.id}|${x.date} ${x.time || "08:00"}`;
  const t = waiting().find((x) => !x.sample && !asked.includes(key(x))) || null;
  if (t) D.store.set(ASKED, [...asked, key(t)].slice(-30));
  return t;
}
