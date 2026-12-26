// The iOS 26 tab bar's Liquid Glass behaviour: the selected tab sits in a
// glass bubble that slides (and stretches like liquid) to the new tab, swells
// like a lens while pressed, and follows the finger when it drags across.
const bar = document.querySelector(".tabbar");
const bubble = bar?.querySelector(".tab-bubble");
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.body.classList.contains("calm");

function current() { return bar.querySelector('button[aria-current="page"]') || bar.querySelector("button"); }

function place(btn, { instant = false } = {}) {
  if (!btn || !bubble) return;
  const from = parseFloat(bubble.style.getPropertyValue("--bx")) || 0;
  // on an iPhone the selection pill is wider than its tab (85pt for a 67pt tab), 4pt inside the bar
  const phone = innerWidth < 768;
  const inset = phone ? 4 : parseFloat(getComputedStyle(bar).paddingLeft) || 4;
  const width = phone ? Math.min(btn.offsetWidth + 18, bar.clientWidth - inset * 2) : btn.offsetWidth;
  const to = Math.max(inset, Math.min(bar.clientWidth - inset - width, btn.offsetLeft - (width - btn.offsetWidth) / 2));
  if (instant || calm()) bubble.classList.add("instant");
  bubble.style.setProperty("--bx", `${to}px`);
  bubble.style.setProperty("--bw", `${width}px`);
  if (instant || calm()) { void bubble.offsetWidth; bubble.classList.remove("instant"); return; }
  // a longer jump stretches more, like a drop of liquid
  if (Math.abs(to - from) > 4) {
    bubble.style.setProperty("--stretch", `${1 + Math.min(Math.abs(to - from) / btn.offsetWidth, 3) * 0.12}`);
    bubble.classList.remove("squish");
    void bubble.offsetWidth;
    bubble.classList.add("squish");
  }
}

// iPhone Safari only shows :active (every press, glass included) once
// something listens for touches
addEventListener("touchstart", () => {}, { passive: true });

if (bar && bubble) {
  // follow the selection, wherever it's changed from
  new MutationObserver(() => place(current())).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  addEventListener("resize", () => place(current(), { instant: true }));
  // the first time the tabs show, no slide
  new MutationObserver(() => { if (!bar.closest("[hidden]")) place(current(), { instant: true }); })
    .observe(document.getElementById("tabs"), { attributes: true, attributeFilter: ["hidden"] });
  requestAnimationFrame(() => place(current(), { instant: true }));
  // label widths settle once the fonts are in
  document.fonts?.ready.then(() => place(current(), { instant: true }));
  matchMedia("(min-width: 768px)").addEventListener?.("change", () => setTimeout(() => place(current(), { instant: true }), 50));

  // press: the bubble swells into a lens; drag: it follows the finger
  let down = null;
  const buttons = () => [...bar.querySelectorAll("button")];
  const nearest = (x) => buttons().reduce((best, b) => {
    const r = b.getBoundingClientRect();
    const d = Math.abs(r.left + r.width / 2 - x);
    return d < best.d ? { b, d } : best;
  }, { b: null, d: Infinity }).b;

  bar.addEventListener("pointerdown", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    down = { x: e.clientX, id: e.pointerId, moved: false, start: btn };
    bar.classList.add("pressing");
    // the lens grows from the tab that was touched
    place(btn);
  });
  // the bubble follows the finger once per frame, with no transition in
  // between, so it never lags behind or jumps
  let frame = 0;
  let nextX = 0;
  let barRect = null;
  bar.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    if (Math.abs(e.clientX - down.x) > 8) {
      if (!down.moved) {
        down.moved = true;
        barRect = bar.getBoundingClientRect();
        bubble.classList.add("dragging");
        try { bar.setPointerCapture(e.pointerId); } catch { /* fine */ }
      }
      const w = parseFloat(bubble.style.getPropertyValue("--bw")) || 60;
      nextX = Math.max(4, Math.min(barRect.width - w - 4, e.clientX - barRect.left - w / 2));
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; bubble.style.setProperty("--bx", `${nextX}px`); });
    }
  });
  const release = (e) => {
    if (!down) return;
    const was = down;
    down = null;
    bar.classList.remove("pressing");
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    bubble.classList.remove("dragging");
    if (was.moved) {
      const target = nearest(e.clientX);
      if (target) {
        // the click that follows a drag would land on the first tab: take it over
        const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
        bar.addEventListener("click", swallow, { capture: true });
        setTimeout(() => { bar.removeEventListener("click", swallow, { capture: true }); target.click(); }, 30);
      }
    } else if (e.type === "pointercancel") place(current());
  };
  bar.addEventListener("pointerup", release);
  bar.addEventListener("pointercancel", release);
  // a tap that didn't change tabs: settle back
  bar.addEventListener("click", () => setTimeout(() => place(current()), 0));
}
