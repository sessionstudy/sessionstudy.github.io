// A calculator next to the note, like NoteCalculator in the app.
import { shown } from "./maths.js";
import { esc, haptic } from "./ui.js";

/** Works out what was typed: the usual order, brackets, powers, roots and percent. Null while it can't be read as a calculation. */
export function valueOf(text) {
  const signs = [...text.replace(/\s/g, "").replace(/,/g, ".")];
  // `percent`: the last part had a percent sign, so 200 + 10% is 220
  let at = 0, percent = false;
  const FAIL = new Error("not a calculation");
  const take = (wanted) => (at < signs.length && wanted.includes(signs[at]) ? signs[at++] : null);
  const need = (value) => { if (!Number.isFinite(value)) throw FAIL; return value; };
  function sum() {
    let value = product();
    for (let sign; (sign = take("+−-–"));) {
      percent = false;
      const other = product(), change = percent ? value * other : other;
      value += sign === "+" ? change : -change;
      percent = false;
    }
    return value;
  }
  function product() {
    let value = signed();
    for (;;) {
      const sign = take("×*·÷/:");
      if (sign) {
        const other = signed();
        value = "÷/:".includes(sign) ? need(value / other) : value * other;
        percent = false;
      } else if ("(√π".includes(signs[at] || " ")) { value *= power(); percent = false; }   // 2(3 + 4), 2π
      else return value;
    }
  }
  function signed() {
    if (take("−-–")) return -signed();
    if (take("+")) return signed();
    return power();
  }
  function power() {
    let value = single();
    for (let sign; (sign = take("²³%^"));) {
      if (sign === "²") value *= value;
      else if (sign === "³") value = value ** 3;
      else if (sign === "%") { value /= 100; percent = true; } else value = need(value ** signed());
    }
    return value;
  }
  function single() {
    if (take("√")) return need(Math.sqrt(single()));
    if (take("π")) return Math.PI;
    if (take("(")) {
      const value = sum();
      // a bracket that's still open at the end counts as closed
      if (!take(")") && at < signs.length) throw FAIL;
      percent = false;
      return value;
    }
    const from = at;
    while (at < signs.length && /[\d.]/.test(signs[at])) at++;
    const number = signs.slice(from, at).join("");
    return need(/\d/.test(number) ? Number(number) : NaN);
  }
  try {
    const value = need(sum());
    // 0.1 + 0.2 is 0.3
    return at === signs.length ? Number(value.toPrecision(12)) : null;
  } catch { return null; }
}
/** Something to work out, not just a number. */
export const isCalculation = (text) => /[+−\-×*÷/^²%√π(]/.test(text.slice(1)) || text.startsWith("√");
/** Room around the signs: "12 × 7". */
export const spaced = (entry) => [...entry].map((sign, n, all) => ("+−×÷".includes(sign) && n > 0 && !"(+−×÷".includes(all[n - 1]) ? ` ${sign} ` : sign)).join("");

const KEYS = ["C", "(", ")", "⌫", "√", "x²", "%", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "0", ".", "π", "="];
const NAMES = { C: "Clear", "⌫": "Delete", "√": "Square root", "x²": "Squared", "%": "Percent", "÷": "Divided by", "×": "Times", "−": "Minus", "+": "Plus", "=": "Equals", "π": "Pi", ".": "Point", "(": "Open bracket", ")": "Close bracket" };
export const CALCULATOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.6v6.8M3.6 7h6.8M18.6 4.4 5.4 19.6M13.6 17h6.8"/></svg>';
const INSERT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5h17M3.5 19h17M11 12h9.5M3.5 8.8 7 12l-3.5 3.2"/></svg>';
const CLOSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';

/** Floats over the page and moves out of the way with a finger. `onAdd` gets "12 × 7 = 84". */
export function openCalculator({ host, className = "", addTitle = "Add to the note", onAdd, onClose = () => {} }) {
  let entry = "", isDone = false, line = null;
  const box = document.createElement("div");
  box.className = `calc ${className}`;
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Calculator");
  box.innerHTML = `<header><i></i><b></b><button type="button" data-calc="close" aria-label="Close the calculator">${CLOSE}</button></header>
    <p class="calc-out" aria-live="polite"><b></b><span></span></p>
    <div class="calc-keys">${KEYS.map((k) => `<button type="button" data-key="${k}" aria-label="${NAMES[k] || k}" class="${k === "=" ? "is" : /[\d.]/.test(k) ? "no" : ""}">${k}</button>`).join("")}</div>
    <button type="button" class="calc-add" data-calc="add">${INSERT}<span>${esc(addTitle)}</span></button>`;
  const [typed, said] = box.querySelector(".calc-out").children, add = box.querySelector(".calc-add");
  const result = () => { const value = isCalculation(entry) ? valueOf(entry) : null; return value === null ? null : shown(value); };
  const toAdd = () => { const r = result(); return line ?? (r === null ? null : `${spaced(entry)} = ${r}`); };
  function draw() {
    const r = result();
    typed.textContent = entry ? spaced(entry) : "0";
    typed.classList.toggle("none", !entry);
    // a long one gets smaller, and then its end shows
    typed.style.fontSize = "";
    const room = typed.clientWidth, wide = typed.scrollWidth;
    if (wide > room && room) typed.style.fontSize = `${Math.max(14, (34 * room) / wide)}px`;
    typed.scrollLeft = typed.scrollWidth;
    said.textContent = isDone ? line : r === null ? "\u00a0" : `= ${r}`;
    add.disabled = toAdd() === null;
  }
  function tap(sign) {
    haptic();
    if (sign === "C") entry = "";
    else if (sign === "⌫") entry = entry.slice(0, -1);
    else if (sign === "=") {
      const r = result();
      if (r === null) return;
      line = toAdd(); entry = r.replaceAll(",", ""); isDone = true;
      draw();
      return;
    } else {
      // after "=" a number starts again, and a sign goes on with the result
      if (isDone && /[\d.(√π]/.test(sign)) entry = "";
      entry += sign === "x²" ? (entry ? "²" : "") : sign;
    }
    isDone = false; line = null;
    draw();
  }
  const close = () => { if (!box.isConnected) return; box.classList.add("out"); setTimeout(() => box.remove(), 200); onClose(); };
  box.addEventListener("click", (e) => {
    e.stopPropagation();
    const { key, calc } = e.target.closest("button")?.dataset || {};
    if (key) tap(key);
    if (calc === "close") close();
    if (calc === "add") { haptic(20); onAdd(toAdd()); }
  });
  // its own keys on a keyboard, while nothing is being typed elsewhere
  const KEYBOARD = { "*": "×", "/": "÷", "-": "−", "+": "+", Enter: "=", "=": "=", Backspace: "⌫", ",": ".", "^": "x²" };
  box.tabIndex = -1;
  box.addEventListener("keydown", (e) => {
    const key = KEYBOARD[e.key] || (KEYS.includes(e.key) ? e.key : null);
    if (e.key === "Escape") { e.stopPropagation(); close(); } else if (key && !e.metaKey && !e.ctrlKey) { e.preventDefault(); tap(key); }
  });
  // the page under it isn't written on through it
  for (const name of ["pointerdown", "pointermove", "pointerup", "touchstart"]) box.addEventListener(name, (e) => e.stopPropagation(), { passive: true });
  const head = box.querySelector("header"), place = { x: 0, y: 0 };
  let grab = null;
  head.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; grab = { x: e.clientX - place.x, y: e.clientY - place.y }; head.setPointerCapture(e.pointerId); });
  head.addEventListener("pointermove", (e) => { if (!grab) return; place.x = e.clientX - grab.x; place.y = e.clientY - grab.y; box.style.translate = `${place.x}px ${place.y}px`; });
  const letGo = () => {
    if (!grab) return;
    grab = null;
    // never out of reach
    const r = box.getBoundingClientRect(), x = Math.min(innerWidth - 80 - r.left, Math.max(80 - r.right, 0)), y = Math.min(innerHeight - 60 - r.top, Math.max(8 - r.top, 0));
    if (x || y) { place.x += x; place.y += y; box.style.translate = `${place.x}px ${place.y}px`; }
  };
  head.addEventListener("pointerup", letGo); head.addEventListener("pointercancel", letGo);
  host.append(box);
  draw();
  box.focus({ preventScroll: true });
  return { close };
}
