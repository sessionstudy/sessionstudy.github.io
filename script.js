// Small bits of life for the page. Everything still works without JavaScript.

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

document.getElementById("year").textContent = new Date().getFullYear();

// ---------- Fade sections in as they scroll into view ----------
const revealer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in");
        revealer.unobserve(entry.target);
      }
    }
  },
  { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
);
document.querySelectorAll(".reveal").forEach((el, i) => {
  // small stagger for things that sit next to each other
  el.style.transitionDelay = `${Math.min(i % 4, 3) * 70}ms`;
  revealer.observe(el);
});

// ---------- Nav: glass gets stronger after scrolling, current section is marked ----------
const nav = document.querySelector(".nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 24);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const navLinks = [...document.querySelectorAll(".nav-links a")];
const sectionWatcher = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${entry.target.id}`));
    }
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((section) => sectionWatcher.observe(section));

// ---------- Light that follows the pointer on glass ----------
if (finePointer) {
  document.querySelectorAll(".glass").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });
}

// ---------- Hero phone: gentle 3D tilt and the "47 minutes" counter ----------
const heroPhone = document.querySelector(".hero .phone");
if (heroPhone && finePointer && !calm) {
  const hero = document.querySelector(".hero");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    heroPhone.style.transform = `perspective(1200px) rotateY(${x * 10}deg) rotateX(${-y * 8}deg)`;
  });
  hero.addEventListener("pointerleave", () => (heroPhone.style.transform = ""));
  heroPhone.style.transition = "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)";
}

const counter = document.querySelector(".hero .count");
if (counter && !calm) {
  let n = 38;
  counter.textContent = n;
  const tick = setInterval(() => {
    n += 1;
    counter.textContent = n;
    if (n >= 47) clearInterval(tick);
  }, 110);
}

// ---------- How it works: steps drive the phone screen ----------
const steps = [...document.querySelectorAll(".step")];
const screens = [...document.querySelectorAll(".flow-phone .screen")];
const flow = document.querySelector("#how");
const STEP_MS = 5200;
let current = 0;
let autoTimer = null;
let autoPlay = !calm;
let flowVisible = false;

function show(index) {
  current = (index + steps.length) % steps.length;
  steps.forEach((step, i) => {
    const on = i === current;
    step.classList.toggle("is-active", on);
    step.setAttribute("aria-pressed", String(on));
    step.classList.remove("is-timed");
  });
  screens.forEach((s, i) => s.classList.toggle("is-active", i === current));
  focusTimer(current === 2);
  centerStep(current);
  scheduleNext();
}

// On phones the steps are a swipeable row: keep the active one in the middle,
// and let a swipe choose the step too.
const stepsRow = document.querySelector(".steps");
let movingRow = false;
let rowSettle = null;
const isRow = () => getComputedStyle(stepsRow).display === "flex";

function centerStep(index) {
  if (!isRow()) return;
  const li = steps[index].parentElement;
  movingRow = true;
  stepsRow.scrollTo({ left: li.offsetLeft - (stepsRow.clientWidth - li.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
  setTimeout(() => (movingRow = false), 700);
}

stepsRow.addEventListener("scroll", () => {
  if (movingRow) return;
  clearTimeout(rowSettle);
  rowSettle = setTimeout(() => {
    const middle = stepsRow.scrollLeft + stepsRow.clientWidth / 2;
    let nearest = 0;
    steps.forEach((step, i) => {
      const li = step.parentElement;
      const d = Math.abs(li.offsetLeft + li.offsetWidth / 2 - middle);
      const best = steps[nearest].parentElement;
      if (d < Math.abs(best.offsetLeft + best.offsetWidth / 2 - middle)) nearest = i;
    });
    if (nearest !== current) {
      autoPlay = false;
      show(nearest);
    }
  }, 140);
}, { passive: true });

function scheduleNext() {
  clearTimeout(autoTimer);
  if (!autoPlay || !flowVisible) return;
  const step = steps[current];
  // restart the little progress bar
  void step.offsetWidth;
  step.style.setProperty("--step-ms", `${STEP_MS}ms`);
  step.classList.add("is-timed");
  autoTimer = setTimeout(() => show(current + 1), STEP_MS);
}

steps.forEach((step, i) => {
  step.addEventListener("click", () => {
    autoPlay = false; // the visitor is in charge now
    show(i);
  });
  step.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); steps[(i + 1) % steps.length].focus(); }
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); steps[(i - 1 + steps.length) % steps.length].focus(); }
  });
});

new IntersectionObserver(
  ([entry]) => {
    flowVisible = entry.isIntersecting;
    if (flowVisible) show(current);
    else { clearTimeout(autoTimer); focusTimer(false); }
  },
  { threshold: 0.35 }
).observe(flow);

// ---------- The two-minute ring on the focus screen ----------
const ringFill = document.querySelector(".ring-fill");
const ringTime = document.querySelector(".ring-time");
const CIRCUMFERENCE = 2 * Math.PI * 52;
let focusInterval = null;

function focusTimer(running) {
  clearInterval(focusInterval);
  let left = 120;
  const draw = () => {
    const m = Math.floor(left / 60);
    const s = String(left % 60).padStart(2, "0");
    ringTime.textContent = `${m}:${s}`;
    ringFill.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - left / 120));
  };
  draw();
  if (!running || calm) return;
  focusInterval = setInterval(() => {
    left = Math.max(0, left - 1);
    draw();
  }, 1000);
}

// ---------- Get Session: the steps in English or Hungarian ----------
const langButtons = [...document.querySelectorAll(".lang-switch button")];
function setLang(lang) {
  document.querySelectorAll("#get [data-en]").forEach((el) => (el.textContent = el.dataset[lang]));
  langButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
}
langButtons.forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
// a Hungarian phone sees Hungarian button names, so start in Hungarian there
if (/^hu\b/i.test(navigator.language || "")) setLang("hu");
